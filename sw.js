/* Fruto do espírito - K. D. — service worker
   Ao publicar uma versão nova dos arquivos, aumente o número abaixo. */
const VERSAO = 'fruto-kd-v1';
const ARQUIVOS = [
  './', './index.html', './instalar.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png', './icons/favicon-32.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  /* Páginas: busca a versão nova primeiro; sem internet, usa a guardada */
  if (req.mode === 'navigate' || (url.origin === location.origin && url.pathname.endsWith('.html'))) {
    e.respondWith(
      fetch(req).then(r => { const copia = r.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); return r; })
        .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
    );
    return;
  }

  /* Arquivos do próprio app, fontes e o SDK do Firebase: usa o guardado e atualiza por trás */
  const guardavel = url.origin === location.origin ||
    /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) ||
    (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/'));
  if (!guardavel) return;   /* banco do Firebase e links do jw.org passam direto */

  e.respondWith(
    caches.match(req).then(guardado => {
      const rede = fetch(req).then(r => {
        if (r && (r.ok || r.type === 'opaque')) { const copia = r.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); }
        return r;
      }).catch(() => guardado);
      return guardado || rede;
    })
  );
});
