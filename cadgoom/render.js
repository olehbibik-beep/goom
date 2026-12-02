import {distance, FIXTURES, frame, isOpening, point, wallEdges} from './geometry.js?v=4';
import {openingEdge, wallOutline, wallParts} from './construction.js?v=4';

const palettes = {
    light: {ink:'#253942', wall:'#c9d3d4', glass:'#247685', selection:'#087b74', selectedWall:'#a4d6ce'},
    dark: {ink:'#c3d3de', wall:'#424c55', glass:'#58bdf6', selection:'#76d6ff', selectedWall:'#2a516c'},
    mono: {ink:'#141414',wall:'#dfdfdf',glass:'#141414',selection:'#555555',selectedWall:'#bfbfbf'},
    blueprint: {ink:'#eff6ff',wall:'#2f5985',glass:'#a3ddff',selection:'#85faff',selectedWall:'#337394'}
};
const number = new Intl.NumberFormat('cs-CZ', {maximumFractionDigits: 2});

function stroke(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
}

function fillWall(ctx, corners) {
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (const p of corners.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fill();
}

export function dimensionPoints(shape) {
    const {normal} = frame(shape.a, shape.b);
    return [point(shape.a, normal, shape.extension), point(shape.b, normal, shape.extension)];
}

function renderDimension(ctx, shape) {
    const [a, b] = dimensionPoints(shape);
    const {normal, direction, length} = frame(shape.a, shape.b);
    const flip = Math.sign(shape.extension) || 1;
    const tick = Math.min(82, length / 4);
    stroke(ctx, [shape.a, point(a, normal, flip * 85)]);
    stroke(ctx, [shape.b, point(b, normal, flip * 85)]);
    stroke(ctx, [a, b]);
    for (const at of [a, b]) {
        stroke(ctx, [point(point(at, normal, -tick), direction, -tick), point(point(at, normal, tick), direction, tick)]);
    }
    let angle = Math.atan2(direction.y, direction.x);
    if (angle > Math.PI / 2 || angle < -Math.PI / 2) angle += Math.PI;
    ctx.save();
    ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
    ctx.rotate(angle);
    ctx.font = '165px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(number.format(Math.round(length)), 0, -100);
    ctx.restore();
}

function renderOpening(ctx, edge, opening, thickness, highlighted, colors) {
    const {direction, normal} = frame(edge.a, edge.b);
    const a = point(edge.a, direction, opening.offset - opening.width / 2);
    const b = point(edge.a, direction, opening.offset + opening.width / 2);
    ctx.strokeStyle = highlighted ? colors.selection : opening.kind === 'window' ? colors.glass : colors.ink;
    if (opening.kind === 'window') {
        for (const offset of [-thickness * 0.32, 0, thickness * 0.32]) {
            stroke(ctx, [point(a, normal, offset), point(b, normal, offset)]);
        }
        return;
    }
    const hinge = opening.hinge ?? 1;
    const pivot = hinge === 1 ? a : b;
    const angle = Math.atan2(direction.y*hinge, direction.x*hinge);
    const leaf = point(pivot, normal, opening.width * opening.side);
    stroke(ctx, [pivot, leaf]);
    ctx.beginPath();
    const swing = opening.side * hinge;
    ctx.arc(pivot.x, pivot.y, opening.width, angle, angle + swing * Math.PI / 2, swing < 0);
    ctx.stroke();
}

function drawFixture(ctx, shape) {
    const {width:w,height:h}=FIXTURES[shape.symbol], l=-w/2, t=-h/2;
    ctx.save();
    ctx.translate(shape.a.x,shape.a.y);
    ctx.rotate(shape.rotation*Math.PI/180);
    ctx.scale(shape.size,shape.size);
    const box=(x,y,w,h)=>ctx.strokeRect(x,y,w,h);
    const oval=(x,y,rx,ry)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.stroke();};
    switch (shape.symbol) {
        case 'basin': case 'sink':
            box(l,t,w,h);oval(0,h*.09,w*.36,h*.31);oval(0,-h*.33,21,21);break;
        case 'toilet':
            box(l,t,w,h*.27);oval(0,h*.12,w*.48,h*.34);oval(0,h*.14,w*.29,h*.22);break;
        case 'bath':
            box(l,t,w,h);oval(0,0,w*.44,h*.37);oval(w*.34,0,28,28);break;
        case 'shower':
            box(l,t,w,h);stroke(ctx,[{x:l,y:t},{x:w*.5,y:h*.5}]);stroke(ctx,[{x:-l,y:t},{x:l,y:h*.5}]);oval(0,0,60,60);break;
        case 'bed':
            box(l,t,w,h);box(l+w*.07,t+h*.07,w*.4,h*.21);box(0,t+h*.07,w*.43,h*.21);
            stroke(ctx,[{x:l,y:t+h*.34},{x:w*.5,y:t+h*.34}]);break;
        case 'sofa':
            box(l,t,w,h);box(l+w*.09,t+h*.25,w*.82,h*.65);stroke(ctx,[{x:0,y:t+h*.25},{x:0,y:h*.4}]);break;
        case 'table':
            oval(0,0,w*.46,h*.36);box(-w*.18,t,w*.36,h*.17);box(-w*.18,h*.33,w*.36,h*.17);break;
        case 'tv':
            box(l,t,w,h*.38);stroke(ctx,[{x:0,y:-h*.12},{x:0,y:h*.32}]);box(-w*.25,h*.33,w*.5,h*.1);break;
        case 'cabinet':
            box(l,t,w,h);stroke(ctx,[{x:0,y:t},{x:0,y:h*.5}]);box(-w*.1,0,w*.04,h*.18);box(w*.06,0,w*.04,h*.18);break;
    }
    ctx.restore();
}

