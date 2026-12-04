# Anime Noir — our demo

One example among many. Don't reuse its story, arc, shots, props or timings.

Demo: *2%* (5:00) · source in [`demo/`](demo/) · treatment, shot list, cue map and sound table in [`demo/TREATMENT.md`](demo/TREATMENT.md)

## Build notes

From the library root: `sh styles/anime-noir/demo/build.sh` (final), `… proxy` (12 fps review copy), `… range 196 224` (a proof).
Needs the core and voice tiers (`sh plugin/skills/lemo-opuscar/scripts/setup.sh deps`, plus the Kokoro model for the voices).
The page exposes `window.SHOTS` (chunk cache boundaries) and `window.TEXTS_PURE = true` (readcheck without rendering).
