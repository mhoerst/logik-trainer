// Fitch-Kalkül des natürlichen Schließens mit Regelprüfer.
// Regelsystem nach „forall x: Calgary“ (Magnus/Button, CC BY 4.0): Grundregeln + abgeleitete Regeln.
import { tryParse, parse, show, equal, matchInstance, replacesSome, freeVars, occurs, isVar, Not, And, Or, Imp, Iff, Ex, All } from './syntax.js';

export const RULES = {
  PR: { label: 'PR', name: 'Prämisse', basic: true },
  AN: { label: 'AN', name: 'Annahme', basic: true },
  R: { label: 'R', name: 'Wiederholung', basic: true, L: 1 },
  ANDI: { label: '∧I', name: '∧-Einführung', basic: true, L: 2, form: 'A, B ⊢ A ∧ B' },
  ANDE: { label: '∧E', name: '∧-Beseitigung', basic: true, L: 1, form: 'A ∧ B ⊢ A (bzw. B)' },
  ORI: { label: '∨I', name: '∨-Einführung', basic: true, L: 1, form: 'A ⊢ A ∨ B (bzw. B ∨ A)' },
  ORE: { label: '∨E', name: '∨-Beseitigung', basic: true, L: 1, S: 2, form: 'A ∨ B, [A … C], [B … C] ⊢ C' },
  IMPI: { label: '→I', name: '→-Einführung', basic: true, S: 1, form: '[A … B] ⊢ A → B' },
  IMPE: { label: '→E', name: '→-Beseitigung (Modus ponens)', basic: true, L: 2, form: 'A → B, A ⊢ B' },
  IFFI: { label: '↔I', name: '↔-Einführung', basic: true, S: 2, form: '[A … B], [B … A] ⊢ A ↔ B' },
  IFFE: { label: '↔E', name: '↔-Beseitigung', basic: true, L: 2, form: 'A ↔ B, A ⊢ B (bzw. B ⊢ A)' },
  NOTI: { label: '¬I', name: '¬-Einführung', basic: true, S: 1, form: '[A … ⊥] ⊢ ¬A' },
  NOTE: { label: '¬E', name: '¬-Beseitigung', basic: true, L: 2, form: 'A, ¬A ⊢ ⊥' },
  BOTE: { label: 'X', name: 'Ex falso quodlibet', basic: true, L: 1, form: '⊥ ⊢ A' },
  IP: { label: 'IP', name: 'Indirekter Beweis', basic: true, S: 1, form: '[¬A … ⊥] ⊢ A' },
  ALLE: { label: '∀E', name: '∀-Beseitigung', basic: true, L: 1, form: '∀x A(x) ⊢ A(t)' },
  ALLI: { label: '∀I', name: '∀-Einführung', basic: true, L: 1, form: 'A(c) ⊢ ∀x A(x)   (c nicht in offenen Annahmen, nicht in ∀x A(x))' },
  EXI: { label: '∃I', name: '∃-Einführung', basic: true, L: 1, form: 'A(t) ⊢ ∃x A(x)' },
  EXE: { label: '∃E', name: '∃-Beseitigung', basic: true, L: 1, S: 1, form: '∃x A(x), [A(c) … B] ⊢ B   (c neu: nicht in ∃x A(x), B, offenen Annahmen)' },
  EQI: { label: '=I', name: '=-Einführung', basic: true, L: 0, form: '⊢ t = t' },
  EQE: { label: '=E', name: '=-Beseitigung (Leibniz)', basic: true, L: 2, form: 'a = b, A(…a…) ⊢ A(…b…)' },
  DNE: { label: '¬¬E', name: 'Doppelte Negation', basic: false, L: 1, form: '¬¬A ⊢ A' },
  MT: { label: 'MT', name: 'Modus tollens', basic: false, L: 2, form: 'A → B, ¬B ⊢ ¬A' },
  DS: { label: 'DS', name: 'Disjunktiver Syllogismus', basic: false, L: 2, form: 'A ∨ B, ¬A ⊢ B' },
  LEM: { label: 'TND', name: 'Tertium non datur', basic: false, S: 2, form: '[A … B], [¬A … B] ⊢ B' },
  DEM: { label: 'DeM', name: 'De Morgan', basic: false, L: 1, form: '¬(A∨B) ⊣⊢ ¬A∧¬B,  ¬(A∧B) ⊣⊢ ¬A∨¬B' },
  QN: { label: 'QN', name: 'Quantorennegation', basic: false, L: 1, form: '¬∀xA ⊣⊢ ∃x¬A,  ¬∃xA ⊣⊢ ∀x¬A' },
};
export const RULE_ORDER = ['PR', 'AN', 'R', 'ANDI', 'ANDE', 'ORI', 'ORE', 'IMPI', 'IMPE', 'IFFI', 'IFFE', 'NOTI', 'NOTE', 'BOTE', 'IP', 'ALLI', 'ALLE', 'EXI', 'EXE', 'EQI', 'EQE', 'DNE', 'MT', 'DS', 'LEM', 'DEM', 'QN'];

