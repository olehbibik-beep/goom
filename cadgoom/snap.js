import {distance, frame, point, projectOntoEdge, vector, wallEdges} from './geometry.js?v=5';
import {wallOutline, wallParts} from './construction.js?v=7';
import {dimensionPoints} from './render.js?v=7';

const edgesCache = new WeakMap();
const lineKinds = ['line','arrow','barrier','gateSpan','wicketSpan'];

function planEdges(shapes) {
    if (edgesCache.has(shapes)) return edgesCache.get(shapes);
    const parts = wallParts(shapes);
    const outlines = parts.flatMap(part => wallOutline(part,parts).map(([a,b]) => ({a,b,id:part.wall.shape.id})));
    const walls = shapes.flatMap(shape => wallEdges(shape).map(edge => ({...edge,id:shape.id,half:shape.thickness/2})));
    const lines = shapes.flatMap(shape => {
        if (lineKinds.includes(shape.kind)) return [shape];
        if (shape.kind !== 'dimension') return [];
        const [a,b] = dimensionPoints(shape);
        return [{a,b,id:shape.id},{a:shape.a,b:a,id:shape.id},{a:shape.b,b,id:shape.id}];
    });
    const edges = {outlines,walls,lines};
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

export function findSnap(shapes, cursor, radius, {joinWalls,exclude} = {}) {
    const {outlines,walls,lines} = planEdges(shapes);
    const near = [];
    const best = {};
    function consider(type, at, gap = distance(cursor,at)) {
        if (gap <= radius && (!best[type] || gap < best[type].gap)) best[type] = {at,type,gap};
    }
    for (const edge of joinWalls ? [...walls,...lines] : [...outlines,...lines]) {
        if (edge.id===exclude) continue;
        const {a,b,half=0} = edge;
        const reach = radius+half;
        if (cursor.x<Math.min(a.x,b.x)-reach || cursor.x>Math.max(a.x,b.x)+reach
            || cursor.y<Math.min(a.y,b.y)-reach || cursor.y>Math.max(a.y,b.y)+reach) continue;
        const {direction,normal,length} = frame(a,b);
        if (!length) continue;
        for (const end of [a,b]) {
            // From either corner of a wall cap, connect to its centre so the wall joint closes.
            const across = vector(end,cursor);
            const shift = Math.max(-half,Math.min(half,across.x*normal.x+across.y*normal.y));
            consider('endpoint',end,distance(cursor,point(end,normal,shift)));
        }
        const hit = projectOntoEdge(cursor,edge);
        if (hit.distance>reach) continue;
        near.push(edge);
        consider('edge',point(a,direction,hit.offset),Math.max(0,hit.distance-half));
    }
    if (best.endpoint) return best.endpoint;
    for (let i=0;i<near.length;i++) {
        for (let j=i+1;j<near.length;j++) {
            const at = intersection(near[i],near[j]);
            if (at) consider('intersection',at);
        }
    }
    return best.intersection || best.edge;
}
