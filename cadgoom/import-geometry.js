import {distance, MAX_COORDINATE} from './geometry.js?v=12';

export const MAX_IMPORTED_VERTICES=80000;

export function newDrawing(vertexLimit=MAX_IMPORTED_VERTICES) {
    return {paths:[],notes:[],warnings:new Set(),vertices:0,vertexLimit};
}

export function addPath(drawing,points,closed=false,weight=null,ink=null) {
    const clean=[];
    for (const point of points) {
        if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
        if (!clean.length || distance(clean.at(-1),point)>1e-8) clean.push(point);
    }
    if (clean.length>2 && distance(clean[0],clean.at(-1))<1e-8) { clean.pop(); closed=true; }
    if (clean.length<2) return;
    if (drawing.vertices+clean.length>drawing.vertexLimit) {
        drawing.warnings.add('limit geometrie');
        return;
    }
    drawing.vertices+=clean.length;
    drawing.paths.push({points:clean,closed,weight,ink});
}

export function addNote(drawing,text,at,height,angle=0,ink=null) {
    if (typeof text!=='string' || !at || ![at.x,at.y,height,angle].every(Number.isFinite) || height<=0) return;
    const label=text.trim().slice(0,120);
    if (label && drawing.notes.length<5000) drawing.notes.push({text:label,at,height,angle,ink});
}

export const mapPoint=(matrix,x,y)=>({x:matrix.a*x+matrix.c*y+matrix.e,y:matrix.b*x+matrix.d*y+matrix.f});

export function curvePoints(start,controls,end) {
    const polygon=[start,...controls,end];
    const length=polygon.slice(1).reduce((sum,p,i)=>sum+distance(polygon[i],p),0);
    const count=Math.max(8,Math.min(96,Math.ceil(8*Math.sqrt(length/Math.max(distance(start,end),1)))));
    return Array.from({length:count},(_,i)=>{
        const t=(i+1)/count;
        const points=[...polygon];
        for (let size=points.length-1;size>0;size--) {
            for (let j=0;j<size;j++) points[j]={x:points[j].x*(1-t)+points[j+1].x*t,y:points[j].y*(1-t)+points[j+1].y*t};
        }
        return points[0];
    });
}

export function ellipsePoints(center,rx,ry,angle,start,sweep,closed=false) {
    const count=Math.max(8,Math.ceil(Math.abs(sweep)*12));
    const cos=Math.cos(angle), sin=Math.sin(angle);
    return Array.from({length:count+(closed?0:1)},(_,i)=>{
        const t=start+i/count*sweep;
        const x=rx*Math.cos(t), y=ry*Math.sin(t);
        return {x:center.x+x*cos-y*sin,y:center.y+x*sin+y*cos};
    });
}

export function sourceBounds(drawing) {
    const bounds={x:Infinity,y:Infinity,right:-Infinity,bottom:-Infinity};
    function include(at) {
        bounds.x=Math.min(bounds.x,at.x);
        bounds.y=Math.min(bounds.y,at.y);
        bounds.right=Math.max(bounds.right,at.x);
        bounds.bottom=Math.max(bounds.bottom,at.y);
    }
    for (const path of drawing.paths) path.points.forEach(include);
    for (const note of drawing.notes) include(note.at);
    return bounds;
}

export function editableShapes(drawing,{scale=1,origin=sourceBounds(drawing),limit=5000,ranked=false,used=null,defaultWeight=null,
    minimumLength=1,layerFor=null}={}) {
    const convert=p=>({x:(p.x-origin.x)*scale,y:(p.y-origin.y)*scale});
    const within=p=>Math.abs(p.x)<=MAX_COORDINATE&&Math.abs(p.y)<=MAX_COORDINATE;
    const shapes=[];
    const available=Math.max(0,ranked?limit-drawing.notes.length:limit);
    const paths=ranked?drawing.paths.map(path=>({path,length:path.points.slice(1).reduce(
        (sum,p,i)=>sum+distance(path.points[i],p),0)})).sort((a,b)=>b.length-a.length).map(item=>item.path):drawing.paths;
    for (const path of paths) {
        if (shapes.length>=available) { drawing.warnings.add('drobné čáry v předloze'); break; }
        const points=path.points.map(convert);
        if (!points.every(within)) { drawing.warnings.add('rozsah souřadnic'); continue; }
        if (points.length===2 && distance(...points)<minimumLength) continue;
        const split=points.length>1025;
        if (split&&path.closed) points.push(points[0]);
        if (shapes.length+Math.ceil((points.length-1)/1024)>available) continue;
        const start=shapes.length;
        for (let i=0;i<points.length-1;i+=1024) {
            const [a,...vertices]=points.slice(i,i+1025);
            const weight=Number.isFinite(path.weight)?Math.min(1200,path.weight*scale):defaultWeight;
            const layer=layerFor?.(path);
            const shape={id:crypto.randomUUID(),a,...(weight!=null?{weight}:{}),...(path.ink?{ink:path.ink}:{}),
                ...(layer?{layer}:{}),...(path.dash?{dash:path.dash.map(length=>length*scale)}:{})};
            if (vertices.length===1 && distance(a,vertices[0])>=1) shapes.push({...shape,kind:'line',b:vertices[0]});
            else if (vertices.length) shapes.push({...shape,kind:'polyline',vertices,closed:path.closed&&!split});
        }
        if (shapes.length>start) used?.add(path);
    }
    for (const note of drawing.notes) {
        const {text,at,height,angle,ink}=note;
        const layer=layerFor?.(note);
        if (shapes.length>=limit) { drawing.warnings.add('limit prvků'); break; }
        const a=convert(at);
        if (within(a)) shapes.push({id:crypto.randomUUID(),kind:'note',a,text,height:Math.max(1,Math.min(100000,height*scale)),
            angle:angle%360,...(ink?{ink}:{}),...(layer?{layer}:{})});
    }
    return shapes;
}
