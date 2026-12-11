export const MAX_COORDINATE = 1_000_000;
export const MAX_SHAPES = 8000;
export const FILE_SIZE_LIMIT = 12 * 1024 * 1024;
export const FIXTURES = {
    basin:{name:'Umyvadlo',width:550,height:450},
    toilet:{name:'Toaleta',width:420,height:680},
    sink:{name:'Kuchyňský dřez',width:850,height:500},
    bath:{name:'Vana',width:1700,height:750},
    shower:{name:'Sprcha',width:900,height:900},
    bed:{name:'Postel',width:1600,height:2100},
    sofa:{name:'Pohovka',width:2100,height:850},
    table:{name:'Stůl',width:1400,height:800},
    tv:{name:'Televize',width:1100,height:380},
    cabinet:{name:'Skříň',width:1500,height:600},
    counter:{name:'Kuchyňská linka',width:2100,height:620},
    island:{name:'Kuchyňský ostrůvek',width:1800,height:950},
    stove:{name:'Varná deska',width:600,height:550},
    fridge:{name:'Lednice',width:650,height:690},
    light:{name:'Stropní svítidlo',width:460,height:460},
    stripLight:{name:'Lineární svítidlo',width:1200,height:160},
    steps:{name:'Stupně',width:1000,height:800},
    stairs:{name:'Schodiště',width:1100,height:3000},
    spiral:{name:'Točité schodiště',width:1750,height:1750},
    squareColumn:{name:'Čtvercový sloup',width:450,height:450},
    roundColumn:{name:'Kulatý sloup',width:450,height:450},
    tree:{name:'Listnatý strom',width:2800,height:2800,outside:true},
    conifer:{name:'Jehličnan',width:2000,height:2000,outside:true},
    bush:{name:'Keř',width:1000,height:900,outside:true},
    hedge:{name:'Živý plot',width:2400,height:700,outside:true}
};
export const vector = (a, b) => ({x: b.x - a.x, y: b.y - a.y});
export const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
export const clamp = (number, low, high) => Math.max(low, Math.min(high, number));
export const point = (a, direction, amount) => ({x: a.x + direction.x * amount, y: a.y + direction.y * amount});
export const dot = (a,b) => a.x*b.x+a.y*b.y;
export const cross = (a,b) => a.x*b.y-a.y*b.x;

export function polylineEdges(shape) {
    const points=[shape.a,...shape.vertices];
    return points.slice(0,shape.closed?points.length:-1).map((a,i)=>({a,b:points[(i+1)%points.length]}));
}

export function noteFrame(shape) {
    const height=shape.height||230;
    return {height,width:shape.text.length*height*.6,angle:(shape.angle||0)*Math.PI/180};
}

export function wallEdges(shape) {
    if (shape.kind === 'wall') return [{a: shape.a, b: shape.b}];
    if (shape.kind !== 'room'||isBoundRoom(shape)) return [];
    const far = {x: shape.b.x, y: shape.a.y};
    const near = {x: shape.a.x, y: shape.b.y};
    return [{a: shape.a, b: far}, {a: far, b: shape.b}, {a: shape.b, b: near}, {a: near, b: shape.a}];
}

export const isBoundRoom=shape=>shape?.kind==='room'&&Array.isArray(shape.vertices);

export function frame(a, b) {
    const length = distance(a, b);
    const direction = {x: (b.x - a.x) / length, y: (b.y - a.y) / length};
    return {length, direction, normal: {x: -direction.y, y: direction.x}};
}

export function projectOntoEdge(cursor, edge) {
    const {length, direction} = frame(edge.a, edge.b);
    const delta = vector(edge.a, cursor);
    const offset = clamp(delta.x * direction.x + delta.y * direction.y, 0, length);
    return {offset, distance: distance(cursor, point(edge.a, direction, offset)), length};
}

export function wallGaps(shape,index,length) {
    return (shape.gaps || []).filter(gap=>gap.edge===index).map(gap=>[gap.from*length,gap.to*length]);
}

