// オフラインでも開けるようにするための Service Worker。
// アプリのファイルだけをキャッシュする(患者データはlocalStorageにあり、ここでは扱わない)。
// 更新時は CACHE の番号を上げる。
const CACHE = 'audiogram-v2';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png',
  './manual.html', './manual/top.png', './manual/tablet.png', './manual/expand.png', './manual/drag.png', './manual/select.png',
  './manual/table.png', './manual/extra.png', './manual/avg.png', './manual/save.png', './manual/list.png', './manual/menu.png',
  './manual/sheet.png', './manual/settings.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// ネットワーク優先(更新がすぐ届く)。つながらない・3秒以内に返らないときはキャッシュ。
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await Promise.race([
        fetch(req),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000))
      ]);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    } catch (_) {
      return (await cache.match(req, { ignoreSearch: true })) ||
             (req.mode === 'navigate' ? await cache.match('./index.html') : Response.error());
    }
  })());
});
