"""Sound for "One Load": room beds, the washer drum as the clock (72 BPM), foley for every event, voices, and a plucked score
(nylon-string Karplus-Strong, modal kalimba/harp, sub, breath pad) moving D minor -> F major. Everything is placed from events.json
(exported from timeline.js). No samples, no third-party audio.
usage: python mix.py [--range a:b] [--out out/mix.wav]"""
import sys, json, os
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB', os.path.join(HERE, '../..'))
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, click, clack, thump, step, whoosh, creak, compress

args = sys.argv[1:]; A, B = 0.0, None; OUT = os.path.join(HERE, 'out/mix.wav')
if '--range' in args: a, b = args[args.index('--range') + 1].split(':'); A, B = float(a), float(b)
if '--out' in args: OUT = args[args.index('--out') + 1]
data = json.load(open(os.path.join(HERE, 'events.json'))); DUR = data['dur']; EV = data['ev']
N = int(round(DUR * SR)); rng = np.random.default_rng(7); TT = np.arange(N) / SR
L = np.zeros(N); R = np.zeros(N); VL = np.zeros(N); VR = np.zeros(N); ML = np.zeros(N); MR = np.zeros(N)
db = lambda d: 10 ** (d / 20)
BEAT = 60 / 72

def put(bl, br, x, at, g=1.0, pan=0.0):
    i = int(round(at * SR))
    if i >= N or i + len(x) <= 0: return
    j0 = max(0, -i); x = x[j0:]; i = max(0, i); n = min(len(x), N - i)
    gl, gr = g * np.sqrt((1 - pan) / 2) * 1.414, g * np.sqrt((1 + pan) / 2) * 1.414
    bl[i:i + n] += x[:n] * gl; br[i:i + n] += x[:n] * gr
