# SoundSticker

Android app (Capacitor 8 + Kotlin/Media3) that trims a video, preserves its original audio, and exports a square H.264 + AAC MP4 source file. Arabic (default, RTL) and English. The exported MP4 is **not** claimed to be a WhatsApp audio sticker; WhatsApp compatibility and its private audio-sticker format remain unverified.

## App icon

SoundSticker uses the approved simplified dark icon with a video/play symbol, audio waves, and a WhatsApp accent. Android launcher assets are stored in `assets/android-icons/` and installed after `npx cap add android` by `scripts/install-android-icons.sh`.

## Update 0.1.2 — pack multi-share

- Pack details now provide a single Android share action for all MP4 clips in that pack.
- The native bridge shares the videos together with read permissions, preserving their AAC audio.
- The UI explicitly describes this as sharing videos with audio, not importing a sound-sticker pack into WhatsApp.

## Update 0.1.1 — original video retention

- The editor exports a square H.264 + AAC MP4, retaining the selected video's original audio unless the user mutes it.
- Saving a sticker now also copies the complete imported source video into the app's private `sources` folder. The original file is kept separately from the trimmed export, with its file extension preserved.
- The sticker library can preview the trimmed result and play the original source video independently.
- Deleting a sticker also deletes its retained original source and thumbnail.
- This is still an audio-bearing MP4 source file, not a verified WhatsApp-native sound sticker. The WhatsApp handoff status remains unconfirmed.

## State
Source foundation only; Android compilation and device behavior are not yet verified:
splash, home, import, editor (trim handles, volume, mute, live waveform), real processing with real progress and cancel, preview, saved stickers, local packs, WhatsApp detection/handoff, settings, **sample inspector**.

## Honest limits
- WhatsApp has no public API to import an audio sticker. The app opens WhatsApp and you finish in its creator. It never claims success.
- Files without audio are labelled "silent animated clip", never "audio sticker".
- The real sound-sticker format is **unknown**. No sample has been successfully inspected, so the five-second editor limit is only a provisional app setting, not a confirmed WhatsApp limit. See `docs/WHATSAPP_FORMAT_FINDINGS.md`.
- Silent WebP pack export for the official WhatsApp pack API is not implemented. Packs are local collections; "export" saves their MP4s to the gallery.
- Storage uses Capacitor Preferences (JSON), not SQLite.
- The included eight Node tests validate classification rules only; they do not test Android encoding, WhatsApp acceptance, or installation.

## Swap the export engine
`src/services/export-engine.js` registers engines with `{id, label, verifiedByWhatsApp, export(), cancel()}`. Add one for the real format and make it active.

See `BUILD.md` and `tests/MANUAL.md`.
