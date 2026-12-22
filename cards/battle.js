/* 정도 카드 배틀 (2026-12-22)
   옆에서 보는 카드 소환 전투: 손에 든 카드를 내면 그 포켓몬이 걸어가서 싸우고, 상대 요새를 먼저 부수면 이김.
   포켓몬 모습 = 포켓몬 어드벤처 스프라이트 시트(poke/rz), 능력치·타입·기술 = poke/poke_meta.json
   밸런스 숫자는 전부 아래 BT 한곳에서 고침 */
(function(){
'use strict';
const BT={
  fieldLen:1000,            // 전장 길이(가상 단위)
  baseHp:2600,              // 요새 체력
  matchSec:150,             // 한 판 시간(초)
  energyMax:10,energyStart:5,energyEvery:1.35, // 에너지: 처음 5, 1.35초마다 1
  overtimeSec:40,           // 마지막 40초는 에너지 2배
  aiEnergyMul:.85,          // 컴퓨터 에너지 속도(아이들용으로 약하게)
  aiThinkSec:.6,
  deckSize:8,hand:4,
  cost:{C:2,U:3,R:3,RR:4,AR:4,S:4,SR:5,SAR:5,SSR:6,IM:6,UR:7,AN:6},
  rarityMul:{C:1,U:1.05,R:1.1,RR:1.25,AR:1.2,S:1.2,SR:1.35,SAR:1.4,SSR:1.45,IM:1.55,UR:1.7,AN:1.4},
  gradeMul:{10:1.35,9:1.2,8:1,7:.9},
  hp:s=>40+s[0]*2.2, atk:s=>10+Math.max(s[1],s[3])*.45, def:s=>(s[2]+s[4])/2, spd:s=>26+s[5]*.17,
  melee:48, ranged:175, atkCd:1.15,
  winGold:10, firstWinPack:1, rankWin:3, rankLose:1
};
const TYPES=['NORMAL','FIRE','WATER','ELECTRIC','GRASS','ICE','FIGHTING','POISON','GROUND','FLYING','PSYCHIC','BUG','ROCK','GHOST','DRAGON','DARK','STEEL','FAIRY'];
/* 상성표: 공격 타입 → {방어 타입: 배수} (2배·0.5배·0배만) */
const CH={NORMAL:{ROCK:.5,GHOST:0,STEEL:.5},FIRE:{FIRE:.5,WATER:.5,GRASS:2,ICE:2,BUG:2,ROCK:.5,DRAGON:.5,STEEL:2},WATER:{FIRE:2,WATER:.5,GRASS:.5,GROUND:2,ROCK:2,DRAGON:.5},
ELECTRIC:{WATER:2,ELECTRIC:.5,GRASS:.5,GROUND:0,FLYING:2,DRAGON:.5},GRASS:{FIRE:.5,WATER:2,GRASS:.5,POISON:.5,GROUND:2,FLYING:.5,BUG:.5,ROCK:2,DRAGON:.5,STEEL:.5},
ICE:{FIRE:.5,WATER:.5,GRASS:2,ICE:.5,GROUND:2,FLYING:2,DRAGON:2,STEEL:.5},FIGHTING:{NORMAL:2,ICE:2,POISON:.5,FLYING:.5,PSYCHIC:.5,BUG:.5,ROCK:2,GHOST:0,DARK:2,STEEL:2,FAIRY:.5},
POISON:{GRASS:2,POISON:.5,GROUND:.5,ROCK:.5,GHOST:.5,STEEL:0,FAIRY:2},GROUND:{FIRE:2,ELECTRIC:2,GRASS:.5,POISON:2,FLYING:0,BUG:.5,ROCK:2,STEEL:2},
FLYING:{ELECTRIC:.5,GRASS:2,FIGHTING:2,BUG:2,ROCK:.5,STEEL:.5},PSYCHIC:{FIGHTING:2,POISON:2,PSYCHIC:.5,DARK:0,STEEL:.5},BUG:{FIRE:.5,GRASS:2,FIGHTING:.5,POISON:.5,FLYING:.5,PSYCHIC:2,GHOST:.5,DARK:2,STEEL:.5,FAIRY:.5},
ROCK:{FIRE:2,ICE:2,FIGHTING:.5,GROUND:.5,FLYING:2,BUG:2,STEEL:.5},GHOST:{NORMAL:0,PSYCHIC:2,GHOST:2,DARK:.5},DRAGON:{DRAGON:2,STEEL:.5,FAIRY:0},
DARK:{FIGHTING:.5,PSYCHIC:2,GHOST:2,DARK:.5,FAIRY:.5},STEEL:{FIRE:.5,WATER:.5,ELECTRIC:.5,ICE:2,ROCK:2,STEEL:.5,FAIRY:2},FAIRY:{FIRE:.5,FIGHTING:2,POISON:.5,DRAGON:2,DARK:2,STEEL:.5}};
const TKO={NORMAL:'노말',FIRE:'불꽃',WATER:'물',ELECTRIC:'전기',GRASS:'풀',ICE:'얼음',FIGHTING:'격투',POISON:'독',GROUND:'땅',FLYING:'비행',PSYCHIC:'에스퍼',BUG:'벌레',ROCK:'바위',GHOST:'고스트',DRAGON:'드래곤',DARK:'악',STEEL:'강철',FAIRY:'페어리'};
const TCOL={NORMAL:'#a8a878',FIRE:'#f08030',WATER:'#6890f0',ELECTRIC:'#f8d030',GRASS:'#78c850',ICE:'#98d8d8',FIGHTING:'#c03028',POISON:'#a040a0',GROUND:'#e0c068',FLYING:'#a890f0',PSYCHIC:'#f85888',BUG:'#a8b820',ROCK:'#b8a038',GHOST:'#705898',DRAGON:'#7038f8',DARK:'#705848',STEEL:'#b8b8d0',FAIRY:'#ee99ac'};
const eff=(at,defT)=>(defT||[]).reduce((m,t)=>m*((CH[at]||{})[t]??1),1);

const PK='../poke/';
const P=()=>window.__P;const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let META=null,RZ=null;
async function loadData(){if(META)return;const [m,z]=await Promise.all([fetch(PK+'poke_meta.json').then(r=>r.json()),fetch(PK+'rzmap.json').then(r=>r.json())]);META=m;RZ=z}

/* ---------- 스프라이트 시트 ---------- */
const SPR={};
function loadImg(src){return new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src})}
async function sprite(key){if(!key)return null;if(SPR[key])return SPR[key];
  const p=(async()=>{try{const m=await (await fetch(PK+'rz/'+key+'/'+key+'.pmd.json')).json();const A={};
    for(const st of ['walk','attack','shoot','hurt','faint','idle']){const a=m.anims[st];if(!a)continue;const im=await loadImg(PK+'rz/'+key+'/'+a.f+'-Anim.png');if(im)A[st]={...a,im,rows:Math.max(1,Math.round(im.height/a.h))}}
    return A.walk||A.idle?A:null}catch(e){return null}})();
  SPR[key]=p;return p}
