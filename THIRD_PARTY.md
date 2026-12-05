# Third-party software

None of these are included in the repository. They are installed by `npm install` / `pip install` or by you.

| Component | Licence | Notes |
|---|---|---|
| Remotion (`remotion`, `@remotion/cli`) | Remotion License (source-available) | Free for individuals, companies with up to 3 employees and non-profits; others need a company licence: https://www.remotion.dev/license |
| `@remotion/google-fonts` | MIT | |
| React, React DOM | MIT | |
| TypeScript | Apache-2.0 | |
| Courier Prime font | SIL Open Font License 1.1 | loaded from Google Fonts at render time |
| numpy, scipy, soundfile, contourpy | BSD | |
| Pillow | MIT-CMU (HPND) | |
| requests | Apache-2.0 | |
| opencv-python | Apache-2.0 | used by parallax_layers.py |
| rembg | MIT | downloads a segmentation model on first use; check that model's licence |
| faster-whisper | MIT | downloads a Whisper model on first use (OpenAI Whisper weights: MIT) |
| ffmpeg | LGPL / GPL (build-dependent) | installed separately; not distributed here |

## Data services used by tools/map_relief.py

- AWS Terrain Tiles (Mapzen/Tilezen): credit the sources listed at https://github.com/tilezen/joerd/blob/master/docs/attribution.md
- OpenStreetMap data via Overpass API and Nominatim: ODbL, credit "© OpenStreetMap contributors"; follow the OSMF usage policies.
