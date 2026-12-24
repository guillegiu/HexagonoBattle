// Lo propio de cada imperio en las escenas del Mayor Ejército (la marcha) y del Mayor Puerto (la gran ola).
// HUESTES: tropa, formación, general y estandarte. MAREAS: colores del agua, mascarón de la nave y lo que salta en la cresta.

import * as THREE from 'three';
import { M, poner, caja, cil, cono } from './modelos.js';
import { mat, luz, oro, en, talud, carahueso, bola, barra } from './construcciones.js';
import { crearPersona, caminantes } from './piezas.js';

const LADOS = [1, -1], TAU = Math.PI * 2;
const disco = (g, r, h, m, x, y, z, seg = 14) => { const o = poner(g, new THREE.CylinderGeometry(r, r, h, seg), m, x, y, z); o.rotation.z = Math.PI / 2; return o; };
const acero = () => M(0xd6dbe2, { metalness: 0.5, roughness: 0.4 });

// ---------- Soldados, a la medida de los caminantes: miran a +x, con el escudo en la izquierda (+z) y el arma en la derecha.

function soldado({ piel, ropa, falda, ancho = 1, cabeza = true, viste }, col) {
  const g = new THREE.Group(), patas = [], brazos = [], p = M(piel), L = 0.027, a = ancho;
  for (const z of [0.007, -0.007]) { const c = en(g, 0, z * a, 0, 1, L); caja(c, 0.009 * a, L, 0.009 * a, p, 0, -L, 0); caja(c, 0.012 * a, 0.007, 0.01 * a, M(0x3a2a1c), 0.001, -L, 0); patas.push(c); }
  const t = en(g, 0, 0, 0, 1, L);
  caja(t, 0.017 * a, 0.03, 0.024 * a, ropa === undefined ? p : M(ropa)); if (falda !== undefined) caja(t, 0.02 * a, 0.013, 0.026 * a, M(falda), 0, -0.006, 0);
  if (cabeza) caja(t, 0.014, 0.014, 0.014, p, 0, 0.032, 0);
  for (const s of LADOS) { const h = en(t, 0, s * 0.0155 * a, 0, 1, 0.029); caja(h, 0.007 * a, 0.025, 0.007 * a, p, 0, -0.025, 0); brazos.push(h); }
  viste(t, col, p);
  return { grupo: g, patas, gesto: k => brazos.forEach((b, i) => { b.rotation.z = Math.sin(k * 9 + i * Math.PI) * 0.25; }) };
}
const MANO = -0.0215;
const asta = (t, largo, m = M(0x7a5a36)) => cil(t, 0.0016, 0.0016, largo, 5, m, 0.007, -0.022, MANO);

