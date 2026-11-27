// Kit de cena: câmera por frase, placas de texto 3D, ícones pixel art, fundos.
import * as THREE from 'three';
import { W, H, mat, glow, lerp, ease, clamp } from './core.js';
import { spriteTex } from './textures.js';

/** Cria cena + câmera vertical 9:16 com luzes básicas coloridas. */
export function stage({ bg = 0x101030, fog = null, fov = 55, hemi = [0xbfe3ff, 0x402060, 0.9], sun = [0xffffff, 1.1, [3, 6, 4]] } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  if (fog) scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
  scene.add(new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]));
  const d = new THREE.DirectionalLight(sun[0], sun[1]);
  d.position.set(...sun[2]);
  scene.add(d);
  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.05, 200);
  if (W > H) {
    // 16:9: o quadro é mais largo; aperta um pouco o campo vertical para manter os personagens grandes
    const base = camera.updateProjectionMatrix.bind(camera);
    camera.updateProjectionMatrix = () => {
      const f = camera.fov;
      camera.fov = f * 0.82;
      base();
      camera.fov = f;
    };
    camera.updateProjectionMatrix();
  }
  return { scene, camera, sunLight: d };
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _la = new THREE.Vector3(), _lb = new THREE.Vector3();

/**
 * Câmera que muda de enquadramento a cada frase da narração.
 * shots: [{p:[x,y,z], l:[x,y,z], fov?}]  — interpolação suave + leve deriva.
 */
export function shotCam(camera, shots, info, { dur = 1.1, drift = 0.15, pick } = {}) {
  const i = pick ? pick(info.cueIndex, info.lt) : Math.max(0, info.cueIndex);
  const prev = pick ? pick(info.cueIndex - 1, info.lt) : Math.max(0, info.cueIndex - 1);
  const A = shots[((prev % shots.length) + shots.length) % shots.length];
  const B = shots[((i % shots.length) + shots.length) % shots.length];
  const k = info.cueIndex <= 0 && info.cueLocal < 0 ? 1 : ease(info.cueLocal / dur);
  _a.fromArray(A.p); _b.fromArray(B.p);
  _la.fromArray(A.l); _lb.fromArray(B.l);
  camera.position.lerpVectors(_a, _b, k);
  const lt = info.lt;
  camera.position.x += Math.sin(lt * 0.37) * drift;
  camera.position.y += Math.sin(lt * 0.29 + 1) * drift * 0.6;
  _la.lerp(_lb, k);
  camera.lookAt(_la);
  const fa = A.fov || 55, fb = B.fov || 55;
  camera.fov = lerp(fa, fb, k);
  camera.updateProjectionMatrix();
}

/** Posiciona câmera diretamente (orbit simples). */
export function orbit(camera, target, radius, angle, height, fov) {
  camera.position.set(target[0] + Math.sin(angle) * radius, target[1] + height, target[2] + Math.cos(angle) * radius);
  camera.lookAt(target[0], target[1], target[2]);
  if (fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}

/** Placa 3D com texto pixelado (canvas pequeno, filtro nearest). */
export function textPlane(str, { color = '#ffffff', bg = null, h = 0.5, font = '"Press Start 2P"', px = 8, outline = '#000' } = {}) {
  const m = document.createElement('canvas').getContext('2d');
  m.font = `${px}px ${font}`;
  const tw = Math.ceil(m.measureText(str).width) + 4;
  const th = px + 6;
  const c = document.createElement('canvas');
  c.width = tw;
  c.height = th;
  const g = c.getContext('2d');
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, tw, th);
  }
  g.font = `${px}px ${font}`;
  g.textBaseline = 'top';
  if (outline) {
    g.fillStyle = outline;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) g.fillText(str, 2 + dx, 3 + dy);
  }
  g.fillStyle = color;
  g.fillText(str, 2, 3);
  const img = g.getImageData(0, 0, tw, th);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] > 100 ? 255 : 0;
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  const w = (h * tw) / th;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow(0xffffff, { map: t, transparent: true, side: THREE.DoubleSide }));
  mesh.userData.tex = t;
  return mesh;
}

