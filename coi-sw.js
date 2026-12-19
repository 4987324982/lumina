/* COI service worker v3 */
/* COI service worker: РґРѕР±Р°РІР»СЏРµС‚ COOP/COEP РЅР° GitHub Pages,
   С‡С‚РѕР±С‹ РІРєР»СЋС‡РёС‚СЊ SharedArrayBuffer Рё РјРЅРѕРіРѕРїРѕС‚РѕС‡РЅС‹Р№ WebAssembly (wllama). */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});
self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'lumina-claim') {
    event.waitUntil(self.clients.claim());
  }
});
self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET' && req.method !== 'HEAD') return;
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req).then(function (response) {
      if (response.status === 0) return response;
      var headers = new Headers(response.headers);
      headers.set('Cross-Origin-Opener-Policy', 'same-origin');
      headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
      headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: headers
      });
    }).catch(function (err) {
      return new Response('РЎРµС‚СЊ РЅРµРґРѕСЃС‚СѓРїРЅР°: ' + (err && err.message || err), { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    })
  );
});

