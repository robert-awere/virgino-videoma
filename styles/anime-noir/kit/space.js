// Projected 3D set: model a place in world centimetres, paint it from any camera, place rigs in exact perspective.
// World: x right, y up (floor at your chosen FL, eye height 0 is convenient), z away from the default camera.
// cam: {pos:[x,y,z], yaw (0 looks +z, π/2 looks +x), pitch (+ looks down), f (px focal length), cx, cy (principal point)}
// From "One Load" (films/one-load/src/plates.js). No dependencies.

export function view(cam, p) {   // world → view space (x right, y up, z depth)
  const dx = p[0] - cam.pos[0], dy = p[1] - cam.pos[1], dz = p[2] - cam.pos[2], cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
  const x = dx * cy - dz * sy, z1 = dx * sy + dz * cy, cp = Math.cos(cam.pitch || 0), sp = Math.sin(cam.pitch || 0);
  return [x, dy * cp + z1 * sp, -dy * sp + z1 * cp];
}
// world → [screen x, screen y, depth]; depth < NEAR means behind the camera
export const proj = (cam, p) => { const v = view(cam, p); return [cam.cx + cam.f * v[0] / v[2], cam.cy - cam.f * v[1] / v[2], v[2]]; };
// screen scale for a character rig standing at world point p (rig height `rigUnits` ≈ `cm` tall)
export const rigScale = (cam, p, cm = 165, rigUnits = 1600) => cam.f / view(cam, p)[2] * (cm / rigUnits);
// look-at camera: from pos toward target, focal f, principal point at the canvas centre (w×h)
export function lookAt(pos, tg, f, w = 2112, h = 1188) {
  const d = tg.map((v, i) => v - pos[i]);
  return { pos, yaw: Math.atan2(d[0], d[2]), pitch: Math.atan2(-d[1], Math.hypot(d[0], d[2])), f, cx: w / 2, cy: h / 2 };
}

export const NEAR = 8;
// Sutherland–Hodgman clip against z > NEAR in view space; returns screen points
export function clipPoly(cam, pts) {
  const V = pts.map(p => view(cam, p)), out = [];
  for (let i = 0; i < V.length; i++) {
    const a = V[i], b = V[(i + 1) % V.length], ain = a[2] > NEAR, bin = b[2] > NEAR;
    if (ain) out.push(a);
    if (ain !== bin) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); }
  }
  return out.map(v => [cam.cx + cam.f * v[0] / v[2], cam.cy - cam.f * v[1] / v[2]]);
}
// fill a world polygon (any convex/planar point list); returns false when fully clipped
export function poly(k, cam, pts, fillStyle) {
  const s = clipPoly(cam, pts); if (s.length < 3) return false;
  k.beginPath(); s.forEach(([x, y], i) => i ? k.lineTo(x, y) : k.moveTo(x, y)); k.closePath();
  if (fillStyle) { k.fillStyle = fillStyle; k.fill(); } return true;
}
export function line(k, cam, a, b, col, w) {
  const s = clipPoly(cam, [a, b, b]); if (s.length < 2) return;
  k.strokeStyle = col; k.lineWidth = w; k.beginPath(); k.moveTo(s[0][0], s[0][1]); k.lineTo(s[1][0], s[1][1]); k.stroke();
}
const L3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// map an image (canvas/sprite) onto a world quad [TL, TR, BR, BL] in vertical strips: exact at strip corners, walls stay straight.
// TL→TR is the image's x axis; for a face seen from +x, put the smaller z on the left.
export function drawFace(k, cam, Q, img, strips = 14) {
  const sw = img.width / strips, sh = img.height;
  for (let i = 0; i < strips; i++) {
    const a = L3(Q[0], Q[1], i / strips), b = L3(Q[0], Q[1], (i + 1) / strips), c = L3(Q[3], Q[2], i / strips);
    const A = proj(cam, a), B = proj(cam, b), C = proj(cam, c); if (A[2] < NEAR || B[2] < NEAR || C[2] < NEAR) continue;
    k.save(); k.transform((B[0] - A[0]) / sw, (B[1] - A[1]) / sw, (C[0] - A[0]) / sh, (C[1] - A[1]) / sh, A[0], A[1]);
    k.drawImage(img, i * sw, 0, sw + .8, sh, 0, 0, sw + .8, sh); k.restore();
  }
}
// axis-aligned box [x0,x1]×[y0,y1]×[z0,z1]; fills: {top, front (−z face), back, left (−x), right (+x), bottom}; only faces turned to the camera are drawn
export function box(k, cam, [x0, x1], [y0, y1], [z0, z1], fills) {
  const F = {
    left: [[x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [x0, y0, z1]], right: [[x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [x1, y0, z0]],
    front: [[x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]], back: [[x1, y1, z1], [x0, y1, z1], [x0, y0, z1], [x1, y0, z1]],
    top: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], bottom: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
  };
  const P = cam.pos, facing = { left: P[0] < x0, right: P[0] > x1, front: P[2] < z0, back: P[2] > z1, top: P[1] > y1, bottom: P[1] < y0 };
  for (const n of ['bottom', 'back', 'left', 'right', 'top', 'front']) if (fills[n] && facing[n]) poly(k, cam, F[n], fills[n]);
  return F;
}
// 2D view of a pre-painted plate (plate px → screen): pan/zoom a still plate as a camera move; returns the matrix used
export function plateView(k, plate, { at = [plate.width / 2, plate.height / 2], z = 1, W = 1920, H = 1080 } = {}) {
  const s = Math.max(W / plate.width, H / plate.height) * z; k.setTransform(s, 0, 0, s, W / 2 - at[0] * s, H / 2 - at[1] * s); return k.getTransform();
}
