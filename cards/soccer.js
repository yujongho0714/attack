/* 정도 카드 · 포켓몬 축구 (숨김: 배틀 로비 ?bt=1)
   모드 3개: tecmo(옆에서 보기 4대4) · fifa(위에서 보기 6대6) · coach(감독: 자동 경기, 슛 찬스에만 타이밍)
   선수는 내 카드 포켓몬(배틀과 같은 능력치), 경기장 그림은 제미나이(ui/soc/). 숫자는 SC 한곳에. */
(function(){
'use strict';
const SC={
  field:{L:110,W:60,goalHalf:6.5,goalH:2.6,img:{w:1512,h:2688,fx0:156,fx1:1355,fy0:248,fy1:2461}},
  modes:{
    tecmo:{nm:'옆에서 보기',n:4,sec:120,cam:'side'},
    fifa:{nm:'위에서 보기',n:6,sec:150,cam:'top',shoot:46},
    coach:{nm:'감독 모드',n:6,sec:120,cam:'wide',shoot:42}},
  run:{base:7.2,per:4.2,sprint:1.35,dribble:.9,accel:22},
  ball:{fric:1.25,airFric:.15,g:26,bounce:.45,pass:24,passLob:9,shot:34,shotLift:5.5,ctrl:1.25,steal:1.6},
  tackle:{reach:2.2,cd:1.1,base:.42,slide:7},
  gk:{reach:3.2,dive:5.5,save:.5},
  ai:{press:1,shootRange:38,passPress:4.5,think:.18},
  timing:{speed:1.15,good:.12,great:.05},
  winGold:10,
  sprScale:2.3
};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,len=(x,y)=>Math.hypot(x,y),rnd=(a,b)=>a+Math.random()*(b-a);
const $=s=>document.querySelector(s);
const B=()=>window.JDBattle;const P=()=>window.__P;
const PK='../poke/';

let G=null,R=null,raf=0;

/* ---------- 팀 ---------- */
function toPlayer(u,team,i,n){const spdN=clamp((u.spd-36)/36,0,1),atkN=clamp((u.atk-40)/120,0,1),defN=clamp((u.def-40)/80,0,1);
  return {u,team,i,key:u.key,n:u.n,gk:i===0,
    spd:SC.run.base+SC.run.per*spdN,shot:.55+.45*atkN,tack:.35+.65*defN,ctrl:.4+.6*clamp((u.hp-150)/500,0,1),
    x:0,y:0,vx:0,vy:0,face:team===0?2:6,anim:'idle',ft:0,fi:0,tcd:0,stun:0,slide:0,hx:0,hy:0}}
function pickTeam(units,n){const a=[...units].filter(Boolean).sort((x,y)=>y.power-x.power);const gk=[...a].sort((x,y)=>(y.def+y.hp/8)-(x.def+x.hp/8))[0];
  const rest=a.filter(u=>u!==gk);return [gk,...rest].slice(0,n)}
/* 기본 자리: 내 팀은 +x 쪽으로 공격 */
function homeSpots(n){const L=SC.field.L/2;if(n<=4)return [[-L+3,0],[-L*.45,-10],[-L*.45,10],[-L*.1,0]];
  return [[-L+3,0],[-L*.6,-14],[-L*.6,14],[-L*.3,0],[-L*.12,-16],[-L*.12,16]]}

/* ---------- 시작 ---------- */
async function open(opts){if(G)return;const M=SC.modes[opts.mode]||SC.modes.tecmo;
  await Promise.all([B()._loadData(),loadThree()]);
  const meU=pickTeam(opts.me,M.n),foeU=pickTeam(opts.foe,M.n);
  G={mode:opts.mode,M,t:0,left:M.sec,score:[0,0],pl:[],ball:{x:0,y:0,z:0,vx:0,vy:0,vz:0,own:null,last:null,lt:0},ctrl:null,input:{x:0,y:0,pass:0,shoot:0,sw:0},
     state:'kick',st:1.2,kickTeam:0,over:false,foeName:opts.foeName||'연습 상대',meName:opts.meName||'나',onEnd:opts.onEnd,stat:{shots:[0,0],saves:[0,0],steals:[0,0],passes:[0,0]},ev:[],think:0,slow:1,timing:null,msg:null};
  const hs=homeSpots(M.n);
  meU.forEach((u,i)=>{const p=toPlayer(u,0,i);p.hx=hs[i][0];p.hy=hs[i][1];G.pl.push(p)});
  foeU.forEach((u,i)=>{const p=toPlayer(u,1,i);p.hx=-hs[i][0];p.hy=-hs[i][1];G.pl.push(p)});
  buildUI();await R3.init();
  await Promise.all(G.pl.map(async p=>{p.spr=await B()._sprite(p.key);R3.add(p)}));
  kickoff(0);G.last=performance.now();loop()}

function kickoff(team){const b=G.ball;b.x=0;b.y=0;b.z=0;b.vx=b.vy=b.vz=0;b.own=null;
  for(const p of G.pl){p.x=p.hx;p.y=p.hy;p.vx=p.vy=0;p.stun=0;p.slide=0;p.anim='idle'}
  const k=G.pl.filter(p=>p.team===team&&!p.gk).sort((a,c)=>Math.abs(a.x)-Math.abs(c.x))[0];k.x=team===0?-1.2:1.2;k.y=0;
  G.state='kick';G.st=1.4;G.kickTeam=team;if(team===0)G.ctrl=k;else G.ctrl=nearestMine();
  banner(G.t<1?'킥오프!':'다시 시작')}

/* ---------- 입력 ---------- */
function buildUI(){css();const d=document.createElement('div');d.id='soc';
  const coach=G.mode==='coach';
  d.innerHTML=`<div class="sTop"><span class="nm me">${esc(G.meName)}</span><b id="sScore">0 : 0</b><span class="nm foe">${esc(G.foeName)}</span><i id="sClock">2:00</i></div>
  <div class="sFld" id="sFld"><canvas class="ov" id="sOv"></canvas><div class="sBan" id="sBan"></div><div class="sTim" id="sTim" hidden><div class="bar"><i id="sTimK"></i><em></em></div><p>지금 누르면 슛!</p></div></div>
  ${coach?`<div class="sCtl coach"><p class="tip">감독 모드: 선수들이 알아서 뛰어요. 슛 찬스가 오면 막대가 가운데 올 때 눌러요!</p><button class="sBtn big" id="sTap"><span>슛!</span></button></div>`:
  `<div class="sCtl"><div class="joy" id="sJoy"><i id="sKnob"></i></div><div class="btns"><button class="sBtn" id="sPass"><span>패스</span><small>수비: 바꾸기</small></button><button class="sBtn red" id="sShoot"><span>슛</span><small>수비: 태클</small></button></div></div>`}
  <button class="sX" id="sX">그만하기</button><div class="sRes" id="sRes"></div>`;
  document.body.append(d);
  $('#sX').onclick=()=>{if(G&&!G.over){const b=$('#sX');if(!b.dataset.ok){b.dataset.ok=1;b.textContent='한 번 더 누르면 나가요';setTimeout(()=>{b.dataset.ok='';b.textContent='그만하기'},2500);return}}close()};
  if(coach){$('#sTap').onpointerdown=e=>{e.preventDefault();G.input.shoot=1}}
  else{const J=$('#sJoy'),K=$('#sKnob');let id=null,cx=0,cy=0;
    const mv=e=>{if(e.pointerId!==id)return;const r=J.getBoundingClientRect();let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const m=r.width*.38,l=len(dx,dy);if(l>m){dx*=m/l;dy*=m/l}K.style.transform=`translate(${dx}px,${dy}px)`;cx=dx/m;cy=dy/m;setJoy(cx,cy)};
    J.onpointerdown=e=>{e.preventDefault();id=e.pointerId;J.setPointerCapture(id);mv(e)};J.onpointermove=mv;
    J.onpointerup=J.onpointercancel=e=>{if(e.pointerId!==id)return;id=null;K.style.transform='';setJoy(0,0)};
    const hold=(el,k)=>{el.onpointerdown=e=>{e.preventDefault();G.input[k]=1;G.input[k+'T']=performance.now();el.classList.add('on')};el.onpointerup=el.onpointercancel=el.onpointerleave=()=>{if(G.input[k]===1)G.input[k]=2;el.classList.remove('on')}};
    hold($('#sPass'),'pass');hold($('#sShoot'),'shoot')}
  window.addEventListener('keydown',key);window.addEventListener('keyup',key)}
const KEYS={};function key(e){if(!G)return;KEYS[e.key]=e.type==='keydown';const x=(KEYS.ArrowRight?1:0)-(KEYS.ArrowLeft?1:0),y=(KEYS.ArrowDown?1:0)-(KEYS.ArrowUp?1:0);setJoy(x,y);
  if(e.type==='keydown'&&!e.repeat){if(e.key==='z')G.input.pass=1;if(e.key==='x')G.input.shoot=1}if(e.type==='keyup'){if(e.key==='z'&&G.input.pass===1)G.input.pass=2;if(e.key==='x'&&G.input.shoot===1)G.input.shoot=2}}
/* 화면 방향 → 경기장 방향 (카메라마다 다름) */
function setJoy(sx,sy){const cam=G.M.cam;let x,y;if(cam==='top'){x=-sy;y=sx}else{x=sx;y=sy}G.input.x=x;G.input.y=y}

/* ---------- 경기 ---------- */
function loop(){raf=requestAnimationFrame(loop);if(!G)return;const now=performance.now();let dt=Math.min(.05,(now-G.last)/1000);G.last=now;
  step(dt*G.slow);R3.render(dt);hud()}
function step(dt){if(G.over)return;G.t+=dt;
  if(G.timing){timingStep(dt);return}
  if(G.state==='kick'){G.st-=dt;if(G.st<=0){G.state='play';const k=G.pl.filter(p=>p.team===G.kickTeam&&!p.gk).sort((a,c)=>Math.abs(a.x)-Math.abs(c.x))[0];G.ball.own=k}else{animAll(dt);return}}
  if(G.state==='goal'){G.st-=dt;moveBall(dt);animAll(dt);if(G.st<=0)kickoff(G.lastGoal===0?1:0);return}
  if(G.state==='play'){G.left-=dt;if(G.left<=0){G.left=0;return end()}}
  const b=G.ball;
  /* 조종 선수 바꾸기: 우리 공이 아니면 공에 가장 가까운 선수 */
  if(G.mode!=='coach'){if(b.own&&b.own.team===0)G.ctrl=b.own;else if(!G.ctrl||G.input.pass===1&&!(b.own&&b.own.team===0)){G.ctrl=nearestMine(G.ctrl);G.input.pass=0}
    else if(!b.own&&G.ctrl&&dist2(G.ctrl,b)>16*16)G.ctrl=nearestMine()}
  G.think-=dt;const think=G.think<=0;if(think)G.think=SC.ai.think;
  for(const p of G.pl){if(p.stun>0){p.stun-=dt;p.vx*=.9;p.vy*=.9;p.x+=p.vx*dt;p.y+=p.vy*dt;continue}
    if(p.slide>0){p.slide-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.93;p.vy*=.93;trySteal(p,1.3);continue}
    p.tcd=Math.max(0,p.tcd-dt);
    if(p===G.ctrl&&G.mode!=='coach')human(p,dt);else ai(p,dt,think);
    p.x=clamp(p.x,-SC.field.L/2-2,SC.field.L/2+2);p.y=clamp(p.y,-SC.field.W/2-1,SC.field.W/2+1)}
  sep();
  moveBall(dt);
  /* 공 줍기 */
  if(!b.own&&b.z<1.6){let best=null,bd=1e9;for(const p of G.pl){if(p.stun>0)continue;const d=dist2(p,b);if(d<SC.ball.ctrl*SC.ball.ctrl&&d<bd&&!(b.last===p&&G.t-b.lt<.25)){bd=d;best=p}}
    if(best){if(best.gk||len(b.vx,b.vy)<22||Math.random()<.5+best.ctrl*.4){b.own=best;b.vx=b.vy=b.vz=0;if(best.gk&&len(b.vx,b.vy)>8)sfx('og11_thud',.4)}else{b.vx*=.5;b.vy*=.5}}}
  animAll(dt);
  for(const e of G.ev.splice(0))e()}

function human(p,dt){const I=G.input,b=G.ball;const has=b.own===p;
  let ix=I.x,iy=I.y;const m=len(ix,iy);const sp=p.spd*(has?SC.run.dribble:1);
  if(m>.15){p.vx+=(ix/m*sp*Math.min(1,m*1.3)-p.vx)*Math.min(1,dt*10);p.vy+=(iy/m*sp*Math.min(1,m*1.3)-p.vy)*Math.min(1,dt*10)}else{p.vx*=.8;p.vy*=.8}
  p.x+=p.vx*dt;p.y+=p.vy*dt;
  if(has){if(I.pass===1){I.pass=0;doPass(p,m>.2?{x:ix,y:iy}:null)}else if(I.shoot===2||(I.shoot===1&&performance.now()-I.shootT>420)){const hold=clamp((performance.now()-I.shootT)/420,0,1);I.shoot=0;doShoot(p,.7+.3*hold,iy)}}
  else{if(I.shoot===1){I.shoot=0;if(p.tcd<=0){p.tcd=SC.tackle.cd;const dx=b.x-p.x,dy=b.y-p.y,l=len(dx,dy)||1;p.vx=dx/l*SC.tackle.slide*1.6;p.vy=dy/l*SC.tackle.slide*1.6;p.slide=.4;p.anim='attack';p.fi=0;sfx('kh_1',.3)}}
    if(I.pass===2)I.pass=0;if(I.shoot===2)I.shoot=0}}

function ai(p,dt,think){const b=G.ball,me=p.team,dir=me===0?1:-1,L=SC.field.L/2;let tx=p.hx,ty=p.hy,spd=p.spd*.85;
  const mine=b.own&&b.own.team===me,theirs=b.own&&b.own.team!==me;
  if(p.gk&&b.own===p){p.hold=(p.hold||0)+dt;p.vx*=.8;p.vy*=.8;if(p.hold>.9){p.hold=0;doPass(p,{x:dir,y:0})}return}
  if(p.gk){p.hold=0;tx=-dir*(L-2.5)+dir*clamp(Math.abs(b.x-(-dir*L))*.06,0,3);ty=clamp(b.y*.35,-SC.field.goalHalf+1,SC.field.goalHalf-1);
    if(!b.own&&b.z<2.6&&Math.sign(b.vx)===-dir&&Math.abs(b.x-(-dir*L))<22){ty=clamp(predictY(b,-dir*(L-2)),-SC.field.goalHalf-1,SC.field.goalHalf+1);spd=p.spd*1.4}
    if(!b.own&&dist2(p,b)<12*12&&Math.abs(b.x-(-dir*L))<14&&len(b.vx,b.vy)<10){tx=b.x;ty=b.y;spd=p.spd}}
  else if(b.own===p){/* 몰고 가기: 골 쪽으로, 앞을 막으면 옆으로 비켜 감 */const gx=dir*L;tx=gx;ty=clamp(p.y*.7,-10,10);spd=p.spd*SC.run.dribble;
    const blk=G.pl.filter(o=>o.team!==me&&!o.gk&&(o.x-p.x)*dir>0&&(o.x-p.x)*dir<7&&Math.abs(o.y-p.y)<3.2)[0];if(blk){ty=p.y+(p.y>blk.y?7:-7);tx=p.x+dir*4}
    if(think){const dG=len(gx-p.x,p.y);const near=G.pl.filter(o=>o.team!==me&&dist2(o,p)<SC.ai.passPress*SC.ai.passPress).length;
      if(dG<(G.M.shoot||SC.ai.shootRange)&&(dG<26||Math.random()<.25)){if(G.mode==='coach'&&me===0&&!G.timing&&!G.noTiming)return startTiming(p);return doShoot(p,.85+Math.random()*.15,(Math.random()-.5)*1.6)}
      if(near&&Math.random()<.22)return doPass(p,{x:dir,y:0})}}
  else if(mine){/* 빈 곳으로 */tx=clamp(b.x+dir*(8+p.i*3),-L+6,L-4);ty=p.hy*1.1+(p.i%2?4:-4)}
  else{/* 수비: 가장 가까운 2명은 공으로 */const chasers=G.pl.filter(o=>o.team===me&&!o.gk).sort((a,c)=>dist2(a,b)-dist2(c,b));
    if(chasers[0]===p||(chasers[1]===p&&theirs)){tx=b.x;ty=b.y;spd=p.spd*(chasers[0]===p?1:.8);
      if(theirs&&p.tcd<=0&&dist2(p,b)<SC.tackle.reach*SC.tackle.reach&&Math.random()<.04+p.tack*.05){p.tcd=SC.tackle.cd;trySteal(p,1)}}
    else{tx=p.hx*.7+b.x*.3-dir*6;ty=p.hy*.8+b.y*.2}}
  const dx=tx-p.x,dy=ty-p.y,l=len(dx,dy);if(l>.6){const s=Math.min(spd,l*4);p.vx+=(dx/l*s-p.vx)*Math.min(1,dt*6);p.vy+=(dy/l*s-p.vy)*Math.min(1,dt*6)}else{p.vx*=.8;p.vy*=.8}
  p.x+=p.vx*dt;p.y+=p.vy*dt}
function predictY(b,gx){if(!b.vx)return b.y;const t=(gx-b.x)/b.vx;return t>0?b.y+b.vy*t:b.y}

function trySteal(p,k){const b=G.ball,o=b.own;if(!o||o.team===p.team||o.gk)return;if(dist2(p,o)>SC.tackle.reach*SC.tackle.reach)return;
  const ch=SC.tackle.base*k*(p.tack/(p.tack+o.ctrl*.8));if(Math.random()<ch){G.stat.steals[p.team]++;b.own=null;b.last=o;b.lt=G.t;b.vx=(b.x-o.x)*2+p.vx*.6+rnd(-3,3);b.vy=(b.y-o.y)*2+p.vy*.6+rnd(-3,3);o.stun=.55;o.anim='hurt';o.fi=0;sfx('k2_h2',.45);R3.burst(b.x,b.y,'#fff')}
  else if(k>1){p.stun=.45}}
function sep(){const A=G.pl;for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],c=A[j],dx=c.x-a.x,dy=c.y-a.y,d=len(dx,dy);if(d<1.4&&d>0){const k=(1.4-d)/2;a.x-=dx/d*k;a.y-=dy/d*k;c.x+=dx/d*k;c.y+=dy/d*k}}}