const FXI={};function fxImg(t){const k=(t||'NORMAL').toLowerCase();if(!FXI[k]){FXI[k]=new Image();FXI[k].src=PK+'ui/fx2/dt_'+k+'1.webp'}return FXI[k]}

/* ---------- 카드 → 유닛 ---------- */
function unitStats(o){const c=window.__byId?window.__byId(o.id):null;if(!c||c.k!=='p'||!c.d)return null;
  const m=META[String(c.d).padStart(4,'0')];if(!m)return null;const s=m.s;
  const mul=(BT.gradeMul[o.g]||1)*(BT.rarityMul[c.r]||1);const special=s[3]>s[1];
  const mv=(m.m||[]).find(x=>m.t.includes(x.type))||(m.m||[])[0]||{name:'몸통박치기',type:m.t[0]};
  return {id:o.id,g:o.g,n:c.n,r:c.r,dex:c.d,types:m.t,key:RZ[String(c.d).padStart(4,'0')]||null,
    hp:Math.round(BT.hp(s)*mul),atk:Math.round(BT.atk(s)*mul),def:BT.def(s),spd:BT.spd(s),range:special?BT.ranged:BT.melee,special,
    cost:BT.cost[c.r]||3,move:mv,power:Math.round((BT.hp(s)+BT.atk(s)*4)*mul)}}
function bestDeck(own){const seen={};const L=[];for(const o of own){const u=unitStats(o);if(!u)continue;const k=o.id;if(seen[k]&&seen[k].power>=u.power)continue;seen[k]=u}
  return Object.values(seen).sort((a,b)=>b.power-a.power).slice(0,BT.deckSize)}
function fillDeck(deck){/* 카드가 적은 아이는 연습용 카드로 채움 */const pool=['a1-1','a1-4','a1-7','a1-25','a1-33','a1-56','a1-94','a1-129','a1-146','a1-196'];let i=0;
  while(deck.length<BT.deckSize&&i<pool.length*2){const u=unitStats({id:pool[i%pool.length],g:7});i++;if(u&&!deck.some(d=>d.id===u.id)){u.loan=1;deck.push(u)}}return deck}

