// Mika: one head function, one body rig. Local units: head centre (0,0), crown ≈ −128, chin ≈ +104.
// Facing screen-right by default; flip = −1 mirrors. Expressions: {brow, lid, look:[x,y], mouth, blush}
import { P, cel, stroke, fill, tube, chain } from './cel.js';
import { model } from './pal.js';

// ---------- 3/4 head (facing right) ----------
const H3 = {
  hairBack: P('M74,-70 C92,-40 98,10 92,72 L82,58 L76,82 L66,44 L0,0 L-34,52 L-40,92 L-52,74 L-62,100 L-74,74 L-92,90 C-100,52 -106,10 -104,-30 C-108,-86 -72,-126 -18,-130 C38,-134 72,-106 74,-70 Z'),
  neck: P('M-30,58 C-28,100 -32,130 -38,170 L32,170 C27,132 25,110 28,90 Z'),
  face: P('M-60,-70 C-68,-20 -64,28 -44,60 C-24,90 14,108 40,103 C54,99 61,80 64,58 C68,36 78,14 74,-8 C71,-34 68,-62 54,-86 C24,-112 -40,-110 -60,-70 Z'),
  fringe: P('M-68,-58 C-74,-102 -30,-128 12,-126 C54,-124 84,-98 86,-60 Q84,-40 78,-22 Q74,-42 64,-52 Q62,-30 52,-8 Q46,-34 34,-48 Q28,-30 14,-18 Q8,-38 -4,-50 Q-14,-34 -28,-26 Q-34,-44 -46,-52 Q-54,-36 -62,-22 Z'),
  sideLock: P('M-62,-66 C-76,-20 -72,30 -60,72 L-48,88 L-46,62 C-50,22 -50,-20 -42,-56 Z'),
  ring: P('M-80,-86 C-50,-114 30,-120 74,-94 L70,-86 L62,-92 L54,-83 L44,-90 L34,-81 L22,-88 L10,-79 L-4,-86 L-18,-77 L-32,-84 L-46,-75 L-60,-82 L-74,-73 Z'),
  nose: P('M40,22 C46,34 54,42 59,47 L46,49 C44,40 42,30 40,22 Z'),
  noseTip: P('M49,49 L59,47'),
  eyes: [
    { c: [-6, 10], shape: P('M-30,12 C-20,-3 2,-5 17,6 C4,19 -17,21 -30,12 Z'), lash: [[-34, 8], [-22, -5], [2, -7], [17, 5]], flick: [[-30, 11], [-39, 4]], closed: [[-32, 12], [-20, 17], [4, 17], [17, 9]], top: -5, bot: 20, r: [7.5, 10.5] },
    { c: [50, 8], shape: P('M36,8 C44,-2 56,-3 65,4 C58,14 44,16 36,8 Z'), lash: [[36, 7], [44, -3], [56, -4], [66, 4]], flick: [[64, 4], [70, -1]], closed: [[36, 9], [44, 13], [56, 13], [66, 6]], top: -3, bot: 15, r: [5.5, 9.5] },
  ],
  brows: [[[-36, -10], [-24, -18], [-6, -18], [8, -12]], [[38, -14], [48, -18], [58, -16], [67, -10]]],
  mouthC: [34, 72],
  blush: [[-22, 42, 18, 7], [58, 36, 8, 6]],
};
// ---------- profile head (facing right) ----------
const HP = {
  hairBack: P('M58,-62 C52,-112 -10,-134 -62,-112 C-104,-92 -108,-30 -102,20 C-100,52 -96,72 -88,92 L-74,78 L-62,98 L-48,80 L-34,94 L-26,60 L-10,40 L30,-40 Z'),
  neck: P('M-34,60 C-30,100 -30,130 -34,170 L30,170 C24,130 20,110 24,90 Z'),
  face: P('M-50,-80 C-56,-30 -56,20 -40,58 C-28,80 -6,96 18,104 C32,107 40,99 42,90 C44,82 46,76 50,72 C46,68 47,62 52,58 C55,53 51,48 56,42 C61,37 70,33 64,25 C57,15 58,1 60,-20 C62,-50 50,-78 30,-94 C0,-112 -40,-104 -50,-80 Z'),
  fringe: P('M-54,-88 C-34,-124 44,-122 66,-72 L68,-36 L56,-54 L54,-20 L42,-50 L32,-26 L22,-58 C-8,-70 -40,-62 -62,-44 Z'),
  sideLock: P('M-12,-64 C-2,-22 -6,30 -16,70 L-26,84 L-30,58 L-38,76 C-44,30 -42,-22 -36,-64 Z'),
  ring: P('M-70,-92 C-40,-118 30,-116 58,-86 L53,-79 L44,-86 L36,-77 L24,-84 L12,-75 L0,-82 L-14,-73 L-28,-80 L-42,-71 L-56,-78 Z'),
  nose: P('M56,24 C60,30 64,32 66,30 C62,36 58,38 54,38 Z'), noseTip: P('M56,40 L62,38'),
  eyes: [{ c: [38, 6], shape: P('M28,6 C34,-2 42,-2 48,3 C43,10 34,10 28,6 Z'), lash: [[27, 5], [34, -3], [42, -3], [49, 3]], flick: [[29, 5], [22, 1]], closed: [[27, 6], [34, 10], [42, 10], [49, 4]], top: -3, bot: 11, r: [3.5, 8] }],
  brows: [[[26, -12], [34, -17], [44, -15], [52, -10]]],
  mouthC: [48, 74], blush: [[20, 40, 12, 6]],
};

