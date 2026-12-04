import { Capacitor } from '@capacitor/core';
import { t, errText } from '../app/i18n.js';
import { go } from '../app/router.js';
import { session } from '../app/session.js';
import { importVideo } from '../services/video-importer.js';
import * as db from '../services/storage-manager.js';
import { $, fmtTime, fmtSize, dialog } from '../utils/dom.js';
import { MAX_SOUND_STICKER_SECONDS, MIN_CLIP_MS } from '../utils/config.js';

export async function importScreen(root) {
  root.innerHTML = `<header class="top"><button class="icon" id="b">‹</button><h2>${t('pick')}</h2><span></span></header>
    <p class="muted lead">${t('pickHint')}</p><button class="cta" id="pick"><span>${t('pick')}</span></button><div id="info"></div>`;
  $('#b').onclick = () => go('home');
  $('#pick').onclick = async () => {
    $('#info').innerHTML = `<p class="muted">${t('picking')}</p>`;
    try {
      const p = await importVideo();
      $('#info').innerHTML = `<div class="card">${p.thumb ? `<img class="pv" src="${Capacitor.convertFileSrc(p.thumb)}" alt="">` : ''}
        <p>${t('duration')}: ${fmtTime(p.durationMs)} · ${t('size')}: ${fmtSize(p.sizeBytes)} · ${t('resolution')}: ${p.width}×${p.height}</p>
        ${p.hasAudio ? '' : `<p class="warn">${t('noAudio')}</p>`}</div>
        <button class="btn" id="next">${t('createSticker')}</button>`;
      $('#next').onclick = () => go('editor');
    } catch (e) {
      if (e.code === 'CANCELLED') { $('#info').innerHTML = ''; return; }
      $('#info').innerHTML = `<p class="err">${errText(e)}</p>`;
    }
  };
}

export async function editor(root) {
  const p = session.project; const maxMs = MAX_SOUND_STICKER_SECONDS * 1000;
  const init = () => { p.startMs = 0; p.endMs = Math.min(p.durationMs, maxMs); p.volume = db.settings().volume; p.muted = false; };
  if (p.startMs === undefined) init();
  root.innerHTML = `<header class="top"><button class="icon" id="b">‹</button><h2>${t('clip')}</h2><button class="btn ghost sm" id="rst">${t('reset')}</button></header>
  <div class="stage"><video id="v" playsinline preload="auto"></video><canvas id="wf" height="56"></canvas></div>
  <div class="tl" id="tl"><div class="sel" id="sel"></div><div class="h" id="hs"></div><div class="h" id="he"></div><div class="ph" id="ph"></div></div>
  <div class="row between mono"><span>${t('start')} <b id="ts"></b></span><span id="td"></span><span>${t('end')} <b id="te"></b></span></div>
  <div class="row"><button class="btn" id="pp">${t('play')}</button>
    <label class="grow">${t('volume')}<input type="range" id="vol" min="0" max="1" step="0.05"></label>
    <label class="chk"><input type="checkbox" id="mute"> ${t('mute')}</label></div>
  <p class="muted small">${t('maxClip', { s: MAX_SOUND_STICKER_SECONDS })}</p>
  ${p.hasAudio ? '' : `<p class="warn">${t('noAudio')}</p>`}
  <button class="btn block" id="go">${t('create')}</button>`;

  const v = $('#v'), tl = $('#tl'); v.src = Capacitor.convertFileSrc(p.path);
  $('#vol').value = p.volume; $('#mute').checked = p.muted; if (!p.hasAudio) { $('#vol').disabled = $('#mute').disabled = true; }
  // Web Audio: gain gives volume/mute without touching the element; analyser draws the live waveform.
  let ac, gain, an;
  const audioInit = () => {
    if (ac || !p.hasAudio) return;
    ac = new AudioContext(); const src = ac.createMediaElementSource(v); gain = ac.createGain(); an = ac.createAnalyser(); an.fftSize = 512;
    src.connect(gain); gain.connect(an); an.connect(ac.destination); applyGain();
  };
  const applyGain = () => { if (gain) gain.gain.value = p.muted ? 0 : p.volume; };
  const paint = () => {
    const pc = (ms) => (ms / p.durationMs) * 100;
    $('#hs').style.left = pc(p.startMs) + '%'; $('#he').style.left = pc(p.endMs) + '%';
    $('#sel').style.left = pc(p.startMs) + '%'; $('#sel').style.width = pc(p.endMs - p.startMs) + '%';
    $('#ts').textContent = fmtTime(p.startMs); $('#te').textContent = fmtTime(p.endMs); $('#td').textContent = fmtTime(p.endMs - p.startMs);
  };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const drag = (el, which) => {
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      el.onpointermove = (m) => {
        const r = tl.getBoundingClientRect(); const ms = clamp((m.clientX - r.left) / r.width, 0, 1) * p.durationMs;
        if (which === 's') p.startMs = clamp(ms, Math.max(0, p.endMs - maxMs), p.endMs - MIN_CLIP_MS);
        else p.endMs = clamp(ms, p.startMs + MIN_CLIP_MS, Math.min(p.durationMs, p.startMs + maxMs));
        v.currentTime = (which === 's' ? p.startMs : p.endMs) / 1000; paint();
      };
      el.onpointerup = () => { el.onpointermove = null; };
    };
  };
  drag($('#hs'), 's'); drag($('#he'), 'e'); paint();
  v.onloadedmetadata = () => { v.currentTime = p.startMs / 1000; };
  v.ontimeupdate = () => {
    if (v.currentTime * 1000 >= p.endMs || v.currentTime * 1000 < p.startMs - 50) v.currentTime = p.startMs / 1000;
    $('#ph').style.left = (v.currentTime * 1000 / p.durationMs) * 100 + '%';
  };
  const cv = $('#wf'), cx = cv.getContext('2d'); let raf;
  const draw = () => {
    cv.width = cv.clientWidth; cx.clearRect(0, 0, cv.width, cv.height);
    if (an) { const d = new Uint8Array(an.frequencyBinCount); an.getByteTimeDomainData(d); cx.strokeStyle = '#8b5cf6'; cx.lineWidth = 2; cx.beginPath();
      d.forEach((s, i) => { const x = (i / d.length) * cv.width, y = (s / 255) * cv.height; i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.stroke(); }
    raf = requestAnimationFrame(draw);
  };
  $('#pp').onclick = async () => {
    audioInit(); if (ac?.state === 'suspended') await ac.resume();
    if (v.paused) { v.currentTime = Math.max(p.startMs / 1000, v.currentTime); await v.play(); } else v.pause();
  };
  v.onplay = () => { $('#pp').textContent = t('pause'); draw(); }; v.onpause = () => { $('#pp').textContent = t('play'); cancelAnimationFrame(raf); };
  $('#vol').oninput = (e) => { p.volume = +e.target.value; applyGain(); };
  $('#mute').onchange = (e) => { p.muted = e.target.checked; applyGain(); };
  $('#rst').onclick = () => { init(); $('#vol').value = p.volume; $('#mute').checked = false; applyGain(); v.currentTime = 0; paint(); };
  $('#b').onclick = () => go('import');
  $('#go').onclick = () => go('process');
  return () => { cancelAnimationFrame(raf); v.pause(); ac?.close(); };
}
