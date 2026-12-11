import {blankPlan, canPlaceOpening, clamp, distance, dot, FILE_SIZE_LIMIT, FIXTURES, fixtureFrame, frame, isBoundRoom, isOpening, isOpeningSpan, isSwinging,
    MAX_COORDINATE, MAX_SHAPES, nearestWall, noteFrame, placementConflicts, point, polylineEdges, projectOntoEdge, samplePlan, validatePlan, wallEdges} from './geometry.js?v=26';
import {freeOpening, openingEdge, swingHit} from './construction.js?v=23';
import {drawDaylight} from './daylight.js?v=23';
import {dimensionPoints, drawPlan, drawingBounds, pathInView,roomArea} from './render.js?v=26';
import {selectionRect, selectShapes} from './selection.js?v=23';
import {findSnap} from './snap.js?v=23';
import {renderPrintSheet} from './print.js?v=26';
import {erasePoint, eraseRange, eraseSpan, eraseWallAt} from './wall-eraser.js?v=23';
import {dimensionLink, remapDimensionLinks, syncDimensions} from './dimensions.js?v=23';
import {drawingTypes, importDrawing} from './drawing-import.js?v=25';
import {OriginalPlan} from './original-plan.js?v=20';
import {loadOriginal, originalDataUrl, originalFromDataUrl, SOURCE_FILE_LIMIT, storeOriginal} from './source-storage.js?v=14';
import {withCadScale} from './drawing-scale.js?v=23';
import {isColorInk} from './import-ink.js?v=19';
import {traceRoom,updatePdfRoomShapes} from './room-layout.js?v=23';
import {containsPoint} from './enclosure.js?v=12';

const byId = id => document.getElementById(id);
const canvas = byId('plan');
const ctx = canvas.getContext('2d');
const projectName = byId('project-name');
const projectMenu = byId('project-menu');
const toolPalette = byId('tool-palette');
const inspector = byId('inspector');
const main = document.querySelector('main');
const help = document.querySelector('.quick-help');
const daylight = byId('daylight-slider');
const fixturesDialog = byId('fixtures-dialog');
const zoomLevel = byId('zoom-level');
const zoomCustom = document.createElement('option');
const printSheet = byId('print-sheet');
const pdfPageDialog = byId('pdf-page-dialog');
const cadScaleDialog = byId('cad-scale-dialog');
const cadScaleInput = byId('cad-scale-value');
const drawingFile = byId('background-file');
const sourceView = byId('source-view');
const roomToggle = byId('pdf-rooms');
const layerSelect = byId('pdf-layer');
const renderLoading = byId('render-loading');
const storeKey = 'goom-cadgoom-draft-v1';
const themeKey = 'goom-cadgoom-theme';
const wallFillKey = 'goom-cadgoom-wall-fill';
const baseScale = 0.065;
const minScale=.0001;
const maxScale=96;
const number = new Intl.NumberFormat('cs-CZ', {maximumFractionDigits: 2});
const camera = {x: 0, y: 0, scale: baseScale};
const defaults = {thickness: 200, door: 900, gate: 3000, wicket: 1000};
let fixedDoorLeaf = false;
let showPdfRooms = false;
const themes = {dark:'Tmavý',light:'Světlý',mono:'Černobílý',blueprint:'Modrotisk'};
let chosenTheme='dark';
const gridModes = ['coarse','fine','off'];
const gridLabels = {coarse:'Hrubá mřížka',fine:'Jemná mřížka',off:'Mřížka vypnuta'};
const shortcuts = {v:'select',h:'hand',w:'wall',r:'room',l:'line',a:'arrow',d:'door',o:'window',k:'dimension',t:'note',e:'erase'};
const toolKeys = Object.fromEntries(Object.entries(shortcuts).map(([key,type])=>[type,key.toUpperCase()]));
const snapTools = ['wall','room','line','polyline','arrow','dimension','gate','wicket','gateSpan','wicketSpan','doorSpan','windowSpan','barrier','calibrate'];
const past = [];
const future = [];
const labels = {
    select:'Výběr', hand:'Posun', wall:'Stěna', room:'Místnost', line:'Čára',
    door:'Dveře', window:'Okno', dimension:'Kóta', note:'Popisek',arrow:'Směr',fixture:'Vybavení',erase:'Guma',polyline:'Křivka',calibrate:'Měřítko',
    gate:'Brána',wicket:'Branka',barrier:'Závora',gateSpan:'Brána',wicketSpan:'Branka',doorSpan:'Dveře',windowSpan:'Okno'
};
const hints = {
    select:'Kliknutím vyberete prvek. Tažením z volného místa vyberete více prvků.', hand:'Přetáhněte výkres.',
    room:'Klikněte na dva protilehlé rohy.', wall:'Klikněte na začátek a konec stěny.',
    line:'Klikněte na začátek a konec čáry.', dimension:'Klikněte na body, mezi kterými měříte.',
    door:'Dveře se otevřou na stranu kurzoru. Klikněte u stěny.', window:'Klikněte na první okraj okna.',
    note:'Klikněte na výkres a upravte text vpravo.',arrow:'Určete začátek a špičku šipky.',fixture:'Kliknutím umístíte vybavení.',
    gate:'Klikněte u stěny nebo vyznačte dva sloupky.',wicket:'Klikněte u stěny nebo vyznačte dva sloupky.',
    barrier:'Určete sloupek a konec ramene závory.',
    erase:'Klikněte na první bod úseku stěny.',
    calibrate:'Zvolte první bod.'
};
const iconPaths = {
    select:'M5 3l14 9-7 1-3 7z',
    hand:'M9 12V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v5c0 3-2 6-5 7h-3c-2 0-3-1-4-2l-5-7a1.6 1.6 0 0 1 2-2l3 2z',
    wall:'M3 9h18v6H3z M9 9v6m6-6v6', room:'M4 4h16v16H4z M8 8h8v8H8z',
    line:'M5 19 19 5m-2 0h4m-2-2v4M3 19h4m-2-2v4',
    arrow:'M4 20 20 4m-8 0h8v8',
    fixture:'M4 7h16v13H4zM8 3v4m8-4v4M4 12h16M8 16h2m4 0h2',
    landscape:'M12 17v4M8 17h8a4 4 0 0 0 2-7 6 6 0 1 0-12 0 4 4 0 0 0 2 7z',
    colors:'M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 1-3.7 1.5 1.5 0 0 1 .8-2.8H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3ZM7 10h.1M10 6h.1M15 7h.1M18 11h.1',
    monochrome:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 3v18M8 5v14M5 8v8',
    door:'M4 19h4m8 0h4M8 19V9m0 0a10 10 0 0 1 10 10',
    doorSingle:'M2 19h20M3 19V2a17 17 0 0 1 17 17',
    doorFixed:'M2 19h20M3 19V7a12 12 0 0 1 12 12m6 0-5.8-1.6',
    window:'M3 8h18v8H3z M3 12h18 M12 8v8',
    dimension:'M5 4v16m14-16v16M3 12h18M3 14l4-4m10 4 4-4',
    note:'M5 7V4h14v3M12 4v16m-4 0h8',
    undo:'m8 5-5 5 5 5m-5-5h11a5 5 0 0 1 0 10',
    redo:'m16 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10',
    fit:'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M9 9h6v6H9z',
    grid:'M4 4h16v16H4zM9.3 4v16m5.4-16v16M4 9.3h16M4 14.7h16',
    wallFill:'M3 7h18v10H3z',
    snap:'M4 5v8a8 8 0 0 0 16 0V5h-5v8a3 3 0 0 1-6 0V5zM4 9h5m6 0h5',
    settings:'M4 5h9m4 0h3M4 12h3m4 0h9M4 19h11m4 0h1M13 3v4m-6 3v4m8 3v4',
    newFile:'M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z M13 2v7h7M12 12v6m-3-3h6',
    folder:'M3 19V5h6l3 3h9v11z',
    image:'M3 3h18v18H3zM3 16l5-5 5 5 3-3 5 5 M8 8h.1',
    save:'M5 3h12l3 3v15H4V3zM8 3v6h8V3M8 21v-7h8v7',
    exportFile:'M12 3h8v8m0-8-9 9m-3-7H4v15h15v-5',
    print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
    gate:'M3 20V4m18 16V4M5 8h14v10H5zM12 8v10m-7 0 7-10 7 10',
    wicket:'M4 20V4m16 16V4M6 8h12v10H6zm1 8 10-7',
    barrier:'M4 20v-7h4v7m0-5h12v-3H8m5 0-3 3m8-3-3 3',
    erase:'M3 13 13 3a1.5 1.5 0 0 1 2 0l6 6a1.5 1.5 0 0 1 0 2l-8 9H8l-5-5a1.5 1.5 0 0 1 0-2Zm5-5 8 8m-3 4h8'
};
function icon(button, type) {
    button.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${iconPaths[type]}"/></svg>`);
}

function showProperties(visible) {
    inspector.hidden = !visible;
    byId('toggle-properties').setAttribute('aria-expanded',String(visible));
}
function setTheme(theme) {
    chosenTheme=theme;
    theme=plan.monochrome?'mono':theme;
    main.dataset.theme = theme;
    byId('toggle-theme').setAttribute('aria-pressed',String(theme === 'dark'));
    byId('theme-label').textContent = themes[theme];
    queueDraw();
}

function restoreTheme() {
    try { const saved=localStorage.getItem(themeKey);return Object.hasOwn(themes,saved)?saved:'dark'; }
    catch { return 'dark'; }
}

function recoverDimensions(candidate) {
    const shapes=candidate.shapes.map(shape=>{
        if (shape.kind!=='dimension' || shape.links) return shape;
        const links={};
        for (const end of ['a','b']) {
            const at=shape[end];
            const link=dimensionLink(findSnap(candidate.shapes,at,.04,{dimension:true}))
                || dimensionLink(findSnap(candidate.shapes,at,.04,{dimension:true,joinWalls:true}));
            if (link) links[end]=link;
        }
        return {...shape,links};
    });
    return {...candidate,shapes:syncDimensions(shapes)};
}

function recover() {
    try {
        const draft = JSON.parse(localStorage.getItem(storeKey));
        if (validatePlan(draft)) return recoverDimensions(restorePdfRooms(draft));
    } catch { /* Open an empty project if the browser draft cannot be read. */ }
    return blankPlan();
}

function restorePdfRooms(project) {
    if (project.background?.source?.type!=='pdf'||project.pdfLayer!=null) return project;
    return {...project,pdfLayer:'building',colorLayerHidden:true,
        shapes:updatePdfRoomShapes(project.shapes,project.background,MAX_SHAPES,true)};
}

let plan = recover();
let cleanPlan = plan;
let tool = 'select';
let selectedIds = new Set();
let doorReplacement = null;
const singleSelection = () => selectedIds.size===1 ? selectedIds.values().next().value : null;
let anchor = null;
let anchorLink = null;
let windowStart = null;
let gridMode = 'coarse';
let magneticSnap = true;
let wallFill = true;
let fixtureSymbol = 'basin';
let fixtureRotation = 0;
let resizeFeedback;
let resizeTimeout;
let cursor = null;
let pendingErase = null;
let clipboard = [];
let pasteCount = 0;
let drag = null;
let moving = null;
let isSpaceDown = false;
let renderQueued = false;
let message = '';
let drawingWidth = 0;
let drawingHeight = 0;
let pixelRatio = 1;
let backgroundImage;
let backgroundIO = 0;
let originalPlan;
let zoomReference=baseScale;
let viewFitted=true;
let calibrationLength=null;
let renderTimer;
const renderWork=new Set();
const originalViews=new WeakMap();

function notify(text) {
    message = text;
    byId('hint').textContent = text || hints[tool];
}

function renderBusy(reason,active) {
    if (active) renderWork.add(reason);
    else renderWork.delete(reason);
    if (!renderWork.size) {
        clearTimeout(renderTimer);
        renderTimer=null;
        renderLoading.hidden=true;
    } else if (renderLoading.hidden&&!renderTimer) renderTimer=setTimeout(()=>{
        renderTimer=null;
        renderLoading.hidden=false;
    },140);
}

