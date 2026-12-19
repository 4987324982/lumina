/* COI service worker v4:
   1) добавляет COOP/COEP на GitHub Pages для SharedArrayBuffer / wllama;
   2) страхует старые закэшированные версии страницы: если они запросят
      локальные /lumina/llm/qwen2.5-*.gguf (которых нет на GitHub Pages),
      воркер отдаст тот же файл с Hugging Face (с поддержкой Range). */
var HF_MODELS = {
  'qwen2.5-0.5b-instruct-q2_k.gguf': 'https://huggingface.co/bartowski/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/Qwen2.5-0.5B-Instruct-Q2_K.gguf',
  'qwen2.5-1.5b-instruct-q4_k_m.gguf': 'https://huggingface.co/bartowski/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/Qwen2.5-1.5B-Instruct-Q4_K_M.gguf',
  'qwen2.5-1.5b-instruct-q2_k.gguf': 'https://huggingface.co/bartowski/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/Qwen2.5-1.5B-Instruct-Q2_K.gguf',
  'qwen2.5-3b-instruct-q5_k_m.gguf': 'https://huggingface.co/bartowski/Qwen2.5-3B-Instruct-GGUF/resolve/main/Qwen2.5-3B-Instruct-Q5_K_M.gguf',
  'qwen2.5-3b-instruct-q2_k.gguf': 'https://huggingface.co/bartowski/Qwen2.5-3B-Instruct-GGUF/resolve/main/Qwen2.5-3B-Instruct-Q2_K.gguf',
  'qwen2.5-7b-instruct-q6_k.gguf': 'https://huggingface.co/bartowski/Qwen2.5-7B-Instruct-GGUF/resolve/main/Qwen2.5-7B-Instruct-Q6_K.gguf',
  'qwen2.5-coder-7b-instruct-q6_k.gguf': 'https://huggingface.co/bartowski/Qwen2.5-Coder-7B-Instruct-GGUF/resolve/main/Qwen2.5-Coder-7B-Instruct-Q6_K.gguf',
  'qwen2.5-14b-instruct-q6_k.gguf': 'https://huggingface.co/bartowski/Qwen2.5-14B-Instruct-GGUF/resolve/main/Qwen2.5-14B-Instruct-Q6_K.gguf'
};

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) { event.waitUntil(self.clients.claim()); });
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

  // Старые страницы / локальный провайдер: /lumina/llm/*.gguf -> Hugging Face
  if (url.pathname.indexOf('/lumina/llm/') === 0 && /\.gguf$/.test(url.pathname)) {
    var fname = url.pathname.split('/').pop();
    var remote = HF_MODELS[fname];
    if (remote) {
      var fwd = {};
      var rng = req.headers.get('Range');
      if (rng) fwd['Range'] = rng;
      event.respondWith(
        fetch(remote, { method: req.method, headers: fwd }).then(function (resp) {
          var h = new Headers(resp.headers);
          h.set('Cross-Origin-Resource-Policy', 'cross-origin');
          h.set('Access-Control-Allow-Origin', '*');
          h.set('Cache-Control', 'no-store');
          return new Response(req.method === 'HEAD' ? null : resp.body, {
            status: resp.status,
            statusText: resp.statusText,
            headers: h
          });
        }).catch(function (err) {
          return new Response('Не удалось получить модель с Hugging Face: ' + (err && err.message || err), { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        })
      );
      return;
    }
  }

  event.respondWith(
    fetch(req).then(function (response) {
      if (response.status === 0) return response;
      var headers = new Headers(response.headers);
      headers.set('Cross-Origin-Opener-Policy', 'same-origin');
      headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
      headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
      return new Response(req.method === 'HEAD' ? null : response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: headers
      });
    }).catch(function (err) {
      return new Response('Сеть недоступна: ' + (err && err.message || err), { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    })
  );
});
