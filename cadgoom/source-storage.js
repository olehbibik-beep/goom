export const SOURCE_FILE_LIMIT=24*1024*1024;
const fallback=new Map();
let database;

function openDatabase() {
    database ||= new Promise((resolve,reject)=>{
        const request=indexedDB.open('goom-cadgoom-originals',1);
        request.onupgradeneeded=()=>request.result.createObjectStore('files');
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>reject(request.error);
        request.onblocked=()=>reject(Error('Original storage is unavailable.'));
    });
    return database;
}

export async function storeOriginal(id,blob) {
    try {
        const db=await openDatabase();
        await new Promise((resolve,reject)=>{
            const write=db.transaction('files','readwrite');
            write.objectStore('files').put(blob,id);
            write.oncomplete=resolve;
            write.onabort=write.onerror=()=>reject(write.error);
        });
    } catch { fallback.set(id,blob); }
}

export async function loadOriginal(id) {
    if (fallback.has(id)) return fallback.get(id);
    try {
        const db=await openDatabase();
        return await new Promise((resolve,reject)=>{
            const request=db.transaction('files','readonly').objectStore('files').get(id);
            request.onsuccess=()=>resolve(request.result||null);
            request.onerror=()=>reject(request.error);
        });
    } catch { return null; }
}

export function originalDataUrl(blob) {
    return new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=()=>reject(reader.error);
        reader.readAsDataURL(blob);
    });
}

export function originalFromDataUrl(data,type) {
    if (typeof data!=='string' || data.length>Math.ceil(SOURCE_FILE_LIMIT*4/3)+128) throw Error('Neplatná předloha.');
    const comma=data.indexOf(',');
    const header=data.slice(0,comma);
    const pattern=type==='pdf'?/^data:application\/pdf;base64$/:type==='cad'
        ? /^data:application\/vnd\.goom\.cad-reference\+json;base64$/:/^data:image\/(?:png|jpeg|webp|bmp|gif);base64$/;
    if (comma<0 || !pattern.test(header)) throw Error('Neplatný formát předlohy.');
    const binary=atob(data.slice(comma+1));
    if (binary.length>SOURCE_FILE_LIMIT) throw Error('Předloha je příliš velká.');
    const bytes=new Uint8Array(binary.length);
    for (let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
    return new Blob([bytes],{type:header.slice(5,-7)});
}
