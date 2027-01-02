/* 실시간 대결 (2027-01-02). 종호 님 "포켓몬 카드배틀게임도 실시간도 가능하게해줘"
   두 폰이 같은 판을 같이 함. a(기다리던 쪽)가 심판: 판을 진행하고 누가 언제 무엇을 눌렀는지 보냄.
   b(도전한 쪽)는 그 기록대로 똑같이 계산하고, 1초마다 온 값과 다르면 맞춤. 내 쪽은 두 폰 모두 왼쪽.
   규칙(battle.js)은 두 폰에서 똑같이 계산돼야 함: 판에 영향을 주는 무작위는 G.rnd() 만.
   서버: cardz/rt/w/<아이> 기다리는 명단, cardz/rt/r/<방> 판. 순위 점수(bt)와 아이 카드 기록은 안 건드림 */
window.RT=(()=>{'use strict';
const T={beat:8000,stale:26000,/* 보내는 간격 */send:170,alive:900,/* 심판 쪽도 조금 늦게 나가게(틱) */lag:6,snap:30,/* 상대가 조용하면 알림, 이만큼이면 내 승리, 내 인터넷이 끊기면 없던 판 */slow:4000,gone:13000,mine:20000,join:20000,load:45000,old:36e5};
let VER='0';setTimeout(()=>{const s=document.querySelector('script[src*="battle.js"]');if(s)VER=s.src.split('?')[1]||'0'});
const sv={'.sv':'timestamp'},N=()=>window.NET,now=()=>performance.now(),wait=ms=>new Promise(r=>setTimeout(r,ms));
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
/* 받는 줄: 서버가 바뀐 것만 보내 줌 */
function listen(path,cb){let tree=null;const es=new EventSource(N().url+'/'+path+'.json');
  const set=(p,v)=>{const ks=p.split('/').filter(Boolean);if(!ks.length){tree=v;return}if(!tree||typeof tree!=='object')tree={};let o=tree;for(const k of ks.slice(0,-1)){if(!o[k]||typeof o[k]!=='object')o[k]={};o=o[k]}if(v===null)delete o[ks[ks.length-1]];else o[ks[ks.length-1]]=v};
  const on=patch=>e=>{let d;try{d=JSON.parse(e.data)}catch(x){return}if(!d)return;if(patch)for(const k in d.data)set(d.path+'/'+k,d.data[k]);else set(d.path,d.data);cb(tree)};
  es.addEventListener('put',on(0));es.addEventListener('patch',on(1));return {close(){es.close()},get v(){return tree}}}
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ---------- 기다리는 명단 ---------- */
let L=null,want='',cleaned=0;
const card=()=>({n:L.me.n,top:L.top,ver:VER,t:sv}),mineP=()=>'rt/w/'+L.me.uid;
function leave(){if(!L)return;const q=L;L=null;clearInterval(q.iv);if(q.es)q.es.close();if(q.st==='wait')N().db.tx('rt/w/'+q.me.uid,c=>c&&c.by?undefined:null).catch(()=>{})}
async function enter(top,cb,here){leave();const q=L={me:N().me,top,cb,here,st:'wait',off:0,note:''};
  if(!cleaned){cleaned=1;N().db.get('rt/r',{shallow:1}).then(r=>{const o={};for(const k in r||{})if(Date.now()-parseInt(k.slice(0,-5),36)>T.old)o['rt/r/'+k]=null;if(Object.keys(o).length)return N().db.patch(o)}).catch(()=>{})}
  await N().db.put(mineP(),card());if(L!==q)return;
  q.es=listen('rt/w',all=>{if(L!==q)return;const m=all&&all[q.me.uid];if(m&&m.t&&!q.seen){q.seen=1;q.off=m.t-Date.now()}
    if(q.st==='wait'){if(m&&m.by){accept(m.by);return}if(!m)N().db.put(mineP(),card()).catch(()=>{})}show(all)});
  q.all=null;q.iv=setInterval(()=>{if(L!==q)return;if(!q.here()){leave();return}if(q.st==='wait'&&!document.hidden)N().db.patch({[mineP()+'/t']:sv}).catch(()=>{});show(q.es.v)},T.beat)}
function show(all){const q=L;if(!q||q.st!=='wait')return;const t=Date.now()+q.off,A=Object.entries(all||{}).filter(([u,v])=>u!==q.me.uid&&v&&v.t&&!v.by&&t-v.t<T.stale).map(([uid,v])=>({uid,...v})).sort((a,b)=>a.n<b.n?-1:1);q.cb(A,q.note);
  /* 한 판 더: 방금 붙은 친구가 다시 기다리면 저절로. 둘이 동시에 부르지 않게 한쪽만 */
  const w=want&&A.find(x=>x.uid===want);if(w&&q.me.uid>w.uid){want='';ask(w)}}
function accept(by){const q=L;q.st='go';want='';N().db.del(mineP()).catch(()=>{});const o={uid:by.uid,n:by.n,top:by.top};L=null;clearInterval(q.iv);q.es.close();begin('a',by.r,o,q)}
async function ask(o){const q=L;if(!q||q.st!=='wait')return;if(o.ver!==VER){q.note='친구와 내 게임 버전이 달라요. 둘 다 새로고침해 주세요';show(q.es.v);return}q.st='ask';let by=null;
  try{await N().db.tx(mineP(),c=>{by=c&&c.by||null;return by?undefined:null});if(L!==q)return;if(by){q.st='wait';accept(by);return}
    const r=rid(),me=q.me,c=await N().db.tx('rt/w/'+o.uid,c=>!c||c.by?undefined:{...c,by:{uid:me.uid,n:me.n,top:q.top,r}});
    if(c&&c.by&&c.by.r===r){if(L===q){L=null;clearInterval(q.iv);q.es.close();want='';begin('b',r,o,q)}return}
    q.note=o.n+' 친구는 방금 다른 대결을 시작했어요'}catch(e){q.note='연결이 잠깐 끊겼어요. 다시 눌러 주세요'}
  if(L!==q)return;q.st='wait';N().db.put(mineP(),card()).catch(()=>{});show(q.es.v)}

/* ---------- 판 ---------- */
let M=null;
const pack=t=>({h:[t.hero.id,t.hero.g,t.hero.lv|0],d:t.deck.map(u=>[u.id,u.g,u.lv|0])});
const until=(m,f,ms)=>new Promise((r,n)=>{const t0=now(),iv=setInterval(()=>{let v;if(M!==m||m.dead){clearInterval(iv);n(new Error('left'));return}if(m.R&&m.R.bye){clearInterval(iv);n(new Error('bye'));return}if((v=f())){clearInterval(iv);r(v)}else if(now()-t0>ms){clearInterval(iv);n(new Error('late'))}},60)});
async function begin(role,room,opp,q){const J=JDBattle,X=J._rt,P='rt/r/'+room,ot=role==='a'?'b':'a',db=N().db;
  const m=M={role,ot,room,opp,P,R:null,k:0,tick:0,pend:[],out:[],cm:[],snaps:{},fn:0,rn:0,qs:0,qn:0,sent:{},last:now(),ok:now(),at:0,fixes:0,ap:0};
  X.vs(opp,q.top);
  try{const team=await J._myTeam();m.es=listen(P,v=>{m.R=v;recv(m)});await db.put(P+'/'+role,{uid:q.me.uid,n:q.me.n,ver:VER,...pack(team)});
    const o=await until(m,()=>m.R&&m.R[ot]&&m.R[role]&&m.R[ot],T.join);if(o.ver!==VER)throw new Error('ver');
    const mk=s=>{const u=a=>J._unitStats({id:a[0],g:a[1],lv:a[2]}),h=u(s.h);return {hero:J._heroFrom([h],h.id).hero,deck:Object.values(s.d).map(u)}},A=mk(m.R[role]),B=mk(o);
    m.gate=async cup=>{await db.put(P+'/'+role+'r',cup?2:1);const z=await until(m,()=>m.R&&m.R[ot+'r'],T.load);if(role==='a')await db.put(P+'/st',{s:Math.random()*2**31|0,th:Object.keys(JDBattle.BT.adv.nm)[Math.random()*10|0],cup:cup&&z===2?1:0});const st=await until(m,()=>m.R.st,T.load);m.nocup=!st.cup;m.last=m.ok=now();return {rnd:rng(st.s),th:st.th}};
    const ok=await X.fight(A,B,{n:opp.n,on:m},()=>M===m&&!m.dead);if(!ok)throw new Error('left');m.live=1;recv(m)}
  catch(e){const w=e&&e.message;console.log('rt',String(e));off(m);X.back(w==='late'||w==='bye'||w==='left'?'상대가 나갔어요. 다시 기다릴게요':w==='ver'?'친구와 내 게임 버전이 달라요. 둘 다 새로고침해 주세요':'대결을 못 열었어요. 다시 해 볼게요')}}
/* 서버에서 온 것 */
function recv(m){const R=m.R;if(!R||m.dead)return;
  if(m.role==='b'){let f;while(f=R.f&&R.f['f'+m.rn]){m.rn++;m.last=now();m.k=f.k;for(const c of Object.values(f.c||{}))m.cm.push(c);if(f.y)m.snaps[f.y.k]=f.y}}
  else{let c;while(c=R.q&&R.q['q'+m.qn]){m.qn++;m.last=now();m.pend.push([0,'b',c[0],c[1]])}if(R.g&&R.g!==m.gs){m.gs=R.g;m.last=now()}}}
const G=()=>JDBattle._state();
/* 한 일을 판에 넣기. 심판은 되는지 보고, 따라가는 쪽은 그대로 */
function act(m,side,k,a){const g=G(),X=JDBattle._rt,my=side===m.role,S=my?g.me:g.foe,w=my?'me':'foe';m.ap=1;try{
    if(k==='d'){const u=S.hand.find(u=>u.id===a);if(my)delete m.sent[a];return !!u&&X.deploy(S,u,w)}
    if(k==='c')return X.cannon(S,w);if(k==='h')return X.hero(S);if(k==='u'){if(my)delete m.sent.up;return X.upgrade(S)}
    if(k==='x'){const v=g.units.find(v=>v.id===a&&v.side===w&&!v.dead);if(!v||v.ultTap||v.ultUsed||m.role==='a'&&!X.ultReady(v))return false;v.ultTap=1;X.ult(v);return true}}
  finally{m.ap=0}return false}
function snap(g,m){const A=m.role==='a'?g.me:g.foe,B=m.role==='a'?g.foe:g.me,r=n=>Math.round(n*100)/100,X=x=>r(m.role==='a'?x:1000-x);
  return {k:m.tick,e:[r(A.energy),r(B.energy)],b:[A.base,B.base],u:g.units.filter(v=>!v.dead).map(v=>[v.id,X(v.x),r(v.hp),r(v.cd),r(v.skCd),r(v.ult)])}}
function fix(g,m,y){const z=snap(g,m),far=(a,b,t)=>Math.abs(a-b)>t;let n=0;const A=g.foe,B=g.me;
  if(far(y.e[0],z.e[0],.05)){A.energy=y.e[0];n++}if(far(y.e[1],z.e[1],.05)){B.energy=y.e[1];n++}if(y.b[0]!==A.base){A.base=y.b[0];n++}if(y.b[1]!==B.base){B.base=y.b[1];n++}
  const H={};for(const u of Object.values(y.u||{}))H[u[0]]=u;
  for(const v of g.units){const u=H[v.id];if(!u){if(!v.dead){v.hp=0;v.dead=1;v.dt=0;v.st='faint';v.fi=v.ft=0;if(v.hero)(v.side==='me'?g.me:g.foe).heroDead=g.t+JDBattle.BT.hero.respawn;n++}continue}
    if(v.dead){v.dead=0;v.dt=0;v.st='walk';v.hp=u[2];if(v.hero)(v.side==='me'?g.me:g.foe).heroDead=0;n++}
    if(far(1000-v.x,u[1],.05)){v.x=1000-u[1];n++}if(far(v.hp,u[2],.05)){v.hp=u[2];n++}if(far(v.cd,u[3],.05)){v.cd=u[3];n++}if(far(v.skCd,u[4],.05)){v.skCd=u[4];n++}if(far(v.ult,u[5],.05)){v.ult=u[5];n++}}
  m.fixes+=n;if(n)(m.fixAt=m.fixAt||[]).push([y.k,n])}
/* battle.js 가 부르는 곳 */
const H={
  send(m,k,a){if(m.over)return;if(m.role==='a')m.pend.push([m.tick+T.lag,'a',k,a]);else{m.up=m.up||[];m.up.push([k,a])}flush(m)},
  before(m){m.tick++;if(m.role==='a'){const L=m.pend;m.pend=[];for(const c of L){if(c[0]>m.tick){m.pend.push(c);continue}if(act(m,c[1],c[2],c[3]))m.out.push([m.tick,c[1],c[2],c[3]??0])}}
    else while(m.cm[0]&&m.cm[0][0]<=m.tick){const c=m.cm.shift();act(m,c[1],c[2],c[3])}},
  after(m){const g=G();if(!g)return;for(const v of g.units){v.x=Math.round(v.x*1024)/1024;v.z=Math.round(v.z*1024)/1024}
    if(m.role==='a'){if(m.tick%T.snap===0)m.y=snap(g,m)}else{const y=m.snaps[m.tick];if(y){delete m.snaps[m.tick];fix(g,m,y)}}},
  can:m=>m.role==='a'||m.tick<m.k,
  /* 따라가는 쪽: 너무 붙으면 천천히, 밀리면 빨리 */
  pace(m,dt){if(m.role==='a')return dt;const d=m.k-m.tick;return d>90?Math.min(.5,d/60):dt*(d>24?2:d>11?1.25:d<4?.75:1)},
  loop(m){if(m.over||document.hidden)return;flush(m);const R=m.R,g=G(),n=now();
    if(R&&R.end&&(m.role==='a'||R.end.why||m.tick>=R.end.k||n-(m.endAt=m.endAt||n)>3000)){const y=R.end.y;if(y&&m.role==='b'){g.foe.base=y[0];g.me.base=y[1]}done(m,R.end.w,R.end.why);return}
    const q=n-m.last;if(n-m.ok>T.mine){m.over=1;JDBattle._rt.void('인터넷이 끊겨서 없던 판으로 했어요');return}
    if(q>T.gone&&n-m.ok<4000){if(!m.claim){m.claim=1;N().db.tx(m.P+'/end',c=>c?undefined:{k:m.tick,w:m.role,why:'out'}).then(()=>{m.claim=0}).catch(()=>{m.claim=0})}}
    else if(q>T.slow&&n-(m.said||0)>2200){m.said=n;JDBattle._rt.banner('상대 연결을 기다리는 중',1)}},
  /* 심판이 승패를 정함 */
  ended(m,res){if(m.over)return;m.over=1;const g=G(),w=res==='draw'?'d':res==='win'?'a':'b';const put=i=>N().db.put(m.P+'/end',{k:m.tick,w,y:[g.me.base,g.foe.base]}).catch(()=>{if(i<6)setTimeout(()=>put(i+1),900)});m.fin=1;flush(m,1);put(0)},
  quit(m){if(m.over)return;m.over=1;N().db.tx(m.P+'/end',c=>c?undefined:{k:m.tick,w:m.ot,why:'quit'}).catch(()=>{});JDBattle._rt.finish('lose')},
  off};
function done(m,w,why){m.over=1;if(why&&w===m.role)JDBattle._rt.banner('상대가 나갔어요');JDBattle._rt.finish(w==='d'?'draw':w===m.role?'win':'lose')}
/* 보내기: 한 번에 하나씩, 못 보내면 같은 것을 다시 */
async function flush(m,force){if(m.busy||m.dead)return;const n=now(),db=N().db;let p,v,a=m.role==='a';
  if(a){if(!m.hold&&!force&&!m.out.length&&!m.y&&n-m.at<T.send)return;if(!m.hold){m.hold=[m.P+'/f/f'+m.fn++,{k:m.tick,...(m.out.length?{c:m.out}:{}),...(m.y?{y:m.y}:{})}];m.out=[];m.y=null;m.fk=m.tick}[p,v]=m.hold}
  else if(m.up&&m.up.length)[p,v]=[m.P+'/q/q'+m.qs,[m.up[0][0],m.up[0][1]??0]];else if(n-m.at>T.alive){p=m.P+'/g';v=m.tick+1}else return;
  m.busy=1;m.at=n;try{await db.put(p,v);m.ok=now();if(a)m.hold=null;else if(p.includes('/q/')){m.qs++;m.up.shift()}}catch(e){await wait(300)}m.busy=0;if(a?m.hold||m.out.length||m.fin&&m.fk!==m.tick:m.up&&m.up.length)flush(m,1)}
function off(m){if(!m||m.dead)return;m.dead=1;if(m.es)m.es.close();if(M===m)M=null;const P=m.P;if(!m.live)N().db.put(P+'/bye',1).catch(()=>{});if(m.role==='a')setTimeout(()=>N().db.del(P).catch(()=>{}),25000)}
/* 창을 닫으면 상대가 오래 기다리지 않게 */
addEventListener('pagehide',()=>{try{if(L&&L.st==='wait')fetch(N().url+'/rt/w/'+L.me.uid+'.json',{method:'DELETE',keepalive:true});if(M&&M.live&&!M.over)fetch(N().url+'/'+M.P+'/end.json',{method:'PUT',keepalive:true,body:JSON.stringify({k:M.tick,w:M.ot,why:'quit'})})}catch(e){}});
/* 첫 화면에 보여 줄 기다리는 친구 수. 폰 시계가 틀려도 맞게 서버 시각으로 */
let skew=null;async function count(){try{if(!N().online||!N().db||!N().me)return 0;if(skew==null){const r=await fetch(location.pathname+'?rt='+Date.now(),{method:'HEAD',cache:'no-store'}),h=Date.parse(r.headers.get('date')||'');skew=h?h-Date.now():0}const a=await N().db.get('rt/w')||{},t=Date.now()+skew;return Object.entries(a).filter(([u,v])=>u!==N().me.uid&&v&&v.t&&!v.by&&t-v.t<T.stale).length}catch(e){return 0}}
return {T,count,enter,leave,ask,H,again(){want=M?M.opp.uid:''},get m(){return M},get l(){return L}}})();
