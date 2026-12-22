# Builds

## One tree, two APKs

Both builds are the same web app, packaged from the same directory (615 web files, audio excluded from the APK). The APK carries the tree as `assets/public/` so the app works offline on first launch; the update engine replaces it with a downloaded set when one is newer.

- admin: `com.zill.adminapp`, versionCode **5543**, versionName **0.9.68**
- user: `com.zill.app.test`, versionCode **5542**, versionName **0.9.58**

The admin build additionally carries the password lock, the admin panel, `ZillPromotePlugin` (the publish path) and `ZillKey` (the single token reader). The user build carries neither.

## What goes into an APK

1. Start from the previous signed APK of the same build as the base: its native libraries, resources and assets other than `assets/public/` are kept byte for byte.
2. Replace `assets/public/` with the current tree (audio excluded).
3. Replace only the dex files that changed: `classes3.dex` (ZillPromotePlugin) and `classes4.dex` (ZillKey, ZillNotify) in admin; add the verifier dex (`classes6.dex` admin, `classes5.dex` user) for `com.zill.app.ZillVerifyPlugin`.
4. Register the plugin in `assets/capacitor.plugins.json`.
5. Patch `AndroidManifest.xml`: versionName and versionCode.
6. `zipalign -p -f 4`, then `apksigner sign` (v1+v2+v3, min-sdk 24).

Helper: `pack_v2.py <base.apk> <out.apk> <oldVer> <newVer> <versionCode> <vdexName>`. Java sources for the plugins live in `apk/src/`; compile with `javac -encoding UTF-8` against the Android SDK's `android.jar`, Capacitor's `classes.jar` and small stubs for the app's own classes, then `d8 --min-api 24`.

## Signing

- App signing: `zill-release.jks`, alias `zill`, EC secp256r1, SHA256withECDSA, valid to 2054. The password is in the owner's vault (entry `item-9a8bad`); a copy is kept at `apk/zill-release.pass` (mode 0600) and must never be committed or pasted into a document.
- Set signing uses two Ed25519 seeds, kept in the vault: pack key `zill-pack-signing-793424`, shell key `zill-shell-signing-0e32a7`. Their public halves are pinned in `pub/sign.mjs` and in the app; `sign.mjs` refuses to sign if a seed does not match the pinned public key.

## Gate before anything is delivered

`python3 apk/verify-apk.py <apk> <admin|user> <tree dir>` must print `RESULT GREEN`. It checks: package and versionCode, permissions (including POST_NOTIFICATIONS), the plugin list (ZillPush exactly once, ZillPromote only in admin), that every web file matches the tree byte for byte, the offline content directory, zip alignment, the signature, and that it is signed with the release key. It prints the sha256.

## Release

Create a GitHub release on `zill-coptic-app/zill-updates` with the APK as the asset, tag `build-<versionName>`, and verify GitHub's own computed digest matches the local sha256. If the tag name is already taken by an older build of the same version number, publish under a distinct tag (for example `build-0.9.58-user`) rather than overwriting.
