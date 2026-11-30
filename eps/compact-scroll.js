(() => {
    const editor = Boolean(document.getElementById('welcomeStepContent'));
    const selector = editor
        ? '.modal-content:not(.welcome-card), .app-dialog-card, .ui-select-popup, #cloudProjectsList, .icon-editor-shape-list, .overview-floor-details, #satelliteSearchResults, .sliding-row-container.open'
        : 'dialog';
    const root = document.scrollingElement;
    const active = new Map();
    const labels = { cs:'Svislý posun', en:'Vertical scroll', de:'Vertikal scrollen', ru:'Вертикальная прокрутка', pl:'Przewijanie pionowe' };
    const style = document.createElement('style');
    style.textContent = `
        [data-goom-compact-scroll] { scrollbar-width:none!important; }
        [data-goom-compact-scroll]::-webkit-scrollbar { display:none!important; }
        input.goom-compact-scroll {
            appearance:none; position:fixed; z-index:700; writing-mode:vertical-lr; direction:ltr;
            margin:0; padding:0; width:10px; border:0; background:transparent; cursor:ns-resize;
        }
        .goom-compact-scroll::-webkit-slider-runnable-track { width:4px; height:100%; background:transparent; }
        .goom-compact-scroll::-moz-range-track { width:4px; background:transparent; }
        .goom-compact-scroll::-webkit-slider-thumb {
            appearance:none; width:4px; height:22px; border-radius:999px;
            background:#e7ebedb8; box-shadow:0 0 0 1px #13171859;
        }
        .goom-compact-scroll::-moz-range-thumb {
            width:4px; height:22px; border:0; border-radius:999px;
            background:#e7ebedb8; box-shadow:0 0 0 1px #13171859;
        }
        .goom-compact-scroll:focus-visible { outline:1px solid #e7ebedb8; outline-offset:1px; }
    `;
    document.head.append(style);

    function attach(scroller) {
        const range = document.createElement('input');
        range.className = 'goom-compact-scroll';
        range.type = 'range';
        range.min = '0';
        range.step = 'any';
        range.setAttribute('aria-orientation','vertical');
        if (scroller.id) range.setAttribute('aria-controls',scroller.id);
        const parent = scroller.closest('dialog, .modal, .app-dialog-backdrop') || document.body;
        if (scroller.matches('.ui-select-popup')) range.style.zIndex = Number(getComputedStyle(scroller).zIndex) + 1;
        parent.append(range);
        scroller.dataset.goomCompactScroll = '';
        range.addEventListener('input', () => { scroller.scrollTop = range.valueAsNumber; });
        active.set(scroller,range);
    }

    let frame;
    function queue() {
        frame ||= requestAnimationFrame(() => {
            frame = undefined;
            const candidates = [...document.querySelectorAll(selector)];
            if (!editor) candidates.push(root);
            for (const scroller of candidates) {
                if (!active.has(scroller) && scroller.clientHeight >= 32 && scroller.scrollHeight - scroller.clientHeight > 1 &&
                    (scroller === root || /^(auto|scroll)$/.test(getComputedStyle(scroller).overflowY))) attach(scroller);
            }
            for (const [scroller,range] of active) {
                const max = scroller.scrollHeight - scroller.clientHeight;
                if (!scroller.isConnected || max < 2 || scroller.clientHeight < 32) {
                    range.remove();
                    delete scroller.dataset.goomCompactScroll;
                    active.delete(scroller);
                    continue;
                }
                const rect = scroller.getBoundingClientRect();
                const top = scroller === root ? 3 : Math.max(0,rect.top + 3);
                const bottom = scroller === root ? innerHeight - 3 : Math.min(innerHeight,rect.bottom - 3);
                range.hidden = bottom - top < 26;
                range.style.top = `${top}px`;
                range.style.left = `${(scroller === root ? innerWidth : rect.right) - 10}px`;
                range.style.height = `${Math.max(0,bottom - top)}px`;
                range.max = max;
                range.value = scroller.scrollTop;
                range.setAttribute('aria-label',labels[document.documentElement.lang] || labels.cs);
            }
        });
    }

    const observer = new ResizeObserver(queue);
    observer.observe(document.body);
    const surfaces = '.modal,.app-dialog-backdrop,#overviewScreen,dialog';
    const mutation = new MutationObserver(records => {
        if (records.some(({target,type}) => target === document.documentElement ||
            (!target.matches?.('.goom-compact-scroll') && (!editor || target.closest?.(`${surfaces},${selector}`) ||
                (type === 'childList' && target === document.body))))) queue();
    });
    mutation.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden','style','class','data-modal-open']});
    mutation.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    document.addEventListener('scroll',queue,{capture:true,passive:true});
    window.addEventListener('resize',queue);
    window.addEventListener('goom-language-changed',queue);
    queue();
})();
