// Clip only the painted cable. The editable route still connects the device centers.
const cableCrossingCache = new WeakMap();
const nativeCableSymbolMasks = new Map();
const foreignCableSymbolMasks = new WeakMap();
let cableSymbolSurface;
let cableSymbolMaskId = 0;
const cableSymbolMaskHalf = 80;

function getCableSymbolMask(device) {
    if (device.type === 'trunkJunction') return null;
    const own = isOwnPlanEntity(device);
    const symbol = own ? null : device.portableSymbol;
    const shapes = own ? window.getCustomDeviceShapes?.(device.type) : null;
    const asset = own ? window.epsSymbolAssets?.get(device.type) || window.skSymbolAssets?.get(device.type) : null;
    const referenceSize = symbol?.size || 14;
    const key = own ? device.type + ':' + Boolean(window.goomDrawingSymbols) : 'foreign-fallback';
    const cache = symbol ? foreignCableSymbolMasks : nativeCableSymbolMasks;
    const cacheKey = symbol || key;
    if (symbol?.ops.some(op => op[0] === 'image' && !sharedSymbolImages.get(op[1])?.naturalWidth)) return null;
    const cached = cache.get(cacheKey);
    if (cached && cached.shapes === shapes && cached.asset === asset) return cached.mask;

    if (!cableSymbolSurface) {
        cableSymbolSurface = document.createElement('canvas');
        cableSymbolSurface.width = cableSymbolSurface.height = 2 * cableSymbolMaskHalf;
    }
    const context = cableSymbolSurface.getContext('2d', {willReadFrequently:true});
    const width = cableSymbolSurface.width;
    context.clearRect(0,0,width,width);
    context.save();
    context.translate(cableSymbolMaskHalf, cableSymbolMaskHalf);
    const density = 2 * 14 / referenceSize;
    context.scale(density, density);
    drawDevice(context, {...device,x:0,y:0,rotation:0}, true, 'light', {baseSize:14,skipLabels:true});
    context.restore();
    const rgba = context.getImageData(0,0,width,width).data;
    const ink = new Uint8Array(width * width);
    let minX=width, minY=width, maxX=-1, maxY=-1;
    for (let i=0;i<ink.length;i++) {
        if (rgba[i*4+3] < 112) continue;
        ink[i] = 1;
        const x=i%width, y=Math.floor(i/width);
        minX=Math.min(minX,x); minY=Math.min(minY,y);
        maxX=Math.max(maxX,x); maxY=Math.max(maxY,y);
    }
    const mask = maxX < 0 ? null : {ink,width,minX,minY,maxX,maxY,id:++cableSymbolMaskId};
    cache.set(cacheKey,{shapes,asset,mask});
    return mask;
}

function cableSymbolExit(points, mask, size) {
    const device=points[0];
    let exit={position:0,x:device.x,y:device.y};
    if (!mask) return exit;
    const angle=(device.rotation||0)*Math.PI/180, cos=Math.cos(angle), sin=Math.sin(angle);
    const pixelScale=28/size;
    for (let i=1;i<points.length;i++) {
        const a=points[i-1], b=points[i], dx=b.x-a.x, dy=b.y-a.y;
        const count=Math.max(1,Math.ceil(Math.hypot(dx,dy)*pixelScale*2));
        for (let step=1;step<=count;step++) {
            const t=step/count, x=a.x+t*dx, y=a.y+t*dy;
            const rx=x-device.x, ry=y-device.y;
            const px=Math.floor((rx*cos+ry*sin)*pixelScale+cableSymbolMaskHalf);
            const py=Math.floor((-rx*sin+ry*cos)*pixelScale+cableSymbolMaskHalf);
            if (px<mask.minX || px>mask.maxX || py<mask.minY || py>mask.maxY) return exit;
            if (mask.ink[py*mask.width+px]) exit={position:i-1+t,x,y};
        }
    }
    return exit;
}

function trimCableToSymbols(points, fromMask, toMask, fromSize, toSize) {
    const from=cableSymbolExit(points,fromMask,fromSize);
    const to=cableSymbolExit(points.slice().reverse(),toMask,toSize);
    const end=points.length-1-to.position;
    if (from.position>=end) return [];
    const result=points.slice(Math.floor(from.position)+1,Math.ceil(end));
    return [from,...result,to];
}

