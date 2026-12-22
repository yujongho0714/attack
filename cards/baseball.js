/* 정도 카드 · 포켓몬 야구 (숨김: 배틀 로비 ?bt=1)
   모드 3개: bat(타격 위주: 공이 오면 공을 눌러 치기) · both(투구+타격: 수비 때 구종·코스 골라 던지기) · coach(감독: 자동, 찬스에 작전)
   타자·투수는 내 카드 포켓몬(배틀 능력치), 야구장 그림은 제미나이(ui/bb/). 숫자는 BB 한곳에. */
(function(){
'use strict';
const BB={
  innings:3,
  img:{w:1512,h:2688,plate:[756,2205],mound:[756,1690],release:[756,1655],b1:[1356,1716],b2:[756,1422],b3:[156,1716],board:[435,395,1080,655],wallY:900,plateY:.74},
  pitch:{fast:{nm:'직구',t:.62,brk:0,sink:0},curve:{nm:'커브',t:.82,brk:70,sink:30},change:{nm:'체인지업',t:.95,brk:-20,sink:45}},
  zone:{w:150,h:170,cy:2085},
  swing:{perfect:.045,good:.09,ok:.15,late:.22,loc:120},
  hit:{hr:.9,tri:.83,dbl:.72,sgl:.5},
  cpu:{contact:.55,eye:.6},
  winGold:10,sprH:150,viewW:1060
};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const $=s=>document.querySelector(s);const B=()=>window.JDBattle;const P=()=>window.__P;
let G=null,raf=0;

function toP(u){const pw=clamp((u.atk-40)/120,0,1),ct=clamp((u.spd-36)/36,0,1)*.6+clamp((u.def-40)/80,0,1)*.4;return {u,key:u.key,n:u.n,pow:.35+.65*pw,con:.4+.6*ct,arm:.4+.6*clamp((u.atk+u.spd*2-120)/200,0,1)}}
function lineup(units){const a=[...units].filter(Boolean).sort((x,y)=>y.power-x.power).map(toP);const L=[];while(L.length<9&&a.length)L.push(a[L.length%a.length]);return L}

async function open(o){if(G)return;await B()._loadData();
  const me=lineup(o.me),foe=lineup(o.foe);
  G={mode:o.mode,me,foe,score:[0,0],inn:1,top:true,outs:0,b:0,s:0,bases:[null,null,null],bat:[0,0],ph:'intro',t:0,ball:null,fx:[],msg:null,over:false,foeName:o.foeName||'연습 상대',meName:o.meName||'나',
     myPitcher:[...me].sort((a,c)=>c.arm-a.arm)[0],foePitcher:[...foe].sort((a,c)=>c.arm-a.arm)[0],sel:{type:'fast',x:0,y:0},log:[]};
  buildUI();await loadArt();
  await Promise.all([...new Set([...me,...foe].map(p=>p.key))].map(async k=>{const s=await B()._sprite(k);for(const p of [...me,...foe])if(p.key===k)p.spr=s}));
  G.last=performance.now();loop();nextHalf(true)}

/* 초 = 상대 공격(top), 말 = 내 공격. 내가 먼저 치도록 말을 먼저: top=내 공격으로 둠 */
function batting(){return G.top?0:1}/* 0: 내가 침 */
function nextHalf(first){if(!first){if(!G.top)G.inn++;G.top=!G.top}
  if(G.inn>BB.innings||(G.inn===BB.innings&&!G.top&&G.score[1]<G.score[0]&&false))return end();
  if(G.inn>BB.innings)return end();
  G.outs=0;G.b=0;G.s=0;G.bases=[null,null,null];
  const me=batting()===0;banner(`${G.inn}회 ${G.top?'초':'말'} · ${me?'우리 공격':'수비'}`,1300);
  G.ph='wait';G.t=-1.4;prepAB()}
function batter(){const t=batting();return (t===0?G.me:G.foe)[G.bat[t]%9]}
function pitcher(){return batting()===0?G.foePitcher:G.myPitcher}
function prepAB(){G.b=0;G.s=0;G.ball=null;G.swing=null;G.res=null;
  const me=batting()===0;
  if(G.mode==='coach'&&me&&G.bases.some(Boolean)&&!G.asked){G.asked=1;return askPlay()}
  G.asked=0;
  if(!me&&G.mode==='both'){G.ph='aim';showAim(true)}else{G.ph='wait';G.t=-.9}}

/* ---------- 투구 ---------- */
function throwPitch(type,tx,ty){const P0=BB.pitch[type];const p=pitcher();const sp=P0.t*(1.15-.3*p.arm);
  const [rx,ry]=BB.img.release,[px]=BB.img.plate,cy=BB.zone.cy;const ex=px+tx*BB.zone.w*.5,ey=cy+ty*BB.zone.h*.5;
  G.ball={type,t:0,T:sp,x0:rx,y0:ry,x1:ex,y1:ey,brk:P0.brk*(Math.random()<.5?1:-1)*(type==='curve'?1:.6),sink:P0.sink,inZone:Math.abs(tx)<=1&&Math.abs(ty)<=1,swung:false};
  sfx('kh_1',.25)}
function ballPos(b){const u=clamp(b.t/b.T,0,1.25);const e=u*u*(3-2*u)*.25+u*.75;const x=b.x0+(b.x1-b.x0)*e+b.brk*Math.sin(Math.min(1,u)*Math.PI)*.5*(u>.4?1:u/.4);const y=b.y0+(b.y1-b.y0)*e+b.sink*u*u;return {x,y,s:.35+.75*Math.min(1,u)}}

/* ---------- 치기 ---------- */
function trySwing(tx,ty){const b=G.ball;if(!b||b.swung||G.ph!=='pitch')return;b.swung=true;const bp=ballPos({...b,t:b.T});
  const dt=b.t-b.T;const loc=Math.hypot(tx-bp.x,(ty-bp.y)*.6);G.swing={t:0,dt};
  const B0=batter();let q;const adt=Math.abs(dt),S=BB.swing;
  if(adt>S.late||loc>S.loc*1.6)q=0;else{const tq=adt<S.perfect?1:adt<S.good?.8:adt<S.ok?.55:.3;const lq=clamp(1-loc/(S.loc*1.6),0,1);q=tq*(.65+.35*lq)}
  resolve(q,dt,B0)}
function cpuSwing(){const b=G.ball,B0=batter();const want=b.inZone?(.75+B0.con*.2):(.25*(1-BB.cpu.eye));if(Math.random()>want)return;b.swung=true;
  const skill=BB.cpu.contact*(.6+.6*B0.con)*(b.type==='fast'?1:.85)*(b.inZone?1:.55);const q=Math.random()<skill?rnd(.45,1):rnd(0,.4);const dt=rnd(-.12,.12);G.swing={t:0,dt};
  setTimeout(()=>{if(G&&G.ball===b)resolve(q,dt,B0)},0)}
function resolve(q,dt,B0){const b=G.ball;G.ph='flight';sfx(q>0?'kh_3':'kh_1',q>0?.6:.3);
  if(q<=0){/* 헛스윙 */G.s++;say('헛스윙!');return afterPitch()}
  const pw=B0.pow;const v=q*(.58+.42*pw)+rnd(-.22,.14);const H=BB.hit;
  if(q<.3&&Math.random()<.6){/* 파울 */if(G.s<2)G.s++;say('파울');return flyBall('foul',dt,v)}
  let r=v>H.hr?'hr':v>H.tri&&Math.random()<.3?'3b':v>H.dbl?(Math.random()<.8?'2b':'out_f'):v>H.sgl?(Math.random()<.62?'1b':'out_f'):(Math.random()<.25?'1b':(Math.random()<.55?'out_g':'out_f'));
  flyBall(r,dt,v)}
function flyBall(r,dt,v){const [px,py]=BB.img.plate;const ang=clamp(-dt*5,-.85,.85)+rnd(-.15,.15);const dist={hr:1450,'3b':1180,'2b':1000,'1b':640,out_f:880,out_g:380,foul:500}[r];
  const dir=r==='foul'?(Math.random()<.5?-1.25:1.25):ang;const tx=px+Math.sin(dir)*dist*.85,ty=py-Math.cos(dir)*dist;
  G.fly={r,t:0,T:r==='hr'?1.9:r==='out_g'?.7:1.25,x0:px,y0:py-40,x1:tx,y1:ty,h:r==='out_g'?30:r==='hr'?520:300};
  if(r==='hr'){G.shake=.4;sfx('explosion',.4);sfx('el_win',.4)}else if(r!=='foul')sfx('k2_h3',.35)}
function finishFly(){const r=G.fly.r;G.fly=null;
  if(r==='foul'){G.ph='wait';G.t=-.7;G.ball=null;return}
  if(r==='out_f'||r==='out_g'){G.outs++;say(r==='out_f'?'뜬공 아웃':'땅볼 아웃');return nextBatter()}
  const n={'1b':1,'2b':2,'3b':3,hr:4}[r];say({'1b':'안타!','2b':'2루타!','3b':'3루타!',hr:'홈런!!'}[r],r==='hr'?1600:1000);advance(n,batter());nextBatter()}
function advance(n,who){const t=batting();let runs=0;const bs=G.bases;const nb=[null,null,null];
  for(let i=2;i>=0;i--){if(!bs[i])continue;const to=i+n;if(to>=3)runs++;else nb[to]=bs[i]}
  if(n>=4)runs++;else nb[n-1]=who;G.bases=nb;if(runs){G.score[t]+=runs;sfx('el_ding1',.5);banner(`${runs}점!`,900)}}
function walk(who){const bs=G.bases;if(bs[0]){if(bs[1]){if(bs[2])G.score[batting()]++;bs[2]=bs[1]}bs[1]=bs[0]}bs[0]=who;say('볼넷')}
function afterPitch(){const b=G.ball;
  if(G.s>=3){G.outs++;say('삼진 아웃!');sfx('el_lose',.25);return nextBatter()}
  if(G.b>=4){walk(batter());return nextBatter()}
  G.ball=null;G.ph=batting()===1&&G.mode==='both'?'aim':'wait';G.t=-.8;if(G.ph==='aim')showAim(true)}
function nextBatter(){G.bat[batting()]++;G.ball=null;G.swing=null;
  if(G.outs>=3){/* 마지막 회 말에 지고 있으면 끝, 이기고 있으면 말 생략 */setTimeout(()=>{if(!G)return;if(G.inn===BB.innings&&!G.top)return end();if(G.inn===BB.innings&&G.top&&G.score[1]>G.score[0]&&false)return end();nextHalf()},1100);G.ph='pause';return}
  G.ph='pause';setTimeout(()=>{if(G&&!G.over)prepAB()},900)}

/* ---------- 감독 모드 작전 ---------- */
function askPlay(){G.ph='ask';const d=$('#bAsk');d.hidden=false;d.innerHTML=`<p>찬스! 작전을 골라요</p><div class="row"><button class="bBtn" data-k="hit"><b>강공</b><small>공을 눌러 크게 치기</small></button><button class="bBtn" data-k="bunt"><b>번트</b><small>주자를 한 칸씩 보내기</small></button><button class="bBtn" data-k="auto"><b>맡기기</b><small>선수에게 맡겨요</small></button></div>`;
  d.querySelectorAll('.bBtn').forEach(b=>b.onclick=()=>{d.hidden=true;sfx('el_bpop1',.5);const k=b.dataset.k;
    if(k==='bunt'){const B0=batter();if(Math.random()<.75){G.outs++;const bs=G.bases;if(bs[2]){G.score[0]++;banner('1점!',800)}G.bases=[null,bs[0],bs[1]];say('번트 성공!')}else{G.outs++;say('번트 실패')}return nextBatter()}
    G.coachHit=k==='hit';G.ph='wait';G.t=-.6})}

/* ---------- 투구 고르기(투구+타격) ---------- */
function showAim(on){const d=$('#bAim');if(!d)return;d.hidden=!on;if(on){d.querySelectorAll('[data-pt]').forEach(b=>b.classList.toggle('on',b.dataset.pt===G.sel.type))}}

/* ---------- 흐름 ---------- */
function loop(){raf=requestAnimationFrame(loop);if(!G)return;const now=performance.now(),dt=Math.min(.05,(now-G.last)/1000);G.last=now;step(dt);draw(dt)}
function step(dt){if(G.over)return;G.t+=dt;const me=batting()===0;
  if(G.ph==='wait'&&G.t>0){/* 던짐 */const auto=!me||G.mode==='coach';
    let type,tx,ty;if(!me&&G.mode==='both'){return}
    type=pick(['fast','fast','curve','change']);tx=rnd(-1.4,1.4);ty=rnd(-1.3,1.3);if(Math.random()<.6){tx*=.6;ty*=.6}
    throwPitch(type,tx,ty);G.ph='pitch'}
  if(G.ph==='pitch'&&G.ball){const b=G.ball;b.t+=dt;
    const cpuBats=!me||(G.mode==='coach'&&!G.coachHit);
    if(cpuBats&&!b.swung&&b.t>b.T-.05){if(me){/* 감독 모드: 우리 타자 자동 */const B0=batter();const want=b.inZone?.8:.2;if(Math.random()<want){b.swung=true;const q=Math.random()<(.5+.4*B0.con)*(b.inZone?1:.5)?rnd(.45,1):rnd(0,.4);G.swing={t:0,dt:rnd(-.1,.1)};resolve(q,G.swing.dt,B0)}}else cpuSwing()}
    if(G.ph==='pitch'&&b.t>b.T+.25&&!b.swung){/* 안 침 */if(b.inZone){G.s++;say('스트라이크!')}else{G.b++;say('볼')}afterPitch()}}
  if(G.swing)G.swing.t+=dt;
  if(G.fly){G.fly.t+=dt;if(G.fly.t>=G.fly.T)finishFly()}
  if(G.ph==='flight'&&!G.fly&&G.ball&&G.ball.swung&&G.s<3)G.ph='pause'}

/* ---------- 그림 ---------- */
const ART={};function img(u){return new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=u})}
async function loadArt(){if(ART.st)return;const [st,ball]=await Promise.all([img('ui/bb/stadium_a01.webp'),img('ui/bb/ball_a01.png')]);ART.st=st;ART.ball=ball;ART.star=await img('ui/soc/star_a01.png')}
function draw(dt){const cv=$('#bCv');if(!cv)return;const W=cv.clientWidth,H=cv.clientHeight;if(cv.width!==W*2){cv.width=W*2;cv.height=H*2}
  const c=cv.getContext('2d');c.setTransform(2,0,0,2,0,0);c.imageSmoothingEnabled=false;c.fillStyle='#6aa9e0';c.fillRect(0,0,W,H);
  const I=BB.img;const s=Math.max(W/BB.viewW,H/I.h*.9);const ox=W/2-I.w*s/2;let oy=H*I.plateY-I.plate[1]*s;oy=clamp(oy,H-I.h*s,0);
  let sh=0;if(G.shake>0){G.shake-=dt;sh=(Math.random()-.5)*G.shake*14}
  const X=x=>ox+x*s+sh,Y=y=>oy+y*s;G.view={X,Y,s,ox,oy};
  if(ART.st)c.drawImage(ART.st,X(0),Y(0),I.w*s,I.h*s);
  /* 전광판 점수 */
  const [bx0,by0,bx1,by1]=I.board;c.fillStyle='#ffd54a';c.font=`${Math.round(52*s)}px 'Black Han Sans',sans-serif`;c.textAlign='center';
  c.fillText(`${G.meName.slice(0,4)} ${G.score[0]} : ${G.score[1]} ${G.foeName.slice(0,4)}`,X((bx0+bx1)/2),Y(by0+120));c.font=`${Math.round(46*s)}px 'Black Han Sans',sans-serif`;c.fillStyle='#8be07a';c.fillText(`${G.inn}회 ${G.top?'초':'말'}`,X((bx0+bx1)/2),Y(by0+200));
  /* 주자 */
  const bases=[I.b1,I.b2,I.b3];G.bases.forEach((r,i)=>{if(r)spr(c,r,X(bases[i][0]),Y(bases[i][1]),BB.sprH*.55*s,0,dt)});
  /* 투수 */
  const pt=pitcher();spr(c,pt,X(I.mound[0]),Y(I.mound[1]-10),BB.sprH*.75*s,0,dt,G.ph==='pitch'&&G.ball&&G.ball.t<.25?'attack':'idle');
  /* 공(투구) */
  if(G.ball&&!G.fly){const bp=ballPos(G.ball);ball(c,X(bp.x),Y(bp.y),bp.s*34*s*2.2,G.ball.t*20)}
  /* 스트라이크 존 */
  if(batting()===0&&G.mode!=='coach'||G.coachHit){const zx=X(I.plate[0]-BB.zone.w/2),zy=Y(BB.zone.cy-BB.zone.h/2);c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=2;c.strokeRect(zx,zy,BB.zone.w*s,BB.zone.h*s)}
  /* 타자 (뒤에서 본 모습) */
  const bt=batter();spr(c,bt,X(I.plate[0]-150),Y(I.plate[1]+150),BB.sprH*2.4*s,4,dt,G.swing&&G.swing.t<.3?'attack':'idle');
  /* 날아가는 공 */
  if(G.fly){const f=G.fly,u=f.t/f.T;const x=f.x0+(f.x1-f.x0)*u,y=f.y0+(f.y1-f.y0)*u,h=Math.sin(u*Math.PI)*f.h;const k=1-u*.6;
    c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(X(x),Y(y),10*s*2*k,4*s*2*k,0,0,Math.PI*2);c.fill();ball(c,X(x),Y(y-h),30*s*2.2*k,f.t*30);
    if(f.r==='hr'&&u>.85&&ART.star){const q=(u-.85)/.15;c.globalAlpha=1-q;const z=(120+q*200)*s;c.drawImage(ART.star,X(x)-z/2,Y(y-h)-z/2,z,z);c.globalAlpha=1}}
  /* 카운트 */
  const sc=$('#bSc');if(sc)sc.textContent=`${G.score[0]} : ${G.score[1]}`;const inn=$('#bInn');if(inn)inn.textContent=`${G.inn}회 ${G.top?'초':'말'}`;
  const cnt=$('#bCnt');if(cnt)cnt.innerHTML=`<span>B ${dots(G.b,3,'#8be07a')}</span><span>S ${dots(G.s,2,'#ffd54a')}</span><span>O ${dots(G.outs,2,'#ff6a5a')}</span>`;
  const who=$('#bWho');if(who){const b0=batter();who.textContent=`${batting()===0?'우리 타자':'상대 타자'} · ${b0.n}`}
  const tp=$('#bTip');if(tp)tp.textContent=G.ph==='aim'?'구종을 고르고 던질 곳을 눌러요':(batting()===0&&(G.mode!=='coach'||G.coachHit))?'공이 네모 칸에 올 때 공을 눌러요!':''}
