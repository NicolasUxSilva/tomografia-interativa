// Legendas em alta resolução desenhadas SOBRE o vídeo (texto real, fonte VT323).
// Mantém a identidade da legenda do documentário (caixa escura, borda branca, palavras-chave
// coloridas, entrada animada), mas fica nítida em qualquer tamanho de tela e em tela cheia.
import timeline from '../documentary/timeline.json';

const norm = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]/g, '');
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// todas as legendas em ordem, com a cor do capítulo
const CUES = timeline.segments.flatMap((s) =>
  s.cues.map((c) => {
    const kw = new Set((c.keywords || []).map(norm));
    const html = c.text
      .split(/(\s+)/)
      .map((w) => (w.trim() && kw.has(norm(w)) ? `<mark>${esc(w)}</mark>` : esc(w)))
      .join('');
    return { start: c.start, end: c.end, html, color: s.color, id: c.id };
  })
);

function cueAt(t) {
  let lo = 0, hi = CUES.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (CUES[mid].start <= t) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  const c = CUES[found];
  return c && t < c.end ? c : null;
}

export function setupSubtitles(video, box, toggleBtn) {
  const line = box.querySelector('.cc-line');
  let current = null;
  let enabled = true;
  try { enabled = localStorage.getItem('tc-cc') !== 'off'; } catch { /* sem storage */ }

  function render() {
    const c = enabled ? cueAt(video.currentTime) : null;
    if (c === current) return;
    current = c;
    if (!c) {
      box.classList.remove('is-on');
      return;
    }
    line.innerHTML = c.html;
    box.style.setProperty('--cc-accent', c.color);
    box.classList.remove('is-on');
    void box.offsetWidth; // reinicia a animação de entrada
    box.classList.add('is-on');
  }

  let raf = 0;
  const loop = () => {
    render();
    raf = video.paused ? 0 : requestAnimationFrame(loop);
  };
  video.addEventListener('play', () => { if (!raf) raf = requestAnimationFrame(loop); });
  ['timeupdate', 'seeked', 'loadedmetadata', 'pause'].forEach((e) => video.addEventListener(e, render));

  function setEnabled(on) {
    enabled = on;
    try { localStorage.setItem('tc-cc', on ? 'on' : 'off'); } catch { /* sem storage */ }
    toggleBtn.classList.toggle('is-off', !on);
    toggleBtn.setAttribute('aria-pressed', String(on));
    current = undefined;
    render();
  }
  toggleBtn.addEventListener('click', () => setEnabled(!enabled));
  setEnabled(enabled);
}