// ---------------- Ícones pixel art (desenhados à mão em matriz) ----------------
const ICONS = {
  radiation: {
    rows: [
      '....yyyyyy....',
      '..yyyyyyyyyy..',
      '.yykkyyyykkyy.',
      '.ykkkkyykkkky.',
      'yykkkkyykkkkyy',
      'yykkkkkkkkkkyy',
      'yyyyykkkkyyyyy',
      'yyyyykkkkyyyyy',
      'yyyyyykkyyyyyy',
      'yyyyykkkkyyyyy',
      '.yyykkkkkkyyy.',
      '.yyykkkkkkyyy.',
      '..yyyykkyyyy..',
      '....yyyyyy....',
    ],
    pal: { y: '#ffd200', k: '#111111' },
  },
  brain: {
    rows: [
      '...pppppp...',
      '..pPpppPpp..',
      '.ppPppPppPp.',
      'pPppPppPpppp',
      'ppPppPpppPpp',
      'pppPpppPpppp',
      '.pppPppppPp.',
      '..pppppppp..',
      '......pp....',
      '......pp....',
    ],
    pal: { p: '#ff8ad8', P: '#c2409a' },
  },
  lungs: {
    rows: [
      '.....ww.....',
      '.....ww.....',
      '..rr.ww.rr..',
      '.rrrrwwrrrr.',
      'rrRrr..rrRrr',
      'rrRrr..rrRrr',
      'rrrRr..rRrrr',
      'rrrrr..rrrrr',
      'rrrr....rrrr',
      '.rr......rr.',
    ],
    pal: { r: '#ff5f7e', R: '#b8304f', w: '#ffffff' },
  },
  bone: {
    rows: [
      'ww........ww',
      'www......www',
      '.wwww..wwww.',
      '...wwwwww...',
      '....wwww....',
      '...wwwwww...',
      '.wwww..wwww.',
      'www......www',
      'ww........ww',
    ],
    pal: { w: '#fff6d8' },
  },
  brokenBone: {
    rows: [
      'ww..........',
      'www.........',
      '.wwww.......',
      '...www.r....',
      '.....r.ww...',
      '......wwww..',
      '.........www',
      '..........ww',
    ],
    pal: { w: '#fff6d8', r: '#ff3355' },
  },
  heart: {
    rows: [
      '.rr...rr.',
      'rrrr.rrrr',
      'rrRrrrrrr',
      'rRrrrrrrr',
      '.rrrrrrr.',
      '..rrrrr..',
      '...rrr...',
      '....r....',
    ],
    pal: { r: '#ff2d55', R: '#ffb3c4' },
  },
  tumor: {
    rows: [
      '..gggggg..',
      '.gggggggg.',
      'gggppggggg',
      'ggppppgggg',
      'ggppPppggg',
      'gggppppggg',
      'ggggppgggg',
      '.gggggggg.',
      '..gggggg..',
    ],
    pal: { g: '#7a7a8a', p: '#a066ff', P: '#ffe600' },
  },
  ambulance: {
    rows: [
      '....rr........',
      '.wwwwwwwwww...',
      '.wwwwrwwwwwww.',
      '.wwwrrrwwwbbww',
      '.wwwwrwwwwbbww',
      '.rrrrrrrrrrrrr',
      '.wwwwwwwwwwwww',
      '..kk.....kk...',
    ],
    pal: { w: '#ffffff', r: '#ff2d2d', b: '#36a0ff', k: '#111' },
  },
  gear: {
    rows: [
      '....oo....',
      '.o.oooo.o.',
      '.oooooooo.',
      '..oo..oo..',
      'ooo....ooo',
      'ooo....ooo',
      '..oo..oo..',
      '.oooooooo.',
      '.o.oooo.o.',
      '....oo....',
    ],
    pal: { o: '#ff9a1f' },
  },
  suitcase: {
    rows: [
      '...kkkk...',
      '...k..k...',
      'bbbbbbbbbb',
      'bBbbbbbbBb',
      'bBbbbbbbBb',
      'bBbbbbbbBb',
      'bBbbbbbbBb',
      'bbbbbbbbbb',
    ],
    pal: { b: '#2f6bff', B: '#9fc0ff', k: '#222' },
  },
  fossil: {
    rows: [
      '..wwww......',
      '.wkwwww.....',
      '.wwwwwww....',
      '..wwkkww....',
      '....wwwwwww.',
      '....w.w.w.w.',
      '...ww.w.w.ww',
    ],
    pal: { w: '#f2e2b8', k: '#3a2a10' },
  },
  rock: {
    rows: [
      '...ggggg...',
      '..gGggggg..',
      '.ggggcggGg.',
      'ggGgcccgggg',
      'gggggcgggGg',
      '.gGggggggg.',
      '..ggggggg..',
    ],
    pal: { g: '#8a7a6a', G: '#5a4a3a', c: '#36e0ff' },
  },
  magnet: {
    rows: [
      'rrr....bbb',
      'rrr....bbb',
      'rrr....bbb',
      'rrr....bbb',
      'rrrr..bbbb',
      '.rrrrbbbb.',
      '..rrrbbb..',
    ],
    pal: { r: '#ff2d2d', b: '#2f6bff' },
  },
  key: {
    rows: [
      '.yyy........',
      'y...y.......',
      'y...yyyyyyyy',
      'y...y...y.y.',
      '.yyy........',
    ],
    pal: { y: '#ffd200' },
  },
  earring: {
    rows: [
      '..y..',
      '.y.y.',
      '..y..',
      '..c..',
      '.ccc.',
      'ccccc',
      '.ccc.',
      '..c..',
    ],
    pal: { y: '#ffd200', c: '#36e0ff' },
  },
  zipper: {
    rows: [
      'ss.ss',
      '.sss.',
      'ss.ss',
      '.sss.',
      'ss.ss',
      '.sss.',
      '.sss.',
      '.s.s.',
      '.sss.',
    ],
    pal: { s: '#c8d0e0' },
  },
  eye: {
    rows: [
      '...wwwwww...',
      '.ww......ww.',
      'w...bbbb...w',
      'w..bbkkbb..w',
      'w...bbbb...w',
      '.ww......ww.',
      '...wwwwww...',
    ],
    pal: { w: '#ffffff', b: '#36e0ff', k: '#111' },
  },
  scalpel: {
    rows: [
      '.........ss',
      '........sss',
      '.......sss.',
      '......sss..',
      '.....ss....',
      '....bb.....',
      '...bb......',
      '..bb.......',
      '.bb........',
    ],
    pal: { s: '#dfe8ff', b: '#2f6bff' },
  },
  atom: {
    rows: [
      '....cc....',
      '...c..c...',
      'cc.c..c.cc',
      '.cccccccc.',
      '...cyyc...',
      '...cyyc...',
      '.cccccccc.',
      'cc.c..c.cc',
      '...c..c...',
      '....cc....',
    ],
    pal: { c: '#36e0ff', y: '#ffd200' },
  },
  cross: {
    rows: [
      '...rrr...',
      '...rrr...',
      '...rrr...',
      'rrrrrrrrr',
      'rrrrrrrrr',
      'rrrrrrrrr',
      '...rrr...',
      '...rrr...',
      '...rrr...',
    ],
    pal: { r: '#ff2d55' },
  },
  book: {
    rows: [
      'gggggggggg',
      'gwwwwwwwwg',
      'gwkkkkkkwg',
      'gwwwwwwwwg',
      'gwkkkkkwwg',
      'gwwwwwwwwg',
      'gggggggggg',
    ],
    pal: { g: '#00e08a', w: '#ffffff', k: '#555' },
  },
  bulb: {
    rows: [
      '..yyyy..',
      '.yyyyyy.',
      'yyyWyyyy',
      'yyWyyyyy',
      '.yyyyyy.',
      '..yyyy..',
      '..ssss..',
      '..ssss..',
    ],
    pal: { y: '#ffe600', W: '#ffffff', s: '#888' },
  },
  check: {
    rows: [
      '.......gg',
      '......ggg',
      'gg...ggg.',
      'ggg.ggg..',
      '.ggggg...',
      '..ggg....',
    ],
    pal: { g: '#33ff88' },
  },
  puzzle: {
    rows: [
      '...pp.....',
      'pppppppp..',
      'pppppppppp',
      'pppppppp..',
      '.pp.pppp..',
      'pppppppp..',
      'pppppppp..',
    ],
    pal: { p: '#a066ff' },
  },
};

