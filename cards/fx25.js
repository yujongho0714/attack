/* 정도 카드 · 2.5D 기술 연출 엔진 (2026-12-23)
   종호 님: "그림이 2.5d로 해봐 / 흘러가거나 발사가 되는 느낌이 아니라 멈춘 사진 같아"
   그림(fxcup/a)은 그대로 쓰고, 그림 속 무늬가 흐르게(WebGL) 하면서 기 모으기 → 발사 → 꿰뚫기 → 꼬리 빠지기로 움직인다.
   월드컵 화면(fxcup/)과 카드 배틀(fxskill.js)이 같이 쓴다. 한 장짜리 그림도, 칸이 여러 개인 그림도 된다.
   V.p(k,h,l): 쏘는 쪽(k=0)에서 맞는 쪽(k=1)까지, 높이 h, 옆으로 l (단위: 캐릭터 키) → [화면x, 화면y, 1단위의 픽셀] */
(function(){
'use strict';
/* 숫자는 여기만 고치면 됨 (초, 캐릭터 키 단위) */
const T={charge:.42,travel:{beam:.13,cone:.17,shot:.44,spin:.52,strike:.15,fall:.4,rise:.1,hit:.12},hold:{beam:.8,cone:.75,strike:.62},tail:.24,
  beamW:1.05,shotW:1.15,hitW:1.75,flow:{beam:7.5,cone:2.6,drop:2.8},mouth:.46,chest:.5};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,ease=k=>1-Math.pow(1-clamp(k,0,1),3),H=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
let cv,gl,pr,U,buf,TX=new Map(),ok=null,box,W=0,Hh=0;
const VS='attribute vec3 p;attribute vec2 uv;attribute vec4 c;uniform vec2 rs;varying vec2 v;varying vec4 k;void main(){v=uv;k=c;vec2 n=p.xy/rs*2.-1.;gl_Position=vec4(n.x*p.z,-n.y*p.z,0.,p.z);}';
/* kind 0 그림 / 1 부드러운 빛 / 2 바닥 고리 */
const FS=`precision highp float;varying vec2 v;varying vec4 k;uniform sampler2D tx;uniform vec4 r,r2;uniform float fm,kind,ph,amp,t,loop,add,gain,white,imp;uniform vec2 fl,cut,ax,soft;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec4 S(vec2 u,vec4 q){if(loop>.5)u.x=fract(u.x);vec2 e=step(vec2(0.),u)*step(u,vec2(1.));vec4 c=texture2D(tx,q.xy+clamp(u,.004,.996)*q.zw);return c*(loop>.5?e.y:e.x*e.y);}
void main(){
 if(kind>1.5){float d=length(v-.5)*2.;float a=smoothstep(.76,.9,d)*(1.-smoothstep(.91,1.,d))+.1*(1.-smoothstep(0.,.9,d));gl_FragColor=vec4(k.rgb*a*k.a,a*k.a*(1.-add));return;}
 if(kind>.5){vec2 q=(v-.5)*2.;float a=max(0.,1.-dot(q,q));a*=a;vec3 c=k.rgb+vec3(a*a*.8);gl_FragColor=vec4(c*a*k.a,a*k.a*(1.-add));return;}
 vec2 u=v;float al=dot(v,ax);
 vec2 w=vec2(n(v*vec2(5.,7.)+vec2(-t*3.1,t*1.7)),n(v*vec2(6.,5.)+vec2(-t*4.3,-t*2.1)+9.))-.5;u+=w*amp;
 vec2 f=fl;if(imp>0.){float m=smoothstep(.66,.86,v.y);f=mix(fl,vec2((v.x-.5)*.55,-.16),m*imp);}
 vec4 c;
 if(loop>.5||dot(f,f)<1e-6){c=S(u,r);if(fm>0.)c=mix(c,S(u,r2),fm);}
 else{float a=fract(ph),b=fract(ph+.5),m=abs(a*2.-1.);c=mix(S(u-f*(a-.5),r),S(u-f*(b-.5),r),m);}
 /* 끝을 너덜너덜하게: 앞은 뚫고 나가고 뒤는 빨려 나감 */
 float z=(n(vec2(al*9.-t*6.,dot(v,1.-ax)*7.))-.5)*soft.x*1.6;float e=smoothstep(cut.x-soft.x,cut.x+soft.x*.2,al+z)*(1.-smoothstep(cut.y-soft.x*.2,cut.y+soft.x,al+z));if(cut.x<=0.)e=1.-smoothstep(cut.y-soft.x*.2,cut.y+soft.x,al+z);if(cut.y>=1.)e=cut.x<=0.?1.:smoothstep(cut.x-soft.x,cut.x+soft.x*.2,al+z);
 float ps=1.+soft.y*(n(vec2(al*4.-t*9.,2.))-.4);c*=e*k.a;c.rgb*=k.rgb*gain*ps;c.rgb+=c.a*white;
 gl_FragColor=vec4(min(c.rgb,vec3(1.)),c.a*(1.-add));}`;
function init(){if(ok!==null)return ok;try{cv=document.createElement('canvas');gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true,depth:false});if(!gl)return ok=false;
  const S=(t,x)=>{const s=gl.createShader(t);gl.shaderSource(s,x);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};pr=gl.createProgram();gl.attachShader(pr,S(gl.VERTEX_SHADER,VS));gl.attachShader(pr,S(gl.FRAGMENT_SHADER,FS));
  ['p','uv','c'].forEach((n,i)=>gl.bindAttribLocation(pr,i,n));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error('link');gl.useProgram(pr);U={};for(const n of ['rs','tx','r','r2','fm','kind','ph','amp','t','loop','add','gain','white','imp','fl','cut','ax','soft'])U[n]=gl.getUniformLocation(pr,n);
  buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);for(const [i,n,o] of [[0,3,0],[1,2,12],[2,4,20]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,o)}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false});ok=true}catch(e){console.log('fx25',e);ok=false}return ok}
