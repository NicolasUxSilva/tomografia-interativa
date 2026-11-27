// Modelos low-poly procedurais (~300 triângulos nos principais), flat shading.
import * as THREE from 'three';
import { mat, glow, lerp, clamp } from './core.js';
import { clothTex, noiseTex, panelTex, ctSliceTex, gridTex, hazardTex } from './textures.js';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 6) => new THREE.CylinderGeometry(rt, rb, h, s);

function mesh(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  return m;
}

function pivot(x, y, z, child) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (child) g.add(child);
  return g;
}

export function triCount(obj) {
  let n = 0;
  obj.traverse((o) => {
    if (o.isMesh) {
      const g = o.geometry;
      n += (g.index ? g.index.count : g.attributes.position.count) / 3;
    }
  });
  return n;
}

// ------------------------------------------------------------------
// PERSONAGEM (~300 tris): cabeça, cabelo, tronco, braços e pernas articulados
// ------------------------------------------------------------------
export function person({
  skin = 0xf1c27d,
  shirt = 0x3366ff,
  pants = 0x222244,
  hair = 0x3b2414,
  coat = null, // jaleco
  hairStyle = 'short', // short | bald | long | cap
  cap = null,
  glasses = false,
  mask = false,
  gown = null, // avental do paciente
} = {}) {
  const P = new THREE.Group();
  const skinM = mat(0xffffff, { map: clothTex(skin) });
  const shirtM = mat(0xffffff, { map: clothTex(gown ?? shirt) });
  const pantsM = mat(0xffffff, { map: clothTex(gown ?? pants) });
  const coatM = coat ? mat(0xffffff, { map: clothTex(coat) }) : null;
  const shoeM = mat(0x1b1b1b);

  const hips = pivot(0, 0.95, 0);
  P.add(hips);
  const torso = pivot(0, 0, 0);
  hips.add(torso);
  torso.add(mesh(cyl(0.2, 0.17, 0.62, 6), coatM || shirtM, 0, 0.33, 0));
  if (coat) torso.add(mesh(cyl(0.19, 0.25, 0.5, 6), coatM, 0, -0.08, 0));
  if (coat) torso.add(mesh(box(0.08, 0.3, 0.02), shirtM, 0, 0.45, 0.19));

  const neck = pivot(0, 0.66, 0);
  torso.add(neck);
  const head = pivot(0, 0.05, 0);
  neck.add(head);
  const skull = mesh(new THREE.IcosahedronGeometry(0.17, 1), skinM, 0, 0.14, 0);
  skull.scale.set(1, 1.12, 1);
  head.add(skull);
  // olhos (pixels escuros) e nariz
  const eyeM = glow(0x111111);
  head.add(mesh(box(0.03, 0.04, 0.02), eyeM, -0.06, 0.17, 0.16));
  head.add(mesh(box(0.03, 0.04, 0.02), eyeM, 0.06, 0.17, 0.16));
  head.add(mesh(new THREE.TetrahedronGeometry(0.035), skinM, 0, 0.12, 0.17));
  if (glasses) {
    const gM = glow(0x222222);
    head.add(mesh(box(0.08, 0.06, 0.01), gM, -0.065, 0.17, 0.175));
    head.add(mesh(box(0.08, 0.06, 0.01), gM, 0.065, 0.17, 0.175));
  }
  if (mask) head.add(mesh(box(0.22, 0.1, 0.05), mat(0x9fe6ff), 0, 0.08, 0.15));
  const hairM = mat(0xffffff, { map: noiseTex(hair, 0.2) });
  if (hairStyle === 'short' || hairStyle === 'long') {
    const h = mesh(new THREE.SphereGeometry(0.185, 7, 4, 0, Math.PI * 2, 0, Math.PI * 0.5), hairM, 0, 0.17, -0.01);
    h.scale.set(1, 1.05, 1.05);
    head.add(h);
    if (hairStyle === 'long') head.add(mesh(box(0.34, 0.32, 0.1), hairM, 0, 0.02, -0.12));
  } else if (hairStyle === 'bald') {
    const h = mesh(new THREE.SphereGeometry(0.182, 7, 3, 0, Math.PI * 2, Math.PI * 0.38, Math.PI * 0.22), hairM, 0, 0.15, 0);
    head.add(h);
  }
  if (cap) {
    const c = mesh(new THREE.SphereGeometry(0.19, 7, 3, 0, Math.PI * 2, 0, Math.PI * 0.45), mat(cap), 0, 0.18, 0);
    head.add(c);
  }

  function arm(side) {
    const sh = pivot(side * 0.25, 0.58, 0);
    sh.add(mesh(cyl(0.065, 0.055, 0.34, 5), coatM || shirtM, 0, -0.17, 0));
    const el = pivot(0, -0.34, 0);
    sh.add(el);
    el.add(mesh(cyl(0.055, 0.05, 0.3, 5), coatM ? coatM : skinM, 0, -0.15, 0));
    el.add(mesh(box(0.08, 0.1, 0.06), skinM, 0, -0.34, 0));
    torso.add(sh);
    return { sh, el };
  }
  function leg(side) {
    const hp = pivot(side * 0.1, 0, 0);
    hp.add(mesh(cyl(0.08, 0.07, 0.45, 5), pantsM, 0, -0.22, 0));
    const kn = pivot(0, -0.45, 0);
    hp.add(kn);
    kn.add(mesh(cyl(0.07, 0.06, 0.42, 5), pantsM, 0, -0.21, 0));
    kn.add(mesh(box(0.11, 0.07, 0.2), shoeM, 0, -0.45, 0.04));
    hips.add(hp);
    return { hp, kn };
  }
  const L = arm(1), R = arm(-1);
  const LL = leg(1), RL = leg(-1);
  P.userData = { hips, torso, neck, head, armL: L, armR: R, legL: LL, legR: RL };
  P.traverse((o) => (o.castShadow = false));
  return P;
}

