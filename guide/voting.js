(() => {
    const endpoint = 'https://europe-west1-pztsepscctv.cloudfunctions.net/goomFeatureVotes';
    const dialog = document.getElementById('voteLogin');
    const accountButton = document.getElementById('voteAccount');
    const status = document.getElementById('voteLoginStatus');
    const emailForm = document.getElementById('voteEmailForm');
    const cards = new Map([...document.querySelectorAll('[data-feature]')].map(card => [card.dataset.feature, card]));
    const groups = new Map([...document.querySelectorAll('[data-topic-section]')].map(section => [section.id,section.querySelector('.topics')]));
    const locale = document.documentElement.lang;
    const number = new Intl.NumberFormat(locale);
    const voteTemplate = document.querySelector('.feature-vote').cloneNode(true);
    let auth, user, initializing, signingIn = false, revision = 0, voteVersion = 0;
    const activeVotes = new Set();
    const changedVotes = new Map();
    const published = new Map();
    const addButtons = [];
    const copy = {
        cs:['Přidat kartu','Upravit kartu','Název','Text','Obrázek','Uložit','Odstranit','Zavřít','Kartu se nepodařilo uložit nebo odstranit.','Obrázek se nepodařilo načíst.'],
        en:['Add card','Edit card','Title','Text','Image','Save','Delete','Close','Could not save or delete the card.','Could not load the image.'],
        de:['Karte hinzufügen','Karte bearbeiten','Titel','Text','Bild','Speichern','Löschen','Schließen','Die Karte konnte nicht gespeichert oder gelöscht werden.','Das Bild konnte nicht geladen werden.'],
        ru:['Добавить карточку','Изменить карточку','Заголовок','Текст','Изображение','Сохранить','Удалить','Закрыть','Не удалось сохранить или удалить карточку.','Не удалось загрузить изображение.'],
        pl:['Dodaj kartę','Edytuj kartę','Tytuł','Tekst','Obraz','Zapisz','Usuń','Zamknij','Nie udało się zapisać lub usunąć karty.','Nie udało się wczytać obrazu.']
    }[locale];
    const [addLabel,editLabel,titleLabel,textLabel,imageLabel,saveLabel,deleteLabel,closeLabel,cardError,imageError] = copy;
    const imageSizes = ['small','medium','large'];
    const [sizeLabel,...sizeLabels] = {
        cs:['Velikost obrázku','Malý','Střední','Velký'],
        en:['Image size','Small','Medium','Large'],
        de:['Bildgröße','Klein','Mittel','Groß'],
        ru:['Размер изображения','Маленький','Средний','Большой'],
        pl:['Rozmiar obrazu','Mały','Średni','Duży']
    }[locale];
    const icons = {
        add:'<path d="M12 5v14M5 12h14"/>',
        edit:'<path d="m4 20 4-1 12-12-3-3L5 16zM15 6l3 3"/>',
        save:'<path d="M5 3h12l3 3v15H4V3zM8 3v6h8V3M8 21v-7h8v7"/>',
        delete:'<path d="M4 6h16M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7"/>'
    };
    const editor = document.createElement('dialog');
    editor.className = 'community-card-editor';
    editor.setAttribute('aria-labelledby','communityCardHeading');
    editor.innerHTML = `<h2 id="communityCardHeading"></h2>
        <form>
            <label>${titleLabel}<input name="title" maxlength="90" required></label>
            <label>${textLabel}<textarea name="text" maxlength="1000" rows="4" required></textarea></label>
            <label>${imageLabel}<input name="image" type="file" accept="image/jpeg,image/png,image/webp"></label>
            <fieldset class="community-image-sizes">
                <legend>${sizeLabel}</legend>
                ${imageSizes.map((size,index) => `<label><input name="imageSize" type="radio" value="${size}" ${size === 'medium' ? 'checked' : ''}><span>${sizeLabels[index]}</span></label>`).join('')}
            </fieldset>
            <img class="community-card-image" alt="" hidden>
            <p class="community-editor-message" role="status"></p>
            <div class="community-editor-actions"></div>
        </form>`;
    document.body.append(editor);
    const editorForm = editor.querySelector('form');
    const editorImage = editor.querySelector('img');
    const editorMessage = editor.querySelector('[role=status]');
    const previewImage = new WeakMap();
    let canEdit = false, editState = null;

    function iconButton(icon,label,action,type='button') {
        const button = document.createElement('button');
        button.type = type;
        button.className = 'community-icon-button';
        button.title = label;
        button.setAttribute('aria-label',label);
        button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[icon]}</svg>`;
        if (action) button.onclick = action;
        return button;
    }

    const save = iconButton('save',saveLabel,null,'submit');
    const remove = iconButton('delete',deleteLabel,() => void saveCard(true));
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = closeLabel;
    close.onclick = () => editor.close();
    editor.querySelector('.community-editor-actions').append(close,remove,save);

    async function call(data, account) {
        const headers = {'Content-Type':'application/json'};
        if (account) headers.Authorization = 'Bearer ' + await account.getIdToken();
        const response = await fetch(endpoint, {
            method:'POST', headers, body:JSON.stringify({data}), signal:AbortSignal.timeout(15000)
        });
        const body = await response.json();
        const result = body.result ?? body.data;
        if (!response.ok || !result) throw Error('Vote request failed');
        return result;
    }

    function paintCard(card, count, choice) {
        card.dataset.vote = choice === 1 || choice === -1 ? String(choice) : '';
        for (const button of card.querySelectorAll('[data-choice]')) {
            const positive = Number(button.dataset.choice) === 1;
            button.setAttribute('aria-pressed', String(choice === (positive ? 1 : -1)));
            if (count) button.querySelector('[data-count]').textContent = number.format(count[positive ? 'plus' : 'minus'] || 0);
        }
    }

    const thumbnails = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const article = entry.target;
            thumbnails.unobserve(article);
            void call({action:'image',topic:article.dataset.feature}).then(({image}) => {
                if (typeof image !== 'string' || !/^data:image\/(?:jpeg|webp);base64,/.test(image)) return;
                const img = article.querySelector('img');
                img.src = image;
                img.hidden = false;
                previewImage.set(article,image);
            }).catch(() => {});
        }
    }, {rootMargin:'160px'});

    function showPublished(entries) {
        for (const id of published.keys()) {
            if (entries.some(entry => entry.id === id)) continue;
            const article = cards.get(id);
            thumbnails.unobserve(article);
            article.remove();
            published.delete(id);
            cards.delete(id);
        }
        for (const entry of entries) {
            const grid = groups.get(entry.section);
            if (!grid || entry.locale !== locale) continue;
            const current = published.get(entry.id);
            if (current?.updatedAt === entry.updatedAt) continue;
            const before = cards.get(entry.id);
            const article = document.createElement('article');
            article.dataset.feature = article.id = entry.id;
            article.dataset.search = '';
            article.dataset.color = entry.section;
            const heading = document.createElement('div');
            heading.className = 'card-heading';
            const title = document.createElement('h3');
            title.textContent = entry.title;
            const image = document.createElement('img');
            image.className = 'community-card-image';
            image.dataset.imageSize = entry.imageSize || 'medium';
            image.alt = '';
            image.hidden = true;
            const text = document.createElement('p');
            text.textContent = entry.text;
            heading.append(title,iconButton('edit',editLabel,() => openEditor(entry.section,entry)));
            article.append(heading,image,text,voteTemplate.cloneNode(true));
            if (before) {
                thumbnails.unobserve(before);
                before.remove();
            }
            grid.insertBefore(article,grid.querySelector('.community-add-card'));
            if (entry.hasImage) thumbnails.observe(article);
            published.set(entry.id,entry);
            cards.set(entry.id,article);
        }
        document.dispatchEvent(new Event('goom-community-cards-changed'));
    }

    function showAdmin(allowed) {
        if (allowed === canEdit) return;
        canEdit = allowed;
        document.documentElement.toggleAttribute('data-community-admin',canEdit);
        for (const button of addButtons.splice(0)) button.remove();
        if (canEdit) {
            for (const [section,grid] of groups) {
                const button = iconButton('add',addLabel,() => openEditor(section));
                button.classList.add('community-add-card');
                grid.append(button);
                addButtons.push(button);
            }
        } else if (editor.open) editor.close();
        document.dispatchEvent(new Event('goom-community-cards-changed'));
    }

    function openEditor(section, entry) {
        if (!canEdit || !user || editor.open || editor.hasAttribute('aria-busy')) return;
        const id = entry?.id || 'card-' + crypto.randomUUID().replaceAll('-','');
        editState = {section,id,saved:Boolean(entry),account:user};
        editorForm.reset();
        editor.querySelector('h2').textContent = entry ? editLabel : addLabel;
        editorForm.elements.title.value = entry?.title || '';
        editorForm.elements.text.value = entry?.text || '';
        editorForm.elements.imageSize.value = entry?.imageSize || 'medium';
        editorImage.dataset.imageSize = editorForm.elements.imageSize.value;
        editorMessage.textContent = '';
        const article = cards.get(id);
        setImagePreview(article ? previewImage.get(article) : '');
        editor.showModal();
    }

    function setImagePreview(image) {
        editorImage.hidden = !image;
        if (image) editorImage.src = image;
        else editorImage.removeAttribute('src');
    }

    async function prepareImage(file) {
        const bitmap = await createImageBitmap(file);
        try {
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            let ratio = Math.min(1,900/bitmap.width,600/bitmap.height);
            for (let attempt = 0; attempt < 6; attempt++, ratio *= .75) {
                canvas.width = Math.max(1,Math.round(bitmap.width*ratio));
                canvas.height = Math.max(1,Math.round(bitmap.height*ratio));
                context.drawImage(bitmap,0,0,canvas.width,canvas.height);
                const image = canvas.toDataURL('image/webp',.8);
                if (image.startsWith('data:image/webp;base64,') && image.length <= 200000) return image;
            }
            throw new Error('Image could not be encoded within the size limit');
        } finally { bitmap.close(); }
    }

    editorForm.elements.image.addEventListener('change',async event => {
        const current = editState;
        const file = event.target.files[0];
        current.image = file ? prepareImage(file) : undefined;
        const image = current.image;
        try {
            const data = image ? await image : previewImage.get(cards.get(current.id));
            if (editState === current && image === current.image) setImagePreview(data);
        } catch {
            if (editState === current && image === current.image) editorMessage.textContent = imageError;
        }
    });
    editorForm.addEventListener('change',event => {
        if (event.target.name === 'imageSize') editorImage.dataset.imageSize = event.target.value;
    });

    async function saveCard(deleting) {
        const current = editState;
        if (!canEdit || !current || editor.hasAttribute('aria-busy')) return;
        if (deleting && !current.saved) { editor.close(); return; }
        editor.setAttribute('aria-busy','true');
        for (const item of editorForm.elements) item.disabled = true;
        editorMessage.textContent = '';
        try {
            const data = {action:deleting?'deleteCard':'saveCard',topic:current.id,section:current.section,locale};
            if (!deleting) {
                data.title = editorForm.elements.title.value;
                data.text = editorForm.elements.text.value;
                data.imageSize = editorForm.elements.imageSize.value;
                if (current.image) {
                    try { data.image = await current.image; }
                    catch { editorMessage.textContent = imageError; return; }
                }
            }
            const result = await call(data,current.account);
            if (user?.uid === current.account.uid) {
                const entries = [...published.values()].filter(entry => entry.id !== current.id);
                if (result.card) entries.unshift(result.card);
                showPublished(entries);
                editor.close();
                void refresh();
            }
        } catch { editorMessage.textContent = cardError; }
        finally {
            editor.removeAttribute('aria-busy');
            for (const item of editorForm.elements) item.disabled = false;
        }
    }

    editorForm.addEventListener('submit',event => { event.preventDefault(); void saveCard(false); });
    editor.addEventListener('cancel',event => { if (editor.hasAttribute('aria-busy')) event.preventDefault(); });

    async function refresh() {
        const generation = ++revision;
        const pendingVersion = voteVersion;
        try {
            const {votes, mine, cards:entries, canEdit:allowed} = await call({action:'list',locale}, user);
            if (generation !== revision) return;
            if (entries) showPublished(entries);
            showAdmin(Boolean(user && allowed));
            for (const [id, card] of cards) {
                if (!activeVotes.has(id) && (changedVotes.get(id) || 0) <= pendingVersion) {
                    paintCard(card, votes[id] || {plus:0,minus:0}, mine[id]);
                }
            }
        } catch { /* Individual votes still report a failed request and can be retried. */ }
    }

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = () => { script.remove(); reject(Error('Sign-in unavailable')); };
            document.head.append(script);
        });
    }

    function initAuth() {
        initializing ||= (async () => {
            const cdn = 'https://www.gstatic.com/firebasejs/10.14.1/';
            if (!window.firebase) await loadScript(cdn+'firebase-app-compat.js');
            if (!window.firebase.auth) await loadScript(cdn+'firebase-auth-compat.js');
            if (!firebase.apps.length) firebase.initializeApp(window.GOOM_REVIEW_FIREBASE_CONFIG);
            auth = firebase.auth();
            await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
            await new Promise(resolve => auth.onAuthStateChanged(account => {
                user = account;
                showAdmin(false);
                accountButton.textContent = dialog.dataset[account ? 'logout' : 'login'];
                window.renderGoomAccountBadge(document.getElementById('communityAccountIdentity'),account);
                if (account && dialog.open) dialog.close();
                for (const card of cards.values()) paintCard(card, null, null);
                void refresh();
                resolve();
            }));
        })().catch(error => { initializing = undefined; throw error; });
        return initializing;
    }

    function openLogin() {
        status.textContent = '';
        if (!dialog.open) dialog.showModal();
    }

    async function signIn(action) {
        if (signingIn) return;
        signingIn = true;
        dialog.setAttribute('aria-busy','true');
        status.textContent = '';
        try {
            await initAuth();
            await action();
        } catch { status.textContent = dialog.dataset.loginError; }
        finally {
            signingIn = false;
            dialog.removeAttribute('aria-busy');
            emailForm.elements.password.value = '';
        }
    }

    accountButton.addEventListener('click', async () => {
        if (!user) { openLogin(); return; }
        try { await auth.signOut(); }
        catch { openLogin(); status.textContent = dialog.dataset.loginError; }
    });
    document.getElementById('voteClose').onclick = () => dialog.close();
    document.getElementById('voteGoogle').onclick = () => void signIn(() => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()));
    emailForm.addEventListener('submit', event => {
        event.preventDefault();
        const {email,password} = emailForm.elements;
        void signIn(() => auth.signInWithEmailAndPassword(email.value.trim(),password.value));
    });

    document.querySelector('main').addEventListener('click', async event => {
        const button = event.target.closest('[data-choice]');
        if (!button) return;
        const card = button.closest('[data-feature]');
        const topic = card.dataset.feature, choice = button.getAttribute('aria-pressed') === 'true' ? 0 : Number(button.dataset.choice), account = user;
        const message = card.querySelector('[data-vote-status]');
        message.textContent = '';
        if (!account) { openLogin(); return; }
        if (!account.emailVerified) { message.textContent = dialog.dataset.verify; return; }
        if (activeVotes.has(topic)) return;
        const buttons = card.querySelectorAll('[data-choice]');
        activeVotes.add(topic);
        for (const item of buttons) item.disabled = true;
        try {
            const counts = await call({action:'vote',topic,choice}, account);
            const active = cards.get(topic);
            if (user?.uid === account.uid && active) {
                changedVotes.set(topic,++voteVersion);
                paintCard(active, counts, counts.choice);
            }
        } catch { message.textContent = dialog.dataset.voteError; }
        finally {
            activeVotes.delete(topic);
            for (const item of buttons) item.disabled = false;
        }
    });

    void refresh();
    void initAuth().catch(() => {});
})();
