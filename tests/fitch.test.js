import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkProofText, normalizeRule, parseRefs, checkProof, proofToText, parseProofText } from '../src/logic/fitch.js';
import { parse } from '../src/logic/syntax.js';
import { EXERCISES } from '../src/data/exercises.js';

const chk = (txt, prem, goal, opt = {}) => checkProofText(txt, { premises: prem?.map(parse), goal: goal ? parse(goal) : undefined, ...opt });
const firstError = (r) => r.lines.find((l) => !l.ok);

// ---------- Gültige Beweise ----------
test('alle Musterlösungen der Aufgaben sind korrekte, vollständige Beweise', () => {
  const proofs = EXERCISES.filter((e) => e.type === 'proof');
  assert.ok(proofs.length >= 55);
  for (const e of proofs) {
    const r = chk(e.solution, e.premises, e.goal, { basicOnly: e.basicOnly });
    assert.ok(r.complete, `${e.id}: ${r.message} ${JSON.stringify(r.lines.filter((l) => !l.ok).map((l) => [l.n, l.errors]))}`);
  }
});

test('gültig: hypothetischer Syllogismus mit ASCII-Eingabe', () => {
  const r = chk('P->Q :PR\nQ->R :PR\n| P :AN\n| Q :->E 1,3\n| R :MP 2,4\nP->R :->I 3-5', ['P->Q', 'Q->R'], 'P->R');
  assert.ok(r.complete, r.message);
});

test('gültig: Reihenfolge der Verweise ist egal', () => {
  const r = chk('P :PR\nP→Q :PR\nQ :→E 1,2', ['P', 'P→Q'], 'Q');
  assert.ok(r.complete);
});

test('gültig: gebundene Umbenennung (∀xFx = ∀yFy)', () => {
  const r = chk('∀xFx :PR\n∀yFy :R 1', ['∀xFx'], '∀zFz');
  assert.ok(r.complete, r.message);
});

test('gültig: ∃I ersetzt nur einige Vorkommen', () => {
  const r = chk('Raa :PR\n∃xRxa :∃I 1\n∃xRax :∃I 1\n∃xRxx :∃I 1', ['Raa']);
  assert.ok(r.ok, JSON.stringify(r.lines.map((l) => l.errors)));
});

test('gültig: =E in beide Richtungen', () => {
  const r = chk('a=b :PR\nFb :PR\nFa :=E 1,2', ['a=b', 'Fb'], 'Fa');
  assert.ok(r.complete, r.message);
});

test('gültig: Geschwister-Teilbeweise auf gleicher Ebene', () => {
  const r = chk('P∨Q :PR\n| P :AN\n| Q∨P :∨I 2\n| Q :AN\n| Q∨P :∨I 4\nQ∨P :∨E 1,4-5,2-3', ['P∨Q'], 'Q∨P');
  assert.ok(r.complete, r.message);
});

test('gültig: abgeleitete Regeln DeM, QN, DNE, MT, DS', () => {
  assert.ok(chk('¬(P∨Q) :PR\n¬P∧¬Q :DeM 1', ['¬(P∨Q)'], '¬P∧¬Q').complete);
  assert.ok(chk('¬P∨¬Q :PR\n¬(P∧Q) :DeM 1', ['¬P∨¬Q'], '¬(P∧Q)').complete);
  assert.ok(chk('¬∀xFx :PR\n∃x¬Fx :QN 1', ['¬∀xFx'], '∃x¬Fx').complete);
  assert.ok(chk('∀x¬Fx :PR\n¬∃xFx :QN 1', ['∀x¬Fx'], '¬∃xFx').complete);
  assert.ok(chk('¬¬P :PR\nP :¬¬E 1', ['¬¬P'], 'P').complete);
  assert.ok(chk('P→Q :PR\n¬Q :PR\n¬P :MT 1,2', ['P→Q', '¬Q'], '¬P').complete);
  assert.ok(chk('P∨Q :PR\n¬Q :PR\nP :DS 1,2', ['P∨Q', '¬Q'], 'P').complete);
});

test('gültig: einzeiliger Teilbeweis für P → P', () => {
  assert.ok(chk('| P :AN\nP→P :→I 1-1', [], 'P→P').complete);
});

