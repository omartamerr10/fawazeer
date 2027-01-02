/* Offline support. Game files: network first, so a new deploy shows up at once; the cache is the fallback when offline. Fonts: cache first. */
const V="fz-v15",CORE=["q-near-en.js","q-near-ar.js","q-music-en.js","q-music-ar.js","q-gib-more.js","q-xmas.js", "q-ramadan.js", "./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-32.png", "packs-en.js", "packs-ar.js", "q-en-1.js", "q-en-2.js", "q-en-3.js", "q-en-4.js", "q-en-5.js", "q-gen-en.js", "q-fun-en.js", "q-ar-1.js", "q-ar-2.js", "q-ar-3.js", "q-gen-ar.js", "q-fun-ar.js", "fonts/lalezar-arabic-400.woff2", "fonts/lalezar-latin-400.woff2", "fonts/lilita-one-latin-400.woff2", "fonts/readex-pro-arabic-400.woff2", "fonts/readex-pro-arabic-700.woff2", "fonts/readex-pro-latin-400.woff2", "fonts/readex-pro-latin-700.woff2", "fonts/flags.woff2"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=="fz-bell").map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url),font=u.pathname.startsWith("/fonts/");
  if(u.origin!==location.origin||/^\/(c|api)\//.test(u.pathname))return;
  if(font){e.respondWith(caches.open(V).then(c=>c.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));return}
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(u.pathname,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(hit=>hit||caches.match("index.html"))))});
/* The daily notification. The push itself is empty; the words are chosen here from the note the game left. */
const note=async()=>{try{return await (await (await caches.open("fz-bell")).match("/note")).json()}catch(e){return {}}};
self.addEventListener("push",e=>e.waitUntil((async()=>{const n=await note(),ar=n.lang!=="en",d=new Date(),day=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0"),y=new Date(d);y.setDate(y.getDate()-1);
  const s=n.last===day(y)&&n.streak>1?n.streak:0,done=n.last===day(d);
  const title=done?(ar?"شوف ترتيبك النهارده":"See where you finished today"):s?(ar?`🔥 سلسلتك ${s} ${s<=10?"أيام":"يوم"}. متضيعهاش`:`🔥 ${s}-day streak. Keep it going`):ar?"فزورة النهارده مستنياك":"Today's puzzles are up";
  const body=done?(ar?"وشوف مين سبقك.":"And who got ahead of you."):ar?"5 ألغاز. دقيقتين وخلاص.":"5 puzzles. Two minutes.";
  await self.registration.showNotification(title,{body,lang:ar?"ar":"en",dir:ar?"rtl":"ltr",icon:"/icon-192.png",tag:"daily",data:"/?lang="+(ar?"ar":"en")+"&f=n"})})()));
self.addEventListener("notificationclick",e=>{e.notification.close();const u=new URL(e.notification.data||"/",location.origin).href;e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(L=>L.length?L[0].focus():self.clients.openWindow(u)))});
/* The browser sometimes swaps the address. Tell the server the new one. */
self.addEventListener("pushsubscriptionchange",e=>e.waitUntil((async()=>{const n=await note();if(!n.hour)return;const {key}=await (await fetch("/api/bell")).json(),sub=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(key.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))});
  await fetch("/api/bell",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({ep:sub.endpoint,hour:n.hour,lang:n.lang,tz:Intl.DateTimeFormat().resolvedOptions().timeZone,played:n.last||""})})})().catch(()=>{})));
