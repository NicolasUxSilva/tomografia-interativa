// Texturas procedurais 64x64 em pixel art (sem fotos, sem filtros suaves).
import * as THREE from 'three';

const SIZE = 64;
const cache = new Map();

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function canvasTex(key, draw) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  draw(g, rng(hash(key)));
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

const css = (c) => (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c);

function shade(hex, f) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(f);
  return '#' + c.getHexString();
}

/** Ruído pixelado em duas tonalidades. */
export function noiseTex(base, amount = 0.15) {
  return canvasTex(`noise-${base}-${amount}`, (g, r) => {
    g.fillStyle = css(base);
    g.fillRect(0, 0, SIZE, SIZE);
    for (let y = 0; y < SIZE; y += 2)
      for (let x = 0; x < SIZE; x += 2) {
        const v = r();
        if (v < 0.25) g.fillStyle = shade(base, 1 - amount);
        else if (v > 0.8) g.fillStyle = shade(base, 1 + amount);
        else continue;
        g.fillRect(x, y, 2, 2);
      }
  });
}

/** Piso quadriculado. */
export function checkerTex(a, b, n = 8) {
  return canvasTex(`checker-${a}-${b}-${n}`, (g) => {
    const s = SIZE / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        g.fillStyle = css((x + y) % 2 ? a : b);
        g.fillRect(x * s, y * s, s, s);
      }
  });
}

/** Grade tipo painel/ladrilho com linhas. */
export function gridTex(base, line, n = 4) {
  return canvasTex(`grid-${base}-${line}-${n}`, (g, r) => {
    g.fillStyle = css(base);
    g.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = shade(base, 0.92 + r() * 0.16);
      g.fillRect(((r() * 32) | 0) * 2, ((r() * 32) | 0) * 2, 2, 2);
    }
    g.fillStyle = css(line);
    const s = SIZE / n;
    for (let i = 0; i < n; i++) {
      g.fillRect(i * s, 0, 1, SIZE);
      g.fillRect(0, i * s, SIZE, 1);
    }
  });
}

/** Madeira com veios. */
export function woodTex(base = 0x8a5a2b) {
  return canvasTex(`wood-${base}`, (g, r) => {
    g.fillStyle = css(base);
    g.fillRect(0, 0, SIZE, SIZE);
    for (let y = 0; y < SIZE; y += 2) {
      const off = Math.sin(y * 0.3) * 3;
      for (let x = 0; x < SIZE; x += 2) {
        if (((x + off + r() * 4) | 0) % 12 < 2) {
          g.fillStyle = shade(base, 0.75);
          g.fillRect(x, y, 2, 2);
        }
      }
    }
    g.fillStyle = shade(base, 0.6);
    for (let i = 0; i < SIZE; i += 16) g.fillRect(0, i, SIZE, 1);
  });
}

/** Tijolos. */
export function brickTex(base = 0xb5452f, mortar = 0xd9c8a9) {
  return canvasTex(`brick-${base}`, (g, r) => {
    g.fillStyle = css(mortar);
    g.fillRect(0, 0, SIZE, SIZE);
    for (let row = 0; row < 8; row++) {
      const off = row % 2 ? 8 : 0;
      for (let col = -1; col < 4; col++) {
        g.fillStyle = shade(base, 0.85 + r() * 0.3);
        g.fillRect(col * 16 + off + 1, row * 8 + 1, 14, 6);
      }
    }
  });
}

/** Faixas de alerta (amarelo/preto). */
export function hazardTex(a = 0xffd200, b = 0x1a1a1a) {
  return canvasTex(`hazard-${a}-${b}`, (g) => {
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        g.fillStyle = css(((x + y) >> 3) % 2 ? a : b);
        g.fillRect(x, y, 1, 1);
      }
  });
}

