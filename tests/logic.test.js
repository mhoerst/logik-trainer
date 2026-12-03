import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, show, equal, tryParse, matchInstance, isSentence } from '../src/logic/syntax.js';
import { evalProp, classify, truthTable, toCNF, toDNF, isCNF, isDNF, equivalentProp, entails, dpll, canonicalDNF, canonicalCNF, toNand, evalNand, nnf, isNNF } from '../src/logic/prop.js';
import { findCountermodel, evalFol, modelFromJSON, equivalentUpTo, isCountermodel } from '../src/logic/fol.js';
import { toFregePrimitive, fregeSVG, resugar } from '../src/logic/frege.js';
import { EXERCISES } from '../src/data/exercises.js';

test('Parser: Präzedenz und Assoziativität', () => {
  assert.equal(show(parse('P->Q->R')), 'P → (Q → R)');
  assert.equal(show(parse('P&Q&R')), 'P ∧ Q ∧ R');
  assert.ok(equal(parse('P->Q->R'), parse('P->(Q->R)')));
  assert.ok(equal(parse('P&Q|R'), parse('(P&Q)|R')));
  assert.ok(equal(parse('~P&Q'), parse('(~P)&Q')));
  assert.ok(equal(parse('Ax Fx -> Ga'), parse('(Ax Fx) -> Ga')));
  assert.ok(equal(parse('forall x (Fx -> exists y Rxy)'), parse('∀x(Fx→∃yRxy)')));
  assert.ok(equal(parse('(∀x)(Fx ⊃ Gx)'), parse('∀x(Fx→Gx)')));
  assert.ok(equal(parse('a != b'), parse('¬a=b')));
  assert.ok(equal(parse('F(a,b)'), parse('Fab')));
});
test('Parser: Ausgabe ist wieder einlesbar', () => {
  for (const s of ['P∧(Q∧R)', '(P→Q)→R', '¬(P↔¬Q)', '∀x∃y(Rxy∧x≠y)', '∀x(x=x)', '∃x(Fx∧∀y(Fy→y=x))', '¬¬⊥', '(P∨Q)∧(P∨R)']) {
    const f = parse(s);
    assert.ok(equal(parse(show(f)), f), s);
  }
});
test('Parser: Fehlermeldungen', () => {
  assert.match(tryParse('P ∧').error, /zu früh/);
  assert.match(tryParse('(P').error, /\)/);
  assert.match(tryParse('Fa ∧ Fab').error, /Stellenzahl/);
  assert.match(tryParse('∀a Fa').error, /Variable/);
});
test('Alpha-Äquivalenz und Instanzen', () => {
  assert.ok(equal(parse('∀x∃yRxy'), parse('∀z∃wRzw')));
  assert.ok(!equal(parse('∀x∃yRxy'), parse('∀x∃yRyx')));
  assert.equal(matchInstance(parse('Fx∧Rxa'), 'x', parse('Fb∧Rba')).t, 'b');
  assert.equal(matchInstance(parse('Fx∧Gx'), 'x', parse('Fa∧Gb')).ok, false);
  assert.equal(matchInstance(parse('∃yRxy'), 'x', parse('∃yRyy')).ok, false);
  assert.ok(isSentence(parse('∀xFx')) && !isSentence(parse('Fx')));
});

test('Wahrheitstafeln und Klassifikation', () => {
  assert.equal(classify(parse('P∨¬P')), 'tautologie');
  assert.equal(classify(parse('P∧¬P')), 'kontradiktion');
  assert.equal(classify(parse('P→Q')), 'kontingent');
  const t = truthTable(parse('P→Q'));
  assert.deepEqual(t.rows.map((r) => r.vals[0]), [true, false, true, true]);
  const s = truthTable(parse('(P→Q)∧P'), { subformulas: true });
  assert.equal(s.cols.length, 2);
});
test('Normalformen sind äquivalent und haben die richtige Form', () => {
  for (const src of ['P↔Q', '¬(P∧(Q∨¬R))', '(P→Q)→R', 'P→(Q↔R)', '(P∧Q)∨(R∧S)', 'P∨¬P', 'P∧¬P', '⊤→P']) {
    const f = parse(src);
    const c = toCNF(f), d = toDNF(f);
    assert.ok(isCNF(c) && equivalentProp(f, c).ok, 'KNF ' + src + ' ' + show(c));
    assert.ok(isDNF(d) && equivalentProp(f, d).ok, 'DNF ' + src + ' ' + show(d));
    assert.ok(equivalentProp(f, canonicalDNF(f)).ok && equivalentProp(f, canonicalCNF(f)).ok);
    assert.ok(isNNF(nnf(f)) && equivalentProp(f, nnf(f)).ok);
  }
  assert.ok(!isCNF(parse('(P∧Q)∨R')));
  assert.ok(isDNF(parse('(P∧Q)∨R')));
});
test('Folgerung und DPLL', () => {
  assert.equal(entails([parse('P→Q'), parse('Q')], parse('P')).valid, false);
  assert.equal(entails([parse('P∨Q'), parse('¬P')], parse('Q')).valid, true);
  const r = dpll(parse('(P∨Q)∧(¬P∨R)∧¬R'));
  assert.ok(r.sat);
  assert.deepEqual({ P: r.model.P, Q: r.model.Q, R: r.model.R }, { P: false, Q: true, R: false });
  assert.equal(dpll(parse('P∧¬P')).sat, false);
  assert.equal(dpll(parse('(P∨Q)∧(¬P∨Q)∧(P∨¬Q)∧(¬P∨¬Q)')).sat, false);
});
test('Shefferstrich: funktionale Vollständigkeit', () => {
  for (const src of ['P→Q', 'P↔Q', '¬(P∨Q)∧R']) {
    const f = parse(src), n = toNand(f);
    for (const v of [{ P: true, Q: true, R: true }, { P: true, Q: false, R: false }, { P: false, Q: true, R: true }, { P: false, Q: false, R: true }]) {
      assert.equal(evalNand(n, v), evalProp(f, v), src);
    }
  }
});

