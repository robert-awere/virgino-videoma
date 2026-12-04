// Painted background plates, generated once at load: each is a colour canvas + matching emissive canvas.
import { mulberry } from '/core/lib.js';
import { C, rgba, mix } from './pal.js';

export const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const g2 = c => c.getContext('2d');
function vgrad(ctx, x, y, w, h, stops) { const g = ctx.createLinearGradient(0, y, 0, y + h); stops.forEach(([o, c]) => g.addColorStop(o, c)); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
export function glow(ctx, x, y, r, col, a = 1) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function blurred(src, px) { const c = mk(src.width, src.height), x = g2(c); x.filter = `blur(${px}px)`; x.drawImage(src, 0, 0); return c; }

// soft clouds lit from below by the city
function clouds(ctx, W, y0, y1, R, n, lit) {
  for (let i = 0; i < n; i++) {
    const x = R() * W, y = y0 + R() * (y1 - y0), r = 80 + R() * 220;
    glow(ctx, x, y, r, C.ink3, .35); glow(ctx, x, y + r * .25, r * .7, lit, .08);
  }
}
// a building with a grid of windows (cool), some lit. ctx colour, e emissive
function building(ctx, e, x, y, w, h, R, o = {}) {
  const base = o.col || C.ink2;
  vgrad(ctx, x, y, w, h, [[0, mix(base, C.ink3, .4)], [1, base]]);
  ctx.fillStyle = rgba(C.teal, .06); ctx.fillRect(x, y, 3, h);       // edge catch-light
  const cw = o.cw || 22, ch = o.ch || 30, gx = o.gx || 14, gy = o.gy || 18;
  for (let yy = y + 24; yy < y + h - 40; yy += ch + gy) for (let xx = x + 14; xx < x + w - cw - 8; xx += cw + gx) {
    const r = R(); if (r < (o.lit ?? .28)) {
      const c = R() < .7 ? '#bfe3dc' : R() < .6 ? '#8fb7d6' : '#e7efe9', a = .5 + R() * .5;
      ctx.fillStyle = rgba(c, a * .9); ctx.fillRect(xx, yy, cw, ch);
      e.fillStyle = rgba(c, a * .55); e.fillRect(xx, yy, cw, ch);
    } else { ctx.fillStyle = rgba(C.ink, .55); ctx.fillRect(xx, yy, cw, ch); }
  }
}
export function sign(ctx, e, text, x, y, size, col, o = {}) {
  ctx.save(); e.save();
  ctx.font = e.font = `${o.w || 600} ${size}px "Barlow SC"`; ctx.textAlign = e.textAlign = o.align || 'left'; ctx.textBaseline = e.textBaseline = 'middle';
  if (o.box) { const tw = ctx.measureText(text).width, bx = o.align === 'center' ? x - tw / 2 - size * .4 : x - size * .4;
    ctx.fillStyle = o.box; ctx.fillRect(bx, y - size * .75, tw + size * .8, size * 1.5); ctx.strokeStyle = rgba(col, .8); ctx.lineWidth = 3; ctx.strokeRect(bx, y - size * .75, tw + size * .8, size * 1.5);
    e.strokeStyle = rgba(col, .6); e.lineWidth = 6; e.strokeRect(bx, y - size * .75, tw + size * .8, size * 1.5); }
  ctx.fillStyle = mix(col, '#ffffff', .45); ctx.fillText(text, x, y);
  e.fillStyle = col; e.globalAlpha = o.ea ?? 1; e.fillText(text, x, y);
  ctx.restore(); e.restore();
}
// wet ground: flipped, blurred, streaked copy of everything above horizon, darkened, with ripple bands
function wet(ctx, e, src, srcE, W, hy, H, o = {}) {
  const k = o.k ?? .5;
  for (const [dst, s, a] of [[ctx, src, k], [e, srcE, k * .8]]) {
    const st = mk(W, hy), sx = g2(st); sx.filter = 'blur(6px)'; sx.drawImage(s, 0, 0, W, hy, 0, 0, W, hy);
    // vertical streak: stretch downward
    const st2 = mk(W, H - hy), s2 = g2(st2); s2.save(); s2.translate(0, 0); s2.scale(1, -(H - hy) / (hy * .9)); s2.drawImage(st, 0, -hy); s2.restore();
    const st3 = mk(W, H - hy), s3 = g2(st3); s3.filter = 'blur(2px)';
    for (let i = 0; i < 6; i++) s3.drawImage(st2, 0, i * 6);
    dst.save(); dst.globalAlpha = a; dst.globalCompositeOperation = dst === e ? 'lighter' : 'screen'; dst.drawImage(st3, 0, hy); dst.restore();
  }
  // ripple bands
  const R = mulberry(77);
  for (let i = 0; i < 60; i++) { const y = hy + Math.pow(R(), 1.6) * (H - hy); ctx.fillStyle = rgba(C.ink, .18 + R() * .2); ctx.fillRect(0, y, W, 1 + R() * 3); }
}

// ================= SHELTER WIDE — the opening composition =================
export function plateShelterWide() {
  const W = 2112, H = 1188, c = mk(W, H), e = mk(W, H), x = g2(c), ex = g2(e), R = mulberry(11);
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
  const HZ = 760; // street line
  vgrad(x, 0, 0, W, HZ, [[0, '#070c1b'], [.55, '#121b36'], [.86, '#22355a'], [1, '#2b4d63']]);
  glow(x, 1500, 640, 700, '#3c7a80', .25); glow(ex, 1500, 640, 600, '#2c5a60', .25);
  clouds(x, W, 60, 420, R, 26, C.teal);
  // far harbour cranes (right)
  x.strokeStyle = '#0b1226'; x.fillStyle = '#0b1226';
  for (const [cx, hh] of [[1640, 380], [1880, 420], [2040, 330]]) {
    x.lineWidth = 10; x.beginPath(); x.moveTo(cx, HZ - 60); x.lineTo(cx, HZ - hh); x.lineTo(cx + 60, HZ - hh); x.lineTo(cx + 60, HZ - 60); x.stroke();
    x.lineWidth = 6; x.beginPath(); x.moveTo(cx - 140, HZ - hh + 20); x.lineTo(cx + 260, HZ - hh + 20); x.stroke();
    for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(cx + k * 8, HZ - 60 - k * (hh - 60) / 8); x.lineTo(cx + 60 - k * 8, HZ - 60 - (k + 1) * (hh - 60) / 8); x.lineWidth = 2; x.stroke(); }
    ex.fillStyle = rgba('#d9fff4', .9); ex.fillRect(cx + 255, HZ - hh + 14, 6, 6); x.fillStyle = '#d9fff4'; x.fillRect(cx + 255, HZ - hh + 14, 6, 6); x.fillStyle = '#0b1226';
  }
  // far buildings band
  for (let i = 0; i < 18; i++) { const bw = 90 + R() * 160, bh = 120 + R() * 260, bx = i * 120 - 40 + R() * 30; if (bx > 1450) continue; building(x, ex, bx, HZ - 40 - bh, bw, bh + 40, R, { col: '#111a33', lit: .18, cw: 10, ch: 14, gx: 8, gy: 10 }); }
  // near buildings across the street (behind shelter)
  const near = [[-20, 300, 380], [340, 250, 300], [560, 420, 330], [960, 300, 260], [1240, 260, 360]];
  for (const [bx, bw, bh] of near) building(x, ex, bx, HZ - bh, bw, bh, R, { col: '#0f1730', lit: .3 });
  // street-level shopfronts, closed, with generic signs
  vgrad(x, 0, HZ - 70, 1500, 70, [[0, '#18233f'], [1, '#101830']]);
  sign(x, ex, 'NOODLE', 120, HZ - 110, 34, '#7fe0d0', { box: '#0c1428' });
  sign(x, ex, 'LAUNDRY 24', 1010, HZ - 120, 30, '#a8d8ff', { box: '#0c1428', ea: .8 });
  sign(x, ex, 'HOTEL', 1300, HZ - 300, 40, '#7fe0d0', { ea: .7 });
  // street
  vgrad(x, 0, HZ, W, H - HZ, [[0, '#1a2744'], [1, '#0b1122']]);
  wet(x, ex, c, e, W, HZ, H, { k: .55 });
  // tram rails
  x.strokeStyle = rgba('#9fd1c6', .35); x.lineWidth = 3;
  for (const yy of [905, 930, 1010, 1045]) { x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy - 8); x.stroke(); }
  // lamp post (right)
  x.fillStyle = '#0a0f1f'; x.fillRect(1560, 300, 14, HZ + 10 - 300); x.fillRect(1560, 300, 110, 10);
  ex.fillStyle = '#e8fff8'; ex.fillRect(1640, 308, 40, 8); x.fillStyle = '#e8fff8'; x.fillRect(1640, 308, 40, 8);
  glow(x, 1660, 330, 260, '#9fd1c6', .18); glow(ex, 1660, 320, 180, '#bfeee2', .35);
  x.save(); x.globalAlpha = .12; x.fillStyle = '#9fd1c6'; x.beginPath(); x.moveTo(1640, 316); x.lineTo(1680, 316); x.lineTo(1780, HZ + 60); x.lineTo(1540, HZ + 60); x.fill(); x.restore();
  // the shelter
  shelterBox(x, ex, 520, 440, 680, HZ + 40);
  // board post (right of shelter)
  x.fillStyle = '#0a0f1f'; x.fillRect(1268, 470, 10, HZ + 40 - 470);
  x.fillStyle = '#060a14'; x.fillRect(1206, 440, 136, 70); x.strokeStyle = '#2a3a58'; x.lineWidth = 3; x.strokeRect(1206, 440, 136, 70);
  // curb, foreground
  vgrad(x, 0, HZ + 40, W, 14, [[0, '#2c3d5e'], [1, '#141d36']]);
  return { c, e, W, H, board: [1274, 475, 136, 70] };
}
function shelterBox(x, e, X, Y, Wd, G) {
  // roof
  x.fillStyle = '#0c1226'; x.fillRect(X - 30, Y - 26, Wd + 60, 30); x.fillStyle = '#1c2846'; x.fillRect(X - 30, Y + 2, Wd + 60, 8);
  // light under roof
  x.fillStyle = '#dffcf4'; x.fillRect(X + 40, Y + 12, Wd - 80, 7); e.fillStyle = '#d6fff3'; e.fillRect(X + 40, Y + 10, Wd - 80, 11);
  // light pool inside
  x.save(); const g = x.createLinearGradient(0, Y, 0, G); g.addColorStop(0, rgba('#9fd1c6', .5)); g.addColorStop(1, rgba('#5fa39c', .16)); x.fillStyle = g; x.fillRect(X, Y + 10, Wd, G - Y - 10); x.restore();
  glow(e, X + Wd / 2, Y + 60, Wd * .55, '#5fa39c', .25);
  // back glass panels with reflections
  for (let i = 0; i < 4; i++) { const px = X + i * Wd / 4; x.strokeStyle = '#0c1428'; x.lineWidth = 8; x.strokeRect(px, Y + 10, Wd / 4, G - Y - 10);
    x.fillStyle = rgba('#bfeee2', .05); x.beginPath(); x.moveTo(px + 20, Y + 20); x.lineTo(px + 60, Y + 20); x.lineTo(px + 20, Y + 160); x.fill(); }
  // ad panel (generic, unlit poster at the right end)
  x.fillStyle = '#20314f'; x.fillRect(X + Wd - 150, Y + 60, 120, 200); x.fillStyle = rgba('#9fd1c6', .25); x.fillRect(X + Wd - 140, Y + 70, 100, 180);
  e.fillStyle = rgba('#5fa39c', .25); e.fillRect(X + Wd - 140, Y + 70, 100, 180);
  // bench
  x.fillStyle = '#0d1428'; x.fillRect(X + 90, G - 130, Wd - 300, 14); x.fillRect(X + 110, G - 116, 10, 76); x.fillRect(X + Wd - 240, G - 116, 10, 76);
  x.fillStyle = rgba('#bfeee2', .3); x.fillRect(X + 90, G - 132, Wd - 300, 3);
  // ground under shelter (lit pavement)
  x.fillStyle = rgba('#5fa39c', .18); x.fillRect(X - 30, G - 40, Wd + 60, 40);
}

