# If you are an AI picking this up

Read this page first, then [updates.md](updates.md) before you touch anything that ships.

## The rules the owner set

1. **The reference app is the only authority** (`https://app.orsozoxi.net/`) for text, order and structure. The printed edition fills only a gap the reference genuinely lacks. Never invent, paraphrase or drop a line.
2. **No notes on screen, no English in the app.** Footnotes stay in the transcription record. The author credit line stays where the source has it.
3. **Publish what you finish and have verified.** Stage ahead of published. Never publish a set that leaves a screen broken, and never a set whose served files you have not hash-checked.
4. **No secrets anywhere** except the owner's vault: no token, password, key or cookie in a file, a commit, a log, a screenshot or a message.
5. **Never a build that has not been tested by us first.** The owner is not the test device.
6. **Nothing reaches users without the owner's approval.** The admin stage is where things land first.

## What not to touch

- The signing keys and the keystore; the vault entries in [accounts.md](accounts.md).
- `manifest.json` and `published.json` unless you are deliberately releasing to users; the admin stage is `staging.json`.
- User data in the app: levels, progress, settings, saved suggestions, the notification subscription, the publish approval.
- The pinned public keys in `pub/sign.mjs` and in the app.
- The unreferenced files in the content tree: they are deliberately left alone.

## The first three checks before you change anything

1. **What is actually live**: fetch `https://zill-coptic-app.github.io/zill-updates/staging.json`, `manifest.json` and `published.json`, and run `node pub/harness/set-verify.mjs`. If it does not print `RESULT PASS`, the site is not in the state this document describes.
2. **What the app is running**: on a device, `CapacitorUpdater.current()` and the admin panel's content number. A set downloads on one launch and runs from the next.
3. **That your change is the only change**: rebuild the tree from the **served** list of the current set, apply your edit, and prove every other file is byte-identical before you sign anything.

## The fastest way to break it

Publishing a manifest before the files it points at answer 200 with the right hash. The manifest moves last, always.
