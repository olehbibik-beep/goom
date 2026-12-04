import {distance, frame, isOpening, isOpeningSpan, point, polylineEdges, projectOntoEdge, vector} from './geometry.js?v=14';
import {openingEdge, wallOutline, wallParts} from './construction.js?v=14';
import {dimensionPoints} from './render.js?v=14';

const edgesCache = new WeakMap();
const lineKinds = ['line','arrow','barrier'];

function planEdges(shapes) {
    if (edgesCache.has(shapes)) return edgesCache.get(shapes);
    const parts = wallParts(shapes);
    const outlines = parts.flatMap(part => wallOutline(part,parts).map(([a,b]) => ({a,b,id:part.wall.shape.id,source:{part}})));
    const walls = parts.map(part=>({a:part.a,b:part.b,half:part.half,id:part.wall.shape.id,source:{part}}));
    const lines = shapes.flatMap(shape => {
        if (lineKinds.includes(shape.kind)||isOpeningSpan(shape)) return [{...shape,source:{shape}}];
        if (shape.kind==='polyline') return polylineEdges(shape).map((edge,vertex)=>({...edge,id:shape.id,source:{shape,edge,vertex}}));
        if (shape.kind !== 'dimension') return [];
        const [a,b] = dimensionPoints(shape);
        return [{a,b,id:shape.id},{a:shape.a,b:a,id:shape.id},{a:shape.b,b,id:shape.id}];
    });
    const contacts=shapes.flatMap(shape=>{
        if (shape.kind==='fixture') return [{at:shape.a,source:{shape,link:{host:shape.id,t:0}}}];
        if (!isOpening(shape)) return [];
        const edge=openingEdge(shapes,shape);
        const wall=shapes.find(candidate=>candidate.id===shape.host);
        const {direction,normal}=frame(edge.a,edge.b);
        return [0,1].flatMap(t=>{
            const jamb=point(edge.a,direction,shape.offset+(t-.5)*shape.width);
            const sides=shape.kind==='window'?[-1,-.64,0,.64,1]:[-1,0,1];
            return sides.map(side=>({at:point(jamb,normal,side*wall.thickness/2),source:{shape,link:{host:shape.id,t,side}}}));
        });
    });
    const edges = {outlines,walls,lines,contacts};
    edgesCache.set(shapes,edges);
    return edges;
}

const cross = (a,b) => a.x*b.y-a.y*b.x;

function intersection(first, second) {
    const a = vector(first.a,first.b);
    const b = vector(second.a,second.b);
    const offset = vector(first.a,second.a);
    const divisor = cross(a,b);
    if (Math.abs(divisor)<1e-8) return null;
    const t = cross(offset,b)/divisor;
    const u = cross(offset,a)/divisor;
    return t>=0 && t<=1 && u>=0 && u<=1 ? point(first.a,a,t) : null;
}

export function findSnap(shapes, cursor, radius, {joinWalls,exclude,dimension} = {}) {
    const {outlines,walls,lines,contacts} = planEdges(shapes);
    const near = [];
    const best = {};
    function consider(type, at, source, gap = distance(cursor,at)) {
        if (gap<=radius && (!best[type] || gap<best[type].gap-1e-8)) best[type]={at,type,gap,source};
    }
    if (dimension) for (const {at,source} of contacts) consider('endpoint',at,source);
    for (const edge of joinWalls ? [...walls,...lines] : [...outlines,...lines]) {
        if (edge.id===exclude || (dimension && !edge.source)) continue;
        const {a,b} = edge;
        const half=dimension?0:edge.half||0;
        const reach = radius+half;
        if (cursor.x<Math.min(a.x,b.x)-reach || cursor.x>Math.max(a.x,b.x)+reach
            || cursor.y<Math.min(a.y,b.y)-reach || cursor.y>Math.max(a.y,b.y)+reach) continue;
        const {direction,normal,length} = frame(a,b);
        if (!length) continue;
        for (const end of [a,b]) {
            // From either corner of a wall cap, connect to its centre so the wall joint closes.
            const across = vector(end,cursor);
            const shift = Math.max(-half,Math.min(half,across.x*normal.x+across.y*normal.y));
            consider('endpoint',end,edge.source,distance(cursor,point(end,normal,shift)));
        }
        const hit = projectOntoEdge(cursor,edge);
        if (hit.distance>reach) continue;
        near.push(edge);
        consider('edge',point(a,direction,hit.offset),edge.source,Math.max(0,hit.distance-half));
    }
    if (best.endpoint) return best.endpoint;
    for (let i=0;i<near.length;i++) {
        for (let j=i+1;j<near.length;j++) {
            const at = intersection(near[i],near[j]);
            if (at) consider('intersection',at,near[i].source||near[j].source);
        }
    }
    return best.intersection || best.edge;
}
