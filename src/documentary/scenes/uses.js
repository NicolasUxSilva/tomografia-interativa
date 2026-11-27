// CENA 6 — ONDE A TOMOGRAFIA É UTILIZADA
// Cenário: “roda de dioramas” — um carrossel gigante com 10 plataformas coloridas, uma para cada
// área citada no áudio. A roda gira até a área mencionada; em cada diorama há personagens e
// objetos low-poly + uma imagem tomográfica ilustrativa.
import * as THREE from 'three';
import { mat, glow, span, ease, easeBack, lerp, pulse, clamp, W } from '../engine/core.js';
import { stage, textPlane, icon, confetti } from '../engine/kit.js';
import { mesh, box, cyl, person, pose, ctScanner, sliceDisc, stretcher, bodyXray } from '../engine/models.js';
import { gridTex, checkerTex, noiseTex, hazardTex, woodTex } from '../engine/textures.js';
import * as O from '../engine/overlay.js';

const AREAS = [
  { key: 'neurologia', label: 'NEUROLOGIA', icon: 'brain', color: 0xff8ad8, slice: 0, sub: 'ALTERAÇÕES NO CÉREBRO' },
  { key: 'pneumologia', label: 'PNEUMOLOGIA', icon: 'lungs', color: 0xff5f7e, slice: 1, sub: 'PULMÕES' },
  { key: 'ortopedia', label: 'ORTOPEDIA', icon: 'brokenBone', color: 0xfff6d8, slice: 2, sub: 'FRATURAS E LESÕES ÓSSEAS' },
  { key: 'oncologia', label: 'ONCOLOGIA', icon: 'tumor', color: 0xa066ff, slice: 2, sub: 'TUMORES E TRATAMENTO' },
  { key: 'cardiologia', label: 'CARDIOLOGIA', icon: 'heart', color: 0xff2d55, slice: 1, sub: 'CORAÇÃO E VASOS' },
  { key: 'emergencias', label: 'EMERGÊNCIAS', icon: 'ambulance', color: 0xff3d3d, slice: 2, sub: 'DIAGNÓSTICO RÁPIDO' },
  { key: 'industria', label: 'INDÚSTRIA', icon: 'gear', color: 0xff9a1f, sub: 'DEFEITOS SEM DESMONTAR' },
  { key: 'aeroportuaria', label: 'AEROPORTOS', icon: 'suitcase', color: 0x2f6bff, sub: 'BAGAGENS' },
  { key: 'arqueologia', label: 'ARQUEOLOGIA', icon: 'fossil', color: 0xf2e2b8, sub: 'FÓSSEIS E OSSOS ANTIGOS' },
  { key: 'geologia', label: 'GEOLOGIA', icon: 'rock', color: 0x8a7a6a, sub: 'ROCHAS E MINERAIS' },
];

