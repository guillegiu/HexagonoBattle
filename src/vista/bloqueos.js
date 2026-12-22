// Bandidos de prueba: distintas amenazas que cierran una casilla, cada una con su símbolo de bloqueo.
// Se ven en Assets y cada jugador los puede elegir como skin de su tablero; si no, van los de crearBloqueo (piezas.js).
// Las esquinas quedan libres para los pueblos y la ficha del número, a la vista.

import * as THREE from 'three';
import { M, poner, caja, cil, cono } from './modelos.js';
import { FICHA_Z, lugares } from './piezas.js';
import { mat, luz, oro, en, talud, bola, torno, barra, suelto, secoArbol, lapida, fundir } from './construcciones.js';

const TAU = Math.PI * 2;
const NEGRO = () => M(0x17120f);
const HUESO = () => M(0xece3ca);
const sinSombra = o => { o.castShadow = o.receiveShadow = false; return o; };

// ---------- Ayudas

// Recorre los seis lados: n puntos por lado, sin llegar a las esquinas. rot mira hacia afuera.
function lados(n, fn, r = 0.86) {
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (30 + 60 * i), b = a + Math.PI / 3, medio = a + Math.PI / 6;
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? 0.5 : 0.23 + (k / (n - 1)) * 0.54;
      fn((Math.cos(a) * (1 - u) + Math.cos(b) * u) * r, (Math.sin(a) * (1 - u) + Math.sin(b) * u) * r, Math.PI / 2 - medio, i * n + k);
    }
  }
}
// Tiñe el suelo de la casilla.
function manto(g, color, opacidad) {
  const s = suelto(g);
  sinSombra(poner(s, new THREE.CylinderGeometry(0.955, 0.955, 0.012, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opacidad, depthWrite: false }), 0, 0.008, 0));
}
// Muchas copias de una forma en una sola llamada de dibujo. mover(o, i, t) acomoda cada copia.
function copias(k, g, geo, m, n, mover) {
  const s = suelto(g), im = new THREE.InstancedMesh(geo, m, n), o = new THREE.Object3D();
  im.frustumCulled = false;
  s.add(im);
  const paso = t => {
    for (let i = 0; i < n; i++) { o.rotation.set(0, 0, 0); mover(o, i, t); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    im.instanceMatrix.needsUpdate = true;
  };
  paso(0);
  k.vivos.push(paso);
}
const brasaMat = (c, o = 0.95) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1 });
const gota = () => new THREE.LatheGeometry([[0.26, 0], [0.42, 0.16], [0.4, 0.34], [0.22, 0.62], [0.0005, 1]].map(([r, h]) => new THREE.Vector2(r, h)), 7);
// Llamas en tres capas. puntos: [x, y, z, alto].
function llamas(k, g, puntos, colores = [0xe8380c, 0xff8a1a, 0xffe06a]) {
  colores.forEach((c, j) => copias(k, g, gota(), brasaMat(c, 1), puntos.length, (o, i, t) => {
    const [x, y, z, h] = puntos[i], f = i * 1.7, e = 1 - j * 0.29;
    o.position.set(x, y, z + j * h * 0.12);
    o.rotation.set(Math.sin(t * 5 + f) * 0.12, t * 1.2 + f, Math.sin(t * 6.3 + f) * 0.16);
    o.scale.set(h * 0.62 * e, h * e * (1 + Math.sin(t * 11 + f + j) * 0.18), h * 0.62 * e);
  }));
}
// Lo que sube y se desvanece: brasas, humo, almas.
function sube(k, g, n, { color, tam, alto, r = 0.75, y = 0.05, opacidad = 0.9, vel = 0.3, crece = false, cx = 0, cz = 0 }) {
  copias(k, g, new THREE.IcosahedronGeometry(1, crece ? 1 : 0), brasaMat(color, opacidad), n, (o, i, t) => {
    const u = (t * vel * (0.7 + ((i * 3) % 5) * 0.12) + i * 0.618) % 1, a = i * 2.4, q = r * Math.sqrt(((i * 7) % n) / n);
    o.position.set(cx + Math.cos(a) * q + Math.sin(t + i) * 0.04, y + u * alto, cz + Math.sin(a) * q);
    o.scale.setScalar(tam * (crece ? 0.4 + u * 1.2 : 1) * Math.sin(u * Math.PI) + 0.0001);
  });
}
// Figura armada mirando a +z y fundida, para que cada bicho cueste pocas llamadas.
function figura(g, x, z, rot, s, armar, y = 0) {
  const q = suelto(g, x, y, z);
  q.rotation.y = rot;
  q.scale.setScalar(s);
  armar(q);
  fundir(q);
  return q;
}
// Símbolo flotante: aro y barra rojos de prohibido, con la figura de cada amenaza adelante.
function senal(k, g, fondo, dibujar, alto = 1.2) {
  const s = suelto(g, 0, alto, 0), rojo = luz(0xe02a20, 0.5);
  poner(s, new THREE.TorusGeometry(0.235, 0.03, 8, 32), rojo);
  poner(s, new THREE.CylinderGeometry(0.225, 0.225, 0.014, 28).rotateX(Math.PI / 2), M(fondo), 0, 0, -0.018);
  const b = poner(s, new THREE.BoxGeometry(0.44, 0.04, 0.016), rojo, 0, 0, -0.004);
  b.rotation.z = Math.PI / 4;
  const animar = dibujar(s);
  fundir(s);
  k.vivos.push(t => {
    s.position.y = alto + Math.sin(t * 2.2) * 0.04;
    s.rotation.set(-0.5, Math.sin(t * 1.1) * 0.4, Math.sin(t * 1.7) * 0.05);
    if (animar) animar(t);
  });
}

// ---------- Goblins