const cv = (p, pts) => { p.moveTo(pts[0][0], pts[0][1]); if (pts.length === 4) p.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]); else for (const q of pts.slice(1)) p.lineTo(q[0], q[1]); return p; };
const lerpPts = (A, B, t) => A.map((a, i) => [a[0] + (B[i][0] - a[0]) * t, a[1] + (B[i][1] - a[1]) * t]);

const MOUTHS = { // relative to mouth centre
  closed: { line: 'M-10,1 C-4,1.5 4,1.5 10,0.5' }, flat: { line: 'M-10,1 C-4,0 4,0 10,1' },
  smile: { line: 'M-11,-2 C-5,4 5,4 12,-4' }, sad: { line: 'M-10,2 C-4,-2 4,-2 10,2' },
  small: { fill: 'M-8,-1 C-3,-3 4,-3 9,-1 C5,4 -4,4 -8,-1 Z' },
  open: { fill: 'M-9,-2 C-3,-5 5,-5 10,-2 C7,9 -5,10 -9,-2 Z' },
  o: { fill: 'M-5,-3 C-1,-5 3,-5 6,-3 C6,4 -4,5 -5,-3 Z' },
  laugh: { fill: 'M-11,-3 C-4,-1 5,-1 12,-4 C8,7 -6,8 -11,-3 Z' },
};

