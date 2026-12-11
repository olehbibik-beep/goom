import {editableShapes, sourceBounds} from './import-geometry.js?v=23';
import {runImportWorker} from './import-worker-client.js?v=12';
import {readCad} from './cad-import.js?v=14';
import {makeCadReference} from './cad-reference.js?v=15';
import {recognizeCadOpenings} from './cad-openings.js?v=24';
import {recognizeCadWalls} from './cad-walls.js?v=21';
import {readPdf} from './pdf-import.js?v=23';
import {readSvg} from './svg-import.js?v=12';
import {isColorInk} from './import-ink.js?v=19';
import {bridgePdfGaps} from './pdf-continuity.js?v=19';
import {recognizePdfStructure,suggestPdfDoorGaps} from './pdf-structure.js?v=20';
import {recoverPdfRooms} from './pdf-rooms.js?v=23';
import {scaleDrawingShapes} from './drawing-scale.js?v=23';
import {distance,dot,frame,MAX_COORDINATE,point,projectOntoEdge} from './geometry.js?v=23';
import {pdfWallRuns} from './pdf-wall-runs.js?v=23';

export const drawingTypes='.pdf,.dwg,.dxf,.svg,.png,.jpg,.jpeg,.webp,.bmp,.gif';

async function photoCanvas(file) {
    const image=await createImageBitmap(file);
    try {
        const canvas=document.createElement('canvas');
        const factor=Math.min(1,4200/Math.max(image.width,image.height),Math.sqrt(12000000/(image.width*image.height)));
        canvas.width=Math.max(1,Math.round(image.width*factor));
        canvas.height=Math.max(1,Math.round(image.height*factor));
        const ctx=canvas.getContext('2d');
        ctx.imageSmoothingQuality='high';
        ctx.fillStyle='#fff';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(image,0,0,canvas.width,canvas.height);
        return canvas;
    } finally { image.close(); }
}

async function traceCanvas(source,separateColor,coverage) {
    const {width,height}=source;
    const {data:pixels}=source.getContext('2d').getImageData(0,0,width,height);
    const buffers=[pixels.buffer];
    if (coverage) buffers.push(coverage.buffer);
    const drawing=await runImportWorker(new URL('./raster-trace-worker.js?v=23',import.meta.url),
        {width,height,pixels,separateColor,coverage},buffers,'Rozpoznání čar',75000);
    return {drawing,width};
}

function previewData(source) {
    const scale=Math.min(1,1800/Math.max(source.width,source.height));
    if (scale===1) return source.toDataURL('image/jpeg',.92);
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(source.width*scale));
    canvas.height=Math.max(1,Math.round(source.height*scale));
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(source,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',.92);
}

function openingShapes(openings,origin,scale,weight,pdf=false) {
    const local=at=>({x:(at.x-origin.x)*scale,y:(at.y-origin.y)*scale});
    return openings.map(({a,b,thickness,...opening})=>({...opening,id:crypto.randomUUID(),a:local(a),b:local(b),
        weight,...(thickness!=null?{thickness:thickness*scale}:{}),...(pdf?{cutTolerance:.45}:{})}));
}

const isMark=path=>path.colorLayer||isColorInk(path.ink);

function standardizeWindows(openings,scale,capacity) {
    const windows=openings.filter(shape=>shape.kind==='windowSpan').sort((a,b)=>distance(a.a,a.b)-distance(b.a,b.b));
    if (windows.length<2||capacity<windows.length*2) return [];
    let uniform=0;
    const infill=[];
    for (const window of windows) {
        const {direction,length}=frame(window.a,window.b);
        if (length>uniform*1.4) uniform=length;
        const trim=(length-uniform)/2;
        if (trim<.015/scale) continue;
        const start=point(window.a,direction,trim), end=point(window.b,direction,-trim);
        const thickness=window.thickness;
        infill.push({a:window.a,b:start,thickness},{a:end,b:window.b,thickness});
        window.a=start;
        window.b=end;
    }
    return infill;
}

