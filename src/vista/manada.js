// La manada de la gran tortuga: otras como ella, cada una con su isla encima. Duermen a su alrededor, se despiertan antes que ella, se van y salen a recibirla cuando vuelve.
// Todo va en copias de pocas piezas, para que una docena de tortugas cueste casi lo mismo que una.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sr } from './mares.js';
import { TAU, mezcla, pulso, s } from './secuencias-base.js';

const PIEL = 0x5f8f6a, OSCURA = 0x3f6a52, PANZA = 0xd8c890, CAREY = 0x6e4a2a, PLACA = 0x9a6a34, FILO = 0xc89a52;
const u1 = new THREE.Object3D(), tinte = new THREE.Color();
// Una pieza pintada: geometría, color, lugar, tamaño y giro.
function pieza(geo, color, [x, y, z] = [0, 0, 0], escala = 1, giro = [0, 0, 0]) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv'); if (g !== geo) geo.dispose();
  u1.position.set(x, y, z); u1.rotation.set(...giro, 'YXZ'); if (Array.isArray(escala)) u1.scale.set(...escala); else u1.scale.setScalar(escala); u1.updateMatrix(); g.applyMatrix4(u1.matrix);
  tinte.set(color); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) tinte.toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const unir = L => { const g = mergeGeometries(L); for (const p of L) p.dispose(); return g; };
const piedra = (r, d = 1) => new THREE.IcosahedronGeometry(r, d), tubo = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0), pico = (r, h, n) => new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0);

