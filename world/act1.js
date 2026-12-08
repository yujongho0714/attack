'use strict';
/* ===== 1장 오픈월드: 그리기 · 조작 · 시작 ===== */
(function(){
const cv=$('cv'),ctx=cv.getContext('2d');let DPR=1,VW=0,VH=0,Z=1;
const cam={x:0,y:0};const PK={},SHEET={};let BUCK={};
const JOY={on:0,x:0,y:0,vx:0,vy:0,id:-1},KEY={};let AIM=null;

/* --- 불러오기 --- */
async function boot(){
 const bar=$('lb');let done=0,total=1;const tick=()=>{done++;bar.style.width=Math.min(100,done/total*70)+'%'};
 const sz=await (await fetch('ow/sizes.json?v=4')).json();Object.assign(SZ,sz);
 const jobs=[];
 for(const k in sz)jobs.push(img('ow/'+k+'.webp').then(i=>{IMG[k]=i;tick()}));
 for(const k of['altar','orb'])jobs.push(img('ow/'+k+'.webp').then(i=>{IMG[k]=i;SZ[k]=[i.width,i.height];tick()}));
 for(const k of FXN)jobs.push(img('fx/'+k+'.webp').then(i=>{IMG[k]=i;tick()}));
 for(const[k,f]of Object.entries({tr:'trainer_POKEMONTRAINER_Red',prof:'trainer_PROFESSOR',n0:'NPC_01',n1:'NPC_02',n2:'NPC_YoungWoman',n3:'NPC_Schoolboy',nurse:'NPC_MidageWoman'}))jobs.push(img('../poke/chars/'+f+'.png').then(i=>{SHEET[k]=i;tick()}));
 for(const k in MON)jobs.push(fetch('../poke/rz/'+k+'/'+k+'.pmd.json').then(r=>r.json()).then(async d=>{const P={a:{}};for(const an of['idle','walk','attack','hurt']){const A=d.anims[an]||d.anims.walk;const im=await img('../poke/rz/'+k+'/'+A.f+'-Anim.png');P.a[an]=Object.assign({},A,{im,rows:im?Math.round(im.height/A.h):1,tot:A.d.reduce((a,b)=>a+b,0)})}PK[k]=P;tick()}).catch(()=>tick()));
 total=jobs.length+12;await Promise.all(jobs);
 for(const k of Object.keys(IMG))if(k.startsWith('g_'))PAT[k]=ctx.createPattern(IMG[k],'repeat');
 // 얼굴
 const face=(sh)=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.fillStyle='#2b3a52';x.fillRect(0,0,64,64);x.drawImage(SHEET[sh],4,0,24,24,4,6,56,56);return c.toDataURL()};
 FACE.prof=face('prof');FACE.tr=face('tr');FACE.nurse=face('nurse');
 for(const k of['PIKACHU','SQUIRTLE','PIDGEY'])FACE[k]='../poke/pk/portrait/'+String(MON[k].dex).padStart(4,'0')+'/Normal.png';
 // 세계 만들기 (나눠서 해야 멈춘 것처럼 안 보여요)
 for(let j=0;j<SH;j+=20){for(let jj=j;jj<Math.min(SH,j+20);jj++)for(let i=0;i<SW;i++)TS[jj*SW+i]=terr((i+.5)/SUB,(jj+.5)/SUB);bar.style.width=(70+j/SH*25)+'%';await new Promise(r=>setTimeout(r,0))}
 buildFlags();buildObjects();buildMasks();
 const sv=load();setupWorld(sv);
 buildBuckets();buildMini();
 resize();cam.x=TR.x;cam.y=TR.y;buildPortraits();buildSkills();updQ();
 $('load').style.display='none';
 if(!sv)talk([{t:'어서 와요! 나는 이 마을의 포켓몬 박사예요.'},{t:'마을 위쪽 하얀 큰 건물이 내 연구소예요. 연구소 앞으로 와 줄래요?'},{who:'도움말',face:FACE.tr,t:'왼쪽 아래를 누르고 밀면 걸어요. 위쪽 노란 화살표를 따라가요!'}]);
 let last=performance.now();
 function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;try{step(dt);draw()}catch(e){console.error(e)}requestAnimationFrame(loop)}
 requestAnimationFrame(loop);
 setInterval(save,5000);
}
function buildBuckets(){BUCK={};for(const o of OBJ){const[w,h]=SZ[o.im]||[64,64],s=o.s||1;const x0=Math.floor((o.x-w*s/2)/CH),x1=Math.floor((o.x+w*s/2)/CH),y0=Math.floor((o.y-h*s)/CH),y1=Math.floor(o.y/CH);
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){(BUCK[i+','+j]=BUCK[i+','+j]||[]).push(o)}}}

/* --- 미니맵 --- */
let MMB=null;const TCOL=['#5d9a3e','#2f5a2a','#c09060','#e6d39a','#5ec8c8','#2a4a8a','#6a5f58'];
function buildMini(){MMB=document.createElement('canvas');MMB.width=MW;MMB.height=MH;const x=MMB.getContext('2d');
 for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const t=TS[(j*SUB+2)*SW+i*SUB+2];x.fillStyle=TCOL[t];x.fillRect(i,j,1,1);const f=FL[j*MW+i];if(f&F_CLF){x.fillStyle='#7a5c40';x.fillRect(i,j,1,1)}else if(f&F_BLK&&t!==T_DI){x.fillStyle='rgba(10,30,10,.55)';x.fillRect(i,j,1,1)}}
 const B=GEO.bridge;x.fillStyle='#a0703a';x.fillRect(B[0]-4,B[1]-1,8,2)}
function drawMini(c,sc){const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(MMB,0,0,MW*sc,MH*sc);const L=leader();
 const dot=(px,py,col,r)=>{x.fillStyle='#000';x.fillRect(px/C*sc-r-1,py/C*sc-r-1,r*2+2,r*2+2);x.fillStyle=col;x.fillRect(px/C*sc-r,py/C*sc-r,r*2,r*2)};
 const tg=(window.trackTg&&trackTg())||QS[G.q]&&QS[G.q].tg();if(tg&&(G.t*2|0)%2)dot(tg.x,tg.y,'#ff3a3a',sc*1.6);
 for(const m of PARTY)if(m.hp>0&&m!==L)dot(m.x,m.y,'#ffffff',sc*.8);if(L!==TR)dot(TR.x,TR.y,'#9fd4ff',sc*.8);
 if(window.STOPS)for(const s of STOPS)dot(s.x,s.y,(G.stopT[s.id]||0)>Date.now()?'#7a5aa8':'#4ad4ff',sc*.9);
 dot(L.x,L.y,'#ffe066',sc*1.3);
 if(sc>2){x.font='bold '+(sc*4)+'px G,sans-serif';x.textAlign='center';x.lineWidth=4;x.strokeStyle='#000';x.fillStyle='#fff';
  for(const[s,px,py]of[['마을',36,100],['초원',85,112],['호수',98,22],['숲',30,48],['동굴',172,16],['해변',165,112],['다리',125,101]]){x.strokeText(s,px*sc,py*sc);x.fillText(s,px*sc,py*sc)}}}

