import {cross,distance,FIXTURES,fixtureFrame,frame,isBoundRoom,isOpening,isOpeningSpan,isSwinging,noteFrame,point,wallEdges} from './geometry.js?v=23';
import {freeOpening, openingEdge, swingLeaves, wallOutline, wallParts} from './construction.js?v=23';

const palettes = {
    light: {ink:'#253942', wall:'#c9d3d4', glass:'#247685', selection:'#087b74', selectedWall:'#a4d6ce'},
    dark: {ink:'#c3d3de', wall:'#424c55', glass:'#58bdf6', selection:'#76d6ff', selectedWall:'#2a516c'},
    mono: {ink:'#000000',wall:'#000000',glass:'#000000',selection:'#087b74',selectedWall:'#a4d6ce'},
    blueprint: {ink:'#eff6ff',wall:'#2f5985',glass:'#a3ddff',selection:'#85faff',selectedWall:'#337394'}
};
const number = new Intl.NumberFormat('cs-CZ', {maximumFractionDigits: 2});

function stroke(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
}

function fillPolygon(ctx, corners) {
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (const p of corners.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fill();
}

export function dimensionPoints(shape) {
    if (distance(shape.a,shape.b)<1) return [shape.a,shape.b];
    const {normal} = frame(shape.a, shape.b);
    return [point(shape.a, normal, shape.extension), point(shape.b, normal, shape.extension)];
}

export function roomArea(shape) {
    if (isBoundRoom(shape)) return Math.abs(shape.vertices.reduce((sum,at,i)=>
        sum+cross(at,shape.vertices[(i+1)%shape.vertices.length]),0))/2e6;
    const width = Math.max(0,shape.b.x-shape.a.x-shape.thickness);
    const height = Math.max(0,shape.b.y-shape.a.y-shape.thickness);
    return width*height/1e6;
}

function renderDimension(ctx, shape) {
    if (distance(shape.a,shape.b)<1) return;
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
    if (opening.kind==='door') {
        ctx.save();
        ctx.lineWidth *= .6;
        stroke(ctx,[a,b]);
        ctx.restore();
    }
    for (const {pivot,leaf,angle,sweep,radius,fixed} of swingLeaves(edge,opening)) {
        stroke(ctx,[pivot,leaf]);
        if (fixed) continue;
        ctx.beginPath();
        ctx.arc(pivot.x,pivot.y,radius,angle,angle+sweep,sweep<0);
        ctx.stroke();
        if (opening.kind !== 'door') {
            const post = Math.min(140, thickness*.66);
            ctx.strokeRect(pivot.x-post/2,pivot.y-post/2,post,post);
        }
    }
}

function drawFixture(ctx, shape, fillCanopy) {
    const {width:w,height:h}=FIXTURES[shape.symbol], l=-w/2, t=-h/2;
    ctx.save();
    ctx.translate(shape.a.x,shape.a.y);
    ctx.rotate(shape.rotation*Math.PI/180);
    ctx.scale(shape.size,shape.size);
    const box=(x,y,w,h)=>ctx.strokeRect(x,y,w,h);
    const oval=(x,y,rx,ry)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.stroke();};
    const line=(x,y,xx,yy)=>stroke(ctx,[{x,y},{x:xx,y:yy}]);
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
        case 'counter': case 'island':
            box(l,t,w,h);
            box(l+w*.07,t+h*.12,w*.34,h*.7);
            oval(l+w*.24,t+h*.49,w*.11,h*.24);
            for (const pos of [.48,.65,.82]) line(l+w*pos,t,l+w*pos,-t);
            break;
        case 'stove':
            box(l,t,w,h);
            for (const x of [-w*.23,w*.23]) for (const y of [-h*.23,h*.23]) oval(x,y,w*.155,h*.155);
            break;
        case 'fridge':
            box(l,t,w,h); line(l,h*.17,-l,h*.17); line(w*.31,-h*.23,w*.31,h*.02); break;
        case 'light':
            oval(0,0,w*.45,h*.45); line(l,t,-l,-t); line(l,-t,-l,t); break;
        case 'stripLight':
            box(l,t,w,h); line(l,0,-l,0); break;
        case 'steps': case 'stairs': {
            box(l,t,w,h);
            const count=shape.symbol==='stairs'?13:4;
            for (let i=1;i<count;i++) line(l,t+h*i/count,-l,t+h*i/count);
            line(0,h*.4,0,-h*.38);
            stroke(ctx,[{x:-w*.12,y:-h*.27},{x:0,y:-h*.38},{x:w*.12,y:-h*.27}]);
            break;
        }
        case 'spiral':
            oval(0,0,w*.47,h*.47);oval(0,0,w*.08,h*.08);
            for (let i=0;i<13;i++) {
                const angle=i*Math.PI*2/13;
                line(Math.cos(angle)*w*.08,Math.sin(angle)*h*.08,Math.cos(angle)*w*.47,Math.sin(angle)*h*.47);
            }
            break;
        case 'squareColumn':
            box(l,t,w,h);line(l,t,-l,-t);line(l,-t,-l,t); break;
        case 'roundColumn':
            oval(0,0,w*.49,h*.49);oval(0,0,w*.38,h*.38); break;
        case 'tree': case 'bush': case 'hedge': {
            const count=shape.symbol==='hedge'?5:1;
            for(let i=0;i<count;i++){
                const x=count===1?0:l+w*(i+.5)/count;
                ctx.beginPath();
                for(let j=0;j<=56;j++){
                    const angle=j/56*Math.PI*2, r=.89+.08*Math.cos(angle*8);
                    const y=Math.sin(angle)*h*.5*r, xx=x+Math.cos(angle)*w*.5*r/(count===1?1:3.9);
                    if(j===0)ctx.moveTo(xx,y);else ctx.lineTo(xx,y);
                }
                ctx.closePath();
                if (fillCanopy) ctx.fill();
                ctx.stroke();
                if(shape.symbol==='tree')oval(x,0,w*.065,h*.065);
            }
            break;
        }
        case 'conifer': {
            const points=Array.from({length:24},(_,i)=>{
                const angle=i/24*Math.PI*2, r=i%2?.32:.49;
                return {x:Math.cos(angle)*w*r,y:Math.sin(angle)*h*r};
            });
            if (fillCanopy) fillPolygon(ctx,points);
            stroke(ctx,[...points,points[0]]);oval(0,0,w*.053,h*.053); break;
        }
    }
    ctx.restore();
}