// El caparazón con su mar y una isla distinta según el tipo: bosque, montañas o campos.
function cuerpo(tipo) {
  const L = [], torno = (p, c) => L.push(pieza(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 26), c, [0, 0, 0], [1.08, 1, 1]));
  torno([[0.001, -4], [4.5, -3.8], [7.6, -3], [9, -2.15], [9.4, -1.7]], PANZA); torno([[9.4, -1.7], [9.85, -1.5], [9.8, -1.25], [9.2, -0.8], [8.4, -0.42], [7.4, -0.2], [0.001, -0.2]], CAREY);
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, donde = [Math.cos(a) * 9 * 1.08, -0.72, Math.sin(a) * 9], g = [0, -a, -0.5]; L.push(pieza(new THREE.CylinderGeometry(0.86, 1, 0.24, 6), FILO, donde, [0.95, 1, 1.5], g), pieza(new THREE.CylinderGeometry(0.72, 0.95, 0.34, 6), PLACA, donde, [0.8, 1, 1.3], g)); }
  L.push(pieza(new THREE.CylinderGeometry(7.9, 7.9, 0.1, 34), 0xdff6ff, [0, -0.17, 0], [1.05, 1, 1]), pieza(new THREE.CylinderGeometry(7.4, 7.4, 0.1, 34), 0x3aa0c4, [0, -0.12, 0], [1.05, 1, 1]));
  // Siete hexágonos, como un pedacito del tablero.
  const suelo = [[0x4f9a48, 0x3d8240, 0x7cba50], [0x8a8f98, 0x7cba50, 0x757c88], [0xd8b04a, 0x7cba50, 0xc2562f]][tipo];
  for (let i = 0; i < 7; i++) {
    const a = i * TAU / 6, d = i ? 3.55 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, c = suelo[i % 3];
    L.push(pieza(new THREE.CylinderGeometry(2.24, 2.34, 0.34, 6), 0xe6d6a4, [x, 0, z]), pieza(new THREE.CylinderGeometry(1.98, 2.02, 0.4, 6), c, [x, 0.06, z]));
    for (let j = 0; j < 4; j++) {
      const b = j * 1.7 + i, r = 0.5 + sr(i * 5 + j, 2) * 0.8, X = x + Math.cos(b) * r, Z = z + Math.sin(b) * r, e = 0.8 + sr(i * 5 + j, 3) * 0.6;
      if (c === 0x4f9a48 || c === 0x3d8240) L.push(pieza(tubo(0.09, 0.13, 0.4, 5), 0x6b4a2c, [X, 0.24, Z], e), pieza(pico(0.56, 1.5, 6), j % 2 ? 0x2f6e3a : 0x3f8246, [X, 0.5 * e, Z], e));
      else if (c === 0x8a8f98 || c === 0x757c88) { if (j < 2) L.push(pieza(pico(1.05, 2.5, 6), 0x757c88, [X, 0.2, Z], e, [0, b, 0]), pieza(pico(0.42, 1, 6), 0xf4f7fa, [X, 0.2 + 1.53 * e, Z], e, [0, b, 0])); }
      else if (c === 0xd8b04a) L.push(pieza(new THREE.BoxGeometry(0.9, 0.42, 0.26), 0xe8c25a, [X, 0.46, Z], e, [0, i, 0]));
      else if (c === 0x7cba50 && j < 2) L.push(pieza(piedra(0.26, 0), 0xfaf6ec, [X, 0.5, Z], [e * 1.3, e, e]));
    }
  }
  for (const [x, y, r] of [[9.2, -1.7, 1.55], [10.3, -1.45, 1.4], [11.3, -1.1, 1.3]]) L.push(pieza(piedra(r), PIEL, [x, y, 0], [1, 0.88, 1]));
  L.push(pieza(new THREE.ConeGeometry(0.75, 3, 7), PIEL, [-10.7, -2, 0], 1, [0, 0, Math.PI / 2])); return unir(L);
}
function cabeza() {
  const L = [pieza(piedra(1.5, 2), PIEL, [0.9, 0.2, 0], [1.25, 0.86, 0.95]), pieza(piedra(1, 2), PANZA, [2.25, -0.12, 0], [0.95, 0.66, 0.86]), pieza(piedra(1), OSCURA, [1.85, -0.62, 0], [1.1, 0.36, 0.8])];
  for (const l of [1, -1]) { L.push(pieza(piedra(0.07), 0x3a2a1a, [3.05, 0.14, l * 0.26])); for (let i = 0; i < 6; i++) L.push(pieza(piedra(0.18 + sr(i) * 0.14), OSCURA, [0.9 - i * 0.26, 1.2 - i * 0.05, l * (0.2 + sr(i, 3) * 0.7)], [1, 0.4, 1])); } return unir(L);
}
const ojos = () => unir([1, -1].flatMap(l => [pieza(piedra(0.46), 0xf8f2dc, [1.55, 0.52, l * 1.02]), pieza(piedra(0.33), 0x2a1a10, [1.7, 0.55, l * 1.24]), pieza(piedra(0.11), 0xffffff, [1.86, 0.72, l * 1.45]), pieza(new THREE.SphereGeometry(0.5, 10, 5, 0, TAU, 0, Math.PI / 2), OSCURA, [1.55, 0.56, l * 1.02], 1, [0, 0, 0.12])]));
// Párpados cerrados, con su raya oscura. El centro está a la altura del ojo, para poder abrirlos achicándolos hacia arriba.
const OJO = 0.54, tapas = () => unir([1, -1].flatMap(l => [pieza(new THREE.SphereGeometry(0.72, 12, 9), 0x55806a, [1.6, -0.06, l * 1.1]), pieza(new THREE.TorusGeometry(0.64, 0.07, 5, 12, Math.PI * 0.8), 0x1c2c22, [1.66, -0.06, l * 1.4], 1, [l * 0.12, 0, Math.PI * 1.1])]));
function aleta(l, largo) {
  const geo = new THREE.SphereGeometry(1, 12, 7).translate(0, 0, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getZ(i) / 2, an = 0.55 + Math.sin(Math.min(1, u * 1.25) * Math.PI) * 0.75; p.setXYZ(i, p.getX(i) * an * largo * 0.24 - u * u * largo * 0.42, p.getY(i) * 0.36 * (1.1 - u * 0.75), u * largo); }
  const L = [pieza(geo, PIEL)]; for (let i = 0; i < 10; i++) { const u = 0.2 + (i % 5) * 0.15; L.push(pieza(piedra(0.24 + sr(i, 2) * 0.16), OSCURA, [-u * u * largo * 0.42 + (i > 4 ? 0.36 : -0.3) * (1 - u * 0.5), 0.27 * (1.15 - u * 0.75), u * largo], [1, 0.3, 1])); }
  const g = unir(L); if (l > 0) return g;
  // La del otro lado es un espejo: se invierte también el orden de cada triángulo, para que la luz le pegue bien.
  for (const n of ['position', 'normal', 'color']) { const a = g.attributes[n].array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const x = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = x; } if (n !== 'color') for (let i = 2; i < a.length; i += 3) a[i] *= -1; }
  return g;
}

// Adelante, al costado (menos es del lado de la cámara), altura, tamaño y hacia dónde apunta cada una. El rumbo es el de la gran tortuga.
const LUGARES = [
  [-3, 22, -3.6, 0.6, 0.35], [15, 25, -3, 0.66, -0.3], [-21, 17, -4.4, 0.56, 0.7], [31, 22, -4, 0.66, 0.25], [-33, 31, -2.6, 0.8, -0.2], [3, 41, -1.4, 0.92, 0.15], [28, 42, -1.4, 0.85, -0.45],
  [32, -22, -5, 0.6, 0.3], [11, -24, -5.8, 0.56, -0.25], [-13, -23, -5.8, 0.6, 0.45], [-29, -5, -5, 0.55, -0.5], [-36, -28, -4, 0.8, 0.2],
];
// Las crías solo están en casa: nadan pegadas a la cabeza de la grande.
const CRIAS = [[18.2, 4.4, -0.2, 0.17, 0.25], [17, -4.6, -1, 0.14, -0.3], [14.6, 6.6, -1.4, 0.13, 0.1]];
const ALETAS = [[5.6, 6.6, 8.2, -0.12, 0, 1], [-6.6, 5.4, 4.6, 0.75, 1.6, 0.8]];

