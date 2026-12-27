// Construcciones rediseñadas: un pueblo y una ciudad con trazado, muralla y vida propios para cada imperio.
// Son las que usa la partida; las anteriores quedan en piezas.js y se comparan en Assets.
// El frente de cada una mira hacia +z. Lo que se mueve queda en userData.animar(t).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M, poner, caja, cil, cono, cupula, tejado, piramide } from './modelos.js';

const TAU = Math.PI * 2;
const SUELO = 0.037;

// Los materiales con opciones se comparten entre construcciones, igual que los lisos.
const guardados = new Map();
function mat(color, o) {
  const k = color + JSON.stringify(o);
  if (!guardados.has(k)) guardados.set(k, M(color, o));
  return guardados.get(k);
}
const luz = (color, fuerza = 0.9) => mat(color, { emissive: color, emissiveIntensity: fuerza });
const oro = () => mat(0xf2c84b, { metalness: 0.55, roughness: 0.35 });
const agua = () => mat(0x3f9fc4, { roughness: 0.15, metalness: 0.1 });
const OSC = () => M(0x35271e);

// ---------- Formas

function en(g, x, z, rot = 0, s = 1, y = 0) {
  const q = new THREE.Group();
  q.position.set(x, y, z);
  q.rotation.y = rot;
  q.scale.setScalar(s);
  g.add(q);
  return q;
}
// Tronco de pirámide de base rectangular: muros en talud, techos a cuatro aguas, escalones.
function talud(g, w1, d1, w2, d2, h, m, x = 0, y = 0, z = 0) {
  const geo = new THREE.BoxGeometry(1, 1, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const arriba = p.getY(i) > 0;
    p.setXYZ(i, p.getX(i) * (arriba ? w2 : w1), p.getY(i) * h, p.getZ(i) * (arriba ? d2 : d1));
  }
  geo.computeVertexNormals();
  return poner(g, geo, m, x, y + h / 2, z);
}
const bola = (g, r, m, x, y, z, sy = 1) => { const o = poner(g, new THREE.IcosahedronGeometry(r, 1), m, x, y, z); o.scale.y = sy; return o; };
function torno(g, perfil, m, x, y, z, seg = 14) {
  return poner(g, new THREE.LatheGeometry(perfil.map(([r, h]) => new THREE.Vector2(r, h)), seg), m, x, y, z);
}
const bulbo = (g, r, h, m, x, y, z) => torno(g, [[r * 0.82, 0], [r, h * 0.2], [r * 0.97, h * 0.36], [r * 0.7, h * 0.58], [r * 0.3, h * 0.78], [r * 0.07, h * 0.93], [0.0005, h]], m, x, y, z);
// Barra entre dos puntos.
function barra(g, a, b, r1, r2, m, seg = 5) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const o = poner(g, new THREE.CylinderGeometry(r2, r1, d.length(), seg), m);
  o.position.copy(A).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return o;
}
// Cabeza de calavera de los no-muertos: mira a +x y ocupa lo mismo que la cabeza de un soldado (0.014).
function carahueso(g, x = 0, y = 0, z = 0) {
  const q = en(g, x, z, 0, 1, y), h = M(0xf0e8d2), n = M(0x17131c), v = luz(0x0fae5a, 0.55);
  caja(q, 0.0095, 0.0036, 0.0082, h, 0.0008, -0.0006, 0); caja(q, 0.0098, 0.0016, 0.0072, n, 0.0006, 0.0026, 0); for (const s of [-1, 0, 1]) caja(q, 0.0014, 0.002, 0.0015, h, 0.0055, 0.0024, s * 0.0023);
  caja(q, 0.0122, 0.0036, 0.0102, h, 0, 0.0042, 0); talud(q, 0.0135, 0.0145, 0.0145, 0.0148, 0.0054, h, -0.0003, 0.0076, 0); talud(q, 0.0145, 0.0148, 0.0095, 0.0098, 0.0034, h, -0.0003, 0.013, 0);
  for (const s of [-1, 1]) { const o = caja(q, 0.002, 0.0048, 0.005, n, 0.0064, 0.007, s * 0.0036); o.rotation.x = s * 0.22; caja(q, 0.002, 0.0022, 0.0022, v, 0.0071, 0.0082, s * 0.0034); const c = caja(q, 0.0024, 0.0014, 0.0062, h, 0.0072, 0.0118, s * 0.0036); c.rotation.x = s * 0.3; }
  cono(q, 0.0016, 0.0028, 3, n, 0.0062, 0.0046, 0); fundir(q); return q;
}
// Hueco con arco de medio punto, mirando a +z.
function arco(g, w, h, m, x, y, z, prof = 0.012) {
  caja(g, w, h - w / 2, prof, m, x, y, z);
  poner(g, new THREE.CylinderGeometry(w / 2, w / 2, prof, 12).rotateX(Math.PI / 2), m, x, y + h - w / 2, z);
}
const disco = (g, r, m, x, z, y = 0.004) => cil(g, r, r, y, 18, m, x, 0, z);

// Reparte algo en círculo mirando hacia afuera. salta: posiciones que quedan libres (la 0 es el frente).
function anillo(g, r, n, fn, salta = []) {
  for (let i = 0; i < n; i++) if (!salta.includes(i)) { const a = (i / n) * TAU; fn(en(g, Math.sin(a) * r, Math.cos(a) * r, a), i, 2 * r * Math.tan(Math.PI / n) + 0.004); }
}

// ---------- Cosas que se mueven

// Lo que cuelga de un grupo "suelto" no se funde con el resto, así puede moverse.
function suelto(g, x = 0, y = 0, z = 0) {
  const q = new THREE.Group();
  q.position.set(x, y, z);
  q.userData.suelto = true;
  g.add(q);
  return q;
}
function bandera(k, g, x, y, z, alto = 0.14, ancho = 0.07) {
  cil(g, 0.0026, 0.0034, alto, 5, M(0x7a624a), x, y, z);
  const f = suelto(g, x, y + alto - 0.028, z);
  const geo = new THREE.PlaneGeometry(ancho, 0.045, 5, 1).translate(ancho / 2, 0, 0);
  const tela = poner(f, geo, k.tela);
  const p = geo.attributes.position, fase = x * 9 + z * 7;
  k.vivos.push(t => {
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / ancho; p.setZ(i, Math.sin(t * 6 + fase - u * 5) * 0.012 * u); }
    p.needsUpdate = true;
    f.rotation.y = Math.sin(t * 0.9 + fase) * 0.25;
  });
  return tela;
}
function fuego(k, g, x, y, z, r = 0.022, c1 = 0xff7a1f, c2 = 0xffd04a) {
  const f = suelto(g, x, y, z);
  cono(f, r, r * 3, 6, luz(c1, 1), 0, 0, 0);
  cono(f, r * 0.55, r * 2, 5, luz(c2, 1), 0, 0, r * 0.5);
  k.vivos.push(t => { f.scale.set(1 + Math.sin(t * 11 + x * 50) * 0.12, 1 + Math.sin(t * 14 + z * 50) * 0.22, 1); f.rotation.y = t * 1.5; });
}
function humo(k, g, x, y, z, color = 0xe8e4dc, alto = 0.16, n = 3) {
  const m = mat(color, { transparent: true, opacity: 0.55, depthWrite: false });
  const ps = Array.from({ length: n }, () => { const s = suelto(g, x, y, z); const b = bola(s, 0.018, m, 0, 0, 0); b.castShadow = b.receiveShadow = false; return s; });
  k.vivos.push(t => ps.forEach((s, i) => { const u = (t * 0.3 + i / n) % 1; s.position.set(x + Math.sin(u * 5 + i) * 0.012 + u * 0.02, y + u * alto, z); s.scale.setScalar(0.35 + Math.sin(u * Math.PI) * 0.9); }));
}
// Lucecitas que flotan alrededor: luciérnagas o almas.
function luces(k, g, n, color, r, y, alto, tam = 0.007) {
  const m = luz(color, 1);
  const ps = Array.from({ length: n }, (_, i) => { const s = suelto(g); const b = bola(s, tam, m, 0, 0, 0, 1.4); b.castShadow = false; return { s, a: i * 2.4, r: r * (0.45 + ((i * 7) % 10) / 18) }; });
  k.vivos.push(t => ps.forEach(({ s, a, r: q }, i) => s.position.set(Math.cos(a + t * 0.35) * q, y + (0.5 + 0.5 * Math.sin(t * 0.9 + a * 3)) * alto, Math.sin(a + t * 0.35) * q)));
}
function chorro(k, g, x, y, z, h = 0.05) {
  const s = suelto(g, x, y, z);
  cil(s, 0.012, 0.004, h, 6, mat(0xd6f2ff, { transparent: true, opacity: 0.8 }));
  k.vivos.push(t => { s.scale.y = 0.85 + Math.sin(t * 9) * 0.15; });
}

// ---------- Plantas

const VERDES = [0x4f8f3e, 0x3f7d38, 0x62a24a];
function palmera(g, x, z, h = 0.14, s = 1) {
  const q = en(g, x, z, x * 20, s);
  barra(q, [0, 0, 0], [0.018, h, 0], 0.009, 0.006, M(0x8a6a42));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU, c = Math.cos(a), n = Math.sin(a), v = M(VERDES[i % 3]);
    barra(q, [0.018, h, 0], [0.018 + c * 0.034, h + 0.014, n * 0.034], 0.006, 0.008, v, 4);
    barra(q, [0.018 + c * 0.034, h + 0.014, n * 0.034], [0.018 + c * 0.062, h - 0.012, n * 0.062], 0.008, 0.001, v, 4);
  }
}
function cipres(g, x, z, h = 0.13) { cil(g, 0.005, 0.006, 0.02, 5, M(0x6a4a30), x, 0, z); torno(g, [[0.004, 0], [0.021, h * 0.2], [0.018, h * 0.55], [0.0005, h]], M(0x2f6a3c), x, 0.014, z, 7); }
function copa(g, x, z, h, r, colores, tronco = 0x7a5a3a) {
  cil(g, r * 0.14, r * 0.22, h, 6, M(tronco), x, 0, z);
  [[0, 0, 0, 1], [0.7, -0.2, 0.2, 0.68], [-0.6, -0.15, 0.35, 0.7], [0.05, -0.2, -0.65, 0.66]].forEach(([a, b, c, s], i) => bola(g, r * s, M(colores[i % colores.length]), x + a * r, h + r * (0.5 + b), z + c * r, 0.82));
}
function bambu(g, x, z, n = 5) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = 0.007 * Math.sqrt(i) * 1.6, h = 0.12 + ((i * 7) % 5) * 0.014, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    barra(g, [px, 0, pz], [px + Math.cos(a) * 0.012, h, pz + Math.sin(a) * 0.012], 0.0035, 0.003, M(0x86b04a), 5);
    for (let j = 0; j < 3; j++) cono(g, 0.011, 0.03, 4, M(VERDES[(i + j) % 3]), px + Math.cos(a + j * 2) * 0.014, h - 0.02 - j * 0.018, pz + Math.sin(a + j * 2) * 0.014).rotation.z = 1.1 * (j % 2 ? 1 : -1);
  }
}
function secoArbol(g, x, z, h = 0.17, rot = 0) {
  const q = en(g, x, z, rot), m = M(0x2c2630);
  barra(q, [0, 0, 0], [0.012, h * 0.5, 0], 0.012, 0.008, m);
  barra(q, [0.012, h * 0.5, 0], [-0.006, h, 0.004], 0.008, 0.002, m);
  for (const [y, dx, dy, dz] of [[0.45, 0.05, 0.04, 0.01], [0.55, -0.05, 0.05, 0.015], [0.72, 0.035, 0.045, -0.025], [0.62, 0, 0.04, 0.045]]) {
    barra(q, [0.006, h * y, 0], [dx, h * y + dy, dz], 0.005, 0.002, m, 4);
    barra(q, [dx, h * y + dy, dz], [dx * 1.35, h * y + dy + 0.03, dz * 0.6], 0.002, 0.001, m, 4);
  }
}

// ---------- Egipto

