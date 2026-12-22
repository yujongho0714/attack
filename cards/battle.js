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
  fieldLen:1000, baseHp:3200, matchSec:150, overtimeSec:40, overtimeMul:2,
  tick:1/30, maxUnits:14, maxMeleePerTarget:3, heavyCost:12, maxHeavy:2,
  energyStart:6, energyCaps:[15,18,21,25], energyIntervals:[1.5,1.2,1.0,0.8], energyUpgrade:[5,7,9],
  deckSize:8, hand:4,
  /* 희귀도: 비용·체력·공격·방어·재소환 대기·기술 수·기술 배율·범위·연출 크기·기술 쿨·첫 기술 준비 */
  R:{C:{c:2,h:1,a:1,d:1,re:2,sk:0},U:{c:3,h:1.15,a:1.13,d:1.04,re:3,sk:0},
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
  lane:{tank:0,melee:0,ranged:-1,support:-1,rush:1},laneZ:70,laneZ0:60,
  /* 기술 종류별 판정: 범위·최대 대상·피해 보정·쿨 보정 */
  KIND:{melee:{r:65,n:1,m:1.15,t:1},projectile:{r:240,n:1,m:1,t:1},pulse:{r:100,n:5,m:.65,t:1.15},beam:{r:280,n:5,m:.75,t:1.15},
        zone:{r:85,n:5,m:.7,t:1.25,reach:220},delayed:{r:105,n:6,m:.9,t:1.25,reach:230,wait:.8},leap:{r:60,n:3,m:.85,t:1.05,move:120},
        vanish:{r:50,n:1,m:1.2,t:1.05,move:135},roll:{r:40,n:4,m:.7,t:1.05,move:170}},
  skillBaseRatio:.35,       // 기술이 요새에 주는 피해 비율
  ult:{charge:100,basic:10,skill:25,hurt10:8,mul:1.55,area:1.2,fx:1.35,minLife:5},
  exKoEnergy:2,
  type:{4:1.6,2:1.35,1:1,.5:.75,.25:.6,0:.45},
  hero:{hp:2.4,atk:1.25,def:1.2,spd:95,respawn:12,baseMul:.35,skillCd:14,follow:75},
  cannon:{cd:38,start:.2,dmg:150,push:85,reach:300},
  winGold:10,goldWinLimit:5,firstWinPack:1,rankWin:3,rankLose:1,
  view:{width:680,fov:28,tilt:19,ease:.25,dead:.4,lookY:160},
  sprScale:1.7,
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
const loadScript=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.append(s)});

/* ---------- 자료 ---------- */
let META=null,RZ=null,DEX=null,FORMS=null,MOVES=null,LEARN=null,DEXKEY=null;
async function loadData(){if(META)return;
  const j=u=>fetch(PK+u).then(r=>r.json());
  const [m,z,d,f,mv,ln]=await Promise.all([j('poke_meta.json'),j('rzmap.json'),j('rzdex.json'),j('rzforms.json'),j('rzmoves.json'),j('rzlearn.json')]);
  META=m;RZ=z;DEX=d;FORMS=f.f||[];MOVES=mv;LEARN=(ln&&ln.l)||{};
  DEXKEY={};for(const[k,v]of Object.entries(DEX))if(!(v[0] in DEXKEY))DEXKEY[v[0]]=k}
async function loadEngines(){
  if(!window.THREE)await loadScript(PK+'lib/three.min.js');
  if(!window.PKFX){try{await loadScript(PK+'pkfx.js?v=2612161200')}catch(e){}}
  if(window.PKFX)window.PKFX.flyOnly=false}

/* 카드 → 실제 모습(메가·지역 모습 포함), 능력치, 타입, 기술 후보 */
function species(c){const dex=c.d,d4=String(dex).padStart(4,'0');const m=META[d4];const dk=DEXKEY[dex];const dx=dk?DEX[dk]:null;
  let base=m?{n:m.n,t:m.t,s:m.s,mv:(m.m||[]).map(x=>x.id)}:dx?{n:dx[1],t:dx[2],s:dx[3],mv:(dx[5]||[]).map(x=>String(x).toLowerCase())}:null;
  if(!base)return null;let key=RZ[d4]||null,form='';
  const nm=c.n.replace(/\s*ex$/,'');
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
  let role=roleOf(sp.s,sp.t);const R=BT.R[c.r]||BT.R.C;if(role==='support'&&!R.sk)role='ranged';
  const RO=BT.ROLE[role];const g=BT.gradeMul[o.g]||1;const lv=o.lv|0;const up=1+.04*lv;
  const ex=/\sex$/.test(c.n);
  const u={id:o.id,g:o.g,lv,n:c.n,r:c.r,dex:c.d,types:sp.t,key:sp.key,form:sp.form,ex,role,
    hp:Math.round((130+s[0]*1.6)*RO.h*R.h*g*up),atk:Math.round((24+Math.max(s[1],s[3])*.34)*RO.a*R.a*g*up),
    def:Math.round((20+(s[2]+s[4])*.32)*RO.d*R.d),spd:(32+s[5]*.2)*RO.v,range:RO.r,interval:RO.i,
    cost:R.c,skills:pickSkills(sp,role,R.sk),size:1+({SR:.05,SAR:.07,SSR:.1,IM:.14,UR:.18,AN:.22}[c.r]||0)+(ex?.1:0)};
  u.power=u.hp+u.atk*6+u.skills.length*200;
  if(ex&&!u.skills.length)u.skills=pickSkills(sp,role,1);
  if(ex&&u.skills.length){const b=[...u.skills].sort((a,b)=>b.p-a.p)[0];u.ult={...b,n:b.n}}
  return u}

function bestDeck(own){const seen={};for(const o of own){const u=unitStats(o);if(!u)continue;const k=u.dex+'|'+u.form;if(seen[k]&&seen[k].power>=u.power)continue;seen[k]=u}
  const all=Object.values(seen).sort((a,b)=>b.power-a.power);const deck=[];let heavy=0;
  const want={tank:2,melee:2,ranged:2,rush:1,support:1};
  for(const u of all){if(deck.length>=BT.deckSize)break;if(u.cost>=BT.heavyCost&&heavy>=BT.maxHeavy)continue;if(want[u.role]>0){want[u.role]--;deck.push(u);if(u.cost>=BT.heavyCost)heavy++}}
  for(const u of all){if(deck.length>=BT.deckSize)break;if(deck.includes(u))continue;if(u.cost>=BT.heavyCost&&heavy>=BT.maxHeavy)continue;deck.push(u);if(u.cost>=BT.heavyCost)heavy++}
  /* 싼 카드 최소 2장 */
  const cheap=deck.filter(u=>u.cost<=4).length;if(cheap<2){const add=all.filter(u=>u.cost<=4&&!deck.includes(u)).slice(0,2-cheap);for(const a of add){deck.pop();deck.unshift(a)}}
  return deck}
function fillDeck(deck){const pool=['a1-1','a1-4','a1-7','a1-25','a1-33','a1-56','a1-94','a1-129','a1-146','a1-196'];let i=0;
  while(deck.length<BT.deckSize&&i<pool.length*2){const u=unitStats({id:pool[i%pool.length],g:7});i++;if(u&&!deck.some(d=>d.dex===u.dex)){u.loan=1;deck.push(u)}}return deck}
/* 대장: 고른 대표 카드, 없으면 가장 센 카드 */
function heroFrom(deck,pick){let h=pick&&deck.find(u=>u.id===pick);if(!h)h=[...deck].sort((a,b)=>b.power-a.power)[0];
  const rest=deck.filter(u=>u!==h);const H={...h,hero:1,hp:Math.round(h.hp*BT.hero.hp),atk:Math.round(h.atk*BT.hero.atk),def:Math.round(h.def*BT.hero.def),spd:BT.hero.spd,size:h.size*1.12};
  if(!H.skills.length)H.skills=pickSkills(species(window.__byId(h.id)),h.role==='support'?'ranged':h.role,1);
  return {hero:H,rest}}

/* ---------- 스프라이트 시트 ---------- */
const SPR={};
function loadImg(src){return new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src})}
async function sprite(key){if(!key)return null;if(SPR[key])return SPR[key];
  const p=(async()=>{try{const m=await (await fetch(PK+'rz/'+key+'/'+key+'.pmd.json')).json();const A={};
    for(const st of ['walk','attack','shoot','hurt','faint','idle','charge']){const a=m.anims[st];if(!a)continue;const im=await loadImg(PK+'rz/'+key+'/'+a.f+'-Anim.png');if(im)A[st]={...a,im,rows:Math.max(1,Math.round(im.height/a.h)),cols:Math.max(1,Math.round(im.width/a.w))}}
    return A.walk||A.idle?A:null}catch(e){return null}})();
  SPR[key]=p;return p}

