// The set: one laundromat built as a small 3D model (cm; floor y = −160, eye height 0) and painted into plates from
// several cameras. Each plate is a colour canvas + matching emissive canvas, plus the camera so scenes can place
// characters and redraw washer 4 (its readout and drum move) in exact perspective.
import { mulberry } from '/core/lib.js';
import { C, rgba, mix } from './pal.js';
import { washer } from './props.js';

export const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const g2 = c => c.getContext('2d');
export function vgrad(ctx, x, y, w, h, stops) { const g = ctx.createLinearGradient(0, y, 0, y + h); stops.forEach(([o, c]) => g.addColorStop(o, c)); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
export function glow(ctx, x, y, r, col, a = 1) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }

// ---------- camera ----------
// cam: {pos:[x,y,z], yaw (0 looks +z, π/2 looks +x), pitch (+ looks down), f, cx, cy}
export function view(cam, p) {
  const dx = p[0] - cam.pos[0], dy = p[1] - cam.pos[1], dz = p[2] - cam.pos[2], cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
  const x = dx * cy - dz * sy, z1 = dx * sy + dz * cy, cp = Math.cos(cam.pitch || 0), sp = Math.sin(cam.pitch || 0);
  return [x, dy * cp + z1 * sp, -dy * sp + z1 * cp];
}
export const proj = (cam, p) => { const v = view(cam, p); return [cam.cx + cam.f * v[0] / v[2], cam.cy - cam.f * v[1] / v[2], v[2]]; };
// screen scale of a character rig at world point p (rig: 1600 units ≈ 165 cm)
export const rigScale = (cam, p) => cam.f / view(cam, p)[2] * (165 / 1600);
const NEAR = 8;
function clipPoly(cam, pts) {   // Sutherland–Hodgman against z > NEAR, in view space; returns screen points
  const V = pts.map(p => view(cam, p)), out = [];
  for (let i = 0; i < V.length; i++) {
    const a = V[i], b = V[(i + 1) % V.length], ain = a[2] > NEAR, bin = b[2] > NEAR;
    if (ain) out.push(a);
    if (ain !== bin) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); }
  }
  return out.map(v => [cam.cx + cam.f * v[0] / v[2], cam.cy - cam.f * v[1] / v[2]]);
}
function poly(k, cam, pts, fillStyle) { const s = clipPoly(cam, pts); if (s.length < 3) return; k.beginPath(); s.forEach(([x, y], i) => i ? k.lineTo(x, y) : k.moveTo(x, y)); k.closePath(); if (fillStyle) { k.fillStyle = fillStyle; k.fill(); } }
function line(k, cam, a, b, col, w) { const s = clipPoly(cam, [a, b, b]); if (s.length < 2) return; k.strokeStyle = col; k.lineWidth = w; k.beginPath(); k.moveTo(s[0][0], s[0][1]); k.lineTo(s[1][0], s[1][1]); k.stroke(); }
const L3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// map an image onto a 3D quad [TL, TR, BR, BL] in vertical strips (exact at strip corners; walls stay straight)
export function drawFace(k, cam, Q, img, strips = 14) {
  const sw = img.width / strips, sh = img.height;
  for (let i = 0; i < strips; i++) {
    const a = L3(Q[0], Q[1], i / strips), b = L3(Q[0], Q[1], (i + 1) / strips), c = L3(Q[3], Q[2], i / strips);
    const A = proj(cam, a), B = proj(cam, b), Cc = proj(cam, c); if (A[2] < NEAR || B[2] < NEAR || Cc[2] < NEAR) continue;
    k.save(); k.transform((B[0] - A[0]) / sw, (B[1] - A[1]) / sw, (Cc[0] - A[0]) / sh, (Cc[1] - A[1]) / sh, A[0], A[1]);
    k.drawImage(img, i * sw, 0, sw + .8, sh, 0, 0, sw + .8, sh); k.restore();
  }
}

