/* 때리는 맛 (2026-12-24). 카드 배틀·오토배틀·축구가 같이 씀. 숫자는 F 한곳.
   종호 님: "내가 지금 만드는 게임에서 좀 배워봐 이펙트 같은 거 연출 방법"
   배운 것: 맞는 순간 멈춤 / 멈춘 동안 맞은 쪽이 떨고 눌림 / 필살기는 터지기 직전에 뜸 들임 / 마지막 한 방만 크게 / 속성마다 끝나는 법이 다름 / 이어 때리면 소리가 높아짐
   보이는 움직임만 다룸. 피해와 규칙은 안 바뀜. 새 그림도 없음 */
window.JDFeel=(()=>{
const F={
  stop:{skill:.055,big:.1,ult:.14},   /* 화면 전체가 멈추는 시간(초). 평타는 맞은 쪽만 멈춤 */
  calm:.2,low:.3,                     /* 지난 1초에 멈춘 합이 calm 을 넘으면 low 배로 줄임(뚝뚝 끊기지 않게) */
  pre:.28,preGap:3.5,                 /* 필살기가 터지기 직전 뜸. preGap 초 안에 또 오면 생략 */
  shiver:.09,squash:[1.2,.84],        /* 멈춘 동안 맞은 쪽이 떠는 폭, 눌리는 정도 */
  pitch:.02,pitchMax:.24};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,sin=Math.sin,PI=Math.PI;
/* 속성 -> 맞은 뒤 끝나는 법 */
const END={ICE:'freeze',PSYCHIC:'lift',FLYING:'lift',GROUND:'quake',ROCK:'quake',ELECTRIC:'beat',GHOST:'dark',DARK:'dark',WATER:'wash',GRASS:'bind',BUG:'bind',FIRE:'burn',FIGHTING:'combo',NORMAL:'combo',STEEL:'combo',POISON:'sway',DRAGON:'crush',FAIRY:'float'};
/* 걸리는 시간, 땅에 쿵 떨어지는 때(0~1) */
const D={freeze:[1,.72],lift:[1,.86],quake:[.75,.5],beat:[.72,0],dark:[.85,0],wash:[.85,0],bind:[.9,.6],burn:[1,0],combo:[.6,0],sway:[1.1,0],crush:[1,.92],float:[1.15,0]};
/* q 0~1 에서의 자세. y 뜨는 높이(몸 키의 몇 배), x 옆(몸 너비의 몇 배, 맞고 밀리는 쪽이 +), r 기울기, sx sy 눌림, c 색[r,g,b,세기], still 동작 멈춤 */
function shape(k,q){const o={y:0,x:0,r:0,sx:1,sy:1,c:null,still:0},out=1-q;
  if(k==='freeze'){if(q<.55){o.still=1;o.c=[.55,.9,1.3,.55];o.sy=1.03}else{const u=(q-.55)/.45;o.y=.45*sin(Math.min(1,u/.38)*PI)*(u<.38?1:0);o.r=.22*sin(u*14)*(1-u);o.c=[1.2,1.35,1.5,.5*(1-u)]}}
  else if(k==='lift'){const u=clamp(q/.72,0,1);o.y=q<.72?.95*(1-(1-u)**3):.95*(1-((q-.72)/.14)**2);if(q>.86){o.y=0;o.sy=1-.28*(1-(q-.86)/.14);o.sx=2-o.sy}else o.r=.32*sin(q*9);o.c=[1.05,.7,1.35,.3*out]}
  else if(k==='float'){o.y=.4*sin(q*PI)+.08*sin(q*PI*4)*out;o.r=.16*sin(q*PI*3);o.c=[1.4,.85,1.15,.35*out]}
  else if(k==='quake'){const u=q<.5?q/.5:(q-.5)/.5,h=q<.5?.6:.22;o.y=h*sin(u*PI);o.r=(q<.5?.16:-.08)*sin(u*PI);if(u<.12){o.sy=.82;o.sx=1.16}}
  else if(k==='beat'){const u=(q*3)%1,on=u<.45;o.x=on?.09*(Math.floor(u*20)%2?1:-1):0;o.sy=on?.9:1.03;o.c=on?[1.6,1.5,.7,.6*(1-q*.5)]:null;o.still=on?1:0}
  else if(k==='dark'){o.c=[.12,.05,.22,.72*Math.min(1,out*1.5)];o.sx=o.sy=1-.12*sin(q*PI);o.x=.05*sin(q*40)*out}
  else if(k==='wash'){o.x=.55*sin(Math.min(1,q*1.4)*PI*.5)*out;o.r=-.34*out*Math.min(1,q*8);o.c=[.55,.85,1.35,.35*out]}
  else if(k==='bind'){if(q<.6){o.sy=1-.3*Math.min(1,q*7);o.sx=1+.14*Math.min(1,q*7);o.x=.02*sin(q*70);o.c=[.6,1.15,.5,.35]}else{const u=(q-.6)/.4;o.sy=1+.16*sin(u*PI*2)*(1-u);o.y=.2*sin(u*PI)}}
  else if(k==='burn'){const p=.5+.5*sin(q*34);o.c=[1.5,.5+.25*p,.15,(.3+.3*p)*out];o.x=.04*sin(q*60)*out;o.sy=1+.05*p*out}
  else if(k==='combo'){const s=q<.25?0:q<.5?1:2,u=(q%.25)/.25;o.x=[.1,.2,.42][s]*(s<2?sin(u*PI):sin(Math.min(1,(q-.5)*2)*PI));o.r=[.12,-.14,.3][s]*(s<2?1-u:out);if(u<.3&&q<.8)o.sx=.9}
  else if(k==='sway'){o.r=.34*sin(q*PI*5)*out;o.x=.12*sin(q*PI*5)*out;o.c=[.85,.4,1.05,.4*out]}
  else if(k==='crush'){if(q<.34){o.sy=.62;o.sx=1.24;o.still=1}else{const u=(q-.34)/.58;o.y=u<1?.9*sin(u*PI):0;o.x=u<1?.3*u:.3*out/.08;o.r=u<1?.5*sin(u*PI):0}}
  return o}
/* 짧게 멈추기 */
let L=[],n=0,last=-9;
const api={F,END,
  stop(kind,now){let v=F.stop[kind]||0;L=L.filter(q=>now>=q[0]&&now-q[0]<1);if(L.reduce((a,q)=>a+q[1],0)>F.calm)v*=F.low;L.push([now,v]);return v},
  /* 뜸 들이기: 연달아 오면 0 */
  pre(st,now){if(st.preAt!=null&&now>=st.preAt&&now-st.preAt<F.preGap)return 0;st.preAt=now;return F.pre},
  rate(now){n=now-last>.8||now<last?0:now-last>.03?n+1:n;last=now;return 1+Math.min(F.pitchMax,n*F.pitch)},
  /* 끝나는 법 시작: v.end 에 넣어 두면 그릴 때 pose 가 읽음. dir 밀리는 쪽(+1 오른쪽), amp 세기 */
  end(v,t,dir,amp){const k=END[t]||'combo';if(v.end&&v.end.q<.5&&v.end.amp>(amp||1))return;v.end={k,q:0,dir:dir||1,amp:amp||1,thud:D[k][1]}},
  pose(v,dt,thud){const e=v.end;if(!e)return null;const q0=e.q;e.q+=dt/D[e.k][0];if(e.q>=1){v.end=null;return null}if(e.thud&&q0<e.thud&&e.q>=e.thud&&thud)thud(v,e);const o=shape(e.k,e.q),a=e.amp;o.x*=e.dir*a;o.y*=a;o.r*=-e.dir*a;o.sx=1+(o.sx-1)*a;o.sy=1+(o.sy-1)*a;return o},
  shape,reset(){L=[];n=0;last=-9}};
return api})();
if(typeof module!=='undefined')module.exports=window.JDFeel;
/* 입체 체력바 (종호 님 12/24 "체력바도 2.5d"): 두께 있는 통. 앞면·윗면·옆면, 줄어든 만큼 빈 통 속이 보임
   JDBar(c,x,y,w,h,k,lag,색,{u 도트 한 칸,d 두께(칸),right 오른쪽부터 참,n 칸 나누기}) */