const ARENA = 0xe2c78f, ADOBE = 0xcfa96a, CALIZA = 0xf0e2bd;
function casaEgipto(k, g, x, z, w, d, h, rot = 0, toldo = false) {
  const q = en(g, x, z, rot);
  talud(q, w, d, w * 0.92, d * 0.92, h, M(ARENA));
  for (const [a, b, c, e] of [[w * 0.92, 0.008, 0, 1], [w * 0.92, 0.008, 0, -1]]) caja(q, a, 0.012, b, M(ADOBE), c, h, e * (d * 0.46 - 0.004));
  for (const s of [-1, 1]) caja(q, 0.008, 0.012, d * 0.92, M(ADOBE), s * (w * 0.46 - 0.004), h, 0);
  caja(q, 0.024, h * 0.6, 0.006, OSC(), -w * 0.18, 0, d / 2 - 0.002);
  caja(q, 0.014, 0.014, 0.006, OSC(), w * 0.2, h * 0.55, d / 2 - 0.004);
  if (toldo) {
    for (const a of [-1, 1]) for (const b of [-1, 1]) cil(q, 0.003, 0.003, 0.035, 4, M(0x7a5a36), a * w * 0.3, h, b * d * 0.28);
    caja(q, w * 0.72, 0.006, d * 0.7, k.col, 0, h + 0.035, 0).rotation.x = 0.12;
  }
  return q;
}
function obelisco(g, x, z, h = 0.2) {
  caja(g, 0.036, 0.014, 0.036, M(ADOBE), x, 0, z);
  talud(g, 0.024, 0.024, 0.014, 0.014, h, M(CALIZA), x, 0.014, z);
  piramide(g, 0.0105, 0.018, oro(), x, 0.014 + h, z);
}
function egiptoPueblo(k, g) {
  casaEgipto(k, g, -0.075, -0.07, 0.15, 0.12, 0.09, 0.1, true);
  caja(en(g, -0.1, -0.09, 0.1), 0.07, 0.055, 0.06, M(ARENA), 0, 0.09, 0);
  casaEgipto(k, g, 0.09, -0.055, 0.11, 0.1, 0.07, -0.25, false);
  casaEgipto(k, g, 0.095, 0.085, 0.09, 0.08, 0.055, -0.5, true);
  for (let i = 0; i < 4; i++) caja(g, 0.016, 0.018 * (i + 1), 0.03, M(ADOBE), 0.022 - i * 0.014, 0, -0.03);
  // Estanque con juncos y cántaros.
  disco(g, 0.055, M(ADOBE), -0.09, 0.095, 0.008); disco(g, 0.046, agua(), -0.09, 0.095, 0.011);
  for (const [x, z] of [[-0.13, 0.08], [-0.125, 0.11], [-0.06, 0.13]]) for (let i = 0; i < 3; i++) barra(g, [x + i * 0.006, 0, z], [x + i * 0.01 - 0.004, 0.04 + i * 0.006, z], 0.002, 0.001, M(VERDES[i]), 4);
  palmera(g, -0.16, 0.035, 0.15); palmera(g, 0.02, -0.155, 0.17); palmera(g, 0.005, 0.155, 0.1, 0.85);
  for (const [x, z] of [[0.03, 0.06], [0.04, 0.078], [0.022, 0.08]]) torno(g, [[0.004, 0], [0.01, 0.01], [0.005, 0.02], [0.007, 0.024]], M(0xb5623a), x, 0, z, 8);
  bandera(k, g, 0.15, 0, 0.02, 0.19);
}
function egiptoCiudad(k, g) {
  // Gran pirámide de caliza con la punta de oro y una más chica al lado.
  const H = 0.34, W = 0.33;
  for (let i = 0; i < 9; i++) { const a = 1 - i / 10, b = 1 - (i + 0.93) / 10; talud(g, W * a, W * a, W * b, W * b, H / 10, M(i % 2 ? 0xebdaaf : CALIZA), -0.055, (i * H) / 10, -0.09); }
  piramide(g, W * 0.0745, H / 9.4, oro(), -0.055, H * 0.9, -0.09);
  caja(g, 0.045, 0.045, 0.02, M(ADOBE), -0.055, 0, 0.072); caja(g, 0.024, 0.034, 0.022, OSC(), -0.055, 0, 0.074);
  piramide(g, 0.095, 0.12, M(ARENA), 0.18, 0, -0.13); piramide(g, 0.024, 0.031, k.col, 0.18, 0.0905, -0.13);
  // Esfinge.
  const e = en(g, 0.135, 0.045, -0.35, 1.15);
  caja(e, 0.05, 0.012, 0.13, M(ADOBE)); caja(e, 0.034, 0.03, 0.08, M(ARENA), 0, 0.012, -0.018);
  for (const s of [-1, 1]) caja(e, 0.011, 0.013, 0.055, M(ARENA), s * 0.012, 0.012, 0.035);
  talud(e, 0.05, 0.024, 0.026, 0.024, 0.042, k.col, 0, 0.035, 0.016); caja(e, 0.022, 0.026, 0.018, M(ARENA), 0, 0.044, 0.024);
  // Casas y palmeras.
  casaEgipto(k, g, -0.2, 0.09, 0.085, 0.075, 0.055, 0.5, true);
  casaEgipto(k, g, -0.12, 0.17, 0.075, 0.065, 0.045, 0.2);
  casaEgipto(k, g, 0.215, 0.12, 0.07, 0.06, 0.05, -0.9, true);
  palmera(g, -0.25, -0.02, 0.13, 0.85); palmera(g, 0.14, 0.19, 0.12, 0.8); palmera(g, 0.255, 0.02, 0.12, 0.8);
  // Pórtico de entrada: dos pilonos en talud con franja y estandartes, y sus obeliscos.
  for (const s of [-1, 1]) {
    talud(g, 0.11, 0.05, 0.088, 0.032, 0.13, M(CALIZA), s * 0.082, 0, 0.292);
    caja(g, 0.098, 0.012, 0.042, M(ADOBE), s * 0.082, 0.13, 0.292); caja(g, 0.099, 0.014, 0.043, k.col, s * 0.082, 0.098, 0.292);
    bandera(k, g, s * 0.082, 0.14, 0.292, 0.085, 0.05); obelisco(g, s * 0.05, 0.232, 0.13);
  }
  caja(g, 0.06, 0.02, 0.034, M(CALIZA), 0, 0.08, 0.292); bola(g, 0.012, oro(), 0, 0.106, 0.31);
  caja(g, 0.05, 0.003, 0.2, M(0xf6ebcc), 0, 0, 0.2);
  // Muralla de adobe en talud con merlones redondeados del color del jugador.
  anillo(g, 0.312, 18, (q, i, w) => { talud(q, w, 0.036, w, 0.024, 0.05, M(ADOBE)); for (const s of [-0.25, 0.25]) cil(q, 0.013, 0.015, 0.016, 7, k.col, s * w, 0.05, 0); }, [0, 1, 17]);
}

// ---------- Roma

const MARMOL = 0xf4efe4, TEJA = 0xb9502f, ESTUCO = 0xeeddbd;
function techoRomano(g, l, a, h, x, y, z, m = M(TEJA)) {
  tejado(g, l, a, h, m, x, y, z);
  cil(g, 0.005, 0.005, l, 6, M(0x9a3f25), x, y + h - l / 2, z).rotation.z = Math.PI / 2;
  for (let i = 1; i < 6; i++) { const f = -l / 2 + (i * l) / 6; for (const s of [-1, 1]) barra(g, [x + f, y + h, z], [x + f, y + 0.002, z + (s * a) / 2], 0.003, 0.003, M(0xcf6a44), 4); }
}
function casaRomana(k, g, x, z, l, a, h, rot = 0) {
  const q = en(g, x, z, rot);
  caja(q, l, h, a, M(ESTUCO)); caja(q, l + 0.003, h * 0.28, a + 0.003, M(0xa8432e));
  techoRomano(q, l * 1.12, a * 1.25, a * 0.42, 0, h, 0);
  arco(q, 0.024, h * 0.72, OSC(), 0, 0, a / 2);
  for (const s of [-1, 1]) caja(q, 0.014, 0.018, 0.008, OSC(), s * l * 0.33, h * 0.48, a / 2);
  return q;
}
const columna = (g, x, y, z, h, r = 0.008) => { cil(g, r * 0.85, r, h, 9, M(MARMOL), x, y, z); caja(g, r * 2.6, h * 0.07, r * 2.6, M(MARMOL), x, y + h * 0.95, z); caja(g, r * 2.6, h * 0.05, r * 2.6, M(MARMOL), x, y, z); };
function romaPueblo(k, g) {
  casaRomana(k, g, -0.07, -0.095, 0.17, 0.09, 0.08, 0.12);
  casaRomana(k, g, 0.115, -0.03, 0.12, 0.08, 0.065, -1.2);
  casaRomana(k, g, -0.13, 0.055, 0.1, 0.075, 0.06, 0.95);
  // Fuente en la plaza.
  disco(g, 0.075, M(0xd8cdb4), 0.0, 0.055, 0.005);
  cil(g, 0.042, 0.044, 0.018, 12, M(MARMOL), 0, 0, 0.055); cil(g, 0.036, 0.036, 0.02, 12, agua(), 0, 0, 0.055);
  cil(g, 0.006, 0.009, 0.04, 8, M(MARMOL), 0, 0, 0.055); cil(g, 0.021, 0.008, 0.01, 10, M(MARMOL), 0, 0.04, 0.055); chorro(k, g, 0, 0.05, 0.055, 0.025);
  // Viña y cipreses.
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { bola(g, 0.013, M(VERDES[(i + j) % 3]), 0.075 + i * 0.024, 0.017, 0.115 + j * 0.026 - i * 0.012, 0.9); if ((i + j) % 2) bola(g, 0.005, M(0x6a2a6a), 0.08 + i * 0.024, 0.022, 0.123 + j * 0.026 - i * 0.012); }
  cipres(g, 0.03, -0.17); cipres(g, 0.065, -0.165, 0.105); cipres(g, -0.185, -0.01, 0.12); cipres(g, -0.06, 0.17, 0.1);
  bandera(k, g, 0.185, 0, 0.045, 0.18);
}
function romaCiudad(k, g) {
  // Coliseo de dos pisos de arcos con un lado roto.
  const c = en(g, -0.09, -0.085, 0.3), ab = { side: THREE.DoubleSide }, R = 0.145;
  cil(c, R * 0.55, R * 0.55, 0.006, 20, M(0xe0c88f));
  poner(c, new THREE.CylinderGeometry(R * 0.95, R * 0.55, 0.09, 24, 1, true), mat(0xcdbf9f, ab), 0, 0.047, 0);
  for (let j = 0; j < 3; j++) poner(c, new THREE.TorusGeometry(R * (0.64 + j * 0.1), 0.003, 4, 24).rotateX(Math.PI / 2), M(0xb5a685), 0, 0.022 + j * 0.022, 0);
  for (let p = 0; p < 3; p++) for (let i = 0; i < 18; i++) {
    if (p === 2 && i > 3 && i < 11) continue;
    if (p === 1 && i > 5 && i < 9) continue;
    const a = (i / 18) * TAU, q = en(c, Math.sin(a) * R, Math.cos(a) * R, a, 1, p * 0.05);
    caja(q, 0.052, 0.05, 0.014, M(p % 2 ? 0xe4d7ba : 0xeee3ca)); if (p < 2) arco(q, 0.024, 0.036, OSC(), 0, 0.003, 0.006, 0.006); else caja(q, 0.012, 0.014, 0.006, OSC(), 0, 0.02, 0.006);
    caja(q, 0.054, 0.005, 0.02, M(MARMOL), 0, 0.046, 0);
  }
  bandera(k, c, 0, 0.004, 0, 0.12, 0.06);
  // Templo sobre podio con escalinata y frontón.
  const t = en(g, 0.145, -0.03, -0.35);
  for (let i = 0; i < 3; i++) caja(t, 0.15 - i * 0.008, 0.009, 0.2 - i * 0.016, M(i % 2 ? 0xe2d9c4 : MARMOL), 0, i * 0.009, 0);
  caja(t, 0.084, 0.085, 0.115, M(ESTUCO), 0, 0.027, -0.018); caja(t, 0.026, 0.06, 0.006, k.col, 0, 0.027, 0.041);
  for (const x of [-0.055, -0.0185, 0.0185, 0.055]) columna(t, x, 0.027, 0.075, 0.088);
  for (const s of [-1, 1]) for (const z of [0.038, 0.001, -0.036, -0.073]) columna(t, s * 0.055, 0.027, z, 0.088);
  caja(t, 0.136, 0.012, 0.18, M(MARMOL), 0, 0.115, 0); caja(t, 0.138, 0.006, 0.182, k.col, 0, 0.118, 0);
  const te = en(t, 0, 0, Math.PI / 2, 1, 0.127); techoRomano(te, 0.186, 0.146, 0.045, 0, 0, 0); tejado(te, 0.19, 0.11, 0.032, M(MARMOL), 0, 0.001, 0);
  bola(t, 0.009, oro(), 0, 0.178, 0.09);
  // Columna triunfal en el foro, casas y cipreses.
  disco(g, 0.06, M(0xdccfb2), 0.0, 0.14, 0.005); caja(g, 0.036, 0.022, 0.036, M(MARMOL), 0, 0, 0.14);
  cil(g, 0.011, 0.013, 0.13, 10, M(MARMOL), 0, 0.022, 0.14); for (let i = 0; i < 4; i++) { const r = poner(g, new THREE.TorusGeometry(0.0125, 0.0022, 4, 12), oro(), 0, 0.045 + i * 0.027, 0.14); r.rotation.set(Math.PI / 2 + 0.25, 0, 0); }
  caja(g, 0.026, 0.008, 0.026, M(MARMOL), 0, 0.152, 0.14); cono(g, 0.009, 0.03, 6, oro(), 0, 0.16, 0.14); bola(g, 0.006, oro(), 0, 0.192, 0.14);
  casaRomana(k, g, -0.17, 0.125, 0.1, 0.066, 0.05, 0.6); casaRomana(k, g, 0.14, 0.165, 0.09, 0.062, 0.048, -0.5);
  cipres(g, -0.075, 0.2, 0.09); cipres(g, 0.075, 0.115, 0.09); cipres(g, 0.075, -0.19, 0.12); cipres(g, 0.045, -0.225, 0.1); cipres(g, 0.245, 0.09, 0.09);
  // Muralla de piedra con torres de teja y arco de entrada.
  anillo(g, 0.312, 20, (q, i, w) => {
    caja(q, w, 0.046, 0.022, M(0xcfc2a4)); caja(q, w, 0.006, 0.028, k.col, 0, 0.046, 0); for (const s of [-0.3, 0, 0.3]) caja(q, 0.016, 0.012, 0.018, M(ESTUCO), s * w, 0.052, 0);
    if (i % 4 === 2) { caja(q, 0.056, 0.085, 0.05, M(ESTUCO)); caja(q, 0.012, 0.02, 0.054, OSC(), 0, 0.05, 0); piramide(q, 0.048, 0.034, M(TEJA), 0, 0.085, 0); }
  }, [0, 1, 19]);
  for (const s of [-1, 1]) { caja(g, 0.05, 0.1, 0.05, M(MARMOL), s * 0.06, 0, 0.3); caja(g, 0.054, 0.03, 0.054, M(MARMOL), s * 0.1, 0, 0.292); columna(g, s * 0.06, 0, 0.33, 0.09, 0.007); }
  caja(g, 0.176, 0.026, 0.056, M(MARMOL), 0, 0.1, 0.3); caja(g, 0.178, 0.008, 0.058, k.col, 0, 0.108, 0.3); arco(g, 0.07, 0.1, OSC(), 0, 0, 0.3, 0.03);
  for (const s of [-1, 1]) bandera(k, g, s * 0.075, 0.126, 0.3, 0.07, 0.045);
}

