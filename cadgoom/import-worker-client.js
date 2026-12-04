export function runImportWorker(url,message,transfer,label,timeout=90000) {
    return new Promise((resolve,reject)=>{
        const worker=new Worker(url,{type:'module'});
        function finish(error,result) {
            clearTimeout(timer);
            worker.terminate();
            if (error) reject(Error(error));
            else resolve(result);
        }
        const timer=setTimeout(()=>finish(`${label}: vypršel čas zpracování.`),timeout);
        worker.onmessage=({data})=>finish(data.error,data);
        worker.onerror=()=>finish(`${label}: modul se nepodařilo spustit.`);
        worker.onmessageerror=()=>finish(`${label}: výsledek nelze přečíst.`);
        try { worker.postMessage(message,transfer); } catch { finish(`${label}: soubor nelze zpracovat.`); }
    });
}
