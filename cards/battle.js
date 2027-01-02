/* 정도 카드 배틀 v1 '원정대' (2026-12-22)
   2.5D 전장(three.js) 위에 포켓몬 어드벤처 스프라이트를 세워서 싸워요.
   - 대장 = 덱 대표 포켓몬(직접 앞뒤로 움직임, 대장 기술)
   - 카드를 내면 소환, 에너지가 차오르고 강화 가능, 요새포
   - 희귀도가 높을수록 비싸고 세며 기술이 많아요. C·U는 기술 없음. ex는 필살기
   - 기술 연출 = 포켓몬 어드벤처 PKFX, 전투 계산은 연출과 따로(1/30초 고정)
   밸런스 숫자는 전부 아래 BT 한곳. 설계: GPT 1·2차 정제안(2026-12-22) + 관장님 결정 */
(function(){
'use strict';
const BT={
  fieldLen:1000, baseHp:2200, baseHitCap:.08, siegeMul:2.1, otAtk:1.7, matchSec:100, overtimeSec:35, overtimeMul:2,
  tick:1/30, maxUnits:7, /* 한데 뭉치지 않게 14→7 (종호 님 12/23 "너무 붙게하지마") */ space:{same:.82,near:.66,far:.3,foe:.96,reach:.55,push:70}, /* 몸 너비의 몇 배만큼 떨어져 서나: 같은 줄·옆줄·상대 */ skGap:.72, skSideGap:.12, /* 뒷줄도 싸움 (종호 님 12/24 "뒤에있는애들 서서 구경만해 스킬안쓰고"): 친구에게 막히면 back.r 안의 상대에게 던지고(피해 back.m 배), 몸으로 때리는 기술도 멀면 날려서 씀 */ back:{r:285,m:.6,i:1.15}, skFirst:.4, /* 기술은 한 번에 하나씩 */ skDmg:1.3, maxMeleePerTarget:3, heavyCost:12, 
  /* 등급마다 한 덱(대장까지)에 몇 장까지. 종호 님 12/24 "등급별로 몇개씩만 사용제한하는 것도 좋겠다". 여기 없는 C·U 는 마음껏 */
  limit:[['UR·AN·IM',['UR','AN','IM'],1],['SSR·SAR·SR',['SSR','SAR','SR'],2],['S·AR·RR',['S','AR','RR'],3],['R',['R'],3]],
  maxHeavy:2,
  energyStart:9, energyCaps:[15,18,21,25], energyIntervals:[0.95,0.78,0.65,0.54], koEnergy:1, /* 쓰러뜨리면 에너지 */ march:1.9, marchDist:230, /* 싸울 상대가 멀면 빨리 걷기 */ skillCdMul:0.50,
  /* 역전: 요새 체력이 이 비율 아래로 처음 내려갈 때 반격(밀쳐 내기+에너지), 밀리는 쪽은 에너지가 조금 빨리 참 */
  burst:{at:[.66,.33],reach:420,push:125,dmg:90,energy:4}, behind:.6, /* 상대 에너지 빠르기: 친구 덱 friend, 연습 cpuMul. 연달아 지면 down 만큼 느려지고(최대 4번), 연달아 이기면 up 만큼 빨라짐(최대 4번). 가짜 손님 시험으로 정함 12/23 */ foeMul:{friend:.56,down:.1,up:.1,max:4}, cpuMul:.18, cpuBase:.5, /* 연습 상대의 때리는 힘: 연습에서 3번 이길 때까지는 살살, 그 뒤에는 연달아 진 만큼만 약해짐 */ cpuSoft:{first:.5,wins:3,down:.12,min:.5}, /* 연습 상대는 에너지가 천천히 참 */ press:{line:.42,mul:.3}, energyUpgrade:[5,7,9],
  deckSize:8, hand:4,
  /* 희귀도: 비용·체력·공격·방어·재소환 대기·기술 수·기술 배율·범위·연출 크기·기술 쿨·첫 기술 준비 */
  R:{C:{c:2,h:1,a:1,d:1,re:2,sk:1,sm:1.05,ar:.8,fs:.7,cd:13,first:6},U:{c:3,h:1.15,a:1.13,d:1.04,re:3,sk:1,sm:1.2,ar:.8,fs:.75,cd:12,first:5.5},
     R:{c:4,h:1.32,a:1.22,d:1.08,re:4,sk:1,sm:1.55,ar:.85,fs:.8,cd:10,first:5},
     RR:{c:5,h:1.5,a:1.32,d:1.12,re:5,sk:1,sm:1.8,ar:1,fs:1,cd:10,first:4.5},AR:{c:5,h:1.5,a:1.32,d:1.12,re:5,sk:1,sm:1.8,ar:1,fs:1,cd:10,first:4.5},
     S:{c:6,h:1.68,a:1.42,d:1.16,re:6,sk:1,sm:1.95,ar:1.05,fs:1.1,cd:9.5,first:4},
     SR:{c:8,h:1.95,a:1.56,d:1.2,re:8,sk:2,sm:2.15,ar:1.12,fs:1.2,cd:9,first:3.5},SAR:{c:9,h:2.12,a:1.65,d:1.24,re:9,sk:2,sm:2.15,ar:1.12,fs:1.2,cd:9,first:3.5},
     SSR:{c:10,h:2.3,a:1.74,d:1.28,re:10,sk:2,sm:2.35,ar:1.18,fs:1.3,cd:9,first:3.2},
     IM:{c:12,h:2.6,a:1.86,d:1.33,re:13,sk:2,sm:2.55,ar:1.25,fs:1.4,cd:8.5,first:3},
     UR:{c:14,h:2.95,a:2,d:1.4,re:16,sk:3,sm:2.8,ar:1.32,fs:1.5,cd:8,first:2.5},AN:{c:15,h:3.1,a:2.08,d:1.42,re:18,sk:3,sm:2.8,ar:1.32,fs:1.5,cd:8,first:2.5}},
  gradeMul:{7:1,8:1.02,9:1.04,10:1.06},
  /* 역할: 체력·공격·방어·이동·사거리·공격 간격 */
  ROLE:{tank:{h:1.75,a:.65,d:1.55,v:.7,r:48,i:1.45,ko:'방어'},melee:{h:1.05,a:1.3,d:1,v:1,r:52,i:1,ko:'근접'},
        ranged:{h:.72,a:1.08,d:.75,v:.88,r:190,i:1.35,ko:'원거리'},rush:{h:.8,a:.92,d:.8,v:1.7,r:45,i:.85,ko:'돌격'},
        support:{h:.9,a:.55,d:.9,v:.95,r:150,i:1.5,ko:'지원'}},
  roleType:{tank:['STEEL','ROCK','GROUND'],melee:['FIGHTING','DARK','DRAGON'],ranged:['FIRE','ICE','GHOST'],rush:['ELECTRIC','FLYING','BUG'],support:['GRASS','FAIRY','PSYCHIC','WATER']},
  lane:{tank:0,melee:0,ranged:-1,support:-1,rush:1},laneZ:64,laneZ0:200,
  /* 기술 종류별 판정: 범위·최대 대상·피해 보정·쿨 보정 */
  KIND:{melee:{r:65,n:1,m:1.15,t:1},projectile:{r:240,n:1,m:1,t:1},pulse:{r:100,n:5,m:.65,t:1.15},beam:{r:280,n:5,m:.75,t:1.15},
        zone:{r:85,n:5,m:.7,t:1.25,reach:220},delayed:{r:105,n:6,m:.9,t:1.25,reach:230,wait:.8},leap:{r:60,n:3,m:.85,t:1.05,move:120},
        vanish:{r:50,n:1,m:1.2,t:1.05,move:135},roll:{r:40,n:4,m:.7,t:1.05,move:170}},
  TRAIT:{tankGuard:.18,tankRange:90,meleeThird:1.45,meleePush:12,rangedFlee:65,rangedStep:35,rangedCd:5,rushRun:120,rushMul:1.7,rushPush:25,rushCd:8,healEvery:6,healPct:.08,healMax:65,healRange:140},
  skillReach:{melee:75,projectile:240,beam:280,zone:220,delayed:230,pulse:100,leap:180,vanish:185,roll:170},
  /* 맞는 모양 = 눈에 보이는 연출과 같게(12/23 종호 님: "알맞게 써져야지 알맞게 타격되야하고").
     reach 닿는 거리, r 퍼지는 크기, n 최대 몇 명, wait 맞을 때까지, tick 나눠 맞는 수 */
  SHAPE:{beam:{reach:290,n:6,wait:.5,tick:3},cone:{reach:200,n:6,wait:.45,tick:3},shot:{reach:265,r:42,n:3,spl:.5},spin:{reach:265,r:46,n:3,spl:.6},strike:{reach:255,r:98,n:6,wait:.62},rise:{reach:225,r:88,n:6,wait:.48},hit:{reach:95,r:30,n:2,spl:.5,wait:.24}},
  skillBaseRatio:.35,       // 기술이 요새에 주는 피해 비율
  ult:{hold:7, /* 내 필살기는 눌러서 쓰고, 이만큼 안 누르면 저절로 */ charge:100,basic:10,skill:25,hurt10:8,mul:1.55,area:1.2,fx:1.35,minLife:5},
  exKoEnergy:2,
  type:{4:1.6,2:1.35,1:1,.5:.75,.25:.6,0:.45},
  hero:{hp:2.4,atk:1.25,def:1.2,spd:95,respawn:8,baseMul:.18,skillCd:8,follow:0,home:300},
  cannon:{cd:38,start:.2,dmg:150,push:85,reach:300},
  /* 계급: [이름, 이 점수부터, 글자색] 그림은 ui/kit/t0~t7 (포켓 나이츠 결투장 엠블럼) */ tiers:[['브론즈',0,'#e2a878'],['실버',10,'#dfe8f2'],['골드',25,'#ffd75a'],['에메랄드',50,'#6ff0a0'],['다이아',90,'#9fdcff'],['루비',140,'#ff8a94'],['자수정',200,'#d3a8ff'],['챔피언',280,'#ffe27a']],
  /* 모험(혼자 하기): 맵 10개 × 5판, 5번째는 대장전. 종호 님 12/23 "싱글모드도 있으면 재밌을듯 스테이지 있고 / 물론 pvp가 엔드컨텐츠"
     en 상대 에너지 빠르기(첫 판→끝 판), boss 대장전에 더함, down 같은 판에서 질 때마다 쉬워짐(최대 5번), star 별 조건 [내 요새 체력, 초] */
  adv:{per:5,en:[.12,.72],boss:.04,down:.1,star:[.5,65],ladder:['C','U','R','RR','AR','S','SR','SAR','SSR','IM','UR'],
    ch:[['meadow',['GRASS','BUG','NORMAL']],['sakura',['FAIRY','PSYCHIC']],['dusk',['FLYING','FIGHTING']],['rain',['WATER','ELECTRIC']],['desert',['GROUND','ROCK']],['snow',['ICE','NORMAL']],['ice',['ICE','WATER','STEEL']],['castle',['STEEL','DRAGON','FIGHTING']],['night',['GHOST','DARK','POISON']],['lava',['FIRE','DRAGON']]],
    nm:{meadow:'봄 들판',sakura:'벚꽃 길',dusk:'노을 숲',rain:'비 오는 숲',desert:'모래 폐허',snow:'눈 덮인 숲',ice:'얼음 동굴',castle:'옛 성',night:'달빛 숲',lava:'용암 땅'}},
  /* 순위 점수 */ pt:{win:3,up:5,lose:1,same:3}, winGold:10,abGold:[0,10,5],abUrl:'/arcade/tft/',goldWinLimit:5,firstWinPack:1,rankWin:3,rankLose:1,
  view:{width:680,minH:600,fov:28,tilt:19,ease:.25,dead:.4,lookY:60,lookZ:-110,unit:1,landMax:1040,landUp:.065,modes:[['넓게',430,540],['보통',330,440],['크게',245,330]],stage:{width:380,minH:380,tilt:17,unit:1.14}},
  sprScale:1.55,bodyH:54,dmgMul:2,
  /* 실시간 대결에만: 둘 다 사람이면 가운데에서 서로 막혀 요새가 안 깎임(봇 시험 16판 중 10판이 흠집 없음).
     en 에너지 빠르기, 줄다리기: 싸우는 줄이 가운데에서 dead 넘게 밀리면 밀린 요새가 1초마다 깎임(끝까지 밀리면 dps, 연장엔 ot 배) */
  rt:{en:.7,dead:25,dps:160,ot:1.6,/* 밀리는 쪽 에너지가 더 빨리 참(보통 behind .6) */behind:1.2},
  ai:{think:.55}
};
const TYPES=['NORMAL','FIRE','WATER','ELECTRIC','GRASS','ICE','FIGHTING','POISON','GROUND','FLYING','PSYCHIC','BUG','ROCK','GHOST','DRAGON','DARK','STEEL','FAIRY'];
const CH={NORMAL:{ROCK:.5,GHOST:0,STEEL:.5},FIRE:{FIRE:.5,WATER:.5,GRASS:2,ICE:2,BUG:2,ROCK:.5,DRAGON:.5,STEEL:2},WATER:{FIRE:2,WATER:.5,GRASS:.5,GROUND:2,ROCK:2,DRAGON:.5},
ELECTRIC:{WATER:2,ELECTRIC:.5,GRASS:.5,GROUND:0,FLYING:2,DRAGON:.5},GRASS:{FIRE:.5,WATER:2,GRASS:.5,POISON:.5,GROUND:2,FLYING:.5,BUG:.5,ROCK:2,DRAGON:.5,STEEL:.5},
ICE:{FIRE:.5,WATER:.5,GRASS:2,ICE:.5,GROUND:2,FLYING:2,DRAGON:2,STEEL:.5},FIGHTING:{NORMAL:2,ICE:2,POISON:.5,FLYING:.5,PSYCHIC:.5,BUG:.5,ROCK:2,GHOST:0,DARK:2,STEEL:2,FAIRY:.5},
POISON:{GRASS:2,POISON:.5,GROUND:.5,ROCK:.5,GHOST:.5,STEEL:0,FAIRY:2},GROUND:{FIRE:2,ELECTRIC:2,GRASS:.5,POISON:2,FLYING:0,BUG:.5,ROCK:2,STEEL:2},
FLYING:{ELECTRIC:.5,GRASS:2,FIGHTING:2,BUG:2,ROCK:.5,STEEL:.5},PSYCHIC:{FIGHTING:2,POISON:2,PSYCHIC:.5,DARK:0,STEEL:.5},BUG:{FIRE:.5,GRASS:2,FIGHTING:.5,POISON:.5,FLYING:.5,PSYCHIC:2,GHOST:.5,DARK:2,STEEL:.5,FAIRY:.5},
ROCK:{FIRE:2,ICE:2,FIGHTING:.5,GROUND:.5,FLYING:2,BUG:2,STEEL:.5},GHOST:{NORMAL:0,PSYCHIC:2,GHOST:2,DARK:.5},DRAGON:{DRAGON:2,STEEL:.5,FAIRY:0},
DARK:{FIGHTING:.5,PSYCHIC:2,GHOST:2,DARK:.5,FAIRY:.5},STEEL:{FIRE:.5,WATER:.5,ELECTRIC:.5,ICE:2,ROCK:2,STEEL:.5,FAIRY:2},FAIRY:{FIRE:.5,FIGHTING:2,POISON:.5,DRAGON:2,DARK:2,STEEL:.5}};
const TKO={NORMAL:'노말',FIRE:'불꽃',WATER:'물',ELECTRIC:'전기',GRASS:'풀',ICE:'얼음',FIGHTING:'격투',POISON:'독',GROUND:'땅',FLYING:'비행',PSYCHIC:'에스퍼',BUG:'벌레',ROCK:'바위',GHOST:'고스트',DRAGON:'드래곤',DARK:'악',STEEL:'강철',FAIRY:'페어리'};
const TCOL={NORMAL:'#a8a878',FIRE:'#f08030',WATER:'#6890f0',ELECTRIC:'#f8d030',GRASS:'#78c850',ICE:'#98d8d8',FIGHTING:'#c03028',POISON:'#a040a0',GROUND:'#e0c068',FLYING:'#a890f0',PSYCHIC:'#f85888',BUG:'#a8b820',ROCK:'#b8a038',GHOST:'#705898',DRAGON:'#7038f8',DARK:'#705848',STEEL:'#b8b8d0',FAIRY:'#ee99ac'};
const rawEff=(at,defT)=>(defT||[]).reduce((m,t)=>m*((CH[at]||{})[t]??1),1);
const eff=(at,defT)=>{const r=rawEff(at,defT);return BT.type[r]??(r>2?1.6:r>1?1.35:r===1?1:r>=.5?.75:r>0?.6:.45)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

const PK='../poke/';
const P=()=>window.__P;const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const loadScript=(src,ms)=>new Promise((res,rej)=>{const s=document.createElement('script');const t=setTimeout(()=>rej(new Error('script slow')),ms||12000);s.src=src;s.onload=()=>{clearTimeout(t);res()};s.onerror=()=>{clearTimeout(t);rej(new Error('script'))};document.head.append(s)});

/* ---------- 자료 ---------- */
let META=null,RZ=null,DEX=null,FORMS=null,MOVES=null,LEARN=null,DEXKEY=null;
async function loadData(){if(META)return;
  const j=u=>fetch(PK+u).then(r=>r.json());
  const [m,z,d,f,mv,ln]=await Promise.all([j('poke_meta.json'),j('rzmap.json'),j('rzdex.json'),j('rzforms.json'),j('rzmoves.json'),j('rzlearn.json')]);
  META=m;RZ=z;DEX=d;FORMS=f.f||[];MOVES=mv;LEARN=(ln&&ln.l)||{};
  DEXKEY={};for(const[k,v]of Object.entries(DEX))if(!(v[0] in DEXKEY))DEXKEY[v[0]]=k}
/* 새 무대가 안 되는 폰: 예전 화면으로 바꿔서 하던 판을 그대로 이어 감 */
let stageBad=false,R3old=null,viewOld=null;
async function stageOff(why){if(!R3.stage||stageBad)return;stageBad=true;console.log('stage off',why);const g=G;if(g)g.paused=true;const keep=g&&g.cine&&g.cine.fire;cineEnd();try{R3.dispose()}catch(e){}for(const k of Object.keys(R3))if(!(k in R3old))delete R3[k];Object.assign(R3,R3old);Object.assign(BT.view,viewOld);
  try{if(!window.THREE)await loadScript(PK+'lib/three.min.js');if(!g||G!==g)return;R3.init();for(const v of g.units)R3.add(v);g.cam=null;g.last=performance.now();g.paused=false;keep&&keep()}
  catch(e){if(G===g&&g){const id=g.mid;close();if(id)window.NET.battleVoid(id);toastAB('이 폰에서 배틀 화면을 못 열었어요')}}}
const stageX=()=>({BT,sizeOf,G:()=>G,sideOf,clamp,TCOL,broken:w=>stageOff(w),thud:(v,e)=>{if(!G)return;if(e.amp>=1)G.shake=Math.max(G.shake,.16);SND.play('og11_thud',.18+.2*e.amp)}});
async function loadStage(){if(stageBad||/[?&]stage=0/.test(location.search))return false;if(!window.JDStage)try{await loadScript('stage.js?v=20',9000)}catch(e){return false}return !!window.JDStage&&await Promise.race([JDStage.load(),new Promise(r=>setTimeout(()=>r(false),9000))])}
/* 로비 화면 위쪽 무대에 포켓몬 세우기. L=[{id,x,z,side,k,tag}] → 안 되면 false(그냥 그림 배경) */
const actor=(u,o)=>({u:{...u,size:(u.size||1)*(o.k||1)},side:o.side||'me',x:o.x,z:o.z??200,hero:0,st:'idle',fi:Math.random()*3|0,ft:0,born:-9,hp:1,max:1,hurt:0,flash:0,stop:0,dt:0,air:0,tag:o.tag||''});
async function stand(host,L,o,live0){const live=()=>live0()&&!G&&!LOBBY.lock;if(!host||!await loadStage()||!live())return false;const A=(await Promise.all(L.map(async q=>{try{const u=q.u||unitStats({id:q.id,g:8});if(!u||!u.key)return null;const spr=await sprite(u.key);return spr?actor({...u,spr},q):null}catch(e){return null}}))).filter(Boolean);
  if(!live()||!host.isConnected)return false;const tags=A.map(v=>{if(!v.tag)return null;const e=document.createElement('div');e.className='stTag';e.innerHTML=v.tag;host.append(e);return e});
  const ok=JDStage.lobby.show(BT,stageX(),host,A,{...o,after(){const R=JDStage.lobby.on;if(!R)return;A.forEach((v,i)=>{const e=tags[i];if(!e)return;const p=R.scr(v.x,(v.topY||70)+6,v.z);e.style.transform=`translate(${Math.round(p.x)}px,${Math.round(p.y)}px) translate(-50%,-100%)`})}});
  if(!ok)tags.forEach(e=>e&&e.remove());host.classList.toggle('st3',ok);return ok}
const stageOffLobby=()=>{if(window.JDStage&&JDStage.lobby)JDStage.lobby.off()};
async function loadEngines(){
  /* 새 무대(stage.js). 안 되는 기기면 예전 화면 */
  if(!R3.stage&&await loadStage()){R3old={...R3};viewOld={...BT.view};Object.assign(R3,JDStage.over(R3,stageX()));Object.assign(BT.view,BT.view.stage)}
  if(!R3.stage&&!window.THREE)await loadScript(PK+'lib/three.min.js');
  if(!window.CUPFX){try{await loadScript('fxskill.js?v=9')}catch(e){}}
  if(window.CUPFX)await CUPFX.load();
  /* 월드컵 그림을 못 받았을 때만 예전 연출 */
  if(!(window.CUPFX&&CUPFX.ready)&&!window.PKFX){try{await loadScript(PK+'pkfx.js?v=2612161200')}catch(e){}}
  if(window.PKFX)window.PKFX.flyOnly=false;
  }

/* 카드 → 실제 모습(메가·지역 모습 포함), 능력치, 타입, 기술 후보 */
function species(c){const dex=c.d,d4=String(dex).padStart(4,'0');const m=META[d4];const dk=DEXKEY[dex];const dx=dk?DEX[dk]:null;
  let base=m?{n:m.n,t:m.t,s:m.s,mv:(m.m||[]).map(x=>x.id)}:dx?{n:dx[1],t:dx[2],s:dx[3],mv:(dx[5]||[]).map(x=>String(x).toLowerCase())}:null;
  if(!base)return null;let key=RZ[d4]||null,form='';
  const nm=String(c.n).trim().replace(/\s+/g,' ').replace(/\s*ex$/i,'');
  /* 메가: '메가'+원래 이름으로 시작할 때만 (메가니움·메가자리 같은 이름은 제외) */
  if(nm.startsWith('메가'+base.n)||(/^메가/.test(nm)&&!nm.startsWith(base.n))){
    const L=FORMS.filter(f=>f[1]===dex&&f[2]==='rmega');let pick=L[0];
    if(/X$/.test(nm))pick=L.find(f=>/X/.test(f[3]))||pick;else if(/Y$/.test(nm))pick=L.find(f=>/Y/.test(f[3]))||pick;
    if(pick){key=pick[0];form='mega';base={...base,t:pick[4],s:pick[5]}}else form='mega'}
  for(const rg of ['알로라','가라르','히스이','팔데아'])if(nm.includes(rg)){const f=FORMS.find(f=>f[1]===dex&&f[2]==='rf'&&f[3].includes(rg));if(f){key=f[0];base={...base,t:f[4],s:f[5]};form='region'}}
  if(!key&&dk)key=dk;
  return {...base,key,form,dexKey:dk}}

function roleOf(s,t){const[H,A,D,Pp,Q,V]=s;const sc={tank:.35*H+.4*D+.25*Q,melee:A,ranged:Pp,rush:.8*V+.2*A,support:.55*Q+.25*Pp+.2*H};
  for(const r in sc)if((t||[]).some(x=>BT.roleType[r].includes(x)))sc[r]+=12;
  let best='tank';for(const r of ['tank','melee','ranged','rush','support'])if(sc[r]>sc[best])best=r;return best}

const ATK_KINDS=new Set(['melee','projectile','pulse','beam','zone','delayed','leap','vanish','roll']);
const ROLE_KIND={tank:['pulse','melee'],melee:['melee','leap','vanish'],ranged:['projectile','beam','zone','delayed'],rush:['leap','roll','melee'],support:['projectile','zone','pulse']};
function pickSkills(sp,role,n){if(!n)return[];const ids=new Set(sp.mv);
  const ln=LEARN[sp.key]||LEARN[sp.dexKey]||[];for(let i=1;i<ln.length;i+=2)ids.add(ln[i]);
  const cand=[];for(const id of ids){const mv=MOVES[id];if(!mv||!(mv.p>0)||!ATK_KINDS.has(mv.k))continue;
    let s=Math.min(150,mv.p);if(sp.t.includes(mv.t))s+=60;if(ROLE_KIND[role].includes(mv.k))s+=45;if(sp.mv.includes(id))s+=25;cand.push({id,mv,s})}
  const out=[];while(out.length<n&&cand.length){for(const c of cand){c.ss=c.s+(out.some(o=>o.k===c.mv.k)?-35:out.length?25:0)}
    cand.sort((a,b)=>b.ss-a.ss);const c=cand.shift();out.push({id:c.id,n:c.mv.n,t:c.mv.t,p:c.mv.p,k:c.mv.k})}
  return out}

/* 카드 한 장 → 유닛 정보 */
function unitStats(o){const c=window.__byId?window.__byId(o.id):null;if(!c||c.k!=='p'||!c.d)return null;
  const sp=species(c);if(!sp)return null;const s=sp.s.map(x=>clamp(x,30,150));
  let role=roleOf(sp.s,sp.t);const R=BT.R[c.r]||BT.R.C;if(role==='support'&&R.sm<1.5)role='ranged';
  const RO=BT.ROLE[role];const g=BT.gradeMul[o.g]||1;const lv=o.lv|0;const up=1+.04*lv;
  const ex=/ex$/i.test(String(c.n).trim());
  const u={id:o.id,g:o.g,lv,n:c.n,r:c.r,dex:c.d,types:sp.t,key:sp.key,form:sp.form,ex,role,
    hp:Math.round((130+s[0]*1.6)*RO.h*R.h*g*up),atk:Math.round((24+Math.max(s[1],s[3])*.34)*RO.a*R.a*g*up),
    def:Math.round((20+(s[2]+s[4])*.32)*RO.d*R.d),spd:(32+s[5]*.2)*RO.v,range:RO.r,interval:RO.i,
    cost:R.c,skills:pickSkills(sp,role,R.sk),size:1+({SR:.05,SAR:.07,SSR:.1,IM:.14,UR:.18,AN:.22}[c.r]||0)+(ex?.1:0)};
  u.power=u.hp+u.atk*6+u.skills.length*200;
  if(ex&&!u.skills.length)u.skills=pickSkills(sp,role,1);
  if(ex&&u.skills.length){const b=[...u.skills].sort((a,b)=>b.p-a.p)[0];u.ult={...b,n:b.n}}
  return u}

const limOf=r=>BT.limit.findIndex(l=>l[1].includes(r));
/* 등급 제한 세기: use 를 함께 넘기면 이미 쓴 것(대장·직접 고른 카드)까지 셈 */
const limOK=(use,u)=>{const k=limOf(u.r);return use.free||k<0||(use[k]||0)<BT.limit[k][2]},limAdd=(use,u,n=1)=>{const k=limOf(u.r);if(k>=0)use[k]=(use[k]||0)+n};
/* 좋은 카드가 먼저. base: 직접 고른 카드(그대로 두고 나머지만 채움) */
function bestDeck(own,use={},base=[]){use={...use};const seen={};for(const o of own){const u=unitStats(o);if(!u)continue;const k=u.dex+'|'+(u.key||u.form);if(seen[k]&&seen[k].power>=u.power)continue;seen[k]=u}
  const all=Object.values(seen).sort((a,b)=>b.power-a.power);const deck=[...base],D0=new Set(base.map(u=>u.dex));let heavy=base.filter(u=>u.cost>=BT.heavyCost).length;const put=u=>{deck.push(u);limAdd(use,u);D0.add(u.dex);if(u.cost>=BT.heavyCost)heavy++},can=u=>!deck.includes(u)&&!D0.has(u.dex)&&!(u.cost>=BT.heavyCost&&heavy>=BT.maxHeavy)&&limOK(use,u);
  const want={tank:2,melee:2,ranged:2,rush:1,support:1};
  for(const u of all){if(deck.length>=BT.deckSize)break;if(can(u)&&want[u.role]>0){want[u.role]--;put(u)}}
  for(const u of all){if(deck.length>=BT.deckSize)break;if(can(u))put(u)}
  /* 싼 카드 최소 2장 */
  const cheap=deck.filter(u=>u.cost<=4).length;if(cheap<2){const add=all.filter(u=>u.cost<=4&&can(u)).slice(0,2-cheap);for(const a of add){const rm=deck.filter(u=>u.cost>4&&!base.includes(u)).sort((a,b)=>b.cost-a.cost||a.power-b.power)[0];if(rm&&limOK(use,a)&&!D0.has(a.dex)){deck.splice(deck.indexOf(rm),1,a);D0.add(a.dex);limAdd(use,rm,-1);limAdd(use,a)}}}
  return deck}
function fillDeck(deck,ex){ex=ex||[];const pool=['a1-1','a1-4','a1-7','a1-25','a1-33','a1-56','a1-94','a1-129','a1-146','a1-196'];let i=0;
  while(deck.length<BT.deckSize&&i<pool.length*2){const u=unitStats({id:pool[i%pool.length],g:7});i++;if(u&&!deck.some(d=>d.dex===u.dex)&&!ex.includes(u.dex)){u.loan=1;deck.push(u)}}return deck}
/* 대장: 고른 대표 카드, 없으면 가장 센 카드 */
function heroFrom(deck,pick){let h=pick&&deck.find(u=>u.id===pick);if(!h)h=[...deck].sort((a,b)=>b.power-a.power)[0];
  const rest=deck.filter(u=>u!==h&&u.dex!==h.dex);const H={...h,hero:1,hp:Math.round(h.hp*BT.hero.hp),atk:Math.round(h.atk*BT.hero.atk),def:Math.round(h.def*BT.hero.def),spd:BT.hero.spd,size:h.size};
  if(!H.skills.length)H.skills=pickSkills(species(window.__byId(h.id)),h.role==='support'?'ranged':h.role,1);
  return {hero:H,rest}}

/* ---------- 소리: 포켓몬 어드벤처 효과음(poke/sfx)을 Web Audio로 미리 받아 겹치지 않게 ---------- */
const SND={ctx:null,buf:{},last:{},live:0,
  list:['k2_h1','k2_h2','k2_h3','k2_h4','k2_h5','kh_light','kh_mid','kh_heavy','kh_crit','kh_slash','hit_heavy','hit_light','crit','super_eff','not_eff',
   'el_cast1','el_cast2','el_cast3','el_cast4','el_faint','ko','land','dl_spawn','el_card','og11_thud','og11_stomp','k2_boom','k2_boom2','explosion','el_win','el_lose','el_whoosh1','dash','el_block2','dl_heal','el_charge2','dl_ult','dl_warn','crowd_gasp',
   ...TYPES.map(t=>'k2_'+t)],
  init(){if(this.ctx)return;try{this.ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
    for(const n of this.list)fetch(PK+'sfx/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>this.ctx.decodeAudioData(b)).then(d=>{this.buf[n]=d}).catch(()=>{})},
  on(){try{return localStorage.getItem('jd_rip_snd')!=='0'}catch(e){return true}},
  play(n,v=.6,rate=1){if(!this.ctx||!this.on()||document.hidden)return;if(this.ctx.state==='suspended')this.ctx.resume();const b=this.buf[n];if(!b)return;const now=this.ctx.currentTime;
    if(this.last[n]&&now-this.last[n]<.06)return;if(this.live>=8&&v<.7)return;this.last[n]=now;
    const s=this.ctx.createBufferSource();s.buffer=b;s.playbackRate.value=rate*(0.94+Math.random()*.12);const g=this.ctx.createGain();g.gain.value=v;s.connect(g).connect(this.ctx.destination);this.live++;s.onended=()=>this.live--;s.start()}};
/* 배틀 음악(bgm/, 직접 지음. 만드는 법: 인계 05_files/bgm_make.py). len = 한 바퀴 초. 맵마다 어울리는 곡, 마지막 35초는 조금 빨라짐 */
const BGM={vol:.3,cur:null,buf:{},list:{run:['1_dolgyeok',256*15/152],pop:['2_malang',256*15/126],dojang:['3_dojang',256*15/138],boss:['4_boss',256*15/168]},
  map:{dusk:['run','dojang'],night:['dojang','run'],meadow:['pop','run'],sakura:['dojang','pop'],snow:['pop','dojang'],rain:['run','dojang'],desert:['dojang','run'],castle:['boss'],lava:['boss'],ice:['boss','run']},last:'',old:[],
  clear(){for(const c of this.old){try{c.s.stop()}catch(e){}try{c.g.disconnect()}catch(e){}}this.old=[]},
  async play(th){this.stop();this.clear();if(!SND.ctx||!SND.on())return;const L=(this.map[th]||Object.keys(this.list)),a=L.filter(k=>k!==this.last),k=pick(a.length?a:L);this.last=k;const [f,len]=this.list[k],tok=this.tok={};
    try{const b=this.buf[f]||(this.buf[f]=await fetch('bgm/'+f+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(x=>SND.ctx.decodeAudioData(x)));if(this.tok!==tok||!G||G.over)return;const s=SND.ctx.createBufferSource(),g=SND.ctx.createGain(),t=SND.ctx.currentTime;s.buffer=b;s.loop=true;s.loopStart=.1;s.loopEnd=.1+len;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(this.vol,t+.8);s.connect(g).connect(SND.ctx.destination);s.start(0,.1);this.cur={s,g}}catch(e){}},
  duck(k){const c=this.cur;if(c)c.g.gain.setTargetAtTime(this.vol*k,SND.ctx.currentTime,.12)},fast(){if(this.cur)this.cur.s.playbackRate.setTargetAtTime(1.07,SND.ctx.currentTime,.4)},
  stop(f){this.tok=null;const c=this.cur;this.cur=null;if(!c)return;this.old.push(c);try{const t=SND.ctx.currentTime;c.g.gain.setTargetAtTime(0,t,f||.15);c.s.stop(t+(f||.15)*6)}catch(e){}}};
document.addEventListener('visibilitychange',()=>{const c=SND.ctx;if(!c)return;if(document.hidden)c.suspend();else if(G)c.resume()});
const pick=a=>a[Math.floor(Math.random()*a.length)];

/* ---------- 스프라이트 시트 ---------- */
const SPR={};
function loadImg(src){return new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src})}
async function sprite(key){if(!key)return null;if(SPR[key])return SPR[key];
  const p=(async()=>{try{const m=await (await fetch(PK+'rz/'+key+'/'+key+'.pmd.json')).json();const A={};
    for(const st of ['walk','attack','shoot','hurt','faint','idle','charge']){const a=m.anims[st];if(!a)continue;const im=await loadImg(PK+'rz/'+key+'/'+a.f+'-Anim.png');if(im){const o={...a,im,rows:Math.max(1,Math.round(im.height/a.h)),cols:Math.max(1,Math.round(im.width/a.w))};measure(o);A[st]=o}}
    if(A.walk||A.idle)return A}catch(e){}delete SPR[key];return null})();
  SPR[key]=p;return p}
/* 늦게 오는 그림은 계속 다시 받음 (카드가 걸어다니지 않게) */
async function lateSpr(u,my){for(let i=0;i<20&&my===START&&!u.spr;i++){const a=await sprite(u.key);if(a){u.spr=a;return}await new Promise(r=>setTimeout(r,1500))}}

/* 그림에서 실제로 칠해진 위·아래 줄을 찾아 발이 땅에 딱 붙게 (PMD 칸은 위아래 빈칸이 커요) */
function measure(o){try{const c=document.createElement('canvas');c.width=o.im.width;c.height=o.im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(o.im,0,0);
  const row=Math.min(o.rows-1,2);const d=x.getImageData(0,row*o.h,o.im.width,o.h).data;let top=o.h,bot=0;
  for(let yy=0;yy<o.h;yy++){const off=yy*o.im.width*4;for(let xx=0;xx<o.im.width;xx++)if(d[off+xx*4+3]>40){if(yy<top)top=yy;if(yy>bot)bot=yy;break}}let lf=o.w,rt=0;for(let yy=0;yy<o.h;yy++)for(let xx=0;xx<o.w;xx++)if(d[(yy*o.im.width+xx)*4+3]>40){if(xx<lf)lf=xx;if(xx>rt)rt=xx}if(rt>lf)o.bw=rt-lf+1;
  if(bot>top){o.top=top/o.h;o.bot=(bot+1)/o.h}}catch(e){}}

/* ---------- 전투 ---------- */
let G=null,raf=0,START=0;
function newSide(deck,hero,isAi,rnd){const d=[...deck];if(rnd)for(let i=d.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[d[i],d[j]]=[d[j],d[i]]}else d.sort(()=>Math.random()-.5);if(!d.slice(0,BT.hand).some(u=>u.cost<=4)){const j=d.findIndex(u=>u.cost<=4);if(j>=BT.hand){const t=d[0];d[0]=d[j];d[j]=t}}
  return {deck:d,hand:d.slice(0,BT.hand),queue:d.slice(BT.hand),energy:BT.energyStart,elv:0,base:BT.baseHp,ai:isAi,think:1,cannon:BT.cannon.cd*(1-BT.cannon.start),heroU:hero,hero:null,heroDead:0,heroCd:6,move:0,reuse:{}}}
/* 전장 그림을 미리 받아 둠: 까만 화면으로 시작하지 않게 */
let ART=null;const preArt=()=>ART||(ART=Promise.all(['bt_ground_px.png','bt_far_px.png','bt_mid_px.png','bt_fort_me_b0.webp','bt_fort_foe_b0.webp','bt/tray.png','bt/top.png','bt/gem.png','bt/egauge.png','bt/efill.png'].map(f=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>r(i);i.src='ui/'+f}))));
async function start(myDeck,myHero,foeDeck,foeHero,foe,ok){const my=++START,live=()=>my===START&&(!ok||ok());preArt();await Promise.all([loadData(),loadEngines()]);
  const all=[...myDeck,...foeDeck,myHero,foeHero];
  const ready={};await Promise.race([Promise.all(all.map(u=>u.key&&sprite(u.key).then(a=>{ready[u.key]=a}))),new Promise(r=>setTimeout(r,12000))]);
  await Promise.race([Promise.all([preArt(),Promise.resolve(P().preload(myDeck.map(u=>u.id))).catch(()=>{})]),new Promise(r=>setTimeout(r,8000))]);
  for(const u of all)u.spr=u.key?(ready[u.key]||null):null;
  for(const u of all)if(!u.spr&&u.key)lateSpr(u,my);for(let i=0;i<30&&live()&&(!myHero.spr||!foeHero.spr);i++)await new Promise(r=>setTimeout(r,400));if(!live())return false;let on=null;if(foe.on){if(all.some(u=>!u.spr))throw new Error('sprite');on=await foe.on.gate(cupOn());if(!live())return false}const okH=(h,d)=>h.spr?h:{...(d.find(u=>u.spr&&u.ult)||d.find(u=>u.spr)||h)};myHero=okH(myHero,myDeck);foeHero=okH(foeHero,foeDeck);if(!myHero.spr||!foeHero.spr)throw new Error('sprite');cutLoad(all);  if(cupOn())await CUPFX.preload(all,MOVES,4000);if((G&&!G.over)||!live())return false;foe.mid='';if(foe.uid&&!foe.cpu){foe.mid=await window.NET.battleBegin(foe.uid);if(!live()){window.NET.battleVoid(foe.mid);return false}}
  try{
  G={soft:foe.cpu&&!foe.stg?cpuSoft():1,t:0,acc:0,...(on?(r=>{const A=(w,a)=>newSide(a?myDeck:foeDeck,a?myHero:foeHero,false,r),f=foe.on.role==='a',x=A(0,f),y=A(0,!f);return {on:foe.on,rt:1,rnd:r,me:f?x:y,foe:f?y:x}})(on.rnd):{me:newSide(myDeck,myHero,false),foe:newSide(foeDeck,foeHero,true)}),units:[],ev:[],fx:[],nums:[],foeName:foe.n,foeUid:foe.uid||'',theme:on?on.th:foe.stg?foe.th:window.JDBattle.theme,easy:!!foe.cpu,stg:foe.stg?foe:null,foeMul:on?1:foe.stg?advSpeed(foe.i):foeSpeed(!!foe.cpu),mid:foe.mid||'',last:performance.now(),over:false,paused:false,seq:0,cut:0,shake:0,zoom:0,stats:{},boss1:!!foe.raid};
  LOBBY.lock=1;stageOffLobby();buildUI();try{R3.init()}catch(e){if(!R3.stage)throw e;G.units=[];await stageOff(e);if(!G)throw e}SND.init();if(on&&G.on.role==='b'){spawnHero(G.foe,'foe');spawnHero(G.me,'me')}else{spawnHero(G.me,'me');spawnHero(G.foe,'foe')}if(foe.raid){G.rd={...foe.raid};JDRaid.begin(G,raidX())}
  P().play('el_drama3',.7);if(!foe.raid)banner('배틀 시작!');BGM.play(R3.thName||'');G.cam=-200;cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);return true}
  catch(e){cancelAnimationFrame(raf);try{R3.dispose()}catch(x){}G=null;const el=$('#bt');if(el)el.remove();LOBBY.lock=0;if(foe.mid)window.NET.battleVoid(foe.mid);foe.mid='';throw e}}
const sideOf=w=>w==='me'?G.me:G.foe;const other=w=>w==='me'?'foe':'me';
function mkUnit(u,who,x){let lane=BT.lane[u.role]??0;if(G&&G.units){const n=[-1,0,1].map(l=>G.units.filter(v=>!v.dead&&v.side===who&&v.lane===l).length);if(n[lane+1]>Math.min(...n))lane=n.indexOf(Math.min(...n))-1}const jz=BT.laneZ0+lane*BT.laneZ+((G&&G.rnd||Math.random)()*16-8);
  return {id:++G.seq,side:who,u,lane,x,z:0,lz:0,hp:u.hp,max:u.hp,cd:.5,skCd:((BT.R[u.r]||{}).first||0)*BT.skFirst,skI:0,
    st:'walk',fi:0,ft:0,hurt:0,dead:0,dt:0,push:0,born:G.t,z:jz,lz:jz,ult:0,ultUsed:0,buff:{},air:0,flash:0}}
function spawnHero(S,who){const x=who==='me'?60:BT.fieldLen-60;const v=mkUnit(S.heroU,who,x);v.hero=1;v.lane=0;if(S.heroUlt)v.ultUsed=1;v.z=BT.laneZ0;v.lz=BT.laneZ0;S.hero=v;G.units.push(v);R3.add(v);entrance(v)}
function canDeploy(S,u){if(G.on){if(G.on.ap){if(G.on.role==='b')return ''}else if(G.on.sent[u.id]>performance.now())return 'sent'}if(!u.spr)return 'load';if(u.cost>S.energy)return 'energy';const mine=G.units.filter(v=>v.side===(S===G.me?'me':'foe')&&!v.dead&&!v.hero);
  if(mine.length>=BT.maxUnits)return 'full';if(u.cost>=BT.heavyCost&&mine.filter(v=>v.u.cost>=BT.heavyCost).length>=BT.maxHeavy)return 'heavy';
  if((S.reuse[u.id]||0)>G.t)return 'wait';return ''}
/* 연달아 이긴·진 기록은 친구전과 연습이 따로. 중간에 그만둔 판은 세지 않음 */
const stKey=cpu=>cpu?'jd_bt_stc':'jd_bt_stf',streak=cpu=>{try{return +(localStorage.getItem(stKey(cpu))||0)||0}catch(e){return 0}};
const cpuWins=()=>{try{return +(localStorage.getItem('jd_bt_cw')||0)||0}catch(e){return 0}};function cpuSoft(){const C=BT.cpuSoft;return cpuWins()<C.wins?C.first:clamp(1+Math.min(0,streak(true))*C.down,C.min,1)}
function foeSpeed(cpu){const F=BT.foeMul,k=clamp(streak(cpu),-F.max,F.max);return cpu?BT.cpuMul*(k<0?1+k*.06:1+k*.12):F.friend+(k<0?k*F.down:k*F.up)}
function streakAdd(res,cpu){if(res==='draw')return;const k=streak(cpu);try{localStorage.setItem(stKey(cpu),res==='win'?Math.max(0,k)+1:Math.min(0,k)-1)}catch(e){}}
/* 실시간 대결: 누른 것은 바로 하지 않고 두 폰에 같이 보냄 */
const rtSend=(k,a,key)=>{if(!G.on||G.on.ap)return false;if(key){if(G.on.sent[key]>performance.now())return true;G.on.sent[key]=performance.now()+1600}RT.H.send(G.on,k,a);return true};
function deploy(S,u,who){if(!G||G.over||G.paused)return false;if(canDeploy(S,u))return false;if(rtSend('d',u.id,u.id))return true;if(who==='me')S.lastDep=G.t;const x=who==='me'?70:BT.fieldLen-70;const v=mkUnit(u,who,x);G.units.push(v);R3.add(v);
  S.energy-=u.cost;S.reuse[u.id]=G.t+(BT.R[u.r]||BT.R.C).re;const i=S.hand.indexOf(u);S.queue.push(u);S.hand[i]=S.queue.shift();
  entrance(v);if(who==='me'){SND.play('el_card',.6)}SND.play(['SR','SAR','SSR','IM','UR','AN'].includes(u.r)||u.ex?'dl_spawn':'land',.45);return true}
function entrance(v){const r=v.u.r;const big=['SR','SAR','SSR','IM','UR','AN'].includes(r)||v.u.ex;
  R3.burst(v,big?1.4:.8);if(['IM','UR','AN'].includes(r)){G.shake=Math.max(G.shake,.25);P().play('el_grand1',.35)}
  if(big&&v.side==='me')say(v,v.u.n)}
/* 적 찾기: 앞쪽에서 가장 가까운 적(유닛·대장) */
function dist(a,b){const dx=a.x-b.x,dz=(a.z-b.z)*.22;return Math.sqrt(dx*dx+dz*dz)}
function enemyNear(v,range){let best=null,bd=1e9;for(const e of G.units){if(e.dead||e.side===v.side)continue;const d=dist(v,e);if(d<bd){bd=d;best=e}}return best&&bd<=range?[best,bd]:[best,bd]}
/* 몸 너비(싸움터 단위): 화면에 보이는 크기와 같은 셈 */
function sizeOf(v){if(v.sz)return v.sz;const A=v.u.spr;if(!A)return {h:50,w:46};const w=A.walk||A.idle,b=Math.max(8,((w.bot||.8)-(w.top||.2))*(w.h||32)),nat=clamp(b/25,.7,1.42),h=BT.bodyH*v.u.size*(.3+.7*nat)*(v.hero?1.12:1)*BT.view.unit;/* 가로 폰과 세로 폰은 그리는 크기(unit)가 달라서, 실시간 대결의 몸 너비는 unit 을 뺀 값으로 */return v.sz={h,s:h/b,w:clamp((w.bw||24)*(G&&G.on?h/BT.view.unit:h)/b,26,118),nat}}
const gapOf=(a,b,k)=>(sizeOf(a).w+sizeOf(b).w)/2*k;
/* 서로 떨어져 서기: 겹치면 뒤쪽이 물러남 */
function spread(dt){const P=BT.space,U=G.units;for(let i=0;i<U.length;i++){const a=U[i];if(a.dead)continue;for(let j=i+1;j<U.length;j++){const b=U[j];if(b.dead)continue;const foe=a.side!==b.side,dl=Math.abs((a.lane||0)-(b.lane||0)),k=foe?P.foe:dl===0?P.same:dl===1?P.near:P.far;if(!k)continue;const g=gapOf(a,b,k),d=Math.abs(a.x-b.x);if(d>=g)continue;const m=Math.min(P.push*dt,(g-d)/2+.1);
  if(foe){const me=a.side==='me'?a:b,o=me===a?b:a;me.x-=m;o.x+=m}else{const dir=a.side==='me'?1:-1;let back=(a.x-b.x)*dir<0?a:b;if(Math.abs(a.x-b.x)<1)back=a.id>b.id?a:b;if(!(back.hero&&back.side==='me'&&G.me.move))back.x-=m*1.6*dir}}}
  for(const v of U)if(!v.dead)v.x=clamp(v.x,8,BT.fieldLen-8)}
const reachOf=(v,t)=>v.u.range>=100||!t?v.u.range:Math.max(v.u.range,gapOf(v,t,1)+sizeOf(v).w*BT.space.reach);
function engaged(t){let n=0;for(const v of G.units)if(!v.dead&&v.tgt===t&&v.u.range<100)n++;return n}
function dmgOf(a,t,mul,type){const e=eff(type,t.u.types);const ot=G.t>BT.matchSec-BT.overtimeSec?BT.otAtk:1;return Math.max(1,Math.round((a.side==='foe'?G.soft||1:1)*ot*BT.dmgMul*a.u.atk*mul*e*100/(100+t.u.def*.65)*(a.buff.atkT>G.t?1.25:1)))}
function hurt(t,d,a,crit,type,who){if(t.dead)return;const TR=BT.TRAIT;if(t.boss){d=JDRaid.hurt(t,d,type);if(!d)return}
  if(!t.hero||true){for(const g of G.units){if(g!==t&&!g.dead&&g.side===t.side&&g.u.role==='tank'){const behind=(t.side==='me'?g.x-t.x:t.x-g.x);if(behind>=0&&behind<=TR.tankRange&&Math.abs(g.z-t.z)<90){d=Math.max(1,Math.round(d*(1-TR.tankGuard)));if(g.guardFx==null||G.t-g.guardFx>1.2){g.guardFx=G.t;R3.spark(g,'STEEL',false)}break}}}}if(t.buff.shield>0){const s=Math.min(t.buff.shield,d);t.buff.shield-=s;d-=s}if(t.guardT>G.t)d=Math.max(1,Math.round(d*(1-HUD26.T.guard.cut)))
  t.hp-=d;t.hurt=.22;t.flash=crit?.12:.08;t.stop=crit?.09:.05;if(a)a.stop=Math.max(a.stop||0,crit?.07:.03);const pre=t.hp+d;
  const ef=type?rawEff(type,t.u.types):1;if(crit||ef>1){SND.play(type?'k2_'+type:'kh_heavy',.55);if(ef>1)SND.play('super_eff',.35)}else SND.play(pick(['k2_h1','k2_h2','k2_h3','k2_h4','k2_h5','kh_light']),.32,window.JDFeel?JDFeel.rate(G.t):1);
  if(crit&&d>t.max*.25)G.shake=Math.max(G.shake,.18);
  if(t.u.ult&&!t.ultUsed){t.lost=(t.lost||0)+d;const k=Math.floor(t.lost/(t.max*.1));if(k>(t.lostK||0)){t.ult+=BT.ult.hurt10*(k-(t.lostK||0));t.lostK=k}}
  {const o=t.num;if(o&&o.t<.45&&G.nums.includes(o)){o.v+=d;o.t=Math.min(o.t,.08);o.e=o.e||crit;o.u=o.u||G.ultHit;o.x=t.x}else G.nums.push(t.num={x:t.x,z:t.z,t:0,v:d,e:crit,u:G.ultHit,h:t.boss?100+Math.random()*40:t.topY,col:type?TCOL[type]:null})}
  if(t.hp<=0){t.dead=1;if(t.ultTap&&!t.ultUsed&&t.side==='me')banner('쓰러져서 필살기를 못 썼어요');t.st='faint';t.fi=0;t.ft=0;SND.play(t.hero?'ko':'el_faint',t.hero?.7:.45);R3.burst(t,1.2);
    if(t.u.ex&&!t.hero&&!G.rd){const S=sideOf(other(t.side));S.energy=Math.min(BT.energyCaps[S.elv],S.energy+BT.exKoEnergy);say(t,'ex 쓰러짐! 상대 에너지 +'+BT.exKoEnergy)}
    if(t.hero){const S=sideOf(t.side);S.heroDead=G.t+BT.hero.respawn;if(!G.rd)banner(t.side==='me'?'우리 대장이 쓰러졌어요':'상대 대장을 쓰러뜨렸어요!',1)}
    if((a||who)&&!t.hero&&!t.u.ex){const S=sideOf(a?a.side:who);S.energy=Math.min(BT.energyCaps[S.elv],S.energy+BT.koEnergy);if((a?a.side:who)==='me')G.nums.push({x:t.x,z:t.z,t:-.25,txt:'에너지 +'+BT.koEnergy})}if(a){G.stats[a.side+a.u.id]=(G.stats[a.side+a.u.id]||0)+1}}}
function hitBase(a,mul){if(G.rd){if(a.side==='me'&&!G.rd.b.dead)hurt(G.rd.b,dmgOf(a,G.rd.b,mul,a.u.types[0]),a,false,a.u.types[0]);return}const S=sideOf(other(a.side));const ot=G.t>BT.matchSec-BT.overtimeSec?BT.otAtk:1;const d=Math.min(Math.round(BT.baseHp*BT.baseHitCap),Math.max(1,Math.round(a.u.atk*mul*BT.siegeMul*ot*(G.easy&&a.side==='foe'?BT.cpuBase:1)*(a.hero?BT.hero.baseMul:1))));G.baseDmg=G.baseDmg||{me:0,foe:0};G.baseDmg[a.side]+=d;const b0=S.base/BT.baseHp;S.base=Math.max(0,S.base-d);for(const k of BT.burst.at)if(b0>k&&S.base/BT.baseHp<=k&&S.base>0)fortBurst(S,other(a.side));SND.play(pick(['og11_thud','og11_stomp']),.45);
  G.nums.push({x:a.side==='me'?BT.fieldLen-30:30,z:0,t:0,v:d,base:1});R3.baseHit(a.side==='me'?'foe':'me',d);a.stop=Math.max(a.stop||0,d>=60?.09:.05);SND.play(d>=60?'og11_thud':'og11_stomp',d>=60?.55:.3)}
/* 요새 반격: 붙어 있던 적을 밀쳐 내요 */
function fortBurst(S,w){const B=BT.burst,bx=w==='me'?40:BT.fieldLen-40,dir=w==='me'?1:-1;S.energy=Math.min(BT.energyCaps[S.elv],S.energy+B.energy);G.shake=.5;R3.cannon(w);SND.play('k2_boom',.8);banner(w==='me'?'우리 요새 반격! 에너지 +'+B.energy:'상대 요새가 반격해요!');
  G.ev.push({at:G.t+.2,fn:()=>{for(const e of G.units){if(e.dead||e.side===w||(e.x-bx)*dir>B.reach)continue;hurt(e,B.dmg,null,true,'NORMAL');e.push+=B.push*dir*(e.u.role==='tank'?.7:1)}}})}
/* 일반 공격 */
function basicAttack(v,t,isBase,far){v.st='attack';v.fi=0;v.ft=0;const type=v.u.types[0];
  const thr=far||v.u.range>100;const delay=thr?Math.max(.15,(isBase?Math.abs(v.x-(v.side==='me'?BT.fieldLen:0)):dist(v,t))/700):.22;
  if(thr)R3.shot(v,t,isBase,type,delay);
  G.ev.push({at:G.t+delay,fn:()=>{if(v.dead)return;
    if(isBase){hitBase(v,1);return}if(t.dead)return;const TR=BT.TRAIT;let mul=far?BT.back.m:1,push=3,big=false;
    if(v.u.role==='melee'&&!far){v.combo=(v.comboT===t?v.combo+1:1);v.comboT=t;if(v.combo>=3){v.combo=0;mul=TR.meleeThird;push=TR.meleePush;big=true;say(v,'연속 공격!')}}
    if(!far&&v.u.role==='rush'&&v.runFrom!=null&&Math.abs(v.x-v.runFrom)>=TR.rushRun&&(!v.rushT||G.t-v.rushT>TR.rushCd)){v.rushT=G.t;mul=TR.rushMul;push=TR.rushPush;big=true;say(v,'돌격!');G.shake=Math.max(G.shake,.12)}
    v.runFrom=null;const d=dmgOf(v,t,mul,type);hurt(t,d,v,big,type);t.push+=push*(v.side==='me'?1:-1);
    if(v.u.ult&&!v.ultUsed)v.ult+=BT.ult.basic;R3.spark(t,type,false);{const F=R3.fx&&R3.fx[R3.fx.length-1];if(F&&F.kind==='spark'&&!thr)F.sw=v.side==='me'?1:-1}P().play('el_bpop1',.22)}})}
/* 기술 */
const farS={};
function shapeOf(v,sk){const S=shapeOf0(v,sk);if(S.m!=='hit')return S;const [t,d]=enemyNear(v,9999);if(!t||d<=S.reach||v.hero&&v.side==='me'&&!cupOn()&&!(G&&G.on))return S;const k=sk.id+'|'+v.u.r;let F=farS[k];if(!F||!F.cup&&cupOn()){let q=null;try{q=cupOn()?CUPFX.pick({...sk,id:'throw',k:'projectile'},v.u.r,{kd:'shot'}):null}catch(e){}F=farS[k]={...BT.SHAPE.shot,m:'shot',cup:!!q,q}}return F}
const shapeOf0=(v,sk)=>{const k='sh_'+sk.id;if(v[k]&&(v[k].cup||!cupOn()))return v[k];let q=null;try{q=cupOn()?CUPFX.pick(sk,v.u.r,MOVES[sk.id]):null}catch(e){}const m=q?q.m:({beam:'beam',projectile:'shot',delayed:'strike',zone:'rise',pulse:'rise'})[sk.k]||'hit';const S={...BT.SHAPE[m],m,cup:!!q};if(m==='hit'&&['leap','vanish','roll'].includes(sk.k))S.reach=BT.skillReach[sk.k];S.q=q;return v[k]=S};
const isLine=m=>m==='beam'||m==='cone';
/* 이 자리에 쓰면 누가 맞나 [상대, 몫]. 고를 때와 때릴 때 같이 씀 (GPT 검수 12/23) */
const bigOf=(v,ult)=>((BT.R[v.u.r]||BT.R.R).ar||1)*(ult?BT.ult.area:1);
function hitList(v,S,big,ox,oz,cx,cz,t,slack){const dir=v.side==='me'?1:-1,L=[],D=Math.max(30,(cx-ox)*dir);for(const e of G.units){if(e.dead||e.side===v.side)continue;let on=0;const a=(e.x-ox)*dir;
    if(isLine(S.m)){const w=S.m==='cone'?(16+Math.max(0,a)*.24)*big:36*big,z=oz+(cz-oz)*clamp(a/D,0,1);if(a>-12&&a<=S.reach+(slack||0)&&(Math.abs(e.z-z)<w||e===t&&Math.abs(e.z-z)<w+40))on=1}
    else{const h=Math.sqrt((e.x-cx)**2+((e.z-cz)*.6)**2);/* hypot 은 폰마다 끝자리가 다를 수 있음 */if(e===t&&h<=S.r*big+20)on=1;else if(h<=S.r*big)on=S.spl||1}
    if(on)L.push([e,on])}return L.sort((a,b)=>(b[0]===t)-(a[0]===t)||b[1]-a[1]||dist(v,a[0])-dist(v,b[0])).slice(0,S.n)}
/* 누구에게 쓸지: 닿는 상대 중에서 여럿이 같이 맞는 자리가 먼저, 그다음 상성 */
function skillTarget(v,sk,ult){const S=shapeOf(v,sk),dir=v.side==='me'?1:-1,baseX=v.side==='me'?BT.fieldLen-30:30,big=bigOf(v,ult);let best=null,bs=0;
  for(const t of G.units){if(t.dead||t.side===v.side)continue;const d=dist(v,t);if(d>S.reach||(t.x-v.x)*dir<-30)continue;let sc=0;for(const [e,w] of hitList(v,S,big,v.x,v.z,t.x,t.z,t))sc+=w*(.55+.45*eff(sk.t,e.u.types));sc*=(1-.12*d/S.reach)*(t.hero?1.08:1);if(sc>bs){bs=sc;best=t}}
  if(best)return {t:best,ok:1,s:bs};if(Math.abs(baseX-v.x)<=S.reach)return {t:null,ok:1,s:.5};return {ok:0,s:0}}
/* 여러 기술 중 지금 제일 알맞은 것. 방금 쓴 건 조금 덜 고름 */
function chooseSkill(v){let b=null,bs=0;for(const sk of v.u.skills){const T=skillTarget(v,sk);if(!T.ok)continue;const s=T.s*clamp(.75+sk.p/320,.85,1.25)*((BT.KIND[sk.k]||{m:1}).m)*(v.lastSk===sk.id?.72:1);if(s>bs){bs=s;b=sk}}return b}
function castSkill(v,sk,ult){const ST=skillTarget(v,sk,ult);if(!ST.ok)return false;const S=shapeOf(v,sk),K=BT.KIND[sk.k]||BT.KIND.projectile,R=BT.R[v.u.r]||BT.R.R,dir=v.side==='me'?1:-1,t0=ST.t;v.lastSk=sk.id;
  const pw=clamp(.75+sk.p/320,.85,1.25);let mul=(ult?R.sm*BT.ult.mul:R.sm*BT.skDmg)*pw*K.m;if(v.hero&&!(R.sm>1.5))mul=1.6*pw*K.m;
  const big=bigOf(v,ult),baseX=v.side==='me'?BT.fieldLen-30:30;
  v.st=v.u.spr&&v.u.spr.shoot&&S.m!=='hit'?'shoot':'attack';v.fi=0;v.ft=0;
  const fire=()=>{if(!G||G.over)return;let t=t0;
    /* 그림이 지나가는 동안 상대가 쓰러졌으면 다시 찾음. 닿는 상대가 없으면 필살기를 돌려줌 */
    if(t&&t.dead){const a=v.dead?{ok:0}:skillTarget(v,sk,ult);if(!a.ok){if(ult&&!v.dead){v.ultUsed=0;v.ultAt=null;if(v.hero)sideOf(v.side).heroUlt=0}return}t=a.t}let cx=t?t.x:baseX,cz=t?t.z:BT.laneZ0;const d0=Math.abs(cx-v.x),quick=!!G.quick,delay=(S.m==='shot'||S.m==='spin'?clamp(d0/520,.32,.58):S.wait)+(ult?.16:0);
    /* 몸으로 때리는 기술은 상대 앞까지 달려듦 */
    const hg=t?gapOf(v,t,1):44;if(S.m==='hit'&&d0>hg+4){v.push+=dir*(d0-hg);if(sk.k==='leap')v.air=.3}
    if(S.m==='strike'&&!cupOn())R3.warn(cx,cz,S.r*big);
    try{R3.skillFx(v,sk,t,cx,cz,ult,delay)}catch(e){(G.errs=G.errs||[]).push('fx '+e)}SND.play(ult?'dl_ult':pick(['el_cast1','el_cast2','el_cast3','el_cast4']),ult?.8:.4);if(ult)G.skT=G.t+BT.skGap+.3;if(ult&&!quick){G.slowT=1.25;G.foc=[v,t,cx]}
    G.call=(G.call||[]).filter(q=>q.v!==v);G.call.push({v,n:sk.n,col:TCOL[sk.t]||'#ddd',t:0,ult});G.fxDim=ult?0:.7;v.glow=.5;v.glowC=TCOL[sk.t]||'#fff';
    const N=(S.tick||1)+(ult?S.tick?2:1:0),ox=v.x,oz=v.z,fly=S.m==='shot'||S.m==='spin',seen=new Set(),T0=G.t+delay;let hitN=0,based=0;
    /* 쓰는 쪽이 쓰러지면 남은 공격은 멈춤. 이미 날아간 공은 끝까지 감 */
    const FL=window.JDFeel;const strikeAt=k=>{if(v.dead&&!ult&&!fly)return;if(t&&t.dead){if(fly){const o=G.units.filter(e=>!e.dead&&e.side!==v.side&&Math.sqrt((e.x-cx)**2+(e.z-cz)**2)<80).sort((a,b)=>Math.abs(a.x-cx)-Math.abs(b.x-cx))[0];t=o||null}else t=null}if(t){cx=t.x;cz=t.z}
      const tg=hitList(v,S,big,ox,oz,cx,cz,t,60),last=k===N-1;
      for(const [e,w] of tg){const gap=isLine(S.m)?Math.max(0,(e.x-ox)*dir)/1400:0,go=()=>{if(e.dead)return;G.ultHit=ult&&last&&e===tg[0][0]?1:0;hurt(e,dmgOf(v,e,mul*w*1.06/N,sk.t),v,last,sk.t);G.ultHit=0;if(last&&FL&&(ult||e===tg[0][0]))FL.end(e,sk.t,dir,ult?1:.55);e.tint=.2;if(last)e.push+=(ult?26:12)*dir*(e.u.role==='tank'?.4:1);e.stop=Math.max(e.stop||0,last?ult?.14:.08:.04);if(!cupOn())R3.spark(e,sk.t,true)};gap?G.ev.push({at:G.t+gap,fn:go}):go();seen.add(e);hitN++}
      const bx=v.side==='me'?BT.fieldLen-40:40,near=isLine(S.m)?Math.abs(bx-ox)<=S.reach:(!t||S.r>60)&&Math.abs(bx-ox)<=S.reach+40&&Math.abs(bx-cx)<=S.r*big+40;if(near&&!based){based=1;hitBase(v,mul*BT.skillBaseRatio)}
      if(!k){R3.light(cx,cz,sk.t,ult?1.6:1);SND.play('k2_'+sk.t,ult?.8:.5)}G.shake=Math.max(G.shake,last?ult?.38:.08:0);if(last){if(FL&&hitN)G.hs=Math.max(G.hs||0,FL.stop(ult?'ult':['UR','IM','AN','SSR'].includes(v.u.r)?'big':'skill',G.t));if(ult){SND.play('k2_boom',.7);G.zoom=.6}if(hitN&&v.u.ult&&!v.ultUsed&&!ult)v.ult+=BT.ult.skill;if(window.__SK)__SK({m:S.m,k:sk.k,r:v.u.r,n:seen.size+(based?.5:0),ult})}};
    /* 필살기: 마지막 한 방이 터지기 직전 잠깐 조용해짐 */
    if(ult&&FL&&!quick)G.ev.push({at:T0+(N-1)*(S.tick?.17:.26)-.05,fn:()=>{const p=FL.pre(G,G.t);if(p){G.pre=p;BGM.duck(.2)}}});
    for(let k=0;k<N;k++)G.ev.push({at:T0+k*(S.tick?.17:.26),fn:()=>strikeAt(k)})};
  if(ult&&R3.stage&&!G.on)cine(v,sk,fire,t0,t0?dmgOf(v,t0,mul*1.06,sk.t):0,S);else{if(ult)cutIn(v,sk);fire()}return true}
/* 새 이펙트 엔진(vfx.js)은 불 기술부터 (12/23 GPT 검수안) */
function useVFX(){return false}/* 불 1종 시험 연출은 안 씀(종호 님 12/23) */
const cupOn=()=>!!(window.CUPFX&&CUPFX.ready)&&!(G&&G.on&&G.on.nocup);
function cutIn(v,sk){if(G.cutAt&&G.t-G.cutAt<5)return;G.cutAt=G.t;const el=$('#btCut');if(!el)return;
  el.innerHTML=`<div class="cc ${v.side}">${P().ci(v.u.id)}</div><b>${esc(sk.n)}</b>`;P().paint(el);el.classList.remove('on');void el.offsetWidth;el.classList.add('on')}
/* 필살기 장면: 속성 그림 앞에 카드가 튀어나옴 → 진짜 싸움터로 돌아와 느리게 기술이 날아가 맞음. (예전 달 장면은 모두 똑같아 보여서 뺌, 12/23)
   그림: 포켓 나이츠 필살기 배경(zem/cut) */
const CINE={gap:5,end:.95},CUTBG={FIRE:'fire',WATER:'water',GRASS:'grass',ELECTRIC:'electric',ICE:'ice',PSYCHIC:'psychic',FAIRY:'psychic',DRAGON:'dragon',DARK:'dark',GHOST:'dark',POISON:'poison',BUG:'grass',GROUND:'ground',ROCK:'ground',FIGHTING:'fighting',NORMAL:'fighting',FLYING:'flying',STEEL:'ice'};
const cutSrc=t=>'ui/cut/'+(CUTBG[t]||'fighting')+'.webp',CUTI={};function cutLoad(units){for(const u of units)if(u&&u.ult){const k=cutSrc(u.ult.t);if(!CUTI[k]){CUTI[k]=new Image();CUTI[k].src=k}}}
/* 필살기를 로봇대전처럼 둘만 크게 나오는 장면으로 (duel.js). 끝나면 싸움터에서 바로 맞음 */
/* 진짜로 깎일 만큼(탱커가 막아 줌, 보호막) — 장면 숫자와 판 숫자가 같게 */
function realDmg(t,d){for(const g of G.units)if(g!==t&&!g.dead&&g.side===t.side&&g.u.role==='tank'){const b=t.side==='me'?g.x-t.x:t.x-g.x;if(b>=0&&b<=BT.TRAIT.tankRange&&Math.abs(g.z-t.z)<90){d=Math.max(1,Math.round(d*(1-BT.TRAIT.tankGuard)));break}}return Math.max(0,d-Math.max(0,t.buff.shield||0))}
function duelCine(v,sk,fire,t,dmg,S){if(!window.JDDuel||!t||!v.u.spr||!t.u.spr)return false;const top=$('#bt .btTop'),old=$('#btDu'),c=old||document.createElement('canvas');if(!old){c.id='btDu';c.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:9;touch-action:none';c.onpointerdown=e=>{e.preventDefault();G&&G.cine&&G.cine.du&&G.cine.du.skip()};$('#bt').append(c)}
  dmg=realDmg(t,dmg);const b=$('#bt').getBoundingClientRect(),z=Math.min(1.5,devicePixelRatio||1);c.width=b.width*z;c.height=b.height*z;c.style.display='block';const x=c.getContext('2d');x._s=z;const pr=u=>({A:u.u.spr,n:u.boss?'거대 '+G.rd.n:u.u.n,side:u.side,hp:Math.max(0,u.hp),max:u.max,size:u.boss?1.75:Math.min(1.12,u.u.size||1)});
  const du=JDDuel.make({W:b.width,H:b.height,theme:R3.thName||'meadow',top:top?top.offsetHeight+(innerWidth>innerHeight?30:70):60,bottom:b.width>b.height?0:150,padR:90,o:{a:pr(v),b:pr(t),others:hitList(v,S,bigOf(v,true),v.x,v.z,t.x,t.z,t,60).map(q=>q[0]).filter(u=>u!==t&&u.u.spr).map(u=>u.u.spr),sk,q:S&&S.q,lv:4,clv:v.u.lv|0,dmg,ko:dmg>=t.hp*1.12,long:true,col:TCOL[sk.t]},
    snd:k=>{if(k==='cast'){SND.play('el_grand1',.45);SND.play('el_whoosh1',.5)}else if(k==='hush')BGM.duck(.12);else if(k==='fire'){SND.play('dl_ult',.7);SND.play('k2_'+sk.t,.7)}else if(k==='hit'){SND.play('k2_boom',.75);SND.play('kh_heavy',.6)}}});
  G.cine={v,sk,t:0,t1:99,t2:99,pal:JDStage.pal(sk.t),fire,du,x};return true}
function cine(v,sk,fire,t,dmg,S){if(G.cineAt!=null&&G.t-G.cineAt<CINE.gap){fire();return}G.cineAt=G.t;BGM.duck(.45);for(const u of G.units){u.flash=0;u.hurt=0}G.cineN=(G.cineN||0)+1;try{if(duelCine(v,sk,fire,t,dmg,S))return}catch(e){(G.errs=G.errs||[]).push('duel '+e);G.cine=null}
  let pal;try{pal=JDStage.pal(sk.t)}catch(e){fire();return}G.cine={v,sk,t:0,t1:99,t2:99,pal,fire};const el=$('#btCut');if(el)try{el.innerHTML=`<div class="uc ${v.side} v${G.cineN%3}"><img class="ubg" src="${cutSrc(sk.t)}" alt=""><div class="ucd">${P().ci(v.u.id)}</div><b>${esc(sk.n)}</b><small>${esc(v.u.n)}</small></div>`;P().paint(el);el.classList.remove('on');el.classList.add('st')}catch(e){}SND.play('el_grand1',.5);SND.play('el_whoosh1',.5)}
function cineStep(dt){const C=G.cine;if(C.du){const bt=$('#bt'),W=bt.clientWidth,H=bt.clientHeight;if(Math.abs(C.du.W-W)>1||Math.abs(C.du.H-H)>1){const c=$('#btDu'),top=$('#bt .btTop');c.width=W*C.x._s;c.height=H*C.x._s;C.du.resize(W,H,top?top.offsetHeight+(innerWidth>innerHeight?30:70):60,W>H?0:150)}const al=C.du.step(dt);C.du.draw(C.x,dt);$('#bt').classList.add('cine');if(!al){const f=C.fire;cineEnd();G.quick=1;try{f&&f()}finally{if(G)G.quick=0}}return}C.t+=dt;$('#bt').classList.add('cine');if(C.t>=CINE.end){const f=C.fire;cineEnd();f&&f()}}
/* 장면이 화면을 다 덮은 동안은 뒤의 판을 안 그림(약한 폰) */
const covered=()=>{const d=G&&G.cine&&G.cine.du;return !!(d&&d.D.real>JDDuel.F.wipe&&!d.D.out)};
function cineEnd(){if(!G||!G.cine)return;BGM.duck(1);G.cine=null;{const d=$('#btDu');if(d)d.style.display='none'}const el=$('#btCut');if(el){el.classList.remove('st');el.innerHTML=''}const b=$('#bt');if(b)b.classList.remove('cine')}
function useCannon(S,who){if(!G||G.over||G.paused)return false;if(S.cannon>0&&!(G.on&&G.on.ap&&G.on.role==='b'))return false;if(rtSend('c',0,'cn'))return false;S.cannon=BT.cannon.cd;const bx=who==='me'?40:BT.fieldLen-40;const dir=who==='me'?1:-1;
  R3.cannon(who);G.shake=.35;SND.play('explosion',.7);
  G.ev.push({at:G.t+.35,fn:()=>{for(const e of G.units){if(e.dead||e.side===who)continue;if((e.x-bx)*dir<=BT.cannon.reach){hurt(e,BT.cannon.dmg,null,true,'NORMAL',who);e.push+=BT.cannon.push*dir*(e.hero?.3:1)}}}});return true}
const ultReady=v=>!!(v.u.ult&&!v.dead&&!v.ultUsed&&v.ult>=BT.ult.charge&&G.t-v.born>BT.ult.minLife);
function castUlt(v){if(!G||G.over||G.paused)return false;if(!castSkill(v,v.u.ult,true))return false;v.ultUsed=1;if(v.hero)sideOf(v.side).heroUlt=1;v.cd=v.u.interval;return true}
function useHeroSkill(S){if(!G||G.over||G.paused)return false;const h=S.hero;if(!h||h.dead||S.heroCd>0||!h.u.skills.length)return false;if(G.on&&!G.on.ap){if(!skillTarget(h,h.u.skills[0],false).ok){banner('아직 너무 멀어요');return false}rtSend('h',0,'sk');return true}if(!castSkill(h,h.u.skills[0],false)){if(S===G.me&&!G.on)banner('아직 너무 멀어요');return false}S.heroCd=BT.hero.skillCd;return true}
function upgrade(S){if(!G||G.over||G.paused)return false;if(S.elv>=BT.energyUpgrade.length)return false;const c=BT.energyUpgrade[S.elv];if(S.energy<c&&!(G.on&&G.on.ap&&G.on.role==='b'))return false;if(rtSend('u',0,'up'))return true;S.energy-=c;S.elv++;return true}

/* 떨림 막기(종호 님 12/27 "포켓몬이 낀거처럼 엄청 흔들리거나"): 싸움 규칙은 그대로 두고 그릴 때만 자리와 걷기·멈춤을 부드럽게.
   앞이 막히면 규칙에서는 1초에 4번씩 걷다 서다 함 */
const SM={k:11,far:16,hold:.22,render(dt){const L=[];if(G&&!G.rd)for(const v of G.units){if(v.dead){v.sx=null;continue}
  if(v.sx==null||Math.abs(v.x-v.sx)>60)v.sx=v.x;else{v.sx+=(v.x-v.sx)*Math.min(1,dt*this.k);v.sx=clamp(v.sx,v.x-this.far,v.x+this.far)}
  const w=v.st==='walk'||v.st==='idle';if(!w)v.ds=null;else if(v.ds==null)v.ds=v.st,v.dsT=0;else if(v.ds!==v.st){v.dsT+=dt;if(v.dsT>this.hold){v.ds=v.st;v.dsT=0}}else v.dsT=Math.max(0,v.dsT-dt*.5);
  const ds=w?v.ds:v.st;L.push([v,v.x,v.st,v.sx,ds]);v.x=v.sx;v.st=ds}
  try{R3.render(dt)}finally{for(const [v,x,st,sx,ds] of L){if(v.x===sx)v.x=x;if(v.st===ds)v.st=st}}}};
const raidX=()=>({G:()=>G,BT,R3,SND,BGM,P,hurt,dmgOf,banner,close,again:raidGo});
function stepUnit(v,dt){if(v.boss){JDRaid.unit(v,dt);return}if(v.dead){v.dt+=dt;return}if(v.stop>0){v.stop-=dt;return}
  v.hurt=Math.max(0,v.hurt-dt);v.flash=Math.max(0,v.flash-dt);v.air=Math.max(0,v.air-dt);v.cd-=dt;v.skCd-=dt;
  if(v.push){const p=clamp(v.push,-30,30);v.x+=p*dt*8;v.push-=p*dt*8;if(Math.abs(v.push)<.5)v.push=0}
  v.z+=(v.lz-v.z)*Math.min(1,dt*3);
  const dir=v.side==='me'?1:-1;const L=BT.fieldLen;
  /* 대장 직접 조작 */
  if(v.hero&&v.side==='me'&&G.me.move){const nx=v.x+G.me.move*v.u.spd*(v.spdT>G.t?HUD26.T.run:1)*dt;v.x=clamp(nx,40,L-60);v.st=v.st==='attack'||v.st==='shoot'?v.st:'walk';v.face=G.me.move;}
  const [t,td]=enemyNear(v,9999);const baseX=v.side==='me'?L-40:40;const dB=Math.abs(baseX-v.x);const TR=BT.TRAIT;
  if(v.u.role==='ranged'&&!v.hero&&t&&td<TR.rangedFlee&&(!v.fleeT||G.t-v.fleeT>TR.rangedCd)){v.fleeT=G.t;v.push-=dir*TR.rangedStep/1.6}
  if(v.u.role==='support'&&!v.hero&&(v.healT==null||G.t-v.healT>=TR.healEvery)){let best=null,br=1;for(const a of G.units){if(a===v||a.dead||a.side!==v.side)continue;const r=a.hp/a.max;if(r<br&&r<.95&&dist(a,v)<=TR.healRange){br=r;best=a}}
    if(best){v.healT=G.t;const h=Math.min(TR.healMax,Math.round(best.max*TR.healPct));best.hp=Math.min(best.max,best.hp+h);SND.play('dl_heal',.3);G.nums.push({x:best.x,z:best.z,t:0,heal:h});R3.spark(best,'GRASS',false)}else v.healT=G.t-TR.healEvery+1}
  /* 기술 */
  if(ultReady(v)){if(v.ultAt==null){v.ultAt=G.t;if(v.side==='me'&&!G.auto){SND.play('el_ding1',.6)}}if(v.side==='me'&&G.demo&&!v.dmP&&G.t-v.ultAt>.7){v.dmP=1;JDDemo.press($(`#btUl [data-u="${v.id}"]`));JDDemo.say('준비됐다, 필살기!')}const wait=(v.side==='me'||G.on)&&!v.ultTap&&G.t-v.ultAt<(G.demo?1:G.auto?0:BT.ult.hold);if(!wait&&((t&&td<300)||dB<=300)&&castUlt(v))return}
  if(!v.hero&&v.u.skills.length&&v.skCd<=0&&G.t>=(G.skT||0)+(G.skSide===v.side?BT.skSideGap:0)&&((t&&td<300)||dB<300)){const sk=chooseSkill(v);
    const K=sk&&BT.KIND[sk.k]||{t:1};const R=BT.R[v.u.r]||BT.R.R;if(sk&&castSkill(v,sk,false)){G.skT=G.t+BT.skGap;G.skSide=v.side;v.skAt=G.t;v.skCd=clamp((R.cd||10)*K.t*BT.skillCdMul,3.6,12);v.cd=v.u.interval;return}v.skCd=.35}
  if(v.tgt&&(v.tgt.dead||dist(v,v.tgt)>reachOf(v,v.tgt)+20))v.tgt=null;
  const rg=reachOf(v,t);
  if(t&&td<=rg+8){if(v.cd<=0){if(v.u.range<100&&engaged(t)>=BT.maxMeleePerTarget&&v.tgt!==t){v.cd=v.u.interval*BT.back.i;basicAttack(v,t,false,1);return}v.tgt=t;v.cd=v.u.interval*(v.buff.slowT>G.t?1.25:1);basicAttack(v,t,false)}else if(v.st==='walk')v.st='idle';return}
  if(dB<=Math.max(v.u.range,v.u.range<100?sizeOf(v).w*1.6:0)+10){if(v.cd<=0){v.cd=v.u.interval;basicAttack(v,null,true)}else if(v.st==='walk')v.st='idle';return}
  if(v.hero&&v.side==='me'&&G.me.move)return;
  /* 대장 자동: 아군 앞줄 뒤를 따라감 */
  if(v.hero&&BT.hero.follow>0){const mates=G.units.filter(u=>!u.dead&&u.side===v.side&&!u.hero);const lead=mates.length?(v.side==='me'?Math.max(...mates.map(u=>u.x)):Math.min(...mates.map(u=>u.x))):(v.side==='me'?BT.hero.home:L-BT.hero.home);
    const want=lead-dir*BT.hero.follow;if(Math.abs(want-v.x)>12){v.x+=Math.sign(want-v.x)*v.u.spd*dt;v.st='walk';v.face=Math.sign(want-v.x)}else v.st='idle';return}
  if(v.runFrom==null)v.runFrom=v.x;const far=!v.hero&&(!t||td>BT.marchDist)&&dB>BT.marchDist;let nx=v.x+dir*v.u.spd*dt*(v.buff.slowT>G.t?.65:1)*(far?BT.march:1);
  let blk=false;for(const e of G.units){if(e.dead||e.side===v.side)continue;const ahead=(e.x-v.x)*dir;if(ahead>-4&&ahead<Math.max(v.u.range>=100?v.u.range:0,gapOf(v,e,BT.space.foe))+4){blk=true;break}}if(!blk)for(const e of G.units){if(e===v||e.dead||e.side!==v.side)continue;const dl=Math.abs(e.lane-v.lane),ahead=(e.x-v.x)*dir;if(ahead>0&&ahead<gapOf(v,e,dl>1?BT.space.far:dl?BT.space.near:BT.space.same)+3){blk=true;break}}
  if(blk&&t&&td<=BT.back.r&&v.u.range<BT.back.r){if(v.cd<=0){v.cd=v.u.interval*BT.back.i*(v.buff.slowT>G.t?1.25:1);basicAttack(v,t,false,1)}else if(v.st==='walk')v.st='idle';return}
  if(!blk)v.x=nx;v.st=blk?'idle':'walk'}

/* 시범: 누를 단추를 먼저 보여 주고 0.35초 뒤에 진짜로 함. 상대 컴퓨터는 그대로 바로 함 */
function demoDo(w,el,why,fn){if(w!=='me'||!G.demo)return fn();JDDemo.press($(el));JDDemo.say(why);G.dmq={t:G.t+.35,fn}}
const demoCard=u=>`#btHand [data-id="${CSS.escape(u.id)}"]`;
function aiThink(dt,w){w=w||'foe';const F=sideOf(w),o=other(w),put=(u,why)=>demoDo(w,demoCard(u),why,()=>deploy(F,u,w));F.think-=dt;if(F.think>0)return;F.think=BT.ai.think*(.7+Math.random()*.6);const L=BT.fieldLen;
  const threat=G.units.filter(v=>!v.dead&&v.side===o&&(w==='foe'?v.x>L*.55:v.x<L*.45));const cap=BT.energyCaps[F.elv];
  const bx=w==='me'?40:BT.fieldLen-40;if(F.cannon<=0&&G.units.filter(v=>!v.dead&&v.side===o&&Math.abs(v.x-bx)<=BT.cannon.reach).length>=3){demoDo(w,'#btCn','셋이나 왔다, 요새포!',()=>useCannon(F,w));return}
  if(F.hero&&!F.hero.dead&&F.heroCd<=0&&G.units.some(v=>!v.dead&&v.side===o&&dist(v,F.hero)<160)){demoDo(w,'#btSk','가까이 왔다, 대장 기술!',()=>useHeroSkill(F));return}
  /* 전술 4가지: 판마다 하나 (물량·방어·큰 카드·돌격) */
  if(!F.tac){const D=F.deck;const cnt=r=>D.filter(u=>u.role===r).length;const L4=['swarm','defend','heavy','rush'];
    const fit={swarm:D.filter(u=>u.cost<=4).length,defend:cnt('tank')*2+cnt('ranged'),heavy:D.filter(u=>u.cost>=10).length*2,rush:cnt('rush')*2+cnt('melee')};
    F.tac=Math.random()<.6?L4.sort((a,b)=>fit[b]-fit[a])[0]:L4[Math.floor(Math.random()*4)]}
  const upMax=F.tac==='heavy'?3:F.tac==='swarm'?1:2;
  if(!threat.length&&F.elv<Math.min(upMax,BT.energyUpgrade.length)&&F.energy>=BT.energyUpgrade[F.elv]+(F.tac==='heavy'?0:2)&&G.t<80&&Math.random()<.6){demoDo(w,'#btUp','조용할 때 에너지 강화!',()=>upgrade(F));return}
  const can=F.hand.filter(u=>!canDeploy(F,u));if(!can.length)return;
  const mine=G.units.filter(v=>!v.dead&&v.side===w&&!v.hero);
  if(w==='me'&&G.demo&&mine.length<2){const c=can.slice().sort((a,b)=>(b.role==='tank')-(a.role==='tank')||a.cost-b.cost)[0];put(c,c.role==='tank'?'튼튼한 친구를 앞에 세워요':'먼저 한 마리 보내요');return}
  if(F.tac==='swarm'&&mine.length<6){const c=can.filter(u=>u.cost<=4);if(c.length){put(c[Math.floor(Math.random()*c.length)],'싼 카드로 여럿을 보내요');return}}
  if(F.tac==='defend'&&mine.filter(v=>v.u.role==='tank').length<2){const c=can.filter(u=>u.role==='tank');if(c.length){put(c[0],'튼튼한 친구를 앞에 세워요');return}}
  if(F.tac==='rush'){const c=can.filter(u=>u.role==='rush'||u.role==='melee');if(c.length&&F.energy>=c[0].cost+1){put(c[0],'빠르게 밀어붙여요');return}}
  if(threat.length){const p=can.sort((a,b)=>(b.role==='tank')-(a.role==='tank')||b.power-a.power)[0];put(p,'요새 앞까지 왔다, 막아요!');return}
  const big=F.hand.filter(u=>u.cost>=10);if(big.length&&F.energy<big[0].cost&&big[0].cost<=cap&&Math.random()<(F.tac==='heavy'?.9:.6)){if(w==='me'&&G.demo&&G.t-(G.dmBig??-9)>9&&JDDemo.say('큰 카드를 위해 모아요'))G.dmBig=G.t;return}
  if(F.energy>=cap-1||Math.random()<(w==='me'&&G.demo?.7:.35)){const p=can[Math.floor(Math.random()*can.length)];put(p,F.energy>=cap-1?'에너지가 꽉 찼다, 보내요!':p.role==='ranged'?'뒤에서 쏠 친구를 보내요':p.role==='tank'?'튼튼한 친구를 보내요':'한 마리 더 보내요')}}

/* 줄다리기(실시간 대결): 밀고 있는 쪽이 상대 요새를 깎음 */
function linePush(dt,ot){const Q=BT.rt,L=BT.fieldLen;G.lpT=(G.lpT||0)+dt;let a=0,b=L;for(const v of G.units){if(v.dead)continue;if(v.side==='me')a=Math.max(a,v.x);else b=Math.min(b,v.x)}const k=(a+b)/2-L/2;G.lp=(G.lp||0)+k*dt;G.line=k;if(G.lpT<1)return;const m=G.lp/G.lpT,n=Math.abs(m);G.lp=G.lpT=0;if(n<=Q.dead)return;
  const w=m>0?'foe':'me',S=sideOf(w),d=Math.min(S.base,Math.round((n-Q.dead)/(L/2-Q.dead)*Q.dps*(ot?Q.ot:1)));if(d<1)return;const b0=S.base/BT.baseHp;S.base-=d;for(const q of BT.burst.at)if(b0>q&&S.base/BT.baseHp<=q&&S.base>0)fortBurst(S,w);G.nums.push({x:w==='me'?30:L-30,z:0,t:0,v:d,base:1});R3.baseHit(w,d)}
function step(dt){if(G.over||G.paused)return;if(G.on)RT.H.before(G.on);G.t+=dt;const ot=G.t>BT.matchSec-BT.overtimeSec;
  /* 요새 체력이 같으면 마지막 연장 동안 앞으로 더 밀고 간 쪽이 이김 (비기는 판이 많아서, 가짜 손님 시험 12/24) */
  if(ot){let a=0,b=BT.fieldLen;for(const v of G.units){if(v.dead)continue;if(v.side==='me')a=Math.max(a,v.x);else b=Math.min(b,v.x)}G.pushed=(G.pushed||0)+((a+b)/2-BT.fieldLen/2)*dt}
  for(const [S,w] of G.on&&G.on.role==='b'?[[G.foe,'foe'],[G.me,'me']]:[[G.me,'me'],[G.foe,'foe']]){const cap=BT.energyCaps[S.elv];S.energy=Math.min(cap,S.energy+dt*(ot?BT.overtimeMul:1)*(G.rt?BT.rt.en:w==='foe'?G.foeMul:1)*(1+(G.rt?BT.rt.behind:BT.behind)*Math.max(0,(sideOf(other(w)).base-S.base)/BT.baseHp)+(G.units.some(v=>!v.dead&&!v.hero&&v.side!==w&&(w==='me'?v.x<BT.fieldLen*BT.press.line:v.x>BT.fieldLen*(1-BT.press.line)))?BT.press.mul:0))/BT.energyIntervals[S.elv]);
    S.cannon=Math.max(0,S.cannon-dt);S.heroCd=Math.max(0,S.heroCd-dt);
    if(S.hero&&S.hero.dead&&S.heroDead&&G.t>=S.heroDead){S.heroDead=0;R3.remove(S.hero);G.units=G.units.filter(u=>u!==S.hero);spawnHero(S,w)}}
  if(G.rt)linePush(dt,ot);
  if(G.rd)JDRaid.step(dt);else if(!G.on)aiThink(dt,'foe');if(G.over)return;if(G.auto){if(G.dmq){if(G.t>=G.dmq.t){const f=G.dmq.fn;G.dmq=null;f()}}else aiThink(dt,'me')}
  /* 기술 차례는 오래 못 쓴 포켓몬부터 */
  for(const v of G.units.slice().sort((a,b)=>(a.skAt??a.born)-(b.skAt??b.born)))stepUnit(v,dt);spread(dt);
  const due=G.ev.filter(e=>e.at<=G.t);G.ev=G.ev.filter(e=>e.at>G.t);for(const e of due)try{e.fn()}catch(x){(G.errs=G.errs||[]).push(String(x));if(G.errs.length>30)G.errs.shift()}
  for(const v of G.units)if(v.dead&&v.dt>1.4&&!v.hero)R3.remove(v);
  G.units=G.units.filter(v=>v.hero||!(v.dead&&v.dt>1.4));
  G.nums=G.nums.filter(n=>(n.t+=dt/(n.life||1))<1);if(G.rings)G.rings=G.rings.filter(r=>(r.t+=dt)<.6);for(const u of G.units)if(u.glow)u.glow=Math.max(0,u.glow-dt);
  if(G.on){RT.H.after(G.on);if(G.on.role==='b')return}
  if(!G.rd&&(G.me.base<=0||G.foe.base<=0||G.t>=BT.matchSec))finish()}

/* ---------- 2.5D 화면 (three.js) ---------- */
const R3={
  init(){const T=window.THREE;const host=$('#btFld');this.host=host;
    const r=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'});this.r=r;
    this.q=(navigator.hardwareConcurrency||4)<=4?0:1;r.setPixelRatio(Math.min(this.q?1.5:1,window.devicePixelRatio||1));
    host.prepend(r.domElement);r.domElement.className='gl';
    const sc=new T.Scene();this.sc=sc;sc.background=new T.Color(0x9fc6e8);sc.fog=new T.Fog(0xc9dbe8,2600,6200);
    const cam=new T.PerspectiveCamera(BT.view.fov,1,10,6000);this.cam=cam;if(window.VFX){VFX.clear&&VFX.live&&VFX.live.length&&VFX.clear();VFX.init(sc,cam,'ui/vfx/')}
    sc.add(new T.AmbientLight(0xffffff,.78));const dl=new T.DirectionalLight(0xfff1d6,.55);dl.position.set(-400,800,500);sc.add(dl);
    this.lights=[];for(let i=0;i<2;i++){const pl=new T.PointLight(0xffffff,0,260,2);pl.position.set(0,40,0);sc.add(pl);this.lights.push({pl,t:0})}
    const ld=new T.TextureLoader();this.ld=ld;
    /* 바닥 */
    const gt=ld.load('ui/bt_ground_px.png');gt.wrapS=gt.wrapT=T.RepeatWrapping;gt.magFilter=T.NearestFilter;gt.repeat.set(12,8.6);gt.anisotropy=4;
    const ground=new T.Mesh(new T.PlaneGeometry(3600,2600),new T.MeshLambertMaterial({map:gt}));ground.rotation.x=-Math.PI/2;ground.position.set(500,0,700);sc.add(ground);
    /* 먼 배경 · 중간 숲 */
    const far=ld.load('ui/bt_far_px.png',t=>{t.magFilter=T.NearestFilter;t.needsUpdate=true;const a=t.image.width/t.image.height;this.far.scale.set(3400,3400/a,1)});
    this.far=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:far,fog:false,depthWrite:false}));this.far.position.set(500,560,-1500);this.far.scale.set(3400,1100,1);sc.add(this.far);
    const mid=ld.load('ui/bt_mid_px.png',t=>{t.magFilter=T.NearestFilter;t.needsUpdate=true;const a=t.image.width/t.image.height;this.mid.scale.set(2200,2200/a,1);this.mid.position.y=2200/a*.5-20});
    this.mid=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:mid,transparent:true,alphaTest:.4}));this.mid.position.set(500,180,-330);this.mid.scale.set(2200,400,1);sc.add(this.mid);
    /* 요새 */
    this.base={};for(const [w,img,x] of [['me','ui/bt_fort_me_b0.webp',-40],['foe','ui/bt_fort_foe_b0.webp',BT.fieldLen+40]]){const tx=ld.load(img,t=>{t.magFilter=T.NearestFilter;t.needsUpdate=true;const a=t.image.width/t.image.height;m.scale.set(300*a,300,1);m.position.y=150-8;const B=this.base&&this.base[w];if(B){B.sx0=undefined;B.sy0=undefined}});
      const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({map:tx,emissiveMap:tx,emissive:0x000000,transparent:true,alphaTest:.35}));m.position.set(x,150,120);m.scale.set(300,300,1);sc.add(m);this.base[w]={m,hit:0,x,fl:0,sq:0}}
    /* 그림자 텍스처(둥근 접지 그림자) */
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const rg=g.createRadialGradient(32,32,2,32,32,31);rg.addColorStop(0,'rgba(0,0,0,.55)');rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rg;g.fillRect(0,0,64,64);
    this.shTex=new T.CanvasTexture(c);this.tex=new Map();this.objs=new Map();this.fx=[];
    /* 2D 겹침: 체력·숫자 */
    this.ov=$('#btOv');this.oc=this.ov.getContext('2d');
    /* PKFX 그림판은 한 번만 깔고(다시 깔면 돌던 연출이 깨짐) 전장 위치에 맞춰 옮겨요 */
    let fx=document.getElementById('btFx');if(!fx){fx=document.createElement('div');fx.id='btFx';fx.style.cssText='position:fixed;pointer-events:none;z-index:76;overflow:hidden';document.body.append(fx);if(window.PKFX)try{PKFX.host(fx)}catch(e){}}this.fx2=fx;fx.style.display='block';
    this.resize();this.fpsT=0;this.fpsN=0;this.low=0},
  resize(){if(!this.r)return;const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;{const bt=document.getElementById('bt');if(bt){const fb=this.host.getBoundingClientRect().bottom;bt.style.setProperty('--ctlB',Math.max(0,Math.round(bt.getBoundingClientRect().bottom-fb))+'px')}}this.W=w;this.H=h;this.r.setSize(w,h);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
    const d=window.devicePixelRatio||1;this.ov.width=w*d;this.ov.height=h*d;this.oc.setTransform(d,0,0,d,0,0);
    /* 화면 가로에 BT.view.width가 들어오게 카메라 거리 */
    const vh=Math.max(BT.view.width/this.cam.aspect,BT.view.minH);this.dist=vh/2/Math.tan(BT.view.fov*Math.PI/360)},
  texFor(im){let t=this.tex.get(im);if(!t){const T=window.THREE;t=new T.Texture(im);t.magFilter=T.NearestFilter;t.minFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;this.tex.set(im,t)}return t},
  add(v){const T=window.THREE;const grp=new T.Group();
    const geo=new T.PlaneGeometry(1,1);const mat=new T.MeshBasicMaterial({transparent:true,alphaTest:.5,color:0xffffff});
    const mesh=new T.Mesh(geo,mat);grp.add(mesh);
    const sh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:this.shTex,transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.6;this.sc.add(sh);
    if(!v.u.spr){/* 그림이 없는 포켓몬: 카드 그림을 세워요 */const ct=this.ld.load('c/'+((window.__byId(v.u.id)||{}).i)+'.webp');mat.map=ct;mesh.scale.set(60,84,1);mesh.position.y=46}
    this.sc.add(grp);this.objs.set(v,{grp,mesh,geo,mat,sh,cur:null})},
  remove(v){const o=this.objs.get(v);if(!o)return;this.sc.remove(o.grp);this.sc.remove(o.sh);o.geo.dispose();if(!v.u.spr&&o.mat.map)o.mat.map.dispose();o.mat.dispose();o.sh.geometry.dispose();o.sh.material.dispose();this.objs.delete(v)},
  frame(v,dtr){const o=this.objs.get(v);if(!o)return;const A=v.u.spr;
    let st=v.st;if(v.dead)st='faint';else if(v.hurt>0&&A&&A.hurt&&st!=='attack'&&st!=='shoot')st='hurt';
    o.grp.position.set(v.x,0,v.z);o.sh.position.set(v.x,.6,v.z);
    if(!A){o.sh.scale.set(54,18,1);o.mat.opacity=v.dead?Math.max(0,1-v.dt):1;return}
    const a=A[st]||(st==='shoot'&&A.attack)||(st==='idle'&&A.walk)||A.walk||A.idle;
    if(o.cur!==a){o.cur=a;o.mat.map=this.texFor(a.im);o.mat.needsUpdate=true;v.fi=0;v.ft=0}
    if(!(v.stop>0))v.ft+=dtr*60;const d=(a.d&&a.d[v.fi%a.n])||6;if(v.ft>=d){v.ft=0;v.fi++;if(v.fi>=a.n){if(st==='attack'||st==='shoot'){v.st='idle';v.fi=0}else if(st==='faint')v.fi=a.n-1;else v.fi=0}}
    const fi=Math.min(a.n-1,v.fi%a.n);let face=v.side==='me'?1:-1;if(v.hero&&v.face&&v.st==='walk')face=v.face>0?1:-1;
    const row=Math.min(a.rows-1,face>0?2:6);
    const uv=o.geo.attributes.uv;const u0=fi/a.cols,u1=(fi+1)/a.cols,v1=1-row/a.rows,v0=1-(row+1)/a.rows;
    uv.setXY(0,u0,v1);uv.setXY(1,u1,v1);uv.setXY(2,u0,v0);uv.setXY(3,u1,v0);uv.needsUpdate=true;
    const body=((a.bot||.8)-(a.top||.2))*(a.h||32);const want=BT.bodyH*v.u.size*(v.hero?1.15:1);const s=clamp(want/Math.max(8,body),1.1,3.4);const w=(a.w||32)*s,h=(a.h||32)*s;const ay=a.bot||((a.a&&a.a[1]&&a.h)?a.a[1]/a.h:.74);
    const lift=v.air>0?Math.sin((1-v.air/.45)*Math.PI)*60:0;
    o.mesh.scale.set(w*(v.stop>0?1.06:1),h*(v.stop>0?.95:1),1);o.mesh.position.y=h*(ay-.5)+lift;o.mesh.position.x=v.hurt>.12?(Math.random()-.5)*5:0;
    o.sh.scale.set(w*.5*(1-lift/150),w*.16*(1-lift/150),1);
    const f=v.flash>0?2.6:1;if(v.tint>0&&!(v.flash>0)){v.tint-=dtr;const k=Math.min(1,v.tint/.12);o.mat.color.setRGB(1,1-.28*k,1-.5*k)}else o.mat.color.setRGB(f,f,f);o.mat.opacity=v.dead?Math.max(0,1-v.dt/1.2):1;o.mat.transparent=true;
    v.topY=h*(ay-(a.top||0))+lift},
  /* 화면 좌표 */
  scr(x,y,z){const T=window.THREE;const p=new T.Vector3(x,y,z).project(this.cam);return {x:(p.x+1)/2*this.W,y:(1-p.y)/2*this.H}},
  burst(v,k){this.fx.push({kind:'dust',x:v.x,z:v.z,t:0,k})},
  spark(t,type,big){this.fx.push({kind:'spark',x:t.x,z:t.z,y:30,t:0,type,big})},
  shot(v,t,isBase,type,delay){const tx=isBase?(v.side==='me'?BT.fieldLen-40:40):t.x,tz=isBase?0:t.z;this.fx.push({kind:'shot',x0:v.x,z0:v.z,x1:tx,z1:tz,t:0,d:delay,type})},
  warn(x,z,r){this.fx.push({kind:'warn',x,z,r,t:0,d:BT.KIND.delayed.wait})},
  light(x,z,type,k){if(!this.q&&!k)return;const L=this.lights.sort((a,b)=>a.t-b.t)[0];L.t=.45*k;L.k=k;L.pl.color.set(TCOL[type]||'#fff');L.pl.position.set(x,60,z+40)},
  baseHit(w,d){const b=this.base[w];const k=clamp((d||20)/120,.25,1);b.hit=.16+.14*k;b.fl=.09+.06*k;b.sq=k;b.ph=0;if(k>=.6&&G.t-(G.bsT??-9)>.6){G.bsT=G.t;G.shake=Math.max(G.shake,.16*k)}if(k>.5)for(let i=0;i<6;i++)this.fx.push({kind:'dust',x:b.x+(w==='foe'?-1:1)*(60+Math.random()*80),z:-10+Math.random()*50,t:0,k:1.4})},
  cannon(w){const b=this.base[w];this.fx.push({kind:'cannon',x:b.x,w,t:0})},
  /* 월드컵에서 매긴 순위 = 카드 등급별 그림. lv = 강화 단계 */
  cup(v,sk,t,cx,cz,ult,delay){const q=shapeOf(v,sk).q;if(!q)return false;const live=this.fx.filter(f=>f.kind==='cup').length;if(live>=(this.low?CUPFX.CFG.maxLiveLow:CUPFX.CFG.maxLive)&&!ult&&!v.hero)return true;
    this.fx.push({kind:'cup',q,clv:v.u.lv|0,lv:ult?CUPFX.CFG.ultLv:clamp(v.u.lv|0,0,4),ht:Math.max(.12,delay),t:0,v,e:t,cx,cz,dir:v.side==='me'?1:-1,x0:v.x,z0:v.z});return true},
  skillFx(v,sk,t,cx,cz,ult,delay){if(cupOn()&&this.cup(v,sk,t,cx,cz,ult,delay))return;if(useVFX(sk)){const H=BT.bodyH*v.u.size;if(['projectile','beam'].includes(sk.k)||!['zone','delayed','pulse'].includes(sk.k)&&t)VFX.cast({x:v.x+(v.side==='me'?1:-1)*H*.4,y:H*.55,z:v.z},{x:cx,y:H*.45,z:cz},delay,H,'fire');return}if(!window.PKFX||!this.W||!this.H||document.hidden)return;const busy=PKFX.busy||0;if(busy>=(this.low?1:this.q?4:2)&&!ult)return;
    const a=this.scr(v.x,(v.topY||60)*.55,v.z);const b=t?this.scr(t.x,(t.topY||60)*.5,t.z):this.scr(cx,30,cz);
    const ft=this.scr(v.x,0,v.z),hd=this.scr(v.x,v.topY||50,v.z);const bodyPx=Math.max(14,ft.y-hd.y);const S=clamp(bodyPx*(ult?1.35:.95),18,ult?80:52);try{PKFX.run(sk.id,a.x,a.y,b.x,b.y,{type:sk.t,name:sk.n,power:ult?140:Math.min(sk.p,100),size:S,mine:v.side==='me'})}catch(e){}},
  render(dtr){if(!this.r)return;const T=window.THREE;{const b=this.host.getBoundingClientRect();const f=this.fx2;if(f&&(f._l!==b.left||f._t!==b.top||f._w!==b.width||f._h!==b.height)){f._l=b.left;f._t=b.top;f._w=b.width;f._h=b.height;f.style.left=b.left+'px';f.style.top=b.top+'px';f.style.width=b.width+'px';f.style.height=b.height+'px'}}
    for(const v of G.units)this.frame(v,dtr);
    /* 요새 흔들림 */
    for(const w of ['me','foe']){const b=this.base[w];b.hit=Math.max(0,b.hit-dtr);b.fl=Math.max(0,b.fl-dtr);b.m.position.x=b.x+(b.hit>0?(Math.random()-.5)*(6+10*b.sq)*(b.hit/.3):0);{const q=b.hit>0?b.sq*(b.hit/.3):0;const sy=b.sy0??(b.sy0=b.m.scale.y),sx=b.sx0??(b.sx0=b.m.scale.x);if(!G.collapse||G.collapse.w!==w){b.m.scale.y=sy*(1-.05*q);b.m.scale.x=sx*(1+.03*q)}const e=b.fl>0?Math.min(1,b.fl/.08):0;b.m.material.emissive.setRGB(e*.9,e*.85,e*.7)}const S=sideOf(w);const k=S.base/BT.baseHp;b.m.material.color.setRGB(1,.75+.25*k,.75+.25*k);
      if(G.collapse&&G.collapse.w===w){const c=G.collapse;c.t+=dtr;const q=Math.min(1,c.t/1.4);b.m.position.y=(b.h0??(b.h0=b.m.position.y))-q*q*b.m.scale.y*.55;b.m.rotation.z=(w==='foe'?-1:1)*q*.08;b.m.position.x+=(Math.random()-.5)*10*(1-q);b.m.material.color.setRGB(1-.4*q,.75-.35*q,.75-.35*q);if(Math.random()<.5)this.fx.push({kind:'dust',x:b.x+(Math.random()-.5)*200,z:-20+Math.random()*60,t:0,k:2.2})}}
    for(const L of this.lights){L.t=Math.max(0,L.t-dtr);L.pl.intensity=L.t>0?(L.t/.45)*2.2*(L.k||1):0}
    /* 카메라: 교전 위치와 대장 위치 */
    const mine=G.units.filter(u=>!u.dead&&u.side==='me'),foes=G.units.filter(u=>!u.dead&&u.side==='foe');
    let front=mine.length?Math.max(...mine.map(u=>u.x)):100;let ef=foes.length?Math.min(...foes.map(u=>u.x)):BT.fieldLen-100;
    let focus=ef-front<260?(front+ef)/2:front+120;if(G.camLock!=null)focus=G.camLock;
    if(G.camLock==null){if(front>BT.fieldLen-330)focus=Math.max(focus,front+110);if(ef<330&&!(front>BT.fieldLen-330))focus=Math.min(focus,ef-110)}const half=BT.view.width/2;focus=clamp(focus,half-230,BT.fieldLen-half+230);
    if(G.t<1.2)focus=clamp(-200+(focus+200)*(G.t/1.2),half-90,BT.fieldLen);
    if(G.cam==null)G.cam=focus;if(Math.abs(focus-G.cam)>BT.view.width*BT.view.dead/2||G.t<1.3)G.cam+=(focus-G.cam)*Math.min(1,dtr/BT.view.ease);
    G.zoom=Math.max(0,G.zoom-dtr/.75);const zk=G.zoom>0?1/(1+.12*Math.sin(Math.min(1,G.zoom)*Math.PI)):1;
    G.shake=Math.max(0,G.shake-dtr);const sx=G.shake>0?(Math.random()-.5)*G.shake*10:0,sy=G.shake>0?(Math.random()-.5)*G.shake*8:0;
    const tilt=BT.view.tilt*Math.PI/180;const d=this.dist*zk;const ty=BT.view.lookY;
    const tz=BT.view.lookZ;this.cam.position.set(G.cam+sx,ty+Math.sin(tilt)*d+sy,tz+Math.cos(tilt)*d);this.cam.lookAt(G.cam+sx,ty,tz);
    this.far.position.x=G.cam*.55+500*.45;this.mid.position.x=G.cam*.2+500*.8;
    (window.VFX&&VFX.ready&&VFX.sc===this.sc&&VFX.update(dtr)),this.r.render(this.sc,this.cam);
    this.draw2d(dtr);
    /* 성능 자동 조절 */
    this.fpsT+=dtr;this.fpsN++;if(this.fpsT>3){const fps=this.fpsN/this.fpsT;this.fpsT=0;this.fpsN=0;if(fps<27&&!this.low){this.low=1;this.r.setPixelRatio(1);this.resize()}}},
  /* 2.5D 연출용 시점: k 쏘는 쪽→맞는 쪽, h 높이, l 옆 (단위 = 캐릭터 키 × 1.3) */
  v25(f,H){const un=H*(this.stage?1.04:1.3),dx=f.cx-f.x0,dz=f.cz-f.z0,L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L,R=Math.max(L,un*1.1);return{len:R/un,mouth:Math.min(R/un*.62,sizeOf(f.v).w*.5/un+.4),p:(k,h,l)=>{const x=f.cx-ux*R*(1-k)+uz*l*un,z=f.cz-uz*R*(1-k)-ux*l*un,b=this.scr(x,h*un*.8,z),c0=this.scr(x,0,z),c1=this.scr(x,un,z);return[b.x,b.y,Math.max(8,c0.y-c1.y)]}}},
  draw2d(dtr){const c=this.oc;c.clearRect(0,0,this.W,this.H);if(G.rd)JDRaid.floor(c,this);const sc=Math.min(this.W/390,Math.max(.62,this.H/250));
    if(G.rings)for(const r of G.rings){if(r.t<0)continue;const q=r.t/.6;const p=this.scr(r.x,0,r.z),e=this.scr(r.x+r.r*(.5+.5*q),0,r.z),f=this.scr(r.x,0,r.z+r.r*.6*(.5+.5*q));const rx=Math.abs(e.x-p.x),ry=Math.max(3,Math.abs(f.y-p.y));
      c.globalAlpha=(1-q)*.9;c.lineWidth=Math.round((r.ult?5:3)*sc);c.strokeStyle='#120c18';c.beginPath();c.ellipse(p.x,p.y,rx+2,ry+1,0,0,Math.PI*2);c.stroke();c.lineWidth=Math.round((r.ult?3:2)*sc);c.strokeStyle=r.col;c.beginPath();c.ellipse(p.x,p.y,rx,ry,0,0,Math.PI*2);c.stroke();c.globalAlpha=1}
    for(const u of G.units){if(!u.glow||u.dead)continue;const p=this.scr(u.x,0,u.z);const w=18*sc;c.globalAlpha=Math.min(1,u.glow*2)*.4;c.fillStyle=u.glowC;c.beginPath();c.ellipse(p.x,p.y,w*.9,w*.28,0,0,Math.PI*2);c.fill();c.globalAlpha=1}
    /* 효과 */
    this.fx=this.fx.filter(f=>{f.t+=dtr;
      if(f.kind==='shot'){const q=Math.min(1,f.t/f.d),at=k=>this.scr(f.x0+(f.x1-f.x0)*k,42+Math.sin(k*3.14)*12,f.z0+(f.z1-f.z0)*k),bs=f.g||(f.g=cupOn()&&CUPFX.basic?CUPFX.basic(f.type):null);if(bs&&bs.g){const a=at(q),b=at(Math.min(1.02,q+.04)),r=Math.atan2(b.y-a.y,b.x-a.x),z=30*sc;for(let i=2;i>=0;i--){const k=q-i*.08;if(k<0)continue;const p=at(k);CUPFX.fr(c,bs.g,Math.floor(f.t*20)%bs.g.n,p.x,p.y,CUPFX.fitH(bs.g,z,z*1.7),{rot:r,a:i?.4-i*.1:1,s:1-i*.14})}}return q<1}
      if(f.kind==='cup'){if(!f.v.dead){f.x0=f.v.x;f.z0=f.v.z}if(f.e&&!f.e.dead){f.cx=f.e.x;f.cz=f.e.z}
        const H=BT.bodyH*Math.min(1.3,f.v.u.size),a=this.scr(f.x0,H*.52,f.z0),b=this.scr(f.cx,f.e?BT.bodyH*.5:46,f.cz),gd=this.scr(f.cx,0,f.cz),q0=this.scr(f.x0,0,f.z0),q1=this.scr(f.x0,H,f.z0);
        const dir=Math.abs(b.x-a.x)<4?f.dir:(b.x>=a.x?1:-1);f.dir=dir;c.globalAlpha=1;const more=CUPFX.draw(c,f,{cx:a.x,cy:a.y,tx:b.x,ty:b.y,gy:gd.y,bh:Math.max(20,q0.y-q1.y),H:this.H,W:this.W,low:this.low,...this.v25(f,H)});c.globalAlpha=1;
        /* 종호 님 12/27 "발사하는 포켓몬까지 가려버려": 쏘는 포켓몬 몸 자리는 빛을 지움 */
        if(more&&f.e!==f.v&&!f.v.dead&&f.t<f.ht+1){const sz=sizeOf(f.v),q2=this.scr(f.x0+sz.w*.5,0,f.z0),rw=Math.max(10,Math.abs(q2.x-q0.x)*1.12),rh=Math.max(12,(q0.y-this.scr(f.x0,f.v.topY||H,f.z0).y)*.62),my=q0.y-rh*.8,g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(0,0,0,.9)');g.addColorStop(.7,'rgba(0,0,0,.8)');g.addColorStop(1,'rgba(0,0,0,0)');c.save();c.globalCompositeOperation='destination-out';c.translate(q0.x,my);c.scale(rw,rh);c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,7);c.fill();c.restore()}
        return more}
      if(f.kind==='warn'){const p=this.scr(f.x,1,f.z);const k=f.t/f.d;c.strokeStyle=`rgba(255,80,40,${.8-.5*k})`;c.lineWidth=2;c.beginPath();c.ellipse(p.x,p.y,f.r*.62*sc*(.6+.4*k),f.r*.18*sc*(.6+.4*k),0,0,7);c.stroke();return f.t<f.d}
      if(f.kind==='dust'){const p=this.scr(f.x,2,f.z);const k=f.t/.5;c.fillStyle=`rgba(214,186,140,${.5*(1-k)})`;for(let i=0;i<6;i++){const a=i/6*Math.PI*2;c.beginPath();c.arc(p.x+Math.cos(a)*k*24*sc*f.k,p.y+Math.sin(a)*k*6*sc,(3+4*k)*sc*f.k,0,7);c.fill()}return f.t<.5}
      if(f.kind==='spark'&&cupOn()&&CUPFX.basic){const bs=f.g||(f.g=CUPFX.basic(f.type)),d=.32,p=this.scr(f.x,f.y+6,f.z),s=(f.big?74:52)*sc;if(bs&&bs.h)CUPFX.fr(c,bs.h,Math.floor(f.t/d*bs.h.n),p.x,p.y,CUPFX.fitH(bs.h,s,s*1.15),{});if(f.sw&&bs&&bs.s&&f.t<.2)CUPFX.fr(c,bs.s,Math.floor(f.t*24)%bs.s.n,p.x+(f.t/.2-.5)*34*sc*f.sw,p.y,CUPFX.fitH(bs.s,s*.85,s),{rot:f.t*-16*f.sw,a:.8});return f.t<d}
      if(f.kind==='spark'){const im=fxImg(f.type);if(im.complete&&im.naturalWidth){const n=Math.max(1,Math.round(im.naturalWidth/im.naturalHeight));const fi=Math.min(n-1,Math.floor(f.t/.3*n));const p=this.scr(f.x,f.y,f.z);const s=(f.big?54:36)*sc;c.globalCompositeOperation='screen';c.drawImage(im,fi*im.naturalHeight,0,im.naturalHeight,im.naturalHeight,p.x-s/2,p.y-s/2,s,s);c.globalCompositeOperation='source-over'}return f.t<.3}
      if(f.kind==='cannon'){const dir=f.w==='me'?1:-1;const p=this.scr(f.x+dir*(60+f.t*700),40,0);c.fillStyle=`rgba(255,240,200,${1-f.t*2})`;c.beginPath();c.ellipse(p.x,p.y,40*sc,16*sc,0,0,7);c.fill();return f.t<.5}
      return false});
    /* 체력 막대: 작은 도트 막대(검은 테두리 1칸), 다치거나 대장일 때만 */
    c.imageSmoothingEnabled=false;const bars=[];
    for(const v of G.units){if(v.dead||v.boss)continue;const show=v.hero||v.hp<v.max||(G.t-v.born<1.5);if(!show)continue;const p=this.scr(v.x,(v.topY||40)+4,v.z);
      const px=Math.max(1,Math.round(sc*1.5));const bw=(v.hero?18:12)*px,bh=2*px;const x0=Math.round(p.x-bw/2),y0=Math.round(p.y-bh-2*px);bars.push([p.x,y0-(v.hero?6:1)*px,y0+bh+3*px,bw/2]);
            const k=Math.max(0,v.hp/v.max);if(v.lagK==null||k>v.lagK)v.lagK=k;if(v.pk!=null&&k<v.pk-1e-4)v.lagT=G.t;v.pk=k;if(k<v.lagK&&G.t-(v.lagT||0)>.3)v.lagK=Math.max(k,v.lagK-dtr*.8);
      const col=v.side==='me'?(k>.5?'#4fc3ff':k>.25?'#ffd23a':'#ff5a3a'):(k>.5?'#ff5a4a':k>.25?'#ffa53a':'#ff3a3a');JDBar(c,x0,y0,bw,bh,k,v.lagK,col,{u:px,d:v.hero?2:1});
      if(v.u.ult&&!v.ultUsed){c.fillStyle='#120a04';c.fillRect(x0-px,y0+bh+px,bw+2*px,px*2);c.fillStyle='#ffd54a';c.fillRect(x0,y0+bh+px,Math.round(bw*Math.min(1,v.ult/BT.ult.charge)/px)*px,px)}
      if(v.hero){c.fillStyle=v.side==='me'?'#ffd54a':'#ff9b6a';const s2=px*3;c.beginPath();c.moveTo(p.x,y0-px*2);c.lineTo(p.x-s2,y0-px*2-s2);c.lineTo(p.x+s2,y0-px*2-s2);c.closePath();c.fill();c.strokeStyle='#120a04';c.lineWidth=px;c.stroke()}}
    /* 숫자·말 */
    for(const n of G.nums){const p=this.scr(n.x,(n.base?150:n.h||60)+n.t*34,n.z);c.globalAlpha=Math.min(1,(1-n.t)*2.2);c.textAlign='center';
      if(n.tag){const y=p.y-30*sc-Math.min(1,n.t*6)*6*sc;c.globalAlpha=n.t>.75?(1-n.t)*4:1;c.font=`${Math.round(13*sc)}px "Black Han Sans"`;const w=c.measureText(n.tag).width+14*sc,h=18*sc;const x0=Math.round(p.x-w/2),y0=Math.round(y-h/2);
        c.fillStyle='#120c18';c.fillRect(x0-2,y0-2,w+4,h+4);c.fillStyle=n.col;c.fillRect(x0,y0,w,h);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x0,y0,w,2*sc);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x0,y0+h-2*sc,w,2*sc);
        c.lineWidth=3;c.strokeStyle='#120c18';c.strokeText(n.tag,p.x,y+5*sc);c.fillStyle='#fff';c.fillText(n.tag,p.x,y+5*sc)}
      else if(n.txt){c.font=`${Math.round(11*sc)}px "Black Han Sans"`;c.lineWidth=3;c.strokeStyle='#3a2600';c.strokeText(n.txt,p.x,p.y-12*sc);c.fillStyle='#ffe9a8';c.fillText(n.txt,p.x,p.y-12*sc)}
      else if(n.heal){c.font=`${Math.round(13*sc)}px "Black Han Sans"`;c.lineWidth=3;c.strokeStyle='#0b3a12';c.strokeText('+'+n.heal,p.x,p.y);c.fillStyle='#8dff8a';c.fillText('+'+n.heal,p.x,p.y)}
      else{const big=n.e;c.font=`${Math.round((n.u?27:big?17:13)*sc)}px "Black Han Sans"`;c.lineWidth=3;c.strokeStyle=big?'#5a1000':'#14183a';c.strokeText(n.v,p.x,p.y);c.fillStyle=big?'#ffd54a':'#fff';c.fillText(n.v,p.x,p.y)}
      c.globalAlpha=1}
    /* 기술 이름: 쓴 포켓몬 머리 바로 위. 체력 막대와 안 겹치게 그 위로, 둘이 겹치면 한 칸 올림 */
    if(G.call){const L=G.call=G.call.filter(q=>(q.t+=dtr)<1.25),land=this.W>this.H,f0=clamp(this.H*(land?.034:.024),12,21),used=[];for(const q of L){const v=q.v,p=this.scr(v.x,(v.topY||60)+4,v.z),f=f0*(q.ult?1.35:1);let y=p.y-(v.boss?f*.2:9*Math.max(1,Math.round(sc*1.5))+f*.5);for(let k=0;k<5;k++){let hit=0;for(const u of used)if(Math.abs(u[0]-p.x)<f*5&&Math.abs(u[1]-y)<f*1.5){y=u[1]-f*1.6;hit=1}for(const b of bars)if(Math.abs(b[0]-p.x)<b[3]+q.n.length*f*.5&&b[1]<y+f*.4&&b[2]>y-f*1.2){y=b[1]-f*.5;hit=1}if(!hit)break}/* 다른 이름, 체력 막대와 안 겹칠 때까지 올림 */used.push([p.x,y]);JDName(c,q.n,q.col,p.x,y,f,q.t,1.25,this.W,{big:q.ult,top:G.rd?this.H*(land?.2:.14):6})}}},
  dispose(){try{if(this.sc)this.sc.traverse(o=>{if(o.geometry)o.geometry.dispose();const m=o.material;if(m){if(m.map&&!this.tex.has(m.map.image))m.map.dispose();m.dispose()}});this.shTex&&this.shTex.dispose()}catch(e){}try{this.r&&this.r.dispose();this.r.domElement.remove()}catch(e){}this.r=null;this.sc=null;for(const t of (this.tex||new Map()).values())t.dispose();this.tex=new Map();this.objs=new Map();if(this.fx2)this.fx2.style.display='none'}
};
const FXI={};function fxImg(t){const k=(t||'NORMAL').toLowerCase();if(!FXI[k]){FXI[k]=new Image();FXI[k].src=PK+'ui/fx2/dt_'+k+'1.webp'}return FXI[k]}
function say(v,txt){G.nums.push({x:v.x,z:v.z,t:0,txt})}

