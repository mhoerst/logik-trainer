// Aussagenlogik: Auswertung, Wahrheitstafeln, Normalformen, Erfüllbarkeit (DPLL), Folgerung.
import { atomsOf, show, Not, And, Or, Imp, Bot, Top, P } from './syntax.js';

export function evalProp(f, v) {
  switch (f.t) {
    case 'pred': if (!(f.p in v)) throw new Error('Keine Belegung für ' + f.p); return !!v[f.p];
    case 'bot': return false;
    case 'top': return true;
    case 'not': return !evalProp(f.a, v);
    case 'and': return evalProp(f.a, v) && evalProp(f.b, v);
    case 'or': return evalProp(f.a, v) || evalProp(f.b, v);
    case 'imp': return !evalProp(f.a, v) || evalProp(f.b, v);
    case 'iff': return evalProp(f.a, v) === evalProp(f.b, v);
    default: throw new Error('Nicht aussagenlogisch: ' + f.t);
  }
}

export function atomsOfAll(fs) {
  const s = new Set();
  fs.forEach((f) => atomsOf(f).forEach((a) => s.add(a)));
  return [...s].sort();
}

// Alle Belegungen in Lehrbuchreihenfolge (erste Zeile: alles wahr).
export function* valuations(atoms) {
  const n = atoms.length;
  for (let k = 0; k < 1 << n; k++) {
    const v = {};
    atoms.forEach((a, i) => { v[a] = !((k >> (n - 1 - i)) & 1); });
    yield v;
  }
}

// Teilformeln in Auswertungsreihenfolge (für Spalten einer ausführlichen Wahrheitstafel).
export function subformulas(f) {
  const seen = new Map();
  const rec = (g) => {
    if (g.a) rec(g.a);
    if (g.b) rec(g.b);
    if (g.t !== 'pred' && g.t !== 'bot' && g.t !== 'top') { const k = show(g); if (!seen.has(k)) seen.set(k, g); }
  };
  rec(f);
  return [...seen.values()];
}

export function truthTable(fs, opt = {}) {
  const list = Array.isArray(fs) ? fs : [fs];
  const atoms = atomsOfAll(list);
  if (atoms.length > 10) throw new Error('Mehr als 10 Satzbuchstaben – Tafel wäre zu groß');
  const cols = opt.subformulas && list.length === 1 ? subformulas(list[0]) : list;
  const rows = [];
  for (const v of valuations(atoms)) rows.push({ v, vals: cols.map((c) => evalProp(c, v)) });
  return { atoms, cols, rows };
}

export function classify(f) {
  const atoms = atomsOf(f);
  let t = 0, n = 0;
  for (const v of valuations(atoms)) { n++; if (evalProp(f, v)) t++; }
  return t === n ? 'tautologie' : t === 0 ? 'kontradiktion' : 'kontingent';
}
export const isTautology = (f) => classify(f) === 'tautologie';
export const isSatisfiable = (f) => classify(f) !== 'kontradiktion';

export function equivalentProp(f, g) {
  const atoms = atomsOfAll([f, g]);
  for (const v of valuations(atoms)) if (evalProp(f, v) !== evalProp(g, v)) return { ok: false, v };
  return { ok: true };
}

// Prämissen ⊨ Konklusion? Liefert Gegenbelegung, falls nicht.
export function entails(prem, concl) {
  const atoms = atomsOfAll([...prem, concl]);
  for (const v of valuations(atoms)) {
    if (prem.every((p) => evalProp(p, v)) && !evalProp(concl, v)) return { valid: false, v };
  }
  return { valid: true };
}