function buildingElements(drawing,{width,height,scale,origin,limit,weight,traced,splitColors}) {
    const paths=splitColors?drawing.paths.filter(path=>!isMark(path)&&!path.dash):drawing.paths;
    const columns=splitColors?recognizePdfStructure(paths,[],[],scale,180).columns:[];
    const {openings,removed}=recognizeCadOpenings({...drawing,paths},{width,height,scale,limit:Math.min(500,limit),traced,suggest:splitColors,columns});
    if (splitColors&&drawing.overview) {
        const preview=drawing.overview;
        const measure=recognizeCadOpenings({...preview,paths:preview.paths.filter(path=>!isMark(path)&&!path.dash)},
            {width,height,scale,limit:Math.min(500,limit),traced:true,suggest:true,columns});
        for (const opening of measure.openings) {
            const axis=frame(opening.a,opening.b);
            const center=point(opening.a,axis.direction,axis.length/2);
            const duplicated=openings.some(other=>{
                if (other.kind!==opening.kind) return false;
                const span=frame(other.a,other.b);
                const parallel=Math.abs(dot(axis.direction,span.direction))>.91;
                if (parallel) return projectOntoEdge(center,other).distance<.53/scale&&
                    projectOntoEdge(point(other.a,span.direction,span.length/2),opening).distance<.53/scale;
                return opening.kind==='doorSpan'&&distance(other.a,opening.a)<.46/scale&&Math.abs(span.length/axis.length-1)<.25;
            });
            if (!duplicated&&openings.length<Math.min(500,limit)) openings.push(opening);
        }
    }
    const outlines=paths.filter(path=>!removed.has(path));
    const bridges=splitColors?bridgePdfGaps(outlines,drawing.paths.filter(isMark),openings,scale):[];
    const {walls,removed:wallPaths}=recognizeCadWalls(outlines,{width,height,scale,limit:Math.min(550,limit-openings.length),join:!splitColors});
    const straight=[...(drawing.straight??[]),...(drawing.overview?.straight??[])];
    const tinted=[...(drawing.tinted??[]),...(drawing.overview?.tinted??[])];
    const rebuilt=splitColors?pdfWallRuns(straight,tinted,walls,openings,scale,Math.min(220,limit-walls.length-openings.length)):{walls:[],runs:[]};
    walls.push(...rebuilt.walls);
    const extra=splitColors?recognizePdfStructure(outlines.filter(path=>!wallPaths.has(path)),bridges,walls,scale,
        Math.min(550,limit-walls.length-openings.length)):{columns:[],thinWalls:[],removed:new Set()};
    walls.push(...extra.thinWalls);
    if (splitColors) walls.push(...standardizeWindows(openings,scale,limit-walls.length-openings.length-extra.columns.length));
    if (splitColors) openings.push(...suggestPdfDoorGaps(walls,outlines,openings,scale,
        Math.min(80,limit-walls.length-openings.length-extra.columns.length)).map(({suggested,...opening})=>opening));
    const structure=splitColors?recoverPdfRooms([...outlines.filter(path=>!wallPaths.has(path)&&!extra.removed.has(path)),
        ...rebuilt.runs,...straight],
        walls,extra.columns,openings,bridges,scale,Math.min(450,limit-walls.length-openings.length-extra.columns.length)):
        {walls,removed:[],bridges,junctions:0};
    const converted=openingShapes(openings,origin,scale,weight*1.25,splitColors);
    for (const path of wallPaths) removed.add(path);
    for (const path of extra.removed) removed.add(path);
    for (const path of structure.removed) removed.add(path);
    converted.push(...openingShapes(structure.walls.map(wall=>({...wall,kind:'wall'})),origin,scale,weight));
    converted.push(...extra.columns.map(column=>({id:crypto.randomUUID(),kind:'fixture',symbol:'squareColumn',
        a:{x:(column.a.x-origin.x)*scale,y:(column.a.y-origin.y)*scale},rotation:column.rotation,size:1,
        columnWidth:column.columnWidth*scale})));
    return {converted,removed,bridges:structure.bridges,walls:structure.walls.length,openings:openings.length,
        columns:extra.columns.length,junctions:structure.junctions};
}