// ---------- China

const LACA = 0xb8322a, PIZARRA = 0x3d4a55, PIEDRA = 0xc4beb0;
// Techo curvo: alero tendido, faldón empinado, cumbrera y puntas levantadas.
function techoChino(g, w, d, h, m, x, y, z, punta = true) {
  const q = en(g, x, z, 0, 1, y);
  talud(q, w, d, w * 0.66, d * 0.66, h * 0.32, m); talud(q, w * 0.66, d * 0.66, punta ? 0.012 : w * 0.42, 0.012, h * 0.68, m, 0, h * 0.32, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    barra(q, [a * w * 0.33, h * 0.32, b * d * 0.33], [a * w * 0.49, 0.004, b * d * 0.49], 0.004, 0.004, M(0x2b353e), 4);
    barra(q, [a * w * 0.48, 0.003, b * d * 0.48], [a * w * 0.565, h * 0.24 + 0.006, b * d * 0.565], 0.005, 0.001, oro(), 4);
  }
  if (!punta) { caja(q, w * 0.46, 0.008, 0.01, M(0x2b353e), 0, h, 0); for (const s of [-1, 1]) cono(q, 0.006, 0.02, 5, oro(), s * w * 0.23, h + 0.002, 0); }
  return q;
}
function casaChina(k, g, x, z, w, d, h, rot = 0, techo = PIZARRA) {
  const q = en(g, x, z, rot);
  caja(q, w * 1.15, 0.01, d * 1.2, M(PIEDRA)); caja(q, w, h, d, M(0xeadfc6), 0, 0.01, 0);
  for (const a of [-1, -0.33, 0.33, 1]) caja(q, 0.008, h, 0.008, M(LACA), (a * w) / 2, 0.01, d / 2 + 0.002);
  caja(q, w * 1.02, 0.008, d * 1.03, M(LACA), 0, h, 0); caja(q, w * 0.24, h * 0.75, 0.006, M(0x6a1c16), 0, 0.01, d / 2);
  techoChino(q, w * 1.42, d * 1.55, d * 0.55, techo === 'col' ? k.col : M(techo), 0, 0.01 + h, 0, false);
  return q;
}
function farol(k, g, x, y, z, tam = 1) {
  const s = suelto(g, x, y, z);
  cil(s, 0.0015, 0.0015, 0.012 * tam, 4, OSC(), 0, -0.012 * tam, 0); bola(s, 0.011 * tam, luz(0xff4a2a, 0.75), 0, -0.02 * tam, 0, 0.85); cil(s, 0.005 * tam, 0.005 * tam, 0.003, 6, oro(), 0, -0.032 * tam, 0);
  k.vivos.push(t => { s.rotation.z = Math.sin(t * 2 + x * 30) * 0.22; });
}
function chinaPueblo(k, g) {
  casaChina(k, g, -0.055, -0.085, 0.15, 0.09, 0.07, 0.1);
  casaChina(k, g, 0.12, -0.01, 0.09, 0.07, 0.055, -0.95, 'col');
  // Estanque con puentecito rojo y nenúfares.
  const e = en(g, -0.055, 0.09, 0.25);
  const p = cil(e, 0.085, 0.085, 0.006, 18, M(PIEDRA)); p.scale.z = 0.62; const a = cil(e, 0.077, 0.077, 0.009, 18, agua()); a.scale.z = 0.6;
  for (const s of [-1, 1]) { barra(e, [-0.012, 0.004, s * 0.058], [-0.012, 0.028, s * 0.02], 0.006, 0.006, M(LACA), 4); barra(e, [0.012, 0.004, s * 0.058], [0.012, 0.028, s * 0.02], 0.006, 0.006, M(LACA), 4); const r = caja(e, 0.034, 0.005, 0.048, M(LACA), 0, 0.011, s * 0.038); r.rotation.x = s * 0.56; }
  caja(e, 0.034, 0.005, 0.042, M(LACA), 0, 0.025, 0); for (const s of [-1, 1]) caja(e, 0.003, 0.014, 0.05, oro(), s * 0.016, 0.028, 0);
  for (const [x, z] of [[-0.05, 0.01], [0.045, -0.012], [0.052, 0.014]]) { disco(e, 0.01, M(0x4f9a4a), x, z, 0.011); bola(e, 0.004, M(0xf6a8c4), x, 0.013, z); }
  bambu(g, -0.17, -0.03); bambu(g, 0.055, -0.165, 6);
  // Puerta de farolitos.
  for (const s of [-1, 1]) cil(g, 0.005, 0.006, 0.085, 6, M(LACA), 0.1 + s * 0.032, 0, 0.125);
  caja(g, 0.1, 0.007, 0.01, M(LACA), 0.1, 0.07, 0.125); talud(g, 0.115, 0.03, 0.08, 0.006, 0.014, k.col, 0.1, 0.083, 0.125); farol(k, g, 0.085, 0.07, 0.125); farol(k, g, 0.115, 0.07, 0.125);
  bandera(k, g, -0.165, 0, 0.055, 0.17);
}
function chinaCiudad(k, g) {
  // Pagoda de cinco pisos.
  const p = en(g, -0.075, -0.11, 0.12);
  caja(p, 0.21, 0.014, 0.21, M(PIEDRA)); caja(p, 0.18, 0.012, 0.18, M(0xdad4c6), 0, 0.014, 0); caja(p, 0.04, 0.02, 0.05, M(0xdad4c6), 0, 0, 0.11);
  let y = 0.026;
  for (let i = 0; i < 5; i++) {
    const w = 0.125 - i * 0.018, h = 0.046 - i * 0.002;
    caja(p, w, h, w, M(i % 2 ? 0xc93d30 : LACA), 0, y, 0);
    for (const r of [0, Math.PI / 2]) { const q = en(p, 0, 0, r, 1, y); for (const s of [-0.28, 0.28]) caja(q, w * 0.2, h * 0.55, w + 0.004, luz(0xffd27a, 0.45), s * w, h * 0.2, 0); }
    caja(p, w * 1.12, 0.005, w * 1.12, oro(), 0, y + h - 0.004, 0);
    techoChino(p, w * 1.72, w * 1.72, 0.036, i % 2 ? M(PIZARRA) : k.col, 0, y + h, 0); y += h + 0.018;
  }
  cil(p, 0.003, 0.004, 0.06, 5, oro(), 0, y, 0); for (let i = 0; i < 3; i++) cil(p, 0.011 - i * 0.003, 0.011 - i * 0.003, 0.004, 8, oro(), 0, y + 0.018 + i * 0.013, 0);
  // Palacio, casa y cerezo.
  casaChina(k, g, 0.145, -0.045, 0.13, 0.085, 0.055, -0.45, 0xd8962a);
  casaChina(k, g, -0.185, 0.1, 0.08, 0.06, 0.042, 0.65); casaChina(k, g, 0.18, 0.115, 0.075, 0.055, 0.04, -0.8);
  copa(g, 0.085, -0.2, 0.06, 0.05, [0xf6a8c4, 0xfbc6d8, 0xee8fb2], 0x5a3a2c); copa(g, -0.105, 0.17, 0.045, 0.034, [0xf6a8c4, 0xfbc6d8, 0xee8fb2], 0x5a3a2c); bambu(g, -0.245, -0.06, 4); bambu(g, 0.25, 0.03, 4);
  // Plaza con incensario.
  caja(g, 0.1, 0.004, 0.17, M(0xd2ccbd), 0.0, 0, 0.17); torno(g, [[0.008, 0], [0.02, 0.012], [0.022, 0.024], [0.016, 0.026]], oro(), 0, 0.004, 0.13, 10); humo(k, g, 0, 0.035, 0.13, 0xf0ece4, 0.12);
  // Muralla almenada con techito y puerta grande.
  anillo(g, 0.312, 20, (q, i, w) => {
    talud(q, w, 0.034, w, 0.026, 0.044, M(0xa9a294)); for (const s of [-0.33, 0, 0.33]) caja(q, 0.018, 0.013, 0.026, M(0xbcb5a6), s * w, 0.044, 0); caja(q, w, 0.006, 0.031, k.col, 0, 0.034, 0);
    if (i % 5 === 0) { caja(q, 0.05, 0.05, 0.045, M(LACA), 0, 0.044, 0); techoChino(q, 0.092, 0.085, 0.032, M(PIZARRA), 0, 0.094, 0); }
  }, [0, 1, 19]);
  talud(g, 0.2, 0.06, 0.18, 0.046, 0.07, M(0xa9a294), 0, 0, 0.298); arco(g, 0.05, 0.054, OSC(), 0, 0, 0.32, 0.026);
  caja(g, 0.13, 0.034, 0.034, M(LACA), 0, 0.07, 0.298); for (const x of [-0.04, 0, 0.04]) caja(g, 0.02, 0.02, 0.037, luz(0xffd27a, 0.45), x, 0.077, 0.298);
  techoChino(g, 0.2, 0.085, 0.036, k.col, 0, 0.104, 0.298, false); farol(k, g, -0.06, 0.068, 0.335, 1.2); farol(k, g, 0.06, 0.068, 0.335, 1.2);
  bandera(k, g, -0.12, 0.05, 0.29, 0.12, 0.05); bandera(k, g, 0.12, 0.05, 0.29, 0.12, 0.05);
}

