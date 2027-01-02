const scope = new URL(self.registration.scope);
const cachePrefix = `quantatracker-shell:${scope.pathname}:`;
const cacheName = `${cachePrefix}72`;
const shell = [
  'src/player-profile.js',
  './',
  'assets/favicon.png',
  'assets/arena.webp', 'assets/mark.svg', 'assets/logo.svg', 'assets/logo-on-dark.svg', 'assets/court.svg',
  'assets/bolt.svg', 'assets/summit.svg', 'assets/rush.svg', 'assets/storm.svg',
  'src/arena.js', 'src/play.js', 'src/quick-play.js', 'src/quick-demo.js', 'src/wifi.js', 'src/setup.js', 'src/dialog.js', 'assets/arena.css', 'assets/quick-play.css', 'assets/setup.css',
  'assets/shell.css', 'assets/games.css', 'src/menu.js', 'src/motion.js',
  'src/identity.js', 'src/stage.js', 'src/team-logos.js', 'src/standings.js', 'src/tournament-planner.js',
  'src/court.js', 'src/gamecast.js', 'src/live-tracker.js',
  'src/replays.js', 'src/replay-track.js', 'src/replay-video.js', 'src/replay-scene.js', 'src/replay-motion.js', 'src/three.js',
  'assets/gamecast.css', 'assets/live-tracker.css', 'assets/replays.css',
  'src/tournament-stats.js', 'src/following.js', 'src/player-page.js', 'src/home-stats.js', 'src/home-live.js', 'src/home-season.js', 'src/team-games.js', 'src/rosters.js', 'src/season.js', 'src/schedule-grid.js', 'src/tour-cloud.js', 'src/outside-scores.js', 'src/cloud.js', 'src/player-season.js', 'src/shot-map.js', 'src/logo.js', 'src/import-page.js', 'src/import-samples.js', 'src/imports.js', 'src/workbook.js', 'src/tickets.js', 'assets/vendor/jsQR.js',
  'assets/event.css', 'assets/quantatracker.css', 'assets/fonts/inter.woff2', 'assets/fonts/manrope.woff2',
  'assets/styles.css',
  'assets/game-day.css',
  'assets/fonts/barlow-condensed-600.woff2',
  'assets/fonts/barlow-condensed-700.woff2',
  'assets/vendor/qrcode-generator.js',
  'src/app.js', 'src/startup.js',
  'src/demo-auth.js',
  'src/game-day.js',
  'src/prototype-store.js',
  'src/scoring.js',
].map(path => new URL(path, scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(shell.map(url => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const oldCaches = (await caches.keys()).filter(name => (name.startsWith(cachePrefix) || name.startsWith(`fieldhouse-shell:${scope.pathname}:`)) && name !== cacheName);
    await Promise.all(oldCaches.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function loadShellFile(request, key) {
  try {
    // Always ask the server first (revalidating any browser-cached copy), so a refresh shows the latest deploy.
    const response = await fetch(request.mode === 'navigate' ? request.url : request, { cache: 'no-cache' });
    if (response.ok) {
      const copy = response.clone();
      try {
        const cache = await caches.open(cacheName);
        await cache.put(key, copy);
      } catch {
        // Cache storage can be unavailable without affecting the online visit.
      }
    } else if (response.status >= 500) {
      return await caches.match(key, { cacheName }) || response;
    }
    return response;
  } catch {
    return await caches.match(key, { cacheName }) || Response.error();
  }
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const page = request.mode === 'navigate' && url.origin === scope.origin &&
    (url.pathname === scope.pathname || url.pathname === `${scope.pathname}index.html`);
  const key = page ? scope.href : url.href;
  if (shell.includes(key)) event.respondWith(loadShellFile(request, key));
});
