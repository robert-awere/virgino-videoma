// Cel rendering: flat fill, hard shadow and highlight crescents, coloured outline.
// Shadow = shape − shape shifted toward the light; highlight/rim = shape − shape shifted away.
const BIG = (() => { const p = new Path2D(); p.rect(-1e5, -1e5, 2e5, 2e5); return p; })();
const shifted = (path, dx, dy) => { const p = new Path2D(BIG); p.addPath(path, new DOMMatrix().translate(dx, dy)); return p; };

export const P = d => new Path2D(d);

// c: {f fill, s shadow, h highlight, l line}; o: {lx, ly light offset (local units), hk highlight scale,
// rim colour, rk rim scale, lw line width (local units), noLine}
export function cel(ctx, path, c, o = {}) {
  const lx = o.lx ?? 6, ly = o.ly ?? -6;
  ctx.fillStyle = c.f; ctx.fill(path);
  if (c.s || c.h || o.rim) {
    ctx.save(); ctx.clip(path);
    if (c.s) { ctx.fillStyle = c.s; ctx.fill(shifted(path, lx, ly), 'evenodd'); }
    if (c.h) { const k = o.hk ?? .45; ctx.fillStyle = c.h; ctx.fill(shifted(path, -lx * k, -ly * k), 'evenodd'); }
    if (o.rim) { const k = o.rk ?? .4; ctx.fillStyle = o.rim; ctx.fill(shifted(path, (o.rx ?? -lx) * k, (o.ry ?? -ly) * k), 'evenodd'); }
    ctx.restore();
  }
  if (!o.noLine && c.l) { ctx.strokeStyle = c.l; ctx.lineWidth = o.lw ?? 2.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(path); }
}

export function stroke(ctx, path, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(path); }
export function fill(ctx, path, col) { ctx.fillStyle = col; ctx.fill(path); }

// A tapered tube through joints (limbs, sleeves). pts [[x,y]...], ws widths per point. Round ends.
export function tube(pts, ws) {
  const L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
    const w = ws[i] / 2; L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  const p = new Path2D(); p.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < n; i++) { const m = [(L[i - 1][0] + L[i][0]) / 2, (L[i - 1][1] + L[i][1]) / 2]; i === 1 ? p.lineTo(m[0], m[1]) : null; p.quadraticCurveTo(L[i - 1][0], L[i - 1][1], m[0], m[1]); }
  p.lineTo(L[n - 1][0], L[n - 1][1]);
  const e = pts[n - 1], ew = ws[n - 1] / 2, ang = Math.atan2(L[n - 1][1] - e[1], L[n - 1][0] - e[0]);
  p.arc(e[0], e[1], ew, ang, ang - Math.PI, true);
  for (let i = n - 1; i > 0; i--) { const m = [(R[i][0] + R[i - 1][0]) / 2, (R[i][1] + R[i - 1][1]) / 2]; p.quadraticCurveTo(R[i][0], R[i][1], m[0], m[1]); }
  p.lineTo(R[0][0], R[0][1]);
  const s = pts[0], sw = ws[0] / 2, a0 = Math.atan2(R[0][1] - s[1], R[0][0] - s[0]);
  p.arc(s[0], s[1], sw, a0, a0 - Math.PI, true); p.closePath();
  return p;
}

// forward kinematics: from root, segments [len, angle(rad, absolute)] → points
export function chain(root, segs) { const out = [root]; let [x, y] = root; for (const [l, a] of segs) { x += Math.cos(a) * l; y += Math.sin(a) * l; out.push([x, y]); } return out; }
