import { h, tabs } from './dom.js';
import { show, isPropositional } from '../logic/syntax.js';
import { checkProofText } from '../logic/fitch.js';
import { entails } from '../logic/prop.js';
import { findCountermodel } from '../logic/fol.js';
import { EXERCISES } from '../data/exercises.js';

const S = (t) => h('span', { class: 'f' }, t);
function theory() {
  return h('div', { class: 'prose' },
    h('h2', {}, '1. Zwei Folgerungsbegriffe'),
    h('p', {}, 'Γ ⊢ φ (syntaktisch): Es gibt einen Beweis von φ aus Γ, also eine endliche, mechanisch prüfbare Folge von Regelanwendungen. Γ ⊨ φ (semantisch): Jede Interpretation, die alle Formeln aus Γ wahr macht, macht auch φ wahr. Metatheorie fragt, wie beide zusammenhängen.'),
    h('div', { class: 'def' }, h('strong', {}, 'Korrektheit: '), 'Wenn Γ ⊢ φ, dann Γ ⊨ φ.', h('br'), h('strong', {}, 'Vollständigkeit: '), 'Wenn Γ ⊨ φ, dann Γ ⊢ φ.'),
    h('h2', {}, '2. Korrektheit (soundness)'),
    h('p', {}, 'Beweisidee: Induktion über die Zeilen eines Beweises. Behauptung für jede Zeile k: Die bei k offenen Annahmen und die Prämissen Δₖ implizieren semantisch die Formel φₖ, also Δₖ ⊨ φₖ. Man geht jede Regel einzeln durch:'),
    h('ul', {},
      h('li', {}, S('→I'), ': Ist Δ ∪ {A} ⊨ B, dann Δ ⊨ A → B. Hier wird die Annahme A entlastet.'),
      h('li', {}, S('∨E'), ': Aus Δ ⊨ A ∨ B, Δ ∪ {A} ⊨ C und Δ ∪ {B} ⊨ C folgt Δ ⊨ C (Fallunterscheidung in jedem Modell).'),
      h('li', {}, S('∀I'), ': Ist Δ ⊨ A(c) und kommt c weder in Δ noch in ∀xA(x) vor, dann gilt Δ ⊨ ∀xA(x). Jedes Modell von Δ lässt sich an c beliebig umdeuten, und es bleibt ein Modell von Δ. Ohne die Namensbedingung wäre die Regel nicht korrekt.'),
      h('li', {}, S('∃E'), ': Dieser Fall funktioniert analog: Der Zeuge c ist „neu“, deshalb kann man ihn auf das Element legen, das ∃xA(x) wahr macht.')),
    h('p', {}, 'Im Reiter „Korrektheits-Inspektor“ kannst du diese Invariante für jede Zeile eines Beweises nachrechnen lassen.'),
    h('h2', {}, '3. Vollständigkeit (Gödel 1929, Henkin 1949)'),
    h('p', {}, 'Die Vollständigkeit ist gleichwertig mit dem Satz: Jede konsistente Menge Γ (Γ ⊬ ⊥) ist erfüllbar. Henkins Beweis hat drei Schritte:'),
    h('ol', {},
      h('li', {}, 'Henkin-Zeugen: Für jede Formel ∃xφ fügt man einen neuen Namen c und die Formel ∃xφ → φ(c) hinzu. Die Konsistenz bleibt dabei erhalten.'),
      h('li', {}, 'Lindenbaum-Lemma: Man erweitert die Menge zu einer maximal konsistenten Menge Γ*, die für jedes φ entweder φ oder ¬φ enthält.'),
      h('li', {}, 'Termmodell: Der Bereich besteht aus den Namen (modulo Identität aus Γ*), und eine atomare Formel ist wahr genau dann, wenn sie in Γ* liegt. Durch Induktion über den Formelaufbau gilt dann: M ⊨ φ ⇔ φ ∈ Γ*.')),
    h('p', {}, 'Für die Aussagenlogik geht es auch konstruktiv (Kalmár): Aus jeder Wahrheitstafelzeile wird eine Herleitung gebaut.'),
    h('h2', {}, '4. Folgerungen'),
    h('ul', {},
      h('li', {}, h('strong', {}, 'Kompaktheit: '), 'Γ ist erfüllbar genau dann, wenn jede endliche Teilmenge erfüllbar ist, denn Beweise sind endlich. Daraus folgt unter anderem, dass „der Bereich ist endlich“ nicht in PL1 ausdrückbar ist und dass es Nichtstandardmodelle der Arithmetik gibt.'),
      h('li', {}, h('strong', {}, 'Löwenheim–Skolem: '), 'Eine abzählbare erfüllbare Theorie hat ein abzählbares Modell. Daraus entsteht Skolems Paradox.'),
      h('li', {}, h('strong', {}, 'Semi-Entscheidbarkeit: '), 'Die gültigen PL1-Formeln sind aufzählbar (man zählt alle Beweise auf), aber nach Church und Turing (1936) nicht entscheidbar. Die Aussagenlogik ist dagegen per Wahrheitstafel entscheidbar. Deshalb kann der Gegenmodell-Baukasten nur bis zu einer Schranke suchen.')),
    h('h2', {}, '5. Abgrenzung: Gödels Unvollständigkeitssätze (1931)'),
    h('p', {}, 'Vollständigkeit ist eine Eigenschaft der Logik (⊨ ⇒ ⊢). Unvollständigkeit betrifft Theorien: Jede konsistente, rekursiv axiomatisierte Theorie, die genug Arithmetik enthält, ist negationsunvollständig. Es gibt also einen Satz G mit T ⊬ G und T ⊬ ¬G. Beides zusammen heißt: G ist in manchen Modellen von T wahr und in anderen falsch.'),
    h('h2', {}, '6. Funktionale Vollständigkeit'),
    h('p', {}, 'Jede Wahrheitsfunktion lässt sich mit {¬, ∧, ∨} ausdrücken (kanonische DNF), also auch mit {¬, →} (Frege) oder allein mit dem Shefferstrich ↑. {∧, ∨} reicht dagegen nicht, weil es monoton ist. Im Reiter Aussagenlogik → Normalformen siehst du die Umwandlung live.'),
    h('p', { class: 'small muted' }, 'Literatur zur Vertiefung: Magnus/Button, forall x: Calgary, Kap. 22 und 38; Enderton, A Mathematical Introduction to Logic, Kap. 2.5; Bostock, Intermediate Logic; van Dalen, Logic and Structure.'));
}

