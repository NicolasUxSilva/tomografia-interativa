// Ordem narrativa OBRIGATÓRIA (briefing, Parte 1).
// O áudio de Hounsfield fica junto da História da Tomografia (capítulo 01).
import fs from 'node:fs';
import path from 'node:path';

export const INTRO_DUR = 5;
export const CARD_DUR = 2;
export const OUTRO_DUR = 6;

export const CHAPTERS = [
  { id: 'historia', scene: 'history', chapter: '01', title: 'HISTÓRIA DA TOMOGRAFIA', cardTitle: ['HISTÓRIA DA', 'TOMOGRAFIA'], color: '#ffb000', audio: 'História da tomografia.mp3', transcript: '01-historia.json' },
  { id: 'hounsfield', scene: 'hounsfield', chapter: '01', title: 'A ESCALA DE HOUNSFIELD', cardTitle: ['A ESCALA DE', 'HOUNSFIELD'], color: '#ff5ac8', audio: 'hounsfield.mp3.m4a', transcript: '01b-hounsfield.json' },
  { id: 'oque', scene: 'whatis', chapter: '02', title: 'O QUE É TOMOGRAFIA', cardTitle: ['O QUE É', 'TOMOGRAFIA'], color: '#36e0ff', audio: 'Oque é a tomografia.mp3', transcript: '02-o-que-e.json' },
  { id: 'raiox', scene: 'xray', chapter: '03', title: 'ENTENDENDO UM RAIO-X', cardTitle: ['ENTENDENDO', 'UM RAIO-X'], color: '#7dff4a', audio: 'entendendo um raiox.mp3', transcript: '03-raio-x.json' },
  { id: 'estrutura', scene: 'structure', chapter: '04', title: 'ESTRUTURA DA MÁQUINA', cardTitle: ['ESTRUTURA', 'DA MÁQUINA'], color: '#ff3d3d', audio: 'estrutura da maquina da tomografia.mp3', transcript: '04-estrutura.json' },
  { id: 'processo', scene: 'process', chapter: '05', title: 'PROCESSO DA TOMOGRAFIA', cardTitle: ['PROCESSO DA', 'TOMOGRAFIA'], color: '#a066ff', audio: 'Processos da tumografia.mp3', transcript: '05-processo.json' },
  { id: 'usos', scene: 'uses', chapter: '06', title: 'ONDE É UTILIZADA', cardTitle: ['ONDE A TOMOGRAFIA', 'É UTILIZADA'], color: '#00e08a', audio: 'onde a tumografia é ultilizada.mp3', transcript: '06-onde-e-utilizada.json' },
  { id: 'cuidados', scene: 'care', chapter: '07', title: 'CUIDADOS COM A TOMOGRAFIA', cardTitle: ['CUIDADOS COM', 'A TOMOGRAFIA'], color: '#ffe600', audio: 'cuidados com a tomografia.mp3', transcript: '07-cuidados.json' },
];

// Palavras destacadas nas legendas
export const KEYWORDS = [
  'tomografia', 'tomografia computadorizada', 'raio-x', 'raios', 'raios-x', 'radiação', 'gantry', 'detector', 'detectores', 'sensores',
  'tubo', 'ossos', 'osso', 'pulmões', 'ar', 'água', 'hounsfield', 'atenuação', 'computador', 'cérebro', '1895', '1971', '1972',
  'densidade', 'cortes', 'fatias', '3d', 'mesa', 'metal', 'janelamento', 'músculos', 'gordura', 'cinza', 'branco', 'preto',
  'absorção', 'dose', 'contraste', 'ionizante', 'mil', 'zero', 'lambert', 'beer', 'fraturas', 'tumores', 'hemorragias',
  'anel', 'gira', 'algoritmos', 'imagem', 'imagens', 'diagnóstico', 'gestantes', 'grávida', 'alergia', 'avc',
];

/** Encontra o arquivo de áudio original na raiz (tolerante a normalização Unicode NFC/NFD). */
export function findAudio(root, name) {
  const want = name.normalize('NFC');
  const dirs = [root, path.join(root, 'public/audio')];
  for (const d of dirs) {
    if (!fs.existsSync(d)) continue;
    const hit = fs.readdirSync(d).find((f) => f.normalize('NFC') === want);
    if (hit) return path.join(d, hit);
  }
  throw new Error(`Áudio não encontrado: ${name}`);
}
