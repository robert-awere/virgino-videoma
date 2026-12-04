#!/bin/sh
# One command, start to finish, with timings:  sh tools/make.sh <film> [final|proxy|range S E] [out.mp4]
#   final (default)  full film at 1920×1080/24, grain + crf 19 in the cached chunks, mux copies the picture     → <film>/out/film.mp4
#   proxy            12 fps 960×540 review copy, mux preset veryfast   → <film>/out/proxy.mp4
#   range S E        seconds S–E (at least 3) at full quality, at the whole film's loudness → <film>/out/range_S-E.mp4
# Fonts listed in <film>/fonts/fonts.txt (google/fonts OFL paths) are fetched first when missing.
# Steps (each skipped when the film has no use for it, each timed into <film>/out/timings.log):
#   voice   core/tts/tts.py when <film>/voice/lines.json is newer than voice/dur.json
#   events  core/render/events.mjs (needs window.EV)
#   mix     <film>/mix.py, run with the library's Python; it must write <film>/out/mix.wav
#   srt     subtitles_en.srt from the 'cue' events
#   check   core/render/readcheck.mjs (stops the build on a failing caption; skipped when the page has no TEXTS)
#   video   core/render/fastvideo.mjs: chunk cache, so an edit re-renders only the changed shots
#   mux     core/render/mux.sh (two-pass loudnorm to −14 LUFS, true-peak guard)
# The audio chain (voice → events → mix → srt) runs in parallel with the picture render.
# Environment: GRAIN (mux grain, default 2), POSTER_T (seconds: also writes <film>/poster.jpg), WORKERS (render workers).
set -e
LIB=$(cd "$(dirname "$0")/.." && pwd); export LIB
FILM=$(cd "${1:?usage: make.sh <film> [final|proxy|range S E] [out.mp4]}" && pwd); MODE=${2:-final}
OUTDIR="$FILM/out"; mkdir -p "$OUTDIR"; LOG="$OUTDIR/timings.log"
PY="$LIB/.venv/bin/python"; [ -x "$PY" ] || PY=python3
case "$MODE" in
  final) VARGS="--grain ${GRAIN:-2} --crf 19"; OUT=${3:-$OUTDIR/film.mp4}; export LEMO_MUX_VIDEO=copy ;;
  proxy) VARGS="--proxy"; OUT=${3:-$OUTDIR/proxy.mp4}; export LEMO_MUX_PRESET=${LEMO_MUX_PRESET:-veryfast} ;;
  range) S=${3:?range needs S E}; E=${4:?range needs S E}; awk -v s="$S" -v e="$E" 'BEGIN { exit !(e - s >= 3) }' || { echo "range must be at least 3 s (loudness normalisation needs 3 s of audio)"; exit 2; }; VARGS="--from $S --to $E --grain ${GRAIN:-2} --crf 19"; OUT=${5:-$OUTDIR/range_$S-$E.mp4}; export LEMO_MUX_VIDEO=copy ;;
  *) echo "mode must be final, proxy or range S E"; exit 2 ;;
esac
[ -n "$WORKERS" ] && VARGS="$VARGS --workers $WORKERS"
cd "$LIB"
START=$(date +%s)
echo "== $(date '+%F %T') make $MODE $FILM" >> "$LOG"
step() {   # step <name> <command…>: runs it, logs its seconds, fails the build if it fails
  n=$1; shift; s=$(date +%s)
  if "$@"; then echo "  $n $(( $(date +%s) - s ))s" | tee -a "$LOG"; else echo "  $n FAILED after $(( $(date +%s) - s ))s" | tee -a "$LOG"; return 1; fi
}
newer() { [ -f "$1" ] && { [ ! -f "$2" ] || [ "$1" -nt "$2" ]; }; }

