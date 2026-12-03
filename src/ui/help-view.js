import { h } from './dom.js';
import { rulesTable } from './fitch-view.js';

export function helpView() {
  const row = (a, b, c) => h('tr', {}, h('td', { class: 'f' }, a), h('td', {}, b), h('td', { class: 'f' }, c));
  return h('div', { class: 'prose' }, h('h1', {}, 'Hilfe & Syntax'),
    h('h2', {}, 'Formeln eingeben'),
    h('p', {}, 'Du kannst die Symbolleiste verwenden oder ASCII tippen. Beim Verlassen eines Feldes wird die Formel in Standardnotation umgeschrieben.'),
    h('table', { class: 'rules-table' }, h('thead', {}, h('tr', {}, h('th', {}, 'Zeichen'), h('th', {}, 'Bedeutung'), h('th', {}, 'Tastatur'))), h('tbody', {},
      row('¬', 'Negation', '~  !  -  not'), row('∧', 'Konjunktion', '&  ^  /\\  and'), row('∨', 'Disjunktion', '|  \\/  or'), row('→', 'Konditional', '->  >  ⊃  =>'), row('↔', 'Bikonditional', '<->  <>  ≡'),
      row('⊥', 'Falsum (Widerspruch)', '#  _|_'), row('∀x', 'Allquantor', 'Ax  forall x  (∀x)'), row('∃x', 'Existenzquantor', 'Ex  exists x'), row('a = b, a ≠ b', 'Identität', '=  !='))),
    h('ul', {},
      h('li', {}, 'Satzbuchstaben und Prädikate sind Großbuchstaben: P, Q, Fa, Rab oder R(a,b).'),
      h('li', {}, 'Variablen sind u–z, Namen (Individuenkonstanten) a–t, beide auch mit Ziffern (a1, x2).'),
      h('li', {}, 'Bindungsstärke: ¬, ∀, ∃ binden am stärksten, dann ∧, ∨, →, ↔. Also ist ∀xFx → Ga dasselbe wie (∀xFx) → Ga. → ist rechtsassoziativ, ∧ und ∨ sind linksassoziativ.'),
      h('li', {}, '„Ax“ und „Ex“ werden als Quantoren gelesen, deshalb sind A und E als Prädikate nicht mit Variablen verwendbar.')),
    h('h2', {}, 'Beweiseditor'),
    h('ul', {},
      h('li', {}, h('kbd', {}, 'Enter'), ' fügt eine neue Zeile ein, ', h('kbd', {}, 'Alt'), '+', h('kbd', {}, '→'), ' / ', h('kbd', {}, '←'), ' rückt ein bzw. aus, ', h('kbd', {}, '↑'), h('kbd', {}, '↓'), ' wechselt die Zeile und ', h('kbd', {}, '⌫'), ' löscht eine leere Zeile.'),
      h('li', {}, 'Ein Teilbeweis beginnt immer mit einer Annahme (AN). Mehrere Teilbeweise auf derselben Ebene schreibst du direkt untereinander: Jede neue AN-Zeile schließt den vorigen.'),
      h('li', {}, 'Verweise: einzelne Zeilen „1, 2“, Teilbeweise „3-5“ (von der Annahme bis zur letzten Zeile). Die Reihenfolge ist egal.'),
      h('li', {}, 'Auf Zeilen aus geschlossenen Teilbeweisen darfst du nicht mehr zugreifen, nur noch auf den ganzen Teilbeweis.'),
      h('li', {}, 'Gebundene Variablen dürfen umbenannt werden: ∀xFx und ∀yFy gelten als gleich.'),
      h('li', {}, 'In der Textansicht kannst du Beweise kopieren und einfügen, zum Beispiel aus Übungsblättern.')),
    h('h2', {}, 'Regeln'), rulesTable(),
    h('p', { class: 'small muted' }, 'Das Regelsystem folgt P. D. Magnus und Tim Button, „forall x: Calgary“ (CC BY 4.0), weil es dem in Einführungskursen üblichen Fitch-Stil entspricht. Die Nebenbedingungen von ∀I und ∃E werden vollständig geprüft. Die abgeleiteten Regeln lassen sich in den Aufgaben abschalten.'),
    h('h2', {}, 'Datenschutz & Offline'),
    h('p', {}, 'Die App läuft komplett im Browser und sendet keine Daten. Dein Fortschritt liegt im localStorage. Nach dem ersten Laden funktioniert sie auch offline und lässt sich zum Home-Bildschirm hinzufügen.'));
}
