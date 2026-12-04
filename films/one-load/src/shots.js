// Staging for all 32 shots of "One Load". Each scene(c) draws colour to c.x and emissive (half-res) to c.e.
// Wides place the cast in the 3D laundromat (plates.js cameras); close shots put busts over a blurred plate.
// Characters move on twos (12 fps, held drawings); rain, drums and lights move on ones.
import { clamp, lerp, seg, ss, hash } from '/core/lib.js';
import { bust, bustBack, figureSide, figureBack, POSES, walkPose, blendPose, drawHand, cup } from './rig.js';
import { model, C, rgba } from './pal.js';
import { cel, P, tube } from './cel.js';
import { rain, splashes, glassDrops, bokeh, band } from './fx.js';
import { mk, glow, proj, rigScale, drawFace, washerFace, washerZ, ROOM, BENCH, COUNTER } from './plates.js';
import { washer, led, shirtFlat, shirtHeld, basket, apron, sticky } from './props.js';
import { LINES, SFX, READOUT, BEAT, END_T } from '../timeline.js';

export let PL = null; export const setPlates = p => { PL = p; };
export let VDUR = {}; export const setVdur = d => { VDUR = d; };
const W = 1920, H = 1080, { FL, CE, XL, XR, ZF } = ROOM;
const on2 = t => Math.floor(t * 12 + 1e-6) / 12;
const evs = type => SFX.filter(s => s.type === type).map(s => s.t);
const pulse = (t, times, d = .25) => { let v = 0; for (const a of times) if (t >= a && t < a + d) v = Math.max(v, Math.sin((t - a) / d * Math.PI)); return v; };

// ---------- view: a plate under a 2D transform (plate px → screen) ----------
let VW = null;
function view(c, name, o = {}) {
  const p = PL[name], cam = p.cam, z = o.z ?? 1, at = o.at ? proj(cam, o.at) : [cam.cx, cam.cy];
  let ox = W / 2 + (o.dx || 0) - at[0] * z, oy = H / 2 + (o.dy || 0) - at[1] * z;
  ox = clamp(ox, W - p.W * z, 0); oy = clamp(oy, H - p.H * z, 0);
  VW = { cam, z, ox, oy, p };
  plateXf(c); c.x.drawImage(o.blur ? p.cb : p.c, 0, 0); c.e.drawImage(o.blur ? p.eb : p.e, 0, 0);
  if (o.dim) { screen(c); c.x.fillStyle = rgba('#05080e', o.dim); c.x.fillRect(0, 0, W, H); plateXf(c); }
}
const plateXf = c => { c.x.setTransform(VW.z, 0, 0, VW.z, VW.ox, VW.oy); c.e.setTransform(VW.z / 2, 0, 0, VW.z / 2, VW.ox / 2, VW.oy / 2); };
const screen = c => { c.x.setTransform(1, 0, 0, 1, 0, 0); c.e.setTransform(.5, 0, 0, .5, 0, 0); };
const toScreen = q => [q[0] * VW.z + VW.ox, q[1] * VW.z + VW.oy];
const wp = p => proj(VW.cam, p);
const flipFor = dir => { const y = VW.cam.yaw; return (dir[0] * Math.cos(y) - dir[2] * Math.sin(y)) >= 0 ? 1 : -1; };

// ---------- washers: live sprites mapped onto their 3D fronts ----------
const WS = {};
function wSprite(n, o) {
  const s = WS[n] || (WS[n] = { c: mk(420, 560), e: mk(420, 560) }), k = s.c.getContext('2d'), e = s.e.getContext('2d');
  k.clearRect(0, 0, 420, 560); e.clearRect(0, 0, 420, 560); washer(k, e, { x: 0, y: 0, s: 1, num: n, ...o }); return s;
}
function wWorld(c, n, o) {
  const s = wSprite(n, o), Q = washerFace(n);
  drawFace(c.x, VW.cam, Q, s.c, 12); c.e.save(); c.e.globalCompositeOperation = 'lighter'; drawFace(c.e, VW.cam, Q, s.e, 12); c.e.restore();
  if ((o.lit ?? 1) > 0 && o.text) { const a = Q[0].map((v, i) => v + (Q[1][i] - v) * .6 + (Q[3][i] - Q[0][i]) * .1), p = wp(a); if (p[2] > 8) glow(c.e, p[0], p[1], 22 * VW.cam.f / p[2], o.col || C.amber, .55 * (o.lit ?? 1)); }
}
// washer 4's state at time t: readout, blink, drum, door
const OMEGA = Math.PI / BEAT;   // one turn every two beats
function drumA(t) { const T1 = END_T, D = 4.6; if (t < T1) return OMEGA * t; const d = Math.min(t - T1, D); return OMEGA * (T1 + d - d * d / (2 * D)); }
const endGlow = t => t >= END_T && t < 219 ? (((t - END_T) % 1.2) < .8 ? 1 : .18) : 0;
function w4(t, extra = {}) {
  const r = READOUT(t), door = t < 219.3 ? 0 : t < 219.8 ? .5 + (t - 219.3) : 1;
  const o = { drum: drumA(t), clothes: t >= 288 ? 'empty' : 'shirt', wet: t < END_T ? 1 : clamp(1 - (t - END_T) / 6), interior: .35, door: t >= 288 ? 0 : door };
  if (r === 'END') Object.assign(o, { text: t < 219 ? 'END' : '', sub: '', lit: endGlow(t), col: C.amber });
  else if (r) Object.assign(o, { text: r, sub: 'MIN', lit: 1, col: C.amber });
  if (t >= 222.4) o.clothes = 'empty';
  if (t >= 288) Object.assign(o, { text: '', lit: 0 });
  return { ...o, ...extra };
}
const w7 = t => t < 85.2 ? { clothes: 'empty', text: '', lit: 0 } : { clothes: 'mix', drum: OMEGA * 1.1 * (t - 85.2), text: String(Math.max(1, 30 - Math.floor((t - 85.2) / 60 * 5))), sub: 'MIN', col: C.teal, lit: 1, wet: 1, interior: .5 };
function washerBig(c, x, y, s, o) { screen(c); washer(c.x, c.e, { x, y, s, num: 4, ...o }); }

// ---------- voices, blinks, expressions ----------
const lineAt = (t, who) => LINES.find(L => L.who === who && t >= L.t && t < L.t + (VDUR[L.id] || 1));
function mouthAt(t, who, rest = 'closed') {
  const L = lineAt(t, who); if (!L) return rest;
  const k = Math.floor((t - L.t) * 12), shapes = ['small', 'open', 'small', 'closed', 'open', 'o', 'small', 'open'];
  return shapes[Math.floor(hash(k * 3.3 + L.t) * shapes.length)];
}
function blinkAt(t, seed = 1, per = 3.9) { const ph = (t + hash(seed) * per) % per; return ph < .09 ? 1 : ph < .17 ? .55 : 0; }
const EX = {
  neutral: { mouth: 'closed' }, deadpan: { mouth: 'smirk', lid: .35, brow: -.15, look: [.4, 0] }, tired: { lid: .58, look: [0, 1], mouth: 'flat', brow: .5 },
  stuck: { brow: .9, lid: .3, mouth: 'sad', look: [.6, .2] }, laugh: { lid: .45, mouth: 'smile', brow: -.1 }, ask: { mouth: 'closed', brow: .7, look: [-.3, -.1] },
  soft: { mouth: 'smile', lid: .25, brow: .1 }, up: { lid: .3, look: [0, -1], mouth: 'flat', brow: .2 },
};
function face(t, who, base, seed = 1) {
  const e = { ...(typeof base === 'string' ? EX[base] : base) }, w = who === 'S' ? 'S' : 'N';
  e.mouth = mouthAt(on2(t), w, e.mouth || 'closed');
  const b = blinkAt(t, seed + (w === 'S' ? 7 : 0)); if (b) e.lid = Math.max(e.lid || 0, b);
  return e;
}

