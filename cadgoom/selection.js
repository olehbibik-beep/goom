import {fixtureFrame, frame, isBoundRoom, isOpening, isOpeningSpan, isSwinging, noteFrame, point, polylineEdges} from './geometry.js?v=23';
import {freeOpening, openingEdge, swingLeaves, wallParts} from './construction.js?v=23';
import {dimensionPoints} from './render.js?v=23';

export function selectionRect(a,b) {
    return {left:Math.min(a.x,b.x),right:Math.max(a.x,b.x),top:Math.min(a.y,b.y),bottom:Math.max(a.y,b.y)};
}

function lineIntersects(a,b,rect) {
    let start=0,end=1;
    for (const [from,to,min,max] of [[a.x,b.x,rect.left,rect.right],[a.y,b.y,rect.top,rect.bottom]]) {
        const delta=to-from;
        if (!delta) {
            if (from<min||from>max) return false;
        } else {
            const first=(min-from)/delta,last=(max-from)/delta;
            start=Math.max(start,Math.min(first,last));
            end=Math.min(end,Math.max(first,last));
            if (start>end) return false;
        }
    }
    return true;
}

function polygonIntersects(corners,rect) {
    if (corners.some((p,i)=>lineIntersects(p,corners[(i+1)%corners.length],rect))) return true;
    // When no edge crosses the frame, its center can still lie inside the filled footprint.
    const center={x:(rect.left+rect.right)/2,y:(rect.top+rect.bottom)/2};
    const turns=corners.map((a,i)=>{
        const b=corners[(i+1)%corners.length];
        return (b.x-a.x)*(center.y-a.y)-(b.y-a.y)*(center.x-a.x);
    });
    return turns.every(v=>v>=0)||turns.every(v=>v<=0);
}

function textIntersects(at,text,rect) {
    const width=text.length*69;
    return at.x+width>=rect.left&&at.x-width<=rect.right&&at.y+140>=rect.top&&at.y-140<=rect.bottom;
}

function swingIntersects(edge,opening,rect) {
    return swingLeaves(edge,opening).some(({pivot,leaf,angle,sweep,radius,fixed})=>{
        if (lineIntersects(pivot,leaf,rect)) return true;
        if (fixed) return false;
        let previous=point(pivot,{x:Math.cos(angle),y:Math.sin(angle)},radius);
        for(let i=1;i<=24;i++) {
            const theta=angle+sweep*i/24;
            const current=point(pivot,{x:Math.cos(theta),y:Math.sin(theta)},radius);
            if (lineIntersects(previous,current,rect)) return true;
            previous=current;
        }
        return false;
    });
}

export function selectShapes(shapes,rect) {
    const ids=new Set();
    for (const part of wallParts(shapes)) {
        if (part.half?polygonIntersects(part.corners,rect):lineIntersects(part.a,part.b,rect)) ids.add(part.wall.shape.id);
    }
    for (const shape of shapes) {
        let hit=false;
        if (shape.kind==='fixture') {
            const {w,h,cos,sin}=fixtureFrame(shape);
            const corners=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]
                .map(([x,y])=>({x:shape.a.x+x*cos-y*sin,y:shape.a.y+x*sin+y*cos}));
            hit=polygonIntersects(corners,rect);
        } else if (shape.kind==='note') {
            const {width,height,angle}=noteFrame(shape),cos=Math.cos(angle),sin=Math.sin(angle);
            const points=[[-width,-height],[width,-height],[width,height],[-width,height]]
                .map(([x,y])=>({x:shape.a.x+(x*cos-y*sin)/2,y:shape.a.y+(x*sin+y*cos)/2}));
            hit=polygonIntersects(points,rect);
        } else if (shape.kind==='polyline') hit=polylineEdges(shape).some(edge=>lineIntersects(edge.a,edge.b,rect));
        else if (shape.kind==='dimension') {
            const [a,b]=dimensionPoints(shape);
            hit=lineIntersects(a,b,rect)||lineIntersects(shape.a,a,rect)||lineIntersects(shape.b,b,rect);
        } else if (isBoundRoom(shape)) {
            const {x,y}=shape.roomPoint;
            hit=x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom;
        } else if (shape.kind==='room'&&shape.title) {
            hit=textIntersects({x:(shape.a.x+shape.b.x)/2,y:(shape.a.y+shape.b.y)/2},shape.title,rect);
        } else if (isOpening(shape)) {
            const edge=openingEdge(shapes,shape), direction=frame(edge.a,edge.b).direction;
            const a=point(edge.a,direction,shape.offset-shape.width/2);
            const b=point(edge.a,direction,shape.offset+shape.width/2);
            hit=lineIntersects(a,b,rect)||(isSwinging(shape)&&swingIntersects(edge,shape,rect));
        } else if (isOpeningSpan(shape)) {
            const opening=freeOpening(shape);
            hit=lineIntersects(shape.a,shape.b,rect)||(isSwinging(opening)&&swingIntersects(shape,opening,rect));
        } else if (['line','arrow','barrier'].includes(shape.kind)) hit=lineIntersects(shape.a,shape.b,rect);
        if (hit) ids.add(shape.id);
    }
    return ids;
}
