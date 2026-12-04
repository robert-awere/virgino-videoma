// Rain, glass drops, light bands, bokeh. Deterministic in t; drawn on ones (24 fps).
import { hash, mulberry } from '/core/lib.js';
import { rgba } from './pal.js';
// rain streaks in screen space. o: {n, len, speed, wind, a, col, w, seed, y0, y1, x0, x1}
export function rain(ctx, t, o = {}) {
  const n = o.n ?? 500, L = o.len ?? 40, sp = o.speed ?? 1900, wd = o.wind ?? .18, W = 1920, H = 1080, seed = o.seed ?? 1;
  const x0 = o.x0 ?? -100, x1 = o.x1 ?? W + 100, y0 = o.y0 ?? 0, y1 = o.y1 ?? H;
  ctx.save(); ctx.strokeStyle = rgba(o.col || '#bfe3e0', o.a ?? .22); ctx.lineWidth = o.w ?? 1.6; ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const h1 = hash(i * 1.7 + seed), h2 = hash(i * 3.1 + seed * 7), h3 = hash(i * .37 + seed * 3);
    const v = sp * (.8 + h3 * .4), span = (y1 - y0) + L;
    const y = y0 + ((h2 * span + t * v) % span) - L, x = x0 + h1 * (x1 - x0) + (y - y0) * wd;
    ctx.moveTo(x, y); ctx.lineTo(x + L * wd, y + L * (.7 + h3 * .6));
  }
  ctx.stroke(); ctx.restore();
}
// splash rings on a wet surface band
export function splashes(ctx, t, o = {}) {
  const n = o.n ?? 60, y0 = o.y0 ?? 800, y1 = o.y1 ?? 1080, seed = o.seed ?? 5;
  ctx.save(); ctx.strokeStyle = rgba(o.col || '#bfe3e0', o.a ?? .35); ctx.lineWidth = 1.5;
  for (let i = 0; i < n; i++) { const per = .5 + hash(i + seed) * .6, ph = ((t + hash(i * 2.3 + seed) * per) % per) / per;
    const k = Math.floor((t + hash(i * 2.3 + seed) * per) / per); const x = hash(i * 9.1 + k * 1.3 + seed) * 1920, y = y0 + hash(i * 4.7 + k * .7 + seed) * (y1 - y0), sc = .4 + (y - y0) / (y1 - y0) * .8;
    ctx.globalAlpha = (1 - ph) * (o.a ?? .35); ctx.beginPath(); ctx.ellipse(x, y, 4 + ph * 22 * sc, (2 + ph * 6) * sc, 0, 0, 7); ctx.stroke(); }
  ctx.restore();
}
// drops and runnels on glass in front of the lens (CU)
export function glassDrops(ctx, t, o = {}) {
  const R = mulberry(o.seed ?? 9); ctx.save();
  for (let i = 0; i < (o.n ?? 70); i++) {
    const x = R() * 1920, y0 = R() * 1080, r = 3 + R() * 9, slide = R() < .25 ? ((t * (20 + R() * 60)) % 1300) : 0, y = (y0 + slide) % 1180 - 50;
    const g = ctx.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r); g.addColorStop(0, rgba('#e8fff8', .35 * (o.a ?? 1))); g.addColorStop(.7, rgba('#9fd1c6', .1 * (o.a ?? 1))); g.addColorStop(1, rgba('#0d1426', .25 * (o.a ?? 1)));
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.15, 0, 0, 7); ctx.fill();
    if (slide) { ctx.strokeStyle = rgba('#bfeee2', .07 * (o.a ?? 1)); ctx.lineWidth = r * .8; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + Math.sin(i) * 4, Math.max(-50, y - 200)); ctx.stroke(); }
  }
  ctx.restore();
}
// a coloured light band sweeping across whatever is on ctx (source-atop on a layer)
export function band(ctx, p, o = {}) {
  if (p <= 0 || p >= 1) return; const W = 1920, x = -600 + p * (W + 1200);
  ctx.save(); ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createLinearGradient(x - 260, 0, x + 260, 0); g.addColorStop(0, rgba(o.col || '#bfeee2', 0)); g.addColorStop(.5, rgba(o.col || '#bfeee2', o.a ?? .25)); g.addColorStop(1, rgba(o.col || '#bfeee2', 0));
  ctx.setTransform(1, 0, -.35, 1, 0, 0); ctx.fillStyle = g; ctx.fillRect(x - 300, 0, 600 + 400, 1080); ctx.restore();
}
// bokeh discs for out-of-focus city
export function bokeh(ctx, t, o = {}) {
  const R = mulberry(o.seed ?? 3); ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < (o.n ?? 30); i++) { const x = R() * 2100 - 90 + (o.dx || 0), y = (o.y0 ?? 200) + R() * (o.h ?? 600), r = 20 + R() * 60, c = R() < .6 ? '#5fa39c' : R() < .6 ? '#8fb7d6' : '#bfeee2', a = (.08 + R() * .14) * (o.a ?? 1) * (.85 + .15 * Math.sin(t * .7 + i));
    ctx.fillStyle = rgba(c, a); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = rgba(c, a * 1.5); ctx.lineWidth = 2; ctx.stroke(); }
  ctx.restore();
}