const ALIASES = {
  PR: 'PR', PREM: 'PR', P: 'PR', PRÄMISSE: 'PR', PRAEMISSE: 'PR', PREMISE: 'PR', VOR: 'PR',
  AN: 'AN', ANN: 'AN', A: 'AN', ANNAHME: 'AN', AS: 'AN', ASS: 'AN', HYP: 'AN', ASSUMPTION: 'AN',
  R: 'R', REIT: 'R', WDH: 'R', WIEDERHOLUNG: 'R',
  MP: 'IMPE', MT: 'MT', DS: 'DS', DNE: 'DNE', DN: 'DNE', NOTNOTE: 'DNE', IP: 'IP', RAA: 'IP', IB: 'IP',
  X: 'BOTE', EFQ: 'BOTE', BOTE: 'BOTE', LEM: 'LEM', TND: 'LEM', DEM: 'DEM', DM: 'DEM', QN: 'QN', CQ: 'QN', QV: 'QN',
};
export function normalizeRule(s) {
  if (!s) return null;
  let r = String(s).trim().toUpperCase().replace(/\s+/g, '').replace(/[-_.]/g, (c) => (c === '-' ? '-' : ''));
  if (ALIASES[r]) return ALIASES[r];
  r = r.replace(/¬¬|~~|NOTNOT/g, 'DN').replace(/<->|↔|≡/g, 'IFF').replace(/->|→|⊃|>/g, 'IMP').replace(/[∧&^]|\/\\/g, 'AND').replace(/∨|\\\//g, 'OR')
    .replace(/[¬~]|^-/g, 'NOT').replace(/⊥|#/g, 'BOT').replace(/∀/g, 'ALL').replace(/∃/g, 'EX').replace(/=/g, 'EQ');
  r = r.replace(/^V(?=[IE])/, 'OR').replace(/^K(?=[IE])/, 'AND').replace(/^A(?=[IE]$)/, 'ALL').replace(/^E(?=[IE]$)/, 'EX');
  r = r.replace(/(EINF(ÜHRUNG)?|INTRO|INTR|EIN)$/, 'I').replace(/(BES(EITIGUNG)?|ELIM|BESEIT)$/, 'E').replace(/-/g, '');
  if (r === 'DNE' || r === 'DNE') return 'DNE';
  if (r === 'DNE' || r === 'DNI') return r === 'DNE' ? 'DNE' : null;
  return RULES[r] ? r : (ALIASES[r] || null);
}

// "1, 3-5" -> [{kind:'line', n:1}, {kind:'sub', i:3, j:5}]
export function parseRefs(s) {
  const out = [];
  if (!s || !String(s).trim()) return out;
  for (const part of String(s).split(/[,;\s]+/).filter(Boolean)) {
    const m = /^(\d+)\s*[-–—]\s*(\d+)$/.exec(part);
    if (m) out.push({ kind: 'sub', i: +m[1], j: +m[2] });
    else if (/^\d+$/.test(part)) out.push({ kind: 'line', n: +part });
    else throw new Error(`Unlesbarer Verweis „${part}“ (Beispiel: 1, 3-5)`);
  }
  return out;
}

const S = (f) => show(f);
const perms = (xs) => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));

