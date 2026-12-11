import {clamp, cross, distance, dot, frame, isOpening, isOpeningSpan, point, segmentCrossings, vector, wallEdges, wallGaps} from './geometry.js?v=22';

const geometry = new WeakMap();
const solidGeometry = new WeakMap();
const precision = .01;

export function planWalls(shapes) {
    return shapes.flatMap(shape=>wallEdges(shape).map((edge,index)=>({
        ...edge,...frame(edge.a,edge.b),index,shape,half:shape.thickness/2
    })));
}

// Project a cut through layers of the same wall, including reversed wall axes.
export function parallelCut(wall,span) {
    const tolerance=span.cutTolerance??0;
    if (Math.abs(dot(wall.normal,span.normal))<(tolerance?.985:.99999)) return null;
    const a=vector(wall.a,span.a), b=vector(wall.a,span.b);
    if (Math.max(Math.abs(dot(a,wall.normal)),Math.abs(dot(b,wall.normal)))>=Math.max(.02,wall.half+span.half+tolerance-.02)) return null;
    const first=dot(a,wall.direction), last=dot(b,wall.direction);
    const lo=clamp(Math.min(first,last),0,wall.length), hi=clamp(Math.max(first,last),0,wall.length);
    return hi-lo>precision?[lo,hi]:null;
}

function joinedCorners(first,second) {
    if (!first.part.half||!second.part.half) return;
    const turn=cross(first.along,second.along);
    if (Math.abs(turn)<1e-8) return;
    const left=point(first.at,first.side,first.part.half);
    const right=point(first.at,first.side,-first.part.half);
    const otherRight=point(second.at,second.side,-second.part.half);
    const otherLeft=point(second.at,second.side,second.part.half);
    const alongLeft=cross(vector(left,otherRight),second.along)/turn;
    const alongRight=cross(vector(right,otherLeft),second.along)/turn;
    const a=point(left,first.along,alongLeft), b=point(right,first.along,alongRight);
    const limit=4*Math.max(first.part.half,second.part.half);
    if (Math.max(distance(a,first.at),distance(b,first.at))>limit) return;
    const runsIntoPart=(end,p)=>dot(vector(end.at,p),end.along)>distance(end.part.a,end.part.b)*.45;
    if ([a,b].some(p=>runsIntoPart(first,p)||runsIntoPart(second,p))) return;
    first.part[first.end]=first.start?[a,b]:[b,a];
    second.part[second.end]=second.start?[b,a]:[a,b];
}

function makeCorners(parts) {
    const ends=new Map();
    for (const part of parts) {
        for (const start of [true,false]) {
            const at=start?part.a:part.b, sign=start?1:-1;
            const end=start?'capA':'capB';
            part[end]=[point(at,part.normal,part.half),point(at,part.normal,-part.half)];
            const key=`${Math.round(at.x/precision)},${Math.round(at.y/precision)}`;
            if (!ends.has(key)) ends.set(key,[]);
            ends.get(key).push({part,at,start,end,along:{x:sign*part.direction.x,y:sign*part.direction.y},
                side:{x:sign*part.normal.x,y:sign*part.normal.y}});
        }
    }
    for (const group of ends.values()) if (group.length===2) joinedCorners(...group);
    for (const part of parts) part.corners=[part.capA[0],part.capB[0],part.capB[1],part.capA[1]];
}

export function wallParts(shapes, sealOpenings = false) {
    const cache=sealOpenings?solidGeometry:geometry;
    if (cache.has(shapes)) return cache.get(shapes);
    const walls=planWalls(shapes);
    const wallsById=new Map(walls.map(wall=>[`${wall.shape.id}:${wall.index}`,wall]));
    const openings=sealOpenings?[]:shapes.filter(isOpening).map(opening=>{
        const host=wallsById.get(`${opening.host}:${opening.edge}`);
        return {
            a:point(host.a,host.direction,opening.offset-opening.width/2),
            b:point(host.a,host.direction,opening.offset+opening.width/2),
            normal:host.normal,half:host.half
        };
    });
    const imported=sealOpenings?[]:shapes.filter(shape=>shape.sourceId&&isOpeningSpan(shape)&&!shape.suggested).map(shape=>{
        const {normal,length}=frame(shape.a,shape.b);
        return {...shape,normal,half:(shape.thickness??Math.min(200,length*.22))/2};
    });
    const parts=walls.flatMap(wall=>{
        const cuts=wallGaps(wall.shape,wall.index,wall.length);
        for (const opening of openings) {
            const cut=parallelCut(wall,opening);
            if (cut) cuts.push(cut);
        }
        for (const opening of imported) {
            if (opening.sourceId!==wall.shape.sourceId) continue;
            const cut=parallelCut(wall,opening);
            if (cut) cuts.push(cut);
        }
        let from=0;
        const spans=[];
        function add(to) {
            if (to-from<precision) return;
            const a=from===0?wall.a:point(wall.a,wall.direction,from);
            const b=to===wall.length?wall.b:point(wall.a,wall.direction,to);
            spans.push({wall,from,to,a,b,direction:wall.direction,normal:wall.normal,half:wall.half});
        }
        for (const [lo,hi] of cuts.sort((a,b)=>a[0]-b[0])) {
            add(lo);
            from=Math.max(from,hi);
        }
        add(wall.length);
        return spans;
    });
    makeCorners(parts);
    cache.set(shapes,parts);
    return parts;
}

