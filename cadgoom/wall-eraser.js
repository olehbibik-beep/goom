import {clamp, distance, dot, isOpening, point, segmentCrossings, vector, wallGaps} from './geometry.js?v=12';
import {parallelCut, planWalls, wallParts} from './construction.js?v=18';

export function eraseWallAt(shapes,at,tolerance) {
    const parts=wallParts(shapes);
    let best;
    for (const part of parts) {
        if (!eraseHit(part,at,tolerance)) continue;
        const gap=Math.abs(dot(vector(part.a,at),part.normal));
        if (!best || gap<best.gap) best={part,gap};
    }
    return best?.part.wall;
}

function eraseHit(target,at,tolerance) {
    const local=vector(target.a,at);
    const along=local.x*target.normal.y-local.y*target.normal.x;
    return along>=-tolerance && along<=distance(target.a,target.b)+tolerance
        && Math.abs(dot(local,target.normal))<=target.half+tolerance;
}

export function erasePoint(shapes,wall,raw,step,tolerance) {
    const along=clamp(dot(vector(wall.a,raw),wall.direction),0,wall.length);
    if (!step) return along;
    const marks=[0,wall.length];
    for (const part of wallParts(shapes)) {
        if (part.wall===wall) marks.push(part.from,part.to);
        else if (Math.abs(dot(wall.normal,part.normal))<.99999) {
            for (const [fraction] of segmentCrossings(wall,part)) marks.push(fraction*wall.length);
        }
    }
    let best=null, nearest=tolerance;
    for (const mark of marks) {
        const gap=Math.abs(mark-along);
        if (gap<nearest) { best=mark; nearest=gap; }
    }
    return best ?? clamp(Math.round(along/step)*step,0,wall.length);
}

export function eraseRange(wall,start,end) {
    if (Math.abs(end-start)<1) return null;
    return {a:point(wall.a,wall.direction,Math.min(start,end)),b:point(wall.a,wall.direction,Math.max(start,end)),
        normal:wall.normal,half:wall.half};
}

export function eraseSpan(shapes,target) {
    const changed=new Map();
    const erasedOpenings=new Set();
    const openings=shapes.filter(isOpening);
    for (const wall of planWalls(shapes)) {
        const cut=parallelCut(wall,target);
        if (!cut) continue;
        for (const opening of openings) {
            if (opening.host===wall.shape.id && opening.edge===wall.index
                && opening.offset+opening.width/2>cut[0]+.02 && opening.offset-opening.width/2<cut[1]-.02) {
                erasedOpenings.add(opening.id);
            }
        }
        const shape=changed.get(wall.shape.id)||wall.shape;
        const gaps=(shape.gaps||[]).filter(gap=>gap.edge!==wall.index);
        const spans=[...wallGaps(shape,wall.index,wall.length),cut].sort((a,b)=>a[0]-b[0]);
        const merged=[];
        for (const [lo,hi] of spans) {
            const last=merged.at(-1);
            if (last && last[1]>=lo-.01) last[1]=Math.max(last[1],hi);
            else merged.push([lo,hi]);
        }
        gaps.push(...merged.map(([lo,hi])=>({edge:wall.index,from:lo/wall.length,to:hi/wall.length})));
        changed.set(shape.id,{...shape,gaps});
    }
    return shapes.filter(shape=>!erasedOpenings.has(shape.id)).map(shape=>changed.get(shape.id)||shape)
        .filter(shape=>shape.kind!=='wall' || !shape.gaps?.some(gap=>gap.from===0 && gap.to===1));
}
