// Testes de integridade: ordem dos áudios, linha do tempo, legendas e perguntas do jogo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CHAPTERS, findAudio } from '../scripts/chapters.mjs';
import { QUESTIONS } from '../src/quiz/questions.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const timeline = JSON.parse(fs.readFileSync(path.join(root, 'src/documentary/timeline.json'), 'utf8'));

test('os 8 arquivos de áudio originais existem', () => {
  for (const c of CHAPTERS) assert.ok(fs.existsSync(findAudio(root, c.audio)), c.audio);
});

test('ordem narrativa obrigatória (Hounsfield junto da História)', () => {
  assert.deepEqual(timeline.segments.map((s) => s.chapter), ['01', '01', '02', '03', '04', '05', '06', '07']);
  assert.deepEqual(timeline.segments.map((s) => s.id), ['historia', 'hounsfield', 'oque', 'raiox', 'estrutura', 'processo', 'usos', 'cuidados']);
});

test('linha do tempo sem sobreposição e respeitando a duração real dos áudios', () => {
  let prevEnd = timeline.intro;
  for (const s of timeline.segments) {
    assert.ok(s.cardStart >= prevEnd - 1e-6, `${s.id} começa depois do anterior`);
    assert.ok(s.offset - s.cardStart <= 2.01, `${s.id}: transição curta`);
    assert.ok(Math.abs(s.end - s.offset - s.duration) < 0.01);
    prevEnd = s.end;
  }
  const audioTotal = timeline.segments.reduce((a, s) => a + s.duration, 0);
  assert.ok(timeline.total - audioTotal < 30, 'sem espaços vazios desnecessários');
});

test('legendas cobrem cada áudio, dentro do trecho, em blocos curtos', () => {
  for (const s of timeline.segments) {
    assert.ok(s.cues.length > 0, s.id);
    for (const c of s.cues) {
      assert.ok(c.start >= s.offset - 0.01 && c.end <= s.end + 0.5, `${s.id}: legenda dentro do trecho`);
      assert.ok(c.end > c.start);
      assert.ok(c.text.length <= 90, `bloco curto: "${c.text}"`);
    }
  }
  const vtt = fs.readFileSync(path.join(root, 'public/subtitles/documentario-pt-BR.vtt'), 'utf8');
  assert.ok(vtt.startsWith('WEBVTT'));
});

test('minigame: 10 perguntas, 4 alternativas, cobrindo os 7 assuntos', () => {
  assert.equal(QUESTIONS.length, 10);
  for (const q of QUESTIONS) {
    assert.equal(q.options.length, 4);
    assert.ok(q.answer >= 0 && q.answer < 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.explain.length > 20);
    assert.ok(timeline.segments.some((s) => s.id === q.scene), `cenário ${q.scene}`);
  }
  assert.deepEqual([...new Set(QUESTIONS.map((q) => q.chapter))].sort(), ['01', '02', '03', '04', '05', '06', '07']);
});
