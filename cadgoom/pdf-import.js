import {addNote, addPath, curvePoints, mapPoint, newDrawing} from './import-geometry.js?v=14';

const pdfBase=new URL('../pzts/vendor/pdfjs/legacy/build/',import.meta.url);
export async function openPdf(file) {
    const pdf=await import(new URL('pdf.min.js',pdfBase));
    pdf.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.min.js',pdfBase).href;
    return {pdf,task:pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false})};
}

// PDF.js 6.2.108 sends its packed PDF drawing commands as float arrays.
function readPath(code,matrix,emit) {
    let points=[], start, at;
    function finish(closed=false) {
        if (points.length>1) emit(points,closed);
        points=[];
    }
    let i=0;
    const next=()=>mapPoint(matrix,code[i++],code[i++]);
    while (i<code.length) {
        const command=code[i++];
        if (command===0) {
            finish();
            start=at=next();points.push(at);
        } else if (command===1) {
            at=next();points.push(at);
        } else if (command===2||command===3) {
            const controls=[next()];
            if (command===2) controls.push(next());
            const end=next();
            if (at) points.push(...curvePoints(at,controls,end));
            at=end;
        } else if (command===4) {
            finish(true);at=start;
        } else break;
    }
    finish();
}

function pageDrawing(view,operators,text,OPS) {
    const drawing=newDrawing(), matrix=new DOMMatrix(view.transform);
    const stack=[];
    let current=matrix;
    let lineWidth=1;
    let rasterArea=0;
    const imageOps=new Set([OPS.paintImageXObject,OPS.paintInlineImageXObject,OPS.paintJpegXObject,
        OPS.paintImageXObjectRepeat,OPS.paintInlineImageXObjectGroup].filter(Number.isInteger));
    for (const [i,op] of operators.fnArray.entries()) {
        const args=operators.argsArray[i];
        if (op===OPS.save || op===OPS.paintFormXObjectBegin || op===OPS.beginGroup) {
            stack.push({current,lineWidth});
            const local=op===OPS.paintFormXObjectBegin?args?.[0]:op===OPS.beginGroup?args?.[0]?.matrix:null;
            if (local?.length===6) current=current.multiply(new DOMMatrix(local));
        } else if (op===OPS.restore || op===OPS.paintFormXObjectEnd || op===OPS.endGroup) {
            ({current,lineWidth}=stack.pop()||{current:matrix,lineWidth:1});
        }
        else if (op===OPS.transform) current=current.multiply(new DOMMatrix(args));
        else if (op===OPS.setLineWidth) lineWidth=args[0];
        else if (imageOps.has(op)) rasterArea+=Math.abs(current.a*current.d-current.b*current.c);
        else if (op===OPS.constructPath) {
            const [paint,path]=args;
            const stroked=[OPS.stroke,OPS.closeStroke,OPS.fillStroke,OPS.eoFillStroke,OPS.closeFillStroke,OPS.closeEOFillStroke].includes(paint);
            const filled=stroked||[OPS.fill,OPS.eoFill].includes(paint);
            if (!filled || !path?.[0]) continue;
            readPath(path[0],current,(points,closed)=>{
                const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
                const pageFrame=!stroked&&points.length<=5 && xs.some(x=>x<=.02*view.width)&&xs.some(x=>x>=.98*view.width)
                    && ys.some(y=>y<=.02*view.height)&&ys.some(y=>y>=.98*view.height);
                const weight=stroked?Math.abs(lineWidth)*Math.sqrt(Math.abs(current.a*current.d-current.b*current.c)):null;
                if (!pageFrame) addPath(drawing,points,closed||[OPS.closeStroke,OPS.closeFillStroke,OPS.closeEOFillStroke].includes(paint),weight);
            });
        }
    }
    for (const item of text.items) {
        if (!item.str || !item.transform) continue;
        const local=matrix.multiply(new DOMMatrix(item.transform));
        const height=Math.hypot(local.c,local.d), length=Math.hypot(local.a,local.b)||1;
        const mid=(item.width||0)/2;
        const at={x:local.e+local.a/length*mid+local.c*.3,y:local.f+local.b/length*mid+local.d*.3};
        addNote(drawing,item.str,at,height,Math.atan2(local.b,local.a)*180/Math.PI);
    }
    return {drawing,hasPlanImage:rasterArea>view.width*view.height*.2};
}

function pdfCanvas(view) {
    const canvas=globalThis.document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(view.width));
    canvas.height=Math.max(1,Math.round(view.height));
    return canvas;
}

export async function readPdf(file,choosePage) {
    const {pdf,task}=await openPdf(file);
    try {
        const document=await task.promise;
        const index=document.numPages>1?await choosePage(document.numPages):1;
        if (!index) return null;
        const page=await document.getPage(index);
        const view=page.getViewport({scale:1});
        const props={annotationMode:pdf.AnnotationMode.DISABLE};
        const [operators,text]=await Promise.all([page.getOperatorList(props),page.getTextContent()]);
        const {drawing,hasPlanImage}=pageDrawing(view,operators,text,pdf.OPS);
        const scanLimit=drawing.paths.length&&!hasPlanImage?1800:4200;
        const scale=Math.min(scanLimit/Math.max(view.width,view.height),Math.sqrt(12000000/(view.width*view.height)));
        const preview=page.getViewport({scale});
        const canvas=pdfCanvas(preview);
        await page.render({...props,canvasContext:canvas.getContext('2d'),viewport:preview}).promise;
        let scanCanvas;
        if (hasPlanImage || !drawing.paths.length && !drawing.notes.length) {
            scanCanvas=canvas;
            if (drawing.paths.length || drawing.notes.length) {
                const {OPS}=pdf;
                const skip=new Set([OPS.showText,OPS.showSpacedText,OPS.nextLineShowText,OPS.nextLineSetSpacingShowText]);
                const paint=new Set([OPS.stroke,OPS.closeStroke,OPS.fill,OPS.eoFill,OPS.fillStroke,OPS.eoFillStroke,
                    OPS.closeFillStroke,OPS.closeEOFillStroke,OPS.shadingFill]);
                const scan=pdfCanvas(preview);
                // Trace the scanned content separately so original vector marks and text do not get traced a second time.
                try {
                    await page.render({...props,canvasContext:scan.getContext('2d'),viewport:preview,
                        operationsFilter:i=>!skip.has(operators.fnArray[i]) &&
                            !(operators.fnArray[i]===OPS.constructPath&&paint.has(operators.argsArray[i]?.[0]))}).promise;
                    scanCanvas=scan;
                } catch {
                    drawing.warnings.add('obrazovou vrstvu nelze oddělit');
                    scanCanvas=null;
                }
            }
        }
        return {canvas,scanCanvas,drawing,width:view.width*25.4/72,origin:{x:0,y:0},page:index};
    } finally { await task.destroy(); }
}
