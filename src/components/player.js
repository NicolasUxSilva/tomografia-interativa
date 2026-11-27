// Player do documentário com controles próprios, lista de capítulos e
// detecção do fim do vídeo → transição animada com o botão JOGAR AGORA.
import timeline from '../documentary/timeline.json';
import { VIDEO_URL, VIDEO_URL_WIDE, wideQuery, fmtTime, $ } from '../utils/config.js';
import { setupSubtitles } from './subtitles.js';

export function setupPlayer({ onPlayNow }) {
  const video = $('#video');
  const bigPlay = $('#bigPlay');
  const btnPlay = $('#btnPlay');
  const btnMute = $('#btnMute');
  const btnFs = $('#btnFs');
  const seek = $('#seek');
  const fill = $('#seekFill');
  const head = $('#seekHead');
  const time = $('#time');
  const endOverlay = $('#endOverlay');
  const nowPlaying = $('#nowPlaying');
  const list = $('#chapters');
  const marks = $('#seekChapters');

  // escolhe a orientação do vídeo conforme a tela (troca mantendo a posição se a tela mudar)
  function applyFormat() {
    const wide = wideQuery.matches;
    document.body.classList.toggle('is-wide', wide);
    const src = wide ? VIDEO_URL_WIDE : VIDEO_URL;
    if (video.getAttribute('src') === src) return;
    const t = video.currentTime || 0;
    const wasPlaying = !video.paused;
    video.poster = wide ? '/video/poster-16x9.png' : '/video/poster.png';
    video.src = src;
    if (t > 0) video.addEventListener('loadedmetadata', () => { video.currentTime = t; if (wasPlaying) video.play().catch(() => {}); }, { once: true });
  }
  applyFormat();
  setupSubtitles(video, $('#cc'), $('#btnCC'));
  wideQuery.addEventListener('change', applyFormat);
  const total = () => (isFinite(video.duration) && video.duration > 0 ? video.duration : timeline.total);

  // capítulos (intro + 8 trechos; o áudio de Hounsfield integra o capítulo 01)
  const chapters = timeline.segments.map((s) => ({ ...s, start: s.cardStart }));
  chapters.forEach((c) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.style.setProperty('--c', c.color);
    b.innerHTML = `<span class="num">${c.chapter}</span><span>${c.title}</span><span class="dur">${fmtTime(c.duration)}</span>`;
    b.addEventListener('click', () => {
      video.currentTime = c.start + 0.05;
      play();
    });
    li.appendChild(b);
    list.appendChild(li);
    c.btn = b;
    const m = document.createElement('i');
    m.style.left = `${(c.start / timeline.total) * 100}%`;
    marks.appendChild(m);
  });

  function play() {
    endOverlay.hidden = true;
    video.play().catch(() => {});
  }
  function toggle() {
    video.paused ? play() : video.pause();
  }
  bigPlay.addEventListener('click', play);
  btnPlay.addEventListener('click', toggle);
  video.addEventListener('click', toggle);
  video.addEventListener('play', () => { bigPlay.hidden = true; btnPlay.textContent = '❚❚'; btnPlay.setAttribute('aria-label', 'Pausar'); });
  video.addEventListener('pause', () => { btnPlay.textContent = '▶'; btnPlay.setAttribute('aria-label', 'Reproduzir'); });
  btnMute.addEventListener('click', () => {
    video.muted = !video.muted;
    btnMute.textContent = video.muted ? '🔇' : '🔊';
  });
  btnFs.addEventListener('click', () => {
    const el = $('.console-screen');
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => video.webkitEnterFullscreen?.());
    else video.webkitEnterFullscreen?.();
  });

  function update() {
    const t = video.currentTime;
    const p = Math.min(1, t / total());
    fill.style.width = `${p * 100}%`;
    head.style.left = `${p * 100}%`;
    seek.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    time.textContent = `${fmtTime(t)} / ${fmtTime(total())}`;
    let cur = null;
    chapters.forEach((c) => {
      const on = t >= c.start && t < c.end;
      c.btn.classList.toggle('is-current', on);
      if (on) cur = c;
    });
    nowPlaying.textContent = cur ? `▶ CAPÍTULO ${cur.chapter} · ${cur.title}` : t < timeline.intro ? '▶ ABERTURA' : t > 1 ? '▶ ENCERRAMENTO' : 'CAPÍTULO —';
  }
  video.addEventListener('timeupdate', update);
  video.addEventListener('loadedmetadata', update);

  // barra de progresso arrastável (mouse/touch) + teclado
  const seekTo = (clientX) => {
    const r = seek.getBoundingClientRect();
    video.currentTime = Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * total();
    update();
  };
  seek.addEventListener('pointerdown', (e) => {
    seek.setPointerCapture(e.pointerId);
    seekTo(e.clientX);
    const move = (ev) => seekTo(ev.clientX);
    seek.addEventListener('pointermove', move);
    seek.addEventListener('pointerup', () => seek.removeEventListener('pointermove', move), { once: true });
  });
  seek.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') video.currentTime += 5;
    if (e.key === 'ArrowLeft') video.currentTime -= 5;
  });

  // ---- fim do vídeo: transição animada + JOGAR AGORA (não inicia o jogo sozinho) ----
  video.addEventListener('ended', () => {
    endOverlay.hidden = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    $('#playNow').focus({ preventScroll: true });
  });
  $('#playNow').addEventListener('click', () => onPlayNow());
  $('#rewatch').addEventListener('click', () => {
    video.currentTime = 0;
    play();
  });
  video.addEventListener('error', () => ($('#videoError').hidden = false));

  return { pause: () => video.pause(), video };
}
