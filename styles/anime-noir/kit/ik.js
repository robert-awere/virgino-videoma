// Two-link arm IK for the side rig, and reach targets from world or screen points.
// Rig space: y down, shoulder at sh, upper arm l1, forearm l2 (the anime-noir side rig uses 290 / 270, shoulder ≈ 450 above the hip).
// Returns pose angles [A0, A1] where A = π/2 − direction (the rig's convention: 0 hangs straight down).
// From "One Load" (films/one-load/src/shots.js). No dependencies.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function ik(sh, tg, l1 = 290, l2 = 270, bend = 1) {
  const dx = tg[0] - sh[0], dy = tg[1] - sh[1], d = clamp(Math.hypot(dx, dy), 30, l1 + l2 - 2), base = Math.atan2(dy, dx);
  const a = bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), t1 = base + a, el = [sh[0] + l1 * Math.cos(t1), sh[1] + l1 * Math.sin(t1)];
  return [Math.PI / 2 - t1, Math.PI / 2 - Math.atan2(tg[1] - el[1], tg[0] - el[0])];
}
// shoulder position in rig space for a pose with lean (radians, + leans forward)
export const shoulder = (lean = 0, h = 450) => [h * Math.sin(lean), -h * Math.cos(lean)];

// Solve both arms of a pose toward screen targets.
// hip: rig origin on screen [x,y]; s: rig scale (rigScale); flip: +1 faces right, −1 faces left;
// reach: [backArmTarget, frontArmTarget], each a screen [x,y] or null to keep the pose's arm; defArms: fallback arm angles
export function reachPose(pose, hip, s, flip, reach, defArms = [[.1, .25], [-.1, .15]]) {
  const out = { ...pose }, sh = shoulder(pose.lean || 0), arms = [...(pose.arms || defArms)];
  (reach || []).forEach((q, i) => { if (q) arms[i] = ik(sh, [(q[0] - hip[0]) / s * flip, (q[1] - hip[1]) / s]); });
  out.arms = arms; return out;
}
// Place a rig in a projected world: returns {x, y, s, flip, pose} ready for the side rig.
// o: {at: world hip [x,y,z], dir: world facing vector (x,z used) or flip, sc, pose, reach: [world xyz | screen xy | null, …]}
// proj/rigScale come from space.js (passed in so this file stays dependency-free).
export function place(cam, o, { proj, rigScale }) {
  const p = proj(cam, o.at), s = rigScale(cam, o.at) * (o.sc || 1);
  let flip = o.flip;
  if (flip == null) { const a = proj(cam, [o.at[0] + (o.dir?.[0] || 1) * 30, o.at[1], o.at[2] + (o.dir?.[2] || 0) * 30]); flip = a[0] >= p[0] ? 1 : -1; }
  const reach = (o.reach || []).map(r => r ? (r.length === 3 ? proj(cam, r) : r) : null);
  return { x: p[0], y: p[1], s, flip, pose: reachPose(o.pose || {}, p, s, flip, reach) };
}