/* --- 화면 크기 --- */
function resize(){DPR=Math.min(2,window.devicePixelRatio||1);VW=innerWidth;VH=innerHeight;cv.width=VW*DPR;cv.height=VH*DPR;Z=cl(Math.min(VH/580,VW/960),.5,1.4);
 $('ui').style.setProperty('--z',cl(Math.min(VH/412,VW/860),.7,1.4).toFixed(3));posHint()}
addEventListener('resize',resize);

/* --- 그리기 도우미 --- */
function drawMon(e,x,y,s,alpha,clip){const P=PK[e.key];if(!P)return;const A=P.a[e.anim]||P.a.walk;if(!A.im)return;
 let fi=0;if(e.anim==='attack'||e.anim==='hurt'){const p=cl(1-e.an/.42,0,.999);fi=Math.floor(p*A.n)}else{let t=Math.floor(e.at*60)%A.tot;for(fi=0;fi<A.n;fi++){t-=A.d[fi];if(t<0)break}fi=Math.min(fi,A.n-1)}
 const row=Math.min(e.dir,A.rows-1);const ax=A.a?A.a[0]:A.w/2,ay=A.a?A.a[1]:A.h*.8;
 ctx.save();ctx.globalAlpha=alpha==null?1:alpha;if(e.hit>0&&((e.hit*30)|0)%2)ctx.globalAlpha*=.35;
 if(clip){ctx.beginPath();ctx.rect(x-A.w*s,y-A.h*s*2,A.w*s*2,A.h*s*2-clip);ctx.clip()}
 ctx.imageSmoothingEnabled=false;ctx.drawImage(A.im,fi*A.w,row*A.h,A.w,A.h,x-ax*s,y-ay*s,A.w*s,A.h*s);ctx.restore()}
