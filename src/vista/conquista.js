// Conquista: al ganar, la isla entera pasa a ser del imperio ganador. Desde la última construcción sale una ola:
// cada loseta salta, se da vuelta y cae con el terreno del ganador; lo de los rivales se hunde y en su lugar se
// levanta lo suyo; los bandidos se van, y cambian el mar, la luz y lo que flota en el aire.
// Es el final de todas las partidas, y también se puede ver en Assets.

import * as THREE from 'three';
import { colorDe } from '../juego/consts.js';
import { M, poner, caja, cil, cono, cupula, piramide } from './modelos.js';
import { caminantes, ponerViajero, crearPuerto, lugares } from './piezas.js';
import {
  mat, luz, oro, agua, en, talud, bola, barra, suelto, fundir, fuego, humo, luces, bandera, farol, anillo, arco, columna, bulbo, chhatri,
  palmera, cipres, copa, bambu, secoArbol, lapida, obelisco, estela, techoChino, craneo, colmillo, estaca, hongo,
  casaEgipto, casaRomana, casaChina, choza, casaIndia, carpa, cripta, casaArbol, torreElfa, aguja, crearConstruccion,
} from './construcciones.js';
import { crearCaminoNuevo } from './caminos.js';
import { PUNTA_GRANDE, claro, despejar } from './despejar.js';

const ALTO = 0.2;
const TAU = Math.PI * 2;
// Segundos: cuánto tarda la ola por cada unidad de distancia, y cuánto dura el giro de una loseta.
const OLA = 0.36, GIRO = 0.95;
const suave = k => k * k * (3 - 2 * k);
const VERDES = [0x4f8f3e, 0x3f7d38, 0x62a24a];

// ---------- Piezas de paisaje. Todas reciben (k, g, rnd): k.vivos para lo que se mueve, k.col es el color del jugador.

const FRENTE = [[-0.27, 0.42, 0.25], [0.28, 0.4, 0.25], [-0.17, 0.19, 0.14], [0.17, 0.19, 0.14]];
const reparte = (rnd, n, sep, fn, evitar = [], rmax = 0.74) => lugares(n, rnd, { rmax, sep, libre: 0.33, evitar: [...FRENTE, ...evitar] }).forEach(([x, z], i) => fn(x, z, i));
const charco = (g, x, z, r, borde = 0xcdb98a, m = agua()) => { cil(g, r * 1.12, r * 1.16, 0.012, 18, M(borde), x, 0, z); cil(g, r, r, 0.016, 18, m, x, 0, z); };
// Hileras de un cultivo a lo ancho de la loseta, salteando el caserío del frente y la senda que lo separa del cultivo.
function surcos(g, rnd, filas, paso, fn, giro = 0) {
  const q = en(g, 0, 0, giro), c = Math.cos(giro), s = Math.sin(giro);
  for (let f = 0; f < filas; f++) {
    const z = (f - (filas - 1) / 2) * (1.36 / filas), ancho = Math.sqrt(Math.max(0, 0.56 - z * z));
    for (let x = -ancho; x <= ancho; x += paso) {
      const X = x * c + z * s, Z = -x * s + z * c;
      if ((Math.abs(X) < 0.48 && Z > 0.24) || (Math.abs(X) < 0.34 && Math.abs(Z - 0.19) < 0.07)) continue;
      fn(q, x + (rnd() - 0.5) * paso * 0.3, z, f);
    }
  }
}
const roca = (g, x, z, r, m, sy = 1) => { const o = poner(g, new THREE.DodecahedronGeometry(r, 0), m, x, r * 0.45 * sy, z); o.rotation.set(x * 9, z * 9, 1); o.scale.y = sy; return o; };
const cristal = (g, x, z, h, m, rumbo = 0) => { const o = poner(g, new THREE.ConeGeometry(h * 0.2, h, 5), m, x, h * 0.45, z); o.rotation.set(Math.sin(rumbo) * 0.35, rumbo, Math.cos(rumbo) * 0.35); };
// Pirámide escalonada con escalera al frente.
function escalonada(g, x, z, lado, pisos, m, m2, rot = 0) {
  const q = en(g, x, z, rot), h = lado * 0.15;
  for (let i = 0; i < pisos; i++) { const w = lado * (1 - i / (pisos + 0.6)); talud(q, w, w, w * 0.94, w * 0.94, h, i % 2 ? m2 : m, 0, i * h, 0); }
  const alto = pisos * h, tapa = lado * (1 - (pisos - 1) / (pisos + 0.6));
  for (let i = 0; i < pisos * 2; i++) caja(q, lado * 0.2, h * 0.5 * (i + 1), 0.02, m2, 0, 0, lado * 0.54 - i * ((lado * 0.54 - tapa * 0.45) / (pisos * 2)));
  return { q, alto, tapa };
}
// Alguien del imperio que va y viene por la loseta. Va aparte porque se mueve entero y no se funde.
const paseo = (k, x, z, rot, quien, talla = 2.1, alcance = 0.17) => k.gente.push({ x, z, rot, quien, talla, alcance });

