// Marcos en 3D para el panel y el recuadro de cada jugador. Se modelan con piezas de verdad, con luz y sombra,
// y se dibujan de frente y sin perspectiva, así en pantalla quedan planos como una ilustración.
// El dibujo se escapa del rectángulo: un remate en las esquinas de arriba, una tira que baja por cada costado
// y una figura grande que se abre hacia afuera en las de abajo.
// Las medidas son píxeles: x = 0 es el borde del panel y lo negativo queda afuera; y = 0 es el borde de abajo.

import * as THREE from 'three';
import { anotar, apagar } from './dibujantes.js';
import { M, poner, caja, cil, cono } from './modelos.js';
import { bola, torno, barra, en } from './construcciones.js';

const TAU = Math.PI * 2;
export const FUERA = { x: 175, arriba: 80, abajo: 44 };

// ---------- Materiales

const guardados = new Map();
const mat = (color, o) => {
  const k = color + JSON.stringify(o);
  if (!guardados.has(k)) guardados.set(k, M(color, o));
  return guardados.get(k);
};
const metal = color => mat(color, { metalness: 0.35, roughness: 0.38 });
const oro = () => metal(0xf0b93a);
const luz = (color, f = 1) => mat(color, { emissive: color, emissiveIntensity: f });
const NEGRO = () => M(0x17130f);

// ---------- Formas

