// Syntax: Parser, Ausgabe, Gleichheit (bis auf gebundene Umbenennung), Substitution.
// Formeln (AST):
//   {t:'pred', p:'F', args:['a','x']}   (Satzbuchstabe = Prädikat ohne Argumente)
//   {t:'eq', l:'a', r:'b'}  {t:'bot'} {t:'top'} {t:'not', a}
//   {t:'and'|'or'|'imp'|'iff', a, b}  {t:'all'|'ex', v:'x', a}
// Terme sind Namen: u–z (mit Ziffern) sind Variablen, alle anderen Kleinbuchstaben Individuenkonstanten.

export const isVar = (n) => /^[u-z]\d*$/.test(n);

export class ParseError extends Error {
  constructor(msg, pos) { super(msg); this.pos = pos; }
}

const SYM = [
  ['<->', 'iff'], ['<=>', 'iff'], ['<>', 'iff'], ['↔', 'iff'], ['≡', 'iff'], ['⇔', 'iff'],
  ['->', 'imp'], ['=>', 'imp'], ['→', 'imp'], ['⊃', 'imp'], ['⇒', 'imp'], ['>', 'imp'],
  ['/\\', 'and'], ['∧', 'and'], ['&', 'and'], ['^', 'and'], ['·', 'and'],
  ['\\/', 'or'], ['∨', 'or'], ['|', 'or'],
  ['_|_', 'bot'], ['⊥', 'bot'], ['#', 'bot'], ['⊤', 'top'],
  ['!=', 'neq'], ['≠', 'neq'], ['=', 'eq'],
  ['¬', 'not'], ['~', 'not'], ['!', 'not'], ['-', 'not'], ['∼', 'not'],
  ['∀', 'all'], ['∃', 'ex'], ['⋀', 'all'], ['⋁', 'ex'],
  ['(', '('], [')', ')'], ['[', '('], [']', ')'], ['{', '('], ['}', ')'], [',', ','],
];
const KEYWORDS = { forall: 'all', all: 'all', exists: 'ex', ex: 'ex', some: 'ex', not: 'not', and: 'and', or: 'or', implies: 'imp', iff: 'iff' };

export function tokenize(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const kw = /^[a-z]{2,}/.exec(s.slice(i));
    if (kw && KEYWORDS[kw[0]] && !(i > 0 && /[A-Za-z0-9]/.test(s[i - 1]))) {
      out.push({ k: KEYWORDS[kw[0]], pos: i }); i += kw[0].length; continue;
    }
    let m = null;
    for (const [sym, k] of SYM) if (s.startsWith(sym, i)) { m = [sym, k]; break; }
    if (m) { out.push({ k: m[1], pos: i }); i += m[0].length; continue; }
    const q = /^([AE])([u-z][0-9]*)/.exec(s.slice(i));
    if (q) { out.push({ k: q[1] === 'A' ? 'all' : 'ex', pos: i }); out.push({ k: 'T', v: q[2], pos: i + 1 }); i += q[0].length; continue; }
    const up = /^[A-Z\u0391-\u03A9][0-9]*/.exec(s.slice(i));
    if (up) { out.push({ k: 'P', v: up[0], pos: i }); i += up[0].length; continue; }
    const lo = /^[a-z][0-9]*/.exec(s.slice(i));
    if (lo) { out.push({ k: 'T', v: lo[0], pos: i }); i += lo[0].length; continue; }
    throw new ParseError(`Unerwartetes Zeichen „${c}“`, i);
  }
  out.push({ k: 'EOF', pos: s.length });
  return out;
}

