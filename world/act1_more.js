'use strict';
/* ===== 1장 오픈월드: 포획 · 보급 정류장 · 포켓몬 상자 · 도감 ===== */
(function(){
const BALLP=[1,1.5,2,99];
const ZN={m:'초원 수풀',f:'숲',e:'동쪽 언덕',s:'해변',w:'호수 (헤엄쳐서)',c:'동굴 안'};
const pad=n=>String(n).padStart(4,'0');
const face=k=>'../poke/pk/portrait/'+pad(MON[k].dex)+'/Normal.png';

/* --- 보급 정류장 --- */
const SP=[[44,104],[70,113],[84,82],[30,62],[112,108],[140,108],[160,92],[152,124],[42,34],[176,108]];
window.STOPS=[];
function placeStops(){for(const[i,[x,y]]of SP.entries()){let px=W(x),py=W(y);const probe={};if(!canStand(px,py,probe)){const p=spotNear({x:px,y:py},probe);if(p){px=p.x;py=p.y}}STOPS.push({id:i,x:px,y:py});markRect(px-16,py-12,px+16,py,F_BLK)}}
function stopReady(s){return(G.stopT[s.id]||0)<Date.now()}
function useStop(s){G.stopT[s.id]=Date.now()+5*60*1000;s.anim=1.2;
 const got=[];const nb=2+(R0()*3|0);G.balls[0]+=nb;got.push('빨간 공 '+nb);
 if(R0()<.35){G.balls[1]++;got.push('파란 공 1')}if(R0()<.08){G.balls[2]++;got.push('금색 공 1')}
 if(R0()<.5){ITEMS.push({k:'berry',x:s.x+rnd(-40,40),y:s.y+30,im:pick(['berry_r','berry_b']),t:0})}
 fx('stop_fx',s.x,s.y-60,1.2,{d:.6,one:1});snd(990,.1,'triangle',.05,300);setTimeout(()=>snd(1320,.12,'triangle',.04),110);
 toast('보급 정류장 · '+got.join(' · '));save()}

/* --- 포획 --- */
let CAP=null;
function catchable(L){if(!L||L.flying||CAP)return null;let b=null,bd=360;for(const e of EN){if(e.dead||e.boss||e.catching||e.hp<=0)continue;if(e.hp>e.maxhp*.3)continue;const d=Math.hypot(e.x-L.x,e.y-L.y);if(d<bd){bd=d;b=e}}return b}
function throwBall(t){const L=leader(),e=catchable(L);if(!e||G.balls[t]<=0)return;G.balls[t]--;e.catching=1;CAP={e,t,ph:0,tm:0,x0:L.x,y0:L.y-40};snd(600,.1,'triangle',.04,-200)}
function capStep(dt){if(!CAP)return;const c=CAP;c.tm+=dt;
 if(c.ph===0&&c.tm>=.5){c.ph=1;c.tm=0;fx('p_sunburst',c.e.x,c.e.y-20,.8,{d:.4});snd(300,.08,'square',.03)}
 else if(c.ph===1){const k=Math.floor(c.tm/.55);if(k!==c.k){c.k=k;snd(220,.05,'square',.03)}
  if(c.tm>=1.7){const e=c.e,p=Math.min(.97,(.25+.75*(1-e.hp/e.maxhp))*BALLP[c.t]*Math.pow(.88,(e.iv||1)-1));CAP=null;
   if(R0()<p){e.dead=1;e.catching=0;if(e.Z){e.Z.live=e.Z.live.filter(x=>x!==e);e.Z.cd=6}
    fx('ball_fx',e.x,e.y-20,1.5,{d:.6,one:1});fx('p_sunburst',e.x,e.y-30,1.2,{d:.6});addMon(e.key,e.lv,e.iv);
    bigT('잡았어요!',MON[e.key].n+' '+'★'.repeat(e.iv||1));snd(523,.15,'triangle',.06);setTimeout(()=>snd(784,.3,'triangle',.06),160);
    G.catchN=(G.catchN||0)+1;if(G.q===2)setTimeout(qDone2,1500);save()}
   else{e.catching=0;e.hp=Math.min(e.maxhp,e.hp+e.maxhp*.08);fx('p_poof',e.x,e.y-20,1.1,{d:.4});toast('앗, 빠져나왔어요! 다시 던져 봐요');snd(160,.15,'square',.04,-60)}}}}
window.moreDraw=function(ctx,drawStrip){if(!CAP)return;const c=CAP,e=c.e;let x,y,f=0;
 if(c.ph===0){const p=Math.min(1,c.tm/.5);x=c.x0+(e.x-c.x0)*p;y=c.y0+(e.y-30-c.y0)*p-Math.sin(p*Math.PI)*90;f=0}
 else{x=e.x;y=e.y-14;f=c.k%2?2:1;if(c.tm%.55>.35)f=0}
 drawStrip('ball'+c.t,f,4,x,y,.75)};

/* --- 그리기에 끼우기 (정류장) --- */
window.moreList=function(list,x0,y0,x1,y1){for(const s of STOPS){if(s.x<x0-100||s.x>x1+100||s.y<y0-50||s.y>y1+200)continue;
 list.push({y:s.y,cb:(ctx,drawStrip)=>{const ready=stopReady(s);const f=s.anim>0?1:ready?0:2;const im=IMG.stop;if(!im)return;const fw=im.width/3,fh=im.height;ctx.drawImage(im,f*fw,0,fw,fh,s.x-fw*.7/2,s.y-fh*.7,fw*.7,fh*.7);
  if(ready&&Math.hypot(leader().x-s.x,leader().y-s.y)<260){ctx.font='bold 12px G,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#000';ctx.fillStyle='#9fe8ff';ctx.strokeText('보급 정류장',s.x,s.y-fh*.7-6);ctx.fillText('보급 정류장',s.x,s.y-fh*.7-6)}}})}};

/* --- 걸음마다 --- */
window.moreStep=function(dt,L){capStep(dt);for(const s of STOPS){if(s.anim>0)s.anim-=dt;if(stopReady(s)&&Math.hypot(L.x-s.x,L.y-s.y)<64)useStop(s)}
 if(G.track){const t=trackTg();if(t&&Math.hypot(t.x-L.x,t.y-L.y)<260){toast(MON[G.track].n+'(이)가 사는 곳에 왔어요!');G.track=null}}};

/* --- 화면: 공 개수 · 잡기 단추 --- */
const bIcon=t=>'background-image:url(ow/ball'+t+'.webp)';
window.moreHud=function(){const B=$('balls');B.innerHTML=G.balls.map((n,t)=>n||t===0?'<span><i style="'+bIcon(t)+'"></i>'+n+'</span>':'').join('');
 const C=$('caps'),L=leader(),e=catchable(L);const can=e&&G.balls.some(n=>n>0);
 if(!can){if(C.style.display!=='none'){C.style.display='none';C.innerHTML=''}return}
 const key=G.balls.join(',')+'|'+e.key;if(C.dataset.k===key&&C.style.display==='flex')return;C.dataset.k=key;C.style.display='flex';
 C.innerHTML='<div class="cap tx">'+MON[e.key].n+' 잡을 수 있어요!</div>'+G.balls.map((n,t)=>n>0?'<div class="cb tx" data-t="'+t+'"><i style="'+bIcon(t)+'"></i>'+n+'</div>':'').join('');
 C.querySelectorAll('.cb').forEach(b=>b.onpointerdown=ev=>{ev.stopPropagation();throwBall(+b.dataset.t);C.dataset.k=''})};

/* --- 추적 (도감에서 찾으러 가기) --- */
window.trackTg=function(){if(!G.track)return null;const L=leader();let b=null,bd=1e9;for(const Z of ZONES){if(!Z.ks.includes(G.track))continue;if(Z.cave&&!GATE.open)continue;const d=Math.hypot(Z.x-L.x,Z.y-L.y);if(d<bd){bd=d;b=Z}}return b?{x:b.x,y:b.y}:null};

/* --- 포켓몬 상자 · 도감 창 --- */
let TAB='box',SEL=null;
function openPan(t){TAB=t||TAB;SEL=null;G.paused=1;$('pan').style.display='flex';drawPan()}
function closePan(){$('pan').style.display='none';G.paused=$('dlg').classList.contains('on')?1:0;buildPortraits();buildSkills()}
const expSpent=m=>{let s=m.exp||0;for(let l=1;l<m.lv;l++)s+=l*14;return s};
function card(m,on,team){return '<div class="mc'+(on?' on':'')+'" data-id="'+m.uid+'"><img src="'+face(m.key)+'"><div>'+MON[m.key].n+'</div><div class="st">'+'★'.repeat(m.iv||1)+'</div><div>Lv.'+m.lv+(team?' · 팀':'')+'</div></div>'}
function drawPan(){document.querySelectorAll('#pan .tb').forEach(b=>b.classList.toggle('on',b.dataset.t===TAB));const P=$('panB');
 if(TAB==='box'){$('panT').textContent='포켓몬';const all=[...PARTY,...BOX];all.forEach((m,i)=>{if(!m.uid)m.uid='u'+(Date.now()%1e6)+'_'+i+'_'+(R0()*1e4|0)});
  const s=all.find(m=>m.uid===SEL)||all[0];if(s)SEL=s.uid;
  let det='';if(s){const inT=PARTY.includes(s),need=s.lv*14;
   det='<div class="det"><b style="font-size:15px;color:#ffd77a">'+MON[s.key].n+'</b> <span style="color:#ffd23a">'+'★'.repeat(s.iv||1)+'</span><br>Lv.'+s.lv+' · 체력 '+Math.round(s.hp)+' / '+s.maxhp+' · 공격 '+Math.round(s.atk)+(s.swimA?' · 헤엄':s.flyA?' · 날기':'')+
   '<br><span style="font-size:11px;color:#cdb68a">별이 많을수록 능력치가 높아요 (별 1개마다 +8%)</span><br>모아 둔 경험치 <b style="color:#7fffa0">'+G.xp+'</b>'+
   '<div class="bt2 b" id="pTeam">'+(inT?'상자로 보내기':'팀에 넣기')+'</div>'+
   '<div class="bt2" id="pGive">모아 둔 경험치 주기</div>'+
   '<div class="bt2 g" id="pReset">레벨 돌려받기 (Lv.1로 · 경험치 '+expSpent(s)+' 돌려받아요)</div></div>'}
  P.innerHTML='<div style="flex:1;min-width:0;overflow:auto"><div style="color:#ffd77a;margin-bottom:4px">팀 '+PARTY.length+' / 6</div><div class="grid">'+PARTY.map(m=>card(m,m.uid===SEL,1)).join('')+'</div><div style="color:#ffd77a;margin:8px 0 4px">상자 '+BOX.length+'</div><div class="grid">'+(BOX.map(m=>card(m,m.uid===SEL)).join('')||'<span style="color:#9a8a6a">아직 없어요 · 7마리째부터 상자로 와요</span>')+'</div></div>'+det;
  P.querySelectorAll('.mc').forEach(c=>c.onclick=()=>{SEL=c.dataset.id;drawPan()});
  if(s){const tb=$('pTeam');tb.onclick=()=>{if(PARTY.includes(s)){if(PARTY.length<=1){toast('팀에 1마리는 있어야 해요');return}const i=PARTY.indexOf(s);if(G.ctrl===i)G.ctrl=-1;else if(G.ctrl>i)G.ctrl--;PARTY.splice(i,1);BOX.push(s)}else{if(PARTY.length>=6){toast('팀은 6마리까지예요');return}BOX.splice(BOX.indexOf(s),1);const L=leader();s.x=L.x+20;s.y=L.y+20;PARTY.push(s)}save();drawPan()};
   $('pGive').onclick=()=>{if(G.xp<=0){toast('모아 둔 경험치가 없어요');return}let used=0;while(G.xp>0){const need=s.lv*14-s.exp;if(G.xp>=need){G.xp-=need;used+=need;s.exp=0;s.lv++;const st=statsOf(s.lv,s.iv);s.maxhp=st.maxhp;s.atk=st.atk;s.hp=s.maxhp}else{s.exp+=G.xp;used+=G.xp;G.xp=0}}toast(MON[s.key].n+' Lv.'+s.lv+'이 됐어요');snd(880,.15,'triangle',.05,300);save();drawPan()};
   $('pReset').onclick=()=>{if(s.lv<=1&&!s.exp){toast('이미 Lv.1이에요');return}const back=expSpent(s);G.xp+=back;s.lv=1;s.exp=0;const st=statsOf(1,s.iv);s.maxhp=st.maxhp;s.atk=st.atk;s.hp=Math.min(s.hp,s.maxhp)||s.maxhp;toast('경험치 '+back+'을 돌려받았어요');save();drawPan()}}}
 else{$('panT').textContent='도감';const ks=Object.keys(MON);const n=ks.filter(k=>G.caught[k]).length;const s=SEL&&MON[SEL]?SEL:ks[0];SEL=s;
  const where=k=>{const zs=[...new Set(ZONES.filter(Z=>Z.ks.includes(k)).map(Z=>ZN[Z.z]))];if(zs.length)return zs.join(' · ');return{PIKACHU:'박사님에게 받아요',SQUIRTLE:'박사님에게 받아요',PIDGEY:'호수 섬의 알에서 나와요',ONIX:'동굴 보스'}[k]||'아직 몰라요'};
  const canGo=ZONES.some(Z=>Z.ks.includes(s));
  P.innerHTML='<div style="flex:1;min-width:0;overflow:auto"><div style="color:#ffd77a;margin-bottom:4px">잡은 포켓몬 '+n+' / '+ks.length+'</div><div class="grid">'+ks.map(k=>'<div class="mc'+(k===s?' on':'')+(G.caught[k]?'':' unk')+'" data-k="'+k+'"><img src="'+face(k)+'"><div>'+(G.caught[k]?MON[k].n:'???')+'</div></div>').join('')+'</div></div>'+
   '<div class="det"><b style="font-size:15px;color:#ffd77a">'+MON[s].n+'</b> '+(G.caught[s]?'<span style="color:#7fffa0">잡았어요</span>':'<span style="color:#ff9a7a">아직 못 잡았어요</span>')+'<br>사는 곳: <b>'+where(s)+'</b><br><span style="font-size:11px;color:#cdb68a">싸워서 피를 빨갛게 만든 뒤 공을 던져요. 피가 적을수록 잘 잡혀요.</span>'+(canGo?'<div class="bt2 b" id="dGo">찾으러 가기 (화살표가 알려 줘요)</div>':'')+'</div>';
  P.querySelectorAll('.mc').forEach(c=>c.onclick=()=>{SEL=c.dataset.k;drawPan()});
  const go=$('dGo');if(go)go.onclick=()=>{G.track=s;closePan();toast(MON[s].n+' 찾으러 가요! 노란 화살표를 따라가요')}}}
$('pan').querySelectorAll('.tb').forEach(b=>b.onpointerdown=ev=>{ev.stopPropagation();TAB=b.dataset.t;SEL=null;drawPan()});
$('panX').onpointerdown=ev=>{ev.stopPropagation();closePan()};
$('bBox').onpointerdown=ev=>{ev.stopPropagation();openPan('box')};
$('bDex').onpointerdown=ev=>{ev.stopPropagation();openPan('dex')};
/* 세계가 다 만들어진 뒤 정류장 놓기 */
const wait=setInterval(()=>{if($('load').style.display==='none'){clearInterval(wait);placeStops();for(const m of PARTY)G.caught[m.key]=1}},200);
})();
