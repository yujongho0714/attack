/* 12/7 게임 모음 — 어드벤처 · 포켓 나이츠 · 오픈월드
   1) 다른 게임으로 가기: GameHub.go('knights') (가기 전에 이 게임의 저장 함수를 먼저 불러요)
   2) 홈 화면 설치 안내가 저절로 떠요: 설치 안 된 브라우저에서 열면 한 번 뜨고, 「나중에」를 누르면 하루 동안 안 떠요.
      화면 아무 데나 눌러도 설치 창이 열려요 (브라우저는 손으로 누를 때만 설치 창을 열어 줘요).
   쓰는 법: <script src="../gamehub.js?v=날짜" data-game="poke" defer></script> */
(function(){
  const me=document.currentScript,GID=(me&&me.dataset.game)||'poke',base=me?new URL('.',me.src).href:'../';
  const GAMES={
    poke:{n:'포켓몬 어드벤처',s:'포켓몬을 잡고 배지 8개 · 챔피언까지',p:'poke/',ic:'poke/icon-192.png'},
    knights:{n:'포켓 나이츠',s:'영웅을 모아 스테이지 · 결투장 · 탑',p:'knights/',ic:(window.__ghIcon&&__ghIcon.knights)||'poke/icon-192.png'},
    world:{n:'포켓몬 오픈월드',s:'넓은 세상을 돌아다니며 아이템 줍기',p:'world/',ic:(window.__ghIcon&&__ghIcon.world)||'poke/icon-192.png'},
    act1:{n:'오픈월드 1장',s:'마을에서 동굴까지 · 헤엄치고 날기',p:'world/act1.html',ic:'world/ow/egg.webp'}};
  const LSg=k=>{try{return localStorage.getItem(k)}catch(e){return null}},LSs=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  let EV=null,saver=null;
  const standalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),safari=ios&&!/CriOS|FxiOS|KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent);
  const css=`.ghOv{position:fixed;inset:0;z-index:2147483100;display:flex;align-items:center;justify-content:center;background:#0a1024d9;padding:14px;font-family:'Galmuri11',system-ui,sans-serif}
.ghB{width:min(400px,100%);max-height:100%;overflow:auto;background:#fffdf0;border:4px solid #1c2550;border-radius:18px;padding:16px;text-align:center;color:#1c2550;box-shadow:0 6px 0 #1c2550,0 0 0 4px #ffd23f inset}
.ghB img.ic{width:76px;height:76px;border-radius:18px;border:3px solid #1c2550;box-shadow:0 4px 0 #1c2550;image-rendering:pixelated;background:#1a2a4a}
.ghB h3{margin:8px 0 2px;font-size:22px;font-weight:900}.ghB p{margin:4px 0;font-size:14px;font-weight:700}.ghB ol{text-align:left;font-size:15px;line-height:1.6;padding-left:22px;margin:8px 0}
.ghB button{display:block;width:100%;margin-top:8px;border:3px solid #1c2550;border-radius:12px;padding:11px;font:900 17px inherit;font-family:inherit;color:#1c2550;background:#fff;box-shadow:0 4px 0 #1c2550;cursor:pointer}
.ghB button:active{transform:translateY(3px);box-shadow:0 1px 0 #1c2550}.ghB .go{background:linear-gradient(#ffe680 0 50%,#ffc21f 50%);font-size:20px;padding:14px}.ghB .no{font-size:14px;background:#e8e4d4}
.ghB .gl{display:flex;gap:8px;align-items:center;text-align:left}.ghB .gl img{width:56px;height:56px;border-radius:14px;border:3px solid #1c2550;flex:none;background:#1a2a4a}.ghB .gl b{display:block;font-size:17px}.ghB .gl small{font-size:12px;font-weight:700;opacity:.8}`;
  const addCss=()=>{if(document.getElementById('ghCss'))return;const s=document.createElement('style');s.id='ghCss';s.textContent=css;document.head.appendChild(s)};
  const box=html=>{addCss();const o=document.createElement('div');o.className='ghOv';o.innerHTML='<div class="ghB">'+html+'</div>';document.body.appendChild(o);return o};
  const G=GAMES[GID];
  function sheet(auto){
    if(standalone()){if(!auto)toastish('이미 홈 화면 앱으로 열려 있어요');return}
    const o=box(`<img class="ic" src="${base+G.ic}" alt=""><h3>${G.n}</h3><p>홈 화면에 아이콘으로 설치하면<br>앱처럼 바로 열리고, 저장도 그대로예요.</p>`+
      (EV?`<button class="go">홈 화면에 설치하기</button><p style="font-size:12px;opacity:.7">화면 아무 데나 눌러도 설치 창이 열려요</p>`:
       ios?`<ol>${safari?'':'<li>먼저 <b>사파리</b>로 열어 주세요</li>'}<li>사파리 아래 <b>공유 단추</b></li><li><b>「홈 화면에 추가」</b></li><li>홈 화면의 <b>${G.n}</b> 아이콘으로 시작</li></ol>`:
       `<ol><li>오른쪽 위 <b>⋮</b> 메뉴 (삼성 인터넷은 아래 <b>≡</b>)</li><li><b>「앱 설치」</b> 또는 <b>「홈 화면에 추가」</b></li></ol>`)+
      `<button class="no">${auto?'나중에 (하루 동안 안 보기)':'닫기'}</button>`);
    const close=()=>{o.remove();if(auto)LSs('gh-inst-'+GID,String(Date.now()))};
    o.querySelector('.no').onclick=e=>{e.stopPropagation();close()};
    const run=async()=>{if(!EV)return;const ev=EV;EV=null;try{ev.prompt();const r=await ev.userChoice;if(r&&r.outcome==='accepted'){o.querySelector('.ghB').innerHTML=`<img class="ic" src="${base+G.ic}" alt=""><h3>설치 완료!</h3><p>홈 화면의 <b>${G.n}</b> 아이콘으로 시작해요.</p><button class="no">닫기</button>`;o.querySelector('.no').onclick=()=>o.remove();LSs('gh-inst-'+GID,'done');return}}catch(e){}close()};
    const go=o.querySelector('.go');if(go)go.onclick=e=>{e.stopPropagation();run()};
    o.addEventListener('pointerup',e=>{if(e.target.closest('.no'))return;if(EV)run()});
  }
  function toastish(t){try{if(typeof toast==='function')return toast(t)}catch(e){}const o=box(`<p>${t}</p><button class="no">닫기</button>`);o.querySelector('.no').onclick=()=>o.remove()}
  // 저절로 뜨는 안내: 설치 창을 열 수 있을 때(안드로이드) · 아이폰 사파리에서. 하루에 한 번까지
  let autoDone=0;
  const tryAuto=()=>{if(autoDone||standalone())return;const t=LSg('gh-inst-'+GID);if(t==='done'&&!EV)return;if(t&&t!=='done'&&Date.now()-(+t)<864e5)return;
    if(document.querySelector('#instOv,.ghOv'))return;autoDone=1;sheet(true)};
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();EV=e;setTimeout(tryAuto,1500)});
  addEventListener('appinstalled',()=>{EV=null;LSs('gh-inst-'+GID,'done')});
  if(ios&&!standalone())setTimeout(tryAuto,2500);
  window.GameHub={games:GAMES,cur:GID,base,
    setSaver(f){saver=f},
    canInstall:()=>!!EV,
    install(){sheet(false)},
    go(id){const g=GAMES[id];if(!g||id===GID)return;try{saver&&saver()}catch(e){}location.href=base+g.p},
    // 다른 게임 고르는 창 (그림 + 설명)
    pick(){const L=Object.keys(GAMES).filter(k=>k!==GID);const o=box(`<h3>다른 게임</h3><p>지금 게임은 저장하고 넘어가요</p>`+L.map(k=>`<button data-g="${k}"><div class="gl"><img src="${base+GAMES[k].ic}" alt=""><div><b>${GAMES[k].n}</b><small>${GAMES[k].s}</small></div></div></button>`).join('')+`<button class="no">닫기</button>`);
      o.querySelector('.no').onclick=()=>o.remove();o.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>window.GameHub.go(b.dataset.g))}};
})();
