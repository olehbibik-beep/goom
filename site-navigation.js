(() => {
    const button = document.querySelector('.site-back-to-top');
    const copy = {
        cs: ['Informace', 'Právní informace', 'Nahoru'],
        en: ['Information', 'Legal', 'Back to top'],
        de: ['Informationen', 'Rechtliches', 'Nach oben'],
        ru: ['Информация', 'Документы', 'Наверх'],
        pl: ['Informacje', 'Dokumenty', 'Wróć na górę']
    };
    const home = document.querySelector('.site-header .brand');
    function render() {
        const [info, legal, back] = copy[document.documentElement.lang] || copy.cs;
        document.querySelector('[data-footer-information]').textContent = info;
        document.querySelector('[data-footer-legal]').textContent = legal;
        button.setAttribute('aria-label', back);
        button.title = back;
    }
    function updateButton() {
        button.hidden = window.scrollY < Math.min(window.innerHeight * .75, 520);
    }
    button.addEventListener('click', () => {
        home.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });
    window.addEventListener('scroll', updateButton, { passive: true });
    window.addEventListener('resize', updateButton, { passive: true });
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    render();
    updateButton();
})();
