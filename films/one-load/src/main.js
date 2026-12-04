import { modelSheet } from './modelsheet.js';
import { mk } from './plates.js';
import { post } from './post.js';
import { SHOTS, LINES, SFX, AMB, MUS, DUR, TEXT_BOXES } from '../timeline.js';

const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const E = mk(960, 540), ectx = E.getContext('2d');
const q = new URLSearchParams(location.search);
window.DUR = DUR;
window.SHOTS = SHOTS.map(s => ({ t0: s.t0, t1: s.t1 }));   // chunk boundaries for fastvideo's cache
window.CACHE_SALT = 'one-load-v3';
let CUES = [], SCN = null;

// captions: one per line (or split part), held max(1.8 s, voice + 0.6 s), never overlapping the next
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
  const y = 1080 - 96, col = c.who === 'S' ? '#bfeee2' : '#f4ecd0';
  k.lineJoin = 'round'; k.shadowColor = 'rgba(0,0,0,.6)'; k.shadowBlur = 12; k.shadowOffsetY = 3;
  k.lineWidth = 10; k.strokeStyle = '#0a0e1a'; k.strokeText(c.text, 960, y); k.shadowColor = 'transparent'; k.fillStyle = col; k.fillText(c.text, 960, y);
  if (c.who === 'S') { const w = k.measureText(c.text).width; k.font = '600 30px "Barlow SC"'; k.fillStyle = 'rgba(10,14,26,.85)'; k.fillRect(960 - w / 2 - 96, y - 40, 78, 38); k.fillStyle = '#bfeee2'; k.textAlign = 'center'; k.fillText('SAM', 960 - w / 2 - 57, y - 11); }
  k.restore(); return c;
}

window.render = (t) => {
  t = +(+t).toFixed(4); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (q.get('test') === 'model') return modelSheet(ctx, 1920, 1080, +(q.get('page') || 1));
  const sh = SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1920, 1080); ectx.setTransform(1, 0, 0, 1, 0, 0); ectx.fillStyle = '#000'; ectx.fillRect(0, 0, 960, 540);
  ctx.save(); ectx.save();
  SCN[sh.scene]({ x: ctx, e: ectx, t, lt: t - sh.t0, u: (t - sh.t0) / (sh.t1 - sh.t0), sh });
  ctx.restore(); ectx.restore(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  post(ctx, E, { bloom: sh.bloom ?? 1 });
  if (q.get('nocap') !== '1') caption(ctx, t);
};

// every piece of readable text on screen (not the captions): boxes depend on t alone
window.TEXTS_PURE = true;
window.TEXTS = (t) => TEXT_BOXES.filter(b => t >= b.t0 && t < b.t1).map(b => ({ id: b.id, text: b.text, x0: b.box[0], y0: b.box[1], x1: b.box[2], y1: b.box[3], pass: b.pass }));

(async () => {
  await Promise.all(['600 20px "Barlow SC"', '500 20px "Barlow SC"', '700 20px "Barlow SC"', 'italic 900 20px "Barlow SC"'].map(f => document.fonts.load(f)));
  let VD = {}; try { VD = await (await fetch('voice/dur.json')).json(); } catch (e) { }
  CUES = buildCues(VD); window.CUES = CUES;
  if (q.get('test') !== 'model') {
    const S = await import('./shots.js'), Pl = await import('./plates.js');
    S.setVdur(VD); S.setPlates(Pl.buildPlates()); SCN = S.SCN;
  }
  // events for the mixer: foley, voice, beds, score, cuts, captions
  window.EV = [
    ...SFX.map(s => ({ t: s.t, type: s.type, ...(s.o || {}) })),
    ...LINES.map(L => ({ t: L.t, type: 'voice', id: L.id, who: L.who, gain: L.gain || 0, dur: VD[L.id] || 0 })),
    ...AMB.map(([t0, t1, type, g]) => ({ t: t0, type: 'amb', bed: type, t1, gain: g })),
    ...MUS.map(([t0, t1, cue]) => ({ t: t0, type: 'mus', cue, t1 })),
    ...SHOTS.map(s => ({ t: s.t0, type: 'cut', shot: s.id, scene: s.scene })),
    ...CUES.map(c => ({ t: c.t0, type: 'cue', t1: c.t1, text: c.text, who: c.who })),
  ].sort((a, b) => a.t - b.t);
  window.READY = true;
})();