// ---------- Maya

const CANTERA = 0xcbc3ab, CLARA = 0xe9e2cc, PAJA = 0xc79a45;
function choza(k, g, x, z, s = 1, rot = 0) {
  const q = en(g, x, z, rot, s);
  const b = cil(q, 0.08, 0.086, 0.018, 14, M(CANTERA)); b.scale.x = 1.25; const m = cil(q, 0.058, 0.06, 0.055, 14, M(0xe8d2ae), 0, 0.018, 0); m.scale.x = 1.3;
  const f = cil(q, 0.0595, 0.0605, 0.01, 14, k.col, 0, 0.026, 0); f.scale.x = 1.3; caja(q, 0.026, 0.042, 0.012, OSC(), 0, 0.018, 0.054);
  for (const [r1, r2, h, y] of [[0.05, 0.09, 0.036, 0.068], [0.024, 0.062, 0.034, 0.098], [0.004, 0.034, 0.03, 0.126]]) { const t = cil(q, r1, r2, h, 14, M(y > 0.09 && y < 0.12 ? 0xb5873a : PAJA), 0, y, 0); t.scale.x = 1.3; }
  barra(q, [-0.03, 0.155, 0], [0.03, 0.155, 0], 0.005, 0.005, M(0x8a6428));
}
function estela(g, x, z, h = 0.09, rot = 0) {
  const q = en(g, x, z, rot);
  caja(q, 0.045, 0.012, 0.03, M(CANTERA)); talud(q, 0.034, 0.016, 0.03, 0.014, h, M(0xb0a88f), 0, 0.012, 0);
  caja(q, 0.018, 0.016, 0.018, M(0x3aa583), 0, h * 0.62, 0); caja(q, 0.024, 0.008, 0.017, M(CLARA), 0, h * 0.42, 0.001); caja(q, 0.02, 0.008, 0.017, M(0x3aa583), 0, h * 0.24, 0.001);
}
function mayaPueblo(k, g) {
  choza(k, g, -0.075, -0.075, 1, 0.25); choza(k, g, 0.1, -0.055, 0.8, -0.5); choza(k, g, -0.1, 0.1, 0.62, 0.9);
  // Fogón comunal, estela de jade y maíz.
  disco(g, 0.03, M(CANTERA), 0.025, 0.055, 0.006); for (let i = 0; i < 7; i++) bola(g, 0.007, M(0x9a927c), 0.025 + Math.cos(i * 0.9) * 0.022, 0.007, 0.055 + Math.sin(i * 0.9) * 0.022); fuego(k, g, 0.025, 0.006, 0.055, 0.012); humo(k, g, 0.025, 0.05, 0.055, 0xd8d4ca, 0.13);
  estela(g, 0.0, 0.155, 0.075, 0.1);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const x = 0.085 + i * 0.026, z = 0.075 + j * 0.032 - i * 0.004; if (Math.hypot(x, z) > 0.2) continue; barra(g, [x, 0, z], [x, 0.055, z], 0.003, 0.002, M(0x5fae42)); for (const s of [-1, 1]) barra(g, [x, 0.022, z], [x + s * 0.014, 0.036, z + s * 0.004], 0.003, 0.001, M(0x4f9a3a), 4); cil(g, 0.004, 0.005, 0.014, 5, M(0xf8cc2e), x + 0.006, 0.032, z); }
  copa(g, 0.02, -0.17, 0.075, 0.042, VERDES); palmera(g, -0.18, 0.015, 0.12, 0.85);
  bandera(k, g, 0.175, 0, 0.005, 0.17);
}
function mayaCiudad(k, g) {
  // Gran templo escalonado con cuatro escalinatas, templo rojo y cresta calada.
  const p = en(g, -0.05, -0.075, 0.12); let y = 0;
  for (let i = 0; i < 7; i++) { const w = 0.33 - i * 0.036; talud(p, w, w, w * 0.95, w * 0.95, 0.03, M(i % 2 ? CANTERA : 0xd6cfb8), 0, y, 0); caja(p, w * 0.97, 0.004, w * 0.97, M(CLARA), 0, y + 0.027, 0); y += 0.03; }
  for (let r = 0; r < 4; r++) { const q = en(p, 0, 0, (r * Math.PI) / 2); for (let i = 0; i < 14; i++) caja(q, 0.05, 0.015 * (i + 1), 0.01, M(CLARA), 0, 0, 0.176 - i * 0.0088); for (const s of [-1, 1]) barra(q, [s * 0.03, 0.006, 0.18], [s * 0.03, 0.212, 0.052], 0.007, 0.007, M(CANTERA), 4); }
  caja(p, 0.084, 0.045, 0.07, M(0xb5432e), 0, y, 0); for (const x of [-0.024, 0, 0.024]) caja(p, 0.013, 0.032, 0.074, OSC(), x, y, 0);
  caja(p, 0.094, 0.01, 0.08, k.col, 0, y + 0.045, 0); talud(p, 0.082, 0.066, 0.06, 0.03, 0.02, M(CLARA), 0, y + 0.055, 0);
  for (let j = 0; j < 3; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) + j < 4) caja(p, 0.01, 0.014, 0.012, (i + j) % 2 ? k.col : M(CLARA), i * 0.0125, y + 0.075 + j * 0.0145, 0);
  for (const s of [-1, 1]) { bola(p, 0.011, M(0x3aa583), s * 0.034, 0.012, 0.19); fuego(k, p, s * 0.05, y - 0.028, 0.055, 0.008); }
  // Juego de pelota: dos taludes con aros.
  const j = en(g, 0.185, 0.03, 0.25);
  caja(j, 0.09, 0.003, 0.15, M(0x9fbf6a)); for (const s of [-1, 1]) { talud(j, 0.036, 0.14, 0.014, 0.135, 0.036, M(CANTERA), s * 0.046, 0, 0); caja(j, 0.012, 0.012, 0.136, k.col, s * 0.05, 0.036, 0); const a = poner(j, new THREE.TorusGeometry(0.011, 0.003, 5, 12), M(CLARA), s * 0.03, 0.045, 0); a.castShadow = true; }
  choza(k, g, -0.2, 0.125, 0.52, 0.7); choza(k, g, -0.105, 0.2, 0.46, 0.2); choza(k, g, 0.13, 0.185, 0.48, -0.4);
  estela(g, -0.035, 0.225, 0.06); estela(g, 0.05, 0.225, 0.06); copa(g, 0.155, -0.15, 0.08, 0.05, VERDES); copa(g, 0.21, -0.1, 0.055, 0.038, VERDES); copa(g, -0.25, 0.01, 0.05, 0.034, VERDES); palmera(g, 0.25, 0.1, 0.1, 0.75);
  // Muro bajo de piedra con greca de color y braseros.
  anillo(g, 0.312, 18, (q, i, w) => { talud(q, w, 0.036, w, 0.022, 0.034, M(CANTERA)); caja(q, w, 0.008, 0.027, k.col, 0, 0.034, 0); if (i % 2) { caja(q, w * 0.42, 0.016, 0.022, M(CLARA), 0, 0.042, 0); caja(q, w * 0.2, 0.012, 0.018, k.col, 0, 0.058, 0); } }, [0]);
  for (const s of [-1, 1]) { talud(g, 0.05, 0.05, 0.036, 0.036, 0.05, M(CLARA), s * 0.062, 0, 0.305); caja(g, 0.04, 0.008, 0.04, k.col, s * 0.062, 0.05, 0.305); fuego(k, g, s * 0.062, 0.058, 0.305, 0.011); }
  bandera(k, g, -0.13, 0.03, 0.283, 0.13, 0.05); bandera(k, g, 0.13, 0.03, 0.283, 0.13, 0.05);
}

// ---------- India

