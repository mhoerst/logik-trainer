import { h, palette, store, stars } from './dom.js';
import { EXERCISES, CATEGORIES } from '../data/exercises.js';
import { parse, tryParse, show, isSentence } from '../logic/syntax.js';
import { classify, entails, isCNF, isDNF, equivalentProp, toCNF, toDNF, atomsOfAll, evalProp } from '../logic/prop.js';
import { findCountermodel, equivalentUpTo, describeModel } from '../logic/fol.js';
import { parseProofText } from '../logic/fitch.js';
import { fitchEditor } from './fitch-view.js';
import { truthTableEl, classText } from './prop-view.js';
import { modelBuilder } from './fol-view.js';
import { fregeBox, equivalentAny } from './frege-view.js';
import { toFregePrimitive } from '../logic/frege.js';

export const exLabel = (e) => {
  switch (e.type) {
    case 'proof': return `${e.premises.join(', ')} ⊢ ${e.goal}`;
    case 'countermodel': return `${e.premises.join(', ')} ⊭ ${e.conclusion}`;
    case 'valid-prop': return `${e.premises.join(', ')} ⊨? ${e.conclusion}`;
    case 'classify': case 'nf': case 'frege-prim': return e.formula;
    case 'frege-read': return 'Begriffsschrift-Diagramm';
    case 'formalize': return e.text;
    case 'mc': return e.question;
    default: return '';
  }
};

export function progressSummary() {
  const d = store.get().ex;
  const solved = EXERCISES.filter((e) => d[e.id]?.solved);
  const pts = solved.reduce((s, e) => s + e.level, 0), max = EXERCISES.reduce((s, e) => s + e.level, 0);
  return { solved: solved.length, total: EXERCISES.length, pts, max };
}

export function exercisesView() {
  const wrap = h('div');
  const s = progressSummary();
  wrap.append(h('h1', {}, `Aufgaben (${EXERCISES.length})`),
    h('p', { class: 'muted' }, `${s.solved} von ${s.total} gelöst · ${s.pts} von ${s.max} Punkten (★ = 1 Punkt). Alle Aufgaben werden automatisch geprüft, und Musterlösungen kannst du jederzeit aufdecken.`),
    h('div', { class: 'progress', 'aria-label': 'Fortschritt' }, h('div', { style: `width:${(100 * s.solved / s.total).toFixed(1)}%` })));
  const cat = h('select', { 'aria-label': 'Kategorie' }, h('option', { value: '' }, 'Alle Kategorien'), Object.entries(CATEGORIES).map(([k, v]) => h('option', { value: k }, v)));
  const lvl = h('select', { 'aria-label': 'Niveau' }, h('option', { value: '' }, 'Alle Niveaus'), [1, 2, 3].map((n) => h('option', { value: n }, '★'.repeat(n))));
  const st = h('select', { 'aria-label': 'Status' }, h('option', { value: '' }, 'Alle'), h('option', { value: 'open' }, 'Offen'), h('option', { value: 'done' }, 'Gelöst'));
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  if (q.get('cat')) cat.value = q.get('cat');
  const list = h('div');
  const draw = () => {
    list.replaceChildren();
    const d = store.get().ex;
    for (const [k, name] of Object.entries(CATEGORIES)) {
      if (cat.value && cat.value !== k) continue;
      const items = EXERCISES.filter((e) => e.cat === k && (!lvl.value || e.level === +lvl.value) && (!st.value || (st.value === 'done') === !!d[e.id]?.solved));
      if (!items.length) continue;
      const done = EXERCISES.filter((e) => e.cat === k && d[e.id]?.solved).length, all = EXERCISES.filter((e) => e.cat === k).length;
      list.append(h('h2', {}, name, ' ', h('span', { class: 'pill' + (done === all ? ' ok' : '') }, `${done}/${all}`)),
        h('div', { class: 'ex-list' }, items.map((e) => h('a', { class: 'ex-item', href: '#/aufgabe/' + e.id },
          h('span', { class: 'pill' }, e.id), h('span', { class: 't' }, h('strong', {}, e.title), h('span', { class: 'f small' }, exLabel(e))), stars(e.level),
          d[e.id]?.solved ? h('span', { class: 'pill ok' }, '✓ gelöst') : h('span', { class: 'pill' }, 'offen')))));
    }
    if (!list.children.length) list.append(h('p', { class: 'muted' }, 'Keine Aufgaben für diesen Filter.'));
  };
  [cat, lvl, st].forEach((x) => x.addEventListener('change', draw));
  wrap.append(h('div', { class: 'row', style: 'margin-top:.8rem' }, cat, lvl, st,
    h('button', { type: 'button', onclick: () => { const open = EXERCISES.find((e) => !store.ex(e.id).solved && (!cat.value || e.cat === cat.value)); if (open) location.hash = '#/aufgabe/' + open.id; } }, 'Nächste offene Aufgabe →')), list);
  draw();
  return wrap;
}

