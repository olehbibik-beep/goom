import {addNote, addPath, curvePoints, mapPoint, MAX_IMPORTED_VERTICES, newDrawing} from './import-geometry.js?v=20';
import {isChromatic,isColorInk} from './import-ink.js?v=19';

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
            if (!points.length&&at) { start=at; points.push(at); }
            at=next();points.push(at);
        } else if (command===2||command===3) {
            if (!points.length&&at) { start=at; points.push(at); }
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

// Keep prominent geometry from the entire page, regardless of the PDF paint order.
function collectPaths(drawing) {
    const heap=[];
    let vertices=0, order=0;
    return {
        add(points,closed,weight,ink,dash) {
            let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
            for (const {x,y} of points) {
                left=Math.min(left,x); top=Math.min(top,y);
                right=Math.max(right,x); bottom=Math.max(bottom,y);
            }
            const span=Math.hypot(right-left,bottom-top);
            if (!Number.isFinite(span)||span<.16) return;
            const score=span*(1+Math.min(weight??0,2)*.35);
            if (points.length>MAX_IMPORTED_VERTICES) return;
            if (vertices+points.length>MAX_IMPORTED_VERTICES&&score<=heap[0]?.score) {
                drawing.warnings.add('drobné čáry v předloze');
                return;
            }
            let index=heap.length;
            const item={points,closed,weight,ink,dash,score,order:order++};
            heap.push(item);
            vertices+=points.length;
            while (index>0) {
                const parent=(index-1)>>1;
                if (heap[parent].score<=item.score) break;
                heap[index]=heap[parent];
                index=parent;
            }
            heap[index]=item;
            while (vertices>MAX_IMPORTED_VERTICES) {
                drawing.warnings.add('drobné čáry v předloze');
                vertices-=heap[0].points.length;
                const last=heap.pop();
                if (!heap.length) break;
                let at=0;
                while (at*2+1<heap.length) {
                    let child=at*2+1;
                    if (heap[child+1]?.score<heap[child].score) child++;
                    if (heap[child].score>=last.score) break;
                    heap[at]=heap[child];
                    at=child;
                }
                heap[at]=last;
            }
        },
        finish() {
            for (const {points,closed,weight,ink,dash} of heap.sort((a,b)=>a.order-b.order)) {
                const before=drawing.paths.length;
                addPath(drawing,points,closed,weight,ink);
                if (dash&&drawing.paths.length>before) drawing.paths.at(-1).dash=dash;
            }
        }
    };
}

function pageDrawing(view,operators,text,OPS) {
    const drawing=newDrawing(), matrix=new DOMMatrix(view.transform);
    const paths=collectPaths(drawing);
    const stack=[];
    let current=matrix;
    let lineWidth=1;
    let strokeInk, fillInk, dashPattern, rasterArea=0, largestImage=0;
    const imageOps=new Set([OPS.paintImageXObject,OPS.paintInlineImageXObject,OPS.paintJpegXObject,
        OPS.paintImageXObjectRepeat,OPS.paintInlineImageXObjectGroup].filter(Number.isInteger));
    for (const [i,op] of operators.fnArray.entries()) {
        const args=operators.argsArray[i];
        if (op===OPS.save || op===OPS.paintFormXObjectBegin || op===OPS.beginGroup) {
            stack.push({current,lineWidth,strokeInk,fillInk,dashPattern});
            const local=op===OPS.paintFormXObjectBegin?args?.[0]:op===OPS.beginGroup?args?.[0]?.matrix:null;
            if (local?.length===6) current=current.multiply(new DOMMatrix(local));
        } else if (op===OPS.restore || op===OPS.paintFormXObjectEnd || op===OPS.endGroup) {
            ({current,lineWidth,strokeInk,fillInk,dashPattern}=stack.pop()||{current:matrix,lineWidth:1});
        }
        else if (op===OPS.transform) current=current.multiply(new DOMMatrix(args));
        else if (op===OPS.setLineWidth) lineWidth=args[0];
        else if (op===OPS.setDash) {
            const dash=Array.from(args?.[0]||[]);
            dashPattern=dash.length<=16&&dash.some(length=>length>0)&&dash.every(length=>Number.isFinite(length)&&length>=0)?dash:null;
        }
        else if (op===OPS.setStrokeRGBColor) strokeInk=typeof args?.[0]==='string'&&/^#[a-f\d]{6}$/i.test(args[0])?args[0]:undefined;
        else if (op===OPS.setFillRGBColor) fillInk=typeof args?.[0]==='string'&&/^#[a-f\d]{6}$/i.test(args[0])?args[0]:undefined;
        else if (imageOps.has(op)) {
            const area=Math.abs(current.a*current.d-current.b*current.c);
            rasterArea+=area;
            largestImage=Math.max(largestImage,area);
        }
        else if (op===OPS.constructPath) {
            const [paint,path]=args;
            const stroked=[OPS.stroke,OPS.closeStroke,OPS.fillStroke,OPS.eoFillStroke,OPS.closeFillStroke,OPS.closeEOFillStroke].includes(paint);
            const filled=stroked||[OPS.fill,OPS.eoFill].includes(paint);
            if (!filled || !path?.[0]) continue;
            readPath(path[0],current,(points,closed)=>{
                const pageFrame=!stroked&&points.length<=5&&points.some(p=>p.x<=.02*view.width)
                    && points.some(p=>p.x>=.98*view.width)&&points.some(p=>p.y<=.02*view.height)
                    && points.some(p=>p.y>=.98*view.height);
                const factor=Math.sqrt(Math.abs(current.a*current.d-current.b*current.c));
                const weight=stroked?Math.abs(lineWidth)*factor:null;
                if (!pageFrame) paths.add(points,closed||[OPS.closeStroke,OPS.closeFillStroke,OPS.closeEOFillStroke].includes(paint),
                    weight,stroked?strokeInk:fillInk,stroked&&dashPattern?.map(length=>length*factor));
            });
        }
    }
    for (const item of text.items) {
        if (!item.str || !item.transform) continue;
        const local=matrix.multiply(new DOMMatrix(item.transform));
        const height=Math.hypot(local.c,local.d), length=Math.hypot(local.a,local.b)||1;
        const mid=(item.width||0)/2;
        const at={x:local.e+local.a/length*mid+local.c*.3,y:local.f+local.b/length*mid+local.d*.3};
        const before=drawing.notes.length;
        addNote(drawing,item.str,at,height,Math.atan2(local.b,local.a)*180/Math.PI);
        if (drawing.notes.length>before) drawing.notes.at(-1).paintWidth=item.width;
    }
    paths.finish();
    const area=view.width*view.height;
    return {drawing,hasPlanImage:rasterArea>area*.2||largestImage>area*.015};
}

function pdfCanvas(view) {
    const canvas=globalThis.document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(view.width));
    canvas.height=Math.max(1,Math.round(view.height));
    return canvas;
}

