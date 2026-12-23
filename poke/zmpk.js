/* ZMPK — 제미타 포켓몬 게임 공용: poke(포켓몬 어드벤처)의 기술 833개 · 포켓몬별 배우는 기술 · 기술 그림(vfx) 237종 · 고르게 나오는 포켓몬
   © 2026 유종호 (용인대 정도 태권도 2관). All rights reserved.
   쓰는 법 (게임 안에서):
     await ZMPK.load()
     ZMPK.movesOf(25)            → 피카츄가 배우는 공격 기술 [{id,n,t,p,k,kd}] (위력 순)
     ZMPK.tiers(25, 4)           → 위력 순으로 4단계로 나눈 기술 묶음
     ZMPK.fx('thunderbolt', ax, ay, bx, by, {onhit, scale})  → 화면 좌표 a→b 로 기술 이펙트 (맞는 순간 onhit)
     ZMPK.pick(list, n, key)     → 최근에 나온 것 빼고 고르게 n개 (포켓몬이 계속 비슷하게 나오지 않게)
*/
(function(){
'use strict';
const HB = 'https://yujongho0714.github.io/attack/poke/';
const TYC = { NORMAL:'#d8d0b8', FIRE:'#ff6a20', WATER:'#3aa0ff', ELECTRIC:'#ffd23f', GRASS:'#5ad04a', ICE:'#8ff0ff', FIGHTING:'#e0503a', POISON:'#b050e0',
  GROUND:'#d8a850', FLYING:'#a8c0ff', PSYCHIC:'#ff60b0', BUG:'#a8c020', ROCK:'#c0a060', GHOST:'#8060c0', DRAGON:'#8050ff', DARK:'#604838', STEEL:'#b8c8d8', FAIRY:'#ffa0d8' };
const TYK = { 노말:'NORMAL', 불꽃:'FIRE', 물:'WATER', 전기:'ELECTRIC', 풀:'GRASS', 얼음:'ICE', 격투:'FIGHTING', 독:'POISON', 땅:'GROUND', 비행:'FLYING', 에스퍼:'PSYCHIC', 벌레:'BUG', 바위:'ROCK', 고스트:'GHOST', 드래곤:'DRAGON', 악:'DARK', 강철:'STEEL', 페어리:'FAIRY' };
let MV = null, LN = null, MAP = null, DEX = null, FXM = null, ready = null;
const pad4 = d => String(d).padStart(4, '0');
const j = u => fetch(HB + u).then(r => r.ok ? r.json() : null).catch(() => null);
function addScript(src){ return new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(true); s.onerror = () => ok(false); document.head.appendChild(s); }); }
function load(){
  if (ready) return ready;
  ready = (async () => {
    const [m, l, z, d, fm] = await Promise.all([j('rzmoves.json'), j('rzlearn.json'), j('rzmap.json'), j('rzdex.json'), j('fxmap.json')]);
    /* 12/16 관장님 요청: 제미타에서는 기술 그림(번개 · 독 구슬 · 불줄기 · 잎 · 디지털 테이머즈 신화 그림)을 전부 뺐어요. 맞는 처리만 해요.
       기술 연출 엔진(pkfx)을 안 불러오고, 그 자리에 그림 없는 대역만 둬요. 되돌리려면 이 두 줄을 예전처럼 (addScript pkfx · myPre) */
    if (!window.PKFX) window.PKFX = { busy: 0, off: true, run(id, ax, ay, bx, by, o){ const d = Math.hypot((bx || 0) - (ax || 0), (by || 0) - (ay || 0)); if (o && o.onhit) setTimeout(() => { try { o.onhit(); } catch(e){} }, Math.min(320, 80 + d * .5)); return Promise.resolve(); } };
    MV = m || {}; LN = (l && l.l) || {}; MAP = z || {}; DEX = d || {}; FXM = fm || {};
    return true;
  })();
  return ready;
}
const dexOf = x => { const s = String(x || ''); const m = s.match(/(\d{1,4})/); return m ? +m[1] : 0; };
function nameOf(dex){ return MAP && MAP[pad4(dex)] || ''; }
function typesOf(dex){ const n = nameOf(dex), r = DEX && DEX[n]; return (r && r[2]) || ['NORMAL']; }
function koOf(dex){ const n = nameOf(dex), r = DEX && DEX[n]; return (r && r[1]) || ''; }
const atk = (id, o) => o && o.p > 0 && o.c !== 2 && !/selfBuff|heal|utility|field/.test(o.kd || '');
function mvObj(id){ const o = MV[id]; return o ? { id, n: o.n, t: o.t, p: o.p, k: o.k, kd: o.kd, c: o.c } : null; }
/** 이 포켓몬이 배우는 공격 기술 (레벨업 + 기술머신 · 없으면 같은 타입 기술로 채움) */
function movesOf(x, min){
  if (!MV) return [];
  const dex = typeof x === 'number' ? x : dexOf(x), nm = nameOf(dex), out = new Map();
  const L = LN[nm] || [];
  for (let i = 1; i < L.length; i += 2){ const id = L[i]; if (atk(id, MV[id])) out.set(id, mvObj(id)); }
  const r = DEX[nm]; if (r && r[5]) r[5].forEach(u => { const id = String(u).toLowerCase(); if (atk(id, MV[id])) out.set(id, mvObj(id)); });
  const ty = typesOf(dex);
  if (out.size < (min || 8)){   // 기술이 적으면 같은 타입의 공격 기술을 더 넣어요
    const pool = Object.keys(MV).filter(id => atk(id, MV[id]) && ty.includes(MV[id].t) && !out.has(id));
    pool.sort(() => Math.random() - .5).slice(0, (min || 8) - out.size).forEach(id => out.set(id, mvObj(id)));
  }
  return [...out.values()].sort((a, b) => a.p - b.p);
}
/** 게임 모델 meta.moves 모양({id,name,type})으로: 이 포켓몬이 배우는 공격 기술 중 n개 (판마다 달라요) */
function mvList(x, n){ const L = movesOf(x, 6); if (!L.length) return []; const sh = L.slice().sort(() => Math.random() - .5).slice(0, n || 8);
  return sh.sort((a, b) => a.p - b.p).map(m => ({ id: m.id, name: m.n, type: m.t, power: m.p })); }
