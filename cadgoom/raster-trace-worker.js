import {addPath, newDrawing} from './import-geometry.js?v=11';

function maskInk({pixels,width,height}) {
    const gray=new Uint8Array(width*height), counts=new Uint32Array(256);
    for (let i=0;i<gray.length;i++) {
        let value=(pixels[i*4]*77+pixels[i*4+1]*150+pixels[i*4+2]*29)/256;
        value=255+(value-255)*pixels[i*4+3]/255;
        gray[i]=value;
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
    const radius=Math.max(7,Math.round(Math.max(width,height)/65));
    for (let y=2;y<height-2;y++) {
        const top=Math.max(0,y-radius),bottom=Math.min(height,y+radius+1);
        for (let x=2;x<width-2;x++) {
            const left=Math.max(0,x-radius),right=Math.min(width,x+radius+1);
            const local=(total[bottom*stride+right]-total[top*stride+right]-total[bottom*stride+left]+total[top*stride+left])
                /((bottom-top)*(right-left));
            ink[y*width+x]=gray[y*width+x]+Math.max(14,local*.08)<local?1:0;
        }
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

function pathsFromSkeleton(ink,width,height) {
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
    const minLength=Math.max(10,Math.round(Math.max(width,height)*.008));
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
        if (points.length>=minLength) addPath(drawing,simplify(points),at===first);
    }
    for (const junctions of [true,false]) {
        for (let p=0;p<ink.length;p++) {
            if (!links[p] || (degree[p]!==2)!==junctions) continue;
            for (let dir=0;dir<8;dir++) if ((links[p]&~visited[p])&(1<<dir)) walk(p,dir);
        }
    }
    if (height<5) return newDrawing();
    return drawing;
}

self.onmessage=({data})=>{
    try {
        const ink=maskInk(data);
        thin(ink,data.width,data.height);
        self.postMessage(pathsFromSkeleton(ink,data.width,data.height));
    } catch { self.postMessage({error:'Rozpoznání čar se nepodařilo.'}); }
};
