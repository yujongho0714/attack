/* 거대 보스전 시험판 (12/26). 숨겨 둠: ?raid=1 일 때만 들어갈 수 있음
   종호 님 규칙: 센 아이가 다 잡아도 됨 / 잡으면 새 보스로 다시 / 같이 때린 아이 모두 보상 / 보상은 하루 2번, 그 뒤엔 도와주기만 */
(()=>{'use strict';
const F={sec:90,line:1000,x:800,h:240,
  land:1.7,first:9,gap:[8.5,11],warn:2.4,        // 등장, 첫 큰 공격, 간격, 예고 시간
  reach:470,dmg:.62,blocked:.2,push:70,swipe:[2.2,.5],          // 큰 공격: 닿는 거리, 최대 체력 몇 배, 막았을 때
  stag:3.6,stagMul:1.7,energy:5,                  // 막으면 휘청이는 시간, 그동안 피해, 에너지
  weak:1.5,fin:10,finHold:3.2,finTick:.13,finMul:.62,p2:45};
const $=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const KO={GRASS:'풀',FIRE:'불꽃',WATER:'물',ELECTRIC:'전기',PSYCHIC:'에스퍼',DARK:'악',GHOST:'고스트',FIGHTING:'격투',ROCK:'바위',GROUND:'땅',ICE:'얼음',DRAGON:'드래곤',FAIRY:'페어리',STEEL:'강철',BUG:'벌레',FLYING:'비행',POISON:'독',NORMAL:'노말'};
const LAY=['#e0301e','#f0572a','#c21f3a','#f07a2a'];/* 줄마다 조금씩 다른 빨강 */
let X=null;
/* 작은 도트를 크게 쓰면 네모가 너무 커 보여서, 모서리를 살려 4배로 곱게 (EPX 두 번) */
function epx(im){const w=im.width,h=im.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const s=new Uint32Array(x.getImageData(0,0,w,h).data.buffer),o=new Uint32Array(w*h*4);
  for(let y=0;y<h;y++)for(let i=0;i<w;i++){const p=s[y*w+i],a=y?s[(y-1)*w+i]:p,b=i<w-1?s[y*w+i+1]:p,d=i?s[y*w+i-1]:p,e=y<h-1?s[(y+1)*w+i]:p,q=y*2*w*2+i*2;o[q]=d===a&&d!==e&&a!==b?a:p;o[q+1]=a===b&&a!==d&&b!==e?b:p;o[q+w*2]=e===d&&e!==b&&d!==a?d:p;o[q+w*2+1]=b===e&&b!==a&&e!==d?e:p}
  const k=document.createElement('canvas');k.width=w*2;k.height=h*2;const z=k.getContext('2d'),I=z.createImageData(w*2,h*2);new Uint32Array(I.data.buffer).set(o);z.putImageData(I,0,0);return k}
const big=spr=>{const R={};for(const k in spr){const a=spr[k];if(!a||!a.im)continue;const im=epx(epx(a.im));R[k]={...a,im,w:a.w*4,h:a.h*4,a:a.a?a.a.map(n=>n*4):a.a,bw:(a.bw||a.w)*4}}return R};
function css(){if($('#rdCss'))return;const s=document.createElement('style');s.id='rdCss';s.textContent=`
#bt.raid .btTop{visibility:hidden}#bt.raid #btMini{display:none!important}
#rdTop{position:absolute;z-index:4;left:max(10px,env(safe-area-inset-left));top:max(6px,env(safe-area-inset-top));width:min(58vw,520px);color:#fff2cc;font-family:"Black Han Sans",sans-serif;background:#1a0f0cc4;padding:5px 9px 6px;margin:-3px 0 0 -4px;box-sizing:border-box}
#rdTop .r1{display:flex;align-items:center;gap:8px;font-size:17px;text-shadow:0 2px 0 #120c18}#rdTop .r1 em{margin-left:auto;font-style:normal;font-size:17px}
#rdTop .wk{display:inline-flex;align-items:center;height:22px;padding:0 8px;background:#2a1a10;box-shadow:0 0 0 2px #c9a24a;font-size:13px;color:#ffe27a}
#rdTop .rdHp{position:relative;height:24px;margin-top:5px;background:#1a0f0c;box-shadow:0 0 0 2px #120c18,0 0 0 4px #c9a24a,0 5px 0 3px #0007;overflow:hidden}
#rdTop .rdHp i{position:absolute;inset:0;transform-origin:0 0}#rdTop .rdHp .un{background:#5a1210}#rdTop .rdHp .lg{background:#fff}#rdTop .rdHp .fg::after{content:"";position:absolute;inset:0;background:linear-gradient(#ffffff66 0 22%,#fff0 22% 68%,#0004 68%)}
#rdTop .xn{position:absolute;right:6px;top:0;line-height:24px;font-size:19px;text-shadow:2px 0 #120c18,-2px 0 #120c18,0 2px #120c18,0 -2px #120c18}#rdTop .xn.p{animation:rdP .22s steps(3)}@keyframes rdP{40%{transform:scale(1.45);color:#ffe27a}}
#rdTop .r3{display:flex;gap:12px;margin-top:9px;font-size:14px;white-space:nowrap;text-shadow:0 2px 0 #120c18}#rdTop .r3 b{font-weight:400;color:#ffe27a;font-size:16px}
#rdW{position:absolute;z-index:8;left:0;right:0;top:36%;height:92px;margin-top:-46px;background:#120406e0;overflow:hidden;pointer-events:none;display:grid;place-items:center;animation:rdW .2s steps(4)}@keyframes rdW{0%{transform:scaleY(0)}}
#rdW::before,#rdW::after{content:"";position:absolute;left:0;right:0;height:14px;background:repeating-linear-gradient(-45deg,#e0301e 0 14px,#1a0806 14px 28px);animation:rdS .7s linear infinite}#rdW::before{top:0}#rdW::after{bottom:0;animation-direction:reverse}@keyframes rdS{to{background-position:39.6px 0}}
#rdW b{font:400 40px "Black Han Sans",sans-serif;color:#ff4a34;letter-spacing:.3em;text-indent:.3em;animation:rdB .5s steps(2) infinite}@keyframes rdB{50%{color:#ffd0a8}}#rdW.out{transform:scaleY(0);transition:transform .16s}
#bt.raid .rb.cn{width:84px!important;height:84px!important;background-image:url(ui/bt/skill.png)!important}#bt.raid .rb.cn::after{content:"막기"!important;font-size:15px!important;bottom:-15px!important}
#bt.raid .rb.cn::before{content:"";position:absolute;inset:18px;background:url(ui/kit/ic_shield.webp) center/contain no-repeat;z-index:1}
#bt.raid .rb.cn .cd{display:none}#bt.raid .rb.dmHit{border-radius:50%}#bt.raid .rb.cn.hot{filter:brightness(1.35) drop-shadow(0 0 0 #ffe27a);animation:rdH .36s steps(2) infinite}@keyframes rdH{50%{transform:scale(1.12)}}
#bt.raid .hc.wk::before{content:"약점";position:absolute;left:50%;top:-9px;transform:translateX(-50%);z-index:4;font:12px "Black Han Sans",sans-serif;color:#1a0f08;background:#ffe27a;padding:1px 6px;box-shadow:0 0 0 2px #1a0f08;white-space:nowrap}
#bt.raid .fld .ban{font-size:clamp(20px,5.6vh,30px)!important;top:27%!important}#rdTop .st{color:#1a0f08;background:#ffe27a;padding:1px 9px;text-shadow:none;font-size:15px;visibility:hidden}#rdTop .st.on{visibility:visible;animation:rdB2 .4s steps(2) infinite}
#rdF{position:absolute;z-index:7;left:50%;bottom:max(10px,env(safe-area-inset-bottom));width:350px;height:92px;margin-left:-175px;padding:0 0 8px;border:0;background:url(ui/kit/bt_red.webp) center/100% 100% no-repeat;color:#fff;font:31px "Black Han Sans",sans-serif;text-shadow:0 3px 0 #4a0c06;touch-action:none;user-select:none;-webkit-user-select:none;animation:rdU .22s steps(4)}@keyframes rdU{0%{transform:translateY(40px)}}
#rdF.on{transform:translateY(4px);filter:brightness(1.25)}#rdF i{position:absolute;left:22px;right:22px;bottom:14px;height:8px;background:#3a0a06}#rdF i u{position:absolute;inset:0;background:#ffe27a;transform-origin:0 0}#rdF:not(.on) span{display:inline-block;animation:rdB2 .5s steps(2) infinite}@keyframes rdB2{50%{transform:scale(1.06)}}
#bt.raid.fin .tray,#bt.raid.fin .uls{opacity:0;pointer-events:none}
@media (orientation:portrait){#rdTop{width:calc(100vw - 16px);left:12px}#rdTop .st{position:absolute;left:9px;top:104%}#rdF{bottom:calc(var(--ctlB,230px)*.45)}#bt.raid>.dmBt{top:112px}#bt.raid .fld .x{top:62px}#bt.raid .fld .x.cam{top:104px}}
#btRes .rdB{position:relative;width:100%;height:22px;background:#1a0f0c;box-shadow:0 0 0 2px #120c18,0 0 0 4px #c9a24a}#btRes .rdB i{position:absolute;inset:0;transform-origin:0 0;background:#fff}#btRes .rdB i+i{background:#e0301e}
#btRes .rdN{font:400 42px "Black Han Sans",sans-serif;color:#ffe27a;text-shadow:0 3px 0 #3a1c06;line-height:1}#btRes .rdN small{font-size:17px;color:#fff2cc;margin-right:10px}
#btRes .rdG{display:flex;gap:16px;align-items:center;justify-content:center}#btRes .rdG img{width:58px;image-rendering:pixelated}#btRes .rdG p{text-align:left}`;document.head.append(s)}
const snd=(n,v,r)=>X.SND.play(n,v,r),card=(n,v)=>X.P().play(n,v);
const J=window.JDRaid={F,
  begin(G,x){X=x;css();const r=G.rd,b=G.foe.hero;J.r=r;Object.assign(r,{b,t:0,my:0,tel:null,next:F.first,stag:0,fin:0,fh:0,ft:0,blk:0,n0:Math.ceil(r.hp/F.line),lag:r.hp,show:r.hp,kind:0});
    b.boss=1;b.max=r.max;b.hp=r.hp;b.x=F.x;b.z=b.lz=200;b.u={...b.u,spr:big(b.u.spr),name:b.u.n};b.ult=0;b.ultUsed=1;const w=b.u.spr.walk||b.u.spr.idle,px=Math.max(8,((w.bot||.8)-(w.top||.2))*w.h);b.sz={h:F.h,s:F.h/px,w:150,nat:1};b.born=F.land;b.st='idle';
    G.me.cannon=1e9;G.foe.energy=0;
    const el=$('#bt');el.classList.add('raid');const T=document.createElement('div');T.id='rdTop';T.innerHTML=`<div class="r1"><span>거대 ${r.n}</span><span class="wk">오늘 약점 ${KO[r.weak]||''}</span><em id="rdT"></em></div><div class="rdHp"><i class="un"></i><i class="lg"></i><i class="fg"></i><span class="xn"></span></div><div class="r3"><span>내가 준 피해 <b id="rdM">0</b></span><span>같이 때린 친구 <b>${r.mates}명</b></span><span class="st">지금 공격! 피해 1.7배</span></div>`;el.append(T);
    r.u={t:T.querySelector('#rdT'),un:T.querySelector('.un'),lg:T.querySelector('.lg'),fg:T.querySelector('.fg'),xn:T.querySelector('.xn'),m:T.querySelector('#rdM'),st:T.querySelector('.st'),bar:T.querySelector('.rdHp')};
    const W=document.createElement('div');W.id='rdW';W.innerHTML='<b>경고</b>';el.append(W);r.w=W;snd('dl_warn',.7);const c=$('#btCn');c.onpointerdown=e=>{e.preventDefault();J.block()}},
  /* 막기: 보스가 힘을 모을 때 누르면 됨 */
  block(){const G=X.G(),r=G&&G.rd;if(!r||G.over||r.lockT>r.t)return;if(!r.tel){r.lockT=r.t+.8;X.banner('보스가 힘을 모을 때 눌러요');return}if(r.tel.ok)return;r.tel.ok=1;snd('dl_shield',.5);card('el_slap1',.5);for(const v of G.units)if(!v.dead&&v.side==='me'){v.glow=1.2;v.glowC='#7fd0ff'}},
  hurt(t,d,type){const G=X.G(),r=G.rd;if(G.t<F.land)return 0;if(type===r.weak){d*=F.weak}if(r.stag>0)d*=F.stagMul;d=Math.max(1,Math.round(d));d=Math.min(d,t.hp);r.my+=d;return d},
  unit(v,dt){const r=X.G().rd;v.hurt=Math.max(0,v.hurt-dt);v.flash=Math.max(0,v.flash-dt);v.push=0;v.stop=0;v.x=F.x;v.end=null;v.flash=Math.min(v.flash,.03);v.tint=Math.min(v.tint||0,.03);v.hurt=Math.min(v.hurt,.1);if(!v.dead&&!r.tel&&r.stag<=0&&!r.fin&&X.G().t>3.5){r.sw=(r.sw??1.5)-dt;if(r.sw<=0){r.sw=F.swipe[0];J.swipe()}}if(v.dead)v.dt+=dt;else if(r.stag>0)v.st='idle';else if(r.tel)v.st='charge';else if(v.st!=='attack')v.st='idle'},
  /* 보통 때는 앞줄을 할퀴어서 계속 새 카드를 내보내게 함 */
  swipe(){const G=X.G(),r=G.rd,b=r.b,L=G.units.filter(v=>!v.dead&&v.side==='me'&&!v.hero&&b.x-v.x<330).sort((a,c)=>c.x-a.x).slice(0,3);if(!L.length)return;b.st='attack';b.fi=0;b.ft=0;const ty=b.u.types[0];X.R3.shot(b,L[0],false,ty,.3);G.ev.push({at:G.t+.3,fn:()=>{for(const v of L)if(!v.dead){X.hurt(v,Math.round(v.max*F.swipe[1]*(v.u.role==='tank'?.55:1)),null,false,ty);v.push-=16;X.R3.spark(v,ty,true)}}})},
  strike(){const G=X.G(),r=G.rd,b=r.b,T=r.tel;r.tel=null;b.st='attack';b.fi=0;b.ft=0;const ok=T.ok,one=r.p2&&!T.two,L=G.units.filter(v=>!v.dead&&v.side==='me'&&b.x-v.x<F.reach);
    const sk=b.u.skills[r.kind++%b.u.skills.length],m=L.length?L.reduce((a,v)=>a+v.x,0)/L.length:b.x-200;try{X.R3.skillFx(b,sk,L[0]||null,m,200,true,.45)}catch(e){}
    G.ev.push({at:G.t+.45,fn:()=>{G.shake=Math.max(G.shake,.14);G.hs=.05;snd('k2_boom',.8);for(const v of L){if(v.dead)continue;X.hurt(v,Math.round(v.max*(ok?F.blocked:F.dmg)),null,!ok,sk.t);if(!v.hero||!ok)v.push-=ok?14:F.push;if(ok)X.R3.spark(v,'STEEL',true)}
      if(one&&!b.dead){r.tel={t:F.warn-1.5,two:1};snd('el_charge2',.6);X.banner('한 번 더!')}else if(ok){r.stag=F.stag;const S=G.me;S.energy=Math.min(X.BT.energyCaps[S.elv],S.energy+F.energy);X.banner('막았다!');snd('kh_heavy',.6);card('el_chime3',.5)}else if(L.length)X.banner('막기를 눌러야 해요')}})},
  volley(){const G=X.G(),r=G.rd,b=r.b,L=G.units.filter(v=>!v.dead&&v.side==='me');if(!L.length||b.dead)return;for(let i=0;i<Math.min(2,L.length);i++){const v=L[(r.vi=(r.vi||0)+1)%L.length],ty=v.u.types[0];v.st='attack';v.fi=0;v.ft=0;X.R3.shot(v,{x:b.x-40,z:b.z+(Math.random()-.5)*50},false,ty,.2);
      G.ev.push({at:G.t+.2,fn:()=>{if(b.dead||G.over)return;X.hurt(b,X.dmgOf(v,b,F.finMul,ty),v,false,ty);const R=X.R3;R.fx.push({kind:'spark',x:b.x-30+(Math.random()-.5)*70,z:b.z,y:40+Math.random()*110,t:0,type:ty,big:1})}})}card('el_bpop1',.3)},
  step(dt){const G=X.G(),r=G.rd,b=r.b;r.t+=dt;G.camLock=innerWidth>innerHeight?540:G.t<3.2?F.x-40:null;
    if(!r.landed&&G.t>=F.land+.28){r.landed=1;G.shake=.16;snd('k2_boom',.9);snd('explosion',.5);for(let i=0;i<7;i++)X.R3.fx.push({kind:'dust',x:b.x+(i-3)*34,z:215,t:0,k:2.4});for(const v of G.units)if(v.side==='me')v.air=.45}
    if(r.w&&G.t>2.3){r.w.classList.add('out');const w=r.w;r.w=null;setTimeout(()=>w.remove(),220)}
    if(r.stag>0)r.stag-=dt;
    if(r.tel){r.tel.t+=dt;if(G.auto&&!r.tel.ok&&r.tel.t>(r.tel.two?F.warn-.8:G.demo?1:.7)){if(G.demo){JDDemo.press($('#btCn'));JDDemo.say('힘을 모은다, 막기!',0,1)}J.block()}if(r.tel.t>=F.warn)J.strike()}
    else if(!r.fin&&!b.dead&&r.stag<=0&&G.t>=r.next&&G.t<F.sec-F.fin-3){r.tel={t:0};r.next=G.t+F.warn+F.gap[0]+Math.random()*(F.gap[1]-F.gap[0]);if(!r.p2&&G.t>F.p2){r.p2=1}snd('el_charge2',.6);X.banner('큰 공격이 와요!')}
    /* 마지막 10초: 꾹 눌러 총공격 */
    if(!r.fin&&G.t>=F.sec-F.fin&&!r.tel){r.fin=1;const B=document.createElement('button');B.id='rdF';B.innerHTML='<span>꾹 눌러 총공격!</span><i><u></u></i>';const on=v=>e=>{if(e)e.preventDefault();r.hold=v;B.classList.toggle('on',!!v)};B.onpointerdown=e=>{try{B.setPointerCapture(e.pointerId)}catch(x){}on(1)(e)};B.onpointerup=B.onpointercancel=on(0);B.oncontextmenu=e=>e.preventDefault();r.on=on;r.B=B;$('#bt').append(B);$('#bt').classList.add('fin');card('el_drama3',.8);for(const v of G.units)if(v.side==='me'&&!v.dead){v.glow=2;v.glowC='#ffd54a'}}
    if(r.fin===1){if(G.auto&&!r.hold){r.fa=(r.fa||0)+dt;if(r.fa>.7){if(G.demo){JDDemo.press(r.B);JDDemo.say('끝까지 꾹 누르고 있어요',0,1)}r.on(1)()}}
      if(r.hold){r.fh+=dt;r.ft-=dt;if(r.ft<=0){r.ft=F.finTick;J.volley()}r.B.querySelector('u').style.transform=`scaleX(${1-clamp(r.fh/F.finHold,0,1)})`}
      if(r.fh>=F.finHold||G.t>F.sec-2){r.fin=2;r.B.remove();$('#bt').classList.remove('fin');const h=G.me.hero&&!G.me.hero.dead?G.me.hero:G.units.find(v=>!v.dead&&v.side==='me');
        if(h&&!b.dead){const sk=h.u.ult||h.u.skills[0];if(sk){G.dimK=.4;G.fxDim=.9;try{X.R3.skillFx(h,sk,b,b.x-20,b.z,true,.5)}catch(e){}}G.ev.push({at:G.t+.5,fn:()=>{if(b.dead||G.over)return;G.hs=.13;G.shake=.1;snd('k2_boom',.9);G.ultHit=1;X.hurt(b,X.dmgOf(h,b,6+6*clamp(r.fh/F.finHold,0,1),sk?sk.t:h.u.types[0]),h,true,sk?sk.t:null);G.ultHit=0}})}r.end=G.t+1.7}}
    if(b.dead||r.end&&G.t>=r.end||G.t>=F.sec)J.finish()},
  hud(){const G=X.G(),r=G&&G.rd;if(!r||!r.u)return;const b=r.b;if(b.dead&&G.over){const d=Math.min(.05,(performance.now()/1000-(r.ht||0))||0);b.dt+=d*.62;b.st='faint';if(!r.fl&&b.dt>.35){r.fl=1;snd('k2_boom',.7);G.shake=.12;for(let i=0;i<9;i++)X.R3.fx.push({kind:'dust',x:b.x+(i-4)*36,z:205+i%3*12,t:0,k:2.6})}}const n=Math.ceil(b.hp/F.line),k=b.hp<=0?0:(b.hp-(n-1)*F.line)/F.line,U=r.u,now=performance.now()/1000,dt=Math.min(.1,now-(r.ht||now));r.ht=now;
    if(b.hp<r.ph){r.lt=now}r.ph=b.hp;if(now-(r.lt||0)>.35&&r.lag>b.hp)r.lag=Math.max(b.hp,r.lag-F.line*dt*3);if(r.lag-b.hp>F.line)r.lag=b.hp+F.line;
    U.fg.style.background=LAY[n%LAY.length];U.un.style.background=n>1?LAY[(n-1)%LAY.length]:'#2a100c';U.un.style.filter='brightness(.45)';U.fg.style.transform=`scaleX(${k})`;U.lg.style.transform=`scaleX(${clamp((r.lag-(n-1)*F.line)/F.line,0,1)})`;
    if(r.pn!==n){U.xn.textContent=n?'x'+n:'';if(r.pn){U.xn.classList.remove('p');void U.xn.offsetWidth;U.xn.classList.add('p')}r.pn=n}
    r.sm=(r.sm||0)+(r.my-(r.sm||0))*Math.min(1,dt*9);U.m.textContent=Math.round(r.my-r.sm<2?r.my:r.sm).toLocaleString();U.st.classList.toggle('on',r.stag>0);U.t.textContent=Math.max(0,Math.ceil(F.sec-G.t))+'초';
    {const B=X.R3.base&&X.R3.base.foe;if(B&&B.m)B.m.visible=false;const o=X.R3.objs&&X.R3.objs.get(b);if(o&&o.mat)o.mat.emissiveIntensity=.56}const c=$('#btCn');if(c){c.disabled=false;c.classList.toggle('hot',!!r.tel&&!r.tel.ok)}
    for(const e of document.querySelectorAll('#btHand .hc[data-id]')){const u=G.me.hand.find(q=>q.id===e.dataset.id);e.classList.toggle('wk',!!u&&u.types[0]===r.weak)}},
  /* 바닥 예고: 닿는 자리를 붉게, 차오르면 때림 */
  floor(c,R3){const G=X.G(),r=G&&G.rd;if(!r||!r.tel)return;const b=r.b,k=clamp(r.tel.t/F.warn,0,1),x0=b.x-F.reach,x1=b.x-20,Q=(a,z)=>R3.scr(a,1,z),dr=(a,col)=>{const p=[Q(a,115),Q(x1,115),Q(x1,290),Q(a,290)];c.fillStyle=col;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y));c.closePath();c.fill();return p};
    const ok=r.tel.ok;const p=dr(x0,ok?'rgba(80,170,255,.2)':'rgba(255,50,30,.22)');dr(x1-(x1-x0)*k,ok?'rgba(80,170,255,.3)':'rgba(255,50,30,.38)');c.lineWidth=3;c.strokeStyle=ok?'#9fdcff':Math.floor(r.tel.t*8)%2?'#ffb08a':'#ff4a34';c.beginPath();p.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y));c.closePath();c.stroke()},
  async finish(){const G=X.G(),r=G.rd,b=r.b;if(G.over)return;G.over=true;const win=b.hp<=0;$('#rdF')&&$('#rdF').remove();$('#bt').classList.remove('fin');X.BGM.stop(.35);X.banner(win?'보스를 잡았다!':'시간 끝!');if(win){G.shake=.18;card('el_grand1',.9);card('el_cheer',.4)}
    await new Promise(q=>setTimeout(q,win?1900:1100));if(X.G()!==G)return;snd(win?'el_win':'el_ding1',.8);const a=r.hp/r.max,z=b.hp/r.max;
    $('#btRes').innerHTML=`<div class="box ${win?'win':''}"><div class="rw0"><img src="ui/kit/rb_winged.webp" alt=""><h2>${win?'잡았다!':'잘했어요!'}</h2></div><div class="rdN"><small>내가 준 피해</small><span id="rdN">0</span></div><div class="rdB"><i style="transform:scaleX(${a})"></i><i id="rdZ" style="transform:scaleX(${a});transition:transform 1s .5s"></i></div>
      ${win?`<div class="rdG"><img src="ui/kit/ic_chest.webp" alt=""><p>같이 싸운 친구 ${r.mates+1}명이 함께 잡았어요<br>내 보상 받음 (오늘 1/2)</p></div><p>새로운 거대 보스가 나타났어요</p>`:`<p>남은 체력 ${Math.ceil(z*100)}%. 친구가 잡아도 나도 보상을 받아요</p>`}<div class="act"><button class="gbtn" id="rdA">한 번 더 때리기</button><button class="cbtn" id="btOut">나가기</button></div></div>`;
    $('#btRes').classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>{const e=$('#rdZ');if(e){e.style.transform=`scaleX(${z})`;const w=e.previousElementSibling;w.style.cssText=`transition:transform .7s 1.5s;transform:scaleX(${a})`;requestAnimationFrame(()=>w.style.transform=`scaleX(${z})`)}}));{const t0=performance.now(),go=()=>{const e=$('#rdN');if(!e)return;const k=clamp((performance.now()-t0)/1100,0,1);e.textContent=Math.round(r.my*(1-(1-k)**3)).toLocaleString();if(k<1)setTimeout(go,30)};go()}
    $('#btOut').onclick=()=>X.close();$('#rdA').onclick=()=>{X.close();X.again({...r,hp:win?r.max:b.hp})}}};
})();
