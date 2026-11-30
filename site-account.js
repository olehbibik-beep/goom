window.renderGoomAccountBadge = (target, account) => {
    target.hidden = !account;
    if (!account) {
        target.replaceChildren();
        return;
    }
    const name = account.displayName?.trim() || account.email?.split('@')[0] || 'GooM';
    const avatar = document.createElement('span');
    avatar.className = 'site-account-avatar';
    avatar.setAttribute('aria-hidden','true');
    avatar.textContent = name.split(/\s+/u).slice(0,2).map(part => Array.from(part)[0]).join('').toLocaleUpperCase();
    const label = document.createElement('span');
    label.className = 'site-account-name';
    label.textContent = name;
    target.title = name;
    target.replaceChildren(avatar,label);
};
