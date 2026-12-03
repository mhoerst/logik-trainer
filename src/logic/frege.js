// Freges Begriffsschrift (1879): Übersetzung in Freges Grundzeichen (¬, →, ∀) und SVG-Darstellung.
import { show, Not, Imp, All, isVar } from './syntax.js';

// Moderne Formel -> Formel nur mit ¬, →, ∀ (Freges Grundzeichen); Identität bleibt (Frege: ≡, Inhaltsgleichheit).
export function toFregePrimitive(f) {
  const r = toFregePrimitive;
  switch (f.t) {
    case 'pred': case 'eq': case 'bot': case 'top': return f;
    case 'not': return Not(r(f.a));
    case 'imp': return Imp(r(f.a), r(f.b));
    case 'and': return Not(Imp(r(f.a), Not(r(f.b))));
    case 'or': return Imp(Not(r(f.a)), r(f.b));
    case 'iff': { const a = r(f.a), b = r(f.b); return Not(Imp(Imp(a, b), Not(Imp(b, a)))); }
    case 'all': return All(f.v, r(f.a));
    case 'ex': return Not(All(f.v, Not(r(f.a))));
    default: throw new Error(f.t);
  }
}

// Umgekehrt: typische Muster wieder in moderne Kurzform bringen.
export function resugar(f) {
  const r = resugar;
  switch (f.t) {
    case 'not': {
      const a = f.a;
      if (a.t === 'imp' && a.b.t === 'not') return { t: 'and', a: r(a.a), b: r(a.b.a) };
      if (a.t === 'all' && a.a.t === 'not') return { t: 'ex', v: a.v, a: r(a.a.a) };
      return Not(r(a));
    }
    case 'imp':
      if (f.a.t === 'not') return { t: 'or', a: r(f.a.a), b: r(f.b) };
      return Imp(r(f.a), r(f.b));
    case 'all': return All(f.v, r(f.a));
    default: return f;
  }
}

const FRAK = { a: 0x1d51e };
let useFraktur = true;
export const setFrakturSupport = (b) => { useFraktur = !!b; };
export const fraktur = (v) => {
  const m = /^([a-z])(\d*)$/.exec(v);
  if (!m || !useFraktur) return v;
  const cp = { c: 0x212d, h: 0x210c, i: 0x2111, r: 0x211c, z: 0x2128 }[m[1]] ?? FRAK.a + (m[1].charCodeAt(0) - 97);
  return String.fromCodePoint(cp) + m[2];
};

function label(f, bound) {
  const tm = (t) => (bound.includes(t) ? fraktur(t) : t);
  switch (f.t) {
    case 'pred': return f.args.length ? f.p + '(' + f.args.map(tm).join(', ') + ')' : f.p;
    case 'eq': return `(${tm(f.l)} ≡ ${tm(f.r)})`;
    case 'bot': return '⊥';
    case 'top': return '⊤';
    default: return show(f);
  }
}

