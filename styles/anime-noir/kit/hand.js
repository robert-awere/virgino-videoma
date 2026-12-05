// Fingered close-up hand in the anime-noir cel look (two-tone, line, light from upper right).
// Wrist at (x,y); fingers point along rot; sc scale (1 ≈ 200 px long); skin = a colour model {f, s, h, l}
// curl 0 flat … 1 fist; o: {thumb 0..1 opening, mirror (palm-side handedness)}. Back of the hand faces camera.
// From "One Load" (films/one-load/src/shots.js). Uses the style's cel engine.
import { cel, P, tube } from '/styles/anime-noir/demo/src/cel.js';

const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

export function bigHand(k, x, y, rot, sc, skin, curl = 0, o = {}) {
  const lw = 2.6 / sc, co = { lx: 5, ly: -6, lw, rim: null };
  k.save(); k.translate(x, y); k.rotate(rot); k.scale(sc, o.mirror ? -sc : sc);
  const th = o.thumb ?? .9;
  cel(k, tube([[22, -34], [50, -34 - 40 * th], [74 - 20 * curl, -40 - 56 * th]], [30, 26, 20]), skin, co);
  const F = [[-36, 62, -.16], [-12, 72, -.05], [12, 68, .05], [34, 54, .16]];   // [offset, length, splay] pinky→index reversed below
  for (const [fy, len, sp] of [...F].reverse()) {
    const l = len * (1 - .55 * curl), a1 = sp + curl * .35, a2 = a1 + curl * .6;
    const p0 = [96, fy * .9], p1 = [p0[0] + Math.cos(a1) * l * .55, p0[1] + Math.sin(a1) * l * .55], p2 = [p1[0] + Math.cos(a2) * l * .45, p1[1] + Math.sin(a2) * l * .45];
    cel(k, tube([p0, p1, p2], [24, 21, 17]), skin, co);
  }
  cel(k, P('M-6,-40 C30,-50 80,-48 102,-36 C112,-12 112,14 100,38 C76,50 30,50 -6,40 C-14,14 -14,-14 -6,-40 Z'), skin, co);
  for (const fy of [-30, -10, 10, 30]) { k.strokeStyle = rgba(skin.l, .35); k.lineWidth = lw * .8; k.beginPath(); k.moveTo(92, fy * .9 - 4); k.quadraticCurveTo(98, fy * .9, 92, fy * .9 + 4); k.stroke(); }
  k.restore();
}
