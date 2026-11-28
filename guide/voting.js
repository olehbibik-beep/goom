(() => {
    const endpoint = 'https://europe-west1-pztsepscctv.cloudfunctions.net/goomFeatureVotes';
    const dialog = document.getElementById('voteLogin');
    const accountButton = document.getElementById('voteAccount');
    const status = document.getElementById('voteLoginStatus');
    const emailForm = document.getElementById('voteEmailForm');
    const cards = new Map([...document.querySelectorAll('[data-feature]')].map(card => [card.dataset.feature, card]));
    const number = new Intl.NumberFormat(document.documentElement.lang);
    let auth, user, initializing, signingIn = false, revision = 0;
    const activeVotes = new Set();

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

    async function refresh() {
        const generation = ++revision;
        try {
            const {votes, mine} = await call({action:'list'}, user);
            if (generation !== revision) return;
            for (const [id, card] of cards) {
                if (!activeVotes.has(id)) paintCard(card, votes[id] || {plus:0,minus:0}, mine[id]);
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
                accountButton.textContent = dialog.dataset[account ? 'logout' : 'login'];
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
        const topic = card.dataset.feature, choice = Number(button.dataset.choice), account = user;
        const message = card.querySelector('[data-vote-status]');
        message.textContent = '';
        if (!account) { openLogin(); return; }
        if (!account.emailVerified) { message.textContent = dialog.dataset.verify; return; }
        if (activeVotes.has(topic) || button.getAttribute('aria-pressed') === 'true') return;
        const buttons = card.querySelectorAll('[data-choice]');
        activeVotes.add(topic);
        for (const item of buttons) item.disabled = true;
        try {
            const counts = await call({action:'vote',topic,choice}, account);
            if (user?.uid === account.uid) paintCard(card, counts, counts.choice);
        } catch { message.textContent = dialog.dataset.voteError; }
        finally {
            activeVotes.delete(topic);
            for (const item of buttons) item.disabled = false;
        }
    });

    void refresh();
    void initAuth().catch(() => {});
})();