export function iconTex(name) {
  const ic = ICONS[name];
  return spriteTex(name, ic.rows, ic.pal);
}

/** Ícone como “billboard” 3D. */
export function icon(name, size = 0.6) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), glow(0xffffff, { map: iconTex(name), transparent: true, side: THREE.DoubleSide }));
  return m;
}

/** Desenha ícone direto no overlay 2D. */
export function drawIcon(g, name, x, y, scale = 2) {
  const ic = ICONS[name];
  ic.rows.forEach((row, yy) =>
    [...row].forEach((ch, xx) => {
      if (ch === '.') return;
      g.fillStyle = ic.pal[ch];
      g.fillRect(Math.round(x + xx * scale), Math.round(y + yy * scale), scale, scale);
    })
  );
  return { w: ic.rows[0].length * scale, h: ic.rows.length * scale };
}

/** Campo de cubinhos/estrelas flutuantes coloridos (fundo geométrico). */
export function confetti(n = 60, spread = 14, colors = [0xff3d7f, 0x36e0ff, 0xffd200, 0x7dff4a, 0xa066ff], size = 0.12, seed = 7) {
  const G = new THREE.Group();
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const geos = [new THREE.OctahedronGeometry(size), new THREE.TetrahedronGeometry(size), new THREE.BoxGeometry(size, size, size)];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geos[i % 3], glow(colors[i % colors.length]));
    m.position.set((r() - 0.5) * spread, r() * spread * 0.8 - 1, (r() - 0.5) * spread - 3);
    m.userData.spin = r() * 2 + 0.5;
    m.userData.phase = r() * 6;
    m.userData.baseY = m.position.y;
    G.add(m);
  }
  G.userData.update = (t) => {
    G.children.forEach((m) => {
      m.rotation.x = t * m.userData.spin;
      m.rotation.y = t * m.userData.spin * 0.7;
      m.position.y = m.userData.baseY + Math.sin(t + m.userData.phase) * 0.2;
    });
  };
  return G;
}

/** Busca o instante (relativo ao segmento) em que uma palavra é dita. */
export function makeAt(seg) {
  const norm = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]/g, '');
  return (word, fallbackFrac = 0.5, nth = 0, after = 0) => {
    const w = norm(word);
    let count = 0;
    for (const x of seg.words) {
      const lt = x.s - seg.offset;
      if (lt < after) continue;
      if (x.w === w || (w.length > 4 && x.w.startsWith(w))) {
        if (count === nth) return lt;
        count++;
      }
    }
    return seg.duration * fallbackFrac;
  };
}

export { clamp };
