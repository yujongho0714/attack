// 뼈대 캐릭터 엔진: 옷 입은 그림을 조각내 뼈대로 움직이고 무기를 손에 쥐여 준다
const RIG={R:{},IMG:{},NW:170,NH:160,PX:30,PY:40};RIG.FY=RIG.PY+10+82;
(function(){
const D2R=Math.PI/180,lerp=(a,b,t)=>a+(b-a)*t,snap=a=>Math.round(a/7.5)*7.5;
const load=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=s});
// 공격 각도: [쉬는, 들어올림, 내려침]  (0=팔이 아래, 90=앞(왼쪽), 180=위)
const SWORD={f:[0,150,15],s:[0,205,55],b:[0,175,10]};
const GUN={f:[0,20,20],s:[0,90,90],b:[0,0,0]};
const CARRY={sword:{f:30,s:60,b:-30},gun:{f:0,s:0,b:0}};
function curve(p){if(p<.38)return[0,p/.38];if(p<.62)return[1,(p-.38)/.24];return[2,(p-.62)/.38]}
function armAngle(w,dir,p){const A2=(w==='gun'?GUN:SWORD)[dir];if(w!=='gun')return p<.45?A2[1]:A2[2];return p<.25?(A2[1]+A2[0])/2:A2[1];const A=(w==='gun'?GUN:SWORD)[dir],[ph,a]=curve(p),e=t=>1-Math.pow(1-t,3);
  if(w==='gun'){if(ph===0)return lerp(A[0],A[1],e(a));if(ph===1)return A[1]+(a<.3?-12:0);return lerp(A[1],A[0],a)}
  if(ph===0)return lerp(A[0],A[1],e(a));if(ph===1)return lerp(A[1],A[2],e(a));return lerp(A[2],A[0],a)}
function pose(dir,walk,t,atk,w){
  const ph=t*Math.PI*2*1.7,s=walk?Math.sin(ph):0,bob=walk?-Math.round(Math.abs(Math.sin(ph))):0;
  const P={},set=(k,dx,dy,r)=>P[k]={dx,dy,r:r||0};const lean=atk!=null&&w==='sword'&&atk>=.45?1:0;
  if(dir==='f'){set('f_legR',0,-Math.round(Math.max(0,s)*2));set('f_legL',0,-Math.round(Math.max(0,-s)*2));
    set('f_torso',0,bob+lean);set('f_head',0,bob+lean);set('f_armL',0,bob+lean,-s*14);set('f_armR',0,bob+lean,atk!=null?armAngle(w,'f',atk):s*14);P.w='f_armR'}
  if(dir==='s'){set('s_legF',-Math.round(s*2),-Math.round(Math.max(0,s)));set('s_legB',Math.round(s*2),-Math.round(Math.max(0,-s)));
    set('s_torso',-lean,bob);set('s_head',-lean,bob);set('s_arm',-lean,bob,atk!=null?armAngle(w,'s',atk):s*28);P.w='s_arm'}
  if(dir==='b'){set('b_legL',0,-Math.round(Math.max(0,s)*2));set('b_legR',0,-Math.round(Math.max(0,-s)*2));
    set('b_torso',0,bob-lean);set('b_head',0,bob-lean);set('b_armL',0,bob-lean,-s*14);set('b_armR',0,bob-lean,atk!=null?armAngle(w,'b',atk):s*14);P.w='b_armR'}
  return P}
const ORDER={f:['f_legR','f_legL','f_torso','f_armL','f_armR','f_head'],s:['s_legB','s_legF','s_torso','s_head','s_arm'],b:['b_legL','b_legR','b_armL','b_armR','b_torso','b_head']};
function drawPart(g,rig,im,k,q){const d=rig[k];if(!d||!q)return;const[x,y,w,h]=d.r;
  g.save();g.translate(d.p[0]+q.dx,d.p[1]+q.dy);if(q.r)g.rotate(snap(q.r)*D2R);g.drawImage(im,x,y,w,h,d.o[0]-d.p[0],d.o[1]-d.p[1],w,h);g.restore()}