function feedback(box, ok, text) { box.replaceChildren(h('div', { class: 'msg ' + (ok ? 'ok' : 'bad'), role: 'status' }, (ok ? '✓ ' : '✗ ') + text)); }

const RUNNERS = {
  classify(e, solved) {
    const f = parse(e.formula), right = classify(f);
    const fb = h('div'), sol = h('div');
    const btns = ['tautologie', 'kontingent', 'kontradiktion'].map((c) => h('button', { type: 'button', onclick: () => {
      if (c === right) { feedback(fb, true, 'Richtig: ' + classText(c)); solved(); } else { feedback(fb, false, 'Leider nicht. Prüfe die Wahrheitstafel.'); store.attempt(e.id); }
      sol.replaceChildren(truthTableEl(f, { subformulas: true }));
    } }, c[0].toUpperCase() + c.slice(1)));
    return [h('p', { class: 'f', style: 'font-size:1.3rem' }, show(f)), h('div', { class: 'row' }, btns), fb, sol];
  },
  nf(e, solved) {
    const f = parse(e.formula);
    const inp = h('input', { type: 'text', class: 'formula', 'aria-label': 'Deine Normalform', placeholder: e.target === 'KNF' ? 'z. B. (P∨Q)∧(¬P∨R)' : 'z. B. (P∧Q)∨(¬P∧R)', value: store.ex(e.id).draft || '' });
    const fb = h('div');
    const check = () => {
      store.update(e.id, { draft: inp.value });
      const p = tryParse(inp.value); if (p.error) { feedback(fb, false, p.error); return; }
      const formOk = e.target === 'KNF' ? isCNF(p.f) : isDNF(p.f);
      const eq = equivalentProp(f, p.f);
      if (!formOk) { feedback(fb, false, `Das ist keine ${e.target}. Eine ${e.target} ist eine ${e.target === 'KNF' ? 'Konjunktion von Disjunktionen' : 'Disjunktion von Konjunktionen'} von Literalen.`); store.attempt(e.id); return; }
      if (!eq.ok) { feedback(fb, false, 'Die Form stimmt, aber die Formel ist nicht äquivalent. Unterschied bei ' + Object.entries(eq.v).map(([k, v]) => `${k}=${v ? 'W' : 'F'}`).join(', ')); store.attempt(e.id); return; }
      feedback(fb, true, `Richtig – äquivalente ${e.target}.`); solved();
    };
    inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') check(); });
    return [h('p', { class: 'f', style: 'font-size:1.3rem' }, show(f)), palette(), inp, h('button', { type: 'button', class: 'primary', onclick: check }, 'Prüfen'), fb,
      h('details', {}, h('summary', {}, 'Musterlösung'), h('p', { class: 'f' }, show(e.target === 'KNF' ? toCNF(f) : toDNF(f))), h('p', { class: 'small muted' }, 'Weg: → und ↔ eliminieren, Negationen mit De Morgan nach innen schieben, dann distribuieren. Andere äquivalente Normalformen werden ebenfalls akzeptiert.'))];
  },
  'valid-prop'(e, solved) {
    const ps = e.premises.map(parse), c = parse(e.conclusion), r = entails(ps, c);
    const atoms = atomsOfAll([...ps, c]);
    const fb = h('div'), cv = h('div', { hidden: true }), sol = h('div');
    const val = {}; atoms.forEach((a) => { val[a] = true; });
    cv.append(h('p', {}, 'Gib eine Gegenbelegung an (Prämissen wahr, Konklusion falsch):'),
      h('div', { class: 'row' }, atoms.map((a) => { const s = h('select', { 'aria-label': a }, h('option', { value: 'W' }, 'W'), h('option', { value: 'F' }, 'F')); s.addEventListener('change', () => { val[a] = s.value === 'W'; }); return h('label', { class: 'f' }, a, ' = ', s); })),
      h('button', { type: 'button', class: 'primary', onclick: () => {
        const ok = ps.every((p) => evalProp(p, val)) && !evalProp(c, val);
        if (ok) { feedback(fb, true, 'Richtig: ungültig, und deine Belegung ist ein Gegenbeispiel.'); solved(); } else { feedback(fb, false, 'Diese Belegung ist kein Gegenbeispiel.'); store.attempt(e.id); }
        sol.replaceChildren(truthTableEl([...ps, c], { mainAll: true, highlight: (row) => row.vals.slice(0, -1).every(Boolean) && !row.vals[row.vals.length - 1] }));
      } }, 'Gegenbelegung prüfen'));
    return [h('p', { class: 'f', style: 'font-size:1.25rem' }, `${ps.map(show).join(', ')}  ⊨?  ${show(c)}`),
      h('div', { class: 'row' },
        h('button', { type: 'button', onclick: () => { cv.hidden = true; if (r.valid) { feedback(fb, true, 'Richtig: gültig. In keiner Zeile sind alle Prämissen wahr und die Konklusion falsch.'); solved(); } else { feedback(fb, false, 'Nicht gültig – es gibt eine Gegenbelegung.'); store.attempt(e.id); } sol.replaceChildren(truthTableEl([...ps, c], { mainAll: true, highlight: (row) => row.vals.slice(0, -1).every(Boolean) && !row.vals[row.vals.length - 1] })); } }, 'Gültig'),
        h('button', { type: 'button', onclick: () => { if (r.valid) { cv.hidden = true; feedback(fb, false, 'Doch gültig – versuche eine Gegenbelegung zu finden, du wirst keine finden.'); store.attempt(e.id); } else { fb.replaceChildren(); cv.hidden = false; } } }, 'Ungültig')),
      cv, fb, sol];
  },
  proof(e, solved) {
    const saved = store.ex(e.id).draft;
    const ed = fitchEditor({ premises: e.premises, goal: e.goal, basicOnly: e.basicOnly, rows: saved, onChange: (rows) => store.update(e.id, { draft: rows }), onComplete: () => solved() });
    const solBox = h('div');
    return [e.basicOnly ? h('div', { class: 'msg info small' }, 'Nur Grundregeln erlaubt (keine MT, DS, ¬¬E, TND, DeM, QN).') : null,
      e.hint ? h('details', {}, h('summary', {}, 'Tipp'), h('p', {}, e.hint)) : null,
      ed,
      h('details', {}, h('summary', {}, 'Musterlösung'), h('div', { class: 'sol' }, e.solution.split('\n').map((l, i) => `${String(i + 1).padStart(2)}  ${l.replace(/:(\S+)/, ': $1')}`).join('\n')),
        h('button', { type: 'button', onclick: () => { if (confirm('Musterlösung in den Editor laden? Dein Entwurf wird ersetzt.')) ed.api.setRows(parseProofText(e.solution)); } }, 'In den Editor laden'), solBox)];
  },
  countermodel(e, solved) {
    const ps = e.premises.map(parse), c = parse(e.conclusion);
    const mb = modelBuilder({ formulas: [...ps.map((f, i) => ({ f, label: 'P' + (i + 1), want: true })), { f: c, label: 'K', want: false }], onSuccess: () => solved(), allowSearch: false });
    const r = findCountermodel(ps, c);
    return [h('p', { class: 'f', style: 'font-size:1.25rem' }, `${ps.map(show).join(', ')}  ⊭  ${show(c)}`), mb,
      h('details', {}, h('summary', {}, 'Musterlösung'), h('div', { class: 'sol' }, r.found ? describeModel(r.model).join('\n') : '–'), h('button', { type: 'button', onclick: () => r.found && mb.api.setModel(r.model) }, 'In den Baukasten laden'))];
  },
  formalize(e, solved) {
    const sol = parse(e.solution);
    const inp = h('input', { type: 'text', class: 'formula', 'aria-label': 'Deine Formalisierung', value: store.ex(e.id).draft || '' });
    const fb = h('div');
    const check = () => {
      store.update(e.id, { draft: inp.value });
      const p = tryParse(inp.value); if (p.error) { feedback(fb, false, p.error); return; }
      if (!isSentence(p.f)) { feedback(fb, false, 'Die Formel hat freie Variablen – binde sie mit Quantoren.'); return; }
      const r = equivalentUpTo(sol, p.f);
      if (r.ok) { feedback(fb, true, 'Richtig: Deine Formel ist in allen Modellen bis Größe 3 äquivalent zur Musterlösung.'); solved(); }
      else { feedback(fb, false, 'Nicht äquivalent. Ein Modell, in dem sie sich unterscheiden: ' + describeModel(r.model).join('; ')); store.attempt(e.id); }
    };
    inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') check(); });
    return [h('blockquote', { style: 'font-size:1.2rem' }, '„' + e.text + '“'), h('p', { class: 'small muted' }, 'Schlüssel: ' + e.legend), palette(), inp, h('button', { type: 'button', class: 'primary', onclick: check }, 'Prüfen'), fb,
      h('details', {}, h('summary', {}, 'Musterlösung'), h('p', { class: 'f' }, show(sol)))];
  },
  'frege-read'(e, solved) {
    const f = parse(e.formula);
    const inp = h('input', { type: 'text', class: 'formula', 'aria-label': 'Moderne Formel' });
    const fb = h('div');
    const check = () => {
      const p = tryParse(inp.value); if (p.error) { feedback(fb, false, p.error); return; }
      if (equivalentAny(f, p.f)) { feedback(fb, true, 'Richtig gelesen.'); solved(); } else { feedback(fb, false, 'Nicht äquivalent. Tipp: Oben steht die Folge, unten die Bedingung; ein kleiner senkrechter Strich verneint.'); store.attempt(e.id); }
    };
    inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') check(); });
    return [fregeBox(f), palette(), inp, h('button', { type: 'button', class: 'primary', onclick: check }, 'Prüfen'), fb, h('details', {}, h('summary', {}, 'Musterlösung'), h('p', { class: 'f' }, show(f)))];
  },
  'frege-prim'(e, solved) {
    const f = parse(e.formula);
    const inp = h('input', { type: 'text', class: 'formula', 'aria-label': 'Formel nur mit ¬, →, ∀' });
    const fb = h('div'), pic = h('div');
    const check = () => {
      const p = tryParse(inp.value); if (p.error) { feedback(fb, false, p.error); return; }
      let bad = false; const walk = (g) => { if (!['pred', 'eq', 'not', 'imp', 'all'].includes(g.t)) bad = true; if (g.a) walk(g.a); if (g.b) walk(g.b); }; walk(p.f);
      if (bad) { feedback(fb, false, 'Bitte nur ¬, → und ∀ verwenden.'); return; }
      pic.replaceChildren(fregeBox(p.f));
      if (equivalentAny(f, p.f)) { feedback(fb, true, 'Richtig – so hätte Frege es geschrieben.'); solved(); } else { feedback(fb, false, 'Nicht äquivalent.'); store.attempt(e.id); }
    };
    inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') check(); });
    return [h('p', { class: 'f', style: 'font-size:1.3rem' }, show(f)), palette(), inp, h('button', { type: 'button', class: 'primary', onclick: check }, 'Prüfen'), fb, pic,
      h('details', {}, h('summary', {}, 'Musterlösung'), h('p', { class: 'f' }, show(toFregePrimitive(f))), fregeBox(f))];
  },
  mc(e, solved) {
    const fb = h('div');
    const box = h('div', { class: 'mc' });
    e.options.forEach((o, i) => {
      const lab = h('label', {}, h('input', { type: 'radio', name: 'mc', onchange: () => {
        box.querySelectorAll('label').forEach((l, j) => { l.classList.toggle('right', j === e.correct); l.classList.toggle('wrong', j === i && i !== e.correct); });
        if (i === e.correct) { feedback(fb, true, e.explanation); solved(); } else { feedback(fb, false, e.explanation); store.attempt(e.id); }
      } }), ' ', o);
      box.append(lab);
    });
    return [h('p', { style: 'font-size:1.1rem' }, e.question), box, fb];
  },
};

