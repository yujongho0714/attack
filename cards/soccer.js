/* 정도 카드 · 포켓몬 축구 (숨김: 배틀 로비 ?bt=1)
   종호 님 12/23: "축구는 게이지 있어야지 슈팅, 패스 / 턴제로 해도 재밌을듯 / 실시간 조종은 테크모 축구처럼 기술 있어야해, 패스 슛 드리블 공격기술 방어기술 / 모드 여러가지"
   실시간: tecmo(4대4) golden(3대3 먼저 넣으면 끝) fifa(위에서 6대6) · turn(멈추고 고르기) · pk(승부차기) · coach(감독)
   선수는 내 카드 포켓몬(배틀과 같은 능력치), 기술 그림은 카드 배틀과 같은 fxskill/fx25. 숫자는 SC 한곳에. */
(function(){
'use strict';
const SC={
  rankExt:30, /* 순위전에서 비기면 연장 몇 초 (먼저 넣으면 끝) */
  foeAlpha:.5, /* 상대 포켓몬 투명도 */
  field:{L:110,W:60,goalHalf:6.5,goalH:5,img:{w:1512,h:2688,fx0:156,fx1:1355,fy0:248,fy1:2461}},
  modes:{
    tecmo:{nm:'실시간',n:4,sec:120,cam:'side'},
    classic:{nm:'클래식',n:4,sec:150,cam:'side',plain:1}, /* 12/24 "클래식모드 만들어서 필살슛이나 그런 이펙트 효과없음" */
    golden:{nm:'골든골',n:3,sec:90,cam:'side',gold:1},
    fifa:{nm:'위에서 보기',n:6,sec:150,cam:'top'},
    coach:{nm:'감독 모드',n:6,sec:120,cam:'wide'},
    turn:{nm:'턴제',n:6,sec:0,cam:'turn',turns:8},
    pk:{nm:'승부차기',n:4,sec:0,cam:'pk',kicks:5}},
  run:{base:9.6,per:4.6,ball:.9,hold:.72},
  ball:{fric:1.1,airFric:.12,g:28,bounce:.5,ctrl:1.7},
  /* 게이지: full 초 동안 누르면 가득. good~best 가 딱 좋은 칸, over 넘으면 공이 뜸 */
  gauge:{full:.85,good:.62,best:.84,over:.93,lob:.55},
  shot:{min:20,max:46,perfect:1.12},pass:{min:17,max:36,reach:48},
  /* 기력(선수마다)과 기술 게이지(팀) */
  /* 카드 등급마다 할 수 있는 것 (종호 님 12/24 "드리블 기술은 안되게, 좋은등급 캐릭터에 하나씩만 / 후진카드는 필살기슛도 없음")
     move: 드리블 기술을 하나 가진 등급, sup: 필살기 슛을 쏘는 등급. 여기 없는 C·U·R 은 기본 드리블과 보통 슛만 */
  tier:{move:['SR','SAR','SSR','IM','UR','AN'],sup:['RR','AR','S','SR','SAR','SSR','IM','UR','AN']},
  en:{max:100,back:15,dribble:28,tackle:16,block:12},
  sp:{sec:2.2,pass:5,steal:16,shot:8,dodge:9,save:10},
  dribble:{t:.42,k:2.05,near:4.2,win:.45},tackle:{t:.4,k:2.3,reach:2.6,win:.62,cd:.9},block:{t:.6,r:3.1,win:.78},
  sup:{ball:52,save:.16,knock:3,dash:3.1,wave:7.5},
  gk:{reach:3.4,save:1.02},
  ai:{range:27,think:.18,spd:.83,press:5,steal:.03,shoot:.09,pow:[.4,.72]},
  /* 길게 누르기(종호 님 12/24 "길게 누르면 슬로우모션, 길이 보임, 손짓에 따라 다름"): wait 초 넘게 누르면 slow 배로 느려지고 길이 그려짐.
     집중력 fo 는 느린 동안 줄고 평소에 참. px 손가락을 이만큼(화면 390 기준) 그으면 끝까지 */
  aim:{wait:.12,slow:.1,max:3.2,use:30,back:11,px:88,far:46,lead:9,curl:{pass:.9,shot:.6},dead:.1,lobPass:.17,win:.8,winCtrl:.18,move:{ph:[10,.46],gd:[10,.62],ms:[9,.66],ut:[10,.6],sp:[14,.8]}},
  /* 공중볼 슛: 띄운 공이 오는 동안 슛. dist 골대까지 이만큼 안에서, meet 공과 이만큼 가까우면 몸을 날림, T 걸리는 초, hit 공을 차는 때, v 공 빠르기, q 작을수록 막기 어려움 */
  air:{dist:48,meet:5.5,over:36,T:{over:.95,volley:.7,head:.7},hit:{over:.56,volley:.5,head:.5},v:{over:52,volley:47,head:41},q:{over:.42,volley:.55,head:.62}},
  /* 필살기 슛: 속성마다 [공 가는 길, 어울리는 자세 둘]. 자세는 포켓몬마다 하나로 정해짐 */
  sup2:{T:1.25,hit:.66,fly:1.05,slow:.8,sty:{FIRE:['straight','spin','over'],WATER:['wave','volley','spin'],ELECTRIC:['zig','volley','fly'],GRASS:['curl','spin','volley'],ICE:['low','axe','fly'],PSYCHIC:['blink','over','spin'],GHOST:['blink','over','axe'],DARK:['blink','axe','fly'],DRAGON:['drop','over','axe'],FAIRY:['spiral','spin','over'],FIGHTING:['straight','fly','axe'],FLYING:['spiral','over','fly'],POISON:['wave','volley','axe'],ROCK:['drop','axe','volley'],GROUND:['low','axe','spin'],BUG:['zig','fly','spin'],STEEL:['low','fly','volley'],NORMAL:['straight','volley','over']}},
  /* 골키퍼 직접 막기 (종호 님 12/24 "골대 위협으로 슛 날아오면 골키퍼로 방향 슬로모션으로 정하게 방향은 랜덤이라 운이거나 자동으로만")
     at 골대까지 이 초 남았을 때 느려짐, T 고르는 시간, slow 느려진 빠르기, y 왼쪽·오른쪽 자리, hit 맞게 골랐을 때 막을 확률 [보통 슛, 필살기].
     틀리게 고르면 자동과 평균이 같아지게 남은 만큼만 막음(low 는 가장 낮은 값) */
  save:{at:.46,T:1.4,gap:.15,slow:.03,y:4.3,hit:[1,.65],low:.04,wrong:.35,easy:.57,wrongEasy:.8} /* 12/24 "컴터가 슛넣으면 선택해서 막기": 골대로 오는 상대 슛은 전부 물음(예전엔 쉬운 공은 안 물음). easy 혼자 막을 확률이 이보다 높은 쉬운 공은 방향이 틀려도 wrongEasy 까지 막음 */,
  timing:{speed:1.2,good:.13,great:.055},
  turn:{sec:[8,8,7,7,6,6,5,5],hit:.93,miss:.24,mid:.94,midMiss:.3},
  replay:{sec:2.4,slow:.5},
  /* 경기장. 종호 님 12/23 "맵도 하나면 재미없어 / 빛이나 그림자 좀 있어야할듯"
     p 바닥 그림, g 바닥 빛깔, c 관중석 빛깔, s 포켓몬 빛깔, sh 그림자 [옆, 뒤, 진하기](여러 개면 조명이 여러 개), spot 바닥 조명, ray 햇살, w 날씨, f 공 구름(작을수록 미끄러짐) */
  maps:{day:{n:'한낮 경기장',p:'pitch_a02',g:0xffffff,c:0xffffff,s:0xffffff,sky:0x1a1a30,sh:[[.5,.42,.36]],ray:'255,250,220,.20',f:1},
    sunset:{n:'노을 경기장',p:'p_autumn',g:0xffd9a8,c:0xffb98a,s:0xffeedd,sky:0x4a2038,sh:[[1.25,.3,.42]],ray:'255,170,80,.30',f:1},
    night:{n:'밤 경기장',p:'pitch_a02',g:0x5f6cb0,c:0x7a80b8,s:0xe8ecff,sky:0x05060f,sh:[[.62,.3,.3],[-.62,.3,.3]],spot:.62,f:1},
    rain:{n:'비 오는 경기장',p:'pitch_a02',g:0x8ea6b4,c:0x7c8c9c,s:0xdfe8f0,sky:0x1c2630,sh:[[.2,.3,.2]],w:'rain',f:.62},
    snow:{n:'눈밭 경기장',p:'p_snow',g:0xf2f6ff,c:0xc8d6ee,s:0xffffff,sky:0x5a7090,sh:[[.7,.4,.3]],ray:'220,235,255,.16',w:'snow',f:.75},
    beach:{n:'모래 경기장',p:'p_sand',g:0xffffff,c:0xffecc8,s:0xffffff,sky:0x2a6a90,sh:[[.35,.3,.4]],ray:'255,245,200,.26',f:1.55},
    gym:{n:'실내 체육관',p:'p_wood',g:0xffeed8,c:0xc89a70,s:0xffffff,sky:0x1a0e08,sh:[[.4,.34,.24],[-.4,.34,.24]],spot:.35,f:.85},
    lava:{n:'용암 경기장',p:'p_lava',g:0xffffff,c:0xff8a60,s:0xffe4d4,sky:0x1a0406,sh:[[.6,.36,.4]],ray:'255,90,30,.20',w:'ember',f:1}},
  winGold:10,spr:4.1
};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,len=(x,y)=>Math.hypot(x,y),rnd=(a,b)=>a+Math.random()*(b-a),pickR=a=>a[Math.random()*a.length|0],lerp=(a,b,k)=>a+(b-a)*k;
const $=s=>document.querySelector(s),B=()=>window.JDBattle,P=()=>window.__P,PK='../poke/',L2=SC.field.L/2,W2=SC.field.W/2;
const TC={FIRE:'#ff6a2a',WATER:'#3f9cff',ELECTRIC:'#ffd23a',GRASS:'#58c23c',ICE:'#7fe0ff',PSYCHIC:'#e85ad0',GHOST:'#8a5ae0',DARK:'#5a3f8a',DRAGON:'#6a6aff',FAIRY:'#ff8ad0',FIGHTING:'#e0603a',FLYING:'#8ac0ff',POISON:'#b050d0',ROCK:'#c0a060',GROUND:'#d0a050',BUG:'#a0c030',STEEL:'#a8b8c8',NORMAL:'#e0d0b0'};
const TN={FIRE:'불꽃',WATER:'물보라',ELECTRIC:'번개',GRASS:'잎새',ICE:'얼음',PSYCHIC:'염동력',GHOST:'그림자',DARK:'어둠',DRAGON:'용의',FAIRY:'요정',FIGHTING:'격투',FLYING:'회오리',POISON:'독',ROCK:'바위',GROUND:'지진',BUG:'벌레',STEEL:'강철',NORMAL:'파워'};
let G=null,raf=0;

/* ---------- 팀 ---------- */
function toPlayer(u,team,i){const sN=clamp((u.spd-36)/36,0,1),aN=clamp((u.atk-40)/120,0,1),dN=clamp((u.def-40)/80,0,1),t=String((u.types&&u.types[0])||'NORMAL').toUpperCase();
  const R=String(u.r||'C').toUpperCase(),MV=['ph','gd','ms','ut','sp'];let hs=0;for(const c of String(u.key||u.dex||u.n))hs=(hs*31+c.charCodeAt(0))>>>0;/* 같은 포켓몬은 늘 같은 기술 */
  return {u,team,i,n:u.n,gk:i===0,t,mvK:!G.M.plain&&SC.tier.move.includes(R)?MV[hs%5]:null,sup:!G.M.plain&&SC.tier.sup.includes(R),pk:hs>>3&1,sk:u.ult||(u.skills||[])[0]||null,spd:SC.run.base+SC.run.per*sN,shot:.55+.45*aN,tack:.4+.6*dN,ctrl:.4+.6*clamp((u.hp-150)/500,0,1),
    x:0,y:0,vx:0,vy:0,face:2,anim:'idle',ft:0,fi:0,tcd:0,stun:0,slide:0,dod:0,blk:0,dash:null,en:SC.en.max,hx:0,hy:0,z:0,vz:0}}
function pickTeam(units,n){/* 직접 고른 카드가 먼저, 그다음 좋은 카드 순 */const pn=u=>u.pickN??99,a=[...units].filter(Boolean).sort((x,y)=>pn(x)-pn(y)||y.power-x.power).slice(0,n),gk=[...a].sort((x,y)=>(y.def+y.hp/8)-(x.def+x.hp/8))[0];return [gk,...a.filter(u=>u!==gk)].slice(0,n)}
function homeSpots(n){return n<=3?[[-L2+3,0],[-24,-9],[-14,10]]:n<=4?[[-L2+3,0],[-28,-11],[-28,11],[-10,0]]:[[-L2+3,0],[-34,-13],[-34,13],[-18,0],[-9,-17],[-9,17]]}
let lastM=[];function nextMap(){const K=Object.keys(SC.maps).filter(k=>!lastM.includes(k)),k=pickR(K);lastM=[k,...lastM].slice(0,4);return SC.maps[k]}
const supName=p=>TN[p.t]?TN[p.t]+' 슛':'파워 슛',defName=p=>(TN[p.t]||'파워')+' 막기';

/* ---------- 시작 ---------- */
let opening=0,opTok=0;
async function open(o){if(G||opening)return;opening=1;const tk=++opTok;try{const M=SC.modes[o.mode]||SC.modes.tecmo;await B()._loadData();await Promise.all([loadThree(),B()._engines?B()._engines().catch(()=>{}):0]);if(tk!==opTok)return;
  const g={mode:o.mode,M,t:0,left:M.sec,score:[0,0],pl:[],ball:{x:0,y:0,z:0,vx:0,vy:0,vz:0,own:null,last:null,lt:0,rot:0},ctrl:null,input:{x:0,y:0},hold:null,sp:[20,0],state:'wait',st:0,over:false,foeName:o.foeName||'연습 상대',meName:o.meName||'나',
    stat:{shots:[0,0],saves:[0,0],steals:[0,0],passes:[0,0]},think:0,slow:1,freeze:0,shake:0,zoom:0,tags:[],fx:[],trail:[],gh:[],fo:100,sl:1,rec:[],tw:[],rank:o.rank||null,map:SC.maps[o.map]||nextMap(),auto:o.mode==='coach'};
  const a=pickTeam(o.me,M.n),b=pickTeam(o.foe,M.n),hs=homeSpots(M.n);G=g;
  a.forEach((u,i)=>{const p=toPlayer(u,0,i);p.hx=hs[i][0];p.hy=hs[i][1];g.pl.push(p)});b.forEach((u,i)=>{const p=toPlayer(u,1,i);p.hx=-hs[i][0];p.hy=-hs[i][1];g.pl.push(p)});
  buildUI();await R3.init();await Promise.all(g.pl.map(async p=>{p.spr=await B()._sprite(p.u.key);if(G===g)R3.add(p)}));if(G!==g)return;
  if(window.CUPFX&&CUPFX.ready)CUPFX.preload(g.pl.map(p=>({r:'UR',skills:[fxSk(p,'projectile')]})),{},2500).catch(()=>{});
  sfx('_',0);song(1);sfx('el_whistle',.3);if(o.mode==='turn')turnMode(g);else if(o.mode==='pk')pkMode(g);else kickoff(0);g.last=performance.now();loop()}
  catch(e){if(tk===opTok)close();throw e}finally{if(tk===opTok)opening=0}}
/* 너무 오래 걸리면 준비를 버리고 로비로 */
function cancelOpen(){opTok++;opening=0;if(G)close()}
const fxSk=(p,k)=>({id:'soc_'+p.t.toLowerCase(),t:p.t,k,n:supName(p),p:100});
let au=null;function song(on){try{if(au){au.pause();au=null}if(on&&(!B()._sound||B()._sound())){au=new Audio('bgm/'+(G.mode==='turn'||G.mode==='pk'?'3_dojang':'1_dolgyeok')+'.mp3');au.loop=true;au.volume=.26;au.play().catch(()=>{})}}catch(e){}}

function reset(p){p.rz=p.lean=0;p.fo=p.end=p.land=null;p.vx=p.vy=p.stun=p.slide=p.dod=p.blk=p.z=p.vz=0;p.dash=p.mv=p.goTo=null;p.anim='idle'}
function kickoff(team){const b=G.ball;Object.assign(b,{x:0,y:0,z:0,vx:0,vy:0,vz:0,own:null,sup:null,shotBy:null,path:null,passTo:null});G.trail=[];G.gh=[];G.hold=null;G.rec=[];G.acro=G.air=G.chase=G.save=G.dive=null;saveUI();
  for(const p of G.pl){p.x=p.hx;p.y=p.hy;reset(p);p.face=p.team?6:2}
  const k=G.pl.filter(p=>p.team===team&&!p.gk).sort((a,c)=>Math.abs(a.x)-Math.abs(c.x))[0];k.x=team===0?-1.4:1.4;k.y=0;G.kicker=k;
  G.state='kick';G.st=1.3;G.ctrl=team===0?k:nearestMine();banner(G.t<1?(G.M.gold?'먼저 넣으면 승리!':G.map.n):'다시 시작')}

/* ---------- 화면과 입력 ---------- */
function buildUI(){css();new Image().src='ui/kit/pn_small.webp';const d=document.createElement('div');d.id='soc';d.className='m-'+G.mode;const live=['tecmo','golden','fifa','classic'].includes(G.mode);
  const btn=(id,c,t)=>`<button class="sBtn ${c}" id="${id}"><i class="cd"></i><span>${t}</span></button>`;
  d.innerHTML=`<div class="sFld" id="sFld"><canvas class="ov" id="sOv"></canvas></div>
  <div class="sTop"><span class="nm me">${esc(G.meName)}</span><b id="sScore">0 : 0</b><span class="nm foe">${esc(G.foeName)}</span><i id="sClock"></i></div>
  ${G.mode==='pk'||G.M.plain?'':`<div class="sSp"><i id="sSpA"></i></div>`}
  <div class="sBan" id="sBan"></div><div class="sCut" id="sCut"></div><div class="sRep" id="sRep">다시 보기</div><div class="sGa" id="sGa" hidden><i></i><em></em></div><div class="sCmd" id="sCmd" hidden></div>
  <div class="sTim" id="sTim" hidden><div class="bar"><em></em><i id="sTimK"></i></div><p>가운데 노란 칸에서 누르기</p></div>
  ${live?`<div class="joy" id="sJoy"><i id="sKnob"></i></div><div class="btns">${G.M.plain?'':btn('sSk','bSk','기술')}${btn('sDr','bDr','드리블')}${btn('sPass','bPs','패스')}${btn('sShoot','bSh','슛')}</div>`:''}
  ${G.mode==='coach'?`<div class="btns one">${btn('sTap','bSh','슛')}</div>`:''}
  ${live||G.mode==='coach'?`<div class="sSave" id="sSave" hidden><b>어디로 몸을 날릴까요</b><div class="t"><i id="sSvT"></i></div><div class="r"><button class="sBtn" data-c="-1"><span>왼쪽</span></button><button class="sBtn" data-c="0"><span>가운데</span></button><button class="sBtn" data-c="1"><span>오른쪽</span></button></div></div><button class="sGk" id="sGk"></button>`:''}<div class="sAsk" id="sAsk" hidden></div><button class="sX" id="sX">그만하기</button><div class="sRes" id="sRes"></div>`;
  document.body.append(d);
  $('#sX').onclick=()=>{if(G&&!G.over){const b=$('#sX');if(!b.dataset.ok){b.dataset.ok=1;b.textContent=G.rank?'한 번 더 누르면 져요':'한 번 더 누르면 나가요';setTimeout(()=>{b.dataset.ok='';b.textContent='그만하기'},2500);return}if(G.rank){quit();return}}close()};
  if(window.JDZoom)JDZoom.bind(d,{skip:'button,.joy,.btns,.sRes,.dmBt'});
  d.addEventListener('pointerdown',e=>{if(G&&G.state==='replay'&&!e.target.closest('#sX,.dmBt'))G.st=0});
  if(G.mode==='coach')$('#sTap').onpointerdown=e=>{e.preventDefault();G.tap=1};
  if($('#sGk')){const g=$('#sGk'),t=()=>g.textContent='골키퍼 '+(gkMode()==='me'?'직접':'자동');t();g.onclick=()=>{try{localStorage.setItem('jd_soc_gk',gkMode()==='me'?'auto':'me')}catch(e){}t();sfx('el_bpop1',.5);banner(gkMode()==='me'?'슛이 오면 내가 골라 막아요':'골키퍼가 알아서 막아요',1300)};$('#sSave').querySelectorAll('button').forEach(b=>b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();if(G&&G.save&&G.save.t>.12)saveDone(+b.dataset.c)})}
  if(live){const J=$('#sJoy'),K=$('#sKnob');let id=null;const mv=e=>{if(e.pointerId!==id||!G)return;const r=J.getBoundingClientRect(),m=r.width*.36;let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const l=len(dx,dy);if(l>m){dx*=m/l;dy*=m/l}K.style.transform=`translate(${dx}px,${dy}px)`;G.input.x=dx/m;G.input.y=dy/m};
    J.onpointerdown=e=>{e.preventDefault();id=e.pointerId;try{J.setPointerCapture(id)}catch(x){}mv(e)};J.onpointermove=mv;J.onpointerup=J.onpointercancel=e=>{if(e.pointerId!==id)return;id=null;K.style.transform='';if(G)G.input.x=G.input.y=0};
    const H=(el,k)=>{let pid=null;el.onpointerdown=e=>{e.preventDefault();if(pid!=null||G&&G.hold)return;pid=e.pointerId;try{el.setPointerCapture(e.pointerId)}catch(x){}el.classList.add('on');press(k);const h=G&&G.hold;if(h&&h.k===k){const q=$('#soc').getBoundingClientRect();h.id=e.pointerId;h.sx=e.clientX-q.left;h.sy=e.clientY-q.top}};el.onpointermove=e=>{const h=G&&G.hold;if(!h||h.k!==k||h.id!==e.pointerId)return;const q=$('#soc').getBoundingClientRect(),x=e.clientX-q.left-h.sx,y=e.clientY-q.top-h.sy,l=h.pts[h.pts.length-1];if(len(x-l[0],y-l[1])>2.5)h.pts.push([x,y])};const up=ok=>e=>{if(e.pointerId!==pid)return;pid=null;el.classList.remove('on');if(ok)release(k);else if(G&&G.hold&&G.hold.k===k)cancel()};el.onpointerup=up(1);el.onpointercancel=up(0)};H($('#sPass'),'pass');H($('#sShoot'),'shoot');H($('#sDr'),'drib');$('#sSk')&&H($('#sSk'),'skill')}
  JDDemo.mount(d,{rank:!!G.rank,get:()=>G&&G.demo,sfx:k=>sfx(k,.5),set:v=>{if(!G||G.over)return;if(G.demo&&G.dm&&G.dm.h)cancel();G.demo=v?1:0;G.dm=null;G.input.x=G.input.y=0;const K=$('#sKnob');if(K)K.style.transform='';d.querySelectorAll('.sBtn.on').forEach(b=>b.classList.remove('on'));if(v){G.dmUsed=1;G.askD=0;if(G.hold)cancel()}}});
  d.addEventListener('pointerdown',e=>{if(G&&!G.over&&G.state!=='replay'&&!e.target.closest('.sX,.dmBt,.sGk,.sRes')&&!(e.target.tagName==='CANVAS'&&live))JDDemo.hand()},true);
  window.addEventListener('keydown',key);window.addEventListener('keyup',key)}
const KEYS={},KM={z:'pass',x:'shoot',c:'drib',v:'skill'};
function key(e){if(!G)return;const dn=e.type==='keydown';if(dn&&(KM[e.key]||/^Arrow/.test(e.key)))JDDemo.hand();KEYS[e.key]=dn;if(/^Arrow/.test(e.key)){e.preventDefault();if(G.save&&dn&&!e.repeat&&G.save.t>.12)return saveDone({ArrowLeft:-1,ArrowRight:1}[e.key]||0);G.input.x=(KEYS.ArrowRight?1:0)-(KEYS.ArrowLeft?1:0);G.input.y=(KEYS.ArrowDown?1:0)-(KEYS.ArrowUp?1:0)}
  const k=KM[e.key];if(k&&!e.repeat){if(dn)press(k);else release(k)}}
/* 누름: 공이 있으면 패스·슛 게이지가 차기 시작, 공이 없으면 바로 수비 동작 */
function press(k){const g=G,p=g&&g.ctrl;if(!g||g.over||g.state!=='play'||!p||g.freeze>0||g.hold||g.save)return;const has=g.ball.own===p;if(k==='skill'&&g.M.plain)return;if(g.acro)return;
  if(has){if(p.mv)return;if(k==='drib')return dribble(p);if(k!=='skill'){g.hold={k,t:0,pts:[[0,0]]};return}if(k==='skill')return superShot(p,g.input.y)}
  else{if(k==='pass'){g.ctrl=nearestMine(p);sfx('el_bpop1',.35);return}if(k==='shoot'){if(airOK(p)){if(!g.air){g.air={p,lt:g.ball.lt};tag(p,'공중 슛 준비!','#aef4ff');sfx('el_ding1',.35)}return}return tackle(p)}if(k==='drib')return block(p);if(k==='skill')return superDef(p)}}
/* 드리블 단추는 톡 한 번: 좋은 카드는 자기 기술 하나, 나머지는 기본 드리블 */
function dribble(p){if(!p.mvK)return dodge(p,G.input);const a=plan(p,{k:'drib',mv:p.mvK,pts:[[0,0]]});if(a)goMove(p,a)}
/* 취소: 터치가 끊기거나 경기가 끝나면 아무것도 안 나가게 */
function cancel(){if(!G)return;G.hold=null;const e=$('#sCmd');if(e)e.hidden=true}
function release(k){const g=G;if(!g||!g.hold||g.hold.k!==k)return;const h=g.hold;cancel();const p=g.ctrl;if(!p||g.freeze>0||g.over||g.ball.own!==p||g.state!=='play'||p.mv)return;
  /* 클래식: 옛날 축구처럼 누른 만큼 세게 */
  if(g.M.plain){const pw=gaugeP(h);if(k==='pass')doPass(p,g.input,pw);else doShoot(p,pw,Math.abs(g.input.y)>.2?g.input.y:farSide(p));return}
  if(!h.aim&&gesture(h.pts,k).none){if(k==='pass')doPass(p,g.input,.35);else doShoot(p,.6,Math.abs(g.input.y)>.2?g.input.y:farSide(p),.72);return}
  const a=plan(p,h);if(!a)return;if(k==='pass')goPass(p,a);else goShoot(p,a)}

/* ---------- 길게 누르기: 손짓 읽기 → 길 그리기 → 떼면 그대로 ---------- */
const unit=()=>Math.min(innerWidth,innerHeight)/390;
/* 손짓: 끝점, 휜 정도(-+), 뒤로 당겼다 밀기, 동그라미, 지그재그 */
function gesture(pts,k){const u=unit(),Q=[[0,0]];for(const q of pts){const x=q[0]/u,y=q[1]/u,l=Q[Q.length-1];if(len(x-l[0],y-l[1])>=6)Q.push([x,y])}
  const e=Q[Q.length-1],L=len(e[0],e[1]);let P=0,turn=0,pa=null;for(let i=1;i<Q.length;i++){const dx=Q[i][0]-Q[i-1][0],dy=Q[i][1]-Q[i-1][1],a=Math.atan2(dy,dx);P+=len(dx,dy);if(pa!=null){let d=a-pa;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;if(Math.abs(d)<2.4)turn+=d}pa=a}
  let mi=0;for(let i=0;i<Q.length;i++)if(Q[i][0]<Q[mi][0])mi=i;const circle=Math.abs(turn)>4.4&&P>95&&L<P*.42,pull=!circle&&Q[mi][0]<-17&&e[0]-Q[mi][0]>28;
  const s0=pull?Q[mi]:Q[0],cx=e[0]-s0[0],cy=e[1]-s0[1],cl=len(cx,cy)||1;let hi=0,lo=0;for(const q of Q.slice(pull?mi:0)){const d=(-(cy)*(q[0]-s0[0])+cx*(q[1]-s0[1]))/cl;hi=Math.max(hi,d);lo=Math.min(lo,d)}
  /* 위아래로 몇 번 왔다 갔다 했나 */
  let n=0,ex=Q[0][1],sg=0;for(const q of Q){const d=q[1]-ex;if(sg===0){if(Math.abs(d)>13){sg=Math.sign(d);ex=q[1];n=1}}else if(d*sg>0)ex=q[1];else if(d*sg<-13){sg=-sg;ex=q[1];n++}}
  const zig=k==='drib'&&!circle&&!pull&&n>=2&&(hi>7&&lo<-7||L<P*.45),dv=hi>-lo?hi:lo;let bend=cl>24&&!zig&&!circle?clamp(dv/cl,-.55,.55):0;if(Math.abs(bend)<SC.aim.dead)bend=0;return {Q,x:e[0],y:e[1],L,P,none:P<13||L<8&&!circle&&!zig,circle,pull,zig,bend}}
const farSide=p=>{const k=G.pl.find(e=>e.gk&&e.team!==p.team);return (k&&k.y>.3?-1:k&&k.y<-.3?1:p.y>0?-1:1)*.7};
const gaugeP=h=>{const f=SC.gauge.full;if(h.t<f)return h.t/f;const u=((h.t-f)/f)%1.4;return u<.7?1-u*.9:.37+(u-.7)*.9};
const arc=(x0,y0,z0,x1,y1,z1,h,hz)=>{const dx=x1-x0,dy=y1-y0,l=len(dx,dy)||1,nx=-dy/l,ny=dx/l;return q=>{const c=4*q*(1-q);return [x0+dx*q+nx*h*c,y0+dy*q+ny*h*c,z0+(z1-z0)*q+hz*c]}};
const sample=(f,n)=>Array.from({length:n+1},(_,i)=>f(i/n));
const foes=p=>G.pl.filter(e=>e.team!==p.team&&e.stun<=0&&!e.hide);
function plan(p,h){const g=gesture(h.pts,h.k),A=SC.aim,b=G.ball,dir=p.team?-1:1,I=G.input,gh=SC.field.goalHalf;
  if(h.k==='pass'){const M=G.pl.filter(o=>o.team===p.team&&o!==p&&!o.gk);if(!M.length)return null;let o,tx,ty,feet=0;
    if(g.none||g.L<8){o=passTo(p,I,.4);tx=o.x+dir*A.lead+o.vx*.3;ty=o.y+o.vy*.3}
    else{const k=clamp(g.L/A.px,.14,1.25)*A.far;tx=p.x+g.x/g.L*k;ty=p.y+g.y/g.L*k;let bd=1e9;for(const m of M){const d=len(m.x-tx,m.y-ty)+(Math.abs(m.x-tx)>1&&(tx-m.x)*dir<0?3:0);if(d<bd){bd=d;o=m}}if(len(o.x-tx,o.y-ty)<4.6){feet=1;tx=o.x+o.vx*.25;ty=o.y+o.vy*.25}}
    tx=clamp(tx,-L2+3,L2-4);ty=clamp(ty,-W2+2,W2-2);const d=len(tx-b.x,ty-b.y)||1,bl=foes(p).some(e=>{const t=clamp(((e.x-b.x)*(tx-b.x)+(e.y-b.y)*(ty-b.y))/(d*d),0,1);return t>.06&&len(e.x-b.x-(tx-b.x)*t,e.y-b.y-(ty-b.y)*t)<2.1}),lob=g.pull||(!g.bend&&bl&&d>12),hh=clamp(g.bend*d*A.curl.pass,-13,13),hz=lob?clamp(d*A.lobPass,3.4,8):0,rn=len(o.x-tx,o.y-ty),T=clamp(Math.max(d/(lob?25:33),Math.min(rn/(o.spd*1.3),d/13+.3)),.22,1.9);
    return {k:'pass',n:(lob?'띄워 ':g.bend?'감아 ':'')+(feet?'패스':'찔러주기'),c:lob?2:g.bend?1:0,o,feet,tx,ty,h:hh,hz,T,f:arc(b.x,b.y,.1,tx,ty,0,hh,hz)}}
  if(h.k==='shoot'){const pw=gaugeP(h),ty=clamp(g.none?I.y:g.circle?(Math.abs(I.y)>.2?I.y:farSide(p)):g.y/52,-1,1)*gh*.86,gx=dir*(L2+1.2),d=len(gx-b.x,ty-b.y),lob=g.pull,hh=clamp(g.bend*d*A.curl.shot,-9,9),hz=lob?clamp(d*.24,5.5,10):0,v=(lob?27:lerp(SC.shot.min,SC.shot.max,pw)*(g.bend?.9:1))*(.85+.15*p.shot),tz=lob?1.4:lerp(.9,3.4,pw);
    let sf=arc(b.x,b.y,.3,gx,ty,tz,hh,hz),hits=null;if(g.circle){const m=plan(p,{k:'drib',pts:circPts()}),e=arc(m.tx,m.ty,.3,gx,ty,tz,0,0);hits=m.hits;sf=q=>q<.5?m.f(q*2):e(q*2-1)}
    return {k:'shoot',hits,n:g.circle?'돌아서 슛':lob?(g.bend?'감아 로빙슛':'로빙슛'):g.bend?'감아차기':'강슛',c:g.circle?3:lob?2:g.bend?1:0,pw,tx:gx,ty,tz,h:hh,hz,T:d/v,lob,curl:!!g.bend,turn:g.circle,f:sf}}
  /* 드리블: 그은 모양 그대로 달림 */
  let t=h.mv||(g.circle?'ms':g.pull?'sp':g.zig?'gd':'ph'),ux=dir,uy=0;if(g.none){if(len(I.x,I.y)>.3){const l=len(I.x,I.y);ux=I.x/l;uy=I.y/l}}else if(t==='ph'){ux=g.x/g.L;uy=g.y/g.L}else if(t==='sp'||t==='ms'||t==='gd')uy=clamp(g.y/90,-.6,.6);if(!h.mv&&t==='ph'&&ux*dir<-.55)t='ut';{const l=len(ux,uy)||1;ux/=l;uy/=l}
  const [R,T]=A.move[t],nx=-uy,ny=ux,X0=p.x,Y0=p.y,at=(a,c,z)=>[X0+ux*a+nx*c,Y0+uy*a+ny*c,z||0];let f;
  if(t==='ph'){const hh=g.bend*R*1.1;f=q=>at(R*q,hh*4*q*(1-q))}
  else if(t==='gd'){const s=g.Q[1]&&g.Q[Math.min(2,g.Q.length-1)][1]<0?-1:1;f=q=>at(R*q*(.45+.55*q),s*2.7*Math.sin(q*Math.PI*2.5)*(1-q*.35))}
  else if(t==='ms'){const s=g.P&&g.Q.length>3&&((g.Q[2][0]*g.Q[3][1]-g.Q[2][1]*g.Q[3][0])<0)?-1:1;f=q=>{const a=q<.62?q/.62*Math.PI*2:Math.PI*2,m=q<.62?0:(q-.62)/.38;return at(1.9*Math.sin(a)+R*(q*.35+m*.65),s*1.9*(1-Math.cos(a)))}}
  else if(t==='ut'){const s=g.y<0?-1:1;f=q=>{if(q<.4){const a=q/.4*Math.PI;return [X0+dir*2*Math.sin(a),Y0+s*1.7*(1-Math.cos(a)),0]}const m=(q-.4)/.6;return [X0-dir*R*m,Y0+s*3.4+uy*4*m,0]}}
  else f=q=>at(R*q,0);
  const lm=q=>{const a=f(q);a[0]=clamp(a[0],-L2+1,L2-1.5);a[1]=clamp(a[1],-W2+1,W2-1);return a},S=sample(lm,14),end=S[14],hits=foes(p).filter(e=>!e.gk&&(t==='ms'?len(e.x-p.x,e.y-p.y)<5.2||S.some(q=>len(e.x-q[0],e.y-q[1])<2.6):t==='ut'?len(e.x-p.x,e.y-p.y)<7&&!S.slice(7).some(q=>len(e.x-q[0],e.y-q[1])<2.2):t==='gd'?S.some(q=>len(e.x-q[0],e.y-q[1])<3.4):S.some(q=>len(e.x-q[0],e.y-q[1])<(t==='sp'?3:2.4))));
  return {k:'drib',t,n:{ph:'팬텀 드리블',gd:'개다리',ms:'마르세유 턴',ut:'유턴',sp:'사포'}[t],c:['ph','gd','ms','ut','sp'].indexOf(t),f:lm,T,tx:end[0],ty:end[1],hits,ux,uy}}
const circPts=()=>{const u=unit();return [[0,0],...Array.from({length:14},(_,i)=>{const t=i/12*Math.PI*2;return [26*u*Math.sin(t),26*u*(1-Math.cos(t))]})]};
function launch(p,a,x){const b=G.ball;Object.assign(b,{own:null,last:p,lt:G.t,sup:null,passTo:null,shotBy:null},x);b.path={lt:b.lt,f:a.f,T:a.T,t:0};b.vx=(a.tx-b.x)/a.T;b.vy=(a.ty-b.y)/a.T;b.vz=0;b.fx=p.x;b.fy=p.y;b.lobT=a.hz>2.5?b.lt:-1;p.anim='attack';p.fi=0}
function goPass(p,a){const o=a.o;G.stat.passes[p.team]++;launch(p,a,{passTo:o});o.goTo={x:a.tx,y:a.ty};sfx('k2_h1',.45);hit(p.x,p.y,.08);tag(p,a.n+'!','#ffe27a');if(p.team===0&&!G.auto)G.ctrl=o}
function goShoot(p,a){if(a.turn&&!a.done){const m=plan(p,{k:'drib',pts:circPts()});if(m&&goMove(p,m,()=>{const h={k:'shoot',t:SC.gauge.full*Math.min(.999,a.pw),pts:[[0,0]]},I=G.input.y;G.input.y=a.ty/(SC.field.goalHalf*.86);const s=plan(p,h);G.input.y=I;s.done=1;s.n='돌아서 슛';goShoot(p,s)}))return;return}
  const A=SC.gauge,b=G.ball,perf=a.pw>=A.good&&a.pw<=A.best,over=a.pw>A.over&&!a.lob,er=((1-p.shot)*rnd(-3.4,3.4)+(perf?0:rnd(-1.5,1.5)))*(a.curl||a.lob?.75:1),ty=a.ty+er,tz=over?SC.field.goalH+rnd(.8,3):a.tz;
  a={...a,ty,f:arc(b.x,b.y,.3,a.tx,ty,tz,a.h,a.hz),T:a.T/(perf&&!a.lob?SC.shot.perfect:1)};G.stat.shots[p.team]++;addSp(p.team,SC.sp.shot);launch(p,a,{shotBy:p.team,q:a.done?.6:a.curl?(perf?.5:.75):a.lob?.55:perf?.55:a.pw<.35?1.5:1});G.zoom=.5;hit(p.x,p.y,perf?.28:.16);sfx('kh_mid',.65);if(perf){sfx('el_cast2',.4);G.hs=.07}tag(p,over?'너무 세요!':(perf?'완벽한 ':'')+a.n+'!',over?'#ff9a8a':'#ffe27a')}
function goMove(p,a,cb){if(!useEn(p,SC.en.dribble))return false;const w=SC.aim.win+SC.aim.winCtrl*p.ctrl;p.mv={...a,q:0,cb,hits:a.hits.filter(()=>Math.random()<w),miss:0,c0:[p.x,p.y]};p.anim='idle';tag(p,a.n+'!','#ffe27a');sfx('k2_h1',.45);sfx('el_cast2',.25);return true}
function moveStep(p,dt){const m=p.mv,b=G.ball;if(b.own!==p){p.mv=null;p.dod=0;return}m.q=Math.min(1,m.q+dt/m.T);const a=m.f(m.q),x=p.x,y=p.y;p.x=a[0];p.y=a[1];p.dod=.1;const d=Math.max(.001,dt);
  if(m.t==='ms'&&m.q<.62){const t=m.q/.62*Math.PI*4;p.vx=Math.cos(t)*p.spd;p.vy=Math.sin(t)*p.spd}else{p.vx=(p.x-x)/d;p.vy=(p.y-y)/d;const l=len(p.vx,p.vy);if(l>30){p.vx*=30/l;p.vy*=30/l}}
  for(const e of [...m.hits])if(len(e.x-p.x,e.y-p.y)<(m.t==='sp'||m.t==='ph'?3.2:6)){m.hits.splice(m.hits.indexOf(e),1);e.stun=1.15;e.vx=(e.x-p.x)*2.5;e.vy=(e.y-p.y)*2.5;m.won=1;hit(e.x,e.y,.1);sfx('k2_h2',.35);tag(e,'어라?','#cfe4ff')}
  if(!m.miss&&m.q>.35)for(const e of foes(p))if(!e.gk&&!m.hits.includes(e)&&len(e.x-p.x,e.y-p.y)<2.1){m.miss=1;p.dod=0;if(steal(e,.5)){p.mv=null;return}p.dod=.1;break}
  if(m.q>=1){p.mv=null;p.dod=0;if(m.won){addSp(p.team,SC.sp.dodge);tag(p,'제쳤다!','#ffe27a')}const l=len(p.vx,p.vy)||1;p.vx=p.vx/l*p.spd;p.vy=p.vy/l*p.spd;m.cb&&m.cb()}}
/* 묘기 중 공 자리 */
function ballMv(p){const m=p.mv,q=m.q,b=G.ball,l=len(p.vx,p.vy)||1,ux=m.t==='ut'?p.vx/l:m.ux,uy=m.t==='ut'?p.vy/l:m.uy,nx=-uy,ny=ux;let a=1.7,c=0,z=0;if(m.t==='ph'){c=Math.sin(q*Math.PI*3)*1.7}else if(m.t==='gd'){c=Math.sin(q*Math.PI*5+.6)*1.9}else if(m.t==='ms'){const t=Math.min(1,q/.62)*Math.PI*2;a=1.7*Math.cos(t);c=1.7*Math.sin(t)}else if(m.t==='sp'){a=lerp(-1.6,2.4,Math.min(1,q*1.25))+Math.sin(q*Math.PI)*2.2;z=q<.9?Math.sin(q/.9*Math.PI)*6.4:0}
  b.x=p.x+ux*a+nx*c;b.y=p.y+uy*a+ny*c;b.z=Math.max(0,z);b.rot+=.35;b.vx=p.vx;b.vy=p.vy}
const CMD={pass:[['M6 20H34','찔러주기'],['M6 24Q20 2 34 22','감아 패스'],['M22 14H6V22H34','띄우기']],shoot:[['M6 20H34','강슛'],['M6 24Q20 2 34 22','감아차기'],['M22 14H6V22H34','로빙슛'],['M20 32A12 12 0 1 1 30 27','돌아서 슛']]};
function cmdOpen(k){const el=$('#sCmd');el.innerHTML=CMD[k].map(c=>`<span><svg viewBox="0 0 40 40"><path d="${c[0]}" class="o"/><path d="${c[0]}" marker-end="url(#sAr)"/></svg><b>${c[1]}</b></span>`).join('')+'<svg width="0" height="0" style="position:absolute"><defs><marker id="sAr" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:#ffe27a;stroke:none"/></marker></defs></svg>';el.hidden=false}

/* ---------- 동작 ---------- */
const tag=(p,s,c)=>{if(!G.M.plain||/기력|너무/.test(s))G.tags.push({p,s,c:c||'#fff2c4',t:0})};
const addSp=(t,v)=>{if(G.M.plain)return;G.sp[t]=clamp(G.sp[t]+v,0,100)};
function useEn(p,v){if(p.en<v){if(p===G.ctrl)tag(p,'기력이 없어요','#ff9a8a');return false}p.en-=v;return true}
function dodge(p,I){if(p.dod>0||!useEn(p,SC.en.dribble))return;const D=SC.dribble,dir=p.team?-1:1;let x=I.x,y=I.y,l=len(x,y);if(l<.2){x=dir;y=0;l=1}x/=l;y/=l;p.dod=D.t;p.dx=x;p.dy=y;p.vz=7;p.z=.01;const w=x*dir>.5?'돌파!':x*dir<-.4?'돌아서기!':'비키기!';sfx('k2_h1',.4);
  let won=0;for(const e of G.pl)if(e.team!==p.team&&!e.gk&&len(e.x-p.x,e.y-p.y)<D.near&&Math.random()<D.win+.45*p.ctrl){e.stun=.85;won=1}if(won)addSp(p.team,SC.sp.dodge);tag(p,won?'제쳤다!':w,won?'#ffe27a':0)}
function tackle(p){if(p.tcd>0||p.slide>0||!useEn(p,SC.en.tackle))return;const b=G.ball,dx=b.x+b.vx*.12-p.x,dy=b.y+b.vy*.12-p.y,l=len(dx,dy)||1,T=SC.tackle;p.tcd=T.cd;p.slide=T.t;p.hitN=0;p.vx=dx/l*p.spd*T.k;p.vy=dy/l*p.spd*T.k;p.anim='attack';p.fi=0;sfx('kh_light',.35)}
function block(p){if(p.blk>0||!useEn(p,SC.en.block))return;p.blk=SC.block.t;p.vx=p.vy=0;p.anim='attack';p.fi=0;tag(p,'막기!');sfx('land',.3)}
function steal(p,ch){const b=G.ball,o=b.own;if(!o||o.team===p.team||o.gk||o.dod>0)return false;if(Math.random()>ch*(o===G.ctrl&&G.hold?.3:1))return false;G.stat.steals[p.team]++;addSp(p.team,SC.sp.steal);o.stun=.7;o.anim='hurt';o.vx=p.vx*.3;o.vy=p.vy*.3;b.own=p;p.slide=0;b.lt=G.t;G.hold=o===G.ctrl?null:G.hold;hit(b.x,b.y,.16);sfx('k2_h2',.55);tag(p,'뺏었다!','#ffe27a');if(p.team===0)G.ctrl=p;return true}
function hit(x,y,s,z){if(G.M.plain)return;G.shake=Math.max(G.shake,s);R3.burst(x,y,z?1.35:1,z)}
/* 방향키가 가리키는 쪽 + 게이지 세기에 맞는 동료 */
function passTo(p,I,pw){const want=len(I.x,I.y)>.25,dir=p.team?-1:1,ds=lerp(8,SC.pass.reach,pw);let best=null,bs=-1e9;
  for(const o of G.pl){if(o.team!==p.team||o===p||o.gk)continue;const dx=o.x-p.x,dy=o.y-p.y,d=len(dx,dy)||1;let s=-Math.abs(d-ds)*.45+(want?((dx*I.x+dy*I.y)/(d*len(I.x,I.y)))*34:dx*dir*.4);
    if(pw<SC.gauge.lob)for(const e of G.pl){if(e.team===p.team)continue;const t=clamp(((e.x-p.x)*dx+(e.y-p.y)*dy)/(d*d),0,1);if(len(e.x-p.x-dx*t,e.y-p.y-dy*t)<2.2)s-=9}
    if(s>bs){bs=s;best=o}}return best}
function doPass(p,I,pw){const o=passTo(p,I,pw);if(!o)return;const b=G.ball,lob=pw>=SC.gauge.lob,d0=len(o.x-p.x,o.y-p.y),sp=clamp(d0*1.5+6,SC.pass.min,SC.pass.max),tt=d0/sp,tx=clamp(o.x+o.vx*tt*.8,-L2+2,L2-2),ty=clamp(o.y+o.vy*tt*.8,-W2+1,W2-1),dx=tx-p.x,dy=ty-p.y,d=len(dx,dy)||1;
  G.stat.passes[p.team]++;Object.assign(b,{own:null,last:p,lt:G.t,sup:null,shotBy:null,passTo:o});if(lob){const T=clamp(d/24,.6,1.5);b.vx=dx/T;b.vy=dy/T;b.vz=SC.ball.g*T/2;b.fx=p.x;b.fy=p.y;b.lobT=b.lt;tag(p,'띄우기!')}else{b.vx=dx/d*sp*1.12;b.vy=dy/d*sp*1.12;b.vz=0}
  p.anim='attack';p.fi=0;sfx('k2_h1',.4);if(p.team===0&&!G.auto)G.ctrl=o}
function doShoot(p,pw,aim,q){const b=G.ball,dir=p.team?-1:1,gh=SC.field.goalHalf,A=SC.gauge,perf=pw>=A.good&&pw<=A.best,over=pw>A.over;
  const err=(1-p.shot)*rnd(-4,4)+(perf?0:rnd(-2.4,2.4)),ty=clamp((aim||0)*gh*.82,-gh*.86,gh*.86)+err,dx=dir*L2-p.x,dy=ty-p.y,d=len(dx,dy)||1,v=lerp(SC.shot.min,SC.shot.max,pw)*(.85+.15*p.shot)*(perf?SC.shot.perfect:1),T=d/v;
  Object.assign(b,{own:null,last:p,lt:G.t,sup:null,passTo:null,vx:dx/d*v,vy:dy/d*v,shotBy:p.team,q:q||(perf?.55:pw<.35?1.5:1)});const hz=over?SC.field.goalH+rnd(1,4):perf?rnd(1.2,3.6):rnd(.4,3.4);b.z=.3;b.vz=(hz+.5*SC.ball.g*T*T)/T;if(!over)b.vz=Math.min(b.vz,17);
  G.stat.shots[p.team]++;addSp(p.team,SC.sp.shot);p.anim='attack';p.fi=0;G.zoom=.5;hit(p.x,p.y,perf?.28:.14);sfx('kh_mid',.65);if(perf){tag(p,'완벽한 슛!','#ffe27a');sfx('el_cast2',.4);G.hs=.07}else if(over)tag(p,'너무 세요!','#ff9a8a');return ty}
/* 기술: 게이지가 가득 차면. 잠깐 멈추고 카드가 지나간 뒤 속성 공이 날아가며 앞을 막는 상대를 날려 버림 */
function superShot(p,aim,cb){if(!p.sup){if(p===G.ctrl)tag(p,'필살기 슛이 없는 카드예요','#ff9a8a');return false}if(G.sp[p.team]<100){if(p===G.ctrl)tag(p,'기술 게이지를 모아요','#ff9a8a');return false}G.sp[p.team]=0;G.hold=null;p.anim='charge';p.fi=0;
  cutin(p,supName(p),()=>{if(G.ball.own!==p&&!cb)return;const [path,...ks]=SC.sup2.sty[p.t]||SC.sup2.sty.NORMAL;acro(p,ks[p.pk],{sup:1,T:SC.sup2.T,hit:SC.sup2.hit},()=>{
    const dir=p.team?-1:1,b=G.ball,gh=SC.field.goalHalf,ty=clamp(aim||pickR([-1,1])*.7,-1,1)*gh*.75,dx=dir*L2-b.x,dy=ty-b.y,d=len(dx,dy)||1,v=SC.sup.ball;G.stat.shots[p.team]++;G.zoom=.8;hit(b.x,b.y,.5,b.z);sfx('explosion',.5);sfx('k2_'+p.t,.6);if(window.JDFeel)G.hs=JDFeel.stop('ult',G.t);
    if(cb){Object.assign(b,{own:null,last:p,lt:G.t,passTo:null,vx:dx/d*v,vy:dy/d*v,vz:0,sup:p,shotBy:p.team,q:.3});cast(p,dir*L2,ty,d/v,'projectile');return cb(ty,d/v)}
    const T=Math.max(.42,d/v)*SC.sup2.fly,f=supPath(path,b.x,b.y,b.z,dir*(L2+1.2),ty,d);launch(p,{f,T,tx:dir*(L2+1.2),ty,hz:0},{sup:p,shotBy:p.team,q:.3});b.blink=path==='blink';cast(p,dir*L2,ty,T,'projectile',f);G.chase={t:0,T:T/SC.sup2.slow+.5,k:SC.sup2.slow,dir}})});return true}
/* 필살기 공이 가는 길. 공의 진짜 자리와 보이는 자리가 같음(골키퍼도 이 자리로 막음). 끝 1/5 은 늘 골대로 곧게 */
function supPath(k,x0,y0,z0,x1,y1,d){const dx=(x1-x0)/d,dy=(y1-y0)/d,nx=-dy,ny=dx,A=Math.min(1,d/34),P=Math.PI,env=q=>Math.sin(Math.min(1,q/.8)*P);
  return q=>{let c=0,z=lerp(z0,1.7,Math.min(1,q*2));if(k==='zig'){const u=Math.min(1,q/.8)*4,i=u%1;c=(q<.8?(Math.floor(u)%2?1:-1)*(i<.5?i*2:2-i*2):0)*4.6*A}else if(k==='wave')c=Math.sin(Math.min(1,q/.8)*P*2)*4*A;else if(k==='curl')c=env(q)*8*A*(y1>0?-1:1);else if(k==='spiral'){const e=env(q);c=Math.cos(q*P*6)*2.6*e*A;z+=(1+Math.sin(q*P*6))*1.7*e*A}
    else if(k==='low')z=lerp(z0,.25,Math.min(1,q*5))+Math.abs(Math.sin(q*P*5))*.5;else if(k==='drop'){z=q<.8?lerp(z0,1.6,q/.8)+13*A*Math.sin(q/.8*P):1.6}else if(k==='blink'){const u=clamp((q-.36)/.24,0,1),e=u*u*(3-2*u);c=(q<.36?Math.sin(q/.36*P*.5)*-5:lerp(-5,q<.6?5:5*(1-clamp((q-.6)/.22,0,1)),e))*A}
    return [lerp(x0,x1,q)+nx*c,lerp(y0,y1,q)+ny*c,Math.max(.1,z)]}}
/* ---------- 몸을 날려 차기 (오버헤드킥·발리·다이빙 헤딩·회전·내려찍기·날아차기) ----------
   세상은 잠깐 멈추고 그 포켓몬만 움직임. 클래식에서는 멈추지 않고 짧게 */
function airOK(p){const b=G.ball;return !!p&&!b.own&&b.passTo===p&&b.lobT===b.lt&&b.last&&b.last.team===p.team&&p.stun<=0&&len((p.team?-1:1)*L2-p.x,p.y)<SC.air.dist}
/* 예약한 공중볼: 닿는 순간까지 받을 수 있는지 계속 보고, 뺏기거나 빗나가면 취소 */
function airWait(){const a=G.air,b=G.ball,p=a.p;if(b.lt!==a.lt||b.own||b.passTo!==p||p.stun>0||G.ctrl!==p||G.state!=='play'){G.air=null;return}
  const d=len(b.x-p.x,b.y-p.y),fall=b.path?b.path.t/b.path.T>.55:b.vz<0;if(!fall||d>SC.air.meet||b.z>4.6){if(fall&&b.z<.3)G.air=null;return}
  G.air=null;const A=SC.air,dir=p.team?-1:1,dG=len(dir*L2-p.x,p.y),ax=p.x-b.fx,ay=p.y-b.fy,side=Math.abs(ay)>Math.abs(ax)*1.1,k=side&&p.pk?'head':(p.sup||G.M.plain)&&dG<A.over?'over':side?'head':'volley',aim=clamp(Math.abs(G.input.y)>.2?G.input.y:farSide(p),-1,1);
  acro(p,k,{T:A.T[k]*(G.M.plain?.6:1),hit:A.hit[k]},()=>{const gh=SC.field.goalHalf,er=(1-p.shot)*rnd(-2.6,2.6),ty=aim*gh*.82+er,tx=dir*(L2+1.2),D=len(tx-b.x,ty-b.y)||1,tz=k==='head'?rnd(.6,2.6):rnd(1.3,3.7);G.stat.shots[p.team]++;addSp(p.team,SC.sp.shot);
    launch(p,{f:arc(b.x,b.y,b.z,tx,ty,tz,0,k==='over'?.8:0),T:D/A.v[k],tx,ty,hz:0},{shotBy:p.team,q:A.q[k]});G.zoom=.7;hit(b.x,b.y,.4,b.z);sfx('kh_mid',.75);if(!G.M.plain){sfx('kh_heavy',.45);if(window.JDFeel)G.hs=JDFeel.stop('big',G.t);G.chase={t:0,T:1.2,k:.75,dir}}})}
const ACN={over:'오버헤드킥!',volley:'발리슛!',head:'다이빙 헤딩!'};
function acro(p,k,o,cb){const b=G.ball,dir=p.team?-1:1;b.own=null;b.path=null;b.passTo=null;b.lt=G.t;b.vx=b.vy=b.vz=0;p.vx=p.vy=0;p.mv=p.goTo=null;p.dod=0;G.hold=null;G.acro={p,k,...o,t:0,dir,cb,x0:p.x,y0:p.y,b0:[b.x,b.y,b.z]};p.fo=[k==='over'?-dir:dir,0];p.anim=k==='head'||k==='over'?'idle':'charge';p.fi=0;if(!o.sup&&!G.M.plain){G.shout={s:ACN[k],t:0};G.tags=[]}sfx('el_whoosh1',.45)}
/* 자세: q 0~1(h 가 차는 순간) → 높이 z, 앞으로 x, 기울기 r(앞쪽이 +), 공 자리 [앞, 높이] */
const POSE={
  over:(q,h)=>{const u=clamp((q-.16)/(h-.16),0,1),w=clamp((q-h)/(1-h),0,1);return {z:q<h?3.6*Math.sin(u*Math.PI/2):3.6*(1-w*w),x:-.4*u,r:q<h?3.5*u*u:3.5+2.78*w,b:[-.5,5.6]}},
  volley:(q,h)=>{const u=clamp((q-.14)/(h-.14),0,1),w=clamp((q-h)/(1-h),0,1);return {z:q<h?1.5*Math.sin(u*Math.PI/2):1.5*(1-w*w),x:1.1*u+.5*w,r:q<h?-.75*u:-.75*(1-w),b:[1.7,2.5]}},
  head:(q,h)=>{const u=clamp((q-.12)/(h-.12),0,1),w=clamp((q-h)/(1-h),0,1);return {z:q<h?1.7*Math.sin(u*Math.PI/2):1.7*(1-w),x:2.6*u+1.6*w,r:q<h?1.2*u:1.2+.3*Math.sin(w*Math.PI)-(w>.8?1.2*(w-.8)/.2:0),b:[1.6,2.9]}},
  spin:(q,h)=>{const u=clamp(q/h,0,1),w=clamp((q-h)/(1-h),0,1);return {z:q<h?2.4*Math.sin(u*Math.PI*.6):2.28*(1-w*w),x:.7*u,r:0,yaw:u*u*Math.PI*6+w*Math.PI*2,b:[1.6,2.6]}},
  axe:(q,h)=>{const u=clamp(q/h,0,1),w=clamp((q-h)/(1-h),0,1);return {z:q<h?(u<.72?6.4*Math.sin(u/.72*Math.PI/2):6.4*(1-((u-.72)/.28)**2)+.5):.5*(1-w),x:.5*u,r:q<h?(u<.72?-.35*u:-.35+1*(u-.72)/.28):.65*(1-w),b:[1.4,.6]}},
  fly:(q,h)=>{const u=clamp((q-.3)/(h-.3),0,1),w=clamp((q-h)/(1-h),0,1);return {z:q<.3?0:q<h?2*Math.sin(u*Math.PI/2):2*(1-w*w),x:q<.3?-2.6*Math.sin(q/.3*Math.PI/2):lerp(-2.6,1.4,u*u)+1.6*w,r:q<.3?.12:-.95*u*(1-w),b:[2,1.9]}}};
function acroStep(dt){const a=G.acro,p=a.p,b=G.ball;if(G.over||G.state==='kick'||G.state==='wait'){acroEnd(p);G.acro=null;return}
  /* 클래식: 준비하는 사이에 뺏기면 못 참 */if(!a.done&&b.own&&b.own!==p){acroEnd(p);G.acro=null;return}
  let q0=a.t/a.T;/* 필살기는 차기 직전에 뜸을 들임 */if(a.sup&&!a.done&&q0>a.hit-.05&&!a.held){a.held=1;a.hold=window.JDFeel?JDFeel.pre(G,G.t):.2;if(a.hold>0)song2(.05)}if(a.hold>0){a.hold-=dt;dt*=.12;if(a.hold<=0)song2(.26)}
  a.t+=dt;if(!G.M.plain){G.t+=dt;if(!G.noRec)record()}const q=Math.min(1,a.t/a.T),o=POSE[a.k](q,a.hit);p.z=o.z;p.vz=0;p.x=clamp(a.x0+o.x*a.dir,-L2+1,L2-1.2);p.y=a.y0;p.rz=o.r;if(o.yaw!=null){const y=o.yaw;p.fo=[Math.cos(y)*a.dir,Math.sin(y)]}
  if(!a.done){const e=clamp(q/a.hit,0,1),k=e*e*(3-2*e);b.x=lerp(a.b0[0],a.x0+(o.x+o.b[0])*a.dir,k);b.y=lerp(a.b0[1],a.y0+.1,k);b.z=lerp(a.b0[2],o.b[1],k)+Math.sin(e*Math.PI)*(a.k==='over'?1.6:a.k==='axe'?0:.5);b.rot+=dt*8;
    if(q>=a.hit){a.done=1;p.anim='attack';p.fi=0;a.cb();if(!G)return;if(!G.M.plain&&G.acro===a){/* 공은 바로 날아가고, 몸은 뒤에서 마저 내려옴 */G.acro=null;p.land={k:a.k,t:a.t,T:a.T,h:a.hit,dir:a.dir,x0:a.x0};return}}}
  if(q>=1){acroEnd(p);G.acro=null}}
function landStep(p,dt){const a=p.land;a.t+=dt;const q=Math.min(1,a.t/a.T),o=POSE[a.k](q,a.h);p.z=o.z;p.vz=0;p.rz=o.r;p.x=clamp(a.x0+o.x*a.dir,-L2+1,L2-1.2);if(o.yaw!=null)p.fo=[Math.cos(o.yaw)*a.dir,Math.sin(o.yaw)];if(q>=1||G.state==='kick'){p.land=null;acroEnd(p);sfx('land',.25)}}
function acroEnd(p){p.rz=0;p.fo=null;p.z=p.vz=0;p.land=null;p.vx=p.vy=0;if(p.anim==='charge')p.anim='idle'}
/* ---------- 골키퍼 직접 막기 ---------- */
const gkMode=()=>{try{return localStorage.getItem('jd_soc_gk')==='auto'?'auto':'me'}catch(e){return 'me'}};
const autoSave=(gk,b)=>clamp(b.sup?SC.sup.save*(.6+gk.tack*.6):SC.gk.save*(.55+gk.tack*.5)*(b.q||1)*(G.lastT||1),0,1);
/* 골대 안으로 들어올 슛인가: 남은 초를 돌려줌, 아니면 0 */
function onTarget(b){const gx=-L2,F=SC.field,ok=(y,z)=>Math.abs(y)<F.goalHalf-.2&&z<F.goalH-.2;if(b.path){const m=b.path,q0=m.t/m.T;for(let i=1;i<=24;i++){const q=q0+(1-q0)*i/24,a=m.f(q);if(a[0]<=gx+.3)return ok(a[1],a[2])?(q-q0)*m.T:0}return 0}
  if(b.vx>-8)return 0;const t=(gx-b.x)/b.vx;return ok(b.y+b.vy*t,b.sup?1.4:Math.max(0,b.z+b.vz*t-.5*SC.ball.g*t*t))?t:0}
function saveWatch(){const b=G.ball;if(G.dive&&G.dive.t>G.dive.T+.12&&b.svAt!==b.lt&&b.shotBy===1&&!b.own){const p=G.dive.p;G.dive=null;p.z=p.lean=0;p.fo=null}/* 튕긴 공을 바로 또 차도 물음 */if(G.save||G.dive||G.auto&&G.mode!=='coach'||G.acro||b.shotBy!==1||b.own||b.svAt===b.lt||b.x>0||G.svNext>performance.now()||gkMode()!=='me')return;const gk=G.pl.find(p=>p.gk&&!p.team);if(!gk||gk.stun>0||gk.land)return;const t=onTarget(b);if(!t||t>SC.save.at)return;
  b.svAt=b.lt;G.save={gk,t:0,left:t,w:pickR([-1,0,1])};G.hold=null;G.hs=0;G.chase=null;const c=$('#sCmd');if(c)c.hidden=true;R3.snap=1;$('#sSave').hidden=false;$('#soc').classList.add('sv');sfx('el_drama3',.4);sfx('el_ding1',.4);if(au)au.volume=.08;try{navigator.vibrate&&navigator.vibrate(20)}catch(e){}}
function saveUI(){const e=$('#sSave');if(e)e.hidden=true;const s=$('#soc');s&&s.classList.remove('sv');if(au)au.volume=.26}
/* c: -1 왼쪽, 0 가운데, 1 오른쪽, null 시간이 다 됨(자동) */
function saveDone(c){const S=G.save;if(!S)return;G.save=null;saveUI();G.svNext=performance.now()+SC.save.gap*1000;/* 튕긴 공을 또 차도 연달아 묻지 않게 */const b=G.ball,gk=S.gk,V=SC.save,p=autoSave(gk,b),hitP=V.hit[b.sup?1:0],auto=c==null,w=S.w;if(auto)c=Math.random()<.5?w:pickR([-1,0,1]);const right=c===w,ok=Math.random()<(auto?p:right?hitP:clamp((3*p-hitP)/2,V.low,p>V.easy?V.wrongEasy:V.wrong));G.lastT=0;
  /* 공은 정해 둔 랜덤 쪽으로. 필살기 그림도 같은 길을 따라감 */
  const ty=w*V.y+rnd(-.5,.5),tz=rnd(.9,3.1),x0=b.x,y0=b.y,z0=b.z,x1=-L2-1.2,nf=q=>[lerp(x0,x1,q),lerp(y0,ty,q),Math.max(.1,lerp(z0,tz,q)+.7*Math.sin(q*Math.PI))];
  if(b.path){const m=b.path,q0=Math.min(.98,m.t/m.T),of=m.f,F=q=>q<q0?of(q):nf((q-q0)/(1-q0));for(const f of G.fx)if(f.path===of){f.path=F;f.y1=ty}m.f=F;S.T=(1-q0)*m.T}else{S.T=Math.max(.3,S.left);b.path={lt:b.lt,f:nf,T:S.T,t:0}}
  b.blink=0;b.force=ok?1:0;b.forceAt=b.lt;const gy=right?ty:ok?ty*.72:c*V.y;G.dive={p:gk,c:right||!ok?c:w,x0:gk.x,y0:gk.y,y1:gy,t:0,T:Math.max(.2,S.T*.9),right,ok};gk.anim='attack';gk.fi=0;gk.vx=gk.vy=0;gk.mv=gk.goTo=null;sfx('el_whoosh1',.5);if(!auto&&right)G.shout={s:'읽었다!',t:0}}
/* 몸 날리기 */
function diveStep(dt){const d=G.dive,p=d.p,b=G.ball;d.t+=dt;const q=Math.min(1,d.t/d.T),e=eo(q);if(p.stun>0){G.dive=null;p.rz=0;p.fo=null;R3.snap=1;return}p.x=lerp(d.x0,-L2+1.5,e);p.y=lerp(d.y0,d.y1,e);p.z=(d.c?1.3:.7)*Math.sin(Math.min(1,q)*Math.PI*.8);p.vz=0;p.fo=[1,0];p.lean=d.c*1.15*e;
  if(d.t>d.T+.55||b.own===p&&d.t>d.T+.25){G.dive=null;p.z=p.lean=0;p.fo=null;p.vx=p.vy=0;if(G.state==='play')R3.snap=1}}
const song2=v=>{if(au)au.volume=v};
function superDef(p){if(G.sp[p.team]<100){if(p===G.ctrl)tag(p,'기술 게이지를 모아요','#ff9a8a');return}G.sp[p.team]=0;const o=G.ball.own;cutin(p,defName(p),()=>{p.dash={t:.7,o};p.anim='attack';p.fi=0})}
function defHit(p){p.dash=null;const b=G.ball;cast(p,b.x,b.y,.12,'melee');hit(p.x,p.y,.55);sfx('explosion',.45);for(const e of G.pl)if(e.team!==p.team&&!e.gk&&len(e.x-p.x,e.y-p.y)<SC.sup.wave){const l=len(e.x-p.x,e.y-p.y)||1;e.stun=1.5;e.vx=(e.x-p.x)/l*16;e.vy=(e.y-p.y)/l*16;e.vz=9;e.z=.01;e.anim='hurt'}
  if(!(b.own&&b.own.gk)){b.own=p;b.sup=null;b.shotBy=null;b.vx=b.vy=b.vz=b.z=0;G.stat.steals[p.team]++;if(p.team===0)G.ctrl=p}}
function cast(p,x,y,ht,k,path){if(G.M.plain||!(window.CUPFX&&CUPFX.ready))return;const q=CUPFX.pick(fxSk(p,k),'UR');if(q)/* 길을 따라가는 것: 이펙트가 날아가는 시간(.44초)을 공이 날아가는 시간에 맞춤 */G.fx.push({path,rate:path?.44/ht:0,q,lv:k==='melee'?2:3,clv:p.u.lv|0,ht:path?.44:Math.max(.12,ht),t:0,x0:path?G.ball.x:p.x,y0:path?G.ball.y:p.y,x1:x,y1:y,dir:x>=p.x?1:-1})}
function cutin(p,name,cb){const el=$('#sCut'),c=TC[p.t]||'#e0d0b0',g=G;g.freeze=.95;g.fcb=cb;g.zoomP=p;el.innerHTML=`<div class="bd ${p.team?'foe':''}" style="--c:${c}">${P().ci(p.u.id)}<b>${esc(name)}</b><small>${esc(p.n)}</small></div>`;P().paint(el);sfx('el_grand1',.5);sfx('el_ding1',.4)}

/* ---------- 경기 ---------- */
function loop(){raf=requestAnimationFrame(loop);if(!G)return;const now=performance.now(),dt=Math.min(.05,(now-G.last)/1000);G.last=now;if(G.rank&&!G.over&&R3.r&&R3.r.getContext().isContextLost()){const k=G.rank;G.rank=null;close();k.void();k.back();return}if(G.rank&&!G.rank.on&&G.state==='play'&&!(window.JDZTut&&JDZTut.need)){G.rank.on=1;G.rank.live()}try{tick(window.JDZTut?JDZTut.step(dt,'#soc',G.state==='play'&&!(G.freeze>0)&&!G.over):dt);if(G)G.bad=0}catch(e){(window.__socErr=window.__socErr||[]).push(String(e));if(G&&(G.bad=(G.bad||0)+1)>30){const k=G.rank;close();if(k&&k.id){k.void();k.back()}}}}
function tick(dt){if(!G)return;let k=G.slow;if(G.freeze>0){G.freeze-=dt;k=0;if(G.freeze<=0){$('#sCut').innerHTML='';G.zoomP=null;const f=G.fcb;G.fcb=null;f&&f()}}if(G&&G.M.plain)G.hs=G.zoom=0;if(G&&G.save&&!(G.freeze>0)){G.save.t+=dt;const e=$('#sSvT');if(e)e.style.width=clamp(1-G.save.t/SC.save.T,0,1)*100+'%';if(G.demo&&G.save.t>.45&&G.save.pk==null){const c=G.save.pk=pickR([-1,0,1]);JDDemo.say('한쪽을 골라 몸을 날려요',900,1);JDDemo.press($('#sSave [data-c="'+c+'"]'))}if(G.demo&&G.save.t>.85)saveDone(G.save.pk);else if(G.save.t>=SC.save.T)saveDone(null);else k*=SC.save.slow}if(G&&G.hs>0){G.hs-=dt;k*=.08}
  if(G&&G.acro&&!(G.freeze>0)){acroStep(dt*(k>0?k/G.slow:0));if(!G)return;if(G.acro&&!G.M.plain)k=0}if(G&&G.chase){const c=G.chase,b=G.ball;c.t+=dt;if(b.own||b.shotBy==null&&!b.sup||G.state!=='play'||c.t>c.T)G.chase=null;else k*=c.k}
  if(G){const on=G.hold&&G.hold.aim&&G.fo>0&&G.state==='play';G.sl+=((on?SC.aim.slow:1)-G.sl)*Math.min(1,dt*(on?22:9));if(G.state==='play')k*=G.sl}
  if(!G)return;for(const t of G.tags)t.t+=dt;G.tags=G.tags.filter(t=>t.t<1);if(k>0)step(dt*k,dt);if(!G)return;R3.render(dt);hud()}
function step(dt,rdt){if(G.over)return;G.t+=dt;for(const f of G.fx)f.t+=dt*(f.rate&&f.t<f.ht?f.rate:1);for(const p of G.pl){if((p.z>0||p.vz>0)&&!p.land&&!(G.acro&&G.acro.p===p)){p.z+=p.vz*dt;p.vz-=SC.ball.g*dt;if(p.z<=0){p.z=0;p.vz=0}}}
  if(G.tw.length){for(const w of [...G.tw]){w.t+=dt;const q=clamp(w.t/w.d,0,1),e=w.e?w.e(q):q;for(const k in w.to)w.o[k]=lerp(w.a[k],w.to[k],e);if(w.up)w.up(q);if(w.o.team!=null){w.o.vx=(w.to.x-w.a.x)/w.d||0;w.o.vy=(w.to.y-w.a.y)/w.d||0}if(q>=1){G.tw.splice(G.tw.indexOf(w),1);if(w.o.team!=null)w.o.vx=w.o.vy=0;w.r()}}}
  if(G.timing){timingStep(rdt);return}
  if(G.state==='script'){for(const p of G.pl)if(p.land)landStep(p,dt);if(G.ball.own)moveBall(dt);trail();if(!G.noRec)record();return}
  if(G.state==='replay'){replayStep(rdt);return}
  if(G.state==='wait')return;
  if(G.state==='kick'){G.st-=dt;if(G.st>0)return;G.state='play';G.ball.own=G.kicker}
  if(G.state==='goal'){G.st-=dt;if(G.dive)diveStep(dt);for(const p of G.pl)if(p.land)landStep(p,dt);record();moveBall(dt);for(const p of G.pl){p.vx*=.92;p.vy*=.92;p.x+=p.vx*dt;p.y+=p.vy*dt}if(G.st<=0){if(G.lastGoal===0&&G.rec.length>20&&!G.auto)startReplay(()=>after());else after()}return}
  if(G.state==='play'){G.left-=dt;if(G.left<=0){G.left=0;if((G.M.gold||G.rank)&&G.score[0]===G.score[1]&&!G.ext){G.ext=1;G.left=G.rank?SC.rankExt:60;banner(G.rank?'연장전! 먼저 넣으면 승리':'연장전!',1500)}else return end()}}
  addSp(0,SC.sp.sec*dt);addSp(1,SC.sp.sec*dt*.4);const b=G.ball;
  if(!G.auto){if(b.own&&b.own.team===0&&!b.own.gk)G.ctrl=b.own;else if(!G.ctrl||(!(b.passTo&&b.passTo===G.ctrl)&&dist2(G.ctrl,b)>18*18))G.ctrl=nearestMine()}
  if(G.demo&&!G.auto)bot(dt,rdt);
  if(!(G.hold&&G.hold.aim))G.fo=Math.min(100,G.fo+SC.aim.back*dt);
  if(G.hold){const h=G.hold;if(b.own!==G.ctrl||G.ctrl.mv){G.hold=null;$('#sCmd').hidden=true}else{h.t+=rdt;if(!h.aim&&!G.M.plain&&h.t>SC.aim.wait){h.aim=1;cmdOpen(h.k);sfx('el_ding1',.3);try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}}if(h.aim)G.fo=Math.max(0,G.fo-SC.aim.use*rdt);if(h.t>SC.aim.max)release(h.k)}}
  G.think-=dt;const th=G.think<=0;if(th)G.think=SC.ai.think;
  for(const p of G.pl){if(p.land){landStep(p,dt);continue}p.en=Math.min(SC.en.max,p.en+SC.en.back*dt);p.tcd=Math.max(0,p.tcd-dt);if(p.stun>0){p.mv=null;p.dod=0;p.stun-=dt;p.vx*=1-3*dt;p.vy*=1-3*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;lim(p);continue}
    if(G.dive&&G.dive.p===p){diveStep(dt);continue}if(G.acro&&G.acro.p===p)continue;if(p.mv){moveStep(p,dt);continue}
    if(p.dash){const o=G.ball;p.dash.t-=dt;const dx=o.x-p.x,dy=o.y-p.y,l=len(dx,dy)||1,v=p.spd*SC.sup.dash;p.vx=dx/l*v;p.vy=dy/l*v;p.x+=p.vx*dt;p.y+=p.vy*dt;if(l<2.4||p.dash.t<=0)defHit(p);continue}
    if(p.slide>0){p.slide-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-1.4*dt;p.vy*=1-1.4*dt;lim(p);if(!p.hitN&&len(b.x-p.x,b.y-p.y)<SC.tackle.reach&&b.z<2){p.hitN=1;if(b.own){if(!steal(p,SC.tackle.win*(.55+.6*p.tack)))p.stun=0}else if(b.last!==p&&!b.sup){b.own=p;b.shotBy=null}}if(p.slide<=0)p.stun=p.hitN&&b.own===p?0:.38;continue}
    if(p.blk>0){p.blk-=dt;p.vx=p.vy=0;if(b.own&&b.own.team!==p.team&&dist2(p,b)<5.5&&!p.bk){p.bk=1;steal(p,.5)}else if(!b.own&&b.last&&b.last.team!==p.team&&dist2(p,b)<SC.block.r**2&&b.z<4&&!p.bk){p.bk=1;if(Math.random()<(b.sup?.2:SC.block.win)){b.own=p;b.sup=b.shotBy=null;b.vx=b.vy=b.vz=b.z=0;G.fx=[];tag(p,'막았다!','#ffe27a');addSp(p.team,SC.sp.steal);sfx('og11_thud',.5);hit(p.x,p.y,.2)}}if(p.blk<=0)p.bk=0;continue}
    if(p.dod>0){p.dod-=dt;const v=p.spd*SC.dribble.k;p.vx=p.dx*v;p.vy=p.dy*v;p.x+=p.vx*dt;p.y+=p.vy*dt;lim(p);continue}
    if(p===G.ctrl&&!G.auto)human(p,dt);else ai(p,dt,th);lim(p)}
  sep();if(G.air)airWait();saveWatch();if(!(G.acro&&G.M.plain&&!G.acro.done))moveBall(dt);if(!G)return;
  /* 필살 슛이 지나가며 앞을 막는 선수를 날림 */
  if(b.sup)for(const e of G.pl)if(e.team!==b.sup.team&&!e.gk&&e.stun<=0&&e.blk<=0&&dist2(e,b)<SC.sup.knock**2){e.stun=1.3;e.vx=b.vx*.3;e.vy=b.vy*.3+rnd(-6,6);e.vz=5;e.z=.01;e.anim='hurt';if(window.JDFeel)JDFeel.end(e,b.sup.t,b.vx>0?1:-1,1);hit(e.x,e.y,.3);sfx('k2_h2',.5)}
  if(G.state==='play'&&!b.own&&b.z<2.4&&!b.sup&&!(G.acro&&!G.acro.done)){let best=null,bd=1e9;for(const p of G.pl){if(p.stun>0||p.slide>0)continue;const d=dist2(p,b);if(d<SC.ball.ctrl**2&&d<bd&&!(b.last===p&&G.t-b.lt<.3)){bd=d;best=p}}
    if(best){const fast=len(b.vx,b.vy);if(best.gk?b.shotBy==null||fast<14:fast<24||b.passTo===best||Math.random()<.12+best.ctrl*.25){if(b.last&&b.last.team===best.team&&b.passTo===best)addSp(best.team,SC.sp.pass);b.own=best;b.vx=b.vy=b.vz=b.z=0;b.shotBy=b.passTo=null;best.hold=0}}}
  if(!G.auto&&!G.demo&&b.own&&b.own===G.ctrl&&!G.tip&&G.t>2.2){G.tip=1;let n=0;try{n=+localStorage.jd_soc_tip||0;localStorage.jd_soc_tip=n+1}catch(e){}if(n<4&&!G.M.plain)banner(n%2?'띄운 공이 올 때 슛을 누르면 공중 슛!':'패스나 슛을 꾹 누르고 그어 보세요',2200)}
  trail();record()}
