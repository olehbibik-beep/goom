import {cross, distance, dot, frame, point, vector} from './geometry.js?v=17';

function isNeutral(ink) {
    if (!ink) return true;
    const channels=ink.slice(1).match(/../g).map(channel=>parseInt(channel,16));
    return Math.max(...channels)-Math.min(...channels)<=28;
}

function wallPair(left,right,minWidth,maxWidth) {
    const {direction,normal,length}=frame(left.a,left.b);
    const sameDirection=dot(direction,frame(right.a,right.b).direction)>=0;
    const start=vector(left.a,sameDirection?right.a:right.b);
    const end=vector(left.a,sameDirection?right.b:right.a);
    const first=dot(start,normal), last=dot(end,normal);
    const thickness=Math.abs((first+last)/2);
    if (thickness<minWidth||thickness>maxWidth||length<thickness*5||
        Math.abs(first-last)>Math.min(thickness*.22,length*.018)) return null;
    const startOffset=dot(start,direction), endOffset=dot(end,direction)-length;
    const mismatch=Math.max(Math.abs(startOffset),Math.abs(endOffset));
    if (mismatch>Math.min(thickness*1.35,length*.14)) return null;
    const a=point(point(left.a,direction,startOffset/2),normal,(first+last)/4);
    const b=point(point(left.b,direction,endOffset/2),normal,(first+last)/4);
    return {a,b,thickness,score:mismatch/thickness+Math.abs(first-last)/thickness};
}

function closeWallJunctions(walls) {
    return walls.map(wall=>{
        const {direction,length}=frame(wall.a,wall.b);
        const ends={a:wall.a,b:wall.b};
        for (const end of ['a','b']) {
            let nearest=wall.thickness*.9;
            for (const other of walls) {
                if (other===wall) continue;
                const edge=frame(other.a,other.b);
                const determinant=cross(direction,edge.direction);
                if (Math.abs(determinant)<.5) continue;
                const delta=vector(wall.a,other.a);
                const along=cross(delta,edge.direction)/determinant;
                const across=cross(delta,direction)/determinant;
                const gap=Math.abs(along-(end==='a'?0:length));
                const tolerance=other.thickness*.9;
                if (gap>=nearest||across< -tolerance||across>edge.length+tolerance) continue;
                nearest=gap;
                ends[end]=point(wall.a,direction,along);
            }
        }
        return {...wall,...ends};
    });
}

export function recognizeCadWalls(paths,{scale,width,height,limit,join=true}) {
    const walls=[], removed=new Set();
    if (limit<=0) return {walls,removed};
    const sheet=Math.max(width,height)<2000;
    const min=(sheet?.55:65)/scale, max=(sheet?7:650)/scale;
    const sides=[];
    for (const path of paths) {
        if (!isNeutral(path.ink)) continue;
        const [a,b,c,d]=path.points;
        if (path.closed&&path.points.length===4&&walls.length<limit) {
            const wall=wallPair({a,b},{a:d,b:c},min,max)||wallPair({a:b,b:c},{a,b:d},min,max);
            // Only replace outlines whose caps already coincide with the new wall footprint.
            if (wall&&wall.score<.14) {
                const {score,...geometry}=wall;
                walls.push(geometry);
                removed.add(path);
            }
        } else if (!path.closed&&path.points.length===2&&distance(a,b)>=min*5) {
            sides.push({a,b,path,length:distance(a,b)});
        }
    }

    const cells=new Map(), cellSize=max*2;
    const cell=at=>[Math.floor(at.x/cellSize),Math.floor(at.y/cellSize)];
    for (const side of sides) {
        for (const at of [side.a,side.b]) {
            const key=cell(at).join(',');
            if (!cells.has(key)) cells.set(key,new Set());
            cells.get(key).add(side);
        }
    }
    for (const side of sides.sort((a,b)=>b.length-a.length)) {
        if (walls.length>=limit) break;
        if (removed.has(side.path)) continue;
        const [x,y]=cell(side.a);
        let best;
        for (let i=x-1;i<=x+1;i++) for (let j=y-1;j<=y+1;j++) {
            for (const other of cells.get(`${i},${j}`)||[]) {
                if (other===side||removed.has(other.path)||other.path.ink!==side.path.ink||
                    Math.abs(other.length/side.length-1)>.25) continue;
                const pair=wallPair(side,other,min,max);
                if (pair&&(!best||pair.score<best.score)) best={...pair,other};
            }
        }
        if (best) {
            const {other,score,...wall}=best;
            walls.push(wall);
            removed.add(side.path);
            removed.add(other.path);
        }
    }
    return {walls:join?closeWallJunctions(walls):walls,removed};
}