def ramp(t0, t1, fi=.5, fo=.5): return np.clip((TT - t0) / max(fi, 1e-3), 0, 1) * np.clip((t1 - TT) / max(fo, 1e-3), 0, 1)
def S(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
def at(x, d): return np.concatenate([np.zeros(int(d * SR)), x])
def tone(f, d, tau, h=(1,), v=1.0): tt = t_(d); return sum(a * np.sin(2 * np.pi * f * (k + 1) * tt) for k, a in enumerate(h)) * np.exp(-tt / tau) * v
def sq(f, d, v=1.0): tt = t_(d); x = np.sign(np.sin(2 * np.pi * f * tt)); return lp(x, 3500) * np.minimum(1, tt / .004) * np.minimum(1, (d - tt) / .01) * v

# ================= beds =================
def rainbed(seed):
    g = np.random.default_rng(seed); x = hp(lp(g.standard_normal(N), 7000), 250) * .5 + lp(g.standard_normal(N), 300, 2) * 1.2
    d = np.zeros(N); idx = g.integers(0, N, int(DUR * 50)); d[idx] = g.uniform(.2, 1, len(idx)) * g.choice([-1, 1], len(idx))
    return (x + hp(d, 1500) * .6) * (1 + .15 * np.sin(TT * .37 + seed))
rl, rr = rainbed(1), rainbed(2); rlm, rrm = lp(rl, 600, 4), lp(rr, 600, 4)
beds = {}
for e in EV:
    if e['type'] == 'amb': beds.setdefault(e['bed'], []).append((e['t'], e['t1'], e.get('gain', 0)))
def bedenv(name, fi=.4, fo=.4):
    env = np.zeros(N)
    for a, b, g in beds.get(name, []): env = np.maximum(env, ramp(a, b, fi if a > 0 else 1e-3, fo if b < DUR else 1e-3) * db(g))
    return env
# room: fluorescent hum + ventilation hiss (always), rain on the glass (muffled), rain through the open door
hum = (np.sin(2 * np.pi * 50 * TT) * .5 + np.sin(2 * np.pi * 100 * TT) * .4 + np.sin(2 * np.pi * 150 * TT) * .15) * (1 + .05 * np.sin(2 * np.pi * .13 * TT))
vent = lp(hp(rng.standard_normal(N), 200), 1400) * .5
e_room = bedenv('room'); L += (hum * db(-33) + vent * db(-38)) * e_room; R += (hum * db(-34) + vent * db(-38)) * e_room
e_rw = bedenv('rain_window') * db(-25); L += rlm * e_rw; R += rrm * e_rw
e_rd = bedenv('rain_door', .15, .8) * db(-17); L += rl * e_rd * .8; R += rr * e_rd
# the washer drum: a heavy load turning once every two beats; a soft thud each beat + slosh; it IS the clock
OMEGA = np.pi / BEAT
END_T = min(e['t'] for e in EV if e['type'] == 'amb' and e['bed'] == 'drum4_stop')
def drum_angle(t, T1=END_T, D=4.6):
    t = np.asarray(t, float); d = np.clip(t - T1, 0, D)
    return np.where(t < T1, OMEGA * t, OMEGA * (T1 + d - d * d / (2 * D)))
def drumbed(seed):
    g = np.random.default_rng(seed); body = lp(g.standard_normal(N), 140, 2); body /= np.abs(body).max() + 1e-9
    slosh = bp(g.standard_normal(N), 300, 1400); slosh /= np.abs(slosh).max() + 1e-9
    motor = np.sin(2 * np.pi * 61 * TT) * .2 + np.sin(2 * np.pi * 122 * TT + .3) * .1
    return body, slosh, motor
b4, s4, m4 = drumbed(3)
ang = drum_angle(TT); beatph = (ang / np.pi) % 1.0                     # 0 at each beat (half-turn)
thud_env = np.exp(-beatph * BEAT / .09)
slosh_env = .5 + .5 * np.sin(ang + .8)
spin = np.clip(1 - np.clip(TT - END_T, 0, 4.6) / 4.6, 0, 1)            # winds down after END
e4 = np.maximum(bedenv('drum4'), bedenv('drum4_stop') * spin)
d4 = (b4 * thud_env * 1.1 + s4 * slosh_env * .35 + m4 * spin) * e4 * db(-20)
L += d4 * 1.1; R += d4 * .8
ang7 = OMEGA * 1.1 * np.clip(TT - 85.2, 0, None); ph7 = (ang7 / np.pi) % 1.0
b7, s7, m7 = drumbed(5); e7 = bedenv('drum7', 1.5, 1)
d7 = (b7 * np.exp(-ph7 * BEAT / .09) + s7 * (.5 + .5 * np.sin(ang7)) * .35 + m7) * e7 * db(-24)
L += d7 * .7; R += d7 * 1.0

# ================= foley =================
def zipper(d=.5):
    tt = t_(d); rate = 60 + 240 * (tt / d); ph = np.cumsum(rate) / SR; teeth = (np.diff(np.floor(ph), prepend=0) > 0).astype(float)
    return hp(np.convolve(teeth, np.exp(-np.arange(200) / 25))[:len(tt)] * bp(noise(d), 2000, 8000), 1500) * np.sin(np.pi * tt / d) * 2.5
def rustle(d=.6, lo=900, hi=5000, v=.5): tt = t_(d); return bp(noise(d), lo, hi) * np.sin(np.pi * tt / d) ** 1.5 * (0.6 + .4 * np.abs(np.sin(2 * np.pi * 7 * tt))) * v
def metal(f=820, d=.6, v=.5): return S(*[tone(f * r, d, d / 4 / (i + 1), (1,), v / (i + 1)) for i, r in enumerate((1, 2.76, 5.4, 8.93))])
def coin_ring(): return S(tone(3600, .3, .09, (1, .4), .12), tone(5150, .25, .06, (1,), .07), click(1.6, .25) * .3)
def ratchet(d=.5, n=11):
    o = np.zeros(int(d * SR))
    for k in range(n): s = int((k / n) ** .8 * (d - .07) * SR); c = click(1.6 - k * .05, .5); o[s:s + len(c)] += c[:len(o) - s]
    return o
def coins(n=6, d=.5):
    o = np.zeros(int((d + .3) * SR))
    for k in range(n): s = int(rng.uniform(0, d) * SR); c = coin_ring() * rng.uniform(.4, 1); o[s:s + len(c)] += c[:len(o) - s]
    return o
def breathx(d=1.4, v=.12): tt = t_(d); return bp(noise(d), 300, 2400) * np.sin(np.pi * tt / d) ** 2 * v
def laughb(d=.7): tt = t_(d); return bp(noise(d), 400, 2600) * (np.sin(2 * np.pi * 5.5 * tt) > .1) * np.exp(-tt / .35) * .25
def wetstep(): return S(lp(step(.7), 2500) * .5, bp(noise(.1), 700, 4000) * env_exp(.1, .025) * .28, lp(thump(.25, 90), 400) * .4)
def valve(d=2.0): tt = t_(d); return S(click(.8, .4) * .4, hp(lp(noise(d), 3000), 400) * np.minimum(1, tt / .3) * np.minimum(1, (d - tt) / .8) * .2)
def latch(): return S(clack(.7, .8), at(clack(1.1, .5), .05), thump(.3, 120) * .4)
def hinge(d=.6): tt = t_(d); f = 380 + 160 * tt / d; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (np.abs(np.sin(2 * np.pi * 31 * tt)) ** 4); return bp(x, 300, 3000) * np.sin(np.pi * tt / d) * .25
def snap(): d = .18; tt = t_(d); return S(lp(noise(d), 2400) * np.exp(-tt / .02) * .9, bp(noise(d), 200, 900) * np.exp(-tt / .05) * .4)
def horn(): d = 1.6; tt = t_(d); x = sum(2 * ((tt * f) % 1) - 1 for f in (233, 277.5)); return lp(x, 700) * np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .4) * .25
def doorseal(): return S(lp(thump(.4, 60), 300) * .6, bp(noise(.4), 500, 4000) * env_exp(.4, .1) * .3)

