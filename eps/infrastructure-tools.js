// Shared building routes retain editable topology independently of their palette artwork.
let activeTrunkEdit=null;
let trunkSnapPreview = null;
function trunkComponent(floor,cableId){const edges=new Set([cableId]),nodes=new Set();let changed=true;while(changed){changed=false;for(const c of floor.cables.filter(c=>c.kind==='trunk')){if(edges.has(c.id)||nodes.has(c.fromId)||nodes.has(c.toId)){if(!edges.has(c.id)){edges.add(c.id);changed=true;}for(const id of [c.fromId,c.toId])if(!nodes.has(id)){nodes.add(id);changed=true;}}}for(const d of floor.devices)if(d.attachedCableId&&edges.has(d.attachedCableId)&&!nodes.has(d.id)){nodes.add(d.id);changed=true;}}return{edges,nodes};}
function selectTrunkForEditing(floor,cableId,nodeId){const part=cableId?trunkComponent(floor,cableId):{edges:new Set(),nodes:new Set(nodeId?[nodeId]:[])};activeTrunkEdit={floor,cableId,...part};requestRedraw();return part;}
function showTrunkHandle(device){const floor=floors[currentFloorIndex];return isOwnPlanEntity(device)&&(selectedTool==='trunkTool'||activeDeviceIds.has(device.id)||activeTrunkEdit?.floor===floor&&activeTrunkEdit.nodes.has(device.id));}
function nearestTrunkPoint(floor, point, allowed = null, magnet = false) {
    let best = null;
    const nodes = new Map(floor.devices.map(device => [device.id, device]));
    for (const cable of floor.cables) {
        if (cable.kind !== 'trunk' || allowed && !allowed.has(cable.id)) continue;
        const from = nodes.get(cable.fromId), to = nodes.get(cable.toId);
        if (!from || !to) continue;
        const dx = to.x - from.x, dy = to.y - from.y;
        const t = Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy || 1)));
        const x = from.x + dx * t, y = from.y + dy * t;
        const distance = Math.hypot(x - point.x, y - point.y);
        if (magnet && distance > getTrunkRouteStyle(cable).width / 2 + 11 / scale) continue;
        if (!best || distance < best.distance) best = { cable, from, to, t, x, y, distance };
    }
    return best;
}

function alignTrunkPoint(hit, source) {
    if (!source) return null;
    const { from, to } = hit;
    const dx = to.x - from.x, dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    let closest = 12 / scale;
    let aligned = null;
    for (const t of [(source.x - from.x) / dx, (source.y - from.y) / dy]) {
        if (!Number.isFinite(t) || t < 0 || t > 1) continue;
        const distance = Math.abs(t - hit.t) * length;
        if (distance > closest) continue;
        closest = distance;
        aligned = { ...hit, t, x: from.x + dx * t, y: from.y + dy * t };
    }
    return aligned;
}

function getTrunkMagnet(floor, point, source) {
    const hit = nearestTrunkPoint(floor, point, null, true);
    if (!hit) return null;
    const aligned = alignTrunkPoint(hit, source);
    const target = aligned || hit;
    let closest = aligned ? .001 : 8 / scale;
    let node = null;
    for (const device of floor.devices) {
        if (device.type !== 'trunkJunction' || (device !== hit.from && device !== hit.to && device.attachedCableId !== hit.cable.id)) continue;
        const distance = Math.hypot(device.x - target.x, device.y - target.y);
        if (distance > closest) continue;
        node = device;
        closest = distance;
    }
    return node ? { ...target, x: node.x, y: node.y, node } : target;
}

function updateTrunkSnapPreview(floor, hit = null) {
    if (!hit && !trunkSnapPreview) return;
    if (hit && trunkSnapPreview?.floor === floor && trunkSnapPreview.x === hit.x && trunkSnapPreview.y === hit.y) return;
    trunkSnapPreview = hit ? { floor, x: hit.x, y: hit.y } : null;
    requestRedraw();
}

