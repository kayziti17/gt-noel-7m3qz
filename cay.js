/* XƯỞNG CÂY THÔNG: dựng cây, trang trí, lưu ảnh và chia sẻ */
(function () {
  'use strict';

  var API = window.NOELAPI || {};
  var NOEL = window.NOEL || {};
  var Snd = API.Snd || { init: function () {}, tick: function () {}, jingle: function () {}, milestone: function () {}, cut: function () {}, flip: function () {}, win: function () {}, drop: function () {} };
  var toast = API.toast || function () {};
  var vib = API.vib || function () {};
  var RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  var INK = '#1B1030', TAU = Math.PI * 2;
  var VW = 360, VH = 500;
  var NOW = 0;

  /* ------------------------------------------------------------------
     HÀM VẼ NHỎ DÙNG CHUNG
     ------------------------------------------------------------------ */
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
  function fs(c, fill, lw) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    c.lineWidth = lw || 3; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
  }
  function rrect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  function starPath(c, x, y, r, ir, n, rot) {
    c.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var a = (rot === undefined ? -Math.PI / 2 : rot) + i * Math.PI / n, rr = i % 2 ? ir : r;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
  }
  function kface(c, x, y, sp) {
    c.fillStyle = INK; circ(c, x - sp, y, 1.9); c.fill(); circ(c, x + sp, y, 1.9); c.fill();
    c.fillStyle = 'rgba(255,107,118,.6)';
    c.beginPath(); c.ellipse(x - sp - 3.6, y + 3.6, 3.2, 2, 0, 0, TAU); c.ellipse(x + sp + 3.6, y + 3.6, 3.2, 2, 0, 0, TAU); c.fill();
    c.lineWidth = 1.8; c.strokeStyle = INK; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + 2, 2.6, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  }
  function hat(c, x, y, s, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
    c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(-8, -16, 8, -20); c.quadraticCurveTo(14, -8, 12, 0); c.closePath(); fs(c, '#E63946', 2.6);
    rrect(c, -14, -3, 28, 7, 3.5); fs(c, '#FFFFFF', 2.6);
    circ(c, 9, -21, 4.2); fs(c, '#FFFFFF', 2.4);
    c.restore();
  }
  function quad(a, b, d, t) { return (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * d; }

  /* ------------------------------------------------------------------
     CÁC MÓN ĐỒ TRANG TRÍ (mỗi món vẽ quanh gốc 0,0 trong khoảng 48x48)
     ------------------------------------------------------------------ */
  var PHOTOS = (NOEL.anh || []).map(function (p) { var im = new Image(); im.src = p.src; im.onload = function () { if (window.__treeRedraw) window.__treeRedraw(); }; return im; });

  function mkBauble(col) {
    return function (c) {
      rrect(c, -5, -21, 10, 8, 2); fs(c, '#FFC857', 2.6);
      c.beginPath(); c.arc(0, -24, 3.6, Math.PI, 0); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke();
      circ(c, 0, 3, 19); fs(c, col, 3.2);
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-7, -4, 4, 7, -0.5, 0, TAU); c.fill();
    };
  }
  function baubleStripe(c) {
    rrect(c, -5, -21, 10, 8, 2); fs(c, '#FFC857', 2.6);
    c.beginPath(); c.arc(0, -24, 3.6, Math.PI, 0); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke();
    circ(c, 0, 3, 19); c.fillStyle = '#E63946'; c.fill();
    c.save(); circ(c, 0, 3, 19); c.clip(); c.fillStyle = '#FFFFFF';
    for (var i = -3; i < 4; i++) { c.beginPath(); c.moveTo(-22 + i * 14, -20); c.lineTo(-10 + i * 14, -20); c.lineTo(10 + i * 14, 26); c.lineTo(-2 + i * 14, 26); c.closePath(); c.fill(); }
    c.restore(); circ(c, 0, 3, 19); fs(c, null, 3.2);
  }
  function baubleFace(c) {
    mkBauble('#FF8FB1')(c); kface(c, 0, 5, 6);
  }
  function mkPhoto(i) {
    return function (c) {
      rrect(c, -5, -22, 10, 8, 2); fs(c, '#FFC857', 2.6);
      c.beginPath(); c.arc(0, -25, 3.6, Math.PI, 0); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke();
      c.save(); circ(c, 0, 4, 20); c.clip();
      var im = PHOTOS[i];
      if (im && im.complete && im.naturalWidth) c.drawImage(im, -20, -16, 40, 40); else { c.fillStyle = '#ccc'; c.fillRect(-20, -16, 40, 40); }
      c.restore(); circ(c, 0, 4, 20); fs(c, null, 3.6);
      c.lineWidth = 1.6; c.strokeStyle = '#FFFFFF'; circ(c, 0, 4, 16.6); c.stroke();
    };
  }
  function cane(c) {
    var path = function () { c.beginPath(); c.moveTo(-8, 24); c.lineTo(-8, -6); c.arc(2, -6, 10, Math.PI, 0); c.lineTo(12, -1); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    path(); c.lineWidth = 13; c.strokeStyle = INK; c.stroke();
    path(); c.lineWidth = 8.5; c.strokeStyle = '#FFFFFF'; c.stroke();
    path(); c.lineWidth = 8.5; c.strokeStyle = '#E63946'; c.setLineDash([5, 6]); c.stroke(); c.setLineDash([]);
  }
  function lolli(c) {
    c.beginPath(); c.moveTo(0, 8); c.lineTo(0, 26); c.lineWidth = 7; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
    c.lineWidth = 3; c.strokeStyle = '#FFF6E5'; c.stroke();
    circ(c, 0, -5, 16); fs(c, '#FF8FB1', 3.2);
    c.beginPath(); c.lineWidth = 3.2; c.strokeStyle = '#FFFFFF'; c.lineCap = 'round';
    for (var a = 0; a < 15; a += 0.25) { var r = 1 + a * 0.9, x = Math.cos(a) * r, y = -5 + Math.sin(a) * r; if (a === 0) c.moveTo(x, y); else c.lineTo(x, y); }
    c.stroke();
  }
  function wrapped(c) {
    c.beginPath(); c.moveTo(-10, 0); c.lineTo(-23, -9); c.lineTo(-23, 9); c.closePath(); fs(c, '#FFB3C6', 2.8);
    c.beginPath(); c.moveTo(10, 0); c.lineTo(23, -9); c.lineTo(23, 9); c.closePath(); fs(c, '#FFB3C6', 2.8);
    c.beginPath(); c.ellipse(0, 0, 13, 10, 0, 0, TAU); fs(c, '#FF8FB1', 3);
    c.save(); c.beginPath(); c.ellipse(0, 0, 13, 10, 0, 0, TAU); c.clip(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 3.4;
    for (var i = -2; i < 3; i++) { c.beginPath(); c.moveTo(i * 7 - 4, -12); c.lineTo(i * 7 + 4, 12); c.stroke(); } c.restore();
    c.beginPath(); c.ellipse(0, 0, 13, 10, 0, 0, TAU); fs(c, null, 3);
  }
  function cookieStar(c) {
    starPath(c, 0, 1, 23, 12, 5); fs(c, '#F2C77A', 3.2);
    c.fillStyle = '#FFFFFF'; circ(c, -8, 2, 1.8); c.fill(); circ(c, 9, 4, 1.8); c.fill(); circ(c, 1, -12, 1.8); c.fill();
    kface(c, 0, 3, 4.5);
  }
  function cupcake(c) {
    c.beginPath(); c.moveTo(-14, 5); c.lineTo(14, 5); c.lineTo(10, 23); c.lineTo(-10, 23); c.closePath(); fs(c, '#E63946', 3);
    c.save(); c.beginPath(); c.moveTo(-14, 5); c.lineTo(14, 5); c.lineTo(10, 23); c.lineTo(-10, 23); c.closePath(); c.clip();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2.6; for (var i = -2; i < 3; i++) { c.beginPath(); c.moveTo(i * 6, 4); c.lineTo(i * 5, 24); c.stroke(); } c.restore();
    c.beginPath(); c.ellipse(0, 2, 17, 8, 0, 0, TAU); fs(c, '#FFC2D4', 3);
    c.beginPath(); c.ellipse(0, -6, 12, 7, 0, 0, TAU); fs(c, '#FFD6E2', 3);
    c.beginPath(); c.ellipse(0, -13, 7, 5, 0, 0, TAU); fs(c, '#FFFFFF', 3);
    circ(c, 0, -20, 4.2); fs(c, '#E63946', 2.4);
  }
  function ginger(c) {
    c.lineCap = 'round';
    var limbs = function () { c.beginPath(); c.moveTo(-9, -2); c.lineTo(-18, 4); c.moveTo(9, -2); c.lineTo(18, 4); c.moveTo(-5, 12); c.lineTo(-9, 24); c.moveTo(5, 12); c.lineTo(9, 24); };
    limbs(); c.lineWidth = 13; c.strokeStyle = INK; c.stroke();
    limbs(); c.lineWidth = 8; c.strokeStyle = '#C98A4B'; c.stroke();
    rrect(c, -10, -4, 20, 22, 7); fs(c, '#C98A4B', 3);
    circ(c, 0, -13, 10); fs(c, '#C98A4B', 3);
    c.fillStyle = INK; circ(c, -3.6, -14, 1.5); c.fill(); circ(c, 3.6, -14, 1.5); c.fill();
    c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, -11, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    c.fillStyle = '#E63946'; circ(c, 0, 1, 1.8); c.fill(); circ(c, 0, 7, 1.8); c.fill();
    c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-9, 24); c.lineTo(-12, 24); c.moveTo(9, 24); c.lineTo(12, 24); c.stroke();
  }
  function snowman(c) {
    circ(c, 0, 12, 14); fs(c, '#FFFFFF', 3.2);
    circ(c, 0, -9, 11); fs(c, '#FFFFFF', 3.2);
    c.beginPath(); c.lineWidth = 3; c.strokeStyle = INK; c.lineCap = 'round'; c.moveTo(-12, 8); c.lineTo(-24, 0); c.moveTo(12, 8); c.lineTo(24, 2); c.stroke();
    rrect(c, -12, 0, 24, 6, 3); fs(c, '#E63946', 2.6);
    c.beginPath(); c.moveTo(-1, -7); c.lineTo(9, -5); c.lineTo(-1, -3); c.closePath(); fs(c, '#FF9A3D', 1.8);
    c.fillStyle = INK; circ(c, -4.5, -12, 1.7); c.fill(); circ(c, 4.5, -12, 1.7); c.fill();
    c.fillStyle = INK; circ(c, 0, 12, 1.7); c.fill(); circ(c, 0, 18, 1.7); c.fill();
    c.fillStyle = 'rgba(255,107,118,.6)'; c.beginPath(); c.ellipse(-7, -7, 3, 2, 0, 0, TAU); c.ellipse(7, -7, 3, 2, 0, 0, TAU); c.fill();
    rrect(c, -7, -29, 14, 12, 2); fs(c, '#2B3A67', 2.6); rrect(c, -11, -19, 22, 4, 2); fs(c, '#2B3A67', 2.6);
  }
  function penguin(c) {
    c.beginPath(); c.ellipse(0, 6, 16, 20, 0, 0, TAU); fs(c, '#2B3A67', 3.2);
    c.beginPath(); c.ellipse(0, 10, 10, 14, 0, 0, TAU); fs(c, '#FFFFFF', 2.4);
    c.beginPath(); c.moveTo(-16, 4); c.quadraticCurveTo(-26, 12, -17, 18); fs(c, '#2B3A67', 2.6);
    c.beginPath(); c.moveTo(16, 4); c.quadraticCurveTo(26, 12, 17, 18); fs(c, '#2B3A67', 2.6);
    c.beginPath(); c.ellipse(-6, 26, 6, 3, 0, 0, TAU); fs(c, '#FF9A3D', 2.2); c.beginPath(); c.ellipse(6, 26, 6, 3, 0, 0, TAU); fs(c, '#FF9A3D', 2.2);
    c.fillStyle = '#FFFFFF'; circ(c, -5.5, -4, 3.2); c.fill(); circ(c, 5.5, -4, 3.2); c.fill();
    c.fillStyle = INK; circ(c, -5.5, -3.6, 1.6); c.fill(); circ(c, 5.5, -3.6, 1.6); c.fill();
    c.beginPath(); c.moveTo(-3.2, 0); c.lineTo(3.2, 0); c.lineTo(0, 4.4); c.closePath(); fs(c, '#FF9A3D', 1.8);
    c.fillStyle = 'rgba(255,107,118,.6)'; c.beginPath(); c.ellipse(-10, 2, 2.8, 1.8, 0, 0, TAU); c.ellipse(10, 2, 2.8, 1.8, 0, 0, TAU); c.fill();
    hat(c, 0, -12, 0.95, 0);
  }
  function cat(c) {
    c.beginPath(); c.moveTo(-17, -6); c.lineTo(-14, -22); c.lineTo(-3, -13); c.closePath(); fs(c, '#FFB070', 3);
    c.beginPath(); c.moveTo(17, -6); c.lineTo(14, -22); c.lineTo(3, -13); c.closePath(); fs(c, '#FFB070', 3);
    c.beginPath(); c.ellipse(0, 4, 21, 17, 0, 0, TAU); fs(c, '#FFB070', 3.2);
    c.fillStyle = '#FFF1E0'; c.beginPath(); c.ellipse(0, 11, 10, 7, 0, 0, TAU); c.fill();
    kface(c, 0, 4, 8);
    c.beginPath(); c.moveTo(-2.4, 8); c.lineTo(2.4, 8); c.lineTo(0, 10.4); c.closePath(); fs(c, '#E8657A', 1.4);
    c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-14, 9); c.lineTo(-24, 8); c.moveTo(-14, 12); c.lineTo(-23, 15); c.moveTo(14, 9); c.lineTo(24, 8); c.moveTo(14, 12); c.lineTo(23, 15); c.stroke();
    hat(c, 3, -14, 1, 0.25);
  }
  function reindeer(c) {
    c.lineCap = 'round';
    var ant = function () { c.beginPath(); c.moveTo(-8, -10); c.lineTo(-14, -24); c.moveTo(-12, -18); c.lineTo(-20, -20); c.moveTo(8, -10); c.lineTo(14, -24); c.moveTo(12, -18); c.lineTo(20, -20); };
    ant(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); ant(); c.lineWidth = 4; c.strokeStyle = '#E3B77D'; c.stroke();
    c.beginPath(); c.ellipse(-16, -2, 6, 4, -0.5, 0, TAU); fs(c, '#B97A4A', 2.6); c.beginPath(); c.ellipse(16, -2, 6, 4, 0.5, 0, TAU); fs(c, '#B97A4A', 2.6);
    c.beginPath(); c.ellipse(0, 6, 16, 18, 0, 0, TAU); fs(c, '#B97A4A', 3.2);
    c.fillStyle = INK; circ(c, -6, 2, 2); c.fill(); circ(c, 6, 2, 2); c.fill();
    c.fillStyle = 'rgba(255,107,118,.55)'; c.beginPath(); c.ellipse(-11, 8, 3.2, 2, 0, 0, TAU); c.ellipse(11, 8, 3.2, 2, 0, 0, TAU); c.fill();
    circ(c, 0, 12, 5.6); fs(c, '#E63946', 2.6); c.fillStyle = 'rgba(255,255,255,.7)'; circ(c, -1.6, 10.4, 1.6); c.fill();
  }
  function bear(c) {
    circ(c, -14, -9, 7); fs(c, '#C48A5A', 3); circ(c, 14, -9, 7); fs(c, '#C48A5A', 3);
    circ(c, 0, 3, 18); fs(c, '#C48A5A', 3.2);
    c.beginPath(); c.ellipse(0, 9, 8.5, 6.4, 0, 0, TAU); fs(c, '#F6DDBE', 2.2);
    c.fillStyle = INK; circ(c, -6.5, 0, 1.9); c.fill(); circ(c, 6.5, 0, 1.9); c.fill();
    c.beginPath(); c.ellipse(0, 7, 2.6, 1.9, 0, 0, TAU); fs(c, INK, 1.2);
    c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 9.4, 2.6, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
    c.fillStyle = 'rgba(255,107,118,.55)'; c.beginPath(); c.ellipse(-12, 7, 3, 2, 0, 0, TAU); c.ellipse(12, 7, 3, 2, 0, 0, TAU); c.fill();
    hat(c, -3, -13, 1, -0.2);
  }
  function lights(c) {
    c.beginPath(); c.moveTo(-56, -8); c.quadraticCurveTo(0, 26, 56, -8); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
    c.lineWidth = 2; c.strokeStyle = '#4E8F5A'; c.stroke();
    var cols = ['#FF5C5C', '#FFD66B', '#7DD3FC', '#8EE3B5', '#FF8FB1', '#C8B5FF', '#FFD66B'];
    for (var i = 0; i < 7; i++) {
      var t = i / 6, x = quad(-56, 0, 56, t), y = quad(-8, 26, -8, t), a = 0.72 + 0.28 * Math.sin(NOW * 4 + i * 1.4);
      c.globalAlpha = 0.28 * a; circ(c, x, y + 6, 9); c.fillStyle = cols[i]; c.fill();
      c.globalAlpha = 1; c.beginPath(); c.ellipse(x, y + 5, 4.4, 6, 0, 0, TAU); c.fillStyle = cols[i]; c.globalAlpha = 0.55 + 0.45 * a; c.fill(); c.globalAlpha = 1; c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke();
    }
  }
  function tinsel(c) {
    var path = function () { c.beginPath(); for (var x = -56; x <= 56; x += 4) { var y = Math.sin(x * 0.13) * 7; if (x === -56) c.moveTo(x, y); else c.lineTo(x, y); } };
    c.lineCap = 'round'; path(); c.lineWidth = 9; c.strokeStyle = INK; c.stroke();
    path(); c.lineWidth = 5.4; c.strokeStyle = '#FFC857'; c.stroke();
    path(); c.lineWidth = 5.4; c.strokeStyle = '#E63946'; c.setLineDash([3, 7]); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#FFFFFF'; var s = 0.6 + 0.4 * Math.sin(NOW * 5);
    starPath(c, -20, -8, 4 * s + 1, 1.2, 4); c.fill(); starPath(c, 28, 9, 3.4 * (1.2 - s * 0.4) + 1, 1.1, 4); c.fill();
  }
  function bunting(c) {
    c.beginPath(); c.moveTo(-56, -10); c.quadraticCurveTo(0, 12, 56, -10); c.lineWidth = 3.4; c.strokeStyle = INK; c.stroke();
    var cols = ['#E63946', '#FFC857', '#3D7BE0', '#2A9D5C', '#FF8FB1', '#9B6BE0'];
    for (var i = 0; i < 6; i++) {
      var t = (i + 0.5) / 6, x = quad(-56, 0, 56, t), y = quad(-10, 12, -10, t);
      c.beginPath(); c.moveTo(x - 8, y - 1); c.lineTo(x + 8, y - 1); c.lineTo(x, y + 16); c.closePath(); fs(c, cols[i], 2.4);
    }
  }
  function bowBig(c) {
    c.beginPath(); c.moveTo(0, 2); c.lineTo(-9, 22); c.lineTo(-2, 19); c.lineTo(1, 24); c.closePath(); fs(c, '#E63946', 2.8);
    c.beginPath(); c.moveTo(0, 2); c.lineTo(9, 22); c.lineTo(2, 19); c.lineTo(-1, 24); c.closePath(); fs(c, '#E63946', 2.8);
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-8, -16, -26, -14, -22, -2); c.bezierCurveTo(-20, 8, -8, 6, 0, 0); c.closePath(); fs(c, '#FF4D5E', 3);
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(8, -16, 26, -14, 22, -2); c.bezierCurveTo(20, 8, 8, 6, 0, 0); c.closePath(); fs(c, '#FF4D5E', 3);
    circ(c, 0, 0, 6); fs(c, '#E63946', 3);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-16, -8); c.lineTo(-8, -6); c.stroke();
  }
  function mkGift(body, rib) {
    return function (c) {
      rrect(c, -18, -2, 36, 25, 4); fs(c, body, 3.2);
      c.fillStyle = rib; c.fillRect(-3.5, -2, 7, 25); c.lineWidth = 0;
      rrect(c, -21, -11, 42, 11, 4); fs(c, body, 3.2); c.fillStyle = rib; c.fillRect(-3.5, -11, 7, 11);
      c.lineWidth = 3.2; c.strokeStyle = INK; c.beginPath(); c.moveTo(-3.5, -11); c.lineTo(-3.5, 23); c.moveTo(3.5, -11); c.lineTo(3.5, 23); c.stroke();
      c.beginPath(); c.moveTo(0, -11); c.bezierCurveTo(-4, -24, -17, -22, -12, -14); c.closePath(); fs(c, rib, 2.6);
      c.beginPath(); c.moveTo(0, -11); c.bezierCurveTo(4, -24, 17, -22, 12, -14); c.closePath(); fs(c, rib, 2.6);
      circ(c, 0, -11, 3.4); fs(c, rib, 2.2);
    };
  }
  function starGold(c) { starPath(c, 0, 1, 24, 11, 5); fs(c, '#FFC857', 3.4); c.fillStyle = 'rgba(255,255,255,.55)'; starPath(c, -2, -2, 8, 3.5, 5); c.fill(); kface(c, 0, 3, 5); }
  function sparkle(c) {
    var s = 0.9 + 0.12 * Math.sin(NOW * 4);
    c.save(); c.scale(s, s); starPath(c, 0, 0, 22, 4.5, 4); fs(c, '#FFFFFF', 3.2); starPath(c, 0, 0, 12, 2.6, 4); c.fillStyle = '#FFE08A'; c.fill(); c.restore();
  }
  function snowflake(c) {
    c.lineCap = 'round';
    var arms = function () { c.beginPath(); for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; c.moveTo(0, 0); c.lineTo(Math.cos(a) * 21, Math.sin(a) * 21); var bx = Math.cos(a) * 12, by = Math.sin(a) * 12; c.moveTo(bx, by); c.lineTo(bx + Math.cos(a + 0.9) * 7, by + Math.sin(a + 0.9) * 7); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a - 0.9) * 7, by + Math.sin(a - 0.9) * 7); } };
    arms(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); arms(); c.lineWidth = 3; c.strokeStyle = '#E6F5FF'; c.stroke();
  }
  function heart(c) {
    c.beginPath(); c.moveTo(0, 20); c.bezierCurveTo(-30, 0, -18, -20, 0, -8); c.bezierCurveTo(18, -20, 30, 0, 0, 20); c.closePath(); fs(c, '#FF4D6D', 3.4);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-9, -5, 3.4, 5.5, -0.6, 0, TAU); c.fill();
  }
  function bell(c) {
    c.beginPath(); c.moveTo(-17, 15); c.quadraticCurveTo(-17, -16, 0, -16); c.quadraticCurveTo(17, -16, 17, 15); c.closePath(); fs(c, '#FFC857', 3.2);
    rrect(c, -20, 12, 40, 7, 3.5); fs(c, '#FFD66B', 3);
    circ(c, 0, 23, 4.6); fs(c, '#E0A92E', 2.6);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-8, -2, 3, 7, 0.2, 0, TAU); c.fill();
    circ(c, 0, -20, 3.6); fs(c, '#E63946', 2.4);
  }
  function holly(c) {
    var leaf = function (rot) { c.save(); c.rotate(rot); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-6, -8, -2, -18, 0, -20); c.bezierCurveTo(2, -18, 6, -8, 0, 0); c.closePath(); c.restore(); };
    c.save(); c.translate(0, 4); leaf(-1.25); fs(c, '#2A9D5C', 3); leaf(1.25); fs(c, '#2A9D5C', 3); leaf(0); fs(c, '#38B26B', 3); c.restore();
    circ(c, -5, 5, 5); fs(c, '#E63946', 2.6); circ(c, 5, 6, 5); fs(c, '#E63946', 2.6); circ(c, 0, 12, 5); fs(c, '#E63946', 2.6);
    c.fillStyle = 'rgba(255,255,255,.7)'; circ(c, -6.4, 3.6, 1.3); c.fill(); circ(c, 3.6, 4.6, 1.3); c.fill(); circ(c, -1.4, 10.6, 1.3); c.fill();
  }
  function stocking(c) {
    c.beginPath(); c.moveTo(-9, -18); c.lineTo(9, -18); c.lineTo(9, 6); c.quadraticCurveTo(10, 14, 20, 16); c.quadraticCurveTo(24, 24, 14, 24); c.lineTo(-6, 24); c.quadraticCurveTo(-12, 22, -9, 8); c.closePath(); fs(c, '#E63946', 3.2);
    rrect(c, -12, -22, 24, 9, 4); fs(c, '#FFFFFF', 3);
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(15, 20, 4.6, 3, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-5, -4); c.lineTo(5, -4); c.moveTo(-5, 3); c.lineTo(5, 3); c.stroke();
  }
  function shooting(c) {
    c.lineCap = 'round';
    for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(6 - i * 7, -6 + i * 4); c.lineTo(-22 - i * 2, 14 + i * 2); c.lineWidth = 5 - i; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2.4 - i * 0.5; c.strokeStyle = ['#FFE08A', '#FFFFFF', '#BFE6FF'][i]; c.stroke(); }
    starPath(c, 10, -8, 15, 7, 5); fs(c, '#FFC857', 3);
  }

  /* danh sách đồ trang trí: id cố định để lưu và chia sẻ link */
  var CATS = [
    { id: 'bong', label: 'Bóng' }, { id: 'keo', label: 'Kẹo' }, { id: 'ban', label: 'Bạn' }, { id: 'den', label: 'Đèn' },
    { id: 'qua', label: 'Quà' }, { id: 'sao', label: 'Sao' }, { id: 'anh', label: 'Ảnh' }
  ];
  var ITEMS = [
    ['b-red', 'bong', 26, 28, mkBauble('#E63946')], ['b-gold', 'bong', 26, 28, mkBauble('#FFC857')], ['b-blue', 'bong', 26, 28, mkBauble('#3D7BE0')],
    ['b-pink', 'bong', 26, 28, mkBauble('#FF8FB1')], ['b-mint', 'bong', 26, 28, mkBauble('#5FD4A0')], ['b-purple', 'bong', 26, 28, mkBauble('#9B6BE0')],
    ['b-stripe', 'bong', 26, 28, baubleStripe], ['b-face', 'bong', 26, 28, baubleFace],
    ['cane', 'keo', 22, 28, cane], ['ginger', 'keo', 26, 28, ginger], ['lolli', 'keo', 20, 28, lolli], ['wrapped', 'keo', 28, 14, wrapped], ['cookie', 'keo', 26, 26, cookieStar], ['cupcake', 'keo', 22, 28, cupcake],
    ['snowman', 'ban', 26, 32, snowman], ['penguin', 'ban', 28, 32, penguin], ['cat', 'ban', 28, 28, cat], ['reindeer', 'ban', 24, 28, reindeer], ['bear', 'ban', 24, 28, bear],
    ['lights', 'den', 62, 24, lights], ['tinsel', 'den', 62, 18, tinsel], ['bunting', 'den', 62, 24, bunting], ['bowbig', 'den', 28, 28, bowBig],
    ['g-red', 'qua', 26, 28, mkGift('#E63946', '#FFC857')], ['g-green', 'qua', 26, 28, mkGift('#2A9D5C', '#FFF3D6')], ['g-blue', 'qua', 26, 28, mkGift('#3D7BE0', '#FFE29A')], ['g-gold', 'qua', 26, 28, mkGift('#FFC857', '#E63946')],
    ['star', 'sao', 28, 28, starGold], ['sparkle', 'sao', 26, 26, sparkle], ['flake', 'sao', 26, 26, snowflake], ['heart', 'sao', 26, 24, heart], ['bell', 'sao', 24, 28, bell], ['holly', 'sao', 24, 24, holly], ['sock', 'sao', 26, 28, stocking], ['shoot', 'sao', 28, 22, shooting],
    ['p0', 'anh', 26, 30, mkPhoto(0)], ['p1', 'anh', 26, 30, mkPhoto(1)], ['p2', 'anh', 26, 30, mkPhoto(2)], ['p3', 'anh', 26, 30, mkPhoto(3)], ['p4', 'anh', 26, 30, mkPhoto(4)], ['p5', 'anh', 26, 30, mkPhoto(5)]
  ];
  var SP = {}, KEYS = [];
  ITEMS.forEach(function (it) { SP[it[0]] = { id: it[0], cat: it[1], hw: it[2], hh: it[3], draw: it[4] }; KEYS.push(it[0]); });
  KEYS.push('text');
  var BAUBLE_IDS = ['b-red', 'b-gold', 'b-blue', 'b-pink', 'b-mint', 'b-purple', 'b-stripe', 'b-face'];

  /* ------------------------------------------------------------------
     CÂY, CHẬU, ĐỈNH CÂY, NỀN
     ------------------------------------------------------------------ */
  var TREE_COLORS = {
    green: { n: 'Xanh lá', sw: '#27A15A', c: ['#1F8A4C', '#27A15A', '#2FB467', '#3DC577', '#4FD588', '#62E39A'] },
    mint: { n: 'Bạc hà', sw: '#5FD4C0', c: ['#34B8A0', '#46C9B0', '#5FD4C0', '#78DDCC', '#92E6D6', '#AAEEE0'] },
    pink: { n: 'Hồng kẹo', sw: '#FF8FB1', c: ['#E8638C', '#F2769C', '#FF8FB1', '#FFA3C0', '#FFB6CE', '#FFC8DB'] },
    white: { n: 'Tuyết', sw: '#E6F2FF', c: ['#B8D3EE', '#C9DEF3', '#DCEAF8', '#E6F2FF', '#F0F8FF', '#FFFFFF'] },
    blue: { n: 'Xanh biển', sw: '#4C7BE0', c: ['#2E58B8', '#3A67CC', '#4C7BE0', '#6590EA', '#7FA5F0', '#9BB9F5'] }
  };
  var POTS = { red: 'Chậu đỏ', basket: 'Giỏ mây', wood: 'Gỗ', snow: 'Tuyết' };
  var TOPPERS = { star: 'Sao', bow: 'Nơ', hat: 'Mũ', heart: 'Tim', flake: 'Tuyết', none: 'Không' };
  var BGS = {
    night: { n: 'Đêm sao', a: '#0B1138', b: '#2A3F86', sw: '#1C2A66', stars: 1 },
    dusk: { n: 'Hoàng hôn', a: '#4B2E86', b: '#F08FB0', sw: '#9B5AA8', stars: 0.6 },
    dawn: { n: 'Bình minh', a: '#FFB6CB', b: '#FFE9B8', sw: '#FFD3C0', stars: 0 },
    snowy: { n: 'Ngày tuyết', a: '#BDE3FF', b: '#F2FAFF', sw: '#D9EEFF', stars: 0 },
    mint: { n: 'Kẹo bạc hà', a: '#BDEBD8', b: '#F4FFF8', sw: '#D3F2E4', stars: 0 }
  };

  function geom(st) {
    var n = st.tiers, bottomHW = Math.min(124, 70 + n * 13), th = 80, step = 49, base = 396, tiers = [];
    for (var i = 0; i < n; i++) {
      var bY = base - i * step, hw = bottomHW * (1 - 0.78 * i / n);
      tiers.push({ top: bY - th, bottom: bY, hw: hw });
    }
    return { tiers: tiers, apex: tiers[n - 1].top, base: base };
  }
  function hwAt(g, y) {
    var best = 0;
    g.tiers.forEach(function (t) { if (y >= t.top && y <= t.bottom) best = Math.max(best, t.hw * (y - t.top) / (t.bottom - t.top)); });
    return best;
  }

  function drawBg(c, st, o) {
    var bg = BGS[st.bg] || BGS.night, w = o.w, h = o.h;
    var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, bg.a); g.addColorStop(1, bg.b);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (bg.stars) {
      for (var i = 0; i < 46; i++) {
        var sx = (i * 97.3) % w, sy = (i * 53.7) % (h * 0.62), tw = 0.55 + 0.45 * Math.sin(NOW * 1.6 + i);
        c.globalAlpha = bg.stars * tw; c.fillStyle = '#FFF6E5'; circ(c, sx, sy, 0.7 + (i % 3) * 0.5); c.fill();
      }
      c.globalAlpha = 1;
    }
    if (st.bg === 'night') {
      c.fillStyle = '#FFF3C4'; circ(c, w * 0.82, 70, 24); c.fill(); c.fillStyle = 'rgba(224,200,130,.55)'; circ(c, w * 0.82 - 7, 64, 4.6); c.fill(); circ(c, w * 0.82 + 8, 78, 3.2); c.fill();
    }
    if (st.bg === 'snowy' || st.bg === 'dawn' || st.bg === 'mint') {
      c.fillStyle = 'rgba(255,255,255,.75)';
      [[60, 70, 1], [250, 110, 1.3], [320, 50, 0.8]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 16 * p[2], 0, TAU); c.arc(p[0] + 18 * p[2], p[1] + 3, 13 * p[2], 0, TAU); c.arc(p[0] - 18 * p[2], p[1] + 4, 12 * p[2], 0, TAU); c.fill(); });
    }
    // đồi tuyết
    c.fillStyle = '#E4F1FB'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h - 70); c.quadraticCurveTo(w * 0.25, h - 96, w * 0.55, h - 74); c.quadraticCurveTo(w * 0.82, h - 54, w, h - 80); c.lineTo(w, h); c.closePath(); c.fill();
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h - 46); c.quadraticCurveTo(w * 0.3, h - 66, w * 0.6, h - 48); c.quadraticCurveTo(w * 0.85, h - 36, w, h - 52); c.lineTo(w, h); c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, h - 46); c.quadraticCurveTo(w * 0.3, h - 66, w * 0.6, h - 48); c.quadraticCurveTo(w * 0.85, h - 36, w, h - 52); c.stroke();
  }

  function drawPot(c, st, g) {
    var cx = VW / 2, y = g.base + 2;
    rrect(c, cx - 11, y - 14, 22, 20, 3); fs(c, '#8B5A3C', 3);
    if (st.pot === 'red') {
      c.beginPath(); c.moveTo(cx - 36, y + 2); c.lineTo(cx + 36, y + 2); c.lineTo(cx + 28, y + 40); c.lineTo(cx - 28, y + 40); c.closePath(); fs(c, '#E63946', 3.6);
      rrect(c, cx - 40, y - 5, 80, 13, 5); fs(c, '#FFC857', 3.4);
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(cx - 24, y + 12, 5, 20);
    } else if (st.pot === 'basket') {
      c.beginPath(); c.moveTo(cx - 36, y + 2); c.lineTo(cx + 36, y + 2); c.lineTo(cx + 29, y + 40); c.lineTo(cx - 29, y + 40); c.closePath(); fs(c, '#D9A066', 3.6);
      c.save(); c.beginPath(); c.moveTo(cx - 36, y + 2); c.lineTo(cx + 36, y + 2); c.lineTo(cx + 29, y + 40); c.lineTo(cx - 29, y + 40); c.closePath(); c.clip();
      c.strokeStyle = 'rgba(139,90,60,.8)'; c.lineWidth = 2.4;
      for (var r = 0; r < 5; r++) { c.beginPath(); c.moveTo(cx - 40, y + 8 + r * 8); c.lineTo(cx + 40, y + 8 + r * 8); c.stroke(); }
      for (var q = -4; q < 5; q++) { c.beginPath(); c.moveTo(cx + q * 9, y); c.lineTo(cx + q * 9 + 3, y + 42); c.stroke(); } c.restore();
      rrect(c, cx - 40, y - 5, 80, 11, 5); fs(c, '#B9814A', 3.4);
    } else if (st.pot === 'wood') {
      rrect(c, cx - 34, y, 68, 36, 6); fs(c, '#A56A3C', 3.6);
      c.beginPath(); c.ellipse(cx, y, 34, 9, 0, 0, TAU); fs(c, '#D9A066', 3.4);
      c.strokeStyle = '#A56A3C'; c.lineWidth = 2; c.beginPath(); c.ellipse(cx, y, 20, 5, 0, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(cx, y, 9, 2.4, 0, 0, TAU); c.stroke();
    } else {
      c.beginPath(); c.ellipse(cx, y + 16, 58, 22, 0, 0, TAU); fs(c, '#FFFFFF', 3.6);
      c.fillStyle = '#DCEBF8'; c.beginPath(); c.ellipse(cx, y + 26, 46, 10, 0, 0, TAU); c.fill();
    }
  }
  function drawTree(c, st, g) {
    var pal = (TREE_COLORS[st.treeColor] || TREE_COLORS.green).c, cx = VW / 2;
    for (var i = 0; i < g.tiers.length; i++) {
      var t = g.tiers[i], k = 3 + (i < 2 ? 1 : 0), fillC = pal[Math.min(pal.length - 1, g.tiers.length - 1 - i)];
      c.beginPath(); c.moveTo(cx, t.top);
      c.quadraticCurveTo(cx + t.hw * 0.46, t.top + (t.bottom - t.top) * 0.5, cx + t.hw, t.bottom - 9);
      var sw = (t.hw * 2) / k;
      for (var j = 0; j < k; j++) { var x0 = cx + t.hw - j * sw, x1 = x0 - sw; c.quadraticCurveTo((x0 + x1) / 2, t.bottom + 13, x1, t.bottom - 9); }
      c.quadraticCurveTo(cx - t.hw * 0.46, t.top + (t.bottom - t.top) * 0.5, cx, t.top); c.closePath();
      fs(c, fillC, 4.6);
      c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(cx - t.hw * 0.52, t.bottom); c.lineTo(cx - t.hw * 0.08, t.top + 8); c.lineTo(cx - t.hw * 0.22, t.top + 8); c.lineTo(cx - t.hw * 0.86, t.bottom); c.closePath(); c.fill(); c.restore();
    }
  }
  function drawTopper(c, st, g) {
    var cx = VW / 2, y = g.apex + 2;
    if (st.topper === 'star') { c.save(); c.translate(cx, y - 14); c.rotate(Math.sin(NOW * 1.6) * 0.1); starPath(c, 0, 0, 22, 10, 5); fs(c, '#FFC857', 4); c.fillStyle = 'rgba(255,255,255,.55)'; starPath(c, -2, -2, 7, 3.2, 5); c.fill(); kface(c, 0, 2, 4.4); c.restore(); }
    else if (st.topper === 'bow') { c.save(); c.translate(cx, y - 6); c.scale(0.95, 0.95); bowBig(c); c.restore(); }
    else if (st.topper === 'hat') { hat(c, cx + 2, y + 6, 1.7, 0.15); }
    else if (st.topper === 'heart') { c.save(); c.translate(cx, y - 14); c.scale(0.95, 0.95); heart(c); c.restore(); }
    else if (st.topper === 'flake') { c.save(); c.translate(cx, y - 16); c.rotate(NOW * 0.4); c.scale(1.1, 1.1); snowflake(c); c.restore(); }
  }

  function drawItem(c, it, t) {
    var born = it.born === undefined ? 1 : clamp((t - it.born) / 0.45, 0, 1), pop = born >= 1 ? 1 : (1 + Math.sin(born * Math.PI) * 0.35) * born;
    c.save(); c.translate(it.x, it.y); c.rotate(it.r || 0); c.scale((it.f ? -1 : 1) * it.s * pop, it.s * pop);
    if (it.k === 'text') {
      c.font = '400 26px Pacifico, "Baloo 2", cursive'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = INK; c.strokeText(it.txt, 0, 0); c.fillStyle = '#FFF6E5'; c.fillText(it.txt, 0, 0);
    } else if (SP[it.k]) SP[it.k].draw(c);
    c.restore();
  }
  function itemBox(it, c) {
    if (it.k === 'text') { c.font = '400 26px Pacifico, "Baloo 2", cursive'; var w = c.measureText(it.txt).width / 2 + 6; return [w, 20]; }
    var sp = SP[it.k]; return sp ? [sp.hw, sp.hh] : [20, 20];
  }

  function drawScene(c, st, o) {
    NOW = o.t;
    c.save(); c.setTransform(o.k, 0, 0, o.k, 0, 0);
    drawBg(c, st, { w: VW, h: VH });
    var g = geom(st);
    drawPot(c, st, g); drawTree(c, st, g); drawTopper(c, st, g);
    // ánh sáng quanh cây
    for (var i = 0; i < st.items.length; i++) drawItem(c, st.items[i], o.t);
    if (o.flakes) {
      c.fillStyle = st.bg === 'snowy' || st.bg === 'mint' || st.bg === 'dawn' ? 'rgba(160,190,225,.9)' : '#FFFFFF';
      for (var f = 0; f < o.flakes.length; f++) { var fl = o.flakes[f]; c.globalAlpha = 0.85; circ(c, fl.x + Math.sin(fl.ph + o.t * 0.8) * fl.sw, fl.y, fl.r); c.fill(); }
      c.globalAlpha = 1;
    }
    if (o.sel) {
      var b = itemBox(o.sel, c); c.save(); c.translate(o.sel.x, o.sel.y); c.rotate(o.sel.r || 0);
      c.setLineDash([6, 5]); c.lineWidth = 2.6; c.strokeStyle = '#FFFFFF'; c.shadowColor = INK; c.shadowBlur = 0;
      var pw = b[0] * o.sel.s + 6, ph = b[1] * o.sel.s + 6; rrect(c, -pw, -ph, pw * 2, ph * 2, 10); c.stroke(); c.setLineDash([]); c.restore();
    }
    if (o.parts) {
      for (var p = 0; p < o.parts.length; p++) { var q = o.parts[p]; c.globalAlpha = 1 - q.l / q.m; c.fillStyle = q.c; starPath(c, q.x, q.y, q.s, q.s * 0.35, 4, q.l * 3); c.fill(); }
      c.globalAlpha = 1;
    }
    if (o.caption) {
      c.font = '400 22px Pacifico, "Baloo 2", cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = 6; c.strokeStyle = INK; c.strokeText(o.caption, VW / 2, 24); c.fillStyle = '#FFF6E5'; c.fillText(o.caption, VW / 2, 24);
    }
    c.restore();
  }

  /* ------------------------------------------------------------------
     TRẠNG THÁI, HOÀN TÁC, LƯU VÀ LINK
     ------------------------------------------------------------------ */
  function newState() { return { bg: 'night', snow: true, treeColor: 'green', tiers: 4, pot: 'red', topper: 'star', name: '', items: [] }; }
  var st = newState(), undo = [], sel = null, viewMode = false;
  function snap() { return JSON.stringify(st); }
  function pushUndo() { undo.push(snap()); if (undo.length > 40) undo.shift(); refreshBar(); }
  function save() { try { localStorage.setItem('noel_tree', snap()); } catch (e) {} }
  function load() { try { var s = JSON.parse(localStorage.getItem('noel_tree') || 'null'); if (s && s.items) { st = Object.assign(newState(), s); } } catch (e) {} }

  function b64(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  function encode() {
    var o = { b: st.bg, s: st.snow ? 1 : 0, c: st.treeColor, n: st.tiers, p: st.pot, t: st.topper, m: st.name || '',
      i: st.items.map(function (it) { return [KEYS.indexOf(it.k), Math.round(it.x), Math.round(it.y), Math.round(it.s * 100), Math.round((it.r || 0) * 57.3), it.f ? 1 : 0, it.txt || '']; }) };
    return b64(JSON.stringify(o));
  }
  function decode(code) {
    var o = JSON.parse(unb64(code)), s = newState();
    s.bg = BGS[o.b] ? o.b : 'night'; s.snow = !!o.s; s.treeColor = TREE_COLORS[o.c] ? o.c : 'green'; s.tiers = clamp(+o.n || 4, 2, 6); s.pot = POTS[o.p] ? o.p : 'red'; s.topper = TOPPERS[o.t] ? o.t : 'star'; s.name = String(o.m || '').slice(0, 16);
    s.items = (o.i || []).slice(0, 120).map(function (a) { var k = KEYS[a[0]]; if (!k) return null; return { k: k, x: +a[1], y: +a[2], s: clamp((+a[3]) / 100, 0.4, 3), r: (+a[4]) / 57.3, f: !!a[5], txt: String(a[6] || '').slice(0, 24) }; }).filter(Boolean);
    return s;
  }

  /* ------------------------------------------------------------------
     GIAO DIỆN
     ------------------------------------------------------------------ */
  var root = $('#treeApp'), cv = $('#tCv'), ctx = cv.getContext('2d'), wrap = $('#tWrap');
  var K = 1, DPR = 1, flakes = [], parts = [], raf = 0, last = 0, open = false, tab = 'tree', thumbs = {};
  for (var fi = 0; fi < (RM ? 18 : 48); fi++) flakes.push({ x: rnd(0, VW), y: rnd(0, VH), r: rnd(1.2, 3.2), vy: rnd(14, 38), ph: rnd(0, 6.28), sw: rnd(6, 16) });

  function layout() {
    var r = wrap.getBoundingClientRect(), w = Math.max(100, r.width - 8), h = Math.max(100, r.height - 8);
    K = Math.min(w / VW, h / VH); DPR = Math.min(window.devicePixelRatio || 1, 2);
    cv.style.width = VW * K + 'px'; cv.style.height = VH * K + 'px';
    cv.width = Math.round(VW * K * DPR); cv.height = Math.round(VH * K * DPR);
  }
  function frame(ts) {
    if (!open) return;
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, Math.max(0, (ts - last) / 1000)); last = ts; NOW += dt;
    if (st.snow) for (var i = 0; i < flakes.length; i++) { var f = flakes[i]; f.y += f.vy * dt; if (f.y > VH + 6) { f.y = -6; f.x = rnd(0, VW); } }
    for (var p = parts.length - 1; p >= 0; p--) { var q = parts[p]; q.l += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 160 * dt; if (q.l >= q.m) parts.splice(p, 1); }
    draw();
  }
  function draw() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); drawScene(ctx, st, { k: K * DPR, t: NOW, flakes: st.snow ? flakes : null, sel: viewMode ? null : sel, parts: parts, caption: st.name ? 'Cây Noel của ' + st.name : '' }); }
  window.__treeRedraw = function () { Object.keys(thumbs).forEach(function (k) { if (k.charAt(0) === 'p') paintThumb(k); }); };

  function sparkBurst(x, y) { for (var i = 0; i < (RM ? 4 : 10); i++) parts.push({ x: x, y: y, vx: rnd(-70, 70), vy: rnd(-90, -10), s: rnd(3, 6), c: ['#FFE08A', '#FFFFFF', '#FF8FB1', '#8FD3FF'][i % 4], l: 0, m: rnd(0.5, 0.9) }); }

  function spawnPos(k) {
    var g = geom(st), cat = SP[k] ? SP[k].cat : 'bong';
    if (cat === 'qua') return { x: VW / 2 + rnd(-95, 95), y: g.base + rnd(18, 34) };
    if (k === 'lights' || k === 'tinsel' || k === 'bunting') { var t = g.tiers[Math.floor(rnd(0, g.tiers.length))]; return { x: VW / 2, y: t.top + (t.bottom - t.top) * rnd(0.5, 0.78) }; }
    for (var tries = 0; tries < 20; tries++) {
      var y = rnd(g.apex + 26, g.base - 6), hw = hwAt(g, y);
      if (hw > 22) return { x: VW / 2 + rnd(-hw + 16, hw - 16), y: y };
    }
    return { x: VW / 2, y: g.base - 40 };
  }
  function addItem(k, pos, txt) {
    pushUndo();
    var p = pos || spawnPos(k), it = { k: k, x: p.x, y: p.y, s: k === 'text' ? 1 : (SP[k] && SP[k].cat === 'ban' ? 1.05 : 1), r: 0, f: false, born: NOW };
    if (k === 'text') { it.txt = txt; it.x = VW / 2; it.y = 100 + Math.min(260, st.items.length * 14); }
    st.items.push(it); sel = it; save(); refreshBar(); sparkBurst(it.x, it.y); Snd.init(); Snd.jingle(); vib(8);
    $('#tHint').hidden = true;
  }

  /* kéo thả trên canvas */
  function toLogical(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / K, y: (e.clientY - r.top) / K }; }
  function hit(p) {
    for (var i = st.items.length - 1; i >= 0; i--) {
      var it = st.items[i], b = itemBox(it, ctx), dx = p.x - it.x, dy = p.y - it.y, a = -(it.r || 0), lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (it.f) lx = -lx;
      if (Math.abs(lx) <= b[0] * it.s + 4 && Math.abs(ly) <= b[1] * it.s + 4) return it;
    }
    return null;
  }
  var drag = null;
  cv.addEventListener('pointerdown', function (e) {
    if (viewMode) return;
    e.preventDefault(); var p = toLogical(e), it = hit(p);
    if (it) { sel = it; drag = { it: it, ox: p.x - it.x, oy: p.y - it.y, moved: false, snapshot: snap() }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} Snd.init(); Snd.tick(); }
    else sel = null;
    refreshBar();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag) return; var p = toLogical(e);
    drag.it.x = clamp(p.x - drag.ox, 6, VW - 6); drag.it.y = clamp(p.y - drag.oy, 6, VH - 6); drag.moved = true;
  });
  function endDrag() { if (drag && drag.moved) { undo.push(drag.snapshot); if (undo.length > 40) undo.shift(); save(); refreshBar(); } drag = null; }
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);

  /* thanh chỉnh món đang chọn */
  function selAct(fn) { if (!sel) return; pushUndo(); fn(sel); save(); Snd.init(); Snd.tick(); vib(6); }
  var selBtns = {
    small: function () { selAct(function (it) { it.s = clamp(it.s * 0.88, 0.4, 3); }); },
    big: function () { selAct(function (it) { it.s = clamp(it.s * 1.14, 0.4, 3); }); },
    rot: function () { selAct(function (it) { it.r = (it.r || 0) + Math.PI / 12; }); },
    flip: function () { selAct(function (it) { it.f = !it.f; }); },
    up: function () { selAct(function (it) { var i = st.items.indexOf(it); st.items.splice(i, 1); st.items.push(it); }); },
    del: function () { if (!sel) return; pushUndo(); st.items.splice(st.items.indexOf(sel), 1); sel = null; save(); refreshBar(); Snd.cut(); vib(10); }
  };
  function refreshBar() {
    var has = !!sel && !viewMode;
    $('#tSel').classList.toggle('on', has);
    $('#tUndo').disabled = !undo.length;
    $('#tHint').hidden = st.items.length > 0 || viewMode;
  }

  /* bảng chọn đồ */
  function paintThumb(k) {
    var cvs = thumbs[k]; if (!cvs) return; var c = cvs.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cvs.width, cvs.height);
    c.setTransform(cvs.width / 60, 0, 0, cvs.width / 60, 0, 0); c.translate(30, 31);
    var sp = SP[k], s = Math.min(1, 25 / Math.max(sp.hw, sp.hh)); c.scale(s, s); sp.draw(c);
  }
  function itemButton(k) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'tbtn-item'; b.setAttribute('aria-label', 'Thêm ' + k);
    var cvs = document.createElement('canvas'); cvs.width = 120; cvs.height = 120; b.appendChild(cvs); thumbs[k] = cvs; paintThumb(k);
    b.addEventListener('click', function () { addItem(k); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); });
    return b;
  }
  function swatch(label, color, on, fn, ico) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'tsw' + (on ? ' on' : '');
    b.innerHTML = '<i style="background:' + color + '"></i><span></span>'; $('span', b).textContent = label;
    b.addEventListener('click', function () { fn(); renderTab(); });
    return b;
  }
  function chip(label, on, fn) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'tchip' + (on ? ' on' : ''); b.textContent = label;
    b.addEventListener('click', function () { fn(); renderTab(); }); return b;
  }
  function row(title) { var r = document.createElement('div'); r.className = 'trow'; var t = document.createElement('b'); t.textContent = title; r.appendChild(t); var w = document.createElement('div'); w.className = 'trow__in'; r.appendChild(w); r._in = w; return r; }
  function changeBuild(fn) { pushUndo(); fn(); save(); Snd.init(); Snd.tick(); vib(6); refreshBar(); }

  function renderTab() {
    var body = $('#tBody'); body.innerHTML = '';
    $$('.ttab', $('#tTabs')).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === tab); });
    if (tab === 'tree') {
      var r1 = row('Màu cây'); Object.keys(TREE_COLORS).forEach(function (k) { r1._in.appendChild(swatch(TREE_COLORS[k].n, TREE_COLORS[k].sw, st.treeColor === k, function () { changeBuild(function () { st.treeColor = k; }); })); });
      var r2 = row('Cao ' + st.tiers + ' tầng');
      r2._in.appendChild(chip('Thấp hơn', false, function () { if (st.tiers > 2) changeBuild(function () { st.tiers--; }); }));
      r2._in.appendChild(chip('Cao hơn', false, function () { if (st.tiers < 6) changeBuild(function () { st.tiers++; }); }));
      var r3 = row('Chậu'); Object.keys(POTS).forEach(function (k) { r3._in.appendChild(chip(POTS[k], st.pot === k, function () { changeBuild(function () { st.pot = k; }); })); });
      var r4 = row('Đỉnh cây'); Object.keys(TOPPERS).forEach(function (k) { r4._in.appendChild(chip(TOPPERS[k], st.topper === k, function () { changeBuild(function () { st.topper = k; }); })); });
      body.appendChild(r1); body.appendChild(r2); body.appendChild(r3); body.appendChild(r4);
    } else if (tab === 'bg') {
      var b1 = row('Nền'); Object.keys(BGS).forEach(function (k) { b1._in.appendChild(swatch(BGS[k].n, BGS[k].sw, st.bg === k, function () { changeBuild(function () { st.bg = k; }); })); });
      var b2 = row('Tuyết'); b2._in.appendChild(chip('Tuyết rơi', st.snow, function () { changeBuild(function () { st.snow = true; }); })); b2._in.appendChild(chip('Không tuyết', !st.snow, function () { changeBuild(function () { st.snow = false; }); }));
      body.appendChild(b1); body.appendChild(b2);
    } else if (tab === 'text') {
      var f = document.createElement('form'); f.className = 'tform'; f.autocomplete = 'off';
      f.innerHTML = '<input id="tTxt" type="text" maxlength="20" placeholder="Viết lời chúc"><button class="btn btn--small" type="submit">Thêm</button>';
      f.addEventListener('submit', function (e) { e.preventDefault(); var v = ($('#tTxt').value || '').trim(); if (v) { addItem('text', null, v); $('#tTxt').value = ''; } });
      body.appendChild(f);
      var pr = row('Gợi ý'); ['Merry Xmas', 'Ho ho ho', 'Giáng sinh vui', 'Cho Long'].forEach(function (t) { pr._in.appendChild(chip(t, false, function () { addItem('text', null, t); })); });
      body.appendChild(pr);
    } else {
      var w = document.createElement('div'); w.className = 'tgrid';
      ITEMS.forEach(function (it) { if (it[1] === tab) w.appendChild(itemButton(it[0])); });
      body.appendChild(w);
    }
  }
  function buildTabs() {
    var tabs = $('#tTabs'); tabs.innerHTML = '';
    var list = [['tree', 'Cây'], ['bg', 'Nền']].concat(CATS.map(function (c) { return [c.id, c.label]; })).concat([['text', 'Chữ']]);
    list.forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ttab'; b.setAttribute('data-t', t[0]); b.textContent = t[1];
      b.addEventListener('click', function () { tab = t[0]; Snd.init(); Snd.tick(); renderTab(); });
      tabs.appendChild(b);
    });
  }

  function magic() {
    pushUndo(); st.items = [];
    var plan = ['b-red', 'b-gold', 'b-blue', 'b-pink', 'b-mint', 'b-stripe', 'b-face', 'b-red', 'b-gold', 'b-purple', 'cane', 'cookie', 'lolli', 'heart', 'bell', 'sparkle', 'lights', 'g-red', 'g-green', 'g-gold', 'penguin', 'sock'];
    var gg = geom(st), order = plan.map(function (_, i) { return i; }).sort(function () { return Math.random() - 0.5; });
    plan.forEach(function (k, i) {
      var p = spawnPos(k);
      if (SP[k].cat !== 'qua' && k !== 'lights') { var y = gg.apex + 30 + (order[i] / plan.length) * (gg.base - gg.apex - 50), hw = hwAt(gg, y); p = { x: VW / 2 + rnd(-hw + 18, hw - 18), y: y }; } st.items.push({ k: k, x: p.x, y: p.y, s: 1, r: rnd(-0.25, 0.25), f: Math.random() < 0.5, born: NOW + i * 0.05 }); });
    sel = null; save(); refreshBar(); Snd.init(); Snd.milestone(); vib([10, 30, 10]);
    for (var i = 0; i < 12; i++) sparkBurst(rnd(90, 270), rnd(120, 380));
  }

  /* lưu ảnh và chia sẻ */
  function renderPng(cb) {
    var off = document.createElement('canvas'), S3 = 3; off.width = VW * S3; off.height = VH * S3;
    var c = off.getContext('2d'), fl = []; for (var i = 0; i < (st.snow ? 60 : 0); i++) fl.push({ x: rnd(0, VW), y: rnd(0, VH), r: rnd(1.2, 3.4), ph: rnd(0, 6), sw: 0 });
    drawScene(c, st, { k: S3, t: 1.2, flakes: fl.length ? fl : null, caption: st.name ? 'Cây Noel của ' + st.name : '' });
    off.toBlob(function (b) { cb(b); }, 'image/png');
  }
  var lastBlob = null, lastUrl = '';
  function openShare() {
    Snd.init(); Snd.milestone(); sel = null; refreshBar();
    $('#shareName').value = st.name || '';
    $('#shareModal').hidden = false; renderShare();
  }
  function renderShare() {
    renderPng(function (b) {
      lastBlob = b; if (lastUrl) URL.revokeObjectURL(lastUrl); lastUrl = URL.createObjectURL(b);
      $('#shareImg').src = lastUrl; $('#shareDl').href = lastUrl; $('#shareDl').download = 'cay-thong-noel.png';
    });
  }
  function shareLink() { return location.href.split('#')[0] + '#cay=' + encode(); }
  function bindShare() {
    $('#shareName').addEventListener('input', function (e) { st.name = e.target.value.slice(0, 16); save(); clearTimeout(bindShare.t); bindShare.t = setTimeout(renderShare, 250); });
    $('#shareClose').addEventListener('click', function () { $('#shareModal').hidden = true; Snd.tick(); });
    $('#shareDl').addEventListener('click', function () { Snd.tick(); toast('Đã lưu ảnh'); });
    $('#shareSend').addEventListener('click', function () {
      var url = shareLink(), text = 'Cây thông Noel mình vừa trang trí nè!';
      if (lastBlob && navigator.canShare && window.File) {
        var f = new File([lastBlob], 'cay-thong-noel.png', { type: 'image/png' });
        if (navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: 'Cây thông Noel', text: text + ' ' + url }).catch(function () {}); return; }
      }
      if (navigator.share) { navigator.share({ title: 'Cây thông Noel', text: text, url: url }).catch(function () {}); return; }
      copyLink();
    });
    $('#shareCopy').addEventListener('click', copyLink);
  }
  function copyLink() {
    var url = shareLink();
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { toast('Đã chép link cây'); }, function () { toast('Không chép được'); });
    else { var t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); toast('Đã chép link cây'); } catch (e) { toast('Hãy chép link trên thanh địa chỉ'); } t.remove(); }
  }

  /* mở và đóng */
  function openTree(mode, state) {
    viewMode = mode === 'view';
    if (state) st = state; else if (!viewMode) { load(); }
    sel = null; undo = []; open = true; root.hidden = false; root.classList.toggle('is-view', viewMode);
    $('#tTitle').textContent = viewMode ? (st.name ? 'Cây của ' + st.name : 'Cây Noel') : '';
    layout(); refreshBar(); if (!viewMode) { renderTab(); }
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    Snd.init(); Snd.tick();
  }
  function closeTree() { open = false; cancelAnimationFrame(raf); root.hidden = true; $('#shareModal').hidden = true; Snd.tick(); }

  function init() {
    if (!root) return;
    buildTabs(); bindShare();
    $('#openTree').addEventListener('click', function () { openTree('edit'); });
    $('#tBack').addEventListener('click', closeTree);
    $('#tUndo').addEventListener('click', function () { if (!undo.length) return; st = JSON.parse(undo.pop()); sel = null; save(); refreshBar(); renderTab(); Snd.init(); Snd.tick(); });
    $('#tMagic').addEventListener('click', magic);
    $('#tShare').addEventListener('click', openShare);
    $('#tBuild').addEventListener('click', function () { st = newState(); load(); openTree('edit'); });
    $$('#tSel [data-a]').forEach(function (b) { b.addEventListener('click', function () { selBtns[b.getAttribute('data-a')](); }); });
    document.addEventListener('keydown', function (e) { if (open && !viewMode && sel && (e.key === 'Delete' || e.key === 'Backspace') && !/input|textarea/i.test(e.target.tagName)) selBtns.del(); });
    window.addEventListener('resize', function () { if (open) layout(); });
    var m = /#cay=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (m) { try { openTree('view', decode(m[1])); } catch (e) { toast('Link cây không đọc được'); } }
    if (location.hash === '#test') window.__tree = { st: function () { return st; }, add: addItem, magic: magic, encode: encode, decode: decode, openShare: openShare };
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(init); else init();
})();
