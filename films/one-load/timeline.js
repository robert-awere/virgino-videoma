// ONE timeline for picture, sound and captions ("One Load"). Exported by events.mjs (window.EV) → events.json → mix.py, srt.
// Washer clock: 72 BPM (0.8333 s per beat, 3.333 s per bar).
export const DUR = 300;
export const BEAT = 60 / 72;
export const END_T = 100.4;   // washer 4 finishes

// shots: [id, t0, t1, scene, note]; contiguous, every boundary a whole number of frames at 24 fps
export const SHOTS = [
  [1, 0.0, 3.5, 'hookDisplay', 'INS washer 4 at 1 MIN, Nia zipping her coat in the glass'],
  [2, 3.5, 9.0, 'doorWide', 'W back of room to the door, Nia leaving'],
  [3, 9.0, 13.5, 'doorProfile', 'MCU profile at the door glass, eyes back'],
  [4, 13.5, 18.0, 'title', 'TITLE in LED, rollback to 32 MIN'],
  [5, 18.0, 26.0, 'roomWide', 'W the room 31 minutes earlier'],
  [6, 26.0, 33.0, 'drumInsert', 'INS the shirt tumbling'],
  [7, 33.0, 40.0, 'stickyInsert', 'INS sticky note, finger taps'],
  [8, 40.0, 52.0, 'talkWasher', 'MCU Nia talks to the washer'],
  [9, 52.0, 60.0, 'lieBack', 'M Nia lies back, knee taps the rhythm'],
  [10, 60.0, 68.0, 'coatOn', 'M side, coat on, display 2 MIN'],
  [11, 68.0, 74.0, 'doorReverse', 'W from the door, 1 MIN, Nia at the door'],
  [12, 74.0, 80.0, 'regularSlot', 'M the regular slapping a jammed coin slot'],
  [13, 80.0, 100.0, 'fixSlot', 'M Nia fixes it without thinking; the regular offers a coin, she waves it off'],
  [14, 100.0, 107.0, 'endInsert', 'INS END, three beeps, drum winds down'],
  [15, 107.0, 116.0, 'turnMCU', 'MCU Nia turns to her machine; energy drains'],
  [16, 116.0, 124.0, 'handleSide', 'M side, hand on the handle, no pull'],
  [17, 124.0, 133.0, 'highWide', 'W high, she sits back down in her coat'],
  [18, 133.0, 140.0, 'doorInsert', 'INS the street door, wet trainers'],
  [19, 140.0, 150.0, 'samDoor', 'M Sam with two teas'],
  [20, 150.0, 158.0, 'niaLaugh', 'MCU Nia, small laugh'],
  [21, 158.0, 176.0, 'benchTwo', 'M two-shot on the bench'],
  [22, 176.0, 186.0, 'cupsInsert', 'INS cups, END light in the background'],
  [23, 186.0, 194.0, 'otsSam', 'OTS from behind Sam: Nia looks at washer 4'],
  [24, 194.0, 212.0, 'signatureCU', 'CU the ask (signature hold)'],
  [25, 212.0, 218.0, 'samNod', 'MCU Sam: yeah, course'],
  [26, 218.0, 224.0, 'latchInsert', 'INS she opens the door; END goes dark'],
  [27, 224.0, 242.0, 'foldTable', 'M the fold, together'],
  [28, 242.0, 252.0, 'foldedTop', 'INS folded square, badge, palm'],
  [29, 252.0, 260.0, 'smileCU', 'CU breath out, small smile'],
  [30, 260.0, 272.0, 'nextItem', 'M she starts the apron herself'],
  [31, 272.0, 288.0, 'roomRest', 'W the room at rest'],
  [32, 288.0, 300.0, 'echoDisplay', 'INS echo of shot 1: display dark, credit, cut'],
].map(([id, t0, t1, scene, note]) => ({ id, t0, t1, scene, note }));

// dialogue: voice id, start time, speaker (N Nia, S Sam), caption text. Durations: voice/dur.json
export const LINES = [
  { id: 'n_dolphin', t: 42.0, who: 'N', text: 'Go easy on it. That jam stain looks like a dolphin.', split: [[0, 'Go easy on it.'], [1.2, 'That jam stain looks like a dolphin.']] },
  { id: 'n_fans', t: 46.6, who: 'N', text: "He's got fans at the bakery." },
  { id: 'n_till', t: 86.0, who: 'N', text: 'Same as the till at work. You have to insult it a bit.', split: [[0, 'Same as the till at work.'], [1.45, 'You have to insult it a bit.']] },
  { id: 's_radiator', t: 142.0, who: 'S', text: "They were out of oat milk. So it's tea that tastes like a radiator.", split: [[0, 'They were out of oat milk.'], [1.6, "So it's tea that tastes like a radiator."]] },
  { id: 'n_fav', t: 151.6, who: 'N', text: 'My favourite.' },
  { id: 's_bus', t: 161.0, who: 'S', text: 'Is the twenty-two still running?' },
  { id: 'n_feels', t: 163.8, who: 'N', text: 'If it feels like it.' },
  { id: 's_sono', t: 166.4, who: 'S', text: 'So, no.' },
  { id: 'n_hour', t: 198.4, who: 'N', text: "My shirt's been done for an hour." },
  { id: 'n_ask', t: 205.4, who: 'N', text: 'Can you fold the first one with me?' },
  { id: 's_course', t: 213.4, who: 'S', text: 'Yeah. Course.' },
  { id: 's_made', t: 233.0, who: 'S', text: 'The dolphin made it.' },
  { id: 'n_survivor', t: 235.6, who: 'N', text: "He's a survivor." },
  { id: 'n_next', t: 263.0, who: 'N', text: "Next one's mine." },
];