const importedPathBounds=new WeakMap();

export function pathInView(shape,view,pad) {
    if (!view||!shape.sourceId||!['line','polyline'].includes(shape.kind)) return true;
    let bounds=importedPathBounds.get(shape);
    if (!bounds) {
        bounds={left:shape.a.x,right:shape.a.x,top:shape.a.y,bottom:shape.a.y};
        for (const {x,y} of shape.vertices||[shape.b]) {
            bounds.left=Math.min(bounds.left,x);
            bounds.right=Math.max(bounds.right,x);
            bounds.top=Math.min(bounds.top,y);
            bounds.bottom=Math.max(bounds.bottom,y);
        }
        importedPathBounds.set(shape,bounds);
    }
    return bounds.left<=view.right+pad&&bounds.right>=view.left-pad&&bounds.top<=view.bottom+pad&&bounds.bottom>=view.top-pad;
}

export function drawPlan(ctx, shapes, {selected = null, lineWidth = 12, minimumLine = 0, theme = 'light', outlineOnly = false,
    colorLandscape = theme!=='mono', colorMarks=theme!=='mono', view = null} = {}) {
    const colors = palettes[theme] || palettes.light;
    const isSelected = id => selected === id || (selected instanceof Set && selected.has(id));
    const parts = wallParts(shapes);
    ctx.save();
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    for (const shape of shapes) if (isBoundRoom(shape)&&isSelected(shape.id)) {
        ctx.fillStyle=theme==='dark'||theme==='blueprint'?'#65d9ff30':'#178bb230';
        fillPolygon(ctx,shape.vertices);
    }
    if (!outlineOnly) for (const part of parts) {
        if (!part.half) continue;
        ctx.fillStyle=isSelected(part.wall.shape.id)?colors.selectedWall:colors.wall;
        fillPolygon(ctx,part.corners);
    }
    for (const part of parts) {
        ctx.strokeStyle=isSelected(part.wall.shape.id)?colors.selection:colors.ink;
        for (const line of wallOutline(part,parts)) stroke(ctx,line);
    }
    for (const shape of shapes) {
        if (!pathInView(shape,view,Math.max(lineWidth,shape.weight??0))) continue;
        const highlighted=isSelected(shape.id);
        const sourceStroke=shape.sourceId&&['line','polyline'].includes(shape.kind);
        ctx.lineWidth=sourceStroke?Math.max(.02,minimumLine,Math.min(shape.weight??lineWidth*.55,lineWidth*.65)):
            !highlighted&&shape.weight!=null?Math.max(.02,minimumLine,shape.weight):lineWidth;
        const ink=shape.ink&&colorMarks&&!['#000000','#808080','#ffffff'].includes(shape.ink)?shape.ink:colors.ink;
        ctx.strokeStyle = ctx.fillStyle = highlighted ? colors.selection : ink;
        if (isOpening(shape)) {
            const edge = openingEdge(shapes,shape);
            if (edge) renderOpening(ctx,edge,shape,shapes.find(item=>item.id===shape.host).thickness,highlighted,colors);
            continue;
        }
        if (isOpeningSpan(shape)) {
            const opening=freeOpening(shape);
            ctx.save();
            if (shape.suggested) ctx.setLineDash([ctx.lineWidth*3,ctx.lineWidth*2]);
            const palette=shape.suggested&&theme!=='mono'?{...colors,ink:['dark','blueprint'].includes(theme)?'#f2b85c':'#8c4f00'}:colors;
            renderOpening(ctx,shape,opening,shape.thickness??Math.min(200,opening.width*.22),highlighted,palette);
            ctx.restore();
            continue;
        }
        if (shape.kind==='line'||shape.kind==='polyline') {
            if (shape.dash) ctx.setLineDash(shape.dash);
            if (shape.kind==='line') stroke(ctx,[shape.a,shape.b]);
            else stroke(ctx,[shape.a,...shape.vertices,...(shape.closed?[shape.a]:[])]);
            if (shape.dash) ctx.setLineDash([]);
        }
        if (shape.kind==='barrier') {
            const {direction,normal}=frame(shape.a,shape.b);
            stroke(ctx,[point(shape.a,normal,-72),point(shape.b,normal,-72),point(shape.b,normal,72),
                point(shape.a,normal,72),point(shape.a,normal,-72)]);
            ctx.strokeRect(shape.a.x-140,shape.a.y-140,280,280);
            ctx.strokeRect(shape.b.x-70,shape.b.y-70,140,140);
            const span=Math.min(250,Math.hypot(shape.b.x-shape.a.x,shape.b.y-shape.a.y)/3);
            stroke(ctx,[point(point(shape.a,direction,span),normal,-72),point(point(shape.a,direction,span*1.35),normal,72)]);
        }
        if (shape.kind === 'arrow') {
            const {direction,normal,length}=frame(shape.a,shape.b), size=Math.min(260,length*.24);
            const tail=point(shape.b,direction,-size);
            stroke(ctx,[shape.a,shape.b]);
            stroke(ctx,[point(tail,normal,-size*.48),shape.b,point(tail,normal,size*.48)]);
        }
        if (shape.kind === 'fixture') {
            const landscape = FIXTURES[shape.symbol].outside && !highlighted && colorLandscape;
            if (landscape) {
                ctx.strokeStyle=theme==='dark'?'#9bc699':theme==='blueprint'?'#aae0c5':'#32694a';
                ctx.fillStyle='#ddeddb';
            }
            drawFixture(ctx,shape,landscape && theme==='mono');
        }
        if (shape.kind === 'dimension') renderDimension(ctx, shape);
        if (shape.kind === 'note') {
            const {height,angle}=noteFrame(shape);
            ctx.save();
            ctx.translate(shape.a.x,shape.a.y);
            ctx.rotate(angle);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = `${height}px sans-serif`;
            ctx.fillText(shape.text,0,0);
            ctx.restore();
        }
        if (shape.kind === 'room' && shape.title) {
            const x = shape.roomPoint?.x??(shape.a.x + shape.b.x) / 2;
            const y = shape.roomPoint?.y??(shape.a.y + shape.b.y) / 2;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = '225px sans-serif';
            ctx.fillText(shape.title, x, y);
            ctx.font = '155px sans-serif';
            ctx.fillText(`${number.format(roomArea(shape))} m²`, x, y + 230);
        }
    }
    ctx.restore();
}

