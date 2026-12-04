// Post: bloom from the emissive canvas (+ red-orange halation on the widest), faint chroma offset, very light
// scanlines, vignette. Restrained: noir, not VHS. Grain is added in ffmpeg.
import { mk } from './plates.js';
const S1 = mk(480, 270), S2 = mk(160, 90), s1 = S1.getContext('2d'), s2 = S2.getContext('2d');
let scan = null, vig = null;
export function post(ctx, E, o = {}) {
  const W = 1920, H = 1080;
  s1.filter = 'blur(6px)'; s1.clearRect(0, 0, 480, 270); s1.drawImage(E, 0, 0, 480, 270);
  s2.filter = 'blur(5px)'; s2.clearRect(0, 0, 160, 90); s2.drawImage(E, 0, 0, 160, 90);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = .55 * (o.bloom ?? 1); ctx.drawImage(S1, 0, 0, W, H);
  ctx.globalAlpha = .32 * (o.bloom ?? 1); ctx.filter = 'sepia(.6) saturate(1.4) hue-rotate(-15deg)'; ctx.drawImage(S2, 0, 0, W, H); ctx.filter = 'none';
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  if (!vig) { vig = mk(W, H); const v = vig.getContext('2d'), g = v.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * 1.05); g.addColorStop(0, 'rgba(4,6,14,0)'); g.addColorStop(1, 'rgba(4,6,14,.55)'); v.fillStyle = g; v.fillRect(0, 0, W, H); }
  ctx.drawImage(vig, 0, 0);
  if (!scan) { scan = mk(W, H); const v = scan.getContext('2d'); v.fillStyle = 'rgba(0,0,0,.05)'; for (let y = 0; y < H; y += 3) v.fillRect(0, y, W, 1); }
  ctx.drawImage(scan, 0, 0);
  ctx.restore();
}
