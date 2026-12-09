import {dot, frame, projectOntoEdge, segmentCrossings, vector} from './geometry.js?v=18';

function segmentsOf({points,closed}) {
    const edges=points.slice(1).map((b,index)=>({a:points[index],b}));
    if (closed) edges.push({a:points.at(-1),b:points[0]});
    return edges;
}

function bounds(edges) {
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for (const {a,b} of edges) {
        left=Math.min(left,a.x,b.x);
        top=Math.min(top,a.y,b.y);
        right=Math.max(right,a.x,b.x);
        bottom=Math.max(bottom,a.y,b.y);
    }
    return {edges,left,top,right,bottom};
}

function reachesGap(elements,gap,tolerance) {
    const {left,top,right,bottom}=bounds([gap]);
    return elements.some(element=>element.left<=right+tolerance&&element.right>=left-tolerance&&
        element.top<=bottom+tolerance&&element.bottom>=top-tolerance&&element.edges.some(edge=>
            segmentCrossings(gap,edge).length||
            projectOntoEdge(edge.a,gap).distance<=tolerance||projectOntoEdge(edge.b,gap).distance<=tolerance));
}

function coversOpening(gap,opening,tolerance) {
    const {direction,normal,length}=frame(gap.a,gap.b);
    const offsets=[opening.a,opening.b].map(at=>vector(gap.a,at));
    if (offsets.some(offset=>Math.abs(dot(offset,normal))>tolerance)) return false;
    const [a,b]=offsets.map(offset=>dot(offset,direction));
    return Math.max(a,b)>0&&Math.min(a,b)<length;
}

export function bridgePdfGaps(paths,marks,openings,scale) {
    const normalGap=.72/scale;
    const markedGap=3/scale;
    const gapTolerance=.13/scale;
    const endpoints=[];
    for (const path of paths) {
        if (path.closed||path.points.length!==2) continue;
        const [a,b]=path.points;
        const {direction,length}=frame(a,b);
        if (length<1.6/scale) continue;
        endpoints.push({path,at:a,length,out:{x:-direction.x,y:-direction.y}},
            {path,at:b,length,out:direction});
    }
    const marksByBounds=marks.map(path=>bounds(segmentsOf(path)));
    const curves=paths.filter(path=>path.points.length>=4).map(path=>bounds(segmentsOf(path)))
        .filter(curve=>Math.hypot(curve.right-curve.left,curve.bottom-curve.top)<12/scale);
    const bins=new Map();
    const cell=at=>[Math.floor(at.x/markedGap),Math.floor(at.y/markedGap)];
    for (const endpoint of endpoints) {
        const key=cell(endpoint.at).join(',');
        if (!bins.has(key)) bins.set(key,[]);
        bins.get(key).push(endpoint);
    }
    const choices=new Map();
    for (const end of endpoints) {
        const [x,y]=cell(end.at);
        let nearest=markedGap, best;
        for (let i=x-1;i<=x+1;i++) for (let j=y-1;j<=y+1;j++) {
            for (const peer of bins.get(`${i},${j}`)||[]) {
                if (peer.path===end.path||dot(end.out,peer.out)>-.998) continue;
                const gap={a:end.at,b:peer.at};
                const {direction,length}=frame(gap.a,gap.b);
                if (length<.025/scale||length>=nearest||
                    length>Math.min(end.length,peer.length)*.48||
                    dot(end.out,direction)<.97||dot(peer.out,direction)>-.97||
                    Math.abs(end.out.x*(gap.b.y-gap.a.y)-end.out.y*(gap.b.x-gap.a.x))>gapTolerance) continue;
                if (openings.some(opening=>coversOpening(gap,opening,.55/scale))) continue;
                if (reachesGap(curves,gap,gapTolerance)||
                    length>normalGap&&!reachesGap(marksByBounds,gap,gapTolerance)) continue;
                nearest=length;
                best=peer;
            }
        }
        if (best) choices.set(end,best);
    }
    const bridges=[];
    for (const [end,peer] of choices) {
        if (choices.get(peer)!==end) continue;
        choices.delete(peer);
        const a=end.at,b=peer.at;
        // The two measured endpoints stay editable and keep their original coordinates.
        bridges.push({points:[a,b],closed:false,weight:end.path.weight??peer.path.weight,ink:end.path.ink});
    }
    return bridges;
}
