// Caminos rediseñados: cada imperio con su calzada, sus bordes y su cruce.
// Son los que usa la partida; los anteriores quedan en piezas.js y se comparan en Assets.
// Van a lo largo de x y miden 0,6 como los actuales. El centro queda libre para el viajero, que camina a 0,043 de alto.

import * as THREE from 'three';
import { M, poner, caja, cil, cono, cupula, piramide } from './modelos.js';
import { ponerViajero } from './piezas.js';
import {
  mat, luz, oro, agua, en, talud, bola, torno, barra, suelto, fundir, fuego, humo, luces, bandera, farol,
  palmera, cipres, copa, bambu, secoArbol, lapida, obelisco, estela, techoChino, craneo, colmillo, estaca, hongo,
} from './construcciones.js';

const TAU = Math.PI * 2;
const LADOS = [-1, 1];
// Reparte cosas a lo largo de un tramo, con el paso más parecido al pedido.
function alLargo(x0, x1, paso, fn) {
  const n = Math.max(1, Math.round((x1 - x0) / paso)), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) fn(x0 + (i + 0.5) * w, i, w);
}
// Bolita de pocas caras, para lo que se repite mucho.
const perla = (g, r, m, x, y, z, sy = 1) => { const o = poner(g, new THREE.IcosahedronGeometry(r, 0), m, x, y, z); o.scale.y = sy; return o; };
const tira = (g, x0, x1, h, d, m, y, z) => caja(g, x1 - x0, h, d, m, (x0 + x1) / 2, y, z);

// ---------- Egipto: avenida de esfinges

const ARENA = 0xe2c78f, ADOBE = 0xcfa96a, CALIZA = 0xf0e2bd;
function esfinge(k, g, x, z, rot, s) {
  const q = en(g, x, z, rot, s);
  caja(q, 0.034, 0.02, 0.09, M(ADOBE)); caja(q, 0.024, 0.02, 0.05, M(CALIZA), 0, 0.02, -0.014);
  for (const a of LADOS) caja(q, 0.008, 0.009, 0.036, M(CALIZA), a * 0.008, 0.02, 0.022);
  talud(q, 0.034, 0.018, 0.018, 0.018, 0.03, k.col, 0, 0.034, 0.01); caja(q, 0.016, 0.019, 0.012, M(CALIZA), 0, 0.04, 0.016);
}
const egipto = {
  piso(k, g, a, b) {
    talud(g, b - a, 0.225, b - a, 0.2, 0.03, M(ADOBE), (a + b) / 2);
    alLargo(a, b, 0.1, (x, i, w) => { for (const s of LADOS) caja(g, w - 0.007, 0.013, 0.05, M([CALIZA, 0xe6d3a2, 0xf6ecd0][(i + (s > 0 ? 1 : 0)) % 3]), x, 0.03, s * 0.041); caja(g, w - 0.007, 0.0135, 0.022, M(i % 2 ? 0x2f7fa0 : 0xd9a441), x, 0.03, 0); });
  },
  borde(k, g, a, b) { for (const s of LADOS) { tira(g, a, b, 0.032, 0.026, k.col, 0.026, s * 0.086); alLargo(a, b, 0.05, (x, i, w) => { if (i % 2 === 0) caja(g, w * 0.8, 0.009, 0.028, M(ARENA), x, 0.058, s * 0.086); }); } },
  adorno(k, g) {
    for (const x of [-0.2, 0.2]) for (const s of LADOS) esfinge(k, g, x, s * 0.135, s > 0 ? Math.PI : 0, 0.95);
    obelisco(g, 0, -0.127, 0.15); palmera(g, 0.02, 0.135, 0.13, 0.85);
    for (const x of [-0.09, 0.1]) { torno(g, [[0.012, 0], [0.006, 0.02], [0.007, 0.045], [0.017, 0.058], [0.014, 0.06]], oro(), x, 0, -0.127, 8); fuego(k, g, x, 0.058, -0.127, 0.011); }
  },
  centro(k, g) { cil(g, 0.13, 0.142, 0.045, 24, M(ADOBE)); cil(g, 0.118, 0.118, 0.05, 24, k.col); cil(g, 0.1, 0.1, 0.053, 24, M(CALIZA)); for (let i = 0; i < 12; i++) barra(g, [Math.cos(i * 0.524) * 0.04, 0.053, Math.sin(i * 0.524) * 0.04], [Math.cos(i * 0.524) * 0.09, 0.053, Math.sin(i * 0.524) * 0.09], 0.005, 0.002, oro(), 4); cupula(g, 0.03, oro(), 0, 0.05, 0, 0.35); },
};

// ---------- Roma: vía empedrada con acueducto

