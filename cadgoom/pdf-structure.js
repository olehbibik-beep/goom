import {cross, distance, dot, frame, point, projectOntoEdge, segmentCrossings, vector} from './geometry.js?v=20';

function square(points,min,max) {
    if (points.length!==4) return null;
    const edges=points.map((a,i)=>frame(a,points[(i+1)%4]));
    const widths=edges.map(edge=>edge.length);
    const size=widths.reduce((sum,value)=>sum+value,0)/4;
    if (size<min||size>max||widths.some(width=>Math.abs(width-size)>size*.12)||
        edges.some((edge,i)=>Math.abs(dot(edge.direction,edges[(i+1)%4].direction))>.14)) return null;
    const center=points.reduce((sum,p)=>({x:sum.x+p.x/4,y:sum.y+p.y/4}),{x:0,y:0});
    const angle=Math.atan2(edges[0].direction.y,edges[0].direction.x)*180/Math.PI;
    return {a:center,rotation:(angle+360)%90,columnWidth:size};
}

function indexEndpoints(lines,tolerance) {
    const grid=new Map();
    const cell=at=>[Math.floor(at.x/tolerance),Math.floor(at.y/tolerance)];
    for (const line of lines) for (const at of [line.a,line.b]) {
        const key=cell(at).join(',');
        if (!grid.has(key)) grid.set(key,new Set());
        grid.get(key).add(line);
    }
    return at=>{
        const [x,y]=cell(at);
        const found=new Set();
        for (let i=x-1;i<=x+1;i++) for (let j=y-1;j<=y+1;j++) {
            for (const line of grid.get(`${i},${j}`)||[]) {
                if (Math.min(distance(line.a,at),distance(line.b,at))<=tolerance) found.add(line);
            }
        }
        return [...found];
    };
}

export function recognizePdfStructure(paths,bridges,walls,scale,limit) {
    const columns=[], thinWalls=[], removed=new Set();
    if (limit<=0) return {columns,thinWalls,removed};
    const min=1.5/scale, max=14/scale;
    const lines=paths.filter(path=>!path.closed&&path.points.length===2)
        .map(path=>({path,a:path.points[0],b:path.points[1],...frame(...path.points)}));
    const posts=[];
    for (const path of paths) {
        if (!path.closed) continue;
        const column=square(path.points,min,max);
        if (column) posts.push({column,parts:[path]});
    }
    const short=lines.filter(line=>line.length>=min*.85&&line.length<=max*1.12);
    const nearShort=indexEndpoints(short,.14/scale);
    const outlined=new Set();
    for (const line of short) {
        if (outlined.has(line)) continue;
        const points=[line.a,line.b], chain=[line];
        while (chain.length<4) {
            const endpoint=points.at(-1);
            const options=nearShort(endpoint).filter(other=>!chain.includes(other)&&!outlined.has(other)&&
                Math.abs(dot(chain.at(-1).direction,other.direction))<.14);
            if (options.length!==1) break;
            const next=options[0];
            chain.push(next);
            points.push(distance(endpoint,next.a)<distance(endpoint,next.b)?next.b:next.a);
        }
        if (chain.length!==4||distance(points[0],points.at(-1))>.14/scale) continue;
        const column=square(points.slice(0,4),min,max);
        if (column) {
            for (const edge of chain) outlined.add(edge);
            posts.push({column,parts:chain.map(edge=>edge.path)});
        }
    }
    for (const {column,parts} of posts) {
        if (columns.length>=Math.min(180,limit)) break;
        const repeated=posts.some(({column:other})=>other!==column&&distance(other.a,column.a)>column.columnWidth*1.5&&
            Math.abs(other.columnWidth-column.columnWidth)<column.columnWidth*.18);
        if (!repeated||parts.some(path=>removed.has(path))) continue;
        columns.push(column);
        for (const path of parts) removed.add(path);
    }
    const long=lines.filter(line=>line.length>=4/scale&&!removed.has(line.path));
    const extensions=bridges.map(path=>({a:path.points[0],b:path.points[1],...frame(...path.points)}));
    const joinTolerance=.32/scale;
    const near=indexEndpoints([...long,...extensions],joinTolerance);
    for (const line of long.sort((a,b)=>b.length-a.length)) {
        if (columns.length+thinWalls.length>=limit) break;
        const junction=at=>{
            let best, closest=Infinity;
            for (const neighbor of [...near(at),...walls]) {
                if (neighbor===line) continue;
                const axis=frame(neighbor.a,neighbor.b);
                const determinant=cross(line.direction,axis.direction);
                if (Math.abs(determinant)<.95) continue;
                const offset=cross(vector(at,neighbor.a),axis.direction)/determinant;
                const tolerance=joinTolerance+(neighbor.thickness??0)/2;
                const meeting=point(at,line.direction,offset);
                if (Math.abs(offset)>tolerance||Math.abs(offset)>=closest||
                    projectOntoEdge(meeting,neighbor).distance>tolerance) continue;
                best=meeting;
                closest=Math.abs(offset);
            }
            return best;
        };
        const a=junction(line.a),b=junction(line.b);
        if (!a||!b||distance(a,b)<min) continue;
        thinWalls.push({a,b,thickness:0});
        removed.add(line.path);
    }
    return {columns,thinWalls,removed};
}

export function suggestPdfDoorGaps(walls,paths,openings,scale,limit) {
    if (limit<=0) return [];
    const min=2.2/scale,max=14/scale;
    const ends=walls.flatMap(wall=>{
        const {direction}=frame(wall.a,wall.b);
        return [{a:wall.b,b:wall.a,out:{x:-direction.x,y:-direction.y},wall},
            {a:wall.a,b:wall.b,out:direction,wall}];
    });
    const segments=paths.filter(path=>!path.closed&&path.points.length===2)
        .map(path=>({a:path.points[0],b:path.points[1]}))
        .filter(line=>distance(line.a,line.b)>=min*.6&&distance(line.a,line.b)<max*1.25);
    const near=indexEndpoints(segments,1.05/scale);
    const suggestions=[];
    for (const [i,first] of ends.entries()) {
        if (suggestions.length>=limit) break;
        for (const second of ends.slice(i+1)) {
            if (first.wall===second.wall||dot(first.out,second.out)>-.996) continue;
            const {direction,length}=frame(first.b,second.b);
            if (length<min||length>max||dot(first.out,direction)<.995||
                Math.abs(cross(first.out,vector(first.b,second.b)))>.48/scale) continue;
            const middle=point(first.b,direction,length/2);
            if ([...openings,...suggestions].some(opening=>projectOntoEdge(middle,opening).distance<min*.4)) continue;
            const gap={a:first.b,b:second.b};
            if (walls.some(wall=>wall!==first.wall&&wall!==second.wall&&segmentCrossings(gap,wall)
                .some(([t])=>t>.1&&t<.9))) continue;
            for (const [hinge,jamb] of [[first.b,second.b],[second.b,first.b]]) {
                const leaf=near(hinge).find(edge=>{
                    const axis=frame(edge.a,edge.b);
                    return Math.abs(dot(axis.direction,direction))<.26&&Math.abs(axis.length/length-1)<.25;
                });
                if (!leaf) continue;
                const tip=distance(leaf.a,hinge)<distance(leaf.b,hinge)?leaf.b:leaf.a;
                suggestions.push({kind:'doorSpan',a:hinge,b:jamb,side:Math.sign(cross(vector(hinge,jamb),vector(hinge,tip)))||1,
                    hinge:1,suggested:true});
                break;
            }
            if (suggestions.length>=limit) break;
        }
    }
    return suggestions;
}
