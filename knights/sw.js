// 포켓 나이츠: 앱으로 설치할 수 있게 해 주는 일꾼. 늘 새 것을 먼저 받고(네트워크 먼저), 인터넷이 안 되면 받아 둔 것으로 열어요.
const V='pkn-202612092200';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('pkn-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!/^https?:/.test(e.request.url))return;e.respondWith(fetch(e.request).then(r=>{if(r.ok&&r.type==='basic'){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c)).catch(()=>{})}return r}).catch(()=>caches.match(e.request,{ignoreSearch:/ver\.json/.test(e.request.url)}).then(m=>m||Response.error())))});