function cabezaGoblin(q, y = 0, piel = 0x6fae3a, z = 0) {
  const p = M(piel), osc = M(0x4c8227);
  bola(q, 0.06, p, 0, y, z, 0.86).scale.x = 1.18;
  for (const s of [-1, 1]) {
    barra(q, [s * 0.055, y + 0.006, z], [s * 0.155, y + 0.05, z - 0.025], 0.026, 0.001, p, 6);
    barra(q, [s * 0.066, y + 0.01, z + 0.012], [s * 0.132, y + 0.04, z - 0.006], 0.012, 0.001, M(0xd98a7a), 5);
    bola(q, 0.0165, luz(0xffe23a, 0.7), s * 0.027, y + 0.012, z + 0.048);
    bola(q, 0.007, NEGRO(), s * 0.025, y + 0.011, z + 0.062);
    const c = caja(q, 0.038, 0.009, 0.016, osc, s * 0.029, y + 0.024, z + 0.053); c.rotation.z = s * 0.4;
  }
  barra(q, [0, y + 0.004, z + 0.055], [0, y - 0.014, z + 0.105], 0.015, 0.005, osc, 6);
  caja(q, 0.062, 0.013, 0.012, M(0x3a1210), 0, y - 0.036, z + 0.044);
  for (const x of [-0.022, -0.008, 0.008, 0.022]) cono(q, 0.0045, 0.012, 4, HUESO(), x, y - 0.034, z + 0.05);
}
function goblin(k, g, x, z, rot, s, i) {
  const gorro = [0x8a3020, 0x4a3a6a, 0x7a5a2c, 0x2e5a4a][i % 4], cuero = M(0x6b4526), piel = M(0x6fae3a);
  let brazos;
  const q = figura(g, x, z, rot, s, q => {
    for (const a of [-1, 1]) { cil(q, 0.012, 0.012, 0.045, 6, piel, a * 0.024, 0, 0); caja(q, 0.028, 0.014, 0.042, cuero, a * 0.024, 0, 0.008); }
    talud(q, 0.085, 0.055, 0.066, 0.046, 0.075, M(gorro), 0, 0.04, 0); caja(q, 0.082, 0.012, 0.056, cuero, 0, 0.056, 0); caja(q, 0.016, 0.015, 0.006, oro(), 0, 0.055, 0.03);
    cabezaGoblin(q, 0.165);
    if (i % 2) { cono(q, 0.062, 0.05, 7, M(0x7d8086), 0, 0.192, -0.006); cono(q, 0.008, 0.04, 5, HUESO(), 0, 0.235, -0.006); }
    else { talud(q, 0.12, 0.1, 0.02, 0.02, 0.05, M(gorro), 0, 0.186, -0.016); barra(q, [0, 0.23, -0.016], [0.03, 0.255, -0.06], 0.012, 0.002, M(gorro)); }
    brazos = [-1, 1].map(a => {
      const h = suelto(q, a * 0.045, 0.105, 0);
      barra(h, [0, 0, 0], [a * 0.022, -0.045, 0.026], 0.0115, 0.01, piel);
      if (a > 0) { barra(h, [a * 0.022, -0.045, 0.02], [a * 0.022, -0.04, 0.05], 0.006, 0.006, cuero); talud(h, 0.022, 0.006, 0.003, 0.003, 0.085, M(0xcfd4da), a * 0.022, -0.034, 0.05); }
      else if (i % 3 === 0) { cil(h, 0.036, 0.036, 0.01, 10, cuero, a * 0.03, 0, 0).rotation.x = Math.PI / 2; h.children[1].position.set(a * 0.03, -0.045, 0.045); bola(h, 0.011, M(0xcfd4da), a * 0.03, -0.045, 0.053); }
      fundir(h);
      return h;
    });
  });
  k.vivos.push(t => {
    const f = t * 5.5 + i * 1.9;
    q.position.y = Math.max(0, Math.sin(f)) * 0.045;
    q.rotation.y = rot + Math.sin(t * 1.3 + i) * 0.35;
    q.rotation.z = Math.sin(f * 0.5) * 0.09;
    brazos[1].rotation.x = -0.9 + Math.sin(t * 7 + i * 2) * 0.7;
    brazos[0].rotation.x = Math.sin(f) * 0.3;
  });
}
function goblins(k, g) {
  manto(g, 0x1a1c08, 0.34);
  // Cerco improvisado con tablas torcidas, púas y calaveras.
  lados(5, (x, z, rot, i) => {
    const q = en(g, x, z, rot), h = 0.13 + ((i * 7) % 5) * 0.022;
    q.rotation.z = Math.sin(i * 4.1) * 0.16;
    caja(q, 0.052, h, 0.018, M([0x6b4a2c, 0x7d5a36, 0x553a22][i % 3])); cono(q, 0.028, 0.045, 4, M(0x553a22), 0, h, 0, Math.PI / 4);
    if (i % 5 === 1) { barra(q, [0, 0.05, 0.01], [0, 0.09, 0.085], 0.009, 0.001, M(0x3d2b1d)); }
    if (i % 5 === 3) { bola(q, 0.024, HUESO(), 0, h + 0.05, 0, 0.9); for (const s of [-1, 1]) bola(q, 0.007, NEGRO(), s * 0.009, h + 0.052, 0.02); }
  });
  lados(1, (x, z, rot, i) => { const q = en(g, x, z, rot); caja(q, 0.5, 0.022, 0.014, M(0x4a3220), 0, 0.075, 0.014).rotation.z = i % 2 ? 0.07 : -0.06; });
  // Botín: bolsa rota con monedas y un cofre.
  const b = en(g, -0.5, 0.27, 0.4); torno(b, [[0.03, 0], [0.066, 0.025], [0.056, 0.07], [0.022, 0.1], [0.034, 0.118]], M(0xa8824e), 0, 0, 0, 9); for (let i = 0; i < 11; i++) { const c = cil(b, 0.013, 0.013, 0.005, 8, oro(), 0.06 + (i % 4) * 0.02, 0.001 + Math.floor(i / 4) * 0.006, 0.03 + (i % 3) * 0.022); c.rotation.z = (i % 3) * 0.12; }
  const c = en(g, 0.5, 0.25, -0.5); caja(c, 0.13, 0.06, 0.08, M(0x7a4a24)); caja(c, 0.12, 0.012, 0.07, oro(), 0, 0.055, 0); const tapa = cil(c, 0.042, 0.042, 0.13, 10, M(0x8a5428), 0, 0.02, -0.05); tapa.rotation.z = Math.PI / 2; for (const s of [-1, 1]) caja(c, 0.012, 0.064, 0.084, M(0x4a4a50), s * 0.042, 0, 0);
  [[-0.38, 0.55, 0.45, 1], [0.38, 0.55, -0.45, 1.05], [-0.13, 0.17, 0.1, 1.1], [0.17, 0.16, -0.1, 0.95], [-0.55, -0.05, 0.8, 1], [0.56, -0.1, -0.8, 1.05]].forEach(([x, z, r, s], i) => goblin(k, g, x, z, r, s * 1.12, i));
  for (const s of [-1, 1]) cil(g, 0.01, 0.013, 0.26, 6, M(0x4a3220), s * 0.4, 0, 0.12);
  llamas(k, g, [[-0.4, 0.25, 0.12, 0.09], [0.4, 0.25, 0.12, 0.09]]);
  senal(k, g, 0x2c2a16, s => { const q = en(s, 0, 0, 0, 1.45); cabezaGoblin(q, 0.004, 0x79c043, 0.02); });
}

// ---------- Incendio

