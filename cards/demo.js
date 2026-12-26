/* 자동(시범): 모든 카드 게임이 같이 쓰는 단추·누르는 표시·까닭 한 줄
   12/25 관장님 "다 자동도 가능하게 만들어줘 그걸 봐야 애들도 할듯"
   규칙: 켠 것은 이 화면을 연 동안만 기억. 아이가 손을 대면 바로 직접으로. 까닭은 진짜 판단 그대로 */
(()=>{'use strict';
const T={hold:1800,gap:1300,press:380};
const css=()=>{if(document.getElementById('dmCss'))return;const s=document.createElement('style');s.id='dmCss';s.textContent=`
.dmBt{position:absolute;z-index:7;width:76px;height:44px;padding:0 0 5px!important;margin:0;border:0!important;background:url(ui/kit/bt_gold.webp) center/100% 100% no-repeat!important;box-shadow:none!important;color:#ffe9b8!important;text-shadow:0 2px 0 #1a0f08;font:17px "Black Han Sans",sans-serif!important;white-space:nowrap;cursor:pointer;touch-action:manipulation;min-height:0!important}
.dmBt:active{transform:translateY(2px);filter:brightness(1.12)}.dmBt.on{background-image:url(ui/kit/bt_green.webp)!important;color:#fff!important;text-shadow:0 2px 0 #1c3a10}.dmBt.pop{animation:dmP .22s steps(3)}.dmBt.tip{animation:dmT 1s steps(2) infinite}@keyframes dmP{50%{transform:scale(1.14);filter:brightness(1.5)}}@keyframes dmT{50%{filter:brightness(1.35)}}
.dmSay{position:absolute;z-index:8;left:50%;transform:translateX(-50%);display:flex;align-items:center;max-width:94vw;background:#ffe9a8;color:#1a0f08;font:18px/1.2 "Black Han Sans",sans-serif;white-space:nowrap;box-shadow:0 0 0 2px #1a0f08,0 0 0 4px #c9a24a;pointer-events:none;opacity:0}.dmSay.on{opacity:1;animation:dmS .16s steps(3)}@keyframes dmS{0%{translate:0 8px;opacity:0}}.dmSay b{background:#2f7d3c;color:#fff;font-weight:400;font-size:14px;padding:5px 7px}.dmSay span{padding:4px 11px}
.dmHit{outline:3px solid #ffe27a!important;outline-offset:2px;filter:brightness(1.35)!important}
.dmF{position:fixed;z-index:99;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:4px solid #fff;background:#ffe27a55;box-shadow:0 0 0 3px #1a0f08;pointer-events:none}.dmF.go{animation:dmF .42s ease-out both}@keyframes dmF{0%{transform:scale(1.7);opacity:0}45%{transform:scale(.8);opacity:1}100%{transform:scale(1.05);opacity:0}}`;document.head.append(s)};
const D={on:false,T,at:0,cur:null,
  /* o: {get(), set(v), sfx(), rank, say(글) 따로 쓰는 게임} */
  mount(root,o){css();const b=document.createElement('button');b.className='dmBt';b.type='button';root.append(b);const s=document.createElement('div');s.className='dmSay';s.innerHTML='<b>자동</b><span></span>';root.append(s);
    const c=D.cur={root,b,s,o,ask:0};D.at=0;let n=9;try{n=+localStorage.jd_dm_tip||0}catch(e){}
    if(n<3){b.classList.add('tip');try{localStorage.jd_dm_tip=n+1}catch(e){}setTimeout(()=>{if(D.cur===c&&!o.get()&&!c.ask&&!c.used)D.say('자동을 누르면 하는 법을 보여 줘요',2600,1)},2600)}
    b.onclick=e=>{e.stopPropagation();c.used=1;b.classList.remove('tip');if(!o.get()&&o.rank&&!c.ask){c.ask=1;setTimeout(()=>{c.ask=0;D.paint()},3200);D.say('이겨도 점수는 안 올라요. 켤까요?',3200,1);D.paint();return}c.ask=0;D.set(!o.get(),1)};
    if(D.on&&!o.rank)o.set(true);D.paint();return b},
  set(v,by){const c=D.cur;if(!c)return;if(!!c.o.get()===!!v)return;if(!c.o.rank)D.on=!!v;c.o.set(!!v);c.b.classList.remove('pop');void c.b.offsetWidth;c.b.classList.add('pop');D.paint();D.lift();c.o.sfx&&c.o.sfx(v?'el_ding1':'el_bpop1');D.say(v?'화면을 누르면 직접 할 수 있어요':by?'이제 직접 해 봐요':'직접 하는 중',1500,1)},
  /* 아이가 진짜로 손을 댔을 때 */
  hand(){const c=D.cur;if(c&&c.o.get())D.set(false)},
  paint(){const c=D.cur;if(!c)return;const v=!!c.o.get();c.b.classList.toggle('on',v);c.b.textContent=c.ask?'켜기':v?'자동 중':'자동';c.b.setAttribute('aria-pressed',v)},
  say(t,ms,now){const c=D.cur;if(!c||!t)return false;const n=performance.now();if(!now&&n<D.at){if(!c.lock)c.s.classList.remove('on');return false}c.lock=!!now;/* 지금 행동과 다른 옛 까닭은 바로 지움 */D.at=n+(now?ms||T.gap:T.gap);if(c.o.say){c.o.say(t,ms||T.hold);return true}c.s.lastChild.textContent=t;c.s.classList.remove('on');void c.s.offsetWidth;c.s.classList.add('on');clearTimeout(c.tm);c.tm=setTimeout(()=>c.s.classList.remove('on'),ms||T.hold);return true},
  /* 단추가 눌리는 표시 */
  press(el){if(!el)return;const r=el.getBoundingClientRect();if(!r.width)return;el.classList.add('dmHit');setTimeout(()=>el.classList.remove('dmHit'),T.press);D.spot(r.left+r.width/2,r.top+r.height/2)},
  spot(x,y){const c=D.cur;if(!c)return;const f=document.createElement('div');f.className='dmF go';f.style.left=x+'px';f.style.top=y+'px';c.root.append(f);setTimeout(()=>f.remove(),440)},
  /* 꾹 누르고 긋는 손가락 */
  drag(x,y){const c=D.cur;if(!c)return;if(!c.f){c.f=document.createElement('div');c.f.className='dmF';c.root.append(c.f)}c.f.style.left=x+'px';c.f.style.top=y+'px'},
  lift(){const c=D.cur;if(c&&c.f){c.f.remove();c.f=null}},
  off(){const c=D.cur;if(c){clearTimeout(c.tm);D.lift()}D.cur=null}};
for(const k of ['bt_gold','bt_green'])new Image().src='ui/kit/'+k+'.webp';
window.JDDemo=D})();