/** 한국어 기술 이름 → id */
function idByName(nm){ if (!MV) return ''; for (const k in MV) if (MV[k].n === nm) return k; return ''; }
/** 위력 순으로 n단계 (0 = 약한 기술 … n-1 = 필살기) */
function tiers(x, n){
  n = n || 4; const L = movesOf(x, n * 3); const T = Array.from({ length: n }, () => []);
  L.forEach((m, i) => T[Math.min(n - 1, Math.floor(i * n / Math.max(1, L.length)))].push(m));
  for (let i = 0; i < n; i++) if (!T[i].length) T[i] = (T[i - 1] || T[i + 1] || [{ id: 'tackle', n: '몸통박치기', t: 'NORMAL', p: 40, k: 'melee', kd: 'strike' }]).slice();
  return T;
}
/** 최근에 나온 것을 빼고 고르게 (key 마다 따로 기억, 최근 120개) */
const DIGI = [20003,20005,20007,20013,20014,20015,20023,20029,20035,20041,20042,20050,20051,20055,20067,20069,20080,20082,20085,20087,20089,20091,20104,20105,20117,20120,20121,20123,20131,20132,20138,20151,20152,20155,20156,20158,20159,20161,20164,20167,20168,20170,20189,20192,20194,20201,20203,20205,20218,20224,20227,20233,20253,20257,20299,20300,20305,20338,20349,20350,20355,20365,20380,20471,20475,20524,20576,20581,20658,20806,20836,20837];  /* 유명하고 멋진 디지몬 */
const FAMOUS = [1,2,3,4,5,6,7,8,9,25,26,172,133,134,135,136,196,197,470,471,700,94,143,149,130,131,150,151,59,65,68,76,95,123,132,39,54,144,145,146,154,157,160,248,249,250,251,212,214,243,244,245,254,257,260,282,359,373,376,380,381,382,383,384,385,386,389,392,395,445,447,448,461,464,466,467,468,473,475,483,484,487,491,493,497,500,503,571,635,637,643,644,646,652,655,658,681,706,716,717,718,724,727,730,778,791,792,800,802,807,812,815,818,823,849,887,888,889,890,908,911,914,936,937,959,998,1007,1008];
function pick(list, n, key){
  const big = list.length > 150;
  if (big && Math.random() < 0.8){ const L = list.filter(x => FAMOUS.includes(+x)); if (L.length >= n + 4) list = L; }  /* 유명하고 멋진 포켓몬이 훨씬 자주 */
  key = 'zmpk_seen_' + (key || 'poke'); let seen = [];
  try { seen = JSON.parse(localStorage.getItem(key) || '[]'); } catch(e){}
  const S = new Set(seen), fresh = list.filter(x => !S.has(String(x))), old = list.filter(x => S.has(String(x)));
  const sh = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const out = sh(fresh).slice(0, n); if (out.length < n) out.push(...sh(old).slice(0, n - out.length));
  seen = seen.filter(x => !out.map(String).includes(x)).concat(out.map(String)).slice(-Math.max(120, n * 4));
  try { localStorage.setItem(key, JSON.stringify(seen)); } catch(e){}
  if (big && MAP){ const D = DIGI.filter(x => MAP[pad4(x)] && !out.includes(x)).sort(() => Math.random() - .5);
    for (let i = 0; i < out.length && D.length; i++) if (Math.random() < 0.35) out[i] = D.pop(); }  /* 디지몬도 섞여 나와요 */
  return out;
}
// ---------- 화면 위 기술 이펙트 (poke 기술 그림 · Empress 안 씀) ----------
let CV = null, CX = null, LIVE = [], raf = 0, last = 0, FL = [];
function canvas(){
  if (CV && CV.isConnected) return CX;
  CV = document.createElement('canvas'); CV.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40';
  document.body.appendChild(CV); CX = CV.getContext('2d'); return CX;
}
function loop(t){
  raf = 0; const dt = Math.min(.05, last ? (t - last) / 1000 : .016); last = t;
  const dpr = 1, W = innerWidth, H = innerHeight;
  if (CV.width !== Math.round(W * dpr) || CV.height !== Math.round(H * dpr)){ CV.width = Math.round(W * dpr); CV.height = Math.round(H * dpr); }
  CX.setTransform(dpr, 0, 0, dpr, 0, 0); CX.clearRect(0, 0, W, H);
  for (let i = LIVE.length - 1; i >= 0; i--){ const f = LIVE[i];
    try { f.I.step(dt); f.I.draw(CX); } catch(e){ f.I = { done: true }; }
    f.age += dt; if (f.I.done || f.age > 4) LIVE.splice(i, 1); }
  for (let i = FL.length - 1; i >= 0; i--){ const f = FL[i]; f.t += dt; const a = Math.max(0, 1 - f.t / f.d);
    if (f.k === 'flash'){ CX.globalAlpha = a * f.a; CX.fillStyle = f.c; CX.fillRect(0, 0, W, H); }
    else if (f.k === 'ring'){ CX.globalAlpha = a; CX.strokeStyle = f.c; CX.lineWidth = 10 * a + 2; CX.beginPath(); CX.arc(f.x, f.y, f.r0 + f.t * f.v, 0, 7); CX.stroke(); }
    else if (f.k === 'spark'){ CX.globalAlpha = a; CX.fillStyle = f.c; f.p.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; CX.fillRect(p.x - 3, p.y - 3, 6, 6); }); }
    CX.globalAlpha = 1; if (f.t >= f.d) FL.splice(i, 1); }
  myDraw(CX, dt); arDraw(CX, dt); maDraw(CX, dt); dpDraw(CX, dt);
  if (LIVE.length || FL.length || MYL || MYA.length || ARA.length || DP.length) raf = requestAnimationFrame(loop); else { last = 0; CX.clearRect(0, 0, W, H); }
}
function kick(){ canvas(); if (!raf) raf = requestAnimationFrame(loop); }
/** (12/3) 충격파 · 번쩍임 · 불똥은 화면을 가리고 렉이 걸려서 안 써요 — poke 기술 그림만 */
function impact(){}
// ---------- (12/4) 신화 기술 이펙트 (디지털 테이머즈) — 강한 기술(위력 100+)이 맞을 때만 · 한 번에 하나 · 1.5초 간격 · 그림이 아직 안 왔으면 건너뜀 (렉 방지) ----------
const MYT = {"FIRE":[["fire1",21],["fire2",22],["fire3",19],["fire4",14],["fire5",11],["fire6",41],["fire7",6],["fire8",32]],"WATER":[["water1",41],["water2",22],["water3",11],["water4",9],["water5",9],["water6",26],["water7",24]],"ELECTRIC":[["elec1",7],["elec2",7],["elec3",7],["elec4",7],["elec5",15],["elec6",6],["elec7",31],["elec8",24]],"ICE":[["ice1",7],["ice2",16],["ice3",21],["ice4",13],["ice5",10]],"GRASS":[["grass1",24],["grass2",9],["grass3",13],["grass4",32],["grass5",24],["grass6",17]],"ROCK":[["rock1",20],["rock2",8],["rock3",14]],"GROUND":[["ground1",22],["ground2",12],["ground3",10]],"DARK":[["dark1",34],["dark2",31],["dark3",13],["dark4",9],["dark5",10],["dark6",14]],"GHOST":[["ghost1",13],["ghost2",41],["ghost3",13],["ghost4",21],["ghost5",15]],"PSYCHIC":[["psy1",37],["psy2",32],["psy3",13],["psy4",24],["psy5",26]],"FAIRY":[["fairy1",11],["fairy2",9],["fairy3",15],["fairy4",6],["fairy5",20],["fairy6",18]],"FLYING":[["fly1",20],["fly2",22],["fly3",13],["fly4",17],["fly5",23]],"NORMAL":[["normal1",9],["normal2",49],["normal3",12],["normal4",37],["normal5",6]],"FIGHTING":[["fight1",10],["fight2",10],["fight3",6],["fight4",8]],"DRAGON":[["dragon1",9],["dragon2",32],["dragon3",10],["dragon4",15],["dragon5",24]],"POISON":[["poison1",13],["poison2",9],["poison3",9],["poison4",20]],"STEEL":[["steel1",28],["steel2",18],["steel3",11],["steel4",24]],"BUG":[["bug1",8],["bug2",11],["bug3",7]]};
const MYI = {}; let MYL = null, MYT0 = 0;
function myImg(k){ if (MYI[k]) return MYI[k]; const i = new Image(); i.decoding = 'async'; i.src = HB + 'ui/fx2/my_' + k + '.webp'; MYI[k] = i; return i; }
function myPick(t){ const L = MYT[t] || MYT.NORMAL, ok = L.filter(e => MYI[e[0]] && MYI[e[0]].complete && MYI[e[0]].naturalWidth); const A = ok.length ? ok : L; return A[Math.random() * A.length | 0]; }
// 게임이 시작되면 타입마다 하나씩만 미리 받아 둬요 (처음 맞을 때 멈칫하지 않게 · 약한 태블릿 메모리 아끼게 18장만)
function myPre(types){ try { (types || Object.keys(MYT)).forEach(t => { const L = MYT[t]; if (L && !L.some(e => MYI[e[0]])) myImg(L[Math.random() * L.length | 0][0]); }); } catch(e){} }
function myth(t, x, y, big){ return false; /* 12/16 신화 기술 그림도 뺌 */
  const now = performance.now(); if (MYL || now - MYT0 < 1500) return false;
  const [k, n] = myPick(t), im = myImg(k); if (!(im.complete && im.naturalWidth)) return false;
  MYT0 = now; const S = Math.max(160, Math.min(420, Math.min(innerWidth, innerHeight) * (big ? .62 : .5)));
  MYL = { im, n, x, y, S, t: 0 }; kick(); return true;
}
const DM={"ice":{"n":"얼음 결정","h":80,"c":[[0,54],[58,49],[111,52],[167,52],[223,55],[282,52],[338,53],[395,46],[445,53],[502,52],[558,59],[621,50]]},"shade":{"n":"그림자 칼날","h":80,"c":[[0,57],[61,54],[119,56],[179,56],[239,54],[297,57],[358,56],[418,52],[474,54],[532,55],[591,63],[658,57]]},"star":{"n":"별자리","h":81,"c":[[0,53],[57,40],[101,51],[156,51],[211,54],[269,50],[323,51],[378,49],[431,49],[484,51],[539,66],[609,62]]},"blood":{"n":"핏빛 달","h":81,"c":[[0,60],[64,56],[124,60],[188,57],[249,55],[308,59],[371,56],[431,56],[491,56],[551,58],[613,70],[687,64]]},"gold":{"n":"황금 보석","h":86,"c":[[0,57],[61,36],[101,55],[160,55],[219,59],[282,55],[341,55],[400,55],[459,54],[517,55],[576,75],[655,71]]},"shard":{"n":"얼음 파편","h":83,"c":[[0,67],[71,33],[108,63],[175,52],[231,58],[293,55],[352,55],[411,54],[469,53],[526,51],[581,75],[660,67]]},"moon":{"n":"달빛 칼날","h":82,"c":[[0,70],[74,71],[149,72],[225,75],[304,72],[380,72],[456,72],[532,71],[607,72],[683,72],[759,67],[830,71]]},"sun":{"n":"햇빛 칼날","h":83,"c":[[0,70],[74,70],[148,70],[222,75],[301,70],[375,73],[452,77],[533,71],[608,69],[681,77],[762,72],[838,58]]},"inkth":{"n":"붓 번개","h":80,"c":[[0,37],[41,35],[80,37],[121,36],[161,34],[199,36],[239,34],[277,34],[315,32],[351,35],[390,45],[439,37]]},"spring":{"n":"봄 벚꽃","h":91,"c":[[0,68],[72,66],[142,64],[210,57],[271,57],[332,58],[394,61],[459,52],[515,53],[572,59],[635,71],[710,64]]},"summer":{"n":"여름 바다","h":82,"c":[[0,72],[76,49],[129,53],[186,55],[245,58],[307,60],[371,72],[447,49],[500,57],[561,61],[626,66],[696,59]]},"autumn":{"n":"가을 단풍","h":80,"c":[[0,64],[68,58],[130,58],[192,55],[251,53],[308,56],[368,55],[427,50],[481,54],[539,56],[599,59],[662,54]]},"winter":{"n":"겨울 눈","h":81,"c":[[0,49],[53,25],[82,55],[141,51],[196,50],[250,53],[307,50],[361,47],[412,49],[465,52],[521,67],[592,53]]},"thunder":{"n":"번개","h":80,"c":[[0,40],[44,36],[84,36],[124,36],[164,38],[206,36],[246,36],[286,31],[321,37],[362,38],[404,43],[451,40]]},"poison":{"n":"독","h":85,"c":[[0,48],[52,40],[96,41],[141,41],[186,45],[235,41],[280,41],[325,41],[370,42],[416,45],[465,56],[525,50]]},"galaxy":{"n":"별빛","h":83,"c":[[0,69],[73,57],[134,60],[198,63],[265,115],[384,32],[420,60],[484,60],[548,73],[625,47],[676,73],[753,67]]}};
/* 포켓 나이츠 대미지 스킨 (knights/dmg) — 숫자를 그림 글자로. 타입마다 스킨, 치명타는 금색 */
const DSKB = 'https://yujongho0714.github.io/attack/knights/dmg/', DSI = {};
const dsImg = k => DSI[k] || (DSI[k] = Object.assign(new Image(), { src: DSKB + k + '.webp' }));
const DSTY = { FIRE: 'sun', WATER: 'ice', ICE: 'winter', ELECTRIC: 'thunder', GRASS: 'spring', POISON: 'poison', DARK: 'shade', GHOST: 'moon', PSYCHIC: 'galaxy', DRAGON: 'blood', FAIRY: 'star', STEEL: 'shard', FIGHTING: 'autumn', BUG: 'summer', ROCK: 'autumn', GROUND: 'autumn', FLYING: 'ice', NORMAL: 'star' };
function dsFmt(v){ v = Math.round(v); const e = Math.floor(v / 1e8), m = Math.floor(v % 1e8 / 1e4), r = v % 1e4; const o = []; if (e) o.push(String(e), '억'); if (m) o.push(String(m), '만'); if (!o.length) o.push(String(r)); return o.join('').split(''); }  /* 만 단위 아래는 잘라서 짧게 */
function dsDraw(g, sk, v, x, y, h){ const M = DM[sk], I = dsImg(sk); if (!M || !I.complete || !I.naturalWidth) return false; const L = dsFmt(v), k = h / M.h; let w = 0;
  const cs = L.map(c => { const cc = M.c[c === '만' ? 10 : c === '억' ? 11 : +c]; w += cc[1] * k - 6 * k; return cc; }); let cx = x - w / 2;
  for (const cc of cs){ g.drawImage(I, cc[0], 0, cc[1], M.h, cx, y - h / 2, cc[1] * k, h); cx += cc[1] * k - 6 * k; } return true; }
