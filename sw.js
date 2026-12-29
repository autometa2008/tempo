// Opens Tempo with no internet. This file only answers for /tempo/ and only
// touches storage named tempo-. It never picks a new version by itself:
// src/updates.ts downloads one, and tapping Update switches to it.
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

/**
 * Looking for a new version, or downloading one. The saved version must never
 * answer these. It did once: every download got the old page back and gave up,
 * so Update ready never showed.
 */
const isForUpdate = ({ url, mode, cache, destination }) =>
  url.endsWith('/files.json') ||
  // Opening Tempo is a navigation. Only a download asks for the page any other way.
  (mode !== 'navigate' && new URL(url).pathname === new URL(self.registration.scope).pathname) ||
  // Reloading can say no-cache too, but only Tempo's own downloads have no destination.
  // Tempo itself must always open from the phone, even with no signal.
  (destination === '' && (cache === 'no-cache' || cache === 'no-store'));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  if (isForUpdate(request)) return;
  event.respondWith(answer(request));
});
