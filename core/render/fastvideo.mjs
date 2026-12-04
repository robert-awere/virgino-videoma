// Fast, cached render: node core/render/fastvideo.mjs <film> [--out <film>/out/video.mp4] [--fps 24] [--size 1920x1080] [--workers N]
//   [--q 'k=v'] [--from S] [--to S] [--proxy] [--crf 14] [--preset medium] [--cache <dir>] [--fresh] [--capture auto|canvas|screenshot] [--chunk 8] [--grain 0]
// Same page contract and output as video.mjs (window.DUR, window.render(t), window.READY), plus three speed-ups:
//   1. Chunk cache. The film is cut into chunks (the page's shots when it exposes window.SHOTS = [{t0, t1}, …], otherwise --chunk-second
//      pieces); chunks longer than 2×--chunk are split at fixed points so workers stay balanced. Each chunk is encoded on its own and stored
//      in the cache under a key made from the encode settings and a hash of six sample frames (first, last and four between). On the next
//      run a chunk whose samples hash the same is reused without rendering, so editing one shot re-renders that shot only.
//      The samples catch nearly every edit (a colour, a pose, a caption, a camera move); an edit that changes only frames between two
//      samples is missed. --fresh ignores the cache; the page can also set window.CACHE_SALT (any string) to invalidate everything.
//   2. Canvas capture. When the page draws into one <canvas>, frames are read with canvas.toDataURL instead of a full-page screenshot
//      (about 4× less capture overhead). --capture screenshot forces the old way (needed when HTML/CSS layers sit over the canvas).
//   3. Range and proxy. --from/--to render part of the film (times in film seconds, snapped to frames). --proxy is a review preset:
//      12 fps, 960×540, x264 veryfast crf 26. Proxy chunks live in their own cache.
// --grain G adds mux.sh's film grain (ffmpeg noise c0s=G, temporal) inside each chunk's encode, so a final made with --grain 2 --crf 19
//   can be muxed with LEMO_MUX_VIDEO=copy (audio only, seconds instead of minutes).
// Workers default to the CPU count minus one (at least 1). The output is the joined chunks (stream copy), ready for mux.sh.
import fs from 'fs'; import os from 'os'; import path from 'path'; import crypto from 'crypto'; import { spawn, execFileSync } from 'child_process';
import { openDemo, closeServer, requireDemo, takeSize } from './page.mjs';
const args = process.argv.slice(2), has = k => args.includes(k), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PROXY = has('--proxy');
if (PROXY && !has('--size')) args.push('--size', '960x540');
const { w: W, h: H } = takeSize(args);
const dir = args[0]; requireDemo(dir);
const FPS = +opt('--fps', PROXY ? 12 : 24), Q = opt('--q', ''), CHUNK = +opt('--chunk', 8);
const WK = +opt('--workers', Math.max(1, os.cpus().length - 1));
const CRF = opt('--crf', PROXY ? '26' : '14'), PRESET = opt('--preset', PROXY ? 'veryfast' : 'medium'), CAP = opt('--capture', 'auto'), GRAIN = +opt('--grain', 0);
if (!(FPS > 0) || !Number.isInteger(WK) || WK < 1 || !(CHUNK > 0)) { console.error('bad --fps / --workers / --chunk'); process.exit(2); }
const out = path.resolve(opt('--out', path.join(dir, 'out', PROXY ? 'proxy.mp4' : 'video.mp4')));
const cache = path.resolve(opt('--cache', path.join(dir, '.cache', 'chunks'))), FRESH = has('--fresh');
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.mkdirSync(cache, { recursive: true });
const T0 = Date.now(), el = () => ((Date.now() - T0) / 1000).toFixed(1) + 's';

// in-page capture: the one canvas, scaled to the output size if its backing store differs
const CAPTURE = `window.__lemoCap = (q) => {
  const cs = document.querySelectorAll('canvas'); if (cs.length !== 1) return null;
  let c = cs[0];
  if (c.width !== ${W} || c.height !== ${H}) { const s = window.__lemoS ||= document.createElement('canvas'); s.width = ${W}; s.height = ${H};
    const k = s.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(c, 0, 0, ${W}, ${H}); c = s; }
  return c.toDataURL('image/jpeg', q);
};`;
async function open() {
  const o = await openDemo(dir, { w: W, h: H, q: Q });
  await o.page.evaluate(CAPTURE);
  return o;
}
const probe = await open();
const info = await probe.page.evaluate(() => ({
  DUR: window.DUR, SALT: String(window.CACHE_SALT ?? ''), canvases: document.querySelectorAll('canvas').length,
  shots: Array.isArray(window.SHOTS) ? window.SHOTS.map(s => [+s.t0, +s.t1]).filter(([a, b]) => b > a) : null,
}));
await probe.browser.close();
if (!(info.DUR > 0)) { console.error(`window.DUR must be a positive number of seconds (got ${info.DUR})`); process.exit(1); }
const useCanvas = CAP === 'canvas' || (CAP === 'auto' && info.canvases === 1);
if (CAP === 'canvas' && info.canvases !== 1) { console.error(`--capture canvas needs exactly one <canvas> (found ${info.canvases})`); process.exit(2); }

