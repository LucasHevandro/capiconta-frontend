// Service worker da Capiconta: só cuida de mostrar uma tela amigável sem internet.
// Não guarda dados financeiros nem respostas da API em cache.
const CACHE = 'capiconta-offline-v1';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE)
            .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: 'reload' }))),
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys();
            await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
            if (self.registration.navigationPreload) {
                await self.registration.navigationPreload.enable();
            }
            await self.clients.claim();
        })(),
    );
});

self.addEventListener('fetch', (event) => {
    // Só navegações (abrir/recarregar páginas). Chamadas à API passam direto.
    if (event.request.mode !== 'navigate') return;

    event.respondWith(
        (async () => {
            try {
                const preloaded = await event.preloadResponse;
                if (preloaded) return preloaded;
                return await fetch(event.request);
            } catch {
                const cache = await caches.open(CACHE);
                return (await cache.match(OFFLINE_URL)) ?? Response.error();
            }
        })(),
    );
});