const POSES = {
  idle: { aL: [0.05, 0, 0.12], aR: [0.05, 0, -0.12], eL: 0.15, eR: 0.15, head: [0, 0], torso: 0, legs: [0, 0, 0, 0] },
  talk: { aL: [-0.5, 0, 0.25], aR: [-0.3, 0, -0.2], eL: 1.2, eR: 0.9, head: [0.05, 0.1], torso: 0.02, legs: [0, 0, 0, 0] },
  point: { aL: [0.05, 0, 0.12], aR: [-1.45, 0, -0.35], eL: 0.15, eR: 0.1, head: [0, -0.35], torso: 0, legs: [0, 0, 0, 0] },
  present: { aL: [-1.1, 0, 0.7], aR: [-1.1, 0, -0.7], eL: 0.6, eR: 0.6, head: [-0.05, 0], torso: -0.03, legs: [0, 0, 0, 0] },
  think: { aL: [0.1, 0, 0.1], aR: [-1.3, 0, -0.1], eL: 0.2, eR: 2.3, head: [0.15, 0.2], torso: 0.04, legs: [0, 0, 0, 0] },
  cheer: { aL: [-2.8, 0, 0.3], aR: [-2.8, 0, -0.3], eL: 0.2, eR: 0.2, head: [-0.2, 0], torso: -0.05, legs: [0, 0, 0, 0] },
  type: { aL: [-0.9, 0, 0.1], aR: [-0.9, 0, -0.1], eL: 0.9, eR: 0.9, head: [0.3, 0], torso: 0.1, legs: [0, 0, 0, 0] },
  sit: { aL: [-0.6, 0, 0.1], aR: [-0.6, 0, -0.1], eL: 0.8, eR: 0.8, head: [0.1, 0], torso: 0, legs: [-1.5, 1.5, -1.5, 1.5] },
  lie: { aL: [0.05, 0, 0.05], aR: [0.05, 0, -0.05], eL: 0, eR: 0, head: [0, 0], torso: 0, legs: [0, 0, 0, 0] },
  armsUp: { aL: [-3.0, 0, 0.15], aR: [-3.0, 0, -0.15], eL: 0.3, eR: 0.3, head: [0, 0], torso: 0, legs: [0, 0, 0, 0] },
  hold: { aL: [-1.0, 0, 0.3], aR: [-1.0, 0, -0.3], eL: 1.0, eR: 1.0, head: [0.25, 0], torso: 0.05, legs: [0, 0, 0, 0] },
  stop: { aL: [0.05, 0, 0.12], aR: [-1.6, 0, -0.1], eL: 0.15, eR: 1.6, head: [0, 0], torso: 0, legs: [0, 0, 0, 0] },
};