// foley and cues. Every visible action has one.
const beats = (a, b, step, type) => { const o = []; for (let t = a; t < b - 1e-6; t += step) o.push([+t.toFixed(3), type]); return o; };
export const SFX = [
  [0.45, 'zip'], [5.8, 'pushbar'], [5.9, 'door_open'],
  [13.9, 'beep_d'], [14.3, 'beep_f'], [14.7, 'beep_a'], [16.4, 'rollback'],
  [19.0, 'bench_creak'], [30.0, 'horn_far'],
  [36.2, 'pen_tap'], [36.6, 'pen_tap'], [37.0, 'pen_tap'],
  [53.0, 'bench_creak'], ...beats(53.4, 57.0, BEAT, 'knee_tap'),
  [60.4, 'bench_creak'], [61.0, 'coat_rustle'], [62.6, 'coat_rustle'], [64.2, 'zip'],
  [69.0, 'pushbar_touch'],
  [74.6, 'slot_slap'], [75.8, 'slot_slap'], [76.2, 'coin_reject'], [77.0, 'slot_slap'],
  [80.6, 'step'], [81.1, 'step'], [81.6, 'step'],
  [82.2, 'slot_slide'], [83.0, 'jiggle'], [84.2, 'thump'], [84.6, 'coins_drop'], [85.2, 'fill7'],
  [89.6, 'coat_rustle'], [91.2, 'coin_offer'], [92.1, 'coat_rustle'], [93.4, 'laugh_soft', { gain: -6 }], [95.0, 'step'], [95.5, 'step'],
  [100.4, 'end_beep'], [100.9, 'end_beep'], [101.4, 'end_beep'],
  [118.0, 'handle_touch'], [124.5, 'coat_rustle'], [126.0, 'bench_creak'],
  [133.6, 'door_seal'], [134.2, 'step_wet'], [134.8, 'step_wet'], [135.4, 'step_wet'], [136.0, 'step_wet'],
  [140.6, 'hood_shake'], [148.6, 'cup_hand'], [158.4, 'bench_creak'], [168.2, 'laugh_breath'], [172.0, 'cup_lid'],
  [196.0, 'breath'], [203.6, 'breath'],
  [219.0, 'latch'], [219.3, 'door_swing'],
  [225.0, 'cloth_snap'], [228.4, 'fold'], [231.8, 'fold'], [238.4, 'fold'], [236.8, 'laugh_soft'],
  [244.0, 'smooth'], [245.2, 'smooth'],
  [261.0, 'basket'], [264.0, 'apron'], [266.5, 'cloth_snap'], [270.0, 'fold'],
].map(([t, type, o]) => ({ t, type, o }));

// ambience beds [t0, t1, type, gain dB]
export const AMB = [
  [0, 300, 'room', 0], [0, 300, 'rain_window', 0],
  [0, 13.5, 'drum4', 0], [13.5, 18.0, 'drum4', -8], [18.0, 100.4, 'drum4', 0], [100.4, 105.0, 'drum4_stop', 0],
  [85.2, 300, 'drum7', -7],
  [5.9, 13.5, 'rain_door', 0], [132.0, 141.0, 'rain_door', 0],
];
// score cues [t0, t1, cue]
export const MUS = [
  [13.9, 18.0, 'title'], [18.0, 68.0, 'establish'], [74.0, 100.4, 'help'], [107.0, 123.0, 'drain'], [140.0, 186.0, 'sam'], [224.0, 260.0, 'fold'], [260.0, 300.0, 'next'],
];
// near-silences (for checks): only the room hum and the rain
export const SIL = [[124, 140], [186, 218]];

// washer 4's readout by time (minutes left)
export const READOUT = t => {
  if (t < 13.5) return '1';
  if (t < 18) return null;                      // the title owns the display
  if (t < END_T) return String(Math.max(1, Math.ceil(32 - (t - 18) * (31 / (END_T - 18)))));
  return 'END';
};
// every piece of readable text drawn in the picture (captions excluded): [id, text, t0, t1, box x0 y0 x1 y1, pass]
export const TEXT_BOXES = [
  { id: 'display1', text: '1 MIN', t0: 0, t1: 3.5, box: [700, 250, 1260, 470] },
  { id: 'title', text: 'ONE LOAD', t0: 14.2, t1: 16.4, box: [520, 330, 1400, 640] },
  { id: 'roll', text: '32 MIN', t0: 16.9, t1: 18.0, box: [520, 330, 1400, 640], pass: true },   // the countdown, seen again in every wide
  { id: 'sticky', text: 'SAT 5AM CLEAN SHIRT!!', t0: 33.0, t1: 40.0, box: [600, 280, 1340, 820] },
  { id: 'end', text: 'END', t0: 100.4, t1: 107.0, box: [620, 220, 1300, 500] },
  { id: 'end2', text: 'END', t0: 218.0, t1: 219.0, box: [900, 100, 1180, 220], pass: true },   // the same END, going dark
  { id: 'badge', text: 'NIA', t0: 242.0, t1: 252.0, box: [1040, 270, 1195, 340] },
  { id: 'credit', text: 'ONE LOAD · Written, drawn and scored in code · Voices: Kokoro TTS', t0: 291.0, t1: 300.0, box: [360, 860, 1560, 1000] },
];