const SOLDADOS = {
  egipto: { piel: 0xb9793f, falda: 0xf2ead8, viste(t, col) {
    const d = oro(), az = M(0x2456a8);
    caja(t, 0.019, 0.005, 0.026, d, 0, 0.0255, 0); caja(t, 0.017, 0.006, 0.017, az, 0, 0.044, 0); caja(t, 0.017, 0.002, 0.018, d, 0, 0.0425, 0); caja(t, 0.005, 0.024, 0.019, az, -0.0095, 0.025, 0);
    for (const s of LADOS) { caja(t, 0.009, 0.021, 0.004, az, -0.002, 0.025, s * 0.0092); caja(t, 0.0095, 0.003, 0.0045, d, -0.002, 0.03, s * 0.0092); caja(t, 0.0095, 0.003, 0.0045, d, -0.002, 0.037, s * 0.0092); }
    caja(t, 0.004, 0.034, 0.027, col, 0.021, -0.018, 0.005); disco(t, 0.0135, 0.004, col, 0.021, 0.016, 0.005); disco(t, 0.0065, 0.0055, d, 0.021, 0.006, 0.005); caja(t, 0.0052, 0.003, 0.028, d, 0.021, -0.011, 0.005);
    asta(t, 0.1); cono(t, 0.0045, 0.018, 4, d, 0.007, 0.078, MANO);
  } },
  china: { piel: 0xe6c498, ropa: 0x2f2a33, falda: 0x8a2a20, viste(t, col) {
    const d = oro(), n = M(0x2f2a33), r = M(0xc4201c);
    for (const y of [0.006, 0.013, 0.02]) caja(t, 0.0185, 0.0018, 0.0255, d, 0, y, 0);
    for (const s of LADOS) talud(t, 0.014, 0.01, 0.012, 0.007, 0.009, r, 0, 0.022, s * 0.0165);
    cil(t, 0.0065, 0.0115, 0.009, 8, n, 0, 0.043, 0); cil(t, 0.012, 0.012, 0.002, 8, d, 0, 0.0425, 0); cil(t, 0.0012, 0.0012, 0.01, 4, d, 0, 0.051, 0); cono(t, 0.0045, 0.014, 5, r, 0, 0.058, 0);
    caja(t, 0.004, 0.043, 0.024, col, 0.021, -0.02, 0.005); for (const y of [-0.021, 0.021]) caja(t, 0.005, 0.0025, 0.025, d, 0.021, y, 0.005); disco(t, 0.007, 0.0055, d, 0.021, 0.002, 0.005); disco(t, 0.004, 0.0065, r, 0.021, 0.002, 0.005);
    asta(t, 0.088, M(0x7a1f18)); const h = barra(t, [0.007, 0.064, MANO], [0.013, 0.094, MANO], 0.0058, 0.0012, acero(), 4); h.scale.z = 0.35; cono(t, 0.004, 0.009, 5, r, 0.007, 0.055, MANO);
  } },
  maya: { piel: 0xa9683a, falda: 0xf2ead8, viste(t, col) {
    const j = M(0xe0a63a), n = M(0x2a1c10), v = M(0x1f9e6b), r = M(0xd8352a);
    caja(t, 0.005, 0.034, 0.025, j, -0.011, -0.006, 0); for (const [y, z] of [[0.002, 0.006], [0.012, -0.006], [0.02, 0.005]]) caja(t, 0.0055, 0.004, 0.004, n, -0.0112, y, z);
    caja(t, 0.019, 0.007, 0.018, j, 0, 0.043, 0); caja(t, 0.012, 0.005, 0.013, j, 0.012, 0.043, 0); caja(t, 0.004, 0.003, 0.006, n, 0.018, 0.045, 0); for (const s of LADOS) { bola(t, 0.0035, j, -0.003, 0.052, s * 0.007); caja(t, 0.003, 0.003, 0.003, M(0x9dff6a), 0.012, 0.047, s * 0.005); }
    for (let i = -2; i <= 2; i++) barra(t, [-0.007, 0.047, i * 0.003], [-0.022, 0.068 - Math.abs(i) * 0.004, i * 0.0095], 0.0028, 0.0022, i % 2 ? r : v, 4);
    disco(t, 0.0155, 0.004, col, 0.021, 0.004, 0.006); disco(t, 0.0105, 0.005, j, 0.021, 0.004, 0.006); disco(t, 0.006, 0.006, r, 0.021, 0.004, 0.006); for (let i = 0; i < 6; i++) barra(t, [0.021, -0.01, 0.006 + (i - 2.5) * 0.004], [0.021, -0.024, 0.006 + (i - 2.5) * 0.005], 0.0022, 0.0016, i % 2 ? v : r, 4);
    caja(t, 0.004, 0.052, 0.008, M(0x7a4a22), 0.007, 0.003, MANO); for (let i = 0; i < 5; i++) for (const s of LADOS) caja(t, 0.003, 0.006, 0.004, M(0x14161c), 0.007, 0.02 + i * 0.0075, MANO + s * 0.0055);
  } },
  india: { piel: 0x9a623a, ropa: 0xf4ead6, falda: 0xf0962e, viste(t, col) {
    const d = oro(), b = M(0x6a3a22, { metalness: 0.4, roughness: 0.5 });
    caja(t, 0.0185, 0.006, 0.0255, d, 0, 0.007, 0); barra(t, [0.009, 0.028, -0.009], [0.009, 0.008, 0.01], 0.003, 0.003, col, 4);
    cil(t, 0.0105, 0.012, 0.007, 8, col, 0, 0.043, 0); cil(t, 0.006, 0.0105, 0.005, 8, col, 0, 0.05, 0); bola(t, 0.0028, luz(0x55e0ff, 0.6), 0.0115, 0.048, 0); cono(t, 0.0025, 0.014, 5, M(0xffffff), 0.008, 0.052, 0); caja(t, 0.003, 0.0025, 0.011, M(0x1d130c), 0.0075, 0.0345, 0);
    disco(t, 0.0155, 0.004, b, 0.021, 0.002, 0.006); disco(t, 0.0165, 0.0025, d, 0.0205, 0.002, 0.006); for (const [y, z] of [[0.006, 0.004], [0.006, -0.004], [-0.006, 0.004], [-0.006, -0.004]]) bola(t, 0.0024, d, 0.0235, 0.002 + y, 0.006 + z);
    barra(t, [0.012, 0.002, MANO], [0.012, 0.012, MANO], 0.002, 0.002, d, 5); caja(t, 0.009, 0.002, 0.004, d, 0.012, 0.012, MANO); const m = acero(); barra(t, [0.012, 0.013, MANO], [0.018, 0.04, MANO], 0.0028, 0.0032, m, 4); barra(t, [0.018, 0.04, MANO], [0.012, 0.063, MANO], 0.0032, 0.0005, m, 4);
  } },
  orcos: { piel: 0x6f9a45, ropa: 0x4a3423, falda: 0x2e2620, ancho: 1.32, viste(t, col, p) {
    const h = M(0xefe4c8), m = M(0x5b5f66, { metalness: 0.5, roughness: 0.45 }), n = M(0x4f3a26);
    caja(t, 0.018, 0.009, 0.018, p, 0.002, 0.031, 0); talud(t, 0.02, 0.02, 0.012, 0.012, 0.008, m, 0, 0.043, 0);
    for (const s of LADOS) { cono(t, 0.0018, 0.008, 4, h, 0.011, 0.034, s * 0.005); barra(t, [0, 0.046, s * 0.008], [0.002, 0.052, s * 0.018], 0.003, 0.002, h, 5); barra(t, [0.002, 0.052, s * 0.018], [0.004, 0.063, s * 0.019], 0.002, 0.0003, h, 5); bola(t, 0.0095, m, 0, 0.028, s * 0.02, 0.8); cono(t, 0.0028, 0.012, 4, h, 0, 0.033, s * 0.022); caja(t, 0.002, 0.0025, 0.0025, M(0xffd23a), 0.0105, 0.0405, s * 0.004); }
    disco(t, 0.018, 0.005, n, 0.025, 0, 0.007, 8); disco(t, 0.0125, 0.006, col, 0.025, 0, 0.007, 8); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; barra(t, [0.026, Math.sin(a) * 0.015, 0.007 + Math.cos(a) * 0.015], [0.03, Math.sin(a) * 0.024, 0.007 + Math.cos(a) * 0.024], 0.0026, 0.0003, h, 4); }
    cil(t, 0.0022, 0.0022, 0.08, 5, n, 0.01, -0.02, -0.028); for (const s of LADOS) { const f = barra(t, [0.01, 0.048, -0.028], [0.01 + s * 0.017, 0.048, -0.028], 0.003, 0.0125, m, 4); f.scale.z = 0.3; }
  } },
  // Segador: calavera dentro de una capucha rota, costillas a la vista, capa en jirones y guadaña.
  muertos: { piel: 0xe6dfc8, ropa: 0x25242b, falda: 0x34303f, cabeza: false, viste(t, col, p) {
    const n = M(0x2b2735), n2 = M(0x3b3648), v = luz(0x2ee884, 0.9), f = acero();
    for (const y of [0.007, 0.0135, 0.02]) caja(t, 0.0185, 0.003, 0.0205 - (0.02 - y) * 0.25, p, 0, y, 0); caja(t, 0.0195, 0.021, 0.0035, p, 0, 0.005, 0); caja(t, 0.007, 0.004, 0.007, p, 0.001, 0.0285, 0);
    carahueso(t, 0.0015, 0.0325, 0);
    // Capucha: fondo, costados y pico caído hacia atrás, con el borde del color del jugador.
    talud(t, 0.007, 0.022, 0.0065, 0.019, 0.021, n, -0.0088, 0.029, 0); for (const s of LADOS) { talud(t, 0.0165, 0.0032, 0.014, 0.003, 0.02, n, -0.0025, 0.029, s * 0.0098); caja(t, 0.0022, 0.0195, 0.0036, col, 0.0052, 0.0292, s * 0.0099); }
    talud(t, 0.0185, 0.0228, 0.009, 0.011, 0.0055, n, -0.0025, 0.049, 0); caja(t, 0.0022, 0.0024, 0.0225, col, 0.0062, 0.0484, 0); barra(t, [-0.006, 0.052, 0], [-0.0185, 0.0545, 0], 0.0058, 0.0006, n, 5);
    for (const s of LADOS) { talud(t, 0.0145, 0.0125, 0.011, 0.008, 0.0065, n2, 0, 0.0245, s * 0.017); cono(t, 0.0022, 0.009, 4, p, 0, 0.03, s * 0.0185); }
    // Capa y faldón terminados en puntas.
    caja(t, 0.004, 0.034, 0.026, col, -0.0122, -0.006, 0); for (let i = 0; i < 4; i++) { const k = cono(t, 0.0044, 0.012 + (i % 2) * 0.004, 4, col, -0.0122, 0, (i - 1.5) * 0.0066); k.rotation.set(Math.PI, 0, 0); k.position.y = -0.011 - (i % 2) * 0.002; k.scale.x = 0.45; }
    caja(t, 0.003, 0.018, 0.0105, col, 0.0112, -0.0125, 0); caja(t, 0.0205, 0.0032, 0.0268, n2, 0, 0.0035, 0); bola(t, 0.0026, v, 0.0112, 0.005, 0);
    // La guadaña: el filo pasa por encima de la cabeza.
    const x = 0.0135; cil(t, 0.0017, 0.0019, 0.104, 6, M(0x5a4030), x, -0.026, MANO); barra(t, [x, 0.012, MANO], [x + 0.008, 0.012, MANO], 0.0014, 0.0014, M(0x5a4030)); cil(t, 0.0031, 0.0031, 0.006, 6, col, x, 0.069, MANO);
    const filo = [[MANO - 0.004, 0.0755], [-0.006, 0.0795], [0.0095, 0.0735], [0.021, 0.059]]; for (let i = 0; i < 3; i++) { const h = barra(t, [x, filo[i][1], filo[i][0]], [x, filo[i + 1][1], filo[i + 1][0]], 0.0062 - i * 0.0013, 0.0049 - i * 0.0022, f, 4); h.scale.x = 0.3; } bola(t, 0.0028, v, x, 0.079, MANO);
  } },
  elfos: { piel: 0xf0d3b4, ropa: 0x2f7a55, falda: 0xe8f0e0, viste(t, col) {
    const d = oro(), pelo = M(0xf0dc94), b = M(0xf4f7f0);
    caja(t, 0.019, 0.003, 0.0255, d, 0, 0.007, 0); caja(t, 0.005, 0.046, 0.026, b, -0.0115, -0.019, 0);
    caja(t, 0.016, 0.005, 0.0165, pelo, -0.001, 0.0445, 0); caja(t, 0.005, 0.028, 0.0165, pelo, -0.0085, 0.02, 0); for (const s of LADOS) { barra(t, [0, 0.038, s * 0.007], [-0.004, 0.047, s * 0.015], 0.0022, 0.0003, M(0xf0d3b4), 4); barra(t, [0.004, 0.045, s * 0.0085], [-0.003, 0.061, s * 0.012], 0.002, 0.0004, d, 4); }
    caja(t, 0.0165, 0.0022, 0.0172, d, 0.0005, 0.0425, 0); bola(t, 0.0022, luz(0x6fe0ff, 1), 0.009, 0.0445, 0);
    const e = poner(t, new THREE.OctahedronGeometry(1), col, 0.021, 0.001, 0.006); e.scale.set(0.0035, 0.027, 0.013); const i = poner(t, new THREE.OctahedronGeometry(1), d, 0.022, 0.001, 0.006); i.scale.set(0.0036, 0.017, 0.0045);
    asta(t, 0.1, b); const h = poner(t, new THREE.OctahedronGeometry(1), acero(), 0.007, 0.09, MANO); h.scale.set(0.0018, 0.016, 0.0052); bola(t, 0.0026, d, 0.007, 0.075, MANO);
  } },
};
// El legionario de siempre, con un escudo más grande y otra lanza.
function legionario(col) {
  const v = crearPersona('roma', col), s = v.grupo, d = oro(), rojo = M(0xb3261a);
  caja(s, 0.004, 0.034, 0.024, rojo, 0.021, 0.018, 0.004); caja(s, 0.006, 0.008, 0.008, d, 0.022, 0.031, 0.004); caja(s, 0.005, 0.003, 0.025, d, 0.0212, 0.049, 0.004); caja(s, 0.005, 0.003, 0.025, d, 0.0212, 0.018, 0.004);
  cil(s, 0.0016, 0.0016, 0.1, 5, M(0x7a5a36), 0.006, 0.004, -0.021); cono(s, 0.0042, 0.016, 4, acero(), 0.006, 0.104, -0.021);
  return v;
}
export const tropa = civ => ({ crear: civ === 'roma' ? legionario : col => soldado(SOLDADOS[civ], col) });

