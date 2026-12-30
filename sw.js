/* Offline support. Game files: network first, so a new deploy shows up at once; the cache is the fallback when offline. Fonts: cache first. */
const V="fz-v6",CORE=["q-music-en.js","q-music-ar.js","q-gib-more.js","q-xmas.js", "q-ramadan.js", "./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-32.png", "packs-en.js", "packs-ar.js", "q-en-1.js", "q-en-2.js", "q-en-3.js", "q-en-4.js", "q-en-5.js", "q-gen-en.js", "q-fun-en.js", "q-ar-1.js", "q-ar-2.js", "q-ar-3.js", "q-gen-ar.js", "q-fun-ar.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url),font=/(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)$/.test(u.host);
  if(u.origin!==location.origin&&!font||u.pathname.startsWith("/c/"))return;
  if(font){e.respondWith(caches.open(V).then(c=>c.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok||res.type==="opaque")c.put(r,res.clone());return res}))));return}
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(hit=>hit||caches.match("index.html"))))});
