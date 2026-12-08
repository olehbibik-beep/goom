(() => {
    const query = new URLSearchParams(location.search);
    window.history.replaceState(null, '', location.pathname);
    const code = query.get('code');
    const state = query.get('state');
    const error = query.get('error');
    if (window.opener && /^[A-Za-z0-9_-]{43}$/.test(state || '') && (code || error)) {
        window.opener.postMessage({ type: 'goom-seznam-oauth', state, code, error }, location.origin);
    }
})();