/* 시간 늦추기: 맞는 순간 멈춤, 필살기 직전 뜸, 필살기 느린 장면 */
function tempo(dt){G.rdt=dt;if(G.on){G.hs=G.pre=G.cut=G.slowT=0;return dt}/* 두 폰의 시간이 같아야 해서 멈추거나 느려지지 않음 */if(G.hs>0){G.hs-=dt;dt*=.06}else if(G.pre>0&&!G.cine){G.pre-=dt;dt*=.07;if(G.pre<=0)BGM.duck(1)} if(G.cut>0){G.cut-=dt;dt*=.25}if(G.slowT>0&&!G.cine){G.slowT-=dt;dt*=.6}return dt}
function loop(now){if(!G)return;let dt=Math.min(.1,(now-G.last)/1000);G.last=now;if(document.hidden)dt=0;
  if(window.JDZTut&&!G.on)dt=JDZTut.step(dt,'#bt',G.t>(G.rd?3.4:.6)&&!G.over&&!G.cine&&!G.paused);
  dt=tempo(dt);
  /* 예전 화면으로 바꾼 뒤에도 그림판을 또 잃으면: 안 보이는데 지지 않게 없던 판으로 */
  if(!R3.stage&&!G.paused&&!G.over&&R3.r&&R3.r.getContext().isContextLost()){const id=G.mid;close();if(id)window.NET.battleVoid(id);toastAB('배틀 화면이 꺼져서 없던 판으로 했어요');return}
  if(G.cine)try{cineStep(dt)}catch(e){(G.errs=G.errs||[]).push('cine '+e);const f=G.cine&&G.cine.fire;cineEnd();if(f){G.quick=1;try{f()}catch(x){}if(G)G.quick=0}}else if(!G.paused)G.acc+=G.on?RT.H.pace(G.on,dt):dt;while(G&&G.acc>=BT.tick&&!G.cine){if(G.on&&!RT.H.can(G.on)){G.acc=0;break}try{step(BT.tick)}catch(e){(G.errs=G.errs||[]).push('step '+e);if((G.badS=(G.badS||0)+1)>20&&!G.over){const id=G.mid;close();if(id)window.NET.battleVoid(id);toastAB('배틀에 문제가 생겨서 없던 판으로 했어요');return}}if(G)G.acc-=BT.tick}
  /* 그리다 오류가 나도 멈추지 않게 */
  if(G&&!G.paused&&!covered())try{SM.render(dt)}catch(e){(G.errs=G.errs||[]).push(String(e));if(R3.stage)stageOff(e);else if((G.bad=(G.bad||0)+1)>30&&!G.over){const id=G.mid;close();if(id)window.NET.battleVoid(id);toastAB('배틀 화면에 문제가 생겨서 없던 판으로 했어요');return}}
  if(G&&G.mid&&!G.liveOk&&!G.paused&&!(window.JDZTut&&JDZTut.need)){G.liveOk=1;window.NET.battleLive(G.mid)}if(G&&G.on&&!G.over)RT.H.loop(G.on);if(G)hud();raf=requestAnimationFrame(loop)}

