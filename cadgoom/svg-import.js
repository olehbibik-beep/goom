import {addNote, addPath, curvePoints, ellipsePoints, mapPoint, newDrawing} from './import-geometry.js?v=12';

const namespace='http://www.w3.org/2000/svg';
const numberPattern=/[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi;
const numbers=text=>(text?.match(numberPattern)||[]).map(Number);
const physicalUnits={mm:1,cm:10,in:25.4,pt:25.4/72,pc:25.4/6,px:25.4/96};

function svgTransform(text) {
    let matrix=new DOMMatrix();
    for (const match of (text||'').matchAll(/([a-zA-Z]+)\s*\(([^)]*)\)/g)) {
        const [x,y,z,...rest]=numbers(match[2]);
        switch (match[1]) {
            case 'matrix': if (rest.length===3) matrix=matrix.multiply(new DOMMatrix([x,y,z,...rest])); break;
            case 'translate': matrix=matrix.translate(x,y||0); break;
            case 'scale': matrix=matrix.scale(x,y??x); break;
            case 'rotate': matrix=matrix.translate(y||0,z||0).rotate(x).translate(-(y||0),-(z||0)); break;
            case 'skewX': matrix=matrix.skewX(x); break;
            case 'skewY': matrix=matrix.skewY(x); break;
        }
    }
    return matrix;
}

function arcSamples(start,args,end) {
    const path=document.createElementNS(namespace,'path');
    path.setAttribute('d',`M${start.x} ${start.y} A${args.slice(0,5).join(' ')} ${end.x} ${end.y}`);
    const length=path.getTotalLength();
    if (!Number.isFinite(length)||length<=0) return [end];
    const count=48;
    return Array.from({length:count},(_,i)=>i===count-1?end:path.getPointAtLength(length*(i+1)/count));
}