const MARMOL = 0xf4efe4;
const roma = {
  piso(k, g, a, b) {
    tira(g, a, b, 0.032, 0.2, M(0x8d8577), 0, 0);
    // Losas de basalto irregulares, encajadas como panal.
    alLargo(a, b, 0.05, (x, i, w) => { for (let j = 0; j < 3; j++) { const o = cil(g, w * 0.6, w * 0.62, 0.01 + ((i * 3 + j * 5) % 3) * 0.0012, 6, M([0x6f6b66, 0x827d76, 0x5f5c59, 0x918b82][(i * 3 + j * 2) % 4]), x, 0.032, (j - 1) * 0.052 + (i % 2 ? 0.013 : -0.013)); o.rotation.y = 0.5 + ((i * 5 + j) % 4) * 0.12; } });
  },
  borde(k, g, a, b) { for (const s of LADOS) { tira(g, a, b, 0.05, 0.024, k.col, 0, s * 0.092); alLargo(a, b, 0.1, x => caja(g, 0.03, 0.057, 0.03, M(MARMOL), x, 0, s * 0.092)); } },
  adorno(k, g) {
    // Acueducto con agua corriendo.
    const todo = g; g = en(todo, 0, 0);
    const z = -0.135, n = 5, w = 0.112;
    for (let i = 0; i <= n; i++) { const x = (i - n / 2) * w; caja(g, 0.024, 0.095, 0.03, M(0xe3d5b8), x, 0, z); caja(g, 0.03, 0.008, 0.036, M(MARMOL), x, 0.074, z); }
    for (let i = 0; i < n; i++) poner(g, new THREE.TorusGeometry(0.047, 0.01, 5, 12, Math.PI), M(0xd6c4a0), (i - (n - 1) / 2) * w, 0.082, z).scale.z = 1.35;
    caja(g, 0.59, 0.014, 0.034, M(0xe3d5b8), 0, 0.132, z); for (const s of LADOS) caja(g, 0.59, 0.013, 0.007, M(MARMOL), 0, 0.146, z + s * 0.0135); caja(g, 0.592, 0.007, 0.036, k.col, 0, 0.126, z); caja(g, 0.588, 0.007, 0.02, agua(), 0, 0.146, z);
    const brillos = Array.from({ length: 5 }, () => { const s = suelto(g); caja(s, 0.03, 0.002, 0.008, M(0xe8f8ff)); return s; });
    k.vivos.push(t => brillos.forEach((s, i) => { const u = (t * 0.12 + i / 5) % 1; s.position.set((u - 0.5) * 0.54, 0.153, z + Math.sin(i * 4 + t) * 0.005); }));
    g = todo;
    // Miliario, cipreses y estandarte.
    cil(g, 0.016, 0.018, 0.07, 10, M(MARMOL), 0, 0, 0.13); cil(g, 0.0185, 0.0185, 0.011, 10, k.col, 0, 0.045, 0.13); cupula(g, 0.016, M(MARMOL), 0, 0.07, 0.13, 0.5);
    for (const x of [-0.22, 0.22]) cipres(g, x, 0.132, 0.12);
    const e = en(g, 0.11, 0.13); cil(e, 0.003, 0.003, 0.14, 5, M(0x7a5a36)); caja(e, 0.04, 0.045, 0.004, k.col, 0, 0.078, 0.003); caja(e, 0.05, 0.005, 0.006, oro(), 0, 0.123, 0); bola(e, 0.007, oro(), 0, 0.147, 0); for (const s of LADOS) barra(e, [0, 0.147, 0], [s * 0.026, 0.162, 0], 0.006, 0.001, oro(), 4);
    for (let i = 0; i < 3; i++) torno(g, [[0.004, 0], [0.012, 0.016], [0.006, 0.032], [0.008, 0.037]], M(0xb5623a), -0.12 + i * 0.022, 0, 0.128 + (i % 2) * 0.012, 7);
  },
  centro(k, g) { cil(g, 0.13, 0.14, 0.05, 24, k.col); cil(g, 0.112, 0.112, 0.053, 24, M(MARMOL)); for (let i = 0; i < 8; i++) { const o = caja(g, 0.012, 0.055, 0.08, M(0xa8432e), Math.sin(i * 0.785) * 0.066, 0, Math.cos(i * 0.785) * 0.066); o.rotation.y = i * 0.785; } cil(g, 0.036, 0.04, 0.062, 16, M(MARMOL)); cil(g, 0.029, 0.029, 0.064, 14, agua()); },
};

// ---------- China: camino sobre la muralla

