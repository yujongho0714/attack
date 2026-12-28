/* 여럿이 돌려 쓰는 폰 (종호 님 12/28 "내폰으로 애들 본인 꺼 들어가서 플레이가능하게", "애들 번호 입력하몈 들어갈 수 있게 게임")
   attack/play/ 로 열면 켜짐: 숫자판 → 이름 → 바로 배틀. "다음 친구"를 누르면 저장을 확인한 뒤 숫자판으로 */
(()=>{const K='jd_share',Q=/[?&]share=1/.test(location.search);let on=Q;
try{if(Q)sessionStorage.setItem(K,'1');else on=sessionStorage.getItem(K)==='1'}catch(e){}
if(!on)return;
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),snd=(k,v)=>{try{window.__P&&__P.play(k,v)}catch(e){}};
const css=document.createElement('style');css.textContent=`
#shL{position:fixed;inset:0;z-index:9000;background:#0d1626 url(ui/kit/bg_home.webp) center/cover;display:flex;align-items:center;justify-content:center;touch-action:manipulation;user-select:none;-webkit-user-select:none}
#shL .bx{--k:min(23vw,11.6vh,96px);display:grid;gap:calc(var(--k)*.16);justify-items:center;padding:calc(var(--k)*.42);border:calc(var(--k)*.3) solid transparent;border-image:url(ui/kit/pn_big.webp) 40 fill / calc(var(--k)*.3) stretch}
#shL h2{margin:0;font:400 calc(var(--k)*.36)/1.2 "Black Han Sans";color:#ffe9b8;text-shadow:0 2px 0 #1c0f06}
#shL .no{display:flex;gap:calc(var(--k)*.1)}
#shL .no i{width:calc(var(--k)*.74);height:calc(var(--k)*.74);background:url(ui/h26/slot.webp) center/100% 100%;display:grid;place-items:center;font:400 calc(var(--k)*.42)/1 "Black Han Sans";color:#ffd86b}
#shL .kp{display:grid;grid-template-columns:repeat(3,var(--k));gap:calc(var(--k)*.08)}
#shL .kp button{height:calc(var(--k)*.72);border:0;padding:0;background:url(ui/h26/btn.webp) center/100% 100%;color:#fff3d6;font:400 calc(var(--k)*.38)/1 "Black Han Sans";text-shadow:0 2px 0 #1c0f06}
#shL .kp button.s{font-size:calc(var(--k)*.21)}
#shL button:active{transform:translateY(3px);filter:brightness(.82)}
#shL .ls{display:grid;gap:calc(var(--k)*.12);width:calc(var(--k)*3.16);max-height:calc(var(--k)*3.1);overflow:auto}
#shL .ls button{border:0;height:calc(var(--k)*.95);background:url(ui/kit/bt_sun.webp) center/100% 100%;color:#2a1402;font:400 calc(var(--k)*.36)/1 "Black Han Sans"}
#shL .ls button.b{background-image:url(ui/h26/btn.webp);color:#fff3d6;font-size:calc(var(--k)*.26);height:calc(var(--k)*.72)}
#shL .ms{margin:0;max-width:calc(var(--k)*3.16);text-align:center;font:700 calc(var(--k)*.19)/1.45 "Gothic A1",sans-serif;color:#ffd9a0;word-break:keep-all}
@media(orientation:landscape){#shL .bx{--k:min(11vw,17.4vh,96px);grid-template-columns:auto auto;column-gap:calc(var(--k)*.5);align-items:center}#shL .r{grid-column:2;grid-row:1/4}}
#shN{position:fixed;z-index:8000;right:calc(64px + env(safe-area-inset-right));top:calc(9px + env(safe-area-inset-top));width:106px;height:50px;border:0;background:url(ui/h26/btnr.webp) center/100% 100%;color:#fff3d6;font:400 15px/1 "Black Han Sans";text-shadow:0 2px 0 #1c0f06}#shN:active{filter:brightness(.8)}#shN[hidden]{display:none}`;document.head.append(css);
if(Q){try{localStorage.removeItem('jd_rip_me_v1');localStorage.removeItem('jd_sim_me_v1');localStorage.removeItem('jd_rip_v1')}catch(e){}history.replaceState(null,'',location.pathname+location.search.replace(/([?&])share=1&?/,'$1').replace(/[?&]$/,'')+location.hash)}
function login(){return new Promise(res=>{let v='',busy=0;const o=document.createElement('div');o.id='shL';document.body.append(o);
  const pad=ms=>{o.innerHTML=`<div class="bx"><h2>출결번호</h2><div class="no">${[0,1,2,3].map(i=>`<i>${v[i]||''}</i>`).join('')}</div><p class="ms">${ms||'번호 4자리를 눌러요'}</p><div class="kp r">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-n="${n}">${n}</button>`).join('')}<button class="s" data-c>다시</button><button data-n="0">0</button><button class="s" data-b>지우기</button></div></div>`};
  const names=L=>{o.innerHTML=`<div class="bx"><h2>누구예요?</h2><div class="ls r">${L.map((x,i)=>`<button data-i="${i}">${esc(x.n)}</button>`).join('')}<button class="b" data-x>번호 다시</button></div></div>`;
    o.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{snd('el_card',.6);const m=NET.setMe(v,L[+b.dataset.i]);o.remove();JDShare.go=1;res(m)});o.querySelector('[data-x]').onclick=()=>{v='';pad()}};
  const find=async()=>{busy=1;pad('찾는 중');try{const L=(await NET.findNo(v)).filter(x=>x.n);if(L.length)names(L);else{const t=v;v='';pad(`${t}번은 없어요. 엄마 번호나 아빠 번호 뒷자리로도 눌러 봐요`)}}catch(e){v='';pad('인터넷이 느려요. 다시 눌러 주세요')}busy=0};
  o.addEventListener('click',e=>{const b=e.target.closest('.kp button');if(!b||busy)return;snd('el_bpop1',.5);if(b.dataset.n!=null){if(v.length<4)v+=b.dataset.n}else if('c' in b.dataset)v='';else v=v.slice(0,-1);
    o.querySelectorAll('.no i').forEach((i,k)=>i.textContent=v[k]||'');if(v.length===4)find()});
  pad()})}
let N=null;async function next(){if(N.dataset.w)return;N.dataset.w=1;N.textContent='저장 중';let ok=false;try{const S=__P.S();ok=NET.blocked||!NET.online||await Promise.race([NET.saveNow(S,o=>__P.mk(o)),new Promise(r=>setTimeout(r,9000,false))])}catch(e){}
  if(!ok){delete N.dataset.w;N.textContent='다시 눌러요';return}
  NET.logout();try{localStorage.removeItem('jd_rip_v1')}catch(e){}
  const to='./'+(location.search?location.search+'&':'?')+'share=1';try{if(parent!==window&&parent.JDWIDE)return parent.location.replace(to)}catch(e){}location.replace(to)}
function ready(){N=document.createElement('button');N.id='shN';N.textContent='다음 친구';N.onclick=next;const sw=document.getElementById('meSw');if(sw)sw.onclick=()=>{sw.textContent='저장 중';next().then(()=>setTimeout(()=>sw.textContent='바꾸기',1500))};document.body.append(N);
  /* 싸우는 중과 카드 까는 중에는 숨김 */
  const f=()=>{let g=null;try{g=window.JDBattle&&JDBattle._state&&JDBattle._state()}catch(e){}const st=document.getElementById('stage');const t=document.getElementById('btTab');N.hidden=!t||t.getAttribute('aria-selected')!=='true'||!!(g&&!g.over)||!!(st&&st.classList.contains('on'))||!!document.querySelector('#ja,#soc')};setInterval(f,400);f()}
window.JDShare={on:1,login,ready}})();