// ---------- Generales. El que monta va sin piernas propias: las suyas cuelgan a los costados.

function montar(g, civ, col, y, x = 0, talla = 0.85) {
  const s = soldado({ ...SOLDADOS[civ] }, col);
  s.patas.forEach((p, i) => { p.position.z = i ? -0.014 : 0.014; p.rotation.x = i ? 0.5 : -0.5; });
  s.grupo.scale.setScalar(talla); s.grupo.position.set(x, y, 0); g.add(s.grupo);
}
function caballoDeGuerra(col) {
  const g = new THREE.Group(), patas = [], p = M(0x3a2620), n = M(0x17110e), d = oro(), r = M(0xc4201c);
  for (const [x, z] of [[0.026, 0.011], [0.026, -0.011], [-0.026, 0.011], [-0.026, -0.011]]) { const c = en(g, x, z, 0, 1, 0.04); caja(c, 0.01, 0.04, 0.01, p, 0, -0.04, 0); caja(c, 0.012, 0.008, 0.012, n, 0, -0.04, 0); patas.push(c); }
  caja(g, 0.076, 0.03, 0.03, p, 0, 0.036, 0); caja(g, 0.052, 0.026, 0.034, r, -0.004, 0.041, 0); caja(g, 0.053, 0.004, 0.035, d, -0.004, 0.04, 0); caja(g, 0.022, 0.01, 0.026, col, 0, 0.066, 0);
  const c = en(g, 0.034, 0, 0, 1, 0.058); c.rotation.z = -0.6; caja(c, 0.018, 0.038, 0.016, p); caja(c, 0.006, 0.042, 0.006, n, -0.01, 0.002, 0); caja(c, 0.036, 0.016, 0.015, p, 0.01, 0.034, 0).rotation.z = 0.15; caja(c, 0.02, 0.005, 0.017, d, 0.014, 0.049, 0); cono(c, 0.004, 0.016, 5, r, 0.002, 0.052, 0);
  const cola = caja(g, 0.008, 0.036, 0.008, n, -0.042, 0.028, 0); cola.rotation.z = -0.35;
  montar(g, 'china', col, 0.045);
  return { grupo: g, patas, gesto: t => { cola.rotation.z = -0.35 + Math.sin(t * 6) * 0.2; c.rotation.z = -0.6 + Math.sin(t * 9) * 0.06; } };
}
const viajero = (civ, id, y, x) => { const v = caminantes(civ).find(q => q.id === id); return { ...v, crear: col => { const o = v.crear(col); if (y) montar(o.grupo, civ, col, y, x); return o; } }; };