const PAISAJES = {
  egipto: {
    nota: 'Arena dorada, oasis con palmeras, pirámides y obeliscos. Viento de arena y sol de mediodía.',
    suelo: [0xe8cf8c, 0xdfc079, 0xf0dca2], costa: 0xf3e2b0, mar: 0x1fa3b5, cielo: 0xf6dca6, sol: 0xffe2a0, fuerza: 2.9, aire: { modo: 'viento', colores: [0xf3d58a, 0xffe9b0], n: 150, tam: 0.07 },
    bosque(k, g, r) { charco(g, 0.02, -0.25, 0.27); reparte(r, 11, 0.2, (x, z, i) => palmera(g, x, z, 0.13 + (i % 3) * 0.02, 2.3), [[0.02, -0.25, 0.32]]); },
    campos(k, g, r) { caja(g, 1.35, 0.012, 0.2, agua(), 0, 0, -0.14).rotation.y = 0.12; surcos(g, r, 7, 0.085, (q, x, z, f) => { if (Math.abs(f - 2.6) > 0.8) cono(q, 0.022, 0.13 + r() * 0.05, 4, M(f % 2 ? 0xe2b93c : 0x9db048), x, 0, z); }, 0.12); palmera(g, 0.5, 0.2, 0.15, 2.2); palmera(g, -0.55, 0.12, 0.13, 2.2); },
    pradera(k, g, r) { casaEgipto(k, g, -0.32, -0.36, 0.34, 0.26, 0.17, 0.3, true); casaEgipto(k, g, 0.3, -0.42, 0.28, 0.24, 0.22, -0.4, false); palmera(g, 0.02, -0.58, 0.15, 2.3); palmera(g, -0.6, 0.02, 0.14, 2.2); paseo(k, 0.02, -0.04, 0.15, 'montura', 3, 0.14); },
    montana(k, g) { for (const [x, z, s] of [[-0.24, -0.26, 0.52], [0.38, -0.16, 0.34], [0.16, -0.6, 0.24]]) { piramide(g, s * 0.78, s * 0.92, M(0xe4c987), x, 0, z); piramide(g, s * 0.2, s * 0.24, oro(), x, s * 0.7, z); } roca(g, -0.55, 0.3, 0.07, M(0xcfae6e)); },
    barrial(k, g) { for (const s of [-1, 1]) for (const z of [-0.58, -0.22, 0.14]) { const q = en(g, s * 0.32, z, 0, 2.3); obelisco(q, 0, 0, 0.17 + (z < -0.4 ? 0.05 : 0)); } const e = en(g, 0, -0.3, 0, 1.7); caja(e, 0.09, 0.05, 0.22, M(0xd9b56c)); talud(e, 0.08, 0.07, 0.05, 0.05, 0.1, M(0xe4c987), 0, 0.05, 0.05); caja(e, 0.09, 0.05, 0.05, k.col, 0, 0.09, 0.04); caja(e, 0.02, 0.03, 0.09, M(0xd9b56c), -0.032, 0, 0.14); caja(e, 0.02, 0.03, 0.09, M(0xd9b56c), 0.032, 0, 0.14); },
  },
  roma: {
    nota: 'Mármol y teja: cipreses, viñedos, acueductos y arcos de triunfo. Laureles dorados en el aire.',
    suelo: [0xb9bf78, 0xc9c08a, 0xa9b56a], costa: 0xe9dcc0, mar: 0x2673b8, cielo: 0xf2c9a0, sol: 0xffd9a8, fuerza: 2.7, aire: { modo: 'cae', colores: [0xf6d98a, 0xd8362c, 0xf6d98a], n: 120, tam: 0.075 },
    bosque(k, g, r) { reparte(r, 17, 0.15, (x, z, i) => (i % 4 ? cipres(en(g, x, z, 0, 2.7), 0, 0, 0.12 + (i % 3) * 0.02) : copa(g, x, z, 0.12, 0.11, [0x7d9150, 0x91a35e]))); },
    campos(k, g, r) { surcos(g, r, 7, 0.1, (q, x, z, f) => { cil(q, 0.005, 0.005, 0.08, 4, M(0x7a5a3a), x, 0, z); bola(q, 0.042, M(VERDES[f % 3]), x, 0.075, z, 0.9); bola(q, 0.017, M(0x6a2a6a), x + 0.02, 0.055, z + 0.034); }, 0.25); },
    pradera(k, g) { casaRomana(k, g, -0.3, -0.38, 0.4, 0.22, 0.17, 0.25); casaRomana(k, g, 0.36, -0.3, 0.3, 0.2, 0.14, -0.7); for (const [x, z] of [[0.03, -0.62], [0.62, 0.05], [-0.66, 0.02]]) cipres(en(g, x, z, 0, 2.6), 0, 0, 0.13); paseo(k, 0, -0.02, 0.1, 'montura', 3, 0.15); },
    montana(k, g) { // Acueducto de dos pisos cruzando la loseta.
      const q = en(g, 0, -0.24, 0.35); for (let i = -3; i <= 3; i++) { caja(q, 0.05, 0.27, 0.09, M(0xd9ccab), i * 0.21, 0, 0); if (i < 3) for (const s of [0, 1]) caja(q, 0.05, 0.13, 0.07, M(0xe6dabd), i * 0.21 + 0.055 + s * 0.1, 0.3, 0); } caja(q, 1.36, 0.035, 0.11, M(0xeee6d2), 0, 0.265, 0); caja(q, 1.36, 0.03, 0.1, M(0xeee6d2), 0, 0.43, 0); caja(q, 1.36, 0.008, 0.05, agua(), 0, 0.457, 0);
      for (const [x, z, s] of [[-0.45, -0.58, 0.12], [0.5, 0.2, 0.09], [-0.5, 0.28, 0.08]]) roca(g, x, z, s, M(0xbfb6a0)); },
    barrial(k, g) { const q = en(g, 0, -0.26, 0, 1); for (const s of [-1, 1]) { caja(q, 0.17, 0.36, 0.17, M(0xeee6d2), s * 0.2, 0, 0); columna(en(q, s * 0.2, 0.11, 0, 2.6), 0, 0, 0, 0.13); } caja(q, 0.62, 0.13, 0.2, M(0xe4d9c0), 0, 0.36, 0); caja(q, 0.64, 0.03, 0.22, k.col, 0, 0.42, 0); for (const x of [-0.2, 0, 0.2]) cono(q, 0.03, 0.1, 6, oro(), x, 0.49, 0); for (const s of [-1, 1]) for (const z of [-0.45, 0.1]) columna(en(g, s * 0.55, z, 0, 2.6), 0, 0, 0, 0.12); },
  },
  china: {
    nota: 'Cerezos, bambú, terrazas de arroz y picos con pagoda, cruzados por una muralla. Llueven pétalos.',
    suelo: [0xa9c07a, 0x9cb56c, 0xc0c690], costa: 0xe6dcc2, mar: 0x2fa08e, cielo: 0xf7d3d3, sol: 0xffe6d8, fuerza: 2.5, aire: { modo: 'cae', colores: [0xffb7cf, 0xffdce6, 0xff9dbd], n: 170, tam: 0.085 },
    bosque(k, g, r) { reparte(r, 13, 0.19, (x, z, i) => (i % 2 ? copa(g, x, z, 0.15, 0.125, [0xf5a8c0, 0xffc6d6, 0xee8fb0], 0x5e3f36) : bambu(en(g, x, z, 0, 2.6), 0, 0, 6))); },
    campos(k, g, r) { [[0.8, 0], [0.6, 0.045], [0.4, 0.09]].forEach(([d, y], i) => { const x = -0.04 * i, z = -0.12 - i * 0.1; if (!i) return; cil(g, d * 0.86, d * 0.9, 0.05, 20, M(0x8a9a52), x, y - 0.045, z - 0.05); cil(g, d * 0.8, d * 0.8, 0.052, 20, agua(), x, y - 0.045, z - 0.05); for (let j = 0; j < 26 - i * 6; j++) { const a = j * 2.4, q = d * 0.76 * Math.sqrt(0.35 + 0.65 * ((j * 7) % 10) / 10); cono(g, 0.014, 0.07, 4, M(j % 2 ? 0x9fd04a : 0x7cb83c), x + Math.cos(a) * q, y + 0.005, z - 0.05 + Math.sin(a) * q); } }); },
    pradera(k, g) { casaChina(k, g, -0.32, -0.36, 0.28, 0.2, 0.13, 0.3); casaChina(k, g, 0.34, -0.34, 0.24, 0.18, 0.12, -0.5, 'col'); copa(g, 0.02, -0.6, 0.14, 0.12, [0xf5a8c0, 0xffc6d6], 0x5e3f36); for (const x of [-0.6, 0.62]) { cil(g, 0.01, 0.012, 0.2, 5, M(0x6a1c16), x, 0, 0.1); farol(k, g, x, 0.2, 0.1, 2.6); } paseo(k, 0, -0.03, 0.1, 'montura', 3, 0.15); },
    montana(k, g) { for (const [x, z, r, h] of [[-0.24, -0.3, 0.27, 0.62], [0.36, -0.2, 0.21, 0.42], [0.12, -0.62, 0.18, 0.5]]) { cil(g, r * 0.42, r, h, 7, M(0x8d948a), x, 0, z); cil(g, r * 0.46, r * 0.5, 0.03, 7, M(0x5f8f4a), x, h - 0.01, z); } const p = en(g, -0.24, -0.3, 0, 1, 0.64); for (let i = 0; i < 3; i++) { caja(p, 0.12 - i * 0.025, 0.055, 0.12 - i * 0.025, M(0xb8322a), 0, i * 0.085, 0); techoChino(p, 0.22 - i * 0.045, 0.22 - i * 0.045, 0.045, i === 2 ? k.col : M(0x3d4a55), 0, 0.055 + i * 0.085, 0, i === 2); } copa(g, 0.36, -0.2, 0.45, 0.07, [0x4f8f3e, 0x62a24a]); },
    barrial(k, g) { const pts = [[-0.78, -0.02], [-0.42, -0.2], [-0.05, -0.16], [0.3, -0.38], [0.72, -0.34]]; for (let i = 0; i < 4; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], l = Math.hypot(c - a, d - b), q = en(g, (a + c) / 2, (b + d) / 2, -Math.atan2(d - b, c - a)); caja(q, l + 0.04, 0.17, 0.1, M(0xb3a88e)); for (let j = 0; j < 5; j++) for (const s of [-1, 1]) caja(q, 0.035, 0.035, 0.018, M(0xc9bfa6), (j - 2) * l * 0.2, 0.17, s * 0.045); } for (const i of [1, 3]) { const q = en(g, pts[i][0], pts[i][1]); caja(q, 0.2, 0.28, 0.2, M(0xa3987e)); caja(q, 0.14, 0.07, 0.14, M(0xb8322a), 0, 0.28, 0); techoChino(q, 0.3, 0.3, 0.09, M(0x3d4a55), 0, 0.35, 0, true); } copa(g, -0.3, -0.58, 0.12, 0.11, [0xf5a8c0, 0xffc6d6], 0x5e3f36); copa(g, 0.6, 0.12, 0.12, 0.1, [0xf5a8c0, 0xee8fb0], 0x5e3f36); },
  },
  maya: {
    nota: 'La selva se come la isla: templos escalonados, milpas, estelas de jade y cenotes. Niebla y luciérnagas.',
    suelo: [0x5f9a48, 0x528a40, 0x73a852], costa: 0xd9cf9c, mar: 0x12a595, cielo: 0xa9d8b4, sol: 0xfff0b8, fuerza: 2.4, aire: { modo: 'flota', colores: [0xd8ff6a, 0x8affc0], n: 110, tam: 0.1, brilla: true },
    bosque(k, g, r) { reparte(r, 15, 0.17, (x, z, i) => (i % 3 ? copa(g, x, z, 0.16 + (i % 2) * 0.07, 0.13, [0x2f7a3a, 0x3f9146, 0x24682f]) : palmera(g, x, z, 0.16, 2.3))); },
    campos(k, g, r) { surcos(g, r, 7, 0.095, (q, x, z) => { const h = 0.17 + r() * 0.05; cil(q, 0.006, 0.009, h, 5, M(0x5f9a3e), x, 0, z); for (const a of [0.4, 2.6, 4.4]) barra(q, [x, h * 0.45, z], [x + Math.cos(a) * 0.045, h * 0.78, z + Math.sin(a) * 0.045], 0.007, 0.001, M(0x74b04a), 4); cil(q, 0.011, 0.009, 0.045, 6, M(0xf2c53a), x + 0.012, h * 0.52, z + 0.01); }); },
    pradera(k, g) { choza(k, g, -0.36, -0.3, 2, 0.4); choza(k, g, 0.34, -0.36, 1.8, -0.4); fuego(k, g, 0, 0, -0.22, 0.035); palmera(g, 0.02, -0.62, 0.16, 2.3); palmera(g, 0.66, 0.05, 0.14, 2.2); paseo(k, 0, 0.0, 0.05, 'montura', 2.7, 0.16); },
    montana(k, g) { const t = escalonada(g, 0, -0.22, 0.86, 5, M(0xb8b097), M(0x9c957d)); caja(t.q, t.tapa * 0.72, 0.13, t.tapa * 0.6, M(0xc9c1a8), 0, t.alto, 0); caja(t.q, t.tapa * 0.8, 0.025, t.tapa * 0.68, k.col, 0, t.alto + 0.13, 0); caja(t.q, t.tapa * 0.5, 0.09, 0.04, M(0x3aa583), 0, t.alto + 0.155, 0); for (const s of [-1, 1]) fuego(k, t.q, s * t.tapa * 0.42, t.alto, t.tapa * 0.4, 0.022); copa(g, 0.62, 0.12, 0.1, 0.1, [0x2f7a3a, 0x3f9146]); copa(g, -0.62, 0.12, 0.1, 0.1, [0x2f7a3a, 0x24682f]); },
    barrial(k, g, r) { charco(g, 0, -0.25, 0.3, 0xa39c84, mat(0x18b0a8, { roughness: 0.12, metalness: 0.1 })); for (let i = 0; i < 6; i++) { const a = Math.PI * (0.08 + i * 0.168); estela(en(g, Math.cos(a) * 0.52, -0.25 - Math.sin(a) * 0.4 + 0.08, 0, 2.6), 0, 0, 0.1 + (i % 2) * 0.025, 0); } palmera(g, 0.6, 0.2, 0.13, 2.2); copa(g, -0.6, 0.2, 0.1, 0.1, [0x2f7a3a, 0x3f9146]); },
  },
  india: {
    nota: 'Mármol y cúpulas junto al agua, campos de caléndulas, higueras y elefantes. Polvo de colores en el aire.',
    suelo: [0xe2b878, 0xd9a866, 0xecc890], costa: 0xf3dcb4, mar: 0x3a86c8, cielo: 0xffc49a, sol: 0xffd0a0, fuerza: 2.7, aire: { modo: 'flota', colores: [0xff4fa0, 0xffb020, 0x37c8e0, 0x8a4fe0, 0x6ad04a], n: 200, tam: 0.1 },
    bosque(k, g, r) { reparte(r, 9, 0.25, (x, z, i) => { copa(g, x, z, 0.15, 0.16, i % 3 ? [0x4f8a3a, 0x629c46, 0x3f7832] : [0xe8622a, 0xf0843a], 0x7a5c44); for (let j = 0; j < 4; j++) barra(g, [x + Math.cos(j * 1.6) * 0.1, 0.2, z + Math.sin(j * 1.6) * 0.1], [x + Math.cos(j * 1.6) * 0.11, 0, z + Math.sin(j * 1.6) * 0.11], 0.006, 0.008, M(0x8a6a4e), 4); }); },
    campos(k, g, r) { surcos(g, r, 8, 0.075, (q, x, z, f) => { cil(q, 0.02, 0.012, 0.04, 5, M(0x4f8a3a), x, 0, z); bola(q, 0.032, M([0xff9a1a, 0xffc21a, 0xf0561a, 0xe8408a][f % 4]), x, 0.055, z, 0.7); }, -0.2); },
    pradera(k, g) { casaIndia(k, g, -0.34, -0.38, 0.26, 0.22, 0.18, 0.3, 0xe88a5a, true); casaIndia(k, g, 0.34, -0.38, 0.24, 0.2, 0.15, -0.35, 0x5fb0b8, false); copa(g, 0, -0.64, 0.12, 0.12, [0x4f8a3a, 0x629c46]); paseo(k, 0, 0, 0.08, 'montura', 3.1, 0.15); },
    montana(k, g) { const n = M(0xf4ede2), q = en(g, 0, -0.34); caja(q, 0.86, 0.06, 0.5, n); caja(q, 0.42, 0.22, 0.36, n, 0, 0.06, 0); arco(q, 0.16, 0.19, M(0x8a5a6a), 0, 0.06, 0.18); for (const s of [-1, 1]) { arco(q, 0.07, 0.1, M(0x8a5a6a), s * 0.145, 0.08, 0.18); cil(q, 0.022, 0.028, 0.46, 9, n, s * 0.38, 0.06, 0.19); chhatri(q, s * 0.38, 0.5, 0.19, 1, k.col); chhatri(q, s * 0.15, 0.28, 0.06, 1.5, k.col); } cil(q, 0.115, 0.115, 0.06, 14, n, 0, 0.28, 0); bulbo(q, 0.15, 0.27, n, 0, 0.33, 0); cono(q, 0.01, 0.08, 6, oro(), 0, 0.59, 0); caja(g, 0.13, 0.014, 0.24, agua(), 0, 0, 0.06); },
    barrial(k, g) { const c = [0xe8408a, 0xffb020, 0x37b8d0, 0x8a4fe0, 0x5fb84a]; for (let i = 0; i < 5; i++) { const a = Math.PI * (0.05 + i * 0.225), x = Math.cos(a) * 0.56, z = -0.12 - Math.sin(a) * 0.42; chhatri(g, x, 0, z, 3.1, i % 2 ? k.col : M(0xf4ede2)); } c.forEach((col, i) => cono(g, 0.075, 0.09, 12, M(col), -0.28 + i * 0.14, 0, -0.2 + (i % 2) * 0.09)); },
  },
  orcos: {
    nota: 'Tierra quemada: empalizadas, fogatas, costillares gigantes y un volcán. Cielo rojo y brasas que suben.',
    suelo: [0x7a5638, 0x6b4a32, 0x5c4030], costa: 0x8f7352, mar: 0x5d4a3c, cielo: 0xb8573a, sol: 0xff9a5a, fuerza: 2.5, aire: { modo: 'sube', colores: [0xff7a1f, 0xffc04a, 0xff4a1a], n: 190, tam: 0.085, brilla: true },
    bosque(k, g, r) { reparte(r, 20, 0.14, (x, z, i) => { if (i % 5 === 0) secoArbol(g, x, z, 0.34, i); else if (i % 5 < 3) { cil(g, 0.035, 0.045, 0.06, 7, M(0x5e3f26), x, 0, z); cil(g, 0.03, 0.03, 0.004, 7, M(0xb08a5a), x, 0.06, z); } else estaca(en(g, x, z, 0, 2.4), 0, 0, 0.1); }); fuego(k, g, 0, 0, -0.2, 0.045); },
    campos(k, g, r) { surcos(g, r, 6, 0.13, (q, x, z, f) => { if (r() < 0.24) fuego(k, q, x, 0, z, 0.026); else cono(q, 0.03, 0.05 + r() * 0.07, 5, M(f % 2 ? 0x3a2a20 : 0x4a3424), x, 0, z); }, 0.2); craneo(g, 0.45, 0, 0.12, 2.4, -0.4); craneo(g, -0.5, 0, 0.12, 2, 0.5); },
    pradera(k, g) { carpa(k, g, -0.36, -0.32, 1.8, 0.5); carpa(k, g, 0.36, -0.36, 1.6, -0.5); fuego(k, g, 0, 0, -0.3, 0.05); humo(k, g, 0, 0.14, -0.3, 0x5a4a42, 0.4); for (const s of [-1, 1]) craneo(g, s * 0.62, 0.0, 0.08, 1.8, -s * 0.5); paseo(k, 0, 0.0, 0.05, 'montura', 3, 0.15); },
    montana(k, g) { const o = M(0x3f322c), l = luz(0xff5a14, 1); cil(g, 0.15, 0.56, 0.5, 9, o, 0, 0, -0.24); cil(g, 0.13, 0.13, 0.012, 9, l, 0, 0.495, -0.24); for (const a of [0.5, 1.7, 3.3, 5]) barra(g, [Math.sin(a) * 0.14, 0.5, -0.24 + Math.cos(a) * 0.14], [Math.sin(a) * 0.55, 0.02, -0.24 + Math.cos(a) * 0.55], 0.022, 0.035, l, 5); humo(k, g, 0, 0.55, -0.24, 0x4a3a36, 0.7, 5); for (const [x, z] of [[-0.6, 0.2], [0.58, 0.24], [0.66, -0.5]]) roca(g, x, z, 0.09, o); },
    barrial(k, g) { // Costillar de una bestia, con su calavera.
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const h = [0.3, 0.42, 0.46, 0.4, 0.28][i], x = -0.42 + i * 0.2, z = -0.26; barra(g, [x, 0, z + s * 0.24], [x, h * 0.7, z + s * 0.22], 0.026, 0.02, M(0xe6dcc0), 6); barra(g, [x, h * 0.7, z + s * 0.22], [x, h, z + s * 0.05], 0.02, 0.006, M(0xe6dcc0), 6); } craneo(g, 0.62, 0, -0.26, 4.2, 1.35); for (const [x, z] of [[-0.62, 0.12], [0.55, 0.2]]) colmillo(g, x, 0, z, x > 0 ? 0 : Math.PI, 0.26, 0.032, 0.3); },
  },
  muertos: {
    nota: 'Todo se marchita: árboles secos, cementerios, criptas y agujas góticas. Anochece y suben almas verdes.',
    suelo: [0x5b5866, 0x4e4c5a, 0x67626f], costa: 0x78737c, mar: 0x1f4a48, cielo: 0x3f4a5c, sol: 0xa9c8ff, fuerza: 2.1, hemi: 1.1, aire: { modo: 'sube', colores: [0x6dffa8, 0xa8ffd0, 0x4ae08a], n: 170, tam: 0.12, brilla: true },
    bosque(k, g, r) { reparte(r, 13, 0.19, (x, z, i) => secoArbol(en(g, x, z, i, 2.1), 0, 0, 0.16 + (i % 3) * 0.025, i)); luces(k, g, 7, 0x6dffa8, 0.6, 0.1, 0.3, 0.018); },
    campos(k, g, r) { surcos(g, r, 5, 0.19, (q, x, z, f) => lapida(q, x, z, (r() - 0.5) * 0.5, 2, f % 2 === 0)); luces(k, g, 4, 0x6dffa8, 0.5, 0.12, 0.2, 0.016); },
    pradera(k, g) { cripta(k, g, -0.34, -0.36, 2, 0.35); cripta(k, g, 0.36, -0.38, 1.75, -0.4); secoArbol(en(g, 0.02, -0.6, 0, 2), 0, 0, 0.18, 1); secoArbol(en(g, 0.66, 0.08, 0, 1.8), 0, 0, 0.16, 2); paseo(k, 0, 0, 0.06, 'montura', 3, 0.15); },
    montana(k, g) { for (const [x, z, w, h, a] of [[0, -0.32, 0.2, 0.46, 0.34], [-0.32, -0.22, 0.13, 0.28, 0.24], [0.32, -0.22, 0.13, 0.3, 0.24], [-0.16, -0.62, 0.11, 0.24, 0.2], [0.2, -0.62, 0.11, 0.26, 0.2]]) aguja(k, g, x, z, w, h, a); for (const [x, z, i] of [[-0.6, 0.15, 0], [0.6, 0.18, 2], [-0.68, -0.3, 4]]) { cristal(g, x, z, 0.24, luz(0x3fd68a, 0.8), i); cristal(g, x + 0.05, z + 0.03, 0.16, luz(0x3fd68a, 0.8), i + 2); } },
    barrial(k, g) { const alma = luz(0x35c77e, 0.75); charco(g, -0.24, -0.24, 0.27, 0x3a3842, alma); charco(g, 0.38, -0.36, 0.17, 0x3a3842, alma); humo(k, g, -0.24, 0.03, -0.24, 0x8affc0, 0.42, 5); humo(k, g, 0.38, 0.03, -0.36, 0x8affc0, 0.3, 4); craneo(g, 0.58, 0, 0.1, 2.2, -0.5); craneo(g, -0.6, 0, 0.12, 2.4, 0.5); secoArbol(en(g, 0.08, -0.64, 0, 2.1), 0, 0, 0.17, 3); },
  },
  elfos: {
    nota: 'Bosque antiguo: árboles plateados, casas en las copas, prados en flor, lagunas y hongos de luz.',
    suelo: [0x7fb56a, 0x8fc27a, 0x6fa865], costa: 0xdfe6cf, mar: 0x3fb2d8, cielo: 0xc4ecec, sol: 0xf6ffd8, fuerza: 2.5, aire: { modo: 'flota', colores: [0x9af0ff, 0xfff3a8, 0xc8ffd8], n: 170, tam: 0.1, brilla: true },
    bosque(k, g, r) { reparte(r, 11, 0.21, (x, z, i) => { const h = 0.24 + (i % 3) * 0.08; copa(g, x, z, h, 0.15, [[0x9fd8b0, 0xb8e8c4, 0x86c89c], [0xe8d88a, 0xf4e8a8, 0xd8c26a], [0x7cc0a8, 0x96d4bc, 0x66ac94]][i % 3], 0xd8d4c4); }); luces(k, g, 6, 0x9af0ff, 0.6, 0.12, 0.35, 0.015); },
    campos(k, g, r) { surcos(g, r, 8, 0.07, (q, x, z, f) => { cil(q, 0.004, 0.006, 0.06, 4, M(0x5f9a52), x, 0, z); cono(q, 0.02, 0.075, 5, M([0xa98ae0, 0xc8a8f0, 0x8ab8f0, 0xf4f0ff][f % 4]), x, 0.045, z); }, 0.25); },
    pradera(k, g) { casaArbol(k, g, -0.32, -0.34, 2, 0.13, 0.35); casaArbol(k, g, 0.36, -0.38, 1.75, 0.1, -0.4); for (const [x, z] of [[0.64, 0.05], [-0.66, 0.05], [0.04, -0.6]]) hongo(g, x, z, 3.4); paseo(k, 0, 0, 0.06, 'montura', 3, 0.15); },
    montana(k, g) { torreElfa(k, g, 0, -0.34, 0.12, 0.52, 0.3); torreElfa(k, g, -0.32, -0.22, 0.075, 0.32, 0.2); torreElfa(k, g, 0.32, -0.24, 0.075, 0.36, 0.2); for (const s of [-1, 1]) barra(g, [0, 0.3, -0.34], [s * 0.32, 0.26, -0.23], 0.012, 0.012, M(0xeef2ee)); for (const [x, z, i] of [[-0.62, 0.08, 1], [0.62, 0.1, 3], [0.1, -0.68, 5]]) { cristal(g, x, z, 0.24, luz(0x7ae0ff, 0.45), i); cristal(g, x + 0.06, z, 0.15, luz(0x7ae0ff, 0.45), i + 2); } },
    barrial(k, g) { charco(g, 0, -0.24, 0.38, 0xb8c8a0, mat(0x4fc0d8, { roughness: 0.1, metalness: 0.1 })); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.4; hongo(g, Math.cos(a) * 0.5, -0.24 + Math.sin(a) * 0.42 * (Math.sin(a) > 0 ? 0.55 : 1), 2.6 + (i % 3) * 0.8); } for (const [x, z] of [[-0.12, -0.3], [0.14, -0.18], [0.06, -0.4]]) { cil(g, 0.05, 0.05, 0.006, 9, M(0x4f9a5a), x, 0.016, z); bola(g, 0.02, M(0xffd0e8), x, 0.032, z); } copa(g, -0.62, 0.16, 0.2, 0.12, [0xe8d88a, 0xf4e8a8], 0xd8d4c4); luces(k, g, 6, 0xfff3a8, 0.5, 0.08, 0.25, 0.014); },
  },
};
export const notaConquista = civ => PAISAJES[civ].nota;

