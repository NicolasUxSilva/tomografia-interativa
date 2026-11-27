// URL do vídeo configurável (ex.: armazenamento externo). Defina VITE_VIDEO_URL na Vercel se
// preferir hospedar o MP4 fora do repositório. Padrão: arquivo em /public/video.
export const VIDEO_URL = import.meta.env.VITE_VIDEO_URL || '/video/tomografia-documentario.mp4';
// Versão horizontal 16:9 (PC). Pode ser hospedada fora com VITE_VIDEO_URL_16X9.
export const VIDEO_URL_WIDE = import.meta.env.VITE_VIDEO_URL_16X9 || '/video/tomografia-documentario-16x9.mp4';

// PC/telas largas em paisagem → vídeo horizontal; celular em pé → vídeo vertical.
export const wideQuery = window.matchMedia('(min-width: 861px) and (orientation: landscape)');

export const fmtTime = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export const $ = (sel, root = document) => root.querySelector(sel);
