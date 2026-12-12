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
        cs:['Přihlásit se','Odhlásit se','Účet GooM','Pokračovat s Google','Přihlášení se nezdařilo.','Odhlášení se nezdařilo.'],
        en:['Sign in','Sign out','GooM account','Continue with Google','Sign-in failed.','Sign-out failed.'],
        de:['Anmelden','Abmelden','GooM-Konto','Mit Google fortfahren','Anmeldung fehlgeschlagen.','Abmeldung fehlgeschlagen.'],
        ru:['Войти','Выйти','Аккаунт GooM','Войти через Google','Не удалось войти.','Не удалось выйти.'],
        pl:['Zaloguj się','Wyloguj się','Konto GooM','Kontynuuj z Google','Logowanie nie powiodło się.','Wylogowanie nie powiodło się.']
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
            <p id="voteLoginStatus" role="status"></p>`;
        document.body.append(dialog);
    }
    const google = dialog.querySelector('#voteGoogle');
    const microsoft = document.createElement('button');
    microsoft.type = 'button';
    microsoft.hidden = !GoomAuthProviders.available('microsoft.com');
    const seznam = document.createElement('button');
    seznam.type = 'button';
    seznam.hidden = !GoomAuthProviders.available('seznam.cz');
    const tiles = document.createElement('div');
    tiles.className = 'goom-provider-tiles';
    google.before(tiles);
    tiles.append(google, microsoft, seznam);
    const methods = [google, microsoft, seznam];
    const status = dialog.querySelector('#voteLoginStatus');
    const signOutError = document.createElement('span');
    signOutError.className = 'site-account-error';
    signOutError.setAttribute('role','status');
    signOutButton.after(signOutError);
    const labels = () => copy[document.documentElement.lang] || copy.cs;
    function renderLanguage() {
        const [inLabel,outLabel,title,provider] = labels();
        signInButton.textContent = inLabel;
        signOutButton.textContent = outLabel;
        if (!dialog.dataset.loginError) dialog.querySelector('h2').textContent = title;
        const language = document.documentElement.lang;
        GoomAuthProviders.setButton(google, 'google.com', provider);
        GoomAuthProviders.setButton(microsoft, 'microsoft.com', GoomAuthProviders.labels(language).microsoft);
        GoomAuthProviders.setButton(seznam, 'seznam.cz', GoomAuthProviders.labels(language).seznam);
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

    function sessionTimeout(promise) {
        let timer;
        return Promise.race([promise,new Promise((_,reject)=>{
            timer=setTimeout(()=>reject(Object.assign(new Error('Session verification timed out'),{code:'auth/timeout'})),12000);
        })]).finally(()=>clearTimeout(timer));
    }
    window.ensureGoomSiteAccount = async () => {
        const auth=await sessionTimeout(watchAuth());
        let unsubscribe;
        try {
            const user=await sessionTimeout(new Promise((resolve,reject)=>{
                unsubscribe=auth.onAuthStateChanged(resolve,reject);
            }));
            if(!user)return null;
            await sessionTimeout((async()=>{await user.reload();await user.getIdToken(true);})());
            return auth.currentUser?.uid===user.uid?auth.currentUser:null;
        } catch(error) {
            if(['auth/user-disabled','auth/user-not-found','auth/user-token-expired','auth/invalid-user-token'].includes(error?.code)) {
                await sessionTimeout(auth.signOut()).catch(()=>{});
            }
            throw error;
        } finally { unsubscribe?.(); }
    };

    window.openGoomSiteLogin = () => {
        if (dialog.open) return;
        status.textContent = '';
        dialog.showModal();
    };
    function isBackdrop(event) {
        if (event.target !== dialog) return false;
        const { left, right, top, bottom } = dialog.getBoundingClientRect();
        return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
    }
    let pressOnBackdrop = false;
    dialog.addEventListener('pointerdown', event => { pressOnBackdrop = isBackdrop(event); });
    dialog.addEventListener('click', event => {
        if (pressOnBackdrop && isBackdrop(event)) dialog.close();
        pressOnBackdrop = false;
    });
    async function signIn(provider) {
        if (dialog.hasAttribute('aria-busy')) return;
        dialog.setAttribute('aria-busy','true');
        status.textContent = '';
        methods.forEach(button => { button.disabled = true; });
        try {
            if (provider === 'seznam.cz') await GoomSeznamAuth.start(watchAuth);
            else await (await watchAuth()).signInWithPopup(GoomAuthProviders.provider(provider));
        }
        catch (error) {
            if (!GoomAuthProviders.isCancelled(error)) status.textContent =
                GoomAuthProviders.errorMessage(error, provider, document.documentElement.lang, labels()[4]);
        }
        finally {
            dialog.removeAttribute('aria-busy');
            methods.forEach(button => { button.disabled = false; });
        }
    }
    signInButton.addEventListener('click',window.openGoomSiteLogin);
    google.addEventListener('click',() => void signIn('google.com'));
    microsoft.addEventListener('click',() => void signIn('microsoft.com'));
    seznam.addEventListener('click',() => void signIn('seznam.cz'));
    signOutButton.addEventListener('click',async () => {
        signOutButton.disabled = true;
        signOutError.textContent = '';
        try {
            await (await watchAuth()).signOut();
            window.dispatchEvent(new Event('goom:account-signed-out'));
            signInButton.focus({preventScroll:true});
        }
        catch { signOutError.textContent = labels()[5]; }
        finally { signOutButton.disabled = false; }
    });
    void watchAuth().catch(() => {});
})();
