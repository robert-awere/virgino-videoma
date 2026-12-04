# Fast path

What this fork adds to cut the time from idea to finished film. Measured on the 5:00 film *2%*
(`styles/anime-noir/demo`, 7,200 frames at 1080p24, 4-core cloud container, software rendering).
The original build of that film took more than 90 minutes from brief to master.

## Measured

| Task | Before | Now |
|---|---|---|
| Full build from scratch (TTS, mix, render, mux) | about 26 min (sum of the steps below + TTS 201 s + mix 54 s) | 11 min (661 s) |
| One shot edited → finished final | about 21 min (render 8 min + readcheck 10 min + mux 213 s) | 58 s |
| Re-render, nothing changed | 8 min | 18 s |
| Caption reading-time check | about 10 min | 2–3 s |
| Mux | 213 s (re-encodes the picture) | 34 s (audio only) |
| 12 fps proxy review copy, cold | n/a | 261 s |

"Before" is the upstream tools on the same machine: video.mjs (8 min), readcheck (about 10 min, from the original
production log) and mux.sh at its default preset (213 s, timed here with only its ffmpeg-7 gate relaxed).
The rest of the original 90 minutes was writing the engine (rig, plates, effects, mix) and review loops;
`tools/newfilm.sh` hands a new film that engine on day one.

## The tools

| Tool | What it does |
|---|---|
| `tools/newfilm.sh <folder> [style]` | Starts a new film from a style demo's engine (code, timeline, mix, fonts), without its renders, and writes NEXT.md. |
| `tools/make.sh <folder> [final\|proxy\|range S E]` | One command, start to finish: readcheck, then voice → events → mix → srt in parallel with the picture, then mux. Step times go to `out/timings.log`. |
| `core/render/fastvideo.mjs` | The renderer behind make.sh: per-chunk cache (the page's shots), canvas capture, `--from/--to`, `--proxy`, `--grain`. |
| `core/render/readcheck.mjs` | Now has `--from/--to`, and skips rendering when the page sets `window.TEXTS_PURE = true`. |
| `core/render/mux.sh` | Accepts ffmpeg 6.1 (Ubuntu 24.04), `LEMO_MUX_VIDEO=copy` (audio only), `LEMO_MUX_PRESET`. |

## Page contract additions (both optional)

- `window.SHOTS = [{ t0, t1 }, …]`: chunk boundaries for the cache. Without it the film is cut every 8 s.
- `window.TEXTS_PURE = true`: TEXTS(t) depends on t alone, so readcheck does not render frames.
- `window.CACHE_SALT = '…'`: change it to throw the whole cache away (or pass `--fresh`).

## How the cache decides

Each chunk's key is the encode settings plus a hash of six sample frames (first, last and four between).
An edit to a shot changes its samples, so only that shot renders again. An edit that changes only frames
between two samples is not seen; use `--fresh` after such an edit, or set `CACHE_SALT`.

## Habits that save the most time

- Review with `make.sh <film> proxy` and stills (`core/render/still.mjs`), never with full renders.
- Expose `window.SHOTS` and `window.TEXTS_PURE` from the first draft.
- Keep the mix in numpy driven by `events.json`; it rebuilds in under a minute and runs beside the render.
- Make the final with `make.sh final`: grain and the final encode happen once per chunk and are cached,
  so the mux only processes the audio.