// Paired fractions where two segments meet, including the ends of a collinear overlap.
export function segmentCrossings(first, second) {
    const {a,b} = first;
    const {a:c,b:d} = second;
    const tolerance = .01;
    if (Math.max(a.x,b.x)+tolerance<Math.min(c.x,d.x) || Math.max(c.x,d.x)+tolerance<Math.min(a.x,b.x)
        || Math.max(a.y,b.y)+tolerance<Math.min(c.y,d.y) || Math.max(c.y,d.y)+tolerance<Math.min(a.y,b.y)) return [];
    const u = vector(a,b), v = vector(c,d), delta = vector(a,c);
    const nu = Math.hypot(u.x,u.y), nv = Math.hypot(v.x,v.y);
    if (!nu || !nv) return [];
    const divisor = cross(u,v);
    const within = (value,length) => value>=-tolerance/length && value<=1+tolerance/length;
    if (Math.abs(divisor)>nu*nv*1e-8) {
        const t = cross(delta,v)/divisor, s = cross(delta,u)/divisor;
        return within(t,nu)&&within(s,nv)?[[clamp(t,0,1),clamp(s,0,1)]]:[];
    }
    if (Math.abs(cross(delta,u))>tolerance*nu) return [];
    const pairs = [[0,dot(vector(c,a),v)/(nv*nv)],[1,dot(vector(c,b),v)/(nv*nv)],
        [dot(delta,u)/(nu*nu),0],[dot(vector(a,d),u)/(nu*nu),1]];
    return pairs.filter(([t,s])=>within(t,nu)&&within(s,nv)).map(([t,s])=>[clamp(t,0,1),clamp(s,0,1)]);
}

export function nearestWall(shapes, cursor, tolerance) {
    let best;
    for (const shape of shapes) {
        wallEdges(shape).forEach((edge, index) => {
            const hit = projectOntoEdge(cursor, edge);
            if (wallGaps(shape,index,hit.length).some(([a,b])=>hit.offset>=a && hit.offset<=b)) return;
            if (hit.distance <= tolerance + shape.thickness / 2 && (!best || hit.distance < best.distance)) {
                best = {...hit, edge: index, host: shape.id};
            }
        });
    }
    return best;
}

export function isOpening(shape) { return ['door','window','gate','wicket'].includes(shape.kind); }
export function isSwinging(shape) { return ['door','gate','wicket'].includes(shape.kind); }
export function isOpeningSpan(shape) { return ['doorSpan','windowSpan','gateSpan','wicketSpan'].includes(shape.kind); }

export function fixtureFrame(shape) {
    const item=FIXTURES[shape.symbol], angle=shape.rotation*Math.PI/180;
    return {w:(shape.columnWidth??item.width)*shape.size,h:(shape.columnWidth??item.height)*shape.size,
        cos:Math.cos(angle),sin:Math.sin(angle)};
}

function fixtureOverlaps(first,second) {
    const a=fixtureFrame(first), b=fixtureFrame(second);
    const au={x:a.cos,y:a.sin}, av={x:-a.sin,y:a.cos};
    const bu={x:b.cos,y:b.sin}, bv={x:-b.sin,y:b.cos};
    const delta=vector(first.a,second.a);
    return [au,av,bu,bv].every(axis=>{
        const extent=(a.w*Math.abs(dot(au,axis))+a.h*Math.abs(dot(av,axis))
            +b.w*Math.abs(dot(bu,axis))+b.h*Math.abs(dot(bv,axis)))/2;
        return Math.abs(dot(delta,axis))<extent-.01;
    });
}

export function placementConflicts(shapes,item) {
    if (item.kind==='fixture') {
        return shapes.some(other=>other.kind==='fixture'&&fixtureOverlaps(item,other));
    }
    if (isOpeningSpan(item)) {
        const tolerance=.01/distance(item.a,item.b);
        return shapes.some(other=>{
            if (!isOpeningSpan(other)) return false;
            const hits=segmentCrossings(item,other);
            return hits.some(([start])=>Math.abs(start-hits[0][0])>tolerance);
        });
    }
    if (!['line','wall','room','barrier'].includes(item.kind)) return false;
    return shapes.some(other=>other.kind===item.kind&&(
        distance(other.a,item.a)<.01&&distance(other.b,item.b)<.01 ||
        distance(other.a,item.b)<.01&&distance(other.b,item.a)<.01));
}

export function canPlaceOpening(shapes, opening) {
    const wall = shapes.find(shape => shape.id === opening.host);
    const edge = wall && wallEdges(wall)[opening.edge];
    if (!edge || !Number.isFinite(opening.offset) || !Number.isFinite(opening.width)) return false;
    const start = opening.offset - opening.width / 2;
    const end = opening.offset + opening.width / 2;
    const length = distance(edge.a,edge.b);
    if (start < 1 || end > length - 1) return false;
    if (wallGaps(wall,opening.edge,length).some(([a,b])=>start<b-.02 && end>a+.02)) return false;
    return !shapes.some(other => isOpening(other) && other.id !== opening.id
        && other.host === opening.host && other.edge === opening.edge
        && Math.abs(other.offset - opening.offset) < (other.width + opening.width) / 2 + 1);
}

