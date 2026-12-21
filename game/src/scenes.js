// The Backward Clocktower — hand-drawn Canvas 2D scenes. Zero external assets.
// Logical canvas: 960 x 540. drawScene paints the scene only (no HUD / inventory).

const W = 960, H = 540;
const GOLD = '#d9a441', GOLD_L = '#f4cf7a', BRASS = '#b9822e', AMBER = '#ffb347';
const TEAL_D = '#0b2422', TEAL = '#123a36', TEAL_L = '#1d5a50', CREAM = '#f3e5c3';
const ROMAN = ['I', 'II', 'III', 'IV'];
const FORKS = [
  { name: 'Do', color: '#e4572e' }, { name: 'Re', color: '#f2a541' },
  { name: 'Mi', color: '#7fb069' }, { name: 'Sol', color: '#4ea5d9' },
  { name: 'La', color: '#9b5de5' },
];
const DIAL_NAMES = ['Owl', 'Key', 'Comet', 'Wolf'];

// Hotspot centres agreed with the main line (for hover glow).
const SPOTS = {
  0: { wrench: [150, 430, 52], oil: [250, 445, 48], rusty: [480, 300, 66],
       gear0: [330, 210, 70], gear1: [480, 165, 66], gear2: [630, 210, 70],
       gear3: [480, 330, 62], shard1: [760, 180, 48], key: [760, 270, 48], door1: [855, 300, 72] },
  1: { sheet: [170, 420, 56], fork0: [300, 380, 48], fork1: [395, 380, 48],
       fork2: [490, 380, 48], fork3: [585, 380, 48], fork4: [680, 380, 48],
       shard2: [770, 200, 48], chart: [770, 290, 52], door2: [865, 300, 72] },
  2: { telescope: [250, 330, 70], dial0: [430, 400, 56], dial1: [540, 400, 56],
       dial2: [650, 400, 56], gate: [760, 250, 84], clock: [760, 250, 84] },
};

function rnd(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function poly(ctx, pts) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}
function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [o, c] of stops) g.addColorStop(o, c); return g;
}
function rgrad(ctx, x, y, r, stops) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [o, c] of stops) g.addColorStop(o, c); return g;
}
function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold', font = 'Georgia, "Times New Roman", serif') {
  ctx.save(); ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align;
  ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(s, x, y); ctx.restore();
}
function shadowText(ctx, s, x, y, size, color, align = 'center') {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  text(ctx, s, x, y, size, color, align); ctx.restore();
}
function has(state, item) {
  const it = state && state.items;
  if (!it) return false;
  if (typeof it.has === 'function') return it.has(item);
  return Array.isArray(it) && it.includes(item);
}
function flagsOf(state) { return (state && state.flags) || {}; }

// ---------- atmosphere ----------
function lightning(ctx, t) {
  const c = t % 8.3;
  let a = 0;
  if (c < 0.09) a = 0.34 * (1 - c / 0.09);
  else if (c > 0.16 && c < 0.24) a = 0.2 * (1 - (c - 0.16) / 0.08);
  if (a > 0.01) { ctx.fillStyle = `rgba(210,228,255,${a})`; ctx.fillRect(0, 0, W, H); }
  return a;
}
function rain(ctx, t, x0, y0, x1, y1, n = 70, alpha = 0.35) {
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  ctx.strokeStyle = `rgba(174,205,226,${alpha})`; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const speed = 340 + rnd(i + 9) * 260;
    const x = x0 + rnd(i * 3 + 1) * (x1 - x0) + ((t * 55) % 40);
    const y = y0 + ((rnd(i * 7 + 2) * (y1 - y0) + t * speed) % (y1 - y0 + 30)) - 15;
    line(ctx, x, y, x - 5, y + 15 + rnd(i) * 10);
  }
  ctx.restore();
}
function dust(ctx, t, n = 42) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const x = (rnd(i * 13 + 4) * W + Math.sin(t * 0.22 + i) * 16 + W) % W;
    const y = 40 + rnd(i * 17 + 6) * 430 + Math.cos(t * 0.17 + i * 1.7) * 12;
    ctx.fillStyle = `rgba(244,207,122,${0.10 + rnd(i) * 0.20})`;
    circ(ctx, x, y, 0.8 + rnd(i * 3) * 1.9); ctx.fill();
  }
  ctx.restore();
}
function candle(ctx, x, y, t, s = 1, seed = 0) {
  const fl = Math.sin(t * 11 + seed * 7) * 0.14 + Math.sin(t * 23 + seed) * 0.07;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = rgrad(ctx, 0, -18, 74, [[0, 'rgba(255,190,90,.42)'], [0.45, 'rgba(255,150,60,.14)'], [1, 'rgba(255,140,50,0)']]);
  circ(ctx, 0, -18, 74); ctx.fill();
  ctx.fillStyle = '#3a2a18'; ell(ctx, 0, 22, 17, 5); ctx.fill();
  ctx.fillStyle = vgrad(ctx, -8, 22, [[0, '#f7ead0'], [0.6, '#e3cfa4'], [1, '#b99c6e']]);
  rr(ctx, -7, -8, 14, 30, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,248,225,.85)';
  poly(ctx, [[-7, -4], [-2, -4], [-3, 9], [-6, 5]]); ctx.fill();
  poly(ctx, [[3, -6], [7, -6], [6, 6], [4, 2]]); ctx.fill();
  ctx.save(); ctx.translate(fl * 7, -10); ctx.rotate(fl);
  ctx.fillStyle = rgrad(ctx, 0, -10, 20, [[0, '#fff6d8'], [0.4, '#ffc65c'], [0.8, 'rgba(240,110,30,.75)'], [1, 'rgba(240,110,30,0)']]);
  ell(ctx, 0, -11, 6.5, 15); ctx.fill();
  ctx.fillStyle = '#fffbe9'; ell(ctx, 0, -7, 2.6, 7); ctx.fill();
  ctx.restore(); ctx.restore();
}
function vignette(ctx, strength = 0.52) {
  ctx.fillStyle = rgrad(ctx, W / 2, H / 2, 620, [[0.52, 'rgba(0,0,0,0)'], [1, `rgba(2,10,10,${strength})`]]);
  ctx.fillRect(0, 0, W, H);
}
function hoverGlow(ctx, view, t) {
  if (!view.hover || view.screen !== 'room') return;
  const spot = (SPOTS[view.room] || {})[view.hover];
  if (!spot) return;
  const [x, y, r] = spot, pulse = 1 + Math.sin(t * 5) * 0.045;
  ctx.save();
  ctx.fillStyle = rgrad(ctx, x, y, r * 1.45 * pulse, [[0, 'rgba(255,205,90,.20)'], [0.7, 'rgba(255,190,70,.08)'], [1, 'rgba(255,190,70,0)']]);
  circ(ctx, x, y, r * 1.45 * pulse); ctx.fill();
  ctx.strokeStyle = `rgba(255,214,110,${0.75 + Math.sin(t * 5) * 0.2})`;
  ctx.lineWidth = 2.6; ctx.setLineDash([9, 6]); ctx.lineDashOffset = -t * 26;
  ctx.shadowColor = 'rgba(255,190,70,.9)'; ctx.shadowBlur = 13;
  circ(ctx, x, y, r * pulse); ctx.stroke();
  ctx.setLineDash([]); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,240,190,.55)';
  circ(ctx, x, y, (r - 6) * pulse); ctx.stroke();
  ctx.restore();
}

