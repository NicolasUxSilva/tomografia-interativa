// Núcleo de renderização: 270x480 nativo, sem antialiasing, flat shading,
// snap de vértices em grade (estética PS1) e pós-processamento com dithering.
import * as THREE from 'three';

// Resolução nativa: 270x480 (vertical 9:16, celular) ou 640x360 (horizontal 16:9, PC).
// Exportadas como ligações “vivas”: defina com setResolution() ANTES de criar o Engine.
export let W = 270;
export let H = 480;
export function setResolution(w, h) {
  W = w;
  H = h;
}
export const isLandscape = () => W > H;

/** Material Lambert flat com snap de vértices na grade de pixels. */
export function mat(color = 0xffffff, opts = {}) {
  const m = new THREE.MeshLambertMaterial({
    color,
    flatShading: true,
    map: opts.map || null,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    depthWrite: opts.depthWrite ?? true,
  });
  snapify(m);
  return m;
}

/** Material sem luz (para brilhos, raios, telas). */
export function glow(color = 0xffffff, opts = {}) {
  const m = new THREE.MeshBasicMaterial({
    color,
    map: opts.map || null,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: opts.depthWrite ?? !opts.transparent,
  });
  snapify(m);
  return m;
}

const SNAP = () => `
#include <project_vertex>
{
  vec2 grid = vec2(${(W / 2).toFixed(1)}, ${(H / 2).toFixed(1)});
  vec4 p = gl_Position;
  p.xy = floor(p.xy / p.w * grid + 0.5) / grid * p.w;
  gl_Position = p;
}
`;

function snapify(m) {
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', SNAP());
  };
  m.customProgramCacheKey = () => 'snap';
}

const POST_VERT = `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// Dithering ordenado (Bayer 4x4) + quantização de cor (cores vibrantes, 5 níveis/canal extra-saturados).
const POST_FRAG = `
uniform sampler2D tDiffuse;
uniform float levels;
uniform float saturation;
uniform float fade;
uniform vec3 fadeColor;
varying vec2 vUv;
float bayer(vec2 p){
  int x = int(mod(p.x, 4.0)); int y = int(mod(p.y, 4.0));
  int i = x + y * 4;
  int m[16];
  m[0]=0; m[1]=8; m[2]=2; m[3]=10; m[4]=12; m[5]=4; m[6]=14; m[7]=6;
  m[8]=3; m[9]=11; m[10]=1; m[11]=9; m[12]=15; m[13]=7; m[14]=13; m[15]=5;
  for(int k=0;k<16;k++){ if(k==i) return float(m[k]) / 16.0 - 0.5; }
  return 0.0;
}
void main(){
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, saturation);
  c = mix(c, fadeColor, fade);
  float d = bayer(gl_FragCoord.xy);
  c = floor(c * levels + d + 0.5) / levels;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    canvas.width = W;
    canvas.height = H;
    this.gl = new THREE.WebGLRenderer({
      antialias: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.gl.setPixelRatio(1);
    this.gl.setSize(W, H, false);
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    this.rt = new THREE.WebGLRenderTarget(W, H, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true,
    });
    this.post = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.rt.texture },
        levels: { value: 7 },
        saturation: { value: 1.25 },
        fade: { value: 0 },
        fadeColor: { value: new THREE.Color(0x000000) },
      },
      vertexShader: POST_VERT,
      fragmentShader: POST_FRAG,
      depthTest: false,
    });
    this.postScene = new THREE.Scene();
    this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post));

    // Saída final: 3D + camada 2D (legendas, rótulos, HUD).
    this.overlay = document.createElement('canvas');
    this.overlay.width = W;
    this.overlay.height = H;
    this.g = this.overlay.getContext('2d');
    this.g.imageSmoothingEnabled = false;
    this.out = canvas.getContext('2d');
    this.out.imageSmoothingEnabled = false;
  }

  render(scene, camera, { fade = 0, fadeColor = 0x000000 } = {}) {
    this.post.uniforms.fade.value = fade;
    this.post.uniforms.fadeColor.value.set(fadeColor);
    this.gl.setRenderTarget(this.rt);
    this.gl.clear();
    this.gl.render(scene, camera);
    this.gl.setRenderTarget(null);
    this.gl.render(this.postScene, this.postCam);
  }

  /** Compõe o frame final no canvas de saída. */
  compose() {
    this.out.clearRect(0, 0, W, H);
    this.out.drawImage(this.gl.domElement, 0, 0);
    this.out.drawImage(this.overlay, 0, 0);
  }
}

/** Libera geometria/material de uma cena inteira (memória por etapa). */
export function disposeScene(scene) {
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach((m) => m.dispose());
    }
  });
}

// ---------- utilidades de animação ----------
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => (t = clamp(t), t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeBack = (t) => {
  t = clamp(t);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
/** Progresso 0..1 entre os instantes a e b. */
export const span = (t, a, b) => clamp((t - a) / (b - a));
export const pulse = (t, f = 1) => 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * f);

const _v = new THREE.Vector3();
/** Converte posição 3D para pixel na tela (para rótulos/setas). */
export function toScreen(obj3dOrVec, camera) {
  if (obj3dOrVec.isObject3D) obj3dOrVec.getWorldPosition(_v);
  else _v.copy(obj3dOrVec);
  _v.project(camera);
  return { x: Math.round((_v.x * 0.5 + 0.5) * W), y: Math.round((-_v.y * 0.5 + 0.5) * H), z: _v.z };
}
