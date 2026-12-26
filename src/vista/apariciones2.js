// Más apariciones: Shenru, Ixara, Indrala, Brugash y Thalendir. La lista y lo común (cortes, tiempos, limpieza) está en apariciones.js.
// Todas trabajan en el lugar de la pieza: y = 0 es el suelo, x.r su radio, x.h su alto y, en los caminos, x.a y x.b las puntas.

import * as THREE from 'three';
import { M, caja, cil, cono } from './modelos.js';
import { crearPersona, crearCaminante, caminantes } from './piezas.js';
import { VIAJEROS } from './viajeros.js';
import { lote, lim, suave, tramo, rebote, azar, plano, mate, esfera } from './mudanzas.js';

const ALTO = 0.2, PI = Math.PI, TAU = PI * 2;
// Sube y vuelve a bajar entre a y d, quieto en el medio.
export const meseta = (k, a, b, c, d) => tramo(k, a, b) * (1 - tramo(k, c, d));
export const brillo = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
// Grietas de luz que salen del centro, en zigzag. abierta va de 0 a 1.
export function grietas(x, n, r, largoX = 1, anchoZ = 1, color = 0x7dffa0) {
  const poner = lote(x, new THREE.BoxGeometry(1, 0.012, 1), plano(color), n * 3);
  return abierta => poner((o, i) => {
    const g = Math.floor(i / 3), s = i % 3, a = (g / n) * TAU + azar(g) * 0.4, crece = lim(abierta * 3 - s);
    if (crece <= 0) return;
    let px = 0, pz = 0, b = a;
    for (let j = 0; j <= s; j++) { b = a + (azar(g * 3 + j) - 0.5) * 1.3; const l = r * (j === s ? 0.2 * crece : 0.4); px += Math.sin(b) * l; pz += Math.cos(b) * l; }
    const nace = r * 0.62;
    o.position.set((px + Math.sin(a) * nace) * largoX, 0.012, (pz + Math.cos(a) * nace) * anchoZ);
    o.rotation.y = b;
    o.scale.set(0.024 * (1 - s * 0.25) * Math.min(1, abierta * 2), 1, r * 0.42 * crece);
  });
}
// Terrones que saltan cuando algo rompe el suelo. donde(i) = { x, z, k } con k de 0 a 1.
export function terrones(x, n, color) {
  const poner = lote(x, new THREE.DodecahedronGeometry(1, 0), mate(color), n);
  return donde => poner((o, i) => {
    const d = donde(i);
    if (!d || d.k <= 0 || d.k >= 1) return;
    const a = i * 2.4, v = 0.1 + azar(i) * 0.2;
    o.position.set(d.x + Math.cos(a) * v * d.k, 0.01 + Math.sin(d.k * PI) * (0.12 + azar(i + 9) * 0.22), d.z + Math.sin(a) * v * d.k);
    o.rotation.set(d.k * 7 + i, i, d.k * 5);
    o.scale.setScalar((0.016 + azar(i + 3) * 0.022) * (1 - d.k * d.k * 0.7));
  });
}
const conSombra = x => { x.capa.children[x.capa.children.length - 1].castShadow = true; };
// Gira o para que su +z apunte en esa dirección.
const giro = new THREE.Matrix4(), CERO = new THREE.Vector3(), ARRIBA = new THREE.Vector3(0, 1, 0), hacia = new THREE.Vector3();
export const mirar = (o, d) => o.quaternion.setFromRotationMatrix(giro.lookAt(hacia.copy(d), CERO, ARRIBA));
// Lo que vuela y cae despacio: pétalos, hojas, plumas. Cada copia tiene su momento entre desde y hasta.
function caen(x, geo, material, n, { desde, hasta, dura = 0.2, r, alto, talla }) {
  const poner = lote(x, geo, material, n);
  return t => k => poner((o, i) => {
    const u = (k - desde - azar(i) * (hasta - desde)) / dura;
    if (u <= 0 || u >= 1) return;
    const a = i * 2.4 + u * 1.4, q = r * (0.3 + azar(i + 20) * 1.1);
    o.position.set(Math.cos(a) * q, 0.02 + alto * (1 - u) * (0.5 + azar(i + 7) * 0.5), Math.sin(a) * q);
    o.rotation.set(t * 3 + i, i, Math.sin(t * 4 + i));
    o.scale.setScalar(talla * Math.min(1, u * 6, (1 - u) * 5));
  });
}
const petalo = () => new THREE.CircleGeometry(1, 6).scale(0.6, 1, 1);
const doble = color => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
// Nubes de polvo de colores que se inflan y se deshacen. donde(i) = { x, y, z, k, talla }.
export function polvos(x, n, colores, opacidad = 0.7) {
  const pintas = colores.map(c => lote(x, esfera(1), plano(c, opacidad), n));
  return donde => pintas.forEach((poner, c) => poner((o, i) => {
    const d = donde(i * colores.length + c);
    if (!d || d.k <= 0 || d.k >= 1) return;
    o.position.set(d.x, d.y, d.z);
    o.scale.setScalar(d.talla * (0.4 + d.k * 0.9) * Math.min(1, d.k * 6) * (1 - d.k * d.k));
  }));
}

// ---------- Shenru: el dragón de fiesta

