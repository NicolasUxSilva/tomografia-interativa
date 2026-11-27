// Página usada apenas pelo script de renderização (scripts/render.mjs) e para pré-visualização.
// ?t=SEGUNDOS mostra um frame; ?play=1 reproduz em tempo real.
import '@fontsource/press-start-2p/latin.css';
import '@fontsource/press-start-2p/latin-ext.css';
import '@fontsource/vt323/latin.css';
import '@fontsource/vt323/latin-ext.css';
import { Director, timeline } from './director.js';
import { setResolution } from './engine/core.js';

// ?orient=land → versão horizontal 16:9 (PC)
if (new URLSearchParams(location.search).get('orient') === 'land') setResolution(640, 360);

const canvas = document.getElementById('out');
let director;

async function init() {
  await Promise.all([document.fonts.load('16px VT323'), document.fonts.load('8px "Press Start 2P"'), document.fonts.load('16px VT323', 'ÁÉÍÓÚÇÃÕáéíóúçãõ')]);
  director = new Director(canvas);
  // ?subs=0 → vídeo sem legenda gravada (o site desenha a legenda nítida por cima)
  director.burnSubtitles = new URLSearchParams(location.search).get('subs') !== '0';
  window.__timeline = timeline;
  window.__ready = true;
}

/** Renderiza frames [f0, f1) e envia RGBA bruto ao servidor local. */
window.__renderRange = async (job, f0, f1, fps) => {
  const ctx = canvas.getContext('2d');
  for (let f = f0; f < f1; f++) {
    director.frame(f / fps);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const r = await fetch(`/__frame/${job}`, { method: 'POST', body: img.data.buffer });
    if (!r.ok) throw new Error('frame upload failed ' + r.status);
  }
  return f1 - f0;
};

window.__frameAt = (t) => director.frame(t);

init().then(() => {
  const q = new URLSearchParams(location.search);
  if (q.has('t')) director.frame(parseFloat(q.get('t')));
  if (q.has('play')) {
    const t0 = performance.now() - parseFloat(q.get('play') || 0) * 1000;
    const loop = () => { director.frame((performance.now() - t0) / 1000); requestAnimationFrame(loop); };
    loop();
  }
});
