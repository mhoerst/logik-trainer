import { h, palette, tabs } from './dom.js';
import { tryParse, show, isPropositional } from '../logic/syntax.js';
import { truthTable, classify, toCNF, toDNF, nnf, canonicalCNF, canonicalDNF, cnfClauses, dpll, entails, equivalentProp, toNand, showNand, atomsOfAll } from '../logic/prop.js';

const CLASS_TXT = { tautologie: 'Tautologie (in jeder Zeile wahr)', kontradiktion: 'Kontradiktion (in jeder Zeile falsch)', kontingent: 'Kontingent (erfüllbar, aber nicht allgemeingültig)' };
export const classText = (c) => CLASS_TXT[c];

export function truthTableEl(fs, opt = {}) {
  const list = Array.isArray(fs) ? fs : [fs];
  const t = truthTable(list, { subformulas: opt.subformulas });
  const mainIdx = opt.subformulas ? t.cols.length - 1 : -1;
  const thead = h('tr', {}, t.atoms.map((a) => h('th', {}, a)), t.cols.map((c, i) => h('th', { class: (i === 0 ? 'sep ' : '') + (i === mainIdx || opt.mainAll ? 'main' : '') }, show(c))));
  const body = t.rows.map((r) => {
    const hl = opt.highlight?.(r);
    return h('tr', { class: hl ? 'hl' : '' }, t.atoms.map((a) => h('td', { class: r.v[a] ? 'T' : 'F' }, r.v[a] ? 'W' : 'F')),
      r.vals.map((v, i) => h('td', { class: (v ? 'T' : 'F') + (i === 0 ? ' sep' : '') + (i === mainIdx || opt.mainAll ? ' main' : '') }, v ? 'W' : 'F')));
  });
  return h('div', { class: 'tt' }, h('table', {}, h('thead', {}, thead), h('tbody', {}, body)));
}

function parseProp(s) {
  const p = tryParse(s);
  if (p.error) return p;
  if (!isPropositional(p.f)) return { error: 'Bitte nur Aussagenlogik (Satzbuchstaben ohne Argumente, keine Quantoren)' };
  return p;
}

function ttPanel() {
  const inp = h('input', { type: 'text', class: 'formula', value: '(P→Q)∧(Q→R)→(P→R)', 'aria-label': 'Formel' });
  const sub = h('input', { type: 'checkbox', checked: true });
  const out = h('div');
  const run = () => {
    out.replaceChildren();
    const p = parseProp(inp.value);
    if (p.error) { out.append(h('div', { class: 'msg bad' }, p.error)); return; }
    if (atomsOfAll([p.f]).length > 6) { out.append(h('div', { class: 'msg warn' }, 'Mehr als 6 Satzbuchstaben – Tafel wird groß.')); }
    const c = classify(p.f);
    out.append(h('div', { class: 'msg ' + (c === 'kontingent' ? 'info' : c === 'tautologie' ? 'ok' : 'bad') }, h('span', { class: 'f' }, show(p.f)), ': ', CLASS_TXT[c]));
    out.append(truthTableEl(p.f, { subformulas: sub.checked }));
  };
  inp.addEventListener('input', run); sub.addEventListener('change', run);
  setTimeout(run);
  return h('div', {}, palette(), inp, h('label', { class: 'small' }, sub, ' Alle Teilformeln als Spalten'), out);
}

function nfPanel() {
  const inp = h('input', { type: 'text', class: 'formula', value: '¬(P∧(Q∨¬R))→S', 'aria-label': 'Formel' });
  const out = h('div');
  const run = () => {
    out.replaceChildren();
    const p = parseProp(inp.value);
    if (p.error) { out.append(h('div', { class: 'msg bad' }, p.error)); return; }
    const f = p.f;
    const item = (name, g, note) => h('div', { class: 'card' }, h('div', { class: 'small muted' }, name), h('div', { class: 'f' }, g), note ? h('div', { class: 'small muted' }, note) : null);
    const cl = cnfClauses(f);
    out.append(
      item('Negationsnormalform (NNF)', show(nnf(f)), '→ und ↔ ersetzen, dann Negationen mit De Morgan nach innen schieben.'),
      item('Konjunktive Normalform (KNF, vereinfacht)', show(toCNF(f)), 'Über Distribution von ∨ über ∧. Tautologische und subsumierte Klauseln wurden entfernt.'),
      item('Klauselmenge', cl.length ? '{ ' + cl.map((c) => '{' + c.map((l) => (l.neg ? '¬' : '') + l.p).join(', ') + '}').join(', ') + ' }' : '∅ (Tautologie)'),
      item('Disjunktive Normalform (DNF, vereinfacht)', show(toDNF(f))),
      item('Kanonische DNF (aus den W-Zeilen der Tafel)', show(canonicalDNF(f))),
      item('Kanonische KNF (aus den F-Zeilen der Tafel)', show(canonicalCNF(f))),
      item('Nur Shefferstrich ↑ (NAND)', showNand(toNand(f)), 'Zeigt die funktionale Vollständigkeit von {↑}: A↑B := ¬(A∧B).'),
    );
  };
  inp.addEventListener('input', run);
  setTimeout(run);
  return h('div', {}, palette(), inp, out);
}