function colorText(canvas,scale,notes) {
    if (!notes.length) return;
    const {width,height}=canvas;
    const {data}=canvas.getContext('2d').getImageData(0,0,width,height);
    for (const note of notes) {
        const w=Math.min(width,note.paintWidth*scale), h=Math.min(height,note.height*scale);
        if (!(w>1&&h>1)) continue;
        const angle=note.angle*Math.PI/180, cos=Math.cos(angle), sin=Math.sin(angle);
        const step=Math.max(1,Math.sqrt(w*h/1500));
        let colored=0, neutral=0, best, strength=0;
        for (let y=-h*.42;y<h*.42;y+=step) for (let x=-w/2;x<w/2;x+=step) {
            const px=Math.round(note.at.x*scale+x*cos-y*sin), py=Math.round(note.at.y*scale+x*sin+y*cos);
            if (px<0||py<0||px>=width||py>=height) continue;
            const offset=(py*width+px)*4;
            const rgb=[data[offset],data[offset+1],data[offset+2]];
            if (data[offset+3]<180||Math.min(...rgb)>218) continue;
            if (!isChromatic(...rgb)) { neutral++; continue; }
            colored++;
            const spread=Math.max(...rgb)-Math.min(...rgb);
            if (spread>strength) { best=rgb; strength=spread; }
        }
        if (colored>=4&&colored>=neutral*2) note.ink='#'+best.map(channel=>channel.toString(16).padStart(2,'0')).join('');
    }
}

function vectorCoverage(preview,drawing) {
    const coverage=pdfCanvas(preview);
    const ctx=coverage.getContext('2d');
    ctx.scale(preview.scale,preview.scale);
    ctx.globalCompositeOperation='lighter';
    ctx.lineJoin=ctx.lineCap='round';
    const pixel=1/preview.scale;
    for (const {points,closed,weight,ink,dash} of drawing.paths) {
        const [first,...rest]=points;
        if (rest.length===1&&Math.hypot(rest[0].x-first.x,rest[0].y-first.y)<6*pixel) continue;
        ctx.strokeStyle=isColorInk(ink)?'#00ff00':'#ff0000';
        ctx.lineWidth=Math.max(.5*pixel,weight||0)+1.4*pixel;
        ctx.setLineDash(dash||[]);
        ctx.beginPath();
        ctx.moveTo(first.x,first.y);
        for (const at of rest) ctx.lineTo(at.x,at.y);
        if (closed) ctx.closePath();
        ctx.stroke();
    }
    const {width,height}=coverage;
    const {data}=ctx.getImageData(0,0,width,height);
    const mask=new Uint8Array(width*height);
    for (let i=0;i<mask.length;i++) {
        mask[i]=(data[i*4]>127?1:0)|(data[i*4+1]>127?2:0);
    }
    return mask;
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
        const pathLimitReached=drawing.warnings.has('drobné čáry v předloze');
        const scanLimit=drawing.paths.length&&!hasPlanImage&&!pathLimitReached?1800:5600;
        const scale=Math.min(scanLimit/Math.max(view.width,view.height),Math.sqrt(20000000/(view.width*view.height)));
        const preview=page.getViewport({scale});
        const canvas=pdfCanvas(preview);
        await page.render({...props,canvasContext:canvas.getContext('2d'),viewport:preview}).promise;
        colorText(canvas,scale,drawing.notes);
        let scanCanvas, coverage;
        if (pathLimitReached) {
            scanCanvas=canvas;
            coverage=vectorCoverage(preview,drawing);
        } else if (hasPlanImage || !drawing.paths.length && !drawing.notes.length) {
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
        let overview, overviewCoverage;
        if (scanCanvas&&scanLimit>4200) {
            const overviewView=page.getViewport({scale:Math.min(4200/Math.max(view.width,view.height),
                Math.sqrt(12000000/(view.width*view.height)))});
            overview=pdfCanvas(overviewView);
            await page.render({...props,canvasContext:overview.getContext('2d'),viewport:overviewView}).promise;
            if (drawing.paths.length) overviewCoverage=vectorCoverage(overviewView,drawing);
        }
        return {canvas,scanCanvas,coverage,overview,overviewCoverage,drawing,width:view.width*25.4/72,origin:{x:0,y:0},page:index};
    } finally { await task.destroy(); }
}