// Regelprüfungen: (C, ls, ss, ctx) -> null (ok) oder Fehlermeldung
const CHECK = {
  R: (C, [a]) => (equal(a, C) ? null : `R: Zeile muss genau ${S(C)} lauten, ist aber ${S(a)}`),
  ANDI: (C, [a, b]) => (C.t !== 'and' ? '∧I: Ergebnis muss eine Konjunktion sein' : equal(C.a, a) && equal(C.b, b) ? null : `∧I: Aus ${S(a)} und ${S(b)} folgt ${S(And(a, b))}`),
  ANDE: (C, [a]) => (a.t !== 'and' ? `∧E: Zitierte Zeile (${S(a)}) ist keine Konjunktion` : equal(a.a, C) || equal(a.b, C) ? null : `∧E: Aus ${S(a)} folgt nur ${S(a.a)} oder ${S(a.b)}`),
  ORI: (C, [a]) => (C.t !== 'or' ? '∨I: Ergebnis muss eine Disjunktion sein' : equal(C.a, a) || equal(C.b, a) ? null : `∨I: ${S(a)} muss ein Disjunktionsglied von ${S(C)} sein`),
  ORE: (C, [a], [s1, s2]) => {
    if (a.t !== 'or') return `∨E: Zitierte Zeile (${S(a)}) ist keine Disjunktion`;
    if (!equal(s1.ass, a.a)) return `∨E: Erster Teilbeweis muss mit ${S(a.a)} beginnen`;
    if (!equal(s2.ass, a.b)) return `∨E: Zweiter Teilbeweis muss mit ${S(a.b)} beginnen`;
    if (!equal(s1.last, C) || !equal(s2.last, C)) return `∨E: Beide Teilbeweise müssen mit ${S(C)} enden`;
    return null;
  },
  IMPI: (C, [], [s]) => (C.t !== 'imp' ? '→I: Ergebnis muss ein Konditional sein' : !equal(C.a, s.ass) ? `→I: Teilbeweis muss mit dem Antezedens ${S(C.a)} beginnen (beginnt mit ${S(s.ass)})` : !equal(C.b, s.last) ? `→I: Teilbeweis muss mit dem Konsequens ${S(C.b)} enden (endet mit ${S(s.last)})` : null),
  IMPE: (C, [a, b]) => (a.t !== 'imp' ? `→E: Erste zitierte Zeile muss ein Konditional sein` : !equal(a.a, b) ? `→E: Antezedens ${S(a.a)} wird benötigt` : !equal(a.b, C) ? `→E: Aus ${S(a)} folgt ${S(a.b)}` : null),
  IFFI: (C, [], [s1, s2]) => (C.t !== 'iff' ? '↔I: Ergebnis muss ein Bikonditional sein' : equal(s1.ass, C.a) && equal(s1.last, C.b) && equal(s2.ass, C.b) && equal(s2.last, C.a) ? null : `↔I: Benötigt Teilbeweise ${S(C.a)} … ${S(C.b)} und ${S(C.b)} … ${S(C.a)}`),
  IFFE: (C, [a, b]) => (a.t !== 'iff' ? '↔E: Erste zitierte Zeile muss ein Bikonditional sein' : (equal(a.a, b) && equal(a.b, C)) || (equal(a.b, b) && equal(a.a, C)) ? null : `↔E: Aus ${S(a)} und einer Seite folgt die andere Seite`),
  NOTI: (C, [], [s]) => (C.t !== 'not' ? '¬I: Ergebnis muss eine Negation sein' : !equal(s.ass, C.a) ? `¬I: Teilbeweis muss mit ${S(C.a)} beginnen` : s.last.t !== 'bot' ? '¬I: Teilbeweis muss mit ⊥ enden' : null),
  NOTE: (C, [a, b]) => (C.t !== 'bot' ? '¬E: Ergebnis ist ⊥' : equal(b, Not(a)) ? null : `¬E: Benötigt eine Formel und ihre Negation`),
  BOTE: (C, [a]) => (a.t === 'bot' ? null : 'X: Zitierte Zeile muss ⊥ sein'),
  IP: (C, [], [s]) => (!equal(s.ass, Not(C)) ? `IP: Teilbeweis muss mit ${S(Not(C))} beginnen` : s.last.t !== 'bot' ? 'IP: Teilbeweis muss mit ⊥ enden' : null),
  DNE: (C, [a]) => (equal(a, Not(Not(C))) ? null : `¬¬E: Zitierte Zeile muss ${S(Not(Not(C)))} sein`),
  MT: (C, [a, b]) => (a.t !== 'imp' ? 'MT: Erste Zeile muss ein Konditional sein' : equal(b, Not(a.b)) && equal(C, Not(a.a)) ? null : `MT: Aus ${S(a)} und ${S(Not(a.b))} folgt ${S(Not(a.a))}`),
  DS: (C, [a, b]) => (a.t !== 'or' ? 'DS: Erste Zeile muss eine Disjunktion sein' : (equal(b, Not(a.a)) && equal(C, a.b)) || (equal(b, Not(a.b)) && equal(C, a.a)) ? null : 'DS: Aus A ∨ B und ¬A folgt B'),
  LEM: (C, [], [s1, s2]) => (!equal(s2.ass, Not(s1.ass)) ? 'TND: Zweiter Teilbeweis muss mit der Negation der ersten Annahme beginnen' : !equal(s1.last, C) || !equal(s2.last, C) ? `TND: Beide Teilbeweise müssen mit ${S(C)} enden` : null),
  DEM: (C, [a]) => {
    const forms = (x) => {
      const r = [];
      if (x.t === 'not' && x.a.t === 'or') r.push(And(Not(x.a.a), Not(x.a.b)));
      if (x.t === 'not' && x.a.t === 'and') r.push(Or(Not(x.a.a), Not(x.a.b)));
      return r;
    };
    if (forms(a).some((y) => equal(y, C)) || forms(C).some((y) => equal(y, a))) return null;
    return 'DeM: Keine De-Morgan-Umformung';
  },
  QN: (C, [a]) => {
    const forms = (x) => {
      const r = [];
      if (x.t === 'not' && x.a.t === 'all') r.push(Ex(x.a.v, Not(x.a.a)));
      if (x.t === 'not' && x.a.t === 'ex') r.push(All(x.a.v, Not(x.a.a)));
      return r;
    };
    if (forms(a).some((y) => equal(y, C)) || forms(C).some((y) => equal(y, a))) return null;
    return 'QN: Keine Quantorennegation (¬∀xA ⊣⊢ ∃x¬A, ¬∃xA ⊣⊢ ∀x¬A)';
  },
  ALLE: (C, [a]) => {
    if (a.t !== 'all') return `∀E: Zitierte Zeile (${S(a)}) ist keine Allaussage`;
    return matchInstance(a.a, a.v, C).ok ? null : `∀E: ${S(C)} ist keine Instanz von ${S(a)} (alle Vorkommen von ${a.v} müssen durch denselben Term ersetzt werden)`;
  },
  EXI: (C, [a]) => {
    if (C.t !== 'ex') return '∃I: Ergebnis muss eine Existenzaussage sein';
    return matchInstance(C.a, C.v, a).ok ? null : `∃I: ${S(a)} ist keine Instanz von ${S(C)}`;
  },
  ALLI: (C, [a], [], ctx) => {
    if (C.t !== 'all') return '∀I: Ergebnis muss eine Allaussage sein';
    const m = matchInstance(C.a, C.v, a);
    if (!m.ok) return `∀I: ${S(a)} ist keine Instanz von ${S(C)}`;
    if (m.t === undefined) return null;
    if (isVar(m.t)) return `∀I: Ersetzt werden muss ein Name, nicht die Variable ${m.t}`;
    if (occurs(m.t, C)) return `∀I: Der Name ${m.t} darf in ${S(C)} nicht mehr vorkommen`;
    const bad = ctx.open.find((o) => occurs(m.t, o.f));
    if (bad) return `∀I: Der Name ${m.t} kommt in der offenen Annahme/Prämisse in Zeile ${bad.n} vor – er ist nicht beliebig`;
    return null;
  },
  EXE: (C, [a], [s], ctx) => {
    if (a.t !== 'ex') return `∃E: Zitierte Zeile (${S(a)}) ist keine Existenzaussage`;
    const m = matchInstance(a.a, a.v, s.ass);
    if (!m.ok) return `∃E: Teilbeweis muss mit einer Instanz von ${S(a)} beginnen`;
    if (!equal(s.last, C)) return `∃E: Teilbeweis muss mit ${S(C)} enden`;
    if (m.t === undefined) return null;
    if (isVar(m.t)) return `∃E: Instanz muss einen Namen verwenden, nicht die Variable ${m.t}`;
    if (occurs(m.t, a)) return `∃E: Der Name ${m.t} kommt bereits in ${S(a)} vor`;
    if (occurs(m.t, C)) return `∃E: Der Name ${m.t} darf in der Konklusion ${S(C)} nicht vorkommen`;
    const bad = ctx.open.find((o) => occurs(m.t, o.f));
    if (bad) return `∃E: Der Name ${m.t} kommt in der offenen Annahme/Prämisse in Zeile ${bad.n} vor – er muss neu sein`;
    return null;
  },
  EQI: (C) => (C.t === 'eq' && C.l === C.r ? null : '=I: Ergebnis muss die Form t = t haben'),
  EQE: (C, [e, a]) => {
    if (e.t !== 'eq') return '=E: Erste zitierte Zeile muss eine Identität a = b sein';
    if (replacesSome(a, C, e.l, e.r) || replacesSome(a, C, e.r, e.l)) return null;
    return `=E: ${S(C)} entsteht nicht aus ${S(a)} durch Ersetzen von ${e.l} durch ${e.r} (oder umgekehrt)`;
  },
};

