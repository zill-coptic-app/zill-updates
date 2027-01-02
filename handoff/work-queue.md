# Open work, review bands, audits, known defects

## The live set

- **users:** set **551** — **664 files** (`look551-list.json`, sha256 `b86b4ecd0639187d383ff6157d6b89e3521d4c0c2255dd7b05f7cbd1e791157a`) — shell 421 — published 2027-01-02T10:15:59Z
- **admin stage:** set 551 — 667 files (`look551-adm-list.json`, sha256 `cf8977589765e2fd26737034f96be6b577d1ab5a02ec4f762ba2040f539910bf`)

_This line is rewritten by every refresh, so it always names the set the app is actually serving._

> **Delivery archive status (checked 2027-01-02):** the documents here are refreshed to set **551**, but the encrypted content archive on the rolling release `handoff` has **not** been rebuilt since set 494. The archive therefore does **not** carry the 551 content pack. Rebuild pending; do not treat the archive as matching the live set until this line is replaced by a verified digest.

## Recent sets

| set | published | files | what changed |
|---|---|---|---|
| 551 | 2027-01-02 10:07:48 UTC | 664 | set 551 |
| 550 | 2027-01-02 09:37:37 UTC | 664 | set 550 |
| 549 | 2027-01-02 09:26:31 UTC | 664 | set 549 |
| 548 | 2027-01-02 09:12:07 UTC | 664 | set 548 |
| 547 | 2027-01-02 08:25:10 UTC | 664 | set 547 |
| 546 | 2027-01-02 08:12:51 UTC | 664 | set 546 |
| 545 | 2027-01-02 07:50:13 UTC | 664 | set 545 |
| 544 | 2027-01-01 20:25:49 UTC | 664 | set 544 |
| 543 | 2027-01-01 19:58:01 UTC | 664 | set 543 manifest |
| 542 | 2027-01-01 19:49:45 UTC | 664 | set 542 |
| 541 | 2027-01-01 19:26:50 UTC | 664 | set 541 |
| 540 | 2027-01-01 19:14:53 UTC | 664 | set 540 |
| 539 | 2027-01-01 15:55:50 UTC | 664 | set 539 |
| 538 | 2027-01-01 11:28:04 UTC | 664 | set 538 |
| 537 | 2026-12-31 22:12:11 UTC | 664 | set 537 |
| 536 | 2026-12-31 21:52:05 UTC | 664 | set 536 |
| 535 | 2026-12-31 19:53:07 UTC | 664 | set 535 |
| 534 | 2026-12-31 17:45:37 UTC | 664 | set 534 |
| 533 | 2026-12-31 15:55:24 UTC | 664 | set 533 |
| 532 | 2026-12-31 13:48:10 UTC | 664 | set 532 |
| 531 | 2026-12-31 12:22:18 UTC | 664 | set 531 |
| 530 | 2026-12-31 11:51:03 UTC | 664 | set 530 |
| 529 | 2026-12-31 10:11:35 UTC | 664 | set 529 |
| 528 | 2026-12-31 09:44:26 UTC | 664 | set 528 |
| 527 | 2026-12-31 08:11:16 UTC | 664 | set 527 |
| 526 | 2026-12-31 07:58:11 UTC | 664 | set 526 |
| 525 | 2026-12-31 07:38:15 UTC | 664 | set 525 |
| 524 | 2026-12-31 05:14:07 UTC | 664 | set 524 |
| 523 | 2026-12-31 04:47:41 UTC | 666 | set 523 |
| 522 | 2026-12-31 04:25:37 UTC | 666 | set 522 |
| 521 | 2026-12-31 04:07:05 UTC | 666 | set 521 |
| 520 | 2026-12-31 03:58:32 UTC | 666 | set 520 |
| 519 | 2026-12-31 03:40:24 UTC | 666 | set 519 |
| 518 | 2026-12-30 19:49:14 UTC | 666 | set 518 |
| 517 | 2026-12-30 19:28:16 UTC | 666 | set 517 |
| 516 | 2026-12-30 19:05:57 UTC | 666 | set 516 |
| 515 | 2026-12-30 18:46:57 UTC | 666 | set 515 |
| 514 | 2026-12-30 18:35:34 UTC | 666 | set 514 |
| 513 | 2026-12-30 18:07:28 UTC | 666 | set 513 |
| 512 | 2026-12-30 17:49:59 UTC | 666 | set 512 |

_Built from the commits that moved `manifest.json`, and each set's own list for its file count._

## The queue, in the order the owner set

