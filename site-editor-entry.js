(() => {
    let account, destination, generation=0;
    const dialog=document.getElementById('voteLogin');
    function cancelLaunch(){destination=null;generation++;}
    async function launch(){
        const target=destination,ticket=++generation;
        if(!target)return;
        try{
            const user=await window.ensureGoomSiteAccount();
            if(ticket!==generation||destination!==target)return;
            if(user){destination=null;location.assign(target);}
            else window.openGoomSiteLogin();
        }catch{
            if(ticket!==generation)return;
            window.openGoomSiteLogin();
            document.getElementById('voteLoginStatus').textContent=({cs:'Přihlášení nelze ověřit. Zkuste to znovu.',
                en:'Unable to verify sign-in. Please try again.',de:'Die Anmeldung konnte nicht geprüft werden. Versuchen Sie es erneut.',
                ru:'Не удалось проверить вход. Попробуйте снова.',pl:'Nie można zweryfikować logowania. Spróbuj ponownie.'})[document.documentElement.lang]||'Přihlášení nelze ověřit. Zkuste to znovu.';
        }
    }
    window.observeGoomSiteAccount(user=>{account=user;if(user&&destination)void launch();});
    dialog.addEventListener('cancel',cancelLaunch);
    dialog.addEventListener('close',()=>{if(!account)cancelLaunch();});
    dialog.addEventListener('click',event=>{
        if(event.target!==dialog)return;
        const box=dialog.getBoundingClientRect();
        if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)cancelLaunch();
    });
    document.addEventListener('click',event=>{
        const link=event.target.closest('a[href]');
        if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
        const url=new URL(link.href,location.href);
        if(url.origin!==location.origin||!/^\/cadgoom(?:\/(?:index\.html)?)?$/.test(url.pathname))return;
        event.preventDefault();
        destination=url.href;
        void launch();
    });
})();
