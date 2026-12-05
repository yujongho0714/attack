// ===== 지도 확대 · 눌러서 가기 (12/5) =====
// 왼쪽 위 작은 지도를 누르면 크게 · 큰 지도에서 가고 싶은 곳을 누르면 알아서 걸어가요
// 큰 지도 아래 버튼: 여기서 자동 사냥 · 월드맵(다른 지역 · 포켓몬 찾아 자동 이동) · 닫기
(function(){try{
let TGT=null;
function bar(on){let b=document.getElementById('miniBar');if(!on){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='miniBar';document.body.appendChild(b)}
  const A=curA(),hunt=A&&!A.town&&A.enc&&A.enc.g&&A.enc.g.length;
  b.innerHTML=`<span>가고 싶은 곳을 지도에서 누르세요</span><button type="button" data-mb="hunt" ${hunt?'':'disabled'}>여기서 자동 사냥</button><button type="button" data-mb="world">월드맵</button><button type="button" data-mb="x">닫기</button>`;
  b.querySelectorAll('[data-mb]').forEach(x=>x.onclick=e=>{e.stopPropagation();try{sfx('tap')}catch(er){}const k=x.dataset.mb;MINI.big=false;bar(0);
    if(k==='hunt'){navSet(G.a,null,'auto');toast(areaName(G.a)+'에서 자동으로 사냥해요 · 아무 데나 움직이면 멈춰요')}else if(k==='world'){try{worldOpen(G.a)}catch(er){}}})}
function goTile(tx,ty){const A=curA();if(!A)return;tx=Math.max(0,Math.min(A.W-1,tx));ty=Math.max(0,Math.min(A.H-1,ty));
  const mode=P.mode==='fly'?'fly':P.mode==='surf'?'surf':'walk';let p=null;
  for(let r=0;r<=4&&!p;r++)p=bfs(A,P.x,P.y,(x,y)=>Math.abs(x-tx)+Math.abs(y-ty)<=r&&canGo(A,x,y,mode),mode);
  if(!p||!p.length){toast('거기는 갈 수 없어요');try{sfx('no')}catch(e){}return}
  if(AUTO.on)try{autoStop()}catch(e){}TGT={a:G.a,x:p[p.length-1][0],y:p[p.length-1][1],t:NOW};P.queue=p;toast('그곳으로 걸어가요 ('+p.length+'걸음)');try{sfx('tap')}catch(e){}}
// 작은 지도 누르기: 작으면 크게 · 크면 그 자리로 이동
function hook(){const m=document.getElementById('mini');if(!m||m._nav)return;m._nav=1;
  m.onclick=e=>{if(!MINI.big){MINI.big=true;try{sfx('tap')}catch(er){}bar(1);return}
    const A=curA(),r=m.getBoundingClientRect(),k=r.width/A.W,Hd=r.height;const [,py]=lerpPos();let oy=0;if(A.H*k>Hd)oy=Math.max(0,Math.min(A.H*k-Hd,py*k-Hd/2));
    const x=Math.floor((e.clientX-r.left)/k),y=Math.floor((e.clientY-r.top+oy)/k);goTile(x,y)}}
{const _md=miniDraw;miniDraw=function(){const r=_md.apply(this,arguments);try{hook();const m=document.getElementById('mini');if(m&&!MINI.big&&document.getElementById('miniBar'))bar(0);
    if(m&&MINI.big&&!document.getElementById('miniBar'))bar(1);
    // 오픈월드: 돌아다니는 야생 포켓몬 점 (등급 색)
    if(m&&G.mode==='open'&&window.__fieldRO&&__fieldRO[G.a]){const A=curA(),g=m.getContext('2d'),W=m.width/DPR,Hh=m.height/DPR,k=W/A.W;const [,py]=lerpPos();let oy=0;if(A.H*k>Hh)oy=Math.max(0,Math.min(A.H*k-Hh,py*k-Hh/2));
      const C=['#e0e0e0','#4aa8ff','#c070ff','#ffb020','#ff3b6b','#14c8b8','#ff2aa0'];g.save();g.setTransform(DPR,0,0,DPR,0,0);for(const r of __fieldRO[G.a].L){let q=0;try{q=Math.min(6,rarOf(r.n))}catch(er){}g.fillStyle=C[q];g.strokeStyle='#10162a';g.lineWidth=1;g.beginPath();g.arc((r.x+.5)*k,(r.y+.5)*k-oy,Math.max(1.8,k*.55),0,7);g.fill();g.stroke()}g.restore()}
    // 갈 곳 표시
    if(m&&TGT&&TGT.a===G.a&&P.queue&&P.queue.length){const A=curA(),g=m.getContext('2d'),W=m.width/DPR,Hh=m.height/DPR,k=W/A.W;const [,py]=lerpPos();let oy=0;if(A.H*k>Hh)oy=Math.max(0,Math.min(A.H*k-Hh,py*k-Hh/2));
      const X=(TGT.x+.5)*k,Y=(TGT.y+.5)*k-oy,b=.5+.5*Math.sin(NOW*6);g.save();g.setTransform(DPR,0,0,DPR,0,0);g.strokeStyle='#ffe066';g.lineWidth=2;g.beginPath();g.arc(X,Y,Math.max(5,k*1.4)+b*2,0,7);g.stroke();g.fillStyle='#ffe066';g.beginPath();g.arc(X,Y,Math.max(2,k*.6),0,7);g.fill();g.restore()}
    else if(TGT&&(!P.queue||!P.queue.length))TGT=null}catch(e){}return r}}
{const st=document.createElement('style');st.textContent=`#miniBar{position:fixed;z-index:41;left:50%;transform:translateX(-50%);bottom:calc(8px + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;max-width:94vw;padding:6px 8px;background:#10162ae8;border:3px solid #fffdf0;border-radius:10px;box-shadow:0 0 0 2px #2c3050}
#miniBar span{color:#fff;font:700 12px var(--ff,sans-serif);margin-right:4px}#miniBar button{font:900 13px var(--ff,sans-serif);padding:7px 12px;border:2px solid #1c2550;border-radius:8px;background:#ffd23f;color:#1c2550;box-shadow:0 3px 0 #1c2550;cursor:pointer}
#miniBar button[data-mb="world"]{background:#8fd0ff}#miniBar button[data-mb="x"]{background:#e8e2d0}#miniBar button:disabled{opacity:.45}`;document.head.appendChild(st)}
}catch(e){console.warn('지도 이동',e)}})();
