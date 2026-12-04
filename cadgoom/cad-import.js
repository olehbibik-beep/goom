import {addNote, addPath, curvePoints, ellipsePoints, mapPoint, newDrawing} from './import-geometry.js?v=14';
import {runImportWorker} from './import-worker-client.js?v=12';

const units={1:25.4,2:304.8,3:1609344,4:1,5:10,6:1000,7:1000000,8:.0000254,9:.0254,10:914.4,11:1e-7,12:1e-6,
    13:.001,14:100,15:10000,16:100000,17:1e12,18:1.495978707e14,19:9.460730472e18,20:3.085677581e19,21:1200000/3937};
const tau=Math.PI*2;
let parser;

function dxfParser() {
    if (!parser) parser=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src=new URL('./vendor/dxf-parser-1.1.2.min.js',import.meta.url);
        script.onload=()=>window.DxfParser?resolve(new window.DxfParser()):reject(Error('Parser DXF se nepodařilo načíst.'));
        script.onerror=()=>reject(Error('Parser DXF se nepodařilo načíst.'));
        document.head.append(script);
    }).catch(error=>{parser=null;throw error;});
    return parser;
}

function decodeDxf(buffer) {
    const header=new TextDecoder('windows-1252').decode(new Uint8Array(buffer,0,Math.min(buffer.byteLength,65536)));
    const version=Number(header.match(/\$ACADVER\s+1\s+AC(\d+)/)?.[1]||1021);
    const code=header.match(/\$DWGCODEPAGE\s+3\s+ANSI_(\d+)/)?.[1]||'1252';
    const legacy={932:'shift_jis',936:'gbk',949:'euc-kr',950:'big5'};
    try { return new TextDecoder(version>=1021?'utf-8':legacy[code]||`windows-${code}`).decode(buffer); }
    catch { return new TextDecoder('windows-1252').decode(buffer); }
}

function bulgePoints(a,b) {
    if (!a.bulge || Math.abs(a.bulge)<1e-8) return [a];
    const dx=b.x-a.x,dy=b.y-a.y,bulge=a.bulge;
    const offset=(1-bulge*bulge)/(4*bulge);
    const center={x:(a.x+b.x)/2-dy*offset,y:(a.y+b.y)/2+dx*offset};
    const radius=Math.hypot(a.x-center.x,a.y-center.y);
    return ellipsePoints(center,radius,radius,0,Math.atan2(a.y-center.y,a.x-center.x),4*Math.atan(bulge)).slice(0,-1);
}

function dxfText(value) {
    return String(value??'').replace(/\\U\+([\da-f]{4})/gi,(_,code)=>String.fromCharCode(parseInt(code,16)))
        .replace(/%%[dpc]/gi,code=>({'%%d':'°','%%p':'±','%%c':'⌀'})[code.toLowerCase()])
        .replace(/\\P/g,' ').replace(/\\[a-z][^;]*;|[{}]/gi,'');
}

function splinePoints(entity, tolerance) {
    const points=entity.controlPoints, knots=entity.knotValues;
    const degree=entity.degreeOfSplineCurve;
    if (!points?.length || !knots || degree<1 || degree>12 || points.length<=degree
        || knots.length!==points.length+degree+1 || knots.some((k,i)=>!Number.isFinite(k)||(i>0&&k<knots[i-1]))) return null;
    // PDF-to-CAD exports commonly encode each Bézier as its own clamped spline.
    if (points.length===degree+1 && knots[0]===knots[degree] && knots[degree+1]===knots.at(-1)) {
        const [start,...rest]=points;
        const end=rest.at(-1);
        const length=rest.reduce((sum,p,i)=>sum+Math.hypot(p.x-points[i].x,p.y-points[i].y),0);
        if (length-Math.hypot(end.x-start.x,end.y-start.y)<tolerance) return [start,end];
        return [start,...curvePoints(start,rest.slice(0,-1),end)];
    }
    // Evaluate the control polygon in each nonempty knot span (de Boor).
    const output=[];
    for (let span=degree;span<points.length;span++) {
        if (knots[span]===knots[span+1]) continue;
        for (let sample=output.length?1:0;sample<=8;sample++) {
            const t=knots[span]+(knots[span+1]-knots[span])*sample/8;
            const work=points.slice(span-degree,span+1);
            for (let j=1;j<=degree;j++) for (let i=degree;i>=j;i--) {
                const k=span-degree+i, range=knots[k+degree+1-j]-knots[k];
                const mix=range?(t-knots[k])/range:0;
                work[i]={x:work[i-1].x*(1-mix)+work[i].x*mix,y:work[i-1].y*(1-mix)+work[i].y*mix};
            }
            output.push(work[degree]);
            if (output.length>=8192) return null;
        }
    }
    return output;
}