/* ---------- 전투 ---------- */
let G=null,raf=0;
function newSide(deck,hero,isAi){const d=[...deck].sort(()=>Math.random()-.5);
  return {deck:d,hand:d.slice(0,BT.hand),queue:d.slice(BT.hand),energy:BT.energyStart,elv:0,base:BT.baseHp,ai:isAi,think:1,cannon:BT.cannon.cd*(1-BT.cannon.start),heroU:hero,hero:null,heroDead:0,heroCd:6,move:0,reuse:{}}}
async function start(myDeck,myHero,foeDeck,foeHero,foe){await Promise.all([loadData(),loadEngines()]);
  const all=[...myDeck,...foeDeck,myHero,foeHero];
  await Promise.race([Promise.all(all.map(u=>u.key&&sprite(u.key))),new Promise(r=>setTimeout(r,8000))]);
  for(const u of all)u.spr=u.key?await SPR[u.key]:null;
  G={t:0,acc:0,me:newSide(myDeck,myHero,false),foe:newSide(foeDeck,foeHero,true),units:[],ev:[],fx:[],nums:[],foeName:foe.n,foeUid:foe.uid||'',last:performance.now(),over:false,paused:false,seq:0,cut:0,shake:0,zoom:0,stats:{}};
  buildUI();R3.init();spawnHero(G.me,'me');spawnHero(G.foe,'foe');
  P().play('el_drama3',.7);banner('배틀 시작!');G.cam=-200;cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
const sideOf=w=>w==='me'?G.me:G.foe;const other=w=>w==='me'?'foe':'me';
function mkUnit(u,who,x){const lane=BT.lane[u.role]??0;
  return {id:++G.seq,side:who,u,x,z:BT.laneZ0+lane*BT.laneZ+(Math.random()*16-8),lz:BT.laneZ0+lane*BT.laneZ,hp:u.hp,max:u.hp,cd:.5,skCd:(BT.R[u.r]||{}).first||0,skI:0,
    st:'walk',fi:0,ft:0,hurt:0,dead:0,dt:0,push:0,born:G.t,ult:0,ultUsed:0,buff:{},air:0,flash:0}}
function spawnHero(S,who){const x=who==='me'?60:BT.fieldLen-60;const v=mkUnit(S.heroU,who,x);v.hero=1;v.z=BT.laneZ0;v.lz=BT.laneZ0;S.hero=v;G.units.push(v);R3.add(v);entrance(v)}
function canDeploy(S,u){if(u.cost>S.energy)return 'energy';const mine=G.units.filter(v=>v.side===(S===G.me?'me':'foe')&&!v.dead&&!v.hero);
  if(mine.length>=BT.maxUnits)return 'full';if(u.cost>=BT.heavyCost&&mine.filter(v=>v.u.cost>=BT.heavyCost).length>=BT.maxHeavy)return 'heavy';
  if((S.reuse[u.id]||0)>G.t)return 'wait';return ''}
function deploy(S,u,who){if(canDeploy(S,u))return false;const x=who==='me'?70:BT.fieldLen-70;const v=mkUnit(u,who,x);G.units.push(v);R3.add(v);
  S.energy-=u.cost;S.reuse[u.id]=G.t+(BT.R[u.r]||BT.R.C).re;const i=S.hand.indexOf(u);S.queue.push(u);S.hand[i]=S.queue.shift();
  entrance(v);if(who==='me'){P().play('el_card',.7);P().play('el_whoosh1',.4)}return true}
function entrance(v){const r=v.u.r;const big=['SR','SAR','SSR','IM','UR','AN'].includes(r)||v.u.ex;
  R3.burst(v,big?1.4:.8);if(['IM','UR','AN'].includes(r)){G.shake=Math.max(G.shake,.25);P().play('el_grand1',.35)}
  if(big&&v.side==='me')say(v,v.u.n)}
/* 적 찾기: 앞쪽에서 가장 가까운 적(유닛·대장) */
function dist(a,b){const dx=a.x-b.x,dz=(a.z-b.z)*.6;return Math.sqrt(dx*dx+dz*dz)}
function enemyNear(v,range){let best=null,bd=1e9;for(const e of G.units){if(e.dead||e.side===v.side)continue;const d=dist(v,e);if(d<bd){bd=d;best=e}}return best&&bd<=range?[best,bd]:[best,bd]}
function engaged(t){let n=0;for(const v of G.units)if(!v.dead&&v.tgt===t&&v.u.range<100)n++;return n}
function dmgOf(a,t,mul,type){const e=eff(type,t.u.types);return Math.max(1,Math.round(a.u.atk*mul*e*100/(100+t.u.def*.65)*(a.buff.atkT>G.t?1.25:1)))}
function hurt(t,d,a,crit,type){if(t.dead)return;if(t.buff.shield>0){const s=Math.min(t.buff.shield,d);t.buff.shield-=s;d-=s}
  t.hp-=d;t.hurt=.18;t.flash=crit?.11:.07;const pre=t.hp+d;
  if(t.u.ult&&!t.ultUsed){t.ult+=BT.ult.hurt10*Math.floor(d/(t.max*.1))}
  G.nums.push({x:t.x,z:t.z,t:0,v:d,e:crit,col:type?TCOL[type]:null});
  if(t.hp<=0){t.dead=1;t.st='faint';t.fi=0;t.ft=0;P().play('el_spark1',.5);
    if(t.u.ex&&!t.hero){const S=sideOf(other(t.side));S.energy=Math.min(BT.energyCaps[S.elv],S.energy+BT.exKoEnergy);say(t,'ex 쓰러짐! 상대 에너지 +'+BT.exKoEnergy)}
    if(t.hero){const S=sideOf(t.side);S.heroDead=G.t+BT.hero.respawn;if(t.side==='me')banner('대장이 쓰러졌어요')}
    if(a){G.stats[a.side+a.u.id]=(G.stats[a.side+a.u.id]||0)+1}}}
function hitBase(a,mul){const S=sideOf(other(a.side));const d=Math.max(1,Math.round(a.u.atk*mul*(a.hero?BT.hero.baseMul:1)));S.base=Math.max(0,S.base-d);
  G.nums.push({x:a.side==='me'?BT.fieldLen-30:30,z:0,t:0,v:d,base:1});R3.baseHit(a.side==='me'?'foe':'me')}
/* 일반 공격 */
function basicAttack(v,t,isBase){v.st='attack';v.fi=0;v.ft=0;const type=v.u.types[0];
  const delay=v.u.range>100?Math.max(.15,(isBase?Math.abs(v.x-(v.side==='me'?BT.fieldLen:0)):dist(v,t))/700):.22;
  if(v.u.range>100)R3.shot(v,t,isBase,type,delay);
  G.ev.push({at:G.t+delay,fn:()=>{if(v.dead&&!v.hero)return;
    if(isBase){hitBase(v,1);return}if(t.dead)return;const d=dmgOf(v,t,1,type);hurt(t,d,v,false,type);t.push+=3*(v.side==='me'?1:-1);
    if(v.u.ult&&!v.ultUsed)v.ult+=BT.ult.basic;R3.spark(t,type,false);P().play('el_bpop1',.22)}})}
/* 기술 */
function castSkill(v,sk,ult){const K=BT.KIND[sk.k]||BT.KIND.projectile;const R=BT.R[v.u.r]||BT.R.R;const dir=v.side==='me'?1:-1;
  const pw=clamp(.75+sk.p/320,.85,1.25);let mul=(ult?R.sm*BT.ult.mul:R.sm)*pw*K.m;if(v.hero&&!R.sm)mul=1.6*pw*K.m;
  const area=(K.r)*(R.ar||1)*(ult?BT.ult.area:1);
  const [t]=enemyNear(v,9999);const baseX=v.side==='me'?BT.fieldLen-30:30;
  let cx=t?t.x:baseX,cz=t?t.z:BT.laneZ0;let delay=.3;
  v.st=(v.u.spr&&v.u.spr.shoot&&['projectile','beam','zone','delayed','pulse'].includes(sk.k))?'shoot':'attack';v.fi=0;v.ft=0;
  if(sk.k==='leap'||sk.k==='vanish'||sk.k==='roll'){const mv=K.move;const nx=t?clamp(t.x-dir*30,Math.min(v.x,v.x+dir*mv),Math.max(v.x,v.x+dir*mv)):v.x+dir*mv;v.x=nx;cx=v.x+dir*20;cz=v.z;if(sk.k==='leap')v.air=.45;delay=sk.k==='leap'?.45:.2}
  if(sk.k==='pulse'){cx=v.x;cz=v.z}
  if(sk.k==='delayed'){delay=K.wait;R3.warn(cx,cz,area)}
  if(sk.k==='projectile'&&t)delay=Math.max(.2,dist(v,t)/650);
  if(sk.k==='beam')delay=.35;
  const kind=sk.k;
  /* 연출 */
  R3.skillFx(v,sk,t,cx,cz,ult,delay);
  if(ult){G.cut=1.1;G.zoom=1;cutIn(v,sk)}else say(v,sk.n);
  G.ev.push({at:G.t+delay,fn:()=>{if(v.dead&&!ult)return;let hitN=0;const tg=[];
    for(const e of G.units){if(e.dead||e.side===v.side)continue;
      let inside=false;
      if(kind==='beam'){const along=(e.x-v.x)*dir;inside=along>=-10&&along<=area&&Math.abs(e.z-v.z)<34}
      else if(kind==='projectile'||kind==='melee'||kind==='vanish'){inside=e===t||(t&&dist(e,t)<12)}
      else inside=Math.hypot(e.x-cx,(e.z-cz)*.6)<=area;
      if(inside)tg.push(e)}
    tg.sort((a,b)=>dist(v,a)-dist(v,b));
    for(const e of tg.slice(0,K.n)){const d=dmgOf(v,e,mul,sk.t);hurt(e,d,v,true,sk.t);e.push+=(ult?16:7)*dir;hitN++}
    const bx=v.side==='me'?BT.fieldLen-40:40;const nearBase=kind==='beam'?Math.abs(bx-v.x)<=area:Math.abs(bx-cx)<=area+40;
    if(nearBase&&(!tg.length||kind!=='projectile'))hitBase(v,mul*BT.skillBaseRatio*(ult?1:1));
    if(hitN&&v.u.ult&&!v.ultUsed&&!ult)v.ult+=BT.ult.skill;
    G.shake=Math.max(G.shake,ult?.3:.12);R3.light(cx,cz,sk.t,ult?1.6:1);P().play(ult?'el_grand1':'el_slap1',ult?.6:.4)}})}
function cutIn(v,sk){if(G.cutAt&&G.t-G.cutAt<5)return;G.cutAt=G.t;const el=$('#btCut');if(!el)return;
  el.innerHTML=`<div class="cc ${v.side}">${P().ci(v.u.id)}</div><b>${esc(sk.n)}</b>`;P().paint(el);el.classList.remove('on');void el.offsetWidth;el.classList.add('on')}
function useCannon(S,who){if(S.cannon>0)return false;S.cannon=BT.cannon.cd;const bx=who==='me'?40:BT.fieldLen-40;const dir=who==='me'?1:-1;
  R3.cannon(who);G.shake=.35;P().play('el_grand1',.6);
  G.ev.push({at:G.t+.35,fn:()=>{for(const e of G.units){if(e.dead||e.side===who)continue;if((e.x-bx)*dir<=BT.cannon.reach){hurt(e,BT.cannon.dmg,null,true,'NORMAL');e.push+=BT.cannon.push*dir*(e.hero?.3:1)}}}});return true}
function useHeroSkill(S){const h=S.hero;if(!h||h.dead||S.heroCd>0||!h.u.skills.length)return false;S.heroCd=BT.hero.skillCd;castSkill(h,h.u.skills[0],false);return true}
function upgrade(S){if(S.elv>=BT.energyUpgrade.length)return false;const c=BT.energyUpgrade[S.elv];if(S.energy<c)return false;S.energy-=c;S.elv++;return true}

function stepUnit(v,dt){if(v.dead){v.dt+=dt;return}
  v.hurt=Math.max(0,v.hurt-dt);v.flash=Math.max(0,v.flash-dt);v.air=Math.max(0,v.air-dt);v.cd-=dt;v.skCd-=dt;
  if(v.push){const p=clamp(v.push,-30,30);v.x+=p*dt*8;v.push-=p*dt*8;if(Math.abs(v.push)<.5)v.push=0}
  v.z+=(v.lz-v.z)*Math.min(1,dt*3);
  const dir=v.side==='me'?1:-1;const L=BT.fieldLen;
  /* 대장 직접 조작 */
  if(v.hero&&v.side==='me'&&G.me.move){const nx=v.x+G.me.move*v.u.spd*dt;v.x=clamp(nx,40,L-60);v.st=v.st==='attack'||v.st==='shoot'?v.st:'walk';v.face=G.me.move;}
  const [t,td]=enemyNear(v,9999);const baseX=v.side==='me'?L-40:40;const dB=Math.abs(baseX-v.x);
  /* 기술 */
  if(v.u.ult&&!v.ultUsed&&v.ult>=BT.ult.charge&&G.t-v.born>BT.ult.minLife&&t&&td<300){v.ultUsed=1;castSkill(v,v.u.ult,true);v.cd=v.u.interval;return}
  if(!v.hero&&v.u.skills.length&&v.skCd<=0&&((t&&td<260)||dB<240)){const sk=v.u.skills[v.skI%v.u.skills.length];v.skI++;
    const K=BT.KIND[sk.k]||{t:1};const R=BT.R[v.u.r]||BT.R.R;v.skCd=clamp((R.cd||10)*K.t,6,16);castSkill(v,sk,false);v.cd=v.u.interval;return}
  if(t&&td<=v.u.range+8){if(v.cd<=0){if(v.u.range<100&&engaged(t)>=BT.maxMeleePerTarget&&v.tgt!==t){v.st='idle';return}v.tgt=t;v.cd=v.u.interval*(v.buff.slowT>G.t?1.25:1);basicAttack(v,t,false)}else if(v.st==='walk')v.st='idle';return}
  if(dB<=v.u.range+10){if(v.cd<=0){v.cd=v.u.interval;basicAttack(v,null,true)}else if(v.st==='walk')v.st='idle';return}
  if(v.hero&&v.side==='me'&&G.me.move)return;
  /* 대장 자동: 아군 앞줄 뒤를 따라감 */
  if(v.hero){const mates=G.units.filter(u=>!u.dead&&u.side===v.side&&!u.hero);const lead=mates.length?(v.side==='me'?Math.max(...mates.map(u=>u.x)):Math.min(...mates.map(u=>u.x))):(v.side==='me'?120:L-120);
    const want=lead-dir*BT.hero.follow;if(Math.abs(want-v.x)>12){v.x+=Math.sign(want-v.x)*v.u.spd*dt;v.st='walk';v.face=Math.sign(want-v.x)}else v.st='idle';return}
  v.x+=dir*v.u.spd*dt*(v.buff.slowT>G.t?.65:1);v.st='walk'}

function aiThink(dt,w){w=w||'foe';const F=sideOf(w),o=other(w);F.think-=dt;if(F.think>0)return;F.think=BT.ai.think*(.7+Math.random()*.6);const L=BT.fieldLen;
  const threat=G.units.filter(v=>!v.dead&&v.side===o&&(w==='foe'?v.x>L*.55:v.x<L*.45));const cap=BT.energyCaps[F.elv];
  if(threat.length>=3&&F.cannon<=0){useCannon(F,w);return}
  if(F.hero&&!F.hero.dead&&F.heroCd<=0&&G.units.some(v=>!v.dead&&v.side===o&&dist(v,F.hero)<160)){useHeroSkill(F);return}
  if(!threat.length&&F.elv<BT.energyUpgrade.length&&F.energy>=BT.energyUpgrade[F.elv]+2&&G.t<70&&Math.random()<.5){upgrade(F);return}
  const can=F.hand.filter(u=>!canDeploy(F,u));if(!can.length)return;
  if(threat.length){const p=can.sort((a,b)=>(b.role==='tank')-(a.role==='tank')||b.power-a.power)[0];deploy(F,p,w);return}
  const big=F.hand.filter(u=>u.cost>=10);if(big.length&&F.energy<big[0].cost&&big[0].cost<=cap&&Math.random()<.6)return;
  if(F.energy>=cap-1||Math.random()<.35){const p=can[Math.floor(Math.random()*can.length)];deploy(F,p,w)}}

function step(dt){if(G.over||G.paused)return;G.t+=dt;const ot=G.t>BT.matchSec-BT.overtimeSec;
  for(const [S,w] of [[G.me,'me'],[G.foe,'foe']]){const cap=BT.energyCaps[S.elv];S.energy=Math.min(cap,S.energy+dt*(ot?BT.overtimeMul:1)/BT.energyIntervals[S.elv]);
    S.cannon=Math.max(0,S.cannon-dt);S.heroCd=Math.max(0,S.heroCd-dt);
    if(S.hero&&S.hero.dead&&S.heroDead&&G.t>=S.heroDead){S.heroDead=0;R3.remove(S.hero);G.units=G.units.filter(u=>u!==S.hero);spawnHero(S,w)}}
  aiThink(dt,'foe');if(G.auto)aiThink(dt,'me');
  for(const v of G.units)stepUnit(v,dt);
  const due=G.ev.filter(e=>e.at<=G.t);G.ev=G.ev.filter(e=>e.at>G.t);for(const e of due)try{e.fn()}catch(x){}
  for(const v of G.units)if(v.dead&&v.dt>1.4&&!v.hero)R3.remove(v);
  G.units=G.units.filter(v=>v.hero||!(v.dead&&v.dt>1.4));
  G.nums=G.nums.filter(n=>(n.t+=dt)<1);
  if(G.me.base<=0||G.foe.base<=0||G.t>=BT.matchSec)finish()}

/* ---------- 2.5D 화면 (three.js) ---------- */
const R3={
  init(){const T=window.THREE;const host=$('#btFld');this.host=host;
    const r=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'});this.r=r;
    this.q=(navigator.hardwareConcurrency||4)<=4?0:1;r.setPixelRatio(Math.min(this.q?1.5:1,window.devicePixelRatio||1));
    host.prepend(r.domElement);r.domElement.className='gl';
    const sc=new T.Scene();this.sc=sc;sc.background=new T.Color(0x9fc6e8);sc.fog=new T.Fog(0xc9dbe8,2600,6200);
    const cam=new T.PerspectiveCamera(BT.view.fov,1,10,6000);this.cam=cam;
    sc.add(new T.AmbientLight(0xffffff,.78));const dl=new T.DirectionalLight(0xfff1d6,.55);dl.position.set(-400,800,500);sc.add(dl);
    this.lights=[];for(let i=0;i<2;i++){const pl=new T.PointLight(0xffffff,0,260,2);pl.position.set(0,40,0);sc.add(pl);this.lights.push({pl,t:0})}
    const ld=new T.TextureLoader();this.ld=ld;
    /* 바닥 */
    const gt=ld.load('ui/bt_ground.webp');gt.wrapS=gt.wrapT=T.RepeatWrapping;gt.repeat.set(12,8.6);gt.anisotropy=4;
    const ground=new T.Mesh(new T.PlaneGeometry(3600,2600),new T.MeshLambertMaterial({map:gt}));ground.rotation.x=-Math.PI/2;ground.position.set(500,0,700);sc.add(ground);
    /* 먼 배경 · 중간 숲 */
    const far=ld.load('ui/bt_far.webp',t=>{const a=t.image.width/t.image.height;this.far.scale.set(3400,3400/a,1)});
    this.far=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:far,fog:false,depthWrite:false}));this.far.position.set(500,560,-1500);this.far.scale.set(3400,1100,1);sc.add(this.far);
    const mid=ld.load('ui/bt_mid.webp',t=>{const a=t.image.width/t.image.height;this.mid.scale.set(2200,2200/a,1);this.mid.position.y=2200/a*.5-20});
    this.mid=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:mid,transparent:true,alphaTest:.4}));this.mid.position.set(500,180,-330);this.mid.scale.set(2200,400,1);sc.add(this.mid);
    /* 요새 */
    this.base={};for(const [w,img,x] of [['me','ui/bt_fort_me.webp',-40],['foe','ui/bt_fort_foe.webp',BT.fieldLen+40]]){const tx=ld.load(img,t=>{const a=t.image.width/t.image.height;m.scale.set(300*a,300,1);m.position.y=150-8});
      const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({map:tx,transparent:true,alphaTest:.35}));m.position.set(x,150,-40);m.scale.set(300,300,1);sc.add(m);this.base[w]={m,hit:0,x}}
    /* 그림자 텍스처(둥근 접지 그림자) */
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const rg=g.createRadialGradient(32,32,2,32,32,31);rg.addColorStop(0,'rgba(0,0,0,.55)');rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rg;g.fillRect(0,0,64,64);
    this.shTex=new T.CanvasTexture(c);this.tex=new Map();this.objs=new Map();this.fx=[];
    /* 2D 겹침: 체력·숫자 */
    this.ov=$('#btOv');this.oc=this.ov.getContext('2d');
    if(window.PKFX){try{PKFX.host(host)}catch(e){}}
    this.resize();this.fpsT=0;this.fpsN=0;this.low=0},
  resize(){if(!this.r)return;const w=this.host.clientWidth,h=this.host.clientHeight;this.W=w;this.H=h;this.r.setSize(w,h);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
    const d=window.devicePixelRatio||1;this.ov.width=w*d;this.ov.height=h*d;this.oc.setTransform(d,0,0,d,0,0);
    /* 화면 가로에 BT.view.width가 들어오게 카메라 거리 */
    const vh=BT.view.width/this.cam.aspect;this.dist=vh/2/Math.tan(BT.view.fov*Math.PI/360)},
  texFor(im){let t=this.tex.get(im);if(!t){const T=window.THREE;t=new T.Texture(im);t.magFilter=T.NearestFilter;t.minFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;this.tex.set(im,t)}return t},
  add(v){const T=window.THREE;const grp=new T.Group();
    const geo=new T.PlaneGeometry(1,1);const mat=new T.MeshBasicMaterial({transparent:true,alphaTest:.5,color:0xffffff});
    const mesh=new T.Mesh(geo,mat);grp.add(mesh);
    const sh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:this.shTex,transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.6;this.sc.add(sh);
    if(!v.u.spr){/* 그림이 없는 포켓몬: 카드 그림을 세워요 */const ct=this.ld.load('c/'+((window.__byId(v.u.id)||{}).i)+'.webp');mat.map=ct;mesh.scale.set(60,84,1);mesh.position.y=46}
    this.sc.add(grp);this.objs.set(v,{grp,mesh,geo,mat,sh,cur:null})},
  remove(v){const o=this.objs.get(v);if(!o)return;this.sc.remove(o.grp);this.sc.remove(o.sh);o.geo.dispose();o.mat.dispose();o.sh.geometry.dispose();o.sh.material.dispose();this.objs.delete(v)},
  frame(v,dtr){const o=this.objs.get(v);if(!o)return;const A=v.u.spr;
    let st=v.st;if(v.dead)st='faint';else if(v.hurt>0&&A&&A.hurt&&st!=='attack'&&st!=='shoot')st='hurt';
    o.grp.position.set(v.x,0,v.z);o.sh.position.set(v.x,.6,v.z);
    if(!A){o.sh.scale.set(54,18,1);o.mat.opacity=v.dead?Math.max(0,1-v.dt):1;return}
    const a=A[st]||(st==='shoot'&&A.attack)||(st==='idle'&&A.walk)||A.walk||A.idle;
    if(o.cur!==a){o.cur=a;o.mat.map=this.texFor(a.im);o.mat.needsUpdate=true;v.fi=0;v.ft=0}
    v.ft+=dtr*60;const d=(a.d&&a.d[v.fi%a.n])||6;if(v.ft>=d){v.ft=0;v.fi++;if(v.fi>=a.n){if(st==='attack'||st==='shoot'){v.st='idle';v.fi=0}else if(st==='faint')v.fi=a.n-1;else v.fi=0}}
    const fi=Math.min(a.n-1,v.fi%a.n);let face=v.side==='me'?1:-1;if(v.hero&&v.face&&v.st==='walk')face=v.face>0?1:-1;
    const row=Math.min(a.rows-1,face>0?2:6);
    const uv=o.geo.attributes.uv;const u0=fi/a.cols,u1=(fi+1)/a.cols,v1=1-row/a.rows,v0=1-(row+1)/a.rows;
    uv.setXY(0,u0,v1);uv.setXY(1,u1,v1);uv.setXY(2,u0,v0);uv.setXY(3,u1,v0);uv.needsUpdate=true;
    const s=BT.sprScale*v.u.size;const w=(a.w||32)*s,h=(a.h||32)*s;const ay=(a.a&&a.a[1]&&a.h)?a.a[1]/a.h:.74;
    const lift=v.air>0?Math.sin((1-v.air/.45)*Math.PI)*60:0;
    o.mesh.scale.set(w,h,1);o.mesh.position.y=h*(ay-.5)+lift;
    o.sh.scale.set(w*.5*(1-lift/150),w*.16*(1-lift/150),1);
    const f=v.flash>0?2.6:1;o.mat.color.setRGB(f,f,f);o.mat.opacity=v.dead?Math.max(0,1-v.dt/1.2):1;o.mat.transparent=true;
    v.topY=h*.62+lift},
  /* 화면 좌표 */
  scr(x,y,z){const T=window.THREE;const p=new T.Vector3(x,y,z).project(this.cam);return {x:(p.x+1)/2*this.W,y:(1-p.y)/2*this.H}},
  burst(v,k){this.fx.push({kind:'dust',x:v.x,z:v.z,t:0,k})},
  spark(t,type,big){this.fx.push({kind:'spark',x:t.x,z:t.z,y:30,t:0,type,big})},
  shot(v,t,isBase,type,delay){const tx=isBase?(v.side==='me'?BT.fieldLen-40:40):t.x,tz=isBase?0:t.z;this.fx.push({kind:'shot',x0:v.x,z0:v.z,x1:tx,z1:tz,t:0,d:delay,type})},
  warn(x,z,r){this.fx.push({kind:'warn',x,z,r,t:0,d:BT.KIND.delayed.wait})},
  light(x,z,type,k){if(!this.q&&!k)return;const L=this.lights.sort((a,b)=>a.t-b.t)[0];L.t=.45*k;L.k=k;L.pl.color.set(TCOL[type]||'#fff');L.pl.position.set(x,60,z+40)},
  baseHit(w){this.base[w].hit=.18},
  cannon(w){const b=this.base[w];this.fx.push({kind:'cannon',x:b.x,w,t:0})},
  skillFx(v,sk,t,cx,cz,ult,delay){if(!window.PKFX)return;const busy=PKFX.busy||0;if(busy>=(this.low?1:this.q?4:2)&&!ult)return;
    const a=this.scr(v.x,(v.topY||60)*.55,v.z);const b=t?this.scr(t.x,(t.topY||60)*.5,t.z):this.scr(cx,30,cz);
    try{PKFX.run(sk.id,a.x,a.y,b.x,b.y,{type:sk.t,name:sk.n,power:ult?140:sk.p,size:(ult?92:56)*((BT.R[v.u.r]||{}).fs||1)*(this.W/390),mine:v.side==='me'})}catch(e){}},
  render(dtr){if(!this.r)return;const T=window.THREE;
    for(const v of G.units)this.frame(v,dtr);
    /* 요새 흔들림 */
    for(const w of ['me','foe']){const b=this.base[w];b.hit=Math.max(0,b.hit-dtr);b.m.position.x=b.x+(b.hit>0?(Math.random()-.5)*8:0);const S=sideOf(w);const k=S.base/BT.baseHp;b.m.material.color.setRGB(1,.75+.25*k,.75+.25*k);
      if(G.collapse&&G.collapse.w===w){const c=G.collapse;c.t+=dtr;const q=Math.min(1,c.t/1.4);b.m.position.y=(b.h0??(b.h0=b.m.position.y))-q*q*b.m.scale.y*.55;b.m.rotation.z=(w==='foe'?-1:1)*q*.08;b.m.position.x+=(Math.random()-.5)*10*(1-q);b.m.material.color.setRGB(1-.4*q,.75-.35*q,.75-.35*q);if(Math.random()<.5)this.fx.push({kind:'dust',x:b.x+(Math.random()-.5)*200,z:-20+Math.random()*60,t:0,k:2.2})}}
    for(const L of this.lights){L.t=Math.max(0,L.t-dtr);L.pl.intensity=L.t>0?(L.t/.45)*2.2*(L.k||1):0}
    /* 카메라: 교전 위치와 대장 위치 */
    const mine=G.units.filter(u=>!u.dead&&u.side==='me'),foes=G.units.filter(u=>!u.dead&&u.side==='foe');
    let front=mine.length?Math.max(...mine.map(u=>u.x)):100;let ef=foes.length?Math.min(...foes.map(u=>u.x)):BT.fieldLen-100;
    let focus=(front+Math.min(ef,front+260))/2;const h=G.me.hero;if(h&&!h.dead)focus=focus*.7+h.x*.3;if(G.camLock!=null)focus=G.camLock;
    const half=BT.view.width/2;focus=clamp(focus,half-90,BT.fieldLen-half+90);
    if(G.t<1.2)focus=clamp(-200+(focus+200)*(G.t/1.2),half-90,BT.fieldLen);
    if(G.cam==null)G.cam=focus;if(Math.abs(focus-G.cam)>BT.view.width*BT.view.dead/2||G.t<1.3)G.cam+=(focus-G.cam)*Math.min(1,dtr/BT.view.ease);
    G.zoom=Math.max(0,G.zoom-dtr/.75);const zk=G.zoom>0?1/(1+.12*Math.sin(Math.min(1,G.zoom)*Math.PI)):1;
    G.shake=Math.max(0,G.shake-dtr);const sx=G.shake>0?(Math.random()-.5)*G.shake*10:0,sy=G.shake>0?(Math.random()-.5)*G.shake*8:0;
    const tilt=BT.view.tilt*Math.PI/180;const d=this.dist*zk;const ty=BT.view.lookY;
    this.cam.position.set(G.cam+sx,ty+Math.sin(tilt)*d+sy,Math.cos(tilt)*d);this.cam.lookAt(G.cam+sx,ty,0);
    this.far.position.x=G.cam*.55+500*.45;this.mid.position.x=G.cam*.2+500*.8;
    this.r.render(this.sc,this.cam);
    this.draw2d(dtr);
    /* 성능 자동 조절 */
    this.fpsT+=dtr;this.fpsN++;if(this.fpsT>3){const fps=this.fpsN/this.fpsT;this.fpsT=0;this.fpsN=0;if(fps<27&&!this.low){this.low=1;this.r.setPixelRatio(1);this.resize()}}},
  draw2d(dtr){const c=this.oc;c.clearRect(0,0,this.W,this.H);const sc=this.W/390;
    /* 효과 */
    this.fx=this.fx.filter(f=>{f.t+=dtr;
      if(f.kind==='shot'){const k=Math.min(1,f.t/f.d);const p=this.scr(f.x0+(f.x1-f.x0)*k,40,f.z0+(f.z1-f.z0)*k);c.fillStyle=TCOL[f.type]||'#fff';c.beginPath();c.arc(p.x,p.y,3.5*sc,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(p.x,p.y,1.6*sc,0,7);c.fill();return k<1}
      if(f.kind==='warn'){const p=this.scr(f.x,1,f.z);const k=f.t/f.d;c.strokeStyle=`rgba(255,80,40,${.8-.5*k})`;c.lineWidth=2;c.beginPath();c.ellipse(p.x,p.y,f.r*.62*sc*(.6+.4*k),f.r*.18*sc*(.6+.4*k),0,0,7);c.stroke();return f.t<f.d}
      if(f.kind==='dust'){const p=this.scr(f.x,2,f.z);const k=f.t/.5;c.fillStyle=`rgba(214,186,140,${.5*(1-k)})`;for(let i=0;i<6;i++){const a=i/6*Math.PI*2;c.beginPath();c.arc(p.x+Math.cos(a)*k*24*sc*f.k,p.y+Math.sin(a)*k*6*sc,(3+4*k)*sc*f.k,0,7);c.fill()}return f.t<.5}
      if(f.kind==='spark'){const im=fxImg(f.type);if(im.complete&&im.naturalWidth){const n=Math.max(1,Math.round(im.naturalWidth/im.naturalHeight));const fi=Math.min(n-1,Math.floor(f.t/.3*n));const p=this.scr(f.x,f.y,f.z);const s=(f.big?54:36)*sc;c.globalCompositeOperation='screen';c.drawImage(im,fi*im.naturalHeight,0,im.naturalHeight,im.naturalHeight,p.x-s/2,p.y-s/2,s,s);c.globalCompositeOperation='source-over'}return f.t<.3}
      if(f.kind==='cannon'){const dir=f.w==='me'?1:-1;const p=this.scr(f.x+dir*(60+f.t*700),40,0);c.fillStyle=`rgba(255,240,200,${1-f.t*2})`;c.beginPath();c.ellipse(p.x,p.y,40*sc,16*sc,0,0,7);c.fill();return f.t<.5}
      return false});
    /* 체력 막대 */
    for(const v of G.units){if(v.dead)continue;const p=this.scr(v.x,(v.topY||60)+10,v.z);const bw=(v.hero?36:26)*sc,bh=(v.hero?4.5:3.2)*sc;
      c.fillStyle='#14182ecc';c.fillRect(p.x-bw/2-1,p.y-1,bw+2,bh+2);c.fillStyle=v.side==='me'?'#4fa8ff':'#ff5a4a';c.fillRect(p.x-bw/2,p.y,bw*Math.max(0,v.hp/v.max),bh);
      if(v.u.ult&&!v.ultUsed){c.fillStyle='#ffd54a';c.fillRect(p.x-bw/2,p.y+bh+1,bw*Math.min(1,v.ult/BT.ult.charge),1.6*sc)}
      if(v.hero){c.font=`${Math.round(10*sc)}px "Black Han Sans"`;c.textAlign='center';c.fillStyle='#ffe9a8';c.strokeStyle='#3a2600';c.lineWidth=3;c.strokeText('대장',p.x,p.y-3*sc);c.fillText('대장',p.x,p.y-3*sc)}}
    /* 숫자·말 */
    for(const n of G.nums){const p=this.scr(n.x,(n.base?150:80)+n.t*40,n.z);c.globalAlpha=Math.min(1,(1-n.t)*2.2);c.textAlign='center';
      if(n.txt){c.font=`${Math.round(11*sc)}px "Black Han Sans"`;c.lineWidth=3;c.strokeStyle='#3a2600';c.strokeText(n.txt,p.x,p.y-12*sc);c.fillStyle='#ffe9a8';c.fillText(n.txt,p.x,p.y-12*sc)}
      else{const big=n.e;c.font=`${Math.round((big?17:13)*sc)}px "Black Han Sans"`;c.lineWidth=3;c.strokeStyle=big?'#5a1000':'#14183a';c.strokeText(n.v,p.x,p.y);c.fillStyle=big?'#ffd54a':'#fff';c.fillText(n.v,p.x,p.y)}
      c.globalAlpha=1}},
  dispose(){try{this.r&&this.r.dispose();this.r.domElement.remove()}catch(e){}this.r=null;for(const t of (this.tex||new Map()).values())t.dispose();this.tex=new Map();this.objs=new Map()}
};
const FXI={};function fxImg(t){const k=(t||'NORMAL').toLowerCase();if(!FXI[k]){FXI[k]=new Image();FXI[k].src=PK+'ui/fx2/dt_'+k+'1.webp'}return FXI[k]}
function say(v,txt){G.nums.push({x:v.x,z:v.z,t:0,txt})}