/**
 * Aplica pose (com mistura entre poses) e micro-animação (respiração, fala, caminhada).
 * @param {object} o { pose, from, k, t, walk, talk }
 */
export function pose(P, { pose: name = 'idle', from = null, k = 1, t = 0, walk = 0, talk = 0 }) {
  const u = P.userData;
  const A = POSES[from] || POSES[name];
  const B = POSES[name] || POSES.idle;
  const mix = (a, b) => (Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], k)) : lerp(a, b, k));
  const p = {};
  for (const key in B) p[key] = mix(A[key], B[key]);

  const breathe = Math.sin(t * 2.2) * 0.02;
  const gest = talk ? Math.sin(t * 5.3) * 0.25 * talk : 0;
  const gest2 = talk ? Math.sin(t * 4.1 + 1) * 0.2 * talk : 0;
  u.armL.sh.rotation.set(p.aL[0] + gest + Math.sin(t * walk * 6) * 0.5 * (walk ? 1 : 0), p.aL[1], p.aL[2]);
  u.armR.sh.rotation.set(p.aR[0] + gest2 - Math.sin(t * walk * 6) * 0.5 * (walk ? 1 : 0), p.aR[1], p.aR[2]);
  u.armL.el.rotation.set(-p.eL - Math.abs(gest) * 0.5, 0, 0);
  u.armR.el.rotation.set(-p.eR - Math.abs(gest2) * 0.5, 0, 0);
  u.head.rotation.set(p.head[0] + (talk ? Math.sin(t * 7) * 0.05 : 0), p.head[1] + Math.sin(t * 0.9) * 0.08, 0);
  u.torso.rotation.set(p.torso + breathe, 0, 0);
  u.torso.scale.y = 1 + breathe * 0.5;
  const sw = walk ? Math.sin(t * 6 * walk) * 0.6 : 0;
  u.legL.hp.rotation.x = p.legs[0] + sw;
  u.legL.kn.rotation.x = p.legs[1] + (walk ? Math.max(0, -sw) : 0);
  u.legR.hp.rotation.x = p.legs[2] - sw;
  u.legR.kn.rotation.x = p.legs[3] + (walk ? Math.max(0, sw) : 0);
  u.hips.position.y = 0.95 + (walk ? Math.abs(Math.sin(t * 6 * walk)) * 0.04 : 0);
  if (name === 'sit') u.hips.position.y = lerp(0.95, 0.5, k);
}

