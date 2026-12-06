const firebaseSdkUrls = [
    'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js',
    'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js',
    'https://www.gstatic.com/firebasejs/10.14.1/firebase-functions-compat.js'
];

let firebaseSdkPromise;
let firebaseAuthInstance;
let firebaseAuthReadyPromise;
let verifiedFirebaseUser = null;
let pendingAuthCheck = null;
let authCheckGeneration = 0;
let endAuthBusy;
const localFirebaseClients = new WeakSet();
const firebaseScriptLoads = new Map();

function connectLocalFirebaseClient(client, ...address) {
    if (location.origin === 'http://127.0.0.1:5505' && FIREBASE_CONFIG.projectId === 'demo-goom' && !localFirebaseClients.has(client)) {
        client.useEmulator(...address);
        localFirebaseClients.add(client);
    }
    return client;
}

window.getFirebaseUser = () => verifiedFirebaseUser && firebaseAuthInstance?.currentUser?.uid === verifiedFirebaseUser.uid
    ? verifiedFirebaseUser : null;

const GOOGLE_SIGNIN_HTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.6-4 6v5h6.5c3.8-3.5 6.1-8.6 6.1-14.7z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.5-5c-1.8 1.2-4.1 2-7 2-5.3 0-9.8-3.6-11.4-8.4H5.9v5.2C9.3 39.5 16 44 24 44z"/><path fill="#FBBC05" d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.9a20 20 0 0 0 0 18l6.7-5.2z"/><path fill="#EA4335" d="M24 11.8c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.8 29.5 4 24 4 16 4 9.3 8.5 5.9 15l6.7 5.2c1.6-4.8 6.1-8.4 11.4-8.4z"/></svg> Войти или зарегистрироваться с Google`;

let providerSignInPending = false;
function updateGoogleSignInButton(user, message = '', checking = false) {
    const signInButton = document.getElementById('btnGoogleSignIn');
    if (!signInButton) return;
    const chooser = document.getElementById('welcomeAuthChooser');
    chooser.hidden = Boolean(user);
    if (user) chooser.open = false;
    signInButton.disabled = checking || providerSignInPending;
    signInButton.innerHTML = GOOGLE_SIGNIN_HTML;
    if (checking && !endAuthBusy) endAuthBusy = window.startGoomBusy(document.getElementById('welcomeModal'));
    else if (!checking && endAuthBusy) { endAuthBusy(); endAuthBusy = undefined; }
    document.getElementById('btnWelcomeContinue').hidden = !user;
    document.getElementById('btnWelcomeProfile').hidden = !user;
    const microsoft = document.getElementById('btnMicrosoftSignIn');
    microsoft.hidden = !GoomAuthProviders.available('microsoft.com');
    microsoft.disabled = checking || providerSignInPending;
    microsoft.textContent = GoomAuthProviders.labels(window.getGoomLanguage())[0];
    document.getElementById('googleAuthStatus').style.display = user ? 'flex' : 'none';
    document.getElementById('googleAuthUser').textContent = user
        ? tr`Вы вошли как ${user.displayName || user.email || tr('Google-пользователь')}`
        : '';
    const feedback = document.getElementById('googleAuthMessage');
    feedback.textContent = checking ? '' : message;
    feedback.hidden = !feedback.textContent;
    feedback.dataset.state = checking ? 'checking' : 'error';
}

function withFirebaseTimeout(promise) {
    let timer;
    return Promise.race([
        promise,
        new Promise((_, reject) => {
            timer = setTimeout(() => reject(Object.assign(new Error(tr('Проверка входа заняла слишком много времени. Проверьте интернет и попробуйте снова.')), { code: 'auth/timeout' })), 12000);
        })
    ]).finally(() => clearTimeout(timer));
}

