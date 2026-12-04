// Character rig for "One Load": Nia, Sam and the regular. One head function, one body rig, per-character hair,
// face and clothes. Local units: head centre (0,0), crown ≈ −130, chin ≈ +104. Facing screen-right; flip = −1 mirrors.
// Expressions: {brow, lid, look:[x,y], mouth, blush}
import { P, cel, stroke, fill, tube, chain } from './cel.js';
import { model, C } from './pal.js';

// ---------- path helpers ----------
// bumpy outline through pts: every segment bulges outward (left-hand normal for clockwise screen order) by b
function bumpy(pts, b, closed = true, p = new Path2D(), move = true) {
  const n = pts.length, last = closed ? n : n - 1;
  if (move) p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < last; i++) {
    const a = pts[i], c = pts[(i + 1) % n], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1, bb = typeof b === 'function' ? b(i) : b;
    p.quadraticCurveTo((a[0] + c[0]) / 2 + dy / l * bb, (a[1] + c[1]) / 2 - dx / l * bb, c[0], c[1]);
  }
  if (closed) p.closePath();
  return p;
}
const ell = (cx, cy, rx, ry, n, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: n + (a1 - a0 < 6.28 ? 1 : 0) }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const curly = (cx, cy, rx, ry, n, b) => bumpy(ell(cx, cy, rx, ry, n), (i) => b * (.75 + .5 * Math.abs(Math.sin(i * 2.3))));
// a hair cap: bumpy arc over the crown, then a scalloped hairline back
function cap(arc, line, bArc, bLine) { const p = bumpy(arc, bArc, false); bumpy([arc[arc.length - 1], ...line, arc[0]], bLine, false, p, false); p.closePath(); return p; }

// ---------- shared face geometry (3/4 and profile) ----------
const EYES3 = [
  { c: [-6, 10], shape: P('M-30,12 C-20,-3 2,-5 17,6 C4,19 -17,21 -30,12 Z'), lash: [[-34, 8], [-22, -5], [2, -7], [17, 5]], flick: [[-30, 11], [-39, 4]], closed: [[-32, 12], [-20, 17], [4, 17], [17, 9]], top: -5, bot: 20, r: [7.5, 10.5] },
  { c: [50, 8], shape: P('M36,8 C44,-2 56,-3 65,4 C58,14 44,16 36,8 Z'), lash: [[36, 7], [44, -3], [56, -4], [66, 4]], flick: [[64, 4], [70, -1]], closed: [[36, 9], [44, 13], [56, 13], [66, 6]], top: -3, bot: 15, r: [5.5, 9.5] },
];
const EYESP = [{ c: [38, 6], shape: P('M28,6 C34,-2 42,-2 48,3 C43,10 34,10 28,6 Z'), lash: [[27, 5], [34, -3], [42, -3], [49, 3]], flick: [[29, 5], [22, 1]], closed: [[27, 6], [34, 10], [42, 10], [49, 4]], top: -3, bot: 11, r: [3.5, 8] }];
const F3 = {
  neck: P('M-30,58 C-28,100 -32,130 -38,170 L32,170 C27,132 25,110 28,90 Z'),
  face: P('M-60,-70 C-68,-20 -64,28 -44,60 C-24,90 14,108 40,103 C54,99 61,80 64,58 C68,36 78,14 74,-8 C71,-34 68,-62 54,-86 C24,-112 -40,-110 -60,-70 Z'),
  nose: P('M40,22 C46,34 54,42 59,47 L46,49 C44,40 42,30 40,22 Z'), noseTip: P('M49,49 L59,47'),
  ear: P('M-52,-6 C-70,-14 -78,8 -70,26 C-64,36 -54,34 -50,26 Z'),
  eyes: EYES3, brows: [[[-36, -10], [-24, -18], [-6, -18], [8, -12]], [[38, -14], [48, -18], [58, -16], [67, -10]]],
  mouthC: [34, 72], blush: [[-22, 42, 18, 7], [58, 36, 8, 6]],
};
const FP = {
  neck: P('M-34,60 C-30,100 -30,130 -34,170 L30,170 C24,130 20,110 24,90 Z'),
  face: P('M-50,-80 C-56,-30 -56,20 -40,58 C-28,80 -6,96 18,104 C32,107 40,99 42,90 C44,82 46,76 50,72 C46,68 47,62 52,58 C55,53 51,48 56,42 C61,37 70,33 64,25 C57,15 58,1 60,-20 C62,-50 50,-78 30,-94 C0,-112 -40,-104 -50,-80 Z'),
  nose: P('M56,24 C60,30 64,32 66,30 C62,36 58,38 54,38 Z'), noseTip: P('M56,40 L62,38'),
  ear: P('M-20,-10 C-38,-18 -44,8 -36,26 C-30,34 -20,32 -16,24 Z'),
  eyes: EYESP, brows: [[[26, -12], [34, -17], [44, -15], [52, -10]]], mouthC: [48, 74], blush: [[20, 40, 12, 6]],
};
// Sam: a squarer jaw, narrower eyes, heavier brows
const F3_SAM = { ...F3, face: P('M-62,-70 C-70,-20 -68,34 -54,68 C-38,98 6,114 42,108 C60,104 68,86 72,62 C76,38 80,12 76,-10 C73,-36 70,-62 56,-86 C24,-112 -42,-110 -62,-70 Z'), eyeSY: .74, browW: 2.3, browDY: 4 };
const FP_SAM = { ...FP, face: P('M-50,-80 C-56,-30 -56,24 -42,62 C-30,86 -6,102 20,108 C36,110 44,102 46,92 C48,84 48,78 52,74 C48,70 49,64 54,60 C57,55 53,50 58,44 C63,39 72,35 66,27 C59,17 60,1 62,-20 C64,-50 52,-78 32,-94 C2,-112 -40,-104 -50,-80 Z'), eyeSY: .74, browW: 2.3, browDY: 4 };
const F3_REG = { ...F3, glasses: true }, FP_REG = { ...FP, glasses: true };

