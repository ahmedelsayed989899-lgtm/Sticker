import { t } from '../app/i18n.js';
import { go } from '../app/router.js';
import * as db from '../services/storage-manager.js';
import { $, esc, fmtTime } from '../utils/dom.js';
import { Capacitor } from '@capacitor/core';

const bars = (n = 24) => Array.from({ length: n }, (_, i) => `<i style="--d:${(i * 83) % 700}ms;--h:${20 + ((i * 37) % 60)}%"></i>`).join('');

export async function splash(root) {
  root.innerHTML = `<div class="splash"><div class="wave big">${bars(28)}</div><h1>${t('appName')}</h1><p class="muted" id="st">…</p></div>`;
  const t0 = Date.now();
  await db.clearCache().catch(() => {});                 // initialization check: storage reachable, temp wiped
  await new Promise((r) => setTimeout(r, Math.max(0, 1400 - (Date.now() - t0))));
  go('home');
}

export async function home(root) {
  db.clearCache().catch(() => {});
  const recent = db.stickers().slice(0, 6);
  root.innerHTML = `
  <header class="top"><div class="logo"><div class="wave">${bars(7)}</div><b>${t('appName')}</b></div>
    <button class="icon" id="set" aria-label="${t('settings')}">⚙</button></header>
  <p class="muted lead">${t('tagline')}</p>
  <button class="cta" id="create"><span>${t('createSticker')}</span><div class="wave">${bars(14)}</div></button>
  <div class="grid2">
    <button class="btn ghost" id="stk">${t('myStickers')}</button>
    <button class="btn ghost" id="pk">${t('myPacks')}</button>
  </div>
  <h2>${t('recent')}</h2>
  ${recent.length ? `<div class="strip">${recent.map((s) => `<button class="thumb" data-id="${s.id}">
      ${s.thumb ? `<img src="${Capacitor.convertFileSrc(s.thumb)}" alt="">` : ''}<span>${esc(s.name)}</span><small>${fmtTime(s.durationMs)}</small></button>`).join('')}</div>`
    : `<p class="muted empty">${t('noRecent')}</p>`}`;
  $('#create').onclick = () => go('import');
  $('#stk').onclick = () => go('stickers');
  $('#pk').onclick = () => go('packs');
  $('#set').onclick = () => go('settings');
  root.querySelectorAll('.thumb').forEach((b) => (b.onclick = () => go('stickers')));
}
