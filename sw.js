// Service worker di Jill: l'app funziona anche offline.
// Cambia VERSION a ogni rilascio (anche se cambi solo il CSS): ogni versione ha la sua cache,
// riempita tutta insieme all'installazione e mai toccata dopo. Così i file di versioni diverse non si mescolano.
var VERSION = "jill-v6";
var SHELL = ["./", "index.html", "css/style.css", "js/look.js", "js/meteo.js", "js/app.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];
var HOME = new URL("./", self.location).href;
var FILES = SHELL.map(function (p) { return new URL(p, self.location).href; });

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    // "reload" salta la cache HTTP del browser, che potrebbe avere ancora file vecchi.
    return c.addAll(FILES.map(function (u) { return new Request(u, { cache: "reload" }); }));
  }).then(function () { return caches.keys(); }).then(function (keys) {
    // Fino alla v5 l'app era un file unico: si può subentrare subito. Dalla v6 si aspetta (vedi "message").
    if (keys.some(function (k) { return /^jill-v[1-5]$/.test(k); })) return self.skipWaiting();
  }));
});

// Lo chiede la pagina quando ha finito di caricarsi: da lì in poi non le servono altri file, quindi il cambio
// è sicuro e la prossima apertura è tutta della versione nuova. Con altre finestre aperte si aspetta.
self.addEventListener("message", function (e) {
  if (e.data !== "SKIP_WAITING") return;
  e.waitUntil(self.clients.matchAll({ includeUncontrolled: true }).then(function (open) {
    if (open.length < 2) return self.skipWaiting();
  }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("jill-") === 0 && k !== VERSION; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// Solo dalla cache di questa versione; se il browser l'ha svuotata, dalla rete.
function fromCache(url, request) {
  return caches.open(VERSION).then(function (c) { return c.match(url); })
    .then(function (hit) { return hit || fetch(request); });
}

self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  // Il meteo va sempre in rete: se manca la rete, l'app usa l'ultimo meteo salvato.
  if (url.origin !== location.origin || e.request.method !== "GET") return;
  url.search = ""; url.hash = ""; // "./?oggi" è la stessa pagina di "./"
  var isHome = url.href === HOME || url.href === HOME + "index.html";

  if (e.request.mode === "navigate" && isHome) {
    e.respondWith(fromCache(HOME, e.request));
    return;
  }
  if (FILES.indexOf(url.href) > -1) e.respondWith(fromCache(url.href, e.request));
});