export function parse(src) {
  if (typeof src !== 'string') throw new ParseError('Keine Formel', 0);
  const toks = tokenize(src);
  if (toks.length === 1) throw new ParseError('Leere Formel', 0);
  let p = 0;
  const peek = (o = 0) => toks[p + o];
  const eat = (k) => {
    const t = toks[p];
    if (t.k !== k) throw new ParseError(`Erwartet ${k === ')' ? '„)“' : k}, gefunden ${t.k === 'EOF' ? 'Formelende' : '„' + src.slice(t.pos, t.pos + 1) + '“'}`, t.pos);
    p++; return t;
  };
  function iff() {
    let a = imp();
    while (peek().k === 'iff') { p++; a = { t: 'iff', a, b: imp() }; }
    return a;
  }
  function imp() {
    const a = or();
    if (peek().k === 'imp') { p++; return { t: 'imp', a, b: imp() }; }
    return a;
  }
  function or() {
    let a = and();
    while (peek().k === 'or') { p++; a = { t: 'or', a, b: and() }; }
    return a;
  }
  function and() {
    let a = unary();
    while (peek().k === 'and') { p++; a = { t: 'and', a, b: unary() }; }
    return a;
  }
  function quantVar() {
    const t = peek();
    if (t.k !== 'T' || !isVar(t.v)) throw new ParseError('Nach einem Quantor muss eine Variable (u–z) stehen', t.pos);
    p++; return t.v;
  }
  function unary() {
    const t = peek();
    if (t.k === 'not') { p++; return { t: 'not', a: unary() }; }
    if (t.k === 'all' || t.k === 'ex') { p++; const v = quantVar(); return { t: t.k, v, a: unary() }; }
    // (∀x) als Quantorpräfix
    if (t.k === '(' && (peek(1).k === 'all' || peek(1).k === 'ex') && peek(2).k === 'T' && peek(3).k === ')') {
      const q = peek(1).k; p += 2; const v = quantVar(); eat(')');
      return { t: q, v, a: unary() };
    }
    return atomic();
  }
  function term() {
    const t = peek();
    if (t.k !== 'T') throw new ParseError('Term erwartet', t.pos);
    p++; return t.v;
  }
  function atomic() {
    const t = peek();
    if (t.k === 'bot') { p++; return { t: 'bot' }; }
    if (t.k === 'top') { p++; return { t: 'top' }; }
    if (t.k === '(') { p++; const f = iff(); eat(')'); return f; }
    if (t.k === 'P') {
      p++;
      const args = [];
      if (peek().k === '(' && peek(1).k === 'T' && (peek(2).k === ',' || peek(2).k === ')')) {
        p++;
        args.push(term());
        while (peek().k === ',') { p++; args.push(term()); }
        eat(')');
      } else {
        while (peek().k === 'T') args.push(term());
      }
      return { t: 'pred', p: t.v, args };
    }
    if (t.k === 'T') {
      const l = term();
      const op = peek();
      if (op.k === 'eq') { p++; return { t: 'eq', l, r: term() }; }
      if (op.k === 'neq') { p++; return { t: 'not', a: { t: 'eq', l, r: term() } }; }
      throw new ParseError(`Ein Term („${l}“) allein ist keine Formel – Prädikate werden großgeschrieben`, t.pos);
    }
    if (t.k === 'EOF') throw new ParseError('Formel endet zu früh', t.pos);
    throw new ParseError(`Unerwartetes Symbol „${src.slice(t.pos, t.pos + 1)}“`, t.pos);
  }
  const f = iff();
  if (peek().k !== 'EOF') throw new ParseError(`Überzähliges „${src.slice(peek().pos, peek().pos + 1)}“ – fehlt ein Junktor oder eine Klammer?`, peek().pos);
  checkArity(f);
  return f;
}

export function tryParse(src) {
  try { return { f: parse(src) }; } catch (e) { return { error: e.message, pos: e.pos }; }
}

function checkArity(f) {
  const ar = {};
  walk(f, (g) => {
    if (g.t === 'pred') {
      if (g.p in ar && ar[g.p] !== g.args.length) throw new ParseError(`Prädikat ${g.p} mit unterschiedlicher Stellenzahl (${ar[g.p]} und ${g.args.length})`, 0);
      ar[g.p] = g.args.length;
    }
  });
}

