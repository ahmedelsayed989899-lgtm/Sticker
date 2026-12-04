import { SoundStickerNative as N } from 'soundsticker-native';
import { t, setLang, getLang, errText } from '../app/i18n.js';
import { go } from '../app/router.js';
import * as db from '../services/storage-manager.js';
import { $, esc, fmtSize } from '../utils/dom.js';
import { QUALITY, APP_VERSION } from '../utils/config.js';

export const applyTheme = (th) => { document.documentElement.dataset.theme = th; };

export async function settings(root) {
  const s = db.settings(); const info = await db.storageInfo().catch(() => ({ stickers: 0, temp: 0, freeBytes: 0 }));
  const sel = (id, opts, cur) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  root.innerHTML = `<header class="top"><button class="icon" id="b">‹</button><h2>${t('settings')}</h2><span></span></header>
  <label class="field">${t('lang')}${sel('lang', [['ar', 'العربية'], ['en', 'English']], s.lang)}</label>
  <label class="field">${t('theme')}${sel('theme', [['dark', t('dark')], ['light', t('light')]], s.theme)}</label>
  <label class="field">${t('quality')}${sel('q', Object.entries(QUALITY).map(([k, v]) => [v, t('q_' + k)]), s.videoBitrate)}</label>
  <label class="field">${t('defVolume')}<input type="range" id="vol" min="0" max="1" step="0.05" value="${s.volume}"></label>
  <h3>${t('storage')}</h3><p class="mono small">${t('stStickers')}: ${fmtSize(info.stickers)}<br>${t('stTemp')}: ${fmtSize(info.temp)}<br>${t('stFree')}: ${fmtSize(info.freeBytes)}</p>
  <button class="btn ghost" id="clr">${t('clearCache')}</button><span id="ok" class="ok"></span>
  <h3>${t('inspector')}</h3><p class="small muted">${t('inspectorHint')}</p><button class="btn ghost" id="insp">${t('inspectBtn')}</button><pre id="out" class="out"></pre>
  <h3>${t('privacy')}</h3><p class="small">${t('privacyText')}</p>
  <h3>${t('about')}</h3><p class="small mono">${t('appName')} · ${t('version')} ${APP_VERSION}</p>`;
  $('#b').onclick = () => go('home');
  $('#lang').onchange = async (e) => { await db.setSetting('lang', e.target.value); setLang(e.target.value); go('settings'); };
  $('#theme').onchange = async (e) => { await db.setSetting('theme', e.target.value); applyTheme(e.target.value); };
  $('#q').onchange = (e) => db.setSetting('videoBitrate', +e.target.value);
  $('#vol').onchange = (e) => db.setSetting('volume', +e.target.value);
  $('#clr').onclick = async () => { await db.clearCache(); $('#ok').textContent = t('cleared'); };
  $('#insp').onclick = async () => {
    try { $('#out').textContent = JSON.stringify(await N.inspectSample(), null, 2); }
    catch (e) { if (e.code !== 'CANCELLED') $('#out').textContent = errText(e) + '\n' + esc(e.message); }
  };
}
