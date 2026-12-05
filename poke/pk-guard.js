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
  function read(){try{const h=JSON.parse(localStorage.getItem(K())||'null')||{e:{},a:{}};h.g=h.g||{};return h}catch(e){return {e:{},a:{},g:{}}}}
  function mergeH(h,x){if(!x)return h;for(const t of ['e','a','g'])for(const id in (x[t]||{})){h[t]=h[t]||{};const v=x[t][id];if(!h[t][id]||v[0]>h[t][id][0])h[t][id]=v}return h}
  // 지금 기록에서 높은 등급(에픽 이상)만 뽑아 「가장 높았던 것」과 합치기
  function snap(){if(typeof G==='undefined'||!G)return;const h=read();let ch=0;
    try{for(const id in (G.embPot||{})){const P=G.embPot[id];if(P&&P.g>=1&&(!h.e[id]||P.g>h.e[id][0]||(P.g===h.e[id][0]&&JSON.stringify(P.o)!==JSON.stringify(h.e[id][1])))){h.e[id]=[P.g,cp(P.o)];ch=1}}}catch(e){}
    try{const A=G.arts||{};for(const id in A){const a=A[id];if(a&&a.g>=1&&(!h.a[id]||a.g>h.a[id][0]||(a.g===h.a[id][0]&&JSON.stringify(a.o)!==JSON.stringify(h.a[id][1])))){h.a[id]=[a.g,cp(a.o),a.k];ch=1}}}catch(e){}
    try{h.g=h.g||{};for(const key in (G.gear||{})){const P=G.gear[key];if(P&&P.g>=1&&P.o&&(!h.g[key]||P.g>h.g[key][0]||(P.g===h.g[key][0]&&JSON.stringify(P.o)!==JSON.stringify(h.g[key][1])))){h.g[key]=[P.g,cp(P.o)];ch=1}}}catch(e){}   // 12/5 장비 잠재옵션도
    if(!ch)return;const s=JSON.stringify(h);try{localStorage.setItem(K(),s)}catch(e){}idb(K(),s)}
  const GRN=['레어','에픽','유니크','레전드리'];
  function restore(h){if(typeof G==='undefined'||!G||!h)return 0;const out=[];
    try{for(const id in (h.e||{})){const [g,o]=h.e[id];if(!(G.emb&&G.emb[id]))continue;G.embPot=G.embPot||{};const P=G.embPot[id];if(!P||P.g<g){G.embPot[id]={g,o:cp(o)};const e=(window.EMB||[]).find(x=>x.id===id);out.push((e?e.n:'엠블럼')+' '+GRN[g]);if(g>=3){G.annSeen=G.annSeen||{};G.annSeen['em:'+id]=1}}}}catch(e){}
    try{const A=G.arts||{};for(const id in (h.a||{})){const [g,o,k]=h.a[id];const a=A[id];if(!a||a.g>=g)continue;a.g=g;a.o=cp(o);if(k!=null)a.k=k;out.push('아티팩트 '+GRN[g]);if(g>=3){G.annSeen=G.annSeen||{};G.annSeen['ar:'+id]=1}}}catch(e){}
    try{const KO={weapon:'무기',shield:'방패',hat:'머리',hair:'머리',coat:'옷',top:'갑옷',shoes:'신발'};for(const key in (h.g||{})){const [g,o]=h.g[key];G.gear=G.gear||{};const P=G.gear[key];if(P&&P.g>=g)continue;if(!P&&!((G.me&&G.me.own)||[]).includes(key))continue;if((G.gsold||[]).includes(key))continue;G.gear[key]={g,o:cp(o)};const c=String(key).split(':')[0];out.push(((typeof ME_KO!=='undefined'&&ME_KO[c])||KO[c]||'장비')+' '+GRN[g]);if(g>=3){G.annSeen=G.annSeen||{};G.annSeen['eq:'+key]=1}}}catch(e){}
    return out}
  function logLoad(src){try{const L=JSON.parse(localStorage.getItem('pka-svlog')||'[]');const ep={};for(const id in (G.embPot||{}))ep[id]=G.embPot[id].g;
    const eg={};try{for(const c in ((G.me&&G.me.eq)||{})){const k=G.me.eq[c];eg[c]=k+'/'+(((G.gear||{})[k]||{}).g|0)}}catch(e){}L.push({at:Date.now(),src,n:nm(),t:G.t||0,lb:G.lbN||0,ep,eg});while(L.length>30)L.shift();localStorage.setItem('pka-svlog',JSON.stringify(L))}catch(e){}}
  let tmr=0;
  const _save=window.save;if(typeof _save==='function'){window.save=function(){const r=_save.apply(this,arguments);if(!tmr)tmr=setTimeout(()=>{tmr=0;snap()},1500);return r}}
  const _start=window.start;if(typeof _start==='function'){window.start=function(){const r=_start.apply(this,arguments);
    setTimeout(bestEq,3000);
    try{logLoad('start');let out=restore(read());
      idbGet(K()).then(s=>{try{if(!s)return;const x=JSON.parse(s),more=restore(x);mergeH(read(),x);if(more.length){out=out.concat(more);done()}}catch(e){}});
      function done(){if(!out.length)return;try{_save()}catch(e){}snap();setTimeout(()=>{try{toast('예전 기록으로 돌아가 있던 잠재옵션을 되살렸어요: '+[...new Set(out)].join(', '))}catch(e){}},1500)}
      done()}catch(e){}
    return r}}
  // 12/5 출결 앱 캐릭터를 다시 받아도 게임에서 끼던 장비(잠재옵션 높은 것)는 그대로 · 가진 옷은 합쳐요 (예전엔 통째로 바뀌어서 레전드리 장비가 빠졌어요)
  if(typeof meApply==='function'){const _ma=meApply;meApply=async function(){const old=(typeof G!=='undefined'&&G&&G.me)?cp(G.me):null;const r=await _ma.apply(this,arguments);
    try{if(r&&old&&G.me){const own=new Set([...(old.own||[]),...(G.me.own||[])]);G.me.own=[...own];const gr=k=>(((G.gear||{})[k]||{}).g|0);
      for(const c in (old.eq||{})){const a=old.eq[c],b=G.me.eq[c];if(a&&(!b||gr(a)>gr(b)))G.me.eq[c]=a}try{MEFK=''}catch(e){}try{_save()}catch(e){}try{meBuild()}catch(e){}}}catch(e){}return r}}
  // 한 번만: 부위마다 가진 장비 중 잠재옵션이 더 높은 게 있으면 그걸 끼워 줘요 (빠져 버린 레전드리 장비 되찾기)
  function bestEq(){try{if(typeof G==='undefined'||!G||!G.me||!G.me.eq||!G.gear)return;G.flags=G.flags||{};if(G.flags.eqBest1205)return;G.flags.eqBest1205=1;const out=[];const T=new Set([...(G.gtrash||[]).map(x=>x.k),...(G.gsold||[])]);
    for(const k of (G.me.own||[])){if(T.has(k))continue;const P=G.gear[k];if(!P||P.g<2)continue;const c=String(k).split(':')[0],cur=G.me.eq[c],cg=cur?(((G.gear[cur]||{}).g)|0):-1;if(P.g>cg){G.me.eq[c]=k;out.push(c)}}
    if(out.length){try{MEFK=''}catch(e){}try{_save()}catch(e){}try{meBuild()}catch(e){}snap();setTimeout(()=>{try{toast('잠재옵션이 더 높은 장비를 다시 끼웠어요: '+out.map(c=>(typeof ME_KO!=='undefined'&&ME_KO[c])||c).join(', '))}catch(e){}},2500)}else{try{_save()}catch(e){}}}catch(e){}}
  setTimeout(bestEq,8000);
  // 다른 아이들도: 채팅 서버에 남은 「○○ 님의 ○○ 엠블럼 잠재옵션이 레전드리!」 공지(그 아이 계정 번호로 남아요)를 찾아서,
  // 지금 그 엠블럼이 레전드리보다 낮으면 레전드리로 되살려요 (다른 기기에서 만든 것도). 하루 한 번 · 인터넷 될 때만.
  async function chatFix(){try{if(typeof G==='undefined'||!G||!G.pid||!navigator.onLine||typeof chQuery!=='function')return;
    const today=new Date().toISOString().slice(0,10);G.flags=G.flags||{};if(G.flags.potChat2===today)return;const gLow=()=>{try{return Object.keys((G.me&&G.me.eq)||{}).some(c=>G.me.eq[c]&&(((G.gear||{})[G.me.eq[c]]||{}).g|0)<3)}catch(e){return false}};if(!Object.keys(G.emb||{}).some(id=>!((G.embPot||{})[id]&&G.embPot[id].g>=3))&&!gLow()){G.flags.potChat2=today;return}if(typeof SCENE!=='undefined'&&SCENE!=='over')return 'later';
    const now=new Date(),bds=[];for(let k=0;k<2;k++){const d=new Date(now.getFullYear(),now.getMonth()-k,1);if(d<new Date(2026,10,1))break;bds.push('chat-'+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'))}
    const hits=new Set();let okAll=true;
    for(const bd of bds){let v=0;for(let pg=0;pg<4;pg++){await new Promise(r=>setTimeout(r,1500));const L=pg?await chQuery(bd,'LESS_THAN',v,'DESCENDING',150):await chQuery(bd,'GREATER_THAN_OR_EQUAL',0,'DESCENDING',150);if(!L){okAll=false;break}
      for(const o of L)if(o.pid===G.pid&&o.ty==='t'&&/잠재옵션이 레전드리/.test(o.x||''))hits.add(o.x);
      if(L.length<150)break;v=Math.min(...L.map(o=>o.v))}}
    if(!okAll&&!hits.size)return 'later';G.flags.potChat2=today;
    const out=[];
    // 12/5 장비도: 「○○님의 옷 잠재옵션이 레전드리!」 → 지금 그 부위에 낀 장비가 레전드리보다 낮으면 레전드리로 (그 아이 계정 번호로 남은 공지만)
    try{if(typeof ME_CATS!=='undefined'&&G.me&&G.me.eq)for(const x of hits)for(const c of ME_CATS){const ko=ME_KO[c];if(!x.includes('님의 '+ko+' 잠재옵션이 레전드리'))continue;const k=G.me.eq[c];if(!k)continue;const it=gItem(k);if((it.g|0)>=3)continue;G.gear[k]={g:3,o:gRoll(3,3,c)};G.annSeen=G.annSeen||{};G.annSeen['eq:'+k]=1;out.push(ko)}}catch(e){}
    for(const x of hits)for(const e of (window.EMB||[])){if(!x.includes(e.n+' 잠재옵션이 레전드리'))continue;if(!(G.emb&&G.emb[e.id]))continue;const P=(G.embPot||{})[e.id];
      if(!P||P.g<3){window.EMBPOT_SET&&EMBPOT_SET(e.id,3);G.annSeen=G.annSeen||{};G.annSeen['em:'+e.id]=1;out.push(e.n)}}
    if(out.length){snap();try{_save()}catch(e){}try{toast('예전에 레전드리였던 잠재옵션을 되살렸어요: '+[...new Set(out)].join(', '))}catch(e){}}else{try{_save()}catch(e){}}
  }catch(e){}}
  // 전투 중이거나 인터넷이 없으면 1분 뒤 다시 (예전엔 한 번만 해서 놓치는 일이 있었어요)
  async function chatLoop(){let r='later';try{r=await chatFix()}catch(e){}if(r==='later'||!(typeof G!=='undefined'&&G&&G.flags&&G.flags.potChat2))setTimeout(chatLoop,60000)}
  setTimeout(chatLoop,20000);
  window.PKGUARD={chatFix,snap,read,bestEq,restore,log:()=>{try{return JSON.parse(localStorage.getItem('pka-svlog')||'[]')}catch(e){return []}}};
})();
