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
    setTimeout(askEq,12000);
    setTimeout(payBack,4500);
    try{logLoad('start');let out=restore(read());
      idbGet(K()).then(s=>{try{if(!s)return;const x=JSON.parse(s),more=restore(x);mergeH(read(),x);if(more.length){out=out.concat(more);done()}}catch(e){}});
      function done(){if(!out.length)return;try{_save()}catch(e){}snap();setTimeout(()=>{try{toast('예전 기록으로 돌아가 있던 잠재옵션을 되살렸어요: '+[...new Set(out)].join(', '))}catch(e){}},1500)}
      done()}catch(e){}
    return r}}
  // 12/5 밤: 「더 높은 장비로 바꿔 끼우기」는 아이가 고른 장비를 바꿔 버려서 뺐어요 → 바뀐 것은 원래 끼던 장비로 되돌려요
  // (게임을 켤 때 남긴 기록(pka-svlog)의 eg = 그때 끼던 장비. 바꿔 끼우기 전에 남은 첫 기록을 써요)
  function bestEq(){try{if(typeof G==='undefined'||!G||!G.me||!G.me.eq)return;G.flags=G.flags||{};if(!G.flags.eqBest1205||G.flags.eqUndo1205)return;
    const L=(()=>{try{return JSON.parse(localStorage.getItem('pka-svlog')||'[]')}catch(e){return []}})().filter(x=>x.eg&&x.n===nm());const first=L[0];G.flags.eqUndo1205=1;if(!first){try{_save()}catch(e){}return}
    const own=new Set(G.me.own||[]),out=[];for(const c in first.eg){const k=String(first.eg[c]).split('/')[0];if(!k||G.me.eq[c]===k||!own.has(k))continue;const cur=G.me.eq[c];const gc=(((G.gear||{})[cur]||{}).g|0),gk=(((G.gear||{})[k]||{}).g|0);if(gc<=gk)continue;G.me.eq[c]=k;out.push(c)}
    if(out.length){try{MEFK=''}catch(e){}try{meBuild()}catch(e){}setTimeout(()=>{try{toast('원래 끼던 장비로 되돌렸어요: '+out.map(c=>(typeof ME_KO!=='undefined'&&ME_KO[c])||c).join(', '))}catch(e){}},2500)}try{_save()}catch(e){}}catch(e){}}
  // 12/5 배상: 잠깐 들어갔던 「채팅 공지 보고 장비 옵션 새로 주기」로 옵션이 바뀐 장비 하나당 카오스 큐브 100개 (한 번만)
  //  찾는 법: 게임을 켤 때 남긴 기록(pka-svlog)에서 그 장비가 레전드리보다 낮았는데, 지금은 레전드리이고 공지 표시(annSeen)가 붙은 장비
  function payBack(){try{if(typeof G==='undefined'||!G||!G.gear)return;G.flags=G.flags||{};if(G.flags.cubeComp1205)return;
    const L=(()=>{try{return JSON.parse(localStorage.getItem('pka-svlog')||'[]')}catch(e){return []}})().filter(x=>x.eg&&x.n===nm());
    if(!G.flags.potChat2||!L.length){G.flags.cubeComp1205=1;try{_save()}catch(e){}return}
    const low=new Set();for(const x of L)for(const c in x.eg){const [k,g]=String(x.eg[c]).split('/');if(k&&(+g)<3)low.add(k)}
    let n=0;for(const k of low){const P=G.gear[k];if(P&&P.g>=3&&G.annSeen&&G.annSeen['eq:'+k])n++}
    G.flags.cubeComp1205=1;if(n){const q=n*100;G.bag=G.bag||{};G.bag.cube3=(G.bag.cube3||0)+q;G.flags.cubeCompN=q;setTimeout(()=>{try{toast('장비 옵션이 잘못 바뀐 것에 대한 배상: 카오스 큐브 '+q+'개를 가방에 넣었어요 (장비 '+n+'개 × 100)')}catch(e){}},4000)}
    try{_save()}catch(e){}}catch(e){}}
  setTimeout(payBack,9000);
  // 12/5 밤: 선물 링크 때문에 빠져 버린 레전드리 장비 → 아이에게 한 번만 물어보고 다시 끼워요 (멋대로 바꾸지 않아요)
  //  후보: 예전에 「끼고 있을 때 레전드리 공지」가 났던 장비(annSeen)인데 지금은 가방에 있고, 그 부위에 낀 장비는 레전드리보다 낮을 때
  function askEq(){try{if(typeof G==='undefined'||!G||!G.me||!G.me.eq||!G.gear||typeof itAsk!=='function')return;G.flags=G.flags||{};if(G.flags.eqAsk1205)return;
    if((typeof SCENE!=='undefined'&&SCENE!=='over')||(typeof DLG!=='undefined'&&DLG.on)||document.querySelector('#gAsk,.panel.on,#svLock')){setTimeout(askEq,7000);return}
    const T=new Set([...(G.gtrash||[]).map(x=>x.k),...(G.gsold||[])]),best={};
    for(const k of (G.me.own||[])){if(T.has(k))continue;const P=G.gear[k];if(!P||P.g<3||!(G.annSeen&&G.annSeen['eq:'+k]))continue;const c=String(k).split(':')[0],cur=G.me.eq[c];if(cur===k)continue;if(cur&&(((G.gear[cur]||{}).g)|0)>=3)continue;if(!best[c])best[c]=k}
    const cs=Object.keys(best);G.flags.eqAsk1205=1;try{_save()}catch(e){}if(!cs.length)return;const ko=c=>(typeof ME_KO!=='undefined'&&ME_KO[c])||c;
    itAsk('예전에 끼던 <b>레전드리 장비</b>가 가방에 있어요<br>'+cs.map(ko).join(' · '),'선물 링크를 열 때 장비가 바뀌던 문제를 고쳤어요. 다시 끼울까요?',async()=>{for(const c of cs)G.me.eq[c]=best[c];try{MEFK=''}catch(e){}try{_save()}catch(e){}try{await meBuild()}catch(e){}try{toast('레전드리 장비를 다시 꼈어요: '+cs.map(ko).join(', '))}catch(e){}})}catch(e){}}
  setTimeout(askEq,15000);
  setTimeout(bestEq,8000);
  // 다른 아이들도: 채팅 서버에 남은 「○○ 님의 ○○ 엠블럼 잠재옵션이 레전드리!」 공지(그 아이 계정 번호로 남아요)를 찾아서,
  // 지금 그 엠블럼이 레전드리보다 낮으면 레전드리로 되살려요 (다른 기기에서 만든 것도). 하루 한 번 · 인터넷 될 때만.
  async function chatFix(){try{if(typeof G==='undefined'||!G||!G.pid||!navigator.onLine||typeof chQuery!=='function')return;
    const today=new Date().toISOString().slice(0,10);G.flags=G.flags||{};if(G.flags.potChat2===today)return;const gLow=()=>{try{return Object.keys((G.me&&G.me.eq)||{}).some(c=>G.me.eq[c]&&(((G.gear||{})[G.me.eq[c]]||{}).g|0)<3)}catch(e){return false}};if(!Object.keys(G.emb||{}).some(id=>!((G.embPot||{})[id]&&G.embPot[id].g>=3))){G.flags.potChat2=today;return}if(typeof SCENE!=='undefined'&&SCENE!=='over')return 'later';
    const now=new Date(),bds=[];for(let k=0;k<2;k++){const d=new Date(now.getFullYear(),now.getMonth()-k,1);if(d<new Date(2026,10,1))break;bds.push('chat-'+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'))}
    const hits=new Set();let okAll=true;
    for(const bd of bds){let v=0;for(let pg=0;pg<4;pg++){await new Promise(r=>setTimeout(r,1500));const L=pg?await chQuery(bd,'LESS_THAN',v,'DESCENDING',150):await chQuery(bd,'GREATER_THAN_OR_EQUAL',0,'DESCENDING',150);if(!L){okAll=false;break}
      for(const o of L)if(o.pid===G.pid&&o.ty==='t'&&/잠재옵션이 레전드리/.test(o.x||''))hits.add(o.x);
      if(L.length<150)break;v=Math.min(...L.map(o=>o.v))}}
    if(!okAll&&!hits.size)return 'later';G.flags.potChat2=today;
    const out=[];
    for(const x of hits)for(const e of (window.EMB||[])){if(!x.includes(e.n+' 잠재옵션이 레전드리'))continue;if(!(G.emb&&G.emb[e.id]))continue;const P=(G.embPot||{})[e.id];
      if(!P||P.g<3){window.EMBPOT_SET&&EMBPOT_SET(e.id,3);G.annSeen=G.annSeen||{};G.annSeen['em:'+e.id]=1;out.push(e.n)}}
    if(out.length){snap();try{_save()}catch(e){}try{toast('예전에 레전드리였던 잠재옵션을 되살렸어요: '+[...new Set(out)].join(', '))}catch(e){}}else{try{_save()}catch(e){}}
  }catch(e){}}
  // 전투 중이거나 인터넷이 없으면 1분 뒤 다시 (예전엔 한 번만 해서 놓치는 일이 있었어요)
  async function chatLoop(){let r='later';try{r=await chatFix()}catch(e){}if(r==='later'||!(typeof G!=='undefined'&&G&&G.flags&&G.flags.potChat2))setTimeout(chatLoop,60000)}
  setTimeout(chatLoop,20000);
  // ===== 12/5 밤: 기록 백업 여러 벌 (예전엔 한 벌만 덮어써서, 잘못 바뀌면 되살릴 수 없었어요) =====
  //  10분마다 한 벌씩 돌려 쓰는 6칸(최근 1시간) + 날마다 한 벌씩 7칸(최근 7일) · 폰 안 따로 보관함(IndexedDB pka-bak) · 기록과 별개
  function bdb(){return new Promise(res=>{try{const r=indexedDB.open('pka-bak',1);r.onupgradeneeded=()=>{try{r.result.createObjectStore('s')}catch(e){}};r.onerror=()=>res(null);r.onsuccess=()=>res(r.result)}catch(e){res(null)}})}
  const sum=()=>{try{return{lv:Math.max(0,...(G.party||[]).map(m=>m.lv||0)),n:(G.party||[]).length+(G.box||[]).length,money:G.money||0,df:(G.opt&&G.opt.diff)||0,bd:G.badges||0,lb:G.lbN||0,gear:Object.keys(G.gear||{}).filter(k=>G.gear[k]&&G.gear[k].g>=3).length}}catch(e){return{}}};
  let bakT=0;
  async function bakPut(force){try{if(typeof G==='undefined'||!G||!G.party||!G.party.length)return;const now=Date.now();if(!force&&now-bakT<60000)return;bakT=now;let str;try{str=JSON.stringify(G)}catch(e){return}
    const db=await bdb();if(!db)return;const tx=db.transaction('s','readwrite'),st=tx.objectStore('s'),v={t:now,n:nm(),sum:sum(),s:str};
    st.put(v,nm()+'|m'+(Math.floor(now/600000)%6));st.put(v,nm()+'|d'+(Math.floor((now+9*3600000)/86400000)%7));tx.oncomplete=()=>db.close();tx.onerror=()=>{try{db.close()}catch(e){}}}catch(e){}}
  async function bakList(){try{const db=await bdb();if(!db)return[];return await new Promise(res=>{const out=[],st=db.transaction('s','readonly').objectStore('s'),rq=st.openCursor();rq.onsuccess=()=>{const c=rq.result;if(!c){db.close();res(out.filter(x=>x.n===nm()).sort((a,b)=>b.t-a.t));return}const v=c.value||{};out.push({k:c.key,t:v.t,n:v.n,sum:v.sum||{},len:(v.s||'').length});c.continue()};rq.onerror=()=>{db.close();res([])}})}catch(e){return[]}}
  async function bakGet(k){try{const db=await bdb();if(!db)return null;return await new Promise(res=>{const rq=db.transaction('s','readonly').objectStore('s').get(k);rq.onsuccess=()=>{db.close();try{res(rq.result?JSON.parse(rq.result.s):null)}catch(e){res(null)}};rq.onerror=()=>{db.close();res(null)}})}catch(e){return null}}
  // 되돌리기: 지금 기록도 먼저 백업해 두고(|pre) 그때 기록으로 바꿔요
  async function bakRestore(k){const g=await bakGet(k);if(!g||!g.party)return false;try{const db=await bdb();if(db){const tx=db.transaction('s','readwrite');tx.objectStore('s').put({t:Date.now(),n:nm(),sum:sum(),s:JSON.stringify(G)},nm()+'|pre');await new Promise(r=>{tx.oncomplete=r;tx.onerror=r});db.close()}}catch(e){}
    try{localStorage.setItem('pka-save:'+(G.name||'처음 기록'),JSON.stringify(g))}catch(e){}try{if(typeof svIdb==='function')svIdb('pka-save:'+(G.name||'처음 기록'),JSON.stringify(g))}catch(e){}return true}
  setInterval(()=>{try{if(typeof SCENE==='undefined'||SCENE==='over')bakPut()}catch(e){}},600000);setTimeout(()=>bakPut(),45000);
  document.addEventListener('visibilitychange',()=>{try{if(document.hidden)bakPut()}catch(e){}});
  window.PKBAK={put:bakPut,list:bakList,get:bakGet,restore:bakRestore};
  window.PKGUARD={chatFix,snap,read,bestEq,restore,payBack,askEq,log:()=>{try{return JSON.parse(localStorage.getItem('pka-svlog')||'[]')}catch(e){return []}}};
})();