const LADRILLO = 0x9a968c, LACA = 0xb3261e;
const china = {
  piso(k, g, a, b) {
    talud(g, b - a, 0.236, b - a, 0.2, 0.032, M(LADRILLO), (a + b) / 2);
    alLargo(a, b, 0.05, (x, i, w) => { for (let j = 0; j < 3; j++) caja(g, w - 0.005, 0.011, 0.046, M([0xc9c3b4, 0xb7b1a2, 0xd6d0c0][(i + j * 2) % 3]), x + (j % 2 ? w * 0.18 : 0), 0.032, (j - 1) * 0.05); });
  },
  borde(k, g, a, b) { for (const s of LADOS) { tira(g, a, b, 0.052, 0.02, M(0x858177), 0, s * 0.093); tira(g, a, b, 0.012, 0.026, k.col, 0.05, s * 0.093); alLargo(a, b, 0.05, (x, i, w) => { caja(g, w * 0.56, 0.02, 0.02, M(LADRILLO), x, 0.062, s * 0.093); caja(g, w * 0.66, 0.006, 0.026, k.col, x, 0.082, s * 0.093); }); } },
  adorno(k, g) {
    // Portal de laca roja con dos techos curvos; el viajero pasa por debajo.
    for (const s of LADOS) { cil(g, 0.011, 0.012, 0.2, 9, M(LACA), 0, 0, s * 0.096); cil(g, 0.016, 0.018, 0.055, 9, M(0xd8d2c2), 0, 0, s * 0.096); }
    const p = en(g, 0, 0, Math.PI / 2);
    caja(p, 0.25, 0.018, 0.016, M(LACA), 0, 0.172, 0); caja(p, 0.23, 0.02, 0.012, k.col, 0, 0.191, 0); caja(p, 0.05, 0.026, 0.018, oro(), 0, 0.188, 0);
    techoChino(p, 0.29, 0.08, 0.036, k.col, 0, 0.21, 0, false); techoChino(p, 0.15, 0.06, 0.032, M(0x39505c), 0, 0.243, 0, false);
    for (const x of [-0.022, 0.022]) for (const s of LADOS) farol(k, g, x, 0.172, s * 0.066, 0.75);
    for (const [x, s] of [[-0.19, 1], [0.19, -1]]) { const z = s * 0.128; cil(g, 0.004, 0.005, 0.13, 6, M(LACA), x, 0, z); caja(g, 0.006, 0.005, 0.04, M(LACA), x, 0.126, z); farol(k, g, x, 0.126, z + s * 0.014, 1); }
    bambu(g, 0.2, 0.135, 5); bambu(g, -0.21, -0.135, 5); for (const x of [-0.11, 0.1]) bola(g, 0.014, M(0x8d8a84), x, 0.006, x > 0 ? 0.13 : -0.13, 0.8);
  },
  centro(k, g) { cil(g, 0.13, 0.142, 0.048, 8, M(LADRILLO)); cil(g, 0.124, 0.124, 0.052, 8, k.col); cil(g, 0.105, 0.105, 0.055, 8, M(0xd6d0c0)); poner(g, new THREE.TorusGeometry(0.055, 0.006, 5, 24).rotateX(Math.PI / 2), M(LACA), 0, 0.056, 0); for (let i = 0; i < 6; i++) bola(g, 0.014, i % 2 ? oro() : k.col, Math.cos(i * 1.047) * 0.03, 0.056, Math.sin(i * 1.047) * 0.03, 0.35); },
};

// ---------- Mayas: sacbé blanco entre serpientes emplumadas

const JADE = 0x2fa37a, PIEDRA = 0xb9b39a;
function mataMaiz(g, x, z, h) { barra(g, [x, 0, z], [x, h, z], 0.0035, 0.002, M(0x5f9a3a), 4); for (let i = 0; i < 4; i++) { const a = i * 1.9 + x * 9; barra(g, [x, h * (0.25 + i * 0.16), z], [x + Math.cos(a) * 0.026, h * (0.35 + i * 0.16), z + Math.sin(a) * 0.026], 0.0045, 0.0008, M(0x6fae44), 4); } bola(g, 0.0065, M(0xf2c23a), x + 0.006, h * 0.62, z + 0.004, 1.8); }
const maya = {
  piso(k, g, a, b) {
    tira(g, a, b, 0.016, 0.245, M(0x8c8a70), 0, 0); tira(g, a, b, 0.033, 0.21, M(PIEDRA), 0, 0);
    alLargo(a, b, 0.075, (x, i, w) => { caja(g, w - 0.004, 0.011, 0.15, M(i % 2 ? 0xf3efe0 : 0xe8e2cd), x, 0.032, 0); if (i % 3 === 1) caja(g, 0.016, 0.0118, 0.016, M(JADE), x, 0.032, 0).rotation.y = Math.PI / 4; });
  },
  borde(k, g, a, b) { for (const s of LADOS) { tira(g, a, b, 0.018, 0.03, k.col, 0.03, s * 0.092); alLargo(a, b, 0.05, (x, i, w) => { caja(g, w * 0.7, 0.014, 0.026, M(PIEDRA), x, 0.048, s * 0.092); caja(g, w * 0.36, 0.012, 0.024, k.col, x, 0.062, s * 0.092); }); } },
  adorno(k, g) {
    // En cada borde, una serpiente de piedra con la cabeza en puntas opuestas.
    for (const s of LADOS) {
      const q = en(g, 0, s * 0.092, s > 0 ? 0 : Math.PI), y = i => 0.068 + Math.max(0, Math.sin(i * 0.9)) * 0.018;
      for (let i = 0; i < 13; i++) { barra(q, [-0.27 + i * 0.038, y(i), 0], [-0.232 + i * 0.038, y(i + 1), 0], 0.011, 0.011, i % 3 ? k.col : M(JADE), 7); if (i % 2) barra(q, [-0.25 + i * 0.038, y(i) + 0.008, 0], [-0.265 + i * 0.038, y(i) + 0.03, 0], 0.005, 0.001, M(i % 4 === 1 ? JADE : 0xd23a2a), 4); }
      const c = en(q, 0.245, 0, 0, 1, 0.08); talud(c, 0.045, 0.036, 0.034, 0.026, 0.022, k.col, 0.005, 0.004, 0); caja(c, 0.044, 0.009, 0.03, k.col, 0.006, -0.018, 0); caja(c, 0.03, 0.014, 0.022, M(0x8a1f1a), 0.004, -0.009, 0);
      for (const b of LADOS) { bola(c, 0.006, oro(), 0.008, 0.02, b * 0.016); cono(c, 0.003, 0.012, 4, M(MARMOL), 0.022, -0.01, b * 0.011); }
      for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; barra(c, [-0.014, 0.004, 0], [-0.03, 0.012 + Math.sin(a) * 0.046, Math.cos(a) * 0.044], 0.006, 0.002, M([JADE, 0xd23a2a, 0xf2b63a][i % 3]), 4); }
    }
    estela(g, 0.05, -0.142, 0.1); for (const [x, z, h] of [[-0.05, -0.145, 0.1], [-0.09, -0.14, 0.12], [-0.13, -0.146, 0.09], [0.13, 0.145, 0.11], [0.17, 0.14, 0.09]]) mataMaiz(g, x, z, h);
    torno(g, [[0.014, 0], [0.009, 0.015], [0.021, 0.036], [0.018, 0.04]], M(PIEDRA), 0, 0, 0.142, 8); fuego(k, g, 0, 0.038, 0.142, 0.013); humo(k, g, 0, 0.07, 0.142, 0xe8e4dc, 0.12, 2);
    for (const [x, z] of [[-0.12, 0.145], [-0.2, 0.14], [0.14, -0.142], [0.22, -0.14]]) for (let i = 0; i < 5; i++) barra(g, [x, 0, z], [x + Math.cos(i * 1.26) * 0.03, 0.026, z + Math.sin(i * 1.26) * 0.022], 0.006, 0.001, M(i % 2 ? 0x3f8a3a : 0x57a548), 4);
  },
  centro(k, g) { for (const [w, y, m] of [[0.24, 0, M(PIEDRA)], [0.21, 0.018, k.col], [0.18, 0.036, M(0xf3efe0)]]) { const o = cil(g, w * 0.55, w * 0.57, 0.02, 8, m, 0, y, 0); o.rotation.y = 0.39; } poner(g, new THREE.TorusGeometry(0.06, 0.008, 5, 20).rotateX(Math.PI / 2), M(JADE), 0, 0.056, 0); for (let i = 0; i < 8; i++) piramide(g, 0.011, 0.01, k.col, Math.cos(i * 0.785) * 0.08, 0.055, Math.sin(i * 0.785) * 0.08); cil(g, 0.026, 0.028, 0.064, 8, M(PIEDRA)); cil(g, 0.015, 0.015, 0.067, 8, oro()); },
};

