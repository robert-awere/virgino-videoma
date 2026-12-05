# Anime Noir kit

Reusable parts promoted from *One Load* (films/one-load). Import them by absolute path from any film page
(the render server maps `/styles/…` to the library), e.g. `import { lookAt, proj } from '/styles/anime-noir/kit/space.js'`.
The demo engine is unchanged; the kit sits beside it.

| file | what | deps |
|---|---|---|
| `space.js` | projected 3D set: `view`, `proj`, `rigScale`, `lookAt` camera, near-plane `clipPoly`, `poly`, `line`, `drawFace` (image on a world quad), `box` (back-face-culled), `plateView` (2D pan/zoom of a painted plate) | none |
| `ik.js` | two-link arm `ik`, `shoulder`, `reachPose` (screen targets), `place` (rig at a world hip, facing, reach world points) | none (pass `{proj, rigScale}`) |
| `hand.js` | `bigHand`: fingered close-up hand, curl 0..1, thumb, mirror | demo `cel.js` |
| `led.js` | `led`: 14-segment readout A–Z, 0–9, `-`, `:` `.` dots; ghost segments, per-char `lit(i)` | none |

Conventions: world cm, y up, floor at your `FL` (One Load used −160 with eye height 0); rig 1600 units ≈ 165 cm.
Paint static geometry once into a plate canvas per camera, then draw live sprites (`drawFace`) and rigs (`place`) over it per frame.
A face's image x axis runs TL→TR, so for a wall seen from +x put the smaller z on the left. Reach targets past arm length clamp to a straight arm.

`test/` is a smoke page: `node core/render/still.mjs styles/anime-noir/kit/test 0 1.5 3` (room, wall sprite, rig reaching the counter, hand curling, LEDs).
For full use see films/one-load/src (plates.js cameras, shots.js `fig`/`bigHand`, props.js washer readout).
