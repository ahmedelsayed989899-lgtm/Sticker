import { mp4SourceEngine } from './engines/mp4-source-engine.js';
const engines = new Map();
export const registerEngine = (e) => engines.set(e.id, e);
export const getEngine = (id) => engines.get(id) ?? mp4SourceEngine;
registerEngine(mp4SourceEngine);
/** Engine contract: { id, label, verifiedByWhatsApp, export(project,{onStage,onProgress,settings}), cancel() } */
export const activeEngine = () => getEngine('mp4-source');