// opts: {x,y,s,flip,rot,view:'3q'|'side',set|m,expr,light:[lx,ly],lw(px),rim}
export function head(ctx, o) {
  const m = o.m || model(o.set), H = o.view === 'side' ? HP : H3, e = o.expr || {};
  const s = o.s, lw = (o.lw ?? 2.4) / s, L = o.light || [5, -6];
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot || 0); ctx.scale(s * (o.flip || 1), s);
  const co = { lx: L[0], ly: L[1], lw, rim: o.rim === false ? null : m.rim, rk: .35 };
  cel(ctx, H.hairBack, m.hair, { ...co, rim: null, hk: 0 });
  cel(ctx, H.neck, { ...m.skin, f: m.skin.s, s: null, h: null }, { lx: 0, ly: 0, lw });
  cel(ctx, H.face, { ...m.skin, h: null }, co);
  // blush
  if ((e.blush ?? .35) > 0) { ctx.save(); ctx.globalAlpha = .18 * (e.blush ?? .35) / .35; ctx.fillStyle = m.blush; for (const [x, y, rx, ry] of H.blush) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); } ctx.restore(); }
  fill(ctx, H.nose, m.skin.s); stroke(ctx, H.noseTip, m.skin.l, lw * .9);
  // eyes
  const lid = Math.max(0, Math.min(1, e.lid ?? 0)), look = e.look || [0, 0];
  for (const E of H.eyes) {
    if (lid < .92) {
      ctx.save(); ctx.clip(E.shape); fill(ctx, E.shape, m.white);
      const ix = E.c[0] + look[0] * E.r[0] * .8 + 2, iy = E.c[1] + 1 + look[1] * 3;
      ctx.fillStyle = m.iris; ctx.beginPath(); ctx.ellipse(ix, iy, E.r[0], E.r[1], 0, 0, 7); ctx.fill();
      ctx.fillStyle = m.irisHi; ctx.beginPath(); ctx.ellipse(ix, iy + E.r[1] * .45, E.r[0] * .7, E.r[1] * .35, 0, 0, 7); ctx.fill();
      ctx.fillStyle = m.pupil; ctx.beginPath(); ctx.ellipse(ix, iy - 1, E.r[0] * .45, E.r[1] * .55, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ix - E.r[0] * .35, iy - E.r[1] * .45, E.r[0] * .32, E.r[1] * .22, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(ix + E.r[0] * .4, iy + E.r[1] * .3, E.r[0] * .15, 0, 7); ctx.fill();
      // upper-lid shadow, then the lid itself
      ctx.fillStyle = m.skin.s; ctx.globalAlpha = .55; ctx.fillRect(E.c[0] - 40, E.top - 20, 80, 20 + 4); ctx.globalAlpha = 1;
      if (lid > 0) { ctx.fillStyle = m.skin.f; ctx.fillRect(E.c[0] - 40, E.top - 30, 80, 30 + (E.bot - E.top) * lid); }
      ctx.restore();
      const lash = lerpPts(E.lash, E.closed, lid);
      stroke(ctx, cv(new Path2D(), lash), m.lash, lw * 2.1);
      stroke(ctx, cv(new Path2D(), lerpPts(E.flick, [E.closed[0], [E.closed[0][0] + (E.flick[1][0] - E.flick[0][0]), E.closed[0][1] + 2]], lid)), m.lash, lw * 1.6);
      // lower lid hint
      stroke(ctx, cv(new Path2D(), [[E.c[0] - 8, E.bot - 1], [E.c[0] + 6, E.bot - 1]]), m.skin.l, lw * .7);
    } else {
      stroke(ctx, cv(new Path2D(), E.closed), m.lash, lw * 2);
    }
  }
  // mouth
  const M = MOUTHS[e.mouth || 'closed'];
  ctx.save(); ctx.translate(H.mouthC[0], H.mouthC[1]); if (o.view !== 'side') ctx.scale(1, 1); else ctx.scale(.6, 1);
  if (M.fill) { cel(ctx, P(M.fill), { f: m.mouth, l: m.skin.l }, { lx: 0, ly: 0, lw: lw * .8 }); }
  else stroke(ctx, P(M.line), m.skin.l, lw * 1.1);
  ctx.restore();
  // front hair
  cel(ctx, H.sideLock, m.hair, { ...co, hk: 0, rim: null });
  cel(ctx, H.fringe, m.hair, { ...co, hk: 0, rim: null });
  if (o.ring !== false) { ctx.save(); ctx.clip(H.fringe); ctx.globalAlpha = .6; fill(ctx, H.ring, m.hair.h); ctx.restore(); }
  // brows: brow > 0 worried (inner end up), < 0 cross
  const b = e.brow || 0;
  H.brows.forEach((B, i) => {
    const inner = o.view === 'side' ? 0 : (i === 0 ? 3 : 0);   // index of the point nearest the nose
    const pts = B.map((q, k) => [q[0], q[1] - (k === inner ? b * 12 : k === (inner === 3 ? 2 : 1) ? b * 5 : 0)]);
    stroke(ctx, cv(new Path2D(), pts), m.hair.l, lw * 1.5);
  });
  ctx.restore();
}

// back of the head (hair only) for rear shots
const HB = { hair: P('M-96,-40 C-100,-110 -40,-134 0,-134 C40,-134 100,-110 96,-40 C98,10 96,60 90,92 L76,80 L64,100 L50,84 L34,98 L18,84 L0,100 L-18,84 L-34,98 L-50,84 L-64,100 L-76,80 L-90,92 C-96,60 -98,10 -96,-40 Z'),
  ring: P('M-90,-70 C-50,-110 50,-110 90,-70 L82,-60 L70,-70 L58,-58 L44,-68 L30,-56 L16,-66 L0,-54 L-16,-66 L-30,-56 L-44,-68 L-58,-58 L-70,-70 L-82,-60 Z'),
  neck: P('M-32,60 L-36,170 L36,170 L32,60 Z') };
