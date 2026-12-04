# One Load — rebuild

Anime-noir short, 05:00.000, 1920×1080, constant 24 fps, English. Source of truth: `timeline.js` (shots, lines, foley, beds, score cues, on-screen text).

## Build
From the repository root (needs node, ffmpeg/ffprobe, sha1sum, and the repo's `.venv` with numpy/scipy/soundfile/soxr; Kokoro TTS only if `voice/lines.json` changes):

    sh tools/make.sh films/one-load final          # → out/film.mp4 (+ subtitles_en.srt)
    sh tools/make.sh films/one-load proxy          # 960×540 review copy
    sh tools/make.sh films/one-load range 194 219  # full-quality excerpt (≥ 3 s)

`sh films/one-load/build.sh [final|proxy|range S E]` does the same from anywhere. Fonts are fetched at build time (fonts/fonts.txt).
Voices (`voice/*.wav`, `voice/dur.json`) are regenerated from `voice/lines.json` when missing.

## Checks
- `node core/render/readcheck.mjs films/one-load` — reading time for on-screen text.
- `ffprobe -count_frames out/film.mp4` — 7200 frames, 300.000 s.
- Picture changes that might fall between the chunk cache's sample frames: bump `window.CACHE_SALT` in `src/main.js`.

## Files
- `TREATMENT.md` treatment, shot list, beat sheet, cue map. `CREDITS` asset sources and licences.
- `src/plates.js` the 3D laundromat and cameras; `src/rig.js` characters; `src/props.js` washer/shirt/LED; `src/shots.js` all 32 shots.
- `mix.py` beds, foley, voice and the plucked score (numpy only; no samples).
- `subtitles_en.srt` English captions (also burned into the picture — upload only one of the two to avoid double display).
