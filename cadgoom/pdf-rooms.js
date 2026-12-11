import {containsPoint,enclosedFaces} from './enclosure.js?v=12';
import {cross,distance,dot,frame,point,projectOntoEdge,vector} from './geometry.js?v=20';

export function spansOpening(edge,opening,tolerance) {
    const axis=frame(edge.a,edge.b), span=frame(opening.a,opening.b);
    if (Math.abs(dot(axis.direction,span.direction))<.96) return false;
    const offsets=[opening.a,opening.b].map(at=>vector(edge.a,at));
    if (offsets.some(offset=>Math.abs(dot(offset,axis.normal))>tolerance+(opening.thickness??0)/2)) return false;
    const [a,b]=offsets.map(offset=>dot(offset,axis.direction));
    return Math.min(axis.length,Math.max(a,b))-Math.max(0,Math.min(a,b))>tolerance*.16;
}

function straightEdge(path,unit) {
    if (path.closed||path.points.length>24) return null;
    const a=path.points[0], b=path.points.at(-1), axis=frame(a,b);
    if (axis.length<(path.structural?1.55:3.1)*unit||path.points.some(at=>projectOntoEdge(at,{a,b}).distance>.16*unit)) return null;
    return {a,b,thickness:0,path};
}

function wallEvidence(edge,openings,unit) {
    const axis=frame(edge.a,edge.b);
    return openings.every(opening=>{
        if (!spansOpening(edge,opening,.32*unit)) return true;
        if (!edge.path.structural) return false;
        const [from,to]=[opening.a,opening.b].map(at=>dot(vector(edge.a,at),axis.direction)).sort((a,b)=>a-b);
        return Math.max(from,axis.length-to)>1.3*unit;
    });
}

export function columnSides(column) {
    const angle=column.rotation*Math.PI/180, half=column.columnWidth/2;
    const axis={x:Math.cos(angle),y:Math.sin(angle)}, normal={x:-axis.y,y:axis.x};
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>point(point(column.a,axis,x*half),normal,y*half));
    return corners.map((a,i)=>({a,b:corners[(i+1)%4]}));
}

function wallJunction(edge,end,other,tolerance) {
    const determinant=cross(edge.direction,other.direction), at=edge[end];
    if (Math.abs(determinant)<.38) return null;
    const delta=vector(at,other.a);
    const t=cross(delta,other.direction)/determinant;
    const u=cross(delta,edge.direction)/determinant;
    if (Math.abs(t)>tolerance+(other.thickness??0)/2||u< -tolerance*.75||u>other.length+tolerance*.75) return null;
    return {at:point(at,edge.direction,t),gap:Math.abs(t),outside:u<0?'a':u>other.length?'b':null};
}

function alignedJunction(edge,end,other,tolerance) {
    if (Math.abs(dot(edge.direction,other.direction))<.999) return null;
    const at=edge[end], sign=end==='a'?-1:1;
    const peer=dot(edge.direction,other.direction)*sign>0?'a':'b';
    const delta=vector(at,other[peer]);
    const gap=distance(at,other[peer]);
    if (gap>tolerance||dot(delta,edge.direction)*sign<0||Math.abs(cross(delta,edge.direction))>tolerance*.17) return null;
    return {at:point(at,delta,.5),gap,outside:peer};
}

function repairedEnds(edges,columns,openings,unit) {
    const sides=columns.flatMap(columnSides).map(side=>({...side,...frame(side.a,side.b)}));
    const axes=edges.map(edge=>({...edge,...frame(edge.a,edge.b)}));
    const targets=[...axes,...sides];
    const tolerance=.58*unit;
    return axes.map((edge,index)=>{
        const ends={};
        for (const end of ['a','b']) {
            let best;
            for (const other of targets) {
                if (other===edge) continue;
                const match=wallJunction(edge,end,other,tolerance)||
                    (other.thickness!=null&&alignedJunction(edge,end,other,tolerance));
                if (!match||match.outside&&other.thickness==null) continue;
                if (match.outside&&!wallJunction(other,match.outside,edge,tolerance)&&
                    !alignedJunction(other,match.outside,edge,tolerance)) continue;
                if (match.gap>Math.min(edge.length*.18,1.9*unit)) continue;
                const connector={a:edge[end],b:match.at};
                if (match.gap>.005*unit&&openings.some(opening=>spansOpening(connector,opening,.38*unit))) continue;
                const score=match.gap+(match.outside ? .18*unit : 0);
                if (!best||score<best.score) best={...match,score};
            }
            if (best&&best.gap>.005*unit) ends[end]=best.at;
        }
        return {...edges[index],...ends};
    });
}

