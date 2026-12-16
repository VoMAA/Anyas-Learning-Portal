/* Bofur's Phonics — offline cache. Code is network-first (so fixes always
   land on the family tablet); images, fonts, and audio are cache-first
   (instant and fully offline). Bump CACHE on every release. */
"use strict";
var CACHE = "bofur-v99";
var SHELL = [
  "./", "./index.html", "./app.css?v=99", "./curriculum.js?v=81",
  "./app.js?v=99", "./manifest.webmanifest",
  "./assets/fonts/Baloo2-Bold.woff2", "./assets/bofur/paw-sun.png"
]
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL);
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  var isCode = /\.(html|css|js|webmanifest)$/.test(url.pathname) ||
    url.pathname.endsWith("/");
  if (isCode) {
    e.respondWith(fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return res;
    }).catch(function () { return caches.match(e.request); }));
  } else {
    e.respondWith(caches.match(e.request).then(function (hit) {
      return hit || fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
      });
    }));
  }
});