// El caserío del frente de cada loseta: dos casas del imperio y un detalle entre ellas.
const CASERIO = {
  egipto(k, g) { casaEgipto(k, g, -0.27, 0.42, 0.3, 0.24, 0.17, 0.35, true); casaEgipto(k, g, 0.28, 0.4, 0.26, 0.22, 0.22, -0.4, false); palmera(g, 0.02, 0.36, 0.14, 2.2); },
  roma(k, g) { casaRomana(k, g, -0.27, 0.42, 0.32, 0.2, 0.16, 0.35); casaRomana(k, g, 0.28, 0.4, 0.27, 0.19, 0.2, -0.45); cipres(en(g, 0.02, 0.34, 0, 2.5), 0, 0, 0.13); },
  china(k, g) { casaChina(k, g, -0.27, 0.42, 0.26, 0.19, 0.13, 0.35, 'col'); casaChina(k, g, 0.28, 0.4, 0.23, 0.18, 0.15, -0.4); cil(g, 0.01, 0.012, 0.2, 5, M(0x6a1c16), 0.02, 0, 0.38); farol(k, g, 0.02, 0.2, 0.38, 2.6); },
  maya(k, g) { choza(k, g, -0.27, 0.42, 1.7, 0.4); choza(k, g, 0.28, 0.4, 1.55, -0.4); fuego(k, g, 0.01, 0, 0.4, 0.03); },
  india(k, g) { casaIndia(k, g, -0.27, 0.42, 0.24, 0.2, 0.17, 0.35, 0x5fb0b8, true); casaIndia(k, g, 0.28, 0.4, 0.22, 0.19, 0.15, -0.4, 0xe8b04a, false); chhatri(g, 0.01, 0, 0.36, 2.2, k.col); },
  orcos(k, g) { carpa(k, g, -0.27, 0.42, 1.5, 0.45); carpa(k, g, 0.28, 0.4, 1.4, -0.45); fuego(k, g, 0.01, 0, 0.42, 0.04); },
  muertos(k, g) { cripta(k, g, -0.27, 0.42, 1.6, 0.35); cripta(k, g, 0.28, 0.4, 1.45, -0.4); secoArbol(en(g, 0.02, 0.34, 0, 1.8), 0, 0, 0.15, 3); luces(k, g, 3, 0x6dffa8, 0.4, 0.1, 0.25, 0.016); },
  elfos(k, g) { casaArbol(k, g, -0.27, 0.4, 1.6, 0.11, 0.35); casaArbol(k, g, 0.28, 0.4, 1.45, 0.08, -0.4); hongo(g, 0.01, 0.38, 3); },
};
// Quién anda por cada loseta: por delante de las casas, por el medio y entre las casas y el paisaje.
function gentio(k, civ, terreno, n) {
  const l = caminantes(civ).map(x => x.id), quien = i => l[(n + i) % l.length];
  paseo(k, 0, 0.66, 0, quien(0), 2.7, 0.26);
  // En la montaña de los orcos el volcán llega hasta ahí.
  if (!(civ === 'orcos' && terreno === 'montana')) paseo(k, 0, 0.19, 0.08, quien(2), 2.6, 0.24);
  paseo(k, 0.01, 0.5, Math.PI / 2 + 0.1, 'gente', 2.5, 0.09);
}

