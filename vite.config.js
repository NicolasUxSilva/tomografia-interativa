import { defineConfig } from 'vite';

// Build estático para a Vercel. Somente index.html é publicado
// (render.html é usado apenas localmente pelo script de renderização).
export default defineConfig({
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1200,
    rollupOptions: { input: { main: 'index.html' } },
  },
  server: { host: true },
});
