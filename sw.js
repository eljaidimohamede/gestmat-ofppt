// Service worker minimal : permet l'utilisation hors connexion une fois l'application ouverte.
const NOM = 'gestmat-v1';
const FICHIERS = ['./', 'index.html', 'css/style.css', 'js/data.js', 'js/ui.js', 'js/vues.js', 'js/imprimes.js', 'js/app.js', 'manifest.json', 'icons/icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(NOM).then(c => c.addAll(FICHIERS))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== NOM).map(k => caches.delete(k))))); });
self.addEventListener('fetch', e => { e.respondWith(fetch(e.request).catch(() => caches.match(e.request))); });
