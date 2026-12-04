import { SoundStickerNative as N } from 'soundsticker-native';
import { session, log } from '../app/session.js';

/** Opens the system picker (photo picker on Android 13+, no storage permission needed) and returns a project. */
export async function importVideo() {
  try {
    const p = await N.pickVideo();
    log('imported', p.durationMs, `${p.width}x${p.height}`, 'audio=' + p.hasAudio);
    session.project = { path: p.path, thumb: p.thumb, durationMs: p.durationMs, width: p.width, height: p.height, hasAudio: p.hasAudio, sizeBytes: p.sizeBytes, tracks: p.tracks };
    return session.project;
  } catch (e) { log('import failed', e.code, e.message); throw e; }
}
