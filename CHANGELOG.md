## 0.1.3
- Adopted the simplified SoundSticker app icon.
- Added Android legacy density icons and adaptive launcher icon resources.
- Added a build step to install the custom icon after Capacitor creates the Android platform.

# Changelog

## 0.1.1
- Preserve the full imported source video separately when saving a sticker.
- Keep original audio in the source copy and in the trimmed H.264 + AAC export unless muted.
- Preserve the imported video's extension for reliable local playback.
- Add an original-video playback action in the sticker library.
- Delete the original source copy when its sticker is deleted.
- Add source-file storage accounting in the native plugin.
- Keep WhatsApp import/installation status explicitly unconfirmed.

## 0.1.2
- Add multi-file pack sharing to WhatsApp using Android ACTION_SEND_MULTIPLE.
- Preserve MP4 audio during sharing and report the shared item count.
- Clarify that this action shares videos with audio and does not confirm sticker-pack import.
