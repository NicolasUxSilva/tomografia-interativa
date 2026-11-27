// Monta a linha do tempo do documentário a partir das transcrições revisadas
// (content/transcripts/*.json) e gera as legendas (VTT/SRT).
// Uso: node scripts/build-timeline.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { CHAPTERS, INTRO_DUR, CARD_DUR, OUTRO_DUR, KEYWORDS, findAudio } from './chapters.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MAX_CHARS = 64;

// Duração real obtida decodificando o áudio (alguns arquivos .mp3 contêm AAC/Opus e o cabeçalho engana).
function probeDuration(file) {
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { maxBuffer: 64 * 1024 * 1024 });
  return pcm.length / 2 / 8000;
}

const normWord = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]/g, '');
const kwSet = new Set(KEYWORDS.map(normWord));

/** Divide um segmento em blocos curtos usando os tempos por palavra. */
function splitSegment(seg) {
  const words = seg.words?.length ? seg.words : [{ w: seg.text, s: seg.start, e: seg.end }];
  const out = [];
  let cur = [];
  const flush = () => {
    if (!cur.length) return;
    out.push({ start: cur[0].s, end: cur[cur.length - 1].e, text: cur.map((w) => w.w).join('').replace(/\s+/g, ' ').trim() });
    cur = [];
  };
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    cur.push(w);
    const txt = cur.map((x) => x.w).join('').trim();
    const punct = /[.,;:?!]$/.test(w.w.trim());
    const remaining = words.slice(i + 1).map((x) => x.w.trim()).join(' ').length;
    if (txt.length >= MAX_CHARS || (punct && txt.length > 28 && remaining > 12)) flush();
  }
  flush();
  return out;
}

const fmt = (t, sep = '.') => {
  const ms = Math.round(t * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${sep}${String(ms % 1000).padStart(3, '0')}`;
};

let t = INTRO_DUR;
const segments = [];
const allCues = [];
let cueId = 0;
for (const ch of CHAPTERS) {
  const audioPath = findAudio(root, ch.audio);
  const tr = JSON.parse(fs.readFileSync(path.join(root, 'content/transcripts', ch.transcript), 'utf8'));
  const duration = probeDuration(audioPath);
  const cardStart = t;
  const offset = t + CARD_DUR;
  const cues = [];
  for (const seg of tr.segments) {
    for (const c of splitSegment(seg)) {
      const kws = c.text.split(/\s+/).filter((w) => kwSet.has(normWord(w)));
      cues.push({ id: cueId++, start: +(offset + c.start).toFixed(3), end: +(offset + c.end).toFixed(3), text: c.text, keywords: kws });
    }
  }
  // fecha pequenos vazios entre blocos para evitar piscadas
  for (let i = 0; i < cues.length - 1; i++) {
    const gap = cues[i + 1].start - cues[i].end;
    if (gap < 0.7) cues[i].end = cues[i + 1].start;
    else cues[i].end = +(cues[i].end + 0.3).toFixed(3);
  }
  const words = tr.segments.flatMap((s) => (s.words || []).map((w) => ({ w: normWord(w.w), s: +(offset + w.s).toFixed(3) })));
  segments.push({
    id: ch.id,
    scene: ch.scene,
    chapter: ch.chapter,
    title: ch.title,
    cardTitle: ch.cardTitle,
    color: ch.color,
    audio: ch.audio,
    cardStart: +cardStart.toFixed(3),
    offset: +offset.toFixed(3),
    duration: +duration.toFixed(3),
    end: +(offset + duration).toFixed(3),
    cues,
    words,
  });
  allCues.push(...cues);
  t = offset + duration;
}
const total = +(t + OUTRO_DUR).toFixed(3);
const timeline = { total, intro: INTRO_DUR, card: CARD_DUR, outro: OUTRO_DUR, segments };
fs.writeFileSync(path.join(root, 'src/documentary/timeline.json'), JSON.stringify(timeline));

// legendas
const vtt = ['WEBVTT', ''];
const srt = [];
allCues.forEach((c, i) => {
  vtt.push(`${i + 1}`, `${fmt(c.start)} --> ${fmt(c.end)}`, c.text, '');
  srt.push(`${i + 1}`, `${fmt(c.start, ',')} --> ${fmt(c.end, ',')}`, c.text, '');
});
fs.mkdirSync(path.join(root, 'public/subtitles'), { recursive: true });
fs.writeFileSync(path.join(root, 'public/subtitles/documentario-pt-BR.vtt'), vtt.join('\n'));
fs.writeFileSync(path.join(root, 'public/subtitles/documentario-pt-BR.srt'), srt.join('\n'));
console.log(`timeline: ${segments.length} segmentos, ${allCues.length} legendas, total ${total.toFixed(1)}s`);
segments.forEach((s) => console.log(`  ${s.chapter.padEnd(3)} ${s.title.padEnd(32)} ${s.offset.toFixed(1)}s +${s.duration.toFixed(1)}s  (${s.audio})`));
