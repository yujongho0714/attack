/* ZBOX 블랙박스 v1.1 (2026-12-20) — 제미타가 언제 왜 꺼졌는지 이 기기 안에만 적어 두는 기록기.
   비밀번호 · 아이 이름 · 센서 기기 이름 · 전체 주소는 적지 않는다. 서버로 보내지 않는다.
   이 파일이 없거나 고장 나도 게임은 그대로 돌아가야 한다: 모든 코드를 try/catch 로 감싸고, 게임 함수의 오류를 삼키지 않는다. */
(function () {
  'use strict';
  var W = window, KEY = 'zbox_v1', LIVE = 'zbox_live_v1', MAXEV = 300, MAXBAD = 5, BADEV = 80, MAXCH = 300000, KEEPMS = 7 * 864e5;
  var FAST_GO = 5000, FAST_REQ = 8000; /* 3D: GO 뒤 5초, 기본 게임: 시작 요청 뒤 8초(카운트다운 포함) 안에 끝나면 '빨리 끝남' */
  function now() { try { return Math.round(performance.now()) } catch (e) { return 0 } }
  function p2(n) { return (n < 10 ? '0' : '') + n }
  function stamp(ms) { var d = new Date(ms || Date.now()); return p2(d.getMonth() + 1) + '/' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) }
  /* 자유 문장 정리: 주소는 파일 이름만, 긴 숫자 줄은 가림, 길이 제한 */
  function clean(s, n) {
    try { s = String(s == null ? '' : s) } catch (e) { s = '?' }
    s = s.replace(/(?:https?|blob|data):[^\s)"']+/g, function (u) { if (/^data:/.test(u)) return 'data:…'; var f = u.split(/[?#]/)[0].split('/').pop(); return f || 'url' });
    s = s.replace(/\d{9,}/g, '#');
    n = n || 200; return s.length > n ? s.slice(0, n) + '…' : s;
  }
  function act() { try { return (typeof active !== 'undefined' && active) || '' } catch (e) { return '' } }

  var Z = W.ZBOX, first = !Z;
  if (first) {
    Z = W.ZBOX = { v: '1.1', sid: Math.random().toString(36).slice(2, 7), t0: Date.now(), seq: 0, run: 0, cur: {}, ev: [], bad: [], dirty: false, reason: null, hits: 0, docs: 0, store: 'ok', errN: {}, errSec: 0, errCnt: 0, phase: 'BOOT', saveMs: 0 };
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (o && o.v === 1) { var lim = Date.now() - KEEPMS; Z.ev = (o.ev || []).filter(function (e) { return e && e[6] > lim }); Z.bad = (o.bad || []).filter(function (b) { return b && b.at > lim && b.why && b.why.join }) }
    } catch (e) { Z.store = '기존 기록 읽기 실패' }
    try { localStorage.setItem('zbox_t', '1'); localStorage.removeItem('zbox_t') } catch (e) { Z.store = '저장 불가' }
  }

  function save(force) {
    if (!Z.dirty && !force) return; Z.dirty = false;
    var t = now();
    try {
      var s = JSON.stringify({ v: 1, ev: Z.ev, bad: Z.bad });
      if (s.length > MAXCH) { Z.ev = Z.ev.slice(-150); Z.bad.forEach(function (b) { b.ev = (b.ev || []).slice(-40) }); s = JSON.stringify({ v: 1, ev: Z.ev, bad: Z.bad }) }
      if (s.length > MAXCH) { Z.bad = Z.bad.slice(-2); s = JSON.stringify({ v: 1, ev: Z.ev, bad: Z.bad }) }
      localStorage.setItem(KEY, s); if (Z.store !== '기존 기록 읽기 실패') Z.store = 'ok';
    } catch (e) {
      try { Z.ev = Z.ev.slice(-80); Z.bad = Z.bad.slice(-2); localStorage.setItem(KEY, JSON.stringify({ v: 1, ev: Z.ev, bad: Z.bad })); Z.store = '용량 부족(줄여서 저장)' } catch (e2) { Z.store = '저장 불가' }
    }
    Z.saveMs = now() - t;
  }
  /* 작은 '마지막 상태' — 핵심 단계마다 바로 씀 (탭이 갑자기 죽어도 마지막 흐름이 남게) */
  function live() {
    try {
      var g = act(), c = g && Z.cur[g];
      var tail = Z.ev.slice(-6).map(function (e) { return e[1].slice(6) + ' ' + e[2] + ' ' + e[3] + ' ' + String(e[5]).slice(0, 50) });
      localStorage.setItem(LIVE, JSON.stringify({ sid: Z.sid, at: Date.now(), phase: Z.phase, game: g, run: c ? c.run : 0, vis: document.hidden ? 'hidden' : 'visible', tail: tail }));
    } catch (e) { }
  }
  var KEYPH = { OG_LOAD: 'LOAD', START: 'LOAD', GO: 'PLAY', BUSY: 'PLAY', END: 'MENU', FINISH: 'RESULT', LEFT: 'MENU', STOP_ALL: 'MENU', LEAVE: 'MENU', OPEN: 'GAME', HIDDEN: 'HIDDEN', VISIBLE: '', FREEZE: 'FREEZE', RESUME: '', MAIN_READY: 'MENU', APP_EXIT_REQ: 'EXIT', PAGEHIDE: 'PAGEHIDE', UNLOCK_OK: 'BOOT' };

  /* 이벤트 한 줄: [앱 켠 뒤 ms, 시각, 종류, 게임, 판 번호, 내용, Date.now(), 순번] */
  function log(kind, gid, detail, run) {
    try {
      if (run === undefined) run = gid && Z.cur[gid] ? Z.cur[gid].run : 0;
      var e = [now(), stamp(), kind, gid || '', run || 0, clean(detail), Date.now(), ++Z.seq];
      Z.ev.push(e); if (Z.ev.length > MAXEV) Z.ev.splice(0, Z.ev.length - MAXEV);
      Z.dirty = true;
      if (run) for (var i = 0; i < Z.bad.length; i++) { var b = Z.bad[i]; if (b.run === run && b.ev.length < BADEV && b.ev[b.ev.length - 1] !== e) b.ev.push(e) }
      if (kind in KEYPH) { if (KEYPH[kind]) Z.phase = KEYPH[kind]; live() }
      return e;
    } catch (x) { }
  }
  Z.log = log;

  /* 판: 시작 요청에서 번호 발급 (busy 감시는 보조) */
  Z.start = function (gid, how) {
    try {
      var id = Z.sid + '-' + (++Z.run);
      Z.cur[gid] = { run: id, t: now(), go: 0 };
      log('START', gid, how || '', id); return id;
    } catch (e) { }
  };
  Z.go = function (gid, d) { try { var c = Z.cur[gid]; if (c) c.go = now(); log('GO', gid, d || '') } catch (e) { } };
  function dur(c) { return c ? now() - (c.go || c.t) : -1 }
  Z.end = function (gid, kind, detail, noFast) {
    try {
      var c = Z.cur[gid], d = dur(c);
      log(kind || 'END', gid, (detail ? detail + ' · ' : '') + (c ? (c.go ? 'GO 뒤 ' : '시작 요청 뒤 ') + d + 'ms' : '시작 기록 없음'));
      if (!noFast && c && d >= 0 && d < (c.go ? FAST_GO : FAST_REQ)) Z.markBad(gid, 'y', '빨리 끝남(' + (c.go ? 'GO' : '시작 요청') + ' 뒤 ' + (d / 1000).toFixed(1) + '초): ' + (kind || 'END') + (detail ? ' ' + clean(detail, 80) : ''));
      delete Z.cur[gid];
    } catch (e) { }
  };
  Z.drop = function (gid) { try { delete Z.cur[gid] } catch (e) { } };
  Z.over = function (gid, detail, cpu) {
    try {
      var c = Z.cur[gid], d = dur(c);
      log('OG_OVER', gid, detail + ' · ' + (c ? (c.go ? 'GO 뒤 ' : '시작 요청 뒤 ') + d + 'ms' : '시작 기록 없음'));
      if (!cpu && c && c.go && d >= 0 && d < FAST_GO) Z.markBad(gid, 'y', '한 화면이 빨리 끝남(GO 뒤 ' + (d / 1000).toFixed(1) + '초): ' + clean(detail, 80));
    } catch (e) { }
  };
  /* 이상 실행 보관: lv 'r' 빨강(오류·그래픽 끊김), 'y' 노랑(의심). 같은 판이면 원인만 추가 */
  Z.markBad = function (gid, lv, why) {
    try {
      var c = Z.cur[gid], run = c ? c.run : 0, b = null;
      for (var i = 0; i < Z.bad.length; i++) if (run && Z.bad[i].run === run) b = Z.bad[i];
      if (b) { if (b.why.length < 6 && b.why.indexOf(why) < 0) b.why.push(clean(why, 160)); if (lv === 'r') b.lv = 'r'; log('BAD+', gid, why, run); save(true); return }
      var pre = Z.ev.filter(function (e) { return run ? e[4] === run : true }).slice(-40);
      var before = Z.ev.filter(function (e) { return !run || e[4] !== run }).slice(-12);
      b = { at: Date.now(), when: stamp(), gid: gid || '', run: run, lv: lv, why: [clean(why, 160)], ev: run ? before.concat(pre).slice(-BADEV) : before };
      Z.bad.push(b); if (Z.bad.length > MAXBAD) Z.bad.splice(0, Z.bad.length - MAXBAD);
      log('BAD', gid, why, run); save(true);
    } catch (e) { }
  };

  /* 목록으로 나가는 이유: 호출 지점에서 붙이고 1.5초 안에 쓰거나 버림 */
  Z.why = function (code) { Z.reason = { c: code, t: now() } };
  Z.takeWhy = function () { var r = Z.reason; Z.reason = null; return r && now() - r.t < 1500 ? r.c : '' };

  Z.env = function () {
    var o = {};
    try {
      var ua = navigator.userAgent || '';
      o.os = /Android/.test(ua) ? 'Android ' + ((ua.match(/Android ([\d.]+)/) || [])[1] || '') : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '기타';
      o.chrome = (ua.match(/Chrome\/(\d+)/) || [])[1] || '';
      o.scr = innerWidth + 'x' + innerHeight + '@' + (devicePixelRatio || 1);
      o.pwa = (W.matchMedia && matchMedia('(display-mode: standalone)').matches) ? '앱' : (W.matchMedia && matchMedia('(display-mode: fullscreen)').matches) ? '앱전체' : '브라우저';
      o.full = !!(document.fullscreenElement || document.webkitFullscreenElement);
      if (navigator.deviceMemory) o.mem = navigator.deviceMemory + 'GB';
      if (performance.memory) o.heap = Math.round(performance.memory.usedJSHeapSize / 1048576) + '/' + Math.round(performance.memory.jsHeapSizeLimit / 1048576) + 'MB';
      o.bt = navigator.bluetooth ? 'y' : 'n';
      o.online = navigator.onLine ? 'y' : 'n';
      o.ver = (W.ZBOX_VER || '?') + ' zbox ' + Z.v + (W.OGK && OGK.pack ? ' pack ' + OGK.pack.v : '');
      o.sw = navigator.serviceWorker ? (navigator.serviceWorker.controller ? 'active' : 'none') : 'n/a';
      o.store = Z.store;
    } catch (e) { }
    return o;
  };
  function envLine() { var o = Z.env(), a = []; for (var k in o) a.push(k + '=' + o[k]); return a.join(' ') }

  /* 3D 게임 iframe 앞에 넣는 전달기 (고정된 짧은 코드). obOver 를 감싸 누가 끝냈는지 알림 */
  var INJ = '<script>(function(){var P=parent;if(P===window)return;var n=0;function s(k,d){if(++n>40)return;try{P.postMessage({zbox:k,d:String(d).slice(0,240)},"*")}catch(e){}}' +
    'addEventListener("error",function(e){if(e.target&&e.target!==window)return;s("ERR",(e.message||"")+" @"+String(e.filename||"").split("/").pop().slice(0,30)+":"+(e.lineno||""))},true);' +
    'addEventListener("unhandledrejection",function(e){var r=e.reason;s("REJ",r&&r.message?r.message:r)});' +
    'addEventListener("webglcontextlost",function(){s("GL_LOST","")},true);addEventListener("webglcontextcreationerror",function(){s("GL_FAIL","")},true);' +
    'addEventListener("DOMContentLoaded",function(){try{var f=window.obOver;if(typeof f!=="function"){s("NO_HOOK","obOver 없음");return}var g=function(x){try{var st=(new Error).stack.split("\\n").slice(2,4).map(function(l){return l.trim().replace(/\\(.*[\\/:](\\d+):\\d+\\)/,"($1)")}).join(" < ");var cap=document.getElementById("obCap");s("OBOVER","state="+(window.OBX?OBX.state:"?")+" score="+(window.OBX?OBX.score:"?")+(cap&&cap.style.display!=="none"?" capHUD="+cap.textContent:"")+" by "+st)}catch(e){}return f.apply(this,arguments)};window.obOver=g}catch(e){}});})()<\/script>';
  Z.inj = function (html) {
    try { var m = /<head(\s[^>]*)?>/i.exec(html); if (!m || m.index > 2000) { log('INJECT_SKIP', act(), '<head> 못 찾음'); return html } var j = m.index + m[0].length; return html.slice(0, j) + INJ + html.slice(j) } catch (e) { return html }
  };

  /* 지난 실행이 어떻게 끝났는지 (pagehide 하나로 정상이라 단정하지 않음) */
  if (first) {
    try {
      var L = JSON.parse(localStorage.getItem(LIVE) || 'null');
      if (L && L.sid !== Z.sid) {
        var ago = Math.round((Date.now() - L.at) / 1000), ph = L.phase, txt;
        if (ph === 'MENU' || ph === 'RESULT' || ph === 'EXIT' || ph === 'GAME' || ph === 'BOOT') txt = '보통 화면에서 끝남(' + ph + ')';
        else if (ph === 'PAGEHIDE') txt = '페이지 닫힘/이동(' + ph + ')';
        else if (L.vis === 'hidden' || ph === 'HIDDEN' || ph === 'FREEZE') txt = '백그라운드에서 끊김(' + ph + ')';
        else txt = '게임 중 기록 단절 의심(' + ph + ' ' + (L.game || '') + ')';
        log('PREV', L.game || '', txt + ' · ' + ago + '초 전 · 마지막: ' + (L.tail || []).slice(-3).join(' / '), L.run || 0);
        if (/단절 의심/.test(txt) && ago < 6 * 3600) { Z.bad.push({ at: Date.now(), when: stamp(L.at), gid: L.game || '', run: L.run || 0, lv: 'y', why: ['앱이 게임 중에 갑자기 끝난 것 같음(다음 실행 때 발견)'], ev: [] }); if (Z.bad.length > MAXBAD) Z.bad.shift() }
      }
      var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0] || {}).type || '';
      log('APP_ON', '', 'nav=' + nav + ' discarded=' + ('wasDiscarded' in document ? document.wasDiscarded : 'n/a') + ' ' + envLine());
    } catch (e) { }
  }

  /* 이 문서에 이벤트 연결 — document.write 로 본문이 바뀌면 다시 불러야 함 */
  Z.bind = function () {
    try {
      var de = document.documentElement; if (!de || de.__zb) return; de.__zb = 1; Z.docs++; /* document.open 뒤에도 document 객체는 같아서 html 요소에 표시 */
      if (Z.docs > 1) log('DOC', '', '문서 ' + Z.docs + ' ' + (W.ZBOX_VER || ''));
      W.addEventListener('error', function (e) {
        try {
          if (e && e.target && e.target !== W && e.target.tagName) { log('LOAD_FAIL', act(), e.target.tagName + ' ' + clean(e.target.src || e.target.href || '', 60)); return }
          var m = (e.message || '') + ' @' + clean(e.filename || '', 40) + ':' + (e.lineno || ''), s = Math.floor(now() / 10000);
          if (s !== Z.errSec) { Z.errSec = s; Z.errCnt = 0 }
          Z.errN[m] = (Z.errN[m] || 0) + 1;
          if (++Z.errCnt > 15 || Z.errN[m] > 3) { if (Z.errN[m] === 4 || Z.errCnt === 16) log('ERR_MANY', act(), '같은/많은 오류는 줄여서 기록'); return }
          var g = act(); log('ERR', g, m);
          if (g && Z.cur[g]) Z.markBad(g, 'r', '오류: ' + clean(e.message, 100));
        } catch (x) { }
      }, true);
      W.addEventListener('unhandledrejection', function (e) { try { var r = e.reason; log('REJ', act(), r && r.message ? r.message : r) } catch (x) { } });
      W.addEventListener('webglcontextlost', function () { try { var g = act(); log('GL_LOST', g, '본문 그림판'); g && Z.cur[g] && Z.markBad(g, 'r', '그래픽 끊김(WebGL context lost)') } catch (x) { } }, true);
      document.addEventListener('visibilitychange', function () { log(document.hidden ? 'HIDDEN' : 'VISIBLE', act(), ''); if (document.hidden) save(true) });
      document.addEventListener('freeze', function () { log('FREEZE', act(), ''); save(true) });
      document.addEventListener('resume', function () { log('RESUME', act(), '') });
      W.addEventListener('pagehide', function (e) { log('PAGEHIDE', act(), e.persisted ? '보존(bfcache)' : ''); save(true) });
      W.addEventListener('pageshow', function (e) { if (e.persisted) log('PAGESHOW', act(), '보존에서 돌아옴') });
      W.addEventListener('online', function () { log('ONLINE', '', '') });
      W.addEventListener('offline', function () { log('OFFLINE', act(), '') });
      var rz = 0, from = innerWidth + 'x' + innerHeight;
      W.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { var to = innerWidth + 'x' + innerHeight; if (to !== from) { log('RESIZE', act(), from + ' -> ' + to); from = to } }, 700) });
      document.addEventListener('fullscreenchange', function () { log('FULL', act(), document.fullscreenElement ? '들어감' : '나감') });
      W.addEventListener('popstate', function () { if (!(Z.reason && now() - Z.reason.t < 1500)) Z.why('POPSTATE') }, true);
      document.addEventListener('click', function (e) {
        try {
          var t = e.target; if (!t || !t.closest) return;
          if (t.closest('.back')) Z.why('BACK_BTN');
          else if (t.closest('[data-y]')) { var tx = (t.closest('[data-y]').parentNode.parentNode || {}).textContent || ''; if (/목록/.test(tx)) Z.why('ZBACK_OK'); else if (/종료/.test(tx)) { Z.why('APP_EXIT'); log('APP_EXIT_REQ', act(), '') } }
          else if (t.closest('[data-n]')) { Z.reason = null; log('BACK_CANCEL', act(), '') }
          else if (t.closest('.menu button')) Z.why('MENU_BTN');
        } catch (x) { }
      }, true);
      if (navigator.serviceWorker) {
        navigator.serviceWorker.addEventListener('controllerchange', function () { log('SW_CHANGE', act(), '새 서비스워커가 이 화면을 맡음') });
        if (Z.docs > 1 && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function (r) { if (r) log('SW', '', 'active=' + !!r.active + ' waiting=' + !!r.waiting + ' installing=' + !!r.installing) }, function () { });
      }
      var hz = function () { var zd = document.getElementById('zdiag'); zd && Z.hold(zd) }; document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', hz) : hz();
    } catch (e) { }
  };

  /* ===== 보는 화면 ===== */
  function el(tag, css, txt) { var d = document.createElement(tag); if (css) d.style.cssText = css; if (txt != null) d.textContent = txt; return d }
  var BTN = 'font:800 15px "Noto Sans KR",system-ui,sans-serif;color:#fff6e0;background:linear-gradient(#a8743f,#7a4f26);border:2px solid #4a2e12;border-radius:6px;box-shadow:inset 0 2px 0 rgba(255,235,190,.35),0 3px 0 #3a230d;padding:9px 14px;margin:4px;cursor:pointer;text-shadow:0 1px 0 #3a230d;width:auto';
  function line(e) { return e[1] + ' +' + e[0] + ' #' + (e[7] || '') + ' ' + e[2] + ' ' + e[3] + ' ' + (e[4] || '') + ' ' + e[5] }
  function host() { return document.fullscreenElement || document.webkitFullscreenElement || document.body } /* 전체화면일 땐 그 안에 띄워야 보임 */
  function gname(g) { try { var b = g && document.querySelector('.menu button[data-g="' + g + '"] b'); var t = b ? b.textContent : ''; t = t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F]/gu, '').trim(); return t ? t + ' (' + g + ')' : (g || '앱') } catch (e) { return g || '앱' } }
  function isLock() { return !!document.getElementById('zdiag') }
  Z.report = function (lim) {
    var L = [];
    L.push('[제미타 수리 요청서] ' + stamp() + (lim ? ' (잠금 화면 요약)' : ''));
    L.push('환경: ' + envLine());
    L.push('');
    L.push('== 이상하게 끝난 판 ' + Z.bad.length + '건 ==');
    Z.bad.slice().reverse().forEach(function (b, i) {
      L.push('#' + (i + 1) + ' [' + (b.lv === 'r' ? '빨강' : '노랑') + '] ' + b.when + ' 게임=' + b.gid + ' 판=' + b.run + ' 이유=' + b.why.join(' / '));
      if (!lim) (b.ev || []).forEach(function (e) { L.push('   ' + line(e)) });
    });
    L.push('');
    var n = lim ? 25 : 80;
    L.push('== 최근 기록 ' + n + '줄 ==');
    Z.ev.slice(-n).forEach(function (e) { L.push(line(e)) });
    var s = L.join('\n'); return s.length > 30000 ? s.slice(0, 30000) + '\n…(잘림)' : s;
  };
  Z.open = function () {
    try {
      save(true);
      var lock = isLock();
      var old = document.getElementById('zbox-view'); if (old) old.remove();
      var ov = el('div', 'position:fixed;inset:0;z-index:2147483000;background:rgba(10,6,4,.86);display:flex;align-items:center;justify-content:center;padding:10px;font-family:"Noto Sans KR",system-ui,sans-serif');
      ov.id = 'zbox-view';
      var box = el('div', 'width:100%;max-width:720px;max-height:96vh;display:flex;flex-direction:column;background:#2b1d12;border:3px solid #6b4423;border-radius:10px;color:#f3e6cf;overflow:hidden;text-align:left');
      var day = Date.now() - 864e5, red = 0, yel = 0;
      Z.bad.forEach(function (b) { if (b.at > day) { if (b.lv === 'r') red++; else yel++ } });
      var col, msg0;
      if (Z.store === '저장 불가') { col = '#6b6b6b'; msg0 = '기록을 저장할 수 없어요 (이 화면은 지금 켜진 동안만 보여요)' }
      else if (red) { col = '#c0392b'; msg0 = '오늘 오류로 끝난 판이 ' + red + '번 있어요' + (yel ? ' · 의심 ' + yel + '번' : '') }
      else if (yel) { col = '#d4a017'; msg0 = '오늘 의심스러운 판이 ' + yel + '번 있어요' }
      else { col = '#2e8b57'; msg0 = '오늘은 이상하게 끝난 판이 없어요' }
      box.appendChild(el('div', 'background:' + col + ';color:#fff;font:900 17px sans-serif;padding:10px 14px', msg0));
      var body = el('div', 'overflow:auto;padding:10px 14px;font-size:14px;line-height:1.5');
      body.appendChild(el('div', 'font-weight:900;margin:4px 0', '이상하게 끝난 판 (최근 ' + Z.bad.length + '건)'));
      if (!Z.bad.length) body.appendChild(el('div', 'color:#bfae90', '없음'));
      Z.bad.slice().reverse().forEach(function (b) {
        var r = el('div', 'border-left:6px solid ' + (b.lv === 'r' ? '#c0392b' : '#d4a017') + ';background:#3a2718;margin:5px 0;padding:6px 9px');
        r.appendChild(el('div', 'font-weight:800', b.when + ' · ' + gname(b.gid)));
        r.appendChild(el('div', 'color:#e8d6b8', b.why.join(' / ')));
        body.appendChild(r);
      });
      var env = Z.env();
      body.appendChild(el('div', 'font-weight:900;margin:12px 0 4px', '이 기기'));
      body.appendChild(el('div', 'color:#e8d6b8', env.os + ' · 크롬 ' + env.chrome + ' · 화면 ' + env.scr + ' · ' + env.pwa + (env.mem ? ' · 메모리 ' + env.mem : '') + (env.heap ? ' · 사용 ' + env.heap : '') + ' · 저장 ' + env.store + ' (' + Z.saveMs + 'ms) · ' + env.ver));
      if (!lock) {
        body.appendChild(el('div', 'font-weight:900;margin:12px 0 4px', '최근 기록'));
        var pre = el('pre', 'white-space:pre-wrap;word-break:break-all;font:12px/1.45 ui-monospace,monospace;background:#1b120b;padding:8px;border-radius:6px;margin:0;color:#d9c8aa;max-height:34vh;overflow:auto');
        pre.textContent = Z.ev.slice(-40).reverse().map(function (e) { return e[1].slice(6) + ' ' + e[2] + ' ' + e[3] + ' ' + e[5] }).join('\n');
        body.appendChild(pre);
      }
      box.appendChild(body);
      var bar = el('div', 'display:flex;flex-wrap:wrap;justify-content:center;padding:8px;border-top:2px solid #4a2e12;background:#24180f');
      var msg = el('div', 'width:100%;text-align:center;font-weight:800;min-height:20px;color:#ffd27a', '');
      var b1 = el('button', BTN, '수리 요청서 복사'); b1.type = 'button';
      b1.onclick = function () {
        var t = Z.report(lock);
        function ok() { msg.textContent = '복사했어요. Claude 채팅에 붙여 넣어 주세요.' }
        function manual() { var ta = el('textarea', 'width:100%;height:30vh;font:11px monospace'); ta.value = t; body.appendChild(ta); ta.focus(); ta.select(); var done = false; try { done = document.execCommand('copy') } catch (e) { } msg.textContent = done ? '복사했어요. Claude 채팅에 붙여 넣어 주세요.' : '아래 글을 길게 눌러 전체 선택 후 복사해 주세요' }
        try { navigator.clipboard.writeText(t).then(ok, manual) } catch (e) { manual() }
      };
      bar.appendChild(msg); bar.appendChild(b1);
      if (!lock) {
        var b2 = el('button', BTN, '기록 지우기'); b2.type = 'button';
        b2.onclick = function () { if (b2.dataset.k) { Z.ev = []; Z.bad = []; Z.dirty = true; log('CLEARED', '', ''); save(true); ov.remove(); Z.open(); return } b2.dataset.k = 1; b2.textContent = '한 번 더 누르면 지워요'; setTimeout(function () { b2.dataset.k = ''; b2.textContent = '기록 지우기' }, 3000) };
        bar.appendChild(b2);
      }
      var b3 = el('button', BTN, '닫기'); b3.type = 'button'; b3.onclick = function () { ov.remove() };
      bar.appendChild(b3);
      box.appendChild(bar); ov.appendChild(box); host().appendChild(ov);
      log('VIEW', '', lock ? '잠금 화면' : '');
    } catch (e) { try { alert('진단 화면을 열지 못했어요') } catch (x) { } }
  };
  /* 관리자 진입: 3초 누르고 → '진단 열기' 한 번 더 (아이들이 실수로 못 열게) */
  Z.hold = function (target) {
    try {
      if (!target || target.__zh) return; target.__zh = 1;
      var tm = 0;
      function cancel() { clearTimeout(tm); tm = 0 }
      target.addEventListener('pointerdown', function () {
        cancel(); tm = setTimeout(function () {
          var d = el('div', 'position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:2147483001;background:#2b1d12;border:3px solid #6b4423;border-radius:10px;padding:14px;text-align:center;color:#f3e6cf;font:800 15px sans-serif');
          d.appendChild(el('div', 'margin-bottom:6px', '관리자 진단'));
          var a = el('button', BTN, '진단 열기'), c = el('button', BTN, '취소'); a.type = c.type = 'button';
          a.onclick = function () { d.remove(); Z.open() }; c.onclick = function () { d.remove() };
          d.appendChild(a); d.appendChild(c); host().appendChild(d); setTimeout(function () { try { d.remove() } catch (e) { } }, 8000);
        }, 3000)
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (k) { target.addEventListener(k, cancel) });
    } catch (e) { }
  };

  Z.bind();
  if (!Z.timer) Z.timer = (typeof _si === 'function' ? _si : setInterval)(function () { try { save() } catch (e) { } }, 5000);
  try { W.dispatchEvent(new Event('zbox-ready')) } catch (e) { }
})();