/* ---------- 전투 ---------- */
let G=null,raf=0;
function newSide(deck,isAi){const d=[...deck].sort(()=>Math.random()-.5);return {deck:d,hand:d.slice(0,BT.hand),next:BT.hand%d.length,energy:BT.energyStart,base:BT.baseHp,ai:isAi,think:0}}
async function start(myDeck,foeDeck,foe){await loadData();
  const keys=[...myDeck,...foeDeck].map(u=>u.key).filter(Boolean);await Promise.race([Promise.all(keys.map(sprite)),new Promise(r=>setTimeout(r,6000))]);
  for(const u of [...myDeck,...foeDeck])u.spr=await SPR[u.key];
  G={t:0,end:0,me:newSide(myDeck,false),foe:newSide(foeDeck,true),units:[],fx:[],nums:[],foeName:foe.n,foeUid:foe.uid||'',last:performance.now(),over:false,paused:false};
  buildUI();resize();P().play('el_drama3',.7);banner('배틀 시작!');cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
function deploy(side,u,who){const L=BT.fieldLen;const unit={side:who,u,x:who==='me'?70:L-70,hp:u.hp,max:u.hp,cd:.4,st:'walk',ft:0,fi:0,hurt:0,dead:0,lane:(Math.random()*16-8)};
  G.units.push(unit);side.energy-=u.cost;const i=side.hand.indexOf(u);side.hand[i]=side.deck[side.next];side.next=(side.next+1)%side.deck.length;
  if(who==='me'){P().play('el_card',.7);P().play('el_whoosh1',.4)}}
function front(who){/* 가장 앞에 나간 적 */let best=null;for(const v of G.units){if(v.dead||v.side===who)continue;if(!best||(who==='me'?v.x<best.x:v.x>best.x))best=v}return best}
function hit(a,tgt,isBase){const u=a.u;const t=u.move.type;let dmg=u.atk;let e=1;
  if(isBase){dmg*=1.1}else{e=eff(t,tgt.u.types);dmg=dmg*e*(100/(100+tgt.u.def*.6))*(1+Math.random()*.15)}
  dmg=Math.max(1,Math.round(dmg));
  const tx=isBase?(a.side==='me'?BT.fieldLen-40:40):tgt.x;
  G.fx.push({x:tx,t:0,type:t,big:e>1});
  G.nums.push({x:tx,y:0,t:0,v:dmg,e});
  if(isBase){const s=a.side==='me'?G.foe:G.me;s.base=Math.max(0,s.base-dmg);P().play('el_slap1',.35)}
  else{tgt.hp-=dmg;tgt.hurt=.25;if(tgt.hp<=0&&!tgt.dead){tgt.dead=1;tgt.st='faint';tgt.ft=0;tgt.fi=0;P().play('el_spark1',.5)}else P().play(e>1?'el_slap1':'el_bpop1',e>1?.55:.3)}
  if(e>1&&Math.random()<.6)say(a,u.move.name+'!')}
function say(a,txt){G.nums.push({x:a.x,y:0,t:0,txt})}
function step(dt){if(G.over||G.paused)return;G.t+=dt;const L=BT.fieldLen;const ot=G.t>BT.matchSec-BT.overtimeSec;
  for(const s of [G.me,G.foe]){const rate=(ot?2:1)*(s.ai?BT.aiEnergyMul:1)/BT.energyEvery;s.energy=Math.min(BT.energyMax,s.energy+dt*rate)}
  /* 컴퓨터 */const F=G.foe;F.think-=dt;if(F.think<=0){F.think=BT.aiThinkSec*(0.6+Math.random()*.8);
    const can=F.hand.filter(u=>u.cost<=F.energy);const danger=G.units.some(v=>!v.dead&&v.side==='me'&&v.x>L*.6);
    if(can.length&&(danger||F.energy>=BT.energyMax-1||Math.random()<.25)){const pick=can.sort((a,b)=>b.power-a.power)[Math.random()<.5?0:can.length-1];deploy(F,pick,'foe')}}
  for(const v of G.units){if(v.dead){v.ft+=dt;continue}v.hurt=Math.max(0,v.hurt-dt);v.cd-=dt;
    const dir=v.side==='me'?1:-1;const en=front(v.side);const baseX=v.side==='me'?L-40:40;
    const dEn=en?Math.abs(en.x-v.x):1e9,dBase=Math.abs(baseX-v.x);
    if(dEn<=v.u.range){if(v.cd<=0){v.cd=BT.atkCd;v.st='attack';v.ft=0;v.fi=0;setTimeout(()=>{if(G&&!v.dead&&!en.dead)hit(v,en,false)},180)}}
    else if(dBase<=v.u.range){if(v.cd<=0){v.cd=BT.atkCd;v.st='attack';v.ft=0;v.fi=0;setTimeout(()=>{if(G&&!v.dead)hit(v,null,true)},180)}}
    else{v.x+=dir*v.u.spd*dt;if(v.st!=='attack')v.st='walk'}}
  G.units=G.units.filter(v=>!(v.dead&&v.ft>1.2));
  G.fx=G.fx.filter(f=>(f.t+=dt)<.45);G.nums=G.nums.filter(n=>(n.t+=dt)<1);
  if(G.me.base<=0||G.foe.base<=0||G.t>=BT.matchSec)finish()}

/* ---------- 그리기 ---------- */
let cv,cx,W=0,H=0,DPR=1;
function resize(){if(!cv)return;const r=cv.getBoundingClientRect();DPR=Math.min(2,window.devicePixelRatio||1);W=r.width;H=r.height;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);cx.setTransform(DPR,0,0,DPR,0,0);cx.imageSmoothingEnabled=false}
function drawSprite(v,X,Y,sc){const A=v.u.spr;const row=v.side==='me'?2:6;
  let st=v.st;if(v.dead)st='faint';else if(v.hurt>0&&A&&A.hurt)st='hurt';
  const a=A&&(A[st]||(st==='attack'&&A.shoot)||A.walk||A.idle);
  if(!a){/* 스프라이트가 없으면 카드 그림 동그라미 */const r=26*sc;cx.save();cx.beginPath();cx.arc(X,Y-r,r,0,7);cx.fillStyle=v.side==='me'?'#2f7be0':'#e0342a';cx.fill();cx.lineWidth=3;cx.strokeStyle='#f1cf73';cx.stroke();cx.fillStyle='#fff';cx.font=`${Math.round(12*sc)}px "Black Han Sans"`;cx.textAlign='center';cx.fillText(v.u.n.slice(0,4),X,Y-r+4);cx.restore();return 52*sc}
  v.ftick=(v.ftick||0)+1;const durs=a.d||[];const n=a.n||1;
  if(v.ftick>=(durs[v.fi%n]||6)){v.ftick=0;v.fi++;if(v.fi>=n){if(st==='attack'||st==='shoot'){v.st='walk';v.fi=0}else if(st==='faint'){v.fi=n-1}else v.fi=0}}
  const fi=Math.min(n-1,v.fi%n);const r=Math.min(a.rows-1,row);
  const w=a.w*sc,h=a.h*sc;cx.globalAlpha=v.dead?Math.max(0,1-v.ft):1;
  if(v.hurt>0){cx.filter='brightness(2.2)'}
  cx.drawImage(a.im,fi*a.w,r*a.h,a.w,a.h,X-w/2,Y-h*.74,w,h);cx.filter='none';cx.globalAlpha=1;return h*.6}