// ------------------------------------------------------------------
// TOMÓGRAFO (CT) — modular para vista explodida
// ------------------------------------------------------------------
export function ctScanner({ shell = 0xf2f4ff, accent = 0x2f6bff } = {}) {
  const G = new THREE.Group();
  const shellM = mat(0xffffff, { map: noiseTex(shell, 0.05) });
  const accentM = mat(accent);
  const parts = {};

  // Gantry: carcaça externa (anel com abertura), dividida em duas metades p/ "abrir ao meio"
  const half = (sign) => {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.38, 4, 10, Math.PI), shellM);
    ring.rotation.z = sign > 0 ? -Math.PI / 2 : Math.PI / 2;
    ring.scale.z = 1.4;
    g.add(ring);
    const base = mesh(box(0.9, 0.5, 0.95), shellM, sign * 0.55, -1.15, 0);
    g.add(base);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 3, 10, Math.PI), accentM);
    stripe.rotation.z = ring.rotation.z;
    stripe.position.z = 0.53;
    g.add(stripe);
    return g;
  };
  parts.shellL = half(-1);
  parts.shellR = half(1);
  G.add(parts.shellL, parts.shellR);

  // Anel rotativo interno (rotor) com tubo de raios X e detectores
  const rotor = new THREE.Group();
  parts.rotor = rotor;
  const rotorRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 3, 12), mat(0x6c7a99));
  rotor.add(rotorRing);
  // Tubo de raios X
  const tube = new THREE.Group();
  tube.add(mesh(cyl(0.13, 0.13, 0.36, 6), mat(0xff3b3b), 0, 0, 0));
  tube.children[0].rotation.z = Math.PI / 2;
  tube.add(mesh(box(0.2, 0.12, 0.2), mat(0xffd23b), 0, -0.14, 0));
  tube.position.set(0, 0.95, 0);
  rotor.add(tube);
  parts.tube = tube;
  // Arco de detectores
  const det = new THREE.Group();
  const detM = mat(0x22e3a0, { map: gridTex(0x22e3a0, 0x0b5e44, 8) });
  for (let i = -4; i <= 4; i++) {
    const a = -Math.PI / 2 + i * 0.13;
    const b = mesh(box(0.13, 0.12, 0.3), detM, Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0);
    b.rotation.z = a + Math.PI / 2;
    det.add(b);
  }
  rotor.add(det);
  parts.detectors = det;
  // Colimador (fenda) logo abaixo do tubo
  const coll = mesh(box(0.28, 0.05, 0.12), mat(0x333344), 0, 0.72, 0);
  rotor.add(coll);
  parts.collimator = coll;
  G.add(rotor);

  // Mesa do paciente
  const table = new THREE.Group();
  table.add(mesh(box(0.55, 0.08, 2.6), mat(0xffffff, { map: noiseTex(0xe8ecff, 0.05) }), 0, -0.35, 1.6));
  table.add(mesh(box(0.42, 0.06, 2.4), mat(0x37c8ff), 0, -0.29, 1.6));
  const legT = mesh(box(0.35, 0.8, 0.6), shellM, 0, -0.95, 2.3);
  table.add(legT);
  parts.table = table;
  parts.tableTop = table.children.slice(0, 2);
  G.add(table);

  // Painel de controle no gantry
  const panel = mesh(box(0.35, 0.22, 0.04), mat(0xffffff, { map: panelTex() }), 0.75, 0.25, 0.56);
  parts.panel = panel;
  parts.shellR.add(panel);
  G.userData = parts;
  return G;
}

/** Estação de trabalho (computador de reconstrução). */
export function workstation(slice = 0) {
  const G = new THREE.Group();
  G.add(mesh(box(1.4, 0.08, 0.7), mat(0xffffff, { map: noiseTex(0x8896b8, 0.08) }), 0, 0.75, 0));
  G.add(mesh(box(0.08, 0.75, 0.6), mat(0x55607a), -0.6, 0.37, 0));
  G.add(mesh(box(0.08, 0.75, 0.6), mat(0x55607a), 0.6, 0.37, 0));
  const mon = new THREE.Group();
  mon.add(mesh(box(0.7, 0.5, 0.05), mat(0x222831)));
  const scr = mesh(new THREE.PlaneGeometry(0.62, 0.42), glow(0xffffff, { map: ctSliceTex(slice) }), 0, 0, 0.03);
  mon.add(scr);
  mon.position.set(0, 1.15, -0.15);
  G.add(mon);
  G.add(mesh(box(0.06, 0.2, 0.06), mat(0x222831), 0, 0.88, -0.17));
  G.add(mesh(box(0.5, 0.03, 0.18), mat(0x333a48), 0, 0.8, 0.15));
  G.userData = { screen: scr, monitor: mon };
  return G;
}

