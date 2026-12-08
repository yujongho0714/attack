'use strict';
/* ===== 1장 오픈월드: 캐릭터 · 전투 · 할 일 ===== */
const $=id=>document.getElementById(id);
const IMG={};
function img(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
const MON={
 PIKACHU:{n:'피카츄',dex:25,ty:'ELECTRIC'},SQUIRTLE:{n:'꼬부기',dex:7,ty:'WATER',swim:1},PIDGEY:{n:'구구',dex:16,ty:'FLYING',fly:1},
 RATTATA:{n:'꼬렛',dex:19},CATERPIE:{n:'캐터피',dex:10},ODDISH:{n:'뚜벅쵸',dex:43},WEEDLE:{n:'뿔충이',dex:13},PARAS:{n:'파라스',dex:46},
 GEODUDE:{n:'꼬마돌',dex:74},DIGLETT:{n:'디그다',dex:50},SPEAROW:{n:'깨비참',dex:21,hov:1},ZUBAT:{n:'주뱃',dex:41,hov:1},ONIX:{n:'롱스톤',dex:95},
 MAGIKARP:{n:'잉어킹',dex:129,wat:1},POLIWAG:{n:'발챙이',dex:60,wat:1}};
const FXN=['p_claw_swipe','p_zap_hit','p_lightning_strike','p_thunderclap','p_wave_crash','p_whirlpool','p_geyser','p_tornado','p_poof','p_crit_hit','p_earth_spike','p_sunburst','p_holy_pillar','p_chest_open','p_loot_beam','p_small_explosion','p_quake','p_leaf_storm','p_spore_burst'];
const SK={
 PIKACHU:[{n:'전기쇼크',k:'shot',c:.55,d:1.1,fx:'p_zap_hit',r:460},{n:'전광석화',k:'dash',c:2.4,d:1.6,fx:'p_zap_hit'},{n:'10만볼트',k:'beam',c:3.4,d:2.2,fx:'p_lightning_strike',r:480},{n:'번개',k:'strike',c:7,d:3.2,fx:'p_lightning_strike',r:440,big:1}],
 SQUIRTLE:[{n:'물대포',k:'shot',c:.55,d:1.1,fx:'p_geyser',r:460},{n:'거품',k:'spread',c:2,d:1,fx:'p_whirlpool',r:380},{n:'하이드로펌프',k:'beam',c:3.6,d:2.3,fx:'p_wave_crash',r:480},{n:'파도타기',k:'aoe',c:7,d:2.6,fx:'p_wave_crash',r:200,big:1}],
 PIDGEY:[{n:'바람일으키기',k:'shot',c:.55,d:1.1,fx:'p_tornado',r:460},{n:'전광석화',k:'dash',c:2.4,d:1.6,fx:'p_claw_swipe'},{n:'날개치기',k:'spread',c:2,d:1.1,fx:'p_claw_swipe',r:360},{n:'폭풍',k:'strike',c:7,d:3,fx:'p_tornado',r:440,big:1}]};
const SKC=['y','b','g','r'];const BALLN=['빨간 공','파란 공','금색 공','보라 공'];

/* --- 상태 --- */
const G={q:0,cnt:0,key:0,frag:0,mini:null,balls:[0,0,0,0],xp:0,caught:{},stopT:{},chest:{},t:0,paused:0,won:0,ctrl:-1,stam:1,boss:null,warned:{}};
const TR={x:0,y:0,dir:0,mv:0,at:0,tr:1,sx:0};
let PARTY=[];const BOX=[];
const EN=[],PRJ=[],FX=[],TXT=[],DEC=[],ITEMS=[],MARKS=[],NPC=[],CHESTS=[],TRAIL=[];
const statsOf=(lv,iv)=>{const k=1+((iv||1)-1)*.08;return{maxhp:Math.round((32+lv*7)*k),atk:(5+lv*1.7)*k}};
const ivRoll=()=>{const r=R0();return r<.02?5:r<.1?4:r<.25?3:r<.5?2:1};
function mkMon(key,lv,iv){iv=iv||2;const m=Object.assign({key,lv,iv,exp:0,x:TR.x,y:TR.y,dir:0,at:0,anim:'idle',an:0,cd:[0,0,0,0],flyH:0,flying:0,swim:0,mon:1,hit:0},statsOf(lv,iv));m.hp=m.maxhp;m.swimA=!!MON[key].swim;m.flyA=!!MON[key].fly;return m}
const leader=()=>G.ctrl<0?TR:PARTY[G.ctrl];
const alive=()=>PARTY.filter(m=>m.hp>0);

/* --- 움직일 수 있나 --- */
function standF(f,e){if(f&F_EDG)return false;if(e.flying)return true;if(f&F_BRG)return true;if(f&(F_BLK|F_CLF|F_DOOR))return false;if(e.wat)return!!(f&F_WAT);if(f&F_WAT)return!!e.swimA;return true}
function canStand(x,y,e){for(const[dx,dy]of[[-9,-2],[9,-2],[-9,6],[9,6]])if(!standF(fAt(x+dx,y+dy),e))return false;return true}
function why(x,y){let f=0;for(const[dx,dy]of[[-9,-2],[9,-2],[-9,6],[9,6]])f|=fAt(x+dx,y+dy);return f}
function moveE(e,dx,dy){let ok=0;if(dx&&canStand(e.x+dx,e.y,e)){e.x+=dx;ok=1}if(dy&&canStand(e.x,e.y+dy,e)){e.y+=dy;ok=1}return ok}
const dirOf=(dx,dy)=>{const a=Math.atan2(dy,dx)*180/Math.PI;return((Math.round((90-a)/45)%8)+8)%8};

/* --- 효과 --- */
function fx(name,x,y,s=1,o={}){FX.push(Object.assign({name,x,y,s,t:0,d:o.d||.5},o))}
function txt(x,y,s,col='#fff',sz=16){TXT.push({x,y,s,col,sz,t:0})}
function toast(s,ms=2200){const e=$('toast');e.textContent=s;e.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>e.style.display='none',ms)}
function bigT(a,b,ms=2600){const e=$('big');e.innerHTML=a+(b?'<small>'+b+'</small>':'');e.style.display='block';clearTimeout(bigT.h);bigT.h=setTimeout(()=>e.style.display='none',ms)}
let AC=null;function snd(f,d=.08,type='square',v=.04,sl=0){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);if(sl)o.frequency.linearRampToValueAtTime(Math.max(40,f+sl),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d)}catch(e){}}

