import {addPath, newDrawing} from './import-geometry.js?v=18';
import {isChromatic} from './import-ink.js?v=19';

function maskInk({pixels,width,height,separateColor,coverage}) {
    const gray=new Uint8Array(width*height), counts=new Uint32Array(256);
    const chroma=separateColor?new Uint8Array(gray.length):null;
    for (let i=0;i<gray.length;i++) {
        const offset=i*4;
        const red=pixels[offset],green=pixels[offset+1],blue=pixels[offset+2];
        const opacity=pixels[offset+3]/255;
        const value=(red*77+green*150+blue*29)/256;
        gray[i]=255+(value-255)*opacity;
        if (chroma) {
            const spread=(Math.max(red,green,blue)-Math.min(red,green,blue))*opacity;
            chroma[i]=spread>=12?Math.round(spread):0;
        }
        counts[gray[i]]++;
    }
    let middle=0,sum=0;
    while (middle<255 && (sum+=counts[middle])<gray.length*.5) middle++;
    if (middle<110) for (let i=0;i<gray.length;i++) gray[i]=255-gray[i];
    const stride=width+1,total=new Uint32Array(stride*(height+1));
    for (let y=0;y<height;y++) {
        let row=0;
        for (let x=0;x<width;x++) total[(y+1)*stride+x+1]=total[y*stride+x+1]+(row+=gray[y*width+x]);
    }
    const ink=new Uint8Array(gray.length);
    const structure=separateColor&&new Uint8Array(gray.length);
    const tinted=separateColor&&new Uint8Array(gray.length);
    let colors;
    const radius=Math.max(7,Math.round(Math.max(width,height)/65));
    for (let y=2;y<height-2;y++) {
        const top=Math.max(0,y-radius),bottom=Math.min(height,y+radius+1);
        for (let x=2;x<width-2;x++) {
            const left=Math.max(0,x-radius),right=Math.min(width,x+radius+1);
            const local=(total[bottom*stride+right]-total[top*stride+right]-total[bottom*stride+left]+total[top*stride+left])
                /((bottom-top)*(right-left));
            const index=y*width+x;
            const dark=gray[index]+Math.max(10,local*.055)<local;
            const saturation=chroma?.[index]||0;
            if (tinted&&dark&&saturation<=105&&gray[index]<local-24) tinted[index]=1;
            if (saturation>=28 || saturation>=12 && (chroma[index-1]>=28||chroma[index+1]>=28||
                chroma[index-width]>=28||chroma[index+width]>=28)) {
                if ((dark||saturation>=45&&gray[index]+3<local)&&!(coverage?.[index]&2)) {
                    colors??=new Uint8Array(gray.length);
                    colors[index]=1;
                }
            } else if (dark) {
                if (!(coverage?.[index]&1)) ink[index]=1;
                if (structure) structure[index]=1;
            }
        }
    }
    return {ink,colors,structure,tinted};
}

function straightRuns(ink,width,height,long=false) {
    const size=Math.max(width,height);
    const minimum=Math.max(18,Math.round(size*(long?.033:.004)));
    const radius=Math.max(5,Math.round(size*.00125));
    const paths=[];
    for (const horizontal of [true,false]) {
        const [length,rows]=horizontal?[width,height]:[height,width];
        const at=(column,row)=>horizontal?row*width+column:column*width+row;
        const point=(column,row)=>horizontal?{x:column,y:row}:{x:row,y:column};
        let last=[];
        for (let row=0;row<rows;row++) {
            const current=[];
            let start=0,end=-2;
            function finish() {
                if (end-start+1<minimum) return;
                if (row>=radius&&row<rows-radius&&[.25,.5,.75].every(fraction=>{
                    const column=Math.round(start+(end-start)*fraction);
                    return ink[at(column,row-radius)]&&ink[at(column,row+radius)];
                })) return;
                const match=last.find(run=>Math.abs(run.start-start)<=3&&Math.abs(run.end-end)<=3);
                current.push(match?{...match,last:row}:{start,end,first:row,last:row});
            }
            for (let column=0;column<length;column++) {
                if (!ink[at(column,row)]) continue;
                if (column-end>2) {finish();start=column;}
                end=column;
            }
            finish();
            for (const run of last) {
                if (current.some(item=>item.first===run.first&&item.start===run.start&&item.end===run.end)) continue;
                const center=(run.first+run.last)/2;
                paths.push({points:[point(run.start,center),point(run.end,center)],closed:false,structural:true});
            }
            last=current;
        }
    }
    return paths.sort((a,b)=>Math.hypot(b.points[1].x-b.points[0].x,b.points[1].y-b.points[0].y)-
        Math.hypot(a.points[1].x-a.points[0].x,a.points[1].y-a.points[0].y)).slice(0,long?500:1600);
}

function measuredInk(points,pixels,width) {
    let ink='#808080', strongest=0;
    const step=Math.max(1,Math.floor(points.length/40));
    for (let i=0;i<points.length;i+=step) {
        const {x,y}=points[i], offset=(y*width+x)*4;
        const opacity=pixels[offset+3]/255;
        const rgb=[0,1,2].map(channel=>Math.round(255+(pixels[offset+channel]-255)*opacity));
        if (!isChromatic(...rgb)) continue;
        const strength=Math.max(...rgb)-Math.min(...rgb);
        if (strength<=strongest) continue;
        strongest=strength;
        ink='#'+rgb.map(channel=>channel.toString(16).padStart(2,'0')).join('');
    }
    return ink;
}

