# Case Doc Studio

Build long-form, documentary-style videos **in code**: 3D terrain maps, timelines, crime boards, profile overlays, calendars, charge panels and more. The edit lives in data files, Remotion renders it, and Python tools prepare the images, maps and audio.

The repo includes a short **fictional** demo case ("Elena Marsh", "Harrow Falls"). Every person, place and detail in it is invented, and all its images are generated placeholders.

![Frames from the demo case](docs/demo_frames.jpg)

## What it can do

| Shot type (`kind`) | What it is |
|---|---|
| `map` | 3D tilted terrain relief with roads/rivers, camera keyframes, labels and a radius ring |
| `photo` | Still image with slow push-in/pan, optional 2.5D parallax, ink reveal, text lines |
| `clip` | Video clip with grade and slow push |
| `carton` | 3D milk-carton style "missing" box |
| `title` | Title card over a parallax image |
| `calendar` | Month calendar with marked and struck-through days |
| `profile` | Subject profile overlay: corner ticks plus typed data rows |
| `pair` | Two photos side by side with captions ("then / now", "victim / suspect") |
| `board` | Crime board: cards, photos and red threads, with a moving camera |
| `house` | Architectural cross-section with highlighted rooms (illustrative) |
| `tally` | Tally-mark wall counting days |
| `timeline` | Parallax year timeline with events and photos |
| `poster` | Camera move across a document or poster, with highlight marks |
| `charges` | Charges panel with strike-through rows |
| `bars` | Sentence range bars |
| `grooming`, `distance` | Explainer diagrams (stages / a person pulled away) |
| `rename` | Name-change card |
| `collage`, `word`, `cta`, `next` | Photo grid, text card, call to action, end card |

Every shot also gets one of these transitions: `cut`, `dissolve`, `focus`, `push`, `glide`, `rise`, `dip` or `vhs`. Film grain, vignette, cold haze and a fine halftone dot texture sit on top of every frame.

## How it fits together

```
your script + voiceover
   │  tools/transcribe.py        word timings (words.json)
   │  tools/grade_images.py      your photos -> graded stills + size manifest
   │  tools/parallax_layers.py   optional cut-outs for 2.5D parallax
   │  tools/map_relief.py        real terrain + OpenStreetMap roads for a place
   ▼
tools/make_demo.py (copy it per case)   ── uses tools/edl.py ──>  studio/src/case/shots.json + sfx_cues.json
   ▼
studio/  (Remotion)  ->  npm run render  ->  picture (muted)
tools/build_stems.py ->  voice / music / sfx stems
tools/mix.py         ->  final MP4 (voice-led mix, -14 LUFS master)
tools/timeline_*     ->  optional tablet/phone timeline editor for reviewing the edit
```

## Setup

You need:

- **Node.js** 18 or newer
- **Python** 3.10 or newer
- **ffmpeg** on your PATH
- **Chrome or Chromium.** Remotion can download its own if you don't have one.

```bash
cd studio && npm install && cd ..
pip install -r requirements.txt
python tools/demo_assets.py        # placeholder images, demo map, clip, halftone overlay
cd tools && python make_demo.py && cd ..
cd studio && npm run studio        # live preview in the browser
npm run render                     # -> studio/out/documentary_raw.mp4 (no sound)
```

> **Windows tip:** keep the project in a short path such as `C:\dev\case-doc-studio`. Very long folder paths go past Windows' 260-character limit and break Remotion's video decoder ("read ENOTCONN" errors on clip shots).

## Making your own case

1. **Voiceover timings:** run `python tools/transcribe.py my_vo.wav studio/src/case/words.json`.
2. **Images:**
   - Write a small spec and run `python tools/grade_images.py spec.json`.
   - For parallax shots, run `python tools/parallax_layers.py name`.
3. **Map** (optional):
   - Run `python tools/map_relief.py --bbox S W N E --point town="Place, State" --streets-around town`.
   - Set `MAP_USER_AGENT` first (see below).
4. **Edit:**
   - Copy `tools/make_demo.py`, then write one `sh(...)` line per shot.
   - Use `W('word', after)` to land a shot on the moment a word is spoken.
   - Run it to write `shots.json`.
5. **Picture:** run `cd studio && npm run render`.
6. **Sound:**
   - Put your licensed music in `studio/public/case/music/` and list it in `studio/src/case/audio.json`:
     `{"beds": [["track.mp3", 0, 0]]}`
   - Put your licensed sound effects in `studio/public/case/sfx/` (file names are listed in `tools/edl.py`).
   - Then run:
     `python tools/build_stems.py --vo my_vo.wav`
     `python tools/mix.py studio/out/case studio/out/documentary_raw.mp4 studio/out/final.mp4`
7. **Review on a tablet** (optional):
   - Run `python tools/timeline_thumbs.py studio/out/final.mp4`, then `python tools/timeline_server.py`.
   - Open the address it prints. After you save, `python tools/timeline_diff.py` lists what changed.
   - The server has **no password**, so use it only on a network you trust.

**Restyling:** colours and the font live in `studio/src/doc/theme.tsx`. The disclaimer wording is in `studio/src/case/disclaimer.ts`.

## Licences and responsibilities: please read

- **This project's own code** is MIT-licensed (see `LICENSE`).
- **Remotion is not open source.** It's under the [Remotion License](https://www.remotion.dev/license):
  - Free for individuals, for-profit companies with up to 3 employees, and non-profits.
  - Larger companies need a paid company licence.
  - Check your eligibility before using this project.
- **Other dependencies** are listed in `THIRD_PARTY.md`.
- **Media you add is your responsibility.**
  - The repo ships no third-party photos, footage, music or sound effects.
  - Use only material you own, public-domain material, or material whose licence allows use in your videos.
  - Never commit those files to a public repo: `.gitignore` blocks media by default.
  - Stock-library licences usually forbid redistributing the raw files.
  - Fair use, where it applies, covers your finished commentary video, not sharing the source files.
- **Maps:**
  - Credit **"© OpenStreetMap contributors"** (ODbL) and the terrain source (see the [AWS Terrain Tiles attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)) wherever the map appears.
  - The map tool uses the public Overpass and Nominatim servers. Set `MAP_USER_AGENT` to identify yourself, and keep usage light, per the [OSM usage policies](https://operations.osmfoundation.org/policies/nominatim/).
- **Real cases involve real people.** Be accurate, label illustrations as illustrations, credit your sources, and be careful with victims' privacy, especially minors.