FOL = {
    'zip': (zipper, -16), 'pushbar': (lambda: S(clack(.7, .7), metal(640, .5, .2)), -12), 'door_open': (lambda: S(whoosh(.5, .5), doorseal() * .6), -14),
    'beep_d': (lambda: sq(587.3, .22, .3), -16), 'beep_f': (lambda: sq(698.5, .22, .3), -16), 'beep_a': (lambda: sq(880, .3, .3), -16),
    'rollback': (lambda: ratchet(.5, 13), -14), 'bench_creak': (lambda: creak(.6), -20), 'horn_far': (lambda: lp(horn(), 500), -24),
    'pen_tap': (lambda: click(1.2, .5) * .6, -20), 'knee_tap': (lambda: lp(thump(.5, 110), 600) * .5, -22), 'coat_rustle': (lambda: rustle(.7, 600, 4500, .6), -20),
    'pushbar_touch': (lambda: clack(.9, .3) * .5, -18), 'slot_slap': (lambda: S(thump(.8, 95) * .6, metal(760, .5, .3)), -13), 'coin_reject': (lambda: S(ratchet(.3, 5) * .4, at(coin_ring(), .3)), -16),
    'step': (lambda: lp(step(.6), 3000), -18), 'slot_slide': (lambda: S(bp(noise(.25), 2500, 7000) * env_exp(.25, .1) * .3, at(click(1.4, .4), .2)), -16),
    'jiggle': (lambda: coins(5, .5) * .5, -18), 'thump': (lambda: S(thump(.9, 70), metal(520, .7, .25)), -12), 'coins_drop': (lambda: coins(9, .4), -16),
    'fill7': (lambda: valve(2.4), -18), 'end_beep': (lambda: sq(1046.5, .32, .3), -14), 'handle_touch': (lambda: clack(1.3, .3) * .4, -22),
    'door_seal': (doorseal, -14), 'step_wet': (wetstep, -14), 'hood_shake': (lambda: S(rustle(.5, 1500, 7000, .5), *[at(tone(rng.uniform(1500, 2600), .08, .02, (1,), .1), k * .07) for k in range(5)]), -18),
    'cup_hand': (lambda: S(bp(noise(.2), 900, 4000) * env_exp(.2, .05) * .4, thump(.2, 180) * .3), -18), 'laugh_breath': (lambda: S(laughb(.8), at(laughb(.6) * .8, .1)), -16),
    'cup_lid': (lambda: click(1.9, .35), -20), 'breath': (lambda: breathx(1.6, .14), -14), 'latch': (latch, -10), 'door_swing': (lambda: S(hinge(.6), whoosh(.4, .25)), -16),
    'cloth_snap': (snap, -12), 'fold': (lambda: rustle(.5, 700, 5000, .5), -18), 'laugh_soft': (lambda: S(laughb(.9), at(laughb(.7), .05)), -15),
    'smooth': (lambda: rustle(.9, 500, 3000, .45), -19), 'basket': (lambda: S(thump(.4, 140) * .5, creak(.3) * .5, bp(noise(.3), 600, 3000) * env_exp(.3, .08) * .3), -16),
    'apron': (lambda: rustle(.8, 600, 4000, .55), -18), 'coin_offer': (lambda: S(coin_ring() * .6, at(coin_ring() * .4, .12)), -20),
}
PAN = {'slot_slap': -.25, 'coin_reject': -.25, 'slot_slide': -.25, 'jiggle': -.25, 'thump': -.25, 'coins_drop': -.25, 'fill7': -.3, 'horn_far': .4, 'door_seal': -.4}
missing = sorted({e['type'] for e in EV if e['type'] not in FOL and e['type'] not in ('voice', 'amb', 'mus', 'cut', 'cue')})
if missing: print('WARNING no sound for:', missing)
for e in EV:
    if e['type'] in FOL: f, g = FOL[e['type']]; put(L, R, f(), e['t'], db(g + e.get('gain', 0)), PAN.get(e['type'], ((e['t'] * 7) % 1 - .5) * .1))

