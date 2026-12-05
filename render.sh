#!/usr/bin/env sh
# macOS/Linux: render the picture, build the stems, mix.  usage: ./render.sh [voiceover.wav]
set -e
cd "$(dirname "$0")/studio"
npx remotion render src/index.ts Documentary out/documentary_raw.mp4 --muted --crf 17
cd ..
if [ -n "$1" ]; then python3 tools/build_stems.py --vo "$1"; else python3 tools/build_stems.py; fi
python3 tools/mix.py studio/out/case studio/out/documentary_raw.mp4 studio/out/final.mp4