function tex(im){let x=TX.get(im);if(x){x.u=++TICK;return x}
  if(TX.size>70){const o=[...TX].sort((a,b)=>a[1].u-b[1].u).slice(0,25);for(const [k,v] of o){gl.deleteTexture(v.t);TX.delete(k)}}
  x={t:gl.createTexture(),w:im.naturalWidth||im.width,h:im.naturalHeight||im.height,u:++TICK};gl.bindTexture(gl.TEXTURE_2D,x.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  /* 그림의 대표 색 (빛·튀는 조각 색) */
  try{const c=document.createElement('canvas');c.width=32;c.height=16;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,32,16);const d=g.getImageData(0,0,32,16).data;let R=0,G=0,B=0,n=0;for(let i=0;i<d.length;i+=4){const a=d[i+3]/255,mx=Math.max(d[i],d[i+1],d[i+2]),mn=Math.min(d[i],d[i+1],d[i+2]),w=a*(mx-mn+12);R+=d[i]*w;G+=d[i+1]*w;B+=d[i+2]*w;n+=w}n=Math.max(1,n);const m=Math.max(R,G,B)/n||1;x.c=[R/n/m,G/n/m,B/n/m]}catch(e){x.c=[1,.9,.7]}
  TX.set(im,x);return x}
let TICK=0,Vv=[],tri=[];
function begin(w,h){w=Math.round(w);h=Math.round(h);if(cv.width<w||cv.height<h){cv.width=Math.max(w,cv.width);cv.height=Math.max(h,cv.height)}W=w;Hh=h;gl.viewport(0,cv.height-h,w,h);gl.scissor(0,cv.height-h,w,h);gl.enable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(U.rs,w,h);box=[1e9,1e9,-1e9,-1e9]}
function end(g){const x=clamp(Math.floor(box[0])-2,0,W),y=clamp(Math.floor(box[1])-2,0,Hh),x2=clamp(Math.ceil(box[2])+2,0,W),y2=clamp(Math.ceil(box[3])+2,0,Hh);if(x2>x&&y2>y)g.drawImage(cv,x,y,x2-x,y2-y,x,y,x2-x,y2-y)}
function vt(x,y,w,u,v,c){if(x<box[0])box[0]=x;if(x>box[2])box[2]=x;if(y<box[1])box[1]=y;if(y>box[3])box[3]=y;Vv.push(x,y,w,u,v,c[0],c[1],c[2],c[3])}
const WH=[1,1,1,1];
function quad(a,b,c,d,col){vt(...a,0,0,col);vt(...b,1,0,col);vt(...c,0,1,col);vt(...c,0,1,col);vt(...b,1,0,col);vt(...d,1,1,col)}
/* o: x(그림),r(칸),fl(흐름),ph,amp,cut,ax,... */
function flush(o){if(!Vv.length)return;o=o||{};const x=o.x;if(x)gl.bindTexture(gl.TEXTURE_2D,x.t);const f=(n,v)=>gl.uniform1f(U[n],v||0);f('kind',o.kind);f('ph',o.ph);f('amp',o.amp);f('t',o.t);f('loop',o.loop);f('add',o.add);f('gain',o.gain==null?1:o.gain);f('white',o.white);f('imp',o.imp);f('fm',o.fm);
  gl.uniform4f(U.r,...(o.r||[0,0,1,1]));gl.uniform4f(U.r2,...(o.r2||[0,0,1,1]));gl.uniform2f(U.fl,...(o.fl||[0,0]));gl.uniform2f(U.cut,...(o.cut||[0,1]));gl.uniform2f(U.ax,...(o.ax||[1,0]));gl.uniform2f(U.soft,...(o.soft||[.06,0]));
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(Vv),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,Vv.length/9);Vv=[]}
/* 서 있는 그림 한 장: 가운데(ax,ay 기준) x,y 에 폭 w 높이 h 픽셀 */
function spr(x,y,w,h,rot,a,ox,oy,col){const c=Math.cos(rot||0),s=Math.sin(rot||0),L=-w*(ox==null?.5:ox),Tp=-h*(oy==null?.5:oy),P=(i,j)=>{const X=L+i*w,Y=Tp+j*h;return[x+X*c-Y*s,y+X*s+Y*c,1]};const k=col||[1,1,1,1];quad(P(0,0),P(1,0),P(0,1),P(1,1),[k[0],k[1],k[2],k[3]*(a==null?1:a)])}
/* 줄기: k0~k1 을 따라 휘고, 멀수록 가늘어지는 띠. u 는 rep 번 되풀이 */
function ribbon(path,k0,k1,wd,u0,u1,al,N){N=N||22;let pr0=null;const q=[];for(let i=0;i<=N;i++){const f=i/N,k=mix(k0,k1,f),p=path(k),e=.004,p2=path(k+e),dx=p2[0]-p[0],dy=p2[1]-p[1],l=Math.hypot(dx,dy)||1,w=(typeof wd==='function'?wd(k,f):wd)*p[2]*.5;q.push([p[0]-(-dy/l)*w,p[1]-(dx/l)*w,p[0]+(-dy/l)*w,p[1]+(dx/l)*w,p[2],mix(u0,u1,f)])}
  const c=[1,1,1,al==null?1:al];for(let i=0;i<N;i++){const a=q[i],b=q[i+1],wa=1/a[4]*100,wb=1/b[4]*100;vt(a[0],a[1],wa,a[5],0,c);vt(b[0],b[1],wb,b[5],0,c);vt(a[2],a[3],wa,a[5],1,c);vt(a[2],a[3],wa,a[5],1,c);vt(b[0],b[1],wb,b[5],0,c);vt(b[2],b[3],wb,b[5],1,c)}}