/* ---------- 화면 ---------- */
function css(){if($('#btCss'))return;const s=document.createElement('style');s.id='btCss';try{document.fonts.load('20px "Black Han Sans"','정').then(f=>{if(f.length)document.documentElement.classList.add('bhs')}).catch(()=>{})}catch(e){}s.textContent=`
#bt{position:fixed;inset:0;z-index:75;background:#140f0a;display:grid;grid-template-rows:auto 1fr auto auto auto;user-select:none;-webkit-user-select:none;touch-action:manipulation}
#bt img,#bt .px{image-rendering:pixelated;image-rendering:crisp-edges}
#bt .btTop{position:relative;aspect-ratio:200/25;width:100%;background:url(ui/bt/top.png) center/100% 100% no-repeat;image-rendering:pixelated;z-index:4}
#bt .hp{position:absolute;top:40%;height:20%;overflow:hidden}
#bt .hp.l{left:5%;width:37.5%}#bt .hp.r{left:57.5%;width:37.5%}
#bt .hp i{position:absolute;top:0;bottom:0;width:100%;background:url(ui/bt/hpb.png) center/100% 100%;image-rendering:pixelated;transition:clip-path .25s}
#bt .hp.r i{background-image:url(ui/bt/hpr.png)}#bt .hp::after{content:'';position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.62) 0 16%,rgba(255,255,255,.2) 16% 38%,transparent 38% 62%,rgba(0,0,0,.24) 62% 82%,rgba(0,0,0,.46) 82%)}#bt .hp i{transition:clip-path .12s}#bt .hp b.hlag{position:absolute;top:22%;bottom:22%;left:0;width:100%;background:#fff1cf;box-shadow:inset 0 -2px 0 #e6c98f}#bt .hp.hit{animation:btHpHit .28s steps(4)}#bt .hp.hit i{filter:brightness(1.9)}@keyframes btHpHit{0%{transform:translate(0,0)}25%{transform:translate(-3px,1px)}50%{transform:translate(3px,-1px)}75%{transform:translate(-2px,0)}100%{transform:translate(0,0)}}
#bt .nm{position:absolute;top:66%;font:clamp(10px,2.8vw,13px) "Black Han Sans";color:#f4dca0;text-shadow:0 1px 0 #2a1606,1px 0 0 #2a1606,-1px 0 0 #2a1606,0 -1px 0 #2a1606;white-space:nowrap;overflow:hidden;max-width:34%}
#bt .nm.l{left:8%}#bt .nm.r{right:8%;text-align:right}
#bt .clk{position:absolute;left:47%;width:6%;top:18%;height:64%;display:grid;place-items:center;font:clamp(10px,2.9vw,14px) "Black Han Sans";color:#ffe9a8;text-shadow:0 1px 0 #000,1px 0 0 #000,-1px 0 0 #000,0 -1px 0 #000;letter-spacing:-.5px}
#bt .clk.ot{color:#ff8a6a}
#bt .fld{position:relative;overflow:hidden;background:#9fc6e8;margin-top:-6px}
#bt .fld canvas{position:absolute;inset:0;width:100%;height:100%}
#bt .fld canvas.ov{pointer-events:none;z-index:3}
#bt .ban{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%) scale(.6);opacity:0;font:clamp(30px,9vw,56px) "Black Han Sans";color:#ffe9a8;text-shadow:0 3px 0 #5a2e08,3px 0 0 #5a2e08,-3px 0 0 #5a2e08,0 -3px 0 #5a2e08,0 6px 0 #2a1404;white-space:nowrap;pointer-events:none;transition:.25s;z-index:6}
#bt .ban.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
#bt .cut{position:absolute;inset:0;pointer-events:none;z-index:7;opacity:0}
#bt .cut.on{animation:btCut 1.1s steps(12) }
#bt .cut .cc{position:absolute;top:8%;width:34%;aspect-ratio:300/418;box-shadow:0 0 0 3px #c9a24a,0 0 0 6px #3a2410;overflow:hidden}
#bt .cut .cc.me{left:6%}#bt .cut .cc.foe{right:6%}
#bt .cut .cc .ci{width:100%;height:100%}
#bt .cut.st{opacity:1}#bt .band{position:absolute;left:-6%;right:-6%;top:24%;height:min(40%,230px);background:linear-gradient(180deg,#0008,transparent 30%,transparent 70%,#0008),repeating-linear-gradient(180deg,#ffffff14 0 2px,transparent 2px 16px),var(--c);transform:rotate(-7deg);box-shadow:0 0 0 3px #fff,0 0 0 7px #0009;overflow:hidden;animation:btBand .8s cubic-bezier(.1,.9,.2,1) both}
#bt .band .ci{position:absolute;left:10%;top:-22%;width:46%;height:auto;aspect-ratio:300/418;transform:rotate(7deg);animation:btBandC .8s cubic-bezier(.1,.9,.2,1) both}#bt .band.foe .ci{left:auto;right:10%}
#bt .cut .band b{left:auto;right:9%;top:auto;bottom:22%;text-align:right;font-size:clamp(26px,8.4vw,44px);color:#fff;text-shadow:0 3px 0 #000a,3px 0 0 #000a,-3px 0 0 #000a,0 -3px 0 #000a}#bt .cut .band small{position:absolute;right:9.5%;bottom:58%;font:17px "Black Han Sans";color:#ffffffd0}#bt .cut .band.foe b,#bt .cut .band.foe small{right:auto;left:9%;text-align:left}
@keyframes btBand{0%{clip-path:inset(50% 0)}22%,84%{clip-path:inset(-10px 0)}100%{clip-path:inset(50% 0)}}@keyframes btBandC{0%{translate:-60px 0}100%{translate:14px 0}}
#bt .cut.st .uc{position:absolute;inset:0;overflow:hidden;background:#000}#bt .uc .ubg{position:absolute;inset:-6%;width:112%;height:112%;object-fit:cover;image-rendering:auto;animation:ucB .95s linear both}#bt .uc.foe .ubg{--fx:-1}#bt .uc .ucd{position:absolute;right:9%;top:50%;height:min(84%,92vw);aspect-ratio:300/418;box-shadow:0 0 0 4px #ffe08a,0 0 0 8px #1a0f08,0 14px 0 8px #0007;transform:translateY(-50%) rotate(6deg)}#bt .uc .ucd .ci{position:absolute;inset:0;width:100%;height:100%}#bt .cut .uc b{position:absolute;left:6%;right:auto;top:auto;bottom:16%;text-align:left;font:clamp(34px,13vmin,84px) "Black Han Sans";color:#fff;text-shadow:0 5px 0 #000,4px 0 0 #000,-4px 0 0 #000,0 -4px 0 #000;animation:ucT .3s .12s cubic-bezier(.1,.9,.2,1) both;white-space:nowrap;z-index:2}#bt .cut .uc small{position:absolute;left:6.5%;bottom:calc(16% + clamp(38px,14.5vmin,96px));font:clamp(18px,5vmin,30px) "Black Han Sans";color:#ffe9a8;text-shadow:0 3px 0 #000,2px 0 0 #000,-2px 0 0 #000;z-index:2}#bt .uc.foe .ucd{right:auto;left:9%;transform:translateY(-50%) rotate(-6deg)}#bt .cut .uc.foe b,#bt .cut .uc.foe small{left:auto;right:6%}
#bt .uc.v0 .ucd{animation:uc0 .95s cubic-bezier(.1,.9,.2,1) both}#bt .uc.v1 .ucd{animation:uc1 .95s cubic-bezier(.1,.9,.2,1) both}#bt .uc.v2 .ucd{animation:uc2 .95s cubic-bezier(.1,.9,.2,1) both}#bt .uc{animation:ucW .95s linear both}@keyframes ucW{0%{clip-path:polygon(0 46%,100% 40%,100% 54%,0 60%)}16%{clip-path:polygon(0 0,100% 0,100% 100%,0 100%)}88%{clip-path:polygon(0 0,100% 0,100% 100%,0 100%)}100%{clip-path:polygon(0 50%,100% 44%,100% 48%,0 54%)}}@keyframes ucB{0%{transform:scaleX(var(--fx,1)) scale(1.12)}100%{transform:scaleX(var(--fx,1)) scale(1)}}@keyframes ucT{0%{translate:-60px 0;opacity:0}}@keyframes uc0{0%{translate:70% 0}28%{translate:0 0}100%{translate:-5% 0}}@keyframes uc1{0%{translate:0 -120%}28%{translate:0 0}100%{translate:0 3%}}@keyframes uc2{0%{scale:2.4;opacity:0}28%{scale:1;opacity:1}100%{scale:1.06}}@media(orientation:portrait){#bt .uc .ucd{height:auto;width:56%;top:40%;right:22%}#bt .uc.foe .ucd{left:22%}}
#bt.cine .x,#bt.cine .uls,#bt.cine .ctl,#bt.cine .ban{visibility:hidden}#bt.cine #btX{visibility:visible;z-index:10}
#bt .cut b{position:absolute;left:0;right:0;top:52%;text-align:center;font:clamp(22px,7vw,36px) "Black Han Sans";color:#ffe9a8;text-shadow:0 3px 0 #5a2e08,3px 0 0 #5a2e08,-3px 0 0 #5a2e08,0 -3px 0 #5a2e08}
@keyframes btCut{0%{opacity:0;transform:translateX(-6%)}15%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0}}
#bt .mini{position:relative;height:10px;background:#2a1a0c;border-top:2px solid #6b4a22;border-bottom:2px solid #1a0f06}
#bt .mini i{position:absolute;top:2px;width:4px;height:4px}
#bt .mini .vw{position:absolute;top:0;bottom:0;border:2px solid #c9a24a}
#bt .ctl{position:absolute;left:0;right:0;bottom:var(--ctlB,230px);z-index:6;display:flex;justify-content:space-between;align-items:flex-end;padding:0 10px 16px;pointer-events:none}#bt .ctl .rb{pointer-events:auto}#bt .ctl .rb{position:relative}#bt .ctl .rb::after{position:absolute;left:50%;bottom:-13px;transform:translateX(-50%);white-space:nowrap;font:11px 'Black Han Sans',sans-serif;color:#f3dca0;text-shadow:1px 0 #120c18,-1px 0 #120c18,0 1px #120c18,0 -1px #120c18}#bt .rb.sk::after{content:'대장 기술'}#bt .rb.cn::after{content:'요새포'}
#bt .rb{position:relative;border:0;padding:0;background:center/100% 100% no-repeat;image-rendering:pixelated;cursor:pointer;filter:drop-shadow(0 3px 0 #120a04)}
#bt .rb:active{transform:translateY(2px);filter:none}
#bt .rb:disabled{filter:grayscale(.7) brightness(.6)}
#bt .rb.on{filter:drop-shadow(0 0 0 #ffe08a) brightness(1.25)}
#bt .rb.l{width:48px;height:48px;background-image:url(ui/bt/btl.png)}#bt .rb.r{width:48px;height:48px;background-image:url(ui/bt/btr.png)}
#bt .rb.sk{width:60px;height:60px;background-image:url(ui/bt/skill.png);justify-self:center}
#bt .rb.sk .face{position:absolute;inset:22%;border-radius:50%;overflow:hidden;background:#20140a}
#bt .rb.sk .face canvas{width:100%;height:100%;image-rendering:pixelated}
#bt .rb.cn{width:52px;height:52px;background-image:url(ui/bt/cannon.png)}
#bt .rb .cd{position:absolute;inset:8%;border-radius:50%;background:conic-gradient(#0009 var(--p,0%),#0000 0);pointer-events:none}
#bt .tray{position:relative;padding:0 0 calc(4px + env(safe-area-inset-bottom));background:#2a1a0c}
#bt .en{position:relative;display:flex;align-items:center;gap:6px;padding:2px 10px 0}
#bt .eg{position:relative;flex:1;aspect-ratio:150/32;background:url(ui/bt/egauge.png) center/100% 100% no-repeat;image-rendering:pixelated}
#bt .eg .ch{position:absolute;left:15.3%;width:79.3%;top:34%;height:31%;overflow:hidden}
#bt .eg .ch i{position:absolute;inset:0;background:url(ui/bt/efill.png) center/100% 100%;image-rendering:pixelated}
#bt .eg .ch .tk{position:absolute;top:0;bottom:0;width:2px;background:#2a1a0c}
#bt .eg b{position:absolute;left:4%;width:12%;top:0;bottom:0;display:grid;place-items:center;font:clamp(12px,3.6vw,17px) "Black Han Sans";color:#fff;text-shadow:0 1px 0 #3a0030,1px 0 0 #3a0030,-1px 0 0 #3a0030,0 -1px 0 #3a0030}
#bt .eg span{position:absolute;right:6%;top:0;bottom:0;display:grid;place-items:center;font:11px "Black Han Sans";color:#f4dca0;text-shadow:0 1px 0 #000}
#bt .rb.up{width:44px;height:44px;background-image:url(ui/bt/up.png)}
#bt .rb.up small{position:absolute;right:-4px;bottom:-4px;width:20px;height:20px;background:url(ui/bt/gem.png) center/100% 100%;image-rendering:pixelated;display:grid;place-items:center;font:11px "Black Han Sans";color:#fff;text-shadow:0 1px 0 #000}
#bt .hwrap{position:relative;aspect-ratio:200/55;width:100%;background:url(ui/bt/tray.png) center/100% 100% no-repeat;image-rendering:pixelated;margin-top:2px}
#bt .hand{position:absolute;inset:0}

#bt .hc{position:absolute;top:6%;height:84%;aspect-ratio:300/418;transform:translateX(-50%);cursor:pointer;transition:transform .1s steps(2);background:#000;box-shadow:0 0 0 2px #c9a24a,0 0 0 4px #2a1606}
#bt .hc:nth-child(1){left:19%}#bt .hc:nth-child(2){left:39.5%}#bt .hc:nth-child(3){left:60%}#bt .hc:nth-child(4){left:80%}
#bt .hc .ci{position:absolute;inset:0;width:100%;height:100%}
#bt .hc.no{filter:grayscale(.85) brightness(.5)}#bt .hand.go .hc[data-i]:not(.no){animation:btGo .7s steps(2) infinite}@keyframes btGo{0%{transform:translateX(-50%) translateY(0);box-shadow:0 0 0 2px #c9a24a,0 0 0 4px #2a1606}50%{transform:translateX(-50%) translateY(-8px);box-shadow:0 0 0 2px #fff3c0,0 0 0 5px #ffb020}}
#bt .hc:active{transform:translateX(-50%) translateY(3px)}
#bt .hc .cost{position:absolute;left:-9px;top:-9px;width:26px;height:26px;background:url(ui/bt/gem.png) center/100% 100%;image-rendering:pixelated;display:grid;place-items:center;font:14px "Black Han Sans";color:#fff;text-shadow:0 1px 0 #000,1px 0 0 #000,-1px 0 0 #000,0 -1px 0 #000;z-index:2}
#bt .hc .tp{position:absolute;right:-8px;bottom:-6px;width:24px;height:24px;background:center/100% 100% no-repeat;image-rendering:pixelated;z-index:2}
#bt .hc .lk{position:absolute;inset:0;display:grid;place-items:center;font:22px "Black Han Sans";color:#ffe9a8;text-shadow:0 2px 0 #000,2px 0 0 #000,-2px 0 0 #000,0 -2px 0 #000;z-index:3}
#bt .hc.next{left:auto;right:1%;top:auto;bottom:6%;height:34%;transform:none;opacity:.85;pointer-events:none}
#bt .x{position:absolute;right:6px;top:6px;padding:4px 8px;border:2px solid #c9a24a;background:#2a1606d0;color:#f4dca0;font:12px "Black Han Sans";z-index:8;box-shadow:0 2px 0 #120a04}
#bt .x.cam{top:44px}#bt>.dmBt{left:6px;top:calc(12.5vw + 6px)}#bt>.dmSay{bottom:calc(var(--ctlB,230px) + 92px)}#bt.cine>.dmBt,#bt.cine>.dmSay{visibility:hidden}#bt .uls{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(var(--ctlB,150px) + 8px);display:flex;gap:28px;z-index:9;pointer-events:none}
#bt .ulb{position:relative;width:64px;aspect-ratio:300/418;padding:0;border:0;background:#000;border-radius:5px;pointer-events:auto;cursor:pointer;box-shadow:0 0 0 3px #ffe08a,0 0 0 5px #6b3a0a,0 5px 0 #120a04;animation:ulp .55s steps(4) infinite alternate}
#bt .ulb .ci{position:absolute;inset:0;width:100%;height:100%;border-radius:5px}
#bt .ulb b{position:absolute;left:-12px;right:-12px;bottom:-4px;padding:2px 0;background:#2a1606;box-shadow:0 0 0 2px #c9a24a;color:#ffe9a8;font:12px "Black Han Sans";text-align:center;white-space:nowrap;overflow:hidden}
#bt .ulb i{position:absolute;left:0;top:-10px;height:5px;width:calc(100%*var(--p,1));background:#ff5ad0;box-shadow:0 0 0 1px #2a0a20}
#bt .ulb.tap{animation:none;filter:grayscale(.7) brightness(.75);transform:scale(.92)}
@keyframes ulp{from{transform:translateY(0)}to{transform:translateY(-6px)}}
#bt .res{position:absolute;inset:0;display:none;place-items:center;background:#000b;z-index:20;overflow:auto;padding:12px 0}
#bt .res.on{display:grid}
#bt .res .box{width:min(92vw,420px);display:grid;gap:10px;justify-items:center;padding:18px 14px;border:16px solid transparent;border-image:url(ui/f_panel.webp) 96 fill / 16px stretch;text-align:center}
#bt .res h2{font:44px "Black Han Sans";color:#fff6cf;-webkit-text-stroke:2px #7a4a00;text-shadow:0 4px 0 #7a4a00}
#bt .res p{color:#e8ecff;font-weight:700}
#bt .res .rw{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
#bt .res .rw span{padding:6px 12px;border-radius:6px;background:#151b45;border:2px solid #b8891c;color:#ffd54a;font:16px "Black Han Sans"}
#bt .res .mvp{width:96px;aspect-ratio:300/418;box-shadow:0 0 0 3px #f1cf73;border-radius:6px;overflow:hidden}
#bt .res .mvp .ci{width:100%;height:100%}
/* 로비 */
#battle .btLob{display:grid;gap:12px}#battle .btModes{grid-template-columns:1fr 1fr 1fr!important}#battle .btMode{flex-direction:row!important;text-align:left!important}#battle .btMode{flex-direction:column;text-align:center!important}#battle .btMode .mi{width:48px!important}#battle .scModes{display:grid;gap:8px}#battle .scM{display:grid;gap:2px;text-align:left;padding:12px 14px;border:0;background:#2a1a0c;box-shadow:inset 0 0 0 2px #6b4a22,0 3px 0 #120a04;color:#f3dca0;font:inherit;cursor:pointer}#battle .scM b{font:18px 'Black Han Sans';color:#ffe9a8}#battle .scM small{font-size:12px;opacity:.85}#battle .scM:active{transform:translateY(2px)}#battle .btModes{display:grid;grid-template-columns:1fr 1fr;gap:8px}#battle .btMode{display:flex;align-items:center;gap:8px;padding:8px;border:0;background:#2a1a0c;box-shadow:inset 0 0 0 2px #6b4a22,0 3px 0 #120a04;color:#f3dca0;text-align:left;cursor:pointer;font:inherit}#battle .btMode.on{box-shadow:inset 0 0 0 2px #ffd54a,inset 0 0 0 4px #6b4a22,0 3px 0 #120a04;background:#3a2410}#battle .btMode .mi{width:42px;flex:none;aspect-ratio:300/418;overflow:hidden;position:relative}#battle .btMode .mi .ci{width:100%;height:100%}#battle .btMode b{display:block;font:16px 'Black Han Sans';color:#ffe9a8}#battle .btMode small{display:block;font-size:11px;opacity:.85}
#bt{left:0!important;right:0!important;margin:0 auto!important;width:min(100vw,66dvh)!important;box-shadow:0 0 0 100vmax #120a04}
#battle .btLob{width:100%;max-width:620px;margin-inline:auto}
#battle .hub{position:fixed;inset:0;z-index:66;background:#0b0a12;color:#fff;overflow:hidden;user-select:none;-webkit-user-select:none}#battle .hub button{border:0;background:none;padding:0;color:inherit;cursor:pointer;font:inherit}#battle .hub img{display:block}
#battle .hbg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}#battle .hsh{position:absolute;inset:0;background:linear-gradient(180deg,#0009,#0002 22%,#0000 55%,#000b)}#battle .foes .hsh,#battle .side .hsh,#battle .rank .hsh,#battle .deck .hsh{background:#0a0612b0}
#battle .hin{position:absolute;top:0;bottom:0;left:50%;width:min(100%,64dvh,560px);transform:translateX(-50%);display:flex;flex-direction:column;padding:max(8px,env(safe-area-inset-top)) 10px max(10px,env(safe-area-inset-bottom));gap:8px}
#battle .hub [src*="ui/kit/"]:not(.hbg):not(.em):not(.bem):not(.ray){image-rendering:pixelated}
#battle .sq{width:50px;height:50px;flex:none}#battle .sq img{width:100%;height:100%}#battle .hub button:active{transform:translateY(2px)}
#battle .htop{display:flex;justify-content:space-between;align-items:center}#battle .me{display:flex;align-items:center;gap:8px;text-align:left}#battle .htop .me{height:58px;padding:0 18px 0 6px!important;border:14px solid transparent!important;border-image:url(ui/kit/tab_off.webp) 14 fill/11px stretch!important}#battle .htop .em{width:52px;margin:-12px 0 -12px -8px}#battle .htop b{display:block;font:19px "Black Han Sans";color:#ffe9a8}#battle .htop small{font:700 13px "Gothic A1";color:#f1d9a6}
#battle .logo{position:relative;width:min(92%,390px);margin:2px auto 0}#battle .logo img{width:100%}#battle .logo b{position:absolute;left:24%;right:24%;top:59%;height:20%;display:grid;place-items:center;font:clamp(23px,3.5dvh,31px) "Black Han Sans";color:#ffeeb0;text-shadow:0 2px 0 #3a1406,2px 0 0 #3a1406,-2px 0 0 #3a1406,0 -2px 0 #3a1406;white-space:nowrap}
#battle .cap{position:relative;flex:1;min-height:190px;width:100%}#battle .cap .ray{position:absolute;left:50%;bottom:14%;height:104%;width:78%;transform:translateX(-50%);opacity:.6;mix-blend-mode:screen;animation:hray 3s ease-in-out infinite}#battle .cap .pd{position:absolute;left:50%;bottom:0;width:min(74%,290px);transform:translateX(-50%)}
#battle .cap .cd{position:absolute;left:50%;bottom:21%;height:78%;aspect-ratio:300/418;translate:-50% 0;transform-style:preserve-3d;animation:hcard 5s ease-in-out infinite;filter:drop-shadow(0 12px 10px #000a)}#battle .cap .cd .ci{position:absolute;inset:0;width:100%;height:100%;border-radius:10px;box-shadow:0 0 0 4px #ffd75a,0 0 0 7px #5a3208}
#battle .cap canvas{position:absolute;right:3%;bottom:9%;width:120px;height:120px;image-rendering:pixelated;filter:drop-shadow(0 5px 0 #0007)}
@keyframes hcard{0%,100%{transform:perspective(700px) rotateY(-11deg) translateY(0)}50%{transform:perspective(700px) rotateY(11deg) translateY(-7px)}}@keyframes hray{50%{opacity:.85}}
#battle .plq{position:relative;flex:none;width:230px;height:52px;margin:-10px auto 0;z-index:2}#battle .plq img{position:absolute;inset:0;width:100%;height:100%}#battle .plq span{position:absolute;inset:0 26px;display:grid;place-items:center;font:18px "Black Han Sans";color:#ffe9a8;white-space:nowrap;overflow:hidden}
#battle .go{position:relative;width:min(74%,34dvh,320px);aspect-ratio:320/115;margin:0 auto;flex:none;animation:hgo 1.5s steps(5) infinite}#battle .go>img:first-child{position:absolute;inset:0;width:100%;height:100%}#battle .go span{position:absolute;inset:0;display:grid;place-items:center;font:44px "Black Han Sans";color:#fff6d0;text-shadow:0 4px 0 #5a0a10,3px 0 0 #5a0a10,-3px 0 0 #5a0a10,0 -3px 0 #5a0a10}#battle .go .sw{position:absolute;top:24%;height:52%}#battle .go .sw.a{left:15%;transform:scaleX(-1)}#battle .go .sw.b{right:15%}@keyframes hgo{0%,60%,100%{filter:brightness(1)}75%{filter:brightness(1.28)}}
#battle .hnav{display:flex;justify-content:center;gap:9px;flex:none}#battle .hnav button{position:relative;width:74px}#battle .hnav .bx{width:74px;height:74px}#battle .hnav .ic{position:absolute;left:17px;top:15px;width:40px;height:40px;object-fit:contain}#battle .hnav b{display:block;margin-top:2px;font:15px "Black Han Sans";color:#ffe9a8;text-align:center;text-shadow:0 2px 0 #000,1px 0 0 #000,-1px 0 0 #000;white-space:nowrap}
#battle .hhd{display:flex;align-items:center;justify-content:space-between;flex:none}#battle .rib{position:relative;width:min(66%,280px)}#battle .rib img{width:100%}#battle .rib b{position:absolute;left:0;right:0;top:3%;height:52%;display:grid;place-items:center;font:21px "Black Han Sans";color:#fff2c4;text-shadow:0 2px 0 #5a0a10}
#battle .pan{border:18px solid transparent;border-image:url(ui/kit/pn_small.webp) 22 fill/18px stretch;flex:none}#battle .deck .pan{overflow:auto;flex:0 1 auto}
#battle .tip{margin:0;font:700 14px/1.5 "Gothic A1";color:#f1dcb0;word-break:keep-all;text-align:center}#battle .tip.bot{flex:none;text-shadow:0 1px 2px #000}#battle .deck .tip{margin-bottom:12px}
#battle .my{display:grid;grid-template-columns:84px 1fr;gap:12px;align-items:center}#battle .my .bem{width:96px;margin:-10px -6px}#battle .my b{font:25px "Black Han Sans";margin-right:8px}#battle .my em{font:700 14px "Gothic A1";font-style:normal;color:#f7e6c0}#battle .my small{font:700 13px "Gothic A1";color:#d9c090}#battle .xp{height:14px;margin:5px 0 4px;background:#1c0f0a;box-shadow:0 0 0 2px #d9a441,0 0 0 4px #2a1508}#battle .xp i{display:block;height:100%;background:repeating-linear-gradient(90deg,#4fc8ff 0 8px,#1d1410 8px 10px);box-shadow:inset 0 4px 0 #ffffff55}
#battle .tabs2{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;flex:none}#battle .tabs2 button{height:44px;border:10px solid transparent!important;border-image:url(ui/kit/tab_off.webp) 14 fill/10px stretch!important;font:18px/1 "Black Han Sans"!important;color:#c9a97a!important}#battle .tabs2 .on{border-image:url(ui/kit/bt_red.webp) 26 30 fill/13px 15px stretch!important;color:#fff2c4!important}
#battle .lst{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:5px;min-height:0;overscroll-behavior:contain;scrollbar-width:none}
#battle .hub .ln2{display:grid;grid-template-columns:42px 42px 32px minmax(0,1fr) auto;gap:8px;align-items:center;flex:none;text-align:left;height:66px;padding:0 5px!important;border:9px solid transparent!important;border-image:url(ui/kit/tab_off.webp) 14 fill/9px stretch!important}#battle .hub .ln2.me{background:#2a5cc0!important;border-image:url(ui/kit/tab_bar.webp) 20 24/10px 12px stretch!important;height:70px;padding:0 3px!important}#battle .hub .ln2.on{border-image:url(ui/kit/bt_green.webp) 26 30 fill/13px 15px stretch!important}#battle .hub .ln2:disabled{opacity:.5}
#battle .rkn{position:relative;width:44px;height:44px;display:grid;place-items:center}#battle .rkn img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}#battle .rkn b{position:absolute;right:-1px;bottom:-5px;font:18px "Black Han Sans";color:#fff;text-shadow:0 2px 0 #000,2px 0 0 #000,-2px 0 0 #000,0 -2px 0 #000}#battle .rkn.no b{position:static;font-size:22px;color:#ecd2a0}
#battle .ln2 .em{width:44px}#battle .ln2 .ci,#battle .ln2 .nc{width:34px;aspect-ratio:300/418;border-radius:3px;box-shadow:0 0 0 2px #1a0c06}#battle .nm2{min-width:0}#battle .nm2 b{display:block;font:19px/1.2 "Black Han Sans";color:#fff2d0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#battle .nm2 small{font:800 13px "Gothic A1"}#battle .wl{font:16px "Black Han Sans";font-style:normal;color:#ffe9a8}
#battle .hub .ln2 .ci,#battle .hub .ln2 .nc{width:32px!important;margin:0!important;aspect-ratio:300/418;border-radius:3px;box-shadow:0 0 0 2px #1a0c06}#battle .hub .btFoe.ln2 b{font-size:19px;color:#fff2d0}#battle .hub .btFoe.ln2 .rkn b{font-size:18px;color:#fff}#battle .hub .btFoe.ln2 .rkn.no b{font-size:22px;color:#ecd2a0}#battle .hub .btFoe.ln2 small{font-size:13px}#battle .hub .btFoe .lv{margin:0!important;display:grid;align-content:center;height:46px;padding:0 6px;justify-items:center;min-width:62px;padding:3px 6px;background:#2f63a8;box-shadow:inset 0 0 0 2px #ffffff33,0 0 0 2px #1a0c06}#battle .hub .lv b{font:17px "Black Han Sans"}#battle .hub .lv small{font:800 13px "Gothic A1";color:#ffe27a}#battle .hub .lv.e{background:#2f7d3c}#battle .hub .lv.h{background:#a52c2c}
#battle .pod{position:relative;flex:none;width:100%;margin-top:4px;padding-top:27%}#battle .pod:empty{display:none}#battle .pdm{width:100%}#battle .pp{position:absolute;width:31%;text-align:center;display:grid;justify-items:center}#battle .pp .rb{width:42px;margin-bottom:-6px;z-index:2}#battle .pp b{font:17px "Black Han Sans";color:#fff2d0;text-shadow:0 2px 0 #000,1px 0 0 #000,-1px 0 0 #000;white-space:nowrap}#battle .pp small{font:800 13px "Gothic A1";text-shadow:0 1px 0 #000}#battle .pp .cd{position:relative;width:52%;aspect-ratio:300/418;margin-top:3px}#battle .pp .cd .ci{position:absolute;inset:0;width:100%;height:100%;border-radius:4px;box-shadow:0 0 0 3px #ffd75a,0 0 0 5px #3a1c06}#battle .pp.p1{left:34.5%;bottom:47%}#battle .pp.p2{left:4%;bottom:36%}#battle .pp.p3{right:4%;bottom:30%}
#battle .hub .dc .hb{position:absolute;right:-8px;top:-15px;width:44px!important;padding:0!important;background:none!important;right:-12px!important;top:-20px!important}#battle .hub .btDeck{grid-template-columns:repeat(3,1fr);gap:16px 14px;padding:14px 12px 6px}#battle .hub .btDeck .dc .ln{font-size:13px;padding:2px 0;bottom:0}#battle .hub .btDeck .dc .cost{width:30px;height:30px;font-size:16px;left:-9px;top:-9px}@media(max-height:730px){#battle .logo{width:min(66%,270px)}#battle .logo b{font-size:20px}#battle .cap{min-height:150px}#battle .plq{height:44px}#battle .go span{font-size:36px}#battle .hnav button,#battle .hnav .bx{width:62px;height:auto}#battle .hnav .ic{left:14px;top:12px;width:34px;height:34px}}body:has(#stage.on) #battle .hub{display:none}
#battle .go em{position:absolute;left:0;right:0;bottom:-3px;text-align:center;font:15px "Black Han Sans";font-style:normal;color:#ffe9a8;text-shadow:0 2px 0 #1a0f08,2px 0 #1a0f08,-2px 0 #1a0f08}#battle .hnav button{width:min(74px,17.6vw)}#battle .hnav .bx{width:100%;height:auto}#battle .hnav .ic{left:23%;top:15%;width:54%;height:auto;aspect-ratio:1}#battle .hnav{gap:min(9px,1.6vw)}
#battle .adv .hsh{background:linear-gradient(180deg,#0a0612a0,#0000 24%,#0000 55%,#0a0612c0)}#battle .adv .hin{width:min(100%,960px)}#battle .tot{position:absolute;right:12px;top:max(14px,env(safe-area-inset-top));display:flex;align-items:center;gap:4px;font:22px "Black Han Sans";color:#ffe9a8;text-shadow:0 2px 0 #1a0f08}#battle .tot img{width:30px}#battle .tot b{font-weight:400}#battle .tot small{font-size:15px}
#battle .path{position:relative;flex:1;min-height:0}#battle .nd{position:absolute;width:clamp(58px,18vmin,92px);transform:translate(-50%,-50%)}#battle .nd .bx{width:100%;display:block}#battle .nd>b{position:absolute;left:0;right:0;top:0;aspect-ratio:1;display:grid;place-items:center;font:clamp(26px,8vmin,42px) "Black Han Sans";color:#ffe9a8;text-shadow:0 3px 0 #1a0f08}#battle .nd>b img{width:62%}#battle .nd.boss{width:clamp(78px,25vmin,128px)}#battle .nd.lk{filter:grayscale(1) brightness(.55)}#battle .nd.on{animation:ndP .7s steps(5) infinite alternate;filter:drop-shadow(0 0 0 #fff) drop-shadow(0 0 7px #ffe27a)}@keyframes ndP{100%{translate:0 -7px}}#battle .ss{display:flex;justify-content:center;margin-top:-6px}#battle .ss img{width:36%;margin:0 -2%}#battle .ss .no,#btRes .stars .no{filter:grayscale(1) brightness(.35)}
#battle .n0{left:20%;top:86%}#battle .n1{left:70%;top:72%}#battle .n2{left:26%;top:52%}#battle .n3{left:74%;top:37%}#battle .n4{left:46%;top:14%}#battle .arw{position:absolute;top:50%;width:46px;z-index:3}#battle .arw img{width:100%}#battle .arw.l{left:4px}#battle .arw.r{right:4px}#battle .arw.r img{transform:scaleX(-1)}#battle .arw:disabled{opacity:.25}
#battle .inf{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center}#battle .fc{display:flex;margin-right:16px}#battle .fc span{position:relative;width:38px;aspect-ratio:300/418;margin-right:-10px;box-shadow:0 0 0 2px #1a0c06}#battle .fc .hd{width:50px;z-index:2;align-self:center;box-shadow:0 0 0 3px #ffd75a;margin-right:-6px}#battle .fc .ci{position:absolute;inset:0;width:100%;height:100%}#battle .inf .tx b{display:block;font:22px "Black Han Sans";color:#ffe9a8}#battle .inf .tx small{font:700 13px/1.35 "Gothic A1";color:#f1dcb0;word-break:keep-all}#battle .inf .kbtn{font-size:22px!important}#battle .inf .kbtn:disabled{filter:grayscale(1)!important}
#btRes .stars{display:flex;justify-content:center;margin:-4px 0 0}#btRes .stars img{width:64px;animation:tup .5s cubic-bezier(.2,1.6,.4,1) both}#btRes .stars img:nth-child(2){animation-delay:.18s;margin-top:-10px}#btRes .stars img:nth-child(3){animation-delay:.36s}
@media (orientation:portrait){#battle .adv .hhd{justify-content:flex-start;gap:6px}#battle .adv .rib{width:52%}#battle .adv .rib b{font-size:18px}#battle .adv .tot{font-size:19px}#battle .adv .tot small{font-size:13px}#battle .inf{grid-template-columns:auto auto}#battle .inf .tx{grid-column:1/3;grid-row:1}}
@media (orientation:landscape){#battle .n0{left:12%;top:72%}#battle .n1{left:30%;top:40%}#battle .n2{left:47%;top:72%}#battle .n3{left:64%;top:40%}#battle .n4{left:84%;top:56%}#battle .arw.l{left:6px}#battle .arw.r{right:6px}#battle .arw{top:44%}}
#battle .rtW{display:grid;grid-template-columns:64px 1fr;gap:14px;align-items:center}#battle .rtW .cd{position:relative;aspect-ratio:300/418;animation:rtw 1.6s steps(6) infinite alternate}#battle .rtW .ci,#battle .rtC .ci{width:100%!important;aspect-ratio:300/418;box-shadow:0 0 0 3px #ffd75a,0 0 0 5px #3a1c06}@keyframes rtw{100%{transform:translateY(-6px)}}#battle .rtW b{display:block;font:22px "Black Han Sans";font-weight:400;color:#ffe9a8}#battle .rtW small{display:block;margin-top:5px;font:700 14px/1.45 "Gothic A1";color:#f1dcb0;word-break:keep-all}#battle .rtV{display:grid;grid-template-columns:1fr 64px 1fr;gap:8px;align-items:center;justify-items:center}#battle .rtV>img{width:84%}#battle .rtC{width:72px;text-align:center}#battle .rtC b{display:block;margin:9px -14px 0;font:17px "Black Han Sans";font-weight:400;color:#ffe9a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#battle .rtV p{grid-column:1/4;margin:0;font:18px "Black Han Sans";color:#fff2d0}#battle .rtl .scNt{min-height:20px;margin:0}#battle .rtE{padding-top:26px}#battle .mbx{flex:none;width:100%;display:grid;gap:12px;justify-items:center;position:relative;z-index:2}#battle .mbx .mb{position:relative;width:min(76vw,312px);height:94px}#battle .mbx .mb:active{transform:translateY(3px);filter:brightness(1.15)}#battle .mbx .bg{position:absolute;inset:0;width:100%;height:100%}#battle .mbx span{position:absolute;left:34px;right:0;top:24%;height:30%;display:grid;place-items:center;font:25px/1 "Black Han Sans";color:#fff6d0;text-shadow:0 3px 0 #2a0c08,3px 0 0 #2a0c08,-3px 0 0 #2a0c08,0 -3px 0 #2a0c08;white-space:nowrap}#battle .mbx .ic{position:absolute;width:34px;height:34px;top:30px;left:11.5%;object-fit:contain}#battle .mbx em{position:absolute;left:34px;right:0;bottom:24%;text-align:center;font:14px/1 "Black Han Sans";font-style:normal;color:#ffe9a8;text-shadow:0 2px 0 #1a0f08,2px 0 #1a0f08,-2px 0 #1a0f08,0 -2px 0 #1a0f08;white-space:nowrap}#battle .mbx em.on{color:#d8ff9a}@media (orientation:portrait){#battle .mbx{gap:4px;margin-top:-4px}#battle .home .cap{min-height:110px}}@media (orientation:portrait) and (max-height:860px){#battle .mbx .mb{height:88px}#battle .mbx .ic{top:27px}}#battle .mbx .mb:first-child{animation:hgo 1.5s steps(5) infinite}
@media(max-height:690px) and (orientation:portrait){#battle .home .cap .pd{width:min(56%,205px)}#battle .mbx{gap:4px}#battle .mbx .mb{height:78px}#battle .mbx span{font-size:21px}#battle .mbx .ic{top:25px;width:28px;height:28px}#battle .mbx em{font-size:13px}}
@media (orientation:landscape){#battle .home .mbx{grid-column:2;grid-row:3;grid-template-columns:1fr 1fr;gap:10px;max-width:440px}#battle .mbx .mb{width:100%;height:clamp(76px,22dvh,104px)}#battle .mbx span{left:0;font-size:21px}#battle .mbx .ic{display:none}#battle .mbx em{left:0;font-size:13px}}
#battle .hsp{flex:1}#battle .home .htop small{white-space:nowrap}@media(max-width:400px){#battle .home .htop .me{padding-right:6px!important}#battle .home .htop small{font-size:11px}#battle .home .ld{width:74px;margin-right:4px}}#battle .ld{position:relative;width:86px;height:42px;margin-right:8px}#battle .ld img{position:absolute;inset:0;width:100%;height:100%}#battle .ld span{position:absolute;inset:0;display:grid;place-items:center;font:15px "Black Han Sans";color:#ffe9a8}
@media (orientation:landscape){
#battle .hin{width:min(100%,1180px);padding:max(6px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));gap:6px}
#battle .home .hin{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1.1fr) auto auto;column-gap:16px;justify-items:center;align-items:center}
#battle .home .htop{grid-column:1/3;width:100%;position:relative;z-index:3}#battle .foes .my{grid-template-columns:66px 1fr;gap:10px}#battle .foes .my .bem{width:76px}#battle .foes .my b{font-size:21px}#battle .foes .my em{font-size:12.5px;white-space:nowrap}#battle .home .logo{grid-column:2;grid-row:2;width:min(100%,66dvh,460px);margin:0;align-self:end}#battle .home .logo b{font-size:clamp(20px,5.2dvh,34px)}
#battle .home .cap{grid-column:1;grid-row:2/4;height:100%;min-height:0;align-self:stretch}#battle .home .cap .pd{width:min(80%,62dvh)}#battle .home .cap .cd{height:80%;bottom:18%}#battle .home .plq{grid-column:1;grid-row:4;height:46px;margin:-6px 0 0}
#battle .home .go{grid-column:2;grid-row:3;width:min(80%,58dvh,340px)}#battle .home .go span{font-size:clamp(26px,9dvh,46px)}#battle .home .hnav{grid-column:2;grid-row:4}#battle .hnav button,#battle .hnav .bx{width:clamp(48px,15dvh,74px);height:auto}#battle .hnav .ic{left:23%;top:15%;width:54%;height:auto;aspect-ratio:1}#battle .hnav b{font-size:clamp(12px,3.6dvh,15px)}
#battle .foes .hin,#battle .rank .hin{display:grid;grid-template-columns:minmax(250px,.8fr) minmax(0,1.2fr);grid-template-rows:auto auto minmax(0,1fr) auto;column-gap:14px}
#battle .foes .hhd,#battle .rank .hhd,#battle .foes #btMy,#battle .foes .tabs2,#battle .foes .tip.bot{grid-column:1}#battle .foes .tabs2{grid-row:3;align-self:center}#battle .foes .tip.bot{grid-row:4}
#battle .foes .lst,#battle .rank .lst{grid-column:2;grid-row:1/5}#battle .rib{width:min(66%,230px)}#battle .rib b{font-size:18px}#battle .sq{width:44px;height:44px}
#battle .rank .pod{grid-row:2/4;align-self:center;width:min(100%,86dvh);justify-self:center;margin:0}#battle .rank #btMy{grid-column:1;grid-row:4}#battle .rank .tip.bot{display:none}#battle .rank .my{grid-template-columns:54px 1fr;border-width:12px}#battle .rank .my .bem{width:60px;margin:-4px 0}#battle .rank .my small{display:none}#battle .rank .my b{font-size:19px}#battle .rank .my em{font-size:12px}
#battle .hub .btDeck{grid-template-columns:repeat(5,1fr)}#battle .deck .pan{width:min(100%,112dvh);align-self:center}#battle .deck .pan .tip{margin-bottom:2px;font-size:13px}#battle .hub .btDeck{gap:12px;padding-top:10px}#battle .side .hin{overflow:auto}#battle .side .pan{width:min(100%,700px);align-self:center}
#bt{width:100vw!important;display:block!important}
#bt .fld{position:absolute;inset:0;margin:0}#bt .btTop{position:absolute;left:50%;top:0;transform:translateX(-50%);width:min(56vw,560px);height:auto;aspect-ratio:200/25}#bt .mini{position:absolute;left:50%;top:min(7.6vw,76px);transform:translateX(-50%);width:min(34vw,340px);z-index:4;border:2px solid #6b4a22}
#bt .tray{position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:min(54vw,104vh,620px);background:none;padding-bottom:max(3px,env(safe-area-inset-bottom));z-index:7}#bt .hwrap{width:100%;height:auto;aspect-ratio:200/50;margin:0}#bt .en{padding:0 6px;margin-bottom:-2px}#bt .eg{flex:1;height:auto;aspect-ratio:150/16;max-height:40px}#bt .eg b{font-size:15px}#bt .rb.up{width:40px;height:40px}
#bt .ctl{bottom:0;padding:0 max(18px,env(safe-area-inset-right)) 24px max(18px,env(safe-area-inset-left))}#bt .rb.sk{width:clamp(64px,21vh,92px);height:clamp(64px,21vh,92px)}#bt .rb.cn{width:clamp(58px,19vh,82px);height:clamp(58px,19vh,82px)}
#bt .uls{left:auto;right:max(24px,env(safe-area-inset-right));transform:none;bottom:calc(clamp(58px,19vh,82px) + 48px);gap:26px}#bt .ulb{width:clamp(50px,16vh,72px)}#bt .x{right:max(8px,env(safe-area-inset-right));top:8px;font-size:14px;padding:7px 11px}#bt .x.cam{top:50px}
#bt>.dmBt{left:auto;top:max(4px,env(safe-area-inset-top));right:calc(max(8px,env(safe-area-inset-right)) + 86px)}#bt>.dmSay{bottom:calc(min(54vw,104vh,620px)*.335 + 8px)}#bt.cine .tray,#bt.cine .mini{visibility:hidden}#bt .ban{top:34%}#bt .res .box{width:min(94%,460px)!important}}
@media (orientation:landscape) and (max-width:830px){#bt .btTop{width:52vw}}
@media (orientation:landscape) and (max-height:560px){#bt .res{align-items:center;padding:4px 0}#btRes .box{width:min(92vw,600px)!important;border-width:14px!important;margin:50px auto 6px!important;row-gap:6px!important;padding:0 6px 2px!important;height:auto!important;max-height:none!important;min-height:min-content}#bt .res.on{align-content:safe center}#btRes .rw0{width:210px;margin-top:-62px}#btRes .rw0 h2{font-size:22px!important}#btRes p{margin:0}#btRes .mvp{position:absolute;left:8px;top:8px;width:58px!important}#btRes .rw{gap:6px!important}#btRes .rw span{font-size:14px!important;padding:3px 10px!important}#btRes .tier:not(:empty){grid-template-columns:62px 1fr}#btRes .tier img{width:62px}#btRes .tier b{font-size:20px}#btRes .act button{font-size:18px!important;padding:0 8px!important}}
@media (orientation:landscape) and (max-aspect-ratio:13/10){#bt .tray{width:min(66vw,620px)}#battle .foes .hin,#battle .rank .hin{grid-template-columns:minmax(250px,1fr) minmax(0,1.2fr)}}

#btRes .box{border:20px solid transparent!important;border-image:url(ui/kit/pn_small.webp) 22 fill/20px stretch!important;background:none!important;box-shadow:none!important;border-radius:0!important;padding:0 6px 6px!important;animation:none;box-sizing:border-box!important;width:min(94%,430px)!important;max-width:none!important;margin:60px auto 0!important;overflow:visible!important}#btRes .box:before,#btRes .box:after{display:none!important}#btRes{grid-template-columns:100%}#btRes .box{position:relative!important;inset:auto!important;grid-template-columns:100%;row-gap:12px}#btRes .act{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}#btRes .rw0{position:relative;width:300px;max-width:100%;margin:-96px auto 0;flex:none}#btRes .rw0 img{width:100%;display:block;image-rendering:pixelated}#btRes .lose .rw0 img{filter:grayscale(.8)}#btRes .rw0 h2{position:absolute;left:24%;right:24%;top:59%;height:20%;margin:0!important;padding:0;display:grid;place-items:center;font:30px "Black Han Sans"!important;color:#ffeeb0!important;background:none!important;-webkit-text-stroke:0!important;text-shadow:0 2px 0 #3a1406,2px 0 0 #3a1406,-2px 0 0 #3a1406!important;filter:none!important}
#btRes .rw span{border:0!important;border-radius:0!important;background:#1c0f0a!important;box-shadow:0 0 0 2px #b98032}#btRes .tier{display:none}#btRes .tier:not(:empty){display:grid;grid-template-columns:92px 1fr;gap:12px;align-items:center;text-align:left;width:100%}#btRes .tier img{width:92px}#btRes .tier.up img{animation:tup .7s cubic-bezier(.2,1.6,.4,1)}@keyframes tup{0%{transform:scale(2.2);opacity:0}}#btRes .tier b{font:23px "Black Han Sans"}#btRes .tier small{font:700 13px "Gothic A1";color:#d9c090}#btRes .xp,#battle .hub .xp{height:14px;margin:5px 0 4px;background:#1c0f0a;box-shadow:0 0 0 2px #d9a441,0 0 0 4px #2a1508}#btRes .xp i{display:block;height:100%;background:repeating-linear-gradient(90deg,#4fc8ff 0 8px,#1d1410 8px 10px);box-shadow:inset 0 4px 0 #ffffff55}
#btRes .act button,#battle .kbtn{border:15px solid transparent!important;border-image:url(ui/kit/bt_red.webp) 26 30 fill/15px 17px stretch!important;background:none!important;box-shadow:none!important;border-radius:0!important;padding:4px 8px!important;font:20px "Black Han Sans"!important;color:#fff2c4!important;text-shadow:0 2px 0 #3a1406!important;white-space:nowrap;filter:none!important}#btRes .act #btOut{border-image-source:url(ui/kit/bt_gold.webp)!important}
#battle .side .pan{display:grid;gap:10px}#battle .scR{display:grid;grid-template-columns:3fr 2fr;gap:8px;flex:none}#battle .scR button{border:12px solid transparent;border-image:url(ui/b_navy.webp) 52 48 60 48 fill/12px 12px 14px stretch;background:none;color:#f3e6c8;font:inherit;cursor:pointer;padding:0;text-align:left;min-width:0}#battle .scR button:active{transform:translateY(2px)}#battle .scMe{grid-column:1/-1;display:grid;grid-template-columns:52px 1fr;gap:10px;align-items:center}#battle .scMe .em{width:52px;height:52px;object-fit:contain;image-rendering:pixelated}#battle .scMe b{display:block;font:20px "Black Han Sans";font-weight:400}#battle .scMe .xp{display:block;height:9px;background:#0c1030;box-shadow:0 0 0 2px #3a4a8a;margin:4px 2px}#battle .scMe .xp i{display:block;height:100%;background:linear-gradient(#ffe48a 0 40%,#e2a02e 40%)}#battle .scR small{display:block;font:700 13px/1.3 "Gothic A1";color:#cfd8ff}#battle .scBig{border-image-source:url(ui/b_red.webp)!important;display:flex;flex-direction:column;gap:4px}#battle .scBig.cup{border-image-source:url(ui/b_navy.webp)!important}#battle .scBig img{width:100%;height:clamp(64px,11dvh,110px);object-fit:cover;image-rendering:pixelated;display:block}#battle .scBig.cup img{object-fit:contain}#battle .scBig b{display:block;font:20px/1.15 "Black Han Sans";font-weight:400;color:#ffe9a8;word-break:keep-all}#battle #scAim{color:#ffe94a;font:18px/1.2 "Black Han Sans";font-weight:400;word-break:keep-all}#battle .scH{margin:0;font:18px "Black Han Sans"!important;font-weight:400;color:#ffe9a8;text-shadow:0 2px 0 #120a04;flex:none}#battle .scTm{display:grid;justify-items:center;gap:0;border:0!important;background:none!important;color:#ffe9a8;padding:0;min-width:48px;cursor:pointer}#battle .scTm img{width:34px;height:34px;object-fit:contain;image-rendering:pixelated}#battle .scTm b{font:14px "Black Han Sans";font-weight:400;text-shadow:0 2px 0 #120a04}#battle .lv.dar{margin:0!important}#battle .nm2 small{white-space:nowrap}#battle .nm2 b{min-width:0}#battle .nm2 .aim{display:inline-block;font:14px "Black Han Sans";font-style:normal;color:#3a1406;background:#ffd54a;padding:1px 6px;margin-left:6px;vertical-align:2px;text-shadow:none}#battle .nm2 u{text-decoration:none;font:700 12px "Gothic A1";margin-left:4px;color:#ff9d8f}#battle .nm2 u.m{color:#ffd98a}#battle .nm2 u.e{color:#9fe6a0}#battle .lv.dar{background:linear-gradient(#d8442f,#a3261c)!important;box-shadow:inset 0 0 0 2px #ffcf6a,0 3px 0 #3a0c08!important;min-width:80px!important;color:#fff2c4!important}#battle .lv.dar small{color:#ffe27a!important;font-size:15px!important}#battle .scNt{margin:0;text-align:center;font:700 15px "Gothic A1";color:#ffe9a8;text-shadow:0 1px 2px #000}#battle .tabs2.two{grid-template-columns:1fr 1fr!important}@media(orientation:landscape){#battle .scR{grid-template-columns:35fr 40fr 25fr;width:min(100%,980px);align-self:center}#battle .scMe{grid-column:auto}#battle .scBig{flex-direction:row;align-items:center}#battle .scBig img{width:42%;height:56px;flex:none}#battle .scH{width:min(100%,980px);align-self:center}}@media(orientation:landscape) and (max-height:560px){#battle .scs .scH{font-size:14px!important;line-height:1}#battle .scs .scG .scM small{display:none!important}#battle .scBig b,#battle .scMe b{font-size:17px}#battle .scR small{font-size:12px}#battle #scAim{font-size:16px}#battle .scBig img{height:46px}#battle .scR button{height:clamp(70px,24dvh,96px)}#battle .scs .hin{gap:4px!important;justify-content:flex-start!important}#battle .scs .scG{flex:1;align-content:stretch!important;grid-auto-rows:1fr!important;overflow:hidden!important}#battle .scs .scG .scM{min-height:0;overflow:hidden;position:relative}#battle .scs .scG .scM img{height:100%!important;margin:0!important;object-fit:cover}#battle .scs .scG .scM b{position:absolute;left:8px;bottom:5px;font-size:19px!important;text-shadow:0 0 3px #120a04,0 2px 0 #120a04,2px 0 0 #120a04,-2px 0 0 #120a04,0 -2px 0 #120a04}#battle .scs .scB .tip{margin:0;font-size:12px!important}#battle .scMe{grid-template-columns:42px 1fr}#battle .scMe .em{width:42px;height:42px}}#battle .side h3{margin:0;font:21px "Black Han Sans";color:#ffe9a8}#battle .side p{margin:0;font:700 15px/1.55 "Gothic A1";color:#f1dcb0;word-break:keep-all}#battle .scG{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:8px;overflow:auto;min-height:0;align-content:start}@media(orientation:landscape){#battle .scG{grid-template-columns:repeat(4,1fr);width:min(100%,980px);align-self:center}}#battle .scs .tip.bot{text-shadow:0 1px 2px #000}@media(orientation:landscape) and (max-height:560px){#battle .scM small{white-space:nowrap;overflow:hidden;font-size:11px!important}#battle .scM img{aspect-ratio:auto!important;height:12.5dvh;margin-bottom:1px!important}#battle .hub .scM b,#battle .hub .scM small{line-height:1.25!important}#battle .hub .scM{padding:0 4px!important}#battle .scM b{font-size:17px!important}#battle .scM small{font-size:12px!important}#battle .scG{gap:4px!important}}#battle .scM img{width:100%;aspect-ratio:16/7;object-fit:cover;box-shadow:0 0 0 2px #1a0c06;margin-bottom:5px}#battle .hub .scM{height:auto;text-align:left;display:block;padding:4px 8px!important;border:12px solid transparent!important;border-image:url(ui/kit/tab_off.webp) 14 fill/11px stretch!important;border-radius:0}#battle .hub .scM b{display:block;font:19px "Black Han Sans";color:#ffe9a8}#battle .hub .scM small{font:700 13px "Gothic A1";color:#e2c99a}#battle .side .kbtn{justify-self:center;font-size:24px!important;padding:6px 22px!important}
#battle .btHome{position:relative;height:clamp(400px,calc(100dvh - 372px),620px);overflow:hidden;box-shadow:0 0 0 3px #d9b25a,0 0 0 6px #2a1606,0 10px 0 #120a04}
#battle .btHome .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 100%}
#battle .btHome .hlogo{position:absolute;left:50%;top:14px;width:min(330px,88%);transform:translateX(-50%)}#battle .btHome .hlogo img{width:100%;display:block}
#battle .btHome .hlogo b{position:absolute;inset:0;display:grid;place-items:center;padding-bottom:12%;font:clamp(28px,8.6vw,38px) "Black Han Sans";color:#fff6cf;text-shadow:0 3px 0 #5a0c10,0 0 6px #5a0c10}
#battle .btHome .sub{position:absolute;left:0;right:0;top:122px;margin:0;text-align:center;font:800 14px "Gothic A1";color:#fff;text-shadow:0 0 4px #000,0 2px 3px #000}
#battle .btHome .hvs{position:absolute;bottom:176px;width:120px;height:120px;image-rendering:pixelated;filter:drop-shadow(0 5px 0 #0006)}#battle .btHome .hvs.a{left:11%}#battle .btHome .hvs.b{right:11%}
#battle .btHome button{position:absolute;border:0;background:none;padding:0;cursor:pointer}#battle .btHome button img{width:100%;height:100%;display:block}#battle .btHome button span{position:absolute;inset:0;display:grid;place-items:center;padding-bottom:5%;font-family:"Black Han Sans";color:#fff6cf;text-shadow:0 2px 0 #0008}#battle .btHome button:active{transform:translate(var(--tx,0),3px)}
#battle .btGo{--tx:-50%;left:50%;bottom:82px;width:236px;height:88px;transform:translateX(-50%)}#battle .btGo span{font-size:38px}
#battle .hm2{position:absolute;left:0;right:0;bottom:14px;display:flex;justify-content:center;gap:12px}#battle .hm2 button{position:relative!important;width:132px;height:54px}#battle .hm2 span{font-size:20px}
#battle .btMe{margin:8px 0 0;text-align:center;font:18px "Black Han Sans";color:#ffe9a8}#battle .btMe b{font-size:24px;color:#ffd54a;font-weight:400}
#battle .btSub{display:grid;grid-template-columns:1fr 1fr;gap:10px}#battle .btSub button{display:grid;grid-template-columns:44px 1fr;gap:10px;align-items:center;text-align:left;padding:10px;border:0;background:#2a1a0c;box-shadow:inset 0 0 0 2px #6b4a22,0 3px 0 #120a04;color:#f3dca0;cursor:pointer}#battle .btSub .ci{width:44px;aspect-ratio:300/418}#battle .btSub b{display:block;font:18px "Black Han Sans";color:#ffe9a8;font-weight:400}#battle .btSub small{font:700 12px "Gothic A1";word-break:keep-all}
#battle .btHome>canvas.gl,#battle .btSt>canvas.gl{position:absolute;inset:0;width:100%;height:100%}#battle .btHome.st3 .hvs,#battle .btHome.st3 .bg{display:none}
#battle .btSt{position:relative;height:clamp(150px,24dvh,230px);overflow:hidden;background:#171022;box-shadow:0 0 0 3px #d9b25a,0 0 0 6px #2a1606,0 8px 0 #120a04}#battle .btSt.tall{height:clamp(220px,34dvh,320px)}
#battle .stTag{position:absolute;left:0;top:0;display:flex;align-items:center;gap:3px;white-space:nowrap;font:15px "Black Han Sans";color:#fff6cf;text-shadow:0 2px 0 #1a0c04,2px 0 0 #1a0c04,-2px 0 0 #1a0c04,0 -2px 0 #1a0c04;pointer-events:none}#battle .stTag b{font-weight:400}#battle .stTag img{width:26px;filter:drop-shadow(0 2px 0 #0008)}
#battle .btBar{display:flex;align-items:center;gap:12px;margin-top:12px}#battle .btBar h2{margin:0;font:28px "Black Han Sans";color:#ffe9a8;text-shadow:0 3px 0 #120a04}#battle .btBk{border:0;background:url(ui/b_navy.webp) center/100% 100%;width:84px;height:40px;padding:0 0 4px;font:17px "Black Han Sans";color:#fff6cf;cursor:pointer}
#battle .btTip{margin:2px 4px;font:700 14px/1.5 "Gothic A1";color:#cfd6f5;word-break:keep-all}
#battle .btFoe .lv{font:16px "Black Han Sans";font-style:normal;padding:8px 10px;min-width:58px;text-align:center;color:#fff;background:#3b6fb0;box-shadow:inset 0 0 0 2px #0004,0 3px 0 #0b1230}#battle .btFoe .lv.e{background:#3f8a4a}#battle .btFoe .lv.h{background:#b03434}#battle .btFoe:disabled{opacity:.45}#battle .btFoes .btFoe.on{border-image-source:url(ui/b_gold.webp)}#battle .btFoe.on b,#battle .btFoe.on small{color:#3b2500}#battle .btFoes .btFoe{padding:2px 4px;min-height:0;border:13px solid transparent;border-radius:0;border-image:url(ui/b_navy.webp) 52 48 60 48 fill / 13px 13px 15px stretch;background:none;grid-template-columns:40px 1fr auto}#battle .btFoes .btFoe .ci{width:40px;margin:-6px 0}#battle .btFoe:active{transform:translateY(2px)}#battle .btFoe .lv{margin:-4px 0;box-shadow:inset 0 0 0 2px #ffe08a88,0 3px 0 #0b1230}
#battle .btRe{justify-self:center;border:0;background:url(ui/b_navy.webp) center/100% 100%;width:178px;height:52px;padding:0 0 5px;font:18px "Black Han Sans";color:#fff6cf;cursor:pointer}
#battle .btRkL{display:grid;gap:6px;align-content:start;grid-auto-rows:min-content}#battle .rk .md{height:34px;object-fit:contain}#battle .rk{display:grid;grid-template-columns:36px 36px 1fr auto;gap:10px;align-items:center;padding:0 4px;border:12px solid transparent;border-image:url(ui/b_navy.webp) 52 48 60 48 fill / 12px 12px 14px stretch}#battle .rk.me{border-image-source:url(ui/b_red.webp)}#battle .rk .ci{margin:-5px 0}#battle .rk .md{width:34px}#battle .rk .no{text-align:center;font:19px "Black Han Sans";color:#aab3e0}#battle .rk .ci,#battle .rk .nc{width:36px;aspect-ratio:300/418;background:#0c1030}#battle .rk b{display:block;font:18px "Black Han Sans";font-weight:400;color:#ffe9a8}#battle .rk small{font:700 12px "Gothic A1";color:#aab3e0}#battle .rk em{font:19px "Black Han Sans";font-style:normal;color:#ffd54a}
#battle .btHero{position:relative;height:150px;border-radius:8px;overflow:hidden;background:url(ui/bt_bg.webp) center 55%/cover;box-shadow:0 0 0 3px #d9b25a,0 8px 14px #000a}
#battle .btHero b{position:absolute;left:14px;bottom:12px;font:28px "Black Han Sans";color:#fff6cf;-webkit-text-stroke:2px #7a4a00;text-shadow:0 3px 0 #7a4a00}
#battle .btHero small{position:absolute;right:12px;bottom:14px;padding:4px 10px;border-radius:6px;background:#0f1433e6;border:1px solid #b8891c;color:#ffe9a8;font:13px "Black Han Sans"}
#battle .btPanel{border:16px solid transparent;border-image:url(ui/f_panel.webp) 96 fill / 16px stretch;display:grid;gap:8px}
#battle .btPanel>h3{margin:-6px 0 0;font:18px "Black Han Sans";color:#ffd54a}
#battle .btDeck{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
#battle .dkTop{display:flex;align-items:center;gap:8px;justify-content:space-between;flex-wrap:wrap}#battle .lims{display:flex;gap:6px;flex-wrap:wrap}#battle .lims i{font:700 13px "Gothic A1";color:#e2c99a;background:#1a0f08;box-shadow:inset 0 0 0 2px #6b4a22;padding:4px 8px}#battle .lims i b{font:15px "Black Han Sans";color:#ffe9a8}#battle .lims i.full b{color:#ff9a6a}#battle .side .dkTop .kbtn{font-size:16px!important;padding:4px 14px!important;opacity:.85}#battle .dkTop .kbtn.on{opacity:1;filter:brightness(1.15)}
#battle .dkAll{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:12px 10px;padding:10px 8px;background:#120a04;box-shadow:inset 0 0 0 2px #6b4a22}#battle .hub .dkAll .dc{position:relative;aspect-ratio:300/418;height:auto;padding:0!important;border:0!important;border-image:none!important;background:#000!important;cursor:pointer;opacity:.62;overflow:visible}#battle .dkAll .dc .ci{position:absolute;inset:0;width:100%;height:100%}#battle .dkAll .dc.in{opacity:1;box-shadow:0 0 0 2px #7a8a5a}#battle .dkAll .dc.pk{box-shadow:0 0 0 3px #ffd54a}#battle .dkAll .dc .cost{position:absolute;left:-6px;top:-6px;width:22px;height:22px;border-radius:50%;background:#9a1a8c;border:2px solid #fff3c4;display:grid;place-items:center;font:12px "Black Han Sans";color:#fff;z-index:2}#battle .dkAll .dc .ln{position:absolute;left:0;right:0;bottom:0;font:10px "Black Han Sans";color:#fff;background:#000c;z-index:2;white-space:nowrap;overflow:hidden;padding:2px}#battle .dkAll .dc em{position:absolute;right:-5px;top:-7px;font:12px "Black Han Sans";font-style:normal;color:#e8f0d8;background:#4a5a30;padding:2px 6px;z-index:3}#battle .dkAll .dc.pk em{background:#ffd54a;color:#4a300a}#battle .hub .dkAll .more{grid-column:1/-1;font:16px "Black Han Sans";color:#ffe9a8;background:#2a1a0c;padding:10px;border:0}
@media(orientation:landscape){#battle .deck .dkTop .kbtn{font-size:14px!important;border:0!important;border-image:none!important;background:#8a2420!important;box-shadow:inset 0 0 0 2px #d9a441,0 3px 0 #120a04;line-height:1!important;padding:0 10px!important;height:34px!important;min-height:0!important}#battle .deck .dkT{font-size:12px!important}#battle .scs .scB .kbtn{font-size:15px!important;border:0!important;border-image:none!important;background:#8a2420!important;box-shadow:inset 0 0 0 2px #d9a441,0 3px 0 #120a04;line-height:1!important;padding:0 14px!important;height:38px!important;min-height:0!important}#battle .hub.deck .pan{width:min(100%,1040px)!important;display:grid;grid-template-columns:minmax(0,46fr) minmax(0,54fr);grid-template-rows:auto auto 1fr;gap:6px 14px;align-content:start}#battle .deck .dkTop{grid-column:1/-1;flex-wrap:nowrap}#battle .deck .btDeck{grid-column:1;grid-row:3;grid-template-columns:repeat(5,1fr)!important;align-content:start;gap:14px 10px!important;padding:12px 8px!important}#battle .deck .dkT{grid-column:1/-1;grid-row:2;margin:0!important}#battle .deck .dkAll{grid-column:2;grid-row:3;max-height:58dvh;overflow:auto;touch-action:pan-y;grid-template-columns:repeat(auto-fill,minmax(62px,1fr))}#battle .deck .btDeck .dc .ln{white-space:nowrap;overflow:hidden;font-size:10px!important}}
#battle .scB{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap}#battle .side .scB .kbtn{font-size:17px!important;padding:4px 16px!important}
#battle .btDeck .dc{position:relative;aspect-ratio:300/418;border-radius:5px;box-shadow:0 0 0 2px #d9b25a;background:#000;cursor:pointer}
#battle .btDeck .dc.hero{box-shadow:0 0 0 3px #ffe08a,0 0 14px #ffcf4a}
#battle .btDeck .dc .ci{position:absolute;inset:0;width:100%;height:100%;border-radius:5px}
#battle .btDeck .dc .cost{position:absolute;left:-6px;top:-6px;width:24px;height:24px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0 8%,#ff6ad5 22%,#9a1a8c 80%);border:2px solid #fff3c4;display:grid;place-items:center;font:13px "Black Han Sans";color:#fff;z-index:2}
#battle .btDeck .dc .ln{position:absolute;left:0;right:0;bottom:-2px;text-align:center;font:10px "Black Han Sans";color:#fff;background:#000b;border-radius:0 0 5px 5px;z-index:2}
/* 글씨는 칸 안에 (종호 님 2027-01-02 "글씨가 칸 벗어난 것들 정리좀해라"). 테두리 그림은 늘이지 말고 border-image 로 얇게, 글씨는 그 안쪽에만 */
#battle .mbx .bg{display:none}#battle .mbx .mb{box-sizing:border-box;/* 그림에서 색칠된 곳은 위 30, 아래 33 안쪽 */border:solid transparent!important;border-width:13px 14px 14px!important;border-image:url(ui/kit/bt_red.webp) 30 32 33 fill/13px 14px 14px stretch!important;padding:0 8px!important;display:grid;grid-template:auto auto/36px 1fr 36px;align-items:center;align-content:center;height:84px}#battle .mbx #btGo{border-image-source:url(ui/kit/bt_blue.webp)!important}#battle .mbx span,#battle .mbx em,#battle .mbx .ic{position:static;inset:auto;height:auto}#battle .mbx .ic{grid-area:1/1/3/2;width:34px;height:34px}#battle .mbx span{grid-area:1/2;display:block;text-align:center;font-size:23px;line-height:26px}#battle .mbx em{grid-area:2/2;display:block;font-size:14px;line-height:17px}
@media (orientation:portrait) and (max-height:690px){#battle .mbx .mb{height:74px}#battle .mbx span{font-size:19px;line-height:21px}#battle .mbx em{font-size:12.5px;line-height:14px}#battle .mbx .ic{width:28px;height:28px}}
@media (orientation:landscape){#battle .mbx .mb{height:clamp(72px,21dvh,96px);grid-template:auto auto/0 1fr 0;align-content:center}#battle .mbx span{font-size:20px;line-height:22px}#battle .mbx em{font-size:12.5px;line-height:14px;padding:0}}
#battle .htop .me{height:62px;box-sizing:border-box;padding:0 12px 0 6px!important;border-width:11px!important;border-image-width:10px!important}#battle .htop .me b{font-size:17px;line-height:20px;max-width:46vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#battle .home .htop small{display:block;font-size:12px;line-height:15px}#battle .htop .em{width:46px;margin:-6px 2px -6px -4px}
#battle .rib b{font-size:19px;line-height:1}#battle .adv .rib b{font-size:17px}
#battle .hnav b{font-size:min(15px,3.6vw);margin-left:-4px;margin-right:-4px}
#battle .pan{padding:4px 8px}#battle .inf{padding:4px 8px}#battle .my>div{min-width:0}#battle .my b{margin:0 6px 0 0}#battle .my em{white-space:nowrap}
#battle .tabs2 button{height:46px;padding:0!important;font-size:16px!important;white-space:nowrap}#battle .tabs2 .on{border-image-width:10px 12px!important}
#battle .hub .ln2.me{padding:0 8px 0 3px!important}#battle .wl{font-size:14px;white-space:nowrap}#battle .hub .btFoe .lv{margin-right:4px!important}
#battle .tip,#battle .scM small,#battle .scH{word-break:keep-all;overflow-wrap:anywhere;white-space:normal}#battle .tip.bot{max-width:100%;box-sizing:border-box;padding:0 4px;text-wrap:balance}
#battle .kbtn,#btRes .act button{border-width:14px 16px!important;border-image-width:12px 14px!important;padding:3px 6px!important;font-size:18px!important}#battle .inf .kbtn{font-size:20px!important}
#battle .hub .dkAll .dc .ln,#battle .hub .btDeck .dc .ln{box-sizing:border-box;padding:2px 3px;word-break:keep-all;line-height:1.2;white-space:normal;overflow:hidden;text-align:center}#battle .hub .btDeck .dc .ln{font-size:12px}#battle .ln u{text-decoration:none;display:block;font-size:11px;line-height:1.1;color:#ffe08a}#battle .dkAll .ln u{font-size:9px}#battle .hub .ln{letter-spacing:-.3px}#battle .hub .ln2{column-gap:7px}#battle .nm2 small{white-space:nowrap;letter-spacing:-.3px}@media(max-width:380px){#battle .hub .ln2{grid-template-columns:30px 38px 32px minmax(0,1fr) auto;column-gap:6px}#battle .ln2 .em{width:38px}#battle .rkn{width:30px;height:38px}}
@media (orientation:landscape){#battle .deck .btDeck .dc .ln,#battle .deck .dkAll .dc .ln{white-space:nowrap;font-size:10px!important;letter-spacing:-.4px}#battle .deck .ln u{display:none}#battle .htop .me b{max-width:24vw}}
@media (orientation:portrait){#bt .res.on{overflow-y:auto;align-content:safe center}#btRes .box{height:auto!important;min-height:min-content!important;max-height:none!important;grid-auto-rows:max-content}#btRes .box p{margin:0;word-break:keep-all}#btRes .rw span{font-size:16px!important}}
@media (orientation:portrait) and (max-height:700px){#btRes .mvp{width:86px!important}#btRes .box{row-gap:8px!important}#btRes .rw0{width:250px;margin-top:-80px}#btRes .rw0 h2{font-size:25px!important}}
/* 그림 판 위 글씨: 칸은 그림에서 잰 안쪽(날개판 320x154 중 y 98~121, 리본 320x86 중 y 5~36), 크기는 판 너비에 맞춤(cqw) */
#battle .logo,#btRes .rw0,#battle .rib{container-type:inline-size}#battle .logo b,#btRes .rw0 h2{left:27%!important;right:27%!important;top:63.6%!important;height:14.9%!important;font-size:5.8cqw!important;line-height:1!important;display:flex!important;align-items:center;justify-content:center;text-shadow:0 1px 0 #3a1406,1px 0 0 #3a1406,-1px 0 0 #3a1406,0 -1px 0 #3a1406!important}#battle .rib b{left:28%;right:28%;top:5.8%;height:36.1%;font-size:6.2cqw!important;line-height:1;display:flex;align-items:center;justify-content:center;white-space:nowrap}
#btRes .rw0 h2{font-size:6.5cqw!important}
/* 블랙한산스는 글자가 줄 가운데보다 위에 있어서, 그 글꼴이 떴을 때만 조금 내림 */
.bhs #battle .logo b,.bhs #btRes .rw0 h2,.bhs #battle .rib b,.bhs #battle .plq span,.bhs #battle .mbx span,.bhs #battle .mbx em{transform:translateY(.11em)}.bhs #battle .kbtn,.bhs #btRes .act button,.bhs #battle .tabs2 button{padding-top:calc(3px + .2em)!important;padding-bottom:3px!important}.bhs #battle .tabs2 button{padding-top:.2em!important;padding-bottom:0!important}
#battle .btDeck .dc .hb{position:absolute;right:-6px;top:-8px;padding:2px 6px;border-radius:4px;background:#ffd54a;color:#4a300a;font:11px "Black Han Sans";z-index:3}
#battle .btFoes{display:grid;gap:8px}
#battle .btFoe{display:grid;grid-template-columns:44px 1fr auto;gap:10px;align-items:center;padding:8px 10px;border-radius:8px;border:2px solid #b8891c;background:#151b45;color:#e8ecff;cursor:pointer;text-align:left}
#battle .btFoe .ci{width:44px;aspect-ratio:300/418;border-radius:4px}
#battle .btFoe b{font:17px "Black Han Sans";color:#ffe9a8}#battle .btFoe small{display:block;font:700 12px "Gothic A1";color:#aab3e0}
#battle .btFoe .go{padding:8px 12px;border-radius:6px;background:linear-gradient(180deg,#f1d68a,#c49a3c);color:#4a300a;font:15px "Black Han Sans"}
#battle .btRw{display:flex;gap:8px;flex-wrap:wrap}#battle .btRw span{padding:6px 10px;border-radius:6px;background:#151b45;border:1px solid #b8891c;color:#ffe9a8;font:14px "Black Han Sans"}
`;document.head.append(s)}
let ui={};
function buildUI(){css();fitView();let el=$('#bt');if(el)el.remove();el=document.createElement('div');el.id='bt';
  el.innerHTML=`<div class="btTop"><div class="hp l" id="btMH"><b class="hlag" id="btML"></b><i id="btMB"></i></div><div class="hp r" id="btFH"><b class="hlag" id="btFL"></b><i id="btFB"></i></div><div class="clk" id="btClk">2:30</div><div class="nm l">${esc(P().me?P().me():'나')}</div><div class="nm r">${esc(G.foeName)}</div></div>
  <div class="fld" id="btFld"><canvas class="ov" id="btOv"></canvas><div class="ban" id="btBan"></div><div class="cut" id="btCut"></div><button class="x" id="btX">그만하기</button><button class="x cam" id="btCam" aria-label="카메라 거리">${BT.view.modes[camMode()][0]}</button></div>
  <div class="mini" id="btMini"><span class="vw" id="btVw"></span></div>
  <div class="ctl"><button class="rb sk" id="btSk" aria-label="대장 기술"><span class="face"><canvas id="btFace" width="32" height="32"></canvas></span><span class="cd" id="btSkC"></span></button><button class="rb cn" id="btCn" aria-label="요새포"><span class="cd" id="btCnC"></span></button><span id="btSkN" hidden></span></div>
  <div class="uls" id="btUl"></div>
  <div class="tray"><div class="en"><div class="eg"><b id="btEg">6</b><div class="ch"><i id="btEb"></i></div><span id="btEt"></span></div><button class="rb up" id="btUp" aria-label="에너지 강화"><small id="btUpC">5</small></button></div><div class="hwrap"><div class="hand" id="btHand"></div></div></div><div class="res" id="btRes"></div>`;
  document.body.append(el);$('#btCam').onclick=camNext;if(window.JDZoom)JDZoom.bind($('#btFld'),{skip:'button,.res'});
  if(!G.on)JDDemo.mount(el,{rank:!!G.mid,get:()=>G&&G.demo,sfx:k=>P().play(k,.6),set:v=>{if(!G||G.over)return;G.demo=G.auto=v?1:0;G.dmq=null;if(v)G.dmUsed=1;ui.lastUl='-'}});
  el.addEventListener('pointerdown',e=>{if(G&&!G.over&&!G.cine&&!e.target.closest('.x,.dmBt,.res,#btDu,.fld,#h6S'))JDDemo.hand()},true);
  ui={mb:$('#btMB'),fb:$('#btFB'),ml:$('#btML'),fl:$('#btFL'),mh:$('#btMH'),fh:$('#btFH'),clk:$('#btClk'),hand:$('#btHand'),eg:$('#btEg'),eb:$('#btEb'),et:$('#btEt'),up:$('#btUp'),upc:$('#btUpC'),mini:$('#btMini'),vw:$('#btVw'),sk:$('#btSk'),skc:$('#btSkC'),ul:$('#btUl'),lastUl:'',cn:$('#btCn'),cnc:$('#btCnC'),lastHand:''};drawFace();
  $('#btSkN').textContent=(G.me.heroU.skills[0]||{}).n||'';
  const mv=d=>{G.me.move=G.me.move===d?0:d;$('#btL').classList.toggle('on',G.me.move<0);$('#btR').classList.toggle('on',G.me.move>0)};
  
  ui.sk.onpointerdown=e=>{e.preventDefault();if(useHeroSkill(G.me))P().play('el_whoosh1',.5)};
  ui.cn.onpointerdown=e=>{e.preventDefault();useCannon(G.me,'me')};
  ui.up.onpointerdown=e=>{e.preventDefault();if(upgrade(G.me)){P().play('el_ding1',.6);banner('에너지 강화!')}};
  $('#btX').onclick=()=>{if(G&&G.over&&!$('#btRes').classList.contains('on'))return;if(G&&!G.over){if(!$('#btX').dataset.ok){$('#btX').dataset.ok=1;$('#btX').textContent='한 번 더 누르면 나가요';setTimeout(()=>{const b=$('#btX');if(b){b.dataset.ok='';b.textContent='그만하기'}},2500);return}if(G.paused){const id=G.mid;close();if(id)window.NET.battleVoid(id);return}if(G.rd)JDRaid.finish();else if(G.on)RT.H.quit(G.on);else finish('lose');return}close()};
  if(window.HUD26)try{HUD26.mount({push:g=>{const Q=BT.rt,k=g.line||0,n=Math.abs(k);return n<=Q.dead?0:Math.sign(k)*Math.round((n-Q.dead)/(BT.fieldLen/2-Q.dead)*Q.dps*(g.t>BT.matchSec-BT.overtimeSec?Q.ot:1))},el,G:()=>G,esc,ci:id=>P().ci(id),paint:e=>P().paint(e),banner,snd:(n,v)=>SND.play(n,v),spark:v=>R3.spark(v,'STEEL',true),say,cap:()=>BT.energyCaps[G.me.elv],full:BT.ult.charge,star:BT.adv.star[1]})}catch(e){(G.errs=G.errs||[]).push('hud26 '+e)}
  window.addEventListener('resize',onResize)}