// ---------- hair / hats per character ----------
const HAIR = {
  nia: {
    '3q': {
      back: [curly(-22, -160, 66, 50, 14, 11), curly(-14, -30, 100, 106, 24, 9)],
      tie: P('M-62,-118 C-40,-126 0,-126 22,-116 L20,-104 C0,-112 -40,-112 -60,-106 Z'),
      cap: cap(ell(-6, -34, 92, 98, 9, Math.PI * 1.06, Math.PI * 1.94), [[60, -56], [30, -66], [0, -66], [-30, -60], [-58, -44]], 8, 7),
      locks: [],
    },
    side: {
      back: [curly(-64, -148, 58, 46, 12, 10), curly(-34, -30, 96, 102, 22, 9)],
      tie: P('M-96,-110 C-80,-122 -50,-124 -30,-114 L-34,-102 C-52,-110 -80,-108 -94,-98 Z'),
      cap: cap(ell(-10, -36, 82, 92, 8, Math.PI * 1.08, Math.PI * 1.9), [[50, -64], [24, -70], [-6, -58]], 8, 6),
      locks: [],
    },
    back: { back: [curly(0, -162, 66, 50, 14, 11), curly(0, -34, 104, 108, 24, 10)], tie: P('M-44,-118 C-20,-126 20,-126 44,-118 L42,-104 C20,-112 -20,-112 -42,-104 Z') },
  },
  sam: {
    '3q': { hat: P('M-80,-36 C-88,-112 -34,-152 8,-152 C56,-152 94,-114 88,-36 Z'), band: P('M-84,-60 C-30,-78 40,-80 92,-58 L92,-30 C40,-50 -30,-50 -84,-34 Z'),
      side: [P('M-64,-36 L-60,10 L-50,4 L-52,-36 Z')] },
    side: { hat: P('M-96,-30 C-106,-104 -50,-152 0,-152 C46,-152 72,-112 66,-36 Z'), band: P('M-100,-54 C-50,-74 20,-76 70,-58 L70,-30 C20,-48 -50,-48 -100,-30 Z'),
      side: [P('M-34,-30 L-26,14 L-16,6 L-20,-30 Z')] },
    back: { hat: P('M-98,-30 C-102,-112 -40,-152 0,-152 C40,-152 102,-112 98,-30 Z'), band: P('M-100,-56 C-40,-70 40,-70 100,-56 L100,-28 C40,-42 -40,-42 -100,-28 Z'),
      nape: P('M-90,-30 C-90,10 -80,50 -60,70 L60,70 C80,50 90,10 90,-30 Z') },
  },
  reg: {
    '3q': { back: [curly(-44, -128, 36, 28, 10, 5), P('M-90,-40 C-100,-110 -40,-134 0,-134 C40,-134 90,-110 84,-40 C80,10 70,40 40,60 L-60,60 C-90,30 -94,0 -90,-40 Z')],
      cap: P('M-66,-36 C-74,-110 -20,-132 12,-130 C58,-128 88,-96 84,-46 C58,-76 10,-90 -30,-72 C-46,-62 -58,-52 -66,-36 Z') },
    side: { back: [curly(-70, -120, 34, 28, 10, 5), P('M-100,-30 C-108,-104 -40,-134 0,-134 C40,-134 66,-100 60,-50 L-10,40 L-90,60 C-104,20 -104,-6 -100,-30 Z')],
      cap: P('M-60,-50 C-50,-118 30,-126 62,-70 C30,-86 -10,-84 -40,-60 Z') },
    back: { back: [curly(0, -126, 36, 28, 10, 5), P('M-96,-40 C-100,-110 -40,-134 0,-134 C40,-134 100,-110 96,-40 C98,10 90,50 70,70 L-70,70 C-90,50 -98,10 -96,-40 Z')] },
  },
};

