// ONE timeline for picture, sound and captions. Exported by events.mjs (window.EV) → events.json → mix.py, srt.
export const DUR = 300;

// shots: [id, t0, t1, scene, note]
export const SHOTS = [
  [1, 0.0, 3.5, 'hookPhone', 'INS phone take 3, delete'],
  [2, 3.5, 10.0, 'shelterWide', 'W opening composition'],
  [3, 10.0, 15.5, 'chatInsert', 'INS chat + 2%'],
  [4, 15.5, 20.0, 'title', 'TITLE 2%'],
  [5, 20.0, 26.0, 'shopWide', 'W shop interior'],
  [6, 26.0, 31.0, 'shelfHands', 'M side, facing cans'],
  [7, 31.0, 35.0, 'till', 'INS till'],
  [8, 35.0, 39.0, 'counterMCU', 'MCU satisfied nod'],
  [9, 39.0, 47.0, 'chimeGag', 'M behind counter, door chime gag'],
  [10, 47.0, 54.0, 'mopping', 'F side mopping'],
  [11, 54.0, 58.0, 'phoneCounter', 'INS phone buzz on counter'],
  [12, 58.0, 66.0, 'screenLitMCU', 'MCU thumb hovers, face down'],
  [13, 66.0, 71.0, 'lightsOff', 'M light switch'],
  [14, 71.0, 75.0, 'shutter', 'W shop front, shutter'],
  [15, 75.0, 87.0, 'walk', 'F side tracking walk'],
  [16, 87.0, 92.0, 'boardLow', 'W low angle board, tilt'],
  [17, 92.0, 99.0, 'seatedM', 'M seated, phone out'],
  [18, 99.0, 113.0, 'take1', 'INS phone take 1'],
  [19, 113.0, 118.0, 'winceCU', 'CU wince, delete'],
  [20, 118.0, 124.0, 'van', 'W side, van passes'],
  [21, 124.0, 140.0, 'take2', 'MCU take 2'],
  [22, 140.0, 146.0, 'timer', 'INS timer, discard'],
  [23, 146.0, 152.0, 'puddle', 'INS puddle board 4 MIN'],
  [24, 152.0, 160.0, 'headBack', 'M over shoulder, eyes closed'],
  [25, 160.0, 170.0, 'shelterWide', 'W opening composition, take 3'],
  [26, 170.0, 176.0, 'boardInsert', 'INS board 2 MIN'],
  [27, 176.0, 222.0, 'signatureCU', 'CU signature hold, decision'],
  [28, 222.0, 228.0, 'sendInsert', 'INS send'],
  [29, 228.0, 246.0, 'waitingBack', 'W behind Mika, waiting'],
  [30, 246.0, 255.0, 'callInsert', 'INS Jo calling'],
  [31, 255.0, 277.0, 'callMCU', 'MCU phone at ear'],
  [32, 277.0, 294.0, 'shelterWide', 'W opening composition repainted'],
  [33, 294.0, 300.0, 'black', 'end hold'],
].map(([id, t0, t1, scene, note]) => ({ id, t0, t1, scene, note }));

// dialogue: voice id, start time, speaker, caption text (voice durations from voice/dur.json)
export const LINES = [
  { id: 'm_fine', t: 0.30, who: 'M', text: "Yeah, I'm fine." },
  { id: 'm_closed', t: 41.2, who: 'M', text: "Hi. We're closed. Mind the wet floor." },
  { id: 'm_take1', t: 100.6, who: 'M', text: "Hey! Sorry, mad week. All good. Yeah, I'm fine! Let's get food soon." , split: [[0, "Hey! Sorry, mad week. All good."], [2.75, "Yeah, I'm fine! Let's get food soon."]] },
  { id: 'm_take1pb', t: 113.5, who: 'M', fx: 'playback', text: "…yeah, I'm fine! Let's get food soon." },
  { id: 'm_take2', t: 126.2, who: 'M', text: "Hey. It's me. I've been…" },
  { id: 'm_fine', t: 161.6, who: 'M', text: "Yeah, I'm fine.", key: 'm_fine_2' },
  { id: 'm_notfine', t: 205.0, who: 'M', text: "I'm not fine." },
  { id: 'm_stay', t: 208.6, who: 'M', text: 'Can you stay on the phone?' },
  { id: 'j_here', t: 256.6, who: 'J', fx: 'phone', text: "Hey. I'm here." },
  { id: 'j_explain', t: 259.2, who: 'J', fx: 'phone', text: "You don't have to explain anything." },
  { id: 'm_percent', t: 263.4, who: 'M', text: "My phone's on 1%." },
  { id: 'j_talk', t: 267.2, who: 'J', fx: 'phone', text: "Then I'll do the talking. Get the tram. I'll meet you at Harbour Street.", split: [[0, "Then I'll do the talking. Get the tram."], [2.05, "I'll meet you at Harbour Street."]] },
  { id: 'j_charger', t: 272.4, who: 'J', fx: 'phone', text: "I've got a charger. And the terrible biscuits." },
  { id: 'm_okay', t: 276.2, who: 'M', text: 'Okay.' },
  { id: 'j_cat', t: 281.4, who: 'J', fx: 'phone', gain: -5, text: "So. My neighbour's cat got into the lift again." },
];

