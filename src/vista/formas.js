// Piezas de geometría para las escenas grandes de los mapas: ruido, tubos que se afinan y mallas pintadas por vértice.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const az = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
const L = (a, b, u) => a + (b - a) * u, sua = u => u * u * (3 - 2 * u);
// Ruido suave de 0 a 1.
export function ruido(x, y = 0, z = 0) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sua(x - i), v = sua(y - j), w = sua(z - k);
  const p = (a, b) => L(az(i, j + a, k + b), az(i + 1, j + a, k + b), u);
  return L(L(p(0, 0), p(1, 0), v), L(p(0, 1), p(1, 1), v), w);
}
export const capas = (x, y, z, n = 4) => { let s = 0, a = 0.53, f = 1; for (let i = 0; i < n; i++) { s += a * ruido(x * f + i * 7.7, y * f + i * 3.1, z * f + i * 5.3); f *= 2.03; a *= 0.5; } return s; };

// Tubo por una curva con el grosor que diga r(u), de 0 a 1.
export function tubo(puntos, r, seg = 12, lados = 7) {
  const c = new THREE.CatmullRomCurve3(puntos.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, seg, 1, lados), p = g.attributes.position, o = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, o); const e = r(i / seg); for (let j = 0; j <= lados; j++) { const n = i * (lados + 1) + j; v.fromBufferAttribute(p, n).sub(o).multiplyScalar(e).add(o); p.setXYZ(n, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
// Pinta una geometría de un color y le guarda en uv.x cuánto la mueve un control (m: número o función de x, y, z).
const tono = new THREE.Color();
export function pintada(geo, color, m = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), uv = new Float32Array(n * 2); if (g !== geo) geo.dispose(); tono.set(color);
  for (let i = 0; i < n; i++) { tono.toArray(c, i * 3); uv[i * 2] = typeof m === 'function' ? m(p.getX(i), p.getY(i), p.getZ(i)) : m; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export const unir = partes => { const g = mergeGeometries(partes); for (const p of partes) p.dispose(); return g; };
