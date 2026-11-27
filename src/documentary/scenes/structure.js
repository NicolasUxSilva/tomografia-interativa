// CENA 4 — ESTRUTURA DA MÁQUINA DE TOMOGRAFIA
// Cenário: “hangar de montagem” com grade azul e faixas de alerta.
// 1) Tomógrafo completo em 3D → 2) aproximação → 3) carcaça abre ao meio → 4) vista explodida
// com rótulos (mesa, gantry, tubo de raios X, detector, anel rotativo) → 5) funcionamento
// (anel gira, mesa avança, raios atravessam ossos/músculos/ar) → 6) metais: brincos, zíperes,
// chaves; sem ímãs (≠ ressonância); artefato em estrela → 7) peças voltam e a máquina se remonta.
import * as THREE from 'three';
import { mat, glow, span, ease, easeBack, lerp, pulse, toScreen, clamp, W, H } from '../engine/core.js';
import { stage, textPlane, icon, confetti } from '../engine/kit.js';
import { mesh, box, cyl, person, pose, ctScanner, workstation, beam } from '../engine/models.js';
import { gridTex, hazardTex, ctSliceTex } from '../engine/textures.js';
import * as O from '../engine/overlay.js';

export default function structure({ seg, at }) {
  const { scene, camera } = stage({ bg: 0x0a1030, hemi: [0xdfe8ff, 0x301020, 1.0], sun: [0xffffff, 1.2, [4, 7, 5]] });
  const T = {
    fatias: at('fatias', 0.12),
    estrutura: at('estrutura', 0.18),
    mesa: at('mesa', 0.24),
    gantry: at('gantry', 0.28),
    pecas: at('pecas', 0.31),
    tubo: at('tubo', 0.35),
    det: at('detector', 0.37),
    gira: at('gira', 0.4),
    ossos: at('ossos', 0.49),
    musc: at('musculos', 0.52),
    ar: at('ar', 0.54, 0, 60),
    centenas: at('centenas', 0.57),
    computador: at('computador', 0.6),
    brincos: at('brincos', 0.69),
    chaves: at('chaves', 0.73),
    resson: at('ressonancia', 0.76),
    imas: at('imas', 0.78),
    metal: at('metal', 0.82, 1),
    cego: at('cego', 0.88),
    estrela: at('estrela', 0.94),
  };
  // fases da vista explodida
  const OPEN0 = T.estrutura - 1, OPEN1 = T.estrutura + 2; // abre ao meio
  const EXP0 = T.pecas - 1, EXP1 = T.pecas + 1.5; // separa componentes
  const BACK0 = T.gira - 1.2, BACK1 = T.gira; // reconstrói p/ funcionar
  const EXP2a = T.brincos - 1, EXP2b = T.cego + 2; // volta a abrir no trecho do metal (detector cego)
  const END0 = seg.duration - 6, END1 = seg.duration - 2.5; // remonta no final

  // piso hangar
  const floor = mesh(new THREE.PlaneGeometry(20, 20), mat(0xffffff, { map: gridTex(0x16245a, 0x36e0ff, 4) }));
  floor.rotation.x = -Math.PI / 2;
  floor.material.map.repeat.set(8, 8);
  scene.add(floor);
  const strip = mesh(new THREE.PlaneGeometry(6, 0.4), mat(0xffffff, { map: hazardTex() }), 0, 0.01, 2.6);
  strip.rotation.x = -Math.PI / 2;
  strip.material.map.repeat.set(6, 0.4);
  scene.add(strip);
  const back = mesh(new THREE.PlaneGeometry(20, 8), mat(0xffffff, { map: gridTex(0x2a1650, 0xff3d3d, 4) }), 0, 4, -5);
  back.material.map.repeat.set(5, 2);
  scene.add(back);

  const ct = ctScanner({ accent: 0xff3d3d });
  ct.position.set(0, 1.5, 0);
  scene.add(ct);
  const P = ct.userData;

  // paciente na mesa
  const patient = person({ gown: 0x7fc8ff, skin: 0xc68642, hair: 0x111111 });
  patient.rotation.x = -Math.PI / 2;
  patient.scale.setScalar(0.85);
  P.table.add(patient);

  // computador
  const ws = workstation(0);
  ws.position.set(2.8, 0, 1.4);
  ws.rotation.y = -0.7;
  scene.add(ws);
  const tech = person({ coat: 0xffffff, shirt: 0xff3d3d, pants: 0x222244, hair: 0x2a1a0a });
  tech.position.set(3.2, 0, 2.3);
  tech.rotation.y = -2.4;
  scene.add(tech);

  // feixe (leque) do tubo ao detector
  const fan = beam(0xffe600, 1.9, 0.02, 0.6);
  fan.position.set(0, 0.85, 0);
  fan.scale.z = 0.18;
  P.rotor.add(fan);

  // objetos metálicos (sprites)
  const metals = ['earring', 'zipper', 'key'].map((n, i) => {
    const m = icon(n, 0.5);
    m.position.set(-1.2 + i * 1.2, 3.2, 1.6);
    scene.add(m);
    return m;
  });
  const magnet = icon('magnet', 0.8);
  magnet.position.set(-2.4, 2.4, 1.2);
  scene.add(magnet);
  const xMark = textPlane('X', { color: '#ff2d2d', h: 0.9, px: 8 });
  xMark.position.set(-2.4, 2.4, 1.3);
  scene.add(xMark);

  // tela grande com fatia (com artefato em estrela desenhado por cima no overlay)
  const screen = new THREE.Group();
  screen.add(mesh(box(1.5, 1.5, 0.08), mat(0x111122)));
  const scr = mesh(new THREE.PlaneGeometry(1.36, 1.36), glow(0xffffff, { map: ctSliceTex(2) }), 0, 0, 0.05);
  screen.add(scr);
  screen.position.set(0, 4.2, -1.0);
  scene.add(screen);

  const conf = confetti(50, 18, [0xff3d3d, 0xffe600, 0x36e0ff, 0xffffff]);
  scene.add(conf);

  // ---- câmera: roteiro por fases + troca de ângulo por frase ----
  function shotFor(lt, ci) {
    const alt = ((ci % 3) + 3) % 3;
    if (lt < OPEN0) return [{ p: [5.4, 3.2, 6.4], l: [0, 1.3, 0.6], fov: 50 }, { p: [-4.6, 2.4, 5.6], l: [0, 1.4, 0.8], fov: 50 }, { p: [0.5, 5.6, 6.6], l: [0, 1.2, 0.5], fov: 50 }][alt];
    if (lt < EXP0) return [{ p: [0, 2.0, 5.0], l: [0, 1.4, 0], fov: 50 }, { p: [1.6, 1.8, 4.4], l: [0, 1.4, 0.4], fov: 48 }, { p: [-1.6, 2.6, 4.6], l: [0, 1.3, 0.8], fov: 48 }][alt];
    if (lt < BACK0) {
      // vista explodida: câmera mira o componente sendo citado
      if (lt > T.det - 0.5) return { p: [-1.4, 0.6, 4.6], l: [0, -0.4, 0], fov: 45 };
      if (lt > T.tubo - 0.5) return { p: [1.0, 3.6, 4.6], l: [0, 3.0, 0], fov: 45 };
      if (lt > T.gantry - 0.5) return { p: [0, 2.0, 7.4], l: [0, 1.5, 0], fov: 55 };
      return { p: [2.6, 1.8, 6.4], l: [0, 1.2, 1.6], fov: 50 };
    }
    if (lt < EXP2a) return [{ p: [0, 1.6, 4.2], l: [0, 1.5, 0], fov: 55 }, { p: [3.6, 2.4, 3.8], l: [0, 1.4, 0.5], fov: 48 }, { p: [3.4, 3.0, 4.0], l: [2.8, 1.6, 1.2], fov: 48 }][T.computador < lt ? 2 : alt % 2];
    if (lt < END0) return [{ p: [0, 3.4, 6.4], l: [0, 2.6, 0.6], fov: 55 }, { p: [-2.4, 3.0, 5.2], l: [-1.2, 2.6, 1.0], fov: 50 }, { p: [0.6, 4.4, 4.6], l: [0, 4.0, -1], fov: 48 }][lt > T.estrela - 1 ? 2 : alt % 2];
    return { p: [4.8, 3.0, 6.0], l: [0, 1.4, 0.4], fov: 50 };
  }
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), lA = new THREE.Vector3(), lB = new THREE.Vector3();

  function explodeAmount(lt) {
    const e1 = span(lt, EXP0, EXP1) * (1 - span(lt, BACK0, BACK1));
    const e2 = span(lt, EXP2a + 6, EXP2a + 8) * (1 - span(lt, END0, END1)); // volta a separar para mostrar o detector "cego"
    return Math.max(e1, e2 * 0.6);
  }
  function openAmount(lt) {
    return span(lt, OPEN0, OPEN1) * (1 - span(lt, END0, END1));
  }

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
      camera.position.x += Math.sin(lt * 0.33) * 0.15;
      camera.lookAt(lA.lerp(lB, k));
      camera.fov = lerp(A.fov, B.fov, k);
      camera.updateProjectionMatrix();
      conf.userData.update(lt);

      const op = ease(openAmount(lt));
      const ex = ease(explodeAmount(lt));
      // abre ao meio
      P.shellL.position.x = -op * 1.6 - ex * 0.8;
      P.shellR.position.x = op * 1.6 + ex * 0.8;
      P.shellL.position.z = P.shellR.position.z = -ex * 0.6;
      // explode: tubo sobe, detector desce, anel recua, mesa avança
      P.tube.position.y = 0.95 + ex * 1.4;
      P.detectors.position.y = -ex * 1.3;
      P.collimator.position.y = 0.72 + ex * 1.0;
      P.rotor.position.z = ex * 0.3;
      P.table.position.z = ex * 1.4;
      P.table.position.y = -ex * 0.2;

      // funcionamento: gira e mesa avança
      const running = lt > T.gira - 0.5 && lt < EXP2a + 6;
      const spin = running ? (lt - T.gira) * 8 : 0;
      P.rotor.rotation.z = spin + (ex > 0 ? Math.sin(lt) * 0.1 : 0);
      // mesa: entra (posição base z=1.6 → avança dentro do túnel)
      const slide = span(lt, T.mesa - 0.5, T.mesa + 3) * (1 - span(lt, EXP0, EXP0 + 1)) + span(lt, T.gira, T.gira + 14) * (1 - span(lt, END0, END1));
      P.table.children[0].position.z = 1.6 - slide * 1.6;
      P.table.children[1].position.z = 1.6 - slide * 1.6;
      patient.position.set(0, -0.2, 2.2 - slide * 1.6);
      pose(patient, { pose: 'lie', t: lt });
      fan.visible = running || (lt > T.cego - 2 && lt < END0);
      fan.material.opacity = 0.25 + pulse(lt, 5) * 0.3;

      // destaque do componente citado (piscar emissivo)
      const blink = (obj, t0, t1, t2 = -1, t3 = -1) => {
        const inW = (lt > t0 && lt < t1) || (lt > t2 && lt < t3);
        const on = inW ? pulse(lt, 2.5) * 0.7 : 0;
        obj.traverse((o) => o.material?.emissive && o.material.emissive.setRGB(on, on * 0.8, on * 0.2));
      };
      blink(P.table, T.mesa - 0.3, T.mesa + 3);
      blink(P.shellL, T.gantry - 0.3, T.gantry + 2.5);
      blink(P.shellR, T.gantry - 0.3, T.gantry + 2.5);
      blink(P.tube, T.tubo - 0.3, T.tubo + 2.5);
      blink(P.detectors, T.det - 0.3, T.det + 2.5, T.cego - 0.5, T.cego + 2);

      // metais caem
      metals.forEach((m, i) => {
        const a = span(lt, T.brincos - 0.3 + i * 0.6, T.brincos + 0.4 + i * 0.6) * (1 - span(lt, T.resson - 0.5, T.resson));
        m.scale.setScalar(Math.max(0.001, easeBack(a)));
        m.position.y = 3.2 + Math.sin(lt * 3 + i) * 0.1;
        m.lookAt(camera.position);
      });
      const mg = span(lt, T.resson - 0.3, T.resson + 0.5) * (1 - span(lt, T.metal - 0.5, T.metal));
      magnet.scale.setScalar(Math.max(0.001, easeBack(mg)));
      xMark.scale.setScalar(Math.max(0.001, easeBack(span(lt, T.imas - 0.3, T.imas + 0.3)) * mg));
      magnet.lookAt(camera.position);
      xMark.lookAt(camera.position);
      const sk = span(lt, T.computador - 0.5, T.computador + 0.5) * (1 - span(lt, T.brincos - 1, T.brincos - 0.5)) + span(lt, T.cego, T.cego + 1);
      screen.scale.setScalar(Math.max(0.001, easeBack(clamp(sk))));
      screen.lookAt(camera.position);
      pose(tech, { pose: lt > T.computador - 0.5 && lt < T.brincos ? 'type' : lt > T.brincos && lt < T.resson ? 'stop' : 'talk', t: lt, talk: 0.5 });
    },
    overlay(g, info) {
      const { lt } = info;
      // comparação raio-x comum × tomografia (início)
      if (lt < OPEN0 + 1) {
        O.infoBox(g, 12, 42, [{ t: 'RAIO-X COMUM:', c: '#ffe600' }, 'FOTO "CHAPADA"', 'ÓRGÃOS SOBREPOSTOS'], { k: span(lt, 1, 2), color: '#ffe600' });
        if (lt > T.fatias - 0.5) O.infoBox(g, 140, 42, [{ t: 'TOMÓGRAFO:', c: '#36e0ff' }, 'FATIAS + 3D', 'RAIO-X + MATEMÁTICA'], { k: span(lt, T.fatias - 0.5, T.fatias + 0.3), color: '#36e0ff' });
      }
      const L = (obj, txt, col, t0, dx, dy) => {
        if (lt < t0) return;
        const p = toScreen(obj, camera);
        if (p.z > 1 || p.x < -40 || p.x > W + 40 || p.y < 30 || p.y > H - 60) return;
        O.label(g, txt, p.x, p.y, p.x + dx, p.y + dy, { color: col, k: span(lt, t0, t0 + 0.6) });
      };
      const exploded = explodeAmount(lt) > 0.5;
      if (lt > OPEN0 && lt < BACK0 + 0.5) {
        L(P.table.children[1], 'MESA DE EXAME', '#37c8ff', T.mesa - 0.3, 40, 40);
        L(P.shellR, 'GANTRY (ANEL)', '#ff3d3d', T.gantry - 0.3, -60, -60);
        if (exploded) {
          L(P.tube, 'TUBO DE RAIO-X', '#ffe600', T.tubo - 0.3, 50, -30);
          L(P.detectors, 'DETECTOR', '#22e3a0', T.det - 0.3, -50, 30);
          L(P.collimator, 'COLIMADOR', '#c8d0e0', T.tubo + 1, -60, -10);
        }
      }
      if (lt > T.pecas - 0.5 && lt < T.gira) O.infoBox(g, 12, 42, [{ t: 'FRENTE A FRENTE:', c: '#fff' }, { t: 'TUBO ↔ DETECTOR', c: '#ffe600' }], { k: span(lt, T.pecas - 0.5, T.pecas + 0.3), color: '#ffe600' });
      if (lt > T.gira - 0.3 && lt < T.brincos - 1) {
        O.infoBox(g, 12, 42, [{ t: 'ANEL GIRA EM', c: '#ff3d3d' }, 'ALTA VELOCIDADE', '+ MESA AVANÇA'], { k: span(lt, T.gira - 0.3, T.gira + 0.4), color: '#ff3d3d' });
        if (lt > T.ossos - 0.3) {
          const rows = [[T.ossos, 'OSSOS: BLOQUEIAM QUASE TUDO', '#ffffff'], [T.musc, 'MÚSC./ÓRGÃOS: ABSORVEM UM POUCO', '#ff9aa8'], [T.ar, 'AR DOS PULMÕES: PASSA DIRETO', '#36a0ff']];
          rows.forEach(([t0, txt, c], i) => lt > t0 - 0.3 && O.text(g, txt, 14, 98 + i * 14, { size: 16, color: c }));
        }
        if (lt > T.centenas - 0.3) O.infoBox(g, 130, 150, [{ t: 'CENTENAS', c: '#22e3a0' }, 'DE ÂNGULOS', '→ COMPUTADOR', '→ TONS DE CINZA'], { k: span(lt, T.centenas - 0.3, T.centenas + 0.3), color: '#22e3a0' });
      }
      if (lt > T.brincos - 1 && lt < T.resson - 0.5) O.infoBox(g, 12, 42, [{ t: 'RETIRE METAIS:', c: '#ffd200' }, 'BRINCOS · ZÍPERES', 'CHAVES'], { k: span(lt, T.brincos - 1, T.brincos), color: '#ffd200' });
      if (lt > T.resson - 0.5 && lt < T.metal - 0.5) O.infoBox(g, 12, 42, [{ t: 'TC NÃO TEM ÍMÃS', c: '#36e0ff' }, '(≠ RESSONÂNCIA)', 'SEM RISCO DE PUXAR'], { k: span(lt, T.resson - 0.5, T.resson + 0.3), color: '#36e0ff' });
      if (lt > T.metal - 0.5 && lt < END0) {
        O.infoBox(g, 12, 42, [{ t: 'METAL = PAREDE', c: '#ff3d3d' }, 'DETECTOR FICA "CEGO"', lt > T.estrela - 1 ? 'ARTEFATO EM ESTRELA' : ''], { k: span(lt, T.metal - 0.5, T.metal + 0.3), color: '#ff3d3d' });
        // artefato em estrela sobre a tela
        if (lt > T.estrela - 1.5) {
          const p = toScreen(screen, camera);
          if (p.z < 1) {
            const kk = span(lt, T.estrela - 1.5, T.estrela);
            for (let a = 0; a < 12; a++) {
              const ang = (a / 12) * Math.PI * 2 + 0.1;
              const len = 50 * kk * (0.7 + 0.3 * Math.sin(lt * 6 + a));
              O.line(g, p.x, p.y, p.x + Math.cos(ang) * len, p.y + Math.sin(ang) * len, a % 2 ? '#ffffff' : '#ffe600');
            }
            g.fillStyle = '#fff';
            g.fillRect(p.x - 3, p.y - 3, 7, 7);
          }
        }
      }
    },
  };
}
