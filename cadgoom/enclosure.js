import {cross, point, segmentCrossings, vector} from './geometry.js?v=12';

const envelopes = new WeakMap();
const precision = .01;

// Trace bounded faces of the wall network. Shared edges and partitions split faces
// while openings in the wall network still connect to the exterior.
export function enclosedFaces(parts) {
    if (envelopes.has(parts)) return envelopes.get(parts);
    const segments = parts.map(({a,b})=>({a,b,cuts:[0,1],left:Math.min(a.x,b.x),right:Math.max(a.x,b.x)}))
        .sort((a,b)=>a.left-b.left);
    for (const [i,edge] of segments.entries()) {
        for (let j=i+1;j<segments.length && segments[j].left<=edge.right+precision;j++) {
            const next=segments[j];
            for (const [a,b] of segmentCrossings(edge,next)) {
                edge.cuts.push(a);
                next.cuts.push(b);
            }
        }
    }
    const nodes=new Map();
    function vertex(at) {
        const key=`${Math.round(at.x/precision)},${Math.round(at.y/precision)}`;
        if (!nodes.has(key)) nodes.set(key,{...at,links:new Map()});
        return nodes.get(key);
    }
    for (const edge of segments) {
        const direction=vector(edge.a,edge.b);
        let last=null;
        for (const fraction of edge.cuts.sort((a,b)=>a-b)) {
            const at=vertex(point(edge.a,direction,fraction));
            if (at===last) continue;
            if (last && !last.links.has(at)) {
                last.links.set(at,{from:last,to:at});
                at.links.set(last,{from:at,to:last});
            }
            last=at;
        }
    }
    for (const at of nodes.values()) {
        const links=[...at.links.values()].sort((a,b)=>Math.atan2(a.to.y-at.y,a.to.x-at.x)-Math.atan2(b.to.y-at.y,b.to.x-at.x));
        for (const [i,edge] of links.entries()) edge.to.links.get(at).next=links[(i+links.length-1)%links.length];
    }
    const faces=[];
    for (const node of nodes.values()) for (const edge of node.links.values()) {
        if (edge.visited) continue;
        const points=[];
        let area=0, step=edge;
        while (!step.visited) {
            step.visited=true;
            points.push(step.from);
            area+=cross(vector(edge.from,step.from),vector(edge.from,step.to));
            step=step.next;
        }
        if (area>precision) faces.push(points);
    }
    envelopes.set(parts,faces);
    return faces;
}

export function containsPoint(face,point) {
    let inside=false;
    for (const [i,a] of face.entries()) {
        const b=face[(i+1)%face.length];
        if ((a.y>point.y)!==(b.y>point.y) && point.x<a.x+(b.x-a.x)*(point.y-a.y)/(b.y-a.y)) inside=!inside;
    }
    return inside;
}
