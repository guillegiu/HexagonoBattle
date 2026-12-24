import { defineConfig } from 'vite';
import { salasVite } from './servidor/salas.mjs';

// host: true deja entrar a otros equipos de la misma red (para jugar en sala).
// Versión: fecha y hora del armado, por ejemplo 20261223 14:05. Vercel arma en hora UTC, por eso la zona va fija.
const partes = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).formatToParts(new Date()).map(p => [p.type, p.value]));
const VERSION = `${partes.year}${partes.month}${partes.day} ${partes.hour}:${partes.minute}`;

export default defineConfig({
  define: { __VERSION__: JSON.stringify(VERSION) },
  plugins: [salasVite()],
  // datos/ es la base de las cuentas: ni se vigila ni se entrega a nadie. La lista de deny repite la de Vite y le suma datos/.
  server: { host: true, watch: { ignored: ['**/datos/**'] }, fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/datos/**'] } },
  preview: { host: true },
});
