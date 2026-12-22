// Hornea los modelos: node herramientas/esculpir/hornear.mjs <archivo> [estas,piezas]  ->  public/modelos/
// Lee piezas-<archivo>.mjs y reparte las piezas en hilos. Cada malla queda guardada en node_modules/.cache:
// con una lista de piezas rehace solo esas (y las que falten) y arma el archivo completo.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs';
import { serialize, deserialize } from 'node:v8';
import { availableParallelism } from 'node:os';
import { mallar, empacar } from './malla.mjs';
const que = isMainThread ? process.argv[2] || 'heroe' : workerData, { PIEZAS } = await import(`./piezas-${que}.mjs`);
if (!isMainThread) parentPort.on('message', n => { const { f, caja, h, max, error, entorno, ao } = PIEZAS[n], t = performance.now(); try { parentPort.postMessage({ n, m: mallar(f, caja, h, { max, error, entorno, ao }), ms: performance.now() - t }); } catch (e) { parentPort.postMessage({ n, falla: e.message }); } });
else {
  const solo = process.argv[3]?.split(','), guarda = new URL('../../node_modules/.cache/esculpir/', import.meta.url), arch = n => new URL(`${que}-${n}.v8`, guarda), nombres = Object.keys(PIEZAS), listas = {}, malas = [];
  mkdirSync(guarda, { recursive: true });
  const cola = nombres.filter(n => { if (solo && !solo.includes(n) && existsSync(arch(n))) { listas[n] = deserialize(readFileSync(arch(n))); return false; } return true; }), total = cola.length;
  await Promise.all(Array.from({ length: Math.min(total, 5, Math.max(1, availableParallelism() - 2)) }, () => new Promise(listo => { const w = new Worker(new URL(import.meta.url), { workerData: que }), sig = () => { const n = cola.shift(); if (n) w.postMessage(n); else { w.terminate(); listo(); } }; w.on('error', e => { malas.push(e.message); listo(); }); w.on('message', ({ n, m, ms, falla }) => { if (falla) malas.push(`${n}: ${falla}`); else { listas[n] = m; writeFileSync(arch(n), serialize(m)); if (ms > 3000 || solo) console.log(n, m.idx.length / 3, 'tri', Math.round(ms), 'ms'); } sig(); }); sig(); })));
  if (malas.length) { console.error('FALLAN', malas.join('\n')); process.exit(1); }
  const orden = Object.fromEntries(nombres.map(n => [n, listas[n]])), b = empacar(orden), dir = new URL('../../public/modelos/', import.meta.url);
  mkdirSync(dir, { recursive: true }); writeFileSync(new URL(['heroe', 'tropa', 'ciudad'].includes(que) ? `muertos-${que}.bin` : `${que}.bin`, dir), b);
  console.log(que, total, 'piezas,', nombres.reduce((s, n) => s + listas[n].idx.length / 3, 0), 'triángulos,', (b.length / 1024).toFixed(0), 'KB');
}