/* --- 대화 --- */
const DQ=[];let DCB=null;
function talk(lines,cb){DQ.push(...lines);DCB=cb||null;G.paused=1;nextLine()}
function nextLine(){const d=$('dlg');if(!DQ.length){d.classList.remove('on');G.paused=0;const c=DCB;DCB=null;if(c)c();return}
 const L=DQ.shift();d.querySelector('.face').style.backgroundImage='url('+(L.face||FACE.prof)+')';d.querySelector('.who').textContent=L.who||'박사님';d.querySelector('.t').textContent=L.t;d.classList.add('on')}
const FACE={};

/* --- 할 일 --- */
const QS=[
 {t:'연구소에 가서 박사님을 만나요',tg:()=>NPC[0]},
 {t:'수풀의 야생 포켓몬을 3마리 이겨요',sub:()=>G.cnt+' / 3',tg:()=>nearestWild(EN.filter(e=>e.zone==='m'))||{x:W(GEO.grass[0][0]),y:W(GEO.grass[0][1])}},
 {t:'빨간 피가 된 야생 포켓몬에게 공을 던져 1마리 잡아요',tg:()=>nearestWild(EN.filter(e=>!e.boss&&!e.wat))||{x:W(GEO.grass[0][0]),y:W(GEO.grass[0][1])}},
 {t:'꼬부기로 호수를 헤엄쳐서 섬의 알을 가져와요',tg:()=>ITEMS.find(i=>i.k==='egg')},
 {t:'구구로 날아서 숲속 절벽 안 보물상자를 열어요',tg:()=>CHESTS.find(c=>c.q)},
 {t:'다리 건너 해변의 우두머리 깨비참을 이겨요',sub:()=>'열쇠 조각 '+G.frag+' / 3',tg:()=>G.mini},
 {t:'동쪽 언덕의 우두머리 꼬마돌을 이겨요',sub:()=>'열쇠 조각 '+G.frag+' / 3',tg:()=>G.mini},
 {t:'완성한 열쇠로 동쪽 동굴 문을 열어요',tg:()=>({x:GATE.x,y:GATE.y-30})},
 {t:'동굴의 롱스톤을 쓰러뜨려요',tg:()=>G.boss},
 {t:'1장 끝! 숨은 보물상자를 모두 찾아봐요',sub:()=>treasN()+' / 5',tg:()=>{let b=null,bd=1e9;const L=leader();for(const c of CHESTS)if(!c.q&&!c.open){const d=Math.hypot(c.x-L.x,c.y-L.y);if(d<bd){bd=d;b=c}}return b}}];
