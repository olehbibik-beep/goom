import {distance, frame, isOpening, point, wallEdges} from './geometry.js?v=1';

const palettes = {
    light: {ink:'#253942', wall:'#c9d3d4', glass:'#247685', selection:'#087b74', selectedWall:'#a4d6ce'},
    dark: {ink:'#c3d3de', wall:'#424c55', glass:'#58bdf6', selection:'#76d6ff', selectedWall:'#2a516c'}
};
const number = new Intl.NumberFormat('cs-CZ', {maximumFractionDigits: 2});

function stroke(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
}

function wallSegment(ctx, a, b, normal, width) {
    if (distance(a, b) < 1) return;
    const half = width / 2;
    const corners = [point(a, normal, half), point(b, normal, half), point(b, normal, -half), point(a, normal, -half)];
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (const p of corners.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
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
    const angle = Math.atan2(direction.y, direction.x);
    const leaf = point(a, normal, opening.width * opening.side);
    stroke(ctx, [a, leaf]);
    ctx.beginPath();
    ctx.arc(a.x, a.y, opening.width, angle, angle + opening.side * Math.PI / 2, opening.side < 0);
    ctx.stroke();
}

export function drawPlan(ctx, shapes, {selected = null, lineWidth = 12, theme = 'light'} = {}) {
    const colors = palettes[theme];
    const openings = new Map();
    for (const shape of shapes) {
        if (!isOpening(shape)) continue;
        const key = `${shape.host}:${shape.edge}`;
        if (!openings.has(key)) openings.set(key, []);
        openings.get(key).push(shape);
    }
    ctx.save();
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    for (const shape of shapes) {
        if (isOpening(shape)) continue;
        ctx.strokeStyle = ctx.fillStyle = shape.id === selected ? colors.selection : colors.ink;
        if (shape.kind === 'line') stroke(ctx, [shape.a, shape.b]);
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
        wallEdges(shape).forEach((edge, index) => {
            const {direction, normal, length} = frame(edge.a, edge.b);
            const entries = (openings.get(`${shape.id}:${index}`) || []).sort((a, b) => a.offset - b.offset);
            let start = 0;
            ctx.fillStyle = shape.id === selected ? colors.selectedWall : colors.wall;
            for (const opening of entries) {
                ctx.strokeStyle = shape.id === selected ? colors.selection : colors.ink;
                wallSegment(ctx, point(edge.a, direction, start), point(edge.a, direction, opening.offset - opening.width / 2), normal, shape.thickness);
                renderOpening(ctx, edge, opening, shape.thickness, opening.id === selected, colors);
                start = opening.offset + opening.width / 2;
            }
            ctx.strokeStyle = shape.id === selected ? colors.selection : colors.ink;
            wallSegment(ctx, point(edge.a, direction, start), point(edge.a, direction, length), normal, shape.thickness);
        });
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
        const wall = isOpening(shape) && shapes.find(candidate => candidate.id === shape.host);
        if (wall && shape.kind === 'door') {
            const edge = wallEdges(wall)[shape.edge];
            const {direction, normal} = frame(edge.a, edge.b);
            const a = point(edge.a, direction, shape.offset - shape.width / 2);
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
