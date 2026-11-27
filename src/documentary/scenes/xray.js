// CENA 3 — ENTENDENDO UM RAIO-X
// Ambiente: laboratório escuro de radiografia. Uma fonte emite raios X que atravessam um braço
// (pele, músculo, osso) e chegam a um detector plano que mostra a imagem por diferença de brilho.
// Diferencia claramente: RADIOGRAFIA = 1 projeção fixa (não há rotação, não há cortes).
import * as THREE from 'three';
import { mat, glow, span, ease, easeBack, pulse, toScreen, clamp } from '../engine/core.js';
import { stage, shotCam, textPlane } from '../engine/kit.js';
import { mesh, box, cyl, person, pose } from '../engine/models.js';
import { gridTex, hazardTex } from '../engine/textures.js';
import * as O from '../engine/overlay.js';

export default function xray({ seg, at }) {
  const { scene, camera } = stage({ bg: 0x04121c, hemi: [0xd8ffd0, 0x103040, 1.2] });
  const T = {
    brilho: at('brilho', 0.15),
    energia: at('energia', 0.3),
    cinza: at('cinzentas', 0.5),
    branco: at('branco', 0.7),
    escuro: at('escuras', 0.85),
  };

  // piso de grade verde neon
  const floor = mesh(new THREE.PlaneGeometry(12, 12), mat(0xffffff, { map: gridTex(0x06231a, 0x7dff4a, 4) }));
  floor.rotation.x = -Math.PI / 2;
  floor.material.map.repeat.set(6, 6);
  scene.add(floor);

  // fonte de raios X (no alto)
  const src = new THREE.Group();
  src.add(mesh(box(0.7, 0.4, 0.5), mat(0x7dff4a)));
  src.add(mesh(cyl(0.12, 0.2, 0.2, 6), mat(0x222222), 0, -0.28, 0));
  src.add(mesh(box(0.72, 0.06, 0.52), mat(0xffffff, { map: hazardTex() }), 0, 0.12, 0));
  src.position.set(0, 3.2, 0);
  scene.add(src);
  // braço estendido em cima da mesa
  const arm = new THREE.Group();
  const skinM = mat(0xffb48a, { transparent: true, opacity: 0.7, depthWrite: false, emissive: 0x402010 });
  const muscleM = mat(0xff4a6a, { transparent: true, opacity: 0.8, depthWrite: false, emissive: 0x401020 });
  const boneM = mat(0xfff6d8, { emissive: 0x606050 });
  const fore = mesh(cyl(0.2, 0.17, 1.6, 7), skinM);
  fore.rotation.z = Math.PI / 2;
  arm.add(fore);
  const mus = mesh(cyl(0.14, 0.12, 1.5, 6), muscleM);
  mus.rotation.z = Math.PI / 2;
  arm.add(mus);
  const b1 = mesh(cyl(0.04, 0.04, 1.6, 5), boneM, 0, 0.0, 0.06);
  b1.rotation.z = Math.PI / 2;
  const b2 = mesh(cyl(0.035, 0.035, 1.6, 5), boneM, 0, 0.0, -0.06);
  b2.rotation.z = Math.PI / 2;
  arm.add(b1, b2);
  const hand = mesh(box(0.35, 0.12, 0.4), skinM, 0.95, 0, 0);
  arm.add(hand);
  // bolha de ar
  const air = mesh(new THREE.IcosahedronGeometry(0.12, 0), glow(0x113355, { transparent: true, opacity: 0.6 }), -0.4, 0.05, 0.12);
  arm.add(air);
  arm.position.set(0, 1.5, 0);
  scene.add(arm);
  // detector plano (placa) abaixo
  const det = new THREE.Group();
  det.add(mesh(box(2.4, 0.12, 1.4), mat(0x1c2a3a)));
  // tela da imagem resultante (canvas que desenhamos)
  const c = document.createElement('canvas');
  c.width = 64; c.height = 40;
  const cg = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  const img = mesh(new THREE.PlaneGeometry(2.2, 1.3), glow(0xffffff, { map: tex }), 0, 0.07, 0);
  img.rotation.x = -Math.PI / 2;
  det.add(img);
  det.position.set(0, 0.7, 0);
  scene.add(det);
  const stand = mesh(box(0.2, 0.7, 0.2), mat(0x334455), 0, 0.35, 0);
  scene.add(stand);

  // feixes: muitos raios individuais (linhas) com partículas
  const rays = new THREE.Group();
  const rayGeo = new THREE.BoxGeometry(0.02, 1, 0.02);
  const rayData = [];
  for (let i = 0; i < 14; i++) {
    const x = -0.9 + (i / 13) * 1.8;
    const m = mesh(rayGeo, glow(0x7dff4a, { transparent: true, opacity: 0.8, additive: true }));
    rays.add(m);
    const ph = mesh(new THREE.OctahedronGeometry(0.05), glow(0xeaffd0));
    rays.add(ph);
    rayData.push({ x, m, ph, phase: i * 0.37 });
  }
  scene.add(rays);

  // técnica (personagem) observando
  const tech = person({ coat: 0xffffff, shirt: 0x7dff4a, pants: 0x204020, hair: 0x2a1a0a, mask: false });
  tech.position.set(1.9, 0, 1.0);
  tech.rotation.y = -0.9;
  scene.add(tech);

  const shots = [
    { p: [0, 2.2, 4.6], l: [0, 1.6, 0], fov: 55 },
    { p: [2.4, 2.4, 2.6], l: [0, 1.4, 0], fov: 45 },
    { p: [0, 4.6, 1.2], l: [0, 0.7, 0], fov: 45 },
    { p: [-2.2, 1.6, 2.4], l: [0, 1.4, 0], fov: 42 },
    { p: [0.6, 3.6, 2.4], l: [0, 0.8, 0], fov: 40 },
  ];

  function drawImage(lt) {
    // radiografia projetada: fundo escuro (ar), tecido cinza, ossos brancos
    cg.fillStyle = '#05080c';
    cg.fillRect(0, 0, 64, 40);
    const reveal = clamp((lt - 1) / 3);
    const cols = Math.round(64 * reveal);
    cg.save();
    cg.beginPath();
    cg.rect(0, 0, cols, 40);
    cg.clip();
    cg.fillStyle = '#7a7f86';
    cg.fillRect(4, 13, 48, 14);
    cg.fillRect(52, 12, 9, 16);
    cg.fillStyle = '#f4f4f4';
    cg.fillRect(4, 16, 48, 3);
    cg.fillRect(4, 22, 48, 2);
    cg.fillStyle = '#1a2433';
    cg.fillRect(22, 15, 6, 4);
    cg.restore();
    tex.needsUpdate = true;
  }

  return {
    scene,
    camera,
    update(info) {
      const { lt } = info;
      shotCam(camera, shots, info, { dur: 1.0 });
      drawImage(lt);
      arm.rotation.y = Math.sin(lt * 0.5) * 0.08;
      rayData.forEach((r) => {
        // raio desce da fonte até o detector; o comprimento acima do braço é mais intenso
        r.m.position.set(r.x, 2.25, 0);
        r.m.scale.y = 1.9;
        r.m.material.opacity = 0.35 + pulse(lt + r.phase, 2) * 0.4;
        const y = 3.0 - ((lt * 1.6 + r.phase) % 1) * 2.3;
        // fótons sobre os ossos “param” (absorvidos), nos demais atravessam
        const overBone = Math.abs(r.x) < 0.8;
        const stopY = overBone && Math.abs(r.x) > 0.0 && (r.x * 13) % 3 < 1 ? 1.5 : 0.7;
        r.ph.position.set(r.x, Math.max(stopY, y), 0);
        r.ph.visible = y > stopY - 0.05;
      });
      pose(tech, { pose: lt > T.cinza ? 'point' : 'talk', t: lt, talk: 0.6 });
      src.position.y = 3.2 + Math.sin(lt * 3) * 0.02;
    },
    overlay(g, info) {
      const { lt } = info;
      O.infoBox(g, 12, 42, [{ t: 'RADIOGRAFIA', c: '#7dff4a' }, '1 PROJEÇÃO FIXA', { t: '(SEM ROTAÇÃO)', c: '#9aa' }], { k: span(lt, 0.3, 1.2), color: '#7dff4a' });
      const pImg = toScreen(det, camera);
      O.grayBar(g, 20, 108, W_BAR, 10);
      O.text(g, 'ESCURO', 20, 120, { size: 16, color: '#8af' });
      O.text(g, 'BRANCO', 20 + W_BAR, 120, { size: 16, color: '#fff', align: 'right' });
      if (lt > T.cinza - 0.3) O.infoBox(g, 12, 146, [{ t: 'CINZA', c: '#bbbbbb' }, 'TECIDOS MOLES', 'DENSIDADE MÉDIA'], { k: span(lt, T.cinza - 0.3, T.cinza + 0.3), color: '#aaaaaa' });
      if (lt > T.branco - 0.3) O.infoBox(g, 140, 146, [{ t: 'BRANCO', c: '#ffffff' }, 'MAT. DENSOS', 'OSSOS'], { k: span(lt, T.branco - 0.3, T.branco + 0.3), color: '#ffffff' });
      if (lt > T.escuro - 0.3) O.infoBox(g, 76, 210, [{ t: 'ESCURO', c: '#36a0ff' }, 'MENOS DENSO / AR'], { k: span(lt, T.escuro - 0.3, T.escuro + 0.3), color: '#36a0ff' });
      if (pImg.z < 1 && lt > 1.5) O.label(g, 'DETECTOR', pImg.x, pImg.y, pImg.x - 60, pImg.y + 40, { color: '#7dff4a', k: span(lt, 1.5, 2.2) });
    },
  };
}
const W_BAR = 230;
