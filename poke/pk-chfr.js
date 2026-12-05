// ===== 캐릭터 액자 (12/5) =====
// 내 출결 캐릭터를 감싸는 액자 77종 (관장님이 만든 액자 그림) · 「캐릭터 액자 상자」에서 랜덤으로 나와요
// 등급: 일반 · 희귀 · 영웅 · 전설 · 장착하면 내 포켓몬 모두 능력치 + (등급마다) · 같은 액자가 또 나오면 +1 강화(최대 +5)
// 얻는 곳: 액자틀 상자가 나오는 곳 전부(월드보스 주간 순위 · 시즌 명예의 전당 · 변이 던전 · 출시 기념)에서 같은 개수만큼 같이 나와요
//          + 강화 관장 10단계마다 처음 깨면 1개 · 처음 한 번 출시 기념 2개
(function(){try{
const B='ui/gm/';
const GN=['일반','희귀','영웅','전설'],GC=['#c9d3dc','#4aa8ff','#c070ff','#ffb020'],GB=[2,3,5,8],GW=[55,30,12,3];
const CF=[];const add=(dir,pre,list,g,nm)=>list.forEach(n=>{const k=String(n).padStart(2,'0');CF.push({id:pre+k,img:B+dir+'/'+dir+'_'+k+'.webp',g,n:nm+' '+k})});
add('plate_simple','s',[7,8,9,10,11,12,13],0,'기본 액자');
add('plate_elem','e',[11,12,13,14,15,17,18,21,22,23,24,25,26,29,30,32,33],1,'속성 액자');
add('plate_elem2','t',[2,3,4,5,8,10,11,14,15,16,19,21],1,'모험 액자');
add('plate_spring_summer','p',[2,3,4,10,11,12,14,15],2,'봄여름 액자');
add('plate_autumn_winter','w',[2,3,4,5,7,8,9,10,13,14,15,16,18,19,20],2,'가을겨울 액자');
add('frame_elem','x',[1,2,3,4,5,6,7,8,9,10,11,12],3,'원소 액자');
add('plate_royal_a','r',[11,12,15,16,17,18],3,'왕실 액자');
window.CFR=CF;
const byId=id=>CF.find(f=>f.id===id);
const own=()=>(G.cfr=G.cfr||{});
const cnt=()=>Object.keys(own()).filter(k=>own()[k]>0&&byId(k)).length;
const colB=()=>{const c=cnt();return c>=CF.length?5:c>=50?3:c>=30?2:c>=10?1:0};
const eqF=()=>{const f=G&&G.cfEq&&byId(G.cfEq);return f&&own()[f.id]>0?f:null};
const bonus=()=>{if(!G)return 0;const f=eqF();let b=colB();if(f)b+=GB[f.g]*(1+.1*((own()[f.id]|0)-1));return Math.round(b*10)/10};
window.cfBonus=bonus;
// 능력치: 내 포켓몬(편성 · 보관함) 모두
{const _s=stOf;stOf=function(m){const S=_s.apply(this,arguments);try{if(!G||!m||!(G.party.includes(m)||G.box.includes(m)))return S;const b=bonus();if(!b)return S;return S.map(v=>Math.round(v*(1+b/100)))}catch(e){return S}}}
// 아이템
ITEMS.chbox={n:'캐릭터 액자 상자',e:'<img class="ic" src="'+B+'items/it_honor_box2.webp">'};
try{ITD.chbox={s:'캐릭터 액자 '+CF.length+'종 중 하나가 랜덤으로 나와요',use:'메뉴 → 키우기 → 엠블럼 · 액자틀 → 캐릭터 액자 → 상자 열기',good:'전설 액자는 3% · 같은 액자가 또 나오면 +1 강화(최대 +5)',who:'내 캐릭터를 멋지게 꾸미고 싶은 친구',tip:'액자틀 상자를 받는 곳(월드보스 주간 순위 · 명예의 전당 · 변이 던전)에서 같이 받아요 · 강화 관장 10단계마다'}}catch(e){}
// 액자틀 상자가 나오는 곳에서 같은 개수만큼 같이
{const _a=addItem;addItem=function(k,n){const r=_a.apply(this,arguments);try{if(k==='frbox'&&n>0&&G&&!window.__cfNoMirror){_a.call(this,'chbox',n)}}catch(e){}return r}}
// 강화 관장 10단계마다 처음 깨면 1개
setInterval(()=>{try{if(!G)return;const best=Math.max(0,...Object.values(G.rmT||{}).map(v=>v|0));const step=Math.floor(best/10);G.cfRm=G.cfRm|0;if(step>G.cfRm){const n=step-G.cfRm;G.cfRm=step;window.__cfNoMirror=1;addItem('chbox',n);window.__cfNoMirror=0;save();toast('강화 관장 '+(step*10)+'단계 돌파! 캐릭터 액자 상자 '+n+'개')}}catch(e){window.__cfNoMirror=0}},5000);
// 처음 한 번: 출시 기념 2개
setTimeout(function g(){if(!G){setTimeout(g,3000);return}if(!G.cfGift){G.cfGift=1;window.__cfNoMirror=1;addItem('chbox',2);window.__cfNoMirror=0;save();try{toast('새 기능! 캐릭터 액자 상자 2개 선물 · 메뉴 → 키우기 → 엠블럼 · 액자틀 → 캐릭터 액자')}catch(e){}}},5000);
// 상자 열기
function roll(){let u=Math.random()*100,g=0;for(let i=0;i<4;i++){u-=GW[i];if(u<0){g=i;break}}const L=CF.filter(f=>f.g===g);return L[Math.random()*L.length|0]}
function openBox(){if(!G||!(G.bag.chbox>0))return;G.bag.chbox--;const f=roll(),o=own(),lv0=o[f.id]|0;o[f.id]=Math.min(5,lv0+1);if(!G.cfEq)G.cfEq=f.id;save();try{sfx(f.g>=2?'badge':'get')}catch(e){}
  const d=document.createElement('div');d.className='cf-rv';d.innerHTML=`<div class="cf-rvb"><small style="color:${GC[f.g]}">${GN[f.g]}</small><div class="cf-ph big"><img class="cf-fx" src="${f.img}" alt=""><canvas class="cf-me" width="120" height="120"></canvas></div><b>${f.n}${lv0?' · +'+(o[f.id]-1)+(lv0>=5?' (최대)':''):' · 새 액자!'}</b><span>장착하면 내 포켓몬 모두 +${GB[f.g]}%</span><button type="button" class="emb-b">확인</button></div>`;
  d.querySelector('button').onclick=()=>{d.remove();cfOpen()};document.body.appendChild(d);drawMe(d.querySelector('canvas'))}
// 내 캐릭터 그리기 (출결 캐릭터가 없으면 대표 포켓몬 얼굴)
async function drawMe(cv){if(!cv)return;const g=cv.getContext('2d');g.imageSmoothingEnabled=false;
  try{if(G.me){await meBuild();if(MEF&&MEF.walk_f){const c=MEF.walk_f[0],k=Math.min(cv.width*.9/DRS.W,cv.height*.9/DRS.H)*1.6;g.save();g.translate(cv.width/2,cv.height*.92);g.drawImage(c,-DRS.foot[0]*k,-DRS.foot[1]*k,DRS.W*k,DRS.H*k);g.restore();return}}}catch(e){}
  try{const m=G.party[0];if(!m)return;const im=new Image();im.onload=()=>{g.drawImage(im,cv.width*.1,cv.height*.1,cv.width*.8,cv.height*.8)};im.src=faceUrl(lkOf(m),'Normal')}catch(e){}}
function html(){const f=eqF(),o=own(),c=cnt();const nx=c<10?10:c<30?30:c<50?50:CF.length;
  return `<div class="cf-top"><div class="cf-ph big">${f?`<img class="cf-fx" src="${f.img}" alt="">`:''}<canvas class="cf-me" width="120" height="120"></canvas></div>
   <div class="fr-side"><div class="fr-box"><img src="${B}items/it_honor_box2.webp" alt=""><span>캐릭터 액자 상자 <b>${G.bag.chbox|0}</b>개</span><button type="button" class="emb-b" data-cfo="1" ${(G.bag.chbox|0)?'':'disabled'}>열기</button></div>
   <div class="fr-col">${f?`<b style="color:${GC[f.g]}">${f.n}</b> 장착 중 · `:''}내 포켓몬 모두 <b>+${bonus()}%</b></div>
   <div class="fr-col">모은 액자 <b>${c} / ${CF.length}</b>${c<CF.length?` · ${nx}종이면 모으기 보너스 +${nx>=CF.length?5:nx>=50?3:nx>=30?2:1}%`:''}</div>
   <div class="fr-hint">${G.me?'':'출석 앱에서 내 캐릭터를 보내면 액자 안에 내 캐릭터가 나와요 · '}얻는 곳: 월드보스 주간 순위 · 명예의 전당 · 변이 던전 · 강화 관장 10단계마다</div></div></div>
   ${[3,2,1,0].map(g=>`<h4 class="cf-h" style="color:${GC[g]}">${GN[g]} · 장착 +${GB[g]}%</h4><div class="fr-g">${CF.filter(x=>x.g===g).map(x=>{const lv=o[x.id]|0,on=G.cfEq===x.id;return `<button type="button" class="fr-c ${lv?'':'lk'} ${on?'on':''}" data-cf="${x.id}" ${lv?'':'disabled'}><img src="${x.img}" alt="" loading="lazy"><small>${lv?x.n+(lv>1?' +'+(lv-1):''):'???'}</small>${on?'<i style="background:#c08a10">장착</i>':''}</button>`}).join('')}</div>`).join('')}`}
function tabs(t){return `<div class="emb-tabs"><button type="button" data-tab="emb" class="${t==='emb'?'on':''}">엠블럼</button><button type="button" data-tab="fr" class="${t==='fr'?'on':''}">액자틀</button><button type="button" data-tab="cf" class="${t==='cf'?'on':''}">캐릭터 액자</button></div>`}
window.cfOpen=function(){if(!G)return;openPanel('엠블럼 · 액자틀',`<div class="emb">${tabs('cf')}${html()}</div>`,null,p=>{
  p.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{try{sfx('tap')}catch(e){}if(b.dataset.tab==='cf')cfOpen();else embOpen(b.dataset.tab)});
  p.querySelectorAll('[data-cf]').forEach(b=>b.onclick=()=>{G.cfEq=G.cfEq===b.dataset.cf?null:b.dataset.cf;save();try{sfx('tap');hud()}catch(e){}cfOpen()});
  const o=p.querySelector('[data-cfo]');if(o)o.onclick=openBox;drawMe(p.querySelector('.cf-me'))})};
// 원래 엠블럼 창에 「캐릭터 액자」 탭 붙이기
{const _o=window.embOpen;window.embOpen=function(t){if(t==='cf')return cfOpen();const r=_o.apply(this,arguments);try{const p=document.querySelector('.panel .emb-tabs');if(p&&!p.querySelector('[data-tab="cf"]')){p.insertAdjacentHTML('beforeend','<button type="button" data-tab="cf">캐릭터 액자</button>');p.querySelector('[data-tab="cf"]').onclick=()=>{try{sfx('tap')}catch(e){}cfOpen()}}}catch(e){}return r}}
const css=document.createElement('style');css.textContent=`
.cf-top{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:8px}
.cf-ph{position:relative;width:120px;height:120px;flex:0 0 auto}.cf-ph.big{width:132px;height:132px}
.cf-fx{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;image-rendering:pixelated}
.cf-me{position:absolute;left:16%;top:14%;width:68%;height:68%;image-rendering:pixelated}
.cf-h{margin:10px 0 4px;font:700 14px 'Galmuri11',monospace;text-shadow:2px 2px 0 #1a0e06}
.cf-rv{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.72)}
.cf-rvb{display:flex;flex-direction:column;align-items:center;gap:6px;font-family:'Galmuri11',monospace;color:#f6e7c4;text-align:center;border-style:solid;border-width:26px;border-image:url(${B}ui/ui_panel_main.webp) 110 fill stretch;image-rendering:pixelated;padding:4px 18px;animation:cfIn .35s ease-out}
.cf-rvb .cf-ph.big{width:200px;height:200px}.cf-rvb b{font-size:16px;color:#fff;text-shadow:2px 2px 0 #1a0e06}.cf-rvb span{font-size:12px;color:#e9d3a8}
@keyframes cfIn{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}`;document.head.appendChild(css);
// 메뉴 허브 설명에 한 줄
try{const h=HUB.find(x=>x.k==='emb'||/엠블럼/.test(x.n||''));if(h){const st=h.st;h.st=()=>{let a='';try{a=st()}catch(e){}return a+(G?' · 캐릭터 액자 '+cnt()+'/'+CF.length+' · 상자 '+(G.bag.chbox|0):'')}}}catch(e){}

// ===== 가방에서도 장착 (12/5) — 가방 맨 위에 「장착 중」 줄 · 엠블럼 · 캐릭터 액자를 눌러서 바로 바꾸기 · 상자 누르면 열기 화면
function eqStrip(){const own2=G.emb||{},E=(window.EMB||[]).filter(e=>own2[e.id]),C=CF.filter(f=>own()[f.id]>0);
  const ic=(on,img,attr,t)=>`<button type="button" class="cfq ${on?'on':''}" ${attr} title="${t}"><img src="${img}" alt=""></button>`;
  return `<div class="cfbag"><div class="cfbh"><b>장착</b><small>눌러서 바로 바꿔요</small></div>
   <div class="cfr"><span>엠블럼</span><div class="cfl">${E.length?E.map(e=>ic(G.embEq===e.id,e.img,`data-qe="${e.id}"`,e.n)).join(''):'<small>아직 없어요 · 월드보스 순위 · 업적</small>'}</div><button type="button" class="emb-b" data-qo="emb">자세히</button></div>
   <div class="cfr"><span>캐릭터 액자</span><div class="cfl">${C.length?C.map(f=>ic(G.cfEq===f.id,f.img,`data-qc="${f.id}"`,f.n)).join(''):'<small>상자를 열면 생겨요</small>'}</div><button type="button" class="emb-b" data-qo="cf">${(G.bag.chbox|0)?'상자 '+G.bag.chbox+'개 열기':'자세히'}</button></div>
   <div class="cfr"><span>포켓몬 액자틀</span><div class="cfl"><small>포켓몬마다 따로 끼워요${(G.bag.frbox|0)?' · 상자 '+G.bag.frbox+'개':''}</small></div><button type="button" class="emb-b" data-qo="fr">끼우러 가기</button></div></div>`}
function bindStrip(p,re){p.querySelectorAll('[data-qe]').forEach(b=>b.onclick=()=>{G.embEq=b.dataset.qe;save();try{sfx('tap');hud()}catch(e){}const e=(window.EMB||[]).find(x=>x.id===G.embEq);toast((e?e.n:'엠블럼')+' 장착!');re()});
  p.querySelectorAll('[data-qc]').forEach(b=>b.onclick=()=>{G.cfEq=G.cfEq===b.dataset.qc?null:b.dataset.qc;save();try{sfx('tap');hud()}catch(e){}const f=byId(G.cfEq);toast(f?f.n+' 장착! 내 포켓몬 모두 +'+bonus()+'%':'캐릭터 액자를 뺐어요');re()});
  p.querySelectorAll('[data-qo]').forEach(b=>b.onclick=()=>{try{sfx('tap')}catch(e){}closePanel(1);const k=b.dataset.qo;if(k==='cf')cfOpen();else embOpen(k)})}
{const _bo=bagOpen;bagOpen=function(){const r=_bo.apply(this,arguments);try{const pn=[...document.querySelectorAll('.panel')].pop();if(pn&&!pn.querySelector('.cfbag')){const t=pn.querySelector('.tabs');if(t){t.insertAdjacentHTML('beforebegin',eqStrip());bindStrip(pn,()=>bagOpen())}}}catch(e){console.warn('가방 장착',e)}return r}}
{const _bb=bagItBind;bagItBind=function(p){_bb.apply(this,arguments);try{p.querySelectorAll('[data-it="chbox"],[data-it="frbox"]').forEach(x=>x.onclick=()=>{try{sfx('tap')}catch(e){}closePanel(1);if(x.dataset.it==='chbox')cfOpen();else embOpen('fr')})}catch(e){}}}
{const st=document.createElement('style');st.textContent=`
.cfbag{border:3px solid #1c2550;border-radius:10px;background:#fff8e6;padding:6px 8px;margin:6px 0 8px;color:#1c2550}
.cfbh{display:flex;align-items:baseline;gap:8px;margin-bottom:4px}.cfbh b{font-size:15px}.cfbh small{font-size:11px;opacity:.7}
.cfr{display:flex;align-items:center;gap:6px;padding:4px 0;border-top:1px dashed #c9b48a}.cfr>span{flex:0 0 88px;font-weight:900;font-size:12px}
.cfl{flex:1;display:flex;gap:4px;overflow-x:auto;min-height:44px;align-items:center}.cfl small{font-size:11px;opacity:.75}
.cfq{flex:0 0 auto;width:44px;height:44px;padding:2px;border:2px solid #c9b48a;border-radius:8px;background:#fff;cursor:pointer}.cfq img{width:100%;height:100%;object-fit:contain;image-rendering:pixelated}
.cfbag .cfq.on{border-color:#e0a800!important;background:#ffe88a!important;box-shadow:0 0 0 3px #e0a800!important;transform:translateY(-1px)}
.cfr .emb-b{flex:0 0 auto;font-size:11px}`;document.head.appendChild(st)}

// ===== 장비 창에도 「엠블럼 · 액자」 (12/5) — 장비 탭 줄에 새 탭 · 장비창 탭 맨 아래에도 장착 줄
const GTABS=[['eq','장비창'],['bag','아이템'],['sf','강화'],['cube','큐브'],['art','아티팩트'],['emb','엠블럼 · 액자']];
function gearEmb(){openPanel('장비',`<div class="tabs">${GTABS.map(([k,n])=>`<button data-gt2="${k}" class="${k==='emb'?'on':''}">${n}</button>`).join('')}</div>${eqStrip()}
   <p class="wbpd">엠블럼과 캐릭터 액자는 장착하면 <b>내 포켓몬 모두</b> 능력치가 올라요 · 포켓몬 액자틀은 포켓몬마다 따로 끼우고, <b>채팅 초상화</b>에도 보여요</p>`,null,p=>{
  p.querySelectorAll('[data-gt2]').forEach(b=>b.onclick=()=>{try{sfx('tap')}catch(e){}const k=b.dataset.gt2;if(k!=='emb')gearOpen(k)});bindStrip(p,()=>gearEmb())})}
{const _g=gearOpen;gearOpen=async function(tab){if(tab==='emb'&&G&&G.me)return gearEmb();const r=await _g.apply(this,arguments);
  setTimeout(()=>{try{const pn=[...document.querySelectorAll('.panel')].pop();if(!pn)return;const t=pn.querySelector('.tabs [data-gt]')&&pn.querySelector('.tabs [data-gt]').parentElement;
    if(t&&!t.querySelector('[data-gt="emb"]')){t.insertAdjacentHTML('beforeend','<button data-gt="emb">엠블럼 · 액자</button>');t.querySelector('[data-gt="emb"]').onclick=()=>{try{sfx('tap')}catch(e){}gearOpen('emb')}}
    if((tab||'eq')==='eq'&&!pn.querySelector('.cfbag')){const q=pn.querySelector('.geq');if(q){q.insertAdjacentHTML('afterend',eqStrip());bindStrip(pn,()=>gearOpen('eq'))}}}catch(e){console.warn('장비 엠블럼',e)}},30);return r}}

// ===== 채팅 초상화 액자틀 (12/5) — 내 채팅 초상화(대표 포켓몬)에 액자틀 · 다른 친구 화면에도 보여요
// 고르는 곳: 채팅 → 설정 → 「초상화 액자틀」 · 「자동」이면 초상화 포켓몬에 끼운 액자틀
function chFrOf(){try{const c=G.chat||{};if(c.fr==='none')return'';if(c.fr&&c.fr!=='auto'){const ok=c.fr.startsWith('c:')?own()[c.fr.slice(2)]>0:(G.frm||{})[c.fr]>0;if(ok)return c.fr}
  const av=chAva(),m=[...G.party,...G.box].find(x=>x.n===av&&x.frm);return m&&(G.frm||{})[m.frm]>0?m.frm:''}catch(e){return''}}
const frImg=id=>{if(!id)return'';if(id.startsWith('c:')){const f=byId(id.slice(2));return f?f.img:''}const f=(window.FR||[]).find(x=>x.id===id);return f?f.img:''};
{const _a=chAdd;chAdd=function(m){try{if(m&&G&&m.pid===G.pid&&m.fr===undefined&&Date.now()-m.t<10000)m.fr=chFrOf()}catch(e){}return _a.apply(this,arguments)}}
{const _p=pkcParse;pkcParse=function(d){const r=_p.apply(this,arguments);try{r.fr=((d.fields||{}).fr||{}).stringValue||''}catch(e){}return r}}
chPost=async function(m){const b=chBase();if(!b||!navigator.onLine)return false;try{const c=wbCfg();const S=v=>({stringValue:String(v||'')}),I=v=>({integerValue:String(Math.floor(v||0))});
  const r=await fetch(`${b}?key=${c.apiKey}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{pid:S(m.pid),name:S(m.name),ava:S(m.ava),title:S(m.title),cp:I(m.cp),cpl:S(m.cpl),type:S(m.type),text:S(m.text),deck:S(m.deck),dcp:I(m.dcp),t:I(m.t),fr:S(m.fr)}})});return r.ok}catch(e){return false}};
{const _l=chLine;chLine=function(m){let h=_l.apply(this,arguments);try{const fi=frImg(m.fr);if(fi)h=h.replace(/<img class="cha" src="([^"]*)" alt="">/,(x,u)=>`<span class="chaw"><img class="cha" src="${u}" alt=""><img class="chafr" src="${fi}" alt=""></span>`)}catch(e){}return h}}
{const _c=chCfg;chCfg=function(){const r=_c.apply(this,arguments);setTimeout(()=>{try{const pn=[...document.querySelectorAll('.panel')].pop();if(!pn||pn.querySelector('.chfrs'))return;const c=G.chat||{},cur=c.fr||'auto',fo=G.frm||{};
    const L=[['auto','','자동'],['none','','없음'],...(window.FR||[]).filter(f=>fo[f.id]>0).map(f=>[f.id,f.img,f.n]),...CF.filter(f=>own()[f.id]>0).map(f=>['c:'+f.id,f.img,f.n])];
    const av=chAva();const pk=av&&META[av]?faceUrl(av,'Normal'):'';
    const box=document.createElement('div');box.className='chfrs';box.innerHTML=`<h4>초상화 액자틀 <small>채팅에 내 초상화 둘레로 보여요 · 「자동」은 초상화 포켓몬에 끼운 액자틀</small></h4><div class="chfl">${L.map(([id,img,n])=>`<button type="button" data-chf="${id}" class="${id===cur?'on':''}" title="${n}"><span class="chaw big">${pk?`<img class="cha" src="${pk}" alt="">`:''}${img?`<img class="chafr" src="${img}" alt="">`:''}</span><small>${n}</small></button>`).join('')}</div>${L.length<=2?'<small>가진 액자틀이 없어요 · 액자틀 상자를 열어 보세요</small>':''}`;
    (pn.querySelector('.pb')||pn).appendChild(box);box.querySelectorAll('[data-chf]').forEach(b=>b.onclick=()=>{G.chat=G.chat||{};G.chat.fr=b.dataset.chf;save();try{sfx('tap')}catch(e){}box.querySelectorAll('[data-chf]').forEach(x=>x.classList.toggle('on',x===b));try{chRender()}catch(e){}})}catch(e){console.warn('초상화 액자틀',e)}},30);return r}}
{const st=document.createElement('style');st.textContent=`
.chaw{position:relative;display:inline-block;width:30px;height:30px;flex:none}.chaw .cha{position:absolute;left:17%;top:17%;width:66%;height:66%;margin:0;z-index:2}.chaw .chafr{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
#pkChat .chaw{width:22px;height:22px}
.chaw.big{width:56px;height:56px}
.chfrs{margin-top:10px;border-top:2px dashed #c9b48a;padding-top:8px}.chfrs h4{margin:0 0 6px;font-size:14px}.chfrs h4 small{display:block;font-size:11px;font-weight:500;opacity:.75}
.chfl{display:flex;flex-wrap:wrap;gap:6px}.chfl button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px;border:2px solid #c9b48a;border-radius:8px;background:#fff;cursor:pointer;min-width:66px}.chfl button small{font-size:10px;max-width:70px;line-height:1.2}
.chfl button.on{border-color:#e0a800;background:#ffe88a;box-shadow:0 0 0 2px #e0a800}`;document.head.appendChild(st)}

// ===== 타입 엠블럼 18종 (12/5) — 관장님이 그린 타입 엠블럼 · 그 타입 포켓몬을 도감에 많이 잡으면 받아요
// 장착하면 내 포켓몬 모두 +3% · 그 타입 포켓몬은 공격 · 특공 +20% 더 (한 타입 팀에 좋아요)
(function tyEmb(){if(!window.EMB||typeof META==='undefined'||typeof BYDEX==='undefined'){setTimeout(tyEmb,1500);return}
  if(EMB.some(e=>e.id==='t_FIRE'))return;
  const L=[['NORMAL','노말',1],['FIRE','불꽃',2],['WATER','물',3],['GRASS','풀',4],['ELECTRIC','전기',5],['ICE','얼음',6],['FIGHTING','격투',7],['POISON','독',8],['FLYING','비행',9],['PSYCHIC','에스퍼',10],['BUG','벌레',11],['ROCK','바위',12],['GHOST','고스트',13],['GROUND','땅',14],['DRAGON','드래곤',16],['STEEL','강철',17],['FAIRY','페어리',19],['DARK','악',20]];
  const tot={};let need={};
  const cnt=t=>{let n=0;const c=(G&&G.dex&&G.dex.c)||{};for(const d in c){if(!c[d])continue;const k=BYDEX[d],M=k&&META[k];if(M&&M.types&&M.types.includes(t))n++}return n};
  const calc=()=>{if(Object.keys(need).length||Object.keys(BYDEX).length<500)return;for(const d in BYDEX){const n=+d;if(!(n>0&&n<=1025))continue;const M=META[BYDEX[d]];if(M&&M.types)for(const t of M.types)tot[t]=(tot[t]|0)+1}
    for(const [t] of L)need[t]=Math.max(8,Math.min(30,Math.round((tot[t]|0)*.25)))};
  for(const [t,nm,i] of L){const id='t_'+t;EMB.push({id,n:nm+' 타입 엠블럼',img:'ui/gm/emblem_type/emblem_type_'+String(i).padStart(2,'0')+'.webp',src:'',all:3,ty:t,tyb:20,xd:nm+' 타입 공격·특공 +20% 더',
    ach:()=>{calc();return need[t]>0&&cnt(t)>=need[t]},get srcX(){calc();return '업적: '+nm+' 타입 포켓몬 '+(need[t]||'여러')+'종 잡기 (지금 '+(G?cnt(t):0)+'종)'}})}
  // 「얻는 곳」 글자는 그때그때 (지금 몇 종인지)
  for(const e of EMB)if(e.id.startsWith('t_'))Object.defineProperty(e,'src',{get(){return this.srcX},configurable:true});
  setInterval(()=>{try{window.embAch&&embAch()}catch(e){}},20000);setTimeout(()=>{try{window.embAch&&embAch()}catch(e){}},4000)})();
}catch(e){console.warn('캐릭터 액자',e)}})();