// ---------- Ungültige Beweise ----------
test('ungültig: Bejahung des Konsequens mit →E', () => {
  const r = chk('P→Q :PR\nQ :PR\nP :→E 1,2', ['P→Q', 'Q'], 'P');
  assert.equal(r.complete, false);
  assert.equal(firstError(r).n, 3);
});

test('ungültig: ∀I über einen Namen aus einer Prämisse', () => {
  const r = chk('Fa :PR\n∀xFx :∀I 1', ['Fa'], '∀xFx');
  assert.equal(r.complete, false);
  assert.match(firstError(r).errors[0], /Prämisse in Zeile 1/);
});

test('ungültig: ∀I über einen Namen aus einer offenen Annahme', () => {
  const r = chk('| Fa :AN\n| ∀xFx :∀I 1\nFa→∀xFx :→I 1-2', [], 'Fa→∀xFx');
  assert.equal(r.complete, false);
  assert.equal(firstError(r).n, 2);
});

test('ungültig: ∀I, wenn der Name in der Konklusion verbleibt', () => {
  const r = chk('∀xRxx :PR\nRaa :∀E 1\n∀xRxa :∀I 2', ['∀xRxx']);
  assert.equal(r.ok, false);
  assert.match(firstError(r).errors[0], /nicht mehr vorkommen/);
});

test('ungültig: ∃E mit dem Namen in der Konklusion', () => {
  const r = chk('∃xFx :PR\n| Fa :AN\n| Fa :R 2\nFa :∃E 1,2-3', ['∃xFx'], 'Fa');
  assert.equal(r.complete, false);
  assert.match(firstError(r).errors[0], /Konklusion/);
});

test('ungültig: ∃E mit nicht neuem Namen', () => {
  const r = chk('∃xFx :PR\nGa :PR\n| Fa :AN\n| Fa∧Ga :∧I 3,2\n| ∃x(Fx∧Gx) :∃I 4\n∃x(Fx∧Gx) :∃E 1,3-5', ['∃xFx', 'Ga'], '∃x(Fx∧Gx)');
  assert.equal(r.complete, false);
  assert.match(firstError(r).errors[0], /Prämisse in Zeile 2/);
});

test('ungültig: ∀E mit uneinheitlicher Ersetzung', () => {
  const r = chk('∀xRxx :PR\nRab :∀E 1', ['∀xRxx']);
  assert.equal(r.ok, false);
});

test('ungültig: Zugriff auf eine Zeile eines geschlossenen Teilbeweises', () => {
  const r = chk('| P :AN\n| P :R 1\nP→P :→I 1-2\nP :R 1', []);
  assert.equal(r.ok, false);
  assert.equal(firstError(r).n, 4);
  assert.match(firstError(r).errors[0], /nicht mehr zugänglich/);
});

test('ungültig: Teilbeweis noch offen beim Zitieren', () => {
  const r = chk('| P :AN\n| P :R 1\n| P→P :→I 1-2', []);
  assert.equal(r.ok, false);
});

test('ungültig: Beweis endet im Teilbeweis', () => {
  const r = chk('| P :AN\n| P :R 1', [], 'P');
  assert.equal(r.ok, true);
  assert.equal(r.complete, false);
  assert.match(r.message, /offenen Teilbeweis/);
});

test('ungültig: ∨I mit falschem Disjunktionsglied', () => {
  const r = chk('P :PR\nQ∨R :∨I 1', ['P']);
  assert.equal(r.ok, false);
});

test('ungültig: IP mit falscher Annahme', () => {
  const r = chk('| P :AN\n| ⊥ :R 1\nP :IP 1-2', []);
  assert.equal(r.ok, false);
});

test('ungültig: ¬I mit Teilbeweis, der nicht auf ⊥ endet', () => {
  const r = chk('Q :PR\n| P :AN\n| Q :R 1\n¬P :¬I 2-3', ['Q']);
  assert.equal(r.ok, false);
  assert.match(firstError(r).errors[0], /⊥/);
});

test('ungültig: Einrückung ohne Annahme', () => {
  const r = chk('P :PR\n| P :R 1', ['P']);
  assert.equal(r.ok, false);
  assert.match(firstError(r).errors[0], /Annahme/);
});

