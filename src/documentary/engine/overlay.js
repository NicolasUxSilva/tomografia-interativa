// Camada 2D: texto pixelado nítido (sem suavização), legendas, rótulos com setas e HUD.
import { W, H, clamp, easeOut, easeBack } from './core.js';

export const FONT_TEXT = 'VT323';
export const FONT_TITLE = '"Press Start 2P"';

const cache = new Map();

/** Renderiza texto em canvas próprio com alfa binarizado (pixels duros). */
function textBitmap(text, { font = FONT_TEXT, size = 16, color = '#fff', outline = '#000', shadow = true } = {}) {
  const key = [text, font, size, color, outline, shadow].join('|');
  if (cache.has(key)) return cache.get(key);
  const m = document.createElement('canvas').getContext('2d');
  m.font = `${size}px ${font}`;
  const tw = Math.ceil(m.measureText(text).width) + 4;
  const th = Math.ceil(size * 1.25) + 4;
  const c = document.createElement('canvas');
  c.width = Math.max(1, tw);
  c.height = th;
  const g = c.getContext('2d');
  g.font = `${size}px ${font}`;
  g.textBaseline = 'top';
  g.fillStyle = color;
  g.fillText(text, 2, 2);
  // binariza alfa
  const img = g.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) d[i + 3] = d[i + 3] > 110 ? 255 : 0;
  // contorno de 1px
  if (outline) {
    const src = new Uint8ClampedArray(d);
    const o = hexRgb(outline);
    const w = c.width, h = c.height;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (src[i + 3]) continue;
        let hit = false;
        for (let dy = -1; dy <= (shadow ? 2 : 1) && !hit; dy++)
          for (let dx = -1; dx <= 1 && !hit; dx++) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            if (src[(yy * w + xx) * 4 + 3]) hit = true;
          }
        if (hit) {
          d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255;
        }
      }
  }
  g.putImageData(img, 0, 0);
  if (cache.size > 600) cache.clear();
  cache.set(key, c);
  return c;
}

function hexRgb(h) {
  const n = parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function measure(text, opts = {}) {
  return textBitmap(text, opts).width - 4;
}

export function text(g, str, x, y, opts = {}) {
  const b = textBitmap(str, opts);
  let px = x;
  if (opts.align === 'center') px = x - (b.width - 4) / 2;
  else if (opts.align === 'right') px = x - (b.width - 4);
  g.drawImage(b, Math.round(px) - 2, Math.round(y) - 2);
  return b.width - 4;
}

/** Retângulo com borda pixelada de “janela de videogame”. */
export function panel(g, x, y, w, h, { fill = 'rgba(8,10,40,0.82)', border = '#ffffff', accent = '#ff3d7f' } = {}) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  g.fillStyle = fill;
  g.fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle = border;
  g.fillRect(x + 2, y, w - 4, 1);
  g.fillRect(x + 2, y + h - 1, w - 4, 1);
  g.fillRect(x, y + 2, 1, h - 4);
  g.fillRect(x + w - 1, y + 2, 1, h - 4);
  g.fillRect(x + 1, y + 1, 1, 1);
  g.fillRect(x + w - 2, y + 1, 1, 1);
  g.fillRect(x + 1, y + h - 2, 1, 1);
  g.fillRect(x + w - 2, y + h - 2, 1, 1);
  g.fillStyle = accent;
  g.fillRect(x + 3, y + h, w - 6, 1);
}

/** Linha pixelada (Bresenham). */
export function line(g, x0, y0, x1, y1, color = '#fff', dash = 0) {
  x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, n = 0;
  g.fillStyle = color;
  for (;;) {
    if (!dash || ((n / dash) | 0) % 2 === 0) g.fillRect(x0, y0, 1, 1);
    n++;
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

/** Rótulo com linha guia e marcador no ponto (setas/etiquetas da vista explodida). */
export function label(g, str, ax, ay, lx, ly, { color = '#ffd200', k = 1, size = 16 } = {}) {
  if (k <= 0) return;
  const kk = easeOut(k);
  const ex = Math.round(ax + (lx - ax) * kk), ey = Math.round(ay + (ly - ay) * kk);
  line(g, ax, ay, ex, ey, color);
  g.fillStyle = color;
  g.fillRect(ax - 2, ay - 2, 5, 5);
  g.fillStyle = '#000';
  g.fillRect(ax - 1, ay - 1, 3, 3);
  if (k < 0.5) return;
  const w = measure(str, { size }) + 8;
  const left = lx > ax ? ex : ex - w;
  const bx = clamp(left, 2, W - w - 2);
  panel(g, bx, ey - 9, w, 17, { fill: 'rgba(0,0,0,0.85)', border: color, accent: color });
  text(g, str, bx + 4, ey - 8, { size, color: '#fff', outline: null });
}

/** Seta pixelada apontando para (x,y), vindo de cima. */
export function arrowDown(g, x, y, color = '#ff3d7f', bob = 0) {
  y = Math.round(y - 4 - bob);
  g.fillStyle = color;
  for (let i = 0; i < 6; i++) g.fillRect(x - i, y - i, i * 2 + 1, 1);
  g.fillRect(x - 1, y - 12, 3, 7);
}

/** Legenda com palavras-chave destacadas e animação de entrada/saída. */
export function subtitle(g, cue, now) {
  if (!cue) return;
  const inK = clamp((now - cue.start) / 0.18);
  const outK = clamp((cue.end - now) / 0.12);
  const k = Math.min(inK, outK);
  if (k <= 0) return;
  const lines = layoutCue(cue);
  const lh = 15;
  const bh = lines.length * lh + 9;
  const bw = W - 20;
  const by = H - 22 - bh + Math.round((1 - easeBack(inK)) * 10);
  const visibleH = Math.max(3, Math.round(bh * (outK < 1 ? outK : 1)));
  g.save();
  g.beginPath();
  g.rect(0, by + (bh - visibleH) / 2, W, visibleH);
  g.clip();
  panel(g, 10, by, bw, bh, { fill: 'rgba(6,6,28,0.84)', border: '#ffffff', accent: cue.accent || '#36e0ff' });
  lines.forEach((ln, i) => {
    let x = W / 2 - ln.width / 2;
    ln.parts.forEach((p) => {
      x += text(g, p.t, x, by + 4 + i * lh, { size: 16, color: p.hl ? cue.hl || '#ffd200' : '#ffffff', outline: '#000' });
    });
  });
  g.restore();
}

const layoutCache = new Map();
function layoutCue(cue) {
  if (layoutCache.has(cue.id)) return layoutCache.get(cue.id);
  const words = cue.text.split(/\s+/).filter(Boolean);
  const hl = new Set((cue.keywords || []).map((w) => norm(w)));
  const maxW = W - 36;
  const lines = [];
  let cur = { parts: [], width: 0 };
  const space = measure(' ', { size: 16 }) || 4;
  for (const w of words) {
    const isHl = hl.has(norm(w));
    const ww = measure(w, { size: 16 });
    if (cur.parts.length && cur.width + space + ww > maxW) {
      lines.push(cur);
      cur = { parts: [], width: 0 };
    }
    if (cur.parts.length) {
      cur.parts.push({ t: ' ', hl: false });
      cur.width += space;
    }
    cur.parts.push({ t: w, hl: isHl });
    cur.width += ww;
  }
  if (cur.parts.length) lines.push(cur);
  // mescla partes adjacentes do mesmo estilo
  for (const ln of lines) {
    const merged = [];
    for (const p of ln.parts) {
      const last = merged[merged.length - 1];
      if (last && last.hl === p.hl) last.t += p.t;
      else merged.push({ ...p });
    }
    ln.parts = merged;
    ln.width = merged.reduce((s, p) => s + measure(p.t, { size: 16 }), 0);
  }
  layoutCache.set(cue.id, lines);
  return lines;
}

export function norm(w) {
  return w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]/g, '');
}

