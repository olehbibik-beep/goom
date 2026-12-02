// A catalog entry adds artwork and a name over an existing electrically compatible device type.
const detectorCatalog = new Map();
const catalogButtons = new Map();
const catalogPresetIds = ['default', 'pro', 'drawing'];
const catalogIdPattern = /^[a-f0-9-]{36}$/;
const catalogBaseTypes = toolbarMenuTypes.filter(({type}) =>
    !['floorPassage', 'trunkTool', 'textNode'].includes(type) && iconEditorStockTypes.has(type));
let catalogDraft = null;
let catalogUid;
let catalogUnsubscribe;
let catalogSaving = false;

const catalogText = {
    title: ['Katalog zařízení', 'Device catalog', 'Gerätekatalog', 'Каталог устройств', 'Katalog urządzeń'],
    manage: ['+ Nový typ zařízení', '+ New device type', '+ Neuer Gerätetyp', '+ Новый тип устройства', '+ Nowy typ urządzenia'],
    newDevice: ['Nové zařízení', 'New device', 'Neues Gerät', 'Новое устройство', 'Nowe urządzenie'],
    name: ['Název', 'Name', 'Name', 'Название', 'Nazwa'],
    base: ['Výchozí typ', 'Base type', 'Basistyp', 'Базовый тип', 'Typ bazowy'],
    menus: ['Zobrazit v nabídkách', 'Show in menus', 'In Menüs anzeigen', 'Показывать в наборах', 'Pokaż w zestawach'],
    icon: ['Upravovaný symbol', 'Symbol to edit', 'Symbol bearbeiten', 'Какой значок редактировать', 'Edytowany symbol'],
    standard: ['Běžný', 'Standard', 'Standard', 'Обычный', 'Standardowy'],
    publish: ['Publikovat zařízení', 'Publish device', 'Gerät veröffentlichen', 'Опубликовать устройство', 'Opublikuj urządzenie'],
    back: ['Zpět k nabídkám', 'Back to menus', 'Zurück zu den Menüs', 'Назад к наборам', 'Wróć do zestawów'],
    archive: ['Archivovat', 'Archive', 'Archivieren', 'В архив', 'Archiwizuj'],
    restore: ['Obnovit z archivu', 'Restore from archive', 'Aus Archiv wiederherstellen', 'Вернуть из архива', 'Przywróć z archiwum'],
    archived: ['Archivováno', 'Archived', 'Archiviert', 'В архиве', 'Zarchiwizowano'],
    needsMenu: ['Vyberte alespoň jednu nabídku.', 'Choose at least one menu.', 'Wählen Sie mindestens ein Menü.', 'Выберите хотя бы один набор.', 'Wybierz co najmniej jeden zestaw.'],
    needsName: ['Zadejte název zařízení.', 'Enter a device name.', 'Geben Sie einen Gerätenamen ein.', 'Введите название устройства.', 'Wpisz nazwę urządzenia.'],
    changed: ['Zařízení se mezitím změnilo. Otevřete ho znovu.', 'The device changed. Open it again.', 'Das Gerät wurde geändert. Öffnen Sie es erneut.', 'Устройство уже изменилось. Откройте его заново.', 'Urządzenie zmieniło się. Otwórz je ponownie.'],
    saveError: ['Zařízení se nepodařilo uložit.', 'Could not save the device.', 'Das Gerät konnte nicht gespeichert werden.', 'Не удалось сохранить устройство.', 'Nie udało się zapisać urządzenia.'],
    saved: ['Zařízení bylo uloženo.', 'Device saved.', 'Gerät gespeichert.', 'Устройство сохранено.', 'Zapisano urządzenie.']
};
const catalogLabel = key => window.goomUI(...catalogText[key]);
const catalogActions = document.querySelector('.toolbar-menu-editor-actions-group');
const catalogOpen = document.createElement('button');
catalogOpen.type = 'button';
catalogOpen.id = 'btnOpenDetectorCatalog';
catalogOpen.className = 'btn-cad';
catalogActions.prepend(catalogOpen);