function svgPaths(text,drawing) {
    const tokens=text?.match(/[a-df-z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi)||[];
    const counts={M:2,L:2,H:1,V:1,C:6,S:4,Q:4,T:2,A:7};
    let at={x:0,y:0}, start=at, cmd, last, control, points=[], total=0;
    const paths=[];
    function finish(closed=false) {
        if (points.length>1) { paths.push({points,closed});total+=points.length; }
        points=[];
    }
    for (let i=0;i<tokens.length;) {
        if (total+points.length+drawing.vertices>80000) { drawing.warnings.add('limit SVG');break; }
        if (/^[a-z]$/i.test(tokens[i])) cmd=tokens[i++];
        if (!cmd) break;
        const upper=cmd.toUpperCase(), relative=cmd!==upper;
        if (upper==='Z') {
            finish(true);at=start;cmd=null;last='Z';continue;
        }
        const count=counts[upper];
        if (!count || i+count>tokens.length) break;
        const args=tokens.slice(i,i+count).map(Number);
        if (!args.every(Number.isFinite)) break;
        i+=count;
        const p=(x,y)=>({x:x+(relative?at.x:0),y:y+(relative?at.y:0)});
        const reflect=()=>({x:2*at.x-control.x,y:2*at.y-control.y});
        let next=p(args[count-2],args[count-1]);
        if (upper==='M') {
            finish();points.push(next);start=at=next;cmd=relative?'l':'L';last='M';continue;
        }
        if (!points.length) points.push(at);
        if (upper==='H') next={x:p(args[0],0).x,y:at.y};
        if (upper==='V') next={x:at.x,y:p(0,args[0]).y};
        if (upper==='C'||upper==='S') {
            const first=upper==='C'?p(args[0],args[1]):['C','S'].includes(last)?reflect():at;
            control=p(args[count-4],args[count-3]);
            points.push(...curvePoints(at,[first,control],next));
        } else if (upper==='Q'||upper==='T') {
            control=upper==='Q'?p(args[0],args[1]):['Q','T'].includes(last)?reflect():at;
            points.push(...curvePoints(at,[control],next));
        } else if (upper==='A') points.push(...arcSamples(at,args,next));
        else points.push(next);
        at=next;last=upper;
    }
    finish();
    return paths;
}

export function readSvg(text) {
    const root=new DOMParser().parseFromString(text,'image/svg+xml').documentElement;
    if (root.localName!=='svg' || root.getElementsByTagName('parsererror').length) throw Error('Neplatný SVG soubor.');
    const drawing=newDrawing(), svgBox=numbers(root.getAttribute('viewBox'));
    const width=root.getAttribute('width')?.match(/^([\d.]+)\s*(mm|cm|in|pt|pc|px)?$/);
    const scale=width && Number(width[1])>0?Number(width[1])*physicalUnits[width[2]||'px']/(svgBox[2]||Number(width[1])):25.4/96;
    const ids=new Map([...root.querySelectorAll('[id]')].map(node=>[node.id,node]));
    let visited=0;
    function visit(node,parent,depth=0,fontSize=16,align='start') {
        if (depth>30 || ++visited>50000) { drawing.warnings.add('limit SVG'); return; }
        if (node.getAttribute('display')==='none'||node.getAttribute('visibility')==='hidden') return;
        const id=node.localName;
        const n=name=>parseFloat(node.getAttribute(name))||0;
        const p=(x,y)=>({x,y});
        let matrix=parent.multiply(svgTransform(node.getAttribute('transform')));
        const style=node.getAttribute('style')||'';
        const styledSize=style.match(/(?:font-size\s*:\s*|font\s*:[^;]*?)([\d.]+)px/i);
        fontSize=n('font-size')||Number(styledSize?.[1])||fontSize;
        align=node.getAttribute('text-anchor')||align;
        const add=(points,closed)=>addPath(drawing,points.map(({x,y})=>mapPoint(matrix,x,y)),closed);
        if (['g','svg','a','symbol'].includes(id)) {
            for (const child of node.children) visit(child,matrix,depth+1,fontSize,align);
        } else if (id==='use') {
            const ref=node.getAttribute('href')||node.getAttribute('xlink:href');
            const original=ref?.startsWith('#')&&ids.get(ref.slice(1));
            if (original) visit(original,matrix.translate(n('x'),n('y')),depth+1,fontSize,align);
            else drawing.warnings.add('externí symboly');
        } else if (id==='path') {
            for (const {points,closed} of svgPaths(node.getAttribute('d'),drawing)) add(points,closed);
        } else if (id==='line') add([p(n('x1'),n('y1')),p(n('x2'),n('y2'))],false);
        else if (id==='rect') {
            const x=n('x'),y=n('y'),w=n('width'),h=n('height');
            if (w>0&&h>0) add([p(x,y),p(x+w,y),p(x+w,y+h),p(x,y+h)],true);
        } else if (id==='circle'||id==='ellipse') {
            const rx=n('r')||n('rx'), ry=n('r')||n('ry');
            if (rx>0&&ry>0) add(ellipsePoints(p(n('cx'),n('cy')),rx,ry,0,0,Math.PI*2,true),true);
        } else if (id==='polyline'||id==='polygon') {
            const coordinates=numbers(node.getAttribute('points'));
            const points=[];
            for (let i=0;i+1<coordinates.length;i+=2) points.push(p(coordinates[i],coordinates[i+1]));
            add(points,id==='polygon');
        } else if (id==='text') {
            const text=node.textContent.trim(), w=text.length*fontSize*.3;
            const centered=['middle','central'].includes(node.getAttribute('dominant-baseline'));
            const x=n('x')+(align==='middle'?0:align==='end'?-w:w), y=n('y')-(centered?0:fontSize*.3);
            addNote(drawing,text,mapPoint(matrix,x,y),fontSize*Math.hypot(matrix.c,matrix.d),Math.atan2(matrix.b,matrix.a)*180/Math.PI);
        } else if (['image','foreignObject','mask','clipPath','filter'].includes(id)) drawing.warnings.add('rastrové obrázky a efekty');
    }
    visit(root,new DOMMatrix());
    return {drawing,scale,origin:svgBox.length===4?{x:svgBox[0],y:svgBox[1]}:undefined};
}