function crearLoseta(civ, color, terreno, n, zonas = []) {
  const p = PAISAJES[civ], g = new THREE.Group();
  const vida = new THREE.Group();
  const k = { col: mat(color, { roughness: 0.6 }), tela: mat(color, { roughness: 0.7, side: THREE.DoubleSide }), vivos: [], gente: [] };
  if (terreno === 'desierto') {
    // En el desierto se levanta la capital: la ciudad del imperio, enorme.
    const capital = crearConstruccion(civ, 2, color);
    const sitio = claro(zonas);
    capital.position.set(sitio.x, 0, sitio.z);
    capital.scale.setScalar(Math.min(2.25, sitio.r / 0.375));
    k.vivos.push(capital.userData.animar);
    g.add(capital);
  } else {
    const q = new THREE.Group();
    p[terreno](k, q, Math.random);
    CASERIO[civ](k, q);
    gentio(k, civ, terreno, n);
    bandera(k, en(q, 0.5, 0.42, 0, 2.6), 0, 0, 0, 0.17, 0.085);
    if (zonas.length) {
      const mover = k.vivos;
      q.userData.animar = t => { for (const f of mover) f(t); };
      despejar(q, zonas);
      k.vivos = [q.userData.animar];
      k.gente = k.gente.filter(o => !zonas.some(w => Math.hypot(o.x - w.x, o.z - w.z) < w.r + 0.1));
    }
    fundir(q);
    q.traverse(o => { if (!o.isMesh) return; o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius < 0.05) o.castShadow = false; });
    g.add(q);
    for (const { x, z, rot, quien, talla, alcance } of k.gente) {
      const s = en(vida, x, z, rot, talla, -0.043 * talla);
      const mover = ponerViajero(s, civ, k.col, quien, { centro: 0, alcance });
      if (mover) k.vivos.push(mover);
    }
  }
  g.add(vida);
  g.userData.animar = t => { for (const f of k.vivos) f(t); };
  return g;
}

