// Compact vector underlay for CAD entities that do not fit in the editable draft.
export function makeCadReference(drawing,origin,scale,used,removed) {
    const coord=(value,start)=>Number(((value-start)*scale).toFixed(4));
    const at=p=>[coord(p.x,origin.x),coord(p.y,origin.y)];
    const groups=new Map();
    for (const path of drawing.paths) {
        const detail=!used.has(path)&&!removed.has(path);
        const ink=path.ink||'#20262a';
        const key=ink+detail;
        if (!groups.has(key)) groups.set(key,{ink,detail,commands:[]});
        groups.get(key).commands.push('M'+path.points.map(p=>at(p).join(' ')).join('L')+(path.closed?'Z':''));
    }
    const paths=[...groups.values()].map(({ink,detail,commands})=>({ink,detail,d:commands.join('')}));
    const notes=drawing.notes.map(note=>({at:at(note.at),text:note.text,height:note.height*scale,angle:note.angle,ink:note.ink}));
    return new Blob([JSON.stringify({paths,notes})],{type:'application/vnd.goom.cad-reference+json'});
}

export async function readCadReference(blob) {
    const {paths,notes}=await blob.text().then(JSON.parse);
    if (!Array.isArray(paths)||!Array.isArray(notes)) throw Error('Neplatná CAD předloha.');
    return {paths:paths.map(({ink,detail,d})=>({ink,detail,d,path:new Path2D(d)})),notes};
}

export function paintCadReference(ctx,reference,bg,theme,pixelScale,detail=false) {
    ctx.save();
    ctx.translate(bg.a.x,bg.a.y);
    const factor=bg.modelScale??1;
    ctx.scale(factor,factor);
    const neutral=theme==='dark'?'#9bacb8':theme==='blueprint'?'#c5dcf1':theme==='mono'?'#222':'#20262a';
    const tint=ink=>!ink||['#000000','#808080','#20262a','#ffffff'].includes(ink)||theme==='mono'?neutral:ink;
    ctx.lineWidth=.85/(pixelScale*factor);
    ctx.lineJoin='round';
    for (const {ink,path,d,detail:visible} of reference.paths) {
        if (detail&&!visible) continue;
        ctx.strokeStyle=tint(ink);
        if (ctx.strokePath) ctx.strokePath(d);
        else ctx.stroke(path);
    }
    if (!detail) for (const {at,text,height,angle,ink} of reference.notes) {
        if (!Array.isArray(at)||at.length!==2||![...at,height,angle].every(Number.isFinite)||height*pixelScale*factor<2) continue;
        ctx.save();
        ctx.translate(...at);
        ctx.rotate(angle*Math.PI/180);
        ctx.font=`${height}px sans-serif`;
        ctx.textAlign='center';
        ctx.textBaseline='middle';
        ctx.fillStyle=tint(ink);
        ctx.fillText(text,0,0);
        ctx.restore();
    }
    ctx.restore();
}
