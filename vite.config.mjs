import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  root: resolve(process.cwd(), 'web'),
  publicDir: resolve(process.cwd(), 'web/public'),
  build: {
    outDir: resolve(process.cwd(), 'dist'),
    emptyOutDir: true,
    sourcemap: false,
    target: 'es2020'
  },
  server: {
    port: 5173,
    open: false
  }
});