export default function uses({ seg, at }) {
  const { scene, camera } = stage({ bg: 0x032018, hemi: [0xdfffee, 0x103020, 1.05] });
  const times = AREAS.map((a, i) => at(a.key, 0.1 + i * 0.085));
  const T = {
    intro: 0,
    portanto: at('portanto', 0.46),
    limita: at('limita', 0.56),
    final: at('dessa', 0.89),
  };

  const R = 4.2;
  const wheel = new THREE.Group();
  scene.add(wheel);
  const hub = mesh(cyl(1.0, 1.2, 0.6, 10), mat(0xffffff, { map: gridTex(0x00e08a, 0x006040, 4) }), 0, 0.3, 0);
  scene.add(hub);
  const ring = mesh(new THREE.TorusGeometry(R, 0.08, 3, 30), glow(0x00e08a));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.05;
  wheel.add(ring);

  const dioramas = AREAS.map((a, i) => {
    const ang = (i / AREAS.length) * Math.PI * 2;
    const g = new THREE.Group();
    g.position.set(Math.sin(ang) * R, 0, Math.cos(ang) * R);
    g.rotation.y = ang;
    const plat = mesh(cyl(1.3, 1.4, 0.25, 8), mat(0xffffff, { map: checkerTex(a.color, 0x10302a, 4) }), 0, 0.12, 0);
    g.add(plat);
    const ic = icon(a.icon, 0.9);
    ic.position.set(0, 2.8, 0);
    g.add(ic);
    const lbl = textPlane(a.label, { color: '#ffffff', h: 0.24, bg: '#00000088' });
    lbl.position.set(0, 3.55, 0);
    g.add(lbl);
    const actors = [];
    // conteúdo específico de cada área
    if (i <= 5) {
      // ambiente médico: mini tomógrafo + médico + imagem
      const ct = ctScanner({ accent: a.color });
      ct.scale.setScalar(0.42);
      ct.position.set(-0.3, 0.9, -0.4);
      g.add(ct);
      actors.push({ ct });
      const doc = person({ coat: 0xffffff, shirt: a.color, pants: 0x223344, hair: [0x111111, 0x5a3a1a, 0xb04a1f][i % 3], hairStyle: i % 2 ? 'long' : 'short', cap: i === 5 ? 0x00e08a : null, mask: i === 5 });
      doc.scale.setScalar(0.7);
      doc.position.set(0.75, 0.25, 0.4);
      doc.rotation.y = -0.5;
      g.add(doc);
      actors.push({ doc });
      const sl = sliceDisc(a.slice, 0.4);
      sl.position.set(0.6, 2.0, -0.2);
      g.add(sl);
      actors.push({ sl });
      if (i === 5) {
        const amb = new THREE.Group();
        amb.add(mesh(box(0.9, 0.55, 0.5), mat(0xffffff), 0, 0.5, 0));
        amb.add(mesh(box(0.92, 0.1, 0.52), mat(0xff2d2d), 0, 0.5, 0));
        amb.add(mesh(box(0.2, 0.1, 0.2), glow(0x36a0ff), 0, 0.85, 0));
        amb.position.set(-0.6, 0.25, 0.7);
        g.add(amb);
        actors.push({ siren: amb.children[2] });
      }
    } else if (i === 6) {
      const gear = mesh(cyl(0.6, 0.6, 0.2, 8), mat(0xff9a1f), 0, 1.2, 0);
      gear.rotation.x = Math.PI / 2;
      g.add(gear);
      for (let k = 0; k < 8; k++) {
        const t = mesh(box(0.2, 0.2, 0.2), mat(0xff9a1f), Math.cos((k / 8) * 6.28) * 0.7, 1.2 + Math.sin((k / 8) * 6.28) * 0.7, 0);
        g.add(t);
      }
      const crack = mesh(box(0.05, 0.4, 0.22), glow(0xff2d2d), 0.2, 1.3, 0);
      g.add(crack);
      const scanR = mesh(new THREE.TorusGeometry(0.95, 0.06, 3, 12), glow(0x36e0ff), 0, 1.2, 0);
      g.add(scanR);
      actors.push({ gear, scanR, crack });
      const eng = person({ shirt: 0xff9a1f, pants: 0x223355, cap: 0xffe600 });
      eng.scale.setScalar(0.7);
      eng.position.set(0.9, 0.25, 0.4);
      g.add(eng);
      actors.push({ doc: eng });
    } else if (i === 7) {
      const belt = mesh(box(2.2, 0.15, 0.6), mat(0xffffff, { map: hazardTex() }), 0, 0.5, 0);
      g.add(belt);
      const tunnel = mesh(box(0.9, 0.9, 0.8), mat(0x2f6bff), 0, 0.95, 0);
      g.add(tunnel);
      const bag = mesh(box(0.45, 0.32, 0.3), mat(0x7a3cff), 0, 0.75, 0);
      g.add(bag);
      const inside = mesh(box(0.15, 0.15, 0.15), glow(0xffe600), 0, 0.75, 0);
      g.add(inside);
      actors.push({ bag, inside });
      const guard = person({ shirt: 0x2f6bff, pants: 0x111133, cap: 0x111133 });
      guard.scale.setScalar(0.7);
      guard.position.set(0.9, 0.25, 0.5);
      g.add(guard);
      actors.push({ doc: guard });
    } else if (i === 8) {
      const sand = mesh(cyl(1.0, 1.1, 0.15, 8), mat(0xffffff, { map: noiseTex(0xe0c080, 0.2) }), 0, 0.3, 0);
      g.add(sand);
      const skull = mesh(new THREE.IcosahedronGeometry(0.35, 0), mat(0xf2e2b8), -0.2, 0.6, 0);
      skull.scale.set(1.3, 0.9, 1);
      g.add(skull);
      for (let k = 0; k < 5; k++) g.add(mesh(box(0.08, 0.06, 0.4), mat(0xf2e2b8), 0.3 + k * 0.12, 0.42, 0.1));
      actors.push({ skull });
      const arch = person({ shirt: 0xc8a050, pants: 0x6b4a2b, cap: 0xc8a050 });
      arch.scale.setScalar(0.7);
      arch.position.set(0.8, 0.25, 0.5);
      g.add(arch);
      actors.push({ doc: arch });
    } else {
      const rock = mesh(new THREE.DodecahedronGeometry(0.55, 0), mat(0xffffff, { map: noiseTex(0x8a7a6a, 0.25) }), -0.1, 0.8, 0);
      g.add(rock);
      const core = mesh(cyl(0.15, 0.15, 0.9, 6), mat(0x36e0ff), 0.7, 0.7, 0.2);
      g.add(core);
      actors.push({ rock, core });
      const geo = person({ shirt: 0x7dff4a, pants: 0x334422, hair: 0x2a1a0a, glasses: true });
      geo.scale.setScalar(0.7);
      geo.position.set(0.9, 0.25, -0.4);
      g.add(geo);
      actors.push({ doc: geo });
    }
    wheel.add(g);
    return { g, ic, lbl, actors, ang };
  });

  // centro: hospital ↔ mundo
  const centerBody = bodyXray();
  centerBody.scale.setScalar(0.9);
  centerBody.position.y = 0.6;
  scene.add(centerBody);

  const conf = confetti(80, 22, [0x00e08a, 0xffe600, 0xff3d7f, 0x36e0ff, 0xffffff]);
  scene.add(conf);

  // índice de área ativa no instante lt
  const activeIdx = (lt) => {
    let idx = -1;
    times.forEach((t0, i) => lt >= t0 - 0.8 && (idx = i));
    return idx;
  };

  return {
    scene,
    camera,
    update(info) {
      const { lt, cueIndex } = info;
      conf.userData.update(lt);
      const idx = activeIdx(lt);
      // ângulo da roda: área ativa vem para a frente (+z)
      let target = 0;
      if (idx >= 0) target = -dioramas[idx].ang;
      const prevIdx = activeIdx(lt - 1.4);
      const prevT = prevIdx >= 0 ? -dioramas[prevIdx].ang : 0;
      const kk = ease(span(lt, (idx >= 0 ? times[idx] : 0) - 0.8, (idx >= 0 ? times[idx] : 0) + 0.6));
      const summary = (lt > T.portanto - 0.5 && lt < T.limita - 0.5) || lt > T.final - 0.5;
      wheel.rotation.y = summary ? lerp(prevT, prevT - 0.6, span(lt, T.portanto, T.limita)) + (lt > T.final ? (lt - T.final) * 0.35 : 0) : lerp(prevT, target, kk);

      // câmera: aproxima da plataforma ativa; alterna ângulo a cada frase
      const alt = ((cueIndex % 2) + 2) % 2;
      const front = new THREE.Vector3(0, 0, R);
      if (idx < 0 || summary) {
        camera.position.set(Math.sin(lt * 0.15) * 3, 7.5, 10.5);
        camera.lookAt(0, 0.8, 0);
        camera.fov = 55;
      } else {
        camera.position.set(alt ? 1.8 : -1.6, alt ? 2.6 : 3.4, R + (alt ? 4.6 : 5.2));
        camera.position.x += Math.sin(lt * 0.4) * 0.2;
        camera.lookAt(front.x, 1.5, front.z);
        camera.fov = alt ? 52 : 56;
      }
      camera.updateProjectionMatrix();

      centerBody.rotation.y = lt * 0.5;
      centerBody.visible = idx < 0 || summary;
      hub.rotation.y = lt * 0.2;

      dioramas.forEach((d, i) => {
        const on = i === idx;
        const s = on ? 1 + easeBack(span(lt, times[i] - 0.8, times[i])) * 0.15 : 1;
        d.g.scale.setScalar(s);
        d.ic.position.y = 2.8 + (on ? Math.abs(Math.sin(lt * 4)) * 0.25 : 0);
        d.ic.lookAt(camera.position);
        d.lbl.lookAt(camera.position);
        d.actors.forEach((a) => {
          if (a.ct) a.ct.userData.rotor.rotation.z = lt * (on ? 8 : 1);
          if (a.doc) pose(a.doc, { pose: on ? (Math.floor(lt / 2) % 2 ? 'point' : 'talk') : 'idle', t: lt + i, talk: on ? 0.7 : 0 });
          if (a.sl) {
            a.sl.scale.setScalar(on ? Math.max(0.001, easeBack(span(lt, times[i] - 0.3, times[i] + 0.5))) : 0.6);
            a.sl.lookAt(camera.position);
          }
          if (a.siren) a.siren.material.color.setHex(Math.floor(lt * 6) % 2 ? 0x36a0ff : 0xff2d2d);
          if (a.gear) {
            a.gear.rotation.z = lt;
            a.scanR.position.x = Math.sin(lt * 1.5) * 0.6;
            a.crack.material.color.setHex(Math.floor(lt * 4) % 2 ? 0xff2d2d : 0xffe600);
          }
          if (a.bag) {
            const x = ((lt * 0.5) % 2) - 1;
            a.bag.position.x = x;
            a.inside.position.x = x;
            a.inside.visible = Math.abs(x) < 0.45;
          }
          if (a.skull) a.skull.rotation.y = Math.sin(lt) * 0.4;
          if (a.rock) {
            a.rock.rotation.y = lt * 0.4;
            a.core.position.y = 0.7 + Math.sin(lt * 2) * 0.1;
          }
        });
      });
    },
    overlay(g, info) {
      const { lt } = info;
      const idx = activeIdx(lt);
      const summary = (lt > T.portanto - 0.5 && lt < T.limita - 0.5) || lt > T.final - 0.5;
      if (idx >= 0 && !summary) {
        const a = AREAS[idx];
        const col = '#' + new THREE.Color(a.color).getHexString();
        O.infoBox(g, 12, 42, [{ t: a.label, c: col }, a.sub], { k: span(lt, times[idx] - 0.8, times[idx]), color: col });
        // contador de áreas
        O.text(g, `${idx + 1}/${AREAS.length}`, W - 12, 44, { size: 16, color: '#fff', align: 'right' });
      }
      if (lt < times[0] - 1) O.infoBox(g, 12, 42, [{ t: 'TECNOLOGIA ESSENCIAL', c: '#00e08a' }, 'NA MEDICINA MODERNA'], { k: span(lt, 0.5, 1.2), color: '#00e08a' });
      if (lt > T.portanto - 0.5 && lt < T.limita - 0.5) O.infoBox(g, 12, 42, [{ t: 'DIAGNÓSTICO', c: '#00e08a' }, 'ACOMPANHAMENTO', 'TRATAMENTO'], { k: span(lt, T.portanto - 0.5, T.portanto + 0.3), color: '#00e08a' });
      if (lt > T.limita - 0.5 && idx < 6) O.infoBox(g, 12, 42, [{ t: 'ALÉM DA SAÚDE', c: '#ffe600' }], { k: span(lt, T.limita - 0.5, T.limita + 0.3), color: '#ffe600' });
      if (lt > T.final - 0.5) O.infoBox(g, 12, 42, [{ t: 'MEDICINA · INDÚSTRIA', c: '#00e08a' }, { t: 'CIÊNCIA · SEGURANÇA', c: '#ffe600' }], { k: span(lt, T.final - 0.5, T.final + 0.3), color: '#00e08a' });
    },
  };
}