const validPoint = value => Boolean(value && [value.x, value.y].every(n => Number.isFinite(n) && Math.abs(n) <= MAX_COORDINATE));
const segment = shape => validPoint(shape.a) && validPoint(shape.b) && distance(shape.a, shape.b) >= 1;
const thickness = value => Number.isFinite(value) && value >= 30 && value <= 1200;
const title = value => typeof value === 'string' && value.length <= 120;
const dimensionLink = link => link && typeof link.host==='string' && link.host.length>0
    && Number.isFinite(link.t) && Math.abs(link.t)<=2 && (link.side==null || (Number.isFinite(link.side)&&Math.abs(link.side)<=2))
    && (link.edge==null || (Number.isInteger(link.edge)&&link.edge>=0&&link.edge<4))
    && (link.vertex==null || (Number.isInteger(link.vertex)&&link.vertex>=0&&link.vertex<=1024))
    && (link.cap==null || ['a','b'].includes(link.cap));
const validBackground = value => typeof value.name === 'string' && validPoint(value.a)
    && Number.isFinite(value.width) && value.width >= 1 && value.width <= MAX_COORDINATE
    && Number.isFinite(value.ratio) && value.ratio > 0 && value.ratio <= 100
    && Number.isFinite(value.opacity) && value.opacity >= 0.05 && value.opacity <= 1
    && (value.modelScale==null || (value.source&&Number.isFinite(value.modelScale)
        && value.modelScale>=.0001&&value.modelScale<=100000))
    && typeof value.data === 'string' && value.data.length <= FILE_SIZE_LIMIT
    && (value.source?.type==='cad'&&value.data==='' || /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value.data))
    && (value.mode==null || ['original','edit','overlay'].includes(value.mode))
    && (value.source==null || (typeof value.source.id==='string' && /^[a-f\d-]{36}$/i.test(value.source.id)
        && (['image','cad'].includes(value.source.type) || (value.source.type==='pdf'&&Number.isInteger(value.source.page)&&value.source.page>0))));