function lim(p){p.x=clamp(p.x,-L2-1,L2+1);p.y=clamp(p.y,-W2,W2)}
function trail(){if(G.M.plain)return;const b=G.ball;if(!b.own&&len(b.vx,b.vy)>20)G.trail.push({x:b.x,y:b.y,z:b.z,r:b.rot});else if(G.trail.length)G.trail.shift();if(G.trail.length>(b.sup?12:8))G.trail.shift()}
/* ---------- 시범 ---------- 아이와 똑같이 조이스틱과 단추로만 함 (press·release 를 그대로 씀) */
const BOT={act:[.26,.5],see:.32,shoot:26,near:5.2,tackle:4.4};
function bot(dt,rdt){const g=G,p=g.ctrl,b=g.ball,I=g.input,D=g.dm||(g.dm={t:.5});if(!p)return;const knob=()=>{const J=$('#sJoy'),K=$('#sKnob');if(J&&K){const m=J.clientWidth*.36;K.style.transform=`translate(${I.x*m}px,${I.y*m}px)`}};
  /* 꾹 누르고 긋는 중 */
  if(D.h){const h=D.h;if(!g.hold||g.hold.k!==h.k){h.el&&h.el.classList.remove('on');D.h=null;JDDemo.lift();return}h.t+=rdt;const u=clamp((h.t-.3)/.45,0,1),e=u*u*(3-2*u),x=h.x*e,y=h.y*e+h.c*4*e*(1-e),q=g.hold.pts[g.hold.pts.length-1];if(len(x-q[0],y-q[1])>2.5)g.hold.pts.push([x,y]);JDDemo.drag(h.cx+x,h.cy+y);if(h.t>=h.T){D.h=null;h.el&&h.el.classList.remove('on');JDDemo.lift();release(h.k);D.t=.5}return}
  /* 눌러 보여 주고 나서 진짜로 누름 */
  if(D.q){const q=D.q;q.t-=rdt;if(q.t<=0){D.q=null;if(q.ok())q.fn();D.t=rnd(...BOT.act)}}
  const has=b.own===p,dG=len(L2-p.x,p.y),F=foes(p).filter(e=>!e.gk),fr=F.map(e=>[len(e.x-p.x,e.y-p.y),e]).sort((a,c)=>a[0]-c[0]);let tx,ty;
  if(has){const bl=F.find(e=>e.x>p.x&&e.x-p.x<8&&Math.abs(e.y-p.y)<3.4);tx=L2;ty=clamp(p.y*.6,-9,9);if(bl){tx=p.x+5;ty=p.y+(p.y>bl.y?8:-8)}}
  else{const v=b.own?.25:b.passTo===p?.1:.35;tx=b.x+b.vx*v;ty=b.y+b.vy*v;if(b.own&&b.own.team===0){tx=clamp(b.x+9,-L2+8,L2-8);ty=p.hy*1.15}}
  const dx=tx-p.x,dy=ty-p.y,l=len(dx,dy);if(l>.6){const k=Math.min(1,dt*10);I.x+=(dx/l-I.x)*k;I.y+=(dy/l-I.y)*k}else I.x=I.y=0;knob();
  D.t-=dt;if(D.t>0||D.q||g.hold||g.acro||p.mv||p.dod>0||g.save||g.freeze>0)return;D.t=.14;
  const btn=(k,id,why,ok)=>{const el=$(id);JDDemo.press(el);el&&el.classList.add('on');JDDemo.say(why);D.q={t:BOT.see,ok:()=>{el&&el.classList.remove('on');return G===g&&g.demo&&g.ctrl===p&&ok()},fn:()=>press(k)}};
  const hold=(k,id,why,x,y,c,T)=>{const el=$(id);if(!el)return;press(k);if(!g.hold)return;const r=el.getBoundingClientRect();el.classList.add('on');JDDemo.say(why);D.h={k,el,t:0,T,x,y,c,cx:r.left+r.width/2,cy:r.top+r.height/2};JDDemo.drag(D.h.cx,D.h.cy)};
  const mine=()=>b.own===p,U=unit(),near=fr.length&&fr[0][0]<BOT.near;
  if(has){
    if(p.sup&&!g.M.plain&&g.sp[0]>=100&&dG<44)return btn('skill','#sSk','게이지가 꽉! 기술 슛!',mine);
    if(dG<BOT.shoot){const y=farSide(p)>0?1:-1;I.y=y*.8;if(g.M.plain)return hold('shoot','#sShoot','골대가 가깝다, 슛!',0,0,0,SC.gauge.full*rnd(.45,.95));return hold('shoot','#sShoot',Math.random()<.5?'꾹 누르고 구석으로 슛!':'골키퍼 반대쪽으로 슛!',26*U,y*34*U,Math.random()<.4?-y*12*U:0,rnd(.8,1.05))}
    const far=dG>30&&D.t0!==p&&Math.random()<.16;/* 멀면 가끔 앞 친구에게 */if(near||far){const can=near&&p.en>=SC.en.dribble,M=g.pl.filter(o=>!o.team&&o!==p&&!o.gk&&o.x>p.x-4&&!F.some(e=>len(e.x-o.x,e.y-o.y)<4)).sort((a,c)=>c.x-a.x)[0];
      if(M&&(near||M.x>p.x+5)&&(!can||Math.random()<.55)){D.t0=M;const x=M.x+3-p.x,y=M.y-p.y,d=len(x,y)||1,k=clamp(d/SC.aim.far,.2,1.1)*SC.aim.px*U;if(g.M.plain){I.x=x/d;I.y=y/d;return hold('pass','#sPass','빈 친구에게 패스!',0,0,0,.3)}return hold('pass','#sPass','꾹 눌러 빈 친구에게!',x/d*k,y/d*k,0,.95)}
      if(can)return btn('drib','#sDr','앞이 막혔다, 드리블!',mine)}
    return}
  if(airOK(p)&&!g.air)return btn('shoot','#sShoot','뜬 공은 공중 슛!',()=>airOK(p));
  const o=b.own;if(o&&o.team===1&&!o.gk){const d=len(o.x-p.x,o.y-p.y);if(!g.M.plain&&g.sp[0]>=100&&d<13&&b.x<-6&&!g.pl.some(q=>!q.team&&q.sup))return btn('skill','#sSk','기술로 공을 뺏어요!',()=>b.own&&b.own.team===1);
    if(d<BOT.tackle&&p.tcd<=0&&p.en>=SC.en.tackle&&Math.random()<.5)return btn('shoot','#sShoot','가까우면 태클!',()=>b.own&&b.own.team===1);if(d>16){const n=g.pl.filter(q=>!q.team&&!q.gk&&q!==p).sort((a,c)=>dist2(a,b)-dist2(c,b))[0];if(n&&len(n.x-b.x,n.y-b.y)<d-6)return btn('pass','#sPass','가까운 친구로 바꿔요',()=>!mine())}}}