# ================= voice =================
vdir = os.path.join(HERE, 'voice'); voice_on = np.zeros(N)
ir = rng.standard_normal(int(.3 * SR)) * np.exp(-np.arange(int(.3 * SR)) / SR / .06) * .07; ir[0] = 1       # small tiled room
for e in EV:
    if e['type'] != 'voice': continue
    x, sr = sf.read(os.path.join(vdir, e['id'] + '.wav')); x = x if x.ndim == 1 else x.mean(1); x = soxr.resample(x, sr, SR)
    x = compress(norm(x, .9), thr=.3, ratio=3); x = np.convolve(x, ir)[:len(x) + int(.15 * SR)]
    put(VL, VR, x, e['t'], db(-6 + e.get('gain', 0)), -.06 if e['who'] == 'N' else .08)
    i = int(e['t'] * SR); voice_on[i:i + len(x)] = 1

# ================= score: plucks + sub + breath pad =================
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def ks(m, d=2.5, v=.5, bright=.5, decay=.996):
    """Karplus-Strong nylon string, computed one period at a time (numpy only)."""
    f = hz(m); P = max(8, int(round(SR / f - .5))); n = int(d * SR); nb = n // P + 2
    exc = lp(rng.standard_normal(P * 2), 1200 + 5000 * bright)[:P]; exc -= exc.mean()
    y = np.zeros(nb * P); y[:P] = exc; prev_last = 0.0
    for k in range(1, nb):
        a = y[(k - 1) * P:k * P]; sh = np.concatenate([[prev_last], a[:-1]]); prev_last = a[-1]
        y[k * P:(k + 1) * P] = decay * .5 * (a + sh)
    y = y[:n]; y *= np.minimum(1, (n - np.arange(n)) / (.05 * SR))
    return hp(y, 60) / (np.abs(y).max() + 1e-9) * v
