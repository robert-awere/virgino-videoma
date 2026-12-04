// Staging for every shot. Each scene(c) draws colour to c.x and emissive to c.e (half-res), world coords via cam().
import { clamp, lerp, seg, ss, eio, eo, hash } from '/core/lib.js';
import { head, bust, figureSide, seatedBack, POSES, walkPose, phone, drawHand } from './mika.js';
import { model, C, rgba, mix } from './pal.js';
import { cel, P, tube } from './cel.js';
import { rain, splashes, glassDrops, band, bokeh } from './fx.js';
import { SCREENS } from './phoneui.js';
import { glow, mk, sign } from './plates.js';
import { LINES, SFX, boardAt } from '../timeline.js';

export let PL = null; export const setPlates = p => { PL = p; };
const W = 1920, H = 1080;
const on2 = t => Math.floor(t * 12) / 12, on3 = t => Math.floor(t * 8) / 8;
export function cam(c, cx, cy, z = 1, rot = 0) {
  for (const [k, s] of [[c.x, 1], [c.e, .5]]) { k.setTransform(1, 0, 0, 1, 0, 0); k.scale(s, s); k.translate(W / 2, H / 2); k.rotate(rot); k.scale(z, z); k.translate(-cx, -cy); }
}
const plate = (c, p, blur) => { c.x.drawImage(blur ? p.cb : p.c, 0, 0); c.e.drawImage(blur ? p.eb : p.e, 0, 0); };
const stamp = (c, fn) => { c.e.save(); c.e.filter = 'brightness(0)'; fn(c.e); c.e.restore(); };
const both = (c, fn) => { fn(c.x); stamp(c, fn); };
const screenSpace = k => { const z = k.canvas.width === 960 ? .5 : 1; k.setTransform(z, 0, 0, z, 0, 0); };
const shade = (k, col, a) => { k.save(); k.setTransform(1, 0, 0, 1, 0, 0); k.fillStyle = rgba(col, a); k.fillRect(0, 0, W, H); k.restore(); };

// ---- voice-driven helpers ----
export let VDUR = {}; export const setVdur = d => { VDUR = d; };
const lineAt = (t, who = 'M') => LINES.find(L => L.who === who && !L.fx && t >= L.t && t < L.t + (VDUR[L.id] || 1));
const evs = type => SFX.filter(s => s.type === type).map(s => s.t);
function mouthAt(t, rest = 'closed') {
  const L = lineAt(t); if (!L) return rest;
  const k = Math.floor(on3(t - L.t) * 8), shapes = ['small', 'open', 'small', 'closed', 'open', 'o', 'small'];
  return shapes[Math.floor(hash(k * 3.3 + L.t) * shapes.length)];
}
function blink(t, seed = 1, per = 3.7) { const k = Math.floor((t + hash(seed) * per) / per), ph = (t + hash(seed) * per) - k * per, off = hash(k * 1.7 + seed) * 1.2;
  const d = ph - off; return d > 0 && d < .125 ? 1 : (d > -.0625 && d < .1875 && !(d > 0 && d < .125)) ? .5 : 0; }
const keys = (t, ks) => { let v = ks[0][1]; for (const [a, b] of ks) if (t >= a) v = b; return v; };   // held drawings
const tween = (t, ks) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) { const [a, va] = ks[i - 1], [b, vb] = ks[i]; const u = eio((t - a) / (b - a)); return Array.isArray(va) ? va.map((v, j) => v + (vb[j] - v) * u) : va + (vb - va) * u; } return ks[ks.length - 1][1]; };
const amp = (t, live) => Array.from({ length: 34 }, (_, i) => live ? .15 + hash(Math.floor(t * 12) * 31 + i) * .85 * (.5 + .5 * Math.sin(i * .5 + t * 3)) : .04 + hash(i * 7) * .05);

// ---- phone insert: big phone + hand ----
function bigPhone(c, o) {
  const m = model(o.set || 'phone');
  const draw = (k, em) => {
    k.save(); k.translate(o.x, o.y); k.rotate(o.rot || 0); k.scale(o.s, o.s);
    // fingers behind left edge
    if (!em) for (let i = 0; i < 3; i++) cel(k, tube([[-330, -40 + i * 150], [-286, -20 + i * 150]], [70, 64]), m.skin, { lx: 4, ly: -4, lw: 3 / o.s });
    phone(k, { x: 0, y: 0, w: 560, h: 1120, screen: em ? '#000' : '#05080a', lw: 4, draw: em ? null : (q, w, h) => SCREENS[o.screen](q, w, h, o.st || {}) });
    if (!em) { // palm + thumb
      cel(k, P('M-300,420 C-200,620 140,640 300,470 L320,700 L-320,700 Z'), m.skin, { lx: 4, ly: -6, lw: 3 / o.s });
      const tp = o.thumb || [200, 520];
      cel(k, tube([[300, 560], [250, 520], [tp[0], tp[1]]], [110, 90, 74]), m.skin, { lx: 4, ly: -6, lw: 3 / o.s, rim: null });
      k.fillStyle = rgba('#ffffff', .25); k.beginPath(); k.ellipse(tp[0] - 6, tp[1] - 12, 16, 10, -.5, 0, 7); k.fill();
    }
    k.restore();
  };
  draw(c.x, false);
  // emissive: the screen itself glows
  c.e.save(); c.e.translate(o.x, o.y); c.e.rotate(o.rot || 0); c.e.scale(o.s, o.s); c.e.fillStyle = rgba('#5fa39c', .35); c.e.fillRect(-240, -500, 480, 1000); c.e.restore();
}
const phoneBg = (c, t, k = .55) => { plate(c, PL.out, true); bokeh(c.x, t, { n: 26 }); shade(c.x, C.ink, k); };

// ---- board text (dot-matrix) ----
function boardText(k, x, y, w, h, l1, l2, a = 1) {
  k.save(); k.fillStyle = '#04070d'; k.fillRect(x - w / 2, y - h / 2, w, h);
  k.fillStyle = rgba('#bfffe9', a); k.font = `600 ${h * .3}px "Barlow SC"`; k.textAlign = 'center'; k.textBaseline = 'middle';
  k.fillText(l1, x, y - h * .2); k.font = `600 ${h * .36}px "Barlow SC"`; k.fillText(l2, x, y + h * .2);
  k.fillStyle = 'rgba(0,0,0,.35)'; for (let yy = y - h / 2; yy < y + h / 2; yy += 4) k.fillRect(x - w / 2, yy, w, 1.5); k.restore();
}

