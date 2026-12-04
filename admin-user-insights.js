(() => {
    const endpoint = 'https://europe-west1-pztsepscctv.cloudfunctions.net/goomAdmin';
    const numbers = new Intl.NumberFormat('ru', { maximumFractionDigits: 2 });
    const bytes = size => size >= 1048576 ? `${numbers.format(size / 1048576)} МиБ`
        : size >= 1024 ? `${numbers.format(size / 1024)} КиБ` : `${numbers.format(size)} Б`;

    window.createGoomUserInsights = ({ getUser, readableError, dateLabel, durationLabel, accessState, onBack }) => {
        const byId = id => document.getElementById(id);
        const section = byId('adminInsightsSection');
        const body = byId('adminInsightsBody');
        const title = byId('adminInsightsTitle');
        const status = byId('adminInsightsStatus');
        const refresh = byId('adminRefreshInsights');
        let selection = null;
        let controller = null;
        const element = (tag, text, classes) => {
            const node = document.createElement(tag);
            if (text != null) node.textContent = text;
            if (classes) node.className = classes;
            return node;
        };
        const workTime = value => value === 0 ? '0 мин' : durationLabel(value ?? undefined);

        function setStatus(message = '', error = false) {
            status.textContent = message;
            status.hidden = !message;
            status.dataset.error = String(error);
        }

        function entries(list, rows) {
            for (const [label, value] of rows) {
                const row = element('div');
                row.append(element('dt', label), element('dd', value));
                list.append(row);
            }
        }

        function statistic(label, value, note) {
            const item = element('article', null, 'insight-stat');
            item.append(element('span', label, 'muted'), element('strong', value));
            if (note) item.append(element('small', note, 'muted'));
            return item;
        }

        function meter(label, amount, max) {
            const bar = element('progress', null, 'insight-progress');
            bar.max = Math.max(max, 1);
            bar.value = Math.min(amount, bar.max);
            bar.setAttribute('aria-label', label);
            return bar;
        }

        function editorCard(editor, result, user) {
            const node = element('article', null, 'insight-editor');
            node.dataset.program = editor.application;
            const heading = element('div', null, 'insight-editor-heading');
            const access = accessState(user, editor.application);
            heading.append(element('h3', editor.application));
            if (user.billingAvailable || access.kind !== 'basic') heading.append(element('span', access.label, `badge ${access.kind}`));
            const info = element('dl', null, 'insight-data');
            entries(info, [
                ['Активное время', workTime(editor.activeSeconds)],
                ['Облако', `${bytes(editor.bytes)}${editor.unmeasured ? ` · без размера: ${editor.unmeasured}` : ''}`],
                ['Слоты', `${editor.saved + editor.pending} из ${result.projectLimit}${editor.pending ? ` · загружается: ${editor.pending}` : ''}`]
            ]);
            node.append(heading, info, meter('Занятые слоты', editor.saved + editor.pending, result.projectLimit));
            if (editor.projects.length) {
                const details = element('details', null, 'insight-files');
                const files = element('ul');
                details.append(element('summary', `Облачные проекты · ${editor.projects.length}`), files);
                for (const project of editor.projects) {
                    const row = element('li');
                    const size = project.pending ? 'Загрузка' : project.bytes == null ? 'Размер неизвестен' : bytes(project.bytes);
                    row.append(element('strong', project.name || 'Проект'), element('span', `${size} · ${dateLabel(project.updatedAt)}`, 'muted'));
                    files.append(row);
                }
                node.append(details);
            }
            return node;
        }

        function eventList(result) {
            const panel = element('section', null, 'insight-events');
            panel.append(element('h3', 'Последние действия'));
            const recent = result.recentStarts.map(event => ({ at: event.at, application: event.application, label: 'Создан проект' }));
            for (const editor of result.editors) {
                for (const project of editor.projects) {
                    if (!project.pending && project.updatedAt) {
                        recent.push({ at: project.updatedAt, application: editor.application, label: 'Сохранён облачный проект', name: project.name });
                    }
                }
            }
            recent.sort((a, b) => b.at - a.at);
            const list = element('ul');
            for (const event of recent.slice(0, 25)) {
                const row = element('li');
                row.append(element('span', event.application, 'insight-editor-tag'),
                    element('span', event.label + (event.name ? ` · ${event.name}` : '')),
                    element('time', dateLabel(event.at), 'muted'));
                list.append(row);
            }
            if (recent.length) panel.append(list);
            else panel.append(element('p', 'Событий пока нет.', 'muted'));
            return panel;
        }

        function render(result, user) {
            const { account, activity, asOf } = result;
            title.textContent = account.name || account.email || account.uid;
            const totalBytes = result.editors.reduce((sum, editor) => sum + editor.bytes, 0);
            const saved = result.editors.reduce((sum, editor) => sum + editor.saved, 0);
            const pending = result.editors.reduce((sum, editor) => sum + editor.pending, 0);
            const missing = result.editors.reduce((sum, editor) => sum + editor.unmeasured, 0);
            const summary = element('div', null, 'insight-metrics');
            summary.append(statistic('Активное время', workTime(activity.activeSeconds), 'Сумма по четырём редакторам'),
                statistic('Место в облаке', bytes(totalBytes), missing ? `Файлов без известного размера: ${missing}` : 'Сохранённые файлы'),
                statistic('Облачные проекты', numbers.format(saved), pending ? `Незавершённых загрузок: ${pending}` : null),
                statistic('Создано проектов', numbers.format(activity.projectsCreated), 'По журналу редакторов'));
            const identity = element('dl', null, 'insight-account insight-data');
            const last = (application, at) => at ? [application, dateLabel(at)].filter(Boolean).join(' · ') : '—';
            entries(identity, [
                ['E-mail', account.email || '—'], ['UID', account.uid],
                ['Аккаунт', account.disabled ? 'Заблокирован' : account.type === 'company' ? 'Фирма' : account.type === 'personal' ? 'Личный' : 'Активен'],
                ['Подтверждение почты', account.verified ? 'Подтверждена' : 'Ожидает подтверждения'],
                ['Регистрация', dateLabel(account.createdAt)], ['Последний вход', dateLabel(account.lastSignIn)],
                ['Последнее посещение редактора', last(activity.lastVisitEditor, activity.lastVisitAt)],
                ['Последняя отметка активности', last(activity.lastActiveEditor, activity.lastActiveAt)]
            ]);
            const editors = element('div', null, 'insight-editors');
            editors.append(...result.editors.map(editor => editorCard(editor, result, user)));
            body.replaceChildren(summary, identity, element('h3', 'По редакторам', 'insight-heading'), editors, eventList(result));
            byId('adminInsightsAsOf').textContent = `Обновлено ${dateLabel(asOf)}`;
        }

        async function load(user) {
            controller?.abort();
            selection = user;
            const authUser = getUser();
            if (!authUser) return;
            const current = new AbortController();
            controller = current;
            title.textContent = user.name || user.email || user.uid;
            body.replaceChildren();
            byId('adminInsightsAsOf').textContent = '';
            refresh.disabled = true;
            section.setAttribute('aria-busy', 'true');
            setStatus('Загружаем данные пользователя…');
            try {
                const token = await authUser.getIdToken();
                const response = await fetch(endpoint, {
                    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify({ data: { action: 'user-insights', uid: user.uid } }),
                    signal: AbortSignal.any([current.signal, AbortSignal.timeout(20000)])
                });
                const payload = await response.json();
                if (!response.ok || payload.error || !payload.result) {
                    throw Object.assign(new Error('User insights unavailable'), { code: payload.error?.status?.toLowerCase().replaceAll('_', '-') });
                }
                if (controller !== current || getUser()?.uid !== authUser.uid) return;
                render(payload.result, user);
                setStatus();
            } catch (error) {
                if (controller === current && getUser()?.uid === authUser.uid) setStatus(readableError(error), true);
            } finally {
                if (controller === current) {
                    refresh.disabled = false;
                    section.removeAttribute('aria-busy');
                }
            }
        }

        function clear() {
            controller?.abort();
            controller = null;
            selection = null;
            section.removeAttribute('aria-busy');
            refresh.disabled = false;
            title.textContent = '';
            body.replaceChildren();
            byId('adminInsightsAsOf').textContent = '';
            setStatus();
        }

        byId('adminInsightsBack').onclick = onBack;
        refresh.onclick = () => { if (selection) void load(selection); };
        return { load, clear };
    };
})();
