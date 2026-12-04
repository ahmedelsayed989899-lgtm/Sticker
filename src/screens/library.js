import { Capacitor } from '@capacitor/core';
import { SoundStickerNative as N } from 'soundsticker-native';
import { t, errText } from '../app/i18n.js';
import { go } from '../app/router.js';
import * as db from '../services/storage-manager.js';
import * as wa from '../services/whatsapp-integration.js';
import { $, esc, fmtTime, fmtSize, dialog } from '../utils/dom.js';

const kindText = (k) => t(k === 'sound-sticker-source' ? 'kind_sound' : 'kind_silent');
const top = (title, back) => `<header class="top"><button class="icon" id="b">‹</button><h2>${title}</h2><span></span></header>`;

export async function stickers(root, { pickFor } = {}) {
  const list = db.stickers();
  root.innerHTML = `${top(t('myStickers'))}<div id="msg"></div>${list.length ? list.map((s) => `
    <div class="card item" data-id="${s.id}">
      ${s.thumb ? `<img class="th" src="${Capacitor.convertFileSrc(s.thumb)}" alt="">` : '<div class="th"></div>'}
      <div class="grow"><b>${esc(s.name)}</b><div class="small mono">${fmtTime(s.durationMs)} · ${fmtSize(s.sizeBytes)}</div>
      <span class="badge ${s.kind === 'sound-sticker-source' ? 'ok' : 'warn'}">${kindText(s.kind)}</span>
      ${s.sourcePath ? `<div class="small muted">${s.audio?.originalPreserved ? t('originalSavedWithAudio') : t('originalSaved')}</div>` : ''}</div>
      <div class="acts"><button data-a="play" title="معاينة الاستيكر">▶</button>${s.sourcePath ? '<button data-a="source" title="تشغيل الفيديو الأصلي">🎬</button>' : ''}<button data-a="pack">＋</button><button data-a="ren">✎</button><button data-a="shr">⇪</button><button data-a="del">🗑</button></div>
      <video class="inl" playsinline hidden></video></div>`).join('') : `<p class="muted empty">${t('noStickers')}</p>`}`;
  $('#b').onclick = () => go('home');
  root.onclick = async (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    const card = e.target.closest('.item'); const s = db.sticker(card.dataset.id);
    try {
      if (a === 'play' || a === 'source') {
        const v = card.querySelector('video'); v.hidden = false;
        v.src = Capacitor.convertFileSrc(a === 'source' && s.sourcePath ? s.sourcePath : s.path);
        v.volume = 1; v.currentTime = 0; await v.play();
      }
      if (a === 'ren') { const n = await dialog({ title: t('rename'), input: s.name, ok: t('ok'), cancel: t('cancel') }); if (n) { await db.updateSticker(s.id, { name: n }); go('stickers'); } }
      if (a === 'del' && await dialog({ title: t('del'), body: t('confirmDel'), ok: t('del'), cancel: t('cancel') })) { await db.removeSticker(s.id); go('stickers'); }
      if (a === 'shr') await wa.shareAsVideo(s.path);
      if (a === 'pack') {
        const ps = db.packs(); if (!ps.length) return go('packs');
        const id = await dialog({ title: t('addToPack'), choices: ps.map((p) => ({ value: p.id, label: p.name })), cancel: t('cancel') });
        if (id) await db.addToPack(id, s.id);
      }
    } catch (err) { $('#msg').innerHTML = `<p class="err">${esc(errText(err))}</p>`; }
  };
}

export async function packs(root) {
  const ps = db.packs();
  root.innerHTML = `${top(t('myPacks'))}<p class="small muted">${t('packNote')}</p>
    ${ps.length ? ps.map((p) => `<button class="card item block" data-id="${p.id}"><b>${esc(p.name)}</b><span class="small mono">${p.stickerIds.length}</span></button>`).join('') : `<p class="muted empty">${t('noPacks')}</p>`}
    <button class="btn block" id="new">${t('newPack')}</button>`;
  $('#b').onclick = () => go('home');
  $('#new').onclick = async () => { const n = await dialog({ title: t('newPack'), body: t('packName'), input: '', ok: t('ok'), cancel: t('cancel') }); if (n) { await db.addPack(n); go('packs'); } };
  root.querySelectorAll('.item').forEach((b) => (b.onclick = () => go('pack', { id: b.dataset.id })));
}

export async function packDetail(root, { id }) {
  const p = db.pack(id); const items = p.stickerIds.map(db.sticker).filter(Boolean);
  root.innerHTML = `${top(esc(p.name))}<div id="msg"></div>
    ${items.length ? items.map((s) => `<div class="card item">${s.thumb ? `<img class="th" src="${Capacitor.convertFileSrc(s.thumb)}" alt="">` : '<div class="th"></div>'}
      <div class="grow"><b>${esc(s.name)}</b><div class="small">${kindText(s.kind)}</div></div><button class="icon" data-rm="${s.id}">✕</button></div>`).join('') : `<p class="muted empty">${t('emptyPack')}</p>`}
    <div class="grid2"><button class="btn ghost" id="ren">${t('rename')}</button><button class="btn ghost" id="del">${t('del')}</button></div>
    <div class="grid2"><button class="btn ghost" id="exp" ${items.length ? '' : 'disabled'}>${t('exportPack')}</button>
    <button class="btn block" id="sendPack" ${items.length ? '' : 'disabled'}>${t('sendPackWA')}</button></div>
    <p class="small muted">${t('sendPackNote')}</p>`;
  $('#b').onclick = () => go('packs');
  root.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = async () => { await db.removeFromPack(id, b.dataset.rm); go('pack', { id }); }));
  $('#ren').onclick = async () => { const n = await dialog({ title: t('rename'), input: p.name, ok: t('ok'), cancel: t('cancel') }); if (n) { await db.renamePack(id, n); go('pack', { id }); } };
  $('#del').onclick = async () => { if (await dialog({ title: t('del'), body: t('confirmDel'), ok: t('del'), cancel: t('cancel') })) { await db.removePack(id); go('packs'); } };
  $('#exp').onclick = async () => {
    try { for (const s of items) await N.saveToGallery({ path: s.path, name: s.name }); $('#msg').innerHTML = `<p class="ok">${t('packSaved', { n: items.length })}</p>`; }
    catch (e) { $('#msg').innerHTML = `<p class="err">${esc(errText(e))}</p>`; }
  };
  $('#sendPack').onclick = async () => {
    try {
      const result = await wa.sharePack(items.map((s) => s.path));
      $('#msg').innerHTML = `<p class="ok">${t('packShared', { n: result.sharedCount || items.length })}</p>`;
    } catch (e) { $('#msg').innerHTML = `<p class="err">${esc(e.code === 'NOT_INSTALLED' ? t('waNone') : errText(e))}</p>`; }
  };
}
