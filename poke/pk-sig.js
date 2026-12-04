/* 12/4 한정캐 전용 기술 — 한정뽑기(신화 · 환상 · 유일) 캐릭터만 쓰는 원래 기술
   · 디지몬: 원작(디지털 테이머즈) 공격 동작 그대로 — 일격(atk01 동작) · 비기(atk02 동작) · 필살기(atkSP 동작)
   · 듀얼리스트: 타입에 어울리는 전용기 2개 (디지털 테이머즈 이펙트)
   이 기술들은 카드팩 · 상점 · 보상에서 안 나와요. 그 캐릭터를 가지고 있어야만 써요. */
(function(){
  const TW={FIRE:'불꽃',WATER:'물',ELECTRIC:'번개',ICE:'얼음',GRASS:'풀',ROCK:'바위',GROUND:'대지',DARK:'암흑',GHOST:'망령',PSYCHIC:'초능력',FAIRY:'요정',FLYING:'질풍',NORMAL:'',FIGHTING:'격투',DRAGON:'용',POISON:'맹독',STEEL:'강철',BUG:'벌레'};
  // 듀얼리스트 전용기 이름 (타입마다 [비기, 오의])
  const DLN={FIRE:['작열 참격','업화 강림'],WATER:['격류 베기','대해일 소환'],ELECTRIC:['뇌전 일섬','천뢰 강림'],ICE:['빙인 난무','절대영도'],GRASS:['가시 채찍','대삼림의 심판'],ROCK:['암벽 분쇄','대지각 붕괴'],
    GROUND:['사진 돌격','대지의 포효'],DARK:['그림자 습격','심연의 낫'],GHOST:['망자의 손','명계의 문'],PSYCHIC:['정신 파동','차원 붕괴'],FAIRY:['요정의 춤','성스러운 빛'],FLYING:['질풍 강하','천공 폭풍'],
    NORMAL:['필살 일격','최후의 결의'],FIGHTING:['연타 권법','패왕 붕권'],DRAGON:['용린 베기','용왕의 숨결'],POISON:['독니 습격','맹독의 늪'],STEEL:['강철 파쇄격','철벽 붕괴포'],BUG:['독침 연타','군충 습격']};
  let done=false;
  function fxName(t){try{const L=(typeof GMOVES!=='undefined'?GMOVES:[]).filter(x=>/^sg_my_/.test(x[0])&&MOVES[x[0]]&&MOVES[x[0]].type===t);return L.length?L[0][1]:''}catch(e){return ''}}
  function addMove(id,name,t,pw,phys,k,kd,anm,fxn){
    MOVES[id]={id,name,type:t,pw,ph:!!phys,acc:100,sig:1};
    try{if(window.rtSGD)window.rtSGD[id]={n:name,t,c:phys?0:1,p:pw,a:100,pp:5,pr:0,tg:'NearOther',k,kd,sb:'',aim:'direction',cl:k==='projectile'?'projectile':'body',w:1,ef:[],f:'Custom',anm,fxn,sig:1}}catch(e){}}
  const SIG={};   // 'sc:dex' → [기술 id ...]
  window.SIGMOVES=SIG;
  function build(){if(done)return true;const L=(window.NCLIST&&NCLIST())||[];if(!L.length||typeof MOVES==='undefined')return false;
    for(const c of L){if((c.rar|0)<4)continue;const key='sc:'+c.dex,M=META[key];if(!M)continue;const t=(M.types&&M.types[0])||(c.ty&&c.ty[0])||'NORMAL',nm=c.name.replace(/\s*\(.*\)\s*$/,'').replace(/\s+\d+$/,''),fx=fxName(t);
      const top=c.rar>=6?15:c.rar>=5?8:0;   // 유일 · 환상은 조금 더 세게
      if(/^nd_/.test(c.id)){const b='sg_dg'+c.dex;
        addMove(b+'a',nm+'의 일격',t,110+top,1,'melee','strike','attack',fx);
        addMove(b+'b',nm+'의 비기',t,135+top,0,'projectile','shot','special',fx);
        addMove(b+'s',nm+' 필살기',t,170+top,0,'beam','beam','shoot',fx);
        SIG[key]=[b+'s',b+'b',b+'a']}
      else if(/^nl_/.test(c.id)){const b='sg_dl'+c.dex,N=DLN[t]||DLN.NORMAL;
        addMove(b+'a',N[0],t,140+top,1,'melee','dash','attack',fx);
        addMove(b+'s',N[1],t,165+top,0,'delayed','strike','shoot',fx);
        SIG[key]=[b+'s',b+'a']}
      else continue;
      // 새로 뽑는 아이는 처음부터 전용기를 들고 나와요
      try{const rz=(M.rzmv||[]).filter(x=>!SIG[key].includes(x));M.rzmv=SIG[key].concat(rz).slice(0,4)}catch(e){}}
    done=true;fixOwned();return true}
  // 이미 가진 한정캐: 전용기가 없으면 약한 기술 자리에 넣어 줘요 (한 번만 · 직접 바꾼 건 다시 안 건드려요)
  function fixOwned(){try{if(typeof G==='undefined'||!G)return;G.sigfix=G.sigfix||{};let n=0;
    for(const m of [...(G.party||[]),...(G.box||[])]){const S=SIG[m.n];if(!S||G.sigfix[m.uid])continue;const keep=(m.moves||[]).filter(x=>!S.includes(x)).sort((a,b)=>((MOVES[b]||{}).pw|0)-((MOVES[a]||{}).pw|0));
      m.moves=S.concat(keep).slice(0,4);G.sigfix[m.uid]=1;n++}
    if(n){save();setTimeout(()=>{try{toast('한정 캐릭터 '+n+'마리가 원래 기술을 쓰게 됐어요')}catch(e){}},2500)}}catch(e){}}
  window.sigFix=fixOwned;
  // 데이터가 늦게 오니 될 때까지 기다려요 · 게임 시작 · 새로 받을 때도 다시 확인
  let tries=0;const iv=setInterval(()=>{if(build()||++tries>120)clearInterval(iv)},1000);
  try{const _s=start;start=function(){const r=_s.apply(this,arguments);setTimeout(()=>{build();fixOwned()},3000);return r}}catch(e){}
  setInterval(()=>{if(done)fixOwned()},20000);
  // 다른 기술로 바꾸는 창에서 빼지 못하게 하진 않아요 (아이가 바꾸고 싶으면 바꿔요) — 대신 기술 바꾸기 목록에 다시 넣을 수 있게
  try{const _ls=learnset;learnset=function(M){const L=_ls.apply(this,arguments);try{const k=M&&M.dex!=null?'sc:'+M.dex:'';const S=SIG[k];if(S){const o=L.filter(x=>!S.includes(x[1]));return o.concat(S.slice().reverse().map(id=>[1,id]))}}catch(e){}return L}}catch(e){}
})();