const v3 = p => new THREE.Vector3(p[0], p[1], p[2] || 0);
const curva = pts => new THREE.CatmullRomCurve3(pts.map(v3), false, 'centripetal');
// Tubo de grosor variable a lo largo de una curva. r: número o función de 0 a 1.
export function tubo(g, pts, r, m, { n = 40, seg = 8 } = {}) {
  const c = Array.isArray(pts) ? curva(pts) : pts, f = c.computeFrenetFrames(n), pos = [], idx = [];
  const radio = typeof r === 'function' ? r : () => r;
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n), k = Math.max(0.01, radio(i / n));
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * TAU, x = Math.cos(a) * k, y = Math.sin(a) * k;
      pos.push(p.x + f.normals[i].x * x + f.binormals[i].x * y, p.y + f.normals[i].y * x + f.binormals[i].y * y, p.z + f.normals[i].z * x + f.binormals[i].z * y);
      if (i < n) { const q = i * seg + j, s = i * seg + ((j + 1) % seg); idx.push(q, s, q + seg, s, s + seg, q + seg); }
    }
  }
  for (const [fila, giro] of [[0, 1], [n, 0]]) {
    const p = c.getPointAt(fila / n), centro = pos.length / 3;
    pos.push(p.x, p.y, p.z);
    for (let j = 0; j < seg; j++) { const q = fila * seg + j, s = fila * seg + ((j + 1) % seg); idx.push(...(giro ? [centro, s, q] : [centro, q, s])); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const malla = poner(g, geo, m);
  malla.userData.curva = c;
  return malla;
}
// Silueta recortada con espesor y canto biselado, mirando al frente.
export function placa(g, pts, prof, m, x = 0, y = 0, z = 0, giro = 0, s = 1) {
  const f = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const geo = new THREE.ExtrudeGeometry(f, { depth: prof, bevelEnabled: true, bevelThickness: prof * 0.4, bevelSize: Math.min(1.6, prof * 0.4), bevelSegments: 1 });
  const o = poner(g, geo, m, x, y, z);
  o.rotation.z = giro;
  o.scale.setScalar(s);
  return o;
}
// Pluma, pétalo u hoja: nace en el origen y apunta hacia arriba. Con nervio al medio, para que tome luz de dos lados.
export function pluma(g, largo, ancho, m, x, y, z, giro, { punta = 0.7, alto = ancho * 0.28 } = {}) {
  const perfil = [[0, 0.12], [0.2, 0.62], [punta * 0.75, 1], [punta, 0.86], [1, 0.02]], pos = [];
  for (let i = 0; i < perfil.length - 1; i++) {
    const [u1, w1] = perfil[i], [u2, w2] = perfil[i + 1], h = u => alto * Math.sin(Math.min(1, u + 0.15) * Math.PI * 0.8);
    for (const s of [1, -1]) {
      const a = [s * w1 * ancho / 2, u1 * largo, 0], b = [s * w2 * ancho / 2, u2 * largo, 0], c = [0, u2 * largo, h(u2)], d = [0, u1 * largo, h(u1)];
      for (const t of s > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) pos.push(...t);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const o = poner(g, geo, m, x, y, z);
  o.rotation.z = giro;
  return o;
}
export const cuerno = (g, pts, r, m) => tubo(g, pts, u => r * (1 - u * 0.96), m, { n: 14, seg: 7 });
function grupo(g, x, y, z = 0, s = 1, giro = 0) { const q = en(g, x, z, 0, s, y); q.rotation.z = giro; return q; }
const barraX = (g, w, h, m, y, z = 0, d = h) => caja(g, w, h, d, m, w / 2, y - h / 2, z);
// Pone algo cada tantos píxeles a lo largo del riel de arriba o de abajo.
const cada = (w, paso, fn) => { const n = Math.max(1, Math.round(w / paso)); for (let i = 0; i < n; i++) fn(((i + 0.5) * w) / n, i, w / n); };
const alLargo = (malla, n, fn, desde = 0, hasta = 1) => {
  const c = malla.userData.curva;
  for (let i = 0; i < n; i++) { const u = desde + ((hasta - desde) * i) / (n - 1), p = c.getPointAt(u), t = c.getTangentAt(u); fn(p, Math.atan2(t.y, t.x), i, u); }
};
const flama = (g, x, y, z, s, c1, c2) => {
  for (const [dx, a, e, c] of [[-5, 0.35, 0.75, c1], [5, -0.4, 0.7, c1], [0, 0, 1, c1], [0, 0.05, 0.6, c2]]) pluma(g, 34 * e * s, 15 * e * s, luz(c, 0.9), x + dx * s, y, z + (c === c2 ? 5 * s : 0), a, { punta: 0.45 });
};

// ---------- No-muertos: huesos y calaveras

const HUESO = () => M(0xf0e4c4), HUESO2 = () => M(0xcdbd94);
function hueso(g, a, b, r) {
  barra(g, a, b, r, r, HUESO(), 7);
  const d = v3(b).sub(v3(a)).normalize(), nx = -d.y, ny = d.x;
  for (const p of [a, b]) for (const s of [1, -1]) bola(g, r * 1.45, HUESO(), p[0] + nx * r * 1.05 * s, p[1] + ny * r * 1.05 * s, p[2] || 0);
}
export function calavera(g, x, y, z, s, giro = 0, vuelta = 0, { cuernos = false } = {}) {
  const q = grupo(g, x, y, z, s, giro); q.rotation.y = vuelta;
  const c = poner(q, new THREE.IcosahedronGeometry(1, 2), HUESO(), 0, 0.28, 0); c.scale.set(0.98, 0.92, 0.95);
  const cara = poner(q, new THREE.CylinderGeometry(0.72, 0.5, 0.72, 8), HUESO(), 0, -0.38, 0.22); cara.scale.z = 0.85;
  for (const k of [1, -1]) {
    const p = bola(q, 0.27, HUESO(), k * 0.58, -0.22, 0.52, 0.7); p.rotation.z = -k * 0.5;
    const o = poner(q, new THREE.IcosahedronGeometry(0.31, 1), NEGRO(), k * 0.37, 0.1, 0.72); o.scale.set(1, 0.95, 0.6); o.rotation.z = -k * 0.25;
    bola(q, 0.125, luz(0x4dffa0, 1.4), k * 0.36, 0.07, 0.93);
    barra(q, [k * 0.1, 0.36, 0.86], [k * 0.68, 0.46, 0.64], 0.1, 0.09, HUESO(), 5);
    if (cuernos) cuerno(q, [[k * 0.6, 0.75, 0.1], [k * 1.15, 1.05, 0.1], [k * 1.35, 1.6, 0.15], [k * 1.1, 2.05, 0.2]], 0.24, M(0x3b3742));
  }
  const n = poner(q, new THREE.ConeGeometry(0.13, 0.27, 3), NEGRO(), 0, -0.24, 0.86); n.scale.z = 0.5;
  caja(q, 0.8, 0.2, 0.3, NEGRO(), 0, -0.78, 0.36);
  for (let i = -2; i <= 2; i++) { caja(q, 0.135, 0.17, 0.12, HUESO(), i * 0.16, -0.74, 0.56 - Math.abs(i) * 0.05); caja(q, 0.125, 0.14, 0.12, HUESO2(), i * 0.15, -0.92, 0.53 - Math.abs(i) * 0.05); }
  const m = poner(q, new THREE.CylinderGeometry(0.5, 0.36, 0.26, 8), HUESO2(), 0, -1.03, 0.2); m.scale.z = 0.8;
  barra(q, [0.3, 1.13, 0.42], [0.42, 0.8, 0.72], 0.035, 0.03, NEGRO(), 4); barra(q, [0.42, 0.8, 0.72], [0.28, 0.62, 0.85], 0.03, 0.015, NEGRO(), 4);
  return q;
}
const cristal = (g, x, y, z, s, giro, c = 0x3fe08a) => { const q = grupo(g, x, y, z, s, giro); torno(q, [[0.001, -0.2], [0.3, 0], [0.34, 0.9], [0.001, 1.5]], luz(c, 0.55), 0, 0, 0, 6); };

const muertos = {
  riel(g, w, h) {
    for (const y of [0, h]) cada(w - 30, 62, (x, i, p) => { const c = 15 + x; hueso(g, [c - p / 2 + 5, y, 0], [c + p / 2 - 5, y, 0], 3.1); if (i) bola(g, 2.6, luz(0x4dffa0, 1.2), c - p / 2, y, 4); });
  },
  lado(g, h) {
    const col = tubo(g, [[-6, h - 4, 0], [-15, h * 0.8, 0], [-9, h * 0.58, 0], [-20, h * 0.4, 0], [-52, h * 0.22, -10], [-105, 26, -14], [-150, 42, -10]], u => 5.5 + Math.sin(u * 3) * 0.6, M(0x5a4a52), { n: 40 });
    alLargo(col, Math.round(h / 9) + 9, (p, a, i, u) => {
      const q = grupo(g, p.x, p.y, p.z, 1 - Math.max(0, u - 0.8) * 1.8, a + Math.PI / 2);
      const c = poner(q, new THREE.CylinderGeometry(9.5, 7.5, 7, 8), HUESO()); c.scale.z = 0.9;
      cuerno(q, [[-6, 0, 2], [-16, 3, 3], [-22, -4, 2]], 4, HUESO()); cuerno(q, [[6, 0, 2], [13, 2, 3], [17, -3, 2]], 3.6, HUESO2());
    });
    // Costillas que abrazan a la calavera grande.
    for (let i = 0; i < 4; i++) for (const k of [1, -1]) if (k < 0 || i < 2) {
      const y = 78 - i * 13, a = 34 - i * 2;
      tubo(g, [[-60, y + 6, -26], [-60 + k * a * 0.9, y + 12, -20], [-60 + k * (a + 16), y - 4, -10], [-60 + k * (a + 9), y - 24, 0]], u => 4.8 - u * 2.6, i % 2 ? HUESO2() : HUESO(), { n: 16, seg: 7 });
    }
    hueso(g, [-128, 72, -30], [-14, -22, -24], 6.5); hueso(g, [-118, -20, -28], [-26, 84, -34], 6);
    for (const [x, y, s, a] of [[-138, 22, 17, 0.5], [-152, 14, 12, 0.95], [-126, 52, 13, 0.25], [-96, -22, 12, 2.2]]) cristal(g, x, y, -12, s, a);
    calavera(g, -112, 10, 12, 21, 0.28, -0.4); calavera(g, -20, 2, 6, 15, -0.2, 0.35);
    calavera(g, -64, 24, 30, 33, 0.06, -0.12);
    flama(g, -64, 58, 2, 1.15, 0x2fd07a, 0xc8ffd8);
    // Remate de arriba.
    hueso(g, [-34, h - 16, -10], [24, h + 26, -10], 5); hueso(g, [-36, h + 24, -14], [22, h - 18, -14], 5);
    calavera(g, -7, h + 6, 18, 19, 0.05, -0.15, { cuernos: true });
  },
};

// ---------- Orcos: troncos, hierro, colmillos y hachas

const VERDE = () => M(0x6fa03c), HIERRO = () => metal(0x6b727c), MARFIL = () => M(0xf3e6c6);
function hacha(g, x, y, z, giro, s) {
  const q = grupo(g, x, y, z, s, giro);
  barra(q, [0, -46, 0], [0, 52, 0], 3.4, 3, M(0x6b4022), 7);
  for (let i = 0; i < 5; i++) { const a = poner(q, new THREE.TorusGeometry(3.8, 1.1, 5, 8).rotateX(Math.PI / 2), M(0xc9a06a), 0, -34 + i * 5, 0); a.rotation.z = 0.25; }
  for (const k of [1, -1]) {
    placa(q, [[2, 24], [14, 28], [29, 42], [34, 24], [29, 4], [14, 18], [2, 20]].map(p => [p[0] * k, p[1] + 6]), 4, metal(0x8c949e), 0, 0, -2);
    placa(q, [[27, 40], [36, 46], [41, 24], [36, 0], [27, 6], [32, 24]].map(p => [p[0] * k, p[1] + 6]), 2.4, metal(0xe2e8ee), 0, 0, -1.2);
  }
  caja(q, 11, 18, 11, HIERRO(), 0, 20, 0); cono(q, 5, 15, 6, metal(0xe2e8ee), 0, 50, 0);
}
export function caraOrco(g, x, y, z, s, vuelta = 0) {
  const q = grupo(g, x, y, z, s); q.rotation.y = vuelta;
  const c = poner(q, new THREE.IcosahedronGeometry(1, 2), VERDE(), 0, 0.15, 0); c.scale.set(0.92, 0.95, 0.9);
  const m = poner(q, new THREE.CylinderGeometry(0.72, 0.6, 0.72, 8), VERDE(), 0, -0.55, 0.2); m.scale.z = 0.95;
  const labio = poner(q, new THREE.CylinderGeometry(0.52, 0.48, 0.34, 8), M(0x86b850), 0, -0.68, 0.46); labio.scale.z = 0.8;
  caja(q, 0.8, 0.1, 0.12, M(0x2a120c), 0, -0.52, 0.84);
  for (const k of [1, -1]) {
    placa(q, [[0, 0.16], [0.75, 0.42], [0.5, -0.02], [0, -0.22]].map(p => [p[0] * k, p[1]]), 0.12, VERDE(), k * 0.8, 0.02, -0.05);
    const ceja = barra(q, [k * 0.08, 0.12, 0.92], [k * 0.72, 0.42, 0.6], 0.17, 0.13, M(0x5c8a30), 6);
    const ojo = bola(q, 0.14, luz(0xffc82a, 0.8), k * 0.33, 0.06, 0.8); ojo.scale.set(1.25, 0.7, 0.7); bola(q, 0.055, luz(0xc01c10, 0.6), k * 0.31, 0.06, 0.91);
    cuerno(q, [[k * 0.36, -0.68, 0.76], [k * 0.45, -0.4, 0.98], [k * 0.42, -0.05, 1.0]], 0.13, MARFIL());
    barra(q, [k * 0.6, -0.05, 0.72], [k * 0.72, -0.42, 0.62], 0.05, 0.04, M(0xc23a1e), 4); barra(q, [k * 0.74, -0.02, 0.58], [k * 0.84, -0.36, 0.44], 0.05, 0.04, M(0xc23a1e), 4);
    cuerno(q, [[k * 0.72, 0.62, 0], [k * 1.4, 0.72, 0], [k * 1.72, 1.2, 0.05], [k * 1.5, 1.75, 0.1]], 0.27, MARFIL());
    poner(q, new THREE.CylinderGeometry(0.31, 0.31, 0.16, 8).rotateZ(Math.PI / 2), HIERRO(), k * 0.8, 0.64, 0);
  }
  const nariz = bola(q, 0.21, M(0x86b850), 0, -0.2, 0.92, 0.75); nariz.scale.x = 1.35;
  const casco = poner(q, new THREE.SphereGeometry(1.03, 10, 5, 0, TAU, 0, Math.PI * 0.42), HIERRO(), 0, 0.24, 0); casco.scale.set(0.95, 0.95, 0.95);
  const aro = poner(q, new THREE.TorusGeometry(0.93, 0.1, 6, 14).rotateX(Math.PI / 2), metal(0x4a4f58), 0, 0.5, 0); aro.scale.set(1, 1, 0.98);
  for (let i = -2; i <= 2; i++) bola(q, 0.075, metal(0xd8dce2), Math.sin(i * 0.5) * 0.99, 0.5, Math.cos(i * 0.5) * 0.99);
  cono(q, 0.2, 0.62, 6, metal(0xd8dce2), 0, 1.12, 0); for (const k of [1, -1]) { const p = cono(q, 0.14, 0.42, 6, metal(0xd8dce2), k * 0.42, 0.98, 0.1); p.rotation.z = -k * 0.4; }
}
const orcos = {
  riel(g, w, h) {
    for (const y of [0, h]) {
      poner(g, new THREE.CylinderGeometry(4.6, 4.6, w - 10, 8).rotateZ(Math.PI / 2), M(0x7a4a26), w / 2, y, 0);
      cada(w - 60, 74, x => { caja(g, 12, 12.5, 12.5, HIERRO(), x + 30, y - 6.2, 0); bola(g, 1.9, metal(0xd8dce2), x + 30, y, 7); cuerno(g, [[x + 30, y, 0], [x + 32, y + (y ? 9 : -9), 2], [x + 30, y + (y ? 17 : -17), 3]], 3.4, MARFIL()); });
    }
  },
  lado(g, h) {
    const t = tubo(g, [[-8, h + 6, 0], [-13, h * 0.72, 0], [-9, h * 0.45, 0], [-22, h * 0.22, -8], [-34, 4, -14]], u => 9 + Math.sin(u * 17) * 0.9 + u * 3, M(0x7a4a26), { n: 26, seg: 8 });
    alLargo(t, 4, (p, a, i) => {
      const b = poner(g, new THREE.CylinderGeometry(12, 12, 10, 8), HIERRO(), p.x, p.y, p.z); b.rotation.z = a + Math.PI / 2;
      for (const k of [-0.6, 0.6]) bola(g, 2, metal(0xd8dce2), p.x + k * 9, p.y, p.z + 11);
      cuerno(g, [[p.x - 8, p.y, 2], [p.x - 25, p.y + 2, 4], [p.x - 33, p.y + 15, 6]], 6, MARFIL());
    }, 0.16, 0.78);
    for (let i = 0; i < 5; i++) { const p = t.userData.curva.getPointAt(0.52 + i * 0.022), a = poner(g, new THREE.TorusGeometry(10.5, 1.8, 5, 10).rotateX(Math.PI / 2), M(0xd0a868), p.x, p.y, p.z); a.rotation.z = -0.25; }
    hacha(g, -112, 34, -30, 0.85, 1.05); hacha(g, -50, 62, -38, -0.5, 0.95);
    for (const [x, y, a] of [[-148, 0, 1.15], [-132, -16, 1.7], [-18, -14, -1.9]]) { const q = grupo(g, x, y, -16, 1, a); cuerno(q, [[0, -20, 0], [6, 4, 0], [0, 30, 0]], 7, MARFIL()); }
    for (const [x, y, r] of [[-108, -8, 17], [-128, -10, 13], [-30, -10, 14], [-88, -18, 12]]) { const b = bola(g, r, M(r % 2 ? 0x8b8378 : 0x746d63), x, y, -6, 0.8); b.rotation.set(r, r, 0); }
    caraOrco(g, -68, 20, 26, 34, -0.12);
    // Arriba: cráneo de bestia con cuernos y plumas.
    for (const [a, c] of [[0.95, 0xa8321f], [0.5, 0xe2772a], [-0.6, 0xe2772a], [-1.0, 0xa8321f]]) pluma(g, 40, 12, M(c), -8, h + 6, -8, a);
    const q = grupo(g, -8, h + 8, 12);
    const c = bola(q, 15, MARFIL(), 0, 4, 0, 0.85); c.scale.z = 0.8;
    placa(q, [[-10, 0], [10, 0], [7, -24], [4, -32], [-4, -32], [-7, -24]], 9, MARFIL(), 0, 0, -1);
    for (const k of [1, -1]) {
      cuerno(q, [[k * 10, 8, 0], [k * 26, 8, 0], [k * 36, 20, 0], [k * 33, 36, 0]], 6.5, M(0xcbb78c));
      const o = bola(q, 4.2, NEGRO(), k * 7.5, 0, 10); o.scale.set(1.2, 0.8, 0.6); bola(q, 1.7, luz(0xff6a1f, 1.3), k * 7.5, 0, 13); bola(q, 1.9, NEGRO(), k * 2.8, -26, 11);
    }
    bola(q, 3, luz(0xe2501f, 0.6), 0, 8, 12);
  },
};

// ---------- Elfos: ramas que se enroscan, hojas, cristal y un ciervo

const RAMA = () => M(0x9a7448), RAMA2 = () => M(0x7a5a36), HOJAS = [0x4fa866, 0x8fd08a, 0x2f8a5a, 0x7cc4d8];
const hojita = (g, x, y, z, a, s, i) => pluma(g, 19 * s, 9.5 * s, M(HOJAS[i % 4]), x, y, z, a, { punta: 0.5 });
function flor(g, x, y, z, s) { for (let i = 0; i < 6; i++) pluma(g, 9 * s, 6 * s, luz(0xe8fbff, 0.25), x, y, z, (i * TAU) / 6, { punta: 0.6 }); bola(g, 2.6 * s, luz(0xffd86a, 0.7), x, y, z + 2); }
const elfos = {
  riel(g, w, h) {
    for (const y of [0, h]) {
      const n = Math.round(w / 34);
      for (const k of [1, -1]) tubo(g, Array.from({ length: n + 1 }, (_, i) => [(i / n) * w, y + (i % 2 ? 4.2 : -4.2) * k, (i % 2 ? 2 : -2) * k]), 2.7, k > 0 ? RAMA() : RAMA2(), { n: n * 6, seg: 6 });
      cada(w - 40, 44, (x, i) => hojita(g, x + 20, y + (y ? 3 : -3), 3, (y ? 0 : Math.PI) + (i % 2 ? 0.75 : -0.75), 0.72, i));
    }
  },
  lado(g, h) {
    const p1 = [[-2, h + 10, 0], [-18, h * 0.8, 6], [-4, h * 0.6, -4], [-22, h * 0.42, 6], [-16, h * 0.22, -4], [-58, 0, 0], [-112, -14, -4], [-150, 8, -4], [-142, 40, 0], [-116, 34, 4], [-124, 16, 6]];
    const p2 = [[-14, h + 4, 0], [-2, h * 0.78, -6], [-20, h * 0.58, 5], [-6, h * 0.4, -5], [-34, h * 0.2, 5], [-86, 24, -8], [-124, 62, -8], [-108, 88, -4], [-90, 74, 0], [-100, 64, 2]];
    const a = tubo(g, p1, u => 5.8 + Math.sin(u * 5) * 1.6 - Math.max(0, u - 0.7) * 11, RAMA(), { n: 90 }), b = tubo(g, p2, u => 4.8 - Math.max(0, u - 0.6) * 7, RAMA2(), { n: 80 });
    alLargo(a, 19, (p, r, i) => hojita(g, p.x, p.y, p.z + 4, r + (i % 2 ? 0.6 : -2.4) - (i % 3) * 0.3, 1 + (i % 3) * 0.16, i));
    alLargo(b, 15, (p, r, i) => hojita(g, p.x, p.y, p.z + 4, r + (i % 2 ? 0.4 : -2.2), 0.9 + (i % 3) * 0.15, i + 1), 0.25);
    for (const [x, y, s] of [[-132, -6, 1.15], [-20, h * 0.5, 1], [-114, 70, 1], [-30, -8, 1.1]]) flor(g, x, y, 14, s);
    // Ciervo de frente.
    const q = grupo(g, -64, 22, 24, 1.05), piel = M(0xe6cfa6), claro = M(0xfff6e4);
    for (const k of [1, -1]) {
      const hc = M(0xf2e6c8);
      tubo(q, [[k * 9, 22, 0], [k * 20, 42, -4], [k * 42, 54, -2], [k * 50, 80, 2]], u => 4.6 - u * 3.8, hc, { n: 18, seg: 7 });
      cuerno(q, [[k * 22, 43, -4], [k * 22, 62, 0], [k * 14, 78, 4]], 3.4, hc); cuerno(q, [[k * 39, 53, -2], [k * 55, 52, 2], [k * 65, 62, 4]], 3.2, hc); cuerno(q, [[k * 46, 66, 0], [k * 36, 74, 3], [k * 33, 88, 5]], 2.8, hc);
      pluma(q, 28, 14, piel, k * 13, 14, -2, -k * 1.25, { punta: 0.55 }); pluma(q, 20, 8, M(0xd89a8a), k * 15, 14, 2, -k * 1.25, { punta: 0.55 });
      const o = bola(q, 3.7, NEGRO(), k * 10, 4, 13); o.rotation.z = k * 0.3; bola(q, 1.2, claro, k * 9.2, 5.6, 16.4);
    }
    const c = bola(q, 17, piel, 0, 8, 0, 1.05); c.scale.z = 0.95;
    const ho = poner(q, new THREE.CylinderGeometry(12.5, 7.5, 34, 8), piel, 0, -11, 5); ho.scale.z = 0.85; ho.rotation.x = -0.15;
    const ce = poner(q, new THREE.CylinderGeometry(4, 4.6, 34, 6), claro, 0, -8, 13); ce.rotation.x = -0.15; ce.scale.z = 0.5;
    bola(q, 7.5, claro, 0, -26, 10, 0.7); const na = bola(q, 4.4, NEGRO(), 0, -23, 16, 0.65); na.scale.x = 1.3;
    torno(q, [[0.01, -9], [5, 0], [0.01, 11]], luz(0x5fe8e0, 0.6), 0, 15, 17, 4);
    for (const k of [1, -1]) tubo(q, [[0, 22, 15], [k * 9, 20, 13], [k * 16, 13, 7]], 1.3, oro(), { n: 10, seg: 5 });
    // Corona de cristal y plata arriba.
    const s = grupo(g, -8, h + 10, 14);
    for (let i = 0; i < 9; i++) pluma(s, 32 - Math.abs(i - 4) * 2.2, 13, i % 2 ? M(0x9fd8ea) : M(0xe8f6fa), 0, 0, -i % 2, (i - 4) * 0.42, { punta: 0.55 });
    for (let i = 0; i < 5; i++) hojita(s, 0, -2, -4, Math.PI + (i - 2) * 0.55, 1.2, i);
    torno(s, [[0.01, -13], [8.5, 0], [0.01, 16]], luz(0x5fe8e0, 0.55), 0, 0, 7, 6); poner(s, new THREE.TorusGeometry(12, 2, 6, 16), oro(), 0, 0, 4);
  },
};

// ---------- Egipto: cobra real, escarabajo alado y disco solar

const egipto = {
  riel(g, w, h) {
    for (const y of [0, h]) {
      barraX(g, w, 9, oro(), y, 0, 8);
      cada(w - 24, 18, (x, i) => caja(g, 10, 5, 4, M([0x1f5fc0, 0x2fa8a0, 0xc2452e][i % 3]), x + 12, y - 2.5, 4));
    }
  },
  lado(g, h) {
    const cu = tubo(g, [[-12, h - 2, 6], [-20, h * 0.82, 4], [-4, h * 0.62, 0], [-22, h * 0.42, 0], [-12, h * 0.24, -4], [-46, 6, -14], [-104, -8, -14], [-146, 4, -10], [-150, 30, -8], [-132, 38, -4]], u => 9.5 - Math.max(0, u - 0.45) * 13, M(0x1f7f8a), { n: 70 });
    alLargo(cu, 26, (p, a, i, u) => { const r = (9.5 - Math.max(0, u - 0.45) * 13) * 0.96, o = poner(g, new THREE.TorusGeometry(r, 1.7, 5, 10).rotateX(Math.PI / 2), i % 2 ? oro() : M(0xc2452e), p.x, p.y, p.z); o.rotation.z = a + Math.PI / 2; }, 0.03, 0.95);
    // Capucha y cabeza de la cobra, con el sol detrás.
    const q = grupo(g, -12, h + 6, 14);
    poner(q, new THREE.CylinderGeometry(19, 19, 5, 24).rotateX(Math.PI / 2), luz(0xe8622a, 0.35), 0, 26, -14); poner(q, new THREE.TorusGeometry(20, 2.8, 6, 26), oro(), 0, 26, -12);
    placa(q, [[-6, -30], [-17, -14], [-22, 4], [-15, 18], [0, 23], [15, 18], [22, 4], [17, -14], [6, -30]], 5, M(0x1f7f8a), 0, 0, -6);
    for (let i = 0; i < 6; i++) { const y = 14 - i * 7.4, w = [11, 14, 14, 11, 8, 6][i]; placa(q, [[-w, 2.4], [w, 2.4], [w * 0.9, -2.4], [-w * 0.9, -2.4]], 2, i % 2 ? M(0x1f5fc0) : oro(), 0, y, 1); }
    const c = bola(q, 9.5, M(0x2f9a9a), 0, 16, 8, 0.8); c.scale.z = 1.25; const ho = bola(q, 6, M(0x2f9a9a), 0, 12, 17, 0.62); ho.scale.x = 1.15;
    for (const k of [1, -1]) { const o = bola(q, 2.5, luz(0xffd23a, 0.8), k * 5.6, 18.5, 16); o.scale.y = 0.8; bola(q, 1, NEGRO(), k * 5.6, 18.5, 18.6); }
    for (const k of [1, -1]) barra(q, [0, 9, 21], [k * 2.6, 2, 24], 0.8, 0.5, luz(0xd8341f, 0.4), 4);
    // Escarabajo con las alas abiertas hacia afuera.
    const e = grupo(g, -68, 24, 20, 1.02), col = [0x1f5fc0, 0xe9b83a, 0x2fa8a0, 0xc2452e];
    for (const k of [1, -1]) for (let f = 0; f < 3; f++) for (let i = 0; i < 7; i++) pluma(e, (k < 0 ? 72 : 46) - f * 15 - i * 2, 13 - f * 1.5, f === 1 ? oro() : M(col[(i + f) % 4]), k * 8, 2 - f, -12 + f * 5, k * (-0.42 - i * 0.235), { punta: 0.82 });
    const cuerpo = poner(e, new THREE.IcosahedronGeometry(1, 2), M(0x1f5fc0), 0, -8, 4); cuerpo.scale.set(17, 22, 13);
    barra(e, [0, 8, 14], [0, -29, 11], 1.4, 1.2, oro(), 5); for (const k of [1, -1]) tubo(e, [[0, 8, 15], [k * 10, 5, 13], [k * 16, -4, 7]], 1.6, oro(), { n: 10, seg: 5 });
    for (const k of [1, -1]) for (let i = 0; i < 3; i++) tubo(e, [[k * 13, 2 - i * 11, 4], [k * 23, -2 - i * 12, 8], [k * 22, -11 - i * 12, 10]], 2, M(0x173f88), { n: 8, seg: 5 });
    const cab = bola(e, 11, M(0x2d6fd2), 0, 14, 5, 0.7); cab.scale.z = 0.9; for (const k of [1, -1]) { bola(e, 2.4, luz(0xffd45a, 0.5), k * 5, 16, 14); tubo(e, [[k * 6, 19, 8], [k * 15, 26, 10], [k * 14, 38, 10]], u => 3 - u * 1.6, M(0x173f88), { n: 10, seg: 6 }); }
    poner(e, new THREE.IcosahedronGeometry(14, 2), luz(0xe8622a, 0.35), 0, 42, 4); poner(e, new THREE.TorusGeometry(16, 2.4, 6, 24), oro(), 0, 42, 4);
    // Flores de loto al pie.
    for (const [x, y, s, a] of [[-140, -14, 1, 0.5], [-112, -26, 0.85, 0.25], [-22, -12, 0.9, -0.3]]) for (let i = 0; i < 5; i++) pluma(g, 27 * s, 12 * s, M(i % 2 ? 0xf6f2e4 : 0x5fb8d8), x, y, 6 + (i % 2) * 3, a + (i - 2) * 0.42, { punta: 0.5 });
  },
};

// ---------- Roma: columna, águila, casco y laureles

const MARMOL = () => M(0xf1ebdd), ROJO = () => M(0xb3261e);
const roma = {
  riel(g, w, h) {
    for (const y of [0, h]) { barraX(g, w, 10, MARMOL(), y, 0, 8); barraX(g, w, 2.6, oro(), y + 5, 1, 10); barraX(g, w, 2.6, oro(), y - 5, 1, 10); cada(w - 30, 26, x => { caja(g, 13, 4.4, 3, ROJO(), x + 15, y - 2.2, 4); }); }
  },
  lado(g, h) {
    // Columna estriada con cinta roja enroscada.
    const x0 = -15, y0 = 34, y1 = h - 14;
    cil(g, 11, 13, y1 - y0, 12, MARMOL(), x0, y0, -4);
    for (let i = -2; i <= 2; i++) barra(g, [x0 + i * 4.6, y0 + 4, 7 - Math.abs(i) * 1.6], [x0 + i * 4, y1 - 2, 6 - Math.abs(i) * 1.4], 1.1, 1, M(0xc9bfa8), 5);
    const vu = (y1 - y0) / 52;
    tubo(g, Array.from({ length: 30 }, (_, i) => { const u = i / 29, a = u * vu * TAU; return [x0 + Math.sin(a) * 14, y1 - u * (y1 - y0), Math.cos(a) * 15 - 4]; }), 3.4, ROJO(), { n: 100, seg: 6 });
    caja(g, 34, 7, 24, MARMOL(), x0, y1, -4); for (const k of [1, -1]) { poner(g, new THREE.TorusGeometry(5.4, 2.6, 6, 14), MARMOL(), x0 + k * 14, y1 - 3, 8); bola(g, 2.4, oro(), x0 + k * 14, y1 - 3, 10); } caja(g, 38, 5, 26, oro(), x0, y1 + 7, -4);
    cil(g, 16, 18, 9, 12, MARMOL(), x0, y0 - 6, -4);
    // Tela que cae y se abre.
    for (let i = 0; i < 6; i++) tubo(g, [[-22, y0 + 26 - i * 5, 0], [-46 - i * 4, 40 - i * 7, -10 - i], [-92 - i * 6, 26 - i * 9, -16], [-136 - i * 3, 34 - i * 11, -18], [-158 + i * 4, 20 - i * 9, -14]], u => 6.5 - u * 2.5, i % 2 ? M(0x8f1c16) : ROJO(), { n: 30, seg: 6 });
    // Águila de alas abiertas.
    const a = grupo(g, -12, h + 24, 14);
    for (const k of [1, -1]) for (let f = 0; f < 2; f++) for (let i = 0; i < 7; i++) pluma(a, 44 - i * 3.2 - f * 15, 10, f ? oro() : metal(0xd29a2a), k * 6, 6 - i * 1.6, f * 4 - 4, -k * (0.62 + i * 0.2), { punta: 0.85 });
    const cu = bola(a, 9, oro(), 0, 0, 2, 1.5); cu.scale.z = 0.9; for (let i = -1; i <= 1; i++) pluma(a, 20, 8, metal(0xd29a2a), 0, -8, 0, Math.PI + i * 0.35, { punta: 0.85 });
    bola(a, 6.2, oro(), -1, 17, 5); cuerno(a, [[-5, 18, 6], [-12, 17.500, 7], [-13, 12, 7]], 3, metal(0xffe08a)); bola(a, 1.2, NEGRO(), -4, 19, 10);
    // Laureles y espadas detrás del casco.
    const q = grupo(g, -68, 20, 18, 1.05);
    for (const k of [1, -1]) { const s = grupo(q, 0, 10, -26, 1, k * 0.92); placa(s, [[-5, 0], [-5.5, 64], [0, 80], [5.500, 64], [5, 0]], 3, metal(0xdfe5ea), 0, 0, 0); caja(s, 24, 6, 7, oro(), 0, -4, 1); caja(s, 6, 20, 6, M(0x6b3a1e), 0, -24, 1); bola(s, 5.5, oro(), 0, -26, 1); }
    for (const k of [1, -1]) for (let i = 0; i < 9; i++) { const t = -1.45 + i * 0.27, R = 46; pluma(q, 21, 10, i % 2 ? oro() : metal(0xc8952c), k * Math.cos(t) * R, Math.sin(t) * R + 6, -8, k > 0 ? t - 0.35 : Math.PI - t + 0.35 - Math.PI, { punta: 0.55 }); pluma(q, 16, 8, metal(0xffd66a), k * Math.cos(t) * (R - 5), Math.sin(t) * (R - 5) + 6, -4, k > 0 ? t + 0.55 : -t - 0.55, { punta: 0.55 }); }
    // Casco de centurión.
    for (let i = 0; i < 15; i++) { const t = -1.45 + i * 0.207; const p = caja(q, 6.6, 20, 11 - Math.abs(i - 7) * 0.3, i % 2 ? ROJO() : M(0xd83a2c), Math.sin(t) * 31, 9 + Math.cos(t) * 28, -2); p.position.y = 9 + Math.cos(t) * 32; p.rotation.z = -t; }
    const ca = poner(q, new THREE.SphereGeometry(27, 12, 6, 0, TAU, 0, Math.PI / 2), oro(), 0, 8, 0); ca.scale.z = 0.95;
    cil(q, 28, 29, 9, 14, metal(0xffd66a), 0, 2, 0);
    for (const k of [1, -1]) { placa(q, [[27, 4], [27, -22], [20, -33], [11, -28], [10, -9], [19, -2], [19, 4]].map(p => [p[0] * k, p[1]]), 6, oro(), 0, 0, 13); bola(q, 2.2, metal(0xfff0b0), k * 21, -16, 22); }
    const fondo = bola(q, 21, NEGRO(), 0, -8, 0, 1); fondo.scale.z = 0.8;
    placa(q, [[-3.500, 6], [3.500, 6], [4.500, -14], [0, -18], [-4.500, -14]], 5, metal(0xffd66a), 0, 0, 19);
    for (const k of [1, -1]) { const o = bola(q, 3, luz(0xfff0c0, 0.7), k * 9, -6, 16); o.scale.y = 0.5; }
    bola(q, 5, luz(0xc8241a, 0.4), 0, 9, 27);
  },
};

// ---------- China: dragón que baja por el costado, farol y nubes

const nube = (g, x, y, z, s) => { const m = M(0xfaf0dc), b = M(0xe8d2b0); for (const [dx, dy, r] of [[-20, 0, 12], [0, 7, 16], [20, 1, 12], [-8, -5, 12], [11, -6, 11]]) { const o = poner(g, new THREE.IcosahedronGeometry(r * s, 2), m, x + dx * s, y + dy * s, z); o.scale.z = 0.6; const t = poner(g, new THREE.TorusGeometry(r * 0.52 * s, 1.5 * s, 5, 14, 4.6), b, x + dx * s, y + dy * s, z + r * 0.62 * s); t.rotation.z = dx; } };
const china = {
  riel(g, w, h) {
    for (const y of [0, h]) { barraX(g, w, 9, M(0xa8231b), y, 0, 8); barraX(g, w, 2.4, oro(), y + 4.8, 1, 10); barraX(g, w, 2.4, oro(), y - 4.8, 1, 10); cada(w - 40, 40, x => { poner(g, new THREE.TorusGeometry(4.4, 1.3, 5, 4), oro(), x + 20, y, 5); caja(g, 12, 1.8, 2, oro(), x + 33, y - 0.9, 4); }); }
  },
  lado(g, h) {
    const jade = M(0x1f9a6e), cr = [[4, h + 4, -8], [-14, h * 0.88, 4], [-24, h * 0.72, 8], [-4, h * 0.58, -4], [-6, h * 0.44, -4], [-30, h * 0.32, 8], [-20, 20, 2], [-28, -12, -6], [-66, -20, -4], [-92, 4, 4], [-84, 34, 8]];
    const cu = tubo(g, cr, u => 5 + u * 13, jade, { n: 90, seg: 9 });
    alLargo(cu, 46, (p, a, i, u) => { const r = 5 + u * 13; pluma(g, r * 1.25, r * 0.75, i % 2 ? luz(0xf2952a, 0.15) : M(0xd8341f), p.x - Math.sin(a) * -r * 0.75, p.y + Math.cos(a) * -r * 0.75, p.z - 2, a + Math.PI - 0.5, { punta: 0.4 }); }, 0.03, 0.93);
    alLargo(cu, 40, (p, a, i, u) => { const r = 5 + u * 13, o = poner(g, new THREE.TorusGeometry(r * 0.62, r * 0.13, 4, 8, Math.PI), i % 2 ? M(0x3fc890) : oro(), p.x, p.y, p.z + r * 0.72); o.rotation.z = a - Math.PI / 2; }, 0.05, 0.92);
    for (let i = 0; i < 5; i++) pluma(g, 30, 11, M(i % 2 ? 0xf2952a : 0xd8341f), 2, h + 2, -10, (i - 2) * 0.5 - 0.6, { punta: 0.45 });
    nube(g, -128, -10, -18, 1.15); nube(g, -30, -14, 10, 0.8); nube(g, -96, -26, 14, 0.75);
    // Cabeza de perfil, mirando hacia afuera.
    const q = grupo(g, -92, 46, 22, 1.18, 0.12);
    for (let i = 0; i < 9; i++) pluma(q, 44 - (i % 2) * 9, 15, M(i % 3 ? 0xd8341f : 0xf2952a), 12, 2, -10 - (i % 2) * 3, -0.15 - i * 0.29, { punta: 0.4 });
    const c = bola(q, 20, jade, 2, 2, 0, 0.92); c.scale.z = 0.85;
    placa(q, [[2, 14], [-14, 11], [-26, 6], [-44, 9], [-52, 3], [-50, -4], [-20, -7], [4, -8]], 15, jade, 0, 0, -8);
    placa(q, [[6, -10], [-16, -13], [-36, -17], [-42, -13], [-45, -20], [-34, -27], [-10, -24], [8, -16]], 13, M(0x188058), 0, 0, -7);
    placa(q, [[2, -7], [-40, -6], [-34, -16], [0, -14]], 9, M(0x8c1610), 0, 0, -6); tubo(q, [[-8, -13, 6], [-34, -13, 7], [-54, -20, 7], [-64, -14, 7]], u => 3.4 - u * 2.4, M(0xe8483a), { n: 14, seg: 6 });
    for (let i = 0; i < 5; i++) { cono(q, 2.6, 8, 4, M(0xfffbe8), -14 - i * 8, -13, 9).rotation.z = Math.PI; if (i < 4) cono(q, 2.3, 7, 4, M(0xfffbe8), -14 - i * 7, -17, 9); }
    bola(q, 6.5, jade, -46, 8, 7, 0.8); bola(q, 2.2, NEGRO(), -50, 9, 12); 
    const o = bola(q, 6, luz(0xffe23a, 0.7), -9, 9, 12, 0.8); o.scale.z = 0.6; bola(q, 2.3, NEGRO(), -11, 9, 16); barra(q, [2, 18, 11], [-20, 12, 13], 3.6, 2, oro(), 6);
    for (const k of [0, 1]) { const z = 6 - k * 14; tubo(q, [[8, 16, z], [18, 30, z], [40, 38, z], [58, 54, z]], u => 5 - u * 3.8, oro(), { n: 16, seg: 7 }); cuerno(q, [[22, 32, z], [24, 46, z], [16, 58, z]], 3.4, oro()); cuerno(q, [[40, 38, z], [54, 36, z], [64, 28, z]], 3, oro()); }
    tubo(q, [[-46, 4, 13], [-60, 14, 14], [-54, 34, 14], [-72, 46, 14]], u => 2.4 - u * 1.7, oro(), { n: 24, seg: 5 }); tubo(q, [[-44, 0, 13], [-62, 0, 14], [-66, -22, 14], [-52, -34, 14]], u => 2.4 - u * 1.7, oro(), { n: 24, seg: 5 });
    for (let i = 0; i < 4; i++) pluma(q, 20, 8, M(0xf2952a), -14 - i * 7, -23, 0, Math.PI + 0.2, { punta: 0.4 });
    // Farol arriba.
    const f = grupo(g, -10, h + 4, 20); const p = poner(f, new THREE.IcosahedronGeometry(17, 2), luz(0xd8281c, 0.35), 0, 0, 0); p.scale.y = 0.86; for (let i = -2; i <= 2; i++) { const a = poner(f, new THREE.TorusGeometry(17.3, 1, 5, 20), oro(), 0, 0, 0); a.rotation.y = i * 0.6; a.scale.y = 0.87; }
    cil(f, 9, 9, 5, 10, oro(), 0, 13, 0); cil(f, 9, 9, 5, 10, oro(), 0, -18, 0); poner(f, new THREE.TorusGeometry(5, 1.4, 5, 12), oro(), 0, 23, 0); for (let i = -1; i <= 1; i++) barra(f, [i * 3, -18, 2], [i * 4.5, -38, 2], 1.8, 2.4, M(0xd8341f), 5);
  },
};

// ---------- Maya: piedra tallada, jade, plumas y jaguar

const PIEDRA = () => M(0xb8b096), JADE = () => mat(0x2fb089, { roughness: 0.35 });
const maya = {
  riel(g, w, h) {
    for (const y of [0, h]) { barraX(g, w, 10, PIEDRA(), y, 0, 8); cada(w - 30, 30, (x, i) => { caja(g, 14, 6, 4, i % 2 ? JADE() : M(0xc8452e), x + 15, y - 3, 4); caja(g, 5, 3, 3, oro(), x + 15, y - 1.5, 7); caja(g, 9, 5, 9, PIEDRA(), x + 30 * 0.5, y + (y ? 4 : -9), 0); }); }
  },
  lado(g, h) {
    // Pila de bloques tallados con una liana.
    const n = Math.max(3, Math.round((h - 40) / 30)), paso = (h - 34) / n;
    for (let i = 0; i < n; i++) {
      const y = 34 + i * paso, w = 27 + (i % 2) * 5; caja(g, w, paso - 2, 20, i % 2 ? PIEDRA() : M(0x9c947c), -15, y, -4); caja(g, w + 4, 3.500, 22, M(0x857d66), -15, y - 1, -4);
      poner(g, new THREE.TorusGeometry(paso * 0.24, 2, 4, 4), i % 2 ? JADE() : M(0xc8452e), -15, y + paso / 2 - 1, 7); bola(g, 3, i % 2 ? oro() : JADE(), -15, y + paso / 2 - 1, 8);
      for (const k of [1, -1]) caja(g, 3.500, paso * 0.45, 3, M(0x857d66), -15 + k * (w / 2 - 4), y + paso * 0.24, 6);
    }
    const li = tubo(g, [[6, h - 4, 8], [-30, h * 0.78, 12], [0, h * 0.56, 12], [-32, h * 0.38, 12], [-14, h * 0.2, 12], [-60, -14, 0], [-120, -22, 0], [-158, 2, -4]], u => 3.6 - u, M(0x3f7a34), { n: 70, seg: 6 });
    alLargo(li, 22, (p, a, i) => pluma(g, 16 + (i % 3) * 4, 10, M(i % 2 ? 0x4fa83c : 0x2f8a3c), p.x, p.y, p.z + 2, a + (i % 2 ? 0.5 : -2.3), { punta: 0.45 }));
    // Tocado de plumas y cabeza de jaguar.
    const q = grupo(g, -68, 18, 18, 1.05), P = [0x1f9a6a, 0x2f7fd0, 0xd8482e, 0x2fc08a];
    for (let f = 0; f < 3; f++) for (let i = 0; i < 13 - f * 2; i++) { const nn = 12 - f * 2, a = (i - nn / 2) * (2.9 / nn); pluma(q, 86 - f * 21 - Math.abs(a) * 7, 15 - f * 2, f === 1 ? M(i % 2 ? 0xf0c24a : 0xe8962a) : M(P[(i + f) % 4]), 0, 8, -24 + f * 7, -a, { punta: 0.78 }); }
    const am = M(0xf0b23a), bl = M(0xfff2d8);
    const c = poner(q, new THREE.IcosahedronGeometry(29, 2), am, 0, 2, 0); c.scale.set(1.05, 0.92, 0.85);
    for (const k of [1, -1]) {
      bola(q, 11, am, k * 23, 24, -2); bola(q, 6.5, M(0x7a3a2a), k * 23, 25, 6);
      const m = bola(q, 11.5, bl, k * 9, -11, 21, 0.85); m.scale.z = 0.9; const ch = bola(q, 12, am, k * 19, -8, 12, 0.9); ch.scale.z = 0.8;
      const o = bola(q, 6, luz(0x9fe84a, 0.45), k * 11.5, 7, 21, 0.75); o.scale.z = 0.6; o.rotation.z = k * 0.35; const pu = bola(q, 2, NEGRO(), k * 11, 7, 25.5, 1.6); pu.scale.z = 0.6;
      barra(q, [k * 4, 9, 25], [k * 19, 16, 18], 2.8, 2, NEGRO(), 5);
      cuerno(q, [[k * 8, -16, 26], [k * 8.500, -26, 28], [k * 7, -34, 27]], 3.6, M(0xffffff));
      for (const [x, y, z, r] of [[22, 12, 13, 3], [27, 2, 9, 3.200], [13, 20, 17, 2.800], [6, 25, 13, 2.500], [25, -8, 14, 2.500], [18, 21, 11, 2.400]]) { const s = bola(q, r, M(0x3a2010), k * x, y, z); s.scale.z = 0.5; }
      for (let i = 0; i < 3; i++) barra(q, [k * 12, -9 - i * 3, 29], [k * 40, -4 - i * 7, 26], 0.7, 0.3, bl, 4);
      poner(q, new THREE.TorusGeometry(8, 3, 6, 12), JADE(), k * 35, -10, 6); bola(q, 4, oro(), k * 35, -10, 8);
    }
    const boca = bola(q, 12, M(0x6a1812), 0, -22, 15, 0.75); boca.scale.z = 0.7; const ma = bola(q, 11, bl, 0, -31, 13, 0.5); ma.scale.z = 0.8; for (const k of [1, -1]) cuerno(q, [[k * 6, -31, 22], [k * 6.500, -24, 24], [k * 6, -20, 24]], 2.2, M(0xffffff));
    placa(q, [[-6, 3], [6, 3], [0, -4]], 5, M(0xc85a5a), 0, -3, 28);
    placa(q, [[-26, 0], [-22, 15], [22, 15], [26, 0]], 8, oro(), 0, 24, 6); for (const x of [-15, 0, 15]) { caja(q, 9, 9, 5, x ? M(0xc8452e) : JADE(), x, 27, 16); }
    // Hojas grandes al pie.
    for (const [x, y, a, s] of [[-122, -8, 1.0, 1.1], [-130, 0, 1.45, 1.2], [-118, -20, 1.9, 1], [-20, -12, -1.4, 0.8], [-30, -20, -2.2, 0.8]]) pluma(g, 48 * s, 24 * s, M(s > 1 ? 0x2f8a3c : 0x4fa83c), x, y, 2, a, { punta: 0.5 });
    // Máscara de jade arriba.
    const t = grupo(g, -12, h + 6, 16);
    for (let i = 0; i < 9; i++) pluma(t, 42 - Math.abs(i - 4) * 3, 11, M(P[i % 4]), 0, 6, -10, (i - 4) * 0.33, { punta: 0.78 });
    placa(t, [[-14, 14], [14, 14], [15, -4], [8, -17], [-8, -17], [-15, -4]], 9, JADE(), 0, 0, -2); caja(t, 32, 7, 14, oro(), 0, 11, 2);
    for (const k of [1, -1]) { caja(t, 8, 5, 3, M(0xfff6e0), k * 6.500, 1, 9); caja(t, 3, 4, 2, NEGRO(), k * 6.500, 1.500, 11); caja(t, 6, 9, 6, oro(), k * 18, -7, 4); } talud3(t); caja(t, 13, 4.500, 3, M(0x8a2418), 0, -12, 9);
  },
};
function talud3(t) { const n = poner(t, new THREE.ConeGeometry(4, 11, 4), JADE(), 0, 0, 10); n.rotation.y = Math.PI / 4; }

// ---------- India: elefante de gala, guirnaldas y loto

const florecita = (g, x, y, z, r, c) => { const o = bola(g, r, M(c), x, y, z, 0.9); bola(g, r * 0.5, M(c === 0xf0762a ? 0xffb52a : 0xf0762a), x, y, z + r * 0.75); return o; };
function loto(g, x, y, z, s, giro = 0) { const q = grupo(g, x, y, z, s, giro); for (let f = 0; f < 3; f++) for (let i = 0; i < 9 - f * 2; i++) { const n = 8 - f * 2; pluma(q, 32 - f * 5, 14 - f, M([0xc23a8a, 0xf07ab4, 0xffc0dc][f]), 0, 0, f * 5, (i - n / 2) * (3.3 / n), { punta: 0.5 }); } for (let i = -1; i <= 1; i++) pluma(q, 22, 14, M(0x2f8a5a), 0, 3, -3, Math.PI + i * 0.9, { punta: 0.55 }); bola(q, 5, oro(), 0, 4, 15); }
const india = {
  riel(g, w, h) {
    for (const y of [0, h]) { barraX(g, w, 8, M(0x9a2a7a), y, 0, 8); barraX(g, w, 2.6, oro(), y + 4.6, 1, 10); barraX(g, w, 2.6, oro(), y - 4.6, 1, 10); cada(w - 24, 17, (x, i) => florecita(g, x + 12, y, 6, 4.200, i % 2 ? 0xf0762a : 0xffb52a)); }
  },
  lado(g, h) {
    const linea = pts => { const c = curva(pts), n = Math.round(c.getLength() / 8.500); for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); if (i % 6 === 5) { bola(g, 5, oro(), p.x, p.y, p.z + 1); } else florecita(g, p.x, p.y, p.z, 5.800, i % 2 ? 0xf0762a : 0xffb52a); } };
    linea([[-2, h, 4], [-22, h * 0.78, 6], [-8, h * 0.6, 4], [-26, h * 0.42, 4], [-14, h * 0.24, 0], [-28, 0, 0], [-72, -26, 4], [-120, -22, 0], [-156, 6, -4]]);
    linea([[-16, h - 6, -6], [-2, h * 0.74, -4], [-24, h * 0.55, -4], [-8, h * 0.36, -6], [-40, h * 0.24, -10], [-104, 34, -22]]);
    for (const [x, y, r] of [[-30, h * 0.42 - 10, 1], [-26, h * 0.78 - 10, 1]]) { barra(g, [x, y + 6, 6], [x - 2, y - 10, 6], 1.2, 1.2, oro(), 5); torno(g, [[0.5, 12], [4, 9], [6, 0], [7.500, -2]], oro(), x - 2, y - 20, 6, 10); bola(g, 2.400, oro(), x - 2, y - 23, 6); }
    loto(g, -132, 4, 4, 1.05, 0.5); loto(g, -110, -18, 16, 0.75, 0.25); loto(g, -20, -10, 14, 0.75, -0.3);
    // Elefante.
    const q = grupo(g, -70, 30, 22, 1.05), gr = M(0x9a9eb0), gr2 = M(0x858a9e), ro = M(0xe2a0b4);
    for (const k of [1, -1]) {
      const f = [[8, 22], [30, 30], [48, 20], [52, -4], [42, -26], [28, -28], [12, -10]].map(p => [p[0] * k, p[1]]);
      placa(q, f, 5, gr2, 0, 0, -14); placa(q, f.map(p => [p[0] * 0.8 + k * 6, p[1] * 0.78 - 1]), 2, ro, 0, 0, -6);
      tubo(q, [[k * 12, -14, 16], [k * 19, -30, 22], [k * 26, -34, 28], [k * 33, -24, 30]], u => 4.8 - u * 3.8, M(0xfff6dc), { n: 14, seg: 7 }); poner(q, new THREE.TorusGeometry(4.800, 1.5, 5, 10), oro(), k * 18, -27, 21);
      const o = bola(q, 3.600, NEGRO(), k * 14, 1, 20); bola(q, 1.200, M(0xffffff), k * 13.500, 2.500, 23); barra(q, [k * 8, 7, 23], [k * 19, 6, 18], 2, 1.600, gr2, 5);
    }
    const c = poner(q, new THREE.IcosahedronGeometry(25, 2), gr, 0, 6, 0); c.scale.set(0.98, 1.05, 0.88); for (const k of [1, -1]) bola(q, 13, gr, k * 9, 21, 0);
    tubo(q, [[0, 0, 18], [0, -20, 27], [-4, -42, 26], [-22, -56, 24], [-42, -48, 24], [-42, -32, 24], [-31, -31, 24]], u => 11.500 - u * 7, gr, { n: 40, seg: 9 });
    const tr = curva([[0, 0, 18], [0, -20, 27], [-4, -42, 26], [-22, -56, 24], [-42, -48, 24]]); for (let i = 2; i < 12; i++) { const p = tr.getPointAt(i / 13), t = tr.getTangentAt(i / 13), o = poner(q, new THREE.TorusGeometry(11.300 - i * 0.55, 0.9, 4, 10).rotateX(Math.PI / 2), gr2, p.x, p.y, p.z); o.rotation.z = Math.atan2(t.y, t.x) + Math.PI / 2; }
    placa(q, [[-19, 26], [19, 26], [13, 6], [0, -12], [-13, 6]], 4, M(0xb0308a), 0, 0, 20); placa(q, [[-12, 22], [12, 22], [8, 6], [0, -4], [-8, 6]], 3, oro(), 0, 0, 24); torno(q, [[0.01, -8], [5, 0], [0.01, 9]], luz(0x2fb8a8, 0.5), 0, 12, 29, 6);
    for (let i = -3; i <= 3; i++) bola(q, 2.6, oro(), i * 6, 27 - Math.abs(i) * 1.6, 23);
    // Cúpula dorada sobre la cabeza.
    cil(q, 19, 21, 5, 12, oro(), 0, 30, 0); cil(q, 15, 15, 7, 12, M(0xb0308a), 0, 35, 0); torno(q, [[16, 0], [19, 6], [17, 15], [8, 24], [2, 30], [1.400, 38], [0.01, 41]], oro(), 0, 42, 0, 14); for (let i = -2; i <= 2; i++) bola(q, 2, luz(0x2fb8a8, 0.4), i * 6.500, 38, 14 - Math.abs(i));
    // Pavo real arriba.
    const p = grupo(g, -10, h + 4, 14);
    for (let f = 0; f < 2; f++) for (let i = 0; i < 11 - f * 2; i++) { const n = 10 - f * 2, a = (i - n / 2) * (2.7 / n), L2 = 46 - f * 13; pluma(p, L2, 11, M(f ? 0x2fb8a8 : 0x1f8a6a), 0, -4, -12 + f * 4, -a, { punta: 0.86 }); const px = Math.sin(a) * L2 * 0.8, py = Math.cos(a) * L2 * 0.8 - 4; bola(p, 4, oro(), px, py, -8 + f * 4); bola(p, 2.6, M(0x1f4fc0), px, py, -5 + f * 4); }
    const cu = bola(p, 8.500, M(0x1f5fd0), 0, -6, 2, 1.2); cu.scale.z = 0.8; tubo(p, [[0, 0, 5], [-2, 10, 8], [-1, 18, 9]], u => 5 - u * 1.4, M(0x1f5fd0), { n: 10 }); bola(p, 4.600, M(0x2f7ff0), -1, 20, 9); cono(p, 1.700, 7, 5, oro(), -6, 16, 11).rotation.z = 1.7; bola(p, 1, NEGRO(), -2.500, 21, 13); for (let i = -1; i <= 1; i++) { barra(p, [-1, 23, 9], [-1 + i * 4, 31, 9], 0.5, 0.5, oro(), 4); bola(p, 1.6, luz(0x2fb8a8, 0.5), -1 + i * 4, 32, 9); }
  },
};

export const MARCOS3D = {
  egipto: { arma: egipto, nota: 'Cobra real que baja enroscada desde el disco solar, y escarabajo de alas abiertas.' },
  roma: { arma: roma, nota: 'Columna con cinta, águila imperial arriba y casco de centurión con laureles y espadas.' },
  china: { arma: china, nota: 'Dragón de jade que baja por el costado y asoma la cabeza entre nubes, con farol arriba.' },
  maya: { arma: maya, nota: 'Bloques tallados con lianas, máscara de jade arriba y jaguar con tocado de plumas.' },
  india: { arma: india, nota: 'Guirnaldas de flores, pavo real arriba y elefante de gala entre lotos.' },
  orcos: { arma: orcos, nota: 'Tronco con hierro y colmillos, cráneo de bestia arriba y orco con hachas cruzadas.' },
  muertos: { arma: muertos, nota: 'Columna de vértebras, calavera con cuernos arriba y un montón de calaveras, costillas y cristales.' },
  elfos: { arma: elfos, nota: 'Ramas que se enroscan, corona de cristal arriba y ciervo de grandes astas.' },
};

// ---------- Dibujo

let r = null, escena = null, cam = null, sol = null;
function preparar() {
  if (r) return;
  anotar('marcos', () => false, () => { apagar(r); r = null; });
  r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setClearColor(0, 0);
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  escena = new THREE.Scene();
  escena.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1.55));
  sol = new THREE.DirectionalLight(0xfff0d6, 2.5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(4096, 2048);
  sol.shadow.radius = 2.5;
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.6;
  const contra = new THREE.DirectionalLight(0x9fc8ff, 0.5);
  contra.position.set(1, -0.4, 0.8);
  escena.add(sol, sol.target, contra);
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1000);
}

