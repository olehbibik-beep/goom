(() => {
    const words = {
        cs: {
            title:"Zkušenosti z praxe",
            lead:"Co vám GooM usnadnil? Napište nám.",
            write:"Napsat komentář",
            text:"Váš komentář",
            hint:"Po schválení zveřejníme komentář, vaše jméno a zaznamenaný čas práce v GooM v okamžiku odeslání.",
            send:"Odeslat ke schválení",
            verify:"Nejprve ověřte svůj e-mail v účtu GooM.",
            empty:"Buďte první, kdo se podělí o zkušenost.",
            failed:"Komentáře nyní nelze načíst. Zkuste to znovu.",
            retry:"Znovu načíst",
            more:"Další komentáře",
            busy:"Odesíláme…",
            error:"Komentář se nepodařilo odeslat. Zkuste to znovu.",
            snapshot:"Praxe při odeslání",
            level:"Úroveň",
            hours:"h",
            myReview:"Váš komentář",
            checking:"Ověřujeme stav komentáře…",
            stateError:"Stav komentáře nelze načíst. Zkuste to znovu.",
            previous:"Předchozí komentáře",
            today:"Komentář za dnešek už byl odeslán. Další můžete odeslat zítra.",
            publicLead:"Zkušenosti uživatelů s editory GooM."
        },
        en: {
            title:"Experience from the field",
            lead:"How has GooM helped you? Share your experience.",
            write:"Leave a comment",
            text:"Your comment",
            hint:"After approval, your comment, name and recorded GooM usage time at submission will be public.",
            send:"Submit for approval",
            verify:"First verify your email in your GooM account.",
            empty:"Be the first to share your experience.",
            failed:"Comments are unavailable. Please try again.",
            retry:"Retry",
            more:"More comments",
            busy:"Submitting…",
            error:"Could not submit your comment. Please try again.",
            snapshot:"Practice at submission",
            level:"Level",
            hours:"h",
            myReview:"Your review",
            checking:"Checking your review status…",
            stateError:"Could not check your review status. Please retry.",
            previous:"Previous comments",
            today:"Your feedback for today has been sent. You can send another tomorrow.",
            publicLead:"What users say about the GooM editors."
        },
        de: {
            title:"Erfahrungen aus der Praxis",
            lead:"Wie hilft Ihnen GooM? Teilen Sie Ihre Erfahrung.",
            write:"Kommentar schreiben",
            text:"Ihr Kommentar",
            hint:"Nach Freigabe werden Ihr Kommentar, Name und die bei der Einsendung erfasste GooM-Nutzungszeit veröffentlicht.",
            send:"Zur Freigabe senden",
            verify:"Bitte zuerst die E-Mail im GooM-Konto bestätigen.",
            empty:"Teilen Sie als Erste Ihre Erfahrung.",
            failed:"Kommentare sind derzeit nicht verfügbar.",
            retry:"Erneut laden",
            more:"Weitere Kommentare",
            busy:"Wird gesendet…",
            error:"Kommentar konnte nicht gesendet werden. Bitte erneut versuchen.",
            snapshot:"Praxis bei Einsendung",
            level:"Stufe",
            hours:"Std.",
            myReview:"Ihr Kommentar",
            checking:"Kommentarstatus wird geprüft…",
            stateError:"Kommentarstatus nicht verfügbar. Bitte erneut versuchen.",
            previous:"Vorherige Kommentare",
            today:"Ihr Feedback für heute wurde gesendet. Ein weiteres ist morgen möglich.",
            publicLead:"Erfahrungen von Anwendern mit den GooM-Editoren."
        },
        ru: {
            title:"Опыт из практики",
            lead:"Чем GooM помог вам в работе? Поделитесь впечатлениями.",
            write:"Оставить комментарий",
            text:"Ваш комментарий",
            hint:"После одобрения опубликуем комментарий, ваше имя и учтённое время работы в GooM на момент отправки.",
            send:"Отправить на проверку",
            verify:"Сначала подтвердите почту в аккаунте GooM.",
            empty:"Поделитесь опытом первым.",
            failed:"Не удалось загрузить комментарии. Попробуйте ещё раз.",
            retry:"Повторить",
            more:"Ещё комментарии",
            busy:"Отправляем…",
            error:"Не удалось отправить комментарий. Попробуйте ещё раз.",
            snapshot:"Практика на момент отправки",
            level:"Уровень",
            hours:"ч",
            myReview:"Ваш отзыв",
            checking:"Проверяем статус отзыва…",
            stateError:"Не удалось проверить статус отзыва. Повторите попытку.",
            previous:"Предыдущие отзывы",
            today:"Отзыв за сегодня уже отправлен. Следующий можно отправить завтра.",
            publicLead:"Что пользователи говорят о редакторах GooM."
        },
        pl: {
            title:"Doświadczenia z praktyki",
            lead:"Jak GooM pomógł Ci w pracy? Podziel się opinią.",
            write:"Napisz komentarz",
            text:"Twój komentarz",
            hint:"Po zatwierdzeniu opublikujemy komentarz, Twoje imię i zarejestrowany czas pracy w GooM w chwili wysłania.",
            send:"Wyślij do zatwierdzenia",
            verify:"Najpierw potwierdź e-mail na koncie GooM.",
            empty:"Podziel się doświadczeniem jako pierwszy.",
            failed:"Nie można wczytać komentarzy. Spróbuj ponownie.",
            retry:"Spróbuj ponownie",
            more:"Więcej komentarzy",
            busy:"Wysyłanie…",
            error:"Nie można wysłać komentarza. Spróbuj ponownie.",
            snapshot:"Praktyka w chwili wysłania",
            level:"Poziom",
            hours:"h",
            myReview:"Twoja opinia",
            checking:"Sprawdzanie stanu opinii…",
            stateError:"Nie można sprawdzić stanu opinii. Spróbuj ponownie.",
            previous:"Poprzednie opinie",
            today:"Dzisiejsza opinia została już wysłana. Kolejną możesz wysłać jutro.",
            publicLead:"Opinie użytkowników o edytorach GooM."
        },
    };
    const reviewCopy = {
        cs:{pros:'Co funguje dobře',cons:'Co zlepšit',tooShort:'Napište alespoň 3 znaky.',tooLong:'Zkraťte text podle uvedeného limitu.'},
        en:{pros:'What works well',cons:'What could improve',tooShort:'Enter at least 3 characters.',tooLong:'Shorten the text to the indicated limit.'},
        de:{pros:'Was gut funktioniert',cons:'Was besser werden könnte',tooShort:'Geben Sie mindestens 3 Zeichen ein.',tooLong:'Kürzen Sie den Text auf die angegebene Länge.'},
        ru:{pros:'Что понравилось',cons:'Что улучшить',tooShort:'Напишите хотя бы 3 символа.',tooLong:'Сократите текст до указанного лимита.'},
        pl:{pros:'Co działa dobrze',cons:'Co można poprawić',tooShort:'Wpisz co najmniej 3 znaki.',tooLong:'Skróć tekst do wskazanego limitu.'}
    };
    const section = document.querySelector('.reviews-section');
    if (!section) return;
    const $ = id => document.getElementById(id);
    const base = 'https://europe-west1-pztsepscctv.cloudfunctions.net/';
    const tr = key => {
        const lang = document.documentElement.lang;
        return (words[lang] || words.cs)[key] ?? (reviewCopy[lang] || reviewCopy.cs)[key];
    };
    const reviewKinds = {pros:'+',cons:'−'};
    const pageSize = 6;
    let page = 0, items = [], next = null, loading = false, loadError = false;

    function node(tag, text, cls) {
        const element = document.createElement(tag);
        if (text !== undefined) element.textContent = text;
        if (cls) element.className = cls;
        return element;
    }

    function practice(seconds) {
        const box = node('div',undefined,'review-practice');
        const hours = Math.max(0,seconds) / 3600;
        const milestones = [0,1,5,15,40,100,250,500,1000];
        const level = milestones.findLastIndex(mark => hours >= mark);
        const upper = milestones[level + 1] || milestones[level] + 1000;
        const percent = Math.min(100,(level + (hours - milestones[level]) / (upper - milestones[level])) / (milestones.length - 1) * 100);
        const duration = new Intl.NumberFormat(document.documentElement.lang,{maximumFractionDigits:1}).format(hours);
        const caption = `${tr('snapshot')} · ${duration} ${tr('hours')} · ${tr('level')} ${level + 1}`;
        const track = node('div',undefined,'review-practice-track');
        track.setAttribute('role','meter');
        track.setAttribute('aria-label',caption);
        track.setAttribute('aria-valuemin','0');
        track.setAttribute('aria-valuemax','100');
        track.setAttribute('aria-valuenow',String(Math.round(percent)));
        const fill = node('span');
        fill.style.width = `${percent}%`;
        track.append(fill);
        box.append(node('small',caption),track);
        return box;
    }

    function renderList() {
        const cards = items.slice(page * pageSize,(page + 1) * pageSize).map(item => {
            const card = node('article',undefined,'review-card');
            const head = node('header');
            const initials = (item.authorName.trim() || 'G').split(/\s+/).slice(0,2).map(word => Array.from(word)[0]).join('').toUpperCase();
            const identity = node('div');
            identity.append(node('strong',item.authorName),practice(item.activeSeconds));
            head.append(node('span',initials,'review-avatar'),identity);
            card.append(head);
            if (item.message) card.append(node('p',item.message,'review-message'));
            const details = node('div',undefined,'review-details');
            for (const [kind,sign] of Object.entries(reviewKinds)) {
                if (typeof item[kind] !== 'string' || !item[kind]) continue;
                const detail = node('div',undefined,'review-detail');
                detail.dataset.reviewKind = kind;
                detail.append(node('strong',`${sign} ${tr(kind)}`),node('p',item[kind],'review-message'));
                details.append(detail);
            }
            if (details.children.length) card.append(details);
            card.append(node('small',item.application === 'GOOM' ? 'GooM' : item.application,'review-program'));
            return card;
        });
        $('reviewList').replaceChildren(...cards);
        $('reviewListEmpty').hidden = Boolean(items.length) || loading;
        $('reviewListEmpty').textContent = tr(loadError ? 'failed' : 'empty');
        $('reviewRetry').hidden = !loadError;
        $('reviewPagination').setAttribute('aria-label',tr('title'));
        $('reviewPagination').hidden = items.length <= pageSize && !next;
        $('reviewPrevious').disabled = loading || page === 0;
        $('reviewMore').disabled = loading || ((page + 1) * pageSize >= items.length && !next);
        $('reviewPrevious').setAttribute('aria-label',tr('previous'));
        $('reviewMore').setAttribute('aria-label',tr('more'));
        $('reviewRange').textContent = items.length ? `${page * pageSize + 1}–${Math.min((page + 1) * pageSize,items.length)}` : '';
    }

    async function load(more = false) {
        if (loading) return;
        if (!more) page = 0;
        loading = true;
        loadError = false;
        renderList();
        try {
            const url = new URL(base + 'goomPublicReviews');
            if (more && next) url.searchParams.set('cursor',JSON.stringify(next));
            const response = await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(12000)});
            if (!response.ok) throw new Error('Public reviews unavailable');
            const data = await response.json();
            if (!Array.isArray(data.reviews)) throw new Error('Invalid reviews');
            const known = new Set(more ? items.map(item => item.id) : []);
            items = (more ? items : []).concat(data.reviews.filter(item => typeof item.id === 'string' &&
                typeof item.authorName === 'string' && typeof item.message === 'string' && Number.isFinite(item.activeSeconds) && !known.has(item.id)));
            next = data.cursor || null;
        } catch { loadError = true; }
        finally { loading = false; renderList(); }
    }

    $('reviewPrevious').onclick = () => { if (page > 0) { page--; renderList(); } };
    $('reviewMore').onclick = async () => {
        const target = (page + 1) * pageSize;
        if (target >= items.length && next) await load(true);
        if (target < items.length) { page++; renderList(); }
    };
    $('reviewRetry').onclick = () => void load();

    const compose = section.querySelector('.review-compose');
    const form = $('reviewForm');
    const fields = form ? [...form.querySelectorAll('textarea')] : [];
    let user, revision = 0, mine, checking = false, checkFailed = false, posting = false, operation, status;

    function renderComposer() {
        if (!compose) return;
        const verified = user?.emailVerified;
        const submitted = mine?.canSubmit === false;
        compose.hidden = !user;
        form.hidden = !verified || checking || checkFailed || submitted;
        $('reviewFields').disabled = form.hidden || posting;
        $('reviewVerify').hidden = !user || verified;
        $('reviewWriteTitle').textContent = tr(submitted ? 'myReview' : 'write');
        $('reviewStateRetry').hidden = !checkFailed;
        $('reviewSubmit').textContent = tr(posting ? 'busy' : 'send');
        const state = submitted ? 'today' : checking ? 'checking' : checkFailed ? 'stateError' : status;
        $('reviewStatus').textContent = state ? tr(state) : '';
        $('reviewStatus').hidden = !state;
        for (const field of fields) {
            const counter = $(field.getAttribute('aria-describedby'));
            counter.textContent = `${field.value.length} / ${field.maxLength}`;
        }
    }

    async function reviewRequest(account, data, timeout, generation) {
        const token = await account.getIdToken();
        if (generation !== revision) throw new Error('Account changed');
        const response = await fetch(base + 'goomReviews',{
            method:'POST', headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
            body:JSON.stringify({data}), signal:AbortSignal.timeout(timeout)
        });
        const body = await response.json();
        if (!response.ok || body.error) throw Object.assign(new Error('Review request failed'),{code:body.error?.status});
        return body.data ?? body.result;
    }

    async function checkMine() {
        if (!user?.emailVerified || checking) return;
        const generation = revision;
        checking = true;
        checkFailed = false;
        renderComposer();
        try {
            const response = await reviewRequest(user,{action:'mine'},15000,generation);
            if (generation === revision) mine = response;
        } catch { if (generation === revision) checkFailed = true; }
        finally { if (generation === revision) { checking = false; renderComposer(); } }
    }

    if (compose) {
        $('reviewStateRetry').onclick = () => void checkMine();
        form.addEventListener('input', () => {
            if (status === 'tooShort' || status === 'tooLong') status = undefined;
            renderComposer();
        });
        form.addEventListener('submit', async event => {
            event.preventDefault();
            if (posting || form.hidden || !user?.emailVerified) return;
            const content = Object.fromEntries(fields.map(field => [field.name,field.value.trim()]));
            if (fields.some(field => field.value.length > field.maxLength)) {
                status = 'tooLong';
                renderComposer();
                return;
            }
            if (Object.values(content).join('').length < 3) {
                status = 'tooShort';
                renderComposer();
                fields[0].focus();
                return;
            }
            const generation = revision;
            const fingerprint = JSON.stringify(content);
            if (operation?.fingerprint !== fingerprint) operation = {fingerprint,id:crypto.randomUUID()};
            posting = true;
            status = undefined;
            renderComposer();
            try {
                await reviewRequest(user,{action:'submit',...content,application:'GOOM',publishConsent:true,operationId:operation.id},20000,generation);
                if (generation !== revision) return;
                form.reset();
                operation = undefined;
                mine = {canSubmit:false};
            } catch (error) {
                if (generation !== revision) return;
                if (error.code === 'RESOURCE_EXHAUSTED') mine = {canSubmit:false};
                else status = 'error';
            } finally { if (generation === revision) { posting = false; renderComposer(); } }
        });
        window.observeGoomSiteAccount(account => {
            user = account;
            revision++;
            checking = checkFailed = posting = false;
            mine = status = operation = undefined;
            form.reset();
            if (user?.emailVerified) void checkMine();
            else renderComposer();
        });
    }

    function renderLanguage() {
        section.querySelectorAll('[data-review-i18n]').forEach(element => { element.textContent = tr(element.dataset.reviewI18n); });
        renderComposer();
        renderList();
    }
    new MutationObserver(renderLanguage).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    renderLanguage();
    void load();
})();