audio() {
  if newer "$FILM/voice/lines.json" "$FILM/voice/dur.json"; then step voice "$PY" core/tts/tts.py "$FILM/voice/lines.json" "$FILM/voice"; fi
  step events node core/render/events.mjs "$FILM" >/dev/null
  if [ -f "$FILM/mix.py" ]; then   # skipped when events, mix.py and voice durations are unchanged since the last mix
    K=$(cat "$FILM/events.json" "$FILM/mix.py" "$FILM/voice/dur.json" 2>/dev/null | sha1sum | cut -c1-16)
    if [ -f "$OUTDIR/mix.wav" ] && [ "$(cat "$OUTDIR/mix.key" 2>/dev/null)" = "$K" ]; then echo "  mix cached" | tee -a "$LOG"
    else step mix "$PY" "$FILM/mix.py" && echo "$K" > "$OUTDIR/mix.key"; fi
  fi
  "$PY" -c "import json,sys;e=json.load(open(sys.argv[1]))['ev'];c=[{'t0':x['t'],'t1':x['t1'],'text':x['text']} for x in e if x['type']=='cue'];json.dump(c,open(sys.argv[2],'w'));sys.exit(0 if c else 3)" "$FILM/events.json" "$OUTDIR/cues.json" \
    && step srt "$PY" core/render/srt.py "$OUTDIR/cues.json" "$FILM/subtitles_en.srt"
  return 0
}
check() {
  s=$(date +%s); rc=0; node core/render/readcheck.mjs "$FILM" > "$OUTDIR/readcheck.txt" 2>&1 || rc=$?
  case $rc in
    0) echo "  check $(( $(date +%s) - s ))s" | tee -a "$LOG" ;;
    2) echo "  check skipped (no window.TEXTS)" | tee -a "$LOG" ;;
    *) grep BAD "$OUTDIR/readcheck.txt"; echo "  check FAILED (full report: $OUTDIR/readcheck.txt)" | tee -a "$LOG"; return 1 ;;
  esac
}

# fonts: .ttf files are not kept in git; fonts/fonts.txt lists google/fonts OFL paths (family/File), fetched when missing
if [ -f "$FILM/fonts/fonts.txt" ]; then
  while read -r f; do [ -n "$f" ] || continue
    [ -f "$FILM/fonts/${f#*/}.ttf" ] || curl -sSfL -o "$FILM/fonts/${f#*/}.ttf" "https://raw.githubusercontent.com/google/fonts/main/ofl/$f.ttf" || { echo "could not fetch font $f"; exit 1; }
  done < "$FILM/fonts/fonts.txt"
fi
check
audio > "$OUTDIR/audio.log" 2>&1 & AP=$!
# shellcheck disable=SC2086
step video node core/render/fastvideo.mjs "$FILM" $VARGS --out "$OUTDIR/picture.mp4" > "$OUTDIR/video.log" 2>&1 || { tail -5 "$OUTDIR/video.log"; exit 1; }
grep '^done' "$OUTDIR/video.log"
wait $AP || { cat "$OUTDIR/audio.log"; echo "audio chain failed"; exit 1; }
grep -E '^  ' "$OUTDIR/audio.log" || true
MIX="$OUTDIR/mix.wav"; [ -f "$MIX" ] || { echo "no $MIX: the film's mix.py must write it"; exit 1; }
if [ "$MODE" = range ]; then
  # a passage keeps the film's loudness: normalise the whole mix once (two-pass, linear; cached by the mix), cut the passage, copy the picture
  if [ ! -f "$OUTDIR/mix_norm.wav" ] || [ "$OUTDIR/mix.wav" -nt "$OUTDIR/mix_norm.wav" ]; then
    J=$(ffmpeg -hide_banner -nostats -i "$MIX" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
    g() { echo "$J" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
    ffmpeg -y -loglevel error -i "$MIX" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,alimiter=limit=0.84:level=false" -ar 48000 -c:a pcm_f32le "$OUTDIR/mix_norm.wav"
  fi
  step mux ffmpeg -y -loglevel error -i "$OUTDIR/picture.mp4" -ss "$S" -to "$E" -i "$OUTDIR/mix_norm.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -shortest "$OUT" || exit 1
  echo "  total $(( $(date +%s) - START ))s  → $OUT" | tee -a "$LOG"; exit 0
fi
step mux sh core/render/mux.sh "$OUTDIR/picture.mp4" "$MIX" "$OUT" 24 "${GRAIN:-2}" > "$OUTDIR/mux.log" 2>&1 || { cat "$OUTDIR/mux.log"; exit 1; }
grep -E '^ +(I|LRA|Peak):' "$OUTDIR/mux.log" || true
[ -n "$POSTER_T" ] && [ "$MODE" = final ] && ffmpeg -y -loglevel error -ss "$POSTER_T" -i "$OUT" -frames:v 1 -q:v 2 "$FILM/poster.jpg"
echo "  total $(( $(date +%s) - START ))s  → $OUT" | tee -a "$LOG"
