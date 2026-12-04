import { head, headBack, bust, figureSide, POSES, cup } from './rig.js';
import { model, C } from './pal.js';
import { shirtFlat } from './props.js';
const lab = (k, t, x, y, sz = 22) => { k.fillStyle = '#3a3a44'; k.font = `500 ${sz}px "Barlow SC"`; k.fillText(t, x, y); };

// Model sheets: page 1 Nia, page 2 Sam + the regular. Drawn with the film's own rig.
export function modelSheet(k, W, H, page = 1) {
  k.fillStyle = '#e9e4d8'; k.fillRect(0, 0, W, H);
  k.fillStyle = '#2a2a33'; k.font = '600 34px "Barlow SC"';
  if (page === 1) {
    k.fillText('NIA — MODEL SHEET  ·  "ONE LOAD"', 40, 56); lab(k, '22 · bakery shift worker · curly hair in a puff, teal tie · long teal-green coat over a grey sweatshirt · white trainers', 40, 90, 20);
    figureSide(k, { who: 'nia', x: 170, y: 640, s: .36, set: 'base', pose: { ...POSES.stand, head: { view: '3q' } } }); lab(k, '3/4 (coat)', 120, 1040);
    figureSide(k, { who: 'nia', x: 400, y: 640, s: .36, set: 'base', pose: { ...POSES.stand, head: { view: 'side' } } }); lab(k, 'side', 380, 1040);
    figureSide(k, { who: 'nia', x: 640, y: 640, s: .36, set: 'base', flip: -1, outfit: 'top', pose: { ...POSES.stand, head: { view: '3q' } } }); lab(k, '3/4 L (coat off)', 560, 1040);
    k.save(); k.translate(860, 380); headBack(k, { who: 'nia', x: 0, y: 0, s: .9, set: 'base' }); k.restore(); lab(k, 'back', 830, 560);
    figureSide(k, { who: 'nia', x: 860, y: 900, s: .26, set: 'base', outfit: 'coat', pose: { ...POSES.seatedHunch, head: { view: 'side', expr: { lid: .5, look: [0, 1], brow: .5, mouth: 'flat' } } } }); lab(k, 'key pose: seated, coat on', 760, 1040);
    const ex = [['neutral', { mouth: 'closed' }], ['joking (deadpan)', { mouth: 'smirk', lid: .35, brow: -.15, look: [.4, 0] }], ['tired, eyes down', { lid: .6, look: [0, 1], mouth: 'flat', brow: .5 }],
      ['stuck', { brow: .9, lid: .3, mouth: 'sad', look: [.6, .2] }], ['small laugh', { lid: .45, mouth: 'smile', brow: -.1 }], ['asking', { mouth: 'open', brow: .7, look: [-.3, -.1] }]];
    ex.forEach(([n, e], i) => { const x = 1150 + (i % 3) * 260, y = 250 + Math.floor(i / 3) * 320; head(k, { who: 'nia', x, y, s: .95, expr: e, set: 'base', lw: 2.6 }); lab(k, n, x - 60, y + 165); });
    const m = model('base', 'nia');
    [['skin', m.skin.f], ['skin sh', m.skin.s], ['hair', m.hair.f], ['sheen', m.hair.h], ['tie', m.tie.f], ['coat', m.coat.f], ['coat sh', m.coat.s], ['sweat', m.top.f], ['legs', m.legs.f], ['shirt', C.shirt], ['AMBER', C.amber]]
      .forEach(([n, c], i) => { const x = 1060 + i * 76, y = 930; k.fillStyle = c; k.fillRect(x, y, 62, 62); k.strokeStyle = '#333'; k.strokeRect(x, y, 62, 62); lab(k, n, x, y + 84, 15); });
    shirtFlat(k, 1780, 830, .32, 'base'); lab(k, 'uniform shirt (badge NIA)', 1660, 900, 15);
  } else {
    k.fillText('SAM + THE REGULAR — MODEL SHEET  ·  "ONE LOAD"', 40, 56); lab(k, 'Sam: Nia\'s friend · slate beanie, denim jacket with cream sherpa collar · steady, dry · the regular: silent, plum cardigan, glasses', 40, 90, 20);
    figureSide(k, { who: 'sam', x: 170, y: 640, s: .38, set: 'base', pose: { ...POSES.stand, head: { view: '3q' } } }); lab(k, 'Sam 3/4', 130, 1040);
    figureSide(k, { who: 'sam', x: 400, y: 640, s: .38, set: 'base', pose: { ...POSES.stand, head: { view: 'side' } } }); lab(k, 'side', 380, 1040);
    k.save(); headBack(k, { who: 'sam', x: 600, y: 380, s: .9, set: 'base' }); k.restore(); lab(k, 'back', 570, 560);
    figureSide(k, { who: 'reg', x: 820, y: 660, s: .34, set: 'base', pose: { ...POSES.stand, head: { view: '3q', expr: { mouth: 'smile', lid: .3 } } } }); lab(k, 'the regular', 760, 1040);
    const ex = [['neutral', { mouth: 'closed' }], ['dry joke', { mouth: 'smirk', lid: .3, brow: -.2 }], ['listening', { lid: .25, look: [-.4, .2], brow: .25 }], ['yeah, course', { mouth: 'small', lid: .2, brow: .15 }]];
    ex.forEach(([n, e], i) => { const x = 1150 + (i % 2) * 300, y = 260 + Math.floor(i / 2) * 330; head(k, { who: 'sam', x, y, s: .95, expr: e, set: 'base', lw: 2.6 }); lab(k, n, x - 50, y + 165); });
    bust(k, { who: 'sam', x: 1760, y: 380, s: .5, set: 'base', arms: 'cup', expr: { mouth: 'closed' } }); lab(k, 'with the tea', 1700, 680);
    const m = model('base', 'sam');
    [['skin', m.skin.f], ['hat', m.hat.f], ['denim', m.coat.f], ['denim sh', m.coat.s], ['sherpa', m.collar.f], ['jeans', m.legs.f]]
      .forEach(([n, c], i) => { const x = 1100 + i * 80, y = 930; k.fillStyle = c; k.fillRect(x, y, 62, 62); k.strokeStyle = '#333'; k.strokeRect(x, y, 62, 62); lab(k, n, x, y + 84, 15); });
    cup(k, 1650, 960, .8, 2.4);
  }
}