export function headBack(ctx, o) {
  const m = o.m || model(o.set), s = o.s, lw = (o.lw ?? 2.4) / s, L = o.light || [0, -6];
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
  cel(ctx, HB.neck, { ...m.skin, f: m.skin.s, s: null, h: null }, { lx: 0, ly: 0, lw });
  cel(ctx, HB.hair, m.hair, { lx: L[0], ly: L[1], lw, hk: 0, rim: m.rim, rk: .3 });
  ctx.save(); ctx.clip(HB.hair); ctx.globalAlpha = .8; fill(ctx, HB.ring, m.hair.h); ctx.restore();
  ctx.restore();
}

// ---------- phone ----------
// The amber phone. face: draw screen (callback gets ctx in screen-local units 0..w,0..h)
export function phone(ctx, o) {
  const { x, y, w = 70, h = 140, rot = 0, s = 1 } = o, m = model();
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const body = new Path2D(); body.roundRect(-w / 2, -h / 2, w, h, w * .16);
  cel(ctx, body, m.phone, { lx: 3, ly: 3, lw: (o.lw ?? 2) / s, hk: .5 });
  if (o.screen) { const sc = new Path2D(); sc.roundRect(-w / 2 + w * .08, -h / 2 + w * .08, w * .84, h - w * .16, w * .1); ctx.fillStyle = o.screen; ctx.fill(sc);
    if (o.draw) { ctx.save(); ctx.clip(sc); ctx.translate(-w / 2 + w * .08, -h / 2 + w * .08); o.draw(ctx, w * .84, h - w * .16); ctx.restore(); } }
  ctx.restore();
}

// ---------- body ----------
// angles: 0 = straight down, + = toward facing direction
const dir = a => [Math.sin(a), Math.cos(a)];
const pt = (p, a, l) => [p[0] + Math.sin(a) * l, p[1] + Math.cos(a) * l];
const hand = (ctx, p, a, m, lw, sc = 1, L) => { // mitten hand with thumb, a = direction of forearm
  ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-a); ctx.scale(sc, sc);
  const hp = P('M-20,-6 C-24,20 -20,52 -4,62 C10,66 22,56 22,36 C22,18 20,2 16,-8 Z');
  const th = P('M14,6 C30,10 36,26 30,36 C26,40 20,34 18,26 Z');
  cel(ctx, th, m.skin, { lx: L[0], ly: L[1], lw, rim: null }); cel(ctx, hp, m.skin, { lx: L[0], ly: L[1], lw, rim: null });
  ctx.restore();
};
export { hand as drawHand };