function loop(now){if(!G)return;let dt=Math.min(.1,(now-G.last)/1000);G.last=now;if(document.hidden)dt=0;
  if(G.cut>0){G.cut-=dt;dt*=.25}
  G.acc+=dt;while(G.acc>=BT.tick){step(BT.tick);G.acc-=BT.tick}
  if(G)R3.render(dt);hud();raf=requestAnimationFrame(loop)}

/* ---------- 화면 ---------- */
function css(){if($('#btCss'))return;const s=document.createElement('style');s.id='btCss';s.textContent=`
#bt{position:fixed;inset:0;z-index:75;background:#0b0f24;display:grid;grid-template-rows:auto 1fr auto auto auto;user-select:none;-webkit-user-select:none;touch-action:manipulation}
#bt .btTop{display:grid;grid-template-columns:1fr auto 1fr;gap:6px;align-items:center;padding:6px 8px;background:linear-gradient(180deg,#161d4d,#0b0f24);border-bottom:2px solid #c9a24a}
#bt .bs{display:grid;gap:3px;min-width:0}#bt .bs.r{text-align:right}
#bt .bs b{font:clamp(12px,3.4vw,15px) "Black Han Sans";color:#ffd54a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bt .bh{height:12px;border-radius:3px;background:#14182e;border:2px solid #d9b25a;overflow:hidden}#bt .bh i{display:block;height:100%;background:linear-gradient(180deg,#9fd6ff,#2f7be0);transition:width .2s}
#bt .bs.r .bh i{background:linear-gradient(180deg,#ff9b8a,#e0342a);margin-left:auto}
#bt .clk{min-width:84px;height:40px;display:grid;place-items:center;background:url(ui/plate.webp) center/100% 100%;font:19px "Black Han Sans";color:#5a3d0c;text-shadow:0 1px 0 #fff1b8;padding:0 10px}
#bt .clk.ot{color:#a01010}
#bt .fld{position:relative;overflow:hidden;background:#9fc6e8}
#bt .fld canvas{position:absolute;inset:0;width:100%;height:100%}
#bt .fld canvas.ov{pointer-events:none;z-index:3}
#bt .ban{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%) scale(.6);opacity:0;font:clamp(32px,9vw,60px) "Black Han Sans";color:#fff6cf;-webkit-text-stroke:3px #7a4a00;text-shadow:0 6px 0 #7a4a00;white-space:nowrap;pointer-events:none;transition:.3s;z-index:6}
#bt .ban.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
#bt .cut{position:absolute;inset:0;pointer-events:none;z-index:7;opacity:0}
#bt .cut.on{animation:btCut 1.1s ease-out}
#bt .cut .cc{position:absolute;top:8%;width:34%;aspect-ratio:300/418;box-shadow:0 0 0 3px #f1cf73,0 10px 20px #000c;border-radius:6px;overflow:hidden}
#bt .cut .cc.me{left:6%}#bt .cut .cc.foe{right:6%}
#bt .cut .cc .ci{width:100%;height:100%}
#bt .cut b{position:absolute;left:0;right:0;top:52%;text-align:center;font:clamp(24px,7vw,40px) "Black Han Sans";color:#fff6cf;-webkit-text-stroke:2px #5a3000;text-shadow:0 4px 0 #5a3000}
@keyframes btCut{0%{opacity:0;transform:translateX(-6%)}15%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0}}
#bt .mini{position:relative;height:16px;background:#0f1433;border-top:1px solid #2a3170;border-bottom:1px solid #2a3170}
#bt .mini i{position:absolute;top:4px;width:5px;height:8px;border-radius:1px}
#bt .mini .vw{position:absolute;top:1px;bottom:1px;border:1px solid #f1cf73;border-radius:2px}
#bt .ctl{display:grid;grid-template-columns:56px 56px 1fr 1fr;gap:6px;padding:6px 8px;background:#141007;border-top:2px solid #6b5220}
#bt .ctl button{height:52px;border:0;border-radius:6px;background:url(ui/button.webp) center/100% 100%,linear-gradient(180deg,#5a4318,#2a1e08);color:#ffe9a8;font:15px "Black Han Sans";text-shadow:0 2px 0 #000;box-shadow:inset 0 0 0 2px #c9a24a,0 3px 0 #000;position:relative;overflow:hidden}
#bt .ctl button.on{box-shadow:inset 0 0 0 3px #ffe08a,0 0 0 2px #ffe08a}
#bt .ctl button:disabled{filter:grayscale(.8) brightness(.6)}
#bt .ctl button .cd{position:absolute;left:0;bottom:0;height:4px;background:#ffd54a}
#bt .ctl button small{display:block;font:11px "Gothic A1";font-weight:800;color:#f1e2b8}
#bt .tray{position:relative;padding:6px 8px calc(8px + env(safe-area-inset-bottom));border-top:3px solid #d9b25a;background:linear-gradient(180deg,#1a1208,#0d0904)}
#bt .en{display:flex;align-items:center;gap:8px;justify-content:center;margin-bottom:6px}
#bt .en .gem{width:36px;height:36px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0 8%,#ff6ad5 24%,#9a1a8c 80%);border:2px solid #fff3c4;display:grid;place-items:center;font:17px "Black Han Sans";color:#fff;text-shadow:0 2px 0 #4a0040}
#bt .en .bar{flex:1;max-width:240px;height:16px;border-radius:4px;background:#14182e;border:2px solid #d9b25a;position:relative;overflow:hidden}
#bt .en .bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(180deg,#ffb3ec,#d12fb6)}
#bt .en .bar span{position:absolute;inset:0;display:grid;place-items:center;font:11px "Black Han Sans";color:#fff;text-shadow:0 1px 0 #000}
#bt .en .up{height:36px;padding:0 10px;border:0;border-radius:6px;background:linear-gradient(180deg,#f1d68a,#c49a3c);color:#4a300a;font:13px "Black Han Sans";box-shadow:0 3px 0 #6b4a10}
#bt .en .up:disabled{filter:grayscale(.7) brightness(.7)}
#bt .hand{display:flex;justify-content:center;gap:8px;align-items:flex-end}
#bt .hc{position:relative;width:min(21vw,92px);aspect-ratio:300/418;border-radius:6px;box-shadow:0 0 0 2px #d9b25a,0 6px 8px #000b;cursor:pointer;transition:transform .12s,filter .12s;background:#000}
#bt .hc .ci{position:absolute;inset:0;width:100%;height:100%;border-radius:6px}
#bt .hc.no{filter:grayscale(.8) brightness(.55)}
#bt .hc:active{transform:scale(.94)}
#bt .hc .cost{position:absolute;left:-8px;top:-8px;width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0 8%,#ff6ad5 22%,#9a1a8c 80%);border:2px solid #fff3c4;display:grid;place-items:center;font:16px "Black Han Sans";color:#fff;text-shadow:0 2px 0 #4a0040;z-index:2}
#bt .hc .tp{position:absolute;left:4px;right:4px;bottom:4px;padding:1px 0;border-radius:3px;text-align:center;font:11px "Black Han Sans";color:#fff;text-shadow:0 1px 0 #000;background:#000a;z-index:2}
#bt .hc .lk{position:absolute;inset:0;display:grid;place-items:center;font:20px "Black Han Sans";color:#fff;text-shadow:0 2px 0 #000;z-index:3}
#bt .x{position:absolute;right:8px;top:8px;padding:5px 10px;border-radius:6px;border:2px solid #b8891c;background:#0f1433cc;color:#ffe9a8;font:12px "Black Han Sans";z-index:8}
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
#battle .btLob{display:grid;gap:12px}
#battle .btHero{position:relative;height:150px;border-radius:8px;overflow:hidden;background:url(ui/bt_bg.webp) center 55%/cover;box-shadow:0 0 0 3px #d9b25a,0 8px 14px #000a}
#battle .btHero b{position:absolute;left:14px;bottom:12px;font:28px "Black Han Sans";color:#fff6cf;-webkit-text-stroke:2px #7a4a00;text-shadow:0 3px 0 #7a4a00}
#battle .btHero small{position:absolute;right:12px;bottom:14px;padding:4px 10px;border-radius:6px;background:#0f1433e6;border:1px solid #b8891c;color:#ffe9a8;font:13px "Black Han Sans"}
#battle .btPanel{border:16px solid transparent;border-image:url(ui/f_panel.webp) 96 fill / 16px stretch;display:grid;gap:8px}
#battle .btPanel>h3{margin:-6px 0 0;font:18px "Black Han Sans";color:#ffd54a}
#battle .btDeck{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
#battle .btDeck .dc{position:relative;aspect-ratio:300/418;border-radius:5px;box-shadow:0 0 0 2px #d9b25a;background:#000;cursor:pointer}
#battle .btDeck .dc.hero{box-shadow:0 0 0 3px #ffe08a,0 0 14px #ffcf4a}
#battle .btDeck .dc .ci{position:absolute;inset:0;width:100%;height:100%;border-radius:5px}
#battle .btDeck .dc .cost{position:absolute;left:-6px;top:-6px;width:24px;height:24px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0 8%,#ff6ad5 22%,#9a1a8c 80%);border:2px solid #fff3c4;display:grid;place-items:center;font:13px "Black Han Sans";color:#fff;z-index:2}
#battle .btDeck .dc .ln{position:absolute;left:0;right:0;bottom:-2px;text-align:center;font:10px "Black Han Sans";color:#fff;background:#000b;border-radius:0 0 5px 5px;z-index:2}
#battle .btDeck .dc .hb{position:absolute;right:-6px;top:-8px;padding:2px 6px;border-radius:4px;background:#ffd54a;color:#4a300a;font:11px "Black Han Sans";z-index:3}
#battle .btFoes{display:grid;gap:8px}
#battle .btFoe{display:grid;grid-template-columns:44px 1fr auto;gap:10px;align-items:center;padding:8px 10px;border-radius:8px;border:2px solid #b8891c;background:#151b45;color:#e8ecff;cursor:pointer;text-align:left}
#battle .btFoe .ci{width:44px;aspect-ratio:300/418;border-radius:4px}
#battle .btFoe b{font:17px "Black Han Sans";color:#ffe9a8}#battle .btFoe small{display:block;font:700 12px "Gothic A1";color:#aab3e0}
#battle .btFoe .go{padding:8px 12px;border-radius:6px;background:linear-gradient(180deg,#f1d68a,#c49a3c);color:#4a300a;font:15px "Black Han Sans"}
#battle .btRw{display:flex;gap:8px;flex-wrap:wrap}#battle .btRw span{padding:6px 10px;border-radius:6px;background:#151b45;border:1px solid #b8891c;color:#ffe9a8;font:14px "Black Han Sans"}
`;document.head.append(s)}
let ui={};
function buildUI(){css();let el=$('#bt');if(el)el.remove();el=document.createElement('div');el.id='bt';
  el.innerHTML=`<div class="btTop"><div class="bs"><b>${esc(P().me?P().me():'나')}</b><div class="bh"><i id="btMB" style="width:100%"></i></div></div><div class="clk" id="btClk">2:30</div><div class="bs r"><b>${esc(G.foeName)}</b><div class="bh"><i id="btFB" style="width:100%"></i></div></div></div>
  <div class="fld" id="btFld"><canvas class="ov" id="btOv"></canvas><div class="ban" id="btBan"></div><div class="cut" id="btCut"></div><button class="x" id="btX">그만하기</button></div>
  <div class="mini" id="btMini"><span class="vw" id="btVw"></span></div>
  <div class="ctl"><button id="btL" aria-label="대장 뒤로">◀</button><button id="btR" aria-label="대장 앞으로">▶</button><button id="btSk">대장 기술<small id="btSkN"></small><span class="cd" id="btSkC"></span></button><button id="btCn">요새포<small>앞쪽 적 밀어내기</small><span class="cd" id="btCnC"></span></button></div>
  <div class="tray"><div class="en"><div class="gem" id="btEg">6</div><div class="bar"><i id="btEb"></i><span id="btEt"></span></div><button class="up" id="btUp">강화</button></div><div class="hand" id="btHand"></div></div><div class="res" id="btRes"></div>`;
  document.body.append(el);
  ui={mb:$('#btMB'),fb:$('#btFB'),clk:$('#btClk'),hand:$('#btHand'),eg:$('#btEg'),eb:$('#btEb'),et:$('#btEt'),up:$('#btUp'),mini:$('#btMini'),vw:$('#btVw'),sk:$('#btSk'),skc:$('#btSkC'),cn:$('#btCn'),cnc:$('#btCnC'),lastHand:''};
  $('#btSkN').textContent=(G.me.heroU.skills[0]||{}).n||'';
  const mv=d=>{G.me.move=G.me.move===d?0:d;$('#btL').classList.toggle('on',G.me.move<0);$('#btR').classList.toggle('on',G.me.move>0)};
  $('#btL').onpointerdown=e=>{e.preventDefault();mv(-1)};$('#btR').onpointerdown=e=>{e.preventDefault();mv(1)};
  ui.sk.onpointerdown=e=>{e.preventDefault();if(useHeroSkill(G.me))P().play('el_whoosh1',.5)};
  ui.cn.onpointerdown=e=>{e.preventDefault();useCannon(G.me,'me')};
  ui.up.onpointerdown=e=>{e.preventDefault();if(upgrade(G.me)){P().play('el_ding1',.6);banner('에너지 강화!')}};
  $('#btX').onclick=()=>{if(G&&!G.over){if(!$('#btX').dataset.ok){$('#btX').dataset.ok=1;$('#btX').textContent='한 번 더 누르면 나가요';setTimeout(()=>{const b=$('#btX');if(b){b.dataset.ok='';b.textContent='그만하기'}},2500);return}G.me.base=0;return}close()};
  window.addEventListener('resize',onResize)}