window.JDBar=(()=>{const M={};const sh=(h,f)=>{const q=h+f;if(M[q])return M[q];const n=parseInt(h.slice(1),16),a=[n>>16,n>>8&255,n&255].map(v=>Math.round(f>0?v+(255-v)*f:v*(1+f)));return M[q]=`rgb(${a})`};
return (c,x,y,w,h,k,lag,col,o={})=>{const u=o.u||1,d=o.d||2,R=(X,Y,W,H,f)=>{c.fillStyle=f;c.fillRect(X,Y,W,H)},st=v=>Math.round(w*Math.max(0,Math.min(1,v))/u)*u,kw=k>0?Math.max(u,st(k)):0,lw=Math.max(kw,st(lag||0)),X=q=>o.right?x+w-q:x;
  /* 그림자, 테두리(윗면 따라 비스듬히) */
  R(x+u,y+h+u,w+d*u,u*1.5,'rgba(0,0,0,.32)');for(let i=0;i<=d;i++)R(x+(i-1)*u,y-(i+1)*u,w+2*u,h+2*u,'#0c080e');
  /* 빈 통: 속(어두움)과 안쪽 윗면 */
  R(x,y,w,h,'#2b2028');R(x,y,w,u,'#17101a');for(let i=1;i<=d;i++)R(x+i*u,y-i*u,w,u,i===d?'#5a4a58':'#40323f');for(let i=1;i<=d;i++)R(x+w+(i-1)*u,y-i*u+u,u,h-u,'#1c141c');
  const fill=(q,f)=>{if(q<=0)return;const a=X(q),b=Math.max(u,Math.round(h*.3/u)*u);R(a,y,q,h,f);R(a,y,q,u,sh(f,.45));R(a,y+h-b,q,b,sh(f,-.34));for(let i=1;i<=d;i++)R(a+i*u,y-i*u,q,u,sh(f,i===d?.62:.32));if(!o.right||q>=w)for(let i=1;i<=d;i++)R(a+q+(i-1)*u,y-i*u+u,u,h-u,sh(f,-.5))};
  if(lw>kw)fill(lw,'#fff0cc');fill(kw,col);
  if(o.n)for(let i=1;i<o.n;i++){const a=x+Math.round(w*i/o.n/u)*u;R(a,y,u,h,'rgba(12,8,14,.38)');for(let j=1;j<=d;j++)R(a+j*u,y-j*u,u,u,'rgba(12,8,14,.25)')}}})();
