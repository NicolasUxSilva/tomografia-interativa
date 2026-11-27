// Diretor: decide qual cena está ativa no instante t, monta/descarta cenas por etapa,
// renderiza 3D + legendas + HUD. Determinístico: frame(t) depende apenas de t.
import * as THREE from 'three';
import timeline from './timeline.json';
import { Engine, W, H, disposeScene, clamp, span, ease, easeBack } from './engine/core.js';
import * as O from './engine/overlay.js';
import { stage, confetti, makeAt, drawIcon } from './engine/kit.js';
import { ctScanner } from './engine/models.js';
import { disposeTextures } from './engine/textures.js';
import { SCENES } from './scenes/index.js';

export { timeline };

export class Director {
  constructor(canvas) {
    this.engine = new Engine(canvas);
    this.active = null; // { id, inst }
    this.card = null;
    this.burnSubtitles = true;
  }

  locate(t) {
    const tl = timeline;
    if (t < tl.intro) return { kind: 'intro', lt: t };
    for (let i = 0; i < tl.segments.length; i++) {
      const s = tl.segments[i];
      if (t < s.offset) return { kind: 'card', seg: s, index: i, lt: t - s.cardStart };
      if (t < s.end) return { kind: 'seg', seg: s, index: i, lt: t - s.offset };
    }
    return { kind: 'outro', lt: t - tl.segments[tl.segments.length - 1].end };
  }

  /** Garante que somente a cena necessária esteja na memória. */
  ensure(id, factory) {
    if (this.active?.id === id) return this.active.inst;
    if (this.active) {
      this.active.inst.dispose?.();
      disposeScene(this.active.inst.scene);
      disposeTextures();
    }
    const inst = factory();
    this.active = { id, inst };
    return inst;
  }

  cueInfo(seg, t) {
    const cues = seg.cues;
    let idx = -1;
    for (let i = 0; i < cues.length; i++) if (cues[i].start <= t) idx = i;
    const cue = idx >= 0 && t < cues[idx].end + 0.001 ? cues[idx] : null;
    const cueLocal = idx >= 0 ? t - cues[idx].start : t - seg.offset;
    return { cueIndex: idx, cue, cueLocal };
  }

  frame(t) {
    const L = this.locate(t);
    const e = this.engine;
    const g = e.g;
    O.clear(g);
    if (L.kind === 'intro') this.intro(L.lt);
    else if (L.kind === 'outro') this.outro(L.lt);
    else if (L.kind === 'card') this.chapterCard(L);
    else {
      const seg = L.seg;
      const inst = this.ensure(seg.id, () => SCENES[seg.scene]({ seg, at: makeAt(seg), timeline }));
      const ci = this.cueInfo(seg, t);
      const info = { ...ci, lt: L.lt, t, dur: seg.duration, k: L.lt / seg.duration, seg };
      inst.update(info);
      const fadeIn = 1 - clamp(L.lt / 0.35);
      const fadeOut = 1 - clamp((seg.duration - L.lt) / 0.35);
      e.render(inst.scene, inst.camera, { fade: Math.max(fadeIn, fadeOut), fadeColor: 0x000000 });
      inst.overlay?.(g, info);
      O.hud(g, { chapter: seg.chapter, title: seg.title, color: seg.color, progress: L.lt / seg.duration, t });
      // legendas gravadas no vídeo (desligadas quando o site as exibe em alta resolução por cima)
      if (ci.cue && this.burnSubtitles) O.subtitle(g, { ...ci.cue, accent: seg.color }, t);
    }
    e.compose();
  }

  /**
   * Modo “cenário” (usado pelo minigame): renderiza apenas a cena 3D de um capítulo,
   * em loop dentro de um trecho, sem legendas nem HUD.
   */
  backdrop(segId, lt, { from = 0.1, to = 0.9 } = {}) {
    const seg = timeline.segments.find((s) => s.id === segId) || timeline.segments[0];
    const inst = this.ensure(seg.id, () => SCENES[seg.scene]({ seg, at: makeAt(seg), timeline }));
    const span0 = seg.duration * from, span1 = seg.duration * to;
    const local = span0 + (lt % (span1 - span0));
    const t = seg.offset + local;
    const ci = this.cueInfo(seg, t);
    const info = { ...ci, lt: local, t, dur: seg.duration, k: local / seg.duration, seg };
    inst.update(info);
    this.engine.render(inst.scene, inst.camera);
    O.clear(this.engine.g);
    this.engine.compose();
  }

  // -------------------- Cartela de capítulo (transição) --------------------
  chapterCard(L) {
    const seg = L.seg;
    const inst = this.ensure('card-' + seg.id, () => buildCard(seg));
    inst.update(L.lt);
    const fade = Math.max(1 - clamp(L.lt / 0.25), 1 - clamp((timeline.card - L.lt) / 0.25));
    this.engine.render(inst.scene, inst.camera, { fade, fadeColor: 0x000000 });
    const g = this.engine.g;
    const k = clamp(L.lt / 0.6);
    // faixas diagonais animadas (wipe)
    g.fillStyle = seg.color;
    const bandY = Math.round(H * 0.31);
    const wipe = Math.round(W * ease(clamp(L.lt / 0.4)));
    g.fillRect(0, bandY, wipe, 6);
    g.fillRect(W - wipe, bandY + 104, wipe, 6);
    O.text(g, seg.chapter === '01' && seg.id === 'hounsfield' ? 'CAPÍTULO 01 · PARTE 2' : `CAPÍTULO ${seg.chapter}`, W / 2, bandY + 18, { size: 16, color: seg.color, outline: '#000', align: 'center' });
    O.bigTitle(g, seg.cardTitle, bandY + 46, { k, size: 12, color: '#ffffff' });
    if (Math.floor(L.lt * 4) % 2 === 0) O.text(g, '▶ PLAY', W / 2, bandY + 120, { size: 16, color: '#fff', align: 'center' });
  }

