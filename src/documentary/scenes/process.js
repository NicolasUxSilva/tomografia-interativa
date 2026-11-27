// CENA 5 — PROCESSO DA TOMOGRAFIA
// Cenário: sala de exame roxa/laranja vista de cima + painel de espectro + sala de reconstrução.
// Três conceitos: (1) raios X = ondas eletromagnéticas (comparação com a luz), (2) absorção e
// atenuação (osso bloqueia, músculo/órgão deixa passar mais, ar quase não oferece resistência),
// (3) processamento computacional (sensores → cálculos → quebra-cabeça → imagem do corte).
import * as THREE from 'three';
import { mat, glow, span, ease, easeBack, lerp, pulse, toScreen, clamp, W, H } from '../engine/core.js';
import { stage, textPlane, icon, confetti, drawIcon } from '../engine/kit.js';
import { mesh, box, cyl, person, pose, ctScanner, workstation, beam, room, sliceDisc } from '../engine/models.js';
import { checkerTex, gridTex, noiseTex, ctSliceTex } from '../engine/textures.js';
import * as O from '../engine/overlay.js';

export default function process({ seg, at }) {
  const { scene, camera } = stage({ bg: 0x140a2a, hemi: [0xffe0ff, 0x301050, 1.0] });
  const T = {
    tres: at('tres', 0.07),
    c1: at('primeiro', 0.13),
    luz: at('luz', 0.18),
    freq: at('frequencia', 0.2),
    paciente: at('paciente', 0.26),
    c2: at('segundo', 0.36),
    aten: at('atenuacao', 0.43, 1),
    ossos: at('ossos', 0.47),
    musc: at('musculos', 0.49),
    ar: at('resistencia', 0.51),
    pq: at('importante', 0.53),
    c3: at('terceiro', 0.67),
    sensores: at('sensores', 0.71),
    calc: at('calculos', 0.78),
    quebra: at('quebra-cabeca', 0.83),
    foto: at('fotografia', 0.88),
    resumo: at('resumindo', 0.93),
  };
  const ACT = (lt) => (lt < T.c1 - 0.5 ? 0 : lt < T.paciente - 0.6 ? 1 : lt < T.c2 - 0.5 ? 2 : lt < T.c3 - 0.5 ? 3 : lt < T.resumo - 0.5 ? 4 : 5);

  // ---- sala de exame ----
  const exam = room({ floor: checkerTex(0xff8a1f, 0xa066ff, 4), wall: gridTex(0x3a1a6a, 0xa066ff, 4), w: 9, d: 9, h: 4.5 });
  scene.add(exam);
  const ct = ctScanner({ accent: 0xa066ff });
  ct.position.set(0, 1.5, -1.5);
  scene.add(ct);
  const P = ct.userData;
  const patient = person({ gown: 0x9fe6ff, skin: 0xf1c27d, hair: 0x6a3a1a, hairStyle: 'long' });
  patient.rotation.x = -Math.PI / 2;
  patient.scale.setScalar(0.85);
  P.table.add(patient);
  const fan = beam(0xa0ff6a, 1.9, 0.02, 0.6);
  fan.position.set(0, 0.85, 0);
  fan.scale.z = 0.18;
  P.rotor.add(fan);
  const tech = person({ coat: 0xffffff, shirt: 0xa066ff, pants: 0x2a1a4a, hair: 0x111111, cap: 0x36e0ff });
  tech.position.set(-2.2, 0, 0.8);
  tech.rotation.y = 0.8;
  scene.add(tech);

  // ---- painel do espectro (luz x raio-x) — flutua sobre a sala ----
  const spec = new THREE.Group();
  const waveL = new THREE.Group(), waveX = new THREE.Group();
  for (let i = 0; i < 40; i++) {
    waveL.add(mesh(box(0.07, 0.07, 0.07), glow([0xff3d3d, 0xff8a1f, 0xffe600, 0x7dff4a, 0x36a0ff, 0xa066ff][i % 6]), -2 + i * 0.1, 0, 0));
    waveX.add(mesh(box(0.07, 0.07, 0.07), glow(0xa0ff6a), -2 + i * 0.1, 0, 0));
  }
  waveL.position.y = 0.6;
  waveX.position.y = -0.4;
  spec.add(waveL, waveX);
  const lblL = textPlane('LUZ VISÍVEL', { color: '#ffe600', h: 0.2 });
  lblL.position.set(-1.3, 1.0, 0);
  const lblX = textPlane('RAIOS X', { color: '#a0ff6a', h: 0.2 });
  lblX.position.set(-1.5, 0.0, 0);
  spec.add(lblL, lblX);
  const sun = icon('bulb', 0.6);
  sun.position.set(2.4, 0.6, 0);
  spec.add(sun);
  spec.position.set(0, 7.5, 0);
  scene.add(spec);

  // ---- bancada de absorção: 3 blocos (osso, músculo, ar) com feixes ----
  const absorb = new THREE.Group();
  const srcs = [];
  const mats = [
    ['OSSO', 0xfff6d8, 0.15],
    ['MÚSCULO', 0xff4a6a, 0.55],
    ['AR', 0x36a0ff, 0.95],
  ];
  mats.forEach(([name, col, pass], i) => {
    const x = (i - 1) * 1.3;
    const blk = mesh(box(0.8, 0.8, 0.8), mat(col, { transparent: name === 'AR', opacity: name === 'AR' ? 0.35 : 1 }), x, 1.2, 0);
    absorb.add(blk);
    const inB = mesh(box(0.12, 1.2, 0.12), glow(0xa0ff6a, { transparent: true, opacity: 0.85, additive: true }), x, 2.3, 0);
    const outB = mesh(box(0.12, 1.0, 0.12), glow(0xa0ff6a, { transparent: true, opacity: 0.85 * pass, additive: true }), x, 0.3, 0);
    outB.scale.x = outB.scale.z = 0.3 + pass;
    absorb.add(inB, outB);
    const sensor = mesh(box(0.7, 0.1, 0.7), mat(0x22e3a0, { emissive: 0x000000 }), x, -0.25, 0);
    absorb.add(sensor);
    const lbl = textPlane(name, { color: '#fff', h: 0.18 });
    lbl.position.set(x, 1.85, 0.45);
    absorb.add(lbl);
    srcs.push({ blk, inB, outB, sensor, pass, lbl });
  });
  absorb.position.set(0, 14, 0);
  scene.add(absorb);

  // ---- reconstrução: peças de quebra-cabeça formam a fatia ----
  const recon = new THREE.Group();
  const sliceTex = ctSliceTex(1);
  const pieces = [];
  const N = 4;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const geo = new THREE.PlaneGeometry(0.5, 0.5);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i)) / N, (y + uv.getY(i)) / N);
      const m = mesh(geo, glow(0xffffff, { map: sliceTex, side: THREE.DoubleSide }));
      const target = new THREE.Vector3((x - 1.5) * 0.5, (y - 1.5) * 0.5, 0);
      const seed = x * 7 + y * 13;
      const from = new THREE.Vector3(Math.sin(seed) * 3, Math.cos(seed * 1.3) * 2.5, Math.sin(seed * 0.7) * 2);
      m.userData = { target, from, seed };
      recon.add(m);
      pieces.push(m);
    }
  const ws = workstation(1);
  ws.position.set(0, -1.6, 1.2);
  recon.add(ws);
  const nerd = person({ coat: 0xffffff, shirt: 0xffe600, pants: 0x223355, hair: 0xb04a1f });
  nerd.position.set(1.4, -1.6, 1.6);
  nerd.rotation.y = -0.6;
  recon.add(nerd);
  // dados (bits) subindo dos sensores
  const bits = [];
  for (let i = 0; i < 24; i++) {
    const b = mesh(box(0.08, 0.08, 0.08), glow(i % 2 ? 0x22e3a0 : 0xffe600), 0, 0, 0);
    recon.add(b);
    bits.push(b);
  }
  recon.position.set(0, 21, 0);
  scene.add(recon);

  const conf = confetti(70, 16, [0xa066ff, 0xff8a1f, 0xa0ff6a, 0xffffff]);
  conf.position.y = 8;
  scene.add(conf);

  function shotFor(lt, ci) {
    const a = ((ci % 3) + 3) % 3;
    const act = ACT(lt);
    if (act === 0) return [{ p: [4.0, 3.2, 4.0], l: [0, 1.2, -1.0], fov: 55 }, { p: [-3.6, 2.6, 3.6], l: [0, 1.4, -1.2], fov: 50 }, { p: [0, 4.0, 4.0], l: [0, 1.0, -0.6], fov: 55 }][a];
    if (act === 1) return [{ p: [0, 7.8, 5.2], l: [0, 7.5, 0], fov: 55 }, { p: [1.6, 8.2, 4.4], l: [0.3, 7.4, 0], fov: 55 }, { p: [-1.4, 7.0, 4.8], l: [0, 7.6, 0], fov: 55 }][a];
    if (act === 2) return [{ p: [0, 2.4, 3.6], l: [0, 1.3, -0.4], fov: 55 }, { p: [3.0, 1.7, 1.8], l: [0, 1.3, -0.6], fov: 48 }, { p: [-2.6, 3.2, 2.0], l: [0, 1.0, -0.6], fov: 50 }][a];
    if (act === 3) return [{ p: [0, 15.4, 5.6], l: [0, 14.9, 0], fov: 55 }, { p: [2.8, 15.8, 4.2], l: [0.2, 14.8, 0], fov: 50 }, { p: [-2.6, 14.6, 4.6], l: [0, 15.0, 0], fov: 50 }][a];
    if (act === 4) return [{ p: [0, 21.2, 4.6], l: [0, 20.6, 0], fov: 55 }, { p: [2.2, 21.8, 3.8], l: [0, 20.8, 0], fov: 50 }, { p: [-2.4, 20.6, 4.2], l: [0, 20.7, 0], fov: 50 }][a];
    return [{ p: [5.0, 5.0, 6.0], l: [0, 1.4, -1.2], fov: 55 }, { p: [0, 3.0, 4.4], l: [0, 1.4, -1.2], fov: 55 }, { p: [-4.4, 3.6, 4.6], l: [0, 1.4, -1.2], fov: 52 }][a];
  }
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), lA = new THREE.Vector3(), lB = new THREE.Vector3();

  return {
    scene,
    camera,
    update(info) {
      const { lt, cueIndex } = info;
      const cue = seg.cues[cueIndex];
      const st = cue ? cue.start - seg.offset : 0;
      const A = shotFor(Math.max(0, st - 0.05), cueIndex - 1), B = shotFor(lt, cueIndex);
      const k = ease(clamp((lt - st) / 1.3));
      vA.fromArray(A.p); vB.fromArray(B.p); lA.fromArray(A.l); lB.fromArray(B.l);
      camera.position.lerpVectors(vA, vB, k);
      camera.position.x += Math.sin(lt * 0.31) * 0.15;
      camera.lookAt(lA.lerp(lB, k));
      camera.fov = lerp(A.fov, B.fov, k);
      camera.updateProjectionMatrix();
      conf.userData.update(lt);
      const act = ACT(lt);

      // sala: mesa entra, anel gira, feixe liga
      const into = span(lt, T.paciente - 1, T.paciente + 3);
      P.table.children[0].position.z = 1.6 - into * 1.5;
      P.table.children[1].position.z = 1.6 - into * 1.5;
      patient.position.set(0, -0.2, 2.2 - into * 1.5);
      pose(patient, { pose: 'lie', t: lt });
      P.rotor.rotation.z = lt > T.paciente ? (lt - T.paciente) * 7 : lt * 0.3;
      fan.visible = lt > T.paciente;
      fan.material.opacity = 0.25 + pulse(lt, 5) * 0.35;
      pose(tech, { pose: act === 0 ? 'talk' : act === 5 ? 'present' : 'point', t: lt, talk: 0.6 });

      // espectro: raio-X com frequência muito maior
      const fx = 1 + span(lt, T.freq - 0.5, T.freq + 1) * 3;
      waveL.children.forEach((c, i) => (c.position.y = Math.sin(i * 0.35 - lt * 4) * 0.25));
      waveX.children.forEach((c, i) => (c.position.y = Math.sin(i * 0.35 * fx - lt * 4 * fx) * 0.25));
      sun.scale.setScalar(Math.max(0.001, easeBack(span(lt, T.luz - 0.5, T.luz + 0.3))));
      [lblL, lblX].forEach((l) => l.lookAt(camera.position));

      // absorção: feixes descendo; sensores acendem conforme a passagem
      srcs.forEach((s, i) => {
        const on = span(lt, T.c2 + 1 + i * 0.4, T.c2 + 2 + i * 0.4);
        s.inB.scale.y = Math.max(0.001, on);
        s.outB.visible = on > 0.9;
        s.outB.material.opacity = (0.5 + pulse(lt, 4) * 0.4) * s.pass;
        const glowK = on > 0.9 ? s.pass : 0;
        s.sensor.material.emissive.setRGB(glowK * 0.3, glowK * 0.9, glowK * 0.5);
        const hl = [T.ossos, T.musc, T.ar][i];
        s.blk.rotation.y = lt * 0.5 + (lt > hl - 0.3 && lt < hl + 2.5 ? Math.sin(lt * 10) * 0.15 : 0);
        s.blk.scale.setScalar(lt > hl - 0.3 && lt < hl + 2.5 ? 1.15 : 1);
        s.lbl.lookAt(camera.position);
      });

      // reconstrução: bits sobem, peças voam para o lugar (quebra-cabeça)
      bits.forEach((b, i) => {
        const ph = ((lt * 0.8 + i / bits.length) % 1);
        b.visible = lt > T.sensores - 0.5 && lt < T.foto;
        b.position.set(Math.sin(i * 2.4) * 1.2 * (1 - ph), -1.6 + ph * 2.6, Math.cos(i * 1.7) * 0.4 + 1.2 * (1 - ph));
      });
      const asm = span(lt, T.calc, T.quebra + 2.5);
      pieces.forEach((p, i) => {
        const kk = ease(clamp(asm * 1.6 - (i / pieces.length) * 0.6));
        p.position.lerpVectors(p.userData.from, p.userData.target, kk);
        p.position.y += 0.9;
        p.rotation.set((1 - kk) * p.userData.seed, (1 - kk) * p.userData.seed * 0.5, 0);
        p.visible = lt > T.calc - 1;
      });
      pose(nerd, { pose: lt > T.foto - 0.5 ? 'cheer' : 'type', t: lt, talk: 0.3 });
    },
    overlay(g, info) {
      const { lt } = info;
      const act = ACT(lt);
      // cartão dos 3 conceitos (sempre mostra qual está ativo)
      const concepts = [['1', 'RAIOS X', '#a0ff6a'], ['2', 'ABSORÇÃO E ATENUAÇÃO', '#ff8a1f'], ['3', 'PROCESSAMENTO', '#36e0ff']];
      if (lt > T.tres - 1) {
        const activeIdx = act <= 2 ? 0 : act === 3 ? 1 : act === 4 ? 2 : -1;
        concepts.forEach(([n, txt, c], i) => {
          const on = activeIdx === i || act === 5 || lt < T.c1;
          const kk = span(lt, T.tres - 1 + i * 0.6, T.tres - 0.4 + i * 0.6);
          if (kk <= 0) return;
          O.panel(g, 10, 40 + i * 20, 22, 17, { fill: on ? c : '#333', border: '#fff', accent: '#000' });
          O.text(g, n, 21, 41 + i * 20, { size: 16, color: '#000', outline: null, align: 'center' });
          O.text(g, txt, 38, 41 + i * 20, { size: 16, color: on ? c : '#666' });
        });
      }
      if (act === 1) {
        O.infoBox(g, 12, 108, [{ t: 'ONDA ELETROMAGNÉTICA', c: '#a0ff6a' }, 'ENERGIA QUE SE', 'PROPAGA NO ESPAÇO'], { k: span(lt, T.c1, T.c1 + 0.5), color: '#a0ff6a' });
        if (lt > T.freq - 0.5) O.infoBox(g, 12, 160, [{ t: 'RAIO-X: FREQUÊNCIA', c: '#ffe600' }, 'E ENERGIA MAIORES', 'QUE A LUZ VISÍVEL'], { k: span(lt, T.freq - 0.5, T.freq + 0.3), color: '#ffe600' });
      }
      if (act === 2) O.infoBox(g, 12, 108, [{ t: 'EMITE RAIOS X', c: '#a0ff6a' }, 'EM DIREÇÃO AO', 'PACIENTE'], { k: span(lt, T.paciente - 0.5, T.paciente), color: '#a0ff6a' });
      if (act === 3) {
        if (lt > T.aten - 0.5) O.infoBox(g, 12, 108, [{ t: 'ATENUAÇÃO =', c: '#ff8a1f' }, 'REDUÇÃO DA', 'INTENSIDADE'], { k: span(lt, T.aten - 0.5, T.aten + 0.3), color: '#ff8a1f' });
        if (lt > T.pq - 0.5) O.infoBox(g, 140, 108, [{ t: 'MENOS RADIAÇÃO', c: '#22e3a0' }, 'NO SENSOR =', 'ESTRUTURA DENSA'], { k: span(lt, T.pq - 0.5, T.pq + 0.3), color: '#22e3a0' });
      }
      if (act === 4) {
        if (lt > T.sensores - 0.5) O.infoBox(g, 12, 108, [{ t: 'SENSORES →', c: '#22e3a0' }, 'COMPUTADOR →', 'CÁLCULOS'], { k: span(lt, T.sensores - 0.5, T.sensores + 0.3), color: '#22e3a0' });
        if (lt > T.quebra - 0.5) {
          O.infoBox(g, 140, 108, [{ t: 'QUEBRA-CABEÇA', c: '#a066ff' }, 'DADOS → IMAGEM'], { k: span(lt, T.quebra - 0.5, T.quebra + 0.3), color: '#a066ff' });
          drawIcon(g, 'puzzle', 222, 140, 2);
        }
        if (lt > T.foto - 0.5) O.infoBox(g, 12, 160, [{ t: 'NÃO É UMA FOTO', c: '#ff3d7f' }, { t: 'É RECONSTRUÇÃO', c: '#fff' }], { k: span(lt, T.foto - 0.5, T.foto + 0.3), color: '#ff3d7f' });
      }
    },
  };
}
