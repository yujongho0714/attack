/* 12/4 잠재옵션 지키기 — 엠블럼 · 아티팩트 잠재옵션 등급은 큐브로는 절대 안 내려가요.
   그런데 기록이 예전 것으로 돌아가면(다른 기기 · 다른 창 · 기록 옮기기) 레전드리가 레어로 돌아가는 일이 있었어요.
   그래서 등급이 올라갈 때마다 기록과 따로(이 폰 저장소 두 군데) 「가장 높았던 등급 · 옵션」을 남겨 두고,
   기록을 불러올 때 더 낮으면 그때 것으로 되살려요. 불러온 기록 정보도 최근 30번 남겨요 (원인 찾기용). */
(function(){
  const nm=()=>String((typeof G!=='undefined'&&G&&G.name)||'처음 기록').split('#')[0];
  const K=()=>'pka-hw:'+nm();
  function idb(k,v){try{const r=indexedDB.open('pka-hw',1);r.onupgradeneeded=()=>{try{r.result.createObjectStore('s')}catch(e){}};r.onsuccess=()=>{try{const db=r.result,tx=db.transaction('s','readwrite');tx.objectStore('s').put(v,k);tx.oncomplete=()=>db.close()}catch(e){}}}catch(e){}}
  function idbGet(k){return new Promise(res=>{try{const r=indexedDB.open('pka-hw',1);r.onupgradeneeded=()=>{try{r.result.createObjectStore('s')}catch(e){}};r.onerror=()=>res(null);r.onsuccess=()=>{try{const db=r.result,q=db.transaction('s','readonly').objectStore('s').get(k);q.onsuccess=()=>{db.close();res(q.result||null)};q.onerror=()=>{db.close();res(null)}}catch(e){res(null)}}}catch(e){res(null)}})}
  const cp=o=>JSON.parse(JSON.stringify(o));
  function read(){try{return JSON.parse(localStorage.getItem(K())||'null')||{e:{},a:{}}}catch(e){return {e:{},a:{}}}}
  function mergeH(h,x){if(!x)return h;for(const t of ['e','a'])for(const id in (x[t]||{})){const v=x[t][id];if(!h[t][id]||v[0]>h[t][id][0])h[t][id]=v}return h}
  // 지금 기록에서 높은 등급(에픽 이상)만 뽑아 「가장 높았던 것」과 합치기
  function snap(){if(typeof G==='undefined'||!G)return;const h=read();let ch=0;
    try{for(const id in (G.embPot||{})){const P=G.embPot[id];if(P&&P.g>=1&&(!h.e[id]||P.g>h.e[id][0]||(P.g===h.e[id][0]&&JSON.stringify(P.o)!==JSON.stringify(h.e[id][1])))){h.e[id]=[P.g,cp(P.o)];ch=1}}}catch(e){}
    try{const A=G.arts||{};for(const id in A){const a=A[id];if(a&&a.g>=1&&(!h.a[id]||a.g>h.a[id][0]||(a.g===h.a[id][0]&&JSON.stringify(a.o)!==JSON.stringify(h.a[id][1])))){h.a[id]=[a.g,cp(a.o),a.k];ch=1}}}catch(e){}
    if(!ch)return;const s=JSON.stringify(h);try{localStorage.setItem(K(),s)}catch(e){}idb(K(),s)}
  const GRN=['레어','에픽','유니크','레전드리'];
  function restore(h){if(typeof G==='undefined'||!G||!h)return 0;const out=[];
    try{for(const id in (h.e||{})){const [g,o]=h.e[id];if(!(G.emb&&G.emb[id]))continue;G.embPot=G.embPot||{};const P=G.embPot[id];if(!P||P.g<g){G.embPot[id]={g,o:cp(o)};const e=(window.EMB||[]).find(x=>x.id===id);out.push((e?e.n:'엠블럼')+' '+GRN[g]);if(g>=3){G.annSeen=G.annSeen||{};G.annSeen['em:'+id]=1}}}}catch(e){}
    try{const A=G.arts||{};for(const id in (h.a||{})){const [g,o,k]=h.a[id];const a=A[id];if(!a||a.g>=g)continue;a.g=g;a.o=cp(o);if(k!=null)a.k=k;out.push('아티팩트 '+GRN[g]);if(g>=3){G.annSeen=G.annSeen||{};G.annSeen['ar:'+id]=1}}}catch(e){}
    return out}
  function logLoad(src){try{const L=JSON.parse(localStorage.getItem('pka-svlog')||'[]');const ep={};for(const id in (G.embPot||{}))ep[id]=G.embPot[id].g;
    L.push({at:Date.now(),src,n:nm(),t:G.t||0,lb:G.lbN||0,ep});while(L.length>30)L.shift();localStorage.setItem('pka-svlog',JSON.stringify(L))}catch(e){}}
  let tmr=0;
  const _save=window.save;if(typeof _save==='function'){window.save=function(){const r=_save.apply(this,arguments);if(!tmr)tmr=setTimeout(()=>{tmr=0;snap()},1500);return r}}
  const _start=window.start;if(typeof _start==='function'){window.start=function(){const r=_start.apply(this,arguments);
    try{logLoad('start');let out=restore(read());
      idbGet(K()).then(s=>{try{if(!s)return;const x=JSON.parse(s),more=restore(x);mergeH(read(),x);if(more.length){out=out.concat(more);done()}}catch(e){}});
      function done(){if(!out.length)return;try{_save()}catch(e){}snap();setTimeout(()=>{try{toast('예전 기록으로 돌아가 있던 잠재옵션을 되살렸어요: '+[...new Set(out)].join(', '))}catch(e){}},1500)}
      done()}catch(e){}
    return r}}
  window.PKGUARD={snap,read,log:()=>{try{return JSON.parse(localStorage.getItem('pka-svlog')||'[]')}catch(e){return []}}};
})();