// sound + cue events (foley). Every visible action has one.
export const SFX = [
  [0.0, 'rain_on'], [0.05, 'rec_start'], [2.25, 'tap'], [2.42, 'delete'], [12.6, 'lowbat'],
  [15.55, 'title_flicker'],
  ...[26.6, 27.2, 27.75, 28.3, 28.9, 29.45, 30.0].map(t => [t, 'can']),
  ...[31.3, 31.7, 32.1, 32.5, 32.9].map(t => [t, 'coin']), [33.4, 'printer'],
  [39.6, 'chime'], [48.0, 'mop'], [50.4, 'mop'], [52.6, 'mop'], [49.2, 'bucket'],
  [54.6, 'buzz'], [55.4, 'buzz'], [62.2, 'phone_down'],
  [67.0, 'switch'], [67.5, 'lights_off'], [68.2, 'lights_off'], [69.0, 'lights_off'],
  [71.4, 'shutter'], [74.4, 'shutter_end'],
  ...Array.from({ length: 22 }, (_, i) => [75.4 + i * 0.52, 'step']),
  [88.0, 'board_blip'], [90.4, 'sit'], [94.0, 'phone_out'], [99.6, 'rec_start'], [107.2, 'rec_stop'],
  [113.2, 'tap'], [117.2, 'delete'], [119.0, 'van'], [121.0, 'splash'],
  [125.4, 'rec_start'], [131.5, 'neon_buzz'], [134.0, 'bell_far'], [136.0, 'scooter'], [144.2, 'tap'], [144.4, 'discard'],
  [148.0, 'drip'], [149.3, 'drip'], [150.5, 'drip'],
  [160.8, 'rec_start'], [163.4, 'tap'], [163.6, 'delete'], [171.0, 'board_blip'],
  [200.0, 'breath'], [203.6, 'rec_start'], [222.8, 'send'], [225.0, 'lowbat'],
  [246.4, 'vibrate'], [248.0, 'vibrate'], [249.6, 'vibrate'], [251.2, 'vibrate'], [252.8, 'vibrate'], [254.2, 'pickup'],
  [275.4, 'laugh_breath'],
  [283.0, 'tram_far'], [287.0, 'tram_arrive'], [294.6, 'tram_doors'],
].map(([t, type]) => ({ t, type }));

// ambience beds [t0, t1, type, gain dB]
export const AMB = [
  [0, 19.6, 'rain_ext', 0], [19.0, 71.2, 'shop', 0], [71.0, 186, 'rain_ext', 0], [124, 160, 'city_rise', 0],
  [186, 222, 'hush', 0], [222, 246, 'near_silence', 0], [234, 300, 'rain_return', 0],
];
// score cues
export const MUS = [
  [15.5, 20.0, 'title'], [20.0, 58.0, 'routine'], [75.0, 87.0, 'pad'], [87.0, 152.0, 'pulse'], [255.0, 294.0, 'outro'],
];
// silences (for checks)
export const SIL = [[186, 222], [222, 246]];
// board minutes by time
export const BOARD = [[0, '2 MIN'], [87, '8 MIN'], [118, '6 MIN'], [146, '4 MIN'], [160, '3 MIN'], [170, '2 MIN'], [228, '1 MIN'], [266, 'DUE']];
export const boardAt = t => { let s = BOARD[0][1]; for (const [a, v] of BOARD) if (t >= a) s = v; return t < 87 ? '3 MIN' : s; };