// ---------- architecture ----------
function brickWall(ctx, base = '#173d38', dark = '#0d2a27', light = 'rgba(120,190,170,.10)') {
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, base], [0.62, dark], [1, '#081d1b']]);
  ctx.fillRect(0, 0, W, H);
  const bh = 27, bw = 74;
  for (let row = 0; row * bh < 462; row++) {
    const off = (row % 2) * bw / 2;
    for (let col = -1; col * bw < W + bw; col++) {
      const x = col * bw + off, y = row * bh, v = rnd(row * 31 + col * 7);
      ctx.fillStyle = `rgba(${18 + v * 26},${58 + v * 30},${52 + v * 24},.55)`;
      rr(ctx, x + 2, y + 2, bw - 4, bh - 4, 3); ctx.fill();
      ctx.fillStyle = light; ctx.fillRect(x + 3, y + 3, bw - 6, 2);
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,.30)';
  for (let i = 0; i < 26; i++) { ell(ctx, rnd(i * 41) * W, rnd(i * 43) * 440, 26 + rnd(i) * 70, 10 + rnd(i * 2) * 30); ctx.fill(); }
}
function woodFloor(ctx, y0 = 452, tone = '#4a3018') {
  ctx.fillStyle = vgrad(ctx, y0, H, [[0, '#6b4522'], [0.25, tone], [1, '#241407']]);
  ctx.fillRect(0, y0, W, H - y0);
  ctx.strokeStyle = 'rgba(20,10,2,.65)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 12; i++) line(ctx, i * 88 - 40, H, 300 + i * 34, y0);
  for (let i = 0; i < 4; i++) { const y = y0 + 14 + i * 22; line(ctx, 0, y, W, y); }
  ctx.strokeStyle = 'rgba(255,205,130,.13)'; ctx.lineWidth = 1;
  for (let i = 0; i < 34; i++) {
    const y = y0 + 8 + rnd(i * 19) * 76, x = rnd(i * 23) * W;
    line(ctx, x, y, x + 50 + rnd(i) * 110, y + rnd(i * 2) * 3 - 1);
  }
  ctx.fillStyle = 'rgba(255,190,100,.07)'; ell(ctx, 480, y0 + 42, 390, 34); ctx.fill();
}
function beamsAndPillars(ctx) {
  // stone pillars
  for (const x of [26, 884]) {
    ctx.fillStyle = vgrad(ctx, 0, 470, [[0, '#2c4f4a'], [0.5, '#1a3833'], [1, '#0d2421']]);
    ctx.fillRect(x, 0, 50, 470);
    ctx.fillStyle = 'rgba(190,225,205,.12)'; ctx.fillRect(x + 5, 0, 7, 470);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x + 40, 0, 10, 470);
    for (let y = 42; y < 460; y += 58) { ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.fillRect(x, y, 50, 3); }
    ctx.fillStyle = '#31594f'; rr(ctx, x - 5, 58, 60, 20, 4); ctx.fill(); rr(ctx, x - 5, 414, 60, 22, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(217,164,65,.4)'; ctx.lineWidth = 1.4;
    rr(ctx, x - 5, 58, 60, 20, 4); ctx.stroke(); rr(ctx, x - 5, 414, 60, 22, 4); ctx.stroke();
  }
  // ceiling beams
  for (const [y, h] of [[0, 30], [44, 16]]) {
    ctx.fillStyle = vgrad(ctx, y, y + h, [[0, '#5d3d1e'], [0.5, '#3d2712'], [1, '#211304']]);
    ctx.fillRect(0, y, W, h);
    ctx.fillStyle = 'rgba(255,205,130,.12)'; ctx.fillRect(0, y + h - 3, W, 2);
  }
  ctx.fillStyle = '#2e1c0b';
  for (let x = 90; x < W; x += 150) ctx.fillRect(x, 28, 20, 20);
  // hanging chains
  ctx.strokeStyle = 'rgba(190,160,105,.55)'; ctx.lineWidth = 2;
  for (const x of [150, 810]) {
    for (let y = 60; y < 118; y += 11) { ell(ctx, x, y, 4, 6); ctx.stroke(); }
    ctx.fillStyle = '#8a6428'; circ(ctx, x, 126, 7); ctx.fill();
  }
}
function archedWindow(ctx, x, y, w, h, t, tint = '#9fc6dd') {
  ctx.save();
  ctx.fillStyle = rgrad(ctx, x + w / 2, y + h / 2, w, [[0, 'rgba(150,195,225,.20)'], [1, 'rgba(150,195,225,0)']]);
  circ(ctx, x + w / 2, y + h / 2, w); ctx.fill();
  const path = () => { ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2);
    ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); };
  path(); ctx.fillStyle = vgrad(ctx, y, y + h, [[0, '#24465e'], [0.55, '#16303f'], [1, '#0c1e29']]); ctx.fill();
  ctx.save(); path(); ctx.clip();
  ctx.fillStyle = 'rgba(235,244,255,.85)'; circ(ctx, x + w * 0.72, y + h * 0.2, 13); ctx.fill();
  ctx.fillStyle = 'rgba(36,70,94,.9)'; circ(ctx, x + w * 0.72 + 7, y + h * 0.2 - 4, 11); ctx.fill();
  for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(255,255,255,${0.25 + rnd(i * 3) * 0.6})`;
    circ(ctx, x + rnd(i * 29) * w, y + rnd(i * 31) * h * 0.7, 1.1); ctx.fill(); }
  rain(ctx, t, x, y, x + w, y + h, 46, 0.42);
  // droplets crawling down the glass
  ctx.strokeStyle = 'rgba(200,228,248,.5)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) {
    const dx = x + 8 + rnd(i * 37) * (w - 16);
    const dy = y + ((rnd(i * 41) * h + t * (14 + rnd(i) * 22)) % h);
    line(ctx, dx, dy, dx, dy + 9); circ(ctx, dx, dy + 11, 2.2); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(180,220,245,.08)'; poly(ctx, [[x + 8, y + h], [x + w * 0.45, y], [x + w * 0.68, y], [x + 34, y + h]]); ctx.fill();
  ctx.restore();
  path(); ctx.strokeStyle = '#0a1a18'; ctx.lineWidth = 9; ctx.stroke();
  path(); ctx.strokeStyle = 'rgba(217,164,65,.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(8,22,20,.9)'; ctx.lineWidth = 5;
  line(ctx, x + w / 2, y + 2, x + w / 2, y + h);
  line(ctx, x + 2, y + h * 0.45, x + w - 2, y + h * 0.45);
  line(ctx, x + 2, y + h * 0.74, x + w - 2, y + h * 0.74);
  ctx.fillStyle = '#24423c'; rr(ctx, x - 8, y + h, w + 16, 12, 3); ctx.fill();
  ctx.restore();
  void tint;
}
function door(ctx, x, y, t, opts = {}) {
  const { open = false, glow = false, label = '' } = opts;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = rgrad(ctx, 0, 0, 130, [[0, glow ? 'rgba(255,195,90,.30)' : 'rgba(255,195,90,.10)'], [1, 'rgba(255,195,90,0)']]);
  circ(ctx, 0, 0, 130); ctx.fill();
  // stone arch
  ctx.fillStyle = '#2b4c46';
  ctx.beginPath(); ctx.moveTo(-58, 118); ctx.lineTo(-58, -58); ctx.arc(0, -58, 58, Math.PI, 0);
  ctx.lineTo(58, 118); ctx.lineTo(42, 118); ctx.lineTo(42, -52); ctx.arc(0, -52, 42, 0, Math.PI, true);
  ctx.lineTo(-42, 118); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-58, 118); ctx.lineTo(-58, -58); ctx.arc(0, -58, 58, Math.PI, 0); ctx.lineTo(58, 118); ctx.stroke();
  if (open) {
    ctx.fillStyle = vgrad(ctx, -110, 118, [[0, '#ffe9b0'], [0.6, '#e8a94e'], [1, '#8a5a1e']]);
    ctx.beginPath(); ctx.moveTo(-42, 118); ctx.lineTo(-42, -52); ctx.arc(0, -52, 42, Math.PI, 0); ctx.lineTo(42, 118); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,220,.75)'; ell(ctx, 0, 30, 26, 74); ctx.fill();
  }
  // wooden leaf (ajar when open)
  ctx.save(); if (open) { ctx.translate(-42, 0); ctx.transform(0.42, 0, -0.06, 1, 0, 0); ctx.translate(42, 0); }
  ctx.fillStyle = vgrad(ctx, -110, 118, [[0, '#6e4722'], [0.55, '#4c2f14'], [1, '#2c1a08']]);
  ctx.beginPath(); ctx.moveTo(-42, 118); ctx.lineTo(-42, -52); ctx.arc(0, -52, 42, Math.PI, 0); ctx.lineTo(42, 118); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.moveTo(-42, 118); ctx.lineTo(-42, -52); ctx.arc(0, -52, 42, Math.PI, 0); ctx.lineTo(42, 118); ctx.closePath(); ctx.clip();
  ctx.strokeStyle = 'rgba(15,7,1,.65)'; ctx.lineWidth = 2.4;
  for (let px = -28; px <= 28; px += 14) line(ctx, px, -110, px, 118);
  ctx.strokeStyle = 'rgba(255,205,130,.14)'; ctx.lineWidth = 1;
  for (let i = 0; i < 16; i++) { const px = -38 + rnd(i * 7) * 76; line(ctx, px, -80 + rnd(i) * 60, px + 3, 60 + rnd(i * 2) * 50); }
  ctx.restore();
  // iron bands + rivets
  for (const by of [-38, 22, 82]) {
    ctx.fillStyle = '#22282b'; ctx.fillRect(-42, by, 84, 13);
    ctx.fillStyle = 'rgba(220,230,235,.18)'; ctx.fillRect(-42, by, 84, 2);
    ctx.fillStyle = '#9aa4a8';
    for (let px = -34; px <= 34; px += 17) { circ(ctx, px, by + 6.5, 2.6); ctx.fill(); }
  }
  // ring handle + keyhole
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.shadowColor = 'rgba(255,190,80,.6)'; ctx.shadowBlur = 6;
  circ(ctx, 24, 8, 13 + Math.sin(t * 1.6) * 0.6); ctx.stroke(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#15181a'; circ(ctx, 24, -16, 5); ctx.fill();
  poly(ctx, [[20, -13], [28, -13], [26, -2], [22, -2]]); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.8)'; ctx.lineWidth = 1.6; circ(ctx, 24, -12, 10); ctx.stroke();
  ctx.restore();
  if (label) text(ctx, label, 0, -132, 15, GOLD_L);
  ctx.restore();
}
function crateBarrel(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ell(ctx, 0, 44, 62, 11); ctx.fill();
  ctx.fillStyle = vgrad(ctx, -30, 44, [[0, '#7a5327'], [1, '#3d2712']]);
  rr(ctx, -52, -28, 62, 70, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(18,9,2,.7)'; ctx.lineWidth = 3; rr(ctx, -52, -28, 62, 70, 4); ctx.stroke();
  line(ctx, -52, -28, 10, 42); line(ctx, 10, -28, -52, 42);
  ctx.fillStyle = vgrad(ctx, -38, 44, [[0, '#8a5f30'], [0.5, '#5d3d1e'], [1, '#33200d']]);
  ctx.beginPath(); ctx.moveTo(22, -34); ctx.quadraticCurveTo(58, 2, 22, 42);
  ctx.lineTo(66, 42); ctx.quadraticCurveTo(88, 2, 66, -34); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#22282b'; ctx.lineWidth = 5;
  for (const by of [-20, 6, 32]) { ctx.beginPath(); ctx.moveTo(20, by); ctx.quadraticCurveTo(54, by + 7, 78, by); ctx.stroke(); }
  ctx.fillStyle = '#a87c40'; ell(ctx, 44, -34, 23, 7); ctx.fill();
  ctx.restore();
}

// ---------- objects ----------
function gear(ctx, x, y, r, angle, opts = {}) {
  const { teeth = 12, body = ['#e8bc62', '#a9782a', '#6e4c14'], hub = '#3a2a12', label = '', lit = false, rust = false } = opts;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.42)'; ell(ctx, 5, r * 0.92, r * 0.95, r * 0.2); ctx.fill();
  if (lit) { ctx.fillStyle = rgrad(ctx, 0, 0, r * 1.6, [[0, 'rgba(255,205,90,.34)'], [1, 'rgba(255,205,90,0)']]);
    circ(ctx, 0, 0, r * 1.6); ctx.fill(); }
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, body[0]); g.addColorStop(0.52, body[1]); g.addColorStop(1, body[2]);
  ctx.fillStyle = g; ctx.strokeStyle = 'rgba(30,18,4,.85)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2, step = Math.PI * 2 / teeth;
    const pts = [[a, r * 0.86], [a + step * 0.22, r * 0.86], [a + step * 0.34, r], [a + step * 0.62, r], [a + step * 0.74, r * 0.86]];
    for (const [ang, rad] of pts) {
      const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
      if (i === 0 && ang === a) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  circ(ctx, 0, 0, r * 0.78); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,232,170,.4)'; ctx.lineWidth = 2; circ(ctx, 0, 0, r * 0.72); ctx.stroke();
  ctx.strokeStyle = 'rgba(30,18,4,.55)'; circ(ctx, 0, 0, r * 0.58); ctx.stroke();
  // spokes with cut-outs
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.fillStyle = 'rgba(10,26,24,.88)';
    ell(ctx, Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44, r * 0.17, r * 0.12, a); ctx.fill();
    ctx.strokeStyle = 'rgba(255,232,170,.28)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  if (rust) {
    for (let i = 0; i < 30; i++) {
      const a = rnd(i * 13 + 5) * Math.PI * 2, d = rnd(i * 17) * r * 0.82;
      ctx.fillStyle = `rgba(${140 + rnd(i) * 60},${62 + rnd(i * 2) * 30},26,${0.35 + rnd(i * 3) * 0.45})`;
      circ(ctx, Math.cos(a) * d, Math.sin(a) * d, 2 + rnd(i * 5) * 7); ctx.fill();
    }
  }
  ctx.fillStyle = rgrad(ctx, -r * 0.08, -r * 0.08, r * 0.3, [[0, '#f4cf7a'], [0.6, '#a9782a'], [1, hub]]);
  circ(ctx, 0, 0, r * 0.24); ctx.fill();
  ctx.strokeStyle = 'rgba(30,18,4,.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#1c1206'; circ(ctx, 0, 0, r * 0.09); ctx.fill();
  ctx.fillStyle = '#e9d9ae';
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; circ(ctx, Math.cos(a) * r * 0.17, Math.sin(a) * r * 0.17, r * 0.028); ctx.fill(); }
  ctx.restore();
  if (label) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(8,24,22,.82)'; rr(ctx, -24, r * 0.30, 48, 27, 13); ctx.fill();
    ctx.strokeStyle = lit ? GOLD_L : 'rgba(217,164,65,.75)'; ctx.lineWidth = 1.8; ctx.stroke();
    shadowText(ctx, label, 0, r * 0.30 + 14, 19, lit ? '#ffe9a8' : CREAM);
    ctx.restore();
  }
}
function shard(ctx, x, y, t, color = '#8fe3ff', s = 1) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2.1 + x) * 4); ctx.scale(s, s);
  ctx.fillStyle = rgrad(ctx, 0, 0, 58, [[0, 'rgba(150,230,255,.42)'], [1, 'rgba(150,230,255,0)']]);
  circ(ctx, 0, 0, 58); ctx.fill();
  ctx.rotate(Math.sin(t * 1.4 + x) * 0.14);
  const g = ctx.createLinearGradient(-16, -30, 18, 30);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, color); g.addColorStop(1, '#2b7fa8');
  ctx.fillStyle = g; ctx.strokeStyle = 'rgba(230,250,255,.9)'; ctx.lineWidth = 1.8;
  poly(ctx, [[0, -34], [17, -8], [11, 30], [-6, 20], [-18, -12]]); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.4;
  line(ctx, 0, -34, -2, 18); line(ctx, 17, -8, -6, 20); line(ctx, -18, -12, 11, 30);
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 5; i++) {
    const a = t * 1.8 + i * 1.26, d = 30 + Math.sin(t * 3 + i) * 6;
    const px = Math.cos(a) * d, py = Math.sin(a) * d * 0.8;
    poly(ctx, [[px, py - 6], [px + 2, py], [px, py + 6], [px - 2, py]]); ctx.fill();
  }
  ctx.restore();
}
function brassKey(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.9) * 3); ctx.rotate(-0.5 + Math.sin(t * 1.3) * 0.06);
  ctx.fillStyle = rgrad(ctx, 0, 0, 56, [[0, 'rgba(255,205,90,.36)'], [1, 'rgba(255,205,90,0)']]);
  circ(ctx, 0, 0, 56); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(255,190,80,.75)'; ctx.shadowBlur = 10;
  circ(ctx, -24, 0, 15); ctx.stroke();
  line(ctx, -10, 0, 34, 0);
  ctx.lineWidth = 6; line(ctx, 24, 0, 24, 15); line(ctx, 34, 0, 34, 20);
  ctx.shadowBlur = 0; ctx.strokeStyle = GOLD_L; ctx.lineWidth = 2.4;
  circ(ctx, -24, 0, 15); ctx.stroke(); line(ctx, -10, -2, 34, -2);
  ctx.fillStyle = '#7fd4c1'; circ(ctx, -24, 0, 5); ctx.fill();
  ctx.restore();
}
function wrench(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.55);
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ell(ctx, 4, 22, 52, 10); ctx.fill();
  ctx.fillStyle = rgrad(ctx, 0, 0, 62, [[0, 'rgba(255,205,90,.22)'], [1, 'rgba(255,205,90,0)']]);
  circ(ctx, 0, 0, 62); ctx.fill();
  const g = ctx.createLinearGradient(-50, -20, 50, 20);
  g.addColorStop(0, '#d7dee2'); g.addColorStop(0.5, '#8d979e'); g.addColorStop(1, '#525c62');
  ctx.fillStyle = g; ctx.strokeStyle = 'rgba(10,16,18,.8)'; ctx.lineWidth = 2;
  rr(ctx, -14, -8, 66, 16, 8); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(-30, 0, 21, 0.65, Math.PI * 2 - 0.65);
  ctx.lineTo(-16, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  circ(ctx, 48, 0, 13); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#26313a'; circ(ctx, 48, 0, 6.5); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 2.4; line(ctx, -8, -5, 42, -5);
  ctx.fillStyle = 'rgba(120,70,30,.5)';
  for (let i = 0; i < 7; i++) { circ(ctx, -6 + rnd(i * 7) * 48, -5 + rnd(i * 11) * 10, 2.4); ctx.fill(); }
  ctx.restore(); void t;
}
function oilCan(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ell(ctx, 0, 38, 44, 9); ctx.fill();
  ctx.fillStyle = rgrad(ctx, 0, 0, 60, [[0, 'rgba(255,205,90,.24)'], [1, 'rgba(255,205,90,0)']]);
  circ(ctx, 0, 0, 60); ctx.fill();
  ctx.fillStyle = vgrad(ctx, -26, 38, [[0, '#c98f3a'], [0.5, '#8a5f24'], [1, '#54380f']]);
  poly(ctx, [[-26, 38], [-20, -16], [20, -16], [26, 38]]); ctx.fill();
  ctx.strokeStyle = 'rgba(30,18,4,.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#e8bc62'; ell(ctx, 0, -16, 20, 6); ctx.fill(); ctx.stroke();
  // long spout + droplet
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(10, -18); ctx.quadraticCurveTo(30, -42, 46, -50); ctx.stroke();
  ctx.strokeStyle = GOLD_L; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(12, -20); ctx.quadraticCurveTo(30, -43, 45, -51); ctx.stroke();
  const dy = ((t * 26) % 34);
  ctx.fillStyle = `rgba(255,205,90,${1 - dy / 40})`; ell(ctx, 49, -46 + dy, 3, 4.6); ctx.fill();
  // handle + label
  ctx.strokeStyle = '#6e4c14'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(-27, 8, 15, Math.PI * 0.45, Math.PI * 1.55); ctx.stroke();
  ctx.fillStyle = '#f3e5c3'; rr(ctx, -17, 2, 34, 24, 3); ctx.fill();
  ctx.strokeStyle = '#8a6428'; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, 'OIL', 0, 11, 12, '#5d3d10');
  ctx.fillStyle = '#b9822e'; poly(ctx, [[-4, 24], [4, 24], [0, 17]]); ctx.fill();
  ctx.restore();
}
function paperSheet(ctx, x, y, t, opts = {}) {
  const { title = '', lines = 5, star = false, open = false } = opts;
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.6 + x) * 2); ctx.rotate(-0.06);
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ell(ctx, 4, 42, 52, 10); ctx.fill();
  ctx.fillStyle = rgrad(ctx, 0, 0, 66, [[0, 'rgba(255,220,150,.28)'], [1, 'rgba(255,220,150,0)']]);
  circ(ctx, 0, 0, 66); ctx.fill();
  ctx.fillStyle = vgrad(ctx, -42, 42, [[0, '#f8edd2'], [0.7, '#e8d5a8'], [1, '#c9ad76']]);
  poly(ctx, [[-42, -40], [38, -44], [44, 36], [18, 42], [-38, 38]]); ctx.fill();
  ctx.strokeStyle = 'rgba(110,80,40,.75)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = 'rgba(150,105,50,.28)';
  for (let i = 0; i < 8; i++) { circ(ctx, -34 + rnd(i * 7) * 72, -34 + rnd(i * 11) * 70, 3 + rnd(i) * 6); ctx.fill(); }
  if (title) text(ctx, title, 0, -30, 13, '#5d3d10');
  if (star) {
    ctx.strokeStyle = 'rgba(70,90,140,.75)'; ctx.lineWidth = 1.4;
    const pts = [[-28, 18], [-14, -8], [2, 8], [14, -20], [30, -2], [20, 22]];
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
    for (const [px, py] of pts) { ctx.fillStyle = '#31517e'; circ(ctx, px, py, 3.4); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,190,.9)'; circ(ctx, px, py, 1.5); ctx.fill(); }
    ctx.strokeStyle = 'rgba(138,100,40,.65)'; circ(ctx, 0, 2, 34); ctx.stroke(); circ(ctx, 0, 2, 26); ctx.stroke();
  } else {
    // staff lines + notes
    ctx.strokeStyle = 'rgba(80,58,28,.8)'; ctx.lineWidth = 1.3;
    for (let s = 0; s < 2; s++) for (let i = 0; i < 5; i++) line(ctx, -34, -16 + s * 34 + i * 5, 36, -18 + s * 34 + i * 5);
    for (let i = 0; i < lines + 4; i++) {
      const nx = -28 + i * 8, ny = -8 + Math.sin(i * 1.7) * 9 + (i > 4 ? 30 : 0);
      ctx.fillStyle = '#3a2a12'; ell(ctx, nx, ny, 4, 3, -0.4); ctx.fill();
      ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 1.6; line(ctx, nx + 3.6, ny, nx + 3.6, ny - 15);
    }
  }
  if (open) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; rr(ctx, -48, -50, 96, 98, 8); ctx.stroke(); }
  ctx.restore();
}
function pendulumClock(ctx, x, y, t, hour = 11, backward = true) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = rgrad(ctx, 0, 10, 120, [[0, 'rgba(255,205,90,.20)'], [1, 'rgba(255,205,90,0)']]);
  circ(ctx, 0, 10, 120); ctx.fill();
  ctx.fillStyle = vgrad(ctx, -72, 96, [[0, '#6e4722'], [0.55, '#452a11'], [1, '#281704']]);
  rr(ctx, -52, -74, 104, 172, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.65)'; ctx.lineWidth = 2.4; ctx.stroke();
  poly(ctx, [[-60, -70], [0, -104], [60, -70]]); ctx.fillStyle = '#38220e'; ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.6)'; ctx.stroke();
  ctx.fillStyle = GOLD; circ(ctx, 0, -104, 6); ctx.fill();
  // face
  ctx.fillStyle = rgrad(ctx, -12, -46, 62, [[0, '#fff6dc'], [0.7, '#ecd9a8'], [1, '#c9ad76']]);
  circ(ctx, 0, -34, 46); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = 'rgba(90,60,20,.5)'; ctx.lineWidth = 1.4; circ(ctx, 0, -34, 39); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    ctx.strokeStyle = '#4a3010'; ctx.lineWidth = i % 3 === 0 ? 3.4 : 1.8;
    line(ctx, Math.cos(a) * 33, -34 + Math.sin(a) * 33, Math.cos(a) * 39, -34 + Math.sin(a) * 39);
  }
  text(ctx, 'XII', 0, -62, 13, '#4a3010'); text(ctx, 'VI', 0, -6, 13, '#4a3010');
  text(ctx, 'III', 29, -34, 12, '#4a3010'); text(ctx, 'IX', -29, -34, 12, '#4a3010');
  const dir = backward ? -1 : 1;
  const ha = ((hour % 12) / 12) * Math.PI * 2 - Math.PI / 2;
  const ma = dir * t * 0.55 - Math.PI / 2;
  ctx.strokeStyle = '#2c1c08'; ctx.lineCap = 'round';
  ctx.lineWidth = 5; line(ctx, 0, -34, Math.cos(ha) * 24, -34 + Math.sin(ha) * 24);
  ctx.lineWidth = 3.4; line(ctx, 0, -34, Math.cos(ma) * 34, -34 + Math.sin(ma) * 34);
  ctx.fillStyle = GOLD; circ(ctx, 0, -34, 5); ctx.fill();
  // glass pendulum case
  ctx.fillStyle = 'rgba(160,210,225,.13)'; rr(ctx, -34, 22, 68, 66, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.5)'; ctx.lineWidth = 1.8; ctx.stroke();
  const swing = Math.sin(t * 2.2) * 0.42;
  ctx.save(); ctx.translate(0, 26); ctx.rotate(swing);
  ctx.strokeStyle = '#c9a24e'; ctx.lineWidth = 3.4; line(ctx, 0, 0, 0, 48);
  ctx.fillStyle = rgrad(ctx, -5, 44, 22, [[0, '#ffe9a8'], [0.55, '#d9a441'], [1, '#7a5516']]);
  circ(ctx, 0, 54, 15); ctx.fill(); ctx.strokeStyle = 'rgba(60,40,8,.7)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.16)'; poly(ctx, [[-30, 88], [-8, 24], [4, 24], [-16, 88]]); ctx.fill();
  ctx.restore();
}
function cluePlaque(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(6,22,20,.88)'; rr(ctx, -104, -21, 208, 42, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.85)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = GOLD; circ(ctx, -92, 0, 3.4); ctx.fill(); circ(ctx, 92, 0, 3.4); ctx.fill();
  shadowText(ctx, s, 0, 1, 21, '#ffe9a8');
  ctx.restore();
}

// ---------- title / end ----------
function towerSilhouette(ctx, cx, baseY, s, t, litWindows = true) {
  ctx.save(); ctx.translate(cx, baseY); ctx.scale(s, s);
  ctx.fillStyle = '#0e2c2a';
  poly(ctx, [[-58, 0], [-46, -300], [46, -300], [58, 0]]); ctx.fill();
  ctx.fillStyle = 'rgba(120,190,170,.14)'; poly(ctx, [[-58, 0], [-46, -300], [-18, -300], [-24, 0]]); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2;
  for (let y = -36; y > -296; y -= 34) line(ctx, -56 + (y + 300) * 0.02, y, 56 - (y + 300) * 0.02, y);
  // clock chamber + spire
  ctx.fillStyle = '#123a36'; rr(ctx, -62, -386, 124, 92, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.45)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#081d1b'; poly(ctx, [[-72, -382], [0, -486], [72, -382]]); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.5)'; ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; line(ctx, 0, -486, 0, -522);
  ctx.fillStyle = GOLD_L; circ(ctx, 0, -526, 5); ctx.fill();
  ctx.fillStyle = '#d9a441'; poly(ctx, [[0, -518], [34, -508 + Math.sin(t * 6) * 3], [0, -498]]); ctx.fill();
  // great backward clock face
  ctx.fillStyle = rgrad(ctx, -14, -352, 62, [[0, '#fff3cf'], [0.7, '#e8cf92'], [1, '#b98f42']]);
  circ(ctx, 0, -340, 47); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 6; ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2;
    ctx.strokeStyle = '#4a3010'; ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    line(ctx, Math.cos(a) * 36, -340 + Math.sin(a) * 36, Math.cos(a) * 43, -340 + Math.sin(a) * 43); }
  const ha = -t * 0.12 - Math.PI / 2, ma = -t * 0.9 - Math.PI / 2;
  ctx.strokeStyle = '#2c1c08'; ctx.lineCap = 'round';
  ctx.lineWidth = 6; line(ctx, 0, -340, Math.cos(ha) * 26, -340 + Math.sin(ha) * 26);
  ctx.lineWidth = 4; line(ctx, 0, -340, Math.cos(ma) * 38, -340 + Math.sin(ma) * 38);
  ctx.fillStyle = GOLD; circ(ctx, 0, -340, 6); ctx.fill();
  ctx.fillStyle = rgrad(ctx, 0, -340, 92, [[0, 'rgba(255,220,140,.30)'], [1, 'rgba(255,220,140,0)']]);
  circ(ctx, 0, -340, 92); ctx.fill();
  if (litWindows) for (let i = 0; i < 6; i++) {
    const wy = -262 + i * 42, wx = (i % 2 ? 16 : -18);
    const flick = 0.72 + Math.sin(t * 7 + i * 3) * 0.2;
    ctx.fillStyle = `rgba(255,190,90,${flick})`;
    ctx.beginPath(); ctx.moveTo(wx - 9, wy + 14); ctx.lineTo(wx - 9, wy - 4);
    ctx.arc(wx, wy - 4, 9, Math.PI, 0); ctx.lineTo(wx + 9, wy + 14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 2; ctx.stroke();
    line(ctx, wx, wy - 13, wx, wy + 14);
  }
  // door glow
  ctx.fillStyle = 'rgba(255,190,90,.9)';
  ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(-17, -34); ctx.arc(0, -34, 17, Math.PI, 0); ctx.lineTo(17, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawTitle(ctx, view, t) {
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#071a26'], [0.45, '#0d2c33'], [0.78, '#123a36'], [1, '#081d1b']]);
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 130; i++) {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + i));
    ctx.fillStyle = `rgba(255,248,220,${0.25 + rnd(i) * 0.6 * tw})`;
    circ(ctx, rnd(i * 13) * W, rnd(i * 17) * 330, rnd(i * 3) * 1.7 + 0.5); ctx.fill();
  }
  // moon + clouds
  ctx.fillStyle = rgrad(ctx, 806, 86, 120, [[0, 'rgba(240,246,255,.5)'], [1, 'rgba(240,246,255,0)']]);
  circ(ctx, 806, 86, 120); ctx.fill();
  ctx.fillStyle = '#eef3e4'; circ(ctx, 806, 86, 42); ctx.fill();
  ctx.fillStyle = 'rgba(180,195,190,.55)';
  circ(ctx, 790, 74, 9); ctx.fill(); circ(ctx, 820, 98, 7); ctx.fill(); circ(ctx, 800, 104, 5); ctx.fill();
  ctx.fillStyle = 'rgba(10,28,36,.72)';
  for (let i = 0; i < 7; i++) {
    const cx = ((rnd(i * 23) * 1100 + t * (9 + i * 2)) % 1180) - 110, cy = 38 + rnd(i * 29) * 120;
    ell(ctx, cx, cy, 92 + rnd(i) * 70, 20 + rnd(i * 2) * 13); ctx.fill();
    ell(ctx, cx + 52, cy + 9, 66, 16); ctx.fill();
  }
  // distant rooftops + hills
  ctx.fillStyle = '#0a2426';
  poly(ctx, [[0, 470], [0, 402], [90, 402], [130, 366], [210, 402], [300, 402], [340, 428], [620, 428], [680, 392], [770, 428], [850, 396], [960, 430], [960, 470]]); ctx.fill();
  for (let i = 0; i < 42; i++) {
    if (rnd(i * 7) < 0.35) continue;
    ctx.fillStyle = `rgba(255,196,96,${0.45 + rnd(i) * 0.5})`;
    ctx.fillRect(18 + rnd(i * 31) * 920, 408 + rnd(i * 37) * 44, 7, 10);
  }
  ctx.fillStyle = vgrad(ctx, 458, H, [[0, '#12322e'], [1, '#051312']]);
  ctx.fillRect(0, 458, W, H - 458);
  ctx.fillStyle = 'rgba(190,220,235,.14)'; ell(ctx, 480, 506, 360, 20); ctx.fill();
  for (let i = 0; i < 26; i++) { ctx.strokeStyle = 'rgba(190,220,235,.22)'; ctx.lineWidth = 1.6;
    ell(ctx, rnd(i * 41) * W, 472 + rnd(i * 43) * 58, 8 + ((t * 22 + i * 9) % 20), 3.4); ctx.stroke(); }
  towerSilhouette(ctx, 480, 472, 0.82, t);
  rain(ctx, t, 0, 0, W, H, 130, 0.34);
  lightning(ctx, t);
  // title plaque
  ctx.save();
  ctx.fillStyle = 'rgba(5,20,19,.62)'; rr(ctx, 168, 54, 624, 158, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.75)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(217,164,65,.32)'; ctx.lineWidth = 1.2; rr(ctx, 178, 64, 604, 138, 15); ctx.stroke();
  for (const [cx, cy] of [[192, 78], [768, 78], [192, 188], [768, 188]]) {
    ctx.fillStyle = GOLD; circ(ctx, cx, cy, 4.5); ctx.fill(); }
  ctx.shadowColor = 'rgba(255,190,80,.55)'; ctx.shadowBlur = 18;
  shadowText(ctx, 'THE BACKWARD', 480, 102, 47, '#ffe9a8');
  shadowText(ctx, 'CLOCKTOWER', 480, 148, 47, '#ffe9a8');
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(217,164,65,.8)'; ctx.lineWidth = 1.8;
  line(ctx, 300, 176, 432, 176); line(ctx, 528, 176, 660, 176);
  ctx.fillStyle = GOLD; poly(ctx, [[480, 166], [490, 176], [480, 186], [470, 176]]); ctx.fill();
  shadowText(ctx, '逆 时 钟 楼 · 暴雨夜的三层密室', 480, 198, 20, CREAM);
  ctx.restore();
  dust(ctx, t, 24); vignette(ctx, 0.42);
  void view;
}
function drawEnd(ctx, view, t) {
  const f = flagsOf(view.state);
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#2a3d5e'], [0.42, '#7a5a6e'], [0.68, '#e8935a'], [1, '#3a2c22']]);
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 80; i++) { ctx.fillStyle = `rgba(255,250,230,${(1 - rnd(i * 17)) * 0.7})`;
    circ(ctx, rnd(i * 13) * W, rnd(i * 17) * 220, 1.3); ctx.fill(); }
  // rising sun + rays
  ctx.save(); ctx.translate(480, 392);
  for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i / 12 * Math.PI * 2 + t * 0.03);
    ctx.fillStyle = 'rgba(255,214,140,.13)'; poly(ctx, [[0, -18], [360, -52], [360, 52]]); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = rgrad(ctx, 0, 0, 210, [[0, 'rgba(255,240,190,.95)'], [0.35, 'rgba(255,196,96,.55)'], [1, 'rgba(255,160,70,0)']]);
  circ(ctx, 0, 0, 210); ctx.fill();
  ctx.fillStyle = '#fff3cf'; circ(ctx, 0, 0, 58); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(90,60,70,.5)';
  for (let i = 0; i < 6; i++) { const cx = ((rnd(i * 23) * 1100 + t * 12) % 1180) - 110;
    ell(ctx, cx, 92 + i * 38, 110, 17); ctx.fill(); }
  // birds
  ctx.strokeStyle = 'rgba(30,26,40,.85)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const bx = ((i * 137 + t * (26 + i * 3)) % 1060) - 50, by = 84 + rnd(i * 7) * 130 + Math.sin(t * 2 + i) * 7;
    const flap = Math.sin(t * 9 + i * 2) * 6;
    ctx.beginPath(); ctx.moveTo(bx - 13, by - flap); ctx.quadraticCurveTo(bx - 4, by + 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by + 4, bx + 13, by - flap); ctx.stroke();
  }
  ctx.fillStyle = '#1c2b2a';
  poly(ctx, [[0, 540], [0, 438], [180, 408], [360, 442], [600, 442], [790, 406], [960, 440], [960, 540]]); ctx.fill();
  towerSilhouette(ctx, 300, 466, 0.72, t, false);
  // open star gate on the right
  ctx.save(); ctx.translate(700, 322);
  ctx.fillStyle = rgrad(ctx, 0, 0, 190, [[0, 'rgba(255,236,180,.75)'], [0.55, 'rgba(255,190,90,.28)'], [1, 'rgba(255,190,90,0)']]);
  circ(ctx, 0, 0, 190); ctx.fill();
  ctx.strokeStyle = GOLD_L; ctx.lineWidth = 9; ctx.shadowColor = 'rgba(255,210,110,.95)'; ctx.shadowBlur = 24;
  circ(ctx, 0, 0, 104); ctx.stroke(); ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,240,200,.75)'; ctx.lineWidth = 2.4; circ(ctx, 0, 0, 90); ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + t * 0.14;
    ctx.fillStyle = '#ffe9a8'; circ(ctx, Math.cos(a) * 104, Math.sin(a) * 104, 5); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,250,228,.92)'; ell(ctx, 0, 8, 62, 86); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,140,.55)'; ell(ctx, 0, 26, 40, 62); ctx.fill();
  // keeper silhouette stepping into dawn
  ctx.fillStyle = '#24303a';
  circ(ctx, 0, -34, 14); ctx.fill();
  poly(ctx, [[-13, -20], [13, -20], [19, 62], [6, 62], [2, 22], [-4, 62], [-17, 62]]); ctx.fill();
  ctx.strokeStyle = '#24303a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  line(ctx, -11, -12, -30, 22); line(ctx, 11, -12, 30, 16);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = 'rgba(8,22,24,.66)'; rr(ctx, 228, 40, 504, 122, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(244,207,122,.85)'; ctx.lineWidth = 2.4; ctx.stroke();
  shadowText(ctx, f.escaped ? '★ YOU ESCAPED ★' : 'THE STAR GATE IS OPEN', 480, 82, 42, '#ffe9a8');
  shadowText(ctx, 'The backward clocktower ticks forwards at last', 480, 128, 20, CREAM);
  ctx.restore();
  dust(ctx, t, 30); vignette(ctx, 0.36);
}

// ---------- room 0 : gear layer ----------
function drawRoom0(ctx, view, t) {
  const st = view.state || {}, f = flagsOf(st);
  brickWall(ctx, '#17403a', '#0d2a27');
  archedWindow(ctx, 96, 78, 104, 196, t);
  archedWindow(ctx, 676, 66, 88, 160, t + 2);
  beamsAndPillars(ctx);
  // steam pipes along the top + valves
  ctx.save();
  for (const [py, pw, col] of [[86, 17, '#5d6a6e'], [112, 11, '#7a5a2e']]) {
    ctx.fillStyle = vgrad(ctx, py, py + pw, [[0, '#aeb8bc'], [0.45, col], [1, '#232a2d']]);
    ctx.fillRect(70, py, 820, pw);
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(70, py + 2, 820, 2.4);
    ctx.fillStyle = '#2c3438';
    for (let x = 150; x < 880; x += 146) ctx.fillRect(x, py - 3, 13, pw + 6);
  }
  for (const vx of [222, 742]) {
    ctx.strokeStyle = '#b04a32'; ctx.lineWidth = 5;
    circ(ctx, vx, 132, 17); ctx.stroke();
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + t * 0.25;
      line(ctx, vx, 132, vx + Math.cos(a) * 17, 132 + Math.sin(a) * 17); }
    ctx.fillStyle = '#7a2e1e'; circ(ctx, vx, 132, 5); ctx.fill();
  }
  // steam puffs
  for (let i = 0; i < 7; i++) {
    const ph = (t * 0.32 + i / 7) % 1;
    ctx.fillStyle = `rgba(225,240,242,${0.30 * (1 - ph)})`;
    circ(ctx, 742 + Math.sin(ph * 7 + i) * 14, 112 - ph * 56, 7 + ph * 21); ctx.fill();
  }
  ctx.restore();
  woodFloor(ctx);
  crateBarrel(ctx, 112, 402, 0.92);
  // counterweight + chain on the left
  ctx.save();
  ctx.strokeStyle = 'rgba(200,170,110,.7)'; ctx.lineWidth = 2.4;
  for (let y = 60; y < 196 + Math.sin(t * 0.9) * 7; y += 11) { ell(ctx, 96, y, 4.4, 6.4); ctx.stroke(); }
  const wy = 214 + Math.sin(t * 0.9) * 7;
  ctx.fillStyle = vgrad(ctx, wy - 30, wy + 34, [[0, '#6a747a'], [0.5, '#39424a'], [1, '#171e24']]);
  poly(ctx, [[76, wy - 26], [116, wy - 26], [124, wy + 32], [68, wy + 32]]); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.6)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '50', 96, wy + 4, 17, '#d8dee2');
  ctx.restore();
  // gear train backing plate
  ctx.save();
  ctx.fillStyle = 'rgba(7,26,24,.66)'; rr(ctx, 238, 82, 484, 330, 26); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.34)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#c9a24e';
  for (const [bx, by] of [[258, 102], [702, 102], [258, 392], [702, 392]]) { circ(ctx, bx, by, 5); ctx.fill(); }
  ctx.restore();
  const speed = f.gearSolved ? 0.85 : (f.oiled ? 0.30 : 0.07);
  const creak = f.oiled || f.gearSolved ? 0 : Math.sin(t * 2.4) * 0.035;
  const prog = Array.isArray(st.gearProgress) ? st.gearProgress : [];
  const gearPos = [[330, 210, 66], [480, 165, 60], [630, 210, 66], [480, 330, 58]];
  // connecting belt hints
  ctx.save(); ctx.strokeStyle = 'rgba(40,26,10,.75)'; ctx.lineWidth = 9;
  line(ctx, 330, 150, 480, 108); line(ctx, 480, 108, 630, 150); line(ctx, 392, 262, 480, 330); line(ctx, 568, 262, 480, 330);
  ctx.restore();
  gearPos.forEach(([gx, gy, gr], i) => {
    const dir = i % 2 ? -1 : 1;
    gear(ctx, gx, gy, gr, dir * t * speed * (i === 1 ? 1.25 : 1) + i * 0.6 + creak,
      { teeth: 12, label: ROMAN[i], lit: prog.includes(i) || f.gearSolved });
  });
  // rusty central gear (the seized one) overlapping gear3 area centre
  gear(ctx, 480, 300, 40, (f.oiled ? t * speed * 1.6 : creak * 2.2),
    { teeth: 10, rust: !f.oiled, lit: !!f.oiled,
      body: f.oiled ? ['#f0cd78', '#c99a3e', '#7a5516'] : ['#a8763e', '#7a4a24', '#4a2c12'] });
  if (!f.oiled) {
    ctx.fillStyle = 'rgba(150,80,36,.85)';
    for (let i = 0; i < 6; i++) { const dy = (t * 9 + i * 13) % 30;
      ell(ctx, 452 + i * 11, 338 + dy, 2.4, 4); ctx.fill(); }
  }
  // backward pendulum clock + order clue
  pendulumClock(ctx, 168, 268, t, 11, !f.gearSolved);
  // clue lives on the wall clock itself: III – I – IV – II
  // reward niche: shard + key after solving (until taken)
  ctx.save();
  ctx.fillStyle = 'rgba(7,26,24,.72)'; rr(ctx, 706, 116, 108, 224, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.45)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#31594f'; ctx.fillRect(714, 228, 92, 9); ctx.fillRect(714, 318, 92, 9);
  ctx.restore();
  if (f.gearSolved && !has(st, 'shard1')) shard(ctx, 760, 180, t, '#8fe3ff', 0.95);
  else if (!f.gearSolved) { ctx.save(); ctx.globalAlpha = 0.35; shard(ctx, 760, 180, t, '#5a7a86', 0.8); ctx.restore();
    text(ctx, '?', 760, 180, 30, 'rgba(243,229,195,.8)'); }
  if (f.gearSolved && !has(st, 'key')) brassKey(ctx, 760, 270, t);
  else if (!f.gearSolved) text(ctx, '🔒', 760, 272, 26, CREAM);
  // floor props until picked up
  if (!has(st, 'wrench')) wrench(ctx, 150, 430, t);
  if (!has(st, 'oil')) oilCan(ctx, 250, 445, t);
  candle(ctx, 322, 452, t, 0.95, 1); candle(ctx, 648, 458, t, 0.8, 4);
  // scattered tools / blueprint
  ctx.save(); ctx.translate(586, 468); ctx.rotate(0.12);
  ctx.fillStyle = '#d9e4dd'; rr(ctx, -44, -16, 88, 34, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(49,81,126,.8)'; ctx.lineWidth = 1.5;
  circ(ctx, -18, 0, 11); ctx.stroke(); circ(ctx, 12, 0, 8); ctx.stroke();
  line(ctx, -7, 0, 4, 0); line(ctx, 24, -8, 38, -8); line(ctx, 24, 2, 38, 2);
  ctx.restore();
  door(ctx, 855, 300, t, { open: !!f.gearSolved, glow: !!f.gearSolved, label: 'Bell Chamber ↑' });
  dust(ctx, t); lightning(ctx, t); vignette(ctx);
}

// ---------- room 1 : bell layer ----------
function tuningFork(ctx, x, y, t, i, active, solved) {
  const c = FORKS[i].color;
  const vib = active ? Math.sin(t * 46 + i) * 2.6 : Math.sin(t * 2 + i) * 0.5;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ell(ctx, 0, 66, 42, 9); ctx.fill();
  if (active || solved) { ctx.fillStyle = rgrad(ctx, 0, -34, 84, [[0, 'rgba(255,220,150,.34)'], [1, 'rgba(255,220,150,0)']]);
    circ(ctx, 0, -34, 84); ctx.fill(); }
  // wooden stand
  ctx.fillStyle = vgrad(ctx, 18, 68, [[0, '#6e4722'], [1, '#2c1a08']]);
  poly(ctx, [[-30, 66], [-16, 22], [16, 22], [30, 66]]); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.5)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#452a11'; rr(ctx, -36, 60, 72, 11, 4); ctx.fill();
  // resonator box with coloured inlay
  ctx.fillStyle = vgrad(ctx, -6, 26, [[0, '#8a5f30'], [1, '#452a11']]);
  rr(ctx, -26, -4, 52, 30, 5); ctx.fill(); ctx.strokeStyle = 'rgba(20,10,2,.7)'; ctx.stroke();
  ctx.fillStyle = c; circ(ctx, 0, 11, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.6; ctx.stroke();
  // fork prongs
  ctx.save(); ctx.translate(vib, 0);
  const g = ctx.createLinearGradient(-16, -96, 16, 0);
  g.addColorStop(0, '#eef2f4'); g.addColorStop(0.5, '#9aa6ad'); g.addColorStop(1, '#59646b');
  ctx.fillStyle = g; ctx.strokeStyle = 'rgba(12,20,24,.75)'; ctx.lineWidth = 1.8;
  rr(ctx, -17, -98, 11, 76, 5); ctx.fill(); ctx.stroke();
  rr(ctx, 6, -98, 11, 76, 5); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -24, 17, 0, Math.PI); ctx.lineTo(6, -24); ctx.arc(0, -24, 6, Math.PI, 0, true);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  rr(ctx, -4.5, -24, 9, 24, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = c; circ(ctx, -11.5, -88, 4.6); ctx.fill(); circ(ctx, 11.5, -88, 4.6); ctx.fill();
  ctx.restore();
  if (active) {
    ctx.strokeStyle = `rgba(255,232,170,${0.55 + Math.sin(t * 9) * 0.3})`; ctx.lineWidth = 2.4;
    for (let k = 0; k < 3; k++) { ctx.beginPath();
      ctx.arc(0, -70, 30 + k * 15 + Math.sin(t * 7) * 3, -2.4, -0.75); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -70, 30 + k * 15 + Math.sin(t * 7) * 3, -0.4, 1.35); ctx.stroke(); }
    // floating note
    const ny = -118 - ((t * 26 + i * 17) % 44);
    ctx.fillStyle = `rgba(255,233,168,${1 - ((t * 26 + i * 17) % 44) / 52})`;
    ell(ctx, 18 + Math.sin(t * 3 + i) * 6, ny, 6, 4.6, -0.4); ctx.fill();
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2.4;
    line(ctx, 23 + Math.sin(t * 3 + i) * 6, ny, 23 + Math.sin(t * 3 + i) * 6, ny - 22);
  }
  // name plaque
  ctx.fillStyle = 'rgba(6,22,20,.88)'; rr(ctx, -27, 74, 54, 26, 13); ctx.fill();
  ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.stroke();
  shadowText(ctx, FORKS[i].name, 0, 88, 17, '#fff3d6');
  ctx.restore();
}
function greatBell(ctx, x, y, t, ringing) {
  const swing = Math.sin(t * (ringing ? 2.6 : 0.9)) * (ringing ? 0.13 : 0.035);
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = rgrad(ctx, 0, 30, 240, [[0, 'rgba(255,205,90,.24)'], [1, 'rgba(255,205,90,0)']]);
  circ(ctx, 0, 30, 240); ctx.fill();
  // support beam + iron straps
  ctx.fillStyle = vgrad(ctx, -118, -84, [[0, '#6e4722'], [1, '#2c1a08']]);
  rr(ctx, -196, -118, 392, 34, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.45)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#22282b';
  for (const sx of [-150, -52, 40, 138]) ctx.fillRect(sx, -118, 15, 34);
  ctx.save(); ctx.rotate(swing);
  ctx.fillStyle = '#39424a'; rr(ctx, -13, -92, 26, 40, 5); ctx.fill();
  const g = ctx.createLinearGradient(-118, -60, 118, 110);
  g.addColorStop(0, '#f0cd78'); g.addColorStop(0.34, '#c99a3e'); g.addColorStop(0.72, '#8a6428'); g.addColorStop(1, '#543c10');
  ctx.fillStyle = g; ctx.strokeStyle = 'rgba(40,26,6,.85)'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-34, -58); ctx.quadraticCurveTo(-52, -8, -72, 42);
  ctx.quadraticCurveTo(-104, 78, -122, 96); ctx.lineTo(122, 96);
  ctx.quadraticCurveTo(104, 78, 72, 42); ctx.quadraticCurveTo(52, -8, 34, -58);
  ctx.quadraticCurveTo(0, -74, -34, -58); ctx.closePath(); ctx.fill(); ctx.stroke();
  // decorative bands + inscription
  ctx.strokeStyle = 'rgba(70,46,10,.75)'; ctx.lineWidth = 3;
  for (const [by, bw] of [[-28, 47], [18, 63], [66, 94], [88, 116]]) {
    ctx.beginPath(); ctx.moveTo(-bw, by); ctx.quadraticCurveTo(0, by + 13, bw, by); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,238,190,.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-116, 92); ctx.quadraticCurveTo(0, 106, 116, 92); ctx.stroke();
  shadowText(ctx, '✦ BACKWARD CLOCKTOWER ✦', 0, 42, 17, 'rgba(70,46,10,.92)');
  ctx.fillStyle = 'rgba(255,248,220,.34)';
  poly(ctx, [[-58, -44], [-34, -52], [-52, 70], [-84, 84]]); ctx.fill();
  // clapper
  const cl = Math.sin(t * (ringing ? 2.6 : 0.9) + 0.7) * (ringing ? 26 : 7);
  ctx.strokeStyle = '#2c3438'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  line(ctx, 0, 84, cl, 122);
  ctx.fillStyle = rgrad(ctx, cl - 5, 118, 26, [[0, '#aeb8bc'], [1, '#39424a']]);
  circ(ctx, cl, 126, 17); ctx.fill(); ctx.strokeStyle = 'rgba(10,16,18,.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  if (ringing) {
    ctx.strokeStyle = `rgba(255,224,150,${0.4 + Math.sin(t * 6) * 0.18})`; ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(0, 30, 150 + k * 34 + Math.sin(t * 5) * 5, -2.7, -0.45); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 30, 150 + k * 34 + Math.sin(t * 5) * 5, 0.45, 2.7); ctx.stroke(); }
  }
  ctx.restore();
}
function drawRoom1(ctx, view, t) {
  const st = view.state || {}, f = flagsOf(st);
  brickWall(ctx, '#1a4038', '#0f2c28');
  // stained-glass window with coloured light pool
  ctx.save();
  const wx = 112, wy = 70, ww = 128, wh = 252;
  ctx.beginPath(); ctx.moveTo(wx, wy + wh); ctx.lineTo(wx, wy + ww / 2);
  ctx.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0); ctx.lineTo(wx + ww, wy + wh); ctx.closePath();
  ctx.fillStyle = '#16303f'; ctx.fill();
  ctx.save(); ctx.clip();
  const panes = ['#c94f4f', '#e8a13c', '#4e9a8a', '#4a6fb5', '#8a5fa8', '#d9c25a'];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) {
    ctx.fillStyle = panes[(r * 3 + c + ((r + c) % 2)) % panes.length];
    ctx.globalAlpha = 0.78 + Math.sin(t * 1.3 + r + c) * 0.1;
    ctx.fillRect(wx + c * ww / 3, wy + r * wh / 6, ww / 3, wh / 6);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,240,200,.9)'; circ(ctx, wx + ww / 2, wy + 74, 27); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,16,.9)'; ctx.lineWidth = 3; circ(ctx, wx + ww / 2, wy + 74, 27); ctx.stroke();
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2;
    line(ctx, wx + ww / 2 + Math.cos(a) * 30, wy + 74 + Math.sin(a) * 30,
         wx + ww / 2 + Math.cos(a) * 42, wy + 74 + Math.sin(a) * 42); }
  rain(ctx, t, wx, wy, wx + ww, wy + wh, 34, 0.3);
  ctx.restore();
  ctx.strokeStyle = '#0a1a18'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(wx, wy + wh); ctx.lineTo(wx, wy + ww / 2);
  ctx.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0); ctx.lineTo(wx + ww, wy + wh); ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = 'rgba(8,22,20,.9)'; ctx.lineWidth = 4;
  for (let c = 1; c < 3; c++) line(ctx, wx + c * ww / 3, wy + 8, wx + c * ww / 3, wy + wh);
  for (let r = 1; r < 6; r++) line(ctx, wx, wy + r * wh / 6, wx + ww, wy + r * wh / 6);
  // light pool on floor
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  panes.forEach((col, i) => { ctx.fillStyle = col + '2e';
    poly(ctx, [[wx + 14 + i * 18, wy + wh], [wx + 32 + i * 18, wy + wh], [330 + i * 34, 512], [268 + i * 34, 512]]); ctx.fill(); });
  ctx.restore(); ctx.restore();
  archedWindow(ctx, 700, 64, 86, 150, t + 4);
  beamsAndPillars(ctx);
  woodFloor(ctx);
  // ropes hanging beside the bell
  for (const [rx, phase] of [[268, 0], [692, 2]]) {
    ctx.save(); ctx.translate(rx, 58); ctx.rotate(Math.sin(t * 1.1 + phase) * 0.045);
    ctx.strokeStyle = '#a8845a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(7, 130, 0, 262); ctx.stroke();
    ctx.strokeStyle = 'rgba(70,48,20,.75)'; ctx.lineWidth = 2;
    for (let y = 12; y < 258; y += 17) line(ctx, -4, y, 5, y + 8);
    ctx.fillStyle = '#6e4722'; rr(ctx, -8, 256, 16, 30, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(217,164,65,.6)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
  }
  greatBell(ctx, 480, 190, t, !!f.bellSolved);
  // pigeons on the beam
  for (let i = 0; i < 4; i++) {
    const px = 322 + i * 104 + Math.sin(t * 0.8 + i * 2) * 3, py = 66 + (i % 2) * 4;
    const bob = Math.sin(t * 3.4 + i * 1.9) * 2.2, dir = i % 2 ? -1 : 1;
    ctx.save(); ctx.translate(px, py); ctx.scale(dir, 1);
    ctx.fillStyle = '#3c4a56'; ell(ctx, 0, 0, 17, 11, -0.25); ctx.fill();
    ctx.fillStyle = '#2c3842'; poly(ctx, [[-14, -2], [-30, 6], [-13, 8]]); ctx.fill();
    ctx.fillStyle = '#4e6a72'; ell(ctx, -2, -2, 11, 7, -0.4); ctx.fill();
    ctx.fillStyle = '#54626e'; circ(ctx, 14 + bob * 0.5, -9 + bob, 7.5); ctx.fill();
    ctx.fillStyle = '#7a4a8a'; ell(ctx, 10, -4, 6, 4.4, -0.6); ctx.fill();
    ctx.fillStyle = '#e8a13c'; poly(ctx, [[21, -10 + bob], [29, -7 + bob], [21, -5 + bob]]); ctx.fill();
    ctx.fillStyle = '#10161c'; circ(ctx, 16, -11 + bob, 1.9); ctx.fill();
    ctx.strokeStyle = '#c96a4a'; ctx.lineWidth = 2; line(ctx, -3, 10, -3, 16); line(ctx, 5, 10, 5, 16);
    ctx.restore();
  }
  // music stand + sheet
  ctx.save(); ctx.translate(170, 420);
  ctx.strokeStyle = '#2c3438'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  line(ctx, 0, 18, 0, 66); line(ctx, 0, 66, -26, 88); line(ctx, 0, 66, 26, 88); line(ctx, 0, 66, 0, 90);
  ctx.restore();
  if (!has(st, 'sheet')) paperSheet(ctx, 170, 420, t, { open: !!f.sheetOpen, title: '♪ Sheet' });
  else paperSheet(ctx, 170, 420, t, { open: !!f.sheetOpen, title: '♪ Kept' });
  const prog = Array.isArray(st.bellProgress) ? st.bellProgress : [];
  for (let i = 0; i < 5; i++)
    tuningFork(ctx, 300 + i * 95, 380, t, i, prog.includes(i), !!f.bellSolved);
  // clue lives on the sheet music itself: Mi – Do – La – Re – Mi
  // reward niche
  ctx.save();
  ctx.fillStyle = 'rgba(7,26,24,.72)'; rr(ctx, 706, 136, 108, 224, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.45)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#31594f'; ctx.fillRect(714, 248, 92, 9); ctx.fillRect(714, 338, 92, 9);
  ctx.restore();
  if (f.bellSolved && !has(st, 'shard2')) shard(ctx, 770, 200, t, '#c9a8ff', 0.95);
  else if (!f.bellSolved) { ctx.save(); ctx.globalAlpha = 0.35; shard(ctx, 770, 200, t, '#6a6a86', 0.8); ctx.restore();
    text(ctx, '?', 770, 200, 30, 'rgba(243,229,195,.8)'); }
  if (f.bellSolved && !has(st, 'chart')) paperSheet(ctx, 770, 290, t, { star: true, open: !!f.chartOpen, title: 'Star chart' });
  else if (!f.bellSolved) text(ctx, '🔒', 770, 292, 26, CREAM);
  else paperSheet(ctx, 770, 290, t, { star: true, open: !!f.chartOpen, title: 'Chart ✓' });
  candle(ctx, 236, 470, t, 0.9, 2); candle(ctx, 726, 466, t, 0.85, 6);
  crateBarrel(ctx, 108, 414, 0.8);
  door(ctx, 865, 300, t, { open: !!f.bellSolved, glow: !!f.bellSolved, label: 'Observatory ↑' });
  dust(ctx, t); lightning(ctx, t); vignette(ctx);
}

// ---------- room 2 : observatory ----------
function dialIcon(ctx, idx, x, y, r, color) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (idx === 0) { // Owl
    ell(ctx, 0, 3, r * 0.52, r * 0.66); ctx.stroke();
    poly(ctx, [[-r * 0.5, -r * 0.42], [-r * 0.2, -r * 0.78], [-r * 0.05, -r * 0.45]]); ctx.fill();
    poly(ctx, [[r * 0.5, -r * 0.42], [r * 0.2, -r * 0.78], [r * 0.05, -r * 0.45]]); ctx.fill();
    circ(ctx, -r * 0.24, -r * 0.14, r * 0.17); ctx.stroke();
    circ(ctx, r * 0.24, -r * 0.14, r * 0.17); ctx.stroke();
    circ(ctx, -r * 0.24, -r * 0.14, r * 0.06); ctx.fill();
    circ(ctx, r * 0.24, -r * 0.14, r * 0.06); ctx.fill();
    poly(ctx, [[-r * 0.1, r * 0.08], [r * 0.1, r * 0.08], [0, r * 0.24]]); ctx.fill();
    ctx.beginPath(); ctx.arc(0, r * 0.42, r * 0.3, 0.25, Math.PI - 0.25); ctx.stroke();
  } else if (idx === 1) { // Key
    ctx.save(); ctx.rotate(-0.6);
    circ(ctx, -r * 0.42, 0, r * 0.34); ctx.stroke();
    line(ctx, -r * 0.1, 0, r * 0.72, 0);
    line(ctx, r * 0.45, 0, r * 0.45, r * 0.36); line(ctx, r * 0.72, 0, r * 0.72, r * 0.46);
    ctx.restore();
  } else if (idx === 2) { // Comet
    circ(ctx, r * 0.34, -r * 0.34, r * 0.3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; circ(ctx, r * 0.26, -r * 0.42, r * 0.1); ctx.fill();
    ctx.strokeStyle = color;
    for (let i = 0; i < 3; i++) { ctx.beginPath();
      ctx.moveTo(r * 0.12 - i * r * 0.1, -r * 0.2 + i * r * 0.16);
      ctx.quadraticCurveTo(-r * 0.4, r * 0.05 + i * r * 0.2, -r * 0.78, r * 0.42 + i * r * 0.2); ctx.stroke(); }
  } else { // Wolf
    poly(ctx, [[-r * 0.55, -r * 0.62], [-r * 0.28, -r * 0.3], [r * 0.05, -r * 0.44],
               [r * 0.34, -r * 0.72], [r * 0.42, -r * 0.28], [r * 0.78, r * 0.06],
               [r * 0.44, r * 0.2], [r * 0.5, r * 0.52], [r * 0.08, r * 0.34],
               [-r * 0.2, r * 0.66], [-r * 0.42, r * 0.2], [-r * 0.68, r * 0.3]]);
    ctx.stroke();
    circ(ctx, r * 0.14, -r * 0.14, r * 0.07); ctx.fill();
    poly(ctx, [[r * 0.66, r * 0.0], [r * 0.82, r * 0.08], [r * 0.64, r * 0.16]]); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r * 0.3, r * 0.3); ctx.lineTo(r * 0.42, r * 0.48); ctx.lineTo(r * 0.52, r * 0.3); ctx.stroke();
  }
  ctx.restore();
}
function constellation(ctx, pts, x, y, s, t, color = 'rgba(190,225,255,.85)') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = 'rgba(150,200,240,.5)'; ctx.lineWidth = 1.6 / s;
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
  pts.forEach((p, i) => {
    const tw = 0.7 + Math.sin(t * 3 + i * 1.7) * 0.3;
    ctx.fillStyle = rgrad(ctx, p[0], p[1], 13, [[0, 'rgba(255,250,220,.9)'], [1, 'rgba(255,250,220,0)']]);
    circ(ctx, p[0], p[1], 13 * tw); ctx.fill();
    ctx.fillStyle = color; circ(ctx, p[0], p[1], 3.2); ctx.fill();
    ctx.fillStyle = '#fff'; circ(ctx, p[0], p[1], 1.5); ctx.fill();
  });
  ctx.restore();
}
function drawRoom2(ctx, view, t) {
  const st = view.state || {}, f = flagsOf(st);
  const dials = Array.isArray(st.dials) ? st.dials : [0, 0, 0];
  const hour = typeof st.clockHour === 'number' ? st.clockHour : 11;
  // dome sky
  ctx.fillStyle = vgrad(ctx, 0, H, [[0, '#081426'], [0.5, '#10293d'], [0.8, '#143a3a'], [1, '#0a2422']]);
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath(); ctx.arc(480, 470, 470, Math.PI, 0); ctx.closePath(); ctx.clip();
  ctx.fillStyle = vgrad(ctx, 0, 470, [[0, '#0a1c38'], [0.6, '#123048'], [1, '#17403e']]);
  ctx.fillRect(0, 0, W, 470);
  for (let i = 0; i < 190; i++) {
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.6 + i * 1.3));
    ctx.fillStyle = `rgba(255,250,228,${0.2 + rnd(i) * 0.75 * tw})`;
    circ(ctx, rnd(i * 13) * W, rnd(i * 17) * 430, rnd(i * 3) * 1.8 + 0.5); ctx.fill();
  }
  // milky way band
  ctx.save(); ctx.translate(480, 210); ctx.rotate(-0.42);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(210,228,255,${0.05 + rnd(i) * 0.13})`;
    ell(ctx, -460 + rnd(i * 7) * 920, (rnd(i * 11) - 0.5) * 96, 26 + rnd(i) * 46, 9 + rnd(i * 2) * 15); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#eef3e4'; circ(ctx, 150, 104, 30); ctx.fill();
  ctx.fillStyle = 'rgba(160,180,190,.5)'; circ(ctx, 140, 96, 7); ctx.fill(); circ(ctx, 162, 114, 5); ctx.fill();
  ctx.fillStyle = rgrad(ctx, 150, 104, 86, [[0, 'rgba(240,246,255,.4)'], [1, 'rgba(240,246,255,0)']]);
  circ(ctx, 150, 104, 86); ctx.fill();
  constellation(ctx, [[0, 0], [34, -26], [66, -8], [92, -40], [126, -22]], 300, 128, 1, t);
  constellation(ctx, [[0, 26], [30, 0], [58, 18], [86, -14]], 586, 96, 0.92, t + 1, 'rgba(255,226,170,.9)');
  constellation(ctx, [[0, 0], [26, 30], [58, 22], [80, 52]], 120, 238, 0.85, t + 2);
  // shooting star
  const sp = (t % 6.5) / 6.5;
  if (sp < 0.16) {
    const sx = 640 - sp * 1900, sy = 60 + sp * 980;
    const g = ctx.createLinearGradient(sx, sy, sx + 92, sy - 48);
    g.addColorStop(0, 'rgba(255,255,240,.95)'); g.addColorStop(1, 'rgba(255,255,240,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; line(ctx, sx, sy, sx + 92, sy - 48);
  }
  ctx.restore();
  // dome ribs + rim
  ctx.save();
  ctx.strokeStyle = 'rgba(30,70,66,.95)'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.arc(480, 470, 466, Math.PI, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(217,164,65,.5)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(480, 470, 456, Math.PI, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(18,48,45,.85)'; ctx.lineWidth = 9;
  for (let i = 1; i < 8; i++) {
    const a = Math.PI + i / 8 * Math.PI;
    ctx.beginPath(); ctx.moveTo(480 + Math.cos(a) * 120, 470 + Math.sin(a) * 120);
    ctx.lineTo(480 + Math.cos(a) * 462, 470 + Math.sin(a) * 462); ctx.stroke();
  }
  ctx.fillStyle = '#123a36'; ctx.fillRect(0, 330, 66, 140); ctx.fillRect(894, 330, 66, 140);
  ctx.restore();
  rain(ctx, t, 60, 30, 900, 300, 36, 0.16);
  woodFloor(ctx, 452, '#3d2a16');
  // rug with zodiac ring
  ctx.save(); ctx.translate(520, 492);
  ctx.fillStyle = 'rgba(70,32,52,.88)'; ell(ctx, 0, 0, 300, 40); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.75)'; ctx.lineWidth = 2.4; ell(ctx, 0, 0, 288, 36); ctx.stroke();
  ctx.strokeStyle = 'rgba(217,164,65,.4)'; ell(ctx, 0, 0, 216, 26); ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2;
    ctx.fillStyle = GOLD_L; circ(ctx, Math.cos(a) * 252, Math.sin(a) * 31, 3); ctx.fill(); }
  ctx.restore();
  // telescope
  ctx.save(); ctx.translate(250, 330);
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ell(ctx, 6, 128, 96, 13); ctx.fill();
  ctx.strokeStyle = '#4a3018'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  line(ctx, 0, 34, -58, 126); line(ctx, 0, 34, 62, 126); line(ctx, 0, 34, 2, 128);
  ctx.strokeStyle = 'rgba(217,164,65,.55)'; ctx.lineWidth = 2.4;
  line(ctx, -34, 88, 38, 88);
  ctx.fillStyle = '#39424a'; circ(ctx, 0, 30, 15); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.save(); ctx.rotate(-0.62 + Math.sin(t * 0.5) * 0.012);
  const tg = ctx.createLinearGradient(0, -26, 0, 26);
  tg.addColorStop(0, '#f0cd78'); tg.addColorStop(0.45, '#b9822e'); tg.addColorStop(1, '#5d3f10');
  ctx.fillStyle = tg; ctx.strokeStyle = 'rgba(40,26,6,.85)'; ctx.lineWidth = 2.2;
  poly(ctx, [[-96, -15], [104, -27], [104, 27], [-96, 15]]); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a6428';
  for (const bx of [-58, -6, 52]) ctx.fillRect(bx, -22 + Math.abs(bx) * 0.05, 11, 44 - Math.abs(bx) * 0.1);
  ctx.fillStyle = '#2b4a66'; ell(ctx, 104, 0, 8, 27); ctx.fill();
  ctx.fillStyle = 'rgba(190,230,255,.85)'; ell(ctx, 102, -8, 3.4, 11); ctx.fill();
  ctx.fillStyle = '#39424a'; rr(ctx, -118, -8, 24, 16, 4); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  // finder scope
  ctx.fillStyle = '#7a5516'; rr(ctx, 6, -40, 66, 11, 5); ctx.fill();
  ctx.restore();
  ctx.restore();
  // star-chart table + books + globe
  ctx.save(); ctx.translate(360, 452);
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ell(ctx, 0, 52, 104, 11); ctx.fill();
  ctx.fillStyle = vgrad(ctx, -8, 54, [[0, '#6e4722'], [1, '#2c1a08']]);
  rr(ctx, -96, -10, 192, 16, 5); ctx.fill();
  ctx.fillRect(-84, 6, 13, 46); ctx.fillRect(71, 6, 13, 46);
  ctx.strokeStyle = 'rgba(217,164,65,.4)'; ctx.lineWidth = 1.8; rr(ctx, -96, -10, 192, 16, 5); ctx.stroke();
  ctx.restore();
  paperSheet(ctx, 332, 424, t, { star: true, open: !!f.chartOpen, title: 'Star chart' });
  ctx.save(); ctx.translate(428, 436);
  const bookCols = ['#7a3b3b', '#31517e', '#3f6b4f', '#6b4a7a'];
  bookCols.forEach((col, i) => {
    ctx.fillStyle = col; rr(ctx, -30 + i * 3, -12 - i * 13, 58 - i * 5, 12, 2.5); ctx.fill();
    ctx.strokeStyle = 'rgba(244,207,122,.65)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,200,.85)'; ctx.fillRect(20 - i * 5, -9 - i * 13, 6, 6);
  });
  ctx.restore();
  ctx.save(); ctx.translate(128, 420);
  ctx.fillStyle = rgrad(ctx, -12, -14, 52, [[0, '#7fb8d9'], [0.6, '#31517e'], [1, '#16283e']]);
  circ(ctx, 0, 0, 36); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,.55)'; ctx.lineWidth = 1.5;
  ell(ctx, 0, 0, 36, 13); ctx.stroke(); ell(ctx, 0, 0, 15, 36); ctx.stroke();
  ctx.fillStyle = '#7fb069';
  ell(ctx, -14, -10, 13, 8, -0.5); ctx.fill(); ell(ctx, 13, 12, 11, 7, 0.4); ctx.fill(); ell(ctx, 16, -16, 8, 5, 0.2); ctx.fill();
  ctx.strokeStyle = '#8a6428'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 43, 0.35, Math.PI - 0.35); ctx.stroke();
  line(ctx, 0, 43, 0, 58); ctx.fillStyle = '#452a11'; rr(ctx, -24, 56, 48, 9, 4); ctx.fill();
  ctx.restore();
  // three constellation dials on a brass console
  ctx.save();
  ctx.fillStyle = vgrad(ctx, 336, 486, [[0, '#2c4f4a'], [0.5, '#173a36'], [1, '#0b2422']]);
  rr(ctx, 356, 336, 368, 150, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.65)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = GOLD;
  for (const [bx, by] of [[376, 356], [704, 356], [376, 466], [704, 466]]) { circ(ctx, bx, by, 4.6); ctx.fill(); }
  shadowText(ctx, '✦ CONSTELLATION DIALS ✦', 540, 360, 16, GOLD_L);
  ctx.restore();
  const dialCols = ['#ffd97a', '#8fe3ff', '#ffb3c9'];
  for (let i = 0; i < 3; i++) {
    const dx = 430 + i * 110, dy = 400, idx = ((dials[i] % 4) + 4) % 4;
    ctx.save(); ctx.translate(dx, dy);
    ctx.fillStyle = rgrad(ctx, 0, 0, 66, [[0, 'rgba(150,210,255,.20)'], [1, 'rgba(150,210,255,0)']]);
    circ(ctx, 0, 0, 66); ctx.fill();
    ctx.fillStyle = rgrad(ctx, -14, -16, 62, [[0, '#2e5a66'], [0.62, '#173a44'], [1, '#0a2028']]);
    circ(ctx, 0, 0, 50); ctx.fill();
    ctx.strokeStyle = dialCols[i]; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(244,207,122,.45)'; ctx.lineWidth = 1.6; circ(ctx, 0, 0, 42); ctx.stroke();
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = k === idx ? dialCols[i] : 'rgba(220,235,240,.4)';
      circ(ctx, Math.cos(a) * 42, Math.sin(a) * 42, k === idx ? 4.6 : 3); ctx.fill(); }
    // pointer at top
    ctx.fillStyle = GOLD_L; poly(ctx, [[-7, -58], [7, -58], [0, -46]]); ctx.fill();
    dialIcon(ctx, idx, 0, -4, 34, dialCols[i]);
    ctx.fillStyle = 'rgba(6,22,20,.9)'; rr(ctx, -36, 54, 72, 25, 12); ctx.fill();
    ctx.strokeStyle = dialCols[i]; ctx.lineWidth = 1.8; ctx.stroke();
    shadowText(ctx, DIAL_NAMES[idx], 0, 67, 16, '#fff3d6');
    ctx.restore();
  }
  // star gate with clock face + three shard slots
  ctx.save(); ctx.translate(760, 250);
  const openAmt = f.starSolved || f.escaped ? 1 : 0;
  ctx.fillStyle = rgrad(ctx, 0, 0, 196, [[0, openAmt ? 'rgba(255,236,180,.62)' : 'rgba(140,200,255,.26)'], [1, 'rgba(140,200,255,0)']]);
  circ(ctx, 0, 0, 196); ctx.fill();
  // stone pillars flanking the gate
  for (const px of [-118, 92]) {
    ctx.fillStyle = vgrad(ctx, -150, 196, [[0, '#2c4f4a'], [1, '#0d2421']]);
    ctx.fillRect(px, -148, 26, 344);
    ctx.fillStyle = 'rgba(190,225,205,.13)'; ctx.fillRect(px + 3, -148, 5, 344);
    ctx.fillStyle = '#31594f'; rr(ctx, px - 4, -158, 34, 18, 4); ctx.fill(); rr(ctx, px - 4, 178, 34, 18, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(217,164,65,.45)'; ctx.lineWidth = 1.6;
    rr(ctx, px - 4, -158, 34, 18, 4); ctx.stroke(); rr(ctx, px - 4, 178, 34, 18, 4); ctx.stroke();
  }
  // rotating outer ring with zodiac ticks
  ctx.save(); ctx.rotate(t * (openAmt ? 0.22 : 0.045));
  ctx.strokeStyle = openAmt ? GOLD_L : '#7fa8b8'; ctx.lineWidth = 10;
  ctx.shadowColor = openAmt ? 'rgba(255,210,110,.9)' : 'rgba(140,200,255,.55)'; ctx.shadowBlur = 18;
  circ(ctx, 0, 0, 112); ctx.stroke(); ctx.shadowBlur = 0;
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2;
    ctx.fillStyle = i % 2 ? GOLD : '#cfe8f2';
    circ(ctx, Math.cos(a) * 112, Math.sin(a) * 112, i % 6 === 0 ? 6 : 3.4); ctx.fill(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(244,207,122,.55)'; ctx.lineWidth = 2.2; circ(ctx, 0, 0, 98); ctx.stroke();
  // inner portal / clock dial
  if (openAmt) {
    ctx.fillStyle = rgrad(ctx, 0, 0, 98, [[0, '#fffbe9'], [0.55, '#ffe2a0'], [1, '#e8935a']]);
    circ(ctx, 0, 0, 98); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ell(ctx, 0, 18, 44, 68); ctx.fill();
  } else {
    ctx.fillStyle = rgrad(ctx, -24, -30, 120, [[0, '#1d4258'], [0.65, '#10293d'], [1, '#081826']]);
    circ(ctx, 0, 0, 98); ctx.fill();
    for (let i = 0; i < 46; i++) { ctx.fillStyle = `rgba(255,250,228,${0.3 + rnd(i) * 0.65})`;
      const a = rnd(i * 13) * Math.PI * 2, d = Math.sqrt(rnd(i * 17)) * 88;
      circ(ctx, Math.cos(a) * d, Math.sin(a) * d, 1.5); ctx.fill(); }
    constellation(ctx, [[-52, 30], [-24, -6], [8, 16], [34, -26], [58, 2]], 0, 0, 1, t, 'rgba(255,233,168,.95)');
  }
  // clock hands showing clockHour (runs backward until solved)
  const ha = ((hour % 12) / 12) * Math.PI * 2 - Math.PI / 2;
  const ma = (openAmt ? t * 0.5 : -t * 0.5) - Math.PI / 2;
  ctx.strokeStyle = openAmt ? '#7a4a12' : '#ffe9a8'; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(255,210,110,.8)'; ctx.shadowBlur = 8;
  ctx.lineWidth = 7; line(ctx, 0, 0, Math.cos(ha) * 52, Math.sin(ha) * 52);
  ctx.lineWidth = 4.6; line(ctx, 0, 0, Math.cos(ma) * 76, Math.sin(ma) * 76);
  ctx.shadowBlur = 0;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2;
    ctx.strokeStyle = openAmt ? 'rgba(122,74,18,.85)' : 'rgba(255,233,168,.85)';
    ctx.lineWidth = i % 3 === 0 ? 4.4 : 2.2;
    line(ctx, Math.cos(a) * 84, Math.sin(a) * 84, Math.cos(a) * 94, Math.sin(a) * 94); }
  text(ctx, 'XII', 0, -70, 16, openAmt ? '#7a4a12' : '#ffe9a8');
  ctx.fillStyle = GOLD; circ(ctx, 0, 0, 9); ctx.fill();
  ctx.strokeStyle = '#7a5516'; ctx.lineWidth = 2; ctx.stroke();
  // three shard slots under the gate
  const shardCols = ['#8fe3ff', '#c9a8ff', '#ffd97a'];
  for (let i = 0; i < 3; i++) {
    const sx = -56 + i * 56, sy = 142;
    const got = has(st, 'shard' + (i + 1)) || openAmt;
    ctx.fillStyle = 'rgba(6,22,20,.9)'; circ(ctx, sx, sy, 25); ctx.fill();
    ctx.strokeStyle = got ? shardCols[i] : 'rgba(180,205,210,.4)'; ctx.lineWidth = 2.6; ctx.stroke();
    if (got) shard(ctx, sx, sy, t + i, shardCols[i], 0.52);
    else text(ctx, String(i + 1), sx, sy, 17, 'rgba(220,235,240,.55)');
  }
  shadowText(ctx, openAmt ? 'STAR GATE OPEN' : `Star gate clock · ${hour}:00`, 0, -140, 19, openAmt ? '#ffe9a8' : CREAM);
  ctx.restore();
  if (f.starSolved && !has(st, 'shard3')) shard(ctx, 640, 196, t, '#ffd97a', 0.9);
  candle(ctx, 196, 478, t, 0.9, 3); candle(ctx, 742, 478, t, 0.85, 8);
  // clue lives on the star chart itself: Comet – Owl – Key, then dial 12
  dust(ctx, t); lightning(ctx, t); vignette(ctx, 0.44);
}

// ---------- entry ----------
export function drawScene(ctx, view, t) {
  const v = view || {};
  const time = typeof t === 'number' && isFinite(t) ? t : 0;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (v.screen === 'title') drawTitle(ctx, v, time);
  else if (v.screen === 'end') drawEnd(ctx, v, time);
  else if (v.room === 1) drawRoom1(ctx, v, time);
  else if (v.room === 2) drawRoom2(ctx, v, time);
  else drawRoom0(ctx, v, time);
  hoverGlow(ctx, v, time);
  ctx.restore();
}
export default drawScene;
