/* 정도 카드 · 케이스를 손으로 잡고 돌려 보기 (2026-12-23)
   감정서나 경매 창의 케이스를 누르면 크게 떠서 앞뒤로 돌아간다. 보기만 하는 기능이라 기록·저장은 건드리지 않는다.
   index.html 이 만든 케이스 내용(.win 카드, .pl 케이스 그림, .lab 라벨)을 그대로 복사해서 쓴다 */
(function(){
'use strict';
/* 숫자는 여기만 고치면 됨. turn·tip: 손가락 1px에 도는 각도 / slow: 휙 돌린 뒤 느려지는 빠르기 / pull·damp: 앞면·뒷면에 멈추는 힘 / sway: 가만히 둘 때 흔들림 */
const SP={turn:.6,tip:.28,tipMax:38,slow:1.7,catch:100,pull:26,damp:7.5,sway:9,thick:.052,flick:1500};
const css=`#spv{position:fixed;inset:0;z-index:90;display:none;background:radial-gradient(70% 55% at 50% 46%,#26335f,#0a0e20 72%,#05060d);touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#spv.on{display:block;animation:spIn .25s}@keyframes spIn{from{opacity:0}}
#spv .pv{position:absolute;inset:0 0 74px;display:grid;place-items:center;perspective:1150px;cursor:grab}#spv .pv:active{cursor:grabbing}
#spv .bx{position:relative;width:min(74vw,350px,calc((100vh - 130px)*.588));width:min(74vw,350px,calc((100dvh - 130px)*.588));aspect-ratio:720/1224;transform-style:preserve-3d;will-change:transform}
#spv .ln{position:absolute;inset:0;transform-style:preserve-3d;pointer-events:none}
#spv .ln>*{backface-visibility:hidden;-webkit-backface-visibility:hidden}
#spv .pl{position:absolute;inset:0;width:100%;height:100%}
#spv .ed{position:absolute;inset:.35% .5%;border-radius:5.2%/3.1%;border:4px solid #dfe8f3a8;background:none;backface-visibility:visible!important;-webkit-backface-visibility:visible!important}
#spv .sw{position:absolute;top:3%;bottom:3%;width:var(--d);backface-visibility:visible!important;-webkit-backface-visibility:visible!important;background:linear-gradient(90deg,#b9c4d4,#f3f7fc 30%,#8f9bb0 48%,#f3f7fc 56%,#c3cddb)}
#spv .lab{font-size:calc(var(--w)*.031)}#spv .lab .nm{font-size:calc(var(--w)*.037)}#spv .lab .gd b{font-size:calc(var(--w)*.09)}#spv .lab .gd small{font-size:calc(var(--w)*.031)}#spv .lab .gd i,#spv .lab .logo{font-size:calc(var(--w)*.026)}#spv .lab .bar{height:calc(var(--w)*.022)}
#spv .gl{position:absolute;inset:.6% .8%;border-radius:4.6%/2.8%;background:linear-gradient(112deg,transparent calc(var(--g,50%) - 17%),#ffffff14 calc(var(--g,50%) - 11%),#ffffff66 var(--g,50%),#ffffff14 calc(var(--g,50%) + 6%),transparent calc(var(--g,50%) + 12%),transparent calc(var(--g,50%) + 20%),#ffffff2e calc(var(--g,50%) + 23%),transparent calc(var(--g,50%) + 26%))}
#spv .win .bi{display:block;object-fit:cover;width:100%;height:100%}
#spv .bl{position:absolute;left:8.9%;top:6.1%;width:82.2%;height:12.2%;display:grid;place-content:center;justify-items:center;gap:3px;background:#1a2550;color:#f0d48a;font:800 calc(var(--w)*.06)/1 "Black Han Sans","Gothic A1",sans-serif;box-shadow:inset 0 0 0 2px #c9a24a}
#spv .bl small{font:700 calc(var(--w)*.028)/1 "Roboto Condensed",sans-serif;letter-spacing:.14em;color:#c9d2ea}
#spv .sd{position:absolute;left:50%;top:calc(100% + 10px);width:74%;height:26px;margin-left:-37%;border-radius:50%;background:radial-gradient(closest-side,#000c,transparent)}
#spv .ft{position:absolute;left:0;right:0;bottom:calc(12px + env(safe-area-inset-bottom));display:grid;justify-items:center;gap:8px;padding:0 16px}
#spv .ft p{font:700 14px/1.3 "Gothic A1",sans-serif;color:#c9d2ea;margin:0;transition:opacity .4s}#spv .ft button{min-width:150px}
#detCase,#sheet .case.sm{cursor:pointer}
#detCase .sph{position:absolute;left:0;right:0;top:100%;padding-top:9px;text-align:center;white-space:nowrap;font:700 12.5px/1 "Gothic A1",sans-serif;color:#7a5a2a;z-index:5}
@media(max-height:480px){#spv .pv{bottom:0}#spv .ft{left:auto;right:12px;bottom:12px;width:170px}#spv .bx{width:calc((100vh - 26px)*.588);width:calc((100dvh - 26px)*.588)}#spv .sd{display:none}}`;
{const s=document.createElement('style');s.textContent=css;document.head.append(s)}
let V=null,P,B,raf=0,last=0,T=0,ry=0,rx=0,vy=0,vx=0,gr=null,idle=0,zoom=0;
function build(){V=document.createElement('div');V.id='spv';V.setAttribute('role','dialog');V.setAttribute('aria-label','카드 돌려 보기');
  V.innerHTML='<div class="pv"><div style="position:relative"><div class="sd"></div><div class="bx"></div></div></div><div class="ft"><p>잡고 돌려 보세요. 톡 치면 뒤집혀요</p><button class="cbtn">닫기</button></div>';document.body.append(V);P=V.querySelector('.pv');B=V.querySelector('.bx');
  V.querySelector('button').onclick=close;
  P.addEventListener('pointerdown',e=>{if(gr)return;gr={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),x0:e.clientX,y0:e.clientY,t0:performance.now(),on:B.getBoundingClientRect()};vy=vx=0;try{P.setPointerCapture(e.pointerId)}catch(_){}});
  P.addEventListener('pointermove',e=>{if(!gr||e.pointerId!==gr.id)return;const n=performance.now(),dt=Math.max(4,n-gr.t)/1000,dx=e.clientX-gr.x,dy=e.clientY-gr.y;ry+=dx*SP.turn;rx=Math.max(-SP.tipMax,Math.min(SP.tipMax,rx-dy*SP.tip));
    vy+=(Math.max(-SP.flick,Math.min(SP.flick,dx*SP.turn/dt))-vy)*.45;gr.x=e.clientX;gr.y=e.clientY;gr.t=n;if(Math.hypot(e.clientX-gr.x0,e.clientY-gr.y0)>30)V.querySelector('p').style.opacity=0});
  const up=e=>{if(!gr||e.pointerId!==gr.id)return;const n=performance.now(),tap=e.type==='pointerup'&&n-gr.t0<260&&Math.hypot(e.clientX-gr.x0,e.clientY-gr.y0)<8,r=gr.on;if(n-gr.t>90)vy=0;gr=null;idle=0;
    if(tap){/* 카드 밖을 치면 닫기, 카드를 치면 뒤집기 */const cx=r.left+r.width/2,w=B.offsetWidth/2+14;if(Math.abs(e.clientX-cx)>w||e.clientY<r.top-14||e.clientY>r.bottom+14)close();else flip()}};
  for(const k of ['pointerup','pointercancel','lostpointercapture'])P.addEventListener(k,up);
  addEventListener('keydown',e=>{if(!V.classList.contains('on'))return;if(e.key==='Escape'){e.stopPropagation();close()}else if(e.key==='ArrowLeft')vy=-420;else if(e.key==='ArrowRight')vy=420;else if(e.key===' '||e.key==='Enter'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();flip()}},true)}
let goal=null;const flip=()=>{goal=(Math.round(ry/180)+1)*180;vy=300};
function open(src){if(!V)build();const q=s=>{const e=src.querySelector(s);return e?e.outerHTML:''};V.classList.add('on');const w=B.offsetWidth||280,d=w*SP.thick,z=(v,r)=>`style="transform:${r?'rotateY(180deg) ':''}translateZ(${v.toFixed(1)}px)"`;
  let ed='';const n=Math.max(5,Math.ceil(d/1.6));for(let i=0;i<=n;i++)ed+=`<div class="ed" ${z(-d/2+d*i/n)}></div>`;
  B.style.setProperty('--d',d+'px');B.style.setProperty('--w',w+'px');ed+=`<div class="sw" style="left:.5%;margin-left:${-d/2}px;transform:rotateY(90deg)"></div><div class="sw" style="right:.5%;margin-right:${-d/2}px;transform:rotateY(90deg)"></div>`;
  B.innerHTML=`<div class="ln">${ed}</div><div class="ln fr">${q('.win')}${q('.lab')}${q('.pl')}<div class="gl"></div></div><div class="ln bk"><div class="win"><img class="bi" src="ui/cardback.webp" alt=""></div><div class="bl">정도 카드<small>JUNGDO GRADING</small></div><img class="pl" src="ui/slab2.webp" alt=""><div class="gl"></div></div>`;
  /* 카드는 케이스 한가운데, 케이스 그림은 겉면: 돌리면 안쪽 깊이가 보임 */
  const set=(s,v,r)=>{const e=B.querySelector(s);if(e)e.style.transform=(r?'rotateY(180deg) ':'')+'translateZ('+v.toFixed(1)+'px)'};
  set('.fr .win',d*.12);set('.fr .lab',d/2+.5);set('.fr .pl',d/2+.3);set('.fr .gl',d/2+.8);set('.bk .win',d*.12,1);set('.bk .bl',d/2+.5,1);set('.bk .pl',d/2+.3,1);set('.bk .gl',d/2+.8,1);
  ry=-32;rx=8;vy=120;vx=0;gr=null;goal=0;idle=0;zoom=0;V.querySelector('p').style.opacity=1;V.classList.add('on');last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
function close(){if(!V)return;V.classList.remove('on');cancelAnimationFrame(raf);gr=null;B.innerHTML=''}
function step(dt){T+=dt;zoom+=(1-zoom)*Math.min(1,dt*9);if(gr){goal=null;idle=0;return}
  if(goal===null&&Math.abs(vy)>SP.catch){ry+=vy*dt;vy*=Math.exp(-SP.slow*dt)}
  else{idle+=dt;if(goal===null)goal=Math.round((ry+vy*.25)/180)*180;const k=Math.min(1,idle/1.6);vy+=((goal+Math.sin(T*.9)*SP.sway*k-ry)*SP.pull-vy*SP.damp)*dt;ry+=vy*dt}
  vx+=((Math.cos(T*.7)*4*Math.min(1,idle/1.6)-rx)*SP.pull-vx*SP.damp)*dt;rx+=vx*dt}
function draw(){const a=ry*Math.PI/180,s=Math.sin(a),c=Math.cos(a);B.style.transform=`scale(${.8+.2*zoom}) rotateX(${rx}deg) rotateY(${ry}deg)`;B.style.setProperty('--g',(50-s*(c<0?-1:1)*120-rx*.9)+'%');V.querySelector('.sd').style.transform=`scaleX(${.2+.8*Math.abs(c)})`}
function loop(n){if(!V.classList.contains('on'))return;let dt=Math.min(.1,(n-last)/1000);last=n;for(;dt>0;dt-=.016)step(Math.min(.016,dt));draw();raf=requestAnimationFrame(loop)}
/* 감정서 케이스 밑에 안내 글 붙이기 (감정서가 케이스를 새로 그릴 때마다) */
const dc=document.getElementById('detCase');if(dc)new MutationObserver(()=>{if(dc.querySelector('.win')&&!dc.querySelector('.sph')){const b=document.createElement('div');b.className='sph';b.textContent='눌러서 돌려 보기';dc.append(b)}}).observe(dc,{childList:true});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('#detCase,#sheet .case.sm');if(el&&el.querySelector('.win'))open(el)});
window.JDSpin={open,close,flip,SP,_st:()=>({ry,rx,vy}),_set(y,x,v){ry=y;rx=x||0;vy=v||0;goal=null;gr=v==null?{id:-9}:null}};
})();