const catalogForm = document.createElement('form');
catalogForm.id = 'detectorCatalogForm';
catalogForm.hidden = true;
catalogForm.innerHTML = `
    <select id="detectorCatalogEntry" aria-label="Catalog"></select>
    <label><span data-catalog-text="name"></span><input id="detectorCatalogName" maxlength="80" required></label>
    <label><span data-catalog-text="base"></span><select id="detectorCatalogBase"></select></label>
    <fieldset><legend data-catalog-text="menus"></legend>
        <label><input type="checkbox" name="catalogPreset" value="default">Default</label>
        <label><input type="checkbox" name="catalogPreset" value="pro">PROJECT</label>
        <label><input type="checkbox" name="catalogPreset" value="drawing"><span data-catalog-drawing></span></label>
    </fieldset>
    <label><span data-catalog-text="icon"></span><select id="detectorCatalogVariant">
        <option value="shapes" data-catalog-text="standard"></option>
        <option value="drawingShapes" data-catalog-drawing></option>
    </select></label>
    <div class="detector-catalog-actions">
        <button type="submit" class="btn-cad" id="btnPublishCatalogDevice" data-catalog-text="publish"></button>
        <button type="button" class="btn-cad" id="btnArchiveCatalogDevice" hidden></button>
        <button type="button" class="btn-cad" id="btnCloseDetectorCatalog" data-catalog-text="back"></button>
        <output id="detectorCatalogStatus" aria-live="polite"></output>
    </div>`;
document.getElementById('iconEditorCurrentType').before(catalogForm);

const catalogEntry = document.getElementById('detectorCatalogEntry');
const catalogName = document.getElementById('detectorCatalogName');
const catalogBase = document.getElementById('detectorCatalogBase');
const catalogVariant = document.getElementById('detectorCatalogVariant');
const catalogArchive = document.getElementById('btnArchiveCatalogDevice');
const catalogStatus = document.getElementById('detectorCatalogStatus');
const catalogChecks = [...catalogForm.querySelectorAll('input[name="catalogPreset"]')];

function refreshCatalogLanguage() {
    catalogOpen.textContent = catalogLabel('manage');
    for (const element of catalogForm.querySelectorAll('[data-catalog-text]')) {
        element.textContent = catalogLabel(element.dataset.catalogText);
    }
    for (const element of catalogForm.querySelectorAll('[data-catalog-drawing]')) {
        element.textContent = drawingToolbarMenuName();
    }
    const prototype = catalogBase.value;
    catalogBase.replaceChildren(...catalogBaseTypes.map(({type, title}) => new Option(tr(title), type)));
    if (prototype) catalogBase.value = prototype;
    catalogEntry.setAttribute('aria-label', catalogLabel('title'));
    if (catalogDraft) document.getElementById('iconEditorHeading').textContent = catalogLabel('title');
    refreshCatalogPicker();
}

