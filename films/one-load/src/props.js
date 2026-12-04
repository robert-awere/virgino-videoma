// Props: the front-loading washer and its 14-segment LED readout, the uniform shirt, basket, apron, sticky note.
import { P, cel, stroke, tube } from './cel.js';
import { C, rgba, mix, model } from './pal.js';
import { hash } from '/core/lib.js';

// ---------- 14-segment LED ----------
// segments: a b c d e f g1 g2 h i j k l m (h,j upper diagonals; k,m lower; i,l centre verticals)
const SEGS = {
  '0': 'abcdef', '1': 'bc', '2': 'abg1g2ed', '3': 'abcdg2g1', '4': 'fg1g2bc', '5': 'afg1g2cd', '6': 'afedcg1g2', '7': 'abc', '8': 'abcdefg1g2', '9': 'abcdfg1g2',
  O: 'abcdef', N: 'fehmbc', E: 'adefg1', L: 'def', A: 'abcefg1g2', D: 'abcdil', M: 'febchj', I: 'adil', '-': 'g1g2', ' ': '',
};
const ALL = ['a', 'b', 'c', 'd', 'e', 'f', 'g1', 'g2', 'h', 'i', 'j', 'k', 'l', 'm'];
const parse = s => { const o = []; for (let i = 0; i < s.length; i++) { if (s[i] === 'g') { o.push('g' + s[i + 1]); i++; } else o.push(s[i]); } return o; };
function segLines(w, h) {
  const TL = [0, 0], TR = [w, 0], ML = [0, h / 2], MR = [w, h / 2], BL = [0, h], BR = [w, h], TC = [w / 2, 0], MC = [w / 2, h / 2], BC = [w / 2, h];
  return { a: [TL, TR], b: [TR, MR], c: [MR, BR], d: [BL, BR], e: [ML, BL], f: [TL, ML], g1: [ML, MC], g2: [MC, MR], h: [TL, MC], i: [TC, MC], j: [TR, MC], k: [MC, BL], l: [MC, BC], m: [MC, BR] };
}
// draws text at (x,y) top-left; returns width. o: {w, h, t thickness, col, ghost, skew, lit(i)->0..1 per char}
export function led(k, text, x, y, o = {}) {
  const w = o.w ?? 40, h = o.h ?? 70, th = o.t ?? w * .16, gap = th * .7, pitch = w * 1.55, L = segLines(w, h), sk = o.skew ?? .12;
  k.save(); k.translate(x, y); k.transform(1, 0, -sk, 1, 0, 0); k.lineCap = 'round'; k.lineWidth = th;
  [...text].forEach((ch, i) => {
    const on = new Set(parse(SEGS[ch.toUpperCase()] ?? '')), lit = o.lit ? o.lit(i) : 1;
    for (const s of ALL) {
      const [p, q] = L[s], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), ux = dx / l * gap, uy = dy / l * gap;
      const isOn = on.has(s) && lit > 0;
      if (!isOn && !o.ghost) continue;
      k.strokeStyle = isOn ? rgba(o.col || C.amber, Math.min(1, lit)) : o.ghost; k.beginPath();
      k.moveTo(i * pitch + p[0] + ux, p[1] + uy); k.lineTo(i * pitch + q[0] - ux, q[1] - uy); k.stroke();
    }
  });
  k.restore(); return text.length * pitch;
}

