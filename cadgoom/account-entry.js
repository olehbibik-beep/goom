(() => {
    const entry=document.getElementById('account-entry'),button=document.getElementById('enter-cadgoom');
    const status=document.getElementById('entry-status');
    const parts=[...document.querySelectorAll('[data-editor-part]')];
    let account=null,generation=0,editorLoading,attempt=0;
    window.isCadgoomAuthenticated=()=>Boolean(account);
    function lock(){
        account=null;
        for(const part of parts){part.hidden=true;part.inert=true;}
        for(const dialog of document.querySelectorAll('dialog[open]:not(#voteLogin)'))dialog.close();
        entry.hidden=false;
    }
    async function verify(){
        const ticket=++generation;
        lock();button.disabled=true;status.textContent='Ověřování přihlášení…';
        try{
            const user=await window.ensureGoomSiteAccount();
            if(ticket!==generation)return;
            if(!user){status.textContent='';button.textContent='Přihlásit se';window.openGoomSiteLogin();return;}
            account=user;
            status.textContent='Otevírání CADGOOM…';
            editorLoading||=import('./editor.js?v=28&attempt='+attempt++).catch(error=>{editorLoading=null;throw error;});
            await editorLoading;
            if(ticket!==generation)return;
            for(const part of parts){part.hidden=false;part.inert=false;}
            entry.hidden=true;
            document.getElementById('plan').focus({preventScroll:true});
        }catch{
            if(ticket!==generation)return;
            lock();status.textContent='Přihlášení nebo spuštění se nezdařilo. Zkuste to znovu.';button.textContent='Zkusit znovu';
        }finally{if(ticket===generation)button.disabled=false;}
    }
    button.addEventListener('click',()=>{
        if(button.textContent==='Zkusit znovu')void verify();
        else window.openGoomSiteLogin();
    });
    window.observeGoomSiteAccount(()=>void verify());
    void verify();
})();
