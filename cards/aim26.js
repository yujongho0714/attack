/* 꾹 눌러 조준 (2026-12-26). 종호 님 "만들어" (별등 작업실의 차징과 조준에서 방법만 배움). 필살기와 요새포.
   톡 누르면 전처럼 저절로, 꾹 누르거나 끌면 세상이 느려지고 맞을 자리가 보임. 순위전과 자동은 그대로(GPT 사전 검수). 숫자는 T 에서만 */
window.AIM26=(()=>{const T={hold:230,drag:14,slow:.35,sec:3,warn:.7,rest:2,gain:1.8,fast:2.4,fastV:.9,edge:16,edgeV:280,z:[125,280],cannon:{reach:500,r:110,z:200}};
const $=s=>document.querySelector(s),im={};for(const k of ['o','l','m','x']){im[k]=new Image();im[k].src='ui/h26/aim_'+k+'.webp'}
let X=null,A=null,rest=0,last=0;const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),now=()=>performance.now();
function css(){if($('#a6Css'))return;const s=document.createElement('style');s.id='a6Css';s.textContent=`
#bt #a6X{position:absolute;z-index:14;width:calc(var(--u)*62);height:calc(var(--u)*62);background:url(ui/h26/aim_x.webp) center/100% 100% no-repeat;pointer-events:none;transform:translate(-50%,-50%);transition:transform .08s}#bt #a6X.on{transform:translate(-50%,-50%) scale(1.25);filter:brightness(1.35)}
#bt.aim .dmSay,#bt.aim #btBan{opacity:0!important}#bt.aim .h6I,#bt.aim .hwrap,#bt.aim #h6D,#bt.aim .rb,#bt.aim #h6G,#bt.aim #h6U{opacity:.3;pointer-events:none}#bt.aim .aimB{opacity:1!important;z-index:13!important}
#bt .aimB .h6L{color:#fff0b0;z-index:3;transform:translate(-50%,calc(var(--u)*-20))}#bt #btCn.aimB .h6L{transform:translate(-50%,calc(var(--u)*-6))}#bt .aimB::after{content:""!important;position:absolute;inset:-7%;border-radius:50%;display:block!important;transform:none!important;left:-7%!important;bottom:-7%!important;background:conic-gradient(#ffd870 var(--a,100%),#1a100a99 0);-webkit-mask:radial-gradient(closest-side,#0000 88%,#000 90%);mask:radial-gradient(closest-side,#0000 88%,#000 90%);pointer-events:none}#bt .aimB.low::after{animation:a6l .18s steps(2) infinite}@keyframes a6l{50%{opacity:.25}}`;document.head.append(s)}
const mount=x=>{X=x;A=null;css()},G=()=>X&&X.G();
/* 순위전(mid)과 자동에서는 안 씀 */
const can=()=>{const g=G();return !!(g&&!g.over&&!g.paused&&!g.cine&&!g.mid&&!g.rd&&!g.auto&&!g.demo)};
const ultV=()=>{const g=G(),b=$('#btUl .ulb');return b&&g.units.find(u=>u.id===+b.dataset.u)};
/* 단추를 누름. tap: 톡 눌렀을 때 원래 하던 일 */
function press(e,kind,el,tap){if(A)return;const v=kind==='ult'?ultV():null;if(!can()||kind==='ult'&&(!v||!X.ready(v)||v.ultTap)||kind==='cannon'&&G().me.cannon>0){tap();return}
  A={kind,v,el,tap,id:e.pointerId,syn:!e.isTrusted,sx:e.clientX,sy:e.clientY,lx:e.clientX,ly:e.clientY,lt:now(),on:0,g:G()};A.tm=setTimeout(start,T.hold);for(const n of ['pointermove','pointerup','pointercancel'])addEventListener(n,ev,true)}
const mine=e=>A&&(A.syn?e.type!=='pointerup'||!e.isTrusted:e.pointerId===A.id);
function ev(e){if(!mine(e))return;if(e.type==='pointercancel'){end(A.on?'cancel':'none');return}
  if(e.type==='pointerup'){if(!A.on){const t=A.tap;end('none');t()}else{over(e);end(A.over?'cancel':'fire')}return}
  if(!A.on){if(!A.syn&&Math.hypot(e.clientX-A.sx,e.clientY-A.sy)>T.drag){start();if(!A)return}else{A.lx=e.clientX;A.ly=e.clientY;return}}
  const t=now(),dx=e.clientX-A.lx,dy=e.clientY-A.ly,sp=Math.hypot(dx,dy)/Math.max(8,t-A.lt),k=A.syn?1:sp>T.fastV?T.fast:T.gain;A.lx=e.clientX;A.ly=e.clientY;A.lt=t;move(dx*k,dy*k);over(e)}
function over(e){const r=A.xb.getBoundingClientRect();A.over=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)<Math.max(34,r.width*.55);A.xb.classList.toggle('on',A.over)}
function move(px,py){const R=X.R3,a=R.scr(A.x-50,0,A.z),b=R.scr(A.x+50,0,A.z),c=R.scr(A.x,0,A.z-40),d=R.scr(A.x,0,A.z+40);if(!A.line)A.x=clamp(A.x+px*100/Math.max(20,b.x-a.x),A.x0,A.x1);A.z=clamp(A.z+py*80/Math.max(12,d.y-c.y),T.z[0],T.z[1])}
function start(){if(!A||A.on)return;clearTimeout(A.tm);if(!can()||A.g!==G()||A.v&&A.v.dead){end('none');return}const g=G(),BT=X.BT;A.on=1;A.t=0;last=now();A.slow=now()>rest;
  if(A.kind==='ult'){const v=A.v,sk=v.u.ult;A.sk=sk;A.S=X.shape(v,sk);A.big=X.big(v,true);A.line=X.isLine(A.S.m);const q=X.target(v,sk,true);A.r=A.S.r*A.big;A.x0=v.x+10;A.x1=v.x+A.S.reach;A.x=A.line?A.x1:clamp(q.t?q.t.x:v.x+A.S.reach*.7,A.x0,A.x1);A.z=q.t?clamp(q.t.z,T.z[0],T.z[1]):BT.laneZ0;
    if(A.line&&q.t){const k=clamp((q.t.x-v.x)/A.S.reach,.25,1);A.z=clamp(v.z+(q.t.z-v.z)/k,T.z[0],T.z[1])}}
  else{A.x0=60;A.x1=40+T.cannon.reach;A.r=T.cannon.r;const L=g.units.filter(u=>!u.dead&&u.side==='foe'&&u.x<=A.x1+A.r).sort((a,b)=>a.x-b.x);let b=null,n=0;for(const u of L){const k=L.filter(w=>Math.hypot(w.x-u.x,(w.z-u.z)*.6)<=A.r).length;if(k>n){n=k;b=u}}A.x=clamp(b?b.x:320,A.x0,A.x1);A.z=b?clamp(b.z,T.z[0],T.z[1]):T.cannon.z}
  const bt=$('#bt'),B=bt.getBoundingClientRect(),r=A.el.getBoundingClientRect(),U=r.width/(A.kind==='ult'?106:58),cx=r.left+r.width/2-B.left,cy=r.top+r.height/2-B.top;A.xb=document.createElement('div');A.xb.id='a6X';A.xb.style.left=clamp(cx-(A.kind==='ult'?92:0)*U,40*U,B.width-40*U)+'px';A.xb.style.top=(cy-(A.kind==='ult'?92:104)*U)+'px';bt.append(A.xb);
  bt.classList.add('aim');A.el.classList.add('aimB');X.snd('el_charge2',.45);try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}hits()}
