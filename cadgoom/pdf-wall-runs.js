import {distance,dot,frame,projectOntoEdge} from './geometry.js?v=23';

function continuousRuns(paths,scale) {
    const unit=1/scale, result=[];
    for (const axis of ['x','y']) {
        const along=axis==='x'?'y':'x';
        const runs=paths.filter(({points:[a,b]})=>a[axis]===b[axis]).map(({points:[a,b]})=>({at:a[axis],
            from:Math.min(a[along],b[along]),to:Math.max(a[along],b[along])})).sort((a,b)=>a.at-b.at);
        const bands=[];
        for (const run of runs) {
            const last=bands.at(-1);
            if (last&&run.at-last[0].at<.13*unit) last.push(run);
            else bands.push([run]);
        }
        for (const band of bands) {
            const at=band.reduce((sum,run)=>sum+run.at,0)/band.length;
            const point=value=>({[axis]:at,[along]:value});
            band.sort((a,b)=>a.from-b.from);
            let {from,to}=band[0], covered=to-from;
            function save() {
                const length=to-from;
                if (length>=1.8*unit&&covered/length>=(length>18*unit?.63:.85)) result.push({points:[point(from),point(to)],closed:false,structural:true});
            }
            for (const run of band.slice(1)) {
                if (run.from-to>3.5*unit) {save();from=run.from;covered=0;to=from;}
                covered+=Math.max(0,run.to-Math.max(run.from,to));
                to=Math.max(to,run.to);
            }
            save();
        }
    }
    return result;
}

export function pdfWallRuns(paths,tinted,existing,openings,scale,limit) {
    if (!paths?.length||limit<=0) return {runs:[],walls:[]};
    const unit=1/scale;
    const runs=continuousRuns(paths,scale).sort((a,b)=>distance(...b.points)-distance(...a.points));
    const edges=runs.map(path=>{const [a,b]=path.points;return {a,b,path,...frame(a,b)};});
    const walls=[], used=new Set();
    const occupied=edge=>[...existing,...walls].some(wall=>Math.abs(dot(edge.direction,frame(wall.a,wall.b).direction))>.999&&
        [edge.a,edge.b].every(at=>projectOntoEdge(at,wall).distance<.23*unit+wall.thickness/2));
    function insideOpening(edge) {
        return openings.some(opening=>[edge.a,edge.b].every(at=>projectOntoEdge(at,opening).distance<.60*unit));
    }
    for (const edge of edges) {
        if (walls.length>=Math.min(limit,140)) break;
        if (used.has(edge)||edge.length<2*unit||occupied(edge)||insideOpening(edge)) continue;
        const vertical=edge.a.x===edge.b.x, across=vertical?'x':'y', along=vertical?'y':'x';
        let best;
        for (const other of edges) {
            if (other===edge||used.has(other)||other.a[across]!==other.b[across]) continue;
            const thickness=Math.abs(edge.a[across]-other.a[across]);
            const mismatch=Math.max(Math.abs(edge.a[along]-other.a[along]),Math.abs(edge.b[along]-other.b[along]));
            if (thickness<.16*unit||thickness>.88*unit||mismatch>Math.min(1.25*unit,edge.length*.10)) continue;
            const score=mismatch+thickness*.2;
            if (!best||score<best.score) best={other,thickness,score};
        }
        if (best) {
            const {other,thickness}=best;
            const at=(edge.a[across]+other.a[across])/2;
            const a={[across]:at,[along]:Math.min(edge.a[along],other.a[along])};
            const b={[across]:at,[along]:Math.max(edge.b[along],other.b[along])};
            walls.push({a,b,thickness});
            used.add(edge);
            used.add(other);
        }
    }
    const bounds=edges.filter(edge=>edge.length>11*unit).flatMap(edge=>[edge.a,edge.b]).reduce((box,p)=>({
        x:[Math.min(box.x[0],p.x),Math.max(box.x[1],p.x)],y:[Math.min(box.y[0],p.y),Math.max(box.y[1],p.y)]}),
        {x:[Infinity,-Infinity],y:[Infinity,-Infinity]});
    const nearPerimeter=edge=>{
        const across=edge.a.x===edge.b.x?'x':'y';
        return bounds[across].some(side=>Math.abs(edge.a[across]-side)<1.1*unit);
    };
    const envelope=continuousRuns(tinted??[],scale).map(({points:[a,b]})=>({a,b,...frame(a,b)}))
        .filter(edge=>edge.length>35*unit).sort((a,b)=>b.length-a.length);
    for (const edge of envelope) {
        if (walls.length>=limit) break;
        if (occupied(edge)) continue;
        const supported=[edge.a,edge.b].every(at=>[...edges,...envelope].some(other=>other!==edge&&other.length>=15*unit&&
            Math.abs(dot(edge.direction,other.direction))<.2&&projectOntoEdge(at,other).distance<.92*unit));
        if (supported) walls.push({a:edge.a,b:edge.b,thickness:.26*unit});
    }
    for (const edge of edges) {
        if (walls.length>=limit) break;
        if (used.has(edge)||edge.length<22*unit||occupied(edge)) continue;
        if (!nearPerimeter(edge)) continue;
        walls.push({a:edge.a,b:edge.b,thickness:.20*unit});
        used.add(edge);
    }
    return {runs:edges.filter(edge=>!used.has(edge)&&!occupied(edge)).map(edge=>edge.path),walls};
}
