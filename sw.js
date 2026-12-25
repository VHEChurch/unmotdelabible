// Un mot de la Bible · service worker
// Rend le site installable et lisible hors connexion pour les Bibles libres déjà ouvertes.
// Rien de ce qui vient d'un autre site n'est gardé : la Bible du Semeur et l'audio YouVersion
// sont toujours demandés en direct (exigence de Biblica et de YouVersion).
const VERSION = 'umb-2026-12-25b';
// Les chapitres et le lexique déjà ouverts sont gardés à part : une nouvelle version du site ne les efface pas.
const TEXTES = 'umb-textes-1';
const estTexte = (u) => /\/data\/(bibles\/[^/]+|strong)\/[^/]+$/.test(u.pathname);
const COQUILLE = [
  'app.html', 'manifest.webmanifest', 'config.json',
  'js/app.js?v=45', 'js/adresses.js?v=5', 'js/mabible.js?v=4', 'js/synchro.js?v=1', 'js/compte.js?v=2', 'js/gabarits.js?v=5', 'js/morph.js?v=3', 'css/site.css?v=36',
  'img/logo-encre.svg', 'img/logo-clair.svg', 'img/logo-empile-encre.svg', 'img/symbole.svg', 'img/favicon.svg', 'img/icone-192.png', 'img/apple-touch-icon.png',
  'data/bibles/versions.json', 'data/bibles/livres.json', 'data/capsules.json', 'data/youversion.json', 'data/adresses-strong.json',
  'fonts/montserrat-latin-wght-normal.woff2', 'fonts/literata-latin-wght-normal.woff2', 'fonts/anton-latin-400-normal.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(COQUILLE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== VERSION && k !== TEXTES).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // YouVersion, vidéos, audio : toujours en direct
  if (req.headers.get('range')) return; // lecture vidéo par plages : laisser passer

  // Pages : le réseau d'abord ; hors connexion, la coquille de l'application, qui sait lire l'adresse demandée
  if (req.mode === 'navigate') { e.respondWith(fetch(req, { cache: 'no-cache' }).catch(() => caches.match('app.html'))); return; }
  // Réglages et liste des capsules (elle change chaque jour) : le réseau d'abord, la copie si on est hors connexion
  if (/\/(config|data\/capsules|data\/capsules-textes)\.json$/.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then((r) => { if (r.ok) { const copie = r.clone(); caches.open(VERSION).then((c) => c.put(req, copie)); } return r; }).catch(() => caches.match(req)));
    return;
  }

  // Le reste (styles, code, polices, images, textes bibliques libres) : la copie tout de suite, mise à jour en arrière-plan
  e.respondWith(caches.open(estTexte(url) ? TEXTES : VERSION).then(async (c) => {
    const garde = await c.match(req);
    const frais = fetch(req).then((r) => { if (r.ok && !url.pathname.endsWith('.mp4')) c.put(req, r.clone()); return r; }).catch(() => garde);
    return garde || frais;
  }));
});
