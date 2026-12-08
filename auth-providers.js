(() => {
    const copy = {
        cs: ['Pokračovat s Microsoftem','Propojit s Googlem','Propojit s Microsoftem','Tento způsob přihlášení je už spojený s jiným účtem GooM. Přihlaste se původním způsobem nebo kontaktujte podporu.','Způsob přihlášení byl připojen.','Nastavení zabezpečení Google'],
        en: ['Continue with Microsoft','Link Google','Link Microsoft','This sign-in method is already associated with another GooM account. Use your original sign-in method or contact support.','Sign-in method linked.','Google security settings'],
        de: ['Mit Microsoft fortfahren','Google verknüpfen','Microsoft verknüpfen','Diese Anmeldemethode gehört bereits zu einem anderen GooM-Konto. Melden Sie sich wie bisher an oder kontaktieren Sie den Support.','Anmeldemethode verknüpft.','Google-Sicherheitseinstellungen'],
        ru: ['Войти через Microsoft','Привязать Google','Привязать Microsoft','Этот способ входа уже связан с другим аккаунтом GooM. Войдите прежним способом или обратитесь в поддержку.','Способ входа привязан.','Настройки защиты Google'],
        pl: ['Kontynuuj z Microsoft','Połącz z Google','Połącz z Microsoft','Ta metoda logowania jest już powiązana z innym kontem GooM. Zaloguj się dotychczasową metodą lub skontaktuj się z pomocą.','Metoda logowania została powiązana.','Ustawienia zabezpieczeń Google']
    };
    const labels = language => copy[language] || copy.cs;
    const accounts = {
        cs: ['Upravit profil','Obnovit údaje','E-mail je ověřen','Pokračovat se Seznamem','Propojit se Seznamem','Microsoft: zkuste znovu a v okně přihlášení vyberte jiný způsob. PIN vyžaduje uložený přístupový klíč.','Povolte vyskakovací okna pro GooM a zkuste to znovu.'],
        en: ['Edit profile','Refresh account','Email verified','Continue with Seznam','Link Seznam','Microsoft: try again and choose another sign-in method in the sign-in window. To use your PIN, you need a saved passkey.','Allow pop-ups for GooM and try again.'],
        de: ['Profil bearbeiten','Konto aktualisieren','E-Mail bestätigt','Mit Seznam fortfahren','Seznam verknüpfen','Microsoft: Versuchen Sie es erneut und wählen Sie im Anmeldefenster eine andere Methode. Für die PIN benötigen Sie einen gespeicherten Passkey.','Erlauben Sie Pop-ups für GooM und versuchen Sie es erneut.'],
        ru: ['Редактировать профиль','Обновить данные','Почта подтверждена','Войти через Seznam','Привязать Seznam','Microsoft: попробуйте ещё раз и выберите другой способ входа в окне Microsoft. Для PIN нужен сохранённый ключ доступа.','Разрешите всплывающие окна для GooM и попробуйте снова.'],
        pl: ['Edytuj profil','Odśwież konto','E-mail zweryfikowany','Kontynuuj z Seznam','Połącz z Seznam','Microsoft: spróbuj ponownie i wybierz inną metodę logowania w oknie Microsoft. PIN wymaga zapisanego klucza dostępu.','Zezwól na wyskakujące okna dla GooM i spróbuj ponownie.']
    };
    const accountLabels = language => accounts[language] || accounts.cs;
    const seznamErrors = {
        cs: ['Přihlaste se znovu původním způsobem a potom propojte Seznam.', 'V účtu Seznam je potřeba e-mailová adresa.'],
        en: ['Sign in again with your usual provider, then link Seznam.', 'Your Seznam account needs an email address.'],
        de: ['Melden Sie sich wie bisher erneut an und verknüpfen Sie dann Seznam.', 'Ihr Seznam-Konto benötigt eine E-Mail-Adresse.'],
        ru: ['Войди привычным способом заново и затем привяжи Seznam.', 'В аккаунте Seznam нужно указать адрес почты.'],
        pl: ['Zaloguj się ponownie dotychczasową metodą, a potem połącz Seznam.', 'Konto Seznam musi mieć adres e-mail.']
    };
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
    const isConflict = error => ['auth/account-exists-with-different-credential','auth/credential-already-in-use',
        'auth/email-already-in-use','auth/provider-already-linked'].includes(error?.code);
    const isCancelled = error => ['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(error?.code);
    function errorMessage(error, id, language, fallback) {
        if (isConflict(error)) return labels(language)[3];
        if (error?.code === 'auth/popup-blocked') return accountLabels(language)[6];
        const messages = seznamErrors[language] || seznamErrors.cs;
        if (error?.code === 'auth/requires-recent-login' && id === 'seznam.cz') return messages[0];
        if (error?.code === 'auth/seznam-email-required') return messages[1];
        return id === 'microsoft.com' ? accountLabels(language)[5] : fallback;
    }
    window.GoomAuthProviders = Object.freeze({ available, provider, labels, accountLabels, setButton, errorMessage, isConflict, isCancelled });
})();
