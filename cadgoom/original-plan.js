import {openPdf} from './pdf-import.js?v=20';
import {loadOriginal} from './source-storage.js?v=14';
import {paintCadReference,readCadReference} from './cad-reference.js?v=15';

function overlaps(rect,width,height) {
    const clipped={left:Math.max(0,rect.left),top:Math.max(0,rect.top),right:Math.min(width,rect.right),bottom:Math.min(height,rect.bottom)};
    return clipped.right>clipped.left&&clipped.bottom>clipped.top?clipped:null;
}

function covers(tile,rect,scale) {
    return tile&&tile.scale>=scale*.97 && tile.left<=rect.left && tile.top<=rect.top
        && tile.right>=rect.right && tile.bottom>=rect.bottom;
}

export class OriginalPlan {
    constructor(source,onChange,onBusy) {
        this.source=source;
        this.onChange=onChange;
        this.onBusy=onBusy;
        this.ready=this.load().catch(()=>{}).finally(()=>{if (!this.closed) onChange();});
    }

    async load() {
        const blob=await loadOriginal(this.source.id);
        if (!blob||this.closed) return;
        if (this.source.type==='image') {
            const image=await createImageBitmap(blob);
            if (this.closed) image.close();
            else this.image=image;
        } else if (this.source.type==='cad') {
            const reference=await readCadReference(blob);
            if (!this.closed) this.cad=reference;
        } else {
            const {pdf,task}=await openPdf(blob);
            if (this.closed) { await task.destroy();return; }
            this.pdf=pdf;
            this.documentTask=task;
            const document=await task.promise;
            const page=await document.getPage(this.source.page);
            if (this.closed) return;
            this.page=page;
            this.paper=page.getViewport({scale:1});
        }
    }

    paint(target,bg,screen) {
        if (this.image) {
            target.imageSmoothingQuality='high';
            target.drawImage(this.image,bg.a.x,bg.a.y,bg.width,bg.width/bg.ratio);
            return true;
        }
        if (!this.page) return false;
        const worldPerUnit=bg.width/this.paper.width;
        const worldYPerUnit=bg.width/bg.ratio/this.paper.height;
        const rect=overlaps({left:(screen.left-bg.a.x)/worldPerUnit,top:(screen.top-bg.a.y)/worldYPerUnit,
            right:(screen.right-bg.a.x)/worldPerUnit,bottom:(screen.bottom-bg.a.y)/worldYPerUnit},this.paper.width,this.paper.height);
        if (!rect) { this.cancel();return true; }
        const scale=Math.min(6000/Math.max(rect.right-rect.left,rect.bottom-rect.top),Math.max(worldPerUnit,worldYPerUnit)*screen.scale);
        if (!covers(this.tile,rect,scale)) this.request(rect,scale);
        if (!covers(this.tile,rect,0)) return false;
        const tile=this.tile;
        target.imageSmoothingQuality='high';
        target.drawImage(tile.canvas,bg.a.x+tile.left*worldPerUnit,bg.a.y+tile.top*worldYPerUnit,
            tile.canvas.width/tile.scale*worldPerUnit,tile.canvas.height/tile.scale*worldYPerUnit);
        return true;
    }

    paintCad(target,bg,theme,screen) {
        if (!this.cad) return;
        if (!screen) {
            this.drawCad(target,bg,theme,5500/Math.max(bg.width,bg.width/bg.ratio));
            return;
        }
        const {width,height}=target.canvas, {left,top,scale}=screen;
        const key=[theme,width,height,left,top,scale].join('|');
        let cached=this.cadScreen;
        if (cached?.bg!==bg||cached.key!==key) {
            const canvas=cached?.canvas||document.createElement('canvas');
            if (canvas.width!==width) canvas.width=width;
            if (canvas.height!==height) canvas.height=height;
            const context=canvas.getContext('2d');
            context.resetTransform();
            context.clearRect(0,0,width,height);
            context.setTransform(scale,0,0,scale,-left*scale,-top*scale);
            this.drawCad(context,bg,theme,scale);
            cached=this.cadScreen={bg,key,canvas};
        }
        target.save();
        target.setTransform(1,0,0,1,0,0);
        target.drawImage(cached.canvas,0,0);
        target.restore();
    }

    drawCad(target,bg,theme,pixelScale) {
        const detail=bg.mode==='edit';
        target.save();
        target.globalAlpha=bg.mode==='overlay'?bg.opacity:1;
        if (bg.mode==='original') {
            target.fillStyle='#fff';
            target.fillRect(bg.a.x,bg.a.y,bg.width,bg.width/bg.ratio);
        }
        paintCadReference(target,this.cad,bg,theme,pixelScale,detail);
        target.restore();
    }

    request(rect,scale) {
        if (covers(this.job,rect,scale)||covers(this.failed,rect,scale)) return;
        this.cancel();
        const pad=130/scale;
        const left=Math.max(0,rect.left-pad),right=Math.min(this.paper.width,rect.right+pad);
        const top=Math.max(0,rect.top-pad),bottom=Math.min(this.paper.height,rect.bottom+pad);
        const job={left,top,right,bottom,scale};
        this.job=job;
        job.timer=setTimeout(()=>void this.generate(job),45);
    }

    async generate(job) {
        if (this.job!==job||this.closed) return;
        this.onBusy(true);
        const {left,top,right,bottom,scale}=job;
        try {
            const canvas=document.createElement('canvas');
            canvas.width=Math.ceil((right-left)*scale);
            canvas.height=Math.ceil((bottom-top)*scale);
            job.task=this.page.render({canvasContext:canvas.getContext('2d'),viewport:this.page.getViewport({scale}),
                transform:[1,0,0,1,-left*scale,-top*scale],annotationMode:this.pdf.AnnotationMode.DISABLE});
            await job.task.promise;
            if (this.job===job) {
                this.failed=null;
                this.tile={left,top,right,bottom,scale,canvas};
                this.onChange();
            }
        } catch {
            if (this.job===job) this.failed=job;
        }
        finally {
            if (this.job===job) { this.job=null;this.onBusy(false); }
        }
    }

    cancel() {
        if (!this.job) return;
        clearTimeout(this.job.timer);
        this.job.task?.cancel();
        this.job=null;
        this.onBusy(false);
    }

    async output() {
        await this.ready;
        const canvas=document.createElement('canvas');
        if (this.page) {
            const scale=Math.min(5000/Math.max(this.paper.width,this.paper.height),
                Math.sqrt(17000000/(this.paper.width*this.paper.height)));
            const viewport=this.page.getViewport({scale});
            canvas.width=Math.ceil(viewport.width);
            canvas.height=Math.ceil(viewport.height);
            await this.page.render({canvasContext:canvas.getContext('2d'),viewport,annotationMode:this.pdf.AnnotationMode.DISABLE}).promise;
            return canvas;
        }
        if (this.image) {
            const scale=Math.min(1,Math.sqrt(24000000/(this.image.width*this.image.height)));
            canvas.width=Math.max(1,Math.round(this.image.width*scale));
            canvas.height=Math.max(1,Math.round(this.image.height*scale));
            const ctx=canvas.getContext('2d');
            ctx.imageSmoothingQuality='high';
            ctx.drawImage(this.image,0,0,canvas.width,canvas.height);
            return canvas;
        }
        return null;
    }

    close() {
        this.closed=true;
        this.cancel();
        this.cadScreen=null;
        this.image?.close();
        this.documentTask?.destroy().catch(()=>{});
    }
}
