// Prädikatenlogik: endliche Modelle, Auswertung, Gegenmodellsuche.
import { signature, show } from './syntax.js';

// Modell: { n, names: {a: 0, ...}, preds: {F: Set('0'), R: Set('0,1'), P: true/false für 0-stellige} }
export function evalFol(f, M, env = {}) {
  const den = (t) => {
    if (t in env) return env[t];
    if (t in M.names) return M.names[t];
    throw new Error(`Name „${t}“ hat im Modell keinen Wert`);
  };
  switch (f.t) {
    case 'pred': {
      const ext = M.preds[f.p];
      if (ext === undefined) throw new Error(`Prädikat ${f.p} ist im Modell nicht interpretiert`);
      if (!f.args.length) return ext === true || (ext instanceof Set && ext.has(''));
      return ext.has(f.args.map(den).join(','));
    }
    case 'eq': return den(f.l) === den(f.r);
    case 'bot': return false;
    case 'top': return true;
    case 'not': return !evalFol(f.a, M, env);
    case 'and': return evalFol(f.a, M, env) && evalFol(f.b, M, env);
    case 'or': return evalFol(f.a, M, env) || evalFol(f.b, M, env);
    case 'imp': return !evalFol(f.a, M, env) || evalFol(f.b, M, env);
    case 'iff': return evalFol(f.a, M, env) === evalFol(f.b, M, env);
    case 'all': for (let d = 0; d < M.n; d++) if (!evalFol(f.a, M, { ...env, [f.v]: d })) return false; return true;
    case 'ex': for (let d = 0; d < M.n; d++) if (evalFol(f.a, M, { ...env, [f.v]: d })) return true; return false;
    default: throw new Error(f.t);
  }
}

export function sigOf(fs) {
  const sig = { preds: {}, names: new Set() };
  fs.forEach((f) => signature(f, sig));
  return { preds: sig.preds, names: [...sig.names].sort() };
}

function tuples(n, k) {
  const out = [];
  const rec = (pre) => { if (pre.length === k) { out.push(pre.join(',')); return; } for (let d = 0; d < n; d++) rec([...pre, d]); };
  rec([]);
  return out;
}

export function emptyModel(sig, n) {
  const M = { n, names: {}, preds: {} };
  sig.names.forEach((a) => { M.names[a] = 0; });
  for (const [p, k] of Object.entries(sig.preds)) M.preds[p] = k === 0 ? false : new Set();
  return M;
}

// Durchsucht Modelle der Größe 1..maxN nach einem, das test(M) erfüllt.
export function searchModel(sig, test, opt = {}) {
  const maxN = opt.maxN ?? 4, limit = opt.limit ?? 400000;
  let checked = 0;
  for (let n = opt.minN ?? 1; n <= maxN; n++) {
    const predList = Object.entries(sig.preds).map(([p, k]) => ({ p, k, tup: tuples(n, k) }));
    const bits = predList.reduce((s, x) => s + x.tup.length, 0);
    // Namensbelegungen kanonisch (Symmetriebrechung)
    const nameAsg = [];
    const recN = (i, used, cur) => {
      if (i === sig.names.length) { nameAsg.push(cur.slice()); return; }
      for (let d = 0; d <= Math.min(used, n - 1); d++) { cur.push(d); recN(i + 1, Math.max(used, d + 1), cur); cur.pop(); }
    };
    recN(0, 0, []);
    const space = nameAsg.length * 2 ** bits;
    const exhaustive = space <= limit;
    const build = (asg, mask) => {
      const M = { n, names: {}, preds: {} };
      sig.names.forEach((a, i) => { M.names[a] = asg[i]; });
      let b = 0;
      for (const { p, k, tup } of predList) {
        if (k === 0) { M.preds[p] = mask[b++]; continue; }
        const s = new Set();
        for (const t of tup) if (mask[b++]) s.add(t);
        M.preds[p] = s;
      }
      return M;
    };
    if (exhaustive) {
      for (const asg of nameAsg) {
        for (let m = 0; m < 2 ** bits; m++) {
          const mask = []; for (let b = 0; b < bits; b++) mask.push(!!((m >> b) & 1));
          const M = build(asg, mask); checked++;
          if (test(M)) return { found: true, model: M, checked, n };
        }
      }
    } else {
      // Zufallssuche (deterministischer Generator)
      let seed = 12345 + n;
      const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
      for (let it = 0; it < limit; it++) {
        const asg = nameAsg[Math.floor(rnd() * nameAsg.length)];
        const dens = rnd();
        const mask = []; for (let b = 0; b < bits; b++) mask.push(rnd() < dens);
        const M = build(asg, mask); checked++;
        if (test(M)) return { found: true, model: M, checked, n };
      }
    }
  }
  return { found: false, checked };
}

export function findCountermodel(premises, conclusion, opt) {
  const sig = sigOf([...premises, conclusion]);
  return searchModel(sig, (M) => premises.every((p) => evalFol(p, M)) && !evalFol(conclusion, M), opt);
}
export function isCountermodel(M, premises, conclusion) {
  return premises.every((p) => evalFol(p, M)) && !evalFol(conclusion, M);
}
// Äquivalenz bis zu einer Modellgröße (kein Beweis! PL1 ist unentscheidbar)
export function equivalentUpTo(f, g, opt = { maxN: 3, limit: 200000 }) {
  const sig = sigOf([f, g]);
  const r = searchModel(sig, (M) => evalFol(f, M) !== evalFol(g, M), opt);
  return { ok: !r.found, model: r.model };
}

export function describeModel(M) {
  const D = Array.from({ length: M.n }, (_, i) => i);
  const lines = [`D = {${D.join(', ')}}`];
  for (const [a, d] of Object.entries(M.names)) lines.push(`${a} ↦ ${d}`);
  for (const [p, e] of Object.entries(M.preds)) {
    if (typeof e === 'boolean') lines.push(`${p}: ${e ? 'W' : 'F'}`);
    else lines.push(`${p} = {${[...e].sort().map((t) => (t.includes(',') ? '⟨' + t + '⟩' : t)).join(', ')}}`);
  }
  return lines;
}

// Modell <-> JSON (für Aufgabenlösungen)
export function modelFromJSON(o) {
  const M = { n: o.n, names: { ...(o.names || {}) }, preds: {} };
  for (const [p, e] of Object.entries(o.preds || {})) M.preds[p] = typeof e === 'boolean' ? e : new Set(e.map((t) => (Array.isArray(t) ? t.join(',') : String(t))));
  return M;
}
export function modelToJSON(M) {
  const o = { n: M.n, names: { ...M.names }, preds: {} };
  for (const [p, e] of Object.entries(M.preds)) o.preds[p] = typeof e === 'boolean' ? e : [...e].sort().map((t) => (t.includes(',') ? t.split(',').map(Number) : Number(t)));
  return o;
}
void show;
