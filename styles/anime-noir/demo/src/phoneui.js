// Phone screen UI (diegetic). Drawn in screen-local units: w×h of the phone's glass.
import { C, rgba } from './pal.js';
const F = (w, s) => `${w} ${s}px "Barlow SC"`;
export function statusBar(x, w, o) {
  x.fillStyle = rgba('#e8fff8', .85); x.font = F(600, w * .06); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(o.clock || '00:07', w * .07, w * .08);
  // battery glyph (amber accent) + %
  const bx = w * .72, by = w * .055, bw = w * .11, bh = w * .05, pct = o.pct ?? 2, blink = o.blink ?? 1;
  x.strokeStyle = C.amber; x.lineWidth = w * .007; x.strokeRect(bx, by, bw, bh); x.fillStyle = C.amber; x.fillRect(bx + bw, by + bh * .3, w * .01, bh * .4);
  x.globalAlpha = blink; x.fillRect(bx + w * .006, by + w * .006, Math.max(w * .008, (bw - w * .012) * pct / 100), bh - w * .012); x.globalAlpha = 1;
  x.fillStyle = C.amber; x.textAlign = 'right'; x.font = F(600, w * .06); x.fillText(pct + '%', bx - w * .02, w * .08);
}
function header(x, w, name) {
  x.fillStyle = '#0f1d24'; x.fillRect(0, w * .15, w, w * .17);
  x.fillStyle = C.teal; x.beginPath(); x.arc(w * .14, w * .235, w * .055, 0, 7); x.fill();
  x.fillStyle = '#0b1418'; x.font = F(600, w * .06); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('J', w * .14, w * .238);
  x.fillStyle = '#e8fff8'; x.textAlign = 'left'; x.font = F(600, w * .075); x.fillText(name, w * .24, w * .235);
}
function bubble(x, w, y, text, mine, o = {}) {
  x.font = F(500, w * .068); const lines = text.split('\n'); const tw = Math.max(...lines.map(l => x.measureText(l).width)), lh = w * .085;
  const bw = tw + w * .1, bh = lines.length * lh + w * .06, bx = mine ? w - bw - w * .05 : w * .05;
  x.fillStyle = mine ? '#2e5a5e' : '#1d2c33'; x.beginPath(); x.roundRect(bx, y, bw, bh, w * .04); x.fill();
  x.fillStyle = '#eef8f4'; x.textAlign = 'left'; x.textBaseline = 'middle'; lines.forEach((l, i) => x.fillText(l, bx + w * .05, y + w * .03 + lh * (i + .5)));
  if (o.meta) { x.fillStyle = rgba('#9fd1c6', .7); x.font = F(500, w * .045); x.textAlign = mine ? 'right' : 'left'; x.fillText(o.meta, mine ? bx + bw : bx, y + bh + w * .04); }
  return y + bh;
}
function wave(x, w, y, amp, t, n = 34, live = true) {
  for (let i = 0; i < n; i++) { const a = live ? amp[i] ?? 0 : amp; const hh = Math.max(w * .01, a * w * .12);
    x.fillStyle = C.teal2; x.fillRect(w * .1 + i * w * .8 / n, y - hh / 2, w * .8 / n * .55, hh); }
}
// screens: name → draw(x, w, h, s) with state s
export const SCREENS = {
  dark(x, w, h) { x.fillStyle = '#05080a'; x.fillRect(0, 0, w, h); },
  chat(x, w, h, s) {
    x.fillStyle = '#0a1418'; x.fillRect(0, 0, w, h); statusBar(x, w, s); header(x, w, 'Jo');
    let y = w * .45; x.fillStyle = rgba('#9fd1c6', .5); x.font = F(500, w * .045); x.textAlign = 'center'; x.fillText(s.day || 'Today', w / 2, y); y += w * .07;
    y = bubble(x, w, y, 'you around this week?\nno pressure x', false, { meta: s.read || 'Read 23:52' });
    if (s.sent) { y += w * .12; bubble(x, w, y, '▶  ▮▮▯▮▮▮▯▮▮  0:04', true, { meta: s.sent }); }
    // composer
    x.fillStyle = '#122027'; x.fillRect(0, h - w * .22, w, w * .22); x.fillStyle = '#1d2c33'; x.beginPath(); x.roundRect(w * .05, h - w * .17, w * .68, w * .12, w * .06); x.fill();
    x.fillStyle = rgba('#9fd1c6', .5); x.font = F(500, w * .055); x.textAlign = 'left'; x.fillText('Message', w * .1, h - w * .11);
    x.fillStyle = C.teal; x.beginPath(); x.arc(w * .86, h - w * .11, w * .07, 0, 7); x.fill(); micIcon(x, w * .86, h - w * .11, w * .03, '#0a1418');
    if (s.toast) { const a = s.toast; x.globalAlpha = a; x.fillStyle = '#1b1208'; x.beginPath(); x.roundRect(w * .08, w * .32, w * .84, w * .16, w * .03); x.fill(); x.strokeStyle = C.amber; x.lineWidth = w * .006; x.stroke();
      x.fillStyle = C.amber; x.font = F(600, w * .062); x.textAlign = 'center'; x.fillText('2% battery remaining', w / 2, w * .4); x.globalAlpha = 1; }
  },
  record(x, w, h, s) {
    SCREENS.chat(x, w, h, { ...s, toast: 0 });
    x.fillStyle = rgba('#05090b', .78); x.fillRect(0, h * .45, w, h * .55);
    x.fillStyle = '#e8fff8'; x.font = F(600, w * .07); x.textAlign = 'center'; x.fillText(s.label || 'Voice note to Jo', w / 2, h * .52);
    x.fillStyle = rgba('#9fd1c6', .7); x.font = F(500, w * .05); x.fillText(s.take ? 'take ' + s.take : '', w / 2, h * .57);
    wave(x, w, h * .67, s.amp || [], 0);
    x.fillStyle = '#e8fff8'; x.font = F(600, w * .085); x.fillText(s.timer || '0:00', w / 2, h * .77);
    // trash (left), record (centre), send (right)
    const ry = h * .88; x.fillStyle = s.rec ? '#d9665e' : C.teal; x.beginPath(); x.arc(w / 2, ry, w * .1 * (s.press ? .9 : 1), 0, 7); x.fill(); micIcon(x, w / 2, ry, w * .04, '#0a1418');
    trashIcon(x, w * .18, ry, w * .045, s.trashHot ? '#ffd0c8' : rgba('#e8fff8', .8));
    x.fillStyle = s.sendHot ? C.teal2 : rgba('#9fd1c6', .7); x.beginPath(); x.moveTo(w * .78, ry - w * .045); x.lineTo(w * .87, ry); x.lineTo(w * .78, ry + w * .045); x.lineTo(w * .8, ry); x.fill();
    if (s.banner) { x.fillStyle = rgba('#0f1d24', .95); x.beginPath(); x.roundRect(w * .12, h * .38, w * .76, w * .14, w * .03); x.fill(); x.fillStyle = '#e8fff8'; x.font = F(600, w * .062); x.fillText(s.banner, w / 2, h * .38 + w * .07); }
  },
  calling(x, w, h, s) {
    x.fillStyle = '#0a1418'; x.fillRect(0, 0, w, h); statusBar(x, w, s);
    const r = w * .16 * (1 + .05 * Math.sin((s.lt || 0) * 9)); x.fillStyle = rgba(C.teal, .25); x.beginPath(); x.arc(w / 2, h * .34, r * 1.4, 0, 7); x.fill();
    x.fillStyle = C.teal; x.beginPath(); x.arc(w / 2, h * .34, w * .16, 0, 7); x.fill(); x.fillStyle = '#0b1418'; x.font = F(600, w * .16); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('J', w / 2, h * .345);
    x.fillStyle = '#e8fff8'; x.font = F(600, w * .1); x.fillText('Jo', w / 2, h * .52); x.fillStyle = rgba('#9fd1c6', .8); x.font = F(500, w * .06); x.fillText(s.sub || 'calling…', w / 2, h * .58);
    x.fillStyle = '#d9665e'; x.beginPath(); x.arc(w * .27, h * .82, w * .09, 0, 7); x.fill(); x.fillStyle = '#5fbf8f'; x.beginPath(); x.arc(w * .73, h * .82, w * .09, 0, 7); x.fill();
  },
};
function micIcon(x, cx, cy, r, col) { x.fillStyle = col; x.beginPath(); x.roundRect(cx - r * .45, cy - r, r * .9, r * 1.4, r * .45); x.fill(); x.strokeStyle = col; x.lineWidth = r * .22; x.beginPath(); x.arc(cx, cy + r * .1, r * .75, .1, Math.PI - .1); x.stroke(); x.fillRect(cx - r * .1, cy + r * .8, r * .2, r * .4); }
function trashIcon(x, cx, cy, r, col) { x.fillStyle = col; x.fillRect(cx - r, cy - r * 1.1, r * 2, r * .25); x.fillRect(cx - r * .3, cy - r * 1.35, r * .6, r * .3); x.beginPath(); x.moveTo(cx - r * .8, cy - r * .75); x.lineTo(cx + r * .8, cy - r * .75); x.lineTo(cx + r * .62, cy + r * 1.1); x.lineTo(cx - r * .62, cy + r * 1.1); x.fill(); }