function incendio(k, g) {
  manto(g, 0x120603, 0.72);
  // Grietas al rojo, tocones carbonizados y fuego por todos lados.
  for (let i = 0; i < 9; i++) { let a = i * 0.7 + 0.2, r = 0.12; let p = [Math.cos(a) * r, 0.012, Math.sin(a) * r]; for (let j = 0; j < 4; j++) { a += Math.sin(i * 7 + j * 5) * 0.35; r += 0.16; const q = [Math.cos(a) * r, 0.012, Math.sin(a) * r]; if (Math.hypot(q[0], q[2] - FICHA_Z) > 0.3 && Math.hypot(p[0], p[2] - FICHA_Z) > 0.27 && r < 0.8) barra(g, p, q, 0.011 - j * 0.002, 0.009 - j * 0.002, luz(0xff5a10, 0.9), 4); p = q; } }
  const pts = [];
  lados(4, (x, z, rot, i) => pts.push([x * 0.95, 0, z * 0.95, 0.2 + ((i * 7) % 5) * 0.035]));
  lugares(11, k.rnd, { rmax: 0.62, sep: 0.2, libre: 0.36 }).forEach(([x, z], i) => { pts.push([x, 0, z, 0.24 + (i % 4) * 0.06]); });
  for (let i = 0; i < 9; i++) { const a = Math.PI * 0.95 + i * 0.4; pts.push([Math.cos(a) * 0.3, 0, FICHA_Z + Math.sin(a) * 0.3, 0.09]); }
  llamas(k, g, pts);
  for (const [x, z, h] of [[-0.45, -0.2, 0.36], [0.4, -0.35, 0.42], [0.02, -0.5, 0.32]]) secoArbol(g, x, z, h, x * 9);
  lugares(8, k.rnd, { rmax: 0.72, sep: 0.2 }).forEach(([x, z], i) => { const q = cil(g, 0.02, 0.028, 0.05 + (i % 3) * 0.02, 6, M(0x1a1412), x, 0, z); q.rotation.z = (i % 3) * 0.15; });
  sube(k, g, 34, { color: 0xffa02a, tam: 0.013, alto: 0.95, vel: 0.5 });
  sube(k, g, 14, { color: 0x2a2422, tam: 0.12, alto: 0.95, r: 0.5, y: 0.35, opacidad: 0.4, vel: 0.2, crece: true, cz: -0.2 });
  senal(k, g, 0x2a0e06, s => { llamas(k, s, [[0, -0.16, 0.03, 0.32], [-0.085, -0.14, 0.025, 0.19], [0.085, -0.14, 0.025, 0.19]]); });
}

// ---------- Dragón

function cabezaDragon(q, piel, osc) {
  bola(q, 0.06, piel, 0, 0, 0, 0.85); talud(q, 0.08, 0.1, 0.055, 0.085, 0.036, piel, 0, -0.028, 0.07);
  for (const s of [-1, 1]) {
    barra(q, [s * 0.032, 0.03, -0.02], [s * 0.066, 0.09, -0.085], 0.014, 0.001, HUESO(), 6); barra(q, [s * 0.05, 0.0, -0.02], [s * 0.095, 0.02, -0.075], 0.012, 0.001, osc);
    bola(q, 0.014, luz(0xffd83a, 0.9), s * 0.04, 0.018, 0.03); caja(q, 0.034, 0.008, 0.03, osc, s * 0.038, 0.029, 0.03).rotation.z = s * 0.45; bola(q, 0.009, NEGRO(), s * 0.018, 0.004, 0.115);
    for (const z of [0.07, 0.092, 0.112]) cono(q, 0.0045, 0.016, 4, HUESO(), s * 0.027, -0.043, z).rotation.x = Math.PI;
  }
}
function dragon(k, g) {
  manto(g, 0x1a0804, 0.45);
  const piel = M(0xb52a1e), osc = M(0x6e1512), panza = M(0xf0b85a), tela = mat(0xe0632a, { side: THREE.DoubleSide });
  const cz = -0.16;
  // Montaña de oro donde duerme y cola que rodea la casilla.
  for (let i = 0; i < 70; i++) { const a = i * 2.4, r = 0.055 * Math.sqrt(i) * 0.85; const c = cil(g, 0.02, 0.02, 0.007, 8, oro(), Math.cos(a) * r, Math.max(0, 0.075 - r * 0.16) + (i % 3) * 0.004, cz + Math.sin(a) * r * 0.75); c.rotation.set((i % 5) * 0.15 - 0.3, 0, (i % 4) * 0.15 - 0.2); }
  for (const [x, z, c] of [[0.3, -0.02, 0x3ad0ff], [-0.3, 0.0, 0x4aff9a], [0.12, 0.13, 0xff4a8a]]) poner(g, new THREE.OctahedronGeometry(0.024), luz(c, 0.5), x, 0.05, z);
  const cola = []; for (let i = 0; i <= 13; i++) { const u = i / 13, a = -1.5 - u * 2.25, r = 0.26 + u * 0.36; cola.push([Math.cos(a) * r, 0.085 - u * 0.055 + (u > 0.85 ? (u - 0.85) * 0.5 : 0), cz + 0.03 + Math.sin(a) * r * 0.86 + u * 0.12]); }
  for (let i = 0; i < 13; i++) { const u = i / 13, r = 0.074 * (1 - u) + 0.013; barra(g, cola[i], cola[i + 1], r, r * 0.92, piel, 8); bola(g, r, piel, ...cola[i]); if (i < 12) cono(g, r * 0.4, r * 0.9 + 0.012, 4, osc, cola[i][0], cola[i][1] + r * 0.8, cola[i][2]); }
  cono(g, 0.04, 0.075, 4, osc, cola[13][0], cola[13][1] - 0.02, cola[13][2]);
  // Cuerpo y patas.
  const lomo = bola(g, 0.15, piel, 0, 0.17, cz, 0.85); lomo.scale.z = 1.25; const p2 = bola(g, 0.115, panza, 0, 0.17, cz + 0.085, 0.95); p2.scale.z = 1.0;
  for (const s of [-1, 1]) { const m = bola(g, 0.07, piel, s * 0.13, 0.1, cz - 0.02, 1.15); m.scale.z = 1.2; barra(g, [s * 0.1, 0.16, cz + 0.12], [s * 0.13, 0.03, cz + 0.2], 0.036, 0.024, piel, 7); for (const z of [cz + 0.21, cz + 0.06]) for (const d of [-0.02, 0, 0.02]) barra(g, [s * 0.135 + d, 0.02, z], [s * 0.135 + d * 1.5, 0.006, z + 0.05], 0.011, 0.001, HUESO()); }
  for (let i = 0; i < 5; i++) cono(g, 0.022, 0.06, 4, osc, 0, 0.27 - Math.abs(i - 2) * 0.012, cz - 0.13 + i * 0.05);
  // Alas que baten.
  const alas = [-1, 1].map(s => {
    const a = suelto(g, s * 0.075, 0.25, cz - 0.02), dedos = [[0.42, 0.13, -0.02], [0.44, 0.02, 0.14], [0.33, -0.03, 0.24], [0.17, -0.02, 0.24]].map(([x, y, z]) => [s * x, y, z - 0.08]), codo = [s * 0.17, 0.13, -0.09];
    barra(a, [0, 0, 0], codo, 0.022, 0.014, piel, 6); for (const d of dedos) barra(a, codo, d, 0.009, 0.003, osc, 5); cono(a, 0.01, 0.05, 5, HUESO(), codo[0], codo[1], codo[2]);
    const v = [], pts = [...dedos, [0, 0, 0.1], [0, 0, 0]]; for (let i = 0; i < pts.length - 1; i++) { const m = [0, 1, 2].map(j => (pts[i][j] + pts[i + 1][j]) / 2 * 0.9 + codo[j] * 0.1); v.push(...codo, ...pts[i], ...m, ...codo, ...m, ...pts[i + 1]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2)); poner(a, geo, tela);
    fundir(a);
    return { a, s };
  });
  // Cuello y cabeza, que cada tanto escupe fuego sobre el número.
  const cu = suelto(g, 0, 0.22, cz + 0.12), tramos = [[0, 0, 0], [0, 0.09, 0.035], [0, 0.18, 0.04], [0, 0.26, 0.065], [0, 0.31, 0.12]];
  for (let i = 0; i < 4; i++) { const r = 0.07 - i * 0.011; barra(cu, tramos[i], tramos[i + 1], r, r - 0.011, piel, 8); bola(cu, r, piel, ...tramos[i]); cono(cu, 0.014, 0.045, 4, osc, 0, tramos[i][1] + 0.03, tramos[i][2] - r).rotation.x = -0.6; caja(cu, 0.04, 0.05, 0.012, panza, 0, tramos[i][1] + 0.01, tramos[i][2] + r * 0.82); }
  const cab = en(cu, 0, 0.14, 0, 1.25, 0.325); cab.rotation.x = 0.35; cabezaDragon(cab, piel, osc);
  fundir(cu);
  const boca = suelto(cu, 0, 0.28, 0.27);
  const sopla = t => Math.max(0, Math.min(1, Math.sin(t * 1.1) * 3 - 1.2));
  [[0xff5a14, 1], [0xffc83a, 0.6]].forEach(([c, e]) => copias(k, boca, new THREE.IcosahedronGeometry(1, 0), brasaMat(c, 0.9), 16, (o, i, t) => { const u = (t * 1.6 + i / 16) % 1; o.position.set(Math.sin(i * 5) * u * 0.07, -u * 0.36, u * 0.17 + Math.cos(i * 3) * u * 0.05); o.scale.setScalar(sopla(t) * e * (0.012 + u * 0.055) * (1 - u * u * 0.6) + 0.0001); }));
  k.vivos.push(t => { for (const { a, s } of alas) a.rotation.z = s * (0.1 + Math.sin(t * 2.4) * 0.28); cu.rotation.set(Math.sin(t * 1.1) * 0.12, Math.sin(t * 0.7) * 0.28 * (1 - sopla(t)), 0); });
  llamas(k, g, [[-0.62, 0, 0.18, 0.15], [0.64, 0, 0.14, 0.17], [0.5, 0, -0.5, 0.15], [-0.3, 0, 0.66, 0.11], [0.33, 0, 0.64, 0.12]]);
  sube(k, g, 16, { color: 0xffa02a, tam: 0.011, alto: 0.7, vel: 0.4 });
  senal(k, g, 0x2a120a, s => { const q = en(s, 0, 0.035, 0, 1.75, -0.005); q.rotation.x = 0.25; cabezaDragon(q, M(0xd23a28), osc); });
}

