/* THÁP QUÀ NOEL: xếp hộp quà thật khít để lên cao */
(function () {
  'use strict';

  var NOEL = window.NOEL || {};
  var GOAL = NOEL.tangMoQua || 10;
  var PHOTOS = NOEL.anh || [];
  var RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mix(h1, h2, t) { var a = hex(h1), b = hex(h2); return 'rgb(' + Math.round(lerp(a[0], b[0], t)) + ',' + Math.round(lerp(a[1], b[1], t)) + ',' + Math.round(lerp(a[2], b[2], t)) + ')'; }

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('noel_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('noel_' + k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ------------------------------------------------------------------
     ÂM THANH (tự tạo bằng WebAudio, không cần file nhạc)
     ------------------------------------------------------------------ */
  var Snd = (function () {
    var ac = null, master = null, delay = null, nbuf = null, muted = !!store.get('muted', false), jb = 0;
    var JB = [659.25, 659.25, 659.25, 659.25, 659.25, 659.25, 659.25, 783.99, 523.25, 587.33, 659.25,
      698.46, 698.46, 698.46, 698.46, 698.46, 659.25, 659.25, 659.25, 659.25, 659.25, 587.33, 587.33, 659.25, 587.33, 783.99];
    var PENT = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    function init() {
      if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC();
      master = ac.createGain(); master.gain.value = muted ? 0 : 0.8;
      var comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
      delay = ac.createDelay(); delay.delayTime.value = 0.19;
      var fb = ac.createGain(); fb.gain.value = 0.28;
      var wet = ac.createGain(); wet.gain.value = 0.32;
      delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
      nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      var d = nbuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    function bell(f, t0, dur, vol) {
      if (!ac) return; var t = ac.currentTime + (t0 || 0);
      [[1, 1], [2.01, 0.34], [3.5, 0.1]].forEach(function (p) {
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = f * p[0];
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * p[1], t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(master); g.connect(delay);
        o.start(t); o.stop(t + dur + 0.05);
      });
    }
    function thud(vol) {
      if (!ac) return; var t = ac.currentTime;
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.16);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.22);
      var s = ac.createBufferSource(); s.buffer = nbuf;
      var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
      var g2 = ac.createGain(); g2.gain.setValueAtTime(vol * 0.5, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      s.connect(f); f.connect(g2); g2.connect(master); s.start(t); s.stop(t + 0.1);
    }
    function swish(vol, f0, f1, dur) {
      if (!ac) return; var t = ac.currentTime;
      var s = ac.createBufferSource(); s.buffer = nbuf;
      var f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
    }
    return {
      init: init,
      setMuted: function (m) { muted = m; store.set('muted', m); if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ac.currentTime, 0.03); },
      isMuted: function () { return muted; },
      drop: function (n) { thud(0.42); bell(PENT[n % PENT.length], 0.02, 0.5, 0.07); },
      perfect: function () { bell(JB[jb % JB.length], 0, 1.1, 0.2); bell(JB[jb % JB.length] * 2, 0.02, 0.6, 0.05); jb++; },
      cut: function () { swish(0.16, 2600, 600, 0.22); },
      miss: function () { swish(0.22, 1800, 200, 0.5); bell(311.13, 0.1, 0.8, 0.12); bell(233.08, 0.3, 1, 0.12); },
      over: function () { bell(392, 0.15, 0.7, 0.1); bell(329.63, 0.4, 0.7, 0.1); bell(261.63, 0.65, 1.2, 0.12); },
      win: function () { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { bell(f, i * 0.11, 1.4, 0.15); }); },
      milestone: function () { bell(880, 0, 0.7, 0.12); bell(1318.5, 0.12, 0.9, 0.12); },
      coal: function () { thud(0.5); bell(196, 0, 0.6, 0.1); bell(207.65, 0.02, 0.6, 0.08); },
      star: function () { bell(783.99, 0, 0.5, 0.13); bell(1046.5, 0.08, 0.5, 0.13); bell(1568, 0.16, 0.9, 0.13); },
      chime: function () { bell(1318.5, 0, 0.7, 0.13); bell(1760, 0.09, 0.9, 0.11); },
      santa: function () { for (var i = 0; i < 5; i++) bell(2093 + (i % 2) * 180, i * 0.07, 0.25, 0.045); },
      gust: function () { swish(0.15, 400, 1800, 0.9); },
      fly: function () { swish(0.14, 500, 2400, 0.4); },
      flip: function () { bell(1046.5, 0, 0.5, 0.1); bell(1568, 0.07, 0.7, 0.09); bell(2093, 0.14, 0.5, 0.06); },
      tick: function () { bell(1175, 0, 0.12, 0.07); },
      jingle: function () { var f = PENT[Math.floor(Math.random() * PENT.length)]; bell(f, 0, 1, 0.16); }
    };
  })();

  /* ------------------------------------------------------------------
     CANVAS VÀ THÔNG SỐ
     ------------------------------------------------------------------ */
  var stage = $('#stage'), cv = $('#game'), ctx = cv.getContext('2d');
  var W = 360, H = 640, S = 1, DPR = 1;
  var BH = 34, BASE_W = 150, MAX_W = 160, PERFECT = 5, GROW = 6;
  var INK = '#1B1030';
  var COLORS = [
    { b: '#E63946', r: '#FFE29A', l: '#FF6B76' },
    { b: '#2A9D5C', r: '#FFF3D6', l: '#4FC084' },
    { b: '#FFC857', r: '#E63946', l: '#FFDE8F' },
    { b: '#3D7BE0', r: '#FFF3D6', l: '#6C9CF0' },
    { b: '#FFF6E5', r: '#E63946', l: '#FFFFFF' },
    { b: '#9B6BE0', r: '#FFE29A', l: '#B994F2' },
    { b: '#BFE6FF', r: '#FFFFFF', l: '#E6F5FF' },
    { b: '#FF8FB1', r: '#FFF3D6', l: '#FFB6CB' },
    { b: '#6B3FA0', r: '#FFC857', l: '#8F66C4' }
  ];

  function groundY() { return H - 96; }
  function resize() {
    var r = stage.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(r.width * DPR); cv.height = Math.round(r.height * DPR);
    S = r.width / W; H = r.height / S;
    for (var i = 0; i < stars.length; i++) { if (stars[i].y > H) stars[i].y = rnd(0, H * 0.8); }
  }

  /* ------------------------------------------------------------------
     TRẠNG THÁI
     ------------------------------------------------------------------ */
  var mode = 'title';            // title, play, dying, over, reveal
  var tower = [], cur = null, debris = [], fx = [];
  var cam = 0, camT = 0, combo = 0, shake = 0, T = 0, tapLock = 0, drops = 0;
  var best = store.get('best', 0), unlocked = !!store.get('unlocked', false);
  var board = store.get('board', []);
  var lastScore = 0, lastName = store.get('name', '');
  var stars = [], flakes = [], clouds = [], sleigh = null, sleighT = rnd(4, 7);
  var items = [], santa = null, assist = false, bonusW = 0, lastSpecial = false, shown = {};
  var windK = 0, stormK = 0, swayAmp = 0, swayS = 0, stormFlakes = [], streaks = [];

  for (var i = 0; i < 60; i++) stars.push({ x: rnd(0, W), y: rnd(0, 560), r: rnd(0.6, 1.8), p: rnd(0, 6.28) });
  var nFlakes = RM ? 28 : 72;
  for (var j = 0; j < nFlakes; j++) flakes.push({ x: rnd(0, W), y: rnd(0, 700), r: rnd(1, 3.2), vy: rnd(18, 48), ph: rnd(0, 6.28), sw: rnd(8, 22) });
  for (var q = 0; q < 90; q++) stormFlakes.push({ x: rnd(0, W), y: rnd(0, 700), vx: rnd(120, 230), vy: rnd(150, 300) });
  for (var w = 0; w < 9; w++) streaks.push({ x: rnd(0, W + 120), y: rnd(120, 560), len: rnd(40, 90), sp: rnd(240, 380) });
  for (var k = 0; k < 7; k++) clouds.push({ x: rnd(-40, W), wy: 260 + k * 210 + rnd(-40, 40), s: rnd(0.7, 1.5), sp: rnd(2, 7) });

  function resetTower() {
    tower = [{ x: (W - BASE_W) / 2, w: BASE_W, base: true, sq: 1 }];
    cur = null; debris = []; combo = 0; cam = 0; camT = 0; shake = 0;
    items = []; santa = null; assist = false; bonusW = 0; lastSpecial = false; shown = {};
    windK = 0; stormK = 0; swayAmp = 0; swayS = 0;
  }
  // độ lắc của tầng i khi có gió: tầng càng cao càng lắc mạnh
  function swayOff(i) { return i <= 4 ? 0 : swayAmp * swayS * 0.75 * Math.pow(Math.min(1, (i - 4) / 18), 1.3); }
  resetTower();

  function score() { return tower.length - 1; }

  var SPECIAL = {
    ice: 'Hộp băng, trượt rất nhanh',
    wobble: 'Hộp nhún, lúc nhanh lúc chậm',
    prank: 'Hộp tinh nghịch, đổi hướng bất ngờ'
  };
  function newCur() {
    var n = tower.length, top = tower[n - 1];
    var dir = n % 2 ? 1 : -1;
    var type = 'normal';
    if (n >= 7 && !lastSpecial && Math.random() < 0.24) type = ['ice', 'wobble', 'prank'][Math.floor(Math.random() * 3)];
    lastSpecial = type !== 'normal';
    var v = Math.min(340, 125 + (n - 1) * 6.5) * (stormK > 0.5 ? 1.1 : 1);
    if (type === 'ice') v *= 1.5;
    cur = {
      w: top.w, dir: dir, x: dir > 0 ? 0 : W - top.w, v: v, t: 0, type: type,
      ci: type === 'ice' ? 6 : type === 'wobble' ? 7 : type === 'prank' ? 8 : (n - 1) % 6,
      flips: type === 'prank' ? (Math.random() < 0.5 ? 1 : 2) : 0, flipT: rnd(0.45, 0.9),
      falling: false, vy: 0, rot: 0, vr: 0, a: 1
    };
    if (type !== 'normal') { ftext(W / 2, 250, SPECIAL[type], '#FFFFFF', true); Snd.tick(); }
  }

  /* ------------------------------------------------------------------
     HIỆU ỨNG
     ------------------------------------------------------------------ */
  function spark(x, y, c, scr) {
    fx.push({ k: 'spark', x: x, y: y, vx: rnd(-90, 90), vy: rnd(40, 170), g: -260, life: 0, max: rnd(0.5, 0.95), s: rnd(3, 7), c: c, rot: rnd(0, 6), vr: rnd(-6, 6), scr: scr });
  }
  function confetti(x, y, n, scr) {
    var cols = ['#E63946', '#FFC857', '#2A9D5C', '#3D7BE0', '#FFF6E5', '#FF8FB1', '#9B6BE0'];
    for (var i = 0; i < n; i++) {
      var a = rnd(0, 6.283), sp = rnd(120, 430);
      fx.push({ k: 'conf', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * (scr ? -1 : 1) + (scr ? -160 : 160), g: scr ? 520 : -520, life: 0, max: rnd(1.3, 2.4), s: rnd(5, 9), c: cols[i % cols.length], rot: rnd(0, 6), vr: rnd(-10, 10), scr: scr });
    }
  }
  function puff(x, y, n) {
    for (var i = 0; i < n; i++) fx.push({ k: 'puff', x: x + rnd(-8, 8), y: y, vx: rnd(-50, 50), vy: rnd(8, 40), g: 0, life: 0, max: rnd(0.35, 0.7), s: rnd(4, 9), c: '#FFFFFF' });
  }
  function ring(x, y, c) { fx.push({ k: 'ring', x: x, y: y, life: 0, max: 0.55, c: c }); }
  function ftext(x, y, txt, c, scr) {
    for (var i = fx.length - 1; i >= 0; i--) if (fx[i].k === 'text') fx.splice(i, 1);
    fx.push({ k: 'text', x: x, y: y, vx: 0, vy: scr ? -26 : 46, g: 0, life: 0, max: scr ? 1.6 : 1.1, txt: txt, c: c, scr: scr });
  }

  function star(c, x, y, r, rot) {
    c.beginPath();
    for (var i = 0; i < 8; i++) {
      var a = rot + i * Math.PI / 4, rr = i % 2 ? r * 0.28 : r;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
  }

  /* ------------------------------------------------------------------
     VẼ HỘP QUÀ
     ------------------------------------------------------------------ */
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  function drawBadge(type, cy) {
    ctx.fillStyle = '#FFF6E5'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, cy, 8.5, 0, 6.283); ctx.fill(); ctx.stroke();
    if (type === 'ice') {
      for (var k = 0; k < 3; k++) { var a = k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 5.2, cy + Math.sin(a) * 5.2); ctx.lineTo(-Math.cos(a) * 5.2, cy - Math.sin(a) * 5.2); ctx.stroke(); }
    } else if (type === 'wobble') {
      ctx.beginPath(); ctx.moveTo(-5.5, cy); ctx.quadraticCurveTo(-2.7, cy - 6, 0, cy); ctx.quadraticCurveTo(2.7, cy + 6, 5.5, cy); ctx.stroke();
    } else {
      ctx.font = '800 13px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText('?', 0, cy + 4.5); ctx.textAlign = 'start';
    }
  }
  // (x, y) là góc trên trái của hộp trên màn hình
  function drawBox(x, y, w, h, ci, o) {
    o = o || {};
    var col = COLORS[ci], sq = o.sq || 1;
    ctx.save();
    ctx.translate(x + w / 2, y + h);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale(1 / sq, sq);
    if (o.a !== undefined) ctx.globalAlpha = o.a;
    var lx = -w / 2, ly = -h;
    if (o.base) {
      // bệ tuyết
      ctx.fillStyle = '#EAF6FF'; rr(ctx, lx, ly, w, h, 8); ctx.fill();
      ctx.fillStyle = '#BFE0F5'; ctx.fillRect(lx + 3, ly + h - 11, w - 6, 8);
      ctx.fillStyle = '#FFFFFF';
      for (var b = 0; b < 4; b++) { ctx.beginPath(); ctx.arc(lx + w * (0.14 + b * 0.24), ly + 3, 9 + (b % 2) * 3, Math.PI, 0); ctx.fill(); }
      ctx.lineWidth = 3.5; ctx.strokeStyle = INK; rr(ctx, lx, ly, w, h, 8); ctx.stroke();
      ctx.restore(); return;
    }
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = 20; }
    rr(ctx, lx, ly, w, h, 6); ctx.fillStyle = col.b; ctx.fill();
    ctx.shadowBlur = 0;
    var rw = Math.min(11, w * 0.4);
    ctx.fillStyle = col.r; ctx.fillRect(-rw / 2, ly, rw, h);
    // nắp
    ctx.fillStyle = col.l; rr(ctx, lx - 2, ly, w + 4, 10, 4); ctx.fill();
    ctx.fillStyle = col.r; ctx.fillRect(-rw / 2, ly, rw, 10);
    // bóng sáng
    if (w > 30) { ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(lx + 6, ly + 15, 4, h - 22); }
    ctx.lineWidth = 3.5; ctx.strokeStyle = INK; rr(ctx, lx, ly, w, h, 6); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(lx, ly + 10); ctx.lineTo(lx + w, ly + 10); ctx.stroke();
    if (o.icon && o.icon !== 'normal' && w > 34) drawBadge(o.icon, ly + 23);
    if (o.bow) {
      ctx.fillStyle = col.r; ctx.lineWidth = 3; ctx.strokeStyle = INK;
      for (var s = -1; s <= 1; s += 2) {
        ctx.save(); ctx.translate(0, ly - 1); ctx.rotate(s * 0.55);
        ctx.beginPath(); ctx.ellipse(s * 7, -4, 9, 5.5, 0, 0, 6.283); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, ly - 1, 4.2, 0, 6.283); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------
     VẼ PHÔNG NỀN
     ------------------------------------------------------------------ */
  var PAL = [['#0B1138', '#243A7A'], ['#3B2A78', '#C45A9C'], ['#FF9A6B', '#FFE3AE']];
  function skyColors(alt) {
    var t = clamp(alt, 0, 1) * 2, i = Math.min(1, Math.floor(t)), f = t - i;
    return [mix(PAL[i][0], PAL[i + 1][0], f), mix(PAL[i][1], PAL[i + 1][1], f)];
  }
  function wy2s(wy) { return groundY() + cam - wy; }

  function drawSky() {
    var alt = cam / 1100, c = skyColors(alt);
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
    ctx.fillStyle = g; ctx.fillRect(-14, -14, W + 28, H + 28);
    var sa = clamp(1 - alt * 1.5, 0, 1);
    if (sa > 0) {
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i], tw = 0.55 + 0.45 * Math.sin(T * 1.6 + s.p);
        ctx.globalAlpha = sa * tw; ctx.fillStyle = '#FFF6E5';
        ctx.beginPath(); ctx.arc(s.x, (s.y + cam * 0.12) % (H * 0.85), s.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = sa;
      var my = 96 + cam * 0.16;
      ctx.fillStyle = '#FFF3C4'; ctx.beginPath(); ctx.arc(W * 0.8, my, 26, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(224,200,130,.55)';
      ctx.beginPath(); ctx.arc(W * 0.8 - 8, my - 6, 5, 0, 6.283); ctx.arc(W * 0.8 + 9, my + 8, 3.6, 0, 6.283); ctx.arc(W * 0.8 + 4, my - 12, 2.6, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // mây
    ctx.fillStyle = 'rgba(255,255,255,' + (0.14 + clamp(alt, 0, 1) * 0.3) + ')';
    for (var m = 0; m < clouds.length; m++) {
      var cl = clouds[m], sy = groundY() + cam * 0.5 - cl.wy;
      if (sy < -60 || sy > H + 60) continue;
      var cx = cl.x + T * cl.sp, x = ((cx % (W + 160)) + (W + 160)) % (W + 160) - 80;
      ctx.beginPath(); ctx.arc(x, sy, 16 * cl.s, 0, 6.283); ctx.arc(x + 18 * cl.s, sy + 3, 13 * cl.s, 0, 6.283); ctx.arc(x - 18 * cl.s, sy + 4, 12 * cl.s, 0, 6.283); ctx.fill();
    }
  }

  function drawGround() {
    var gy = groundY() + cam;
    if (gy > H + 120) return;
    // đồi xa
    ctx.fillStyle = '#7FA2D8';
    ctx.beginPath(); ctx.moveTo(-20, H + 30); ctx.lineTo(-20, gy - 38);
    for (var x = -20; x <= W + 20; x += 20) ctx.lineTo(x, gy - 38 - Math.sin(x * 0.02 + 1) * 14 - Math.sin(x * 0.05) * 5);
    ctx.lineTo(W + 20, H + 30); ctx.closePath(); ctx.fill();
    // thông xa
    ctx.fillStyle = '#2C5B6E';
    [[34, 0.9], [76, 0.7], [292, 1], [330, 0.75]].forEach(function (p) { pine(p[0], gy - 36, p[1] * 40); });
    // nhà
    var hx = 28, hy = gy - 8;
    ctx.save();
    ctx.fillStyle = '#C97B4A'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    rr(ctx, hx, hy - 46, 62, 46, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E63946'; ctx.beginPath(); ctx.moveTo(hx - 8, hy - 44); ctx.lineTo(hx + 31, hy - 78); ctx.lineTo(hx + 70, hy - 44); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(hx - 4, hy - 47); ctx.lineTo(hx + 31, hy - 77); ctx.lineTo(hx + 66, hy - 47); ctx.quadraticCurveTo(hx + 50, hy - 52, hx + 31, hy - 58); ctx.quadraticCurveTo(hx + 12, hy - 52, hx - 4, hy - 47); ctx.fill();
    var glow = 0.75 + Math.sin(T * 2.2) * 0.12;
    ctx.fillStyle = 'rgba(255,214,102,' + glow + ')'; rr(ctx, hx + 8, hy - 34, 16, 18, 3); ctx.fill(); ctx.stroke(); rr(ctx, hx + 38, hy - 34, 16, 18, 3); ctx.fill(); ctx.stroke();
    ctx.restore();
    // cột đèn
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(W - 56, gy); ctx.lineTo(W - 56, gy - 64); ctx.stroke();
    ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.arc(W - 56, gy - 70, 8, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,224,138,.16)'; ctx.beginPath(); ctx.arc(W - 56, gy - 70, 30, 0, 6.283); ctx.fill();
    // thông gần
    ctx.fillStyle = '#1F8A4C'; pine(W - 24, gy - 8, 56, true); pine(104, gy - 4, 42, true);
    // nền tuyết
    ctx.fillStyle = '#F4FAFF'; ctx.fillRect(-14, gy, W + 28, H - gy + 30);
    ctx.fillStyle = '#D6EBFA'; ctx.fillRect(-14, gy + 26, W + 28, H + 30);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-14, gy); ctx.lineTo(W + 14, gy); ctx.stroke();
  }
  function pine(x, y, h, outline) {
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + h * 0.36, y - h * 0.4); ctx.lineTo(x + h * 0.22, y - h * 0.4);
    ctx.lineTo(x + h * 0.42, y); ctx.lineTo(x - h * 0.42, y); ctx.lineTo(x - h * 0.22, y - h * 0.4); ctx.lineTo(x - h * 0.36, y - h * 0.4); ctx.closePath(); ctx.fill();
    if (outline) { ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
  }

  function drawSleigh(s, sc) {
    if (!s) return;
    sc = sc || 0.8; ctx.save(); ctx.translate(s.x, s.y + (s.bob !== undefined ? Math.sin(s.bob * 4) * 3 : 0)); ctx.scale(s.dir * sc, sc);
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // dây kéo
    ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(-52, 2); ctx.moveTo(-52, 2); ctx.lineTo(-96, 0); ctx.stroke();
    // tuần lộc
    [-56, -100].forEach(function (rx, i) {
      var bob = Math.sin(T * 7 + i) * 2;
      ctx.save(); ctx.translate(rx, bob);
      ctx.fillStyle = '#9A6A43'; rr(ctx, -14, -6, 26, 13, 6); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-18, -10, 7, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-20, -16); ctx.lineTo(-24, -26); ctx.moveTo(-17, -16); ctx.lineTo(-15, -27); ctx.stroke();
      if (i === 1) { ctx.fillStyle = '#E63946'; ctx.beginPath(); ctx.arc(-25, -9, 3.4, 0, 6.283); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(-8, 7); ctx.lineTo(-10, 15); ctx.moveTo(6, 7); ctx.lineTo(9, 15); ctx.stroke();
      ctx.restore();
    });
    // xe
    ctx.fillStyle = '#E63946'; ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(22, -2); ctx.quadraticCurveTo(30, 8, 18, 12); ctx.lineTo(-10, 12); ctx.quadraticCurveTo(-18, 6, -14, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#FFC857'; ctx.beginPath(); ctx.moveTo(-14, 16); ctx.lineTo(24, 16); ctx.quadraticCurveTo(32, 16, 28, 10); ctx.stroke();
    // ông già Noel
    ctx.strokeStyle = INK; ctx.fillStyle = '#FFE3C4'; ctx.beginPath(); ctx.arc(4, -10, 7, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(4, -6, 5.5, 0.1, 3.05); ctx.fill();
    ctx.fillStyle = '#E63946'; ctx.beginPath(); ctx.moveTo(-3, -13); ctx.lineTo(5, -26); ctx.lineTo(12, -13); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(5, -26, 3, 0, 6.283); ctx.fill();
    ctx.restore();
  }

  function drawItem(t, x, y, rot, sc) {
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (sc) ctx.scale(sc, sc);
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
    if (t === 'coal') {
      ctx.fillStyle = '#3B3B4F'; ctx.beginPath();
      for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, r = i % 2 ? 11 : 13.5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(-4.5, -1.5, 3.2, 0, 6.283); ctx.arc(4.5, -1.5, 3.2, 0, 6.283); ctx.fill();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-4, -1, 1.5, 0, 6.283); ctx.arc(5, -1, 1.5, 0, 6.283); ctx.fill();
      ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-8, -7); ctx.lineTo(-2, -4.5); ctx.moveTo(8, -7); ctx.lineTo(2, -4.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 7, 3.4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    } else if (t === 'star') {
      ctx.shadowColor = '#FFE08A'; ctx.shadowBlur = 14; ctx.fillStyle = '#FFC857'; star(ctx, 0, 0, 15, -Math.PI / 2); ctx.fill(); ctx.shadowBlur = 0; ctx.stroke();
      ctx.fillStyle = '#FFF3C4'; star(ctx, 0, 0, 6.5, -Math.PI / 2); ctx.fill();
    } else {
      ctx.fillStyle = '#FFC857'; ctx.beginPath(); ctx.arc(0, -1, 10, Math.PI, 0); ctx.lineTo(12, 8); ctx.lineTo(-12, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 10.5, 3.3, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#FFC857'; ctx.beginPath(); ctx.arc(0, -12, 3, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-6, -4, 3, 8);
    }
    ctx.restore();
  }

  function drawSnow() {
    ctx.fillStyle = '#FFFFFF';
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i]; ctx.globalAlpha = 0.55 + f.r * 0.14;
      ctx.beginPath(); ctx.arc(f.x + Math.sin(T * 0.8 + f.ph) * f.sw, f.y, f.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------
     CẬP NHẬT
     ------------------------------------------------------------------ */
  function updateFx(dt) {
    for (var i = fx.length - 1; i >= 0; i--) {
      var p = fx[i]; p.life += dt;
      if (p.life >= p.max) { fx.splice(i, 1); continue; }
      if (p.k === 'ring' || p.k === 'text') { if (p.k === 'text') p.y += p.vy * dt; continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.vr) p.rot += p.vr * dt;
    }
  }
  function drawFx() {
    for (var i = 0; i < fx.length; i++) {
      var p = fx[i], t = p.life / p.max, sx = p.x, sy = p.scr ? p.y : wy2s(p.y);
      if (p.k === 'ring') {
        ctx.globalAlpha = 1 - t; ctx.strokeStyle = p.c; ctx.lineWidth = 5 * (1 - t) + 1;
        ctx.beginPath(); ctx.ellipse(sx, sy, 18 + t * 70, 7 + t * 20, 0, 0, 6.283); ctx.stroke();
      } else if (p.k === 'text') {
        ctx.globalAlpha = 1 - t * t; ctx.font = '800 22px "Baloo 2", sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.strokeText(p.txt, sx, sy - t * 12);
        ctx.fillStyle = p.c; ctx.fillText(p.txt, sx, sy - t * 12);
      } else if (p.k === 'spark') {
        ctx.globalAlpha = 1 - t; ctx.fillStyle = p.c; star(ctx, sx, sy, p.s * (1 - t * 0.5), p.rot); ctx.fill();
      } else if (p.k === 'conf') {
        ctx.globalAlpha = 1 - t * t; ctx.fillStyle = p.c; ctx.save(); ctx.translate(sx, sy); ctx.rotate(p.rot); ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
      } else if (p.k === 'puff') {
        ctx.globalAlpha = (1 - t) * 0.85; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(sx, sy, p.s * (0.6 + t), 0, 6.283); ctx.fill();
      }
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'start';
  }

  function pickType(n) {
    var cw = n >= 12 ? 0.58 : 0.42, r = Math.random();
    if (r < cw) return 'coal';
    return r < cw + (1 - cw) * 0.5 ? 'star' : 'bell';
  }
  function hitItem(it) {
    var x = it.x, y = it.y;
    if (it.t === 'coal') {
      var cutW = Math.min(cur.w * 0.32, cur.w - 26);
      if (cutW > 4) {
        var side = it.x < cur.x + cur.w / 2 ? -1 : 1, cutX = side < 0 ? cur.x : cur.x + cur.w - cutW;
        debris.push({ x: cutX, w: cutW, wy: (tower.length + 1) * BH, yoff: 0, vy: -140, vx: side * rnd(40, 90), rot: 0, vr: side * rnd(2, 4), a: 1, ci: cur.ci });
        if (side < 0) cur.x += cutW; cur.w -= cutW;
      }
      Snd.coal(); vib([20, 30]); shake = 9;
      for (var i = 0; i < 8; i++) spark(x, y, ['#FF6B76', '#FFFFFF', '#9A9AB5'][i % 3], true);
      ftext(x, y - 24, 'Ối, cục than', '#FF8A93', true);
    } else if (it.t === 'star') {
      assist = true; Snd.star(); vib(15);
      for (var j = 0; j < 12; j++) spark(x, y, ['#FFE08A', '#FFFFFF'][j % 2], true);
      ftext(x, y - 24, 'Sao: thả là khít', '#FFE08A', true);
    } else {
      bonusW = 14; Snd.chime(); vib(15);
      for (var k = 0; k < 10; k++) spark(x, y, ['#8EE3B5', '#FFFFFF'][k % 2], true);
      ftext(x, y - 24, 'Chuông: hộp sẽ to ra', '#8EE3B5', true);
    }
  }
  function updateHazards(dt, n) {
    if (n >= 4 && !santa) {
      santa = { x: -120, dir: 1, y: 150, next: 1.8, nextType: pickType(n), bob: 0 };
      sleigh = null; Snd.santa();
      if (!shown.santa) { shown.santa = 1; banner('Ông già Noel đến rồi'); }
    }
    if (santa) {
      var sp = 105 + Math.min(70, n * 3);
      santa.x += santa.dir * sp * dt; santa.bob += dt;
      if (santa.x > W + 90) santa.dir = -1; else if (santa.x < -90 && santa.dir < 0) santa.dir = 1;
      santa.next -= dt;
      if (santa.next <= 0 && santa.x > 26 && santa.x < W - 26) {
        items.push({ t: santa.nextType, x: santa.x, y: santa.y + 26, vy: 80, rot: 0, vr: rnd(-2, 2) });
        for (var s = 0; s < 4; s++) spark(santa.x + rnd(-8, 8), santa.y + 26, '#FFE08A', true);
        santa.nextType = pickType(n);
        santa.next = rnd(2.3, 3.7) * (stormK > 0.5 ? 0.85 : 1) * (n > 20 ? 0.85 : 1);
      }
    }
    var topScr = wy2s((tower.length + 1) * BH), surf = topScr + BH;
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i]; it.vy = Math.min(300, it.vy + 260 * dt); it.y += it.vy * dt; it.rot += it.vr * dt;
      if (cur && !cur.falling && it.y + 12 >= topScr && it.y - 12 <= surf && it.x >= cur.x - 8 && it.x <= cur.x + cur.w + 8) { hitItem(it); items.splice(i, 1); continue; }
      if (it.y > surf - 8) { for (var p = 0; p < 4; p++) fx.push({ k: 'puff', x: it.x + rnd(-6, 6), y: it.y, vx: rnd(-40, 40), vy: rnd(-30, 10), g: 0, life: 0, max: 0.4, s: rnd(3, 6), c: '#FFFFFF', scr: true }); items.splice(i, 1); }
    }
  }

  function update(dt) {
    T += dt;
    var n = score(), live = (mode === 'play' || mode === 'dying' || mode === 'reveal');
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i]; f.y += f.vy * dt; if (f.y > H + 6) { f.y = -6; f.x = rnd(0, W); }
    }
    // gió và bão tuyết
    windK += (((live && n >= 8) ? 1 : 0) - windK) * Math.min(1, dt * 1.5);
    var storm = (mode === 'play' || mode === 'reveal') && n >= 15 && (n % 15) < 5;
    stormK += ((storm ? 1 : 0) - stormK) * Math.min(1, dt * 1.2);
    swayAmp = windK * Math.min(30, 6 + Math.max(0, n - 8) * 2.2);
    swayS = Math.sin(T * 1.5) + 0.35 * Math.sin(T * 2.6 + 1);
    if (stormK > 0.02) {
      for (var sf = 0; sf < stormFlakes.length; sf++) {
        var q = stormFlakes[sf]; q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.y > H + 10 || q.x > W + 20) { q.y = -10; q.x = rnd(-60, W); }
      }
    }
    // xe tuần lộc trang trí (khi chưa có ông già Noel ném quà)
    if (!RM && !santa) {
      if (sleigh) {
        sleigh.x += sleigh.dir * 95 * dt;
        if (Math.random() < dt * 22) fx.push({ k: 'spark', x: sleigh.x - sleigh.dir * 130, y: sleigh.y + rnd(-6, 10), vx: -sleigh.dir * 20, vy: rnd(-20, 10), g: 0, life: 0, max: 0.8, s: rnd(2, 4), c: '#FFE08A', rot: 0, vr: 3, scr: true });
        if ((sleigh.dir > 0 && sleigh.x > W + 160) || (sleigh.dir < 0 && sleigh.x < -160)) { sleigh = null; sleighT = rnd(9, 16); }
      } else { sleighT -= dt; if (sleighT <= 0) { var d0 = Math.random() < 0.5 ? 1 : -1; sleigh = { dir: d0, x: d0 > 0 ? -150 : W + 150, y: rnd(110, 210) }; } }
    }

    if (mode === 'play') updateHazards(dt, n);
    if (mode === 'play' && cur) {
      cur.t += dt;
      var vv = cur.v;
      if (cur.type === 'wobble') vv *= 1 + 0.65 * Math.sin(cur.t * 5.2);
      if (cur.type === 'prank' && cur.flips > 0) { cur.flipT -= dt; if (cur.flipT <= 0) { cur.dir *= -1; cur.flips--; cur.flipT = rnd(0.5, 1); Snd.tick(); } }
      cur.x += cur.dir * vv * dt;
      if (cur.x <= 0) { cur.x = 0; cur.dir = 1; }
      else if (cur.x + cur.w >= W) { cur.x = W - cur.w; cur.dir = -1; }
    }
    if (mode === 'dying' && cur) {
      cur.vy += 1500 * dt; cur.x += cur.dir * 40 * dt; cur.rot += cur.vr * dt; cur.a = Math.max(0, cur.a - dt * 0.6);
      cur.yoff = (cur.yoff || 0) + cur.vy * dt;
    }
    for (var dd = debris.length - 1; dd >= 0; dd--) {
      var b = debris[dd]; b.vy += 1500 * dt; b.yoff += b.vy * dt; b.x += b.vx * dt; b.rot += b.vr * dt; b.a -= dt * 0.9;
      if (b.a <= 0 || b.yoff > 900) debris.splice(dd, 1);
    }
    for (var t = 0; t < tower.length; t++) { if (tower[t].sq !== 1) { tower[t].sq = lerp(tower[t].sq, 1, Math.min(1, dt * 14)); if (Math.abs(tower[t].sq - 1) < 0.003) tower[t].sq = 1; } }

    // máy quay
    if (mode !== 'title') camT = Math.max(0, (tower.length + 1) * BH - (groundY() - H * 0.5));
    else camT = 0;
    cam += (camT - cam) * Math.min(1, dt * 4.5);
    shake = Math.max(0, shake - dt * 30);
    updateFx(dt);
  }

  /* ------------------------------------------------------------------
     VẼ CẢ KHUNG HÌNH
     ------------------------------------------------------------------ */
  function draw() {
    ctx.setTransform(DPR * S, 0, 0, DPR * S, 0, 0);
    ctx.save();
    if (shake > 0 && !RM) ctx.translate(rnd(-shake, shake) * 0.35, rnd(-shake, shake) * 0.35);
    drawSky();
    drawSleigh(sleigh, 0.8);
    drawGround();
    // tháp
    for (var i = 0; i < tower.length; i++) {
      var b = tower[i], sy = wy2s((i + 1) * BH);
      if (sy > H + 10 || sy < -BH - 10) continue;
      drawBox(b.x + swayOff(i), sy, b.w, BH, b.base ? 0 : b.ci, { base: b.base, sq: b.sq, icon: b.type });
    }
    var ti = tower.length - 1, top = tower[ti], topX = top.x + swayOff(ti);
    // hộp đang di chuyển
    if (cur && (mode === 'play' || mode === 'reveal' || mode === 'dying')) {
      var cy = wy2s((tower.length + 1) * BH) + (cur.yoff || 0);
      var glow = assist ? '#FFE08A' : (bonusW > 0 ? '#8EE3B5' : null);
      drawBox(cur.x, cy, cur.w, BH, cur.ci, { bow: mode !== 'dying', rot: cur.rot, a: cur.a, icon: cur.type, glow: glow });
      if (mode === 'play') {
        // vạch gióng nhẹ để dễ canh (bão tuyết thì mờ đi)
        var ga = 0.22 * (1 - stormK);
        if (ga > 0.01) {
          ctx.globalAlpha = ga; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]);
          ctx.beginPath(); ctx.moveTo(topX, cy + BH); ctx.lineTo(topX, wy2s(tower.length * BH) + 2); ctx.moveTo(topX + top.w, cy + BH); ctx.lineTo(topX + top.w, wy2s(tower.length * BH) + 2); ctx.stroke();
          ctx.setLineDash([]); ctx.globalAlpha = 1;
        }
      }
    }
    for (var d = 0; d < debris.length; d++) {
      var q = debris[d];
      drawBox(q.x, wy2s(q.wy) + q.yoff, q.w, BH, q.ci, { rot: q.rot, a: Math.max(0, q.a) });
    }
    // ông già Noel và đồ rơi
    if (santa && mode !== 'title' && mode !== 'over') {
      drawSleigh(santa, 0.95);
      if (mode === 'play' && santa.next < 0.8 && santa.x > 10 && santa.x < W - 10) {
        var by = santa.y - 52;
        ctx.fillStyle = '#FFF6E5'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(santa.x, by, 19, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(santa.x - 6, by + 16); ctx.lineTo(santa.x, by + 25); ctx.lineTo(santa.x + 6, by + 16); ctx.fillStyle = '#FFF6E5'; ctx.fill();
        drawItem(santa.nextType, santa.x, by, 0, 0.8);
      }
    }
    for (var m = 0; m < items.length; m++) {
      var it = items[m], tgt = wy2s((tower.length + 1) * BH) + BH;
      ctx.globalAlpha = 0.28; ctx.strokeStyle = it.t === 'coal' ? '#FF6B76' : '#FFE08A'; ctx.lineWidth = 2; ctx.setLineDash([3, 7]);
      ctx.beginPath(); ctx.moveTo(it.x, it.y + 14); ctx.lineTo(it.x, tgt); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      drawItem(it.t, it.x, it.y, Math.sin(it.rot) * 0.35, 1);
    }
    drawFx();
    ctx.restore();
    drawSnow();
    // gió thổi ngang
    if (windK > 0.05) {
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.22 * windK) + ')'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (var w = 0; w < streaks.length; w++) {
        var s = streaks[w], x = ((s.x + T * s.sp) % (W + 160)) - 80;
        ctx.beginPath(); ctx.moveTo(x, s.y); ctx.lineTo(x + s.len, s.y - 3); ctx.stroke();
      }
    }
    // bão tuyết
    if (stormK > 0.02) {
      ctx.fillStyle = 'rgba(214,232,255,' + (0.2 * stormK) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 * stormK) + ')'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      ctx.beginPath();
      for (var z = 0; z < stormFlakes.length; z++) { var sf = stormFlakes[z]; ctx.moveTo(sf.x, sf.y); ctx.lineTo(sf.x + sf.vx * 0.05, sf.y + sf.vy * 0.05); }
      ctx.stroke();
    }
  }

  /* ------------------------------------------------------------------
     LUỒNG CHƠI
     ------------------------------------------------------------------ */
  var els = {
    title: $('#title'), hud: $('#hud'), score: $('#score'), goalBar: $('#goalBar'), goalFill: $('#goalFill'),
    hint: $('#hint'), pop: $('#pop'), popImg: $('#popImg'), popFloor: $('#popFloor'), popCap: $('#popCap'),
    over: $('#over'), overScore: $('#overScore'), overBest: $('#overBest'), overGoal: $('#overGoal'),
    overImg: $('#overImg'), overCap: $('#overCap'), nameForm: $('#nameForm'), nameInput: $('#nameInput'), overBoard: $('#overBoard'),
    boardModal: $('#boardModal'), boardList: $('#boardList'), boardEmpty: $('#boardEmpty'),
    gift: $('#gift'), toast: $('#toast'), mute: $('#mute'), openGift: $('#openGift'), giftLabel: $('#giftLabel')
  };
  var toastT = 0;
  function toast(msg) { els.toast.textContent = msg; els.toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { els.toast.classList.remove('show'); }, 1900); }
  var bannerT = 0;
  function banner(txt) {
    var b = $('#banner'); b.textContent = txt; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    clearTimeout(bannerT); bannerT = setTimeout(function () { b.classList.remove('show'); }, 1900);
  }
  function vib(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  function setScore(n, bump) {
    els.score.textContent = n;
    if (bump) { els.score.classList.remove('bump'); void els.score.offsetWidth; els.score.classList.add('bump'); }
    els.goalFill.style.width = clamp(n / GOAL, 0, 1) * 100 + '%';
  }
  function refreshGiftBtn() {
    els.openGift.classList.toggle('unlocked', unlocked);
    els.giftLabel.textContent = unlocked ? 'Quà Santa' : 'Xếp ' + GOAL + ' tầng';
    els.goalBar.classList.toggle('done', unlocked);
  }

  function startGame() {
    Snd.init(); Snd.tick();
    resetTower(); newCur(); drops = 0; lastScore = 0;
    mode = 'play'; tapLock = performance.now() + 260;
    els.title.classList.add('out');
    setTimeout(function () { els.title.hidden = true; els.title.classList.remove('out'); }, 300);
    els.over.hidden = true; els.hud.hidden = false; setScore(0);
    els.hint.hidden = store.get('seen', 0) >= 3;
    refreshGiftBtn();
  }

  function chip(x, w, side, wy, ci) {
    return { x: x, w: w, wy: wy, yoff: 0, vy: 0, vx: side * rnd(20, 60), rot: 0, vr: side * rnd(1.5, 3.2), a: 1, ci: ci };
  }
  function drop() {
    if (mode !== 'play' || !cur || performance.now() < tapLock) return;
    Snd.init();
    var ti = tower.length - 1, top = tower[ti], topX = top.x + swayOff(ti);
    var left = Math.max(cur.x, topX), right = Math.min(cur.x + cur.w, topX + top.w), ov = right - left;
    if (ov <= 2) { miss(); return; }
    var natural = Math.abs(cur.x - topX) <= PERFECT && Math.abs(cur.w - top.w) <= PERFECT;
    var perfect = natural || assist, wasAssist = assist; assist = false;
    var nx, nw, topWy = (tower.length + 1) * BH, grown = false, special = cur.type !== 'normal';
    if (perfect) {
      combo++;
      if (natural) { nx = topX; nw = top.w; }
      else { nw = Math.min(cur.w, top.w); nx = clamp(cur.x, topX, topX + top.w - nw); }
      if ((combo >= 3 || special) && nw < MAX_W) { var w2 = Math.min(MAX_W, nw + GROW); nx = clamp(nx - (w2 - nw) / 2, 0, W - w2); nw = w2; grown = true; }
    } else {
      combo = 0; nx = left; nw = ov;
      var lo = topX - cur.x, ro = (cur.x + cur.w) - (topX + top.w);
      if (lo > 1) debris.push(chip(cur.x, lo, -1, topWy, cur.ci));
      if (ro > 1) debris.push(chip(topX + top.w, ro, 1, topWy, cur.ci));
      Snd.cut();
    }
    if (bonusW > 0) { var w3 = Math.min(MAX_W, nw + bonusW); nx = clamp(nx - (w3 - nw) / 2, 0, W - w3); nw = w3; bonusW = 0; grown = true; }
    var cx = nx + nw / 2, idx = tower.length;
    tower.push({ x: nx - swayOff(idx), w: nw, sq: 0.8, ci: cur.ci, type: cur.type });
    drops++;
    var n = score();
    setScore(n, true);
    if (perfect) {
      Snd.perfect(); vib(28);
      ring(cx, topWy - BH * 0.1, '#FFE08A');
      for (var s = 0; s < (RM ? 4 : 12); s++) spark(cx + rnd(-nw / 2, nw / 2), topWy, ['#FFE08A', '#FFFFFF', '#FF8FB1'][s % 3]);
      ftext(cx, topWy + 62, special ? 'Thưởng' : (wasAssist && !natural ? 'Sao: khít' : (grown ? 'Hộp to ra' : (combo > 1 ? 'Khít x' + combo : 'Khít'))), grown ? '#8EE3B5' : '#FFE08A');
    } else {
      Snd.drop(n); vib(10);
      puff(cx, topWy - BH, 5);
      if (grown) ftext(cx, topWy + 62, 'Hộp to ra', '#8EE3B5');
    }
    puff(cx, topWy - BH, 3);
    shake = perfect ? 0 : 4;
    if (!els.hint.hidden && drops >= 1) { els.hint.hidden = true; store.set('seen', store.get('seen', 0) + 1); }
    if (n > best) { best = n; store.set('best', best); }
    newCur();
    if (n === 8 && !shown.wind) { shown.wind = 1; banner('Gió nổi lên'); Snd.gust(); }
    if (n >= 15 && n % 15 === 0 && !shown['s' + n]) { shown['s' + n] = 1; banner('Bão tuyết'); Snd.gust(); }
    if (n >= 20 && n % 15 === 5 && !shown['e' + n]) { shown['e' + n] = 1; banner('Qua bão rồi'); confetti(W / 2, 200, 30, true); Snd.milestone(); }
    if (n > 0 && n % 5 === 0) milestone(n);
    if (n >= GOAL && !unlocked) { unlocked = true; store.set('unlocked', true); refreshGiftBtn(); setTimeout(function () { reveal(true); }, 520); }
  }

  function miss() {
    items = []; assist = false; bonusW = 0;
    mode = 'dying'; cur.falling = true; cur.vy = 0; cur.vr = cur.dir * rnd(1.4, 2.4);
    Snd.miss(); vib([30, 40, 60]); shake = 10; combo = 0;
    setTimeout(gameOver, 950);
  }

  function pick(i) { return PHOTOS.length ? PHOTOS[i % PHOTOS.length] : null; }

  var popT = 0;
  function milestone(n) {
    var p = pick(Math.floor(n / 5) - 1 + Math.floor(Math.random() * 2)); if (!p) return;
    Snd.milestone();
    els.popImg.src = p.src; els.popFloor.textContent = 'Tầng ' + n; els.popCap.textContent = p.cap;
    els.pop.classList.remove('show'); void els.pop.offsetWidth; els.pop.classList.add('show');
    clearTimeout(popT); popT = setTimeout(function () { els.pop.classList.remove('show'); }, 2900);
    confetti(W / 2, 150, 24, true);
  }

  function gameOver() {
    mode = 'over'; Snd.over(); items = []; santa = null;
    var n = score(); lastScore = n;
    els.hud.hidden = true; els.hint.hidden = true;
    var p = pick(Math.floor(Math.random() * (PHOTOS.length || 1)));
    if (p) { els.overImg.src = p.src; els.overCap.textContent = p.cap; }
    els.overScore.textContent = n; els.overBest.textContent = best;
    if (unlocked) els.overGoal.textContent = '';
    else els.overGoal.textContent = n >= GOAL ? '' : 'Còn ' + (GOAL - n) + ' tầng nữa là mở quà';
    var qualifies = n > 0 && (board.length < 5 || n > board[board.length - 1].s);
    els.nameForm.hidden = !qualifies;
    if (qualifies) els.nameInput.value = lastName;
    renderBoard(els.overBoard, null);
    els.over.hidden = false;
  }

  function renderBoard(ol, mineIdx) {
    ol.innerHTML = '';
    board.forEach(function (r, i) {
      var li = document.createElement('li'); if (i === mineIdx) li.className = 'me';
      var a = document.createElement('i'); a.textContent = i + 1;
      var s = document.createElement('span'); s.textContent = r.n;
      var b = document.createElement('b'); b.textContent = r.s;
      li.appendChild(a); li.appendChild(s); li.appendChild(b); ol.appendChild(li);
    });
  }

  function goTitle() {
    Snd.tick();
    els.over.hidden = true; els.hud.hidden = true; els.gift.hidden = true; ovStop();
    resetTower(); mode = 'title'; els.title.hidden = false; refreshGiftBtn();
  }

  /* ------------------------------------------------------------------
     QUÀ CỦA SANTA BÍ MẬT
     ------------------------------------------------------------------ */
  function fillLetter() {
    $('#letterOpen').textContent = NOEL.loiMo || '';
    var body = $('#letterBody'); body.innerHTML = '';
    (NOEL.noiDung || []).forEach(function (t) { var p = document.createElement('p'); p.textContent = t; body.appendChild(p); });
    $('#letterHint').textContent = NOEL.goiY || '';
    $('#letterSign').textContent = NOEL.kyTen || '';
  }
  /* ------------------------------------------------------------------
     PHÁO GIẤY VÀ TUYẾT PHỦ LÊN TRÊN THIỆP QUÀ
     ------------------------------------------------------------------ */
  var OV = { cv: $('#overfx'), ctx: null, ps: [], snow: [], on: false, w: 0, h: 0, last: 0, dpr: 1 };
  function ovResize() {
    var r = stage.getBoundingClientRect(); OV.dpr = Math.min(window.devicePixelRatio || 1, 2);
    OV.w = r.width; OV.h = r.height; OV.cv.width = Math.round(r.width * OV.dpr); OV.cv.height = Math.round(r.height * OV.dpr);
  }
  function ovStart() {
    if (OV.on) return;
    OV.ctx = OV.cv.getContext('2d'); OV.cv.hidden = false; ovResize(); OV.ps = []; OV.snow = [];
    var n = RM ? 22 : 60;
    for (var i = 0; i < n; i++) OV.snow.push({ x: rnd(0, OV.w), y: rnd(-OV.h, OV.h), r: rnd(1.2, 3.2), vy: rnd(26, 62), ph: rnd(0, 6.28), sw: rnd(8, 22) });
    OV.on = true; OV.last = performance.now(); requestAnimationFrame(ovLoop);
  }
  function ovStop() { OV.on = false; OV.ps = []; if (OV.ctx) OV.ctx.clearRect(0, 0, OV.cv.width, OV.cv.height); OV.cv.hidden = true; }
  function ovBurst(x, y, n, up) {
    var cols = ['#E63946', '#FFC857', '#2A9D5C', '#3D7BE0', '#FFF6E5', '#FF8FB1', '#9B6BE0'];
    for (var i = 0; i < n; i++) {
      var a = up ? rnd(-2.5, -0.64) : rnd(0, 6.283), sp = rnd(160, 520);
      OV.ps.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, c: cols[i % cols.length], s: rnd(6, 11), rot: rnd(0, 6), vr: rnd(-12, 12), life: 0, max: rnd(1.4, 2.6) });
    }
  }
  function ovLoop(ts) {
    if (!OV.on) return;
    requestAnimationFrame(ovLoop);
    var dt = Math.min(0.05, Math.max(0, (ts - OV.last) / 1000)); OV.last = ts;
    var c = OV.ctx; c.setTransform(OV.dpr, 0, 0, OV.dpr, 0, 0); c.clearRect(0, 0, OV.w, OV.h);
    c.fillStyle = '#FFFFFF';
    for (var i = 0; i < OV.snow.length; i++) {
      var f = OV.snow[i]; f.y += f.vy * dt; f.ph += dt * 0.8;
      if (f.y > OV.h + 6) { f.y = -6; f.x = rnd(0, OV.w); }
      c.globalAlpha = 0.85; c.beginPath(); c.arc(f.x + Math.sin(f.ph) * f.sw, f.y, f.r, 0, 6.283); c.fill();
    }
    c.globalAlpha = 1;
    for (var j = OV.ps.length - 1; j >= 0; j--) {
      var p = OV.ps[j]; p.life += dt;
      if (p.life >= p.max || p.y > OV.h + 30) { OV.ps.splice(j, 1); continue; }
      p.vy += 780 * dt; p.vx *= 1 - dt * 0.9; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      var t = p.life / p.max; c.globalAlpha = 1 - t * t; c.fillStyle = p.c;
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, Math.abs(Math.cos(p.rot * 1.3)) * 0.8 + 0.2); c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s / 1.5); c.restore();
    }
    c.globalAlpha = 1;
  }
  function rectIn(el) { var r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2, w: r.width, h: r.height }; }

  /* ------------------------------------------------------------------
     BA PHIẾU QUÀ: bay ra từ hộp, bấm để lật
     ------------------------------------------------------------------ */
  var TICKET_ICONS = {
    bag: '<svg class="tk__ico" viewBox="0 0 40 40" aria-hidden="true"><path d="M8 7l2-3 2 3 2-3 2 3 2-3 2 3 2-3 2 3 2-3 2 3-1.6 28H9.6z" fill="#E63946" stroke="#1B1030" stroke-width="2.6" stroke-linejoin="round"/><circle cx="20" cy="22" r="6.2" fill="#FFC857" stroke="#1B1030" stroke-width="2.4"/><path d="M17.5 22h5" stroke="#1B1030" stroke-width="2.4" stroke-linecap="round"/></svg>',
    pop: '<svg class="tk__ico" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 24v13" stroke="#1B1030" stroke-width="6" stroke-linecap="round"/><path d="M20 24v13" stroke="#FFF6E5" stroke-width="2.2" stroke-linecap="round"/><circle cx="20" cy="15" r="11" fill="#FF8FB1" stroke="#1B1030" stroke-width="2.6"/><path d="M20 15m-2 0a2 2 0 1 1 4 0a5 5 0 1 1-8.5-3.5a8 8 0 1 1 11 8" fill="none" stroke="#FFF6E5" stroke-width="2.2" stroke-linecap="round"/></svg>',
    sock: '<svg class="tk__ico" viewBox="0 0 40 40" aria-hidden="true"><path d="M13 4h14v18l7 5.5c3 3 1.5 8.5-4 8.5H18c-5.5 0-6-4-5-7z" fill="#3D7BE0" stroke="#1B1030" stroke-width="2.6" stroke-linejoin="round"/><path d="M13 4h14v6H13z" fill="#FFF6E5" stroke="#1B1030" stroke-width="2.6" stroke-linejoin="round"/><path d="M14 16h12M14 21h12" stroke="#FFF6E5" stroke-width="2.4" stroke-linecap="round"/></svg>'
  };
  var GIFT_ICON = '<svg class="tk__ico" viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="17" width="28" height="18" rx="3" fill="#E63946" stroke="#1B1030" stroke-width="2.6"/><rect x="4" y="11" width="32" height="8" rx="3" fill="#FF6B76" stroke="#1B1030" stroke-width="2.6"/><path d="M20 11v24" stroke="#FFC857" stroke-width="4"/><path d="M20 11c-4-7-10-5-7.5-1M20 11c4-7 10-5 7.5-1" fill="none" stroke="#1B1030" stroke-width="2.6" stroke-linecap="round"/></svg>';
  var ICON_KEYS = ['bag', 'pop', 'sock'];
  var ticketTimers = [];

  function buildTickets() {
    var box = $('#tickets'); box.innerHTML = '';
    var list = NOEL.phieuQua || ['1 gói bim bim', '1 cây kẹo mút', '1 đôi tất'];
    list.forEach(function (txt, i) {
      var tk = document.createElement('div'); tk.className = 'tk';
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'tk__in';
      btn.setAttribute('aria-label', 'Phiếu quà số ' + (i + 1) + ', bấm để lật');
      btn.innerHTML =
        '<span class="tk__face tk__front">' + GIFT_ICON + '<span class="tk__ttl">Phiếu quà<small>số ' + (i + 1) + '</small></span><span class="tk__stub">Chạm<br>để lật</span></span>' +
        '<span class="tk__face tk__back">' + TICKET_ICONS[ICON_KEYS[i % 3]] + '<span class="tk__item"></span><span class="tk__stub">Số<br>' + (i + 1) + '</span></span>';
      $('.tk__item', btn).textContent = txt;
      btn.addEventListener('click', function () {
        if (!tk.classList.contains('landed')) return;
        var flipped = tk.classList.toggle('flipped');
        btn.setAttribute('aria-label', 'Phiếu quà số ' + (i + 1) + (flipped ? ': ' + txt : ', bấm để lật'));
        Snd.init(); Snd.flip(); vib(14);
        if (flipped) { var p = rectIn(tk); ovBurst(p.x, p.y, RM ? 14 : 38, false); }
      });
      tk.appendChild(btn); box.appendChild(tk);
    });
  }

  function flyTicket(tk, artEl, last, done) {
    var a = rectIn(artEl), t = rectIn(tk);
    var dx = a.x - t.x, dy = a.y - t.y + 6, rot = (Math.random() < 0.5 ? -1 : 1) * rnd(10, 22);
    tk.classList.add('on'); Snd.fly();
    var finish = function () {
      tk.classList.add('landed'); Snd.milestone(); vib(12);
      var p = rectIn(tk); ovBurst(p.x, p.y, RM ? 12 : 30, true);
      if (last) done();
    };
    if (RM || !tk.animate) { finish(); return; }
    var anim = tk.animate([
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.22) rotate(' + rot + 'deg)', opacity: 0, offset: 0 },
      { opacity: 1, offset: 0.14 },
      { transform: 'translate(' + dx * 0.3 + 'px,' + (dy * 0.3 - 46) + 'px) scale(1.07) rotate(' + (-rot * 0.4) + 'deg)', opacity: 1, offset: 0.58 },
      { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1, offset: 1 }
    ], { duration: 950, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
    anim.onfinish = function () { try { anim.commitStyles(); anim.cancel(); } catch (e) {} tk.style.opacity = 1; finish(); };
  }

  function runTickets(card) {
    ticketTimers.forEach(clearTimeout); ticketTimers = [];
    var tks = $$('.tk', card), art = $('#giftArt');
    var showLetter = function () { ticketTimers.push(setTimeout(function () { card.classList.add('letter-on'); }, 450)); };
    if (!tks.length) { showLetter(); return; }
    tks.forEach(function (tk, i) {
      ticketTimers.push(setTimeout(function () { flyTicket(tk, art, i === tks.length - 1, showLetter); }, 950 + i * 650));
    });
  }

  var giftFrom = 'title';
  function reveal(fromGame) {
    giftFrom = fromGame ? 'game' : 'title';
    if (fromGame) { mode = 'reveal'; }
    fillLetter();
    var card = $('.card--gift', els.gift); card.classList.remove('open', 'letter-on'); void card.offsetWidth;
    $('#giftClose').textContent = fromGame ? 'Tiếp tục xếp' : 'Đóng';
    buildTickets();
    els.gift.hidden = false; els.gift.scrollTop = 0;
    ovStart();
    Snd.win(); vib([40, 60, 40]);
    setTimeout(function () { card.classList.add('open'); }, 350);
    runTickets(card);
    ovBurst(OV.w / 2, OV.h * 0.3, RM ? 20 : 60, true);
    var burst = function () { confetti(W / 2, H * 0.34, RM ? 20 : 70, true); };
    burst(); setTimeout(burst, 380); setTimeout(burst, 800);
  }
  function closeGift() {
    els.gift.hidden = true; Snd.tick(); ovStop(); ticketTimers.forEach(clearTimeout);
    if (giftFrom === 'game' && mode === 'reveal') { mode = 'play'; tapLock = performance.now() + 350; }
  }

  /* ------------------------------------------------------------------
     SỰ KIỆN
     ------------------------------------------------------------------ */
  function bindUI() {
    // ảnh trang trí trên cây
    var baubles = $$('.bauble'), hit = {};
    baubles.forEach(function (b) {
      var p = pick(+b.getAttribute('data-i')); if (p) b.style.backgroundImage = 'url(' + p.src + ')';
      b.addEventListener('click', function () {
        Snd.init(); Snd.jingle(); vib(8);
        b.classList.remove('wig'); void b.offsetWidth; b.classList.add('wig');
        var r = b.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        for (var i = 0; i < 7; i++) spark((r.left - sr.left + r.width / 2) / S + rnd(-10, 10), (r.top - sr.top + r.height / 2) / S, ['#FFE08A', '#FFFFFF', '#FF8FB1'][i % 3], true);
        hit[b.getAttribute('data-i')] = 1;
        if (Object.keys(hit).length === baubles.length) {
          hit = {}; toast('Ho ho ho!'); confetti(W / 2, H * 0.4, 60, true); Snd.milestone();
        }
      });
    });
    $('#toName').textContent = NOEL.tenNguoiNhan || '';

    $('#play').addEventListener('click', startGame);
    $('#again').addEventListener('click', startGame);
    $('#home').addEventListener('click', goTitle);
    $('#openBoard').addEventListener('click', function () {
      Snd.init(); Snd.tick(); renderBoard(els.boardList, null); els.boardEmpty.hidden = board.length > 0; els.boardModal.hidden = false;
    });
    $$('[data-close]', els.boardModal).forEach(function (b) { b.addEventListener('click', function () { els.boardModal.hidden = true; Snd.tick(); }); });
    els.openGift.addEventListener('click', function () {
      Snd.init();
      if (unlocked) reveal(false);
      else { Snd.tick(); toast('Xếp được ' + GOAL + ' tầng để mở quà'); }
    });
    $('#giftClose').addEventListener('click', closeGift);

    els.nameForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (els.nameInput.value || '').trim().slice(0, 14) || 'Ẩn danh';
      lastName = name; store.set('name', name);
      board.push({ n: name, s: lastScore });
      board.sort(function (a, b) { return b.s - a.s; });
      board = board.slice(0, 5); store.set('board', board);
      var idx = -1; for (var i = 0; i < board.length; i++) { if (board[i].n === name && board[i].s === lastScore) { idx = i; break; } }
      renderBoard(els.overBoard, idx); els.nameForm.hidden = true; Snd.milestone(); toast('Đã ghi tên');
    });

    $('#share').addEventListener('click', function () {
      var text = 'Mình xếp được ' + lastScore + ' tầng quà Noel. Thử xem bạn được mấy tầng nhé!';
      var url = location.href.split('#')[0];
      if (navigator.share) { navigator.share({ title: 'Tháp Quà Noel', text: text, url: url }).catch(function () {}); return; }
      var full = text + ' ' + url;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(full).then(function () { toast('Đã chép, dán gửi bạn bè nhé'); }, function () { toast('Không chép được'); });
      else toast('Hãy chép link trên thanh địa chỉ nhé');
    });

    els.mute.addEventListener('click', function () {
      var m = !Snd.isMuted(); Snd.init(); Snd.setMuted(m);
      els.mute.setAttribute('aria-pressed', m ? 'true' : 'false'); els.mute.setAttribute('aria-label', m ? 'Bật âm thanh' : 'Tắt âm thanh');
    });
    if (Snd.isMuted()) { els.mute.setAttribute('aria-pressed', 'true'); els.mute.setAttribute('aria-label', 'Bật âm thanh'); }

    // thả quà: chạm vào bất cứ đâu trên sân chơi (trừ nút)
    stage.addEventListener('pointerdown', function (e) {
      if (mode !== 'play') return;
      if (e.target.closest('button,.modal,input,form')) return;
      e.preventDefault(); drop();
    });
    document.addEventListener('keydown', function (e) {
      if (e.code === 'Space' || e.code === 'Enter') {
        if (mode === 'play' && !e.target.closest('button,input')) { e.preventDefault(); drop(); }
      }
      if (e.key === 'Escape') { if (!els.boardModal.hidden) els.boardModal.hidden = true; }
    });
    window.addEventListener('resize', function () { resize(); if (OV.on) ovResize(); });
    window.addEventListener('orientationchange', function () { setTimeout(resize, 200); });
    document.addEventListener('visibilitychange', function () { last = performance.now(); });
  }

  /* ------------------------------------------------------------------
     VÒNG LẶP
     ------------------------------------------------------------------ */
  var last = performance.now();
  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, Math.max(0, (ts - last) / 1000)); last = ts;
    update(dt); draw();
  }

  window.NOELAPI = { Snd: Snd, toast: toast, vib: vib };

  function init() {
    resize(); bindUI(); refreshGiftBtn();
    // nạp trước ảnh
    PHOTOS.forEach(function (p) { var im = new Image(); im.src = p.src; });
    requestAnimationFrame(function (ts) { last = ts; requestAnimationFrame(frame); });
    if (location.hash === '#test') {
      window.__noel = {
        drop: drop, startGame: startGame,
        align: function () { if (cur) { var ti = tower.length - 1; cur.x = clamp(tower[ti].x + swayOff(ti) + (tower[ti].w - cur.w) / 2, 0, W - cur.w); } },
        offset: function (d) { if (cur) cur.x = clamp(tower[tower.length - 1].x + d, 0, W - cur.w); },
        spawn: function (t) { if (cur) items.push({ t: t, x: cur.x + cur.w / 2, y: wy2s((tower.length + 1) * BH) - 120, vy: 80, rot: 0, vr: 0 }); },
        state: function () { return { mode: mode, score: score(), best: best, unlocked: unlocked, santa: !!santa, items: items.length, wind: +windK.toFixed(2), storm: +stormK.toFixed(2), type: cur && cur.type, assist: assist, bonusW: bonusW, w: cur && Math.round(cur.w) }; },
        unlock: function () { unlocked = false; store.set('unlocked', false); }
      };
    }
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(init); else init();
})();