function publishFirebaseSession(user, message = '') {
    verifiedFirebaseUser = user;
    updateGoogleSignInButton(user, message);
    if (!user) {
        document.getElementById('cloudProjectsModal').style.display = 'none';
        if (document.getElementById('welcomeModal').dataset.step !== 'auth') showWelcomeScreen();
    }
    document.dispatchEvent(new CustomEvent('goom-auth-state-changed', { detail: { user } }));
}

function verifyFirebaseSession(user) {
    if (pendingAuthCheck?.user === user) return pendingAuthCheck.promise;
    const generation = ++authCheckGeneration;
    verifiedFirebaseUser = null;
    if (!user) {
        pendingAuthCheck = null;
        publishFirebaseSession(null);
        return Promise.resolve(null);
    }
    updateGoogleSignInButton(null, '', true);
    const check = { user };
    check.promise = (async () => {
        try {
            await withFirebaseTimeout((async () => {
                await user.reload();
                await user.getIdToken(true);
            })());
            if (generation !== authCheckGeneration || firebaseAuthInstance.currentUser?.uid !== user.uid) return null;
            publishFirebaseSession(firebaseAuthInstance.currentUser);
            return verifiedFirebaseUser;
        } catch (error) {
            if (generation !== authCheckGeneration) return null;
            const expired = ['auth/user-disabled', 'auth/user-not-found', 'auth/user-token-expired', 'auth/invalid-user-token'].includes(error.code);
            if (expired) await withFirebaseTimeout(firebaseAuthInstance.signOut()).catch(() => {});
            publishFirebaseSession(null, expired
                ? tr('Сессия истекла. Войдите в аккаунт снова.')
                : tr('Не удалось проверить вход. Проверьте подключение и войдите снова.'));
            return null;
        } finally {
            if (pendingAuthCheck === check) pendingAuthCheck = null;
        }
    })();
    pendingAuthCheck = check;
    return check.promise;
}

window.ensureFirebaseSession = async () => {
    try {
        const auth = await getFirebaseAuth();
        await withFirebaseTimeout(firebaseAuthReadyPromise);
        return await verifyFirebaseSession(auth.currentUser);
    } catch (error) {
        publishFirebaseSession(null, error.message);
        return null;
    }
};

function loadFirebaseScript(url) {
    if (firebaseScriptLoads.has(url)) return firebaseScriptLoads.get(url);
    const loading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = url;
        script.async = true;
        const timer = setTimeout(() => { script.remove(); reject(new Error(tr('Не удалось загрузить сервис входа. Проверьте подключение и попробуйте снова.'))); }, 12000);
        script.onload = () => { clearTimeout(timer); resolve(); };
        script.onerror = () => { clearTimeout(timer); script.remove(); reject(new Error(tr('Не удалось загрузить сервис входа. Проверьте подключение и попробуйте снова.'))); };
        document.head.appendChild(script);
    }).catch(error => {
        firebaseScriptLoads.delete(url);
        throw error;
    });
    firebaseScriptLoads.set(url, loading);
    return loading;
}

async function getFirebaseAuth() {
    if (!FIREBASE_CONFIG.apiKey || !FIREBASE_CONFIG.authDomain ||
        !FIREBASE_CONFIG.projectId || !FIREBASE_CONFIG.appId) {
        throw new Error(tr('Сначала заполните веб-конфигурацию Firebase в config.js.'));
    }

    if (!firebaseSdkPromise) {
        firebaseSdkPromise = (async () => {
            if (!window.firebase?.initializeApp) await loadFirebaseScript(firebaseSdkUrls[0]);
            if (!window.firebase?.auth) await loadFirebaseScript(firebaseSdkUrls[1]);
            if (!window.firebase.apps.length) window.firebase.initializeApp(FIREBASE_CONFIG);
            firebaseAuthInstance = connectLocalFirebaseClient(window.firebase.auth(), 'http://127.0.0.1:9099');
            await withFirebaseTimeout(firebaseAuthInstance.setPersistence(window.firebase.auth.Auth.Persistence.SESSION));
            firebaseAuthReadyPromise = new Promise(resolve => {
                firebaseAuthInstance.onAuthStateChanged(user => {
                    verifyFirebaseSession(user).then(resolve).catch(error => {
                        publishFirebaseSession(null, error.message);
                        resolve(null);
                    });
                }, error => {
                    publishFirebaseSession(null, error.message);
                    resolve(null);
                });
            });
            return firebaseAuthInstance;
        })().catch(error => {
            firebaseSdkPromise = null;
            publishFirebaseSession(null, error.message);
            throw error;
        });
    }
    return firebaseSdkPromise;
}