function doPass(p,want){const mates=G.pl.filter(o=>o.team===p.team&&o!==p&&!o.gk);if(!mates.length)return;const dir=p.team===0?1:-1;
  let best=null,bs=-1e9;for(const o of mates){const dx=o.x-p.x,dy=o.y-p.y,d=len(dx,dy);let s=dx*dir*.6-Math.abs(d-16)*.4;
    for(const e of G.pl){if(e.team===p.team)continue;const t=clamp(((e.x-p.x)*dx+(e.y-p.y)*dy)/(d*d),0,1);const cx=p.x+dx*t,cy=p.y+dy*t;if(len(e.x-cx,e.y-cy)<2.2)s-=14}
    if(want){const wl=len(want.x,want.y)||1;s+=((dx*want.x+dy*want.y)/(d*wl))*30}if(s>bs){bs=s;best=o}}
  const b=G.ball,o=best,lead=.35,tx=o.x+o.vx*lead,ty=o.y+o.vy*lead,dx=tx-p.x,dy=ty-p.y,d=len(dx,dy)||1;
  G.stat.passes[p.team]++;const sp=clamp(d*1.7,12,SC.ball.pass);const lob=d>22;b.own=null;b.last=p;b.lt=G.t;b.vx=dx/d*sp;b.vy=dy/d*sp;b.vz=lob?SC.ball.passLob:0;
  p.anim='attack';p.fi=0;sfx('k2_h1',.3);if(p.team===0&&G.mode!=='coach')G.ctrl=o}
