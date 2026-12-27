/* 정도 카드 · 전투 기술 연출 (2026-12-23)
   종호 님이 기술 이펙트 월드컵(fxcup/)에서 매긴 순위를 카드 등급에 나눠 쓴다. 그림: fxcup/a/, 순위표: fxrank.json
   이 파일은 배치·움직임·시간만 정한다. 그림의 가로세로 비율은 바꾸지 않는다.
   순위 → 등급: 1위 UR·IM / 2위 SSR·SAR / 3위 SR·AN / 4위 AR·S / 5위 RR·R (C·U는 기술 없음)
   강화(lv): 1 커짐·잔상·한 번 더 터짐 / 2 기 모으기 / 3 줄줄이 폭발 / 4 마무리 큰 폭발. ex 필살기는 4단계 연출 */
(function(){
'use strict';
const CFG={size:1.65,grow:.09,beamHold:.55,hitSize:1.6,ultLv:4,maxLive:7,maxLiveLow:4,
  RANK:{UR:0,IM:0,SSR:1,SAR:1,SR:2,AN:2,AR:3,S:3,RR:4,R:4}};
const EL={FIRE:'fire',WATER:'water',ELECTRIC:'elec',ICE:'ice',GRASS:'grass',PSYCHIC:'psychic',GHOST:'ghost',DARK:'dark',DRAGON:'dragon',FAIRY:'fairy',FIGHTING:'fighting',FLYING:'flying',POISON:'poison',ROCK:'rock',GROUND:'rock',BUG:'bug',STEEL:'steel',NORMAL:'normal'};
/* 발사 방식(rzmoves의 kd) → 월드컵 방식. 없으면 뒤에 적힌 것으로 */
const KD={beam:'beam',shot:'shot',volley:'shot',lob:'shot',statusShot:'shot',skyStrike:'strike',cone:'cone',burst:'rise',groundArea:'rise',field:'rise',zone:'rise',vortex:'rise',cloud:'rise',strike:'hit',dash:'hit',leap:'hit',vanish:'hit',roll:'hit'};
const KK={beam:'beam',projectile:'shot',delayed:'strike',zone:'rise',pulse:'rise',melee:'hit',leap:'hit',vanish:'hit',roll:'hit'};
const ALT={beam:['beam','cone','shot'],cone:['cone','beam','shot'],shot:['shot'],spin:['spin','shot'],strike:['strike','rise','hit'],rise:['rise','strike','hit']};
const SPINID=/shuriken|leaf|razor|cutter|disc|gyro|spin|aircutter|airslash|psychocut|crosspoison/;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
let D=null;const IM={};let base='fxcup/a/';
const img=p=>{if(!IM[p]){const i=new Image();i.decoding='async';i.src=base+p;IM[p]=i}return IM[p]},rdy=i=>i.complete&&i.naturalWidth>0;
const fitH=(s,h,w)=>Math.min(h,w*s.h/s.w);
function fr(g,s,i,x,y,h,o){const im=img(s.p);if(!rdy(im))return;o=o||{};i=clamp(i,0,s.n-1);const w=h*s.w/s.h;g.save();g.translate(x,y);if(o.rot)g.rotate(o.rot);if(o.s)g.scale(o.s,o.s);if(o.a!=null)g.globalAlpha=clamp(o.a,0,1);g.imageSmoothingEnabled=!s.x;g.drawImage(im,i*s.w,0,s.w,s.h,-w*(o.ax==null?.5:o.ax),-h*(o.ay==null?.5:o.ay),w,h);g.restore()}
/* 내려치기에서 위에서 떨어지는 그림이 아니라 기둥이면 처음부터 맞는 자리에 선다 */
function pick(sk,rar,mv){const E=D&&D[EL[sk.t]||'normal'];if(!E)return null;const r=CFG.RANK[rar]??4;
  let m=KD[mv&&mv.kd]||KK[sk.k]||'shot';if(KK[sk.k]==='hit')m='hit';else if(sk.k==='pulse'&&m!=='cone')m='rise';if(m==='shot'&&SPINID.test(sk.id))m='spin';
  const list=m==='hit'?['hit']:ALT[m];
  for(const q of list){if(q==='hit'){const L=E.m.shot||[];const c=L[Math.min(r,L.length-1)];const S=E.m.spin;if(c&&c.h)return {e:EL[sk.t]||'normal',el:E,m:'hit',c,sw:S&&S.length?S[Math.min(r,S.length-1)].g:null};continue}
    const L=E.m[q];if(L&&L.length)return {e:EL[sk.t]||'normal',el:E,m:q,c:L[Math.min(r,L.length-1)]}}
  return null}
const files=q=>[q.e==='ice'?{p:'gs_ice1.webp'}:null,q.sw,q.m==='hit'?null:q.c.g,q.c.b,q.c.h,q.el.au,q.el.fi].filter(Boolean).map(x=>x.p);
const CUPFX={CFG,ready:false,
  async load(){if(D)return true;if(!window.FX25)await new Promise(r=>{const e=document.createElement('script');e.src='fx25.js?v=5';e.onload=e.onerror=r;document.head.append(e)});try{D=await (await fetch('fxrank.json?v=3')).json();this.ready=true}catch(e){this.ready=false}return this.ready},
  pick,fr,
  /* 보통 공격용 작은 그림: 속성의 날아가는 것 g, 맞는 것 h, 휘두르는 것 s */
  basic(t,r){const E=D&&D[EL[t]||'normal'];if(!E)return null;const L=E.m.shot||[],c=L[Math.min(r??4,L.length-1)],S=E.m.spin||[],w=S[Math.min(r??4,S.length-1)];return {g:c&&c.g||w&&w.g,h:c&&c.h||w&&w.h,s:w&&w.g}},fitH,
  /* 두 덱이 쓸 그림만 미리 받기 */
  async preload(units,MOVES,ms){if(!D)return;const set=new Set();for(const u of units)for(const s of [...(u.skills||[]),u.ult].filter(Boolean)){const q=pick(s,u.r,MOVES[s.id]);if(q)files(q).forEach(f=>set.add(f))}
    const all=[...set].map(p=>{const i=img(p);return i.decode?i.decode().catch(()=>{}):0});await Promise.race([Promise.all(all),new Promise(r=>setTimeout(r,ms||4000))])},
  /* f: {q,lv,ht(맞을 때까지 초),t,dir}  P: {cx,cy,tx,ty,gy,bh,H} 화면 좌표. 다 끝나면 false */
  draw(g,f,P){if(P.p&&window.FX25){let r;if(!P.low)r=FX25.draw(g,P.W,P.H,{...f.q,pal:FX25.pal(f.q.e,f.clv|0)},img,f.t,f.ht,f.lv,{p:P.p,len:P.len,soft:P.soft,mouth:P.mouth});if(r===true||r===false)return r}
    return this.flat(g,f,P)},
  /* 옛 납작한 연출: WebGL 이 안 되거나 느린 기기에서만 */
  flat(g,f,P){const {q,lv,ht,t}=f,c=q.c,m=q.m,el=q.el,bh=P.bh*CFG.size,eb=bh*(1+lv*CFG.grow),long=m==='beam'||m==='cone';
    const n0=c.h?c.h.n:c.g?c.g.n:8,hd=clamp(n0/14,.35,.7),e0=ht+CFG.beamHold,fin=ht+(long?.5:.38);
    const end=Math.max(long?e0+.14:0,ht+hd+(lv>2?.36:lv>0?.17:0),!c.h||m==='rise'||m==='strike'?ht+.75:0,lv>3?fin+.75:0);
    if(t>=end)return false;
    g.save();if(f.dir<0){g.translate(P.cx*2,0);g.scale(-1,1)}
    const cx=P.cx,tx=f.dir<0?P.cx*2-P.tx:P.tx,my=P.cy,ty=P.ty,gy=P.gy,x0=cx+bh*.22,L=Math.max(bh*.6,tx-cx);
    if(lv>1&&t<ht){const u=clamp(t/Math.max(.1,ht*.6),0,1);fr(g,el.au,Math.floor(t*16)%el.au.n,cx,my,fitH(el.au,bh*(1.15+lv*.1),1e9),{rot:-t*6,s:.6+.4*u,a:Math.min(1,u*2)*(1-clamp((t-ht*.7)/(ht*.3),0,1))})}
    if(m==='shot'||m==='spin'){if(t<ht){const k=t/ht,i=Math.floor(t*18)%c.g.n;for(let z=lv>0?1+Math.min(3,lv):0;z>=0;z--){const kk=k-z*.085;if(kk<0)continue;const x=x0+(tx-x0)*kk,y=my+(ty-my)*kk,al=z?.42-z*.08:1,sc=1-z*.09;
        if(m==='spin')fr(g,c.g,i,x,y,fitH(c.g,eb*.85,eb*1.05),{rot:-(t-z*.04)*17,a:al,s:sc});else fr(g,c.g,i,x,y,fitH(c.g,eb*.95,eb*1.5),{s:sc*Math.min(1,.5+kk*2),a:al,rot:Math.atan2(ty-my,tx-x0)})}}}
    else if(m==='beam'&&t<e0+.14){const s0=Math.max(0,ht-.16),k=clamp((t-s0)/Math.max(.05,ht-s0),0,1),fade=t>e0?1-(t-e0)/.14:1;if(t>s0){g.save();g.translate(cx,my);g.rotate(Math.atan2(ty-my,tx-cx));const len=Math.hypot(tx-cx,ty-my);
        if(c.b){const b=c.b,im=img(b.p);if(rdy(im)){let h=bh*.8*(1+lv*.13);const z=Math.min(h/b.h,(len+bh*.3)/((b.a+b.z)*.8));h=z*b.h;const xs=0,xe=xs+(len+bh*.22)*k,aw=b.a*z,zw=b.z*z,mw=b.m*z,fw=b.f*z;g.imageSmoothingEnabled=true;g.scale(1,fade*(.95+.05*Math.sin(t*70)));
            g.save();g.beginPath();g.rect(xs-1,-h,xe-xs+1,h*2);g.clip();const bs=xs+aw-fw,be=xe-zw+fw;if(be>bs){g.save();g.beginPath();g.rect(bs,-h,be-bs,h*2);g.clip();const off=(t*bh*9)%mw;for(let x=bs-mw+off;x<be;x+=mw)g.drawImage(im,b.a,0,b.m,b.h,x,-h/2,mw+.6,h);g.restore()}
            g.drawImage(im,0,0,b.a,b.h,xs,-h/2,aw,h);g.restore();const hw=Math.min(zw,xe-xs);if(hw>1){const cut=(zw-hw)/z;g.drawImage(im,b.a+b.m+cut,0,b.z-cut,b.h,xe-hw,-h/2,hw,h)}}}
        else{const h=fitH(c.g,eb*.9,1e9)*(c.g.w/c.g.h>5?.42:.85),w=h*c.g.w/c.g.h,i=Math.min(c.g.n-1,Math.floor((t-s0)/(e0+.14-s0)*c.g.n));g.beginPath();g.rect(bh*.18,-P.H,(len-bh*.18)*k,P.H*2);g.clip();for(let x=bh*.18;x<len;x+=w-1)fr(g,c.g,i,x,0,h,{ax:0,a:fade})}
        g.restore()}}
    else if(m==='cone'&&t<e0){const s0=Math.max(0,ht-.22);if(t>s0){const k=clamp((t-s0)/Math.max(.05,ht-s0),0,1),w=L*(.35+.65*k),h=w*c.g.h/c.g.w;fr(g,c.g,Math.floor((t-s0)*14)%c.g.n,x0-bh*.1,my+(ty-my)*.5,h,{ax:0,a:t>e0-.15?(e0-t)/.15:1})}}
    else if(m==='strike'){
      if(c.t==='pillar'){const n=c.g.n,d=n<4?.42:clamp(n/14,.45,.75),u=t-ht+.12;if(u>=0&&u<d)fr(g,c.g,Math.floor(u/d*n),tx,gy+bh*.1,fitH(c.g,Math.min(gy,eb*3.1),eb*2.6),{ay:1})}
      else if(c.t==='drop'){const u=t-ht+.14;if(u>=0&&u<.72){const im=img(c.g.p),h=Math.min(gy+bh*.14,eb*3.6),w=h*c.g.w/c.g.h,k=clamp(u/.14,0,1),a=u>.56?1-(u-.56)/.16:1;if(rdy(im)){g.save();g.globalAlpha=a;g.translate(tx,gy+bh*.14);g.scale(a,1);g.imageSmoothingEnabled=true;g.drawImage(im,-w/2,-h-(1-k)*h,w,h);g.restore()}}}
      else{const s0=Math.max(0,ht-.36);if(t>s0&&t<ht){const k=Math.pow((t-s0)/(ht-s0),1.4),up=bh*3,dx=c.t==='fall'?0:up*.9,sg=c.t==='diagL'?1:-1,sx=tx+sg*dx,sy=ty-up;fr(g,c.g,Math.floor(t*16)%c.g.n,sx+(tx-sx)*k,sy+(ty-sy)*k,fitH(c.g,eb*1.35,eb*1.35),{rot:c.t==='diagR'?Math.atan2(ty-sy,tx-sx):0})}}}
    else if(m==='rise'){const n=c.g.n,d=clamp(n/12,.55,.8),u=t-ht+.14;if(u>=0&&u<d)fr(g,c.g,Math.floor(u/d*n),tx,gy+bh*.16,fitH(c.g,eb*2.2,eb*2.3),{ay:1})}
    /* 몸으로 때리는 기술: 상대 앞에서 한 번 베고 터짐 */
    if(m==='hit'&&q.sw){const u=(t-ht+.14)/.3;if(u>=0&&u<1)fr(g,q.sw,Math.floor(t*18)%q.sw.n,tx-bh*(.35-.5*u),ty,fitH(q.sw,eb*1.25,eb*1.5),{rot:-u*5.5,s:.7+.5*u,a:u>.6?(1-u)/.4:1})}
    if(c.h&&t>=ht){const n=c.h.n,u=t-ht;if(u<hd)fr(g,c.h,Math.floor(u/hd*n),tx,ty,eb*CFG.hitSize);
      const X=lv>2?[[.13,-.55,.4],[.24,-.1,-.5],[.35,.12,.42]]:lv>0?[[.16,-.2,.3]]:[];for(const [dl,oy,ox] of X){const v=t-ht-dl;if(v>=0&&v<.36)fr(g,c.h,Math.floor(v/.36*n),tx+ox*bh,ty+oy*bh,eb*(lv>2?.95:.8),{a:.95})}}
    if(lv>3){const v=t-fin,n=el.fi.n;if(v>=0&&v<.75)fr(g,el.fi,Math.floor(v/.75*n),tx,gy+bh*.2,Math.min(gy*1.1,fitH(el.fi,bh*2.9,bh*3.1)),{ay:1})}
    g.restore();return true}};
window.CUPFX=CUPFX;
})();
