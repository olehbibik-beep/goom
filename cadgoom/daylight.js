import {frame, point} from './geometry.js?v=5';
import {interval, openingEdge, wallParts} from './construction.js?v=7';

// Each ray stops at the first wall. Multiple bands give the light a soft falloff.
export function drawDaylight(ctx, shapes, amount, theme = 'dark') {
    if (!amount) return;
    const windows = shapes.filter(shape=>shape.kind==='window');
    if (!windows.length) return;
    const rooms = shapes.filter(shape=>shape.kind==='room');
    const parts = wallParts(shapes);
    if (!parts.length) return;
    const xs=parts.flatMap(part=>[part.a.x,part.b.x]), ys=parts.flatMap(part=>[part.a.y,part.b.y]);
    const center={x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2};
    const onPaper = theme==='light' || theme==='mono';
    const nearColor = onPaper ? '226,168,61' : '255,221,141';
    const farColor = onPaper ? '239,189,87' : '255,215,132';
    const strength = amount * (onPaper ? 1.65 : 1);
    ctx.save();
    for (const window of windows) {
        const edge = openingEdge(shapes,window);
        const {direction,normal} = frame(edge.a,edge.b);
        const host = shapes.find(shape=>shape.id===window.host);
        const mid = point(edge.a,direction,window.offset);
        const inside = point(mid,normal,host.thickness/2+4);
        const room = rooms.find(item=>item.id===host.id);
        const side = room || rooms.some(item=>inside.x>item.a.x&&inside.x<item.b.x&&inside.y>item.a.y&&inside.y<item.b.y)
            ? 1 : Math.sign((center.x-mid.x)*normal.x+(center.y-mid.y)*normal.y) || 1;
        const reach = 450+4200*amount;
        const profiles = [[.08,1,.075],[.17,.92,.063],[.26,.84,.056],[.36,.74,.05],
            [.47,.65,.045],[.58,.56,.038],[.72,.46,.033]];
        for (const [spread,fraction,opacity] of profiles) {
            const starts=[],ends=[];
            for (let i=0;i<=24;i++) {
                const lateral=i/12-1;
                const start=point(point(mid,normal,side*(host.thickness/2+2)),direction,lateral*window.width*.485);
                const candidate=point(point(start,normal,reach*side*fraction),direction,lateral*reach*spread);
                let end=1;
                for (const part of parts) {
                    const hit=interval(start,candidate,part);
                    if (hit && hit[0]<end) end=hit[0];
                }
                starts.push(start);
                ends.push({x:start.x+(candidate.x-start.x)*end,y:start.y+(candidate.y-start.y)*end});
            }
            const edgeCenter = point(mid,normal,side*reach*fraction);
            const gradient = ctx.createLinearGradient(mid.x,mid.y,edgeCenter.x,edgeCenter.y);
            gradient.addColorStop(0,`rgba(${nearColor},${opacity*strength})`);
            gradient.addColorStop(.58,`rgba(${farColor},${opacity*strength*.55})`);
            gradient.addColorStop(1,`rgba(${farColor},0)`);
            ctx.fillStyle=gradient;
            ctx.beginPath();
            ctx.moveTo(starts[0].x,starts[0].y);
            for (const p of ends) ctx.lineTo(p.x,p.y);
            for (const p of starts.reverse()) ctx.lineTo(p.x,p.y);
            ctx.closePath();
            ctx.fill();
        }
    }
    ctx.restore();
}
