(() => {
    const search = document.getElementById('guideSearch');
    const groups = [...document.querySelectorAll('[data-topic-section]')];
    const tags = [...document.querySelectorAll('.quick-tags button')];
    const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
    function filter() {
        const topics = [...document.querySelectorAll('[data-feature]')];
        for (const tag of tags) tag.setAttribute('aria-pressed', String(search.value === tag.dataset.term));
        const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean);
        const matches = text => terms.every(term => normalize(text).includes(term));
        for (const topic of topics) topic.hidden = !matches(
            topic.querySelector('h3').textContent + ' ' + topic.querySelector('p').textContent + ' ' + topic.dataset.search
        );
        for (const group of groups) {
            const add = group.querySelector('.community-add-card');
            if (add) add.hidden = terms.length > 0;
            group.hidden = !group.querySelector('[data-feature]:not([hidden]), .community-add-card:not([hidden])');
        }
        document.getElementById('guideEmpty').hidden = terms.length === 0 || topics.some(topic => !topic.hidden);
    }
    search.addEventListener('input', filter);
    document.addEventListener('goom-community-cards-changed',filter);
    for (const tag of tags) tag.onclick = () => {
        search.value = search.value === tag.dataset.term ? '' : tag.dataset.term;
        search.dispatchEvent(new Event('input'));
    };
    const language = document.getElementById('communityLanguage');
    language.addEventListener('change', () => {
        const url = new URL(language.value, location.origin);
        if (search.value) url.searchParams.set('q', search.value);
        url.hash = location.hash;
        try { localStorage.setItem('goom.site.language', url.pathname.split('/')[2] || 'cs'); } catch {}
        location.assign(url);
    });
    search.value = new URLSearchParams(location.search).get('q') || '';
    search.dispatchEvent(new Event('input'));
})();
