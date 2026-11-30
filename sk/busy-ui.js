// Shared whale for asynchronous preparation; each operation owns its own token.
(() => {
    const scopes=new Map();
    let whale;

    function syncWhale() {
        const body = document.body;
        const active = [...scopes.keys()].filter(node => node.isConnected);
        const topDialog = active.findLast(node => node.matches('dialog[open]'));
        if (!active.length) {
            whale?.remove();
            return;
        }
        if (!whale) {
            whale=document.createElement('div');
            whale.className='goom-busy-whale';
            whale.setAttribute('role','status');
            whale.setAttribute('aria-label',tr('Zpracování…'));
            whale.innerHTML='<span class="busy-whale-mark"><img src="Logo.png" alt=""></span>';
        }
        const scope = topDialog || body;
        whale.toggleAttribute('data-blocking', scopes.has(body) || active.some(node => node.id === 'welcomeModal'));
        if (whale.parentElement !== scope) scope.append(whale);
    }

    window.startGoomBusy=(scope=document.body)=>{
        let entry=scopes.get(scope);
        if(!entry){entry={count:0,previousBusy:scope.getAttribute('aria-busy')};scopes.set(scope,entry);}
        entry.count++;
        scope.setAttribute('aria-busy','true');
        syncWhale();
        let ended=false;
        return ()=>{
            if(ended)return;
            ended=true;
            if(--entry.count!==0)return;
            scopes.delete(scope);
            if(entry.previousBusy===null)scope.removeAttribute('aria-busy');
            else scope.setAttribute('aria-busy',entry.previousBusy);
            syncWhale();
        };
    };
    window.goomBusyPaint = () => new Promise(resolve => {
            const timeout = setTimeout(resolve, 120);
            requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(timeout); resolve(); }));
        });
    window.withGoomBusy = async operation => {
        const end = window.startGoomBusy();
        const started = performance.now();
        try {
            if (!document.hidden) await window.goomBusyPaint();
            return await operation();
        } finally {
            const remaining = 220 - (performance.now() - started);
            if (remaining > 0 && !document.hidden) await new Promise(resolve => setTimeout(resolve, remaining));
            end();
        }
    };
})();
