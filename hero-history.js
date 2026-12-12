(() => {
    const root=document.querySelector('.hero-history');
    if(!root)return;
    // Historical summaries are paraphrased from the primary source linked on each card.
    const stories=[
        {year:'1853',field:'PZTS',accent:'#b9ed72',name:'Augustus R. Pope',source:'https://patents.google.com/patent/US9802A/en',
            cs:['Elektrický zabezpečovací alarm','Získal patent na elektromagnetický alarm, který při otevření dveří nebo okna spustil zvonek.','Vynálezce'],
            en:['An electric burglar alarm','He patented an electromagnetic alarm that rang a bell when a door or window was opened.','Inventor'],
            de:['Ein elektrischer Einbruchalarm','Er patentierte einen elektromagnetischen Alarm, der beim Öffnen einer Tür oder eines Fensters eine Glocke auslöste.','Erfinder'],
            ru:['Электрическая охранная сигнализация','Запатентовал электромагнитную сигнализацию: открытие двери или окна включало звонок.','Изобретатель'],
            pl:['Elektryczny alarm przeciwwłamaniowy','Opatentował alarm elektromagnetyczny, który uruchamiał dzwonek przy otwarciu drzwi lub okna.','Wynalazca']},
        {year:'1890',field:'EPS',accent:'#ef6b61',name:'Francis R. Upton & Fernando J. Dibble',source:'https://patents.google.com/patent/US436961A/en',
            cs:['Přenosný požární alarm','Společně patentovali přenosný požární alarm, v němž zvýšená teplota spustila zvonek.','Autoři patentu'],
            en:['A portable fire alarm','They patented a self-contained fire alarm that sounded a bell when the temperature rose.','Patent inventors'],
            de:['Ein tragbarer Feueralarm','Sie patentierten einen eigenständigen Feueralarm, dessen Glocke bei steigender Temperatur ausgelöst wurde.','Urheber des Patents'],
            ru:['Переносной пожарный извещатель','Совместно запатентовали автономный пожарный извещатель: повышение температуры запускало звонок.','Авторы патента'],
            pl:['Przenośny alarm pożarowy','Wspólnie opatentowali samodzielny alarm pożarowy, który uruchamiał dzwonek przy wzroście temperatury.','Autorzy patentu']},
        {year:'1963',field:'CADGOOM',accent:'#e9e9e1',name:'Ivan Sutherland',source:'https://www.computerhistory.org/tdih/January/7/',
            cs:['Kreslení přímo na obrazovce','V systému Sketchpad umožnil vytvářet a upravovat výkresy světelným perem přímo na obrazovce počítače.','Počítačový vědec'],
            en:['Drawing directly on a screen','His Sketchpad system let people create and edit drawings directly on a computer screen with a light pen.','Computer scientist'],
            de:['Direkt auf dem Bildschirm zeichnen','Mit Sketchpad konnten Zeichnungen direkt auf dem Computerbildschirm mit einem Lichtgriffel erstellt und bearbeitet werden.','Informatiker'],
            ru:['Черчение прямо на экране','В системе Sketchpad можно было создавать и редактировать чертежи световым пером прямо на экране компьютера.','Учёный в области информатики'],
            pl:['Rysowanie bezpośrednio na ekranie','W systemie Sketchpad można było tworzyć i edytować rysunki bezpośrednio na ekranie komputera za pomocą pióra świetlnego.','Informatyk']},
        {year:'1966',field:'SK',accent:'#9ed6ed',name:'Charles K. Kao',source:'https://www.kva.se/en/news/nobelpriset-i-fysik-2009-2/',
            cs:['Světlo jako nosič informace','Ukázal, že dostatečně čisté skleněné vlákno může přenášet světelné signály na velké vzdálenosti.','Elektrotechnik'],
            en:['Light carrying information','He showed how sufficiently pure glass fibres could carry light signals over long distances.','Electrical engineer'],
            de:['Licht als Informationsträger','Er zeigte, dass ausreichend reine Glasfasern Lichtsignale über große Entfernungen übertragen können.','Elektroingenieur'],
            ru:['Свет передаёт информацию','Показал, что достаточно чистое стеклянное волокно может передавать световые сигналы на большие расстояния.','Инженер-электротехник'],
            pl:['Światło przenosi informacje','Wykazał, że dostatecznie czyste włókna szklane mogą przenosić sygnały świetlne na duże odległości.','Inżynier elektryk']},
        {year:'1969',field:'CCTV',accent:'#c0a3ee',name:'Marie Van Brittan Brown & Albert L. Brown',source:'https://patents.google.com/patent/US3482037A/en',
            cs:['Dohled nad domovem na monitoru','Společně patentovali domácí bezpečnostní systém, který spojil kameru, monitor a obousměrnou komunikaci.','Autoři patentu'],
            en:['Watching over a home by video','They patented a home security system combining a camera, monitor and two-way communication.','Patent inventors'],
            de:['Das Zuhause per Video im Blick','Sie patentierten ein Sicherheitssystem für das Zuhause mit Kamera, Monitor und Gegensprechverbindung.','Urheber des Patents'],
            ru:['Домашнее видеонаблюдение','Совместно запатентовали домашнюю охранную систему с камерой, монитором и двусторонней связью.','Авторы патента'],
            pl:['Dom pod nadzorem wideo','Wspólnie opatentowali domowy system bezpieczeństwa łączący kamerę, monitor i komunikację dwukierunkową.','Autorzy patentu']}
    ];
    const copy={
        cs:['Nápady, na kterých stavíme','Zdroj ↗','Půdorysy a úpravy plánů','Jeden účet pro všechny editory.'],
        en:['Ideas we build on','Source ↗','Floor plans and drawing edits','One account for every editor.'],
        de:['Ideen, auf denen wir aufbauen','Quelle ↗','Grundrisse und Planbearbeitung','Ein Konto für alle Editoren.'],
        ru:['Идеи, на которых мы строим','Источник ↗','Планы помещений и правка чертежей','Один аккаунт для всех редакторов.'],
        pl:['Pomysły, na których budujemy','Źródło ↗','Rzuty i edycja planów','Jedno konto do wszystkich edytorów.']
    };
    // Keep one story throughout a visit; a reload chooses a different one when storage is available.
    const storageKey='goom-hero-story-v1';
    let previous;
    try{previous=sessionStorage.getItem(storageKey);}catch{}
    const choices=stories.filter(story=>story.year!==previous);
    const story=choices[Math.floor(Math.random()*choices.length)];
    try{sessionStorage.setItem(storageKey,story.year);}catch{}
    function render(){
        const lang=copy[document.documentElement.lang]?document.documentElement.lang:'cs',labels=copy[lang];
        const [title,description,role]=story[lang];
        root.style.setProperty('--history-accent',story.accent);
        document.getElementById('history-heading').textContent=labels[0];
        const year=document.getElementById('history-year');year.textContent=story.year;year.dateTime=story.year;
        document.getElementById('history-field').textContent=story.field;
        document.getElementById('history-title').textContent=title;
        document.getElementById('history-description').textContent=description;
        document.getElementById('history-name').textContent=story.name;
        document.getElementById('history-role').textContent=role;
        const source=document.getElementById('history-source');source.href=story.source;source.textContent=labels[1];
        document.querySelector('[data-hero-cad-copy]').textContent=labels[2];
        document.querySelector('[data-hero-account-copy]').textContent=labels[3];
    }
    new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    render();
})();