function doShoot(p,pow,aim){const b=G.ball,dir=p.team===0?1:-1,gx=dir*SC.field.L/2;const gh=SC.field.goalHalf;
  const err=(1-p.shot)*rnd(-4,4)*(2-pow);const ty=clamp((aim||0)*gh*.9,-gh*1.2,gh*1.2)+err;const dx=gx-p.x,dy=ty-p.y,d=len(dx,dy)||1;
  const sp=SC.ball.shot*(.7+.3*p.shot)*pow;b.own=null;b.last=p;b.lt=G.t;b.vx=dx/d*sp;b.vy=dy/d*sp;b.vz=SC.ball.shotLift*(rnd(.3,1))*pow;b.shotBy=p.team;b.shotT=G.t;G.stat.shots[p.team]++;
  p.anim='attack';p.fi=0;sfx('kh_3',.55);sfx('el_cast2',.25);G.shake=.15;R3.burst(p.x,p.y,'#ffe08a')}

function moveBall(dt){const b=G.ball;if(b.own){const o=b.own,a=Math.atan2(o.vy,o.vx||(o.team===0?1:-1)*.01),sp=len(o.vx,o.vy);const off=sp>1?.9:.6;b.x=o.x+Math.cos(a)*off;b.y=o.y+Math.sin(a)*off;b.z=0;b.vx=o.vx;b.vy=o.vy;b.rot=(b.rot||0)+sp*dt*.8;return}
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.rot=(b.rot||0)+len(b.vx,b.vy)*dt*.8;
  if(b.z>0){b.vz-=SC.ball.g*dt;const f=1-SC.ball.airFric*dt;b.vx*=f;b.vy*=f}
  if(b.z<=0){b.z=0;if(b.vz<-3){b.vz=-b.vz*SC.ball.bounce;sfx('land',.12)}else b.vz=0;const f=Math.max(0,1-SC.ball.fric*dt);b.vx*=f;b.vy*=f}
  const L=SC.field.L/2,W=SC.field.W/2,gh=SC.field.goalHalf;
  /* 골 */
  if(G.state==='play'&&Math.abs(b.x)>=L){if(Math.abs(b.y)<gh&&b.z<SC.field.goalH){const team=b.x>0?0:1;return goal(team)}
    /* 골키퍼 반대: 골라인 밖 → 골킥처럼 키퍼에게 */const t=b.x>0?1:0;const gk=G.pl.find(p=>p.team===t&&p.gk);b.vx=b.vy=b.vz=0;b.x=Math.sign(b.x)*(L-3);b.y=0;b.own=gk;gk.x=b.x;gk.y=0;banner('골킥');return}
  if(Math.abs(b.y)>W){b.y=Math.sign(b.y)*W;b.vy=-b.vy*.5;b.vx*=.7}
  /* 골키퍼 막기 */
  if(G.state==='play'&&b.shotBy!=null&&!b.own){const t=b.shotBy===0?1:0;const gk=G.pl.find(p=>p.team===t&&p.gk);if(gk&&gk.stun<=0&&dist2(gk,b)<SC.gk.reach*SC.gk.reach&&b.z<SC.field.goalH+.6){
      const sp=len(b.vx,b.vy);const ch=SC.gk.save*(gk.tack*.6+.5)*(30/(sp+6))*(G.mode==='coach'&&b.shotBy===0?(G.lastTiming||1):1);b.shotBy=null;
      if(Math.random()<ch){G.stat.saves[gk.team]++;b.vx=0;b.vy=0;b.vz=0;b.own=gk;gk.anim='attack';gk.fi=0;sfx('og11_thud',.5);banner('막았다!',600);gk.hold=0}
      else{b.vx*=.85;b.vy+=rnd(-4,4);gk.stun=.5}}}}
