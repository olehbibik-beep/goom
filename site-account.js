window.renderGoomAccountBadge = (target, account) => {
    target.hidden = !account;
    if (!account) {
        target.replaceChildren();
        return;
    }
    const name = account.displayName?.trim() || account.email?.split('@')[0] || 'GooM';
    const avatar = document.createElement('span');
    avatar.className = 'site-account-avatar';
    avatar.setAttribute('aria-hidden','true');
    avatar.textContent = name.split(/\s+/u).slice(0,2).map(part => Array.from(part)[0]).join('').toLocaleUpperCase();
    const label = document.createElement('span');
    label.className = 'site-account-name';
    label.textContent = name;
    target.title = name;
    target.replaceChildren(avatar,label);
};

(() => {
    const cdn = 'https://www.gstatic.com/firebasejs/10.14.1/';
    const identity = document.querySelector('.site-account-identity');
    const signInButton = document.querySelector('[data-site-sign-in]');
    const signOutButton = document.querySelector('[data-site-sign-out]');
    const copy = {
        cs:['Přihlásit se','Odhlásit se','Účet GooM','Pokračovat s Google','E-mail','Heslo','Zavřít','Přihlášení se nezdařilo.','Odhlášení se nezdařilo.'],
        en:['Sign in','Sign out','GooM account','Continue with Google','Email','Password','Close','Sign-in failed.','Sign-out failed.'],
        de:['Anmelden','Abmelden','GooM-Konto','Mit Google fortfahren','E-Mail','Passwort','Schließen','Anmeldung fehlgeschlagen.','Abmeldung fehlgeschlagen.'],
        ru:['Войти','Выйти','Аккаунт GooM','Войти через Google','Электронная почта','Пароль','Закрыть','Не удалось войти.','Не удалось выйти.'],
        pl:['Zaloguj się','Wyloguj się','Konto GooM','Kontynuuj z Google','E-mail','Hasło','Zamknij','Logowanie nie powiodło się.','Wylogowanie nie powiodło się.']
    };
    let opening;

    function loadScript(name) {
        return new Promise((resolve,reject) => {
            const script = document.createElement('script');
            const fail = () => {
                clearTimeout(timer);
                script.remove();
                reject(new Error('Sign-in unavailable'));
            };
            const timer = setTimeout(fail,12000);
            script.onload = () => { clearTimeout(timer); resolve(); };
            script.onerror = fail;
            script.src = cdn + name;
            document.head.append(script);
        });
    }

    window.getGoomSiteAuth = () => {
        opening ||= (async () => {
            if (!window.firebase) await loadScript('firebase-app-compat.js');
            if (!window.firebase.auth) await loadScript('firebase-auth-compat.js');
            if (!firebase.apps.length) firebase.initializeApp(window.GOOM_REVIEW_FIREBASE_CONFIG);
            const auth = firebase.auth();
            await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
            return auth;
        })().catch(error => { opening = undefined; throw error; });
        return opening;
    };

    if (!signInButton || !signOutButton) return;
    let dialog = document.getElementById('voteLogin');
    if (!dialog) {
        dialog = document.createElement('dialog');
        dialog.id = 'voteLogin';
        dialog.setAttribute('aria-labelledby','voteLoginTitle');
        dialog.innerHTML = `
            <h2 id="voteLoginTitle"></h2>
            <button id="voteGoogle" type="button"></button>
            <form id="voteEmailForm">
                <label><span></span><input name="email" type="email" autocomplete="username" required></label>
                <label><span></span><input name="password" type="password" autocomplete="current-password" required></label>
                <button type="submit"></button>
            </form>
            <p id="voteLoginStatus" role="status"></p><button id="voteClose" type="button"></button>`;
        document.body.append(dialog);
    }
    const form = dialog.querySelector('form');
    const google = dialog.querySelector('#voteGoogle');
    const close = dialog.querySelector('#voteClose');
    const status = dialog.querySelector('#voteLoginStatus');
    const signOutError = document.createElement('span');
    signOutError.className = 'site-account-error';
    signOutError.setAttribute('role','status');
    signOutButton.after(signOutError);
    const labels = () => copy[document.documentElement.lang] || copy.cs;
    function renderLanguage() {
        const [inLabel,outLabel,title,provider,email,password,closeLabel] = labels();
        signInButton.textContent = inLabel;
        signOutButton.textContent = outLabel;
        if (dialog.dataset.loginError) return;
        dialog.querySelector('h2').textContent = title;
        google.textContent = provider;
        form.querySelector('label:first-child span').textContent = email;
        form.querySelector('label:nth-child(2) span').textContent = password;
        form.querySelector('button').textContent = inLabel;
        close.textContent = closeLabel;
    }
    new MutationObserver(renderLanguage).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    renderLanguage();

    let watching = false, account;
    const listeners = new Set();
    window.observeGoomSiteAccount = listener => {
        listeners.add(listener);
        if (account !== undefined) listener(account);
    };
    async function watchAuth() {
        const auth = await window.getGoomSiteAuth();
        if (!watching) {
            watching = true;
            auth.onAuthStateChanged(user => {
                account = user;
                signInButton.hidden = Boolean(user);
                signOutButton.hidden = !user;
                signOutError.textContent = '';
                window.renderGoomAccountBadge(identity,user);
                if (user && dialog.open) {
                    dialog.close();
                    signOutButton.focus({preventScroll:true});
                }
                for (const listener of listeners) listener(user);
            });
        }
        return auth;
    }

    window.openGoomSiteLogin = () => {
        if (dialog.open) return;
        status.textContent = '';
        dialog.showModal();
    };
    async function signIn(action) {
        if (dialog.hasAttribute('aria-busy')) return;
        dialog.setAttribute('aria-busy','true');
        status.textContent = '';
        google.disabled = form.querySelector('button').disabled = true;
        try { await action(await watchAuth()); }
        catch { status.textContent = labels()[7]; }
        finally {
            dialog.removeAttribute('aria-busy');
            google.disabled = form.querySelector('button').disabled = false;
            form.elements.password.value = '';
        }
    }
    signInButton.addEventListener('click',window.openGoomSiteLogin);
    google.addEventListener('click',() => void signIn(auth => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider())));
    form.addEventListener('submit',event => {
        event.preventDefault();
        const {email,password} = form.elements;
        const credentials = [email.value.trim(),password.value];
        void signIn(auth => auth.signInWithEmailAndPassword(...credentials));
    });
    close.addEventListener('click',() => dialog.close());
    dialog.addEventListener('close',() => { form.elements.password.value = ''; });
    signOutButton.addEventListener('click',async () => {
        signOutButton.disabled = true;
        signOutError.textContent = '';
        try { await (await watchAuth()).signOut(); signInButton.focus({preventScroll:true}); }
        catch { signOutError.textContent = labels()[8]; }
        finally { signOutButton.disabled = false; }
    });
    void watchAuth().catch(() => {});
})();