// Haupteinstieg. lines: [{depth, text|f, rule, refs}], opt: {premises:[f], goal:f, basicOnly:bool}
export function checkProof(lines, opt = {}) {
  const out = [];
  const stack = [{ id: 0, start: null, parent: null, depth: 0 }];
  const subs = [stack[0]];
  let premisePhase = true;
  const info = [];
  for (let k = 0; k < lines.length; k++) {
    const L = lines[k], n = k + 1, errors = [];
    let f = L.f;
    if (!f) {
      const p = tryParse(L.text ?? '');
      if (p.error) errors.push('Syntax: ' + p.error); else f = p.f;
    }
    if (f && freeVars(f).length) errors.push(`Freie Variable ${freeVars(f).join(', ')} – jede Zeile muss ein Satz sein`);
    const rule = normalizeRule(L.rule);
    const d = Math.max(0, L.depth | 0);
    if (!rule) errors.push(L.rule ? `Unbekannte Regel „${L.rule}“` : 'Regel fehlt');
    // Struktur
    if (rule === 'AN') {
      if (d < 1) errors.push('Eine Annahme eröffnet einen Teilbeweis und muss eingerückt sein');
      if (d > stack.length) errors.push('Ein Teilbeweis kann nur eine Ebene tiefer beginnen');
      const dd = Math.max(1, Math.min(d, stack.length));
      while (stack.length > dd) stack.pop();
      const sp = { id: subs.length, start: n, parent: stack[stack.length - 1], depth: dd, f };
      subs.push(sp); stack.push(sp);
      premisePhase = false;
    } else {
      if (d > stack.length - 1) errors.push('Neue Einrückungsebene nur mit einer Annahme (AN)');
      while (stack.length - 1 > Math.min(d, stack.length - 1)) stack.pop();
      if (rule === 'PR') {
        if (d !== 0) errors.push('Prämissen stehen auf der Hauptebene');
        if (!premisePhase) errors.push('Prämissen müssen am Anfang des Beweises stehen');
        if (f && opt.premises && !opt.premises.some((p) => equal(p, f))) errors.push(`${S(f)} ist keine Prämisse dieser Aufgabe`);
      } else premisePhase = false;
    }
    const cur = stack[stack.length - 1];
    cur.last = n;
    for (const s of stack) s.lastAny = n;
    info[n] = { f, sub: cur, stack: stack.slice(), rule, depth: cur.depth };
    // Regel
    if (rule && rule !== 'PR' && rule !== 'AN') {
      if (opt.basicOnly && !RULES[rule].basic) errors.push(`${RULES[rule].label} ist eine abgeleitete Regel – in dieser Aufgabe nur Grundregeln`);
      let refs = [];
      try { refs = parseRefs(L.refs); } catch (e) { errors.push(e.message); }
      const spec = RULES[rule], needL = spec.L || 0, needS = spec.S || 0;
      const ls = [], ss = [];
      for (const r of refs) {
        if (r.kind === 'line') {
          if (r.n >= n || r.n < 1) { errors.push(`Zeile ${r.n} liegt nicht vor Zeile ${n}`); continue; }
          const I = info[r.n];
          if (!stack.includes(I.sub)) { errors.push(`Zeile ${r.n} ist nicht mehr zugänglich (liegt in einem geschlossenen Teilbeweis)`); continue; }
          if (!I.f) { errors.push(`Zeile ${r.n} enthält keine gültige Formel`); continue; }
          ls.push(I.f);
        } else {
          const sp = subs.find((s) => s.start === r.i);
          if (!sp) { errors.push(`Zeile ${r.i} beginnt keinen Teilbeweis`); continue; }
          if (stack.includes(sp)) { errors.push(`Teilbeweis ${r.i}–${r.j} ist noch offen – zuerst ausrücken`); continue; }
          if (!stack.includes(sp.parent)) { errors.push(`Teilbeweis ${r.i}–${r.j} ist nicht zugänglich`); continue; }
          if (sp.lastAny !== r.j || sp.last !== r.j) { errors.push(`Teilbeweis ab Zeile ${r.i} endet in Zeile ${sp.lastAny}, nicht ${r.j}`); continue; }
          const a = info[r.i].f, b = info[r.j].f;
          if (!a || !b) { errors.push(`Teilbeweis ${r.i}–${r.j} enthält ungültige Formeln`); continue; }
          ss.push({ ass: a, last: b });
        }
      }
      if (!errors.length) {
        if (ls.length !== needL || ss.length !== needS) {
          const want = [needL ? `${needL} Zeile${needL > 1 ? 'n' : ''}` : '', needS ? `${needS} Teilbeweis${needS > 1 ? 'e' : ''} (i-j)` : ''].filter(Boolean).join(' und ') || 'keine Verweise';
          errors.push(`${spec.label} braucht ${want}`);
        } else if (f) {
          const open = [];
          for (const s of stack) {
            if (s.start) open.push({ n: s.start, f: info[s.start].f });
          }
          for (let m = 1; m <= n; m++) if (info[m].rule === 'PR' && info[m].f) open.push({ n: m, f: info[m].f });
          const ctx = { open: open.filter((o) => o.f) };
          let first = null, ok = false;
          for (const pl of perms(ls)) {
            for (const ps of perms(ss)) {
              const e = CHECK[rule](f, pl, ps, ctx);
              if (e === null) { ok = true; break; }
              if (first === null) first = e;
            }
            if (ok) break;
          }
          if (!ok) errors.push(first);
        }
      }
    } else if (rule && L.refs && String(L.refs).trim()) {
      errors.push(`${RULES[rule].label} hat keine Verweise`);
    }
    const openLines = [];
    for (let m = 1; m <= n; m++) if (info[m].rule === 'PR') openLines.push(m);
    for (const s of stack) if (s.start) openLines.push(s.start);
    out.push({ n, f, rule, depth: cur.depth, errors, ok: errors.length === 0, openLines });
  }
  const allOk = out.length > 0 && out.every((l) => l.ok);
  const last = out[out.length - 1];
  const premisesUsed = out.filter((l) => l.rule === 'PR' && l.f).map((l) => l.f);
  let complete = false, message = '';
  if (!out.length) message = 'Noch keine Zeilen';
  else if (!allOk) message = `${out.filter((l) => !l.ok).length} fehlerhafte Zeile(n)`;
  else if (last.depth !== 0) message = 'Der Beweis endet in einem offenen Teilbeweis – letzte Zeile muss auf der Hauptebene stehen';
  else if (opt.goal && !equal(last.f, opt.goal)) message = `Alle Zeilen korrekt – aber das Ziel ${S(opt.goal)} ist noch nicht erreicht`;
  else { complete = true; message = `Beweis vollständig: ${premisesUsed.map(S).join(', ')} ⊢ ${S(last.f)}`; }
  return { lines: out, ok: allOk, complete, message };
}

