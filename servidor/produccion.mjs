// Servidor de producción: sirve el juego ya construido (dist/) y las salas en el mismo puerto.
// Se usa con `npm start` después de `npm run build`.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { adjuntarSalas, apagarSalas, recuperarSalas } from './salas.mjs';
import { abrirCuentas, atenderCuentas, cerrarCuentas } from './cuentas.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PUERTO = Number(process.env.PORT) || 4173;

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary',
};

function archivoDe(url) {
  let ruta;
  try { ruta = decodeURIComponent(new URL(url, 'http://x').pathname); } catch { return null; }
  const destino = path.join(RAIZ, ruta);
  if (destino !== RAIZ && !destino.startsWith(RAIZ + path.sep)) return null;
  return destino;
}

const servidor = http.createServer((req, res) => {
  if (atenderCuentas(req, res, { publico: true })) return;
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  let destino = archivoDe(req.url);
  if (!destino) { res.writeHead(400).end(); return; }
  fs.stat(destino, (err, st) => {
    if (!err && st.isDirectory()) { destino = path.join(destino, 'index.html'); st = null; }
    const enviar = st1 => {
      const ext = path.extname(destino).toLowerCase();
      // Los archivos de assets/ llevan huella en el nombre: se pueden guardar para siempre.
      const fijo = destino.startsWith(path.join(RAIZ, 'assets') + path.sep);
      const cab = {
        'Content-Type': TIPOS[ext] || 'application/octet-stream',
        'Cache-Control': fijo ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'no-cache' : 'public, max-age=3600',
        'Accept-Ranges': 'bytes',
      };
      // Pedidos por tramos: los navegadores los usan para la música.
      const tramo = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (tramo && (tramo[1] || tramo[2])) {
        let ini = tramo[1] ? Number(tramo[1]) : Math.max(0, st1.size - Number(tramo[2]));
        let fin = tramo[1] && tramo[2] ? Math.min(Number(tramo[2]), st1.size - 1) : st1.size - 1;
        if (ini > fin || ini >= st1.size) { res.writeHead(416, { 'Content-Range': `bytes */${st1.size}` }).end(); return; }
        res.writeHead(206, { ...cab, 'Content-Range': `bytes ${ini}-${fin}/${st1.size}`, 'Content-Length': fin - ini + 1 });
        if (req.method === 'HEAD') { res.end(); return; }
        fs.createReadStream(destino, { start: ini, end: fin }).on('error', () => res.destroy()).pipe(res);
        return;
      }
      res.writeHead(200, { ...cab, 'Content-Length': st1.size });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(destino).on('error', () => res.destroy()).pipe(res);
    };
    if (st && st.isFile()) { enviar(st); return; }
    fs.stat(destino, (err2, st2) => {
      // Una dirección sin extensión que no es un archivo (como /admin) la resuelve la propia página.
      if ((err2 || !st2.isFile()) && !path.extname(destino) && destino !== path.join(RAIZ, 'index.html')) {
        destino = path.join(RAIZ, 'index.html');
        fs.stat(destino, (err3, st3) => { if (err3 || !st3.isFile()) res.writeHead(404).end(); else enviar(st3); });
        return;
      }
      if (err2 || !st2.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('No encontrado'); return; }
      enviar(st2);
    });
  });
});

abrirCuentas({ publico: true });
recuperarSalas();
// Al publicar, Railway apaga este servidor: se guarda lo último de cada sala.
process.on('SIGTERM', () => { apagarSalas(); setTimeout(() => { cerrarCuentas(); process.exit(0); }, 700); });
adjuntarSalas(servidor, { publico: true });
servidor.listen(PUERTO, '0.0.0.0', () => console.log(`Hextorium en el puerto ${PUERTO}`));