function importCadDrawing(file,{drawing,scale},limit) {
    const origin=sourceBounds(drawing);
    const width=(origin.right-origin.x)*scale, height=(origin.bottom-origin.y)*scale;
    const boundsOK=width>=1&&height>=1&&width<=MAX_COORDINATE&&height<=MAX_COORDINATE&&width/height<=100;
    const dense=drawing.paths.length>Math.min(4500,limit);
    const weight=Math.max(.08,Math.min(5,Math.max(width,height)/5500));
    const {converted,removed,walls,openings}=boundsOK?buildingElements(drawing,{scale,width,height,origin,limit,weight})
        :{converted:[],removed:new Set(),walls:0,openings:0};
    const used=new Set();
    const candidates={...drawing,paths:drawing.paths.filter(path=>!removed.has(path))};
    const shapes=editableShapes(candidates,{scale,origin,limit:limit-converted.length,ranked:dense,used,
        defaultWeight:boundsOK?weight:null,minimumLength:.055});
    shapes.push(...converted);
    const warnings=[...drawing.warnings];
    if (!boundsOK) return {shapes,warnings};
    const reference=makeCadReference(drawing,origin,scale,used,removed);
    const background={data:'',name:file.name,a:{x:0,y:0},width,ratio:width/height,opacity:.65,mode:'edit',hidden:true};
    const sheetScaleUncertain=Math.max(width,height)<2000&&drawing.paths.length>=100;
    return {shapes,warnings,background,reference,walls,openings,sheetScaleUncertain};
}

