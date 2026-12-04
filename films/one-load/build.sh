#!/bin/sh
# sh build.sh [final|proxy|range S E]   (run from anywhere; the repo's tools/make.sh does the work)
HERE=$(cd "$(dirname "$0")" && pwd)
exec sh "$HERE/../../tools/make.sh" "$HERE" "${@:-final}"
