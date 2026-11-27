// TOMO QUEST — minigame de perguntas sobre o documentário.
// Fases com cartela animada, cenário 3D low-poly do capítulo ao fundo (renderizado ao vivo
// pelo mesmo motor do documentário), cronômetro opcional, pontuação, feedback imediato.
import { QUESTIONS } from './questions.js';
import { sfx, sound } from './sfx.js';
import { $ } from '../utils/config.js';

const TIME_PER_Q = 20;

export function setupGame({ onBackToDoc }) {
  const game = $('#game');
  const screens = {
    intro: $('#screenIntro'),
    phase: $('#screenPhase'),
    question: $('#screenQuestion'),
    pause: $('#screenPause'),
    end: $('#screenEnd'),
  };
  const hud = $('#hud');
  const footer = $('#gameFooter');
  const progress = $('#progress');
  const optionsEl = $('#options');
  const feedback = $('#feedback');
  const timerBar = $('#timerBar');

  const state = {
    i: 0, score: 0, hits: 0, results: [], order: [], timerOn: true, timeLeft: TIME_PER_Q,
    answered: false, paused: false, running: false, selected: -1, phaseTimer: null, lastTick: 0,
  };

  // ---------- cenário 3D ao fundo (carregado sob demanda) ----------
  let director = null, sceneId = 'historia', sceneT0 = performance.now(), raf = 0, visible = false;
  async function ensureScene() {
    if (director) return;
    try {
      const [{ Director }, { setResolution }, { wideQuery }] = await Promise.all([
        import('../documentary/director.js'),
        import('../documentary/engine/core.js'),
        import('../utils/config.js'),
      ]);
      if (wideQuery.matches) setResolution(640, 360); // cenário horizontal no PC
      director = new Director($('#gameScene'));
    } catch (e) {
      console.warn('Cenário 3D indisponível', e);
    }
  }
  let lastFrame = 0;
  function loop(ts) {
    raf = requestAnimationFrame(loop);
    if (!director || !visible || ts - lastFrame < 50) return; // ~20 fps, como o documentário
    lastFrame = ts;
    director.backdrop(sceneId, (ts - sceneT0) / 1000);
  }
  function setScene(id) {
    if (id !== sceneId) sceneT0 = performance.now();
    sceneId = id;
  }

  function show(name) {
    Object.entries(screens).forEach(([k, el]) => el.classList.toggle('is-active', k === name || (name === 'pause' && k === 'question')));
    if (name === 'pause') screens.pause.classList.add('is-active');
  }

  function shuffle(a, seed) {
    const r = [...a];
    let s = seed;
    for (let i = r.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = Math.floor((s / 233280) * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
  }

  function renderProgress() {
    progress.innerHTML = QUESTIONS.map((_, k) => {
      const r = state.results[k];
      const cls = r === true ? 'ok' : r === false ? 'bad' : k === state.i && state.running ? 'cur' : '';
      return `<i class="${cls}"></i>`;
    }).join('');
  }
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  function renderHud() {
    $('#hudPhase').textContent = `${pad(state.i + 1)}/${pad(QUESTIONS.length)}`;
    $('#hudTopic').textContent = QUESTIONS[state.i]?.topic || '';
    $('#hudScore').textContent = pad(state.score, 4);
    $('#hudHits').textContent = `${pad(state.hits)}/${pad(QUESTIONS.length)}`;
    $('#hudTimer').textContent = state.timerOn ? Math.ceil(state.timeLeft) : '∞';
    timerBar.style.setProperty('--t', `${(state.timeLeft / TIME_PER_Q) * 100}%`);
    timerBar.classList.toggle('low', state.timerOn && state.timeLeft <= 5);
    $('#hudTimerWrap').classList.toggle('off', !state.timerOn);
  }

  function start() {
    sfx.start();
    Object.assign(state, { i: 0, score: 0, hits: 0, results: [], running: true, answered: false, paused: false });
    hud.hidden = false;
    footer.hidden = false;
    game.classList.remove('peek');
    phase();
  }

  function phase() {
    const q = QUESTIONS[state.i];
    setScene(q.scene);
    $('#phaseNum').textContent = `FASE ${pad(state.i + 1)}`;
    $('#phaseTopic').textContent = q.topic;
    $('#phaseChapter').textContent = `▶ CAPÍTULO ${q.chapter} ◀`;
    // reinicia animações da cartela
    screens.phase.querySelectorAll('p').forEach((p) => { p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; });
    show('phase');
    renderHud();
    renderProgress();
    sfx.phase();
    clearTimeout(state.phaseTimer);
    state.phaseTimer = setTimeout(ask, 1600);
  }

  function ask() {
    const q = QUESTIONS[state.i];
    state.answered = false;
    state.selected = -1;
    state.timeLeft = TIME_PER_Q;
    state.lastTick = performance.now();
    $('#qNum').textContent = `PERGUNTA ${state.i + 1} DE ${QUESTIONS.length}`;
    // texto animado (efeito máquina de escrever, palavra por palavra)
    const qt = $('#qText');
    qt.textContent = q.q;
    qt.classList.remove('typing');
    void qt.offsetWidth;
    qt.classList.add('typing');
    state.order = shuffle(q.options.map((_, k) => k), state.i * 7 + Date.now() % 97);
    optionsEl.innerHTML = '';
    state.order.forEach((optIdx, pos) => {
      const b = document.createElement('button');
      b.className = 'opt';
      b.dataset.opt = String(optIdx);
      b.innerHTML = `<span class="key">${pos + 1}</span><span>${q.options[optIdx]}</span>`;
      b.addEventListener('click', () => answer(optIdx, b));
      b.addEventListener('mouseenter', () => !state.answered && sfx.select());
      optionsEl.appendChild(b);
    });
    feedback.hidden = true;
    show('question');
    renderHud();
    renderProgress();
  }

  function answer(optIdx, btn) {
    if (state.answered || state.paused) return;
    state.answered = true;
    const q = QUESTIONS[state.i];
    const ok = optIdx === q.answer;
    const buttons = [...optionsEl.children];
    buttons.forEach((b) => {
      b.disabled = true;
      if (+b.dataset.opt === q.answer) b.classList.add('is-correct');
    });
    if (btn && !ok) btn.classList.add('is-wrong');
    state.results[state.i] = ok;
    let gained = 0;
    if (ok) {
      state.hits++;
      gained = 100 + (state.timerOn ? Math.ceil(state.timeLeft) * 5 : 0);
      state.score += gained;
      sfx.correct();
      popScore(`+${gained}`, btn);
    } else {
      sfx.wrong();
    }
    game.classList.remove('flash-ok', 'flash-bad');
    void game.offsetWidth;
    game.classList.add(ok ? 'flash-ok' : 'flash-bad');
    const fbT = $('#fbTitle');
    fbT.textContent = ok ? '★ CORRETO!' : optIdx === -1 ? '⏱ TEMPO ESGOTADO!' : '✖ NÃO FOI DESSA VEZ!';
    fbT.className = 'fb-title ' + (ok ? 'ok' : 'bad');
    $('#fbText').textContent = q.explain;
    $('#btnNext').textContent = state.i === QUESTIONS.length - 1 ? 'VER RESULTADO ▶' : 'PRÓXIMA ▶';
    feedback.hidden = false;
    $('#btnNext').focus({ preventScroll: true });
    requestAnimationFrame(() => $('#btnNext').scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    renderHud();
    renderProgress();
  }

  function popScore(txt, anchor) {
    const el = document.createElement('div');
    el.className = 'score-pop';
    el.textContent = txt;
    const gr = game.getBoundingClientRect();
    const r = (anchor || $('#qText')).getBoundingClientRect();
    el.style.left = `${r.left - gr.left + r.width / 2 - 30}px`;
    el.style.top = `${r.top - gr.top}px`;
    game.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }

  function next() {
    if (!state.answered) return;
    if (state.i < QUESTIONS.length - 1) {
      state.i++;
      phase();
    } else finish();
  }

  function finish() {
    state.running = false;
    hud.hidden = true;
    footer.hidden = true;
    const n = QUESTIONS.length;
    const rank = state.hits === n ? 'MESTRE DA TC!' : state.hits >= 8 ? 'RADIOLOGISTA' : state.hits >= 6 ? 'TÉCNICO(A) EM TC' : state.hits >= 4 ? 'ESTAGIÁRIO(A)' : 'TENTE DE NOVO!';
    const endRank = $('#endRank');
    endRank.textContent = rank;
    endRank.dataset.text = rank;
    $('#endScore').textContent = String(state.score);
    $('#endHits').textContent = `${state.hits}/${n}`;
    const stars = state.hits >= 9 ? 3 : state.hits >= 6 ? 2 : state.hits >= 3 ? 1 : 0;
    $('#endStars').innerHTML = [0, 1, 2].map((k) => `<span class="${k < stars ? '' : 'off'}" style="animation-delay:${0.3 + k * 0.25}s">★</span>`).join('');
    setScene('cuidados');
    show('end');
    sfx.win();
    confetti($('#confetti'));
  }

  function togglePause(force) {
    if (!state.running || !screens.question.classList.contains('is-active')) return;
    state.paused = force ?? !state.paused;
    screens.pause.classList.toggle('is-active', state.paused);
    state.lastTick = performance.now();
  }

  // cronômetro
  setInterval(() => {
    if (!state.running || state.answered || state.paused || !state.timerOn || !screens.question.classList.contains('is-active')) {
      state.lastTick = performance.now();
      return;
    }
    const now = performance.now();
    const before = Math.ceil(state.timeLeft);
    state.timeLeft = Math.max(0, state.timeLeft - (now - state.lastTick) / 1000);
    state.lastTick = now;
    if (Math.ceil(state.timeLeft) !== before && state.timeLeft <= 5) sfx.tick();
    renderHud();
    if (state.timeLeft <= 0) answer(-1, null);
  }, 100);

  // ---------- controles ----------
  $('#btnStart').addEventListener('click', start);
  $('#btnNext').addEventListener('click', next);
  $('#btnAgain').addEventListener('click', start);
  $('#btnBackDoc').addEventListener('click', () => onBackToDoc());
  $('#btnResume').addEventListener('click', () => togglePause(false));
  $('#btnPause').addEventListener('click', () => togglePause());
  const setTimer = (on) => {
    state.timerOn = on;
    $('#tglTimer').textContent = `CRONÔMETRO: ${on ? 'ON' : 'OFF'} [T]`;
    $('#tglTimer').setAttribute('aria-pressed', String(on));
    renderHud();
  };
  const setSound = (on) => {
    sound.on = on;
    $('#tglSound').textContent = `SOM: ${on ? 'ON' : 'OFF'} [M]`;
    $('#tglSound').setAttribute('aria-pressed', String(on));
    $('#btnSound').textContent = on ? '🔊' : '🔇';
  };
  $('#tglTimer').addEventListener('click', () => setTimer(!state.timerOn));
  $('#tglSound').addEventListener('click', () => setSound(!sound.on));
  $('#btnSound').addEventListener('click', () => setSound(!sound.on));
  const peek = () => game.classList.toggle('peek');
  $('#btnPeek').addEventListener('click', peek);
  const fs = () => (document.fullscreenElement ? document.exitFullscreen() : game.requestFullscreen?.().catch(() => {}));
  $('#btnGameFs').addEventListener('click', fs);

  document.addEventListener('keydown', (e) => {
    if (!visible || e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (['1', '2', '3', '4'].includes(k) && screens.question.classList.contains('is-active') && !state.answered && !state.paused) {
      const b = optionsEl.children[+k - 1];
      b?.focus();
      state.selected = +k - 1;
      [...optionsEl.children].forEach((x, idx) => x.classList.toggle('is-selected', idx === state.selected));
      sfx.select();
    } else if (k === 'enter') {
      if (screens.intro.classList.contains('is-active') && document.activeElement?.tagName !== 'BUTTON') start();
      else if (screens.question.classList.contains('is-active') && !state.answered && state.selected >= 0 && document.activeElement?.classList.contains('opt') === false) {
        const b = optionsEl.children[state.selected];
        answer(+b.dataset.opt, b);
      }
    } else if (k === 'p') togglePause();
    else if (k === 'h') peek();
    else if (k === 'm') setSound(!sound.on);
    else if (k === 't' && !state.running) setTimer(!state.timerOn);
    else if (k === 'f') fs();
  });

  return {
    async enter() {
      visible = true;
      await ensureScene();
      if (!raf) raf = requestAnimationFrame(loop);
    },
    leave() {
      visible = false;
      togglePause(true);
    },
  };
}

// confete pixelado de conclusão
function confetti(canvas) {
  const g = canvas.getContext('2d');
  const W = (canvas.width = 240), H = (canvas.height = 180);
  const cols = ['#ff3d7f', '#36e0ff', '#ffd200', '#7dff4a', '#a066ff', '#ffffff'];
  const ps = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: -Math.random() * H, v: 0.6 + Math.random() * 1.4, c: cols[(Math.random() * cols.length) | 0], s: 1 + ((Math.random() * 3) | 0), w: Math.random() * 6 }));
  let n = 0;
  (function f() {
    g.clearRect(0, 0, W, H);
    ps.forEach((p) => {
      p.y += p.v;
      p.x += Math.sin((n + p.w * 10) / 10) * 0.5;
      if (p.y > H) p.y = -4;
      g.fillStyle = p.c;
      g.fillRect(p.x | 0, p.y | 0, p.s, p.s);
    });
    if (++n < 600) requestAnimationFrame(f);
    else g.clearRect(0, 0, W, H);
  })();
}