export async function importDrawing(file,limit,choosePage) {
    const extension=/\.[^.]+$/.exec(file.name.toLowerCase())?.[0];
    if (!drawingTypes.split(',').includes(extension)) throw Error('Vyberte PDF, DWG, DXF, SVG nebo obrázek.');
    const megabytes=extension==='.dwg'||extension==='.dxf'?64:24;
    if (file.size>megabytes*1024*1024) throw Error(`Soubor je příliš velký (max. ${megabytes} MB).`);
    let result, canvas, scanCanvas, coverage, overview, overviewCoverage, width, page, traced=false;
    if (extension==='.svg') result=readSvg(await file.text());
    else if (extension==='.dwg'||extension==='.dxf') return importCadDrawing(file,await readCad(file,extension==='.dwg'),limit);
    else if (extension==='.pdf') {
        const pdf=await readPdf(file,choosePage);
        if (!pdf) return null;
        ({canvas,scanCanvas,coverage,overview,overviewCoverage,width,page}=pdf);
        width=Math.max(1,width);
        result={drawing:pdf.drawing,scale:25.4/72*width/pdf.width,origin:pdf.origin};
    } else {
        scanCanvas=canvas=await photoCanvas(file);
        width=10000;
    }
    if (scanCanvas) {
        try {
            const trace=await traceCanvas(scanCanvas,Boolean(page),coverage);
            const scale=width/trace.width;
            if (result) {
                const factor=scale/result.scale;
                result.drawing.straight=trace.drawing.straight?.map(path=>({...path,
                    points:path.points.map(p=>({x:p.x*factor,y:p.y*factor}))}));
                result.drawing.tinted=trace.drawing.tinted?.map(path=>({...path,
                    points:path.points.map(p=>({x:p.x*factor,y:p.y*factor}))}));
                for (const path of trace.drawing.paths) {
                    result.drawing.paths.push({...path,points:path.points.map(p=>({x:p.x*factor,y:p.y*factor})),raster:true});
                }
                for (const warning of trace.drawing.warnings) result.drawing.warnings.add(warning);
            } else {
                result={drawing:trace.drawing,scale,origin:{x:0,y:0}};
            }
            traced=trace.drawing.paths.length>0;
        } catch {
            if (result) result.drawing.warnings.add('rozpoznání rastru nedokončeno');
            else result={drawing:{paths:[],notes:[],warnings:new Set(['rozpoznání rastru nedokončeno'])},scale:1};
        }
    }
    if (overview) try {
        const trace=await traceCanvas(overview,true,overviewCoverage);
        const factor=width/trace.width/result.scale;
        const mapped=paths=>paths?.map(path=>({...path,raster:true,
            points:path.points.map(p=>({x:p.x*factor,y:p.y*factor}))}));
        result.drawing.overview={paths:mapped(trace.drawing.paths),straight:mapped(trace.drawing.straight),tinted:mapped(trace.drawing.tinted)};
    } catch { result.drawing.warnings.add('druhý průchod rozpoznání nebyl dokončen'); }
    const {drawing,scale,origin}=result;
    const weight=Math.min(5,width/5500);
    const {converted,removed,bridges,walls,openings,columns,junctions}=canvas&&drawing.paths.length
        ? buildingElements(drawing,{scale,origin,width,height:width*canvas.height/canvas.width,limit,weight,traced,splitColors:Boolean(page)})
        : {converted:[],removed:new Set(),bridges:[],walls:0,openings:0};
    let paths=drawing.paths.filter(path=>!removed.has(path));
    const options={scale,origin,minimumLength:canvas?.055:1,defaultWeight:traced?weight:null,
        layerFor:page?path=>isMark(path)?'pdf-color':'pdf-detail':null};
    let budget=limit-converted.length;
    const repairs=editableShapes({...drawing,paths:bridges,notes:[]},{...options,limit:Math.min(350,budget)});
    budget-=repairs.length;
    let marks=[];
    if (page&&paths.length+drawing.notes.length>budget) {
        const chromatic=paths.filter(isMark);
        paths=paths.filter(path=>!isMark(path));
        const allowance=Math.max(budget-paths.length-drawing.notes.length,Math.floor(budget*.2));
        marks=editableShapes({...drawing,paths:chromatic,notes:[]},{...options,limit:allowance,ranked:true});
        budget-=marks.length;
    }
    const shapes=editableShapes({...drawing,paths},{...options,limit:budget,ranked:paths.length>budget});
    shapes.push(...repairs,...converted,...marks);
    const mode=shapes.length?'edit':'original';
    const background=canvas?{data:previewData(canvas),ratio:canvas.width/canvas.height,
        name:file.name,a:{x:0,y:0},width,opacity:.65,mode,hidden:mode==='edit'}:null;
    const doorWidths=converted.filter(shape=>shape.kind==='doorSpan').map(shape=>distance(shape.a,shape.b)).sort((a,b)=>a-b);
    const typical=doorWidths[Math.floor(doorWidths.length/2)];
    const modelScale=doorWidths.length>=5&&typical>=.65&&typical<4?Math.round(850/typical/25)*25:100;
    const factor=page?Math.min(modelScale,MAX_COORDINATE/Math.max(width,width/background.ratio)):1;
    if (page) Object.assign(background,{width:width*factor,modelScale:factor,estimatedScale:true});
    const scaled=page?scaleDrawingShapes(shapes,factor,background.a):shapes;
    if (page) for (const shape of scaled) {
        if (shape.thickness>1200) shape.thickness=1200;
        if (shape.weight>1200) shape.weight=1200;
    }
    return {shapes:scaled,background,page,traced,walls,openings,columns,junctions,suggested:converted.filter(shape=>shape.suggested).length,
        repaired:repairs.length,warnings:[...drawing.warnings]};
}
