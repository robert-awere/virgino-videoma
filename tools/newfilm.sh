#!/bin/sh
# Start a new film from a style's demo engine:  sh tools/newfilm.sh <new-folder> [style-slug, default anime-noir]
# Copies the demo's source (code, timeline, page, mix, fonts, voice lines, CREDITS) without its renders, caches or voice audio,
# and writes NEXT.md: the order to replace things in. Build it with: sh tools/make.sh <new-folder> proxy
# The copy is a starting point for the engine only: replace the story, shots, props, palette and timings (DIRECTOR.md).
set -e
LIB=$(cd "$(dirname "$0")/.." && pwd)
DEST=${1:?usage: newfilm.sh <new-folder> [style-slug]}; SLUG=${2:-anime-noir}
SRC="$LIB/styles/$SLUG/demo"
[ -f "$SRC/index.html" ] || { echo "no demo page at styles/$SLUG/demo/index.html"; exit 2; }
[ -e "$DEST" ] && { echo "$DEST already exists; pick a new folder"; exit 2; }
mkdir -p "$DEST"; DEST=$(cd "$DEST" && pwd)   # absolute: the copy below runs from inside the demo folder
# everything but outputs and generated files
( cd "$SRC" && find . -type f \
    ! -path './out/*' ! -path './.cache/*' ! -path './stills/*' ! -path './review/*' ! -path './proof/*' \
    ! -name '*.mp4' ! -name '*.wav' ! -name '*.mp3' ! -name '*.npy' ! -name 'events.json' ! -name 'dur.json' \
  | while read -r f; do mkdir -p "$DEST/$(dirname "$f")"; cp "$f" "$DEST/$f"; done )
# the demo's build.sh finds make.sh relative to the library; the copy calls it by absolute path
[ -f "$DEST/build.sh" ] && printf '#!/bin/sh\n# sh build.sh [final|proxy|range S E]\nHERE=$(cd "$(dirname "$0")" && pwd)\nexec sh "%s/tools/make.sh" "$HERE" "${@:-final}"\n' "$LIB" > "$DEST/build.sh"
printf 'out/\n.cache/\n*.mp4\n*.wav\n*.ttf\nevents.json\nvoice/dur.json\n' > "$DEST/.gitignore"   # keeps the source and subtitles, not renders
cat > "$DEST/NEXT.md" <<EOF
# Next steps (started from styles/$SLUG/demo)

1. TREATMENT.md: replace the demo's with yours (logline, structure, shot table, cue map, sound table).
2. timeline.js: DUR, SHOTS, LINES, SFX, AMB, MUS: the one timeline for picture, sound and captions.
3. voice/lines.json: your lines (ids match LINES); make.sh runs the TTS when this file changes.
4. src/shots.js: one function per scene name used in SHOTS; reuse the rig, plates and fx, replace the content.
5. src/pal.js, src/plates.js, the character rig: your palette, places and people.
6. index.html <title>, CREDITS (yours; keep the licences of any fonts and tools you use).
7. sh tools/make.sh $DEST proxy     (12 fps review copy; only changed shots re-render)
   sh tools/make.sh $DEST range S E (full-quality proof of a passage)
   sh tools/make.sh $DEST final     (the film: out/film.mp4, timings in out/timings.log)
EOF
echo "new film at $DEST (from styles/$SLUG/demo); read $DEST/NEXT.md"
