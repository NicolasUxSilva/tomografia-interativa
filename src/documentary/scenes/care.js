// CENA 7 — CUIDADOS COM A TOMOGRAFIA
// O áudio deste capítulo explica, com cuidado, como LER a imagem: diferenças de brilho e
// tonalidade conforme a passagem da radiação (osso = branco/denso; ar = escuro; tecidos moles =
// cinza/intermediário). Cenário próprio: sala de laudos amarela/azul, com negatoscópio gigante,
// radiologista, placas de sinalização e um “medidor” de absorção × brilho.
import * as THREE from 'three';
import { mat, glow, span, ease, easeBack, lerp, pulse, toScreen, clamp, W } from '../engine/core.js';
import { stage, shotCam, textPlane, icon, confetti, drawIcon } from '../engine/kit.js';
import { mesh, box, cyl, person, pose, sign, room } from '../engine/models.js';
import { gridTex, checkerTex, hazardTex } from '../engine/textures.js';
import * as O from '../engine/overlay.js';

export default function care({ seg, at }) {
  const { scene, camera } = stage({ bg: 0x101a40, hemi: [0xfff4c0, 0x203060, 1.05] });
  const T = {
    brilho: at('brilho', 0.05),
    material: at('material', 0.15),
    ossos: at('ossos', 0.26),
    escuras: at('escuras', 0.36),
    cinz: at('acinzentadas', 0.52),
    resumo: at('resumindo', 0.71),
    atravessar: at('atravessar', 0.85),
    ident: at('identificar', 0.95),
  };

  const rm = room({ floor: checkerTex(0xffe600, 0x2f6bff, 4), wall: gridTex(0x1d2a6a, 0xffe600, 4), w: 8, d: 8, h: 4.5 });
  scene.add(rm);
  const stripe = mesh(new THREE.PlaneGeometry(8, 0.3), mat(0xffffff, { map: hazardTex() }), 0, 0.4, -3.98);
  stripe.material.map.repeat.set(8, 0.3);
  scene.add(stripe);

  // negatoscópio / painel de leitura com 3 regiões (canvas desenhado)
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const cg = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Group();
  board.add(mesh(box(3.0, 3.0, 0.15), mat(0x222244)));
  const img = mesh(new THREE.PlaneGeometry(2.7, 2.7), glow(0xffffff, { map: tex }), 0, 0, 0.09);
  board.add(img);
  board.position.set(0, 2.2, -3.6);
  scene.add(board);

  // radiologista + cadeira
  const rad = person({ coat: 0xffffff, shirt: 0x2f6bff, pants: 0x1a1a3a, hair: 0x3b2414, glasses: true, hairStyle: 'long' });
  rad.position.set(2.3, 0, -2.2);
  rad.rotation.y = -0.6;
  scene.add(rad);
  const ptr = mesh(cyl(0.015, 0.015, 0.8, 4), glow(0xff3d7f), 0, 0, 0);
  scene.add(ptr);

  // blocos 3D: osso (denso), tecido mole, ar — com raios atravessando
  const samples = [
    { name: 'OSSO', col: 0xfff6d8, pass: 0.1, x: -1.6, t: () => T.ossos },
    { name: 'TECIDO MOLE', col: 0xff6a8a, pass: 0.5, x: 0, t: () => T.cinz },
    { name: 'AR', col: 0x36a0ff, pass: 0.95, x: 1.6, t: () => T.escuras },
  ].map((s) => {
    const g = new THREE.Group();
    const b = mesh(box(0.7, 0.7, 0.7), mat(s.col, { transparent: s.name === 'AR', opacity: s.name === 'AR' ? 0.35 : 1 }));
    g.add(b);
    const ray = mesh(box(1.6, 0.08, 0.08), glow(0xffe600, { transparent: true, opacity: 0.9, additive: true }), -1.0, 0, 0);
    const out = mesh(box(1.2, 0.08, 0.08), glow(0xffe600, { transparent: true, opacity: 0.9 * s.pass, additive: true }), 0.95, 0, 0);
    g.add(ray, out);
    const det = mesh(box(0.1, 0.5, 0.5), mat(0x22e3a0, { emissive: 0x000000 }), 1.6, 0, 0);
    g.add(det);
    g.position.set(-0.4, 0.9, 0.8);
    g.scale.setScalar(0.001);
    scene.add(g);
    return { ...s, g, b, out, det };
  });

  // placas de sinalização (ícones)
  const signs = [
    sign(iconTexFor('eye'), 0xffe600, 0.6),
    sign(iconTexFor('bone'), 0xffffff, 0.6),
    sign(iconTexFor('lungs'), 0x36a0ff, 0.6),
  ];
  signs.forEach((s, i) => {
    s.position.set(-3.95, 2.6 - i * 0.9, -1.5 + i * 0.4);
    s.rotation.y = Math.PI / 2;
    scene.add(s);
  });

  const conf = confetti(50, 12, [0xffe600, 0x2f6bff, 0xffffff]);
  scene.add(conf);

  const shots = [
    { p: [0, 2.4, 3.6], l: [0, 2.0, -3.0], fov: 55 },
    { p: [2.8, 2.0, 1.6], l: [0.4, 1.6, -2.0], fov: 50 },
    { p: [-2.6, 2.6, 2.4], l: [0, 1.8, -3.0], fov: 50 },
    { p: [0.2, 1.6, 3.4], l: [-0.4, 1.0, 0.8], fov: 50 },
  ];

  function drawBoard(lt) {
    // imagem tomográfica de tórax estilizada; regiões citadas “acendem”
    cg.fillStyle = '#04060a';
    cg.fillRect(0, 0, 64, 64);
    const hlB = lt > T.ossos - 0.3 && lt < T.ossos + 4;
    const hlA = lt > T.escuras - 0.3 && lt < T.escuras + 4;
    const hlS = lt > T.cinz - 0.3 && lt < T.cinz + 5;
    const blink = Math.floor(lt * 4) % 2 === 0;
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const dx = (x - 32) / 28, dy = (y - 32) / 22;
        if (dx * dx + dy * dy > 1) continue;
        let v = 130; // tecidos moles
        let kind = 's';
        if (Math.hypot((x - 20) / 9, (y - 30) / 12) < 1 || Math.hypot((x - 44) / 9, (y - 30) / 12) < 1) { v = 25; kind = 'a'; }
        if (Math.hypot((x - 32) / 4, (y - 47) / 4) < 1 || (dx * dx + dy * dy > 0.86)) { v = 245; kind = 'b'; }
        let r = v, g2 = v, b = v;
        if (blink && ((kind === 'b' && hlB) || (kind === 'a' && hlA) || (kind === 's' && hlS))) {
          if (kind === 'b') [r, g2, b] = [255, 230, 0];
          if (kind === 'a') [r, g2, b] = [54, 160, 255];
          if (kind === 's') [r, g2, b] = [255, 106, 138];
        }
        cg.fillStyle = `rgb(${r},${g2},${b})`;
        cg.fillRect(x, y, 1, 1);
      }
    tex.needsUpdate = true;
  }

  let lastDraw = -1;
  return {
    scene,
    camera,
    update(info) {
      const { lt } = info;
      shotCam(camera, shots, info, { dur: 1.1, drift: 0.12 });
      conf.userData.update(lt);
      const key = Math.floor(lt * 4);
      if (key !== lastDraw) {
        drawBoard(lt);
        lastDraw = key;
      }
      pose(rad, { pose: Math.floor(lt / 3) % 2 ? 'point' : 'talk', t: lt, talk: 0.7 });
      // ponteiro laser
      ptr.position.set(1.2, 1.9, -2.4);
      ptr.rotation.set(0.9, 0, 0.8 + Math.sin(lt * 1.5) * 0.3);
      samples.forEach((s, i) => {
        const t0 = s.t();
        const k = span(lt, t0 - 0.5, t0 + 0.3) * (1 - span(lt, t0 + 4.5, t0 + 5)) + (lt > T.resumo - 0.5 ? span(lt, T.resumo - 0.5 + i * 0.3, T.resumo + i * 0.3) : 0);
        s.g.scale.setScalar(Math.max(0.001, easeBack(clamp(k))));
        s.g.position.y = lt > T.resumo - 0.5 ? 0.6 + i * 0.85 : 0.9;
        s.g.position.x = lt > T.resumo - 0.5 ? -2.2 : -0.4;
        s.b.rotation.y = lt * 0.6;
        s.out.material.opacity = (0.5 + pulse(lt, 4) * 0.5) * s.pass;
        s.det.material.emissive.setRGB(s.pass * 0.2, s.pass * 0.9, s.pass * 0.5);
      });
      signs.forEach((s, i) => (s.rotation.z = Math.sin(lt * 2 + i) * 0.05));
    },
    overlay(g, info) {
      const { lt } = info;
      if (lt < T.ossos - 0.5) O.infoBox(g, 12, 42, [{ t: 'LER A IMAGEM:', c: '#ffe600' }, 'BRILHO E TONALIDADE'], { k: span(lt, 0.5, 1.2), color: '#ffe600' });
      if (lt > T.material - 0.5 && lt < T.ossos - 0.5) O.infoBox(g, 12, 86, ['CADA MATERIAL DEIXA', 'PASSAR UMA QUANTIDADE', 'DIFERENTE DE RADIAÇÃO'], { k: span(lt, T.material - 0.5, T.material + 0.3), color: '#ffffff' });
      const tag = (t0, t1, lines, col) => lt > t0 - 0.4 && lt < t1 && O.infoBox(g, 12, 42, lines, { k: span(lt, t0 - 0.4, t0 + 0.3), color: col });
      tag(T.ossos, T.escuras - 0.4, [{ t: 'OSSOS → BRANCO', c: '#ffffff' }, 'MAIS DENSOS', 'ABSORVEM MAIS RAIO-X'], '#ffe600');
      tag(T.escuras, T.cinz - 0.4, [{ t: 'AR → ESCURO', c: '#36a0ff' }, 'MENOS DENSO', 'MAIS RADIAÇÃO', 'CHEGA AO DETECTOR'], '#36a0ff');
      tag(T.cinz, T.resumo - 0.5, [{ t: 'TECIDOS MOLES', c: '#ff6a8a' }, '→ CINZA', 'MÚSCULOS E ÓRGÃOS', 'DENSIDADE MÉDIA'], '#ff6a8a');
      if (lt > T.resumo - 0.5) {
        O.infoBox(g, 12, 42, [{ t: 'RESUMINDO', c: '#ffe600' }, { t: '+ ABSORÇÃO = + CLARO', c: '#ffffff' }, { t: '+ PASSAGEM = + ESCURO', c: '#36a0ff' }], { k: span(lt, T.resumo - 0.5, T.resumo + 0.3), color: '#ffe600' });
        O.grayBar(g, 20, 108, 230, 10);
        O.text(g, 'ESCURO', 20, 120, { size: 16, color: '#8af' });
        O.text(g, 'CLARO', 250, 120, { size: 16, color: '#fff', align: 'right' });
      }
      if (lt > T.ident - 0.5) {
        drawIcon(g, 'check', W - 34, 44, 2);
      }
    },
  };
}

import { iconTex as iconTexFor } from '../engine/kit.js';