// ---------- the room (world, cm) ----------
const FL = -160, CE = 150, XL = -300, XR = 300, ZB = 200, ZF = 1400;
export const ROOM = { FL, CE, XL, XR, ZB, ZF };
const WW = 66, WH = 88, WD = 70, WZ0 = 330, WSTEP = 80;   // washers: width (z), height, depth (x)
export const washerZ = n => WZ0 + (n - 1) * WSTEP;
// washer n front face quad [TL, TR, BR, BL] (front plane x = XL + WD, facing +x; the sprite's left edge at the smaller z)
export const washerFace = n => { const z = washerZ(n), x = XL + WD; return [[x, FL + WH, z], [x, FL + WH, z + WW], [x, FL, z + WW], [x, FL, z]]; };
export const doorQuad = [[80, FL, ZF], [260, FL, ZF], [260, 60, ZF], [80, 60, ZF]];
export const BENCH = { z0: 930, z1: 1290, y: FL + 45, x0: 245, x1: XR };
export const COUNTER = { z0: 330, z1: 820, y: FL + 90, x0: 220, x1: XR };

function spriteWasher(n, text, col, lit, clothes, drum = 0) { const c = mk(420, 560), x = g2(c); washer(x, null, { x: 0, y: 0, s: 1, num: n, text, sub: text && /^\d+$/.test(text) ? 'MIN' : '', col, lit, clothes, drum, interior: .35, wet: clothes === 'mix' ? .6 : 0 }); return c; }
function spriteDryer(n) {
  const c = mk(420, 560), x = g2(c);
  x.fillStyle = mix('#0d1426', C.enamel, .82); x.fillRect(0, 0, 420, 560); x.strokeStyle = '#1d2738'; x.lineWidth = 6; x.strokeRect(3, 3, 414, 554);
  x.fillStyle = '#0a0f18'; x.fillRect(150, 26, 140, 44); x.fillStyle = rgba('#7fe0d0', .7); x.font = '600 26px "Barlow SC"'; x.textAlign = 'center'; x.fillText('--', 220, 58);
  x.fillStyle = '#b9c6cf'; x.beginPath(); x.arc(210, 320, 172, 0, 7); x.fill(); x.fillStyle = '#121a28'; x.beginPath(); x.arc(210, 320, 148, 0, 7); x.fill();
  x.fillStyle = rgba('#e8fff8', .1); x.beginPath(); x.ellipse(160, 260, 70, 30, -.6, 0, 7); x.fill();
  x.fillStyle = '#26324a'; x.fillRect(20, 20, 50, 34); x.fillStyle = '#dfe8ee'; x.font = '600 24px "Barlow SC"'; x.fillText('D' + n, 45, 46);
  return c;
}
// outside: a rainy street seen through the glass (sprite), neon WASH on the glass (reversed from inside)
function spriteStreet(R, w = 900, h = 420, inside = true) {
  const c = mk(w, h), x = g2(c), e = mk(w, h), ex = g2(e); ex.fillStyle = '#000'; ex.fillRect(0, 0, w, h);
  vgrad(x, 0, 0, w, h, [[0, '#0a1226'], [.6, '#16264a'], [1, '#1d3550']]);
  for (let i = 0; i < 9; i++) { const bx = i * 110 - 20 + R() * 30, bh = 120 + R() * 200; x.fillStyle = '#0f1730'; x.fillRect(bx, h * .62 - bh, 100, bh);
    for (let yy = h * .62 - bh + 14; yy < h * .62 - 20; yy += 26) for (let xx = bx + 10; xx < bx + 86; xx += 22) if (R() < .28) { const col = R() < .7 ? '#bfe3dc' : '#8fb7d6'; x.fillStyle = rgba(col, .7); x.fillRect(xx, yy, 12, 14); ex.fillStyle = rgba(col, .5); ex.fillRect(xx, yy, 12, 14); } }
  vgrad(x, 0, h * .62, w, h * .38, [[0, '#1c2c4a'], [1, '#0c1426']]);
  // street lamp + its pool
  x.fillStyle = '#081020'; x.fillRect(w * .72, h * .1, 8, h * .54); glow(x, w * .72 + 30, h * .12, 120, '#9fd1c6', .35); glow(ex, w * .72 + 30, h * .12, 80, '#bfeee2', .6);
  x.fillStyle = '#e8fff8'; x.fillRect(w * .72 + 10, h * .1, 44, 6);
  for (let i = 0; i < 40; i++) { x.fillStyle = rgba('#9fd1c6', .05 + R() * .08); x.fillRect(R() * w, h * .64 + R() * h * .36, 40 + R() * 160, 2); }
  return { c, e };
}