function human(p,dt){{const b=G.ball;if(p.goTo){if(b.path&&b.passTo===p){const dx=p.goTo.x-p.x,dy=p.goTo.y-p.y,l=len(dx,dy);if(l>.8){const v=Math.min(p.spd*1.35,l*8);p.vx+=(dx/l*v-p.vx)*Math.min(1,dt*13);p.vy+=(dy/l*v-p.vy)*Math.min(1,dt*13)}else{p.vx*=.8;p.vy*=.8}p.x+=p.vx*dt;p.y+=p.vy*dt;return}p.goTo=null}}
  const I=G.input,m=len(I.x,I.y),has=G.ball.own===p,sp=p.spd*(has?(G.hold?SC.run.hold:SC.run.ball):1.04);if(m>.15){const k=Math.min(1,m*1.25);p.vx+=(I.x/m*sp*k-p.vx)*Math.min(1,dt*11);p.vy+=(I.y/m*sp*k-p.vy)*Math.min(1,dt*11)}else{const b=G.ball;if(b.passTo===p&&!b.own){const dx=b.x-p.x,dy=b.y-p.y,l=len(dx,dy)||1;p.vx+=(dx/l*sp*.8-p.vx)*Math.min(1,dt*8);p.vy+=(dy/l*sp*.8-p.vy)*Math.min(1,dt*8)}else{p.vx*=1-8*dt;p.vy*=1-8*dt}}p.x+=p.vx*dt;p.y+=p.vy*dt}