function loop(now){if(!G)return;const dt=Math.min(.05,(now-G.last)/1000);G.last=now;step(dt);draw();hud();raf=requestAnimationFrame(loop)}
function draw(){cx.clearRect(0,0,W,H);const L=BT.fieldLen;const sx=x=>18+(W-36)*x/L;const gy=H*.86;const sc=Math.max(1.4,Math.min(3,H/170));
  /* 그림자 → 유닛 (뒤에 있는 것부터) */
  const us=[...G.units].sort((a,b)=>a.lane-b.lane);
  for(const v of us){const X=sx(v.x),Y=gy+v.lane*sc*.6;cx.fillStyle='rgba(0,0,0,.35)';cx.beginPath();cx.ellipse(X,Y,15*sc,4.5*sc,0,0,7);cx.fill()}
  for(const v of us){const X=sx(v.x),Y=gy+v.lane*sc*.6;const top=drawSprite(v,X,Y,sc);
    if(!v.dead){const bw=26*sc,bh=Math.max(3,2.2*sc);const by=Y-top-10*sc;cx.fillStyle='#14182e';cx.fillRect(X-bw/2-1,by-1,bw+2,bh+2);cx.fillStyle=v.side==='me'?'#4fa8ff':'#ff5a4a';cx.fillRect(X-bw/2,by,bw*Math.max(0,v.hp/v.max),bh)}}
  for(const f of G.fx){const im=fxImg(f.type);if(!im.complete||!im.naturalWidth)continue;const n=Math.max(1,Math.round(im.naturalWidth/im.naturalHeight));const fi=Math.min(n-1,Math.floor(f.t/.45*n));const s=(f.big?62:46)*sc;
    cx.globalCompositeOperation='screen';cx.drawImage(im,fi*im.naturalHeight,0,im.naturalHeight,im.naturalHeight,sx(f.x)-s/2,gy-s*.85,s,s);cx.globalCompositeOperation='source-over'}
  for(const n of G.nums){const X=sx(n.x),Y=gy-48*sc-n.t*30*sc;cx.globalAlpha=Math.min(1,(1-n.t)*2);cx.textAlign='center';
    if(n.txt){cx.font=`${Math.round(11*sc)}px "Black Han Sans"`;cx.lineWidth=3;cx.strokeStyle='#4a2a00';cx.strokeText(n.txt,X,Y-12*sc);cx.fillStyle='#ffe9a8';cx.fillText(n.txt,X,Y-12*sc)}
    else{cx.font=`${Math.round((n.e>1?15:11)*sc)}px "Black Han Sans"`;cx.lineWidth=3;cx.strokeStyle=n.e>1?'#7a1200':'#1d2f8a';cx.strokeText('-'+n.v,X,Y);cx.fillStyle=n.e>1?'#ffd54a':'#fff';cx.fillText('-'+n.v,X,Y)}
    cx.globalAlpha=1}}