function isColorShape(shape) {
    const source=plan.background?.source;
    return shape.layer==='pdf-color'||source?.type==='pdf'&&shape.sourceId===source.id&&isColorInk(shape.ink);
}

function layerOf(shape) {
    if (isColorShape(shape)) return 'color';
    if (shape.layer==='pdf-detail'||(shape.sourceId===plan.background?.source?.id&&shape.sourceId&&
        ['line','polyline','note'].includes(shape.kind))) return 'detail';
    return 'building';
}

const workLayer=()=>plan.background?.source?.type==='pdf'?(plan.pdfLayer??'building'):null;

function editableShapes() {
    if (plan.monochrome) return plan.shapes;
    const layer=workLayer();
    const visible=displayedShapes();
    return layer?visible.filter(shape=>layerOf(shape)===layer||(layer==='building'&&layerOf(shape)==='detail')):visible;
}

function displayedShapes(shapes=plan.shapes) {
    if (plan.monochrome) return shapes;
    const bg=plan.background;
    const id=['original','overlay'].includes(bg?.mode)&&bg.source?.id;
    const hidden=plan.colorLayerHidden;
    const layer=workLayer();
    if (!id&&!hidden&&!layer) return shapes;
    const cached=originalViews.get(shapes);
    if (cached&&cached.id===id&&cached.hidden===hidden&&cached.layer===layer&&cached.source===bg?.source) return cached.shapes;
    const visible=shapes.filter(shape=>{
        if (id&&shape.sourceId===id) return false;
        const group=layerOf(shape);
        return (!hidden||group!=='color')&&(!layer||group==='building'||group==='detail'||group===layer);
    });
    originalViews.set(shapes,{id,hidden,layer,source:bg?.source,shapes:visible});
    return visible;
}

function updateBackground() {
    const bg=plan.background, data=bg?.data;
    byId('drawing').toggleAttribute('data-underlay',Boolean(bg?.source?.type==='cad'||data&&!bg.hidden));
    const hasColors=plan.shapes.some(isColorShape);
    sourceView.hidden=!bg?.source&&!hasColors&&!plan.shapes.length;
    byId('monochrome-plan').hidden=!plan.shapes.length;
    byId('monochrome-plan').setAttribute('aria-pressed',String(Boolean(plan.monochrome)));
    for (const button of sourceView.querySelectorAll('[data-source-mode]')) button.hidden=!bg?.source;
    byId('cad-scale').hidden=true;
    byId('cad-scale').title=bg?.estimatedScale?'Přibližné měřítko PDF · nastavte skutečnou délku':'Nastavit skutečné rozměry výkresu';
    roomToggle.hidden=true;
    layerSelect.hidden=true;
    layerSelect.value=workLayer()??'building';
    byId('remove-pdf-colors').hidden=true;
    byId('pdf-colors').hidden=plan.monochrome||!hasColors||bg?.mode!=='edit';
    byId('pdf-colors').setAttribute('aria-pressed',String(workLayer()==='color'));
    for (const button of sourceView.querySelectorAll('[data-source-mode]')) {
        button.setAttribute('aria-pressed',String(!plan.monochrome&&bg?.mode===button.dataset.sourceMode));
    }
    if (originalPlan?.source.id!==bg?.source?.id) {
        originalPlan?.close();
        originalPlan=bg?.source?new OriginalPlan(bg.source,queueDraw,active=>renderBusy('preview',active)):null;
    }
    if (bg?.hidden) originalPlan?.cancel();
    if (backgroundImage?.source === data) return;
    if (!data) {
        backgroundImage = undefined;
        return;
    }
    const image = new Image();
    backgroundImage = {image, source: data};
    image.onload = queueDraw;
    image.onerror = () => { if (backgroundImage?.image === image) notify('Podklad nelze zobrazit.'); };
    image.src = data;
}

function refreshPlan() {
    setTheme(chosenTheme);
    projectName.value = plan.name;
    byId('undo').disabled = !past.length;
    byId('redo').disabled = !future.length;
    selectedIds = new Set(editableShapes().filter(item=>selectedIds.has(item.id)).map(item=>item.id));
    byId('empty-project-key').hidden = plan.shapes.length > 0 || Boolean(plan.background);
    renderProperties();
    renderBackgroundProperties();
    updateBackground();
    queueDraw();
    try { localStorage.setItem(storeKey, JSON.stringify(plan)); }
    catch { notify('Automatické uložení není dostupné. Uložte výkres do souboru.'); }
}

function commit(next) {
    if (!validatePlan(next)) {
        notify('Prvek má neplatný rozměr, nebo by zasahoval do jiného otvoru.');
        return false;
    }
    if (next.background?.source?.type==='pdf'&&next.background.source.id===plan.background?.source?.id&&next.shapes!==plan.shapes) {
        const affectsRooms=shape=>shape.kind==='wall'||isOpeningSpan(shape)||(shape.kind==='room'&&!isBoundRoom(shape))||shape.symbol==='squareColumn';
        const before=plan.shapes.filter(affectsRooms), after=next.shapes.filter(affectsRooms);
        if (before.length!==after.length||before.some((shape,i)=>shape!==after[i])) {
            next={...next,shapes:updatePdfRoomShapes(next.shapes,next.background,MAX_SHAPES,true)};
        }
    }
    past.push(plan);
    if (past.length > 50) past.shift();
    future.length = 0;
    plan = {...next,shapes:syncDimensions(next.shapes)};
    pendingErase = null;
    notify('');
    refreshPlan();
    return true;
}

function reflectHistory(source, target) {
    if (!source.length) return;
    const previousScale=plan.background?.modelScale;
    target.push(plan);
    plan = source.pop();
    anchor = null;
    anchorLink = null;
    pendingErase = null;
    windowStart = null;
    doorReplacement = null;
    moving = null;
    notify('');
    refreshPlan();
    if (previousScale!==plan.background?.modelScale) fit();
}

function setTool(type) {
    tool = type;
    if (workLayer()&&workLayer()!=='building'&&['wall','room','door','window','gate','wicket','erase'].includes(type)) {
        plan={...plan,pdfLayer:'building',colorLayerHidden:true};
        selectedIds=new Set();
        refreshPlan();
    }
    anchor = null;
    anchorLink = null;
    pendingErase = null;
    windowStart = null;
    doorReplacement = null;
    canvas.dataset.tool = tool;
    byId('cad-scale').setAttribute('aria-pressed',String(tool==='calibrate'));
    byId('coordinates').hidden=tool==='calibrate';
    for (const button of byId('tools').querySelectorAll('[data-tool]')) {
        button.setAttribute('aria-pressed', String(button.dataset.tool === tool));
    }
    const activeLibrary=type==='fixture'?FIXTURES[fixtureSymbol].outside?'open-landscape':'open-fixtures'
        :['gate','wicket','barrier'].includes(type)?'open-landscape':'';
    for (const id of ['open-fixtures','open-landscape']) byId(id).dataset.active=String(id===activeLibrary);
    if (type==='door') showProperties(true);
    notify('');
    renderProperties();
    queueDraw();
}
function setSelection(ids, reveal = true) {
    selectedIds = new Set(ids);
    if (selectedIds.size && reveal) showProperties(true);
    notify('');
    renderProperties();
    queueDraw();
}

function canvasPoint(event) {
    const bounds = canvas.getBoundingClientRect();
    return {x:event.clientX - bounds.left, y:event.clientY - bounds.top};
}
const worldAt = screen => ({x: (screen.x - camera.x) / camera.scale, y: (screen.y - camera.y) / camera.scale});
const gridStep = () => Number(byId('grid-step').value);
const snapActive = () => magneticSnap;
function roundToGrid(value) { return Math.round(value / gridStep()) * gridStep(); }

function squareCorner(origin, at, xSign = Math.sign(at.x-origin.x) || 1, ySign = Math.sign(at.y-origin.y) || 1) {
    const side = Math.max(100, (at.x-origin.x)*xSign, (at.y-origin.y)*ySign);
    return {x:origin.x+xSign*side,y:origin.y+ySign*side};
}

function snapPoint(raw, from, shift, kind = tool, excludedId) {
    const useSnap = snapActive();
    const magnetic = useSnap && snapTools.includes(kind)
        && findSnap(displayedShapes(),raw,14/camera.scale,{joinWalls:kind==='wall'||kind==='room',exclude:excludedId,dimension:kind==='dimension'});
    const round=useSnap&&!['doorSpan','windowSpan','calibrate'].includes(kind);
    let at = magnetic ? magnetic.at : round ? {x:roundToGrid(raw.x),y:roundToGrid(raw.y)} : raw;
    if (kind==='room' && from && shift) {
        const corner = squareCorner(from,at);
        return {at:corner,type:distance(at,corner)<.01 ? magnetic?.type : undefined};
    }
    if (!magnetic && from && !shift && ['wall','line','dimension','gate','wicket','barrier'].includes(kind)) {
        at = Math.abs(raw.x-from.x)>=Math.abs(raw.y-from.y) ? {x:at.x,y:from.y} : {x:from.x,y:at.y};
    }
    return {at,type:magnetic?.type,link:kind==='dimension'?dimensionLink(magnetic):null};
}

function zoomAt(multiplier, screen = {x:drawingWidth / 2, y:drawingHeight / 2}) {
    viewFitted=false;
    const fixed = worldAt(screen);
    camera.scale = clamp(camera.scale * multiplier,minScale,maxScale);
    camera.x = screen.x - fixed.x * camera.scale;
    camera.y = screen.y - fixed.y * camera.scale;
    queueDraw();
}
const zoomPercent = () => Math.max(1,Math.round(camera.scale / zoomReference * 100));
function setZoomPercent(percent) {
    zoomAt(zoomReference * percent / 100 / camera.scale);
    updateZoomDisplay();
}

function updateZoomDisplay() {
    const percent=zoomPercent();
    const value=String(percent);
    if ([...zoomLevel.options].some(option=>option!==zoomCustom&&option.value===value)) zoomCustom.remove();
    else {
        zoomCustom.value=value;
        zoomCustom.textContent=`${percent} %`;
        if (!zoomCustom.parentNode) zoomLevel.prepend(zoomCustom);
    }
    zoomLevel.value=value;
}

function fit() {
    viewFitted=true;
    const sourceOnly=plan.background?.mode==='original'&&plan.background.source;
    const building=workLayer()==='building'&&plan.background?.mode==='edit'?displayedShapes():[];
    const bounds=plan.monochrome?drawingBounds(plan.shapes):building.length?drawingBounds(building):drawingBounds(sourceOnly?[]:plan.shapes,plan.background);
    if (!bounds) {
        camera.scale = baseScale;
        camera.x = drawingWidth / 2;
        camera.y = drawingHeight / 2;
    } else {
        const width = Math.max(100, drawingWidth - 66);
        const height = Math.max(100, drawingHeight - 66);
        camera.scale = clamp(Math.min(width / (bounds.right - bounds.left), height / (bounds.bottom - bounds.top)),minScale,maxScale);
        camera.x = drawingWidth / 2 - (bounds.left + bounds.right) * camera.scale / 2;
        camera.y = drawingHeight / 2 - (bounds.top + bounds.bottom) * camera.scale / 2;
    }
    zoomReference=plan.background?.source?camera.scale:baseScale;
    queueDraw();
}

