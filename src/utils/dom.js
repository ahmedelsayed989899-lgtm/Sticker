export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtTime = (ms) => { const s = Math.max(0, ms) / 1000; return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`; };
export const fmtSize = (b) => (b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`);

/** Modal helper. Resolves to true/false, the typed text (input), or the chosen value (choices). */
export function dialog({ title, body = '', input = null, ok = 'OK', cancel = null, choices = null }) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.innerHTML = `<h3>${esc(title)}</h3><p>${esc(body)}</p>
      ${input !== null ? `<input id="dlg-in" value="${esc(input)}">` : ''}
      ${choices ? choices.map((c) => `<button class="btn ghost block" data-v="${esc(c.value)}">${esc(c.label)}</button>`).join('') : ''}
      <div class="row end">${cancel ? `<button class="btn ghost" data-v="__no">${esc(cancel)}</button>` : ''}
      ${choices ? '' : `<button class="btn" data-v="__ok">${esc(ok)}</button>`}</div>`;
    document.body.appendChild(d);
    const done = (v) => { d.close(); d.remove(); resolve(v); };
    d.addEventListener('click', (e) => {
      const v = e.target.closest('[data-v]')?.dataset.v;
      if (v === undefined) return;
      if (v === '__no') return done(input !== null || choices ? null : false);
      if (v === '__ok') return done(input !== null ? d.querySelector('#dlg-in').value.trim() : true);
      done(v);
    });
    d.addEventListener('cancel', () => done(input !== null || choices ? null : false));
    d.showModal();
  });
}
