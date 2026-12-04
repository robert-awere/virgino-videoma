"""Score, foley, beds and voice for "2%", all placed from events.json (exported from timeline.js).
usage: python mix.py [--range a:b] [--out out/mix.wav]"""
import sys, json, os
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB', os.path.join(HERE, '../../..'))
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, click, clack, thump, step, whoosh, compress, limit

args = sys.argv[1:]; A, B = 0.0, None; OUT = os.path.join(HERE, 'out/mix.wav')
if '--range' in args: a, b = args[args.index('--range') + 1].split(':'); A, B = float(a), float(b)
if '--out' in args: OUT = args[args.index('--out') + 1]
data = json.load(open(os.path.join(HERE, 'events.json'))); DUR = data['dur']; EV = data['ev']
N = int(DUR * SR); rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)                         # effects + beds
VL = np.zeros(N); VR = np.zeros(N)                       # voice
ML = np.zeros(N); MR = np.zeros(N)                       # music
db = lambda d: 10 ** (d / 20)
def put(bl, br, x, at, g=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N or i + len(x) <= 0: return
    j0 = max(0, -i); x = x[j0:]; i = max(0, i); n = min(len(x), N - i)
    gl, gr = g * np.sqrt((1 - pan) / 2) * 1.414, g * np.sqrt((1 + pan) / 2) * 1.414
    bl[i:i + n] += x[:n] * gl; br[i:i + n] += x[:n] * gr
def ramp(t0, t1, fi=1.0, fo=1.0):
    e = np.zeros(N); tt = np.arange(N) / SR
    e[:] = np.clip((tt - t0) / max(fi, 1e-3), 0, 1) * np.clip((t1 - tt) / max(fo, 1e-3), 0, 1); return e

# ---------------- beds ----------------
def rainbed(seed):
    g = np.random.default_rng(seed); x = g.standard_normal(N)
    x = hp(lp(x, 7000), 250) * .5 + lp(g.standard_normal(N), 300, 2) * 1.2  # hiss + low body
    d = np.zeros(N); idx = g.integers(0, N, int(DUR * 60)); d[idx] = g.uniform(.2, 1, len(idx)) * g.choice([-1, 1], len(idx))
    d = hp(d, 1500) * .6                                                      # droplets
    mod = 1 + .15 * np.sin(np.arange(N) / SR * .37 + seed)
    return (x + d) * mod
rl, rr = rainbed(1), rainbed(2)
rlm, rrm = lp(rl, 650, 4), lp(rr, 650, 4)                                    # muffled (indoors / hush)
amb = {e['bed']: (e['t'], e['t1']) for e in EV if e['type'] == 'amb'}
def bed(name, fi=.6, fo=.6): a, b = amb[name]; return ramp(a, b, fi, fo)
ext = bed('rain_ext', .2, 1.2) * db(-17)
for e in EV:
    if e['type'] == 'amb' and e['bed'] == 'rain_ext' and e['t'] < 1: ext = ramp(0, 19.6, .05, 1.0) * db(-17)
ext = np.maximum(ext, ramp(71, 186, .3, 3) * db(-15))
ret = ramp(234, 300, 12, 6) * db(-17)
hush = ramp(184, 222, 3, .5) * db(-28)
shopr = ramp(19.0, 71.2, 1.0, .3) * db(-30)
L += rl * (ext + ret) + rlm * (hush + shopr); R += rr * (ext + ret) + rrm * (hush + shopr)
# fridge hum (shop)
tt = np.arange(N) / SR; hum = (np.sin(2 * np.pi * 50 * tt) * .5 + np.sin(2 * np.pi * 100 * tt) * .35 + np.sin(2 * np.pi * 150 * tt) * .2) + hp(lp(rng.standard_normal(N), 3000), 800) * .15
humenv = ramp(19.0, 71.2, 1.0, .4) * db(-30) * (1 + 1.2 * ramp(60, 66, 3, .5))   # swells when the phone goes face down
L += hum * humenv; R += hum * humenv
# city rise at the shelter: neon buzz, traffic rumble
cr = ramp(124, 160, 14, 1.5) * db(-26)
buzz = np.sign(np.sin(2 * np.pi * 120 * tt)) * .3; buzz = bp(buzz, 300, 2500)
traffic = lp(rng.standard_normal(N), 160, 2); traffic = traffic / (np.abs(traffic).max() + 1e-9)
L += (buzz * .5 + traffic) * cr; R += (buzz * .3 + traffic * .9) * cr
# near-silence: a faint room tone and a very high thin tone
ns = ramp(222, 246, .4, 3) * db(-52); L += np.sin(2 * np.pi * 3150 * tt) * ns + lp(rng.standard_normal(N), 300) * ns * 3; R += np.sin(2 * np.pi * 3151 * tt) * ns
L += lp(rng.standard_normal(N), 300) * ramp(184, 222, 2, .5) * db(-44); R += lp(rng.standard_normal(N), 300) * ramp(184, 222, 2, .5) * db(-44)

# ---------------- foley ----------------
def S(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
def tone(f, d, tau, h=(1,), v=1):
    x = sum(np.sin(2 * np.pi * f * (k + 1) * t_(d)) * a for k, a in enumerate(h)); return x * env_exp(d, tau) * v
def tap(): return bp(noise(.03), 1500, 6000) * env_exp(.03, .004) * .5
def delete(): return S(whoosh(.22, .6) * .5, tone(520, .12, .04, (1, .3), .25))
def rec(on=True): return tone(880 if on else 660, .09, .03, (1, .2), .3) + np.concatenate([np.zeros(int(.07 * SR)), tone(1320 if on else 990, .08, .03, (1,), .2)])[:int(.09 * SR)].__add__(0) if False else tone(880 if on else 660, .12, .04, (1, .25), .3)
def vibrate(d=.8):
    x = np.sin(2 * np.pi * 170 * t_(d)) * (np.sin(2 * np.pi * 9 * t_(d)) > -.2) + bp(noise(d), 100, 900) * .3
    return lp(x, 1200) * np.minimum(1, t_(d) / .02) * np.minimum(1, (d - t_(d)) / .05) * .6
def rattle(d=.45): return S(vibrate(d), hp(noise(d), 2000) * .2 * (np.sin(2 * np.pi * 85 * t_(d)) > .6))
def can(): return S(clack(1.3, .5) * .5, tone(2400, .08, .02, (1, .4), .08))
def coin(): return S(tone(3600, .25, .08, (1, .5, .25), .15), tone(5100, .2, .05, (1,), .08), click(1.5, .3) * .3)
def printer(): d = 1.1; return bp(noise(d), 1500, 5000) * (np.sin(2 * np.pi * 28 * t_(d)) > 0) * .25 * env_exp(d, .8)
def chime(): return S(tone(1318.5, 1.6, .6, (1, .1), .22), np.concatenate([np.zeros(int(.28 * SR)), tone(1046.5, 1.4, .55, (1, .1), .22)]))
def mop(): d = 1.2; return S(bp(noise(d), 600, 3000) * np.sin(np.pi * t_(d) / d) ** 2 * .22, tone(1900, .15, .05, (1,), .05))
def bucket(): d = .8; return S(lp(noise(d), 400) * np.sin(np.pi * t_(d) / d) * .3, clack(.7, .3) * .3)
def switch(): return clack(1.6, .9) * .7
def lights_off(): return S(thump(.5, 90) * .4, click(.6, .3) * .3)
def shutter(): d = 3.0; x = hp(noise(d), 300) * (np.sin(2 * np.pi * 11 * t_(d)) > .3) * .4 + lp(noise(d), 500) * .3; return x * np.minimum(1, t_(d) / .1) * np.minimum(1, (d - t_(d)) / .2)
def shutter_end(): return S(thump(1, 60) * .7, clack(.6, .6) * .4)
def wetstep(): return S(lp(step(.7), 2500) * .6, bp(noise(.08), 800, 4000) * env_exp(.08, .02) * .25)
def van():
    d = 3.2; tt_ = t_(d); f = 55 + 10 * np.sin(tt_); x = S(lp(S(np.sin(2 * np.pi * np.cumsum(f) / SR), brown(d) * .8), 700), hp(noise(d), 2000) * .5)[:len(tt_)]   # engine + tire hiss
    return x * np.exp(-((tt_ - 1.4) / .9) ** 2) * .7
def splash(): d = .9; return bp(noise(d), 500, 6000) * env_exp(d, .25) * .6
def bell_far(): return lp(S(tone(880, 2.5, .9, (1, .5, .3), .2), tone(1174, 2.2, .8, (1, .3), .12)), 2500) * .35
def scooter(): d = 2.4; tt_ = t_(d); x = np.sign(np.sin(2 * np.pi * (90 + 30 * tt_) * tt_)) * .3; return lp(x, 1500) * np.exp(-((tt_ - 1.2) / .7) ** 2) * .35
def drip(): return S(tone(1800, .12, .03, (1,), .2) * np.exp(-t_(.12) * 3), tone(900, .1, .03, (1,), .1))
def breath(): d = 1.4; return bp(noise(d), 300, 2500) * np.sin(np.pi * t_(d) / d) ** 2 * .12
def send(): return S(whoosh(.3, .5) * .35, tone(1568, .18, .06, (1, .2), .18))
def lowbat(): return tone(740, .14, .05, (1, .2), .2) + np.concatenate([np.zeros(int(.18 * SR)), tone(587, .16, .05, (1, .2), .2)])[:int(.14 * SR)] if False else tone(740, .16, .05, (1, .2), .2)
def tram_far(): d = 4.0; x = lp(brown(d), 200); return x * np.minimum(1, t_(len(x) / SR) / 3) * .4
def tram_arrive(): d = 8.0; tt_ = t_(d); x = S(lp(brown(d), 260) * .8, bp(noise(d), 2000, 6000) * .08 * (np.sin(2 * np.pi * 1.3 * tt_) > .9))[:len(tt_)]; return x * np.minimum(1, tt_ / 4) * np.minimum(1, (d - tt_) / .5) * .7
def tram_doors(): return S(tone(988, .5, .25, (1, .2), .25), np.concatenate([np.zeros(int(.35 * SR)), tone(784, .9, .4, (1, .2), .25)]))
def title_flicker(): return S(click(2.2, .3) * .15, hp(noise(.3), 4000) * env_exp(.3, .05) * .05)
FOL = {'tap': (tap, -8), 'delete': (delete, -10), 'rec_start': (lambda: rec(True), -16), 'rec_stop': (lambda: rec(False), -16), 'discard': (delete, -12),
  'lowbat': (lowbat, -14), 'title_flicker': (title_flicker, -12), 'can': (can, -12), 'coin': (coin, -10), 'printer': (printer, -14), 'chime': (chime, -9),
  'mop': (mop, -10), 'bucket': (bucket, -12), 'buzz': (rattle, -8), 'phone_down': (lambda: clack(.9, .5) * .6, -10), 'switch': (switch, -8), 'lights_off': (lights_off, -10),
  'shutter': (shutter, -9), 'shutter_end': (shutter_end, -8), 'step': (wetstep, -12), 'board_blip': (lambda: tone(1200, .1, .03, (1,), .2), -22),
  'sit': (lambda: thump(.4, 80) * .5, -12), 'phone_out': (lambda: bp(noise(.25), 800, 4000) * env_exp(.25, .07) * .4, -14), 'van': (van, -6), 'splash': (splash, -8),
  'neon_buzz': (lambda: bp(np.sign(np.sin(2 * np.pi * 120 * t_(1.4))), 200, 3000) * .2 * (rng.random(int(1.4 * SR)) > .02), -20), 'bell_far': (bell_far, -16), 'scooter': (scooter, -12),
  'drip': (drip, -12), 'breath': (breath, -14), 'send': (send, -14), 'vibrate': (vibrate, -6), 'pickup': (lambda: bp(noise(.3), 300, 3000) * env_exp(.3, .08) * .5, -12),
  'laugh_breath': (lambda: bp(noise(.5), 400, 3000) * (np.sin(2 * np.pi * 6 * t_(.5)) > 0) * env_exp(.5, .2) * .25, -14),
  'tram_far': (tram_far, -14), 'tram_arrive': (tram_arrive, -8), 'tram_doors': (tram_doors, -14), 'rain_on': (lambda: np.zeros(10), 0)}
for e in EV:
    if e['type'] in FOL: f, g = FOL[e['type']]; x = f(); pan = {'van': .3, 'tram_arrive': -.5, 'tram_far': -.6, 'scooter': .5, 'bell_far': -.4}.get(e['type'], (hash(e['t']) % 7 - 3) * .03)
    if e['type'] in FOL: put(L, R, x, e['t'], db(g), pan)

# ---------------- voice ----------------
vdir = os.path.join(HERE, 'voice'); voice_on = np.zeros(N)
ir = rng.standard_normal(int(.25 * SR)) * np.exp(-np.arange(int(.25 * SR)) / SR / .05) * .08; ir[0] = 1
for e in EV:
    if e['type'] != 'voice': continue
    x, sr = sf.read(os.path.join(vdir, e['id'] + '.wav')); x = x if x.ndim == 1 else x.mean(1); x = soxr.resample(x, sr, SR)
    x = compress(norm(x, .9), thr=.3, ratio=3)
    if e['fx'] == 'phone': x = bp(x, 380, 2800, 3); x = np.tanh(x * 2.2) * .55; g = db(-8 + e.get('gain', 0))
    elif e['fx'] == 'playback': x = bp(x, 550, 3500, 3); x = np.tanh(x * 3) * .4; g = db(-14)
    else: x = np.convolve(x, ir)[:len(x) + int(.1 * SR)]; g = db(-6)
    if e['id'] == 'm_take2': x = x * np.linspace(1, .55, len(x))                 # trails off
    put(VL, VR, x, e['t'], g, -.05 if e['who'] == 'M' else .05)
    i = int(e['t'] * SR); voice_on[i:i + len(x)] = 1

# ---------------- score (numpy FM / synth) ----------------
mid = lambda n: 440 * 2 ** ((n - 69) / 12)
def ep(n, d, v=.5):    # FM electric piano with a bell transient
    tt_ = t_(d + .6); f = mid(n); I = 1.6 * np.exp(-tt_ / .35) + .25
    x = np.sin(2 * np.pi * f * tt_ + I * np.sin(2 * np.pi * f * tt_)) + .25 * np.sin(2 * np.pi * f * 14 * tt_) * np.exp(-tt_ / .03)
    return x * np.exp(-tt_ / (1.2 + d * .3)) * np.minimum(1, (d + .6 - tt_) / .3) * v
def pad(ns, d, v=.2):
    tt_ = t_(d); x = sum(sum(2 * ((tt_ * mid(n) * (1 + dt) % 1) - .5) for dt in (-.004, .004)) for n in ns)
    return lp(x, 900) * np.minimum(1, tt_ / 2.5) * np.minimum(1, (d - tt_) / 2.5) * v / len(ns)
def bass(n, d, v=.5): tt_ = t_(d); f = mid(n); x = np.sin(2 * np.pi * f * tt_) + .35 * np.sin(4 * np.pi * f * tt_) + .2 * np.sin(6 * np.pi * f * tt_); return x * np.exp(-tt_ / .4) * v
def rim(): return S(bp(noise(.06), 1200, 5000) * env_exp(.06, .012) * .5, tone(1700, .05, .01, (1,), .2))
def hat(): return hp(noise(.04), 7000) * env_exp(.04, .008) * .25
BEAT = .75
mus = {e['cue']: (e['t'], e['t1']) for e in EV if e['type'] == 'mus'}
DMAJ9 = [50, 57, 61, 64, 66]; BM11 = [47, 54, 57, 61, 64]; GMAJ7 = [43, 50, 54, 57, 62]; A6SUS = [45, 52, 55, 59, 62]
a, b = mus['title']; [put(ML, MR, ep(n, 3.5, .35), a + .5 + k * .02, 1, (k - 2) * .15) for k, n in enumerate(DMAJ9)]
a, b = mus['routine']; prog = [DMAJ9, BM11, GMAJ7, A6SUS]; t = a; bar = 0
while t < b - .1:
    ch = prog[bar % 4]
    for k, n in enumerate(ch[1:]): put(ML, MR, ep(n + 12, .35, .18), t + BEAT * 1.5, 1, (k - 2) * .2); put(ML, MR, ep(n + 12, .3, .14), t + BEAT * 3.5, 1, (k - 2) * .2)
    put(ML, MR, bass(ch[0] - 12, .5, .5), t); put(ML, MR, bass(ch[0] - 12, .3, .35), t + BEAT * 1.5)
    for q in range(4): put(ML, MR, hat(), t + q * BEAT + BEAT / 2, .8, .3)
    put(ML, MR, rim(), t + BEAT, .7, -.1); put(ML, MR, rim(), t + 3 * BEAT, .7, -.1)
    t += 4 * BEAT; bar += 1
a, b = mus['pad']; put(ML, MR, pad([47, 54, 61, 62, 66], b - a + 2, .35), a)
a, b = mus['pulse']; put(ML, MR, pad([47, 54, 59, 61], b - a, .25), a)
t = a
while t < b - 2: put(ML, MR, bass(35, 1.4, .45 * (1 - (t - a) / (b - a) * .6)), t); t += 2 * BEAT
a, b = mus['outro']; prog = [([50, 57, 62, 66], 6), ([54, 57, 61, 64], 6), ([43, 55, 59, 62, 69], 6), ([45, 50, 57, 61, 66], 6), ([50, 57, 62, 64, 66], 9)]; t = a + 1
for ch, d in prog:
    for k, n in enumerate(ch): put(ML, MR, ep(n, d * .8, .22), t + k * .18, 1, (k - 2) * .18)
    t += d
# one soft synth-brass line in the last bars
tt_ = t_(10); f = np.interp(tt_, [0, 2.5, 5, 7.5, 10], [mid(66), mid(64), mid(62), mid(64), mid(64)]); br = sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) / k for k in (1, 2, 3, 4))
put(ML, MR, lp(br, 1800) * np.minimum(1, tt_ / 1.5) * np.minimum(1, (10 - tt_) / 3) * .12, 281, 1, .1)
# duck music 9 dB under voice (smoothed)
k = int(.25 * SR); sm = np.convolve(voice_on, np.ones(k) / k, 'same'); duck = 1 - (1 - db(-9)) * np.clip(sm * 1.5, 0, 1)
ML *= duck * db(-8); MR *= duck * db(-8)
bdk = 1 - (1 - db(-3)) * np.clip(sm * 1.5, 0, 1); L *= bdk; R *= bdk

mixL, mixR = L + VL + ML, R + VR + MR
mix = np.stack([mixL, mixR], 1); mix = mix / max(1, np.abs(mix).max() / .95)
if B is not None: mix = mix[int(A * SR):int(B * SR)]
os.makedirs(os.path.dirname(OUT), exist_ok=True); sf.write(OUT, mix.astype(np.float32), SR, subtype='FLOAT')
print(OUT, f'{len(mix) / SR:.2f}s', 'peak', round(float(np.abs(mix).max()), 3))