function onResize(){R3.resize()}
function banner(t){const b=$('#btBan');if(!b)return;b.textContent=t;b.classList.add('on');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('on'),1100)}
function hud(){if(!G||!ui.mb)return;ui.mb.style.width=(G.me.base/BT.baseHp*100)+'%';ui.fb.style.width=(G.foe.base/BT.baseHp*100)+'%';
  const left=Math.max(0,BT.matchSec-G.t);ui.clk.textContent=`${Math.floor(left/60)}:${String(Math.floor(left%60)).padStart(2,'0')}`;ui.clk.classList.toggle('ot',left<=BT.overtimeSec);
  if(left<=BT.overtimeSec&&!G.otSaid){G.otSaid=1;banner('에너지 2배!')}
  const S=G.me,cap=BT.energyCaps[S.elv],e=S.energy;ui.eg.textContent=Math.floor(e);ui.eb.style.width=(e/cap*100)+'%';ui.et.textContent=`${Math.floor(e)} / ${cap}`;
  const uc=BT.energyUpgrade[S.elv];ui.up.textContent=uc?`강화 ${uc}`:'최대';ui.up.disabled=!uc||e<uc;
  ui.skc.style.width=((1-S.heroCd/BT.hero.skillCd)*100)+'%';ui.sk.disabled=!S.hero||S.hero.dead||S.heroCd>0;
  ui.cnc.style.width=((1-S.cannon/BT.cannon.cd)*100)+'%';ui.cn.disabled=S.cannon>0;
  /* 전선 미니맵 */
  if(!ui.mt||G.t-ui.mt>.2){ui.mt=G.t;ui.mini.querySelectorAll('i').forEach(i=>i.remove());const W=ui.mini.clientWidth;
    for(const v of G.units){if(v.dead)continue;const i=document.createElement('i');i.style.left=(v.x/BT.fieldLen*(W-5))+'px';i.style.background=v.side==='me'?(v.hero?'#ffe08a':'#4fa8ff'):(v.hero?'#ffb08a':'#ff5a4a');ui.mini.append(i)}
    ui.vw.style.left=((G.cam-BT.view.width/2)/BT.fieldLen*W)+'px';ui.vw.style.width=(BT.view.width/BT.fieldLen*W)+'px'}
  const key=S.hand.map(u=>u.id+(canDeploy(S,u)?0:1)+((S.reuse[u.id]||0)>G.t?Math.ceil(S.reuse[u.id]-G.t):'')).join();if(key!==ui.lastHand){ui.lastHand=key;
    ui.hand.innerHTML=S.hand.map((u,i)=>{const w=(S.reuse[u.id]||0)>G.t;return `<div class="hc${canDeploy(S,u)?' no':''}" data-i="${i}">${P().ci(u.id)}<span class="cost">${u.cost}</span><span class="tp">${BT.ROLE[u.role].ko}</span>${w?`<span class="lk">${Math.ceil(S.reuse[u.id]-G.t)}</span>`:''}</div>`}).join('');P().paint(ui.hand);
    ui.hand.querySelectorAll('.hc').forEach(h=>h.onpointerdown=ev=>{ev.preventDefault();if(!G||G.over)return;const u=S.hand[+h.dataset.i];const why=canDeploy(S,u);
      if(why){h.animate([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}],{duration:180});if(why==='full')banner('더 못 내보내요');if(why==='heavy')banner('큰 카드는 2마리까지');return}
      deploy(S,u,'me');ui.lastHand=''})}}

