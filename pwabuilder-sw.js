// Service Worker minimal compatible PWABuilder
const CACHE_NAME = 'flex-cache-v1';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  console.log('Service Worker installé');
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('Service Worker activé');
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Pour PWABuilder, laissez simplement passer toutes les requêtes
  event.respondWith(
    fetch(event.request)
      .catch(() => {
        // En cas d'erreur, retournez une réponse simple
        return new Response('Hors ligne', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: new Headers({
            'Content-Type': 'text/plain'
          })
        });
      })
  );
});