function ai(p,dt,th){const b=G.ball,me=p.team,dir=me?-1:1,gx=-dir*L2;let tx=p.hx,ty=p.hy,sp=p.spd*(me?SC.ai.spd:.96);const mine=b.own&&b.own.team===me,theirs=b.own&&b.own.team!==me;
  if(p.gk){if(b.own===p){p.hold=(p.hold||0)+dt;p.vx*=.8;p.vy*=.8;if(p.hold>.8){p.hold=0;doPass(p,{x:dir,y:rnd(-.6,.6)},rnd(.3,.9))}return}
    tx=gx+dir*clamp(1.6+Math.abs(b.x-gx)*.05,1.6,5);ty=clamp(b.y*.32,-SC.field.goalHalf+1,SC.field.goalHalf-1);if(!b.own&&b.shotBy!=null&&b.shotBy!==me){ty=clamp(predictY(b,gx),-SC.field.goalHalf-.5,SC.field.goalHalf+.5);sp*=1.25}else if(!b.own&&dist2(p,b)<100&&len(b.vx,b.vy)<12){tx=b.x;ty=b.y}}
  else if(b.own===p){tx=-gx;ty=clamp(p.y*.6,-9,9);sp*=SC.run.ball;const bl=G.pl.find(o=>o.team!==me&&!o.gk&&(o.x-p.x)*dir>0&&(o.x-p.x)*dir<8&&Math.abs(o.y-p.y)<3.4&&o.stun<=0);if(bl){ty=p.y+(p.y>bl.y?8:-8);tx=p.x+dir*5}
    if(th){const dG=len(-gx-p.x,p.y),near=G.pl.filter(o=>o.team!==me&&!o.gk&&o.stun<=0&&dist2(o,p)<SC.ai.press**2).length;
      if(p.sup&&G.sp[me]>=100&&dG<46&&(!G.auto||me===1||1)){return void superShot(p,rnd(-1,1))}
      if(dG<SC.ai.range&&Math.random()<(dG<17?.45:SC.ai.shoot)){if(G.mode==='coach'&&me===0)return startTiming(p);return void doShoot(p,rnd(...SC.ai.pow),rnd(-1,1))}
      if(near&&p.en>40&&Math.random()<.1)return void dodge(p,{x:dir,y:rnd(-1,1)});if(near&&Math.random()<.2)return void doPass(p,{x:dir,y:rnd(-.8,.8)},rnd(.2,.75))}}
  else if(mine){tx=clamp(b.x+dir*(9+p.i*4),-L2+8,L2-8);ty=p.hy*1.15+(p.i%2?3:-3)}
  else{const ch=G.pl.filter(o=>o.team===me&&!o.gk&&o.stun<=0&&!(me===0&&o===G.ctrl&&!G.auto)).sort((a,c)=>dist2(a,b)-dist2(c,b));if(ch[0]===p||(b.passTo===p&&!b.own)){tx=b.x+b.vx*.2;ty=b.y+b.vy*.2;if(theirs&&th&&dist2(p,b)<22){if(me===1&&G.sp[1]>=100&&Math.random()<.2)return superDef(p);if(p.tcd<=0&&Math.random()<SC.ai.steal*(me?3:2.4)*(1+p.tack)){tackle(p);return}}}else{tx=p.hx*.55+b.x*.45-dir*7;ty=p.hy*.75+b.y*.25}}
  const dx=tx-p.x,dy=ty-p.y,l=len(dx,dy);if(l>.7){const s=Math.min(sp,l*4);p.vx+=(dx/l*s-p.vx)*Math.min(1,dt*7);p.vy+=(dy/l*s-p.vy)*Math.min(1,dt*7)}else{p.vx*=.8;p.vy*=.8}p.x+=p.vx*dt;p.y+=p.vy*dt}
