# Anime Noir

A night-drama variant of [80s Cel Anime](../cel-anime-80s/STYLE.md): the same painted plates, emissive pair, flat two-tone cels and bloom, with the playback layer turned down to a whisper and one warm accent in a cold city. Everything not listed below follows the base style.

## Rules
- **Palette.** Ink-blue shadows (#0d1426 → #26355a), muted teal street light (#5fa39c, #9fd1c6), cold
  fridge white. **One warm accent: amber #ffb347** — Mika's phone and battery glyph, the title, and the shop's
  single counter lamp in Act 1. No other warm light anywhere (windows and neon are cool).
- **Colour models** (`src/pal.js`): base, shop, shopWarm, street, shelter, phone (underlight), dark
  (silhouette). Skin is specified per set; the phone's amber never shifts.
- **Playback layer reduced to a whisper:** soft bloom + faint red-orange halation, 5% scanlines, vignette,
  ffmpeg grain 2. No tracking noise, power-on, chroma tearing or flashy transitions. Cuts only; one shutter
  "wipe" made by a real object; one cut to black.
- **Mobile legibility:** captions Barlow Semi Condensed 600 at 58 px, cream (Mika) / pale teal with a JO tag
  (Jo), 10 px ink outline, 96 px from the bottom. Brows are drawn over the fringe so emotion reads small.
- **Motion:** held poses; the light, rain, bokeh and camera carry motion. Blinks and mouth on threes.

## Engine (demo/src)

`cel.js` cel shading (shadow = shape minus the shape shifted toward the light, evenodd) · `pal.js` colour models per set · `mika.js` character rig (heads 3/4, side, back; poses; walk) · `plates.js` painted colour + emissive plates · `phoneui.js` phone screens · `fx.js` rain, splashes, glass drops, bokeh · `post.js` bloom, halation, vignette, scanlines · `shots.js` one function per scene · `timeline.js` the one timeline for picture, sound and captions · `mix.py` beds, foley, voice fx, FM score, ducking.

## Kit (kit/)

Reusable parts from *One Load*: projected 3D set (cameras, culled boxes, sprites on world faces), arm IK and world placement of rigs, fingered close-up hands, 14-segment LED. Import from `/styles/anime-noir/kit/…`; see [kit/README.md](kit/README.md).

## Fast path

Start a new film from this engine with `sh tools/newfilm.sh <folder> anime-noir`, then build with `sh tools/make.sh <folder> proxy` while editing and `final` at the end. See [FASTPATH.md](../../FASTPATH.md).
