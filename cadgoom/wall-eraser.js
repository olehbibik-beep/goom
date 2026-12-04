import {clamp, distance, dot, point, segmentCrossings, vector, wallGaps} from './geometry.js?v=8';
import {parallelCut, planWalls, wallParts} from './construction.js?v=8';

export function eraseTarget(shapes,at,tolerance) {
    const parts=wallParts(shapes);
    let best;
    for (const part of parts) {
        if (!eraseHit(part,at,tolerance)) continue;
        const gap=Math.abs(dot(vector(part.a,at),part.normal));
        if (!best || gap<best.gap) best={part,gap};
    }
    if (!best) return null;
    const {part}=best, {wall}=part;
    const hit=clamp(dot(vector(wall.a,at),wall.direction),part.from,part.to);
    let from=part.from, to=part.to;
    for (const other of parts) {
        if (other.wall===wall || Math.abs(dot(wall.normal,other.normal))>.99999) continue;
        for (const [fraction] of segmentCrossings(wall,other)) {
            const cut=fraction*wall.length;
            if (cut<=hit && cut>from) from=cut;
            if (cut>hit && cut<to) to=cut;
        }
    }
    if (from===0 && to===wall.length && to>900) {
        from=clamp(hit-450,0,to-900);
        to=from+900;
    }
    return {a:point(wall.a,wall.direction,from),b:point(wall.a,wall.direction,to),normal:wall.normal,half:wall.half};
}

export function eraseHit(target,at,tolerance) {
    const local=vector(target.a,at);
    const along=local.x*target.normal.y-local.y*target.normal.x;
    return along>=-tolerance && along<=distance(target.a,target.b)+tolerance
        && Math.abs(dot(local,target.normal))<=target.half+tolerance;
}

export function eraseSpan(shapes,target) {
    const changed=new Map();
    for (const wall of planWalls(shapes)) {
        const cut=parallelCut(wall,target);
        if (!cut) continue;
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
    return shapes.map(shape=>changed.get(shape.id)||shape)
        .filter(shape=>shape.kind!=='wall' || !shape.gaps?.some(gap=>gap.from===0 && gap.to===1));
}
