import {validatePlan} from './geometry.js?v=23';

export function scaleDrawingShapes(shapes,factor,anchor) {
    const map=point=>({x:anchor.x+(point.x-anchor.x)*factor,y:anchor.y+(point.y-anchor.y)*factor});
    return shapes.map(shape=>{
        const next={...shape};
        for (const end of ['a','b']) if (shape[end]) next[end]=map(shape[end]);
        if (shape.vertices) next.vertices=shape.vertices.map(map);
        if (shape.roomPoint) next.roomPoint=map(shape.roomPoint);
        if (shape.dash) next.dash=shape.dash.map(length=>length*factor);
        for (const key of ['offset','width','thickness','height','extension','weight','columnWidth','cutTolerance']) {
            if (Number.isFinite(shape[key])) next[key]=shape[key]*factor;
        }
        return next;
    });
}

export function withCadScale(plan, scale) {
    const bg=plan.background;
    if (!bg?.source||!Number.isFinite(scale)||scale<=0) return null;
    const factor=scale/(bg.modelScale??1);
    if (factor===1&&!bg.estimatedScale) return plan;
    const next={...plan,shapes:scaleDrawingShapes(plan.shapes,factor,bg.a),
        background:{...bg,width:bg.width*factor,modelScale:scale,estimatedScale:false}};
    return validatePlan(next)?next:null;
}
