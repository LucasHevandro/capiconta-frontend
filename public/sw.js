// Service worker da Capiconta: mostra uma tela amigável sem internet e as notificações dos lembretes.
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

// Lembretes: a API manda { title, body, url, tag } e o aparelho mostra a notificação.
self.addEventListener('push', (event) => {
    let data = {};
    try {
        data = event.data ? event.data.json() : {};
    } catch {
        data = { body: event.data ? event.data.text() : '' };
    }
    event.waitUntil(
        self.registration.showNotification(data.title || 'Capiconta', {
            body: data.body || '',
            icon: '/icons/192',
            // Mesma tag: o lembrete novo substitui o anterior em vez de empilhar
            tag: data.tag || 'capiconta',
            data: { url: data.url || '/inicio' },
        }),
    );
});

// Tocar na notificação abre o app (ou traz a janela que já estava aberta) na tela do lembrete.
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const target = new URL((event.notification.data && event.notification.data.url) || '/inicio', self.location.origin);
    if (target.origin !== self.location.origin) return;

    event.waitUntil(
        (async () => {
            const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
            const open = windows.find((client) => new URL(client.url).origin === target.origin);
            if (open) {
                await open.focus();
                if ('navigate' in open) await open.navigate(target.href).catch(() => undefined);
                return;
            }
            await self.clients.openWindow(target.href);
        })(),
    );
});
