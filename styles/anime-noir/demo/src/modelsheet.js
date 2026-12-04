import { head, bust, figureSide, seatedBack, POSES, walkPose, phone } from './mika.js';
import { model, C } from './pal.js';
export function modelSheet(ctx, W, H) {
  ctx.fillStyle = '#e9e4d8'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#2a2a33'; ctx.font = '600 34px "Barlow SC"'; ctx.fillText('MIKA — MODEL SHEET  ·  "2%"', 40, 56);
  ctx.font = '500 22px "Barlow SC"';
  // turnaround: 3/4 R, profile R, 3/4 L, back
  const lab = (t, x, y) => { ctx.fillStyle = '#444'; ctx.fillText(t, x, y); };
  figureSide(ctx, { x: 170, y: 690, s: .38, pose: { ...POSES.stand, head: { view: '3q' } }, set: 'base' }); lab('3/4', 140, 1060);
  figureSide(ctx, { x: 400, y: 690, s: .38, pose: { ...POSES.stand, head: { view: 'side' } }, set: 'base' }); lab('side', 380, 1060);
  figureSide(ctx, { x: 630, y: 690, s: .38, flip: -1, pose: { ...POSES.stand, head: { view: '3q' } }, set: 'base' }); lab('3/4 L', 600, 1060);
  seatedBack(ctx, { x: 850, y: 690, s: .38, set: 'base' }); lab('back', 830, 1060);
  // expressions (heads)
  const ex = [['neutral', { mouth: 'closed' }], ['worried', { brow: 1, mouth: 'sad', look: [-.3, .5] }], ['eyes down', { lid: .55, look: [0, 1], mouth: 'flat', brow: .5 }],
    ['wince', { brow: .9, lid: .35, mouth: 'flat' }], ['small laugh', { lid: .3, mouth: 'smile', brow: -.2 }], ['speaking', { mouth: 'open', brow: .3 }]];
  ex.forEach(([n, e], i) => { const x = 1080 + (i % 3) * 280, y = 220 + Math.floor(i / 3) * 330; head(ctx, { x, y, s: 1.05, expr: e, set: 'base', lw: 2.6 }); lab(n, x - 40, y + 170); });
  // palette chips
  const m = model('base'); const chips = [['skin', m.skin.f], ['skin sh', m.skin.s], ['hair', m.hair.f], ['ring', m.hair.h], ['parka', m.parka.f], ['parka sh', m.parka.s], ['apron', m.apron.f], ['jeans', m.jeans.f], ['amber', C.amber], ['teal', C.teal], ['ink', C.ink2]];
  chips.forEach(([n, c], i) => { const x = 1080 + i * 72, y = 900; ctx.fillStyle = c; ctx.fillRect(x, y, 60, 60); ctx.strokeStyle = '#333'; ctx.strokeRect(x, y, 60, 60); ctx.fillStyle = '#333'; ctx.font = '500 15px "Barlow SC"'; ctx.fillText(n, x, y + 80); });
  phone(ctx, { x: 1880, y: 930, w: 50, h: 100, screen: '#123' });
}