function getCablePaintPlan(floor,minimumWidth=0) {
    const nodes = new Map(floor.devices.map(device => [device.id, device]));
    const routes = [];
    const deviceSize=Number(document.getElementById('deviceSizeSlider').value)||16;
    const symbolSize=device=>isOwnPlanEntity(device)?deviceSize:device.portableSymbol?.size||14;
    for (const cable of floor.cables) {
        const from = nodes.get(cable.fromId), to = nodes.get(cable.toId);
        if (!from || !to || [from,to].some(node => node.type === 'textNode' || !showDeactivatedDevices && node.type === 'deactivated')) continue;
        if (!Number.isFinite(cable.h1x)) recalcCableHandles(cable, from, to);
        routes.push({
            cable,from,to,points:getCableRoute(cable,from,to),
            fromMask:getCableSymbolMask(from),toMask:getCableSymbolMask(to),
            fromSize:symbolSize(from),toSize:symbolSize(to),
            width:Math.max(minimumWidth,(cable.kind==='trunk'?getTrunkRouteStyle(cable).width:4)*getRouteWidthFactor(floor))
        });
    }
    const signature = routes.map(({cable,from,to,points,fromMask,toMask,fromSize,toSize,width}) => [
        cable.id,from.id,to.id,from.attachedCableId,to.attachedCableId,from.rotation,to.rotation,
        fromMask?.id,toMask?.id,fromSize,toSize,width,points.map(({x,y}) => [x,y])
    ]);
    const key = JSON.stringify(signature);
    const cached = cableCrossingCache.get(floor);
    if (cached?.key === key) return cached.plan;

    const byCableId = new Map();
    for (const route of routes) {
        route.points=trimCableToSymbols(route.points,route.fromMask,route.toMask,route.fromSize,route.toSize);
        byCableId.set(route.cable.id,route.points);
    }
    const segments = routes.flatMap(route => route.points.slice(1).flatMap((b,index) => {
        const a = route.points[index];
        if (Math.hypot(b.x-a.x,b.y-a.y)<.001) return [];
        return [{route,a,b,minX:Math.min(a.x,b.x),maxX:Math.max(a.x,b.x),minY:Math.min(a.y,b.y),maxY:Math.max(a.y,b.y)}];
    })).sort((a,b) => a.minX-b.minX);
    const dots = new Map();
    let active = [];
    for (const second of segments) {
        active = active.filter(first => first.maxX >= second.minX);
        for (const first of active) {
            if (first.route === second.route || first.minY > second.maxY || first.maxY < second.minY) continue;
            const ax=first.b.x-first.a.x, ay=first.b.y-first.a.y, bx=second.b.x-second.a.x, by=second.b.y-second.a.y;
            const d=ax*by-ay*bx;
            if (Math.abs(d)<1e-8) continue;
            const dx=second.a.x-first.a.x, dy=second.a.y-first.a.y;
            const t=(dx*by-dy*bx)/d, u=(dx*ay-dy*ax)/d;
            if (t<-.00001 || t>1.00001 || u<-.00001 || u>1.00001) continue;
            const x=first.a.x+t*ax, y=first.a.y+t*ay;
            const sharesEndpoint = (a,b) => [a.from,a.to].some(node => Math.hypot(node.x-x,node.y-y)<1 &&
                (node.id===b.from.id || node.id===b.to.id || node.attachedCableId===b.cable.id));
            if (sharesEndpoint(first.route,second.route) || sharesEndpoint(second.route,first.route)) continue;
            const key=Math.round(x*100)+':'+Math.round(y*100);
            const radius=Math.min(dots.get(key)?.radius??Infinity,first.route.width*.29,second.route.width*.29);
            dots.set(key,{x,y,radius});
            if (dots.size>=5000) break;
        }
        active.push(second);
        if (dots.size>=5000) break;
    }
    const plan = {byCableId,dots:[...dots.values()],crossings:dots.size};
    cableCrossingCache.set(floor,{key,plan});
    return plan;
}

function drawCableCrossings(target, points) {
    target.save();
    target.fillStyle = '#08090b';
    for (const {x,y,radius} of points) {
        target.beginPath();
        target.arc(x,y,radius,0,Math.PI*2);
        target.fill();
    }
    target.restore();
}