let DP = [];
function dsPre(){ Object.keys(DM).forEach(dsImg); artPre(); }
function dmgPop(x, y, v, o){ o = o || {}; const sk = o.skin || (o.crit ? 'gold' : (DSTY[o.type] || 'star')); dsImg(sk);
  const h = (o.h || Math.max(30, Math.min(74, Math.min(innerWidth, innerHeight) * .085))) * (o.crit ? 1.35 : 1) * (v >= 1e8 ? 1.25 : v >= 1e7 ? 1.1 : 1);
  DP.push({ x, y, v, sk, h, t: 0, life: o.life || 1.05, crit: !!o.crit, dx: (Math.random() - .5) * 30 }); if (o.crit) art('crit', x, y, h * 3.4, { dur: .55, rot: Math.random() * 6.28, grow: .2 }); if (DP.length > 28) DP.shift(); kick(); return true; }
function dpDraw(c, dt){ for (let i = DP.length - 1; i >= 0; i--){ const f = DP[i]; f.t += dt; const u = f.t / f.life; if (u >= 1){ DP.splice(i, 1); continue; }
  const sc = u < .1 ? .5 + u / .1 * .8 : 1.3 - .3 * Math.min(1, (u - .1) / .15), a = u > .65 ? (1 - u) / .35 : 1, x = f.x + f.dx * u, y = f.y - 46 * u;
  c.save(); c.globalAlpha = a; if (f.crit){ c.shadowColor = '#ffcf3a'; c.shadowBlur = 16; }
  if (!dsDraw(c, f.sk, f.v, x, y, f.h * sc)){ c.font = '900 ' + Math.round(f.h * .7 * sc) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = '#000'; const t = big(f.v); c.strokeText(t, x, y); c.fillStyle = f.crit ? '#ffd23f' : '#fff'; c.fillText(t, x, y); }
  c.restore(); } }