test('Prädikatenlogik: Auswertung', () => {
  const M = modelFromJSON({ n: 2, names: { a: 0 }, preds: { F: [0], R: [[0, 1], [1, 0]] } });
  assert.equal(evalFol(parse('Fa'), M), true);
  assert.equal(evalFol(parse('∀x∃yRxy'), M), true);
  assert.equal(evalFol(parse('∃y∀xRxy'), M), false);
  assert.equal(evalFol(parse('∃x∃y(x≠y)'), M), true);
});
test('Gegenmodellsuche: findet Gegenmodelle für ungültige, keine für gültige Schlüsse', () => {
  assert.ok(findCountermodel([parse('∀x∃yRxy')], parse('∃y∀xRxy')).found);
  assert.equal(findCountermodel([parse('∃y∀xRxy')], parse('∀x∃yRxy')).found, false);
  assert.equal(findCountermodel([parse('∀x(Fx→Gx)'), parse('∀x(Gx→Hx)')], parse('∀x(Fx→Hx)')).found, false);
});

test('Aufgaben: Anzahl, eindeutige IDs, maschinell geprüfte Lösungen', () => {
  assert.ok(EXERCISES.length >= 120, 'mindestens 120 Aufgaben');
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  for (const e of EXERCISES) {
    assert.ok([1, 2, 3].includes(e.level), e.id + ' Niveau');
    if (e.type === 'countermodel') {
      const prem = e.premises.map(parse), c = parse(e.conclusion);
      const r = findCountermodel(prem, c);
      assert.ok(r.found && isCountermodel(r.model, prem, c), e.id + ' hat ein Gegenmodell');
    }
    if (e.type === 'formalize') {
      const f = parse(e.solution);
      assert.ok(isSentence(f), e.id);
      assert.ok(equivalentUpTo(f, f).ok);
    }
    if (e.type === 'classify' || e.type === 'nf') parse(e.formula);
    if (e.type === 'valid-prop') { e.premises.map(parse); parse(e.conclusion); }
    if (e.type === 'mc') assert.ok(e.correct >= 0 && e.correct < e.options.length && e.explanation, e.id);
  }
  const kinds = new Set(EXERCISES.map((e) => e.type));
  for (const t of ['proof', 'classify', 'nf', 'valid-prop', 'countermodel', 'formalize', 'frege-read', 'frege-prim', 'mc']) assert.ok(kinds.has(t), t);
});
test('Formalisierung: falsche Übersetzungen werden erkannt', () => {
  assert.equal(equivalentUpTo(parse('∀x(Px→Sx)'), parse('∀x(Px∧Sx)')).ok, false);
  assert.equal(equivalentUpTo(parse('∀x∃yLxy'), parse('∃y∀xLxy')).ok, false);
  assert.equal(equivalentUpTo(parse('¬∃x(Px∧Sx)'), parse('∀x(Px→¬Sx)')).ok, true);
  assert.equal(equivalentUpTo(parse('∃x(Gx∧∀y(Gy→y=x))'), parse('∃xGx')).ok, false);
});

test('Begriffsschrift: Grundzeichen und Darstellung', () => {
  const f = parse('∀x(Fx→Gx)∧¬P');
  const p = toFregePrimitive(f);
  assert.equal(show(p), '¬(∀x(Fx → Gx) → ¬¬P)');
  assert.ok(equal(resugar(p), f));
  const r = fregeSVG(f);
  assert.deepEqual(r.parts, { neg: 3, cond: 2, quant: 1, atoms: 3 });
  assert.match(r.svg, /^<svg/);
  assert.ok(equivalentProp(parse('A∨B'), toFregePrimitive(parse('A∨B'))).ok);
  assert.ok(equivalentProp(parse('A↔B'), toFregePrimitive(parse('A↔B'))).ok);
  assert.ok(equivalentUpTo(parse('∃xFx'), toFregePrimitive(parse('∃xFx'))).ok);
});