// ---------- Normalformen ----------
export function elimIff(f) {
  switch (f.t) {
    case 'pred': case 'bot': case 'top': return f;
    case 'not': return Not(elimIff(f.a));
    case 'iff': { const a = elimIff(f.a), b = elimIff(f.b); return And(Or(Not(a), b), Or(Not(b), a)); }
    case 'imp': return Or(Not(elimIff(f.a)), elimIff(f.b));
    default: return { t: f.t, a: elimIff(f.a), b: elimIff(f.b) };
  }
}
export function nnf(f) {
  const g = elimIff(f);
  const pos = (h) => {
    switch (h.t) {
      case 'not': return neg(h.a);
      case 'and': case 'or': return { t: h.t, a: pos(h.a), b: pos(h.b) };
      default: return h;
    }
  };
  const neg = (h) => {
    switch (h.t) {
      case 'pred': return Not(h);
      case 'bot': return Top;
      case 'top': return Bot;
      case 'not': return pos(h.a);
      case 'and': return Or(neg(h.a), neg(h.b));
      case 'or': return And(neg(h.a), neg(h.b));
      default: throw new Error(h.t);
    }
  };
  return pos(g);
}
// Klauselform: Array von Klauseln, Klausel = Array von Literalen {p, neg}
const lit = (h) => (h.t === 'not' ? { p: h.a.p, neg: true } : { p: h.p, neg: false });
function simplifyClauses(cs) {
  // Tautologische Klauseln weg, doppelte Literale weg, Subsumption
  const norm = [];
  for (const c of cs) {
    const m = new Map();
    let taut = false;
    for (const l of c) {
      const k = l.p;
      if (m.has(k) && m.get(k) !== l.neg) taut = true;
      m.set(k, l.neg);
    }
    if (taut) continue;
    const cl = [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([p, neg]) => ({ p, neg }));
    norm.push(cl);
  }
  const key = (c) => c.map((l) => (l.neg ? '¬' : '') + l.p).join(',');
  const uniq = [...new Map(norm.map((c) => [key(c), c])).values()];
  return uniq.filter((c, i) => !uniq.some((d, j) => j !== i && d.length < c.length && d.every((l) => c.some((m) => m.p === l.p && m.neg === l.neg))));
}
// KNF als Klauselmenge (über Distribution, mit Vereinfachung). Konstanten ⊤/⊥ werden vorab eliminiert.
export function cnfClauses(f) {
  const rec = (h) => {
    switch (h.t) {
      case 'top': return [];
      case 'bot': return [[]];
      case 'pred': case 'not': return [[lit(h)]];
      case 'and': return [...rec(h.a), ...rec(h.b)];
      case 'or': {
        const A = rec(h.a), B = rec(h.b), out = [];
        for (const x of A) for (const y of B) out.push([...x, ...y]);
        return out;
      }
      default: throw new Error(h.t);
    }
  };
  return simplifyClauses(rec(nnf(f)));
}
export function dnfTerms(f) {
  // DNF von f = Negation der KNF von ¬f
  return cnfClauses(Not(f)).map((c) => c.map((l) => ({ p: l.p, neg: !l.neg })));
}
const litF = (l) => (l.neg ? Not(P(l.p)) : P(l.p));
const fold = (xs, op, empty) => (xs.length ? xs.reduce((a, b) => op(a, b)) : empty);
export const clausesToCNF = (cs) => fold(cs.map((c) => fold(c.map(litF), Or, Bot)), And, Top);
export const termsToDNF = (ts) => fold(ts.map((c) => fold(c.map(litF), And, Top)), Or, Bot);
export const toCNF = (f) => clausesToCNF(cnfClauses(f));
export const toDNF = (f) => termsToDNF(dnfTerms(f));

// Kanonische (vollständige) Normalformen aus der Wahrheitstafel
export function canonicalDNF(f) {
  const atoms = atomsOf(f), ts = [];
  for (const v of valuations(atoms)) if (evalProp(f, v)) ts.push(atoms.map((p) => ({ p, neg: !v[p] })));
  return termsToDNF(ts);
}
export function canonicalCNF(f) {
  const atoms = atomsOf(f), cs = [];
  for (const v of valuations(atoms)) if (!evalProp(f, v)) cs.push(atoms.map((p) => ({ p, neg: v[p] })));
  return clausesToCNF(cs);
}

