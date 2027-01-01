const CACHE = "docreader-v4";
const LIBS = [
  "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js",
  "https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js",
  "https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js",
  "https://unpkg.com/docx-preview@0.3.3/dist/docx-preview.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js",
  "https://unpkg.com/jszip@3.10.1/dist/jszip.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/docx-preview/0.3.3/docx-preview.min.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => Promise.allSettled([new Request("./", { cache: "reload" }), ...LIBS].map((u) => c.add(u))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("docreader-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// La app abre la copia instalada; la nueva se aplica con el botón "Actualizar".
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method === "POST" && new URL(req.url).pathname.endsWith("/compartir")) {
    e.respondWith((async () => {
      const file = (await req.formData()).get("file");
      if (file) {
        const cache = await caches.open("shared-file");
        await cache.put("file", new Response(file, { headers: { "x-name": encodeURIComponent(file.name) } }));
      }
      return Response.redirect("./?compartido=1", 303);
    })());
    return;
  }
  if (req.method !== "GET" || !req.url.startsWith("http")) return;
  if (new URL(req.url).searchParams.has("check")) return;
  const save = (res) => {
    if (res.ok || res.type === "opaque") {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return res;
  };
  e.respondWith(req.mode === "navigate"
    ? caches.match("./").then((page) => page || fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("./", copy));
        }
        return res;
      }))
    : caches.match(req).then((r) => r || fetch(req).then(save)));
});