export function walk(f, fn) {
  fn(f);
  if (f.a) walk(f.a, fn);
  if (f.b) walk(f.b, fn);
}

// ---------- Ausgabe ----------
const OP = { and: '∧', or: '∨', imp: '→', iff: '↔' };
const ASCII = { and: '&', or: 'v', imp: '->', iff: '<->' };
const PREC = { iff: 1, imp: 2, or: 3, and: 4 };
const termStr = (args) => (args.every((a) => a.length === 1) ? args.join('') : '(' + args.join(',') + ')');

export function show(f, opt = {}) {
  const sp = opt.compact ? '' : ' ';
  const rec = (g, ctx) => {
    switch (g.t) {
      case 'pred': return g.p + termStr(g.args);
      case 'eq': { const s = g.l + sp + '=' + sp + g.r; return ctx === 'u' ? '(' + s + ')' : s; }
      case 'bot': return '⊥';
      case 'top': return '⊤';
      case 'not':
        if (g.a.t === 'eq') { const s = g.a.l + sp + '≠' + sp + g.a.r; return ctx === 'u' ? '(' + s + ')' : s; }
        return '¬' + rec(g.a, 'u');
      case 'all': case 'ex':
        return (g.t === 'all' ? '∀' : '∃') + g.v + rec(g.a, 'u');
      default: {
        let l = rec(g.a, 'b'), r = rec(g.b, 'b');
        const isBin = (h) => h.t in PREC;
        if (isBin(g.a) && !((g.t === 'and' || g.t === 'or') && g.a.t === g.t)) l = '(' + l + ')';
        if (isBin(g.b)) r = '(' + r + ')';
        const s = l + sp + OP[g.t] + sp + r;
        return ctx === 'u' ? '(' + s + ')' : s;
      }
    }
  };
  return rec(f, 'top');
}

// ---------- Gleichheit bis auf Umbenennung gebundener Variablen ----------
function termEq(s, t, ea, eb) {
  const i = ea.lastIndexOf(s), j = eb.lastIndexOf(t);
  if (i < 0 && j < 0) return s === t;
  if (i < 0 || j < 0) return false;
  return ea.length - i === eb.length - j;
}
export function equal(a, b, ea = [], eb = []) {
  if (a.t !== b.t) return false;
  switch (a.t) {
    case 'pred':
      return a.p === b.p && a.args.length === b.args.length && a.args.every((x, k) => termEq(x, b.args[k], ea, eb));
    case 'eq': return termEq(a.l, b.l, ea, eb) && termEq(a.r, b.r, ea, eb);
    case 'bot': case 'top': return true;
    case 'not': return equal(a.a, b.a, ea, eb);
    case 'all': case 'ex': return equal(a.a, b.a, [...ea, a.v], [...eb, b.v]);
    default: return equal(a.a, b.a, ea, eb) && equal(a.b, b.b, ea, eb);
  }
}

// ---------- Variablen, Namen ----------
export function freeTerms(f, bound = [], out = new Set()) {
  const add = (x) => { if (!bound.includes(x)) out.add(x); };
  switch (f.t) {
    case 'pred': f.args.forEach(add); break;
    case 'eq': add(f.l); add(f.r); break;
    case 'all': case 'ex': freeTerms(f.a, [...bound, f.v], out); break;
    default: if (f.a) freeTerms(f.a, bound, out); if (f.b) freeTerms(f.b, bound, out);
  }
  return out;
}
export const freeVars = (f) => [...freeTerms(f)].filter(isVar);
export const names = (f) => [...freeTerms(f)].filter((x) => !isVar(x));
export const isSentence = (f) => freeVars(f).length === 0;
export const occurs = (name, f) => freeTerms(f).has(name);

export function signature(f, sig = { preds: {}, names: new Set() }) {
  walk(f, (g) => { if (g.t === 'pred') sig.preds[g.p] = g.args.length; });
  for (const n of freeTerms(f)) sig.names.add(n);
  return sig;
}