function onResize(){fitView();R3.resize()}
function banner(t,sm){const b=$('#btBan');if(!b)return;b.textContent=t;b.style.cssText=sm?'font-size:clamp(20px,5.6vh,34px);top:25%':'';b.classList.add('on');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('on'),1100)}
function drawFace(){const c=$('#btFace');if(!c||!G)return;const A=G.me.heroU.spr;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.clearRect(0,0,32,32);
  const a=A&&(A.idle||A.walk);if(!a){const im=new Image();im.onload=()=>{x.drawImage(im,0,0,im.width,im.width,0,0,32,32)};im.src='c/'+((window.__byId(G.me.heroU.id)||{}).i)+'.webp';return}
  const row=Math.min(a.rows-1,0);const fw=a.w,fh=a.h;x.drawImage(a.im,0,row*fh,fw,fh,(32-fw*.9)/2,(32-fh*.9)/2+2,fw*.9,fh*.9)}
const ROLEIMG={tank:'r_tank',melee:'r_melee',ranged:'r_ranged',rush:'r_rush',support:'r_support'};
function hud(){if(!G||!ui.mb)return;const pm=G.me.base/BT.baseHp,pf=G.foe.base/BT.baseHp;
  ui.mb.style.clipPath=`inset(0 ${(1-pm)*100}% 0 0)`;ui.fb.style.clipPath=`inset(0 0 0 ${(1-pf)*100}%)`;
  {const now=performance.now()/1000;for(const [k,el,w] of [[pm,ui.mh,'m'],[pf,ui.fh,'f']]){const o=ui['p'+w];if(o!=null&&k<o-.0005){el.classList.remove('hit');void el.offsetWidth;el.classList.add('hit');ui['t'+w]=now}ui['p'+w]=k;let L=ui['l'+w];if(L==null||k>L)L=k;const dt=Math.min(.1,now-(ui['n'+w]||now));ui['n'+w]=now;if(L>k&&now-(ui['t'+w]||0)>.35)L=Math.max(k,L-dt*.45);ui['l'+w]=L}
  ui.ml.style.clipPath=`inset(0 ${Math.max(2,(1-ui.lm)*100)}% 0 ${pm*100}%)`;ui.fl.style.clipPath=`inset(0 ${pf*100}% 0 ${Math.max(2,(1-ui.lf)*100)}%)`;ui.ml.style.opacity=ui.lm-pm>.002?'':'0';ui.fl.style.opacity=ui.lf-pf>.002?'':'0'}if(window.HUD26)HUD26.tick();
  const left=Math.max(0,BT.matchSec-G.t);ui.clk.textContent=`${Math.floor(left/60)}:${String(Math.floor(left%60)).padStart(2,'0')}`;ui.clk.classList.toggle('ot',left<=BT.overtimeSec);
  if(left<=BT.overtimeSec&&!G.otSaid){G.otSaid=1;BGM.fast();banner('에너지 2배!')}
  const S=G.me,cap=BT.energyCaps[S.elv],e=S.energy;ui.eg.textContent=Math.floor(e);ui.eb.style.clipPath=`inset(0 ${(1-e/cap)*100}% 0 0)`;ui.et.textContent=`${Math.floor(e)}/${cap}`;
  const uc=BT.energyUpgrade[S.elv];ui.upc.textContent=uc||'';ui.upc.hidden=!uc;ui.up.disabled=!uc||e<uc;
  ui.skc.style.setProperty('--p',(S.heroCd/BT.hero.skillCd*100)+'%');ui.sk.disabled=!S.hero||S.hero.dead||S.heroCd>0||!S.heroU.skills.length;
  ui.cnc.style.setProperty('--p',(S.cannon/BT.cannon.cd*100)+'%');ui.cn.disabled=S.cannon>0;
  /* 필살기 준비된 내 포켓몬: 눌러서 터뜨리기 */
  {const L=G.auto&&!G.demo?[]:G.units.filter(v=>v.side==='me'&&ultReady(v)).slice(0,3);const k=L.map(v=>v.id).join();if(k!==ui.lastUl){ui.lastUl=k;
    ui.ul.innerHTML=L.map(v=>`<button class="ulb" data-u="${v.id}">${P().ci(v.u.id)}<b>${esc(v.u.ult.n)}</b><i></i></button>`).join('');P().paint(ui.ul);
    ui.ul.querySelectorAll('.ulb').forEach(b=>b.onpointerdown=e=>{e.preventDefault();if(!G||G.over)return;const v=G.units.find(x=>x.id===+b.dataset.u);if(!v||!ultReady(v)||v.ultTap)return;if(G.on){if(G.on.sent['x'+v.id]>performance.now())return;b.classList.add('tap');P().play('el_whoosh1',.6);rtSend('x',v.id,'x'+v.id);return}v.ultTap=1;b.classList.add('tap');P().play('el_whoosh1',.6);if(!castUlt(v))banner('가까이 가면 바로 터져요')})}
   for(const b of ui.ul.children){const v=L.find(x=>x.id===+b.dataset.u);if(v&&v.ultTap)b.classList.add('tap');if(v)b.style.setProperty('--p',clamp(1-(G.t-v.ultAt||0)/BT.ult.hold,0,1))}}
  if(!ui.mt||G.t-ui.mt>.2){ui.mt=G.t;ui.mini.querySelectorAll('i').forEach(i=>i.remove());const W=ui.mini.clientWidth;
    for(const v of G.units){if(v.dead)continue;const i=document.createElement('i');i.style.left=(v.x/BT.fieldLen*(W-4))+'px';i.style.background=v.side==='me'?(v.hero?'#ffe08a':'#5aa8ff'):(v.hero?'#ffb08a':'#ff5a4a');i.className=(v.side==='me'?'me':'fo')+(v.hero?' he':'');ui.mini.append(i)}
    ui.vw.style.left=((G.cam-BT.view.width/2)/BT.fieldLen*W)+'px';ui.vw.style.width=(BT.view.width/BT.fieldLen*W)+'px'}
  {const can=S.hand.some(u=>!canDeploy(S,u));const idle=can&&!G.auto&&G.t-(S.lastDep??-2)>4;ui.hand.classList.toggle('go',idle);if(idle&&(!ui.nudge||G.t-ui.nudge>9)){ui.nudge=G.t;banner('카드를 눌러서 내보내요!')}}
  const key=S.hand.map(u=>u.id+(canDeploy(S,u)?0:1)+((S.reuse[u.id]||0)>G.t?Math.ceil(S.reuse[u.id]-G.t):'')).join()+'|'+(S.queue[0]||{}).id;if(key!==ui.lastHand){ui.lastHand=key;
    ui.hand.innerHTML=S.hand.map((u,i)=>{const w=(S.reuse[u.id]||0)>G.t;return `<div class="hc${canDeploy(S,u)?' no':''}" data-i="${i}" data-id="${esc(u.id)}">${P().ci(u.id)}<span class="cost">${u.cost}</span><span class="tp" style="background-image:url(ui/bt/${ROLEIMG[u.role]}.png)"></span><b class="nm6${u.n.length>6?' s':''}">${esc(u.n)}</b>${w?`<span class="lk">${Math.ceil(S.reuse[u.id]-G.t)}</span>`:''}</div>`}).join('')+(S.queue[0]?`<div class="hc next">${P().ci(S.queue[0].id)}<b class="nm6">다음</b></div>`:'');P().paint(ui.hand);
    ui.hand.querySelectorAll('.hc[data-i]').forEach(h=>h.onpointerdown=ev=>{ev.preventDefault();if(!G||G.over)return;const u=S.hand[+h.dataset.i];if(!u||u.id!==h.dataset.id||(h._t&&performance.now()-h._t<150))return;h._t=performance.now();
      const go=()=>{if(!G||G.over||G.me!==S||!S.hand.includes(u))return;const why=canDeploy(S,u);
      if(why){const e=ui.hand.querySelector(`[data-id="${CSS.escape(u.id)}"]`);e&&e.animate([{transform:'translateX(-54%)'},{transform:'translateX(-46%)'},{transform:'translateX(-50%)'}],{duration:180});if(why==='full')banner('싸움터가 꽉 찼어요');if(why==='load')banner('그림을 받고 있어요');if(why==='heavy')banner('큰 카드는 2마리까지');return}
      deploy(S,u,'me');ui.lastHand=''};
      /* 짧게 누르면 내보내고, 길게 누르면 카드를 크게 보여 줌. 진짜 손가락이 아니면(글쇠) 바로 */
      if(!ev.isTrusted||!window.HUD26||G.rd){go();return}const id=ev.pointerId;let big=0;const tm=setTimeout(()=>{big=1;HUD26.peek(u.id)},380),end=e=>{if(e.pointerId!==id)return;clearTimeout(tm);removeEventListener('pointerup',end,true);removeEventListener('pointercancel',end,true);if(big)HUD26.peek();else if(e.type==='pointerup')go()};addEventListener('pointerup',end,true);addEventListener('pointercancel',end,true)})}if(G.rd)JDRaid.hud()}