// ---------- Esqueletos

function calavera(q, y = 0, ojos = 0x6dffa8) {
  bola(q, 0.05, HUESO(), 0, y, 0, 0.95); caja(q, 0.052, 0.03, 0.04, HUESO(), 0, y - 0.06, 0.018);
  for (const s of [-1, 1]) { bola(q, 0.0165, NEGRO(), s * 0.02, y + 0.002, 0.038); bola(q, 0.0075, luz(ojos, 1), s * 0.02, y + 0.002, 0.051); }
  cono(q, 0.007, 0.014, 3, NEGRO(), 0, y - 0.024, 0.047); for (let i = -1; i <= 1; i++) caja(q, 0.003, 0.02, 0.003, NEGRO(), i * 0.013, y - 0.058, 0.038);
}
function esqueleto(k, g, x, z, rot, s, i) {
  let brazo;
  const q = figura(g, x, z, rot, s, q => {
    for (const a of [-1, 1]) { barra(q, [a * 0.022, 0, 0.004], [a * 0.02, 0.075, 0], 0.0075, 0.0065, HUESO()); caja(q, 0.02, 0.008, 0.036, HUESO(), a * 0.022, 0, 0.01); }
    caja(q, 0.055, 0.016, 0.026, HUESO(), 0, 0.072, 0); barra(q, [0, 0.08, 0], [0, 0.17, 0], 0.007, 0.007, HUESO()); for (let j = 0; j < 3; j++) { const r = poner(q, new THREE.TorusGeometry(0.031 - j * 0.004, 0.0048, 4, 10), HUESO(), 0, 0.15 - j * 0.02, 0.006); r.rotation.x = Math.PI / 2; r.scale.y = 0.7; }
    calavera(q, 0.222); if (i % 2) { torno(q, [[0.056, 0], [0.05, 0.026], [0.024, 0.046], [0.0005, 0.05]], M(0x6d6a72), 0, 0.236, 0, 9); for (const a of [-1, 1]) barra(q, [a * 0.045, 0.255, 0], [a * 0.085, 0.29, 0], 0.01, 0.001, HUESO()); }
    barra(q, [-0.036, 0.16, 0], [-0.06, 0.105, 0.03], 0.006, 0.005, HUESO()); const e = cil(q, 0.045, 0.045, 0.01, 10, M(0x5a4632), -0.062, 0, 0); e.rotation.x = Math.PI / 2; e.position.set(-0.062, 0.105, 0.045); bola(q, 0.013, M(0x8a8890), -0.062, 0.105, 0.052);
    brazo = suelto(q, 0.036, 0.16, 0); barra(brazo, [0, 0, 0], [0.026, -0.03, 0.036], 0.006, 0.005, HUESO()); caja(brazo, 0.03, 0.007, 0.012, M(0x4a3a2a), 0.026, -0.02, 0.036); talud(brazo, 0.015, 0.005, 0.004, 0.003, 0.115, M(0xa9b4b0), 0.026, -0.016, 0.036); fundir(brazo);
  });
  // Cada tanto se hunden en la tierra y vuelven a salir.
  k.vivos.push(t => { const u = Math.min(1, Math.max(0, Math.sin(t * 0.55 + i * 1.4) * 4 + 3.2)); q.position.y = -0.3 * s * (1 - u); q.rotation.y = rot + Math.sin(t * 1.1 + i) * 0.25; q.rotation.z = Math.sin(t * 6 + i) * 0.04; brazo.rotation.x = -0.3 + Math.sin(t * 3.4 + i * 2) * 0.6; });
}
function esqueletos(k, g) {
  manto(g, 0x0c1410, 0.5);
  // Cerco de costillas gigantes.
  lados(3, (x, z, rot, i) => { const q = en(g, x, z, rot), h = 0.2 + (i % 3 === 1 ? 0.06 : 0); barra(q, [0, 0, 0], [0, h * 0.55, 0.035], 0.02, 0.016, HUESO(), 6); barra(q, [0, h * 0.55, 0.035], [0, h, -0.02], 0.016, 0.009, HUESO(), 6); barra(q, [0, h, -0.02], [0, h * 1.2, -0.08], 0.009, 0.001, HUESO(), 6); });
  [[-0.31, 0.55, 0.35], [0.32, 0.56, -0.35], [-0.12, 0.13, 0.05], [0.19, 0.12, -0.1], [-0.52, 0.0, 0.7], [0.53, -0.12, -0.6]].forEach(([x, z, r], i) => { cil(g, 0.075, 0.09, 0.014, 9, M(0x3b2f26), x, 0, z); esqueleto(k, g, x, z, r, 1.12, i); });
  for (const [x, z, r] of [[-0.35, -0.35, 0.3], [0.05, -0.42, 0], [0.38, -0.42, -0.3], [-0.2, -0.6, 0.1]]) lapida(g, x, z, r, 2.1, x > 0);
  secoArbol(g, -0.55, -0.32, 0.4, 1); secoArbol(g, 0.62, 0.18, 0.3, 3);
  sube(k, g, 18, { color: 0x6dffa8, tam: 0.02, alto: 0.6, vel: 0.22, opacidad: 0.85 }); sube(k, g, 12, { color: 0x4aa878, tam: 0.13, alto: 0.12, opacidad: 0.16, vel: 0.12, crece: true });
  senal(k, g, 0x14241c, s => { const q = en(s, 0, 0.02, 0, 2.35, 0.03); calavera(q); });
}

