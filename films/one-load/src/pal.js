// Colour models (色指定) per character and lighting set. Sets multiply lit/shadow/line separately; skin gets a
// milder version of the same shift so faces never turn blue-grey.
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toh = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mul = (h, m) => toh(hx(h).map((v, i) => v * m[i]));
export const mix = (a, b, t) => { const A = hx(a), B = hx(b); return toh(A.map((v, i) => v + (B[i] - v) * t)); };
export const rgba = (h, a) => { const c = hx(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

export const C = {
  ink: '#0d1426', ink2: '#141c33', ink3: '#1d2846', ink4: '#26355a',
  teal: '#5fa39c', teal2: '#9fd1c6', tealDk: '#2e5a5e', tealGlow: '#bfeee2',
  amber: '#ffb347', amberDk: '#c97a1e', amberHi: '#ffe0a8',   // washer 4's indicator: the film's only warm light
  cream: '#f4ecd0', fridge: '#dff3f0', enamel: '#d9e6ea', enamelSh: '#9fb3bf',
  shirt: '#ece6d4', shirtSh: '#b9b4a6', shirtLn: '#5b5848',
};

const EYES = { iris: '#3a2a26', irisHi: '#8a6a5a', pupil: '#120c0c', mouth: '#5a2a2e', lash: '#140c14', white: '#f6f1ea', blush: '#d77a74' };
const CHARS = {
  nia: {
    skin: { f: '#a8714f', s: '#7c4c3a', h: '#c48c68', l: '#3e2018' },
    hair: { f: '#1f1822', s: '#100c14', h: '#56708a', l: '#0a0710' },
    tie: { f: '#5fa39c', s: '#2e5a5e', h: '#8fc9c0', l: '#12262a' },
    coat: { f: '#35524f', s: '#1f3533', h: '#4f736e', l: '#112220' },
    collar: { f: '#2c4643', s: '#1a2e2c', h: '#46665f', l: '#0e1c1a' },
    top: { f: '#6b6f86', s: '#474a5e', h: '#8a8ea6', l: '#24263a' },      // sweatshirt under the coat
    legs: { f: '#22283a', s: '#151a28', h: '#363e56', l: '#0b0e18' },
    shoe: { f: '#d8dde2', s: '#9aa2ac', h: '#f2f5f7', l: '#3a404c' },
    sole: { f: '#e8ecef', s: '#a8b0b8', l: '#3a3d48' },
    ...EYES, blush: '#c96a64',
  },
  sam: {
    skin: { f: '#e0b896', s: '#b0846e', h: '#f2d2b4', l: '#5a3426' },
    hair: { f: '#2a2018', s: '#17110c', h: '#5a4a3c', l: '#120c08' },
    hat: { f: '#3e4a63', s: '#273046', h: '#56658a', l: '#141a2a' },
    coat: { f: '#3e5f86', s: '#263f5e', h: '#5a7ea8', l: '#16263c' },     // denim jacket
    collar: { f: '#d8d0bc', s: '#a59d8a', h: '#efe9da', l: '#5b5446' },  // sherpa collar
    top: { f: '#2c3448', s: '#1b2132', h: '#414c66', l: '#11162a' },
    legs: { f: '#202430', s: '#14171f', h: '#343a4c', l: '#0a0c12' },
    shoe: { f: '#2a2c36', s: '#17181f', h: '#444858', l: '#0a0b12' },
    sole: { f: '#c9ccd2', s: '#8e9199', l: '#3a3d48' },
    ...EYES, iris: '#2b3f4a', irisHi: '#6fa7a8',
  },
  reg: {   // the regular: an older woman, silent
    skin: { f: '#e8c2a8', s: '#b98d7c', h: '#f6dccb', l: '#6b3a2e' },
    hair: { f: '#b9bcc6', s: '#8a8e9c', h: '#e2e4ea', l: '#4a4e5c' },
    coat: { f: '#5a4a6a', s: '#3a2e48', h: '#76668a', l: '#1e1828' },     // plum cardigan
    collar: { f: '#6c5c7c', s: '#4a3e58', h: '#86769a', l: '#1e1828' },
    top: { f: '#5a4a6a', s: '#3a2e48', h: '#76668a', l: '#1e1828' },
    legs: { f: '#2e3446', s: '#1c2030', h: '#444c62', l: '#0e1220' },
    shoe: { f: '#1c1e28', s: '#101118', h: '#33364a', l: '#06070c' },
    sole: { f: '#5a5e6a', s: '#3a3d48', l: '#1a1c24' },
    ...EYES, iris: '#3a4a5a',
  },
};

// lit / shadow / line multipliers; skin gets the same shift at sk strength; rim colour
const SETS = {
  base: { lit: [1, 1, 1], sh: [1, 1, 1], ln: [1, 1, 1], sk: 1, rim: '#9fd1c6' },
  room: { lit: [.96, 1.0, 1.03], sh: [.84, .92, 1.06], ln: [1, 1, 1.05], sk: .35, rim: '#e6fbf6' },      // fluorescent tubes
  window: { lit: [.82, .95, 1.02], sh: [.68, .8, 1.0], ln: [.9, 1, 1.1], sk: .45, rim: '#9fe3d6' },     // by the street glass
  amber: { lit: [1.06, .97, .86], sh: [.86, .86, .98], ln: [1, .95, .95], sk: .8, rim: '#ffd59a' },      // lit by washer 4's END light
  dim: { lit: [.6, .7, .88], sh: [.45, .52, .74], ln: [.8, .9, 1.1], sk: .7, rim: '#5fa39c' },
};
const soften = (m, k) => m.map(v => 1 + (v - 1) * k);

export function model(set = 'room', who = 'nia') {
  const S = SETS[set] || SETS.room, B = CHARS[who] || CHARS.nia, out = { rim: S.rim, who };
  for (const k in B) {
    const v = B[k];
    if (typeof v === 'string') { out[k] = v; continue; }
    const lit = k === 'skin' ? soften(S.lit, S.sk) : S.lit, sh = k === 'skin' ? soften(S.sh, S.sk) : S.sh;
    out[k] = { f: mul(v.f, lit), s: v.s && mul(v.s, sh), h: v.h && mul(v.h, lit), l: v.l && mul(v.l, S.ln) };
  }
  return out;
}
