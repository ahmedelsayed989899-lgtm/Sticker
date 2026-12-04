/** In-memory state shared across the create flow. */
export const session = { project: null, result: null, log: [] };
export const log = (...a) => { const l = a.map(String).join(' '); session.log.push(`${new Date().toISOString()} ${l}`); console.log('[SoundSticker]', l); };