const treasN=()=>CHESTS.filter(c=>!c.q&&c.open).length;
function nearestWild(list){const L=leader();let b=null,bd=1e9;for(const e of list){if(e.hp<=0)continue;const d=Math.hypot(e.x-L.x,e.y-L.y);if(d<bd){bd=d;b=e}}return b}
function setQ(n){G.q=n;G.cnt=0;updQ();save();snd(660,.12,'triangle',.05,220)}
function updQ(){const Q=QS[G.q];if(!Q)return;$('quest').innerHTML='<small>할 일 '+Math.min(G.q+1,QS.length)+' / '+QS.length+'</small>'+Q.t+(Q.sub?' <span class="n">'+Q.sub()+'</span>':'');$('trN').textContent=treasN()+' / 5'}

/* --- 저장 --- */
function save(){try{localStorage.setItem('ow-act1',JSON.stringify({v:3,balls:G.balls,xp:G.xp,caught:G.caught,stopT:G.stopT,box:BOX.map(m=>({k:m.key,lv:m.lv,exp:m.exp,iv:m.iv})),frag:G.frag,q:G.q,cnt:G.cnt,key:G.key,ch:CHESTS.map(c=>c.open?1:0),eg:ITEMS.some(i=>i.k==='egg')?0:1,gate:GATE.open?1:0,won:G.won,
 p:PARTY.map(m=>({k:m.key,lv:m.lv,exp:m.exp,hp:m.hp,iv:m.iv})),x:Math.round(TR.x),y:Math.round(TR.y)}))}catch(e){}}
function load(){try{return JSON.parse(localStorage.getItem('ow-act1')||'null')}catch(e){return null}}