def kal(m, d=2.0, v=.4):   # modal kalimba tine (inharmonic partials)
    tt = t_(d); f = hz(m)
    return (np.sin(2 * np.pi * f * tt) * np.exp(-tt / .9) + .35 * np.sin(2 * np.pi * f * 5.95 * tt) * np.exp(-tt / .12) + .12 * np.sin(2 * np.pi * f * 3.1 * tt) * np.exp(-tt / .25)) * np.minimum(1, tt / .002) * v
def harp(m, d=3.0, v=.35): tt = t_(d); f = hz(m); return sum(a * np.sin(2 * np.pi * f * k * tt) * np.exp(-tt / (1.6 / k)) for k, a in ((1, 1), (2, .35), (3, .15), (4, .06))) * np.minimum(1, tt / .004) * v
def sub(m, d=1.5, v=.5): tt = t_(d); return np.sin(2 * np.pi * hz(m) * tt) * np.minimum(1, tt / .03) * np.exp(-tt / (d * .6)) * v
def breathpad(ms, d, v=.2):
    tt = t_(d); x = sum(bp(noise(d), hz(m) * .985, hz(m) * 1.015, 2) for m in ms)
    x = x / (np.abs(x).max() + 1e-9); return x * np.minimum(1, tt / 2.0) * np.minimum(1, (d - tt) / 2.0) * v
mus = {e['cue']: (e['t'], e['t1']) for e in EV if e['type'] == 'mus'}
CH = {  # bass + chord tones (MIDI)
    'Dm': (38, [50, 57, 62, 65]), 'Bb': (34, [46, 53, 58, 62]), 'F': (41, [53, 57, 60, 65]), 'C': (36, [48, 55, 60, 64]), 'Gm': (43, [55, 58, 62, 67]),
    'C/E': (40, [52, 55, 60, 64]), 'Bbmaj7': (34, [46, 53, 57, 62]), 'Csus': (36, [48, 55, 60, 65]),
}
BAR = 4 * BEAT
def grid(t): return np.ceil(t / BEAT - 1e-6) * BEAT                     # snap a cue start to the washer's beat
def arp(t0, t1, prog, pat, vel=.35, pad=0.0, subv=.4, kalm=None, fade_out=1.5):
    t = grid(t0); k = 0
    while t < t1 - .2:
        name = prog[k % len(prog)]; b, ns = CH[name]
        if subv: put(ML, MR, sub(b, BAR * .9, subv), t)
        for beat, idx in pat:
            tt = t + beat * BEAT
            if tt < t1 - .1: g = vel * (1 - .7 * max(0, (tt - (t1 - fade_out)) / fade_out)); put(ML, MR, ks(ns[idx], 2.4, g, bright=.35), tt, 1, (idx - 1.5) * .25)
        if pad: put(ML, MR, breathpad(ns, BAR + 2, pad), t - .5)
        if kalm: kalm(t, name)
        t += BAR; k += 1
# title: the beeps are D-F-A; a low D under them and the rollback, then three tines
put(ML, MR, sub(38, 4, .5), 13.9); put(ML, MR, breathpad([50, 57, 62, 65], 4.5, .25), 13.6)
for k, (tt, m) in enumerate([(14.9, 74), (15.4, 77), (15.9, 81)]): put(ML, MR, kal(m, 2.5, .22), tt, 1, (k - 1) * .3)
# establish: her humour; sparse nylon pattern in D minor, the drum's beat underneath
a, b = mus['establish']; arp(a, b, ['Dm', 'Bb', 'F', 'C'], [(0, 0), (1, 2), (1.5, 3), (2.5, 1), (3, 2)], vel=.3, subv=.32)
# help: brighter, on the beat; tines on the off-beats; cut dead at END
a, b = mus['help']
arp(a, b, ['Dm', 'F', 'C', 'Gm'], [(0, 0), (.5, 2), (1, 3), (1.5, 2), (2, 1), (2.5, 2), (3, 3), (3.5, 2)], vel=.28, subv=.36,
    kalm=lambda t, n: [put(ML, MR, kal(CH[n][1][3] + 12, .8, .12), t + q * BEAT + BEAT / 2, 1, .3) for q in range(4) if t + q * BEAT + BEAT / 2 < b], fade_out=.05)