// paint the whole room from a camera into (k colour, e emissive). opts: {w4, outside:true(camera outside the front)}
function paintRoom(k, e, cam, o = {}) {
  const R = mulberry(o.seed ?? 7);
  // shell
  poly(k, cam, [[XL, CE, ZB], [XR, CE, ZB], [XR, CE, ZF], [XL, CE, ZF]], '#1c2438');
  poly(k, cam, [[XL, FL, ZB], [XR, FL, ZB], [XR, FL, ZF], [XL, FL, ZF]], '#3a4a5e');
  // floor tiles (checker, teal-grey) + sheen under the tubes
  for (let i = 0; i < 12; i++) for (let j = 0; j < 24; j++) if ((i + j) % 2) poly(k, cam, [[XL + i * 50, FL, ZB + j * 50], [XL + i * 50 + 50, FL, ZB + j * 50], [XL + i * 50 + 50, FL, ZB + j * 50 + 50], [XL + i * 50, FL, ZB + j * 50 + 50]], '#33425a');
  poly(k, cam, [[-60, FL, ZB], [60, FL, ZB], [60, FL, ZF], [-60, FL, ZF]], rgba('#bfeee2', .07));
  poly(k, cam, [[XL, FL, ZB], [XL, CE, ZB], [XR, CE, ZB], [XR, FL, ZB]], '#2c3850');                  // back wall
  poly(k, cam, [[XL, FL, ZB], [XL, CE, ZB], [XL, CE, ZF], [XL, FL, ZF]], '#29344c');                  // left wall
  poly(k, cam, [[XR, FL, ZB], [XR, CE, ZB], [XR, CE, ZF], [XR, FL, ZF]], '#34405a');                  // right wall
  poly(k, cam, [[XR - 1, FL, ZB], [XR - 1, FL + 12, ZB], [XR - 1, FL + 12, ZF], [XR - 1, FL, ZF]], '#1d263a');   // skirting
  // back wall: soap machine (teal panel), change machine, clock, notice board
  poly(k, cam, [[-130, FL, ZB + 2], [-130, FL + 180, ZB + 2], [-20, FL + 180, ZB + 2], [-20, FL, ZB + 2]], '#22304a');
  poly(k, cam, [[-120, FL + 110, ZB + 3], [-120, FL + 170, ZB + 3], [-30, FL + 170, ZB + 3], [-30, FL + 110, ZB + 3]], '#5fa39c');
  poly(e, cam, [[-120, FL + 110, ZB + 3], [-120, FL + 170, ZB + 3], [-30, FL + 170, ZB + 3], [-30, FL + 110, ZB + 3]], rgba('#5fa39c', .55));
  poly(k, cam, [[40, FL + 60, ZB + 2], [40, FL + 170, ZB + 2], [110, FL + 170, ZB + 2], [110, FL + 60, ZB + 2]], '#3b4760');
  poly(k, cam, [[150, FL + 150, ZB + 2], [150, FL + 230, ZB + 2], [270, FL + 230, ZB + 2], [270, FL + 150, ZB + 2]], '#46526a');
  for (let i = 0; i < 6; i++) poly(k, cam, [[160 + (i % 3) * 36, FL + 160 + Math.floor(i / 3) * 34, ZB + 3], [160 + (i % 3) * 36, FL + 190 + Math.floor(i / 3) * 34, ZB + 3], [188 + (i % 3) * 36, FL + 190 + Math.floor(i / 3) * 34, ZB + 3], [188 + (i % 3) * 36, FL + 160 + Math.floor(i / 3) * 34, ZB + 3]], ['#cfd6da', '#9fd1c6', '#dfe8ee'][i % 3]);
  // front: storefront glass (outside visible), mullions, the door
  const st = o.street;
  if (!o.outside) {
    drawFace(k, cam, [[XL, CE - 40, ZF], [XR, CE - 40, ZF], [XR, FL, ZF], [XL, FL, ZF]].map(p => [-p[0], p[1], p[2]]).map(p => [-p[0], p[1], p[2]]), st.c, 18);
    drawFace(e, cam, [[XL, CE - 40, ZF], [XR, CE - 40, ZF], [XR, FL, ZF], [XL, FL, ZF]], st.e, 18);
    poly(k, cam, [[XL, CE - 40, ZF], [XR, CE - 40, ZF], [XR, CE, ZF], [XL, CE, ZF]], '#1a2236');
    for (const xx of [XL, 60, 80, 260, XR]) poly(k, cam, [[xx - 4, FL, ZF], [xx - 4, CE - 40, ZF], [xx + 4, CE - 40, ZF], [xx + 4, FL, ZF]], '#0e1424');
    poly(k, cam, [[80, 60, ZF], [260, 60, ZF], [260, 68, ZF], [80, 68, ZF]], '#0e1424');
    poly(k, cam, [[230, -50, ZF - 2], [250, -50, ZF - 2], [250, -40, ZF - 2], [230, -40, ZF - 2]], '#9aa8b4');   // push bar
    poly(k, cam, [[90, -46, ZF - 2], [250, -46, ZF - 2], [250, -40, ZF - 2], [90, -40, ZF - 2]], '#7d8c98');
    // neon WASH on the glass, reversed from inside
    const nz = ZF - 1, ny = 40; const neon = mk(400, 120), nx = g2(neon); nx.font = '600 92px "Barlow SC"'; nx.textAlign = 'center'; nx.translate(200, 0); nx.scale(-1, 1); nx.fillStyle = '#9fe8de'; nx.fillText('WASH', 0, 96);
    drawFace(k, cam, [[-260, ny + 50, nz], [-60, ny + 50, nz], [-60, ny - 10, nz], [-260, ny - 10, nz]], neon, 8);
    drawFace(e, cam, [[-260, ny + 50, nz], [-60, ny + 50, nz], [-60, ny - 10, nz], [-260, ny - 10, nz]], neon, 8);
  }
  // right wall: side window above the bench (rain), the bench, the folding counter
  drawFace(k, cam, [[XR - 1, 100, BENCH.z1 - 10], [XR - 1, 100, BENCH.z0 + 10], [XR - 1, -50, BENCH.z0 + 10], [XR - 1, -50, BENCH.z1 - 10]], o.side.c, 12);
  drawFace(e, cam, [[XR - 1, 100, BENCH.z1 - 10], [XR - 1, 100, BENCH.z0 + 10], [XR - 1, -50, BENCH.z0 + 10], [XR - 1, -50, BENCH.z1 - 10]], o.side.e, 12);
  for (const zz of [BENCH.z0 + 10, (BENCH.z0 + BENCH.z1) / 2, BENCH.z1 - 10]) poly(k, cam, [[XR - 2, -54, zz - 4], [XR - 2, 104, zz - 4], [XR - 2, 104, zz + 4], [XR - 2, -54, zz + 4]], '#0e1424');
  const boxes = [];
  const box = (x0, x1, y0, y1, z0, z1, cols, extra) => boxes.push({ x0, x1, y0, y1, z0, z1, cols, extra, c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] });
  // bench (seat slab + back rest panel) and counter
  box(BENCH.x0, BENCH.x1, BENCH.y - 6, BENCH.y, BENCH.z0, BENCH.z1, { top: '#56627a', side: '#2c3650', front: '#3a465e' });
  box(BENCH.x0 + 10, BENCH.x0 + 16, FL, BENCH.y - 6, BENCH.z0 + 20, BENCH.z0 + 26, { top: '#1d263a', side: '#1d263a', front: '#1d263a' });
  box(BENCH.x0 + 10, BENCH.x0 + 16, FL, BENCH.y - 6, BENCH.z1 - 26, BENCH.z1 - 20, { top: '#1d263a', side: '#1d263a', front: '#1d263a' });
  box(COUNTER.x0, COUNTER.x1, COUNTER.y - 5, COUNTER.y, COUNTER.z0, COUNTER.z1, { top: '#b8c4ce', side: '#5e6c80', front: '#7d8c9e' });
  box(COUNTER.x0 + 4, COUNTER.x1, FL, COUNTER.y - 5, COUNTER.z0, COUNTER.z1, { top: '#2c3650', side: '#2c3650', front: '#38445e' });
  // washers 1–8 with dryers stacked above
  for (let n = 1; n <= 8; n++) {
    const z = washerZ(n);
    box(XL, XL + WD, FL, FL + WH, z, z + WW, { top: '#aab8c4', side: '#7c8c9c', front: null }, { face: 'w' + n });
    box(XL, XL + WD, FL + WH + 4, FL + WH + 4 + WH, z, z + WW, { top: '#aab8c4', side: '#76869a', front: null }, { face: 'd' + n });
  }
  // painter's order: far → near
  const cpos = cam.pos; boxes.sort((a, b) => Math.hypot(...b.c.map((v, i) => v - cpos[i])) - Math.hypot(...a.c.map((v, i) => v - cpos[i])));
  for (const B of boxes) {
    const { x0, x1, y0, y1, z0, z1, cols } = B;
    const faces = [
      { n: [0, 1, 0], c: cols.top, q: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]] },
      { n: [0, 0, -1], c: cols.side, q: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]] },
      { n: [0, 0, 1], c: cols.side, q: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] },
      { n: [-1, 0, 0], c: cols.side, q: [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]] },
      { n: [1, 0, 0], c: cols.front, q: [[x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [x1, y0, z0]], front: true },
    ];
    for (const F of faces) {
      const fc = F.q.reduce((a, p) => a.map((v, i) => v + p[i] / 4), [0, 0, 0]), toCam = cpos.map((v, i) => v - fc[i]);
      if (F.n[0] * toCam[0] + F.n[1] * toCam[1] + F.n[2] * toCam[2] <= 0) continue;
      if (F.front && B.extra?.face) {
        const id = B.extra.face, n = +id.slice(1);
        const img = id[0] === 'w' ? (o.sprites['w' + n]) : o.sprites.dryer;
        drawFace(k, cam, F.q, img, 12);
        if (id[0] === 'd') { const p = proj(cam, L3(L3(F.q[0], F.q[1], .5), L3(F.q[3], F.q[2], .5), .08)); if (p[2] > NEAR) glow(e, p[0], p[1], 30 * cam.f / p[2], '#5fa39c', .5); }
        if (id === 'w7' && o.w7lit) { const p = proj(cam, L3(L3(F.q[0], F.q[1], .6), L3(F.q[3], F.q[2], .6), .11)); if (p[2] > NEAR) glow(e, p[0], p[1], 40 * cam.f / p[2], '#7fe0d0', .7); }
      } else if (F.c) poly(k, cam, F.q, F.c);
    }
  }
  // ceiling tubes (emissive) + their light on the ceiling
  for (const xx of [-150, 0, 150]) for (let z = ZB + 80; z < ZF - 60; z += 260) {
    poly(k, cam, [[xx - 8, CE - 2, z], [xx + 8, CE - 2, z], [xx + 8, CE - 2, z + 180], [xx - 8, CE - 2, z + 180]], '#effffb');
    poly(e, cam, [[xx - 10, CE - 2, z], [xx + 10, CE - 2, z], [xx + 10, CE - 2, z + 180], [xx - 10, CE - 2, z + 180]], rgba('#dffcf4', .9));
  }
  return boxes;
}

