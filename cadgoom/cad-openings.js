import {cross, distance, dot, frame, point, vector} from './geometry.js?v=14';

function quarterArc(path) {
    if (path.closed||path.points.length<5) return null;
    const points=path.points, a=points[0], b=points.at(-1), middle=points[Math.floor(points.length/2)];
    const u=vector(a,middle),v=vector(a,b), denominator=2*cross(u,v);
    if (Math.abs(denominator)<1e-8) return null;
    const pivot={x:a.x+(dot(u,u)*v.y-dot(v,v)*u.y)/denominator,y:a.y+(u.x*dot(v,v)-v.x*dot(u,u))/denominator};
    const radius=distance(pivot,a), first=vector(pivot,a), second=vector(pivot,b);
    if (Math.abs(dot(first,second))>radius*radius*.095
        || points.some(at=>Math.abs(distance(at,pivot)-radius)>radius*.018||dot(vector(pivot,at),first)<-radius*radius*.1
            ||dot(vector(pivot,at),second)<-radius*radius*.1)) return null;
    // A spline that doubles back can have the same endpoints and circle radius.
    if (points.some((at,i)=>i>0&&dot(vector(pivot,at),first)>dot(vector(pivot,points[i-1]),first)+radius*radius*.012)) return null;
    return {a,b,pivot,radius,path};
}

function segmentIndex(paths,cellSize,min) {
    const cells=new Map(), segments=[];
    const key=p=>`${Math.floor(p.x/cellSize)},${Math.floor(p.y/cellSize)}`;
    for (const path of paths) {
        const points=path.closed?[...path.points,path.points[0]]:path.points;
        for (let i=1;i<points.length;i++) {
            const a=points[i-1], b=points[i], length=distance(a,b);
            if (length<min*.07) continue;
            const segment={a,b,length,path};
            segments.push(segment);
            for (const at of [a,b]) {
                const cell=key(at);
                if (!cells.has(cell)) cells.set(cell,[]);
                cells.get(cell).push(segment);
            }
        }
    }
    function near(at,tolerance) {
        const found=new Set();
        for (let x=Math.floor((at.x-tolerance)/cellSize);x<=Math.floor((at.x+tolerance)/cellSize);x++)
            for (let y=Math.floor((at.y-tolerance)/cellSize);y<=Math.floor((at.y+tolerance)/cellSize);y++)
                for (const line of cells.get(`${x},${y}`)||[]) found.add(line);
        return [...found].filter(line=>Math.min(distance(line.a,at),distance(line.b,at))<=tolerance);
    }
    return {segments,near};
}

const otherEnd=(line,at)=>distance(line.a,at)<distance(line.b,at)?line.b:line.a;
const standalone=line=>!line.path.closed&&line.path.points.length===2;

function hasJamb(near,at,direction,tolerance,span,excluded) {
    return near(at,tolerance).some(line=>!excluded.has(line.path)&&line.length<span*.55
        && Math.abs(dot(frame(line.a,line.b).direction,direction))<.2);
}

function doorCandidate(arc,near) {
    const {a,b,pivot,radius,path}=arc;
    const gap=radius*.11;
    for (const [jamb,tip] of [[a,b],[b,a]]) {
        const leaf=near(pivot,gap).filter(line=>line.path!==path&&distance(otherEnd(line,pivot),tip)<gap)
            .sort((l,r)=>distance(otherEnd(l,pivot),tip)-distance(otherEnd(r,pivot),tip))[0];
        if (!leaf) continue;
        const direction=frame(pivot,jamb).direction;
        const ignored=new Set([path,leaf.path]);
        const wall=near(jamb,gap).some(line=>!ignored.has(line.path)&&line.length>=radius*.55
            && dot(vector(jamb,otherEnd(line,jamb)),direction)>line.length*.96);
        if (!wall&&!hasJamb(near,jamb,direction,gap,radius,ignored)) continue;
        return {kind:'doorSpan',a:pivot,b:jamb,side:Math.sign(cross(direction,vector(pivot,tip)))||1,hinge:1,
            paths:[path,...(standalone(leaf)?[leaf.path]:[])]};
    }
    return null;
}

function windowCandidate(line,near) {
    const {a,b,length,path}=line, {direction,normal}=frame(a,b);
    const tolerance=length*.085;
    const neighbors=near(a,length*.23).filter(other=>standalone(other)&&other.path!==path&&Math.abs(other.length/length-1)<.07)
        .map(other=>{
            const end=otherEnd(other,a), start=end===other.a?other.b:other.a;
            return {other,offset:dot(vector(a,start),normal),along:Math.max(Math.abs(dot(vector(a,start),direction)),
                Math.abs(dot(vector(b,end),direction))),tilt:Math.abs(dot(vector(start,end),normal))};
        }).filter(({offset,along,tilt})=>Math.abs(offset)>length*.025&&Math.abs(offset)<length*.18
            &&along<length*.035&&tilt<length*.035);
    const pair=neighbors.find(left=>left.offset<0&&neighbors.some(right=>right.offset>0&&Math.abs(left.offset+right.offset)<length*.035));
    if (!pair) return null;
    const right=neighbors.find(item=>item.offset>0&&Math.abs(item.offset+pair.offset)<length*.035);
    const paths=[path,pair.other.path,right.other.path];
    const ignored=new Set(paths);
    if (!hasJamb(near,a,direction,tolerance+right.offset,length,ignored)
        ||!hasJamb(near,b,direction,tolerance+right.offset,length,ignored)) return null;
    return {kind:'windowSpan',a,b,side:1,hinge:1,thickness:right.offset/.32,paths};
}

export function recognizeCadOpenings(drawing,{scale,width,height,limit}) {
    const result=[], used=new Set();
    if (limit<=0) return {openings:result,removed:used};
    // A flattened sheet has drawing coordinates much smaller than full-size model space.
    const sheet=Math.max(width,height)<2000;
    const low=(sheet?3:480)/scale, high=(sheet?32:2600)/scale;
    const {segments,near}=segmentIndex(drawing.paths,high/2,low);
    function accept(candidate) {
        if (!candidate||result.length>=limit||candidate.paths.some(path=>used.has(path))) return;
        const {paths,...opening}=candidate;
        paths.forEach(path=>used.add(path));
        result.push(opening);
    }
    for (const path of drawing.paths) {
        const arc=quarterArc(path);
        if (arc&&arc.radius>=low&&arc.radius<=high) accept(doorCandidate(arc,near));
    }
    for (const line of segments) {
        if (standalone(line)&&line.length>=low&&line.length<=high&&!used.has(line.path)) accept(windowCandidate(line,near));
    }
    return {openings:result,removed:used};
}
