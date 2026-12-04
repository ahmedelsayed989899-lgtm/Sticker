import { STICKER_SIZE, MAX_SOUND_STICKER_SECONDS } from '../utils/config.js';

/**
 * KIND is what the app is allowed to call a file. A file without an audio track is never
 * labelled as a sound sticker. Even SOUND_SOURCE only means "MP4 with audio in the layout
 * reported for WhatsApp's creator"; WhatsApp's own acceptance is tracked separately.
 */
export const KIND = { SOUND_SOURCE: 'sound-sticker-source', SILENT: 'silent-animated', INVALID: 'invalid' };

export function validate(probe, cfg = {}) {
  const size = cfg.size ?? STICKER_SIZE;
  const maxMs = (cfg.maxSeconds ?? MAX_SOUND_STICKER_SECONDS) * 1000 + 150;
  const errors = [], warnings = [];
  const tracks = probe?.tracks ?? [];
  const v = tracks.find((t) => t.mime?.startsWith('video/'));
  const a = tracks.find((t) => t.mime?.startsWith('audio/'));
  if (!v) errors.push('no_video_track');
  else if (v.mime !== 'video/avc') errors.push('video_not_h264');
  if (a && a.mime !== 'audio/mp4a-latm') errors.push('audio_not_aac');
  if (probe?.width !== size || probe?.height !== size) errors.push('not_square_512');
  if ((probe?.durationMs ?? 0) > maxMs) errors.push('too_long');
  if (v?.durationUs && a?.durationUs && Math.abs(v.durationUs - a.durationUs) > 100000) warnings.push('av_duration_mismatch');
  if (cfg.maxBytes && probe.sizeBytes > cfg.maxBytes) errors.push('too_big');
  if (!cfg.maxBytes) warnings.push('size_limit_unknown');
  const kind = errors.length ? KIND.INVALID : a ? KIND.SOUND_SOURCE : KIND.SILENT;
  return { ok: errors.length === 0, errors, warnings, kind };
}

export const avDeltaMs = (probe) => {
  const v = probe.tracks?.find((t) => t.mime?.startsWith('video/')), a = probe.tracks?.find((t) => t.mime?.startsWith('audio/'));
  return v?.durationUs && a?.durationUs ? Math.round(Math.abs(v.durationUs - a.durationUs) / 1000) : null;
};
