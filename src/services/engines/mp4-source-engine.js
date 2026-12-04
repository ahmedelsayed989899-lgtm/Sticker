import { SoundStickerNative as N } from 'soundsticker-native';
import { validate, KIND } from '../sticker-validator.js';
import { STICKER_SIZE } from '../../utils/config.js';

export class EngineError extends Error {
  constructor(code, message, detail = '') { super(message); this.code = code; this.detail = detail; }
}

/**
 * Engine #1: 512x512 H.264 + AAC MP4 with the original audio, meant to be picked in WhatsApp's own
 * "Create sticker" flow (per beta reports). It does NOT claim to produce WhatsApp's internal format.
 * Replace by registering another engine with the same shape once a real sample has been inspected.
 */
export const mp4SourceEngine = {
  id: 'mp4-source',
  label: 'MP4 (H.264 + AAC) for WhatsApp creator',
  verifiedByWhatsApp: false,
  async export(p, { onStage, onProgress, settings }) {
    onStage('validate');
    if (!p.hasAudio && !p.muted) p = { ...p, muted: true }; // nothing to keep; result will be classified silent
    onStage('encode');
    const sub = await N.addListener('progress', (e) => onProgress(e.percent));
    let out;
    try {
      out = await N.exportSticker({
        path: p.path, startMs: p.startMs, endMs: p.endMs, muted: p.muted, volume: p.volume,
        size: STICKER_SIZE, videoBitrate: settings.videoBitrate
      });
    } catch (e) {
      throw new EngineError(e.code || 'ENCODE_FAILED', e.message, String(e.message));
    } finally { sub.remove(); }
    onStage('verify');
    const validation = validate(out);
    if (!validation.ok) throw new EngineError('INVALID_OUTPUT', 'output failed validation', validation.errors.join(', '));
    return { ...out, validation, kind: validation.kind, engineId: this.id, verifiedByWhatsApp: false };
  },
  cancel: () => N.cancelExport()
};
export { KIND };
