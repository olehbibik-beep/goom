(() => {
    const dialog = document.getElementById('feedbackDialog');
    const form = document.getElementById('feedbackForm');
    const message = document.getElementById('feedbackMessage');
    const status = document.getElementById('feedbackStatus');
    const send = document.getElementById('btnFeedbackSend');
    const close = document.getElementById('btnFeedbackClose');
    const label = form.querySelector('label[for=feedbackMessage]');
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'btn-cad';
    retry.id = 'btnFeedbackRetry';
    retry.hidden = true;
    form.querySelector('.app-dialog-actions').append(retry);

    let uid, revision = 0, state, operation, endCheck, endSend;
    let failed = false;
    const canSend = user => Boolean(user?.email && user.emailVerified);
    const submitted = () => state?.submittedToday === true || state?.canSubmit === false;
    const today = () => window.goomUI(
        'Komentář za dnešek už byl odeslán. Další můžete odeslat zítra.',
        'Your feedback for today has been sent. You can send another tomorrow.',
        'Ihr Feedback für heute wurde gesendet. Ein weiteres ist morgen möglich.',
        'Отзыв за сегодня уже отправлен. Следующий можно отправить завтра.',
        'Dzisiejsza opinia została już wysłana. Kolejną możesz wysłać jutro.'
    );

    function show(text, error = false) {
        status.textContent = text;
        status.dataset.error = String(error);
        status.hidden = !text;
    }

    function render() {
        const enabled = canSend(window.getFirebaseUser());
        const blocked = submitted();
        message.hidden = label.hidden = send.hidden = blocked || Boolean(endCheck) || failed;
        message.disabled = send.disabled = Boolean(endCheck || endSend) || !enabled || blocked;
        close.disabled = Boolean(endSend);
        retry.hidden = !failed;
        retry.textContent = tr('Obnovit údaje');
        if (!enabled) show(tr('Pro odeslání zprávy se přihlaste s ověřeným e-mailem.'), true);
        else if (blocked) show(today());
    }

    function resetAccount(user) {
        if (uid === user?.uid) return;
        uid = user?.uid;
        revision++;
        endCheck?.();
        endSend?.();
        endCheck = endSend = undefined;
        state = operation = undefined;
        failed = false;
        message.value = '';
    }

    async function check() {
        const user = window.getFirebaseUser();
        resetAccount(user);
        if (endCheck || endSend) return;
        state = undefined;
        failed = false;
        show('');
        if (!canSend(user)) { render(); return; }

        const generation = ++revision;
        const end = endCheck = window.startGoomBusy(dialog);
        render();
        try {
            const result = await window.callProBilling('goomReviews', {action:'mine'});
            if (generation === revision) state = result;
        } catch {
            if (generation === revision) {
                failed = true;
                show(tr('Zprávu se nepodařilo odeslat. Zkuste to znovu.'), true);
            }
        } finally {
            end();
            if (generation === revision) { endCheck = undefined; render(); }
        }
    }

    document.getElementById('btnOpenFeedback').addEventListener('click', () => {
        dialog.showModal();
        void check();
    });
    close.onclick = () => dialog.close();
    retry.onclick = () => void check();
    dialog.addEventListener('close', () => {
        if (dialog.open) return;
        revision++;
        endCheck?.();
        endSend?.();
        endCheck = endSend = undefined;
    });
    dialog.addEventListener('cancel', event => { if (endSend) event.preventDefault(); });
    dialog.addEventListener('keydown', event => event.stopPropagation());
    message.oninput = () => show('');
    document.addEventListener('goom-account-changed', () => { if (dialog.open) void check(); });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        const user = window.getFirebaseUser();
        const text = message.value.trim();
        if (endSend || endCheck || failed || submitted() || !canSend(user)) return;
        if (!text) { show(tr('Napište zprávu.'), true); return; }
        const generation = revision;
        const key = user.uid + text;
        if (operation?.key !== key) operation = {key,id:crypto.randomUUID()};
        const end = endSend = window.startGoomBusy(dialog);
        show('');
        render();
        try {
            const result = await window.callProBilling('goomReviews', {
                action:'feedback',message:text,application:APP_PRODUCT,operationId:operation.id
            });
            if (generation !== revision || window.getFirebaseUser()?.uid !== user.uid) return;
            state = result;
            message.value = '';
            operation = undefined;
            show(today());
        } catch {
            if (generation === revision) show(tr('Zprávu se nepodařilo odeslat. Zkuste to znovu.'), true);
        } finally {
            end();
            if (generation === revision) { endSend = undefined; render(); }
        }
    });
})();