// ---------- figures placed in the world ----------
// 2-link arm IK in rig space (y down); returns pose angles [A0, A1] (A = π/2 − direction)
function ik(sh, tg, l1 = 290, l2 = 270) {
  const dx = tg[0] - sh[0], dy = tg[1] - sh[1], d = clamp(Math.hypot(dx, dy), 30, l1 + l2 - 2), base = Math.atan2(dy, dx);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), t1 = base + a, el = [sh[0] + l1 * Math.cos(t1), sh[1] + l1 * Math.sin(t1)];
  return [Math.PI / 2 - t1, Math.PI / 2 - Math.atan2(tg[1] - el[1], tg[0] - el[0])];
}
// o: {who, at: world hip, dir: world facing, pose, outfit, set, sc, flip, reach: [target for back arm, for front arm] (world xyz or plate xy)}
function fig(c, o) {
  const k = o.k || c.x, p = wp(o.at), s = rigScale(VW.cam, o.at) * (o.sc || 1), flip = o.flip ?? flipFor(o.dir);
  const pose = { ...o.pose }, ln = pose.lean || 0, sh = [450 * Math.sin(ln), -450 * Math.cos(ln)];
  if (o.reach) {
    const arms = [...(pose.arms || POSES.stand.arms)];
    o.reach.forEach((r, i) => { if (!r) return; const q = r.length === 3 ? wp(r) : r; arms[i] = ik(sh, [(q[0] - p[0]) / s * flip, (q[1] - p[1]) / s]); });
    pose.arms = arms;
  }
  return figureSide(k, { who: o.who, outfit: o.outfit, set: o.set || 'room', x: p[0], y: p[1], s, flip, pose, prop1: o.prop1, prop2: o.prop2 });
}
function figB(c, o) { const p = wp(o.at), s = rigScale(VW.cam, o.at) * (o.sc || 1); figureBack(c.x, { ...o, x: p[0], y: p[1], s, set: o.set || 'room' }); }
const SEAT = BENCH.y + 6, HIP = FL + 86;
const NIA_SEAT = [272, SEAT, 1010];
const pz = (n, f = .5) => washerZ(n) + 66 * f;
const CROUCH = { legs: [[1.3, -.2, 0], [1.05, -.35, 0]], arms: [[.6, .9], [.9, 1.2]], lean: .38 };

// ---------- atmosphere ----------
function quadClip(k, pts) { const s = pts.map(wp); if (s.some(q => q[2] < 8)) return false; k.beginPath(); s.forEach(([x, y], i) => i ? k.lineTo(x, y) : k.moveTo(x, y)); k.closePath(); k.clip(); return true; }
const FRONT = [[XL, CE - 40, ZF], [XR, CE - 40, ZF], [XR, FL, ZF], [XL, FL, ZF]];
const SIDEW = [[XR - 1, 100, BENCH.z1 - 10], [XR - 1, 100, BENCH.z0 + 10], [XR - 1, -50, BENCH.z0 + 10], [XR - 1, -50, BENCH.z1 - 10]];
function glassRain(c, t, quads = [FRONT, SIDEW], o = {}) {
  for (const Q of quads) { c.x.save(); plateXf(c); if (quadClip(c.x, Q)) { c.x.setTransform(1, 0, 0, 1, 0, 0); rain(c.x, t, { n: 420, len: 26, a: .2, speed: 1500, ...o }); } c.x.restore(); }
  plateXf(c);
}
function amberWash(c, a, x = 0, y = 540, r = 1400) {   // the END light spilling over everything near washer 4
  if (a <= 0) return; screen(c); c.x.save(); c.x.globalCompositeOperation = 'soft-light';
  const g = c.x.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(C.amber, .55 * a)); g.addColorStop(1, rgba(C.amber, 0)); c.x.fillStyle = g; c.x.fillRect(0, 0, W, H); c.x.restore();
}
// draw fn into the spare layer (same transform as c.x), tint it (source-atop) with a radial light (screen px), composite
function lit(c, fn, tint) {
  const L = PL.layer, k = L.getContext('2d'), T = c.x.getTransform(); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, W, H); k.setTransform(T); fn(k);
  if (tint && tint.a > 0) { k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-atop'; const g = k.createRadialGradient(tint.x, tint.y, 0, tint.x, tint.y, tint.r || 900);
    g.addColorStop(0, rgba(tint.col || C.amber, .2 * tint.a)); g.addColorStop(1, rgba(tint.col || C.amber, 0)); k.fillStyle = g; k.fillRect(0, 0, W, H); k.globalCompositeOperation = 'source-over'; }
  c.x.setTransform(1, 0, 0, 1, 0, 0); c.x.drawImage(L, 0, 0); c.x.setTransform(T);
}
const toScr = q => { const s = toScreen(q); return { x: s[0], y: s[1] }; };
function doorPanel(c, u) {   // the glass door swinging out on its hinge (x = 80)
  if (u <= 0) return; const th = u * 1.2, L = 180, fx = 80 + L * Math.cos(th), fz = ZF + L * Math.sin(th);
  const Q = [[80, FL, ZF], [fx, FL, fz], [fx, 60, fz], [80, 60, ZF]].map(wp); if (Q.some(q => q[2] < 8)) return;
  const k = c.x, gap = [[80, FL, ZF], [260, FL, ZF], [260, 60, ZF], [80, 60, ZF]].map(wp);
  k.save(); k.fillStyle = rgba('#bfeee2', .12 * u); k.beginPath(); gap.forEach((q, i) => i ? k.lineTo(q[0], q[1]) : k.moveTo(q[0], q[1])); k.closePath(); k.fill();
  k.fillStyle = rgba('#16264a', .55); k.strokeStyle = '#0e1424'; k.lineWidth = 6; k.beginPath(); Q.forEach((q, i) => i ? k.lineTo(q[0], q[1]) : k.moveTo(q[0], q[1])); k.closePath(); k.fill(); k.stroke(); k.restore();
}
function windowRain(c, t, a = 1) { screen(c); rain(c.x, t, { n: 220, len: 30, a: .14 * a, seed: 12 }); }
function coatLump(k, q, s) { k.save(); k.translate(q[0], q[1]); k.scale(s, s); const m = model('room', 'nia'); cel(k, P('M-260,0 C-250,-70 -120,-110 20,-100 C160,-110 260,-60 270,0 Z'), m.coat, { lx: 4, ly: -6, lw: 2.4 / s }); k.restore(); }
function tote(k, q, s) { k.save(); k.translate(q[0], q[1]); k.scale(s, s); cel(k, P('M-150,0 L150,0 L130,-300 L-130,-300 Z'), { f: '#4a5c66', s: '#34444e', h: '#62767e', l: '#1a2228' }, { lx: 4, ly: -6, lw: 2.4 / s });
  k.strokeStyle = '#34444e'; k.lineWidth = 16; k.beginPath(); k.moveTo(-80, -300); k.quadraticCurveTo(0, -470, 80, -300); k.stroke(); k.fillStyle = '#d8eee6'; k.fillRect(-60, -230, 110, 84); k.restore(); }
