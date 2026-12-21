/* 정도 카드팩에서 뽑은 포켓몬 받기 (12/19)
   카드 쪽(attack/cards)에서 출결번호로 로그인하면 같은 주소(github.io)라 이 게임도 그 아이를 알아요.
   게임을 켜면 서버(cardz/pq)에 쌓인 포켓몬을 선물 가방으로 옮기고, 열면 카드 등급대로 동료가 돼요.
   등급: 0 일반 1 희귀 2 영웅 3 전설 4 신화 5 환상 6 유일 (원래 종 등급보다 높을 때만 올림) */
(function(){
const RT='https://taekwondo-wordgame-default-rtdb.asia-southeast1.firebasedatabase.app/cardz/pq/';
const enc=s=>String(s).replace(/[.#$\[\]\/]/g,'_');
function me(){try{return JSON.parse(localStorage.getItem('jd_rip_me_v1')||'null')}catch(e){return null}}
/* 12/21: 키오스크에서만 팩을 뜯은 아이는 이 기기에 카드 로그인이 없어서 포켓몬이 배달함(cardz/pq)에 계속 쌓여 있었음.
   그래서 (1) 카드 로그인 (2) 키오스크 QR로 저장된 출결 연결표(jd-att-tok) 순서로 누구인지 찾음.
   카드 창에서 출결번호를 넣으면 몇 초 안에 바로 받아 옴. */
const BASE=RT.replace(/pq\/$/,'');
function atTok(){try{const a=localStorage.getItem('jd-att-tok');return a&&/^[0-9A-Z]{11}$/.test(a)?a:null}catch(e){return null}}
let atMe=null;
async function who(){const M=me();if(M&&M.no&&M.tok)return M;const a=atTok();if(!a)return null;if(atMe&&atMe.tok===a)return atMe;
  try{const arc=await (await fetch(BASE+'arc.json?shallow=false')).json()||{};for(const[no,o]of Object.entries(arc))if(o&&o[a]){atMe={no,tok:a};return atMe}}catch(e){}
  try{const nos=Object.keys(await (await fetch(BASE+'pq.json?shallow=true')).json()||{});for(const no of nos){const t=await (await fetch(RT+no+'.json?shallow=true')).json()||{};if(t[a]){atMe={no,tok:a};return atMe}}}catch(e){}
  return null}
let busy=false;
async function pull(){if(busy)return;if(typeof G==='undefined'||!G||typeof BYDEX==='undefined')return;busy=true;
  try{const M=await who();if(!M)return;const url=RT+enc(M.no)+'/'+enc(M.tok);const r=await fetch(url+'.json');if(!r.ok)return;const box=await r.json();if(!box)return;
    G.gifts=G.gifts||[];const got=[];
    for(const[k,x]of Object.entries(box)){if(!x||!x.d||!BYDEX[x.d]){await fetch(url+'/'+k+'.json',{method:'DELETE'});continue}
      const tier=Math.max(0,Math.min(6,x.tier|0));const lv=Math.max(1,5+tier*5+(x.lvB|0));
      G.gifts.push({kind:'P',id:x.d,lv,sh:x.sh?1:0,rar:Math.min(3,tier),t:Date.now(),card:1,cax:tier,civ:x.iv?1:0,cpre:x.pre||'',cname:x.name||''});
      got.push(x);await fetch(url+'/'+k+'.json',{method:'DELETE'})}
    if(got.length){try{save()}catch(e){}
      try{toast('카드팩에서 포켓몬 '+got.length+'마리가 선물 가방에 들어왔어요')}catch(e){}}
  }catch(e){}finally{busy=false}}
/* 선물을 열 때: 카드 등급 · 감정 10등급 개체값 반영 */
let cur=null;
if(typeof useGift==='function'){const u0=useGift;window.useGift=useGift=async function(i){cur=(G.gifts||[])[i];try{return await u0.apply(this,arguments)}finally{cur=null}}}
if(typeof mkMon==='function'){const m0=mkMon;window.mkMon=mkMon=function(n,lv){const m=m0.apply(this,arguments);
  try{if(cur&&cur.card){const base=typeof rarOf==='function'?rarOf(n):0;if((cur.cax|0)>base)m.ax=cur.cax|0;if(cur.civ&&Array.isArray(m.iv))m.iv=m.iv.map(()=>31);if(cur.cpre)m.cpre=cur.cpre;m.fromCard=1}}catch(e){}
  return m}}
/* 한정 카드 1번으로 받은 포켓몬: 이름 앞에 '최초' */
try{if(typeof nm==='function'){const n0=nm;nm=function(m){const r=n0.apply(this,arguments);return(m&&m.cpre&&typeof r==='string'&&r.indexOf(m.cpre)!==0)?m.cpre+' '+r:r}}}catch(e){}
/* 선물 가방 이름표에 카드 표시 */
if(typeof giftLabel==='function'){const g0=giftLabel;window.giftLabel=giftLabel=function(g){const s=g0.apply(this,arguments);if(g&&g.card){const RN=['일반','희귀','영웅','전설','신화','환상','유일'];return (g.cpre?g.cpre+' ':'')+s+' · 카드 '+RN[g.cax|0]}return s}}
setTimeout(pull,2500);setInterval(pull,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)pull()});
/* 카드 창(같은 주소)에서 로그인하면 바로 받기 */
let lastId=(me()||{}).uid||atTok()||'';
setInterval(()=>{const id=(me()||{}).uid||atTok()||'';if(id&&id!==lastId){lastId=id;pull()}},4000);
window.addEventListener('storage',e=>{if(e.key==='jd_rip_me_v1'||e.key==='jd-att-tok')setTimeout(pull,500)});
window.JDCARDS={pull};
/* 정도 카드 골드 ↔ 게임 돈 (메뉴 → 선물 아래에 단추) */
(function(){const sc=document.createElement('script');sc.src='../cards/cardx.js?v=20261219p';sc.onload=()=>{try{
  JDCX.init({game:'poke',name:'포켓몬 게임 돈',button:false,
    get:()=>(typeof G!=='undefined'&&G)?(G.money||0):0,
    add:n=>{if(typeof G==='undefined'||!G)return;G.money=(G.money||0)+n;try{save()}catch(e){}},
    spend:n=>{if(typeof G==='undefined'||!G||(G.money||0)<n)return false;G.money-=n;try{save()}catch(e){}return true}});
  setInterval(()=>{const g=document.getElementById('oGift');if(g&&!document.getElementById('oCardx')){const b=document.createElement('button');b.className='it';b.id='oCardx';b.style.cssText='width:100%;background:linear-gradient(110deg,#ffd6f2,#d8e6ff,#c9fff1,#fff3c4);margin-top:6px';b.textContent=(me()||atTok())?'정도 카드 (팩 · 도감 · 경매 · 랭킹)':'정도 카드 · 출결번호 넣으면 뽑은 포켓몬이 와요';b.onclick=()=>{try{closePanel(1)}catch(e){}JDCX.cards()};g.after(b)}},700);
}catch(e){}};document.head.append(sc)})();

})();