export function validatePlan(plan) {
    if (plan?.format !== 'CADGOOM' || plan.version !== 1 || !title(plan.name)
        || (plan.colorLayerHidden!=null&&typeof plan.colorLayerHidden!=='boolean')
        || (plan.monochrome!=null&&typeof plan.monochrome!=='boolean')
        || (plan.pdfLayer!=null&&!['building','detail','color'].includes(plan.pdfLayer))
        || !Array.isArray(plan.shapes) || plan.shapes.length > MAX_SHAPES
        || (plan.background != null && !validBackground(plan.background))) return false;
    const ids = new Set();
    for (const shape of plan.shapes) {
        if (!shape || typeof shape.id !== 'string' || !shape.id || ids.has(shape.id)) return false;
        if (shape.weight!=null && (!Number.isFinite(shape.weight)||shape.weight<0||shape.weight>1200)) return false;
        if (shape.ink!=null&&(typeof shape.ink!=='string'||!/^#[0-9a-f]{6}$/i.test(shape.ink))) return false;
        if (shape.layer!=null&&!['pdf-color','pdf-detail'].includes(shape.layer)) return false;
        if (shape.dash!=null&&(!Array.isArray(shape.dash)||shape.dash.length>16||
            !shape.dash.some(length=>length>0)||shape.dash.some(length=>!Number.isFinite(length)||length<0))) return false;
        ids.add(shape.id);
        if (shape.gaps!=null && (!Array.isArray(shape.gaps) || shape.gaps.length>5000
            || !['wall','room'].includes(shape.kind) || shape.gaps.some(gap=>!gap || !Number.isInteger(gap.edge)
                || gap.edge<0 || gap.edge>=(shape.kind==='wall'?1:4) || !Number.isFinite(gap.from) || !Number.isFinite(gap.to)
                || gap.from<0 || gap.to>1 || gap.from>=gap.to))) return false;
        switch (shape.kind) {
            case 'wall':
                if (!segment(shape)||!Number.isFinite(shape.thickness)||shape.thickness<0||shape.thickness>1200) return false;
                break;
            case 'room':
                if (isBoundRoom(shape)) {
                    if (!segment(shape)||!title(shape.title)||!validPoint(shape.roomPoint)||shape.vertices.length<3||
                        shape.vertices.length>2048||!shape.vertices.every(validPoint)||shape.gaps!=null) return false;
                    break;
                }
                if (!segment(shape) || shape.b.x - shape.a.x < 100 || shape.b.y - shape.a.y < 100
                    || !thickness(shape.thickness) || !title(shape.title)) return false;
                break;
            case 'line': if (!segment(shape)) return false; break;
            case 'polyline':
                if (!validPoint(shape.a)||!Array.isArray(shape.vertices)||shape.vertices.length<1||shape.vertices.length>1024
                    || !shape.vertices.every(validPoint)||typeof shape.closed!=='boolean') return false;
                break;
            case 'barrier': if (!segment(shape)) return false; break;
            case 'gateSpan': case 'wicketSpan': case 'doorSpan': case 'windowSpan':
                if (!segment(shape) || ![1,-1].includes(shape.side) || ![1,-1].includes(shape.hinge)
                    || (shape.suggested!=null&&(shape.kind!=='doorSpan'||typeof shape.suggested!=='boolean'))
                    || (shape.cutTolerance!=null&&(!Number.isFinite(shape.cutTolerance)||shape.cutTolerance<0||shape.cutTolerance>MAX_COORDINATE))
                    || (shape.thickness!=null&&(!Number.isFinite(shape.thickness)||shape.thickness<=0||shape.thickness>1200))
                    || (shape.fixedLeaf!=null&&(shape.kind!=='doorSpan'||typeof shape.fixedLeaf!=='boolean'))) return false;
                break;
            case 'arrow': if (!segment(shape)) return false; break;
            case 'fixture':
                if (!validPoint(shape.a) || !Object.hasOwn(FIXTURES,shape.symbol)
                    || !Number.isFinite(shape.rotation) || shape.rotation < 0 || shape.rotation >= 360 || !Number.isFinite(shape.size)
                    || shape.size < .3 || shape.size > 4
                    || (shape.columnWidth!=null&&(shape.symbol!=='squareColumn'||!Number.isFinite(shape.columnWidth)
                        ||shape.columnWidth<.05||shape.columnWidth>MAX_COORDINATE))) return false;
                break;
            case 'dimension':
                if (!validPoint(shape.a) || !validPoint(shape.b) || !Number.isFinite(shape.extension) || Math.abs(shape.extension)>MAX_COORDINATE
                    || (shape.links!=null && (typeof shape.links!=='object' || Array.isArray(shape.links)
                        || Object.entries(shape.links).some(([end,link])=>!['a','b'].includes(end)||!dimensionLink(link))))) return false;
                break;
            case 'door':
            case 'gate':
            case 'wicket':
            case 'window':
                if (!Number.isFinite(shape.width) || shape.width < 200 || shape.width > 10000
                    || !Number.isInteger(shape.edge) || ![1, -1].includes(shape.side)
                    || (shape.hinge != null && ![1,-1].includes(shape.hinge))
                    || (shape.fixedLeaf!=null && (shape.kind!=='door' || typeof shape.fixedLeaf!=='boolean'))) return false;
                break;
            case 'note':
                if (!validPoint(shape.a)||!title(shape.text)||!shape.text.trim()
                    || (shape.height!=null && (!Number.isFinite(shape.height)||shape.height<1||shape.height>100000))
                    || (shape.angle!=null && (!Number.isFinite(shape.angle)||Math.abs(shape.angle)>360))) return false;
                break;
            default: return false;
        }
    }
    return plan.shapes.every(shape => !isOpening(shape) || canPlaceOpening(plan.shapes, shape));
}

export const blankPlan = (name = 'Nový půdorys') => ({format: 'CADGOOM', version: 1, name, shapes: [], background: null});

export function samplePlan() {
    const p = (x, y) => ({x, y});
    const wall = (id, x, y, xx, yy) => ({id,kind:'wall',a:p(x,y),b:p(xx,yy),thickness:130});
    const opening = (id, kind, host, edge, offset, width, side = 1) => ({id,kind,host,edge,offset,width,side});
    const note = (id, x, y, text) => ({id,kind:'note',a:p(x,y),text});
    const dim = (id, x, y, xx, yy, extension) => ({id,kind:'dimension',a:p(x,y),b:p(xx,yy),extension});
    return {
        ...blankPlan('Návrh interiéru · 1. NP'),
        shapes: [
            {id:'outline',kind:'room',a:p(0,0),b:p(10000,6500),thickness:260,title:''},
            wall('divider',6100,0,6100,6500),
            wall('study',6100,3200,10000,3200),
            wall('hall',0,4650,6100,4650),
            opening('entry','door','outline',2,8150,1000),
            opening('living-door','door','hall',0,4400,900,-1),
            opening('study-door','door','divider',0,2175,900,-1),
            opening('meeting-door','door','divider',0,5400,900,-1),
            opening('window-a','window','outline',0,2600,2600),
            opening('window-b','window','outline',0,8050,1750),
            opening('window-c','window','outline',1,4875,1550),
            note('living-label',3050,2200,'Ateliér'),
            note('study-label',8100,1575,'Pracovna'),
            note('meeting-label',8100,4850,'Zasedací místnost'),
            note('hall-label',3200,5575,'Vstupní hala'),
            dim('wide',0,0,10000,0,-650),
            dim('tall',0,0,0,6500,660),
            dim('a-width',0,6500,6100,6500,640),
            dim('b-width',6100,6500,10000,6500,640)
        ]
    };
}