function drawGrid() {
    const base = gridStep();
    const dark = ['dark','blueprint'].includes(main.dataset.theme);
    const step = base * Math.max(1,Math.ceil((gridMode==='coarse'?30:14) / (base * camera.scale)));
    const origin = worldAt({x:0,y:0});
    const limit = worldAt({x:drawingWidth,y:drawingHeight});
    const pixel = 1 / camera.scale;
    if (dark) {
        const major = step * 4;
        ctx.strokeStyle = '#ffffff10';
        ctx.lineWidth = pixel;
        ctx.beginPath();
        for (let x = Math.floor(origin.x / major) * major; x <= limit.x; x += major) {
            ctx.moveTo(x, origin.y);
            ctx.lineTo(x, limit.y);
        }
        for (let y = Math.floor(origin.y / major) * major; y <= limit.y; y += major) {
            ctx.moveTo(origin.x, y);
            ctx.lineTo(limit.x, y);
        }
        ctx.stroke();
    }
    ctx.strokeStyle = dark?'#969da469':'#737c8452';
    ctx.lineWidth = .85*pixel;
    const radius = 1.55*pixel;
    ctx.beginPath();
    for (let x = Math.floor(origin.x / step) * step; x <= limit.x; x += step) {
        for (let y = Math.floor(origin.y / step) * step; y <= limit.y; y += step) {
            ctx.moveTo(x-radius,y-radius);
            ctx.lineTo(x+radius,y+radius);
            ctx.moveTo(x-radius,y+radius);
            ctx.lineTo(x+radius,y-radius);
        }
    }
    ctx.stroke();
}

function renderUnderlay(target,theme,screen=null,output=null) {
    if (plan.monochrome) return;
    const bg=plan.background;
    if (bg?.source?.type==='cad') {
        originalPlan?.paintCad(target,bg,theme,screen);
        return;
    }
    if (!bg||bg.hidden) return;
    const image=backgroundImage?.image;
    target.save();
    target.globalAlpha=bg.mode==='original'?1:bg.opacity;
    if (bg.mode==='original') {
        target.fillStyle='#fff';
        target.fillRect(bg.a.x,bg.a.y,bg.width,bg.width/bg.ratio);
    }
    if (theme==='dark'&&!bg.source) target.filter='invert(1) hue-rotate(180deg)';
    const painted=screen&&originalPlan?.paint(target,bg,screen);
    if (!painted) {
        const source=output || (image?.complete&&image.naturalWidth?image:null);
        if (source) target.drawImage(source,bg.a.x,bg.a.y,bg.width,bg.width/bg.ratio);
    }
    target.restore();
}

function provisionalShape(a, b, endLink) {
    if (tool==='calibrate'&&a&&b) return {id:'preview',kind:'line',a,b};
    if (!a || !b || distance(a, b) < 1) return null;
    const id = 'preview';
    if (tool === 'room') {
        if (Math.abs(b.x - a.x) < 100 || Math.abs(b.y - a.y) < 100) return null;
        return {id,kind:tool,a:{x:Math.min(a.x,b.x),y:Math.min(a.y,b.y)},b:{x:Math.max(a.x,b.x),y:Math.max(a.y,b.y)},thickness:Math.max(30,defaults.thickness),title:'Místnost'};
    }
    if (tool === 'wall') return {id,kind:tool,a,b,thickness:defaults.thickness};
    if ((tool==='door'||tool==='window')&&plan.background?.source) {
        return {id,kind:tool+'Span',a,b,side:1,hinge:1,...(tool==='door'&&fixedDoorLeaf?{fixedLeaf:true}:{})};
    }
    if (['gate','wicket'].includes(tool)) {
        return distance(a,b)<200?null:{id,kind:tool==='gate'?'gateSpan':'wicketSpan',a,b,side:1,hinge:1};
    }
    if (tool === 'dimension') return {id,kind:tool,a,b,extension:400,
        links:{...(anchorLink?{a:anchorLink}:{}),...(endLink?{b:endLink}:{})}};
    return {id,kind:tool,a,b};
}

function openingAt(raw) {
    if (tool==='window' && windowStart) {
        const edge=openingEdge(plan.shapes,windowStart);
        const projected=projectOntoEdge(raw,edge);
        const end=clamp(snapActive()?roundToGrid(projected.offset):projected.offset,1,projected.length-1);
        const opening={...windowStart,id:'preview',kind:'window',offset:(windowStart.start+end)/2,width:Math.abs(end-windowStart.start),side:1};
        return opening.width>=200 && opening.width<=10000 && canPlaceOpening(plan.shapes,opening) ? opening : null;
    }
    const edge = nearestWall(plan.shapes, raw, 11 / camera.scale);
    if (!edge) return null;
    if (tool==='window') return {host:edge.host,edge:edge.edge,start:clamp(edge.offset,1,edge.length-1)};
    const half = defaults[tool] / 2;
    const offset = clamp(snapActive() ? roundToGrid(edge.offset) : edge.offset, half + 1, edge.length - half - 1);
    const wall=openingEdge(plan.shapes,edge), {direction,normal}=frame(wall.a,wall.b);
    const pivot=point(wall.a,direction,offset);
    const side=Math.sign((raw.x-pivot.x)*normal.x+(raw.y-pivot.y)*normal.y) || 1;
    const opening = {id:'preview',kind:tool,host:edge.host,edge:edge.edge,offset,width:defaults[tool],side,hinge:1};
    if (tool==='door' && fixedDoorLeaf) opening.fixedLeaf=true;
    return canPlaceOpening(plan.shapes, opening) ? opening : null;
}

function queueDraw() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => { renderQueued = false; redraw(); });
}
function redraw() {
    if (!drawingWidth || !drawingHeight) return;
    flushDragMovement();
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0, 0, drawingWidth, drawingHeight);
    ctx.translate(camera.x, camera.y);
    ctx.scale(camera.scale, camera.scale);
    if (gridMode!=='off') drawGrid();
    const bg=plan.background;
    const theme=plan.monochrome?'mono':bg?.source&&!bg.hidden&&(bg.source.type!=='cad'||bg.mode==='original')?'light':main.dataset.theme;
    const first=worldAt({x:0,y:0}), last=worldAt({x:drawingWidth,y:drawingHeight});
    const view={left:first.x,top:first.y,right:last.x,bottom:last.y,scale:camera.scale*pixelRatio};
    renderUnderlay(ctx,theme,view);
    const shapes=displayedShapes(moving?syncDimensions(moving):plan.shapes);
    const pointerTool=anchor&&bg?.source&&['door','window'].includes(tool)?tool+'Span':tool;
    const pointer = cursor && !drag && !['select','hand','erase'].includes(tool) && !isSpaceDown
        && snapPoint(cursor.raw,anchor,cursor.shift,pointerTool);
    const opening = !doorReplacement && pointer && (['door','gate','wicket'].includes(tool)&&!anchor || tool==='window'&&windowStart)
        && openingAt(cursor.raw);
    const preview = pointer && (opening || (tool==='fixture'
        ? {kind:'fixture',id:'preview',a:pointer.at,symbol:fixtureSymbol,size:1,rotation:fixtureRotation}
        : provisionalShape(anchor,pointer.at,pointer.link)));
    const visible = preview ? [...shapes, preview] : shapes;
    const structure=['wall','room'].includes(preview?.kind)?visible:shapes;
    const rooms=shapes.filter(isBoundRoom);
    if (!roomToggle.hidden) {
        const label=rooms.length?`Místnosti (${rooms.length})`:'Místnosti';
        if (roomToggle.textContent!==label) roomToggle.textContent=label;
        roomToggle.disabled=!rooms.length;
        roomToggle.setAttribute('aria-pressed',String(showPdfRooms&&rooms.length>0));
    }
    if (showPdfRooms&&!plan.monochrome) {
        ctx.save();
        ctx.fillStyle=theme==='light'||theme==='mono'?'#178bb220':'#65d9ff22';
        for (const room of rooms) {traceRoom(ctx,{points:room.vertices});ctx.fill('evenodd');}
        ctx.restore();
    }
    if (!plan.monochrome) drawDaylight(ctx,visible,daylight.valueAsNumber/100,theme,structure,bg);
    drawPlan(ctx, visible, {selected:preview?.id || selectedIds,lineWidth:1.8/camera.scale,minimumLine:.55/camera.scale,theme,
        outlineOnly:!wallFill,view});
    if (pendingErase) drawErasePreview(cursor?.raw);
    if (tool==='select' && !drag?.frame) drawHandles(shapes,theme);
    if (drag?.frame && drag.end) drawSelectionFrame(drag.raw,drag.end);
    if (resizeFeedback) drawResizeFeedback(shapes);
    const windowEdge=windowStart&&openingEdge(plan.shapes,windowStart);
    const windowMarker=windowEdge&&point(windowEdge.a,frame(windowEdge.a,windowEdge.b).direction,windowStart.start);
    const marker=anchor||windowMarker;
    if (marker) {
        const radius = 4 / camera.scale;
        ctx.fillStyle = theme === 'dark' ? '#76d6ff' : '#087b74';
        ctx.beginPath();
        ctx.arc(marker.x, marker.y, radius, 0, Math.PI * 2);
        ctx.fill();
    }
    if (cursor) {
        const target = drag?.snap || (!opening && pointer);
        if (target?.type) drawSnapMarker(target,theme);
        const at = target?.at || cursor.raw;
        byId('coordinates').textContent = `X ${number.format(Math.round(at.x))} · Y ${number.format(Math.round(at.y))} mm`;
    }
    updateZoomDisplay();
    const distances = [1,2,5,10,20,50,100,250,500,1000,2000,5000,10000,20000,50000];
    const mark = distances.findLast(value => value * camera.scale <= 130) || 1;
    const ruler = byId('scale-mark');
    ruler.style.width = `${mark * camera.scale}px`;
    ruler.textContent = mark >= 1000 ? `${number.format(mark / 1000)} m` : `${mark} mm`;
}