1. **Review band 1** — harm and notes (sets 333/334). Done.
2. **Review band 2** — the Bible. **In progress; first batch shipped in set 366.** Six books now carry the reference's own vocalised text verbatim — عوبديا، حجى، فليمون، 2 يوحنا، 3 يوحنا، يهوذا — with the plain text unchanged because it already matches the reference word for word once the diacritics are removed (130 verses checked, 0 missing). Measured across all 73 books: 70 map by name to a reference directory; only three really lack chapters (استير 11–16، مزامير 151، دانيال 13–14) — the reference store's sixteen duplicate « (n)» files are what made other books look short. The chapter commentary is untouched, and no question bank needed rewriting for this batch because no quoted wording changed.  **On hold, waiting on the owner's word.** The reference carries Daniel 3 with 97 vocalised verses in the Greek division; the app's pack has 30 unvocalised verses in the Hebrew division. Zero of verses 1–30 match word for word, so the chapter has to be **replaced** with the reference's text, not appended. The same applies to the missing chapters: Daniel 13–14, Esther 11–16, Psalms 151–153, and the Deuterocanon.
3. **Review band 3** — the readings references. **Audited 2026-12-22, no defect found.** All 366 days of the daily Katamars were compared slot by slot against the reference's own day files (3,294 slots): every citation and every word of text is identical. The earlier suspicion of wrong psalm references came from comparing the citations against the Bible chapter files, whose versification differs from the citations the Katamars uses; against the reference's own day files they match exactly.
4. **Review band 4** — the Agpeya structure. **Order and names shipped in set 359.** The reference's order (باكر first, then ٣ ٦ ٩, then الساعة الحادية عشر (الغروب), الساعة الثانية عشر (النوم), الستار, نصف الليل, صلوات أخرى) and its two hour names are live. **Half-night is now its three services, shipped in set 360.** The single entry held 2,786 words against the reference's 10,089; the three services were rebuilt from the reference's own text (decrypted from the reference's own assets/agpya/agypa.orso), section by section, 13 + 12 + 12 sections and 4,024 + 2,048 + 4,045 words, with every line of the reference present and nothing added. The app's Agpeya list now reads باكر، ٣، ٦، ٩، الساعة الحادية عشر (الغروب)، الساعة الثانية عشر (النوم)، الستار، نصف الليل الخدمة الأولى، الثانية، الثالثة، صلوات أخرى — the reference's eleven entries in its order.
5. **Review band 5** — the Khulagi / المنجلية lists. **Shipped in set 361.** Both lists now follow the reference's own order and names. المنجلية reads الخولاجى المقدس، الأجبية، القطمارس، السنكسار، الإبصلمودية السنوية، الإبصلمودية الكيهكية، دلال أسبوع الآلام، صلوات القسم (the reference's eight, in its order), then the eight entries the reference does not carry — صلوات اللقان، صلاة السجدة، صلاة القنديل، تفسير الأب تادرس يعقوب، طقس الكنيسة، مدايح، قطمارس الصوم الكبير بالتفسير، القطمارس اليومي — kept, not dropped. Two names took the reference's form: الخولاجي → الخولاجى المقدس and السنكسار اليومي → السنكسار. Inside الخولاجى المقدس the reference's order is رفع بخور باكر، الحمل، الباسيلي، الغريغوري، لغة الإشارة، ألحان المناسبات و الأعياد; the app shows its five with text in that order (لغة الإشارة stays hidden until the book is built), then قدّاس القديس كيرلس، صلوات القِسَم، صلوات تَبريك، صلوات متنوعة، الملحق. The menu badge carries the pack index, so no stored route moved: بخور باكر, ألحان المناسبات, كيرلس and تبريك were each opened after the change and landed on their own text.
6. **Review band 6** — the medium and simple rites. **In progress; first slice shipped in set 362.** The Khulagi pack was carrying transcription marks onto the page: 116 lines began with a markdown heading marker (التوزيع in الباسيلي and الغريغوري and ألحان المناسبات, and قسمة ذبح إسحق in صلوات القِسَم), one line began with a stray double asterisk, and four Latin typesetting notes — «(small, centred, full width)», «(small, centred)» — sat in كيرلس and متنوعة. The التوزيع section was rendering «# سبحوا الله فى جميع قديسيه الليلويا» on the app. Markers and notes are gone; every line is kept (10,724 parts before and after). Second slice shipped in set 363: the 81 inline footnote numbers that were printed inside the القِسَم text (111–208) are gone, and the Syriac body that sat misplaced at the end of صلوات متنوعة was rejoined to القِسَم's own القسمة السريانية section, where its closing line «إلى هنا تمَّت صلواتُ القِسْم» belongs — متنوعة now ends at بيان السبع أواشي الكبار, no line was dropped (10,724 parts before and after). Set 365 takes the reference's own spelling for the two liturgies it names in its الخولاجى menu — القداس الباسيلى and القداس الغوريغورى — the same way the list already carries الخولاجى المقدس. Also settled in set 364: صلوات القِسَم no longer appears twice. The reference lists it as its own المنجلية entry and shows it as a numbered flat text — «1: الميلاد وسنوي», «2: باسيلي سنوي», … — which is what that row opens; the copy that sat inside الخولاجى المقدس is out of that menu, so one row carries the part. Its group stays in the pack untouched. Still open in this band: the opening title-page text, the appendix rite 992–993 items, the seven Coptic litany labels, the four wrong words and four shortened titles, the five page-boundary starts, the inline footnote numbers, the رفع بخور باكر four litanies, and the تبريك section 1/2 boundary with the p926 marginal note.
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

- **صلوات القِسَم as an entry inside الخولاجى المقدس** — a second copy of the part in the Khulagi menu (pack group 6, 17 sections), next to its own المنجلية row. Removed 2026-12-23 (set 364) because the reference carries صلوات القسم as its own المنجلية entry and does not list it inside الخولاجى المقدس; and the row's text is the fuller rendering (qism.json, 8,454 words against the group's 2,508). Now: the المنجلية row صلوات القسم is the single reachable copy, opening the numbered flat text the reference shows; the group's text stays in the pack, only out of the Khulagi menu.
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
