let planExportBusy = false;
const planPrintURLs = [];
const planImageExportMaxPixels = 48000000;
const planImageExportMaxSide = 12000;
const planPdfFonts = [
    ['LiberationSans-Regular.ttf', 'normal'],
    ['LiberationSans-Bold.ttf', 'bold'],
    ['LiberationSans-Italic.ttf', 'italic'],
    ['LiberationSans-BoldItalic.ttf', 'bolditalic']
];
let planPdfResources;
async function printPlanDirect(){
    if(!isSystemReady||planExportBusy)return;
    const printFloors = floors.filter(floor => floor.image
        || floor.devices.some(device => showDeactivatedDevices || device.type !== 'deactivated')
        || getProjectLegendBounds(floor));
    if (!printFloors.length) {
        showAppAlert(tr('Projekt neobsahuje žádné podlaží k tisku.'), tr('Ошибка печати'));
        return;
    }
    const printedProjectName = projectName;
    planExportBusy=true;const endPrint=window.startGoomBusy?.();
    try{
        await window.goomBusyPaint?.();clearPrintPage();
        const printPage = document.getElementById('printPage');
        printPage.toggleAttribute('data-tablet-print', matchMedia('(any-pointer: coarse)').matches);
        await new Promise(requestAnimationFrame);
        if (!window.hasProAccess?.()) await emptyCanvasLogo.decode().catch(() => {});
        const sheets = document.createDocumentFragment();
        for (const floor of printFloors) {
            const options = planOutputOptions(floor);
            const bounds = getPlanOutputBounds(floor, options.coverage);
            const ratio = Math.min(6000 / Math.max(bounds.width, bounds.height),
                Math.sqrt(PLAN_MAX_PIXELS / (bounds.width * bounds.height)));
            const width = Math.max(1, Math.round(bounds.width * ratio));
            const height = Math.max(1, Math.round(bounds.height * ratio));
            const image = await rasterizePlanOutputSource(floor, width, bounds);
            const target = new SVGPlanContext(width, height);
            drawPlanOutput(target, floor, { bounds, widthMM: bounds.width, heightMM: bounds.height, margin: 0, options }, image);
            const url = URL.createObjectURL(new Blob([target.toSVG()], { type: 'image/svg+xml;charset=utf-8' }));
            planPrintURLs.push(url);
            const preview = await loadPlanImage(url);
            preview.className = 'plan-print-image';
            preview.alt = `${printedProjectName} – ${floor.name}`;
            await preview.decode();

            const sheet = document.createElement('section');
            sheet.className = 'plan-print-sheet';
            const header = document.createElement('header');
            header.className = 'plan-print-header';
            const title = document.createElement('strong');
            title.textContent = printedProjectName;
            const floorName = document.createElement('span');
            floorName.textContent = floor.name;
            header.append(title, floorName);
            sheet.append(header, preview);
            sheets.append(sheet);
        }
        printPage.replaceChildren(sheets);
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        window.print();
    }catch(error){console.error(error);clearPrintPage();showAppAlert(error.message,tr('Ошибка печати'));}
    finally{endPrint?.();planExportBusy=false;}
}
function clearPrintPage(){
    document.getElementById('printPage').replaceChildren();
    for (const url of planPrintURLs) URL.revokeObjectURL(url);
    planPrintURLs.length = 0;
}
window.addEventListener('afterprint',clearPrintPage);
function planOutputOptions(floor) {
    return { paper:'a4', orientation:'auto', dpi:300, theme:getPlanTheme(floor), coverage:isPirCoverageVisible() };
}
function getPlanOutputBounds(floor,coverage) {
    const base=getProjectBounds(floor,showDeactivatedDevices);
    let left=base.minX,top=base.minY,right=left+base.width,bottom=top+base.height;
    const localSize=Number(document.getElementById('deviceSizeSlider').value)||14;
    for(const device of floor.devices){
        if(!showDeactivatedDevices && device.type==='deactivated')continue;
        if(coverage && hasDeviceCoverage(device)){
            for(const point of getPIRCoveragePoints(floor,device)||[]){left=Math.min(left,point.x-10);top=Math.min(top,point.y-10);right=Math.max(right,point.x+10);bottom=Math.max(bottom,point.y+10);}
        }
        if (device.type === 'textNode') {
            const labelScale = 1 + (Number(document.getElementById('deviceSizeSlider').value) / 14 - 1) * .5;
            ctx.save();
            const { width, height } = getPlanTextLayout(ctx, device, labelScale);
            ctx.restore();
            const angle = (device.rotation || 0) * Math.PI / 180;
            const halfWidth = (Math.abs(width * Math.cos(angle)) + Math.abs(height * Math.sin(angle))) / 2 + 10;
            const halfHeight = (Math.abs(width * Math.sin(angle)) + Math.abs(height * Math.cos(angle))) / 2 + 10;
            left = Math.min(left, device.x - halfWidth); right = Math.max(right, device.x + halfWidth);
            top = Math.min(top, device.y - halfHeight); bottom = Math.max(bottom, device.y + halfHeight);
        } else if (!isInfrastructureDevice(device) && device.type !== 'trunkTool') {
            ctx.save();
            const label=getDeviceAnnotationLayout(ctx,device,isOwnPlanEntity(device) ? localSize : device.portableSymbol?.size||14);
            ctx.restore();
            if (!label) continue;
            right=Math.max(right,label.left+Math.max(label.width,label.nameWidth+label.padding)+8);
            top=Math.min(top,label.middle-11*label.labelScale-8);
            bottom=Math.max(bottom,label.middle+(label.name&&label.width?28:11)*label.labelScale+8);
        }
    }
    return {minX:left,minY:top,width:right-left,height:bottom-top};
}
function planOutputLayout(floor,options=planOutputOptions(floor)) {
    const bounds=getPlanOutputBounds(floor,options.coverage);
    const landscape=options.orientation==='landscape'||(options.orientation==='auto'&&bounds.width>=bounds.height);
    const size=options.paper==='a3'?[297,420]:[210,297];
    const widthMM=landscape?size[1]:size[0],heightMM=landscape?size[0]:size[1];
    return {bounds,widthMM,heightMM,landscape,margin:10,options};
}
function drawPlanOutput(target,floor,layout,imageOverride) {
    const {bounds,options,widthMM,heightMM,margin}=layout;
    const width=target.canvas.width,height=target.canvas.height;
    const marginX=width*margin/widthMM,marginY=height*margin/heightMM;
    const factor=Math.min((width-2*marginX)/bounds.width,(height-2*marginY)/bounds.height);
    target.fillStyle=planBackground(options.theme);target.fillRect(0,0,width,height);
    const contentX=(width-bounds.width*factor)/2-bounds.minX*factor;
    const contentY=(height-bounds.height*factor)/2-bounds.minY*factor;
    target.save();
    const previousExport=isExporting;
    try{
        isExporting=true;calculateDynamicNumbersGlobal(floors);
        target.save();target.translate(contentX,contentY);target.scale(factor,factor);
        try { drawPlanSource(target,floor,options.theme,imageOverride); }
        finally { target.restore(); }
        drawFreePlanWatermark(target,width,height,options.theme);
        target.translate(contentX,contentY);target.scale(factor,factor);
        if(options.coverage)drawPIRCoverage(target,floor,true);
        drawFloorData(target,floor,true,options.theme);
    }finally{isExporting=previousExport;target.restore();}
}
function updatePlanOutputPreview(){
    const floor=floors[currentFloorIndex];if(!floor)return;
    const layout=planOutputLayout(floor),preview=document.getElementById('outputPreview');
    preview.width=520;preview.height=Math.round(520*layout.heightMM/layout.widthMM);
    drawPlanOutput(preview.getContext('2d'),floor,layout);
}
function openPlanOutput(){
    if(!floors[currentFloorIndex] || !isSystemReady)return;
    saveModal.style.display='flex';
    document.getElementById('outputStatus').textContent='';
}
async function makePlanOutput(floor,options=planOutputOptions(floor),svg=false){
    const layout=planOutputLayout(floor,options);
    let width=Math.round(layout.widthMM/25.4*options.dpi),height=Math.round(layout.heightMM/25.4*options.dpi);
    if(width*height>PLAN_MAX_PIXELS)throw new Error(tr('Výstup je příliš velký.'));
    const {bounds, widthMM, heightMM, margin}=layout;
    const contentScale=Math.min(width*(1-2*margin/widthMM)/bounds.width, height*(1-2*margin/heightMM)/bounds.height);
    // Keep the normal paper size and add pixels on large sheets up to the memory limit.
    const detailScale=Math.max(1,Math.min(1/contentScale,
        planImageExportMaxSide/Math.max(width,height), Math.sqrt(planImageExportMaxPixels/(width*height))));
    if(options.imageDetail){
        width=Math.floor(width*detailScale);
        height=Math.floor(height*detailScale);
    }
    const image = await rasterizePlanOutputSource(floor, width, bounds, {
        contentScale:contentScale*(options.vectorPdf||options.imageDetail?detailScale:1),
        rasterizeSvg:options.vectorPdf
    });
    if (!window.hasProAccess?.()) await emptyCanvasLogo.decode().catch(() => {});
    if(svg){
        const target=new SVGPlanContext(width,height);drawPlanOutput(target,floor,layout,image);
        return {svg:target.toSVG(),layout};
    }
    const raster=document.createElement('canvas');raster.width=width;raster.height=height;
    drawPlanOutput(raster.getContext('2d'),floor,layout,image);return {raster,layout};
}
function rasterizePlanOutputSource(floor, width, bounds, {contentScale=width/bounds.width,rasterizeSvg=false}={}) {
    if (!floor.image) return;
    const requestedWidth = contentScale * floor.image.width;
    if (floor.pdfSource) return rasterizePlanPdf(floor, requestedWidth);
    // SVG sources remain images in the browser. Rasterize them before handing the generated PDF markup to the converter.
    if (floor.rasterSource || rasterizeSvg && /^data:image\/svg\+xml[;,]/i.test(floor.image.src)) {
        return rasterizePlanImage(floor, requestedWidth);
    }
}

