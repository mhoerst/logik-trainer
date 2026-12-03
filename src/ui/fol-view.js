import { h, palette, tabs } from './dom.js';
import { tryParse, show, isSentence, freeVars } from '../logic/syntax.js';
import { evalFol, sigOf, emptyModel, findCountermodel, describeModel, searchModel } from '../logic/fol.js';

// Interaktiver Modellbaukasten. formulas: [{f, label, want: true|false|undefined}]
export function modelBuilder({ formulas, onSuccess, initialN = 2, allowSearch = true, searchLabel = 'Automatisch suchen' }) {
  const sig = sigOf(formulas.map((x) => x.f));
  let M = emptyModel(sig, initialN);
  let succeeded = false;
  const root = h('div', { class: 'model' });
  const evalBox = h('ul', { class: 'evals' });
  const status = h('div', { class: 'msg info', role: 'status', 'aria-live': 'polite' });
  const grid = h('div', { class: 'model-grid' });
  const sizeSel = h('select', { 'aria-label': 'Größe des Gegenstandsbereichs' }, [1, 2, 3, 4, 5].map((n) => h('option', { value: n }, n)));
  sizeSel.value = String(initialN);
  sizeSel.addEventListener('change', () => { resize(+sizeSel.value); });
  function resize(n) {
    const old = M;
    M = emptyModel(sig, n);
    for (const a of sig.names) M.names[a] = Math.min(old.names[a] ?? 0, n - 1);
    for (const [p, k] of Object.entries(sig.preds)) {
      if (k === 0) M.preds[p] = old.preds[p];
      else for (const t of old.preds[p]) if (t.split(',').every((d) => +d < n)) M.preds[p].add(t);
    }
    sizeSel.value = String(n);
    draw();
  }
  function draw() {
    grid.replaceChildren();
    const D = Array.from({ length: M.n }, (_, i) => i);
    if (sig.names.length) {
      grid.append(h('div', { class: 'card' }, h('h3', {}, 'Namen'), sig.names.map((a) => {
        const s = h('select', { 'aria-label': 'Wert von ' + a }, D.map((d) => h('option', { value: d }, d)));
        s.value = String(M.names[a]);
        s.addEventListener('change', () => { M.names[a] = +s.value; update(); });
        return h('div', { class: 'row f' }, a, ' ↦ ', s);
      })));
    }
    for (const [p, k] of Object.entries(sig.preds)) {
      let body;
      if (k === 0) {
        const c = h('input', { type: 'checkbox', checked: M.preds[p], 'aria-label': p + ' wahr' });
        c.addEventListener('change', () => { M.preds[p] = c.checked; update(); });
        body = h('label', { class: 'f' }, c, ` ${p} ist wahr`);
      } else if (k === 1) {
        body = h('table', { class: 'ext' }, h('tr', {}, D.map((d) => h('th', {}, d))), h('tr', {}, D.map((d) => {
          const c = h('input', { type: 'checkbox', checked: M.preds[p].has(String(d)), 'aria-label': `${p}${d}` });
          c.addEventListener('change', () => { c.checked ? M.preds[p].add(String(d)) : M.preds[p].delete(String(d)); update(); });
          return h('td', {}, c);
        })));
      } else if (k === 2) {
        body = h('table', { class: 'ext' }, h('tr', {}, h('th', { title: 'Zeile x, Spalte y: ⟨x,y⟩ ∈ ' + p }, 'x\\y'), D.map((d) => h('th', {}, d))), D.map((x) => h('tr', {}, h('th', {}, x), D.map((y) => {
          const key = x + ',' + y;
          const c = h('input', { type: 'checkbox', checked: M.preds[p].has(key), 'aria-label': `${p}⟨${x},${y}⟩` });
          c.addEventListener('change', () => { c.checked ? M.preds[p].add(key) : M.preds[p].delete(key); update(); });
          return h('td', {}, c);
        }))));
      } else {
        const tup = []; const rec = (pre) => { if (pre.length === k) { tup.push(pre.join(',')); return; } D.forEach((d) => rec([...pre, d])); }; rec([]);
        body = h('div', { class: 'row' }, tup.map((t) => { const c = h('input', { type: 'checkbox', checked: M.preds[p].has(t) }); c.addEventListener('change', () => { c.checked ? M.preds[p].add(t) : M.preds[p].delete(t); update(); }); return h('label', { class: 'small' }, c, `⟨${t}⟩`); }));
      }
      grid.append(h('div', { class: 'card' }, h('h3', { class: 'f' }, `${p} (${k}-stellig)`), body));
    }
    update();
  }
  function update() {
    evalBox.replaceChildren();
    let good = true;
    for (const x of formulas) {
      let v, err;
      try { v = evalFol(x.f, M); } catch (e) { err = e.message; }
      if (x.want !== undefined && v !== x.want) good = false;
      evalBox.append(h('li', {}, h('span', { class: 'tv ' + (v ? 'T' : 'F') }, err ? '?' : v ? 'W' : 'F'), x.label ? h('span', { class: 'small muted' }, x.label + ': ') : null, show(x.f), x.want !== undefined ? h('span', { class: 'small muted' }, `  (soll ${x.want ? 'wahr' : 'falsch'} sein)`) : null));
    }
    const hasWant = formulas.some((x) => x.want !== undefined);
    if (hasWant) {
      status.className = 'msg ' + (good ? 'ok' : 'info');
      status.textContent = good ? '✓ Gegenmodell gefunden: Alle Prämissen sind wahr, die Konklusion ist falsch.' : 'Noch kein Gegenmodell: Alle Prämissen müssen wahr und die Konklusion falsch sein.';
      if (good && !succeeded) { succeeded = true; onSuccess?.(M); }
    } else status.textContent = describeModel(M).join(' · ');
  }
  const searchBtn = allowSearch ? h('button', { type: 'button', onclick: () => {
    const want = formulas.filter((x) => x.want !== undefined);
    const test = (N) => want.every((x) => evalFol(x.f, N) === x.want);
    const r = searchModel(sig, test, { maxN: 5, limit: 300000 });
    if (r.found) { M = r.model; sizeSel.value = String(M.n); draw(); }
    else status.textContent = `Kein passendes Modell bis Größe 5 gefunden (${r.checked.toLocaleString('de-DE')} Modelle geprüft). Vermutlich ist der Schluss gültig – versuche einen Beweis.`;
  } }, searchLabel) : null;
  root.append(h('div', { class: 'row' }, h('label', {}, 'Gegenstandsbereich D = {0, …, n−1}, n = ', sizeSel), searchBtn,
    h('button', { type: 'button', onclick: () => { M = emptyModel(sig, M.n); draw(); } }, 'Leeren')), grid, h('h3', {}, 'Auswertung'), evalBox, status);
  draw();
  root.api = { model: () => M, setModel: (N) => { M = N; sizeSel.value = String(N.n); draw(); } };
  return root;
}

