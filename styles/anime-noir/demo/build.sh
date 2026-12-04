#!/bin/sh
# Build "2%" from the library root:  sh styles/anime-noir/demo/build.sh [final|proxy|range S E]
# Everything runs through tools/make.sh (cached chunks, parallel audio, copy mux). The film: styles/anime-noir/demo/out/film.mp4
HERE=$(cd "$(dirname "$0")" && pwd)
POSTER_T=${POSTER_T:-182} exec sh "$HERE/../../../tools/make.sh" "$HERE" "${@:-final}"