/** Corpo humano simplificado translúcido com órgãos internos. */
export function bodyXray() {
  const G = new THREE.Group();
  const skinM = mat(0x7fd4ff, { transparent: true, opacity: 0.35, depthWrite: false });
  const skin = new THREE.Group();
  skin.add(mesh(new THREE.IcosahedronGeometry(0.22, 1), skinM, 0, 1.68, 0));
  skin.add(mesh(cyl(0.3, 0.24, 0.75, 7), skinM, 0, 1.18, 0));
  skin.add(mesh(cyl(0.24, 0.2, 0.3, 7), skinM, 0, 0.66, 0));
  [-1, 1].forEach((s) => {
    const a = mesh(cyl(0.07, 0.06, 0.7, 5), skinM, s * 0.38, 1.12, 0);
    a.rotation.z = s * 0.12;
    skin.add(a);
    skin.add(mesh(cyl(0.1, 0.07, 0.85, 5), skinM, s * 0.12, 0.08, 0));
  });
  G.add(skin);

  const boneM = mat(0xfff6d8);
  const bones = new THREE.Group();
  bones.add(mesh(new THREE.IcosahedronGeometry(0.17, 1), boneM, 0, 1.7, 0));
  for (let i = 0; i < 9; i++) bones.add(mesh(box(0.06, 0.05, 0.06), boneM, 0, 0.75 + i * 0.09, -0.08));
  for (let i = 0; i < 5; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.018, 3, 8, Math.PI * 1.6), boneM);
    r.rotation.x = Math.PI / 2;
    r.rotation.z = Math.PI * 0.7;
    r.position.set(0, 1.0 + i * 0.09, -0.01);
    bones.add(r);
  }
  bones.add(mesh(box(0.4, 0.1, 0.12), boneM, 0, 0.62, 0));
  [-1, 1].forEach((s) => {
    bones.add(mesh(cyl(0.025, 0.025, 0.65, 4), boneM, s * 0.38, 1.12, 0));
    bones.add(mesh(cyl(0.035, 0.03, 0.8, 4), boneM, s * 0.12, 0.08, 0));
  });
  G.add(bones);

  const organs = new THREE.Group();
  const lungM = mat(0xff6fa8);
  organs.add(mesh(new THREE.IcosahedronGeometry(0.13, 0), lungM, -0.12, 1.22, 0.02));
  organs.add(mesh(new THREE.IcosahedronGeometry(0.13, 0), lungM, 0.12, 1.22, 0.02));
  organs.children.forEach((o) => o.scale.set(0.9, 1.5, 0.8));
  organs.add(mesh(new THREE.IcosahedronGeometry(0.08, 0), mat(0xff2d3d), 0.04, 1.12, 0.07));
  organs.add(mesh(new THREE.IcosahedronGeometry(0.11, 0), mat(0xb04a1f), -0.1, 0.92, 0.05));
  const brain = mesh(new THREE.IcosahedronGeometry(0.13, 1), mat(0xff9ad5), 0, 1.72, 0.01);
  organs.add(brain);
  G.add(organs);
  G.userData = { skin, bones, organs, brain };
  return G;
}

/** Tubo de raios X antigo (ampola de Crookes) em vidro. */
export function crookesTube() {
  const G = new THREE.Group();
  const glass = mesh(new THREE.SphereGeometry(0.35, 8, 6), mat(0x9ff0ff, { transparent: true, opacity: 0.45, depthWrite: false }));
  glass.scale.set(1.4, 1, 1);
  G.add(glass);
  const arm1 = mesh(cyl(0.06, 0.06, 0.5, 5), mat(0x9ff0ff, { transparent: true, opacity: 0.5 }), -0.65, 0, 0);
  arm1.rotation.z = Math.PI / 2;
  G.add(arm1);
  const arm2 = arm1.clone();
  arm2.position.x = 0.65;
  G.add(arm2);
  G.add(mesh(box(0.06, 0.18, 0.18), mat(0xc0c0c0), -0.25, 0, 0));
  G.add(mesh(box(0.06, 0.2, 0.2), mat(0xffb347), 0.25, 0, 0));
  const core = mesh(new THREE.IcosahedronGeometry(0.12, 0), glow(0x7dff6a, { transparent: true, opacity: 0.8 }));
  G.add(core);
  G.userData = { core };
  return G;
}