/* ---------- 화면 ---------- */
function css(){if($('#btCss'))return;const s=document.createElement('style');s.id='btCss';s.textContent=`
#bt{position:fixed;inset:0;z-index:75;background:#0b0f24;display:grid;grid-template-rows:auto 1fr auto;user-select:none;-webkit-user-select:none;touch-action:manipulation}
#bt .btTop{display:grid;grid-template-columns:1fr auto 1fr;gap:6px;align-items:center;padding:8px 8px 6px;background:linear-gradient(180deg,#161d4d,#0b0f24);border-bottom:2px solid #c9a24a}
#bt .bs{display:grid;gap:3px;min-width:0}#bt .bs.r{text-align:right}
#bt .bs b{font:clamp(12px,3.4vw,16px) "Black Han Sans";color:#ffd54a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bt .bh{height:12px;border-radius:7px;background:#14182e;border:2px solid #d9b25a;overflow:hidden}#bt .bh i{display:block;height:100%;background:linear-gradient(180deg,#9fd6ff,#2f7be0);transition:width .2s}
#bt .bs.r .bh i{background:linear-gradient(180deg,#ff9b8a,#e0342a);margin-left:auto}
#bt .clk{min-width:92px;height:44px;display:grid;place-items:center;background:url(ui/plate.webp) center/100% 100%;font:20px "Black Han Sans";color:#5a3d0c;text-shadow:0 1px 0 #fff1b8;padding:0 10px}
#bt .clk.ot{color:#a01010}
#bt .fld{position:relative;overflow:hidden;background:url(ui/bt_bg.webp) center 62%/cover}
#bt canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
#bt .ban{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%) scale(.6);opacity:0;font:clamp(34px,9vw,64px) "Black Han Sans";color:#fff6cf;-webkit-text-stroke:3px #7a4a00;text-shadow:0 6px 0 #7a4a00,0 0 40px #ffc83d;white-space:nowrap;pointer-events:none;transition:.3s}
#bt .ban.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
#bt .tray{position:relative;padding:10px 8px calc(10px + env(safe-area-inset-bottom));border-top:3px solid #d9b25a;background:linear-gradient(180deg,#1a1208,#0d0904)}
#bt .hand{display:flex;justify-content:center;gap:8px;align-items:flex-end}
#bt .hc{position:relative;width:min(21vw,96px);aspect-ratio:300/418;border-radius:6px;box-shadow:0 0 0 2px #d9b25a,0 6px 8px #000b;cursor:pointer;transition:transform .12s,filter .12s;background:#000}
#bt .hc .ci{position:absolute;inset:0;width:100%;height:100%;border-radius:6px}
#bt .hc.no{filter:grayscale(.8) brightness(.55)}
#bt .hc:active{transform:scale(.94)}
#bt .hc .cost{position:absolute;left:-8px;top:-8px;width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0 8%,#ff6ad5 22%,#9a1a8c 80%);border:2px solid #fff3c4;display:grid;place-items:center;font:16px "Black Han Sans";color:#fff;text-shadow:0 2px 0 #4a0040;z-index:2}
#bt .hc .tp{position:absolute;left:4px;right:4px;bottom:4px;padding:1px 0;border-radius:4px;text-align:center;font:11px "Black Han Sans";color:#fff;text-shadow:0 1px 0 #000;z-index:2}
#bt .en{display:flex;align-items:center;gap:8px;justify-content:center;margin-top:8px}
#bt .en .gem{width:36px;height:36px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0 8%,#ff6ad5 24%,#9a1a8c 80%);border:2px solid #fff3c4;display:grid;place-items:center;font:20px "Black Han Sans";color:#fff;text-shadow:0 2px 0 #4a0040}
#bt .en .bar{display:flex;gap:3px;padding:4px;border-radius:9px;background:#14182eee;border:2px solid #d9b25a}
#bt .en .bar b{width:min(6vw,22px);height:12px;border-radius:3px;background:#2a2f55;position:relative;overflow:hidden}
#bt .en .bar b i{position:absolute;inset:0;background:linear-gradient(180deg,#ffb3ec,#d12fb6);transform-origin:left}
#bt .x{position:absolute;right:8px;top:-46px;padding:6px 12px;border-radius:8px;border:2px solid #b8891c;background:#0f1433cc;color:#ffe9a8;font:13px "Black Han Sans";z-index:3}
#bt .res{position:absolute;inset:0;display:none;place-items:center;background:#000a;z-index:5}
#bt .res.on{display:grid}
#bt .res .box{width:min(92vw,420px);display:grid;gap:10px;justify-items:center;padding:18px 14px;border:16px solid transparent;border-image:url(ui/f_panel.webp) 96 fill / 16px stretch;text-align:center}
#bt .res h2{font:44px "Black Han Sans";color:#fff6cf;-webkit-text-stroke:2px #7a4a00;text-shadow:0 4px 0 #7a4a00}
#bt .res p{color:#e8ecff;font-weight:700}
#bt .res .rw{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
#bt .res .rw span{padding:6px 12px;border-radius:8px;background:#151b45;border:2px solid #b8891c;color:#ffd54a;font:16px "Black Han Sans"}
/* 로비 */
#battle .btLob{display:grid;gap:12px}
#battle .btHero{position:relative;height:150px;border-radius:12px;overflow:hidden;background:url(ui/bt_bg.webp) center 55%/cover;box-shadow:0 0 0 3px #d9b25a,0 8px 14px #000a}
#battle .btHero b{position:absolute;left:14px;bottom:12px;font:28px "Black Han Sans";color:#fff6cf;-webkit-text-stroke:2px #7a4a00;text-shadow:0 3px 0 #7a4a00}
#battle .btHero small{position:absolute;right:12px;bottom:14px;padding:4px 10px;border-radius:6px;background:#0f1433e6;border:1px solid #b8891c;color:#ffe9a8;font:13px "Black Han Sans"}
#battle .btPanel{border:16px solid transparent;border-image:url(ui/f_panel.webp) 96 fill / 16px stretch;display:grid;gap:8px}
#battle .btPanel>h3{margin:-6px 0 0;font:18px "Black Han Sans";color:#ffd54a}
#battle .btDeck{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
#battle .btDeck .dc{position:relative;aspect-ratio:300/418;border-radius:5px;box-shadow:0 0 0 2px #d9b25a;background:#000}
#battle .btDeck .dc .ci{position:absolute;inset:0;width:100%;height:100%;border-radius:5px}
#battle .btDeck .dc .cost{position:absolute;left:-6px;top:-6px;width:24px;height:24px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0 8%,#ff6ad5 22%,#9a1a8c 80%);border:2px solid #fff3c4;display:grid;place-items:center;font:13px "Black Han Sans";color:#fff;z-index:2}
#battle .btDeck .dc .ln{position:absolute;left:0;right:0;bottom:-2px;text-align:center;font:10px "Black Han Sans";color:#fff;background:#000a;border-radius:0 0 5px 5px;z-index:2}
#battle .btFoes{display:grid;gap:8px}
#battle .btFoe{display:grid;grid-template-columns:44px 1fr auto;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;border:2px solid #b8891c;background:#151b45;color:#e8ecff;cursor:pointer;text-align:left}
#battle .btFoe .ci{width:44px;aspect-ratio:300/418;border-radius:4px}
#battle .btFoe b{font:17px "Black Han Sans";color:#ffe9a8}#battle .btFoe small{display:block;font:700 12px "Gothic A1";color:#aab3e0}
#battle .btFoe .go{padding:8px 12px;border-radius:8px;background:linear-gradient(180deg,#f1d68a,#c49a3c);color:#4a300a;font:15px "Black Han Sans"}
#battle .btRw{display:flex;gap:8px;flex-wrap:wrap}#battle .btRw span{padding:6px 10px;border-radius:8px;background:#151b45;border:1px solid #b8891c;color:#ffe9a8;font:14px "Black Han Sans"}
`;document.head.append(s)}
let ui={};
function buildUI(){css();let el=$('#bt');if(el)el.remove();el=document.createElement('div');el.id='bt';
  el.innerHTML=`<div class="btTop"><div class="bs"><b>${esc(P().me?P().me():'나')}</b><div class="bh"><i id="btMB" style="width:100%"></i></div></div><div class="clk" id="btClk">2:30</div><div class="bs r"><b>${esc(G.foeName)}</b><div class="bh"><i id="btFB" style="width:100%"></i></div></div></div>
  <div class="fld"><canvas></canvas><div class="ban" id="btBan"></div><div class="res" id="btRes"></div></div>
  <div class="tray"><button class="x" id="btX">그만하기</button><div class="hand" id="btHand"></div><div class="en"><div class="gem" id="btEg">5</div><div class="bar" id="btEb">${'<b><i></i></b>'.repeat(BT.energyMax)}</div></div></div>`;
  document.body.append(el);cv=el.querySelector('canvas');cx=cv.getContext('2d');
  ui={mb:$('#btMB'),fb:$('#btFB'),clk:$('#btClk'),hand:$('#btHand'),eg:$('#btEg'),eb:[...el.querySelectorAll('#btEb i')],lastHand:''};
  $('#btX').onclick=()=>{if(G&&!G.over){if(!$('#btX').dataset.ok){$('#btX').dataset.ok=1;$('#btX').textContent='한 번 더 누르면 나가요';setTimeout(()=>{const b=$('#btX');if(b){b.dataset.ok='';b.textContent='그만하기'}},2500);return}G.me.base=0}close()};
  window.addEventListener('resize',resize)}
