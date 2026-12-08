(() => {
    let profile = null;
    let license = null;
    let grant = null;
    let adminRole = null;
    let companyTeam = null;
    let companyTeamDirty = false;
    let uid = null;
    let generation = 0;
    let ready = Promise.resolve();
    let unsubscribe = [];
    let expiryTimer;
    const visitInterval = 15 * 60 * 1000;
    const editorVisits = new Map();
    const byId = id => document.getElementById(id);
    const companySeatForm = byId('companySeatForm');
    const companySeatInputs = [...companySeatForm.querySelectorAll('input[type="email"]')];
    const userIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4 21v-2a8 8 0 0 1 16 0v2"></path></svg>';

    function normalizeIco(value) { return String(value || '').replace(/\s/g, ''); }
    function validIco(value) {
        const ico = normalizeIco(value);
        if (!/^\d{8}$/.test(ico)) return false;
        const sum = [...ico.slice(0, 7)].reduce((total, digit, index) => total + Number(digit) * (8 - index), 0);
        return Number(ico[7]) === (11 - sum % 11) % 10;
    }
    window.isValidCompanyIco = validIco;
    const millis = value => value?.toMillis?.() ?? value?.seconds * 1000;
    const suiteExpiry = (periods, apps=['PZTS','EPS','CCTV','SK']) => Math.max(0,...apps.filter(app=>['PZTS','EPS','CCTV','SK'].includes(app)).map(app=>millis(periods?.[app])||0));
    const paidUntil = () => suiteExpiry(license?.applicationExpiresAt, license?.applications || []);
    const grantedUntil = () => millis(grant?.expiresAt?.[APP_PRODUCT]);
    const companyUntil = () => {
        const seat = license?.companySeat;
        const email = window.getFirebaseUser()?.email?.trim().toLowerCase();
        return seat && seat.email === email ? suiteExpiry(seat.applicationExpiresAt) : 0;
    };
    const hasPaidAccess = () => license?.status === 'active' && license.uid === uid && license.plan === 'pro'
        && license.paymentStatus === 'paid' && license.source === 'stripe' && ['monthly', 'annual'].includes(license.billingMode)
        && paidUntil() > Date.now();
    window.hasOwnPaidPro = hasPaidAccess;
    window.getOwnProTier = () => hasPaidAccess() ? (Object.values(license.applicationPlans||{}).includes('company') ? 'company' : 'pro') : null;
    window.isGoomCompanyAccount = () => profile?.accountType === 'company';
    window.hasProjectEntitlement = () => Boolean(window.getFirebaseUser()?.emailVerified && uid === window.getFirebaseUser()?.uid
        && (hasPaidAccess() || grantedUntil() > Date.now() || companyUntil() > Date.now()));
    window.hasProAccess = () => Boolean(window.hasProjectEntitlement() || window.hasAdminAccess?.());
    window.hasCloudAccess = window.hasProAccess;
    window.hasAdminAccess = () => {
        const user = window.getFirebaseUser();
        return Boolean(user?.emailVerified && user.uid === uid && ['owner', 'admin'].includes(adminRole));
    };

    function feedback(message = '', error = false) {
        byId('accountFeedback').textContent = message;
        byId('accountFeedback').hidden = !message;
        byId('accountFeedback').dataset.error = String(error);
    }
    const linkedMethods = [['btnLinkGoogle','google.com',1], ['btnLinkMicrosoft','microsoft.com',2], ['btnLinkSeznam','seznam.cz',4]];
    let linkingMethod = false, seznamStatus = null;

    function renderLinkMethods(user) {
        const language = window.getGoomLanguage();
        const labels = GoomAuthProviders.labels(language);
        const accountCopy = GoomAuthProviders.accountLabels(language);
        byId('accountEditSummary').textContent = accountCopy[0];
        const refresh = byId('btnAccountRefresh');
        const refreshLabel = user?.emailVerified ? accountCopy[1] : tr('E-mail jsem ověřil(a)');
        refresh.setAttribute('aria-label', refreshLabel);
        refresh.title = refreshLabel;
        let visible = false;
        for (const [id, provider, label] of linkedMethods) {
            const button = byId(id);
            button.hidden = !user || !GoomAuthProviders.available(provider)
                || (provider === 'seznam.cz' ? seznamStatus?.uid !== user.uid || seznamStatus.linked
                    : user.providerData?.some(identity => identity.providerId === provider));
            button.disabled = linkingMethod;
            GoomAuthProviders.setButton(button, provider, provider === 'seznam.cz' ? accountCopy[label] : labels[label]);
            visible ||= !button.hidden;
        }
        byId('accountLoginMethods').hidden = !visible;
        const security = byId('accountGoogleSecurity');
        security.hidden = !user?.providerData?.some(identity => identity.providerId === 'google.com');
        security.setAttribute('aria-label', labels[5]);
        security.title = labels[5];
    }

    function render() {
        const user = window.getFirebaseUser();
        const company = profile?.accountType === 'company';
        renderLinkMethods(user);
        renderCompanyField();
        const entitled = window.hasCloudAccess();
        byId('accountProBadge').hidden = !entitled;
        byId('welcomeProBadge').hidden = !entitled;
        for(const id of ['accountProBadge','welcomeProBadge'])byId(id).textContent=window.hasAdminAccess()?'ADMIN':window.getOwnProTier?.()==='company'?'Team':'Pro';
        byId('accountEmail').textContent = user?.email || '';
        const verified = byId('accountVerified');
        verified.hidden = !user?.emailVerified;
        verified.title = GoomAuthProviders.accountLabels(window.getGoomLanguage())[2];
        verified.setAttribute('aria-label', verified.title);
        const emailStatus = byId('accountEmailStatus');
        emailStatus.hidden = Boolean(user?.emailVerified);
        emailStatus.textContent = tr('E-mail zatím není ověřen');
        byId('btnAccountVerifyEmail').hidden = Boolean(user?.emailVerified);
        byId('accountCloudInfo').textContent = tr(entitled ? 'Ukládejte projekty a otevírejte je i z jiného zařízení.' : 'Cloudové úložiště je součástí PROJECT.');
        const seatPeriods = license?.companyApplicationExpiresAt ?? license?.applicationExpiresAt;
        companySeatForm.hidden = !company || !entitled || !hasPaidAccess() || !(suiteExpiry(seatPeriods) > Date.now());
        const cloudButton = byId('btnAccountCloudProjects');
        cloudButton.classList.toggle('cloud-upgrade', !entitled);
        cloudButton.querySelector('span').textContent = tr(entitled ? 'Otevřít cloudové projekty' : 'Cloudové projekty');
        byId('btnAccountAdmin').hidden = !window.hasAdminAccess();
        byId('btnManageSubscription').hidden = !license?.billingCustomerId;
        const formatDate = value => new Date(value).toLocaleDateString(getGoomLocale());
        const periods = [];
        if (paidUntil() > 0) {
            const mode = license.applicationBillingModes?.[APP_PRODUCT] || license.billingMode;
            periods.push(tr`Přístup do: ${formatDate(paidUntil())}` + ' · ' + tr(license.cancelAtPeriodEnd
                ? 'Automatické obnovení je vypnuto.' : mode === 'annual' ? 'Roční předplatné.' : 'Měsíční předplatné.'));
        }
        if (grantedUntil() > Date.now()) periods.push(tr`Přístup od správce do: ${formatDate(grantedUntil())}`);
        if (companyUntil() > Date.now()) periods.push(tr`Firemní přístup do: ${formatDate(companyUntil())}`);
        byId('accountSubscriptionPeriod').textContent = periods.join(' · ');
        const label = tr('Uživatelský účet');
        const toolbarButton = byId('btnOpenCloudProjectsToolbar');
        toolbarButton.setAttribute('aria-label', label);
        toolbarButton.setAttribute('data-tooltip', label);
        if (toolbarButton.dataset.icon !== 'user') {
            toolbarButton.dataset.icon = 'user';
            toolbarButton.innerHTML = userIcon;
        }
        document.documentElement.dataset.plan = entitled ? 'pro' : 'free';
    }
    function announce() {
        render();
        clearTimeout(expiryTimer);
        const expiryMs = Math.min(...[paidUntil(), grantedUntil(), companyUntil()].filter(value => value > Date.now()));
        if (Number.isFinite(expiryMs)) expiryTimer = setTimeout(announce, Math.min(2147483647, expiryMs - Date.now() + 25));
        document.dispatchEvent(new CustomEvent('goom-account-changed', { detail: { user: window.getFirebaseUser(), profile, licensed: window.hasCloudAccess() } }));
    }
    function renderCompanyField() {
        const checkbox = byId('accountCompanyType');
        const company = checkbox.checked;
        byId('accountCompanyIcoField').hidden = !company;
        byId('accountCompanyIco').required = company;
        byId('accountCompanyTypeValue').textContent = tr(company ? 'Firma' : 'Osobní účet');
    }
    function fillForm() {
        const user = window.getFirebaseUser();
        byId('accountDisplayName').value = profile?.displayName || user?.displayName || user?.email?.split('@')[0] || '';
        byId('accountCompanyType').checked = profile?.accountType === 'company';
        byId('accountCompanyType').disabled = profile?.accountType === 'company';
        byId('accountCompanyIco').value = profile?.ico || '';
        renderCompanyField();
    }
    function fillCompanySeatForm() {
        if (companyTeamDirty) return;
        companySeatInputs.forEach((input, index) => { input.value = companyTeam?.members?.[index]?.email || ''; });
    }

    function profileData(user, data, createdAt) {
        const displayName = String(data.displayName || user.displayName || user.email?.split('@')[0] || '').trim().slice(0, 120);
        const accountType = data.accountType === 'company' ? 'company' : 'personal';
        const ico = accountType === 'company' ? normalizeIco(data.ico) : '';
        if (!displayName) throw new Error(tr('Zadejte své jméno.'));
        if (accountType === 'company' && !validIco(ico)) throw new Error(tr('Zadejte platné osmimístné IČO.'));
        const timestamp = window.firebase.firestore.FieldValue.serverTimestamp();
        return { displayName, email: user.email, accountType, ico, locale: window.getGoomLanguage(), createdAt: createdAt || timestamp, updatedAt: timestamp };
    }
    async function recordEditorVisit() {
        const user = window.getFirebaseUser();
        if (!user || user.uid !== uid || !profile || document.visibilityState !== 'visible') return;
        const key = `goom-visit:${APP_PRODUCT}:${user.uid}`;
        let previous = editorVisits.get(key);
        try { previous ??= Number(sessionStorage.getItem(key)); }
        catch { /* Session storage can be disabled. */ }
        const now = Date.now();
        if (now - (previous || 0) < visitInterval) return;
        const visitGeneration = generation;
        editorVisits.set(key, now);
        try {
            const db = await window.getFirebaseDatabase();
            if (visitGeneration !== generation || window.getFirebaseUser()?.uid !== user.uid) return;
            await db.collection('goomEditorActivity').doc(user.uid).set({
                lastSeen: window.firebase.firestore.FieldValue.serverTimestamp(),
                application: APP_PRODUCT
            });
            try { sessionStorage.setItem(key, String(now)); }
            catch { /* The in-memory throttle still applies. */ }
        } catch {
            // Older Firestore rules may not allow activity writes yet.
        }
    }
    document.addEventListener('visibilitychange', recordEditorVisit);

    async function load(user, sessionGeneration) {
        if (sessionGeneration !== generation || user.uid !== uid) return;
        const db = await window.getFirebaseDatabase();
        const profileRef = db.collection('users').doc(user.uid);
        const licenseRef = db.collection('cloudLicenses').doc(user.uid);
        const grantRef = db.collection('goomProgramGrants').doc(user.uid);
        const adminRef = db.collection('goomAdmins').doc(user.uid);
        const teamRef = db.collection('proCompanyTeams').doc(user.uid);
        let [storedProfile, storedLicense, storedGrant, storedAdmin] = await Promise.all([
            profileRef.get(), licenseRef.get(), grantRef.get().catch(() => null), adminRef.get({ source: 'server' }).catch(() => null)
        ]);
        if (sessionGeneration !== generation) return;
        if (!storedProfile.exists) {
            const data = profileData(user, {}, null);
            await db.runTransaction(async transaction => {
                const existing = await transaction.get(profileRef);
                if (!existing.exists) transaction.set(profileRef, data);
            });
            storedProfile = await profileRef.get();
        }
        if (sessionGeneration !== generation) return;
        profile = storedProfile.data();
        void recordEditorVisit();
        license = storedLicense.exists ? storedLicense.data() : null;
        grant = storedGrant?.exists ? storedGrant.data() : null;
        adminRole = storedAdmin?.data()?.role ?? null;
        announce();
        fillForm();
        if (sessionGeneration !== generation) return;
        if (!unsubscribe.length) {
            const watch = (ref, callback) => ref.onSnapshot(snapshot => {
                if (sessionGeneration !== generation) return;
                callback(snapshot.exists ? snapshot.data() : null);
                announce();
            }, () => {
                if (sessionGeneration !== generation) return;
                license = null;
                announce();
                feedback(tr('Údaje účtu nelze načíst. Zkuste to znovu.'), true);
            });
            unsubscribe = [watch(profileRef, value => { profile = value; }), watch(licenseRef, value => { license = value; }),
                grantRef.onSnapshot(snapshot => {
                    if (sessionGeneration !== generation) return;
                    grant = snapshot.exists ? snapshot.data() : null;
                    announce();
                }, () => {
                    if (sessionGeneration !== generation) return;
                    grant = null;
                    announce();
                }), adminRef.onSnapshot(snapshot => {
                    if (sessionGeneration !== generation || snapshot.metadata?.fromCache) return;
                    adminRole = snapshot.data()?.role ?? null;
                    announce();
                }, () => {
                    if (sessionGeneration !== generation) return;
                    adminRole = null;
                    announce();
                }), teamRef.onSnapshot(snapshot => {
                    if (sessionGeneration !== generation) return;
                    companyTeam = snapshot.data() || null;
                    fillCompanySeatForm();
                }, () => {})];
        }
        if (user.emailVerified && !(companyUntil() > Date.now())) {
            void window.claimCompanyProSeat().catch(() => {});
        }
    }
    window.refreshUserAccount = async () => {
        const user = window.getFirebaseUser();
        if (!user) return;
        await ready;
        if (user.uid !== uid || window.getFirebaseUser()?.uid !== user.uid) return;
        const sessionGeneration = generation;
        ready = load(user, sessionGeneration).catch(() => {
            if (sessionGeneration !== generation) return;
            license = null; grant = null;
            announce();
            feedback(tr('Údaje účtu nelze načíst. Zkuste to znovu.'), true);
        });
        await ready;
    };
    window.saveAccountProfile = async data => {
        const user = window.getFirebaseUser();
        if (!user) throw new Error(tr('Přihlaste se ke svému účtu.'));
        await ready;
        if (user.uid !== uid || window.getFirebaseUser()?.uid !== user.uid) return;
        const operationGeneration = generation;
        const db = await window.getFirebaseDatabase();
        const result = await db.runTransaction(async transaction => {
            const profileRef = db.collection('users').doc(user.uid);
            const oldProfile = await transaction.get(profileRef);
            const updated = profileData(user, data, oldProfile.exists ? oldProfile.data().createdAt : null);
            transaction.set(profileRef, updated);
            return updated;
        });
        if (generation !== operationGeneration) return;
        profile = result;
        announce();
        fillForm();
    };
    window.ensureCloudAccess = async () => {
        await ready;
        return window.hasCloudAccess();
    };
    window.openAccountPanel = async () => {
        if (!window.getFirebaseUser()) { showWelcomeScreen(); return; }
        window.clearGoomTooltips?.();
        const wasOpen = byId('userAccountModal').style.display === 'flex';
        byId('userAccountModal').style.display = 'flex';
        if (!wasOpen) {
            byId('userAccountModal').querySelector('.account-card').scrollTop = 0;
            byId('accountEditSummary').parentElement.open = false;
        }
        const accountUser = window.getFirebaseUser();
        if (GoomAuthProviders.available('seznam.cz') && seznamStatus?.uid !== accountUser.uid) {
            void GoomSeznamAuth.linked(accountUser).then(linked => {
                if (window.getFirebaseUser()?.uid !== accountUser.uid) return;
                seznamStatus = { uid: accountUser.uid, linked };
                renderLinkMethods(window.getFirebaseUser());
            }).catch(() => {});
        }
        render(); fillForm();
        await ready;
        render(); fillForm();
        void window.refreshCloudCapacity?.();
    };

    document.addEventListener('goom-auth-state-changed', event => {
        const user = event.detail.user;
        if (user?.uid === uid) return;
        generation++;
        const sessionGeneration = generation;
        unsubscribe.forEach(stop => stop()); unsubscribe = [];
        uid = user?.uid || null;
        seznamStatus = null;
        profile = null;
        license = null; grant = null; adminRole = null;
        companyTeam = null; companyTeamDirty = false;
        byId('companySeatStatus').hidden = true;
        fillCompanySeatForm();
        feedback();
        if (!user) byId('userAccountModal').style.display = 'none';
        announce();
        ready = user ? load(user, sessionGeneration).catch(() => {
            if (sessionGeneration !== generation) return;
            license = null; grant = null;
            announce();
            feedback(tr('Údaje účtu nelze načíst. Zkuste to znovu.'), true);
        }) : Promise.resolve();
    });
    document.querySelectorAll('[data-open-account]').forEach(button => button.addEventListener('click', async () => {
        await ready;
        await window.openAccountPanel();
    }));
    byId('btnWelcomeProfile').addEventListener('click', window.openAccountPanel);
    byId('btnAccountClose').addEventListener('click', () => { byId('userAccountModal').style.display = 'none'; });
    for (const [id, provider] of linkedMethods) {
        byId(id).addEventListener('click', async () => {
            const user = window.getFirebaseUser();
            if (!user || linkingMethod || byId(id).hidden || !GoomAuthProviders.available(provider)) return;
            linkingMethod = true;
            renderLinkMethods(user);
            const labels = GoomAuthProviders.labels(window.getGoomLanguage());
            try {
                if (provider === 'seznam.cz') {
                    await GoomSeznamAuth.start(getFirebaseAuth, user);
                    if (window.getFirebaseUser()?.uid === user.uid) {
                        seznamStatus = { uid: user.uid, linked: true };
                        feedback(labels[4]);
                    }
                    return;
                }
                const result = await user.linkWithPopup(GoomAuthProviders.provider(provider));
                if (result.user.uid !== user.uid || window.getFirebaseUser()?.uid !== user.uid) return;
                await window.ensureFirebaseSession();
                if (window.getFirebaseUser()?.uid === user.uid) feedback(labels[4]);
            } catch (error) {
                if (window.getFirebaseUser()?.uid === user.uid && !GoomAuthProviders.isCancelled(error)) {
                    feedback(GoomAuthProviders.errorMessage(error, provider, window.getGoomLanguage(), tr('Přihlášení se nezdařilo')), true);
                }
            } finally {
                linkingMethod = false;
                renderLinkMethods(window.getFirebaseUser());
            }
        });
    }
    byId('accountCompanyType').addEventListener('change', renderCompanyField);
    byId('accountProfileForm').addEventListener('submit', async event => {
        event.preventDefault();
        byId('btnAccountSave').disabled = true;
        try {
            await window.saveAccountProfile({ displayName: byId('accountDisplayName').value,
                accountType: byId('accountCompanyType').checked ? 'company' : 'personal', ico: byId('accountCompanyIco').value });
            feedback(tr('Údaje účtu byly uloženy.'));
        } catch (error) { feedback(error.code ? tr('Údaje účtu nelze načíst. Zkuste to znovu.') : error.message, true); }
        finally { byId('btnAccountSave').disabled = false; }
    });
    companySeatForm.addEventListener('input', () => {
        companyTeamDirty = true;
        byId('companySeatStatus').hidden = true;
    });
    companySeatForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (companySeatForm.hidden) return;
        const operationGeneration = generation;
        const button = byId('btnSaveCompanySeats');
        const status = byId('companySeatStatus');
        const emails = companySeatInputs.map(input => input.value.trim()).filter(Boolean);
        button.disabled = true;
        companySeatInputs.forEach(input => { input.disabled = true; });
        try {
            const result = await window.callProBilling('goomCompanySeats', { action: 'save', emails });
            if (generation !== operationGeneration) return;
            companyTeam = result;
            companyTeamDirty = false;
            fillCompanySeatForm();
            status.textContent = tr('Firemní přístupy byly uloženy.');
        } catch (error) {
            if (generation !== operationGeneration) return;
            status.textContent = tr(error.code?.endsWith('already-exists') ? 'Některý e-mail už patří k jiné firmě.'
                : error.code?.endsWith('invalid-argument') ? 'Zadejte různé e-maily kolegů.' : 'Firemní přístupy se nepodařilo uložit.');
        } finally {
            button.disabled = false;
            companySeatInputs.forEach(input => { input.disabled = false; });
            if (generation === operationGeneration) status.hidden = false;
        }
    });
    byId('btnAccountVerifyEmail').addEventListener('click', async () => {
        try {
            const auth = await getFirebaseAuth();
            auth.languageCode = window.getGoomLanguage();
            await auth.currentUser.sendEmailVerification();
            feedback(tr('Ověřovací e-mail byl odeslán. Po potvrzení klikněte na „E-mail jsem ověřil(a)“.'));
        } catch { feedback(tr('Ověření e-mailu se nepodařilo odeslat. Zkuste to z nastavení účtu.'), true); }
    });
    byId('btnAccountRefresh').addEventListener('click', async () => {
        byId('btnAccountRefresh').disabled = true;
        try { if (await window.ensureFirebaseSession()) { await window.refreshUserAccount(); render(); } }
        finally { byId('btnAccountRefresh').disabled = false; }
    });
    byId('btnAccountCloudProjects').addEventListener('click', async () => {
        if (!await window.ensureCloudAccess()) { window.requestProUpgrade?.(); return; }
        byId('userAccountModal').style.display = 'none';
        await window.openCloudProjects();
    });
    byId('btnAccountSignOut').addEventListener('click', async () => {
        try { await (await getFirebaseAuth()).signOut(); }
        catch { feedback(tr('Не удалось выйти из аккаунта'), true); }
    });
    byId('btnManageSubscription').addEventListener('click', async event => {
        const button = event.currentTarget;
        button.disabled = true;
        try {
            const result = await window.callProBilling('createProPortal');
            const url = new URL(result.url);
            if (url.protocol !== 'https:' || url.hostname !== 'billing.stripe.com') throw new Error('Invalid billing URL');
            location.assign(url.href);
        } catch { feedback(tr('Správu předplatného nyní nelze otevřít. Zkuste to později.'), true); }
        finally { button.disabled = false; }
    });
    window.addEventListener('goom-language-changed', render);
    render();
})();
