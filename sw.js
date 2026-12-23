const CACHE_NAME = 'mindweave-v10';
const ASSETS = [
  '/',
  '/index.html',
  '/store.html',
  '/blog.html',
  '/campaign-free-prompts.html',
  '/free-starter.html',
  '/prompt-lab.html',
  '/product.html',
  '/cart.html',
  '/checkout.html',
  '/library.html',
  '/manifest.json',
  '/supabase-auth.js',
  '/analytics.js',
  '/config.js',
  '/ai-assistant.js',
  '/content-data.json',
  '/assets/og-image.png',
  '/assets/icon-192.png',
  '/assets/icon-512.png'
];

// Install Event - Pre-cache assets
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
});

// Activate Event - Clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event - Network-First for pages/data/code, Cache-First for images.
// Only GET requests are cached; API and form POSTs always go to the network.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const networkFirst = event.request.mode === 'navigate'
    || /\.(html|json|js|css|xml|txt)$/.test(url.pathname)
    || url.pathname === '/';
  if (networkFirst) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request).then((res) => {
        if (!res || res.status !== 200 || res.type !== 'basic') return res;
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return res;
      });
    })
  );
});
