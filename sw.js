// Opens Tempo with no internet. This file only answers for /tempo/ and only
// touches storage named tempo-. It never picks a new version by itself:
// src/offline.ts downloads one, and tapping Update switches to it.
const CHOICE = 'tempo-app-choice';
const VERSION = 'tempo-app-version-';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function answer(request) {
  const choice = await caches.open(CHOICE);
  const build = await (await choice.match('build'))?.text();
  if (build) {
    const files = await caches.open(VERSION + build);
    const url = request.mode === 'navigate' ? './' : request.url;
    const saved = await files.match(url, { ignoreVary: true });
    if (saved) return saved;
  }
  return fetch(request);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  // The list of files must always come from the internet, to see a new version.
  if (request.url.endsWith('/files.json')) return;
  event.respondWith(answer(request));
});
