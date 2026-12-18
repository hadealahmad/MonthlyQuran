const CACHE_NAME = 'monthlyquran-v1.8.1';
const urlsToCache = [
  './',
  './index.html',
  './core/css/fonts.css',
  './core/css/madina-mushaf.css',
  './core/css/themes.css',
  './core/css/components.css',
  './core/css/styles.css',
  './core/css/navigation.css',
  './core/css/brand.css',
  './core/js/env.js',
  './core/js/constants.js',
  './core/js/utils/logger.js',
  './core/js/utils/svg.js',
  './core/js/utils/debounce.js',
  './core/js/adapter/storage.js',
  './core/js/adapter/notifications.js',
  './core/js/storage.js',
  './core/js/sync.js',
  './core/js/backlog.js',
  './core/js/quran-api.js',
  './core/js/madina-layout.js',
  './core/js/algorithm.js',
  './core/js/i18n.js',
  './core/js/theme.js',
  './core/js/dialog.js',
  './core/js/components.js',
  './core/js/calendar.js',
  './core/js/ui.js',
  './core/js/utils/haptics.js',
  './core/js/app.js',
  './core/assets/fonts/Hafs.woff2',
  './core/assets/fonts/AmiriQuran.woff2',
  './core/assets/fonts/Amiri-Regular.ttf',
  './core/assets/fonts/IBMPlexSansArabic-Bold.ttf',
  './core/assets/fonts/IBMPlexSansArabic-Regular.ttf',
  './core/assets/fonts/ScheherazadeNew-Bold.ttf',
  './core/assets/fonts/ScheherazadeNew-Regular.ttf',
  './manifest.json'
];

// Always fetch fresh from network (never serve stale HTML/JS/CSS from cache when online)
const NETWORK_FIRST_EXTENSIONS = ['.html', '.css', '.js'];

function cacheIfValid(request, networkResponse) {
  if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
    return networkResponse;
  }
  const responseToCache = networkResponse.clone();
  caches.open(CACHE_NAME).then((cache) => {
    cache.put(request, responseToCache);
  });
  return networkResponse;
}

// Install event - cache resources
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(urlsToCache))
      .catch((err) => console.log('Cache install failed:', err))
  );
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

// Fetch event
self.addEventListener('fetch', (event) => {
  // Only handle same-origin GET requests; let everything else pass through
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const isNetworkFirst =
    event.request.mode === 'navigate' ||
    url.pathname === '/' ||
    NETWORK_FIRST_EXTENSIONS.some(ext => url.pathname.endsWith(ext));

  if (isNetworkFirst) {
    // Network-first for HTML/CSS/JS: always get fresh files when online, fall back to cache offline
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' })
        .then((networkResponse) => cacheIfValid(event.request, networkResponse))
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Cache-first for static assets (fonts, sqlite db, icons)
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        if (response) return response;
        return fetch(event.request).then((networkResponse) => cacheIfValid(event.request, networkResponse));
      })
      .catch(() => {
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      })
  );
});