/* --- 세계에 사람 · 포켓몬 · 보물 놓기 --- */
const ZONES=[];
function setupWorld(sv){
 const g=GEO;
 TR.x=W(g.start[0]);TR.y=W(g.start[1]);
 NPC.push({x:W(g.lab[0])+70,y:W(g.lab[1])+34,sp:'prof',dir:0,name:'박사님',say:()=>G.q===0?'':'힘내요!'});
 const said=['안녕! 수풀에는 야생 포켓몬이 숨어 있어.','호수 가운데 섬에 뭔가 반짝였어!','동쪽 동굴엔 아주 큰 포켓몬이 산대.','포켓몬센터 문 앞에 가면 기운이 나요.'];
 for(const[i,[x,y]]of[[30,106],[46,113],[22,108],[50,107]].entries())NPC.push({x:W(x),y:W(y),hx:W(x),hy:W(y),sp:'n'+(i%4),dir:0,say:()=>said[i],walk:1,t:rnd(0,3)});
 // 보물상자: 퀘스트 1개 + 숨은 5개
 CHESTS.push({x:W(g.clearing[0]),y:W(g.clearing[1])+10,q:1,open:0});
 for(const[x,y]of[[96,129],[176,128],[132,22],[150,72],[44,10]])CHESTS.push({x:W(x),y:W(y),open:0});
 for(const c of CHESTS)markRect(c.x-22,c.y-10,c.x+22,c.y,F_BLK);
 // 알
 ITEMS.push({k:'egg',x:W(g.island[0]),y:W(g.island[1]),im:'egg'});
 // 야생 포켓몬 구역
 for(const[x,y]of g.grass)ZONES.push({z:'m',x:W(x),y:W(y),r:170,ks:['RATTATA','CATERPIE','ODDISH','PIDGEY'],lv:[2,4],n:2,tg:1});
 for(const[x,y]of[[44,52],[50,30],[14,50],[56,64]])ZONES.push({z:'f',x:W(x),y:W(y),r:200,ks:['WEEDLE','PARAS','ODDISH','CATERPIE'],lv:[5,7],n:2});
 for(const[x,y]of[[150,60],[158,86],[186,84],[188,56]])ZONES.push({z:'e',x:W(x),y:W(y),r:220,ks:['GEODUDE','DIGLETT','SPEAROW'],lv:[7,9],n:2});
 for(const[x,y]of[[150,118],[182,118]])ZONES.push({z:'s',x:W(x),y:W(y),r:200,ks:['SPEAROW','DIGLETT','RATTATA'],lv:[5,7],n:2});
 for(const[x,y]of[[86,30],[108,42],[96,46]])ZONES.push({z:'w',x:W(x),y:W(y),r:160,ks:['MAGIKARP','POLIWAG'],lv:[3,5],n:2,wat:1});
 ZONES.push({z:'c',x:W(g.cave[0]),y:W(g.cave[1])+40,r:260,ks:['ZUBAT','GEODUDE'],lv:[8,10],n:3,cave:1});
 for(const Z of ZONES){Z.live=[];Z.cd=0}
 // 저장 불러오기
 if(sv){if(sv.v===2&&sv.q>=2)sv.q+=1;if(!sv.v){if(sv.q>=2)sv.q+=1;if(sv.q>=4)sv.q+=2;sv.frag=sv.q>=7?3:0}G.balls=sv.balls||[sv.q>=2?10:0,0,0,0];G.xp=sv.xp||0;G.caught=sv.caught||{};G.stopT=sv.stopT||{};BOX.length=0;for(const b of(sv.box||[]))if(MON[b.k]){const m=mkMon(b.k,b.lv,b.iv);m.exp=b.exp||0;BOX.push(m)}G.frag=sv.frag||0;G.q=sv.q||0;G.cnt=sv.cnt||0;G.key=sv.key||0;G.won=sv.won||0;
  (sv.ch||[]).forEach((v,i)=>{if(CHESTS[i]&&v)CHESTS[i].open=1});
  if(sv.eg){const i=ITEMS.findIndex(i=>i.k==='egg');if(i>=0)ITEMS.splice(i,1)}
  if(sv.gate)openGate(1);
  PARTY=(sv.p||[]).filter(p=>MON[p.k]).map(p=>{const m=mkMon(p.k,p.lv,p.iv);m.exp=p.exp||0;m.hp=p.hp>0?Math.min(p.hp,m.maxhp):m.maxhp;return m});
  if(sv.x&&canStand(sv.x,sv.y,TR)){TR.x=sv.x;TR.y=sv.y}
  for(const m of PARTY){m.x=TR.x;m.y=TR.y+20}
  if(G.q===8&&!G.won)spawnBoss();if(G.q===5||G.q===6)spawnMini()}
}
function openGate(quiet){GATE.open=true;markRect(GATE.x-46,GATE.y-130,GATE.x+46,GATE.y,F_DOOR,1);if(!quiet){fx('p_holy_pillar',GATE.x,GATE.y-40,1.6,{d:.9});snd(520,.3,'triangle',.06,400)}}

/* --- 야생 포켓몬 --- */
function spawnIn(Z){for(let tries=0;tries<30;tries++){const a=rnd(0,6.28),r=rnd(0,Z.r),x=Z.x+Math.cos(a)*r,y=Z.y+Math.sin(a)*r;const k=pick(Z.ks);const e={key:k,x,y,hx:x,hy:y,dir:rnd(0,8)|0,at:0,anim:'idle',an:0,zone:Z.z,Z,wat:!!MON[k].wat,lv:Math.round(rnd(Z.lv[0],Z.lv[1])),cd:rnd(.5,1.5),wt:0,hit:0,aggro:0};
  if(!canStand(x,y,e))continue;if(Z.tg&&!(fAt(x,y)&F_TG))continue;
  e.iv=ivRoll();e.maxhp=e.hp=Math.round((16+e.lv*7)*(1+(e.iv-1)*.1));e.atk=(3+e.lv*1.25)*(1+(e.iv-1)*.08);EN.push(e);Z.live.push(e);return e}}
