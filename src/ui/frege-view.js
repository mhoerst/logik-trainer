import { h, palette, tabs } from './dom.js';
import { tryParse, show, parse, isPropositional } from '../logic/syntax.js';
import { fregeSVG, toFregePrimitive, resugar, fregeReading, randomFormula, setFrakturSupport } from '../logic/frege.js';

// Fraktur-Buchstaben (𝔵) nur verwenden, wenn eine Schrift sie darstellen kann – sonst kursive lateinische Buchstaben.
try {
  const c = document.createElement('canvas').getContext('2d');
  c.font = '20px serif';
  const w = (t) => c.measureText(t).width;
  const tofu = w('\u{10FFFD}');
  setFrakturSupport(Math.abs(w('\u{1D535}') - tofu) > 0.5 || w('\u{1D535}') !== w('\u{1D536}\u{1D536}') / 2);
} catch { /* Node/Tests */ }
import { equivalentProp } from '../logic/prop.js';
import { equivalentUpTo } from '../logic/fol.js';

export const fregeBox = (f, opt) => { const r = fregeSVG(f, opt); const d = h('div', { class: 'frege-box' }); d.innerHTML = r.svg; return d; };
export function equivalentAny(a, b) {
  if (isPropositional(a) && isPropositional(b)) return equivalentProp(a, b).ok;
  return equivalentUpTo(a, b, { maxN: 3, limit: 200000 }).ok;
}

const AXIOMS = [
  ['1', 'A→(B→A)', 'Was wahr ist, folgt aus allem.'],
  ['2', '(C→(B→A))→((C→B)→(C→A))', 'Verteilung der Bedingung (Frege-Axiom).'],
  ['8', '(D→(B→A))→(B→(D→A))', 'Vertauschung der Bedingungen.'],
  ['28', '(B→A)→(¬A→¬B)', 'Kontraposition.'],
  ['31', '¬¬A→A', 'Doppelte Verneinung (beseitigen).'],
  ['41', 'A→¬¬A', 'Doppelte Verneinung (einführen).'],
  ['52', 'c=d→(Fc→Fd)', 'Inhaltsgleichheit: Ersetzbarkeit (Frege schreibt ≡).'],
  ['54', 'c=c', 'Selbstgleichheit.'],
  ['58', '∀xFx→Fc', 'Vom Allgemeinen zum Besonderen.'],
];

function renderPanel() {
  const inp = h('input', { type: 'text', class: 'formula', value: '∀x(Fx→Gx)∧∃xFx→∃xGx', 'aria-label': 'Moderne Formel' });
  const judge = h('input', { type: 'checkbox', checked: true });
  const out = h('div');
  const run = () => {
    out.replaceChildren();
    const p = tryParse(inp.value);
    if (p.error) { out.append(h('div', { class: 'msg bad' }, p.error)); return; }
    const prim = toFregePrimitive(p.f);
    out.append(fregeBox(p.f, { judgement: judge.checked }),
      h('div', { class: 'card' }, h('div', { class: 'small muted' }, 'In Freges Grundzeichen (nur ¬, → und ∀):'), h('div', { class: 'f' }, show(prim)),
        h('div', { class: 'small muted', style: 'margin-top:.5rem' }, 'Wieder in moderne Kurzschreibweise gebracht:'), h('div', { class: 'f' }, show(resugar(prim))),
        h('div', { class: 'small muted', style: 'margin-top:.5rem' }, 'Lesart nach Frege (§ 5: „der Fall, dass A verneint und B bejaht wird, tritt nicht ein“):'), h('div', {}, fregeReading(p.f))));
  };
  inp.addEventListener('input', run); judge.addEventListener('change', run);
  setTimeout(run);
  return h('div', {},
    h('p', { class: 'muted' }, 'Gib eine moderne Formel ein. Sie wird in Freges zweidimensionale Notation von 1879 übersetzt. Fährst du mit der Maus über einen Strich, siehst du seine Bedeutung.'),
    palette(), inp, h('label', { class: 'small' }, judge, ' Urteilsstrich (Behauptung) zeigen'), out);
}