// ---------- Arañas

function arana(q, color, marca) {
  const c = M(color), p = M(0x2a1f2e);
  bola(q, 0.062, c, 0, 0.075, -0.06, 0.9).scale.z = 1.2; bola(q, 0.038, c, 0, 0.06, 0.02, 0.85);
  for (const [x, z] of [[0, -0.03], [0, -0.075], [-0.02, -0.052], [0.02, -0.052]]) bola(q, 0.013, luz(marca, 0.5), x, 0.127 - Math.abs(z + 0.05) * 0.3, z);
  for (const s of [-1, 1]) {
    bola(q, 0.009, luz(0xff3a2a, 0.9), s * 0.013, 0.073, 0.05); bola(q, 0.006, luz(0xff3a2a, 0.9), s * 0.027, 0.079, 0.042); barra(q, [s * 0.012, 0.05, 0.05], [s * 0.008, 0.026, 0.064], 0.006, 0.001, HUESO());
    for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.55, x = Math.cos(a) * s, z = -Math.sin(a) + 0.0; barra(q, [s * 0.025, 0.06, 0.01 - i * 0.012], [x * 0.095, 0.125, z * 0.095], 0.0085, 0.007, p); barra(q, [x * 0.095, 0.125, z * 0.095], [x * 0.165, 0, z * 0.165], 0.007, 0.002, p); }
  }
}
function aranas(k, g) {
  manto(g, 0x120c18, 0.48);
  const hilo = mat(0xf0eef6, { transparent: true, opacity: 0.75, roughness: 0.6 });
  // Tela tendida entre los lados, abierta sobre el número.
  const N = 12, eje = [0, 0.4, -0.12], punta = i => { const a = (i / N) * TAU + 0.26, r = 0.84 / Math.max(...[0, 1, 2].map(j => Math.abs(Math.cos(a - (j * Math.PI) / 3)))); return [Math.cos(a) * r * 0.93, i % 2 ? 0.24 : 0.28, Math.sin(a) * r * 0.93]; };
  const en3 = (i, u) => { const p = punta(i % N); return [eje[0] + (p[0] - eje[0]) * u, eje[1] + (p[1] - eje[1]) * u - Math.sin(u * Math.PI) * 0.07, eje[2] + (p[2] - eje[2]) * u]; };
  for (let i = 0; i < N; i++) { const p = punta(i); barra(g, [p[0], 0, p[2]], [p[0] * 0.98, p[1] + 0.02, p[2] * 0.98], 0.014, 0.008, M(0x3a2c30)); for (let j = 0; j < 4; j++) barra(g, en3(i, j / 4), en3(i, (j + 1) / 4), 0.0035, 0.0035, hilo, 3); const frente = i >= 1 && i <= 3; for (const u of frente ? [0.2, 0.96] : [0.2, 0.4, 0.6, 0.8, 0.96]) barra(g, en3(i, u), en3(i + 1, u), 0.0028, 0.0028, hilo, 3); }
  // Reina, crías y presas envueltas.
  const reina = figura(g, 0, -0.14, 0, 1.75, q => arana(q, 0x3a2342, 0xff4ab0), 0.36);
  k.vivos.push(t => { reina.position.y = 0.36 + Math.sin(t * 1.6) * 0.02; reina.rotation.set(0.12, Math.sin(t * 0.6) * 0.5, Math.sin(t * 2.3) * 0.05); });
  [[-0.38, 0.52, 0.6], [0.39, 0.53, -0.7], [-0.56, 0.05, 0.9], [0.56, 0.0, -0.9], [0.0, 0.79, 0]].forEach(([x, z, r], i) => { const q = figura(g, x, z, r, i === 4 ? 0.5 : 0.8, h => arana(h, [0x2c2430, 0x4a3324][i % 2], 0xffb03a)); k.vivos.push(t => { const f = Math.sin(t * 1.4 + i * 2); q.position.x = x + Math.sin(r) * f * 0.05; q.position.z = z + Math.cos(r) * f * 0.05; q.position.y = Math.abs(Math.sin(t * 13 + i)) * 0.006; q.rotation.y = r + Math.sin(t * 13 + i) * 0.05; }); });
  for (const [x, z, h] of [[-0.42, -0.36, 0.14], [0.44, -0.3, 0.17], [0.1, -0.58, 0.13]]) { torno(g, [[0.012, 0], [0.045, h * 0.25], [0.05, h * 0.55], [0.028, h * 0.85], [0.004, h]], M(0xe4e0ea), x, 0.02, z, 9); for (let i = 1; i < 5; i++) { const a = poner(g, new THREE.TorusGeometry(0.047 - Math.abs(i - 2.4) * 0.007, 0.004, 4, 10), hilo, x, 0.02 + (h * i) / 5.4, z); a.rotation.set(Math.PI / 2 + 0.3 * (i % 2 ? 1 : -1), 0, 0); } }
  senal(k, g, 0x241a2c, s => { for (let i = 0; i < 8; i++) { const a = i * 0.785; barra(s, [0, 0, 0], [Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0], 0.0025, 0.0025, hilo, 3); for (const r of [0.1, 0.17]) barra(s, [Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(a + 0.785) * r, Math.sin(a + 0.785) * r, 0], 0.0025, 0.0025, hilo, 3); } const q = en(s, 0, 0.0, 0, 1.15, 0.01); q.rotation.x = Math.PI / 2; arana(q, 0x5a3568, 0xff4ab0); });
}

// ---------- Lobos