// El camino de cada una al irse: gira hacia afuera hasta dar la vuelta entera, mientras toma velocidad, y sigue derecho. Primero salen las de atrás.
const GIRA = 2.8, SALE = LUGARES.map((_, i) => 0.5 + LUGARES.map((l, j) => [l[0], j]).sort((a, b) => a[0] - b[0]).findIndex(l => l[1] === i) * 0.17);
// Antes de irse se despiertan, en el mismo orden en que van a salir. DESPIERTAN: cuánto pasa hasta que empieza a moverse la primera.
export const DESPIERTAN = 5.5;
const abreEn = i => 2.2 + (SALE[i] - 0.5) * 1.15;
function camino(i, x, o) {
  const [u, w, , , rot] = LUGARES[i], fin = w > 0 ? -Math.PI : Math.PI, n = 14, corta = Math.min(x, GIRA), h = corta / n; o.u = u; o.w = w; o.rumbo = rot; o.ladea = o.sube = 0; if (x <= 0) return o;
  for (let j = 0; j < n; j++) { const y = (j + 0.5) * h, a = mezcla(rot, fin, s(y, 0, GIRA)), v = 6.5 * s(y, 0.7, 2.8); o.u += Math.cos(a) * v * h; o.w -= Math.sin(a) * v * h; }
  o.rumbo = mezcla(rot, fin, s(x, 0, GIRA)); o.ladea = pulso(x, 0.1, GIRA, 1) * (w > 0 ? 0.24 : -0.24); const y = Math.max(0, x - GIRA); o.u -= 6.5 * y + 0.9 * y * y; o.w *= 1 - 0.68 * s(y, 0.9, 4.6); o.sube = y * 1.3; return o;
}