const benchProps = (c, coat = true) => { if (coat) coatLump(c.x, wp([272, SEAT, 1110]), rigScale(VW.cam, [272, SEAT, 1110])); tote(c.x, wp([272, SEAT, 1210]), rigScale(VW.cam, [272, SEAT, 1210]) * .9); };


// a drawn hand with fingers, for close-ups (wrist at x,y; fingers point along rot; curl 0 flat .. 1 fist; back of the hand toward camera)
function bigHand(k, x, y, rot, sc, m, curl = 0, o = {}) {
  const lw = 2.6 / sc, co = { lx: 5, ly: -6, lw, rim: null };
  k.save(); k.translate(x, y); k.rotate(rot); k.scale(sc, o.mirror ? -sc : sc);
  const th = o.thumb ?? .9;   // thumb opening
  cel(k, tube([[22, -34], [50, -34 - 40 * th], [74 - 20 * curl, -40 - 56 * th]], [30, 26, 20]), m.skin, co);
  const F = [[-36, 62, -.16], [-12, 72, -.05], [12, 68, .05], [34, 54, .16]];
  for (const [fy, len, sp] of [...F].reverse()) {
    const l = len * (1 - .55 * curl), a1 = sp + curl * .35, a2 = a1 + curl * .6;
    const p0 = [96, fy * .9], p1 = [p0[0] + Math.cos(a1) * l * .55, p0[1] + Math.sin(a1) * l * .55], p2 = [p1[0] + Math.cos(a2) * l * .45, p1[1] + Math.sin(a2) * l * .45];
    cel(k, tube([p0, p1, p2], [24, 21, 17]), m.skin, co);
  }
  cel(k, P('M-6,-40 C30,-50 80,-48 102,-36 C112,-12 112,14 100,38 C76,50 30,50 -6,40 C-14,14 -14,-14 -6,-40 Z'), m.skin, { ...co, lx: 5, ly: -6 });
  for (const fy of [-30, -10, 10, 30]) { k.strokeStyle = rgba(m.skin.l, .35); k.lineWidth = lw * .8; k.beginPath(); k.moveTo(92, fy * .9 - 4); k.quadraticCurveTo(98, fy * .9, 92, fy * .9 + 4); k.stroke(); }
  k.restore();
}