function drawErasePreview(raw) {
    const {wall,offset}=pendingErase;
    const target=raw && eraseRange(wall,offset,eraseOffset(wall,raw));
    ctx.save();
    ctx.fillStyle='#ff696b70';
    ctx.strokeStyle='#ff777a';
    ctx.lineWidth=2/camera.scale;
    if (target) {
        const {a,b,normal,half}=target;
        ctx.beginPath();
        const first=point(a,normal,half);
        ctx.moveTo(first.x,first.y);
        for (const at of [point(b,normal,half),point(b,normal,-half),point(a,normal,-half)]) ctx.lineTo(at.x,at.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }
    const first=point(wall.a,wall.direction,offset);
    ctx.beginPath();
    ctx.arc(first.x,first.y,4/camera.scale,0,Math.PI*2);
    ctx.fillStyle='#ff777a';
    ctx.fill();
    ctx.restore();
}

function eraseOffset(wall,raw) {
    return erasePoint(plan.shapes,wall,raw,snapActive()?gridStep():0,9/camera.scale);
}

function eraseClick(raw) {
    if (workLayer()&&workLayer()!=='building') return;
    if (pendingErase) {
        const {wall,offset}=pendingErase;
        const range=eraseRange(wall,offset,eraseOffset(wall,raw));
        if (range && commit({...plan,shapes:eraseSpan(plan.shapes,range)})) notify('Část stěny byla odstraněna.');
    } else {
        const wall=eraseWallAt(plan.shapes,raw,5/camera.scale);
        if (wall) {
            pendingErase={wall,offset:eraseOffset(wall,raw)};
            notify('Zvolte druhý bod na stejné stěně.');
        }
    }
    queueDraw();
}

function drawSnapMarker({at,type},theme) {
    const dark = theme==='dark'||theme==='blueprint';
    const size = 5/camera.scale;
    ctx.save();
    ctx.translate(at.x,at.y);
    if (type!=='endpoint') ctx.rotate(Math.PI/4);
    const radius = type==='endpoint' ? size : size*.8;
    ctx.strokeStyle = dark ? '#15191c' : '#fff';
    ctx.lineWidth = 4/camera.scale;
    ctx.strokeRect(-radius,-radius,2*radius,2*radius);
    ctx.strokeStyle = dark ? '#99f0fd' : '#006579';
    ctx.lineWidth = 2/camera.scale;
    ctx.strokeRect(-radius,-radius,2*radius,2*radius);
    ctx.restore();
}

function hitShape(raw) {
    const threshold = 10 / camera.scale;
    const shapes=editableShapes();
    const area={left:raw.x,right:raw.x,top:raw.y,bottom:raw.y};
    let nearestPath=null, nearestDistance=threshold;
    for (let i=shapes.length-1;i>=0;i--) {
        const shape=shapes[i];
        if (!pathInView(shape,area,threshold)) continue;
        if (shape.sourceId && (shape.kind==='line'||shape.kind==='polyline')) {
            const edges=shape.kind==='line'?[shape]:polylineEdges(shape);
            for (const edge of edges) {
                const gap=projectOntoEdge(raw,edge).distance;
                if (gap<nearestDistance) {
                    nearestDistance=gap;
                    nearestPath=shape;
                }
            }
            continue;
        }
        if (isOpening(shape)) {
            const wall = plan.shapes.find(item => item.id === shape.host);
            const edge = wallEdges(wall)[shape.edge];
            const projected = projectOntoEdge(raw, edge);
            if ((projected.distance < threshold + wall.thickness / 2 && Math.abs(projected.offset - shape.offset) < shape.width / 2)
                || (isSwinging(shape)&&swingHit(raw,edge,shape,threshold))) return shape;
        }
        if (shape.kind==='note') {
            const {angle,width,height}=noteFrame(shape),dx=raw.x-shape.a.x,dy=raw.y-shape.a.y;
            const cos=Math.cos(angle),sin=Math.sin(angle);
            if (Math.abs(dx*cos+dy*sin)<width/2+threshold/2 && Math.abs(dy*cos-dx*sin)<height/2+threshold/2) return shape;
        }
        if (shape.kind==='polyline' && polylineEdges(shape).some(edge=>projectOntoEdge(raw,edge).distance<threshold)) return shape;
        if (shape.kind === 'dimension') {
            const [a, b] = dimensionPoints(shape);
            if (projectOntoEdge(raw, {a,b}).distance < threshold) return shape;
        }
        if (['line','arrow','barrier'].includes(shape.kind) && projectOntoEdge(raw, shape).distance < threshold) return shape;
        if (isOpeningSpan(shape)) {
            const opening=freeOpening(shape);
            if (projectOntoEdge(raw,shape).distance<threshold||(isSwinging(opening)&&swingHit(raw,shape,opening,threshold))) return shape;
        }
        if (shape.kind==='fixture') {
            const {w,h,cos,sin}=fixtureFrame(shape),dx=raw.x-shape.a.x,dy=raw.y-shape.a.y;
            if (Math.abs(dx*cos+dy*sin)<w/2 && Math.abs(-dx*sin+dy*cos)<h/2) return shape;
        }
        if (shape.kind === 'room' && !isBoundRoom(shape) && shape.title
            && Math.abs((shape.a.x + shape.b.x) / 2 - raw.x) < shape.title.length * 65
            && Math.abs((shape.a.y + shape.b.y) / 2 - raw.y) < 145) return shape;
    }
    const wall = nearestWall(shapes, raw, threshold);
    return wall ? shapes.find(item => item.id === wall.host) : nearestPath??shapes.filter(shape=>isBoundRoom(shape)&&
        raw.x>=shape.a.x&&raw.x<=shape.b.x&&raw.y>=shape.a.y&&raw.y<=shape.b.y&&containsPoint(shape.vertices,raw))
        .sort((a,b)=>roomArea(a)-roomArea(b))[0];
}

function addShape(shape) {
    if (placementConflicts(plan.shapes,shape)) {
        notify('Toto místo už je obsazené. Zvolte jiné umístění.');
        return null;
    }
    const layer=workLayer();
    const item = {...shape,id:crypto.randomUUID(),...(layer&&layer!=='building'?{
        layer:layer==='color'?'pdf-color':'pdf-detail',sourceId:plan.background.source.id,
        ...(layer==='color'&&!shape.ink?{ink:'#be2b65'}:{})}:{} )};
    selectedIds = new Set([item.id]);
    if (commit({...plan, shapes:[...plan.shapes,item]})) return item;
    setSelection([]);
    return null;
}

function drawClick(raw, shift) {
    if (tool==='erase') { eraseClick(raw); return; }
    if (doorReplacement) {
        const {at}=snapPoint(raw,anchor,shift,'doorSpan');
        if (!anchor) {
            anchor=at;
            notify('Zvolte protější hranu dveří.');
            queueDraw();
            return;
        }
        const door=provisionalShape(anchor,at);
        if (!door) return;
        const {ids,sourceId}=doorReplacement;
        const rest=plan.shapes.filter(shape=>!ids.has(shape.id));
        if (placementConflicts(rest,door)) {
            notify('V otvoru již jsou dveře nebo okno.');
            return;
        }
        const item={...door,id:crypto.randomUUID(),sourceId};
        if (commit({...plan,shapes:[...rest,item]})) {
            setTool('select');
            setSelection([item.id]);
        }
        return;
    }
    if (tool==='calibrate') {
        const {at}=snapPoint(raw,null,shift);
        if (!anchor) {
            anchor=at;
            notify('Zvolte druhý bod.');
            queueDraw();
        } else if (distance(anchor,at)*camera.scale>=3) {
            const length=distance(anchor,at);
            setTool('select');
            showCadScale(length);
        }
        return;
    }
    if (['door','window','gate','wicket'].includes(tool)) {
        const opening = !anchor&&openingAt(raw);
        if (tool==='window' && !windowStart && opening) {
            windowStart=opening;
            notify('Zvolte druhý okraj okna na stejné stěně.');
            queueDraw();
        } else if (opening) {
            const {start,...shape}=opening;
            if (addShape(shape)) setTool('select');
        }
        else if (['door','window'].includes(tool)&&(!plan.background?.source||windowStart)) {
            notify('Vyberte volné místo na dostatečně dlouhé stěně.');
        }
        else {
            const kind=tool==='door'||tool==='window'?tool+'Span':tool;
            const {at}=snapPoint(raw,anchor,shift,kind);
            if (!anchor) {
                anchor=at;
                notify(kind.endsWith('Span')?'Zvolte druhý okraj otvoru.':'Zvolte druhý sloupek.');
                queueDraw();
            } else {
                const span=provisionalShape(anchor,at);
                if (span&&addShape(span)) setTool('select');
            }
        }
        return;
    }
    const {at,link} = snapPoint(raw,anchor,shift);
    if (tool==='fixture') {
        if (addShape({kind:tool,a:at,symbol:fixtureSymbol,size:1,rotation:fixtureRotation})) setTool('select');
        return;
    }
    if (tool === 'note') {
        addShape({kind:tool,a:at,text:'Popisek'});
        setTool('select');
        showProperties(true);
        const input = byId('properties').querySelector('input');
        input?.focus({preventScroll:true});
        input?.select();
        return;
    }
    if (!anchor) {
        anchor = at;
        anchorLink=link;
        notify(tool === 'room' ? 'Zvolte protilehlý roh.' : 'Zvolte koncový bod.');
        queueDraw();
        return;
    }
    const shape = provisionalShape(anchor,at,link);
    if (!shape) return;
    anchor = null;
    anchorLink=null;
    if (addShape(shape) && ['wall','room','barrier'].includes(tool)) setTool('select');
}

function handlesFor(shape, shapes) {
    if (isBoundRoom(shape)) return [];
    const center = edge=>({x:(edge.a.x+edge.b.x)/2,y:(edge.a.y+edge.b.y)/2});
    if (shape.kind==='wall') return [{kind:'a',at:shape.a},{kind:'b',at:shape.b},{kind:'thickness',at:center(shape)}];
    if (shape.kind==='room') return [{kind:'a',at:shape.a},{kind:'b',at:shape.b},
        ...wallEdges(shape).map(edge=>({kind:'thickness',at:center(edge)}))];
    if (shape.kind==='polyline') return [{kind:'a',at:shape.a},...shape.vertices.map((at,index)=>({kind:`vertex:${index}`,at}))];
    if (shape.kind==='window') {
        const edge=openingEdge(shapes,shape), direction=frame(edge.a,edge.b).direction;
        return [{kind:'openingStart',at:point(edge.a,direction,shape.offset-shape.width/2)},
            {kind:'openingEnd',at:point(edge.a,direction,shape.offset+shape.width/2)}];
    }
    if (shape.kind==='fixture') return [{kind:'size',at:shape.a}];
    if (['line','arrow','barrier'].includes(shape.kind)||isOpeningSpan(shape)) return [{kind:'a',at:shape.a},{kind:'b',at:shape.b}];
    return [];
}

function handleAt(raw, kind, hovered=undefined) {
    if (selectedIds.size>1) return null;
    if (hovered===undefined) hovered=hitShape(raw)||null;
    const candidates=new Set([plan.shapes.find(shape=>shape.id===singleSelection()),hovered,
        ...editableShapes().filter(shape=>shape.kind==='window')].filter(Boolean));
    for (const shape of candidates) {
        const handle=handlesFor(shape,plan.shapes).find(handle=>(!kind||handle.kind===kind)&&distance(handle.at,raw)<9/camera.scale);
        if (handle) return {...handle,shape};
    }
    return null;
}

function drawHandles(shapes,theme) {
    if (selectedIds.size>1) return;
    const chosen=shapes.find(shape=>shape.id===singleSelection());
    const hovered=!drag&&cursor?hitShape(cursor.raw)||null:null;
    const edge=!drag&&cursor&&handleAt(cursor.raw,null,hovered)?.shape;
    for(const shape of new Set([chosen,hovered,edge].filter(Boolean))) for(const handle of handlesFor(shape,shapes)) {
        const active=cursor&&distance(cursor.raw,handle.at)<9/camera.scale;
        const radius=(active?5.8:3.8)/camera.scale;
        ctx.beginPath();
        ctx.arc(handle.at.x,handle.at.y,radius,0,Math.PI*2);
        ctx.fillStyle=active?'#51c6f7':theme==='dark'?'#27272c':'#f1f8fb';
        ctx.strokeStyle='#38aada';
        ctx.lineWidth=1.5/camera.scale;
        ctx.fill();ctx.stroke();
    }
}

function drawSelectionFrame(start,end) {
    const {left,right,top,bottom}=selectionRect(start,end);
    ctx.save();
    ctx.fillStyle='#57c7f127';
    ctx.strokeStyle='#57c7f5';
    ctx.lineWidth=1.5/camera.scale;
    ctx.setLineDash([5/camera.scale,3/camera.scale]);
    ctx.fillRect(left,top,right-left,bottom-top);
    ctx.strokeRect(left,top,right-left,bottom-top);
    ctx.restore();
}

function drawResizeFeedback(shapes) {
    const shape=shapes.find(item=>item.id===resizeFeedback.id);
    if (!shape?.a) return;
    const {w,h,cos,sin}=fixtureFrame(shape), unit=1/camera.scale;
    const width=(Math.abs(cos)*w+Math.abs(sin)*h)/2;
    const height=(Math.abs(sin)*w+Math.abs(cos)*h)/2;
    ctx.save();
    ctx.lineWidth=1.8*unit;
    ctx.strokeStyle='#38aada';
    const sign=resizeFeedback.increasing?1:-1;
    for (const dir of [{x:-1,y:0},{x:1,y:0},{x:0,y:-1},{x:0,y:1}]) {
        const center=point(shape.a,dir,(dir.x?width:height)+14*unit);
        const tip=point(center,dir,sign*6*unit), tail=point(center,dir,-sign*6*unit);
        const base=point(tip,dir,-sign*5*unit), across={x:-dir.y,y:dir.x};
        const a=point(base,across,4*unit), b=point(base,across,-4*unit);
        ctx.beginPath();
        ctx.moveTo(tail.x,tail.y);ctx.lineTo(tip.x,tip.y);
        ctx.moveTo(a.x,a.y);ctx.lineTo(tip.x,tip.y);ctx.lineTo(b.x,b.y);
        ctx.stroke();
    }
    ctx.restore();
}

function scaleFixture(shape, increase, fine) {
    const step=fine ? .025 : .1;
    const size=clamp(Math.round((shape.size+(increase?step:-step))*1000)/1000,.3,4);
    if (size===shape.size) return;
    setSelection([shape.id],false);
    replaceShape({...shape,size});
    resizeFeedback={id:shape.id,increasing:increase};
    clearTimeout(resizeTimeout);
    resizeTimeout=setTimeout(()=>{resizeFeedback=null;queueDraw();},540);
}

function translateShape(shape, dx, dy) {
    const position = p => ({x:p.x + dx,y:p.y + dy});
    return {...shape,a:position(shape.a),...(shape.b ? {b:position(shape.b)} : {}),
        ...(shape.kind==='polyline'?{vertices:shape.vertices.map(position)}:{})};
}
function movement(raw,initial) {
    return {dx:raw.x-initial.x,dy:raw.y-initial.y};
}

function updateGroupMoving(raw) {
    const {dx,dy}=movement(raw,drag.raw);
    if (!dx&&!dy) { moving=null; return; }
    const shapes=plan.shapes.map(shape=>{
        if (!selectedIds.has(shape.id)||isBoundRoom(shape)) return shape;
        if (!isOpening(shape)) return translateShape(shape,dx,dy);
        if (selectedIds.has(shape.host)) return shape;
        const edge=openingEdge(plan.shapes,shape),{direction}=frame(edge.a,edge.b);
        return {...shape,offset:shape.offset+dx*direction.x+dy*direction.y};
    });
    if (validatePlan({...plan,shapes})) moving=shapes;
}

function updateMoving(raw, initial, shift) {
    const shape = drag.shape;
    if (drag.handle?.startsWith('vertex:')) {
        const index=Number(drag.handle.slice(7));
        const delta=movement(raw,initial), vertex=shape.vertices[index];
        const target=snapPoint({x:vertex.x+delta.dx,y:vertex.y+delta.dy},null,false,shape.kind,shape.id);
        drag.snap=target;
        moving=shapesAfterDrag({...shape,vertices:shape.vertices.map((vertex,i)=>i===index?target.at:vertex)});
        return;
    }
    if (drag.handle==='a'||drag.handle==='b') {
        const key=drag.handle;
        const delta=movement(raw,initial);
        const target=snapPoint({x:shape[key].x+delta.dx,y:shape[key].y+delta.dy},null,false,shape.kind,shape.id);
        let {at}=target;
        drag.snap=null;
        if (shape.kind==='room') {
            const far=key==='a'?shape.b:shape.a;
            const direction=key==='a'?-1:1;
            at=shift?squareCorner(far,at,direction,direction)
                :{x:far.x+direction*Math.max(100,(at.x-far.x)*direction),y:far.y+direction*Math.max(100,(at.y-far.y)*direction)};
        }
        const resized={...shape,[key]:at};
        const shapes=shapesAfterDrag(resized);
        if (validatePlan({...plan,shapes})) {
            moving=shapes;
            if (distance(at,target.at)<.01) drag.snap=target;
        }
        return;
    }
    if (isOpening(shape)) {
        const wall = plan.shapes.find(item => item.id === shape.host);
        const edge=wallEdges(wall)[shape.edge];
        const {length,direction}=frame(edge.a,edge.b);
        let start=shape.offset-shape.width/2,end=shape.offset+shape.width/2;
        const travel=dot({x:raw.x-initial.x,y:raw.y-initial.y},direction);
        if (drag.handle==='openingStart') start=clamp(start+travel,1,end-200);
        else if (drag.handle==='openingEnd') end=clamp(end+travel,start+200,length-1);
        else {
            const offset=clamp(shape.offset+travel,shape.width/2+1,length-shape.width/2-1);
            start=offset-shape.width/2; end=offset+shape.width/2;
        }
        const opening = {...shape,offset:(start+end)/2,width:end-start};
        if (canPlaceOpening(plan.shapes, opening)) moving = shapesAfterDrag(opening);
        return;
    }
    const {dx,dy}=movement(raw,initial);
    if (!dx&&!dy) { moving=null; return; }
    if (shape.kind==='dimension' && (shape.links?.a||shape.links?.b)) {
        if (distance(shape.a,shape.b)>=1) {
            const normal=frame(shape.a,shape.b).normal;
            moving=shapesAfterDrag({...shape,extension:clamp(shape.extension+dot({x:dx,y:dy},normal),-MAX_COORDINATE,MAX_COORDINATE)});
        }
    } else moving=shapesAfterDrag(translateShape(shape,dx,dy));
}

function shapesAfterDrag(shape) {
    const original=drag?.shape;
    const shift=original?.kind==='wall' && drag.handle==='a'
        ? (shape.a.x-original.a.x)*frame(original.a,original.b).direction.x+(shape.a.y-original.a.y)*frame(original.a,original.b).direction.y : 0;
    return plan.shapes.map(item=>item.id===shape.id?shape:(shift&&item.host===shape.id?{...item,offset:item.offset-shift}:item));
}

function trackDragMovement(screen,shift) {
    if (drag.handle==='thickness'||(!drag.moved&&distance(drag.screen,screen)<=3)) return;
    drag.moved=true;
    drag.pending={screen,shift};
}

function flushDragMovement() {
    if (!drag?.pending) return;
    const {screen,shift}=drag.pending;
    drag.pending=null;
    const raw=worldAt(screen);
    if (drag.group) updateGroupMoving(raw);
    else updateMoving(raw,drag.raw,shift);
}

canvas.addEventListener('pointerdown', event => {
    if (drag || (event.button !== 0 && event.button !== 1)) return;
    event.preventDefault();
    canvas.focus({preventScroll:true});
    const screen = canvasPoint(event);
    const raw = worldAt(screen);
    if (tool === 'hand' || isSpaceDown || event.button === 1) {
        drag = {id:event.pointerId,screen,x:camera.x,y:camera.y};
        canvas.setAttribute('data-panning','');
    } else if (tool === 'select') {
        const handle=handleAt(raw);
        const hit = handle?.shape||hitShape(raw);
        if (!hit) {
            drag={id:event.pointerId,screen,raw,frame:true,additive:event.shiftKey};
        } else if (event.shiftKey && !(hit.kind==='room' && ['a','b'].includes(handle?.kind))) {
            const ids=new Set(selectedIds);
            if (ids.has(hit.id)) ids.delete(hit.id);
            else ids.add(hit.id);
            setSelection(ids,false);
            if (ids.size>1) notify(`Vybrané prvky: ${ids.size}`);
        } else if (selectedIds.size>1&&selectedIds.has(hit.id)) {
            drag={id:event.pointerId,screen,shape:hit,raw,group:true};
        } else {
            setSelection([hit.id]);
            drag=isBoundRoom(hit)?{id:event.pointerId,screen,raw,frame:true,clickedRoom:hit.id}
                :{id:event.pointerId,screen,shape:hit,raw,handle:handle?.kind};
        }
    } else {
        cursor = {raw,shift:event.shiftKey};
        drawClick(raw, event.shiftKey);
    }
    if (drag) canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
    const screen = canvasPoint(event);
    const raw = worldAt(screen);
    if (drag?.id === event.pointerId) {
        if (drag.frame) {
            if (distance(drag.screen,screen)>3||drag.end) drag.end=raw;
        } else if (!drag.shape) {
            viewFitted=false;
            camera.x = drag.x + screen.x - drag.screen.x;
            camera.y = drag.y + screen.y - drag.screen.y;
        } else trackDragMovement(screen,event.shiftKey);
    }
    cursor = {raw,shift:event.shiftKey};
    queueDraw();
});
function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    if (event.type === 'pointerup') {
        if (drag.shape) {
            trackDragMovement(canvasPoint(event),event.shiftKey);
            flushDragMovement();
        }
        if (drag.frame) {
            const end=canvasPoint(event);
            const ids=distance(drag.screen,end)>3
                ?selectShapes(editableShapes(),selectionRect(drag.raw,worldAt(end))):new Set(drag.clickedRoom?[drag.clickedRoom]:[]);
            if (drag.additive) for (const id of selectedIds) ids.add(id);
            setSelection(ids,false);
            if (ids.size) notify(`Vybrané prvky: ${ids.size}`);
        } else if (moving) {
            commit({...plan,shapes:moving});
        } else if (drag.group&&!drag.moved) setSelection([drag.shape.id]);
    }
    moving = null;
    drag = null;
    canvas.removeAttribute('data-panning');
    queueDraw();
}
canvas.addEventListener('pointerup', finishDrag);
canvas.addEventListener('pointercancel', finishDrag);
canvas.addEventListener('lostpointercapture', finishDrag);
canvas.addEventListener('pointerleave', () => { cursor = null; queueDraw(); });
canvas.addEventListener('wheel', event => {
    event.preventDefault();
    const handle=tool==='select'&&handleAt(worldAt(canvasPoint(event)));
    if (handle?.kind==='size' && !drag && !event.ctrlKey && event.deltaY) {
        scaleFixture(handle.shape,event.deltaY<0,event.shiftKey);
        return;
    }
    if (handle?.kind==='thickness' && !drag && !event.ctrlKey) {
        const thin=handle.shape.sourceId&&handle.shape.thickness<30&&(plan.background?.modelScale??1)<5;
        const step=thin?(event.shiftKey?.05:.2):(event.shiftKey?5:20);
        const min=handle.shape.kind==='wall'?0:30;
        replaceShape({...handle.shape,thickness:clamp(handle.shape.thickness-Math.sign(event.deltaY)*step,min,1200)});
        return;
    }
    zoomAt(Math.exp(-clamp(event.deltaY, -160, 160) * 0.003), canvasPoint(event));
}, {passive:false});