export function cabezaDragon(x) {
  const g = new THREE.Group(), rojo = M(0xc8261e), oro = M(0xf2c84b, { metalness: 0.5, roughness: 0.35 }), crin = M(0x1e9e7a), blanco = M(0xfff6e0), negro = M(0x1a1210);
  const b = (m, r, px, py, pz, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(esfera(1), m); o.position.set(px, py, pz); o.scale.set(r * sx, r * sy, r * sz); o.castShadow = true; g.add(o); };
  b(rojo, 0.085, 0, 0.01, 0, 1.05, 0.85, 1.1); b(rojo, 0.055, 0, -0.005, 0.1, 1, 0.65, 1.2); b(oro, 0.045, 0, -0.045, 0.085, 1, 0.4, 1.3);
  for (const s of [-1, 1]) {
    b(blanco, 0.027, s * 0.05, 0.05, 0.055); b(negro, 0.014, s * 0.055, 0.055, 0.077); b(oro, 0.018, s * 0.026, 0.026, 0.158);
    const c = cono(g, 0.016, 0.13, 5, oro, s * 0.045, 0.06, -0.03); c.rotation.set(-0.8, 0, -s * 0.35);
    const bigote = cil(g, 0.004, 0.007, 0.18, 4, oro, s * 0.06, -0.01, 0.13); bigote.rotation.set(-0.7, 0, -s * 1.1);
    for (let i = 0; i < 3; i++) b(crin, 0.036, s * (0.075 + i * 0.008), 0.035 - i * 0.032, -0.055, 0.7, 1, 1.5);
  }
  b(crin, 0.04, 0, 0.085, -0.055, 0.8, 0.8, 1.6);
  x.prestado.add(g);
  return g;
}
function dragonFiesta(x) {
  // La ciudad trae un dragón grande; el pueblo, dos chiquitos que se persiguen, uno enfrente del otro.
  const grande = x.nivel === 2, S = grande ? 1.2 : 0.55, DRAGONES = grande ? 1 : 2, N = grande ? 84 : 26, R = x.r + (grande ? 0.1 : 0.07), H = x.h, VUELTAS = grande ? 2.1 : 1.35, LARGO = grande ? 0.66 : 0.19;
  const cuerpo = lote(x, esfera(1), x.recorta(mate(0xd23a26)), N * DRAGONES); conSombra(x);
  const cresta = lote(x, new THREE.ConeGeometry(0.5, 1, 4).translate(0, 0.5, 0), x.recorta(mate(0xf2c84b, { metalness: 0.4, roughness: 0.4 })), (N / 2) * DRAGONES);
  const cabezas = Array.from({ length: DRAGONES }, () => cabezaDragon(x)), p = new THREE.Vector3(), q = new THREE.Vector3();
  const farol = lote(x, new THREE.SphereGeometry(0.05, 10, 7).scale(1, 0.85, 1), mate(0xe8352a, { emissive: 0xff4a1a, emissiveIntensity: 0.7 }), grande ? 16 : 4), tapa = lote(x, new THREE.CylinderGeometry(0.026, 0.026, 0.1, 8), mate(0xf2c84b), grande ? 16 : 4);
  const bruma = polvos(x, grande ? 16 : 6, [0xf4fbf4, 0xbfe8d8], 0.6);
  const fuegos = [0xffd84a, 0xff5a4a, 0x7dffc8].map(c => lote(x, new THREE.OctahedronGeometry(1, 0), plano(c), grande ? 34 : 0));
  // Recorrido: sale del suelo, sube en espiral alrededor de la obra y se va volando.
  const lugar = (s, t, v, cual) => {
    const fuera = Math.max(0, s - 1), a = 0.6 + s * TAU * VUELTAS + (cual / DRAGONES) * TAU, rr = R * (1 + fuera * 1.6) + Math.sin(s * 34 - t * 6) * 0.014;
    return v.set(Math.sin(a) * rr, s < 0 ? 0.05 + s * 2.4 : 0.05 + s * (H + 0.22) + fuera * fuera * 7, Math.cos(a) * rr);
  };
  return (k, t) => {
    const s0 = -0.12 + 1.12 * suave(lim((k - 0.02) / 0.66)) + Math.max(0, k - 0.6) ** 1.5 * 5.6, listo = s0 >= 1, chau = 1 - tramo(k, 0.9, 0.99);
    x.obj.visible = s0 > 0.06;
    x.bajo(listo ? 99 : Math.max(0.003, (H + 0.03) * lim(s0 * 1.04)));
    if (x.previo) x.previo.position.y = ALTO - (H + 0.1) * tramo(k, 0.02, 0.16);
    cuerpo((o, j) => {
      const i = j % N, cual = Math.floor(j / N), u = i / N, s = s0 - u * LARGO;
      lugar(s, t, p, cual); lugar(s + 0.004, t, q, cual);
      if (p.y < -0.1) return;
      o.position.copy(p); mirar(o, q.sub(p));
      const g = 0.062 * S * (1 - u * u * 0.8) * chau * (i % 4 === 3 ? 0.9 : 1);
      o.scale.set(g, g, g * 1.25);
    });
    cresta((o, j) => {
      const i = j % (N / 2), cual = Math.floor(j / (N / 2)), u = (i * 2) / N, s = s0 - u * LARGO;
      lugar(s, t, p, cual); lugar(s + 0.004, t, q, cual);
      if (p.y < -0.1) return;
      const g = 0.062 * S * (1 - u * u * 0.8) * chau;
      o.position.copy(p).setY(p.y + g * 0.8); mirar(o, q.sub(p)); o.scale.set(g * 0.9, g * 1.1, g * 1.1);
    });
    cabezas.forEach((cabeza, cual) => {
      lugar(s0 + 0.006, t, p, cual); lugar(s0 + 0.03, t, q, cual);
      cabeza.position.copy(p); cabeza.visible = p.y > -0.02; mirar(cabeza, q.sub(p)); cabeza.scale.setScalar((grande ? 1.25 : 1.45) * S * chau + 0.0001);
    });
    const luz = (o, i) => {
      const u = (k - 0.2 - azar(i) * 0.4) / 0.42;
      if (u <= 0 || u >= 1) return null;
      const a = i * 2.4, d = R * (1.25 + azar(i + 4) * 0.35);
      o.position.set(Math.sin(a) * d + Math.sin(t * 1.4 + i) * 0.03, 0.05 + u * (H + 0.7), Math.cos(a) * d);
      o.rotation.z = Math.sin(t * 2 + i) * 0.12;
      o.scale.setScalar(Math.min(1, u * 6, (1 - u) * 5));
    };
    farol(luz); tapa(luz);
    bruma(i => { const a = i * 2.4; return { x: Math.sin(a) * R * 0.95, y: 0.03, z: Math.cos(a) * R * 0.95, k: (k - azar(i) * 0.5) / 0.3, talla: 0.09 }; });
    // Tres fuegos artificiales al terminar.
    fuegos.forEach((poner, f) => poner((o, i) => {
      const u = (k - 0.72 - f * 0.055) / 0.17;
      if (u <= 0 || u >= 1) return;
      const y = 1 - (2 * (i + 0.5)) / 34, a = i * 2.4, w = Math.sqrt(1 - y * y), d = 0.42 * Math.sqrt(u);
      o.position.set((f - 1) * x.r * 0.9 + Math.cos(a) * w * d, H + 0.3 + (f % 2) * 0.2 + y * d - u * u * 0.22, Math.sin(a) * w * d);
      o.scale.setScalar(0.024 * (1 - u) + 0.002);
    }));
  };
}
function pergamino(x) {
  const papel = lote(x, new THREE.BoxGeometry(1, 0.004, 1).translate(0.5, 0, 0), mate(0xf6ecd0), 1), filo = lote(x, new THREE.BoxGeometry(1, 0.005, 1).translate(0.5, 0, 0), mate(0xb8322a), 2);
  const rollo = lote(x, new THREE.CylinderGeometry(1, 1, 1, 16).rotateX(PI / 2), mate(0xf3e6c4), 1); conSombra(x);
  const vara = lote(x, new THREE.CylinderGeometry(1, 1, 1, 10).rotateX(PI / 2), mate(0x8a2f24), 2), perilla = lote(x, esfera(1), mate(0xf2c84b, { metalness: 0.5, roughness: 0.35 }), 4);
  const flor = lote(x, petalo(), doble(0xffb7cf), 60), tinta = lote(x, esfera(1), mate(0x2a2430), 26), ANCHO = 0.27;
  return (k, t) => {
    const f = x.a + x.l * lim((k - 0.12) / 0.6), nace = rebote(k / 0.12), va = tramo(k, 0.76, 0.9), R = 0.03 + 0.05 * (1 - (f - x.a) / x.l);
    x.hasta(f - 0.01);
    x.obj.position.y = ALTO;
    papel(o => { o.position.set(x.a, 0.006, 0); o.scale.set(Math.max(0.0001, f - x.a), 1, ANCHO * (1 - va) + 0.0001); });
    filo((o, i) => { o.position.set(x.a, 0.007, (i ? 1 : -1) * (ANCHO / 2 - 0.008) * (1 - va)); o.scale.set(Math.max(0.0001, f - x.a), 1, 0.014 * (1 - va) + 0.0001); });
    // El rollo se afina a medida que entrega papel; el otro palo queda en la punta.
    const z = ANCHO * nace * (1 - tramo(k, 0.74, 0.82)) + 0.0001;
    rollo(o => { o.position.set(f, R, 0); o.rotation.z = -f / 0.05; o.scale.set(R * nace, R * nace, z); });
    const palo = i => (i ? [x.a, 0.018] : [f, R]);
    vara((o, i) => { const [px, py] = palo(i); o.position.set(px, py, 0); o.scale.set(0.014, 0.014, z * 1.22); });
    perilla((o, i) => { const [px, py] = palo(i >> 1); o.position.set(px, py, (i % 2 ? 1 : -1) * z * 0.62); o.scale.setScalar(0.022 * Math.min(1, z / ANCHO)); });
    tinta((o, i) => { const u = (f - x.a - azar(i) * x.l) / 0.16; if (u <= 0 || u >= 1 || k > 0.76) return; o.position.set(x.a + azar(i) * x.l, 0.02 + Math.sin(u * PI) * 0.13, (azar(i + 3) - 0.5) * 0.26); o.scale.setScalar(0.013 * (1 - u * 0.5)); });
    flor((o, i) => {
      const u = (k - 0.2 - azar(i) * 0.55) / 0.24;
      if (u <= 0 || u >= 1) return;
      o.position.set(x.a + azar(i + 1) * x.l + Math.sin(t * 2 + i) * 0.03, 0.03 + (1 - u) * 0.5, (azar(i + 2) - 0.5) * 0.42); o.rotation.set(t * 3 + i, i, t * 2); o.scale.setScalar(0.02 * Math.min(1, u * 5, (1 - u) * 5));
    });
  };
}

