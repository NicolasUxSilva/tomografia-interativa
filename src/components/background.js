// Fundo animado com elementos geométricos pixelados (canvas em baixa resolução, ampliado sem suavização).
export function startBackground(canvas) {
  const g = canvas.getContext('2d');
  const SCALE = 4;
  const colors = ['#ff3d7f', '#36e0ff', '#ffd200', '#7dff4a', '#a066ff', '#ff8a1f'];
  let w = 0, h = 0;
  const shapes = Array.from({ length: 34 }, (_, i) => ({
    x: Math.random(), y: Math.random(), s: 2 + Math.floor(Math.random() * 5),
    v: 0.02 + Math.random() * 0.05, c: colors[i % colors.length], k: i % 3, ph: Math.random() * 6,
  }));
  function resize() {
    w = Math.ceil(innerWidth / SCALE);
    h = Math.ceil(innerHeight / SCALE);
    canvas.width = w;
    canvas.height = h;
  }
  addEventListener('resize', resize);
  resize();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = 0;
  function frame(ts) {
    if (ts - last > 66 || reduce) {
      last = ts;
      const t = ts / 1000;
      g.fillStyle = '#0a0630';
      g.fillRect(0, 0, w, h);
      // grade em perspectiva (chão)
      const hor = Math.floor(h * 0.62);
      g.fillStyle = '#1b0f5a';
      g.fillRect(0, hor, w, h - hor);
      g.fillStyle = '#ff3d7f';
      for (let i = 0; i < 12; i++) {
        const y = hor + Math.floor(Math.pow((i + (t * 0.6) % 1) / 12, 2) * (h - hor));
        g.fillRect(0, y, w, 1);
      }
      g.fillStyle = '#36e0ff';
      for (let i = -12; i <= 12; i++) {
        const x0 = w / 2 + i * 6, x1 = w / 2 + i * 40;
        for (let y = hor; y < h; y += 2) {
          const k = (y - hor) / (h - hor);
          g.fillRect(Math.round(x0 + (x1 - x0) * k), y, 1, 1);
        }
      }
      // formas flutuantes
      for (const s of shapes) {
        const x = Math.floor(s.x * w), y = Math.floor(((s.y + t * s.v) % 1) * hor);
        g.fillStyle = s.c;
        const sz = s.s + Math.round(Math.sin(t * 2 + s.ph));
        if (s.k === 0) g.fillRect(x, y, sz, sz);
        else if (s.k === 1) for (let r = 0; r < sz; r++) g.fillRect(x - r, y + r, r * 2 + 1, 1);
        else { g.fillRect(x - sz, y, sz * 2 + 1, 1); g.fillRect(x, y - sz, 1, sz * 2 + 1); }
      }
    }
    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
