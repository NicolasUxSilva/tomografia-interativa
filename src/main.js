// Aplicação única: Documentário (página inicial) ↔ Minigame, integrados.
import '@fontsource/press-start-2p/latin.css';
import '@fontsource/press-start-2p/latin-ext.css';
import '@fontsource/vt323/latin.css';
import '@fontsource/vt323/latin-ext.css';
import './styles/main.css';
import { startBackground } from './components/background.js';
import { setupPlayer } from './components/player.js';
import { setupGame } from './quiz/game.js';
import { $ } from './utils/config.js';

startBackground($('#bg'));

const views = { doc: $('#view-doc'), quiz: $('#view-quiz') };
let current = 'doc';
const player = setupPlayer({ onPlayNow: () => go('quiz') });
const game = setupGame({ onBackToDoc: () => go('doc') });

function go(name, { push = true } = {}) {
  if (!views[name]) name = 'doc';
  current = name;
  Object.entries(views).forEach(([k, el]) => el.classList.toggle('is-active', k === name));
  document.querySelectorAll('[data-nav]').forEach((b) => b.classList.toggle('is-active', b.dataset.nav === name));
  if (name === 'quiz') {
    player.pause();
    game.enter();
  } else game.leave();
  if (push) history.pushState(null, '', name === 'quiz' ? '#jogo' : '#documentario');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

document.querySelectorAll('[data-nav]').forEach((b) =>
  b.addEventListener('click', (e) => {
    e.preventDefault();
    go(b.dataset.nav);
  })
);
const fromHash = () => (location.hash === '#jogo' ? 'quiz' : 'doc');
addEventListener('popstate', () => go(fromHash(), { push: false }));
go(fromHash(), { push: false });