function hand(rig,k,q){const d=rig[k];const L=d.o[1]+d.r[3]-d.p[1]-3;const a=snap(q.r)*D2R;return[d.p[0]+q.dx-Math.sin(a)*L,d.p[1]+q.dy+Math.cos(a)*L,a]}
function drawWeapon(g,rig,P,dir,atk,w){const q=P[P.w];const[hx,hy,a]=hand(rig,P.w,q);const W=RIG.IMG['w_'+w];if(!W)return;
  g.save();g.translate(Math.round(hx),Math.round(hy));
  if(w==='gun'){g.rotate(a-Math.PI/2);g.drawImage(W,-(W.width-4),-(W.height-2))}
  else{const off=atk==null?CARRY.sword[dir]:lerp(CARRY.sword[dir],0,Math.min(1,atk*4));g.rotate(a+Math.PI+snap(off)*D2R);g.drawImage(W,-Math.floor(W.width/2),-(W.height-3))}
  g.restore();return[hx,hy]}
// 손 위치(무기 끝 방향 계산용)를 돌려준다. g 원점 = 85칸 그림의 왼쪽 위
RIG.render=function(g,ch,dir,walk,t,atk,w){const rig=RIG.R[ch],im=RIG.IMG[ch];if(!rig||!im)return null;w=w||'sword';const P=pose(dir,walk,t,atk,w);
  let H=null;const armUp=atk!=null&&dir==='f';
  if(dir==='b')H=drawWeapon(g,rig,P,dir,atk,w);
  for(const k of ORDER[dir]){if(armUp&&k===P.w)continue;drawPart(g,rig,im,k,P[k]);if(dir==='f'&&!armUp&&k==='f_head')H=drawWeapon(g,rig,P,dir,atk,w)}
  if(armUp){drawPart(g,rig,im,P.w,P[P.w]);H=drawWeapon(g,rig,P,dir,atk,w)}
  if(dir==='s')H=drawWeapon(g,rig,P,dir,atk,w);return H};
RIG.load=async function(base,chars){for(const c of chars){RIG.IMG[c]=await load(base+'test/rig_'+c+'.png');RIG.IMG['sheet_'+c]=await load(base+'test/'+c+'.png');RIG.R[c]=await fetch(base+'test/rig_'+c+'.json').then(r=>r.json())}
  RIG.IMG.w_sword=await load(base+'test/w_sword.png');RIG.IMG.w_gun=await load(base+'test/w_gun.png')};
// 방향·좌우뒤집기 포함해서 NW×NH 캔버스에 그리기. 발밑 = (NW/2, 82+10)
const WSEQ=[1,0,1,2],CARRYA={sword:{f:210,s:240,b:150},gun:{f:-90,s:-90,b:-90}};
const ATKA={sword:{f:[0,180],s:[30,-110],b:[0,180]},gun:{f:[-90,-90],s:[-60,0],b:[-90,-90]}};
function sheetFrame(g,ch,dir,walk,t,w,atk){const rig=RIG.R[ch],im=RIG.IMG['sheet_'+ch];if(!rig||!im)return null;
  const col=atk!=null?1:walk?WSEQ[Math.floor(t/RIG.STEP)%4]:1,row='fsb'.indexOf(dir),[dx,dy]=rig.shift[dir][col],h=rig.hands[dir][col];
  const lunge=atk!=null&&atk>=(w==='gun'?.25:.45)?1:0;const L=dir==='s'?[-2*lunge,0]:dir==='f'?[0,lunge]:[0,-lunge];
  const draww=()=>{if(!h)return;const W=RIG.IMG['w_'+w];if(!W)return;g.save();g.translate(Math.round(h[0]+dx+L[0]),Math.round(h[1]+dy+L[1]));
    g.rotate((atk!=null?ATKA[w][dir][lunge]:CARRYA[w][dir])*D2R);if(w==='gun')g.drawImage(W,-(W.width-4),-(W.height-2));else g.drawImage(W,-Math.floor(W.width/2),-(W.height-3));g.restore()};
  if(dir==='b')draww();g.drawImage(im,col*85,row*85,85,85,dx+L[0],dy+L[1],85,85);if(dir!=='b')draww();return h}
RIG.STEP=.14;
RIG.draw=function(g,ch,dir,flip,walk,t,atk,w){g.clearRect(0,0,RIG.NW,RIG.NH);g.save();g.imageSmoothingEnabled=false;
  if(flip){g.translate(RIG.NW,0);g.scale(-1,1)}const R=RIG.R[ch];g.translate(RIG.PX+12,RIG.PY+10+(R?82-R[dir+'_foot']:0));
  const H=RIG.IMG['sheet_'+ch]?sheetFrame(g,ch,dir,walk,t,w||'sword',atk):RIG.render(g,ch,dir,false,0,atk,w);g.restore();return H};
})();
