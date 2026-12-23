/* Pro-Trainer: startet auch ohne Netz. Mit Netz wird immer zuerst die neueste Version geholt. */
var CACHE = "pro-trainer-2", FONTS = "pro-trainer-fonts", PAGE = "./";
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return c.addAll([PAGE, "manifest.webmanifest?v=2", "icon-180.png?v=2", "icon-192.png", "icon-512.png?v=2", "icon-512-maskable.png"].map(function(u){ return new Request(u, {cache:"no-cache"}); }));
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.map(function(k){ if(k.indexOf("pro-trainer-") === 0 && k !== CACHE && k !== FONTS) return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
// Netz zuerst. Bei Fehler oder nach 4 Sekunden Funkloch die gespeicherte Seite.
function page(e){
  var net = fetch(new Request(PAGE, {cache:"no-cache"})).then(function(r){
    if(!r.ok) throw new Error(r.status);
    var copy = r.clone();
    return caches.open(CACHE).then(function(c){ return c.put(PAGE, copy); }).then(function(){ return r; }, function(){ return r; });
  });
  e.waitUntil(net.catch(function(){}));
  var saved = function(){ return caches.match(PAGE); };
  var slow = new Promise(function(ok){ setTimeout(function(){ saved().then(function(r){ if(r) ok(r); }); }, 4000); });
  return Promise.race([net.catch(function(err){ return saved().then(function(r){ if(r) return r; throw err; }); }), slow]);
}
function cacheFirst(req, name){
  return caches.match(req).then(function(hit){
    return hit || fetch(req).then(function(r){
      if(r.ok){ var copy = r.clone(); caches.open(name).then(function(c){ c.put(req, copy); }); }
      return r;
    });
  });
}
self.addEventListener("fetch", function(e){
  var u = new URL(e.request.url); if(e.request.method !== "GET") return;
  if(e.request.mode === "navigate"){ e.respondWith(page(e)); return; }
  if(u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com"){ e.respondWith(cacheFirst(e.request, FONTS)); return; }
  if(u.origin === location.origin && /\.(png|webmanifest)$/.test(u.pathname)) e.respondWith(cacheFirst(e.request, CACHE));
});