const NACAR = 0xf8f3e8, ROSA = 0xe0a184, ROJIZA = 0xb9583c;
function chhatri(g, x, y, z, s, cupulaM) {
  const q = en(g, x, z, 0, s, y);
  cil(q, 0.03, 0.03, 0.006, 8, M(NACAR)); for (let i = 0; i < 6; i++) cil(q, 0.0035, 0.0035, 0.034, 5, M(NACAR), Math.cos(i * 1.047) * 0.022, 0.006, Math.sin(i * 1.047) * 0.022);
  cil(q, 0.034, 0.03, 0.007, 12, M(NACAR), 0, 0.04, 0); bulbo(q, 0.026, 0.045, cupulaM, 0, 0.047, 0); cono(q, 0.003, 0.018, 5, oro(), 0, 0.09, 0);
}
function casaIndia(k, g, x, z, w, d, h, rot, color, conCupula) {
  const q = en(g, x, z, rot);
  caja(q, w, h, d, M(color)); caja(q, w * 1.1, 0.007, d * 1.1, M(NACAR), 0, h, 0); caja(q, w * 0.98, 0.01, d * 0.98, M(color), 0, h + 0.007, 0);
  arco(q, 0.026, h * 0.72, M(0x5a2f4a), 0, 0, d / 2); for (const s of [-1, 1]) arco(q, 0.014, 0.024, M(0x5a2f4a), s * w * 0.32, h * 0.42, d / 2, 0.008);
  if (conCupula) chhatri(q, 0, h + 0.015, 0, w * 8, k.col); else for (const a of [-1, 1]) for (const b of [-1, 1]) bulbo(q, 0.007, 0.018, k.col, a * w * 0.43, h + 0.015, b * d * 0.43);
  return q;
}
function indiaPueblo(k, g) {
  casaIndia(k, g, -0.07, -0.08, 0.13, 0.11, 0.085, 0.15, ROSA, true); casaIndia(k, g, 0.095, -0.075, 0.095, 0.085, 0.065, -0.3, 0xf2d6a2, false); casaIndia(k, g, -0.135, 0.065, 0.08, 0.07, 0.055, 0.8, 0x9cc6cf, false);
  // Aljibe escalonado.
  const a = en(g, 0.055, 0.085, 0.3);
  for (let i = 0; i < 4; i++) { const w = 0.125 - i * 0.022, h = 0.026 - i * 0.006; for (const s of [-1, 1]) { caja(a, w, h, 0.011, M(i % 2 ? ROSA : 0xecc0a4), 0, 0, s * (w / 2 - 0.0055)); caja(a, 0.011, h, w, M(i % 2 ? ROSA : 0xecc0a4), s * (w / 2 - 0.0055), 0, 0); } }
  caja(a, 0.045, 0.006, 0.045, agua()); for (const s of [-1, 1]) bulbo(a, 0.008, 0.02, k.col, s * 0.057, 0.026, 0.057);
  copa(g, 0.165, 0.025, 0.055, 0.045, VERDES); palmera(g, 0.01, -0.17, 0.14, 0.9);
  // Guirnalda de caléndulas entre dos postes.
  for (const s of [-1, 1]) cil(g, 0.004, 0.005, 0.08, 5, M(0x8a5a34), -0.055 + s * 0.045, 0, 0.15); for (let i = 0; i <= 10; i++) { const u = i / 10; bola(g, 0.006, M(i % 2 ? 0xffa21f : 0xf2cf3a), -0.1 + u * 0.09, 0.078 - Math.sin(u * Math.PI) * 0.028, 0.15); }
  bandera(k, g, -0.175, 0, -0.005, 0.17);
}
function indiaCiudad(k, g) {
  // Palacio de mármol con gran cúpula, cuatro alminares y espejo de agua.
  const p = en(g, 0, -0.085);
  caja(p, 0.31, 0.022, 0.26, M(ROJIZA)); caja(p, 0.29, 0.014, 0.24, M(NACAR), 0, 0.022, 0);
  const oct = cil(p, 0.105, 0.105, 0.095, 8, M(NACAR), 0, 0.036, 0); oct.rotation.y = Math.PI / 8; const cor = cil(p, 0.109, 0.109, 0.008, 8, k.col, 0, 0.126, 0); cor.rotation.y = Math.PI / 8;
  for (let i = 0; i < 4; i++) { const q = en(p, 0, 0, (i * Math.PI) / 2, 1, 0.036); caja(q, 0.066, 0.112, 0.02, M(NACAR), 0, 0, 0.094); arco(q, 0.046, 0.086, M(0xd9b9a4), 0, 0.004, 0.1); arco(q, 0.022, 0.05, M(0x5a2f4a), 0, 0.004, 0.103); for (const s of [-1, 1]) { cil(q, 0.0035, 0.004, 0.126, 5, M(NACAR), s * 0.034, 0, 0.102); bola(q, 0.005, oro(), s * 0.034, 0.129, 0.102); } }
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, q = en(p, 0, 0, a, 1, 0.036); for (const y of [0.01, 0.05]) arco(q, 0.024, 0.034, M(0xd9b9a4), 0, y, 0.096); chhatri(q, 0, 0.098, 0.068, 0.62, k.col); }
  cil(p, 0.052, 0.054, 0.026, 16, M(NACAR), 0, 0.132, 0); cil(p, 0.055, 0.055, 0.005, 16, oro(), 0, 0.153, 0); bulbo(p, 0.066, 0.13, M(NACAR), 0, 0.157, 0); cil(p, 0.0025, 0.004, 0.04, 5, oro(), 0, 0.28, 0); bola(p, 0.007, oro(), 0, 0.298, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * 0.132, z = b * 0.107; cil(p, 0.009, 0.013, 0.2, 10, M(NACAR), x, 0.036, z); for (const y of [0.1, 0.165, 0.23]) cil(p, 0.015, 0.012, 0.005, 10, k.col, x, y, z); bulbo(p, 0.012, 0.03, M(NACAR), x, 0.236, z); cono(p, 0.002, 0.014, 4, oro(), x, 0.264, z); }
  caja(g, 0.056, 0.008, 0.17, M(ROSA), 0, 0, 0.145); caja(g, 0.04, 0.011, 0.155, agua(), 0, 0, 0.145); for (const z of [0.1, 0.145, 0.19]) chorro(k, g, 0, 0.011, z, 0.022);
  for (const s of [-1, 1]) for (const z of [0.085, 0.125, 0.165, 0.205]) cipres(g, s * 0.045, z, 0.05);
  casaIndia(k, g, -0.17, 0.12, 0.085, 0.075, 0.055, 0.7, ROSA, true); casaIndia(k, g, 0.165, 0.12, 0.08, 0.07, 0.05, -0.7, 0xf2d6a2, true); casaIndia(k, g, 0.105, 0.21, 0.055, 0.05, 0.038, -0.3, 0x9cc6cf, false); casaIndia(k, g, -0.11, 0.205, 0.055, 0.05, 0.038, 0.3, 0xf2d6a2, false);
  copa(g, -0.225, 0.03, 0.045, 0.034, VERDES); copa(g, 0.225, 0.03, 0.045, 0.034, VERDES);
  // Muralla de arenisca con arcos ciegos y quioscos; gran portal.
  anillo(g, 0.312, 20, (q, i, w) => { caja(q, w, 0.044, 0.022, M(ROJIZA)); arco(q, 0.03, 0.03, M(ROSA), -w * 0.24, 0.004, 0.008); arco(q, 0.03, 0.03, M(ROSA), w * 0.24, 0.004, 0.008); caja(q, w, 0.007, 0.028, k.col, 0, 0.044, 0); if (i % 5 === 0 || i === 7 || i === 13) chhatri(q, 0, 0.051, 0, 0.85, M(NACAR)); else for (const s of [-0.3, 0, 0.3]) bulbo(q, 0.007, 0.014, M(ROSA), s * w, 0.051, 0); }, [0, 1, 19]);
  caja(g, 0.18, 0.055, 0.044, M(ROJIZA), 0, 0, 0.298); caja(g, 0.09, 0.105, 0.05, M(ROJIZA), 0, 0, 0.298); arco(g, 0.058, 0.082, M(NACAR), 0, 0, 0.322); arco(g, 0.042, 0.066, OSC(), 0, 0, 0.326); caja(g, 0.094, 0.007, 0.054, k.col, 0, 0.105, 0.298);
  for (const s of [-1, 1]) { chhatri(g, s * 0.036, 0.112, 0.298, 0.6, M(NACAR)); chhatri(g, s * 0.078, 0.055, 0.298, 0.7, k.col); bandera(k, g, s * 0.118, 0.045, 0.287, 0.11, 0.045); }
}

// ---------- Orcos

const HUESO = 0xe9dfc2, TRONCO = 0x5e3f26, CUERO = 0x8f5a33, ROCA = 0x574a40;
const colmillo = (g, x, y, z, rumbo, alto, r = 0.012, abre = 0.35) => {
  const c = Math.cos(rumbo), s = Math.sin(rumbo), a = [x, y, z], b = [x + c * alto * abre, y + alto * 0.55, z + s * alto * abre];
  barra(g, a, b, r, r * 0.72, M(HUESO), 6); barra(g, b, [x + c * alto * abre * 0.8, y + alto, z + s * alto * abre * 0.8], r * 0.72, 0.0008, M(HUESO), 6);
};
function craneo(g, x, y, z, s = 1, rot = 0) {
  const q = en(g, x, z, rot, s, y);
  const c = bola(q, 0.03, M(HUESO), 0, 0.03, 0, 0.9); c.scale.z = 0.9; caja(q, 0.034, 0.02, 0.026, M(HUESO), 0, 0, 0.01);
  for (const a of [-1, 1]) { bola(q, 0.0085, OSC(), a * 0.012, 0.03, 0.0215); bola(q, 0.0045, luz(0xff5a1a, 0.7), a * 0.012, 0.03, 0.028); barra(q, [a * 0.022, 0.04, 0], [a * 0.055, 0.052, 0.004], 0.009, 0.006, M(HUESO)); barra(q, [a * 0.055, 0.052, 0.004], [a * 0.066, 0.085, 0.01], 0.006, 0.001, M(HUESO)); }
  for (let i = -1; i <= 1; i++) caja(q, 0.007, 0.012, 0.004, OSC(), i * 0.01, 0, 0.024);
}
function carpa(k, g, x, z, s = 1, rot = 0) {
  const q = en(g, x, z, rot, s);
  cil(q, 0.03, 0.085, 0.085, 8, M(CUERO)); cil(q, 0.012, 0.045, 0.05, 8, M(0x774a2a), 0, 0.082, 0); cil(q, 0.066, 0.075, 0.014, 8, k.col, 0, 0.02, 0);
  for (let i = 0; i < 5; i++) { const a = i * 1.257; barra(q, [Math.cos(a) * 0.012, 0.11, Math.sin(a) * 0.012], [-Math.cos(a) * 0.035, 0.18, -Math.sin(a) * 0.035], 0.005, 0.003, M(0x40291a), 4); }
  caja(q, 0.036, 0.055, 0.03, OSC(), 0, 0, 0.058).rotation.x = -0.35; for (const a of [-1, 1]) colmillo(q, a * 0.026, 0, 0.088, a > 0 ? 0 : Math.PI, 0.075, 0.009, 0.25);
  for (const [a, y] of [[1.2, 0.04], [2.9, 0.05], [4.2, 0.035]]) { const p = caja(en(q, Math.cos(a) * 0.063, Math.sin(a) * 0.063, -a + Math.PI / 2), 0.026, 0.024, 0.005, M(0xa87446), 0, y, 0); p.rotation.x = -0.55; }
}
const estaca = (g, x, z, h, m = TRONCO) => { cil(g, 0.01, 0.012, h, 6, M(m), x, 0, z); cono(g, 0.0105, 0.026, 6, M(0x8a6238), x, h, z); };
function orcosPueblo(k, g) {
  carpa(k, g, -0.075, -0.07, 1.1, 0.25); carpa(k, g, 0.1, -0.06, 0.82, -0.45);
  // Hoguera con asador y tótem de calavera.
  for (let i = 0; i < 6; i++) barra(g, [0.02 + Math.cos(i * 1.05) * 0.026, 0, 0.075 + Math.sin(i * 1.05) * 0.026], [0.02, 0.02, 0.075], 0.006, 0.005, M(0x3a2416)); fuego(k, g, 0.02, 0.01, 0.075, 0.018); humo(k, g, 0.02, 0.075, 0.075, 0x8a857e, 0.14);
  for (const s of [-1, 1]) barra(g, [0.02 + s * 0.05, 0, 0.075], [0.02 + s * 0.046, 0.058, 0.075], 0.004, 0.004, M(TRONCO)); barra(g, [-0.036, 0.054, 0.075], [0.076, 0.054, 0.075], 0.003, 0.003, M(TRONCO)); bola(g, 0.014, M(0x8a3f22), 0.02, 0.054, 0.075).scale.x = 1.7;
  cil(g, 0.012, 0.014, 0.1, 7, M(TRONCO), -0.13, 0, 0.075); for (const y of [0.03, 0.065]) cil(g, 0.016, 0.016, 0.012, 7, k.col, -0.13, y, 0.075); craneo(g, -0.13, 0.1, 0.075, 0.85, 0.2);
  // Empalizada a medio terminar al fondo.
  for (let i = 0; i < 17; i++) { const a = Math.PI * 1.02 + i * 0.12; estaca(g, Math.cos(a) * 0.196, Math.sin(a) * 0.196, 0.055 + ((i * 5) % 4) * 0.009, i % 3 ? TRONCO : 0x4d3320); }
  for (const [x, z] of [[0.13, 0.11], [0.15, 0.09]]) cil(g, 0.014, 0.015, 0.03, 8, M(0x7a4f2c), x, 0, z); cil(g, 0.0155, 0.0155, 0.004, 8, M(0x3c3a3a), 0.13, 0.013, 0.11);
  bandera(k, g, 0.175, 0, 0.045, 0.18);
}
function orcosCiudad(k, g) {
  // Fortaleza tallada en la roca, con cuernos, calavera por puerta y fuego en la cima.
  const f = en(g, -0.03, -0.095);
  for (const [x, z, r, h] of [[-0.11, 0.01, 0.075, 0.09], [0.115, 0.0, 0.07, 0.11], [0, -0.06, 0.12, 0.08], [-0.06, -0.08, 0.06, 0.14]]) { const p = cil(f, r * 0.6, r, h, 7, M(ROCA), x, 0, z); p.rotation.y = x * 9; }
  cil(f, 0.088, 0.125, 0.13, 8, M(0x6a5a4c)); cil(f, 0.1, 0.09, 0.022, 8, M(ROCA), 0, 0.13, 0); cil(f, 0.092, 0.092, 0.012, 8, k.col, 0, 0.116, 0);
  cil(f, 0.055, 0.072, 0.095, 8, M(0x6a5a4c), 0, 0.15, 0); cil(f, 0.074, 0.056, 0.022, 8, M(ROCA), 0, 0.24, 0);
  for (let i = 0; i < 8; i++) { const a = i * 0.785; colmillo(f, Math.cos(a) * 0.094, 0.14, Math.sin(a) * 0.094, a, 0.062, 0.01, 0.4); if (i % 2) colmillo(f, Math.cos(a) * 0.064, 0.255, Math.sin(a) * 0.064, a, 0.085, 0.011, 0.4); }
  fuego(k, f, 0, 0.255, 0, 0.034); humo(k, f, 0, 0.36, 0, 0x5a5450, 0.18);
  for (let i = 0; i < 5; i++) { const q = en(f, 0, 0, i * 1.257 + 0.6, 1, 0.18); caja(q, 0.014, 0.026, 0.01, luz(0xff8a2a, 0.8), 0, 0, 0.063); }
  craneo(f, 0, 0.012, 0.118, 1.7); caja(f, 0.05, 0.03, 0.02, OSC(), 0, 0, 0.112); caja(f, 0.034, 0.07, 0.005, k.col, 0, 0.165, 0.071).rotation.x = -0.15;
  // Fragua con lava, carpas y torre de vigía.
  const h = en(g, 0.175, 0.055, -0.6); caja(h, 0.09, 0.012, 0.07, M(ROCA)); for (const a of [-1, 1]) for (const b of [-1, 1]) cil(h, 0.005, 0.006, 0.06, 5, M(TRONCO), a * 0.036, 0.01, b * 0.026); tejado(h, 0.1, 0.09, 0.034, M(CUERO), 0, 0.068, 0); caja(h, 0.04, 0.024, 0.032, M(ROCA), -0.01, 0.012, 0); caja(h, 0.03, 0.004, 0.022, luz(0xff6a12, 1), -0.01, 0.036, 0); caja(h, 0.018, 0.018, 0.012, M(0x3c3a3c), 0.028, 0.012, 0.008); humo(k, h, -0.01, 0.1, 0, 0x6a645e, 0.12);
  caja(g, 0.022, 0.003, 0.17, luz(0xff6a12, 0.8), 0.115, 0, -0.03).rotation.y = 0.5;
  carpa(k, g, -0.175, 0.1, 0.72, 0.6); carpa(k, g, 0.105, 0.17, 0.6, -0.4); carpa(k, g, -0.075, 0.185, 0.52, 0.2);
  const t = en(g, -0.215, -0.09, 0.4); for (const a of [-1, 1]) for (const b of [-1, 1]) barra(t, [a * 0.028, 0, b * 0.028], [a * 0.018, 0.13, b * 0.018], 0.005, 0.004, M(TRONCO)); for (const y of [0.04, 0.085]) { caja(t, 0.05, 0.005, 0.005, M(0x4d3320), 0, y, 0.024); caja(t, 0.005, 0.005, 0.05, M(0x4d3320), 0.024, y, 0); } caja(t, 0.06, 0.006, 0.06, M(0x7a4f2c), 0, 0.13, 0); caja(t, 0.06, 0.014, 0.004, k.col, 0, 0.136, 0.028); piramide(t, 0.052, 0.04, M(CUERO), 0, 0.165, 0); for (const a of [-1, 1]) cil(t, 0.003, 0.003, 0.034, 4, M(TRONCO), a * 0.022, 0.134, 0);
  // Empalizada de troncos con faja de color y púas; portón de colmillos gigantes.
  anillo(g, 0.312, 18, (q, i, w) => { for (let j = 0; j < 5; j++) estaca(q, (j / 5 - 0.4) * w, 0, 0.05 + (((i * 5 + j) * 7) % 5) * 0.006, (i + j) % 3 ? TRONCO : 0x4d3320); caja(q, w, 0.012, 0.028, k.col, 0, 0.026, 0); if (i % 2 === 0) barra(q, [0, 0.01, 0.012], [0, 0.034, 0.05], 0.006, 0.001, M(HUESO)); if (i % 6 === 3) craneo(q, 0, 0.076, 0, 0.6); }, [0]);
  for (const s of [-1, 1]) { colmillo(g, s * 0.062, 0, 0.315, s > 0 ? 0 : Math.PI, 0.17, 0.018, 0.2); cil(g, 0.016, 0.018, 0.024, 8, M(0x3c3a3c), s * 0.062, 0, 0.315); bandera(k, g, s * 0.115, 0.03, 0.288, 0.14, 0.05); }
}

