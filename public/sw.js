// Service worker: guarda la app para que funcione sin conexión.
const CACHE = 'ondas-v10';
const ASSETS = [
  '/', '/index.html', '/styles.css', '/app.js', '/engine.js', '/tracks.js', '/music.js', '/quotes.js', '/viz.js', '/scenes.js',
  '/manifest.webmanifest',
  '/icons/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  // Cada archivo por separado: si alguno falla (por ejemplo, sin contraseña), los demás se guardan igual.
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Red primero (para recibir actualizaciones) y caché si no hay conexión.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Con conexión, las páginas las pide el navegador directamente, para que pueda
  // mostrar la ventana de contraseña. Sin conexión, se abre la copia guardada.
  if (e.request.mode === 'navigate') {
    if (self.navigator.onLine) return;
    e.respondWith(caches.match('/').then((r) => r || fetch(e.request)));
    return;
  }
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('/')))
  );
});