// ---------- Estandartes. La punta va sobre un asta de ancho 0.04, con el travesaño en y = 0.42 y el remate desde 0.45.

const calavera = (g, r, x, y, z, ojos = luz(0x6dff9a, 1.2)) => {
  const h = M(0xefe4c8), n = M(0x16120f); bola(g, r, h, x, y, z, 0.95); caja(g, r * 1.05, r * 0.65, r * 0.9, h, x, y - r * 1.25, z + r * 0.3);
  for (const s of LADOS) { bola(g, r * 0.3, n, x + s * r * 0.4, y - r * 0.05, z + r * 0.78); bola(g, r * 0.15, ojos, x + s * r * 0.4, y - r * 0.05, z + r * 1.02); } for (let i = -1; i <= 1; i++) caja(g, r * 0.06, r * 0.35, r * 0.05, n, x + i * r * 0.28, y - r * 1.2, z + r * 0.76);
};
const REMATES = {
  roma(m, d) { bola(m, 0.05, d, 0, 0.6, 0, 1.2); for (const s of LADOS) for (let i = 0; i < 4; i++) barra(m, [s * 0.03, 0.6, 0], [s * (0.24 - i * 0.03), 0.72 - i * 0.055, 0], 0.022, 0.008, d, 4); },
  egipto(m, d) {
    const az = M(0x2456a8), r = M(0xc8452e); const c = poner(m, new THREE.CylinderGeometry(0.1, 0.1, 0.04, 24), luz(0xff8a2a, 0.35), 0, 0.6, 0); c.rotation.x = Math.PI / 2; poner(m, new THREE.TorusGeometry(0.105, 0.016, 6, 24), d, 0, 0.6, 0);
    for (const s of LADOS) for (let i = 0; i < 5; i++) barra(m, [s * 0.1, 0.6 - i * 0.014, 0], [s * (0.44 - i * 0.055), 0.63 - i * 0.045, 0], 0.024, 0.016, [d, az, d, r, d][i], 4);
  },
  china(m, d) {
    const r = M(0xc4201c); bola(m, 0.055, luz(0xffd23a, 0.4), 0, 0.72, 0.02); barra(m, [0, 0.45, 0], [0, 0.66, 0], 0.03, 0.018, d, 8);
    for (const s of LADOS) { barra(m, [s * 0.04, 0.47, 0], [s * 0.2, 0.55, 0.01], 0.038, 0.04, r, 7); barra(m, [s * 0.2, 0.55, 0.01], [s * 0.15, 0.7, 0.02], 0.04, 0.034, r, 7); talud(m, 0.11, 0.07, 0.07, 0.05, 0.05, r, s * 0.12, 0.68, 0.02); barra(m, [s * 0.18, 0.73, 0], [s * 0.27, 0.84, 0], 0.014, 0.003, d, 5); bola(m, 0.014, luz(0xfff08a, 1), s * 0.13, 0.73, 0.06); cil(m, 0.02, 0.028, 0.2, 7, r, s * 0.63, 0.19, 0.01); bola(m, 0.026, d, s * 0.63, 0.4, 0.01); }
  },
  maya(m, d) {
    const cs = [0x1f9e6b, 0xd8352a, 0x35d0a0, 0xf2c84b].map(c => M(c)); for (let i = 0; i < 13; i++) { const a = -0.15 + i / 12 * (Math.PI + 0.3), l = 0.34 - Math.abs(i - 6) * 0.008; const f = barra(m, [Math.cos(a) * 0.08, 0.55 + Math.sin(a) * 0.08, -0.01], [Math.cos(a) * l, 0.55 + Math.sin(a) * l, -0.01], 0.022, 0.034, cs[i % 4], 5); f.scale.z = 0.35; }
    const c = poner(m, new THREE.CylinderGeometry(0.1, 0.1, 0.05, 8), d, 0, 0.55, 0.01); c.rotation.x = Math.PI / 2; for (const s of LADOS) { bola(m, 0.02, luz(0x35ffb0, 0.7), s * 0.035, 0.57, 0.04); } caja(m, 0.07, 0.022, 0.02, M(0x7a1f18), 0, 0.5, 0.035);
  },
  india(m, d) {
    const r = M(0xe86a9c), c = M(0xffb8d0); for (const [n, l, w, k] of [[7, 0.24, 0.042, c], [5, 0.2, 0.05, r]]) for (let i = 0; i < n; i++) { const a = Math.PI * (0.08 + 0.84 * i / (n - 1)); const f = barra(m, [Math.cos(a) * 0.03, 0.5 + Math.sin(a) * 0.03, 0.01], [Math.cos(a) * l * 0.6, 0.5 + Math.sin(a) * l * 0.6, 0.02], 0.015, w, k, 6); f.scale.z = 0.4; const f2 = barra(m, [Math.cos(a) * l * 0.6, 0.5 + Math.sin(a) * l * 0.6, 0.02], [Math.cos(a) * l, 0.5 + Math.sin(a) * l, 0.02], w, 0.002, k, 6); f2.scale.z = 0.4; }
    bola(m, 0.045, d, 0, 0.52, 0.04); for (const s of LADOS) { barra(m, [s * 0.63, 0.42, 0.01], [s * 0.63, 0.22, 0.01], 0.008, 0.008, d, 5); cono(m, 0.035, 0.07, 8, d, s * 0.63, 0.17, 0.01); }
  },
  orcos(m) {
    const h = M(0xefe4c8), n = M(0x4f3a26); calavera(m, 0.11, 0, 0.6, 0.01, luz(0xff7a1e, 1.3)); for (const s of LADOS) { barra(m, [s * 0.08, 0.65, 0], [s * 0.27, 0.7, 0], 0.045, 0.034, h, 7); barra(m, [s * 0.27, 0.7, 0], [s * 0.34, 0.88, 0.02], 0.034, 0.003, h, 7); cono(m, 0.03, 0.15, 5, h, s * 0.45, 0.43, 0); cono(m, 0.03, 0.15, 5, h, s * 0.56, 0.43, 0); barra(m, [s * 0.5, 0.42, 0.02], [s * 0.5, 0.26, 0.02], 0.007, 0.007, n, 4); bola(m, 0.035, h, s * 0.5, 0.24, 0.02); }
  },
  muertos(m) {
    const v = luz(0x6dff9a, 1), h = M(0xe6dfc8); calavera(m, 0.1, 0, 0.6, 0.01); for (let i = 0; i < 5; i++) cono(m, 0.034, 0.2 - Math.abs(i - 2) * 0.035, 5, v, (i - 2) * 0.045, 0.67, -0.03);
    for (const s of LADOS) for (let i = 0; i < 4; i++) barra(m, [s * 0.63, 0.42, 0.01], [s * (0.6 + i * 0.045), 0.56 - Math.abs(i - 1.5) * 0.02, 0.03], 0.012, 0.004, h, 4);
  },
  elfos(m, d) {
    const b = M(0xf4f7f0), v = M(0x4fae6a); const l = poner(m, new THREE.TorusGeometry(0.13, 0.022, 6, 24, Math.PI * 1.35), d, 0, 0.62, 0); l.rotation.z = -Math.PI * 1.175 + Math.PI / 2 + Math.PI; const c = poner(m, new THREE.OctahedronGeometry(0.06), luz(0x7fe8ff, 0.9), 0, 0.63, 0); c.scale.y = 1.6;
    for (const s of LADOS) for (let i = 0; i < 4; i++) { const f = barra(m, [s * (0.12 + i * 0.12), 0.43, 0.01], [s * (0.17 + i * 0.12), 0.55 - i * 0.012, 0.02], 0.026, 0.002, i % 2 ? b : v, 5); f.scale.z = 0.4; }
  },
};