// ---------- the washer (front elevation) ----------
// o: {x,y (top-left), s, num, drum (angle), clothes:'shirt'|'mix'|'empty'|'none', text, sub ('MIN'|''), col, lit 0..1, door 0..1 open,
//     interior 0..1 (drum light), blinkOff, wet, set}
export function washer(k, e, o) {
  const s = o.s ?? 1, W = 420, H = 560;
  k.save(); k.translate(o.x, o.y); k.scale(s, s);
  const dim = o.dim ?? 1, body = mix('#0d1426', C.enamel, .9 * dim), bodySh = mix('#0d1426', C.enamelSh, .9 * dim);
  // body
  cel(k, P(`M10,0 L${W - 10},0 Q${W},0 ${W},10 L${W},${H} L0,${H} L0,10 Q0,0 10,0 Z`), { f: body, s: bodySh, h: mix(body, '#ffffff', .25), l: '#1d2738' }, { lx: -10, ly: 10, lw: 3 / s, hk: .3 });
  // control strip
  k.fillStyle = mix(body, '#0d1426', .18); k.fillRect(14, 14, W - 28, 92);
  k.fillStyle = '#0a0f18'; k.beginPath(); k.roundRect(150, 26, 200, 66, 8); k.fill();       // display glass
  k.strokeStyle = '#2a3446'; k.lineWidth = 3; k.stroke();
  // knob + coin slot
  k.fillStyle = '#b9c6cf'; k.beginPath(); k.arc(76, 58, 26, 0, 7); k.fill(); k.strokeStyle = '#3c4858'; k.stroke(); k.fillStyle = '#7d8c98'; k.fillRect(72, 34, 8, 22);
  k.fillStyle = '#2b3442'; k.fillRect(372, 30, 22, 58); k.fillStyle = '#0a0f18'; k.fillRect(380, 40, 6, 30);
  // number plate
  k.fillStyle = '#26324a'; k.fillRect(20, 120, 56, 40); k.fillStyle = '#dfe8ee'; k.font = '600 30px "Barlow SC"'; k.textAlign = 'center'; k.fillText(String(o.num ?? 4), 48, 150);
  // the door: ring, glass, drum
  const cx = W / 2, cy = 330, R = 150;
  if ((o.door ?? 0) < .5) {
    k.fillStyle = mix('#0d1426', '#9aa8b4', .8 * dim); k.beginPath(); k.arc(cx, cy, R + 26, 0, 7); k.fill();
    k.strokeStyle = '#2a3446'; k.lineWidth = 4; k.stroke();
    k.save(); k.beginPath(); k.arc(cx, cy, R, 0, 7); k.clip();
    k.fillStyle = mix('#05080e', '#33475a', (o.interior ?? .4) * dim); k.fillRect(cx - R, cy - R, R * 2, R * 2);
    // drum holes
    const a = o.drum || 0;
    k.fillStyle = rgba('#000000', .25); for (let i = 0; i < 28; i++) { const r = 60 + (i % 3) * 40, an = a + i * 2.4; k.beginPath(); k.arc(cx + Math.cos(an) * r, cy + Math.sin(an) * r, 5, 0, 7); k.fill(); }
    if (o.clothes && o.clothes !== 'none' && o.clothes !== 'empty') tumble(k, cx, cy, R, a, o.clothes, o.wet ?? 1, dim);
    // water line
    if (o.wet) { k.fillStyle = rgba('#7fb8c8', .18 * o.wet); k.fillRect(cx - R, cy + R * .45 + Math.sin(a * 2) * 6, R * 2, R); }
    // glass sheen
    k.fillStyle = rgba('#e8fff8', .12); k.beginPath(); k.ellipse(cx - 50, cy - 60, 70, 34, -.6, 0, 7); k.fill();
    k.restore();
    k.strokeStyle = rgba('#e8fff8', .5); k.lineWidth = 3; k.beginPath(); k.arc(cx, cy, R - 4, Math.PI * 1.1, Math.PI * 1.5); k.stroke();
    k.fillStyle = '#3c4858'; k.fillRect(cx + R + 8, cy - 30, 18, 60);   // handle
  } else {
    // door swung open toward camera-left: an ellipse, interior visible
    k.fillStyle = '#05080e'; k.beginPath(); k.arc(cx, cy, R + 4, 0, 7); k.fill();
    k.fillStyle = mix('#0a0f18', '#2a3a4e', .6 * dim); k.beginPath(); k.arc(cx, cy, R - 6, 0, 7); k.fill();
    if (o.clothes && o.clothes !== 'empty' && o.clothes !== 'none') { k.save(); k.beginPath(); k.arc(cx, cy, R - 6, 0, 7); k.clip(); tumble(k, cx, cy + 40, R, 0, o.clothes, 0, dim, true); k.restore(); }
    const op = Math.min(1, (o.door - .5) * 2);
    k.save(); k.translate(cx - R - 26, cy); k.scale(Math.max(.15, 1 - op * .8), 1);
    k.fillStyle = mix('#0d1426', '#9aa8b4', .8 * dim); k.beginPath(); k.arc(-(R + 26) * -1 * 0 - (R + 26), 0, R + 26, 0, 7); k.fill();
    k.fillStyle = rgba('#33475a', .7); k.beginPath(); k.arc(-(R + 26), 0, R, 0, 7); k.fill(); k.restore();
  }
  // readout
  const col = o.col || C.amber, lit = o.lit ?? 1;
  if (o.text != null) {
    const tw = (o.text.length) * 22 * 1.55;
    led(k, o.text, 250 - tw / 2 - (o.sub ? 26 : 0), 38, { w: 22, h: 40, t: 5, col, ghost: rgba('#ffffff', .05), lit: () => lit });
    if (o.sub && lit > 0) { k.fillStyle = rgba(col, lit); k.font = '600 18px "Barlow SC"'; k.textAlign = 'left'; k.fillText(o.sub, 300, 80); }
  }
  k.restore();
  // emissive: the readout glows
  if (e && o.text != null && lit > 0) {
    e.save(); e.translate(o.x, o.y); e.scale(s, s);
    const tw = o.text.length * 22 * 1.55;
    led(e, o.text, 250 - tw / 2 - (o.sub ? 26 : 0), 38, { w: 22, h: 40, t: 7, col, lit: () => lit });
    if (o.sub) { e.fillStyle = rgba(col, lit); e.font = '600 18px "Barlow SC"'; e.fillText(o.sub, 300, 80); }
    e.restore();
  }
}
// clothes in the drum: soft blobs that ride the drum up and fall; the cream uniform shirt with its badge
function tumble(k, cx, cy, R, a, kind, wet, dim, still) {
  const items = kind === 'shirt' ? [['#ece6d4', 1, 1], ['#5f6a80', .7, 0], ['#34465a', .6, 0], ['#ece6d4', .5, 0]] : [['#6b6f86', .9, 0], ['#3e5f86', .8, 0], ['#a8b4c0', .7, 0], ['#2c3448', .8, 0]];
  items.forEach(([col, sz, badge], i) => {
    const ph = a * .55 + i * 1.7, lift = still ? .2 : (Math.sin(ph) * .5 + .5), an = Math.PI * .5 + (still ? (i - 1.5) * .5 : Math.sin(ph) * 1.3);
    const r = R * (.42 + .25 * (1 - lift)), x = cx + Math.cos(an) * r * (still ? 1 : .9), y = cy + Math.sin(an) * r * .8 + (still ? 30 : 0);
    k.save(); k.translate(x, y); k.rotate(ph * .7 + i);
    const c = mix('#0a0f18', col, .85 * dim);
    cel(k, P(`M${-70 * sz},${-20 * sz} C${-60 * sz},${-60 * sz} ${30 * sz},${-64 * sz} ${70 * sz},${-30 * sz} C${90 * sz},${0} ${60 * sz},${50 * sz} ${10 * sz},${46 * sz} C${-40 * sz},${60 * sz} ${-90 * sz},${30 * sz} ${-70 * sz},${-20 * sz} Z`),
      { f: c, s: mix(c, '#0d1426', .35), l: mix(c, '#0d1426', .7) }, { lx: 6, ly: -6, lw: 2.5 });
    if (badge) { k.fillStyle = mix('#0a0f18', '#2e5a5e', dim); k.fillRect(-10, -18, 36, 14); k.fillStyle = mix('#0a0f18', '#dff3f0', dim); k.font = '600 11px "Barlow SC"'; k.textAlign = 'center'; k.fillText('NIA', 8, -7); }
    k.restore();
  });
}

