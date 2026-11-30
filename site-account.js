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
    const homeIdentity = document.getElementById('siteAccountIdentity');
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

    if (homeIdentity) {
        window.getGoomSiteAuth().then(auth => auth.onAuthStateChanged(user => {
            window.renderGoomAccountBadge(homeIdentity,user);
        })).catch(() => {});
    }
})();