function goal(team){G.score[team]++;G.lastGoal=team;G.state='goal';G.st=2.4;G.shake=.5;const b=G.ball;b.vx*=.15;b.vy*=.15;b.shotBy=null;
  banner(team===0?'골!!':'실점',1600);sfx(team===0?'el_win':'el_lose',.5);sfx('explosion',.35);R3.burst(b.x,b.y,'#ffd54a',2)}

function nearestMine(cur){const b=G.ball;const L=G.pl.filter(p=>p.team===0&&!p.gk&&p!==cur);if(!L.length)return cur;return L.sort((a,c)=>dist2(a,b)-dist2(c,b))[0]}
function dist2(a,b){const dx=a.x-b.x,dy=a.y-b.y;return dx*dx+dy*dy}

/* ---------- 감독 모드: 슛 타이밍 ---------- */
function startTiming(p){G.timing={p,t:0,dir:1,k:0};G.slow=.12;$('#sTim').hidden=false;G.input.shoot=0;banner('슛 찬스!',700);sfx('el_ding1',.5)}
function timingStep(dt){const T=G.timing;const rdt=dt/G.slow;T.k+=T.dir*rdt*SC.timing.speed;if(T.k>1){T.k=1;T.dir=-1}if(T.k<0){T.k=0;T.dir=1}T.t+=rdt;
  const kn=$('#sTimK');if(kn)kn.style.left=(T.k*100)+'%';
  if(G.input.shoot===1||T.t>3.2){G.input.shoot=0;const off=Math.abs(T.k-.5);const q=T.t>3.2?.25:off<SC.timing.great?1.25:off<SC.timing.good?1:off<.25?.75:.45;G.lastTiming=1/q;
    banner(q>=1.25?'완벽!':q>=1?'좋아!':q>=.75?'아까워':'빗나감...',700);$('#sTim').hidden=true;G.slow=1;const p=T.p;G.timing=null;doShoot(p,clamp(.6+.4*q,.6,1),(Math.random()-.5)*(q>=1?1.6:.6));if(q<.6){G.ball.vy+=rnd(-9,9)}}}