const cv = (p, pts) => { p.moveTo(pts[0][0], pts[0][1]); if (pts.length === 4) p.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]); else for (const q of pts.slice(1)) p.lineTo(q[0], q[1]); return p; };
const lerpPts = (A, B, t) => A.map((a, i) => [a[0] + (B[i][0] - a[0]) * t, a[1] + (B[i][1] - a[1]) * t]);
const MOUTHS = {
  closed: { line: 'M-10,1 C-4,1.5 4,1.5 10,0.5' }, flat: { line: 'M-10,1 C-4,0 4,0 10,1' },
  smile: { line: 'M-11,-2 C-5,4 5,4 12,-4' }, sad: { line: 'M-10,2 C-4,-2 4,-2 10,2' }, smirk: { line: 'M-10,1 C-4,2 4,1 12,-4' },
  small: { fill: 'M-8,-1 C-3,-3 4,-3 9,-1 C5,4 -4,4 -8,-1 Z' },
  open: { fill: 'M-9,-2 C-3,-5 5,-5 10,-2 C7,9 -5,10 -9,-2 Z' },
  o: { fill: 'M-5,-3 C-1,-5 3,-5 6,-3 C6,4 -4,5 -5,-3 Z' },
  laugh: { fill: 'M-11,-3 C-4,-1 5,-1 12,-4 C8,7 -6,8 -11,-3 Z' },
};
const faceOf = (who, view) => who === 'sam' ? (view === 'side' ? FP_SAM : F3_SAM) : who === 'reg' ? (view === 'side' ? FP_REG : F3_REG) : (view === 'side' ? FP : F3);