/** Tela de monitor com "fatia" tomográfica pixelada. */
export function ctSliceTex(variant = 0) {
  return canvasTex(`ctslice-${variant}`, (g, r) => {
    g.fillStyle = '#05070c';
    g.fillRect(0, 0, SIZE, SIZE);
    const cx = 32, cy = 32;
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        const dx = (x - cx) / 26, dy = (y - cy) / (variant === 1 ? 20 : 24);
        const d = Math.hypot(dx, dy);
        let v = -1;
        if (variant === 0) {
          // cabeça: crânio + cérebro
          if (d < 1 && d > 0.86) v = 250;
          else if (d <= 0.86) v = 120 + ((Math.sin(x * 0.9) + Math.cos(y * 0.8)) * 14) | 0;
          if (d < 0.18 && Math.abs(dx) < 0.25) v = 60;
        } else if (variant === 1) {
          // tórax: pulmões escuros, coluna, coração
          if (d < 1) v = 140;
          if (Math.hypot((x - 20) / 9, (y - 30) / 13) < 1) v = 30;
          if (Math.hypot((x - 44) / 9, (y - 30) / 13) < 1) v = 30;
          if (Math.hypot((x - 32) / 4, (y - 46) / 4) < 1) v = 245;
          if (Math.hypot((x - 34) / 7, (y - 26) / 7) < 1) v = 170;
          if (d < 1 && d > 0.92) v = 200;
        } else {
          // abdome
          if (d < 1) v = 130 + (r() * 20) | 0;
          if (Math.hypot((x - 22) / 10, (y - 28) / 8) < 1) v = 165;
          if (Math.hypot((x - 32) / 4, (y - 48) / 4) < 1) v = 245;
          if (Math.hypot((x - 44) / 5, (y - 34) / 6) < 1) v = 150;
        }
        if (v >= 0) {
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(x, y, 1, 1);
        }
      }
  });
}

/** Painel de controle com LEDs. */
export function panelTex(base = 0x2b3a55) {
  return canvasTex(`panel-${base}`, (g, r) => {
    g.fillStyle = css(base);
    g.fillRect(0, 0, SIZE, SIZE);
    const leds = ['#ff3355', '#33ff88', '#ffd200', '#33ccff'];
    for (let i = 0; i < 18; i++) {
      g.fillStyle = leds[(r() * 4) | 0];
      g.fillRect(4 + ((r() * 14) | 0) * 4, 4 + ((r() * 6) | 0) * 4, 2, 2);
    }
    g.fillStyle = shade(base, 0.6);
    g.fillRect(4, 36, 56, 22);
    g.fillStyle = '#9cf';
    for (let x = 6; x < 58; x += 2) g.fillRect(x, 46 + Math.round(Math.sin(x * 0.4) * 6), 2, 2);
  });
}

/** Pele/roupa simples com leve ruído — usada nos personagens. */
export function clothTex(base) {
  return noiseTex(base, 0.1);
}

/** Céu em degradê pixelado (dither por linhas). */
export function skyTex(top, bottom) {
  return canvasTex(`sky-${top}-${bottom}`, (g) => {
    const a = new THREE.Color(top), b = new THREE.Color(bottom);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const t = y / SIZE + (((x + y) % 2) * 0.04 - 0.02);
        const c = a.clone().lerp(b, Math.min(1, Math.max(0, t)));
        g.fillStyle = '#' + c.getHexString();
        g.fillRect(x, y, 1, 1);
      }
    }
  });
}

/** Ícone desenhado em pixel (sprite) a partir de uma matriz de strings. */
export function spriteTex(key, rows, palette) {
  return canvasTex(`sprite-${key}`, (g) => {
    const h = rows.length, w = rows[0].length;
    const s = Math.floor(SIZE / Math.max(w, h));
    const ox = ((SIZE - w * s) / 2) | 0, oy = ((SIZE - h * s) / 2) | 0;
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === '.' || ch === ' ') return;
        g.fillStyle = palette[ch];
        g.fillRect(ox + x * s, oy + y * s, s, s);
      })
    );
  });
}

export function disposeTextures() {
  for (const t of cache.values()) t.dispose();
  cache.clear();
}
