(() => {
    const nodes = [...document.querySelectorAll('[data-terms-copy]')];
    const copy = {
        cs: Object.fromEntries(nodes.map(node => [node.dataset.termsCopy, node.textContent])),
        en: {
            back: 'Home', language: 'Language', title: 'Terms of use',
            intro: 'These terms apply to the free features of the GooM website and editors. The service is operated by Oleh Bibik.',
            date: 'Effective from 7 December 2026',
            accountTitle: 'Access and account',
            account: 'Sign in with Google, Microsoft or Seznam to use features that require an account. Use an account you are authorised to access. If you suspect someone has misused your account, contact GooM support.',
            projectsTitle: 'Projects and source materials',
            projects: 'You retain the rights to your own drawings and source materials. Import or share other people’s materials only as allowed by law, an applicable licence or permission. Keep copies of important projects as files on your own device.',
            usageTitle: 'Using the editors',
            usage: 'GooM helps you create drawings and prepare project materials. Check the content, scale and dimensions of any output before using it in practice. Respect other users’ rights and do not attempt to access their accounts or projects without permission.',
            supportTitle: 'Privacy and contact',
            support: 'Contact support with questions about using GooM, your account or these terms.',
            privacy: 'Privacy and security'
        },
        de: {
            back: 'Startseite', language: 'Sprache', title: 'Nutzungsbedingungen',
            intro: 'Diese Bedingungen gelten für die kostenlosen Funktionen der GooM-Website und -Editoren. Der Dienst wird von Oleh Bibik betrieben.',
            date: 'Gültig ab 7. Dezember 2026',
            accountTitle: 'Zugang und Konto',
            account: 'Für Funktionen, die ein Konto erfordern, melden Sie sich über Google, Microsoft oder Seznam an. Verwenden Sie ein Konto, auf das Sie zugreifen dürfen. Wenden Sie sich bei Verdacht auf Missbrauch Ihres Kontos an den GooM-Support.',
            projectsTitle: 'Projekte und Vorlagen',
            projects: 'Die Rechte an Ihren eigenen Zeichnungen und Vorlagen bleiben bei Ihnen. Importieren oder teilen Sie fremde Materialien nur, soweit dies gesetzlich, durch eine Lizenz oder mit Erlaubnis zulässig ist. Speichern Sie wichtige Projekte auch als Dateien auf Ihrem eigenen Gerät.',
            usageTitle: 'Nutzung der Editoren',
            usage: 'Mit GooM erstellen Sie Zeichnungen und bereiten Projektunterlagen vor. Prüfen Sie Inhalt, Maßstab und Abmessungen vor dem Einsatz in der Praxis. Respektieren Sie die Rechte anderer Nutzer und versuchen Sie nicht, ohne Erlaubnis auf deren Konten oder Projekte zuzugreifen.',
            supportTitle: 'Datenschutz und Kontakt',
            support: 'Bei Fragen zur Nutzung von GooM, zu Ihrem Konto oder zu diesen Bedingungen wenden Sie sich an den Support.',
            privacy: 'Datenschutz und Sicherheit'
        },
        ru: {
            back: 'На главную', language: 'Язык', title: 'Условия использования',
            intro: 'Эти условия действуют для бесплатных функций сайта и редакторов GooM. Оператор сервиса — Oleh Bibik.',
            date: 'Действуют с 7 декабря 2026 года',
            accountTitle: 'Доступ и аккаунт',
            account: 'Для функций, требующих аккаунта, войдите через Google, Microsoft или Seznam. Используйте аккаунт, к которому у вас есть право доступа. Если вы подозреваете, что вашим аккаунтом воспользовался кто-то ещё, обратитесь в поддержку GooM.',
            projectsTitle: 'Проекты и исходные материалы',
            projects: 'Вы сохраняете права на собственные чертежи и исходные материалы. Импортируйте и передавайте чужие материалы в пределах, разрешённых законом, лицензией или правообладателем. Храните копии важных проектов в виде файлов на своём устройстве.',
            usageTitle: 'Работа в редакторах',
            usage: 'GooM помогает создавать чертежи и подготавливать материалы проекта. Перед применением результата на практике проверьте его содержание, масштаб и размеры. Уважайте права других пользователей и не пытайтесь получить доступ к их аккаунтам или проектам без разрешения.',
            supportTitle: 'Конфиденциальность и контакты',
            support: 'С вопросами об использовании GooM, вашем аккаунте или этих условиях обращайтесь в поддержку.',
            privacy: 'Конфиденциальность и безопасность'
        },
        pl: {
            back: 'Strona główna', language: 'Język', title: 'Warunki korzystania',
            intro: 'Warunki dotyczą bezpłatnych funkcji witryny i edytorów GooM. Operatorem usługi jest Oleh Bibik.',
            date: 'Obowiązują od 7 grudnia 2026 r.',
            accountTitle: 'Dostęp i konto',
            account: 'Aby korzystać z funkcji wymagających konta, zaloguj się przez Google, Microsoft lub Seznam. Korzystaj z konta, do którego masz uprawniony dostęp. Jeśli podejrzewasz, że ktoś użył Twojego konta bez pozwolenia, skontaktuj się z pomocą GooM.',
            projectsTitle: 'Projekty i materiały źródłowe',
            projects: 'Zachowujesz prawa do swoich rysunków i materiałów źródłowych. Importuj lub udostępniaj cudze materiały w zakresie dozwolonym przez prawo, licencję lub zgodę uprawnionej osoby. Zapisuj kopie ważnych projektów jako pliki na swoim urządzeniu.',
            usageTitle: 'Korzystanie z edytorów',
            usage: 'GooM pomaga tworzyć rysunki i przygotowywać materiały projektowe. Przed wykorzystaniem wyniku w praktyce sprawdź jego treść, skalę i wymiary. Szanuj prawa innych użytkowników i nie próbuj uzyskać dostępu do ich kont lub projektów bez pozwolenia.',
            supportTitle: 'Prywatność i kontakt',
            support: 'W razie pytań dotyczących korzystania z GooM, konta lub tych warunków skontaktuj się z pomocą.',
            privacy: 'Prywatność i bezpieczeństwo'
        }
    };

    const selector = document.querySelector('#terms-language');
    let language = new URLSearchParams(location.search).get('lang');
    try { language ||= localStorage.getItem('goom.site.language'); } catch {}
    selector.value = Object.hasOwn(copy, language) ? language : 'cs';

    function render() {
        const selected = selector.value;
        const translation = copy[selected];
        document.documentElement.lang = selected;
        document.title = translation.title + ' · GooM';
        for (const node of nodes) node.textContent = translation[node.dataset.termsCopy];
        document.querySelector('a[href^="/privacy/"]').href = '/privacy/?lang=' + selected;
    }

    selector.addEventListener('change', () => {
        try { localStorage.setItem('goom.site.language', selector.value); } catch {}
        render();
    });
    render();
})();