const W = 2112, H = 1188;
function la(pos, tg, f) { const d = tg.map((v, i) => v - pos[i]); return { pos, yaw: Math.atan2(d[0], d[2]), pitch: Math.atan2(-d[1], Math.hypot(d[0], d[2])), f, cx: W / 2, cy: H / 2 }; }
export const CAMS = {
  back: { pos: [10, 10, 230], yaw: 0, pitch: .03, f: 820, cx: W / 2, cy: H / 2 },                     // from the back of the room toward the door
  outside: { pos: [150, -10, 1620], yaw: Math.PI, pitch: .0, f: 980, cx: W / 2, cy: H / 2 },          // through the glass door, from the street
  machines: { pos: [60, -20, 760], yaw: -Math.PI / 2, pitch: .04, f: 1000, cx: W / 2, cy: H / 2 },     // facing washers 4–8, close
  aisle: la([-60, -40, 760], [250, -80, 1040], 1250),        // 3/4 onto the bench (Nia's spot)
  row: la([40, -30, 260], [-190, -100, 610], 1300),          // down the row at washer 4, side-on to whoever stands at it
  ots: la([240, -15, 1330], [40, -60, 800], 1100),           // from behind Sam's seat toward Nia and the washers
  bench: { pos: [-190, -25, 1110], yaw: Math.PI / 2, pitch: .02, f: 980, cx: W / 2, cy: H / 2 },     // facing the bench under the side window
  counter: { pos: [-150, 15, 575], yaw: Math.PI / 2, pitch: .12, f: 900, cx: W / 2, cy: H / 2 },     // facing the folding counter
  door: { pos: [60, -5, 1020], yaw: .05, pitch: 0, f: 1000, cx: W / 2, cy: H / 2 },                  // facing the glass front from inside
  high: la([-110, 100, 240], [130, -110, 1040], 880),          // high corner, over the room
};

