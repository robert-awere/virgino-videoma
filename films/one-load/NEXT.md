# Next steps (started from styles/anime-noir/demo)

1. TREATMENT.md: replace the demo's with yours (logline, structure, shot table, cue map, sound table).
2. timeline.js: DUR, SHOTS, LINES, SFX, AMB, MUS: the one timeline for picture, sound and captions.
3. voice/lines.json: your lines (ids match LINES); make.sh runs the TTS when this file changes.
4. src/shots.js: one function per scene name used in SHOTS; reuse the rig, plates and fx, replace the content.
5. src/pal.js, src/plates.js, the character rig: your palette, places and people.
6. index.html <title>, CREDITS (yours; keep the licences of any fonts and tools you use).
7. sh tools/make.sh /home/user/virgino-videoma/films/one-load proxy     (12 fps review copy; only changed shots re-render)
   sh tools/make.sh /home/user/virgino-videoma/films/one-load range S E (full-quality proof of a passage)
   sh tools/make.sh /home/user/virgino-videoma/films/one-load final     (the film: out/film.mp4, timings in out/timings.log)
