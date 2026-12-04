import {distance, frame, isOpening, point, wallEdges} from './geometry.js?v=5';

const geometry = new WeakMap();

export function wallParts(shapes) {
    if (geometry.has(shapes)) return geometry.get(shapes);
    const walls = shapes.flatMap(shape => wallEdges(shape).map((edge,index) => ({...edge,index,shape})));
    const endpoints = new Map();
    const key = p => `${p.x},${p.y}`;
    for (const wall of walls) {
        for (const p of [wall.a,wall.b]) endpoints.set(key(p),(endpoints.get(key(p)) || 0) + 1);
    }
    const wallsById = new Map(walls.map(wall => [`${wall.shape.id}:${wall.index}`,wall]));
    const openings = shapes.filter(isOpening).map(opening => {
        const host = wallsById.get(`${opening.host}:${opening.edge}`);
        const {direction,normal} = frame(host.a,host.b);
        const a = point(host.a,direction,opening.offset-opening.width/2);
        const b = point(host.a,direction,opening.offset+opening.width/2);
        return {host,a,b,normal};
    });
    const parts = walls.flatMap(wall => {
        const {direction,normal,length} = frame(wall.a,wall.b);
        const half = wall.shape.thickness / 2;
        let start = endpoints.get(key(wall.a)) > 1 ? -half : 0;
        const limit = length + (endpoints.get(key(wall.b)) > 1 ? half : 0);
        const cuts = [];
        for (const opening of openings) {
            if (Math.abs(dot(normal,opening.normal)) < .99999) continue;
            const a = delta(opening.a,wall.a), b = delta(opening.b,wall.a);
            const thickness = half+opening.host.shape.thickness/2;
            if (Math.max(Math.abs(dot(a,normal)),Math.abs(dot(b,normal))) >= thickness-.02) continue;
            const first = dot(a,direction), last = dot(b,direction);
            const lo = Math.max(start,Math.min(first,last));
            const hi = Math.min(limit,Math.max(first,last));
            if (hi>lo) cuts.push([lo,hi]);
        }
        const rectangles = [];
        function add(end) {
            if (end - start < 1) return;
            const a = point(wall.a,direction,start), b = point(wall.a,direction,end);
            const corners = [point(a,normal,half),point(b,normal,half),point(b,normal,-half),point(a,normal,-half)];
            rectangles.push({wall,a,b,direction,normal,half,corners});
        }
        for (const [lo,hi] of cuts.sort((a,b)=>a[0]-b[0])) {
            add(lo);
            start = Math.max(start,hi);
        }
        add(limit);
        return rectangles;
    });
    geometry.set(shapes,parts);
    return parts;
}

const dot = (a,b) => a.x*b.x+a.y*b.y;
const delta = (a,b) => ({x:a.x-b.x,y:a.y-b.y});

// Clip a parametric line to a wall rectangle in the wall's local coordinates.
export function interval(a, b, part) {
    const from = delta(a,part.a), vector = delta(b,a);
    let lo = 0, hi = 1;
    for (const [axis,min,max] of [[part.direction,0,distance(part.a,part.b)],[part.normal,-part.half,part.half]]) {
        const origin = dot(from,axis), velocity = dot(vector,axis);
        if (Math.abs(velocity) < 1e-8) {
            if (origin < min || origin > max) return null;
            continue;
        }
        const enter = (min-origin)/velocity, exit = (max-origin)/velocity;
        lo = Math.max(lo,Math.min(enter,exit));
        hi = Math.min(hi,Math.max(enter,exit));
        if (lo >= hi) return null;
    }
    return [lo,hi];
}

export function wallOutline(part, parts) {
    if (part.outline) return part.outline;
    const bounds = corners => ({
        left:Math.min(...corners.map(p=>p.x)),right:Math.max(...corners.map(p=>p.x)),
        top:Math.min(...corners.map(p=>p.y)),bottom:Math.max(...corners.map(p=>p.y))
    });
    const box = part.bounds ||= bounds(part.corners);
    const neighbors = parts.filter(other => {
        if (part === other) return false;
        const area = other.bounds ||= bounds(other.corners);
        return box.left <= area.right+.02 && box.right+.02 >= area.left
            && box.top <= area.bottom+.02 && box.bottom+.02 >= area.top;
    });
    part.outline = part.corners.flatMap((a,index) => {
        const b = part.corners[(index+1)%4];
        const {normal} = frame(a,b);
        const shiftedA = point(a,normal,.015), shiftedB = point(b,normal,.015);
        const covered = neighbors.map(other => interval(shiftedA,shiftedB,other)).filter(Boolean).sort((a,b)=>a[0]-b[0]);
        const segments = [];
        let start = 0;
        for (const [lo,hi] of covered) {
            if (lo > start) segments.push([point(a,delta(b,a),start),point(a,delta(b,a),lo)]);
            start = Math.max(start,hi);
        }
        if (start < 1) segments.push([point(a,delta(b,a),start),b]);
        return segments;
    });
    return part.outline;
}

export function openingEdge(shapes, opening) {
    const host = shapes.find(item => item.id === opening.host);
    return host && wallEdges(host)[opening.edge];
}

export function freeGate(shape) {
    const width=distance(shape.a,shape.b);
    return {...shape,kind:shape.kind==='gateSpan'?'gate':'wicket',width,offset:width/2};
}

export function swingLeaves(edge,opening) {
    const {direction,normal}=frame(edge.a,edge.b);
    const a=point(edge.a,direction,opening.offset-opening.width/2);
    const b=point(edge.a,direction,opening.offset+opening.width/2);
    const hinge=opening.hinge ?? 1;
    const hinges=opening.kind==='gate'?[1,-1]:[hinge];
    return hinges.map(side=>{
        const pivot=side===1?a:b, radius=opening.width/hinges.length;
        const angle=Math.atan2(direction.y*side,direction.x*side), sweep=opening.side*side*Math.PI/2;
        return {pivot,radius,angle,sweep,leaf:point(pivot,normal,radius*opening.side)};
    });
}

export function swingHit(cursor,edge,opening,tolerance) {
    return swingLeaves(edge,opening).some(({pivot,radius,angle,sweep,leaf})=>{
        const facing=Math.atan2(cursor.y-pivot.y,cursor.x-pivot.x);
        const turn=((facing-angle)*Math.sign(sweep)+Math.PI*2)%(Math.PI*2);
        return (turn<=Math.abs(sweep) && Math.abs(distance(cursor,pivot)-radius)<tolerance)
            || segmentDistance(cursor,pivot,leaf)<tolerance;
    });
}

function segmentDistance(p,a,b) {
    const along=frame(a,b).direction, local=delta(p,a);
    const offset=Math.max(0,Math.min(distance(a,b),dot(local,along)));
    return distance(p,point(a,along,offset));
}