// ---------- Ixara: el calendario de piedra

function calendario(x) {
  // El pueblo usa un solo aro de piedra, sin pozo ni haz.
  const ciudad = x.nivel === 2, r = x.r, H = x.h, AROS = ciudad ? [[8, 0.32], [12, 0.62], [16, 0.93]] : [[9, 0.66]], PASOS = ciudad ? 4 : 2, ANCHO = ciudad ? 0.27 : 0.46, SOL = ciudad ? 1 : 2;
  const pozo = lote(x, new THREE.CircleGeometry(1, 40).rotateX(-PI / 2), plano(0x062a2c, 0.96), ciudad ? 1 : 0), borde = lote(x, new THREE.RingGeometry(0.93, 1.05, 40).rotateX(-PI / 2), plano(0x4af0e0, 0.95), 1);
  x.capa.children.slice(-2).forEach(o => { o.renderOrder = 5; });
  const losas = AROS.map(([n], j) => { const p = lote(x, new THREE.BoxGeometry(1, 0.05, 1), mate([0xc9a878, 0xb0a78f, 0x98937f][j]), n); conSombra(x); return p; });
  const glifos = AROS.map(([n]) => lote(x, new THREE.BoxGeometry(1, 0.012, 1), mate(0x2ad8c8, { emissive: 0x18e0d0, emissiveIntensity: 0.9 }), n));
  const sol = lote(x, new THREE.CylinderGeometry(1, 1, 0.05, 20), mate(0xd8a040), 1), pico = lote(x, new THREE.ConeGeometry(0.03, 0.08, 3).rotateX(PI / 2), mate(0xe0603a), 8);
  const haz = lote(x, new THREE.CylinderGeometry(1, 0.96, 1, 32, 1, true).translate(0, 0.5, 0), brillo(0x4af0e0, 0.22), ciudad ? 1 : 0), tierra = terrones(x, ciudad ? 50 : 18, 0x5a5040);
  const pluma = caen(x, new THREE.CircleGeometry(1, 5).scale(0.28, 1, 1), doble(0x1fae7a), ciudad ? 34 : 6, { desde: 0.6, hasta: 0.82, r: r * 1.2, alto: H + 0.7, talla: 0.05 });
  const chispa = lote(x, new THREE.OctahedronGeometry(1, 0), plano(0xaafff4), ciudad ? 40 : 8);
  return (k, t) => {
    const nace = i => rebote((k - i * 0.02) / 0.1), abre = tramo(k, 0.38, 0.5), seVa = tramo(k, 0.86, 0.97);
    // Sube de a escalones, como una pirámide.
    const v = lim((k - 0.44) / 0.36) * PASOS, sube = (Math.floor(v) + suave((v % 1) * 1.8)) / PASOS;
    x.obj.visible = k > 0.42;
    x.obj.position.y = ALTO - (H + 0.05) * (1 - (k > 0.8 ? 1 : sube));
    if (x.previo) x.previo.position.y = ALTO - (H + 0.1) * tramo(k, 0.0, 0.12);
    pozo(o => { o.position.y = 0.022; o.scale.setScalar(r * 1.08 * abre * (1 - tramo(k, 0.84, 0.9)) + 0.0001); });
    borde(o => { o.position.y = 0.024; o.scale.setScalar(r * 1.08 * abre * (1 - tramo(k, 0.84, 0.9)) + 0.0001); });
    AROS.forEach(([n, f], j) => {
      // Los aros giran cada uno para su lado hasta que encajan; después se abren y quedan como gradas.
      const vuelta = (j % 2 ? -1 : 1) * (1 - suave(lim((k - 0.06) / (0.26 + j * 0.03)))) * (3.2 - j * 0.6), enc = tramo(k, 0.3 + j * 0.02, 0.34 + j * 0.02);
      const final = r * 1.17 + (2 - j) * 0.012, d = r * f * (1 - abre) + final * abre, ancho = (TAU * d / n) * 0.88, hondo = r * ANCHO * (1 - abre * 0.45), y = 0.03 + abre * (2 - j) * 0.05 - seVa * 0.3;
      const pon = extra => (o, i) => {
        const a = (i / n) * TAU + vuelta + j * 0.2, s = nace(j) * (1 - tramo(k, 0.95, 0.98));
        o.position.set(Math.sin(a) * d, y + extra, Math.cos(a) * d); o.rotation.y = a;
        if (extra) o.scale.set(ancho * 0.45 * s * (0.3 + enc * 0.7), 1 + enc, hondo * 0.4 * s); else o.scale.set(ancho * s, s, hondo * s);
      };
      losas[j](pon(0)); glifos[j](pon(0.03));
    });
    const cen = nace(0) * (1 - tramo(k, 0.36, 0.42)) + 0.0001;
    sol(o => { o.position.y = 0.045; o.scale.set(r * 0.17 * SOL * cen, cen, r * 0.17 * SOL * cen); });
    pico((o, i) => { const a = (i / 8) * TAU + k * 6; o.position.set(Math.sin(a) * r * 0.2 * SOL, 0.06, Math.cos(a) * r * 0.2 * SOL); o.rotation.y = a; o.scale.setScalar(cen * r * 2); });
    haz(o => { const b = meseta(k, 0.36, 0.46, 0.78, 0.9); o.scale.set(r * 1.06 * b + 0.0001, (H + 0.8) * b + 0.0001, r * 1.06 * b + 0.0001); });
    tierra(i => { const a = i * 2.4, g = i % 5; return { x: Math.sin(a) * r * 1.15, z: Math.cos(a) * r * 1.15, k: (k - (g ? 0.44 + (g - 1) * 0.09 : 0.02)) / 0.13 }; });
    pluma(t)(k);
    chispa((o, i) => { const u = (k - 0.4 - azar(i) * 0.36) / 0.2; if (u <= 0 || u >= 1) return; const a = i * 2.4 + u * 2, q = r * (0.6 + azar(i + 5) * 0.45); o.position.set(Math.cos(a) * q, u * (H + 0.6), Math.sin(a) * q); o.scale.set(0.5, 1.6, 0.5).multiplyScalar(0.022 * Math.sin(u * PI)); });
  };
}
function jaguarCamino(x) {
  const c = crearCaminante(VIAJEROS.maya[0], M(x.color, { roughness: 0.6 }));
  x.prestado.add(c.g);
  const hojas = [0x2f8a3e, 0x4aa84a, 0x1f6a34].map(col => { const p = lote(x, new THREE.ConeGeometry(0.4, 1, 4).translate(0, 0.5, 0).scale(1, 1, 0.35), mate(col), 34); conSombra(x); return p; });
  const huella = lote(x, new THREE.CircleGeometry(1, 10).rotateX(-PI / 2), plano(0x4af0e0, 0.9), 16), flor = lote(x, esfera(0), mate(0xff6a4a), 14);
  return (k, t) => {
    const u = lim((k - 0.14) / 0.6), f = x.a + x.l * u, salta = lim((k - 0.76) / 0.18);
    x.hasta(f);
    x.obj.position.y = ALTO;
    // La selva tapa el trazado y se abre a los costados cuando pasa el jaguar.
    hojas.forEach((poner, j) => poner((o, i) => {
      const n = i * 3 + j, px = x.a + azar(n) * x.l, z = (azar(n + 9) - 0.5) * 0.3, pasa = tramo(f, px - 0.1, px + 0.06), s = rebote((k - azar(n + 4) * 0.06) / 0.1) * (1 - tramo(f, px + 0.05, px + 0.3) * 0.65) * (1 - tramo(k, 0.8, 0.94));
      const l = z < 0 ? -1 : 1;
      o.position.set(px, 0, z + l * pasa * 0.12); o.rotation.set(l * (0.25 + pasa * 0.9) + Math.sin(t * 6 + n) * 0.06, 0, (azar(n + 2) - 0.5) * 0.9); o.scale.setScalar(0.0001 + s * (0.1 + azar(n + 6) * 0.08));
    }));
    flor((o, i) => { const px = x.a + ((i + 0.5) / 14) * x.l, s = rebote((f - px) / 0.12) * (1 - tramo(k, 0.84, 0.95)); o.position.set(px, 0.03, (i % 2 ? 1 : -1) * 0.18); o.scale.setScalar(0.022 * Math.max(0, s) + 0.0001); });
    huella((o, i) => { const px = x.a + ((i + 0.5) / 16) * x.l, h = (f - px) / 0.45; if (h <= 0 || h >= 1) return; o.position.set(px, 0.062, (i % 2 ? 1 : -1) * 0.028); o.scale.setScalar(0.017 * (1 - h)); });
    c.g.position.set(f + 0.03 + salta * 0.4, Math.abs(Math.sin(t * 7)) * 0.03 * (1 - salta) + Math.sin(salta * PI) * 0.35 + 0.045, 0);
    c.g.rotation.set(0, 0, Math.cos(t * 7) * 0.1 * (1 - salta) + (0.6 - salta * 1.3) * Math.min(1, salta * 8));
    c.g.scale.setScalar(1.7 * rebote(k / 0.12) * (1 - tramo(salta, 0.75, 1)) + 0.0001);
    c.andar(t * 1.5, 1);
  };
}

