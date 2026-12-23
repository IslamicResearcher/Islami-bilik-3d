// İslami bilik: oflayn oxu.
// Səhifələr: əvvəl şəbəkə (4 saniyə gözləyir), olmasa yaddaş, o da olmasa "Bağlantı yoxdur" səhifəsi.
// Şriftlər və /_astro/ faylları adında hash olduğu üçün dəyişmir: birbaşa yaddaşdan verilir.
// Qalan fayllar: yaddaşdan dərhal verilir, arxada yenilənir.
const VERSION = 'v1';
const PAGES = `ib3d-pages-${VERSION}`;
const ASSETS = `ib3d-assets-${VERSION}`;
const BASE = new URL(self.registration.scope).pathname;
const OFFLINE = `${BASE}oflayn/`;
const CORE = [BASE, OFFLINE, `${BASE}manifest.webmanifest`, `${BASE}favicon.svg`];
const MAX_PAGES = 80;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(PAGES).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ib3d-') && ![PAGES, ASSETS].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trim(name, max) {
  const c = await caches.open(name);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) if (!CORE.includes(new URL(keys[i].url).pathname)) await c.delete(keys[i]);
}

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }

async function page(req) {
  const c = await caches.open(PAGES);
  try {
    const res = await Promise.race([fetch(req), timeout(4000)]);
    if (res.ok) { c.put(req, res.clone()); trim(PAGES, MAX_PAGES); }
    return res;
  } catch {
    return (await c.match(req, { ignoreSearch: true })) || (await c.match(OFFLINE)) || Response.error();
  }
}

async function immutable(req) {
  const c = await caches.open(ASSETS);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) c.put(req, res.clone());
  return res;
}

async function stale(req, event) {
  const c = await caches.open(ASSETS);
  const hit = await c.match(req);
  const net = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
  if (hit) { event.waitUntil(net); return hit; }
  return net;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(BASE)) return;
  const isPage = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (isPage) e.respondWith(page(req));
  else if (u.pathname.includes('/_astro/') || /\.(woff2?|ttf)$/.test(u.pathname)) e.respondWith(immutable(req));
  else e.respondWith(stale(req, e));
});
