import {editableShapes} from './import-geometry.js?v=12';
import {runImportWorker} from './import-worker-client.js?v=12';
import {readCad} from './cad-import.js?v=12';
import {readPdf} from './pdf-import.js?v=12';
import {readSvg} from './svg-import.js?v=12';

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

async function traceCanvas(source) {
    const {width,height}=source;
    const {data:pixels}=source.getContext('2d').getImageData(0,0,width,height);
    const drawing=await runImportWorker(new URL('./raster-trace-worker.js?v=12',import.meta.url),
        {width,height,pixels},[pixels.buffer],'Rozpoznání čar',75000);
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

export async function importDrawing(file,limit,choosePage) {
    const extension=/\.[^.]+$/.exec(file.name.toLowerCase())?.[0];
    if (!drawingTypes.split(',').includes(extension)) throw Error('Vyberte PDF, DWG, DXF, SVG nebo obrázek.');
    const megabytes=extension==='.dwg'||extension==='.dxf'?64:24;
    if (file.size>megabytes*1024*1024) throw Error(`Soubor je příliš velký (max. ${megabytes} MB).`);
    let result, canvas, width, page, traced=false;
    if (extension==='.svg') result=readSvg(await file.text());
    else if (extension==='.dwg'||extension==='.dxf') result=await readCad(file,extension==='.dwg');
    else if (extension==='.pdf') {
        const pdf=await readPdf(file,choosePage);
        if (!pdf) return null;
        ({canvas,width,page}=pdf);
        width=Math.max(1,width);
        result={drawing:pdf.drawing,scale:25.4/72*width/pdf.width,origin:pdf.origin};
    } else {
        canvas=await photoCanvas(file);
        width=10000;
    }
    if (canvas && !result?.drawing.paths.length) {
        try {
            const trace=await traceCanvas(canvas);
            const scale=width/trace.width;
            if (result) for (const note of result.drawing.notes) {
                const factor=result.scale/scale;
                trace.drawing.notes.push({...note,at:{x:note.at.x*factor,y:note.at.y*factor},height:note.height*factor});
            }
            result={drawing:trace.drawing,scale,origin:{x:0,y:0}};
            traced=true;
        } catch {
            if (result) result.drawing.warnings.add('rozpoznání rastru nedokončeno');
            else result={drawing:{paths:[],notes:[],warnings:new Set(['rozpoznání rastru nedokončeno'])},scale:1};
        }
    }
    const shapes=editableShapes(result.drawing,{scale:result.scale,origin:result.origin,limit});
    const background=canvas?{data:previewData(canvas),ratio:canvas.width/canvas.height,
        name:file.name,a:{x:0,y:0},width,opacity:.65,mode:'original',hidden:false}:null;
    return {shapes,background,page,traced,warnings:[...result.drawing.warnings]};
}