// opts: {x,y,s,flip,rot,view:'3q'|'side',set,who|m,expr,light:[lx,ly],lw(px),rim}
export function head(ctx, o) {
  const who = o.who || o.m?.who || 'nia', m = o.m || model(o.set, who), view = o.view === 'side' ? 'side' : '3q';
  const F = faceOf(who, view), Hh = HAIR[who][view], e = o.expr || {};
  const s = o.s, lw = (o.lw ?? 2.4) / s, L = o.light || [5, -6];
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot || 0); ctx.scale(s * (o.flip || 1), s);
  const co = { lx: L[0], ly: L[1], lw, rim: o.rim === false ? null : m.rim, rk: .35 };
  for (const p of Hh.back || []) cel(ctx, p, m.hair, { ...co, rim: null, hk: 0 });
  if (Hh.tie) cel(ctx, Hh.tie, m.tie, { ...co, rim: null });
  if (who === 'sam' && Hh.side) for (const p of Hh.side) cel(ctx, p, m.hair, { ...co, rim: null });
  cel(ctx, F.neck, { ...m.skin, f: m.skin.s, s: null, h: null }, { lx: 0, ly: 0, lw });
  cel(ctx, F.ear, { ...m.skin, h: null }, { ...co, rim: null });
  cel(ctx, F.face, { ...m.skin, h: null }, co);
  if ((e.blush ?? .3) > 0) { ctx.save(); ctx.globalAlpha = .16 * (e.blush ?? .3) / .3; ctx.fillStyle = m.blush; for (const [x, y, rx, ry] of F.blush) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); } ctx.restore(); }
  fill(ctx, F.nose, m.skin.s); stroke(ctx, F.noseTip, m.skin.l, lw * .9);
  if (who === 'sam') stroke(ctx, P(view === 'side' ? 'M-30,70 C-14,92 6,100 24,104' : 'M-50,62 C-30,92 0,104 30,104'), m.skin.s, lw * 1.2);   // jaw shadow
  // eyes
  const lid = Math.max(0, Math.min(1, e.lid ?? 0)), look = e.look || [0, 0], sy = F.eyeSY || 1;
  for (const E of F.eyes) {
    ctx.save(); ctx.translate(E.c[0], E.c[1]); ctx.scale(1, sy); ctx.translate(-E.c[0], -E.c[1]);
    if (lid < .92) {
      ctx.save(); ctx.clip(E.shape); fill(ctx, E.shape, m.white);
      const ix = E.c[0] + look[0] * E.r[0] * .8 + 2, iy = E.c[1] + 1 + look[1] * 3;
      ctx.fillStyle = m.iris; ctx.beginPath(); ctx.ellipse(ix, iy, E.r[0], E.r[1], 0, 0, 7); ctx.fill();
      ctx.fillStyle = m.irisHi; ctx.beginPath(); ctx.ellipse(ix, iy + E.r[1] * .45, E.r[0] * .7, E.r[1] * .35, 0, 0, 7); ctx.fill();
      ctx.fillStyle = m.pupil; ctx.beginPath(); ctx.ellipse(ix, iy - 1, E.r[0] * .45, E.r[1] * .55, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ix - E.r[0] * .35, iy - E.r[1] * .45, E.r[0] * .32, E.r[1] * .22, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(ix + E.r[0] * .4, iy + E.r[1] * .3, E.r[0] * .15, 0, 7); ctx.fill();
      ctx.fillStyle = m.skin.s; ctx.globalAlpha = .55; ctx.fillRect(E.c[0] - 40, E.top - 20, 80, 24); ctx.globalAlpha = 1;
      if (lid > 0) { ctx.fillStyle = m.skin.f; ctx.fillRect(E.c[0] - 40, E.top - 30, 80, 30 + (E.bot - E.top) * lid); }
      ctx.restore();
      stroke(ctx, cv(new Path2D(), lerpPts(E.lash, E.closed, lid)), m.lash, lw * (who === 'sam' ? 1.7 : 2.1));
      if (who !== 'sam') stroke(ctx, cv(new Path2D(), lerpPts(E.flick, [E.closed[0], [E.closed[0][0] + (E.flick[1][0] - E.flick[0][0]), E.closed[0][1] + 2]], lid)), m.lash, lw * 1.6);
      stroke(ctx, cv(new Path2D(), [[E.c[0] - 8, E.bot - 1], [E.c[0] + 6, E.bot - 1]]), m.skin.l, lw * .7);
    } else stroke(ctx, cv(new Path2D(), E.closed), m.lash, lw * 2);
    ctx.restore();
  }
  if (F.glasses) { ctx.save(); ctx.strokeStyle = '#4a4e5c'; ctx.lineWidth = lw * 1.2; for (const E of F.eyes) { ctx.beginPath(); ctx.roundRect(E.c[0] - E.r[0] * 2.6, E.c[1] - 14, E.r[0] * 5.2, 30, 8); ctx.stroke(); } ctx.restore(); }
  // mouth
  const M = MOUTHS[e.mouth || 'closed'];
  ctx.save(); ctx.translate(F.mouthC[0], F.mouthC[1]); if (view === 'side') ctx.scale(.6, 1);
  if (M.fill) cel(ctx, P(M.fill), { f: m.mouth, l: m.skin.l }, { lx: 0, ly: 0, lw: lw * .8 }); else stroke(ctx, P(M.line), m.skin.l, lw * 1.1);
  ctx.restore();
  // front hair / hat
  if (Hh.cap) cel(ctx, Hh.cap, m.hair, { ...co, hk: 0, rim: null });
  for (const p of Hh.locks || []) cel(ctx, p, m.hair, { ...co, hk: 0, rim: null });
  if (Hh.cap && who === 'nia') { ctx.save(); ctx.clip(Hh.cap); ctx.globalAlpha = .32; ctx.strokeStyle = m.hair.h; ctx.lineWidth = lw * 3; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-40 + i * 26, -96 + (i % 2) * 8, 16, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke(); } ctx.restore(); }
  if (Hh.hat) { cel(ctx, Hh.hat, m.hat, { ...co, rim: null }); cel(ctx, Hh.band, { ...m.hat, f: m.hat.s }, { ...co, rim: null });
    ctx.save(); ctx.clip(Hh.band); ctx.strokeStyle = m.hat.l; ctx.globalAlpha = .45; ctx.lineWidth = lw; for (let x = -100; x < 100; x += 12) { ctx.beginPath(); ctx.moveTo(x, -80); ctx.lineTo(x, -20); ctx.stroke(); } ctx.restore(); }
  // brows: brow > 0 worried (inner end up), < 0 cross
  const b = e.brow || 0;
  F.brows.forEach((B, i) => {
    const inner = view === 'side' ? 0 : (i === 0 ? 3 : 0);
    const pts = B.map((q, k) => [q[0], q[1] + (F.browDY || 0) - (k === inner ? b * 12 : k === (inner === 3 ? 2 : 1) ? b * 5 : 0)]);
    stroke(ctx, cv(new Path2D(), pts), m.hair.l, lw * 1.5 * (F.browW || 1));
  });
  ctx.restore();
}

