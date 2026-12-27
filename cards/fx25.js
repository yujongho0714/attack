/* 정도 카드 · 2.5D 기술 연출 엔진 (2026-12-23)
   종호 님: "그림이 2.5d로 해봐 / 흘러가거나 발사가 되는 느낌이 아니라 멈춘 사진 같아"
   그림(fxcup/a)은 그대로 쓰고, 그림 속 무늬가 흐르게(WebGL) 하면서 기 모으기 → 발사 → 꿰뚫기 → 꼬리 빠지기로 움직인다.
   월드컵 화면(fxcup/)과 카드 배틀(fxskill.js)이 같이 쓴다. 한 장짜리 그림도, 칸이 여러 개인 그림도 된다.
   V.p(k,h,l): 쏘는 쪽(k=0)에서 맞는 쪽(k=1)까지, 높이 h, 옆으로 l (단위: 캐릭터 키) → [화면x, 화면y, 1단위의 픽셀] */
(function(){
'use strict';
/* 숫자는 여기만 고치면 됨 (초, 캐릭터 키 단위) */
/* 속성 소리: f 쏘기 h 맞기 x 뒤에 남는 소리 (poke/sfx) */
const SND={fire:{f:'kz_fire',h:'k2_FIRE',x:'el_burn'},water:{f:'kz_orb',fr:.8,h:'k2_WATER'},elec:{f:'kz_elec',h:'k2_ELECTRIC',x:'el_para'},ice:{f:'kz_ice',h:'k2_ICE',x:'el_ice',xd:.05},grass:{f:'dl_swing2',h:'k2_GRASS'},psychic:{f:'kz_orb',fr:1.15,h:'k2_PSYCHIC'},ghost:{f:'kz_orb',fr:.6,h:'k2_GHOST'},dark:{f:'kz_orb',fr:.55,h:'k2_DARK'},dragon:{f:'kz_fire',fr:.75,h:'k2_DRAGON'},fairy:{f:'kz_orb',fr:1.4,h:'k2_FAIRY'},fighting:{f:'dl_swing1',fr:.8,h:'k2_FIGHTING'},flying:{f:'dl_swing3',h:'k2_FLYING'},poison:{f:'kz_orb',fr:.7,h:'k2_POISON',x:'el_poison'},rock:{f:'dl_swing1',fr:.65,h:'k2_ROCK'},bug:{f:'dl_swing2',fr:1.3,h:'k2_BUG'},steel:{f:'dl_swing1',fr:1.2,h:'k2_STEEL'},normal:{f:'dl_swing2',h:'k2_NORMAL'}};
const T={charge:.42,travel:{beam:.13,cone:.17,shot:.44,spin:.52,strike:.15,fall:.4,rise:.1,hit:.12},hold:{beam:.8,cone:.75,strike:.62},tail:.24,
  beamW:1.05,shotW:1.15,hitW:1.75,flow:{beam:7.5,cone:2.6,drop:2.8},mouth:.46,chest:.5};
/* 속성마다 다른 움직임. 숫자는 여기만 고치면 됨
   sp 흐르는 빠르기, am 일렁임, wob 줄기 출렁임[크기,촘촘함,빠르기], zig 번개처럼 꺾임, hel 감아 도는 줄, ring 줄기를 타고 가는 고리, arc 옆으로 튀는 전기
   p 튀는 조각(1 빛 3 별 4 방울 5 돌 6 잎), g 조각에 걸리는 무게(-는 위로), sw 조각이 도는 정도, dec 바닥 자국, spike 땅에서 솟는 것, tint 맞은 상대 색, act 맞은 상대 움직임, sh 화면 흔들림 */
/* 강화 색 (종호 님 12/23: "푸른 화염포나 어둠색 에스퍼색이 애들한텐 강한거, 검붉거나 보라검정")
   r 어두운 곳→밝은 곳 색 네 단계, c 빛 색, dark 1이면 속이 까맣고 가장자리가 타오름 */
const PAL={blue:{r:[[.02,.06,.32],[.06,.36,1],[.36,.8,1],[1,1,1]],c:[.22,.56,1]},violet:{r:[[.12,.02,.3],[.5,.12,.98],[.86,.5,1],[1,.96,1]],c:[.66,.26,1]},
 blood:{r:[[.2,0,.02],[1,.09,.1],[.3,0,.03],[.02,0,.01]],c:[1,.08,.1],dark:1},abyss:{r:[[.12,.01,.24],[.72,.18,1],[.2,.02,.36],[.02,.003,.045]],c:[.68,.16,1],dark:1}};
const P3={water:'violet',ice:'violet',flying:'violet'},P4={fire:'blood',fighting:'blood',rock:'blood',normal:'blood',steel:'blood',dragon:'blood',bug:'blood',grass:'blood'};
const SPIKE='gs_ice1.webp';/* 제미나이 고드름 그림을 거꾸로 세워 씀 */
const STY={
 fire:{sp:1,am:1.9,wob:[.02,9,24],p:1,g:-3.2,dec:'burn',tint:['#ff6a1e',.55],act:'burn',sh:1},
 water:{sp:.85,am:1.2,wob:[.055,6,15],p:4,g:7,dec:'wet',tint:['#5cc4ff',.35],act:'push',sh:.9},
 elec:{sp:1.5,am:.5,zig:.3,arc:1,p:1,g:0,fl:1,dec:'burn',tint:['#fff27a',.9],act:'zap',sh:1.2},
 ice:{sp:.7,am:.15,wob:[0,1,1],p:3,g:2.2,dec:'frost',spike:'ice',tint:['#9fe6ff',.72],act:'freeze',sh:.8,extra:.7},
 grass:{sp:.8,am:.8,wob:[.03,7,12],hel:.42,p:6,g:.8,sw:1.6,tint:['#7bdc4a',.3],act:'push',sh:.9},
 psychic:{sp:.55,am:1.1,wob:[.05,5,9],ring:5,p:1,g:-1.2,sw:2.4,tint:['#ff62d8',.45],act:'float',sh:.7,extra:.25},
 ghost:{sp:.45,am:3.2,wob:[.1,5,8],p:1,g:-2.2,sw:1.2,dec:'dark',tint:['#5a2a9a',.7],act:'float',sh:.7,extra:.25},
 dark:{sp:1.1,am:2.2,wob:[.035,8,20],hel:.36,p:1,g:0,suck:1,dec:'dark',tint:['#1a0f26',.75],act:'push',sh:1.1},
 dragon:{sp:1.15,am:1.4,wob:[.05,6,18],hel:.5,p:1,g:-1,dec:'burn',tint:['#7a6cff',.45],act:'push',sh:1.25},
 fairy:{sp:.65,am:.8,wob:[.05,6,10],hel:.34,p:3,g:-.8,sw:1,tint:['#ff9ad8',.4],act:'float',sh:.6},
 fighting:{sp:1.4,am:.9,wob:[.012,9,30],ring:6,p:1,g:0,dec:'crack',tint:['#ffffff',.5],act:'blow',sh:1.6},
 flying:{sp:1.5,am:.9,wob:[.05,7,26],hel:.6,p:1,g:-1,sw:3.4,tint:['#d8f4ff',.3],act:'spin',sh:.8},
 poison:{sp:.6,am:2.1,wob:[.05,6,11],p:4,g:4.5,dec:'poison',tint:['#a23fd8',.6],act:'burn',sh:.8,extra:.2},
 rock:{sp:1,am:.5,wob:[.012,8,30],p:5,g:9,dec:'crack',tint:['#c89a5a',.35],act:'blow',sh:1.7},
 bug:{sp:1.2,am:.8,zig:.1,wob:[.03,9,26],p:1,g:0,sw:4,tint:['#b8f03a',.35],act:'push',sh:.8},
 steel:{sp:1.3,am:.25,wob:[0,1,1],ring:4,p:1,g:8,dec:'crack',tint:['#ffffff',.6],act:'blow',sh:1.3},
 normal:{sp:1.2,am:.7,wob:[.015,9,26],ring:4,p:3,g:0,tint:['#ffffff',.45],act:'push',sh:1}};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,ease=k=>1-Math.pow(1-clamp(k,0,1),3),H=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
let cv,gl,pr,U,buf,TX=new Map(),ok=null,box,W=0,Hh=0;
const VS='attribute vec3 p;attribute vec2 uv;attribute vec4 c;uniform vec2 rs;varying vec2 v;varying vec4 k;void main(){v=uv;k=c;vec2 n=p.xy/rs*2.-1.;gl_Position=vec4(n.x*p.z,-n.y*p.z,0.,p.z);}';
/* kind 0 그림 / 1 부드러운 빛 / 2 바닥 고리 */
const FS=`precision highp float;varying vec2 v;varying vec4 k;uniform sampler2D tx;uniform vec4 r,r2;uniform mat3 hm;uniform vec3 r0_,r1_,r2_,r3_;uniform float pm,dk;uniform float fm,kind,ph,amp,t,loop,add,gain,white,imp;uniform vec2 fl,cut,ax,soft;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec4 S(vec2 u,vec4 q){if(loop>.5)u.x=fract(u.x);vec2 e=step(vec2(0.),u)*step(u,vec2(1.));vec4 c=texture2D(tx,q.xy+clamp(u,.004,.996)*q.zw);return c*(loop>.5?e.y:e.x*e.y);}
void main(){
 if(kind>2.5){vec2 q=(v-.5)*2.;vec3 c=k.rgb;float a=0.;
  if(kind<3.5){float x=abs(q.x),y=abs(q.y);a=max(0.,1.-x)*exp(-y*y*90.)+max(0.,1.-y)*exp(-x*x*90.)+exp(-dot(q,q)*14.);a=min(1.,a);c+=vec3(a*a*.7*(1.-dk));gl_FragColor=vec4(c*a*k.a,0.);return;}
  if(kind<4.5){float d=length(q);a=smoothstep(1.,.86,d);float e=smoothstep(.55,.9,d);float hl=smoothstep(.34,.1,length(q-vec2(-.32,-.36)));c=mix(c*.55,c*1.15,e)+hl*vec3(.9);a*=mix(.42,.95,max(e,hl));}
  else if(kind<5.5){float d=max(abs(q.x)*.92+abs(q.y)*.36,abs(q.y)*.95+abs(q.x)*.22);a=smoothstep(.95,.85,d);c*=.62+.5*step(q.x+q.y*1.3,.05)+.12*step(q.x*1.4-q.y,-.4);c*=mix(1.,.35,smoothstep(.68,.8,d));}
  else if(kind<6.5){float d=abs(q.y)-.44*(1.-q.x*q.x);a=smoothstep(.05,-.05,d);c*=.75+.45*step(0.,q.y);c=mix(c,vec3(1.),.5*smoothstep(.09,.0,abs(q.y)));}
  else if(kind<7.5){float d=length(q)+(n(v*6.+3.)-.5)*.55+(n(v*17.)-.5)*.16;a=smoothstep(.86,.62,d);float cr=smoothstep(.045,0.,abs(n(v*7.+9.)-.5))+.6*smoothstep(.04,0.,abs(n(v*15.)-.5));c=mix(c,c*.7,n(v*22.));c+=r.rgb*cr*white*smoothstep(.85,.2,d);}
  else{float tp=v.y,w=.5*tp;float d=abs(v.x-.5)-w;a=smoothstep(.03,-.02,d);float f=step(.5+.12*(tp-.5),v.x);c*=mix(1.15,.62,f);c=mix(c,vec3(1.),.55*smoothstep(.05,0.,abs(v.x-.5-.12*(tp-.5))));c=mix(c,c*.25,smoothstep(-.09,-.02,d)*.7);a*=.93;}
  a*=k.a;gl_FragColor=vec4(min(c,vec3(1.))*a,a);return;}
 if(kind>1.5){float d=length(v-.5)*2.;float a=smoothstep(.76,.9,d)*(1.-smoothstep(.91,1.,d))+.1*(1.-smoothstep(0.,.9,d));gl_FragColor=vec4(k.rgb*a*k.a,a*k.a*(1.-add));return;}
 if(kind>.5){vec2 q=(v-.5)*2.;float a=max(0.,1.-dot(q,q));a*=a;vec3 c=k.rgb+vec3(a*a*.8*(1.-dk));gl_FragColor=vec4(c*a*k.a,a*k.a*(1.-add));return;}
 vec2 u=v;float al=dot(v,ax);
 vec2 w=vec2(n(v*vec2(5.,7.)+vec2(-t*3.1,t*1.7)),n(v*vec2(6.,5.)+vec2(-t*4.3,-t*2.1)+9.))-.5;u+=w*amp;
 vec2 f=fl;if(imp>0.){float m=smoothstep(.66,.86,v.y);f=mix(fl,vec2((v.x-.5)*.55,-.16),m*imp);}
 vec4 c;
 if(loop>.5||dot(f,f)<1e-6){c=S(u,r);if(fm>0.)c=mix(c,S(u,r2),fm);}
 else{float a=fract(ph),b=fract(ph+.5),m=abs(a*2.-1.);c=mix(S(u-f*(a-.5),r),S(u-f*(b-.5),r),m);}
 /* 끝을 너덜너덜하게: 앞은 뚫고 나가고 뒤는 빨려 나감 */
 float z=(n(vec2(al*9.-t*6.,dot(v,1.-ax)*7.))-.5)*soft.x*1.6;float e=smoothstep(cut.x-soft.x,cut.x+soft.x*.2,al+z)*(1.-smoothstep(cut.y-soft.x*.2,cut.y+soft.x,al+z));if(cut.x<=0.)e=1.-smoothstep(cut.y-soft.x*.2,cut.y+soft.x,al+z);if(cut.y>=1.)e=cut.x<=0.?1.:smoothstep(cut.x-soft.x,cut.x+soft.x*.2,al+z);
 float ps=1.+soft.y*(n(vec2(al*4.-t*9.,2.))-.4);c*=e*k.a;c.rgb*=k.rgb*gain*ps;c.rgb+=c.a*white;c.rgb=max(hm*c.rgb,vec3(0.));
 if(pm>.5&&c.a>.002){float l=clamp(dot(c.rgb/c.a,vec3(.36,.5,.14)),0.,1.);l=dk>0.?pow(l,.6):pow(l,1.5);vec3 q=l<.36?mix(r0_,r1_,l/.36):l<.68?mix(r1_,r2_,(l-.36)/.32):mix(r2_,r3_,(l-.68)/.32);c.rgb=q*c.a;}
 gl_FragColor=vec4(min(c.rgb,vec3(1.)),c.a*(1.-add));}`;
function init(){if(ok!==null)return ok;try{cv=document.createElement('canvas');gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true,depth:false});if(!gl)return ok=false;
  const S=(t,x)=>{const s=gl.createShader(t);gl.shaderSource(s,x);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};pr=gl.createProgram();gl.attachShader(pr,S(gl.VERTEX_SHADER,VS));gl.attachShader(pr,S(gl.FRAGMENT_SHADER,FS));
  ['p','uv','c'].forEach((n,i)=>gl.bindAttribLocation(pr,i,n));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error('link');gl.useProgram(pr);U={};for(const n of ['rs','tx','r','r2','fm','kind','ph','amp','t','loop','add','gain','white','imp','fl','cut','ax','soft','hm','r0_','r1_','r2_','r3_','pm','dk'])U[n]=gl.getUniformLocation(pr,n);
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
function end2(g){const x=clamp(Math.floor(box[0])-2,0,W),y=clamp(Math.floor(box[1])-2,0,Hh),x2=clamp(Math.ceil(box[2])+2,0,W),y2=clamp(Math.ceil(box[3])+2,0,Hh);if(x2>x&&y2>y)g.drawImage(cv,x,y,x2-x,y2-y,x,y,x2-x,y2-y)}
function vt(x,y,w,u,v,c){if(x<box[0])box[0]=x;if(x>box[2])box[2]=x;if(y<box[1])box[1]=y;if(y>box[3])box[3]=y;Vv.push(x,y,w,u,v,c[0],c[1],c[2],c[3])}
const WH=[1,1,1,1];
function quad(a,b,c,d,col){vt(...a,0,0,col);vt(...b,1,0,col);vt(...c,0,1,col);vt(...c,0,1,col);vt(...b,1,0,col);vt(...d,1,1,col)}
/* o: x(그림),r(칸),fl(흐름),ph,amp,cut,ax,... */
/* 색 돌리기: 밝기는 그대로 두고 색만 (deg 도) */
let HM=[1,0,0,0,1,0,0,0,1],PL=null;
function hue(deg){const a=deg*Math.PI/180,c=Math.cos(a),q=Math.sin(a),m=(l,x,y)=>l+c*x+q*y;return[m(.299,.701,.168),m(.299,-.299,-.328),m(.299,-.3,1.25),m(.587,-.587,.33),m(.587,.413,.035),m(.587,-.588,-1.05),m(.114,-.114,-.497),m(.114,-.114,.292),m(.114,.886,-.203)]}
const hcol=(c)=>{const m=HM,r=[0,1,2].map(i=>Math.max(0,m[i]*c[0]+m[i+3]*c[1]+m[i+6]*c[2])),x=Math.max(...r)||1;return r.map(v=>v/x)};
function flush(o){if(!Vv.length)return;o=o||{};const x=o.x;if(x)gl.bindTexture(gl.TEXTURE_2D,x.t);const f=(n,v)=>gl.uniform1f(U[n],v||0);f('kind',o.kind);f('ph',o.ph);f('amp',o.amp);f('t',o.t);f('loop',o.loop);f('add',o.add);f('gain',o.gain==null?1:o.gain);f('white',o.white);f('imp',o.imp);f('fm',o.fm);
  gl.uniformMatrix3fv(U.hm,false,HM);f('pm',PL&&!o.raw?1:0);f('dk',PL&&PL.dark?.85:0);if(PL)PL.r.forEach((c,i)=>gl.uniform3f(U['r'+i+'_'],...c));gl.uniform4f(U.r,...(o.r||[0,0,1,1]));gl.uniform4f(U.r2,...(o.r2||[0,0,1,1]));gl.uniform2f(U.fl,...(o.fl||[0,0]));gl.uniform2f(U.cut,...(o.cut||[0,1]));gl.uniform2f(U.ax,...(o.ax||[1,0]));gl.uniform2f(U.soft,...(o.soft||[.06,0]));
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(Vv),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,Vv.length/9);Vv=[]}
/* 서 있는 그림 한 장: 가운데(ax,ay 기준) x,y 에 폭 w 높이 h 픽셀 */
function spr(x,y,w,h,rot,a,ox,oy,col){const c=Math.cos(rot||0),s=Math.sin(rot||0),L=-w*(ox==null?.5:ox),Tp=-h*(oy==null?.5:oy),P=(i,j)=>{const X=L+i*w,Y=Tp+j*h;return[x+X*c-Y*s,y+X*s+Y*c,1]};const k=col||[1,1,1,1];quad(P(0,0),P(1,0),P(0,1),P(1,1),[k[0],k[1],k[2],k[3]*(a==null?1:a)])}
/* 줄기: k0~k1 을 따라 휘고, 멀수록 가늘어지는 띠. u 는 rep 번 되풀이 */
function ribbon(path,k0,k1,wd,u0,u1,al,N){N=N||22;let pr0=null;const q=[];for(let i=0;i<=N;i++){const f=i/N,k=mix(k0,k1,f),p=path(k),e=.004,p2=path(k+e),dx=p2[0]-p[0],dy=p2[1]-p[1],l=Math.hypot(dx,dy)||1,w=(typeof wd==='function'?wd(k,f):wd)*p[2]*.5;q.push([p[0]-(-dy/l)*w,p[1]-(dx/l)*w,p[0]+(-dy/l)*w,p[1]+(dx/l)*w,p[2],mix(u0,u1,f)])}
  const c=[1,1,1,al==null?1:al];for(let i=0;i<N;i++){const a=q[i],b=q[i+1],wa=1/a[4]*100,wb=1/b[4]*100;vt(a[0],a[1],wa,a[5],0,c);vt(b[0],b[1],wb,b[5],0,c);vt(a[2],a[3],wa,a[5],1,c);vt(a[2],a[3],wa,a[5],1,c);vt(b[0],b[1],wb,b[5],0,c);vt(b[2],b[3],wb,b[5],1,c)}}
/* 바닥에 눕힌 네모 (빛, 고리) */
function floor(V,k,l,rx,rz,col){if(V.soft){col=[...col];col[3]*=V.soft}/* soft: 바닥 빛과 고리를 옅게(오토배틀) */const u=1/V.len,P=(i,j)=>{const p=V.p(k+i*rx*u,0,l+j*rz);return[p[0],p[1],100/p[2]]};quad(P(-1,-1),P(1,-1),P(-1,1),P(1,1),col)}
/* 길쭉한 빛 조각 */
function streak(x,y,vx,vy,len,w,col){const l=Math.hypot(vx,vy)||1,c=vx/l*len/2,s=vy/l*len/2,nx=-vy/l*w/2,ny=vx/l*w/2;quad([x-c-nx,y-s-ny,1],[x+c-nx,y+s-ny,1],[x-c+nx,y-s+ny,1],[x+c+nx,y+s+ny,1],col)}
const rgb=(c,a,w)=>{w=(w||0)*(PL&&PL.dark?.25:1);return[mix(c[0],1,w),mix(c[1],1,w),mix(c[2],1,w),a]};
const cell=(s,i)=>{const h=.5/s.w;return[(i+h)/s.n,0,(1-2*h)/s.n,1]},fit=(s,h,w)=>Math.min(h,w*s.h/s.w);
/* 칸이 여러 개인 그림: 칸 사이를 섞어서 부드럽게 */
function anim(im,s,f,x,y,h,o){o=o||{};f=clamp(f,0,s.n-.001);const i=Math.floor(f),j=o.wrap?(i+1)%s.n:Math.min(s.n-1,i+1);spr(x,y,h*s.w/s.h*(o.sx||1),h,o.rot,o.a,o.ox,o.oy);flush({x:im,r:cell(s,i),r2:cell(s,j),fm:s.x||o.cutf?0:clamp((f-i-.7)/.3,0,1)*.6,amp:o.amp||0,t:o.t||0,gain:o.gain,white:o.white,add:o.add,...(o.cut?{cut:o.cut,ax:o.ax,soft:o.soft}:{})})}
/* 꺾이는 번개 한 줄 */
function bolt(a,b,w,sd,col,N){N=N||7;let x=a[0],y=a[1];const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;for(let i=1;i<=N;i++){const f=i/N,j=i===N?0:(H(sd+i*7.7)-.5)*L*.32,X=a[0]+dx*f+nx*j,Y=a[1]+dy*f+ny*j;streak((x+X)/2,(y+Y)/2,X-x,Y-y,Math.hypot(X-x,Y-y)*1.5,w,col);x=X;y=Y}}
/* 속성 조각 한 개 */
function mote(st,x,y,sz,a,i,t,col,vx,vy){const k=st.p;if(k===1){streak(x,y,vx||.01,vy||-1,sz*1.9,sz*.5,rgb(col,a,.35));return}
  const r=(i*2.4+t*(k===6?7:k===5?5:2)*(H(i)>.5?1:-1))*(k===4?0:1);streak(x,y,Math.cos(r),Math.sin(r),sz*(k===6?1.7:k===3?1.9:1),sz*(k===6?1:k===3?1.9:1),k===5?(PL?[col[0]*.6,col[1]*.6,col[2]*.6,a]:[col[0]*.62,col[1]*.55,col[2]*.5,a]):k===4?rgb(col,a,.1):k===6?(PL?rgb(col,a,0):[col[0]*.55,col[1]*.92,col[2]*.4,a]):rgb(col,a,.3))}
const kindOf=(m,c)=>m==='strike'?(c.t==='drop'?'drop':c.t==='pillar'?'pillar':'fall'):m;
const travel=(m,c)=>{const k=kindOf(m,c);return k==='fall'?T.travel.fall:k==='drop'||k==='pillar'?T.travel.strike:T.travel[m]};
const st0=e=>STY[e]||STY.normal,css2=(h)=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
const DEC={burn:[[.07,.04,.03],.78,1.1],wet:[[.3,.55,.72],.42,.25],frost:[[.8,.94,1],.7,.35],dark:[[.05,.02,.1],.8,.6],crack:[[.1,.08,.07],.6,-.2],poison:[[.42,.14,.55],.62,.7]};
const FX={T,STY,SPIKE,init,
  PAL,pal:(e,lv)=>lv>=4?P4[e]||'abyss':lv===3?P3[e]||'blue':null,
  tint(hex,deg,pal){if(pal){const c=PAL[pal].c;return'rgb('+c.map(v=>Math.round(v*(PAL[pal].dark?150:255))).join(',')+')'}if(!deg)return hex;HM=hue(deg);const c=hcol(css2(hex));return'rgb('+c.map(v=>Math.round(v*255)).join(',')+')'},
  /* 맞은 자리 바닥 자국: 상대보다 먼저 그림 */
  under(g,w,h,q,im,t,ht,end,V){const st=st0(q.e),D=DEC[st.dec];if(!D||t<ht||q.m==='hit'||!init())return;const src=im((q.c.b||q.c.g).p);if(!FX.ready([src]))return;PL=q.pal?PAL[q.pal]:null;HM=q.hue?hue(q.hue):[1,0,0,0,1,0,0,0,1];const col=PL?PL.c:hcol(tex(src).c),v=t-ht,a=clamp(v/.1,0,1)*clamp((end+.25-t)/.4,0,1),s=.75+.45*ease(v/.35);begin(w,h);floor(V,1,0,1.45*s,1.15*s,[...(st.dec==='burn'||st.dec==='crack'||st.dec==='frost'?D[0]:D[0].map((x,i)=>x*(.5+.5*col[i]))),D[1]*a]);flush({kind:7,r:[...col,1],white:D[2]*(st.dec==='burn'?clamp(1.2-v*.9,0,1):1)});end2(g)},
  /* 소리: [언제, 이름, 크기, 높낮이] */
  events(m,c,e,lv,ht){const tf=ht-travel(m,c),S=SND[e]||SND.normal,big=m==='strike'||m==='rise'?1:.0;return[[Math.max(0,tf-.4),'el_charge',.16,S.r||1],[tf,S.f,.5,S.fr||1],...(T.hold[m]&&m!=='strike'?[[ht+.05,S.f,.26,(S.fr||1)*.72],[ht+.38,S.f,.2,(S.fr||1)*.8]]:[]),[ht,S.h,.6,S.hr||1],[ht,big?'kh_heavy':'kh_mid',.5,1],...(S.x?[[ht+(S.xd||.12),S.x,.3,1]]:[]),...(lv>2?[[ht+.3,'k2_boom',.4,1]]:[])]},
  /* 발사까지 기다리는 시간을 넣은 "맞는 순간" */
  hit:(m,c,lv)=>T.charge+(lv>1?.32:0)+travel(m,c),
  end:(m,c,lv,ht,q)=>ht+((T.hold[m]||0)+(T.hold[m]?T.tail:0))+(lv>3?1.05:lv>2?.72:.62)+(st0(q).extra||0),
  ready(ims){return ims.every(i=>i.complete&&i.naturalWidth>0)},
  /* 바닥과 배경 (월드컵 화면) */
  ground(g,w,h,im,V,dim){if(!init())return false;HM=[1,0,0,0,1,0,0,0,1];PL=null;begin(w,h);const x=tex(im),G=V.ground,P=(X,Z)=>{const p=V.w(X,0,Z);return[p[0],p[1],100/p[2]]};const c=[dim,dim,dim,1],n=6;for(let j=0;j<n;j++){const a=mix(G[1],G[3],j/n),b=mix(G[1],G[3],(j+1)/n),A=P(G[0],b),B=P(G[2],b),C=P(G[0],a),D=P(G[2],a),v0=1-(j+1)/n,v1=1-j/n;vt(...A,0,v0,c);vt(...B,1,v0,c);vt(...C,0,v1,c);vt(...C,0,v1,c);vt(...B,1,v0,c);vt(...D,1,v1,c)}flush({x});end2(g);return true},
  /* q:{m,c,el} im:그림 찾는 함수 t:시작부터 초 ht:맞는 순간 V:시점. part: 0 뒤쪽(바닥 빛·기둥 뒤) 1 앞쪽. 끝나면 false */
  draw(g,w,h,q,im,t,ht,lv,V){
    const {m,c,el}=q,kd=kindOf(m,c),tr=travel(m,c),tf=Math.max(0,ht-tr),src=c.b?c.b:(m==='hit'?c.h:c.g);if(!src)return false;
    const st=st0(q.e);PL=q.pal?PAL[q.pal]:null;const DK=!!(PL&&PL.dark);HM=q.hue?hue(q.hue):[1,0,0,0,1,0,0,0,1];const need=[im(src.p)];if(c.h)need.push(im(c.h.p));if(!FX.ready(need))return true;if(!init())return null;
    const hold=T.hold[m]&&m!=='strike'?T.hold[m]:kd==='drop'?T.hold.strike:0,te=ht+hold,fin=te+(hold?.02:.2),big=1+lv*.09,X=tex(need[0]),col=PL?PL.c:hcol(X.c),HX=c.h?tex(need[1]):X;
    const tot=Math.max(te+T.tail,ht+.62+(lv>2?.36:lv?.17:0),lv>3?fin+.8:0)+(V.flat?0:st.extra||0);if(t>=tot)return false;
    begin(w,h);const u=1/V.len,A=V.p(0,T.mouth,0),B=V.p(1,T.chest,0),dir=B[0]>=A[0]?1:-1,scr=Math.atan2(B[1]-A[1],B[0]-A[0]);
    const mouth=(V.mouth||.34)*u,path=k=>V.p(k,mix(T.mouth,T.chest,k),0),sd=Math.floor(t*22)*31,flk=st.fl?.72+.5*H(sd):1;
    const shootK=clamp((t-tf)/tr,0,1),alive=t>=tf&&t<te+T.tail,live=t>=ht&&t<te;
    /* 속성 조각이 줄기에서 떨어져 나옴: fk 어디서(k) */
    const motes=(n,fk,fl,sz)=>{for(let i=0;i<n;i++){const lf=.38+.3*H(i+60),c0=t/lf+H(i+30),cy=Math.floor(c0),a=(c0-cy)*lf,j=i+cy*37;if(t-a<tf)continue;const k=fk(j),e=a/lf,sw=st.sw||0,an=H(j+2)*6.283+a*sw*4,r=.16+a*(st.suck?-.25:1)*(.7+sw*.25)+(st.suck?.7*(1-e):0),q=V.p(k,Math.max(.03,mix(T.mouth,T.chest,k)+Math.sin(an)*r+(st.g>0?a*1.3:0)-st.g*a*a*.5),fl(j)+Math.cos(an)*r);mote(st,q[0],q[1],q[2]*(.1+.11*H(j+4))*(sz||1)*(st.p===1?.75:st.p===3?.85:1.15),(1-e*e)*.95,j,t,col,B[0]-A[0],-V.p(0,0,0)[2]*(1-st.g*.2)*.6)}flush({kind:st.p,add:st.p===1?1:0})};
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
      const p=s*(.25+.75*k)*(1+.08*Math.sin(t*50))*(V.mouth?.55:1);spr(o[0],o[1],p*1.3,p*1.3,0,.9*k,.5,.5,rgb(col,1,.25));flush({kind:1,add:1});
      if(lv>1&&FX.ready([im(el.au.p)])){const hh=s*(1.25+lv*.15)*(.6+.4*k)*(V.mouth?.6:1);anim(tex(im(el.au.p)),el.au,(t*16)%el.au.n,o[0],o[1],fit(el.au,hh,1e9),{rot:-t*6,a:Math.min(1,k*1.6),wrap:1})}}
    /* ---------- 빔 ---------- */
    if(m==='beam'&&alive){const W3=st.wob||[0,1,1],zz=k=>{const x=k*8,i=Math.floor(x),f=x-i;return mix(H(i+sd),H(i+1+sd),f)-.5},wv=k=>{const e=Math.sin(clamp(k,0,1)*3.14),j=(Math.sin(k*W3[1]-t*W3[2])*W3[0]+Math.sin(k*W3[1]*2.3-t*W3[2]*1.6)*W3[0]*.5+(st.zig?zz(k)*st.zig:0))*(.35+.65*e),l=(Math.cos(k*W3[1]*.9-t*W3[2]*.8)*W3[0]+(st.zig?(H(Math.floor(k*8)+sd+50)-.5)*st.zig*.5:0))*e;return V.p(k,mix(T.mouth,T.chest,k)+j,l)};
      const k1=mix(mouth,1,ease(shootK)),k0=t>te?mix(mouth,1.02,Math.pow((t-te)/T.tail,1.3)):mouth,pin=t>te?1-.55*(t-te)/T.tail:1,pl=(1+.07*Math.sin(t*47)+.05*Math.sin(t*83))*(st.fl?.8+.45*H(sd+5):1),FL=T.flow.beam*st.sp,wd0=T.beamW*big*pin*pl,wd=wd0,tp=t>te?(k,f)=>wd0*Math.min(1,.06+f*2.4):null;
      const open=t<ht+.1?1+.5*(1-clamp((t-tf)/(tr+.1),0,1)):1;
      if(k1>k0+.01){
        if(c.b){const b=c.b,tw=b.a+b.m+b.z,R=(a,n)=>[a/tw,0,n/tw,1],per=wd*b.m/b.h*u*.8;/* 몸통 한 무늬의 길이 */
          const uu=k=>k/per;
          if(DK){ribbon(path,k0,k1,tp?(k,f)=>tp(k,f)*1.9:wd*1.9,0,1,1,30);for(let i=0;i<Vv.length;i+=9){const f=Vv[i+3];Vv[i+3]=.5;Vv[i+5]=col[0];Vv[i+6]=col[1];Vv[i+7]=col[2];Vv[i+8]=.5*Math.min(1,f*5,(1-f)*5)}flush({kind:1,add:1})}
          /* 뒤 겹: 넓고 느리고 어둡게 → 앞 겹과 어긋나서 둥근 기둥처럼 보임 */
          ribbon(wv,k0,k1,tp?(k,f)=>tp(k,f)*1.32:wd*1.32,uu(k0)*.7-t*FL*.42,uu(k1)*.7-t*FL*.42,.5);flush({x:X,r:R(b.a,b.m),loop:1,amp:.05*st.am,t,gain:DK?1:.6*flk,add:DK?.1:1,soft:[.05,.5]});
          ribbon(wv,k0,k1,tp||wd*open,uu(k0)-t*FL,uu(k1)-t*FL,1);flush({x:X,r:R(b.a,b.m),loop:1,amp:.035*st.am,t,gain:flk,soft:[.05,.55]});
          ribbon(wv,k0,k1,tp?(k,f)=>tp(k,f)*.62:wd*.62,uu(k0)*1.3-t*FL*1.7,uu(k1)*1.3-t*FL*1.7,.55);flush({x:X,r:R(b.a,b.m),loop:1,amp:.03*st.am,t,gain:DK?0:flk,add:1,soft:[.05,.8]});
          if(DK){ribbon(wv,k0,k1,tp?(k,f)=>tp(k,f)*.5:wd*.5,0,1,1,30);for(let i=0;i<Vv.length;i+=9){const f=Vv[i+3];Vv[i+3]=.5;Vv[i+5]=Vv[i+7]=.01;Vv[i+6]=0;Vv[i+8]=.85*Math.min(1,f*6,(1-f)*6)}flush({kind:1,add:0})}
          /* 총구: 계속 뿜어 나옴 */
          const o=wv(k0),mh=wd*o[2]*1.12*(1+.1*Math.sin(t*61)),mw=mh*b.a/b.h;if(t<te){const p2=wv(k0+.02);spr(o[0],o[1],mw,mh,Math.atan2(p2[1]-o[1],p2[0]-o[0]),1,.42,.5);flush({x:X,r:R(0,b.a),fl:[.22,0],ph:t*7,amp:.05,t,soft:[.06,.5]})}
          /* 앞머리: 날아갈 때는 뾰족하게, 맞은 뒤에는 부딪혀 튐 */
          const e=wv(k1),e0=wv(k1-.02),zh=wd*e[2]*(live?1.18:1.05),zw=zh*b.z/b.h;spr(e[0],e[1],zw*(shootK<1?1.35:1),zh,Math.atan2(e[1]-e0[1],e[0]-e0[0]),1,.72,.5);flush({x:X,r:R(b.a+b.m,b.z),fl:[.3,0],ph:t*8,amp:.05,t,gain:1.08,soft:[.06,.6]})}
        else{const f=((t-tf)*18)%Math.max(1,c.g.n);ribbon(wv,k0,k1,wd*1.1,0,Math.max(1,Math.round(V.len/(wd*c.g.w/c.g.h))),1);flush({x:X,r:cell(c.g,Math.floor(f)),loop:1,amp:.04,t,soft:[.05,.5]})}
        /* 감아 도는 줄 */
        if(st.hel)for(let z=0;z<2;z++){const ph=z*3.14,hp=k=>{const a=k*V.len*4.2-t*17+ph,r=st.hel*(1+.15*Math.sin(t*20));return V.p(k,mix(T.mouth,T.chest,k)+Math.sin(a)*r,Math.cos(a)*r)};ribbon(hp,k0,k1,.13*big,0,1,1,72);for(let i=0;i<Vv.length;i+=9){const a=Vv[i+3]*(k1-k0)*V.len*4.2+k0*V.len*4.2-t*17+ph,al=.62-.38*Math.cos(a);Vv[i+5]=mix(col[0],1,.12);Vv[i+6]=mix(col[1],1,.12);Vv[i+7]=mix(col[2],1,.12);Vv[i+8]=al*pin;Vv[i+3]=.5}flush({kind:1,add:1})}
        /* 줄기를 타고 가는 고리 */
        if(st.ring){for(let i=0;i<st.ring;i++){const k=mouth+((t*1.5*st.sp+i/st.ring)%1)*(1-mouth);if(k>k1||k<k0)continue;const r=(.42+.34*Math.sin(k*3.14))*big,e0=mix(T.mouth,T.chest,k),P=(a,b)=>{const p=V.p(k,e0+a*r,b*r);return[p[0],p[1],1]};quad(P(1,-1),P(1,1),P(-1,-1),P(-1,1),rgb(col,DK?.6:.85,.35))}flush({kind:2,add:1})}
        /* 옆으로 튀는 전기 */
        if(st.arc){for(let i=0;i<6;i++){const k=mix(k0,k1,H(i+sd)),p=wv(k),b=V.p(k+(H(i+sd+9)-.4)*.22,H(i+sd+3)>.4?0:1.1*H(i+sd+4),(H(i+sd+6)-.5)*2);bolt(p,b,p[2]*.075,i*13+sd,rgb(col,.95,.5),5)}flush({kind:1,add:1})}
        /* 줄기를 타고 날아가는 빛 조각 */
        for(let i=0;i<20;i++){const sp=(1.9+1.6*H(i+3))*st.sp,k=mouth+((t*sp+H(i))%1)*(1-mouth);if(k>k1||k<k0)continue;const an=H(i+70)*6.283+t*9,rr=.3+.42*H(i+20),p=V.p(k,mix(T.mouth,T.chest,k)+Math.sin(an)*rr*.8,Math.cos(an)*rr);streak(p[0],p[1],B[0]-A[0],B[1]-A[1],p[2]*(.28+.3*H(i+5)),p[2]*.05,rgb(col,.85,.45))}flush({kind:1,add:1});
        motes(26,i=>mix(k0,k1,H(i)),()=>0,1)}}
    /* ---------- 화염포(부채꼴) ---------- */
    else if(m==='cone'&&alive){const g0=c.g,k1=1.04,wa=V.len*1.02*g0.h/g0.w,wd=()=>Math.max(.95,Math.min(1.9,wa))*big*(1+.06*Math.sin(t*43)),pa=k=>{const p=path(k);return[p[0],p[1]+Math.sin(k*7-t*22)*.03*p[2]*k,p[2]]};
      const hi=shootK<1?mix(.1,1,ease(shootK)):1,lo=t>te?Math.pow((t-te)/T.tail,1.2):0,fr=g0.n>1?((t-tf)*15)%g0.n:0,r=cell(g0,Math.floor(fr));
      ribbon(pa,mouth*.7,k1,()=>wd()*1.28,0,1,.5);flush({x:X,r,fl:[.34,0],ph:t*T.flow.cone*.7*st.sp+.2,amp:.06*(.5+.5*st.am),t,cut:[lo,hi],soft:[.12,.6],gain:DK?1:.6,add:DK?.1:1});
      ribbon(pa,mouth*.7,k1,wd,0,1,1);flush({x:X,r,r2:cell(g0,(Math.floor(fr)+1)%g0.n),fl:[.36,0],ph:t*T.flow.cone*st.sp,amp:.05*(.5+.5*st.am),t,cut:[lo,hi],soft:[.1,.7]});
      for(let i=0;i<40;i++){const sp=1.5+1.3*H(i+3),k=mouth+((t*sp+H(i))%1)*(1.08-mouth);if(k>hi||k<lo)continue;const p=V.p(k,mix(T.mouth,T.chest,k)+(H(i+11)-.4)*k*1.1+k*k*.12,(H(i+20)-.5)*k*1.3);streak(p[0],p[1],B[0]-A[0],B[1]-A[1]-p[2]*.2,p[2]*(.14+.18*H(i)),p[2]*.055,rgb(col,1-k*.5,.4))}flush({kind:1,add:1});motes(24,j=>mix(Math.max(lo,mouth),hi,H(j)),j=>(H(j+8)-.5)*.6,1)}
    /* ---------- 날아가는 것 ---------- */
    else if((m==='shot'||m==='spin')&&t>=tf&&t<ht){const spn=m==='spin',at=k=>V.p(k,mix(T.mouth,T.chest,k)+Math.sin(k*3.14)*(spn?.12:.2),spn?Math.sin(k*3.14)*.8:0),K=k=>mix(mouth,1,Math.pow(k,1.25)),k=K(shootK),s=c.g;
      /* 꼬리 빛 */
      const kb=Math.max(mouth,k-.42*Math.min(1,shootK*2.4));if(k>kb+.01){ribbon(at,kb,k,(q,f)=>.62*big*f*f+.04,0,1,1,16);for(let i=0;i<Vv.length;i+=9){const f=Vv[i+3];{const w=DK?0:f*.25;Vv[i+5]=mix(col[0],1,w);Vv[i+6]=mix(col[1],1,w);Vv[i+7]=mix(col[2],1,w)}Vv[i+8]=f*(f>.72?(1-f)/.28:1)*.8;Vv[i+3]=.5}flush({kind:1,add:1})}
      for(let z=3+(lv>0?2:0);z>=0;z--){const kk=shootK-z*.06;if(kk<0)continue;const q=K(kk),p=at(q),p2=at(q+.01),sc=(1-z*.1)*Math.min(1,.55+kk*3),hh=fit(s,T.shotW*big*p[2]*(spn?.95:1.05),T.shotW*big*p[2]*(spn?1.1:1.6))*sc,sq=z||spn?1:1+.16*Math.sin(t*38);
        anim(X,s,((t-z*.03)*20)%s.n,p[0],p[1],hh/Math.sqrt(sq),{sx:sq*(spn?1:1.12),rot:spn?-(t-z*.03)*24*dir:Math.atan2(p2[1]-p[1],p2[0]-p[0]),a:z?.4-z*.055:1,wrap:1,amp:s.n<3?.05:0,t,add:z?.6:0,gain:z?1:1.08})}
      for(let i=0;i<30;i++){const born=H(i)*shootK,age=(shootK-born)*tr,q=K(born),p=at(q);if(age>.34)continue;const a=1-age/.34,x=p[0]+(H(i+5)-.7)*p[2]*age*2.2*dir,y=p[1]+(H(i+8)-.5)*p[2]*(.35+age*1.8);streak(x,y,B[0]-A[0],B[1]-A[1],p[2]*.22*a,p[2]*.055,rgb(col,a,.35))}flush({kind:1,add:1});motes(16,j=>K(Math.max(0,shootK-.25*H(j))),()=>spn?Math.sin(shootK*3.14)*.8:0,.9);if(st.arc){const p=at(k);for(let i=0;i<4;i++)bolt(p,V.p(k+(H(i+sd)-.5)*.3,H(i+sd+3)*1.3,(H(i+sd+6)-.5)*1.6),p[2]*.07,i*17+sd,rgb(col,.95,.5),5);flush({kind:1,add:1})}}
    /* ---------- 내려치기 ---------- */
    else if(m==='strike'){const G=V.p(1,0,0),s=c.g,gs=G[2];
      if(kd==='drop'&&alive){const by=G[1]+gs*.2,hh=Math.max(gs*3.3,by*1.06),wq=hh*s.w/s.h,ww=clamp(wq,gs*1.3,gs*2.5)*big,k=ease(shootK),pl=1+.05*Math.sin(t*53),r=cell(s,0),hi=t<ht?mix(0,.74,k):mix(.74,1,clamp((t-ht)/.05,0,1)),lo=t>te?Math.pow((t-te)/T.tail,1.15)*.98:0;
        /* 떨어지는 동안은 더 가늘고 빠르게, 닿는 순간 확 퍼짐 */
        const q=t<ht?.62:1+.35*Math.max(0,1-(t-ht)/.12),ay=1;
        spr(G[0],by,ww*1.3*q*pl,hh,0,.5,.5,ay);flush({x:X,r,fl:[0,.3],ph:t*T.flow.drop*.7*st.sp+.3,imp:1,amp:.035*(.4+.6*st.am),t,cut:[lo,hi],ax:[0,1],soft:[.09,.6],gain:DK?1:.6,add:DK?.1:1});
        spr(G[0],by,ww*q*pl,hh,0,1,.5,ay);flush({x:X,r,fl:[0,.34],ph:t*T.flow.drop*st.sp,imp:1,amp:.025*(.4+.6*st.am),t,cut:[lo,hi],ax:[0,1],soft:[.07,.7],gain:1.12,white:t>ht&&t<ht+.06?.35:0});
        for(let i=0;i<34;i++){const v=(t*(2.4+1.6*H(i+3))+H(i))%1;if(v>hi*1.3||v<lo)continue;const x=G[0]+(H(i+20)-.5)*gs*1.5,y=mix(-gs*.4,G[1],v);streak(x,y,0,1,gs*(.4+.4*H(i+5)),gs*.045,rgb(col,.75,.45))}flush({kind:1,add:1});if(t>ht)motes(22,j=>1+(H(j)-.5)*.9*u,j=>(H(j+8)-.5)*.9,1.1)}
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
    if(t>=ht){const p=V.p(1,T.chest,0),s=p[2],v=t-ht,hc=PL?PL.c:hcol(HX.c);
      /* 번쩍 */if(v<.12){const a=1-v/.12;spr(p[0],p[1],s*2.5*(1.2-a*.4),s*2.2*(1.2-a*.4),0,a*.62,.5,.5,rgb(hc,1,.25));flush({kind:1,add:1})}
      if(c.h){const n=c.h,d=clamp(n.n/14,.36,.6),hs=T.hitW*big*s;const one=(b,x,y,sc)=>{const z=(v-b)/d;if(z<0||z>=1)return;anim(HX,n,z*n.n,p[0]+x*s,p[1]+y*s,hs*sc*(z<.18?.72+z*1.9:1.06),{amp:.012,t})};
        one(0,0,0,1);if(hold&&kd!=='drop'){one(d*.82,.1,-.08,.82);one(d*1.64,-.06,.06,.95)}
        for(const [b,y,x] of lv>2?[[.13,-.55,.4],[.24,-.1,-.5],[.35,.12,.42]]:lv>0?[[.16,-.2,.3]]:[])one(b,x,y,lv>2?.6:.5)}
      /* 땅에서 솟는 얼음 기둥 / 돌 기둥 */
      if(st.spike&&!V.flat&&FX.ready([im(SPIKE)])){const SX=tex(im(SPIKE));const brk=tot-.3;for(let i=0;i<9;i++){const an=i/9*6.283+.35,r=.52+.3*H(i+3),dl=.02+.05*H(i),up=ease((v-dl)/.12),bz=clamp((t-brk)/.12,0,1),q=V.p(1+Math.cos(an)*r*u,0,Math.sin(an)*r);if(v<dl||bz>=1)continue;const hh=q[2]*1.5*(.6+.5*H(i+7))*up,ww=q[2]*(.62+.2*H(i+9)),C=[1,1,1,1-bz];spr(q[0],q[1]+q[2]*.06,ww,hh,Math.cos(an)*.38,1,.5,1,C)}flush({x:SX,r:[0,.6,1,-.6],gain:1.05});
        if(t>brk){const a=t-brk;for(let i=0;i<34;i++){const an=H(i+90)*6.283,sp=1.2+2.4*H(i+91),q=V.p(1+Math.cos(an)*(.3+sp*a)*u,Math.max(.02,.2+H(i+92)*.9+a*(1+2*H(i+93))-a*a*8),Math.sin(an)*(.3+sp*a)),e=1-a/.3;if(e>0)streak(q[0],q[1],Math.cos(i*2+a*9),Math.sin(i*2+a*9),q[2]*.2*(.5+H(i+94)),q[2]*.16,st.spike==='ice'?rgb(hc,e,.45):[.6,.45,.32,e])}flush({kind:5})}}
      /* 바닥을 타고 번지는 전기 */
      if(st.arc&&v<(hold?hold+.3:.5)){for(let i=0;i<7;i++){const an=i/7*6.283+H(sd)*2,r=.8+1.1*H(i+sd);bolt(V.p(1,.12,0),V.p(1+Math.cos(an)*r*u,.02,Math.sin(an)*r),s*.075,i*19+sd,rgb(hc,.95,.45),6)}for(let i=0;i<4;i++)bolt([p[0]+(H(i+sd+1)-.5)*s*.9,p[1]-s*.5],[p[0]+(H(i+sd+2)-.5)*s*1.1,p[1]+s*.5],s*.06,i*23+sd,rgb(hc,1,.6),5);flush({kind:1,add:1})}
      /* 속성 조각이 크게 튐 */
      {const bs=hold?[0,.3,.6]:[0];for(const b of bs)for(let i=0;i<(b?10:22);i++){const a=v-b,j=i+b*70+200,lf=.45+.35*H(j+2);if(a<0||a>lf)continue;const e=a/lf,an=H(j)*6.283+a*(st.sw||0)*2.5,sp=.9+1.5*H(j+7),rr=(.15+sp*a)*(st.suck?1-e:1)+(st.suck?.9*(1-e):0),q=V.p(1+Math.cos(an)*rr*u,Math.max(.03,T.chest+a*(1.2+2.2*H(j+5))-(st.g>0?st.g:st.g*.3)*a*a*.7),Math.sin(an)*rr);mote(st,q[0],q[1],q[2]*(.13+.15*H(j+4))*(st.p===3?.95:st.p===1?.8:1.25),1-e*e,j,t,hc,Math.cos(an),-1+a*3)}flush({kind:st.p,add:st.p===1?1:0})}
      /* 사방으로 튀는 조각: 앞으로 튀는 것은 크게 */
      const bursts=hold?[0,.22,.44,.66]:[0];for(const b of bursts)for(let i=0;i<(b?7:18);i++){const a=v-b,j=i+b*100,lf=.34+.3*H(j+2);if(a<0||a>lf)continue;const an=H(j)*6.283,sp=1.6+2.6*H(j+7),q=V.p(1+Math.cos(an)*sp*a*u*.8+.25*a*u,Math.max(.02,T.chest+a*(1.4+2.4*H(j+5))-a*a*6.5),Math.sin(an)*sp*a*.8);const e=1-a/lf;streak(q[0],q[1],Math.cos(an),-(1.4+2.4*H(j+5))/sp+a*5,q[2]*.24*(.4+e),q[2]*.07,rgb(hc,e,.4))}flush({kind:1,add:1})}
    if(lv>3){const v=(t-fin)/.75,n=el.fi;if(v>=0&&v<1&&FX.ready([im(n.p)])){const p=V.p(1,0,0);anim(tex(im(n.p)),n,v*n.n,p[0],p[1]+p[2]*.16,Math.min(p[1]*1.1,fit(n,p[2]*3,p[2]*3.2)),{oy:1,amp:.012,t,cut:[0,.9],ax:[0,1],soft:[.1,0]})}}
    end2(g);return true}};
/* 소리: 손가락을 한 번 댄 뒤부터 남. base 는 poke/sfx/ 까지의 길 */
let AC=null,AB={},master=null;FX.snd={on:true,base:'../poke/sfx/',
  unlock(){try{if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();const c=AC.createDynamicsCompressor();master=AC.createGain();master.gain.value=.8;master.connect(c);c.connect(AC.destination)}if(AC.state==='suspended')AC.resume()}catch(e){}},
  load(n){if(AB[n]||!AC)return;AB[n]=1;fetch(this.base+n+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>AC.decodeAudioData(b)).then(b=>AB[n]=b).catch(()=>{AB[n]=2})},
  play(n,v,r,max){if(!this.on||!AC||AC.state!=='running')return;const b=AB[n];if(!b)return this.load(n);if(!b.duration)return;const s=AC.createBufferSource(),g=AC.createGain(),d=Math.min(b.duration/(r||1),max||.9);s.buffer=b;s.playbackRate.value=r||1;g.gain.setValueAtTime(v,AC.currentTime);g.gain.setValueAtTime(v,AC.currentTime+d*.7);g.gain.linearRampToValueAtTime(0,AC.currentTime+d);s.connect(g);g.connect(master);s.start();s.stop(AC.currentTime+d+.02)}};
window.FX25=FX;
})();