const MINI={5:{k:'SPEAROW',n:'깨비참',at:[170,118],hp:330,lv:8},6:{k:'GEODUDE',n:'꼬마돌',at:[156,64],hp:420,lv:10}};
function spawnMini(){const M=MINI[G.q];if(!M||(G.mini&&G.mini.hp>0&&!G.mini.dead))return;const x=W(M.at[0]),y=W(M.at[1]);const e={key:M.k,boss:1,mini:1,nm:M.n,x,y,hx:x,hy:y,dir:0,at:0,anim:'idle',an:0,zone:'b',lv:M.lv,cd:2,wt:0,hit:0,aggro:0,sc:3,sum:1};
 e.maxhp=e.hp=M.hp;e.atk=7+M.lv;if(!canStand(x,y,e)){const p=spotNear({x,y},e);if(p){e.x=e.hx=p.x;e.y=e.hy=p.y}}EN.push(e);G.mini=e}
function miniDown(e){G.frag=Math.min(3,G.frag+1);fx('p_loot_beam',e.x,e.y-60,1.6,{d:.9});bigT('열쇠 조각 '+G.frag+' / 3',e.nm+' 우두머리를 이겼어요');snd(784,.25,'triangle',.06,200);G.mini=null;
 if(G.q===5)setTimeout(()=>talk([{who:'도움말',face:FACE.tr,t:'열쇠 조각을 얻었어요! 이제 2개예요.'},{t:'동쪽 언덕 위에 더 센 우두머리 꼬마돌이 있대요. 마지막 조각을 가지고 있어요!'}],()=>{setQ(6);spawnMini()}),1800);
 else if(G.q===6)setTimeout(()=>talk([{who:'도움말',face:FACE.tr,t:'조각 3개가 반짝이며 붙었어요. 황금 열쇠 완성!'},{t:'이제 동쪽 동굴 문을 열 수 있어요. 문 앞으로 가요!'}],()=>{G.key=1;setQ(7)}),1800)}
function spawnBoss(){if(G.boss&&G.boss.hp>0)return;const K=GEO.cave;const e={key:'ONIX',boss:1,x:W(K[0]),y:W(K[1])+20,hx:W(K[0]),hy:W(K[1])+20,dir:0,at:0,anim:'idle',an:0,zone:'b',lv:12,cd:2,wt:0,hit:0,aggro:0,sc:3.2,ph:0,sum:0};
 e.maxhp=e.hp=760;e.atk=20;EN.push(e);G.boss=e}

/* --- 경험치 · 레벨 --- */
function gainExp(n){for(const m of PARTY){if(m.hp<=0)continue;m.exp+=n;while(m.exp>=m.lv*14){m.exp-=m.lv*14;m.lv++;const s=statsOf(m.lv,m.iv),dh=s.maxhp-m.maxhp;m.maxhp=s.maxhp;m.atk=s.atk;m.hp=Math.min(m.maxhp,m.hp+dh+Math.round(m.maxhp*.3));fx('p_sunburst',m.x,m.y-30,.9,{d:.7});txt(m.x,m.y-70,'레벨 업! Lv.'+m.lv,'#7fffa0',16);snd(880,.15,'triangle',.05,300)}}buildPortraits()}