/* ---------- 끝 ---------- */
function end(){if(G.over)return;G.over=true;const [a,c]=G.score;const res=a>c?'win':a<c?'lose':'draw';const rw=[];
  if(res==='win'){try{const S=P().S(),today=P().today();if(S.btGoldDay!==today){S.btGoldDay=today;S.btGoldN=0}const lim=(B().BT||{}).goalWinLimit||(B().BT||{}).goldWinLimit||5;
    if((S.btGoldN||0)<lim){S.btGoldN=(S.btGoldN||0)+1;P().addGold(SC.winGold);rw.push(`카드 골드 +${SC.winGold}`)}else rw.push('오늘 골드 보상은 다 받았어요');P().save&&P().save(true)}catch(e){}}
  sfx(res==='win'?'el_win':res==='lose'?'el_lose':'el_ding1',.6);
  const R0=$('#sRes');R0.innerHTML=`<div class="box"><h2>${res==='win'?'승리!':res==='lose'?'패배':'무승부'}</h2><p class="sc">${a} : ${c}</p>${rw.map(x=>`<span class="rw">${esc(x)}</span>`).join('')}<div class="row"><button class="gbtn" id="sAgain">한 판 더</button><button class="gbtn" id="sOut">나가기</button></div></div>`;R0.classList.add('on');
  $('#sAgain').onclick=()=>{const o=G.reopen;close();o&&o()};$('#sOut').onclick=()=>close();
  try{G.onEnd&&G.onEnd(res,G.score)}catch(e){}}
function close(){cancelAnimationFrame(raf);window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);try{R3.dispose()}catch(e){}const d=$('#soc');d&&d.remove();G=null}