function banner(t){const b=$('#btBan');if(!b)return;b.textContent=t;b.classList.add('on');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('on'),1100)}
function hud(){if(!G||!ui.mb)return;ui.mb.style.width=(G.me.base/BT.baseHp*100)+'%';ui.fb.style.width=(G.foe.base/BT.baseHp*100)+'%';
  const left=Math.max(0,BT.matchSec-G.t);ui.clk.textContent=`${Math.floor(left/60)}:${String(Math.floor(left%60)).padStart(2,'0')}`;ui.clk.classList.toggle('ot',left<=BT.overtimeSec);
  if(left<=BT.overtimeSec&&!G.otSaid){G.otSaid=1;banner('에너지 2배!')}
  const e=G.me.energy;ui.eg.textContent=Math.floor(e);ui.eb.forEach((i,k)=>i.style.transform=`scaleX(${Math.max(0,Math.min(1,e-k))})`);
  const key=G.me.hand.map(u=>u.id+(u.cost<=e?1:0)).join();if(key!==ui.lastHand){ui.lastHand=key;
    ui.hand.innerHTML=G.me.hand.map((u,i)=>`<div class="hc${u.cost<=e?'':' no'}" data-i="${i}">${P().ci(u.id)}<span class="cost">${u.cost}</span><span class="tp" style="background:${TCOL[u.types[0]]}cc">${TKO[u.types[0]]}</span></div>`).join('');P().paint(ui.hand);
    ui.hand.querySelectorAll('.hc').forEach(h=>h.onpointerdown=ev=>{ev.preventDefault();if(!G||G.over)return;const u=G.me.hand[+h.dataset.i];if(u.cost>G.me.energy){h.animate([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}],{duration:180});return}deploy(G.me,u,'me');ui.lastHand=''})}}