/* 보스 고르기: k 번째 보스일수록 더 센 유명 포켓몬 · 디지몬 (약한 애 → 전설 · 궁극체) */
function bossFor(k, key){ try { if (!DEX || !MAP) return 0; const C = FAMOUS.concat(DIGI).map(d => { const nm = MAP[pad4(d)], r = nm && DEX[nm]; return r ? { d, b: (r[3] || []).reduce((a, c) => a + c, 0) } : null; }).filter(o => o && o.b >= 380).sort((a, b) => a.b - b.b);
  const n = C.length; if (!n) return 0; const lo = Math.max(0, Math.min(n - 6, Math.floor(n * Math.min(.9, .3 + (k || 0) * .14)))), W = C.slice(lo, Math.min(n, lo + Math.max(6, Math.ceil(n * .16))));
  return +pick(W.map(o => o.d), 1, key || 'boss')[0] || W[0].d; } catch(e){ return 0; } }
/* 공용 효과 그림 (zem/fx): dmax 다이맥스 · crit 치명타 · lvlup 레벨업 · bossaura 보스 등장 · evolve 진화 · victory 승리 · clash · ring · splash · goal
   검은 바탕 그림이라 '더하기'로 그려서 검은 부분은 안 보여요 */
const ARI = {}; let ARA = [];
function artImg(n){ if (ARI[n]) return ARI[n]; const i = new Image(); i.crossOrigin = 'anonymous'; i.src = HB.replace('poke/', 'zem/fx/' + n + '.webp'); return ARI[n] = i; }
function artPre(L){ (L || ['dmax','crit','lvlup','bossaura','evolve','victory']).forEach(artImg); }
function art(n, x, y, S, o){ o = o || {}; const im = artImg(n); if (!(im.complete && im.naturalWidth)) return false;
  ARA.push({ im, x, y, S, t: -(o.delay || 0), d: o.dur || .9, rot: o.rot || 0, spin: o.spin || 0, a: o.alpha || 1, grow: o.grow == null ? .35 : o.grow, up: o.up || 0 }); if (ARA.length > 8) ARA.shift(); kick(); return true; }