// ============================ SCENES ============================
export const SCN = {
  // 1 — 0–3.5: washer 4's display at 1 MIN; in the door glass, Nia zips her coat and turns to go
  hookDisplay(c) {
    const { t } = c, s = 3.6, ox = 15, oy = 153, tq = on2(t);
    screen(c); c.x.fillStyle = '#0b111e'; c.x.fillRect(0, 0, W, H);
    washerBig(c, ox, oy, s, { ...w4(t), text: '1', sub: 'MIN', lit: 1 });
    const gx = ox + 210 * s, gy = oy + 330 * s, R = 150 * s;
    c.x.save(); c.x.beginPath(); c.x.arc(gx, gy, R, 0, 7); c.x.clip(); c.x.globalAlpha = .34 * (1 - seg(tq, 2.4, 3.3)); c.x.globalCompositeOperation = 'screen';
    const zipU = seg(tq, .45, 1.1), hx = 1080 - seg(tq, 1.9, 3.2) * 520;
    bust(c.x, { who: 'nia', outfit: 'coat', set: 'dim', x: hx, y: 930, s: .95, flip: -1, expr: { lid: .4, look: [0, .6], mouth: 'flat' } });
    drawHand(c.x, [hx - 20, 1240 - zipU * 190], Math.PI, model('dim', 'nia'), 2.4 / .95, .95);
    c.x.restore();
    c.x.fillStyle = rgba('#e8fff8', .05); c.x.fillRect(0, 0, W, H);
  },
  // 2 — 3.5–9: wide from the back of the room; she walks to the door, pushes the bar, steps into the doorway
  doorWide(c) {
    const { t } = c, tq = on2(t);
    view(c, 'back', { at: [40, -40, 1050], z: 1.22 }); wWorld(c, 4, w4(t)); glassRain(c, t);
    const u = seg(tq, 3.5, 5.6), x = lerp(10, 200, ss(u)), bob = Math.abs(Math.sin(u * Math.PI * 5)) * 2;
    const z = tq > 5.9 ? lerp(1365, 1420, ss(seg(tq, 5.9, 6.8))) : lerp(1040, 1365, ss(u));
    doorPanel(c, seg(t, 5.9, 6.6));
    figB(c, { who: 'nia', outfit: 'coat', at: [x, HIP + bob, z], armR: tq > 5.6 && tq < 6.3 ? .55 : 0, armL: 0 });
  },
  // 3 — 9–13.5: profile in the doorway; rain beyond; her eyes go back to the room
  doorProfile(c) {
    const { t, lt } = c, tq = on2(t);
    view(c, 'outside', { at: [170, -10, 1350], z: 1.8, blur: true, dim: .2 });
    screen(c); rain(c.x, t, { n: 700, len: 44, a: .28, speed: 1900, seed: 3 }); bokeh(c.x, t, { n: 18, a: .8, seed: 5 });
    const back = ss(seg(tq, 10.9, 11.4));
    bust(c.x, { who: 'nia', outfit: 'coat', set: 'window', x: 780 - lt * 4, y: 440, s: 1.3, view: 'side', expr: face(t, 'N', { lid: .35 + back * .15, look: [-1 + back * 2.1, back * .2], mouth: 'flat', brow: .3 + back * .3 }, 3) });
    for (const bt of [9.9, 12.2]) { const k = seg(t, bt, bt + 1.2); if (k > 0 && k < 1) { c.x.fillStyle = rgba('#e8fff8', .14 * (1 - k)); c.x.beginPath(); c.x.ellipse(1020 + k * 120, 520 - k * 40, 30 + k * 80, 18 + k * 40, 0, 0, 7); c.x.fill(); } }
    glassDrops(c.x, t, { n: 26, a: .6, seed: 4 });
  },
  // 4 — 13.5–18: the title on the display, then it rolls back to 32 MIN
  title(c) {
    const { t } = c; screen(c);
    c.x.fillStyle = '#05080e'; c.x.fillRect(0, 0, W, H);
    c.x.fillStyle = '#0a0f18'; c.x.beginPath(); c.x.roundRect(300, 300, 1320, 400, 26); c.x.fill(); c.x.strokeStyle = '#2a3446'; c.x.lineWidth = 6; c.x.stroke();
    const x0 = 569, y0 = 410, O = { w: 66, h: 150, t: 12 };
    let txt = '        ', litF = () => 1;
    if (t >= 13.9 && t < 14.2) { txt = 'ONE LOAD'; litF = i => hash(i * 7 + Math.floor(t * 24)) > .45 ? 1 : 0; }
    else if (t >= 14.2 && t < 16.4) txt = 'ONE LOAD';
    else if (t >= 16.4 && t < 16.9) { const f = Math.floor(t * 24); txt = [...'  32 MIN'].map((ch, i) => (t - 16.4) > (7 - i) * .06 ? ch : '0123456789'[Math.floor(hash(f + i * 13) * 10)]).join(''); }
    else if (t >= 16.9) txt = '  32 MIN';
    const pul = 1 + .15 * pulse(t, [13.9, 14.3, 14.7], .18);
    led(c.x, txt, x0, y0, { ...O, ghost: rgba('#ffffff', .045), col: C.amber, lit: litF });
    led(c.e, txt, x0, y0, { ...O, t: 20, col: C.amber, lit: i => litF(i) * pul });
    c.x.save(); c.x.beginPath(); c.x.roundRect(300, 300, 1320, 400, 26); c.x.clip(); band(c.x, .2 + (t - 13.5) / 4.5 * .5, { a: .07 }); c.x.restore();
  },
  // 5 — 18–26: the room thirty-one minutes earlier; Nia on the bench in her bakery top, coat beside her
  roomWide(c) {
    const { t, lt } = c, tq = on2(t);
    view(c, 'high', { at: [90, -70, 900], z: 1.12 + lt * .004 }); wWorld(c, 4, w4(t)); glassRain(c, t); benchProps(c);
    const sh = ss(seg(tq, 19, 19.5));
    fig(c, { who: 'nia', outfit: 'top', at: NIA_SEAT, dir: [-1, 0, 0], pose: { ...blendPose(POSES.seated, POSES.seatedHunch, .3 - sh * .3), head: { view: '3q', expr: face(t, 'N', 'neutral') } } });
  },
  // 6 — 26–33: the shirt tumbling, NIA badge flashing past
  drumInsert(c) {
    const { t, lt } = c, s = 3.3 + lt * .03, ox = 960 - 210 * s, oy = 560 - 330 * s;
    screen(c); c.x.fillStyle = '#0b111e'; c.x.fillRect(0, 0, W, H);
    washerBig(c, ox, oy, s, w4(t));
    band(c.x, ((t - 26) / 7) * .8 + .1, { a: .05 });
  },
  // 7 — 33–40: the sticky note; her pen taps three times
  stickyInsert(c) {
    const { t, lt } = c, tq = on2(t); screen(c);
    c.x.fillStyle = '#3c4d57'; c.x.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { c.x.fillStyle = rgba('#2c3a44', .3); c.x.fillRect(0, i * 18, W, 2); }
    c.x.strokeStyle = rgba('#24323a', .8); c.x.lineWidth = 4; c.x.setLineDash([14, 10]); c.x.strokeRect(120, 90, 1680, 1100); c.x.setLineDash([]);
    sticky(c.x, 960, 550 + lt * 2, 2.2, -.05, pulse(t, evs('pen_tap'), .12));
    const m = model('room', 'nia'), tap = pulse(tq, evs('pen_tap'), .2), tip = [1290 - lt * 4, 690 - tap * 40];
    c.x.save(); c.x.translate(tip[0], tip[1]); c.x.rotate(-.75); c.x.fillStyle = '#1d2846'; c.x.fillRect(-8, 0, 16, 300); c.x.fillStyle = '#d8eee6'; c.x.fillRect(-8, 260, 16, 40); c.x.restore();
    cel(c.x, tube([[2000, 1150], [1700, 980], [tip[0] + 330, tip[1] + 330]], [150, 130, 110]), m.top, { lx: 5, ly: -6, lw: 2.4 });
    bigHand(c.x, tip[0] + 330, tip[1] + 330, -2.36, 1.55, m, .7, { thumb: .4 });
  },
  // 8 — 40–52: she talks to the washer, deadpan
  talkWasher(c) {
    const { t } = c, tq = on2(t);
    view(c, 'machines', { at: [-230, -80, 640], z: 1.7, blur: true, dim: .15 });
    washerBig(c, -300, 120, 1.75, w4(t));
    const lean = ss(seg(tq, 41.6, 42.2)) - ss(seg(tq, 48.8, 49.6));
    const ex = tq < 46.4 ? { mouth: 'smirk', lid: .35, brow: -.15, look: [-.5, .1] } : tq < 49 ? { mouth: 'smirk', lid: .3, brow: -.2, look: [.6, -.1] } : { mouth: 'flat', lid: .45, look: [-.4, .5] };
    bust(c.x, { who: 'nia', outfit: 'top', set: 'room', x: 1240 - lean * 50, y: 440 + lean * 14, s: 1.2, flip: -1, tilt: -lean * .05, expr: face(t, 'N', ex, 2) });
  },
  // 9 — 52–60: she lies back; her knee taps the washer's rhythm
  lieBack(c) {
    const { t } = c, tq = on2(t);
    view(c, 'aisle', { at: [250, -60, 1040], z: 1.35, dx: 120 }); glassRain(c, t); benchProps(c);
    const u = ss(seg(tq, 52.6, 53.3)), P0 = blendPose(POSES.seated, POSES.lieBack, u), tap = pulse(tq, evs('knee_tap'), .3);
    P0.legs = P0.legs.map((g, i) => i === 1 ? [g[0] + tap * .12, g[1] - tap * .1, g[2]] : g);
    fig(c, { who: 'nia', outfit: 'top', at: NIA_SEAT, dir: [-1, 0, 0], pose: { ...P0, head: { view: '3q', expr: face(t, 'N', u > .5 ? 'up' : 'neutral', 4) } } });
  },
  // 10 — 60–68: up off the bench, coat on, zipped
  coatOn(c) {
    const { t } = c, tq = on2(t);
    view(c, 'aisle', { at: [240, -50, 1030], z: 1.3, dx: 80 }); glassRain(c, t); benchProps(c, tq < 61);
    const up = ss(seg(tq, 60.4, 61.1)), at = [lerp(272, 215, up), lerp(SEAT, HIP, up), lerp(1010, 1000, up)];
    let pose = blendPose(POSES.lieBack, POSES.stand, up);
    const dressing = tq >= 61 && tq < 62.6, zipU = ss(seg(tq, 64.2, 64.8));
    if (dressing) pose = { ...pose, arms: [[-.4, .6], [1.2, 1.9]] };
    else if (tq >= 62.6) pose = { ...pose, arms: [[.1, .2], [.4 + zipU * .6, 2.0 + zipU * .9]] };
    const ex = tq < 64.8 ? 'neutral' : { mouth: 'flat', lid: .45, look: [-.6, .2], brow: .35 };
    fig(c, { who: 'nia', outfit: tq >= 62.6 ? 'coat' : 'top', at, dir: [-1, 0, 0], pose: { ...pose, head: { view: '3q', expr: face(t, 'N', ex, 5) } },
      prop2: dressing ? (k, hd) => coatLump(k, [hd[0] + 40, hd[1] + 60], .8) : null });
  },
  // 11 — 68–74: at the door again, 1 MIN; hand on the bar, she doesn't push
  doorReverse(c) {
    const { t } = c, tq = on2(t);
    view(c, 'back', { at: [60, -40, 1080], z: 1.3 }); wWorld(c, 4, w4(t)); glassRain(c, t);
    figB(c, { who: 'nia', outfit: 'coat', at: [205, HIP, 1365], armR: tq >= 69 ? .55 : .1, tilt: -.08 * ss(seg(tq, 71, 71.6)) });
  },
  // 12 — 74–80: the regular slaps a jammed coin slot on washer 7
  regularSlot(c) {
    const { t } = c, tq = on2(t);
    view(c, 'machines', { at: [-230, -70, 820], z: 1.05 }); wWorld(c, 4, w4(t)); wWorld(c, 7, w7(t));
    const slap = pulse(tq, evs('slot_slap'), .35);
    figB(c, { who: 'reg', outfit: 'coat', at: [-150, HIP - 4, pz(7, .55)], armR: .35 + slap * .6, tilt: .04 });
    const rj = seg(t, 76.2, 76.9); if (rj > 0 && rj < 1) { const q = wp([-226, -78 - rj * rj * 80, pz(7, .9)]); c.x.fillStyle = '#cfd6da'; c.x.beginPath(); c.x.ellipse(q[0], q[1], 7, 7, 0, 0, 7); c.x.fill(); }
  },
  // 13 — 80–100: Nia steps in and fixes it without thinking; the regular offers a coin, she waves it off, then looks down the row
  fixSlot(c) {
    const { t } = c, tq = on2(t);
    view(c, 'machines', { at: [-230, -70, 860], z: 1.05 }); wWorld(c, 4, w4(t)); wWorld(c, 7, w7(t));
    const aside = ss(seg(tq, 80.4, 81.4)) * (1 - ss(seg(tq, 96.2, 97.6))), nod = tq > 88 && tq < 89.2 ? .04 * Math.sin((tq - 88) * 6) : 0;
    const offer = ss(seg(tq, 91.0, 91.5)) * (1 - ss(seg(tq, 92.6, 93.1))), lau = tq > 93.4 && tq < 94.6 ? Math.abs(Math.sin((tq - 93.4) * 9)) * 3 : 0;
    const regAt = [-150, HIP - 4 + lau, lerp(pz(7, .55), pz(6, .3), aside)];
    figB(c, { who: 'reg', outfit: 'coat', at: regAt, armR: offer * .85, tilt: .04 + nod + ss(seg(tq, 89.6, 90.2)) * .06 * (1 - ss(seg(tq, 96, 96.6))) });
    if (offer > .5) { const q = wp(regAt), s = rigScale(VW.cam, regAt); c.x.fillStyle = '#d9dee2'; c.x.strokeStyle = '#4a4e5c'; c.x.lineWidth = 2; c.x.beginPath(); c.x.ellipse(q[0] + 186 * s, q[1] - 250 * s, 11, 11, 0, 0, 7); c.x.fill(); c.x.stroke(); }
    const wu = seg(tq, 80.5, 81.9), walking = wu > 0 && wu < 1, bu = seg(tq, 95.0, 95.9), back = bu > 0 && bu < 1;
    const z = walking ? lerp(1060, 925, ss(wu)) : wu <= 0 ? 1060 : lerp(925, 952, ss(bu));
    const slot = [-226, -80, pz(7, .92)], jig = (tq > 83 && tq < 83.7) ? Math.sin(tq * 40) * 2 : 0, th = pulse(tq, [84.2], .3);
    let pose = walking ? walkPose(wu * 2) : back ? walkPose(1 - bu * 2) : POSES.handle, reach = null;
    if (!walking && wu >= 1 && tq < 85.6) reach = [null, tq < 84.0 ? [slot[0], slot[1] + jig, slot[2] + 25 * (1 - seg(tq, 81.9, 82.2))] : [-228, -90 - th * 10, pz(7, 1.05)]];
    const wave = tq >= 92.0 && tq < 93.2;
    if (tq >= 85.6 && !back) pose = { ...POSES.stand, arms: wave ? [[.1, .2], [1.9 + Math.sin((tq - 92) * 18) * .15, 2.7]] : POSES.stand.arms };
    const talk = tq >= 85.8 && tq < 95, look = tq >= 95;
    const ex = look ? { mouth: 'flat', lid: .35 + seg(tq, 96, 99) * .15, look: [-.9, .15], brow: .3 + seg(tq, 96, 99) * .2 } : wave ? { mouth: 'smirk', lid: .3, brow: -.25, look: [-.6, 0] } : tq > 93.2 ? 'laugh' : talk ? 'deadpan' : { mouth: 'flat', lid: .25, look: [-1, .2], brow: .1 };
    fig(c, { who: 'nia', outfit: 'coat', at: [-140, HIP, z], dir: [0, 0, -1], pose: { ...pose, head: { view: talk ? '3q' : 'side', expr: face(t, 'N', ex, 6) } }, reach });
    if (tq > 84.6 && tq < 85.3) { const k = seg(tq, 84.6, 85.3); for (let i = 0; i < 3; i++) { const q = wp([-224, -82 - k * 18, pz(7, .9)]); c.x.fillStyle = '#cfd6da'; c.x.fillRect(q[0] - 4, q[1] + i * 8 * k, 8, 4); } }
  },
  // 14 — 100–107: END; three beeps; the drum winds down
  endInsert(c) {
    const { t } = c;
    screen(c); c.x.fillStyle = '#0b111e'; c.x.fillRect(0, 0, W, H);
    washerBig(c, -36, 128, 4, w4(t));
    if (t >= END_T) amberWash(c, endGlow(t) * .7, 960, 340, 900);
  },
  // 15 — 107–116: she turns from the regular to her machine; the amber finds her face
  turnMCU(c) {
    const { t } = c, tq = on2(t);
    view(c, 'machines', { at: [-230, -40, 760], z: 2.1, blur: true, dim: .2 });
    screen(c); glow(c.e, 160, 300, 260, C.amber, .5 * endGlow(t)); glow(c.x, 160, 520, 600, C.amber, .12 * endGlow(t));
    const turn = ss(seg(tq, 108.0, 108.6)), sag = ss(seg(tq, 110.5, 113.5));
    const ex = turn < .5 ? { mouth: 'smirk', lid: .3, look: [-.6, 0], brow: -.1 } : sag < .5 ? { mouth: 'flat', lid: .35, look: [-.8, .1], brow: .4 } : 'tired';
    lit(c, k => bust(k, { who: 'nia', outfit: 'coat', set: 'room', x: 1000 + turn * 40, y: 470 + sag * 16, s: 1.25, flip: turn < .5 ? 1 : -1, tilt: sag * .05, breath: Math.sin(t * 1.2) * .3, expr: face(t, 'N', ex, 7) }),
      { x: 300, y: 450, r: 1300, a: turn * endGlow(t) });
  },
  // 16 — 116–124: side-on at washer 4, crouched, hand on the handle; she doesn't pull
  handleSide(c) {
    const { t, lt } = c, tq = on2(t);
    view(c, 'row', { at: [-190, -100, 610], z: 1.15 + lt * .002 }); wWorld(c, 4, w4(t));
    const down = ss(seg(tq, 116.3, 117.5)), pose = blendPose(POSES.stand, CROUCH, down);
    const handle = [-228, -124, pz(4, .9)], touch = tq >= 118;
    lit(c, k => fig(c, { k, who: 'nia', outfit: 'coat', at: [-176, lerp(HIP, FL + 56, down), pz(4, .45)], dir: [-1, 0, 0], pose: { ...pose, head: { view: 'side', expr: face(t, 'N', { lid: .5, look: [-.6, .5], mouth: 'flat', brow: .6 }, 8) } }, reach: [null, touch ? handle : null] }),
      { ...toScr(wp([-230, -40, pz(4)])), r: 700, a: endGlow(t) });
  },
  // 17 — 124–133: high and wide; she sits back down in her coat
  highWide(c) {
    const { t, lt } = c, tq = on2(t);
    view(c, 'high', { at: [90, -70, 900], z: 1.12 + lt * .003 }); wWorld(c, 4, w4(t)); glassRain(c, t); benchProps(c, false);
    const u = ss(seg(tq, 124.3, 126.0)), at = [lerp(150, 272, u), lerp(HIP, SEAT, u), lerp(900, 1010, u)];
    const pose = u < 1 ? blendPose(walkPose(seg(tq, 124.3, 126) * 2), POSES.seatedHunch, u) : POSES.seatedHunch;
    fig(c, { who: 'nia', outfit: 'coat', at, dir: u < .5 ? [.5, 0, .8] : [-1, 0, 0], pose: { ...pose, head: { view: 'side', expr: 'tired' } } });
  },
  // 18 — 133–140: the street door; wet trainers come in
  doorInsert(c) {
    const { t } = c, tq = on2(t);
    view(c, 'bench', { at: [180, -150, 1250], z: 2.4, blur: true, dim: .1 }); screen(c);
    const op = ss(seg(t, 133.6, 133.9)) * (1 - ss(seg(t, 136.6, 137.4)));
    if (op > 0) { const g = c.x.createLinearGradient(0, 0, 700, 0); g.addColorStop(0, rgba('#bfeee2', .22 * op)); g.addColorStop(1, rgba('#bfeee2', 0)); c.x.fillStyle = g; c.x.fillRect(0, 0, W, H);
      c.x.save(); c.x.beginPath(); c.x.rect(0, 0, 260, H); c.x.clip(); rain(c.x, t, { n: 160, a: .35 * op, seed: 8 }); c.x.restore(); }
    for (const [i, st] of evs('step_wet').entries()) if (t > st) { const x = 300 + i * 430, a = .22 * clamp(1 - (t - st) / 9); c.x.fillStyle = rgba('#9fd1c6', a); c.x.beginPath(); c.x.ellipse(x, 905 + (i % 2) * 40, 90, 22, 0, 0, 7); c.x.fill(); }
    splashes(c.x, t, { n: 10, y0: 860, y1: 1000, a: .25 * clamp(1 - (t - 136) / 4) });
    const wu = seg(tq, 133.6, 136.4);
    if (wu > 0 && wu < 1) figureSide(c.x, { who: 'sam', outfit: 'coat', set: 'room', x: lerp(-260, 2160, wu), y: 80, s: 1.0, flip: 1, pose: walkPose(wu * 2) });
  },
  // 19 — 140–150: Sam, beanie wet, two teas
  samDoor(c) {
    const { t } = c, tq = on2(t);
    view(c, 'door', { at: [160, 0, 1380], z: 1.9, blur: true, dim: .15 }); screen(c); rain(c.x, t, { n: 400, len: 30, a: .16, seed: 6 }); bokeh(c.x, t, { n: 14, a: .6, seed: 9 });
    const shake = tq > 140.6 && tq < 141.2 ? Math.sin((tq - 140.6) * 40) * .07 : 0, give = ss(seg(tq, 148.6, 149.4));
    bust(c.x, { who: 'sam', outfit: 'coat', set: 'room', x: 860, y: 440, s: 1.25, tilt: shake, arms: 'cup', expr: face(t, 'S', tq < 147 ? 'soft' : { mouth: 'smile', lid: .2, look: [-1, 0] }, 11) });
    cup(c.x, 1180 + give * 520, 760 - give * 60, 1.55, 2.4);
    drawHand(c.x, [1150 + give * 520, 790 - give * 60], -.9, model('room', 'sam'), 2.4 / 1.25, 1.25);
    if (shake) for (let i = 0; i < 12; i++) { const a = hash(i) * 6.28, r = 200 + (tq - 140.6) * 600; c.x.fillStyle = rgba('#bfeee2', .5); c.x.fillRect(860 + Math.cos(a) * r, 320 + Math.sin(a) * r * .6, 4, 9); }
  },
  // 20 — 150–158: Nia, cup in hand; "My favourite." — a small laugh
  niaLaugh(c) {
    const { t } = c, tq = on2(t);
    view(c, 'bench', { at: [290, -10, 1060], z: 2.2, blur: true, dim: .1 }); windowRain(c, t);
    const la = ss(seg(tq, 153.4, 153.8)) * (1 - ss(seg(tq, 156.2, 157))), bounce = la * Math.abs(Math.sin((tq - 153.4) * 9)) * 6;
    bust(c.x, { who: 'nia', outfit: 'coat', set: 'window', x: 1000, y: 470 + bounce, s: 1.25, flip: -1, arms: 'cup', expr: face(t, 'N', la > .3 ? 'laugh' : 'deadpan', 12) });
  },
  // 21 — 158–176: the two of them on the bench; ordinary talk
  benchTwo(c) {
    const { t } = c, tq = on2(t);
    view(c, 'bench', { at: [272, -30, 1085], z: 1.9, blur: true, dim: .08 }); windowRain(c, t);
    const sit = ss(seg(tq, 158, 158.8)), lb = pulse(tq, [168.2], 1.2), lid = pulse(tq, [172], .5);
    bust(c.x, { who: 'sam', outfit: 'coat', set: 'window', x: 640, y: lerp(330, 500, sit) + lb * 5, s: 1.05, arms: 'cupLow', expr: face(t, 'S', lb > .2 ? 'laugh' : 'soft', 13) });
    bust(c.x, { who: 'nia', outfit: 'coat', set: 'window', x: 1300, y: 510 + lb * 5, s: 1.05, flip: -1, arms: 'cup', tilt: -lid * .03, expr: face(t, 'N', lb > .2 ? 'laugh' : tq > 163.6 && tq < 166 ? 'deadpan' : 'neutral', 14) });
  },
  // 22 — 176–186: the cups; the END light pulses in the window glass
  cupsInsert(c) {
    const { t, lt } = c;
    view(c, 'bench', { at: [280, -40, 1085], z: 3.0, blur: true, dim: .15 }); screen(c);
    glow(c.x, 1380, 330, 240, C.amber, .25 * endGlow(t)); glow(c.e, 1380, 330, 160, C.amber, .4 * endGlow(t));
    c.x.fillStyle = '#56627a'; c.x.fillRect(0, 700, W, 70); c.x.fillStyle = '#3a465e'; c.x.fillRect(0, 770, W, 320);
    cup(c.x, 760, 560, 3.2, 3); cup(c.x, 1160, 566, 3.2, 3, .02);
    bigHand(c.x, 1520, 690 - lt * 1.5, Math.PI - .15, 1.5, model('window', 'nia'), .45, { mirror: true });
  },
  // 23 — 186–194: over Sam's shoulder; Nia looks past him at washer 4
  otsSam(c) {
    const { t } = c;
    view(c, 'ots', { at: [100, -60, 900], z: 1.5, blur: true }); wWorld(c, 4, w4(t)); screen(c);
    bust(c.x, { who: 'nia', outfit: 'coat', set: 'room', x: 760, y: 480, s: .95, expr: face(t, 'N', { brow: .7, lid: .35, mouth: 'flat', look: [-1, .1] }, 15) });
    bustBack(c.x, { who: 'sam', x: 1480, y: 520, s: 1.6, set: 'window' });
  },
  // 24 — 194–212: the ask (signature hold)
  signatureCU(c) {
    const { t, lt } = c, tq = on2(t);
    view(c, 'bench', { at: [300, 10, 1010], z: 3.2, blur: true, dim: .2 }); windowRain(c, t, .7);
    const br = pulse(t, [196, 203.6], 1.4), look = ss(seg(tq, 202.4, 204.6)), ask = tq >= 205.4;
    const ex = tq < 198.2 ? 'tired' : tq < 200.4 ? { mouth: 'flat', lid: .5, look: [0, .8], brow: .5 } : !ask && look < .5 ? { lid: .45, look: [0, .6], mouth: 'flat', brow: .55 } :
      { brow: .7, lid: .25, look: [-.6 * look, -.1], mouth: 'closed' };
    lit(c, k => bust(k, { who: 'nia', outfit: 'coat', set: 'room', x: 1010, y: 470 - lt * .6, s: 2.15 + lt * .008, flip: -1, breath: br, expr: face(t, 'N', ex, 16) }),
      { x: 820, y: 640, r: 760, a: endGlow(t) * .8 });
  },
  // 25 — 212–218: Sam — "Yeah. Course."
  samNod(c) {
    const { t } = c, tq = on2(t);
    view(c, 'bench', { at: [272, 0, 1180], z: 3.0, blur: true, dim: .2 }); windowRain(c, t, .5);
    const nod = pulse(tq, [213.1], .5);
    bust(c.x, { who: 'sam', outfit: 'coat', set: 'window', x: 880, y: 470 + nod * 18, s: 1.35, tilt: nod * .06, arms: 'cupLow', expr: face(t, 'S', 'soft', 17) });
  },
  // 26 — 218–224: she opens the door; END goes dark
  latchInsert(c) {
    const { t } = c, tq = on2(t), s = 1.9, ox = 561, oy = 48;
    screen(c); c.x.fillStyle = '#0b111e'; c.x.fillRect(0, 0, W, H);
    washerBig(c, ox, oy, s, w4(t)); amberWash(c, endGlow(t) * .5, 1030, 160, 700);
    const m = model('room', 'nia'), hd = [ox + 380 * s, oy + 330 * s];
    let hp = tq < 218.6 ? [lerp(2000, hd[0] + 20, ss(seg(tq, 218, 218.6))), hd[1] + 40] : tq < 219.8 ? [hd[0] + 20 - ss(seg(tq, 219.3, 219.8)) * 140, hd[1]] : null;
    if (tq >= 220.6) { const u = ss(seg(tq, 220.6, 221.6)), v = ss(seg(tq, 222.2, 223.4)); hp = [lerp(1900, ox + 230 * s, u) + v * 900, lerp(700, oy + 360 * s, u) - v * 300]; }
    if (hp) {
      cel(c.x, tube([[2100, hp[1] + 260], [1800, hp[1] + 140], [hp[0] + 175, hp[1] + 20]], [150, 130, 110]), m.coat, { lx: 5, ly: -6, lw: 2.4 });
      if (tq >= 222.2) cel(c.x, P(`M${hp[0] - 120},${hp[1] - 30} C${hp[0] - 60},${hp[1] - 120} ${hp[0] + 80},${hp[1] - 90} ${hp[0] + 120},${hp[1]} C${hp[0] + 60},${hp[1] + 160} ${hp[0] - 80},${hp[1] + 200} ${hp[0] - 140},${hp[1] + 90} Z`), { f: C.shirt, s: C.shirtSh, l: C.shirtLn }, { lx: 5, ly: -5, lw: 3 });
      bigHand(c.x, hp[0] + 170, hp[1] + 20, Math.PI, 1.45, m, tq < 218.6 ? .2 : .65, { mirror: true });
    }
  },
  // 27 — 224–242: the fold, together
  foldTable(c) {
    const { t } = c, tq = on2(t);
    view(c, 'counter', { at: [150, -30, 575], z: 1.25 });
    const NZ = 645, SZ = 505, X = 140, mid = (NZ + SZ) / 2;
    const snap = tq >= 225 ? Math.exp(-(tq - 225) * 3) * Math.sin((tq - 225) * 22) : 0, f = ss(seg(tq, 228.4, 228.9)) * .5 + ss(seg(tq, 231.8, 232.3)) * .5, half = ss(seg(tq, 238.4, 239.2));
    const sy = -20 - half * 25, sc = rigScale(VW.cam, [X, sy, mid]) * 1.75 * (1 - half * .15), cpt = wp([X, sy, mid]);
    const hw = 180 * sc * (tq < 225 ? .65 : 1), L = [cpt[0] - hw, cpt[1]], R = [cpt[0] + hw, cpt[1]];
    const laugh = pulse(tq, [236.8], 1.6) > .2;
    fig(c, { who: 'sam', outfit: 'coat', at: [X, HIP, SZ], dir: [0, 0, 1], pose: { ...POSES.fold, head: { view: 'side', expr: face(t, 'S', laugh ? 'laugh' : tq > 232.6 && tq < 235 ? { mouth: 'smile', look: [-.3, .6], lid: .3 } : 'soft', 18) } }, reach: [[R[0] + 10, R[1] + 8], [R[0], R[1]]] });
    shirtHeld(c.x, cpt[0], cpt[1], sc, snap * .6, f);
    fig(c, { who: 'nia', outfit: 'coat', at: [X, HIP, NZ], dir: [0, 0, -1], pose: { ...POSES.fold, head: { view: 'side', expr: face(t, 'N', laugh ? 'laugh' : tq > 235.4 ? 'deadpan' : { mouth: 'flat', lid: .3, look: [-.5, .7] }, 19) } }, reach: [[L[0] - 10, L[1] + 8], [L[0], L[1]]] });
  },
  // 28 — 242–252: the folded square, NIA badge, her palm smooths it
  foldedTop(c) {
    const { t } = c, tq = on2(t); screen(c);
    c.x.fillStyle = '#b8c4ce'; c.x.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { c.x.fillStyle = rgba('#8c9aa8', .12); c.x.fillRect(0, i * 28 + 6, W, 2); }
    const g = c.x.createRadialGradient(960, 500, 200, 960, 540, 1200); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,14,26,.55)'); c.x.fillStyle = g; c.x.fillRect(0, 0, W, H);
    shirtFlat(c.x, 960, 600, 1.6, 'room', 3, -.04);
    const m = model('room', 'nia'), sm = tq < 245.2 ? seg(tq, 244, 244.9) : seg(tq, 245.2, 246.1), hx = tq < 244 ? 1600 : tq < 246.2 ? lerp(760, 1180, ss(sm)) : lerp(1180, 1600, ss(seg(tq, 246.6, 247.4)));
    if (hx < 1590) { cel(c.x, tube([[2100, 1300], [1700, 1000], [hx + 150, 560]], [180, 150, 130]), m.coat, { lx: 5, ly: -6, lw: 2.4 }); bigHand(c.x, hx + 150, 560, -2.5, 1.7, m, .05, { thumb: .7 }); }
  },
  // 29 — 252–260: breath out, a small smile
  smileCU(c) {
    const { t } = c, tq = on2(t);
    view(c, 'counter', { at: [200, 0, 650], z: 2.8, blur: true, dim: .15 });
    screen(c);
    const out = pulse(t, [252.6], 2.2), sm = ss(seg(tq, 254.4, 255.2));
    bust(c.x, { who: 'nia', outfit: 'coat', set: 'room', x: 960, y: 470 + out * 10, s: 2.1, flip: -1, breath: -out, expr: face(t, 'N', sm > .5 ? { mouth: 'smile', lid: .3, brow: 0, look: [-.3, .1] } : { lid: .45, look: [0, .6], mouth: 'flat', brow: .3 }, 20) });
  },
  // 30 — 260–272: she starts the apron herself
  nextItem(c) {
    const { t } = c, tq = on2(t);
    view(c, 'counter', { at: [160, -40, 680], z: 1.3 });
    const bz = lerp(470, 520, ss(seg(tq, 261, 261.5))), bp = wp([255, COUNTER.y, bz]), bs = rigScale(VW.cam, [255, COUNTER.y, bz]) * .9;
    basket(c.x, bp[0], bp[1], bs, 1);
    const sq = wp([250, COUNTER.y + 2, 720]); shirtFlat(c.x, sq[0], sq[1], rigScale(VW.cam, [250, COUNTER.y, 720]) * .9, 'room', 3, -.1);
    const lift = ss(seg(tq, 264, 264.8)), snap = tq >= 266.5 ? Math.exp(-(tq - 266.5) * 3) * Math.sin((tq - 266.5) * 20) : 0, fold = ss(seg(tq, 270, 270.8));
    const ap = wp([150, lerp(COUNTER.y + 10, -10, lift) - fold * 30, lerp(bz, 590, lift)]), as = rigScale(VW.cam, [150, -10, 590]) * 1.3;
    const turn = tq >= 262.6 && tq < 264.4;
    fig(c, { who: 'sam', outfit: 'coat', at: [120, HIP, 820], dir: [0, 0, -1], pose: { ...POSES.stand, arms: [[.2, .9], [.5, 1.9]], head: { view: '3q', expr: face(t, 'S', 'soft', 21) } }, prop2: (k, hd) => cup(k, hd[0] + 10, hd[1] - 50, 1.3, 2.4) });
    if (lift > 0) apron(c.x, ap[0], ap[1], as, clamp(.2 + lift * .8 - fold * .5), snap * .2);
    const reach = lift > 0 ? [[ap[0] - 100 * as, ap[1]], [ap[0] + 100 * as, ap[1]]] : tq >= 261 ? [null, [250, COUNTER.y + 20, bz + 40]] : null;
    fig(c, { who: 'nia', outfit: 'coat', at: [140, HIP, 660], dir: [0, 0, -1], flip: turn ? -1 : undefined, pose: { ...POSES.fold, head: { view: turn ? '3q' : 'side', expr: face(t, 'N', turn ? 'deadpan' : { mouth: 'closed', lid: .25, look: [-.5, .6] }, 22) } }, reach: turn ? null : reach });
  },
  // 31 — 272–288: the room at rest
  roomRest(c) {
    const { t } = c;
    view(c, 'high', { at: [100, -70, 820], z: 1.12 + (t - 272) * .004 }); wWorld(c, 4, w4(t)); wWorld(c, 7, w7(t)); glassRain(c, t);
    const bq = wp([255, COUNTER.y, 520]); basket(c.x, bq[0], bq[1], rigScale(VW.cam, [255, COUNTER.y, 520]) * .9, .6);
    fig(c, { who: 'sam', outfit: 'coat', at: [130, HIP, 860], dir: [0, 0, -1], pose: { ...POSES.stand, arms: [[.2, .9], [.5, 1.9]], head: { view: 'side', expr: 'soft' } }, prop2: (k, hd) => cup(k, hd[0] + 10, hd[1] - 50, 1.3, 2.4) });
    fig(c, { who: 'nia', outfit: 'coat', at: [150, HIP, 640], dir: [1, 0, -.2], pose: { ...POSES.fold, lean: .06 + Math.sin(on2(t) * .8) * .03, head: { view: 'side', expr: 'neutral' } } });
  },
  // 32 — 288–300: echo of the first frame; the washer idle and dark; credit; cut
  echoDisplay(c) {
    const { t } = c;
    screen(c); c.x.fillStyle = '#0b111e'; c.x.fillRect(0, 0, W, H);
    washerBig(c, 15, 153, 3.6, w4(t));
    c.x.fillStyle = rgba('#e8fff8', .05); c.x.fillRect(0, 0, W, H);
    const a = ss(seg(t, 291, 291.8));
    if (a > 0) {
      const g = c.x.createLinearGradient(0, 760, 0, 1080); g.addColorStop(0, 'rgba(5,8,14,0)'); g.addColorStop(.4, rgba('#05080e', .85 * a)); g.addColorStop(1, rgba('#05080e', .92 * a)); c.x.fillStyle = g; c.x.fillRect(0, 760, W, 320);
      c.x.textAlign = 'center'; c.x.fillStyle = rgba('#f4ecd0', a); c.x.font = '600 64px "Barlow SC"'; c.x.fillText('ONE LOAD', 960, 920);
      c.x.font = '500 32px "Barlow SC"'; c.x.fillStyle = rgba('#bfeee2', a * .9); c.x.fillText('Written, drawn and scored in code  ·  Voices: Kokoro TTS', 960, 975);
    }
  },
};
