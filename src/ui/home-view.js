import { h, store } from './dom.js';
import { EXERCISES, CATEGORIES } from '../data/exercises.js';
import { progressSummary } from './exercises-view.js';

export function homeView() {
  const s = progressSummary();
  const d = store.get().ex;
  const next = EXERCISES.filter((e) => !d[e.id]?.solved).sort((a, b) => a.level - b.level)[0];
  const tile = (href, sym, title, text) => h('a', { class: 'tile', href }, h('div', { class: 'big' }, sym), h('h3', {}, title), h('p', { class: 'small muted' }, text));
  return h('div', {},
    h('h1', {}, 'Logik-Trainer'),
    h('p', { class: 'muted' }, 'Training für den Master Logic and Philosophy of Science am MCMP (LMU): Aussagenlogik, natürliches Schließen im Fitch-Stil, Prädikatenlogik mit Modellen, Freges Begriffsschrift und Metatheorie.'),
    h('div', { class: 'card' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, h('strong', {}, `${s.solved} / ${s.total} Aufgaben gelöst`), h('span', { class: 'muted' }, ` · ${s.pts} / ${s.max} Punkte`),
      h('div', { class: 'progress', style: 'margin-top:.4rem' }, h('div', { style: `width:${(100 * s.solved / s.total).toFixed(1)}%` }))),
      next ? h('a', { class: 'btn primary', href: '#/aufgabe/' + next.id }, 'Weiter: ' + next.title + ' →') : h('span', { class: 'pill ok' }, 'Alles gelöst!'))),
    h('div', { class: 'grid' },
      tile('#/aussagenlogik', 'W F', 'Aussagenlogik', 'Wahrheitstafeln, KNF/DNF, DPLL, Äquivalenz, Shefferstrich'),
      tile('#/beweise', '⊢', 'Fitch-Beweise', 'Beweiseditor mit Regelprüfer: alle Junktoren, Quantoren, Identität'),
      tile('#/praedikatenlogik', '∀∃', 'Prädikatenlogik', 'Gegenmodelle bauen, Modelle auswerten, automatische Suche'),
      tile('#/frege', '⊢⊤', 'Begriffsschrift', 'Freges Notation von 1879 zeichnen, lesen und übersetzen'),
      tile('#/metatheorie', '⊨', 'Metatheorie', 'Korrektheit, Vollständigkeit, Kompaktheit, Inspektor'),
      tile('#/aufgaben', EXERCISES.length, 'Aufgaben', 'Gestuft nach ★ bis ★★★, automatisch geprüft, mit Lösungen')),
    h('h2', {}, 'Fortschritt nach Gebiet'),
    h('div', { class: 'grid' }, Object.entries(CATEGORIES).map(([k, name]) => {
      const all = EXERCISES.filter((e) => e.cat === k), done = all.filter((e) => d[e.id]?.solved).length;
      return h('a', { class: 'tile', href: '#/aufgaben?cat=' + k }, h('div', { class: 'row' }, h('strong', { class: 'grow' }, name), h('span', { class: 'muted small' }, `${done}/${all.length}`)), h('div', { class: 'progress' }, h('div', { style: `width:${(100 * done / all.length).toFixed(0)}%` })));
    })),
    h('p', { class: 'small muted', style: 'margin-top:1.5rem' }, 'Der Fortschritt wird nur lokal in diesem Browser gespeichert. ', h('button', { type: 'button', class: 'sm', onclick: () => { if (confirm('Gesamten Fortschritt löschen?')) { store.reset(); location.reload(); } } }, 'Fortschritt zurücksetzen')));
}