function arDraw(c, dt){ for (let i = ARA.length - 1; i >= 0; i--){ const f = ARA[i]; f.t += dt; if (f.t < 0) continue; const u = f.t / f.d; if (u >= 1){ ARA.splice(i, 1); continue; }
  const pop = u < .12 ? .55 + u / .12 * .55 : 1.1 + f.grow * (u - .12), al = (u > .6 ? (1 - u) / .4 : 1) * f.a, I = f.im, w = f.S * pop, h = w * I.naturalHeight / I.naturalWidth;
  c.save(); c.translate(f.x, f.y - f.up * u); c.rotate(f.rot + f.spin * f.t); c.globalAlpha = al; c.drawImage(I, -w / 2, -h / 2, w, h); c.restore(); } }
/* 크고 화려한 신화 기술 (레이드 · 사냥 보스용) — 여러 개 겹쳐도 돼요 (최대 4개) */
let MYA = [];
function mythAt(t, x, y, S, o){ return false; /* 12/16 */ o = o || {}; const [k, n] = myPick(t), im = myImg(k); if (!(im.complete && im.naturalWidth)){ myPre([t]); return false; }
  MYA.push({ im, n, x, y, S, t: -(o.delay || 0), rot: o.rot || 0, add: o.add !== false }); if (MYA.length > 4) MYA.shift();
  if (o.flash) FL.push({ k: 'flash', c: o.flash, a: .35, t: 0, d: .25 }); kick(); return true; }
function maDraw(c, dt){ for (let i = MYA.length - 1; i >= 0; i--){ const f = MYA[i]; f.t += dt; if (f.t < 0) continue; const k = Math.floor(f.t * 26); if (k >= f.n){ MYA.splice(i, 1); continue; }
  const a = k > f.n - 5 ? Math.max(0, (f.n - k) / 5) : 1, sc = 1 + Math.min(.25, f.t * .5);
  c.save(); c.translate(f.x, f.y); if (f.rot) c.rotate(f.rot); c.globalAlpha = a * .92; c.drawImage(f.im, k * 256, 0, 256, 256, -f.S * sc / 2, -f.S * sc / 2, f.S * sc, f.S * sc);
  if (f.add){ c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * .25; c.drawImage(f.im, k * 256, 0, 256, 256, -f.S * sc / 2, -f.S * sc / 2, f.S * sc, f.S * sc); }
  c.restore(); } }
function myDraw(c, dt){ const f = MYL; if (!f) return; f.t += dt; const k = Math.floor(f.t * 24); if (k >= f.n){ MYL = null; return; }
  c.save(); c.globalAlpha = k > f.n - 4 ? Math.max(0, (f.n - k) / 4) : 1; c.drawImage(f.im, k * 256, 0, 256, 256, f.x - f.S / 2, f.y - f.S / 2, f.S, f.S); c.restore(); }