function predictY(b,gx){if(!b.vx)return b.y;const t=(gx-b.x)/b.vx;return t>0?b.y+b.vy*t:b.y}
function sep(){const A=G.pl;for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],c=A[j],dx=c.x-a.x,dy=c.y-a.y,d=len(dx,dy);if(d<2.1&&d>0){const k=(2.1-d)/2;a.x-=dx/d*k;a.y-=dy/d*k;c.x+=dx/d*k;c.y+=dy/d*k}}}
function moveBall(dt){const b=G.ball;if(b.path&&(b.own||b.path.lt!==b.lt||G.state!=='play'))b.path=null;if(b.own)b.passTo=null;if(b.own&&b.own.mv)return ballMv(b.own);if(b.own){const o=b.own,sp=len(o.vx,o.vy),a=sp>1?Math.atan2(o.vy,o.vx):(o.team?Math.PI:0);const w=1.5+(sp>3?Math.abs(Math.sin(G.t*9))*.5:0);b.x=lerp(b.x,o.x+Math.cos(a)*w,Math.min(1,dt*22));b.y=lerp(b.y,o.y+Math.sin(a)*w+.25,Math.min(1,dt*22));b.z=o.z*.6;b.vx=o.vx;b.vy=o.vy;b.rot+=sp*dt*.6;return}
  const fp=b.path;if(fp){const m=b.path,x=b.x,y=b.y,z=b.z;m.t+=dt;const q=Math.min(1,m.t/m.T),a=m.f(q),d=Math.max(.001,dt);b.x=a[0];b.y=a[1];b.z=Math.max(0,a[2]);b.vx=(b.x-x)/d;b.vy=(b.y-y)/d;b.vz=(b.z-z)/d;b.rot+=len(b.vx,b.vy)*dt*.5;if(q>=1){b.path=null;if(b.passTo){b.vx*=.6;b.vy*=.6}}}
  else{b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=len(b.vx,b.vy)*dt*.5}if(!fp&&!b.sup){b.z+=b.vz*dt;if(b.z>0){b.vz-=SC.ball.g*dt;const f=1-SC.ball.airFric*dt;b.vx*=f;b.vy*=f}else{b.z=0;if(b.vz<-4){b.vz=-b.vz*SC.ball.bounce;sfx('land',.14)}else b.vz=0;const f=Math.max(0,1-SC.ball.fric*(G.map.f||1)*dt);b.vx*=f;b.vy*=f}}
  const gh=SC.field.goalHalf;
  if(G.state==='goal'){if(Math.abs(b.x)>L2+3.4){b.x=Math.sign(b.x)*(L2+3.4);b.vx*=-.15}b.y=clamp(b.y,-gh+.4,gh-.4);return}
  if(b.shotBy!=null){const gk=G.pl.find(p=>p.gk&&p.team!==b.shotBy);if(gk&&gk.stun<=0&&dist2(gk,b)<SC.gk.reach**2&&b.z<SC.field.goalH+.8&&(b.vx>0)===(gk.x>0)){const ch=b.forceAt===b.lt?b.force:autoSave(gk,b);G.lastT=0;const by=b.shotBy;b.shotBy=null;gk.anim='attack';gk.fi=0;gk.vz=6;gk.z=.01;
      if(Math.random()<ch){G.stat.saves[gk.team]++;addSp(gk.team,SC.sp.save);b.sup=null;hit(b.x,b.y,.3);sfx('og11_thud',.6);banner(by?'막았다!':'막혔다!',800);G.hs=.08;if(Math.random()<.45){b.vx*=-.35;b.vy=rnd(-14,14);b.vz=7;b.last=gk;b.lt=G.t}else{b.own=gk;gk.hold=0;b.vx=b.vy=b.vz=b.z=0}return}
      if(b.sup){if(gk.lean)gk.lean=0;gk.stun=1.4;gk.vx=b.vx*.25;gk.vz=7;gk.anim='hurt';if(window.JDFeel){JDFeel.end(gk,b.sup.t,b.vx>0?1:-1,1);G.hs=JDFeel.stop('big',G.t)}hit(gk.x,gk.y,.6)}else gk.stun=.5}}
  if(Math.abs(b.x)>=L2){if(Math.abs(b.y)<gh&&b.z<SC.field.goalH)return goal(b.x>0?0:1);const t=b.x>0?1:0,gk=G.pl.find(p=>p.team===t&&p.gk);reset(gk);b.vx=b.vy=b.vz=b.z=0;b.sup=b.shotBy=null;gk.x=Math.sign(b.x)*(L2-3);gk.y=0;b.x=gk.x;b.y=0;b.own=gk;gk.hold=0;banner('골대 밖!',700);sfx('crowd_gasp',.25);return}
  if(Math.abs(b.y)>W2){b.y=Math.sign(b.y)*W2;b.vy*=-.5;b.vx*=.75}}
function goal(team){G.score[team]++;G.lastGoal=team;G.state='goal';G.st=1.5;G.acro=G.air=G.save=null;saveUI();if(!G.M.plain){G.shake=.7;G.hs=.12}const b=G.ball;b.vx*=.3;b.vy*=.2;b.sup=b.shotBy=null;banner(team?'실점':'골!!',1500);sfx(team?'crowd_gasp':'el_cheer',team?.4:.55);if(!G.M.plain){sfx('explosion',.4);R3.burst(b.x,b.y,2)}for(const p of G.pl)if(p.team===team){p.vz=8;p.z=.01}R3.cheer=2.5}
function after(){if(G.M.gold||G.rank&&G.ext||G.left<=0)return end();kickoff(G.lastGoal?0:1)}
function nearestMine(c){const b=G.ball,A=G.pl.filter(p=>p.team===0&&!p.gk&&p!==c&&p.stun<=0);return A.sort((a,d)=>dist2(a,b)-dist2(d,b))[0]||c}
function dist2(a,b){const x=a.x-b.x,y=a.y-b.y;return x*x+y*y}

/* ---------- 다시 보기: 마지막 장면을 골대 옆 낮은 자리에서 느리게 ---------- */
function record(){const b=G.ball;if(G.t-(G.rt||-1)<1/40&&G.t>=(G.rt||0))return;G.rt=G.t;G.rec.push({t:G.t,b:[b.x,b.y,b.z,b.rot],p:G.pl.map(p=>[p.x,p.y,p.z,p.vx,p.vy,p.anim,p.stun,p.rz||0,p.fo])});while(G.rec.length&&G.rec[0].t<G.t-SC.replay.sec-1.4)G.rec.shift()}
function startReplay(cb){G.state='replay';G.fx=[];G.trail=[];G.ry=0;G.rcb=cb;const T=G.rec[G.rec.length-1].t;G.rv=Math.max(G.rec[0].t,T-SC.replay.sec-.6);G.st=1;G.rside=G.ball.x>0?1:-1;$('#sRep').classList.add('on');$('#soc').classList.add('rep')}
function replayStep(dt){G.rv+=dt*SC.replay.slow;const R=G.rec,end=G.rv>=R[R.length-1].t-.7||G.st<=0;let i=R.findIndex(r=>r.t>=G.rv);if(i<1)i=1;const a=R[i-1],c=R[i],k=clamp((G.rv-a.t)/Math.max(.001,c.t-a.t),0,1),m=(x,y)=>x+(y-x)*k;Object.assign(G.ball,{own:null,x:m(a.b[0],c.b[0]),y:m(a.b[1],c.b[1]),z:m(a.b[2],c.b[2]),rot:c.b[3]});
  G.pl.forEach((p,j)=>{const s=a.p[j],e=c.p[j];p.x=m(s[0],e[0]);p.y=m(s[1],e[1]);p.z=m(s[2],e[2]);p.vx=e[3];p.vy=e[4];if(p.anim!==e[5]){p.anim=e[5];p.fi=0}p.stun=e[6];p.rz=e[7];p.fo=e[8];p.land=p.end=null});
  if(end){$('#sRep').classList.remove('on');$('#soc').classList.remove('rep');const f=G.rcb;G.rcb=null;G.rec=[];G.state='wait';f&&f()}}

/* ---------- 슛 타이밍 막대(감독·턴제·승부차기) ---------- */
function startTiming(p,cb){G.timing={p,t:0,dir:1,k:Math.random()*.3,cb};G.tap=0;$('#sTim').hidden=false;if(!cb)banner('슛 찬스!',700);sfx('el_ding1',.45)}
function timingStep(dt){const T=G.timing,S=SC.timing;T.k+=T.dir*dt*S.speed;if(T.k>1){T.k=1;T.dir=-1}if(T.k<0){T.k=0;T.dir=1}T.t+=dt;$('#sTimK').style.left=T.k*100+'%';if(G.demo){if(T.aim==null){const u=Math.random(),o=u<.3?rnd(0,S.great*.8):u<.87?rnd(S.great,S.good*.9):rnd(S.good,.2);T.aim=.5+(Math.random()<.5?-o:o);}if(T.t>1.1&&(T.pk-T.aim)*(T.k-T.aim)<=0){JDDemo.press($('#sTap')||$('#sTim .bar'));G.tap=1}T.pk=T.k}
  if(G.tap||T.t>4){G.tap=0;const o=Math.abs(T.k-.5),q=T.t>4?0:o<S.great?3:o<S.good?2:o<.27?1:0;banner(['빗맞음','아까워','좋아!','완벽!'][q],650);sfx(q>1?'el_cast2':'el_bpop1',.5);$('#sTim').hidden=true;G.timing=null;if(T.cb)return T.cb(q);G.lastT=[1.7,1.1,.75,.4][q];doShoot(T.p,q?.76:.4,rnd(-1,1))}}

/* ---------- 턴제·승부차기 공통 ---------- */
const alive=g=>G===g&&!g.over,never=()=>new Promise(()=>{});
const tw=(o,to,d,e,up)=>new Promise(r=>{if(!G)return;const a={};for(const k in to)a[k]=o[k];G.tw=G.tw.filter(w=>w.o!==o);G.tw.push({o,to,a,d:Math.max(.01,d),t:0,e,up,r})});
const wait=s=>tw({k:0},{k:1},s);const eio=q=>q<.5?2*q*q:1-2*(1-q)*(1-q),eo=q=>1-(1-q)*(1-q);
const run=(p,x,y,sp)=>tw(p,{x,y},Math.max(.12,len(x-p.x,y-p.y)/(sp||p.spd*1.1)),q=>q);
/* 공 보내기: h 뜨는 높이, z1 도착 높이 */
function fly(x,y,v,h,z1){const b=G.ball,z0=b.z;b.own=null;const d=len(x-b.x,y-b.y),T=Math.max(.12,d/v);b.vx=(x-b.x)/T;b.vy=(y-b.y)/T;return tw(b,{x,y},T,q=>q,q=>{b.z=lerp(z0,z1||0,q)+4*(h||0)*q*(1-q);b.rot+=.25})}
const kick=(p,s)=>{p.anim='attack';p.fi=0;hit(p.x,p.y,s||.12);sfx(s>.2?'kh_mid':'k2_h1',.55)};
/* 고르기: 보기를 누르거나 시간이 다 되면 돌려줌 */
function ask(title,hint,ops,sec,ok,why){return new Promise(r=>{const g=G,A=$('#sAsk');g.ops=ops;g.askT=sec;g.askS=sec;g.askD=0;const sp=ops.findIndex(o=>o.sup);g.askOk=sp>=0?sp:ok||0;g.askW=sp>=0?'게이지가 꽉! 기술 슛!':(why||[])[g.askOk]||'';A.innerHTML=`<div class="hd"><em>${esc(title)}</em>${hint?`<p><b>관찰</b>${esc(hint)}</p>`:''}<div class="tb"><i id="sTb"></i></div></div><div class="ops">${ops.map((o,i)=>`<button data-i="${i}" class="${o.sup?'sup':''}"><i>${i+1}</i><span><b>${esc(o.t)}</b><small>${esc(o.s||'')}</small></span></button>`).join('')}</div>`;A.hidden=false;G.slow=.12;sfx('el_ding1',.35);
  const done=i=>{if(!g.askEnd)return;g.askEnd=null;A.hidden=true;g.ops=null;g.slow=1;sfx('el_bpop1',.6);r(i)};g.askEnd=done;A.querySelectorAll('button').forEach(b=>b.onclick=()=>done(+b.dataset.i))})}
const gauge=p=>new Promise(r=>startTiming(p,r));
document.addEventListener('pointerdown',e=>{if(G&&G.timing&&(G.mode==='turn'||G.mode==='pk')&&!e.target.closest('#sX,.dmBt'))G.tap=1});

/* ---------- 턴제: 경기가 흐르다 멈추면 힌트를 보고 고름 ---------- */
async function turnMode(g){const me=g.pl.filter(p=>p.team===0),fo=g.pl.filter(p=>p.team===1),N=g.M.turns,b=g.ball;g.state='script';g.min=0;
  const place=(L,A)=>L.forEach((p,i)=>{reset(p);p.x=A[i][0];p.y=A[i][1]});
  for(let n=0;n<N&&alive(g);n++){g.turn=n;const min=Math.round(6+n*(84/(N-1)));g.min=min;const sec=SC.turn.sec[n]||5;g.rec=[];g.fx=[];g.noRec=1;
    const flip=Math.random()<.5?1:-1;
    if(n%2===0){/* 내 공격 */
      const [k,d1,d2,m1,m2,m3]=me,[fk,f1,f2,f3,f4,f5]=fo,h=[m1,m2,m3][n/2%3|0]||m1,o=[m1,m2,m3].filter(x=>x!==h);
      place([k,d1,d2],[[-L2+3,0],[-30,-12],[-30,12]]);place([h,o[0],o[1]],[[-12,4*flip],[-4,-17*flip],[2,17*flip]]);place([fk,f1,f2,f3,f4,f5],[[L2-3,0],[26,-9],[27,9],[6,2*flip],[12,-14*flip],[14,15*flip]]);b.own=h;b.x=h.x+1.5;b.y=h.y;b.z=0;b.sup=null;g.focus=h;banner(`${min}분 · 공격`,1100);
      const follow=G.mateRun=1;await Promise.all([run(h,-3,3*flip),run(o[0],8,-15*flip),run(o[1],12,14*flip),run(f3,3,2*flip,8),wait(1)]);if(!alive(g))return;
      const S=pickR([{h:'수비가 가운데로 몰렸어요',g:2,mv:()=>Promise.all([run(f4,7,-5*flip,20),run(f5,8,6*flip,20)])},{h:'앞 수비수가 한 발 늦었어요',g:1,mv:()=>run(f3,1,8*flip,20)},{h:'수비 뒤가 텅 비었어요',g:0,mv:()=>Promise.all([run(f1,14,-7,24),run(f2,14,7,24)])}]);await S.mv();if(!alive(g))return;
      let i=await ask(`${min}분 · 가운데`,S.h,[{t:'뒤로 찔러 주기',s:'패스',to:[30,12*flip],p:o[1]},{t:'혼자 돌파하기',s:'드리블',to:[12,1*flip]},{t:'옆으로 벌려 주기',s:'패스',to:[14,-19*flip],p:o[0]}],sec,S.g,['1번! 빈 곳으로 찔러요','2번! 지금 뚫고 가요','3번! 빈 옆으로 패스']);if(!alive(g))return;
      const ok1=Math.random()<(i===S.g?SC.turn.mid:SC.turn.midMiss);let s=h;
      if(i===1){const y=-4*flip;h.vz=8;h.z=.01;tag(h,ok1?'제쳤다!':'돌파!','#ffe27a');sfx('k2_h1',.4);if(ok1)f3.stun=1;await run(h,ok1?13:3,ok1?y:f3.y,h.spd*1.7)}
      else{s=i===0?o[1]:o[0];const t=i===0?[29,11*flip]:[15,-18*flip];kick(h);if(ok1)await Promise.all([run(s,t[0]-1.4,t[1],s.spd*1.9),fly(t[0],t[1],30,i===0?3:0)]);else{const f=i===0?f2:f4,x=lerp(h.x,t[0],.55),y=lerp(h.y,t[1],.55);await Promise.all([run(f,x,y,34),fly(x,y,30,0)])}}
      if(!alive(g))return;if(!ok1){const f=i===1?f3:i===0?f2:f4;b.own=f;tag(f,'뺏겼다','#ff9a8a');sfx('k2_h2',.5);hit(b.x,b.y,.25);banner(i===S.g?'아까워요':'힌트를 잘 봐요',1100);await run(f,f.x-8,f.y,14);await wait(.3);continue}
      b.own=s;g.focus=s;addSp(0,25);if(i===S.g)tag(s,'좋은 선택!','#ffe27a');
      const near=s.y>=0?1:-1;await Promise.all([run(s,37,clamp(s.y,-15,15)*.85),run(f1,41,near*4,16),run(f2,38,-near*3,16),run(s===o[1]?o[0]:o[1],38,-near*9),run(h===s?o[0]:h,28,-near*2)]);if(!alive(g))return;const mate=s===o[1]?o[0]:o[1];
      const Q=pickR([{h:'골키퍼가 먼 쪽으로 한 발 갔어요',g:0,x:L2-2,y:-near*3.6},{h:'골키퍼가 가까운 쪽에 붙어 있어요',g:1,x:L2-2,y:near*4.2},{h:'골키퍼가 앞으로 뛰어나왔어요',g:2,x:L2-9,y:near*3}]);await run(fk,Q.x,Q.y,13);if(!alive(g))return;
      const ops=[{t:'가까운 쪽으로 강하게',s:'슛',to:[L2,near*5]},{t:'먼 쪽으로 감아 차기',s:'슛',to:[L2,-near*5]},{t:'가운데 친구에게 내주기',s:'패스 뒤 슛',to:[mate.x+2,mate.y],p:mate}];if(g.sp[0]>=100&&s.sup)ops.push({t:supName(s),s:'기술 게이지를 다 써요',to:[L2,0],sup:1});
      i=await ask(`${min}분 · 골대 앞`,Q.h,ops,sec,Q.g,['1번! 비어 있는 가까운 쪽','2번! 비어 있는 먼 쪽','3번! 빈 골대 앞 친구에게']);if(!alive(g))return;g.noRec=0;g.rec=[];let sh=s,ty=0,win=0;
      if(ops[i].sup){win=Math.random()<.97;await new Promise(r=>superShot(s,-near*.8,(y,T)=>{ty=y;fk.y=ty*.5;fly(win?L2+3:fk.x,win?y:fk.y,SC.sup.ball,0,1.6).then(r)}));if(!alive(g))return;b.sup=null;if(win){fk.stun=2;fk.vz=12;fk.z=.01;fk.anim='hurt'}}
      else{if(i===2){kick(s);await Promise.all([run(mate,42,-near*7,mate.spd*1.6),fly(43.5,-near*7,32,0)]);if(!alive(g))return;sh=mate;b.own=mate;g.focus=mate}const q=await gauge(sh);if(!alive(g))return;const good=i===Q.g;win=Math.random()<(good?SC.turn.hit:SC.turn.miss)*[.35,.8,1,1.1][q];ty=i===0?near*5:i===1?-near*5:-near*4.4;const top=rnd(.8,3.6);kick(sh,.3);G.zoom=.6;g.stat.shots[0]++;
        if(win){tw(fk,{x:fk.x,y:fk.y+(good?-Math.sign(ty)*2:Math.sign(ty)*2.4)},.5);fk.vz=7;fk.z=.01;fk.anim='attack';await fly(L2+3,ty,q>1?46:38,.6,top)}else if(q===0){await fly(L2+6,ty*1.9,40,2,SC.field.goalH+2.5)}else{fk.vz=6;fk.z=.01;fk.anim='attack';await Promise.all([tw(fk,{x:L2-2,y:ty},.42,eo),fly(L2-2.6,ty,42,.5,top)])}}
      if(!alive(g))return;await result(g,win,0,win?'':'막혔다!',fk)}
    else{/* 상대 공격 */
      const [k,d1,d2,m1,m2,m3]=me,[fk,f1,f2,f3,f4,f5]=fo,h=[f3,f4,f5][(n-1)/2%3|0]||f3,o=[f3,f4,f5].filter(x=>x!==h)[0];
      place([fk,f1,f2],[[L2-3,0],[30,-12],[30,12]]);place([h,o,[f3,f4,f5].find(x=>x!==h&&x!==o)],[[4,4*flip],[0,-14*flip],[6,17*flip]]);place([k,d1,d2,m1,m2,m3],[[-L2+3,0],[-27,-6],[-28,9],[-10,2*flip],[-6,-18],[-4,20]]);b.own=h;b.x=h.x-1.5;b.y=h.y;b.z=0;b.sup=null;g.focus=h;banner(`${min}분 · 수비`,1100);
      await Promise.all([run(h,-17,3*flip),run(o,-19,-14*flip),run(d1,-24,1*flip),wait(1)]);if(!alive(g))return;
      const S=pickR([{h:'공이 발에서 멀리 떨어졌어요',g:0,f:()=>{b.own=null;return tw(b,{x:-21,y:3*flip},.4)}},{h:'자꾸 옆 친구를 쳐다봐요',g:1,f:()=>{h.face=0;tag(h,'...');return run(o,-24,-13*flip)}},{h:'아주 빠르게 달려와요',g:2,f:()=>run(h,-19,3*flip,26)}]);await S.f();if(!alive(g))return;
      let i=await ask(`${min}분 · 수비`,S.h,[{t:'미끄러져 태클하기',s:'공을 바로 뺏어요',to:[b.x,b.y]},{t:'패스 길 막기',s:'친구에게 가는 공을 잘라요',to:[-22,-6*flip]},{t:'물러서며 지키기',s:'빠른 상대를 느리게',to:[-30,2*flip]}],sec,S.g,['1번! 지금 바로 태클','2번! 패스하기 전에 막아요','3번! 뒤에서 기다려요']);if(!alive(g))return;
      const ok=Math.random()<(i===S.g?SC.turn.mid:SC.turn.midMiss);
      if(i===0){d1.anim='attack';d1.fi=0;sfx('kh_light',.4);await run(d1,ok?b.x:b.x+3,b.y,34)}else if(i===1)await run(d1,-22,-6*flip,26);else await run(d1,-29,2*flip,20);if(!alive(g))return;
      if(ok){if(i===1){kick(h);await fly(d1.x,d1.y,28,0)}else if(i===2)await run(h,d1.x+2,d1.y,14);if(!alive(g))return;b.own=d1;h.stun=.9;addSp(0,25);g.stat.steals[0]++;tag(d1,'뺏었다!','#ffe27a');sfx('k2_h2',.55);hit(b.x,b.y,.25);banner(i===S.g?'좋은 선택!':'운이 좋았어요',1000);await run(d1,d1.x+10,d1.y,15);await wait(.25);continue}
      banner(i===S.g?'아까워요':'뚫렸어요!',800);b.own=h;g.focus=h;h.vz=7;h.z=.01;await Promise.all([run(h,-39,7*flip,h.spd*1.4),run(d2,-36,-2*flip,14)]);if(!alive(g))return;
      const w=pickR([-1,0,1]);h.vx=0;await run(h,-40,(7*flip)+w*1.2,6);if(!alive(g))return;const H=['몸이 위쪽으로 기울었어요','정면을 똑바로 봐요','몸이 아래쪽으로 기울었어요'][w+1];
      i=await ask(`${min}분 · 골키퍼`,H,[{t:'위쪽으로 몸 날리기',s:'선방',to:[-L2+1,-5]},{t:'가운데서 버티기',s:'선방',to:[-L2+2,0]},{t:'아래쪽으로 몸 날리기',s:'선방',to:[-L2+1,5]}],sec,w+1,['1번! 위로 날려요','2번! 그대로 버텨요','3번! 아래로 날려요']);if(!alive(g))return;const q=await gauge(k);if(!alive(g))return;const sv=i===w+1&&Math.random()<[.45,.8,.95,1][q]||i!==w+1&&q===3&&Math.random()<.3,ty=w*4.8;g.stat.shots[1]++;kick(h,.3);k.anim='attack';k.fi=0;k.vz=7;k.z=.01;
      await Promise.all([tw(k,{x:-L2+2,y:sv?ty:(i-1)*4.8},.4,eo),fly(sv?-L2+2.8:-L2-3,ty,40,.5,rnd(.8,3.2))]);if(!alive(g))return;await result(g,!sv,1,'막았다!',k)}
  }
  if(alive(g)){await wait(.4);if(alive(g))end()}}
