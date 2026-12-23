const CACHE = 'rendiciones-8';
const ARCHIVOS = ['./', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png'];

self.addEventListener('install', evento => {
  evento.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', evento => {
  evento.waitUntil(caches.keys()
    .then(nombres => Promise.all(nombres.filter(n => n.startsWith('rendiciones-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

async function pagina(solicitud) {
  const cache = await caches.open(CACHE);
  const red = fetch(solicitud).then(async respuesta => {
    if (!respuesta.ok) throw new Error('Respuesta ' + respuesta.status);
    await cache.put('./', respuesta.clone());
    return respuesta;
  });
  const espera = new Promise((resolver, rechazar) => setTimeout(() => rechazar(new Error('Sin respuesta')), 4000));
  try {
    return await Promise.race([red, espera]);
  } catch (error) {
    red.catch(() => {});
    return await cache.match('./') || red;
  }
}

self.addEventListener('fetch', evento => {
  const solicitud = evento.request;
  if (solicitud.method !== 'GET' || new URL(solicitud.url).origin !== self.location.origin) return;
  if (solicitud.mode === 'navigate') evento.respondWith(pagina(solicitud));
  else evento.respondWith(caches.match(solicitud).then(r => r || fetch(solicitud)));
});