/* --- 맞기 --- */
function hurt(t,dmg,from){if(t.hp<=0||t.catching)return;
 if(t.flying&&t.flyH>.4){txt(t.x,t.y-80,'휙!','#bfe8ff',14);return}
 dmg=Math.max(1,Math.round(dmg));t.hp-=dmg;t.hit=.25;
 if(from){const a=Math.atan2(t.y-from.y,t.x-from.x),k=t.boss?2:10;moveE(t,Math.cos(a)*k,Math.sin(a)*k)}
 txt(t.x+rnd(-10,10),t.y-(t.boss?150:60),String(dmg),t.mon?'#ff8a7a':'#fff',t.boss?22:17);
 snd(t.mon?180:240,.07,'square',.035,-120);
 if(t.hp<=0){t.hp=0;if(t.mon)faint(t);else die(t)}}
function die(e){fx('p_poof',e.x,e.y-20,e.boss?3:1.1,{d:.5});e.dead=1;
 if(e.Z){e.Z.live=e.Z.live.filter(x=>x!==e);e.Z.cd=10}
 gainExp(e.lv*(e.boss?20:5));
 if(!e.boss&&!e.wat&&R0()<.5)ITEMS.push({k:'ball',t:R0()<.1?1:0,x:e.x+rnd(-20,20),y:e.y+rnd(-10,10),im:'ball0',strip:1});
 if(R0()<.28&&!e.wat)ITEMS.push({k:'berry',x:e.x,y:e.y,im:pick(['berry_r','berry_b']),t:0});
 if(G.q===1&&e.zone==='m'){G.cnt++;updQ();if(G.cnt>=3)setTimeout(qDone1,600)}
 if(e.mini)setTimeout(()=>miniDown(e),500);else if(e.boss)setTimeout(bossDown,700)}
function faint(m){fx('p_poof',m.x,m.y-20,1.2);txt(m.x,m.y-80,MON[m.key].n+' 지쳤어요','#ffb0a0',14);m.flying=0;m.flyH=0;
 const i=PARTY.indexOf(m);if(G.ctrl===i){const nx=PARTY.findIndex(p=>p.hp>0);setCtrl(nx)}buildPortraits();
 if(PARTY.length&&!alive().length)setTimeout(allDown,900)}
function allDown(){const f=$('fade');f.style.opacity=1;setTimeout(()=>{TR.x=W(GEO.center[0]);TR.y=W(GEO.center[1])+40;for(const m of PARTY){m.hp=m.maxhp;m.x=TR.x;m.y=TR.y+20}G.ctrl=-1;TRAIL.length=0;buildPortraits();buildSkills();f.style.opacity=0;
 talk([{who:'간호사',face:FACE.nurse,t:'모두 지쳐서 포켓몬센터로 데려왔어요. 이제 다시 건강해요!'}])},700)}

/* --- 스킬 쓰기 --- */
function nearestEnemy(x,y,r){let b=null,bd=r;for(const e of EN){if(e.hp<=0||e.dead)continue;const d=Math.hypot(e.x-x,e.y-y);if(d<bd){bd=d;b=e}}return b}
function skRange(s){return s.k==='melee'?130:s.k==='dash'?300:s.k==='aoe'?s.r:(s.r||440)}
function aimTarget(m,s,aim){const R=skRange(s);if(!aim)return nearestEnemy(m.x,m.y,s.k==='aoe'?s.r+60:s.k==='melee'?300:R+80);
 const a0=Math.atan2(aim.y,aim.x);let b=null,bd=1e9;for(const e of EN){if(e.hp<=0||e.dead)continue;const dx=e.x-m.x,dy=e.y-m.y,d=Math.hypot(dx,dy);if(d>R+60)continue;let da=Math.abs(Math.atan2(dy,dx)-a0);if(da>Math.PI)da=2*Math.PI-da;if(da>.42)continue;const sc=d*(1+da*2);if(sc<bd){bd=sc;b=e}}return b}