/** HUD de videogame: capítulo, barra de progresso, contador. */
export function hud(g, { chapter, title, color = '#ff3d7f', progress = 0, t = 0 }) {
  const label = `${String(chapter).padStart(2, '0')}`;
  panel(g, 6, 6, 26, 18, { fill: color, border: '#fff', accent: '#000' });
  text(g, label, 19, 9, { size: 16, color: '#fff', outline: '#000', align: 'center' });
  const tw = measure(title, { size: 16 }) + 10;
  panel(g, 34, 6, tw, 18, { fill: 'rgba(0,0,0,0.75)', border: color, accent: color });
  text(g, title, 39, 8, { size: 16, color: '#fff', outline: null });
  // barra de progresso do capítulo
  g.fillStyle = 'rgba(0,0,0,0.6)';
  g.fillRect(6, 28, W - 12, 3);
  g.fillStyle = color;
  g.fillRect(6, 28, Math.round((W - 12) * clamp(progress)), 3);
  // “REC” piscando
  if (Math.floor(t * 2) % 2 === 0) {
    g.fillStyle = '#ff2d2d';
    g.fillRect(W - 40, 11, 6, 6);
  }
  text(g, 'TC', W - 30, 8, { size: 16, color: '#fff', outline: '#000' });
}

/** Título grande de capítulo (cartela de transição). */
export function bigTitle(g, lines, y, { color = '#fff', size = 16, k = 1, font = FONT_TITLE, outline = '#000' } = {}) {
  lines.forEach((ln, i) => {
    const kk = clamp(k * 1.6 - i * 0.25);
    if (kk <= 0) return;
    const off = Math.round((1 - easeBack(kk)) * 30);
    text(g, ln, W / 2, y + i * (size + 8) + off, { font, size, color: Array.isArray(color) ? color[i % color.length] : color, outline, align: 'center' });
  });
}

/** Caixa de informação (equações, valores) estilo HUD. */
export function infoBox(g, x, y, lines, { color = '#36e0ff', k = 1, size = 16, w } = {}) {
  if (k <= 0) return;
  const width = w || Math.max(...lines.map((l) => measure(typeof l === 'string' ? l : l.t, { size }))) + 12;
  const lh = size - 2;
  const h = lines.length * lh + 8;
  const vis = Math.round(h * easeOut(k));
  g.save();
  g.beginPath();
  g.rect(x - 1, y - 1, width + 2, vis + 2);
  g.clip();
  panel(g, x, y, width, h, { fill: 'rgba(0,0,0,0.82)', border: color, accent: color });
  lines.forEach((l, i) => {
    const o = typeof l === 'string' ? { t: l } : l;
    text(g, o.t, x + 6, y + 3 + i * lh, { size, color: o.c || '#fff', outline: null });
  });
  g.restore();
}

export function clear(g) {
  g.clearRect(0, 0, W, H);
}

/** Barra de escala de cinza (Hounsfield/atenuação). */
export function grayBar(g, x, y, w, h) {
  for (let i = 0; i < w; i++) {
    const v = Math.round((i / (w - 1)) * 7) / 7;
    const c = Math.round(v * 255);
    g.fillStyle = `rgb(${c},${c},${c})`;
    g.fillRect(x + i, y, 1, h);
  }
  g.fillStyle = '#fff';
  g.fillRect(x - 1, y - 1, w + 2, 1);
  g.fillRect(x - 1, y + h, w + 2, 1);
  g.fillRect(x - 1, y, 1, h);
  g.fillRect(x + w, y, 1, h);
}
