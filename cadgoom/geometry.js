export const MAX_COORDINATE = 1_000_000;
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

export function wallEdges(shape) {
    if (shape.kind === 'wall') return [{a: shape.a, b: shape.b}];
    if (shape.kind !== 'room') return [];
    const far = {x: shape.b.x, y: shape.a.y};
    const near = {x: shape.a.x, y: shape.b.y};
    return [{a: shape.a, b: far}, {a: far, b: shape.b}, {a: shape.b, b: near}, {a: near, b: shape.a}];
}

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

export function nearestWall(shapes, cursor, tolerance) {
    let best;
    for (const shape of shapes) {
        wallEdges(shape).forEach((edge, index) => {
            const hit = projectOntoEdge(cursor, edge);
            if (hit.distance <= tolerance + shape.thickness / 2 && (!best || hit.distance < best.distance)) {
                best = {...hit, edge: index, host: shape.id};
            }
        });
    }
    return best;
}

export function isOpening(shape) { return ['door','window','gate','wicket'].includes(shape.kind); }
export function isSwinging(shape) { return ['door','gate','wicket'].includes(shape.kind); }

export function fixtureFrame(shape) {
    const item=FIXTURES[shape.symbol], angle=shape.rotation*Math.PI/180;
    return {w:item.width*shape.size,h:item.height*shape.size,cos:Math.cos(angle),sin:Math.sin(angle)};
}

export function canPlaceOpening(shapes, opening) {
    const wall = shapes.find(shape => shape.id === opening.host);
    const edge = wall && wallEdges(wall)[opening.edge];
    if (!edge || !Number.isFinite(opening.offset) || !Number.isFinite(opening.width)) return false;
    const start = opening.offset - opening.width / 2;
    const end = opening.offset + opening.width / 2;
    if (start < 1 || end > distance(edge.a, edge.b) - 1) return false;
    return !shapes.some(other => isOpening(other) && other.id !== opening.id
        && other.host === opening.host && other.edge === opening.edge
        && Math.abs(other.offset - opening.offset) < (other.width + opening.width) / 2 + 1);
}

const validPoint = value => Boolean(value && [value.x, value.y].every(n => Number.isFinite(n) && Math.abs(n) <= MAX_COORDINATE));
const segment = shape => validPoint(shape.a) && validPoint(shape.b) && distance(shape.a, shape.b) >= 1;
const thickness = value => Number.isFinite(value) && value >= 30 && value <= 1200;
const title = value => typeof value === 'string' && value.length <= 120;
const validBackground = value => typeof value.name === 'string' && validPoint(value.a)
    && Number.isFinite(value.width) && value.width >= 100 && value.width <= MAX_COORDINATE
    && Number.isFinite(value.ratio) && value.ratio > 0 && value.ratio <= 100
    && Number.isFinite(value.opacity) && value.opacity >= 0.05 && value.opacity <= 1
    && typeof value.data === 'string' && value.data.length <= FILE_SIZE_LIMIT
    && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value.data);

export function validatePlan(plan) {
    if (plan?.format !== 'CADGOOM' || plan.version !== 1 || !title(plan.name)
        || !Array.isArray(plan.shapes) || plan.shapes.length > 5000
        || (plan.background != null && !validBackground(plan.background))) return false;
    const ids = new Set();
    for (const shape of plan.shapes) {
        if (!shape || typeof shape.id !== 'string' || !shape.id || ids.has(shape.id)) return false;
        ids.add(shape.id);
        switch (shape.kind) {
            case 'wall': if (!segment(shape) || !thickness(shape.thickness)) return false; break;
            case 'room':
                if (!segment(shape) || shape.b.x - shape.a.x < 100 || shape.b.y - shape.a.y < 100
                    || !thickness(shape.thickness) || !title(shape.title)) return false;
                break;
            case 'line': if (!segment(shape)) return false; break;
            case 'barrier': if (!segment(shape)) return false; break;
            case 'gateSpan': case 'wicketSpan':
                if (!segment(shape) || ![1,-1].includes(shape.side) || ![1,-1].includes(shape.hinge)) return false;
                break;
            case 'arrow': if (!segment(shape)) return false; break;
            case 'fixture':
                if (!validPoint(shape.a) || !Object.hasOwn(FIXTURES,shape.symbol)
                    || !Number.isFinite(shape.rotation) || shape.rotation < 0 || shape.rotation >= 360 || !Number.isFinite(shape.size)
                    || shape.size < .3 || shape.size > 4) return false;
                break;
            case 'dimension':
                if (!segment(shape) || !Number.isFinite(shape.extension) || Math.abs(shape.extension) > MAX_COORDINATE) return false;
                break;
            case 'door':
            case 'gate':
            case 'wicket':
            case 'window':
                if (!Number.isFinite(shape.width) || shape.width < 200 || shape.width > 10000
                    || !Number.isInteger(shape.edge) || ![1, -1].includes(shape.side)
                    || (shape.hinge != null && ![1,-1].includes(shape.hinge))) return false;
                break;
            case 'note': if (!validPoint(shape.a) || !title(shape.text) || !shape.text.trim()) return false; break;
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
