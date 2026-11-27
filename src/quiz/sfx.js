// Efeitos sonoros chiptune gerados por WebAudio (sem arquivos de áudio extras).
let ctx = null;
export const sound = { on: true };
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, { type = 'square', vol = 0.08, at = 0, slide = 0 } = {}) {
  if (!sound.on) return;
  try {
    const a = ac();
    const t0 = a.currentTime + at;
    const o = a.createOscillator();
    const gn = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.linearRampToValueAtTime(freq + slide, t0 + dur);
    gn.gain.setValueAtTime(vol, t0);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(gn).connect(a.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  } catch { /* áudio indisponível */ }
}
export const sfx = {
  select: () => tone(660, 0.06),
  start: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.1, { at: i * 0.08 })),
  correct: () => [784, 988, 1318].forEach((f, i) => tone(f, 0.12, { at: i * 0.07 })),
  wrong: () => { tone(220, 0.25, { type: 'sawtooth', slide: -120 }); tone(180, 0.3, { type: 'square', at: 0.12, vol: 0.05 }); },
  tick: () => tone(1200, 0.03, { vol: 0.03 }),
  phase: () => [392, 523].forEach((f, i) => tone(f, 0.12, { at: i * 0.1, type: 'triangle', vol: 0.12 })),
  win: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.14, { at: i * 0.11 })),
};