# drain: after END, only a low D and a breath pad that thins out before the silence
a, b = mus['drain']; put(ML, MR, breathpad([38, 50, 57, 65], b - a, .16), a); put(ML, MR, sub(38, 8, .22), grid(a)); put(ML, MR, sub(38, 9, .16), grid(a) + 3 * BAR)
put(ML, MR, kal(62, 3, .08), grid(a) + 2 * BAR + BEAT, 1, -.3); put(ML, MR, kal(65, 3, .06), grid(a) + 4 * BAR + BEAT, 1, .3)
# sam: warmth arrives; Bb-F-Gm-C, harp on top, breath pad
a, b = mus['sam']
arp(a, b, ['Bbmaj7', 'F', 'Gm', 'Csus'], [(0, 0), (1.5, 2), (2.5, 3)], vel=.26, pad=.10, subv=.3,
    kalm=lambda t, n: put(ML, MR, harp(CH[n][1][3] + 12, 3.2, .12), t + 2 * BEAT, 1, .2))
# fold: F major, fuller; a small harp melody
a, b = mus['fold']
arp(a, b, ['F', 'C/E', 'Dm', 'Bbmaj7'], [(0, 0), (.5, 1), (1, 2), (2, 3), (2.5, 2), (3, 1)], vel=.28, pad=.12, subv=.34)
mel = [(0, 72), (1, 74), (1.5, 76), (3, 77), (4, 76), (5, 74), (6, 72), (8, 69), (9, 72), (10, 74), (11, 72)]
t0 = grid(a) + 2 * BAR
for rep in range(3):
    for bt, m in mel:
        tt = t0 + rep * 3 * BAR + bt * BEAT
        if tt < b - 1: put(ML, MR, harp(m, 2.2, .16), tt, 1, .15)
# next: resolving; F - Bb - F - Csus, then a held F that decays before the cut
a, b = mus['next']
arp(a, 286, ['F', 'Bbmaj7', 'F', 'Csus'], [(0, 0), (1.5, 2), (3, 3)], vel=.24, pad=.09, subv=.28, fade_out=4)
tF = grid(286.5); put(ML, MR, sub(41, 9, .3), tF)
for k, m in enumerate([53, 57, 60, 65]): put(ML, MR, ks(m, 9, .22, .3), tF + k * .09, 1, (k - 1.5) * .3)
put(ML, MR, kal(77, 6, .14), tF + 1.6, 1, .2); put(ML, MR, breathpad([53, 57, 60, 65], 11, .1), tF - .5)

# duck the score under voices (-10 dB) and the beds a little (-3 dB)
k = int(.25 * SR); sm = np.clip(np.convolve(voice_on, np.ones(k) / k, 'same') * 1.5, 0, 1)
duck = 1 - (1 - db(-10)) * sm; ML *= duck * db(-9); MR *= duck * db(-9)
bdk = 1 - (1 - db(-3)) * sm; L *= bdk; R *= bdk
end_fade = np.clip((DUR - TT) / .25, 0, 1)            # a 0.25 s tail so the hard cut doesn't click

mix = np.stack([L + VL + ML, R + VR + MR], 1) * end_fade[:, None]
mix = mix / max(1, np.abs(mix).max() / .95)
if B is not None: mix = mix[int(A * SR):int(B * SR)]
os.makedirs(os.path.dirname(OUT), exist_ok=True); sf.write(OUT, mix.astype(np.float32), SR, subtype='FLOAT')
print(OUT, f'{len(mix) / SR:.3f}s', 'peak', round(float(np.abs(mix).max()), 3))
