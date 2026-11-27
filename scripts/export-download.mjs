// Gera o MP4 para DOWNLOAD: versão horizontal ampliada 2x sem suavização (1280x720)
// com a legenda gravada em ALTA resolução (fonte VT323 via libass), mais legível que a
// legenda pixelada nativa. Requer o vídeo sem legenda: npm run render -- --landscape --nosubs
// Uso: node scripts/export-download.mjs [saida.mp4] [--vertical]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const VERT = args.includes('--vertical');
const out = path.resolve(args.find((a) => !a.startsWith('--')) || path.join(root, VERT ? 'Tomografia-Documentario-vertical.mp4' : 'Tomografia-Documentario-HD.mp4'));
const src = path.join(root, VERT ? 'public/video/tomografia-documentario.mp4' : 'public/video/tomografia-documentario-16x9.mp4');
const [OW, OH] = VERT ? [540, 960] : [1280, 720];
const timeline = JSON.parse(fs.readFileSync(path.join(root, 'src/documentary/timeline.json'), 'utf8'));
const work = path.join(root, '.render-cache', 'download');
fs.mkdirSync(work, { recursive: true });

// 1) fonte VT323 em TTF (libass não lê woff2)
const ttf = path.join(work, 'VT323-Regular.ttf');
if (!fs.existsSync(ttf)) {
  const woff2 = path.join(root, 'node_modules/@fontsource/vt323/files/vt323-latin-400-normal.woff2');
  execFileSync('python3', ['-c', `from fontTools.ttLib import TTFont; f=TTFont(${JSON.stringify(woff2)}); f.flavor=None; f.save(${JSON.stringify(ttf)})`]);
}

// 2) legendas ASS com a identidade do documentário (caixa escura, palavras-chave em amarelo)
const norm = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]/g, '');
const ts = (t) => {
  const cs = Math.round(t * 100);
  const h = Math.floor(cs / 360000), m = Math.floor((cs % 360000) / 6000), s = Math.floor((cs % 6000) / 100);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
};
const size = VERT ? 40 : 46;
const lines = [
  '[Script Info]', 'ScriptType: v4.00+', `PlayResX: ${OW}`, `PlayResY: ${OH}`, 'WrapStyle: 0', 'ScaledBorderAndShadow: yes', '',
  '[V4+ Styles]',
  'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
  `Style: TC,VT323,${size},&H00FFFFFF,&H00FFFFFF,&H221C0606,&H00000000,0,0,0,0,100,100,0,0,3,9,0,2,${VERT ? 30 : 70},${VERT ? 30 : 70},${VERT ? 46 : 34},1`,
  '', '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
];
for (const s of timeline.segments)
  for (const c of s.cues) {
    const kw = new Set((c.keywords || []).map(norm));
    const txt = c.text.split(' ').map((w) => (kw.has(norm(w)) ? `{\\c&H00D2FF&}${w}{\\c&HFFFFFF&}` : w)).join(' ');
    lines.push(`Dialogue: 0,${ts(c.start)},${ts(c.end)},TC,,0,0,0,,{\\fad(120,80)}${txt}`);
  }
const ass = path.join(work, VERT ? 'legendas-v.ass' : 'legendas.ass');
fs.writeFileSync(ass, lines.join('\n'));

// 3) amplia sem suavização + grava a legenda
console.log(`exportando ${path.basename(out)} (${OW}x${OH})...`);
execFileSync('ffmpeg', [
  '-y', '-v', 'error', '-i', src,
  '-vf', `scale=${OW}:${OH}:flags=neighbor,subtitles=${ass}:fontsdir=${work},format=yuv420p`,
  '-c:v', 'libx264', '-preset', 'medium', '-crf', VERT ? '28' : '30', '-tune', 'animation',
  '-c:a', 'copy', '-movflags', '+faststart', out,
], { stdio: 'inherit' });
console.log(`OK → ${out} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
