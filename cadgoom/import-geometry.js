import {distance, MAX_COORDINATE} from './geometry.js?v=12';

export const MAX_IMPORTED_VERTICES=80000;

export function newDrawing() {
    return {paths:[],notes:[],warnings:new Set(),vertices:0};
}

export function addPath(drawing,points,closed=false,weight=null) {
    const clean=[];
    for (const point of points) {
        if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
        if (!clean.length || distance(clean.at(-1),point)>1e-8) clean.push(point);
    }
    if (clean.length>2 && distance(clean[0],clean.at(-1))<1e-8) { clean.pop(); closed=true; }
    if (clean.length<2) return;
    if (drawing.vertices+clean.length>MAX_IMPORTED_VERTICES) {
        drawing.warnings.add('limit geometrie');
        return;
    }
    drawing.vertices+=clean.length;
    drawing.paths.push({points:clean,closed,weight});
}

export function addNote(drawing,text,at,height,angle=0) {
    if (typeof text!=='string' || !at || ![at.x,at.y,height,angle].every(Number.isFinite) || height<=0) return;
    const label=text.trim().slice(0,120);
    if (label && drawing.notes.length<5000) drawing.notes.push({text:label,at,height,angle});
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

export function editableShapes(drawing,{scale=1,origin,limit=5000}={}) {
    if (!origin) {
        origin={x:Infinity,y:Infinity};
        for (const at of [...drawing.paths.flatMap(path=>path.points),...drawing.notes.map(note=>note.at)]) {
            origin.x=Math.min(origin.x,at.x);
            origin.y=Math.min(origin.y,at.y);
        }
    }
    const convert=p=>({x:(p.x-origin.x)*scale,y:(p.y-origin.y)*scale});
    const within=p=>Math.abs(p.x)<=MAX_COORDINATE&&Math.abs(p.y)<=MAX_COORDINATE;
    const shapes=[];
    for (const path of drawing.paths) {
        const points=path.points.map(convert);
        if (!points.every(within)) { drawing.warnings.add('rozsah souřadnic'); continue; }
        if (points.length===2 && distance(...points)<1) continue;
        const split=points.length>1025;
        if (split&&path.closed) points.push(points[0]);
        for (let i=0;i<points.length-1;i+=1024) {
            if (shapes.length>=limit) break;
            const [a,...vertices]=points.slice(i,i+1025);
            const weight=Number.isFinite(path.weight)?Math.min(1200,path.weight*scale):null;
            const shape={id:crypto.randomUUID(),a,...(weight!=null?{weight}:{})};
            if (vertices.length===1 && distance(a,vertices[0])>=1) shapes.push({...shape,kind:'line',b:vertices[0]});
            else if (vertices.length>1) shapes.push({...shape,kind:'polyline',vertices,closed:path.closed&&!split});
        }
        if (shapes.length>=limit) { drawing.warnings.add('limit prvků'); break; }
    }
    for (const {text,at,height,angle} of drawing.notes) {
        if (shapes.length>=limit) { drawing.warnings.add('limit prvků'); break; }
        const a=convert(at);
        if (within(a)) shapes.push({id:crypto.randomUUID(),kind:'note',a,text,height:Math.max(1,Math.min(100000,height*scale)),angle:angle%360});
    }
    return shapes;
}
