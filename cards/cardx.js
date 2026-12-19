/* 정도 카드 골드 ↔ 게임머니 바꾸기 (게임 안에 붙이는 작은 창)
   쓰는 법: <script src="https://yujongho0714.github.io/attack/cards/cardx.js"></script> 를 넣고
   JDCX.init({game:'word'|'poke', name:'오락실 골드', get:()=>숫자, add:n=>{}, spend:n=>true/false})
   - 게임머니 → 카드 골드: 하루에 카드 골드 90(팩 3개)까지
   - 카드 골드 → 게임머니: 제한 없음
   - 카드팩에서 이 게임으로 들어와 카드를 팔면 이 게임 머니로 들어와요
   비율은 서버 cardz/cfg/rate 에서 바꿀 수 있어요 (카드 골드 1 = 게임머니 몇) */
(function(){
const RT='https://taekwondo-wordgame-default-rtdb.asia-southeast1.firebasedatabase.app/cardz';
const BASE=(document.currentScript&&document.currentScript.src||'https://yujongho0714.github.io/attack/cards/cardx.js').replace(/cardx\.js.*$/,'');
const DEF={word:100,poke:1000,knights:100},CAP=90;
const enc=s=>String(s).replace(/[.#$\[\]\/]/g,'_');
const today=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
const me=()=>{try{return JSON.parse(localStorage.getItem('jd_rip_me_v1')||'null')}catch(e){return null}};
const linkQ=()=>{if(me())return '';let l=null;try{l=(A&&A.link&&A.link())||JSON.parse(localStorage.getItem('wg_att')||'null')}catch(e){}if(!l||!l.no||!l.tok)return '';return `?no=${encodeURIComponent(l.no)}&tk=${encodeURIComponent(l.tok)}&n=${encodeURIComponent(l.n||'')}`};
const get=p=>fetch(`${RT}/${p}.json`).then(r=>r.json());
async function tx(p,fn){for(let i=0;i<8;i++){const r=await fetch(`${RT}/${p}.json`,{headers:{'X-Firebase-ETag':'true'}});const tag=r.headers.get('ETag');const cur=await r.json();const nv=fn(cur);if(nv===undefined)return{ok:false,cur};
  const w=await fetch(`${RT}/${p}.json`,{method:'PUT',headers:{'if-match':tag},body:JSON.stringify(nv)});if(w.ok)return{ok:true,cur,nv};if(w.status!==412)throw new Error('tx')}throw new Error('busy')}
let A=null,rate=null;
async function getRate(){if(rate)return rate;try{const c=await get('cfg/rate/'+A.game);rate=+c>0?+c:DEF[A.game]}catch(e){rate=DEF[A.game]}return rate}
/* 카드팩에서 판 카드 · 카드 골드에서 보낸 게임머니 받기 */
async function pull(){const M=me();if(!A||!M)return;try{const r=await tx(`gm/${M.uid}/${A.game}`,c=>c>0?0:undefined);if(r.ok&&r.cur>0){A.add(r.cur);note(`카드팩에서 ${r.cur.toLocaleString()} ${A.name}가 들어왔어요`)}}catch(e){}}
function note(t){const n=document.createElement('div');n.className='jdcx-note';n.textContent=t;document.body.append(n);setTimeout(()=>n.classList.add('on'),20);setTimeout(()=>{n.classList.remove('on');setTimeout(()=>n.remove(),400)},3200)}
const css=`.jdcx-btn{position:fixed;left:10px;bottom:84px;z-index:99990;width:52px;height:52px;border-radius:16px;border:2px solid #fff;background:linear-gradient(135deg,#ffd6f2,#d8e6ff 40%,#c9fff1 70%,#fff3c4);box-shadow:0 6px 16px rgba(30,50,110,.35);padding:4px;cursor:pointer}
.jdcx-btn img{width:100%;height:100%;object-fit:contain}
.jdcx-ov{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;background:rgba(20,30,60,.55);padding:14px;font-family:"Gothic A1","Apple SD Gothic Neo",sans-serif}
.jdcx{width:min(94vw,400px);border-radius:22px;padding:16px;color:#1b2747;border:2px solid transparent;background-image:linear-gradient(#fff,#f1f6ff),linear-gradient(110deg,#ffd6f2,#d8e6ff 25%,#c9fff1 50%,#fff3c4 75%,#ffd6f2);background-origin:border-box;background-clip:padding-box,border-box;display:grid;gap:10px;box-shadow:0 30px 60px rgba(10,20,60,.4)}
.jdcx h3{margin:0;display:flex;align-items:center;gap:8px;font-size:22px}.jdcx h3 img{width:40px}
.jdcx .bal{display:grid;grid-template-columns:1fr 1fr;gap:8px}.jdcx .bal div{background:#f2f6fd;border-radius:12px;padding:8px 10px}.jdcx .bal small{display:block;color:#5d6b8f;font-weight:800;font-size:12px}.jdcx .bal b{font-size:20px}
.jdcx .row{display:grid;gap:6px;background:#f7f9ff;border-radius:14px;padding:10px}.jdcx .row b{font-size:15px}.jdcx .row small{color:#5d6b8f;font-weight:700}
.jdcx .in{display:flex;gap:6px}.jdcx input{flex:1;min-width:0;font-size:18px;font-weight:800;padding:8px 10px;border-radius:10px;border:1px solid #d6def0}
.jdcx button.go{border:0;border-radius:10px;padding:8px 14px;font-weight:800;font-size:15px;color:#fff;background:linear-gradient(#ff7a86,#e0303f)}
.jdcx button.go.b{background:linear-gradient(#7ab8ff,#2f7ee8)}
.jdcx .act{display:flex;gap:8px}.jdcx .act a,.jdcx .act button{flex:1;text-align:center;text-decoration:none;border-radius:12px;padding:11px;font-weight:800;border:1px solid #d6def0;background:#fff;color:#1b2747;font-size:15px}
.jdcx .act a{background:linear-gradient(#ffe48a,#ffc83d);color:#4a3000;border-color:#f0c040}
.jdcx .err{color:#d6334b;font-weight:800;min-height:1em;margin:0}
.jdcx-cv{position:fixed;inset:0;z-index:2147483000;background:#e9f1fc;display:flex;flex-direction:column}
.jdcx-cv iframe{flex:1;border:0;width:100%}
.jdcx-cv .jdcx-bar{position:relative;z-index:2;flex:none;min-height:48px;align-items:center;display:flex;gap:8px;justify-content:flex-end;padding:6px 8px calc(6px);background:rgba(255,255,255,.9);box-shadow:0 2px 10px rgba(40,60,120,.15)}
.jdcx-cv .jdcx-bar button{border:1px solid #d6def0;background:#fff;border-radius:10px;padding:8px 14px;font-weight:800;font-size:15px;color:#1b2747}
.jdcx-cv .jdcx-bar .jdcx-x{background:linear-gradient(#ff7a86,#e0303f);color:#fff;border:0}
.jdcx-note{position:fixed;left:50%;top:12px;z-index:2147483647;transform:translate(-50%,-150%);background:#fff;color:#1b2747;border-radius:14px;padding:10px 16px;font-weight:800;box-shadow:0 12px 26px rgba(20,40,100,.3);transition:transform .35s}.jdcx-note.on{transform:translate(-50%,0)}`;
async function open(){const M=me();const o=document.createElement('div');o.className='jdcx-ov';o.addEventListener('click',e=>{if(e.target===o||e.target.dataset.x!=null)o.remove()});document.body.append(o);
  const link='#';
  if(!M){o.innerHTML=`<div class="jdcx"><h3><img src="${BASE}ui/ic/pack.webp" alt="">정도 카드</h3><p>카드팩에서 출결번호로 한 번 들어가면 여기서 골드를 바꿀 수 있어요.</p><div class="act"><button data-x>닫기</button><a href="#" data-cards>카드팩 열기</a></div></div>`;return}
  o.innerHTML=`<div class="jdcx"><h3><img src="${BASE}ui/ic/coin.webp" alt="">골드 바꾸기</h3><p class="err" id="jx-e"></p></div>`;
  const R=await getRate();let u={},xc=0;try{u=await get('u/'+M.uid)||{};xc=(await get(`xc/${M.uid}/${today()}`))||0}catch(e){}
  const cg=u.gold||0,left=Math.max(0,CAP-xc);
  o.firstChild.innerHTML=`<h3><img src="${BASE}ui/ic/coin.webp" alt="">골드 바꾸기</h3>
  <div class="bal"><div><small>카드 골드 (${esc(M.n)})</small><b>${cg.toLocaleString()}</b></div><div><small>${esc(A.name)}</small><b>${Math.floor(A.get()).toLocaleString()}</b></div></div>
  <div class="row"><b>${esc(A.name)} → 카드 골드</b><small>카드 골드 1 = ${R.toLocaleString()} ${esc(A.name)} · 오늘 ${left}까지 더 바꿀 수 있어요</small><div class="in"><input id="jx-a" type="number" inputmode="numeric" min="1" max="${left}" value="${Math.min(30,left)}"><button class="go" id="jx-1">카드 골드로</button></div></div>
  <div class="row"><b>카드 골드 → ${esc(A.name)}</b><small>제한 없이 바꿀 수 있어요</small><div class="in"><input id="jx-b" type="number" inputmode="numeric" min="1" value="${Math.min(30,cg)}"><button class="go b" id="jx-2">${esc(A.name)}로</button></div></div>
  <p class="err" id="jx-e"></p><div class="act"><button data-x>닫기</button><a href="#" data-cards>카드팩 열기</a></div>`;
  const E=o.querySelector('#jx-e');
  o.querySelector('#jx-1').onclick=async e=>{const n=Math.floor(+o.querySelector('#jx-a').value||0);if(n<1)return;const cost=n*R;
    if(A.get()<cost){E.textContent=`${A.name}가 ${cost.toLocaleString()} 필요해요`;return}
    let r;try{r=await tx(`xc/${M.uid}/${today()}`,c=>((c||0)+n<=CAP)?(c||0)+n:undefined)}catch(err){E.textContent='지금은 못 바꿔요. 잠시 뒤에 다시 해 주세요';return}
    if(!r.ok){E.textContent=`오늘은 카드 골드 ${CAP}까지만 바꿀 수 있어요`;return}
    if(!A.spend(cost)){await tx(`xc/${M.uid}/${today()}`,c=>Math.max(0,(c||0)-n));E.textContent=`${A.name}가 모자라요`;return}
    try{await fetch(`${RT}/inbox/${M.uid}.json`,{method:'POST',body:JSON.stringify({type:'gold',why:'exchange',n,game:A.name})})}catch(err){}
    note(`카드 골드 ${n} 받았어요`);o.remove();open()};
  o.querySelector('#jx-2').onclick=async()=>{const n=Math.floor(+o.querySelector('#jx-b').value||0);if(n<1)return;
    let have=cg;try{const box=await get('inbox/'+M.uid)||{};for(const x of Object.values(box))if(x&&x.type==='gold')have+=x.n|0}catch(err){}
    if(have<n){E.textContent='카드 골드가 모자라요';return}
    try{await fetch(`${RT}/inbox/${M.uid}.json`,{method:'POST',body:JSON.stringify({type:'gold',why:'togame',n:-n,game:A.name})})}catch(err){E.textContent='지금은 못 바꿔요';return}
    A.add(n*R);note(`${(n*R).toLocaleString()} ${A.name} 받았어요`);o.remove();open()}}
/* 정도 카드 화면을 게임 안에서 그대로 (팩 뜯기 · 도감 · 경매 · 랭킹 · 보유자) */
function cards(){if(document.querySelector('.jdcx-cv'))return;const c=document.createElement('div');c.className='jdcx-cv';
  c.innerHTML=`<div class="jdcx-bar"><button data-ex>골드 바꾸기</button><button class="jdcx-x" data-cl>닫기</button></div><iframe src="${BASE}${linkQ()}#game-${A?A.game:'word'}" title="정도 카드" allow="autoplay"></iframe>`;
  c.querySelector('[data-cl]').onclick=()=>{c.remove();pull()};c.querySelector('[data-ex]').onclick=()=>open();document.body.append(c)}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.JDCX={init(a){A=a;if(!document.getElementById('jdcx-css')){const s=document.createElement('style');s.id='jdcx-css';s.textContent=css;document.head.append(s)}
  if(a.button!==false&&!document.querySelector('.jdcx-btn')){const b=document.createElement('button');b.className='jdcx-btn';b.title='정도 카드 · 골드 바꾸기';b.setAttribute('aria-label','정도 카드 골드 바꾸기');b.innerHTML=`<img src="${BASE}ui/ic/pack.webp" alt="">`;b.onclick=cards;document.body.append(b)}
  setTimeout(pull,3000);setInterval(pull,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)pull()})},open,pull,cards};
})();