function cabezaLobo(q, pelo, claro) {
  talud(q, 0.09, 0.075, 0.07, 0.06, 0.07, M(pelo), 0, -0.035, 0); talud(q, 0.05, 0.075, 0.036, 0.06, 0.034, M(claro), 0, -0.036, 0.062); bola(q, 0.0105, NEGRO(), 0, -0.004, 0.1);
  for (const s of [-1, 1]) { cono(q, 0.021, 0.056, 4, M(pelo), s * 0.028, 0.03, -0.012); cono(q, 0.011, 0.034, 4, M(0x8a5a60), s * 0.028, 0.032, -0.002); const o = bola(q, 0.0095, luz(0xffd21a, 1), s * 0.026, 0.006, 0.036); o.scale.set(1.3, 0.7, 0.8); cono(q, 0.0045, 0.018, 4, HUESO(), s * 0.014, -0.05, 0.088).rotation.x = Math.PI; talud(q, 0.028, 0.03, 0.006, 0.01, 0.05, M(claro), s * 0.047, -0.055, -0.004).rotation.z = s * -2.6; }
}
function lobos(k, g) {
  manto(g, 0x0a1020, 0.46);
  lados(3, (x, z, rot, i) => { const q = en(g, x, z, rot + i), h = 0.09 + (i % 3) * 0.03; talud(q, 0.13, 0.09, 0.05, 0.035, h, M([0x6a6f78, 0x585d66, 0x7b8089][i % 3])); });
  const armar = (pelo, claro, partes) => q => {
    talud(q, 0.075, 0.2, 0.065, 0.17, 0.07, M(pelo), 0, 0.085, 0); talud(q, 0.092, 0.085, 0.07, 0.06, 0.09, M(claro), 0, 0.08, 0.06); barra(q, [0, 0.13, 0.08], [0, 0.175, 0.12], 0.04, 0.034, M(pelo), 7);
    partes.cola = suelto(q, 0, 0.14, -0.095); torno(partes.cola, [[0.008, 0], [0.026, 0.05], [0.02, 0.09], [0.0005, 0.125]], M(pelo), 0, 0, 0, 7); fundir(partes.cola);
    partes.cab = suelto(q, 0, 0.2, 0.135); cabezaLobo(partes.cab, pelo, claro); fundir(partes.cab);
    partes.patas = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const p = suelto(q, a * 0.028, 0.1, b * 0.075); barra(p, [0, 0, 0], [0, -0.092, 0], 0.0165, 0.01, M(pelo), 6); caja(p, 0.022, 0.012, 0.034, M(claro), 0, -0.1, 0.006); fundir(p); return p; });
  };
  // Tres rondan el número, dos vigilan y el jefe aúlla sobre una roca.
  for (let i = 0; i < 3; i++) { const p = {}, q = figura(g, 0, 0, 0, 0.95, armar([0x5a6070, 0x474c5a, 0x6e6a68][i], 0xb4bac4, p)); k.vivos.push(t => { const a = t * 0.55 + (i * TAU) / 3; q.position.set(Math.cos(a) * 0.4, Math.abs(Math.sin(t * 6 + i)) * 0.006, FICHA_Z - 0.06 + Math.sin(a) * 0.35); q.rotation.y = -a; p.patas.forEach((x, j) => { x.rotation.x = Math.sin(t * 6 + i + (j === 0 || j === 3 ? 0 : Math.PI)) * 0.5; }); p.cola.rotation.x = -2.1 + Math.sin(t * 4 + i) * 0.1; p.cab.rotation.set(0.15, -0.5 + Math.sin(t * 1.3 + i) * 0.2, 0); }); }
  const r = en(g, 0, -0.4); talud(r, 0.42, 0.32, 0.2, 0.18, 0.2, M(0x5b606a)); talud(r, 0.2, 0.2, 0.09, 0.1, 0.13, M(0x6a707b), -0.16, 0, 0.06);
  const pj = {}, jefe = figura(g, 0, -0.42, 0.25, 1.4, armar(0x23262f, 0x5a6070, pj), 0.2); k.vivos.push(t => { const u = Math.max(0, Math.min(1, Math.sin(t * 0.8) * 3)); pj.cab.rotation.x = -u * 0.95 + (1 - u) * 0.15; pj.cab.position.y = 0.2 + u * 0.02; pj.cola.rotation.x = -1.9 + Math.sin(t * 3) * 0.2; jefe.scale.y = 1.4 + Math.sin(t * 2.4) * 0.02; });
  for (const [x, z, a] of [[-0.55, -0.12, 0.7], [0.55, -0.15, -0.7]]) { const p = {}; figura(g, x, z, a, 0.95, armar(0x5a6070, 0xb4bac4, p)); k.vivos.push(t => { p.cola.rotation.x = -2 + Math.sin(t * 5 + x) * 0.15; p.cab.rotation.set(0.3, Math.sin(t * 0.9 + x * 5) * 0.4, 0); }); }
  for (const [x, z] of [[-0.3, -0.62], [0.4, -0.58], [0.6, 0.12]]) { cil(g, 0.012, 0.016, 0.06, 6, M(0x4a3626), x, 0, z); for (let j = 0; j < 3; j++) cono(g, 0.075 - j * 0.018, 0.11, 7, M(0x24483a), x, 0.05 + j * 0.065, z); }
  senal(k, g, 0x141c33, s => { poner(s, new THREE.CylinderGeometry(0.15, 0.15, 0.006, 22).rotateX(Math.PI / 2), luz(0xf4efc8, 0.35), 0.03, 0.03, 0.0); const q = en(s, 0, 0.035, 0, 2.1, -0.02); cabezaLobo(q, 0x4a5060, 0xc4cad4); });
}

// ---------- Tormenta