// ---------- the uniform shirt ----------
const SH = { f: C.shirt, s: C.shirtSh, h: '#fbf8ee', l: C.shirtLn };
const shm = set => { const m = model(set); const f = m.top; return SH; };
// flat, front, top-down (unfolded). fold 0..3: 0 flat, 1 left sleeve in, 2 right sleeve in, 3 folded in half (a square)
export function shirtFlat(k, x, y, s = 1, set = 'room', fold = 0, rot = 0) {
  k.save(); k.translate(x, y); k.rotate(rot); k.scale(s, s);
  const lw = 3 / s, co = { lx: 5, ly: -5, lw };
  const f1 = Math.min(1, Math.max(0, fold)), f2 = Math.min(1, Math.max(0, fold - 1)), f3 = Math.min(1, Math.max(0, fold - 2));
  const hgt = 520 * (1 - f3 * .5);
  // sleeves: out (flat) → folded across the back
  const sleeve = (sgn, f) => {
    const out = [[sgn * 170, -250], [sgn * 290, -120], [sgn * 230, -80]], inn = [[sgn * 150, -250], [sgn * 20, -120], [sgn * 60, -60]];
    const p = out.map((q, i) => [q[0] + (inn[i][0] - q[0]) * f, q[1] + (inn[i][1] - q[1]) * f]);
    cel(k, tube(p, [110, 96, 90]), f > .5 ? { ...SH, f: C.shirtSh } : SH, co);
  };
  if (f1 > .5) sleeve(-1, f1); if (f2 > .5) sleeve(1, f2);
  // body
  cel(k, P(`M-170,-260 L-80,-290 C-40,-270 40,-270 80,-290 L170,-260 L170,${-260 + hgt} L-170,${-260 + hgt} Z`), SH, co);
  // collar + placket + buttons
  {
    cel(k, P('M-80,-290 C-50,-250 -20,-236 0,-230 C20,-236 50,-250 80,-290 C60,-300 30,-306 0,-304 C-30,-306 -60,-300 -80,-290 Z'), { ...SH, f: '#e0d9c6' }, co);
    stroke(k, P(`M0,-230 L0,${-260 + hgt}`), C.shirtLn, lw * .8);
    for (let i = 0; i < 5; i++) if (-200 + i * 90 < -270 + hgt) { k.fillStyle = '#cfc7b2'; k.beginPath(); k.arc(-10, -200 + i * 90, 6, 0, 7); k.fill(); }
    // badge (chest, wearer's left = screen right)
    k.fillStyle = '#2e5a5e'; k.fillRect(60, -200, 76, 30); k.fillStyle = '#dff3f0'; k.font = '600 22px "Barlow SC"'; k.textAlign = 'center'; k.fillText('NIA', 98, -177);
    // the jam stain (the dolphin), faint
    k.save(); k.globalAlpha = f3 < .5 ? .32 : 0; k.fillStyle = '#8a5a6a'; k.beginPath(); k.ellipse(-70, 40, 34, 14, -.4, 0, 7); k.fill(); k.beginPath(); k.moveTo(-40, 30); k.lineTo(-24, 18); k.lineTo(-30, 40); k.fill(); k.beginPath(); k.moveTo(-82, 28); k.lineTo(-76, 14); k.lineTo(-68, 30); k.fill(); k.restore();
  }
  if (f1 <= .5) sleeve(-1, f1); if (f2 <= .5) sleeve(1, f2);
  k.restore();
}
// held up by the shoulders between two people (front view, hanging). sway radians
export function shirtHeld(k, x, y, s = 1, sway = 0, fold = 0) {
  k.save(); k.translate(x, y); k.rotate(sway * .2); k.scale(s, s);
  const lw = 3 / s, co = { lx: 5, ly: -5, lw };
  const hang = 1 - Math.min(1, fold) * .45;
  cel(k, P(`M-180,0 L-80,-24 C-40,-6 40,-6 80,-24 L180,0 C190,${200 * hang} 186,${380 * hang} 170,${520 * hang} L-170,${520 * hang} C-186,${380 * hang} -190,${200 * hang} -180,0 Z`), SH, co);
  cel(k, P('M-80,-24 C-50,14 -20,28 0,32 C20,28 50,14 80,-24 C60,-34 30,-40 0,-38 C-30,-40 -60,-34 -80,-24 Z'), { ...SH, f: '#e0d9c6' }, co);
  stroke(k, P(`M0,32 L0,${520 * hang}`), C.shirtLn, lw * .8);
  k.fillStyle = '#2e5a5e'; k.fillRect(-140, 70, 76, 30); k.fillStyle = '#dff3f0'; k.font = '600 22px "Barlow SC"'; k.textAlign = 'center'; k.fillText('NIA', -102, 93);
  for (const sg of [-1, 1]) cel(k, tube([[sg * 180, 4], [sg * (230 - fold * 120), 150], [sg * (200 - fold * 150), 260]], [100, 90, 84]), SH, co);
  k.restore();
}
// a plastic laundry basket (3/4 front)
export function basket(k, x, y, s = 1, fill = 1) {
  k.save(); k.translate(x, y); k.scale(s, s);
  if (fill > 0) { const cols = ['#4e6d55', '#6b6f86', '#a8b4c0', '#2c3448']; cols.forEach((c, i) => cel(k, P(`M${-200 + i * 100},-10 C${-220 + i * 100},${-80 - fill * 40} ${-80 + i * 100},${-100 - fill * 30} ${-20 + i * 100},-20 Z`), { f: c, s: mix(c, '#0d1426', .4), l: mix(c, '#0d1426', .7) }, { lx: 4, ly: -4, lw: 2.5 / s })); }
  cel(k, P('M-260,-30 L260,-30 L220,200 L-220,200 Z'), { f: '#8fb4bc', s: '#5f8790', h: '#b6d4da', l: '#244048' }, { lx: -6, ly: 6, lw: 3 / s });
  k.fillStyle = rgba('#244048', .6); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { k.beginPath(); k.roundRect(-200 + i * 52, 10 + j * 56, 30, 36, 6); k.fill(); }
  k.restore();
}
// the bakery apron (slate), flat or unfurling (u 0..1)
export function apron(k, x, y, s = 1, u = 1, rot = 0) {
  k.save(); k.translate(x, y); k.rotate(rot); k.scale(s, s);
  const h = 120 + 360 * u;
  cel(k, P(`M-120,0 L120,0 L150,${h} L-150,${h} Z`), { f: '#5c6678', s: '#3e4656', h: '#7a849a', l: '#1e2430' }, { lx: 4, ly: -4, lw: 3 / s });
  k.strokeStyle = '#3e4656'; k.lineWidth = 8 / s; k.beginPath(); k.moveTo(-100, 0); k.quadraticCurveTo(0, -120, 100, 0); k.stroke();
  if (u > .6) { k.fillStyle = rgba('#1e2430', .5); k.fillRect(-70, h * .55, 140, 60); }
  k.restore();
}
// the sticky note on the tote: SAT 5AM — CLEAN SHIRT!!
export function sticky(k, x, y, s = 1, rot = -.05, tap = 0) {
  k.save(); k.translate(x, y); k.rotate(rot); k.scale(s, s);
  k.fillStyle = rgba('#000000', .25); k.fillRect(-150 + 8, -110 + 10, 300, 220);
  k.fillStyle = '#d8eee6'; k.fillRect(-150, -110, 300, 220); k.fillStyle = '#bfdcd2'; k.fillRect(-150, -110, 300, 30);
  k.fillStyle = '#1d2846'; k.font = '700 44px "Barlow SC"'; k.textAlign = 'center'; k.fillText('SAT 5AM', 0, -24); k.font = '700 38px "Barlow SC"'; k.fillText('CLEAN SHIRT!!', 0, 34);
  k.strokeStyle = '#1d2846'; k.lineWidth = 4; for (const dy of [50, 62]) { k.beginPath(); k.moveTo(-120, dy); k.quadraticCurveTo(0, dy + 6 - tap * 3, 120, dy - 4); k.stroke(); }
  k.restore();
}