function drawTrunkSnapPreview(context, floor, theme) {
    if (!trunkSnapPreview || trunkSnapPreview.floor !== floor || !floor.showConnections) return;
    const { x, y } = trunkSnapPreview;
    context.save();
    context.beginPath();
    context.arc(x, y, 5 / scale, 0, Math.PI * 2);
    context.fillStyle = theme === 'dark' ? '#191d21' : '#fff';
    context.strokeStyle = theme === 'dark' ? '#9feaff' : '#096991';
    context.lineWidth = 2 / scale;
    context.fill();
    context.stroke();
    context.restore();
}
(() => {
    const palette=document.getElementById('deviceSetTools'),text=document.getElementById('textTools');
    for(const[type,label,icon]of [
        ['floorPassage','Mezipodlažní průchod','<circle cx="12" cy="12" r="9"/><path d="M7 17 17 7M10 7h7v7"/>'],
        ['trunkTool','Hlavní trasa','<path d="M3 12h18" stroke-width="4"/><path d="M7 7v10m10-10v10" stroke-width="1.5"/>']
    ]){const button=document.createElement('button');button.type='button';button.className='device-btn';button.dataset.type=type;button.title=tr(label);button.setAttribute('aria-label',tr(label));button.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.8">${icon}</svg>`;palette.insertBefore(button,text);}
    let trunkStart=null,press=null;
    const host=document.getElementById('canvasContainer');
    const point=e=>{const r=host.getBoundingClientRect();return{x:(e.clientX-r.left-offsetX)/scale,y:(e.clientY-r.top-offsetY)/scale};};
    const findDevice=(floor,p)=>[...floor.devices].reverse().find(d=>Math.hypot(d.x-p.x,d.y-p.y)<(d.type==='trunkJunction'?10/scale:22*(Number(document.getElementById('deviceSizeSlider').value)||14)/14));
    function junction(floor,hit){if(hit.node)return hit.node;const node={id:genId(),type:'trunkJunction',ownerApplication:APP_PRODUCT,x:hit.x,y:hit.y,rotation:0,attachedCableId:hit.cable.id,attachedT:hit.t};floor.devices.push(node);return node;}
    function connect(floor,from,to,kind){if(!from||!to||from.id===to.id||floor.cables.some(c=>(c.fromId===from.id&&c.toId===to.id)||(c.fromId===to.id&&c.toId===from.id)))return false;const cable={id:genId(),ownerApplication:APP_PRODUCT,fromId:from.id,toId:to.id,isCustom:false,...(kind?{kind}:{})};recalcCableHandles(cable,from,to);floor.cables.push(cable);return cable;}
    function enabled(){return isSystemReady&&!isOverviewMode&&!window.isGoomReadOnly?.()&&!document.querySelector('.modal[data-modal-open="true"],.app-dialog-backdrop:not([hidden])');}
    function branchSource(floor) {
        if (selectedTool === 'trunkTool') return floor.devices.find(device => device.id === trunkStart);
        if (!['select', 'cableTool'].includes(selectedTool) || activeDeviceIds.size !== 1) return null;
        return floor.devices.find(device => activeDeviceIds.has(device.id) && device.type !== 'trunkJunction');
    }
    function startSnapshot(floor){return{nodes:floor.devices.filter(isOwnPlanEntity).map(d=>({d,x:d.x,y:d.y,attachedCableId:d.attachedCableId,attachedT:d.attachedT})),cables:floor.cables.filter(isOwnPlanEntity).map(c=>({c,values:Object.fromEntries(['h1x','h1y','h2x','h2y','h3x','h3y'].map(k=>[k,c[k]]))}))};}
    function restore(snapshot){for(const row of snapshot.nodes){Object.assign(row.d,{x:row.x,y:row.y});for(const key of ['attachedCableId','attachedT'])if(row[key]===undefined)delete row.d[key];else row.d[key]=row[key];}for(const row of snapshot.cables)Object.assign(row.c,row.values);}
    host.addEventListener('pointerdown',e=>{
        if(!enabled()||e.button!==0||press)return;
        const floor=floors[currentFloorIndex],p=point(e),hit=findDevice(floor,p);
        const line=floor.showConnections?getTrunkMagnet(floor,p,branchSource(floor)):null;
        updateTrunkSnapPreview(floor);
        if(selectedTool!=='trunkTool'&&!line&&hit?.type!=='trunkJunction'&&activeTrunkEdit){activeTrunkEdit=null;requestRedraw();}
        if(!['select','cableTool','trunkTool'].includes(selectedTool))return;
        if(selectedTool!=='trunkTool'&&hit&&hit.type!=='trunkJunction'&&isOwnPlanEntity(hit))return;
        if(selectedTool!=='trunkTool'&&!line&&!(hit&&isInfrastructureDevice(hit)&&!isOwnPlanEntity(hit))&&hit?.type!=='trunkJunction')return;
        const carrier=hit?.attachedCableId||floor.cables.find(c=>c.kind==='trunk'&&(c.fromId===hit?.id||c.toId===hit?.id))?.id||line?.cable.id;
        const component=carrier?trunkComponent(floor,carrier):{edges:new Set(),nodes:new Set(hit?[hit.id]:[])};
        press={floor,p,hit,line,component,pointer:e.pointerId,clientX:e.clientX,clientY:e.clientY,drawing:selectedTool==='trunkTool',moved:false,changed:false,snapshot:startSnapshot(floor)};
        if(hit?.type==='trunkJunction'&&isOwnPlanEntity(hit))selectTrunkForEditing(floor,carrier,hit.id);else if(line&&!press.drawing)selectTrunkForEditing(floor,line.cable.id);
        e.preventDefault();e.stopImmediatePropagation();host.setPointerCapture(e.pointerId);
    },true);
    host.addEventListener('pointermove',e=>{
        if (!press) {
            const floor = floors[currentFloorIndex];
            const source = floor && branchSource(floor);
            const drawing = selectedTool === 'trunkTool';
            const canSnap = floor?.showConnections && (drawing || source) && enabled();
            const p = canSnap ? point(e) : null;
            const device = p && !drawing ? findDevice(floor, p) : null;
            const overDevice = device && device.type !== 'trunkJunction' && isOwnPlanEntity(device);
            updateTrunkSnapPreview(floor, p && !overDevice ? getTrunkMagnet(floor, p, source) : null);
            return;
        }
        if(press.pointer!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();if(!enabled())return;
        if(Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)<5&&!press.moved)return;press.moved=true;const p=point(e),{floor,hit,line,component,snapshot}=press;
        if(hit?.type==='trunkJunction'&&isOwnPlanEntity(hit)){
            const original=snapshot.nodes.find(row=>row.d===hit);
            if(hit.attachedCableId){
                const carriers=new Set(floor.cables.filter(c=>component.edges.has(c.id)&&c.fromId!==hit.id&&c.toId!==hit.id).map(c=>c.id));
                const nearest=nearestTrunkPoint(floor,p,carriers);
                if(nearest){
                    const branch=floor.cables.find(c=>c.kind!=='trunk'&&(c.fromId===hit.id||c.toId===hit.id));
                    const source=branch&&floor.devices.find(d=>d.id===(branch.fromId===hit.id?branch.toId:branch.fromId));
                    const target=alignTrunkPoint(nearest,source)||nearest;
                    hit.attachedCableId=target.cable.id;hit.attachedT=target.t;hit.x=target.x;hit.y=target.y;
                }
            }
            else{hit.x=Math.round((original.x+p.x-press.p.x)/10)*10;hit.y=Math.round((original.y+p.y-press.p.y)/10)*10;}
        }else if(line&&isOwnPlanEntity(line.cable)&&!press.drawing){const dx=Math.round((p.x-press.p.x)/10)*10,dy=Math.round((p.y-press.p.y)/10)*10;for(const row of snapshot.nodes)if(component.nodes.has(row.d.id)&&!row.d.attachedCableId){row.d.x=row.x+dx;row.d.y=row.y+dy;}}
        else return;
        updateTrunkJunctions(floor);for(const c of floor.cables)if(isOwnPlanEntity(c)&&c.kind!=='trunk'&&!c.isCustom){const a=floor.devices.find(d=>d.id===c.fromId),b=floor.devices.find(d=>d.id===c.toId);if(a&&b)recalcCableHandles(c,a,b);}
        press.changed=snapshot.nodes.some(row=>row.d.x!==row.x||row.d.y!==row.y||row.d.attachedCableId!==row.attachedCableId||row.d.attachedT!==row.attachedT);isDragging=press.changed;requestRedraw();
    },true);
    host.addEventListener('pointerup',e=>{
        if(!press||press.pointer!==e.pointerId)return;const old=press;press=null;e.preventDefault();e.stopImmediatePropagation();isDragging=false;if(host.hasPointerCapture(e.pointerId))host.releasePointerCapture(e.pointerId);
        if(!enabled()){restore(old.snapshot);requestRedraw();return;}if(old.moved){if(old.changed){activeDeviceIds.clear();saveStateToHistory();triggerAutoSave();}requestRedraw();return;}
        const floor=old.floor,p=point(e),beforeNodes=floor.devices.length,beforeCables=floor.cables.length;let node=old.hit;
        if(old.drawing){
            if(old.line&&(!node||node.type==='trunkJunction'))node=junction(floor,old.line);
            if(!node){
                node={id:genId(),type:'trunkJunction',ownerApplication:APP_PRODUCT,x:Math.round(p.x/10)*10,y:Math.round(p.y/10)*10,rotation:0};
                floor.devices.push(node);
            }
            const previous=floor.devices.find(d=>d.id===trunkStart),cable=connect(floor,previous,node,'trunk');
            trunkStart=node.id;activeDeviceIds.clear();
            selectTrunkForEditing(floor,cable?.id||node.attachedCableId||floor.cables.find(c=>c.kind==='trunk'&&(c.fromId===node.id||c.toId===node.id))?.id,node.id);
        }
        else{const previous=branchSource(floor);if(old.line&&(!node||previous&&node.type==='trunkJunction'))node=junction(floor,old.line);if(!node)return;if(previous)connect(floor,previous,node);activeDeviceIds.clear();activeDeviceIds.add(node.id);const carrier=node.attachedCableId||old.line?.cable.id||floor.cables.find(c=>c.kind==='trunk'&&(c.fromId===node.id||c.toId===node.id))?.id;selectTrunkForEditing(floor,carrier,node.id);}
        if(floor.devices.length!==beforeNodes||floor.cables.length!==beforeCables){calculateDynamicNumbersGlobal(floors);saveStateToHistory();triggerAutoSave();}requestRedraw();
    },true);
    host.addEventListener('pointercancel',e=>{if(!press||press.pointer!==e.pointerId)return;restore(press.snapshot);press=null;isDragging=false;requestRedraw();},true);
    host.addEventListener('pointerleave',()=>updateTrunkSnapPreview());
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){trunkStart=null;activeTrunkEdit=null;updateTrunkSnapPreview();if(press){restore(press.snapshot);press=null;isDragging=false;}requestRedraw();}});
    document.addEventListener('click',e=>{const button=e.target.closest('.device-btn[data-type]');if(button){trunkStart=null;activeTrunkEdit=null;updateTrunkSnapPreview();if(button.dataset.type==='trunkTool'&&floors[currentFloorIndex]){floors[currentFloorIndex].showConnections=true;updateConnectionButton();}requestRedraw();}},true);
    const modal=document.createElement('div');modal.className='modal';modal.id='passageSettingsModal';modal.innerHTML='<form class="modal-content" style="max-width:420px"><div class="modal-title">Mezipodlažní průchod</div><label>Cílové podlaží<select id="passageTargetFloor" class="account-input"></select></label><label>Název<input id="passageName" class="account-input" maxlength="120"></label><div class="modal-buttons"><button type="button" class="btn-cad" id="passageCancel">Zavřít</button><button type="submit" class="btn-cad">Uložit</button></div></form>';document.body.append(modal);let editing=null;
    host.addEventListener('dblclick',e=>{if(!enabled())return;const d=findDevice(floors[currentFloorIndex],point(e));if(d?.type!=='floorPassage'||!isOwnPlanEntity(d))return;e.preventDefault();e.stopImmediatePropagation();editing=d;const select=document.getElementById('passageTargetFloor');select.replaceChildren(new Option('—',''),...floors.filter(f=>f!==floors[currentFloorIndex]).map(f=>new Option(f.name,f.name)));select.value=d.targetFloorName||'';document.getElementById('passageName').value=d.manualName||'';modal.style.display='flex';},true);
    document.getElementById('passageCancel').onclick=()=>modal.style.display='none';modal.querySelector('form').onsubmit=e=>{e.preventDefault();if(editing&&isOwnPlanEntity(editing)){editing.targetFloorName=document.getElementById('passageTargetFloor').value;editing.manualName=document.getElementById('passageName').value;saveStateToHistory();triggerAutoSave();requestRedraw();}modal.style.display='none';};
})();
function updateTrunkJunctions(floor){
 const byId=new Map(floor.devices.map(d=>[d.id,d]));for(const node of floor.devices)if(node.attachedCableId&&isOwnPlanEntity(node)){const c=floor.cables.find(c=>c.id===node.attachedCableId),a=byId.get(c?.fromId),b=byId.get(c?.toId);if(a&&b){const t=Math.max(0,Math.min(1,Number(node.attachedT)||0));node.x=a.x+(b.x-a.x)*t;node.y=a.y+(b.y-a.y)*t;}}
}
function normalizeTrunkRouteStyle(style) {
    const color = style?.routeColor || style?.color;
    return {
        color: /^#[a-f0-9]{6}$/i.test(color) ? color : '#38bdf8',
        width: Math.max(2, Math.min(24, Number(style?.routeWidth ?? style?.width) || 8.5))
    };
}
function trunkRouteStyleFromShapes(shapes) {
    const shape = Array.isArray(shapes) ? shapes.find(item => item && (item.routeColor || item.routeWidth)) : null;
    return normalizeTrunkRouteStyle({color:shape?.routeColor, width:shape?.routeWidth});
}
function getTrunkRouteStyle(cable = null) {
    if (cable && !isOwnPlanEntity(cable)) return normalizeTrunkRouteStyle(cable.routeStyle);
    return trunkRouteStyleFromShapes(customDeviceIcons?.trunkTool);
}
function trunkRouteSwatch(style) {
    const {color,width} = style;
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18" fill="none" stroke="${color}" stroke-width="${Math.max(1,width / 2.5)}" stroke-linecap="round"/></svg>`;
}
function drawInfrastructureDevice(context,device,baseSize,options={}){
 const route = device.type === 'trunkTool' ? (options.routeStyle ? normalizeTrunkRouteStyle(options.routeStyle) : getTrunkRouteStyle()) : null;
 const size=(baseSize||16)/14;context.save();context.translate(device.x,device.y);context.strokeStyle=route?.color||'#38bdf8';context.fillStyle=context.strokeStyle;context.lineWidth=2*size;context.beginPath();
 if(device.type==='trunkJunction'){context.arc(0,0,5/Math.max(.01,scale),0,Math.PI*2);context.fillStyle='#fff';context.fill();context.lineWidth=1.8/Math.max(.01,scale);context.stroke();}
 else if(route){context.moveTo(-13*size,0);context.lineTo(13*size,0);context.lineWidth=Math.max(1,route.width/2.5)*size;context.lineCap='round';context.stroke();}
 else{const shapes=!options.defaultIcon&&typeof getCustomDeviceShapes==='function'?getCustomDeviceShapes(device.type):null;context.save();context.rotate((device.rotation||0)*Math.PI/180);
  if(shapes?.length){context.scale(.1*size,.1*size);context.translate(-200,-200);for(const shape of shapes)drawEditorShape(context,shape);}
  else{context.arc(0,0,11*size,0,Math.PI*2);context.stroke();context.beginPath();context.moveTo(-6*size,6*size);context.lineTo(6*size,-6*size);context.moveTo(0,-6*size);context.lineTo(6*size,-6*size);context.lineTo(6*size,0);context.stroke();}context.restore();
  if(!options.skipLabels){if(device.targetFloorName){context.font=10*size+'px sans-serif';context.textAlign='center';context.fillText(device.targetFloorName,0,23*size);}if(device.manualName){context.font=10*size+'px sans-serif';context.textAlign='center';context.fillText(device.manualName,0,(device.targetFloorName?37:23)*size);}}
 }context.restore();
}
