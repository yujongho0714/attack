/* 12/4 신화 기술 (sg_my_*) — 디지털 테이머즈 이펙트 92종 · 위력 185~200
   얻는 곳: 월드보스 주간 보상 1개 · 변이 던전 5층 정복(그 주 처음) 1개 — 카드팩 · 상점에서는 안 나와요
   강화: 「신화 기술 조각」(월드보스 · 변이 던전에서만) · Lv.1~10 · 단계마다 데미지 +10% (Lv.10 = 2배) · Lv.4 2타 · Lv.7 3타 */
(function(){
  const ID=/^sg_my_/, MAXLV=10;
  const COST=[0,3,5,8,12,16,22,30,40,55];   // Lv.n → n+1 에 드는 조각
  const all=()=>(typeof GMOVES!=='undefined'?GMOVES:[]).map((x,i)=>[x[0],x[1],i]).filter(x=>ID.test(x[0]));
  const S=()=>{G.myth=G.myth||{lv:{},wb:{},vd:{}};G.myth.lv=G.myth.lv||{};G.myth.wb=G.myth.wb||{};G.myth.vd=G.myth.vd||{};return G.myth};
  const lvOf=id=>{try{return Math.max(1,Math.min(MAXLV,(S().lv[id]|0)||1))}catch(e){return 1}};
  window.mythLv=lvOf;
  // 가방 아이템: 신화 기술 조각
  try{ITEMS.mythshard={n:'신화 기술 조각',e:'<img class="ic" src="ui/cube2.webp" style="filter:hue-rotate(190deg) saturate(2.4) brightness(1.25)">'}}catch(e){}

  // 타수 · 데미지 (내 포켓몬일 때)
  try{const _h=window.hitTierOf;if(typeof _h==='function'){const nh=function(m,id){if(ID.test(String(id||''))&&m&&typeof isMine==='function'&&isMine(m)){const L=lvOf(String(id));return{n:L>=7?3:L>=4?2:1,aw:Math.max(0,Math.min(6,L-4))}}return _h.apply(this,arguments)};window.hitTierOf=nh;try{hitTierOf=nh}catch(e){}}}catch(e){}
  try{const _d=dmgCalc;dmgCalc=function(a,d,m){const r=_d.apply(this,arguments);try{if(m&&ID.test(String(m.id||''))&&a&&typeof isMine==='function'&&isMine(a)&&r&&r.d)r.d=Math.max(1,Math.floor(r.d*(1+lvOf(m.id)/10)))}catch(e){}return r}}catch(e){}

  // 하나 주기: 아직 없는 신화 기술 중에서 · 다 있으면 조각 10개
  function giveOne(why){const L=all();if(!L.length)return;G.mvown=G.mvown||{};const no=L.filter(x=>!G.mvown[x[2]]&&!(G.gifts||[]).some(g=>g.kind==='M'&&g.id===x[2]));
    if(!no.length){addItem('mythshard',10);save();toast('신화 기술을 다 모았어요! 대신 신화 기술 조각 10개 ('+why+')');return}
    const x=no[Math.random()*no.length|0];const g={kind:'M',id:x[2],rar:4,lv:5,sh:0,serial:0,key:'my'+Date.now().toString(36)};
    try{grant(g,why)}catch(e){G.gifts=G.gifts||[];G.gifts.push(g);G.mvown[x[2]]=1;save()}
    setTimeout(()=>{try{toast('<b style="color:#ff5ad9">신화 기술</b> 「'+x[1]+'」을(를) 얻었어요! 선물 가방에서 포켓몬에게 가르쳐요')}catch(e){}},900)}
  function shards(n,why){if(!(n>0))return;addItem('mythshard',n);save();setTimeout(()=>{try{toast('신화 기술 조각 '+n+'개 ('+why+')')}catch(e){}},1400)}
  window.mythGive=giveOne;window.mythShard=shards;

  // 월드보스: 한 판마다 조각 2개 · 주간 보상 때 신화 기술 1개 + 순위 조각
  try{const _f=wbFight;wbFight=async function(){const w=wbS(),d=dayKey(),t0=(w.tries[d]|0);const r=await _f.apply(this,arguments);try{const w2=wbS();if((w2.tries[d]|0)>t0)shards(2,'월드보스')}catch(e){}return r}}catch(e){}
  try{const _s=wbSweep;wbSweep=async function(){const w=wbS(),d=dayKey(),t0=(w.tries[d]|0);const r=await _s.apply(this,arguments);try{const n=(wbS().tries[d]|0)-t0;if(n>0)shards(2*n,'월드보스 소탕')}catch(e){}return r}}catch(e){}
  try{const _p=wbPayout;wbPayout=async function(){const w=wbS(),o=w.last,was=o&&w.paid[o.wk];let rk=0;const _e=window.embWbReward;window.embWbReward=function(r){rk=r|0;if(_e)return _e.apply(this,arguments)};let r;try{r=await _p.apply(this,arguments)}finally{if(window.embWbReward!==_e)window.embWbReward=_e}
    try{const w2=wbS();if(o&&!was&&w2.paid[o.wk]&&!S().wb[o.wk]){S().wb[o.wk]=1;giveOne('월드보스 주간 보상');
      shards([20,15,12,8,5,3][typeof wbTier==='function'?wbTier(rk):5]||3,'월드보스 주간 순위');save()}}catch(e){}return r}}catch(e){}
  // 변이 던전: 깬 층마다 조각 1개 · 5층 정복하면 조각 5개 더 + 그 주 처음이면 신화 기술 1개
  let VDW=0;
  try{const _vf=vdFight;vdFight=async function(){const r=await _vf.apply(this,arguments);if(r==='win')VDW++;return r}}catch(e){}
  try{const _vr=vdRun;vdRun=async function(){VDW=0;const V=vdS(),c0=V.clr|0,wk=V.wk;const r=await _vr.apply(this,arguments);
    try{const V2=vdS();if(VDW>0)shards(VDW+((V2.clr|0)>c0?5:0),'변이 던전 '+VDW+'층');if((V2.clr|0)>c0&&!S().vd[wk]){S().vd[wk]=1;giveOne('변이 던전 5층 정복')}save()}catch(e){}return r}}catch(e){}

  // 신화 기술 창: 가진 것 · 강화
  function mythOpen(){if(!G)return;const L=all();G.mvown=G.mvown||{};const own=x=>G.mvown[x[2]]||(G.gifts||[]).some(g=>g.kind==='M'&&g.id===x[2]);const n=G.bag.mythshard||0;
    const TN={FIRE:'불꽃',WATER:'물',ELECTRIC:'전기',ICE:'얼음',GRASS:'풀',ROCK:'바위',GROUND:'땅',DARK:'악',GHOST:'고스트',PSYCHIC:'에스퍼',FAIRY:'페어리',FLYING:'비행',NORMAL:'노말',FIGHTING:'격투',DRAGON:'드래곤',POISON:'독',STEEL:'강철',BUG:'벌레'};
    const row=x=>{const id=x[0],o=own(x),L2=lvOf(id),mv=(typeof MOVES!=='undefined'&&MOVES[id])||{},c=COST[L2]||0,key=(window.BEAMFX&&0)||id.replace('sg_my_','my_');
      return `<div class="myr ${o?'':'lk'}"><div class="myi" style="background-image:url(ui/fx2/${key}.webp)"></div><div class="myt"><b>${x[1]}</b><small>${TN[mv.type]||''} · 위력 ${mv.pw||''}${o?' · <em>Lv.'+L2+'</em> · 데미지 ×'+(1+L2/10).toFixed(1)+' · '+(L2>=7?3:L2>=4?2:1)+'타':' · 아직 없음'}</small></div>
        ${o?(L2<MAXLV?`<button data-myup="${id}" ${n>=c?'':'disabled'}>강화<small>조각 ${c}</small></button>`:'<span class="mymx">MAX</span>'):''}</div>`};
    openPanel('신화 기술',`<div class="myw"><p class="myh"><b>신화 기술</b>은 카드팩 · 상점에서 안 나와요. <b>월드보스 주간 보상</b>과 <b>변이 던전 5층 정복</b>(매주 처음)에서 하나씩 얻어요. 얻은 기술은 선물 가방에서 아무 포켓몬에게나 가르칠 수 있어요.<br>강화 재료 <b>신화 기술 조각</b>은 월드보스(한 판 2개 · 주간 순위) · 변이 던전(깬 층마다 1개 · 5층 정복 +5)에서만 나와요. 강화하면 단계마다 데미지 +10%, Lv.4 2타 · Lv.7 3타.</p>
      <div class="mysh">가진 조각 <b>${n}</b>개 · 모은 신화 기술 <b>${L.filter(own).length}</b> / ${L.length}</div><div class="myl">${L.map(row).join('')}</div></div>`,null,p=>{
      p.querySelectorAll('[data-myup]').forEach(b=>b.onclick=()=>{const id=b.dataset.myup,L2=lvOf(id),c=COST[L2];if(L2>=MAXLV)return;if((G.bag.mythshard||0)<c){toast('조각이 부족해요');return}
        G.bag.mythshard-=c;S().lv[id]=L2+1;save();try{sfx('badge')}catch(e){}toast((MOVES[id]?MOVES[id].name:'신화 기술')+' Lv.'+(L2+1)+'!');mythOpen()})})}
  window.mythOpen=mythOpen;
  try{HUB.push({k:'myth',n:'신화 기술',d:'월드보스 · 변이 던전에서만 얻는 위력 185~200 기술 92종. 신화 기술 조각으로 Lv.10까지 강화해요.',st:()=>{try{G.mvown=G.mvown||{};return '모음 '+all().filter(x=>G.mvown[x[2]]).length+'/'+all().length+' · 조각 '+(G.bag.mythshard||0)}catch(e){return ''}},go:[['신화 기술 열기',()=>mythOpen()]]})}catch(e){}
  const css=document.createElement('style');css.textContent=`
.myw .myh{font-size:12.5px;line-height:1.55;margin:0 0 8px;padding:8px 10px;background:#fff5fd;border:3px solid #1c2550;box-shadow:0 3px 0 #0b0f24}
.myw .mysh{font:900 13px 'Galmuri11',monospace;margin:6px 0 8px;color:#1c2550}.myw .mysh b{color:#c0208f}
.myw .myl{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px}
.myw .myr{display:flex;align-items:center;gap:8px;padding:6px;background:#1a1d33;border:3px solid #0b0f24;box-shadow:inset 0 0 0 2px #ff5ad9;color:#fff}
.myw .myr.lk{box-shadow:inset 0 0 0 2px #444a66;opacity:.55}
.myw .myi{width:56px;height:56px;flex:none;background-size:auto 56px;background-position:-${56*6}px 0;background-repeat:no-repeat;image-rendering:pixelated;background-color:#0c0e1c;animation:myA 1.6s steps(12) infinite}
@keyframes myA{from{background-position:0 0}to{background-position:-672px 0}}
.myw .myt{flex:1;min-width:0}.myw .myt b{display:block;font:900 13px 'Galmuri11',monospace;color:#ffd2f4}.myw .myt small{font-size:11px;color:#c8cde8}.myw .myt em{font-style:normal;color:#ffe14a;font-weight:900}
.myw button{flex:none;padding:5px 8px!important;border:3px solid #0b0f24;background:#ffd23f!important;color:#1c2550;font:900 12px 'Galmuri11',monospace;box-shadow:0 3px 0 #0b0f24;border-radius:0!important;line-height:1.2}
.myw button small{display:block;font-size:10px}.myw button:disabled{opacity:.45}.myw .mymx{font:900 13px 'Galmuri11',monospace;color:#ffe14a}`;document.head.appendChild(css);
})();