const TROW=[0,2,2,2,3,1,1,1];
function drawTr(sh,e,x,y,s=2){const im=SHEET[sh];if(!im)return;const fi=e.mv?Math.floor(e.at*8)%4:0;ctx.imageSmoothingEnabled=false;ctx.drawImage(im,fi*32,TROW[e.dir]*48,32,48,x-16*s,y-46*s,32*s,48*s)}
function drawObj(o,a){const im=IMG[o.im];if(!im)return;const[w,h]=SZ[o.im],s=o.s||1;ctx.globalAlpha=a==null?1:a;ctx.imageSmoothingEnabled=true;ctx.drawImage(im,o.x-w*s/2,o.y-h*s,w*s,h*s);ctx.globalAlpha=1}
function drawStrip(name,f,n,x,y,s,a){const im=IMG[name];if(!im)return;const fw=im.width/n,fh=im.height;ctx.globalAlpha=a==null?1:a;ctx.imageSmoothingEnabled=false;ctx.drawImage(im,(f|0)*fw,0,fw,fh,x-fw*s/2,y-fh*s/2,fw*s,fh*s);ctx.globalAlpha=1}
function shadow(x,y,s,a=.55){drawStrip('fx_shadow',0,4,x,y,s*.45,a)}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function bubble(x,y,s){ctx.font='bold 15px G,sans-serif';const w=ctx.measureText(s).width+20;rr(x-w/2,y-30,w,28,8);ctx.fillStyle='#fff8e2';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#3a2914';ctx.stroke();ctx.fillStyle='#2a1c0c';ctx.textAlign='center';ctx.fillText(s,x,y-11)}
const monScale=e=>e.sc||(e.boss?2.4:2);

/* --- 한 걸음 --- */
let lastStep={x:0,y:0},decT=0,warnT=0,healT=0,spT=0,landTo=null;
function step(dt){
 G.t+=dt;
 for(const f of FX)f.t+=dt;for(let i=FX.length-1;i>=0;i--)if(FX[i].t>FX[i].d)FX.splice(i,1);
 for(const t of TXT)t.t+=dt;for(let i=TXT.length-1;i>=0;i--)if(TXT[i].t>1)TXT.splice(i,1);
 for(const d of DEC)d.t+=dt;for(let i=DEC.length-1;i>=0;i--)if(DEC[i].t>DEC[i].d)DEC.splice(i,1);
 for(const n of NPC){n.at=(n.at||0)+dt}
 if(G.paused)return;
 const L=leader();
 // 입력
 let ix=JOY.vx,iy=JOY.vy;if(KEY.ArrowLeft||KEY.a)ix=-1;if(KEY.ArrowRight||KEY.d)ix=1;if(KEY.ArrowUp||KEY.w)iy=-1;if(KEY.ArrowDown||KEY.s)iy=1;
 const il=Math.hypot(ix,iy);if(il>1){ix/=il;iy/=il}
 // 날기
 for(const m of PARTY){if(m.flying)m.flyH=Math.min(1,m.flyH+dt*3);else m.flyH=Math.max(0,m.flyH-dt*3)}
 if(L.flying){G.stam=Math.max(0,G.stam-dt/7);if(G.stam<=0){if(canStand(L.x,L.y,Object.assign({},L,{flying:0}))){L.flying=0;landTo=null;toast('힘이 빠져서 내려왔어요')}else{if(!landTo)landTo=findLand(L);if(landTo){const a=Math.atan2(landTo.y-L.y,landTo.x-L.x);ix=Math.cos(a);iy=Math.sin(a)}}}}
 else{G.stam=Math.min(1,G.stam+dt/4);landTo=null}
 // 이동
 const spd=(L===TR?150:175)*(L.flying?1.3:L.swim?.8:(fAt(L.x,L.y)&F_SHAL)?.82:1);
 L.mv=0;
 if(L.dash){const d=L.dash;d.t-=dt;moveE(L,d.vx*dt,d.vy*dt);for(const e of EN)if(d.dm&&!e.dead&&e.hp>0&&!d.hit.has(e)&&Math.hypot(e.x-L.x,e.y-L.y)<(e.boss?110:64)){d.hit.add(e);hurt(e,d.dm,L);if(d.fx)fx(d.fx,e.x,e.y-26,1.3,{d:.35})}if(d.t<=0)L.dash=null}
 else if(il>.15){L.dir=dirOf(ix,iy);const ok=moveE(L,ix*spd*dt,iy*spd*dt);L.mv=1;
  if(!ok&&G.t-warnT>2.5){warnT=G.t;bumpHint(L)}}
 L.at=(L.at||0)+dt;if(L.mon&&L.anim!=='attack')L.anim=L.mv?'walk':'idle';
 L.swim=!L.flying&&!!(fAt(L.x,L.y+4)&F_WAT)&&!(fAt(L.x,L.y+4)&F_BRG);
 // 발자국 · 풀 · 물결
 if(L.mv&&!L.flying)trailFx(L,dt);
 // 따라오기
 if(Math.hypot(L.x-lastStep.x,L.y-lastStep.y)>12){TRAIL.push({x:L.x,y:L.y});lastStep={x:L.x,y:L.y};if(TRAIL.length>260)TRAIL.shift()}
 followers().forEach((f,k)=>follow(f,k,dt,L));
 // 스킬 쿨 · 자동 싸움
 for(const m of PARTY){for(let i=0;i<4;i++)m.cd[i]=Math.max(0,m.cd[i]-dt);if(m.an>0){m.an-=dt;if(m.an<=0)m.anim='idle'}m.hit=Math.max(0,m.hit-dt)}
 if(L.mon&&JOY.hold&&!L.flying)useSkill(L,0,true);
 // 야생 포켓몬
 for(const e of EN)if(!e.dead)enemyAI(e,dt,L);
 for(let i=EN.length-1;i>=0;i--)if(EN[i].dead)EN.splice(i,1);
 // 공격 날아가기
 for(let i=PRJ.length-1;i>=0;i--){const p=PRJ[i];p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;let hit=null;for(const e of EN)if(!e.dead&&e.hp>0&&Math.hypot(e.x-p.x,e.y-26-p.y)<(e.boss?70:30)){hit=e;break}
  if(hit){hurt(hit,p.dm,p.src);fx(p.fx,p.x,p.y,1.6*(p.sc||1),{d:.4});PRJ.splice(i,1)}else if(p.t>p.life){fx(p.fx,p.x,p.y,.9,{d:.3});PRJ.splice(i,1)}}
 // 표시 (보스 땅 찌르기)
 for(let i=MARKS.length-1;i>=0;i--){const m=MARKS[i];m.t+=dt;if(m.t>=m.d){fx('p_earth_spike',m.x,m.y-30,1.7,{d:.5});snd(70,.25,'sawtooth',.06,60);for(const p of PARTY)if(p.hp>0&&Math.hypot(p.x-m.x,p.y-m.y)<m.r)hurt(p,m.dm,{x:m.x,y:m.y});MARKS.splice(i,1)}}
 interact(L,dt);if(window.moreStep)moreStep(dt,L);
 // 생기기
 spT-=dt;if(spT<=0){spT=1;for(const Z of ZONES){if(Z.cave&&!GATE.open)continue;if(Math.hypot(Z.x-L.x,Z.y-L.y)>1700||Z.live.length>=Z.n)continue;Z.cd-=1;if(Z.cd<=0){spawnIn(Z);Z.cd=5}}}
 // 카메라
 const tx=L.x,ty=L.y-(L.flyH||0)*30-20;cam.x+=(tx-cam.x)*Math.min(1,dt*6);cam.y+=(ty-cam.y)*Math.min(1,dt*6);
 const hw=VW/2/Z,hh=VH/2/Z;cam.x=cl(cam.x,hw,WW-hw);cam.y=cl(cam.y,hh,WH-hh);
 updHud(dt);
}
function bumpHint(L){const f=why(L.x+[0,.7,1,.7,0,-.7,-1,-.7][L.dir]*14,L.y+[1,.7,0,-.7,-1,-.7,0,.7][L.dir]*14);
 const sw=PARTY.find(m=>m.swimA&&m.hp>0),fl=PARTY.find(m=>m.flyA&&m.hp>0);
 if(f&F_WAT&&!L.swimA)toast(sw?'물이에요! '+MON[sw.key].n+' 얼굴을 누르면 헤엄쳐요':'깊은 물이라 못 들어가요');
 else if(f&F_CLF)toast(fl?'절벽이에요! '+MON[fl.key].n+' 얼굴을 누르고 날기를 눌러요':'절벽이라 못 올라가요');
 else if(f&F_DOOR)toast(G.key?'문 앞으로 가면 열려요':'문이 잠겨 있어요. 열쇠 조각 3개가 필요해요 ('+G.frag+' / 3)');
 else if(f&F_EDG)toast('더 갈 수 없어요')}
function findLand(L){const g={flying:0,swimA:L.swimA};for(let r=20;r<600;r+=20)for(let a=0;a<6.28;a+=.3){const x=L.x+Math.cos(a)*r,y=L.y+Math.sin(a)*r;if(canStand(x,y,g))return{x,y}}return null}
function trailFx(L,dt){decT-=dt;const t=tAt(L.x,L.y),f=fAt(L.x,L.y);if(decT>0)return;decT=.22;
 if(L.swim){fx('fx_wake',L.x,L.y+4,.9,{d:.5,ow:1,rot:L.dir});return}
 if(f&F_SHAL&&!(f&F_BRG)){fx('fx_splash',L.x,L.y-6,.6,{d:.4,ow:1});return}
 if(f&F_TG){fx('fx_rustle',L.x,L.y-6,.9,{d:.35,ow:1});return}
 if(t===T_DI||t===T_SA){const sd=(DEC.length%2)?1:-1;DEC.push({im:(L.mon?'fp_paw':'fp_shoe')+(t===T_SA?'_s':''),x:L.x+sd*6,y:L.y,t:0,d:3,rot:Math.atan2([1,.7,0,-.7,-1,-.7,0,.7][L.dir],[0,.7,1,.7,0,-.7,-1,-.7][L.dir])+Math.PI/2})}}
function follow(f,k,dt,L){
 if(f.mon&&f.hp>0){const E=nearestEnemy(f.x,f.y,240);if(E&&Math.hypot(L.x-f.x,L.y-f.y)<460&&!E.wat){fight(f,E,dt);return}}
 const idx=TRAIL.length-1-(k+1)*4,T=TRAIL[idx]||(TRAIL.length?TRAIL[0]:L);const dx=T.x-f.x,dy=T.y-f.y,d=Math.hypot(dx,dy);
 f.at=(f.at||0)+dt;f.mv=0;
 if(d>14){const s=Math.min(240,d*3+60)*dt;const ok=moveE(f,dx/d*s,dy/d*s);f.dir=dirOf(dx,dy);f.mv=ok?1:0;f.stuck=ok?0:(f.stuck||0)+dt}
 if(f.mon&&f.anim!=='attack')f.anim=f.mv?'walk':'idle';
 f.swim=!!(fAt(f.x,f.y+4)&F_WAT)&&!(fAt(f.x,f.y+4)&F_BRG);
 const dl=Math.hypot(L.x-f.x,L.y-f.y);if(dl>1000&&!L.flying&&!L.swim){const p=spotNear(L,f);if(p){f.x=p.x;f.y=p.y;fx('p_poof',f.x,f.y-20,.8)}}
 if(f.mv&&!f.swim)trailFxF(f,dt)}
function trailFxF(f,dt){f.dt2=(f.dt2||0)-dt;if(f.dt2>0)return;f.dt2=.3;const t=tAt(f.x,f.y),fl=fAt(f.x,f.y);if(fl&F_TG)fx('fx_rustle',f.x,f.y-6,.8,{d:.35,ow:1});else if(t===T_DI||t===T_SA)DEC.push({im:(f.mon?'fp_paw':'fp_shoe')+(t===T_SA?'_s':''),x:f.x,y:f.y,t:0,d:2.5,rot:0})}
function fight(m,E,dt){const d=Math.hypot(E.x-m.x,E.y-m.y);m.dir=dirOf(E.x-m.x,E.y-m.y);m.at=(m.at||0)+dt;
 if(d>380){const s=170*dt;m.mv=moveE(m,(E.x-m.x)/d*s,(E.y-m.y)/d*s);if(m.anim!=='attack')m.anim='walk'}
 else{if(m.anim!=='attack')m.anim='idle';if(m.cd[2]<=0&&R0()<.015)useSkill(m,2,true);else useSkill(m,0,true)}}

/* --- 야생 포켓몬 생각 --- */
function enemyAI(e,dt,L){if(e.catching)return;e.at+=dt;e.hit=Math.max(0,e.hit-dt);if(e.an>0){e.an-=dt;if(e.an<=0)e.anim='idle'}
 if(Math.hypot(e.x-L.x,e.y-L.y)>1700)return;
 if(e.boss)return bossAI(e,dt);
 let T=null,bd=e.aggro?380:200;for(const m of PARTY){if(m.hp<=0||m.flying)continue;const d=Math.hypot(m.x-e.x,m.y-e.y);if(d<bd){bd=d;T=m}}
 e.cd-=dt;
 if(T&&Math.hypot(e.x-e.hx,e.y-e.hy)<560){e.aggro=1;e.dir=dirOf(T.x-e.x,T.y-e.y);
  if(e.wind>0){e.wind-=dt;if(e.wind<=0&&Math.hypot(T.x-e.x,T.y-e.y)<66){hurt(T,e.atk*rnd(.85,1.15),e);fx('p_crit_hit',T.x,T.y-30,.7,{d:.3})}return}
  if(bd>44){const s=(80+e.lv*3)*dt;e.mv=moveE(e,(T.x-e.x)/bd*s,(T.y-e.y)/bd*s);if(e.anim!=='attack')e.anim='walk'}
  else if(e.cd<=0){e.cd=1.5;e.wind=.38;e.anim='attack';e.an=.42}
  else if(e.anim!=='attack')e.anim='idle';return}
 e.aggro=0;e.wt-=dt;if(e.wt<=0||!e.tx){const a=rnd(0,6.28),r=rnd(0,130);e.tx=e.hx+Math.cos(a)*r;e.ty=e.hy+Math.sin(a)*r;e.wt=rnd(2,4.5)}
 const dx=e.tx-e.x,dy=e.ty-e.y,d=Math.hypot(dx,dy);if(d>8){const s=48*dt;if(!moveE(e,dx/d*s,dy/d*s))e.wt=0;e.dir=dirOf(dx,dy);if(e.anim!=='attack')e.anim='walk'}else if(e.anim!=='attack')e.anim='idle'}
function bossAI(e,dt){const tg=PARTY.filter(m=>m.hp>0);let T=null,bd=1e9;for(const m of tg){const d=Math.hypot(m.x-e.x,m.y-e.y);if(d<bd){bd=d;T=m}}
 if(!T||bd>620){e.aggro=0;if(e.anim!=='attack')e.anim='idle';return}
 if(!e.aggro){e.aggro=1;bigT(e.mini?'우두머리 '+e.nm+'!':'롱스톤!','땅이 빨개지면 피해요',2400)}
 e.dir=dirOf(T.x-e.x,T.y-e.y);e.cd-=dt;
 if(e.wind>0){e.wind-=dt;if(e.wind<=0){fx('p_quake',e.x,e.y-20,2,{d:.5});snd(60,.3,'sawtooth',.07,40);for(const m of tg)if(Math.hypot(m.x-e.x,m.y-e.y)<150)hurt(m,e.atk*.9,e)}return}
 if(bd>150){const s=55*dt;moveE(e,(T.x-e.x)/bd*s,(T.y-e.y)/bd*s);if(e.anim!=='attack')e.anim='walk'}else if(e.anim!=='attack')e.anim='idle';
 if(e.cd<=0){if(bd<150&&R0()<.55){e.wind=.6;e.anim='attack';e.an=.6;e.cd=2.2}
  else{const ts=tg.slice().sort(()=>R0()-.5).slice(0,3);for(const m of ts)MARKS.push({x:m.x,y:m.y,r:80,t:0,d:1.15,dm:e.atk*1.2});e.anim='attack';e.an=.42;e.cd=3.4;snd(110,.2,'square',.04,-40)}}
 if(e.hp<e.maxhp*.5&&!e.sum&&!e.mini){e.sum=1;toast('롱스톤이 주뱃을 불렀어요!');for(let i=0;i<2;i++){const z={key:'ZUBAT',x:e.x+(i?120:-120),y:e.y+40,dir:0,at:0,anim:'idle',an:0,zone:'c',lv:9,cd:1,wt:0,hit:0,aggro:1};z.hx=z.x;z.hy=z.y;z.maxhp=z.hp=16+9*7;z.atk=3+9*1.25;if(canStand(z.x,z.y,z))EN.push(z)}}}

/* --- 만지기 (보물 · 사람 · 문) --- */
function interact(L,dt){
 for(let i=ITEMS.length-1;i>=0;i--){const it=ITEMS[i];it.t=(it.t||0)+dt;if(Math.hypot(it.x-L.x,it.y-L.y)>42)continue;
  if(it.k==='egg'){if(G.q!==3)continue;ITEMS.splice(i,1);fx('p_loot_beam',it.x,it.y-40,1.2,{d:.8});snd(784,.2,'triangle',.06);
   talk([{who:'도움말',face:FACE.tr,t:'알을 주웠어요! 어? 알이 흔들려요…'},{who:'구구',face:FACE.PIDGEY,t:'구구! (알에서 구구가 나왔어요. 구구는 하늘을 날 수 있어요!)'},{t:'숲속 절벽 안에 보물상자가 있대요. 구구로 날아서 넘어가 봐요!'}],()=>{addMon('PIDGEY',5);setQ(4);hintOn(PARTY.length-1,'눌러서 구구로 바꾸고, 날기를 눌러요')});continue}
  if(it.k==='ball'){ITEMS.splice(i,1);G.balls[it.t]++;txt(L.x,L.y-80,BALLN[it.t]+' +1','#ffe066',14);snd(880,.06,'triangle',.04);continue}
  if(it.k==='berry'){ITEMS.splice(i,1);const m=alive().sort((a,b)=>a.hp/a.maxhp-b.hp/b.maxhp)[0];if(m){const h=Math.round(m.maxhp*.4);m.hp=Math.min(m.maxhp,m.hp+h);txt(m.x,m.y-70,'+'+h,'#7fffa0');fx('p_sunburst',m.x,m.y-30,.6,{d:.5})}snd(990,.08,'triangle',.04)}}
 for(const c of CHESTS){if(c.open||Math.hypot(c.x-L.x,c.y-L.y)>58)continue;
  if(c.q&&G.q<4){if(!c.w){c.w=1;toast('단단히 잠긴 상자예요. 나중에 다시 와요')}continue}
  c.open=1;fx('p_chest_open',c.x,c.y-30,1.4,{d:.7});fx('p_loot_beam',c.x,c.y-50,1.2,{d:.9});snd(660,.15,'triangle',.05,300);
  if(c.q){G.frag=Math.max(G.frag,1);talk([{who:'도움말',face:FACE.tr,t:'열쇠 조각을 찾았어요! (1 / 3)'},{t:'동굴 문을 열려면 조각이 3개 있어야 해요. 나머지는 우두머리 포켓몬들이 가지고 있어요.'},{t:'먼저 다리를 건너 남쪽 해변의 우두머리 깨비참을 찾아가요!'}],()=>{setQ(5);spawnMini()})}
  else{gainExp(30);for(const m of PARTY)m.hp=Math.min(m.maxhp,m.hp+Math.round(m.maxhp*.3));toast('숨은 보물! 경험치 +30 · 기운도 났어요');updQ();if(treasN()>=5)bigT('보물을 다 찾았어요!','정말 대단해요');save()}}
 // 박사님 · 마을 사람
 for(const n of NPC){const d=Math.hypot(n.x-L.x,n.y-L.y);n.near=d<90;
  if(n.sp==='prof'&&G.q===0&&d<80){talk([{t:'왔군요! 오늘부터 모험을 떠날 친구를 소개할게요.'},{who:'피카츄',face:FACE.PIKACHU,t:'피카피카! (피카츄가 친구가 되었어요)'},{t:'초원 수풀에 야생 포켓몬이 숨어 있어요. 3마리를 이겨 보세요.'},{t:'위쪽 피카츄 얼굴을 누르면 피카츄를 직접 움직이고, 오른쪽 아래 단추로 기술을 써요!'}],()=>{addMon('PIKACHU',5);setQ(1);hintOn(0,'눌러서 피카츄로 싸워요')});return}
  if(n.walk){n.t-=dt;if(n.t<=0){n.tx=n.hx+rnd(-60,60);n.ty=n.hy+rnd(-40,40);n.t=rnd(2,5)}if(!n.near&&n.tx!=null){const dx=n.tx-n.x,dy=n.ty-n.y,dd=Math.hypot(dx,dy);n.mv=dd>4;if(n.mv){moveE(n,dx/dd*40*dt,dy/dd*40*dt);n.dir=dirOf(dx,dy)}}else n.mv=0}}
 // 문
 if(G.q===7&&!GATE.open&&G.key&&Math.hypot(GATE.x-L.x,GATE.y-L.y)<120){openGate();talk([{who:'도움말',face:FACE.tr,t:'철컥! 완성한 황금 열쇠로 문이 열렸어요.'},{t:'안쪽에 아주 큰 롱스톤이 있어요. 땅이 빨갛게 빛나면 그 자리를 피해요! 구구로 날면 안 맞아요.'}],()=>{spawnBoss();setQ(8)})}
 // 포켓몬센터
 healT-=dt;const cx=W(GEO.center[0]),cy=W(GEO.center[1]);if(healT<=0&&Math.hypot(cx-L.x,cy+12-L.y)<70&&PARTY.some(m=>m.hp<m.maxhp)){healT=5;for(const m of PARTY){if(m.hp<=0){m.x=L.x;m.y=L.y+20}m.hp=m.maxhp}fx('p_holy_pillar',L.x,L.y-40,1.2,{d:.8});toast('포켓몬이 모두 건강해졌어요!');snd(880,.2,'triangle',.05,200);buildPortraits()}}

/* --- 그리기 --- */
function draw(){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#1c2a18';ctx.fillRect(0,0,cv.width,cv.height);
 const k=DPR*Z;ctx.setTransform(k,0,0,k,(VW/2-cam.x*Z)*DPR,(VH/2-cam.y*Z)*DPR);
 const x0=cam.x-VW/2/Z,y0=cam.y-VH/2/Z,x1=cam.x+VW/2/Z,y1=cam.y+VH/2/Z;
 ctx.imageSmoothingEnabled=false;
 for(let j=Math.floor(y0/CH);j<=Math.floor(y1/CH);j++)for(let i=Math.floor(x0/CH);i<=Math.floor(x1/CH);i++){if(i<0||j<0||i*CH>=WW||j*CH>=WH)continue;ctx.drawImage(chunk(i,j),i*CH,j*CH,CH+.5,CH+.5)}
 // 보이는 물건
 const vis=new Set();for(let j=Math.floor((y0-60)/CH);j<=Math.floor((y1+400)/CH);j++)for(let i=Math.floor((x0-300)/CH);i<=Math.floor((x1+300)/CH);i++){const b=BUCK[i+','+j];if(b)for(const o of b)vis.add(o)}
 const L=leader();
 for(const o of vis)if(o.flat)drawObj(o);
 for(const d of DEC){const im=IMG[d.im];if(!im)continue;ctx.save();ctx.globalAlpha=Math.min(.7,(d.d-d.t)/d.d);ctx.translate(d.x,d.y);ctx.rotate(d.rot||0);ctx.drawImage(im,-im.width/2,-im.height/2);ctx.restore()}
 for(const m of MARKS){const p=m.t/m.d;ctx.beginPath();ctx.ellipse(m.x,m.y,m.r,m.r*.6,0,0,7);ctx.fillStyle='rgba(255,40,30,'+(.18+p*.3)+')';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='rgba(255,80,60,.9)';ctx.stroke();ctx.beginPath();ctx.ellipse(m.x,m.y,m.r*p,m.r*.6*p,0,0,7);ctx.fillStyle='rgba(255,60,40,.35)';ctx.fill()}
 // 그림자
 const ents=[TR,...PARTY.filter(m=>m.hp>0),...EN.filter(e=>!e.dead&&!e.catching),...NPC];
 for(const e of ents){if(e.x<x0-200||e.x>x1+200||e.y<y0-100||e.y>y1+300)continue;if(e.swim||e.wat)continue;const s=e.boss?3.4:e.mon||e.key?1:1;shadow(e.x,e.y+2,(e.flyH?(1-.35*e.flyH):1)*s,e.flyH?.35:.5)}
 // 앞뒤 순서대로
 const list=[];
 for(const o of vis)if(!o.flat)list.push({y:o.y,o});
 for(const c of CHESTS)list.push({y:c.y,c});for(const it of ITEMS)list.push({y:it.y,it});
 for(const n of NPC)list.push({y:n.y,n});
 for(const e of ents){if(e.n!==undefined||NPC.includes(e))continue;if(e.flyH>.05)continue;list.push({y:e.y,e})}
 list.push({y:ALTAR.y+1,orb:1});if(window.moreList)moreList(list,x0,y0,x1,y1);
 list.sort((a,b)=>a.y-b.y);
 for(const d of list){
  if(d.o){const o=d.o,[w,h]=SZ[o.im]||[0,0],s=o.s||1;if(o.x+w*s/2<x0||o.x-w*s/2>x1||o.y-h*s>y1||o.y<y0)continue;
   let a=1;if((o.tree||o.bld||o.cliff)&&L.y<o.y-6&&L.y>o.y-h*s+20&&Math.abs(L.x-o.x)<w*s*.42)a=.5;drawObj(o,a)}
  else if(d.c){const c=d.c;drawObj({im:c.open?'chest_open':'chest',x:c.x,y:c.y+6,s:1})}
  else if(d.it&&d.it.strip){const it=d.it;drawStrip('ball'+it.t,0,4,it.x,it.y-12+Math.sin(G.t*4+it.x)*3,.6)}
  else if(d.it){const it=d.it;drawObj({im:it.im,x:it.x,y:it.y+Math.sin(G.t*3+it.x)*3,s:1});if(it.k==='egg'&&G.q>=3)drawStrip('fx_ripple',(G.t*6|0)%4,4,it.x,it.y+4,.9,.8)}
  else if(d.n){const n=d.n;drawTr(n.sp,n,n.x,n.y)}
  else if(d.orb){if(!IMG.orb)continue;const bob=Math.sin(G.t*2)*6,oy=ALTAR.y-118+bob;ctx.save();ctx.translate(ALTAR.x,oy);ctx.rotate(G.t*(G.won?2.4:.8));const im=IMG.orb,s=G.won?1.5:1.15;ctx.imageSmoothingEnabled=true;ctx.drawImage(im,-im.width*s/2,-im.height*s/2,im.width*s,im.height*s);
   ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(G.won?.55:.18)+Math.sin(G.t*3)*.12;ctx.drawImage(im,-im.width*s*.6,-im.height*s*.6,im.width*s*1.2,im.height*s*1.2);ctx.restore()}
  else if(d.cb)d.cb(ctx,drawStrip,drawObj);
  else drawEnt(d.e)}
 for(const e of ents)if(e.flyH>.05&&!NPC.includes(e))drawEnt(e);
 // 조준 표시
 if(AIM&&AIM.on&&L.mon){const sk=SK[L.key][AIM.i],R=skRange(sk),l=Math.hypot(AIM.x,AIM.y)||1,ux=AIM.x/l,uy=AIM.y/l;ctx.save();ctx.fillStyle='rgba(255,255,255,.28)';ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=3;
  if(sk.k==='aoe'){ctx.beginPath();ctx.ellipse(L.x,L.y,sk.r,sk.r*.62,0,0,7);ctx.fill();ctx.stroke()}
  else if(sk.k==='strike'){const k=Math.min(1,l/60),tx=L.x+ux*R*k,ty=L.y+uy*R*k;ctx.setLineDash([10,8]);ctx.beginPath();ctx.moveTo(L.x,L.y-20);ctx.lineTo(tx,ty);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.ellipse(tx,ty,sk.big?120:85,(sk.big?120:85)*.62,0,0,7);ctx.fill();ctx.stroke()}
  else if(sk.k==='spread'){ctx.translate(L.x,L.y-14);ctx.rotate(Math.atan2(uy,ux));ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R,-.36,.36);ctx.closePath();ctx.fill();ctx.stroke()}
  else{const w=sk.k==='melee'?70:sk.k==='dash'?60:sk.k==='beam'?70:40,Rl=sk.k==='melee'?150:R;ctx.translate(L.x,L.y-14);ctx.rotate(Math.atan2(uy,ux));ctx.beginPath();ctx.rect(0,-w/2,Rl,w);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(Rl,-w/2-10);ctx.lineTo(Rl+26,0);ctx.lineTo(Rl,w/2+10);ctx.closePath();ctx.fillStyle='rgba(255,255,255,.7)';ctx.fill()}
  ctx.restore()}
 // 효과
 for(const f of FX){const n=f.one?1:f.ow?4:12,fr=Math.min(n-1,f.t/f.d*n);if(f.ow)drawStrip(f.name,fr,n,f.x,f.y,f.s,1-Math.max(0,f.t/f.d-.7)*2);else drawStrip(f.name,fr,n,f.x,f.y,f.s)}
 if(window.moreDraw)moreDraw(ctx,drawStrip,drawMon);
 for(const p of PRJ){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.t*10);drawStrip(p.fx,(3+p.t*20|0)%8+2,12,0,0,.95*(p.sc||1));ctx.restore()}
 // 피 · 글자
 for(const e of EN){if(e.dead||e.boss||(e.hp>=e.maxhp&&(e.iv||0)<3))continue;const y=e.y-(PK[e.key]?PK[e.key].a.walk.h*2+6:70);if(e.iv>=3){ctx.font='bold 12px G,sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffd23a';ctx.strokeStyle='#000';ctx.lineWidth=3;const st='★'.repeat(e.iv);ctx.strokeText(st,e.x,y-4);ctx.fillText(st,e.x,y-4)}ctx.fillStyle='#000';ctx.fillRect(e.x-23,y-1,46,7);ctx.fillStyle=e.hp/e.maxhp>.4?'#6fe05a':'#ff6a4a';ctx.fillRect(e.x-22,y,44*e.hp/e.maxhp,5)}
 for(const n of NPC){if(n.near&&n.say()){bubble(n.x,n.y-104,n.say())}}
 if(G.q===0){const p=NPC[0];bubble(p.x,p.y-104,'여기예요!')}
 ctx.textAlign='center';for(const t of TXT){ctx.globalAlpha=1-Math.max(0,t.t-.6)/.4;ctx.font='bold '+t.sz+'px G,sans-serif';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.strokeText(t.s,t.x,t.y-t.t*40);ctx.fillStyle=t.col;ctx.fillText(t.s,t.x,t.y-t.t*40)}ctx.globalAlpha=1;
 // 할 일 화살표
 const tg=(window.trackTg&&trackTg())||QS[G.q]&&QS[G.q].tg();
 if(tg&&!G.paused){const sx=(tg.x-cam.x)*Z+VW/2,sy=(tg.y-cam.y)*Z+VH/2;ctx.setTransform(DPR,0,0,DPR,0,0);
  const m=60;if(sx>m&&sx<VW-m&&sy>150&&sy<VH-m){const by=sy-(tg.boss?260:tg.sp?110:70)*Z-Math.abs(Math.sin(G.t*4))*10;arrow(sx,by,Math.PI/2,1)}
  else{const a=Math.atan2(sy-VH/2,sx-VW/2);let ax=VW/2+Math.cos(a)*VW,ay=VH/2+Math.sin(a)*VW;const k2=Math.min(Math.abs((VW/2-70)/(ax-VW/2||1e-6)),Math.abs((VH/2-70)/(ay-VH/2||1e-6)));ax=VW/2+(ax-VW/2)*k2;ay=cl(VH/2+(ay-VH/2)*k2,110,VH-70);arrow(ax,ay,a,1+Math.sin(G.t*6)*.1)}}
 ctx.setTransform(DPR,0,0,DPR,0,0);
 const BB=(G.mini&&G.mini.aggro&&G.mini.hp>0)?G.mini:G.boss;if(BB&&BB.hp>0&&BB.aggro){const w=Math.min(420,VW*.5),x=VW/2-w/2,y=VH-44;ctx.fillStyle='rgba(0,0,0,.7)';rr(x-6,y-22,w+12,40,6);ctx.fill();ctx.fillStyle='#3a1a10';ctx.fillRect(x,y,w,12);ctx.fillStyle='#e8503a';ctx.fillRect(x,y,w*BB.hp/BB.maxhp,12);ctx.font='bold 13px G,sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(BB.mini?'우두머리 '+BB.nm:'롱스톤',VW/2,y-6)}
}
function arrow(x,y,a,s){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(s,s);ctx.beginPath();ctx.moveTo(18,0);ctx.lineTo(-12,-15);ctx.lineTo(-5,0);ctx.lineTo(-12,15);ctx.closePath();ctx.fillStyle='#ffd23a';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#3a2914';ctx.stroke();ctx.restore()}
function drawEnt(e){if(e.flyH>.3&&e.mon&&((G.t*10|0)%3===0)&&!e.wt2){e.wt2=1;setTimeout(()=>e.wt2=0,90);fx('fx_dust',e.x+rnd(-20,20),e.y-(e.flyH*110)+30,.6,{d:.35,ow:1})}
 if(e===TR){drawTr('tr',TR,TR.x,TR.y-(TR.flyH||0)*44);return}
 const s=monScale(e)*(1+(e.flyH||0)*.25),lift=(e.flyH||0)*(110+Math.sin(G.t*7)*8)+(MON[e.key]&&MON[e.key].hov?8+Math.sin(G.t*5+e.x)*3:0);
 if(e.swim||e.wat){drawMon(e,e.x,e.y+8+Math.sin(G.t*4+e.x)*2,s,1,14);drawStrip('fx_ripple',(G.t*5|0)%4,4,e.x,e.y+6,.8,.8);return}
 drawMon(e,e.x,e.y-lift,s)}

/* --- 위쪽 화면 --- */
function buildPortraits(){const P=$('pts');P.innerHTML='';const all=[{tr:1},...PARTY];
 all.forEach((m,i)=>{const d=document.createElement('div');const idx=i-1;d.className='pt'+((G.ctrl===idx)?' on':'')+(m.mon&&m.hp<=0?' dead':'');
  d.innerHTML='<div class="im" style="background-image:url('+(m.tr?FACE.tr:(FACE[m.key]||'../poke/pk/portrait/'+String(MON[m.key].dex).padStart(4,'0')+'/Normal.png'))+')"></div><div class="fr"></div>'+(m.mon?'<div class="hp"><i style="width:'+(m.hp/m.maxhp*100)+'%"></i></div><div class="lv tx">Lv.'+m.lv+'</div><div class="iv">'+'★'.repeat(m.iv||1)+'</div>'+(m.swimA?'<div class="ab tx">헤엄</div>':m.flyA?'<div class="ab f tx">날기</div>':''):'<div class="hp" style="opacity:0"></div>');
  d.onpointerdown=ev=>{ev.stopPropagation();if(m.mon&&m.hp<=0){toast(MON[m.key].n+'(이)가 지쳤어요. 포켓몬센터에 가요');return}if(HINT&&HINT.i===idx)hintOff();setCtrl(idx)};P.appendChild(d)});
 setTimeout(posHint,30)}
function buildSkills(){const S=$('sks');S.querySelectorAll('.sk').forEach(e=>e.remove());const L=leader();const fly=$('fly');
 fly.style.display=L.flyA?'flex':'none';fly.style.right='176px';fly.style.top='auto';fly.style.bottom='70px';
 if(!L.mon)return;
 const pos=[[0,0,1],[106,0],[94,72],[22,104]];
 SK[L.key].forEach((s,i)=>{const b=document.createElement('div');b.className='sk'+(pos[i][2]?' big':'');b.style.right=pos[i][0]+'px';b.style.bottom=pos[i][1]+'px';b.style.backgroundImage='url(ow/ui_sk_'+SKC[i]+'.webp)';b.innerHTML='<div class="cd"></div><b class="tx"'+(s.n.length>4?' style="font-size:.8em"':'')+'>'+s.n+'</b>';
  b.onpointerdown=ev=>{ev.stopPropagation();ev.preventDefault();try{b.setPointerCapture(ev.pointerId)}catch(e){}AIM={i,sx:ev.clientX,sy:ev.clientY,x:0,y:0,on:0,id:ev.pointerId,t:performance.now()};if(i===0)JOY.hold=1};
  b.onpointermove=ev=>{if(!AIM||AIM.id!==ev.pointerId)return;AIM.x=ev.clientX-AIM.sx;AIM.y=ev.clientY-AIM.sy;if(Math.hypot(AIM.x,AIM.y)>16){AIM.on=1;JOY.hold=0}};
  b.onpointerup=ev=>{if(!AIM||AIM.id!==ev.pointerId){JOY.hold=0;return}const A=AIM;AIM=null;JOY.hold=0;const L=leader();if(A.on)useSkill(L,A.i,false,{x:A.x,y:A.y});else if(!(A.i===0&&performance.now()-A.t>350))useSkill(L,A.i)};
  b.onpointercancel=()=>{AIM=null;JOY.hold=0};S.appendChild(b)})}
let hudT=0;function updHud(dt){hudT-=dt;const L=leader();
 const sk=document.querySelectorAll('#sks .sk');if(L.mon)sk.forEach((b,i)=>{const c=SK[L.key][i];b.querySelector('.cd').style.setProperty('--p',(L.cd[i]/c.c*100).toFixed(1)+'%');b.style.opacity=L.flying?.45:1});
 const fly=$('fly');if(L.flyA){fly.classList.toggle('on',!!L.flying);fly.querySelector('b').textContent=L.flying?'내리기':'날기';fly.querySelector('.st').style.setProperty('--s',(G.stam*100).toFixed(0)+'%')}
 if(hudT>0)return;hudT=.2;
 const pts=document.querySelectorAll('#pts .pt');PARTY.forEach((m,i)=>{const e=pts[i+1];if(!e)return;const h=e.querySelector('.hp i');if(h)h.style.width=(m.hp/m.maxhp*100)+'%';e.classList.toggle('dead',m.hp<=0)});
 drawMini($('mmc'),1);if(window.moreHud)moreHud();if(QS[G.q]&&QS[G.q].sub)updQ()}

/* --- 조작 --- */
$('fly').onpointerdown=ev=>{ev.stopPropagation();const L=leader();if(!L.flyA)return;
 if(L.flying){if(canStand(L.x,L.y,Object.assign({},L,{flying:0}))){L.flying=0;fx('fx_dust',L.x,L.y,1,{d:.4,ow:1})}else toast('여기는 내릴 수 없어요')}
 else{if(G.stam<.2){toast('조금 쉬었다가 날아요');return}L.flying=1;if(HINT)hintOff();fx('fx_dust',L.x,L.y,1.2,{d:.4,ow:1});snd(500,.15,'triangle',.04,300)}};
$('dlg').onpointerdown=ev=>{ev.stopPropagation();nextLine()};
$('quest').onpointerdown=ev=>{ev.stopPropagation();openBig()};
$('mm').onpointerdown=ev=>{ev.stopPropagation();openBig()};
function openBig(){const c=$('bmc'),sc=Math.max(2,Math.min(5,Math.floor(Math.min(innerWidth*.9/MW,innerHeight*.82/MH)*2)/2));c.width=MW*sc;c.height=MH*sc;drawMini(c,sc);$('big2').style.display='flex';G.paused=1}
$('big2').onpointerdown=()=>{$('big2').style.display='none';G.paused=$('dlg').classList.contains('on')?1:0};
$('back').onpointerdown=ev=>{ev.stopPropagation();save();$('gmenu').style.display='flex'};$('gmenu').querySelector('.x').onclick=()=>{$('gmenu').style.display='none'};
const joyEl=$('joy'),knob=$('knob');
cv.addEventListener('pointerdown',ev=>{if(ev.clientX<innerWidth*.55){JOY.on=1;JOY.id=ev.pointerId;JOY.x=ev.clientX;JOY.y=ev.clientY;const z=parseFloat(getComputedStyle(joyEl).zoom)||1;joyEl.style.left=(ev.clientX/z-65)+'px';joyEl.style.top=(ev.clientY/z-51)+'px';joyEl.style.bottom='auto';cv.setPointerCapture(ev.pointerId)}});
cv.addEventListener('pointermove',ev=>{if(!JOY.on||ev.pointerId!==JOY.id)return;let dx=ev.clientX-JOY.x,dy=ev.clientY-JOY.y;const d=Math.hypot(dx,dy),mx=48;if(d>mx){dx=dx/d*mx;dy=dy/d*mx}JOY.vx=dx/mx;JOY.vy=dy/mx;if(Math.hypot(JOY.vx,JOY.vy)<.2){JOY.vx=JOY.vy=0}knob.style.transform='translate('+dx+'px,'+dy+'px)'});
const joyEnd=ev=>{if(ev.pointerId!==JOY.id)return;JOY.on=0;JOY.vx=JOY.vy=0;JOY.id=-1;knob.style.transform='';joyEl.style.left='';joyEl.style.top='';joyEl.style.bottom=''};
cv.addEventListener('pointerup',joyEnd);cv.addEventListener('pointercancel',joyEnd);
addEventListener('keydown',e=>{KEY[e.key]=1;if(e.key===' '){$('fly').onpointerdown(new Event('x'))}if('1234'.includes(e.key)&&e.key.length===1)useSkill(leader(),+e.key-1);if(e.key==='Enter'&&$('dlg').classList.contains('on'))nextLine();if(e.key==='Tab'){e.preventDefault();setCtrl(G.ctrl+1<PARTY.length?G.ctrl+1:-1)}});
addEventListener('keyup',e=>{KEY[e.key]=0});
window.buildPortraits=buildPortraits;window.drawStripG=drawStrip;window.monScaleG=monScale;window.buildSkills=buildSkills;
window.__ow={G,PARTY:()=>PARTY,TR,EN,setCtrl,useSkill,CHESTS,ITEMS,GATE,leader};
boot().catch(e=>{$('load').firstElementChild.textContent='불러오기 실패: '+e.message;console.error(e)});
})();