export async function readCad(file,dwg) {
    const bytes=await file.arrayBuffer();
    const result=dwg?await runImportWorker(new URL('./dwg-import-worker.js?v=12',import.meta.url),
        {buffer:bytes},[bytes],'DWG'):{buffer:bytes};
    const input=decodeDxf(result.buffer);
    if (input.startsWith('AutoCAD Binary DXF')) throw Error('Binární DXF uložte jako textový DXF.');
    const drawing=newDrawing(450000), doc=(await dxfParser()).parseSync(input);
    if (result.warning) drawing.warnings.add('neúplný převod DWG');
    const scale=units[doc.header?.$INSUNITS]||1;
    if (!units[doc.header?.$INSUNITS]) drawing.warnings.add('jednotky předpokládány v mm');
    let visited=0;
    function entities(items,matrix,blocks=[]) {
        for (const entity of items||[]) {
            if (++visited>50000) { drawing.warnings.add('limit CAD entit'); return; }
            if (entity.inPaperSpace) continue;
            const color=entity.color??doc.tables?.layer?.layers?.[entity.layer]?.color;
            const ink=Number.isInteger(color)&&color>=0&&color<=0xffffff&&color!==0xffffff
                ? '#'+color.toString(16).padStart(6,'0'):null;
            const add=(points,closed)=>addPath(drawing,points.map(p=>mapPoint(matrix,p.x,p.y)),closed,null,ink);
            const {type}=entity;
            if (['LINE','LWPOLYLINE','POLYLINE'].includes(type)) {
                const vertices=entity.vertices||[];
                if (vertices.length<2) continue;
                const closed=Boolean(entity.shape);
                const points=[];
                for (let i=0;i<vertices.length-(closed?0:1);i++) points.push(...bulgePoints(vertices[i],vertices[(i+1)%vertices.length]));
                if (!closed) points.push(vertices.at(-1));
                add(points,closed);
            } else if (type==='SPLINE') {
                const points=splinePoints(entity,.0005/scale);
                if (points?.length>=2) add(points,Boolean(entity.closed||entity.periodic));
                else drawing.warnings.add(type);
            } else if (['ARC','CIRCLE','ELLIPSE'].includes(type)) {
                const axis=entity.majorAxisEndPoint;
                const rx=axis?Math.hypot(axis.x,axis.y):entity.radius;
                const ry=axis?rx*entity.axisRatio:rx;
                const start=entity.startAngle||0,end=entity.endAngle??tau;
                const span=((end-start)%tau+tau)%tau;
                const closed=type==='CIRCLE'||(type==='ELLIPSE'&&span<1e-8);
                if (entity.center && rx>0 && ry>0) add(ellipsePoints(entity.center,rx,ry,axis?Math.atan2(axis.y,axis.x):0,
                    start,closed?tau:span,closed),closed);
            } else if (['TEXT','MTEXT','ATTRIB','ATTDEF'].includes(type)) {
                const at=entity.startPoint||entity.position;
                const height=entity.textHeight||entity.height;
                if (!at||!height) continue;
                const rotation=entity.rotation||0, angle=rotation*Math.PI/180;
                const text=dxfText(entity.text);
                const offset=entity.halign===1||entity.halign===4?0:text.length*height*.3*(entity.halign===2?-1:1);
                const anchor=mapPoint(matrix,at.x+offset*Math.cos(angle),at.y+offset*Math.sin(angle));
                const tilt=matrix.rotate(rotation);
                addNote(drawing,text,anchor,height*Math.hypot(tilt.c,tilt.d),Math.atan2(tilt.b,tilt.a)*180/Math.PI,ink);
            } else if (type==='INSERT'||type==='DIMENSION') {
                const name=type==='INSERT'?entity.name:entity.block;
                const block=doc.blocks?.[name];
                if (!block || blocks.includes(name)||blocks.length>=16) { drawing.warnings.add(type);continue; }
                const position=entity.position||{x:0,y:0}, origin=block.position||{x:0,y:0};
                const transform=matrix.translate(position.x,position.y).rotate(entity.rotation||0);
                const columns=Math.max(1,Math.min(100,entity.columnCount||1)),rows=Math.max(1,Math.min(100,entity.rowCount||1));
                for (let row=0;row<rows&&visited<=50000;row++) for (let col=0;col<columns&&visited<=50000;col++) {
                    const instance=transform.translate(col*(entity.columnSpacing||0),row*(entity.rowSpacing||0))
                        .scale(entity.xScale??1,entity.yScale??1).translate(-origin.x,-origin.y);
                    entities(block.entities,instance,[...blocks,name]);
                }
            } else if (type==='SOLID'||type==='3DFACE') {
                const points=entity.points||entity.vertices;
                if (points?.length>=3) add(points.length===4?[points[0],points[1],points[3],points[2]]:points,true);
            } else drawing.warnings.add(type);
        }
    }
    entities(doc.entities,new DOMMatrix().scale(1,-1));
    return {drawing,scale};
}