function satPanel() {
  const prem = h('input', { type: 'text', class: 'formula', value: '(P∧Q)→R', 'aria-label': 'Prämissen (durch ; getrennt)' });
  const concl = h('input', { type: 'text', class: 'formula', value: '(P→R)∨(Q→R)', 'aria-label': 'Konklusion' });
  const satIn = h('input', { type: 'text', class: 'formula', value: '(P∨Q)∧(¬P∨R)∧(¬Q∨R)∧¬R', 'aria-label': 'Formel für DPLL' });
  const eqA = h('input', { type: 'text', class: 'formula', value: 'P→(Q→R)', 'aria-label': 'Formel A' });
  const eqB = h('input', { type: 'text', class: 'formula', value: '(P∧Q)→R', 'aria-label': 'Formel B' });
  const o1 = h('div'), o2 = h('div'), o3 = h('div');
  const runArg = () => {
    o1.replaceChildren();
    const ps = prem.value.split(';').map((s) => s.trim()).filter(Boolean).map(parseProp), c = parseProp(concl.value);
    const bad = [...ps, c].find((x) => x.error); if (bad) { o1.append(h('div', { class: 'msg bad' }, bad.error)); return; }
    const r = entails(ps.map((x) => x.f), c.f);
    const vs = (v) => Object.entries(v).map(([k, b]) => `${k} = ${b ? 'W' : 'F'}`).join(', ');
    o1.append(h('div', { class: 'msg ' + (r.valid ? 'ok' : 'bad') }, r.valid ? `Gültig: ${ps.map((x) => show(x.f)).join(', ')} ⊨ ${show(c.f)}` : `Ungültig. Gegenbelegung: ${vs(r.v)}`));
    o1.append(truthTableEl([...ps.map((x) => x.f), c.f], { mainAll: true, highlight: (row) => row.vals.slice(0, -1).every(Boolean) && !row.vals[row.vals.length - 1] }));
    o1.append(h('p', { class: 'small muted' }, 'Gelb markiert: Zeilen mit wahren Prämissen und falscher Konklusion. Das sind die Gegenbelegungen.'));
  };
  const runSat = () => {
    o2.replaceChildren();
    const p = parseProp(satIn.value); if (p.error) { o2.append(h('div', { class: 'msg bad' }, p.error)); return; }
    const r = dpll(p.f);
    o2.append(h('div', { class: 'msg ' + (r.sat ? 'ok' : 'bad') }, r.sat ? 'Erfüllbar. Modell: ' + Object.entries(r.model).map(([k, b]) => `${k}=${b ? 'W' : 'F'}`).join(', ') : 'Unerfüllbar'));
    o2.append(h('div', { class: 'log' }, r.log.map((l) => '  '.repeat(l.depth) + l.msg).join('\n') || '(sofort entschieden)'));
  };
  const runEq = () => {
    o3.replaceChildren();
    const a = parseProp(eqA.value), b = parseProp(eqB.value);
    if (a.error || b.error) { o3.append(h('div', { class: 'msg bad' }, a.error || b.error)); return; }
    const r = equivalentProp(a.f, b.f);
    o3.append(h('div', { class: 'msg ' + (r.ok ? 'ok' : 'bad') }, r.ok ? 'Logisch äquivalent' : 'Nicht äquivalent, z. B. bei ' + Object.entries(r.v).map(([k, x]) => `${k}=${x ? 'W' : 'F'}`).join(', ')));
    o3.append(truthTableEl([a.f, b.f], { mainAll: true }));
  };
  [prem, concl].forEach((i) => i.addEventListener('input', runArg)); satIn.addEventListener('input', runSat); [eqA, eqB].forEach((i) => i.addEventListener('input', runEq));
  setTimeout(() => { runArg(); runSat(); runEq(); });
  return h('div', {}, palette(),
    h('h3', {}, 'Folgerung prüfen: Γ ⊨ φ?'), h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Prämissen (;-getrennt)', prem), h('label', { class: 'grow' }, 'Konklusion', concl)), o1,
    h('h3', {}, 'Erfüllbarkeit mit DPLL'), h('p', { class: 'small muted' }, 'Der Davis-Putnam-Logemann-Loveland-Algorithmus arbeitet auf der Klauselform: Einheitsklauseln, reine Literale, Fallunterscheidung.'), satIn, o2,
    h('h3', {}, 'Äquivalenz zweier Formeln'), h('div', { class: 'row' }, h('label', { class: 'grow' }, 'A', eqA), h('label', { class: 'grow' }, 'B', eqB)), o3);
}

export function propView() {
  const body = h('div');
  const panels = { tt: ttPanel, nf: nfPanel, sat: satPanel };
  return h('div', {}, h('h1', {}, 'Aussagenlogik'),
    tabs([{ id: 'tt', label: 'Wahrheitstafeln' }, { id: 'nf', label: 'Normalformen' }, { id: 'sat', label: 'Folgerung & Erfüllbarkeit' }], (d) => body.replaceChildren(panels[d.id]())),
    body);
}