test('ungültig: Prämisse, die nicht zur Aufgabe gehört', () => {
  const r = chk('Q :PR', ['P'], 'Q');
  assert.equal(r.complete, false);
});

test('ungültig: Prämisse nach einer Annahme', () => {
  const r = chk('| P :AN\nQ :PR', []);
  assert.equal(r.ok, false);
});

test('ungültig: abgeleitete Regel, wenn nur Grundregeln erlaubt sind', () => {
  const r = chk('P→Q :PR\n¬Q :PR\n¬P :MT 1,2', ['P→Q', '¬Q'], '¬P', { basicOnly: true });
  assert.equal(r.complete, false);
  assert.match(firstError(r).errors[0], /abgeleitete Regel/);
});

test('ungültig: falsche Anzahl an Verweisen', () => {
  const r = chk('P :PR\nQ :PR\nP∧Q :∧I 1', ['P', 'Q']);
  assert.match(firstError(r).errors[0], /braucht 2 Zeilen/);
});

test('ungültig: Bereichsangabe, die nicht das Ende des Teilbeweises ist', () => {
  const r = chk('| P :AN\n| P∨Q :∨I 1\n| P :R 1\nP→P∨Q :→I 1-2', []);
  assert.equal(r.ok, false);
  assert.match(firstError(r).errors[0], /endet in Zeile 3/);
});

test('ungültig: freie Variable in einer Zeile', () => {
  const r = chk('∀xFx :PR\nFx :∀E 1', ['∀xFx']);
  assert.equal(r.ok, false);
  assert.match(firstError(r).errors[0], /Freie Variable/);
});

test('ungültig: =E mit falscher Ersetzung', () => {
  const r = chk('a=b :PR\nFc :PR\nFb :=E 1,2', ['a=b', 'Fc']);
  assert.equal(r.ok, false);
});

test('ungültig: =I mit verschiedenen Termen', () => {
  assert.equal(chk('a=b :=I', []).ok, false);
});

test('ungültig: Syntaxfehler und unbekannte Regel werden gemeldet', () => {
  const r = chk('P∧ :PR\nQ :Zauberei 1', []);
  assert.match(r.lines[0].errors[0], /Syntax/);
  assert.match(r.lines[1].errors[0], /Unbekannte Regel/);
});

test('ungültig: Ziel nicht erreicht', () => {
  const r = chk('P∧Q :PR\nP :∧E 1', ['P∧Q'], 'Q');
  assert.equal(r.ok, true);
  assert.equal(r.complete, false);
});

test('ungültig: ∃I mit falscher Instanz (Variablenbindung)', () => {
  const r = chk('∀yRay :PR\n∃x∀yRxy :∃I 1\n∃x∀yRyx :∃I 1', ['∀yRay']);
  assert.ok(r.lines[1].ok);
  assert.equal(r.lines[2].ok, false);
});

// ---------- Hilfsfunktionen ----------
test('Regelnamen werden normalisiert', () => {
  const m = { '∧I': 'ANDI', '&E': 'ANDE', vI: 'ORI', '->E': 'IMPE', MP: 'IMPE', '¬¬E': 'DNE', '~I': 'NOTI', '=E': 'EQE', '∀I': 'ALLI', '∃E': 'EXE', IP: 'IP', X: 'BOTE', TND: 'LEM', PR: 'PR', AN: 'AN', '∧-Einf': 'ANDI', '→Bes': 'IMPE', R: 'R' };
  for (const [k, v] of Object.entries(m)) assert.equal(normalizeRule(k), v, k);
  assert.equal(normalizeRule('Zauberei'), null);
});

test('Verweise werden gelesen', () => {
  assert.deepEqual(parseRefs('1, 3-5, 7–9'), [{ kind: 'line', n: 1 }, { kind: 'sub', i: 3, j: 5 }, { kind: 'sub', i: 7, j: 9 }]);
  assert.throws(() => parseRefs('a'));
});

test('Textformat: Hin und zurück', () => {
  const e = EXERCISES.find((x) => x.id === 'nd20');
  const rows = parseProofText(e.solution);
  const again = parseProofText(proofToText(rows));
  assert.deepEqual(again.map((r) => r.depth), rows.map((r) => r.depth));
  assert.ok(checkProof(again, { goal: parse(e.goal) }).complete);
});
