// Colour models (色指定) per lighting set. Base = neutral night interior; other sets multiply lit/shadow/line
// separately; skin is specified per set so faces never turn blue-grey.
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toh = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mul = (h, m) => toh(hx(h).map((v, i) => v * m[i]));
export const mix = (a, b, t) => { const A = hx(a), B = hx(b); return toh(A.map((v, i) => v + (B[i] - v) * t)); };
export const rgba = (h, a) => { const c = hx(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

export const C = {
  ink: '#0d1426', ink2: '#141c33', ink3: '#1d2846', ink4: '#26355a',
  teal: '#5fa39c', teal2: '#9fd1c6', tealDk: '#2e5a5e', tealGlow: '#bfeee2',
  amber: '#ffb347', amberDk: '#c97a1e', amberHi: '#ffe0a8',
  cream: '#f4ecd0', fridge: '#dff3f0',
};

const BASE = {
  skin: { f: '#efc9ae', s: '#c48f80', h: '#fbe3cf', l: '#6b3a2e' },
  hair: { f: '#1a2135', s: '#0e1322', h: '#3f7479', l: '#2a1838' },
  parka: { f: '#2a3b60', s: '#18233f', h: '#3d5584', l: '#0f1630' },
  apron: { f: '#4e6d55', s: '#2f4838', h: '#6c8d70', l: '#1f3127' },
  collar: { f: '#d8d0bc', s: '#a59d8a', h: '#efe9da', l: '#5b5446' },
  jeans: { f: '#2c3448', s: '#1b2132', h: '#414c66', l: '#11162a' },
  shoe: { f: '#222431', s: '#14151e', h: '#3a3d50', l: '#0a0b12' },
  sole: { f: '#c9ccd2', s: '#8e9199', l: '#3a3d48' },
  phone: { f: C.amber, s: C.amberDk, h: C.amberHi, l: '#6a3a0c' },
  iris: '#2b3f4a', irisHi: '#6fa7a8', pupil: '#0e1418', mouth: '#5a2a2e', lash: '#1a1020', white: '#f6f1ea', blush: '#e88a86',
};

// lit / shadow / line multipliers, explicit skin, rim colour
const SETS = {
  base: { lit: [1, 1, 1], sh: [1, 1, 1], ln: [1, 1, 1], rim: '#9fd1c6' },
  shop: { lit: [.98, 1.0, 1.02], sh: [.92, .95, 1.05], ln: [1, 1, 1], rim: '#e6fbf6',
    skin: { f: '#edc8ae', s: '#b98879', h: '#fbe6d4', l: '#6b3a2e' } },
  shopWarm: { lit: [1.04, .98, .9], sh: [.95, .9, .92], ln: [1, 1, 1], rim: '#ffd59a',
    skin: { f: '#f1c6a2', s: '#bf8670', h: '#ffe4c4', l: '#6b3a2e' } },
  street: { lit: [.8, .95, 1.0], sh: [.7, .82, 1.0], ln: [.9, 1, 1.1], rim: '#9fe3d6',
    skin: { f: '#d9b6a4', s: '#94707a', h: '#efd8c8', l: '#5a3236' } },
  shelter: { lit: [.86, .98, 1.0], sh: [.72, .84, 1.0], ln: [.9, 1, 1.1], rim: '#bff2e6',
    skin: { f: '#e2bfac', s: '#9c7680', h: '#f6e2d2', l: '#5e3438' } },
  phone: { lit: [.88, .98, 1.02], sh: [.6, .7, .95], ln: [.9, 1, 1.1], rim: '#9fd1c6',
    skin: { f: '#e6c7b8', s: '#8f6c79', h: '#fbeee2', l: '#55303a' } },
  dark: { lit: [.55, .65, .85], sh: [.4, .48, .7], ln: [.8, .9, 1.1], rim: '#5fa39c',
    skin: { f: '#9c8590', s: '#6a5668', h: '#b8a2aa', l: '#3a2232' } },
};

export function model(set = 'base') {
  const S = SETS[set] || SETS.base, out = { rim: S.rim };
  for (const k in BASE) {
    const v = BASE[k];
    if (typeof v === 'string') { out[k] = v; continue; }
    if (k === 'skin' && S.skin) { out[k] = S.skin; continue; }
    if (k === 'phone') { out[k] = v; continue; }                 // the amber accent never shifts
    out[k] = { f: mul(v.f, S.lit), s: v.s && mul(v.s, S.sh), h: v.h && mul(v.h, S.lit), l: v.l && mul(v.l, S.ln) };
  }
  if (set === 'dark') { out.white = '#a9aab8'; out.iris = '#1d2a33'; }
  return out;
}
