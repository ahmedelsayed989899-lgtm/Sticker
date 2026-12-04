import { Preferences } from '@capacitor/preferences';
import { SoundStickerNative as N } from 'soundsticker-native';

const KEY = 'soundsticker.db.v1';
let db = null;
const defaults = () => ({ settings: { lang: 'ar', theme: 'dark', videoBitrate: 600000, volume: 1 }, stickers: [], packs: [] });
const save = () => Preferences.set({ key: KEY, value: JSON.stringify(db) });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export async function init() {
  const { value } = await Preferences.get({ key: KEY });
  const d = defaults();
  db = value ? { ...d, ...JSON.parse(value) } : d;
  db.settings = { ...d.settings, ...db.settings };
  return db;
}
export const settings = () => db.settings;
export const setSetting = async (k, v) => { db.settings[k] = v; await save(); };

export const stickers = () => [...db.stickers].sort((a, b) => b.createdAt - a.createdAt);
export const sticker = (id) => db.stickers.find((s) => s.id === id);
export async function addSticker({ name, result, project }) {
  const id = uid();
  const { path } = await N.persistFile({ path: result.path, folder: 'stickers', name: `${id}.mp4` });
  // Keep the full imported source independently from the trimmed/exported sticker.
  // This preserves the original video and its original audio for future edits.
  const sourceExt = project.path?.includes('.') ? project.path.split('.').pop().replace(/[^a-z0-9]/gi, '').toLowerCase() : 'mp4';
  const sourcePath = project.path
    ? (await N.persistFile({ path: project.path, folder: 'sources', name: `${id}_original.${sourceExt || 'mp4'}` })).path
    : '';
  const thumb = result.thumb ? (await N.persistFile({ path: result.thumb, folder: 'thumbnails', name: `${id}.jpg` })).path : '';
  const rec = {
    id, name, path, sourcePath, thumb, createdAt: Date.now(), durationMs: result.durationMs, sizeBytes: result.sizeBytes,
    kind: result.kind, engineId: result.engineId, verifiedByWhatsApp: false, packIds: [], exportStatus: 'local',
    source: { durationMs: project.durationMs, width: project.width, height: project.height, sizeBytes: project.sizeBytes, hasAudio: !!project.hasAudio, startMs: project.startMs, endMs: project.endMs },
    audio: { present: result.kind === 'sound-sticker-source', originalPreserved: !!sourcePath && !!project.hasAudio, volume: project.volume, muted: project.muted }
  };
  db.stickers.push(rec); await save(); return rec;
}
export async function updateSticker(id, patch) { Object.assign(sticker(id), patch); await save(); }
export async function removeSticker(id) {
  const s = sticker(id); if (!s) return;
  await N.deleteFile({ path: s.path });
  if (s.sourcePath) await N.deleteFile({ path: s.sourcePath });
  if (s.thumb) await N.deleteFile({ path: s.thumb });
  db.stickers = db.stickers.filter((x) => x.id !== id);
  db.packs.forEach((p) => { p.stickerIds = p.stickerIds.filter((x) => x !== id); });
  await save();
}

export const packs = () => db.packs;
export const pack = (id) => db.packs.find((p) => p.id === id);
export async function addPack(name) { const p = { id: uid(), name, iconId: null, stickerIds: [] }; db.packs.push(p); await save(); return p; }
export async function renamePack(id, name) { pack(id).name = name; await save(); }
export async function removePack(id) {
  db.packs = db.packs.filter((p) => p.id !== id);
  db.stickers.forEach((s) => { s.packIds = s.packIds.filter((x) => x !== id); }); await save();
}
export async function addToPack(packId, stickerId) {
  const p = pack(packId), s = sticker(stickerId);
  if (!p.stickerIds.includes(stickerId)) { p.stickerIds.push(stickerId); s.packIds.push(packId); if (!p.iconId) p.iconId = stickerId; await save(); }
}
export async function removeFromPack(packId, stickerId) {
  const p = pack(packId); p.stickerIds = p.stickerIds.filter((x) => x !== stickerId);
  const s = sticker(stickerId); if (s) s.packIds = s.packIds.filter((x) => x !== packId);
  if (p.iconId === stickerId) p.iconId = p.stickerIds[0] ?? null; await save();
}
export const storageInfo = () => N.storageInfo();
export const clearCache = () => N.clearTemp();
