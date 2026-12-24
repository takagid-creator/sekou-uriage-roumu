/* 施工グループ 売上・労務管理APP — Service Worker
   アプリ本体は毎回ネットから最新を取り（オフライン時は控えを表示）、
   グラフ・Excel用のライブラリは一度取ったら控えを使います。
   スプレッドシート（GAS）との通信には手を出しません。 */
const VER = 'v85';
const CACHE = 'sekou-uriage-roumu-' + VER;
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sekou-uriage-roumu-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (/script\.google(usercontent)?\.com$/.test(url.hostname)) return;           // GAS は素通し
  const isPage = req.mode === 'navigate' || (url.origin === location.origin && /\/$|\.html$/.test(url.pathname));
  if (url.origin === location.origin) {                                            // 本体：ネット優先
    const fr = isPage ? new Request(url.href, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' }); // ブラウザの控え（最大10分）を使わず毎回確認
    e.respondWith(fetch(fr).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(isPage ? './index.html' : req, cp)); return res; })
      .catch(() => caches.match(isPage ? './index.html' : req).then(r => r || caches.match('./'))));
    return;
  }
  if (/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.hostname)) { // ライブラリ・フォント：控え優先
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res; })));
  }
});
