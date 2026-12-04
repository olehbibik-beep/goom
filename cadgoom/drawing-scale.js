import {validatePlan} from './geometry.js?v=15';

export function withCadScale(plan, scale) {
    const bg=plan.background;
    if (bg?.source?.type!=='cad'||!Number.isFinite(scale)||scale<=0) return null;
    const factor=scale/(bg.modelScale??1);
    if (factor===1) return plan;
    const map=point=>({x:bg.a.x+(point.x-bg.a.x)*factor,y:bg.a.y+(point.y-bg.a.y)*factor});
    const shapes=plan.shapes.map(shape=>{
        const next={...shape};
        for (const end of ['a','b']) if (shape[end]) next[end]=map(shape[end]);
        if (shape.vertices) next.vertices=shape.vertices.map(map);
        for (const key of ['offset','width','thickness','height','extension','weight']) {
            if (Number.isFinite(shape[key])) next[key]=shape[key]*factor;
        }
        return next;
    });
    const next={...plan,shapes,background:{...bg,width:bg.width*factor,modelScale:scale}};
    return validatePlan(next)?next:null;
}
