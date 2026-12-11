import {validatePlan} from './geometry.js?v=26';
import {drawingBounds,drawPlan} from './render.js?v=26';
import {readSvg} from './svg-import.js?v=12';

export async function readCg(file,Context) {
    if (file.size>64*1024*1024) throw Error('CG je příliš velký (max. 64 MB).');
    const plan=JSON.parse(await file.text());
    if (!validatePlan(plan)) throw Error('Neplatný výkres CG.');
    const shapes=plan.monochrome?plan.shapes:plan.shapes.filter(shape=>!['pdf-color','pdf-detail'].includes(shape.layer));
    const bounds=drawingBounds(shapes);
    if (!bounds) throw Error('CG neobsahuje výkres.');
    const factor=6000/Math.max(bounds.right-bounds.left,bounds.bottom-bounds.top);
    const width=Math.ceil((bounds.right-bounds.left)*factor),height=Math.ceil((bounds.bottom-bounds.top)*factor);
    const target=new Context(width,height);
    target.scale(factor,factor);
    target.translate(-bounds.left,-bounds.top);
    drawPlan(target,shapes,{theme:'mono',lineWidth:1.5/factor,minimumLine:.55/factor,outlineOnly:true});
    const svg=target.toSVG();
    const {drawing}=readSvg(svg);
    const paths=drawing.paths.map(({points,closed})=>points.map((at,i)=>`${i?'L':'M'}${at.x} ${at.y}`).join('')+(closed?'Z':''));
    return {svg,vectorPlan:{width,height,paths,lineWidth:1.5,unsupported:[]}};
}
