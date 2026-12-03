import { h, palette, store } from './dom.js';
import { checkProof, RULES, RULE_ORDER, normalizeRule, proofToText, parseProofText } from '../logic/fitch.js';
import { tryParse, show, parse } from '../logic/syntax.js';
import { EXERCISES } from '../data/exercises.js';

const pretty = (s) => { const p = tryParse(s); return p.f ? show(p.f) : s; };

export function fitchEditor(opts = {}) {
  const premises = (opts.premises || []).map((p) => (typeof p === 'string' ? parse(p) : p));
  const goal = opts.goal ? (typeof opts.goal === 'string' ? parse(opts.goal) : opts.goal) : null;
  let rows = opts.rows ? opts.rows.map((r) => ({ ...r })) : [
    ...premises.map((p) => ({ depth: 0, text: show(p), rule: 'PR', refs: '' })),
    { depth: premises.length || goal ? 0 : 0, text: '', rule: '', refs: '' },
  ];
  let completedOnce = false;
  let rowEls = [];
  const root = h('div', { class: 'fitch' });
  const goalLine = h('div', { class: 'goal' }, goal || premises.length ? `${premises.map(show).join(', ')} ⊢ ${goal ? show(goal) : '?'}` : '');
  const list = h('div', { class: 'lines', role: 'list' });
  const status = h('div', { class: 'msg info', role: 'status', 'aria-live': 'polite' });
  const textArea = h('textarea', { class: 'formula', 'aria-label': 'Beweis als Text', spellcheck: 'false' });
  const textBox = h('div', { hidden: true },
    h('p', { class: 'small muted' }, 'Textformat: pro Zeile „Formel : Regel Verweise“; jede Einrückungsebene mit „| “ davor. Beispiel: „| P : AN“, „P→P : →I 1-2“.'),
    textArea,
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary', onclick: () => { rows = parseProofText(textArea.value); if (!rows.length) rows = [{ depth: 0, text: '', rule: '', refs: '' }]; textBox.hidden = true; renderRows(); } }, 'Übernehmen'),
      h('button', { type: 'button', onclick: () => { textBox.hidden = true; } }, 'Abbrechen')));

  const ruleSelect = (r) => {
    const cur = normalizeRule(r.rule) || '';
    const sel = h('select', { 'aria-label': 'Regel' });
    sel.append(h('option', { value: '' }, 'Regel …'));
    const g1 = h('optgroup', { label: 'Grundregeln' }), g2 = h('optgroup', { label: 'Abgeleitete Regeln' });
    for (const id of RULE_ORDER) (RULES[id].basic ? g1 : g2).append(h('option', { value: id, title: RULES[id].name + (RULES[id].form ? ': ' + RULES[id].form : '') }, RULES[id].label));
    sel.append(g1, g2);
    sel.value = cur;
    return sel;
  };

  function focusRow(i, which = 'formula') {
    setTimeout(() => { const el = rowEls[i]?.querySelector(which === 'refs' ? '.refs' : 'input.formula'); el?.focus(); }, 0);
  }
  function insertAfter(i, depth) { rows.splice(i + 1, 0, { depth, text: '', rule: '', refs: '' }); renderRows(); focusRow(i + 1); }
  function renderRows() {
    list.replaceChildren();
    rowEls = rows.map((r, i) => {
      const fIn = h('input', { type: 'text', class: 'formula', value: r.text, placeholder: r.rule === 'AN' ? 'Annahme' : 'Formel', 'aria-label': `Formel Zeile ${i + 1}`, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
      const sel = ruleSelect(r); sel.classList.add('rule');
      const refs = h('input', { type: 'text', class: 'refs', value: r.refs, placeholder: 'z. B. 1, 3-5', 'aria-label': `Verweise Zeile ${i + 1}`, inputmode: 'text', autocomplete: 'off' });
      const st = h('span', { class: 'st', 'aria-label': 'Status' });
      const isAss = normalizeRule(r.rule) === 'AN';
      const bars = Array.from({ length: r.depth }, (_, k) => h('span', { class: 'bar' + (k === r.depth - 1 ? ' last' : '') }));
      const body = h('div', { class: 'body' }, bars, fIn);
      const lastPrem = normalizeRule(r.rule) === 'PR' && normalizeRule(rows[i + 1]?.rule) !== 'PR';
      if (lastPrem) body.classList.add('premlast');
      const acts = h('div', { class: 'acts' },
        h('button', { type: 'button', title: 'Einrücken: neuer Teilbeweis (Alt+→)', onclick: () => { r.depth++; if (!r.rule) r.rule = 'AN'; renderRows(); focusRow(i); } }, '⇥'),
        h('button', { type: 'button', title: 'Ausrücken (Alt+←)', disabled: r.depth === 0, onclick: () => { r.depth = Math.max(0, r.depth - 1); if (normalizeRule(r.rule) === 'AN' && r.depth === 0) r.rule = ''; renderRows(); focusRow(i); } }, '⇤'),
        h('button', { type: 'button', title: 'Zeile darunter einfügen (Enter)', onclick: () => insertAfter(i, r.depth) }, '+'),
        h('button', { type: 'button', title: 'Zeile löschen', onclick: () => { rows.splice(i, 1); if (!rows.length) rows.push({ depth: 0, text: '', rule: '', refs: '' }); renderRows(); focusRow(Math.max(0, i - 1)); } }, '×'));
      const line = h('div', { class: 'fl' + (isAss ? ' ass' : ''), role: 'listitem', 'data-i': i }, h('span', { class: 'num' }, i + 1), body, sel, h('span', { class: 'refs-wrap' }, refs), st, acts);
      const err = h('div', { class: 'fl-err', hidden: true });
      fIn.addEventListener('input', () => { r.text = fIn.value; check(); });
      fIn.addEventListener('blur', () => { const p = pretty(fIn.value); if (p !== fIn.value) { fIn.value = p; r.text = p; } });
      sel.addEventListener('change', () => {
        const was = normalizeRule(r.rule);
        r.rule = sel.value;
        if (sel.value === 'AN' && r.depth === 0) { r.depth = 1; renderRows(); focusRow(i); return; }
        if (was === 'AN' || sel.value === 'AN' || was === 'PR' || sel.value === 'PR') { renderRows(); focusRow(i, 'refs'); return; }
        check(); refs.focus();
      });
      refs.addEventListener('input', () => { r.refs = refs.value; check(); });
      const keys = (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); insertAfter(i, r.depth); }
        else if (ev.altKey && ev.key === 'ArrowRight') { ev.preventDefault(); r.depth++; if (!r.rule) r.rule = 'AN'; renderRows(); focusRow(i); }
        else if (ev.altKey && ev.key === 'ArrowLeft') { ev.preventDefault(); r.depth = Math.max(0, r.depth - 1); renderRows(); focusRow(i); }
        else if (ev.key === 'ArrowUp' && ev.target === fIn && i > 0) { ev.preventDefault(); focusRow(i - 1); }
        else if (ev.key === 'ArrowDown' && ev.target === fIn && i < rows.length - 1) { ev.preventDefault(); focusRow(i + 1); }
        else if (ev.key === 'Backspace' && ev.target === fIn && !fIn.value && !r.refs && rows.length > 1) { ev.preventDefault(); rows.splice(i, 1); renderRows(); focusRow(Math.max(0, i - 1)); }
      };
      fIn.addEventListener('keydown', keys); refs.addEventListener('keydown', keys);
      list.append(line, err);
      line._err = err; line._st = st;
      return line;
    });
    check();
  }
  let last = null;
  function check() {
    let n = rows.length;
    while (n > 0 && !rows[n - 1].text.trim() && !rows[n - 1].rule && !rows[n - 1].refs.trim()) n--;
    const res = checkProof(rows.slice(0, n), { premises: opts.premises ? premises : undefined, goal, basicOnly: opts.basicOnly });
    last = res;
    rowEls.slice(n).forEach((el) => { el._st.textContent = ''; el._err.hidden = true; });
    res.lines.forEach((l, i) => {
      const el = rowEls[i]; if (!el) return;
      const empty = !rows[i].text.trim() && !rows[i].rule;
      el._st.textContent = empty ? '' : l.ok ? '✓' : '✗';
      el._st.className = 'st ' + (empty ? '' : l.ok ? 'ok' : 'bad');
      el._err.hidden = l.ok || empty;
      el._err.textContent = l.errors.join(' · ');
    });
    status.className = 'msg ' + (res.complete ? 'ok' : res.ok ? 'info' : 'warn');
    status.textContent = (res.complete ? '✓ ' : '') + res.message;
    opts.onChange?.(rows, res);
    if (res.complete && !completedOnce) { completedOnce = true; opts.onComplete?.(rows, res); }
    if (!res.complete) completedOnce = false;
  }
  const toolbar = h('div', { class: 'row' },
    h('button', { type: 'button', onclick: () => insertAfter(rows.length - 1, rows[rows.length - 1]?.depth ?? 0) }, '+ Zeile'),
    h('button', { type: 'button', title: 'Neue Annahme eine Ebene tiefer', onclick: () => { const d = (rows[rows.length - 1]?.depth ?? 0) + 1; rows.push({ depth: d, text: '', rule: 'AN', refs: '' }); renderRows(); focusRow(rows.length - 1); } }, '⊢ Teilbeweis öffnen'),
    h('button', { type: 'button', title: 'Neue Zeile eine Ebene höher', onclick: () => { const d = Math.max(0, (rows[rows.length - 1]?.depth ?? 0) - 1); rows.push({ depth: d, text: '', rule: '', refs: '' }); renderRows(); focusRow(rows.length - 1); } }, '⊣ Teilbeweis schließen'),
    h('button', { type: 'button', onclick: () => { textArea.value = proofToText(rows.filter((r) => r.text.trim() || r.rule)); textBox.hidden = !textBox.hidden; } }, 'Textansicht'),
    h('button', { type: 'button', onclick: () => { if (confirm('Beweis zurücksetzen?')) { rows = [...premises.map((p) => ({ depth: 0, text: show(p), rule: 'PR', refs: '' })), { depth: 0, text: '', rule: '', refs: '' }]; renderRows(); } } }, 'Zurücksetzen'));
  root.append(goalLine, palette(), toolbar, textBox, list, status);
  renderRows();
  root.api = {
    getRows: () => rows.map((r) => ({ ...r })),
    setRows: (rs) => { rows = rs.map((r) => ({ ...r })); renderRows(); },
    result: () => last,
  };
  return root;
}

