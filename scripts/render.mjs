// Renderiza o documentário frame a frame (Chromium headless + three.js) e gera o MP4 final.
// - Resolução nativa 270x480, ampliada 2x com "nearest neighbor" (pixels preservados).
// - Renderização por etapas (intro, capítulos, final) com cache em .render-cache/ (retomável).
// - Áudios originais mixados exatamente nos instantes da linha do tempo.
// Uso: node scripts/render.mjs [--fps 20] [--workers 3] [--only 3] [--preview]
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { CHAPTERS, findAudio } from './chapters.mjs';

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  // Playwright global do ambiente
  ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'));
}

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const FPS = +opt('--fps', 20);
const WORKERS = +opt('--workers', 3);
const ONLY = opt('--only', null);
// Escala de saída (1 = nativo 270x480; o site amplia sem suavização). Use --scale 2 para 540x960.
const OUT_SCALE = +opt('--scale', 1);
const CRF = opt('--crf', '31');
// --landscape → versão horizontal 16:9 (PC); padrão → vertical 9:16 (celular)
const LAND = args.includes('--landscape');
const W = LAND ? 640 : 270, H = LAND ? 360 : 480;
const SUFFIX = LAND ? '-16x9' : '';
// --nosubs → sem legenda gravada (o site mostra a legenda em alta resolução sobre o vídeo)
const NOSUBS = args.includes('--nosubs');
const cacheDir = path.join(root, '.render-cache');
fs.mkdirSync(cacheDir, { recursive: true });

const timeline = JSON.parse(fs.readFileSync(path.join(root, 'src/documentary/timeline.json'), 'utf8'));

// ---------- etapas ----------
const chunks = [];
chunks.push({ name: '00-intro', start: 0, end: timeline.intro });
timeline.segments.forEach((s, i) => chunks.push({ name: `${String(i + 1).padStart(2, '0')}-${s.id}`, start: s.cardStart, end: s.end }));
const last = timeline.segments[timeline.segments.length - 1];
chunks.push({ name: '99-outro', start: last.end, end: timeline.total });
for (const c of chunks) {
  c.f0 = Math.round(c.start * FPS);
  c.f1 = Math.round(c.end * FPS);
  c.file = path.join(cacheDir, `${c.name}-${FPS}fps${LAND ? '-land' : ''}${NOSUBS ? '-ns' : ''}.mp4`);
}

// ---------- servidor vite com receptor de frames ----------
const jobs = new Map(); // job -> ffmpeg process
const server = await createServer({
  root,
  logLevel: 'error',
  // sem HMR/watch: editar arquivos durante o render não recarrega as páginas
  server: { port: 5199, strictPort: false, hmr: false, watch: { ignored: ['**/*'] } },
  plugins: [
    {
      name: 'frame-sink',
      configureServer(srv) {
        srv.middlewares.use((req, res, next) => {
          if (!req.url.startsWith('/__frame/')) return next();
          const job = decodeURIComponent(req.url.slice(9));
          const ff = jobs.get(job);
          const parts = [];
          req.on('data', (d) => parts.push(d));
          req.on('end', () => {
            const buf = Buffer.concat(parts);
            if (!ff || buf.length !== W * H * 4) {
              res.statusCode = 500;
              return res.end('bad');
            }
            const ok = ff.stdin.write(buf);
            if (ok) res.end('ok');
            else ff.stdin.once('drain', () => res.end('ok'));
          });
        });
      },
    },
  ],
});
await server.listen();
const url = server.resolvedUrls.local[0] + 'render.html?orient=' + (LAND ? 'land' : 'port') + (NOSUBS ? '&subs=0' : '');
console.log('render server', url);

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function renderChunk(c) {
  if (fs.existsSync(c.file)) {
    console.log(`✓ ${c.name} (cache)`);
    return;
  }
  const tmp = c.file + '.part.mp4';
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', '-pix_fmt', 'yuv444p', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error('ffmpeg ' + code)))));
  jobs.set(c.name, ff);
  const page = await browser.newPage({ viewport: { width: 600, height: 1000 } });
  page.on('pageerror', (e) => console.error('[page]', c.name, e.message));
  page.on('console', (m) => m.type() === 'error' && console.error('[console]', c.name, m.text()));
  await page.goto(url);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  const t0 = Date.now();
  const STEP = 200;
  for (let f = c.f0; f < c.f1; f += STEP) {
    const e = Math.min(c.f1, f + STEP);
    await page.evaluate(([job, a, b, fps]) => window.__renderRange(job, a, b, fps), [c.name, f, e, FPS]);
    const pct = (((e - c.f0) / (c.f1 - c.f0)) * 100).toFixed(0);
    process.stdout.write(`  ${c.name}: ${pct}% (${((Date.now() - t0) / 1000).toFixed(0)}s)\n`);
  }
  await page.close();
  ff.stdin.end();
  await done;
  jobs.delete(c.name);
  fs.renameSync(tmp, c.file);
  console.log(`✓ ${c.name} ${(c.f1 - c.f0)} frames em ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}

const todo = ONLY ? chunks.filter((c, i) => String(i) === ONLY || c.name.includes(ONLY)) : chunks;
const queue = [...todo];
await Promise.all(
  Array.from({ length: Math.min(WORKERS, queue.length) }, async () => {
    while (queue.length) await renderChunk(queue.shift());
  })
);
await browser.close();
await server.close();

if (ONLY) process.exit(0);

// ---------- montagem final ----------
const list = path.join(cacheDir, `concat-${FPS}${SUFFIX}${NOSUBS ? '-ns' : ''}.txt`);
fs.writeFileSync(list, chunks.map((c) => `file '${c.file}'`).join('\n'));

// áudio: cada narração original posicionada no seu offset (sem cortes, sem alterar velocidade)
const audioInputs = [];
const filters = [];
timeline.segments.forEach((s, i) => {
  const ch = CHAPTERS.find((c) => c.id === s.id);
  audioInputs.push('-i', findAudio(root, ch.audio));
  const ms = Math.round(s.offset * 1000);
  filters.push(`[${i + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,adelay=${ms}|${ms}[a${i}]`);
});
filters.push(`${timeline.segments.map((_, i) => `[a${i}]`).join('')}amix=inputs=${timeline.segments.length}:normalize=0:dropout_transition=0,apad,atrim=0:${timeline.total}[aout]`);
filters.push(`[0:v]scale=${W * OUT_SCALE}:${H * OUT_SCALE}:flags=neighbor,format=yuv420p[vout]`);

const outFile = path.join(root, `public/video/tomografia-documentario${SUFFIX}.mp4`);
fs.mkdirSync(path.dirname(outFile), { recursive: true });
const ffArgs = [
  '-y', '-v', 'error',
  '-f', 'concat', '-safe', '0', '-i', list,
  ...audioInputs,
  '-filter_complex', filters.join(';'),
  '-map', '[vout]', '-map', '[aout]',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', CRF, '-tune', 'animation', '-r', String(FPS),
  '-c:a', 'aac', '-b:a', '96k', '-ac', '2',
  '-movflags', '+faststart',
  '-t', String(timeline.total),
  outFile,
];
console.log('montando vídeo final...');
execFileSync('ffmpeg', ffArgs, { stdio: 'inherit' });
// pôster
execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', '2.8', '-i', outFile, '-frames:v', '1', path.join(root, `public/video/poster${SUFFIX}.png`)]);
const size = fs.statSync(outFile).size / 1e6;
console.log(`OK → ${path.relative(root, outFile)} (${size.toFixed(1)} MB, ${timeline.total.toFixed(1)}s)`);