let texMota = null;
function texturaMota() {
  if (texMota) return texMota;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, '#fff'); g.addColorStop(0.45, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return (texMota = new THREE.CanvasTexture(c));
}

// Lo que flota en el aire: arena, pétalos, brasas, almas...
function crearAire({ modo, colores, n, tam, brilla }) {
  const pos = new Float32Array(n * 3), tinte = new Float32Array(n * 3), c = new THREE.Color(), L = 6, H = 4;
  const base = Array.from({ length: n }, (_, i) => { c.set(colores[i % colores.length]).toArray(tinte, i * 3); return [(Math.random() * 2 - 1) * L, Math.random(), (Math.random() * 2 - 1) * L, Math.random() * TAU, 0.6 + Math.random() * 0.8]; });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(tinte, 3));
  const m = new THREE.PointsMaterial({ size: tam, map: texturaMota(), vertexColors: true, transparent: true, opacity: 0, depthWrite: false, ...(brilla ? { blending: THREE.AdditiveBlending } : {}) });
  const p = new THREE.Points(geo, m);
  p.frustumCulled = false;
  const vuelta = v => ((((v + L) % (2 * L)) + 2 * L) % (2 * L)) - L;
  p.userData.mover = t => {
    base.forEach(([x, y, z, f, v], i) => {
      let X = x, Y = y, Z = z;
      if (modo === 'viento') { X = vuelta(x + t * 1.7 * v); Y = 0.25 + y * 1.5 + Math.sin(t * 1.4 + f) * 0.12; Z = z + Math.sin(t * 0.7 + f) * 0.3; }
      else if (modo === 'cae') { const u = (y + t * 0.09 * v) % 1; Y = 0.15 + (1 - u) * H; X = x + Math.sin(t * 1.1 + f) * 0.35 + u * 0.8; Z = z + Math.cos(t * 0.9 + f) * 0.3; }
      else if (modo === 'sube') { const u = (y + t * 0.11 * v) % 1; Y = 0.2 + u * 3; X = x + Math.sin(t * 1.3 + f + u * 4) * 0.22; Z = z + Math.cos(t * 1.1 + f + u * 3) * 0.22; }
      else { X = x + Math.sin(t * 0.4 * v + f) * 0.7; Y = 0.35 + y * 1.5 + Math.sin(t * 0.9 + f) * 0.2; Z = z + Math.cos(t * 0.33 * v + f) * 0.7; }
      pos[i * 3] = X; pos[i * 3 + 1] = Y; pos[i * 3 + 2] = Z;
    });
    geo.attributes.position.needsUpdate = true;
  };
  return p;
}

