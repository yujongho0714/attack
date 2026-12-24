/* 전투 장면 (2026-12-24). 종호 님: "Sd건담이나 그런 로봇대전 참고해서 하면되잖아 / 판위에있지만 그렇게 스킬발동되게"
   기술을 쓰면 판에서 둘만 크게 나오는 옆모습 장면으로 넘어감: 기 모으기 → 쏘기(화면이 따라감) → 맞기 → 체력 깎임 → 판으로.
   오토배틀과 카드 배틀 필살기가 같이 씀. 그림은 있던 것만: 맵(ui/map), 속성 배경(ui/cut), 기술(fxcup), 포켓몬 도트
   JDDuel.make({cv,dom,theme,o}) → step(dt) 가 false 를 돌려주면 끝. o={a:{A 시트,n,id,side,hp,max},b:{...},others:[시트],sk,q,lv,clv,dmg,long,skin(글꼴)} */
window.JDDuel=(()=>{
const F={long:{ht:1.12,after:1.05},short:{ht:.66,after:.72},wipe:.13,hold:.16,stop:.13,body:.46,dist:1.75};
const CUT={FIRE:'fire',WATER:'water',GRASS:'grass',ELECTRIC:'electric',ICE:'ice',PSYCHIC:'psychic',FAIRY:'psychic',DRAGON:'dragon',DARK:'dark',GHOST:'dark',POISON:'poison',BUG:'grass',GROUND:'ground',ROCK:'ground',FIGHTING:'fighting',NORMAL:'fighting',FLYING:'flying',STEEL:'ice'};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,eo=k=>1-(1-clamp(k,0,1))**3,eio=k=>{k=clamp(k,0,1);return k*k*(3-2*k)};
const IM={},img=u=>{if(!IM[u]){IM[u]=new Image();IM[u].src=u}return IM[u]},ok=i=>i&&i.complete&&i.naturalWidth>0;
const bgm=t=>'ui/map/'+t+'.webp',cut=t=>'ui/cut/'+(CUT[t]||'fighting')+'.webp';
let tmp=null;
/* 도트 한 칸 크게. g 땅 높이, h 몸 키(px) */
function spr(c,S,st,row,t,x,g,h,o={}){const a=S&&(S[st]||(st==='shoot'&&S.attack)||(st==='charge'&&S.attack)||(st==='hurt'&&S.idle)||S.idle||S.walk);if(!a||!a.im)return 0;const base=S.walk||S.idle||a,bp=Math.max(8,((base.bot||.8)-(base.top||.2))*(base.h||32)),k=h/bp*(o.k||1);
  let u=t*60,i=0;const n=a.n||a.cols,sum=a.d?a.d.slice(0,n).reduce((p,q)=>p+q,0):n*6;if(o.once)u=Math.min(u,sum-.01);else u%=sum;for(;i<n-1;i++){const d=(a.d&&a.d[i])||6;if(u<d)break;u-=d}if(o.fi!=null)i=Math.min(n-1,o.fi);
  const r=Math.min((a.rows||1)-1,row),w=a.w*k,hh=a.h*k,bot=a.bot||.8;c.save();c.translate(x,g);if(o.rot)c.translate(0,-h/2),c.rotate(o.rot),c.translate(0,h/2);c.scale(o.sx||1,o.sy||1);c.imageSmoothingEnabled=false;if(o.a!=null)c.globalAlpha=o.a;
  c.drawImage(a.im,i*a.w,r*a.h,a.w,a.h,-w/2,-hh*bot,w,hh);
  if(o.c&&o.c[3]>.01){tmp=tmp||document.createElement('canvas');const x2=tmp.getContext('2d');if(tmp.width!==a.w||tmp.height!==a.h){tmp.width=a.w;tmp.height=a.h}x2.globalCompositeOperation='source-over';x2.clearRect(0,0,a.w,a.h);x2.drawImage(a.im,i*a.w,r*a.h,a.w,a.h,0,0,a.w,a.h);x2.globalCompositeOperation='source-in';x2.fillStyle=`rgb(${o.c.slice(0,3).map(v=>Math.min(255,v*255)|0)})`;x2.fillRect(0,0,a.w,a.h);c.globalAlpha=(o.a??1)*Math.min(1,o.c[3]);c.drawImage(tmp,-w/2,-hh*bot,w,hh)}c.restore();return hh}
function txt(c,s,x,y,f,col,al,font){c.font=`${font||'"Black Han Sans"'}`.includes('px')?font:`${Math.round(f)}px ${font||'"Black Han Sans"'}`;c.textAlign=al||'left';c.lineJoin='round';c.lineWidth=Math.max(3,f*.24);c.strokeStyle='#120a10';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)}
function make({W,H,theme,o,snd,top,bottom,padR}){const T=o.long?F.long:F.short,dir=o.a.side==='me'?1:-1,m=o.q?o.q.m:'hit',D={t:0,real:0,done:false,hit:0,hold:0,stop:0,shake:0,out:0};
  /* 장면 띠: 세로 화면은 가운데, 가로 화면은 거의 전체 */
  let land,bh,y0,gy,body,un,tx;const ax=0,sideA=dir>0?.33:.67,sideB=dir>0?.67:.33;function lay(){land=W>H;bh=land?H:Math.min(H*.5,W*1.04);y0=land?0:Math.max(top||0,(H-(bottom||0)-bh)*.42);gy=y0+bh*(land?.74:.76);body=Math.min(bh*F.body,W*.42);un=body*1.12;tx=dir*W*F.dist}lay();
  const ht=T.ht,tf=m==='shot'||m==='spin'?ht-.44:ht-.16,end=ht+T.after+(o.ko?.35:0),col=o.col||'#ffe27a';img(bgm(theme));img(bgm('meadow'));img(cut(o.sk.t));
  const f=o.q?{q:o.q,lv:o.lv||0,clv:o.clv||0,ht,t:0,dir}:null,vb={end:null};
  const camAt=t=>{const c0=ax-sideA*W,c1=tx-sideB*W;let k;if(m==='shot'||m==='spin')k=eio((t-tf)/(ht-tf));else if(m==='hit')k=eio((t-ht+.3)/.3);else if(m==='strike'||m==='rise')k=eio((t-ht+.5)/.16);else k=eio((t-ht+.13)/.17);return mix(c0,c1,k)};
  function step(dt){D.real+=dt;if(D.out)return D.real-D.out<F.wipe;if(D.real<F.wipe)return true;let k=dt;if(D.stop>0){D.stop-=dt;k*=.05}else if(D.hold>0){D.hold-=dt;k*=.05}
    const t0=D.t;D.t+=k;if(f)f.t=D.t;D.shake=Math.max(0,D.shake-dt);
    if(t0<.06&&D.t>=.06)snd&&snd('cast');if(o.long&&!D.held&&D.t>=ht-.04){D.held=1;D.hold=F.hold;snd&&snd('hush')}if(!D.fired&&D.t>=tf){D.fired=1;snd&&snd('fire')}
    if(!D.hit&&D.t>=ht){D.hit=1;D.stop=F.stop;D.shake=o.long?.42:.26;if(window.JDFeel)JDFeel.end(vb,o.sk.t,dir,1);snd&&snd('hit')}
    if(D.t>=end){D.out=D.real;snd&&snd('back')}return true}
  function skip(){if(D.real<.25)return;if(!D.hit&&D.t<ht-.05){D.t=ht-.03;D.held=1}else if(D.t>ht+.25&&!D.out)D.out=D.real}
  function draw(c,dt){const t=D.t,sh=D.shake>0?D.shake*bh*.09:0,sx=(Math.random()-.5)*sh,sy=(Math.random()-.5)*sh;c.setTransform(c._s||1,0,0,c._s||1,0,0);
    const w0=D.real<F.wipe?D.real/F.wipe:1,w1=D.out?1-clamp((D.real-D.out)/F.wipe,0,1):1,op=Math.min(w0,w1);c.clearRect(0,0,W,H);c.fillStyle=`rgba(8,6,12,${.86*op})`;c.fillRect(0,0,W,H);
    /* 열리고 닫히는 비스듬한 틈 */
    const hh=bh/2*eo(op),cy=y0+bh/2,sl=land?0:bh*.05*(1-op);c.save();c.beginPath();c.moveTo(0,cy-hh+sl);c.lineTo(W,cy-hh-sl);c.lineTo(W,cy+hh-sl);c.lineTo(0,cy+hh+sl);c.closePath();c.clip();
    const cam=camAt(t)+(D.hit?dir*Math.min(body*.3,W*.12)*eo((t-ht)/.3):0),X=x=>x-cam+sx,B=ok(img(bgm(theme)))?img(bgm(theme)):img(bgm('meadow')),E=img(cut(o.sk.t));
    /* 배경: 맵이 옆으로 이어짐(거울로 붙임), 몸보다 천천히 */
    c.fillStyle='#20303a';c.fillRect(0,y0,W,bh);if(ok(B)){const s=bh*1.16/B.height,bw=B.width*s,off=-(cam*.55)+W/2,i0=Math.floor(-off/bw)-1;c.imageSmoothingEnabled=true;for(let i=i0;i<i0+4+W/bw;i++){const x=off+i*bw;if(x>W||x+bw<0)continue;c.save();c.translate(x+(i&1?bw:0),0);c.scale(i&1?-1:1,1);c.drawImage(B,0,y0-bh*.13+sy*.5,bw+1,bh*1.16);c.restore()}}
    /* 속성 배경: 기를 모을 때와 맞는 순간 */
    const e1=clamp(t/.12,0,1)*(1-clamp((t-(tf-.02))/.12,0,1))*(o.long?.96:.7),e2=D.hit?clamp(1-(t-ht)/.42,0,1)*.9:0,ea=Math.max(e1,e2);if(ea>0&&ok(E)){const s=Math.max(W*1.2/E.width,bh*1.2/E.height)*(1+.06*(e2?t-ht:t)),ew=E.width*s,eh=E.height*s;c.globalAlpha=ea;c.save();const fx=e2>e1?(dir>0?sideB:sideB):sideA;c.translate(W*fx,gy-body*.5);if(dir<0)c.scale(-1,1);c.drawImage(E,-ew*(e2>e1?.6:.3),-eh*.5,ew,eh);c.restore();c.globalAlpha=1}
    /* 휙 지나가는 줄: 화면이 옮겨 갈 때 */
    const v=Math.abs(camAt(t+.016)-cam)/W;if(v>.02&&!D.hit){c.globalAlpha=Math.min(.5,v*5);c.fillStyle='#fff';for(let i=0;i<26;i++){const y=y0+((i*37.7+Math.floor(D.real*30)*13.1)%100)/100*bh,l=W*(.2+(i*17%10)/14),x=((i*71.3+Math.floor(D.real*30)*53.7)%130)/100*W-W*.15;c.fillRect(x,y,l,1+(i%3))}c.globalAlpha=1}
    const shd=(x,k=1)=>{c.fillStyle='rgba(8,6,16,.38)';c.beginPath();c.ellipse(X(x),gy+body*.03+sy,body*.42*k,body*.1*k,0,0,7);c.fill()};
    /* 맞는 쪽 뒤에 같이 맞는 친구들 */
    const rB=dir>0?6:2,rA=dir>0?2:6,since=t-ht;(o.others||[]).slice(0,2).forEach((S,i)=>{const x=tx+dir*body*(.62+.5*i),g=gy-body*(.2+.1*i),j=D.hit&&since<.35?(Math.floor(since*50)%2?1:-1)*body*.03:0;c.save();spr(c,S,D.hit?'hurt':'idle',rB,D.real,X(x)+j,g+sy,body*.66,{c:D.hit&&since<.12?[1,1,1,.7]:[.1,.1,.2,.28]});c.restore()});
    let againA=null,againB=null; /* 큰 이펙트에 몸이 묻히지 않게 한 번 더 비쳐 보이게 */
    /* 맞는 쪽 */
    {let P=null;if(vb.end&&window.JDFeel)P=JDFeel.pose(vb,D.stop>0?dt*.05:dt);const kn=D.hit?body*.3*eo(since/.3)*dir:0,j=D.stop>0?(Math.floor(D.real*60)%2?1:-1)*body*.045:0,dead=o.ko&&since>.5?clamp((since-.5)/.4,0,1):0;shd(tx+kn);
      againB=[c,o.b.A,o.ko&&since>.5?'faint':D.hit&&since<.7?'hurt':'idle',rB,o.ko&&since>.5?since-.5:D.real,X(tx+kn)+j+(P?P.x*body*.5:0),gy+sy-(P?P.y*body*.3:0),body*(o.b.size||1),{once:o.ko&&since>.5,rot:P?P.r:0,sx:(D.stop>0?1.14:1)*(P?P.sx:1),sy:(D.stop>0?.88:1)*(P?P.sy:1),a:1-dead,c:D.hit&&since<.05?[1,1,1,.85]:P&&P.c?P.c:null}];spr(...againB)}
    /* 쏘는 쪽 */
    {const dash=m==='hit'?eio((t-ht+.3)/.3)*(D.hit?1-eio((since-.25)/.4):1):0,x=mix(ax,tx-dir*body*.85,dash),ch=t<tf,st=ch?'charge':t<ht+.3?(m==='hit'?'attack':'shoot'):'idle',lean=ch?-dir*.05*Math.sin(clamp(t/tf,0,1)*Math.PI/2):0,rec=!ch&&m!=='hit'?-dir*body*.1*(1-clamp((t-tf)/.4,0,1)):0,pu=ch&&o.long?1+.05*Math.sin(t*34)*clamp(t/tf,0,1):1;shd(x);
      if(dash>.02&&dash<.98)for(let i=3;i>0;i--)spr(c,o.a.A,'attack',rA,t,X(x-dir*body*.32*i),gy+sy,body*(o.a.size||1),{a:.16*(4-i),fi:1});
      const au=o.q&&o.q.el&&o.q.el.au;if(ch&&au&&window.CUPFX&&CUPFX.fr){const q=clamp(t/(tf*.7),0,1);c.globalCompositeOperation='screen';CUPFX.fr(c,au,Math.floor(t*14)%au.n,X(x),gy-body*.48+sy,body*(1.5+.5*q),{a:.75*q,rot:-t*3});c.globalCompositeOperation='source-over'}
      againA=[c,o.a.A,st,rA,ch?t:t-tf,X(x)+rec,gy+sy,body*(o.a.size||1)*pu,{once:!ch&&st!=='idle',rot:lean,c:ch?[1.2,1.2,1.1,.12+.12*Math.sin(t*30)]:null}];spr(...againA)}
    /* 기술: 카드 배틀과 같은 입체 이펙트를 크게 */
    if(f&&window.CUPFX&&CUPFX.ready){const Lx=tx-ax,L=Math.abs(Lx),p=(k,h,l)=>[X(ax+dir*body*.1+(Lx-dir*body*.1)*k)+l*un*.3*dir,gy-h*un*.82+l*un*.34+sy,un*(1+l*.12)],a=p(0,.5,0),b=p(1,.5,0);try{CUPFX.draw(c,f,{cx:a[0],cy:a[1],tx:b[0],ty:b[1],gy:gy+sy,bh:body,W,H,len:L/un,p,soft:.6})}catch(e){}c.globalAlpha=1;c.globalCompositeOperation='source-over'}
    {const ov=(z,k)=>{if(z&&k>.02){z[8]={...z[8],a:(z[8].a??1)*k};spr(...z)}};if(againA&&t<tf)ov(againA,.62);if(againB&&D.hit)ov(againB,.7*clamp((since-.1)/.2,0,1))}
    if(D.hit&&since<.07&&D.stop>0){c.fillStyle='rgba(255,255,255,.28)';c.fillRect(0,y0,W,bh)}
    /* 피해 숫자 */
    if(D.hit&&o.dmg){const q=clamp((D.real-(D.hr||(D.hr=D.real)))/.28,0,1),s=clamp(body*.34,28,74)*(1+.9*(1-eo(q))),n=Math.round(o.dmg*(.35+.65*eo(q))),ny=gy-body*1.12-body*.12*eo(q),nm=(land?H*.115+bh*.03+10:y0)+s*1.02;txt(c,n,X(tx)+dir*body*.05,Math.max(ny,nm)+sy,s,o.long?'#ffd84a':'#fff2c8','center',o.font)}
    c.restore();
    /* 위아래 테두리 */
    if(!land){c.fillStyle=col;c.fillRect(0,cy-hh-3,W,3);c.fillRect(0,cy+hh,W,3)}
    /* 이름과 체력: 왼쪽 우리, 오른쪽 상대 */
    if(op>=1){const hb=(u,left,cur)=>{const w=W*(land?.3:.42),h=Math.max(8,bh*.03),x=left?W*.03:W*.97-w-(land?(padR||0):0),y=land?H*.115:y0-h*2-(top?4:12);const fs=clamp(bh*.055,14,24);txt(c,u.n,left?x:x+w,y-h*.9-3,fs,'#fff2cc',left?'left':'right',o.font);const u2=Math.max(2,Math.round(h/5));JDBar(c,Math.round(x),Math.round(y+u2),Math.round(w-u2*3),u2*6,cur/u.max,u.hp/u.max,left?'#2f9bf0':'#ea4436',{u:u2,d:3,right:!left,n:8})};
      const cb=o.b.hp-(D.hit?(o.dmg||0)*eo((t-ht-.12)/.35):0);hb(o.a,dir>0,o.a.hp);hb(o.b,dir<0,Math.max(0,cb));
      /* 대사 칸: 로봇대전처럼 누가 무슨 기술을 쓰는지 */
      const q=eo((D.real-F.wipe)/.16),bw=land?W*.5:W-20,bh2=land?H*.2:Math.min(104,H*.13),bx=land?(dir>0?W*.03:W*.97-bw):10,by=(land?H-bh2-H*.05:cy+hh+16)+(1-q)*20,al=q*(land&&D.hit?clamp(1-(t-ht-.3)/.3,0,1):1),pw=bh2*1.05;c.globalAlpha=al;c.fillStyle='#0c0810';c.fillRect(bx-3,by-3,bw+6,bh2+6);c.fillStyle='#241a2c';c.fillRect(bx,by,bw,bh2);c.fillStyle=col;c.fillRect(bx,by,bw,3);c.fillRect(bx,by+bh2-3,bw,3);
      const px=dir>0?bx:bx+bw-pw;c.save();c.beginPath();c.rect(px+4,by+6,pw-8,bh2-12);c.clip();if(ok(E)){c.drawImage(E,px-pw*.2,by,bh2*E.width/E.height,bh2)}spr(c,o.a.A,t<tf?'charge':'idle',dir>0?1:7,D.real,px+pw/2,by+bh2*1.02,bh2*1.05,{});c.restore();
      const fx2=clamp(bh2*.36,20,40),L=dir>0,tx2=L?bx+pw+12:bx+bw-pw-12,mw=bw-pw-24;let fs=fx2;c.font=o.font&&o.font.includes('px')?o.font:`${fs}px ${o.font||'"Black Han Sans"'}`;const tw=c.measureText(o.sk.n+'!').width;if(tw>mw)fs*=mw/tw;txt(c,o.a.n,tx2,by+bh2*.34,fx2*.62,'#ffd9a0',L?'left':'right',o.font);txt(c,o.sk.n+'!',tx2,by+bh2*.78,fs,'#fff6da',L?'left':'right',o.font);c.globalAlpha=1}}
  return {step,draw,skip,resize(w,h,t,b){W=w;H=h;top=t;bottom=b;lay()},get W(){return W},get H(){return H},get done(){return !!D.out&&D.real-D.out>=F.wipe},D,ht}}
return {F,make,preload(theme,types){img(bgm(theme));for(const t of types)img(cut(t))}}})();