function dots(n,m,col){let s='';for(let i=0;i<m;i++)s+=`<i style="background:${i<n?col:'#3a2a1a'}"></i>`;return s}
function ball(c,x,y,z,rot){if(!ART.ball){c.fillStyle='#fff';c.beginPath();c.arc(x,y,z/2,0,Math.PI*2);c.fill();return}const f=Math.floor(rot)%4,fw=ART.ball.width/4;c.drawImage(ART.ball,f*fw,0,fw,ART.ball.height,x-z/2,y-z/2,z,z)}
function spr(c,p,x,y,h,row,dt,st){const A=p.spr;if(!A)return;const a=(st&&A[st])||A.idle||A.walk;if(!a)return;p.ft=(p.ft||0)+dt;if(p.ft>.1){p.ft=0;p.fi=(p.fi||0)+1}
  const r=Math.min(a.rows-1,a.rows>=8?row:0),col=(p.fi||0)%a.cols;const top=a.top||.2,bot=a.bot||.8;const sc=h/((bot-top)*a.h);const w=a.w*sc,hh=a.h*sc;
  c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(x,y,w*.22,w*.08,0,0,Math.PI*2);c.fill();
  c.drawImage(a.im,col*a.w,r*a.h,a.w,a.h,x-w/2,y-hh*bot,w,hh)}

