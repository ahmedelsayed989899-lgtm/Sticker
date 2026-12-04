import { SoundStickerNative as N } from 'soundsticker-native';

/**
 * Public surfaces only: detect WhatsApp, open it, share a file. WhatsApp exposes no documented
 * intent that imports an audio sticker, so every result here has confirmed:false.
 * The user finishes in WhatsApp's own Create sticker flow.
 */
export async function status() { return (await N.getWhatsAppStatus()).installed; }

export async function handoff(stickerPath, name, pkg) {
  const installed = await status();
  if (!installed.length) { const e = new Error('not installed'); e.code = 'NOT_INSTALLED'; throw e; }
  const target = pkg ?? installed[0].package;
  await N.saveToGallery({ path: stickerPath, name });   // so WhatsApp's gallery picker can find it
  await N.openWhatsApp({ package: target });
  return { handedOff: true, confirmed: false, package: target };
}
export const shareAsVideo = (path, pkg) => N.shareFile({ path, package: pkg });

/** Shares a local pack's MP4 files to WhatsApp together. This sends media with audio;
 * it does not claim to import the files into WhatsApp's sticker tray.
 */
export async function sharePack(paths, pkg) {
  if (!Array.isArray(paths) || !paths.length) throw new Error('الحزمة لا تحتوي على مقاطع.');
  const installed = await status();
  if (!installed.length) { const e = new Error('not installed'); e.code = 'NOT_INSTALLED'; throw e; }
  return N.shareFiles({ paths, package: pkg ?? installed[0].package });
}