export function areaOf(face) {
    return face.reduce((sum,p,i)=>sum+cross(p,face[(i+1)%face.length]),0)/2;
}

export function openingLinks(openings,edges,unit) {
    const joins=[];
    for (const opening of openings) {
        if (opening.suggested) continue;
        joins.push(opening);
        const axis=frame(opening.a,opening.b);
        for (const at of [opening.a,opening.b]) {
            let nearest=.58*unit, best;
            for (const edge of edges) {
                const wall=frame(edge.a,edge.b);
                const hit=projectOntoEdge(at,edge);
                const parallel=Math.abs(dot(axis.direction,wall.direction))>=.97;
                if (!parallel&&hit.distance>.26*unit) continue;
                const distance=Math.max(0,hit.distance-(edge.half??(edge.thickness??0)/2));
                if (distance>=nearest||hit.distance>1.8*unit) continue;
                nearest=distance;
                best=point(edge.a,wall.direction,hit.offset);
            }
            if (best) joins.push({a:at,b:best});
        }
    }
    return joins;
}

export function recoverPdfRooms(paths,walls,columns,openings,bridges,scale,limit) {
    const unit=1/scale;
    const solid=walls.map(wall=>({...wall,...frame(wall.a,wall.b)}));
    const overlapsWall=edge=>solid.some(wall=>(wall.thickness||0)>0&&
        Math.abs(dot(frame(edge.a,edge.b).direction,wall.direction))>.997&&
        [edge.a,edge.b].every(at=>projectOntoEdge(at,wall).distance<wall.thickness/2+.19*unit));
    const candidates=paths.map(path=>straightEdge(path,unit)).filter(edge=>edge&&!overlapsWall(edge)&&wallEvidence(edge,openings,unit))
        .sort((a,b)=>distance(b.a,b.b)-distance(a.a,a.b)).slice(0,950);
    const usableBridges=bridges.filter(path=>!openings.some(opening=>spansOpening({a:path.points[0],b:path.points[1]},opening,.55*unit)));
    const connections=usableBridges.map(path=>({a:path.points[0],b:path.points[1],thickness:0,path}));
    const joined=repairedEnds([...walls,...candidates],columns,openings,unit);
    const sides=columns.flatMap(columnSides);
    const outlines=[...joined,...connections,...sides,...openingLinks(openings,joined,unit)];
    const faces=enclosedFaces(outlines).filter(face=>areaOf(face)>19*unit*unit);
    const removed=new Set(), accepted=[];
    const possible=[...joined.slice(walls.length),...connections], measuredEdges=[...candidates,...connections];
    for (const [i,edge] of possible.entries()) {
        if (accepted.length>=limit) break;
        const {direction,normal,length}=frame(edge.a,edge.b);
        const onRoom=[.22,.5,.78].some(fraction=>{
            const mid=point(edge.a,direction,length*fraction);
            const left=point(mid,normal,.22*unit), right=point(mid,normal,-.22*unit);
            return faces.some(face=>containsPoint(face,left)!==containsPoint(face,right));
        });
        if (!onRoom) continue;
        accepted.push(measuredEdges[i]);
        removed.add(edge.path);
    }
    const measured=[...walls,...accepted];
    const final=repairedEnds(measured,columns,openings,unit);
    const junctions=final.filter((wall,i)=>wall.a!==measured[i].a||wall.b!==measured[i].b).length;
    const recovered=final.map(({path,...wall})=>wall);
    return {walls:recovered,removed,bridges:usableBridges.filter(path=>!removed.has(path)),junctions};
}
