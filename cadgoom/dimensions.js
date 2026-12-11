import {clamp, distance, dot, frame, isOpening, MAX_COORDINATE, point, polylineEdges, projectOntoEdge, vector, wallEdges} from './geometry.js?v=20';
import {wallParts} from './construction.js?v=20';

export function dimensionLink(snap) {
    const source=snap?.source;
    if (!source) return null;
    if (source.link) return source.link;
    if (!source.part) {
        const {shape,edge=shape,vertex}=source;
        const {length,offset}=projectOntoEdge(snap.at,edge);
        return {host:shape.id,t:offset/length,...(vertex!=null?{vertex}:{})};
    }
    const {part}=source, {wall}=part;
    const local=vector(wall.a,snap.at);
    const side=clamp(dot(local,wall.normal)/wall.half,-1,1);
    const t=clamp(dot(local,wall.direction)/wall.length,0,1);
    const capIndex=side>=0?0:1;
    const atStart=part.from===0 && distance(part.capA[capIndex],snap.at)<.04;
    const atEnd=part.to===wall.length && distance(part.capB[capIndex],snap.at)<.04;
    const cap=atStart?'a':atEnd?'b':null;
    return {host:wall.shape.id,edge:wall.index,t,side,...(cap?{cap}:{})};
}

function linkedPoint(shapes,byId,link) {
    const host=byId.get(link.host);
    if (!host || host.kind==='dimension') return null;
    if (host.kind==='fixture') return host.a;
    if (host.kind==='polyline' && link.vertex!=null) {
        const edge=polylineEdges(host)[link.vertex];
        return edge?point(edge.a,vector(edge.a,edge.b),link.t):null;
    }
    if (link.edge!=null) {
        const edge=wallEdges(host)[link.edge];
        if (!edge) return null;
        if (link.cap) {
            const end=wallParts(shapes).find(part=>part.wall.shape===host && part.wall.index===link.edge
                && (link.cap==='a'?part.from===0:part.to===part.wall.length));
            if (end) return (link.cap==='a'?end.capA:end.capB)[link.side>=0?0:1];
        }
        const {length,direction,normal}=frame(edge.a,edge.b);
        return point(point(edge.a,direction,length*link.t),normal,(link.side||0)*host.thickness/2);
    }
    if (isOpening(host)) {
        const wall=byId.get(host.host);
        const edge=wall && wallEdges(wall)[host.edge];
        if (!edge) return null;
        const {direction,normal}=frame(edge.a,edge.b);
        const offset=host.offset+(link.t-.5)*host.width;
        return point(point(edge.a,direction,offset),normal,(link.side||0)*wall.thickness/2);
    }
    return host.a && host.b ? point(host.a,vector(host.a,host.b),link.t) : null;
}

export function syncDimensions(shapes) {
    if (!shapes.some(shape=>shape.kind==='dimension' && (shape.links?.a||shape.links?.b))) return shapes;
    const byId=new Map(shapes.map(shape=>[shape.id,shape]));
    return shapes.map(shape=>{
        if (shape.kind!=='dimension' || !shape.links) return shape;
        const next={...shape,links:{...shape.links}};
        for (const end of ['a','b']) {
            const link=shape.links[end];
            if (!link) continue;
            const location=linkedPoint(shapes,byId,link);
            if (!location) delete next.links[end];
            else if ([location.x,location.y].every(value=>Number.isFinite(value)&&Math.abs(value)<=MAX_COORDINATE)) next[end]=location;
        }
        return next;
    });
}

export function remapDimensionLinks(shape,ids) {
    if (!shape.links) return shape;
    const links={};
    for (const [end,link] of Object.entries(shape.links)) {
        if (ids.has(link.host)) links[end]={...link,host:ids.get(link.host)};
    }
    return {...shape,links};
}