// ---------- Formaciones: dieciocho lugares [x, z], con z hacia quien mira.

const filas = (...ns) => ns.flatMap((n, f) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 0.74, (f - (ns.length - 1) / 2) * 0.9]));
const ruedo = (n, r, desde = 0) => Array.from({ length: n }, (_, i) => { const a = desde + i / n * TAU; return [Math.sin(a) * r, Math.cos(a) * r * 0.82]; });
const arcos = (...ps) => ps.flatMap(([n, r, abre, z]) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1) - 0.5) * abre; return [Math.sin(a) * r, Math.cos(a) * r - r + z]; }));
const FORMAS = {
  roma: filas(6, 6, 6),
  egipto: filas(3, 4, 5, 6),
  china: LADOS.flatMap(s => filas(3, 3, 3).map(([x, z]) => [x + s * 1.35, z])),
  maya: arcos([7, 2.8, 1.7, -0.2], [6, 2.8, 1.35, 0.65], [5, 2.8, 1, 1.5]),
  india: [...ruedo(12, 2), ...ruedo(6, 1, 0.26)],
  orcos: filas(7, 6, 5).map(([x, z], i) => [x + Math.sin(i * 7.3) * 0.24, z + Math.cos(i * 5.1) * 0.24]),
  muertos: filas(5, 4, 5, 4).map(([x, z], i) => [x + Math.sin(i * 4.7) * 0.1, z * 0.86]),
  elfos: arcos([9, -2.9, 2, -0.2], [9, -2.9, 1.7, 0.9]),
};

// tela y vara: colores del estandarte. brillo: [chispa, segunda, destello]. sale: cómo aparece la tropa. lider: talla del general.
export const HUESTES = {
  roma: { nombre: 'Las legiones', nota: 'Los legionarios forman en tres filas y golpean los escudos. El general a caballo clava el águila.', tela: 0xb3261a, brillo: [0xffd45a, 0xe8d3a0, 0xfff1b8], lider: { quien: caminantes('roma')[0], talla: 8.5 } },
  egipto: { nombre: 'La guardia del faraón', nota: 'Lanceros con escudos de punta redonda forman una pirámide. El faraón llega en su carro y clava el sol alado.', tela: 0x2456a8, brillo: [0xffd45a, 0xd8ab5c, 0xffeebb], lider: { quien: viajero('egipto', 'carro'), talla: 7.4 } },
  china: { nombre: 'La guardia de jade', nota: 'Dos bloques perfectos de guardias con alabardas. Su general pasa al galope y clava los dragones gemelos.', tela: 0xc4201c, brillo: [0xffc23a, 0xff5a1e, 0xffe9a0], lider: { quien: { crear: caballoDeGuerra }, talla: 8.5 } },
  maya: { nombre: 'Los guerreros jaguar', nota: 'Guerreros con piel de jaguar y mazas de obsidiana forman en media luna. El capitán monta un jaguar.', tela: 0x1f9e6b, brillo: [0x37e0b0, 0xf2c84b, 0xe0483a], lider: { quien: viajero('maya', 'jaguar', 0.026), talla: 8.5 } },
  india: { nombre: 'La guardia del loto', nota: 'Los guardias forman un loto de dos vueltas con los sables en alto. Detrás viene el elefante de guerra.', tela: 0xd8518a, brillo: [0xff8fb8, 0xffb04a, 0xffe0ee], lider: { quien: viajero('india', 'montura', 0.074, -0.004), talla: 7.6 } },
  orcos: { nombre: 'La horda', nota: 'Sin filas ni orden: la horda baja a los saltos con hachas y púas. El jefe carga sobre su jabalí y clava el cráneo.', tela: 0x7a2f1c, vara: 0x5a4028, brillo: [0xff7a1e, 0x9ac04a, 0xffd08a], brinca: 0.13, lider: { quien: viajero('orcos', 'montura', 0.049, -0.006), talla: 8.5 } },
  muertos: { nombre: 'La legión sin descanso', nota: 'Oscurece y los esqueletos brotan de la tierra entre luces verdes. El jinete muerto clava el estandarte de huesos.', tela: 0x3f3348, vara: 0xe6dfc8, brillo: [0x6dff9a, 0x2ee0a0, 0xc9ffe0], brota: true, noche: 0.5, lider: { quien: viajero('muertos', 'montura'), talla: 8.5 } },
  elfos: { nombre: 'Los guardianes del bosque', nota: 'Lanceros con escudos de hoja forman dos arcos como una luna. Su capitán llega en el ciervo blanco.', tela: 0x2f7a55, brillo: [0x9dffb0, 0xf0dc94, 0xe8fff0], lider: { quien: viajero('elfos', 'montura', 0.052, -0.004), talla: 8.5 } },
};
for (const civ in HUESTES) Object.assign(HUESTES[civ], { tropa: tropa(civ), forma: FORMAS[civ], remate: REMATES[civ] });

