/* 정도 카드 배틀 · 2.5D 무대 (2026-12-23)
   종호 님 '2.5D 도트 던전'(aaa handoff monster-studio/hd2d/site/main.js)의 방식을 가져온 것:
   빛 받는 도트 판, 해·불 그림자, 앞뒤 초점 흐림, 빛 번짐, 가장자리 어둠, 필살기 하늘 장면. 그림도 그 게임의 제미나이 그림(ui/stg).
   전투 규칙은 battle.js 그대로. 여기는 보이는 것만. 안 되는 기기에서는 battle.js 의 옛 화면을 그대로 씀 */
let T=null;const U=1/40,ZC=200;/* 전투 자리 40 = 무대 1칸 */
const NAMES=['oak','pine','maple','bush','rock','shroom','arch','sign','brazier','statue','banner','stump','barrel','grass','dirt','dark','moon','ruin','flame','floor','wall','window'];
const PSZ={oak:1/17,pine:1/15,maple:1/16,bush:1/34,rock:1/32,shroom:1/32,arch:1/16,sign:1/34,statue:1/36,banner:1/30,stump:1/40,barrel:1/52,brazier:1/50};
/* 무대 셋. sun:[색,세기] hemi:[하늘,땅,세기] tone:[풀,길,어두운 땅] */
const THEME={
  dusk:{n:'노을 숲',ground:['grass','dirt','dark'],tone:[1,1.05,1.25],sky:[0xffb36a,0x6a5a8a],fog:0xd99a72,sun:[0xffc07a,3.4],hemi:[0xffd9b8,0x5a6a48,.95],back:['maple','oak','pine','maple','oak'],near:['bush','rock','shroom','bush','sign'],grade:[1.05,1,.94],mote:[2.2,1.3,.5],shaft:[1,.68,.36],moon:0},
  night:{n:'달빛 숲',ground:['dark','dirt','grass'],tone:[1.5,.85,.55],sky:[0x16305e,0x070d20],fog:0x14264a,sun:[0xa8c8ff,2.3],hemi:[0x8fb0ff,0x24324a,.95],back:['pine','pine','oak','pine','arch'],near:['shroom','rock','bush','stump','shroom'],grade:[.95,1,1.1],mote:[.7,1.9,1.1],shaft:[.4,.62,1],moon:1},
  castle:{n:'옛 성',ground:['floor','floor','floor'],tone:[1,1.12,.9],sky:[0x1a1420,0x08060c],fog:0x120e16,sun:[0xbcd0ff,1.5],hemi:[0xa8b4d8,0x3a2a20,.85],back:['statue','barrel','stump','statue'],near:['barrel','stump','rock','barrel'],grade:[1.05,1,.97],mote:[2.4,1,.3],shaft:[.42,.66,1],moon:0,hall:1}};