async function finish(){if(G.over)return;G.over=true;const me=G.me.base/BT.baseHp,fo=G.foe.base/BT.baseHp;const res=me>fo?'win':me<fo?'lose':'draw';
  /* 마지막 일격: 무너지는 요새를 비추고 1.8초 뒤 결과 */
  if(res!=='draw'){const w=res==='win'?'foe':'me';G.collapse={w,t:0};G.camLock=w==='foe'?BT.fieldLen-BT.view.width/2+60:BT.view.width/2-60;G.shake=.6;P().play('el_grand1',.9)}
  banner(res==='win'?'승리!':res==='lose'?'패배':'무승부');
  await new Promise(r=>setTimeout(r,res==='draw'?900:1900));if(!G)return;
  P().play(res==='win'?'el_grand1':res==='lose'?'el_drama3':'el_ding1',.8);
  const rw=[];let firstPack=false;const S=P().S();const today=P().today();
  if(res==='win'){if(S.btGoldDay!==today){S.btGoldDay=today;S.btGoldN=0}
    if((S.btGoldN||0)<BT.goldWinLimit){S.btGoldN=(S.btGoldN||0)+1;P().addGold(BT.winGold);rw.push(`카드 골드 +${BT.winGold}`)}else rw.push('오늘 골드 보상은 다 받았어요');
    if(S.btWin!==today){S.btWin=today;firstPack=true;rw.push('오늘 첫 승 보너스 팩')}}
  try{const r=await window.NET.battleResult(res);if(r)rw.push(`배틀 점수 ${r.p}점`)}catch(e){}
  P().save&&P().save(true);
  /* 가장 활약한 카드 */
  let mvp=null,mv=0;for(const[k,n]of Object.entries(G.stats))if(k.startsWith('me')&&n>mv){mv=n;mvp=k.slice(2)}
  $('#btRes').innerHTML=`<div class="box"><h2>${res==='win'?'승리!':res==='lose'?'패배':'무승부'}</h2>${mvp?`<div class="mvp">${P().ci(mvp)}</div><p>가장 많이 쓰러뜨린 카드 · ${mv}마리</p>`:''}<p>${res==='win'?esc(G.foeName)+'을(를) 이겼어요':res==='lose'?tip():'요새 체력이 똑같아요'}</p>${rw.length?`<div class="rw">${rw.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}<div class="act"><button class="gbtn" id="btAgain">한 판 더</button><button class="cbtn" id="btOut">나가기</button></div></div>`;
  P().paint($('#btRes'));$('#btRes').classList.add('on');
  $('#btOut').onclick=()=>{close();if(firstPack)setTimeout(()=>window.startRip(null,BT.firstWinPack),300)};
  $('#btAgain').onclick=()=>{const f=LOBBY.lastFoe;close();if(firstPack){setTimeout(()=>window.startRip(null,BT.firstWinPack),300);return}if(f)fight(f)}}
function tip(){const S=G.me;if(S.elv===0)return '에너지 강화를 먼저 해 보세요';if(!G.units.some(v=>v.side==='me'&&v.u.role==='tank'))return '앞에서 막아 줄 방어 카드를 넣어 보세요';return '작은 친구들이 몰려오면 요새포를 써 보세요'}
function close(){cancelAnimationFrame(raf);R3.dispose();G=null;const el=$('#bt');if(el)el.remove();window.removeEventListener('resize',onResize);try{renderLobby()}catch(e){}}

/* ---------- 로비 (배틀 탭) ---------- */
const LOBBY={foes:[],lastFoe:null};
const heroPick=()=>{try{return localStorage.getItem('jd_bt_hero')||''}catch(e){return ''}};
async function myTeam(){await loadData();const deck=fillDeck(bestDeck(P().S().own));const {hero,rest}=heroFrom(deck,heroPick());return {deck:fillDeck(rest),hero}}
async function foeTeam(f){await loadData();let own=null;
  if(f.cpu){own=f.own}else{try{const p=await window.NET.profile(f.uid);own=p&&p.own}catch(e){}}
  if(!own||!own.length)own=(window.__demoOwn?window.__demoOwn(f):[]);const deck=fillDeck(bestDeck(own||[]));const {hero,rest}=heroFrom(deck,'');return {deck:fillDeck(rest),hero}}
async function fight(f){LOBBY.lastFoe=f;const [a,b]=await Promise.all([myTeam(),foeTeam(f)]);start(a.deck,a.hero,b.deck,b.hero,f)}
async function renderLobby(){const sec=$('#battle');if(!sec||sec.hidden)return;css();
  sec.innerHTML=`<div class="btLob"><div class="btHero"><b>카드 배틀 · 원정대</b><small>대장과 카드로 상대 요새를 부숴요</small></div>
   <div class="btPanel"><h3>내 덱 · 카드를 누르면 대장으로 정해요</h3><div class="btDeck" id="btDeck"><p class="note">덱을 짜는 중</p></div></div>
   <div class="btPanel"><h3>상대 고르기</h3><div class="btFoes" id="btFoes"><p class="note">상대를 찾는 중</p></div></div>
   <div class="btPanel"><h3>보상</h3><div class="btRw"><span>이기면 카드 골드 +${BT.winGold} (하루 ${BT.goldWinLimit}번)</span><span>오늘 첫 승 보너스 팩 1개</span><span>배틀 랭킹 점수</span></div><p class="note" id="btRec"></p></div></div>`;
  await loadData();const deck=fillDeck(bestDeck(P().S().own));const {hero}=heroFrom(deck,heroPick());const D=$('#btDeck');if(!D)return;
  const nine=[hero,...deck.filter(u=>u.id!==hero.id)].slice(0,BT.deckSize+1);
  D.innerHTML=nine.map(u=>`<div class="dc${u.id===hero.id?' hero':''}" data-id="${esc(u.id)}">${P().ci(u.id)}<span class="cost">${u.cost}</span>${u.id===hero.id?'<span class="hb">대장</span>':''}<span class="ln">${u.loan?'연습용':esc(BT.ROLE[u.role].ko+' · '+u.n)}</span></div>`).join('');P().paint(D);
  D.querySelectorAll('.dc').forEach(d=>d.onclick=()=>{try{localStorage.setItem('jd_bt_hero',d.dataset.id)}catch(e){}P().play('el_bpop1',.6);renderLobby()});
  let all=[];try{all=await window.NET.rank()}catch(e){}
  const meUid=window.NET.me&&window.NET.me.uid;const others=all.filter(x=>x.uid!==meUid).sort(()=>Math.random()-.5).slice(0,4);
  const cpu={cpu:1,n:'연습 상대',uid:'cpu',own:[{id:'a1-25',g:8},{id:'a1-4',g:8},{id:'a1-7',g:8},{id:'a1-1',g:8},{id:'a1-33',g:7},{id:'a1-56',g:8},{id:'a1-94',g:7},{id:'a1-146',g:8},{id:'a1-129',g:8}]};
  LOBBY.foes=[cpu,...others];const F=$('#btFoes');if(!F)return;
  F.innerHTML=LOBBY.foes.map((f,i)=>`<button class="btFoe" data-i="${i}">${f.top&&window.__byId(f.top.id)?P().ci(f.top.id):P().ci('a1-25')}<span><b>${esc(f.n)}</b><small>${f.cpu?'처음 해 보는 아이용 · 쉬움':`카드 ${f.c||0}장 · ${(f.v||0).toLocaleString()}G`}</small></span><span class="go">싸우기</span></button>`).join('');P().paint(F);
  F.querySelectorAll('.btFoe').forEach(b=>b.onclick=()=>{P().play('el_bpop1',.6);b.querySelector('.go').textContent='준비 중';fight(LOBBY.foes[+b.dataset.i])});
  try{const r=await window.NET.battleMine();if(r&&$('#btRec'))$('#btRec').textContent=`내 기록 ${r.w||0}승 ${r.l||0}패 · 배틀 점수 ${r.p||0}점`}catch(e){}}
window.JDBattle={renderLobby,BT,_unitStats:unitStats,_loadData:loadData,_start:start,_state:()=>G,_bestDeck:bestDeck,_heroFrom:heroFrom,_species:species,_R3:R3,_fight:fight,_ff:sec=>{for(let i=0;i<sec*30&&G&&!G.over;i++)step(BT.tick);return G&&{t:G.t,me:G.me.base,foe:G.foe.base,over:G.over}},_auto:v=>{if(G)G.auto=v}};
})();