function inspector() {
  const sample = EXERCISES.find((e) => e.id === 'nd24');
  const ta = h('textarea', { class: 'formula', 'aria-label': 'Beweis im Textformat' });
  ta.value = sample.solution;
  const pick = h('select', { 'aria-label': 'Beispielbeweis', onchange: () => { const e = EXERCISES.find((x) => x.id === pick.value); if (e) { ta.value = e.solution; run(); } } },
    EXERCISES.filter((e) => e.type === 'proof').map((e) => h('option', { value: e.id }, `${e.id}: ${e.title}`)));
  pick.value = sample.id;
  const out = h('div');
  const run = () => {
    out.replaceChildren();
    const r = checkProofText(ta.value);
    const rows = r.lines.map((l) => {
      if (!l.f) return h('tr', {}, h('td', {}, l.n), h('td', { colspan: 3 }, 'ungültige Formel'));
      const open = l.openLines.map((m) => r.lines[m - 1].f).filter(Boolean);
      let verdict;
      if (open.every(isPropositional) && isPropositional(l.f)) verdict = entails(open, l.f).valid ? '⊨ ✓' : '⊭ ✗';
      else verdict = findCountermodel(open, l.f, { maxN: 3, limit: 50000 }).found ? '⊭ ✗' : '⊨ ✓ (bis |D| = 3)';
      return h('tr', {}, h('td', {}, l.n), h('td', { class: 'f' }, '{' + l.openLines.join(', ') + '}'), h('td', { class: 'f' }, (open.length ? open.map(show).join(', ') : '∅') + ' ⊨ ' + show(l.f)), h('td', { class: verdict.includes('✓') ? 'T' : 'F' }, verdict), h('td', {}, l.ok ? 'Regel ✓' : 'Regel ✗'));
    });
    out.append(h('div', { class: 'msg ' + (r.complete ? 'ok' : 'warn') }, r.message),
      h('div', { class: 'tt' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Zeile'), h('th', {}, 'offen'), h('th', {}, 'Invariante Δₖ ⊨ φₖ'), h('th', {}, 'semantisch'), h('th', {}, 'Regelprüfer'))), h('tbody', {}, rows))),
      h('p', { class: 'small muted' }, 'Korrektheit heißt: Wo der Regelprüfer ✓ meldet, gilt auch die semantische Invariante. Baue absichtlich einen fehlerhaften Schritt ein, etwa „Fa :PR“ und dann „∀xFx :∀I 1“, und sieh zu, wie die Invariante bricht.'));
  };
  ta.addEventListener('input', run);
  setTimeout(run);
  return h('div', {}, h('p', { class: 'muted' }, 'Der Inspektor berechnet für jede Zeile k, ob die offenen Annahmen und Prämissen die Formel φₖ semantisch implizieren. Das ist die Invariante aus dem Korrektheitsbeweis.'), pick, ta, out);
}

export function metaView() {
  const body = h('div');
  return h('div', {}, h('h1', {}, 'Metatheorie'),
    tabs([{ id: 'th', label: 'Korrektheit & Vollständigkeit' }, { id: 'insp', label: 'Korrektheits-Inspektor' }], (d) => body.replaceChildren(d.id === 'th' ? theory() : inspector())),
    body);
}