function refreshCatalogPicker() {
    const entries = [...detectorCatalog.values()].sort((a,b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    catalogEntry.replaceChildren(new Option(catalogLabel('newDevice'), ''), ...entries.map(entry =>
        new Option(entry.name + (entry.archived ? ' · ' + catalogLabel('archived') : ''), entry.id)));
    catalogEntry.value = catalogDraft?.id || '';
    window.refreshGoomSelects?.();
}

function readCatalogDevice(id, data) {
    if (!catalogIdPattern.test(id) || typeof data?.name !== 'string'
        || !catalogBaseTypes.some(({type}) => type === data.prototype)) return null;
    const name = data.name.trim().slice(0, 80);
    const menus = catalogPresetIds.filter(preset => Array.isArray(data.menus) && data.menus.includes(preset));
    try {
        const artwork = JSON.parse(data.shapesJson);
        const shapes = sanitizeIconShapes(artwork.shapes);
        if (!name || !menus.length || !shapes.length) return null;
        return {id, name, prototype: data.prototype, menus, archived: data.archived === true,
            shapes, drawingShapes: sanitizeIconShapes(artwork.drawingShapes)};
    } catch { return null; }
}

function catalogSupportsFree(entry) {
    return toolbarMenus.find(menu => isFreeToolbarMenu(menu))?.deviceTypes.includes(entry.prototype);
}

function updateCatalogIcon(button, entry, menu) {
    const shapes = isDrawingToolbarMenu(menu) && entry.drawingShapes.length ? entry.drawingShapes : entry.shapes;
    if (button.catalogShapes !== shapes) {
        const image = document.createElement('img');
        image.src = getCustomDeviceIconDataUrl(entry.prototype, {[entry.prototype]: shapes});
        image.alt = '';
        image.width = image.height = 24;
        button.replaceChildren(image);
        button.catalogShapes = shapes;
    }
    button.title = entry.name;
    button.setAttribute('aria-label', entry.name);
}

window.appendCatalogPresetIcons = (strip, menu) => {
    for (const entry of detectorCatalog.values()) {
        if (entry.archived || !entry.menus.includes(menu.id)) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.catalogPreview = entry.id;
        button.disabled = !window.hasAdminAccess?.();
        updateCatalogIcon(button, entry, menu);
        button.addEventListener('click', () => beginCatalogEditor(entry));
        strip.append(button);
    }
};

window.syncDetectorCatalogButtons = function(menu = displayedToolbarMenu) {
    const container = document.getElementById('deviceSetTools');
    const textTools = document.getElementById('textTools');
    for (const entry of detectorCatalog.values()) {
        if (entry.archived || !entry.menus.includes(menu?.id)) continue;
        let button = catalogButtons.get(entry.id);
        if (!button) {
            button = document.createElement('button');
            button.type = 'button';
            button.className = 'device-btn';
            button.dataset.catalogDevice = entry.id;
            button.dataset.type = entry.prototype;
            catalogButtons.set(entry.id, button);
            container.insertBefore(button, textTools?.parentElement === container ? textTools : null);
        }
        updateCatalogIcon(button, entry, menu);
        button.dataset.catalogLocked = String(!canEditToolbarMenus() && !catalogSupportsFree(entry));
        if (button.dataset.catalogLocked === 'true' && button.classList.contains('active')) {
            selectedTool = 'select';
            button.classList.remove('active');
        }
    }
    for (const [id, button] of catalogButtons) {
        const entry = detectorCatalog.get(id);
        if (entry && !entry.archived && entry.menus.includes(menu?.id)) continue;
        if (button.classList.contains('active')) selectedTool = 'select';
        button.hidden = true;
        button.remove();
        catalogButtons.delete(id);
    }
    window.goomRefreshDeviceStrip?.();
};

document.addEventListener('click', event => {
    if (!event.target.closest('.device-btn[data-catalog-locked="true"]')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.requestProUpgrade?.();
}, true);

window.catalogDeviceForPlacement = function(type) {
    const button = document.querySelector('#deviceSetTools [data-catalog-device].active');
    const entry = detectorCatalog.get(button?.dataset.catalogDevice);
    if (!entry || entry.archived || entry.prototype !== type || button.dataset.catalogLocked === 'true') return null;
    const {id, name, shapes, drawingShapes} = entry;
    return {id, name, shapes, drawingShapes};
};

const validatedCatalogArtwork = new WeakMap();
window.catalogArtworkFor = function(device, drawing) {
    const snapshot = device?.catalogDevice;
    if (!snapshot || typeof snapshot !== 'object' || !catalogIdPattern.test(snapshot.id)) return null;
    if (!validatedCatalogArtwork.has(snapshot)) {
        validatedCatalogArtwork.set(snapshot, {
            normal: sanitizeIconShapes(snapshot.shapes),
            drawing: sanitizeIconShapes(snapshot.drawingShapes)
        });
    }
    const artwork = validatedCatalogArtwork.get(snapshot);
    return drawing && artwork.drawing.length ? artwork.drawing : artwork.normal;
};

async function watchDetectorCatalog() {
    const uid = window.getFirebaseUser?.()?.uid || null;
    catalogOpen.hidden = !window.hasAdminAccess?.();
    if (catalogDraft && catalogOpen.hidden) endCatalogEditor();
    if (catalogUid === uid) return;
    catalogUnsubscribe?.();
    catalogUnsubscribe = undefined;
    catalogUid = uid;
    detectorCatalog.clear();
    window.syncDetectorCatalogButtons();
    refreshCatalogPicker();
    if (!uid) return;
    try {
        const db = await window.getFirebaseDatabase();
        if (catalogUid !== uid) return;
        catalogUnsubscribe = db.collection('goomToolbarPresets').doc(APP_PRODUCT).collection('catalog').onSnapshot(snapshot => {
            if (catalogUid !== uid || !snapshot.docs) return;
            detectorCatalog.clear();
            for (const row of snapshot.docs) {
                const entry = readCatalogDevice(row.id, row.data());
                if (entry) detectorCatalog.set(entry.id, entry);
            }
            refreshCatalogPicker();
            window.syncDetectorCatalogButtons();
            if (!catalogDraft && iconEditorModal.style.display === 'flex') renderToolbarMenuEditor();
        }, () => { /* An offline editor keeps its placed device snapshots. */ });
    } catch { /* The stock toolbar remains usable. */ }
}

function catalogSeed(type) {
    return sanitizeIconShapes([{kind: 'stockIcon', stockType: type, x: 200, y: 200, size: 260}]);
}

function selectCatalogArtwork() {
    selectIconEditorTarget(catalogDraft.prototype, catalogDraft[catalogVariant.value].length
        ? catalogDraft[catalogVariant.value] : catalogDraft.shapes);
}

window.catalogEditorTitle = () => catalogDraft ? catalogLabel('title') : '';

function openCatalogDraft(entry) {
    const prototype = entry?.prototype
        || catalogBaseTypes.find(({type}) => type === iconEditorTarget.value)?.type
        || catalogBaseTypes[0].type;
    catalogDraft = entry ? cloneIconShapes(entry) : {
        id: '', name: '', prototype, archived: false, shapes: catalogSeed(prototype), drawingShapes: [],
        menus: [catalogPresetIds.includes(activeToolbarMenuId) ? activeToolbarMenuId : 'default']
    };
    catalogDraft.original = JSON.stringify(catalogDraft);
    catalogName.value = catalogDraft.name;
    catalogBase.value = prototype;
    catalogBase.disabled = Boolean(entry);
    catalogVariant.value = 'shapes';
    for (const check of catalogChecks) check.checked = catalogDraft.menus.includes(check.value);
    catalogArchive.hidden = !entry;
    catalogArchive.textContent = catalogLabel(entry?.archived ? 'restore' : 'archive');
    catalogStatus.textContent = '';
    refreshCatalogPicker();
    selectCatalogArtwork();
}

function readCatalogForm() {
    catalogDraft.name = catalogName.value.trim();
    catalogDraft.menus = catalogChecks.filter(check => check.checked).map(check => check.value);
    const {original, ...draft} = catalogDraft;
    return JSON.stringify(draft) !== original;
}

async function canLeaveCatalogDraft() {
    if (catalogSaving) return false;
    return !catalogDraft || !readCatalogForm() || await showAppConfirm(tr('Отбросить несохранённые изменения?'));
}

function endCatalogEditor() {
    catalogDraft = null;
    catalogForm.hidden = true;
    iconEditorModal.removeAttribute('data-catalog-editing');
    const target = editingToolbarMenu?.deviceTypes.find(type => iconEditorStockTypes.has(type));
    if (target) selectIconEditorTarget(target);
    renderToolbarMenuEditor();
}

window.closeCatalogDeviceEditor = async () => {
    if (!catalogDraft) return true;
    if (!await canLeaveCatalogDraft()) return false;
    endCatalogEditor();
    return true;
};

window.canEditCatalogArtwork = () => catalogDraft ? Boolean(window.hasAdminAccess?.() && !catalogSaving) : null;
window.saveCatalogArtwork = shapes => {
    if (!catalogDraft) return false;
    catalogDraft[catalogVariant.value] = shapes.length || catalogVariant.value === 'drawingShapes'
        ? shapes : catalogSeed(catalogDraft.prototype);
    return true;
};

function beginCatalogEditor(entry) {
    if (!window.hasAdminAccess?.() || editorHasUnsavedChanges()) return;
    catalogForm.hidden = false;
    iconEditorModal.setAttribute('data-catalog-editing', '');
    openCatalogDraft(entry);
    document.getElementById('iconEditorHeading').textContent = catalogLabel('title');
    catalogName.focus();
}
catalogOpen.addEventListener('click', () => beginCatalogEditor());
catalogEntry.addEventListener('change', async () => {
    const id = catalogEntry.value;
    if (await canLeaveCatalogDraft()) openCatalogDraft(detectorCatalog.get(id));
    else refreshCatalogPicker();
});
catalogBase.addEventListener('change', () => {
    if (catalogDraft.id || catalogSaving) return;
    catalogDraft.prototype = catalogBase.value;
    catalogDraft.shapes = catalogSeed(catalogBase.value);
    catalogDraft.drawingShapes = [];
    selectCatalogArtwork();
});
catalogVariant.addEventListener('change', selectCatalogArtwork);
document.getElementById('btnCloseDetectorCatalog').addEventListener('click', window.closeCatalogDeviceEditor);

async function publishCatalogDevice(archive = false) {
    if (catalogSaving || !catalogDraft || !window.hasAdminAccess?.() || !catalogForm.reportValidity()) return;
    readCatalogForm();
    if (!catalogDraft.name) { catalogStatus.textContent = catalogLabel('needsName'); return; }
    if (!catalogDraft.menus.length) { catalogStatus.textContent = catalogLabel('needsMenu'); return; }
    const uid = catalogUid;
    const draft = catalogDraft;
    const id = draft.id || crypto.randomUUID();
    const data = {
        name: draft.name, prototype: draft.prototype, menus: draft.menus,
        archived: archive ? !draft.archived : draft.archived,
        shapesJson: JSON.stringify({shapes: draft.shapes, drawingShapes: draft.drawingShapes})
    };
    catalogSaving = true;
    const publish = document.getElementById('btnPublishCatalogDevice');
    publish.disabled = catalogArchive.disabled = true;
    catalogForm.inert = true;
    catalogStatus.textContent = '';
    const finish = window.startGoomBusy(iconEditorModal);
    try {
        const db = await window.getFirebaseDatabase();
        if (catalogUid !== uid || !window.hasAdminAccess?.()) return;
        const ref = db.collection('goomToolbarPresets').doc(APP_PRODUCT).collection('catalog').doc(id);
        if (draft.id) {
            await db.runTransaction(async transaction => {
                const current = readCatalogDevice(id, (await transaction.get(ref)).data());
                if (JSON.stringify(current) !== draft.original) {
                    throw Object.assign(new Error('Catalog entry changed'), {code:'catalog-changed'});
                }
                transaction.set(ref, data);
            });
        } else await ref.set(data);
        if (catalogUid !== uid || catalogDraft !== draft) return;
        const saved = readCatalogDevice(id, data);
        if (!saved) throw new Error('Invalid catalog device');
        detectorCatalog.set(id, saved);
        window.syncDetectorCatalogButtons();
        openCatalogDraft(saved);
        catalogStatus.textContent = catalogLabel('saved');
    } catch (error) {
        if (catalogDraft === draft) catalogStatus.textContent = catalogLabel(error.code === 'catalog-changed' ? 'changed' : 'saveError');
    } finally {
        catalogSaving = false;
        publish.disabled = catalogArchive.disabled = false;
        catalogForm.inert = false;
        if (catalogDraft) redrawIconEditor();
        finish();
    }
}
catalogForm.addEventListener('submit', event => { event.preventDefault(); void publishCatalogDevice(); });
catalogArchive.addEventListener('click', () => void publishCatalogDevice(true));
document.addEventListener('goom-account-changed', watchDetectorCatalog);
window.addEventListener('goom-language-changed', refreshCatalogLanguage);
refreshCatalogLanguage();
void watchDetectorCatalog();