// ---------- La gran ola. Mascarones: van en la proa, cerca de x = 1 e y = 0.5, mirando a +x.

const MASCARONES = {
  roma(g, d) { cono(g, 0.09, 0.42, 6, d, 1.05, -0.1, 0).rotation.z = -Math.PI / 2; bola(g, 0.1, d, 1.0, 0.45, 0, 1.2); bola(g, 0.065, M(0xfff4d8), 1.12, 0.58, 0); cono(g, 0.028, 0.1, 5, d, 1.2, 0.52, 0).rotation.z = -Math.PI / 2; for (const s of LADOS) for (let i = 0; i < 4; i++) barra(g, [0.98, 0.5, s * 0.06], [0.78 - i * 0.03, 0.86 - i * 0.11, s * (0.44 - i * 0.03)], 0.035, 0.014, i % 2 ? M(0xb07a22) : d, 4); },
  egipto(g, d) { barra(g, [0.75, 0.1, 0], [1.08, 0.55, 0], 0.08, 0.05, d, 7); const c = poner(g, new THREE.CylinderGeometry(0.2, 0.2, 0.05, 24), luz(0xff9a2a, 0.6), 1.1, 0.78, 0); c.rotation.z = Math.PI / 2; const a = poner(g, new THREE.TorusGeometry(0.21, 0.03, 6, 26), d, 1.1, 0.78, 0); a.rotation.y = Math.PI / 2; for (const s of LADOS) { barra(g, [1.1, 0.6, s * 0.03], [1.1, 0.72, s * 0.27], 0.03, 0.026, M(0x2456a8), 5); barra(g, [1.1, 0.72, s * 0.27], [1.1, 1.0, s * 0.22], 0.026, 0.004, M(0x2456a8), 5); } },
  china(g, d) { const r = M(0xc4201c); bola(g, 0.13, r, 1.0, 0.52, 0); barra(g, [0.75, 0.15, 0], [0.98, 0.5, 0], 0.09, 0.1, r, 6); talud(g, 0.26, 0.15, 0.16, 0.1, 0.1, r, 1.17, 0.45, 0); for (const s of LADOS) { barra(g, [0.97, 0.6, s * 0.06], [0.78, 0.86, s * 0.12], 0.03, 0.006, d, 5); bola(g, 0.035, luz(0xffe04a, 1), 1.08, 0.58, s * 0.09); } },
  maya(g, d) { const j = M(0x12906a), r = M(0xd8352a); barra(g, [0.75, 0.12, 0], [1.0, 0.5, 0], 0.09, 0.1, j, 6); bola(g, 0.13, j, 1.0, 0.52, 0); talud(g, 0.26, 0.16, 0.18, 0.1, 0.08, j, 1.17, 0.5, 0); talud(g, 0.22, 0.12, 0.2, 0.12, 0.035, M(0xf0d98a), 1.15, 0.4, 0).rotation.z = -0.2; for (const s of LADOS) { bola(g, 0.035, luz(0xffe04a, 1), 1.08, 0.6, s * 0.1); cono(g, 0.016, 0.08, 4, M(0xfff3d6), 1.26, 0.43, s * 0.05).rotation.x = Math.PI; } for (let i = 0; i < 11; i++) { const a = -0.4 + i / 10 * (Math.PI + 0.8); barra(g, [0.95, 0.52 + Math.sin(a) * 0.08, Math.cos(a) * 0.08], [0.82, 0.52 + Math.sin(a) * 0.38, Math.cos(a) * 0.38], 0.035, 0.016, i % 3 === 0 ? r : i % 3 === 1 ? M(0x35d0a0) : d, 4); } },
  india(g, d) { const p = M(0x9a9ba4), o = M(0x7b7c86); bola(g, 0.17, p, 0.98, 0.5, 0); for (const s of LADOS) { const f = bola(g, 0.17, o, 0.9, 0.52, s * 0.2); f.scale.x = 0.25; barra(g, [1.08, 0.4, s * 0.08], [1.32, 0.42, s * 0.12], 0.026, 0.004, M(0xfff3d6), 5); bola(g, 0.022, M(0x1b130a), 1.12, 0.55, s * 0.09); } barra(g, [1.1, 0.45, 0], [1.26, 0.22, 0], 0.07, 0.05, p, 7); barra(g, [1.26, 0.22, 0], [1.44, 0.3, 0], 0.05, 0.035, p, 7); talud(g, 0.14, 0.14, 0.2, 0.08, 0.07, d, 1.02, 0.63, 0).rotation.z = -0.3; bola(g, 0.03, luz(0xff5a9a, 0.7), 1.1, 0.64, 0); },
  orcos(g) { const h = M(0xefe4c8), q = en(g, 1.0, 0, Math.PI / 2, 1, 0.55); calavera(q, 0.17, 0, 0, 0, luz(0xff7a1e, 1.3)); for (const s of LADOS) { barra(q, [s * 0.13, 0.07, 0], [s * 0.36, 0.12, 0], 0.06, 0.045, h, 6); barra(q, [s * 0.36, 0.12, 0], [s * 0.42, 0.42, 0.06], 0.045, 0.004, h, 6); } barra(g, [0.72, 0.1, 0], [0.95, 0.42, 0], 0.08, 0.07, M(0x4f3a26), 6); },
  muertos(g) { const q = en(g, 1.0, 0, Math.PI / 2, 1, 0.6), n = M(0x25242b); calavera(q, 0.15, 0, 0, 0); talud(q, 0.44, 0.24, 0.2, 0.12, 0.42, n, 0, -0.2, -0.13); barra(g, [0.72, 0.1, 0], [0.95, 0.45, 0], 0.1, 0.08, n, 6); for (const s of LADOS) { const f = cono(g, 0.06, 0.24, 6, luz(0x6dff9a, 1), 0.82, 0.4, s * 0.26); f.scale.z = 0.8; barra(g, [0.8, 0.2, s * 0.12], [0.82, 0.4, s * 0.26], 0.02, 0.02, M(0xe6dfc8), 5); } },
  elfos(g, d) { const b = M(0xf8faf4); barra(g, [0.78, 0.1, 0], [1.02, 0.34, 0], 0.11, 0.075, b, 8); barra(g, [1.02, 0.34, 0], [0.96, 0.66, 0], 0.075, 0.055, b, 8); barra(g, [0.96, 0.66, 0], [1.08, 0.82, 0], 0.055, 0.06, b, 8); bola(g, 0.085, b, 1.1, 0.83, 0); cono(g, 0.04, 0.15, 6, M(0xf2a43a), 1.22, 0.74, 0).rotation.z = -Math.PI / 2 - 0.2; for (const s of LADOS) { bola(g, 0.016, M(0x14100c), 1.15, 0.86, s * 0.06); for (let i = 0; i < 4; i++) { const f = barra(g, [0.8, 0.2, s * 0.14], [0.2 - i * 0.02, 0.62 - i * 0.12, s * 0.42], 0.06, 0.02, b, 4); f.scale.z = 0.5; } } barra(g, [1.02, 0.86, 0], [1.02, 0.98, 0], 0.03, 0.004, d, 5); },
};
// Lo que salta en la cresta, de largo 1. Mira a +x.
const pez = (g, cuerpo, aleta, panza, alto = 0.62) => {
  const c = bola(g, 0.22, cuerpo, 0, 0, 0, alto * 1.4); c.scale.x = 2.1; c.scale.z = 0.8; const p = bola(g, 0.2, panza, 0.04, -0.05, 0, alto * 1.3); p.scale.x = 1.9; p.scale.z = 0.76;
  for (const s of LADOS) { barra(g, [-0.4, 0, 0], [-0.68, s * 0.2, 0], 0.07, 0.02, aleta, 4).scale.z = 0.35; barra(g, [0.12, -0.06, s * 0.14], [-0.06, -0.14, s * 0.34], 0.06, 0.015, aleta, 4); }
  return c;
};
const SALTAN = {
  roma(g) { const b = M(0xf4fbff), c = M(0xbfe4f5); barra(g, [-0.3, -0.25, 0], [0.05, 0.02, 0], 0.22, 0.2, b, 7); barra(g, [0.02, 0, 0], [0.22, 0.42, 0], 0.17, 0.1, b, 7); talud(g, 0.3, 0.13, 0.2, 0.1, 0.13, b, 0.36, 0.38, 0).rotation.z = -0.35; for (const s of LADOS) { cono(g, 0.03, 0.1, 4, b, 0.22, 0.5, s * 0.05); bola(g, 0.02, M(0x1f5f86), 0.34, 0.48, s * 0.07); barra(g, [0.12, -0.02, s * 0.1], [0.42, 0.02, s * 0.12], 0.06, 0.045, b, 5); barra(g, [0.42, 0.02, s * 0.12], [0.38, -0.2, s * 0.12], 0.045, 0.04, c, 5); } for (let i = 0; i < 6; i++) barra(g, [0.2 - i * 0.05, 0.5 - i * 0.09, 0], [0.0 - i * 0.07, 0.6 - i * 0.09, Math.sin(i) * 0.06], 0.06, 0.008, c, 4); },
  egipto(g) { const v = M(0x5f7f3a), p = M(0xd8cf92); talud(g, 0.8, 0.6, 0.3, 0.2, 0.17, v, -0.05, -0.08, 0); talud(g, 0.42, 0.3, 0.2, 0.12, 0.08, v, 0.5, 0.02, 0).rotation.z = 0.22; talud(g, 0.4, 0.3, 0.18, 0.13, 0.05, p, 0.5, -0.08, 0).rotation.z = -0.12; barra(g, [-0.4, 0, 0], [-0.85, 0.1, 0], 0.11, 0.015, v, 5); for (let i = 0; i < 6; i++) for (const s of LADOS) cono(g, 0.03, 0.07, 4, M(0x3f5a26), 0.22 - i * 0.12, 0.08, s * 0.06); for (const s of LADOS) { bola(g, 0.035, luz(0xffd23a, 0.9), 0.33, 0.13, s * 0.07); for (let i = 0; i < 3; i++) cono(g, 0.014, 0.05, 4, M(0xfff3d6), 0.46 + i * 0.08, -0.02, s * 0.075); barra(g, [0.12, -0.02, s * 0.14], [0.2, -0.16, s * 0.28], 0.05, 0.035, v, 5); } },
  china(g) { const r = M(0xe8431c), b = M(0xfff4ea); pez(g, r, M(0xff9a5a), b); bola(g, 0.1, b, -0.05, 0.14, 0.03, 0.5).scale.x = 1.8; barra(g, [0.1, 0.14, 0], [-0.14, 0.3, 0], 0.09, 0.02, r, 4).scale.z = 0.3; for (const s of LADOS) { bola(g, 0.03, M(0x14100c), 0.36, 0.06, s * 0.1); barra(g, [0.44, -0.04, s * 0.03], [0.52, -0.14, s * 0.1], 0.012, 0.002, b, 4); } },
  maya(g) { const j = [M(0x12906a), M(0x35d0a0)]; for (let i = 0; i < 9; i++) { const a = Math.PI * (0.02 + i * 0.115); bola(g, 0.13 - i * 0.008, j[i % 2], Math.cos(a) * 0.45 - 0.05, Math.sin(a) * 0.4 - 0.25, 0); } talud(g, 0.3, 0.18, 0.2, 0.12, 0.12, j[0], 0.5, -0.22, 0).rotation.z = -0.3; for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI; barra(g, [0.4, -0.12, 0], [0.3, -0.1 + Math.sin(a) * 0.26, Math.cos(a) * 0.26], 0.035, 0.015, M(i % 2 ? 0xd8352a : 0xf2c84b), 4); } for (const s of LADOS) bola(g, 0.028, luz(0xffe04a, 1), 0.52, -0.1, s * 0.08); },
  india(g) { const c = [M(0xffb8d0), M(0xf07aa6)]; for (const [n, l, y, k] of [[9, 0.44, 0.12, 0], [7, 0.33, 0.3, 1]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + k * 0.3, p = [Math.cos(a) * l * 0.55, y * 0.45 - 0.1, Math.sin(a) * l * 0.55]; barra(g, [Math.cos(a) * 0.06, -0.12, Math.sin(a) * 0.06], p, 0.04, 0.095, c[k], 5); barra(g, p, [Math.cos(a) * l, y, Math.sin(a) * l], 0.095, 0.004, c[k], 5); } cil(g, 0.1, 0.07, 0.12, 9, oro(), 0, -0.08, 0); bola(g, 0.07, luz(0xffd23a, 0.7), 0, 0.08, 0); },
  orcos(g) { const p = M(0x59636b), b = M(0xd8dcd4); pez(g, p, p, b, 0.7); barra(g, [0.06, 0.16, 0], [-0.12, 0.46, 0], 0.13, 0.015, p, 4).scale.z = 0.3; for (const s of LADOS) { bola(g, 0.026, luz(0xff5a1e, 1), 0.34, 0.08, s * 0.11); for (let i = 0; i < 4; i++) cono(g, 0.02, 0.07, 4, M(0xfff3d6), 0.24 + i * 0.05, -0.13, s * (0.1 - i * 0.02)); } caja(g, 0.2, 0.03, 0.16, M(0x7a1f18), 0.3, -0.12, 0); },
  muertos(g) { const h = M(0xe6dfc8), v = luz(0x6dff9a, 1.2); barra(g, [0.2, 0, 0], [-0.55, 0.02, 0], 0.035, 0.02, h, 5); for (let i = 0; i < 6; i++) for (const s of LADOS) barra(g, [0.12 - i * 0.1, 0, 0], [0.04 - i * 0.1, s * (0.24 - i * 0.028), 0], 0.018, 0.005, h, 4); talud(g, 0.34, 0.12, 0.2, 0.12, 0.14, h, 0.36, 0, 0); talud(g, 0.3, 0.12, 0.18, 0.1, 0.05, h, 0.34, -0.13, 0).rotation.z = -0.2; for (const s of LADOS) { bola(g, 0.04, v, 0.36, 0.08, s * 0.09); barra(g, [-0.55, 0.02, 0], [-0.74, s * 0.2, 0], 0.03, 0.006, h, 4); } },
  elfos(g) { const c = M(0x7fd0e8), b = M(0xf4fbff); pez(g, c, c, b, 0.62); barra(g, [0.4, -0.02, 0], [0.62, -0.05, 0], 0.07, 0.03, c, 6); barra(g, [0.02, 0.14, 0], [-0.14, 0.32, 0], 0.08, 0.01, c, 4).scale.z = 0.3; for (const s of LADOS) bola(g, 0.022, M(0x14303c), 0.36, 0.05, s * 0.12); cono(g, 0.025, 0.2, 5, luz(0xe8fff0, 0.8), 0.42, 0.1, 0).rotation.z = -0.7; },
};