export class Conquista {
  constructor(mundo) {
    this.m = mundo;
    this.activa = null;
  }

  // Deja todo encargado; las piezas se van armando de a una por cuadro mientras la cámara se acerca.
  preparar(e, civ) {
    this.quitar();
    const m = this.m, dueno = e.ganador, color = colorDe(e.jugadores[dueno]), p = PAISAJES[civ];
    const yo = (this.activa = { e, civ, dueno, p, pasos: [], cola: [], t: 0, aire: null, tonos: null, mezcla: 0, corre: false, giros: [] });
    // Cada encargo se arma una sola vez: por turno en la cola o en el momento en que hace falta.
    const encargo = crear => { let obj = null; const dar = () => obj || (obj = crear()); yo.cola.push(dar); return dar; };
    yo.losetas = e.casillas.map((c, n) => ({ c, dar: encargo(() => crearLoseta(civ, color, c.terreno, n, m.zonasDe(c, false))) }));
    yo.edificios = e.vertices.filter(v => v.edificio && v.edificio.dueno !== dueno).map(v => ({ v, dar: encargo(() => crearConstruccion(civ, v.edificio.nivel, color)) }));
    yo.caminos = e.aristas.filter(a => a.dueno !== null && a.dueno !== dueno).map(a => ({ a, dar: encargo(() => crearCaminoNuevo(civ, color)) }));
    yo.puertos = e.puertos.map((q, i) => ({ q, i, dar: encargo(() => {
      if (!e.jugadores[dueno].puerto) return crearPuerto(q.tipo, m.alcanceMar(e, q), { civ, color });
      const g = crearPuerto(q.tipo, m.alcanceMar(e, q)), v = [q.a, q.b].map(id => e.vertices[id]).find(v => v.edificio);
      g.userData.vestir({ civ, color, nivel: v ? v.edificio.nivel : 1 });
      return g;
    }) }));
    // El mismo estado con todo a nombre de quien ganó, para unir los caminos entre sí.
    yo.todo = { ...e, aristas: e.aristas.map(a => (a.dueno === null ? a : { ...a, dueno })) };
  }

