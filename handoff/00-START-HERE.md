# بناء ظل ادمن ومستخدم — start here

_This is the first file to read. It is written for a cold reader: a person or an AI who has just been handed this project and knows nothing about it._

## What the app is

ظِلّ ("Zill", shade) is a Coptic Orthodox Android app in Arabic (Egyptian dialect), with no English on screen: the daily readings (القطمارس), the Agpeya, the psalmody (التمجيد), the Khulagi (الخولاجي), the church calendar, and a large library of Coptic content. Its content updates through signed sets, so the app itself rarely needs a new APK.

## The two builds

| | admin | user |
|---|---|---|
| package | `com.zill.adminapp` | `com.zill.app.test` |
| versionCode / versionName | 5543 / 0.9.68 | 5542 / 0.9.58 |
| follows | `staging.json` | `manifest.json` |
| what is extra | password lock, admin panel, publish console | nothing |

## Read in this order

1. [index.md](index.md) — the map and the live numbers.
2. [builds.md](builds.md) — how an APK is assembled and signed.
3. [updates.md](updates.md) — the update engine, the set format, publishing and rollback. **Read this before you ship anything.**
4. [content.md](content.md) — the content layout and where every file comes from.
5. [notifications.md](notifications.md) — Firebase and the broadcast path.
6. [admin-vs-user.md](admin-vs-user.md) — the differences that matter.
7. [accounts.md](accounts.md) — every service, and which vault entry holds each secret.
8. [work-queue.md](work-queue.md) — what is left to do and what is known to be broken.
9. [ai-handoff.md](ai-handoff.md) — the rules and the first three checks, written for an AI.

## How to build and publish, in one paragraph

Build the tree from the **served** list of the current set, change only what you mean to change, prove every other file is byte-identical, assemble the APK from the previous signed APK of the same build (replacing `assets/public/`, the changed dexes and the manifest version), gate it with `verify-apk.py` until it prints `RESULT GREEN`, sign with `zill-release.jks`. For a content set: build the new list, sign it with the pack and shell keys, upload the files, wait until each answers 200 with the right sha256, and only then move `staging.json`. Verify the live site with `set-verify.mjs` before you tell anyone it is done. Then refresh this handoff.

## What the passphrase unlocks

The two encrypted archives: everything needed to continue the app — the app signing keystore and its password, the update signing seeds, the GitHub token, the Firebase service account, the full source tree, and every script. Anyone with the archives **and** the passphrase can sign an APK that every installed app will accept and push content to every user. The passphrase is in the owner's vault, never in this repository.

## The rules the owner set — do not break them

1. **Updates must never break anything.** A set that fails verification leaves the app on its current files; never ship one that could leave a screen broken.
2. **Everything matches القطمارس** — the reference app is the only authority for text and order. Never a word that is not in the source, never a dropped or paraphrased line.
3. **No unannounced changes to the user build.** The admin stage first; users only with his approval.
4. **Test on the emulator before anything reaches him.** He is not the test device.
5. **No English in the app, no notes on screen.**
6. **No secrets in the repository, its history, a log, a screenshot or a message.**