// agua: [hondo, claro, espuma]. gotas: lo que salpica.
export const MAREAS = {
  roma: { nombre: 'Los caballos de espuma', nota: 'La trirreme del águila corre en la cresta entre caballos blancos hechos de espuma.', agua: [0x123f7a, 0x2f86c8, 0xf4fbff] },
  egipto: { nombre: 'La crecida del gran río', nota: 'La barca solar sube con una crecida turquesa y dorada, llena de cocodrilos.', agua: [0x0f6a72, 0x35b8a4, 0xfff0c4] },
  china: { nombre: 'El junco del dragón', nota: 'El junco del dragón baja por la ola entre carpas rojas que saltan.', agua: [0x14507f, 0x3aa6cf, 0xf4fbff] },
  maya: { nombre: 'La serpiente del mar', nota: 'Agua de jade, la canoa de la serpiente emplumada y serpientes que entran y salen de la ola.', agua: [0x0a6a5a, 0x2fd0a8, 0xeafff2] },
  india: { nombre: 'La ola de los lotos', nota: 'Una ola violeta y rosada cubierta de lotos, con el barco del elefante arriba.', agua: [0x4a2f86, 0xa46ac8, 0xffe4f0] },
  orcos: { nombre: 'La marejada negra', nota: 'Agua turbia, la balsa del cráneo con cuernos y tiburones con hambre.', agua: [0x23382c, 0x5f7a4a, 0xe4e0c4] },
  muertos: { nombre: 'La marea de las almas', nota: 'Oscurece. Un barco encapuchado viene sobre agua verde que brilla, con peces de puro hueso.', agua: [0x0b2a26, 0x1fa071, 0xc4ffdc], noche: 0.5 },
  elfos: { nombre: 'La ola de plata', nota: 'La nave del cisne se desliza sobre agua clara, escoltada por delfines con cuerno de luz.', agua: [0x2f7f9c, 0x8fe0e4, 0xffffff] },
};
for (const civ in MAREAS) Object.assign(MAREAS[civ], { mascaron: MASCARONES[civ], salta: SALTAN[civ], gotas: [MAREAS[civ].agua[2], MAREAS[civ].agua[1], 0xffffff] });