// ---- Mika small in the shelter (wide) ----
function mikaWide(c, t, mode) {
  const set = 'shelter', X = 850, Y = 690, s = .165;
  const pose = { ...POSES.seated, head: { view: '3q', expr: { lid: .4, look: [0, 1], mouth: 'closed' }, tilt: .12 } };
  if (mode === 'mouth') { pose.arms = [[.35, 1.0], [.55, 2.4]]; pose.head.tilt = .02; }
  if (mode === 'ear') { pose.arms = [[.35, 1.0], [.4, 2.8]]; pose.head.tilt = -.05; pose.head.expr = { lid: .35, look: [.2, .3] }; }
  const ph = mode === 'ear' ? null : (k, hp) => phone(k, { x: hp[0] + 20, y: hp[1] - 10, w: 60, h: 110, rot: -.6, screen: '#9fd1c6', lw: 3 });
  both(c, k => figureSide(k, { x: X, y: Y, s, flip: -1, pose, set, lw: 2.2, prop2: k === c.x ? ph : null }));
  if (mode === 'ear') phone(c.x, { x: X - 12, y: Y - 108, w: 6, h: 26, rot: .2, screen: null, lw: 1 });
  // phone glow on face / emissive dot
  if (mode !== 'ear') { const gx = X - 40, gy = Y - 60 - (mode === 'mouth' ? 40 : 0); glow(c.x, gx, gy, 40, '#9fd1c6', .35); c.e.save(); c.e.globalCompositeOperation = 'lighter'; glow(c.e, gx, gy, 26, '#9fd1c6', .6); c.e.restore(); }
}

