# WhatsApp audio ("sound") sticker: what is known and what is not

Status as of 2026-12-03. **No real sample has been inspected yet.** Everything below is secondhand.

## Reported by news sources (WABetaInfo, 9to5Mac, Beebom)
- WhatsApp began rolling out "sound stickers" to Android beta (2.26.47.1) and iOS TestFlight in late Nov 2026.
- Creation is **inside WhatsApp**: Stickers → Create → pick a video from the gallery → WhatsApp converts it to an animated sticker → "Add sound" (original sound, preset effect, audio file, or new recording).
- Recipients see an audio badge. Sticker is muted until tapped, then loops 3 times.

## Claimed by third-party tool sites (conflicting, unverified)
- One group says the importable source is a 512×512 H.264 + AAC MP4, up to 5 s.
- Another says a "real" sound sticker is animated WebP + Opus OGG.
- These cannot both be the internal format. Treat both as guesses.

## Not found
- No documented public intent or Sticker API field for importing audio stickers. The official pack API (ENABLE_STICKER_PACK) is documented for silent WebP only.
- The internal storage/transport format (container, codecs, metadata) is unknown.

## How the app handles this
- Engine #1 (`mp4-source-engine`) makes a 512×512 H.264 + AAC MP4 and opens WhatsApp's own creator. It is labelled "sound sticker **source**", never "audio sticker", and `verifiedByWhatsApp` is always `false`.
- A file with no audio track is labelled "silent animated clip".
- Handoff never reports success: WhatsApp gives no confirmation.

## Next step to finish the main goal
1. Create a sound sticker in WhatsApp, then export/pull the sticker file (or the sent media from the chat's storage).
2. Open **Settings → Sample inspector** and pick it. It lists RIFF chunks (WebP) or MP4 boxes and tracks, plus EXIF/XMP text.
3. Compare with the app's output, then add a new engine (`registerEngine`) matching the real structure. `MAX_SOUND_STICKER_SECONDS` in `src/utils/config.js` must be updated from the sample.
