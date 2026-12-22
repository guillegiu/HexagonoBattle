// Hornea los modelos: node herramientas/esculpir/hornear.mjs [heroe|ciudad]  ->  public/modelos/
import { writeFileSync, mkdirSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { mallar, empacar } from './malla.mjs';
const [que = 'heroe', calidad = '1'] = process.argv.slice(2), { PIEZAS } = await import(`./piezas-${que}.mjs`), q = Number(calidad);
const listas = {}; let tri = 0;
for (const [nombre, { f, caja, h, max, error, entorno, ao }] of Object.entries(PIEZAS)) {
  const t = performance.now(), m = mallar(f, caja, h / q, { max, error, entorno, ao }); listas[nombre] = m; tri += m.idx.length / 3;
  console.log(nombre.padEnd(18), `${m.crudo} -> ${m.idx.length / 3} tri`, `${Math.round(performance.now() - t)} ms`);
}
const b = empacar(listas), dir = new URL('../../public/modelos/', import.meta.url);
mkdirSync(dir, { recursive: true }); writeFileSync(new URL(`muertos-${que}.bin`, dir), b);
console.log('total', tri, 'triángulos', (b.length / 1024).toFixed(0), 'KB');
