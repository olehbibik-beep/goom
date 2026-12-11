import {dot, frame, isBoundRoom, point} from './geometry.js?v=23';
import {interval, openingEdge, wallParts} from './construction.js?v=23';
import {containsPoint, enclosedFaces} from './enclosure.js?v=12';
import {pdfRooms,roomAt,traceRoom} from './room-layout.js?v=23';

function depthAt(parts,mid,normal,side) {
    const distance=5000;
    const far=point(mid,normal,side*distance);
    const spans=parts.filter(part=>Math.abs(dot(normal,part.normal))>.99999)
        .map(part=>interval(mid,far,part)).filter(Boolean).sort((a,b)=>a[0]-b[0]);
    let depth=0;
    for (const [lo,hi] of spans) {
        if (lo*distance>depth+.02) break;
        depth=Math.max(depth,hi*distance);
    }
    return depth;
}

// Each ray stops at the first wall. Multiple bands give the light a soft falloff.
export function drawDaylight(ctx, shapes, amount, theme = 'dark', structure = shapes, background=null) {
    if (!amount) return;
    const pdfId=background?.source?.type==='pdf'&&background.source.id;
    const windows = shapes.filter(shape=>shape.kind==='window'||(pdfId&&shape.kind==='windowSpan'&&shape.sourceId===pdfId));
    if (!windows.length) return;
    const rooms = structure.filter(shape=>shape.kind==='room'&&!isBoundRoom(shape));
    const parts = wallParts(structure,true);
    if (!parts.length) return;
    const faces=pdfId?[]:enclosedFaces(parts);
    const layout=pdfRooms(structure,background), unit=background?.modelScale??100;
    const interior=p=>rooms.some(room=>p.x>room.a.x&&p.x<room.b.x&&p.y>room.a.y&&p.y<room.b.y)
        || faces.some(face=>containsPoint(face,p));
    const onPaper = theme==='light' || theme==='mono';
    const nearColor = onPaper ? '226,168,61' : '255,221,141';
    const farColor = onPaper ? '239,189,87' : '255,215,132';
    const strength = amount * (onPaper ? 1.65 : 1);
    ctx.save();
    for (const window of windows) {
        const span=window.kind==='windowSpan';
        const edge = span?window:openingEdge(shapes,window);
        if (!edge) continue;
        const {direction,normal,length} = frame(edge.a,edge.b);
        const width=span?length:window.width;
        const mid = point(edge.a,direction,span?length/2:window.offset);
        const front=depthAt(parts,mid,normal,1)+3, back=depthAt(parts,mid,normal,-1)+3;
        const probe=(sign,inset)=>{
            const first=span?Math.max(inset,.52*unit):inset;
            for (const offset of new Set([first,Math.max(first,.66*unit)])) {
                const room=roomAt(layout,point(mid,normal,sign*offset));
                if (room) return {room,offset};
            }
        };
        const forward=layout.length?probe(1,front):null, backward=layout.length?probe(-1,back):null;
        const positive=Boolean(forward)||!span&&interior(point(mid,normal,front));
        const negative=Boolean(backward)||!span&&interior(point(mid,normal,-back));
        if (positive===negative) continue;
        const side=positive?1:-1;
        const hit=positive?forward:backward;
        const inset=hit?.offset??(positive?front:back);
        const reach = 450+4200*amount;
        const profiles = [[.08,1,.075],[.17,.92,.063],[.26,.84,.056],[.36,.74,.05],
            [.47,.65,.045],[.58,.56,.038],[.72,.46,.033]];
        ctx.save();
        if (hit&&ctx.clip) {
            traceRoom(ctx,hit.room);
            ctx.clip('evenodd');
        }
        for (const [spread,fraction,opacity] of profiles) {
            const starts=[],ends=[];
            for (let i=0;i<=24;i++) {
                const lateral=i/12-1;
                const start=point(point(mid,normal,side*inset),direction,lateral*width*.485);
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
        ctx.restore();
    }
    ctx.restore();
}
