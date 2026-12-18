const CACHE_NAME = 'mindweave-v8';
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

// Fetch Event - Network-First for HTML, Cache-First for others
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // Strategy: Network-First for HTML files to ensure updates
  if (event.request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname === '/' || url.pathname.endsWith('/supabase-auth.js')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Strategy: Cache-First for assets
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