async function getPlanPdfResources(){
    await window.planLibrariesReady;
    if(!window.jspdf?.jsPDF)throw new Error(tr('Knihovna PDF není dostupná.'));
    if(!planPdfResources){
        const library=import(new URL('vendor/svg2pdf/svg2pdf.umd.min.js?v=2.5.0',document.baseURI).href);
        const fonts=Promise.all(planPdfFonts.map(async([file,style])=>{
            const response=await fetch(new URL('vendor/pdfjs/standard_fonts/'+file,document.baseURI));
            if(!response.ok)throw new Error(tr('Knihovna PDF není dostupná.'));
            const uri=await fileDataURL(await response.blob());
            return {file,style,data:uri.slice(uri.indexOf(',')+1)};
        }));
        planPdfResources=Promise.all([library,fonts]).catch(error=>{planPdfResources=null;throw error;});
    }
    const [,fonts]=await planPdfResources;
    return fonts;
}

async function makePlanPdf(output){
    const fonts=await getPlanPdfResources();
    const {widthMM,heightMM,landscape,options}=output.layout;
    const pdf=new window.jspdf.jsPDF({
        orientation:landscape?'landscape':'portrait',unit:'mm',format:options.paper,
        compress:true,putOnlyUsedFonts:true
    });
    const fontFamily='Liberation Sans';
    for(const font of fonts){
        pdf.addFileToVFS(font.file,font.data);
        pdf.addFont(font.file,fontFamily,font.style);
    }
    const svg=new DOMParser().parseFromString(output.svg,'image/svg+xml').documentElement;
    svg.setAttribute('width',widthMM);
    svg.setAttribute('height',heightMM);
    for(const text of svg.querySelectorAll('text')){
        const {fontSize,fontWeight,fontStyle}=text.style;
        text.removeAttribute('style');
        text.setAttribute('font-family',fontFamily);
        text.setAttribute('font-size',fontSize);
        text.setAttribute('font-weight',fontWeight==='bold'||Number(fontWeight)>=600?'bold':'normal');
        if(fontStyle==='italic')text.setAttribute('font-style','italic');
        text.setAttribute('alignment-baseline',text.getAttribute('dominant-baseline'));
    }
    await pdf.svg(svg);
    return pdf;
}
function downloadPlanBlob(blob,extension,floor){
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=(projectName||'projekt')+'-'+floor.name+'.'+extension;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
}
async function exportPlanFile(format){
    if(planExportBusy||!isSystemReady||!floors[currentFloorIndex])return;
    planExportBusy=true;const endOutput=window.startGoomBusy?.();
    const floor=floors[currentFloorIndex],options=planOutputOptions(floor);
    options.imageDetail=format==='png'||format==='jpeg';
    options.vectorPdf=format==='pdf';
    const buttons=[...document.querySelectorAll('#saveModal button:not(:disabled)')];buttons.forEach(b=>b.disabled=true);
    const status=document.getElementById('outputStatus');status.textContent='';saveModal.setAttribute('aria-busy','true');
    try{
        await window.goomBusyPaint?.();
        await new Promise(requestAnimationFrame);
        const result=format==='dxf'?makePlanDXF(floor,options):await makePlanOutput(floor,options,format==='svg'||format==='pdf');
        if(format==='dxf')downloadPlanBlob(new Blob([result.dxf],{type:'application/dxf;charset=utf-8'}),'dxf',floor);
        else if(format==='svg')downloadPlanBlob(new Blob([result.svg],{type:'image/svg+xml;charset=utf-8'}),'svg',floor);
        else if(format==='pdf'){
            const pdf=await makePlanPdf(result);
            pdf.save((projectName||'projekt')+'-'+floor.name+'.pdf');
        }else{
            const mime=format==='jpeg'?'image/jpeg':'image/png';
            const blob=await new Promise(resolve=>result.raster.toBlob(resolve,mime,1));
            if(!blob)throw new Error(tr('Výstup nelze uložit.'));downloadPlanBlob(blob,format==='jpeg'?'jpg':'png',floor);
        }
        status.textContent=tr('Výstup je připraven.');
    }catch(error){console.error(error);status.textContent=tr('Výstup se nezdařil.');showAppAlert(error.message,tr('Exportovat projekt'));}
    finally{endOutput?.();buttons.forEach(b=>b.disabled=false);saveModal.removeAttribute('aria-busy');planExportBusy=false;}
}
document.getElementById('btnOutputClose').addEventListener('click',()=>{if(!planExportBusy)saveModal.style.display='none';});
new MutationObserver(()=>{if(saveModal.style.display==='flex')updatePlanOutputPreview();}).observe(saveModal,{attributes:true,attributeFilter:['style']});
emptyCanvasLogo.addEventListener('load', () => {
    if (isSystemReady && saveModal.style.display === 'flex') updatePlanOutputPreview();
});
document.addEventListener('goom-account-changed', () => {
    requestRedraw();
    if (isSystemReady && saveModal.style.display === 'flex') updatePlanOutputPreview();
});