/* ---------- 화면 ---------- */
function buildUI(){css();const d=document.createElement('div');d.id='bb';
  d.innerHTML=`<canvas id="bCv"></canvas><div class="bHud"><span class="nm">${G.meName}</span><b id="bSc">0 : 0</b><span class="nm r">${G.foeName}</span><i id="bInn">1회 초</i></div><div class="bTop"><b id="bWho"></b><div class="cnt" id="bCnt"></div></div><div class="bBan" id="bBan"></div><div class="bSay" id="bSay"></div>
  <div class="bAim" id="bAim" hidden><div class="pts"><button data-pt="fast">직구</button><button data-pt="curve">커브</button><button data-pt="change">체인지업</button></div></div>
  <div class="bAsk" id="bAsk" hidden></div><p class="bTip" id="bTip"></p><button class="bX" id="bX">그만하기</button><div class="bRes" id="bRes"></div>`;
  document.body.append(d);
  $('#bX').onclick=()=>{if(G&&!G.over){const b=$('#bX');if(!b.dataset.ok){b.dataset.ok=1;b.textContent='한 번 더 누르면 나가요';setTimeout(()=>{b.dataset.ok='';b.textContent='그만하기'},2500);return}}close()};
  d.querySelectorAll('[data-pt]').forEach(b=>b.onclick=e=>{e.stopPropagation();G.sel.type=b.dataset.pt;showAim(true);sfx('el_bpop1',.4)});
  $('#bCv').onpointerdown=e=>{if(!G||G.over)return;const r=e.target.getBoundingClientRect(),V=G.view;if(!V)return;const ix=(e.clientX-r.left-V.ox)/V.s,iy=(e.clientY-r.top-V.oy)/V.s;
    if(G.ph==='aim'){const tx=(ix-BB.img.plate[0])/(BB.zone.w*.5),ty=(iy-BB.zone.cy)/(BB.zone.h*.5);if(Math.abs(tx)>2.2||Math.abs(ty)>2.2)return;showAim(false);const p=pitcher();const err=(1-p.arm)*.5;throwPitch(G.sel.type,clamp(tx+rnd(-err,err),-2,2),clamp(ty+rnd(-err,err),-2,2));G.ph='pitch';return}
    if(G.ph==='pitch'&&batting()===0&&(G.mode!=='coach'||G.coachHit))trySwing(ix,iy)}}