/* ---------- 그림 (three.js) ---------- */
function loadThree(){if(window.THREE)return Promise.resolve();return new Promise((ok,no)=>{const s=document.createElement('script');s.src=PK+'lib/three.min.js';s.onload=ok;s.onerror=no;document.head.append(s)})}
const R3={async init(){const T=window.THREE;const host=$('#sFld');this.host=host;const r=new T.WebGLRenderer({antialias:false,alpha:false});r.setPixelRatio(Math.min(2,devicePixelRatio||1));host.prepend(r.domElement);r.domElement.className='gl';this.r=r;
    const sc=new T.Scene();sc.background=new T.Color(0x3d6b3a);this.sc=sc;sc.add(new T.AmbientLight(0xffffff,1));
    this.cam=new T.PerspectiveCamera(34,1,1,600);
    const F=SC.field,I=F.img,ppu=(I.fx1-I.fx0)/F.W;const pw=I.w/ppu,pl=I.h/((I.fy1-I.fy0)/F.L);
    const tx=await new Promise(ok=>new T.TextureLoader().load('ui/soc/pitch_a01.webp',t=>{t.magFilter=T.NearestFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;ok(t)},null,()=>ok(null)));
    const g=new T.PlaneGeometry(pw,pl);const m=new T.Mesh(g,new T.MeshBasicMaterial({map:tx,color:tx?0xffffff:0x3f8f3a}));
    m.matrixAutoUpdate=false;const mx=new T.Matrix4();mx.makeBasis(new T.Vector3(0,0,1),new T.Vector3(1,0,0),new T.Vector3(0,1,0));
    const cyImg=((I.fy0+I.fy1)/2-I.h/2)/((I.fy1-I.fy0)/F.L),cxImg=((I.fx0+I.fx1)/2-I.w/2)/ppu;mx.setPosition(cyImg,0,-cxImg);m.matrix.copy(mx);sc.add(m);
    /* 그림자 텍스처 */const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');const gr=x.createRadialGradient(16,16,2,16,16,15);gr.addColorStop(0,'rgba(0,0,0,.45)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,32,32);this.shTex=new T.CanvasTexture(c);
    const ld=u=>new Promise(ok=>new T.TextureLoader().load(u,t=>{t.magFilter=T.NearestFilter;t.minFilter=T.NearestFilter;ok(t)},null,()=>ok(null)));
    const [bt,gs,st]=await Promise.all([ld('ui/soc/ball_a01.png'),ld('ui/soc/goalside_a01.png'),ld('ui/soc/star_a01.png')]);this.starTex=st;
    if(bt){bt.repeat.set(1/4,1)}this.ball=this.mkSprite(bt,1.05);this.ballSh=this.mkShadow(1.2);
    /* 옆에서 보는 카메라에서는 골대 그림을 세워 둠 */
    this.goals=[];if(gs&&G.M.cam!=='top'){for(const sd of [-1,1]){const g=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:gs,transparent:true,alphaTest:.3,side:T.DoubleSide}));const hh=SC.field.goalH*1.5,ww=hh*gs.image.width/gs.image.height;g.scale.set(sd>0?-ww:ww,hh,1);g.position.set(sd*(SC.field.L/2+ww*.3),hh*.45,0);g.rotation.y=0;this.sc.add(g);this.goals.push(g)}}
    this.ov=$('#sOv');this.oc=this.ov.getContext('2d');this.objs=new Map();this.fx=[];
    this.resize();this._rs=()=>this.resize();window.addEventListener('resize',this._rs)},
  mkShadow(s){const T=window.THREE;const m=new T.Mesh(new T.PlaneGeometry(s,s*.7),new T.MeshBasicMaterial({map:this.shTex,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.02;this.sc.add(m);return m},
  mkSprite(tex,s){const T=window.THREE;const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.4,color:tex?0xffffff:0xf4f4f4}));m.scale.set(s,s,1);this.sc.add(m);return m},
  resize(){const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;this.W=w;this.H=h;this.r.setSize(w,h);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();this.ov.width=w*2;this.ov.height=h*2;this.ov.style.width=w+'px';this.ov.style.height=h+'px'},
  add(p){const T=window.THREE;const o={p,tex:{},sh:this.mkShadow(1.8),ring:null};
    const rg=new T.Mesh(new T.RingGeometry(.85,1.05,24),new T.MeshBasicMaterial({color:p.team===0?0x4fc3ff:0xff5a4a,transparent:true,opacity:.85,depthWrite:false}));rg.rotation.x=-Math.PI/2;rg.position.y=.03;this.sc.add(rg);o.ring=rg;
    o.m=this.mkSprite(null,2);this.objs.set(p,o)},
  texFor(o,a){const T=window.THREE;if(!a)return null;if(o.tex[a.f])return o.tex[a.f];const t=new T.Texture(a.im);t.magFilter=T.NearestFilter;t.minFilter=T.NearestFilter;t.needsUpdate=true;t.repeat.set(1/a.cols,1/a.rows);o.tex[a.f]=t;return t},
  burst(x,y,col,k){if(!this.starTex)return;const T=window.THREE;const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:this.starTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));m.position.set(x,1,y);this.sc.add(m);this.fx.push({m,t:0,k:k||1})},
  render(dt){if(!this.r||!G)return;const T=window.THREE;const b=G.ball;const cam=G.M.cam;
    /* 카메라: 공을 따라감 */
    G.cx=G.cx==null?b.x:G.cx+(b.x-G.cx)*Math.min(1,dt*3);G.cy=G.cy==null?b.y:G.cy+(b.y-G.cy)*Math.min(1,dt*3);
    const sh=G.shake>0?(G.shake-=dt,(Math.random()-.5)*G.shake*2):0;const L=SC.field.L/2;
    if(cam==='top'){const fx=clamp(G.cx,-L+14,L-14);this.cam.fov=40;this.cam.position.set(fx-30,46,G.cy*.3+sh);this.cam.lookAt(fx+4,0,G.cy*.3);this.cam.up.set(1,0,0)}
    else{const wide=cam==='wide';const fx=clamp(G.cx,-L+(wide?22:16),L-(wide?22:16));this.cam.fov=wide?30:26;const d=wide?92:70;this.cam.up.set(0,1,0);this.cam.position.set(fx+sh,d*.62,d*.84+4);this.cam.lookAt(fx,0,2)}
    this.cam.updateProjectionMatrix();
    /* 선수 */
    for(const [p,o] of this.objs){const A=p.spr||{};const st=p.stun>0?'hurt':(p.anim==='attack'&&A.attack?'attack':(len(p.vx,p.vy)>.8?'walk':'idle'));const a=A[st]||A.walk||A.idle;
      o.m.position.set(p.x,0,p.y);o.sh.position.set(p.x,.02,p.y);o.ring.position.set(p.x,.03,p.y);o.ring.visible=(p===G.ctrl&&G.mode!=='coach')||p.gk;o.ring.material.opacity=p===G.ctrl?.95:.4;
      if(!a){o.m.visible=false;continue}o.m.visible=true;const t=this.texFor(o,a);if(o.m.material.map!==t){o.m.material.map=t;o.m.material.color.set(0xffffff);o.m.material.needsUpdate=true}
      /* 방향(8방향 줄): 화면 기준 */
      const vx=p.vx,vy=p.vy;if(len(vx,vy)>.6){const s=this.toScreenDir(vx,vy);p.face=s}const row=Math.min(a.rows-1,a.rows>=8?p.face:0);
      p.ft+=dt;const fr=(a.d&&a.d.length)?a.d:null;const spf=(st==='walk'?.07:.1);if(p.ft>spf){p.ft=0;p.fi++;if(st==='attack'&&p.fi>=a.cols){p.anim='idle';p.fi=0}}
      const col=p.fi%a.cols;t.offset.set(col/a.cols,1-(row+1)/a.rows);
      const hh=SC.sprScale*(a.h/32)*1.1*(p.u.size||1);const ww=hh*a.w/a.h;o.m.scale.set(ww,hh,1);const top=a.top||.2,bot=a.bot||.8;
      o.m.position.y=hh*(bot-.5);
      o.m.quaternion.copy(this.cam.quaternion)}
    /* 공 */
    this.ball.position.set(b.x,.5+b.z,b.y);this.ball.quaternion.copy(this.cam.quaternion);if(this.ball.material.map)this.ball.material.map.offset.set((Math.floor((b.rot||0)*2)%4)/4,0);this.ballSh.position.set(b.x,.03,b.y);const k=1/(1+b.z*.15);this.ballSh.scale.set(k,k,1);
    this.r.render(this.sc,this.cam);this.draw2d(dt)},
  toScreenDir(vx,vy){/* 경기장 속도 → 화면 방향 줄 (PMD: 0 아래,1 오른아래,2 오른,3 오른위,4 위,5 왼위,6 왼,7 왼아래) */
    const cam=G.M.cam;let sx,sy;if(cam==='top'){sx=vy;sy=-vx}else{sx=vx;sy=vy}const a=Math.atan2(sy,sx);const k=Math.round(a/(Math.PI/4));return [2,1,0,7,6,5,4,3][(k+8)%8]},
  scr(x,y,z){const v=new window.THREE.Vector3(x,y,z).project(this.cam);return {x:(v.x+1)/2*this.W,y:(1-v.y)/2*this.H,vis:v.z<1}},
  draw2d(dt){const c=this.oc;c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,this.W,this.H);c.imageSmoothingEnabled=false;
    for(const [p,o] of this.objs){if(!(p===G.ctrl&&G.mode!=='coach')&&!(G.ball.own===p))continue;const s=this.scr(p.x,(o.m.scale.y||2)+.4,p.y);
      c.fillStyle=p.team===0?'#ffe08a':'#ff8a7a';c.strokeStyle='#120c18';c.lineWidth=2;c.beginPath();c.moveTo(s.x-6,s.y-9);c.lineTo(s.x+6,s.y-9);c.lineTo(s.x,s.y-2);c.closePath();c.stroke();c.fill()}
    for(const f of this.fx){f.t+=dt;const q=f.t/.5;const sc=(1.5+q*3)*f.k;f.m.scale.set(sc,sc,1);f.m.quaternion.copy(this.cam.quaternion);f.m.material.opacity=Math.max(0,1-q);if(q>=1){this.sc.remove(f.m);f.m.geometry.dispose();f.m.material.dispose()}}
    this.fx=this.fx.filter(f=>f.t<.5)},
  dispose(){window.removeEventListener('resize',this._rs);try{this.sc.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose()}})}catch(e){}try{this.r.dispose();this.r.domElement.remove()}catch(e){}this.r=null;this.objs=new Map()}};