export function drawingBounds(shapes, background) {
    const points = [];
    for (const part of wallParts(shapes)) points.push(...part.corners);
    for (const shape of shapes) {
        if (shape.a) points.push(shape.a);
        if (shape.b) points.push(shape.b);
        if (shape.kind==='polyline') for (const point of shape.vertices) points.push(point);
        if (shape.kind === 'dimension') points.push(...dimensionPoints(shape));
        if (shape.kind === 'note') {
            const {width,height,angle}=noteFrame(shape);
            const x=(width*Math.abs(Math.cos(angle))+height*Math.abs(Math.sin(angle)))/2;
            const y=(height*Math.abs(Math.cos(angle))+width*Math.abs(Math.sin(angle)))/2;
            points.push({x:shape.a.x-x,y:shape.a.y-y},{x:shape.a.x+x,y:shape.a.y+y});
        }
        if (shape.kind === 'fixture') {
            const {w:width,h:height,cos,sin}=fixtureFrame(shape);
            const w=(Math.abs(cos)*width+Math.abs(sin)*height)/2,h=(Math.abs(sin)*width+Math.abs(cos)*height)/2;
            points.push({x:shape.a.x-w,y:shape.a.y-h},{x:shape.a.x+w,y:shape.a.y+h});
        }
        const wall = isOpening(shape) && shapes.find(candidate => candidate.id === shape.host);
        if (wall && isSwinging(shape)) {
            const edge = wallEdges(wall)[shape.edge];
            for (const leaf of swingLeaves(edge,shape)) points.push(leaf.leaf);
        }
        if (isOpeningSpan(shape)) {
            const opening=freeOpening(shape);
            if (isSwinging(opening)) for (const leaf of swingLeaves(shape,opening)) points.push(leaf.leaf);
        }
    }
    if (background) {
        points.push(background.a, {x:background.a.x + background.width, y:background.a.y + background.width / background.ratio});
    }
    if (!points.length) return null;
    const bounds={left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity};
    for (const {x,y} of points) {
        bounds.left=Math.min(bounds.left,x);
        bounds.top=Math.min(bounds.top,y);
        bounds.right=Math.max(bounds.right,x);
        bounds.bottom=Math.max(bounds.bottom,y);
    }
    const margin=Math.max(3,Math.min(350,Math.max(bounds.right-bounds.left,bounds.bottom-bounds.top)*.04));
    return {left:bounds.left-margin,top:bounds.top-margin,right:bounds.right+margin,bottom:bounds.bottom+margin};
}