/* 지금 자리에서 맞을 상대와 요새 */
function hits(){const g=G(),BT=X.BT;if(A.kind==='ult'){const v=A.v;A.L=X.hits(v,A.S,A.big,v.x,v.z,A.x,A.z,null,0).map(q=>q[0]);const bx=BT.fieldLen-40;A.base=A.line?Math.abs(bx-v.x)<=A.S.reach:Math.abs(bx-v.x)<=A.S.reach+40&&Math.abs(bx-A.x)<=A.r+40}
  else{A.L=g.units.filter(u=>!u.dead&&u.side==='foe'&&Math.hypot(u.x-A.x,(u.z-A.z)*.6)<=A.r).sort((a,b)=>Math.abs(a.x-A.x)-Math.abs(b.x-A.x));A.base=false}A.ok=A.L.length>0||A.base}
function end(how){const a=A;if(!a)return;A=null;clearTimeout(a.tm);for(const n of ['pointermove','pointerup','pointercancel'])removeEventListener(n,ev,true);if(a.xb)a.xb.remove();$('#bt')?.classList.remove('aim');a.el.classList.remove('aimB','low');if(!a.on||how==='none')return;
  if(a.slow)rest=now()+T.rest*1000;const g=G();if(!g||g!==a.g||g.over)return;if(how!=='fire'){X.snd('el_bpop1',.35);return}
  if(!a.ok||a.v&&(a.v.dead||!X.ready(a.v))){X.banner('맞을 상대가 없어요',1);return}
  if(a.kind==='ult'){if(!X.cast(a.v,{t:a.L[0]||null,ok:1,s:1,x:a.line?a.v.x+a.S.reach:a.x,z:a.z}))X.banner('지금은 쓸 수 없어요',1)}else X.cannon({x:a.x,z:a.z,r:a.r})}
/* 매 장면: 진짜 시간으로 셈 */
function tempo(dt){if(!A||!A.on)return dt;const g=G(),t=now(),d=Math.min(.1,(t-last)/1000);last=t;if(!can()||g!==A.g||document.hidden||A.v&&A.v.dead){end('cancel');return dt}
  A.t+=d;if(A.v)A.v.ultAt=g.t;if(!A.syn){const ex=A.lx>innerWidth-T.edge?1:0,ey=A.ly>innerHeight-T.edge?1:0;if(ex||ey){if(!A.line&&ex)A.x=clamp(A.x+T.edgeV*d,A.x0,A.x1);if(ey)A.z=clamp(A.z+T.edgeV*.5*d,T.z[0],T.z[1])}}
  if(A.kind==='ult'&&!A.line){A.x0=A.v.x+10;A.x1=A.v.x+A.S.reach;A.x=clamp(A.x,A.x0,A.x1)}
  A.el.style.setProperty('--a',Math.max(0,(1-A.t/T.sec)*100)+'%');A.el.classList.toggle('low',T.sec-A.t<T.warn);hits();if(A.t>=T.sec){end(A.over?'cancel':'fire');return dt}return A.slow?dt*T.slow:dt}