/* 바닥에 눕힌 네모 (빛, 고리) */
function floor(V,k,l,rx,rz,col){const u=1/V.len,P=(i,j)=>{const p=V.p(k+i*rx*u,0,l+j*rz);return[p[0],p[1],100/p[2]]};quad(P(-1,-1),P(1,-1),P(-1,1),P(1,1),col)}
/* 길쭉한 빛 조각 */
function streak(x,y,vx,vy,len,w,col){const l=Math.hypot(vx,vy)||1,c=vx/l*len/2,s=vy/l*len/2,nx=-vy/l*w/2,ny=vx/l*w/2;quad([x-c-nx,y-s-ny,1],[x+c-nx,y+s-ny,1],[x-c+nx,y-s+ny,1],[x+c+nx,y+s+ny,1],col)}
const rgb=(c,a,w)=>[mix(c[0],1,w||0),mix(c[1],1,w||0),mix(c[2],1,w||0),a];
const cell=(s,i)=>{const h=.5/s.w;return[(i+h)/s.n,0,(1-2*h)/s.n,1]},fit=(s,h,w)=>Math.min(h,w*s.h/s.w);
/* 칸이 여러 개인 그림: 칸 사이를 섞어서 부드럽게 */
function anim(im,s,f,x,y,h,o){o=o||{};f=clamp(f,0,s.n-.001);const i=Math.floor(f),j=o.wrap?(i+1)%s.n:Math.min(s.n-1,i+1);spr(x,y,h*s.w/s.h*(o.sx||1),h,o.rot,o.a,o.ox,o.oy);flush({x:im,r:cell(s,i),r2:cell(s,j),fm:s.x||o.cutf?0:clamp((f-i-.7)/.3,0,1)*.6,amp:o.amp||0,t:o.t||0,gain:o.gain,white:o.white,add:o.add})}
const kindOf=(m,c)=>m==='strike'?(c.t==='drop'?'drop':c.t==='pillar'?'pillar':'fall'):m;
const travel=(m,c)=>{const k=kindOf(m,c);return k==='fall'?T.travel.fall:k==='drop'||k==='pillar'?T.travel.strike:T.travel[m]};
const FX={T,init,
  /* 발사까지 기다리는 시간을 넣은 "맞는 순간" */
  hit:(m,c,lv)=>T.charge+(lv>1?.32:0)+travel(m,c),
  end:(m,c,lv,ht)=>ht+((T.hold[m]||0)+(T.hold[m]?T.tail:0))+(lv>3?1.05:lv>2?.72:.62),
  ready(ims){return ims.every(i=>i.complete&&i.naturalWidth>0)},
  /* 바닥과 배경 (월드컵 화면) */
  ground(g,w,h,im,V,dim){if(!init())return false;begin(w,h);const x=tex(im),G=V.ground,P=(X,Z)=>{const p=V.w(X,0,Z);return[p[0],p[1],100/p[2]]};const c=[dim,dim,dim,1],n=6;for(let j=0;j<n;j++){const a=mix(G[1],G[3],j/n),b=mix(G[1],G[3],(j+1)/n),A=P(G[0],b),B=P(G[2],b),C=P(G[0],a),D=P(G[2],a),v0=1-(j+1)/n,v1=1-j/n;vt(...A,0,v0,c);vt(...B,1,v0,c);vt(...C,0,v1,c);vt(...C,0,v1,c);vt(...B,1,v0,c);vt(...D,1,v1,c)}flush({x});end(g);return true},
  /* q:{m,c,el} im:그림 찾는 함수 t:시작부터 초 ht:맞는 순간 V:시점. part: 0 뒤쪽(바닥 빛·기둥 뒤) 1 앞쪽. 끝나면 false */
  draw(g,w,h,q,im,t,ht,lv,V){
    const {m,c,el}=q,kd=kindOf(m,c),tr=travel(m,c),tf=Math.max(0,ht-tr),src=c.b?c.b:(m==='hit'?c.h:c.g);if(!src)return false;
    const need=[im(src.p)];if(c.h)need.push(im(c.h.p));if(!FX.ready(need))return true;if(!init())return null;
    const hold=T.hold[m]&&m!=='strike'?T.hold[m]:kd==='drop'?T.hold.strike:0,te=ht+hold,fin=te+(hold?.02:.2),big=1+lv*.09,X=tex(need[0]),col=X.c,HX=c.h?tex(need[1]):X;
    const tot=Math.max(te+T.tail,ht+.62+(lv>2?.36:lv?.17:0),lv>3?fin+.8:0);if(t>=tot)return false;
    begin(w,h);const u=1/V.len,A=V.p(0,T.mouth,0),B=V.p(1,T.chest,0),dir=B[0]>=A[0]?1:-1,scr=Math.atan2(B[1]-A[1],B[0]-A[0]);
    const mouth=.34*u,path=k=>V.p(k,mix(T.mouth,T.chest,k),0);
    const shootK=clamp((t-tf)/tr,0,1),alive=t>=tf&&t<te+T.tail,live=t>=ht&&t<te;
    /* ---------- 바닥에 비친 빛 ---------- */
    {const ch=clamp(t/Math.max(.05,tf),0,1);if(t<ht+.1&&m!=='rise')floor(V,mouth,0,.9*ch+.2,.75*ch+.2,rgb(col,.5*ch*(t>tf?1-(t-tf)/(tr+.1):1)));
      if(hold&&kd!=='drop'&&alive){const a=t>te?1-(t-te)/T.tail:1,k0=t>te?(t-te)/T.tail:0;for(let i=0;i<7;i++){const k=(i+.5)/7;if(k<shootK&&k>k0)floor(V,k,0,V.len/9,.62,rgb(col,(.34+.12*Math.sin(t*31+i*2.1))*a))}}
      if((m==='shot'||m==='spin')&&t>tf&&t<ht)floor(V,shootK,m==='spin'?Math.sin(shootK*3.14)*.8:0,.75,.6,rgb(col,.55));
      if(kd==='drop'||kd==='pillar'||kd==='fall'){const a=t<ht?clamp((t-tf*.2)/(ht*.8),0,1)*.55:clamp(1-(t-te)/.3,0,1)*.85;if(a>0)floor(V,1,0,1.35,1.1,rgb(col,a))}
      if(t>ht){const a=clamp(1-(t-ht)/.45,0,1);if(a>0)floor(V,1,0,1.9,1.5,rgb(col,.5*a,.1))}flush({kind:1,add:1});
      /* 충격 고리: 바닥을 따라 퍼짐 */
      const R=[[ht,2.6,.42]];if(t<ht)R.push([tf,1.2,.28]);if(hold)R.push([ht+.24,2.1,.4],[ht+.48,2.1,.4]);if(lv>2)R.push([ht+.13,3,.45]);if(lv>3)R.push([fin,4,.55]);
      for(const [s,r,d] of R){const v=(t-s)/d;if(v>0&&v<1&&(s!==tf||m!=='rise'))floor(V,s===tf&&t<ht?mouth*1.4:1,0,r*ease(v),r*ease(v)*.92,rgb(col,(1-v)*.8,.25))}flush({kind:2,add:1})}
    /* ---------- 기 모으기: 빛 조각이 입 앞으로 빨려 듦 ---------- */
    if(t<tf&&tf>.08&&m!=='hit'){const o=path(mouth),s=o[2],k=t/tf;for(let i=0;i<26;i++){const ph=(t*2.6+H(i))%1,an=H(i+40)*6.283+t*1.5,rr=(1-ph)*(1-ph)*(.75+.5*H(i+9))*s,x=o[0]+Math.cos(an)*rr,y=o[1]+Math.sin(an)*rr*.8;streak(x,y,-Math.cos(an),-Math.sin(an)*.8,s*.2*(1.2-ph),s*.045,rgb(col,ph*k*1.1,.35))}
      const p=s*(.25+.75*k)*(1+.08*Math.sin(t*50));spr(o[0],o[1],p*1.3,p*1.3,0,.9*k,.5,.5,rgb(col,1,.25));flush({kind:1,add:1});
      if(lv>1&&FX.ready([im(el.au.p)])){const hh=s*(1.25+lv*.15)*(.6+.4*k);anim(tex(im(el.au.p)),el.au,(t*16)%el.au.n,o[0],o[1],fit(el.au,hh,1e9),{rot:-t*6,a:Math.min(1,k*1.6),wrap:1})}}
    /* ---------- 빔 ---------- */
    if(m==='beam'&&alive){const wv=k=>{const p=path(k),j=Math.sin(k*9-t*26)*.018+Math.sin(k*21-t*41)*.01;return[p[0],p[1]+j*p[2],p[2]]};
      const k1=mix(mouth,1,ease(shootK)),k0=t>te?mix(mouth,1.02,Math.pow((t-te)/T.tail,1.3)):mouth,pin=t>te?1-.55*(t-te)/T.tail:1,pl=1+.07*Math.sin(t*47)+.05*Math.sin(t*83),wd0=T.beamW*big*pin*pl,wd=wd0,tp=t>te?(k,f)=>wd0*Math.min(1,.06+f*2.4):null;
      const open=t<ht+.1?1+.5*(1-clamp((t-tf)/(tr+.1),0,1)):1;
      if(k1>k0+.01){
        if(c.b){const b=c.b,tw=b.a+b.m+b.z,R=(a,n)=>[a/tw,0,n/tw,1],per=wd*b.m/b.h*u*.8;/* 몸통 한 무늬의 길이 */
          const uu=k=>k/per;
          /* 뒤 겹: 넓고 느리고 어둡게 → 앞 겹과 어긋나서 둥근 기둥처럼 보임 */
          ribbon(wv,k0,k1,tp?(k,f)=>tp(k,f)*1.32:wd*1.32,uu(k0)*.7-t*T.flow.beam*.42,uu(k1)*.7-t*T.flow.beam*.42,.5);flush({x:X,r:R(b.a,b.m),loop:1,amp:.05,t,gain:.6,add:1,soft:[.05,.5]});
          ribbon(wv,k0,k1,tp||wd*open,uu(k0)-t*T.flow.beam,uu(k1)-t*T.flow.beam,1);flush({x:X,r:R(b.a,b.m),loop:1,amp:.035,t,soft:[.05,.55]});
          ribbon(wv,k0,k1,tp?(k,f)=>tp(k,f)*.62:wd*.62,uu(k0)*1.3-t*T.flow.beam*1.7,uu(k1)*1.3-t*T.flow.beam*1.7,.55);flush({x:X,r:R(b.a,b.m),loop:1,amp:.03,t,add:1,soft:[.05,.8]});
          /* 총구: 계속 뿜어 나옴 */
          const o=wv(k0),mh=wd*o[2]*1.12*(1+.1*Math.sin(t*61)),mw=mh*b.a/b.h;if(t<te){const p2=wv(k0+.02);spr(o[0],o[1],mw,mh,Math.atan2(p2[1]-o[1],p2[0]-o[0]),1,.42,.5);flush({x:X,r:R(0,b.a),fl:[.22,0],ph:t*7,amp:.05,t,soft:[.06,.5]})}
          /* 앞머리: 날아갈 때는 뾰족하게, 맞은 뒤에는 부딪혀 튐 */
          const e=wv(k1),e0=wv(k1-.02),zh=wd*e[2]*(live?1.18:1.05),zw=zh*b.z/b.h;spr(e[0],e[1],zw*(shootK<1?1.35:1),zh,Math.atan2(e[1]-e0[1],e[0]-e0[0]),1,.72,.5);flush({x:X,r:R(b.a+b.m,b.z),fl:[.3,0],ph:t*8,amp:.05,t,gain:1.08,soft:[.06,.6]})}
        else{const f=((t-tf)*18)%Math.max(1,c.g.n);ribbon(wv,k0,k1,wd*1.1,0,Math.max(1,Math.round(V.len/(wd*c.g.w/c.g.h))),1);flush({x:X,r:cell(c.g,Math.floor(f)),loop:1,amp:.04,t,soft:[.05,.5]})}
        /* 줄기를 타고 날아가는 빛 조각 */
        for(let i=0;i<34;i++){const sp=1.9+1.6*H(i+3),k=mouth+((t*sp+H(i))%1)*(1-mouth);if(k>k1||k<k0)continue;const an=H(i+70)*6.283+t*9,rr=.3+.42*H(i+20),p=V.p(k,mix(T.mouth,T.chest,k)+Math.sin(an)*rr*.8,Math.cos(an)*rr);streak(p[0],p[1],B[0]-A[0],B[1]-A[1],p[2]*(.28+.3*H(i+5)),p[2]*.05,rgb(col,.85,.45))}flush({kind:1,add:1})}}
    /* ---------- 화염포(부채꼴) ---------- */
    else if(m==='cone'&&alive){const g0=c.g,k1=1.04,wa=V.len*1.02*g0.h/g0.w,wd=()=>Math.max(.95,Math.min(1.9,wa))*big*(1+.06*Math.sin(t*43)),pa=k=>{const p=path(k);return[p[0],p[1]+Math.sin(k*7-t*22)*.03*p[2]*k,p[2]]};
      const hi=shootK<1?mix(.1,1,ease(shootK)):1,lo=t>te?Math.pow((t-te)/T.tail,1.2):0,fr=g0.n>1?((t-tf)*15)%g0.n:0,r=cell(g0,Math.floor(fr));
      ribbon(pa,mouth*.7,k1,()=>wd()*1.28,0,1,.5);flush({x:X,r,fl:[.34,0],ph:t*T.flow.cone*.7+.2,amp:.09,t,cut:[lo,hi],soft:[.12,.6],gain:.6,add:1});
      ribbon(pa,mouth*.7,k1,wd,0,1,1);flush({x:X,r,r2:cell(g0,(Math.floor(fr)+1)%g0.n),fl:[.36,0],ph:t*T.flow.cone,amp:.075,t,cut:[lo,hi],soft:[.1,.7]});
      for(let i=0;i<40;i++){const sp=1.5+1.3*H(i+3),k=mouth+((t*sp+H(i))%1)*(1.08-mouth);if(k>hi||k<lo)continue;const p=V.p(k,mix(T.mouth,T.chest,k)+(H(i+11)-.4)*k*1.1+k*k*.12,(H(i+20)-.5)*k*1.3);streak(p[0],p[1],B[0]-A[0],B[1]-A[1]-p[2]*.2,p[2]*(.14+.18*H(i)),p[2]*.055,rgb(col,1-k*.5,.4))}flush({kind:1,add:1})}
    /* ---------- 날아가는 것 ---------- */
    else if((m==='shot'||m==='spin')&&t>=tf&&t<ht){const spn=m==='spin',at=k=>V.p(k,mix(T.mouth,T.chest,k)+Math.sin(k*3.14)*(spn?.12:.2),spn?Math.sin(k*3.14)*.8:0),K=k=>mix(mouth,1,Math.pow(k,1.25)),k=K(shootK),s=c.g;
      /* 꼬리 빛 */
      const kb=Math.max(mouth,k-.42*Math.min(1,shootK*2.4));if(k>kb+.01){ribbon(at,kb,k,(q,f)=>.62*big*f*f+.04,0,1,1,16);for(let i=0;i<Vv.length;i+=9){const f=Vv[i+3];Vv[i+5]=mix(col[0],1,f*.25);Vv[i+6]=mix(col[1],1,f*.25);Vv[i+7]=mix(col[2],1,f*.25);Vv[i+8]=f*(f>.72?(1-f)/.28:1)*.8;Vv[i+3]=.5}flush({kind:1,add:1})}
      for(let z=3+(lv>0?2:0);z>=0;z--){const kk=shootK-z*.06;if(kk<0)continue;const q=K(kk),p=at(q),p2=at(q+.01),sc=(1-z*.1)*Math.min(1,.55+kk*3),hh=fit(s,T.shotW*big*p[2]*(spn?.95:1.05),T.shotW*big*p[2]*(spn?1.1:1.6))*sc,sq=z||spn?1:1+.16*Math.sin(t*38);
        anim(X,s,((t-z*.03)*20)%s.n,p[0],p[1],hh/Math.sqrt(sq),{sx:sq*(spn?1:1.12),rot:spn?-(t-z*.03)*24*dir:Math.atan2(p2[1]-p[1],p2[0]-p[0]),a:z?.4-z*.055:1,wrap:1,amp:s.n<3?.05:0,t,add:z?.6:0,gain:z?1:1.08})}
      for(let i=0;i<30;i++){const born=H(i)*shootK,age=(shootK-born)*tr,q=K(born),p=at(q);if(age>.34)continue;const a=1-age/.34,x=p[0]+(H(i+5)-.7)*p[2]*age*2.2*dir,y=p[1]+(H(i+8)-.5)*p[2]*(.35+age*1.8);streak(x,y,B[0]-A[0],B[1]-A[1],p[2]*.22*a,p[2]*.055,rgb(col,a,.35))}flush({kind:1,add:1})}
    /* ---------- 내려치기 ---------- */
    else if(m==='strike'){const G=V.p(1,0,0),s=c.g,gs=G[2];
      if(kd==='drop'&&alive){const by=G[1]+gs*.2,hh=Math.max(gs*3.3,by*1.06),wq=hh*s.w/s.h,ww=clamp(wq,gs*1.3,gs*2.5)*big,k=ease(shootK),pl=1+.05*Math.sin(t*53),r=cell(s,0),hi=t<ht?mix(0,.74,k):mix(.74,1,clamp((t-ht)/.05,0,1)),lo=t>te?Math.pow((t-te)/T.tail,1.15)*.98:0;
        /* 떨어지는 동안은 더 가늘고 빠르게, 닿는 순간 확 퍼짐 */
        const q=t<ht?.62:1+.35*Math.max(0,1-(t-ht)/.12),ay=1;
        spr(G[0],by,ww*1.3*q*pl,hh,0,.5,.5,ay);flush({x:X,r,fl:[0,.3],ph:t*T.flow.drop*.7+.3,imp:1,amp:.05,t,cut:[lo,hi],ax:[0,1],soft:[.09,.6],gain:.6,add:1});
        spr(G[0],by,ww*q*pl,hh,0,1,.5,ay);flush({x:X,r,fl:[0,.34],ph:t*T.flow.drop,imp:1,amp:.035,t,cut:[lo,hi],ax:[0,1],soft:[.07,.7],gain:1.12,white:t>ht&&t<ht+.06?.35:0});
        for(let i=0;i<34;i++){const v=(t*(2.4+1.6*H(i+3))+H(i))%1;if(v>hi*1.3||v<lo)continue;const x=G[0]+(H(i+20)-.5)*gs*1.5,y=mix(-gs*.4,G[1],v);streak(x,y,0,1,gs*(.4+.4*H(i+5)),gs*.045,rgb(col,.75,.45))}flush({kind:1,add:1})}
      else if(kd==='pillar'&&t>=tf&&t<ht+.62){const v=(t-tf)/(ht+.62-tf),hh=fit(s,Math.min(G[1]*1.02,gs*3.3*big),gs*2.7*big);anim(X,s,v*s.n,G[0],G[1]+gs*.14,hh*(v<.12?.7+v*2.5:1),{oy:1,amp:.02,t,cutf:1});
        for(let i=0;i<20;i++){const z=(t*(2+H(i))+H(i+9))%1;streak(G[0]+(H(i+20)-.5)*gs*1.3,mix(G[1]-hh,G[1],z),0,1,gs*.35,gs*.045,rgb(col,.7*(1-v),.4))}flush({kind:1,add:1})}
      else if(kd==='fall'&&t>=tf&&t<ht){const k=Math.pow(shootK,1.6),sg=c.t==='fall'?0:c.t==='diagL'?1:-1,at=q=>{const p=V.p(1,T.chest,0),up=gs*3.1;return[p[0]+sg*up*.75*(1-q),p[1]-up*(1-q),p[2]*(1+.35*(1-q))]};
        ribbon(at,Math.max(-.2,k-.6),k,(q,f)=>.7*f+.05,0,1,1,12);for(let i=0;i<Vv.length;i+=9){const f=Vv[i+3];Vv[i+5]=col[0];Vv[i+6]=col[1];Vv[i+7]=col[2];Vv[i+8]=f*(f>.72?(1-f)/.28:1)*.8;Vv[i+3]=.5}flush({kind:1,add:1});
        for(let z=2;z>=0;z--){const p=at(Math.pow(Math.max(0,shootK-z*.05),1.6)),p2=at(1.05),hh=fit(s,1.45*big*p[2],1.45*big*p[2]);anim(X,s,(t*16)%s.n,p[0],p[1],hh*(1-z*.08),{rot:c.t==='diagR'?Math.atan2(p2[1]-p[1],p2[0]-p[0]):0,a:z?.35:1,wrap:1,add:z?.6:0})}}}
    /* ---------- 몸으로 때리기: 상대 앞을 크게 베고 지나감 ---------- */
    else if(m==='hit'&&q.sw&&FX.ready([im(q.sw.p)])){const s2=q.sw,z=(t-ht+.12)/.32;if(z>=0&&z<1){const sx=tex(im(s2.p));for(let j=2;j>=0;j--){const y=z-j*.07;if(y<0)continue;const p=V.p(1+(y*1.5-.75)*u,T.chest+.25-.5*y,(.5-y)*.7),hh=fit(s2,1.35*big*p[2],1.6*big*p[2]);anim(sx,s2,(t*18)%s2.n,p[0],p[1],hh*(.75+.4*y),{rot:-y*5.5*dir,a:(j?.35:1)*(y>.65?(1-y)/.35:1),wrap:1,add:j?.7:0})}}}
    /* ---------- 솟구치기: 땅을 뚫고 올라옴 ---------- */
    else if(m==='rise'){const s=c.g,L=[[0,0,0,1]];
      for(const [dl,x,z,sc] of L){const v=(t-tf-dl)/.72;if(v<0||v>=1)continue;const p=V.p(1+x*u,0,z),hh=fit(s,2.35*big*p[2]*sc,2.4*big*p[2]*sc)*(v<.15?.75+v*1.7:1);anim(X,s,v*s.n,p[0],p[1]+p[2]*.12,hh,{oy:1,amp:s.n<3?.04:.012,t,cutf:1})}
      if(t>tf){for(let i=0;i<32;i++){const a=(t-tf)-H(i)*.3;if(a<0||a>.55)continue;const an=H(i+4)*6.283,r=.2+a*1.7*H(i+6),p=V.p(1+Math.cos(an)*r*u,Math.max(0,a*(3.6+2*H(i+8))-a*a*7),Math.sin(an)*r);streak(p[0],p[1],Math.cos(an)*.4,-1+a*3,p[2]*.2,p[2]*.055,rgb(col,1-a/.55,.35))}flush({kind:1,add:1})}}
    /* ---------- 맞는 순간 ---------- */
    if(t>=ht){const p=V.p(1,T.chest,0),s=p[2],v=t-ht,hc=HX.c;
      /* 번쩍 */if(v<.12){const a=1-v/.12;spr(p[0],p[1],s*2.5*(1.2-a*.4),s*2.2*(1.2-a*.4),0,a*.62,.5,.5,rgb(hc,1,.25));flush({kind:1,add:1})}
      if(c.h){const n=c.h,d=clamp(n.n/14,.36,.6),hs=T.hitW*big*s;const one=(b,x,y,sc)=>{const z=(v-b)/d;if(z<0||z>=1)return;anim(HX,n,z*n.n,p[0]+x*s,p[1]+y*s,hs*sc*(z<.18?.72+z*1.9:1.06),{amp:.012,t})};
        one(0,0,0,1);if(hold&&kd!=='drop'){one(d*.82,.1,-.08,.82);one(d*1.64,-.06,.06,.95)}
        for(const [b,y,x] of lv>2?[[.13,-.55,.4],[.24,-.1,-.5],[.35,.12,.42]]:lv>0?[[.16,-.2,.3]]:[])one(b,x,y,lv>2?.6:.5)}
      /* 사방으로 튀는 조각: 앞으로 튀는 것은 크게 */
      const bursts=hold?[0,.22,.44,.66]:[0];for(const b of bursts)for(let i=0;i<(b?12:30);i++){const a=v-b,j=i+b*100,lf=.34+.3*H(j+2);if(a<0||a>lf)continue;const an=H(j)*6.283,sp=1.6+2.6*H(j+7),q=V.p(1+Math.cos(an)*sp*a*u*.8+.25*a*u,Math.max(.02,T.chest+a*(1.4+2.4*H(j+5))-a*a*6.5),Math.sin(an)*sp*a*.8);const e=1-a/lf;streak(q[0],q[1],Math.cos(an),-(1.4+2.4*H(j+5))/sp+a*5,q[2]*.24*(.4+e),q[2]*.07,rgb(hc,e,.4))}flush({kind:1,add:1})}
    if(lv>3){const v=(t-fin)/.75,n=el.fi;if(v>=0&&v<1&&FX.ready([im(n.p)])){const p=V.p(1,0,0);anim(tex(im(n.p)),n,v*n.n,p[0],p[1]+p[2]*.16,Math.min(p[1]*1.1,fit(n,p[2]*3,p[2]*3.2)),{oy:1,amp:.012,t})}}
    end(g);return true}};
window.FX25=FX;
})();
