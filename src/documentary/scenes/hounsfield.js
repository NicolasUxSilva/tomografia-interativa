// CAPÍTULO 01 (parte 2) — A ESCALA DE HOUNSFIELD
// Cenário: “torre-régua” vertical de densidades (formato 9:16 favorece a subida da câmera).
// Godfrey Hounsfield em sua bancada com computador; materiais (ar, gordura, água, músculo, osso/metal)
// flutuam na altura do seu valor na escala. Ao final, uma “janela” desliza pela régua (janelamento).
import * as THREE from 'three';
import { mat, glow, span, ease, easeBack, lerp, pulse, toScreen, clamp, W } from '../engine/core.js';
import { stage, shotCam, textPlane, icon, confetti } from '../engine/kit.js';
import { mesh, box, cyl, person, pose, ctScanner, workstation, beam } from '../engine/models.js';
import { gridTex, checkerTex, noiseTex } from '../engine/textures.js';
import * as O from '../engine/overlay.js';

// HU -> altura (m) na torre
const Y = (hu) => 1.0 + ((hu + 1000) / 2000) * 6.0;

export default function hounsfield({ seg, at }) {
  const { scene, camera } = stage({ bg: 0x1a0630, hemi: [0xffd0f0, 0x200a40, 1.0] });
  const T = {
    gira: 0.5,
    cinza: at('cinza', 0.06),
    escala: at('escala', 0.07),
    criada: at('godfrey', 0.08),
    mu: at('coeficiente', 0.17),
    agua1: at('destilada', 0.23),
    mil: at('mil', 0.34),
    zero: at('zero', 0.44, 0, 60),
    ar: at('menos', 0.48, 0, 70),
    pulm: at('pulmoes', 0.55),
    gord: at('gordura', 0.6),
    musc: at('musculos', 0.65),
    osso: at('ossos', 0.72),
    niveis: at('niveis', 0.8),
    olhos: at('olhos', 0.83),
    jan: at('janelamento', 0.86),
    ossea: at('ossea', 0.93),
    pulmonar: at('pulmonar', 0.96),
  };

  const floor = mesh(new THREE.PlaneGeometry(16, 16), mat(0xffffff, { map: checkerTex(0x3a1470, 0x22104a, 4) }));
  floor.rotation.x = -Math.PI / 2;
  floor.material.map.repeat.set(4, 4);
  scene.add(floor);

  // ---- torre/régua com blocos em tons de cinza (preto embaixo, branco em cima) ----
  const tower = new THREE.Group();
  const steps = 16;
  for (let i = 0; i < steps; i++) {
    const v = i / (steps - 1);
    const c = new THREE.Color(v, v, v);
    const blk = mesh(box(0.9, 6 / steps, 0.9), mat(c.getHex()), 0, 1.0 + (i + 0.5) * (6 / steps), 0);
    tower.add(blk);
  }
  // marcas
  const marks = [
    [-1000, '-1000 AR', '#36a0ff'],
    [-100, '-100', '#ffd27a'],
    [0, '0 ÁGUA', '#36e0ff'],
    [60, '+60', '#ff6a8a'],
    [1000, '+1000 OSSO', '#ffffff'],
  ];
  const markMeshes = marks.map(([hu, txt, col]) => {
    const tp = textPlane(txt, { color: col, h: 0.22 });
    tp.position.set(0.5 + tp.geometry.parameters.width / 2 + 0.1, Y(hu), 0.46);
    tower.add(tp);
    const tick = mesh(box(0.2, 0.03, 0.03), glow(col), 0.55, Y(hu), 0.46);
    tower.add(tick);
    return tp;
  });
  tower.position.set(0, 0, -1);
  scene.add(tower);

  // ---- materiais flutuando ----
  const mats = {};
  const mk = (name, geo, m, hu, x) => {
    const o = mesh(geo, m, x, Y(hu), -0.6);
    o.userData.baseY = Y(hu);
    scene.add(o);
    mats[name] = o;
    return o;
  };
  mk('ar', new THREE.IcosahedronGeometry(0.28, 1), mat(0x0a0a14, { emissive: 0x050510 }), -1000, -1.2);
  mk('gordura', new THREE.DodecahedronGeometry(0.25, 0), mat(0xffe08a), -75, -1.25);
  mk('agua', new THREE.BoxGeometry(0.45, 0.45, 0.45), mat(0x36b0ff, { transparent: true, opacity: 0.8 }), 0, 1.3);
  mk('musculo', new THREE.IcosahedronGeometry(0.25, 0), mat(0xff4a6a), 45, -1.3);
  mk('osso', new THREE.CylinderGeometry(0.07, 0.07, 0.7, 5), mat(0xfff6d8), 1000, 1.2);
  mats.osso.rotation.z = 0.8;
  // pulmões (ícone) perto do ar
  const lungIc = icon('lungs', 0.5);
  lungIc.position.set(-1.25, Y(-1000) + 0.55, -0.6);
  scene.add(lungIc);
  const brainIc = icon('brain', 0.42);
  brainIc.position.set(-1.9, Y(45), -0.6);
  scene.add(brainIc);

  // ---- bancada de Hounsfield ----
  const lab = new THREE.Group();
  const ws = workstation(0);
  ws.position.set(0, 0, 0);
  lab.add(ws);
  const hf = person({ coat: null, shirt: 0xe8e0c8, pants: 0x4a4a5a, hair: 0x9a9a9a, hairStyle: 'bald', glasses: true });
  hf.position.set(0.1, 0, 0.75);
  hf.rotation.y = Math.PI;
  lab.add(hf);
  const nameTag = textPlane('GODFREY HOUNSFIELD', { color: '#ff5ac8', h: 0.16 });
  nameTag.position.set(0, 2.25, 0.5);
  lab.add(nameTag);
  lab.position.set(2.6, 0, 1.0);
  lab.rotation.y = -0.6;
  scene.add(lab);
  lab.updateMatrixWorld(true);
  const labPt = (x, y, z) => lab.localToWorld(new THREE.Vector3(x, y, z)).toArray();

  // ---- tomógrafo girando (abertura) ----
  const ct = ctScanner({ accent: 0xff5ac8 });
  ct.scale.setScalar(0.7);
  ct.position.set(-2.6, 1.1, 1.0);
  ct.rotation.y = 0.5;
  scene.add(ct);

  // ---- grade de pixels sendo preenchida de cinza (dados → tons de cinza) ----
  const pix = new THREE.Group();
  const pixMeshes = [];
  for (let y = 0; y < 6; y++)
    for (let x = 0; x < 6; x++) {
      const m = mesh(box(0.18, 0.18, 0.04), mat(0x222222), (x - 2.5) * 0.2, (y - 2.5) * 0.2, 0);
      pix.add(m);
      pixMeshes.push(m);
    }
  pix.position.set(-0.2, 3.0, 1.2);
  scene.add(pix);

  // ---- janela (moldura) que desliza na régua ----
  const win = new THREE.Group();
  const fm = glow(0xffe600);
  win.add(mesh(box(1.3, 0.06, 0.06), fm, 0, 0.5, 0));
  win.add(mesh(box(1.3, 0.06, 0.06), fm, 0, -0.5, 0));
  win.add(mesh(box(0.06, 1.0, 0.06), fm, -0.62, 0, 0));
  win.add(mesh(box(0.06, 1.0, 0.06), fm, 0.62, 0, 0));
  win.position.set(0, Y(0), -0.5);
  scene.add(win);

  const conf = confetti(60, 14, [0xff5ac8, 0xffffff, 0x36e0ff, 0xffe600]);
  scene.add(conf);

  const shots = {
    ct: [{ p: [-1.2, 2.2, 4.4], l: [-2.6, 1.2, 1], fov: 50 }, { p: [-3.8, 1.6, 3.4], l: [-2.6, 1.2, 1], fov: 50 }],
    pix: [{ p: [0.2, 3.2, 4.6], l: [-0.2, 3.0, 1.2], fov: 45 }, { p: [1.6, 2.6, 4.2], l: [1.4, 2.0, 0.8], fov: 50 }],
    lab: [{ p: labPt(1.2, 2.2, -2.2), l: labPt(0, 1.5, 0.6), fov: 50 }, { p: labPt(-2.2, 1.8, 2.6), l: labPt(0, 1.4, 0.3), fov: 50 }],
    eq: [{ p: [0.4, 3.0, 6.4], l: [0, 3.4, -0.6], fov: 55 }, { p: [-1.4, 2.4, 6.0], l: [0, 3.0, -0.6], fov: 55 }],
  };
  const towerShot = (hu, side = 1, dist = 4.4) => ({ p: [side * 1.6, Y(hu) + 0.4, dist], l: [0, Y(hu), -0.8], fov: 50 });

  function shotAt(lt, ci) {
    const alt = ((ci % 2) + 2) % 2;
    if (lt < T.cinza - 0.5) return shots.ct[alt];
    if (lt < T.escala - 0.3) return shots.pix[0];
    if (lt < T.mu - 0.5) return shots.lab[alt];
    if (lt < T.zero - 0.5) return shots.eq[alt];
    if (lt < T.ar - 0.3) return towerShot(0, alt ? 1 : -1);
    if (lt < T.gord - 0.3) return towerShot(-1000, alt ? 1 : -1);
    if (lt < T.musc - 0.3) return towerShot(-75, -1);
    if (lt < T.osso - 0.3) return towerShot(45, 1);
    if (lt < T.niveis - 0.3) return towerShot(1000, alt ? -1 : 1, 4.8);
    if (lt < T.jan - 0.3) return { p: [0, 4.0, 8.6], l: [0, 4.0, -1], fov: 60 };
    return { p: [alt ? 1.4 : -1.4, Y(winHU(lt)) + 0.3, 4.6], l: [0, Y(winHU(lt)), -0.8], fov: 52 };
  }
  function winHU(lt) {
    if (lt < T.ossea - 0.5) return lerp(0, 40, span(lt, T.jan, T.jan + 2));
    if (lt < T.pulmonar - 0.5) return lerp(40, 700, ease(span(lt, T.ossea - 0.5, T.ossea + 1)));
    return lerp(700, -700, ease(span(lt, T.pulmonar - 0.5, T.pulmonar + 1)));
  }

  // câmera: transição suave entre o plano anterior e o atual a cada frase
  let prevShot = null, curShot = null, switchT = 0, lastKey = '';
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), lA = new THREE.Vector3(), lB = new THREE.Vector3();

  return {
    scene,
    camera,
    update(info) {
      const { lt, cueIndex } = info;
      // reconstrói determinísticamente: plano atual e anterior
      const cue = seg.cues[cueIndex];
      const startLt = cue ? cue.start - seg.offset : 0;
      const prev = shotAt(Math.max(0, startLt - 0.05), cueIndex - 1);
      const cur = shotAt(lt, cueIndex);
      const k = ease(clamp((lt - startLt) / 1.2));
      vA.fromArray(prev.p); vB.fromArray(cur.p);
      lA.fromArray(prev.l); lB.fromArray(cur.l);
      camera.position.lerpVectors(vA, vB, k);
      camera.position.x += Math.sin(lt * 0.3) * 0.12;
      lA.lerp(lB, k);
      camera.lookAt(lA);
      camera.fov = lerp(prev.fov, cur.fov, k);
      camera.updateProjectionMatrix();

      conf.userData.update(lt);
      ct.userData.rotor.rotation.z = lt * 5;
      // pixels: preenchem em cinza
      pixMeshes.forEach((m, i) => {
        const on = span(lt, T.cinza - 1 + i * 0.05, T.cinza - 0.6 + i * 0.05);
        const v = ((i * 37) % 11) / 10;
        m.material.color.setRGB(lerp(0.13, v, on), lerp(0.13, v, on), lerp(0.13, v, on));
        m.position.z = Math.sin(lt * 3 + i) * 0.03 * on;
      });
      pix.rotation.y = Math.sin(lt * 0.6) * 0.3;
      pix.visible = lt < T.mu - 0.5;
      pose(hf, { pose: lt > T.criada && lt < T.mu ? 'present' : 'type', t: lt, talk: lt > T.criada && lt < T.mu ? 0.5 : 0 });
      nameTag.scale.setScalar(Math.max(0.001, easeBack(span(lt, T.criada - 0.3, T.criada + 0.4))));
      nameTag.lookAt(camera.position);

      // materiais aparecem quando citados, quicando no nível da régua
      const appear = { agua: T.zero - 0.8, ar: T.ar - 0.5, gordura: T.gord - 0.5, musculo: T.musc - 0.5, osso: T.osso - 0.3 };
      for (const [k2, o] of Object.entries(mats)) {
        const a = span(lt, appear[k2], appear[k2] + 0.8);
        o.scale.setScalar(Math.max(0.001, easeBack(a)));
        o.rotation.y = lt * 1.2;
        o.position.y = o.userData.baseY + Math.sin(lt * 2 + o.position.x) * 0.06;
      }
      lungIc.scale.setScalar(Math.max(0.001, easeBack(span(lt, T.pulm - 0.5, T.pulm + 0.3))));
      brainIc.scale.setScalar(Math.max(0.001, easeBack(span(lt, T.musc, T.musc + 0.8))));
      [lungIc, brainIc, ...markMeshes].forEach((o) => o.lookAt(camera.position));

      // janela
      const winOn = span(lt, T.jan - 0.3, T.jan + 0.5);
      win.scale.set(winOn || 0.001, winOn || 0.001, 1);
      win.position.y = Y(winHU(lt));
    },
    overlay(g, info) {
      const { lt } = info;
      if (lt < T.escala) O.infoBox(g, 12, 42, [{ t: 'DADOS FÍSICOS', c: '#ff5ac8' }, '→ TONS DE CINZA'], { k: span(lt, 1, 2), color: '#ff5ac8' });
      if (lt >= T.escala - 0.2 && lt < T.mu) O.infoBox(g, 12, 42, [{ t: 'ESCALA DE', c: '#fff' }, { t: 'HOUNSFIELD (HU)', c: '#ff5ac8' }, 'REGRA UNIVERSAL', 'DE DENSIDADE'], { k: span(lt, T.escala - 0.2, T.escala + 0.6), color: '#ff5ac8' });
      if (lt >= T.mu - 0.3 && lt < T.zero - 0.5) {
        O.infoBox(g, 12, 42, [{ t: 'COEF. DE ATENUAÇÃO', c: '#36e0ff' }, { t: 'LINEAR = μ (mi)', c: '#fff' }], { k: span(lt, T.mu - 0.3, T.mu + 0.5), color: '#36e0ff' });
        if (lt > T.agua1 - 1) {
          O.infoBox(g, 12, 86, [
            { t: 'HU = 1000 ×', c: '#ffe600' },
            { t: '  μ tecido − μ água', c: '#fff' },
            { t: '  ─────────────────', c: '#888' },
            { t: '  μ água − μ ar', c: '#fff' },
          ], { k: span(lt, T.agua1 - 1, T.agua1), color: '#ffe600' });
        }
      }
      // legenda de cada material
      const tag = (name, txt, col, t0, side = 1) => {
        if (lt < t0) return;
        const p = toScreen(mats[name], camera);
        if (p.z > 1 || p.x < -20 || p.x > W + 20) return;
        O.label(g, txt, p.x, p.y, p.x + side * 50, p.y - 26, { color: col, k: span(lt, t0, t0 + 0.6) });
      };
      tag('agua', 'ÁGUA = 0 HU', '#36e0ff', T.zero - 0.5, -1);
      tag('ar', 'AR = -1000 HU', '#36a0ff', T.ar - 0.3, 1);
      tag('gordura', 'GORDURA -100 a -50', '#ffe08a', T.gord - 0.3, 1);
      tag('musculo', 'MÚSCULO/FÍGADO/CÉREBRO +30 a +60', '#ff6a8a', T.musc - 0.3, 1);
      tag('osso', 'OSSOS/METAIS > +1000', '#ffffff', T.osso - 0.3, -1);
      if (lt > T.niveis - 0.3 && lt < T.jan) {
        O.infoBox(g, 12, 42, [{ t: '+4000 NÍVEIS', c: '#ffe600' }, 'NA ESCALA'], { k: span(lt, T.niveis - 0.3, T.niveis + 0.4), color: '#ffe600' });
        if (lt > T.olhos - 0.3) {
          O.infoBox(g, 140, 42, [{ t: 'OLHO HUMANO:', c: '#36e0ff' }, 'ALGUMAS', 'DEZENAS'], { k: span(lt, T.olhos - 0.3, T.olhos + 0.4), color: '#36e0ff' });
        }
        // muitos níveis x poucos níveis
        for (let i = 0; i < 120; i++) {
          const v = Math.round((i / 119) * 255);
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(15 + i * 2, 100, 2, 8);
        }
        if (lt > T.olhos) for (let i = 0; i < 6; i++) {
          const v = Math.round((i / 5) * 255);
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(15 + i * 40, 112, 40, 8);
        }
      }
      if (lt > T.jan - 0.3) {
        const lbl = lt > T.pulmonar - 0.5 ? 'JANELA PULMONAR' : lt > T.ossea - 0.5 ? 'JANELA ÓSSEA' : 'JANELAMENTO';
        O.infoBox(g, 12, 42, [{ t: lbl, c: '#ffe600' }, lt > T.pulmonar - 0.5 ? 'DETALHES NOS BRÔNQUIOS' : lt > T.ossea - 0.5 ? 'VER FRATURAS' : 'FOCA UMA FAIXA DE HU'], { k: span(lt, T.jan - 0.3, T.jan + 0.4), color: '#ffe600' });
      }
    },
  };
}