function draw(c,R){if(!A||!A.on||!A.L)return;const ok=A.ok&&!A.over,k=.97+.03*Math.sin(now()/110);c.save();c.imageSmoothingEnabled=true;c.fillStyle='rgba(12,8,22,.22)';c.fillRect(0,0,R.W,R.H);/* 바닥 표시: 어두운 테두리, 밝은 선, 그 위에 금색 그림 */const edge=()=>{c.globalAlpha=.75;c.lineWidth=7;c.strokeStyle='#1a0f06';c.stroke();c.globalAlpha=1;c.lineWidth=2.5;c.strokeStyle=ok?'#fff0b0':'#9a9a9a';c.stroke()};
  if(A.line){const v=A.v,rc=A.S.reach,w0=(A.S.m==='cone'?16:36)*A.big,w1=(A.S.m==='cone'?16+rc*.24:36)*A.big,p=(x,z)=>R.scr(x,0,z),a=p(v.x,v.z-w0),b=p(v.x+rc,A.z-w1),d=p(v.x+rc,A.z+w1),e=p(v.x,v.z+w0);c.globalAlpha=.2;c.fillStyle=ok?'#ffc53a':'#8a8a8a';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(d.x,d.y);c.lineTo(e.x,e.y);c.closePath();c.fill();edge();
    const m=p(v.x,v.z),n=p(v.x+rc,A.z),h=(Math.hypot(e.x-a.x,e.y-a.y)+Math.hypot(d.x-b.x,d.y-b.y))/2;c.globalAlpha=ok?.95:.5;if(!ok)c.filter='grayscale(1)';if(im.l.naturalWidth){c.translate(m.x,m.y);c.rotate(Math.atan2(n.y-m.y,n.x-m.x));const L=Math.hypot(n.x-m.x,n.y-m.y);c.drawImage(im.l,0,-h/2,L,h)}}
  else{const p=R.scr(A.x,0,A.z),l=R.scr(A.x-A.r,0,A.z),q=R.scr(A.x+A.r,0,A.z),t=R.scr(A.x,0,A.z-A.r),b=R.scr(A.x,0,A.z+A.r),rx=(q.x-l.x)/2,ry=Math.max(8,(b.y-t.y)/2),cy=(t.y+b.y)/2;c.globalAlpha=.2;c.fillStyle=ok?'#ffc53a':'#8a8a8a';c.beginPath();c.ellipse(p.x,cy,rx,ry,0,0,Math.PI*2);c.fill();edge();c.globalAlpha=ok?.95:.5;if(!ok)c.filter='grayscale(1)';if(im.o.naturalWidth)c.drawImage(im.o,p.x-rx*k,cy-ry*k,rx*2*k,ry*2*k)}
  c.restore();
  if(!A.over&&A.ok){const f=clamp(R.H*.04,15,22),p=R.scr(A.line?A.v.x+A.S.reach/2:A.x,0,A.z+(A.line?60:A.r)+14),s=Math.max(0,T.sec-A.t).toFixed(1);c.save();c.font=f+'px "Black Han Sans"';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#120a05';c.fillStyle=T.sec-A.t<T.warn?'#ff9c86':'#ffe9a8';c.strokeText(s,p.x,p.y+f*.6);c.fillText(s,p.x,p.y+f*.6);c.restore()}}
/* 화살: 숫자와 막대 위에 맨 나중에 */
function marks(c,R){if(!A||!A.on||!A.L)return;
  if(!A.over)for(const u of A.L){const p=R.scr(u.x,(u.topY||60)+4,u.z),s=clamp(R.H*.085,30,46);if(im.m.naturalWidth)c.drawImage(im.m,p.x-s/2,Math.max(R.H*.2,p.y-s*1.26-24)+Math.sin(now()/90)*3,s,s*1.26)}
  if(!A.ok||A.over){const f=clamp(R.H*.045,15,24);c.save();c.font=f+'px "Black Han Sans"';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#120a05';c.fillStyle=A.over?'#ffb0a0':'#e6dcc8';const p=R.scr(A.line?A.v.x+A.S.reach/2:A.x,0,A.z+(A.line?60:A.r)+14),s=A.over?'놓으면 취소':'맞을 상대가 없어요';p.x=clamp(p.x,f*5,R.W-f*5);c.strokeText(s,p.x,p.y+f*.6);c.fillText(s,p.x,p.y+f*.6);c.restore()}}
addEventListener('resize',()=>A&&end('cancel'));document.addEventListener('visibilitychange',()=>document.hidden&&A&&end('cancel'));
return{mount,press,tempo,draw,marks,T,can,get on(){return !!(A&&A.on)},get a(){return A}}})();