// 빛 탄 그림을 색마다 한 번만 만들어 두고 재사용 (매 프레임 그라디언트 만들면 느려요)
const GLOW = {};
function glow(col){ if (GLOW[col]) return GLOW[col]; const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d'), r = g.createRadialGradient(24, 24, 0, 24, 24, 24); r.addColorStop(0, '#fff'); r.addColorStop(.35, col); r.addColorStop(1, col + '00'); g.fillStyle = r; g.fillRect(0, 0, 48, 48); return GLOW[col] = c; }
// poke 의 기술 그림(vfx 스프라이트 237종) — Empress 는 화면을 덮어서 안 써요
const IMG = {};
function sheet(f){ if (IMG[f]) return IMG[f]; const i = new Image(); i.crossOrigin = 'anonymous'; i.src = HB + 'vfx/' + f + '.png'; IMG[f] = i; return i; }
/** 기술 이펙트: 화면 (ax,ay) → (bx,by). 작은 탄이 날아가고, 맞는 곳에서 그 기술 그림이 재생돼요. 맞는 순간 o.onhit() */
function fx(id, ax, ay, bx, by, o){
  o = o || {};
  { const d = Math.hypot(bx - ax, by - ay); if (o.onhit) setTimeout(() => { try { o.onhit(); } catch(e){} }, Math.min(320, 80 + d * .5)); return {}; }   /* 12/16 기술 그림 없이 맞는 것만 */
  { const mg = MV && MV[id], ty0 = (mg && mg.t) || o.type; if (ty0 === 'GRASS'){ try { o.onhit && o.onhit(); } catch(e){} return {}; } }   /* 12/16 풀 기술 그림은 화면을 덮어서 뺐어요 */
  { const m1 = MV && MV[id], p1 = (m1 && m1.p) || o.power || 0, t1 = (m1 && m1.t) || o.type || 'NORMAL';
    if (!o.nomyth && (o.myth || o.big || p1 >= 100)){ const oh = o.onhit; o = Object.assign({}, o, { onhit(){ try { myth(t1, bx, by, p1 >= 120 || o.big); } catch(e){} try { oh && oh(); } catch(e){} } }); } }
  // 포켓몬 어드벤처와 같은 기술 연출 (PKFX). 동시에 3개 넘으면 그림 없이 맞는 것만 (렉 방지)
  if (window.PKFX){ const m0 = MV && MV[id];
    if (PKFX.busy >= 3){ try { o.onhit && o.onhit(); } catch(e){} return {}; }
    PKFX.run(id, ax, ay, bx, by, { type: (m0 && m0.t) || o.type || 'NORMAL', power: (m0 && m0.p) || 60, name: m0 && m0.n, onhit: o.onhit, size: o.size }); return {}; } const d = Math.max(40, Math.hypot(bx - ax, by - ay)), ang = Math.atan2(by - ay, bx - ax);
  const m = MV && MV[id], t = (m && m.t) || o.type || 'NORMAL', col = TYC[t] || '#fff', big = !!(o.big || (m && m.p >= 100));
  const ent = FXM && FXM[id], im = ent ? sheet(ent[0]) : null;
  const S = Math.max(70, Math.min(170, Math.min(innerWidth, innerHeight) * .2)) * (big ? 1.25 : 1);
  const fly = Math.min(.32, Math.max(.14, d / 1800)), beam = m && m.k === 'beam';
  let tt = 0, hit = false;
  const f = { age: 0, I: null };
  const doHit = () => { if (hit) return; hit = true; impact(bx, by, t, big); try { o.onhit && o.onhit(); } catch(e){} };
  f.I = { get done(){ return tt > fly + .9; },
    step(dt){ tt += dt; if (!hit && tt >= fly) doHit(); },
    draw(c){
      // 1) 날아가는 작은 탄 (빔 기술은 가는 줄기)
      if (tt < fly + (beam ? .25 : 0)){ const q = Math.min(1, tt / fly), x = ax + (bx - ax) * q, y = ay + (by - ay) * q; c.save(); c.globalCompositeOperation = 'lighter';
        if (beam){ c.globalAlpha = .75; c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.moveTo(ax, ay); c.lineTo(x, y); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); }
        else { const G = glow(col); for (let i = 0; i < 3; i++){ const qq = Math.max(0, q - i * .07), px = ax + (bx - ax) * qq, py = ay + (by - ay) * qq, r = (big ? 18 : 14) * (1 - i * .2); c.globalAlpha = 1 - i * .3; c.drawImage(G, px - r, py - r, r * 2, r * 2); } }
        c.restore(); }
      // 2) 맞은 곳에서 그 기술 그림 재생 (반투명 · 작게)
      if (hit && im && im.complete && im.naturalWidth){ const [, cols, rows] = ent, n = cols * rows, fw = im.naturalWidth / cols, fh = im.naturalHeight / rows, k = Math.min(n - 1, Math.floor((tt - fly) * 20));
        if (k >= 0){ const sx = (k % cols) * fw, sy = Math.floor(k / cols) * fh, wide = fw / fh > 1.8; c.save(); c.globalAlpha = .85;
          if (wide){ c.translate(ax, ay); c.rotate(ang); const h = Math.min(S * .7, d * fh / fw * 1.4); c.drawImage(im, sx, sy, fw, fh, 0, -h / 2, d, h); }
          else { const w = S, h = S * fh / fw; c.drawImage(im, sx, sy, fw, fh, bx - w / 2, by - h / 2, w, h); }
          c.restore(); } } } };
  if (LIVE.length >= 5){ doHit(); return f; }   // 동시에 너무 많으면 그림은 건너뛰고 맞는 것만
  LIVE.push(f); kick(); return f;
}
/** 3D(three.js) 위치 → 화면 좌표 */
function scr(v, cam){ try { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, ok: p.z < 1 && p.z > -1 }; } catch(e){ return { x: innerWidth / 2, y: innerHeight / 2, ok: false }; } }
const ICON = { NORMAL:'⭐', FIRE:'🔥', WATER:'💧', ELECTRIC:'⚡', GRASS:'🍃', ICE:'❄️', FIGHTING:'👊', POISON:'☠️', GROUND:'🪨', FLYING:'🌪️', PSYCHIC:'💗', BUG:'🐛', ROCK:'🗿', GHOST:'👻', DRAGON:'🐉', DARK:'🌑', STEEL:'⚙️', FAIRY:'🌸' };
/** 모델이 있는 포켓몬 전체 [{dex,key,ko,types,bst}] */
function all(){ if (!MAP) return []; const o = []; for (const d in MAP){ const k = MAP[d], r = DEX && DEX[k]; if (!r) continue; o.push({ dex: +d, key: k, ko: r[1], types: r[2] || ['NORMAL'], bst: (r[3] || []).reduce((a, b) => a + b, 0) }); } return o; }
/* 차는 힘 · 큰 대미지 숫자 (제미타 사냥 · 레이드 게임 공통) */
function pw(){ let v = 0; try { v = +(window.ZMPOW || 0); window.ZMPOW = 0; } catch(e){} return v > 0 ? v : 50; }
function pk(v){ return Math.max(.4, Math.min(2.4, (v || 50) / 50)); }  /* 힘 50 = 1배, 120 = 2.4배 */
function bigDmg(base, v){ const k = pk(v); return Math.max(1, Math.round(base * k * k * k * 4e6 * (.85 + Math.random() * .3))); }
function big(n){ n = Math.round(n || 0); if (n >= 1e12) return (n / 1e12).toFixed(1).replace(/\.0$/, '') + '조';
  if (n >= 1e8){ const e = n / 1e8; return (e >= 100 ? Math.round(e).toLocaleString() : e.toFixed(1).replace(/\.0$/, '')) + '억'; }
  if (n >= 1e4) return Math.round(n / 1e4).toLocaleString() + '만'; return n.toLocaleString(); }

