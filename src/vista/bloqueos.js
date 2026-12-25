// Bandidos de prueba: distintas amenazas que cierran una casilla, cada una con su símbolo de bloqueo.
// Se ven en Assets y cada jugador los puede elegir como skin de su tablero; si no, van los de crearBloqueo (piezas.js).
// Las esquinas quedan libres para los pueblos y la ficha del número, a la vista.

import * as THREE from 'three';
import { despejar } from './despejar.js';
import { M, poner, caja, cil, cono } from './modelos.js';
import { FICHA_Z, lugares } from './piezas.js';
import { conMando } from './mando.js';
import { mat, luz, oro, en, talud, bola, torno, barra, suelto, secoArbol, fundir } from './construcciones.js';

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
  s.userData.parte = 'manto';
  sinSombra(poner(s, new THREE.CylinderGeometry(0.955, 0.955, 0.012, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opacidad, depthWrite: false }), 0, 0.008, 0));
}
// Muchas copias de una forma en una sola llamada de dibujo. mover(o, i, t) acomoda cada copia.
function copias(k, g, geo, m, n, mover) {
  const s = suelto(g), im = new THREE.InstancedMesh(geo, m, n), o = new THREE.Object3D();
  // Con nombre (k.parte) o según el lugar, el mando puede achicar cada copia por separado.
  const parte = k.parte, conNivel = g === k.raiz;
  s.userData.copias = true;
  if (parte) s.userData.parte = parte;
  im.frustumCulled = false;
  s.add(im);
  const paso = t => {
    for (let i = 0; i < n; i++) { o.rotation.set(0, 0, 0); mover(o, i, t); if (conNivel && k.zonas && o.position.y < 0.45 && k.zonas.some(w => Math.hypot(o.position.x - w.x, o.position.z - w.z) < w.r)) o.scale.setScalar(0.0001); if (k.nivel && conNivel) o.scale.multiplyScalar(k.nivel(parte, o.position.x, o.position.z)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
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
  s.userData.parte = 'senal';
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
export function goblin(k, g, x, z, rot, s, i) {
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
  q.userData.parte = 'goblin';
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
  const nudo = (q, r, m, x, y, z, sx, sy, sz) => { const b = bola(q, r, m, x, y, z); b.scale.set(sx, sy, sz); return b; };
  // Todo el bicho en un grupo: da vueltas sobre la casilla mirando a +z.
  const d = suelto(g);
  d.userData.parte = 'dragon';
  nudo(d, 0.12, piel, 0, 0, 0, 0.95, 0.85, 1.75); nudo(d, 0.095, panza, 0, -0.035, 0.03, 0.9, 0.8, 1.75);
  for (let i = 0; i < 6; i++) cono(d, 0.02, 0.06, 4, osc, 0, 0.105 - Math.abs(i - 2.5) * 0.011, -0.15 + i * 0.06);
  // Patas: muslo, canilla y garra abierta con uñas curvas, como un ave que está por agarrar.
  for (const s of [-1, 1]) for (const [z, e] of [[0.1, 0.85], [-0.1, 1.1]]) {
    const cadera = [s * 0.085, -0.05, z], rodilla = [s * (0.085 + 0.045 * e), -0.05 - 0.075 * e, z + 0.045 * e], tobillo = [s * (0.085 + 0.035 * e), -0.05 - 0.14 * e, z - 0.03 * e];
    nudo(d, 0.045 * e, piel, s * 0.1, -0.05 - 0.03 * e, z + 0.02 * e, 0.8, 1.25, 1.05); barra(d, cadera, rodilla, 0.036 * e, 0.022 * e, piel, 8); bola(d, 0.023 * e, piel, ...rodilla); cono(d, 0.01 * e, 0.035 * e, 5, osc, rodilla[0] + s * 0.012, rodilla[1], rodilla[2] + 0.015);
    barra(d, rodilla, tobillo, 0.02 * e, 0.013 * e, piel, 8); bola(d, 0.018 * e, osc, ...tobillo);
    for (const g of [-0.6, 0, 0.6, Math.PI]) { const atras = g > 2, l = (atras ? 0.024 : 0.038) * e, x = Math.sin(g), w = Math.cos(g), nud = [tobillo[0] + x * l, tobillo[1] - 0.008 * e, tobillo[2] + w * l]; barra(d, tobillo, nud, 0.011 * e, 0.009 * e, osc, 6); bola(d, 0.0095 * e, osc, ...nud); barra(d, nud, [nud[0] + x * 0.016 * e, nud[1] - 0.012 * e, nud[2] + w * 0.016 * e], 0.0085 * e, 0.005 * e, HUESO(), 5); barra(d, [nud[0] + x * 0.016 * e, nud[1] - 0.012 * e, nud[2] + w * 0.016 * e], [nud[0] + x * 0.014 * e, nud[1] - 0.034 * e, nud[2] + w * 0.014 * e], 0.005 * e, 0.0006, HUESO(), 5); }
  }
  // Cola en tramos encadenados, para que ondule.
  const cola = [];
  let padre = d, zc = -0.17;
  for (let i = 0; i < 6; i++) {
    const q = suelto(padre, 0, 0, zc), r = 0.072 * (1 - i / 6.6);
    barra(q, [0, 0, 0.012], [0, 0, -0.105], r, r * 0.8, piel, 8); cono(q, r * 0.4, r * 0.8 + 0.015, 4, osc, 0, r * 0.85, -0.05);
    if (i === 5) { const p = cono(q, 0.045, 0.1, 4, osc, 0, 0, -0.14); p.rotation.x = -Math.PI / 2; p.scale.z = 0.35; }
    cola.push(q); padre = q; zc = -0.1;
  }
  // Alas: hombro y punta por separado, así se doblan al subir.
  const alas = [-1, 1].map(s => {
    const a = suelto(d, s * 0.075, 0.05, 0.05), codo = [s * 0.24, 0.02, 0.06], cuerpo = [0, 0, -0.17];
    const tela2 = (q, puntas, desde) => {
      const v = [];
      for (let i = 0; i < puntas.length - 1; i++) { const m = [0, 1, 2].map(j => (puntas[i][j] + puntas[i + 1][j]) / 2 * 0.86 + desde[j] * 0.14); v.push(...desde, ...puntas[i], ...m, ...desde, ...m, ...puntas[i + 1]); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2)); poner(q, geo, tela);
    };
    const filo = [s * 0.2, -0.01, -0.24];
    barra(a, [0, 0, 0], codo, 0.026, 0.017, piel, 6); barra(a, codo, filo, 0.01, 0.003, osc, 5); cono(a, 0.011, 0.055, 5, HUESO(), codo[0], codo[1] + 0.02, codo[2]);
    tela2(a, [filo, cuerpo, [0, 0, 0]], codo);
    const punta = suelto(a, ...codo), dedos = [[0.34, 0.0, -0.05], [0.31, -0.01, -0.19], [0.17, -0.02, -0.29]].map(([x, y, z]) => [s * x, y, z]);
    for (const q of dedos) barra(punta, [0, 0, 0], q, 0.013, 0.003, osc, 5);
    tela2(punta, [...dedos, [filo[0] - codo[0], filo[1] - codo[1], filo[2] - codo[2]]], [0, 0, 0]);
    fundir(punta); fundir(a);
    return { a, punta, s };
  });
  const cu = suelto(d, 0, 0.02, 0.17), tramos = [[0, 0, 0], [0, 0.055, 0.075], [0, 0.085, 0.155], [0, 0.09, 0.235]];
  for (let i = 0; i < 3; i++) { const r = 0.068 - i * 0.012; barra(cu, tramos[i], tramos[i + 1], r, r - 0.012, piel, 8); bola(cu, r, piel, ...tramos[i]); cono(cu, 0.014, 0.045, 4, osc, 0, tramos[i][1] + r + 0.012, tramos[i][2]); }
  const cab = suelto(cu, 0, 0.095, 0.255); cab.scale.setScalar(1.3); cabezaDragon(cab, piel, osc);
  fundir(cab); fundir(cu);
  for (const q of cola) fundir(q);
  const boca = suelto(cab, 0, -0.03, 0.13);
  fundir(d);

  // Vuelo: vueltas sobre la casilla, y cada tanto baja la cabeza y larga una llamarada.
  const R = 0.36, GIRO = 0.62, CADA = 5, DURA = 1.5, hocico = new THREE.Vector3(), blanco = new THREE.Vector3();
  const pega = t => { const a = t * GIRO + 1.15; return blanco.set(Math.cos(a) * 0.45, 0.02, Math.sin(a) * 0.45); };
  let aliento = 0;
  const volar = t => {
    // recto: 1 cuando cruza el tablero, así deja de girar y mira hacia adelante.
    const recto = g.userData.mando ? g.userData.recto || 0 : 0, u = t % CADA, a = t * GIRO, bate = t * 4.2 + Math.sin(t * 0.8) * 0.8;
    aliento = Math.min(1, u / 0.25, Math.max(0, (DURA - u) / 0.3)) * (1 - recto);
    const baja = Math.min(1, Math.max(0, u < DURA ? 1 : 1 - (u - DURA) / 0.6)) * Math.min(1, u / 0.25) * (1 - recto);
    d.position.set(Math.cos(a) * R * (1 - recto), 1 + Math.sin(bate) * 0.035, Math.sin(a) * R * (1 - recto));
    const giro = Math.atan2(Math.sin(-a), Math.cos(-a)) * (1 - recto);
    d.rotation.set(0.05 + recto * 0.1, giro, 0.2 * (1 - recto), 'YXZ');
    for (const { a: ala, punta, s } of alas) { ala.rotation.z = s * (0.14 - Math.sin(bate) * 0.42); punta.rotation.z = s * (-0.1 - Math.sin(bate - 0.9) * 0.45); }
    cola.forEach((q, i) => q.rotation.set(Math.sin(t * 2.1 - i * 0.7) * 0.07, Math.sin(t * 1.6 - i * 0.6) * 0.16 + 0.07 * (1 - recto), 0));
    cu.rotation.set(Math.sin(t * 1.3) * 0.06 + baja * 0.55, -0.3 * baja + Math.sin(t * 0.9) * 0.15 * (1 - baja), 0);
    cab.rotation.set(0.1 + baja * 0.5, 0, 0);
    boca.updateWorldMatrix(true, false); g.worldToLocal(boca.getWorldPosition(hocico)); pega(t);
  };
  volar(0);
  k.vivos.push(volar);
  const chorro = suelto(g);
  chorro.userData.copias = true;
  [[0xe8380c, 0.8], [0xff8a1a, 0.85], [0xffe06a, 0.6]].forEach(([c, e], j) => copias(k, chorro, new THREE.IcosahedronGeometry(1, 0), brasaMat(c, 1), 22, (o, i, t) => {
    const u = (t * 1.9 + i / 22 + j * 0.015) % 1, ab = u * (0.1 - j * 0.03);
    o.position.lerpVectors(hocico, blanco, u);
    o.position.x += Math.sin(i * 5.1 + t * 3) * ab; o.position.z += Math.cos(i * 3.7) * ab; o.position.y += Math.sin(i * 2.3) * ab * 0.4 + 0.01 + j * u * 0.03;
    o.rotation.set(t * 6 + i, i, 0);
    o.scale.setScalar(aliento * e * (0.034 + u * 0.075) * (1 - u * u * 0.35) + 0.0001);
  }));
  // Donde pega queda un reguero de fuego que se apaga solo.
  [[0xe8380c, 1], [0xff8a1a, 0.7], [0xffe06a, 0.42]].forEach(([c, e], j) => copias(k, g, gota(), brasaMat(c, 1), 20, (o, i, t) => {
    const nace = 0.35 + (i / 20) * (DURA - 0.3), vuelta = Math.floor((t - nace) / CADA) * CADA, edad = t - nace - vuelta;
    if (vuelta < 0 || edad > 2.6) { o.scale.setScalar(0.0001); return; }
    pega(vuelta + nace);
    const h = Math.min(1, edad / 0.18) * Math.min(1, (2.6 - edad) / 1.4) * (0.13 + (i % 4) * 0.025);
    o.position.set(blanco.x + Math.sin(i * 4.1) * 0.07, 0, blanco.z + Math.cos(i * 2.9) * 0.07 + j * h * 0.13);
    o.rotation.set(Math.sin(t * 5 + i) * 0.12, i, Math.sin(t * 6 + i) * 0.16);
    o.scale.set(h * 0.62 * e + 0.0001, h * e * (1 + Math.sin(t * 11 + i + j) * 0.2) + 0.0001, h * 0.62 * e + 0.0001);
  }));
  // La casilla chamuscada: árboles quemados, rocas negras y algún foco prendido.
  for (const [x, z, h, r] of [[-0.6, 0.16, 0.24, 0.4], [0.62, 0.1, 0.27, 2], [0.42, -0.52, 0.22, 4], [-0.42, -0.5, 0.26, 1]]) secoArbol(g, x, z, h, r);
  for (const [x, z, r] of [[-0.5, 0.42, 0.05], [0.52, 0.36, 0.045], [-0.05, -0.68, 0.055], [-0.7, -0.12, 0.04]]) poner(g, new THREE.DodecahedronGeometry(r, 0), M(0x241c1a), x, r * 0.5, z);
  llamas(k, g, [[-0.62, 0, 0.3, 0.12], [0.68, 0, -0.06, 0.13], [0.24, 0, -0.62, 0.12], [-0.3, 0, 0.66, 0.09]]);
  sube(k, g, 16, { color: 0xffa02a, tam: 0.011, alto: 0.7, vel: 0.4 });
  senal(k, g, 0x2a120a, s => { const q = en(s, 0, 0.035, 0, 1.75, -0.005); q.rotation.x = 0.25; cabezaDragon(q, M(0xd23a28), osc); }, 1.6);
}

// ---------- Nube tóxica

function calavera(q, y = 0, ojos = 0x6dffa8) {
  bola(q, 0.05, HUESO(), 0, y, 0, 0.95); caja(q, 0.052, 0.03, 0.04, HUESO(), 0, y - 0.06, 0.018);
  for (const s of [-1, 1]) { bola(q, 0.0165, NEGRO(), s * 0.02, y + 0.002, 0.038); bola(q, 0.0075, luz(ojos, 1), s * 0.02, y + 0.002, 0.051); }
  cono(q, 0.007, 0.014, 3, NEGRO(), 0, y - 0.024, 0.047); for (let i = -1; i <= 1; i++) caja(q, 0.003, 0.02, 0.003, NEGRO(), i * 0.013, y - 0.058, 0.038);
}
function nubeToxica(k, g) {
  const { rnd } = k, acido = luz(0x9dff2a, 0.75), oscuro = M(0x26301a);
  manto(g, 0x1c2608, 0.62);
  // Charcos de ácido que burbujean, con el borde quemado.
  const charcos = [[-0.42, 0.22, 0.17], [0.44, 0.2, 0.15], [0.02, -0.12, 0.2], [-0.3, -0.46, 0.15], [0.36, -0.42, 0.16], [-0.34, 0.6, 0.1], [0.35, 0.6, 0.1]];
  for (const [x, z, q] of charcos) for (const [e, m, y] of [[1.22, oscuro, 0], [1, acido, 0.004], [0.62, luz(0xd8ff6a, 0.9), 0.007]]) { const c = cil(g, q * e, q * e, 0.012, 11, m, x, y, z); c.scale.z = 0.78; c.rotation.y = x * 9; }
  copias(k, g, new THREE.SphereGeometry(1, 8, 6), luz(0xc8ff5a, 0.8), 28, (o, n, t) => {
    const [x, z, q] = charcos[n % charcos.length], u = (t * (0.45 + (n % 4) * 0.12) + n * 0.618) % 1, a = n * 2.4;
    o.position.set(x + Math.cos(a) * q * 0.65, 0.012 + u * 0.03, z + Math.sin(a) * q * 0.5); o.scale.setScalar(u > 0.93 ? 0.0001 : 0.008 + u * 0.024);
  });
  // Barriles que pierden, con la marca de veneno.
  for (const [x, z, giro, caido] of [[-0.56, -0.02, 0.5, 1], [0.58, -0.06, -0.6, 0], [0.5, 0.42, -0.5, 1], [-0.52, 0.42, 0.4, 0], [0.1, -0.6, 0.2, 0]]) {
    const b = en(g, x, z, giro); if (caido) { b.rotation.set(Math.PI / 2, 0, giro); b.position.y = 0.062; b.position.z -= 0.07; }
    cil(b, 0.062, 0.062, 0.15, 12, M(0xe0b422), 0, 0, 0); for (const y of [0, 0.066, 0.138]) cil(b, 0.066, 0.066, 0.013, 12, M(0x3a3a34), 0, y, 0);
    cil(b, 0.05, 0.05, 0.006, 12, acido, 0, 0.149, 0);
    const c = en(b, 0, 0.1, 0.058, 0.42, 0); c.position.set(0, 0.112, 0.058); c.scale.setScalar(0.42); calavera(c, 0, 0x9dff2a);
    if (!caido) for (const [a, l] of [[0.5, 0.11], [1.5, 0.07], [-0.4, 0.09]]) barra(b, [Math.sin(a) * 0.064, 0.15, Math.cos(a) * 0.064], [Math.sin(a) * 0.066, 0.15 - l, Math.cos(a) * 0.066], 0.008, 0.012, acido, 5);
  }
  // Lo que quedó de la casilla: árboles secos y pasto quemado.
  secoArbol(g, -0.2, -0.62, 0.34, 1); secoArbol(g, 0.62, -0.26, 0.28, 3); secoArbol(g, -0.66, 0.2, 0.24, 2);
  lados(6, (x, z, rot, n) => { for (const q of [-1, 0, 1]) barra(g, [x, 0, z], [x + q * 0.022 + (rnd() - 0.5) * 0.02, 0.06 + rnd() * 0.05, z + (rnd() - 0.5) * 0.04], 0.007, 0.001, n % 2 ? M(0x4a4a22) : M(0x6a7020), 4); });
  // La nube: un manto espeso que se retuerce, y en el medio una cara de calavera que se forma con el gas.
  const verdes = [0x5f9a1e, 0x86c42c, 0xb4e84a], bultos = Array.from({ length: 48 }, (_, n) => { const a = n * 2.4, q = Math.sqrt(n / 48) * 0.62; return [Math.cos(a) * q * 1.08, 0.6 + (rnd() - 0.5) * 0.17, -0.28 + Math.sin(a) * q * 0.62, 0.11 + rnd() * 0.075]; });
  k.parte = 'nube';
  verdes.forEach((c, m) => { const l = bultos.filter((_, n) => n % 3 === m); copias(k, g, new THREE.IcosahedronGeometry(1, 2), mat(c, { transparent: true, opacity: 0.6, depthWrite: false, emissive: c, emissiveIntensity: 0.22 }), l.length, (o, n, t) => { const [x, y, z, q] = l[n], f = n * 1.9 + m; o.position.set(x + Math.sin(t * 0.7 + f) * 0.045, y + Math.sin(t * 0.9 + f * 1.3) * 0.03, z + Math.cos(t * 0.6 + f) * 0.04); o.scale.setScalar(q * (1 + Math.sin(t * 1.2 + f) * 0.13)); }); });
  k.parte = null;
  const cara = suelto(g, 0, 0.62, 0.15), gas = mat(0xd2f47a, { emissive: 0x8ac42a, emissiveIntensity: 0.35 }), hueco = M(0x18220a), ojo = luz(0xeaff7a, 1.2);
  cara.userData.parte = 'nube';
  bola(cara, 0.17, gas, 0, 0.03, -0.02); for (const q of [-1, 1]) { bola(cara, 0.085, gas, q * 0.1, -0.045, 0.02); const h = bola(cara, 0.048, hueco, q * 0.066, 0.022, 0.122); h.scale.y = 1.2; bola(cara, 0.017, ojo, q * 0.062, 0.018, 0.163); }
  cono(cara, 0.02, 0.045, 3, hueco, 0, -0.062, 0.142);
  const boca2 = suelto(cara, 0, -0.1, 0.02); bola(boca2, 0.085, gas, 0, -0.025, 0); for (let n = -2; n <= 2; n++) caja(boca2, 0.008, 0.045, 0.012, hueco, n * 0.027, -0.03, 0.08 - Math.abs(n) * 0.006); fundir(boca2);
  k.vivos.push(t => { cara.position.y = 0.62 + Math.sin(t * 1.1) * 0.025; cara.rotation.set(-0.35 + Math.sin(t * 0.8) * 0.06, Math.sin(t * 0.55) * 0.35, Math.sin(t * 0.9) * 0.07); boca2.position.y = -0.1 - Math.max(0, Math.sin(t * 1.6)) * 0.035; });
  // Gotas de ácido que caen, vapor que brota de los charcos y bruma a ras del piso.
  k.parte = 'nube';
  copias(k, g, new THREE.SphereGeometry(1, 6, 5), acido, 22, (o, n, t) => { const a = n * 2.4, q = 0.6 * Math.sqrt(n / 22), u = (t * 0.6 + n * 0.618) % 1; o.position.set(Math.cos(a) * q, 0.52 * (1 - u * u) + 0.01, -0.28 + Math.sin(a) * q * 0.6); o.scale.set(0.008, 0.02, 0.008); });
  k.parte = null;
  for (const [x, z] of charcos.slice(0, 5)) sube(k, g, 5, { color: 0xa8e83a, tam: 0.05, alto: 0.34, r: 0.08, opacidad: 0.26, vel: 0.24, crece: true, cx: x, cz: z });
  sube(k, g, 12, { color: 0x8fc832, tam: 0.12, alto: 0.12, r: 0.66, opacidad: 0.14, vel: 0.12, crece: true });
  senal(k, g, 0x1e2a0c, s => { const q = en(s, 0, 0.03, 0, 2.1, 0.03); for (const a of [-1, 1]) { barra(q, [-0.068, a * 0.034 - 0.045, -0.004], [0.068, -a * 0.034 - 0.045, -0.004], 0.009, 0.009, HUESO(), 6); for (const b of [-1, 1]) bola(q, 0.013, HUESO(), b * 0.07, -a * b * 0.034 - 0.045, -0.004); } calavera(q, 0.005, 0x9dff2a); }, 1.32);
}

// ---------- Arañas

export function arana(q, color, marca) {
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
  reina.userData.parte = 'reina';
  k.vivos.push(t => { reina.position.y = 0.36 + Math.sin(t * 1.6) * 0.02; reina.rotation.set(0.12, Math.sin(t * 0.6) * 0.5, Math.sin(t * 2.3) * 0.05); });
  [[-0.38, 0.52, 0.6], [0.39, 0.53, -0.7], [-0.56, 0.05, 0.9], [0.56, 0.0, -0.9], [0.0, 0.79, 0]].forEach(([x, z, r], i) => { const q = figura(g, x, z, r, i === 4 ? 0.5 : 0.8, h => arana(h, [0x2c2430, 0x4a3324][i % 2], 0xffb03a)); q.userData.parte = 'cria'; k.vivos.push(t => { const f = Math.sin(t * 1.4 + i * 2); q.position.x = x + Math.sin(r) * f * 0.05; q.position.z = z + Math.cos(r) * f * 0.05; q.position.y = Math.abs(Math.sin(t * 13 + i)) * 0.006; q.rotation.y = r + Math.sin(t * 13 + i) * 0.05; }); });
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
  for (let i = 0; i < 3; i++) { const p = {}, q = figura(g, 0, 0, 0, 0.95, armar([0x5a6070, 0x474c5a, 0x6e6a68][i], 0xb4bac4, p)); q.userData.parte = 'lobo'; q.userData.partes = p; k.vivos.push(t => { const a = t * 0.55 + (i * TAU) / 3; q.position.set(Math.cos(a) * 0.4, Math.abs(Math.sin(t * 6 + i)) * 0.006, FICHA_Z - 0.06 + Math.sin(a) * 0.35); q.rotation.y = -a; p.patas.forEach((x, j) => { x.rotation.x = Math.sin(t * 6 + i + (j === 0 || j === 3 ? 0 : Math.PI)) * 0.5; }); p.cola.rotation.x = -2.1 + Math.sin(t * 4 + i) * 0.1; p.cab.rotation.set(0.15, -0.5 + Math.sin(t * 1.3 + i) * 0.2, 0); }); }
  const r = en(g, 0, -0.4); talud(r, 0.42, 0.32, 0.2, 0.18, 0.2, M(0x5b606a)); talud(r, 0.2, 0.2, 0.09, 0.1, 0.13, M(0x6a707b), -0.16, 0, 0.06);
  const pj = {}, jefe = figura(g, 0, -0.42, 0.25, 1.4, armar(0x23262f, 0x5a6070, pj), 0.2); jefe.userData.parte = 'jefe'; jefe.userData.partes = pj; k.vivos.push(t => { const u = Math.max(0, Math.min(1, Math.sin(t * 0.8) * 3)); pj.cab.rotation.x = -u * 0.95 + (1 - u) * 0.15; pj.cab.position.y = 0.2 + u * 0.02; pj.cola.rotation.x = -1.9 + Math.sin(t * 3) * 0.2; jefe.scale.y = 1.4 + Math.sin(t * 2.4) * 0.02; });
  for (const [x, z, a] of [[-0.55, -0.12, 0.7], [0.55, -0.15, -0.7]]) { const p = {}, q = figura(g, x, z, a, 0.95, armar(0x5a6070, 0xb4bac4, p)); q.userData.parte = 'lobo'; q.userData.partes = p; k.vivos.push(t => { p.cola.rotation.x = -2 + Math.sin(t * 5 + x) * 0.15; p.cab.rotation.set(0.3, Math.sin(t * 0.9 + x * 5) * 0.4, 0); }); }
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
  n.userData.parte = 'nube';
  [[0, 0, 0, 0.2], [0.24, -0.02, 0.03, 0.16], [-0.25, -0.01, 0.02, 0.17], [0.44, -0.04, 0, 0.11], [-0.45, -0.04, 0.02, 0.11], [0.12, 0.09, -0.04, 0.15], [-0.13, 0.1, -0.02, 0.15], [0.1, -0.03, 0.15, 0.14], [-0.14, -0.03, 0.15, 0.13], [0.3, 0, -0.17, 0.14], [-0.28, 0, -0.18, 0.14], [0, 0, -0.2, 0.16]].forEach(([x, y, z, r], i) => bola(n, r, nube[i % 3], x, y, z, 0.72)); fundir(n);
  k.vivos.push(t => { n.position.x = Math.sin(t * 0.5) * 0.05; n.scale.setScalar(1 + Math.sin(t * 1.3) * 0.02); });
  k.parte = 'nube';
  copias(k, g, new THREE.CylinderGeometry(0.0022, 0.0022, 0.085, 3), brasaMat(0xaedcff, 0.7), 90, (o, i, t) => { const a = i * 2.4, r = 0.72 * Math.sqrt(i / 90), u = (t * 1.9 + i * 0.618) % 1; o.position.set(Math.cos(a) * r + u * 0.05, 0.68 * (1 - u) + 0.04, Math.sin(a) * r * 0.8 - 0.1); o.rotation.z = 0.08; });
  k.parte = null;
  // Rayos que se turnan, con su fogonazo en el suelo.
  [[-0.32, -0.12], [0.36, -0.2], [0.05, 0.02], [-0.1, -0.5]].forEach(([x, z], i) => { const r = suelto(g, x, 0.33, z); rayo(r, 0.62, brasaMat(0xfff3a0, 1)); const h = suelto(g, x, 0.02, z); sinSombra(poner(h, new THREE.CircleGeometry(0.17, 18).rotateX(-Math.PI / 2), brasaMat(0xfff0a0, 0.5))); r.userData.parte = h.userData.parte = 'rayo'; k.vivos.push(t => { const u = (t * 0.8 + i * 0.25) % 1, on = u < 0.1 || (u > 0.14 && u < 0.2); r.visible = h.visible = on; r.scale.x = i % 2 ? -1 : 1; }); });
  for (const [x, z, r] of [[-0.42, 0.32, 0.1], [0.45, 0.25, 0.12], [0.2, -0.05, 0.09], [-0.5, -0.25, 0.1]]) cil(g, r, r, 0.014, 14, mat(0x4f7fa8, { roughness: 0.1, metalness: 0.2 }), x, 0, z).scale.z = 0.7;
  senal(k, g, 0x1c2638, s => { for (const [x, y, r] of [[-0.08, 0.085, 0.065], [0.0, 0.11, 0.08], [0.085, 0.085, 0.062]]) bola(s, r, nube[2], x, y, 0.02, 0.8); const q = en(s, 0, 0.075, 0, 1, -0.045); rayo(q, 0.26, luz(0xffd83a, 0.9)); }, 1.32);
}

// ---------- Tornado

// Centro del embudo a cada altura (u de 0 a 1): se tuerce como una soga.
const eje = (u, t) => [Math.sin(t * 1.5 + u * 3.6) * 0.075 * (0.25 + u), Math.cos(t * 1.15 + u * 2.9) * 0.055 * (0.25 + u)];
const anchoEmbudo = u => 0.05 + 0.4 * Math.pow(u, 1.55);
function tornado(k, g) {
  manto(g, 0x2a2118, 0.5);
  const tierra = M(0x5a4630), madera = M(0x7a5a38), T = 1.02;
  // El surco en espiral que fue dejando y cercos arrancados en los bordes.
  for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) {
    const a = j * 2.09 + i * 0.3, r = 0.2 + i * 0.075, p = bola(g, 0.05 - i * 0.004, tierra, Math.cos(a) * r, 0.004, -0.12 + Math.sin(a) * r, 0.35);
    p.scale.x = 1.9; p.rotation.y = -a - 0.9;
  }
  lados(3, (x, z, rot, i) => { const p = caja(g, 0.05, 0.13 + (i % 3) * 0.03, 0.022, madera, x, -0.01, z); p.rotation.set(Math.sin(i * 2.3) * 0.55, rot, Math.cos(i * 3.1) * 0.6); if (i % 2) barra(g, [x, 0.02, z], [x * 0.86 + Math.sin(i) * 0.09, 0.012, z * 0.86 + Math.cos(i) * 0.09], 0.014, 0.011, madera, 4); });
  const n = suelto(g, 0, 0, -0.13);
  n.userData.parte = 'tornado';
  // El embudo: aros abiertos apilados que giran, más rápido cuanto más abajo.
  const piel = (color, opacidad) => mat(color, { transparent: true, opacity: opacidad, side: THREE.DoubleSide, depthWrite: false });
  const capa = (color, opacidad, copiasN, grosor, extra, vuelta) => copias(k, n, new THREE.TorusGeometry(1, grosor, 5, 20, 5.1).rotateX(Math.PI / 2), piel(color, opacidad), copiasN, (o, i, t) => {
    const u = (i + 0.5) / copiasN, [x, z] = eje(u, t), r = anchoEmbudo(u) * extra * (1 + Math.sin(t * 4 + i * 1.3) * 0.04);
    o.position.set(x, 0.03 + u * T, z);
    o.rotation.set(Math.sin(t * 2 + i) * 0.09, -t * (9 - u * 5) * vuelta + i * 0.8, Math.cos(t * 1.7 + i) * 0.09);
    o.scale.set(r, r * 0.55 + 0.035, r);
  });
  capa(0x7d858e, 0.72, 17, 0.17, 1, 1);
  capa(0xcdd3d8, 0.5, 12, 0.1, 1.13, 1.25);
  capa(0x3a4048, 0.8, 14, 0.2, 0.72, 0.8);
  // Jirones de nube que giran en la boca, sin taparla: el tablero se mira desde arriba.
  const nube = suelto(n, 0, T + 0.05, 0), gris = [M(0x69717a), M(0x858d96), M(0x555c65)];
  for (let i = 0; i < 17; i++) { const a = i * TAU / 17, r = 0.47 + (i % 3) * 0.035, p = bola(nube, 0.12 - (i % 4) * 0.014, gris[i % 3], Math.cos(a) * r, (i % 2) * 0.04, Math.sin(a) * r, 0.5); p.scale.x = 1.45; p.rotation.y = Math.PI / 2 - a; }
  fundir(nube);
  k.vivos.push(t => { const [x, z] = eje(1, t); nube.position.set(x, T + 0.02, z); nube.rotation.y = -t * 2.2; });
  // Polvo que se levanta alrededor del pie.
  copias(k, n, new THREE.IcosahedronGeometry(1, 1), piel(0xb09a78, 0.5), 22, (o, i, t) => {
    const u = (t * 0.75 + i * 0.618) % 1, a = i * 2.4 - t * 3.4, r = 0.13 + u * 0.3;
    o.position.set(Math.cos(a) * r, 0.04 + u * 0.16, Math.sin(a) * r);
    o.scale.setScalar((0.03 + u * 0.06) * Math.sin(u * Math.PI) + 0.0001);
  });
  // Lo que se lleva: tablones y hojas que suben girando y salen despedidos arriba.
  const vuela = (geo, m, cuantos, vel, lejos, f) => copias(k, n, geo, m, cuantos, (o, i, t) => {
    const u = (t * vel + i / cuantos + f) % 1, a = -t * (4.6 - u * 2) + i * 2.4, [x, z] = eje(u, t), r = anchoEmbudo(u) * 1.12 + lejos + Math.sin(i * 5) * 0.03;
    o.position.set(x + Math.cos(a) * r, 0.06 + u * T * 0.94, z + Math.sin(a) * r);
    o.rotation.set(t * 5 + i, a, t * 3.7 + i * 2);
    o.scale.setScalar(Math.min(1, u * 9, (1 - u) * 6) + 0.0001);
  });
  vuela(new THREE.BoxGeometry(0.11, 0.012, 0.028), madera, 12, 0.21, 0.02, 0);
  vuela(new THREE.BoxGeometry(0.035, 0.004, 0.022), M(0x6fa23c), 20, 0.3, 0.05, 0.37);
  vuela(new THREE.DodecahedronGeometry(0.022, 0), M(0x8a8078), 9, 0.26, 0, 0.7);
  // Un techo entero y una vaca dando vueltas.
  const gira = (q, alto, vel, f) => k.vivos.push(t => {
    const u = alto + Math.sin(t * 0.9 + f) * 0.1, a = -t * vel + f, [x, z] = eje(u, t), r = anchoEmbudo(u) + 0.13;
    q.position.set(x + Math.cos(a) * r, 0.04 + u * T, z + Math.sin(a) * r);
    q.rotation.set(Math.sin(t * 1.9 + f) * 0.7, -a + t * 0.6, Math.cos(t * 1.4 + f) * 0.6);
  });
  const techo = suelto(n), teja = M(0xb5482e);
  for (const s of [-1, 1]) caja(techo, 0.16, 0.012, 0.075, teja, 0, 0, s * 0.03).rotation.x = s * 0.75;
  caja(techo, 0.166, 0.014, 0.014, M(0x7a2c1a), 0, 0.018, 0);
  fundir(techo); gira(techo, 0.66, 2.1, 2.2);
  const vaca = suelto(n), blanco = M(0xf4efe6), negro = M(0x2a2420);
  caja(vaca, 0.105, 0.055, 0.052, blanco); caja(vaca, 0.04, 0.03, 0.054, negro, -0.02, 0.027, 0); caja(vaca, 0.022, 0.02, 0.054, negro, 0.035, 0.012, 0);
  caja(vaca, 0.042, 0.038, 0.036, blanco, 0.068, 0.035, 0); caja(vaca, 0.014, 0.022, 0.03, M(0xe8a0a0), 0.093, 0.035, 0);
  for (const s of [-1, 1]) { cono(vaca, 0.006, 0.02, 4, HUESO(), 0.064, 0.072, s * 0.015); caja(vaca, 0.01, 0.01, 0.016, negro, 0.056, 0.06, s * 0.024); bola(vaca, 0.005, negro, 0.084, 0.06, s * 0.0185); for (const x of [-0.04, 0.036]) cil(vaca, 0.007, 0.006, 0.045, 5, x > 0 ? blanco : negro, x, -0.042, s * 0.018); }
  barra(vaca, [-0.052, 0.045, 0], [-0.085, 0.03, 0.012], 0.004, 0.003, blanco, 4);
  vaca.scale.setScalar(1.35); fundir(vaca); gira(vaca, 0.36, 2.6, 0);
  // Todo el tornado se pasea un poco, sin pararse sobre el número.
  k.vivos.push(t => { n.rotation.set(Math.sin(t * 0.8) * 0.05, 0, Math.sin(t * 0.6) * 0.07); });
  senal(k, g, 0x2b333c, s => {
    const claro = M(0xe4e8ec), osc = M(0x9aa4ae);
    for (let i = 0; i < 6; i++) { const w = 0.05 + i * 0.024, a = poner(s, new THREE.TorusGeometry(w, 0.017, 6, 16), i % 2 ? osc : claro, Math.sin(i * 1.3) * 0.022, -0.125 + i * 0.05, 0.03); a.rotation.x = Math.PI / 2 - 0.25; }
  }, 1.78);
}

// ---------- Selva viva

function boca(q, color) {
  // Dos mandíbulas que se abren desde el fondo.
  return [1, -1].map(s => { const m = suelto(q); const c = poner(m, new THREE.SphereGeometry(0.075, 12, 6, 0, TAU, 0, Math.PI / 2), mat(color, { side: THREE.DoubleSide }), 0, 0, 0.075); c.scale.set(0.9, 0.62 * s, 1); const d = poner(m, new THREE.CircleGeometry(0.066, 14).rotateX(-Math.PI / 2 * s), M(0xe0407a), 0, s * 0.004, 0.075); d.scale.x = 0.9; for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI, x = Math.cos(a) * 0.064, z = 0.075 + Math.sin(a) * 0.071; barra(m, [x, 0, z], [x * 1.08, -s * 0.034, z + 0.008 * Math.sin(a)], 0.0055, 0.0008, M(0xf6f0d0), 4); } fundir(m); return m; });
}
// Enredaderas: guías que trepan por los bordes, cruzan en arco y se arrastran por toda la casilla sin tapar el número.
function enredaderas(k, g) {
  const verdes = [M(0x3f7a2c), M(0x2c5a22), M(0x568f34), M(0x4a5a26)], { rnd } = k, hojas = [], puas = [];
  const dentro = (x, z) => Math.max(...[0, 1, 2].map(i => { const a = Math.PI / 3 * i; return Math.abs(Math.cos(a) * x + Math.sin(a) * z); })) < 0.78;
  const libre = (x, z, q = 0.35) => Math.hypot(x, z - FICHA_Z) > q;
  const guia = (pts, grosor, i, cada = 0.05) => {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), largo = c.getLength();
    poner(g, new THREE.TubeGeometry(c, Math.max(8, Math.round(largo / 0.035)), grosor, 5), verdes[i % verdes.length], 0, 0, 0);
    for (let d = cada; d < largo; d += cada) { const p = c.getPointAt(d / largo); (rnd() < 0.72 ? hojas : puas).push({ p, a: rnd() * TAU, b: (rnd() - 0.5) * 1.4, e: 0.75 + rnd() * 0.7, f: rnd() * TAU }); }
  };
  // Bordes: cinco guías trenzadas por lado, cada una a otra altura.
  for (let l = 0; l < 6; l++) {
    const m = (Math.PI / 180) * (60 + 60 * l), cx = Math.cos(m), cz = Math.sin(m);
    for (let v = 0; v < 5; v++) {
      const f = rnd() * TAU, pts = [];
      for (let j = 0; j <= 9; j++) { const u = -0.31 + (j / 9) * 0.62, d = 0.755 + Math.sin(j * 1.5 + f) * 0.035; pts.push([cx * d - cz * u, 0.02 + Math.abs(Math.sin(j * 0.95 + f)) * (0.1 + v * 0.045), cz * d + cx * u]); }
      guia(pts, 0.011 + (v % 3) * 0.005, l + v);
    }
  }
  // Rastreras: entran desde los bordes serpenteando y esquivan la ficha.
  for (let i = 0; i < 26; i++) {
    const m = (i / 26) * TAU + rnd() * 0.2;
    let x = Math.cos(m) * 0.74, z = Math.sin(m) * 0.74, a = m + Math.PI + (rnd() - 0.5);
    const pts = [[x, 0.02, z]], vira = rnd() < 0.5 ? 1 : -1;
    for (let j = 0; j < 9; j++) {
      a += Math.sin(j * 1.3 + i) * 0.55 + vira * 0.12;
      let ok = false;
      for (let q = 0; q < 12 && !ok; q++) { const nx = x + Math.cos(a) * 0.11, nz = z + Math.sin(a) * 0.11; if (dentro(nx, nz) && libre(nx, nz)) { x = nx; z = nz; ok = true; } else a += 0.5 * vira; }
      if (!ok) break;
      pts.push([x, 0.014 + (j % 2) * 0.03 + rnd() * 0.025, z]);
    }
    if (pts.length > 3) guia(pts, 0.008 + rnd() * 0.008, i);
  }
  // Arcos: lianas gruesas que cruzan de lado a lado por detrás del número, con guías que cuelgan.
  for (const [ax, az, bx, bz, h] of [[-0.7, 0.02, 0.05, -0.72, 0.4], [0.7, 0.05, -0.12, -0.7, 0.46], [-0.6, -0.4, 0.62, -0.36, 0.56], [-0.72, 0.2, -0.3, -0.62, 0.33], [0.72, 0.22, 0.32, -0.6, 0.35], [-0.4, 0.6, -0.72, -0.05, 0.27], [0.42, 0.6, 0.72, -0.08, 0.29]]) {
    const n = 9, en1 = j => { const u = j / n; return [ax + (bx - ax) * u + Math.sin(u * 9 + h * 20) * 0.03, 0.01 + Math.sin(u * Math.PI) * h, az + (bz - az) * u + Math.cos(u * 8) * 0.03]; };
    const eje = Array.from({ length: n + 1 }, (_, j) => en1(j));
    guia(eje, 0.021, 1, 0.045);
    // Otra más fina que se enrosca alrededor.
    guia(Array.from({ length: 28 }, (_, j) => { const p = en1((j / 27) * n), w = j * 1.15; return [p[0] + Math.cos(w) * 0.03, Math.max(0.01, p[1] + Math.sin(w) * 0.03), p[2] + Math.cos(w) * 0.012]; }), 0.0085, 2, 0.07);
    for (const j of [3, 5, 6]) { const p = en1(j), l = p[1] * (0.45 + rnd() * 0.35); guia([p, [p[0] + 0.02, p[1] - l * 0.4, p[2]], [p[0] - 0.015, p[1] - l * 0.75, p[2] + 0.015], [p[0] + 0.02, p[1] - l, p[2]]], 0.006, j, 0.04); }
  }
  // Hojas en forma de corazón, que tiemblan, y espinas.
  const f = new THREE.Shape(); f.moveTo(0, 0); f.bezierCurveTo(0.6, -0.25, 0.85, 0.4, 0, 1.15); f.bezierCurveTo(-0.85, 0.4, -0.6, -0.25, 0, 0);
  const hoja = new THREE.ShapeGeometry(f, 4).rotateX(-Math.PI / 2);
  const tonos = [0x5fa83c, 0x78bb45, 0x3f8a34];
  tonos.forEach((c, n) => { const l = hojas.filter((_, i) => i % 3 === n); copias(k, g, hoja, mat(c, { side: THREE.DoubleSide }), l.length, (o, i, t) => { const h = l[i]; o.position.copy(h.p); o.rotation.set(0.35 + Math.sin(t * 1.8 + h.f) * 0.14, h.a, h.b, 'YXZ'); o.scale.setScalar(0.042 * h.e); }); });
  copias(k, g, new THREE.ConeGeometry(0.008, 0.045, 4).translate(0, 0.022, 0), M(0xd8c890), puas.length, (o, i) => { const h = puas[i]; o.position.copy(h.p); o.rotation.set(h.b, h.a, h.b); });
  // Zarcillos enroscados que se estiran buscando algo que atrapar.
  [[-0.62, 0.14], [0.63, 0.12], [-0.2, -0.55], [0.24, -0.52], [-0.55, -0.12], [0.56, -0.1], [-0.36, 0.56], [0.36, 0.56]].forEach(([x, z], i) => {
    const q = suelto(g, x, 0, z), pts = [];
    for (let j = 0; j <= 22; j++) { const u = j / 22, w = Math.max(0, u - 0.45) * 17, d = 0.055 * Math.max(0, u - 0.4) * (1.9 - u); pts.push(new THREE.Vector3(Math.sin(u * 3) * 0.05 + Math.cos(w) * d, u * 0.36, Math.sin(w) * d)); }
    poner(q, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0095, 5), verdes[i % 3], 0, 0, 0);
    k.vivos.push(t => { q.rotation.set(Math.sin(t * 1.3 + i) * 0.22, Math.sin(t * 0.8 + i) * 0.7, Math.cos(t * 1.1 + i * 2) * 0.22); q.scale.y = 1 + Math.sin(t * 1.7 + i) * 0.12; });
  });
}
function selva(k, g) {
  manto(g, 0x0c1c08, 0.5);
  enredaderas(k, g);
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

// Bloque de hielo tallado: anillos irregulares que se angostan hasta una cresta corrida, azul abajo y blanco arriba.
function tempano(padre, x, z, r, h, rnd, { n = 9, dx = 0, dz = 0, y = 0 } = {}) {
  const capas = [[-0.06, 1.06], [0.07, 1], [0.16, 0.9], [0.4, 0.74], [0.64, 0.5], [0.85, 0.27], [1, 0.07]], pos = [], col = [], ruido = Array.from({ length: n }, () => 0.8 + rnd() * 0.34);
  const hondo = new THREE.Color(0x1f86b8), medio = new THREE.Color(0x8fd8f2), blanco = new THREE.Color(0xe6f7ff);
  const v = capas.map(([u, e]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + u * 0.35, q = r * e * ruido[i] * (0.93 + rnd() * 0.14); return [Math.cos(a) * q + dx * u, (u + (u > 0.1 && u < 1 ? (rnd() - 0.5) * 0.09 : 0)) * h, Math.sin(a) * q + dz * u, u]; }));
  const cumbre = [dx, h * 1.04, dz, 1.05];
  const tri = (...p) => { const tono = 0.94 + rnd() * 0.1; for (const q of p) { pos.push(q[0], q[1], q[2]); const c = q[3] < 0.3 ? hondo.clone().lerp(medio, Math.max(0, q[3]) / 0.3) : medio.clone().lerp(blanco, Math.min(1, (q[3] - 0.3) / 0.35)); col.push(c.r * tono, c.g * tono, c.b * tono); } };
  for (let c = 0; c < v.length - 1; c++) for (let i = 0; i < n; i++) { const m = (i + 1) % n; tri(v[c][i], v[c + 1][i], v[c][m]); tri(v[c][m], v[c + 1][i], v[c + 1][m]); }
  for (let i = 0; i < n; i++) tri(v[v.length - 1][i], cumbre, v[v.length - 1][(i + 1) % n]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return poner(padre, geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.22, emissive: 0x2a8cc8, emissiveIntensity: 0.3 }), x, y, z);
}
function hielos(k, g) {
  const { rnd } = k;
  // Agua helada que inundó la casilla, con espuma alrededor del témpano.
  const fondo = suelto(g);
  fondo.userData.parte = 'manto';
  sinSombra(poner(fondo, new THREE.CylinderGeometry(0.955, 0.955, 0.014, 6), M(0x1a6a94, { roughness: 0.15 }), 0, 0.009, 0));
  // El témpano: un macizo con tres picos que se mece despacio.
  const gran = suelto(g, 0, 0, -0.2);
  gran.userData.parte = 'tempano';
  tempano(gran, 0, 0, 0.42, 0.86, rnd, { n: 11, dx: -0.05, dz: -0.05 });
  tempano(gran, 0.33, 0.02, 0.25, 0.52, rnd, { n: 8, dx: 0.05 });
  tempano(gran, -0.35, 0.03, 0.26, 0.6, rnd, { n: 8, dx: -0.03, dz: -0.04 });
  tempano(gran, 0.12, -0.32, 0.23, 0.4, rnd, { n: 8 });
  const espuma = suelto(g, 0, 0.02, -0.2), me = brasaMat(0xe8fbff, 0.5);
  const orilla = [0, 1].map(() => { const o = sinSombra(poner(suelto(espuma), new THREE.RingGeometry(0.94, 1, 40).rotateX(-Math.PI / 2), me.clone(), 0, 0, 0)); return o; });
  k.vivos.push(t => {
    gran.position.y = Math.sin(t * 0.9) * 0.012; gran.rotation.set(Math.sin(t * 0.7) * 0.018, 0, Math.cos(t * 0.6) * 0.022);
    orilla.forEach((o, i) => { const u = (t * 0.22 + i * 0.5) % 1, e = 0.5 + u * 0.2; o.scale.set(e * 1.2, 1, e); o.material.opacity = 0.55 * (1 - u); });
  });
  // Bloques sueltos que cierran los seis lados y placas de hielo quebradas.
  lados(3, (x, z, rot, i) => { const q = suelto(g, x * 0.93, 0, z * 0.93); tempano(q, 0, 0, 0.075 + rnd() * 0.03, Math.hypot(x, z - FICHA_Z) < 0.42 ? 0.05 : 0.15 + ((i * 5) % 4) * 0.045, rnd, { n: 6, dx: (rnd() - 0.5) * 0.05 }); k.vivos.push(t => { q.position.y = Math.sin(t * 1.3 + i) * 0.012; q.rotation.z = Math.sin(t + i * 2) * 0.05; }); });
  const placa = mat(0xe4f6ff, { roughness: 0.2, flatShading: true });
  [[-0.46, 0.34, 0.12], [0.47, 0.33, 0.13], [-0.6, 0.1, 0.09], [0.62, 0.1, 0.085], [-0.3, 0.6, 0.075], [0.31, 0.6, 0.08]].forEach(([x, z, r], i) => {
    const q = suelto(g, x, 0.02, z); const c = cil(q, r * 0.92, r, 0.026, 5 + (i % 3), placa, 0, 0, 0); c.scale.z = 0.8;
    if (i < 2) { pinguino(q, i); q.userData.parte = 'pinguino'; }
    k.vivos.push(t => { q.position.y = 0.02 + Math.sin(t * 1.2 + i * 1.9) * 0.008; q.rotation.set(Math.sin(t * 1.1 + i) * 0.05, i + Math.sin(t * 0.3 + i) * 0.3, Math.cos(t + i) * 0.05); });
  });
  function pinguino(q, i) {
    const p = suelto(q, 0, 0.026, 0), n = NEGRO(), b = M(0xffffff), o = M(0xf09a2a); p.rotation.y = i ? -1.6 : 0.3; p.scale.setScalar(1.15);
    const cu = bola(p, 0.036, n, 0, 0.05, 0); cu.scale.y = 1.35; const pa = bola(p, 0.029, b, 0, 0.046, 0.013); pa.scale.y = 1.35; bola(p, 0.024, n, 0, 0.108, 0.003);
    for (const s of [-1, 1]) { bola(p, 0.009, b, s * 0.009, 0.112, 0.02); bola(p, 0.004, n, s * 0.009, 0.113, 0.029); caja(p, 0.018, 0.007, 0.028, o, s * 0.014, 0, 0.012); }
    barra(p, [0, 0.104, 0.024], [0, 0.101, 0.046], 0.006, 0.001, o, 4);
    fundir(p);
    const alas = [-1, 1].map(s => { const a = suelto(p, s * 0.033, 0.075, 0); caja(a, 0.007, 0.05, 0.024, n, s * 0.004, -0.045, 0); return a; });
    k.vivos.push(t => { p.rotation.z = Math.sin(t * 5 + i) * 0.1; alas.forEach((a, m) => { a.rotation.z = (m ? 1 : -1) * (0.35 + Math.abs(Math.sin(t * 5 + i)) * 0.5); }); });
  }
  // Cada tanto se desprende un pedazo, cae al agua y salpica.
  const trozo = suelto(g), onda = sinSombra(poner(g, new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2), brasaMat(0xffffff, 0.8), 0.4, 0.024, 0.18));
  suelto(g).add(onda);
  tempano(trozo, 0, -0.03, 0.055, 0.1, rnd, { n: 6 });
  k.vivos.push(t => {
    const u = (t % 5.5) / 5.5, c = Math.min(1, u / 0.14);
    trozo.position.set(0.3 + c * 0.1, u < 0.14 ? 0.5 * (1 - c * c) : -0.02 + Math.sin(t * 5) * 0.02 * (1 - u), -0.02 + c * 0.2); trozo.rotation.set(c * 2.5, 0, c * 1.4); trozo.scale.setScalar(u > 0.85 ? Math.max(0.001, (1 - u) / 0.15) : 1);
    const w = Math.max(0, Math.min(1, (u - 0.14) / 0.2)); onda.scale.set(0.03 + w * 0.17, 1, 0.03 + w * 0.17); onda.material.opacity = w > 0 && w < 1 ? 0.85 * (1 - w) : 0;
  });
  // Nieve fina, bruma fría y destellos sobre las caras del hielo.
  copias(k, g, new THREE.OctahedronGeometry(1), brasaMat(0xffffff, 0.95), 45, (o, i, t) => { const a = i * 2.4 + t * 0.4, r = 0.78 * Math.sqrt(i / 45), u = (t * 0.2 + i * 0.618) % 1; o.position.set(Math.cos(a) * r, 1 * (1 - u), Math.sin(a) * r); o.rotation.set(t + i, t * 1.3, 0); o.scale.setScalar(0.0085 * Math.min(1, (1 - u) * 6)); });
  sube(k, g, 9, { color: 0xe6f6ff, tam: 0.1, alto: 0.14, r: 0.6, y: 0.03, opacidad: 0.16, vel: 0.12, crece: true, cz: -0.15 });
  // Símbolo: el témpano con su parte hundida bajo la línea del agua.
  senal(k, g, 0x12466e, s => {
    const q = suelto(s, 0, -0.02, 0.02); q.scale.setScalar(0.92);
    tempano(q, 0, 0, 0.115, 0.17, rnd, { n: 7, dx: -0.02 });
    const h = tempano(q, 0, 0, 0.13, 0.13, rnd, { n: 7, dx: 0.02 }); h.rotation.x = Math.PI;
    h.material.color.set(0x5ab4e0);
    caja(q, 0.36, 0.012, 0.03, luz(0x8ae6ff, 0.6), 0, -0.004, 0.09);
    return t => { q.rotation.z = Math.sin(t * 1.4) * 0.06; };
  }, 1.36);
}
export const BLOQUEOS = [
  { id: 'goblins', nombre: 'Goblins', nota: 'Seis goblins saltando con dagas, antorchas y el botín. El símbolo es una cara de goblin.', crear: goblins },
  { id: 'incendio', nombre: 'Incendio', nota: 'La casilla entera prendida fuego, con grietas al rojo, brasas y humo. El símbolo es una llama.', crear: incendio },
  { id: 'dragon', nombre: 'Dragón', nota: 'Un dragón sobrevuela la casilla en círculos y cada tanto larga una llamarada que deja un reguero de fuego.', crear: dragon },
  { id: 'toxica', nombre: 'Nube tóxica', nota: 'Gas venenoso con cara de calavera, gotas de ácido, charcos que burbujean y barriles que pierden.', crear: nubeToxica },
  { id: 'aranas', nombre: 'Arañas', nota: 'Una reina colgada de su tela, crías y presas envueltas.', crear: aranas },
  { id: 'lobos', nombre: 'Lobos', nota: 'La manada ronda el número mientras el jefe aúlla desde la roca.', crear: lobos },
  { id: 'tormenta', nombre: 'Tormenta', nota: 'Nubarrón con lluvia, charcos y rayos que caen de a uno.', crear: tormenta },
  { id: 'tornado', nombre: 'Tornado', nota: 'Un embudo enorme que gira sobre la casilla y se lleva tablones, hojas, un techo y hasta una vaca.', crear: tornado },
  { id: 'selva', nombre: 'Plantas carnívoras', nota: 'Enredaderas que trepan, cruzan en arco y cubren toda la casilla, con bocas que muerden.', crear: selva },
  { id: 'helada', nombre: 'Témpano de hielo', nota: 'Un témpano enorme que flota en agua helada, pierde pedazos y tiene pingüinos alrededor.', crear: hielos },
];

// zonas: círculos de las ciudades vecinas y del número, que quedan libres.
export function crearBloqueoNuevo(v, zonas = []) {
  const g = new THREE.Group();
  let s = 7;
  for (const c of v.id) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const k = { raiz: g, zonas, vivos: [], rnd: () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; } };
  v.crear(k, g);
  if (zonas.length) {
    const mover = k.vivos;
    g.userData.animar = t => { for (const f of mover) f(t); };
    despejar(g, zonas);
    k.vivos = [g.userData.animar];
  }
  fundir(g);
  conMando(g, t => { for (const f of k.vivos) f(t); }, k);
  g.userData.animar(0);
  return g;
}