export function headBack(ctx, o) {
  const who = o.who || o.m?.who || 'nia', m = o.m || model(o.set, who), Hh = HAIR[who].back, s = o.s, lw = (o.lw ?? 2.4) / s, L = o.light || [0, -6];
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
  cel(ctx, P('M-32,60 L-36,170 L36,170 L32,60 Z'), { ...m.skin, f: m.skin.s, s: null, h: null }, { lx: 0, ly: 0, lw });
  if (who === 'sam') { cel(ctx, Hh.nape, m.hair, { lx: L[0], ly: L[1], lw, rim: null }); cel(ctx, Hh.hat, m.hat, { lx: L[0], ly: L[1], lw, rim: m.rim, rk: .3 }); cel(ctx, Hh.band, { ...m.hat, f: m.hat.s }, { lx: 0, ly: 0, lw }); }
  else { for (const p of Hh.back) cel(ctx, p, m.hair, { lx: L[0], ly: L[1], lw, hk: 0, rim: m.rim, rk: .3 }); if (Hh.tie) cel(ctx, Hh.tie, m.tie, { lx: 0, ly: 0, lw }); }
  ctx.restore();
}

// ---------- hands and props ----------
export function drawHand(ctx, p, a, m, lw, sc = 1, L = [5, -6]) {   // mitten hand with thumb, a = direction of forearm
  ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-a); ctx.scale(sc, sc);
  cel(ctx, P('M14,6 C30,10 36,26 30,36 C26,40 20,34 18,26 Z'), m.skin, { lx: L[0], ly: L[1], lw, rim: null });
  cel(ctx, P('M-20,-6 C-24,20 -20,52 -4,62 C10,66 22,56 22,36 C22,18 20,2 16,-8 Z'), m.skin, { lx: L[0], ly: L[1], lw, rim: null });
  ctx.restore();
}
export function cup(ctx, x, y, s = 1, lw = 2.4, rot = 0) {   // paper takeaway cup, plain
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  cel(ctx, P('M-34,-60 L34,-60 L26,60 L-26,60 Z'), { f: '#e4e8ea', s: '#a9b4bc', h: '#f6f8f9', l: '#3c4652' }, { lx: 5, ly: -4, lw: lw / s });
  cel(ctx, P('M-36,-18 L36,-18 L33,20 L-33,20 Z'), { f: '#5f7b86', s: '#41565f', l: '#25323a' }, { lx: 4, ly: -4, lw: lw / s });
  cel(ctx, P('M-38,-74 L38,-74 L36,-60 L-36,-60 Z'), { f: '#cfd6da', s: '#98a3ab', l: '#3c4652' }, { lx: 3, ly: -3, lw: lw / s });
  ctx.restore();
}