async function result(g,win,team,msg,gk){const b=g.ball;if(win){g.score[team]++;g.lastGoal=team;g.shake=.7;g.hs=.12;banner(team?'실점':'골!!',1400);sfx(team?'crowd_gasp':'el_cheer',team?.4:.55);sfx('explosion',.4);R3.burst(b.x,b.y,2);R3.cheer=2.5;for(const p of g.pl)if(p.team===team&&!p.gk){p.vz=8;p.z=.01}await wait(1.2);if(!alive(g))return;if(!team&&g.rec.length>12&&g.mode==='turn'){await new Promise(r=>startReplay(()=>{G.state='script';r()}));if(!alive(g))return}}
  else{g.stat.saves[gk.team]++;addSp(gk.team,team?25:0);b.own=null;hit(b.x,b.y,.3);sfx('og11_thud',.6);banner(msg,1100);if(Math.abs(b.x)<L2)fly(b.x-Math.sign(b.x)*7,b.y+rnd(-8,8),16,3);await wait(1.2)}}

/* ---------- 승부차기 ---------- */
async function pkMode(g){const me=g.pl.filter(p=>p.team===0),fo=g.pl.filter(p=>p.team===1),b=g.ball,K=g.M.kicks;g.state='script';g.noRec=1;g.pk=[[],[]];for(const p of g.pl){p.x=0;p.y=80;p.hide=1}
  for(let n=0;alive(g);n++){for(const T of [0,1]){const kk=T?fo:me,gk=T?me[0]:fo[0],s=kk[1+n%(kk.length-1)],R=T?-1:1;for(const p of g.pl)p.hide=1;s.hide=gk.hide=0;reset(s);reset(gk);g.side=T;g.focus=s;Object.assign(b,{own:null,z:0,vx:0,vy:0,vz:0,x:R*(L2-15),y:0});g.trail=[];s.x=R*(L2-19);s.y=2.2*R;gk.x=R*(L2-1);gk.y=0;R3.snap=1;banner(T?'막기 차례':'차기 차례',900);await wait(.9);if(!alive(g))return;
      const w=pickR([-1,0,1]);let win,ty,tz;const col=c=>c*4.7;/* 두 카메라 모두 +x 를 보므로 화면 왼쪽 = -1 */
      if(!T){await tw(gk,{y:col(w)*.42},.35);if(!alive(g))return;const H=['골키퍼가 왼쪽으로 쏠렸어요','골키퍼가 가운데에 버텨요','골키퍼가 오른쪽으로 쏠렸어요'][w+1];const i=await ask('어디로 찰까요',H,[{t:'왼쪽',s:'구석',to:[R*L2,col(-1)]},{t:'가운데',s:'한가운데',to:[R*L2,0]},{t:'오른쪽',s:'구석',to:[R*L2,col(1)]}],8,w<0?2:w>0?0:pickR([0,2]),['1번! 비어 있는 왼쪽','','3번! 비어 있는 오른쪽']);if(!alive(g))return;const q=await gauge(s);if(!alive(g))return;const c=i-1;win=c!==w?Math.random()<[.55,.9,1,1][q]:q===3&&Math.random()<.45;ty=col(c);tz=q>1?rnd(1.5,3.9):rnd(.6,2.4);
        await run(s,b.x-1.4*R,b.y,s.spd*1.2);kick(s,.35);gk.vz=6;gk.z=.01;gk.anim='attack';gk.fi=0;const out=!win&&c!==w;tw(gk,{y:c===w?ty:col(w)},.32,eo);await fly(R*(win||out?L2+(out?5:3):L2-1.6),out?ty*1.75:ty,q>1?46:36,.3,out?6.6:tz)}
      else{await tw(s,{y:s.y+col(w)*.12},.35);if(!alive(g))return;const H=['상대가 왼쪽을 힐끔 봐요','상대가 가운데를 똑바로 봐요','상대가 오른쪽을 힐끔 봐요'][w+1];const i=await ask('어디로 몸을 날릴까요',H,[{t:'왼쪽',s:'몸 날리기',to:[R*L2,col(-1)]},{t:'가운데',s:'버티기',to:[R*L2,0]},{t:'오른쪽',s:'몸 날리기',to:[R*L2,col(1)]}],8,w+1,['1번! 본 쪽으로 날려요','2번! 그대로 버텨요','3번! 본 쪽으로 날려요']);if(!alive(g))return;const q=await gauge(gk);if(!alive(g))return;const c=i-1,real=Math.random()<.85?w:pickR([-1,0,1]);win=!(c===real&&Math.random()<[.4,.8,1,1][q]);ty=col(real);tz=rnd(.8,3.4);
        await run(s,b.x+1.4,b.y,s.spd*1.2);kick(s,.35);gk.vz=6;gk.z=.01;gk.anim='attack';gk.fi=0;tw(gk,{y:col(c)},.32,eo);await fly(R*(win?L2+3:L2-1.6),ty,42,.3,tz)}
      if(!alive(g))return;g.stat.shots[T]++;g.pk[T].push(win?1:0);await result(g,win,T,T?'막았다!':'막혔다!',gk);if(!alive(g))return;
      const [a,c]=g.score,la=K-g.pk[0].length,lc=K-g.pk[1].length;if(la>=0&&lc>=0&&(a>c+lc||c>a+la)||g.pk[0].length>=K&&g.pk[0].length===g.pk[1].length&&a!==c)return end()}}}

/* ---------- 끝 ---------- */
/* 순위전을 도중에 그만두면 진 것 */
function quit(){const k=G.rank;if(k){G.rank=null;if(k.on)k.done('lose',G.score[0]);else k.void()}close();k&&k.back&&k.back()}
function end(){if(G.over)return;G.over=true;G.save=G.dive=null;saveUI();cancel();G.sl=1;song(0);const [a,c]=G.score,res=a>c?'win':a<c?'lose':'draw',rw=[];
  if(res==='win'){try{const S=P().S(),today=P().today();if(S.btGoldDay!==today){S.btGoldDay=today;S.btGoldN=0}const lim=(B().BT||{}).goldWinLimit||5;if((S.btGoldN||0)<lim){S.btGoldN=(S.btGoldN||0)+1;P().addGold(SC.winGold);rw.push(`카드 골드 +${SC.winGold}`)}else rw.push('오늘 골드 보상은 다 받았어요');if(G.rank){const t=G.rank.pack();t&&rw.push(t)}P().save&&P().save(true)}catch(e){}}
  sfx(res==='win'?'el_win':res==='lose'?'el_lose':'el_ding1',.6);const s=G.stat,R=$('#sRes');
  R.innerHTML=`<div class="box ${res}"><div class="rw0"><img src="ui/kit/rb_winged.webp" alt=""><h2>${res==='win'?'승리!':res==='lose'?'패배':'무승부'}</h2></div>${res==='win'?'<img class="tro" src="ui/soc/trophy.webp" alt="">':''}<p class="sc">${a} : ${c}</p>${G.rank?'<p class="mvR" id="sMv"></p>':''}<p class="st">슛 ${s.shots[0]} : ${s.shots[1]} · 선방 ${s.saves[0]} : ${s.saves[1]}${G.mode==='pk'?'':` · 뺏기 ${s.steals[0]} : ${s.steals[1]}`}</p><div class="rws">${rw.map(x=>`<span class="rw">${esc(x)}</span>`).join('')}${G.rank?'<span class="rw" id="sRk">순위 저장 중</span>':''}</div>${G.rank?'<div class="tier" id="sTier"></div>':''}<div class="row"><button id="sAgain">한 판 더</button><button id="sOut" class="b2">나가기</button></div></div>`;R.classList.add('on');
  $('#sAgain').onclick=()=>{const o=G&&G.reopen;close();o&&o()};const g=G,k=G.rank,rr=res==='win'&&k&&G.dmUsed?'auto':res;$('#sOut').onclick=()=>{close();k&&k.back()};
  if(k)k.done(rr,a).then(r=>{if(G!==g||!$('#sRk'))return;$('#sRk').textContent=k.text(r,rr)||'저장했어요';k.tier($('#sTier'),r);if(r&&!r.fail)k.move().then(t=>{const E=$('#sMv');if(G!==g||!E||!t)return;E.textContent=t;E.classList.toggle('up',/!$/.test(t));if(/!$/.test(t))sfx('el_grand1',.6)}).catch(()=>{})})}
function close(){if(G)JDDemo.off();cancelAnimationFrame(raf);song(0);window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);for(const k in KEYS)delete KEYS[k];try{R3.dispose()}catch(e){}const d=$('#soc');d&&d.remove();G=null}