// ---------- No-muertos

const LOSA = 0x7f7b8b, SOMBRA = 0x4a4656, PIZ = 0x2b2836, ALMA = 0x6dffa8;
function lapida(g, x, z, rot = 0, s = 1, cruz = false) {
  const q = en(g, x, z, rot, s);
  caja(q, 0.034, 0.006, 0.05, M(0x4a4038), 0, 0, 0.026); const l = en(q, 0, 0); l.rotation.z = Math.sin(x * 90) * 0.16;
  if (cruz) { caja(l, 0.009, 0.05, 0.008, M(0x9692a2)); caja(l, 0.03, 0.009, 0.008, M(0x9692a2), 0, 0.03, 0); } else arco(l, 0.028, 0.042, M(0x9692a2), 0, 0, 0, 0.009);
}
// Torre gótica: fuste, ventanas que brillan, chapitel y pináculos.
function aguja(k, g, x, z, w, h, alto, y = 0) {
  caja(g, w, h, w, M(LOSA), x, y, z); caja(g, w * 1.14, 0.007, w * 1.14, M(SOMBRA), x, y + h * 0.62, z); caja(g, w * 1.18, 0.008, w * 1.18, M(SOMBRA), x, y + h - 0.004, z);
  for (const r of [0, Math.PI / 2]) { const q = en(g, x, z, r, 1, y); for (const s of [-1, 1]) arco(q, w * 0.3, h * 0.26, luz(ALMA, 0.75), 0, h * 0.67, (s * w) / 2, 0.005); }
  piramide(g, w * 0.72, alto, M(PIZ), x, y + h, z); cil(g, 0.0015, 0.0025, 0.026, 4, M(0x1c1a22), x, y + h + alto - 0.006, z);
  for (const a of [-1, 1]) for (const b of [-1, 1]) piramide(g, w * 0.13, alto * 0.34, M(SOMBRA), x + a * w * 0.5, y + h, z + b * w * 0.5);
}
function cripta(k, g, x, z, s = 1, rot = 0) {
  const q = en(g, x, z, rot, s);
  caja(q, 0.13, 0.012, 0.14, M(SOMBRA)); caja(q, 0.05, 0.008, 0.03, M(SOMBRA), 0, 0, 0.078); caja(q, 0.1, 0.068, 0.11, M(LOSA), 0, 0.012, 0);
  const t = en(q, 0, 0, Math.PI / 2, 1, 0.08); tejado(t, 0.135, 0.125, 0.062, M(PIZ), 0, 0, 0); tejado(t, 0.14, 0.085, 0.042, M(LOSA), 0, 0.001, 0);
  for (const a of [-1, 1]) { cil(q, 0.007, 0.008, 0.066, 7, M(0x9692a2), a * 0.038, 0.012, 0.06); piramide(q, 0.011, 0.034, M(SOMBRA), a * 0.056, 0.08, 0.058); }
  arco(q, 0.034, 0.055, luz(ALMA, 0.6), 0, 0.012, 0.055); caja(q, 0.003, 0.05, 0.014, M(0x1c1a22), 0, 0.012, 0.055); bola(q, 0.009, luz(ALMA, 0.8), 0, 0.102, 0.07); caja(q, 0.018, 0.052, 0.004, k.col, 0.05 * 0.76, 0.02, 0.07);
}
function muertosPueblo(k, g) {
  cripta(k, g, -0.07, -0.07, 1.1, 0.2); cripta(k, g, 0.105, -0.055, 0.78, -0.45);
  secoArbol(g, 0.03, -0.155, 0.19, 0.5); secoArbol(g, -0.175, 0.045, 0.13, 2.2);
  lapida(g, -0.105, 0.09, 0.2); lapida(g, -0.055, 0.105, 0.05, 1, true); lapida(g, -0.005, 0.1, -0.1, 0.9); lapida(g, -0.085, 0.15, 0.1, 0.9, true); lapida(g, -0.03, 0.16, 0, 0.9);
  // Caldero de almas y cerco de hierro.
  torno(g, [[0.012, 0], [0.03, 0.012], [0.032, 0.028], [0.026, 0.036]], M(0x24222b), 0.105, 0.006, 0.085, 12); disco(g, 0.026, luz(ALMA, 0.9), 0.105, 0.085, 0.036); humo(k, g, 0.105, 0.045, 0.085, 0x6dffa8, 0.13); for (let i = 0; i < 4; i++) barra(g, [0.105 + Math.cos(i * 1.57) * 0.034, 0, 0.085 + Math.sin(i * 1.57) * 0.034], [0.105, 0.008, 0.085], 0.005, 0.005, M(0x2c2630));
  for (let i = 0; i < 12; i++) { const a = 0.5 + i * 0.16, x = Math.cos(a) * 0.198, z = Math.sin(a) * 0.198; if (i === 6) continue; cil(g, 0.002, 0.002, 0.044, 4, M(0x1c1a22), x, 0, z); cono(g, 0.005, 0.012, 4, M(0x1c1a22), x, 0.044, z); }
  luces(k, g, 6, ALMA, 0.19, 0.03, 0.14); bandera(k, g, 0.17, 0, 0.03, 0.2);
}
function muertosCiudad(k, g) {
  // Catedral: nave con arbotantes, dos torres al frente, rosetón y aguja mayor.
  const c = en(g, -0.01, -0.07);
  caja(c, 0.24, 0.014, 0.29, M(SOMBRA)); caja(c, 0.1, 0.12, 0.2, M(LOSA), 0, 0.014, -0.02); caja(c, 0.16, 0.06, 0.19, M(LOSA), 0, 0.014, -0.02);
  const n = en(c, 0, -0.02, Math.PI / 2, 1, 0.134); tejado(n, 0.206, 0.12, 0.078, M(PIZ), 0, 0, 0); caja(n, 0.206, 0.006, 0.005, M(SOMBRA), 0, 0.077, 0); for (let i = -4; i <= 4; i++) cono(n, 0.003, 0.014, 4, M(SOMBRA), i * 0.022, 0.08, 0);
  for (const s of [-1, 1]) { talud(c, 0.036, 0.196, 0.004, 0.196, 0.026, M(PIZ), s * 0.066, 0.074, -0.02); for (const z of [-0.09, -0.045, 0, 0.045]) { caja(c, 0.012, 0.088, 0.014, M(SOMBRA), s * 0.102, 0.014, z); piramide(c, 0.01, 0.028, M(PIZ), s * 0.102, 0.102, z); barra(c, [s * 0.1, 0.092, z], [s * 0.05, 0.126, z], 0.005, 0.005, M(SOMBRA), 4); const q = en(c, s * 0.08, z + 0.0225, Math.PI / 2); arco(q, 0.016, 0.036, luz(ALMA, 0.7), 0, 0.024, 0, 0.006); const v = en(c, s * 0.05, z + 0.0225, Math.PI / 2); arco(v, 0.014, 0.03, luz(ALMA, 0.7), 0, 0.096, 0, 0.006); } }
  for (const s of [-1, 1]) aguja(k, c, s * 0.062, 0.095, 0.054, s > 0 ? 0.17 : 0.2, 0.12, 0.014);
  caja(c, 0.075, 0.125, 0.03, M(LOSA), 0, 0.014, 0.095); poner(c, new THREE.CylinderGeometry(0.023, 0.023, 0.008, 14).rotateX(Math.PI / 2), luz(0xb07aff, 0.7), 0, 0.105, 0.11); for (let i = 0; i < 3; i++) caja(c, 0.046, 0.003, 0.01, M(0x1c1a22), 0, 0.1035, 0.1105).rotation.z = i * 1.047; arco(c, 0.036, 0.056, OSC(), 0, 0.014, 0.111); caja(c, 0.05, 0.01, 0.008, k.col, 0, 0.073, 0.111);
  for (const s of [-1, 1]) caja(c, 0.022, 0.075, 0.004, k.col, s * 0.062, 0.03, 0.124);
  aguja(k, c, 0, -0.03, 0.05, 0.12, 0.19, 0.13);
  cripta(k, g, -0.19, 0.09, 0.72, 0.65); cripta(k, g, 0.195, 0.075, 0.68, -0.7);
  lapida(g, -0.11, 0.17, 0.2, 0.9); lapida(g, -0.075, 0.2, 0.1, 0.9, true); lapida(g, -0.12, 0.225, 0.2, 0.8); lapida(g, 0.095, 0.17, -0.1, 0.9, true); lapida(g, 0.13, 0.2, -0.2, 0.9); lapida(g, 0.075, 0.215, 0, 0.8);
  secoArbol(g, 0.185, -0.11, 0.19, 1); secoArbol(g, -0.2, -0.07, 0.16, 2.6); caja(g, 0.04, 0.003, 0.2, M(0x8a8696), 0, 0, 0.19);
  // Muro gris con reja y gárgolas; portón de hierro con faroles.
  anillo(g, 0.312, 20, (q, i, w) => { caja(q, w, 0.024, 0.022, M(SOMBRA)); caja(q, w, 0.006, 0.027, k.col, 0, 0.024, 0); for (let j = 0; j < 5; j++) { const x = (j / 5 - 0.4) * w; cil(q, 0.002, 0.002, 0.036, 4, M(0x1c1a22), x, 0.03, 0); cono(q, 0.0045, 0.012, 4, M(0x1c1a22), x, 0.066, 0); } caja(q, w, 0.003, 0.003, M(0x1c1a22), 0, 0.055, 0); if (i % 4 === 2) { caja(q, 0.034, 0.075, 0.034, M(LOSA)); piramide(q, 0.028, 0.045, M(PIZ), 0, 0.075, 0); } }, [0, 1, 19]);
  for (const s of [-1, 1]) { caja(g, 0.042, 0.11, 0.042, M(LOSA), s * 0.066, 0, 0.3); caja(g, 0.047, 0.01, 0.047, k.col, s * 0.066, 0.104, 0.3); piramide(g, 0.034, 0.075, M(PIZ), s * 0.066, 0.114, 0.3); bola(g, 0.01, luz(ALMA, 0.9), s * 0.066, 0.075, 0.326); caja(g, 0.05, 0.03, 0.022, M(SOMBRA), s * 0.11, 0, 0.292); for (let i = 0; i < 3; i++) cil(g, 0.002, 0.002, 0.07 + i * 0.006, 4, M(0x1c1a22), s * (0.038 - i * 0.012), 0, 0.3); bandera(k, g, s * 0.115, 0.03, 0.29, 0.13, 0.045); }
  luces(k, g, 10, ALMA, 0.27, 0.05, 0.26, 0.0075);
}

