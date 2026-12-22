import { defineConfig } from 'vite';
import { salasVite } from './servidor/salas.mjs';

// host: true deja entrar a otros equipos de la misma red (para jugar en sala).
// Versión: la fecha del armado, año mes y día en un solo número.
const hoy = new Date();
const VERSION = String(hoy.getFullYear() * 10000 + (hoy.getMonth() + 1) * 100 + hoy.getDate());

export default defineConfig({
  define: { __VERSION__: JSON.stringify(VERSION) },
  plugins: [salasVite()],
  server: { host: true },
  preview: { host: true },
});
