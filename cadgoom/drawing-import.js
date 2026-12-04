import {editableShapes} from './import-geometry.js?v=11';
import {runImportWorker} from './import-worker-client.js?v=11';
import {readCad} from './cad-import.js?v=11';
import {readPdf} from './pdf-import.js?v=11';
import {readSvg} from './svg-import.js?v=11';

export const drawingTypes='.pdf,.dwg,.dxf,.svg,.png,.jpg,.jpeg,.webp,.bmp,.gif';

async function photoCanvas(file) {
    const image=await createImageBitmap(file);
    try {
        const canvas=document.createElement('canvas'), factor=Math.min(1,2000/Math.max(image.width,image.height));
        canvas.width=Math.max(1,Math.round(image.width*factor));
        canvas.height=Math.max(1,Math.round(image.height*factor));
        const ctx=canvas.getContext('2d');
        ctx.fillStyle='#fff';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(image,0,0,canvas.width,canvas.height);
        return canvas;
    } finally { image.close(); }
}

async function traceCanvas(source) {
    const factor=Math.min(1,1400/Math.max(source.width,source.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(source.width*factor));
    canvas.height=Math.max(1,Math.round(source.height*factor));
    const ctx=canvas.getContext('2d');
    ctx.drawImage(source,0,0,canvas.width,canvas.height);
    const {width,height}=canvas;
    const {data:pixels}=ctx.getImageData(0,0,width,height);
    const drawing=await runImportWorker(new URL('./raster-trace-worker.js?v=11',import.meta.url),
        {width,height,pixels},[pixels.buffer],'Rozpoznání čar',45000);
    return {drawing,width};
}

export async function importDrawing(file,limit,choosePage) {
    const extension=/\.[^.]+$/.exec(file.name.toLowerCase())?.[0];
    if (!drawingTypes.split(',').includes(extension)) throw Error('Vyberte PDF, DWG, DXF, SVG nebo obrázek.');
    const megabytes=extension==='.dwg'||extension==='.dxf'?64:24;
    if (file.size>megabytes*1024*1024) throw Error(`Soubor je příliš velký (max. ${megabytes} MB).`);
    let result, canvas, width, traced=false;
    if (extension==='.svg') result=readSvg(await file.text());
    else if (extension==='.dwg'||extension==='.dxf') result=await readCad(file,extension==='.dwg');
    else if (extension==='.pdf') {
        const pdf=await readPdf(file,choosePage);
        if (!pdf) return null;
        ({canvas,width}=pdf);
        width=Math.max(100,width);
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
    const background=canvas?{data:canvas.toDataURL('image/jpeg',.9),ratio:canvas.width/canvas.height,
        name:file.name,a:{x:0,y:0},width,opacity:.65,hidden:shapes.length>0}:null;
    return {shapes,background,traced,warnings:[...result.drawing.warnings]};
}
