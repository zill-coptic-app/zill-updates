# Open work, review bands, audits, known defects

## The queue, in the order the owner set

1. **Review band 1** — harm and notes (sets 333/334). Done.
2. **Review band 2** — the Bible. **On hold, waiting on the owner's word.** The reference carries Daniel 3 with 97 vocalised verses in the Greek division; the app's pack has 30 unvocalised verses in the Hebrew division. Zero of verses 1–30 match word for word, so the chapter has to be **replaced** with the reference's text, not appended. The same applies to the missing chapters: Daniel 13–14, Esther 11–16, Psalms 151–153, and the Deuterocanon.
3. **Review band 3** — the readings references.
4. **Review band 4** — the Agpeya structure.
5. **Review band 5** — the Khulagi / المنجلية lists.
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

## House rules that shape the queue

- The reference app is the only authority. The print fills only a gap the reference genuinely lacks.
- Never publish a page that visibly stops, and never a word that is not in the source.
- Publish what is finished and verified; stage ahead of published; never publish a set that leaves a screen broken.
