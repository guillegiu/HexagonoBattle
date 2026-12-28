// Emblemas de los logros de cuenta: un dibujo de facetas por logro (emblemas-dibujos.js), pintado sin contorno sobre un hexágono tallado,
// con las caras a la vista como las piezas 3D del juego.
import { DIBUJOS, FONDOS } from './emblemas-dibujos.js';
import { HEX, luz } from './emblemas-piezas.js';
import { dibujarUnico } from './emblema-unico.js';
import { dibujarMasAlla } from './emblema-masalla.js';

const COLOR = { oro: '#e4aa30', rojo: '#bd3b2a', crema: '#f0e2c0', verde: '#74a540', madera: '#80502a', tinta: '#2c1b10', azul: '#3b78b5', cielo: '#8fcbe0', acero: '#a3adb6', piedra: '#7f7a74', violeta: '#8a5bb5', naranja: '#e27a28', arcilla: '#b9623c', piel: '#dfa678', rosa: '#e08a94', pino: '#39734a' };
const leer = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mezcla = (a, b, k) => { const A = leer(a), B = leer(b); return `#${A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join('')}`; };
const tono = (c, t, f) => (t >= 0 ? mezcla(c, '#fff3cf', Math.min(1, t * f)) : mezcla(c, '#1c0d0a', Math.min(1, -t * f)));
const r1 = n => Math.round(n * 10) / 10, pts = p => p.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ');
// El borde de cada faceta lleva su mismo color: tapa la línea finita que queda entre dos vecinas.
const poli = (p, c) => `<polygon points="${pts(p)}" fill="${c}" stroke="${c}" stroke-width=".5"/>`;
const lados = (A, fn) => A.map((a, i) => { const j = (i + 1) % A.length; return fn(i, j, luz(a[0] + A[j][0], a[1] + A[j][1])); }).join('');

const marco = fondo => { const A = HEX(41), B = HEX(48); return lados(A, (i, j, l) => poli([A[i], A[j], B[j], B[i]], tono(fondo, l * 2 + 0.6, 0.2))) + lados(A, (i, j, l) => poli([[0, 0], A[i], A[j]], tono(fondo, l * 1.5 - 1, 0.16))); };
// Se lleva cada dibujo al centro y al mayor tamaño que entra en el hexágono.
const LADO = 31.5;
function acomodar(L, k) {
  const P = L.flatMap(f => f[2]), X = P.map(p => p[0]), Y = P.map(p => p[1]), cx = (Math.min(...X) + Math.max(...X)) / 2, cy = (Math.min(...Y) + Math.max(...Y)) / 2;
  const e = k * LADO / Math.max(...P.map(([x, y]) => Math.max(Math.abs(x - cx), Math.abs(x - cx) / 2 + Math.abs(y - cy) * 0.866)));
  return L.map(([m, t, p]) => [m, t, p.map(([x, y]) => [(x - cx) * e, (y - cy) * e])]);
}
const hechos = {};
export function emblema(id) {
  if (id === 'desembarco') return hechos[id] ||= dibujarUnico();
  if (id === 'masalla') return hechos[id] ||= dibujarMasAlla();
  if (!hechos[id]) {
    const [arma, k = 1, fondo = FONDOS[id]] = DIBUJOS[id], L = acomodar(arma(), k), s = tono(fondo, -3, 0.18);
    hechos[id] = `<svg class="emblema" viewBox="-50 -50 100 100" aria-hidden="true">${marco(fondo)}<g transform="translate(2.5 3.5)">${L.map(f => poli(f[2], s)).join('')}</g>${L.map(([m, t, p]) => poli(p, tono(COLOR[m], t, 0.21))).join('')}</svg>`;
  }
  return hechos[id];
}
// Un logro secreto que todavía no se consiguió: el mismo medallón, con un signo de pregunta.
export const misterio = () => `<svg class="emblema" viewBox="-50 -50 100 100" aria-hidden="true">${marco('#3d2c6e')}<text x="1.500" y="19" text-anchor="middle" font-size="54" font-weight="800" fill="#1d1438">?</text><text y="17" text-anchor="middle" font-size="54" font-weight="800" fill="#d9c8ff">?</text></svg>`;
// El lugar de un logro que todavía no se ganó.
export const vacio = secreto => `<svg class="emblema" viewBox="-50 -50 100 100" aria-hidden="true"><polygon points="${pts(HEX(44))}" fill="none" stroke="#8a7550" stroke-width="3" stroke-dasharray="7 6"/>${secreto ? '<text y="15" text-anchor="middle" font-size="44" font-weight="700" fill="#b39a6c">?</text>' : ''}</svg>`;