// Side figure (facing right). origin = hip. pose: {lean, head:{tilt,expr,view}, legs:[[thigh,shin],[..]] back/front,
// arms:[[upper,fore],[..]] back/front, apron, seated, sleeveUp}
const TORSO = P('M-70,-480 C-112,-462 -120,-380 -114,-300 C-110,-180 -106,-60 -100,90 L94,90 C98,-40 98,-200 86,-330 C80,-420 52,-476 12,-490 Z');
const HOOD = P('M-58,-486 C-132,-494 -146,-400 -112,-376 C-96,-392 -80,-428 -40,-460 Z');
const APRON = P('M58,-380 C80,-300 92,-150 98,40 L58,46 C54,-100 48,-260 36,-372 Z');
const ZIP = P('M70,-440 C84,-330 92,-180 94,80');
export function figureSide(ctx, o) {
  const m = o.m || model(o.set), s = o.s, lw = (o.lw ?? 2.4) / s, L = o.light || [6, -6], po = o.pose;
  const co = { lx: L[0], ly: L[1], lw, rim: o.rim === false ? null : m.rim, rk: .35 };
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s * (o.flip || 1), s);
  const sh = pt([0, 0], Math.PI + (po.lean || 0), 450); // shoulder pivot
  const arm = (A, k) => {
    const pts = chain(sh, [[290, Math.PI / 2 - A[0]], [270, Math.PI / 2 - A[1]]]);
    const sleeve = tube([pts[0], pts[1], pts[2]], [96, 84, 74]);
    const mm = k ? m : { ...m, parka: { ...m.parka, f: m.parka.s, s: m.parka.s } };
    cel(ctx, sleeve, mm.parka, co);
    hand(ctx, pts[2], -(Math.PI / 2 - A[1]) + Math.PI / 2, m, lw, 1, L);
    return pts[2];
  };
  const leg = (G, k) => {
    const hp = [k ? 14 : -14, 20]; const pts = chain(hp, [[380, Math.PI / 2 - G[0]], [390, Math.PI / 2 - G[1]]]);
    const jm = k ? m.jeans : { ...m.jeans, f: m.jeans.s };
    cel(ctx, tube(pts, [128, 96, 80]), jm, { ...co, rim: k ? co.rim : null });
    const an = pts[2], fa = G[2] ?? 0;
    ctx.save(); ctx.translate(an[0], an[1]); ctx.rotate(-fa);
    const shoe = P('M-36,-20 C-40,10 -36,40 -20,46 L118,46 C130,40 128,18 110,10 C80,0 40,-10 24,-24 Z');
    const sole = P('M-22,40 L120,40 C126,44 124,54 116,56 L-20,56 C-30,54 -30,44 -22,40 Z');
    cel(ctx, shoe, k ? m.shoe : { ...m.shoe, f: m.shoe.s }, { ...co, rim: null }); cel(ctx, sole, m.sole, { lx: 0, ly: 0, lw });
    ctx.restore();
  };
  const legs = po.legs || [[-.15, -.1], [.15, .05]], arms = po.arms || [[.1, .2], [-.1, .1]];
  if (o.prop0) o.prop0(ctx, sh);
  arm(arms[0], 0); leg(legs[0], 0); leg(legs[1], 1);
  ctx.save(); ctx.rotate(po.lean || 0);
  cel(ctx, HOOD, m.parka, { ...co, rim: null }); cel(ctx, TORSO, m.parka, co);
  stroke(ctx, ZIP, m.parka.l, lw * .8);
  if (po.apron) cel(ctx, APRON, m.apron, { ...co, rim: null });
  ctx.restore();
  const hN = pt([0, 0], Math.PI + (po.lean || 0) * 1.1, 655);
  head(ctx, { x: hN[0] + (po.headDX || 0), y: hN[1] + (po.headDY || 0), s: 1, m, view: po.head?.view || 'side', rot: po.head?.tilt || 0, expr: po.head?.expr, light: L, lw: lw, rim: o.rim });
  if (o.prop1) o.prop1(ctx, sh);
  const handF = arm(arms[1], 1);
  if (o.prop2) o.prop2(ctx, handF);
  ctx.restore();
}