const I={};let imgs=null;
const load=()=>imgs||(imgs=Promise.all([import('./lib/three.module.js').then(m=>{T=m}),...NAMES.map(n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{I[n]=i;ok()};i.onerror=()=>no(new Error(n));i.src='ui/stg/'+n+'.webp'}))]).then(()=>true).catch(e=>{console.log('stage',e);imgs=null;return false}));
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const tex=(img,o={})=>{const t=new T.Texture(img);t.colorSpace=o.data?T.NoColorSpace:T.SRGBColorSpace;t.magFilter=T.NearestFilter;t.minFilter=o.mip?T.LinearMipmapLinearFilter:T.NearestFilter;t.generateMipmaps=!!o.mip;if(o.mip)t.anisotropy=8;if(o.rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t};
function bump(img,k){const w=img.width,h=img.height,c=canvas(w,h),x=c.getContext('2d');x.drawImage(img,0,0);const d=x.getImageData(0,0,w,h),s=d.data,L=new Float32Array(w*h);for(let i=0;i<w*h;i++)L[i]=(s[i*4]*.3+s[i*4+1]*.59+s[i*4+2]*.11)/255;
  const at=(a,b)=>L[((b+h)%h)*w+(a+w)%w];for(let y=0;y<h;y++)for(let i=0;i<w;i++){const gx=(at(i-1,y)-at(i+1,y))*k,gy=(at(i,y+1)-at(i,y-1))*k,q=Math.hypot(gx,gy,1),p=(y*w+i)*4;s[p]=(gx/q*.5+.5)*255;s[p+1]=(gy/q*.5+.5)*255;s[p+2]=(1/q*.5+.5)*255;s[p+3]=255}x.putImageData(d,0,0);return c}
/* 도트 판이 빛을 받는 재질: 윤곽과 밝기로 볼록하게. px·flip·hit 는 userData 로 바꿈 */
function lit(map,w,h,o={}){const m=new T.MeshStandardMaterial({map,alphaTest:.5,roughness:o.rough??.75,metalness:0,side:T.DoubleSide,...o.mat});Object.assign(m.userData,{px:{value:new T.Vector2(1/w,1/h)},flip:{value:1},hit:{value:new T.Vector4(1,1,1,0)},rim:{value:new T.Vector3(...(o.rim||[0,0,0]))},round:{value:o.round??1}});
  m.onBeforeCompile=s=>{s.uniforms.uPx=m.userData.px;s.uniforms.uFlip=m.userData.flip;s.uniforms.uHit=m.userData.hit;s.uniforms.uRim=m.userData.rim;s.uniforms.uRound=m.userData.round;
    s.fragmentShader='uniform vec2 uPx;uniform float uFlip,uRound;uniform vec4 uHit;uniform vec3 uRim;vec2 gE=vec2(0.);\n'+s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb+=uRim*clamp(gE.y*.3+abs(gE.x)*.12,0.,1.)*(.35+diffuseColor.rgb);gl_FragColor.rgb=mix(gl_FragColor.rgb,uHit.rgb,uHit.a);').replace('#include <normal_fragment_maps>',`
    {vec2 b=(floor(vMapUv/uPx)+.5)*uPx;vec2 g=vec2(0.);
     for(int r=0;r<2;r++){float d=r==0?1.:2.;for(int k=0;k<8;k++){float a=float(k)*.7853982;vec2 q=vec2(cos(a),sin(a));g-=q*step(.5,texture2D(map,b+floor(q*d+.5)*uPx).a);}}
     gE=g;vec3 c=vec3(.3,.59,.11);float lx=dot(texture2D(map,b+vec2(uPx.x,0.)).rgb-texture2D(map,b-vec2(uPx.x,0.)).rgb,c),ly=dot(texture2D(map,b+vec2(0.,uPx.y)).rgb-texture2D(map,b-vec2(0.,uPx.y)).rgb,c);
     vec2 t=g*.2*uRound-vec2(lx,ly)*.9;t.x*=uFlip;normal=normalize((viewMatrix*vec4(normalize(vec3(t,1.)),0.)).xyz);}`)};return m}

const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',MV='varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const COC='uniform sampler2D d;uniform float n,f,foc,rng;float coc(vec2 u){float z=texture2D(d,u).x;float e=n*f/(f-z*(f-n));float k=e-foc;return clamp((abs(k)-rng*(k<0.?.6:1.))/(k<0.?3.:8.),0.,1.);}';

/* battle.js 의 R3 에 덮어쓰는 것들. X = {BT,G():지금 판,sideOf,clamp,TCOL,cupPick...} */
function over(R3,X){const {BT}=X;const wx=x=>x*U,wz=z=>(z-ZC)*U*1.55;/* 앞뒤 간격을 넓혀 덜 겹치게 */
return {stage:1,
  init(){const host=document.querySelector('#btFld');this.host=host;const r=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});this.r=r;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.toneMapping=T.NoToneMapping;host.prepend(r.domElement);r.domElement.className='gl';this.q=1;
    const sc=this.sc=new T.Scene(),cam=this.cam=new T.PerspectiveCamera(BT.view.fov,1,.5,120);
    this.tex=new Map();this.objs=new Map();this.fx=[];this.zoomK=1;this.focus=null;
    const keys=Object.keys(THEME),th=this.th=THEME[X.G().theme]||THEME[keys[Math.random()*keys.length|0]];
    sc.background=new T.Color(th.fog);sc.fog=new T.Fog(th.fog,30,64);
    this.hemi=new T.HemisphereLight(...th.hemi);sc.add(this.hemi);const front=new T.DirectionalLight(0xffeedd,.7);front.position.set(1.5,6,10);sc.add(front);
    const sun=this.sun=new T.DirectionalLight(...th.sun);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);const c=sun.shadow.camera;c.left=-9;c.right=9;c.top=10;c.bottom=-8;c.near=2;c.far=50;sun.shadow.bias=-.0015;sun.shadow.normalBias=.04;sc.add(sun,sun.target);
    this.lights=[0,1,2].map(()=>{const l=new T.PointLight(0xffffff,0,8,1.6);sc.add(l);return {pl:l,t:0,k:1}});
    this.world(th);this.post();this.sky();
    this.ov=document.querySelector('#btOv');this.oc=this.ov.getContext('2d');this.fx2=null;this.PR=Math.min(devicePixelRatio||1,1.6);this.resize();this.fpsT=0;this.fpsN=0;this.low=0},
  world(th){const sc=this.sc,FL=BT.fieldLen*U,rnd=(s=>()=>(s=s*16807%2147483647)/2147483647)(77);
    /* 땅: 풀·길·어두운 땅이 도트로 섞임 */
    const [a,b,c]=th.ground.map(n=>tex(I[n],{mip:1,rep:1})),tn=th.tone,gm=new T.MeshStandardMaterial({map:a,roughness:.92,...(th.hall?{normalMap:tex(bump(I.floor,3.2),{mip:1,rep:1,data:1})}:{})});
    if(th.hall){for(const t of [a,gm.normalMap])t.repeat.set(20,12)}
    else gm.onBeforeCompile=q=>{q.uniforms.tB={value:b};q.uniforms.tC={value:c};q.vertexShader='varying vec2 vW;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;');
      q.fragmentShader=`varying vec2 vW;uniform sampler2D tB,tC;float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}\n`+q.fragmentShader.replace('#include <map_fragment>',`
      {vec2 g=(floor(vW*32.)+.5)/32.;float n=ns(g*1.1)*.6+ns(g*3.7)*.4;float road=abs(g.y-.15-.35*sin(g.x*.5))-1.75+(n-.5)*1.4;float dk=ns(g*.23+9.)+(n-.5)*.3;
       vec3 c=texture2D(map,vW/3.9).rgb*${tn[0].toFixed(2)};c*=.86+.28*ns(g*.35);if(dk>.68)c=texture2D(tC,vW/3.9).rgb*${tn[2].toFixed(2)};else if(dk>.65)c*=.72;if(road<0.)c=texture2D(tB,vW/3.9).rgb*${tn[1].toFixed(2)};else if(road<.09)c*=.62;diffuseColor.rgb*=c;}`)};
    const gp=new T.Mesh(new T.PlaneGeometry(80,48),gm);gp.rotation.x=-Math.PI/2;gp.position.set(FL/2,0,0);gp.receiveShadow=true;sc.add(gp);
    /* 소품 */
    const PT={},pt=n=>{if(PT[n])return PT[n];const i=I[n],k=canvas(i.width+10,i.height+10);k.getContext('2d').drawImage(i,5,5);const s=PSZ[n],g=new T.PlaneGeometry(k.width*s,k.height*s);g.translate(0,(k.height/2-6)*s,0);return PT[n]={g,w:k.width,h:k.height,t:tex(k),M:{}}},mt=(p,b)=>p.M[b]||(p.M[b]=lit(p.t,p.w,p.h,{rim:new T.Color(th.sun[0]).multiplyScalar(.25*b).toArray(),mat:{color:new T.Color().setRGB(b,b,b*1.06)}}));
    const put=(n,x,z,s=1,y=0,b=1)=>{const p=pt(n),q=new T.Mesh(p.g,mt(p,b));q.position.set(x,y,z);q.scale.set((rnd()<.5&&n!=='sign'?-1:1)*s,s,1);q.castShadow=true;sc.add(q);return q};
    const pick=L=>L[rnd()*L.length|0];
    if(th.hall){const wm=new T.MeshStandardMaterial({map:tex(I.wall,{mip:1,rep:1}),normalMap:tex(bump(I.wall,3.2),{mip:1,rep:1,data:1}),roughness:.88});for(const t of [wm.map,wm.normalMap])t.repeat.set(20,3.5);const w=new T.Mesh(new T.PlaneGeometry(80,14),wm);w.position.set(FL/2,7,-5.2);w.receiveShadow=true;sc.add(w);
      const wi=I.window,wg=new T.PlaneGeometry(wi.width/27,wi.height/27),wM=new T.MeshStandardMaterial({map:tex(wi),alphaTest:.5,emissive:0x7fb4ff,emissiveMap:tex(wi),emissiveIntensity:1.3});for(let x=-9;x<FL+10;x+=6.4){const q=new T.Mesh(wg,wM);q.position.set(x,4.1,-5.12);sc.add(q);put('banner',x+3.2,-5,1,2.6);if(rnd()<.8)put(pick(th.back),x+1.5+rnd()*3,-4.2)}}
    else{for(let row=0;row<4;row++)for(let x=-14;x<FL+14;x+=2.3)put(pick(th.back),x+rnd()*1.5+row*.7,-4.3-row*1.9-rnd()*.9,.95+rnd()*.3+row*.1,0,[.5,.42,.36,.32][row]);
      for(let i=0;i<20;i++)put(pick(th.near),-7+rnd()*(FL+14),-3-rnd()*.8,.85+rnd()*.35,0,.72)}
    for(let x=-8;x<FL+8;x+=2.6)put(pick(['bush','rock','bush']),x+rnd()*1.6,6.6+rnd()*1.2,1.1,0,.36);
    /* 하늘 */
    const sky=this.skyM=new T.Mesh(new T.PlaneGeometry(130,46),new T.ShaderMaterial({depthWrite:false,fog:false,uniforms:{a:{value:new T.Color(th.sky[1])},b:{value:new T.Color(th.sky[0])}},vertexShader:MV,fragmentShader:'varying vec2 v;uniform vec3 a,b;void main(){float k=floor(v.y*46.)/46.;gl_FragColor=vec4(mix(b,a,smoothstep(.38,.9,k)),1.);}'}));sky.position.set(FL/2,14,-26);sky.renderOrder=-5;sc.add(sky);
    if(th.moon){const m=this.moonM=new T.Mesh(new T.PlaneGeometry(6.5,6.5),new T.MeshBasicMaterial({map:tex(I.moon),alphaTest:.5,fog:false}));m.material.color.setScalar(1.7);m.position.set(FL/2,13,-25);sc.add(m)}
    /* 불꽃 화로: 요새 앞 */
    const ft=this.ft=tex(I.flame);ft.repeat.set(1/7,1);const fm=new T.MeshBasicMaterial({map:ft,alphaTest:.5,side:T.DoubleSide});fm.color.setScalar(1.9);const fg=new T.PlaneGeometry(.85,1.3);this.fires=[];
    for(const x of [2.7,FL-2.7]){put('brazier',x,-2.3);const q=new T.Mesh(fg,fm);q.position.set(x,2.05,-2.26);sc.add(q);const l=new T.PointLight(0xff9a4c,26,10,1.6);l.position.set(x,2.4,-1.9);sc.add(l);this.fires.push(l)}
    /* 요새 */
    this.base={};for(const [w,img,x] of [['me','ui/bt_fort_me_px2.png',-1],['foe','ui/bt_fort_foe_px2.png',FL+1]]){const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshStandardMaterial());m.visible=false;m.castShadow=true;m.position.set(x,3.3,-2.2);sc.add(m);const B=this.base[w]={m,hit:0,x:x*40,fl:0,sq:0,bx:x,h:6.8};
      const i=new Image();i.onload=()=>{if(!this.sc)return;const a=i.width/i.height;m.material=lit(tex(i),i.width,i.height,{round:.4,rim:new T.Color(th.sun[0]).multiplyScalar(.3).toArray()});m.scale.set(B.h*a,B.h,1);m.position.y=B.h/2-.22;m.visible=true;B.sx=m.scale.x;B.sy=m.scale.y;B.y0=m.position.y};i.src=img}
    /* 빛줄기와 떠다니는 빛 */
    this.shafts=[];for(let i=0;i<5;i++){const g=new T.PlaneGeometry(2.6+rnd()*2,15);const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{t:{value:i*7},c:{value:new T.Vector3(...th.shaft)}},vertexShader:MV,fragmentShader:'varying vec2 v;uniform float t;uniform vec3 c;void main(){float e=smoothstep(0.,.35,v.x)*smoothstep(1.,.65,v.x);float s=.6+.4*sin(v.x*13.+sin(t*.3)*.8);gl_FragColor=vec4(c*e*s*.16*smoothstep(0.,.25,v.y)*smoothstep(1.,.8,v.y),1.);}'});const q=new T.Mesh(g,m);q.position.set(-2+i*7.3,5.6,-2.9);q.rotation.z=-.5;q.renderOrder=4;sc.add(q);this.shafts.push(m)}
    const NP=70,pg=new T.BufferGeometry();this.pp=new Float32Array(NP*3);this.pd=[...Array(NP)].map(()=>[Math.random()*(FL+8)-4,Math.random()*5,-4+Math.random()*8,Math.random()*6.28,.5+Math.random()]);pg.setAttribute('position',new T.BufferAttribute(this.pp,3));this.pg=pg;const pm=new T.PointsMaterial({size:.075,color:new T.Color(...th.mote),transparent:true,depthWrite:false,blending:T.AdditiveBlending});const P=new T.Points(pg,pm);P.frustumCulled=false;sc.add(P)},
  /* 화면 뒤처리 */
  post(){const rt=(o={})=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,...o});const A=this.A=rt({depthBuffer:true,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)});this.B1=rt();this.B2=rt();this.G1=rt();this.G2=rt();
    this.qs=new T.Scene();this.qc=new T.OrthographicCamera(-1,1,1,-1,0,1);this.qm=new T.Mesh(new T.PlaneGeometry(2,2));this.qm.frustumCulled=false;this.qs.add(this.qm);
    const sh=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:f,depthTest:false,depthWrite:false});const cu=this.cu={d:{value:A.depthTexture},n:{value:.5},f:{value:120},foc:{value:26},rng:{value:3}};
    this.mPre=sh({...cu,c:{value:A.texture}},COC+'varying vec2 v;uniform sampler2D c;void main(){gl_FragColor=vec4(min(texture2D(c,v).rgb,vec3(6.)),coc(v));}');
    this.mBlur=sh({c:{value:null},s:{value:new T.Vector2()}},'varying vec2 v;uniform sampler2D c;uniform vec2 s;void main(){vec4 a=vec4(0.);float w=0.,m=0.;for(int i=-6;i<=6;i++){float x=float(i);vec4 q=texture2D(c,v+s*x);float k=exp(-x*x/14.)*(q.a+.03);a.rgb+=q.rgb*k;m+=q.a*exp(-x*x/14.);w+=k;}gl_FragColor=vec4(a.rgb/w,m/5.9);}');
    this.mBr=sh({c:{value:A.texture}},'varying vec2 v;uniform sampler2D c;void main(){vec3 q=min(texture2D(c,v).rgb,vec3(5.));float l=max(q.r,max(q.g,q.b));gl_FragColor=vec4(q*smoothstep(.85,1.8,l),1.);}');
    this.mFin=sh({...cu,c:{value:A.texture},b:{value:this.B1.texture},g:{value:this.G1.texture},dof:{value:1},asp:{value:1},dim:{value:0},tint:{value:new T.Vector3(1,1,1)},gr:{value:new T.Vector3(...this.th.grade)}},COC+`varying vec2 v;uniform sampler2D c,b,g;uniform float dof,asp,dim;uniform vec3 tint,gr;
      void main(){vec4 s=texture2D(b,v);float k=max(coc(v),s.a*.5)*dof;vec3 x=mix(texture2D(c,v).rgb,s.rgb,smoothstep(.04,.7,k));x+=texture2D(g,v).rgb*.7;
      vec2 q=(v-.5)*vec2(min(asp,1.),min(1./asp,1.)*1.1);x*=mix(1.,.45,smoothstep(.1,.62,dot(q,q)*1.6));x=mix(x,dot(x,vec3(.3,.59,.11))*tint*1.15,dim);x*=gr*1.12;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);x=mix(vec3(dot(x,vec3(.3,.59,.11))),x,1.12);x=pow(clamp(x,0.,1.),vec3(1./2.2));gl_FragColor=vec4(x,1.);}`)},
  /* 필살기 하늘 장면 */
  sky(){const US=this.US=new T.Scene(),uc=this.uc=new T.OrthographicCamera(-5,5,5,-5,.1,50);uc.position.z=20;const bg=this.uBg=new T.Mesh(new T.PlaneGeometry(40,12),new T.ShaderMaterial({depthWrite:false,uniforms:{a:{value:new T.Color()},b:{value:new T.Color()}},vertexShader:MV,fragmentShader:'varying vec2 v;uniform vec3 a,b;void main(){float k=floor(v.y*26.)/26.;gl_FragColor=vec4(mix(b,a,smoothstep(.05,.85,k)),1.);}'}));bg.position.z=-5;US.add(bg);
    this.uM=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex(I.moon),alphaTest:.5}));this.uM.position.z=-3;US.add(this.uM);const rt=tex(I.ruin);rt.wrapS=T.RepeatWrapping;rt.repeat.x=6.4;const h=5*I.ruin.height/I.ruin.width*1.25;this.uR=new T.Mesh(new T.PlaneGeometry(40,h),new T.MeshBasicMaterial({map:rt,alphaTest:.5}));this.uR.position.set(0,-5+h/2-.4,-2);US.add(this.uR);
    this.uH=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({alphaTest:.5,transparent:true,side:T.DoubleSide}));US.add(this.uH);
    const g=new T.BufferGeometry(),p=[];for(let i=0;i<120;i++)p.push((Math.random()-.5)*20,Math.random()*9-3.2,-4);g.setAttribute('position',new T.Float32BufferAttribute(p,3));US.add(new T.Points(g,new T.PointsMaterial({size:3,sizeAttenuation:false,color:0xcfe0ff})))},
  resize(){if(!this.r)return;const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;{const bt=document.getElementById('bt');if(bt)bt.style.setProperty('--ctlB',Math.max(0,Math.round(bt.getBoundingClientRect().bottom-this.host.getBoundingClientRect().bottom))+'px')}
    this.W=w;this.H=h;const k=Math.min(this.PR,Math.sqrt(1.1e6/(w*h)));const a=Math.max(2,Math.round(w*k)),b=Math.max(2,Math.round(h*k));this.r.setPixelRatio(1);this.r.setSize(a,b,false);this.r.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%';this.A.setSize(a,b);this.B1.setSize(a>>1,b>>1);this.B2.setSize(a>>1,b>>1);this.G1.setSize(a>>2,b>>2);this.G2.setSize(a>>2,b>>2);this.mFin.uniforms.asp.value=w/h;this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
    const d=window.devicePixelRatio||1;this.ov.width=w*d;this.ov.height=h*d;this.oc.setTransform(d,0,0,d,0,0);
    const vh=Math.max(BT.view.width*U/this.cam.aspect,BT.view.minH*U);this.dist=vh/2/Math.tan(BT.view.fov*Math.PI/360)},
  texFor(im){let t=this.tex.get(im);if(!t){t=tex(im);this.tex.set(im,t)}return t},
  add(v){const g=new T.Group(),geo=new T.PlaneGeometry(1,1),rim=new T.Color(v.side==='me'?0x6ab8ff:0xff7a5a).lerp(new T.Color(this.th.sun[0]),.45).multiplyScalar(.55).toArray();let mat,mesh;
    if(!v.u.spr){const i=new Image();mat=new T.MeshStandardMaterial({color:0xffffff});mesh=new T.Mesh(geo,mat);mesh.visible=false;i.onload=()=>{mat.map=tex(i);mat.needsUpdate=true;mesh.visible=true};i.src='c/'+((window.__byId(v.u.id)||{}).i)+'.webp';mesh.scale.set(1.4,1.95,1);mesh.position.y=1.05}
    else{mat=lit(null,1,1,{rim,round:.55,mat:{emissive:new T.Color(0xffffff),emissiveIntensity:.42,transparent:false}});mesh=new T.Mesh(geo,mat);mesh.visible=false}
    mesh.castShadow=true;mesh.frustumCulled=false;g.add(mesh);this.sc.add(g);this.objs.set(v,{grp:g,mesh,geo,mat,cur:null})},
  remove(v){const o=this.objs.get(v);if(!o)return;this.sc.remove(o.grp);o.geo.dispose();o.mat.dispose();this.objs.delete(v)},
  frame(v,dtr){const o=this.objs.get(v);if(!o)return;const A=v.u.spr;let st=v.st;if(v.dead)st='faint';else if(v.hurt>0&&A&&A.hurt&&st!=='attack'&&st!=='shoot')st='hurt';o.grp.position.set(wx(v.x),0,wz(v.z));v.topY=80;if(!A)return;
    const a=A[st]||(st==='shoot'&&A.attack)||(st==='idle'&&A.walk)||A.walk||A.idle;const m=o.mat;if(o.cur!==a){o.cur=a;const t=this.texFor(a.im);m.map=t;m.emissiveMap=t;m.userData.px.value.set(1/a.im.width,1/a.im.height);m.needsUpdate=!o.mesh.visible;o.mesh.visible=true;v.fi=0;v.ft=0}
    if(!(v.stop>0))v.ft+=dtr*60;const d=(a.d&&a.d[v.fi%a.n])||6;if(v.ft>=d){v.ft=0;v.fi++;if(v.fi>=a.n){if(st==='attack'||st==='shoot'){v.st='idle';v.fi=0}else if(st==='faint')v.fi=a.n-1;else v.fi=0}}
    const fi=Math.min(a.n-1,v.fi%a.n);let face=v.side==='me'?1:-1;if(v.hero&&v.face&&v.st==='walk')face=v.face>0?1:-1;const row=Math.min(a.rows-1,face>0?2:6);
    const uv=o.geo.attributes.uv,u0=fi/a.cols,u1=(fi+1)/a.cols,v1=1-row/a.rows,v0=1-(row+1)/a.rows;uv.setXY(0,u0,v1);uv.setXY(1,u1,v1);uv.setXY(2,u0,v0);uv.setXY(3,u1,v0);uv.needsUpdate=true;
    const body=((a.bot||.8)-(a.top||.2))*(a.h||32),want=BT.bodyH*v.u.size*(v.hero?1.18:1)*BT.view.unit,s=X.clamp(want/Math.max(8,body),1.1,4.2)*U,w=(a.w||32)*s,h=(a.h||32)*s,ay=a.bot||((a.a&&a.a[1]&&a.h)?a.a[1]/a.h:.74),lift=v.air>0?Math.sin((1-v.air/.45)*Math.PI)*1.6:0;
    const born=X.G().t-v.born,drop=born<.28?(1-born/.28):0,sq=born>.28&&born<.42?1-(born-.28)/.14:0;
    o.mesh.scale.set(w*(v.stop>0?1.08:1)*(1+.18*sq),h*(v.stop>0?.93:1)*(1-.16*sq),1);o.mesh.position.y=h*(ay-.5)*(1-.16*sq)+lift+drop*drop*5;o.mesh.position.x=v.hurt>.12?(Math.random()-.5)*.12:0;
    o.mesh.rotation.z=v.dead?(v.side==='me'?1:-1)*Math.min(1,v.dt*3)*.5:v.hurt>.1?(v.side==='me'?.12:-.12):0;
    const H=m.userData.hit.value;if(v.flash>0)H.set(1.5,1.4,1.25,.75);else if(v.tint>0){v.tint-=dtr;H.set(1.6,.5,.2,.35*Math.min(1,v.tint/.12))}else if(v.glow>0)H.set(1.6,1.6,1.8,.22);else H.w=0;
    if(v.dead){const k=Math.max(0,1-v.dt/1.2);if(!m.transparent){m.transparent=true}m.opacity=k;m.alphaTest=.5*k}else if(m.transparent){m.transparent=false;m.opacity=1;m.alphaTest=.5}
    v.topY=(h*(ay-(a.top||0))+lift)/U},
  scr(x,y,z){const p=(this._v||(this._v=new T.Vector3())).set(wx(x),y*U,wz(z)).project(this.cam);return {x:(p.x+1)/2*this.W,y:(1-p.y)/2*this.H}},
  light(x,z,type,k){k=k||1;const L=this.lights.reduce((a,b)=>b.t<a.t?b:a);L.t=.5;L.k=k;L.pl.color.set(X.TCOL[type]||'#fff');L.pl.position.set(wx(x),1.5,wz(z)+1.1)},
  render(dtr){if(!this.r)return;const G=X.G(),C=G.cine,fd=C?0:dtr;for(const v of G.units)this.frame(v,fd);const t=performance.now()/1000;
    for(const w of ['me','foe']){const b=this.base[w];b.hit=Math.max(0,b.hit-dtr);b.fl=Math.max(0,b.fl-dtr);const m=b.m;if(!b.sx)continue;const q=b.hit>0?b.sq*(b.hit/.3):0,k=X.sideOf(w).base/BT.baseHp;m.position.x=b.bx+(b.hit>0?(Math.random()-.5)*(.15+.25*b.sq)*(b.hit/.3):0);m.material.color.setRGB(1,.72+.28*k,.72+.28*k);const h=m.material.userData.hit.value;h.set(1.6,1.5,1.25,b.fl>0?Math.min(1,b.fl/.08)*.6:0);
      if(G.collapse&&G.collapse.w===w){const c=G.collapse;c.t+=dtr;const e=Math.min(1,c.t/1.4);m.position.y=b.y0-e*e*b.sy*.6;m.rotation.z=(w==='foe'?-1:1)*e*.09;m.position.x+=(Math.random()-.5)*.25*(1-e);if(Math.random()<.5)this.fx.push({kind:'dust',x:b.x+(Math.random()-.5)*200,z:180+Math.random()*60,t:0,k:2.2})}else{m.scale.y=b.sy*(1-.05*q);m.scale.x=b.sx*(1+.03*q)}}
    for(const L of this.lights){L.t=Math.max(0,L.t-dtr);L.pl.intensity=L.t>0?(L.t/.5)**1.5*42*L.k:0}
    this.fires.forEach((l,i)=>l.intensity=26*(.88+.08*Math.sin(t*11+i)+.07*Math.sin(t*23.7+i*2)));this.ft.offset.x=(Math.floor(t*11)%7)/7;for(const s of this.shafts)s.uniforms.t.value=t+s.uniforms.t.value%1;
    this.pd.forEach((p,i)=>{this.pp[i*3]=p[0]+Math.sin(t*.4*p[4]+p[3])*.7;this.pp[i*3+1]=(p[1]+t*.22*p[4])%5.2;this.pp[i*3+2]=p[2]+Math.cos(t*.3+p[3])*.5});this.pg.attributes.position.needsUpdate=true;
    /* 카메라: 싸우는 자리를 따라가고, 필살기 때는 쓰는 쪽으로 다가감 */
    const mine=G.units.filter(u=>!u.dead&&u.side==='me'),foes=G.units.filter(u=>!u.dead&&u.side==='foe');let front=mine.length?Math.max(...mine.map(u=>u.x)):100,ef=foes.length?Math.min(...foes.map(u=>u.x)):BT.fieldLen-100,focus=ef-front<260?(front+ef)/2:front+70;if(G.camLock!=null)focus=G.camLock;else{if(front>BT.fieldLen-260)focus=Math.max(focus,front+70);if(ef<260&&!(front>BT.fieldLen-260))focus=Math.min(focus,ef-70)}
    const half=BT.view.width/2;focus=X.clamp(focus,half-150,BT.fieldLen-half+150);if(G.t<1.2)focus=X.clamp(-150+(focus+150)*(G.t/1.2),half-90,BT.fieldLen);if(G.cam==null)G.cam=focus;
    let zt=1,ty=1.75,tx=focus;const F=this.mFin.uniforms;let dim=0;if(C){tx=C.v.x+(C.v.side==='me'?20:-20);zt=.52;ty=1.15;dim=.8}else if(G.after>0){G.after-=dtr;zt=.86;dim=.18*G.after}
    G.cam+=(tx-G.cam)*Math.min(1,dtr*(C?9:3.6));this.zoomK+=(zt-this.zoomK)*Math.min(1,dtr*(C?8:4));this.ty=(this.ty??ty)+(ty-(this.ty??ty))*Math.min(1,dtr*7);F.dim.value+=(dim-F.dim.value)*Math.min(1,dtr*12);if(C)F.tint.value.set(...C.pal.tint);
    G.shake=Math.max(0,G.shake-dtr);const j=G.shake>0?G.shake*.32:0,sx=(Math.random()-.5)*j,sy=(Math.random()-.5)*j,pi=BT.view.tilt*Math.PI/180,d=this.dist*this.zoomK,X0=G.cam*U;
    this.cam.position.set(X0+sx+Math.sin(t*.35)*.12,this.ty+Math.sin(pi)*d+sy,.1+Math.cos(pi)*d);this.cam.lookAt(X0+sx,this.ty,.1);this.cam.updateMatrixWorld();this.cu.foc.value=d;this.cu.rng.value=2.1+1.2*this.zoomK;this.sc.fog.near=d+4;this.sc.fog.far=d+34;
    const X1=Math.round(X0*4)/4;this.sun.position.set(X1-6.5,12.5,8);this.sun.target.position.set(X1,0,0);this.skyM.position.x=X0;if(this.moonM)this.moonM.position.x=X0+1.6;
    const S=C&&C.t>=C.t1&&C.t<C.t2;if(S)this.skyStep(C);this.draw(S?this.US:this.sc,S?this.uc:this.cam,S);
    if(C){this.oc.clearRect(0,0,this.W,this.H);if(S)this.skyFx(C)}else this.draw2d(dtr);
    this.fpsT+=dtr;this.fpsN++;if(this.fpsT>2.2){const f=this.fpsN/this.fpsT;this.fpsT=0;this.fpsN=0;if(!document.hidden&&f<38){if(this.PR>.75){this.PR*=.8;this.resize()}else if(f<28&&this.sun.castShadow&&!this.low){this.low=1;this.sun.shadow.mapSize.set(512,512);if(this.sun.shadow.map){this.sun.shadow.map.dispose();this.sun.shadow.map=null}}}}},
  draw(sc,cam,sky){const r=this.r,{A,B1,B2,G1,G2,mPre,mBlur,mBr,mFin}=this,p=(m,t)=>{this.qm.material=m;r.setRenderTarget(t);r.render(this.qs,this.qc)},bl=(s,d,x,y)=>{mBlur.uniforms.c.value=s.texture;mBlur.uniforms.s.value.set(x,y);p(mBlur,d)};
    const d0=mFin.uniforms.dim.value;mFin.uniforms.dof.value=sky?0:1;if(sky)mFin.uniforms.dim.value=0;r.setRenderTarget(A);r.render(sc,cam);const w=B1.width,h=B1.height,q=h/420;p(mPre,B1);bl(B1,B2,1.35*q/w,0);bl(B2,B1,0,1.35*q/h);p(mBr,G1);for(const k of [1,2.4]){bl(G1,G2,k*q/G1.width,0);bl(G2,G1,0,k*q/G1.height)}p(mFin,null);mFin.uniforms.dim.value=d0},
  /* 하늘 장면: 큰 달 앞에 뛰어오른 포켓몬 → 기술이 달을 가로지름 */
  skyStep(C){const u=C.t-C.t1,as=this.W/this.H,go=u-.34,on=go>0,e=x=>1-(1-Math.min(1,Math.max(0,x)))**3,P=C.pal,sz=Math.min(8,10*as*1.12),dir=C.v.side==='me'?1:-1;this.uc.left=-5*as;this.uc.right=5*as;this.uc.updateProjectionMatrix();
    this.uBg.material.uniforms.a.value.set(on?P.a2:P.a);this.uBg.material.uniforms.b.value.set(on?P.b2:P.b);this.uM.material.color.setRGB(...(on?P.m2:P.m));this.uM.scale.set(sz,sz,1);this.uM.position.y=1-(1-e(u/.35))*6;this.uR.position.x=-dir*u*.3;
    const A=C.v.u.spr,a=A&&(on?(A.shoot||A.attack):A.idle||A.walk)||A&&A.walk;if(a){const m=this.uH.material,tx=this.texFor(a.im);if(m.map!==tx){m.map=tx;m.needsUpdate=true}const fi=Math.min(a.n-1,on?Math.floor(go*14)%a.n:0),row=Math.min(a.rows-1,dir>0?2:6),uv=this.uH.geometry.attributes.uv,u0=fi/a.cols,u1=(fi+1)/a.cols,v1=1-row/a.rows,v0=1-(row+1)/a.rows;uv.setXY(0,u0,v1);uv.setXY(1,u1,v1);uv.setXY(2,u0,v0);uv.setXY(3,u1,v0);uv.needsUpdate=true;
      const body=((a.bot||.8)-(a.top||.2))*a.h,s=Math.min(3.1,sz*.55)/body;this.uH.scale.set(a.w*s,a.h*s,1);C.hy=-3.6+e(u/.4)*4.4-(on?go*.5:0);this.uH.position.set(-dir*(as<1?.9:2.2),C.hy,0);m.color.set(on?0xffffff:0x06070f);if(on)m.color.multiplyScalar(1.1)}},
  skyFx(C){const go=C.t-C.t1-.34;if(go<0||!C.q||!window.CUPFX)return;const as=this.W/this.H,px=y=>(5-y)/10*this.H,py=x=>(x/as+5)/10*this.W,dir=C.v.side==='me'?1:-1,x0=py(-dir*(as<1?.9:2.2)*1),y0=px(C.hy),un=this.H*.3;const x1=dir>0?this.W*1.05:-this.W*.05;
    C.f.t=go+C.f.ht*.55;const L=Math.abs(x1-x0)/un;try{window.CUPFX.draw(this.oc,C.f,{cx:x0,cy:y0,tx:x1,ty:y0,gy:y0+un*.5,bh:un*.9,H:this.H,W:this.W,low:0,len:L,p:(k,h,l)=>[x0+(x1-x0)*k,y0+un*.5-h*un*.8+l*un*.15,un]})}catch(e){C.q=null}},
  dispose(){try{this.sc&&this.sc.traverse(o=>{o.geometry&&o.geometry.dispose();const m=o.material;if(m){for(const k of ['map','normalMap','emissiveMap'])m[k]&&m[k].dispose();m.dispose()}});for(const k of ['A','B1','B2','G1','G2'])this[k]&&this[k].dispose();for(const t of this.tex.values())t.dispose()}catch(e){}try{this.r.dispose();this.r.forceContextLoss&&this.r.forceContextLoss();this.r.domElement.remove()}catch(e){}this.r=null;this.sc=null;this.tex=new Map();this.objs=new Map()}
}}
/* 속성마다 필살기 하늘 색 */
const PAL={FIRE:'red',DRAGON:'violet',PSYCHIC:'violet',GHOST:'violet',POISON:'violet',DARK:'violet',WATER:'blue',ICE:'blue',FLYING:'blue',STEEL:'blue',GRASS:'green',BUG:'green',ELECTRIC:'gold',NORMAL:'gold',GROUND:'gold',ROCK:'gold',FIGHTING:'red',FAIRY:'pink'};
const PALS={blue:{a:0x0a1640,b:0x3f6fc4,a2:0x1c4a9a,b2:0xa9d4ff,m:[1,1.05,1.15],m2:[1.35,1.4,1.5],tint:[.32,.5,.95],c:'#1b3f8f'},red:{a:0x22050f,b:0x9c1a24,a2:0x5c0a18,b2:0xff8a4a,m:[1.15,.17,.13],m2:[1.7,.5,.3],tint:[.95,.34,.28],c:'#8a1620'},violet:{a:0x12062a,b:0x5a2a9c,a2:0x32107a,b2:0xd9a0ff,m:[.62,.32,1.1],m2:[1.2,.7,1.7],tint:[.6,.34,.98],c:'#43207f'},green:{a:0x04201c,b:0x2f8a5a,a2:0x0c4a34,b2:0xc8ffb0,m:[.55,1.1,.5],m2:[1,1.6,.8],tint:[.36,.9,.5],c:'#17643f'},gold:{a:0x241404,b:0xa8701c,a2:0x5c3608,b2:0xffe9a0,m:[1.15,.8,.28],m2:[1.7,1.3,.6],tint:[.98,.72,.32],c:'#7d5210'},pink:{a:0x2a0820,b:0xb04a86,a2:0x6a1c50,b2:0xffc6e6,m:[1.15,.5,.85],m2:[1.7,1,1.4],tint:[.98,.5,.78],c:'#8c2c66'}};
window.JDStage={load,over,THEME,pal:t=>PALS[PAL[t]||'gold'],get ready(){return !!T&&Object.keys(I).length===NAMES.length}};
