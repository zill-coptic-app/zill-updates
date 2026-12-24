# Content layout

Everything the app shows lives under `assets/public/` in the APK and in the same paths in a set.

| path | what it holds |
|---|---|
| `js/` | the app: `app.js` (screens, readings, calendar), `updater.js` (the update engine), `settings.js`, `dalal.js` and friends |
| `css/` | the stylesheets (the orange `#EE7429` accent, the dark theme) |
| `content/packs/` | the data packs: the Bible (`bible-ar.json`, `bible-ar-tashkeel.json`), the saints and their images (`saints-img.json`), the psalmody and Katamars records (`a7ad_1.json`, `a7ad_2.json`), the Khulagi lists, the calendar |
| `audio/` | the psalmody and reading recordings, one directory per subject (`joseph`, `daniel`, `moses`, …), each with a `_full.mp3` |
| `fonts/` | Noto Sans Coptic and the Arabic faces. **Noto Sans Coptic only** — the reference app's font file is never used, not even for comparison inside the app |
| `img/` | icons, the saints' images, the app's own artwork |

Content footprint today: 191.0 MiB over 623 files — roughly a quarter audio, half data packs, the rest code and images.

## Where the content comes from

- **The reference app is the only authority** for text and order: `https://app.orsozoxi.net/` (a Flutter web app). Its Bible is served as plain text per chapter at `https://app.orsozoxi.net/assets/assets/arbible/{old|new}/<NN-Book>/<chapter>.txt`, and its full asset list at `https://app.orsozoxi.net/assets/AssetManifest.json`.
- **The printed edition** fills a gap only where the reference genuinely lacks the text. It is never used to correct the reference.
- **The Katamars spreadsheets** (`katamars/soom/*.xlsx`, 55 files) decode through `katamars/xlsx_dec.py` into the soom pack (55 sections, 1,763 rows). The day indexing still has to be taken from the reference.
- No line is ever invented, paraphrased or dropped. If a source is missing, it is reported, never filled from memory.

## Rules the content follows

- Coptic text is orange `#EE7429` in دلال.
- No English on screen, and no notes of any kind in the app. Footnotes stay in the transcription record only.
- The author credit line `(تفسير القس أنطونيوس فكرى)` stays where the source has it.
- A page that is genuinely partial is left as it is and listed for the owner, never assembled from pieces.
