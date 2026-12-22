// Show the reload panel when the app script can't be fetched, or stops before the first screen is drawn.
function startupFailed() {
    const loading = document.querySelector('#main .gd-loading');
    if (!loading) return;
    loading.replaceWith(document.getElementById('startup-failure').content.cloneNode(true));
    document.getElementById('startup-error-title').focus({ preventScroll: true });
}
addEventListener('error', event => {
    if (event.target === window || event.target.matches?.('[data-fieldhouse-app]')) startupFailed();
  }, true);
