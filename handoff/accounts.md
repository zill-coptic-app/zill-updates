# Accounts and services

Nothing secret is written in this document. Every credential lives in the owner's vault; the entry name is given so a new tool can ask for it through the owner rather than look for it in a file.

| what | address / identifier | purpose | secret lives in |
|---|---|---|---|
| GitHub repository | `github.com/zill-coptic-app/zill-updates` (branch `main`) | the update site, the releases, the workflows | GitHub App token, vault entry `github-zill-updates-app-token-205461` |
| GitHub Pages | `https://zill-coptic-app.github.io/zill-updates/` | serves manifests, lists, set files, this handoff | same token |
| GitHub releases | `github.com/zill-coptic-app/zill-updates/releases` | the APKs | same token |
| Firebase project | `zill-push`, sender 535116238049 | Cloud Messaging | service-account key, vault entry `firebase-service-account-zill-fcm-9d2907` |
| FCM topic | `zill_all` (tests: `zill-test`) | broadcast delivery | — |
| Set signing keys | Ed25519 pack + shell | sign manifests, lists and shell entries | vault entries `zill-pack-signing-793424` and `zill-shell-signing-0e32a7` |
| App signing keystore | `zill-release.jks`, alias `zill` | signs the APKs | vault entry `item-9a8bad` (keystore password) |
| Reference app | `https://app.orsozoxi.net/` | the authority for text and order | none (public) |
| Emulator | Appetize, account `zill-emulator@mail.instinct.com`, app `7pam5bu3tsgqhcjm63rtkssyaa` | device testing over the ADB tunnel | vault entry for the account |
| GitHub Actions secrets | `BROADCAST_SEED_B64`, `FCM_SA_JSON` | broadcast signing, FCM send | in the repository's Actions secrets |
| Google Play | not used | the app is distributed as an APK, never uploaded to Play | — |

Two rules that must hold: the app signing keystore and its password never leave the owner's control, and no token, password or key is ever written into a document, a log, a commit, or a chat message.