/* (12/9) 결과 카드: 게임이 obOver 를 부르면 원래 GAME OVER 글씨 대신 양피지 결과 카드를 보여줘요 */
function rcSpr(m, h, grey, face){ const A = m && m.S && m.S.idle; if (!A || !A.im) return null; const sc = h / A.h, row = A.rows >= 8 ? (face || 0) : 0, c = document.createElement('canvas');
  c.width = Math.round(A.w * sc); c.height = Math.round(A.h * sc); c.style.cssText = 'position:static;display:block;width:' + c.width + 'px;height:' + c.height + 'px' + (grey ? ';filter:grayscale(1) brightness(.6)' : '') + (A.rows < 8 && face >= 5 && face <= 7 ? ';transform:scaleX(-1)' : '');
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; try { g.drawImage(A.im, 0, row * A.h, A.w, A.h, 0, 0, c.width, c.height); } catch(e){} return c; }
function rcRows(t){ return String(t || '').split(/\s*·\s*/).map(x => x.trim()).filter(Boolean).flatMap(x => { /* 12/23 '137 : 41' 은 이름이 아니라 나와 CPU 점수 */ const v = x.match(/^([\d,.]+\s*[억만]?\S{0,2})\s*:\s*([\d,.]+\s*[억만]?\S{0,2})$/); if (v) return [['나', v[1]], ['CPU', v[2]]]; const m = x.match(/^(.*?)\s*([\d,.]+\s*\S*)$/); return [m && m[1] ? [m[1], m[2]] : /^\d+\s*등$/.test(x) ? ['순위', x] : [x, '']]; }); }
function resultCard(o){ const U = HB.replace('poke/', ''), ov = document.getElementById('ovOver'); if (!ov) return;
  let R = document.getElementById('zmRC'); if (R) R.remove(); R = document.createElement('div'); R.id = 'zmRC'; document.body.appendChild(R);
  if (!ov.__zmo){ ov.__zmo = new MutationObserver(() => { const r = document.getElementById('zmRC'); if (!ov.classList.contains('on')){ r && r.remove(); document.body.classList.remove('zmrcOn'); } }); ov.__zmo.observe(ov, { attributes: true, attributeFilter: ['class'] }); }
  const st = document.getElementById('zmRCs') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'zmRCs' }));
  st.textContent = "body.zmrcOn #ovOver>*{visibility:hidden!important}#zmRC{zoom:1!important;position:fixed;inset:0;z-index:50;background:linear-gradient(90deg,rgba(8,10,22,.55),rgba(8,10,22,.9) 52%);font-family:'Black Han Sans',sans-serif;color:#fff}#zmRC .in{position:absolute;left:50%;top:50%;width:915px;height:412px}";
  document.body.classList.add('zmrcOn');
  const win = o.win, mons = o.mons || [], wi = win === false ? 1 : 0, W = mons[wi], L = mons[1 - wi];
  const vs = (o.rows || []).some(x => x[0] === 'CPU'), rows = (o.rows || []).slice(0, 3).concat(vs ? [] : [['점수', String(o.score)]]);
  const nm = (m, d) => (m && (m.ko || m.name)) || d;
  R.innerHTML = `<div class="in"><div style="position:absolute;left:28px;top:16px;font-size:40px;color:${win === false ? '#9fb3d8' : '#ffd84a'};-webkit-text-stroke:2px #2a1400;text-shadow:0 4px 0 #2a1400">${o.title}</div>
  <div style="position:absolute;left:26px;bottom:22px;width:400px;height:300px">
    <img src="${U}zem/fx/${win === false ? 'evolve' : 'lvlup'}.webp" style="position:absolute;left:0;bottom:30px;width:270px;opacity:.85">
    ${W ? `<div id="zmW" style="position:absolute;left:135px;bottom:44px;transform:translateX(-50%)"></div><img src="${U}poke/ui/rk_crown1.webp" style="position:absolute;left:109px;bottom:236px;width:52px">` : `<img src="${U}zem/fx/victory.webp" style="position:absolute;left:0;bottom:40px;width:270px">`}
    ${L ? `<div id="zmL" style="position:absolute;left:315px;bottom:44px;transform:translateX(-50%)"></div><div style="position:absolute;left:208px;bottom:110px;font-size:26px;opacity:.6">VS</div>` : ''}
    ${W ? `<div style="position:absolute;left:44px;bottom:16px;width:180px;text-align:center;padding:4px 0;background:${wi ? '#8a2420' : '#1f4fb0'};border:2px solid ${wi ? '#ff9c8c' : '#9cc4ff'};font-size:17px">${wi ? 'CPU' : '1P'} ${nm(W, '')}</div>` : ''}
    ${L ? `<div style="position:absolute;left:246px;bottom:16px;width:140px;text-align:center;padding:4px 0;background:#3a3a44;border:2px solid #777;font-size:15px;color:#bbb">${wi ? '1P' : 'CPU'} ${nm(L, '')}</div>` : ''}
  </div>
  <div style="position:absolute;right:24px;top:18px;width:410px;height:376px;background:url(${U}poke/ui/panel.webp) center/100% 100%;color:#3a2410">
    <div style="margin:22px auto 0;width:240px;text-align:center;padding:5px 0;background:linear-gradient(#c23a2e,#8c1f18);border:2px solid #ffd84a;color:#fff;font-size:22px">경기 결과</div>
    <div style="padding:${rows.length < 4 ? 22 : 12}px 44px 0;font-size:20px">${rows.map(([a, b], i) => { const last = vs ? a === '나' : i === rows.length - 1; return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:7px 4px;border-bottom:2px dashed rgba(90,60,20,.35)"><span style="font-family:Jua;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${a}</span><span style="white-space:nowrap;font-size:${last ? 32 : 24}px;color:${last ? '#b3261e' : '#3a2410'}">${b}</span></div>`; }).join('')}</div>
    <div style="display:flex;align-items:center;gap:8px;padding:8px 44px 0;height:52px">${o.rec ? `<img src="${U}poke/ui/rk_order.webp" style="width:48px"><span style="font-size:20px;color:#b3261e">신기록 달성!</span>` : `<span style="font-family:Jua;font-size:18px;color:#6a5030">최고 기록 ${o.best}</span>`}</div>
    <div style="position:absolute;left:50%;bottom:20px;transform:translateX(-50%);width:190px;height:56px;background:url(${U}poke/ui/button.webp) center/100% 100%;display:flex;align-items:center;justify-content:center;font-size:22px;color:#4a2508">차서 다시</div>
  </div></div>`;
  const fit = () => { const k = Math.min(innerWidth / 915, innerHeight / 412); const el = R.querySelector('.in'); if (el) el.style.transform = 'translate(-50%,-50%) scale(' + k + ')'; }; fit(); addEventListener('resize', fit);
  if (W){ const c = rcSpr(W, 230, false, wi ? 6 : 2); c && R.querySelector('#zmW').appendChild(c); }
  if (L){ const c = rcSpr(L, 160, true, wi ? 2 : 6); c && R.querySelector('#zmL').appendChild(c); }
  if (win !== false) try { art('victory', innerWidth * .18, innerHeight * .62, Math.min(innerWidth, innerHeight) * .8, { dur: 1.8 }); } catch(e){} }
function rcInstall(){ if (window.__zmRC || typeof window.obOver !== 'function') return; window.__zmRC = 1;
  ['black-han-sans', 'jua'].forEach(f => { if (!document.querySelector('link[data-zf="' + f + '"]')){ const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.zf = f; l.href = HB + 'fonts/' + f + '.css'; document.head.appendChild(l); } });
  [HB + 'ui/panel.webp', HB + 'ui/button.webp', HB + 'ui/rk_crown1.webp', HB + 'ui/rk_order.webp'].forEach(u => { new Image().src = u; });
  const orig = window.obOver; window.obOver = function(extra){ const B = window.OBX, prev = B ? B.best : 0; const r = orig.apply(this, arguments);
    try { const t = String(extra || ''), win = /^\s*승리/.test(t) ? true : /^\s*(패배|아깝다)/.test(t) ? false : null, tie = /^\s*무승부/.test(t), body = t.replace(/^\s*(승리!?|패배|아깝다|무승부)\s*·?\s*/, '');
      let mons = []; try { if (typeof PL !== 'undefined' && PL && PL[0] && PL[0].mon) mons = [PL[0].mon, PL[1] && PL[1].mon].filter(Boolean); ; if (!mons.length && typeof P !== 'undefined' && Array.isArray(P) && P[0] && P[0].mon) mons = [P[0].mon, P[1] && P[1].mon].filter(Boolean); } catch(e){}
      const sc = B ? B.score : 0; setTimeout(() => resultCard({ title: win === true ? '승리!' : win === false ? '아쉬운 패배' : tie ? '비겼다!' : '경기 끝!', win, rows: rcRows(body), score: sc, best: B ? B.best : 0, rec: sc > 0 && sc > prev, mons }), 480);
    } catch(e){} return r; }; }
if (document.readyState === 'complete') setTimeout(rcInstall, 0); else addEventListener('load', () => setTimeout(rcInstall, 0));

window.ZMPK = { resultCard, art, artPre, bossFor, dmgPop, dsPre, mythAt, pw, pk, bigDmg, big, load, myth, myPre, all, movesOf, mvList, idByName, tiers, pick, fx, impact, scr, dexOf, nameOf, koOf, typesOf, TYC, ICON, TYK, get moves(){ return MV; } };
})();
