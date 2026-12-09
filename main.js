'use strict';
(() => {
  const text={
    cs:{skip:'Přejít na obsah',language:'Jazyk',navEditors:'Editory',navWorkflow:'Jak to funguje',navSupport:'Podpora',eyebrow:'Bezpečnostní systémy. Přímo v prohlížeči.',hero1:'Od výkresu',hero2:'k projektu.',heroDescription:'Rozmístěte prvky, propojte trasy a připravte přehledný podklad pro realizaci. Vyberte si editor pro PZTS nebo kamerový systém.',openPzts:'Otevřít PZTS',openCctv:'Otevřít CCTV',heroNote:'Základní práce zdarma. Pro pro cloud a vlastní pracovní nástroje.',demoProject:'Ukázkový projekt',demoFloor:'01 / PŘÍZEMÍ',demoPzts:'Zabezpečovací systém',demoCctv:'Kamerový systém',demoPztsKey:'Prvky a propojení',demoCctvKey:'Kamery a zorná pole',demoIllustration:'Ilustrační náhled',demoCaption:'Váš systém. Váš pracovní postup.',editorsEyebrow:'VYBERTE SI PRACOVNÍ PROSTOR',editorsTitle:'Dva systémy.\nStejná jistota v plánu.',editorsDescription:'Každý editor má vlastní prvky a nastavení. Začněte rovnou tam, kde je potřebujete.',pztsDescription:'Detektory, moduly a přístupové prvky. Adresace, kabelové trasy a podklady pro zabezpečovací systém.',pztsMeta:'Výkresy · Adresace · Trasy · .TECH',cameraTag:'KAMERY',cctvDescription:'Kamery, záznamová zařízení a síťové prvky. Zorná pole, objektivy a přehledné kamerové plány.',cctvMeta:'Kamery · Zorná pole · Objektivy · .TECH',workflowEyebrow:'OD PRVNÍHO PODKLADU K VÝSTUPU',workflowTitle:'Práce má svůj postup.',step1Title:'Vložte podklad',step1Description:'Začněte výkresem PDF, obrázkem nebo DXF. S Pro přidejte mapu A4 nebo fotografii plánu z tabletu.',step2Title:'Navrhněte systém',step2Description:'Rozmístěte prvky po podlažích, propojte trasy a zkontrolujte adresy. V CCTV nastavte kamery a jejich zorná pole.',step3Title:'Připravte výstup',step3Description:'Uložte projekt pro další úpravy. Exportujte do PDF, obrázku či SVG, nebo připravte tisk jednotlivých podlaží.',pricingEyebrow:'PRO VAŠI PRÁCI',pricingTitle:'Začněte zdarma.\nPokračujte s Pro.',pricingDescription:'Základní editor pro místní práci. Pro, když potřebujete vlastní nástroje a projekty na více zařízeních.',monthly:'Měsíčně',annual:'Ročně',localLabel:'MÍSTNÍ PRÁCE',free:'Zdarma',basicDescription:'Vše potřebné pro první plán a práci na vašem zařízení.',basic1:'Import a úpravy výkresů',basic2:'Místní projektové soubory',basic3:'Export a tisk s vodoznakem',chooseEditor:'Vybrat editor',individualLabel:'PRO JEDNOTLIVCE',perMonth:'/ měsíc',perYear:'/ rok',projectDescription:'Vlastní pracovní prostředí, cloud a čisté výstupy.',pro1:'Až 5 projektů v cloudu',pro2:'Editor nabídek a vlastních ikon',pro3:'Mapy A4, foto plánu na tabletu',pro4:'Hledání prvků a výstupy bez vodoznaku',projectCta:'Pro v PZTS',teamLabel:'Pro PRO TÝM',companyDescription:'Pro pro menší tým, spravovaný z firemního účtu.',company1:'Vše z Pro',company2:'Až 3 další přístupy Pro',company3:'Správa kolegů ve firemním účtu',companyCta:'Firemní účet v PZTS',pricingNote:'Ceny jsou v EUR. Aktuální nabídku a nákup najdete v účtu PZTS. Předplatné CCTV zatím nelze veřejně zakoupit.',supportEyebrow:'JSME NA PŘÍJMU',supportTitle:'Potřebujete se\nna něco zeptat?',faq1q:'Musím něco instalovat?',faq1a:'Editory běží v prohlížeči. Pracovat můžete na počítači nebo tabletu. Na telefonu je k dispozici prohlížení cloudových projektů s Pro.',faq2q:'Mohu pokračovat na jiném zařízení?',faq2a:'S Pro uložte kopii projektu do cloudu a otevřete ji pod stejným účtem. V základní verzi můžete přenést místní projektový soubor.',faq3q:'Jak přidám fotografii plánu?',faq3a:'Na tabletu s Pro zvolte Foto, pořiďte nebo vyberte snímek a upravte čtyři rohy listu. Editor opraví perspektivu a může vyčistit pozadí.',footerLine:'Méně překážek mezi nápadem a plánem.',pageTitle:'GooM — od výkresu k projektu'},
    en:{skip:'Skip to content',language:'Language',navEditors:'Editors',navWorkflow:'How it works',navSupport:'Support',eyebrow:'Security systems. Right in your browser.',hero1:'From drawing',hero2:'to project.',heroDescription:'Place devices, connect cable routes and prepare a clear plan for installation. Choose your editor for an intrusion alarm or camera system.',openPzts:'Open PZTS',openCctv:'Open CCTV',heroNote:'Start with the free editor. Pro adds cloud storage and your own working tools.',demoProject:'Example project',demoFloor:'01 / GROUND FLOOR',demoPzts:'Intrusion alarm system',demoCctv:'Camera system',demoPztsKey:'Devices and connections',demoCctvKey:'Cameras and fields of view',demoIllustration:'Illustrative preview',demoCaption:'Your system. Your workflow.',editorsEyebrow:'CHOOSE YOUR WORKSPACE',editorsTitle:'Two systems.\nOne clear plan.',editorsDescription:'Each editor has its own devices and settings. Start in the workspace that fits your project.',pztsDescription:'Detectors, modules and access devices. Device addresses, cable routes and plans for intrusion alarm systems.',pztsMeta:'Drawings · Addresses · Routes · .TECH',cameraTag:'CAMERAS',cctvDescription:'Cameras, recorders and network equipment. Fields of view, lenses and clear camera plans.',cctvMeta:'Cameras · Coverage · Lenses · .TECH',workflowEyebrow:'FROM YOUR FIRST DRAWING TO THE OUTPUT',workflowTitle:'A workflow that makes sense.',step1Title:'Add your drawing',step1Description:'Start with a PDF, image or DXF. With Pro, add an A4 map or a photograph of the plan from a tablet.',step2Title:'Design your system',step2Description:'Place devices across floors, connect routes and check addresses. In CCTV, configure cameras and their fields of view.',step3Title:'Prepare your output',step3Description:'Save the project for further editing. Export a PDF, image or SVG, or prepare separate floors for printing.',pricingEyebrow:'FOR YOUR WORK',pricingTitle:'Start for free.\nContinue with Pro.',pricingDescription:'A basic editor for local work. Pro when you need custom tools and projects across devices.',monthly:'Monthly',annual:'Annually',localLabel:'LOCAL WORK',free:'Free',basicDescription:'The essentials for your first plan and work on your own device.',basic1:'Import and edit drawings',basic2:'Local project files',basic3:'Export and print with a watermark',chooseEditor:'Choose an editor',individualLabel:'FOR INDIVIDUALS',perMonth:'/ month',perYear:'/ year',projectDescription:'Your own workspace, cloud storage and clean outputs.',pro1:'Up to 5 cloud projects',pro2:'Menu and custom icon editor',pro3:'A4 maps; plan photos on tablets',pro4:'Device search and watermark-free output',projectCta:'Pro in PZTS',teamLabel:'Pro FOR TEAMS',companyDescription:'Pro for a small team, managed from one company account.',company1:'Everything in Pro',company2:'Up to 3 additional Pro accounts',company3:'Manage colleagues in your company account',companyCta:'Company account in PZTS',pricingNote:'Prices are in EUR. See your PZTS account for the current offer and purchase. Public CCTV subscriptions are not yet available.',supportEyebrow:'GET IN TOUCH',supportTitle:'Have a question\nabout your project?',faq1q:'Do I need to install anything?',faq1a:'The editors run in your browser on a computer or tablet. Phones support viewing cloud projects with Pro.',faq2q:'Can I continue on another device?',faq2a:'With Pro, save a copy to the cloud and open it with the same account. In the basic version, transfer the local project file.',faq3q:'How do I add a photograph of a plan?',faq3a:'On a tablet with Pro, choose Photo, capture or select an image and adjust the four paper corners. The editor corrects perspective and can clean the background.',footerLine:'Fewer steps between your idea and your plan.',pageTitle:'GooM — from drawing to project'},
    de:{skip:'Zum Inhalt',language:'Sprache',navEditors:'Editoren',navWorkflow:'So funktioniert es',navSupport:'Support',eyebrow:'Sicherheitssysteme. Direkt im Browser.',hero1:'Vom Grundriss',hero2:'zum Projekt.',heroDescription:'Geräte platzieren, Kabelwege verbinden und einen übersichtlichen Plan für die Installation erstellen. Wählen Sie den Editor für Einbruchmelde- oder Kamerasysteme.',openPzts:'PZTS öffnen',openCctv:'CCTV öffnen',heroNote:'Die Grundfunktionen sind kostenlos. Pro ergänzt Cloud und eigene Werkzeuge.',demoProject:'Beispielprojekt',demoFloor:'01 / ERDGESCHOSS',demoPzts:'Einbruchmeldesystem',demoCctv:'Kamerasystem',demoPztsKey:'Geräte und Verbindungen',demoCctvKey:'Kameras und Sichtfelder',demoIllustration:'Beispielansicht',demoCaption:'Ihr System. Ihr Arbeitsablauf.',editorsEyebrow:'ARBEITSBEREICH WÄHLEN',editorsTitle:'Zwei Systeme.\nEin klarer Plan.',editorsDescription:'Jeder Editor hat eigene Geräte und Einstellungen. Beginnen Sie im passenden Arbeitsbereich.',pztsDescription:'Melder, Module und Zutrittsgeräte. Adressierung, Kabelwege und Pläne für Einbruchmeldesysteme.',pztsMeta:'Grundrisse · Adressen · Kabelwege · .TECH',cameraTag:'KAMERAS',cctvDescription:'Kameras, Rekorder und Netzwerkgeräte. Sichtfelder, Objektive und übersichtliche Kamerapläne.',cctvMeta:'Kameras · Sichtfelder · Objektive · .TECH',workflowEyebrow:'VOM ERSTEN GRUNDRISS ZUR AUSGABE',workflowTitle:'Ein klarer Arbeitsablauf.',step1Title:'Grundriss hinzufügen',step1Description:'Mit PDF, Bild oder DXF beginnen. Mit Pro eine A4-Karte oder ein Planfoto vom Tablet hinzufügen.',step2Title:'System planen',step2Description:'Geräte auf Etagen platzieren, Kabelwege verbinden und Adressen prüfen. In CCTV Kameras und Sichtfelder einstellen.',step3Title:'Ausgabe vorbereiten',step3Description:'Das Projekt zur weiteren Bearbeitung speichern. Als PDF, Bild oder SVG exportieren oder einzelne Etagen drucken.',pricingEyebrow:'FÜR IHRE ARBEIT',pricingTitle:'Kostenlos beginnen.\nMit Pro weiterarbeiten.',pricingDescription:'Der Basis-Editor für lokale Arbeit. Pro für eigene Werkzeuge und Projekte auf mehreren Geräten.',monthly:'Monatlich',annual:'Jährlich',localLabel:'LOKALE ARBEIT',free:'Kostenlos',basicDescription:'Die Grundlagen für Ihren ersten Plan und die Arbeit auf Ihrem Gerät.',basic1:'Grundrisse importieren und bearbeiten',basic2:'Lokale Projektdateien',basic3:'Export und Druck mit Wasserzeichen',chooseEditor:'Editor wählen',individualLabel:'FÜR EINZELPERSONEN',perMonth:'/ Monat',perYear:'/ Jahr',projectDescription:'Eigener Arbeitsbereich, Cloud und Ausgaben ohne Wasserzeichen.',pro1:'Bis zu 5 Cloud-Projekte',pro2:'Menü- und Symboleditor',pro3:'A4-Karten; Planfotos auf Tablets',pro4:'Gerätesuche und Ausgabe ohne Wasserzeichen',projectCta:'Pro in PZTS',teamLabel:'Pro FÜR TEAMS',companyDescription:'Pro für ein kleines Team, verwaltet im Firmenkonto.',company1:'Alles aus Pro',company2:'Bis zu 3 zusätzliche Pro-Konten',company3:'Kollegen im Firmenkonto verwalten',companyCta:'Firmenkonto in PZTS',pricingNote:'Preise in EUR. Aktuelles Angebot und Kauf finden Sie im PZTS-Konto. Öffentliche CCTV-Abonnements sind noch nicht verfügbar.',supportEyebrow:'KONTAKT',supportTitle:'Haben Sie Fragen\nzu Ihrem Projekt?',faq1q:'Muss ich etwas installieren?',faq1a:'Die Editoren laufen im Browser auf Computer oder Tablet. Auf dem Smartphone können Sie mit Pro Cloud-Projekte ansehen.',faq2q:'Kann ich auf einem anderen Gerät weiterarbeiten?',faq2a:'Mit Pro eine Kopie in der Cloud speichern und mit demselben Konto öffnen. In der Basisversion die lokale Projektdatei übertragen.',faq3q:'Wie füge ich ein Planfoto hinzu?',faq3a:'Auf einem Tablet mit Pro Foto wählen, ein Bild aufnehmen oder auswählen und die vier Papierecken anpassen. Der Editor korrigiert die Perspektive und kann den Hintergrund bereinigen.',footerLine:'Weniger Schritte von der Idee zum Plan.',pageTitle:'GooM — vom Grundriss zum Projekt'},
    ru:{skip:'Перейти к содержимому',language:'Язык',navEditors:'Редакторы',navWorkflow:'Как это работает',navSupport:'Поддержка',eyebrow:'Системы безопасности. Прямо в браузере.',hero1:'От чертежа',hero2:'к проекту.',heroDescription:'Разместите устройства, соедините трассы и подготовьте понятный план для монтажа. Выберите редактор охранной сигнализации или видеонаблюдения.',openPzts:'Открыть PZTS',openCctv:'Открыть CCTV',heroNote:'Базовая работа бесплатна. Pro добавляет облако и собственные рабочие инструменты.',demoProject:'Пример проекта',demoFloor:'01 / ПЕРВЫЙ ЭТАЖ',demoPzts:'Охранная сигнализация',demoCctv:'Видеонаблюдение',demoPztsKey:'Устройства и соединения',demoCctvKey:'Камеры и зоны обзора',demoIllustration:'Иллюстрация размещения',demoCaption:'Ваша система. Ваш порядок работы.',editorsEyebrow:'ВЫБЕРИТЕ РАБОЧУЮ СРЕДУ',editorsTitle:'Две системы.\nОдин понятный план.',editorsDescription:'У каждого редактора свои устройства и настройки. Начните в подходящей среде.',pztsDescription:'Датчики, модули и устройства доступа. Адресация, кабельные трассы и планы охранной сигнализации.',pztsMeta:'Чертежи · Адресация · Трассы · .TECH',cameraTag:'КАМЕРЫ',cctvDescription:'Камеры, регистраторы и сетевые устройства. Зоны обзора, объективы и понятные планы видеонаблюдения.',cctvMeta:'Камеры · Зоны обзора · Объективы · .TECH',workflowEyebrow:'ОТ ИСХОДНОГО ПЛАНА ДО ГОТОВОГО ФАЙЛА',workflowTitle:'Всё в рабочем порядке.',step1Title:'Добавьте подложку',step1Description:'Начните с PDF, изображения или DXF. В Pro доступны карта A4 и фотография плана с планшета.',step2Title:'Спроектируйте систему',step2Description:'Разместите устройства по этажам, соедините трассы и проверьте адреса. В CCTV настройте камеры и зоны обзора.',step3Title:'Подготовьте результат',step3Description:'Сохраните проект для следующих изменений. Экспортируйте PDF, изображение или SVG либо подготовьте печать отдельных этажей.',pricingEyebrow:'ДЛЯ ВАШЕЙ РАБОТЫ',pricingTitle:'Начните бесплатно.\nПродолжите с Pro.',pricingDescription:'Базовый редактор для локальной работы. Pro — для собственных инструментов и проектов на разных устройствах.',monthly:'В месяц',annual:'В год',localLabel:'ЛОКАЛЬНАЯ РАБОТА',free:'Бесплатно',basicDescription:'Всё необходимое для первого плана и работы на своём устройстве.',basic1:'Импорт и редактирование чертежей',basic2:'Локальные файлы проектов',basic3:'Экспорт и печать с водяным знаком',chooseEditor:'Выбрать редактор',individualLabel:'ДЛЯ ОДНОГО ПОЛЬЗОВАТЕЛЯ',perMonth:'/ месяц',perYear:'/ год',projectDescription:'Свои инструменты, облако и результат без водяных знаков.',pro1:'До 5 проектов в облаке',pro2:'Редактор меню и собственных значков',pro3:'Карты A4, фото плана с планшета',pro4:'Поиск устройств и вывод без водяного знака',projectCta:'Pro в PZTS',teamLabel:'Pro ДЛЯ КОМАНДЫ',companyDescription:'Pro для небольшой команды с управлением в аккаунте компании.',company1:'Все возможности Pro',company2:'До 3 дополнительных аккаунтов Pro',company3:'Управление коллегами в аккаунте компании',companyCta:'Аккаунт компании в PZTS',pricingNote:'Цены в EUR. Актуальное предложение и покупка — в аккаунте PZTS. Публичная покупка подписки CCTV пока недоступна.',supportEyebrow:'НА СВЯЗИ',supportTitle:'Есть вопросы\nпо вашему проекту?',faq1q:'Нужно что-нибудь устанавливать?',faq1a:'Редакторы работают в браузере компьютера или планшета. На телефоне доступен просмотр облачных проектов с Pro.',faq2q:'Можно продолжить на другом устройстве?',faq2a:'В Pro сохраните копию в облако и откройте её под тем же аккаунтом. В базовой версии можно перенести локальный файл проекта.',faq3q:'Как добавить фотографию плана?',faq3a:'На планшете с Pro выберите Фото, сделайте или загрузите снимок и поправьте четыре угла листа. Редактор исправит перспективу и сможет очистить фон.',footerLine:'Меньше шагов от идеи до плана.',pageTitle:'GooM — от чертежа к проекту'}
  };
  for(const [lang,label] of Object.entries({cs:'Příručka',en:'Manual',de:'Anleitung',ru:'Руководство'}))text[lang].manualLink=label;
  const communityCopy={"cs":{"statsProjects":"Vytvořených projektů","statsSince":"Nové projekty od 20. 11. 2026","statsHours":"Hodin společné práce","statsActive":"Aktivní čas ve všech programech","timelineTitle":"CO V GOOM NAJDETE","timelineProject":"Projekt","timelineProjectText":"Vlastní plán a společný účet","timelineDrawing":"Podklad","timelineDrawingText":"PDF, obrázek, DXF nebo mapa","timelineTools":"Nástroje","timelineToolsText":"Značky, vedení a legenda","timelineSearch":"Vyhledávání","timelineSearchText":"Prvky podle adresy","timelineFloors":"Podlaží","timelineFloorsText":"Přehledný řez budovou","timelineOutput":"Výstup","timelineOutputText":"Projekt, PDF, SVG, DXF a tisk"},"en":{"statsProjects":"Projects created","statsSince":"New projects since 20 Nov 2026","statsHours":"Hours working together","statsActive":"Active time across all apps","timelineTitle":"WHAT YOU GET IN GOOM","timelineProject":"Project","timelineProjectText":"Your plan and one shared account","timelineDrawing":"Background","timelineDrawingText":"PDF, image, DXF or map","timelineTools":"Tools","timelineToolsText":"Symbols, cables and legend","timelineSearch":"Search","timelineSearchText":"Find devices by address","timelineFloors":"Floors","timelineFloorsText":"A clear building section","timelineOutput":"Output","timelineOutputText":"Project, PDF, SVG, DXF and print"},"de":{"statsProjects":"Erstellte Projekte","statsSince":"Neue Projekte seit 20.11.2026","statsHours":"Gemeinsame Arbeitsstunden","statsActive":"Aktive Zeit in allen Programmen","timelineTitle":"DAS BIETET GOOM","timelineProject":"Projekt","timelineProjectText":"Ihr Plan und ein gemeinsames Konto","timelineDrawing":"Unterlage","timelineDrawingText":"PDF, Bild, DXF oder Karte","timelineTools":"Werkzeuge","timelineToolsText":"Symbole, Leitungen und Legende","timelineSearch":"Suche","timelineSearchText":"Geräte nach Adresse","timelineFloors":"Etagen","timelineFloorsText":"Übersichtlicher Gebäudeschnitt","timelineOutput":"Ausgabe","timelineOutputText":"Projekt, PDF, SVG, DXF und Druck"},"ru":{"statsProjects":"Создано проектов","statsSince":"Новые проекты с 20.11.2026","statsHours":"Часов общей работы","statsActive":"Активное время во всех программах","timelineTitle":"ЧТО ЕСТЬ В GOOM","timelineProject":"Проект","timelineProjectText":"Свой план и единый аккаунт","timelineDrawing":"Подложка","timelineDrawingText":"PDF, изображение, DXF или карта","timelineTools":"Инструменты","timelineToolsText":"Обозначения, кабели и легенда","timelineSearch":"Поиск","timelineSearchText":"Устройства по адресу","timelineFloors":"Этажи","timelineFloorsText":"Наглядный срез здания","timelineOutput":"Вывод","timelineOutputText":"Проект, PDF, SVG, DXF и печать"}};Object.keys(communityCopy).forEach(lang=>Object.assign(text[lang],communityCopy[lang]));
  const pricingCopy={
    cs:{recommended:'Doporučujeme',forTeams:'Pro týmy',basic4:'Světlý a tmavý režim výkresu',basic5:'Průvodce prvním projektem',everythingBasic:'Vše ze základního tarifu',currencyNote:'Účtováno v EUR. Částky v CZK jsou orientační (kurz 24,425 CZK/EUR, 13. 11. 2026).'},
    en:{recommended:'Recommended',forTeams:'For teams',basic4:'Light and dark drawing modes',basic5:'First project guide',everythingBasic:'Everything in Basic',currencyNote:'Billed in EUR. CZK amounts are estimates (24.425 CZK/EUR, 13 Nov 2026).'},
    de:{recommended:'Empfohlen',forTeams:'Für Teams',basic4:'Heller und dunkler Grundrissmodus',basic5:'Anleitung für das erste Projekt',everythingBasic:'Alles aus Basic',currencyNote:'Abrechnung in EUR. CZK-Beträge sind Richtwerte (24,425 CZK/EUR, 13.11.2026).'},
    ru:{recommended:'Рекомендуем',forTeams:'Для команды',basic4:'Светлый и тёмный режим чертежа',basic5:'Помощник первого проекта',everythingBasic:'Всё из Basic',currencyNote:'Оплата в EUR. Суммы в CZK ориентировочные (курс 24,425 CZK/EUR, 13.11.2026).'}
  };Object.keys(pricingCopy).forEach(lang=>Object.assign(text[lang],pricingCopy[lang]));
  const launchCopy={"cs":{"eyebrow":"NAVRHUJTE. INSTALUJTE. MĚJTE Z VÝSLEDKU RADOST.","heroDescription":"Od prvního podkladu k přehlednému plánu. Zařízení, trasy a podlaží na jednom místě. Vyberte si svůj editor.","makerEyebrow":"Z PRAXE DO PRAXE","makerTitle":"Od projektantů pro projektanty.","makerLead":"Od montérů a techniků pro montéry a techniky.","makerText":"Děláme složité věci jednoduchými. Aby práce přinášela radost a výsledek fungoval přesně tak, jak jste si jej představovali.","importExport":"Import / export","vectorExport":"Vektorový export","oneAccount":"Jeden účet. Oba editory.","popularChoice":"OBLÍBENÁ VOLBA","recommended":"DOPORUČUJEME","localLabel":"Pro místní práci","forTeams":"Pro týmy","formatsEyebrow":"VAŠE PRÁCE POKRAČUJE DÁL","formatsTitle":"Otevřené formáty.\nJeden přístup.","vectorTitle":"Připravte plán pro další práci.","vectorText":"Importujte DXF. Exportujte vektorové čáry, zařízení a text do DXF nebo SVG. Fotografie a satelitní snímky zůstávají rastrové; DXF exportuje vektorovou část plánu.","ssoTitle":"Jeden účet GooM. PZTS i CCTV.","ssoText":"Přihlaste se přes Google, Microsoft nebo Seznam. Na stejném prohlížeči a doméně goom.cz můžete přejít mezi editory bez opakovaného přihlášení. Oprávnění Pro se řídí vaším tarifem pro danou aplikaci.","rightsLink":"Duševní vlastnictví"},"en":{"eyebrow":"DESIGN. INSTALL. ENJOY THE RESULT.","heroDescription":"From your first drawing to a clear plan. Devices, routes and floors in one workspace. Choose your editor.","makerEyebrow":"BUILT FROM EXPERIENCE","makerTitle":"By designers, for designers.","makerLead":"By installers and technicians, for installers and technicians.","makerText":"We make complex things simple. So your work feels rewarding and the result comes together just as you intended.","importExport":"Import / export","vectorExport":"Vector export","oneAccount":"One account. Both editors.","popularChoice":"POPULAR CHOICE","recommended":"RECOMMENDED","localLabel":"For local work","forTeams":"For teams","formatsEyebrow":"TAKE YOUR WORK FURTHER","formatsTitle":"Open formats.\nOne sign-in.","vectorTitle":"A plan ready for your next step.","vectorText":"Import DXF. Export vector lines, devices and text to DXF or SVG. Photos and satellite imagery remain raster images; DXF exports the vector part of the plan.","ssoTitle":"One GooM account. PZTS and CCTV.","ssoText":"Sign in with Google, Microsoft or Seznam. In the same browser on goom.cz, move between editors without signing in again. Pro access follows your plan for each application.","rightsLink":"Intellectual property"},"de":{"eyebrow":"PLANEN. INSTALLIEREN. AM ERGEBNIS FREUEN.","heroDescription":"Von der ersten Zeichnung zum klaren Plan. Geräte, Leitungen und Etagen in einem Arbeitsbereich. Wählen Sie Ihren Editor.","makerEyebrow":"AUS DER PRAXIS","makerTitle":"Von Planern für Planer.","makerLead":"Von Monteuren und Technikern für Monteure und Techniker.","makerText":"Wir machen Komplexes einfach. Damit die Arbeit Freude macht und das Ergebnis genau so funktioniert, wie Sie es sich vorgestellt haben.","importExport":"Import / Export","vectorExport":"Vektorexport","oneAccount":"Ein Konto. Beide Editoren.","popularChoice":"BELIEBTE WAHL","recommended":"EMPFOHLEN","localLabel":"Für lokale Arbeit","forTeams":"Für Teams","formatsEyebrow":"FÜR DEN NÄCHSTEN ARBEITSSCHRITT","formatsTitle":"Offene Formate.\nEine Anmeldung.","vectorTitle":"Ein Plan für die weitere Bearbeitung.","vectorText":"DXF importieren. Vektorlinien, Geräte und Text als DXF oder SVG exportieren. Fotos und Satellitenbilder bleiben Rasterbilder; DXF exportiert den Vektoranteil des Plans.","ssoTitle":"Ein GooM-Konto. PZTS und CCTV.","ssoText":"Anmeldung mit Google, Microsoft oder Seznam. Im selben Browser auf goom.cz wechseln Sie ohne erneute Anmeldung zwischen den Editoren. Der Pro-Zugang richtet sich nach Ihrem Tarif für die jeweilige Anwendung.","rightsLink":"Geistiges Eigentum"},"ru":{"eyebrow":"ПРОЕКТИРУЙТЕ. МОНТИРУЙТЕ. РАДУЙТЕСЬ РЕЗУЛЬТАТУ.","heroDescription":"От первого чертежа до понятного плана. Устройства, трассы и этажи в одной рабочей среде. Выберите свой редактор.","makerEyebrow":"ИЗ ПРАКТИКИ В ПРАКТИКУ","makerTitle":"От проектантов — проектантам.","makerLead":"От монтажников и техников — монтажникам и техникам.","makerText":"Мы делаем сложное простым. Чтобы работа приносила радость, а результат получался именно таким, каким вы его задумали.","importExport":"Импорт / экспорт","vectorExport":"Векторный экспорт","oneAccount":"Один аккаунт. Два редактора.","popularChoice":"ПОПУЛЯРНЫЙ ВЫБОР","recommended":"РЕКОМЕНДОВАН","localLabel":"Для локальной работы","forTeams":"Для команды","formatsEyebrow":"ДЛЯ СЛЕДУЮЩЕГО ЭТАПА РАБОТЫ","formatsTitle":"Открытые форматы.\nЕдиный вход.","vectorTitle":"План, с которым удобно работать дальше.","vectorText":"Импортируйте DXF. Экспортируйте векторные линии, устройства и текст в DXF или SVG. Фото и спутниковые снимки остаются растровыми изображениями; DXF сохраняет векторную часть плана.","ssoTitle":"Один аккаунт GooM. PZTS и CCTV.","ssoText":"Войдите через Google, Microsoft или Seznam. В том же браузере на goom.cz можно переходить между редакторами без повторного входа. Доступ Pro определяется вашим тарифом для каждой программы.","rightsLink":"Интеллектуальная собственность"}};Object.keys(launchCopy).forEach(lang=>Object.assign(text[lang],launchCopy[lang]));
  const polishCopy={"cs":{"pricingEyebrow":"TARIFY","popularChoice":"Nejlepší volba","projectCta":"Pro","companyCta":"Team","basicCta":"Free","comingSoon":"Brzy","programLabel":"Program","pricingNote":"Ceny jsou v EUR. Aktuální nabídku a nákup najdete v účtu vybraného editoru.","cctvPricingNote":"Ceny v EUR. Veřejný nákup předplatného CCTV zatím není dostupný. Svůj přístup ověříte v účtu CCTV."},"en":{"pricingEyebrow":"PLANS","popularChoice":"Best choice","projectCta":"Pro","companyCta":"Team","basicCta":"Free","comingSoon":"Soon","programLabel":"Program","pricingNote":"Prices are in EUR. Open the selected editor account for the current offer and purchase.","cctvPricingNote":"Prices in EUR. Public CCTV subscription checkout is not available yet. Check your access in your CCTV account."},"de":{"pricingEyebrow":"TARIFE","popularChoice":"Beste Wahl","projectCta":"Pro","companyCta":"Team","basicCta":"Free","comingSoon":"Bald","programLabel":"Programm","pricingNote":"Preise in EUR. Aktuelles Angebot und Kauf finden Sie im Konto des gewählten Editors.","cctvPricingNote":"Preise in EUR. Der öffentliche Kauf von CCTV-Abonnements ist noch nicht verfügbar. Prüfen Sie Ihren Zugang im CCTV-Konto."},"ru":{"pricingEyebrow":"ТАРИФЫ","popularChoice":"Лучший выбор","projectCta":"Pro","companyCta":"Team","basicCta":"Free","comingSoon":"Скоро","programLabel":"Программа","pricingNote":"Цены в EUR. Актуальное предложение и покупка доступны в аккаунте выбранного редактора.","cctvPricingNote":"Цены в EUR. Публичная покупка подписки CCTV пока недоступна. Свой доступ можно проверить в аккаунте CCTV."}};Object.keys(polishCopy).forEach(lang=>Object.assign(text[lang],polishCopy[lang]));
  const epsLaunchText={"cs":{"openEps":"Otevřít EPS","epsDescription":"Požární hlásiče, ústředny, signalizace a řídicí moduly. Adresné smyčky, kabelové trasy a přehledná dokumentace požární signalizace.","epsMeta":"31 typů zařízení · Smyčky · Trasy · .TECH","fireTag":"POŽÁRNÍ SIGNALIZACE","epsPricingNote":"EPS můžete začít používat zdarma. Přístup Pro pro EPS se spravuje samostatně; veřejný nákup zatím není připojen.","editorsTitle":"Tři systémy.\nStejná jistota v plánu.","oneAccount":"Jeden účet. Tři editory.","heroDescription":"Rozmístěte prvky, propojte trasy a připravte přehledný podklad pro realizaci. Zabezpečení, požární signalizace i kamerové systémy.","ssoTitle":"Jeden účet GooM. PZTS, EPS i CCTV."},"en":{"openEps":"Open EPS","epsDescription":"Fire detectors, control panels, alarm devices and control modules. Addressable loops, cable routes and clear fire alarm documentation.","epsMeta":"31 device types · Loops · Routes · .TECH","fireTag":"FIRE ALARM","epsPricingNote":"Start using EPS for free. EPS Pro access is managed separately; public checkout is not connected yet.","editorsTitle":"Three systems.\nOne clear plan.","oneAccount":"One account. Three editors.","heroDescription":"Place devices, connect cable routes and prepare a clear installation plan. Intruder alarms, fire alarms and camera systems.","ssoTitle":"One GooM account. PZTS, EPS and CCTV."},"de":{"openEps":"EPS öffnen","epsDescription":"Brandmelder, Zentralen, Signalgeber und Steuermodule. Adressierte Ringleitungen, Kabelwege und übersichtliche Brandmeldedokumentation.","epsMeta":"31 Gerätetypen · Ringleitungen · Leitungen · .TECH","fireTag":"BRANDMELDUNG","epsPricingNote":"EPS kostenlos nutzen. Pro-Zugriff für EPS wird separat verwaltet; der öffentliche Kauf ist noch nicht angeschlossen.","editorsTitle":"Drei Systeme.\nEin klarer Plan.","oneAccount":"Ein Konto. Drei Editoren.","heroDescription":"Geräte platzieren, Kabelwege verbinden und einen übersichtlichen Montageplan vorbereiten. Einbruch-, Brandmelde- und Kamerasysteme.","ssoTitle":"Ein GooM-Konto. PZTS, EPS und CCTV."},"ru":{"openEps":"Открыть EPS","epsDescription":"Пожарные извещатели, централи, оповещатели и модули управления. Адресные шлейфы, кабельные трассы и понятная документация пожарной сигнализации.","epsMeta":"31 тип устройств · Шлейфы · Трассы · .TECH","fireTag":"ПОЖАРНАЯ СИГНАЛИЗАЦИЯ","epsPricingNote":"EPS можно использовать бесплатно. Доступ Pro для EPS управляется отдельно; публичная покупка пока не подключена.","editorsTitle":"Три системы.\nОдин понятный план.","oneAccount":"Один аккаунт. Три редактора.","heroDescription":"Расставьте устройства, соедините трассы и подготовьте понятный план для монтажа. Охранная сигнализация, пожарная безопасность и камеры.","ssoTitle":"Один аккаунт GooM. PZTS, EPS и CCTV."}};
  for(const [locale,words]of Object.entries(epsLaunchText))Object.assign(text[locale],words);
  const networkLaunchCopy={"cs":{"openPzts":"Zabezpečovací systém","openEps":"Požární signalizace","openCctv":"Kamerový systém","openSk":"Datové sítě a internet","skDescription":"Datové rozvaděče, přepínače, routery, Wi-Fi a zásuvky. Metalické i optické propojení, adresace a dokumentace strukturované kabeláže.","skMeta":"31 typů zařízení · Datové body · Trasy · .TECH","networkTag":"DATOVÉ SÍTĚ","skPricingNote":"SK můžete začít používat zdarma. Přístup Pro pro SK se spravuje samostatně; veřejný nákup zatím není připojen.","editorsTitle":"Čtyři systémy.\nJedna pracovní logika.","oneAccount":"Jeden účet. Čtyři editory.","ssoTitle":"Jeden účet GooM. PZTS, EPS, CCTV a SK.","heroDescription":"Zabezpečení, požární signalizace, kamery i datové sítě. Rozmístěte prvky, propojte trasy a připravte přehledný podklad pro realizaci."},"en":{"openPzts":"Intruder and hold-up alarms","openEps":"Fire detection and alarms","openCctv":"Video surveillance","openSk":"Data networks and internet","skDescription":"Network cabinets, switches, routers, Wi-Fi and data outlets. Copper and fiber connections, point addressing and structured cabling documentation.","skMeta":"31 device types · Data points · Routes · .TECH","networkTag":"DATA NETWORKS","skPricingNote":"Start using SK for free. SK Pro access is managed separately; public checkout is not connected yet.","editorsTitle":"Four systems.\nOne familiar workflow.","oneAccount":"One account. Four editors.","ssoTitle":"One GooM account. PZTS, EPS, CCTV and SK.","heroDescription":"Intruder alarms, fire alarms, video surveillance and data networks. Place devices, connect routes and prepare a clear installation plan."},"de":{"openPzts":"Einbruch- und Überfallalarm","openEps":"Brandmeldeanlagen","openCctv":"Videoüberwachung","openSk":"Datennetze und Internet","skDescription":"Netzwerkschränke, Switches, Router, WLAN und Datendosen. Kupfer- und Glasfaserverbindungen, Punktadressierung und Dokumentation strukturierter Verkabelung.","skMeta":"31 Gerätetypen · Datenpunkte · Leitungen · .TECH","networkTag":"DATENNETZE","skPricingNote":"SK kostenlos nutzen. Pro-Zugriff für SK wird separat verwaltet; der öffentliche Kauf ist noch nicht angeschlossen.","editorsTitle":"Vier Systeme.\nEin vertrauter Ablauf.","oneAccount":"Ein Konto. Vier Editoren.","ssoTitle":"Ein GooM-Konto. PZTS, EPS, CCTV und SK.","heroDescription":"Einbruch- und Brandmeldeanlagen, Videoüberwachung und Datennetze. Geräte platzieren, Leitungen verbinden und klare Montagepläne vorbereiten."},"ru":{"openPzts":"Охранная сигнализация","openEps":"Пожарная сигнализация","openCctv":"Видеонаблюдение","openSk":"Сети и интернет","skDescription":"Сетевые шкафы, коммутаторы, роутеры, Wi-Fi и розетки. Медные и оптические связи, адресация точек и документация структурированной кабельной сети.","skMeta":"31 тип устройств · Сетевые точки · Трассы · .TECH","networkTag":"СЕТИ И ИНТЕРНЕТ","skPricingNote":"SK можно использовать бесплатно. Доступ Pro для SK управляется отдельно; публичная покупка пока не подключена.","editorsTitle":"Четыре системы.\nОдин знакомый подход.","oneAccount":"Один аккаунт. Четыре редактора.","ssoTitle":"Один аккаунт GooM. PZTS, EPS, CCTV и SK.","heroDescription":"Охранная и пожарная сигнализация, видеонаблюдение, сети и интернет. Расставьте устройства, соедините трассы и подготовьте понятный план для монтажа."}};
  for(const [locale,words]of Object.entries(networkLaunchCopy))Object.assign(text[locale],words);
  const suiteCopy={"cs":{"projectDescription":"Vlastní nástroje, cloud a čisté výstupy ve všech čtyřech editorech.","oneAccount":"Jeden účet. Čtyři editory.","ssoTitle":"Jeden účet GooM. PZTS, EPS, CCTV i SK.","ssoText":"Přihlaste se přes Google, Microsoft nebo Seznam. Na goom.cz přecházíte mezi editory bez opakovaného přihlášení. Jedno předplatné Pro zahrnuje PZTS, EPS, CCTV i SK.","pricingNote":"Jedno předplatné pro PZTS, EPS, CCTV a SK. Vyberte editor, ve kterém chcete začít. Online platby připravujeme.","epsPricingNote":"Jedno předplatné pro PZTS, EPS, CCTV a SK. Vyberte editor, ve kterém chcete začít. Online platby připravujeme.","cctvPricingNote":"Jedno předplatné pro PZTS, EPS, CCTV a SK. Vyberte editor, ve kterém chcete začít. Online platby připravujeme.","skPricingNote":"Jedno předplatné pro PZTS, EPS, CCTV a SK. Vyberte editor, ve kterém chcete začít. Online platby připravujeme."},"en":{"projectDescription":"Your tools, cloud and clean output in all four editors.","oneAccount":"One account. Four editors.","ssoTitle":"One GooM account. PZTS, EPS, CCTV and SK.","ssoText":"Sign in with Google, Microsoft or Seznam. Move between editors on goom.cz without signing in again. One Pro subscription includes PZTS, EPS, CCTV and SK.","pricingNote":"One subscription for PZTS, EPS, CCTV and SK. Choose the editor to start in. Online payments are coming soon.","epsPricingNote":"One subscription for PZTS, EPS, CCTV and SK. Choose the editor to start in. Online payments are coming soon.","cctvPricingNote":"One subscription for PZTS, EPS, CCTV and SK. Choose the editor to start in. Online payments are coming soon.","skPricingNote":"One subscription for PZTS, EPS, CCTV and SK. Choose the editor to start in. Online payments are coming soon."},"de":{"projectDescription":"Eigene Werkzeuge, Cloud und saubere Ausgaben in allen vier Editoren.","oneAccount":"Ein Konto. Vier Editoren.","ssoTitle":"Ein GooM-Konto. PZTS, EPS, CCTV und SK.","ssoText":"Mit Google, Microsoft oder Seznam anmelden. Auf goom.cz ohne erneute Anmeldung zwischen den Editoren wechseln. Ein Pro-Abonnement umfasst PZTS, EPS, CCTV und SK.","pricingNote":"Ein Abonnement für PZTS, EPS, CCTV und SK. Den gewünschten Editor wählen. Online-Zahlungen folgen in Kürze.","epsPricingNote":"Ein Abonnement für PZTS, EPS, CCTV und SK. Den gewünschten Editor wählen. Online-Zahlungen folgen in Kürze.","cctvPricingNote":"Ein Abonnement für PZTS, EPS, CCTV und SK. Den gewünschten Editor wählen. Online-Zahlungen folgen in Kürze.","skPricingNote":"Ein Abonnement für PZTS, EPS, CCTV und SK. Den gewünschten Editor wählen. Online-Zahlungen folgen in Kürze."},"ru":{"projectDescription":"Свои инструменты, облако и чистые результаты во всех четырёх программах.","oneAccount":"Один аккаунт. Четыре программы.","ssoTitle":"Один аккаунт GooM. PZTS, EPS, CCTV и SK.","ssoText":"Входите через Google, Microsoft или Seznam. Переходите между программами на goom.cz без повторного входа. Одна подписка Pro включает PZTS, EPS, CCTV и SK.","pricingNote":"Одна подписка для PZTS, EPS, CCTV и SK. Выберите программу, в которой начнёте работу. Онлайн-оплата скоро появится.","epsPricingNote":"Одна подписка для PZTS, EPS, CCTV и SK. Выберите программу, в которой начнёте работу. Онлайн-оплата скоро появится.","cctvPricingNote":"Одна подписка для PZTS, EPS, CCTV и SK. Выберите программу, в которой начнёте работу. Онлайн-оплата скоро появится.","skPricingNote":"Одна подписка для PZTS, EPS, CCTV и SK. Выберите программу, в которой начнёте работу. Онлайн-оплата скоро появится."}};
  for(const[locale,words]of Object.entries(suiteCopy))Object.assign(text[locale],words);
  for(const[locale,label]of Object.entries({cs:'PZTS · EPS · CCTV · SK — jedno předplatné',en:'PZTS · EPS · CCTV · SK — one subscription',de:'PZTS · EPS · CCTV · SK — ein Abonnement',ru:'PZTS · EPS · CCTV · SK — одна подписка'}))text[locale].suitePrograms=label;
  text.pl=window.GOOM_SITE_POLISH;
  const tutorialCopy = {
    cs: {
      tutorialTitle: 'První výkres krok za krokem',
      tutorialDevicesTitle: "Pracujte na různých zařízeních",
      tutorialDevicesScenes: "Zvolit ilustraci",
      tutorialDevicesPhotoLabel: "Foto plánu",
      tutorialDevicesTabletLabel: "Tablet",
      tutorialDevicesDesktopLabel: "Počítač",
      tutorialDevicesPhoto: "S tarifem Pro vyfoťte papírový plán přímo z editoru na tabletu.",
      tutorialDevicesEdit: "Upravte výkres na tabletu nebo počítači.",
      tutorialDevicesCloud: "Uložte projekt do GooM Cloud a otevřete ho na druhém zařízení pod stejným účtem.",
      tutorialDevicesLink: "Více o práci na různých zařízeních",
      tutorialRoutesTitle: 'Propojte zařízení a přidejte legendu',
      tutorialRoutesDraw: 'Nástrojem Hlavní trasa nakreslete vedení.',
      tutorialRoutesConnect: 'Vyberte zařízení a klikněte na trasu v místě připojení.',
      tutorialRoutesLegend: 'V horní liště zapněte legendu použitých značek.',
      tutorialRoutesImage: 'Zvětšit snímek trasy a legendy',
      tutorialRoutesLink: 'Více o hlavní trase'
    },
    en: {
      tutorialTitle: 'Your first drawing, step by step',
      tutorialDevicesTitle: "Work across devices",
      tutorialDevicesScenes: "Choose an illustration",
      tutorialDevicesPhotoLabel: "Photo of the plan",
      tutorialDevicesTabletLabel: "Tablet",
      tutorialDevicesDesktopLabel: "Computer",
      tutorialDevicesPhoto: "With Pro, photograph a paper plan from the editor on your tablet.",
      tutorialDevicesEdit: "Edit your drawing on a tablet or computer.",
      tutorialDevicesCloud: "Save the project to GooM Cloud and open it on another device with the same account.",
      tutorialDevicesLink: "More about working across devices",
      tutorialRoutesTitle: 'Connect devices and add a legend',
      tutorialRoutesDraw: 'Draw the cable run with the Main route tool.',
      tutorialRoutesConnect: 'Select a device and click the route where you want to connect it.',
      tutorialRoutesLegend: 'Turn on the legend in the top toolbar.',
      tutorialRoutesImage: 'Enlarge the route and legend screenshot',
      tutorialRoutesLink: 'More about the main route'
    },
    de: {
      tutorialTitle: 'Ihre erste Zeichnung Schritt für Schritt',
      tutorialDevicesTitle: "Arbeiten Sie auf verschiedenen Geräten",
      tutorialDevicesScenes: "Illustration auswählen",
      tutorialDevicesPhotoLabel: "Foto des Plans",
      tutorialDevicesTabletLabel: "Tablet",
      tutorialDevicesDesktopLabel: "Computer",
      tutorialDevicesPhoto: "Mit Pro fotografieren Sie einen Papierplan direkt im Editor auf dem Tablet.",
      tutorialDevicesEdit: "Bearbeiten Sie die Zeichnung auf dem Tablet oder Computer.",
      tutorialDevicesCloud: "Speichern Sie das Projekt in der GooM Cloud und öffnen Sie es auf einem anderen Gerät mit demselben Konto.",
      tutorialDevicesLink: "Mehr zum Arbeiten auf verschiedenen Geräten",
      tutorialRoutesTitle: 'Geräte verbinden und eine Legende hinzufügen',
      tutorialRoutesDraw: 'Zeichnen Sie die Leitung mit dem Werkzeug für die Haupttrasse.',
      tutorialRoutesConnect: 'Wählen Sie ein Gerät und klicken Sie auf die gewünschte Anschlussstelle.',
      tutorialRoutesLegend: 'Blenden Sie die Legende über die obere Werkzeugleiste ein.',
      tutorialRoutesImage: 'Screenshot von Trasse und Legende vergrößern',
      tutorialRoutesLink: 'Mehr zur Haupttrasse'
    },
    ru: {
      tutorialTitle: 'Первый чертёж шаг за шагом',
      tutorialDevicesTitle: "Работайте с разных устройств",
      tutorialDevicesScenes: "Выбрать иллюстрацию",
      tutorialDevicesPhotoLabel: "Фото плана",
      tutorialDevicesTabletLabel: "Планшет",
      tutorialDevicesDesktopLabel: "Компьютер",
      tutorialDevicesPhoto: "С тарифом Pro сфотографируйте бумажный план прямо в редакторе на планшете.",
      tutorialDevicesEdit: "Редактируйте чертёж на планшете или компьютере.",
      tutorialDevicesCloud: "Сохраните проект в GooM Cloud и откройте его на другом устройстве под тем же аккаунтом.",
      tutorialDevicesLink: "Подробнее о работе с разных устройств",
      tutorialRoutesTitle: 'Соедините устройства и добавьте легенду',
      tutorialRoutesDraw: 'Нарисуйте линию инструментом «Главная трасса».',
      tutorialRoutesConnect: 'Выберите устройство и нажмите на трассу в месте подключения.',
      tutorialRoutesLegend: 'Включите легенду обозначений на верхней панели.',
      tutorialRoutesImage: 'Увеличить снимок трассы и легенды',
      tutorialRoutesLink: 'Подробнее о главной трассе'
    },
    pl: {
      tutorialTitle: 'Pierwszy rysunek krok po kroku',
      tutorialDevicesTitle: "Pracuj na różnych urządzeniach",
      tutorialDevicesScenes: "Wybierz ilustrację",
      tutorialDevicesPhotoLabel: "Zdjęcie planu",
      tutorialDevicesTabletLabel: "Tablet",
      tutorialDevicesDesktopLabel: "Komputer",
      tutorialDevicesPhoto: "Z planem Pro zrób zdjęcie papierowego planu bezpośrednio w edytorze na tablecie.",
      tutorialDevicesEdit: "Edytuj rysunek na tablecie lub komputerze.",
      tutorialDevicesCloud: "Zapisz projekt w GooM Cloud i otwórz go na innym urządzeniu na tym samym koncie.",
      tutorialDevicesLink: "Więcej o pracy na różnych urządzeniach",
      tutorialRoutesTitle: 'Połącz urządzenia i dodaj legendę',
      tutorialRoutesDraw: 'Narysuj przebieg przewodów narzędziem Trasa główna.',
      tutorialRoutesConnect: 'Wybierz urządzenie i kliknij trasę w miejscu podłączenia.',
      tutorialRoutesLegend: 'Włącz legendę użytych symboli na górnym pasku.',
      tutorialRoutesImage: 'Powiększ zrzut trasy i legendy',
      tutorialRoutesLink: 'Więcej o trasie głównej'
    }
  };
  for (const [locale, copy] of Object.entries(tutorialCopy)) Object.assign(text[locale], copy);
  for(const[lang,copy]of Object.entries({"cs":{"localLabel":"Pro domácí práci","projectDescription":"Profesionální nástroje Pro, vlastní nástroje, Cloud a čisté výstupy ve všech čtyřech editorech.","pro2":"Profesionální sada Pro i vlastní nástroje","projectCta":"Pro","companyCta":"Team","companyDescription":"Pro pro menší tým, spravovaný z firemního účtu.","company1":"Vše z Pro","company2":"Až 3 další přístupy Pro"},"en":{"localLabel":"For home projects","projectDescription":"Professional Pro tools, your own tools, Cloud and clean output in all four editors.","pro2":"Professional Pro tool set and your own tools","projectCta":"Pro","companyCta":"Team","companyDescription":"Pro for a small team, managed through a company account.","company1":"Everything in Pro","company2":"Up to 3 extra Pro accounts"},"de":{"localLabel":"Für Projekte zu Hause","projectDescription":"Professionelle Pro-Werkzeuge, eigene Werkzeuge, Cloud und saubere Ausgaben in allen vier Editoren.","pro2":"Professionelles Pro-Werkzeugset und eigene Werkzeuge","projectCta":"Pro","companyCta":"Team","companyDescription":"Pro für kleine Teams, verwaltet über ein Firmenkonto.","company1":"Alles aus Pro","company2":"Bis zu 3 weitere Pro-Zugänge"},"ru":{"localLabel":"Для домашней работы","projectDescription":"Профессиональные инструменты Pro, свои инструменты, Cloud и чистые результаты во всех четырёх программах.","pro2":"Профессиональный набор Pro и свои инструменты","projectCta":"Pro","companyCta":"Team","companyDescription":"Pro для небольшой команды с управлением через аккаунт компании.","company1":"Всё из Pro","company2":"До 3 дополнительных аккаунтов Pro"},"pl":{"localLabel":"Do pracy w domu","projectDescription":"Profesjonalne narzędzia Pro, własne narzędzia, Cloud i czyste wydruki we wszystkich czterech edytorach.","pro2":"Profesjonalny zestaw Pro i własne narzędzia","projectCta":"Pro","companyCta":"Team","companyDescription":"Pro dla małego zespołu zarządzanego z konta firmowego.","company1":"Wszystko z Pro","company2":"Do 3 dodatkowych kont Pro"}}))Object.assign(text[lang],copy);
  for(const[lang,label]of Object.entries({cs:'Cloud: až 5 projektů v každém editoru',en:'Cloud: up to 5 projects in each editor',de:'Cloud: bis zu 5 Projekte je Editor',ru:'Cloud: до 5 проектов в каждой программе',pl:'Cloud: do 5 projektów w każdym edytorze'}))text[lang].pro1=label;
  const formats = {
    cs: ['Komunita', 'Importujte DWG, DXF, PDF a obrázky. Vektorový výkres můžete vyexportovat do DXF nebo SVG. Fotografický podklad zůstává rastrový.', 'CAD import'],
    en: ['Community', 'Import DWG, DXF, PDF and images. Export vector drawings as DXF or SVG. Image backgrounds remain raster.', 'CAD import'],
    de: ['Community', 'DWG, DXF, PDF und Bilder importieren. Vektorzeichnungen als DXF oder SVG exportieren. Bildunterlagen bleiben Rasterbilder.', 'CAD-Import'],
    ru: ['Сообщество', 'Импортируйте DWG, DXF, PDF и изображения. Векторный чертёж можно экспортировать в DXF или SVG. Подложка из изображения остаётся растровой.', 'Импорт CAD'],
    pl: ['Społeczność', 'Importuj DWG, DXF, PDF i obrazy. Eksportuj rysunki wektorowe jako DXF lub SVG. Podkład obrazu pozostaje rastrowy.', 'Import CAD']
  };
  for (const [lang, [navGuide, vectorText, importExport]] of Object.entries(formats)) Object.assign(text[lang], { navGuide, vectorText, importExport });
  const showcaseCopy = {
    cs:['Ukázky funkcí GooM','Zobrazit','Z fotky rovnou do půdorysu','V Pro vyfoťte papírový plán na tabletu. PZTS narovná perspektivu a připraví podklad pro výkres.','Automatické číslování hlásičů','Rozmisťujte hlásiče na výkresu. EPS jim přiřadí čísla podle zvolené smyčky.','Zorné pole kamery na mapě','Umístěte kamery na leteckou či schematickou mapu a zkontrolujte, kam až vidí.'],
    en:['GooM feature showcases','Show','From a photo to a floor plan','Use Pro to photograph a paper plan on your tablet. PZTS corrects the perspective and prepares a drawing background.','Automatic detector numbering','Place detectors on the drawing. EPS assigns numbers within the selected loop.','Camera coverage on the map','Place cameras on an aerial or schematic map and check how much of the area they cover.'],
    de:['GooM-Funktionen im Überblick','Anzeigen','Vom Foto zum Grundriss','Fotografieren Sie mit Pro einen Papierplan auf dem Tablet. PZTS korrigiert die Perspektive und erstellt eine Zeichnungsunterlage.','Automatische Nummerierung der Melder','Platzieren Sie Melder im Plan. EPS vergibt Nummern innerhalb der gewählten Melderschleife.','Kamerasichtfeld auf der Karte','Platzieren Sie Kameras auf einem Luftbild oder einer schematischen Karte und prüfen Sie ihre Sichtfelder.'],
    ru:['Возможности GooM','Показать','Из фото в подложку плана','В Pro сфотографируйте бумажный план на планшете. PZTS выровняет перспективу и подготовит подложку для чертежа.','Автоматическая нумерация извещателей','Расставляйте извещатели на плане. EPS присвоит им номера в выбранном шлейфе.','Обзор камер на карте','Размещайте камеры на спутниковой или схематичной карте и проверяйте зоны обзора.'],
    pl:['Możliwości GooM','Pokaż','Ze zdjęcia do podkładu rzutu','W wersji Pro zrób tabletem zdjęcie papierowego planu. PZTS skoryguje perspektywę i przygotuje podkład rysunku.','Automatyczna numeracja czujek','Rozmieść czujki na rysunku. EPS nada im numery w wybranej pętli.','Pole widzenia kamer na mapie','Rozmieść kamery na mapie lotniczej lub schematycznej i sprawdź ich zasięg.']
  };
  for (const [locale, [showcaseLabel,show,showcasePhotoTitle,showcasePhotoText,showcaseNumberingTitle,showcaseNumberingText,showcaseCameraTitle,showcaseCameraText]] of Object.entries(showcaseCopy)) {
    Object.assign(text[locale],{showcaseLabel,showcasePhotoTitle,showcasePhotoText,showcaseNumberingTitle,showcaseNumberingText,showcaseCameraTitle,showcaseCameraText,
      showcasePzts:`${show} PZTS`,showcaseEps:`${show} EPS`,showcaseCctv:`${show} CCTV`});
  }
  let language='cs',period='monthly',preview='pzts',pricingProgram='pzts';
  try{const candidate=new URLSearchParams(location.search).get('lang')||localStorage.getItem('goom.site.language');if(text[candidate])language=candidate;}catch{}
  const tr=key=>text[language][key]||text.cs[key]||key;
  function renderPreview(){
    if(!document.getElementById('demoPaper'))return;
    document.getElementById('demoPaper').dataset.product=preview;
    document.querySelectorAll('[data-preview]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.preview===preview)));
    document.getElementById('demoCategory').textContent=tr(preview==='cctv'?'demoCctv':'demoPzts');
    document.getElementById('demoKey').textContent=tr(preview==='cctv'?'demoCctvKey':'demoPztsKey');
    document.getElementById('demoExtension').textContent=preview==='cctv'?'.TECH':'.TECH';
  }
  function renderProgram(){
    document.querySelectorAll('[data-price-link]').forEach(link=>link.setAttribute('href','#heroDotted'));
    document.querySelector('.pricing-note').textContent=tr('pricingNote');
    document.getElementById('pricing').dataset.pricingProgram='suite';
  }
  for(const[lang,copy]of Object.entries({"cs":{"suiteFree":"PZTS · EPS · CCTV · SK","suiteIncluded":"Jedno předplatné: PZTS · EPS · CCTV · SK","currencyNote":"Ceny jsou v českých korunách (CZK).","pricingNote":"Online platby připravujeme."},"en":{"suiteFree":"PZTS · EPS · CCTV · SK","suiteIncluded":"One subscription: PZTS · EPS · CCTV · SK","currencyNote":"Prices are in Czech crowns (CZK).","pricingNote":"Online payments are coming soon."},"de":{"suiteFree":"PZTS · EPS · CCTV · SK","suiteIncluded":"Ein Abonnement: PZTS · EPS · CCTV · SK","currencyNote":"Preise in tschechischen Kronen (CZK).","pricingNote":"Online-Zahlungen folgen in Kürze."},"ru":{"suiteFree":"PZTS · EPS · CCTV · SK","suiteIncluded":"Одна подписка: PZTS · EPS · CCTV · SK","currencyNote":"Цены указаны в чешских кронах (CZK).","pricingNote":"Онлайн-оплата скоро появится."},"pl":{"suiteFree":"PZTS · EPS · CCTV · SK","suiteIncluded":"Jedna subskrypcja: PZTS · EPS · CCTV · SK","currencyNote":"Ceny podano w koronach czeskich (CZK).","pricingNote":"Płatności online będą dostępne wkrótce."}}))Object.assign(text[lang],copy);
  // Display estimates based on the Czech National Bank fixing for 25 Nov 2026.
  const referenceRates = { CZK: 1, EUR: 24.435, PLN: 5.456 };
  const pricingCurrencies = { cs: "CZK", en: "EUR", de: "EUR", ru: "EUR", pl: "PLN" };
  const pricingLocales = { cs: "cs-CZ", en: "en-IE", de: "de-DE", ru: "ru-RU", pl: "pl-PL" };
  const conversionCopy = {
    en: "EUR estimates at the Czech National Bank rate on 25 Nov 2026. Base prices are in CZK.",
    de: "EUR-Richtwerte zum Kurs der Tschechischen Nationalbank vom 25.11.2026. Basispreise in CZK.",
    ru: "Ориентировочные цены в EUR по курсу Чешского национального банка на 25.11.2026. Базовые цены в CZK.",
    pl: "Ceny orientacyjne w PLN według kursu Czeskiego Banku Narodowego z 25.11.2026. Ceny bazowe w CZK."
  };
  function renderPrices(){
    const prices = period === "annual" ? {pro: 10454, company: 15681} : {pro: 990, company: 1485};
    const currency = pricingCurrencies[language];
    const fractionDigits = currency === "CZK" ? 0 : 2;
    const formatter = new Intl.NumberFormat(pricingLocales[language], {style:"currency", currency, minimumFractionDigits:fractionDigits, maximumFractionDigits:fractionDigits});
    for (const element of document.querySelectorAll("[data-price]")) {
      const base = prices[element.dataset.price];
      element.textContent = (currency === "CZK" ? "" : "≈ ") + formatter.format(base / referenceRates[currency]);
    }
    document.querySelector(".pricing-currency").textContent = conversionCopy[language] || tr("currencyNote");
    document.getElementById("pricing").dataset.currency = currency;
    document.getElementById('pricing').dataset.billingPeriod=period;
    document.querySelectorAll('[data-price-period]').forEach(el=>el.textContent=tr(period==='annual'?'perYear':'perMonth'));
    document.querySelectorAll('[data-period]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.period===period)));
  }
  function render(){
    document.documentElement.lang=language;document.title=tr('pageTitle');document.getElementById('language').value=language;
    const guidePath = language === 'cs' ? '/guide/' : `/guide/${language}/`;
    document.querySelectorAll('[data-guide-link]').forEach(link => {
      const topic = link.dataset.guideLink;
      link.href = topic ? `${guidePath}#${topic}` : guidePath;
    });
    document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=tr(el.dataset.i18n));renderPreview();renderPrices();renderProgram();
    document.querySelectorAll('[data-i18n-label]').forEach(el=>el.setAttribute('aria-label',tr(el.dataset.i18nLabel)));
  }
  const showcase = document.querySelector('.feature-showcase');
  if (showcase) {
    const slides = [...showcase.querySelectorAll('[data-feature-slide]')];
    const dots = [...showcase.querySelectorAll('[data-feature-to]')];
    const viewport = showcase.querySelector('[data-feature-viewport]');
    const track = viewport.querySelector('[data-feature-track]');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const wrap = index => (index + slides.length) % slides.length;
    const leadingSlides = slides.slice(-2);
    let active = 0, visible = false, hovering = false, focused = false;
    let touch, timer, slideMotion, pending;

    function previewCopy(slide) {
      const copy = slide.cloneNode(true);
      copy.dataset.featureCopy = copy.dataset.featureSlide;
      delete copy.dataset.featureSlide;
      copy.inert = true;
      copy.setAttribute('aria-hidden','true');
      return copy;
    }

    // Two copies at each end keep both neighbours in view as the track wraps.
    track.prepend(...leadingSlides.map(previewCopy));
    track.append(...slides.slice(0,2).map(previewCopy));
    const panels = [...track.children];
    track.style.setProperty('--feature-slot',leadingSlides.length);

    function scheduleRotation() {
      clearTimeout(timer);
      if (visible && !document.hidden && !reducedMotion.matches && !hovering && !focused) {
        timer = setTimeout(() => showSlide(active + 1),6500);
      }
    }
    function settleTrack() {
      track.style.setProperty('--feature-slot',leadingSlides.length + active);
      slideMotion?.cancel();
      slideMotion = undefined;
      if (pending) {
        const request = pending;
        pending = undefined;
        showSlide(request.index,request.manual);
      }
    }
    function showSlide(index, manual = false) {
      const next = wrap(index);
      if (slideMotion) {
        pending = {index,manual};
        return;
      }
      if (next === active) { scheduleRotation(); return; }
      viewport.setAttribute('aria-live',manual ? 'polite' : 'off');
      const start = leadingSlides.length + active;
      const step = next === wrap(active + 1) ? 1 : -1;
      dots[active].setAttribute('aria-pressed','false');
      slides[active].setAttribute('aria-hidden','true');
      active = next;
      slides[active].removeAttribute('aria-hidden');
      dots[active].setAttribute('aria-pressed','true');
      const product = slides[active].dataset.featureSlide;
      for (const panel of panels) {
        panel.toggleAttribute('data-feature-front',(panel.dataset.featureSlide ?? panel.dataset.featureCopy) === product);
      }
      if (reducedMotion.matches) settleTrack();
      else {
        const transformAt = slot => `translateX(calc(var(--feature-inset) - ${slot} * var(--feature-step)))`;
        slideMotion = track.animate([{transform:transformAt(start)},{transform:transformAt(start + step)}],
          {duration:660,easing:'cubic-bezier(.32,.08,.23,1)',fill:'both'});
        slideMotion.onfinish = settleTrack;
      }
      scheduleRotation();
    }
    new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .35;
      scheduleRotation();
    },{threshold:.35}).observe(showcase);
    reducedMotion.addEventListener('change',() => { settleTrack(); scheduleRotation(); });
    document.addEventListener('visibilitychange',scheduleRotation);
    showcase.addEventListener('pointerenter',event => {
      if (event.pointerType === 'mouse') { hovering = true; scheduleRotation(); }
    });
    showcase.addEventListener('pointerleave',event => {
      if (event.pointerType === 'mouse') { hovering = false; scheduleRotation(); }
    });
    showcase.addEventListener('focusin',() => { focused = true; scheduleRotation(); });
    showcase.addEventListener('focusout',event => { focused = showcase.contains(event.relatedTarget); scheduleRotation(); });
    dots.forEach((button,index) => {
      button.addEventListener('click',() => showSlide(index,true));
    });
    showcase.addEventListener('keydown',event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      const next = wrap((pending?.index ?? active) + direction);
      showSlide(next,true);
      dots[next].focus();
    });
    showcase.addEventListener('pointerdown',event => {
      if (event.pointerType === 'touch' && !event.target.closest('button')) touch = {id:event.pointerId,x:event.clientX,y:event.clientY};
    });
    showcase.addEventListener('pointercancel',() => { touch = undefined; });
    showcase.addEventListener('pointerup',event => {
      if (touch?.id !== event.pointerId) return;
      const dx = event.clientX - touch.x;
      const dy = event.clientY - touch.y;
      touch = undefined;
      if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        const direction = dx < 0 ? 1 : -1;
        showSlide((pending?.index ?? active) + direction,true);
      }
    });
  }
  const tutorialDeviceImage = document.getElementById('tutorialDeviceImage');
  if (tutorialDeviceImage) {
    const buttons = document.querySelectorAll('[data-tutorial-device]');
    const images = tutorialDeviceImage.querySelectorAll('[data-device-scene]');
    for (const button of buttons) {
      button.addEventListener('click', () => {
        for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
        for (const image of images) image.hidden = image.dataset.deviceScene !== button.dataset.tutorialDevice;
      });
    }
    for (const event of ['contextmenu', 'dragstart', 'copy']) {
      tutorialDeviceImage.addEventListener(event, event => event.preventDefault());
    }
  }
  document.getElementById('language').addEventListener('change',event=>{language=text[event.target.value]?event.target.value:'cs';try{localStorage.setItem('goom.site.language',language);}catch{}render();});
  document.querySelectorAll('[data-preview]').forEach(button=>button.addEventListener('click',()=>{preview=button.dataset.preview;renderPreview();}));
  document.querySelectorAll('[data-period]').forEach(button=>button.addEventListener('click',()=>{period=button.dataset.period;renderPrices();}));
  document.querySelectorAll('[data-program]').forEach(button=>button.addEventListener('click',()=>{if(!button.disabled){pricingProgram=button.dataset.program;renderProgram();}}));
  document.getElementById('pricingPrograms')?.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const available=['pzts','eps','cctv','sk'];const focused=event.target.closest('[data-program]')?.dataset.program;const current=available.includes(focused)?focused:pricingProgram;pricingProgram=event.key==='Home'?'pzts':event.key==='End'?'sk':available[(available.indexOf(current)+(event.key==='ArrowRight'?1:3))%4];renderProgram();document.querySelector('[data-program="'+pricingProgram+'"]').focus();});
  document.getElementById('year').textContent=String(new Date().getFullYear());render();
})();
