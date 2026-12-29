/* Eidemor Mysteries — scoped offline cache.
 * The script is served from the repository root, so on GitHub Pages its scope is
 * /eidemor-mysteries/ rather than the whole github.io origin.
 */
'use strict';

const CACHE_PREFIX = 'eidemor-mysteries-';
const CACHE_VERSION = 'v1';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;
const MAX_RUNTIME_ENTRIES = 250;

const CORE_FILES = [
  './',
  './index.html',
  './part2.html',
  './manifest.json',
  './game/quest.css',
  './game/part2.css',
  './game/app.js',
  './game/story-data.js',
  './game/quest-meta.js',
  './game/engine.js',
  './game/audio.js',
  './icons/apple-touch-icon.png',
  './icons/pwa-192x192.png',
  './icons/pwa-512x512.png',
  './icons/pwa-maskable-512x512.png'
];

const scopeUrl = new URL(self.registration.scope);

function isInGameScope(url) {
  return url.origin === scopeUrl.origin && url.pathname.startsWith(scopeUrl.pathname);
}

async function trimRuntimeCache(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_RUNTIME_ENTRIES) return;
  const excess = keys.length - MAX_RUNTIME_ENTRIES;
  await Promise.all(keys.slice(0, excess).map((request) => cache.delete(request)));
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(CORE_FILES.map(async (path) => {
      const url = new URL(path, scopeUrl);
      const response = await fetch(url, { cache: 'reload' });
      if (response.ok && response.type === 'basic') {
        await cache.put(url.href, response);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;

  const url = new URL(request.url);
  if (!isInGameScope(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok && response.type === 'basic') {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        const cache = await caches.open(CACHE_NAME);
        const fallbackPage = url.pathname.endsWith('/part2.html')
          ? './part2.html'
          : './index.html';
        return (await cache.match(request))
          || (await cache.match(new URL(fallbackPage, scopeUrl).href))
          || (await cache.match(scopeUrl.href))
          || Response.error();
      }
    })());
    return;
  }

  const cachePromise = caches.open(CACHE_NAME);
  const cachedPromise = cachePromise.then((cache) => cache.match(request));
  const networkPromise = fetch(request).then(async (response) => {
    if (response.ok && response.type === 'basic') {
      const cache = await cachePromise;
      await cache.put(request, response.clone());
      await trimRuntimeCache(cache);
    }
    return response;
  }).catch(() => null);

  // Register both promises while the fetch event is still being dispatched.
  event.waitUntil(networkPromise.then(() => undefined));
  event.respondWith(cachedPromise.then((cached) => {
    if (cached) return cached;
    return networkPromise.then((response) => response || Response.error());
  }));
});