export function drawPlan(ctx, shapes, {selected = null, lineWidth = 12, theme = 'light', outlineOnly = false} = {}) {
    const colors = palettes[theme] || palettes.light;
    const parts = wallParts(shapes);
    ctx.save();
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    if (!outlineOnly) for (const part of parts) {
        ctx.fillStyle=part.wall.shape.id===selected?colors.selectedWall:colors.wall;
        fillWall(ctx,part.corners);
    }
    for (const part of parts) {
        ctx.strokeStyle=part.wall.shape.id===selected?colors.selection:colors.ink;
        for (const line of wallOutline(part,parts)) stroke(ctx,line);
    }
    for (const shape of shapes) {
        ctx.strokeStyle = ctx.fillStyle = shape.id === selected ? colors.selection : colors.ink;
        if (isOpening(shape)) {
            const edge = openingEdge(shapes,shape);
            if (edge) renderOpening(ctx,edge,shape,shapes.find(item=>item.id===shape.host).thickness,shape.id===selected,colors);
            continue;
        }
        if (shape.kind === 'line') stroke(ctx, [shape.a, shape.b]);
        if (shape.kind === 'arrow') {
            const {direction,normal,length}=frame(shape.a,shape.b), size=Math.min(260,length*.24);
            const tail=point(shape.b,direction,-size);
            stroke(ctx,[shape.a,shape.b]);
            stroke(ctx,[point(tail,normal,-size*.48),shape.b,point(tail,normal,size*.48)]);
        }
        if (shape.kind === 'fixture') drawFixture(ctx,shape);
        if (shape.kind === 'dimension') renderDimension(ctx, shape);
        if (shape.kind === 'note') {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = '230px sans-serif';
            ctx.fillText(shape.text, shape.a.x, shape.a.y);
        }
        if (shape.kind === 'room' && shape.title) {
            const x = (shape.a.x + shape.b.x) / 2;
            const y = (shape.a.y + shape.b.y) / 2;
            const netWidth = Math.max(0, shape.b.x - shape.a.x - shape.thickness);
            const netHeight = Math.max(0, shape.b.y - shape.a.y - shape.thickness);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = '225px sans-serif';
            ctx.fillText(shape.title, x, y);
            ctx.font = '155px sans-serif';
            ctx.fillText(`${number.format(netWidth * netHeight / 1e6)} m²`, x, y + 230);
        }
    }
    ctx.restore();
}

export function drawingBounds(shapes, background) {
    const points = [];
    for (const shape of shapes) {
        if (shape.a) points.push(shape.a);
        if (shape.b) points.push(shape.b);
        if (shape.kind === 'dimension') points.push(...dimensionPoints(shape));
        if (shape.kind === 'note') {
            const half = shape.text.length * 69;
            points.push({x:shape.a.x - half, y:shape.a.y - 145}, {x:shape.a.x + half, y:shape.a.y + 145});
        }
        if (shape.kind === 'fixture') {
            const fixture=FIXTURES[shape.symbol], turned=shape.rotation%180!==0;
            const w=(turned?fixture.height:fixture.width)*shape.size/2,h=(turned?fixture.width:fixture.height)*shape.size/2;
            points.push({x:shape.a.x-w,y:shape.a.y-h},{x:shape.a.x+w,y:shape.a.y+h});
        }
        const wall = isOpening(shape) && shapes.find(candidate => candidate.id === shape.host);
        if (wall && shape.kind === 'door') {
            const edge = wallEdges(wall)[shape.edge];
            const {direction, normal} = frame(edge.a, edge.b);
            const a = point(edge.a, direction, shape.offset - shape.width / 2 * (shape.hinge ?? 1));
            points.push(point(a, normal, shape.width * shape.side));
        }
    }
    if (background) {
        points.push(background.a, {x:background.a.x + background.width, y:background.a.y + background.width / background.ratio});
    }
    if (!points.length) return null;
    return {
        left: Math.min(...points.map(p => p.x)) - 350,
        top: Math.min(...points.map(p => p.y)) - 350,
        right: Math.max(...points.map(p => p.x)) + 350,
        bottom: Math.max(...points.map(p => p.y)) + 350
    };
}