/* ---------- 그림 (three.js) ---------- */
function loadThree(){if(window.THREE)return Promise.resolve();return new Promise((ok,no)=>{const s=document.createElement('script');s.src=PK+'lib/three.min.js';s.onload=ok;s.onerror=no;document.head.append(s)})}
const R3={async init(){const T=window.THREE,host=$('#sFld');this.host=host;const r=new T.WebGLRenderer({antialias:false,alpha:false});r.setPixelRatio(Math.min(2,devicePixelRatio||1));host.prepend(r.domElement);this.r=r;const sc=this.sc=new T.Scene();sc.background=new T.Color(G.map.sky);this.cam=new T.PerspectiveCamera(30,1,.5,500);this.cp=null;this.cheer=0;
    const F=SC.field,I=F.img,ppu=(I.fx1-I.fx0)/F.W,pw=I.w/ppu,pl=I.h/((I.fy1-I.fy0)/F.L);
    const ld=(u,near)=>new Promise(ok=>new T.TextureLoader().load(u,t=>{t.magFilter=T.NearestFilter;if(near)t.minFilter=T.NearestFilter;else{t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8}ok(t)},null,()=>ok(null)));
    const [tx,cr,bt,st]=await Promise.all([ld('ui/soc/'+G.map.p+'.webp'),ld('ui/soc/crowd.webp'),ld('ui/soc/ball_a01.png',1),ld('ui/soc/star_a01.png',1)]);if(!this.r)return;this.star=st;this.ballIm=bt&&bt.image;
    const m=new T.Mesh(new T.PlaneGeometry(pw,pl),new T.MeshBasicMaterial({map:tx,color:tx?G.map.g:0x3f8f3a}));m.matrixAutoUpdate=false;const mx=new T.Matrix4();mx.makeBasis(new T.Vector3(0,0,1),new T.Vector3(1,0,0),new T.Vector3(0,1,0));mx.setPosition(((I.fy0+I.fy1)/2-I.h/2)/((I.fy1-I.fy0)/F.L),0,-(((I.fx0+I.fx1)/2-I.w/2)/ppu));m.matrix.copy(mx);sc.add(m);this.pitch=m;
    /* 관중석: 관장님 경기장 그림에서 관중 부분만 세움 */
    this.crowd=[];if(cr){cr.wrapS=T.RepeatWrapping;const ar=cr.image.width/cr.image.height,H=15,add=(w,x,z,ry)=>{const t=cr.clone();t.needsUpdate=true;t.repeat.set(w/(H*ar),1);const q=new T.Mesh(new T.PlaneGeometry(w,H),new T.MeshBasicMaterial({map:t,color:G.map.c}));q.position.set(x,H/2-.4,z);q.rotation.y=ry;sc.add(q);this.crowd.push(q)};add(pl+6,0,-pw/2-.5,0);add(pw+2,pl/2+.5,0,-Math.PI/2);add(pw+2,-pl/2-.5,0,Math.PI/2);add(pl+6,0,pw/2+.5,Math.PI)}
    /* 골대: 진짜 입체 */
    const wm=new T.MeshBasicMaterial({color:0xf4f4f4}),nm=new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.42});for(const s of [-1,1]){const g=new T.Group(),bar=(w,h,d,x,y,z)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),wm);q.position.set(x,y,z);g.add(q)};const gh=F.goalHalf,H=F.goalH,D=3.6;bar(.3,H,.3,0,H/2,-gh);bar(.3,H,.3,0,H/2,gh);bar(.3,.3,gh*2+.3,0,H,0);const V=[];const ln=(a,b)=>V.push(...a,...b);
      for(let i=0;i<=13;i++){const z=-gh+i*gh*2/13;ln([0,H,z],[D*.45,H,z]);ln([D*.45,H,z],[D,0,z])}for(let i=0;i<=6;i++){const y=H*i/6,x=D-(D*.55)*i/6;ln([x,y,-gh],[x,y,gh]);ln([0,y,-gh],[x,y,-gh]);ln([0,y,gh],[x,y,gh])}for(let i=1;i<4;i++){const x=D*i/4;for(const z of [-gh,gh])ln([x,0,z],[x,Math.min(H,H*(D-x)/(D*.55)),z])}
      const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(V,3));g.add(new T.LineSegments(q,nm));g.scale.x=s;g.position.x=s*F.L/2;sc.add(g)}
    /* 바닥 조명: 밝은 곳만 살짝 밝게 */
    if(G.map.spot){const lc=document.createElement('canvas');lc.width=256;lc.height=140;const lx=lc.getContext('2d');lx.globalCompositeOperation='lighter';for(const [px,py,r] of [[52,34,62],[204,34,62],[52,106,62],[204,106,62],[128,70,80]]){const q=lx.createRadialGradient(px,py,4,px,py,r);q.addColorStop(0,`rgba(255,246,214,${.5*G.map.spot})`);q.addColorStop(1,'rgba(255,246,214,0)');lx.fillStyle=q;lx.fillRect(0,0,256,140)}const q=new T.Mesh(new T.PlaneGeometry(F.L+16,F.W+16),new T.MeshBasicMaterial({map:new T.CanvasTexture(lc),transparent:true,blending:T.AdditiveBlending,depthWrite:false}));q.rotation.x=-Math.PI/2;q.position.y=.02;sc.add(q)}
    const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),gr=x.createRadialGradient(16,16,2,16,16,15);gr.addColorStop(0,'rgba(0,0,0,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,32,32);this.shT=new T.CanvasTexture(c);
    if(bt)bt.repeat.set(1/4,1);this.ball=this.sprite(bt,1.7);this.ballSh=this.shadow(1.9);this.ov=$('#sOv');this.oc=this.ov.getContext('2d');this.objs=new Map();this.pops=[];this.resize();this._rs=()=>this.resize();window.addEventListener('resize',this._rs)},
  shadow(s){const T=window.THREE,m=new T.Mesh(new T.PlaneGeometry(s,s*.7),new T.MeshBasicMaterial({map:this.shT,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.03;m.renderOrder=1;this.sc.add(m);return m},
  sprite(t,s){const T=window.THREE,m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:t,transparent:true,alphaTest:.4}));m.scale.set(s,s,1);m.renderOrder=3;this.sc.add(m);return m},
  resize(){if(!this.r)return;const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;this.W=w;this.H=h;this.r.setSize(w,h);this.cam.aspect=w/h;const d=this.D=Math.min(2,devicePixelRatio||1);this.ov.width=w*d;this.ov.height=h*d},
  add(p){const T=window.THREE,o={p,tex:{},sh:this.shadow(3.3)};const rg=new T.Mesh(new T.RingGeometry(1.5,1.85,28),new T.MeshBasicMaterial({color:p.team?0xff5a4a:0x4fc3ff,transparent:true,opacity:.85,depthWrite:false}));rg.rotation.x=-Math.PI/2;rg.position.y=.04;rg.renderOrder=2;this.sc.add(rg);o.ring=rg;o.m=this.sprite(null,2);o.m.visible=false;o.m.material.color.set(G.map.s);o.cs=G.map.sh.map(h=>{const q=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0,transparent:true,opacity:h[2],alphaTest:.05,depthWrite:false,side:T.DoubleSide}));q.matrixAutoUpdate=false;q.visible=false;q.renderOrder=1;this.sc.add(q);return q});this.objs.set(p,o)},
  tex(o,a){if(!a)return null;if(o.tex[a.f])return o.tex[a.f];const T=window.THREE,t=new T.Texture(a.im);t.magFilter=t.minFilter=T.NearestFilter;t.needsUpdate=true;t.repeat.set(1/a.cols,1/a.rows);return o.tex[a.f]=t},
  burst(x,y,k,z){if(!this.star||!this.r)return;const T=window.THREE,m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:this.star,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));m.position.set(x,z?z+.85:1.4,y);m.renderOrder=5;this.sc.add(m);this.pops.push({m,t:0,k:k||1})},
  /* 카메라 자리 [위치, 보는 곳, 시야각] */
  view(){const b=G.ball,c=G.M.cam,asp=this.cam.aspect,nar=clamp(1.55/asp,1,1.75);
    if(G.save||G.dive&&G.state!=='replay')return [[-L2-9*nar,7.2,0],[-L2+13,2.2,0],38];
    if(G.state==='replay'){const s=G.rside;return [[s*(L2-19),5.5,b.y*.4+(b.y>0?-19:19)],[lerp(b.x,s*L2,.35),2.2,b.y*.6],34]}
    if(c==='pk'){const s=G.side;return s?[[-L2-10*nar,8.5,0],[-L2+13,1.5,0],36]:[[L2-33*nar,7.5,0],[L2,2.6,0],30]}
    const f=G.zoomP||(G.state==='script'&&G.focus&&!b.own&&G.ops?G.focus:null)||b,lead=b.own&&!G.zoomP?(b.own.team?-3:3):0;
    if(c==='top'){const x=clamp(f.x+lead,-L2+19,L2-19),z=clamp(f.y*.55,-13,13);return [[x,54*nar,z+26*nar],[x,0,z],34]}
    if(c==='wide'||c==='turn'){const k=(c==='turn'?(G.ops?1.04:.92):1)*nar,x=clamp(f.x+(c==='turn'?(G.turn%2?-5:6):lead),-L2+16,L2-13),z=clamp(f.y*.5,-9,9);const dz=c==='turn'&&G.ops?7:0;return [[x,29*k,z+35*k+dz],[x,0,z+(c==='turn'?2:0)+dz],33]}
    /* 몸을 날리는 동안 낮게 다가가고, 큰 슛은 공과 골대를 한 화면에 담음 */
    if(G.acro&&!G.M.plain&&c!=='top'){const a=G.acro,p=a.p,h=a.held?.42:a.sup?.5:.52,k=nar*h;return [[p.x-a.dir*3,9*k+1,p.y+36*k],[p.x+a.dir*1.6,2.9+p.z*.4,p.y],32]}
    if(G.chase&&c==='side'){const g=G.chase.dir*L2,mx=clamp((b.x+g)/2,-L2+6,L2-6),up=Math.max(0,b.z-4),w=Math.abs(g-b.x)/2+11+up*.9,k=clamp(w/(Math.tan(16*Math.PI/180)*asp*37),.5,1.15*nar);return [[mx-G.chase.dir*4*k,13*k,b.y*.3+36*k],[mx,2.6+up*.42,b.y*.3],32]}
    const am=!G.zoomP&&G.hold&&G.hold.aim&&G.hold.a;if(am){/* 나와 도착할 곳이 한 화면에 들어오게 물러남 */const q=am.k==='drib'?.3:.5,need=(Math.abs(am.tx-f.x)/2+(am.k==='drib'?9:12))/(Math.tan(32/2*Math.PI/180)*asp*37),k=clamp(Math.max(need,am.k==='drib'?.62:.8),.6,2.9),x=clamp(lerp(f.x,am.tx,q)+(asp>1?.5:0),-L2+8,L2-3),z=clamp(lerp(f.y,am.ty,q)*.7,-15,15);return [[x,19.5*k,z+34*k],[x,2.4,z],32]}
    const k=nar*(G.zoomP?.62:1-(G.hold&&G.hold.k==='shoot'?.12*Math.min(1,G.hold.t):0)-.12*clamp(G.zoom,0,1)),x=clamp(f.x+lead*1.4,-L2+15,L2-13),z=clamp(f.y*.62,-15,15);return [[x,17.5*k,z+34*k],[x,2.6,z],32]},
  render(dt){if(!this.r||!G)return;const b=G.ball,cam=this.cam;{const h=G.hold;if(h&&h.aim&&G.ctrl&&b.own===G.ctrl)h.a=plan(G.ctrl,h);{const on=!!(h&&h.aim);if(this.am!==on){this.am=on;$('#soc').classList.toggle('aim',on);if(!on)$('#sCmd').hidden=true}}
      /* 느려지는 동안 바닥과 관중석만 어둡게: 포켓몬과 길이 또렷하게 */
      const w=G.M.plain?0:G.save?.7:G.acro?(G.acro.held?1:.75):G.chase?.35:G.state==='play'?clamp((1-G.sl)/.9,0,1):0;if(this.dk!==w){this.dk=w;const C=this._c||(this._c=new window.THREE.Color());const set=(m,c)=>{C.set(c);m.material.color.set(c).multiplyScalar(1-.62*w);m.material.color.b=Math.min(1,m.material.color.b+C.b*.16*w)};this.pitch&&set(this.pitch,this.pitch.material.map?G.map.g:0x3f8f3a);for(const m of this.crowd)set(m,G.map.c)}}
    const V=this.view();if(window.JDZoom&&JDZoom.z!==1&&G.state!=='replay'&&G.M.cam!=='pk'&&!G.zoomP){const k=1/(G.hold||G.save?Math.min(JDZoom.z,1.3):JDZoom.z);/* 겨눌 때는 둘레가 보이게 */for(let i=0;i<3;i++)V[0][i]=V[1][i]+(V[0][i]-V[1][i])*k}if(!this.cp||this.snap){this.cp=V.slice(0,2).map(a=>[...a]);this.fv=V[2];this.snap=0}const q=1-Math.exp(-dt*(G.state==='replay'?5:G.zoomP||G.acro?8:G.chase?7:G.hold&&G.hold.aim?8:4.2));for(let i=0;i<2;i++)for(let j=0;j<3;j++)this.cp[i][j]+=(V[i][j]-this.cp[i][j])*q;this.fv+=(V[2]-this.fv)*q;G.zoom=Math.max(0,G.zoom-dt);
    G.shake=Math.max(0,G.shake-dt);const s=()=>G.shake>0?(Math.random()-.5)*Math.min(1,G.shake)*1.7:0;cam.fov=this.fv;cam.position.set(this.cp[0][0]+s(),this.cp[0][1]+s(),this.cp[0][2]);cam.lookAt(...this.cp[1]);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const e=cam.matrixWorld.elements,rx=e[0],rz=e[2],fl=len(e[8],e[10])||1,fx=-e[8]/fl,fz=-e[10]/fl;
    this.cheer=Math.max(0,this.cheer-dt);for(const m of this.crowd)m.position.y=7.1+(this.cheer>0?Math.abs(Math.sin(performance.now()/90))*.5:0);
    for(const [p,o] of this.objs){const A=p.spr||{},mv=len(p.vx,p.vy)>.8,st=p.stun>0?'hurt':p.anim==='attack'&&A.attack?'attack':p.anim==='charge'&&A.charge?'charge':p.z>.3&&A.hurt&&p.anim==='hurt'?'hurt':mv?'walk':'idle',a=A[st]||A.walk||A.idle,vis=!p.hide&&!!a;o.m.visible=o.sh.visible=vis;/* 상대는 반투명: 우리 편과 헷갈리지 않게 (종호 님 12/23) */{const al=p.team?SC.foeAlpha:1;if(o.m.material.opacity!==al){o.m.material.opacity=al;o.m.material.alphaTest=.4*al;o.m.material.needsUpdate=true}o.cs.forEach((q,n)=>q.material.opacity=G.map.sh[n][2]*al)}for(const q of o.cs)q.visible=vis;{const on=p===G.ctrl&&!G.auto&&G.state!=='replay'||G.state==='script'&&p===G.focus;o.ring.visible=vis;o.ring.material.opacity=on?1:.45;const z=on?1.18:1;o.ring.scale.set(z,z,1)}if(!vis)continue;
      o.sh.position.set(p.x,.03,p.y);o.ring.position.set(p.x,.04,p.y);const t=this.tex(o,a);if(o.m.material.map!==t){o.m.material.map=t;o.m.material.needsUpdate=true}
      let vx=p.vx,vy=p.vy;const PE=window.JDFeel&&p.end&&!(G.freeze>0)&&!G.acro?JDFeel.pose(p,dt*(G.hs>0?.05:1)):null;if(p.fo){vx=p.fo[0];vy=p.fo[1]}else if(!mv){if(p===b.own||p.gk||st==='attack'){vx=p.team?-1:1;vy=0}else{vx=b.x-p.x;vy=b.y-p.y}}const X=vx*rx+vy*rz,Y=-(vx*fx+vy*fz),k=Math.round(Math.atan2(Y,X)/(Math.PI/4));p.face=[2,1,0,7,6,5,4,3][(k+8)%8];const row=Math.min(a.rows-1,a.rows>=8?p.face:0);
      p.ft+=dt*(G.freeze>0?.3:G.slow<1?.35:1);if(p.ft>(st==='walk'?.065:.09)){p.ft=0;p.fi++;if((st==='attack'||st==='charge')&&p.fi>=a.cols){p.anim=st==='charge'?'charge':'idle';p.fi=0}}t.offset.set(p.fi%a.cols/a.cols,1-(row+1)/a.rows);const gh=(p.mv||G.acro&&G.acro.p===p&&!G.M.plain)&&!(G.freeze>0)?[a.im,p.fi%a.cols*a.im.width/a.cols,row*a.im.height/a.rows,a.im.width/a.cols,a.im.height/a.rows]:0;
      const hh=SC.spr*(a.h/32)*(p.u.size||1),ww=hh*a.w/a.h;o.m.scale.set(ww*(PE?PE.sx:1),hh*(PE?PE.sy:1),1);o.m.quaternion.copy(cam.quaternion);if(p.lean)o.m.rotateZ(-p.lean);if(p.rz)o.m.rotateZ(-p.rz*(p.team?-1:1)*(rx>=0?1:-1));if(PE){o.m.rotateZ(PE.r);if(PE.c)o.m.material.color.setRGB(...[0,1,2].map(i=>lerp(1,PE.c[i],PE.c[3])))}if(PE?!PE.c:o.tn)o.m.material.color.set(G.map.s);o.tn=!!PE;if(p.slide>0)o.m.rotateZ(p.vx*rx+p.vy*rz>0?-.5:.5);const up=hh*((a.bot||.8)-.5);{const pz=p.z+(PE?PE.y*2.2:0),px=p.x+(PE?PE.x*2.2:0);o.m.position.set(px+e[4]*up,pz+e[5]*up,p.y+e[6]*up)}o.top=hh*((a.bot||.8)-(a.top||.2));if(gh&&G.t-(p.gt||-1)>.045){p.gt=G.t;G.gh.push({p,s:gh,x:p.x,y:p.y,z:p.z+up,hh,ww,t:0})}
      /* 그림자: 포켓몬 모양 그대로 바닥에 눕힘 */
      const M4=this._m4||(this._m4=new T.Matrix4()),fy=.5-(a.bot||.8);o.cs.forEach((q,n)=>{const h=G.map.sh[n],X=h[0]*hh,Z=-h[1]*hh*2.3;if(q.material.map!==t){q.material.map=t;q.material.needsUpdate=true}const lift=p.z/hh,ox=p.x-X*(fy-lift),oz=p.y-Z*(fy-lift);M4.set(rx*ww,X,0,ox, 0,0,1,.045+n*.004, rz*ww,Z,0,oz, 0,0,0,1);q.matrix.copy(M4)})}
    this.ball.position.set(b.x,.85+b.z,b.y);{const m=b.blink&&b.sup&&b.path?b.path.t/b.path.T:0;this.ball.visible=!(m>.36&&m<.6)}this.ball.quaternion.copy(cam.quaternion);if(this.ball.material.map)this.ball.material.map.offset.set(Math.floor(b.rot*2)%4/4,0);this.ballSh.position.set(b.x,.035,b.y);const k=1/(1+b.z*.12);this.ballSh.scale.set(k,k,1);
    for(const f of this.pops){f.t+=dt;const u=f.t/.42,z=(2.5+u*6)*f.k;f.m.scale.set(z,z,1);f.m.quaternion.copy(cam.quaternion);f.m.material.opacity=Math.max(0,1-u);if(u>=1){this.sc.remove(f.m);f.m.geometry.dispose();f.m.material.dispose()}}this.pops=this.pops.filter(f=>f.t<.42);
    this.r.render(this.sc,cam);this.draw2d(dt)},
  scr(x,y,z){const v=this._v||(this._v=new window.THREE.Vector3());v.set(x,y,z).project(this.cam);return {x:(v.x+1)/2*this.W,y:(1-v.y)/2*this.H}},
  px(x,z){return Math.max(6,this.scr(x,0,z).y-this.scr(x,1,z).y)},
  text(c,s,x,y,f,col){c.font=f+'px "Black Han Sans"';c.textAlign='center';c.lineJoin='round';c.lineWidth=f*.28;c.strokeStyle='#1a0f08';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)},
  /* 햇살과 날씨 */
  sky2d(c,dt){const M=G.map,W=this.W,H=this.H,t=performance.now()/1000;if(M.ray){const [r,g,b,a]=M.ray.split(',');c.globalCompositeOperation='screen';for(let i=0;i<4;i++){const x=W*(-.05+i*.2)+Math.sin(t*.25+i)*12,w=W*(.07+.03*(i%2)),q=c.createLinearGradient(0,0,0,H*.95);q.addColorStop(0,`rgba(${r},${g},${b},${a*(.75+.25*Math.sin(t*.5+i*2))})`);q.addColorStop(1,`rgba(${r},${g},${b},0)`);c.fillStyle=q;c.beginPath();c.moveTo(x,-5);c.lineTo(x+w,-5);c.lineTo(x+w*2.1+H*.55,H);c.lineTo(x+H*.45,H);c.fill()}c.globalCompositeOperation='source-over'}
    if(M.spot){const q=c.createRadialGradient(W/2,H*.55,H*.35,W/2,H*.55,W*.62);q.addColorStop(0,'rgba(4,6,20,0)');q.addColorStop(1,`rgba(4,6,20,${.55*M.spot})`);c.fillStyle=q;c.fillRect(0,0,W,H)}
    if(M.w){const P=this.drops||(this.drops=Array.from({length:M.w==='rain'?80:M.w==='snow'?60:34},()=>[Math.random(),Math.random(),.5+Math.random()*.7]));if(M.w==='rain'){c.strokeStyle='rgba(200,222,240,.5)';c.lineWidth=1.4;c.beginPath();for(const p of P){p[1]=(p[1]+dt*2.4*p[2])%1.05;const x=(p[0]*1.2-p[1]*.12)*W,y=p[1]*H;c.moveTo(x,y);c.lineTo(x-4*p[2],y+17*p[2])}c.stroke()}
      else{const up=M.w==='ember';c.fillStyle=up?'rgba(255,150,50,.85)':'rgba(255,255,255,.88)';for(const p of P){p[1]=(p[1]+(up?-1:1)*dt*(up?.16:.13)*p[2]+1)%1;const x=((p[0]+Math.sin(t*.8+p[2]*20)*.02)*W+W)%W,s=Math.round((up?2:3)*p[2])+1;c.fillRect(Math.round(x),Math.round(p[1]*H),s,s)}}}},
  /* 갈 길: 노란 점이 흘러가고, 상대에게 걸리는 곳은 빨간 점 */
  aim2d(c,h,dt){const a=h.a,p=G.ctrl,t=performance.now()/1000,E=foes(p);h.am=(h.am||0)+dt;const grow=clamp(h.am/.22,0,1),S=(x,z,y)=>this.scr(x,z,y),ring=(x,y,R,col,lw,dash)=>{const s=S(x,.05,y),w=this.px(x,y)*R;if(col.length<8){c.lineWidth=lw+3;c.strokeStyle='#120c18aa';c.beginPath();c.ellipse(s.x,s.y,w,w*.46,0,0,7);c.stroke()}c.lineWidth=lw;c.strokeStyle=col;if(dash){c.setLineDash([9,6]);c.lineDashOffset=-t*26}c.beginPath();c.ellipse(s.x,s.y,w,w*.46,0,0,7);c.stroke();c.setLineDash([])};
    const N=34,P=[];for(let i=0;i<=N;i++){const q=a.f(i/N);P.push([q[0],q[1],Math.max(0,q[2])+(a.k==='drib'?.1:.5)])}let bad=0;const at=P.map((q,i)=>{const e=a.k!=='drib'&&i>(a.turn?N/2:2)&&E.find(e=>!(e.gk&&a.k==='shoot')&&q[2]<3&&len(e.x-q[0],e.y-q[1])<1.9);if(e)bad=e;return !!e});
    /* 땅에 비치는 길(뜬 공일 때) */
    if(a.hz>0){c.fillStyle='#00000066';for(let i=0;i<N*grow;i+=2){const s=S(P[i][0],.05,P[i][1]);c.fillRect(s.x-3,s.y-1.5,6,3)}}
    const sc=P.map(q=>S(q[0],q[2],q[1]));c.lineCap='round';c.lineJoin='round';const n=Math.max(1,Math.floor(N*grow));for(const [w,col] of [[11,'#120c18aa'],[6,'#ffc93a55']]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(sc[0].x,sc[0].y);for(let i=1;i<=n;i++)c.lineTo(sc[i].x,sc[i].y);c.stroke()}
    let L=0;const off=(t*46)%17;for(let i=1;i<=n;i++){const A=sc[i-1],B=sc[i],d=len(B.x-A.x,B.y-A.y);let m=(17-((L-off)%17+17)%17)%17;for(;m<d;m+=17){const x=lerp(A.x,B.x,m/d),y=lerp(A.y,B.y,m/d);c.fillStyle='#3a2204';c.beginPath();c.arc(x,y,5.4,0,7);c.fill();c.fillStyle=at[i]?'#ff4a3a':'#ffe04a';c.beginPath();c.arc(x,y,3.8,0,7);c.fill()}L+=d}
    /* 화살촉 */
    {const e=sc[n],b=sc[Math.max(0,n-3)],g=Math.atan2(e.y-b.y,e.x-b.x);c.save();c.translate(e.x,e.y);c.rotate(g);c.fillStyle='#ffe04a';c.strokeStyle='#3a2204';c.lineWidth=3;c.beginPath();c.moveTo(13,0);c.lineTo(-8,-10);c.lineTo(-3,0);c.lineTo(-8,10);c.closePath();c.stroke();c.fill();c.restore()}
    if(a.k==='pass'){ring(a.tx,a.ty,2.3+Math.sin(t*6)*.18,'#ffe04a',3,1);for(const o of G.pl)if(o.team===p.team&&o!==p&&!o.gk)ring(o.x,o.y,o===a.o?2.2:1.7,o===a.o?'#5ae8ff':'#5ae8ff66',o===a.o?4:2);
      if(!a.feet){const u=S(a.o.x,.1,a.o.y),v=S(a.tx,.1,a.ty);c.setLineDash([4,7]);c.lineDashOffset=-t*30;c.lineWidth=3;c.strokeStyle='#5ae8ff';c.beginPath();c.moveTo(u.x,u.y);c.lineTo(v.x,v.y);c.stroke();c.setLineDash([])}
      const o=this.objs.get(a.o),s=S(a.o.x,((o&&o.top)||3)+.7,a.o.y);this.text(c,a.o.n,s.x,s.y-4,17,'#aef4ff')}
    if(a.k==='shoot'){const s=S(a.tx,a.tz,a.ty),R=11+Math.sin(t*8)*2;for(const [w,col] of [[7,'#120c18'],[3.5,'#ff5a3a']]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.arc(s.x,s.y,R,0,7);c.moveTo(s.x-R-6,s.y);c.lineTo(s.x-R+4,s.y);c.moveTo(s.x+R-4,s.y);c.lineTo(s.x+R+6,s.y);c.moveTo(s.x,s.y-R-6);c.lineTo(s.x,s.y-R+4);c.moveTo(s.x,s.y+R-4);c.lineTo(s.x,s.y+R+6);c.stroke()}}
    if(a.hits)for(const e of a.hits){ring(e.x,e.y,2.1,'#7be04a',4);const o=this.objs.get(e),s=S(e.x,((o&&o.top)||3)+.6,e.y);this.text(c,'제칠 수 있어요',s.x,s.y-4,15,'#b8ff8a')}
    if(a.k==='drib'){ring(a.tx,a.ty,1.9,'#ffe04a',3,1)}
    if(bad){const s=S(bad.x,4.2,bad.y);this.text(c,'걸려요',s.x,s.y-4,16,'#ff8a7a')}
    /* 집중력: 발밑 하늘색 고리가 줄어듦 */
    {const s=S(p.x,.05,p.y),w=this.px(p.x,p.y)*2.6;c.lineWidth=5;c.strokeStyle='#10203a';c.beginPath();c.ellipse(s.x,s.y,w,w*.46,0,0,7);c.stroke();c.strokeStyle=G.fo>25?'#5ae8ff':'#ff7a5a';c.beginPath();c.ellipse(s.x,s.y,w,w*.46,0,-Math.PI/2,-Math.PI/2+Math.PI*2*G.fo/100);c.stroke()}
    /* 손가락이 지나간 길 */
    if(h.sx!=null&&h.pts.length>1){for(const [w,col] of [[13,'#5ae8ff44'],[5,'#e8fdff']]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(h.sx,h.sy);for(const q of h.pts)c.lineTo(h.sx+q[0],h.sy+q[1]);c.stroke()}}
    c.lineCap='butt';const s=S(p.x,((this.objs.get(p)||{}).top||3)+1,p.y);this.text(c,a.n,clamp(s.x,a.n.length*13,this.W-a.n.length*13),s.y-34,24,'#ffe27a');if(h.cc!==a.c){h.cc=a.c;[...$('#sCmd').children].forEach((x,i)=>x.classList.toggle('on',i===a.c));if(h.am>.1)sfx('el_bpop1',.22)}},
  draw2d(dt){const c=this.oc,b=G.ball;c.setTransform(this.D,0,0,this.D,0,0);c.clearRect(0,0,this.W,this.H);c.imageSmoothingEnabled=false;this.sky2d(c,(dt||.016)*(G.state==='play'?G.sl:1));
    /* 묘기 잔상: 지나온 자리에 같은 포켓몬 그림을 흐리게 */
    G.gh=G.gh.filter(g=>(g.t+=(dt||.016))<.5);for(const g of G.gh){if(len(g.x-g.p.x,g.y-g.p.y)<1.3)continue;const s=this.scr(g.x,g.z,g.y),u=this.px(g.x,g.y);c.globalAlpha=.55*(1-g.t/.5);c.drawImage(...g.s,s.x-g.ww*u/2,s.y-g.hh*u/2,g.ww*u,g.hh*u)}c.globalAlpha=1;
    /* 공 꼬리: 공 그림을 흐리게 이어 그림 */
    if(this.ballIm&&G.trail.length)G.trail.forEach((t,i)=>{const s=this.scr(t.x,.85+t.z,t.y),u=this.px(t.x,t.y)*1.6*(.4+.6*i/G.trail.length);c.globalAlpha=.42*i/G.trail.length;c.drawImage(this.ballIm,(Math.floor(t.r*2)%4)*64,0,64,64,s.x-u/2,s.y-u/2,u,u)});c.globalAlpha=1;
    /* 보기 길 */
    if(G.ops&&G.focus)G.ops.forEach((o,i)=>{if(!o.to)return;const a=G.mode==='pk'?null:this.scr(G.focus.x,.1,G.focus.y),e=this.scr(o.to[0],G.mode==='pk'?2.6:.1,o.to[1]);if(a){c.setLineDash([7,6]);c.lineWidth=3;c.strokeStyle=o.sup?'#ffd75a':'#ffffffcc';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(e.x,e.y);c.stroke();c.setLineDash([])}const X=clamp(e.x,20,this.W-20),Y=clamp(e.y,64,($('#sAsk').offsetTop||this.H)-20);c.fillStyle='#1a0f08';c.fillRect(X-15,Y-15,30,30);c.fillStyle=o.sup?'#c8901c':'#a8262c';c.fillRect(X-12,Y-12,24,24);this.text(c,i+1,X,Y+7,19,'#fff2c4')});
    if(G.hold&&G.hold.aim&&G.hold.a)this.aim2d(c,G.hold,dt||.016);
    G.fx=G.fx.filter(f=>{const un=3.3,dx=f.x1-f.x0,dy=f.y1-f.y0,L=len(dx,dy)||1,ux=dx/L,uy=dy/L,Rr=Math.max(L,un*1.1),p=(k,h,l)=>{if(f.path&&k>0){/* 공이 가는 길을 따라 그림 */const mo=.34*un/Rr,a=f.path(Math.pow(clamp((k-mo)/(1-mo),0,1),.8)),X=a[0]+uy*l*un,Y=a[1]-ux*l*un,Z=Math.max(0,a[2]-1.6)+h*un*.8,s=this.scr(X,Z,Y);return [s.x,s.y,this.px(X,Y)*un]}const x=f.x1-ux*Rr*(1-k)+uy*l*un,y=f.y1-uy*Rr*(1-k)-ux*l*un,a=this.scr(x,h*un*.8,y);return [a.x,a.y,this.px(x,y)*un]},a=this.scr(f.x0,1.8,f.y0),t=this.scr(f.x1,1.8,f.y1),g=this.scr(f.x1,0,f.y1);try{return CUPFX.draw(c,f,{cx:a.x,cy:a.y,tx:t.x,ty:t.y,gy:g.y,bh:this.px(f.x0,f.y0)*un,W:this.W,H:this.H,p,len:Rr/un})&&f.t<4}catch(e){return false}});c.globalAlpha=1;
    for(const [p,o] of this.objs){if(p.hide||G.state==='replay'||(G.acro||G.save||G.dive)&&!G.M.plain)continue;const own=b.own===p;if(p===G.ctrl&&!G.auto||own){const s=this.scr(p.x,p.z+(o.top||3)+.5,p.y);c.fillStyle=p.team?'#ff7a6a':'#ffe08a';c.strokeStyle='#120c18';c.lineWidth=3;c.beginPath();c.moveTo(s.x-8,s.y-12);c.lineTo(s.x+8,s.y-12);c.lineTo(s.x,s.y-2);c.closePath();c.stroke();c.fill();if(p===G.ctrl&&!G.auto){const w=38,y=s.y-22;c.fillStyle='#120a04';c.fillRect(s.x-w/2-2,y-2,w+4,8);c.fillStyle='#3a2a1a';c.fillRect(s.x-w/2,y,w,4);c.fillStyle=p.en>28?'#7be04a':'#ff7a4a';c.fillRect(s.x-w/2,y,w*p.en/100,4)}}}
    /* 멋진 슛 이름: 화면 왼쪽 위에 크게 */
    if(G.shout){const S=G.shout;S.t+=dt||.016;if(S.t>1.5)G.shout=null;else{const f=clamp(this.W*.055,30,52)*(S.t<.12?1+(.12-S.t)*7:1),x=this.W>this.H?this.W*.24:this.W*.5;c.globalAlpha=S.t>1.2?(1.5-S.t)/.3:1;c.save();c.translate(x,this.H*.27);c.rotate(-.07);this.text(c,S.s,0,0,f,'#ffe27a');c.restore();c.globalAlpha=1}}
    for(const t of G.tags){const o=this.objs.get(t.p),s=this.scr(t.p.x,t.p.z+((o&&o.top)||3)+1.4,t.p.y);c.globalAlpha=t.t>.75?(1-t.t)*4:1;this.text(c,t.s,s.x,s.y-20-t.t*16,19,t.c)}c.globalAlpha=1;
    const ga=$('#sGa');if(ga){const h=G.hold;ga.hidden=!h||h.k!=='shoot';if(h&&h.k==='shoot'&&G.ctrl){const s=this.scr(G.ctrl.x,G.ctrl.z+4.6,G.ctrl.y);ga.style.transform=`translate(${Math.round(clamp(s.x-70,h.aim&&this.W>this.H?232:6,this.W-146))}px,${Math.round(Math.max(66,s.y-(h.aim?84:52)))}px)`;ga.className='sGa '+h.k;ga.firstChild.style.width=clamp(gaugeP(h),0,1)*100+'%'}}},
  dispose(){window.removeEventListener('resize',this._rs);const r=this.r;this.r=null;this.drops=null;try{this.sc.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose()}})}catch(e){}try{r.dispose();r.forceContextLoss&&r.forceContextLoss();r.domElement.remove()}catch(e){}this.objs=new Map()}};