function rayo(q, s, m) {
  const f = new THREE.Shape([[0.03, 0.5], [-0.13, 0.02], [-0.01, 0.02], [-0.07, -0.5], [0.16, 0.12], [0.03, 0.12], [0.14, 0.5]].map(([x, y]) => new THREE.Vector2(x * s, y * s)));
  return sinSombra(poner(q, new THREE.ExtrudeGeometry(f, { depth: 0.02 * s + 0.004, bevelEnabled: false }), m));
}
function tormenta(k, g) {
  manto(g, 0x0a1222, 0.55);
  const nube = [M(0x4a5162), M(0x39404f), M(0x5d6577)], n = suelto(g, 0, 0.74, -0.22);
  [[0, 0, 0, 0.2], [0.24, -0.02, 0.03, 0.16], [-0.25, -0.01, 0.02, 0.17], [0.44, -0.04, 0, 0.11], [-0.45, -0.04, 0.02, 0.11], [0.12, 0.09, -0.04, 0.15], [-0.13, 0.1, -0.02, 0.15], [0.1, -0.03, 0.15, 0.14], [-0.14, -0.03, 0.15, 0.13], [0.3, 0, -0.17, 0.14], [-0.28, 0, -0.18, 0.14], [0, 0, -0.2, 0.16]].forEach(([x, y, z, r], i) => bola(n, r, nube[i % 3], x, y, z, 0.72)); fundir(n);
  k.vivos.push(t => { n.position.x = Math.sin(t * 0.5) * 0.05; n.scale.setScalar(1 + Math.sin(t * 1.3) * 0.02); });
  copias(k, g, new THREE.CylinderGeometry(0.0022, 0.0022, 0.085, 3), brasaMat(0xaedcff, 0.7), 90, (o, i, t) => { const a = i * 2.4, r = 0.72 * Math.sqrt(i / 90), u = (t * 1.9 + i * 0.618) % 1; o.position.set(Math.cos(a) * r + u * 0.05, 0.68 * (1 - u) + 0.04, Math.sin(a) * r * 0.8 - 0.1); o.rotation.z = 0.08; });
  // Rayos que se turnan, con su fogonazo en el suelo.
  [[-0.32, -0.12], [0.36, -0.2], [0.05, 0.02], [-0.1, -0.5]].forEach(([x, z], i) => { const r = suelto(g, x, 0.33, z); rayo(r, 0.62, brasaMat(0xfff3a0, 1)); const h = suelto(g, x, 0.02, z); sinSombra(poner(h, new THREE.CircleGeometry(0.17, 18).rotateX(-Math.PI / 2), brasaMat(0xfff0a0, 0.5))); k.vivos.push(t => { const u = (t * 0.8 + i * 0.25) % 1, on = u < 0.1 || (u > 0.14 && u < 0.2); r.visible = h.visible = on; r.scale.x = i % 2 ? -1 : 1; }); });
  for (const [x, z, r] of [[-0.42, 0.32, 0.1], [0.45, 0.25, 0.12], [0.2, -0.05, 0.09], [-0.5, -0.25, 0.1]]) cil(g, r, r, 0.014, 14, mat(0x4f7fa8, { roughness: 0.1, metalness: 0.2 }), x, 0, z).scale.z = 0.7;
  // Remolinos en los bordes, como barrera.
  lados(1, (x, z, rot, i) => { const s = suelto(g, x * 0.96, 0, z * 0.96), m = mat(0xa8b8cc, { transparent: true, opacity: 0.6, side: THREE.DoubleSide }); for (let j = 0; j < 5; j++) { const a = poner(s, new THREE.TorusGeometry(0.022 + j * 0.018, 0.0085, 4, 14, 5.2).rotateX(Math.PI / 2), m, Math.sin(j) * 0.01, 0.025 + j * 0.05, 0); a.rotation.y = j; a.receiveShadow = false; } fundir(s); k.vivos.push(t => { s.rotation.y = -t * 5 + i; s.position.x = x * 0.96 + Math.sin(t * 0.9 + i) * 0.06 * Math.cos(rot); s.position.z = z * 0.96 - Math.sin(t * 0.9 + i) * 0.06 * Math.sin(rot); }); });
  senal(k, g, 0x1c2638, s => { for (const [x, y, r] of [[-0.08, 0.085, 0.065], [0.0, 0.11, 0.08], [0.085, 0.085, 0.062]]) bola(s, r, nube[2], x, y, 0.02, 0.8); const q = en(s, 0, 0.075, 0, 1, -0.045); rayo(q, 0.26, luz(0xffd83a, 0.9)); }, 1.32);
}

// ---------- Selva viva

function boca(q, color) {
  // Dos mandíbulas que se abren desde el fondo.
  return [1, -1].map(s => { const m = suelto(q); const c = poner(m, new THREE.SphereGeometry(0.075, 12, 6, 0, TAU, 0, Math.PI / 2), mat(color, { side: THREE.DoubleSide }), 0, 0, 0.075); c.scale.set(0.9, 0.62 * s, 1); const d = poner(m, new THREE.CircleGeometry(0.066, 14).rotateX(-Math.PI / 2 * s), M(0xe0407a), 0, s * 0.004, 0.075); d.scale.x = 0.9; for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI, x = Math.cos(a) * 0.064, z = 0.075 + Math.sin(a) * 0.071; barra(m, [x, 0, z], [x * 1.08, -s * 0.034, z + 0.008 * Math.sin(a)], 0.0055, 0.0008, M(0xf6f0d0), 4); } fundir(m); return m; });
}
function selva(k, g) {
  manto(g, 0x0c1c08, 0.4);
  const tallo = M(0x3f7a2c), osc = M(0x2c5a22), espina = M(0xd8c890);
  // Zarzas con espinas en cada lado.
  for (let i = 0; i < 6; i++) { const m = (Math.PI / 180) * (60 + 60 * i), q = en(g, Math.cos(m) * 0.75, Math.sin(m) * 0.75, Math.PI / 2 - m); for (let v = 0; v < 3; v++) { let p = null; for (let j = 0; j <= 10; j++) { const u = j / 10, c = [-0.27 + u * 0.54, 0.05 + Math.abs(Math.sin(u * Math.PI * 2 + v * 1.1)) * (0.13 - v * 0.02), Math.sin(u * 9 + v * 2) * 0.03]; if (p) { barra(q, p, c, 0.0155, 0.0155, v % 2 ? osc : tallo, 6); if (j % 2) barra(q, c, [c[0] + 0.012, c[1] + 0.045, c[2] + (v - 1) * 0.03], 0.0075, 0.0008, espina, 4); else { const h = bola(q, 0.026, M(0x5fa83c), c[0], c[1] + 0.012, c[2] + 0.018, 0.25); h.scale.x = 1.3; } } p = c; } } }
  [[-0.36, 0.3, 0.5, 0.95, 0x7ab83a], [0.37, 0.33, -0.5, 1, 0x9ac83a], [0, -0.12, 0, 1.55, 0x6aa83a], [-0.5, -0.32, 0.6, 1.05, 0x8ac04a], [0.5, -0.32, -0.6, 1.1, 0x7ab83a]].forEach(([x, z, r, s, c], i) => {
    const p = suelto(g, x, 0, z); p.rotation.y = r; p.scale.setScalar(s);
    barra(p, [0, 0, 0], [0.03, 0.1, -0.03], 0.024, 0.018, tallo, 7); barra(p, [0.03, 0.1, -0.03], [0, 0.21, -0.02], 0.018, 0.015, tallo, 7); for (let j = 0; j < 6; j++) { const a = j * 1.05; barra(p, [0, 0.015, 0], [Math.cos(a) * 0.075, 0.05, Math.sin(a) * 0.075], 0.012, 0.022, osc, 4); barra(p, [Math.cos(a) * 0.075, 0.05, Math.sin(a) * 0.075], [Math.cos(a) * 0.14, 0.012, Math.sin(a) * 0.14], 0.022, 0.001, tallo, 4); } fundir(p);
    const cab = suelto(p, 0, 0.215, -0.03), m = boca(cab, c);
    k.vivos.push(t => { const u = Math.sin(t * 2.2 + i * 1.7), ab = u > 0.75 ? 0.03 : 0.5 + u * 0.2; m[0].rotation.x = -ab; m[1].rotation.x = ab * 0.7; cab.rotation.set(0.15, Math.sin(t * 0.9 + i) * 0.4, 0); p.rotation.z = Math.sin(t * 1.4 + i) * 0.08; });
  });
  sube(k, g, 20, { color: 0xd8f07a, tam: 0.009, alto: 0.5, vel: 0.18 });
  senal(k, g, 0x16280f, s => { const q = suelto(s, 0, 0.0, 0.0); q.scale.setScalar(1.45); q.rotation.x = 0.1; const m = boca(q, 0x8ad03a); return t => { const ab = 0.42 + Math.sin(t * 3) * 0.2; m[0].rotation.x = -ab - 0.25; m[1].rotation.x = ab + 0.05; }; });
}