  // Arranca la ola desde (x, z). alCaer(n) avisa cada loseta que cae.
  lanzar(x, z, alCaer) {
    const yo = this.activa, m = this.m;
    if (!yo || yo.corre) return;
    yo.corre = true;
    const { e } = yo, lejos = o => Math.hypot(o.x - x, o.z - z);
    const paso = (cuando, hacer) => yo.pasos.push({ cuando, hacer });
    // El aura marcaba lo de cada uno: ahora todo es de uno solo.
    m.auras.visible = false;
    // La vista simple prende y apaga adornos y carteles viejos: acá ya no cuentan.
    m.adornos = [];
    m.carteles = [];
    yo.losetas.forEach(({ c, dar }, n) => {
      const g = m.casillas.get(c.id), eje = new THREE.Vector3(c.z - z, 0, x - c.x);
      if (eje.lengthSq() < 0.01) eje.set(1, 0, 0);
      eje.normalize();
      paso(0.25 + lejos(c) * OLA, seco => {
        const nueva = dar();
        const giro = { g, eje, u: 0, cambio: false, cambiar: () => { giro.cambio = true; this.vestir(g, c, nueva, n); }, alFin: () => { if (seco) return; m.polvo(c.x, c.z, 1.5); if (alCaer) alCaer(n); } };
        yo.giros.push(giro);
        if (seco) this.girar(giro, 9);
      });
    });
    const cambio = (obj, viejo, donde, escala, extra) => {
      if (viejo) m.sacarPieza(viejo);
      obj.position.set(donde.x, ALTO, donde.z);
      obj.scale.setScalar(escala);
      if (extra) extra(obj);
      obj.userData.dueno = yo.dueno;
      m.piezas.add(obj);
      if (obj.userData.animar) m.vivos.push(obj.userData.animar);
    };
    // Lo de los rivales se hunde y, donde estaba, cae lo del ganador.
    const reemplazo = (cuando, viejo, dar, donde, escala, guardar, extra) => {
      paso(cuando, seco => { if (seco || !viejo) return; m.animar(0.4, k => { if (this.activa !== yo) return; viejo.position.y = ALTO - k * k * 0.55; viejo.rotation.z = Math.sin(k * 30) * 0.05 * (1 - k); }); });
      paso(cuando + 0.5, seco => { const obj = dar(); cambio(obj, viejo, donde, escala, extra); guardar(obj); if (!seco) m.caer(obj, escala, 1.7); });
    };
    for (const { v, dar } of yo.edificios) {
      const u = m.edificios.get(v.id);
      reemplazo(0.55 + lejos(v) * OLA, u && u.obj, dar, v, m.talla(v.edificio.nivel), obj => m.edificios.set(v.id, { clave: yo.dueno + ':' + v.edificio.nivel, obj }));
    }
    const nivel = id => (e.vertices[id].edificio ? e.vertices[id].edificio.nivel : 0);
    for (const { a, dar } of yo.caminos) {
      const va = e.vertices[a.a], vb = e.vertices[a.b], medio = { x: (va.x + vb.x) / 2, z: (va.z + vb.z) / 2 };
      reemplazo(0.6 + lejos(medio) * OLA, m.caminos.get(a.id), dar, medio, 1, obj => m.caminos.set(a.id, obj), obj => { obj.rotation.y = -Math.atan2(vb.z - va.z, vb.x - va.x); obj.userData.recortar(nivel(a.a), nivel(a.b), m.grande ? PUNTA_GRANDE : undefined); m.ponerPuertas(obj, a, e, colorDe(e.jugadores[yo.dueno]), false); });
    }
    for (const v of e.vertices) paso(1.35 + lejos(v) * OLA, seco => m.empalmar(yo.todo, v, !seco));
    for (const { q, i, dar } of yo.puertos) paso(0.8 + lejos(q) * OLA, seco => {
      const viejo = m.puertos[i], nuevo = dar();
      nuevo.userData.puerto = i;
      nuevo.position.copy(viejo.position);
      nuevo.rotation.copy(viejo.rotation);
      nuevo.scale.z = viejo.scale.z;
      m.vivos = m.vivos.filter(f => f !== viejo.userData.animar);
      viejo.visible = false;
      m.tablero.add(nuevo);
      m.puertos[i] = nuevo;
      if (nuevo.userData.animar) m.vivos.push(nuevo.userData.animar);
      if (!seco) m.animar(0.5, k => { if (this.activa === yo) nuevo.scale.y = Math.max(0.01, suave(k)); });
    });
    // Los bandidos huyen: su cerco se hunde.
    m.cortarMudanza();
    const b = m.barbaros;
    if (b) paso(0.15 + lejos(b.position) * OLA, seco => { if (seco) { b.visible = false; return; } m.animar(0.45, k => { if (this.activa !== yo) return; b.position.y = ALTO - k * 0.9; if (k >= 1) b.visible = false; }); });
    yo.aire = crearAire(yo.p.aire);
    m.escena.add(yo.aire);
    yo.pasos.sort((p, q) => p.cuando - q.cuando);
    yo.dura = yo.pasos[yo.pasos.length - 1].cuando + 1.1;
    const tomar = c => c.clone();
    const mar = m.mar.material, playa = m.playa, hacia = c => new THREE.Color(c);
    yo.tonos = [
      [m.escena.background, tomar(m.escena.background), hacia(yo.p.cielo)], [m.escena.fog.color, tomar(m.escena.fog.color), hacia(yo.p.cielo)],
      [mar.color, tomar(mar.color), hacia(yo.p.mar)], [m.sol.color, tomar(m.sol.color), hacia(yo.p.sol)],
      ...(playa ? [[playa.color, tomar(playa.color), hacia(yo.p.costa)]] : []),
    ];
    yo.luz = [m.sol.intensity, m.hemi.intensity];
  }

