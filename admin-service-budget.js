(() => {
    const services = [
        {
            id: 'wedos', name: 'WEDOS', status: 'Домен и DNS',
            details: 'Продление goom.cz. В DNS настроены сайт, почта, Google Search Console и проверка Microsoft.',
            amount: 19360, months: 12, amountLabel: 'Годовой счёт',
            links: [['Кабинет WEDOS', 'https://client.wedos.com/'], ['Цена .cz с НДС', 'https://vedos.cz/domeny/cenik/']]
        },
        {
            id: 'firebase', name: 'Firebase / Google Cloud', status: 'Blaze · за использование',
            details: 'Облачные проекты, Firestore, Storage, функции и вход через Google и Microsoft. Сумму бери из отчёта по проекту pztsepscctv.',
            amountLabel: 'Месячный расход',
            links: [['Расходы Google Cloud', 'https://console.cloud.google.com/billing?project=pztsepscctv'],
                ['Тариф Blaze', 'https://firebase.google.com/pricing/']]
        },
        {
            id: 'azure', name: 'Microsoft Azure', status: 'По счёту Azure',
            details: 'Отдельный счёт Azure, если есть платные ресурсы или подписки. Настройка OAuth GooM относится к Microsoft Entra.',
            amountLabel: 'Месячный расход',
            links: [['Cost Management + Billing', 'https://portal.azure.com/#view/Microsoft_Azure_Billing/ModernBillingMenuBlade/~/Overview'],
                ['Условия Azure', 'https://azure.microsoft.com/en-us/pricing/purchase-options/azure-account']]
        },
        {
            id: 'github', name: 'GitHub Pages', status: 'Сайт опубликован',
            details: 'Хостинг goom.cz из публичного репозитория. Тариф Pages для публичного репозитория бесплатный. Здесь учитывай платный план или дополнительные услуги GitHub, если они есть.',
            amount: 0, amountLabel: 'Месячный расход',
            links: [['Расходы GitHub', 'https://github.com/settings/billing/usage'],
                ['Тариф и лимиты Pages', 'https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits']]
        },
        {
            name: 'Microsoft Entra / Partner Center', status: 'Microsoft включён',
            details: 'Вход GooM через Microsoft настроен в Firebase. Домен издателя goom.cz подтверждён. Для синей отметки нужен проверенный Partner One ID.',
            amount: 0,
            links: [['Регистрация GooM', 'https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationMenuBlade/~/Branding/appId/25d608a1-91d8-41a4-b405-e1bd1ec3078c/isMSAApp~/false'],
                ['Проверка издателя', 'https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview']]
        },
        {
            name: 'Google Search Console', status: 'Домен подтверждён',
            details: 'Отчёты об индексации и переходах из поиска Google.',
            amount: 0,
            links: [['Отчёты goom.cz', 'https://search.google.com/search-console?resource_id=sc-domain%3Agoom.cz'],
                ['О сервисе', 'https://support.google.com/webmasters/answer/9128668']]
        },
        {
            name: 'Seznam Email Profi', status: 'Почта подключена',
            details: 'Почта на goom.cz обслуживается Seznam. Почтовые ящики в Email Profi бесплатны, продление домена учтено у WEDOS.',
            amount: 0,
            links: [['Кабинет Email Profi', 'https://emailprofi.seznam.cz/'],
                ['Условия Email Profi', 'https://o-seznam.cz/napoveda/email/profi/']]
        },
        {
            id: 'stripe', name: 'Stripe', status: 'Онлайн-оплата готовится',
            details: 'Оплата клиентских тарифов GooM. Комиссии Stripe можно добавить по месячному отчёту, когда появятся платежи.',
            amountLabel: 'Комиссии за месяц', optional: true,
            links: [['Кабинет Stripe', 'https://dashboard.stripe.com/'], ['Комиссии Stripe', 'https://stripe.com/en-cz/pricing']]
        }
    ];

    const collection = 'goomOwnerCosts';
    const maxAmount = 1000000000;
    const currency = new Intl.NumberFormat('ru', { style: 'currency', currency: 'CZK', currencyDisplay: 'narrowSymbol' });
    const money = halers => currency.format(halers / 100);

    function element(tag, text, className) {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    function parseAmount(value) {
        const normalized = value.trim().replace(/\s/g, '').replace(',', '.');
        if (!normalized) return null;
        if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return NaN;
        const amount = Math.round(Number(normalized) * 100);
        return amount <= maxAmount ? amount : NaN;
    }

    window.createGoomServiceBudget = () => {
        const form = document.getElementById('adminServiceBudgetForm');
        const cards = document.getElementById('adminServiceBudgetCards');
        const total = document.getElementById('adminServiceBudgetTotal');
        const summary = document.getElementById('adminServiceBudgetSummary');
        const status = document.getElementById('adminServiceBudgetStatus');
        const save = document.getElementById('adminServiceBudgetSave');
        const retry = document.getElementById('adminServiceBudgetRetry');
        let rows = [], db, generation = 0, busy = false, loaded = false;

        function setStatus(message = '', error = false) {
            status.textContent = message;
            status.hidden = !message;
            status.dataset.error = String(error);
        }

        function createRow(service, amount) {
            const card = element('article', null, 'budget-service');
            const header = element('div', null, 'budget-service-header');
            header.append(element('h2', service.name), element('span', service.status, 'budget-service-tag'));
            const price = element('p', null, 'budget-service-price');
            const links = element('div', null, 'budget-service-links');
            for (const [label, url] of service.links) {
                const link = element('a', label);
                link.href = url;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                links.append(link);
            }
            card.append(header, element('p', service.details, 'muted'), price, links);

            let input;
            if (service.id) {
                const field = element('label', service.amountLabel + ', Kč', 'budget-service-field');
                input = document.createElement('input');
                input.type = 'text';
                input.inputMode = 'decimal';
                input.maxLength = 14;
                input.autocomplete = 'off';
                input.placeholder = 'По счёту';
                input.setAttribute('aria-label', service.name + ' · ' + service.amountLabel + ', Kč');
                input.value = amount === null ? '' : String(amount / 100).replace('.', ',');
                input.addEventListener('input', () => {
                    setStatus();
                    updateTotals();
                });
                field.append(input);
                card.append(field);
            }
            return { service, card, price, input, amount };
        }

        function amountFor(row) {
            const edited = row.input ? parseAmount(row.input.value) : null;
            return { edited, effective: edited ?? row.service.amount ?? null };
        }

        function updateTotals() {
            let estimate = 0, invalid = false, changed = false;
            const missing = [];
            for (const row of rows) {
                const { service, price, input, amount } = row;
                const { edited, effective } = amountFor(row);
                const bad = Number.isNaN(edited);
                invalid ||= bad;
                changed ||= !bad && edited !== amount;
                input?.setAttribute('aria-invalid', String(bad));
                if (bad) {
                    price.textContent = 'Укажи сумму в Kč с двумя знаками после запятой.';
                } else if (effective === null) {
                    price.textContent = service.optional ? 'Комиссии пока не учтены' : 'Сумму нужно уточнить';
                    if (!service.optional) missing.push(service.name);
                } else {
                    const perMonth = effective / (service.months || 1);
                    estimate += perMonth;
                    const source = edited !== null ? ' · по введённой сумме' : service.months ? ' · по открытому тарифу' : ' · базовая стоимость';
                    price.textContent = (service.months ? money(effective) + ' / год · ' : '') + money(perMonth) + ' / мес.' + source;
                }
            }
            total.textContent = invalid ? '—' : money(estimate) + ' / мес.';
            summary.textContent = missing.length ? 'Пока без суммы: ' + missing.join(', ') + '.' : 'В оценку вошли указанные суммы и базовые тарифы.';
            save.disabled = busy || invalid || !changed;
        }

        function clear() {
            generation++;
            rows = [];
            db = null;
            loaded = busy = false;
            cards.replaceChildren();
            total.textContent = '—';
            summary.textContent = '';
            save.disabled = true;
            retry.hidden = true;
            setStatus();
        }

        async function load(database) {
            if (busy || loaded) return;
            db = database;
            const current = ++generation;
            busy = true;
            retry.hidden = true;
            setStatus('Загружаем расходы…');
            try {
                const snapshot = await db.collection(collection).get({ source: 'server' });
                if (current !== generation) return;
                const amounts = new Map(snapshot.docs.map(doc => [doc.id, doc.data().amountHalers]));
                rows = services.map(service => createRow(service, amounts.get(service.id) ?? null));
                cards.replaceChildren(...rows.map(row => row.card));
                loaded = true;
                setStatus();
            } catch {
                if (current !== generation) return;
                setStatus('Не удалось загрузить сохранённые расходы. Проверь подключение или войди заново.', true);
                retry.hidden = false;
            } finally {
                if (current === generation) {
                    busy = false;
                    if (loaded) updateTotals();
                }
            }
        }

        retry.addEventListener('click', () => void load(db));
        form.addEventListener('submit', async event => {
            event.preventDefault();
            if (!loaded || save.disabled) return;
            const current = generation;
            busy = true;
            updateTotals();
            rows.forEach(row => { if (row.input) row.input.disabled = true; });
            try {
                const batch = db.batch();
                const changes = rows.filter(row => row.input && amountFor(row).edited !== row.amount);
                for (const row of changes) {
                    batch.set(db.collection(collection).doc(row.service.id), {
                        amountHalers: amountFor(row).edited,
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                }
                await batch.commit();
                if (generation !== current) return;
                for (const row of changes) row.amount = amountFor(row).edited;
                setStatus('Суммы сохранены.');
            } catch {
                if (generation === current) setStatus('Суммы не сохранились. Проверь подключение или войди заново.', true);
            } finally {
                if (generation === current) {
                    busy = false;
                    rows.forEach(row => { if (row.input) row.input.disabled = false; });
                    updateTotals();
                }
            }
        });

        return { clear, load };
    };
})();
