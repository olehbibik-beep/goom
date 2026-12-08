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
    function setButton(button, id, label) {
        button.classList.add('goom-provider-button');
        if (button.dataset.provider === id && button.lastChild?.textContent === label) return;
        const mark = document.createElement('span');
        mark.className = 'goom-provider-mark';
        mark.dataset.provider = id;
        mark.setAttribute('aria-hidden', 'true');
        if (id === 'microsoft.com') mark.innerHTML = '<i></i><i></i><i></i><i></i>';
        else if (id === 'seznam.cz') mark.textContent = 'S';
        else mark.innerHTML = '<svg viewBox="0 0 48 48"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.6-4.1 6v5h6.5c3.8-3.5 6.2-8.6 6.2-14.8z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.5-5c-1.8 1.2-4.1 2-7 2-5.3 0-10-3.6-11.4-8.4H5.9v5.2C9.3 39.5 16 44 24 44z"/><path fill="#FBBC05" d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.9a20 20 0 0 0 0 18l6.7-5.2z"/><path fill="#EA4335" d="M24 11.8c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.8 29.5 4 24 4 16 4 9.3 8.5 5.9 15l6.7 5.2c1.6-4.8 6.1-8.4 11.4-8.4z"/></svg>';
        const text = document.createElement('span');
        text.textContent = label;
        button.dataset.provider = id;
        button.replaceChildren(mark, text);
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
    window.GoomAuthProviders = Object.freeze({ available, provider, labels, setButton, errorMessage, isCancelled });
})();