// ---------- India: alfombra, guirnaldas y portal

const FLOR = [0xff9a1f, 0xffc62e, 0xff6a2a];
const india = {
  piso(k, g, a, b) {
    tira(g, a, b, 0.035, 0.205, M(0xd9b48a), 0, 0);
    alLargo(a, b, 0.075, (x, i, w) => { for (const s of LADOS) { caja(g, w - 0.004, 0.006, 0.036, M(i % 2 ? 0xf6f0e4 : 0xeadfcb), x, 0.035, s * 0.06); caja(g, 0.013, 0.0068, 0.013, M(0x2f8f8a), x, 0.035, s * 0.06).rotation.y = Math.PI / 4; } });
    tira(g, a, b, 0.0075, 0.078, k.col, 0.035, 0); for (const s of LADOS) tira(g, a, b, 0.0082, 0.005, oro(), 0.035, s * 0.034);
    alLargo(a, b, 0.1, x => { caja(g, 0.024, 0.0084, 0.024, oro(), x, 0.035, 0).rotation.y = Math.PI / 4; caja(g, 0.013, 0.009, 0.013, M(0xb3202a), x, 0.035, 0).rotation.y = Math.PI / 4; });
  },
  borde(k, g, a, b) { for (const s of LADOS) { tira(g, a, b, 0.052, 0.018, k.col, 0, s * 0.094); tira(g, a, b, 0.007, 0.024, M(0xf6f0e4), 0.052, s * 0.094); } },
  adorno(k, g) {
    const px = [-0.28, -0.14, 0, 0.14, 0.28];
    for (const s of LADOS) {
      const z = s * 0.097;
      px.forEach((x, i) => { if (!x) return; cil(g, 0.009, 0.011, 0.1, 8, M(0xf6f0e4), x, 0, z); cil(g, 0.0125, 0.0125, 0.008, 8, k.col, x, 0.094, z); cupula(g, 0.0125, i % 2 ? oro() : k.col, x, 0.102, z, 1.2); cono(g, 0.003, 0.012, 5, oro(), x, 0.114, z); });
      for (let i = 0; i < 4; i++) for (let j = 1; j < 8; j++) { const u = j / 8; perla(g, 0.008, M(FLOR[j % 3]), px[i] + u * 0.14, 0.096 - Math.sin(u * Math.PI) * 0.028, z); }
      // Pilares del portal.
      cil(g, 0.013, 0.016, 0.185, 10, M(0xf6f0e4), 0, 0, z); for (const y of [0.06, 0.13]) cil(g, 0.0165, 0.0165, 0.01, 10, k.col, 0, y, z); cupula(g, 0.024, k.col, 0, 0.21, z, 1.15); cono(g, 0.004, 0.022, 5, oro(), 0, 0.234, z);
    }
    const p = en(g, 0, 0, Math.PI / 2); caja(p, 0.24, 0.026, 0.026, M(0xf6f0e4), 0, 0.184, 0); caja(p, 0.22, 0.01, 0.029, k.col, 0, 0.192, 0); cupula(p, 0.04, oro(), 0, 0.21, 0, 1.1); cono(p, 0.005, 0.03, 5, oro(), 0, 0.25, 0); for (let i = 0; i < 9; i++) poner(p, new THREE.TorusGeometry(0.0095, 0.0035, 4, 8, Math.PI), M(0xf6f0e4), -0.076 + i * 0.019, 0.178, 0).rotation.z = Math.PI;
    for (let i = 0; i < 5; i++) { const s = suelto(p, -0.06 + i * 0.03, 0.182, 0); for (let j = 0; j < 3; j++) perla(s, 0.006, M(FLOR[(i + j) % 3]), 0, -0.008 - j * 0.009, 0); fundir(s); k.vivos.push(t => { s.rotation.x = Math.sin(t * 1.8 + i) * 0.25; }); }
    // Lámparas de aceite y flores al pie.
    for (const [x, z] of [[-0.21, 0.13], [0.07, 0.13], [0.21, -0.13], [-0.07, -0.13]]) { torno(g, [[0.006, 0], [0.015, 0.01], [0.012, 0.012]], M(0xb5623a), x, 0, z, 8); fuego(k, g, x, 0.01, z, 0.0065); }
    for (let i = 0; i < 14; i++) perla(g, 0.009, M([...FLOR, 0xe0407a][i % 4]), -0.26 + i * 0.04, 0.004, (i % 2 ? 1 : -1) * (0.125 + (i % 3) * 0.008), 0.6);
  },
  centro(k, g) { cil(g, 0.13, 0.14, 0.047, 24, k.col); cil(g, 0.116, 0.116, 0.051, 24, M(0xf6f0e4)); for (const [n, r, w, m, y] of [[12, 0.082, 0.02, M(FLOR[0]), 0.05], [8, 0.052, 0.017, M(0xe0407a), 0.053], [6, 0.028, 0.013, oro(), 0.056]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, o = bola(g, w, m, Math.cos(a) * r, y, Math.sin(a) * r, 0.22); o.rotation.y = -a; o.scale.x = 1.35; } bola(g, 0.015, k.col, 0, 0.06, 0, 0.6); },
};

// ---------- Orcos: troncos, colmillos y calaveras

const TRONCO = 0x5a3c24, HUESO = 0xe8dcc0, HIERRO = 0x4a4a50;
const orcos = {
  piso(k, g, a, b) {
    tira(g, a, b, 0.018, 0.225, M(0x4b3828), 0, 0);
    alLargo(a, b, 0.036, (x, i) => { const o = cil(g, 0.0165, 0.0175, 0.2 + ((i * 5) % 4) * 0.014, 7, M([0x6b4a2c, TRONCO, 0x7a5634, 0x4d3320][(i * 3) % 4]), 0, 0, 0); o.position.set(x, 0.0255 + (i % 3) * 0.0008, ((i * 7) % 3 - 1) * 0.004); o.rotation.set(Math.PI / 2, 0, ((i * 5) % 3 - 1) * 0.05); });
  },
  borde(k, g, a, b) { for (const s of LADOS) { tira(g, a, b, 0.02, 0.022, k.col, 0.036, s * 0.09); alLargo(a, b, 0.075, (x, i) => { caja(g, 0.014, 0.024, 0.027, M(HIERRO), x, 0.0355, s * 0.09); cono(g, 0.007, 0.022, 5, M(0x8a8a92), x, 0.058, s * 0.09); }); } },
  adorno(k, g) {
    // Costillar de colmillos sobre el camino.
    for (const x of [-0.21, -0.07, 0.07, 0.21]) for (const s of LADOS) { colmillo(g, x, 0, s * 0.125, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0.13, 0.014, 0.28); cil(g, 0.0165, 0.0165, 0.014, 7, k.col, x, 0.018, s * 0.128); }
    const poste = (x, z, rot) => { cil(g, 0.0095, 0.012, 0.13, 7, M(TRONCO), x, 0, z); for (const y of [0.05, 0.09]) cil(g, 0.0135, 0.0135, 0.01, 7, k.col, x, y, z); craneo(g, x, 0.128, z, 0.8, rot); };
    poste(0, -0.135, 0); bandera(k, g, 0.14, 0, 0.135, 0.17, 0.065);
    for (const [x, z] of [[-0.14, 0.135], [0.14, -0.135]]) { cil(g, 0.0055, 0.007, 0.1, 6, M(0x3a2416), x, 0, z); cil(g, 0.0115, 0.007, 0.018, 7, M(HIERRO), x, 0.095, z); fuego(k, g, x, 0.11, z, 0.014); }
    for (let i = 0; i < 4; i++) estaca(g, -0.045 + i * 0.03, 0.138 + (i % 2) * 0.008, 0.045 + (i % 3) * 0.012);
    for (const [x, z] of [[-0.27, 0.128], [0.27, -0.128]]) { const o = barra(g, [x - 0.022, 0.006, z], [x + 0.022, 0.006, z + 0.012], 0.0045, 0.0045, M(HUESO)); for (const s of LADOS) bola(g, 0.0075, M(HUESO), x + s * 0.022, 0.007, z + 0.006 + s * 0.006); o.castShadow = false; }
  },
  centro(k, g) { cil(g, 0.128, 0.142, 0.046, 9, M(TRONCO)); cil(g, 0.12, 0.12, 0.05, 9, k.col); cil(g, 0.098, 0.098, 0.053, 9, M(0x6b4a2c)); for (let i = 0; i < 6; i++) { const a = i * 1.047; barra(g, [Math.cos(a) * 0.032, 0.055, Math.sin(a) * 0.032], [Math.cos(a) * 0.088, 0.055, Math.sin(a) * 0.088], 0.009, 0.001, M(HUESO)); } const q = en(g, 0, 0.004, 0, 1, 0.05); bola(q, 0.03, M(HUESO), 0, 0.002, 0, 0.45); for (const s of LADOS) bola(q, 0.008, luz(0xff5a1a, 0.7), s * 0.011, 0.014, 0.004, 0.4); },
};

// ---------- No muertos: sendero del cementerio

const ALMA = 0x7dffb0, PIZ = 0x3c3a48;
const muertos = {
  piso(k, g, a, b) {
    tira(g, a, b, 0.03, 0.21, M(0x2c2a35), 0, 0); tira(g, a, b, 0.0045, 0.15, luz(0x35c878, 0.7), 0.03, 0);
    // Losas partidas: por las grietas se ve la luz de las almas.
    alLargo(a, b, 0.066, (x, i, w) => { for (let j = 0; j < 3; j++) { const o = caja(g, w - 0.006 - ((i + j) % 3) * 0.004, 0.011 + ((i * 2 + j) % 3) * 0.001, 0.046 - ((i * j) % 2) * 0.005, M([0x5f5c6c, 0x6e6a7c, 0x504d5c][(i * 2 + j) % 3]), x + ((i + j) % 2 ? 0.004 : -0.004), 0.031, (j - 1) * 0.051); o.rotation.y = ((i * 5 + j * 3) % 5 - 2) * 0.035; } });
  },
  borde(k, g, a, b) { for (const s of LADOS) { tira(g, a, b, 0.042, 0.02, k.col, 0, s * 0.094); tira(g, a, b, 0.006, 0.006, k.col, 0.078, s * 0.094); alLargo(a, b, 0.03, (x, i) => { cil(g, 0.003, 0.003, 0.05, 5, M(0x1c1a22), x, 0.042, s * 0.094); cono(g, 0.0055, 0.015, 4, M(0x1c1a22), x, 0.09 + (i % 2) * 0.004, s * 0.094); }); } },
  adorno(k, g) {
    for (const [x, z] of [[-0.2, -0.1], [0.2, 0.1]]) { cil(g, 0.006, 0.009, 0.16, 6, M(0x1c1a22), x, 0, z); const s = Math.sign(-z); barra(g, [x, 0.158, z], [x, 0.162, z + s * 0.03], 0.004, 0.003, M(0x1c1a22)); const f = suelto(g, x, 0.16, z + s * 0.03); cil(f, 0.0015, 0.0015, 0.014, 4, M(0x1c1a22), 0, -0.014, 0); cil(f, 0.011, 0.008, 0.02, 6, luz(ALMA, 0.9), 0, -0.034, 0); cono(f, 0.014, 0.012, 6, M(PIZ), 0, -0.014, 0); fundir(f); k.vivos.push(t => { f.rotation.x = Math.sin(t * 1.6 + x * 20) * 0.2; }); }
    for (const [x, z, r, c] of [[-0.09, -0.125, 0.1, true], [0.0, -0.13, -0.1, false], [0.09, -0.125, 0.15, true]]) lapida(g, x, z - 0.012, r, 1.15, c);
    secoArbol(g, 0.22, -0.14, 0.15, 1); secoArbol(g, -0.2, 0.145, 0.12, 4);
    // Mano que sale de la tierra y calaveras.
    cil(g, 0.026, 0.032, 0.009, 8, M(0x3b2f26), 0.06, 0, 0.142); const m = suelto(g, 0.06, 0, 0.142); barra(m, [0, 0, 0], [0, 0.04, 0], 0.006, 0.0055, M(0xe4dfcc)); for (let i = 0; i < 4; i++) { barra(m, [(i - 1.5) * 0.004, 0.038, 0], [(i - 1.5) * 0.008, 0.056, 0], 0.0028, 0.0025, M(0xe4dfcc), 4); barra(m, [(i - 1.5) * 0.008, 0.056, 0], [(i - 1.5) * 0.008, 0.066, -0.01], 0.0025, 0.0015, M(0xe4dfcc), 4); } barra(m, [0.004, 0.034, 0], [0.018, 0.046, 0], 0.003, 0.0018, M(0xe4dfcc), 4); fundir(m); k.vivos.push(t => { m.rotation.z = Math.sin(t * 1.7) * 0.25; m.position.y = -0.006 + Math.sin(t * 0.8) * 0.01; });
    for (const [x, z, s] of [[-0.05, 0.135, 0.014], [-0.078, 0.14, 0.011]]) { bola(g, s, M(0xe4dfcc), x, s * 0.8, z); for (const b of LADOS) bola(g, s * 0.27, luz(ALMA, 0.9), x + b * s * 0.4, s * 0.9, z + s * 0.82); }
    luces(k, g, 7, ALMA, 0.24, 0.05, 0.13, 0.0055);
  },
  centro(k, g) { cil(g, 0.13, 0.14, 0.045, 10, M(PIZ)); cil(g, 0.122, 0.122, 0.049, 10, k.col); cil(g, 0.104, 0.104, 0.052, 10, M(0x504d5c)); poner(g, new THREE.TorusGeometry(0.08, 0.0045, 4, 24).rotateX(Math.PI / 2), luz(ALMA, 0.8), 0, 0.053, 0); for (let i = 0; i < 5; i++) { const p = j => [Math.cos(j * 1.2566 + 0.3) * 0.08, 0.053, Math.sin(j * 1.2566 + 0.3) * 0.08]; barra(g, p(i), p(i + 2), 0.0035, 0.0035, luz(ALMA, 0.8), 4); } bola(g, 0.017, M(0xe4dfcc), 0, 0.058, 0, 0.8); for (const s of LADOS) bola(g, 0.0045, luz(ALMA, 1), s * 0.007, 0.064, 0.0125); },
};

// ---------- Elfos: sendero vivo

const PLATA = 0xe9eef2, HOJAS = [0x6fc27a, 0x4fa86a, 0x9adf8a], CORTEZA = 0x8a6a4c;
const elfos = {
  piso(k, g, a, b) {
    talud(g, b - a, 0.225, b - a, 0.2, 0.03, M(0x5f9a56), (a + b) / 2);
    alLargo(a, b, 0.086, (x, i, w) => { const o = cil(g, w * 0.47, w * 0.5, 0.013, 9, M([PLATA, 0xd5dfe4, 0xf4f7f8][i % 3]), x, 0.03, (i % 2 ? 1 : -1) * 0.018); o.scale.z = 1.25; o.rotation.y = i; if (i % 2 === 0) { const r = poner(g, new THREE.TorusGeometry(0.015, 0.0024, 4, 12).rotateX(Math.PI / 2), luz(0x7fe8ff, 0.7), x, 0.043, -0.018); r.scale.y = 0.6; } cil(g, 0.013, 0.015, 0.012, 7, M(0xc8d4da), x + w * 0.35, 0.029, (i % 2 ? -1 : 1) * 0.052); });
  },
  borde(k, g, a, b) {
    // Dos raíces trenzadas, una con la savia del color del jugador.
    for (const s of LADOS) { const n = Math.max(3, Math.round((b - a) / 0.03)), p = (i, f) => { const u = i / n, x = a + u * (b - a); return [x, 0.045 + Math.sin(x * 34 + f) * 0.014, s * 0.09 + Math.cos(x * 34 + f) * 0.009]; }; for (let i = 0; i < n; i++) { barra(g, p(i, 0), p(i + 1, 0), 0.0125, 0.0125, k.col, 7); barra(g, p(i, Math.PI), p(i + 1, Math.PI), 0.0085, 0.0085, M(CORTEZA), 6); } tira(g, a, b, 0.036, 0.018, k.col, 0, s * 0.09); alLargo(a, b, 0.055, (x, i) => { perla(g, 0.0135, M(HOJAS[i % 3]), x, 0.064 + (i % 2) * 0.006, s * (0.096 + (i % 2) * 0.008), 0.45); }); }
  },
  adorno(k, g) {
    // Arco de ramas con un cristal colgando.
    for (const s of LADOS) { const p = [[0, 0, 0.125], [0.006, 0.09, 0.128], [0, 0.165, 0.098], [-0.004, 0.212, 0.045], [0, 0.224, 0]].map(([x, y, z]) => [x, y, z * s]); for (let i = 0; i < 4; i++) { barra(g, p[i], p[i + 1], 0.0125 - i * 0.0022, 0.0103 - i * 0.0022, M(PLATA), 7); bola(g, 0.017 + (i % 2) * 0.004, M(HOJAS[i % 3]), p[i + 1][0], p[i + 1][1] + 0.006, p[i + 1][2], 0.75); bola(g, 0.012, i % 2 ? k.col : M(HOJAS[(i + 1) % 3]), p[i + 1][0] + 0.013, p[i + 1][1], p[i + 1][2] - s * 0.012, 0.8); } }
    const c = suelto(g, 0, 0.215, 0); cil(c, 0.001, 0.001, 0.016, 4, M(PLATA), 0, -0.016, 0); poner(c, new THREE.OctahedronGeometry(0.0115), luz(0xa8f0ff, 0.8), 0, -0.028, 0).scale.y = 1.5; k.vivos.push(t => { c.rotation.y = t * 1.2; });
    copa(g, 0.2, -0.143, 0.075, 0.036, HOJAS, PLATA); copa(g, -0.2, 0.143, 0.06, 0.03, [0xb89aef, 0xd0b8ff, 0xa884e0], PLATA);
    for (const [x, z, s] of [[-0.12, -0.132, 1.4], [-0.095, -0.142, 1], [-0.14, -0.146, 0.9], [0.11, 0.132, 1.4], [0.135, 0.142, 1], [0.27, 0.13, 1.1], [-0.27, -0.13, 1.1]]) hongo(g, x, z, s);
    for (const [x, z, m] of [[-0.06, 0.135, 0xffffff], [0.05, -0.135, 0xffd0ee], [0.07, 0.142, 0xfff0a0], [-0.22, -0.14, 0xffd0ee]]) { cil(g, 0.0015, 0.0015, 0.022, 4, M(HOJAS[1]), x, 0, z); bola(g, 0.0075, M(m), x, 0.026, z, 0.7); }
    luces(k, g, 8, 0xffe9a0, 0.24, 0.05, 0.14, 0.0045);
  },
  centro(k, g) { cil(g, 0.13, 0.142, 0.044, 20, M(0x5f9a56)); poner(g, new THREE.TorusGeometry(0.118, 0.012, 6, 28).rotateX(Math.PI / 2), k.col, 0, 0.045, 0); cil(g, 0.1, 0.1, 0.05, 20, M(PLATA)); for (let i = 0; i < 8; i++) { const a = i * 0.785, o = bola(g, 0.024, i % 2 ? k.col : M(HOJAS[0]), Math.cos(a) * 0.052, 0.05, Math.sin(a) * 0.052, 0.2); o.rotation.y = -a; o.scale.set(1.4, 0.2, 0.6); } bola(g, 0.015, luz(0xa8f0ff, 0.7), 0, 0.056, 0, 0.8); },
};

// ---------- Armado

export const CAMINOS = {
  egipto: { ...egipto, nota: 'Avenida de esfinges con mosaico azul y dorado, obelisco y pebeteros.' },
  roma: { ...roma, nota: 'Vía de basalto con un acueducto al costado por donde corre el agua, miliario y cipreses.' },
  china: { ...china, nota: 'Camino sobre la muralla, con almenas, portal de techos curvos y faroles que se mecen.' },
  maya: { ...maya, nota: 'Calzada blanca entre dos serpientes emplumadas, con estela, maíz y brasero.' },
  india: { ...india, nota: 'Alfombra con el color del jugador, guirnaldas de flores, lámparas y portal con cúpulas.' },
  orcos: { ...orcos, nota: 'Troncos atados con hierro, costillar de colmillos, calavera en poste y antorchas.' },
  muertos: { ...muertos, nota: 'Losas partidas con luz de almas en las grietas, rejas, faroles, tumbas y una mano que sale de la tierra.' },
  elfos: { ...elfos, nota: 'Piedras con runas entre raíces trenzadas, arco de ramas con cristal, hongos y luciérnagas.' },
};

function armar(color, fn) {
  const g = new THREE.Group();
  const k = { col: mat(color, { roughness: 0.6 }), tela: mat(color, { roughness: 0.7, side: THREE.DoubleSide }), vivos: [] };
  fn(k, g);
  fundir(g);
  return { g, k };
}

// Hasta dónde llega la calzada desde el centro, según lo que haya en esa punta: nada, pueblo o ciudad.
const PUNTA = [0.3, 0.22, 0.11];
// Acomoda los adornos al tramo libre: lo largo se acorta y lo que quedaría dentro de un edificio se saca.
function ajustarAdornos(g, a, b) {
  const caja3 = new THREE.Box3(), f = (b - a) / 0.6, medio = (a + b) / 2;
  for (const o of [...g.children]) {
    caja3.setFromObject(o);
    if (!o.userData.suelto && caja3.max.x - caja3.min.x > 0.3) { o.scale.x *= f; o.position.x = medio + o.position.x * f; continue; }
    const x = o.userData.suelto ? o.position.x : (caja3.min.x + caja3.max.x) / 2;
    if (x < a + 0.012 || x > b - 0.012) g.remove(o);
  }
}

// userData.recortar(n1, n2) acorta el camino según el nivel del edificio en cada punta (0 = vacía).
export function crearCaminoNuevo(civ, color, conAnimal) {
  const c = CAMINOS[civ], g = new THREE.Group(), tramo = { centro: 0, alcance: 0.19 };
  let calzada = null, clave = null;
  g.userData.recortar = (n1, n2, punta = PUNTA) => {
    if (clave === n1 + ':' + n2) return;
    clave = n1 + ':' + n2;
    const a = -punta[n1], b = punta[n2];
    if (calzada) { g.remove(calzada.g); calzada.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    calzada = armar(color, (k, q) => {
      const ad = en(q, 0, 0);
      c.adorno(k, ad);
      if (n1 || n2) ajustarAdornos(ad, a, b);
      c.piso(k, q, a, b); c.borde(k, q, a, b);
    });
    g.add(calzada.g);
    // Con ciudades grandes el tramo es corto: el viajero aprovecha también el cruce de la otra punta.
    const corto = punta !== PUNTA && b - a < 0.45, a2 = corto && !n1 ? a - 0.14 : a, b2 = corto && !n2 ? b + 0.14 : b;
    tramo.centro = (a2 + b2) / 2;
    tramo.alcance = Math.max(0.03, (b2 - a2) / 2 - 0.11);
  };
  g.userData.recortar(0, 0);
  const viaje = ponerViajero(g, civ, calzada.k.col, conAnimal, tramo);
  g.userData.animar = t => { for (const f of calzada.k.vivos) f(t); if (viaje) viaje(t); };
  return g;
}

// Cruce: las calzadas llegan hasta una placita con el emblema del imperio.
export function crearUnionNueva(civ, color, angulos) {
  const c = CAMINOS[civ];
  return armar(color, (k, g) => {
    for (const a of angulos) { const q = en(g, 0, 0, -a); c.piso(k, q, 0.07, 0.205); c.borde(k, q, 0.135, 0.205); }
    c.centro(k, g);
  }).g;
}