// chunk plan in frames: shot (or fixed) boundaries, long ones split at fixed points, clipped to --from/--to
const F0 = Math.max(0, Math.round(+opt('--from', 0) * FPS)), F1 = Math.min(Math.round(info.DUR * FPS), Math.round(+opt('--to', info.DUR) * FPS));
if (!(F1 > F0)) { console.error('empty range: --to must be after --from'); process.exit(2); }
let cuts = info.shots ? info.shots.flatMap(([a, b]) => [Math.round(a * FPS), Math.round(b * FPS)]) : [];
for (let f = 0; f < info.DUR * FPS; f += Math.round(CHUNK * FPS)) if (!info.shots) cuts.push(f);
cuts.push(0, Math.round(info.DUR * FPS)); cuts = [...new Set(cuts)].sort((a, b) => a - b);
const chunks = [];
for (let i = 0; i + 1 < cuts.length; i++) {
  const a = cuts[i], b = cuts[i + 1], max = Math.round(2 * CHUNK * FPS), n = Math.ceil((b - a) / max);
  for (let k = 0; k < n; k++) chunks.push([a + Math.round(k * (b - a) / n), a + Math.round((k + 1) * (b - a) / n)]);
}
const plan = chunks.map(([a, b]) => [Math.max(a, F0), Math.min(b, F1)]).filter(([a, b]) => b > a).map(([a, b], i) => ({ i, a, b }));
const samplesOf = ({ a, b }) => [...new Set([0, .2, .4, .6, .8, 1].map(u => Math.min(b - 1, a + Math.round(u * (b - 1 - a)))))];
const settings = JSON.stringify({ v: 1, W, H, FPS, CRF, PRESET, GRAIN, Q, SALT: info.SALT, cap: useCanvas });

let rendered = 0, reused = 0, framesDone = 0;
const queue = [...plan].sort((x, y) => (y.b - y.a) - (x.b - x.a));   // longest first: better balance
async function worker(w) {
  const { browser, page } = await open();
  const grab = async (f, q) => {
    if (useCanvas) { const s = await page.evaluate(([t, q]) => { window.render(t); return window.__lemoCap(q); }, [f / FPS, q]); return Buffer.from(s.slice(s.indexOf(',') + 1), 'base64'); }
    await page.evaluate(t => window.render(t), f / FPS); return page.screenshot({ type: 'jpeg', quality: Math.round(q * 100) });
  };
  const keyOf = hashes => crypto.createHash('sha256').update(settings).update(hashes.join(',')).digest('hex').slice(0, 24);
  for (let c; (c = queue.shift());) {
    const S = samplesOf(c), tag = `${c.a}-${c.b}`;
    // samples are hashed at a fixed low quality so the key does not depend on the encode settings' capture quality
    if (!FRESH) {
      const hs = []; for (const f of S) hs.push(crypto.createHash('sha1').update(await grab(f, .5)).digest('hex'));
      const key = keyOf(hs), file = path.join(cache, `${tag}_${key}.mp4`);
      if (fs.existsSync(file)) { c.file = file; reused++; framesDone += c.b - c.a; continue; }
      c.key = key;
    }
    const tmp = path.join(cache, `.${tag}.${process.pid}.${w}.mp4`), sampleHash = {};
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      ...(GRAIN > 0 ? ['-vf', `noise=c0s=${GRAIN}:allf=t`] : []), '-c:v', 'libx264', '-preset', PRESET, '-crf', CRF, '-pix_fmt', 'yuv420p', '-r', String(FPS), tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise(r => { ff.on('close', r); ff.on('error', () => r(-1)); });
    ff.stdin.on('error', () => {});
    for (let f = c.a; f < c.b; f++) {
      const buf = await grab(f, .95);
      if (!c.key && S.includes(f)) sampleHash[f] = crypto.createHash('sha1').update(await grab(f, .5)).digest('hex');
      if (!ff.stdin.write(buf)) await Promise.race([new Promise(r => ff.stdin.once('drain', r)), closed]);
      framesDone++;
    }
    ff.stdin.end(); const code = await closed;
    if (code !== 0) throw new Error(`ffmpeg failed on chunk ${tag} (exit ${code})`);
    const key = c.key || keyOf(S.map(f => sampleHash[f]));
    c.file = path.join(cache, `${tag}_${key}.mp4`); fs.renameSync(tmp, c.file); rendered++;
    console.log(`w${w} chunk ${tag} rendered  ${framesDone}/${F1 - F0} frames  ${el()}`);
  }
  await browser.close();
}
try { await Promise.all([...Array(Math.min(WK, plan.length))].map((_, w) => worker(w))); }
catch (e) { console.error('render stopped: ' + String(e.message || e).split('\n')[0]); closeServer(); process.exit(1); }
closeServer();
const list = path.join(cache, `.list.${process.pid}.txt`), tmpOut = out + `.${process.pid}.part.mp4`;
fs.writeFileSync(list, plan.map(c => `file '${c.file.replace(/'/g, "'\\''")}'`).join('\n'));
try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', tmpOut], { stdio: ['ignore', 'inherit', 'inherit'] }); }
catch { console.error('ffmpeg could not join the chunks (its message is above)'); process.exit(1); }
finally { fs.rmSync(list, { force: true }); }
fs.renameSync(tmpOut, out);
console.log(`done ${out}  ${F1 - F0} frames  ${plan.length} chunks (${rendered} rendered, ${reused} from cache)  capture ${useCanvas ? 'canvas' : 'screenshot'}  ${el()}`);
