// El emblema de Primer Desembarco: una silueta sin rasgos, de frente, con su bandera ya clavada. Todo en blanco y negro, y con un marco que no lleva ningún otro logro:
// acero pulido, con bisel y una chapa remachada en cada punta. Cada parte va en su grupo (p-...) para moverlas por separado al aparecer (logronuevo.css).
import { luz, HEX, anillo, G } from './emblemas-piezas.js';

const gris = v => { v = Math.max(0, Math.min(252, Math.round(v))); return `rgb(${v},${v},${v + 3})`; };
const poli = (v, ...p) => `<polygon points="${p.map(([x, y]) => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`).join(' ')}" fill="${gris(v)}" stroke="${gris(v)}" stroke-width=".4"/>`;
const mezcla = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], lejos = ([x, y], k) => [x * k, y * k], V = HEX(1);
// Una vuelta del marco entre dos radios. brillo: la luz de cada lado según hacia dónde mira (negativo: el bisel que cae hacia adentro).
const vuelta = (r1, r2, base, brillo, fn = (t, a, b, c, d) => poli(t, a, b, c, d)) => { const A = HEX(r1), B = HEX(r2); return A.map((a, i) => { const j = (i + 1) % 6; return fn(base + brillo * luz(a[0] + A[j][0], a[1] + A[j][1]), a, A[j], B[j], B[i]); }).join(''); };
// Acero pulido: cada lado va partido en franjas inclinadas, con un reflejo fuerte y otro más suave.
const FRANJAS = [[0, 0.24, -8], [0.24, 0.31, 14], [0.31, 0.42, 62], [0.42, 0.6, 2], [0.6, 0.67, 30], [0.67, 1, -10]], INCLINA = 0.035;
const pulido = (t, a, b, c, d) => FRANJAS.map(([de, hasta, v]) => { const e = de ? INCLINA : 0, f = hasta < 1 ? INCLINA : 0; return poli(t + v, mezcla(a, b, de - e), mezcla(a, b, hasta - f), mezcla(d, c, hasta + f), mezcla(d, c, de + e)); }).join('');
// La chapa que refuerza cada punta, con su remache. Las de arriba y abajo son más grandes.
function chapa(i) {
  const grande = i % 3 === 0, o = V[i], n = V[(i + 1) % 6], m = V[(i + 5) % 6], largo = grande ? 0.27 : 0.18, tapa = (h, k, r) => lejos(mezcla(o, h, k), r);
  const C = lejos(o, 43.2), P = [lejos(o, grande ? 49.6 : 47.8), tapa(n, largo, 47.2), tapa(n, largo * 0.72, 38), lejos(o, 37), tapa(m, largo * 0.72, 38), tapa(m, largo, 47.2)], base = 150 + 30 * luz(...o);
  return P.map((p, k) => { const q = P[(k + 1) % 6]; return poli(base + 52 * luz((p[0] + q[0]) / 2 - C[0], (p[1] + q[1]) / 2 - C[1]), C, p, q); }).join('')
    + `<circle cx="${C[0].toFixed(1)}" cy="${C[1].toFixed(1)}" r="2" fill="${gris(36)}"/><circle cx="${(C[0] - 0.3).toFixed(1)}" cy="${(C[1] - 0.4).toFixed(1)}" r="1.5" fill="${gris(226)}"/>`;
}
// De afuera hacia adentro: filo, acero, ranura, bisel y el fondo negro.
const marco = () => vuelta(45.4, 47, 212, 38) + vuelta(41, 45.4, 122, 40, pulido) + vuelta(40, 41, 14, 4) + vuelta(38.2, 40, 172, -62) + vuelta(0, 38.2, 24, 8, (t, a, b, c, d) => poli(24 + 8 * luz(c[0] + d[0], c[1] + d[1]), [0, 0], c, d)) + V.map((_, i) => chapa(i)).join('');

const grupo = (n, ...x) => `<g class="p-${n}">${x.join('')}</g>`;
const suelo = () => grupo('suelo', poli(92, [-20.5, 23.5], [-10, 19], [12, 19], [21, 23.5], [11, 28], [-10.5, 28]), poli(60, [-20.5, 23.5], [-10.5, 28], [-10.5, 31.5], [-20.5, 27]), poli(46, [-10.5, 28], [11, 28], [11, 31.5], [-10.5, 31.5]), poli(34, [11, 28], [21, 23.5], [21, 27], [11, 31.5]));
const mastil = () => grupo('mastil', poli(235, [11.4, -28.5], [13, -31.5], [13, 24], [11.4, 24]), poli(130, [13, -31.5], [14.6, -28.5], [14.6, 24], [13, 24]));
const tela = () => grupo('tela', poli(250, [14.6, -28], [23, -23.5], [14.6, -13]), poli(222, [23, -23.5], [23, -10.5], [14.6, -13]), poli(190, [23, -23.5], [33, -20.5], [23, -10.5]), poli(150, [33, -20.5], [30, -14.5], [33, -8], [23, -10.5]));
function persona() {
  const x = -7, r = 6.4, cy = -18, cabeza = anillo(8, r, 22.5 * G, r * 1.05, x, cy), q = (v, ...p) => poli(v, ...p.map(([a, b]) => [x + a, b]));
  return grupo('persona',
    // Los brazos: uno en la cintura, el otro en el mástil.
    q(232, [-9, -9], [-16.5, -0.5], [-13, 1.5], [-6.5, -4]), q(150, [-16.5, -0.5], [-13, 1.5], [-5, 5.5], [-6.5, 8]),
    q(245, [7, -9.5], [13, -3.6], [20, -8.4], [20, -6]), q(245, [7, -9.5], [20, -6], [13, -1.2], [7, -5]), q(165, [7, -5], [13, -1.2], [20, -4], [20, -6], [13, -2.8]),
    // Las piernas y el torso, en facetas grandes.
    q(225, [-7, 7], [0, 7], [-1, 13], [-4.5, 25], [-10, 25]), q(150, [0, 7], [7, 7], [10, 25], [4.5, 25], [-1, 13]),
    q(250, [-10.5, -9], [0, -11], [0, -1]), q(215, [-10.5, -9], [0, -1], [-7, 7.4]), q(196, [0, -1], [0, 7.4], [-7, 7.4]), q(186, [10.5, -9], [0, -11], [0, -1]), q(140, [10.5, -9], [0, -1], [7, 7.4]), q(120, [0, -1], [0, 7.4], [7, 7.4]),
    ...cabeza.map((a, i) => { const b = cabeza[(i + 1) % 8]; return poli(205 + luz(a[0] + b[0] - 2 * x, a[1] + b[1] - 2 * cy) * 42, [x, cy], a, b); }));
}
export const dibujarUnico = () => `<svg class="emblema" viewBox="-50 -50 100 100" aria-hidden="true">${marco()}<g transform="translate(0 .4) scale(.93)">${suelo()}${mastil()}${tela()}${persona()}</g></svg>`;
