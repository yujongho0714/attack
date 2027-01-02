/* 정도 카드 서버 연결
   - 진짜 주소(깃허브 페이지): Firebase taekwondo-wordgame 실시간 DB(REST)와 출결 Firestore(이름 찾기)를 씀
   - 미리보기(claude.ai)처럼 바깥 서버가 막힌 곳: 이 기기 안에 예시 자료로 똑같이 돌아감 */
(function(){
const RTDB='https://taekwondo-wordgame-default-rtdb.asia-southeast1.firebasedatabase.app/cardz';
const FS=no=>`https://firestore.googleapis.com/v1/projects/jungdo-attend-c2f06/databases/(default)/documents/pokeRank/arc-${no}`;
const SIM=window.JD_SIM=/[?&]sim=/.test(location.search)||!/(^|\.)yujongho0714\.github\.io$/.test(location.hostname)&&!/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const LKEY=SIM?'jd_sim_net_v1':'jd_rip_net_v1',UKEY=SIM?'jd_sim_me_v1':'jd_rip_me_v1';
/* 오늘 날짜: 폰 날짜나 시간대를 바꿔도 하루 보상을 또 받지 못하게 서버 시계와 한국 시간으로 (12/24 GPT 검수) */
let clkOff=0;const readClock=async()=>{try{const a=Date.now(),r=await fetch(location.pathname+'?clk='+a,{method:'HEAD',cache:'no-store'}),h=Date.parse(r.headers.get('date')||''),b=Date.now();if(h>16e11){const o=h-(a+b)/2;clkOff=Math.abs(o)>6e5?o:0}}catch(e){}};if(!SIM){readClock();document.addEventListener('visibilitychange',()=>{if(!document.hidden)readClock()});setInterval(readClock,6e5)}
const today=()=>{const d=new Date(Date.now()+clkOff+324e5);return d.getUTCFullYear()*10000+(d.getUTCMonth()+1)*100+d.getUTCDate()};window.JDDAY=today;
const enc=s=>String(s).replace(/[.#$\[\]\/]/g,'_');
let online=false,ready=null;
/* 키오스크(여러 아이가 같이 쓰는 기기): 앞사람 기록이 안 보이게 지움 */
try{if(/[?&]kiosk=1/.test(location.search)){document.documentElement.classList.add('kiosk');sessionStorage.setItem('jd_kiosk','1');localStorage.removeItem('jd_rip_v1');localStorage.removeItem(UKEY)}else if(sessionStorage.getItem('jd_kiosk'))document.documentElement.classList.add('kiosk')}catch(e){}

/* ---------- 바깥 서버(REST) ---------- */
const R={
  async get(p,o){const r=await fetch(`${RTDB}/${p}.json${o&&o.shallow?'?shallow=true':''}`);if(!r.ok)throw new Error('get '+r.status);return r.json()},
  async put(p,v){const r=await fetch(`${RTDB}/${p}.json`,{method:'PUT',body:JSON.stringify(v)});if(!r.ok)throw new Error('put '+r.status);return r.json()},
  async patch(o){const r=await fetch(`${RTDB}.json`,{method:'PATCH',body:JSON.stringify(o)});if(!r.ok)throw new Error('patch '+r.status);return r.json()},
  async push(p,v){const r=await fetch(`${RTDB}/${p}.json`,{method:'POST',body:JSON.stringify(v)});if(!r.ok)throw new Error('push '+r.status);return (await r.json()).name},
  async del(p){await fetch(`${RTDB}/${p}.json`,{method:'DELETE'})},
  async tx(p,fn){for(let i=0;i<8;i++){const r=await fetch(`${RTDB}/${p}.json`,{headers:{'X-Firebase-ETag':'true'}});if(!r.ok)throw new Error('tx get '+r.status);const tag=r.headers.get('ETag');const cur=await r.json();const nv=fn(cur);if(nv===undefined)return cur;
      const w=await fetch(`${RTDB}/${p}.json`,{method:'PUT',headers:{'if-match':tag},body:JSON.stringify(nv)});if(w.ok)return nv;if(w.status!==412)throw new Error('tx '+w.status)}throw new Error('tx busy')}
};
/* ---------- 이 기기 안(미리보기) ---------- */
const L=(()=>{let root;try{root=JSON.parse(localStorage.getItem(LKEY)||'null')}catch(e){}
  if(!root)root=seed();
  const sv=()=>{try{localStorage.setItem(LKEY,JSON.stringify(root))}catch(e){}};
  const at=(p,mk)=>{const ks=p.split('/').filter(Boolean);let o=root;for(let i=0;i<ks.length-1;i++){if(o[ks[i]]==null){if(!mk)return[null,null];o[ks[i]]={}}o=o[ks[i]]}return[o,ks.at(-1)]};
  const cl=v=>v==null?null:JSON.parse(JSON.stringify(v));
  return{
    async get(p){if(!p)return cl(root);const[o,k]=at(p);return o?cl(o[k]??null):null},
    async put(p,v){const[o,k]=at(p,1);if(v==null)delete o[k];else o[k]=cl(v);sv();return v},
    async patch(m){for(const[p,v]of Object.entries(m)){const[o,k]=at(p,1);if(v==null)delete o[k];else o[k]=cl(v)}sv()},
    async push(p,v){const id='-L'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);await this.put(p+'/'+id,v);return id},
    async del(p){await this.put(p,null)},
    async tx(p,fn){const cur=await this.get(p);const nv=fn(cur);if(nv===undefined)return cur;await this.put(p,nv);return nv}}
})();
function seed(){/* 미리보기용 예시 친구들 */
  const kids=[['이서준','a1-284',10,48200],['박하윤','a1-251',10,39100],['최지호','a1-286',9,26750],['정민서','a1-281',9,19800],['강예준','a1-262',8,14100],['윤채원','a1-36',10,9900],['임도현','a1-96',9,7200],['한지우','a1-33',8,4600],['오시우','a1-1',10,2300]];
  const rank={},hold={},auc={};const now=Date.now();
  kids.forEach(([n,id,g,v],i)=>{const uid='demo'+i;rank[uid]={n,v,c:12+i*3,top:{id,g}};(hold[id]=hold[id]||{})[uid]={n,c:1,g}});
  [['a1-1','오시우',8],['a1-33','한지우',9],['a1-4','이서준',10],['a1-96','윤채원',9]].forEach(([id,n,g])=>{const u='demo'+kids.findIndex(k=>k[0]===n);(hold[id]=hold[id]||{})[u]={n,c:1,g}});
  auc['-Ldemo1']={s:'demo2',sn:'최지호',o:{id:'a1-281',g:9,no:0,k:'d1'},st:300,bn:900,b:420,bu:'demo4',bun:'강예준',end:now+5*3600e3,t:now-3600e3};
  auc['-Ldemo2']={s:'demo6',sn:'임도현',o:{id:'a1-96',g:10,no:0,k:'d2'},st:20,bn:80,b:0,end:now+20*3600e3,t:now-600e3};
  auc['-Ldemo3']={s:'demo0',sn:'이서준',o:{id:'a1-262',g:9,no:0,k:'d3'},st:150,bn:0,b:210,bu:'demo5',bun:'윤채원',end:now+50*60e3,t:now-7200e3};
  return{rank,hold,auc,iss:{},px:{}}}

const DB=new Proxy({},{get:(_,k)=>(online?R:L)[k]});

/* ---------- 연결 확인 ---------- */
async function probe(){if(SIM){online=false;return false}try{const c=new AbortController();const t=setTimeout(()=>c.abort(),3500);const r=await fetch(`${RTDB}/ping.json`,{signal:c.signal});clearTimeout(t);online=r.ok}catch(e){online=false}return online}

/* ---------- 나(로그인) ---------- */
let me=null;try{me=JSON.parse(localStorage.getItem(UKEY)||'null')}catch(e){}
async function findNo(no){/* 출결 키오스크 기록에서 이름 찾기 (끝말 오락실과 같은 방식) */
  if(!online)return[{tok:'demo',n:'김도윤',lv:7}];
  const out={};let ok=false;
  try{const w=await DB.get('arc/'+enc(no))||{};ok=true;for(const[tok,v]of Object.entries(w))if(v)out[tok]={tok,n:v.n||'',lv:+v.lv||0,t:+v.t||0}}catch(e){}
  try{const keys=Object.keys(await DB.get('u',{shallow:1})||{}).filter(k=>k.startsWith(enc(no)+'-'));ok=true;
    for(const k of keys){const tok=k.slice(enc(no).length+1);if(out[tok])continue;const d=await DB.get('u/'+k+'/n');out[tok]={tok,n:d||'',lv:0,t:0}}}catch(e){}
  try{const r=await fetch(FS(no));if(r.ok){ok=true;const j=await r.json(),m=((((j.fields||{}).s||{}).mapValue||{}).fields)||{};
    for(const[tok,v]of Object.entries(m)){const f=(v.mapValue||{}).fields||{};const num=k=>+(((f[k]||{}).integerValue)||((f[k]||{}).doubleValue)||0);const x={tok,n:(f.n||{}).stringValue||'',lv:num('lv'),t:num('t')};
      if(!out[tok])out[tok]=x;else out[tok].t=Math.max(out[tok].t,x.t)}}else if(r.status===404||r.status===403)ok=true}catch(e){}
  /* 12/23 다른 번호로도 들어오기: alias/<누른 번호>/<아이 표>=원래 번호. 새 계정을 만들지 않고 원래 카드 기록으로 이어 줌 */
  if(ok){const al=await DB.get('alias/'+enc(no))||{};for(const[tok,m0]of Object.entries(al)){const m=enc(m0);if(!m||m===enc(no))continue;const w=await DB.get('arc/'+m+'/'+tok)||{};const n=w.n||await DB.get('u/'+m+'-'+tok+'/n')||'';if(!n)continue;const o=out[tok]||{};out[tok]={tok,n,lv:Math.max(+w.lv||0,o.lv||0),t:Math.max(+w.t||0,o.t||0),no:m,dn:no}}}
  if(!ok)throw new Error('net');return Object.values(out)}
const OPS=['0714'];const isOp=()=>!!me&&OPS.includes(String(me.no).padStart(4,'0'));
function setName(n){if(me&&n){me.n=n;try{localStorage.setItem(UKEY,JSON.stringify(me))}catch(e){}}}
function setMe(no,x){no=x.no||no;me={uid:enc(no+'-'+x.tok),no,n:x.n,tok:x.tok};if(x.dn)me.dn=x.dn;try{localStorage.setItem(UKEY,JSON.stringify(me))}catch(e){}return me}
function logout(){me=null;try{localStorage.removeItem(UKEY)}catch(e){}}

/* ---------- 내 기록 ---------- */
async function loadState(){if(!me)return null;const d=await DB.get('u/'+me.uid);known=d?(d.upd||0):null;knownR=vid(d);return d}
/* 12/23 두 기기에서 같이 켰을 때: 내가 마지막으로 본 저장 시각(known)과 서버가 다르면 옛 화면이므로 저장하지 않고 새로 불러온다.
   안 그러면 옛 화면이 새 기록을 덮어써서 카드가 사라지거나 복사됨 */
const vid=d=>d?String(d.rv||d.upd||0):'0';
let known,knownR,tried=null,stale=false,chain=Promise.resolve();
function goStale(){if(stale)return;stale=true;blocked=true;clearTimeout(saveT);try{window.JD_STALE&&window.JD_STALE()}catch(e){}}
/* 옛 화면이면 false. 카드·골드를 남에게 넘기기 전에 꼭 확인. 인터넷이 끊기면 예외 */
async function fresh(){if(!online||!me)return true;if(stale)return false;await chain;const v=await DB.get('u/'+me.uid+'/upd');if(stale)return false;
  if(known===undefined||(v||0)===(known||0)||(tried&&v===tried.upd))return true;goStale();return false}
/* 서버는 빈 목록·빈 값을 안 남기므로 그것을 뺀 내용으로 비교 */
const norm=v=>{if(v===null||v===undefined)return;if(typeof v!=='object')return v;const o={};for(const k of Object.keys(v).sort()){const x=norm(v[k]);if(x!==undefined)o[k]=x}return Object.keys(o).length?o:undefined};
const same=(a,b)=>JSON.stringify(norm({...a,upd:0,rv:0}))===JSON.stringify(norm({...b,upd:0,rv:0}));
/* u/<uid> 를 조건부(ETag)로 저장. true 저장됨 / false 옛 화면 */
async function putMine(doc){if(!online){await DB.put('u/'+me.uid,doc);return true}const url=`${RTDB}/u/${me.uid}.json`;
  for(let i=0;i<4;i++){const r=await fetch(url,{headers:{'X-Firebase-ETag':'true'}});if(!r.ok)throw new Error('get '+r.status);const tag=r.headers.get('ETag'),cur=await r.json(),v=vid(cur);
    if(knownR!==undefined&&v!==knownR&&!(tried&&v===tried.rv)){goStale();return false}
    /* 바뀐 게 없으면 저장하지 않음: 두 기기가 서로 새로 불러오기를 되풀이하지 않게 */
    if(cur&&same(cur,doc)){known=cur.upd||0;knownR=v;return true}
    tried={upd:doc.upd,rv:doc.rv};const w=await fetch(url,{method:'PUT',headers:{'if-match':tag},body:JSON.stringify(doc)});if(w.ok){known=doc.upd;knownR=doc.rv;tried=null;return true}if(w.status!==412)throw new Error('put '+w.status)}
  throw new Error('put busy')}
let saveT=null,lastHold={};
let blocked=false;function block(){blocked=true}
/* 저장: now=true면 바로 저장(골드가 오가는 순간). 실패하면 4초 뒤 다시 (키오스크 와이파이가 잠깐 끊겨도 안 잃게) */
let saveRetry=0;
function saveState(S,val,now){if(!me||blocked)return;clearTimeout(saveT);saveT=setTimeout(()=>saveNow(S,val),now?0:600)}
/* 바로 저장하고 결과를 알려 줌: true 저장됨 / false 못 함 */
function saveNow(S,val){clearTimeout(saveT);const p=chain.then(()=>doSave(S,val));chain=p.catch(()=>{});return p}
async function doSave(S,val){if(!me||blocked)return false;let saved=false;try{
  const doc={n:me.n,no:me.no,gold:S.gold,gameMoney:S.gameMoney||0,own:S.own,dex:S.dex,ms:S.ms,att:S.att||0,freeDay:S.freeDay||0,xc:S.xc||{},pend:S.pend||[],vault:S.vault||[],upd:Date.now()};if(S.btGoldDay)doc.btGoldDay=S.btGoldDay;if(S.btGoldN)doc.btGoldN=S.btGoldN;if(S.btWin)doc.btWin=S.btWin;if(S.btPack)doc.btPack=S.btPack;if(S.btSt)doc.btSt=S.btSt;if(S.opFix)doc.opFix=1;
  const cnt={},best={};S.own.forEach(o=>{cnt[o.id]=(cnt[o.id]||0)+1;best[o.id]=Math.max(best[o.id]||0,o.g)});
  const m={};doc.rv=Date.now().toString(36)+Math.random().toString(36).slice(2,8);if(S.out&&S.out.length)doc.out=S.out;if(S.ik)doc.ik=S.ik;if(!(await putMine(doc)))return false;saved=true;
  if(isOp()){for(const id of new Set([...Object.keys(cnt),...Object.keys(lastHold)]))m[`hold/${enc(id)}/${me.uid}`]=null;m['rank/'+me.uid]=null;await DB.patch(m);lastHold={};return true}
  const ids=new Set([...Object.keys(cnt),...Object.keys(lastHold)]);
  for(const id of ids){const a=cnt[id]?{n:me.n,c:cnt[id],g:best[id]}:null;const b=lastHold[id]||null;if(JSON.stringify(a)!==JSON.stringify(b))m[`hold/${enc(id)}/${me.uid}`]=a}
  const top=[...S.own].sort((a,b)=>val(b)-val(a))[0];
  m['rank/'+me.uid]={n:me.n,v:S.own.reduce((s,o)=>s+val(o),0),c:S.own.length,top:top?{id:top.id,g:top.g}:null};
  await DB.patch(m);lastHold={};for(const id in cnt)lastHold[id]={n:me.n,c:cnt[id],g:best[id]};saveRetry=0;return true;
 }catch(e){console.log('save',e);if(saveRetry++<30)setTimeout(()=>saveState(S,val,true),4000);return saved}}
/* 키오스크 보관함 골드를 카드 골드로 옮긴 기록 (빠졌는데 안 들어온 일이 생기면 찾아서 돌려주려고) */
async function kgLog(n,st,left){if(!me)return;try{await DB.push('kg/'+me.uid,{n,st,left:left==null?-1:left,t:Date.now()})}catch(e){}}
function primeHold(S){lastHold={};const cnt={},best={};S.own.forEach(o=>{cnt[o.id]=(cnt[o.id]||0)+1;best[o.id]=Math.max(best[o.id]||0,o.g)});for(const id in cnt)lastHold[id]={n:'',c:cnt[id],g:best[id]}}

/* ---------- 받은 편지함(경매로 받은 골드·카드) ---------- */
/* 편지는 여기서 지우지 않는다. 받은 쪽(pullInbox)이 내 기록에 저장한 다음 clearInbox 로 지움 */
async function takeInbox(){if(!me||!(await fresh()))return[];const box=await DB.get('inbox/'+me.uid)||{};const out=Object.entries(box).map(([k,v])=>({...v,k,box:1}));
  for(const x of out)if(x.k.startsWith('-O')&&await DB.get('rcv/'+x.k))x.dup=1;/* 이미 받은 편지 */
  if(me.n&&!String(me.n).includes('*')){try{const g=await DB.get('grant/'+me.no)||{};for(const[k,v]of Object.entries(g)){if(!v||v.name!==me.n)continue;let took=null;await DB.tx(`grant/${me.no}/${k}`,c=>{if(!c||c.name!==me.n)return undefined;took=c;return null});if(took)out.push({k,type:'gold',n:took.n,why:'gift',note:took.note||''})}}catch(e){}}
  return out}

async function clearInbox(ks){if(!me||!ks.length)return;const m={};ks.forEach(k=>{m[`inbox/${me.uid}/${k}`]=null;if(k.startsWith('-O'))m['rcv/'+k]=Date.now()});await DB.patch(m)}/* rcv: 받은 표시. 같은 편지가 다시 만들어지지 않게 */
/* ---------- 보내는 상자 (12/23): 선물·경매 카드를 내 목록에서 빼면서 S.out 에 적어 같이 저장하고, 그다음 보낸다.
   보내다 끊겨도 카드가 사라지거나 두 장이 되지 않음: 같은 이름표(k)로 다시 보내고, 이미 있으면 그대로 둠 ---------- */
const outKey=()=>'-O'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
let outBusy=false;
async function flushOut(S,val){if(!me||outBusy||stale||!(S.out&&S.out.length))return true;outBusy=true;try{if(!(await saveNow(S,val)))return false;/* 내 목록에서 빠진 것이 저장된 뒤에만 보냄 */
  for(const x of [...S.out]){if(!(await DB.get('rcv/'+x.k)))await DB.tx(x.p+'/'+x.k,c=>c?undefined:x.v);S.out=S.out.filter(y=>y.k!==x.k)}await saveNow(S,val);return true}catch(e){console.log('out',e);return false}finally{outBusy=false}}

/* ---------- 발행 수 ---------- */
async function issue(id){if(isOp())return 0;let no=0;await DB.tx('iss/'+enc(id),c=>{no=(c||0)+1;return no});return no}
async function issuedMap(){return await DB.get('iss')||{}}

/* ---------- 보유자 ---------- */
async function holders(id){const h=await DB.get('hold/'+enc(id))||{};return Object.entries(h).map(([uid,v])=>({uid,...v})).sort((a,b)=>b.g-a.g||b.c-a.c)}

/* ---------- 시세 기록 ---------- */
async function allTrades(){const r=await DB.get('px')||{};const o={};for(const[k,v]of Object.entries(r))o[k]=v;return o}
async function trades(id){return await DB.get('px/'+enc(id))||{}}
async function recordTrade(id,g,price){const d=today();await DB.put(`px/${enc(id)}/${d}`,{p:price,g,t:Date.now()})}

/* ---------- 카드 배틀 기록 (12/22, 관장님 점검 전에는 ?bt=1에서만) ---------- */
/* 같은 규칙의 순위 칸 여러 개: 'bt' 정도 원정대, 'sc' 축구 (12/25 "축구는 배틀이랑 랭킹없어? 그럼 목표가 없잖아") */
function league(T){
async function battleMine(){if(!me)return null;return await DB.get(T+'/'+me.uid)}
/* 친구전 정산: 시작 전에 '준비(pn)'를 적고, 화면이 열리면 '싸우는 중(live)'으로 바꾸고, 끝나면 그 판 번호로 한 번만 정산해요.
   싸우다 끄면 다음에 들어올 때 진 것으로, 준비만 하다 끊긴 판은 없던 일로. 이 기기 메모(bGet)는 아이마다 따로 */
const PNMS=10*60e3,HBMS=75e3;const bKey=u=>(SIM?'jd_sim_'+T+'_':'jd_rip_'+T+'_')+u,bGet=u=>{try{return JSON.parse(localStorage.getItem(bKey(u))||'null')}catch(e){return null}},bSet=(u,v)=>{try{localStorage.setItem(bKey(u),JSON.stringify(v))}catch(e){}},bClear=(u,id)=>{try{const b=bGet(u);if(b&&b.id===id)localStorage.removeItem(bKey(u))}catch(e){}};
let bLive=null;const lim=(p,ms)=>Promise.race([p,new Promise((_,n)=>setTimeout(()=>n(new Error('slow')),ms||9000))]);
/* 같은 폰에서 탭을 두 개 열어도 싸우는 탭을 알아보게 2초마다 표시, 화면을 닫으면 표시를 지움 */
const beat=()=>{if(!bLive)return;const b=bGet(bLive.u);if(b&&b.id===bLive.id&&!b.done)bSet(bLive.u,{...b,hb:Date.now()})};setInterval(beat,2000);
window.addEventListener('pagehide',()=>{if(!bLive)return;const b=bGet(bLive.u);if(b&&b.id===bLive.id&&!b.done)bSet(bLive.u,{...b,hb:0})});window.addEventListener('pageshow',beat);
const bNet=()=>{if(!SIM&&!online)throw new Error('offline')};/* 연결이 없을 때 기기 안 자료로 정산해 버리지 않게 */
async function battleOf(uid){return await DB.get(T+'/'+enc(uid))}
async function battleBegin(uid){if(!me||isOp()||!uid||uid===me.uid)return '';bNet();const id=outKey(),u=me.uid;try{await battleFix()}catch(e){}
  let op=0,opOk=0;for(let i=0;i<2;i++)try{op=((await lim(DB.get(T+'/'+enc(uid)),4000))||{}).p||0;opOk=1;break}catch(e){}if(!opOk&&T==='sc')throw new Error('slow');/* 상대 점수를 모르면 +5 를 못 받을 수 있으니 시작 안 함 */
  const r=await lim(DB.tx(T+'/'+u,c=>{c=c||{n:me.n,w:0,l:0,p:0};if(c.pn&&c.pn.id!==id)return undefined;return {...c,pn:{id,f:uid,t:Date.now(),op,d:today()}}}));if(!r||!r.pn||r.pn.id!==id)throw new Error('other');bLive={u,id};bSet(u,{u,id,hb:Date.now()});return id}
/* 화면이 제대로 열린 뒤에만 부름. 못 적으면 그 판은 도중에 꺼도 지지 않음(아이에게 유리한 쪽) */
async function battleLive(id){if(!bLive||bLive.id!==id)return;try{await DB.tx(T+'/'+bLive.u,c=>!c||!c.pn||c.pn.id!==id||c.pn.live?undefined:{...c,pn:{...c.pn,live:1,t:Date.now()}})}catch(e){}}
async function battleDrop(u,id){await lim(DB.tx(T+'/'+u,c=>{if(!c||!c.pn||c.pn.id!==id)return undefined;const x={...c};delete x.pn;return x}));bClear(u,id)}
async function battleVoid(id){if(!me||!id)return;const u=bLive&&bLive.id===id?bLive.u:me.uid;if(bLive&&bLive.id===id)bLive=null;try{await battleDrop(u,id)}catch(e){}}
async function battleSettle(u,q){const pt=q.pt||{win:3,up:5,lose:1,same:3};let got=0,out=null;
  const r=await lim(DB.tx(T+'/'+u,c=>{out=null;if(!c||!c.pn||c.pn.id!==q.id)return undefined;const pn=c.pn,d=pn.d||today(),late=(c.d||0)>d,vs=c.d===d?{...(c.vs||{})}:{},k=enc(pn.f),p0=c.p||0;let w=c.w||0,l=c.l||0;got=0;
    if(q.res==='win'){if((vs[k]||0)<pt.same){got=(pn.op||0)>p0?pt.up:pt.win;vs[k]=(vs[k]||0)+1;w++}}else if(q.res==='lose'){got=T==='sc'&&(vs[k]||0)>=pt.same?0:-Math.min(p0,pt.lose);l++}/* 축구: 오늘 점수를 다 받은 친구와는 져도 안 깎임 */
    out={...(c.g||q.g||c.dr||q.res==='draw'&&T!=='bt'?{g:(c.g||0)+(q.g||0),dr:(c.dr||0)+(q.res==='draw'?1:0)}:{}),n:me&&me.uid===u?me.n:c.n,w,l,p:p0+got,t:Date.now(),top:q.top||c.top||null,d:late?c.d:d,vs:late?c.vs||{}:vs,last:q.id,lg:got,lr:q.res};return out}));
  /* 저장은 됐는데 대답만 못 받았던 판: 적혀 있는 값을 그대로 */
  if(!out&&r&&r.last===q.id&&r.lr===q.res)return {...r,got:r.lg||0};return out?{...out,got}:null}
async function battleResult(res,f){f=f||{};if(!me||isOp()||!f.id)return null;const u=bLive&&bLive.id===f.id?bLive.u:me.uid,q={u,id:f.id,res,top:f.top,pt:f.pt,g:f.g||0,done:1};bSet(u,q);bLive=null;bNet();const r=await battleSettle(u,q);bClear(u,q.id);return r}
/* 들어올 때: 못 보낸 결과 다시 보내기, 끄고 나간 판 정리. 다른 탭·다른 기기에서 싸우는 중으로 보이면 그대로 둠 */
async function battleFix(pt){if(!me||isOp()||bLive)return;bNet();const u=me.uid,b=bGet(u);if(b&&b.done){await battleSettle(u,b);bClear(u,b.id)}
  const c=await lim(DB.get(T+'/'+u)),pn=c&&c.pn;if(!pn){if(b&&!b.done)bClear(u,b.id);return}
  const mine=b&&!b.done&&b.id===pn.id;if(mine?Date.now()-(b.hb||0)<HBMS:Date.now()-pn.t<PNMS)return;
  /* 다른 기기에서 하던 판은 이겼는지 모르니 없던 일로 */if(mine&&pn.live){await battleSettle(u,{id:pn.id,res:'lose',pt});bClear(u,pn.id)}else await battleDrop(u,pn.id)}
async function battleRank(){const all=await DB.get(T)||{};return Object.entries(all).map(([uid,v])=>({uid,...v})).filter(x=>(x.w||0)+(x.l||0)>0)}
return {battleMine,battleOf,battleBegin,battleLive,battleVoid,battleFix,battleResult,battleRank}}
const BTL=league('bt'),SCL=league('sc'),{battleMine,battleOf,battleBegin,battleLive,battleVoid,battleFix,battleResult,battleRank}=BTL;

/* ---------- 친구에게 카드 선물 (12/22) ---------- */
async function giftCard(no,tok,o){if(!me||isOp())return false;const to=enc(String(no)+'-'+tok);if(to===me.uid)return false;
  const card={id:o.id,g:o.g,no:o.no||0,k:o.k||''};return{p:'inbox/'+to,k:outKey(),v:{type:'card',o:card,why:'gift',from:me.n,fu:me.uid,t:Date.now()}}}

/* ---------- 친구 카드 보기 (랭킹에서 누르면) ---------- */
async function profile(uid){if(!uid)return null;const u=await DB.get('u/'+enc(uid));if(!u)return null;let own=u.own||[];if(!Array.isArray(own))own=Object.values(own);
  return{n:u.n||'',own:own.filter(Boolean).map(o=>({id:o.id,g:+o.g||0,no:o.no||0,t:o.t||0,k:o.k||'',lock:o.lock||0}))}}

/* ---------- 랭킹 ---------- */
async function rank(){const r=await DB.get('rank')||{};return Object.entries(r).map(([uid,v])=>({uid,...v,me:me&&uid===me.uid})).sort((a,b)=>b.v-a.v)}

/* ---------- 경매 ---------- */
async function auctions(){const a=await DB.get('auc')||{};return Object.entries(a).map(([id,v])=>({id,...v}))}
async function listAuction(o,start,buyNow,hours){if(isOp())throw new Error('op');const v={s:me.uid,sn:me.n,o:{id:o.id,g:o.g,no:o.no||0,k:o.k||''},st:start,bn:buyNow||0,b:0,end:Date.now()+hours*3600e3,t:Date.now()};return{p:'auc',k:outKey(),v}}
async function bid(aid,amt){if(isOp())return {ok:false};let ok=false,prev=null,res=null;
  await DB.tx('auc/'+aid,a=>{if(!a||a.done||Date.now()>a.end||a.s===me.uid)return undefined;const min=a.b?a.b+Math.max(1,Math.ceil(a.b*.05)):a.st;if(amt<min)return undefined;
    prev=a.bu?{u:a.bu,b:a.b}:null;a.b=amt;a.bu=me.uid;a.bun=me.n;if(a.bn&&amt>=a.bn){a.b=a.bn;a.end=Date.now()}ok=true;res=a;return a});
  if(ok&&prev&&prev.u!==me.uid)await DB.push('inbox/'+prev.u,{type:'gold',n:prev.b,why:'outbid',card:res.o.id});
  if(ok&&prev&&prev.u===me.uid)return{ok,res,refund:prev.b};
  return{ok,res,refund:0}}
async function editAuction(aid,st,bn,hours){let ok=false;await DB.tx('auc/'+aid,a=>{if(!a||a.done||a.s!==me.uid||a.b||Date.now()>a.end)return undefined;a.st=st;a.bn=bn||0;if(hours)a.end=Date.now()+hours*3600e3;ok=true;return a});return ok}
async function cancelAuction(aid){let ok=false,a0=null;await DB.tx('auc/'+aid,a=>{if(!a||a.done||a.s!==me.uid||a.b)return undefined;a.done=1;a.cancel=1;ok=true;a0=a;return a});return ok?a0:null}
/* 끝난 경매 정리: 아무나 열어 보면 처리 (한 번만) */
async function settle(list){const now=Date.now();for(const a of list){if(a.done||now<a.end)continue;let won=null;
  await DB.tx('auc/'+a.id,x=>{if(!x||x.done||Date.now()<x.end)return undefined;x.done=1;won=x;return x});
  if(!won)continue;
  if(won.b&&won.bu){await DB.push('inbox/'+won.bu,{type:'card',o:won.o,why:'won',price:won.b,from:won.sn});await DB.push('inbox/'+won.s,{type:'gold',n:won.b,why:'sold',card:won.o.id,to:won.bun});if(String(won.s).split('-')[0]!==String(won.bu).split('-')[0])await recordTrade(won.o.id,won.o.g,won.b)}
  else await DB.push('inbox/'+won.s,{type:'card',o:won.o,why:'unsold'});
  if(now-won.end>3*864e5)await DB.del('auc/'+a.id)}}

/* ---------- 포켓몬 어드벤처로 보내기 ---------- */
/* 카드 한 장(k)은 같은 아이에게 한 번만 포켓몬을 줌. 주인이 바뀌면 새 주인은 받음 */
async function grantPokemon(o,spec){if(!me||!spec)return false;let fresh=false;
  await DB.tx(`pg/${enc(o.k)}/${me.uid}`,c=>{if(c)return undefined;fresh=true;return Date.now()});
  if(!fresh)return false;await DB.push('pq/'+enc(me.no)+'/'+enc(me.tok),{...spec,card:o.id,k:o.k,t:Date.now()});return true}

/* ---------- 출석 보상 ---------- */
async function attendanceGold(S){if(!online||!me)return 0;try{const L=await findNo(me.no);const x=L.find(v=>v.tok===me.tok);if(!x||!x.t)return 0;
  const d=new Date(x.t>1e12?x.t:x.t*1000);const day=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();if(day!==today()||S.att===day)return 0;S.att=day;return 30}catch(e){return 0}}

/* 게임 모드에서 판 카드 → 그 게임 머니로 (비율: cfg/rate) */
async function toGame(game,cardGold){if(!me)return 0;let R={word:100,poke:1000}[game]||100;try{const c=await DB.get('cfg/rate/'+game);if(+c>0)R=+c}catch(e){}
  const v=Math.round(cardGold*R);await DB.tx(`gm/${me.uid}/${game}`,c=>(c||0)+v);return v}
async function opClean(S){if(!isOp())return;try{const u=await DB.get('u/'+me.uid)||{};if(u.opFix||S.opFix){S.opFix=1;return}S.opFix=1;const cnt={};(S.own||[]).forEach(o=>cnt[o.id]=(cnt[o.id]||0)+1);
  for(const id in cnt)await DB.tx('iss/'+enc(id),c=>Math.max(0,(c||0)-cnt[id]));await DB.put('u/'+me.uid+'/opFix',1)}catch(e){console.log('opClean',e)}}
window.NET={db:DB,url:RTDB,soc:SCL,fresh,saveNow,flushOut,clearInbox,get stale(){return stale},battleMine,battleOf,battleBegin,battleLive,battleVoid,battleFix,battleResult,battleRank,giftCard,kgLog,profile,allTrades,editAuction,setName,block,get blocked(){return blocked},get op(){return isOp()},opClean,toGame,probe,get online(){return online},get me(){return me},findNo,setMe,logout,loadState,saveState,primeHold,takeInbox,issue,issuedMap,holders,trades,recordTrade,rank,auctions,listAuction,bid,cancelAuction,settle,grantPokemon,attendanceGold,today};
})();