/* 결과창의 순위 점수 글과 계급 막대 (원정대·축구 같이 씀) */
const rkText=(r,res)=>!r?'':res==='auto'?'자동으로 이겨서 순위 점수는 그대로예요':r.fail?'순위 점수는 다음에 들어올 때 저장돼요':r.got?`순위 점수 ${r.got>0?'+':''}${r.got} (${r.p}점)`:res==='win'?'이 친구에게 받을 점수는 오늘 다 받았어요':`순위 점수 ${r.p}점`;
const tierShow=(E,r)=>{if(!E||!r||r.fail||r.p==null)return;const a=tierOf(Math.max(0,r.p-(r.got||0))),b=tierOf(r.p),t=BT.tiers[b],n=BT.tiers[b+1];E.innerHTML=`<img src="ui/kit/t${b}.webp" alt=""><div><b style="color:${t[2]}">${t[0]}${b>a?' 승급!':''}</b><div class="xp"><i style="width:${(n?clamp((r.p-t[1])/(n[1]-t[1]),0,1):1)*100}%"></i></div><small>${n?`${n[0]}까지 ${n[1]-r.p}점`:'가장 높은 계급이에요'}</small></div>`;E.classList.toggle('up',b>a)};
async function finish(force){if(G.over)return;cineEnd();G.over=true;const g=G;const me=G.me.base/BT.baseHp,fo=G.foe.base/BT.baseHp;let res=me>fo?'win':me<fo?'lose':Math.abs(G.pushed||0)>40?(G.pushed>0?'win':'lose'):'draw';if(me===fo&&res!=='draw'&&!force)G.byLine=1;G.res=res;if(force)res=force;else if(G.on)RT.H.ended(G.on,res);else if(!G.stg&&!G.dmUsed){streakAdd(res,G.easy);if(G.easy&&res==='win')try{localStorage.setItem('jd_bt_cw',Math.min(99,cpuWins()+1))}catch(e){}}BGM.stop(.35);
  /* 보상은 끝나는 순간 바로 확정하고 저장 (연출 중에 나가도 안 사라지게) */
  const rw=[];const S=P().S();const today=P().today();
  let st=0,first=false;if(g.stg){const i=g.stg.i;if(res==='win'){st=1+(me>=BT.adv.star[0])+(G.t<=BT.adv.star[1]);first=ADV.put(i,st);ADV.setLost(i,0)}else if(!force&&res==='lose')ADV.setLost(i,ADV.lost(i)+1)}
  if(res==='win'){if(S.btGoldDay!==today){S.btGoldDay=today;S.btGoldN=0}
    if(g.stg&&!first)rw.push('처음 깰 때만 골드를 받아요');else if(G.easy&&!g.stg&&S.btGoldN>0)rw.push('골드는 친구를 이기면 받아요');else if((S.btGoldN||0)<BT.goldWinLimit){S.btGoldN=(S.btGoldN||0)+1;P().addGold(BT.winGold);rw.push(`카드 골드 +${BT.winGold}`)}else rw.push('오늘 골드 보상은 다 받았어요');
    if(S.btWin!==today){S.btWin=today;S.btPack=(S.btPack||0)+BT.firstWinPack;rw.push('오늘 첫 승 보너스 팩')}}
  P().save&&P().save(true);
  const rr=res==='win'&&G.mid&&G.dmUsed?'auto':res;/* 자동으로 이긴 순위전은 점수도 횟수도 안 씀 */
  const rp=(window.NET&&NET.battleResult&&!G.on)?NET.battleResult(rr,{uid:G.foeUid,top:G.me.heroU.id,pt:BT.pt,id:G.mid}).catch(()=>({fail:1})):Promise.resolve(null);
  /* 마지막 일격: 무너지는 요새를 비추고 1.8초 뒤 결과 */
  if(G.byLine)rw.push(res==='win'?'요새 체력이 같아서, 앞으로 더 밀고 간 내가 이겼어요':'요새 체력이 같아서, 앞으로 더 밀고 온 상대가 이겼어요');else if(res!=='draw'){const w=res==='win'?'foe':'me';G.collapse={w,t:0};G.camLock=w==='foe'?BT.fieldLen-BT.view.width/2+60:BT.view.width/2-60;G.shake=.6;P().play('el_grand1',.9)}
  banner(res==='win'?'승리!':res==='lose'?'패배':'무승부');
  await new Promise(r=>setTimeout(r,res==='draw'?900:1900));
  /* 순위 저장이 늦어도 결과창은 바로 뜸 */
  const ptxt=r=>rkText(r,rr),tier=r=>tierShow($('#btTier'),r);
  const r=await Promise.race([rp,new Promise(q=>setTimeout(()=>q('wait'),600))]);if(G!==g)return;if(r==='wait'){rw.push('순위 저장 중');rp.then(x=>{const e=[...document.querySelectorAll('#btRes .rw span')].find(e=>e.textContent==='순위 저장 중');if(e)e.textContent=ptxt(x)||'저장했어요';tier(x)})}else if(ptxt(r))rw.push(ptxt(r));
  SND.play(res==='win'?'el_win':res==='lose'?'el_lose':'el_ding1',.8);
  let mvp=null,mv=0;for(const[k,n]of Object.entries(G.stats))if(k.startsWith('me')&&n>mv){mv=n;mvp=k.slice(2)}
  const pack=(S.btPack||0)>0&&!g.on;/* 실시간은 이어서 한 판 더. 팩은 첫 화면에서 열 수 있음 */
  $('#btRes').innerHTML=`<div class="box ${res}"><div class="rw0"><img src="ui/kit/rb_winged.webp" alt=""><h2>${res==='win'?'승리!':res==='lose'?'패배':'무승부'}</h2></div>${mvp?`<div class="mvp">${P().ci(mvp)}</div><p>가장 많이 쓰러뜨린 카드 · ${mv}마리</p>`:''}<p>${res==='win'?(g.stg?g.stg.n+' 통과!'+(st<3?` 별 조건: 내 요새 ${BT.adv.star[0]*100}% 이상, ${BT.adv.star[1]}초 안`:''):G.easy?'연습 상대를 이겼어요':esc(G.foeName)+' 친구를 이겼어요'):res==='lose'?tip():'요새 체력이 똑같아요'}</p>${g.stg&&res==='win'?`<div class="stars">${[1,2,3].map(k=>`<img class="${k<=st?'':'no'}" src="ui/kit/star.webp" alt="">`).join('')}</div>`:''}${rw.length?`<div class="rw">${rw.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}<div class="tier" id="btTier"></div><div class="act">${g.stg&&res==='win'&&g.stg.i<ADV.n()-1?'<button class="gbtn" id="btNext">다음 판</button>':''}${pack?'<button class="gbtn" id="btPk">보너스 팩 열기</button>':g.stg&&res==='win'?'':'<button class="gbtn" id="btAgain">한 판 더</button>'}${g.stg&&g.stg.boss&&res==='win'?'<button class="cbtn" id="btPvp">순위전 가기</button>':''}<button class="cbtn" id="btOut">${g.stg?'지도':g.on?'나가기':'상대 고르기'}</button></div></div>`;
  P().paint($('#btRes'));$('#btRes').classList.add('on');if(r!=='wait')tier(r);
  const lock=()=>{$('#btRes').querySelectorAll('button').forEach(b=>b.disabled=true)};
  $('#btOut').onclick=e=>{if(e.currentTarget.disabled)return;lock();if(g.on)LOBBY.view='home';close()};
  if($('#btNext'))$('#btNext').onclick=e=>{if(e.currentTarget.disabled)return;lock();const i=g.stg.i+1;close();LOBBY.adv=i;advFoe(i).then(fight)};if($('#btPvp'))$('#btPvp').onclick=e=>{if(e.currentTarget.disabled)return;lock();LOBBY.view='foes';close()};
  if($('#btPk'))$('#btPk').onclick=e=>{if(e.currentTarget.disabled)return;lock();close();openPack()};
  if($('#btAgain'))$('#btAgain').onclick=e=>{if(e.currentTarget.disabled)return;lock();if(g.on){RT.again();close();return}const f=LOBBY.lastFoe;close();if(f)fight(f)}}
/* 첫 승 팩: 받을 권리를 먼저 저장해 두고 열 때 지움 (결과창에서 꺼도 다음에 열 수 있게) */
function openPack(){const S=P().S();if(!(S.btPack>0))return;S.btPack--;window.startRip(null,1);P().save&&P().save(true)}
function tip(){const S=G.me;if(S.elv===0)return '에너지 강화를 먼저 해 보세요';if(!G.units.some(v=>v.side==='me'&&v.u.role==='tank'))return '앞에서 막아 줄 방어 카드를 넣어 보세요';return '작은 친구들이 몰려오면 요새포를 써 보세요'}
function close(){if(G&&G.on)RT.H.off(G.on);JDDemo.off();LOBBY.lock=0;BGM.stop();BGM.clear();cancelAnimationFrame(raf);R3.dispose();G=null;const el=$('#bt');if(el)el.remove();window.removeEventListener('resize',onResize);try{renderLobby()}catch(e){}}

/* ---------- 모험 ---------- 저장: S.btSt = 별 개수 글자 50칸('0'~'3') */
const ADV={n:()=>BT.adv.ch.length*BT.adv.per,str(){return String(P().S().btSt||'')},star(i){return +(this.str()[i]||0)},open(i){return i===0||this.star(i-1)>0},next(){const s=this.str();let i=0;while(i<this.n()-1&&+(s[i]||0)>0)i++;return i},
  put(i,k){const a=this.str().padEnd(this.n(),'0').split('');const first=a[i]==='0';a[i]=String(Math.max(+a[i],k));P().S().btSt=a.join('');return first},
  sum(){return [...this.str()].reduce((a,c)=>a+ +c,0)},lost:i=>{try{return +(localStorage.getItem('jd_adv_l'+i)||0)}catch(e){return 0}},setLost(i,v){try{v?localStorage.setItem('jd_adv_l'+i,v):localStorage.removeItem('jd_adv_l'+i)}catch(e){}}};
let ADC=null;const advMemo={};
/* 판마다 정해진 상대: 같은 판이면 누구에게나 같은 카드 */
async function advFoe(i){if(advMemo[i])return advMemo[i];await loadData();if(!ADC){ADC={};for(const c of (await (await fetch('data.json')).json()).cards)(ADC[c[1]]=ADC[c[1]]||[]).push(c[0])}
  const A=BT.adv,c=i/A.per|0,k=i%A.per,boss=k===A.per-1,[th,ty]=A.ch[c],n=ADV.n();let sd=i*9301+77;const rn=()=>{sd=(sd*1103515245+12345)&0x7fffffff;return sd/0x7fffffff};
  const base=i/(n-1)*7.4,own=[],seen=new Set(),take=(lv,must)=>{for(let d=0;d<8;d++){const r=A.ladder[clamp(Math.round(lv)-d,0,A.ladder.length-1)],L=ADC[r]||[];for(let q=0;q<90&&L.length;q++){const id=L[rn()*L.length|0],u=unitStats({id,g:9});if(!u||seen.has(u.dex)||!u.types.some(t=>ty.includes(t))||must&&!u.skills.length)continue;seen.add(u.dex);own.push({id,g:9});return u}}return null};
  const hero=take(base+(boss?2.6:.6),boss);for(let q=0;q<BT.deckSize;q++)take(base+rn()*2.4-1.5);
  return advMemo[i]={stg:1,i,boss,th,ch:c,k,cpu:1,uid:'cpu',own,hid:hero?hero.id:'',hn:hero?hero.n:'',n:`${c+1}-${k+1} ${boss?'대장':A.nm[th]}`}}
const advSpeed=i=>{const A=BT.adv,b=A.en[0]+(A.en[1]-A.en[0])*Math.pow(i/(ADV.n()-1),1.15)+(i%A.per===A.per-1?A.boss:0);return Math.max(.08,b*(1-A.down*Math.min(5,ADV.lost(i))))};
/* ---------- 가로 전체 화면 ----------
   누를 때만 켤 수 있음(브라우저 규칙). 안 되는 기기(아이폰)는 돌린 방향 그대로 맞춰 나옴 */
const LAND={/* 12/26 종호 님 "무조건 가로모드": 끄는 단추 없앰. 작업실(가짜 시계 VT)은 바깥 껍데기가 눕혀 주니 여기서는 안 함 */
  get wide(){try{return parent!==window&&parent.JDWIDE||null}catch(e){return null}},get want(){return !window.VT&&!this.wide},mine:0,
  touch:()=>matchMedia('(pointer:coarse)').matches,
  async on(){if(!this.want)return;try{const d=document.documentElement;if(!document.fullscreenElement&&d.requestFullscreen){this.mine=1;await d.requestFullscreen({navigationUI:'hide'})}}catch(e){this.mine=0}if($('#battle').hidden)return;try{if(this.touch())await screen.orientation.lock('landscape')}catch(e){}setTimeout(()=>this.turn(),700)},
  /* 방향을 못 잠갔으면: 카드 기록을 저장한 다음 눕힌 화면(wide.html)으로 옮겨 감. 싸우는 중에는 안 옮김 */
  async turn(){if(!this.want||this.go||!this.touch()||innerWidth>=innerHeight||$('#battle').hidden||$('#bt')||$('#ja')||$('#soc')||LOBBY.busy)return;this.go=1;const cv=document.createElement('div');cv.style.cssText='position:fixed;inset:0;z-index:99;background:#0c0806e0;display:grid;place-items:center;color:#ffe9a8;font:22px "Black Han Sans"';cv.textContent='가로 화면으로 바꾸는 중';document.body.append(cv);let ok=!!window.JD_SIM||!window.NET.online;try{if(!ok)ok=await Promise.race([window.NET.saveNow(P().S(),o=>P().mk(o)),new Promise(r=>setTimeout(()=>r(false),6000))])}catch(e){}
    if(!ok||innerWidth>=innerHeight||$('#bt')||$('#ja')||$('#soc')){this.go=0;cv.remove();return}location.replace('wide.html'+location.search+location.hash)},
  free(){try{screen.orientation.unlock()}catch(e){}},
  async leave(){const w=this.wide;if(!w){this.off();return}if(this.go)return;this.go=1;let ok=!!window.JD_SIM||!window.NET.online;try{if(!ok)ok=await Promise.race([window.NET.saveNow(P().S(),o=>P().mk(o)),new Promise(r=>setTimeout(()=>r(false),6000))])}catch(e){}this.go=0;if(!ok){toastAB('아직 저장을 못 했어요. 잠깐 뒤에 다시 눌러 주세요');return}w.out()},
  off(){this.free();if(this.mine&&document.fullscreenElement){try{document.exitFullscreen().catch(()=>{})}catch(e){}}this.mine=0}};
{let t=0;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>LAND.turn(),900)})}
setTimeout(()=>{const t=$('#btTab');t&&t.addEventListener('click',()=>LAND.on())},0);
/* 눕힌 화면에서 팩 상점, 도감 같은 다른 칸을 누르면 원래 세로 화면으로 돌아감 */
setTimeout(()=>{if(LAND.wide)document.querySelectorAll('#tabs button').forEach(b=>b.dataset.v!=='battle'&&b.addEventListener('click',e=>e.isTrusted&&LAND.leave()))},0);
const isLand=()=>innerWidth>innerHeight;
/* 가로에서는 싸움터가 화면 전체라 옆으로 더 넓게 봄 */
function fitView(){const b=BT.view.stage,L=isLand();if(!R3.stage)return;const M=BT.view.modes[camMode()];if(L){BT.view.minH=M[1];BT.view.width=clamp(M[1]*innerWidth/innerHeight,330,BT.view.landMax)}else{BT.view.width=M[2];BT.view.minH=M[2]}}
function camMode(){let m=0;try{m=+(localStorage.getItem('jd_bt_cam')||0)}catch(e){}return clamp(m|0,0,2)}
function camNext(){const m=(camMode()+1)%3;try{localStorage.setItem('jd_bt_cam',m)}catch(e){}fitView();R3.resize();const b=$('#btCam');if(b)b.textContent=BT.view.modes[m][0];P().play('el_bpop1',.4)}
/* ---------- 로비 (배틀 탭) ---------- */
const LOBBY={foes:[],lastFoe:null};
/* 고른 대장·덱은 아이마다 따로 기억 (같은 기기를 여럿이 씀) */
const pkKey=k=>k+'_'+((window.NET&&NET.me&&NET.me.uid)||'0');
const heroPick=()=>{try{const v=localStorage.getItem(pkKey('jd_bt_hero'));return v==null?localStorage.getItem('jd_bt_hero')||'':v}catch(e){return ''}},heroSet=v=>{try{localStorage.setItem(pkKey('jd_bt_hero'),v)}catch(e){}};
const PICK={get(){try{const a=JSON.parse(localStorage.getItem(pkKey('jd_bt_pick'))||'[]');return Array.isArray(a)?a.filter(x=>typeof x==='string').slice(0,BT.deckSize):[]}catch(e){return []}},set(a){try{localStorage.setItem(pkKey('jd_bt_pick'),JSON.stringify(a))}catch(e){}}};
/* 덱: 대장 1 + 나머지. list(직접 고른 카드 번호)가 있으면 그것부터, 빈 자리는 좋은 카드로 자동 */
function team(own,pick,list,free){/* free: 모험 판의 상대는 정해 둔 팀 그대로(등급 제한 없음) */const all=[];for(const o of own){const u=unitStats(o);if(u)all.push(u)}all.sort((a,b)=>b.power-a.power);let hero=pick&&all.find(u=>u.id===pick);if(!hero)hero=(list&&list.length&&all.find(u=>u.id===list[0]))||all[0];
  if(!hero){hero=fillDeck([])[0]}const H=heroFrom([hero],hero.id).hero,use=free?{free:1}:{},base=[];limAdd(use,hero);
  for(const id of list||[]){const u=all.find(u=>u.id===id);if(!u||u.dex===hero.dex||base.length>=BT.deckSize||base.some(x=>x.dex===u.dex)||!limOK(use,u))continue;u.pickN=base.length+1;base.push(u);limAdd(use,u)}
  if((list||[]).includes(hero.id))H.pickN=0;const rest=own.filter(o=>{const c=window.__byId(o.id);return c&&c.d!==hero.dex});return {hero:H,deck:fillDeck(bestDeck(rest,use,base),[hero.dex]),all,use}}
const mineTeam=()=>team(P().S().own,heroPick(),PICK.get());
async function myTeam(){await loadData();return mineTeam()}
async function foeTeam(f){await loadData();let own=null,h='';
  if(f.cpu)own=f.own;else if(window.JD_SIM)own=window.__demoOwn?window.__demoOwn(f):null;else{const p=await window.NET.profile(f.uid);own=p&&p.own;try{h=((await window.NET.battleOf(f.uid))||{}).top||''}catch(e){}}
  if(!own||!own.length)throw new Error('foe');return team(own,f.hid||h,null,!!f.stg)}
async function fight(f){if(LOBBY.busy||G)return;LAND.on();const run=LOBBY.busy=Date.now(),tok=LOBBY.tok;try{LOBBY.lastFoe=f;const slow=new Promise((_,n)=>setTimeout(()=>n(new Error('slow')),25000));
    const [a,b]=await Promise.race([Promise.all([myTeam(),foeTeam(f)]),slow]);const ok=()=>LOBBY.tok===tok&&!$('#battle').hidden;if(!ok())return;await start(a.deck,a.hero,b.deck,b.hero,f,ok)}
  catch(e){if(LOBBY.tok===tok){toastAB(e&&e.message==='other'?'다른 화면에서 배틀하고 있어요. 잠시 뒤에 다시 해요':'배틀을 못 열었어요. 다시 눌러 주세요');renderLobby()}}finally{if(LOBBY.busy===run)LOBBY.busy=0}}
/* 실시간 대결(rt.js)이 쓰는 것 */
const RTX={deploy,cannon:useCannon,hero:useHeroSkill,upgrade,ult:castUlt,ultReady,banner,finish,void(t){close();toastAB(t)},back(t){LOBBY.note=t;LOBBY.busy=0;if(G)close();else renderLobby();toastAB(t)},
  vs(o,top){const p=$('#rtMy');if(!p)return;const c=(id,n)=>`<span class="rtC">${window.__byId(id)?P().ci(id):'<i class="nc"></i>'}<b>${esc(n)}</b></span>`;p.innerHTML=`<div class="pan rtV">${c(top,NET.me.n)}<img src="ui/kit/ic_sword.webp" alt="">${c(o.top,o.n)}<p>대결 준비 중</p></div>`;P().paint(p);const l=$('#rtL');if(l)l.innerHTML='';P().play('el_grand1',.6)},
  async fight(a,b,f,alive){LAND.on();LOBBY.busy=Date.now();try{return await start(a.deck,a.hero,b.deck,b.hero,f,()=>alive()&&!$('#battle').hidden)}finally{LOBBY.busy=0}}};
/* 축구. f 가 친구면 순위전: 실시간 4대4 하나로 고정, 점수는 원정대와 같은 규칙(BT.pt)으로 축구 순위(NET.soc)에 따로 쌓임 */
async function playSoccer(mode,f){if(LOBBY.busy)return;const run=LOBBY.busy=Date.now(),tok=LOBBY.tok,ok=()=>LOBBY.tok===tok&&!$('#battle').hidden;let mid='';const N=window.NET&&NET.soc,rk=!!(f&&!f.cpu&&N);LAND.on();
  try{if(!window.JDSoccer)await loadScript('soccer.js?v=20');const a=await myTeam(),b=await foeTeam(rk?f:CPUFOE);if(!ok())return;
    const four=T=>{const L=[T.hero,...T.deck].filter(u=>u&&!u.loan),fill=T.deck.filter(u=>u.loan);while(L.length<6&&fill.length)L.push(fill.shift());return L.length>=4?L:[T.hero,...T.deck]};
    const nm=(P().S().nm||(window.NET&&NET.me&&NET.me.nm)||(P().me&&P().me())||'나');
    if(rk){mid=await N.battleBegin(f.uid);if(!ok()){N.battleVoid(mid);return}}
    const o={mode:rk?'tecmo':mode,map:window.JDSoccer.map,me:four(a),foe:rk?four(b):[b.hero,...b.deck],foeName:rk?f.n:'연습 상대',meName:nm};
    if(rk)o.rank={id:mid,live:()=>N.battleLive(mid),void:()=>N.battleVoid(mid),done:(res,g)=>N.battleResult(res,{uid:f.uid,top:a.hero.id,pt:BT.pt,id:mid,g:res==='auto'?0:g}).catch(()=>({fail:1})),text:rkText,tier:tierShow,move:async()=>{const from=LOBBY.scRk||0,r=await ladder(N),to=r.me&&r.me.rk||0;LOBBY.scRk=to;return !to?'':!from?`처음으로 ${to}위!`:from===to?`그대로 ${to}위`:`${from}위 → ${to}위`+(to<from?'!':'')},pack:()=>{const S=P().S(),t=P().today();if(S.btWin===t)return '';S.btWin=t;S.btPack=(S.btPack||0)+BT.firstWinPack;return '오늘 첫 승 보너스 팩'},back:()=>{LOBBY.view='scf';renderLobby()}};
    await Promise.race([window.JDSoccer.open(o),new Promise((_,n)=>setTimeout(()=>n(new Error('slow')),30000))]);const g=window.JDSoccer._state();if(!g)throw new Error('open');g.reopen=()=>playSoccer(mode,f)}
  catch(e){try{window.JDSoccer&&window.JDSoccer._cancel()}catch(x){}if(mid&&N)N.battleVoid(mid);if(LOBBY.tok===tok){toastAB(e&&e.message==='other'?'다른 화면에서 시합하고 있어요. 잠시 뒤에 다시 해요':'축구를 못 열었어요. 다시 눌러 주세요');renderLobby()}}finally{if(LOBBY.busy===run)LOBBY.busy=0}}
function abOwnKeys(){const set=new Set();for(const o of (P().S().own||[])){const c=window.__byId&&window.__byId(o.id);if(!c)continue;try{const sp=species(c);if(sp&&sp.dexKey)set.add(String(sp.dexKey).toUpperCase())}catch(e){}}return [...set]}
/* 오토배틀: 새 입체판(auto.js). 안 되는 폰이면 예전 판을 그대로 엶 */
async function openAB(keys){if($('#ja')||$('#abOv'))return;if(/[?&]ab=old/.test(location.search))return openABold(keys);if(!window.JDAuto)try{await loadScript('auto.js?v=11',9000)}catch(e){return openABold(keys)}stageOffLobby();
  await window.JDAuto.open({own:keys,name:(P().S().nm||(window.NET&&NET.me&&NET.me.nm)||'나'),onEnd:abReward,onClose:()=>renderLobby(),onFail:()=>openABold(keys)})}
function abReward(place){const g=BT.abGold[place]||0;if(!g)return;const S=P().S(),today=P().today();if(S.btGoldDay!==today){S.btGoldDay=today;S.btGoldN=0}
  if((S.btGoldN||0)<BT.goldWinLimit){S.btGoldN=(S.btGoldN||0)+1;P().addGold(g);P().save&&P().save(true);toastAB(`${place}등! 카드 골드 +${g}`)}else toastAB('오늘 골드 보상은 다 받았어요')}
function openABold(keys){if($('#abOv'))return;const ov=document.createElement('div');ov.id='abOv';ov.style.cssText='position:fixed;inset:0;z-index:90;background:#081626';
  const f=document.createElement('iframe');f.src=BT.abUrl+'?own='+encodeURIComponent(keys.join(','));f.style.cssText='border:0;width:100%;height:100%;display:block';f.allow='autoplay';ov.append(f);document.body.append(ov);
  const close=()=>{window.removeEventListener('message',on);ov.remove();renderLobby()};
  const on=e=>{const d=e.data||{};if(e.source!==f.contentWindow||!d.wgTft)return;if(d.wgTft==='close')close();
    if(d.wgTft==='end'){if(ov._done)return;ov._done=1;abReward(d.place)}};
  window.addEventListener('message',on);
}
function toastAB(t){document.querySelectorAll('.tstAB').forEach(e=>e.remove());const d=document.createElement('div');d.className='tstAB';d.textContent=t;d.style.cssText='position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:95;padding:10px 16px;background:#2a1a0c;border:3px solid #c9a24a;color:#ffe9a8;font:18px "Black Han Sans";box-shadow:0 4px 0 #120a04';document.body.append(d);setTimeout(()=>d.remove(),2600)}
const goView=v=>{if(v!=='live'&&window.RT)RT.leave();if(v!=='home'||LOBBY.view!=='home')LAND.on();START++;LOBBY.busy=0;LOBBY.view=v;P().play('el_bpop1',.6);renderLobby();window.scrollTo(0,0)};
/* 거대 보스전 시험판: 숨겨 둠(?raid=1). 저장·보상은 아직 아무것도 안 함 */
async function raidGo(o){await loadData();if(!window.JDRaid)await loadScript('raid.js?v=1');const T=await myTeam(),cnt={};for(const u of T.deck)cnt[u.types[0]]=(cnt[u.types[0]]||0)+1;const weak=(o&&o.weak)||Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];return fight({cpu:1,n:'거대 보스',uid:'raid',own:[{id:'a1-129',g:9}],hid:'a1-129',raid:{n:'뮤츠',max:170000,hp:104000,mates:7,...o,weak}})}
const CPUFOE={cpu:1,n:'연습 상대',uid:'cpu',own:[{id:'a1-25',g:8},{id:'a1-4',g:8},{id:'a1-7',g:8},{id:'a1-1',g:8},{id:'a1-33',g:7},{id:'a1-56',g:8},{id:'a1-94',g:7},{id:'a1-146',g:8},{id:'a1-129',g:8}]};
async function rankInfo(N=window.NET){let L=[];try{await N.battleFix(BT.pt)}catch(e){}try{L=await N.battleRank()}catch(e){}L.sort((a,b)=>(b.p||0)-(a.p||0)||(b.w||0)-(a.w||0));const u=window.NET.me&&window.NET.me.uid,i=L.findIndex(x=>x.uid===u);return {L,i,me:i>=0?L[i]:null}}
/* 화면 순서: 들어가는 화면(home) → 상대 고르기(foes) → 전투. 곁가지: 덱(deck)·순위(rank)·오토배틀(ab)·축구(sc) */
async function renderLobby(){const sec=$('#battle');if(!sec||sec.hidden)return;css();const V=LOBBY.view||'home',MODE=V;const tok=LOBBY.tok=(LOBBY.tok||0)+1;const live=()=>LOBBY.tok===tok&&!sec.hidden;
  /* 전체 화면. 그림: 우리 도트 UI 세트(ui/kit = ui_kit·포켓 나이츠 던전 배경과 엠블럼) */
  const K='ui/kit/',hub=(bg,cls,html)=>{sec.innerHTML=`<div class="hub ${cls}"><img class="hbg" src="${K}bg_${bg}.webp" alt=""><i class="hsh"></i><div class="hin">${html}</div></div>`;return sec.querySelector('.hin')};
  const head=t=>`<div class="hhd"><button class="sq" id="btBk" aria-label="뒤로"><img src="${K}sb_back.webp" alt=""></button><div class="rib"><img src="${K}rb_ribbon.webp" alt=""><b>${t}</b></div><span class="sq"></span></div>`;
  if(MODE==='sc'){hub('foe','side scs',head('축구').replace('<span class="sq"></span></div>','<button class="scTm" id="scT"><img src="'+K+'ic_shield.webp" alt=""><b>내 팀</b></button></div>')+`<div class="scR"><button class="scMe" id="scMe"><img class="em" src="${K}t0.webp" alt=""><span><b id="scTi">기록을 보는 중</b><i class="xp"><i id="scXp" style="width:0"></i></i><small id="scNx"></small></span></button><button class="scBig" id="scGo"><img src="ui/soc/m_vs.webp" alt=""><span><b>친구 팀에 도전</b><small id="scAim">이기면 축구 점수가 올라요</small></span></button><button class="scBig cup" id="scRk"><img src="ui/soc/trophy.webp" alt=""><span><b>축구 순위</b><small id="scTop"></small></span></button></div><h3 class="scH">연습 경기</h3><div class="scG">${[['turn','턴제','멈추면 힌트를 보고 골라요'],['tecmo','실시간','4대4 · 패스, 슛, 드리블, 기술'],['classic','클래식','필살기, 효과 없이 실력으로'],['pk','승부차기','5번씩 차고 막기'],['golden','골든골','3대3 · 먼저 넣으면 승리'],['fifa','위에서 보기','6대6 · 넓은 경기장'],['coach','감독','선수는 알아서, 슛만 내가']].map(([k,t,d])=>`<button class="scM" data-k="${k}"><img src="ui/soc/m_${k}.webp" alt=""><b>${t}</b><small>${d}</small></button>`).join('')}</div><div class="scB"><p class="tip bot">이기면 카드 골드 +10 · 원정대, 오토배틀과 합쳐 하루 ${BT.goldWinLimit}번</p></div>`);$('#scT').onclick=()=>goView('deck');$('#scGo').onclick=()=>goView('scf');$('#scRk').onclick=$('#scMe').onclick=()=>goView('scr');
    ladder(NET.soc).then(r=>{if(!live()||!$('#scTi'))return;const m=r.me,A=BT.tiers,L=r.L.filter(k=>k.rk);if(!m)return;const a=A[m.ti],b=A[m.ti+1];$('#scMe .em').src=K+'t'+m.ti+'.webp';$('#scTi').textContent=m.rk?`${m.rk}위 · ${a[0]} ${m.p}점`:a[0]+' · 순위 없음';$('#scTi').style.color=a[2];$('#scXp').style.width=(b?clamp((m.p-a[1])/(b[1]-a[1]),0,1):1)*100+'%';$('#scNx').textContent=b?`${b[0]}까지 ${b[1]-m.p}점`:'가장 높은 계급이에요';
      $('#scAim').textContent=aimText(r);$('#scTop').textContent=L.length?`1위 ${L[0].n}`:'첫 1위를 노려요'}).catch(()=>{});
    $('#btBk').onclick=()=>goView('home');sec.querySelectorAll('.scM').forEach(b=>b.onclick=()=>{P().play('el_bpop1',.6);playSoccer(b.dataset.k)});return}
  /* 축구 순위전도 원정대와 같은 상대 고르기·순위 화면을 씀. 순위 칸만 다름 */
  const SOC=V==='scf'||V==='scr',LG=SOC?NET.soc:NET;
  if(MODE==='ab'){hub('home','side',head('오토배틀')+`<div class="pan"><h3>4명 생존전</h3><p>상점에서 포켓몬을 사서 판에 놓으면 알아서 싸워요. 같은 포켓몬 3마리면 별이 올라가요. 마지막까지 남으면 1등!</p><p id="abOwn">내 카드를 살피는 중</p><button class="kbtn" id="abGo">시작</button></div><div class="pan"><h3>보상</h3><p>1등 카드 골드 +${BT.abGold[1]}, 2등 +${BT.abGold[2]}. 원정대 승리와 합쳐 하루 ${BT.goldWinLimit}번까지 받아요</p></div>`);$('#btBk').onclick=()=>goView('home');
    await loadData();const keys=abOwnKeys();if($('#abOwn'))$('#abOwn').textContent=keys.length?`내가 가진 카드 포켓몬 ${keys.length}종은 상점에 '내 카드'로 보이고, 내 판에서 조금 더 세요`:'카드를 모으면 그 포켓몬이 오토배틀에서 조금 더 세져요';
    $('#abGo').onclick=()=>{P().play('el_bpop1',.6);openAB(keys)};return}
  const rkI=k=>k.rk&&k.rk<=9?`<span class="rkn"><img src="${K}rk${k.rk}.webp" alt=""><b>${k.rk}</b></span>`:`<span class="rkn no"><b>${k.rk||'-'}</b></span>`;
  const line=(k,end,o='')=>`<${o?'button':'div'} class="ln2${k.me?' me':''}${k.cpu?' cpu':''}" ${o}>${k.cpu?`<span class="rkn no"><img class="shd" src="${K}ic_shield.webp" alt=""></span>`:rkI(k)}<img class="em" src="${K}t${k.ti||0}.webp" alt="">${k.top&&window.__byId(k.top)?P().ci(k.top):'<i class="nc"></i>'}<span class="nm2"><b>${esc(k.n)}${k.me?' (나)':''}</b><small style="color:${BT.tiers[k.ti||0][2]}">${k.cpu?'점수 없이 가볍게':`${BT.tiers[k.ti][0]} ${k.p}점`}</small></span>${end}</${o?'button':'div'}>`;
  if(V==='live'){hub('foe','foes rtl',head('실시간 대결')+`<div id="rtMy"><div class="pan rtW"><span class="cd"></span><div><b>상대를 기다리는 중</b><small>친구도 여기 들어오면 오른쪽에 이름이 나와요</small></div></div></div><p class="scNt" id="rtN"></p><div class="lst" id="rtL"></div><p class="tip bot">상대 쪽으로 밀고 있으면 상대 요새가 계속 깎여요<br>이기면 카드 골드 +${BT.winGold} (하루 ${BT.goldWinLimit}번) · 순위 점수는 그대로</p>`);$('#btBk').onclick=()=>goView('home');
    if(innerHeight>innerWidth)$('#rtMy small').textContent='친구도 여기 들어오면 아래에 이름이 나와요';const say=t=>{const e=$('#rtN');if(e)e.textContent=t||''};say(LOBBY.note);LOBBY.note='';
    await loadData();if(!live())return;const top=mineTeam().hero.id;$('#rtMy .cd').innerHTML=P().ci(top);P().paint($('#rtMy'));if(!NET.online||!NET.me||!NET.db||NET.blocked){say(NET.me?'지금은 인터넷에 연결되지 않아서 할 수 없어요':'내 번호로 들어온 뒤에 할 수 있어요');$('#rtMy b').textContent='아직 못 해요';return}
    loadEngines().catch(()=>{});let rk={};ladder().then(r=>{for(const k of r.L)rk[k.uid]=k;draw&&draw(last)}).catch(()=>{});let last=[],key='';
    const draw=A=>{last=A;const E=$('#rtL');if(!E)return;const k=A.map(x=>x.uid+!!rk[x.uid]).join();if(k===key&&k)return;key=k;E.innerHTML=A.length?A.map(f=>{const r=rk[f.uid]||{ti:0,p:0,rk:0};return line({...r,uid:f.uid,n:f.n,top:f.top,me:0},'<span class="lv h"><b>대결</b><small>바로 시작</small></span>',`data-u="${esc(f.uid)}"`)}).join(''):'<p class="tip rtE">아직 기다리는 친구가 없어요</p>';P().paint(E);
      E.querySelectorAll('[data-u]').forEach(b=>{b.classList.add('btFoe');b.onclick=()=>{const f=last.find(x=>x.uid===b.dataset.u);if(!f)return;P().play('el_bpop1',.6);b.classList.add('on');b.querySelector('.lv').innerHTML='<b>부르는 중</b>';key='';RT.ask(f)}})};
    draw([]);RT.enter(top,(A,n)=>{draw(A);if(n)say(n)},live).catch(()=>say('연결이 안 됐어요. 나갔다가 다시 들어와 주세요'));return}
  const btn=(id,img,t,c='')=>`<button class="kb ${c}" id="${id}"><img src="${K}${img}.webp" alt=""><span>${t}</span></button>`;
  const back=()=>{$('#btBk').onclick=()=>goView(SOC?'sc':'home')};
  if(V==='home'){
    hub('home','home',`<div class="htop"><button class="me" id="btMe"><img class="em" src="${K}t0.webp" alt=""><span><b>${esc(P().me?P().me():'나')}</b><small id="btRec">기록을 보는 중</small></span></button><span class="hsp"></span><button class="sq" id="btOff" aria-label="나가기"><img src="${K}sb_close.webp" alt=""></button></div>
      <div class="logo"><img src="${K}rb_winged.webp" alt=""><b>정도 원정대</b></div>
      <button class="cap" id="btDk"><img class="ray" src="${K}pillar.webp" alt=""><img class="pd" src="${K}pd.webp" alt=""><span class="cd" id="btCap"></span><canvas id="btV1" width="96" height="96"></canvas></button>
      <div class="plq"><img src="${K}bt_gold.webp" alt=""><span id="btCapN">대장</span></div>
      <div class="mbx"><button class="mb" id="btRt"><img class="bg" src="${K}bt_red.webp" alt=""><img class="ic" src="${K}ic_sword.webp" alt=""><span>실시간 대결</span><em id="btRtN">친구와 1대1</em></button><button class="mb" id="btGo"><img class="bg" src="${K}bt_blue.webp" alt=""><img class="ic" src="${K}ic_crown.webp" alt=""><span>순위전</span><em>점수 올리기</em></button></div>
      <div class="hnav">${[['btAd','ic_scroll','모험'],['btDk2','ic_shield','내 덱'],['btRk','ic_crown','순위표'],['btAb','ic_castle','오토배틀'],['btSc','ic_ball','축구']].map(([id,ic,t])=>`<button id="${id}"><img class="bx" src="${K}sb_blank.webp" alt=""><img class="ic" src="${K+ic}.webp" alt=""><b>${t}</b></button>`).join('')}${(P().S().btPack||0)>0?`<button id="btPkL"><img class="bx" src="${K}sb_blank.webp" alt=""><img class="ic" src="${K}ic_chest.webp" alt=""><b>보너스 팩</b></button>`:''}</div>`);
    $('#btGo').onclick=()=>goView('foes');$('#btRt').onclick=()=>goView('live');/* 지금 기다리는 친구 수 */(async()=>{while(live()&&window.RT){if(!document.hidden&&!G){const n=await RT.count(),e=$('#btRtN');if(!live()||!e)return;e.textContent=n?`친구 ${n}명이 기다려요`:'친구와 1대1';e.classList.toggle('on',n>0)}await new Promise(r=>setTimeout(r,10000))}})();$('#btAd').onclick=()=>goView('adv');$('#btDk').onclick=$('#btDk2').onclick=()=>goView('deck');$('#btRk').onclick=$('#btMe').onclick=()=>goView('rank');$('#btAb').onclick=()=>goView('ab');$('#btSc').onclick=()=>goView('sc');$('#btOff').onclick=()=>{LAND.leave();P().play('el_bpop1',.6);document.querySelector('#tabs [data-v="shop"]').click()};if($('#btPkL'))$('#btPkL').onclick=()=>{LAND.off();document.querySelector('#tabs [data-v="shop"]').click();openPack()};
    preArt();loadEngines().catch(()=>{});await loadData();if(!live())return;const H=mineTeam().hero;$('#btCap').innerHTML=P().ci(H.id);P().paint($('#btCap'));$('#btCapN').textContent='대장 '+H.n;
    sprite(H.key).then(A=>{const c=$('#btV1'),a=A&&(A.idle||A.walk);if(!c||!a||!live())return;const x=c.getContext('2d');x.imageSmoothingEnabled=false;let f=0;const row=Math.min(a.rows-1,2),k=Math.max(1,Math.floor(Math.min(96/a.w,96/(a.h*((a.bot||1)-(a.top||0))))));const tick=()=>{if(!live()||!c.isConnected)return;x.clearRect(0,0,96,96);x.drawImage(a.im,(f%a.n)*a.w,row*a.h,a.w,a.h,(96-a.w*k)/2|0,94-a.h*(a.bot||1)*k|0,a.w*k,a.h*k);f++;setTimeout(tick,Math.max(90,((a.d&&a.d[f%a.n])||8)*16))};tick()}).catch(()=>{});
    const r=await ladder();if(!live()||!$('#btRec'))return;const m=r.me;$('.home .em')&&($('.home .em').src=K+'t'+(m?m.ti:0)+'.webp');$('#btRec').innerHTML=m&&m.rk?`${m.rk}위 · ${BT.tiers[m.ti][0]} ${m.p}점`:`${BT.tiers[0][0]} · 첫 승에 도전`;return}
  if(V==='deck'){hub('deck','deck',head('내 덱')+`<div class="pan"><div class="dkTop"><span class="lims" id="dkL"></span><button class="kbtn" id="dkA">좋은 카드로 자동</button></div><div class="btDeck" id="btDeck"></div><p class="tip dkT">내 덱을 누르면 대장이 되고, 다른 카드를 누르면 넣고 빼요</p><div class="dkAll" id="dkAll"></div></div>`);back();
    await loadData();if(!live())return;const D=$('#btDeck'),AL=$('#dkAll');if(!D)return;let shown=60;
    const draw=()=>{/* 팔아서 없는 카드는 고른 목록에서도 뺌 */{const own=new Set((P().S().own||[]).map(o=>o.id)),a=PICK.get(),b=a.filter(x=>own.has(x));if(b.length!==a.length)PICK.set(b)}const T0=mineTeam(),hero=T0.hero,L=PICK.get(),dk=[hero,...T0.deck].slice(0,BT.deckSize+1),cnt=BT.limit.map((l,i)=>dk.filter(u=>!u.loan&&limOf(u.r)===i).length);
      $('#dkL').innerHTML=BT.limit.map((l,i)=>`<i class="${cnt[i]>=l[2]?'full':''}">${l[0]} <b>${cnt[i]}/${l[2]}</b></i>`).join('');$('#dkA').classList.toggle('on',!L.length&&!heroPick());
      D.innerHTML=dk.map(u=>`<div class="dc${u.id===hero.id?' hero':''}${u.loan?' loan':''}" data-id="${esc(u.id)}">${P().ci(u.id)}<span class="cost">${u.cost}</span>${u.id===hero.id?`<img class="hb" src="${K}ic_crown.webp" alt="대장">`:''}<span class="ln">${u.loan?'빌린 카드':'<u>'+esc(BT.ROLE[u.role].ko)+'</u>'+esc(u.n)}</span></div>`).join('');P().paint(D);
      D.querySelectorAll('.dc:not(.loan)').forEach(d=>d.onclick=()=>{heroSet(d.dataset.id);P().play('el_bpop1',.6);draw()});
      const ids=new Set(),A=T0.all.filter(u=>!ids.has(u.id)&&ids.add(u.id)),inD=new Set(dk.filter(u=>!u.loan).map(u=>u.id)),y=AL.scrollTop;
      AL.innerHTML=A.slice(0,shown).map(u=>{const n=L.indexOf(u.id);return `<button class="dc${inD.has(u.id)?' in':''}${n>=0?' pk':''}" data-id="${esc(u.id)}">${P().ci(u.id)}<span class="cost">${u.cost}</span><span class="ln">${'<u>'+esc(u.r)+'</u>'+esc(u.n)}</span>${inD.has(u.id)?`<em>${n>=0?'고름':'자동'}</em>`:''}</button>`}).join('')+(A.length>shown?'<button class="more" id="dkM">더 보기</button>':'');P().paint(AL);AL.scrollTop=y;if($('#dkM'))$('#dkM').onclick=()=>{shown+=60;draw()};
      AL.querySelectorAll('.dc').forEach(d=>d.onclick=()=>{const id=d.dataset.id,u=A.find(x=>x.id===id);
        if(id===hero.id){toastAB('지금 대장이에요. 위에서 다른 카드를 누르면 바뀌어요');return}
        let N=L.slice();if(N.includes(id))N=N.filter(x=>x!==id);
        else{const P0=N.map(x=>A.find(q=>q.id===x)).filter(Boolean),use={};limAdd(use,hero);
          /* 같은 포켓몬은 하나만: 새로 고른 쪽으로 바꿈 */const same=P0.find(q=>q.dex===u.dex);if(u.dex===hero.dex){toastAB('대장과 같은 포켓몬이에요');return}if(same)N=N.filter(x=>x!==same.id);
          for(const q of P0)if(q!==same&&q.id!==hero.id)limAdd(use,q);
          if(!limOK(use,u)){const l=BT.limit[limOf(u.r)];/* 자동으로 뽑힌 대장이 자리를 차지한 것이면, 고른 카드를 대장으로 */if(!heroPick()&&limOf(hero.r)===limOf(u.r)){heroSet(id);P().play('el_bpop1',.6);draw();toastAB(u.n+', 이제 대장이에요');return}toastAB(`${l[0]} 카드는 대장까지 ${l[2]}장만 쓸 수 있어요`);P().play('el_slap1',.4);return}
          if(N.filter(x=>x!==hero.id).length>=BT.deckSize){toastAB(`${BT.deckSize}장을 다 골랐어요. 하나를 먼저 빼 주세요`);return}N.push(id)}
        PICK.set(N);P().play('el_bpop1',.6);draw()})};
    $('#dkA').onclick=()=>{PICK.set([]);heroSet('');P().play('el_grand1',.4);draw();toastAB('좋은 카드부터 자동으로 골랐어요')};draw();return}
  const mine=m=>{if(!m)return '';const a=BT.tiers[m.ti],b=BT.tiers[m.ti+1],q=b?clamp((m.p-a[1])/(b[1]-a[1]),0,1):1;return `<div class="pan my"><img class="bem" src="${K}t${m.ti}.webp" alt=""><div><b style="color:${a[2]}">${a[0]}</b><em>${m.rk?m.rk+'위':'순위 없음'} · ${m.p}점 · ${m.w||0}승 ${m.l||0}패</em><div class="xp"><i style="width:${q*100}%"></i></div><small>${b?`${b[0]}까지 ${b[1]-m.p}점`:'가장 높은 계급이에요'}</small></div></div>`};
  if(V==='rank'||V==='scr'){hub('rank','rank',head(SOC?'축구 순위':'순위표')+`<div class="pod" id="btPod"></div><div class="lst" id="btRkL"><p class="tip">순위를 불러오는 중</p></div><div id="btMy"></div><p class="tip bot">이기면 +${BT.pt.win} · 나보다 높은 친구를 이기면 +${BT.pt.up} · 지면 -${BT.pt.lose}</p>`);back();
    const r=await ladder(LG);const E=$('#btRkL');if(!live()||!E)return;$('#btMy').innerHTML=mine(r.me);const L=r.L.filter(k=>k.rk);
    $('#btPod').innerHTML=L.length?`<img class="pdm" src="ui/podium.webp" alt="">`+[1,0,2].map((q,i)=>{const k=L[q];return k?`<div class="pp p${q+1}"><img class="rb" src="${K}rk${q+1}.webp" alt="${q+1}위"><b>${esc(k.n)}</b><small style="color:${BT.tiers[k.ti][2]}">${k.p}점</small><span class="cd">${k.top&&window.__byId(k.top)?P().ci(k.top):''}</span></div>`:''}).join(''):'';
    E.innerHTML=L.length?L.slice(3,60).map(k=>line(k,`<em class="wl">${k.w||0}승 ${k.l||0}패</em>`)).join(''):'<p class="tip">아직 순위에 오른 친구가 없어요. 첫 번째가 되어 보세요</p>';P().paint($('#btPod'));P().paint(E);return}
  if(V==='adv'){const A=BT.adv,cur=clamp(LOBBY.adv??ADV.next(),0,ADV.n()-1);let c=LOBBY.ch??(cur/A.per|0),sel=cur;LOBBY.adv=null;LOBBY.ch=null;
    const draw=async()=>{const [th]=A.ch[c],lock=!ADV.open(c*A.per);if((sel/A.per|0)!==c)sel=lock?c*A.per:Math.min(c*A.per+A.per-1,Math.max(c*A.per,ADV.next()));
      hub('home','adv',head(`${c+1}. ${A.nm[th]}`)+`<div class="tot"><img src="${K}star.webp" alt=""><b>${ADV.sum()}</b><small>/ ${ADV.n()*3}</small></div><button class="arw l" id="adL" ${c?'':'disabled'} aria-label="앞 맵"><img src="${K}sb_back.webp" alt=""></button><button class="arw r" id="adR" ${c<A.ch.length-1?'':'disabled'} aria-label="다음 맵"><img src="${K}sb_back.webp" alt=""></button>
        <div class="path">${[0,1,2,3,4].map(k=>{const i=c*A.per+k,o=ADV.open(i),s=ADV.star(i),b=k===A.per-1;return `<button class="nd n${k}${b?' boss':''}${o?'':' lk'}${i===sel?' on':''}" data-i="${i}"><img class="bx" src="${K}sb_blank.webp" alt=""><b>${b?`<img src="${K}ic_crown.webp" alt="대장">`:k+1}</b><span class="ss">${[1,2,3].map(z=>`<img class="${z<=s?'':'no'}" src="${K}star.webp" alt="">`).join('')}</span></button>`}).join('')}</div>
        <div class="pan inf"><div class="fc" id="adF"></div><div class="tx"><b id="adN"></b><small id="adT"></small></div><button class="kbtn" id="adG">출발</button></div>`);
      const bg=sec.querySelector('.hbg');bg.src=`ui/map/${th}.webp`;back();const mv=d=>{c=clamp(c+d,0,A.ch.length-1);P().play('el_whoosh1',.4);draw()};$('#adL').onclick=()=>mv(-1);$('#adR').onclick=()=>mv(1);
      sec.querySelectorAll('.nd').forEach(b=>b.onclick=()=>{sel=+b.dataset.i;P().play('el_bpop1',.5);sec.querySelectorAll('.nd').forEach(x=>x.classList.toggle('on',x===b));info()});
      const info=async()=>{const i=sel,o=ADV.open(i),g=$('#adG');g.disabled=!o;g.textContent=o?'출발':'잠김';$('#adN').textContent=`${c+1}-${i%A.per+1}${i%A.per===A.per-1?' 대장전':''}`;$('#adT').textContent=o?(ADV.lost(i)?`${ADV.lost(i)}번 져서 조금 쉬워졌어요`:`${A.ch[c][1].map(t=>TKO[t]).join(', ')} 포켓몬이 나와요`):'앞 판을 먼저 깨요';const f=await advFoe(i);if(!live()||sel!==i||!$('#adF'))return;$('#adF').innerHTML=[f.hid,...f.own.map(x=>x.id).filter(x=>x!==f.hid)].slice(0,5).map((id,q)=>`<span class="${q?'':'hd'}">${P().ci(id)}</span>`).join('');P().paint($('#adF'));g.onclick=()=>{if(LOBBY.busy||!ADV.open(i))return;P().play('el_bpop1',.6);g.textContent='준비 중';LOBBY.ch=c;fight(f).catch(()=>renderLobby())}};info()};
    await loadData();if(!live())return;draw();return}
  /* 상대 고르기: 순위대로. 누르면 바로 시작 */
  hub('foe','foes',head(SOC?'친구 도전':'상대 고르기')+`<div id="btMy"></div>${SOC?'<p class="scNt">친구 팀은 컴퓨터가 움직여요</p>':''}<div class="tabs2${SOC?' two':''}"><button data-m="near">내 주변</button><button data-m="top">1위부터</button>${SOC?'':'<button data-m="easy">연습</button>'}</div><div class="lst" id="btFoes"><p class="tip">상대를 찾는 중</p></div><p class="tip bot">${SOC?`이기면 +${BT.pt.win} · 나보다 높은 친구를 이기면 +${BT.pt.up} · 지면 -${BT.pt.lose}`:`이기면 카드 골드 +${BT.winGold} (하루 ${BT.goldWinLimit}번) · 오늘 첫 승은 보너스 팩`}</p>`);back();
  await loadData();const r=await ladder(LG);if(!live())return;const AIM=SOC?aimOf(r):null;if(SOC)LOBBY.scRk=r.me&&r.me.rk||0;const m=r.me||{p:0,ti:0,v:0},vs=m.d===P().today()?m.vs||{}:{},mv=m.v||0;$('#btMy').innerHTML=mine(m);
  const show=md=>{LOBBY.fm=md;sec.querySelectorAll('.tabs2 button').forEach(b=>b.classList.toggle('on',b.dataset.m===md));const all=r.L.filter(k=>k.me||(k.c||0)>=5),at=Math.max(0,all.findIndex(k=>k.me));let L=md==='easy'?[]:md==='top'?all.slice(0,40):all.slice(Math.max(0,Math.min(at-4,all.length-9)),Math.max(9,at+5));if(md!=='top'&&!SOC||md==='easy')L=[...L,{...CPUFOE,top:'a1-4',ti:0,p:0}];
    LOBBY.foes=L;const F=$('#btFoes');F.innerHTML=L.map((f,i)=>{if(f.me)return line(f,SOC?'':'<em class="wl">지금 여기</em>');const d=f.cpu?['연습','e']:(f.v||0)<mv*.6?['쉬움','e']:(f.v||0)>mv*1.6?['강함','h']:['비슷','m'],done=!f.cpu&&(vs[f.uid]||0)>=BT.pt.same;if(SOC){const pt=(f.p||0)>(m.p||0)?BT.pt.up:BT.pt.win,H=line(f,`<span class="lv dar"><b>도전</b><small>${done?'점수 끝':'+'+pt}</small></span>`,`data-i="${i}" data-foe="1"`);return H.replace('</b><small',`${AIM&&AIM.f.uid===f.uid?'<i class="aim">목표</i>':''}</b><small`).replace('</small></span>',` <u class="${d[1]}">${d[0]}</u></small></span>`)}return line(f,`<span class="lv ${d[1]}"><b>${d[0]}</b><small>${f.cpu?'':done?'점수 끝':'+'+((f.p||0)>(m.p||0)?BT.pt.up:BT.pt.win)}</small></span>`,`data-i="${i}" data-foe="1"`)}).join('');P().paint(F);F.scrollTop=0;const ai=SOC&&F.querySelector('.aim'),me=ai?ai.closest('.ln2'):F.querySelector('.me');if(me&&md==='near')F.scrollTop=Math.max(0,me.offsetTop-F.clientHeight*.55);
    F.querySelectorAll('[data-foe]').forEach(b=>{b.classList.add('btFoe');b.onclick=()=>{if(LOBBY.busy)return;P().play('el_bpop1',.6);b.classList.add('on');b.querySelector('.lv').innerHTML='<b>준비 중</b>';F.querySelectorAll('.btFoe').forEach(x=>x!==b&&(x.disabled=true));(SOC?playSoccer('tecmo',L[+b.dataset.i]):fight(L[+b.dataset.i])).catch(()=>renderLobby())}})};
  sec.querySelectorAll('.tabs2 button').forEach(b=>b.onclick=()=>{P().play('el_bpop1',.5);show(b.dataset.m)});show(SOC&&LOBBY.fm==='easy'?'near':LOBBY.fm||'near')}
/* 모든 친구를 순위대로: 배틀 점수 → 이긴 수 → 카드 자산. 한 판도 안 한 친구는 순위 번호 없이 뒤에 */
const tierOf=p=>{let t=0;BT.tiers.forEach((x,i)=>{if(p>=x[1])t=i});return t};
/* 다음 목표: 이기면 순위가 오르는 가장 가까운 윗 친구. 오늘 점수를 다 받은 친구는 뺌 */
function aimOf(r){const m=r.me;if(!m)return null;const L=r.L.filter(k=>k.rk&&!k.me),vs=m.d===P().today()?m.vs||{}:{},place=p=>L.filter(k=>k.p>p||k.p===p&&(k.w>(m.w||0)+1||k.w===(m.w||0)+1&&k.v>(m.v||0))).length+1,can=k=>(k.c||0)>=5&&(vs[k.uid]||0)<BT.pt.same,now=m.rk||L.length+1;
  const up=L.filter(k=>can(k)&&k.p>=m.p).sort((a,b)=>a.p-b.p||Math.abs((a.v||0)-(m.v||0))-Math.abs((b.v||0)-(m.v||0)));for(const f of up){const to=place(m.p+(f.p>m.p?BT.pt.up:BT.pt.win));if(to<now||!m.rk)return {f,to}}return null}
const aimText=r=>{const m=r.me,a=aimOf(r);if(a)return `${a.f.n} 이기면 ${a.to}위!`;if(m&&m.rk===1)return '지금 1위예요. 자리를 지켜요';return m&&m.rk?'이기면 축구 점수가 올라요':`한 번만 이기면 ${r.L.filter(k=>k.rk&&k.p>BT.pt.win).length+1}위!`};
async function ladder(N){const r=await rankInfo(N);let A=[];try{A=await window.NET.rank()}catch(e){}const u=window.NET.me&&window.NET.me.uid,M={};
  for(const x of A)M[x.uid]={uid:x.uid,n:x.n,v:x.v||0,c:x.c||0,top:x.top&&x.top.id};for(const x of r.L)M[x.uid]={v:0,c:0,...M[x.uid],...x,top:x.top||(M[x.uid]||{}).top,n:x.n||(M[x.uid]||{}).n};
  if(u&&!M[u])M[u]={uid:u,n:window.NET.me.n,v:0,c:(P().S().own||[]).length};const L=Object.values(M);for(const x of L){x.p=x.p||0;x.w=x.w||0;x.l=x.l||0;x.ti=tierOf(x.p);x.pl=x.w+x.l>0;x.g=x.g||0;x.me=x.uid===u;if(x.me){try{const h=team(P().S().own,heroPick()).hero;if(h&&!h.loan)x.top=h.id}catch(e){}}}
  L.sort((a,b)=>b.pl-a.pl||b.p-a.p||b.w-a.w||b.v-a.v);let q=0;for(const x of L)x.rk=x.pl?++q:0;return {L,me:L.find(x=>x.me)}}
window.JDBattle={_rt:RTX,TCOL,_raid:raidGo,_snd:(n,v,rt)=>{SND.init();SND.play(n,v,rt||1)},_loadStage:loadStage,_adv:ADV,_advFoe:advFoe,_advSpeed:advSpeed,_engines:loadEngines,_hsk:()=>useHeroSkill(G.me),_can:()=>useCannon(G.me,"me"),_deploy:deploy,_team:team,_sound:()=>SND.on(),_moves:()=>MOVES,_cast:castSkill,_sprite:sprite,_myTeam:myTeam,_foeTeam:foeTeam,renderLobby,BT,_unitStats:unitStats,_loadData:loadData,_start:start,_state:()=>G,_bestDeck:bestDeck,_heroFrom:heroFrom,_species:species,_R3:R3,_fight:fight,_ff:sec=>{for(let i=0;i<sec*30&&G&&!G.over;i++){if(G.cine)cineStep(BT.tick);else step(BT.tick)}return G&&{t:G.t,me:G.me.base,foe:G.foe.base,over:G.over}},_auto:v=>{if(G)G.auto=v},_frame:dt=>{if(!G)return;cancelAnimationFrame(raf);dt=tempo(dt);if(G.cine)cineStep(dt);else G.acc+=dt;while(G.acc>=BT.tick&&!G.cine){step(BT.tick);G.acc-=BT.tick}if(G&&!covered())SM.render(dt);hud()}};
/* 거대 보스전 시험판은 비공개 카드 작업실로 옮김(12/26). 여는 단추와 raid.js 는 여기 없음 */
})();