// Formprüfungen
const isLit = (h) => h.t === 'pred' || (h.t === 'not' && h.a.t === 'pred');
const flat = (h, op) => (h.t === op ? [...flat(h.a, op), ...flat(h.b, op)] : [h]);
export const isNNF = (h) => (h.t === 'and' || h.t === 'or' ? isNNF(h.a) && isNNF(h.b) : isLit(h) || h.t === 'top' || h.t === 'bot');
export const isCNF = (h) => flat(h, 'and').every((c) => flat(c, 'or').every((l) => isLit(l) || l.t === 'bot' || l.t === 'top'));
export const isDNF = (h) => flat(h, 'or').every((c) => flat(c, 'and').every((l) => isLit(l) || l.t === 'bot' || l.t === 'top'));

// ---------- DPLL mit Protokoll ----------
export function dpll(f) {
  const clauses = cnfClauses(f).map((c) => c.map((l) => ({ ...l })));
  const log = [];
  const solve = (cs, asg, depth) => {
    cs = cs.map((c) => c.slice());
    let changed = true;
    while (changed) {
      changed = false;
      if (cs.some((c) => c.length === 0)) { log.push({ depth, msg: 'Leere Klausel – Widerspruch, zurück' }); return null; }
      if (!cs.length) return asg;
      const unit = cs.find((c) => c.length === 1);
      if (unit) {
        const l = unit[0];
        log.push({ depth, msg: `Einheitsklausel: ${l.neg ? '¬' : ''}${l.p} ⇒ ${l.p} = ${l.neg ? 'F' : 'W'}` });
        asg = { ...asg, [l.p]: !l.neg };
        cs = assign(cs, l.p, !l.neg); changed = true; continue;
      }
      const all = new Map();
      cs.forEach((c) => c.forEach((l) => { const s = all.get(l.p) || new Set(); s.add(l.neg); all.set(l.p, s); }));
      for (const [p, s] of all) if (s.size === 1) {
        const val = !s.has(true);
        log.push({ depth, msg: `Reines Literal: ${val ? '' : '¬'}${p} ⇒ ${p} = ${val ? 'W' : 'F'}` });
        asg = { ...asg, [p]: val }; cs = assign(cs, p, val); changed = true; break;
      }
    }
    if (!cs.length) return asg;
    if (cs.some((c) => c.length === 0)) { log.push({ depth, msg: 'Leere Klausel – Widerspruch, zurück' }); return null; }
    const p = cs[0][0].p;
    for (const val of [true, false]) {
      log.push({ depth, msg: `Fallunterscheidung: ${p} = ${val ? 'W' : 'F'}` });
      const r = solve(assign(cs, p, val), { ...asg, [p]: val }, depth + 1);
      if (r) return r;
    }
    return null;
  };
  const res = solve(clauses, {}, 0);
  if (res) for (const a of atomsOf(f)) if (!(a in res)) res[a] = true;
  return { sat: !!res, model: res, log, clauses };
}
function assign(cs, p, val) {
  return cs.filter((c) => !c.some((l) => l.p === p && l.neg !== val)).map((c) => c.filter((l) => l.p !== p));
}

// Nur mit Shefferstrich (NAND): A↑B := ¬(A∧B)
export function toNand(f) {
  const nand = (a, b) => ({ t: 'nand', a, b });
  const rec = (h) => {
    switch (h.t) {
      case 'pred': return h;
      case 'not': { const a = rec(h.a); return nand(a, a); }
      case 'and': { const x = nand(rec(h.a), rec(h.b)); return nand(x, x); }
      case 'or': { const a = rec(h.a), b = rec(h.b); return nand(nand(a, a), nand(b, b)); }
      case 'imp': { const a = rec(h.a), b = rec(h.b); return nand(a, nand(b, b)); }
      case 'iff': return rec(And(Imp(h.a, h.b), Imp(h.b, h.a)));
      case 'top': { const x = P('P'); return nand(x, nand(x, x)); }
      case 'bot': { const x = P('P'); const t = nand(x, nand(x, x)); return nand(t, t); }
      default: throw new Error(h.t);
    }
  };
  return rec(f);
}
export function showNand(h) {
  if (h.t === 'pred') return h.p;
  const s = (x) => (x.t === 'pred' ? x.p : '(' + showNand(x) + ')');
  return s(h.a) + ' ↑ ' + s(h.b);
}
export function evalNand(h, v) { return h.t === 'pred' ? !!v[h.p] : !(evalNand(h.a, v) && evalNand(h.b, v)); }