async function finish(){if(G.over)return;G.over=true;const me=G.me.base/BT.baseHp,fo=G.foe.base/BT.baseHp;const res=me>fo?'win':me<fo?'lose':'draw';
  P().play(res==='win'?'el_grand1':res==='lose'?'el_drama3':'el_ding1',.8);
  const rw=[];let firstPack=false;
  if(res==='win'){P().addGold(BT.winGold);rw.push(`카드 골드 +${BT.winGold}`);
    const S=P().S();const today=P().today();if(S.btWin!==today){S.btWin=today;firstPack=true;rw.push('오늘 첫 승 보너스 팩')}}
  try{const r=await window.NET.battleResult(res);if(r)rw.push(`배틀 점수 ${r.p}점`)}catch(e){}
  P().save&&P().save(true);
  $('#btRes').innerHTML=`<div class="box"><h2>${res==='win'?'승리!':res==='lose'?'패배':'무승부'}</h2><p>${res==='win'?esc(G.foeName)+'을(를) 이겼어요':res==='lose'?'다음엔 이길 수 있어요':'요새 체력이 똑같아요'}</p>${rw.length?`<div class="rw">${rw.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}<div class="act"><button class="gbtn" id="btAgain">한 판 더</button><button class="cbtn" id="btOut">나가기</button></div></div>`;
  $('#btRes').classList.add('on');
  $('#btOut').onclick=()=>{close();if(firstPack)setTimeout(()=>window.startRip(null,BT.firstWinPack),300)};
  $('#btAgain').onclick=()=>{const f=LOBBY.lastFoe;close();if(firstPack){setTimeout(()=>window.startRip(null,BT.firstWinPack),300);return}if(f)fight(f)}}
function close(){cancelAnimationFrame(raf);G=null;const el=$('#bt');if(el)el.remove();window.removeEventListener('resize',resize);try{renderLobby()}catch(e){}}

/* ---------- 로비 (배틀 탭) ---------- */
const LOBBY={foes:[],lastFoe:null};
async function myDeck(){await loadData();return fillDeck(bestDeck(P().S().own))}
async function foeDeck(f){await loadData();let own=null;
  if(f.cpu){own=f.own}else{try{const p=await window.NET.profile(f.uid);own=p&&p.own}catch(e){}}
  if(!own||!own.length)own=(window.__demoOwn?window.__demoOwn(f):[]);return fillDeck(bestDeck(own||[]))}
async function fight(f){LOBBY.lastFoe=f;const [a,b]=await Promise.all([myDeck(),foeDeck(f)]);start(a,b,f)}
async function renderLobby(){const sec=$('#battle');if(!sec||sec.hidden)return;css();
  sec.innerHTML=`<div class="btLob"><div class="btHero"><b>카드 배틀</b><small>내 카드로 친구 덱과 싸워요</small></div>
   <div class="btPanel"><h3>내 덱 (힘센 카드 8장)</h3><div class="btDeck" id="btDeck"><p class="note">덱을 짜는 중</p></div></div>
   <div class="btPanel"><h3>상대 고르기</h3><div class="btFoes" id="btFoes"><p class="note">상대를 찾는 중</p></div></div>
   <div class="btPanel"><h3>보상</h3><div class="btRw"><span>이기면 카드 골드 +${BT.winGold}</span><span>오늘 첫 승 보너스 팩 1개</span><span>배틀 랭킹 점수</span></div><p class="note" id="btRec"></p></div></div>`;
  const deck=await myDeck();const D=$('#btDeck');if(!D)return;
  D.innerHTML=deck.map(u=>`<div class="dc">${P().ci(u.id)}<span class="cost">${u.cost}</span><span class="ln">${u.loan?'연습용':esc(u.n)}</span></div>`).join('');P().paint(D);
  let all=[];try{all=await window.NET.rank()}catch(e){}
  const meUid=window.NET.me&&window.NET.me.uid;const others=all.filter(x=>x.uid!==meUid).sort(()=>Math.random()-.5).slice(0,4);
  const cpu={cpu:1,n:'연습 상대',uid:'cpu',own:[{id:'a1-25',g:8},{id:'a1-4',g:8},{id:'a1-7',g:8},{id:'a1-1',g:8},{id:'a1-33',g:7},{id:'a1-56',g:8},{id:'a1-94',g:7},{id:'a1-146',g:8}]};
  LOBBY.foes=[cpu,...others];
  $('#btFoes').innerHTML=LOBBY.foes.map((f,i)=>`<button class="btFoe" data-i="${i}">${f.top&&window.__byId(f.top.id)?P().ci(f.top.id):P().ci('a1-25')}<span><b>${esc(f.n)}</b><small>${f.cpu?'처음 해 보는 아이용 · 쉬움':`카드 ${f.c||0}장 · ${(f.v||0).toLocaleString()}G`}</small></span><span class="go">싸우기</span></button>`).join('');P().paint($('#btFoes'));
  $('#btFoes').querySelectorAll('.btFoe').forEach(b=>b.onclick=()=>{P().play('el_bpop1',.6);b.querySelector('.go').textContent='준비 중';fight(LOBBY.foes[+b.dataset.i])});
  try{const r=await window.NET.battleMine();if(r&&$('#btRec'))$('#btRec').textContent=`내 기록 ${r.w||0}승 ${r.l||0}패 · 배틀 점수 ${r.p||0}점`}catch(e){}}
window.JDBattle={renderLobby,BT,_unitStats:unitStats,_loadData:loadData,_start:start,_state:()=>G};
})();
