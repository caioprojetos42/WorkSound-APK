const CACHE_NAME = 'worksound-v2';
const AUDIO_CACHE_NAME = 'worksound-audio-cache';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch(() => {});
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME && key !== AUDIO_CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Only intercept GET requests
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Serve from Audio Cache if audio cache URL
  if (url.pathname.startsWith('/audio-cache/')) {
    event.respondWith(
      caches.open(AUDIO_CACHE_NAME).then(async (audioCache) => {
        const cachedAudio = await audioCache.match(event.request);
        if (cachedAudio) {
          return cachedAudio;
        }
        return new Response('Audio not found in cache', { status: 404 });
      })
    );
    return;
  }

  // Ignore audio downloads / API proxies as they are managed via direct streaming / IndexedDB
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // Network falling back to cache strategy for offline app shell
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Cache successful response for app resources & fonts
        if (response.status === 200 && (response.type === 'basic' || response.type === 'cors' || response.type === 'opaque')) {
          const resClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, resClone);
          });
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          if (event.request.mode === 'navigate') {
            return caches.match('/index.html') || caches.match('/');
          }
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        });
      })
  );
});
