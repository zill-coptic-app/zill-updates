# Admin build vs user build

| | admin (`com.zill.adminapp`) | user (`com.zill.app.test`) |
|---|---|---|
| manifest followed | `staging.json` | `manifest.json` |
| password lock | yes | no |
| admin panel + update console | yes | no |
| publish path (`ZillPromotePlugin`, `ZillKey`) | yes | no |
| native verifier (`ZillVerify` + `ZillEd25519`) | yes (`classes6.dex`) | yes (`classes5.dex`) |
| daily cleanup | never runs | runs once a day |
| notifications | identical | identical |

`classes.dex` and `classes2.dex` are byte-identical in both builds; that is where the push code lives.

## The publish path

Publishing now happens from our side: a set is signed in the working environment and uploaded to the Pages site (see [updates.md](updates.md)). The admin panel's publish button exists and reports its state, but it is no longer the route the owner uses.

## What the panel lines mean

- **رقم تحديث المحتوى** — the content set number the app is running.
- **نسخة التطبيق** — versionName and versionCode of the installed APK.
- **الاشتراك: متسجّل ✓ / مش متسجّل ✗** — whether the FCM subscription succeeded, with the time it was recorded.
- **آخر خطأ تحقق** — the last signature error, if any (mirrors `localStorage['zill.sig.err']`).
- **نشر التحديث** — the publish button (`#admPublish`).