function useSkill(m,i,auto,aim){if(!m||m.hp<=0||m.cd[i]>0||G.paused)return false;
 if(m.flying){if(!auto)toast('날고 있을 때는 싸울 수 없어요. 먼저 내려요!');return false}
 const s=SK[m.key][i],R=skRange(s);let T=aimTarget(m,s,aim);
 if(auto&&!T)return false;
 let ux,uy;if(aim&&!T){const l=Math.hypot(aim.x,aim.y)||1;ux=aim.x/l;uy=aim.y/l}else if(T){const dx=T.x-m.x,dy=T.y-m.y,l=Math.hypot(dx,dy)||1;ux=dx/l;uy=dy/l}else{const D=[[0,1],[.7,.7],[1,0],[.7,-.7],[0,-1],[-.7,-.7],[-1,0],[-.7,.7]][m.dir];ux=D[0];uy=D[1]}
 m.dir=dirOf(ux,uy);m.cd[i]=s.c;m.anim='attack';m.at=0;m.an=.42;const dm=m.atk*s.d*rnd(.9,1.1);
 if(s.k==='melee'){if(T){const d=Math.hypot(T.x-m.x,T.y-m.y);if(d>70){const go=Math.min(d-50,220);m.dash={vx:ux*go/.14,vy:uy*go/.14,t:.14,hit:new Set(),dm:0}}setTimeout(()=>{if(T.hp>0&&!T.dead&&Math.hypot(T.x-m.x,T.y-m.y)<110)hurt(T,dm,m);fx(s.fx,T.x,T.y-24,1.2,{d:.3})},d>70?150:0)}
  else{const tx=m.x+ux*60,ty=m.y+uy*60;for(const e of EN)if(!e.dead&&e.hp>0&&Math.hypot(e.x-tx,e.y-ty)<70)hurt(e,dm,m);fx(s.fx,tx,ty-24,1.2,{d:.3})}snd(300,.05,'square',.03,-80)}
 else if(s.k==='shot'){PRJ.push({x:m.x,y:m.y-26,vx:ux*640,vy:uy*640,t:0,life:R/640,dm,fx:s.fx,src:m,sc:1});snd(520,.08,'sawtooth',.025,-200)}
 else if(s.k==='spread'){for(const da of[-.28,0,.28]){const c=Math.cos(da),sn=Math.sin(da),vx=ux*c-uy*sn,vy=ux*sn+uy*c;PRJ.push({x:m.x,y:m.y-26,vx:vx*520,vy:vy*520,t:0,life:R/520,dm,fx:s.fx,src:m,sc:.85})}snd(600,.1,'triangle',.03,-200)}
 else if(s.k==='beam'){const hit=new Set();for(let k=1;k<=8;k++){const px=m.x+ux*R*k/8,py=m.y+uy*R*k/8;setTimeout(()=>{fx(s.fx,px,py-26,1.3,{d:.4});for(const e of EN)if(!e.dead&&e.hp>0&&!hit.has(e)&&Math.hypot(e.x-px,e.y-py)<(e.boss?110:62)){hit.add(e);hurt(e,dm,m)}},k*28)}snd(160,.35,'sawtooth',.05,500)}
 else if(s.k==='strike'){let tx,ty;if(T){tx=T.x;ty=T.y}else{const l=aim?Math.min(1,Math.hypot(aim.x,aim.y)/60):.6;tx=m.x+ux*R*l;ty=m.y+uy*R*l}fx(s.fx,tx,ty-40,s.big?2.8:1.8,{d:.6});if(s.big)fx('p_sunburst',tx,ty-20,1.6,{d:.5});setTimeout(()=>{for(const e of EN)if(!e.dead&&e.hp>0&&Math.hypot(e.x-tx,e.y-ty)<(s.big?120:85))hurt(e,dm,{x:tx,y:ty})},140);snd(140,.25,'sawtooth',.05,300)}
 else if(s.k==='aoe'){fx(s.fx,m.x,m.y-30,s.big?3:2.2,{d:.7});for(const e of EN)if(!e.dead&&e.hp>0&&Math.hypot(e.x-m.x,e.y-m.y)<s.r)hurt(e,dm,m);snd(90,.3,'sawtooth',.06,200)}
 else if(s.k==='dash'){m.dash={vx:ux*1100,vy:uy*1100,t:.24,hit:new Set(),dm,fx:s.fx};fx('fx_dust',m.x,m.y,1.2,{d:.4,ow:1});snd(400,.12,'triangle',.04,-200)}
 return true}