// ---------- Indrala: el loto

// Pétalo de alto 1 apoyado en el origen: se abomba hacia +z y la punta vuelve al centro, para que cerrados formen un pimpollo.
export function petaloLoto() {
  const F = 10, C = 6, pos = [], idx = [], tono = [];
  for (let i = 0; i <= F; i++) for (let j = 0; j <= C; j++) {
    const u = i / F, w = (j / C) * 2 - 1, ancho = 0.52 * Math.pow(Math.sin(PI * Math.min(0.995, 0.14 + u * 0.86)), 0.75);
    pos.push(w * ancho, Math.sin(u * 1.25) / Math.sin(1.25), 1.7 * u - 2.45 * u * u - w * w * 0.13 * (1 - u));
    // Más claro en la base y al medio, más intenso en la punta y los bordes, para que se distinga cada pétalo.
    const c = 1 - 0.3 * u * u - 0.38 * Math.pow(Math.abs(w), 3); tono.push(Math.min(1, c + 0.12), c * c, c);
  }
  for (let i = 0; i < F; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j, b = a + C + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tono, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function lotoAbre(x) {
  // La ciudad abre un loto de tres vueltas de pétalos; el pueblo, una flor simple de siete.
  const ciudad = x.nivel === 2, P = ciudad ? 8 : 7, r = x.r, H = x.h, ALZA = Math.max(H + 0.3, r * 1.25);
  const capas = (ciudad ? [[0xffd0e2, 0.68, 0.94], [0xf48ab8, 0.78, 1], [0xd8509a, 0.88, 0.86]] : [[0xffb4d2, 0.72, 0.9]]).map(([c, d, h], j) => { const p = lote(x, petaloLoto(), mate(c, { side: THREE.DoubleSide, roughness: 0.6, vertexColors: true, flatShading: false }), P); conSombra(x); return { p, d, h, j }; });
  const agua = lote(x, new THREE.CircleGeometry(1, 40).rotateX(-PI / 2), plano(0x5ac8e0, 0.75), 1), onda = lote(x, new THREE.RingGeometry(0.9, 1, 40).rotateX(-PI / 2), plano(0xffffff, 0.8), 3);
  x.capa.children.slice(-2).forEach(o => { o.renderOrder = 4; });
  const holi = polvos(x, ciudad ? 20 : 0, [0xff4aa0, 0xffc22a, 0x3ac8f0, 0x8a4ae0], 0.7);
  const suelto = caen(x, petalo(), doble(0xffa8cc), ciudad ? 46 : 12, { desde: 0.62, hasta: 0.8, r: r * 1.5, alto: H + 0.6, talla: 0.028 }), chispa = lote(x, new THREE.OctahedronGeometry(1, 0), plano(0xffe9a0), ciudad ? 40 : 10);
  return (k, t) => {
    const crece = tramo(k, 0.05, 0.34), late = 1 + Math.sin(k * 90) * 0.03 * meseta(k, 0.3, 0.36, 0.42, 0.46), seVa = tramo(k, 0.84, 0.97);
    // La pieza ya está adentro cuando el pimpollo se abre.
    x.obj.visible = k > 0.33;
    x.obj.position.y = ALTO - 0.12 * (1 - tramo(k, 0.42, 0.62));
    if (x.previo) { x.previo.visible = k < 0.33; x.previo.position.y = ALTO - (H + 0.1) * tramo(k, 0.1, 0.33); }
    agua(o => { o.position.y = 0.012; o.scale.setScalar(r * 1.35 * meseta(k, 0, 0.14, 0.8, 0.95) + 0.0001); });
    onda((o, i) => { const u = (k * 2.4 + i / 3) % 1; o.position.y = 0.016; o.scale.setScalar(r * 1.35 * u * meseta(k, 0, 0.14, 0.7, 0.85) + 0.0001); });
    for (const { p, d, h, j } of capas) p((o, i) => {
      const a = ((i + j * 0.5) / P) * TAU + (1 - crece) * 1.6, abre = rebote((k - 0.45 - (2 - j) * 0.045 - azar(i + j * 8) * 0.03) / 0.22);
      o.position.set(Math.sin(a) * r * d, 0.01 - seVa * 0.04, Math.cos(a) * r * d); o.rotation.y = a;
      o.rotateX(abre * (1.02 + j * 0.2) + seVa * 0.3);
      const s = Math.max(0.0001, crece * late * (1 - seVa));
      o.scale.set(r * 0.95 * s, ALZA * h * s * (1 - abre * 0.22), r * 0.95 * s * (1 - abre * 0.5));
    });
    holi(i => { const a = i * 2.4, u = (k - 0.47 - azar(i) * 0.2) / 0.3, d = r * (0.8 + Math.sqrt(lim(u)) * (0.5 + azar(i + 5) * 0.5)); return { x: Math.sin(a) * d, y: 0.08 + lim(u) * (0.2 + azar(i + 7) * 0.5), z: Math.cos(a) * d, k: u, talla: 0.075 }; });
    suelto(t)(k);
    chispa((o, i) => { const u = (k - 0.44 - azar(i) * 0.3) / 0.2; if (u <= 0 || u >= 1) return; const a = i * 2.4, q = r * (0.2 + azar(i + 5) * 0.8); o.position.set(Math.cos(a) * q, 0.1 + u * (H + 0.4), Math.sin(a) * q); o.rotation.y = t * 6; o.scale.set(0.5, 1.6, 0.5).multiplyScalar(0.026 * Math.sin(u * PI)); });
  };
}
function elefanteCamino(x) {
  const c = crearCaminante(caminantes('india')[0], M(x.color, { roughness: 0.6 }));
  x.prestado.add(c.g);
  const holi = polvos(x, 16, [0xff4aa0, 0xffc22a, 0x3ac8f0, 0x8a4ae0], 0.7);
  const flores = [0xffa02a, 0xffd23a, 0xf25a9a].map(col => lote(x, esfera(0), mate(col), 16)), cae = lote(x, petalo(), doble(0xffa8cc), 50);
  return (k, t) => {
    const f = x.a + x.l * lim((k - 0.12) / 0.66);
    x.hasta(f);
    x.obj.position.y = ALTO;
    const s = 1.5 * rebote(k / 0.12) * (1 - tramo(k, 0.86, 0.96));
    c.g.position.set(f + 0.02 + tramo(k, 0.78, 0.96) * 0.14, 0.035 + Math.abs(Math.sin(t * 5)) * 0.008, 0);
    c.g.rotation.x = Math.sin(t * 5) * 0.05;
    c.g.scale.setScalar(s + 0.0001);
    c.andar(t * 0.8, 1);
    // Guirnaldas de flores a los dos lados y polvos de colores a su paso.
    flores.forEach((poner, j) => poner((o, i) => { const n = i * 3 + j, px = x.a + ((Math.floor(n / 2) + 0.5) / 24) * x.l, q = rebote((f - px + 0.03) / 0.12) * (1 - tramo(k, 0.86 + azar(n) * 0.05, 0.96)); o.position.set(px, 0.022, (n % 2 ? 1 : -1) * 0.135); o.rotation.y = n; o.scale.setScalar(0.021 * q + 0.0001); }));
    holi(i => { const px = x.a + azar(i) * x.l, u = (f - px) / 0.4; return { x: px - 0.04, y: 0.05 + lim(u) * 0.2, z: (i % 2 ? 1 : -1) * (0.1 + lim(u) * 0.12), k: k > 0.78 ? u + (k - 0.78) * 5 : u, talla: 0.05 }; });
    cae((o, i) => { const u = (k - 0.1 - azar(i) * 0.62) / 0.22; if (u <= 0 || u >= 1) return; o.position.set(x.a + azar(i + 1) * x.l, 0.03 + (1 - u) * 0.5, (azar(i + 2) - 0.5) * 0.4); o.rotation.set(t * 3 + i, i, t * 2); o.scale.setScalar(0.019 * Math.min(1, u * 5, (1 - u) * 5)); });
  };
}

// ---------- Orcos: el martillo de guerra

// El origen es el punto del suelo que se golpea: ahí apoya la cara de abajo de la cabeza. El mango sale hacia +z y todo gira
// alrededor del puño, como lo levantaría alguien. userData.alzar(k): 0 clavado en el suelo, 1 bien arriba.
function empunar(x, alto, largo, grueso, palo) {
  const g = new THREE.Group(), brazo = new THREE.Group(), cuerpo = new THREE.Group(), y = alto * 0.55, sube = largo * 0.24;
  brazo.position.set(0, y + sube, largo); cuerpo.position.set(0, -y - sube, -largo);
  brazo.add(cuerpo); g.add(brazo);
  const m = cil(cuerpo, grueso * 1.25, grueso, Math.hypot(largo, sube) * 1.06, 7, palo); m.position.set(0, y + sube / 2, largo / 2); m.rotation.x = Math.atan2(largo, sube);
  g.userData.alzar = k => { brazo.rotation.x = k * 1.7; };
  x.prestado.add(g);
  return { g, cuerpo, mango: (u, o) => { o.position.set(0, y + sube * u, largo * u); o.rotation.x = m.rotation.x; } };
}
// Maza de madera con dos zunchos, para los pueblos.
function maza(x) {
  const { g, cuerpo } = empunar(x, 0.27, 0.5, 0.02, M(0x5a3c22)), hierro = M(0x4a4a50, { metalness: 0.45, roughness: 0.5 });
  cil(cuerpo, 0.088, 0.088, 0.27, 9, M(0x7a5230));
  for (const y of [0.012, 0.222]) cil(cuerpo, 0.097, 0.097, 0.036, 9, hierro, 0, y, 0);
  return g;
}
export function martillo(x) {
  const { g, cuerpo, mango } = empunar(x, 0.36, 0.85, 0.03, M(0x5a3c22)), hierro = M(0x4a4a50, { metalness: 0.45, roughness: 0.5 }), hueso = M(0xece3ca);
  // La cabeza va parada: golpea con una de sus dos caras planas. Arriba, la corona de colmillos.
  caja(cuerpo, 0.2, 0.34, 0.2, hierro, 0, 0.01, 0);
  for (const y of [0, 0.29]) caja(cuerpo, 0.26, 0.07, 0.26, M(0x2e2e34), 0, y, 0);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cono(cuerpo, 0.036, 0.13, 5, hueso, a * 0.08, 0.36, b * 0.08);
  for (const s of [-1, 1]) { const p = cono(cuerpo, 0.05, 0.13, 5, hueso); p.position.set(s * 0.16, 0.18, 0); p.rotation.z = -s * PI / 2; }
  mango(0.62, cil(cuerpo, 0.043, 0.043, 0.16, 7, M(x.color, { roughness: 0.7 })));
  return g;
}
function golpesOrcos(x) {
  const ciudad = x.nivel === 2, r = x.r, H = x.h, G = ciudad ? [0.2, 0.39, 0.58] : [0.26, 0.56], NG = G.length, ANG = ciudad ? [0.75, 2.75, -0.9] : [0.75, -0.9], PASO = ciudad ? 0.19 : 0.25, S = ciudad ? 1.15 : 1, D = r + (ciudad ? 0.17 : 0.13), m = ciudad ? martillo(x) : maza(x);
  const raja = grietas(x, ciudad ? 12 : 0, r * 1.15, 1, 1, 0xff6a1a), tierra = terrones(x, ciudad ? 78 : 24, 0x4a3a2a);
  const roca = lote(x, new THREE.ConeGeometry(0.3, 1, 5).translate(0, 0.5, 0), mate(0x54483e), ciudad ? 21 : 0); conSombra(x);
  const colmillo = lote(x, new THREE.ConeGeometry(0.2, 1, 6).translate(0, 0.5, 0), mate(0xece3ca), ciudad ? 12 : 0); conSombra(x);
  const fuego = [[0xe8380c, 1], [0xff9a1a, 0.72], [0xffe06a, 0.42]].map(([c, e]) => ({ e, p: lote(x, new THREE.ConeGeometry(0.4, 1, 6).translate(0, 0.5, 0), plano(c), ciudad ? 18 : 0) }));
  const huella = lote(x, new THREE.CircleGeometry(1, 9).rotateX(-PI / 2), plano(0x2c2118, 0.85), NG), onda = lote(x, new THREE.RingGeometry(0.82, 1, 40).rotateX(-PI / 2), plano(0xffc27a, 0.75), NG), polvo = polvos(x, ciudad ? 36 : 22, [0xb09a7c], 0.6), brasa = lote(x, esfera(0), plano(0xffb52a), ciudad ? 50 : 0);
  return (k, t) => {
    // La pieza salta una parte con cada martillazo.
    const sube = G.reduce((s, g) => s + rebote((k - g) / 0.1), 0) / NG, tiembla = G.reduce((s, g) => s + (k > g && k < g + 0.07 ? 1 - (k - g) / 0.07 : 0), 0);
    x.obj.visible = k > G[0];
    x.obj.position.y = ALTO - (H + 0.05) * (1 - (k > 0.7 ? 1 : sube));
    x.obj.rotation.set(Math.sin(t * 70) * 0.03 * tiembla, 0, Math.cos(t * 63) * 0.03 * tiembla);
    if (x.previo) x.previo.position.y = ALTO - (H + 0.1) * rebote((k - G[0]) / 0.09);
    // Martillo: queda clavado un instante, se levanta por el puño girando hacia el próximo lado y cae de golpe con la cara plana.
    let n = G.findIndex(g => k < g), ang, alza;
    if (n < 0) { const w = lim((k - G[NG - 1] - 0.04) / 0.2); ang = ANG[NG - 1]; alza = suave(w); m.scale.setScalar(S * (1 - tramo(w, 0.6, 1)) + 0.0001); }
    else {
      const w = lim((k - G[n] + PASO) / PASO), cae = lim((w - 0.7) / 0.3);
      ang = n ? ANG[n - 1] + (ANG[n] - ANG[n - 1]) * tramo(w, 0.2, 0.68) : ANG[0];
      alza = (n ? tramo(w, 0.05, 0.5) : 1) * (1 - cae * cae * cae);
      m.scale.setScalar(S * (n ? 1 : rebote(w / 0.35)) + 0.0001);
    }
    m.position.set(Math.sin(ang) * D, -0.012, Math.cos(ang) * D);
    m.rotation.y = ang; m.userData.alzar(alza);
    huella((o, i) => { const s = rebote((k - G[i]) / 0.03) * (1 - tramo(k, 0.84, 0.95)); if (s <= 0.01) return; o.position.set(Math.sin(ANG[i]) * D, 0.03, Math.cos(ANG[i]) * D); o.rotation.y = i; o.scale.setScalar(0.17 * S * s); });
    raja(meseta(k, G[0], G[0] + 0.2, 0.8, 0.95));
    tierra(i => { const g = i % NG, a = azar(i) * TAU; return { x: Math.sin(ANG[g]) * D + Math.sin(a) * 0.11 * S, z: Math.cos(ANG[g]) * D + Math.cos(a) * 0.11 * S, k: (k - G[g]) / 0.17 }; });
    const brota = (i, total) => { const g = i % 3; return rebote((k - G[g] - azar(i) * 0.02) / 0.07) * (1 - tramo(k, 0.8 + azar(i) * 0.05, 0.94)); };
    roca((o, i) => { const a = (i / 21) * TAU + azar(i) * 0.2, d = r * 1.13 + azar(i + 4) * 0.08, s = brota(i); o.position.set(Math.sin(a) * d, -0.01, Math.cos(a) * d); o.rotation.y = a; o.rotateX(0.35 + azar(i + 2) * 0.25); o.scale.set(0.2 * S, (0.2 + azar(i + 7) * 0.2) * S * s + 0.0001, 0.2 * S).multiplyScalar(s > 0.01 ? 1 : 0.0001); });
    colmillo((o, i) => { const a = ((i + 0.5) / 12) * TAU, s = brota(i); o.position.set(Math.sin(a) * r * 1.24, -0.01, Math.cos(a) * r * 1.24); o.rotation.y = a; o.rotateX(0.55); o.scale.set(0.16 * S, 0.24 * S * s + 0.0001, 0.16 * S).multiplyScalar(s > 0.01 ? 1 : 0.0001); });
    fuego.forEach(({ p, e }, j) => p((o, i) => { const a = (i / 18) * TAU + 0.1, h = meseta(k, G[i % 3], G[i % 3] + 0.06, 0.74, 0.9) * (0.1 + azar(i) * 0.09); if (h <= 0.001) return; o.position.set(Math.sin(a) * r * 1.03, 0, Math.cos(a) * r * 1.03 + j * h * 0.1); o.rotation.set(Math.sin(t * 5 + i) * 0.12, i, Math.sin(t * 6 + i) * 0.15); o.scale.set(h * 0.8 * e, h * e * (1 + Math.sin(t * 13 + i + j) * 0.25), h * 0.8 * e); }));
    onda((o, i) => { const u = (k - G[i]) / 0.13; if (u <= 0 || u >= 1) return; o.position.set(Math.sin(ANG[i]) * D, 0.03, Math.cos(ANG[i]) * D); o.scale.setScalar(r * (0.3 + u * 1.3) * (1 - Math.max(0, u - 0.85) * 5)); });
    polvo(i => { const g = i % NG, a = i * 2.4, u = (k - G[g]) / 0.2; const q = (0.1 + lim(u) * 0.24) * S; return { x: Math.sin(ANG[g]) * D + Math.sin(a) * q, y: 0.05 + lim(u) * 0.1, z: Math.cos(ANG[g]) * D + Math.cos(a) * q, k: u, talla: 0.08 }; });
    brasa((o, i) => { const u = (k - G[0] - azar(i) * 0.55) / 0.2; if (u <= 0 || u >= 1) return; const a = i * 2.4 + u, q = r * (0.8 + azar(i + 5) * 0.4); o.position.set(Math.cos(a) * q, 0.05 + u * (H + 0.4), Math.sin(a) * q); o.scale.setScalar(0.013 * Math.sin(u * PI)); });
  };
}
function troncoOrcos(x) {
  const tronco = lote(x, new THREE.CylinderGeometry(1, 1, 1, 9).rotateX(PI / 2), mate(0x5a3c22), 1); conSombra(x);
  const zuncho = lote(x, new THREE.CylinderGeometry(1, 1, 1, 9).rotateX(PI / 2), mate(0x3a3a40), 3), pua = lote(x, new THREE.ConeGeometry(0.014, 0.05, 5).translate(0, 0.025, 0), mate(0xece3ca), 30);
  const tierra = terrones(x, 60, 0x4a3a2a), polvo = polvos(x, 24, [0xb09a7c], 0.55), capa = M(x.color, { roughness: 0.6 });
  const gente = [-1, 1].map(() => { const c = crearCaminante({ crear: col => crearPersona('orcos', col) }, capa); x.prestado.add(c.g); return c; });
  const R = 0.075;
  return (k, t) => {
    // Avanza a los empujones: un golpe de hombro y una pausa corta.
    const v = lim((k - 0.12) / 0.62) * 6, f = x.a + x.l * ((Math.floor(v) + suave((v % 1) * 1.25)) / 6), suelta = lim((k - 0.76) / 0.16), px = f + 0.05 + suelta * 0.25, s = rebote(k / 0.12) * (1 - tramo(suelta, 0.6, 1)) + 0.0001;
    x.hasta(f);
    x.obj.position.y = ALTO + Math.sin(t * 40) * 0.003 * (k < 0.74 ? 1 : 0);
    const y = R + 0.02 + Math.abs(Math.sin(suelta * PI * 2)) * 0.08;
    tronco(o => { o.position.set(px, y, 0); o.rotation.z = -px / R; o.scale.set(R * s, R * s, 0.3 * s); });
    zuncho((o, i) => { o.position.set(px, y, (i - 1) * 0.11 * s); o.rotation.z = -px / R; o.scale.set(R * 1.08 * s, R * 1.08 * s, 0.022 * s); });
    pua((o, i) => { o.position.set(px, y, ((i % 5) - 2) * 0.055 * s); o.rotation.z = -px / R + (Math.floor(i / 5) / 6) * TAU + (i % 2) * 0.5; o.translateY(R * 0.95 * s); o.scale.setScalar(s); });
    gente.forEach((c, i) => {
      const festeja = tramo(k, 0.76, 0.8);
      c.g.position.set(f - 0.1, 0.03 + Math.abs(Math.sin(t * 9 + i)) * festeja * 0.07, (i ? 1 : -1) * 0.062); c.g.rotation.z = -0.4 * (1 - festeja) - 0.12 * Math.sin((v % 1) * PI) * (1 - festeja);
      c.g.scale.setScalar(2 * rebote((k - 0.03) / 0.1) * (1 - tramo(k, 0.92, 0.99)) + 0.0001); c.andar(t, 1 - festeja);
    });
    tierra(i => { const fin = x.a + azar(i) * x.l; return { x: fin, z: (i % 2 ? 1 : -1) * 0.12, k: k > 0.8 ? 0 : (f - fin + 0.06) / 0.3 }; });
    polvo(i => { const fin = x.a + ((i + 0.5) / 24) * x.l, u = (f - fin) / 0.35 + Math.max(0, k - 0.74) * 5; return { x: fin, y: 0.03 + lim(u) * 0.07, z: (i % 2 ? 1 : -1) * (0.11 + lim(u) * 0.1), k: f > fin ? u : 0, talla: 0.06 }; });
  };
}

// ---------- Elfos: la semilla de luz

function semillaElfa(x) {
  // El pueblo brota entre tres tallos finos, sin cúpula de luz.
  const ciudad = x.nivel === 2, r = x.r, H = x.h, RAMAS = ciudad ? 7 : 3, e0 = x.obj.scale.x, TR = 40, ramas = [], hojas = [];
  for (let i = 0; i < RAMAS; i++) {
    const pts = [];
    for (let j = 0; j <= 14; j++) { const u = j / 14, a = (i / RAMAS) * TAU + u * 1.9, d = r * 1.22 * Math.pow(Math.cos(u * PI * 0.485), 0.55); pts.push(new THREE.Vector3(Math.sin(a) * d, (H + 0.3) * Math.sin(u * PI / 2) - 0.02, Math.cos(a) * d)); }
    const curva = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curva, TR, ciudad ? 0.018 : 0.012, 6), mesh = new THREE.Mesh(geo, mate(i % 2 ? 0x7a6a42 : 0x5f7a3e));
    mesh.castShadow = true; mesh.frustumCulled = false; x.propio.add(mesh); ramas.push(geo);
    for (let j = 1; j < 13; j++) hojas.push({ u: j / 13, p: curva.getPointAt(j / 13), i });
  }
  const verde = [0x6fc46a, 0x9fe08a].map(c => { const p = lote(x, new THREE.SphereGeometry(1, 6, 4).scale(0.5, 0.18, 1), mate(c, { emissive: c, emissiveIntensity: 0.15 }), hojas.length / 2); conSombra(x); return p; });
  const semilla = lote(x, esfera(2), plano(0xf4fff0), 1), halo = lote(x, esfera(2), brillo(0x8affc8, 0.35), ciudad ? 1 : 0), onda = lote(x, new THREE.RingGeometry(0.88, 1, 40).rotateX(-PI / 2), brillo(0xa0ffd8, 0.9), ciudad ? 3 : 1);
  const hada = lote(x, esfera(0), plano(0xeaffb0), ciudad ? 60 : 14), tallo = lote(x, new THREE.CylinderGeometry(0.004, 0.005, 1, 4).translate(0, 0.5, 0), mate(0x4a9a4a), ciudad ? 22 : 8), flor = lote(x, new THREE.ConeGeometry(1, 0.7, 6).rotateX(PI), mate(0xd8c8ff, { emissive: 0x8a7aff, emissiveIntensity: 0.4 }), ciudad ? 22 : 8);
  const cae = caen(x, petalo(), doble(0xb8f0a0), ciudad ? 50 : 10, { desde: 0.7, hasta: 0.84, dura: 0.16, r: r * 1.4, alto: H + 0.7, talla: 0.03 });
  return (k, t) => {
    const baja = lim(k / 0.12), crece = tramo(k, 0.2, 0.62), ramo = tramo(k, 0.12, 0.5), suelta = tramo(k, 0.74, 0.92);
    // La pieza crece desde la semilla, como una planta, girando un poco.
    x.obj.visible = k > 0.2;
    x.obj.position.y = ALTO;
    x.obj.scale.setScalar(e0 * Math.max(0.001, crece + Math.sin(crece * PI * 3) * 0.03 * (1 - crece)));
    x.obj.rotation.y = x.giro + (1 - crece) * -1.8;
    if (x.previo) { x.previo.position.y = ALTO - (H + 0.1) * tramo(k, 0.1, 0.24); }
    semilla(o => { o.position.y = 0.06 + (1 - baja * baja) * (H + 1); o.scale.setScalar(0.045 * (1 + Math.sin(t * 20) * 0.08) * (1 - tramo(k, 0.2, 0.28)) + 0.0001); });
    halo(o => { o.position.y = 0.06 + (1 - baja * baja) * (H + 1); o.scale.setScalar((0.1 + tramo(k, 0.12, 0.3) * r * 1.1) * (1 - tramo(k, 0.3, 0.55)) + 0.0001); });
    onda((o, i) => { const u = (k - 0.12 - i * 0.06) / 0.2; if (u <= 0 || u >= 1) return; o.position.y = 0.03; o.scale.setScalar(r * (0.2 + u * 1.4) * (1 - Math.max(0, u - 0.8) * 5)); });
    // Las ramas suben trenzándose y al final se deshacen desde abajo, en hojas.
    ramas.forEach((g, i) => { const hasta = Math.floor(TR * lim(ramo * 1.15 - azar(i) * 0.15)), desde = Math.min(hasta, Math.floor(TR * suelta)); g.setDrawRange(desde * 36, (hasta - desde) * 36); });
    verde.forEach((poner, c) => poner((o, n) => {
      const h = hojas[n * 2 + c], s = rebote((ramo * 1.15 - azar(h.i) * 0.15 - h.u) / 0.14) * (1 - tramo(suelta, h.u - 0.1, h.u + 0.08));
      o.position.copy(h.p); o.rotation.set(Math.sin(t * 3 + n) * 0.2 + 0.4, n * 2.1, 0); o.scale.setScalar(0.052 * Math.max(0, s) + 0.0001);
    }));
    hada((o, i) => { const u = (k - 0.1 - azar(i) * 0.66) / 0.24; if (u <= 0 || u >= 1) return; const a = i * 2.4 + u * 4, q = r * (0.9 + azar(i + 5) * 0.7); o.position.set(Math.cos(a) * q, 0.05 + azar(i + 3) * (H + 0.3) + Math.sin(t * 3 + i) * 0.05, Math.sin(a) * q); o.scale.setScalar(0.014 * Math.sin(u * PI)); });
    const brote = i => rebote((k - 0.3 - azar(i) * 0.3) / 0.1) * (1 - tramo(k, 0.86 + azar(i + 2) * 0.05, 0.98)), sitio = (o, i) => { const a = i * 2.4, q = r * (1.2 + azar(i + 8) * 0.25); o.position.set(Math.cos(a) * q, 0, Math.sin(a) * q); return 0.05 + azar(i + 6) * 0.05; };
    tallo((o, i) => { const h = sitio(o, i); o.scale.set(1, h * brote(i) + 0.0001, 1); });
    flor((o, i) => { const h = sitio(o, i), s = brote(i); o.position.y = h * s + 0.008; o.scale.setScalar(0.024 * s + 0.0001); });
    cae(t)(k);
  };
}
function hadaCamino(x) {
  const g = new THREE.Group(), luz = new THREE.Mesh(esfera(2), plano(0xf6fff0)), aura = new THREE.Mesh(esfera(2), brillo(0xd8ffe8, 0.09)), alas = [];
  luz.scale.setScalar(0.017); aura.scale.setScalar(0.05); g.add(luz, aura);
  for (const s of [1, -1]) for (const j of [0, 1]) { const p = new THREE.Group(), a = new THREE.Mesh(petalo().translate(0, 1, 0), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); a.scale.setScalar(j ? 0.03 : 0.042); a.rotation.x = s * (j ? 1.9 : 0.9); p.add(a); g.add(p); alas.push([p, s]); }
  x.propio.add(g);
  const pasto = lote(x, new THREE.ConeGeometry(0.12, 1, 3).translate(0, 0.5, 0), mate(0x5fb04a), 90), tallo = lote(x, new THREE.CylinderGeometry(0.004, 0.005, 1, 4).translate(0, 0.5, 0), mate(0x4a9a4a), 30);
  const flor = [0xffffff, 0xc8b0ff, 0xffd86a].map(c => lote(x, new THREE.ConeGeometry(1, 0.6, 6).rotateX(PI), mate(c, { emissive: c, emissiveIntensity: 0.2 }), 10)), hongo = lote(x, new THREE.SphereGeometry(1, 8, 4, 0, TAU, 0, PI / 2), mate(0x5fd0e8, { emissive: 0x2aa0d0, emissiveIntensity: 0.5 }), 8);
  const estela = lote(x, new THREE.OctahedronGeometry(1, 0), plano(0xeaffb0), 70);
  const vuelo = (u, v) => v.set(x.a + x.l * u, 0.17 + Math.sin(u * 19) * 0.055, Math.sin(u * 13) * 0.1), v3 = new THREE.Vector3();
  return (k, t) => {
    const u = lim((k - 0.08) / 0.66), f = x.a + x.l * u, chau = tramo(k, 0.76, 0.96);
    x.hasta(f);
    // El camino se asoma apenas hundido y sube, como si brotara.
    x.obj.position.y = ALTO - 0.015 * (1 - tramo(k, 0.5, 0.8));
    vuelo(u, v3); g.position.copy(v3); g.position.y += chau * 0.8; g.position.z += Math.sin(chau * 9) * 0.08; g.rotation.y = Math.sin(t * 3) * 0.4;
    g.scale.setScalar(1.35 * rebote(k / 0.1) * (1 - tramo(chau, 0.7, 1)) + 0.0001);
    for (const [p, s] of alas) p.rotation.x = s * Math.sin(t * 34) * 0.45;
    const seVa = n => 1 - tramo(k, 0.84 + azar(n) * 0.06, 0.97), lado = i => (i % 2 ? 1 : -1);
    pasto((o, i) => { const px = x.a + azar(i) * x.l, s = rebote((f - px + 0.05) / 0.14) * seVa(i); if (s <= 0) return; o.position.set(px, 0, lado(i) * (0.1 + azar(i + 5) * 0.09)); o.rotation.set((azar(i + 1) - 0.5) * 0.7, i, (azar(i + 2) - 0.5) * 0.7); o.scale.set(0.1, (0.05 + azar(i + 3) * 0.05) * s, 0.1); });
    const planta = (o, i) => { const px = x.a + ((i + 0.5) / 30) * x.l, s = rebote((f - px) / 0.14) * seVa(i); o.position.set(px, 0, lado(i) * (0.125 + azar(i + 4) * 0.05)); return [Math.max(0, s), 0.06 + azar(i + 7) * 0.05]; };
    tallo((o, i) => { const [s, h] = planta(o, i); o.scale.set(1, h * s + 0.0001, 1); });
    flor.forEach((poner, j) => poner((o, n) => { const [s, h] = planta(o, n * 3 + j); o.position.y = h * s + 0.006; o.scale.setScalar(0.022 * s + 0.0001); }));
    hongo((o, i) => { const px = x.a + ((i + 0.5) / 8) * x.l, s = rebote((f - px) / 0.14) * seVa(i + 40); o.position.set(px, 0.022 * Math.max(0, s), -lado(i) * 0.115); o.scale.setScalar(0.023 * Math.max(0, s) + 0.0001); });
    estela((o, i) => { const w = azar(i), e = (k - 0.08 - w * 0.66) / 0.18; if (e <= 0 || e >= 1) return; vuelo(w, v3); o.position.set(v3.x, v3.y - e * 0.12, v3.z + (azar(i + 3) - 0.5) * 0.06); o.rotation.y = t * 6; o.scale.set(0.6, 1.5, 0.6).multiplyScalar(0.014 * (1 - e)); });
  };
}

export const MAS_APARICIONES = {
  china: {
    dura: { camino: 2.6, aldea: 2.5, ciudad: 4 },
    nota: {
      camino: 'Un pergamino se desenrolla sobre el suelo y deja el camino pintado, entre tinta y pétalos de cerezo.',
      aldea: 'Dos dragones chiquitos se persiguen alrededor y el pueblo aparece a su paso, con unos pocos faroles.',
      ciudad: 'Un dragón rojo y dorado rodea el lugar en espiral y levanta la ciudad. Al irse, faroles y fuegos artificiales.',
    },
    camino: pergamino, pieza: dragonFiesta,
  },
  maya: {
    dura: { camino: 2.5, aldea: 2.5, ciudad: 4 },
    nota: {
      camino: 'La selva tapa el trazado. Un jaguar la cruza corriendo, las plantas se abren y quedan sus huellas de luz.',
      aldea: 'Un aro de piedras gira alrededor de un sol, se abre y el pueblo sube en dos escalones.',
      ciudad: 'Los tres aros de un calendario de piedra giran y encajan. Se abren en gradas y la ciudad sube de a escalones en una luz turquesa.',
    },
    camino: jaguarCamino, pieza: calendario,
  },
  india: {
    dura: { camino: 2.7, aldea: 2.5, ciudad: 4 },
    nota: {
      camino: 'Un elefante avanza y detrás de él queda el camino, con guirnaldas de flores y polvos de colores.',
      aldea: 'Una flor simple crece sobre el agua, abre sus siete pétalos y adentro está el pueblo.',
      ciudad: 'Un loto gigante crece sobre el agua. Al abrirse, la ciudad está adentro, entre polvos de colores.',
    },
    camino: elefanteCamino, pieza: lotoAbre,
  },
  orcos: {
    dura: { camino: 2.5, aldea: 2.3, ciudad: 3.8 },
    nota: {
      camino: 'Dos orcos empujan un tronco con púas que aplasta la tierra y va dejando el camino.',
      aldea: 'Una maza de madera pega dos veces y el pueblo salta del suelo con cada golpe.',
      ciudad: 'Un martillo de guerra gigante golpea tres veces. Con cada golpe la fortaleza salta un tercio, entre rocas, colmillos y fuego.',
    },
    camino: troncoOrcos, pieza: golpesOrcos,
  },
  elfos: {
    dura: { camino: 2.5, aldea: 2.5, ciudad: 4 },
    nota: {
      camino: 'Un hada recorre el trazado y a su paso brotan el camino, el pasto, las flores y los hongos.',
      aldea: 'Cae una semilla de luz, suben tres tallos finos y el pueblo crece entre ellos.',
      ciudad: 'Cae una semilla de luz y siete ramas suben trenzándose. La ciudad crece adentro como una planta y las ramas se deshacen en hojas.',
    },
    camino: hadaCamino, pieza: semillaElfa,
  },
};
