// Teste ponta a ponta do site (build de produção): documentário, fim do vídeo → JOGAR AGORA,
// 10 perguntas, pontuação, feedback, tela final e layout em tela pequena.
// Uso: npm run build && node scripts/e2e.mjs [pasta-de-screenshots]
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { preview } from 'vite';
let chromium;
try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const shots = process.argv[2] || null;
if (shots) fs.mkdirSync(shots, { recursive: true });
const snap = async (page, name) => shots && page.screenshot({ path: path.join(shots, name) });
const assert = (c, msg) => {
  if (!c) throw new Error('FALHOU: ' + msg);
  console.log('  ✓', msg);
};

const server = await preview({ root, preview: { port: 4399, strictPort: false }, logLevel: 'error' });
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];

for (const vp of [{ name: 'desktop', width: 1366, height: 860 }, { name: 'mobile', width: 375, height: 740, isMobile: true, hasTouch: true }]) {
  console.log(`\n[${vp.name}]`);
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch });
  page.on('pageerror', (e) => errors.push(`${vp.name}: ${e.message}`));
  await page.goto(url);
  await page.waitForSelector('#chapters li');
  assert((await page.$$('#chapters li')).length === 8, 'lista de capítulos com os 8 trechos de áudio');
  const src = await page.$eval('#video', (v) => v.currentSrc || v.src);
  const head = await fetch(new URL('/video/tomografia-documentario.mp4', url));
  assert(head.ok, `vídeo acessível (${src.split('/').pop()})`);
  const wantWide = vp.name === 'desktop';
  assert(src.includes('-16x9') === wantWide, `formato do vídeo: ${wantWide ? 'HORIZONTAL 16:9 no PC' : 'vertical 9:16 no celular'}`);
  const ratio = await (async () => { await page.waitForFunction(() => document.querySelector('#video').videoWidth > 0, null, { timeout: 20000 }); return page.$eval('#video', (v) => v.videoWidth / v.videoHeight); })();
  assert(wantWide ? ratio > 1.7 : ratio < 0.6, `proporção real do vídeo carregado: ${ratio.toFixed(2)}`);
  // metadados do vídeo
  await page.waitForFunction(() => document.querySelector('#video').readyState >= 1, null, { timeout: 20000 });
  const dur = await page.$eval('#video', (v) => v.duration);
  assert(dur > 900, `vídeo carregado no navegador (${dur.toFixed(1)} s)`);
  await snap(page, `${vp.name}-1-doc.png`);
  // reproduz e testa capítulos
  await page.click('#bigPlay');
  await page.waitForTimeout(800);
  assert(!(await page.$eval('#video', (v) => v.paused)), 'vídeo reproduz');
  await page.$eval('#video', (v) => { v.currentTime = 108; });
  await page.waitForTimeout(700);
  const cc = await page.$eval('.cc-line', (e) => e.textContent.trim());
  assert(cc.length > 3, `legenda em alta resolução sobre o vídeo: "${cc}"`);
  await page.click('#btnCC');
  await page.waitForTimeout(200);
  assert(!(await page.$eval('#cc', (e) => e.classList.contains('is-on'))), 'botão CC desliga a legenda');
  await page.click('#btnCC');
  await page.click('#chapters li:nth-child(5) button');
  await page.waitForTimeout(600);
  const t5 = await page.$eval('#video', (v) => v.currentTime);
  assert(t5 > 470 && t5 < 500, `botão de capítulo 04 posiciona o vídeo (${t5.toFixed(1)} s)`);
  // pula para o fim → evento ended → JOGAR AGORA
  await page.$eval('#video', (v) => { v.currentTime = v.duration - 0.6; v.play(); });
  await page.waitForSelector('#endOverlay:not([hidden])', { timeout: 15000 });
  assert(true, 'fim do vídeo detectado → transição com JOGAR AGORA');
  await page.waitForTimeout(1300);
  await snap(page, `${vp.name}-2-end.png`);
  assert(await page.$eval('#view-doc', (e) => e.classList.contains('is-active')), 'jogo NÃO inicia automaticamente');
  await page.click('#playNow');
  await page.waitForSelector('#view-quiz.is-active');
  await page.waitForTimeout(1200);
  await snap(page, `${vp.name}-3-intro.png`);
  await page.click('#btnStart');
  await page.waitForSelector('#screenPhase.is-active');
  await page.waitForTimeout(700);
  await snap(page, `${vp.name}-4-phase.png`);
  let correct = 0;
  for (let i = 0; i < 10; i++) {
    await page.waitForSelector('#screenQuestion.is-active .opt', { timeout: 8000 });
    await page.waitForTimeout(400);
    // alterna: acerta as pares, erra as ímpares
    const target = i % 2 === 0 ? '0' : '1';
    if (i === 0) await snap(page, `${vp.name}-5-question.png`);
    await page.click(`.opt[data-opt="${target}"]`);
    if (target === '0') correct++;
    await page.waitForSelector('#feedback:not([hidden])');
    const ok = await page.$eval('#fbTitle', (e, cls) => e.classList.contains(cls), target === '0' ? 'ok' : 'bad');
    if (i < 2) await snap(page, `${vp.name}-6-feedback-${i}.png`);
    if (!ok) throw new Error('feedback incorreto na pergunta ' + (i + 1));
    await page.click('#btnNext');
  }
  assert(true, '10 perguntas respondidas com feedback correto/incorreto');
  await page.waitForSelector('#screenEnd.is-active');
  await page.waitForTimeout(1500);
  const hits = await page.$eval('#endHits', (e) => e.textContent);
  const score = +(await page.$eval('#endScore', (e) => e.textContent));
  assert(hits === `${correct}/10`, `acertos exibidos: ${hits}`);
  assert(score >= correct * 100, `pontuação: ${score}`);
  await snap(page, `${vp.name}-7-end.png`);
  await page.click('#btnAgain');
  await page.waitForSelector('#screenPhase.is-active');
  assert(true, 'JOGAR NOVAMENTE reinicia');
  await page.click('[data-nav="doc"]');
  await page.waitForSelector('#view-doc.is-active');
  assert(true, 'VOLTAR ao documentário');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  assert(!overflow, 'sem rolagem horizontal');
  await page.close();
}
await browser.close();
await server.close();
if (errors.length) {
  console.error('\nErros de página:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('\nE2E OK');
