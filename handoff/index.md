# بناء ظل ادمن ومستخدم — handoff

_Generated 2026-12-29 09:14 UTC from the live site and the GitHub releases. Do not edit by hand: run `node pub/handoff/gen.mjs` (or the release step) and it rewrites these files._

## What this is

ظِلّ ("Zill", shade) is a Coptic Orthodox Android app: the daily readings (القطمارس), the Agpeya prayers, the psalmody (التمجيد), the Khulagi (الخولاجي), the church calendar and a large library of Coptic content — Arabic UI, Egyptian dialect, no English on screen. It ships in two builds from one web tree, and the web content is delivered as signed **sets** that update without a new APK.

| | admin build | user build |
|---|---|---|
| package | `com.zill.adminapp` | `com.zill.app.test` |
| latest release | [zill-admin-0.9.68.apk](https://github.com/zill-coptic-app/zill-updates/releases/download/build-0.9.68/zill-admin-0.9.68.apk) — 57,201,559 bytes, `f1f95812b114ea5e21296b5d29e08b33ac17b02dda893dd65d817b68ed046ff6` | [zill-user-0.9.58.apk](https://github.com/zill-coptic-app/zill-updates/releases/download/build-0.9.58-user/zill-user-0.9.58.apk) — 57,193,309 bytes, `6435a96ffca45bbb98d00af8ffddbab285ccc8059f1decdcd3e2a4b375aee76b` |
| follows | the staging manifest (`staging.json`) | the public manifest (`manifest.json`) |
| extra | password lock, admin panel, publish console | nothing extra |

Live numbers right now:

- admin stage: **manifest 468**, shell **374**, list `look468-adm-list.json` (666 files, sha256 `1bdcf1d24469788f4f806bb31d812506a470a4aaf909dc76467f415fe66c00ae`)
- users: **manifest 468**, shell 368; `published.json` still at 462 (it only feeds the admin panel’s «اتنشر الساعة» line — the update route is `manifest.json`)
- content footprint: 218.3 MiB across 666 files
- `js/updater.js`: 71,165 bytes, `509ebf986b8192c2d40f7eea8b1a083b8e1cdd3923a257e4223782d5da9b0dfe`; `js/app.js`: 178,572 bytes, `4f42c29898f87053e3774c92051a62752f9e73c2789b75055f0143582be3a69d`

## The two archives

The documents here are public and contain no secrets. The working material and the credentials are in two encrypted archives (AES-256, encrypted filenames); the passphrase is held by the owner in his vault and is not in this repository.

| archive | where | what is inside |
|---|---|---|
| `zill-handoff-secrets.7z` | [handoff/zill-handoff-secrets.7z](zill-handoff-secrets.7z) (stable path) | the source tree for both builds, every build and publish script, the content generation scripts and their inputs, the update engine, and the credentials |
| `zill-handoff-content.7z` | the rolling release `handoff`: [releases/tag/handoff](https://github.com/zill-coptic-app/zill-updates/releases/tag/handoff) | the large content payload: `content/`, `audio/`, `img/` — the data the app serves, not code |

Both are refreshed on every change to the app, in the same step as the change.

## Removed / retired

This handoff is a mirror of the app as it stands, not a log. Anything withdrawn is listed here, with when and why, instead of being left described as live.

- **صلوات القِسَم as an entry inside الخولاجى المقدس** — a second copy of the part in the Khulagi menu (pack group 6, 17 sections), next to its own المنجلية row. Removed 2026-12-23 (set 364) because the reference carries صلوات القسم as its own المنجلية entry and does not list it inside الخولاجى المقدس; and the row's text is the fuller rendering (qism.json, 8,454 words against the group's 2,508). Now: the المنجلية row صلوات القسم is the single reachable copy, opening the numbered flat text the reference shows; the group's text stays in the pack, only out of the Khulagi menu.
- **The retirement guard in js/app.js (zillSetForVcGuard)** — reset a device to its built-in files whenever the installed APK's versionCode was greater than ZILL_SET_FOR_VC. Removed 2026-12-22 (set 353) because it silently disabled every set on a newer APK, which is why content stopped reaching the owner's phone. Now: replaced by zillSetMinApkGuard, which only records the versionCode and never resets or retires anything.
- **The test card on the home screen** — a visible test tile. Removed 2026-12-22 (set 351) because it was a test artefact and did not belong on the owner's screen. Now: gone from js/app.js.
- **The hardcoded GitHub token inside the app** — a personal access token compiled into ZillKey, read by the owner-send plugin. Removed 2026-12-21 (build 0.9.64) because a baked credential is a leak, and it never worked: the approval was written and read by nobody. Now: one reader (ZillKey) over the encrypted prefs, with named failures; no credential is compiled into any dex.
- **The publish button as the delivery route** — the admin panel's نشر التحديث path for pushing a set. Removed 2026-12-22 (policy, not code) because the owner decided publishing happens from our side. Now: sets are signed and uploaded from the working environment; the button still exists and reports its state, but it is not the route.
- **The old verifier gate (a hard stop before the native verifier)** — updaterCheck() returning crypto-ed25519-unsupported before edVerify() could use the app's own verifier. Removed 2026-12-22 (set 356) because it made a device with an old WebView unable to take any set, including the set that carried the fix. Now: the gate passes when either crypto.subtle or the native verifier is available.
- **Build 0.9.64 as the current admin build** — the admin APK distributed before this handoff. Removed 2026-12-22 (build 0.9.68) because superseded. Now: 0.9.68 / 5543 is current; 0.9.64 is history and its release stays for reference only.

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
