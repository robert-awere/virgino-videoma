import { modelSheet } from './modelsheet.js';
import { SCN, setPlates, setVdur } from './shots.js';
import { plateShelterWide, plateShop, plateCounter, plateShopFront, plateStreet, plateShelterLow, plateOut, mk } from './plates.js';
import { post } from './post.js';
import { SHOTS, LINES, SFX, AMB, MUS, DUR } from '../timeline.js';

const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const E = mk(960, 540), ectx = E.getContext('2d');
const q = new URLSearchParams(location.search);
const OFF = +(q.get('from') || 0), TO = +(q.get('to') || DUR);
window.DUR = TO - OFF;
let CUES = [];

export function buildCues(VD) {
  const raw = [];
  for (const L of LINES) {
    const d = VD[L.id] || 1.5;
    if (L.split) L.split.forEach(([o, txt], i) => raw.push({ t0: L.t + o, end: L.t + (i + 1 < L.split.length ? L.split[i + 1][0] : d), text: txt, who: L.who }));
    else raw.push({ t0: L.t, end: L.t + d, text: L.text, who: L.who });
  }
  raw.sort((a, b) => a.t0 - b.t0);
  return raw.map((c, i) => { const nx = raw[i + 1]?.t0 ?? 1e9; return { t0: +c.t0.toFixed(3), t1: +Math.min(nx - .04, Math.max(c.t0 + 1.8, c.end + .6)).toFixed(3), text: c.text, who: c.who }; });
}

function caption(k, t) {
  const c = CUES.find(c => t >= c.t0 && t < c.t1); if (!c) return null;
  k.save(); k.setTransform(1, 0, 0, 1, 0, 0); k.font = '600 58px "Barlow SC"'; k.textAlign = 'center'; k.textBaseline = 'alphabetic';
  const y = 1080 - 96, col = c.who === 'J' ? '#bfeee2' : '#f4ecd0';
  k.lineJoin = 'round'; k.shadowColor = 'rgba(0,0,0,.6)'; k.shadowBlur = 12; k.shadowOffsetY = 3;
  k.lineWidth = 10; k.strokeStyle = '#0a0e1a'; k.strokeText(c.text, 960, y); k.shadowColor = 'transparent'; k.fillStyle = col; k.fillText(c.text, 960, y);
  if (c.who === 'J') { const w = k.measureText(c.text).width; k.font = '600 30px "Barlow SC"'; k.fillStyle = 'rgba(10,14,26,.85)'; k.fillRect(960 - w / 2 - 78, y - 40, 60, 38); k.fillStyle = '#bfeee2'; k.textAlign = 'center'; k.fillText('JO', 960 - w / 2 - 48, y - 11); }
  k.restore(); return c;
}

window.SHOTS = SHOTS.map(s => ({ t0: s.t0, t1: s.t1 }));
window.render = (t) => {
  t = +(t + OFF).toFixed(4); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (q.get('test') === 'model') return modelSheet(ctx, 1920, 1080);
  const sh = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1920, 1080); ectx.setTransform(1, 0, 0, 1, 0, 0); ectx.fillStyle = '#000'; ectx.fillRect(0, 0, 960, 540);
  ctx.save(); ectx.save();
  SCN[sh.scene]({ x: ctx, e: ectx, t, lt: t - sh.t0, u: (t - sh.t0) / (sh.t1 - sh.t0), sh });
  ctx.restore(); ectx.restore(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (sh.scene !== 'black') post(ctx, E, {});
  if (q.get('nocap') !== '1') caption(ctx, t);
};

window.TEXTS_PURE = true;
window.TEXTS = (t) => {
  const out = [];
  if (t >= 16.5 && t < 20) out.push({ id: 'title', text: '2%', x0: 760, y0: 380, x1: 1160, y1: 700 });
  return out;
};

(async () => {
  await Promise.all(['600 20px "Barlow SC"', '500 20px "Barlow SC"', 'italic 900 20px "Barlow SC"'].map(f => document.fonts.load(f)));
  let VD = {}; try { VD = await (await fetch('voice/dur.json')).json(); } catch (e) { }
  setVdur(VD); CUES = buildCues(VD); window.CUES = CUES;
  if (q.get('test') !== 'model') {
    const shop = plateShop(true), out = plateOut();
    const blur = (src, px, s = 1) => { const c = mk(src.width * s, src.height * s), x = c.getContext('2d'); x.filter = `blur(${px}px)`; x.drawImage(src, 0, 0, c.width, c.height); return c; };
    setPlates({ shelterWide: plateShelterWide(), shop, shopFloor: shop, shopDark: plateShop(false), shopB: blur(shop.c, 18), shopBE: blur(shop.e, 10, .5),
      counter: plateCounter(), front: plateShopFront(), street: plateStreet(), low: plateShelterLow(), out, layer: mk(1920, 1080) });
  }
  // events for the mixer: foley, voice, beds, score
  window.EV = [
    ...SFX.map(s => ({ t: s.t, type: s.type })),
    ...LINES.map(L => ({ t: L.t, type: 'voice', id: L.id, who: L.who, fx: L.fx || null, gain: L.gain || 0, dur: VD[L.id] || 0 })),
    ...AMB.map(([t0, t1, type, g]) => ({ t: t0, type: 'amb', bed: type, t1, gain: g })),
    ...MUS.map(([t0, t1, cue]) => ({ t: t0, type: 'mus', cue, t1 })),
    ...SHOTS.map(s => ({ t: s.t0, type: 'cut', shot: s.id, scene: s.scene })),
    ...CUES.map(c => ({ t: c.t0, type: 'cue', t1: c.t1, text: c.text, who: c.who })),
  ].sort((a, b) => a.t - b.t);
  window.READY = true;
})();