function replaceShape(shape) {
    if (JSON.stringify(plan.shapes.find(item => item.id === shape.id)) === JSON.stringify(shape)) return;
    if (!commit({...plan,shapes:plan.shapes.map(item => item.id === shape.id ? shape : item)})) renderProperties();
}

function removeSelected() {
    if (!selectedIds.size) return;
    commit({...plan,shapes:plan.shapes.filter(shape=>!selectedIds.has(shape.id)&&!selectedIds.has(shape.host))});
}

function splitPolyline({id,sourceId,weight,ink,layer,dash,...path}) {
    const segments=polylineEdges(path).map(({a,b})=>distance(a,b)>=1
        ? {id:crypto.randomUUID(),kind:'line',a,b,sourceId,weight,ink,layer,dash} : null);
    const lines=segments.filter(Boolean);
    if (lines.length<2) return;
    if (plan.shapes.length+lines.length-1>MAX_SHAPES) {
        notify('Rozdělením by byl překročen limit prvků ve výkresu.');
        return;
    }
    const shapes=plan.shapes.flatMap(item=>{
        if (item.id===id) return lines;
        if (item.kind!=='dimension'||!item.links) return [item];
        const links={...item.links};
        for (const end of ['a','b']) {
            const link=links[end];
            if (link?.host!==id) continue;
            const segment=segments[link.vertex];
            if (segment) links[end]={host:segment.id,t:link.t};
            else delete links[end];
        }
        return [{...item,links}];
    });
    if (commit({...plan,shapes})) setSelection([],false);
}

function copySelected() {
    clipboard = plan.shapes.filter(shape=>!isBoundRoom(shape)&&(selectedIds.has(shape.id)||selectedIds.has(shape.host)));
    pasteCount = 0;
    notify(`Zkopírované prvky: ${clipboard.length}`);
}

function pasteOpening(shapes,opening) {
    const edge = openingEdge(shapes,opening);
    if (!edge) return null;
    const half = opening.width/2;
    const near = 1+half, far = distance(edge.a,edge.b)-near;
    if (near>far) return null;
    const offsets = [clamp(opening.offset,near,far),near,far];
    for (const shape of shapes) {
        if (!isOpening(shape) || shape.host!==opening.host || shape.edge!==opening.edge) continue;
        const clearance = half+shape.width/2+2;
        offsets.push(shape.offset-clearance,shape.offset+clearance);
    }
    offsets.sort((a,b)=>Math.abs(a-opening.offset)-Math.abs(b-opening.offset));
    for (const offset of offsets) {
        const candidate = {...opening,offset};
        if (offset>=near && offset<=far && canPlaceOpening(shapes,candidate)) return candidate;
    }
    return null;
}

