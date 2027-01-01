const CACHE_NAME = 'synvy-pwa-v33';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/style.css',
  '/fonts/satoshi/Satoshi-300.woff2',
  '/fonts/satoshi/Satoshi-400.woff2',
  '/fonts/satoshi/Satoshi-500.woff2',
  '/fonts/satoshi/Satoshi-700.woff2',
  '/styles/01-base-and-legacy.css',
  '/styles/02-navigation-and-modals.css',
  '/styles/03-home-and-hub.css',
  '/styles/04-hydration-tasks-reminders.css',
  '/styles/05-siri-and-notes.css',
  '/styles/06-notifications-settings-friends-tasksmodal.css',
  '/styles/07-design-kit-and-radial-dial.css',
  '/styles/08-auth-onboarding.css',
  '/js/main.js',
  '/js/core/state.js',
  '/js/core/feedback.js',
  '/js/core/sync.js',
  '/js/core/auth.js',
  '/js/core/navigation.js',
  '/js/features/hydration.js',
  '/js/features/tasks.js',
  '/js/features/reminders.js',
  '/js/features/notes.js',
  '/js/features/friends.js',
  '/js/features/siri.js',
  '/js/features/notifications-settings.js',
  '/images/hero/hero-dark-cosmos.jpg',
  '/images/hero/hero-dark-summit.jpg',
  '/images/hero/hero-dark-ribbon.jpg',
  '/images/hero/hero-light-ribbon.jpg',
  '/images/hero/hero-light-horizon.jpg',
  '/images/hero/hero-light-prism.jpg',
  '/images/auth/auth-orb.jpg',
  '/app.js',
  '/appearance.js',
  '/ribbon.svg',
  '/manifest.json',
  '/favicon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png'
];

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Install: Cache core static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate: Clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: Network-first for API and code assets, Cache-first for media
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  let url;
  try {
    url = new URL(event.request.url);
  } catch {
    return;
  }

  // Ignore browser extension requests (chrome-extension://) and cross-origin URLs
  if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.origin !== self.location.origin) {
    return;
  }

  // If API request, go network-first
  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/health')) {
    event.respondWith(
      fetch(event.request).catch(() => {
        return new Response(JSON.stringify({ offline: true, error: 'Offline network mode' }), {
          headers: { 'Content-Type': 'application/json' }
        });
      })
    );
    return;
  }

  // Network-first (no HTTP cache) for HTML, CSS and JS logic so UI updates apply immediately on mobile & desktop
  const networkFirstPaths = new Set(['/', '/index.html', '/welcome', '/login', '/signup', '/auth', '/setup', '/devices', '/notes', '/siri']);
  if (url.pathname.endsWith('.js') || url.pathname.endsWith('.css') || networkFirstPaths.has(url.pathname)) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
          }
          return networkResponse;
        })
        .catch(() =>
          caches.match(event.request, { ignoreSearch: true }).then(
            (cached) => cached || new Response('', { status: 503, statusText: 'Offline' })
          )
        )
    );
    return;
  }

  // Static assets: Cache-first (ignoring ?v= query strings) with safe network fallback
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
      if (cachedResponse) {
        fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok) {
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkResponse)).catch(() => {});
            }
          })
          .catch(() => {});
        return cachedResponse;
      }
      return fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
          }
          return networkResponse;
        })
        .catch(() => new Response('', { status: 503, statusText: 'Offline' }));
    })
  );
});