// 3/4 bust (facing right) for MCU/CU. origin = head centre. opts: {apron, arms:'none'|'phoneChest'|'phoneMouth'|'phoneEar'|'phoneLap', screen draw}
const BUST = P('M-44,150 C-110,160 -176,190 -196,270 L-214,520 L210,520 L198,280 C186,200 130,160 70,148 Z');
const BHOOD = P('M-30,150 C-120,128 -190,160 -186,214 C-150,196 -90,186 -40,192 Z');
const BCOLLAR = P('M-44,128 C-20,160 40,162 70,124 L78,160 C44,200 -20,200 -54,166 Z');
const BAPRON = P('M-60,250 C-40,240 60,240 100,250 L120,520 L-80,520 Z');
const BAPRONSTRAP = [P('M-36,170 L-60,250 L-44,252 L-22,174 Z'), P('M66,160 L100,250 L84,252 L54,166 Z')];
const BZIP = P('M28,180 C34,280 40,400 44,520');
export function bust(ctx, o) {
  const m = o.m || model(o.set), s = o.s, lw = (o.lw ?? 2.4) / s, L = o.light || [5, -6];
  const co = { lx: L[0], ly: L[1], lw, rim: o.rim === false ? null : m.rim, rk: .35 };
  const br = o.breath || 0;
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s * (o.flip || 1), s);
  ctx.save(); ctx.translate(0, -22 - br * 6); ctx.scale(1, 1 + br * .01);
  cel(ctx, BHOOD, m.parka, { ...co, rim: null }); cel(ctx, BUST, m.parka, co);
  ctx.restore();
  // head sits on the neck; small tilt; collar and apron go over the neck
  head(ctx, { x: (o.hx || 0), y: (o.hy || 0) - br * 8, s: 1, m, view: '3q', rot: o.tilt || 0, expr: o.expr, light: L, lw, rim: o.rim });
  ctx.save(); ctx.translate(0, -22 - br * 6);
  cel(ctx, BCOLLAR, m.collar, { ...co, rim: null });
  if (o.apron) { cel(ctx, BAPRON, m.apron, { ...co, rim: null }); for (const p of BAPRONSTRAP) cel(ctx, p, m.apron, { ...co, rim: null }); }
  else stroke(ctx, BZIP, m.parka.l, lw);
  ctx.restore();
  // arms
  const A = o.arms || 'none';
  if (A === 'phoneChest' || A === 'phoneMouth' || A === 'phoneLow') {
    const py = A === 'phoneMouth' ? 150 : A === 'phoneLow' ? 420 : 330, px = A === 'phoneMouth' ? 80 : 60;
    const fore = tube([[-150, 520], [-40, py + 140], [px - 20, py + 40]], [110, 96, 80]);
    cel(ctx, fore, m.parka, co);
    phone(ctx, { x: px, y: py, w: 66, h: 132, rot: A === 'phoneMouth' ? -.5 : -.25, s: 1, screen: o.screen || '#0c1a1e', lw: lw * s, draw: o.draw });
    hand(ctx, [px - 26, py + 10], .9, m, lw, .95, L);
    const fore2 = tube([[150, 520], [130, py + 160], [px + 26, py + 50]], [110, 96, 80]);
    cel(ctx, fore2, { ...m.parka, f: m.parka.f }, co);
    hand(ctx, [px + 20, py + 34], -.7, m, lw, .95, L);
  }
  if (A === 'phoneEar') {
    const up = tube([[-190, 520], [-210, 300], [-120, 150], [-74, 70]], [120, 110, 100, 86]);
    cel(ctx, up, m.parka, co);
    phone(ctx, { x: -64, y: 10, w: 30, h: 150, rot: .18, screen: null, lw: lw });
    hand(ctx, [-76, 30], 2.9, m, lw, 1.05, L);
  }
  ctx.restore();
}

// Seated, rear view (Mika's back), origin = hip centre on the bench
const BACK = P('M-150,-470 C-200,-440 -206,-340 -200,-200 C-196,-100 -186,-20 -176,40 L176,40 C186,-20 196,-100 200,-200 C206,-340 200,-440 150,-470 C80,-500 -80,-500 -150,-470 Z');
const BACKHOOD = P('M-120,-480 C-140,-400 -100,-350 0,-340 C100,-350 140,-400 120,-480 C60,-500 -60,-500 -120,-480 Z');
export function seatedBack(ctx, o) {
  const m = o.m || model(o.set), s = o.s, lw = (o.lw ?? 2.4) / s, L = o.light || [0, -6];
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s, s);
  cel(ctx, BACK, m.parka, { lx: L[0], ly: L[1], lw, rim: m.rim, rk: .35 });
  cel(ctx, BACKHOOD, m.parka, { lx: L[0], ly: L[1] * 1.5, lw, rim: null });
  headBack(ctx, { x: 0, y: -650 + (o.headDY || 0), s: 1, m, light: L, lw: lw * s, rot: o.tilt || 0 });
  ctx.restore();
}

export const POSES = {
  stand: { legs: [[-.02, -.02], [.04, .02]], arms: [[.05, .1], [-.05, .05]] },
  seated: { legs: [[1.45, .05, 0], [1.5, .15, 0]], arms: [[.35, 1.0], [.45, 1.2]], lean: .08 },
  seatedLean: { legs: [[1.45, .05, 0], [1.5, .15, 0]], arms: [[.35, 1.3], [.45, 1.45]], lean: .2 },
};
// walk cycle on twos: phase 0..1
export function walkPose(ph) {
  const a = Math.sin(ph * Math.PI * 2), b = Math.sin(ph * Math.PI * 2 + Math.PI);
  const leg = (x) => [x * .42, x * .42 - Math.max(0, -x) * .55 - .08, x < 0 ? -x * .3 : 0];
  return { legs: [leg(a), leg(b)], arms: [[b * .32, b * .32 + .3], [a * .32, a * .32 + .3]], lean: .07, headDY: Math.abs(a) * -10 };
}
