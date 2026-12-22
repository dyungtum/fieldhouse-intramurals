document.addEventListener('error', event => {
    if (!event.target.matches?.('[data-fieldhouse-app]')) return;
    const loading = document.querySelector('#main .gd-loading');
    if (!loading) return;
    loading.replaceWith(document.getElementById('startup-failure').content.cloneNode(true));
    document.getElementById('startup-error-title').focus({ preventScroll: true });
  }, true);
