/* Bofur's Phonics — offline cache. Code is network-first (so fixes always
   land on the family tablet); images, fonts, and audio are cache-first
   (instant and fully offline). Bump CACHE on every release. */
"use strict";
var CACHE = "bofur-v80";
var SHELL = [
  "./", "./index.html", "./styles.css?v=80", "./curriculum.js?v=80",
  "./bofur-art.js?v=80", "./bofur.js?v=80", "./app.js?v=80",
  "./manifest.webmanifest",
  "./assets/fonts/Baloo2-Bold.woff2",
  "./assets/bofur/pup-torso.png", "./assets/bofur/pup-head.png",
  "./assets/bofur/pup-tail.png", "./assets/bofur/pup-backNear.png",
  "./assets/bofur/pup-backFar.png", "./assets/bofur/pup-frontNear.png",
  "./assets/bofur/pup-frontFar.png", "./assets/bofur/pup-front.png",
  "./assets/bofur/pup-rear.png", "./assets/bofur/pup-frontTorso.png",
  "./assets/bofur/pup-frontHead.png", "./assets/bofur/pup-frontPaw.png",
  "./assets/bofur/paw-white.png", "./assets/bofur/paw-mint.png",
  "./assets/bofur/paw-frost.png", "./assets/bofur/paw-sun.png",
  "./assets/bofur/paw-speak.png", "./assets/bofur/ticket-bone.png",
  "./assets/bofur/dot-1.png", "./assets/bofur/dot-2.png",
  "./assets/bofur/dot-3.png", "./assets/bofur/dot-4.png"
];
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
