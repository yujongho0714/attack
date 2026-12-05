// ===== 턱(뛰어내리는 언덕) (12/5) =====
// 지도에 그려진 턱(가로로 난 낮은 언덕)은 원작처럼 「아래로만」 뛰어내려요 · 위나 옆에서는 못 지나가요
// 어느 칸이 턱인지는 maps/ledges.json (지도 id → 칸 번호). 입구 · 출구 · 건물끼리 오갈 수 없게 되는 턱은 미리 빼 뒀어요
(function(){try{
let BK={};fetch('maps/blocks.json').then(r=>r.ok?r.json():null).then(j=>{BK=j||{};for(const k in AREAS){const A=AREAS[k];if(A&&A.res)delete A._bk}}).catch(()=>{});
let LG=null;fetch('maps/ledges.json').then(r=>r.ok?r.json():null).then(j=>{LG=j||{};for(const k in AREAS){const A=AREAS[k];if(A&&A.res)delete A._lg}}).catch(()=>{LG={}});
function lset(A){if(!A||!A.res||!LG)return null;if(A._lg!==undefined)return A._lg;let s=null;try{const j=RESD[A.a];const L=j&&LG[String(j.id)];if(L&&L.length)s=new Set(L)}catch(e){}A._lg=s;return s}
function bset(A){if(!A||!A.res)return null;if(A._bk!==undefined)return A._bk;let s=null;try{const j=RESD[A.a];const L=j&&BK[String(j.id)];if(L&&L.length)s=new Set(L)}catch(e){}A._bk=s;return s}
const isB=(A,x,y)=>{const s=bset(A);return !!(s&&s.has(y*A.W+x))};   // 그림은 울타리 · 바위인데 길로 잘못 옮겨진 칸
const isL=(A,x,y)=>{const s=lset(A);return !!(s&&x>=0&&y>=0&&x<A.W&&y<A.H&&s.has(y*A.W+x))};
window.isLedge=isL;
// 걸을 수 있는 칸: 턱 위는 못 서요 (날 때는 상관없어요)
{const _c=canGo;canGo=function(A,x,y,mode){if(mode!=='fly'&&(isL(A,x,y)||isB(A,x,y)))return false;return _c.apply(this,arguments)}}
// 한 칸 움직이기: 아래로 턱을 만나면 뛰어내려서 턱 너머에 내려요
{const _t=tryStep;tryStep=function(d){try{if(!P.mv&&!P.busy&&P.mode==='walk'){const A=curA(),dx=[0,-1,1,0][d],dy=[1,0,0,-1][d],X=P.x+dx,Y=P.y+dy;
    if(isL(A,X,Y)){P.dir=d;if(d===0&&canGo(A,X,Y+1,'walk')){P.trail.unshift([P.x,P.y,P.dir]);P.trail.length=Math.min(P.trail.length,3);P.mv={x0:P.x,y0:P.y,t:0,d:.34,hop:1};P.x=X;P.y=Y+1;
        if(P.queue&&P.queue.length>1){const q=P.queue[1];if(q&&q[0]===X&&q[1]===Y+1)P.queue.splice(1,1)}try{sfx('tap')}catch(e){}return true}
      return false}}}catch(e){}return _t.apply(this,arguments)}}
// 뛰어내릴 때 살짝 떠올라요
{const _l=lerpPos;lerpPos=function(){const r=_l.apply(this,arguments);try{if(P.mv&&P.mv.hop){const u=Math.min(1,P.mv.t/P.mv.d);return[r[0],r[1]-Math.sin(u*Math.PI)*.55]}}catch(e){}return r}}
// 길찾기(자동 · 눌러서 이동): 턱은 아래로 뛰어내리는 길로 써요
bfs0=function(A,sx,sy,goal,mode,noDoor){const W=A.W,H=A.H,prev=new Int32Array(W*H).fill(-1),Q=[sy*W+sx];prev[sy*W+sx]=sy*W+sx;let qi=0;
  while(qi<Q.length){const i=Q[qi++],x=i%W,y=(i/W)|0;if(goal(x,y)){if(!(x===sx&&y===sy)||goal.self){const p=[];let j=i;while(j!==sy*W+sx){p.push([j%W,(j/W)|0]);j=prev[j]}return p.reverse()}}
    for(const [dx,dy] of [[0,-1],[1,0],[-1,0],[0,1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const k=Y*W+X;if(prev[k]>=0)continue;
      if(mode!=='fly'&&dy===1&&isL(A,X,Y)){const Y2=Y+1,k2=Y2*W+X;if(Y2<H&&prev[k2]<0&&(canGo(A,X,Y2,mode)||goal(X,Y2))){prev[k]=i;prev[k2]=k;Q.push(k2)}continue}
      if(!canGo(A,X,Y,mode)&&!goal(X,Y))continue;if(A.wAt&&A.wAt[X+','+Y]&&!goal(X,Y))continue;if(noDoor&&A.M[Y][X]===T_.DOOR&&!goal(X,Y))continue;prev[k]=i;Q.push(k)}}return null};
}catch(e){console.warn('턱',e)}})();