// ---------- body (side view) ----------
const pt = (p, a, l) => [p[0] + Math.sin(a) * l, p[1] + Math.cos(a) * l];
const torsoPath = len => P(`M-70,-480 C-112,-462 -120,-380 -114,-300 C-110,-180 -${106 + len * .06},${-60 + len * .4} -${100 + len * .1},${len} L${94 + len * .08},${len} C98,-40 98,-200 86,-330 C80,-420 52,-476 12,-490 Z`);
const COLLAR = {
  nia: P('M-64,-500 C-108,-480 -116,-420 -100,-392 C-70,-430 -24,-466 34,-468 C58,-486 30,-512 -64,-500 Z'),
  sam: P('M-70,-496 C-116,-478 -124,-420 -104,-394 C-74,-430 -20,-462 40,-464 C66,-484 30,-512 -70,-496 Z'),
  reg: P('M-40,-490 C-20,-440 10,-420 30,-410 L44,-470 Z'),
};
// o: {who, outfit:'coat'|'top', set, x,y,s, flip, pose, light, prop0/1/2}
export function figureSide(ctx, o) {
  const who = o.who || 'nia', m = o.m || model(o.set, who), s = o.s, lw = (o.lw ?? 2.4) / s, L = o.light || [6, -6], po = o.pose;
  const outer = (o.outfit || 'coat') === 'coat' ? m.coat : m.top;
  const co = { lx: L[0], ly: L[1], lw, rim: o.rim === false ? null : m.rim, rk: .35 };
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s * (o.flip || 1), s);
  const ln = po.lean || 0, sh = [450 * Math.sin(ln), -450 * Math.cos(ln)];
  const arm = (A, k) => {
    const pts = chain(sh, [[290, Math.PI / 2 - A[0]], [270, Math.PI / 2 - A[1]]]);
    cel(ctx, tube([pts[0], pts[1], pts[2]], [96, 84, 74]), k ? outer : { ...outer, f: outer.s, s: outer.s }, co);
    drawHand(ctx, pts[2], -(Math.PI / 2 - A[1]) + Math.PI / 2, m, lw, 1, L);
    return pts[2];
  };
  const leg = (G, k) => {
    const hp = [k ? 14 : -14, 20], pts = chain(hp, [[380, Math.PI / 2 - G[0]], [390, Math.PI / 2 - G[1]]]);
    cel(ctx, tube(pts, [128, 96, 80]), k ? m.legs : { ...m.legs, f: m.legs.s }, { ...co, rim: k ? co.rim : null });
    const an = pts[2]; ctx.save(); ctx.translate(an[0], an[1]); ctx.rotate(-(G[2] ?? 0));
    cel(ctx, P('M-36,-20 C-40,10 -36,40 -20,46 L118,46 C130,40 128,18 110,10 C80,0 40,-10 24,-24 Z'), k ? m.shoe : { ...m.shoe, f: m.shoe.s }, { ...co, rim: null });
    cel(ctx, P('M-22,40 L120,40 C126,44 124,54 116,56 L-20,56 C-30,54 -30,44 -22,40 Z'), m.sole, { lx: 0, ly: 0, lw });
    ctx.restore(); return pts;
  };
  const legs = po.legs || [[-.15, -.1], [.15, .05]], arms = po.arms || [[.1, .2], [-.1, .1]];
  if (o.prop0) o.prop0(ctx, sh);
  arm(arms[0], 0); leg(legs[0], 0); const fl = leg(legs[1], 1);
  const long = who === 'nia' && (o.outfit || 'coat') === 'coat';
  ctx.save(); ctx.rotate(po.lean || 0);
  cel(ctx, torsoPath(long && !po.seated ? 300 : who === 'sam' && (o.outfit || 'coat') === 'coat' ? 40 : 90), outer, co);
  if ((o.outfit || 'coat') === 'coat') { cel(ctx, COLLAR[who], who === 'sam' ? m.collar : m.collar || outer, { ...co, rim: null }); stroke(ctx, P('M70,-440 C84,-330 92,-180 94,40'), outer.l, lw * .8); }
  else stroke(ctx, P('M-60,-482 C-20,-466 20,-466 50,-484'), outer.l, lw * 1.4);
  ctx.restore();
  if (long && po.seated) {   // the coat's skirt over the thighs
    const k = fl[1]; cel(ctx, P(`M-110,-20 C-40,40 ${k[0] * .6},${k[1] - 40} ${k[0] + 40},${k[1] - 30} L${k[0] + 30},${k[1] + 50} C${k[0] * .5},${k[1] + 60} -60,110 -120,90 Z`), outer, { ...co, rim: null });
  }
  const hN = [655 * Math.sin(ln * 1.05), -655 * Math.cos(ln)];
  head(ctx, { x: hN[0] + (po.headDX || 0), y: hN[1] + (po.headDY || 0), s: 1, m, who, view: po.head?.view || 'side', rot: po.head?.tilt || 0, expr: po.head?.expr, light: L, lw, rim: o.rim });
  if (o.prop1) o.prop1(ctx, sh);
  const handF = arm(arms[1], 1);
  if (o.prop2) o.prop2(ctx, handF);
  ctx.restore();
  return handF;
}