function pasteSelection() {
    if (plan.shapes.length+clipboard.length>MAX_SHAPES) {
        notify('Vložením by byl překročen limit prvků ve výkresu.');
        return;
    }
    const ids = new Map(clipboard.map(shape=>[shape.id,crypto.randomUUID()]));
    const loose = clipboard.filter(shape=>!isOpening(shape));
    const offsetStep=24/camera.scale;
    let slot=pasteCount+1;
    let inserted;
    for (let attempt=0;attempt<64;attempt++,slot++) {
        const delta=offsetStep*slot;
        inserted=loose.map(({sourceId,...shape})=>
            ({...remapDimensionLinks(translateShape(shape,delta,delta),ids),id:ids.get(shape.id)}));
        if (inserted.every(shape=>!placementConflicts(plan.shapes,shape))) break;
        inserted=null;
    }
    if (!inserted) {
        notify('V blízkosti není místo pro vložení. Přesuňte nebo zmenšete vybrané prvky.');
        return;
    }
    const shapes = [...plan.shapes,...inserted];
    for (const shape of clipboard.filter(isOpening)) {
        const id = ids.get(shape.id);
        const host = ids.get(shape.host);
        const opening = host ? {...shape,id,host} : pasteOpening(shapes,{...shape,id});
        if (!opening) {
            notify('Na původní stěně není místo pro vložení otvoru.');
            return;
        }
        shapes.push(opening);
    }
    if (!commit({...plan,shapes})) return;
    pasteCount=slot;
    setTool('select');
    setSelection(ids.values(),false);
    notify(`Vložené prvky: ${ids.size}`);
}

function field(label, value, options, apply) {
    const wrapper = document.createElement('label');
    wrapper.className = 'setting';
    wrapper.append(label);
    const input = document.createElement('input');
    input.type = options.type || 'number';
    input.value = value;
    if (input.type === 'number') {
        input.min = options.min ?? -1_000_000;
        input.max = options.max ?? 1_000_000;
        input.step = options.step || 'any';
        input.required = true;
    } else input.maxLength = 120;
    input.addEventListener('change', () => {
        if (!input.reportValidity()) return;
        apply(input.type === 'number' ? input.valueAsNumber : input.value);
    });
    wrapper.append(input);
    return wrapper;
}

function action(label, handler, className = '') {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    if (className) button.className = className;
    button.addEventListener('click', handler);
    return button;
}

function doorReplacementAction(shapes) {
    const sourceId=plan.background?.source?.id;
    if (!sourceId||!shapes.length||shapes.some(shape=>shape.sourceId!==sourceId||
        !['line','polyline'].includes(shape.kind))) return null;
    return action('Nahradit dveřmi',()=>{
        setTool('door');
        doorReplacement={ids:new Set(shapes.map(shape=>shape.id)),sourceId};
        notify('Zvolte hranu dveří na straně pantů.');
    });
}

function textReplacementField(shapes) {
    if (!shapes.length||shapes.some(shape=>!['line','polyline'].includes(shape.kind))) return null;
    return field('Nahradit textem','',{type:'text'},value=>{
        const text=value.trim();
        if (!text) return;
        const points=shapes.flatMap(shape=>[shape.a,...(shape.vertices??[shape.b])]);
        const bounds=points.reduce((box,at)=>({left:Math.min(box.left,at.x),right:Math.max(box.right,at.x),
            top:Math.min(box.top,at.y),bottom:Math.max(box.bottom,at.y)}),{left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity});
        const ids=new Set(shapes.map(shape=>shape.id));
        const sourceId=shapes[0].sourceId;
        const note={id:crypto.randomUUID(),kind:'note',text,a:{x:(bounds.left+bounds.right)/2,y:(bounds.top+bounds.bottom)/2},
            height:Math.max(1,bounds.bottom-bounds.top),angle:0,...(sourceId?{sourceId}:{}),
            ...(shapes[0].layer?{layer:shapes[0].layer}:{}),...(shapes[0].ink?{ink:shapes[0].ink}:{})};
        if (commit({...plan,shapes:[...plan.shapes.filter(shape=>!ids.has(shape.id)),note]})) setSelection([note.id]);
    });
}

function doorStyles(fixed,change) {
    const choices=document.createElement('div');
    choices.className='door-styles';
    choices.setAttribute('role','group');
    choices.setAttribute('aria-label','Typ dveří');
    for (const [value,label,symbol] of [[false,'Jednokřídlé dveře','doorSingle'],[true,'Dveře s pevným menším křídlem','doorFixed']]) {
        const button=action('',()=>change(value));
        button.title=label;
        button.setAttribute('aria-label',label);
        button.setAttribute('aria-pressed',String(fixed===value));
        icon(button,symbol);
        choices.append(button);
    }
    return choices;
}

function renderProperties() {
    const properties = byId('properties');
    properties.replaceChildren();
    if (tool==='select'&&selectedIds.size>1) {
        byId('property-title').textContent=`Vybrané prvky: ${selectedIds.size}`;
        const replace=doorReplacementAction(plan.shapes.filter(item=>selectedIds.has(item.id)));
        if (replace) properties.append(replace);
        const text=textReplacementField(plan.shapes.filter(item=>selectedIds.has(item.id)));
        if (text) properties.append(text);
        properties.append(action('Odstranit vybrané prvky',removeSelected,'remove'));
        return;
    }
    const shape = plan.shapes.find(item => item.id === singleSelection());
    const editing = tool === 'select' || tool === 'hand' ? shape : null;
    byId('property-title').textContent = editing ? labels[editing.kind] : labels[tool];
    if (!editing) {
        const help = document.createElement('p');
        help.textContent = hints[tool];
        properties.append(help);
        if (['wall','room'].includes(tool)) {
            properties.append(field('Tloušťka (mm)',tool==='room'?Math.max(30,defaults.thickness):defaults.thickness,
                {min:tool==='wall'?0:30,max:1200},value=>{defaults.thickness=value;}));
        }
        if (['door','gate','wicket'].includes(tool)) {
            properties.append(field('Šířka (mm)', defaults[tool], {min:200,max:10000}, value => { defaults[tool] = value; }));
        }
        if (tool==='door') properties.append(doorStyles(fixedDoorLeaf,value=>{
            fixedDoorLeaf=value;
            renderProperties();
            queueDraw();
        }));
        return;
    }
    const patch = (key, value) => replaceShape({...editing,[key]:value});
    if (isBoundRoom(editing)) {
        const area=document.createElement('output');
        area.textContent=`${plan.background?.estimatedScale?'≈ ':''}${number.format(roomArea(editing))} m²`;
        properties.append(field('Název místnosti',editing.title,{type:'text'},value=>patch('title',value.trim())),
            area,action('Odstranit místnost',removeSelected,'remove'));
        return;
    }
    if (isOpening(editing)) {
        properties.append(field('Šířka (mm)', editing.width, {min:200,max:10000}, value => patch('width',value)));
        properties.append(field('Pozice (mm)', Math.round(editing.offset), {min:1}, value => patch('offset',value)));
        if (editing.kind==='door') properties.append(doorStyles(Boolean(editing.fixedLeaf),value=>patch('fixedLeaf',value)));
        if (isSwinging(editing)) {
            properties.append(action('Otočit na druhou stranu', () => patch('side',-editing.side)));
            if (editing.kind!=='gate') properties.append(action('Přehodit pant vlevo / vpravo', () => patch('hinge',-(editing.hinge ?? 1))));
        }
    } else if (editing.kind==='dimension' && (editing.links?.a||editing.links?.b)) {
        const measurement=document.createElement('output');
        measurement.textContent=`${number.format(Math.round(distance(editing.a,editing.b)))} mm`;
        properties.append(measurement,field('Odsazení (mm)',editing.extension,{},value=>patch('extension',value)));
    } else {
        if (editing.kind === 'note' || editing.kind === 'room') {
            const key = editing.kind === 'note' ? 'text' : 'title';
            properties.append(field('Text', editing[key], {type:'text'}, value => patch(key,value.trim())));
        }
        if (editing.kind==='note'&&editing.height) {
            properties.append(field('Výška textu (mm)',editing.height,{min:1,max:100000},value=>patch('height',value)),
                field('Otočení (°)',editing.angle||0,{min:-360,max:360},value=>patch('angle',value)));
        }
        if (editing.kind==='fixture') {
            const name=document.createElement('p');
            name.textContent=FIXTURES[editing.symbol].name;
            properties.append(name,action('Otočit o 90°',()=>patch('rotation',(editing.rotation+90)%360)),
                field('Velikost (%)',editing.size*100,{min:30,max:400},value=>patch('size',value/100)));
        }
        if (editing.kind==='doorSpan') properties.append(doorStyles(Boolean(editing.fixedLeaf),value=>patch('fixedLeaf',value)));
        if (editing.suggested) properties.append(action('Potvrdit navržené dveře',()=>patch('suggested',false)));
        if (isOpeningSpan(editing)&&isSwinging(freeOpening(editing))) {
            properties.append(action('Otočit na druhou stranu',()=>patch('side',-editing.side)));
            if(editing.kind!=='gateSpan') properties.append(action('Přehodit pant vlevo / vpravo',()=>patch('hinge',-editing.hinge)));
        }
        for (const axis of ['x','y']) {
            properties.append(field(`${axis.toUpperCase()} (mm)`, Math.round(editing.a[axis]), {}, value => {
                const delta = value - editing.a[axis];
                replaceShape(translateShape(editing, axis === 'x' ? delta : 0, axis === 'y' ? delta : 0));
            }));
        }
        if (editing.kind === 'room') {
            for (const [axis,label] of [['x','Šířka'],['y','Hloubka']]) {
                properties.append(field(`${label} (mm)`, Math.round(editing.b[axis] - editing.a[axis]), {min:100},
                    value => patch('b',{...editing.b,[axis]:editing.a[axis] + value})));
            }
        } else if (editing.b) {
            properties.append(field('Délka (mm)', Math.round(distance(editing.a, editing.b)), {min:1},
                value => patch('b',point(editing.a, frame(editing.a, editing.b).direction, value))));
        }
        if (editing.thickness!=null) properties.append(field('Tloušťka (mm)', editing.thickness,
            {min:editing.kind==='wall'?0:isOpeningSpan(editing)?.01:30,max:1200},value=>patch('thickness',value)));
        if (editing.kind==='wall'&&editing.thickness>0) properties.append(action('Zobrazit jako čáru',()=>patch('thickness',0)));
        if (editing.kind === 'dimension') properties.append(field('Odsazení (mm)', editing.extension, {}, value => patch('extension',value)));
    }
    if (editing.kind==='polyline') properties.append(action('Rozdělit na úsečky',()=>splitPolyline(editing)));
    const text=textReplacementField([editing]);
    if (text) properties.append(text);
    const replace=doorReplacementAction([editing]);
    if (replace) properties.append(replace);
    properties.append(action('Odstranit prvek', removeSelected, 'remove'));
}

function renderBackgroundProperties() {
    const properties = byId('background-properties');
    properties.replaceChildren();
    const bg = plan.background;
    if (!bg) return;
    const name = document.createElement('output');
    name.textContent = bg.name;
    const edit = changes => commit({...plan,background:{...bg,...changes}});
    const visibility=document.createElement('label');
    const check=document.createElement('input');
    visibility.className='setting';
    check.type='checkbox';
    check.checked=!bg.hidden;
    check.onchange=()=>edit({hidden:!check.checked});
    visibility.append('Zobrazit předlohu',check);
    properties.append(name);
    if (bg.source) properties.append(action('Nastavit měřítko',()=>byId('cad-scale').click()));
    if (bg.source?.type==='pdf') {
        const layers=document.createElement('label');
        layers.className='setting';
        layers.append('Pracovní vrstva');
        const select=layerSelect.cloneNode(true);
        select.removeAttribute('id');select.hidden=false;select.value=workLayer();
        select.onchange=()=>{layerSelect.value=select.value;layerSelect.dispatchEvent(new Event('change'));};
        layers.append(select);
        properties.append(layers,action('Zvýraznit místnosti',()=>{showPdfRooms=!showPdfRooms;queueDraw();}));
    }
    if (bg.source?.type==='cad') {
        if (bg.mode==='overlay') properties.append(field('Krytí (%)',Math.round(bg.opacity*100),{min:5,max:100},opacity=>edit({opacity:opacity/100})));
        return;
    }
    if (!bg.source) properties.append(visibility);
    properties.append(field('Šířka (mm)',bg.width,{min:1},width=>edit({width})));
    if (bg.mode!=='original') properties.append(field('Krytí (%)',Math.round(bg.opacity*100),{min:5,max:100},opacity=>edit({opacity:opacity/100})));
    for (const axis of ['x','y']) {
        properties.append(field(`${axis.toUpperCase()} (mm)`, bg.a[axis], {}, value => edit({a:{...bg.a,[axis]:value}})));
    }
    properties.append(action('Odebrat podklad', () => commit({...plan,background:null}),'remove'));
}

