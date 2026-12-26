/* 처음 한 번 크게, 작게 해 보기 (2026-12-26). 종호 님: "확대 축소 튜토리얼 처음에 무조건 시켜주고"
   원정대·보스전·오토배틀·축구가 같이 씀. 해 볼 때까지 게임이 멈춰 있음. 숫자는 T 에서만. 손 그림은 제미나이 */
window.JDZTut=(()=>{const T={wait:1.3,big:1.25,small:.85,help:5,bye:1.7},KEY='jd_zoom_tut',Z=window.JDZoom;let t=0,E=null,s=0,z0=1,h=0,old=null,done=false,mouse=false;
try{done=localStorage.getItem(KEY)==='1'}catch(e){}
const TX=[['두 손가락을 벌려 보세요','화면이 커져요','마우스 바퀴를 위로 굴려 보세요'],['이제 오므려 보세요','화면이 작아져요','이제 바퀴를 아래로 굴려 보세요'],['잘했어요!','게임하다가 언제든 바꿀 수 있어요','잘했어요!']];
function css(){if(document.getElementById('zt6'))return;const c=document.createElement('style');c.id='zt6';c.textContent=`
#zT{position:absolute;inset:0;z-index:70;--u:min(calc(100vw/844),calc(100dvh/390));touch-action:none;user-select:none;-webkit-user-select:none;font-family:"Black Han Sans",sans-serif;background:linear-gradient(#0c0806c0,#0c080638 38%,#0c080638 62%,#0c0806b0)}
#zT .p{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + var(--u)*16);transform:translateX(-50%);width:calc(var(--u)*430);height:calc(var(--u)*98);box-sizing:border-box;padding:calc(var(--u)*17) calc(var(--u)*34) 0;text-align:center;background:url(ui/h26/quest.webp) center/100% 100% no-repeat;color:#fff3d8;text-shadow:0 1px 1px #120a05,0 0 2px #120a05cc}
#zT .p b{display:block;font:400 calc(var(--u)*28)/calc(var(--u)*36) "Black Han Sans",sans-serif}#zT .p small{display:block;font:400 calc(var(--u)*16)/calc(var(--u)*24) "Black Han Sans",sans-serif;color:#ffd98a}
#zT .h{position:absolute;left:50%;top:44%;width:calc(var(--u)*100);height:calc(var(--u)*160);margin-left:calc(var(--u)*-41);background:url(ui/h26/hand.webp) center/100% 100% no-repeat;pointer-events:none}
#zT.s0 .h{animation:ztL 1.5s cubic-bezier(.3,.1,.3,1) infinite}#zT.s0 .h.r{animation-name:ztR}#zT.s1 .h{animation:ztL 1.5s cubic-bezier(.3,.1,.3,1) infinite reverse}#zT.s1 .h.r{animation-name:ztR}
@keyframes ztL{0%,12%{transform:translateX(calc(var(--u)*-52)) scaleX(-1) rotate(14deg)}80%,100%{transform:translateX(calc(var(--u)*-190)) scaleX(-1) rotate(14deg)}}@keyframes ztR{0%,12%{transform:translateX(calc(var(--u)*34)) rotate(14deg)}80%,100%{transform:translateX(calc(var(--u)*172)) rotate(14deg)}}
#zT.tch .h{opacity:.28}#zT.ms .h,#zT.s2 .h,#zT.s2 .k{display:none}
#zT .g{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + var(--u)*118);transform:translateX(-50%);width:calc(var(--u)*300);height:calc(var(--u)*22);background:url(ui/h26/energy.webp) center/100% 100% no-repeat;padding:calc(var(--u)*6) calc(var(--u)*12);box-sizing:border-box}#zT .g i{display:block;height:100%;width:0;background:url(ui/h26/fy.webp) center/100% 100%}#zT.s2 .g{display:none}
#zT button.k.k{position:absolute;right:calc(env(safe-area-inset-right,0px) + var(--u)*24);bottom:calc(env(safe-area-inset-bottom,0px) + var(--u)*20);width:calc(var(--u)*118);height:calc(var(--u)*60);border:0;padding:0;background:url(ui/h26/btn.webp) center/100% 100% no-repeat!important;font:400 calc(var(--u)*21)/1 "Black Han Sans",sans-serif!important;color:#f6dfae;text-shadow:0 -1px 0 #160b04,0 1px 0 #ffd9a02e;cursor:pointer}#zT .k:active{transform:translateY(2px);filter:brightness(1.15)}#zT button.k.k[hidden]{display:none}:has(>#zT)>.dmSay{opacity:0!important}`;document.head.append(c)}
const snd=(n,v)=>{try{window.JDBattle&&JDBattle._snd(n,v)}catch(e){}};
function paint(){E.className='s'+s+(mouse?' ms':'');const x=TX[s];E.b.textContent=mouse?x[2]:x[0];E.m.textContent=x[1];E.k.textContent=s?'작게':'크게'}
function start(root){const r=document.querySelector(root);if(!r)return;css();mouse=!matchMedia('(any-pointer:coarse)').matches;E=document.createElement('div');E.id='zT';E.setAttribute('role','dialog');E.setAttribute('aria-label','화면 크게 작게 해 보기');E.innerHTML='<div class="h l"></div><div class="h r"></div><div class="p"><b aria-live="polite"></b><small></small></div><div class="g"><i></i></div><button class="k" type="button" hidden></button>';E.b=E.querySelector('b');E.m=E.querySelector('small');E.k=E.querySelector('.k');E.i=E.querySelector('.g i');
  old=Z.last;z0=Z.z;Z.set(1);s=0;h=0;paint();r.append(E);Z.bind(E,{skip:'button'});E.k.onclick=()=>{Z.set(s?Math.min(Z.z,1)/1.2:Math.max(Z.z,1)*1.3);snd('el_bpop1',.5)};
  for(const n of ['pointerdown','pointerup','pointercancel'])E.addEventListener(n,e=>{if(e.pointerType==='touch'){mouse=false;E.classList.toggle('tch',n==='pointerdown')}},true);snd('el_bpop1',.5)}
function stop(){if(!E)return;E.remove();E=null;if(old)Z.last=old;Z.set(z0)}
/* 매 장면 부름. 하는 동안은 0을 돌려줘 게임이 멈춤 */
function step(dt,root,ok){if(done&&!E||!Z)return dt;if(!E){if(!ok)return dt;t+=dt;if(t<T.wait)return dt;t=0;start(root);return E?0:dt}
  if(!E.isConnected){stop();return dt}h+=dt;if(s<2){E.i.style.width=Math.max(0,Math.min(1,s?(1.2-Z.z)/(1.2-T.small):(Z.z-1)/(T.big-1)))*100+'%';if(h>T.help)E.k.hidden=false;if(s?Z.z<=T.small:Z.z>=T.big){s++;h=0;E.k.hidden=true;paint();snd('el_ding1',.5);if(s===2){done=true;try{localStorage.setItem(KEY,'1')}catch(e){}}}}
  else if(h>T.bye){stop();return dt}return 0}
return{step,T,get on(){return !!E},/* 아직 안 배웠거나 배우는 중: 이때는 순위전 기록을 시작하지 않음 */get need(){return !!Z&&(!done||!!E)},get s(){return E?s:-1},again(){done=false;t=0}}})();