// ---------- 3/4 bust (facing right), origin = head centre ----------
const BUST = P('M-44,150 C-110,160 -176,190 -196,270 L-214,520 L210,520 L198,280 C186,200 130,160 70,148 Z');
const BCOLLAR = {
  nia: P('M-60,128 C-110,140 -160,180 -170,226 C-120,200 -70,196 -30,214 C-10,190 0,170 -10,150 Z M70,124 C110,134 150,170 160,214 C120,196 70,196 40,212 C30,190 40,160 70,124 Z'),
  niaTop: P('M-50,132 C-20,166 40,168 74,128 L80,150 C44,192 -20,192 -58,156 Z'),
  sam: P('M-70,130 C-150,140 -200,200 -200,250 C-150,226 -90,214 -40,222 C-20,190 -20,160 -40,140 Z M80,126 C160,136 200,190 202,240 C150,220 90,214 50,220 C40,190 50,150 80,126 Z'),
  reg: P('M-44,140 C-10,200 30,220 40,240 C50,220 70,180 76,136 L86,150 C70,220 50,260 40,290 C20,250 -20,210 -54,156 Z'),
};
// o: {who, outfit, x, y, s, set, tilt, expr, breath, light, lw, arms:'none'|'cup'|'cupLow'|'hug', hx, hy, flip}
export function bust(ctx, o) {
  const who = o.who || 'nia', m = o.m || model(o.set, who), s = o.s, lw = (o.lw ?? 2.4) / s, L = o.light || [5, -6];
  const outfit = o.outfit || 'coat', outer = outfit === 'coat' ? m.coat : m.top;
  const co = { lx: L[0], ly: L[1], lw, rim: o.rim === false ? null : m.rim, rk: .35 }, br = o.breath || 0;
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s * (o.flip || 1), s);
  ctx.save(); ctx.translate(0, -22 - br * 6); ctx.scale(1, 1 + br * .01); cel(ctx, BUST, outer, co); ctx.restore();
  head(ctx, { x: o.hx || 0, y: (o.hy || 0) - br * 8, s: 1, m, who, view: o.view || '3q', rot: o.tilt || 0, expr: o.expr, light: L, lw, rim: o.rim });
  ctx.save(); ctx.translate(0, -22 - br * 6);
  const col = who === 'nia' && outfit === 'top' ? BCOLLAR.niaTop : BCOLLAR[who];
  cel(ctx, col, who === 'sam' ? m.collar : outfit === 'top' ? { ...outer, f: outer.s } : m.collar, { ...co, rim: null });
  if (outfit === 'coat' && who !== 'reg') stroke(ctx, P('M14,230 C20,320 26,420 30,520'), outer.l, lw);
  ctx.restore();
  const A = o.arms || 'none';
  if (A === 'cup' || A === 'cupLow') {
    const py = A === 'cupLow' ? 440 : 330, px = 40;
    cel(ctx, tube([[-160, 520], [-60, py + 140], [px - 30, py + 40]], [110, 96, 80]), outer, co);
    cup(ctx, px, py, 1.25, lw * s * .9);
    drawHand(ctx, [px - 34, py + 6], 1.2, m, lw, 1, L);
    cel(ctx, tube([[160, 520], [120, py + 160], [px + 36, py + 50]], [110, 96, 80]), { ...outer, f: outer.s }, co);
    drawHand(ctx, [px + 30, py + 30], -.9, m, lw, 1, L);
  }
  ctx.restore();
}
// shoulders + back of the head (over-the-shoulder foregrounds), origin = head centre
export function bustBack(ctx, o) {
  const who = o.who || 'sam', m = o.m || model(o.set, who), s = o.s, lw = (o.lw ?? 2.4) / s, L = o.light || [0, -6];
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s, s);
  cel(ctx, P('M-60,140 C-170,150 -250,200 -270,300 L-290,560 L290,560 L270,300 C250,200 170,150 60,140 Z'), m.coat, { lx: L[0], ly: L[1], lw, rim: m.rim, rk: .3 });
  if (who === 'sam') cel(ctx, P('M-70,120 C-160,130 -220,180 -230,230 C-150,200 -60,190 0,196 C60,190 150,200 230,230 C220,180 160,130 70,120 Z'), m.collar, { lx: 0, ly: -4, lw });
  headBack(ctx, { x: 0, y: 0, s: 1, who, m, light: L, lw: lw * s, rot: o.tilt || 0 });
  ctx.restore();
}

