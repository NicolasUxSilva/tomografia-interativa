# TOMOGRAFIA — Documentário 3D low-poly + Minigame pixel art

Experiência educativa interativa sobre **Tomografia Computadorizada**, em três partes integradas:

1. **Documentário** animado em 3D low-poly (270×480, 9:16, flat shading, snap de vértices, dithering, texturas procedurais 64×64), narrado com os **áudios originais** do grupo e legendado em português.
2. **Minigame “TOMO QUEST”**: 10 perguntas sobre o conteúdo dos áudios, com cronômetro, pontuação, feedback animado e os cenários 3D do documentário ao fundo.
3. **Website** (Vite, app única e responsiva) que reúne os dois: ao terminar o vídeo aparece a transição com o botão **JOGAR AGORA**.

## Ordem narrativa (áudios originais, sem cortes)

| Cap. | Tópico | Arquivo | Duração | Cenário 3D |
|---|---|---|---|---|
| 01 | História da tomografia | `História da tomografia.mp3` | 1:27 | Estrada do tempo: 1895 → 1º exame em paciente → hoje |
| 01 | A escala de Hounsfield (junto da história) | `hounsfield.mp3.m4a` | 2:30 | Torre-régua de densidades + bancada de G. Hounsfield |
| 02 | O que é tomografia | `Oque é a tomografia.mp3` | 3:23 | Corpo gigante, anel de varredura, cortes transversais |
| 03 | Entendendo um raio-X | `entendendo um raiox.mp3` | 0:25 | Laboratório de radiografia (projeção única) |
| 04 | Estrutura da máquina | `estrutura da maquina da tomografia.mp3` | 2:05 | Hangar: abre ao meio, vista explodida, rótulos |
| 05 | Processo da tomografia | `Processos da tumografia.mp3` | 3:11 | Sala de exame → espectro → absorção → reconstrução |
| 06 | Onde a tomografia é utilizada | `onde a tumografia é ultilizada.mp3` | 2:18 | Carrossel com 10 dioramas (medicina, indústria…) |
| 07 | Cuidados com a tomografia | `cuidados com a tomografia.mp3` | 0:51 | Sala de laudos com negatoscópio |

Duração total do vídeo: **16:37** (abertura de 5 s + cartelas de transição de 2 s + encerramento de 6 s).

> Observação: o conteúdo real do arquivo `cuidados com a tomografia.mp3` explica como **interpretar a imagem** (brilho/densidade). A cena 7 mostra exatamente o que é dito, sem inventar falas.

## Estrutura

```
index.html                 site (documentário + jogo)
render.html                página usada só para renderizar o vídeo
public/video/              tomografia-documentario.mp4 + poster.png
public/subtitles/          legendas .vtt e .srt (pt-BR)
content/transcripts/       transcrições revisadas (tempos por palavra)
scripts/
  chapters.mjs             ordem obrigatória dos áudios
  build-timeline.mjs       gera src/documentary/timeline.json + legendas
  render.mjs               renderiza frames (Chromium/three.js) → ffmpeg → MP4
  snap.mjs / e2e.mjs       pré-visualização de frames / teste ponta a ponta
src/
  documentary/engine/      motor: núcleo (dither/snap), modelos low-poly, texturas, legendas/HUD
  documentary/scenes/      uma cena 3D por tópico
  documentary/director.js  linha do tempo → cena ativa, transições, legendas
  quiz/                    perguntas, lógica do jogo, efeitos sonoros (WebAudio)
  components/              player do vídeo, fundo animado
  styles/                  CSS pixelado e responsivo
tests/                     testes de integridade (node --test)
```

## Comandos

```bash
npm install
npm run dev          # site em modo desenvolvimento
npm run build        # build de produção (dist/)
npm test             # testes de integridade
npm run timeline     # regenera linha do tempo/legendas a partir das transcrições
npm run render       # renderiza o documentário (requer ffmpeg + Playwright/Chromium)
```

O render é feito por etapas (abertura, cada capítulo, final) e guarda o resultado em `.render-cache/`, podendo ser retomado se interrompido.

## Publicação na Vercel

O projeto já está pronto: basta importar o repositório na Vercel (framework **Vite**, build `npm run build`, saída `dist`). O `vercel.json` já define isso.

Há duas versões do vídeo (MP4 H.264 + AAC, 16:37): **horizontal 16:9** 640×360 (`public/video/tomografia-documentario-16x9.mp4`, usada no PC — gerada com `npm run render -- --landscape`) e **vertical 9:16** 270×480 (`public/video/tomografia-documentario.mp4`, usada no celular). O site escolhe automaticamente pelo formato da tela (`VITE_VIDEO_URL_16X9` / `VITE_VIDEO_URL` permitem hospedar fora); o site o amplia com `image-rendering: pixelated`, sem suavizar os pixels. Para hospedar o vídeo em outro lugar (CDN, bucket), defina a variável de ambiente **`VITE_VIDEO_URL`** na Vercel com a URL do MP4.

## Legendas

- **No site:** a legenda é desenhada por cima do vídeo como texto real (fonte VT323), mantendo o visual do documentário (caixa escura, borda branca, palavras-chave em amarelo, faixa na cor do capítulo), mas nítida em qualquer tamanho e em tela cheia. Botão **CC** liga/desliga. Por isso os vídeos do site são renderizados com `--nosubs`.
- **MP4 para download** com legenda gravada em alta resolução: `node scripts/export-download.mjs` (horizontal 1280×720) ou `node scripts/export-download.mjs --vertical` (540×960). Requer `pip install fonttools brotli` para converter a fonte.