/* 가까이·멀리 (2026-12-26). 종호 님: "화면 스크롤이나 양손으로 스와이프 해서 크기 조절가능해야함 / 내가 만드는 던전게임처럼"
   두 손가락 벌리기·오므리기, 마우스 바퀴, + - 글쇠. 원정대·오토배틀·축구가 같이 쓰고, 정한 크기는 다음에도 그대로 */
window.JDZoom=(()=>{const Z={z:1,x:0,y:0,min:.7,max:1.7},cl=v=>Math.max(Z.min,Math.min(Z.max,v));try{Z.z=cl(+localStorage.getItem('jd_zoom')||1)}catch(e){}
  let kt=0;const keep=()=>{clearTimeout(kt);kt=setTimeout(()=>{try{localStorage.setItem('jd_zoom',Z.z.toFixed(3))}catch(e){}},300)};
  Z.set=v=>{v=cl(v);if(Math.abs(v-1)<.03)v=1;const r=v/Z.z;Z.z=v;keep();return r};
  /* o.skip 건너뛸 단추, o.cancel 두 손가락이 되면 하던 끌기 그만, o.at(배수,x,y) 고치는 화면에서 그 자리를 붙잡고 커지게, o.pan(dx,dy), o.done */
  Z.bind=(el,o={})=>{const F=new Map();let p=null;el.style.touchAction='none';const sp=()=>{const [a,b]=[...F.values()];return[Math.hypot(a.x-b.x,a.y-b.y),(a.x+b.x)/2,(a.y+b.y)/2]},go=(v,x,y)=>{const r=Z.set(v);if(o.at)o.at(r,x,y);if(o.done)o.done()};
    el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||o.skip&&e.target.closest(o.skip))return;F.set(e.pointerId,{x:e.clientX,y:e.clientY});if(F.size===2){const s=sp();p={d:s[0],z:Z.z,x:s[1],y:s[2],on:0};if(o.cancel)o.cancel();e.stopPropagation();e.preventDefault()}},true);
    el.addEventListener('pointermove',e=>{const f=F.get(e.pointerId);if(!f)return;f.x=e.clientX;f.y=e.clientY;if(!p||F.size!==2)return;e.stopPropagation();const s=sp();if(!p.on&&(Math.abs(s[0]-p.d)>14||o.pan&&Math.hypot(s[1]-p.x,s[2]-p.y)>10)){p.on=1;p.d=s[0];p.x=s[1];p.y=s[2]}if(!p.on)return;if(o.pan)o.pan(s[1]-p.x,s[2]-p.y);p.x=s[1];p.y=s[2];go(p.z*s[0]/Math.max(30,p.d),s[1],s[2])},true);
    for(const n of ['pointerup','pointercancel'])el.addEventListener(n,e=>{if(!F.delete(e.pointerId)||!p)return;if(F.size)e.stopPropagation();else{p=null;e.stopPropagation()}},true);
    el.addEventListener('wheel',e=>{if(o.skip&&e.target.closest(o.skip))return;e.preventDefault();go(Z.z*Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*.002),e.clientX,e.clientY)},{passive:false});
    Z.last={el,go}};
  addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA)$/.test(e.target.tagName||''))return;const k=e.key==='='||e.key==='+'?1.1:e.key==='-'||e.key==='_'?1/1.1:0;if(k&&Z.last&&Z.last.el.isConnected)Z.last.go(Z.z*k,innerWidth/2,innerHeight/2)});
  return Z})();
