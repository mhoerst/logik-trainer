// Kleine DOM-Helfer, Symbolpalette, Fortschrittsspeicher.
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Symbolpalette: fügt in das zuletzt fokussierte Formelfeld ein.
let lastInput = null;
document.addEventListener('focusin', (e) => { if (e.target.matches?.('input.formula, textarea.formula')) lastInput = e.target; });
export function insertSymbol(sym) {
  const el = lastInput && document.contains(lastInput) ? lastInput : document.querySelector('input.formula');
  if (!el) return;
  const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? el.value.length;
  el.value = el.value.slice(0, s) + sym + el.value.slice(e);
  el.focus();
  el.setSelectionRange(s + sym.length, s + sym.length);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
export function palette(extra = []) {
  const syms = ['¬', '∧', '∨', '→', '↔', '⊥', '∀', '∃', '=', '≠', '(', ')', ...extra];
  return h('div', { class: 'palette', role: 'toolbar', 'aria-label': 'Logische Symbole' },
    syms.map((s) => h('button', { type: 'button', title: 'Einfügen: ' + s, onmousedown: (ev) => ev.preventDefault(), onclick: () => insertSymbol(s) }, s)));
}

// Fortschritt (lokal)
const KEY = 'logik-trainer-v1';
export const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || { ex: {} }; } catch { return { ex: {} }; } },
  set(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* privat-Modus */ } },
  ex(id) { return this.get().ex[id] || {}; },
  update(id, patch) { const d = this.get(); d.ex[id] = { ...(d.ex[id] || {}), ...patch }; this.set(d); },
  solve(id) { const d = this.get(); const e = d.ex[id] || {}; d.ex[id] = { ...e, solved: true, solvedAt: e.solvedAt || new Date().toISOString(), attempts: (e.attempts || 0) + 1 }; this.set(d); },
  attempt(id) { const d = this.get(); const e = d.ex[id] || {}; d.ex[id] = { ...e, attempts: (e.attempts || 0) + 1 }; this.set(d); },
  reset() { this.set({ ex: {} }); },
};
export const stars = (n) => h('span', { class: 'stars', title: `Niveau ${n} von 3` }, '★'.repeat(n) + '☆'.repeat(3 - n));
export function tabs(defs, onPick, initial = 0) {
  const bar = h('div', { class: 'tabs', role: 'tablist' });
  const btns = defs.map((d, i) => h('button', { type: 'button', role: 'tab', id: 'tab-' + d.id, onclick: () => pick(i) }, d.label));
  bar.append(...btns);
  const pick = (i) => { btns.forEach((b, j) => { b.classList.toggle('on', i === j); b.setAttribute('aria-selected', i === j); }); onPick(defs[i], i); };
  setTimeout(() => pick(initial));
  return bar;
}