export function buildPlates() {
  const R = mulberry(5), street = spriteStreet(mulberry(9)), side = spriteStreet(mulberry(13), 600, 300);
  const sprites = { dryer: spriteDryer(1) };
  for (let n = 1; n <= 8; n++) sprites['w' + n] = spriteWasher(n, n === 4 ? null : n === 7 ? null : null, C.teal, 0, n === 2 || n === 6 ? 'mix' : 'none');
  const out = {};
  for (const [name, cam] of Object.entries(CAMS)) {
    const c = mk(W, H), e = mk(W, H), x = g2(c), ex = g2(e); ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
    if (name === 'outside') {
      // interior first, then the glass front as a foreground layer with rain and reflections
      paintRoom(x, ex, cam, { street, side, sprites, outside: true, w7lit: true });
      x.fillStyle = rgba('#0d1426', .28); x.fillRect(0, 0, W, H);
      for (const xx of [XL, 60, 80, 260, XR]) poly(x, cam, [[xx - 6, FL - 20, ZF], [xx - 6, CE, ZF], [xx + 6, CE, ZF], [xx + 6, FL - 20, ZF]], '#070b16');
      poly(x, cam, [[XL - 200, FL - 40, ZF], [XR + 400, FL - 40, ZF], [XR + 400, FL, ZF + 200], [XL - 200, FL, ZF + 200]], '#101a30');
      poly(x, cam, [[XL - 300, CE - 40, ZF], [XR + 400, CE - 40, ZF], [XR + 400, CE + 200, ZF], [XL - 300, CE + 200, ZF]], '#0a0f1e');
      const neon = mk(400, 120), nx = g2(neon); nx.font = '600 92px "Barlow SC"'; nx.textAlign = 'center'; nx.fillStyle = '#9fe8de'; nx.fillText('WASH', 200, 96);
      drawFace(x, cam, [[-60, 90, ZF], [-260, 90, ZF], [-260, 30, ZF], [-60, 30, ZF]], neon, 8); drawFace(ex, cam, [[-60, 90, ZF], [-260, 90, ZF], [-260, 30, ZF], [-60, 30, ZF]], neon, 8);
    } else paintRoom(x, ex, cam, { street, side, sprites, w7lit: name !== 'back' });
    const blur = (src, px, s = 1) => { const b = mk(src.width * s, src.height * s), bx = g2(b); bx.filter = `blur(${px}px)`; bx.drawImage(src, 0, 0, b.width, b.height); return b; };
    out[name] = { c, e, cam, W, H, cb: blur(c, 16), eb: blur(e, 10) };
  }
  out.layer = mk(1920, 1080);
  return out;
}
