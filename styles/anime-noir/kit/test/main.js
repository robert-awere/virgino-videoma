// Kit smoke test: a box room from a look-at camera, a sprite on a wall, a rig reaching a world point (IK), a fingered hand, an LED.
import { lookAt, proj, rigScale, box, poly, line, drawFace } from '../space.js';
import { place } from '../ik.js';
import { bigHand } from '../hand.js';
import { led } from '../led.js';
import { figureSide, POSES } from '/styles/anime-noir/demo/src/mika.js';
import { model } from '/styles/anime-noir/demo/src/pal.js';

const cv = document.getElementById('c'), k = cv.getContext('2d'), W = 1920, H = 1080;
const FL = -160, cam = lookAt([-150, 40, 0], [60, -60, 700], 900, W, H);
const sign = document.createElement('canvas'); sign.width = 400; sign.height = 160;
{ const s = sign.getContext('2d'); s.fillStyle = '#0d1426'; s.fillRect(0, 0, 400, 160); led(s, '12:45', 24, 30, { w: 48, h: 100, ghost: 'rgba(255,179,71,.08)' }); }
const PANEL = [[-60, 40, 900], [140, 40, 900], [140, -40, 900], [-60, -40, 900]];

window.DUR = 4;
window.render = t => {
  k.setTransform(1, 0, 0, 1, 0, 0); k.fillStyle = '#0d1426'; k.fillRect(0, 0, W, H);
  poly(k, cam, [[-300, FL, 100], [300, FL, 100], [300, FL, 1000], [-300, FL, 1000]], '#1a2540');            // floor
  poly(k, cam, [[-300, 150, 1000], [300, 150, 1000], [300, FL, 1000], [-300, FL, 1000]], '#26355a');       // back wall
  for (let z = 200; z <= 1000; z += 100) line(k, cam, [-300, FL, z], [300, FL, z], '#2c3b62', 2);
  drawFace(k, cam, [[-60, 40, 999], [140, 40, 999], [140, -40, 999], [-60, -40, 999]], sign);              // sprite on the wall
  box(k, cam, [120, 220], [FL, FL + 90], [500, 640], { top: '#5fa39c', front: '#3d6e70', left: '#2f5658' }); // counter
  const tgt = [150, FL + 90 + 4 + 20 * Math.sin(t * 2), 540];                                                   // a point on the counter
  const f = place(cam, { at: [40, FL + 86, 560], dir: [1, 0, 0], pose: POSES.stand, reach: [null, tgt] }, { proj, rigScale });
  figureSide(k, { set: 'base', ...f });
  const q = proj(cam, tgt); k.fillStyle = '#ffb347'; k.beginPath(); k.arc(q[0], q[1], 6, 0, 7); k.fill();
  bigHand(k, 1450, 820, -.4, 1.6, model('base').skin, (Math.sin(t * 1.5) + 1) / 2);
  led(k, (60 - Math.floor(t * 10)).toString().padStart(2, '0') + ' MIN', 1180, 120, { w: 44, h: 80, ghost: 'rgba(255,179,71,.1)' });
};
window.READY = true;