function animAll(dt){}
/* ---------- 화면 ---------- */
function hud(){if(!G)return;const s=$('#sScore');if(s)s.textContent=`${G.score[0]} : ${G.score[1]}`;const c=$('#sClock');if(c){const l=Math.ceil(G.left);c.textContent=`${Math.floor(l/60)}:${String(l%60).padStart(2,'0')}`}
  const has=G.ball.own&&G.ball.own.team===0;const pb=$('#sPass small'),sb=$('#sShoot small');if(pb){$('#sPass span').textContent=has?'패스':'바꾸기';$('#sShoot span').textContent=has?'슛':'태클';pb.textContent='';sb.textContent=''}}
function banner(t,ms){const b=$('#sBan');if(!b)return;b.textContent=t;b.classList.remove('on');void b.offsetWidth;b.classList.add('on');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('on'),ms||1000)}
function sfx(k,v){try{P().play&&P().play(k,v)}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function css(){if($('#socCss'))return;const s=document.createElement('style');s.id='socCss';s.textContent=`
#soc{position:fixed;inset:0;z-index:80;background:#140f0a;display:grid;grid-template-rows:auto 1fr auto;user-select:none;-webkit-user-select:none;touch-action:none;font-family:'Black Han Sans',sans-serif}
#soc .sTop{position:relative;z-index:5;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:8px 10px 10px;background:url(ui/bt/top.png) center/100% 100% no-repeat;image-rendering:pixelated;color:#f4dca0;aspect-ratio:200/25;max-height:64px}
#soc .sTop .nm{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 0 #2a1606}#soc .sTop .nm.foe{text-align:right}
#soc .sTop b{font-size:22px;color:#ffe9a8;text-shadow:0 2px 0 #2a1606,1px 0 #2a1606,-1px 0 #2a1606}
#soc .sTop i{position:absolute;left:50%;bottom:-14px;transform:translateX(-50%);font-style:normal;font-size:12px;color:#ffe9a8;background:#2a1a0c;padding:1px 8px;box-shadow:0 0 0 2px #6b4a22}
#soc .sFld{position:relative;overflow:hidden}#soc .sFld canvas{position:absolute;inset:0;width:100%;height:100%}#soc .sFld canvas.ov{pointer-events:none;z-index:2}
#soc .sBan{position:absolute;left:50%;top:28%;transform:translate(-50%,-50%) scale(.6);opacity:0;z-index:4;font-size:clamp(34px,11vw,64px);color:#ffe9a8;text-shadow:0 4px 0 #5a2e08,3px 0 #5a2e08,-3px 0 #5a2e08,0 -3px #5a2e08,0 7px 0 #2a1404;white-space:nowrap;pointer-events:none;transition:transform .15s steps(3),opacity .15s}
#soc .sBan.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
#soc .sTim{position:absolute;left:8%;right:8%;bottom:14%;z-index:5;text-align:center;color:#ffe9a8;text-shadow:0 2px 0 #2a1404}
#soc .sTim .bar{position:relative;height:22px;background:#2a1a0c;box-shadow:0 0 0 3px #6b4a22,0 0 0 5px #120a04}#soc .sTim .bar em{position:absolute;left:38%;width:24%;top:0;bottom:0;background:#3f8f3a;box-shadow:inset 0 0 0 2px #8be07a}#soc .sTim .bar em::after{content:'';position:absolute;left:40%;width:20%;top:0;bottom:0;background:#ffd54a}
#soc .sTim .bar i{position:absolute;top:-6px;bottom:-6px;width:6px;margin-left:-3px;background:#fff;box-shadow:0 0 0 2px #120a04;z-index:2}#soc .sTim p{margin:8px 0 0;font-size:18px}
#soc .sCtl{display:flex;align-items:center;justify-content:space-between;padding:10px 16px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(#3a2410 0 2px,#2a1a0c 2px)}
#soc .sCtl.coach{flex-direction:column;gap:8px}#soc .sCtl .tip{margin:0;color:#f3dca0;font:13px 'Do Hyeon',sans-serif;text-align:center}
#soc .joy{position:relative;width:118px;height:118px;border-radius:50%;background:radial-gradient(#2a1a0c 55%,#3a2410 56%);box-shadow:inset 0 0 0 3px #6b4a22,0 0 0 3px #120a04;touch-action:none}
#soc .joy i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;background:url(ui/bt/skill.png) center/100% 100%;image-rendering:pixelated;pointer-events:none}
#soc .btns{display:flex;gap:14px;align-items:flex-end}
#soc .sBtn{position:relative;width:78px;height:78px;border:0;padding:0;background:url(ui/bt/skill.png) center/100% 100%;image-rendering:pixelated;color:#ffe9a8;font:18px 'Black Han Sans';text-shadow:0 2px 0 #120a04;filter:drop-shadow(0 3px 0 #120a04);cursor:pointer;touch-action:none}
#soc .sBtn.red{width:88px;height:88px;filter:drop-shadow(0 3px 0 #120a04) hue-rotate(-30deg) saturate(1.4)}#soc .sBtn.on{transform:translateY(2px);filter:brightness(1.3)}#soc .sBtn small{display:none}
#soc .sBtn.big{width:96px;height:96px;font-size:22px}
#soc .sX{position:absolute;right:8px;top:70px;z-index:6;border:0;padding:6px 12px;background:#2a1a0c;color:#f3dca0;font:13px 'Black Han Sans';box-shadow:0 0 0 2px #c9a24a,0 0 0 4px #2a1606}
#soc .sRes{position:absolute;inset:0;z-index:9;display:none;place-items:center;background:rgba(10,6,2,.6)}#soc .sRes.on{display:grid}
#soc .sRes .box{min-width:240px;padding:20px 22px;background:#2a1a0c;box-shadow:0 0 0 3px #c9a24a,0 0 0 6px #2a1606,0 8px 0 6px #120a04;text-align:center;color:#f3dca0}
#soc .sRes h2{margin:0;font-size:36px;color:#ffe9a8;text-shadow:0 3px 0 #5a2e08}#soc .sRes .sc{font-size:28px;margin:6px 0 10px}#soc .sRes .rw{display:block;font:14px 'Do Hyeon';margin:4px 0}
#soc .sRes .row{display:flex;gap:10px;justify-content:center;margin-top:14px}`;document.head.append(s)}

window.JDSoccer={open,SC,_auto:()=>{if(G){G.ctrl=null;G.mode='coach';G.noTiming=1}},_state:()=>G,_step:dt=>{for(let i=0;i<dt*60&&G&&!G.over;i++)step(1/60)}};
})();
