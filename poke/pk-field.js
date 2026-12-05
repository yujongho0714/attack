// ===== 필드 1단계 (12/5): 보이는 야생 포켓몬 =====
// 풀숲에서 갑자기 만나는 대신, 길 · 풀숲에 야생 포켓몬이 돌아다녀요 (이름 · 레벨이 보여요 · 쓰러뜨리면 잠시 뒤 다시 나타나요)
// 가까이 오면 그 포켓몬과 전투 · 가까이 가면 다가와요 · 자동일 때도 알아서 싸워요
// 빨간 체력이 되면 몬스터볼 자동 던지기: 설정 → 「자동 볼 던지기」에서 몇 등급부터 잡을지 골라요 (끄기 가능)
// 모드: 턴제 · 어드벤처 · 오픈월드 (메뉴 → 설정 · 기본 탭 맨 위 「모드 고르기」) · 오픈월드에서만 보이는 야생 포켓몬
(function(){try{
const ON=()=>!!(G&&G.mode==='open');   // 오픈월드 모드일 때만
const RO={};let pick=null;window.__fieldRO=RO;
// --- 풀숲 갑자기 만남 끄기 (필드 켜면) ---
{const _a=afterStep;afterStep=function(){window.__fStep=1;try{return _a.apply(this,arguments)}finally{window.__fStep=0}}}
{const _w=wild;wild=async function(A,kind){if(ON()&&window.__fStep&&!pick&&kind==='g')return;return _w.apply(this,arguments)}}
{const _p=wpick;wpick=function(T){if(pick&&T&&T.some(e=>e.n===pick.n))return pick.n;return _p.apply(this,arguments)}}
{const _m=mkMon;mkMon=function(n,lv){if(pick&&n===pick.n&&!pick.used){pick.used=1;return _m.call(this,n,pick.lv)}return _m.apply(this,arguments)}}
// --- 돌아다니는 포켓몬 ---
function area(){const A=curA();if(!A||A.town||!A.enc||!A.enc.g||!A.enc.g.length)return null;return A}
function cells(A){if(A._fc)return A._fc;const g=[],w=[];for(let y=1;y<A.H-1;y++)for(let x=1;x<A.W-1;x++){const t=A.M[y][x];if(t===T_.TG)g.push([x,y]);else if(t===T_.G)w.push([x,y])}A._fc={g,w};return A._fc}
function want(A){const c=cells(A);return Math.max(10,Math.min(30,Math.round(c.g.length/9+c.w.length/60)))}
function free(A,x,y){if(!canGo(A,x,y,'walk'))return false;if(x===P.x&&y===P.y)return false;const L=RO[A.a];return !(L&&L.L.some(r=>r.x===x&&r.y===y))}
function spawn(A,far){const c=cells(A);for(let k=0;k<30;k++){const L=(c.g.length&&(Math.random()<.8||!c.w.length))?c.g:c.w;if(!L.length)return null;const [x,y]=L[Math.random()*L.length|0];
    if(!free(A,x,y))continue;if(far&&Math.abs(x-P.x)+Math.abs(y-P.y)<7)continue;
    let n;try{n=wpick(A.enc.g);if(typeof rarCapOk==='function'&&!rarCapOk(n)){const L2=A.enc.g.filter(e=>rarCapOk(e.n));if(L2.length)n=wpick(L2)}}catch(e){n=A.enc.g[0].n}
    const [lo,hi]=areaLv(A.a);const r={n,lv:ri(lo,hi),x,y,hx:x,hy:y,x0:x,y0:y,mt:1,dir:0,t:Math.random()*2,S:null,id:Math.random()};getSpr(n).then(S=>r.S=S).catch(()=>{});return r}return null}
function list(A){let L=RO[A.a];if(!L){L=RO[A.a]={L:[],next:0};const n=want(A);for(let i=0;i<n;i++){const r=spawn(A,true);if(r)L.L.push(r)}}return L}
const rar=n=>{try{return rarOf(n)}catch(e){return 0}};
// 움직이기
function tick(dt){if(!G||!ON()||SCENE!=='over')return;const A=area();if(!A)return;if((P.grace|0)<50)P.grace=99;   // 풀숲 갑자기 만남 주사위를 안 굴려요(눌러서 이동이 끊기지 않게)
  const L=list(A);const want0=want(A);
  if(L.L.length<want0){L.next-=dt;if(L.next<=0){const r=spawn(A,true);if(r)L.L.push(r);L.next=3}}
  for(const r of L.L){r.t-=dt;if(r.mt<1){r.mt=Math.min(1,r.mt+dt/.38);continue}
    if(r.t>0)continue;const d=Math.abs(r.x-P.x)+Math.abs(r.y-P.y);let dir=-1;
    if(d<=4&&!P.busy){const dx=Math.sign(P.x-r.x),dy=Math.sign(P.y-r.y);dir=Math.abs(P.x-r.x)>Math.abs(P.y-r.y)?(dx>0?2:1):(dy>0?0:3);r.t=.32}   // 가까이 오면 다가와요
    else{r.t=1+Math.random()*2.2;if(Math.random()<.35)continue;dir=Math.random()*4|0}
    const X=r.x+[0,-1,1,0][dir],Y=r.y+[1,0,0,-1][dir];r.dir=dir;
    if(d>4&&(Math.abs(X-r.hx)>5||Math.abs(Y-r.hy)>5))continue;
    if(free(A,X,Y)&&A.M[Y][X]!==T_.DOOR){r.x0=r.x;r.y0=r.y;r.x=X;r.y=Y;r.mt=0}}
  // 닿으면 전투
  if(P.busy||P.mv||DLG.on||(typeof PANEL!=='undefined'&&PANEL)||EVB.n||document.getElementById('trScene')||BS.on)return;
  const hit=L.L.find(r=>r.mt>=1&&Math.abs(r.x-P.x)+Math.abs(r.y-P.y)<=1);if(hit)fight(A,L,hit)}
async function fight(A,L,r){if(pick)return;L.L=L.L.filter(x=>x!==r);P.queue=null;P.dir=r.x<P.x?1:r.x>P.x?2:r.y<P.y?3:0;try{sfx('enc')}catch(e){}
  pick={n:r.n,lv:r.lv};const ga=G.a;try{await wild(A,'g')}catch(e){console.warn('필드 전투',e)}finally{pick=null}
  if(G.a===ga){const L2=RO[ga];if(L2)L2.next=Math.max(L2.next,4)}}
// 그리기 (사람 · 건물과 같이 앞뒤 순서대로)
{const _s=stopEnts;stopEnts=function(ents,A,s,camX,camY){try{_s.apply(this,arguments)}catch(e){}try{if(!ON()||A.town||!RO[A.a])return;
  for(const r of RO[A.a].L){const u=r.mt,fx=r.x0+(r.x-r.x0)*u,fy=r.y0+(r.y-r.y0)*u;const X=fx*s-camX+s/2,Y=fy*s-camY;if(X<-s*2||Y<-s*2||X>cv.width+s*2||Y>cv.height+s*2)continue;
    ents.push({y:fy-.02,f:()=>{const S=r.S;if(S){(window.drawPm)(cx,S,u<1?'walk':'idle',ROWOF[r.dir],NOW+r.id*9,X,Y+s*.45,s/17*pmScale(S))}else{cx.fillStyle='#0004';cx.beginPath();cx.ellipse(X,Y+s*.8,s*.25,s*.1,0,0,7);cx.fill()}
      const rr=rar(r.n),nm=(META[r.n]&&META[r.n].name)||'',t=nm+' Lv.'+r.lv;cx.save();cx.font='700 '+Math.max(9,s*.26|0)+'px Galmuri11,sans-serif';cx.textAlign='center';cx.textBaseline='middle';
      const w=cx.measureText(t).width+s*.25,y=Y-s*.42;cx.fillStyle=['rgba(20,24,48,.82)','rgba(20,60,130,.88)','rgba(90,30,140,.9)','rgba(150,90,0,.92)','rgba(170,20,60,.92)','rgba(10,120,110,.92)','rgba(170,20,120,.92)'][Math.min(6,rr)];
      cx.fillRect(X-w/2,y-s*.17,w,s*.34);cx.fillStyle='#fff';cx.fillText(t,X,y+1);cx.restore()}})}}catch(e){}}}
// 내 포켓몬(따라오는)도 조금 작게
{const _ld=window.leadDraw;window.leadDraw=function(c,S,st,row,t,x,y,sc,o){return (_ld||drawPm).call(this,c,S,st,row,t,x,y,ON()?sc*.82:sc,o)}}
let last=performance.now();(function lp(){const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;try{tick(dt)}catch(e){console.warn('필드',e)}requestAnimationFrame(lp)})();
// 지역을 떠나면 그 지역 포켓몬은 다시 만들어요
{const _pl=place;place=function(a){const r=_pl.apply(this,arguments);try{for(const k in RO)if(+k!==a)delete RO[k]}catch(e){}return r}}
// --- 자동 볼: 몇 등급부터 ---
window.fieldBallOk=function(f){try{const m=G.opt&&G.opt.ballMin;if(m==null||m<0)return false;return rarM(f)>=m}catch(e){return false}};
{const _wc=wantCatch;wantCatch=function(f){if(window.fieldBallOk(f))return true;return _wc.apply(this,arguments)}}
// --- 설정 칸 ---
{const _mo=menuOpen;menuOpen=function(tab){const r=_mo.apply(this,arguments);setTimeout(()=>{try{const pn=[...document.querySelectorAll('.panel')].pop();if(!pn||pn.querySelector('#oFld'))return;const h=[...pn.querySelectorAll('h4')].find(x=>x.textContent.trim()==='설정');if(!h)return;
    const bm=G.opt.ballMin==null?-1:G.opt.ballMin;const RN=['일반','희귀','영웅','전설','신화','환상','유일'];
    h.insertAdjacentHTML('afterend',`<div class="row"><span>자동 볼 던지기</span><select id="oBmin"><option value="-1" ${bm<0?'selected':''}>끄기</option>${RN.map((x,i)=>`<option value="${i}" ${bm===i?'selected':''}>${x} 이상</option>`).join('')}</select></div><small style="display:block;margin:-2px 0 6px">빨간 체력이 되면 이 등급 이상은 직접 싸울 때도 몬스터볼을 알아서 던져요</small><span id="oFld"></span>`);
    pn.querySelector('#oBmin').onchange=e=>{G.opt.ballMin=+e.target.value;save()}}catch(e){console.warn('필드 설정',e)}},30);return r}}

// ===== 모드 고르기: 턴제 · 어드벤처 · 오픈월드 =====
const MODES=[['turn','턴제','차례대로 기술을 골라 싸워요 · 천천히 생각하는 전투','#4a7bd0'],['adv','어드벤처','전투 화면에서 직접 움직이며 실시간으로 싸워요','#d0602a'],['open','오픈월드','야생 포켓몬이 맵에 돌아다니고 다가와요 · 풀숲에 안 들어가도 돼요 · 전투는 실시간','#2a9d5a']];
window.modeSelect=function(){if(!G)return;const cur=G.mode||'adv';openPanel('모드 고르기',`<div class="mdg">${MODES.map(([k,n,d,c])=>`<button type="button" class="mdc ${k===cur?'on':''}" data-md="${k}" style="--c:${c}"><b>${n}</b><span>${d}</span>${k===cur?'<i>지금 모드</i>':''}</button>`).join('')}</div><p class="wbpd">언제든 다시 바꿀 수 있어요 · 저장된 포켓몬 · 아이템은 그대로예요</p>`,null,p=>{
  p.querySelectorAll('[data-md]').forEach(b=>b.onclick=()=>{const k=b.dataset.md;G.mode=k;try{localStorage.setItem('pka-mode',k)}catch(e){}save();try{sfx('badge')}catch(e){}closePanel(1);toast(MODES.find(x=>x[0]===k)[1]+' 모드로 바꿨어요');try{hud()}catch(e){}})})};
modeToggle=function(){window.modeSelect()};
{const _mo2=menuOpen;menuOpen=function(){const r=_mo2.apply(this,arguments);setTimeout(()=>{try{const b=document.querySelector('#oMode');if(b){const m=MODES.find(x=>x[0]===(G.mode||'adv'))||MODES[1];b.textContent='모드: '+m[1]+' · 눌러서 바꾸기 (턴제 · 어드벤처 · 오픈월드)';b.onclick=()=>{closePanel(1);window.modeSelect()}}}catch(e){}},20);return r}}
{const st=document.createElement('style');st.textContent=`.mdg{display:grid;gap:8px}.mdc{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;padding:10px 12px;border:3px solid #1c2550;border-left:12px solid var(--c);border-radius:10px;background:#fff8e6;color:#1c2550;cursor:pointer;position:relative}
.mdc b{font-size:17px}.mdc span{font-size:12px;opacity:.85}.mdg .mdc{border-left:12px solid var(--c)!important}.mdg .mdc.on{background:#ffe88a!important;box-shadow:0 0 0 3px #e0a800!important}.mdc i{position:absolute;right:10px;top:10px;font-style:normal;font-size:11px;font-weight:900;background:var(--c);color:#fff;padding:2px 8px;border-radius:999px}`;document.head.appendChild(st)}

// ===== 포켓몬 3마리 데리고 다니기 (12/5) — 대표 포켓몬 뒤로 파티 2마리가 줄줄이 따라와요 (걸을 때)
const FT=[];const FS={};
function fspr(m){const k=sprKey(m);if(FS[k]===undefined){FS[k]=null;getSpr(k).then(S=>FS[k]=S).catch(()=>{})}return FS[k]}
{const _ts=tryStep;tryStep=function(d){const x0=P.x,y0=P.y,dir0=P.dir;const r=_ts.apply(this,arguments);try{if(r&&(P.x!==x0||P.y!==y0)){FT.unshift([x0,y0,dir0]);FT.length=Math.min(FT.length,6)}}catch(e){}return r}}
{const _pl2=place;place=function(){FT.length=0;return _pl2.apply(this,arguments)}}
{const _s2=stopEnts;stopEnts=function(ents,A,s,camX,camY){try{_s2.apply(this,arguments)}catch(e){}try{if(!G||P.mode!=='walk'||(G.opt&&G.opt.follow3===false))return;
  const L=folMon()||G.party[0];const ms=G.party.filter(m=>m!==L&&m.hp>0).slice(0,2);const u=P.mv?Math.min(1,P.mv.t/P.mv.d):1;
  ms.forEach((m,i)=>{const k=i+1;const a=FT[k],b=FT[k+1]||a;if(!a)return;const fx=P.mv?b[0]+(a[0]-b[0])*u:a[0],fy=P.mv?b[1]+(a[1]-b[1])*u:a[1];const S=fspr(m);if(!S)return;
    ents.push({y:fy-.01,f:()=>drawPm(cx,S,P.mv?'walk':'idle',ROWOF[(FT[k-1]||a)[2]],NOW+k*.37,fx*s-camX+s/2,fy*s-camY+s*.45,s/15*pmScale(S)*(G.mode==='open'?.82:1))})})}catch(e){}}}
}catch(e){console.warn('필드 1단계',e)}})();
