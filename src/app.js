import { h } from './ui/dom.js';
import { homeView } from './ui/home-view.js';
import { propView } from './ui/prop-view.js';
import { proofView } from './ui/fitch-view.js';
import { folView } from './ui/fol-view.js';
import { fregeView } from './ui/frege-view.js';
import { metaView } from './ui/meta-view.js';
import { exercisesView, exerciseView } from './ui/exercises-view.js';
import { helpView } from './ui/help-view.js';

const ROUTES = {
  '': homeView, aussagenlogik: propView, beweise: proofView, praedikatenlogik: folView, frege: fregeView,
  metatheorie: metaView, aufgaben: exercisesView, aufgabe: exerciseView, hilfe: helpView,
};
const TITLES = { '': 'Start', aussagenlogik: 'Aussagenlogik', beweise: 'Beweise', praedikatenlogik: 'Prädikatenlogik', frege: 'Begriffsschrift', metatheorie: 'Metatheorie', aufgaben: 'Aufgaben', aufgabe: 'Aufgabe', hilfe: 'Hilfe' };

function render() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, ...rest] = raw.split('/');
  const route = ROUTES[path] ? path : '';
  const main = document.getElementById('app');
  main.replaceChildren();
  try {
    const view = ROUTES[route](rest.map(decodeURIComponent));
    main.append(view);
  } catch (e) {
    console.error(e);
    main.append(h('div', { class: 'msg bad' }, 'Fehler beim Anzeigen: ' + e.message));
  }
  document.title = `${TITLES[route]} · Logik-Trainer`;
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.r === (route === 'aufgabe' ? 'aufgaben' : route)));
  document.getElementById('nav').classList.remove('open');
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', render);
document.getElementById('menuBtn').addEventListener('click', (e) => {
  const n = document.getElementById('nav'); n.classList.toggle('open');
  e.currentTarget.setAttribute('aria-expanded', n.classList.contains('open'));
});
render();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