function banner(t,ms){const b=$('#bBan');if(!b)return;b.textContent=t;b.classList.remove('on');void b.offsetWidth;b.classList.add('on');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('on'),ms||1000)}
function say(t,ms){const b=$('#bSay');if(!b)return;b.textContent=t;b.classList.remove('on');void b.offsetWidth;b.classList.add('on');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('on'),ms||900)}
function end(){if(G.over)return;G.over=true;const [a,c]=G.score;const res=a>c?'win':a<c?'lose':'draw';const rw=[];
  if(res==='win'){try{const S=P().S(),today=P().today();if(S.btGoldDay!==today){S.btGoldDay=today;S.btGoldN=0}const lim=(B().BT||{}).goldWinLimit||5;if((S.btGoldN||0)<lim){S.btGoldN=(S.btGoldN||0)+1;P().addGold(BB.winGold);rw.push(`카드 골드 +${BB.winGold}`)}else rw.push('오늘 골드 보상은 다 받았어요');P().save&&P().save(true)}catch(e){}}
  sfx(res==='win'?'el_win':res==='lose'?'el_lose':'el_ding1',.6);
  const R0=$('#bRes');R0.innerHTML=`<div class="box"><h2>${res==='win'?'승리!':res==='lose'?'패배':'무승부'}</h2><p class="sc">${a} : ${c}</p>${rw.map(x=>`<span class="rw">${x}</span>`).join('')}<div class="row"><button class="gbtn" id="bAgain">한 판 더</button><button class="gbtn" id="bOut">나가기</button></div></div>`;R0.classList.add('on');
  $('#bAgain').onclick=()=>{const o=G.reopen;close();o&&o()};$('#bOut').onclick=()=>close()}
