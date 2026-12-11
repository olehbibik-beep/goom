import {wallParts} from './construction.js?v=23';
import {containsPoint,enclosedFaces} from './enclosure.js?v=12';
import {distance,isBoundRoom} from './geometry.js?v=23';
import {areaOf,columnSides,openingLinks} from './pdf-rooms.js?v=23';

const layouts=new WeakMap();

export function pdfRooms(shapes,background) {
    const source=background?.source;
    if (source?.type!=='pdf'||background.mode==='original') return [];
    const unit=background.modelScale??100;
    const cached=layouts.get(shapes);
    if (cached?.id===source.id&&cached.unit===unit) return cached.rooms;
    const walls=wallParts(shapes,true);
    const openings=shapes.filter(shape=>shape.sourceId===source.id&&['doorSpan','windowSpan'].includes(shape.kind));
    const columns=shapes.filter(shape=>shape.sourceId===source.id&&shape.kind==='fixture'&&shape.symbol==='squareColumn')
        .map(shape=>({...shape,columnWidth:(shape.columnWidth??400)*shape.size}));
    const faces=enclosedFaces([...walls,...openingLinks(openings,walls,unit),...columns.flatMap(columnSides)]);
    const rooms=[];
    for (const face of faces) {
        const area=areaOf(face);
        if (area<19*unit*unit||columns.some(column=>area<=column.columnWidth**2*1.04&&containsPoint(face,column.a))) continue;
        const perimeter=face.reduce((sum,at,i)=>sum+distance(at,face[(i+1)%face.length]),0);
        if (area/perimeter<.20*unit) continue;
        const points=face.map(({x,y})=>({x,y}));
        const bounds=points.reduce((box,at)=>({left:Math.min(box.left,at.x),right:Math.max(box.right,at.x),
            top:Math.min(box.top,at.y),bottom:Math.max(box.bottom,at.y)}),{left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity});
        rooms.push({points,bounds,area});
    }
    rooms.sort((a,b)=>a.area-b.area);
    layouts.set(shapes,{id:source.id,unit,rooms});
    return rooms;
}

export function roomAt(rooms,at) {
    return rooms.find(({bounds,points})=>at.x>bounds.left&&at.x<bounds.right&&at.y>bounds.top&&at.y<bounds.bottom&&containsPoint(points,at));
}

export function traceRoom(ctx,room) {
    ctx.beginPath();
    for (const [i,at] of room.points.entries()) {
        if (i===0) ctx.moveTo(at.x,at.y);
        else ctx.lineTo(at.x,at.y);
    }
    ctx.closePath();
}

function roomPoint({points,bounds}) {
    const center={x:(bounds.left+bounds.right)/2,y:(bounds.top+bounds.bottom)/2};
    if (containsPoint(points,center)) return center;
    for (const y of [.5,.25,.75,.125,.875]) {
        const row=bounds.top+(bounds.bottom-bounds.top)*y;
        const hits=[];
        for (const [i,a] of points.entries()) {
            const b=points[(i+1)%points.length];
            if ((a.y>row)!==(b.y>row)) hits.push(a.x+(b.x-a.x)*(row-a.y)/(b.y-a.y));
        }
        hits.sort((a,b)=>a-b);
        let best=0, x;
        for (let i=1;i<hits.length;i+=2) {
            if (hits[i]-hits[i-1]>best) {best=hits[i]-hits[i-1];x=(hits[i]+hits[i-1])/2;}
        }
        if (best) return {x,y:row};
    }
    return center;
}

export function updatePdfRoomShapes(shapes,background,limit,create=false) {
    if (background?.source?.type!=='pdf') return shapes;
    const id=background.source.id;
    const rooms=shapes.filter(shape=>isBoundRoom(shape)&&shape.sourceId===id);
    if (!create&&!rooms.length) return shapes;
    const faces=pdfRooms(shapes,{...background,mode:'edit'});
    const byFace=new Map();
    for (const room of rooms) {
        const face=roomAt(faces,room.roomPoint);
        if (face&&!byFace.has(face)) byFace.set(face,room);
    }
    const objects=shapes.filter(shape=>!isBoundRoom(shape)||shape.sourceId!==id);
    for (const face of faces) {
        const previous=byFace.get(face);
        if ((!previous&&!create)||face.points.length>2048||objects.length>=limit) continue;
        const {left,top,right,bottom}=face.bounds;
        objects.push({id:previous?.id??crypto.randomUUID(),sourceId:id,kind:'room',title:previous?.title??'',
            a:{x:left,y:top},b:{x:right,y:bottom},vertices:face.points,roomPoint:previous?.roomPoint??roomPoint(face)});
    }
    return objects;
}
