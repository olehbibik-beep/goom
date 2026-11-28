(() => {
    const root = document.getElementById('communityStats');
    if (!root) return;
    const palettes = {
        hours: ['#659d50', '#9bd466', '#d5f8a9'],
        projects: ['#417f9d', '#68b5d4', '#b3e6f6']
    };
    const statistics = [['hours', 65, 'statsHours'], ['projects', 150, 'statsProjects']];
    let data, loading = false;

    function paintGauge(gauge, key, value, milestone) {
        const {width,height} = gauge.getBoundingClientRect();
        if (!width || !height) return;
        const side = key === 'hours' ? 1 : -1;
        const x = width * (side === 1 ? 130 : 150) / 280;
        const center = height / 2, rx = width * 110 / 280, ry = height * 110 / 260;
        while (value > milestone * .86) milestone *= 2;
        const progress = value / milestone;
        gauge.setAttribute('viewBox', `0 0 ${width} ${height}`);
        gauge.querySelector('.gauge-track').setAttribute('d', `M${x} ${center+ry} A${rx} ${ry} 0 0 ${side === 1 ? 0 : 1} ${x} ${center-ry}`);
        const bands = [...gauge.querySelectorAll('.gauge-band')];
        const widthAtBase = Math.min(17, Math.max(6, height * .024));
        bands.forEach((band, index) => {
            const outer = [], inner = [];
            for (let i = 0; i <= 65; i++) {
                const t = i / 65, angle = Math.PI * (.5 - progress * t);
                const nx = side * Math.cos(angle), ny = Math.sin(angle);
                const cx = x + nx * rx, cy = center + ny * ry;
                const spread = widthAtBase * (1 - index * .28) * Math.min(1, Math.sqrt(t * 24)) * (1 - t) ** .72;
                outer.push(`${cx+nx*spread*.55},${cy+ny*spread*.55}`);
                inner.push(`${cx-nx*spread*.55},${cy-ny*spread*.55}`);
            }
            band.setAttribute('d', progress > 0 ? 'M' + [...outer, ...inner.reverse()].join('L') + 'Z' : '');
            band.style.fill = palettes[key][index];
        });
        gauge.setAttribute('aria-valuemax', milestone);
        gauge.setAttribute('aria-valuenow', value);
        gauge.dataset.progress = progress.toFixed(3);
    }

    function render() {
        if (!data) return;
        const number = new Intl.NumberFormat(document.documentElement.lang || 'cs', {maximumFractionDigits:0});
        const hours = (data.historicalTotals ? data.activeSeconds : Math.max(144000, data.activeSeconds + 140386)) / 3600;
        const projects = data.historicalTotals ? data.projectsCreated : Math.max(100, data.projectsCreated + 96);
        for (const [key, milestone, label] of statistics) {
            const value = key === 'hours' ? hours : projects;
            const element = root.querySelector(`[data-stat="${key}"]`);
            const gauge = root.querySelector(`[data-gauge="${key}"]`);
            const text = number.format(Math.floor(value)) + '+';
            element.textContent = text;
            element.style.setProperty('--stat-size', Math.min(36, Math.max(20, 180 / text.length)) + 'px');
            paintGauge(gauge, key, value, milestone);
            gauge.setAttribute('aria-label', root.querySelector(`[data-i18n="${label}"]`).textContent);
        }
        root.dataset.state = 'ready';
    }

    async function refresh() {
        if (loading || document.hidden) return;
        loading = true;
        try {
            const response = await fetch('https://europe-west1-pztsepscctv.cloudfunctions.net/goomPublicStats', {
                credentials:'omit', signal:AbortSignal.timeout(12000)
            });
            if (!response.ok) throw Error('Statistics unavailable');
            const next = await response.json();
            if (!Number.isFinite(next.projectsCreated) || next.projectsCreated < 0 ||
                !Number.isFinite(next.activeSeconds) || next.activeSeconds < 0) throw Error('Invalid statistics');
            data = next;
            render();
        } catch { if (!data) root.dataset.state = 'unavailable'; }
        finally { loading = false; }
    }

    new ResizeObserver(render).observe(root);
    new MutationObserver(render).observe(document.documentElement, {attributes:true,attributeFilter:['lang']});
    void refresh();
    setInterval(() => void refresh(), 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh(); });
})();
