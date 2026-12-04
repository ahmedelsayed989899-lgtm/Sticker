import { Capacitor } from '@capacitor/core';
import { t, errText } from '../app/i18n.js';
import { go } from '../app/router.js';
import { session, log } from '../app/session.js';
import { activeEngine } from '../services/export-engine.js';
import { avDeltaMs, KIND } from '../services/sticker-validator.js';
import * as db from '../services/storage-manager.js';
import * as wa from '../services/whatsapp-integration.js';
import { $, esc, fmtTime, fmtSize, dialog } from '../utils/dom.js';

export async function process(root) {
  const eng = activeEngine(); const stages = ['validate', 'encode', 'verify'];
  root.innerHTML = `<h2>${t('processing')}</h2><ol class="stages">${stages.map((s) => `<li id="s-${s}">${t('stage_' + s)}</li>`).join('')}</ol>
    <div class="bar"><div id="fill"></div></div><p id="pct" class="mono"></p><div id="msg"></div><button class="btn ghost" id="x">${t('cancel')}</button>`;
  $('#x').onclick = () => eng.cancel();
  const onStage = (s) => { stages.forEach((k) => $('#s-' + k).className = stages.indexOf(k) < stages.indexOf(s) ? 'done' : k === s ? 'now' : ''); };
  const onProgress = (pc) => {
    $('#fill').classList.toggle('indet', pc < 0);                         // -1 = native cannot report yet: show indeterminate, never a made-up number
    if (pc >= 0) { $('#fill').style.width = pc + '%'; $('#pct').textContent = pc + '%'; } else $('#pct').textContent = t('unknownProgress');
  };
  try {
    session.result = await eng.export(session.project, { onStage, onProgress, settings: db.settings() });
    log('export ok', session.result.kind, session.result.sizeBytes);
    go('preview');
  } catch (e) {
    log('export failed', e.code, e.message, e.detail);
    if (e.code === 'CANCELLED') return go('editor');
    $('#x').textContent = t('back'); $('#x').onclick = () => go('editor');
    $('#msg').innerHTML = `<p class="err">${errText(e)}</p><details><summary>${t('details')}</summary><pre>${esc(e.detail || e.message)}\n${esc(session.log.slice(-8).join('\n'))}</pre></details>`;
  }
}

export async function preview(root) {
  const r = session.result, p = session.project;
  const label = { [KIND.SOUND_SOURCE]: 'kind_sound', [KIND.SILENT]: 'kind_silent', [KIND.INVALID]: 'kind_invalid' }[r.kind];
  const d = avDeltaMs(r);
  root.innerHTML = `<header class="top"><button class="icon" id="b">‹</button><h2>${t('createSticker')}</h2><span></span></header>
  <div class="stage sq"><video id="v" playsinline loop></video></div>
  <div class="row"><button class="btn" id="pp">${t('play')}</button><button class="btn ghost" id="rp">${t('replay')}</button></div>
  <div class="card"><span class="badge ${r.kind === KIND.SOUND_SOURCE ? 'ok' : 'warn'}">${t(label)}</span>
    <p class="mono">${fmtTime(r.durationMs)} · ${r.width}×${r.height} · ${fmtSize(r.sizeBytes)}<br>${r.tracks.map((x) => x.mime).join(', ')}</p>
    <p class="small">${d === null ? t('avUnknown') : t('avDelta', { ms: d })}</p>
    <p class="small muted">${t('unverified')}</p>${r.validation.warnings.length ? `<p class="small muted">${r.validation.warnings.join(', ')}</p>` : ''}</div>
  <div id="msg"></div>
  <button class="btn block" id="sv">${t('save')}</button>
  <div class="grid2"><button class="btn ghost" id="gal">${t('saveGallery')}</button><button class="btn ghost" id="shr">${t('share')}</button></div>
  <button class="btn ghost block" id="wa">${t('sendWA')}</button><p class="small muted">${t('waNote')}</p>`;
  const v = $('#v'); v.src = Capacitor.convertFileSrc(r.path); v.volume = 1;
  $('#pp').onclick = () => (v.paused ? v.play() : v.pause());
  v.onplay = () => { $('#pp').textContent = t('pause'); }; v.onpause = () => { $('#pp').textContent = t('play'); };
  $('#rp').onclick = () => { v.currentTime = 0; v.play(); };
  const msg = (cls, txt) => { $('#msg').innerHTML = `<p class="${cls}">${esc(txt)}</p>`; };
  const run = (fn) => async () => { try { await fn(); } catch (e) { log('action failed', e.code, e.message); msg('err', e.code === 'NOT_INSTALLED' ? t('waNone') : errText(e)); } };
  let saved = null;
  const ensureSaved = async () => {
    if (saved) return saved;
    const name = await dialog({ title: t('name'), input: `Sticker ${new Date().toLocaleDateString()}`, ok: t('ok'), cancel: t('cancel') });
    if (!name) return null;
    saved = await db.addSticker({ name, result: r, project: p }); return saved;
  };
  $('#sv').onclick = run(async () => { if (await ensureSaved()) { msg('ok', t('saved')); $('#sv').disabled = true; } });
  $('#gal').onclick = run(async () => { const s = await ensureSaved(); if (!s) return; await (await import('soundsticker-native')).SoundStickerNative.saveToGallery({ path: s.path, name: s.name }); await db.updateSticker(s.id, { exportStatus: 'saved-to-gallery' }); msg('ok', t('savedGallery')); });
  $('#shr').onclick = run(async () => { const s = await ensureSaved(); if (s) await wa.shareAsVideo(s.path); });
  $('#wa').onclick = run(async () => {
    const s = await ensureSaved(); if (!s) return;
    await wa.handoff(s.path, s.name); await db.updateSticker(s.id, { exportStatus: 'handed-off-unconfirmed' }); msg('ok', t('waOpened'));
  });
  $('#b').onclick = () => go('editor');
  return () => v.pause();
}
