/* pk-menu.js — 12/4 오른쪽 메뉴 정리 (시안 A)
 * 예전 #side 단추 31개는 그대로 두고(숨김) 오른쪽엔 분류 단추 6개만 보여요.
 * 분류를 누르면 옆으로 그림 + 설명 카드가 펼쳐지고, 카드를 누르면 원래 단추를 대신 눌러 줘요.
 * 전부 try/catch — 실패하면 예전 메뉴가 그대로 보여요. */
(function(){'use strict';
try{
const $=id=>document.getElementById(id);
const IC='ui/gm/ic/';
// 분류: [키, 아이콘, 이름, 한 줄 설명]
const CATS=[
 ['adv',IC+'ic_cat_collect.webp','모험','돌아다니기 · 사냥 · 이동'],
 ['grow',IC+'ic_cat_grow.webp','키우기','포켓몬을 더 강하게'],
 ['bag',IC+'ic_cat_bag.webp','가방 · 상점','아이템 · 장비 · 카드팩'],
 ['bt',IC+'ic_cat_battle.webp','도전','던전 · 보스 · 대결'],
 ['fr',IC+'ic_cat_friends.webp','친구','순위 · 교환 · 옮기기'],
 ['set',IC+'ic_cat_settings.webp','설정','소리 · 화면 · 저장']];
// 원래 단추 id → [분류, 설명, 바꿀 아이콘(없으면 원래 것)]
const MAP={
 bHunt:['adv','가까운 사냥터에서 레벨 올리기'],
 bWorld:['adv','가 본 마을로 바로 가기'],
 bFly:['adv','하늘을 날아 빨리 다니기'],
 bFast:['adv','걷기 · 배틀을 2배 빠르게'],
 bHeal:['adv','파티 체력을 전부 회복'],
 bTeam:['grow','배틀에 나갈 포켓몬 6마리'],
 bDex:['grow','만난 포켓몬 모아 보기',IC+'ic_dex.webp'],
 bStat:['grow','능력치 올리기',IC+'ic_prefix.webp'],
 bSkill:['grow','기술 배우기 · 바꾸기'],
 bAwake:['grow','별을 올려 더 세게',IC+'ic_awake.webp'],
 bRebirth:['grow','최대 레벨 올리기',IC+'ic_limit.webp'],
 bTr:['grow','코어로 한 단계 위로'],
 bFuse:['grow','같은 포켓몬 합치기'],
 bPower:['grow','내 전체 힘 보기'],
 bBag:['bag','모은 아이템 보기'],
 bGear:['bag','장비 끼우기 · 강화',IC+'ic_gear.webp'],
 bArt:['bag','특별한 장신구',IC+'ic_artifact.webp'],
 bPack:['bag','카드팩 열기',IC+'ic_pack.webp'],
 bNcg:['bag','이번 주 한정 포켓몬'],
 bShop:['bag','볼 · 약 사기'],
 bGiftS:['bag','받을 선물함'],
 bTrash:['bag','필요 없는 것 정리'],
 bDgn:['bt','일일 던전 · 변이 던전'],
 bHub:['bt','탑 · 레이드 · 포탈 모음',IC+'ic_tower.webp'],
 bWB:['bt','모두 함께 큰 보스 때리기',IC+'ic_wb.webp'],
 bPvp:['bt','친구와 대결',IC+'ic_pvp.webp'],
 bBadge:['bt','모은 체육관 배지'],
 bRank:['fr','전국 순위 보기',IC+'ic_rank.webp'],
 bTrd:['fr','친구와 포켓몬 교환',IC+'ic_trade.webp'],
 bQr:['fr','다른 폰으로 옮기기',IC+'ic_portal.webp'],
 bMenu2:['set','소리 · 화면 크기 · 저장 · 새 소식'],
 bOp:['set','운영자 도구']};

const css=document.createElement('style');css.textContent=`
#side{position:fixed!important;left:-9999px!important;right:auto!important;visibility:hidden!important;pointer-events:none!important}
#sideFold{display:none!important}
#pmCat{position:fixed;right:calc(8px + env(safe-area-inset-right));top:calc(80px + env(safe-area-inset-top));z-index:6;display:grid;gap:5px;font-family:'Galmuri11',sans-serif}
body.inb #pmCat,body.inb #pmDr{display:none!important}
#pmCat button{position:relative;width:58px;border:3px solid #1c2550;border-radius:10px;background:linear-gradient(#fffdf0,#efe7cf);box-shadow:0 3px 0 #1c2550;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:2px 0;color:#1c2550;font:900 10.5px 'Galmuri11',sans-serif;line-height:1;white-space:nowrap;transition:transform .12s}
#pmCat button img{width:62%;max-width:30px;aspect-ratio:1;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 2px 0 #0003)}
#pmCat button:active{transform:translateY(2px);box-shadow:0 1px 0 #1c2550}
#pmCat button.sel{background:linear-gradient(#ffe46a,#ffc933);transform:translateX(-4px)}
#pmCat button.act{background:linear-gradient(#b9ffc0,#7dff8a)}
#pmCat button.sel.act{background:linear-gradient(#ffe46a,#ffc933)}
#pmCat .pd,#pmDr .pd{position:absolute;top:-5px;right:-5px;width:13px;height:13px;border-radius:50%;background:#e5482f;border:2px solid #fff;pointer-events:none}
#pmDr{position:fixed;z-index:100;width:min(340px,calc(100vw - 96px));background:#fffbe8;border:3px solid #1c2550;box-shadow:0 4px 0 #0b0f24;font-family:'Galmuri11',sans-serif;color:#1c2550;display:none;flex-direction:column;animation:pmIn .14s ease-out}
#pmDr.on{display:flex}
@keyframes pmIn{from{transform:translateX(16px);opacity:0}to{transform:none;opacity:1}}
#pmDr .ph{display:flex;align-items:center;gap:6px;padding:5px 8px;background:linear-gradient(#2c3a7a,#1c2550);color:#ffd23f;font-size:13px;font-weight:900}
#pmDr .ph img{width:20px;height:20px;image-rendering:pixelated}#pmDr .ph b{flex:1}#pmDr .ph small{color:#c9d0f0;font-size:10px;font-weight:400}
#pmDr .pg{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:5px;padding:6px;overflow-y:auto;-webkit-overflow-scrolling:touch}
#pmDr .pi{position:relative;display:flex;align-items:center;gap:6px;padding:5px;border:2px solid #1c255033;background:#fff;border-radius:8px;text-align:left;color:#1c2550;font-family:inherit;min-height:46px}
#pmDr .pi:active{transform:translateY(1px);background:#fff4c4}
#pmDr .pi.on{background:#d9ffdc;border-color:#3fae5a}
#pmDr .pi.need{border-color:#e5482f;background:#ffe9e4}
#pmDr .pi .pv{width:30px;height:30px;flex:none;display:flex;align-items:center;justify-content:center}
#pmDr .pi .pv>*{width:30px!important;height:30px!important;max-width:none!important;object-fit:contain;image-rendering:pixelated;filter:none!important}
#pmDr .pi .pv img[data-f]{filter:var(--f)!important}
#pmDr .pi b{display:block;font-size:12px;font-weight:900;line-height:1.1}
#pmDr .pi small{display:block;font-size:9.5px;color:#5a6185;line-height:1.2;margin-top:2px}`;
document.head.appendChild(css);

let cat=null,bar=null,dr=null,open=null,sig='';
const visBtn=b=>b&&b.style.display!=='none'&&getComputedStyle(b).display!=='none';
const btnsOf=k=>[...($('side')||{children:[]}).children].filter(b=>b.tagName==='BUTTON'&&visBtn(b)&&((MAP[b.id]||['set'])[0]===k));
const hasDot=b=>!!(b&&[...b.querySelectorAll('i,.dgdot,.dot')].some(d=>/dot/.test(d.className)&&getComputedStyle(d).display!=='none'));
const nameOf=b=>{const s=b.querySelector('span');return ((s?s.textContent:b.textContent)||'').trim()};

function build(){
 bar=document.createElement('div');bar.id='pmCat';
 CATS.forEach(([k,ic,nm])=>{const b=document.createElement('button');b.dataset.k=k;b.innerHTML=`<img src="${ic}" alt=""><span>${nm}</span>`;
  b.onclick=e=>{e.stopPropagation();try{sfx('tap')}catch(_){}toggle(k)};bar.appendChild(b)});
 document.body.appendChild(bar);
 dr=document.createElement('div');dr.id='pmDr';document.body.appendChild(dr);
 dr.addEventListener('pointerdown',e=>e.stopPropagation());
 document.addEventListener('pointerdown',e=>{if(open&&!e.target.closest('#pmDr,#pmCat'))close()},true);
}
function close(){open=null;if(dr)dr.classList.remove('on');sync()}
function toggle(k){if(open===k){close();return}open=k;fill();dr.classList.add('on');place();sync()}
function fill(){
 const c=CATS.find(x=>x[0]===open);if(!c)return;
 const ORD=Object.keys(MAP),L=btnsOf(open).sort((x,y)=>{const i=ORD.indexOf(x.id),j=ORD.indexOf(y.id);return (i<0?99:i)-(j<0?99:j)});
 dr.innerHTML=`<div class="ph"><img src="${c[1]}" alt=""><b>${c[2]}</b><small>${c[3]}</small></div><div class="pg"></div>`;
 const g=dr.querySelector('.pg');
 L.forEach(b=>{const m=MAP[b.id]||['set',''];const it=document.createElement('button');it.className='pi';it.dataset.id=b.id;
  let pic='';if(m[2])pic=`<img src="${m[2]}" alt="">`;else{const o=b.querySelector('.sic');if(o){const cl=o.cloneNode(true);const f=o.getAttribute('style')||'';const fm=f.match(/filter:([^;]+)/);if(fm&&cl.tagName==='IMG'){cl.dataset.f=1;cl.style.setProperty('--f',fm[1])}pic=cl.outerHTML}}
  it.innerHTML=`<span class="pv">${pic}</span><span><b>${nameOf(b)}</b><small>${m[1]||''}</small></span>`;
  it.onclick=()=>{const keep=/^(bFast|bFly)$/.test(b.id);close();try{b.click()}catch(e){console.warn(e)}if(keep)setTimeout(()=>{toggle('adv')},60)};
  g.appendChild(it)});
 if(!L.length)g.innerHTML='<p style="padding:8px;font-size:12px">아직 열린 메뉴가 없어요</p>';
 stateItems();
}
function stateItems(){if(!dr||!open)return;dr.querySelectorAll('.pi').forEach(it=>{const b=$(it.dataset.id);if(!b)return;it.classList.toggle('on',b.classList.contains('on'));it.classList.toggle('need',b.classList.contains('need'));
 const d=it.querySelector('.pd');const want=hasDot(b);if(want&&!d){const i=document.createElement('i');i.className='pd';it.appendChild(i)}else if(!want&&d)d.remove();
 const nm=it.querySelector('b');const t=nameOf(b);if(nm&&nm.textContent!==t)nm.textContent=t})}
function place(){
 if(!bar)return;const H=innerHeight,top=bar.getBoundingClientRect().top;
 // 오른쪽 아래 A 단추와 안 겹치게: 공간이 모자라면 2줄로
 // A 단추는 가끔만 나오지만 자리가 왔다갔다 하지 않게 늘 그 자리를 비워 둬요
 let bottom=H-8;const a=$('bA');if(a){const cs=getComputedStyle(a);const ab=parseFloat(cs.bottom)||44,ah=parseFloat(cs.height)||74;bottom=Math.min(bottom,H-ab-ah-8)}
 const avail=bottom-top;let cols=1,h=Math.min(54,Math.floor(avail/6)-5);
 if(h<40){cols=2;h=Math.max(36,Math.min(54,Math.floor(avail/3)-5))}
 const s=cols+'|'+h;if(bar.dataset.s!==s){bar.dataset.s=s;bar.style.gridTemplateColumns=`repeat(${cols},auto)`;bar.querySelectorAll('button').forEach(b=>{b.style.height=h+'px';b.style.width=(cols>1?52:58)+'px'})}
 if(dr&&open){const br=bar.getBoundingClientRect();dr.style.right=(innerWidth-br.left+6)+'px';dr.style.top=br.top+'px';dr.style.maxHeight=(H-br.top-8)+'px';
  const pg=dr.querySelector('.pg');if(pg)pg.style.maxHeight=(H-br.top-8-34)+'px'}
}
function sync(){
 if(!bar)return;
 const side=$('side');const show=side&&getComputedStyle(side).display!=='none';
 bar.style.display=show?'grid':'none';if(!show&&open)close();
 bar.querySelectorAll('button').forEach(b=>{const k=b.dataset.k,L=btnsOf(k);
  b.style.display=L.length?'':'none';
  b.classList.toggle('sel',open===k);
  b.classList.toggle('act',L.some(x=>x.classList.contains('on')));
  const want=L.some(x=>hasDot(x)||x.classList.contains('need')),d=b.querySelector('.pd');if(want&&!d){const i=document.createElement('i');i.className='pd';b.appendChild(i)}else if(!want&&d)d.remove()});
 place();stateItems();
}
function boot(){if(!$('side'))return setTimeout(boot,500);
 document.body.classList.remove('sideFold');try{localStorage.setItem('pka-side-fold','0')}catch(e){}
 build();sync();setInterval(()=>{try{document.body.classList.remove('sideFold');sync()}catch(e){}},700);addEventListener('resize',()=>{try{place()}catch(e){}})}
boot();
window.PKMENU={open:toggle,close};
}catch(e){console.warn('pk-menu',e)}})();
