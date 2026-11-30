// Shared dialog and welcome interactions.
(() => {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

    const roots = [...document.querySelectorAll('.modal, .app-dialog-backdrop, #overviewScreen')];
    function sync(root) {
        const open = !root.hidden && (root.classList.contains('app-dialog-backdrop')
            ? root.style.display !== 'none' : ['flex','block','grid'].includes(root.style.display));
        const state = String(open);
        if (root.dataset.modalOpen === state) return;
        root.dataset.modalOpen = state;
        if (open) window.clearGoomTooltips?.();
    }
    roots.forEach(root => { root.classList.add('motion-surface'); sync(root); });
    let contentAnimation;
    const welcomeContent = document.querySelector('.welcome-step-content');
    const welcomeFrame = welcomeContent.parentElement;
    const welcomeScroll = welcomeFrame.querySelector('.welcome-scroll');
    if (welcomeScroll) {
        const scrollLabels = {
            cs:'Posun formuláře', en:'Scroll form', de:'Formular scrollen', ru:'Прокрутка формы', pl:'Przewijanie formularza'
        };
        const updateScrollLabel = () => welcomeScroll.setAttribute('aria-label', scrollLabels[document.documentElement.lang] || scrollLabels.cs);
        const updateScroll = () => {
            const max = welcomeContent.scrollHeight - welcomeContent.clientHeight;
            welcomeScroll.hidden = max < 2 || welcomeContent.clientHeight < 22;
            welcomeScroll.max = Math.max(1,max);
            welcomeScroll.value = welcomeContent.scrollTop;
        };
        welcomeFrame.dataset.compactScroll = '';
        welcomeContent.addEventListener('scroll',updateScroll,{passive:true});
        welcomeScroll.addEventListener('input', () => { welcomeContent.scrollTop = welcomeScroll.valueAsNumber; });
        const observer = new ResizeObserver(updateScroll);
        observer.observe(welcomeContent);
        for (const child of welcomeContent.children) observer.observe(child);
        window.addEventListener('goom-language-changed',updateScrollLabel);
        updateScrollLabel();
        updateScroll();
    }
    function fadeWelcomeContent() {
        if (reducedMotion.matches || document.getElementById('welcomeModal').dataset.modalOpen !== 'true') return;
        const from = contentAnimation?.playState === 'running' ? Number(getComputedStyle(welcomeContent).opacity) : .25;
        contentAnimation?.cancel();
        contentAnimation = welcomeContent.animate([{ opacity: from }, { opacity: 1 }], {
            duration: 180, easing: 'cubic-bezier(.22,.61,.36,1)'
        });
    }
    new MutationObserver(records => {
        let welcomeChanged = false;
        for (const record of records) {
            if (roots.includes(record.target)) sync(record.target);
            if ((record.target.id === 'welcomeModal' && record.attributeName === 'data-step')
                || (record.target.id === 'emailAuthForm' && record.attributeName === 'data-mode')) welcomeChanged = true;
        }
        if (welcomeChanged) fadeWelcomeContent();
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['style','hidden','data-step','data-mode'] });
    const welcome = document.getElementById('welcomeModal');
    const image = welcome.querySelector('.welcome-art-space img');
    async function revealImage() {
        try { await image.decode(); } catch { /* Keep account controls available if artwork cannot load. */ }
        welcome.classList.remove('is-art-loading');
    }
    if (image.complete) revealImage();
    else { image.addEventListener('load', revealImage, { once: true }); image.addEventListener('error', revealImage, { once: true }); }

    window.dismissGoomPopup = popup => {
        if (reducedMotion.matches) { popup.remove(); return; }
        const ghost = popup.cloneNode(true);
        ghost.removeAttribute('id'); ghost.removeAttribute('role'); ghost.setAttribute('aria-hidden', 'true');
        ghost.querySelectorAll('[id], [role]').forEach(element => { element.removeAttribute('id'); element.removeAttribute('role'); });
        ghost.classList.add('popup-closing');
        popup.remove(); document.body.appendChild(ghost);
        ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease-out' }).finished.catch(() => {}).finally(() => ghost.remove());
    };
    reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) contentAnimation?.cancel(); });
})();

// Standard editor dialogs share the same left close button and right aligned title.
(() => {
    const projectMenu = document.getElementById('mainMenuModal');
    const labelProjectMenu = () => projectMenu.setAttribute('aria-label',tr('Nabídka'));
    labelProjectMenu();
    window.addEventListener('goom-language-changed',labelProjectMenu);
    function normalize(){
        document.querySelectorAll('.modal-content:not(.welcome-card,[data-simple-dialog]),.app-dialog-card:not([data-simple-dialog])').forEach(card=>{
            if(card.dataset.dialogStyled)return;const root=card.closest('.modal,.app-dialog-backdrop,dialog');if(!root)return;card.dataset.dialogStyled='true';
            let title=card.querySelector('.modal-title,h2,.app-dialog-title');
            if(!title){title=document.createElement('h2');title.textContent=tr('Nabídka');card.prepend(title);}
            let close=[...card.querySelectorAll('button')].find(b=>/(?:Close|Cancel)$/.test(b.id)||b.classList.contains('icon-editor-close'));
            let heading;
            if(title.querySelector('button')&&title.querySelector('span')){heading=title;title=title.querySelector('span');}
            else if(title.parentElement!==card&&title.parentElement!==root&&title.parentElement.contains(close)&&!title.parentElement.matches('form'))heading=title.parentElement;
            else {heading=document.createElement('div');title.before(heading);heading.append(title);}
            heading.classList.add('goom-dialog-heading');title.classList.add('goom-dialog-title');
            if(!close){close=document.createElement('button');close.type='button';
                close.onclick=()=>{if(root.id==='appDialog'){window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));}else if(root instanceof HTMLDialogElement)root.close();else root.style.display='none';};
            }
            close.classList.add('goom-dialog-close');close.textContent='×';close.setAttribute('aria-label',tr('Zavřít'));close.setAttribute('title',tr('Zavřít'));heading.prepend(close);
        });
    }
    normalize();let queued=false;
    new MutationObserver(()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;normalize();});}).observe(document.body,{childList:true,subtree:true});
})();