// Ersetzt freie Vorkommen von x durch t.
export function subst(f, x, t) {
  const r = (n) => (n === x ? t : n);
  switch (f.t) {
    case 'pred': return { t: 'pred', p: f.p, args: f.args.map(r) };
    case 'eq': return { t: 'eq', l: r(f.l), r: r(f.r) };
    case 'bot': case 'top': return f;
    case 'not': return { t: 'not', a: subst(f.a, x, t) };
    case 'all': case 'ex':
      if (f.v === x) return f;
      return { t: f.t, v: f.v, a: subst(f.a, x, t) };
    default: return { t: f.t, a: subst(f.a, x, t), b: subst(f.b, x, t) };
  }
}

// Ist target = body[t/x] für einen (eindeutigen) Term t? Liefert {ok, t} (t undefiniert, falls x nicht frei vorkommt).
// Achtet darauf, dass t an der Ersetzungsstelle frei bleibt (keine Variablenbindung).
export function matchInstance(body, x, target) {
  let t;
  const rec = (a, b, ea, eb) => {
    const te = (s, u) => {
      if (s === x && !ea.includes(x)) {
        if (eb.includes(u)) return false;
        if (t === undefined) { t = u; return true; }
        return t === u;
      }
      return termEq(s, u, ea, eb);
    };
    if (a.t !== b.t) return false;
    switch (a.t) {
      case 'pred': return a.p === b.p && a.args.length === b.args.length && a.args.every((s, k) => te(s, b.args[k]));
      case 'eq': return te(a.l, b.l) && te(a.r, b.r);
      case 'bot': case 'top': return true;
      case 'not': return rec(a.a, b.a, ea, eb);
      case 'all': case 'ex': return rec(a.a, b.a, [...ea, a.v], [...eb, b.v]);
      default: return rec(a.a, b.a, ea, eb) && rec(a.b, b.b, ea, eb);
    }
  };
  const ok = rec(body, target, [], []);
  return { ok, t };
}

// Entsteht b aus a, indem einige (freie) Vorkommen von s durch u ersetzt werden?
export function replacesSome(a, b, s, u) {
  const rec = (a, b, ea, eb) => {
    const te = (p, q) => termEq(p, q, ea, eb) || (p === s && q === u && !ea.includes(p) && !eb.includes(q));
    if (a.t !== b.t) return false;
    switch (a.t) {
      case 'pred': return a.p === b.p && a.args.length === b.args.length && a.args.every((p, k) => te(p, b.args[k]));
      case 'eq': return te(a.l, b.l) && te(a.r, b.r);
      case 'bot': case 'top': return true;
      case 'not': return rec(a.a, b.a, ea, eb);
      case 'all': case 'ex': return rec(a.a, b.a, [...ea, a.v], [...eb, b.v]);
      default: return rec(a.a, b.a, ea, eb) && rec(a.b, b.b, ea, eb);
    }
  };
  return rec(a, b, [], []);
}

// Hilfskonstruktoren
export const P = (p, ...args) => ({ t: 'pred', p, args });
export const Not = (a) => ({ t: 'not', a });
export const And = (a, b) => ({ t: 'and', a, b });
export const Or = (a, b) => ({ t: 'or', a, b });
export const Imp = (a, b) => ({ t: 'imp', a, b });
export const Iff = (a, b) => ({ t: 'iff', a, b });
export const Bot = { t: 'bot' };
export const Top = { t: 'top' };
export const All = (v, a) => ({ t: 'all', v, a });
export const Ex = (v, a) => ({ t: 'ex', v, a });

export const isPropositional = (f) => {
  let ok = true;
  walk(f, (g) => { if (g.t === 'all' || g.t === 'ex' || g.t === 'eq' || (g.t === 'pred' && g.args.length)) ok = false; });
  return ok;
};
export const atomsOf = (f) => {
  const s = new Set();
  walk(f, (g) => { if (g.t === 'pred' && !g.args.length) s.add(g.p); });
  return [...s].sort();
};
