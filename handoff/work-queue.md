# Open work, review bands, audits, known defects

## The queue, in the order the owner set

1. **Review band 1** — harm and notes (sets 333/334). Done.
2. **Review band 2** — the Bible. **On hold, waiting on the owner's word.** The reference carries Daniel 3 with 97 vocalised verses in the Greek division; the app's pack has 30 unvocalised verses in the Hebrew division. Zero of verses 1–30 match word for word, so the chapter has to be **replaced** with the reference's text, not appended. The same applies to the missing chapters: Daniel 13–14, Esther 11–16, Psalms 151–153, and the Deuterocanon.
3. **Review band 3** — the readings references. **Audited 2026-12-22, no defect found.** All 366 days of the daily Katamars were compared slot by slot against the reference's own day files (3,294 slots): every citation and every word of text is identical. The earlier suspicion of wrong psalm references came from comparing the citations against the Bible chapter files, whose versification differs from the citations the Katamars uses; against the reference's own day files they match exactly.
4. **Review band 4** — the Agpeya structure. **Order and names shipped in set 359.** The reference's order (باكر first, then ٣ ٦ ٩, then الساعة الحادية عشر (الغروب), الساعة الثانية عشر (النوم), الستار, نصف الليل, صلوات أخرى) and its two hour names are live. **Half-night is now its three services, shipped in set 360.** The single entry held 2,786 words against the reference's 10,089; the three services were rebuilt from the reference's own text (decrypted from the reference's own assets/agpya/agypa.orso), section by section, 13 + 12 + 12 sections and 4,024 + 2,048 + 4,045 words, with every line of the reference present and nothing added. The app's Agpeya list now reads باكر، ٣، ٦، ٩، الساعة الحادية عشر (الغروب)، الساعة الثانية عشر (النوم)، الستار، نصف الليل الخدمة الأولى، الثانية، الثالثة، صلوات أخرى — the reference's eleven entries in its order.
5. **Review band 5** — the Khulagi / المنجلية lists. **Shipped in set 361.** Both lists now follow the reference's own order and names. المنجلية reads الخولاجى المقدس، الأجبية، القطمارس، السنكسار، الإبصلمودية السنوية، الإبصلمودية الكيهكية، دلال أسبوع الآلام، صلوات القسم (the reference's eight, in its order), then the eight entries the reference does not carry — صلوات اللقان، صلاة السجدة، صلاة القنديل، تفسير الأب تادرس يعقوب، طقس الكنيسة، مدايح، قطمارس الصوم الكبير بالتفسير، القطمارس اليومي — kept, not dropped. Two names took the reference's form: الخولاجي → الخولاجى المقدس and السنكسار اليومي → السنكسار. Inside الخولاجى المقدس the reference's order is رفع بخور باكر، الحمل، الباسيلي، الغريغوري، لغة الإشارة، ألحان المناسبات و الأعياد; the app shows its five with text in that order (لغة الإشارة stays hidden until the book is built), then قدّاس القديس كيرلس، صلوات القِسَم، صلوات تَبريك، صلوات متنوعة، الملحق. The menu badge carries the pack index, so no stored route moved: بخور باكر, ألحان المناسبات, كيرلس and تبريك were each opened after the change and landed on their own text.
6. **Review band 6** — the medium and simple rites.
7. **The audits** — after the bands.
8. **The soom pack** — 55 decoded sections, 1,763 rows, waiting on the reference's day indexing before it can be wired into the readings.
9. **Cyril** — waits until the review bands are done.

## Known defects and open questions

- **Storage**: the content is ~189 MiB and each downloaded bundle is a full copy. The daily cleanup (set 356) keeps the running bundle only, which brings a device to roughly 190 MB of content plus the app and caches. The floor is the content itself.
- **Old WebViews**: fixed — the updater uses the app's own Ed25519 verifier when `crypto.subtle` cannot do Ed25519, and no longer bails before trying.
- **Device verification backlog**: the cleanup's after-run check (set still running, a broadcast still arriving, levels and settings intact) has not been run on a device because the emulator account had no minutes left. The harness and the live-set acceptance check are what back it.
- **Publish with no stored token** was dropped: publishing now happens from our side.
- **A set built for an older APK** is covered by the logic harness, not by a device test.

## Removed / retired (withdrawn, not live)

- **The retirement guard in js/app.js (zillSetForVcGuard)** — reset a device to its built-in files whenever the installed APK's versionCode was greater than ZILL_SET_FOR_VC. Removed 2026-12-22 (set 353) because it silently disabled every set on a newer APK, which is why content stopped reaching the owner's phone. Now: replaced by zillSetMinApkGuard, which only records the versionCode and never resets or retires anything.
- **The test card on the home screen** — a visible test tile. Removed 2026-12-22 (set 351) because it was a test artefact and did not belong on the owner's screen. Now: gone from js/app.js.
- **The hardcoded GitHub token inside the app** — a personal access token compiled into ZillKey, read by the owner-send plugin. Removed 2026-12-21 (build 0.9.64) because a baked credential is a leak, and it never worked: the approval was written and read by nobody. Now: one reader (ZillKey) over the encrypted prefs, with named failures; no credential is compiled into any dex.
- **The publish button as the delivery route** — the admin panel's نشر التحديث path for pushing a set. Removed 2026-12-22 (policy, not code) because the owner decided publishing happens from our side. Now: sets are signed and uploaded from the working environment; the button still exists and reports its state, but it is not the route.
- **The old verifier gate (a hard stop before the native verifier)** — updaterCheck() returning crypto-ed25519-unsupported before edVerify() could use the app's own verifier. Removed 2026-12-22 (set 356) because it made a device with an old WebView unable to take any set, including the set that carried the fix. Now: the gate passes when either crypto.subtle or the native verifier is available.
- **Build 0.9.64 as the current admin build** — the admin APK distributed before this handoff. Removed 2026-12-22 (build 0.9.68) because superseded. Now: 0.9.68 / 5543 is current; 0.9.64 is history and its release stays for reference only.

## House rules that shape the queue

- The reference app is the only authority. The print fills only a gap the reference genuinely lacks.
- Never publish a page that visibly stops, and never a word that is not in the source.
- Publish what is finished and verified; stage ahead of published; never publish a set that leaves a screen broken.