window.getFirebaseDatabase = async () => {
    await getFirebaseAuth();
    if (!window.firebase.firestore) await loadFirebaseScript(firebaseSdkUrls[2]);
    return connectLocalFirebaseClient(window.firebase.firestore(), '127.0.0.1', 8080);
};

async function callAccountFunction(name, data, uid) {
    if (!window.firebase.functions) await loadFirebaseScript(firebaseSdkUrls[3]);
    if (window.getFirebaseUser()?.uid !== uid) throw new Error(tr('Přihlaste se ke svému účtu.'));
    const functions = connectLocalFirebaseClient(window.firebase.app().functions('europe-west1'), '127.0.0.1', 5001);
    const result = await functions.httpsCallable(name)({ ...data, language: getGoomLanguage() });
    return result.data;
}

window.callProBilling = async (name, data = {}) => {
    const user = await window.ensureFirebaseSession();
    if (!user) throw new Error(tr('Přihlaste se ke svému účtu.'));
    return callAccountFunction(name, data, user.uid);
};

window.claimCompanyProSeat = async () => {
    const user = window.getFirebaseUser();
    if (user?.emailVerified) await callAccountFunction('goomCompanySeats', { action: 'claim' }, user.uid);
};


for (const [id, provider] of [['btnGoogleSignIn','google.com'], ['btnMicrosoftSignIn','microsoft.com']]) {
    document.getElementById(id).addEventListener('click', async () => {
        if (providerSignInPending || !GoomAuthProviders.available(provider)) return;
        providerSignInPending = true;
        const buttons = ['btnGoogleSignIn', 'btnMicrosoftSignIn'].map(name => document.getElementById(name));
        buttons.forEach(button => { button.disabled = true; });
        const finish = window.startGoomBusy(document.getElementById('welcomeModal'));
        try {
            const auth = await getFirebaseAuth();
            await auth.signInWithPopup(GoomAuthProviders.provider(provider));
            if (await verifyFirebaseSession(auth.currentUser)) showWelcomeScreen('projects');
        } catch (error) {
            if (!GoomAuthProviders.isCancelled(error)) {
                const guidance = GoomAuthProviders.isConflict(error)
                    ? GoomAuthProviders.labels(window.getGoomLanguage())[3]
                    : tr('Přihlášení se nezdařilo');
                showAppAlert(guidance);
            }
        } finally {
            finish();
            providerSignInPending = false;
            if (!pendingAuthCheck) updateGoogleSignInButton(window.getFirebaseUser());
        }
    });
}

updateGoogleSignInButton(null);

const btnGoogleSignOut = document.getElementById('btnGoogleSignOut');
if (btnGoogleSignOut) {
    btnGoogleSignOut.addEventListener('click', async () => {
        try {
            await firebaseAuthInstance?.signOut();
        } catch (error) {
            console.error('Ошибка выхода из Google-аккаунта:', error);
            showAppAlert(error.message, tr('Не удалось выйти из аккаунта'));
        }
    });
}

window.addEventListener('goom-language-changed', () => {
    const feedback = document.getElementById('googleAuthMessage');
    updateGoogleSignInButton(window.getFirebaseUser(), tr(feedback.textContent), document.getElementById('btnGoogleSignIn').disabled);
});