// ---------- Elfos

const PLATA = 0xf6f5ec, COBRE = 0x4fb0a0, CORTEZA = 0x9a8468, HOJAS = [0x4f9f5e, 0x6cb972, 0x8ccf86];
// Techo de hoja: campana larga con la punta torcida.
function campana(g, r, h, m, x, y, z) { torno(g, [[r, 0], [r * 0.72, h * 0.18], [r * 0.42, h * 0.42], [r * 0.18, h * 0.7], [0.0005, h]], m, x, y, z, 10); }
function torreElfa(k, g, x, z, r, h, alto, y = 0) {
  torno(g, [[r * 1.25, 0], [r, h * 0.18], [r * 0.86, h * 0.8], [r * 1.25, h * 0.93], [r * 1.25, h]], M(PLATA), x, y, z, 12);
  cil(g, r * 1.3, r * 1.3, 0.006, 12, k.col, x, y + h - 0.004, z); campana(g, r * 1.45, alto, M(COBRE), x, y + h, z); cil(g, 0.0015, 0.002, 0.024, 4, oro(), x, y + h + alto - 0.006, z);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; arco(en(g, x + Math.sin(a) * r * 0.86, z + Math.cos(a) * r * 0.86, a, 1, y), r * 0.5, h * 0.2, luz(0xffe6a0, 0.6), 0, h * 0.62, 0, 0.006); }
}
function casaArbol(k, g, x, z, s = 1, h = 0.075, rot = 0) {
  const q = en(g, x, z, rot, s);
  torno(q, [[0.04, 0], [0.022, h * 0.3], [0.019, h * 0.8], [0.03, h]], M(CORTEZA), 0, 0, 0, 8); for (let i = 0; i < 5; i++) barra(q, [Math.cos(i * 1.257) * 0.018, 0.02, Math.sin(i * 1.257) * 0.018], [Math.cos(i * 1.257) * 0.055, 0, Math.sin(i * 1.257) * 0.055], 0.01, 0.002, M(CORTEZA));
  cil(q, 0.072, 0.064, 0.007, 14, M(0xc9ab7c), 0, h, 0); cil(q, 0.074, 0.074, 0.004, 14, k.col, 0, h + 0.005, 0);
  cil(q, 0.046, 0.05, 0.05, 12, M(PLATA), 0, h + 0.007, 0); arco(q, 0.022, 0.036, M(0x6a4f34), 0, h + 0.007, 0.047); for (const a of [-1, 1]) { const v = en(q, Math.sin(a) * 0.047, Math.cos(a) * 0.047, a, 1, h); arco(v, 0.013, 0.02, luz(0xffe6a0, 0.6), 0, 0.026, 0, 0.006); }
  campana(q, 0.082, 0.115, M(HOJAS[0]), 0, h + 0.054, 0); for (let i = 0; i < 8; i++) { const a = i * 0.785; barra(q, [Math.cos(a) * 0.056, h + 0.078, Math.sin(a) * 0.056], [Math.cos(a) * 0.094, h + 0.048, Math.sin(a) * 0.094], 0.014, 0.001, M(HOJAS[1 + (i % 2)]), 4); }
  for (let i = 0; i < 7; i++) { const a = 0.6 + i * 0.36; caja(en(q, Math.sin(a) * 0.052, Math.cos(a) * 0.052, a), 0.018, 0.004, 0.026, M(0xc9ab7c), 0, h - 0.004 - i * (h / 7), 0); }
  return q;
}
const hongo = (g, x, z, s = 1) => { const q = en(g, x, z, 0, s); cil(q, 0.004, 0.006, 0.018, 6, M(PLATA)); cupula(q, 0.013, luz(0x8adfff, 0.45), 0, 0.016, 0, 0.8); };
function elfosPueblo(k, g) {
  casaArbol(k, g, -0.08, -0.07, 1.08, 0.1, 0.2); casaArbol(k, g, 0.105, -0.05, 0.85, 0.075, -0.4);
  // Puente colgante entre las dos casas.
  for (let i = 0; i <= 8; i++) { const u = i / 8, x = -0.012 + u * 0.062, y = 0.106 - u * 0.036 - Math.sin(u * Math.PI) * 0.014, z = -0.062 + u * 0.01; caja(g, 0.0065, 0.003, 0.024, M(0xc9ab7c), x, y, z); }
  // Laguna con piedras, hongos que brillan y arbolitos.
  const l = cil(g, 0.064, 0.064, 0.006, 16, M(0xd9e0cc), -0.05, 0, 0.1); l.scale.z = 0.72; const a = cil(g, 0.056, 0.056, 0.009, 16, mat(0x6fd0dc, { roughness: 0.12 }), -0.05, 0, 0.1); a.scale.z = 0.7; cil(g, 0.007, 0.01, 0.026, 7, M(PLATA), -0.05, 0, 0.1); bola(g, 0.01, luz(0xa8f0ff, 0.8), -0.05, 0.036, 0.1, 1.4);
  hongo(g, 0.05, 0.075); hongo(g, 0.068, 0.09, 0.7); hongo(g, 0.04, 0.095, 0.6); hongo(g, -0.14, 0.065, 0.9); copa(g, 0.125, 0.105, 0.045, 0.04, HOJAS, 0xc9c6bd); copa(g, -0.165, 0.02, 0.05, 0.034, HOJAS, 0xc9c6bd); copa(g, 0.02, -0.165, 0.06, 0.04, HOJAS, 0xc9c6bd);
  luces(k, g, 8, 0xffe9a0, 0.19, 0.03, 0.14, 0.005); bandera(k, g, 0.175, 0, 0.035, 0.19);
}
function elfosCiudad(k, g) {
  // Árbol madre: raíces, dos terrazas, copa en racimos y farolitos.
  const t = en(g, -0.035, -0.08);
  torno(t, [[0.085, 0], [0.05, 0.05], [0.04, 0.14], [0.044, 0.2], [0.07, 0.25]], M(CORTEZA), 0, 0, 0, 10); for (let i = 0; i < 7; i++) { const a = i * 0.9; barra(t, [Math.cos(a) * 0.045, 0.045, Math.sin(a) * 0.045], [Math.cos(a) * 0.135, 0, Math.sin(a) * 0.135], 0.02, 0.004, M(CORTEZA)); }
  for (const [y, r] of [[0.085, 0.088], [0.165, 0.074]]) { cil(t, r, r * 0.8, 0.01, 16, M(PLATA), 0, y, 0); cil(t, r + 0.003, r + 0.003, 0.005, 16, k.col, 0, y + 0.006, 0); for (let i = 0; i < 10; i++) cil(t, 0.002, 0.002, 0.016, 4, M(PLATA), Math.cos(i * 0.628) * r * 0.94, y + 0.01, Math.sin(i * 0.628) * r * 0.94); }
  arco(t, 0.034, 0.06, M(0x5a4630), 0, 0, 0.055, 0.03); arco(t, 0.024, 0.036, luz(0xffe6a0, 0.7), 0, 0.097, 0.044, 0.012); arco(t, 0.02, 0.03, luz(0xffe6a0, 0.7), 0, 0.177, 0.044, 0.012);
  [[0, 0.335, 0, 0.1], [0.095, 0.29, 0.015, 0.068], [-0.095, 0.295, -0.01, 0.072], [0.02, 0.285, 0.085, 0.058], [-0.01, 0.29, -0.095, 0.07], [0.06, 0.34, -0.055, 0.06], [-0.055, 0.35, 0.045, 0.058]].forEach(([x, y, z, r], i) => bola(t, r, M(HOJAS[i % 3]), x, y, z, 0.78));
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; barra(t, [Math.cos(a) * 0.09, 0.26, Math.sin(a) * 0.09], [Math.cos(a) * 0.09, 0.222, Math.sin(a) * 0.09], 0.001, 0.001, M(0xd9d4c4), 3); bola(t, 0.009, luz(0xffe9a0, 0.9), Math.cos(a) * 0.09, 0.216, Math.sin(a) * 0.09); }
  // Torres blancas, puente y laguna con cascada.
  torreElfa(k, g, 0.165, -0.1, 0.028, 0.19, 0.12); torreElfa(k, g, 0.215, -0.02, 0.02, 0.12, 0.08); torreElfa(k, g, -0.215, -0.02, 0.024, 0.15, 0.1);
  for (let i = 0; i <= 9; i++) { const u = i / 9; caja(g, 0.012, 0.004, 0.026, M(PLATA), 0.045 + u * 0.095, 0.094 + Math.sin(u * Math.PI) * 0.016, -0.084 - u * 0.014); }
  const l = cil(g, 0.062, 0.062, 0.006, 18, M(0xd9e0cc), 0.105, 0, 0.075); l.scale.z = 0.8; const a = cil(g, 0.054, 0.054, 0.009, 18, mat(0x6fd0dc, { roughness: 0.12 }), 0.105, 0, 0.075); a.scale.z = 0.78;
  cil(g, 0.02, 0.034, 0.05, 7, M(0xb9bfb0), 0.13, 0, 0.03); const ca = suelto(g, 0.124, 0.006, 0.055); caja(ca, 0.018, 0.046, 0.006, mat(0xc8f4ff, { transparent: true, opacity: 0.8 })); k.vivos.push(s => { ca.scale.x = 1 + Math.sin(s * 8) * 0.1; });
  casaArbol(k, g, -0.165, 0.115, 0.62, 0.06, 0.5); casaArbol(k, g, 0.18, 0.155, 0.56, 0.055, -0.5); casaArbol(k, g, -0.08, 0.19, 0.5, 0.05, 0.2);
  hongo(g, 0.045, 0.12); hongo(g, 0.06, 0.135, 0.7); hongo(g, -0.11, 0.06, 0.8); copa(g, 0.095, 0.215, 0.036, 0.026, HOJAS, 0xc9c6bd); copa(g, -0.235, 0.055, 0.04, 0.026, HOJAS, 0xc9c6bd); copa(g, 0.06, -0.235, 0.045, 0.03, HOJAS, 0xc9c6bd);
  // Cerco de arcos blancos con enredadera; portal de dos ramas que se juntan.
  anillo(g, 0.312, 16, (q, i, w) => { caja(q, w, 0.016, 0.022, M(PLATA)); const r = poner(q, new THREE.TorusGeometry(w * 0.4, 0.0055, 5, 12, Math.PI), M(PLATA), 0, 0.016, 0); r.scale.y = 0.8; caja(q, w, 0.006, 0.026, k.col, 0, 0.012, 0); cil(q, 0.007, 0.009, 0.05, 7, M(PLATA), w / 2, 0, 0); bola(q, 0.009, i % 2 ? luz(0xa8f0ff, 0.6) : k.col, w / 2, 0.058, 0, 1.3); for (let j = 0; j < 3; j++) bola(q, 0.009, M(HOJAS[j]), (j - 1) * w * 0.28, 0.022 + (j % 2 ? 0.032 : 0.012), 0.008, 0.8); }, [0]);
  for (const s of [-1, 1]) { barra(g, [s * 0.066, 0, 0.305], [s * 0.06, 0.08, 0.305], 0.012, 0.009, M(PLATA), 7); barra(g, [s * 0.06, 0.08, 0.305], [s * 0.028, 0.13, 0.305], 0.009, 0.006, M(PLATA), 7); barra(g, [s * 0.028, 0.13, 0.305], [0, 0.16, 0.305], 0.006, 0.002, M(PLATA), 7); bola(g, 0.013, M(HOJAS[1]), s * 0.058, 0.085, 0.31); bandera(k, g, s * 0.12, 0.016, 0.288, 0.14, 0.045); } bola(g, 0.012, luz(0xa8f0ff, 0.8), 0, 0.12, 0.305, 1.4);
  luces(k, g, 12, 0xffe9a0, 0.28, 0.04, 0.24, 0.0055);
}

