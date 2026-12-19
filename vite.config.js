import { defineConfig } from 'vite';
import { salasVite } from './servidor/salas.mjs';

// host: true deja entrar a otros equipos de la misma red (para jugar en sala).
export default defineConfig({
  plugins: [salasVite()],
  server: { host: true },
  preview: { host: true },
});
