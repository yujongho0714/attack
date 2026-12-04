/* 12/5 디지털 월드 (난이도 10 · 지방 g) — 명계 다음
   지도: maps/g00~g18 (디지털 테이머즈 필드 맵) · 전투 배경: stages/g_*.webp · 야생 · 관장 · 사천왕 · 챔피언 모두 디지몬 */
(function(){
  const isG=()=>window.REGCUR==='g';
  // 구역마다 잘 나오는 타입 (원작 지역 느낌)
  const ABIAS={0:['NORMAL','GRASS'],1:['GRASS','BUG'],2:['WATER','GROUND'],3:['DRAGON','GRASS'],4:['GROUND','NORMAL'],5:['GRASS','STEEL'],6:['GRASS','BUG','POISON'],7:['STEEL','ROCK','GROUND'],8:['FIGHTING','ROCK'],9:['GROUND','FIRE'],10:['FIRE','DRAGON'],11:['ICE','WATER'],12:['WATER','FLYING'],13:['WATER','ELECTRIC'],14:['STEEL','ELECTRIC'],15:['POISON','DARK'],16:['ELECTRIC','PSYCHIC'],17:['POISON','WATER','DARK'],18:['DARK','GHOST','DRAGON']};
  let POOL=null;
  function pool(){if(POOL&&POOL.length)return POOL;const L=[];for(const k in META){if(!/^sc:20\d{3}$/.test(k))continue;const d=+k.slice(3);if((RARP[d]|0)>3)continue;const M=META[k];if(!M||!M.stats)continue;L.push(k)}POOL=L;return L}
  window.dwEnc=function(a,T){const P=pool();if(!P.length)return T;const r=rng((G.seed|0)*11+a*577),B=ABIAS[a]||[];
    const sw=(L,water)=>(L||[]).map(e=>{let b=300;try{b=bst(META[e.n].stats)}catch(x){}
      let C=P.filter(k=>Math.abs(bst(META[k].stats)-b)<=80&&(!water||META[k].types.includes('WATER')));
      const C2=C.filter(k=>META[k].types.some(t=>B.includes(t)));if(C2.length>=3&&r()<.75)C=C2;
      if(!C.length)C=P;return{n:C[r()*C.length|0],w:e.w}});
    return{g:sw(T.g,0),w:sw(T.w,1)}};
  // 사천왕 · 트레이너 팀: 디지몬으로
  try{const _tt=typeTeam;typeTeam=function(t,maxB,n,lvs,seed){if(!isG())return _tt.apply(this,arguments);try{const r=rng(seed|0),P=pool().concat(Object.keys(META).filter(k=>/^sc:20\d{3}$/.test(k)&&(RARP[+k.slice(3)]|0)===4));
      let L=P.filter(k=>META[k].types.includes(t)&&bst(META[k].stats)<=maxB+120);if(L.length<n)L=L.concat(P.filter(k=>bst(META[k].stats)<=maxB+60&&!L.includes(k)));
      L.sort((a,b)=>bst(META[a].stats)-bst(META[b].stats));const top=L.slice(-Math.max(n*2,6)),out=[];for(let i=0;i<n;i++)out.push(top[Math.floor(r()*top.length)]);
      out.sort((a,b)=>bst(META[a].stats)-bst(META[b].stats));return out.map((s,i)=>mkMon(s,(lvs&&lvs[i])||50))}catch(e){return _tt.apply(this,arguments)}}}catch(e){}
  // 챔피언 오메가몬 팀
  try{const _rc=window.regChamp;window.regChamp=function(){const o=_rc&&_rc.apply(this,arguments);if(o&&isG()){const D=[20151,20205,20158,20355,20164,20299];o.team=(n,lvs)=>D.slice(-n).map((d,i)=>mkMon('sc:'+d,lvs[i]));o.bg='champ'}return o}}catch(e){}
  // 전투 배경: 구역마다 원작 전투 배경
  try{const _bg=bgImg,C={};bgImg=function(k){if(!isG())return _bg.apply(this,arguments);let f;
      if(/^gym/.test(String(k)))f='gym';else if(k==='league')f='league';else if(k==='champ')f='champ';else f=String(Math.max(0,Math.min(18,(G&&G.a)|0))).padStart(2,'0');
      if(f==='gym'||f==='league'||f==='champ'){}else if(G&&G.a>18)f='18';
      const key='g_'+f;if(C[key])return C[key];const im=new Image();im.onerror=()=>{im.onerror=null;try{const o=_bg.call(this,k);im.src=o.src}catch(e){}};im.src='stages/'+key+'.webp';return C[key]=im}}catch(e){}
  // 처음 왔을 때 이야기
  setInterval(()=>{try{if(!G||!isG()||SCENE!=='over'||DLG.on||PANEL||P.busy||P.mv)return;G.dw=G.dw||{};
    if(!G.dw.in){G.dw.in=1;save();say(['…화면이 깨지는 소리와 함께, 몸이 데이터로 바뀌었다.','여기는 <b>디지털 월드</b>. 포켓몬 대신 <b>디지몬</b>이 사는 세계다.','여덟 구역의 테이머 관장을 이기고, 다크 에어리어에서 로열 나이츠를 만나자!'])}}catch(e){}},2500);
})();