/* 기술 이름: 쓴 포켓몬 바로 위에 살짝. 종호 님 12/26 "스킬발동하면 스킬 명 살짝 쓴 캐릭터 위에 나옴" */
window.JDName=(c,n,col,x,y,f,t,T,W,o={})=>{const q=Math.min(1,t/.13),s=q<1?.55+.6*q:1+.15*Math.max(0,1-(t-.13)/.1),a=t>T-.25?Math.max(0,(T-t)/.25):1;f=Math.round(f);c.save();c.font=`${o.w||''} ${f}px ${o.ff||'"Black Han Sans"'}`;const w=c.measureText(n).width;x=Math.max(w/2+8,Math.min(W-w/2-8,x));y=Math.max(f*1.5+(o.top||0),y)-Math.min(1,t*5)*f*.25;c.globalAlpha=a;c.translate(Math.round(x),Math.round(y));c.scale(s,s);c.textAlign='center';c.lineJoin='round';c.fillStyle='#120c18';c.fillRect(-w*.32-2,f*.18-2,w*.64+4,Math.max(3,f*.14)+4);c.fillStyle=col;c.fillRect(-w*.32,f*.18,w*.64,Math.max(3,f*.14));c.lineWidth=Math.max(4,f*.28);c.strokeStyle='#120c18';c.strokeText(n,0,0);c.fillStyle=o.big?'#ffe27a':'#fff6dc';c.fillText(n,0,0);c.restore()};
