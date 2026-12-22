# Notifications

## The chain

1. **Firebase project** `zill-push` (sender id 535116238049, `google_app_id` `1:535116238049:android:f4aa433bad2126934ebba0`), Cloud Messaging HTTP v1 API.
2. **Sending** happens either from the working environment (`pub/send-push.py`, which signs a JWT with the service-account key held in the vault entry `firebase-service-account-zill-fcm-9d2907`) or from the repository's GitHub Actions:
   - `.github/workflows/push-test.yml` — manual FCM send to the topic; data-only on purpose.
   - `.github/workflows/broadcast.yml` — signs a `broadcast.json` (title, body, validity in days) with `BROADCAST_SEED_B64` and then calls `push-test.yml`, so every owner broadcast is both an in-app card and a push.
3. **Topic** `zill_all` for everyone (`zill-test` for tests). The app subscribes on first run.
4. **In the app**: `classes.dex` patches `FirebaseMessagingService.onMessageReceived` to call `ZillFcm.onMessage`, which hands the payload to `ZillPushService`. The manifest already declares the base class for `MESSAGING_EVENT`, so no manifest surgery is needed. The message is **data-only** so the app draws its own look (banner, cross, knock) on channel `zill_msg4`; a notification payload would be drawn flat by the system, which is what the owner rejected.
5. **Permissions** in `AndroidManifest.xml`: `INTERNET`, `POST_NOTIFICATIONS`, `com.google.android.c2dm.permission.RECEIVE`, `WAKE_LOCK`, `RECEIVE_BOOT_COMPLETED`, `SCHEDULE_EXACT_ALARM`, `ACCESS_NETWORK_STATE`, the foreground-service permissions for audio playback, `USE_FULL_SCREEN_INTENT`.

## What the admin panel shows

The settings screen has the update console: the content number, the app version, the subscribe line («الاشتراك: متسجّل ✓» with the timestamp the app recorded), the last signature error, and the publish button (`نشر التحديث`, `#admPublish`).

## Proven on a device

Cold start on the admin build: the app took its set, the panel read `الاشتراك: متسجّل ✓` with a timestamp, and one real broadcast through FCM (topic `zill_all`, data-only) arrived as a notification on channel `zill_msg4` with the title and body that were sent.