/** Mesa de laboratório antiga. */
export function labBench(w = 2.4, color = 0x8a5a2b, map) {
  const G = new THREE.Group();
  const m = mat(0xffffff, { map });
  G.add(mesh(box(w, 0.1, 0.9), m, 0, 0.9, 0));
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => G.add(mesh(box(0.08, 0.9, 0.08), m, sx * (w / 2 - 0.1), 0.45, sz * 0.35))));
  return G;
}

/** Cama/maca simples. */
export function stretcher() {
  const G = new THREE.Group();
  G.add(mesh(box(0.7, 0.12, 2), mat(0xffffff, { map: noiseTex(0xdfe8ff, 0.05) }), 0, 0.8, 0));
  G.add(mesh(box(0.6, 0.1, 0.35), mat(0xffffff), 0, 0.9, -0.75));
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => G.add(mesh(cyl(0.03, 0.03, 0.75, 4), mat(0x8899aa), sx * 0.3, 0.38, sz * 0.9))));
  return G;
}

/** Placa de sinalização com ícone (sprite). */
export function sign(tex, frame = 0xffd200, size = 0.8) {
  const G = new THREE.Group();
  G.add(mesh(box(size + 0.1, size + 0.1, 0.05), mat(frame)));
  G.add(mesh(new THREE.PlaneGeometry(size, size), glow(0xffffff, { map: tex, transparent: true }), 0, 0, 0.03));
  return G;
}

/** Feixe (cone) de raios X — material aditivo. */
export function beam(color = 0x66ffcc, len = 2, rTop = 0.02, rBottom = 0.6) {
  const g = new THREE.ConeGeometry(rBottom, len, 8, 1, true);
  g.translate(0, -len / 2, 0);
  g.rotateX(Math.PI);
  const m = mesh(g, glow(color, { transparent: true, opacity: 0.35, additive: true, side: THREE.DoubleSide }));
  return m;
}

/** Piso + paredes de uma sala simples. */
export function room({ floor, wall, w = 10, d = 10, h = 5, backOnly = false }) {
  const G = new THREE.Group();
  const f = mesh(new THREE.PlaneGeometry(w, d), mat(0xffffff, { map: floor }));
  f.rotation.x = -Math.PI / 2;
  if (floor) {
    floor.repeat.set(w / 2, d / 2);
  }
  G.add(f);
  const wm = mat(0xffffff, { map: wall, side: THREE.DoubleSide });
  const back = mesh(new THREE.PlaneGeometry(w, h), wm, 0, h / 2, -d / 2);
  G.add(back);
  if (!backOnly) {
    const left = mesh(new THREE.PlaneGeometry(d, h), wm, -w / 2, h / 2, 0);
    left.rotation.y = Math.PI / 2;
    G.add(left);
    const right = mesh(new THREE.PlaneGeometry(d, h), wm, w / 2, h / 2, 0);
    right.rotation.y = -Math.PI / 2;
    G.add(right);
  }
  return G;
}

/** Fatia (disco) de corte transversal com textura de TC. */
export function sliceDisc(variant = 0, r = 0.6) {
  const g = new THREE.CircleGeometry(r, 10);
  return mesh(g, glow(0xffffff, { map: ctSliceTex(variant), side: THREE.DoubleSide }));
}

export function hazardStripe(w, h) {
  return mesh(new THREE.PlaneGeometry(w, h), mat(0xffffff, { map: hazardTex() }));
}

export { mesh, box, cyl, pivot };