function allowReplace() {
    return plan === cleanPlan || confirm('Nahradit rozpracovaný výkres? Pokud si ho chcete ponechat, nejprve ho uložte.');
}
function replacePlan(next) {
    backgroundIO++;
    setBackgroundLoading(false);
    plan = cleanPlan = recoverDimensions(next);
    past.length = future.length = 0;
    selectedIds.clear();
    showProperties(false);
    setTool('select');
    refreshPlan();
    fit();
}

function download(content, suffix, mime) {
    const safeName = plan.name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').trim() || 'CADGOOM';
    const url = URL.createObjectURL(new Blob([content], {type:mime}));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName}.${suffix}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function saveProject() {
    projectName.blur();
    const snapshot=plan;
    let originalFile;
    const id=snapshot.background?.source?.id;
    if (id) {
        renderBusy('save',true);
        try {
            const original=await loadOriginal(id);
            if (original) originalFile=await originalDataUrl(original);
        } catch { /* Keep the editable project and preview downloadable. */ }
        finally { renderBusy('save',false); }
    }
    download(JSON.stringify({...snapshot,...(originalFile?{originalFile}:{})}),'cg','application/json');
    if (plan===snapshot) cleanPlan=plan;
    notify(id&&!originalFile?'Výkres byl stažen s uloženým náhledem předlohy.':'Výkres byl stažen.');
}

async function openProject(file) {
    if (!file) return;
    try {
        if (file.size>FILE_SIZE_LIMIT+8*1024*1024+Math.ceil(SOURCE_FILE_LIMIT*4/3)) throw Error();
        const {originalFile,...next}=JSON.parse(await file.text());
        if (!validatePlan(next)) throw Error();
        if (!allowReplace()) return;
        const source=next.background?.source;
        if (source&&originalFile) {
            const previousId=source.id, id=crypto.randomUUID();
            await storeOriginal(id,originalFromDataUrl(originalFile,source.type));
            source.id=id;
            next.shapes=next.shapes.map(shape=>shape.sourceId===previousId?{...shape,sourceId:id}:shape);
        }
        replacePlan(restorePdfRooms(next));
        notify('Výkres byl otevřen.');
    } catch { notify('Soubor se nepodařilo otevřít. Vyberte platný výkres .cg.'); }
}

function choosePdfPage(count) {
    const input=byId('pdf-page-number');
    input.max=count;
    input.value=1;
    byId('pdf-page-count').textContent=`z ${count}`;
    pdfPageDialog.returnValue='';
    return new Promise(resolve=>{
        pdfPageDialog.addEventListener('close',()=>resolve(pdfPageDialog.returnValue==='import'?input.valueAsNumber:null),{once:true});
        pdfPageDialog.showModal();
    });
}

function showCadScale(length) {
    if (!plan.background?.source) return;
    calibrationLength=length;
    byId('cad-scale-error').hidden=true;
    cadScaleInput.value='';
    cadScaleDialog.showModal();
    cadScaleInput.focus();
    cadScaleInput.select();
}

byId('cad-scale-cancel').onclick=()=>cadScaleDialog.close();
byId('cad-scale').onclick=()=>{
    showProperties(false);
    setTool(tool==='calibrate'?'select':'calibrate');
    canvas.focus({preventScroll:true});
};
byId('cad-scale-form').onsubmit=event=>{
    event.preventDefault();
    const entered=cadScaleInput.value.trim();
    const metres=/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(entered)?Number(entered.replace(',','.')):NaN;
    const scale=(plan.background.modelScale??1)*(metres*1000)/calibrationLength;
    const next=withCadScale(plan,scale);
    if (!next) {
        const error=byId('cad-scale-error');
        error.textContent=metres>0?'Některé prvky by při tomto měřítku překročily povolené rozměry.':'Zadejte kladnou délku v metrech.';
        error.hidden=false;
        return;
    }
    if (next!==plan) commit(next);
    cadScaleDialog.close();
    fit();
    canvas.focus({preventScroll:true});
    notify('Měřítko výkresu bylo nastaveno.');
};

async function importBackground(file) {
    if (!file) return;
    const token = ++backgroundIO;
    setBackgroundLoading(true);
    notify('Importuji výkres…');
    try {
        const replacedSource=/\.svg$/i.test(file.name)?null:plan.background?.source?.id;
        const retainedShapes=()=>{
            if (!replacedSource) return plan.shapes;
            const removedIds=new Set(plan.shapes.filter(shape=>shape.sourceId===replacedSource).map(shape=>shape.id));
            return plan.shapes.filter(shape=>!removedIds.has(shape.id)&&!removedIds.has(shape.host));
        };
        const pdf=/\.pdf$/i.test(file.name);
        const result=await importDrawing(file,(pdf?MAX_SHAPES-240:5000)-retainedShapes().length,choosePdfPage);
        if (token!==backgroundIO || !result) { if (token===backgroundIO) notify(''); return; }
        const {shapes,background,page,warnings,traced,reference,walls,openings,columns,suggested,repaired,junctions,sheetScaleUncertain}=result;
        if (!shapes.length && !background) throw Error('Soubor neobsahuje podporovanou 2D geometrii.');
        if (background) {
            const id=crypto.randomUUID();
            const extension=file.name.toLowerCase().split('.').pop();
            const mime=page?'application/pdf':`image/${extension==='jpg'?'jpeg':extension}`;
            await storeOriginal(id,reference||file.slice(0,file.size,mime));
            if (token!==backgroundIO) return;
            background.source=reference?{id,type:'cad'}:page?{id,type:'pdf',page}:{id,type:'image'};
            for (const shape of shapes) shape.sourceId=id;
        }
        const kept=background?retainedShapes():plan.shapes;
        const first=!kept.length;
        const imported=[...shapes,...kept];
        const next=page?{...plan,pdfLayer:'building',colorLayerHidden:true,shapes:updatePdfRoomShapes(imported,background,MAX_SHAPES,true),background}
            :{...plan,shapes:imported,background:background||plan.background};
        if (commit(next)) {
            if (first) {
                const bounds=drawingBounds(shapes,background);
                if (Math.max(bounds.right-bounds.left,bounds.bottom-bounds.top)<1800) byId('grid-step').value='5';
            }
            setTool('select');
            setSelection([],false);
            fit();
            if (background) showProperties(false);
            const parts=shapes.length?`${traced?'Rozpoznané':'Importované'} prvky: ${number.format(shapes.length)}.`:'Podklad bez rozpoznaných prvků.';
            const openingSummary=openings?` Dveře a okna: ${number.format(openings)}.`:'';
            const suggestionSummary=suggested?` Navržené dveře: ${number.format(suggested)}.`:'';
            const columnSummary=columns?` Sloupy: ${number.format(columns)}.`:'';
            const rooms=next.shapes.filter(isBoundRoom).length;
            const roomSummary=rooms?` Místnosti: ${number.format(rooms)}.`:'';
            const scaleSummary=background?.estimatedScale?' Přibližné měřítko PDF · upřesněte v nabídce Měřítko.'
                :sheetScaleUncertain?' Ověřte skutečné rozměry v nabídce Měřítko.':'';
            const wallSummary=walls?` Stěny: ${number.format(walls)}.`:'';
            const repairSummary=(junctions?` Napojené stěny: ${number.format(junctions)}.`:'')+
                (repaired?` Navázané čáry: ${number.format(repaired)}.`:'');
            const summary=parts+wallSummary+columnSummary+openingSummary+roomSummary+suggestionSummary+repairSummary+scaleSummary;
            notify(warnings.length?`${summary} ${warnings.slice(0,5).join(', ')}.`:summary);
        }
    } catch (error) { if (token===backgroundIO) notify(`Výkres nelze otevřít. ${error.message}`.slice(0,300)); }
    finally { if (token === backgroundIO) setBackgroundLoading(false); }
}

function setBackgroundLoading(loading) {
    byId('import-background').disabled = byId('choose-background').disabled = loading;
    renderBusy('import',loading);
}

async function outputOriginal() {
    if (plan.monochrome) return null;
    if (plan.background?.source?.type==='cad') {
        await originalPlan?.ready;
        return null;
    }
    if (plan.background?.hidden || !originalPlan) return null;
    renderBusy('output',true);
    try { return await originalPlan.output(); }
    catch { return null; }
    finally { renderBusy('output',false); }
}

async function exportDrawing(format) {
    const snapshot=plan;
    const includeBackground = format === 'svg';
    const picture=includeBackground?await outputOriginal():null;
    if (snapshot!==plan) return;
    const shapes=includeBackground||workLayer()?displayedShapes():plan.shapes.filter(shape=>!plan.colorLayerHidden||!isColorShape(shape));
    const bounds = drawingBounds(shapes,includeBackground&&!plan.background?.hidden?plan.background:null);
    if (!bounds) {
        notify(format === 'dxf' ? 'DXF potřebuje vektorové prvky výkresu.' : 'Výkres je prázdný.');
        return;
    }
    const width = Math.ceil(bounds.right - bounds.left);
    const height = Math.ceil(bounds.bottom - bounds.top);
    const target = format === 'dxf' ? new DXFPlanContext(width, height) : new SVGPlanContext(width, height);
    target.translate(-bounds.left, -bounds.top);
    try {
        if (includeBackground) renderUnderlay(target,undefined,null,picture);
        drawPlan(target,shapes,{outlineOnly:format==='dxf',...(plan.monochrome?{theme:'mono'}:{})});
        const contents=format==='dxf'?target.toDXF():target.toSVG()
            .replace(`width="${width}" height="${height}"`,`width="${width}mm" height="${height}mm"`);
        download(contents,format,format==='svg'?'image/svg+xml':'application/dxf');
        notify(`Výkres byl exportován do ${format.toUpperCase()}.`);
    } catch { notify('Výkres se nepodařilo exportovat.'); }
}

async function printDrawing(filled,format='a4') {
    const snapshot=plan;
    try { await document.querySelector('.workspace-whale').decode(); } catch { /* Printing still works if the logo is unavailable. */ }
    const picture=await outputOriginal();
    if (snapshot!==plan) return;
    const floor = document.querySelector('.floor-name').textContent.trim();
    const visible={...plan,shapes:displayedShapes(),
        background:plan.monochrome||plan.background?.hidden&&plan.background.source?.type!=='cad'?null:plan.background};
    if (!renderPrintSheet(printSheet,visible,floor,daylight.valueAsNumber/100,target=>renderUnderlay(target,undefined,null,picture),filled,plan.background)) {
        notify('Výkres je prázdný.');
        return;
    }
    printSheet.dataset.format=format;
    requestAnimationFrame(()=>window.print());
}

