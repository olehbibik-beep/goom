import {cross, distance, dot, frame, point, projectOntoEdge, vector} from './geometry.js?v=14';

function quarterArc(path,traced,loose=false) {
    if (path.closed||path.points.length<(loose?3:traced?4:5)) return null;
    const points=path.points, a=points[0], b=points.at(-1), middle=points[Math.floor(points.length/2)];
    const u=vector(a,middle),v=vector(a,b), denominator=2*cross(u,v);
    if (Math.abs(denominator)<1e-8) return null;
    const pivot={x:a.x+(dot(u,u)*v.y-dot(v,v)*u.y)/denominator,y:a.y+(u.x*dot(v,v)-v.x*dot(u,u))/denominator};
    const radius=distance(pivot,a), first=vector(pivot,a), second=vector(pivot,b);
    if (Math.abs(dot(first,second))>radius*radius*(traced?.24:.12)
        || points.some(at=>Math.abs(distance(at,pivot)-radius)>radius*(traced?.065:.025)||dot(vector(pivot,at),first)<-radius*radius*.1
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

function thresholdEdges(pivot,jamb,near,tolerance) {
    return near(pivot,tolerance).filter(edge=>standalone(edge)&&distance(otherEnd(edge,pivot),jamb)<=tolerance);
}

function wallEnds(pivot,jamb,near,tolerance,ignored) {
    const {direction,length}=frame(pivot,jamb);
    const continues=(at,sign)=>near(at,tolerance).some(edge=>!ignored.has(edge.path)&&edge.length>=length*.42&&
        sign*dot(direction,frame(at,otherEnd(edge,at)).direction)>.87);
    return Number(continues(pivot,-1))+Number(continues(jamb,1));
}

function parallelThresholds(edges,pivot,jamb,separation) {
    const {normal}=frame(pivot,jamb);
    const offsets=edges.map(edge=>dot(normal,vector(pivot,distance(pivot,edge.a)<distance(pivot,edge.b)?edge.a:edge.b)));
    return Math.max(...offsets)-Math.min(...offsets)>separation;
}

function hasJamb(near,at,direction,tolerance,span,excluded) {
    return near(at,tolerance).some(line=>!excluded.has(line.path)&&line.length<span*.55
        && Math.abs(dot(frame(line.a,line.b).direction,direction))<.2);
}

function doorCandidate(arc,near,traced,suggest) {
    const {a,b,pivot,radius,path}=arc;
    const arcPaths=path.parts||[path];
    const gap=radius*(traced?.17:.11);
    let proposal, measured;
    for (const [jamb,tip] of [[a,b],[b,a]]) {
        const leaf=near(pivot,gap).filter(line=>!arcPaths.includes(line.path)&&distance(otherEnd(line,pivot),tip)<gap)
            .sort((l,r)=>distance(otherEnd(l,pivot),tip)-distance(otherEnd(r,pivot),tip))[0];
        const direction=frame(pivot,jamb).direction;
        const ignored=new Set(arcPaths);
        if (leaf) ignored.add(leaf.path);
        const wallAt=(at,sign)=>near(at,gap).some(line=>!ignored.has(line.path)&&line.length>=radius*.55
            && sign*dot(vector(at,otherEnd(line,at)),direction)>line.length*.96);
        const jambAt=at=>hasJamb(near,at,direction,gap,radius,ignored);
        const supported=wallAt(jamb,1)||jambAt(jamb);
        const opening={kind:'doorSpan',a:pivot,b:jamb,side:Math.sign(cross(direction,vector(pivot,tip)))||1,hinge:1};
        const thresholds=suggest?thresholdEdges(pivot,jamb,near,radius*.19).filter(edge=>!ignored.has(edge.path)):[];
        const beyond=new Set([...ignored,...thresholds.map(edge=>edge.path)]);
        if (thresholds.length&&(leaf||parallelThresholds(thresholds,pivot,jamb,radius*.014)||
            wallEnds(pivot,jamb,near,gap,beyond)||hasJamb(near,pivot,direction,gap,radius,beyond)||
            hasJamb(near,jamb,direction,gap,radius,beyond))) {
            const score=2+5*Number(Boolean(leaf))+.25*(Number(supported)+Number(wallAt(pivot,-1))+Number(jambAt(pivot)));
            const threshold=thresholds.reduce((best,edge)=>distance(otherEnd(edge,pivot),jamb)<distance(otherEnd(best,pivot),jamb)?edge:best);
            const b=otherEnd(threshold,pivot), a=b===threshold.a?threshold.b:threshold.a;
            const candidate={...opening,a,b,side:Math.sign(cross(vector(a,b),vector(a,tip)))||opening.side,
                paths:[...arcPaths,...thresholds.map(edge=>edge.path),
                ...(leaf&&standalone(leaf)?[leaf.path]:[])]};
            if (!measured||score>measured.score) measured={score,candidate};
            continue;
        }
        if (leaf ? supported||jambAt(pivot) : supported&&wallAt(pivot,-1)) {
            const candidate={...opening,paths:[...arcPaths,...(leaf&&standalone(leaf)?[leaf.path]:[])]};
            const score=leaf?6:1;
            if (!measured||score>measured.score) measured={score,candidate};
        }
        if (suggest&&(leaf||supported||wallAt(pivot,-1))) proposal??={...opening,suggested:true,paths:arcPaths};
    }
    return measured?.candidate??proposal;
}

function tracedDoor(path,near,low,high,tolerance) {
    const points=path.points;
    if (path.closed||points.length<3||points.length>40) return null;
    let best;
    function check(pivot,tip,arc,leaf) {
        const {direction,length:radius}=frame(pivot,tip);
        if (radius<low||radius>high) return;
        const end=arc.at(-1), sweep=cross(direction,vector(pivot,end));
        const circleError=Math.max(...arc.map(at=>Math.abs(distance(at,pivot)-radius)));
        if (circleError>Math.max(tolerance,radius*.14)||Math.abs(sweep)<radius*.82||
            Math.abs(dot(direction,vector(pivot,end)))>radius*.32) return;
        const sign=Math.sign(sweep);
        let last=0;
        for (const at of arc) {
            const delta=vector(pivot,at);
            const angle=Math.atan2(sign*cross(direction,delta),dot(direction,delta));
            if (angle<last-.12||angle>1.92) return;
            last=angle;
        }
        const along={x:-direction.y*sign,y:direction.x*sign};
        const jamb=point(pivot,along,radius);
        const search=Math.max(tolerance*2,radius*.21);
        const thresholds=thresholdEdges(pivot,jamb,near,search*.7);
        const wallAt=(at,side)=>near(at,search).some(edge=>edge.path!==path&&edge.path!==leaf?.path&&
            edge.length>=radius*.42&&side*dot(along,frame(at,otherEnd(edge,at)).direction)>.87);
        const walls=Number(wallAt(pivot,-1))+Number(wallAt(jamb,1));
        if (!walls&&!thresholds.length) return;
        const score=walls+Number(Boolean(thresholds.length))-circleError/radius;
        if (!best||score>best.score) best={score,kind:'doorSpan',a:pivot,b:jamb,side:-sign,hinge:1,
            paths:[path,...new Set([...thresholds,...(leaf&&standalone(leaf)?[leaf]:[])].map(edge=>edge.path))]};
    }
    for (const ordered of [points,[...points].reverse()]) {
        const [start,second]=ordered;
        if (ordered.length>=4) check(start,second,ordered.slice(2));
        for (const leaf of near(start,tolerance)) {
            if (leaf.path===path||leaf.length<low||leaf.length>high) continue;
            check(otherEnd(leaf,start),start,ordered.slice(1),leaf);
        }
    }
    if (!best) return null;
    const {score,...door}=best;
    return door;
}

function segmentedDoor(leaf,near,scale) {
    const radius=leaf.length;
    const contact=Math.min(.18/scale,radius*.11);
    const tolerance=Math.max(.14/scale,radius*.065);
    let bestDoor;
    for (const [pivot,tip] of [[leaf.a,leaf.b],[leaf.b,leaf.a]]) {
        const {direction}=frame(pivot,tip);
        for (const side of [-1,1]) {
            const jamb=point(pivot,{x:direction.y*side,y:-direction.x*side},radius);
            const thresholds=thresholdEdges(pivot,jamb,near,Math.max(.16/scale,radius*.09));
            if (!thresholds.length) continue;
            const double=parallelThresholds(thresholds,pivot,jamb,.025/scale);
            const evidence=wallEnds(pivot,jamb,near,Math.max(.48/scale,radius*.18),new Set([leaf.path]));
            if (!double&&!evidence) continue;
            const paths=new Set([leaf.path]);
            let at=tip, turn=0;
            while (turn<1.38&&paths.size<25) {
                let best;
                for (const edge of near(at,contact)) {
                    if (!standalone(edge)||paths.has(edge.path)||edge.length>radius*.48) continue;
                    const next=otherEnd(edge,at), delta=vector(pivot,next);
                    const angle=Math.atan2(-side*cross(direction,delta),dot(direction,delta));
                    const error=Math.abs(distance(pivot,next)-radius);
                    if (angle<turn+.015||angle>Math.min(1.82,turn+.48)||error>tolerance) continue;
                    const score=error+distance(at,next)*.06;
                    if (!best||score<best.score) best={edge,next,angle,score};
                }
                if (!best) break;
                paths.add(best.edge.path);
                at=best.next;
                turn=best.angle;
            }
            if (turn<1.38||paths.size<5) continue;
            for (const threshold of thresholds) paths.add(threshold.path);
            const score=Number(double)*3+evidence+turn/2;
            if (!bestDoor||score>bestDoor.score) bestDoor={score,kind:'doorSpan',a:pivot,b:jamb,hinge:1,side,paths:[...paths]};
        }
    }
    return bestDoor;
}

function sameDoor(first,second,tolerance) {
    if (first.kind!=='doorSpan'||second.kind!=='doorSpan') return false;
    const gap=Math.min(distance(first.a,second.a)+distance(first.b,second.b),
        distance(first.a,second.b)+distance(first.b,second.a));
    if (gap<tolerance*2) return true;
    if (distance(first.a,second.a)>tolerance) return false;
    const tip=door=>{
        const {normal,length}=frame(door.a,door.b);
        return point(door.a,normal,length*door.side);
    };
    return distance(first.b,tip(second))+distance(second.b,tip(first))<tolerance*2;
}

function orientPdfDoors(openings,straight,scale) {
    const walls=straight.map(({points:[a,b]})=>({a,b,...frame(a,b)}));
    const tolerance=.49/scale;
    function support(door) {
        const {direction,normal,length}=frame(door.a,door.b);
        let score=0;
        for (const wall of walls) {
            if (wall.length<length*1.2||Math.abs(dot(wall.direction,direction))<.995) continue;
            const offsets=[wall.a,wall.b].map(at=>vector(door.a,at));
            const lateral=Math.max(...offsets.map(offset=>Math.abs(dot(offset,normal))));
            if (lateral>tolerance) continue;
            const [a,b]=offsets.map(offset=>dot(offset,direction)).sort((a,b)=>a-b);
            if (b< -tolerance||a>length+tolerance) continue;
            const beyond=Math.min(length,Math.max(0,-a,b-length));
            score=Math.max(score,beyond/length*(1-lateral/tolerance*.45));
        }
        return score;
    }
    for (const door of openings) {
        if (door.kind!=='doorSpan'||door.suggested) continue;
        const {normal,length}=frame(door.a,door.b);
        const alternative={...door,b:point(door.a,normal,length*door.side),side:-door.side};
        if (support(alternative)>Math.max(.5,support(door)+.35)) Object.assign(door,alternative);
    }
}

function windowCandidate(line,near,rasterPdf=false) {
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
    const jambs=hasJamb(near,a,direction,tolerance+right.offset,length,ignored)&&
        hasJamb(near,b,direction,tolerance+right.offset,length,ignored);
    if (!jambs&&(!rasterPdf||!path.raster||!pair.other.path.raster||!right.other.path.raster||
        Math.abs(pair.offset+right.offset)>length*.025||
        wallEnds(a,b,near,tolerance+right.offset,ignored)<2)) return null;
    return {kind:'windowSpan',a,b,side:1,hinge:1,thickness:right.offset/.32,paths};
}

function rasterWindow(line,near,scale) {
    const {a,b,length,path}=line, {direction,normal}=frame(a,b);
    const tolerance=.40/scale;
    for (const peer of near(a,.83/scale)) {
        if (peer.path===path||!standalone(peer)||Math.abs(peer.length/length-1)>.11) continue;
        const far=otherEnd(peer,a), nearEnd=far===peer.a?peer.b:peer.a;
        const first=vector(a,nearEnd), last=vector(b,far);
        const offset=(dot(first,normal)+dot(last,normal))/2;
        if (Math.abs(offset)<.26/scale||Math.abs(offset)>.69/scale||
            Math.abs(dot(first,normal)-dot(last,normal))>.15/scale||
            Math.max(Math.abs(dot(first,direction)),Math.abs(dot(last,direction)))>tolerance) continue;
        const start=point(a,normal,offset/2), end=point(b,normal,offset/2), mid=point(start,direction,length/2);
        const points=new Set(near(mid,length*.54));
        const glass=[];
        for (const edge of points) {
            if (edge.path===path||edge.path===peer.path||edge.length<length*.14) continue;
            const delta=[edge.a,edge.b].map(at=>vector(start,at));
            if (delta.some(at=>Math.abs(dot(at,normal))>Math.abs(offset)*.34)) continue;
            const [lo,hi]=delta.map(at=>dot(at,direction)).sort((l,r)=>l-r);
            if (lo< -tolerance||hi>length+tolerance) continue;
            glass.push({edge,lo:Math.max(lo,0),hi:Math.min(hi,length)});
        }
        let covered=0, stop=0;
        for (const {lo,hi} of glass.sort((l,r)=>l.lo-r.lo)) {
            covered+=Math.max(0,hi-Math.max(lo,stop));
            stop=Math.max(stop,hi);
        }
        if (covered<length*.58) continue;
        const replaced=new Set([path,peer.path,...glass.filter(({edge})=>standalone(edge)).map(({edge})=>edge.path)]);
        if (wallEnds(start,end,near,.79/scale,replaced)<2) continue;
        return {kind:'windowSpan',a:start,b:end,side:1,hinge:1,thickness:Math.abs(offset),paths:[...replaced]};
    }
    return null;
}

function partialRasterSwing(threshold,near,scale) {
    const radius=threshold.length, tolerance=Math.max(.21/scale,radius*.16);
    for (const [pivot,jamb] of [[threshold.a,threshold.b],[threshold.b,threshold.a]]) {
        const {direction,normal}=frame(pivot,jamb);
        const candidates=near(jamb,tolerance).filter(edge=>edge.path.raster&&!edge.path.closed&&edge.path.points.length>=3&&
            edge.path.points.length<=14&&(distance(edge.path.points[0],jamb)<=tolerance||distance(edge.path.points.at(-1),jamb)<=tolerance));
        for (const leaf of near(pivot,tolerance)) {
            if (leaf.path===threshold.path||Math.abs(leaf.length-radius)>tolerance) continue;
            const tip=vector(pivot,otherEnd(leaf,pivot)), side=Math.sign(dot(tip,normal));
            if (!side||Math.abs(dot(tip,direction))>tolerance) continue;
            for (const {path} of candidates) {
                if (path===leaf.path) continue;
                const ordered=distance(path.points[0],jamb)<distance(path.points.at(-1),jamb)?path.points:[...path.points].reverse();
                let angle=-.2;
                if (!ordered.every(at=>{
                    const radial=vector(pivot,at);
                    const turn=Math.atan2(dot(radial,normal)*side,dot(radial,direction));
                    const valid=Math.abs(distance(pivot,at)-radius)<=tolerance&&turn>=angle-.08&&turn<=1.78;
                    angle=turn;
                    return valid;
                })||angle<.93) continue;
                const leafLength=leaf.path.points.slice(1).reduce((sum,at,i)=>sum+distance(at,leaf.path.points[i]),0);
                return {kind:'doorSpan',a:pivot,b:jamb,side,hinge:1,paths:[threshold.path,path,
                    ...(leafLength-leaf.length<=tolerance?[leaf.path]:[])]};
            }
        }
    }
    return null;
}

function fragmentedArcs(segments,low,high,accept,pdf=false) {
    const joints=new Map();
    const unit=Math.max(.001,low*.018);
    const key=p=>`${Math.round(p.x/unit)},${Math.round(p.y/unit)}`;
    const candidates=segments.filter(line=>standalone(line)&&line.length>=low*.1&&line.length<=high*.7);
    for (const line of candidates) for (const at of [line.a,line.b]) {
        const id=key(at);
        if (!joints.has(id)) joints.set(id,[]);
        joints.get(id).push(line);
    }
    const consumed=new Set();
    for (const line of candidates) {
        if (consumed.has(line)) continue;
        const chain=new Set([line]);
        const extend=(from,start)=>{
            let current=start, previous=from;
            const points=[];
            while (points.length<16) {
                const turn=frame(previous,current).direction;
                const options=(joints.get(key(current))||[]).filter(edge=>!chain.has(edge)&&!consumed.has(edge))
                    .map(edge=>{
                        const next=otherEnd(edge,current), direction=frame(current,next).direction;
                        const angle=Math.abs(Math.atan2(cross(turn,direction),dot(turn,direction)));
                        return {edge,next,angle};
                    }).filter(({angle})=>angle>(pdf?-.01:.045)&&angle<.95);
                if (options.length!==1) break;
                const {edge,next}=options[0];
                chain.add(edge);
                points.push(next);
                previous=current;
                current=next;
            }
            return points;
        };
        const trailing=extend(line.a,line.b);
        const leading=extend(line.b,line.a);
        if (chain.size<3) continue;
        const path={points:[...leading.reverse(),line.a,line.b,...trailing],parts:[...chain].map(edge=>edge.path)};
        const arc=quarterArc(path,true);
        if (arc&&arc.radius>=low&&arc.radius<=high&&accept(arc)) for (const edge of chain) consumed.add(edge);
    }
}

export function columnBlocksOpening(opening,columns,lines,scale) {
    if (opening.kind!=='doorSpan') return false;
    const axis=frame(opening.a,opening.b);
    const nearby=columns.some(column=>projectOntoEdge(column.a,opening).distance<column.columnWidth*.8+.3/scale);
    if (!nearby) return false;
    return lines.some(line=>{
        const edge=frame(line.a,line.b);
        if (edge.length<axis.length*1.35||Math.abs(dot(edge.direction,axis.direction))<.995) return false;
        if ([opening.a,opening.b].some(at=>projectOntoEdge(at,line).distance>.18/scale)) return false;
        const along=[line.a,line.b].map(at=>dot(vector(opening.a,at),axis.direction)).sort((a,b)=>a-b);
        return along[0]<-axis.length*.15&&along[1]>axis.length*1.15;
    });
}

export function recognizeCadOpenings(drawing,{scale,width,height,limit,traced=false,suggest=false,columns=[]}) {
    const result=[], possible=[], used=new Set(), removed=new Set();
    if (limit<=0) return {openings:result,removed};
    // A flattened sheet has drawing coordinates much smaller than full-size model space.
    const sheet=Math.max(width,height)<2000;
    const low=(sheet?3:480)/scale, high=(sheet?32:2600)/scale;
    const detectionLow=sheet&&suggest ? .95/scale : low;
    const {segments,near}=segmentIndex(drawing.paths,high/2,detectionLow);
    const wallLines=[...segments.filter(standalone),...(drawing.straight??[]).map(({points:[a,b]})=>({a,b}))];
    function accept(candidate) {
        if (!candidate||result.length>=limit||candidate.paths.some(path=>used.has(path))) return false;
        if (columnBlocksOpening(candidate,columns,wallLines,scale)) return false;
        const {paths,score,...opening}=candidate;
        if (suggest&&result.some(other=>sameDoor(opening,other,.38/scale))) {
            if (!opening.suggested) paths.forEach(path=>removed.add(path));
            return false;
        }
        paths.forEach(path=>used.add(path));
        if (!opening.suggested) paths.forEach(path=>removed.add(path));
        result.push(opening);
        return true;
    }
    function consider(arc,traced,approximate=false) {
        const candidate=doorCandidate(arc,near,traced,suggest);
        if (candidate&&(candidate.suggested||approximate||(!suggest&&arc.radius<low))) {
            if (possible.length<150) possible.push({...candidate,suggested:true});
            return false;
        }
        return accept(candidate);
    }
    if (suggest) {
        const candidates=[];
        for (const leaf of segments) {
            if (!standalone(leaf)||leaf.length<1.05/scale||leaf.length>12/scale||used.has(leaf.path)) continue;
            const door=segmentedDoor(leaf,near,scale);
            if (door) candidates.push(door);
        }
        for (const door of candidates.sort((a,b)=>b.score-a.score)) accept(door);
    }
    for (const path of drawing.paths) {
        if (used.has(path)) continue;
        const arc=quarterArc(path,traced);
        if (arc&&arc.radius>=detectionLow&&arc.radius<=high) consider(arc,traced);
        else if (suggest) {
            const rough=quarterArc(path,true,true);
            if (rough&&rough.radius>=detectionLow&&rough.radius<=high) consider(rough,true,true);
        }
    }
    fragmentedArcs(segments.filter(segment=>!used.has(segment.path)),detectionLow,high,arc=>consider(arc,true),suggest);
    if (suggest) for (const path of drawing.paths) {
        if (!used.has(path)) accept(tracedDoor(path,near,1.05/scale,12/scale,.21/scale));
    }
    if (suggest&&traced) for (const edge of segments) {
        if (edge.path.raster&&standalone(edge)&&edge.length>=1.05/scale&&edge.length<=5/scale&&!used.has(edge.path)) {
            accept(partialRasterSwing(edge,near,scale));
        }
    }
    for (const line of segments) {
        if (standalone(line)&&line.length>=low&&line.length<=high&&!used.has(line.path)) accept(windowCandidate(line,near,suggest));
    }
    if (suggest&&drawing.straight?.length) {
        const scanned=segmentIndex([...drawing.paths,...drawing.straight],high/2,detectionLow);
        for (const line of segments) {
            if (!line.path.raster||!standalone(line)||line.length<2.8/scale||line.length>18/scale||used.has(line.path)) continue;
            const window=rasterWindow(line,scanned.near,scale);
            if (window&&!result.some(other=>other.kind==='windowSpan'&&
                projectOntoEdge(point(window.a,vector(window.a,window.b),.5),other).distance<.5/scale)) accept(window);
        }
    }
    const doorWidths=result.filter(opening=>opening.kind==='doorSpan').map(opening=>distance(opening.a,opening.b)).sort((a,b)=>a-b);
    const largestPlausible=doorWidths.length>=3?doorWidths[Math.floor(doorWidths.length/2)]*2.25:high;
    for (const candidate of possible) {
        if (suggest&&distance(candidate.a,candidate.b)>largestPlausible) continue;
        if (!result.some(other=>distance(other.a,candidate.a)<low*.18&&distance(other.b,candidate.b)<low*.18)) {
            accept(suggest?{...candidate,suggested:false}:candidate);
        }
    }
    if (suggest) {
        if (drawing.straight?.length) orientPdfDoors(result,drawing.straight,scale);
        const doors=result.filter(door=>door.kind==='doorSpan'&&!door.suggested).map(door=>{
            const axis=frame(door.a,door.b);
            return {...door,...axis,leaf:{a:door.a,b:point(door.a,axis.normal,axis.length*door.side)}};
        });
        for (const path of drawing.paths) {
            if (!path.raster||path.closed||removed.has(path)) continue;
            const ends=distance(path.points[0],path.points.at(-1));
            if (ends<.65/scale) continue;
            const matches=doors.some(door=>{
                const tolerance=Math.min(.38/scale,door.length*.17);
                if (ends<door.length*.36||distance(path.points[0],door.a)>door.length+tolerance) return false;
                return path.points.every(at=>{
                    const relative=vector(door.a,at);
                    return projectOntoEdge(at,door.leaf).distance<=tolerance||projectOntoEdge(at,door).distance<=tolerance||
                        (Math.abs(distance(door.a,at)-door.length)<=tolerance&&dot(relative,door.direction)>=-tolerance&&
                        dot(relative,door.normal)*door.side>=-tolerance);
                });
            });
            if (matches) removed.add(path);
        }
    }
    return {openings:result,removed};
}