// ---------- Armado

export const CONSTRUCCIONES = {
  egipto: { suelo: 0xe6cf98, pueblo: egiptoPueblo, ciudad: egiptoCiudad, nota: 'Casas de adobe con toldos, estanque y palmeras. En la ciudad, gran pirámide con punta de oro, esfinge, obeliscos y pórtico.' },
  roma: { suelo: 0xd3c39c, pueblo: romaPueblo, ciudad: romaCiudad, nota: 'Techos de teja, fuente, viña y cipreses. En la ciudad, coliseo de arcos, templo con columnas, columna triunfal y torres.' },
  china: { suelo: 0xb9c08e, pueblo: chinaPueblo, ciudad: chinaCiudad, nota: 'Techos curvos, estanque con puente, bambú y faroles. En la ciudad, pagoda de cinco pisos, palacio, cerezos y gran puerta.' },
  maya: { suelo: 0xa9b878, pueblo: mayaPueblo, ciudad: mayaCiudad, nota: 'Chozas de paja, fogón, estela de jade y maíz. En la ciudad, templo escalonado con cresta, juego de pelota y braseros.' },
  india: { suelo: 0xdcb98c, pueblo: indiaPueblo, ciudad: indiaCiudad, nota: 'Casas de colores con cúpulas, aljibe y guirnaldas. En la ciudad, palacio de mármol con alminares y espejo de agua.' },
  orcos: { suelo: 0x8a6a48, pueblo: orcosPueblo, ciudad: orcosCiudad, nota: 'Carpas de cuero con colmillos, hoguera y tótem. En la ciudad, fortaleza de roca con calavera por puerta, fragua y empalizada.' },
  muertos: { suelo: 0x5f5c69, pueblo: muertosPueblo, ciudad: muertosCiudad, nota: 'Criptas, tumbas, caldero de almas y árboles secos. En la ciudad, catedral gótica con arbotantes, rosetón y almas flotando.' },
  elfos: { suelo: 0x86b06c, pueblo: elfosPueblo, ciudad: elfosCiudad, nota: 'Casas en los árboles unidas por un puente y laguna. En la ciudad, árbol madre con terrazas, torres blancas y cascada.' },
};

// Las usan también bloqueos.js, caminos.js y conquista.js.
export {
  anillo, arco, columna, bulbo, chhatri, casaEgipto, casaRomana, casaChina, choza, casaIndia, carpa, cripta, casaArbol, torreElfa, aguja,
  mat, luz, oro, agua, en, talud, carahueso, bola, torno, barra, suelto, fundir, fuego, humo, luces, bandera, farol,
  palmera, cipres, copa, bambu, secoArbol, lapida, obelisco, estela, techoChino, craneo, colmillo, estaca, hongo,
};

// Los materiales opacos sin brillo propio que solo difieren en el color se reemplazan por uno común,
// y el color pasa a los vértices. Así una pieza de quince colores se dibuja casi de una vez.
const comunes = new Map();
function materialComun(m) {
  if (!m.isMeshStandardMaterial || !m.flatShading || m.transparent || m.map || (m.emissive.getHex() && m.emissiveIntensity)) return null;
  const k = [m.roughness, m.metalness, m.side].join();
  if (!comunes.has(k)) comunes.set(k, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: m.roughness, metalness: m.metalness, side: m.side }));
  return comunes.get(k);
}
// Los que se comparten entre construcciones, puertos y caminos.
export const esDeConstruccion = m => [guardados, comunes].some(l => [...l.values()].includes(m));

// Junta en una sola malla todo lo quieto que comparte material: mucho detalle con pocas llamadas de dibujo.
function fundir(raiz) {
  raiz.updateMatrixWorld(true);
  const inv = raiz.matrixWorld.clone().invert(), porMat = new Map(), usadas = [];
  const juntar = o => {
    if (o !== raiz && o.userData.suelto) return;
    if (o.isMesh && o !== raiz) {
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      geo.deleteAttribute('uv');
      const comun = materialComun(o.material), material = comun || o.material;
      if (comun && !geo.attributes.color) {
        const { r, g, b } = o.material.color, c = new Float32Array(geo.attributes.position.count * 3);
        for (let i = 0; i < c.length; i += 3) { c[i] = r; c[i + 1] = g; c[i + 2] = b; }
        geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
      }
      if (!porMat.has(material)) porMat.set(material, []);
      porMat.get(material).push(geo);
      usadas.push(o);
    }
    o.children.forEach(juntar);
  };
  juntar(raiz);
  for (const o of usadas) { o.parent.remove(o); o.geometry.dispose(); }
  for (const [m, geos] of porMat) {
    const malla = new THREE.Mesh(mergeGeometries(geos), m);
    malla.castShadow = malla.receiveShadow = true;
    raiz.add(malla);
    geos.forEach(x => x.dispose());
  }
  // Cada parte que se mueve se funde por su lado. Las de una sola malla quedan como están: algunas cambian de forma.
  const partes = [];
  const buscar = o => o.children.forEach(h => { if (h.userData.suelto) partes.push(h); else buscar(h); });
  buscar(raiz);
  for (const p of partes) {
    let n = 0;
    p.traverse(o => { if (o.isMesh) n++; });
    if (n > 1) fundir(p);
  }
}

// Funde lo quieto de una escena cualquiera con userData.animar(t, dt). Lo que se mueve se descubre
// haciendo correr su animación un rato.
export function aligerar(g) {
  const partes = [], animar = g.userData.animar;
  g.traverse(o => { if (o !== g) partes.push(o); });
  const pose = o => [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray(), o.visible ? 1 : 0];
  if (animar) {
    animar(0, 0.05);
    const antes = partes.map(pose);
    for (let i = 1; i <= 70; i++) {
      animar(i * 0.37, 0.37);
      partes.forEach((o, j) => { if (!o.userData.suelto && pose(o).some((n, q) => Math.abs(n - antes[j][q]) > 1e-5)) o.userData.suelto = true; });
    }
  }
  fundir(g);
  g.traverse(o => { if (o.isMesh && o.material.transparent) o.castShadow = false; });
  return g;
}

// Lo que se mueve por separado pero no cambia de forma (los árboles y el trigo con el viento) se dibuja junto, en una sola
// malla con un hueso por parte. Las partes siguen en su lugar y moviéndose igual, solo que ya no se dibujan de a una.
const huesos = new Map(), MIN_JUNTAS = 4;
function materialHueso(comun) {
  if (!huesos.has(comun)) huesos.set(comun, comun.clone());
  return huesos.get(comun);
}
export function agrupar(g) {
  const animar = g.userData.animar;
  if (!animar) return g;
  const seVe = o => { for (let q = o; q !== g; q = q.parent) if (!q.visible) return false; return true; };
  const seMueve = o => { for (let q = o; q !== g; q = q.parent) if (q.userData.suelto) return true; return false; };
  let lista = [];
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.renderOrder || o.children.length || o.geometry.morphAttributes.position) return;
    const comun = materialComun(o.material);
    if (comun && seMueve(o) && seVe(o)) lista.push({ o, comun, m: o.material, color: o.material.color.getHex(), v: o.geometry.attributes.position.version, geo: o.geometry });
  });
  // Queda afuera lo que cambia de forma, de color o se esconde.
  for (let i = 1; i <= 30 && lista.length >= MIN_JUNTAS; i++) {
    animar(26 + i * 0.61, 0.05);
    lista = lista.filter(({ o, m, color, v, geo }) => o.material === m && m.color.getHex() === color && o.geometry === geo && geo.attributes.position.version === v && !m.transparent && m.visible && seVe(o));
  }
  const tandas = new Map();
  for (const q of lista) { const k = [q.comun.uuid, q.o.castShadow].join(); if (!tandas.has(k)) tandas.set(k, []); tandas.get(k).push(q); }
  for (const t of tandas.values()) {
    if (t.length < MIN_JUNTAS) continue;
    const geos = t.map(({ o, comun }, i) => {
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), n = geo.attributes.position.count;
      geo.deleteAttribute('uv');
      if (!geo.attributes.color || o.material !== comun) {
        const { r, g: v, b } = o.material.color, c = new Float32Array(n * 3);
        for (let j = 0; j < c.length; j += 3) { c[j] = r; c[j + 1] = v; c[j + 2] = b; }
        geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
      }
      const quien = new Uint16Array(n * 4), peso = new Float32Array(n * 4);
      for (let j = 0; j < quien.length; j += 4) { quien[j] = i; peso[j] = 1; }
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(quien, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(peso, 4));
      return geo;
    });
    const junta = mergeGeometries(geos);
    geos.forEach(x => x.dispose());
    if (!junta) continue;
    const malla = new THREE.SkinnedMesh(junta, materialHueso(t[0].comun)), esqueleto = new THREE.Skeleton(t.map(q => q.o), t.map(() => new THREE.Matrix4()));
    malla.bind(esqueleto, new THREE.Matrix4());
    malla.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.4, 0), 1.9);
    malla.castShadow = t[0].o.castShadow; malla.receiveShadow = true;
    junta.addEventListener('dispose', () => esqueleto.dispose());
    for (const { o } of t) o.layers.mask = 0;
    g.add(malla);
  }
  return g;
}

// nivel 1 = pueblo, nivel 2 = ciudad. Mismo tamaño de base que las piezas actuales.
export function crearConstruccion(civ, nivel, color) {
  const g = new THREE.Group(), c = CONSTRUCCIONES[civ], ciudad = nivel === 2;
  const k = { col: mat(color, { roughness: 0.6 }), tela: mat(color, { roughness: 0.7, side: THREE.DoubleSide }), vivos: [] };
  const r = ciudad ? 0.35 : 0.25;
  cil(g, r, r + 0.018, 0.035, 32, k.col);
  cil(g, r - (ciudad ? 0.012 : 0.032), r - (ciudad ? 0.012 : 0.032), SUELO, 32, M(c.suelo));
  c[ciudad ? 'ciudad' : 'pueblo'](k, en(g, 0, 0, 0, 1, SUELO));
  fundir(g);
  g.userData.animar = t => { for (const f of k.vivos) f(t); };
  return g;
}