  // La loseta que ya dio media vuelta: se guarda lo viejo y aparece lo del ganador.
  vestir(g, c, nueva, n) {
    const m = this.m, { p } = this.activa;
    for (const h of g.children) { if (h.userData.animar) m.vivos = m.vivos.filter(f => f !== h.userData.animar); if (!h.userData.piso) h.visible = false; }
    const tapa = g.children.find(h => h.userData.piso === 'tapa');
    tapa.material.color.set(p.suelo[n % p.suelo.length]);
    nueva.position.y = ALTO;
    g.add(nueva);
    m.vivos.push(nueva.userData.animar);
  }

  girar(o, dt) {
    const antes = o.u;
    o.u = Math.min(1, o.u + dt / GIRO);
    if (!o.cambio && o.u >= 0.5) o.cambiar();
    // Media vuelta de ida con lo viejo, media vuelta de llegada con lo nuevo; al caer, un rebote corto.
    const k = Math.min(1, o.u / 0.82), a = suave(k) * Math.PI, r = Math.max(0, (o.u - 0.82) / 0.18);
    o.g.quaternion.setFromAxisAngle(o.eje, k >= 1 ? 0 : o.cambio ? a - Math.PI : a);
    o.g.position.y = Math.sin(k * Math.PI) * 1.5 + (r ? Math.sin(r * Math.PI) * 0.07 : 0);
    if (antes < 0.82 && o.u >= 0.82) o.alFin();
  }

  cuadro(t, dt) {
    const yo = this.activa;
    if (!yo) return;
    // Un encargo por cuadro (dos si fue liviano), para no trabar la cámara.
    const t0 = performance.now();
    while (yo.cola.length && performance.now() - t0 < 5) yo.cola.shift()();
    if (!yo.corre) return;
    yo.t += dt;
    while (yo.pasos.length && yo.pasos[0].cuando <= yo.t) yo.pasos.shift().hacer(false);
    for (const o of yo.giros) this.girar(o, dt);
    yo.giros = yo.giros.filter(o => o.u < 1);
    this.ambiente(Math.min(1, yo.t / 3));
    yo.aire.material.opacity = Math.min(1, Math.max(0, (yo.t - 0.8) / 2.5)) * 0.9;
    yo.aire.userData.mover(t);
  }

  ambiente(k) {
    const yo = this.activa, m = this.m, s = suave(k);
    if (yo.mezcla === k) return;
    yo.mezcla = k;
    for (const [c, a, b] of yo.tonos) c.lerpColors(a, b, s);
    m.sol.intensity = yo.luz[0] + (yo.p.fuerza - yo.luz[0]) * s;
    m.hemi.intensity = yo.luz[1] + ((yo.p.hemi || 1.15) - yo.luz[1]) * s;
  }

  // Si se saltea la secuencia, la isla queda conquistada de una vez.
  terminar() {
    const yo = this.activa;
    if (!yo || !yo.corre) return;
    while (yo.pasos.length) yo.pasos.shift().hacer(true);
    for (const o of yo.giros) this.girar(o, 9);
    yo.giros = [];
    yo.t = Math.max(yo.t, yo.dura);
    this.ambiente(1);
  }

  // Vuelve el mar, el cielo y la luz de siempre. Las piezas las saca quien rearma el tablero.
  quitar() {
    const yo = this.activa;
    if (!yo) return;
    this.activa = null;
    if (yo.tonos) {
      for (const [c, a] of yo.tonos) c.copy(a);
      [this.m.sol.intensity, this.m.hemi.intensity] = yo.luz;
    }
    if (yo.aire) { this.m.escena.remove(yo.aire); yo.aire.geometry.dispose(); yo.aire.material.dispose(); }
    this.m.auras.visible = true;
  }
}