/* --- 조종 바꾸기 --- */
function setCtrl(i){if(i>=0&&(!PARTY[i]||PARTY[i].hp<=0))return;
 const old=leader();if(old.flying&&old!==PARTY[i]){if(!canStand(old.x,old.y,Object.assign({},old,{flying:0}))){toast('먼저 땅에 내려요!');return}old.flying=0}
 G.ctrl=i;const L=leader();TRAIL.length=0;
 for(const f of followers()){if(Math.hypot(f.x-L.x,f.y-L.y)>620){const p=spotNear(L,f);if(p){fx('p_poof',f.x,f.y-20,.9);f.x=p.x;f.y=p.y;fx('p_poof',f.x,f.y-20,.9)}}}
 buildPortraits();buildSkills();snd(700,.06,'triangle',.04,200)}
function spotNear(L,f){for(let r=40;r<200;r+=20)for(let a=0;a<6.28;a+=.5){const x=L.x+Math.cos(a)*r,y=L.y+Math.sin(a)*r;if(canStand(x,y,f))return{x,y}}return null}
function followers(){const L=leader(),out=[];if(L!==TR)out.push(TR);for(const m of PARTY)if(m!==L&&m.hp>0)out.push(m);return out}

/* --- 할 일 끝날 때 --- */
function qDone1(){if(G.q!==1)return;talk([{t:'잘했어요! 이제 야생 포켓몬과 싸울 줄 아는군요.'},{t:'이번엔 포켓몬을 잡아 봐요. 공 10개를 줄게요!'},{t:'싸워서 피가 빨갛게 되면 오른쪽에 공 단추가 나와요. 피가 적을수록 잘 잡혀요.'}],()=>{G.balls[0]+=10;setQ(2)})}
function qDone2(){if(G.q!==2)return;talk([{t:'잡았군요! 잡은 포켓몬은 위쪽 얼굴 줄에 들어가요. 7마리째부터는 상자로 가요.'},{t:'선물로 꼬부기를 줄게요. 꼬부기는 물에서 헤엄칠 수 있어요.'},{t:'호수 가운데 섬에서 알이 반짝여요. 꼬부기 얼굴을 눌러서 헤엄쳐 가 봐요!'}],()=>{addMon('SQUIRTLE',5);setQ(3);hintOn(PARTY.findIndex(m=>m.key==='SQUIRTLE'),'눌러서 꼬부기로 바꿔요')})}
function addMon(k,lv,iv){const m=mkMon(k,lv,iv);G.caught[k]=1;if(PARTY.length>=6){BOX.push(m);toast(MON[k].n+'(은)는 상자로 갔어요');save();return}const L=leader();m.x=L.x+20;m.y=L.y+20;const p=spotNear(L,m);if(p){m.x=p.x;m.y=p.y}PARTY.push(m);fx('p_sunburst',m.x,m.y-30,1,{d:.7});buildPortraits();save()}
function bossDown(){G.won=1;fx('p_holy_pillar',ALTAR.x,ALTAR.y-60,2,{d:1.2});bigT('1장 끝!','롱스톤을 이겼어요');snd(523,.2,'triangle',.06);setTimeout(()=>snd(659,.2,'triangle',.06),200);setTimeout(()=>snd(784,.4,'triangle',.06),400);
 setTimeout(()=>talk([{t:'대단해요! 동굴의 구슬이 다시 빛나기 시작했어요.'},{t:'세계 여기저기에 숨은 보물상자가 5개 있어요. 다 찾아볼래요?'}],()=>setQ(9)),2200);for(const m of PARTY)m.hp=m.maxhp;buildPortraits()}

/* --- 힌트 말풍선 --- */
let HINT=null;function hintOn(i,s){HINT={i,s,t:0};const h=$('hint');h.textContent=s;h.style.display='block';posHint()}
function posHint(){if(!HINT)return;const el=document.querySelectorAll('#pts .pt')[HINT.i+1];const h=$('hint');if(!el){h.style.display='none';return}const r=el.getBoundingClientRect(),z=parseFloat(getComputedStyle(h).zoom)||1;h.style.left=(r.left)/z+'px';h.style.top=(r.bottom+8)/z+'px'}
function hintOff(){HINT=null;$('hint').style.display='none'}