export function manada(k, rumbo) {
  const g = new THREE.Group(); g.rotation.y = rumbo; k.g.add(g);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }); k.propios.push(m);
  const todas = [...LUGARES, ...CRIAS], N = todas.length, copia = (geo, n) => { const q = new THREE.InstancedMesh(geo, m, n); q.frustumCulled = false; g.add(q); k.propios.push(geo); return q; };
  const cuerpos = [0, 1, 2].map(t => copia(cuerpo(t), Math.ceil(N / 3))), cab = copia(cabeza(), N), mirada = copia(ojos(), N), sueno = copia(tapas(), LUGARES.length), remos = ALETAS.flatMap(a => [1, -1].map(l => [copia(aleta(l, a[2]), N), l, a]));
  const base = new THREE.Matrix4(), parte = new THREE.Matrix4(), o = new THREE.Object3D(), cero = new THREE.Matrix4().makeScale(0, 0, 0), cabezas = LUGARES.map(() => new THREE.Vector3()), va = {};
  const pone = (malla, i, x, y, z, rx, ry, rz) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.setScalar(1); o.updateMatrix(); malla.setMatrixAt(i, parte.multiplyMatrices(base, o.matrix)); };
  // El párpado va pegado a la cabeza que se acaba de poner (parte).
  const cierra = (i, abre) => { if (abre > 0.97) return sueno.setMatrixAt(i, cero); o.position.set(0, OJO + abre * 0.5, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1 - abre * 0.85, 1); o.updateMatrix(); sueno.setMatrixAt(i, parte.multiply(o.matrix)); };
  return {
    cabezas,
    // Cuánto duerme cada una: 1 del todo, 0 despierta.
    duerme: (i, despierta) => 1 - s(despierta, abreEn(i) - 0.5, abreEn(i) + 0.2),
    // despierta: segundos desde que empezó la historia; se van DESPIERTAN segundos después. vuelve(i): de 0 a 1, cuánto salió a recibirla cada una. llama(i): cuánto levanta la cabeza para responder.
    cuadro(t, { despierta, vuelve, llama }) {
      const sale = despierta - DESPIERTAN;
      const ida = s(sale, 8.4, 10.7);
      const casa = vuelve(0) > 0 || vuelve(1) > 0; g.visible = casa || ida < 1; if (!g.visible) return;
      m.transparent = !casa && ida > 0; m.opacity = m.transparent ? 1 - ida : 1;
      todas.forEach(([u, w, y, e, rot], i) => {
        const cria = i >= LUGARES.length, v = casa ? vuelve(i) : 0, hay = casa ? v > 0.001 : !cria, cu = cuerpos[i % 3], ci = Math.floor(i / 3);
        if (!hay) { for (const q of [cab, mirada, ...remos.map(r => r[0])]) q.setMatrixAt(i, cero); if (!cria) sueno.setMatrixAt(i, cero); cu.setMatrixAt(ci, cero); return; }
        // De vuelta en casa están un poco más cerca y más arriba, y salen desde abajo del cielo.
        const U = casa ? (cria ? u : u * 0.93) + Math.sin(t * 0.35 + i) * (cria ? 0.5 : 0.3) : camino(i, sale - SALE[i], va).u, Wz = casa ? (cria ? w : w * 0.93) : va.w, nada = casa ? 0 : s(sale - SALE[i], 0, 1.5), flota = Math.sin(t * (cria ? 1.4 : 0.6) + i * 1.9) * (casa ? 0.35 : 0.25) * (cria ? 0.8 : 1), Y = casa ? mezcla(-15, y + (cria ? 0 : 1.3), v) + flota : y + flota + nada * 0.8 + va.sube;
        const giro = casa ? rot * 0.35 : va.rumbo, E = e * 0.86 * (cria ? mezcla(0.4, 1, v) : 1); o.position.set(U, Y, Wz); o.rotation.set(Math.sin(t * 0.5 + i) * 0.03 + (casa ? 0 : va.ladea), giro, casa ? (1 - v) * 0.35 + Math.sin(t * 0.6 + i) * 0.03 : 0, 'YXZ'); o.scale.setScalar(E); o.updateMatrix(); base.copy(o.matrix); cu.setMatrixAt(ci, base);
        // Miran a la grande: antes de irse, un momento, y cuando vuelve.
        const L = Math.min(1, llama(i)); let hacia = Math.atan2(-(0 - Wz), 10 - U) - giro; hacia = Math.max(-0.85, Math.min(0.85, Math.atan2(Math.sin(hacia), Math.cos(hacia)))); if (cria) hacia = Math.sin(t * 0.8 + i) * 0.3;
        // Dormida: la cabeza caída, las aletas quietas y una respiración lenta. Al abrir los ojos levanta la cabeza de golpe.
        const abre = casa ? 1 : s(despierta, abreEn(i), abreEn(i) + 0.9), d = 1 - abre, alza = casa ? 0 : pulso(despierta, abreEn(i) + 0.2, abreEn(i) + 2.2, 0.6) * 0.7;
        const cy0 = -0.6 + L * 0.8 + Math.sin(t * 0.8 + i) * 0.12 + alza * 0.8, cy = mezcla(cy0, -1.4 + Math.sin(t * 0.9 + i * 1.7) * 0.12, d), ry = casa ? hacia * s(v, 0.6, 1) : (hacia * (0.35 + 0.35 * Math.sin(t * 0.4 + i * 2)) + Math.sin(t * 0.55 + i) * 0.15) * (1 - nada) * abre, rz = mezcla(0.04 + (L + alza) * 0.42, -0.08, d);
        for (const q of [cab, mirada]) pone(q, i, 12, cy, 0, 0, ry, rz);
        if (!cria) cierra(i, abre);
        if (!cria) { cabezas[i].set(12, cy, 0).applyMatrix4(base); g.localToWorld(cabezas[i]); }
        for (const [q, l, [x, z, , ang, fase, fz]] of remos) { const c = t * (cria ? 3.6 : 1.5) + nada * sale * 1.2 + fase + i, b = Math.sin(c) * (casa ? 1 : (0.6 + nada * 0.7) * mezcla(1, 0.14, d)), h = Math.cos(c) * mezcla(1, 0.14, d); pone(q, i, x, -1.75, z * l, -l * b * 0.42 * fz, -l * (ang + h * 0.3 * fz), h * 0.14); }
      });
      for (const q of [...cuerpos, cab, mirada, sueno, ...remos.map(r => r[0])]) q.instanceMatrix.needsUpdate = true;
    },
  };
}
// Cuándo aparece cada una en la última fase y cuándo responde al llamado.
export const llegada = (x, i) => { const cria = i >= LUGARES.length; return s(x, cria ? 8.4 + (i - LUGARES.length) * 0.5 : 3 + ((i * 5) % LUGARES.length) * 0.32, cria ? 10 + (i - LUGARES.length) * 0.5 : 5.6 + ((i * 5) % LUGARES.length) * 0.32); };
export const respuesta = (x, i) => { const n = (i * 5) % 4; return pulso(x, 5 + n * 1.2, 7.4 + n * 1.2, 0.5); };