function cmPanel() {
  const prem = h('input', { type: 'text', class: 'formula', value: '∀x∃yRxy', 'aria-label': 'Prämissen' });
  const concl = h('input', { type: 'text', class: 'formula', value: '∃y∀xRxy', 'aria-label': 'Konklusion' });
  const out = h('div');
  const run = () => {
    out.replaceChildren();
    const ps = prem.value.split(';').map((s) => s.trim()).filter(Boolean).map(tryParse), c = tryParse(concl.value);
    const bad = [...ps, c].find((x) => x.error); if (bad) { out.append(h('div', { class: 'msg bad' }, bad.error)); return; }
    const nonS = [...ps, c].find((x) => !isSentence(x.f)); if (nonS) { out.append(h('div', { class: 'msg bad' }, `Freie Variable ${freeVars(nonS.f).join(', ')} in ${show(nonS.f)}`)); return; }
    out.append(modelBuilder({ formulas: [...ps.map((x, i) => ({ f: x.f, label: 'P' + (i + 1), want: true })), { f: c.f, label: 'K', want: false }] }));
    const quick = findCountermodel(ps.map((x) => x.f), c.f, { maxN: 4, limit: 200000 });
    out.append(h('p', { class: 'small muted' }, quick.found ? 'Tipp: Es gibt ein Gegenmodell mit ' + quick.n + ' Element(en).' : 'Bis Größe 4 gibt es kein Gegenmodell. Der Schluss ist wahrscheinlich gültig. ',
      quick.found ? null : h('a', { href: `#/beweise/${encodeURIComponent(ps.map((x) => show(x.f)).join('; '))}/${encodeURIComponent(show(c.f))}` }, 'Beweis versuchen →')));
  };
  const go = h('button', { type: 'button', class: 'primary', onclick: run }, 'Baukasten öffnen');
  setTimeout(run);
  return h('div', {}, h('p', { class: 'muted' }, 'Ein Schluss ist ungültig, wenn es ein Modell gibt, in dem alle Prämissen wahr sind und die Konklusion falsch ist. Baue so ein Modell: Wähle die Größe des Bereichs und kreuze die Extensionen der Prädikate an.'),
    palette(), h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Prämissen (;-getrennt)', prem), h('label', { class: 'grow' }, 'Konklusion', concl), go), out);
}

function evalPanel() {
  const inp = h('textarea', { class: 'formula', 'aria-label': 'Formeln, eine pro Zeile' });
  inp.value = '∀x(Fx→∃yRxy)\n∃x∀yRyx\n∀x∀y(Rxy→Ryx)\n∃x∃y(x≠y∧Fx∧Fy)';
  const out = h('div');
  const run = () => {
    out.replaceChildren();
    const fs = inp.value.split('\n').map((s) => s.trim()).filter(Boolean).map(tryParse);
    const bad = fs.find((x) => x.error); if (bad) { out.append(h('div', { class: 'msg bad' }, bad.error)); return; }
    const nonS = fs.find((x) => !isSentence(x.f)); if (nonS) { out.append(h('div', { class: 'msg bad' }, `Freie Variable in ${show(nonS.f)}`)); return; }
    out.append(modelBuilder({ formulas: fs.map((x) => ({ f: x.f })), initialN: 3, allowSearch: false }));
  };
  setTimeout(run);
  return h('div', {}, h('p', { class: 'muted' }, 'Gib Sätze ein (einen pro Zeile) und lege ein endliches Modell fest. Die Wahrheitswerte werden live nach der Tarski-Semantik berechnet.'), palette(), inp, h('button', { type: 'button', class: 'primary', onclick: run }, 'Modell bauen'), out);
}

export function folView() {
  const body = h('div');
  return h('div', {}, h('h1', {}, 'Prädikatenlogik'),
    tabs([{ id: 'cm', label: 'Gegenmodell-Baukasten' }, { id: 'eval', label: 'Modelle auswerten' }], (d) => body.replaceChildren(d.id === 'cm' ? cmPanel() : evalPanel())),
    body);
}