// ---------- Helada

function hielos(k, g) {
  manto(g, 0xe6f4ff, 0.72);
  const h1 = mat(0xa8e0ff, { roughness: 0.08, transparent: true, opacity: 0.88, emissive: 0x2a88cc, emissiveIntensity: 0.25 }), nieve = M(0xf6fbff), pelo = M(0xf2f6fa), cara = M(0x6aa8d8);
  const pua = (x, z, h, r, ix, iz) => barra(g, [x, 0, z], [x + ix, h, z + iz], r, 0.001, h1, 6);
  lados(4, (x, z, rot, i) => { const h = 0.17 + ((i * 5) % 4) * 0.045, c = Math.sin(rot), d = Math.cos(rot); pua(x, z, h, 0.04, c * 0.05, d * 0.05); pua(x + d * 0.045, z - c * 0.045, h * 0.6, 0.026, d * 0.05, -c * 0.05); });
  lugares(9, k.rnd, { rmax: 0.66, sep: 0.2, libre: 0.36, evitar: [[0, -0.15, 0.3]] }).forEach(([x, z], i) => { if (i % 2) bola(g, 0.07, nieve, x, 0.0, z, 0.55); else { pua(x, z, 0.2, 0.034, 0.02, 0); pua(x + 0.03, z + 0.01, 0.12, 0.024, 0.045, 0.02); pua(x - 0.03, z, 0.13, 0.024, -0.04, 0.01); } });
  // Yeti.
  const caraYeti = (q, y, z) => { bola(q, 0.085, pelo, 0, y, z, 0.95); const f = bola(q, 0.062, cara, 0, y - 0.006, z + 0.034, 0.85); f.scale.z = 0.85; for (const s of [-1, 1]) { bola(q, 0.013, M(0xffffff), s * 0.024, y + 0.012, z + 0.081); bola(q, 0.0065, NEGRO(), s * 0.023, y + 0.011, z + 0.092); caja(q, 0.036, 0.011, 0.014, pelo, s * 0.026, y + 0.024, z + 0.079).rotation.z = s * 0.35; barra(q, [s * 0.055, y + 0.055, z], [s * 0.105, y + 0.105, z - 0.005], 0.017, 0.001, M(0x8a94a8), 6); cono(q, 0.0055, 0.02, 4, M(0xffffff), s * 0.017, y - 0.04, z + 0.083); } caja(q, 0.055, 0.013, 0.012, M(0x20304a), 0, y - 0.045, z + 0.075); };
  let br; const y = figura(g, 0, -0.13, 0, 1.35, q => { for (const s of [-1, 1]) { cil(q, 0.045, 0.052, 0.08, 8, pelo, s * 0.05, 0, 0); caja(q, 0.075, 0.024, 0.1, cara, s * 0.052, 0, 0.022); } bola(q, 0.115, pelo, 0, 0.165, 0, 1.05); const p = bola(q, 0.075, M(0xd4e6f4), 0, 0.155, 0.056, 1.1); p.scale.z = 0.9; caraYeti(q, 0.31, 0.02); br = [-1, 1].map(s => { const b = suelto(q, s * 0.1, 0.225, 0); barra(b, [0, 0, 0], [s * 0.065, 0.11, 0.02], 0.043, 0.036, pelo, 8); bola(b, 0.045, cara, s * 0.072, 0.135, 0.024); fundir(b); return b; }); });
  k.vivos.push(t => { const u = Math.sin(t * 1.5); y.rotation.y = Math.sin(t * 0.7) * 0.4; y.position.y = Math.abs(Math.sin(t * 3)) * 0.02; br.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * (0.35 + u * 0.35); b.rotation.x = Math.sin(t * 6 + i * Math.PI) * 0.18; }); });
  copias(k, g, new THREE.OctahedronGeometry(1), brasaMat(0xffffff, 0.95), 60, (o, i, t) => { const a = i * 2.4 + t * 0.4, r = 0.78 * Math.sqrt(i / 60), u = (t * 0.28 + i * 0.618) % 1; o.position.set(Math.cos(a) * r, 0.85 * (1 - u), Math.sin(a) * r); o.rotation.set(t + i, t * 1.3, 0); o.scale.setScalar(0.0095 * Math.min(1, (1 - u) * 6)); });
  senal(k, g, 0x1c4a78, s => { const q = en(s, 0, 0.015, 0, 1.55, 0); caraYeti(q, 0, 0); });
}

// ---------- Lista

export const BLOQUEOS = [
  { id: 'goblins', nombre: 'Goblins', nota: 'Seis goblins saltando con dagas, antorchas y el botín. El símbolo es una cara de goblin.', crear: goblins },
  { id: 'incendio', nombre: 'Incendio', nota: 'La casilla entera prendida fuego, con grietas al rojo, brasas y humo. El símbolo es una llama.', crear: incendio },
  { id: 'dragon', nombre: 'Dragón', nota: 'Un dragón sobre su montaña de oro, que cada tanto escupe fuego sobre el número.', crear: dragon },
  { id: 'esqueletos', nombre: 'Esqueletos', nota: 'Guerreros que salen de la tierra y se vuelven a hundir, tumbas y costillas gigantes.', crear: esqueletos },
  { id: 'aranas', nombre: 'Arañas', nota: 'Una reina colgada de su tela, crías y presas envueltas.', crear: aranas },
  { id: 'lobos', nombre: 'Lobos', nota: 'La manada ronda el número mientras el jefe aúlla desde la roca.', crear: lobos },
  { id: 'tormenta', nombre: 'Tormenta', nota: 'Nubarrón con lluvia, rayos que caen de a uno y remolinos en los bordes.', crear: tormenta },
  { id: 'selva', nombre: 'Plantas carnívoras', nota: 'Zarzas con espinas y bocas que muerden.', crear: selva },
  { id: 'helada', nombre: 'Helada y yeti', nota: 'Todo congelado, púas de hielo, nieve y un yeti enojado.', crear: hielos },
];

export function crearBloqueoNuevo(v) {
  const g = new THREE.Group();
  let s = 7;
  for (const c of v.id) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const k = { vivos: [], rnd: () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; } };
  v.crear(k, g);
  fundir(g);
  g.userData.animar = t => { for (const f of k.vivos) f(t); };
  g.userData.animar(0);
  return g;
}
