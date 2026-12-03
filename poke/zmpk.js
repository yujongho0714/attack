/* ZMPK — 제미타 포켓몬 게임 공용: poke(포켓몬 어드벤처)의 기술 833개 · 포켓몬별 배우는 기술 · Empress 기술 이펙트 385종 · 고르게 나오는 포켓몬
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
let MV = null, LN = null, MAP = null, DEX = null, ready = null;
const pad4 = d => String(d).padStart(4, '0');
const j = u => fetch(HB + u).then(r => r.ok ? r.json() : null).catch(() => null);
function addScript(src){ return new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(true); s.onerror = () => ok(false); document.head.appendChild(s); }); }
function load(){
  if (ready) return ready;
  ready = (async () => {
    const [m, l, z, d] = await Promise.all([j('rzmoves.json'), j('rzlearn.json'), j('rzmap.json'), j('rzdex.json')]);
    MV = m || {}; LN = (l && l.l) || {}; MAP = z || {}; DEX = d || {};
    if (!window.EMPFX) await addScript(HB + 'empress-fx.js');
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
function pick(list, n, key){
  key = 'zmpk_seen_' + (key || 'poke'); let seen = [];
  try { seen = JSON.parse(localStorage.getItem(key) || '[]'); } catch(e){}
  const S = new Set(seen), fresh = list.filter(x => !S.has(String(x))), old = list.filter(x => S.has(String(x)));
  const sh = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const out = sh(fresh).slice(0, n); if (out.length < n) out.push(...sh(old).slice(0, n - out.length));
  seen = seen.filter(x => !out.map(String).includes(x)).concat(out.map(String)).slice(-Math.max(120, n * 4));
  try { localStorage.setItem(key, JSON.stringify(seen)); } catch(e){}
  return out;
}
// ---------- 화면 위 기술 이펙트 (Empress 엔진) ----------
let CV = null, CX = null, LIVE = [], raf = 0, last = 0, FL = [];
function canvas(){
  if (CV && CV.isConnected) return CX;
  CV = document.createElement('canvas'); CV.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40';
  document.body.appendChild(CV); CX = CV.getContext('2d'); return CX;
}
function loop(t){
  raf = 0; const dt = Math.min(.05, last ? (t - last) / 1000 : .016); last = t;
  const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  if (CV.width !== Math.round(W * dpr) || CV.height !== Math.round(H * dpr)){ CV.width = Math.round(W * dpr); CV.height = Math.round(H * dpr); }
  CX.setTransform(dpr, 0, 0, dpr, 0, 0); CX.clearRect(0, 0, W, H);
  for (let i = LIVE.length - 1; i >= 0; i--){ const f = LIVE[i];
    try { f.I.step(dt); CX.save(); CX.translate(f.ax, f.ay); CX.rotate(f.ang); CX.scale(f.th, f.th); f.I.draw(CX); CX.restore(); } catch(e){ f.I = { done: true }; }
    f.age += dt; if (f.I.done || f.age > 7){ LIVE.splice(i, 1); try { if (!f.hit && f.onhit) f.onhit(); } catch(e){} } }
  for (let i = FL.length - 1; i >= 0; i--){ const f = FL[i]; f.t += dt; const a = Math.max(0, 1 - f.t / f.d);
    if (f.k === 'flash'){ CX.globalAlpha = a * f.a; CX.fillStyle = f.c; CX.fillRect(0, 0, W, H); }
    else if (f.k === 'ring'){ CX.globalAlpha = a; CX.strokeStyle = f.c; CX.lineWidth = 10 * a + 2; CX.beginPath(); CX.arc(f.x, f.y, f.r0 + f.t * f.v, 0, 7); CX.stroke(); }
    else if (f.k === 'spark'){ CX.globalAlpha = a; CX.fillStyle = f.c; f.p.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; CX.fillRect(p.x - 3, p.y - 3, 6, 6); }); }
    CX.globalAlpha = 1; if (f.t >= f.d) FL.splice(i, 1); }
  if (LIVE.length || FL.length) raf = requestAnimationFrame(loop); else { last = 0; CX.clearRect(0, 0, W, H); }
}
function kick(){ canvas(); if (!raf) raf = requestAnimationFrame(loop); }
/** 맞는 곳에 번쩍 · 충격파 · 불똥 (타입 색) */
function impact(x, y, t, big){
  const c = TYC[t] || '#ffffff', s = big ? 1.8 : 1;
  FL.push({ k: 'flash', t: 0, d: big ? .22 : .12, a: big ? .35 : .18, c });
  FL.push({ k: 'ring', t: 0, d: .45, x, y, r0: 10, v: 520 * s, c });
  FL.push({ k: 'ring', t: 0, d: .35, x, y, r0: 4, v: 300 * s, c: '#ffffff' });
  FL.push({ k: 'spark', t: 0, d: .6, c, p: Array.from({ length: big ? 40 : 22 }, () => { const a = Math.random() * 6.28, v = (200 + Math.random() * 500) * s; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200 }; }) });
  kick();
}
/** 기술 이펙트: 화면 (ax,ay) → (bx,by). 맞는 순간 o.onhit() · Empress 에 없는 기술은 타입 색 탄으로 */
function fx(id, ax, ay, bx, by, o){
  o = o || {}; const d = Math.max(60, Math.hypot(bx - ax, by - ay)), ang = Math.atan2(by - ay, bx - ax);
  const th = o.scale || Math.max(.55, Math.min(1.5, Math.min(innerWidth, innerHeight) / 520));
  const m = MV && MV[id], t = (m && m.t) || o.type || 'NORMAL';
  const f = { ax, ay, ang, th, age: 0, hit: 0, onhit: null };
  const hit = () => { if (f.hit) return; f.hit = 1; impact(bx, by, t, o.big || (m && m.p >= 100)); try { o.onhit && o.onhit(); } catch(e){} };
  f.onhit = hit;
  let I = null;
  if (window.EMPFX && EMPFX.IDX && EMPFX.IDX[id] != null){ try { I = EMPFX.make({ id, beast: null, po: '', n: o.n || 1, sp: o.sp || 1.25, dur: 0, sz: th, dist: d / th, cmap: null, onhit: hit }); } catch(e){ I = null; } }
  if (!I) I = simple(d / th, TYC[t] || '#fff', hit, m && m.k);
  f.I = I; LIVE.push(f); kick(); return f;
}
function simple(d, col, onhit, k){   // Empress 에 없는 기술: 빛나는 탄 + 꼬리
  let t = 0, done = false, hit = false; const sp = k === 'beam' ? 2600 : 1500;
  return { get done(){ return done; }, step(dt){ t += dt; if (!hit && t * sp >= d){ hit = true; onhit(); } if (t * sp > d + 300) done = true; },
    draw(c){ const x = Math.min(d, t * sp); c.globalCompositeOperation = 'lighter';
      if (k === 'beam'){ c.strokeStyle = col; c.lineWidth = 26; c.globalAlpha = .7; c.beginPath(); c.moveTo(0, 0); c.lineTo(x, 0); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.globalAlpha = 1; c.stroke(); }
      else for (let i = 0; i < 8; i++){ const q = x - i * 18; if (q < 0) break; const r = 18 - i * 2; const g = c.createRadialGradient(q, 0, 0, q, 0, r * 1.8); g.addColorStop(0, '#fff'); g.addColorStop(.35, col); g.addColorStop(1, col + '00'); c.fillStyle = g; c.globalAlpha = 1 - i / 9; c.beginPath(); c.arc(q, 0, r * 1.8, 0, 7); c.fill(); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } };
}
/** 3D(three.js) 위치 → 화면 좌표 */
function scr(v, cam){ try { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, ok: p.z < 1 && p.z > -1 }; } catch(e){ return { x: innerWidth / 2, y: innerHeight / 2, ok: false }; } }
const ICON = { NORMAL:'⭐', FIRE:'🔥', WATER:'💧', ELECTRIC:'⚡', GRASS:'🍃', ICE:'❄️', FIGHTING:'👊', POISON:'☠️', GROUND:'🪨', FLYING:'🌪️', PSYCHIC:'💗', BUG:'🐛', ROCK:'🗿', GHOST:'👻', DRAGON:'🐉', DARK:'🌑', STEEL:'⚙️', FAIRY:'🌸' };
window.ZMPK = { load, movesOf, mvList, idByName, tiers, pick, fx, impact, scr, dexOf, nameOf, koOf, typesOf, TYC, ICON, TYK, get moves(){ return MV; } };
})();