export function rulesTable(onlyBasic = false) {
  return h('table', { class: 'rules-table' },
    h('thead', {}, h('tr', {}, h('th', {}, 'Regel'), h('th', {}, 'Name'), h('th', {}, 'Schema'))),
    h('tbody', {}, RULE_ORDER.filter((id) => !onlyBasic || RULES[id].basic).map((id) => h('tr', {}, h('td', { class: 'f' }, RULES[id].label), h('td', {}, RULES[id].name + (RULES[id].basic ? '' : ' (abgeleitet)')), h('td', { class: 'f' }, RULES[id].form || (id === 'PR' ? 'Prämisse der Aufgabe, nur am Anfang' : id === 'AN' ? 'Beliebige Formel; eröffnet einen Teilbeweis' : ''))))));
}

export function proofView(params = []) {
  const wrap = h('div');
  wrap.append(h('h1', {}, 'Natürliches Schließen (Fitch)'));
  wrap.append(h('p', { class: 'muted' }, 'Gib Prämissen und Ziel ein und beweise Schritt für Schritt. Jede Zeile wird sofort geprüft. Teilbeweise öffnest du mit „⇥“ oder der Regel AN, und Verweise auf Teilbeweise schreibst du als „i-j“. Die Musterbeweise der Aufgaben findest du unter ', h('a', { href: '#/aufgaben' }, 'Aufgaben'), '.'));
  const premIn = h('input', { type: 'text', class: 'formula', placeholder: 'Prämissen, durch ; getrennt (z. B. P→Q; Q→R)', 'aria-label': 'Prämissen', value: params[0] || 'P→Q; Q→R' });
  const goalIn = h('input', { type: 'text', class: 'formula', placeholder: 'Ziel', 'aria-label': 'Ziel', value: params[1] || 'P→R' });
  const err = h('div');
  const host = h('div');
  const start = () => {
    err.replaceChildren();
    const ps = premIn.value.split(';').map((s) => s.trim()).filter(Boolean);
    const parsed = ps.map(tryParse); const g = goalIn.value.trim() ? tryParse(goalIn.value) : { f: null };
    const bad = [...parsed, g].find((p) => p.error);
    if (bad) { err.append(h('div', { class: 'msg bad' }, bad.error)); return; }
    const key = 'free:' + ps.join(';') + '|' + goalIn.value;
    const saved = store.ex(key).draft;
    host.replaceChildren(fitchEditor({ premises: parsed.map((p) => p.f), goal: g.f, rows: saved, onChange: (rows) => store.update(key, { draft: rows }) }));
  };
  wrap.append(h('div', { class: 'card' },
    h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Prämissen', premIn), h('label', { class: 'grow' }, 'Ziel', goalIn), h('button', { type: 'button', class: 'primary', onclick: start }, 'Beweis starten')),
    err));
  wrap.append(h('div', { class: 'card' }, host));
  const pick = h('select', { 'aria-label': 'Beispiel laden', onchange: (e) => { const ex = EXERCISES.find((x) => x.id === e.target.value); if (ex) { premIn.value = ex.premises.join('; '); goalIn.value = ex.goal; start(); } } },
    h('option', { value: '' }, 'Beispiel aus den Aufgaben laden …'),
    EXERCISES.filter((e) => e.type === 'proof').map((e) => h('option', { value: e.id }, `${e.title}: ${e.premises.join(', ')} ⊢ ${e.goal}`)));
  wrap.append(h('div', { class: 'row' }, pick));
  wrap.append(h('details', { class: 'card' }, h('summary', {}, 'Regelübersicht'), rulesTable()));
  start();
  return wrap;
}
