# بناء ظل ادمن ومستخدم — handoff

_Generated 2026-12-22 18:42 UTC from the live site and the GitHub releases. Do not edit by hand: run `node pub/handoff/gen.mjs` (or the release step) and it rewrites these files._

## What this is

ظِلّ ("Zill", shade) is a Coptic Orthodox Android app: the daily readings (القطمارس), the Agpeya prayers, the psalmody (التمجيد), the Khulagi (الخولاجي), the church calendar and a large library of Coptic content — Arabic UI, Egyptian dialect, no English on screen. It ships in two builds from one web tree, and the web content is delivered as signed **sets** that update without a new APK.

| | admin build | user build |
|---|---|---|
| package | `com.zill.adminapp` | `com.zill.app.test` |
| latest release | [zill-admin-0.9.68.apk](https://github.com/zill-coptic-app/zill-updates/releases/download/build-0.9.68/zill-admin-0.9.68.apk) — 57,201,559 bytes, `f1f95812b114ea5e21296b5d29e08b33ac17b02dda893dd65d817b68ed046ff6` | [zill-user-0.9.58.apk](https://github.com/zill-coptic-app/zill-updates/releases/download/build-0.9.58-user/zill-user-0.9.58.apk) — 57,193,309 bytes, `6435a96ffca45bbb98d00af8ffddbab285ccc8059f1decdcd3e2a4b375aee76b` |
| follows | the staging manifest (`staging.json`) | the public manifest (`manifest.json`) |
| extra | password lock, admin panel, publish console | nothing extra |

Live numbers right now:

- admin stage: **manifest 356**, shell **289**, list `look356-list.json` (622 files, sha256 `7a9b64dfc13630a04d58d4046d83ab92cb7d1382d891cc0d012654ca6ab5341c`)
- users: **manifest 343**, shell 277; `published.json` at 340
- content footprint: 189.1 MiB across 622 files
- `js/updater.js`: 71,165 bytes, `509ebf986b8192c2d40f7eea8b1a083b8e1cdd3923a257e4223782d5da9b0dfe`; `js/app.js`: 170,466 bytes, `afadfa22829de46eba3332c8c9f6cf29d29b5fad6398b4897a0543d5deb13946`

## The two archives

The documents here are public and contain no secrets. The working material and the credentials are in two encrypted archives (AES-256, encrypted filenames); the passphrase is held by the owner in his vault and is not in this repository.

| archive | where | what is inside |
|---|---|---|
| `zill-handoff-secrets.7z` | [handoff/zill-handoff-secrets.7z](zill-handoff-secrets.7z) (stable path) | the source tree for both builds, every build and publish script, the content generation scripts and their inputs, the update engine, and the credentials |
| `zill-handoff-content.7z` | the rolling release `handoff`: [releases/tag/handoff](https://github.com/zill-coptic-app/zill-updates/releases/tag/handoff) | the large content payload: `content/`, `audio/`, `img/` — the data the app serves, not code |

Both are refreshed on every change to the app, in the same step as the change.

## Files in this handoff

| file | what it covers |
|---|---|
| [builds.md](builds.md) | the two builds, signing, how each APK is assembled from the tree |
| [updates.md](updates.md) | the update engine end to end: formats, signatures, native Ed25519 fallback, publishing, rollback, exact commands |
| [content.md](content.md) | the content layout, what each area holds, how it is generated and sourced |
| [notifications.md](notifications.md) | Firebase, the topic, the workflows, the app-side path, the panel |
| [admin-vs-user.md](admin-vs-user.md) | what each build contains, the publish path, what the panel lines mean |
| [accounts.md](accounts.md) | every account and service by address and purpose, and which vault entry holds each secret |
| [work-queue.md](work-queue.md) | the open work, the review bands, the audits, the known defects |
| [ai-handoff.md](ai-handoff.md) | if you are an AI picking this up: the rules, what not to touch, the first three checks |

## Site map

- `https://zill-coptic-app.github.io/zill-updates/` — the update site (GitHub Pages from the `main` branch of `zill-coptic-app/zill-updates`)
- `staging.json` — signed manifest the admin build follows
- `manifest.json` — signed manifest the user build follows
- `published.json` — what is released to users
- `look<N>-list.json` — the file list for set N (name, sha256, size, URL)
- `set<N>-<file>` — a changed file for set N
- `/handoff/` — this documentation
