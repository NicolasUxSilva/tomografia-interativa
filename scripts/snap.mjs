// Captura frames de pré-visualização: node scripts/snap.mjs out.png t1 t2 ...
import path from 'node:path';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const argv = process.argv.slice(2);
const LAND = argv.includes('--land');
const [out, ...times] = argv.filter((a) => a !== '--land');
const CW = LAND ? 640 : 270, CH = LAND ? 360 : 480;
const server = await createServer({ root, logLevel: 'error', server: { port: 5299 } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: Math.min(CW * times.length, 2600), height: CH } });
page.on('pageerror', (e) => console.error('[pageerror]', e.message));
page.on('console', (m) => m.type() === 'error' && console.error('[console]', m.text()));
await page.goto(server.resolvedUrls.local[0] + 'render.html' + (LAND ? '?orient=land' : ''));
await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
const shots = [];
for (const t of times) {
  // aquece a cena (animações dependem só de t, mas cenas são criadas sob demanda)
  const data = await page.evaluate((t) => { window.__frameAt(+t); return document.getElementById('out').toDataURL(); }, t);
  shots.push(data);
}
await page.setContent(`<body style="margin:0;display:flex;background:#000">${shots.map((s) => `<img src="${s}" style="width:${CW}px;height:${CH}px;image-rendering:pixelated">`).join('')}</body>`);
await page.screenshot({ path: out });
await browser.close();
await server.close();