// ================= SHOP INTERIOR (wide) =================
export function plateShop(lightsOn = true) {
  const W = 2208, H = 1242, c = mk(W, H), e = mk(W, H), x = g2(c), ex = g2(e), R = mulberry(21);
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
  const VX = 1180, VY = 560, dim = lightsOn ? 1 : .32;
  // back wall + ceiling + floor in perspective
  vgrad(x, 0, 0, W, VY - 260, [[0, '#1a2136'], [1, '#2a3550']]);
  x.fillStyle = lightsOn ? '#46506a' : '#1a2034'; x.fillRect(VX - 380, VY - 260, 760, 430);   // back wall
  // ceiling planes
  x.fillStyle = lightsOn ? '#2c3650' : '#10162a'; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(VX + 380, VY - 260); x.lineTo(VX - 380, VY - 260); x.fill();
  // floor
  const fg = x.createLinearGradient(0, VY + 170, 0, H); fg.addColorStop(0, lightsOn ? '#55637c' : '#1b2338'); fg.addColorStop(1, lightsOn ? '#2c364e' : '#0d1222');
  x.fillStyle = fg; x.beginPath(); x.moveTo(VX - 380, VY + 170); x.lineTo(VX + 380, VY + 170); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  // floor tiles
  x.strokeStyle = rgba('#0d1426', .35); x.lineWidth = 2;
  for (let i = -12; i <= 12; i++) { x.beginPath(); x.moveTo(VX + i * 63, VY + 170); x.lineTo(VX + i * 260, H); x.stroke(); }
  for (let k = 0; k < 9; k++) { const t = Math.pow(k / 9, 1.8), y = VY + 170 + t * (H - VY - 170); x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  // window at back with rain + street
  const wx = VX - 300, wy = VY - 200, ww = 600, wh = 300;
  vgrad(x, wx, wy, ww, wh, [[0, '#0b1226'], [1, '#18294a']]);
  for (let i = 0; i < 6; i++) { const bx = wx + i * 100 + R() * 30; x.fillStyle = '#0d1630'; x.fillRect(bx, wy + 70 + R() * 60, 90, wh); }
  sign(x, ex, 'OPEN 24H', wx + 420, wy + 150, 26, '#7fe0d0', { ea: .7 });
  glow(x, wx + 120, wy + 230, 120, '#5fa39c', .3);
  x.strokeStyle = '#0d1426'; x.lineWidth = 10; x.strokeRect(wx, wy, ww, wh); x.fillRect(wx + ww / 2 - 4, wy, 8, wh);
  // fridges on right wall (perspective strip), always lit
  const fr = (i) => { const t0 = i / 6, t1 = (i + 1) / 6; const xa = VX + 380 + (W - VX - 380) * t0 * t0, xb = VX + 380 + (W - VX - 380) * t1 * t1;
    const ya0 = VY - 220 - (VY - 220) * t0 * t0 * .9, ya1 = VY - 220 - (VY - 220) * t1 * t1 * .9, yb0 = VY + 140 + (H - VY - 140) * t0 * t0 * .55, yb1 = VY + 140 + (H - VY - 140) * t1 * t1 * .55;
    return [[xa, ya0], [xb, ya1], [xb, yb1], [xa, yb0]]; };
  for (let i = 0; i < 6; i++) {
    const q = fr(i); x.beginPath(); q.forEach(([a, b], k) => k ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath();
    const gg = x.createLinearGradient(q[0][0], 0, q[1][0], 0); gg.addColorStop(0, '#cdeee8'); gg.addColorStop(1, '#a8d6d0'); x.fillStyle = gg; x.fill();
    ex.beginPath(); q.forEach(([a, b], k) => k ? ex.lineTo(a, b) : ex.moveTo(a, b)); ex.closePath(); ex.fillStyle = rgba('#bfeee2', .55); ex.fill();
    // bottle rows
    for (let r = 1; r < 6; r++) { const tt = r / 6; const ya = q[0][1] + (q[3][1] - q[0][1]) * tt, yb = q[1][1] + (q[2][1] - q[1][1]) * tt;
      x.strokeStyle = rgba('#2b4a55', .8); x.lineWidth = 2 + i; x.beginPath(); x.moveTo(q[0][0], ya); x.lineTo(q[1][0], yb); x.stroke();
      const n = 4 + i; for (let k = 0; k < n; k++) { const u = (k + .5) / n, xx = q[0][0] + (q[1][0] - q[0][0]) * u, yy = ya + (yb - ya) * u, hh = (q[3][1] - q[0][1]) / 6 * .7;
        x.fillStyle = ['#5c8f8c', '#7aa0b8', '#9ab4a4', '#506e8a', '#b9cfc4'][Math.floor(R() * 5)]; x.fillRect(xx - hh * .14, yy - hh, hh * .28, hh); } }
    x.strokeStyle = '#2a3a50'; x.lineWidth = 6 + i * 2; x.beginPath(); q.forEach(([a, b], k) => k ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.stroke();
  }
  // gondola shelves (center-left), product rows
  const shelf = (x0, y0, w, h, sc) => {
    x.fillStyle = lightsOn ? '#3a4560' : '#151b2e'; x.fillRect(x0, y0, w, h);
    for (let r = 0; r < 5; r++) { const yy = y0 + 20 + r * (h - 30) / 5; x.fillStyle = lightsOn ? '#596582' : '#20283e'; x.fillRect(x0, yy + (h - 30) / 5 - 8, w, 8);
      for (let k = 0; k < w / (18 * sc); k++) { const hh = (h - 30) / 5 - 14; x.fillStyle = mix(['#a7695e', '#d2b77a', '#6f9a8c', '#8a8fb8', '#c9c2b0', '#5f7a9a'][Math.floor(R() * 6)], '#1a2136', lightsOn ? .25 : .7);
        x.fillRect(x0 + 4 + k * 18 * sc, yy + (h - 30) / 5 - 8 - hh * (.6 + R() * .4), 14 * sc, hh * (.6 + R() * .4)); } }
  };
  shelf(VX - 330, VY - 120, 240, 290, .7); shelf(VX + 60, VY - 120, 260, 290, .7);
  shelf(860, 420, 120, 520, 1.3);
  // counter (left) with register; amber lamp above
  x.fillStyle = '#2a2f40'; x.beginPath(); x.moveTo(0, 760); x.lineTo(640, 720); x.lineTo(660, 1000); x.lineTo(0, 1100); x.fill();
  x.fillStyle = '#3c4458'; x.beginPath(); x.moveTo(0, 740); x.lineTo(650, 700); x.lineTo(640, 722); x.lineTo(0, 765); x.fill();
  x.fillStyle = '#1b2030'; x.fillRect(380, 610, 150, 100); x.fillStyle = '#7fe0d0'; x.fillRect(395, 625, 80, 30); ex.fillStyle = rgba('#7fe0d0', .7); ex.fillRect(395, 625, 80, 30);
  // amber lamp (the shop's one warm light)
  x.strokeStyle = '#0b0f1c'; x.lineWidth = 3; x.beginPath(); x.moveTo(300, 0); x.lineTo(300, 380); x.stroke();
  x.fillStyle = '#20232c'; x.beginPath(); x.moveTo(240, 420); x.lineTo(360, 420); x.lineTo(330, 380); x.lineTo(270, 380); x.fill();
  x.fillStyle = C.amberHi; x.beginPath(); x.ellipse(300, 422, 58, 8, 0, 0, 7); x.fill();
  glow(ex, 300, 430, 260 * dim, C.amber, .55 * dim); glow(x, 300, 600, 380 * dim, C.amber, .22 * dim);
  // ceiling light panels
  for (let i = 0; i < 4; i++) { const t = i / 4, y = 40 + t * t * 0 + i * 50, w = 500 - i * 90; x.fillStyle = lightsOn ? '#e8fff8' : '#2a3248'; x.fillRect(VX - w / 2, VY - 270 - (3 - i) * 70 - 20, w, 14 + (3 - i) * 4);
    if (lightsOn) { ex.fillStyle = rgba('#e8fff8', .6); ex.fillRect(VX - w / 2, VY - 270 - (3 - i) * 70 - 20, w, 14 + (3 - i) * 4); } }
  // fridge light spill on floor
  x.save(); x.globalCompositeOperation = 'screen'; glow(x, 1900, 1050, 600, '#9fd1c6', .25); x.restore();
  if (!lightsOn) { x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#3a4a78'; x.fillRect(0, 0, VX + 360, H); x.restore(); }
  // clock on back wall (hands drawn per frame)
  x.fillStyle = lightsOn ? '#d9dcd2' : '#5a6070'; x.beginPath(); x.arc(VX + 250, VY - 190, 30, 0, 7); x.fill(); x.strokeStyle = '#1a2136'; x.lineWidth = 4; x.stroke();
  return { c, e, W, H, clock: [VX + 250, VY - 190, 30] };
}

// ================= SHOP COUNTER (camera behind counter, door beyond) =================
export function plateCounter() {
  const W = 2112, H = 1188, c = mk(W, H), e = mk(W, H), x = g2(c), ex = g2(e), R = mulberry(31);
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
  vgrad(x, 0, 0, W, 760, [[0, '#2b3550'], [1, '#3c4862']]);
  vgrad(x, 0, 760, W, H - 760, [[0, '#4d5a74'], [1, '#2a3248']]);
  // glass door + window wall
  const dx = 780, dy = 180, dw = 420, dh = 600;
  vgrad(x, dx, dy, dw, dh, [[0, '#0a1124'], [1, '#18284a']]);
  vgrad(x, 1260, dy, 700, dh - 40, [[0, '#0a1124'], [1, '#16264a']]);
  for (let i = 0; i < 5; i++) { x.fillStyle = '#0e1834'; x.fillRect(1280 + i * 140, dy + 160 + R() * 80, 120, 400); }
  sign(x, ex, 'TAKEAWAY', 1500, dy + 120, 28, '#7fe0d0', { ea: .6 });
  glow(x, 1000, 700, 200, '#5fa39c', .2);
  x.strokeStyle = '#141a2a'; x.lineWidth = 14; x.strokeRect(dx, dy, dw, dh); x.strokeRect(1260, dy, 700, dh - 40);
  x.fillStyle = '#9aa3b0'; x.fillRect(dx + dw - 50, dy + 280, 12, 80);   // handle
  // door sensor box + chime above door
  x.fillStyle = '#20263a'; x.fillRect(dx + dw / 2 - 40, dy - 50, 80, 30); x.fillStyle = '#e88a86'; x.fillRect(dx + dw / 2 + 24, dy - 40, 6, 6);
  // reversed door lettering
  x.save(); x.translate(dx + dw / 2, dy + 160); x.scale(-1, 1); x.font = '600 30px "Barlow SC"'; x.textAlign = 'center'; x.fillStyle = rgba('#d8d0bc', .5); x.fillText('PUSH', 0, 0); x.restore();
  // shelves left wall
  for (let r = 0; r < 4; r++) { x.fillStyle = '#56627e'; x.fillRect(0, 200 + r * 130, 600, 10);
    for (let k = 0; k < 24; k++) { x.fillStyle = mix(['#a7695e', '#d2b77a', '#6f9a8c', '#8a8fb8', '#c9c2b0'][Math.floor(R() * 5)], '#2a3248', .3); const hh = 60 + R() * 50; x.fillRect(10 + k * 24, 200 + r * 130 - hh, 18, hh); } }
  // wet floor sign (yellow? no: muted cream, no extra warm colour)
  x.fillStyle = '#d8d0bc'; x.beginPath(); x.moveTo(1480, 880); x.lineTo(1540, 700); x.lineTo(1600, 880); x.fill(); x.strokeStyle = '#3a3f50'; x.lineWidth = 3; x.stroke();
  x.fillStyle = '#2a3248'; x.font = '600 20px "Barlow SC"'; x.textAlign = 'center'; x.fillText('WET', 1540, 820); x.fillText('FLOOR', 1540, 845);
  // ceiling light
  x.fillStyle = '#e8fff8'; x.fillRect(600, 40, 900, 16); ex.fillStyle = rgba('#e8fff8', .6); ex.fillRect(600, 40, 900, 16);
  // the counter top (foreground) + register
  x.fillStyle = '#3c4458'; x.beginPath(); x.moveTo(0, 860); x.lineTo(W, 900); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  x.fillStyle = '#525c74'; x.beginPath(); x.moveTo(0, 850); x.lineTo(W, 890); x.lineTo(W, 910); x.lineTo(0, 872); x.fill();
  return { c, e, W, H, sensor: [dx + dw / 2 + 27, dy - 37] };
}

// ================= SHOP FRONT (exterior) =================
export function plateShopFront() {
  const W = 2112, H = 1188, c = mk(W, H), e = mk(W, H), x = g2(c), ex = g2(e), R = mulberry(41);
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
  vgrad(x, 0, 0, W, 900, [[0, '#0b1226'], [1, '#1a2848']]);
  building(x, ex, -40, 0, 700, 300, R, { col: '#111a33', lit: .25 }); building(x, ex, 1500, 0, 700, 330, R, { col: '#111a33', lit: .22 });
  // shopfront facade
  x.fillStyle = '#1d2640'; x.fillRect(560, 120, 1000, 800);
  sign(x, ex, 'CORNER STORE', 1060, 220, 64, '#9fe3d6', { align: 'center', box: '#0c1428', ea: .55 });
  // shutter housing; shutter itself drawn per frame
  x.fillStyle = '#121a2e'; x.fillRect(620, 300, 880, 40);
  // the shop window light (interior: fridges) — revealed behind shutter
  vgrad(x, 640, 340, 840, 560, [[0, '#9fd1c6'], [1, '#5f8f8c']]);
  for (let i = 0; i < 5; i++) { x.fillStyle = rgba('#2b4a55', .6); x.fillRect(660 + i * 170, 400, 140, 440); }
  ex.fillStyle = rgba('#9fd1c6', .45); ex.fillRect(640, 340, 840, 560);
  vgrad(x, 0, 900, W, H - 900, [[0, '#1a2744'], [1, '#0b1122']]);
  wet(x, ex, c, e, W, 900, H, { k: .5 });
  return { c, e, W, H, shutter: [640, 340, 840, 560] };
}

// ================= STREET LAYERS (tracking) =================
export function plateStreet() {
  const W = 5200, H = 1080, far = mk(W, H), farE = mk(W, H), x = g2(far), ex = g2(farE), R = mulberry(51);
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
  vgrad(x, 0, 0, W, 700, [[0, '#070c1b'], [1, '#1c2c4c']]);
  for (let i = 0; i < 40; i++) { const bw = 120 + R() * 200, bh = 200 + R() * 360, bx = i * 135 + R() * 30; building(x, ex, bx, 700 - bh, bw, bh, R, { col: '#0f1730', lit: .22, cw: 14, ch: 20, gx: 10, gy: 12 }); }
  const mid = mk(W, H), midE = mk(W, H), m = g2(mid), me = g2(midE);
  // shopfronts (mid layer)
  const names = ['NOODLE', 'LAUNDRY', 'COFFEE', 'KARAOKE', 'BAKERY', 'REPAIR', 'BOOKS', 'DUMPLING', 'TAILOR', 'OPEN'];
  for (let i = 0; i < 16; i++) {
    const sx = i * 330 + R() * 30, sw = 300; m.fillStyle = i % 2 ? '#18223e' : '#1c2848'; m.fillRect(sx, 300, sw, 520);
    const lit = R() < .5; if (lit) { vgrad(m, sx + 20, 520, sw - 40, 280, [[0, rgba('#9fd1c6', .7)], [1, rgba('#5f8f8c', .5)]]); me.fillStyle = rgba('#9fd1c6', .35); me.fillRect(sx + 20, 520, sw - 40, 280); }
    else { m.fillStyle = '#121a30'; m.fillRect(sx + 20, 520, sw - 40, 280); for (let k = 0; k < 14; k++) { m.fillStyle = rgba('#2a3758', .8); m.fillRect(sx + 20, 520 + k * 20, sw - 40, 3); } }
    const col = R() < .6 ? '#7fe0d0' : R() < .5 ? '#a8d8ff' : '#c6b4ff';
    sign(m, me, names[i % names.length], sx + sw / 2, 420, 38, col, { align: 'center', box: '#0b1226', ea: lit ? .9 : .6 });
  }
  vgrad(m, 0, 820, W, 260, [[0, '#1a2744'], [1, '#0b1122']]);
  wet(m, me, mid, midE, W, 820, H, { k: .6 });
  return { far, farE, mid, midE, W, H };
}

// ================= SHELTER LOW ANGLE (board) =================
export function plateShelterLow() {
  const W = 2112, H = 1400, c = mk(W, H), e = mk(W, H), x = g2(c), ex = g2(e), R = mulberry(61);
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
  vgrad(x, 0, 0, W, 900, [[0, '#060a18'], [1, '#1a2848']]);
  clouds(x, W, 40, 500, R, 18, C.teal);
  building(x, ex, 1300, 80, 600, 820, R, { col: '#0f1730', lit: .25 }); building(x, ex, -60, 200, 520, 700, R, { col: '#0f1730', lit: .2 });
  // shelter roof in perspective (from below)
  x.fillStyle = '#0c1226'; x.beginPath(); x.moveTo(300, 300); x.lineTo(1500, 360); x.lineTo(1500, 400); x.lineTo(300, 350); x.fill();
  x.fillStyle = '#dffcf4'; x.fillRect(420, 360, 900, 8); ex.fillStyle = '#d6fff3'; ex.fillRect(420, 356, 900, 14);
  glow(x, 860, 500, 600, '#5fa39c', .3);
  // glass side panel
  x.fillStyle = rgba('#9fd1c6', .08); x.fillRect(320, 360, 20, 560); x.strokeStyle = '#0c1428'; x.lineWidth = 10; x.strokeRect(320, 360, 340, 560);
  // board on post (text per frame)
  x.fillStyle = '#0a0f1f'; x.fillRect(1530, 280, 14, 900); x.fillStyle = '#060a14'; x.fillRect(1320, 180, 440, 170); x.strokeStyle = '#2a3a58'; x.lineWidth = 5; x.strokeRect(1320, 180, 440, 170);
  vgrad(x, 0, 920, W, H - 920, [[0, '#1a2744'], [1, '#0b1122']]);
  wet(x, ex, c, e, W, 920, H, { k: .6 });
  return { c, e, W, H, board: [1540, 265, 440, 170] };
}

// ================= ACROSS THE STREET FROM INSIDE THE SHELTER (sharp + blurred for CU backdrops) =================
export function plateOut() {
  const W = 2400, H = 1350, c = mk(W, H), e = mk(W, H), x = g2(c), ex = g2(e), R = mulberry(71);
  ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
  vgrad(x, 0, 0, W, 900, [[0, '#070c1b'], [1, '#1a2848']]);
  for (let i = 0; i < 14; i++) { const bw = 160 + R() * 240, bh = 300 + R() * 500, bx = i * 180 - 60; building(x, ex, bx, 900 - bh, bw, bh, R, { col: '#0f1730', lit: .3 }); }
  const names = ['NOODLE', 'LAUNDRY 24', 'HOTEL', 'COFFEE'];
  for (let i = 0; i < 4; i++) sign(x, ex, names[i], 200 + i * 600, 560 + R() * 120, 50, i % 2 ? '#a8d8ff' : '#7fe0d0', { align: 'center', box: '#0b1226' });
  vgrad(x, 0, 900, W, H - 900, [[0, '#1a2744'], [1, '#0b1122']]);
  wet(x, ex, c, e, W, 900, H, { k: .55 });
  return { c, e, W, H, cb: blurred(c, 22), eb: blurred(e, 22) };
}
