// a2hs-prompt.js - Service Worker pour l'installation A2HS
self.addEventListener('install', event => {
  console.log('✅ Service Worker A2HS installé');
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  console.log('✅ Service Worker A2HS activé');
  event.waitUntil(clients.claim());
});