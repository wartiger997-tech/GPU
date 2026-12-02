import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Multi-page app:
//   index.html → the interactive course (isometric step-through)
//   kit.html   → GPU Kit, the RoverKit-style 3D step-by-step card build
export default defineConfig({
  base: './',
  server: { host: true, port: 5173 },
  build: {
    target: 'es2020',
    outDir: 'dist',
    rollupOptions: {
      input: {
        course: resolve(__dirname, 'index.html'),
        kit: resolve(__dirname, 'kit.html'),
      },
    },
  },
});