import { defineConfig } from 'vite';

// Configuração do Vite para o Sophia Adventure.
// base './' permite hospedar em qualquer subdiretório (ex.: Vercel, GitHub Pages).
export default defineConfig({
  base: './',
  server: {
    port: 5173,
    strictPort: true
  },
  build: {
    target: 'es2020'
  }
});
