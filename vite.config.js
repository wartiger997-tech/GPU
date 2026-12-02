import { defineConfig } from 'vite';

// Minimal Vite config — mirrors the single-page, no-framework setup of the
// reference site (designed-to-scale). Everything is plain ES modules + SVG.
export default defineConfig({
  base: './',
  server: { host: true, port: 5173 },
  build: { target: 'es2020', outDir: 'dist' },
});