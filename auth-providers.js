(() => {
    // Turn on the Microsoft button after the provider has been configured in Firebase.
    const microsoftEnabled = false;
    const copy = {
        cs: ['Pokračovat s Microsoftem','Propojit s Googlem','Propojit s Microsoftem','Tento způsob přihlášení je už spojený s jiným účtem GooM. Přihlaste se původním způsobem nebo kontaktujte podporu.','Způsob přihlášení byl připojen.','Nastavení zabezpečení Google'],
        en: ['Continue with Microsoft','Link Google','Link Microsoft','This sign-in method is already associated with another GooM account. Use your original sign-in method or contact support.','Sign-in method linked.','Google security settings'],
        de: ['Mit Microsoft fortfahren','Google verknüpfen','Microsoft verknüpfen','Diese Anmeldemethode gehört bereits zu einem anderen GooM-Konto. Melden Sie sich wie bisher an oder kontaktieren Sie den Support.','Anmeldemethode verknüpft.','Google-Sicherheitseinstellungen'],
        ru: ['Войти через Microsoft','Привязать Google','Привязать Microsoft','Этот способ входа уже связан с другим аккаунтом GooM. Войдите прежним способом или обратитесь в поддержку.','Способ входа привязан.','Настройки защиты Google'],
        pl: ['Kontynuuj z Microsoft','Połącz z Google','Połącz z Microsoft','Ta metoda logowania jest już powiązana z innym kontem GooM. Zaloguj się dotychczasową metodą lub skontaktuj się z pomocą.','Metoda logowania została powiązana.','Ustawienia zabezpieczeń Google']
    };
    const labels = language => copy[language] || copy.cs;
    const available = id => id === 'google.com' || (id === 'microsoft.com' && microsoftEnabled);
    function provider(id) {
        if (!available(id)) throw new Error('Unsupported sign-in provider');
        const result = id === 'google.com' ? new firebase.auth.GoogleAuthProvider() : new firebase.auth.OAuthProvider(id);
        result.setCustomParameters({ prompt: 'select_account' });
        return result;
    }
    const isConflict = error => ['auth/account-exists-with-different-credential','auth/credential-already-in-use',
        'auth/email-already-in-use','auth/provider-already-linked'].includes(error?.code);
    const isCancelled = error => ['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(error?.code);
    window.GoomAuthProviders = Object.freeze({ available, provider, labels, isConflict, isCancelled });
})();
