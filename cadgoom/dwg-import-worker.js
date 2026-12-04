// SPDX-License-Identifier: GPL-3.0-or-later
// Browser-local DWG to DXF conversion. See vendor/libredwg/SOURCE.txt.
import createModule from './vendor/libredwg/libredwg-web.js';

self.onmessage=async({data})=>{
    try {
        if (!(data.buffer instanceof ArrayBuffer)||data.buffer.byteLength>64*1024*1024) throw Error('Neplatný vstup DWG.');
        const response=await fetch(new URL('./vendor/libredwg/libredwg-web.wasm',import.meta.url));
        if (!response.ok) throw Error('Převodník DWG nelze načíst.');
        const module=await createModule({wasmBinary:new Uint8Array(await response.arrayBuffer()),print:()=>{},printErr:()=>{}});
        module.FS.writeFile('/input.dwg',new Uint8Array(data.buffer));
        const code=module.dwg_write_dxf('/input.dwg','/output.dxf');
        if (code<0||code>=128) throw Error(`Převod DWG selhal (${code}).`);
        const bytes=module.FS.readFile('/output.dxf').slice();
        const decoder=new TextDecoder();
        const start=decoder.decode(bytes.subarray(0,128)), end=decoder.decode(bytes.subarray(-128));
        if (!/\bSECTION\b/.test(start)||!/\bEOF\s*$/.test(end)) throw Error('Výstup převodníku DWG je neplatný.');
        self.postMessage({warning:code||null,buffer:bytes.buffer},[bytes.buffer]);
    } catch (error) { self.postMessage({error:String(error.message||error).slice(0,240)}); }
};