// ================= SCENES =================
export const SCN = {
  black(c) { screenSpace(c.x); c.x.fillStyle = '#000'; c.x.fillRect(0, 0, W, H); },

  hookPhone(c) {
    const lt = c.lt, t = c.t; cam(c, W / 2, H / 2, 1 + lt * .02); screenSpace(c.x); screenSpace(c.e); phoneBg(c, t);
    rain(c.x, t, { n: 260, a: .12, len: 30 });
    const rec = t < 1.75, del = t >= 2.42;
    const thumb = tween(t, [[0, [230, 600]], [1.8, [230, 600]], [2.2, [-180, 440]], [2.6, [-160, 470]], [3.5, [120, 560]]]);
    cam(c, W / 2, H / 2, 1 + lt * .02);
    bigPhone(c, { x: 1000, y: 500, s: .8, rot: -.05, screen: 'record', thumb: on2(t) === on2(t) ? thumb : thumb, st: { take: 3, rec, timer: rec ? '0:0' + Math.floor(t + 1) : '0:01', amp: amp(t, rec && t > .3), trashHot: t > 2.1 && t < 2.6, banner: del ? 'Deleted' : '', clock: '00:07', pct: 2 } });
    screenSpace(c.x); glassDrops(c.x, t, { n: 40, a: .7 });
  },

  shelterWide(c) {
    const lt = c.lt, t = c.t, id = c.sh.id, Pp = PL.shelterWide;
    const z = id === 32 ? 1 + lt * .004 : 1, cx = 1056 + (id === 2 ? lt * 2 : 0);
    cam(c, cx, 594, z); plate(c, Pp);
    const [bx, by] = Pp.board; boardText(c.x, bx, by, 130, 64, 'HARBOUR LINE', boardAt(t)); c.e.fillStyle = rgba('#bfffe9', .5); c.e.fillRect(bx - 60, by - 28, 120, 56);
    mikaWide(c, t, id === 32 ? 'ear' : (id === 25 && t < 163.6) || (id === 2 && false) ? 'mouth' : 'lap');
    if (id === 32) { // tram arrives from the left, washing the shelter in light
      const a = ss(seg(t, 285.5, 293.5));
      c.x.save(); c.x.globalCompositeOperation = 'screen'; glow(c.x, -200 + a * 520, 700, 420 + a * 500, '#dffcf4', .55 * a); c.x.restore();
      c.e.save(); c.e.globalCompositeOperation = 'lighter'; glow(c.e, -200 + a * 520, 700, 300 + a * 400, '#e8fff8', .7 * a); c.e.restore();
      const fx = -420 + ss(seg(t, 288, 294)) * 560; c.x.fillStyle = '#0a1020'; c.x.fillRect(fx, 520, 400, 300);
      for (let i = 0; i < 3; i++) { c.x.fillStyle = rgba('#bfeee2', .85); c.x.fillRect(fx + 30 + i * 120, 560, 90, 90); c.e.fillStyle = rgba('#bfeee2', .6); c.e.fillRect(fx + 30 + i * 120, 560, 90, 90); }
    }
    screenSpace(c.x); rain(c.x, t, { n: 700, a: .2, len: 34, seed: 2 }); rain(c.x, t, { n: 160, a: .3, len: 70, w: 2.2, speed: 2600, seed: 3 });
    splashes(c.x, t, { y0: 800, y1: 1080, n: 70 });
  },

  chatInsert(c) {
    const lt = c.lt, t = c.t, z = 1 + ss(seg(lt, .6, 5.2)) * .55;
    screenSpace(c.x); screenSpace(c.e); phoneBg(c, t, .65);
    cam(c, lerp(960, 1170, ss(seg(lt, .6, 5.2))), lerp(540, 260, ss(seg(lt, .6, 5.2))), z);
    const blinkB = t > 12.6 ? (Math.floor(t * 2) % 2 ? .35 : 1) : 1;
    bigPhone(c, { x: 960, y: 640, s: .92, rot: 0, screen: 'chat', thumb: [330, 640], st: { pct: 2, blink: blinkB, toast: clamp((t - 12.6) * 4) * (t < 15.2 ? 1 : 0), clock: '00:06' } });
    if (t > 12.6) { c.e.save(); c.e.globalCompositeOperation = 'lighter'; glow(c.e, 1190, 238, 40, C.amber, .8 * blinkB); c.e.restore(); }
  },

  title(c) {
    const t = c.t; screenSpace(c.x); screenSpace(c.e); c.x.fillStyle = '#05070f'; c.x.fillRect(0, 0, W, H);
    rain(c.x, t, { n: 300, a: .08, len: 40 });
    const f = on2(t) < 15.75 ? (Math.floor(t * 12) % 2 ? .55 : .12) : on2(t) < 16.0 ? (Math.floor(t * 12) % 3 ? 1 : .4) : 1;
    if (f > 0) {
      const g = c.x.createLinearGradient(0, 380, 0, 700); g.addColorStop(0, '#ffe7b0'); g.addColorStop(.47, '#fff6e0'); g.addColorStop(.5, '#ffb347'); g.addColorStop(.8, '#c97a1e'); g.addColorStop(1, '#5a2e10');
      c.x.save(); c.x.globalAlpha = f; c.x.font = 'italic 900 320px "Barlow SC"'; c.x.textAlign = 'center'; c.x.textBaseline = 'middle';
      c.x.lineWidth = 16; c.x.strokeStyle = '#1a0e06'; c.x.strokeText('2%', 960, 540); c.x.fillStyle = g; c.x.fillText('2%', 960, 540); c.x.restore();
      c.e.save(); c.e.globalAlpha = f * .9; c.e.font = 'italic 900 320px "Barlow SC"'; c.e.textAlign = 'center'; c.e.textBaseline = 'middle'; c.e.fillStyle = C.amber; c.e.fillText('2%', 960, 540); c.e.restore();
      // a single star glint
      const gp = seg(t, 16.6, 17.4); if (gp > 0 && gp < 1) { c.x.save(); c.x.globalCompositeOperation = 'lighter'; const a = Math.sin(gp * Math.PI); c.x.strokeStyle = rgba('#fff6e0', a); c.x.lineWidth = 3; c.x.beginPath(); c.x.moveTo(1090 - 60 * a, 430); c.x.lineTo(1090 + 60 * a, 430); c.x.moveTo(1090, 430 - 60 * a); c.x.lineTo(1090, 430 + 60 * a); c.x.stroke(); c.x.restore(); }
    }
  },

  shopWide(c) {
    const lt = c.lt, t = c.t, Pp = PL.shop; cam(c, 1000 + lt * 22, 600, 1.0); plate(c, Pp);
    clock(c.x, Pp.clock, 23, 38 + lt / 60);
    const ph = Math.floor(on2(lt) * 1.2) % 2;
    both(c, k => figureSide(k, { x: 1290, y: 760, s: .2, set: 'shop', lw: 2, pose: { ...POSES.stand, apron: true, arms: [[.3, .8], [ph ? 1.4 : 1.2, ph ? 1.6 : 1.3]], head: { view: 'side', expr: { lid: .2, look: [.5, .2] } } } }));
    screenSpace(c.x); rain(c.x, t, { n: 90, a: .1, x0: 880, x1: 1480, y0: 360, y1: 660, len: 18 });
  },

  shelfHands(c) {
    const lt = c.lt, t = c.t; screenSpace(c.x); screenSpace(c.e);
    vgrad2(c.x, '#3d4862', '#252e44'); cam(c, 1330 + lt * 22, 600, 1.45);
    // shelf with cans (right)
    const cans = evs('can'), done = cans.filter(x => x <= t).length;
    for (let r = 0; r < 3; r++) { c.x.fillStyle = '#56627e'; c.x.fillRect(1050, 300 + r * 260, 900, 16);
      for (let i = 0; i < 9; i++) { const cx = 1110 + i * 92, cy = 300 + r * 260, facing = r === 1 ? (i < done + 1 ? 1 : 0) : 1; canDraw(c.x, cx, cy, facing, i + r * 9); } }
    const i = Math.min(8, done), tx = 1110 + i * 92 - 30, ty = 300 + 260 - 70;
    const ph = on2(t) - (cans[done - 1] ?? 0) < .12, m = model('shop');
    // forearm in from the left, hand on the can it is turning label-out
    const hx = tx + (ph ? 8 : 0), hy = ty + (ph ? -6 : 0);
    cel(c.x, tube([[700, 1180], [880, 820], [hx - 50, hy + 40]], [150, 130, 110]), m.parka, { lx: 6, ly: -6, lw: 3, rim: m.rim });
    drawHand(c.x, [hx - 30, hy + 10], 2.2 + (ph ? .2 : 0), m, 3 / 1.4, 1.4, [6, -6]);
    // second hand steadying the row
    cel(c.x, tube([[420, 1180], [700, 900], [tx - 200, ty + 60]], [150, 130, 110]), { ...m.parka, f: m.parka.s }, { lx: 6, ly: -6, lw: 3, rim: null });
    drawHand(c.x, [tx - 180, ty + 30], 2.0, m, 3 / 1.4, 1.4, [6, -6]);
  },

  till(c) {
    const lt = c.lt, t = c.t; screenSpace(c.x); screenSpace(c.e); vgrad2(c.x, '#2c3346', '#1a2032');
    // drawer
    c.x.fillStyle = '#1b2030'; c.x.fillRect(260, 380, 1400, 640); for (let i = 0; i < 5; i++) { c.x.fillStyle = '#2a3146'; c.x.fillRect(300 + i * 270, 420, 240, 260); }
    const coins = evs('coin').filter(x => x <= t).length;
    for (let s = 0; s < 4; s++) { const n = 4 + s * 2 + (s === 3 ? coins * 2 : 0); for (let k = 0; k < n; k++) { const x = 420 + s * 270, y = 640 - k * 14; c.x.fillStyle = k % 2 ? '#b8bcc4' : '#9aa0aa'; c.x.beginPath(); c.x.ellipse(x, y, 70, 22, 0, 0, 7); c.x.fill(); c.x.strokeStyle = '#4a4f5c'; c.x.lineWidth = 2; c.x.stroke(); } }
    // display
    c.x.fillStyle = '#0a1214'; c.x.fillRect(1240, 120, 520, 200); c.x.fillStyle = '#9fffe0'; c.x.font = '600 84px "Barlow SC"'; c.x.textAlign = 'center'; c.x.fillText(t > 33.0 ? 'DIFF 0.00' : 'COUNT', 1500, 250);
    c.e.fillStyle = rgba('#7fe0d0', .6); c.e.fillRect(1250, 130, 500, 180);
    // receipt
    const r = ss(seg(t, 33.4, 34.6)) * 300; c.x.fillStyle = '#ecebe4'; c.x.fillRect(1380, 320, 220, r); c.x.fillStyle = '#8a8a84'; for (let k = 0; k < r / 30; k++) c.x.fillRect(1400, 340 + k * 30, 120 + hash(k) * 60, 6);
    // hand placing coins
    const m = model('shop'), hx = 1230 + Math.sin(on2(lt) * 9) * 20, hy = 520 - (evs('coin').some(x => t > x && t < x + .2) ? 30 : 0);
    if (t < 33.2) { cel(c.x, tube([[1560, 1160], [1380, 860], [hx + 40, hy + 60]], [150, 130, 110]), m.parka, { lx: 6, ly: -6, lw: 3, rim: m.rim }); drawHand(c.x, [hx, hy], 2.4, m, 3 / 1.5, 1.5, [6, -6]); }
  },

  counterMCU(c) {
    const lt = c.lt, t = c.t; cam(c, 960, 540, 1 + lt * .01); screenSpace(c.x); screenSpace(c.e);
    c.x.drawImage(PL.shopB, -300, -200, 2208 * 1.1, 1242 * 1.1); c.e.drawImage(PL.shopBE, -150, -100, 1104 * 1.1, 621 * 1.1);
    cam(c, 960, 540, 1 + lt * .01);
    const nod = tween(t, [[35, 0], [36.4, 0], [36.8, .1], [37.3, -.02], [37.6, 0]]);
    const ex = t > 36.8 && t < 38.6 ? { mouth: 'smile', lid: .35, brow: -.2 } : { mouth: 'closed', lid: .3 + blink(t, 3) * .7, look: [.3, .7] };
    both(c, k => bust(k, { x: 880, y: 430, s: 1.5, set: 'shopWarm', apron: true, tilt: nod, expr: ex, light: [7, -5], lw: 3.4 }));
  },

  chimeGag(c) {
    const lt = c.lt, t = c.t, Pp = PL.counter; cam(c, 1056, 594, 1); plate(c, Pp);
    const ch = t > 39.6 && t < 41.0; if (ch) { c.e.fillStyle = '#ff9a8a'; c.e.fillRect(Pp.sensor[0] - 8, Pp.sensor[1] - 8, 16, 16); glow(c.x, Pp.sensor[0], Pp.sensor[1], 30, '#ff9a8a', .6); }
    // rain gust beyond the glass
    screenSpace(c.x); rain(c.x, t, { n: 160, a: .16, x0: 700, x1: 1900, y0: 120, y1: 760, wind: t > 39.4 && t < 41 ? .6 : .2, len: 30 });
    cam(c, 1056, 594, 1);
    const glance = t > 44.6 && t < 45.6;
    both(c, k => bust(k, { x: 420, y: 520, s: 1.55, set: 'shop', apron: true, tilt: .2, expr: { mouth: mouthAt(t), lid: glance ? .2 : .45 + blink(t, 5) * .55, look: glance ? [.9, -.2] : [.4, .9], brow: t > 41 && t < 45 ? -.1 : 0 }, light: [6, -6], lw: 3.4 }));
  },

  mopping(c) {
    const lt = c.lt, t = c.t; cam(c, 1000 + Math.sin(lt * .5) * 60, 760, 1.05); plate(c, PL.shopFloor);
    const mops = evs('mop'); let sw = 0; for (const m of mops) { const p = seg(t, m, m + 1.6); if (p > 0 && p < 1) sw = Math.sin(p * Math.PI * 2) * .8; }
    const s2 = Math.round(sw * 6) / 6; const hx = 1060 + s2 * 120;
    // bucket
    c.x.fillStyle = '#56627e'; c.x.fillRect(1380, 960, 130, 110); c.x.fillStyle = '#2a3248'; c.x.fillRect(1390, 1070, 20, 14); c.x.fillRect(1480, 1070, 20, 14);
    both(c, k => figureSide(k, { x: 940, y: 690, s: .42, set: 'shop', lw: 2.6, pose: { lean: .18, apron: true, legs: [[-.25, -.1], [.25, .05]], arms: [[.55 + s2 * .2, 1.1], [.75 + s2 * .2, .95]], head: { view: 'side', tilt: .3, expr: { lid: .4, look: [.3, 1] } } },
      prop2: (q, hp) => { q.strokeStyle = '#8a8f9c'; q.lineWidth = 16; q.beginPath(); q.moveTo(hp[0] - 60, hp[1] - 140); q.lineTo(560 + s2 * 260, 820); q.stroke(); q.fillStyle = '#c9c2b0'; q.beginPath(); q.ellipse(560 + s2 * 260, 830, 130, 30, 0, 0, 7); q.fill(); } }));
    // wet sheen trail
    c.x.save(); c.x.globalAlpha = .18; c.x.fillStyle = '#bfeee2'; c.x.beginPath(); c.x.ellipse(1140, 1050, 300, 26, 0, 0, 7); c.x.fill(); c.x.restore();
  },

  phoneCounter(c) {
    const lt = c.lt, t = c.t; screenSpace(c.x); screenSpace(c.e); vgrad2(c.x, '#4a5470', '#2a3248');
    c.x.fillStyle = rgba('#000', .25); c.x.beginPath(); c.x.ellipse(980, 600, 420, 160, -.2, 0, 7); c.x.fill();
    const bz = evs('buzz').some(b => t > b && t < b + .5), j = bz ? (hash(Math.floor(t * 24)) - .5) * 8 : 0;
    cam(c, 960 + j, 540, 1);
    phone(c.x, { x: 980, y: 540, w: 440, h: 880, rot: -.22, screen: '#0a1418', lw: 4, draw: (q, w, h) => { SCREENS.dark(q, w, h);
      if (t > 54.6) { q.fillStyle = '#1d2c33'; q.beginPath(); q.roundRect(w * .06, h * .2, w * .88, w * .4, w * .05); q.fill(); q.fillStyle = C.teal2; q.font = `600 ${w * .09}px "Barlow SC"`; q.textAlign = 'left'; q.fillText('Jo', w * .12, h * .2 + w * .1); q.fillStyle = '#eef8f4'; q.font = `500 ${w * .085}px "Barlow SC"`; q.fillText('you around this week?', w * .1, h * .2 + w * .22); q.fillText('no pressure x', w * .1, h * .2 + w * .32); }
      q.fillStyle = rgba('#e8fff8', .8); q.font = `600 ${w * .2}px "Barlow SC"`; q.textAlign = 'center'; q.fillText('23:51', w / 2, h * .12); } });
    if (t > 54.6) { c.e.save(); c.e.translate(980, 540); c.e.rotate(-.22); c.e.fillStyle = rgba('#9fd1c6', .4); c.e.fillRect(-190, -400, 380, 800); c.e.restore(); }
  },

  screenLitMCU(c) {
    const lt = c.lt, t = c.t, down = t >= 62.2; cam(c, 960, 520, 1 + lt * .012); screenSpace(c.x); screenSpace(c.e);
    c.x.drawImage(PL.shopB, -300, -200, 2208 * 1.1, 1242 * 1.1); shade(c.x, C.ink, .35); cam(c, 960, 520, 1 + lt * .012);
    const set = down ? 'shop' : 'phone', ex = { lid: down ? .35 : .5 + blink(t, 7) * .5, look: [0, .9], brow: down ? .3 : .55, mouth: 'flat' };
    both(c, k => bust(k, { x: 900, y: 420, s: 1.45, set, apron: true, tilt: .16, expr: ex, light: down ? [6, -6] : [2, 8], lw: 3.4, arms: down ? 'none' : 'phoneLow', screen: '#bfeee2',
      draw: (q, w, h) => { q.fillStyle = '#0a1418'; q.fillRect(0, 0, w, h); q.fillStyle = '#1d2c33'; q.fillRect(w * .1, h * .3, w * .8, h * .2); } }));
    if (!down) { c.x.save(); c.x.globalCompositeOperation = 'screen'; glow(c.x, 980, 900, 380, '#9fd1c6', .25); c.x.restore(); c.e.save(); c.e.globalCompositeOperation = 'lighter'; glow(c.e, 980, 900, 200, '#9fd1c6', .5); c.e.restore(); }
  },

  lightsOff(c) {
    const lt = c.lt, t = c.t; cam(c, 700, 640, 1.25);
    const k = evs('lights_off').filter(x => x <= t).length;
    plate(c, PL.shopDark); if (k < 3) { c.x.save(); c.x.globalAlpha = 1 - k / 3; c.x.drawImage(PL.shop.c, 0, 0); c.x.restore(); }
    c.x.fillStyle = '#c9ccd2'; c.x.fillRect(470, 560, 50, 80); c.x.fillStyle = '#5a5f6c'; c.x.fillRect(484, t > 67 ? 600 : 574, 22, 26);
    both(c, q => figureSide(q, { x: 640, y: 760, s: .28, flip: -1, set: k >= 2 ? 'dark' : 'shop', lw: 2.4, pose: { apron: true, ...POSES.stand, arms: [[.1, .2], [t < 67.4 ? 1.9 : 1.3, t < 67.4 ? 2.2 : 1.0]], head: { view: 'side', expr: { lid: .4, look: [.4, .2] } } } }));
  },

  shutter(c) {
    const lt = c.lt, t = c.t, Pp = PL.front; cam(c, 1056, 600, 1); plate(c, Pp);
    const [sx, sy, sw, sh] = Pp.shutter, d = ss(seg(t, 71.4, 74.4)) * sh;
    c.x.fillStyle = '#3a4560'; c.x.fillRect(sx, sy, sw, d); c.x.fillStyle = '#2a3248'; for (let y = sy; y < sy + d; y += 18) c.x.fillRect(sx, y, sw, 4); c.x.fillStyle = '#1b2234'; c.x.fillRect(sx, sy + d - 10, sw, 10);
    c.e.fillStyle = '#000'; c.e.fillRect(sx, sy, sw, d);
    const hy = sy + d; const a = clamp((960 - hy) / 500, 0, 1);
    both(c, q => figureSide(q, { x: 1560, y: 760, s: .26, flip: -1, set: 'street', lw: 2.4, pose: { ...POSES.stand, arms: [[.1, .2], [t < 74.4 ? 2.6 - (1 - a) * 1.4 : .1, t < 74.4 ? 2.8 - (1 - a) * 1.6 : .1]], head: { view: 'side', expr: { lid: .4 } } } }));
    screenSpace(c.x); rain(c.x, t, { n: 700, a: .22, len: 36 }); splashes(c.x, t, { y0: 880, n: 50 });
  },

  walk(c) {
    const lt = c.lt, t = c.t, S = PL.street; screenSpace(c.x); screenSpace(c.e);
    const off = lt * 140; c.x.drawImage(S.far, -200 - off * .25, 0); c.e.drawImage(S.farE, (-200 - off * .25) * .5, 0, S.W * .5, S.H * .5);
    c.x.drawImage(S.mid, -200 - off, 0); c.e.drawImage(S.midE, (-200 - off) * .5, 0, S.W * .5, S.H * .5);
    const wp = walkPose((on2(lt) * .9) % 1);
    both(c, q => figureSide(q, { x: 820, y: 600 + (wp.headDY || 0) * .3, s: .3, set: 'street', lw: 2.6, pose: { ...wp, head: { view: 'side', tilt: .12, expr: { lid: .45 + blink(t, 9) * .5, look: [.4, .6] } } } }));
    // near layer: lamp posts / pillars rushing past
    for (let i = 0; i < 6; i++) { const x = ((i * 700 - off * 2.2) % 4200 + 4200) % 4200 - 300; c.x.fillStyle = '#05080f'; c.x.fillRect(x, 0, 60, H); c.e.fillStyle = '#000'; c.e.fillRect(x * .5, 0, 30, H * .5); }
    rain(c.x, t, { n: 900, a: .22, len: 40, wind: .3 }); splashes(c.x, t, { y0: 880, n: 70 });
  },

  boardLow(c) {
    const lt = c.lt, t = c.t, Pp = PL.low; const cy = lerp(980, 600, ss(seg(lt, .3, 4.2))); cam(c, 1056, cy, 1); plate(c, Pp);
    const [bx, by, bw, bh] = Pp.board; if (t > 88) { boardText(c.x, bx, by, bw - 10, bh - 10, 'HARBOUR LINE · LAST TRAM', boardAt(t)); c.e.fillStyle = rgba('#bfffe9', .55); c.e.fillRect(bx - bw / 2, by - bh / 2, bw, bh); }
    both(c, q => figureSide(q, { x: 560, y: 760, s: .3, flip: -1, set: 'shelter', lw: 2.4, pose: t > 90.4 ? { ...POSES.seated, head: { view: '3q', expr: { lid: .4, look: [0, .6] } } } : { ...POSES.stand, head: { view: 'side', expr: { lid: .3, look: [-.3, -.4] }, tilt: -.2 } } }));
    screenSpace(c.x); rain(c.x, t, { n: 600, a: .22, len: 40 }); splashes(c.x, t, { y0: 900, n: 60 });
  },

  seatedM(c) {
    const lt = c.lt, t = c.t; cam(c, 960, 540, 1 + lt * .015); screenSpace(c.x); screenSpace(c.e); plate(c, PL.out, true); bokeh(c.x, t, {}); shade(c.x, C.ink, .3);
    cam(c, 960, 540, 1 + lt * .015); glassFrame(c.x);
    const out = t >= 94.0, br = Math.sin(Math.PI * seg(t, 96, 97.8));
    both(c, q => bust(q, { x: 900, y: 440, s: 1.35, set: 'shelter', tilt: .1, breath: br, expr: { lid: (out ? .45 : .3) + blink(t, 11) * .6, look: out ? [0, .9] : [.6, .1], brow: .3, mouth: 'closed' }, light: [5, -7], lw: 3.2, arms: out ? 'phoneLow' : 'none', screen: '#9fd1c6' }));
    screenSpace(c.x); rain(c.x, t, { n: 200, a: .1, len: 30 });
  },

  take1(c) {
    const lt = c.lt, t = c.t; screenSpace(c.x); screenSpace(c.e); phoneBg(c, t); rain(c.x, t, { n: 200, a: .1 }); cam(c, 960, 540, 1);
    const rec = t > 99.6 && t < 107.2, el = Math.max(0, Math.min(t, 107.2) - 99.6);
    bigPhone(c, { x: 1000, y: 580, s: .92, rot: .04, screen: 'record', thumb: rec ? [0, 960] : [200, 600], st: { take: 1, rec, press: rec, timer: '0:0' + Math.floor(el), amp: amp(t, rec && t > 100.6 && t < 106.8), clock: '00:01', pct: 2 } });
  },

  winceCU(c) {
    const lt = c.lt, t = c.t; cam(c, 960, 540, 1); screenSpace(c.x); screenSpace(c.e); plate(c, PL.out, true); bokeh(c.x, t, {}); shade(c.x, C.ink, .4); cam(c, 960, 540, 1);
    const w = t > 114.6 && t < 117.4, ex = w ? { brow: .9, lid: .4, mouth: 'flat', look: [0, .9] } : t >= 117.4 ? { brow: .5, lid: .55, look: [0, 1], mouth: 'closed' } : { brow: .3, lid: .35 + blink(t, 13) * .6, look: [0, .8], mouth: 'closed' };
    both(c, q => bust(q, { x: 860, y: 480, s: 2.2, set: 'phone', tilt: .1, expr: ex, light: [2, 8], lw: 4 }));
    c.x.save(); c.x.globalCompositeOperation = 'screen'; glow(c.x, 1000, 1080, 500, '#9fd1c6', .22); c.x.restore();
  },

  van(c) {
    const lt = c.lt, t = c.t, Pp = PL.low; cam(c, 1056, 640, .95); plate(c, Pp);
    const [bx, by, bw, bh] = Pp.board; boardText(c.x, bx, by, bw - 10, bh - 10, 'HARBOUR LINE · LAST TRAM', boardAt(t)); c.e.fillStyle = rgba('#bfffe9', .55); c.e.fillRect(bx - bw / 2, by - bh / 2, bw, bh);
    both(c, q => figureSide(q, { x: 560, y: 760, s: .3, flip: -1, set: 'shelter', lw: 2.4, pose: { ...POSES.seated, head: { view: '3q', expr: { lid: .45, look: [0, .8] } } } }));
    const vx = lerp(-1200, 2600, seg(t, 119.0, 121.8));
    c.x.fillStyle = '#080c18'; c.x.beginPath(); c.x.roundRect(vx, 640, 900, 420, 30); c.x.fill(); c.x.fillStyle = '#0d1426'; c.x.fillRect(vx + 620, 680, 240, 140);
    glow(c.x, vx + 900, 900, 300, '#e8fff8', .6); c.e.save(); c.e.globalCompositeOperation = 'lighter'; glow(c.e, vx + 900, 900, 220, '#e8fff8', .9); c.e.restore();
    screenSpace(c.x); rain(c.x, t, { n: 700, a: .24, len: 40 });
    const sp = seg(t, 121, 122.2); if (sp > 0 && sp < 1) { c.x.save(); c.x.globalAlpha = (1 - sp) * .5; c.x.fillStyle = '#bfe3e0'; for (let i = 0; i < 40; i++) { c.x.beginPath(); c.x.arc(900 + hash(i) * 700, 1080 - sp * 300 * hash(i * 3), 3 + hash(i * 5) * 6, 0, 7); c.x.fill(); } c.x.restore(); }
  },

  take2(c) {
    const lt = c.lt, t = c.t, rise = seg(t, 128, 140); cam(c, 960, 520, 1 + lt * .01); screenSpace(c.x); screenSpace(c.e); plate(c, PL.out, true); bokeh(c.x, t, { a: 1 + rise * 1.5, n: 34 }); shade(c.x, C.ink, .35 - rise * .15);
    if (t > 131.5 && t < 133) { c.e.save(); c.e.globalCompositeOperation = 'lighter'; glow(c.e, 200, 260, 120, '#c6b4ff', hash(Math.floor(t * 24)) > .5 ? .6 : .1); c.e.restore(); }
    cam(c, 960, 520, 1 + lt * .01); glassFrame(c.x);
    const L = lineAt(t), ex = L ? { mouth: mouthAt(t), lid: .3, look: [.2, .6], brow: .5 } : t < 126.2 ? { mouth: 'closed', lid: .35, look: [.2, .7], brow: .4 } : { mouth: t < 130 ? 'small' : 'closed', lid: .55 + blink(t, 15) * .45, look: [0, 1], brow: .8 };
    both(c, q => bust(q, { x: 900, y: 440, s: 1.5, set: 'shelter', tilt: .08, expr: ex, light: [4, -7], lw: 3.2, arms: 'phoneMouth', screen: '#9fd1c6' }));
    screenSpace(c.x); rain(c.x, t, { n: 220 + rise * 400, a: .1 + rise * .1, len: 30 });
  },

  timer(c) {
    const lt = c.lt, t = c.t; screenSpace(c.x); screenSpace(c.e); phoneBg(c, t); cam(c, 960, 540, 1.05);
    const el = Math.min(t, 144.2) - 125.4, disc = t > 144.4;
    bigPhone(c, { x: 1000, y: 600, s: .92, rot: -.03, screen: 'record', thumb: tween(t, [[140, [0, 980]], [143.8, [0, 980]], [144.2, [-260, 470]], [146, [-200, 560]]]), st: { take: 2, rec: !disc, press: !disc, timer: '0:' + String(Math.floor(el)).padStart(2, '0'), amp: amp(t, false).map(a => a + hash(Math.floor(t * 12)) * .05), banner: disc ? 'Recording discarded' : '', trashHot: t > 144 && t < 144.6, clock: '00:03', pct: 2 } });
  },

  puddle(c) {
    const lt = c.lt, t = c.t; screenSpace(c.x); screenSpace(c.e); vgrad2(c.x, '#141d36', '#0a0f1e');
    // reflection of the board, upside down, wobbling
    const drops = evs('drip'), wob = drops.reduce((a, d) => a + (t > d ? Math.exp(-(t - d) * 2) * Math.sin((t - d) * 18) : 0), 0);
    c.x.save(); c.x.translate(960, 620); c.x.scale(1, -1); c.x.transform(1, 0, wob * .05, 1, 0, 0);
    boardText(c.x, 0, 0, 760, 280, 'HARBOUR LINE · LAST TRAM', boardAt(t), .8); c.x.restore();
    c.e.save(); c.e.globalCompositeOperation = 'lighter'; glow(c.e, 480, 310, 260, '#bfffe9', .3); c.e.restore();
    // puddle edge + shoes at the top
    c.x.fillStyle = rgba('#0a0f1e', .7); c.x.fillRect(0, 0, W, 140); const m = model('street');
    for (const sx of [700, 1060]) cel(c.x, P(`M${sx},-40 C${sx - 20},60 ${sx},130 ${sx + 60},140 L${sx + 220},140 C${sx + 250},120 ${sx + 230},80 ${sx + 190},60 L${sx + 160},-40 Z`), m.shoe, { lx: 4, ly: -6, lw: 3 });
    for (const d of drops) { const p = seg(t, d, d + 1.4); if (p > 0 && p < 1) { c.x.strokeStyle = rgba('#bfe3e0', (1 - p) * .7); c.x.lineWidth = 3; c.x.beginPath(); c.x.ellipse(800 + hash(d) * 400, 560 + hash(d * 3) * 200, p * 260, p * 80, 0, 0, 7); c.x.stroke(); } }
    splashes(c.x, t, { y0: 300, y1: 1080, n: 30, a: .25 });
  },

  headBack(c) {
    const lt = c.lt, t = c.t; cam(c, 960 + lt * 6, 540, 1.02); screenSpace(c.x); screenSpace(c.e); plate(c, PL.out, true); bokeh(c.x, t, { a: 2.2, n: 40 }); shade(c.x, C.ink, .2);
    cam(c, 960 + lt * 6, 540, 1.02);
    c.x.fillStyle = rgba('#bfeee2', .06); c.x.fillRect(200, 0, 900, 1080); c.x.strokeStyle = '#0c1428'; c.x.lineWidth = 18; c.x.strokeRect(200, -20, 900, 1200);
    c.x.fillStyle = '#0d1428'; c.x.fillRect(900, 880, 1100, 40); // bench, empty seat
    const closed = t > 153.2, ex = { lid: closed ? 1 : .6, look: [0, .3], brow: .5, mouth: 'closed' };
    both(c, q => bust(q, { x: 620, y: 470, s: 1.3, flip: -1, set: 'shelter', tilt: closed ? -.2 : -.05, expr: ex, light: [-4, -7], lw: 3 }));
    screenSpace(c.x); rain(c.x, t, { n: 500, a: .14, len: 40 }); glassDrops(c.x, t, { n: 30, a: .6, seed: 4 });
  },

  boardInsert(c) {
    const lt = c.lt, t = c.t; cam(c, 960, 540, 1 + lt * .01); screenSpace(c.x); screenSpace(c.e); vgrad2(c.x, '#070b16', '#121a30'); cam(c, 960, 540, 1 + lt * .01);
    boardText(c.x, 900, 460, 1300, 520, 'HARBOUR LINE · LAST TRAM', boardAt(t)); c.e.fillStyle = rgba('#bfffe9', .45); c.e.fillRect(250, 200, 1300, 520);
    // phone in the foreground, out of focus, battery glyph flickering
    { const tmp = PL.layer, tx = tmp.getContext('2d'); tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, 1920, 1080); phone(tx, { x: 1650, y: 980, w: 360, h: 700, rot: -.2, screen: '#0a1418', lw: 4 }); c.x.save(); screenSpace(c.x); c.x.filter = 'blur(12px)'; c.x.drawImage(tmp, 0, 0); c.x.restore(); }
    const f = Math.floor(t * 3) % 2 ? 1 : .3; c.x.save(); c.x.filter = 'blur(4px)'; c.x.fillStyle = rgba(C.amber, f); c.x.fillRect(1700, 700, 70, 30); c.x.restore();
    c.e.save(); c.e.globalCompositeOperation = 'lighter'; glow(c.e, 1735, 715, 60, C.amber, .8 * f); c.e.restore();
  },

  signatureCU(c) {
    const lt = c.lt, t = c.t, z = 1 + ss(lt / 46) * .14;
    cam(c, 960, 520, z); screenSpace(c.x); screenSpace(c.e);
    plate(c, PL.out, true); bokeh(c.x, t, { n: 30, a: .8 }); shade(c.x, C.ink, .45);
    // performance, on threes
    const T = on3(t);
    cam(c, 960, 540, z);
    const look = tween(T, [[176, [0, .9]], [195.6, [0, .9]], [196.4, [.85, -.25]], [201.2, [.85, -.25]], [201.8, [0, .8]], [222, [0, .8]]]);
    let lid = tween(T, [[176, .45], [186, .45], [190, .72], [192, 1], [195.4, 1], [195.6, .6], [195.8, .3], [201.5, .3], [201.8, .38], [210.6, .38], [212, .45], [222, .45]]);
    lid = Math.max(lid, blink(T, 27, 6.1) * (T < 186 || T > 205 ? 1 : 0));
    const brow = tween(T, [[176, .4], [190, .55], [196, .35], [201.8, .65], [211, .75], [222, .6]]);
    const br = Math.sin(Math.PI * seg(t, 200, 201.6)) - .5 * Math.sin(Math.PI * seg(t, 217.5, 219.5));
    const mouth = mouthAt(T, T > 206.4 && T < 208.6 ? 'small' : T > 201.8 ? 'flat' : 'sad');
    const ex = { lid, look, brow, mouth, blush: .5 };
    // character layer (for light bands)
    const L = PL.layer, lx = L.getContext('2d'); lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, W, H); lx.setTransform(c.x.getTransform());
    const drawM = q => bust(q, { x: 880, y: 500, s: 2.35, set: 'phone', tilt: .07, breath: br, expr: ex, light: [2, 9], lw: 3.6 });
    drawM(lx);
    // eye shine after the line
    band(lx, seg(t, 189, 192.5), { col: '#bfeee2', a: .28 }); band(lx, seg(t, 213, 216.2), { col: '#c6b4ff', a: .2 });
    c.x.save(); screenSpace(c.x); c.x.drawImage(L, 0, 0); c.x.restore(); cam(c, 960, 520, z); stamp(c, drawM);
    // phone below: amber edge + screen light upward
    phone(c.x, { x: 1180, y: 1150, w: 300, h: 600, rot: -.12, screen: '#bfeee2', lw: 4 });
    c.x.save(); c.x.globalCompositeOperation = 'screen'; glow(c.x, 1100, 1080, 640, '#9fd1c6', .22); c.x.restore();
    c.e.save(); c.e.globalCompositeOperation = 'lighter'; glow(c.e, 1180, 1100, 220, '#9fd1c6', .5); c.e.restore();
    screenSpace(c.x); const hush = 1 - .7 * ss(seg(t, 185, 188)); rain(c.x, t, { n: Math.round(260 * hush), a: .09, len: 30 });
    glassDrops(c.x, t, { n: 60, a: .9, seed: 9 });
  },

  sendInsert(c) {
    const lt = c.lt, t = c.t; screenSpace(c.x); screenSpace(c.e); phoneBg(c, t, .65); cam(c, 960, 540, 1.02);
    const sent = t >= 222.8;
    if (!sent) bigPhone(c, { x: 1000, y: 600, s: .92, screen: 'record', thumb: [0, 980], st: { take: 4, rec: true, press: true, timer: '0:06', amp: amp(t, false), clock: '00:10', pct: 2 } });
    else bigPhone(c, { x: 1000, y: 600, s: .92, screen: 'chat', thumb: [330, 640], st: { sent: t > 223.6 ? 'Delivered' : 'Sending…', pct: t > 225 ? 1 : 2, clock: '00:10' } });
  },

  waitingBack(c) {
    const lt = c.lt, t = c.t; cam(c, 960, 540, 1); screenSpace(c.x); screenSpace(c.e);
    c.x.drawImage(PL.out.c, -240, -140); c.e.drawImage(PL.out.e, -120, -70, PL.out.W * .5, PL.out.H * .5); shade(c.x, C.ink, .25);
    cam(c, 960, 540, 1); glassFrame(c.x);
    boardText(c.x, 1660, 160, 300, 120, 'LAST TRAM', boardAt(t)); c.e.fillStyle = rgba('#bfffe9', .5); c.e.fillRect(1510, 100, 300, 120);
    c.x.fillStyle = '#0d1428'; c.x.fillRect(-20, 900, 1960, 40);
    const lift = ss(seg(t, 239, 240.5)) - ss(seg(t, 243, 244.5));
    both(c, q => seatedBack(q, { x: 960, y: 1090, s: .76, set: 'shelter', headDY: -lift * 10, tilt: .1 - lift * .1, light: [0, -7] }));
    c.x.save(); c.x.globalCompositeOperation = 'screen'; glow(c.x, 960, 1000, 260, '#9fd1c6', .2); c.x.restore();
    screenSpace(c.x); const ret = ss(seg(t, 234, 246)); rain(c.x, t, { n: Math.round(150 + 500 * ret), a: .08 + .12 * ret, len: 36 });
  },

  callInsert(c) {
    const lt = c.lt, t = c.t; screenSpace(c.x); screenSpace(c.e); vgrad2(c.x, '#1a2440', '#0b1122');
    const vib = evs('vibrate').some(v => t > v && t < v + .9), j = vib ? (hash(Math.floor(t * 24)) - .5) * 10 : 0, up = ss(seg(t, 254.2, 255)) * 700;
    cam(c, 960 + j, 540 + up * .2, 1);
    const m = model('shelter'); cel(c.x, P('M300,1100 C320,900 600,820 900,860 L1500,860 C1700,880 1800,1000 1820,1100 Z'), m.jeans, { lx: 4, ly: -6, lw: 3 });
    bigPhone(c, { x: 960, y: 620 - up, s: .78, rot: -.08, screen: 'calling', set: 'shelter', thumb: [330, 640], st: { lt, pct: 1, clock: '00:11' } });
    c.e.save(); c.e.globalCompositeOperation = 'lighter'; glow(c.e, 960, 460 - up, 300, '#5fa39c', .5); c.e.restore();
  },

  callMCU(c) {
    const lt = c.lt, t = c.t; cam(c, 960, 520, 1 + lt * .004); screenSpace(c.x); screenSpace(c.e); plate(c, PL.out, true); bokeh(c.x, t, { n: 26, a: .9 }); shade(c.x, C.ink, .3);
    cam(c, 960, 520, 1 + lt * .004); glassFrame(c.x);
    const laugh = t > 275.3 && t < 276.1;
    const ex = { mouth: laugh ? 'laugh' : mouthAt(t, t > 276.6 ? 'closed' : 'closed'), lid: laugh ? .45 : .35 + blink(t, 31, 3.2) * .65, look: t > 259 && t < 262 ? [.2, .5] : [.4, .2], brow: t > 272 ? .2 : .55, blush: laugh ? .7 : .4 };
    const br = laugh ? Math.sin(on2(t) * 30) * .4 : 0;
    both(c, q => bust(q, { x: 960, y: 440, s: 1.5, set: 'shelter', tilt: -.04 + (t > 268 ? .04 : 0), breath: br, expr: ex, light: [5, -7], lw: 3.2, arms: 'phoneEar' }));
    screenSpace(c.x); rain(c.x, t, { n: 300, a: .12, len: 30 });
  },
};

