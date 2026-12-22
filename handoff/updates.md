# The update engine

The app updates its **content** without a new APK. A signed "set" replaces files under `assets/public/`; the APK itself only has to change when native code changes.

## The pieces

| piece | what it is |
|---|---|
| manifest | `staging.json` (admin stage) and `manifest.json` (users): `manifest_version`, `packs[]`, `shell{}`, signatures |
| shell | `{version, files_url, files_sha256, files_count, min_shell, signature_b64}` — the web tree for that set |
| list | `look<N>-list.json`: `files: [{file_name, file_hash, size, url}]`, one entry per file |
| pack | small JSON data packs (for example `ui-labels`), each with its own sha256 in the manifest |
| bundle | what the native updater stores on the device: a directory of the files for one set |

## Signatures

Two Ed25519 keys, both pinned in the app and in `pub/sign.mjs`:

- **pack key** signs the manifest body (the manifest with `signature_b64` and `signed_bytes_sha256` removed, re-serialised as canonical JSON).
- **shell key** signs the shell entry (its own fields minus `signature_b64`).

Every file is then checked by SHA-256 against the list, and the list itself against `files_sha256` in the signed shell. Nothing is downloaded before the manifest verifies.

## Verification inside the app (`js/updater.js`)

`edVerify()` tries `crypto.subtle` Ed25519 first (WebView Chrome 137+). If that is unavailable it calls the app's own native verifier through the `ZillVerify` Capacitor plugin, which calls `com.zill.app.ZillEd25519.verify(pub, msg, sig)` with base64-decoded inputs. If neither path can answer, the check fails loudly and the app keeps running its current files — it never silently serves something unverified.

Two defects were found and fixed on the way, both worth knowing about:

1. `updaterCheck()` used to bail out with `crypto-ed25519-unsupported` before it ever reached the native verifier, so a device with an old WebView could never take any set — including the set that carried the fix. The gate now passes when either path exists.
2. `ZillVerifyPlugin` passed the base64 **text** of the message to the verifier instead of decoding it, so every native check returned false. It now decodes the message as well.

## The retirement rules

Older builds carried a guard that retired a set whose `ZILL_SET_FOR_VC` was lower than the installed APK's versionCode, resetting the app to its built-in files. That guard is **gone**. What remains is `zillSetMinApkGuard`, which only records the installed versionCode, clears the old retired marker, and never resets or retires anything. A set built for an older APK is simply ignored by a newer APK, not disabled.

## Daily cleanup (user build only)

Once a day the user build removes its own temporary data: every downloaded bundle except the running one, plus anything still downloading or waiting to switch; the retired-set marker; signature and heal diagnostics older than seven days; its own log beyond the newest twenty entries. It never touches levels, progress, settings, saved suggestions, the theme, the notification subscription or the publish approval, it says nothing to the user, and it does not run while the app is not visible, a dialog is open, or an update or publish is in flight. The running bundle id is read fresh before each delete, excluded explicitly, and re-read after it; if anything does not line up, the pass deletes nothing more. The admin build never runs it.

## Publishing a set (the exact steps)

1. Rebuild the tree from the **served** list of the current set (never from an older local copy), apply the change, and prove every other file is byte-identical to what is served.
2. Build the new list: copy the served list, change only the entries that changed, point their `url` at `set<N>-<file>`, recompute `file_hash` and `size`.
3. Sign: `PACK_SEED_PATH=… SHELL_SEED_PATH=… node pub/sign.mjs <current manifest> <new manifest> <shellVersion> look<N>-list.json <N> <new list>`.
4. Upload the changed files and the new list through the GitHub contents API on `main`.
5. Poll the Pages URL of each new file until it answers 200 **with the expected sha256**. Pages can take a few minutes; a 404 right after upload is normal.
6. Upload the new manifest as `staging.json` (with its current file sha) — only after step 5 passes. The manifest moves last, never first.
7. Verify the live site: `node pub/harness/set-verify.mjs` must print `RESULT PASS` (manifest signature, shell signature, list hash, file count, app.js hash, updater.js hash, no retirement write, guard absent, negative control).
8. Regenerate and upload the handoff (`pub/handoff/gen.mjs`), so the documentation matches what is live.

## Rollback

Keep the previous manifest and list (they are in `backups/set<N>/`). To roll back, re-upload the previous `staging.json` and re-run step 7. Because a set only ever replaces files listed in it, a rollback manifest pointing at the older list restores exactly those files. Never delete the older `set<N>-…` files from the site: an older manifest may still reference them.

## The device-side mechanics

A new set downloads on one launch and runs from the next. The admin panel's update line and `CapacitorUpdater.current()` are the only trustworthy reads of what is actually running; the app's own diagnostics also record the last signature error in `localStorage['zill.sig.err']`.
