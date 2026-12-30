// Offline support. Bump VERSION whenever you change index.html so phones pick up the update.
const VERSION = 'ascend-v30';
const AVATARS = ['E','D','C','B','A','S','Splus','SS','SSS'].map(r => './avatars/avatar-' + r + '.webp');
const GEAR = ['STR','AGI','VIT','INT','SEN'].flatMap(k => ['E','D','C','B','A','S','Splus','SS','SSS'].map(r => 'w-' + k + '-' + r))
  .concat([1,2,3,4,5,6,7,8,9,10].map(n => 'c-' + n), ['body','rock1','rock2','rock3','wind1','wind2','grove','mote','glyph','moth','orb'].map(n => 'fx-' + n))
  .map(n => './avatars/gear/' + n + '.webp');
const BOSSES = [1,2,3,4,5,6,7,8,9,10].map(n => './bosses/boss-' + String(n).padStart(3, '0') + '.webp');
const CORE = ['./', './index.html', './manifest.json', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)
    .then(() => Promise.all(AVATARS.concat(GEAR, BOSSES).map(a => c.add(a).catch(() => {})))))   // a missing picture must not block the update
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // App page: try the network first (gets updates), fall back to cache offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  // Everything else (icons, fonts): cache first, then network.
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
