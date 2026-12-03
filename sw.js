// Offline: App-Shell stale-while-revalidate.
const V = 'logik-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'icons/maskable.svg', 'src/style.css', 'src/app.js',
  'src/logic/syntax.js', 'src/logic/prop.js', 'src/logic/fol.js', 'src/logic/fitch.js', 'src/logic/frege.js', 'src/data/exercises.js',
  'src/ui/dom.js', 'src/ui/home-view.js', 'src/ui/prop-view.js', 'src/ui/fitch-view.js', 'src/ui/fol-view.js', 'src/ui/frege-view.js', 'src/ui/meta-view.js', 'src/ui/exercises-view.js', 'src/ui/help-view.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then((c) => c.match(e.request, { ignoreSearch: true }).then((m) => {
    const f = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => m);
    return m || f;
  })));
});
