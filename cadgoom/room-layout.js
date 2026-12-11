import {wallParts} from './construction.js?v=22';
import {containsPoint,enclosedFaces} from './enclosure.js?v=12';
import {distance} from './geometry.js?v=22';
import {areaOf,columnSides,openingLinks} from './pdf-rooms.js?v=22';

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
