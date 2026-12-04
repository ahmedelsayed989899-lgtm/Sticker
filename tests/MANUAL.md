# Manual device tests (all NOT VERIFIED, no device was available when written)
Mark each with device model, Android version, WhatsApp version, date.

| # | Scenario | Status |
|---|----------|--------|
| 1 | Import video with audio | NOT VERIFIED |
| 2 | Import video without audio (result labelled silent) | NOT VERIFIED |
| 3 | Trim; handles clamp to max length | NOT VERIFIED |
| 4 | Original audio audible in output preview | NOT VERIFIED |
| 5 | A/V sync: delta shown on preview; listen for drift | NOT VERIFIED |
| 6 | Portrait video → 512×512 crop | NOT VERIFIED |
| 7 | Landscape video → 512×512 crop | NOT VERIFIED |
| 8 | Long video (10+ min) imports and trims without crash | NOT VERIFIED |
| 9 | 4K video | NOT VERIFIED |
| 10 | Save to My Stickers and to gallery (Android 8-9 asks permission) | NOT VERIFIED |
| 11 | Restart app; stickers restored | NOT VERIFIED |
| 12 | Create pack, add/remove stickers, rename, delete | NOT VERIFIED |
| 13 | Pack "save all to gallery" | NOT VERIFIED |
| 14 | Open WhatsApp / WhatsApp Business handoff, finish in WhatsApp creator | NOT VERIFIED |
| 15 | WhatsApp missing → clear message | NOT VERIFIED |
| 16 | **Reference test**: real WhatsApp sound sticker vs output via Sample inspector | NOT VERIFIED |
Automated: `npm test` (validator rules, 8 tests, run on Node 22: pass).
