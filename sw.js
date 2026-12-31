/* RumahKita-Web — service worker v1.22
   Naikkan CACHE setiap rilis agar cache lama dibuang.
   Halaman, manifest & ikon: ambil versi terbaru dulu; cache hanya cadangan saat offline.
   Aset statis lain: pakai cache, lalu perbarui di latar belakang. */
const CACHE = 'rumahkita-web-1.22';
const CORE = ['./', './index.html', './manifest.json', './favicon.png', './apple-touch-icon.png',
  './icon-192.png', './icon-512.png', './icon-512-maskable.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u =>
    fetch(u, {cache: 'reload'}).then(r => r.ok && c.put(u, r)).catch(() => {})))));
});

self.addEventListener('activate', e => {
  // Hanya hapus cache milik RumahKita-Web (aplikasi lain bisa berbagi domain yang sama).
  const mine = k => k === 'rumahkita-v1' || k.startsWith('rumahkita-web-');
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => mine(k) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const save = (req, res) => {
  if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
  return res;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;      // Firebase & CDN tidak disentuh
  const page = req.mode === 'navigate';
  if (page || /\.(html|png)$|\/manifest\.json$/.test(url.pathname)) {
    e.respondWith(fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'}).then(r => save(req, r))
      .catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || (page ? caches.match('./index.html') : Response.error()))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => save(req, r));
    if (hit) { net.catch(() => {}); return hit; }
    return net;
  }));
});