function thin(ink,width,height) {
    const neighbors=[-width,1-width,1,width+1,width,width-1,-1,-width-1];
    const marks=[];
    for (let pass=0;pass<40;pass++) {
        let changed=false;
        for (let stage=0;stage<2;stage++) {
            for (let p=width+1;p<width*(height-1)-1;p++) {
                if (!ink[p]) continue;
                let count=0,runs=0;
                let prev=ink[p+neighbors[7]];
                for (const step of neighbors) {
                    const next=ink[p+step];
                    count+=next;
                    if (!prev&&next) runs++;
                    prev=next;
                }
                if (count<2||count>6||runs!==1) continue;
                const n=ink[p-width],e=ink[p+1],s=ink[p+width],w=ink[p-1];
                if (stage?(n*e*w||n*s*w):(n*e*s||e*s*w)) continue;
                marks.push(p);
            }
            if (marks.length) changed=true;
            for (const p of marks) ink[p]=0;
            marks.length=0;
        }
        if (!changed) break;
    }
}

function simplify(points) {
    const keep=new Uint8Array(points.length);
    keep[0]=keep[points.length-1]=1;
    const ranges=[[0,points.length-1]];
    for (let i=0;i<ranges.length;i++) {
        const [lo,hi]=ranges[i],a=points[lo],b=points[hi];
        const dx=b.x-a.x,dy=b.y-a.y,span=dx*dx+dy*dy;
        let score=1.35**2,index;
        for (let j=lo+1;j<hi;j++) {
            const x=points[j].x-a.x,y=points[j].y-a.y;
            const t=span?Math.max(0,Math.min(1,(x*dx+y*dy)/span)):0;
            const gap=(x-dx*t)**2+(y-dy*t)**2;
            if (gap>score) { index=j;score=gap; }
        }
        if (index) { keep[index]=1;ranges.push([lo,index],[index,hi]); }
    }
    return points.filter((_,i)=>keep[i]);
}

function squareOffPaths(paths,width) {
    const key=p=>p.y*width+p.x;
    const x=new Map(), y=new Map();
    function link(groups,first,last,axis) {
        const a=key(first), b=key(last);
        const left=groups.get(a), right=groups.get(b);
        const group=new Map([...(left||[[a,first[axis]]]),...(right||[[b,last[axis]]])]);
        const values=[...group.values()];
        if (Math.max(...values)-Math.min(...values)>2) return;
        for (const id of group.keys()) groups.set(id,group);
    }
    for (const {points} of paths) {
        if (points.length!==2) continue;
        const [a,b]=points;
        const dx=Math.abs(b.x-a.x),dy=Math.abs(b.y-a.y);
        if (dx>=20&&dy<=Math.min(2,dx*.02)) link(y,a,b,'y');
        if (dy>=20&&dx<=Math.min(2,dy*.02)) link(x,a,b,'x');
    }
    for (const groups of [x,y]) {
        for (const group of new Set(groups.values())) {
            const average=[...group.values()].reduce((sum,value)=>sum+value,0)/group.size;
            for (const id of group.keys()) groups.set(id,average);
        }
    }
    for (const path of paths) {
        path.points=path.points.map(p=>({x:x.get(key(p))??p.x,y:y.get(key(p))??p.y}));
    }
}

function pathsFromSkeleton(ink,width,height,pixels=null) {
    const steps=[1,1+width,width,width-1,-1,-1-width,-width,1-width];
    const links=new Uint8Array(ink.length), degree=new Uint8Array(ink.length);
    const visited=new Uint8Array(ink.length), drawing=newDrawing();
    for (let p=width+1;p<width*(height-1)-1;p++) {
        if (!ink[p]) continue;
        for (let i=0;i<8;i++) {
            if (!ink[p+steps[i]]) continue;
            if (i%2 && (ink[p+steps[i-1]]||ink[p+steps[(i+1)%8]])) continue;
            links[p]|=1<<i;
            degree[p]++;
        }
    }
    const point=p=>({x:p%width,y:Math.floor(p/width)});
    const minLength=Math.max(5,Math.round(Math.max(width,height)*.0015));
    function walk(first,dir) {
        let at=first;
        const points=[point(at)];
        for (;;) {
            const to=at+steps[dir];
            visited[at]|=1<<dir;
            visited[to]|=1<<((dir+4)%8);
            points.push(point(to));
            at=to;
            if (at===first||degree[at]!==2) break;
            const pending=links[at]&~visited[at];
            if (!pending) break;
            dir=31-Math.clz32(pending&-pending);
        }
        if (points.length>=minLength) addPath(drawing,simplify(points),at===first,null,pixels?measuredInk(points,pixels,width):null);
    }
    for (const junctions of [true,false]) {
        for (let p=0;p<ink.length;p++) {
            if (!links[p] || (degree[p]!==2)!==junctions) continue;
            for (let dir=0;dir<8;dir++) if ((links[p]&~visited[p])&(1<<dir)) walk(p,dir);
        }
    }
    if (height<5) return newDrawing();
    if (!pixels) squareOffPaths(drawing.paths,width);
    return drawing;
}

self.onmessage=({data})=>{
    try {
        const {ink,colors,structure,tinted}=maskInk(data);
        thin(ink,data.width,data.height);
        const drawing=pathsFromSkeleton(ink,data.width,data.height);
        if (structure) drawing.straight=straightRuns(structure,data.width,data.height);
        if (tinted) drawing.tinted=straightRuns(tinted,data.width,data.height,true);
        if (colors) {
            thin(colors,data.width,data.height);
            const layer=pathsFromSkeleton(colors,data.width,data.height,data.pixels);
            for (const warning of layer.warnings) drawing.warnings.add(warning);
            drawing.paths.push(...layer.paths.map(path=>({...path,colorLayer:true})));
        }
        self.postMessage(drawing);
    } catch { self.postMessage({error:'Rozpoznání čar se nepodařilo.'}); }
};