  // -------------------- Abertura --------------------
  intro(lt) {
    const inst = this.ensure('intro', buildIntro);
    inst.update(lt);
    this.engine.render(inst.scene, inst.camera, { fade: Math.max(1 - clamp(lt / 0.6), 1 - clamp((timeline.intro - lt) / 0.3)) });
    const g = this.engine.g;
    const k = clamp((lt - 0.5) / 1.2);
    O.bigTitle(g, ['TOMOGRAFIA'], 70, { k, size: 20, color: '#ffffff', outline: '#ff3d7f' });
    if (lt > 1.4) O.text(g, 'COMPUTADORIZADA', W / 2, 104, { size: 16, color: '#36e0ff', align: 'center' });
    if (lt > 2.0) {
      const py = H - 100;
      O.panel(g, W / 2 - 105, py, 210, 40, { fill: 'rgba(0,0,0,0.8)', border: '#ffd200', accent: '#ff3d7f' });
      O.text(g, 'UM DOCUMENTÁRIO EM 3D LOW-POLY', W / 2, py + 4, { size: 16, color: '#ffd200', align: 'center', outline: null });
      O.text(g, '7 CAPÍTULOS · 1 JOGO', W / 2, py + 20, { size: 16, color: '#fff', align: 'center', outline: null });
    }
    if (lt > 3 && Math.floor(lt * 3) % 2 === 0) O.text(g, 'PRESS START', W / 2, H - 40, { size: 8, font: O.FONT_TITLE, color: '#fff', align: 'center' });
  }

  // -------------------- Encerramento --------------------
  outro(lt) {
    const inst = this.ensure('outro', buildIntro);
    inst.update(lt + 10);
    this.engine.render(inst.scene, inst.camera, { fade: Math.max(1 - clamp(lt / 0.5), clamp((lt - (timeline.outro - 0.8)) / 0.8)) });
    const g = this.engine.g;
    O.bigTitle(g, ['FIM'], 70, { k: clamp(lt / 0.8), size: 24, color: '#ffd200', outline: '#ff3d7f' });
    if (lt > 0.8) {
      const py = H - 140;
      O.panel(g, W / 2 - 115, py, 230, 76, { fill: 'rgba(0,0,0,0.85)', border: '#36e0ff', accent: '#ff3d7f' });
      O.text(g, 'AGORA É COM VOCÊ!', W / 2, py + 6, { size: 16, color: '#36e0ff', align: 'center', outline: null });
      O.text(g, 'TESTE SEU CONHECIMENTO', W / 2, py + 24, { size: 16, color: '#fff', align: 'center', outline: null });
      O.text(g, 'NO MINIGAME DO SITE', W / 2, py + 40, { size: 16, color: '#fff', align: 'center', outline: null });
      if (Math.floor(lt * 3) % 2 === 0) O.text(g, '▶ JOGAR AGORA', W / 2, py + 56, { size: 16, color: '#ffd200', align: 'center', outline: null });
    }
    if (lt > 1.5) drawIcon(g, 'radiation', W / 2 - 14, 120, 2);
  }
}

function buildIntro() {
  const { scene, camera } = stage({ bg: 0x0a0630 });
  const ct = ctScanner({ accent: 0xff3d7f });
  ct.scale.setScalar(0.9);
  ct.position.set(0, 1.6, 0);
  scene.add(ct);
  const grid = new THREE.GridHelper(40, 40, 0xff3d7f, 0x36e0ff);
  grid.position.y = 0;
  scene.add(grid);
  const conf = confetti(70, 16);
  scene.add(conf);
  return {
    scene,
    camera,
    update(lt) {
      ct.rotation.y = lt * 0.6;
      ct.userData.rotor.rotation.z = lt * 4;
      conf.userData.update(lt);
      grid.position.z = (lt * 1.5) % 1;
      const r = 6.2 - Math.min(lt, 5) * 0.25;
      camera.position.set(Math.sin(lt * 0.3) * 1.5, 2.4, r);
      camera.lookAt(0, 1.6, 0);
      camera.fov = 55;
      camera.updateProjectionMatrix();
    },
  };
}

function buildCard(seg) {
  const col = new THREE.Color(seg.color);
  const { scene, camera } = stage({ bg: col.clone().multiplyScalar(0.18).getHex() });
  const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0), new THREE.MeshLambertMaterial({ color: col, flatShading: true }));
  gem.position.set(0, 0.2, 0);
  scene.add(gem);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2, 0.08, 3, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  scene.add(ring);
  const conf = confetti(50, 12, [col.getHex(), 0xffffff, 0x000000]);
  scene.add(conf);
  camera.position.set(0, 0, 6);
  camera.lookAt(0, 0, 0);
  return {
    scene,
    camera,
    update(lt) {
      gem.rotation.set(lt * 1.3, lt * 1.7, 0);
      const s = easeBack(clamp(lt / 0.6));
      gem.scale.setScalar(Math.max(0.01, s));
      ring.rotation.set(Math.PI / 2 + Math.sin(lt) * 0.4, lt, 0);
      ring.scale.setScalar(1 + span(lt, 0, 2) * 0.3);
      conf.userData.update(lt);
      camera.position.z = 6 - lt * 0.4;
    },
  };
}