function legendPanel() {
  const ex = (s, t) => h('div', { class: 'card' }, h('div', { class: 'f' }, s), fregeBox(parse(s), { judgement: false }), h('p', { class: 'small' }, t));
  return h('div', { class: 'prose' },
    h('p', {}, 'Freges Begriffsschrift kennt nur wenige Grundzeichen. Alles andere wird daraus definiert:'),
    h('div', { class: 'grid' },
      ex('A', 'Inhaltsstrich: Der waagrechte Strich macht aus A einen beurteilbaren Inhalt. Mit dem senkrechten Urteilsstrich davor wird A als wahr behauptet: ⊢ A.'),
      ex('¬A', 'Verneinungsstrich: Ein kleiner senkrechter Strich unter dem Inhaltsstrich verneint, was rechts davon steht.'),
      ex('A→B', 'Bedingungsstrich: Oben steht die Folge (B), unten die Bedingung (A). Gemeint ist: Es ist nicht so, dass A bejaht und B verneint wird.'),
      ex('∀xFx', 'Höhlung: Ein deutscher Buchstabe in einer Mulde des Inhaltsstrichs bindet die Variable. Rechts davon gilt die Aussage für jedes 𝔵.'),
      ex('A∧B', 'Konjunktion ist kein Grundzeichen. A∧B wird als ¬(A→¬B) geschrieben.'),
      ex('A∨B', 'Disjunktion ist ebenfalls definiert: A∨B ist ¬A→B.'),
      ex('∃xFx', 'Existenz entsteht durch zweimalige Verneinung um die Höhlung: ¬∀x¬Fx.')),
    h('h3', {}, 'Freges Axiome (Begriffsschrift, §§ 14–22)'),
    h('div', { class: 'grid' }, AXIOMS.map(([n, s, t]) => h('div', { class: 'card' }, h('div', {}, h('strong', {}, `(${n}) `), h('span', { class: 'f' }, show(parse(s)))), fregeBox(parse(s)), h('p', { class: 'small muted' }, t)))),
    h('p', { class: 'small muted' }, 'Die einzige Schlussregel ist der Modus ponens. Für die Allgemeinheit kommt eine Generalisierungsregel hinzu, und die Ersetzung ist implizit. Notation nach Frege 1879. In der Höhlung steht ein deutscher (Fraktur-)Buchstabe.'));
}

function practicePanel() {
  const out = h('div');
  let cur = null, seedN = 1;
  const mode = h('select', { 'aria-label': 'Richtung' }, h('option', { value: 'read' }, 'Begriffsschrift → modern'), h('option', { value: 'write' }, 'modern → nur ¬, →'));
  const depth = h('select', { 'aria-label': 'Schwierigkeit' }, [2, 3, 4].map((d) => h('option', { value: d }, 'Tiefe ' + d)));
  depth.value = '3';
  const ans = h('input', { type: 'text', class: 'formula', 'aria-label': 'Deine Antwort', placeholder: 'Deine Formel' });
  const fb = h('div');
  const next = () => {
    let s = (Date.now() + seedN++ * 7919) % 2147483647;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    do { cur = randomFormula(+depth.value, ['A', 'B', 'C'], rnd); } while (cur.t === 'pred');
    ans.value = ''; fb.replaceChildren();
    out.replaceChildren(mode.value === 'read' ? fregeBox(cur) : h('div', { class: 'card f', style: 'font-size:1.3rem' }, show(cur)));
  };
  const check = () => {
    fb.replaceChildren();
    const p = tryParse(ans.value); if (p.error) { fb.append(h('div', { class: 'msg bad' }, p.error)); return; }
    if (mode.value === 'write') {
      let bad = false;
      const walk = (g) => { if (!['pred', 'not', 'imp', 'all'].includes(g.t)) bad = true; if (g.a) walk(g.a); if (g.b) walk(g.b); };
      walk(p.f);
      if (bad) { fb.append(h('div', { class: 'msg warn' }, 'Bitte nur ¬ und → verwenden (Freges Grundzeichen).')); return; }
    }
    const ok = equivalentProp(cur, p.f).ok;
    fb.append(h('div', { class: 'msg ' + (ok ? 'ok' : 'bad') }, ok ? '✓ Richtig (logisch äquivalent)' : '✗ Nicht äquivalent. Eine Lösung: ' + show(mode.value === 'read' ? cur : toFregePrimitive(cur))));
    if (mode.value === 'write') fb.append(fregeBox(p.f));
  };
  ans.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
  mode.addEventListener('change', next); depth.addEventListener('change', next);
  setTimeout(next);
  return h('div', {}, h('div', { class: 'row' }, mode, depth, h('button', { type: 'button', onclick: next }, 'Neue Formel')), out, palette(), ans,
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'primary', onclick: check }, 'Prüfen')), fb);
}

export function fregeView() {
  const body = h('div');
  const P = { render: renderPanel, legend: legendPanel, practice: practicePanel };
  return h('div', {}, h('h1', {}, 'Freges Begriffsschrift (1879)'),
    tabs([{ id: 'render', label: 'Übersetzer' }, { id: 'legend', label: 'Zeichen & Axiome' }, { id: 'practice', label: 'Endlos-Übung' }], (d) => body.replaceChildren(P[d.id]())),
    body);
}