function vgrad2(k, a, b) { const g = k.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); k.fillStyle = g; k.fillRect(0, 0, W, H); }
function glassFrame(k) { k.save(); k.strokeStyle = '#0a1122'; k.lineWidth = 22; k.beginPath(); k.moveTo(1500, -40); k.lineTo(1500, 1120); k.stroke(); k.fillStyle = rgba('#bfeee2', .05); k.beginPath(); k.moveTo(1520, 0); k.lineTo(1700, 0); k.lineTo(1520, 500); k.fill(); k.restore(); }
function clock(k, [x, y, r], hh, mm) { k.save(); k.strokeStyle = '#1a2136'; k.lineCap = 'round'; const a = (mm / 60) * Math.PI * 2, b = ((hh % 12) / 12 + mm / 720) * Math.PI * 2;
  k.lineWidth = 3; k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.sin(a) * r * .8, y - Math.cos(a) * r * .8); k.stroke(); k.lineWidth = 4; k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.sin(b) * r * .5, y - Math.cos(b) * r * .5); k.stroke(); k.restore(); }
function canDraw(k, x, y, facing, i) { const h = 110, w = 62; k.fillStyle = '#9aa0aa'; k.fillRect(x - w / 2, y - h, w, h); k.fillStyle = ['#6f9a8c', '#a7695e', '#8a8fb8'][i % 3]; const lx = facing ? 0 : w * .32;
  k.fillRect(x - w / 2 + 6 + lx, y - h + 26, facing ? w - 12 : w * .4, 50); k.fillStyle = '#d8d0bc'; k.fillRect(x - w / 2 + 14 + lx, y - h + 40, facing ? w - 28 : w * .2, 10); k.strokeStyle = '#3a4050'; k.lineWidth = 2; k.strokeRect(x - w / 2, y - h, w, h); }