/* ---------- 위에 뜨는 것들 ---------- */
function hud(){if(!G)return;const g=G,s=$('#sScore');if(!s)return;{const a=!!(g.acro||g.chase||g.freeze>0||g.dive&&g.state!=='replay')&&!g.M.plain;if(g.acl!==a){g.acl=a;$('#soc').classList.toggle('acro',a)}}const T=g.score.join(' : ');if(s.textContent!==T)s.textContent=T;const c=$('#sClock');c.textContent=g.mode==='turn'?`${g.min||0}분`:g.mode==='pk'?`${Math.max(g.pk?g.pk[0].length:0,1)}번째`:`${Math.ceil(g.left)/60|0}:${String(Math.ceil(g.left)%60).padStart(2,'0')}`;
  const a=$('#sSpA');if(a){a.style.width=g.sp[0]+'%';a.parentNode.classList.toggle('full',g.sp[0]>=100)}
  if(g.askEnd){const now=performance.now();if(!g.askL)g.askL=now;const dt=(now-g.askL)/1000;g.askL=now;g.askT-=Math.min(.1,dt);$('#sTb').style.width=clamp(g.askT/g.askS,0,1)*100+'%';if(g.demo){const w=Math.min(2.2,g.askS*.44),B=()=>$('#sAsk .ops [data-i="'+g.askOk+'"]'),a0=g.askD;g.askD+=Math.min(.1,dt);if(a0<.5&&g.askD>=.5&&g.askW){const q=document.createElement('p');q.className='dmAw';q.innerHTML='<b>자동</b>'+esc(g.askW);$('#sAsk .hd').append(q);$('#sAsk .tb').hidden=true;sfx('el_tick1',.4)}if(a0<w&&g.askD>=w)JDDemo.press(B());if(g.askD>=w+.4)return g.askEnd(g.askOk)}if(g.askT<=0)g.askEnd(Math.random()*g.ops.filter(o=>!o.sup).length|0)}else g.askL=0;
  const pb=$('#sPass');if(pb&&g.ctrl){const has=g.ball.own&&g.ball.own.team===0;if(g.lastHas!==has){g.lastHas=has;pb.lastChild.textContent=has?'패스':'바꾸기';$('#soc').classList.toggle('def',!has)}{const w=has?(g.ctrl.mvK?{ph:'팬텀',gd:'개다리',ms:'마르세유',ut:'유턴',sp:'사포'}[g.ctrl.mvK]:'드리블'):'막기',e=$('#sDr').lastChild;if(e.textContent!==w){e.textContent=w;$('#sDr').classList.toggle('mv',has&&!!g.ctrl.mvK)}}{const w=has?'슛':airOK(g.ctrl)?(g.air?'준비!':'공중 슛'):'태클',e=$('#sShoot').lastChild;if(e.textContent!==w){e.textContent=w;$('#sShoot').classList.toggle('air',!has&&w!=='태클')}}const k=$('#sSk'),can=!has||g.ctrl.sup;if(k){k.classList.toggle('no',!can);k.classList.toggle('full',can&&g.sp[0]>=100);k.firstChild.style.setProperty('--p',100-g.sp[0]+'%')}$('#sDr').classList.toggle('no',g.ctrl.en<(has?SC.en.dribble:SC.en.block));if(!has&&!airOK(g.ctrl))$('#sShoot').classList.toggle('no',g.ctrl.en<SC.en.tackle);else $('#sShoot').classList.remove('no')}}
function banner(t,ms){const b=$('#sBan');if(!b)return;b.textContent=t;b.classList.remove('on');void b.offsetWidth;b.classList.add('on');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('on'),ms||1000)}
/* 카드 소리(sfx/)에 없으면 배틀 소리(poke/sfx)에서. 12/25 전에는 차는 소리·골 소리가 안 나고 있었음 */
const OWNS=/^el_(card|slap1|swoosh1|swoosh2|reveal|reveal2|spark1|coin|lvup|chime3|drama3|grand1|bpop1|ding1|tick1|aura|cheer|whistle)$/;
function sfx(k,v){try{if(OWNS.test(k))P().play(k,v);else B()._snd&&B()._snd(k,v)}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function css(){if($('#socCss'))return;const s=document.createElement('style');s.id='socCss';s.textContent=`
#soc{position:fixed;inset:0;z-index:80;background:#140f0a;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none;font-family:"Black Han Sans",sans-serif;color:#f4dca0}#soc [hidden]{display:none!important}#soc button{font-family:inherit;border:0;cursor:pointer;color:inherit}
#soc .sFld,#soc .sFld canvas{position:absolute;inset:0;width:100%;height:100%}#soc .ov{pointer-events:none}
#soc .sTop{position:absolute;left:50%;top:max(2px,env(safe-area-inset-top));transform:translateX(-50%);width:min(60vw,470px);aspect-ratio:200/25;background:url(ui/bt/top.png) center/100% 100% no-repeat;image-rendering:pixelated;display:grid;grid-template-columns:1fr 20% 1fr;align-items:center}
#soc .sTop .nm{font-size:clamp(12px,1.9vmax,16px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 9%;text-shadow:0 2px 0 #1a0f08}#soc .sTop .foe{text-align:right}#soc .sTop b{text-align:center;font-size:clamp(18px,3vmax,27px);color:#ffe9a8;text-shadow:0 2px 0 #1a0f08;white-space:nowrap}
#soc .sTop i{position:absolute;left:50%;top:92%;transform:translateX(-50%);font-style:normal;font-size:15px;color:#ffe9a8;background:#2a1a0c;padding:1px 10px;box-shadow:0 0 0 2px #b98032;white-space:nowrap}
#soc .sSp{position:absolute;left:max(12px,env(safe-area-inset-left));top:12px;width:min(17vw,150px);height:14px;background:#1c0f0a;box-shadow:0 0 0 2px #d9a441,0 0 0 4px #2a1508}#soc .sSp i{display:block;height:100%;background:repeating-linear-gradient(90deg,#ff5ad0 0 8px,#1d1410 8px 10px);box-shadow:inset 0 4px 0 #ffffff55}#soc .sSp:after{content:'기술 게이지';position:absolute;left:0;top:18px;font-size:13px;text-shadow:0 2px 0 #1a0f08}#soc .sSp.full{animation:sF .4s steps(2) infinite}#soc .sSp.full:after{content:'기술 준비 끝!';color:#ffe27a}@keyframes sF{50%{filter:brightness(1.5)}}
#soc .sBan{position:absolute;left:50%;top:33%;transform:translate(-50%,-50%) scale(.5);opacity:0;font-size:clamp(34px,8vmin,74px);color:#ffe9a8;text-shadow:0 4px 0 #5a2e08,3px 0 #5a2e08,-3px 0 #5a2e08,0 -3px #5a2e08,0 8px 0 #2a1404;white-space:nowrap;pointer-events:none;transition:transform .12s steps(3),opacity .12s}@media(orientation:portrait){#soc .sBan{top:40%;width:92%;white-space:normal;word-break:keep-all;text-align:center;line-height:1.15;font-size:clamp(28px,8vw,60px)}}#soc .sBan.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
#soc .sRep{position:absolute;left:14px;top:16px;padding:5px 14px;background:#b3262e;color:#fff2c4;font-size:19px;box-shadow:0 0 0 3px #1a0f08;opacity:0}#soc .sRep.on{opacity:1;animation:sF .8s steps(2) infinite}#soc.rep:before,#soc.rep:after{content:'';position:absolute;left:0;right:0;height:11%;background:#000;z-index:1}#soc.rep:before{top:0}#soc.rep:after{bottom:0}#soc.rep .sRep{z-index:2}#soc.rep .sTop,#soc.rep .sSp,#soc.rep .joy,#soc.rep .btns{visibility:hidden}
#soc .sCut{position:absolute;inset:0;pointer-events:none;overflow:hidden}#soc .bd{position:absolute;left:-6%;right:-6%;top:26%;height:48%;background:linear-gradient(180deg,#0009,transparent 26%,transparent 74%,#0009),repeating-linear-gradient(180deg,#ffffff18 0 2px,transparent 2px 14px),var(--c);transform:rotate(-5deg);box-shadow:0 0 0 4px #fff,0 0 0 9px #0009;overflow:hidden;animation:sBd .95s cubic-bezier(.1,.9,.2,1) both}#soc .bd .ci{position:absolute;left:12%;top:-40%;height:190%;width:auto;aspect-ratio:300/418;transform:rotate(7deg);animation:sCi .95s cubic-bezier(.1,.9,.2,1) both}#soc .bd.foe .ci{left:auto;right:12%}#soc .bd b{position:absolute;right:9%;bottom:22%;font-size:clamp(34px,12vmin,76px);color:#fff;text-shadow:0 4px 0 #000a,3px 0 #000a,-3px 0 #000a}#soc .bd small{position:absolute;right:9.5%;top:18%;font-size:21px;color:#ffffffdd;text-shadow:0 2px 0 #0008}#soc .bd.foe b,#soc .bd.foe small{right:auto;left:9%}@keyframes sBd{0%{clip-path:inset(0 100% 0 0)}22%,86%{clip-path:inset(0)}100%{clip-path:inset(0 0 0 100%)}}@keyframes sCi{0%{translate:-60% 0}25%{translate:0 0}100%{translate:6% 0}}
#soc .sGa{position:absolute;left:0;top:0;width:140px;height:17px;background:linear-gradient(90deg,#26180e 62%,#7a5a10 62% 84%,#26180e 84% 93%,#6a1616 93%);box-shadow:0 0 0 2px #ffe9a8,0 0 0 5px #1a0f08;pointer-events:none}#soc .sGa i{display:block;height:100%;background:linear-gradient(90deg,#4fc8ff 0 87px,#ffe04a 87px 118px,#ff9a3a 118px 130px,#ff4a3a 130px);background-size:140px 100%;box-shadow:inset 0 5px 0 #ffffff55,3px 0 0 #fff}#soc .sGa:after{position:absolute;left:0;top:-22px;font-size:14px;color:#ffe9a8;text-shadow:0 2px 0 #1a0f08,1px 0 #1a0f08,-1px 0 #1a0f08;content:'슛 게이지'}#soc .sGa.pass{background:linear-gradient(90deg,#26180e 55%,#1a4a6a 55%)}#soc .sGa.pass i{background:linear-gradient(90deg,#7be04a 0 77px,#4fc8ff 77px);background-size:140px 100%}#soc .sGa.pass:after{content:'패스 게이지 (길면 띄우기)'}#soc .sGa em{display:none}
#soc .sTim{position:absolute;left:50%;bottom:16%;width:min(70vw,460px);transform:translateX(-50%);text-align:center}#soc.m-turn .sTim,#soc.m-pk .sTim{bottom:5%}#soc .sTim .bar{position:relative;height:30px;background:#26180e;box-shadow:0 0 0 3px #d9a441,0 0 0 6px #1a0f08}#soc .sTim em{position:absolute;left:37%;width:26%;top:0;bottom:0;background:#2f7d3c}#soc .sTim em:after{content:'';position:absolute;left:29%;width:42%;top:0;bottom:0;background:#ffd23a}#soc .sTim .bar i{position:absolute;top:-8px;bottom:-8px;width:8px;margin-left:-4px;background:#fff;box-shadow:0 0 0 3px #1a0f08}#soc .sTim p{margin:12px 0 0;font-size:19px;text-shadow:0 2px 0 #1a0f08}
#soc .joy{position:absolute;left:max(18px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));width:clamp(120px,36vmin,176px);aspect-ratio:1;border-radius:50%;background:radial-gradient(#1a0f0866 54%,#3a2410b0 55%);box-shadow:inset 0 0 0 4px #b98032c0,0 0 0 3px #1a0f08a0;touch-action:none}#soc .joy i{position:absolute;left:29%;top:29%;width:42%;height:42%;background:url(ui/bt/skill.png) center/100% 100%;image-rendering:pixelated;pointer-events:none}
#soc .btns{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));width:clamp(176px,54vmin,264px);aspect-ratio:1/.86}#soc .sBtn{position:absolute;padding:0;width:37%;aspect-ratio:1;background:url(ui/bt/skill.png) center/100% 100%;image-rendering:pixelated;font-size:clamp(15px,4.3vmin,22px);color:#ffe9a8;text-shadow:0 2px 0 #120a04,2px 0 #120a04,-2px 0 #120a04,0 -2px #120a04;filter:drop-shadow(0 4px 0 #120a04);touch-action:none}#soc .sBtn span{position:relative}#soc .sBtn.bSh{right:0;bottom:0;width:47%;font-size:clamp(20px,6.2vmin,32px)}#soc .sBtn.bPs{right:50%;bottom:0;width:40%}#soc .sBtn.bDr{right:0;bottom:55%;width:38%}#soc .sBtn.bSk{right:43%;bottom:49%;width:40%}#soc .sBtn.bSh:before,#soc .sBtn.bPs:before,#soc .sBtn.bDr:before{content:'';position:absolute;inset:20%;border-radius:50%;background:#b3262e}#soc .sBtn.bPs:before{background:#2563b0}#soc .sBtn.bDr:before{background:#2f7d3c}#soc.def .sBtn.bPs:before{background:#5a5048}
#soc .sBtn .cd{position:absolute;inset:18%;border-radius:50%;background:conic-gradient(#1a0f08e0 var(--p,0%),#c83aa8 0)}#soc .sBtn:not(.sk) .cd{display:none}#soc .sBtn.bSk.full{animation:sF .4s steps(2) infinite}#soc .sBtn.on{transform:translateY(3px);filter:brightness(1.35)}#soc .sBtn.no{filter:grayscale(.8) brightness(.65)}#soc.sv .btns,#soc.sv .joy,#soc.sv .sGk{visibility:hidden}#soc .sSave{position:absolute;left:0;right:0;top:27%;bottom:max(10px,env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:8px;z-index:5;pointer-events:none}#soc .sSave .r{margin-top:auto;width:min(92vw,760px);justify-content:space-between;pointer-events:auto}#soc .sSave .r button:nth-child(2){margin-top:26px}#soc .sSave b{font-size:clamp(20px,3.4vmax,30px);color:#ffe27a;text-shadow:0 2px 0 #1a0f08,2px 0 0 #1a0f08,-2px 0 0 #1a0f08,0 -2px 0 #1a0f08}#soc .sSave .t{width:min(60vw,320px);height:10px;background:#1c0f0a;box-shadow:0 0 0 2px #d9a441,0 0 0 4px #2a1508}#soc .sSave .t i{display:block;height:100%;background:#ffc93a}#soc .sSave .r{display:flex}#soc .sSave .sBtn{position:relative!important;inset:auto!important;width:clamp(84px,12vmax,104px)!important;height:clamp(84px,12vmax,104px)!important;font-size:clamp(17px,2.6vmax,22px)!important}#soc .sGk{position:absolute;right:max(10px,env(safe-area-inset-right));top:calc(max(6px,env(safe-area-inset-top)) + 48px);padding:6px 10px;font-size:14px;color:#ffe9a8;background:#2a1a0c;box-shadow:inset 0 0 0 2px #b98032;z-index:4}#soc .btns,#soc .joy{transition:opacity .12s}#soc.acro .btns,#soc.acro .joy{opacity:.18}#soc .sBtn.air{color:#fff3b0;animation:sAirB .3s steps(2) infinite}@keyframes sAirB{50%{filter:brightness(1.5)}}#soc .sBtn.mv{color:#fff3b0;filter:drop-shadow(0 0 5px #ffc83a) drop-shadow(0 4px 0 #120a04)}#soc .btns.one .sBtn{width:56%}
#soc .mvR{margin:0;font-size:22px;color:#e2d2b0}#soc .mvR:empty{display:none}#soc .mvR.up{font-size:28px;color:#ffe94a;text-shadow:0 3px 0 #1a0f08;animation:smv .6s cubic-bezier(.2,1.8,.4,1)}@keyframes smv{0%{transform:scale(.2)}100%{transform:none}}#soc .rws{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}#soc .rws .rw{margin:0!important}@media(orientation:landscape) and (max-height:480px){#soc .sRes .box{width:min(92vw,640px)!important;margin-top:52px!important;border-width:14px!important;display:grid;grid-template-columns:30% 1fr;column-gap:12px;align-items:center}#soc .rw0{grid-column:1/-1;margin-top:-70px!important;width:210px!important}#soc .mvR.up{font-size:22px}#soc .tro{grid-row:2/8;height:42vh!important;margin:0 auto!important}#soc .sRes .box:not(.win)>*{grid-column:1/-1}#soc .sc{font-size:34px!important;line-height:1.1}#soc .st{margin:0 0 4px!important;font-size:13px!important}#soc .tier img{width:44px!important}#soc .tier:not(:empty){grid-template-columns:44px 1fr!important;margin:4px 0!important}#soc .rws .rw{font-size:14px!important;padding:3px 8px!important}#soc .sRes .row{margin-top:4px!important}}#soc.aim .btns .sBtn:not(.on){opacity:.16}#soc.aim .btns .sBtn.on{opacity:.55}#soc.aim .joy{opacity:.35}#soc.aim .sBan{visibility:hidden}#soc .sCmd{position:absolute;left:max(10px,env(safe-area-inset-left));top:44px;display:grid;grid-template-columns:repeat(2,auto);gap:5px;pointer-events:none}#soc .sCmd span{display:flex;align-items:center;gap:4px;padding:1px 8px 1px 3px;background:#1a0f08d9;box-shadow:0 0 0 2px #6a4a22;font-size:15px;color:#cbb488}#soc .sCmd span svg{width:30px;height:30px;overflow:visible}#soc .sCmd path{fill:none;stroke:#cbb488;stroke-width:4.5;stroke-linejoin:round}#soc .sCmd .o{stroke:#0008;stroke-width:9}#soc .sCmd b{font-weight:400}#soc .sCmd .on{background:#7a1f1c;box-shadow:0 0 0 2px #ffd75a,0 0 0 4px #1a0f08;color:#fff2c4}#soc .sCmd .on path:not(.o){stroke:#ffe27a}
#soc>.dmBt{top:max(4px,env(safe-area-inset-top));right:calc(max(10px,env(safe-area-inset-right)) + 92px);z-index:2}#soc>.dmSay{top:calc(min(60vw,470px)*.125 + 32px)}#soc .sBtn.dmHit{border-radius:50%}#soc.m-coach>.dmSay{top:calc(min(60vw,470px)*.125 + 32px)}#soc .hd p.dmAw{animation:sUp .18s steps(3)}#soc .hd p.dmAw b{background:#2f7d3c}#soc .hd .tb[hidden]{display:none}#soc.rep>.dmBt,#soc.rep>.dmSay{visibility:hidden}#soc.sv>.dmSay{top:auto;bottom:128px}#soc .sX{position:absolute;right:max(10px,env(safe-area-inset-right));top:10px;padding:7px 12px;background:#2a1a0c;color:#f3dca0;font-size:14px;box-shadow:0 0 0 2px #c9a24a,0 0 0 4px #1a0f08;z-index:3}
#soc .sAsk{position:absolute;left:50%;bottom:max(8px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(97vw,900px);border:14px solid transparent;border-image:url(ui/kit/pn_small.webp) 22 fill/14px stretch;animation:sUp .18s steps(4)}@keyframes sUp{0%{translate:0 40%;opacity:0}}#soc .hd{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px}#soc .hd em{font-style:normal;color:#ffe27a;font-size:17px}#soc .hd p{margin:0;font-size:19px;color:#1a0f08;background:#ffe9a8;padding:3px 12px 3px 4px}#soc .hd p b{background:#b3262e;color:#fff2c4;padding:1px 8px;margin-right:8px;font-size:15px}#soc .tb{flex:1 0 120px;height:8px;background:#1c0f0a;box-shadow:0 0 0 2px #b98032}#soc .tb i{display:block;height:100%;background:#ffd23a}
#soc .ops{display:flex;gap:7px;margin-top:8px}#soc .ops button{flex:1;min-width:0;display:flex;align-items:center;gap:8px;text-align:left;border:11px solid transparent;border-image:url(ui/kit/tab_off.webp) 14 fill/10px stretch;background:none;padding:2px 0}#soc .ops button.sup{border-image-source:url(ui/kit/bt_red.webp);border-image-slice:26 30 fill}#soc .ops i{flex:none;width:28px;height:28px;display:grid;place-items:center;font-style:normal;font-size:19px;background:#a8262c;color:#fff2c4;box-shadow:0 0 0 2px #1a0f08}#soc .ops b{display:block;font-size:18px;color:#fff2d0;font-weight:400;word-break:keep-all;line-height:1.15}#soc .ops small{font:700 13px "Gothic A1",sans-serif;color:#e2c99a}#soc .ops button:active{filter:brightness(1.3)}
#soc .tier{display:none}#soc .tier:not(:empty){display:grid;grid-template-columns:58px 1fr;gap:10px;align-items:center;text-align:left;margin:6px 0 2px;padding:0 8px;box-sizing:border-box}#soc .tier img{width:58px;image-rendering:pixelated}#soc .tier b{font-size:20px;font-weight:400}#soc .tier small{font:700 13px "Gothic A1",sans-serif;color:#d9c090}#soc .tier .xp{height:10px;background:#1a0f08;box-shadow:0 0 0 2px #6b4a22;margin:4px 2px}#soc .tier .xp i{display:block;height:100%;background:linear-gradient(#ffe48a 0 40%,#e2a02e 40%)}#soc .rw{margin:3px!important}#soc .sRes{position:absolute;inset:0;display:none;place-items:center;background:#000a;z-index:4}#soc .sRes.on{display:grid}#soc .sRes .box{position:relative!important;left:auto!important;top:auto!important;right:auto!important;bottom:auto!important;height:auto!important;overflow:visible!important;width:min(92vw,460px);box-sizing:border-box;border:18px solid transparent;border-image:url(ui/kit/pn_small.webp) 22 fill/18px stretch;text-align:center;margin-top:46px}#soc .rw0{position:relative;width:240px;margin:-74px auto 0}#soc .rw0 img{width:100%;display:block;image-rendering:pixelated}#soc .rw0 h2{position:absolute;left:24%;right:24%;top:59%;height:20%;margin:0;display:grid;place-items:center;font-weight:400;font-size:26px;color:#ffeeb0;text-shadow:0 2px 0 #3a1406}#soc .tro{height:min(26vh,150px);display:block;margin:0 auto -4px}#soc .lose .rw0 img{filter:grayscale(.8)}#soc .sc{margin:2px 0;font-size:44px;color:#ffe9a8;text-shadow:0 3px 0 #1a0f08}#soc .st{margin:0 0 8px;font:700 15px "Gothic A1",sans-serif;color:#f1dcb0}#soc .rw{display:inline-block;padding:4px 12px;background:#1c0f0a;box-shadow:0 0 0 2px #b98032;font-size:17px}#soc .row{display:flex;gap:8px;justify-content:center;margin-top:10px}#soc .row button{border:14px solid transparent;border-image:url(ui/kit/bt_red.webp) 26 30 fill/14px 16px stretch;background:none;padding:2px 12px;font-size:20px;color:#fff2c4}#soc .row .b2{border-image-source:url(ui/kit/bt_gold.webp)}
@media (orientation:landscape) and (max-width:830px){#soc .sTop{width:52vw}}@media (orientation:landscape){#soc>.dmSay{top:auto!important;bottom:calc(max(6px,env(safe-area-inset-bottom)) + 12px);font-size:17px}#soc.sv>.dmSay{bottom:128px}#soc.m-turn>.dmSay,#soc.m-pk>.dmSay{bottom:auto;top:calc(min(60vw,470px)*.125 + 32px)!important}}@media (orientation:portrait){#soc>.dmBt{right:max(8px,env(safe-area-inset-right));top:104px}#soc .sGk{top:154px}#soc>.dmSay{top:186px}#soc .sCmd{top:104px}#soc .ops{flex-direction:column}#soc .sTop{width:min(78vw,470px);top:44px}#soc .sSp{top:12px;width:34vw}#soc .sSp:after{left:auto;right:-96px;top:-2px}#soc .sBan{top:28%}}
`;document.head.append(s)}
window.JDSoccer={open,_cancel:cancelOpen,SC,_auto:()=>{if(G)G.auto=1},_state:()=>G,_tick:tick,_press:press,_release:release,_step:s=>{for(let i=0;i<s*60&&G&&!G.over;i++){if(G.freeze>0){G.freeze=0;const f=G.fcb;G.fcb=null;$('#sCut').innerHTML='';f&&f()}if(G.state==='replay')G.st=0;if(G.save)saveDone(null);if(G.acro&&!G.M.plain){acroStep(1/60);continue}if(G.acro)acroStep(1/60);step(1/60,1/60)}}};
})();