for (const button of byId('tools').querySelectorAll('[data-tool]')) {
    icon(button,button.dataset.tool);
    const key=toolKeys[button.dataset.tool];
    if (key) {
        const label=document.createElement('kbd');
        label.className='tool-key';
        label.textContent=key;
        label.setAttribute('aria-hidden','true');
        button.setAttribute('aria-keyshortcuts',key);
        button.append(label);
    }
    button.addEventListener('click', () => {
        setTool(button.dataset.tool);
        canvas.focus({preventScroll:true});
    });
}
for (const id of ['undo','redo','fit']) icon(byId(id),id);
icon(byId('toggle-grid'),'grid');
icon(byId('toggle-wall-fill'),'wallFill');
icon(byId('toggle-snap'),'snap');
icon(byId('toggle-properties'),'settings');
icon(byId('open-fixtures'),'fixture');
icon(byId('open-landscape'),'landscape');
function chooseLibrary(outside) {
    byId('fixtures-title').textContent=outside?'Zeleň a vjezd':'Vybavení';
    const buttons=Object.entries(FIXTURES).filter(([,item])=>Boolean(item.outside)===outside).map(([symbol,fixture])=>{
        const button=action(fixture.name,()=>{
            fixtureSymbol=symbol;
            fixtureRotation=0;
            fixturesDialog.close();
            setTool('fixture');
            notify(`${fixture.name} · klikněte na výkres.`);
            canvas.focus({preventScroll:true});
        });
        const side=Math.max(fixture.width,fixture.height)*1.18;
        const preview=new SVGPlanContext(side,side);
        drawPlan(preview,[{kind:'fixture',symbol,a:{x:side/2,y:side/2},size:1,rotation:0}],{lineWidth:side/26,theme:'dark'});
        button.insertAdjacentHTML('afterbegin',preview.toSVG().replace('<svg ','<svg aria-hidden="true" '));
        return button;
    });
    if (outside) for (const kind of ['gate','wicket','barrier']) {
        const button=action(labels[kind],()=>{
            fixturesDialog.close();
            setTool(kind);
            canvas.focus({preventScroll:true});
        });
        icon(button,kind);
        buttons.push(button);
    }
    byId('fixture-list').replaceChildren(...buttons);
    fixturesDialog.showModal();
}
byId('open-fixtures').onclick=()=>chooseLibrary(false);
byId('open-landscape').onclick=()=>chooseLibrary(true);
for (const button of projectMenu.querySelectorAll('[data-menu-icon]')) icon(button,button.dataset.menuIcon);
byId('open-menu').onclick = () => projectMenu.showModal();
byId('empty-project-key').onclick = () => projectMenu.showModal();
projectMenu.addEventListener('click', event => { if (event.target === projectMenu) projectMenu.close(); });
byId('toggle-tools').onclick = event => {
    toolPalette.hidden = !toolPalette.hidden;
    event.currentTarget.setAttribute('aria-expanded',String(!toolPalette.hidden));
};
byId('toggle-theme').onclick = () => {
    const options=Object.keys(themes);
    const theme=options[(options.indexOf(main.dataset.theme)+1)%options.length];
    setTheme(theme);
    try { localStorage.setItem(themeKey,theme); } catch { /* The session can still use the chosen theme. */ }
};
byId('toggle-properties').onclick = () => showProperties(inspector.hidden);
byId('close-properties').onclick = () => {
    showProperties(false);
    byId('toggle-properties').focus();
};
byId('undo').onclick = () => reflectHistory(past, future);
byId('redo').onclick = () => reflectHistory(future, past);
byId('fit').onclick = fit;
byId('zoom-out').onclick = () => setZoomPercent(zoomPercent()-10);
byId('zoom-in').onclick = () => setZoomPercent(zoomPercent()+10);
zoomLevel.onchange=()=>setZoomPercent(Number(zoomLevel.value));
daylight.oninput = queueDraw;
function setGrid(mode) {
    gridMode=mode;
    const button=byId('toggle-grid');
    button.dataset.mode=mode;
    button.setAttribute('aria-pressed',String(mode!=='off'));
    button.setAttribute('aria-label',gridLabels[mode]);
    button.title=gridLabels[mode]+' · přepnout';
    queueDraw();
}
byId('toggle-grid').onclick=()=>setGrid(gridModes[(gridModes.indexOf(gridMode)+1)%gridModes.length]);
byId('toggle-snap').onclick = () => {
    magneticSnap=!magneticSnap;
    byId('toggle-snap').setAttribute('aria-pressed',String(magneticSnap));
    queueDraw();
};
function setWallFill(filled,persist = true) {
    wallFill=filled;
    const button=byId('toggle-wall-fill');
    button.setAttribute('aria-pressed',String(filled));
    button.title=filled?'Stěny s výplní · přepnout na obrysy':'Obrysy stěn · přepnout na výplň';
    if (persist) {
        try { localStorage.setItem(wallFillKey,filled?'filled':'outline'); } catch { /* Use the session setting. */ }
    }
    queueDraw();
}
byId('toggle-wall-fill').onclick=()=>setWallFill(!wallFill);
byId('grid-step').onchange = queueDraw;
function menuAction(id, action) {
    byId(id).onclick = () => {
        projectMenu.close();
        action();
    };
}
menuAction('new-project', () => { if (allowReplace()) replacePlan(blankPlan()); });
menuAction('load-example', () => { if (allowReplace()) replacePlan(samplePlan()); });
menuAction('save-project', saveProject);
menuAction('open-project', () => byId('project-file').click());
byId('project-file').onchange = event => {
    void openProject(event.target.files[0]);
    event.target.value = '';
};
drawingFile.accept=drawingTypes;
for (const button of sourceView.querySelectorAll('[data-source-mode]')) {
    button.onclick=()=>{
        const mode=button.dataset.sourceMode;
        const bg=plan.background;
        if (!bg?.source||bg.mode===mode&&!plan.monochrome) return;
        const unchanged=cleanPlan===plan;
        plan={...plan,monochrome:false,background:{...bg,mode,hidden:mode==='edit'}};
        if (unchanged) cleanPlan=plan;
        setTool('select');
        refreshPlan();
        canvas.focus({preventScroll:true});
    };
}
for (const button of sourceView.querySelectorAll('[data-view-icon]')) icon(button,button.dataset.viewIcon);
byId('monochrome-plan').onclick=()=>{
    const monochrome=!plan.monochrome;
    const background=monochrome&&plan.background?{...plan.background,mode:'edit',hidden:true}:plan.background;
    if (commit({...plan,monochrome,background})) {
        setTool('select');
        canvas.focus({preventScroll:true});
        if (monochrome) notify('Vyberte prvek nebo oblast tažením. Delete odstraní výběr, Ctrl+Z vrátí změnu.');
    }
};
byId('pdf-colors').onclick=()=>{
    layerSelect.value=workLayer()==='color'?'building':'color';
    layerSelect.dispatchEvent(new Event('change'));
};
function editableBackground() {
    const bg=plan.background;
    return bg?.source?.type==='pdf'&&bg.mode!=='edit'?{...bg,mode:'edit',hidden:true}:bg;
}
roomToggle.onclick=()=>{
    showPdfRooms=!showPdfRooms;
    queueDraw();
};
layerSelect.onchange=()=>{
    const unchanged=cleanPlan===plan;
    plan={...plan,pdfLayer:layerSelect.value,colorLayerHidden:layerSelect.value!=='color',background:editableBackground()};
    if (unchanged) cleanPlan=plan;
    setTool('select');
    refreshPlan();
    canvas.focus({preventScroll:true});
};
byId('remove-pdf-colors').onclick=()=>{
    const shapes=plan.shapes.filter(shape=>!isColorShape(shape));
    if (shapes.length!==plan.shapes.length&&commit({...plan,shapes,pdfLayer:'building',colorLayerHidden:true,background:editableBackground()})) {
        setTool('select');
        canvas.focus({preventScroll:true});
    }
};
menuAction('import-background', () => drawingFile.click());
byId('choose-background').onclick = () => drawingFile.click();
drawingFile.onchange = event => {
    void importBackground(event.target.files[0]);
    event.target.value = '';
};
menuAction('open-export', () => byId('export-dialog').showModal());
menuAction('print-plan',()=>void printDrawing(wallFill));
menuAction('print-plan-a3',()=>void printDrawing(wallFill,'a3'));
window.addEventListener('afterprint',()=>printSheet.replaceChildren());
for (const button of document.querySelectorAll('[data-export]')) {
    button.onclick = () => {
        byId('export-dialog').close();
        exportDrawing(button.dataset.export);
    };
}
projectName.onchange = () => {
    const name = projectName.value.trim() || blankPlan().name;
    if (name !== plan.name) commit({...plan,name});
    else projectName.value = name;
};
document.addEventListener('pointerdown',event => {
    if (help.open && !help.contains(event.target)) help.open = false;
});

function rotateFixture(change) {
    const turn=angle=>(angle+change+360)%360;
    if (tool==='fixture') {
        fixtureRotation=turn(fixtureRotation);
        queueDraw();
        return true;
    }
    const shape=plan.shapes.find(item=>item.id===singleSelection());
    if (tool!=='select'||shape?.kind!=='fixture') return false;
    replaceShape({...shape,rotation:turn(shape.rotation)});
    return true;
}
function exitToSelect() {
    if (drag) {
        const pointer=drag.id;
        finishDrag({pointerId:pointer,type:'pointercancel'});
        if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
    }
    isSpaceDown=false;
    help.open=false;
    resizeFeedback=null;
    selectedIds.clear();
    projectName.value=plan.name;
    showProperties(false);
    setTool('select');
    canvas.focus({preventScroll:true});
}
for (const dialog of [projectMenu,fixturesDialog,byId('export-dialog')]) {
    dialog.addEventListener('cancel',event=>{
        event.preventDefault();
        dialog.close();
        exitToSelect();
    });
}
window.addEventListener('keydown', event => {
    if (byId('export-dialog').open || projectMenu.open || fixturesDialog.open || pdfPageDialog.open || cadScaleDialog.open) return;
    const key = event.key.toLowerCase();
    if (key==='shift') updateShift(true);
    if (key==='escape') {
        event.preventDefault();
        exitToSelect();
        return;
    }
    if ((event.ctrlKey || event.metaKey) && key === 's') {
        event.preventDefault();
        saveProject();
        return;
    }
    if (event.target.closest?.('input, select, textarea')) return;
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !drag) {
        if (key==='c' && selectedIds.size) {
            event.preventDefault();
            copySelected();
            return;
        }
        if (key==='v' && clipboard.length) {
            event.preventDefault();
            pasteSelection();
            return;
        }
    }
    if ((event.ctrlKey || event.metaKey) && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) reflectHistory(future, past);
        else reflectHistory(past, future);
        return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if ((key==='s'||key==='d')&&rotateFixture(key==='s'?15:-15)) {
        event.preventDefault();
        return;
    }
    if (event.code === 'Space' && !event.target.closest?.('button, a')) {
        event.preventDefault();
        isSpaceDown = true;
    } else if (key === 'delete') removeSelected();
    else if (key === 'f') projectMenu.showModal();
    else if (key === '0') fit();
    else if (shortcuts[key]) setTool(shortcuts[key]);
});
function updateShift(pressed) {
    if (!cursor || cursor.shift===pressed) return;
    cursor.shift = pressed;
    if (drag?.pending) drag.pending.shift=pressed;
    if (moving && drag?.shape?.kind==='room' && ['a','b'].includes(drag.handle)) {
        updateMoving(cursor.raw,drag.raw,pressed);
    }
    queueDraw();
}
window.addEventListener('keyup', event => {
    if (event.code==='Space') { isSpaceDown=false; queueDraw(); }
    if (event.key==='Shift') updateShift(false);
});
window.addEventListener('blur', () => { isSpaceDown=false; updateShift(false); });

new ResizeObserver(([entry]) => {
    const previous = drawingWidth && worldAt({x:drawingWidth / 2,y:drawingHeight / 2});
    drawingWidth = entry.contentRect.width;
    drawingHeight = entry.contentRect.height;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(drawingWidth * pixelRatio);
    canvas.height = Math.round(drawingHeight * pixelRatio);
    if (previous&&!viewFitted) {
        camera.x = drawingWidth / 2 - previous.x * camera.scale;
        camera.y = drawingHeight / 2 - previous.y * camera.scale;
    } else fit();
    queueDraw();
}).observe(byId('drawing'));
setTheme(restoreTheme());
setGrid('coarse');
try { setWallFill(localStorage.getItem(wallFillKey)!=='outline',false); } catch { setWallFill(true,false); }
setTool('select');
refreshPlan();
