(() => {
    const origin = 'https://goom.cz';
    const endpoint = 'https://europe-west1-pztsepscctv.cloudfunctions.net/goomSeznamAuth';
    const redirect = origin + '/auth/seznam/';
    const available = () => location.origin === origin && Boolean(window.GOOM_SEZNAM_CLIENT_ID);
    const failure = code => Object.assign(new Error('Seznam sign-in failed'), { code });
    const encode = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const nonce = () => encode(crypto.getRandomValues(new Uint8Array(32)));

    async function request(data) {
        const headers = { 'Content-Type': 'application/json' };
        const response = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify({ data }), signal: AbortSignal.timeout(20000) });
        const result = await response.json();
        if (response.ok && result.result) return result.result;
        if (result.error?.status === 'ALREADY_EXISTS') throw failure('auth/account-exists-with-different-credential');
        if (result.error?.details?.reason === 'seznam-email-required') throw failure('auth/seznam-email-required');
        throw failure('auth/seznam-unavailable');
    }

    async function authorize(popup, verifier) {
        const state = nonce();
        const authUrl = new URL('https://login.seznam.cz/api/v1/oauth/auth');
        const challenge = encode(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
        authUrl.search = new URLSearchParams({
            client_id: window.GOOM_SEZNAM_CLIENT_ID, scope: 'identity', response_type: 'code',
            redirect_uri: redirect, state, code_challenge: challenge, code_challenge_method: 'S256'
        });
        return new Promise((resolve, reject) => {
            const finish = (error, code) => {
                window.removeEventListener('message', receive);
                clearInterval(check);
                clearTimeout(timeout);
                if (error) reject(error);
                else resolve(code);
            };
            const receive = event => {
                if (event.origin !== origin || event.source !== popup || event.data?.type !== 'goom-seznam-oauth'
                    || event.data.state !== state) return;
                if (typeof event.data.code === 'string') finish(null, event.data.code);
                else finish(failure(event.data.error === 'access_denied' ? 'auth/popup-closed-by-user' : 'auth/seznam-unavailable'));
            };
            const check = setInterval(() => { if (popup.closed) finish(failure('auth/popup-closed-by-user')); }, 400);
            const timeout = setTimeout(() => finish(failure('auth/timeout')), 300000);
            window.addEventListener('message', receive);
            try { popup.location.replace(authUrl.href); }
            catch { finish(failure('auth/seznam-unavailable')); }
        });
    }

    async function start(getAuth) {
        if (!available()) throw failure('auth/seznam-unavailable');
        const popup = window.open('about:blank', '_blank', 'popup,width=520,height=680');
        if (!popup) throw failure('auth/popup-blocked');
        try {
            const verifier = nonce();
            const authReady = getAuth();
            const [code, auth] = await Promise.all([authorize(popup, verifier), authReady]);
            popup.close();
            const originalUid = auth.currentUser?.uid;
            const result = await request({ action: 'sign-in', code, verifier });
            if (auth.currentUser?.uid !== originalUid) throw failure('auth/seznam-unavailable');
            return auth.signInWithCustomToken(result.token);
        } finally {
            popup.close();
        }
    }

    window.GoomSeznamAuth = Object.freeze({ available, start });
})();