// Dibuja el marco de un imperio para un rectángulo de w x h y devuelve un lienzo que lo excede por FUERA * talla.
export function dibujarMarco(civ, w, h, talla = 1) {
  preparar();
  const g = new THREE.Group(), W = w / talla, H = h / talla, m = MARCOS3D[civ].arma;
  m.riel(g, W, H);
  // El lado derecho es el mismo espejado: la luz sigue viniendo de arriba a la izquierda en los dos.
  for (const k of [1, -1]) { const q = new THREE.Group(); m.lado(q, H); if (k < 0) { q.scale.x = -1; q.position.x = W; } g.add(q); }
  escena.add(g);
  Object.assign(cam, { left: -FUERA.x, right: W + FUERA.x, top: H + FUERA.arriba, bottom: -FUERA.abajo });
  cam.position.set(0, 0, 400);
  cam.updateProjectionMatrix();
  const cx = W / 2, cy = H / 2, R = W / 2 + FUERA.x;
  sol.target.position.set(cx, cy, 0);
  sol.position.set(cx - 150, cy + 260, 330);
  Object.assign(sol.shadow.camera, { left: -R, right: R, top: H / 2 + 110, bottom: -H / 2 - 90, near: 10, far: 900 });
  sol.shadow.camera.updateProjectionMatrix();
  const an = Math.round((W + FUERA.x * 2) * talla), al = Math.round((H + FUERA.arriba + FUERA.abajo) * talla);
  r.setPixelRatio(Math.min(2, Math.max(1.5, window.devicePixelRatio || 1)));
  r.setSize(an, al, false);
  r.render(escena, cam);
  const c = document.createElement('canvas');
  c.width = r.domElement.width; c.height = r.domElement.height;
  c.getContext('2d').drawImage(r.domElement, 0, 0);
  Object.assign(c.style, { position: 'absolute', left: `${-FUERA.x * talla}px`, top: `${-FUERA.arriba * talla}px`, width: `${an}px`, height: `${al}px`, pointerEvents: 'none' });
  escena.remove(g);
  g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  return c;
}

// Pone el marco en todos los elementos [data-marco3d] que haya dentro de "raiz", detrás de su contenido.
export function ponerMarcos3d(raiz) {
  for (const el of raiz.querySelectorAll('[data-marco3d]')) {
    if (el.querySelector(':scope > canvas')) continue;
    // Si hace falta se achica lo justo para que lo que sobresale entre a los costados.
    const lado = (el.parentElement.clientWidth - el.offsetWidth) / 2;
    const c = dibujarMarco(el.dataset.marco3d, el.offsetWidth, el.offsetHeight, Math.min(Number(el.dataset.talla) || 1, Math.max(0.2, lado / FUERA.x)));
    el.prepend(c);
  }
}
