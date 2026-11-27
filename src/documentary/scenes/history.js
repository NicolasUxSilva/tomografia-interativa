// CENA 1 — HISTÓRIA DA TOMOGRAFIA
// Viagem por uma "estrada do tempo": corpo humano escaneado (abertura) → laboratório de 1895
// (descoberta do raio-X) → sala dos anos 70 (primeiro exame em paciente, cérebro) → hospital atual.
import * as THREE from 'three';
import { mat, glow, clamp, span, ease, easeBack, lerp, pulse, toScreen } from '../engine/core.js';
import { stage, shotCam, textPlane, icon, confetti } from '../engine/kit.js';
import { person, pose, crookesTube, labBench, ctScanner, workstation, bodyXray, stretcher, mesh, box, cyl, beam, sliceDisc } from '../engine/models.js';
import { brickTex, woodTex, checkerTex, gridTex, noiseTex, ctSliceTex } from '../engine/textures.js';
import * as O from '../engine/overlay.js';

export default function history({ seg, at }) {
  const { scene, camera } = stage({ bg: 0x1a0f3a, hemi: [0xffe6c0, 0x3a1f5a, 1.0] });

  // --- tempos-chave (a partir das palavras ditas) ---
  const T = {
    y1895: at('1895', 0.23),
    cirurgia: at('cirurgias', 0.37),
    first: at('primeiro', 0.44),
    brain: at('cerebro', 0.62),
    now: at('atualmente', 0.73),
    diag: at('fraturas', 0.88),
  };

  // ---------- Estação 0: abertura (corpo + anel de varredura) ----------
  const st0 = new THREE.Group();
  st0.position.set(0, 0, 0);
  const body = bodyXray();
  st0.add(body);
  const ring0 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 4, 12), mat(0xff3d7f, { emissive: 0x551030 }));
  ring0.rotation.x = Math.PI / 2;
  st0.add(ring0);
  const ped = mesh(cyl(0.8, 0.9, 0.2, 8), mat(0x36e0ff), 0, -0.1, 0);
  st0.add(ped);
  scene.add(st0);

  // ---------- Estrada do tempo ----------
  const road = new THREE.Group();
  const roadM = mat(0xffffff, { map: checkerTex(0xffb000, 0x7a3cff, 2) });
  for (let i = 0; i < 26; i++) {
    const tile = mesh(box(1.2, 0.1, 1.2), roadM, 0, -0.05, -2 - i * 1.25);
    road.add(tile);
  }
  scene.add(road);

  // ---------- Estação 1: 1895 ----------
  const st1 = new THREE.Group();
  st1.position.set(0, 0, -9);
  const wall = mesh(new THREE.PlaneGeometry(7, 4), mat(0xffffff, { map: brickTex() }), 0, 2, -1.8);
  wall.material.map.repeat.set(3, 2);
  st1.add(wall);
  const floor1 = mesh(new THREE.PlaneGeometry(7, 4.5), mat(0xffffff, { map: woodTex() }), 0, 0.001, 0);
  floor1.rotation.x = -Math.PI / 2;
  floor1.material.map.repeat.set(3, 2);
  st1.add(floor1);
  const bench = labBench(2.2, 0x8a5a2b, woodTex(0x6b3e1c));
  bench.position.set(0.3, 0, -0.9);
  st1.add(bench);
  const tube = crookesTube();
  tube.position.set(0.1, 1.35, -0.9);
  tube.scale.setScalar(0.8);
  st1.add(tube);
  // placa fotográfica com mão (sombra de ossos)
  const plate = new THREE.Group();
  plate.add(mesh(box(0.5, 0.02, 0.4), mat(0x222222)));
  const handM = glow(0xdfefff);
  const palm = mesh(box(0.16, 0.012, 0.16), handM, 0, 0.02, 0.02);
  plate.add(palm);
  for (let i = 0; i < 4; i++) plate.add(mesh(box(0.025, 0.012, 0.14), handM, -0.06 + i * 0.04, 0.02, -0.12));
  plate.add(mesh(box(0.03, 0.012, 0.1), handM, 0.11, 0.02, -0.02));
  plate.position.set(0.9, 0.97, -0.6);
  st1.add(plate);
  const sci1 = person({ shirt: 0x2b2b2b, pants: 0x1e1e2e, hair: 0x4a3020, coat: 0x6b4a2b });
  sci1.position.set(-0.8, 0, -0.3);
  sci1.rotation.y = 0.6;
  st1.add(sci1);
  const year1 = textPlane('1895', { color: '#ffd200', h: 0.55 });
  year1.position.set(-1.3, 2.7, -1.6);
  st1.add(year1);
  const lamp = new THREE.PointLight(0x7dff6a, 0, 4);
  lamp.position.set(0.1, 1.5, -0.6);
  st1.add(lamp);
  scene.add(st1);

  // ---------- Estação 2: anos 70 — primeiro exame em paciente ----------
  const st2 = new THREE.Group();
  st2.position.set(0, 0, -19);
  const floor2 = mesh(new THREE.PlaneGeometry(7, 5), mat(0xffffff, { map: checkerTex(0xff8a1f, 0x8a3b12, 4) }), 0, 0.001, 0);
  floor2.rotation.x = -Math.PI / 2;
  st2.add(floor2);
  const wall2 = mesh(new THREE.PlaneGeometry(7, 4), mat(0xffffff, { map: gridTex(0xc8a050, 0x7a5a20, 4) }), 0, 2, -2.2);
  st2.add(wall2);
  // tomógrafo de cabeça "caixa" dos anos 70
  const oldCT = new THREE.Group();
  oldCT.add(mesh(box(1.4, 1.5, 0.9), mat(0xf0e6d0), 0, 1.0, 0));
  const hole = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 10), mat(0x30281c), 0, 1.05, 0);
  hole.rotation.x = Math.PI / 2;
  oldCT.add(hole);
  oldCT.add(mesh(box(1.45, 0.12, 0.92), mat(0xff8a1f), 0, 1.75, 0));
  oldCT.position.set(-0.6, 0, -0.8);
  st2.add(oldCT);
  const bed2 = stretcher();
  bed2.rotation.y = Math.PI;
  bed2.position.set(-0.6, 0, 0.6);
  st2.add(bed2);
  const patient2 = person({ gown: 0x7fc8ff, skin: 0xe0ac69, hair: 0x2a1a0a });
  patient2.rotation.x = -Math.PI / 2;
  patient2.position.set(-0.6, 0.95, 1.25);
  st2.add(patient2);
  const desk2 = workstation(0);
  desk2.position.set(1.5, 0, -0.4);
  desk2.rotation.y = -0.5;
  st2.add(desk2);
  const doc2 = person({ coat: 0xffffff, shirt: 0x8a5a2b, pants: 0x5a3a1a, hair: 0x5a3a1a, glasses: true });
  doc2.position.set(1.0, 0, 0.5);
  doc2.rotation.y = -0.9;
  st2.add(doc2);
  const year2 = textPlane('1º EXAME', { color: '#ff8a1f', h: 0.45 });
  year2.position.set(1.0, 2.9, -2.0);
  st2.add(year2);
  const brainSlice = sliceDisc(0, 0.45);
  brainSlice.position.set(-0.6, 2.4, -0.3);
  st2.add(brainSlice);
  scene.add(st2);

  // ---------- Estação 3: hoje ----------
  const st3 = new THREE.Group();
  st3.position.set(0, 0, -30);
  const floor3 = mesh(new THREE.PlaneGeometry(8, 6), mat(0xffffff, { map: gridTex(0xe8f4ff, 0x36e0ff, 4) }), 0, 0.001, 0);
  floor3.rotation.x = -Math.PI / 2;
  st3.add(floor3);
  const ct3 = ctScanner({ accent: 0x00e08a });
  ct3.position.set(0, 1.45, -0.8);
  ct3.scale.setScalar(0.85);
  st3.add(ct3);
  const mon3 = [];
  [0, 1, 2].forEach((v, i) => {
    const s = sliceDisc(v, 0.38);
    s.position.set(-1.4 + i * 1.4, 3.1, -1.2);
    st3.add(s);
    mon3.push(s);
  });
  const doc3 = person({ coat: 0xffffff, shirt: 0x00b3ff, pants: 0x1a3a6a, hair: 0x111111, hairStyle: 'long' });
  doc3.position.set(1.6, 0, 0.6);
  doc3.rotation.y = -0.7;
  st3.add(doc3);
  const year3 = textPlane('HOJE', { color: '#00e08a', h: 0.5 });
  year3.position.set(-1.6, 2.4, 0.2);
  st3.add(year3);
  const icons3 = ['tumor', 'brokenBone', 'brain'].map((n, i) => {
    const ic = icon(n, 0.55);
    ic.position.set(-1.0 + i * 1.0, 0.5, 1.3);
    st3.add(ic);
    return ic;
  });
  scene.add(st3);

  const conf = confetti(80, 30, [0xffb000, 0x7a3cff, 0x36e0ff, 0xff3d7f]);
  conf.position.z = -15;
  scene.add(conf);

  // ---------- planos de câmera por bloco (a cada frase, novo enquadramento) ----------
  const S0 = [
    { p: [0, 1.4, 3.4], l: [0, 1.2, 0], fov: 50 },
    { p: [1.8, 2.2, 2.0], l: [0, 1.4, 0], fov: 45 },
    { p: [-1.4, 0.9, 2.2], l: [0, 1.0, 0], fov: 50 },
    { p: [0, 2.8, 2.2], l: [0, 1.0, 0], fov: 55 },
  ];
  const S1 = [
    { p: [0, 2.2, -4.2], l: [0, 1.3, -9.6], fov: 50 },
    { p: [-2.2, 1.8, -6.0], l: [0.1, 1.3, -9.9], fov: 45 },
    { p: [2.4, 1.7, -6.4], l: [0.4, 1.1, -9.6], fov: 42 },
    { p: [0.6, 3.0, -5.4], l: [-0.4, 1.3, -9.3], fov: 50 },
  ];
  const S2 = [
    { p: [0, 2.6, -13.6], l: [0, 1.3, -19.5], fov: 52 },
    { p: [-3.0, 2.0, -15.6], l: [-0.6, 1.2, -19.6], fov: 45 },
    { p: [3.2, 2.0, -15.4], l: [0.6, 1.3, -19.4], fov: 45 },
    { p: [-0.6, 2.8, -15.2], l: [-0.6, 2.2, -19.3], fov: 42 },
  ];
  const S3 = [
    { p: [0, 2.6, -24.2], l: [0, 1.5, -30.6], fov: 52 },
    { p: [3.2, 1.9, -26.0], l: [0.4, 1.3, -30.4], fov: 45 },
    { p: [0, 3.4, -26.0], l: [0, 2.6, -31.2], fov: 50 },
    { p: [-2.6, 1.4, -26.0], l: [0, 0.9, -29.6], fov: 50 },
  ];
  const all = [...S0, ...S1, ...S2, ...S3];
  const blockOf = (lt) => (lt < T.y1895 - 0.5 ? 0 : lt < T.first - 0.5 ? 1 : lt < T.now - 0.5 ? 2 : 3);

  const scr0 = { x: 0, y: 0 };
  return {
    scene,
    camera,
    update(info) {
      const { lt } = info;
      const b = blockOf(lt);
      // câmera: escolhe plano dentro do bloco atual, alternando por frase
      shotCam(camera, all, info, {
        pick: (ci, t) => {
          const bb = blockOf(t);
          return bb * 4 + (((ci % 4) + 4) % 4);
        },
        dur: 1.3,
      });
      conf.userData.update(lt);

      // estação 0: anel percorre o corpo; pele some revelando o interior
      ring0.position.y = 0.3 + (Math.sin(lt * 1.4) * 0.5 + 0.5) * 1.6;
      ring0.rotation.z = lt * 2;
      body.rotation.y = lt * 0.4;
      body.userData.skin.visible = Math.sin(lt * 1.4) < 0.6;
      body.userData.organs.scale.setScalar(1 + pulse(lt, 1) * 0.04);

      // estação 1: brilho do tubo; cientista surpreso; placa revela a mão
      const glowOn = lt > T.y1895 - 0.3;
      tube.userData.core.material.opacity = glowOn ? 0.4 + pulse(lt, 3) * 0.6 : 0.1;
      lamp.intensity = glowOn ? 2 + pulse(lt, 3) * 2 : 0;
      tube.rotation.y = Math.sin(lt * 0.8) * 0.2;
      const sp = span(lt, T.y1895, T.y1895 + 1.5);
      pose(sci1, { pose: lt > T.cirurgia ? 'point' : sp > 0 ? 'cheer' : 'think', t: lt, talk: 0.4 });
      palm.material.color.setHSL(0.55, 0.8, 0.5 + pulse(lt, 2) * 0.4);
      year1.scale.setScalar(easeBack(span(lt, T.y1895 - 1, T.y1895)) || 0.001);
      year1.position.y = 2.7 + Math.sin(lt * 2) * 0.05;

      // estação 2: mesa entra no tomógrafo, médico digita, fatia do cérebro aparece
      const k2 = span(lt, T.first, T.first + 4);
      patient2.position.z = lerp(1.25, 0.55, ease(k2));
      pose(patient2, { pose: 'lie', t: lt });
      pose(doc2, { pose: lt > T.brain ? 'point' : 'type', t: lt, talk: lt > T.brain ? 0.6 : 0 });
      brainSlice.scale.setScalar(Math.max(0.001, easeBack(span(lt, T.brain - 0.5, T.brain + 0.5))));
      brainSlice.rotation.y = Math.sin(lt) * 0.4;
      year2.scale.setScalar(Math.max(0.001, easeBack(span(lt, T.first - 1, T.first))));

      // estação 3: tomógrafo moderno girando, telas e ícones de diagnóstico
      ct3.userData.rotor.rotation.z = lt * 6;
      ct3.rotation.y = Math.sin(lt * 0.3) * 0.15;
      mon3.forEach((m, i) => {
        m.scale.setScalar(Math.max(0.001, easeBack(span(lt, T.now + 1 + i * 0.6, T.now + 1.6 + i * 0.6))));
        m.position.y = 3.1 + Math.sin(lt * 2 + i) * 0.08;
      });
      icons3.forEach((ic, i) => {
        ic.scale.setScalar(Math.max(0.001, easeBack(span(lt, T.diag - 2 + i * 0.5, T.diag - 1.4 + i * 0.5))));
        ic.position.y = 0.6 + Math.abs(Math.sin(lt * 3 + i)) * 0.25;
        ic.lookAt(camera.position);
      });
      pose(doc3, { pose: lt > T.diag ? 'present' : 'talk', t: lt, talk: 0.7 });
      year3.scale.setScalar(Math.max(0.001, easeBack(span(lt, T.now - 0.8, T.now))));
      [year1, year2, year3].forEach((y) => y.lookAt(camera.position));
      this._b = b;
    },
    overlay(g, info) {
      const { lt } = info;
      const b = blockOf(lt);
      if (b === 0) {
        O.infoBox(g, 12, 42, [{ t: 'TC = RAIO-X', c: '#ffd200' }, { t: '   + COMPUTADOR', c: '#36e0ff' }], { k: span(lt, 2, 3), color: '#ff3d7f' });
      }
      if (b === 1) {
        O.infoBox(g, 12, 42, [{ t: '1895', c: '#ffd200' }, 'DESCOBERTA DO RAIO-X'], { k: span(lt, T.y1895 - 0.2, T.y1895 + 0.6), color: '#ffd200' });
        if (lt > T.cirurgia - 0.5) {
          O.infoBox(g, 150, 96, [{ t: 'SEM CIRURGIA', c: '#7dff4a' }], { k: span(lt, T.cirurgia - 0.5, T.cirurgia + 0.3), color: '#7dff4a' });
        }
      }
      if (b === 2) {
        O.infoBox(g, 12, 42, [{ t: '1º EXAME DE TC', c: '#ff8a1f' }, 'EM PACIENTE'], { k: span(lt, T.first, T.first + 0.8), color: '#ff8a1f' });
        if (lt > T.brain - 0.3) {
          const p = toScreen(brainSlice, camera);
          if (p.z < 1) O.label(g, 'CÉREBRO', p.x, p.y, p.x + 50, p.y - 40, { color: '#ff9ad5', k: span(lt, T.brain - 0.3, T.brain + 0.4) });
        }
      }
      if (b === 3) {
        O.infoBox(g, 12, 42, [{ t: 'HOJE: MAIS RÁPIDO', c: '#00e08a' }, '  E MAIS PRECISO'], { k: span(lt, T.now, T.now + 0.8), color: '#00e08a' });
      }
    },
  };
}