// standing, seen from behind (origin = hip). o: {who, outfit, x, y, s, set, armL, armR (raise 0..1), tilt}
export function figureBack(ctx, o) {
  const who = o.who || 'nia', m = o.m || model(o.set, who), s = o.s, lw = (o.lw ?? 2.4) / s, L = o.light || [0, -6];
  const outer = (o.outfit || 'coat') === 'coat' ? m.coat : m.top, long = who === 'nia' && (o.outfit || 'coat') === 'coat', co = { lx: L[0], ly: L[1], lw, rim: m.rim, rk: .3 };
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s, s);
  for (const k of [-1, 1]) { const pts = [[k * 60, 20], [k * 66, 400], [k * 70, 780]]; cel(ctx, tube(pts, [124, 96, 82]), m.legs, { ...co, rim: null });
    cel(ctx, P(`M${k * 70 - 50},780 L${k * 70 + 50},780 L${k * 70 + 54},830 L${k * 70 - 54},830 Z`), m.shoe, { ...co, rim: null }); }
  const arm = (k, r) => { const sh = [k * 150, -440], el = [k * (170 + r * 40), -440 + 290 - r * 180], hd = [k * (170 + r * 10), el[1] + 270 - r * 260]; cel(ctx, tube([sh, el, hd], [100, 86, 76]), outer, co); drawHand(ctx, hd, r > .5 ? Math.PI : 0, m, lw, 1, L); };
  arm(-1, o.armL || 0); arm(1, o.armR || 0);
  cel(ctx, P(`M-150,-470 C-200,-440 -206,-340 -200,-200 C-196,-60 -190,${long ? 160 : 40} -186,${long ? 300 : 90} L186,${long ? 300 : 90} C190,${long ? 160 : 40} 196,-60 200,-200 C206,-340 200,-440 150,-470 C80,-500 -80,-500 -150,-470 Z`), outer, co);
  if ((o.outfit || 'coat') === 'coat') stroke(ctx, P('M0,-200 L0,' + (long ? 300 : 90)), outer.l, lw * .7);
  headBack(ctx, { x: 0, y: -650, s: 1, who, m, light: L, lw: lw * s, rot: o.tilt || 0 });
  ctx.restore();
}

export const POSES = {
  stand: { legs: [[-.02, -.02], [.04, .02]], arms: [[.05, .1], [-.05, .05]] },
  seated: { seated: true, legs: [[1.45, .05, 0], [1.5, .15, 0]], arms: [[.35, 1.0], [.45, 1.2]], lean: .08 },
  seatedHunch: { seated: true, legs: [[1.4, .1, 0], [1.5, .2, 0]], arms: [[.5, 1.4], [.55, 1.5]], lean: .22 },
  lieBack: { seated: true, legs: [[1.3, .3, .2], [1.45, .4, .2]], arms: [[-.2, .3], [-.1, .6]], lean: -.55 },
  reachUp: { legs: [[-.06, -.06], [.1, .06]], arms: [[1.6, 2.1], [1.7, 2.2]], lean: .04 },
  handle: { legs: [[-.04, -.04], [.06, .03]], arms: [[.2, .4], [.95, 1.3]], lean: .1 },
  fold: { legs: [[-.02, -.02], [.04, .02]], arms: [[1.05, 1.5], [1.15, 1.6]], lean: .06 },
  doorBar: { legs: [[-.08, -.06], [.14, .06]], arms: [[.15, .3], [1.2, 1.5]], lean: .05 },
};
export function walkPose(ph) {
  const a = Math.sin(ph * Math.PI * 2), b = Math.sin(ph * Math.PI * 2 + Math.PI);
  const leg = x => [x * .42, x * .42 - Math.max(0, -x) * .55 - .08, x < 0 ? -x * .3 : 0];
  return { legs: [leg(a), leg(b)], arms: [[b * .32, b * .32 + .3], [a * .32, a * .32 + .3]], lean: .07, headDY: Math.abs(a) * -10 };
}
// blend two poses (numbers and nested arrays), so pose changes are eased, never switched
export function blendPose(A, B, u) {
  const f = (a, b) => Array.isArray(a) ? a.map((v, i) => f(v, b?.[i] ?? v)) : typeof a === 'number' ? a + ((b ?? a) - a) * u : (u < .5 ? a : b);
  const out = {}; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) out[k] = k in A && k in B ? f(A[k], B[k]) : (A[k] ?? B[k]);
  return out;
}
