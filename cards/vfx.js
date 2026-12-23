/* 정도 카드 · 기술 이펙트 엔진 (three.js r128)
   그림은 전부 제미나이(ui/vfx/*), 이 파일은 그림을 배치·움직임·시간만 정한다.
   GPT 검수(12/23): 재료 분리, 명중 순간에 맞춤, 화염 본체는 일반 알파, 섬광·바닥광만 약한 가산, 카메라 회전 없음.
   숫자는 VFXCFG 한곳에. H = 캐릭터 화면 키(월드 단위). */
(function(){
'use strict';
const VFXCFG={
  fire:{
    core:{tex:'fire_core',cols:4,rows:4,n:16,life:.5,size:2.1,scale:[.82,.98,1.05,1.08,1.1,1.12],y:.45},
    flash:{tex:'fire_flash',cols:4,rows:1,life:.07,size:.95},
    orb:{tex:'fire_orb',cols:4,rows:2,n:8,fps:18,size:.6},
    arc:{tex:'fire_arc',cols:4,rows:1,n:3,life:.55,h:1.9,r:.6,deg:110},
    ring:{tex:'shock_ring',life:.28,d0:.4,d1:1.9,op:.9},
    glow:{tex:'ground_glow',life:.38,d:2.2,op:.55},
    ember:{tex:'embers',cols:4,rows:4,big:5,long:6,small:10,rise:4},
    smoke:{tex:'smoke',cols:4,rows:2,n:8,count:4,delay:.12,life:.75,size:.85,op:.42},
    tint:[1,.72,.5],tintLife:.22,shake:.2,stop:.08
  }
};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a),easeOut=t=>1-(1-t)*(1-t);
const VFX={ready:false,tex:{},live:[],
  async init(scene,cam,base){const T=window.THREE;this.T=T;this.sc=scene;this.cam=cam;base=base||'ui/vfx/';
    const names=['fire_core','fire_flash','fire_orb','fire_arc','shock_ring','ground_glow','embers','smoke'];
    const ld=n=>new Promise(ok=>new T.TextureLoader().load(base+n+'.png',t=>{t.magFilter=T.NearestFilter;t.minFilter=T.LinearFilter;t.generateMipmaps=false;ok([n,t])},null,()=>ok([n,null])));
    for(const [n,t] of await Promise.all(names.map(ld)))this.tex[n]=t;
    this.plane=new T.PlaneGeometry(1,1);this.ready=!!this.tex.fire_core;return this.ready},
  mat(name,add,op){const T=this.T;const t=this.tex[name].clone();t.needsUpdate=true;return new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:op==null?1:op,blending:add?T.AdditiveBlending:T.NormalBlending})},
  frame(m,f,cols,rows){m.map.repeat.set(1/cols,1/rows);const c=f%cols,r=Math.floor(f/cols);m.map.offset.set(c/cols,1-(r+1)/rows)},
  bill(name,add,op){const m=new this.T.Mesh(this.plane,this.mat(name,add,op));m.renderOrder=5;this.sc.add(m);return m},
  flat(name,add,op){const m=new this.T.Mesh(this.plane,this.mat(name,add,op));m.rotation.x=-Math.PI/2;m.renderOrder=2;this.sc.add(m);return m},
  kill(m){this.sc.remove(m);m.material.map.dispose();m.material.dispose();if(m.geometry!==this.plane)m.geometry.dispose()},
  add(o){this.live.push(o);return o},
  /* 날아가는 불탄: from→to 를 dur 초 동안 */
  cast(from,to,dur,H,type){if(!this.ready)return;const C=VFXCFG[type]||VFXCFG.fire,O=C.orb;const m=this.bill(O.tex,false,1);this.frame(m.material,0,O.cols,O.rows);const s=O.size*H;m.scale.set(s,s,1);
    this.add({k:'orb',m,t:0,dur:Math.max(.05,dur),from,to,O,H,trail:0})},
  /* 명중: 실제 피해가 들어가는 순간에 부른다 */
  impact(p,H,type,dir,power){if(!this.ready)return;const C=VFXCFG[type]||VFXCFG.fire;const k=clamp(power||1,.6,1.6);H*=k;
    const y=p.y!=null?p.y:H*C.core.y;
    /* 0프레임: 섬광 */
    {const m=this.bill(C.flash.tex,true,1);this.frame(m.material,Math.floor(Math.random()*4),C.flash.cols,C.flash.rows);const s=C.flash.size*H;m.scale.set(s,s,1);m.position.set(p.x,y,p.z+.5);this.add({k:'fade',m,t:0,life:C.flash.life,s0:s,s1:s*1.15})}
    /* 화염 본체 플립북 (일반 알파) */
    {const m=this.bill(C.core.tex,false,1);const s=C.core.size*H;m.position.set(p.x,y,p.z);this.add({k:'flip',m,t:0,life:C.core.life,cols:C.core.cols,rows:C.core.rows,n:C.core.n,s,sc:C.core.scale,delay:.02})}
    /* 바깥 화염: 적 앞뒤를 감싸는 곡면 조각 */
    for(let i=0;i<C.arc.n;i++){const ang=(i/C.arc.n)*Math.PI*2+rnd(-.4,.4);const g=new this.T.CylinderGeometry(C.arc.r*H,C.arc.r*H*.7,C.arc.h*H,10,1,true,ang,C.arc.deg*Math.PI/180);
      const m=new this.T.Mesh(g,this.mat(C.arc.tex,false,0));m.material.side=this.T.DoubleSide;this.frame(m.material,i%C.arc.cols,C.arc.cols,C.arc.rows);m.position.set(p.x,C.arc.h*H*.5,p.z);m.renderOrder=4;this.sc.add(m);
      this.add({k:'arc',m,t:-.05-i*.03,life:C.arc.life,spin:rnd(-1.2,1.2),grow:rnd(1.25,1.5)})}
    /* 바닥 충격파·바닥 빛 */
    {const m=this.flat(C.ring.tex,true,C.ring.op);m.position.set(p.x,1.2,p.z);this.add({k:'ring',m,t:0,life:C.ring.life,d0:C.ring.d0*H,d1:C.ring.d1*H,op:C.ring.op})}
    {const m=this.flat(C.glow.tex,true,C.glow.op);m.position.set(p.x,.8,p.z);const d=C.glow.d*H;m.scale.set(d,d,1);this.add({k:'glow',m,t:0,life:C.glow.life,op:C.glow.op})}
    /* 파편: 큰 조각(떨어짐) · 긴 불꽃(앞으로) · 작은 불씨(퍼짐) · 잔불(올라감) */
    const E=C.ember,spawn=(n,kind)=>{for(let i=0;i<n;i++){const m=this.bill(E.tex,kind!=='big',1);this.frame(m.material,kind==='big'?Math.floor(Math.random()*5):kind==='long'?5+Math.floor(Math.random()*6):11+Math.floor(Math.random()*5),E.cols,E.rows);
      const sz=(kind==='big'?.2:kind==='long'?.14:kind==='rise'?.07:.08)*H*rnd(.7,1.2);m.scale.set(sz,sz,1);m.position.set(p.x,y,p.z);
      const th=Math.random()*Math.PI*2,biasX=(dir||1)*(Math.random()<.6?1:0);let vx,vy,vz,gr;
      if(kind==='big'){vx=(Math.cos(th)*.6+biasX*.8)*rnd(2,3.5)*H;vz=Math.sin(th)*1.2*H;vy=rnd(2,3.2)*H;gr=rnd(7,11)*H}
      else if(kind==='long'){vx=(dir||1)*rnd(4,6)*H;vz=rnd(-1,1)*H;vy=rnd(.8,2)*H;gr=4*H}
      else if(kind==='rise'){vx=rnd(-.6,.6)*H;vz=rnd(-.6,.6)*H;vy=rnd(1,1.8)*H;gr=-1.2*H}
      else{vx=Math.cos(th)*rnd(3.5,6)*H;vz=Math.sin(th)*rnd(1.5,3)*H;vy=rnd(1.5,4)*H;gr=6*H}
      this.add({k:'deb',kind,m,t:kind==='rise'?-rnd(.12,.25):0,life:kind==='big'?rnd(.28,.47):kind==='rise'?rnd(.5,.8):rnd(.25,.65),vx,vy,vz,gr,s:sz,rot:rnd(-8,8)})}};
    spawn(E.big,'big');spawn(E.long,'long');spawn(E.small,'small');spawn(E.rise,'rise');
    /* 연기: 조금 늦게, 천천히 올라감 */
    for(let i=0;i<C.smoke.count;i++){const m=this.bill(C.smoke.tex,false,0);const s=C.smoke.size*H*rnd(.7,1.1);m.position.set(p.x+rnd(-.3,.3)*H,y+rnd(0,.3)*H,p.z+rnd(-.3,.3)*H);
      this.add({k:'smoke',m,t:-C.smoke.delay-i*.05,life:C.smoke.life*rnd(.8,1.1),cols:C.smoke.cols,rows:C.smoke.rows,n:C.smoke.n,s,op:C.smoke.op,vy:rnd(.6,1)*H})}
    return {tint:C.tint,tintLife:C.tintLife,shake:C.shake,stop:C.stop}},
  update(dt){const q=this.cam.quaternion;
    for(const o of this.live){o.t+=dt;const m=o.m;if(o.t<0){m.visible=false;continue}m.visible=true;const u=o.life?clamp(o.t/o.life,0,1):0;
      if(o.k==='orb'){const k=clamp(o.t/o.dur,0,1);m.position.set(o.from.x+(o.to.x-o.from.x)*k,o.from.y+(o.to.y-o.from.y)*k+Math.sin(k*Math.PI)*o.H*.25,o.from.z+(o.to.z-o.from.z)*k);
        this.frame(m.material,Math.floor(o.t*o.O.fps)%o.O.n,o.O.cols,o.O.rows);const dx=o.to.x-o.from.x;m.scale.x=Math.abs(m.scale.x)*(dx<0?-1:1);m.quaternion.copy(q);if(k>=1)o.dead=1}
      else if(o.k==='fade'){m.quaternion.copy(q);m.material.opacity=1-u;const s=o.s0+(o.s1-o.s0)*u;m.scale.set(s,s,1);if(u>=1)o.dead=1}
      else if(o.k==='flip'){m.quaternion.copy(q);const tt=Math.max(0,o.t-o.delay),uu=clamp(tt/o.life,0,1);this.frame(m.material,Math.min(o.n-1,Math.floor(uu*o.n)),o.cols,o.rows);
        const sc=o.sc,fi=uu*(sc.length-1),i0=Math.floor(fi),w=fi-i0,k=sc[i0]+(sc[Math.min(sc.length-1,i0+1)]-sc[i0])*w;m.scale.set(o.s*k,o.s*k,1);m.material.opacity=uu>.85?1-(uu-.85)/.15:1;if(uu>=1)o.dead=1}
      else if(o.k==='arc'){m.rotation.y+=o.spin*dt;const g=1+(o.grow-1)*easeOut(u);m.scale.set(g,1+u*.5,g);m.material.opacity=u<.15?u/.15:1-Math.max(0,(u-.45)/.55);if(u>=1)o.dead=1}
      else if(o.k==='ring'){const d=o.d0+(o.d1-o.d0)*easeOut(u);m.scale.set(d,d,1);m.material.opacity=o.op*(1-u);if(u>=1)o.dead=1}
      else if(o.k==='glow'){m.material.opacity=o.op*(u<.1?u/.1:1-(u-.1)/.9);if(u>=1)o.dead=1}
      else if(o.k==='deb'){o.vy-=o.gr*dt;const f=1-1.5*dt;o.vx*=f;o.vz*=f;m.position.x+=o.vx*dt;m.position.y=Math.max(2,m.position.y+o.vy*dt);m.position.z+=o.vz*dt;m.quaternion.copy(q);if(o.kind==='long')m.rotateZ(Math.atan2(o.vy,o.vx));else m.rotateZ(o.rot*o.t);
        const s=o.s*(1-u*.5);m.scale.set(s,s,1);m.material.opacity=u>.6?1-(u-.6)/.4:1;if(u>=1)o.dead=1}
      else if(o.k==='smoke'){m.quaternion.copy(q);m.position.y+=o.vy*dt;this.frame(m.material,Math.min(o.n-1,Math.floor(u*o.n)),o.cols,o.rows);const s=o.s*(.3+.7*easeOut(u));m.scale.set(s,s,1);m.material.opacity=o.op*(u<.2?u/.2:1-(u-.2)/.8);if(u>=1)o.dead=1}}
    for(const o of this.live)if(o.dead)this.kill(o.m);this.live=this.live.filter(o=>!o.dead)},
  clear(){for(const o of this.live)this.kill(o.m);this.live=[]}};
window.VFX=VFX;window.VFXCFG=VFXCFG;
})();
