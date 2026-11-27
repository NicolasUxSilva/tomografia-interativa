// CENA 2 — O QUE É TOMOGRAFIA
// Cenário: “planetário da física” — um corpo humano gigante low-poly sobre um pedestal no espaço.
// Exterior opaco → interior revelado; anel com tubo de raios X gira ao redor medindo de vários
// ângulos; feixes atenuados por osso/ar/músculo; fatias (cortes transversais) saem do corpo e se
// empilham num modelo 3D. Lei de Beer-Lambert, aplicações e cuidado com a dose ao final.
import * as THREE from 'three';
import { mat, glow, span, ease, easeBack, lerp, pulse, toScreen, clamp, W } from '../engine/core.js';
import { stage, shotCam, textPlane, icon, confetti } from '../engine/kit.js';
import { mesh, box, cyl, person, pose, bodyXray, beam, sliceDisc, workstation } from '../engine/models.js';
import { gridTex, checkerTex, ctSliceTex } from '../engine/textures.js';
import * as O from '../engine/overlay.js';

export default function whatis({ seg, at }) {
  const { scene, camera } = stage({ bg: 0x061038, hemi: [0xbfe3ff, 0x30104a, 1.0] });
  const T = {
    cirurgia: at('cirurgia', 0.07),
    fisica: at('fisica', 0.1),
    exame: at('diagnostico', 0.14),
    alter: at('alteracoes', 0.2),
    eletro: at('eletromagnetica', 0.27),
    tubo: at('tubo', 0.31),
    gira: at('gira', 0.33),
    dens: at('densidades', 0.37),
    aten: at('atenuacao', 0.43),
    ossos: at('ossos', 0.47),
    pulm: at('pulmoes', 0.51),
    musc: at('musculos', 0.52),
    det: at('detectores', 0.56),
    cortes: at('cortes', 0.6),
    tres: at('dimensoes', 0.62),
    beer: at('beer-lambert', 0.65),
    soc: at('sociedade', 0.71),
    hemo: at('hemorragias', 0.75),
    ioniz: at('ionizante', 0.8),
    dose: at('dose', 0.83),
    concl: at('concluir', 0.89),
    livros: at('livros', 0.97),
  };

  // palco circular
  const ped = mesh(cyl(2.2, 2.4, 0.3, 12), mat(0xffffff, { map: gridTex(0x1a2a80, 0x36e0ff, 8) }), 0, -0.15, 0);
  scene.add(ped);
  const halo = mesh(new THREE.TorusGeometry(2.5, 0.05, 3, 24), glow(0x36e0ff), 0, 0, 0);
  halo.rotation.x = Math.PI / 2;
  scene.add(halo);

  // corpo opaco (exterior) + corpo raio-x (interior)
  const outer = person({ skin: 0xf1c27d, shirt: 0xff3d7f, pants: 0x2f6bff, hair: 0x3b2414 });
  outer.scale.setScalar(1.6);
  scene.add(outer);
  const inner = bodyXray();
  inner.scale.setScalar(1.6);
  scene.add(inner);

  // anel de aquisição (tubo + detector)
  const ring = new THREE.Group();
  ring.add(mesh(new THREE.TorusGeometry(1.3, 0.08, 4, 16), mat(0xffffff)));
  const tube = mesh(box(0.35, 0.25, 0.3), mat(0xff3b3b), 0, 1.3, 0);
  ring.add(tube);
  const det = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const a = -Math.PI / 2 + i * 0.16;
    const d = mesh(box(0.16, 0.12, 0.25), mat(0x22e3a0), Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0);
    d.rotation.z = a + Math.PI / 2;
    det.add(d);
  }
  ring.add(det);
  const fan = beam(0xffe600, 2.5, 0.02, 0.8);
  fan.position.set(0, 1.25, 0);
  fan.scale.z = 0.2;
  ring.add(fan);
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);

  // fatias que saem e empilham
  const slices = [];
  for (let i = 0; i < 7; i++) {
    const s = sliceDisc(i % 3, 0.42);
    s.rotation.x = -Math.PI / 2;
    scene.add(s);
    slices.push(s);
  }

  // narradora (cientista) e computador
  const host = person({ coat: 0xffffff, shirt: 0x36e0ff, pants: 0x1a1a4a, hair: 0x5a2a10, hairStyle: 'long' });
  host.position.set(2.0, 0, 1.6);
  host.rotation.y = -0.8;
  scene.add(host);
  const ws = workstation(1);
  ws.position.set(-2.4, 0, 1.0);
  ws.rotation.y = 0.8;
  scene.add(ws);

  // ícones flutuantes
  const ic = {};
  [
    ['atom', -1.6, 4.2], ['cross', 1.6, 4.2], ['scalpel', 0, 4.4],
    ['brokenBone', -1.4, 3.6], ['lungs', 0, 3.9], ['brain', 1.4, 3.6],
    ['radiation', 0, 4.0], ['book', -1.0, 4.1], ['bulb', 1.0, 4.1],
  ].forEach(([n, x, y]) => {
    const m = icon(n, 0.7);
    m.position.set(x, y, 0.5);
    m.scale.setScalar(0.001);
    m.userData.baseY = y;
    scene.add(m);
    ic[n] = m;
  });

  // onda eletromagnética (cubinhos em senoide)
  const wave = new THREE.Group();
  for (let i = 0; i < 30; i++) wave.add(mesh(box(0.08, 0.08, 0.08), glow(0xffe600), -3 + i * 0.2, 0, 0));
  wave.position.set(0, 2.2, 1.2);
  scene.add(wave);

  // medidor de dose
  const gauge = new THREE.Group();
  gauge.add(mesh(cyl(0.6, 0.6, 0.1, 10), mat(0x222244)));
  gauge.children[0].rotation.x = Math.PI / 2;
  const needle = mesh(box(0.05, 0.5, 0.05), glow(0xff3d3d), 0, 0.22, 0.08);
  const needleP = new THREE.Group();
  needleP.add(needle);
  gauge.add(needleP);
  gauge.position.set(-1.8, 2.6, 1.0);
  scene.add(gauge);

  const conf = confetti(90, 24, [0x36e0ff, 0xff3d7f, 0xffe600, 0x7dff4a, 0xffffff], 0.1);
  scene.add(conf);

  const shots = [
    { p: [0, 2.6, 6.8], l: [0, 2.2, 0], fov: 55 },
    { p: [3.4, 3.2, 4.4], l: [0, 2.0, 0], fov: 50 },
    { p: [-3.4, 2.0, 4.6], l: [0, 2.4, 0], fov: 50 },
    { p: [0, 5.6, 3.6], l: [0, 1.8, 0], fov: 55 },
    { p: [1.2, 1.2, 5.0], l: [0, 2.8, 0], fov: 55 },
    { p: [-2.0, 3.8, 5.6], l: [0.4, 2.2, 0], fov: 48 },
  ];

  const revealK = (lt) => clamp(span(lt, T.cirurgia - 0.5, T.cirurgia + 1) - span(lt, T.soc, T.soc + 1));
  const ringOn = (lt) => span(lt, T.tubo - 1, T.tubo) * (1 - span(lt, T.soc - 1, T.soc));
  const sliceK = (lt) => span(lt, T.det, T.cortes + 1.5);
  const stackK = (lt) => span(lt, T.tres - 0.5, T.tres + 2);

  return {
    scene,
    camera,
    update(info) {
      const { lt } = info;
      shotCam(camera, shots, info, { dur: 1.3, drift: 0.2 });
      conf.userData.update(lt);
      halo.rotation.z = lt * 0.3;
      const rv = revealK(lt);
      outer.visible = rv < 0.5;
      inner.visible = rv >= 0.5;
      outer.rotation.y = inner.rotation.y = Math.sin(lt * 0.25) * 0.5;
      pose(outer, { pose: lt < T.cirurgia ? 'think' : 'idle', t: lt });
      inner.userData.organs.scale.setScalar(1 + pulse(lt, 1.1) * 0.05);
      // destaques de densidade
      const flash = (t0) => (lt > t0 - 0.2 && lt < t0 + 3 ? pulse(lt, 3) : 0);
      inner.userData.bones.children.forEach((b) => b.material.emissive?.setRGB(flash(T.ossos) * 0.6, flash(T.ossos) * 0.6, flash(T.ossos) * 0.4));
      inner.userData.organs.children[0].material.emissive?.setRGB(flash(T.pulm) * 0.5, 0, flash(T.pulm) * 0.3);

      // anel
      const ro = ringOn(lt);
      ring.visible = ro > 0;
      ring.scale.setScalar(Math.max(0.001, easeBack(ro)));
      ring.position.y = 1.6 + Math.sin(lt * 0.5) * 1.0;
      ring.rotation.z = lt * (lt > T.gira ? 4 : 0.5);
      fan.visible = lt > T.tubo;
      fan.material.opacity = 0.2 + pulse(lt, 4) * 0.3;

      // fatias
      const sk = sliceK(lt), st = stackK(lt);
      slices.forEach((s, i) => {
        const a = clamp(sk * 7 - i);
        const fanX = -2.2 + (i % 4) * 1.45, fanY = 3.6 - Math.floor(i / 4) * 0.9;
        const stackX = 2.3, stackY = 1.0 + i * 0.16;
        s.visible = a > 0 && lt < T.soc;
        s.position.set(lerp(lerp(0, fanX, ease(a)), stackX, ease(st)), lerp(lerp(1.0 + i * 0.25, fanY, ease(a)), stackY, ease(st)), lerp(0, 1.0, ease(a)));
        s.rotation.x = lerp(lerp(-Math.PI / 2, 0, ease(a)), -Math.PI / 2, ease(st));
        s.rotation.z = st > 0 ? lt * 0.5 : 0;
      });

      // ícones
      const showIc = (n, a, b) => {
        const k = span(lt, a, a + 0.5) * (1 - span(lt, b, b + 0.4));
        ic[n].scale.setScalar(Math.max(0.001, easeBack(k)));
        ic[n].position.y = ic[n].userData.baseY + Math.sin(lt * 3 + ic[n].position.x) * 0.1;
        ic[n].lookAt(camera.position);
      };
      showIc('scalpel', 1.5, T.fisica - 0.5);
      showIc('atom', T.fisica - 0.3, T.exame);
      showIc('cross', T.fisica, T.exame);
      showIc('brokenBone', T.hemo - 0.6, T.ioniz - 1);
      showIc('lungs', T.hemo, T.ioniz - 1);
      showIc('brain', T.hemo - 0.3, T.ioniz - 1);
      showIc('radiation', T.ioniz - 0.4, T.concl - 1);
      showIc('book', T.livros - 0.6, seg.duration + 5);
      showIc('bulb', T.concl, seg.duration + 5);

      // onda EM
      const wk = span(lt, T.eletro - 0.5, T.eletro) * (1 - span(lt, T.tubo, T.tubo + 0.5));
      wave.visible = wk > 0;
      wave.children.forEach((c, i) => {
        c.position.y = Math.sin(i * 0.7 - lt * 6) * 0.35 * wk;
        c.scale.setScalar(Math.max(0.001, wk));
      });
      // dose
      const gk = span(lt, T.dose - 0.5, T.dose + 0.3) * (1 - span(lt, T.concl - 1, T.concl));
      gauge.scale.setScalar(Math.max(0.001, easeBack(gk)));
      needleP.rotation.z = 1.2 - span(lt, T.dose, T.dose + 2) * 1.6 + Math.sin(lt * 8) * 0.05;
      gauge.lookAt(camera.position);

      pose(host, {
        pose: lt > T.concl ? 'present' : lt > T.ioniz ? 'stop' : lt > T.det ? 'point' : lt > T.tubo ? 'point' : 'talk',
        t: lt,
        talk: 0.8,
      });
      ws.userData.screen.material.map = ctSliceTex(Math.floor(lt / 6) % 3);
    },
    overlay(g, info) {
      const { lt } = info;
      const box = (a, b, lines, col) => {
        if (lt < a || lt > b) return;
        O.infoBox(g, 12, 42, lines, { k: span(lt, a, a + 0.6) * (1 - span(lt, b - 0.3, b)), color: col });
      };
      box(T.cirurgia - 3, T.fisica - 0.5, [{ t: 'VER POR DENTRO', c: '#36e0ff' }, 'SEM CIRURGIA?'], '#36e0ff');
      box(T.fisica - 0.5, T.exame - 0.5, [{ t: 'FÍSICA', c: '#36e0ff' }, { t: '  + MEDICINA', c: '#ff2d55' }], '#ff2d55');
      box(T.exame - 0.5, T.eletro - 0.5, [{ t: 'RAIO-X', c: '#ffe600' }, { t: '+ PROCESSAMENTO', c: '#36e0ff' }, { t: '  COMPUTACIONAL', c: '#36e0ff' }], '#ffe600');
      box(T.eletro - 0.5, T.tubo - 0.5, [{ t: 'RADIAÇÃO', c: '#ffe600' }, 'ELETROMAGNÉTICA', '× MATÉRIA'], '#ffe600');
      box(T.tubo - 0.5, T.dens - 0.5, [{ t: 'TUBO DE RAIO-X', c: '#ff3b3b' }, 'GIRA AO REDOR', 'VÁRIOS ÂNGULOS'], '#ff3b3b');
      box(T.dens - 0.5, T.aten - 0.3, [{ t: 'DENSIDADES E', c: '#fff' }, 'COMPOSIÇÕES', 'DIFERENTES'], '#ffffff');
      box(T.aten - 0.3, T.det - 0.5, [{ t: 'ATENUAÇÃO', c: '#ff5ac8' }, '= REDUÇÃO DA', 'INTENSIDADE'], '#ff5ac8');
      if (lt > T.ossos - 0.3 && lt < T.det - 0.5) {
        O.grayBar(g, 20, 104, 230, 10);
        const items = [[T.pulm, 'AR/PULMÃO: PRETO', 20, '#36a0ff'], [T.musc, 'MÚSCULOS: CINZA', 92, '#bbbbbb'], [T.ossos, 'OSSOS: BRANCO', 160, '#ffffff']];
        items.forEach(([t0, txt, x, c], i) => {
          if (lt > t0 - 0.3) O.text(g, txt, i === 1 ? 135 : i === 0 ? 20 : 250, 118 + i * 14, { size: 16, color: c, align: i === 2 ? 'right' : i === 1 ? 'center' : 'left' });
        });
      }
      box(T.det - 0.5, T.tres - 0.3, [{ t: 'DETECTORES', c: '#22e3a0' }, '→ COMPUTADOR', '→ ALGORITMOS', '→ CORTES'], '#22e3a0');
      box(T.tres - 0.3, T.beer - 0.5, [{ t: 'CORTES', c: '#36e0ff' }, 'TRANSVERSAIS', '+ 3D'], '#36e0ff');
      box(T.beer - 0.5, T.soc - 0.3, [{ t: 'LEI DE BEER-LAMBERT', c: '#ffe600' }, { t: 'I = I₀ · e^(−μ·x)', c: '#fff' }, 'INTENSIDADE DIMINUI', 'AO ATRAVESSAR'], '#ffe600');
      box(T.soc - 0.3, T.ioniz - 0.5, [{ t: 'SOCIEDADE', c: '#7dff4a' }, 'RAPIDEZ + PRECISÃO', 'HEMORRAGIAS', 'FRATURAS', 'PULMÕES'], '#7dff4a');
      box(T.ioniz - 0.5, T.concl - 0.5, [{ t: 'RADIAÇÃO IONIZANTE', c: '#ffd200' }, 'INDICAÇÃO ADEQUADA', 'CONTROLE DA DOSE'], '#ffd200');
      box(T.concl - 0.5, seg.duration + 1, [{ t: 'FÍSICA + MATEMÁTICA', c: '#36e0ff' }, { t: '+ TECNOLOGIA', c: '#ffe600' }, { t: '= PRESERVAR VIDAS', c: '#ff3d7f' }], '#ff3d7f');
      // rótulos 3D
      if (ring.visible && lt > T.tubo && lt < T.dens) {
        const p = toScreen(tube, camera);
        if (p.z < 1) O.label(g, 'TUBO', p.x, p.y, p.x + 40, p.y - 30, { color: '#ff3b3b', k: span(lt, T.tubo, T.tubo + 0.5) });
      }
    },
  };
}
