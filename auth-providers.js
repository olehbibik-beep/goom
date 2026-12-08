(() => {
    const translations = {
        cs: {
            microsoft: 'Pokračovat s Microsoftem', seznam: 'Pokračovat se Seznamem',
            edit: 'Upravit profil', refresh: 'Obnovit údaje', verified: 'E-mail je ověřen', security: 'Nastavení zabezpečení Google',
            conflict: 'Pro tento e-mail už máte účet GooM. Použijte původní způsob přihlášení nebo jiný e-mail.',
            blocked: 'Povolte vyskakovací okna pro GooM a zkuste to znovu.',
            missingEmail: 'Pro přihlášení přes Seznam použijte adresu @seznam.cz, @email.cz nebo @post.cz.',
            microsoftFailed: 'Přihlášení přes Microsoft se nezdařilo.',
            passkey: 'Microsoft nepřijal přístupový klíč. V okně Microsoftu vyberte jiný způsob přihlášení.',
            network: 'Připojení se přerušilo. Zkuste se přihlásit znovu.'
        },
        en: {
            microsoft: 'Continue with Microsoft', seznam: 'Continue with Seznam',
            edit: 'Edit profile', refresh: 'Refresh account', verified: 'Email verified', security: 'Google security settings',
            conflict: 'You already have a GooM account for this email. Use the original sign-in method or a different email.',
            blocked: 'Allow pop-ups for GooM and try again.',
            missingEmail: 'To sign in with Seznam, use an @seznam.cz, @email.cz or @post.cz address.',
            microsoftFailed: 'Microsoft sign-in failed.',
            passkey: 'Microsoft could not use your passkey. Choose another sign-in method in the Microsoft window.',
            network: 'The connection was interrupted. Try signing in again.'
        },
        de: {
            microsoft: 'Mit Microsoft fortfahren', seznam: 'Mit Seznam fortfahren',
            edit: 'Profil bearbeiten', refresh: 'Konto aktualisieren', verified: 'E-Mail bestätigt', security: 'Google-Sicherheitseinstellungen',
            conflict: 'Für diese E-Mail-Adresse gibt es bereits ein GooM-Konto. Melden Sie sich wie bisher oder mit einer anderen E-Mail-Adresse an.',
            blocked: 'Erlauben Sie Pop-ups für GooM und versuchen Sie es erneut.',
            missingEmail: 'Melden Sie sich bei Seznam mit einer Adresse unter @seznam.cz, @email.cz oder @post.cz an.',
            microsoftFailed: 'Die Anmeldung mit Microsoft ist fehlgeschlagen.',
            passkey: 'Microsoft konnte den Passkey nicht verwenden. Wählen Sie im Microsoft-Fenster eine andere Anmeldemethode.',
            network: 'Die Verbindung wurde unterbrochen. Versuchen Sie erneut, sich anzumelden.'
        },
        ru: {
            microsoft: 'Войти через Microsoft', seznam: 'Войти через Seznam',
            edit: 'Редактировать профиль', refresh: 'Обновить данные', verified: 'Почта подтверждена', security: 'Настройки защиты Google',
            conflict: 'Для этой почты уже есть профиль GooM. Войдите прежним способом или выберите другой адрес.',
            blocked: 'Разрешите всплывающие окна для GooM и попробуйте снова.',
            missingEmail: 'Для входа через Seznam используй адрес @seznam.cz, @email.cz или @post.cz.',
            microsoftFailed: 'Не удалось войти через Microsoft.',
            passkey: 'Microsoft не принял ключ доступа. Выберите другой способ входа в окне Microsoft.',
            network: 'Соединение прервалось. Попробуйте войти снова.'
        },
        pl: {
            microsoft: 'Kontynuuj z Microsoft', seznam: 'Kontynuuj z Seznam',
            edit: 'Edytuj profil', refresh: 'Odśwież konto', verified: 'E-mail zweryfikowany', security: 'Ustawienia zabezpieczeń Google',
            conflict: 'Dla tego adresu istnieje już konto GooM. Zaloguj się dotychczasową metodą lub użyj innego adresu.',
            blocked: 'Zezwól na wyskakujące okna dla GooM i spróbuj ponownie.',
            missingEmail: 'Do logowania przez Seznam użyj adresu @seznam.cz, @email.cz lub @post.cz.',
            microsoftFailed: 'Nie udało się zalogować przez Microsoft.',
            passkey: 'Microsoft nie zaakceptował klucza dostępu. Wybierz inną metodę logowania w oknie Microsoftu.',
            network: 'Połączenie zostało przerwane. Spróbuj zalogować się ponownie.'
        }
    };
    const labels = language => translations[language] || translations.cs;
    const available = id => id === 'google.com' || id === 'microsoft.com'
        || (id === 'seznam.cz' && Boolean(window.GoomSeznamAuth?.available()));
    const assets = new URL('./auth/brands/', document.currentScript.src);
    const brands = {
        'google.com': { name: 'Google', image: 'google.png' },
        'microsoft.com': { name: 'Microsoft', image: 'microsoft.svg' },
        'seznam.cz': { name: 'Seznam', image: 'seznam.png' }
    };
    function setButton(button, id, label) {
        const brand = brands[id];
        button.classList.add('goom-provider-button');
        button.setAttribute('aria-label', label);
        button.title = label;
        if (button.dataset.provider === id) return;
        const mark = document.createElement('img');
        mark.className = 'goom-provider-mark';
        mark.src = new URL(brand.image, assets);
        mark.alt = '';
        const caption = document.createElement('span');
        caption.textContent = brand.name;
        button.dataset.provider = id;
        button.replaceChildren(mark, caption);
    }
    function provider(id) {
        if (id !== 'google.com' && id !== 'microsoft.com') throw new Error('Unsupported sign-in provider');
        const result = id === 'google.com' ? new firebase.auth.GoogleAuthProvider() : new firebase.auth.OAuthProvider(id);
        result.setCustomParameters({ prompt: 'select_account' });
        return result;
    }
    const isCancelled = error => ['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(error?.code);
    function errorMessage(error, id, language, fallback) {
        const copy = labels(language);
        const code = error?.code;
        if (code === 'auth/account-exists-with-different-credential' || code === 'auth/email-already-in-use') return copy.conflict;
        if (code === 'auth/popup-blocked') return copy.blocked;
        if (code === 'auth/network-request-failed') return copy.network;
        if (code === 'auth/seznam-email-required') return copy.missingEmail;
        if (id !== 'microsoft.com') return fallback;
        const details = String(error?.message || '');
        if (/\b(?:passkey|webauthn|windows hello|fido2)\b/i.test(details)) return copy.passkey;
        const reason = details.match(/\bAADSTS\d{4,9}\b/i)?.[0].toUpperCase()
            || (typeof code === 'string' && /^auth\/[a-z-]{1,60}$/.test(code) ? code.slice(5) : '');
        return copy.microsoftFailed + (reason ? ' (' + reason + ')' : '');
    }

    const chooser = document.getElementById('welcomeAuthChooser');
    if (chooser) {
        const summary = chooser.querySelector('summary');
        const welcome = chooser.closest('#welcomeModal');
        function closeChooser(restoreFocus) {
            chooser.open = false;
            if (!window.goomAuthControlsReady) delete window.queuedWelcomeMethod;
            if (restoreFocus) summary.focus({ preventScroll: true });
        }
        document.addEventListener('click', event => {
            if (!chooser.open || chooser.contains(event.target) || !chooser.getClientRects().length) return;
            closeChooser(chooser.contains(document.activeElement));
            if (event.target === welcome) event.stopPropagation();
        }, true);
        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || event.isComposing || !chooser.open || !chooser.getClientRects().length) return;
            event.preventDefault();
            event.stopPropagation();
            closeChooser(true);
        }, true);
    }

    window.GoomAuthProviders = Object.freeze({ available, provider, labels, setButton, errorMessage, isCancelled });
})();
