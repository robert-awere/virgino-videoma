// 14-segment LED readout (appliance timers, clocks, lift floors). Draws text with its top-left at (x,y); returns the width.
// o: {w, h (digit size), t (segment thickness), col (lit colour, default the style's amber), ghost (unlit segment colour or null),
//     skew (italic shear), lit(i) → 0..1 per character (blink, flicker, power-on)}
// From "One Load" (films/one-load/src/props.js). No dependencies. Add glyphs to SEGS as needed.
// segments: a b c d e f outer ring · g1 g2 centre bar halves · h j upper diagonals · k m lower diagonals · i l centre verticals
export const SEGS = {
  '0': 'abcdef', '1': 'bc', '2': 'abg1g2ed', '3': 'abcdg2g1', '4': 'fg1g2bc', '5': 'afg1g2cd', '6': 'afedcg1g2', '7': 'abc', '8': 'abcdefg1g2', '9': 'abcdfg1g2',
  A: 'abcefg1g2', B: 'abcdg2il', C: 'adef', D: 'abcdil', E: 'adefg1', F: 'aefg1', G: 'acdefg2', H: 'bcefg1g2', I: 'adil', J: 'bcde', K: 'efg1jm', L: 'def',
  M: 'bcefhj', N: 'bcefhm', O: 'abcdef', P: 'abefg1g2', R: 'abefg1g2m', S: 'afg1g2cd', T: 'ail', U: 'bcdef', V: 'efjk', W: 'bcefkm', X: 'hjkm', Y: 'hjl', Z: 'adjk',
  '-': 'g1g2', ' ': '',   // ':' and '.' are drawn as dots
};
const ALL = ['a', 'b', 'c', 'd', 'e', 'f', 'g1', 'g2', 'h', 'i', 'j', 'k', 'l', 'm'];
const parse = s => { const o = []; for (let i = 0; i < s.length; i++) { if (s[i] === 'g') { o.push('g' + s[i + 1]); i++; } else o.push(s[i]); } return o; };
const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
function segLines(w, h) {
  const TL = [0, 0], TR = [w, 0], ML = [0, h / 2], MR = [w, h / 2], BL = [0, h], BR = [w, h], TC = [w / 2, 0], MC = [w / 2, h / 2], BC = [w / 2, h];
  return { a: [TL, TR], b: [TR, MR], c: [MR, BR], d: [BL, BR], e: [ML, BL], f: [TL, ML], g1: [ML, MC], g2: [MC, MR], h: [TL, MC], i: [TC, MC], j: [TR, MC], k: [MC, BL], l: [MC, BC], m: [MC, BR] };
}
export function led(k, text, x, y, o = {}) {
  const w = o.w ?? 40, h = o.h ?? 70, th = o.t ?? w * .16, gap = th * .7, pitch = w * 1.55, L = segLines(w, h), sk = o.skew ?? .12;
  k.save(); k.translate(x, y); k.transform(1, 0, -sk, 1, 0, 0); k.lineCap = 'round'; k.lineWidth = th;
  [...text].forEach((ch, i) => {
    const on = new Set(parse(SEGS[ch.toUpperCase()] ?? '')), lit = o.lit ? o.lit(i) : 1;
    if (ch === ':' || ch === '.') {
      k.fillStyle = lit > 0 ? rgba(o.col || '#ffb347', Math.min(1, lit)) : (o.ghost || 'transparent');
      for (const dy of ch === ':' ? [h * .28, h * .72] : [h - th / 2]) { k.beginPath(); k.arc(i * pitch + w / 2, dy, th * .6, 0, 7); k.fill(); }
      return;
    }
    for (const s of ALL) {
      const [p, q] = L[s], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), ux = dx / l * gap, uy = dy / l * gap;
      const isOn = on.has(s) && lit > 0;
      if (!isOn && !o.ghost) continue;
      k.strokeStyle = isOn ? rgba(o.col || '#ffb347', Math.min(1, lit)) : o.ghost; k.beginPath();
      k.moveTo(i * pitch + p[0] + ux, p[1] + uy); k.lineTo(i * pitch + q[0] - ux, q[1] - uy); k.stroke();
    }
  });
  k.restore(); return text.length * pitch;
}