// Clip a parametric line to a convex wall span, including its mitered ends.
export function interval(a,b,part) {
    if (!part.half) {
        const hits=segmentCrossings({a,b},part).map(([time])=>time);
        return hits.length?[Math.min(...hits),Math.max(...hits)]:null;
    }
    const motion=vector(a,b);
    let lo=0, hi=1;
    for (const [i,start] of part.corners.entries()) {
        const edge=vector(start,part.corners[(i+1)%part.corners.length]);
        const origin=cross(edge,vector(start,a)), velocity=cross(edge,motion);
        if (Math.abs(velocity)<1e-8) {
            if (origin>1e-8) return null;
            continue;
        }
        if (velocity<0) lo=Math.max(lo,-origin/velocity);
        else hi=Math.min(hi,-origin/velocity);
        if (lo>=hi) return null;
    }
    return [lo,hi];
}

export function wallOutline(part, parts) {
    if (!part.half) return [[part.a,part.b]];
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
        const {normal,length} = frame(a,b);
        const minSpan = .02/length;
        const shiftedA = point(a,normal,.015), shiftedB = point(b,normal,.015);
        const covered = neighbors.map(other => interval(shiftedA,shiftedB,other)).filter(Boolean).sort((a,b)=>a[0]-b[0]);
        const segments = [];
        let start = 0;
        for (const [lo,hi] of covered) {
            if (lo-start>minSpan) segments.push([point(a,vector(a,b),start),point(a,vector(a,b),lo)]);
            start = Math.max(start,hi);
        }
        if (1-start>minSpan) segments.push([point(a,vector(a,b),start),b]);
        return segments;
    });
    return part.outline;
}

export function openingEdge(shapes, opening) {
    const host = shapes.find(item => item.id === opening.host);
    return host && wallEdges(host)[opening.edge];
}

export function freeOpening(shape) {
    const width=distance(shape.a,shape.b);
    return {...shape,kind:shape.kind.slice(0,-4),width,offset:width/2};
}

export function swingLeaves(edge,opening) {
    const {direction,normal}=frame(edge.a,edge.b);
    const a=point(edge.a,direction,opening.offset-opening.width/2);
    const b=point(edge.a,direction,opening.offset+opening.width/2);
    const hinge=opening.hinge ?? 1;
    const hinges=opening.kind==='gate'?[1,-1]:opening.fixedLeaf?[hinge,-hinge]:[hinge];
    return hinges.map(side=>{
        const fixed=Boolean(opening.fixedLeaf && side!==hinge);
        const pivot=side===1?a:b;
        const radius=opening.fixedLeaf?opening.width*(fixed?1/3:2/3):opening.width/hinges.length;
        const angle=Math.atan2(direction.y*side,direction.x*side);
        const sweep=opening.side*side*(fixed?Math.PI/12:Math.PI/2);
        const leaf=fixed?point(pivot,{x:Math.cos(angle+sweep),y:Math.sin(angle+sweep)},radius)
            :point(pivot,normal,radius*opening.side);
        return {pivot,radius,angle,sweep,leaf,fixed};
    });
}

export function swingHit(cursor,edge,opening,tolerance) {
    return swingLeaves(edge,opening).some(({pivot,radius,angle,sweep,leaf,fixed})=>{
        const facing=Math.atan2(cursor.y-pivot.y,cursor.x-pivot.x);
        const turn=((facing-angle)*Math.sign(sweep)+Math.PI*2)%(Math.PI*2);
        return (!fixed && turn<=Math.abs(sweep) && Math.abs(distance(cursor,pivot)-radius)<tolerance)
            || segmentDistance(cursor,pivot,leaf)<tolerance;
    });
}

function segmentDistance(p,a,b) {
    const along=frame(a,b).direction, local=vector(a,p);
    const offset=Math.max(0,Math.min(distance(a,b),dot(local,along)));
    return distance(p,point(a,along,offset));
}