const SEG = 22, ROW = 34, QW = 34;
function measure(f) {
  switch (f.t) {
    case 'not': { const m = measure(f.a); return { w: SEG + m.w, h: m.h }; }
    case 'all': { const m = measure(f.a); return { w: QW + m.w, h: m.h }; }
    case 'imp': { const c = measure(f.b), a = measure(f.a); return { w: SEG + Math.max(c.w, a.w), h: c.h + a.h }; }
    default: return { w: SEG, h: 1 };
  }
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Liefert {svg, width, height, parts:{neg, cond, quant, atoms}}
export function fregeSVG(modern, opt = {}) {
  const f = opt.primitive ? modern : toFregePrimitive(modern);
  const judge = opt.judgement !== false;
  const m = measure(f);
  const x0 = 14, y0 = 26;
  const X = x0 + m.w + 6;
  const parts = { neg: 0, cond: 0, quant: 0, atoms: 0 };
  const els = [];
  let maxLabel = 0;
  const line = (x1, y1, x2, y2, title) => els.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${title ? `<title>${title}</title>` : ''}</line>`);
  const draw = (g, x, y, bound) => {
    switch (g.t) {
      case 'not': {
        parts.neg++;
        line(x, y, x + SEG, y);
        els.push(`<g class="neg"><title>Verneinungsstrich (¬)</title><line x1="${x + SEG / 2}" y1="${y}" x2="${x + SEG / 2}" y2="${y + 9}"/></g>`);
        draw(g.a, x + SEG, y, bound); break;
      }
      case 'all': {
        parts.quant++;
        const c = x + QW / 2;
        els.push(`<g class="quant"><title>Höhlung: Allgemeinheit über ${fraktur(g.v)} (∀${g.v})</title><path d="M${x} ${y} L${c - 7} ${y} Q${c} ${y + 11} ${c + 7} ${y} L${x + QW} ${y}" fill="none"/><text x="${c}" y="${y - 6}" text-anchor="middle" class="frak">${fraktur(g.v)}</text></g>`);
        draw(g.a, x + QW, y, [...bound, g.v]); break;
      }
      case 'imp': {
        parts.cond++;
        const hc = measure(g.b).h;
        line(x, y, x + SEG, y);
        els.push(`<g class="cond"><title>Bedingungsstrich: unten die Bedingung (Antecedens), oben die Folge</title><line x1="${x + SEG}" y1="${y}" x2="${x + SEG}" y2="${y + hc * ROW}"/></g>`);
        draw(g.b, x + SEG, y, bound);
        draw(g.a, x + SEG, y + hc * ROW, bound); break;
      }
      default: {
        parts.atoms++;
        line(x, y, X, y, 'Inhaltsstrich');
        const t = label(g, bound);
        maxLabel = Math.max(maxLabel, t.length);
        els.push(`<text x="${X + 6}" y="${y + 6}" class="lbl">${esc(t)}</text>`);
      }
    }
  };
  draw(f, x0, y0, []);
  if (judge) els.unshift(`<g class="judge"><title>Urteilsstrich: der Inhalt wird als wahr behauptet</title><line x1="${x0}" y1="${y0 - 11}" x2="${x0}" y2="${y0 + 11}" stroke-width="3"/></g>`);
  const width = Math.ceil(X + 14 + maxLabel * 10.5);
  const height = Math.ceil(y0 + (m.h - 1) * ROW + 22);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="frege" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Begriffsschrift für ${esc(show(modern))}"><g stroke="currentColor" stroke-width="1.6" stroke-linecap="square" fill="currentColor" font-family="'Times New Roman', serif" font-size="17">${els.join('')}</g></svg>`;
  return { svg, width, height, parts, primitive: f };
}

// Lesart in Freges Sinn (verbal)
export function fregeReading(f) {
  const g = toFregePrimitive(f);
  const rec = (h) => {
    switch (h.t) {
      case 'not': return `es ist nicht der Fall, dass ${rec(h.a)}`;
      case 'imp': return `der Fall, dass ${rec(h.a)} und ${rec(h.b)} verneint wird, tritt nicht ein`;
      case 'all': return `für jedes ${fraktur(h.v)} gilt: ${rec(h.a)}`;
      default: return label(h, []);
    }
  };
  return rec(g);
}

// Zufällige Formeln für die Übersetzungsübung
export function randomFormula(depth = 3, atoms = ['A', 'B', 'C'], seed = Math.random) {
  const rnd = typeof seed === 'function' ? seed : Math.random;
  const rec = (d) => {
    if (d === 0 || rnd() < 0.25) return { t: 'pred', p: atoms[Math.floor(rnd() * atoms.length)], args: [] };
    const r = rnd();
    if (r < 0.3) return Not(rec(d - 1));
    if (r < 0.65) return Imp(rec(d - 1), rec(d - 1));
    if (r < 0.8) return { t: 'and', a: rec(d - 1), b: rec(d - 1) };
    return { t: 'or', a: rec(d - 1), b: rec(d - 1) };
  };
  return rec(depth);
}
void isVar;