export function exerciseView([id]) {
  const e = EXERCISES.find((x) => x.id === id);
  if (!e) return h('div', { class: 'msg bad' }, 'Aufgabe nicht gefunden. ', h('a', { href: '#/aufgaben' }, 'Zur Übersicht'));
  const i = EXERCISES.indexOf(e);
  const badge = h('span', { class: 'pill' + (store.ex(id).solved ? ' ok' : '') }, store.ex(id).solved ? '✓ gelöst' : 'offen');
  const solved = () => { store.solve(id); badge.className = 'pill ok'; badge.textContent = '✓ gelöst'; };
  const prev = EXERCISES[i - 1], next = EXERCISES[i + 1];
  return h('div', {},
    h('p', { class: 'small' }, h('a', { href: '#/aufgaben?cat=' + e.cat }, '← ' + CATEGORIES[e.cat])),
    h('h1', {}, `${e.id}: ${e.title} `, stars(e.level), ' ', badge),
    h('div', { class: 'card' }, RUNNERS[e.type](e, solved)),
    h('div', { class: 'row' }, prev ? h('a', { class: 'btn', href: '#/aufgabe/' + prev.id }, '← ' + prev.id) : null, next ? h('a', { class: 'btn primary', href: '#/aufgabe/' + next.id }, next.id + ' →') : null));
}