// Textformat: eine Zeile pro Beweisschritt: "| | Formel : Regel Verweise" – Anzahl der | = Tiefe.
export function parseProofText(txt) {
  const rows = [];
  for (const raw of String(txt).split(/\n/)) {
    if (!raw.trim() || raw.trim().startsWith('//')) continue;
    const m = /^\s*((?:\|\s*)*)(.*)$/.exec(raw);
    const depth = (m[1].match(/\|/g) || []).length;
    let rest = m[2].replace(/^\d+[.)]\s+/, '');
    const c = rest.lastIndexOf(':');
    let text = rest, rule = '', refs = '';
    if (c >= 0) {
      text = rest.slice(0, c).trim();
      const rr = rest.slice(c + 1).trim();
      const mm = /^(\S+)\s*(.*)$/.exec(rr);
      if (mm) { rule = mm[1]; refs = mm[2].trim(); }
    }
    rows.push({ depth, text, rule, refs });
  }
  return rows;
}
export function proofToText(rows) {
  return rows.map((r) => '| '.repeat(r.depth) + `${r.text} : ${RULES[normalizeRule(r.rule)]?.label ?? r.rule}${r.refs ? ' ' + r.refs : ''}`).join('\n');
}

export function checkProofText(txt, opt) { return checkProof(parseProofText(txt), opt); }
export const parseGoal = (s) => parse(s);
void Iff; void Imp;