function close(){cancelAnimationFrame(raf);const d=$('#bb');d&&d.remove();G=null}
function sfx(k,v){try{P().play&&P().play(k,v)}catch(e){}}
function css(){if($('#bbCss'))return;const s=document.createElement('style');s.id='bbCss';s.textContent=`
#bb{position:fixed;inset:0;z-index:80;background:#140f0a;user-select:none;-webkit-user-select:none;touch-action:none;font-family:'Black Han Sans',sans-serif;color:#f3dca0}
#bb canvas{position:absolute;inset:0;width:100%;height:100%}#bb [hidden]{display:none!important}#bb .bHud{position:absolute;left:0;right:0;top:0;z-index:5;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:8px 12px 10px;background:url(ui/bt/top.png) center/100% 100% no-repeat;image-rendering:pixelated;aspect-ratio:200/25;max-height:64px}#bb .bHud .nm{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#bb .bHud .nm.r{text-align:right}#bb .bHud b{font-size:22px;color:#ffe9a8;text-shadow:0 2px 0 #2a1606}#bb .bHud i{position:absolute;left:50%;bottom:-14px;transform:translateX(-50%);font-style:normal;font-size:12px;color:#ffe9a8;background:#2a1a0c;padding:1px 8px;box-shadow:0 0 0 2px #6b4a22}#bb .bX{top:72px!important}#bb .bAim{top:76px!important}
#bb .bTop{position:absolute;left:0;right:0;bottom:calc(10px + env(safe-area-inset-bottom));display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#2a1a0c;box-shadow:0 0 0 2px #6b4a22,0 -3px 0 #120a04;margin:0 8px}
#bb .bTop b{font-size:14px;color:#ffe9a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:55%}
#bb .cnt{display:flex;gap:10px;font-size:13px}#bb .cnt span{display:flex;align-items:center;gap:3px}#bb .cnt i{display:inline-block;width:10px;height:10px;box-shadow:0 0 0 2px #120a04}
#bb .bBan{position:absolute;left:50%;top:36%;transform:translate(-50%,-50%) scale(.6);opacity:0;font-size:clamp(28px,9vw,52px);color:#ffe9a8;text-shadow:0 4px 0 #5a2e08,3px 0 #5a2e08,-3px 0 #5a2e08,0 -3px #5a2e08;white-space:nowrap;pointer-events:none;transition:transform .15s steps(3),opacity .15s;z-index:4}
#bb .bBan.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
#bb .bSay{position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);opacity:0;font-size:clamp(22px,7vw,36px);color:#fff;text-shadow:0 3px 0 #120a04,2px 0 #120a04,-2px 0 #120a04;pointer-events:none;z-index:4;white-space:nowrap}
#bb .bSay.on{opacity:1;animation:bbSay .9s steps(6)}@keyframes bbSay{0%{transform:translate(-50%,-30%)}100%{transform:translate(-50%,-80%)}}
#bb .bTip{position:absolute;left:0;right:0;bottom:calc(64px + env(safe-area-inset-bottom));margin:0;text-align:center;font:14px 'Black Han Sans';color:#fff;text-shadow:0 2px 0 #120a04;pointer-events:none}
#bb .bAim{position:absolute;left:0;right:0;top:12px;display:grid;place-items:center;z-index:5}#bb .bAim .pts{display:flex;gap:8px}
#bb .bAim button,#bb .bBtn{border:0;padding:10px 14px;background:#2a1a0c;color:#f3dca0;font:15px 'Black Han Sans';box-shadow:inset 0 0 0 2px #6b4a22,0 3px 0 #120a04;cursor:pointer}
#bb .bAim button.on{background:#3a2410;box-shadow:inset 0 0 0 2px #ffd54a,0 3px 0 #120a04;color:#ffe9a8}
#bb .bAsk{position:absolute;left:10px;right:10px;top:30%;z-index:6;padding:14px;background:#2a1a0c;box-shadow:0 0 0 3px #c9a24a,0 0 0 6px #2a1606;text-align:center}#bb .bAsk p{margin:0 0 10px;font-size:20px;color:#ffe9a8}
#bb .bAsk .row{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#bb .bBtn{display:grid;gap:2px;padding:10px 6px}#bb .bBtn b{font-size:17px;color:#ffe9a8}#bb .bBtn small{font:11px 'Do Hyeon'}
#bb .bX{position:absolute;right:8px;top:8px;z-index:6;border:0;padding:6px 12px;background:#2a1a0c;color:#f3dca0;font:13px 'Black Han Sans';box-shadow:0 0 0 2px #c9a24a,0 0 0 4px #2a1606}
#bb .bRes{position:absolute;inset:0;z-index:9;display:none;place-items:center;background:rgba(10,6,2,.6)}#bb .bRes.on{display:grid}
#bb .bRes .box{min-width:240px;padding:20px 22px;background:#2a1a0c;box-shadow:0 0 0 3px #c9a24a,0 0 0 6px #2a1606;text-align:center}#bb .bRes h2{margin:0;font-size:36px;color:#ffe9a8}#bb .bRes .sc{font-size:28px;margin:6px 0 10px}#bb .bRes .rw{display:block;font:14px 'Do Hyeon'}#bb .bRes .row{display:flex;gap:10px;justify-content:center;margin-top:14px}`;document.head.append(s)}
window.JDBaseball={open,BB,_state:()=>G,_step:sec=>{for(let i=0;i<sec*60&&G&&!G.over;i++){step(1/60)}}};
})();
