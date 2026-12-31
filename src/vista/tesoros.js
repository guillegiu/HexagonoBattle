// Tesoros: los cofres de cada imperio y lo que traen adentro (guerreros, reliquias y artefactos), todo en 3D.
// Todo va con caras planas y colores lisos, igual que las piezas del mapa. Un solo renderizador dibuja todo: retratos quietos, piezas que giran en un <canvas> y la apertura a pantalla completa.
import * as THREE from 'three';
import { anotar, apagar, perdido } from './dibujantes.js';
import { crearCaminoNuevo } from './caminos.js';
import { M } from './modelos.js';
import { mat, carahueso } from './construcciones.js';
import { tropa } from './huestes.js';
import { OBRAS } from './reliquias.js';
import { CIVS } from '../juego/consts.js';

const TAU = Math.PI * 2, DOS = { side: THREE.DoubleSide };
const malla = (g, geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const grupo = (g, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); g.add(o); return o; };
const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// Formas de pocas caras: n es un tope, para que ninguna pieza se vea más lisa que las del mapa.
const cil = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, Math.min(n, 10));
const bola = r => new THREE.IcosahedronGeometry(r, r > 0.09 ? 1 : 0);
const aro = (r, g, n = 12) => new THREE.TorusGeometry(r, g * 1.15, 4, Math.min(n, 14));
const metal = (c, o) => mat(c, { metalness: 0.3, roughness: 0.5, ...o });
const liso = c => M(c), madera = liso, marmol = liso, piedra = liso;
const laca = c => mat(c, { roughness: 0.6 });
const gema = (c, f = 0.5) => mat(c, { emissive: c, emissiveIntensity: f * 0.6, roughness: 0.3 });
const azar = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
let halo = null;
function brillo() {
  if (halo) return halo;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (halo = new THREE.CanvasTexture(c));
}
const destello = (g, color, s, op, x = 0, y = 0, z = 0) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo(), color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); return o; };

// ---------- Bases
// Todas las figuras van paradas en un hexágono: color del jugador, arena y pasto.
function hexagono(g, color, k = 1) {
  const hex = (r, h, y, m) => malla(g, new THREE.CylinderGeometry(r * k, r * k, h, 6), m, 0, y);
  hex(0.74, 0.12, 0.06, M(color)); hex(0.66, 0.05, 0.145, M(0xe9d7a2)); hex(0.6, 0.05, 0.17, M(0x86b94c));
  return 0.195;
}

// ---------- Guerreros: el mismo soldado que marcha en el mapa y en el Mayor Ejército, parado en un hexágono de su color
function guerrero(civ, color) {
  const g = new THREE.Group(), s = tropa(civ).crear(M(color)), y0 = hexagono(g, color);
  s.grupo.scale.setScalar(18.5); s.grupo.position.y = y0; s.grupo.rotation.y = -Math.PI / 2; g.add(s.grupo);
  return { g, vivos: [t => { s.gesto(t * 0.22); }], frente: 0.1 };
}

// ---------- Reliquias: la gran obra de cada imperio (reliquias.js)
function reliquia(civ, color) {
  const g = new THREE.Group(), vivos = [], o = grupo(g, 0, hexagono(g, color, 1.28), 0);
  OBRAS[civ](o, M(color), vivos); o.scale.setScalar(0.92);
  return { g, vivos, frente: 0.45, alta: 0.3 };
}

// ---------- Monedas
function monedas(g, n, sitio, semilla = 5) {
  const r = azar(semilla), m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 7), metal(0xf7c244), n), M = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const [x, y, z] = sitio(r, i); M.position.set(x, y, z); M.rotation.set((r() - 0.5) * 1.5, r() * 6, (r() - 0.5) * 1.5); M.scale.setScalar(0.85 + r() * 0.4); M.updateMatrix(); m.setMatrixAt(i, M.matrix); }
  m.castShadow = m.receiveShadow = true; g.add(m); return m;
}

// ---------- Artefactos
// Carreteras: los dos tramos del camino propio, con su cartel.
function carreteras(civ, color) {
  const g = new THREE.Group(), y0 = hexagono(g, color, 0.95), vivos = [];
  for (const a of [-0.17, 0.3]) {
    const c = crearCaminoNuevo(civ, color, true), b = new THREE.Box3().setFromObject(c), v = b.getSize(new THREE.Vector3()), k = b.getCenter(new THREE.Vector3()), e = grupo(g, a > 0 ? 0.06 : -0.06, y0, a), s = 1.08 / Math.max(v.x, v.z);
    c.position.sub(k).multiplyScalar(s); c.position.y = -b.min.y * s; c.scale.multiplyScalar(s); e.add(c); if (v.z > v.x) e.rotation.y = Math.PI / 2;
    if (c.userData.animar) vivos.push(t => c.userData.animar(t));
  }
  const p = grupo(g, 0, y0, -0.46), oro = metal(0xd9a040);
  malla(p, cil(0.035, 0.045, 0.95, 14), madera(0x9a6238), 0, 0.47); malla(p, bola(0.06), oro, 0, 0.98);
  for (const [y, a, l] of [[0.8, 0.35, 0.5], [0.6, -0.3, 0.44]]) {
    const s = new THREE.Shape(); s.moveTo(-0.1, -0.07); s.lineTo(l - 0.1, -0.07); s.lineTo(l, 0); s.lineTo(l - 0.1, 0.07); s.lineTo(-0.1, 0.07);
    const f = malla(p, new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), laca(color, 0.5), 0, y, 0.03); f.rotation.y = a > 0 ? a - 0.2 : Math.PI + a; if (a < 0) f.position.z = 0.07;
  }
  return { g, vivos, frente: 0.5, alta: 0.45, margen: 1.25 };
}
// Invento: una esfera armilar de bronce con las cinco materias primas en órbita.
export function invento(color) {
  const g = new THREE.Group(), y0 = hexagono(g, color, 0.95), vivos = [], br = metal(0xc98a3c), oro = metal(0xe8b24a);
  malla(g, new THREE.LatheGeometry([[0.36, 0], [0.34, 0.05], [0.16, 0.1], [0.07, 0.2], [0.06, 0.32], [0.12, 0.38], [0.05, 0.44]].map(p => new THREE.Vector2(...p)), 9), br, 0, y0);
  const e = grupo(g, 0, y0 + 1.02, 0), nucleo = malla(e, new THREE.IcosahedronGeometry(0.17, 0), gema(0x5fd4ff, 1.1)); destello(e, 0x6fdcff, 1.1, 0.55);
  const diente = (r, n) => { const s = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * TAU, q = i % 4 < 2 ? r : r * 0.84; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const h = new THREE.Path(); h.absarc(0, 0, r * 0.55, 0, TAU, true); s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }); };
  const e1 = malla(g, diente(0.2, 12), oro, -0.24, y0 + 0.23, 0.12), e2 = malla(g, diente(0.14, 9), br, 0.1, y0 + 0.2, 0.17);
  const anillos = [[0.62, 0.028, 0.4, 0], [0.53, 0.024, -0.7, 1], [0.44, 0.022, 1.25, 2]].map(([r, q, i, j]) => { const a = grupo(e); a.rotation.set(i, 0, i * 0.6); malla(a, aro(r, q, 80), j === 1 ? oro : br); for (let k = 0; k < 24; k++) { const b = k / 24 * TAU; malla(a, bola(k % 6 ? 0.012 : 0.024, 8), oro, Math.cos(b) * r, Math.sin(b) * r, q); } return a; });
  const orb = [0x3f8f4a, 0xb9552f, 0xe3b63a, 0xe9e2d4, 0x7d8794].map((c, i) => { const a = grupo(e); a.rotation.set(0.35 * Math.sin(i * 2), 0, 0.4 * Math.cos(i * 1.7)); malla(a, bola(0.075, 18), laca(c, 0.3), 0.3 + (i % 3) * 0.09, 0, 0); return a; });
  vivos.push(t => { nucleo.rotation.set(t * 0.5, t * 0.8, 0); e1.rotation.z = t * 0.7; e2.rotation.z = -t; anillos.forEach((a, i) => { a.rotation.y = t * (0.35 + i * 0.2) * (i % 2 ? -1 : 1); }); orb.forEach((a, i) => { a.rotation.y = t * (0.9 - i * 0.09) + i * 1.26; }); });
  return { g, vivos, frente: 0.3 };
}
// Monopolio: la corona sobre el montón de monedas de todos.
export function monopolio(color) {
  const g = new THREE.Group(), y0 = hexagono(g, color, 0.95), vivos = [], oro = metal(0xe8b040);
  monedas(g, 150, r => { const a = r() * TAU, d = Math.sqrt(r()) * 0.56; return [Math.cos(a) * d, y0 + 0.02 + (1 - (d / 0.56) ** 2) * 0.42 * (0.75 + r() * 0.28), Math.sin(a) * d]; });
  malla(g, new THREE.SphereGeometry(0.55, 10, 4, 0, TAU, 0, Math.PI / 2), metal(0xc98a2a), 0, y0).scale.y = 0.66;
  const c = grupo(g, 0, y0 + 0.56, 0), n = 8, s = []; c.rotation.set(0.1, 0, -0.1);
  // El borde de la corona sube y baja en ocho puntas.
  const R = 0.36, N = 32, pos = [], ix = []; for (let i = 0; i <= N; i++) { const a = i / N * TAU, u = Math.abs(((i / N * n) % 1) * 2 - 1), h = 0.2 + 0.3 * u ** 1.7, x = Math.cos(a), z = Math.sin(a); pos.push(x * R, 0, z * R, x * (R + 0.07 * h / 0.5), h, z * (R + 0.07 * h / 0.5), x * (R - 0.03), 0, z * (R - 0.03), x * (R + 0.07 * h / 0.5 - 0.03), h, z * (R + 0.07 * h / 0.5 - 0.03)); if (i < N) { const k = i * 4; ix.push(k, k + 1, k + 4, k + 1, k + 5, k + 4, k + 2, k + 6, k + 3, k + 3, k + 6, k + 7, k + 1, k + 3, k + 5, k + 3, k + 7, k + 5); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(ix); q.computeVertexNormals(); malla(c, q, metal(0xe8b040, DOS));
  malla(c, aro(R + 0.005, 0.03, 72), oro, 0, 0.02).rotation.x = Math.PI / 2; malla(c, aro(R + 0.02, 0.022, 72), oro, 0, 0.16).rotation.x = Math.PI / 2;
  malla(c, new THREE.SphereGeometry(0.32, 10, 4, 0, TAU, 0, Math.PI / 2), M(color), 0, 0.03).scale.y = 0.85;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.cos(a), z = Math.sin(a); malla(c, bola(0.042), oro, x * (R + 0.07), 0.53, z * (R + 0.07)); const j = malla(c, new THREE.OctahedronGeometry(0.05), gema(i % 2 ? 0xd21f3c : 0x1f7fd2, 0.35), x * (R + 0.03), 0.09, z * (R + 0.03)); s.push(j); }
  vivos.push(t => { c.position.y = y0 + 0.57 + Math.sin(t * 1.4) * 0.03; c.rotation.y = t * 0.25; });
  return { g, vivos, frente: 0.3, alta: 0.35, margen: 1.2 };
}

// ---------- Cofres
const W = 1.5, D = 0.94, ALTO = 0.6;
// Tapas: altura sobre el borde, de atrás (0) a adelante (1).
const TAPAS = {
  arco: u => 0.05 + 0.36 * Math.sin(Math.PI * u) ** 0.8, plana: u => 0.05 + 0.2 * Math.min(1, Math.min(u, 1 - u) / 0.13) ** 0.5,
  pagoda: u => 0.03 + 0.42 * (1 - Math.abs(2 * u - 1)) ** 1.55, escalon: u => { const q = 1 - Math.abs(2 * u - 1); return q < 0.16 ? 0.12 : q < 0.42 ? 0.25 : 0.38; },
  cupula: u => 0.05 + 0.44 * (1 - Math.abs(2 * u - 1) ** 2.4) ** 0.75, tosca: u => { const p = [0.08, 0.3, 0.41, 0.42, 0.29, 0.08], q = u * 5, i = Math.min(4, Math.floor(q)); return p[i] + (p[i + 1] - p[i]) * (q - i); },
  ataud: u => { const q = 1 - Math.abs(2 * u - 1); return 0.07 + 0.3 * Math.min(1, q / 0.55); }, hoja: u => 0.04 + 0.47 * (1 - Math.abs(2 * u - 1) ** 1.45),
};
// Cáscara de la tapa: el perfil estirado a lo ancho, con e de grosor hacia adentro y s que la agranda hacia afuera.
function cascara(f, ancho, { e = 0.05, s = 0, vuelo = 0, lleno = false } = {}) {
  const p = new THREE.Shape(), n = f === TAPAS.escalon ? 48 : f === TAPAS.tosca ? 5 : f === TAPAS.plana ? 14 : 8, z = (u, q = 0) => (0.5 - u) * (D + vuelo * 2 + q * 2), a = [], b = [];
  for (let i = 0; i <= n; i++) { const u = i / n; a.push([z(u, s), f(u) + s]); b.push([z(u, -e), Math.max(0, f(u) - e)]); }
  p.moveTo(z(0, s), 0); for (const q of a) p.lineTo(...q); p.lineTo(z(1, s), 0);
  if (!lleno) { p.lineTo(z(1, -e), 0); for (const q of b.reverse()) p.lineTo(...q); p.lineTo(z(0, -e), 0); }
  return new THREE.ExtrudeGeometry(p, { depth: ancho, bevelEnabled: false }).translate(0, 0, -ancho / 2).rotateY(Math.PI / 2);
}
const COFRES = {
  egipto: { tapa: 'plana', cuerpo: 0x2456a8, tabla: 0x2f69c2, fleje: 0xf2c84b, gema: 0x25d6c4, luz: 0xffd070 },
  roma: { tapa: 'arco', cuerpo: 0xa8402c, tabla: 0xc05038, fleje: 0xf2c84b, gema: 0xe0303a, luz: 0xffcf80 },
  china: { tapa: 'pagoda', vuelo: 0.12, cuerpo: 0xb0241c, tabla: 0xc8322a, techo: 0x1f9e7a, fleje: 0xf2c84b, gema: 0x2ed69a, luz: 0xffd070 },
  maya: { tapa: 'escalon', cuerpo: 0xcbbd92, tabla: 0xe6dcba, fleje: 0x1f9e6b, gema: 0x25e0a0, luz: 0xd8ff90 },
  india: { tapa: 'cupula', cuerpo: 0xe9dfcc, tabla: 0xfaf5ea, techo: 0xe05a86, fleje: 0xf2c84b, gema: 0xe0307a, luz: 0xffd8a0 },
  orcos: { tapa: 'tosca', cuerpo: 0x6e4a30, tabla: 0x855c3a, fleje: 0x666a72, gema: 0xff6a1a, luz: 0xff9a40 },
  muertos: { tapa: 'ataud', cuerpo: 0x3f3750, tabla: 0x4d4462, fleje: 0x7f7b8b, gema: 0x35e88e, luz: 0x5cffb0 },
  // El cofre del reino, el de la tienda: no es de ningún imperio.
  reino: { tapa: 'arco', cuerpo: 0x7a4526, tabla: 0x94592f, techo: 0x8a5029, fleje: 0xf2c84b, gema: 0xffb52e, luz: 0xffd070 },
  elfos: { tapa: 'hoja', cuerpo: 0x4a9460, tabla: 0x5caa70, techo: 0xf6f5ec, fleje: 0xf2c84b, gema: 0x4fb8ff, luz: 0xa8dcff },
};
function cofre(civ, color) {
  const g = new THREE.Group(), vivos = [], C = COFRES[civ], f = TAPAS[C.tapa], v = C.vuelo || 0, base = M(C.cuerpo), tab = M(C.tabla), techo = M(C.techo || C.tabla), techo2 = M(new THREE.Color(C.techo || C.tabla).multiplyScalar(0.8).getHex()), fl = metal(C.fleje), oro = metal(0xf2c84b), jug = M(color), hueso = M(0xf0e8d2), y0 = 0.1;
  const cuerpo = grupo(g, 0, y0, 0), tapa = grupo(g, 0, y0 + ALTO, -D / 2), T = grupo(tapa, 0, 0, D / 2), hondo = M(0x3a281a);
  // Caja: tres tablas gruesas por lado, piso, esquineros y patas.
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const h = ALTO / 3, m = i % 2 ? tab : base; malla(cuerpo, caja(W - 0.06, h - 0.014, 0.07), m, 0, h * (i + 0.5), s * (D / 2 - 0.035)); malla(cuerpo, caja(0.07, h - 0.014, D - 0.06), m, s * (W / 2 - 0.035), h * (i + 0.5), 0); }
  malla(cuerpo, caja(W - 0.05, 0.05, D - 0.05), base, 0, 0.025); for (const s of [-1, 1]) { malla(cuerpo, caja(W - 0.1, ALTO - 0.02, 0.02), hondo, 0, ALTO / 2, s * (D / 2 - 0.075)); malla(cuerpo, caja(0.02, ALTO - 0.02, D - 0.1), hondo, s * (W / 2 - 0.075), ALTO / 2, 0); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { malla(cuerpo, caja(0.15, ALTO, 0.15), fl, x * (W / 2 - 0.045), ALTO / 2, z * (D / 2 - 0.045)); malla(cuerpo, caja(0.19, 0.12, 0.19), fl, x * (W / 2 - 0.045), -0.04, z * (D / 2 - 0.045)); }
  // Franja del color del jugador alrededor de la caja.
  for (const s of [-1, 1]) { malla(cuerpo, caja(W - 0.12, 0.085, 0.03), jug, 0, ALTO - 0.05, s * (D / 2)); malla(cuerpo, caja(0.03, 0.085, D - 0.12), jug, s * (W / 2), ALTO - 0.05, 0); malla(cuerpo, caja(0.12, ALTO - 0.1, 0.03), fl, s * 0.4, ALTO / 2 - 0.05, D / 2); }
  // Tapa: tejas del imperio con dos flejes gruesos y los bordes reforzados.
  malla(T, cascara(f, W - 0.02, { vuelo: v }), techo); for (const s of [-1, 1]) malla(T, cascara(f, 0.05, { vuelo: v, lleno: true, s: -0.004 }), techo2, s * (W / 2 - 0.04));
  for (const x of [-W / 2 + 0.06, -0.4, 0.4, W / 2 - 0.06]) malla(T, cascara(f, 0.13, { vuelo: v, s: 0.035, e: 0.02 }), fl, x);
  malla(T, caja(W + 0.03, 0.07, 0.05), fl, 0, 0.035, D / 2 + v);
  for (const s of [-1, 1]) { malla(cuerpo, caja(0.05, 0.05, 0.3), fl, s * (W / 2 + 0.07), ALTO * 0.5, 0); for (const z of [-1, 1]) malla(cuerpo, caja(0.09, 0.05, 0.05), fl, s * (W / 2 + 0.04), ALTO * 0.5, z * 0.13); }
  // Cerradura: salta al abrirse.
  const zf = D / 2 + 0.03, cerr = grupo(g, 0, y0 + ALTO - 0.05, zf + v * 0.6);
  malla(cerr, new THREE.CylinderGeometry(0.2, 0.2, 0.07, 6), oro).rotation.x = Math.PI / 2; const joya = malla(cerr, new THREE.OctahedronGeometry(0.11, 0), gema(C.gema, 0.9), 0, 0, 0.06); joya.scale.z = 0.6;
  // Adornos de cada imperio.
  const barra = (p, a, b, r1, r2, m, n = 5) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), o = malla(p, new THREE.CylinderGeometry(r2, r1, d.length(), n), m); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; };
  const cono = (p, r, h, m, x, y, z, n = 5) => malla(p, new THREE.ConeGeometry(r, h, n), m, x, y + h / 2, z), hoja = (p, x, y, z, a, l, m, w = 0.4) => { const o = malla(p, new THREE.OctahedronGeometry(0.5, 0), m, x, y, z); o.scale.set(l, l * w, 0.05); o.rotation.z = a; return o; };
  if (civ === 'reino') {
    // Cinco hexágonos al frente, uno por materia prima, y un sello de hextorium en la tapa.
    const hex = (p, r, h, m, x, y, z) => { const o = malla(p, new THREE.CylinderGeometry(r, r, h, 6), m, x, y, z); o.rotation.x = Math.PI / 2; return o; };
    [0x3f9a4c, 0xe3b63a, 0x8fce5a, 0xc8552c, 0x8a93a6].forEach((k, i) => { const x = [-0.575, -0.2, 0, 0.2, 0.575][i], y = i === 2 ? 0.12 : 0.2; hex(cuerpo, 0.105, 0.04, oro, x, y, zf - 0.02); hex(cuerpo, 0.078, 0.05, M(k), x, y, zf); });
    malla(T, new THREE.CylinderGeometry(0.2, 0.24, 0.1, 6), oro, 0, 0.44, 0); malla(T, new THREE.CylinderGeometry(0.13, 0.15, 0.1, 6), gema(C.gema, 0.9), 0, 0.48, 0);
    for (const [x, z, h, a] of [[0, 0, 0.3, 0], [0.09, 0.05, 0.2, -0.45], [-0.09, 0.02, 0.18, 0.5]]) { const o = malla(T, new THREE.CylinderGeometry(0.012, 0.055, h, 6), gema(C.gema, 0.9), x, 0.5 + h / 2, z); o.rotation.z = a; }
  } else if (civ === 'egipto') {
    const tu = M(0x25b8b0); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const o = malla(cerr, caja(0.36 - i * 0.07, 0.06, 0.035), i % 2 ? tu : oro, s * (0.33 - i * 0.035), 0.03 - i * 0.066, -0.01); o.rotation.z = s * 0.16; }
    for (let i = 0; i < 5; i++) malla(T, caja(0.1, 0.03, D * 0.74), i % 2 ? tu : oro, -0.26 + i * 0.13, 0.265, 0);
  } else if (civ === 'roma') {
    const b = M(0xf6efe0); for (const x of [-1, 1]) for (const z of [-1, 1]) { malla(cuerpo, cil(0.085, 0.095, ALTO - 0.1, 8), b, x * (W / 2 + 0.02), ALTO / 2, z * (D / 2 + 0.02)); malla(cuerpo, caja(0.23, 0.07, 0.23), b, x * (W / 2 + 0.02), ALTO - 0.03, z * (D / 2 + 0.02)); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = -1.25 + i * 0.5; hoja(cerr, s * Math.cos(a) * 0.29, Math.sin(a) * 0.27 - 0.02, 0, s * (a + 1.2), 0.19, oro, 0.5); }
  } else if (civ === 'china') {
    malla(T, cil(0.055, 0.055, W + 0.04, 6), oro, 0, 0.47, 0).rotation.z = Math.PI / 2; for (const s of [-1, 1]) { barra(T, [s * (W / 2), 0.47, 0], [s * (W / 2 + 0.17), 0.66, 0], 0.055, 0.012, oro); for (const z of [-1, 1]) barra(T, [s * (W / 2 - 0.04), 0.05, z * (D / 2 + v - 0.03)], [s * (W / 2 + 0.13), 0.2, z * (D / 2 + v + 0.09)], 0.05, 0.01, oro); malla(cuerpo, caja(0.16, 0.16, 0.03), oro, s * 0.2, 0.23, zf - 0.02); malla(cuerpo, caja(0.09, 0.09, 0.03), base, s * 0.2, 0.23, zf); }
  } else if (civ === 'maya') {
    for (const s of [-1, 1]) for (const [x, y] of [[0.24, 0.13], [0.24, 0.33], [0.6, 0.13], [0.6, 0.33]]) malla(cuerpo, caja(0.13, 0.13, 0.05), fl, s * x, y, zf - 0.02);
    [0x1f9e6b, 0xd8352a, 0xf2c84b, 0x2d7dd2, 0xf2c84b, 0xd8352a, 0x1f9e6b].forEach((k, i) => { const a = (i - 3) * 0.33; barra(T, [Math.sin(a) * 0.05, 0.36, -0.05], [Math.sin(a) * 0.42, 0.38 + Math.cos(a) * 0.42, -0.1], 0.03, 0.06, M(k), 4).scale.z = 0.4; }); malla(T, caja(0.22, 0.16, 0.18), oro, 0, 0.44, 0.02); malla(T, new THREE.OctahedronGeometry(0.07), gema(C.gema, 0.7), 0, 0.45, 0.12);
  } else if (civ === 'india') {
    const dom = (p, x, y, z, s) => { const o = malla(p, new THREE.LatheGeometry([[0.075, 0], [0.1, 0.06], [0.085, 0.13], [0.03, 0.2], [0.001, 0.29]].map(q => new THREE.Vector2(...q)), 8), oro, x, y, z); o.scale.setScalar(s); };
    for (const x of [-1, 1]) for (const z of [-1, 1]) { malla(cuerpo, cil(0.085, 0.1, ALTO + 0.06, 8), tab, x * (W / 2 + 0.04), ALTO / 2 + 0.02, z * (D / 2 + 0.04)); dom(cuerpo, x * (W / 2 + 0.04), ALTO + 0.05, z * (D / 2 + 0.04), 1.1); } dom(T, 0, 0.48, 0, 1.5);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) hoja(cuerpo, s * 0.2 + Math.cos(i * 1.047) * 0.055, 0.22 + Math.sin(i * 1.047) * 0.055, zf, i * 1.047, 0.12, i % 2 ? oro : techo, 0.5);
  } else if (civ === 'orcos') {
    for (const s of [-1, 1]) { barra(cuerpo, [s * 0.56, 0.12, D / 2], [s * 0.66, 0.2, D / 2 + 0.2], 0.075, 0.06, hueso, 6); barra(cuerpo, [s * 0.66, 0.2, D / 2 + 0.2], [s * 0.68, 0.48, D / 2 + 0.26], 0.06, 0.004, hueso, 6); barra(cerr, [s * 0.14, 0.1, 0], [s * 0.3, 0.16, 0.05], 0.055, 0.045, hueso, 6); barra(cerr, [s * 0.3, 0.16, 0.05], [s * 0.36, 0.4, 0.08], 0.045, 0.004, hueso, 6); }
    for (const x of [-0.69, -0.4, 0.4, 0.69]) for (const u of [0.3, 0.5, 0.7]) cono(T, 0.05, 0.16, hueso, x, TAPAS.tosca(u) + 0.02, (u - 0.5) * D).rotation.x = (u - 0.5) * 1.6;
  } else if (civ === 'muertos') {
    joya.visible = false; const c = carahueso(cerr, 0, -0.17, 0); c.scale.setScalar(24); c.rotation.y = -Math.PI / 2; c.position.z = 0.02;
    for (const s of [-1, 1]) { const q = grupo(cuerpo, s * 0.21, 0.23, zf); for (const a of [0.75, -0.75]) { const h = grupo(q); h.rotation.z = a; malla(h, caja(0.045, 0.28, 0.04), hueso); for (const y of [-0.15, 0.15]) malla(h, caja(0.1, 0.05, 0.05), hueso, 0, y, 0); } }
    for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) cono(T, 0.05, 0.2 - Math.abs(i) * 0.05, fl, s * (W / 2 - 0.06), 0.38, i * 0.2, 4); malla(T, caja(0.09, 0.05, 0.62), hueso, 0, 0.385, 0); malla(T, caja(0.34, 0.05, 0.1), hueso, 0, 0.385, -0.1);
  } else if (civ === 'elfos') {
    for (const s of [-1, 1]) { for (const [x, y, a, l] of [[0.2, 0.34, 0.5, 0.24], [0.25, 0.2, -0.2, 0.26], [0.18, 0.1, -0.8, 0.2]]) hoja(cuerpo, s * x, y, zf, s * a, l, l > 0.23 ? oro : M(0xf6f5ec), 0.42); hoja(cerr, s * 0.25, 0.06, 0, s * 0.5, 0.32, oro, 0.42); hoja(cerr, s * 0.2, 0.2, -0.01, s * 1.1, 0.28, M(0xf6f5ec), 0.42); }
    malla(T, cil(0.03, 0.03, W * 0.96, 6), oro, 0, 0.52, 0).rotation.z = Math.PI / 2; for (const x of [-0.4, 0, 0.4]) malla(T, new THREE.OctahedronGeometry(0.085), gema(C.gema, 0.7), x, 0.6, 0).scale.y = 1.5;
  }
  // Lo que brilla adentro: solo se ve al abrirlo.
  const oroIn = grupo(cuerpo); monedas(oroIn, 130, r => { const x = (r() - 0.5) * 1.22, z = (r() - 0.5) * 0.68; return [x, ALTO - 0.14 + 0.13 * (1 - (x / 0.7) ** 2) * (1 - (z / 0.45) ** 2) + r() * 0.03, z]; });
  malla(oroIn, caja(W - 0.18, 0.1, D - 0.18), metal(0xd99a30), 0, ALTO - 0.19, 0);
  { const r = azar(3); for (let i = 0; i < 9; i++) malla(oroIn, new THREE.OctahedronGeometry(0.06 + r() * 0.035), gema([0xe0303a, 0x2f9fe0, 0x2fd07a][i % 3], 0.5), (r() - 0.5) * 1.1, ALTO - 0.02, (r() - 0.5) * 0.6).rotation.set(r() * 3, r() * 3, 0); }
  const luz = new THREE.PointLight(C.luz, 0, 4, 1.6); luz.position.set(0, ALTO + 0.1, 0); cuerpo.add(luz);
  vivos.push(t => { joya.rotation.y = Math.sin(t * 1.2) * 0.5; });
  // abrir: 0 cerrado, 1 abierto del todo.
  const abrir = a => { tapa.rotation.x = -a * 1.95; oroIn.visible = a > 0.001; luz.intensity = a * 3; };
  abrir(0);
  return { g, vivos, frente: 0.5, alta: 0.35, margen: 1.24, abrir, cerr, luz: C.luz, escala: 1 };
}

// ---------- Pedido de piezas
const piezas = new Map();
const HACER = { cofre, explorador: guerrero, monumento: reliquia, carreteras, invento: (c, k) => invento(k), monopolio: (c, k) => monopolio(k) };
export function pieza(tipo, civ, color = CIVS[civ].color) {
  const k = `${tipo}|${civ}|${color}`; let p = piezas.get(k);
  if (p) return p;
  p = (async () => {
    const o = await HACER[tipo](civ, color); for (const f of o.vivos) f(0);
    o.g.updateMatrixWorld(true); const b = new THREE.Box3(), q = new THREE.Box3();
    o.g.traverse(m => { if (m.isMesh && m.visible) b.union(q.setFromObject(m)); });
    o.caja = b; return o;
  })();
  piezas.set(k, p); p.catch(() => piezas.delete(k));
  return p;
}

// ---------- Renderizador compartido
const LADO = 512;
let r = null, esc, cam, sitio, contra, ocupado = false;
function motor() {
  // Si el navegador le cortó el dibujo, las fotos saldrían vacías: se empieza con otro.
  if (r && !ocupado && perdido(r)) { apagar(r); r = null; }
  if (r) return;
  anotar('tesoros', () => ocupado || atendiendo || vivosL.some(v => v.l.isConnected), () => { apagar(r); r = null; });
  r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.debug.checkShaderErrors = false; r.setPixelRatio(1); r.setSize(LADO, LADO, false);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1;
  esc = new THREE.Scene();
  const e = new THREE.Scene(); e.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ float y = normalize(p).y; gl_FragColor = vec4(mix(vec3(.16,.12,.09), mix(vec3(.62,.6,.6), vec3(.5,.62,.8), max(y,0.)), smoothstep(-.25,.15,y)), 1.); }' })));
  const luz = (c, f, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(f), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  luz(0xffe6bf, 12, -5, 6, 5, 4, 3); luz(0xffffff, 6, 3, 8, 2, 5, 2); luz(0xffd9a0, 5, 7, 2, -4, 3, 6); luz(0xbfdcff, 4, -7, 2, -4, 2, 6); luz(0xfff2dc, 1.5, 0, 1, 9, 9, 4);
  const pm = new THREE.PMREMGenerator(r); esc.environment = pm.fromScene(e, 0.03).texture; esc.environmentIntensity = 0.75; pm.dispose();
  const k = new THREE.DirectionalLight(0xffeacb, 3); k.position.set(-2.8, 5, 4); k.target.position.set(0, 1, 0); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -2.2, near: 0.5, far: 14 }); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.01;
  contra = new THREE.DirectionalLight(0xffd49a, 2); contra.position.set(4, 3, -4); esc.add(k, k.target, contra);
  cam = new THREE.PerspectiveCamera(24, 1, 0.1, 60); sitio = new THREE.Group(); esc.add(sitio);
}
function encuadrar(o, giro) {
  const b = o.caja, a = Math.max(b.max.x - b.min.x, (b.max.z - b.min.z) * 0.92), h = b.max.y - b.min.y, y = (b.max.y + b.min.y) / 2, sube = o.alta ?? 0.16;
  const d = Math.max(h * (1 + sube * 0.28), a * 0.98) / 2 / Math.tan((cam.fov * Math.PI) / 360) * (o.margen ?? 1.05) + a * 0.35;
  cam.aspect = 1; cam.clearViewOffset(); cam.position.set(0, y + d * Math.sin(sube), d * Math.cos(sube)); cam.lookAt(0, y, 0); cam.updateProjectionMatrix();
  sitio.rotation.y = giro;
}
function dibujar(o, t, giro) { motor(); sitio.clear(); sitio.add(o.g); for (const f of o.vivos) f(t); encuadrar(o, giro); r.render(esc, cam); }
const volcar = l => { const x = l.getContext('2d'); x.clearRect(0, 0, l.width, l.height); x.drawImage(r.domElement, 0, 0, l.width, l.height); };

// Prepara los materiales de una pieza antes de dibujarla, sin trabar la página.
async function listar(o) { motor(); if (o.con !== r) { o.con = r; o.lista = r.compileAsync(o.g, cam, esc); } await o.lista; await libre(); }

// Deja listo el dibujante de las fotos mientras la pantalla está quieta: crearlo traba un momento.
export function calentar() { motor(); r.render(esc, cam); }

// Retratos: cada pieza se dibuja una sola vez, de a una para no trabar la página.
const retratos = new Map(), cola = []; let atendiendo = false;
function libre() { return new Promise(si => { const q = () => (ocupado || document.querySelector('#ui.contando, #ui.llegando') ? setTimeout(q, 200) : si()); q(); }); }
// "sirve" dice si todavía hace falta: lo que ya no está a la vista se saltea.
export function retrato(tipo, civ, color = CIVS[civ].color, sirve = () => true) {
  const k = `${tipo}|${civ}|${color}`, hecho = retratos.get(k);
  if (hecho) return Promise.resolve(hecho);
  return new Promise((si, no) => { cola.push({ k, tipo, civ, color, sirve, si, no }); atender(); });
}
async function atender() {
  if (atendiendo) return; atendiendo = true;
  while (cola.length) {
    const p = cola.shift(); if (!p.sirve()) { p.si(null); continue; }
    try {
      if (!retratos.has(p.k)) {
        // Mientras algo se está moviendo en grande, las fotos esperan.
        await libre();
        const o = await pieza(p.tipo, p.civ, p.color); await listar(o);
        const c = document.createElement('canvas'); c.width = c.height = 320; dibujar(o, 0.6, o.frente); volcar(c); retratos.set(p.k, c);
      }
      p.si(retratos.get(p.k));
    } catch (err) { p.no(err); }
    // Una foto por vez y con aire entre medio, para que el mapa siga fluido.
    await new Promise(si => setTimeout(si, 220));
  }
  atendiendo = false;
}

// Lienzos: <canvas data-tesoro="tipo|civ"> muestra el retrato; con data-gira, la pieza viva que gira y se puede arrastrar.
let vivosL = [], cuadro = 0, ultimo = 0;
export function pintarTesoros(raiz, color) {
  for (const l of raiz.querySelectorAll('canvas[data-tesoro]')) {
    if (l.dataset.listo) continue;
    l.dataset.listo = 1; const [tipo, civ] = l.dataset.tesoro.split('|'), c = color || CIVS[civ].color, gira = l.dataset.gira !== undefined;
    l.width = l.height = gira ? LADO : 240;
    if (!gira) { retrato(tipo, civ, c, () => l.isConnected).then(q => { if (!q) return; l.getContext('2d').drawImage(q, 0, 0, l.width, l.height); l.classList.add('lista'); }, err => { console.error(err); l.classList.add('falla'); }); continue; }
    girar(l, tipo, civ, c);
  }
}
async function girar(l, tipo, civ, color) {
  const v = { l, giro: null, vel: 0, x: null };
  l.addEventListener('pointerdown', e => { v.x = e.clientX; l.setPointerCapture(e.pointerId); });
  l.addEventListener('pointermove', e => { if (v.x === null) return; v.giro += (e.clientX - v.x) * 0.012; v.x = e.clientX; });
  for (const n of ['pointerup', 'pointercancel']) l.addEventListener(n, () => { v.x = null; });
  try { v.o = await pieza(tipo, civ, color); } catch (err) { console.error(err); l.classList.add('falla'); return; }
  await listar(v.o); v.giro = v.o.frente; v.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches; l.classList.add('lista');
  vivosL.push(v); if (!cuadro) cuadro = requestAnimationFrame(vuelta);
}
function vuelta(ahora) {
  vivosL = vivosL.filter(v => v.l.isConnected);
  if (!vivosL.length) { cuadro = 0; return; }
  cuadro = requestAnimationFrame(vuelta);
  const d = ahora - ultimo; if (ocupado || d < 24) return; ultimo = ahora;
  for (const v of vivosL) { if (v.x === null && !v.quieto) v.giro += Math.min(d, 60) * 0.0006; dibujar(v.o, v.quieto ? 0.6 : ahora / 1000, v.giro); volcar(v.l); }
}

// Rayos finos que salen del centro, para el aura de los premios.
let tRayos = null;
function rayos() {
  if (tRayos) return tRayos;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const x = cv.getContext('2d'), d = x.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = (i - 127.5) / 127.5, v = (j - 127.5) / 127.5, r = Math.hypot(u, v), a = Math.atan2(v, u);
    const k = 0.5 + 0.3 * Math.sin(a * 12) + 0.2 * Math.sin(a * 7 + 1.3), f = Math.max(0, 1 - r) ** 1.3 * Math.min(1, r * 3);
    d.data.set([255, 255, 255, Math.max(0, k) ** 2 * f * 255], (j * N + i) * 4);
  }
  x.putImageData(d, 0, 0); return (tRayos = new THREE.CanvasTexture(cv));
}
// ---------- La apertura, a pantalla completa
const sua = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rebota = x => { if (x >= 1) return 1; const c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
// caja: el elemento donde se dibuja. suena(nombre, volumen). cuando: { abre, muestra }. Devuelve { saltar, salir, fin }.
// tipo 'nada': el cofre se abre sin una figura propia adentro (los de la tienda). luz: color de lo que sale.
// premios: ids de la tienda. Cada objeto sale del cofre y se queda donde la página le deja lugar: un elemento con data-h y su número. Ver "sitios".
export async function abrirCofre(marco, { tipo, civ, color = CIVS[civ].color, luz = null, premios = [], auras = [], suena = () => {}, cuando = {} }) {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, relic = tipo === 'monumento';
  const [c, o] = await Promise.all([pieza('cofre', civ, color), tipo === 'nada' ? { g: new THREE.Group(), vivos: [], frente: 0 } : pieza(tipo, civ, color)]);
  const obj3 = premios.length ? await import('./objetos3d.js') : null, objetos = obj3 ? await Promise.all(premios.map(id => obj3.objeto3d(id))) : [];
  await libre(); if (!marco.isConnected) { for (const x of objetos) x.quitar(); return null; } motor(); ocupado = true;
  const S = new THREE.Group(), figura = grupo(S), cof = grupo(S), lz = new THREE.Color(luz || (relic ? 0xffd45c : c.luz)); sitio.clear(); sitio.rotation.y = 0; sitio.add(S);
  cof.add(c.g); figura.add(o.g); c.g.position.set(0, 0, 0); c.cerr.userData.p = c.cerr.position.clone();
  // Columna de luz, resplandor, polvo y monedas que saltan.
  const lc = document.createElement('canvas'); lc.width = lc.height = 128; { const x = lc.getContext('2d'), d = x.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const v = j / 127, q = Math.abs(i / 63.5 - 1) / (0.5 + 0.5 * (1 - v)), a = Math.max(0, 1 - q * q) ** 1.6 * v ** 1.1; d.data.set([255, 255, 255, a * 255], (j * 128 + i) * 4); } x.putImageData(d, 0, 0); }
  const tl = new THREE.CanvasTexture(lc), col = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 3.8).translate(0, 1.9, 0), new THREE.MeshBasicMaterial({ map: tl, color: lz, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); col.position.set(0, 0.6, -0.3); S.add(col);
  const res = destello(S, lz, 5.5, 0, 0, 1.2, -0.7), chispa = destello(S, 0xffffff, 3, 0, 0, 0.8, 0.9);
  const N = relic ? 120 : 80, rr = azar(77), M = new THREE.Object3D(), mon = monedas(S, N, () => [0, -9, 0]), vuelo = Array.from({ length: N }, () => { const a = rr() * TAU, q = 0.5 + rr() * 1.3; return { x: Math.cos(a) * q, z: Math.sin(a) * q * 0.7 + 0.35, y: 3.4 + rr() * 2.6, d: rr() * 0.45, g: rr() * 9 }; }); mon.frustumCulled = false; mon.castShadow = false;
  const polvo = Array.from({ length: 14 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo(), color: 0xb9a588, transparent: true, opacity: 0, depthWrite: false })); s.userData.a = i / 14 * TAU; S.add(s); return s; });
  // Los premios van en un plano pegado a la cámara: así cada uno cae justo en el hueco que le toca en la página.
  const plano = grupo(S), P = objetos.map((x, i) => { const p = grupo(plano), inc = grupo(p), vu = grupo(inc); vu.add(x.g); inc.rotation.x = x.tilt; p.visible = false;
    // El aura va detrás del objeto, sin girar con él.
    const [tono, fuerza] = auras[i] || [0, 0], capa = (map, z) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: tono, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.z = z; p.add(s); return s; };
    return { x, p, vu, inc, h: null, i, k: 0, sale: 0, fue: 0, lugar: null, fuerza, aura: fuerza ? [capa(brillo(), -1.7), capa(rayos(), -1.6), capa(brillo(), -1.5)] : null }; });
  // Polvo de oro de lo que se convierte.
  const NG = 220, og = new Float32Array(NG * 3).fill(-99), vg = Array.from({ length: NG }, () => null), geoG = new THREE.BufferGeometry(); geoG.setAttribute('position', new THREE.BufferAttribute(og, 3));
  const granos = new THREE.Points(geoG, new THREE.PointsMaterial({ map: brillo(), color: 0xffd36b, size: 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); granos.frustumCulled = false; plano.add(granos); let sigG = 0, bajaCofre = 0, tA = 0, tUno = -9;
  const abreEn = calmo ? 0 : relic ? 1.75 : 1.4, sube = calmo ? 0 : abreEn + 0.25, listo = calmo ? 0.05 : sube + 0.95;
  for (const f of [...c.vivos, ...o.vivos]) f(0);
  const medir = () => { const w = marco.clientWidth || innerWidth, h = marco.clientHeight || innerHeight, p = Math.min(devicePixelRatio || 1, 1.75, 1900 / Math.max(w, h)); r.setPixelRatio(p); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  medir(); Object.assign(r.domElement.style, { width: '100%', height: '100%', display: 'block' });
  c.abrir(1); figura.visible = true; for (const q of P) q.p.visible = true; const mapas = () => { for (const q of P) if (q.p.visible && q.x.dibujar) q.x.dibujar(r, cam); }; cam.position.set(0, 2, 9); cam.lookAt(0, 1, 0); await r.compileAsync(esc, cam); cam.updateMatrixWorld(); mapas(); c.abrir(0); for (const q of P) q.p.visible = false;
  marco.prepend(r.domElement); addEventListener('resize', medir);
  let t0 = performance.now(), id = 0, sal = 0, ant = 0, giro = o.frente - 5.6, x0 = null, mano = 0, dada = false, abierta = false, fin; const hechos = new Set(), termino = new Promise(si => { fin = si; });
  const una = (k, t, f) => { if (!hechos.has(k) && ant >= t) { hechos.add(k); f(); } };
  const lz2 = r.domElement, baja = e => { x0 = e.clientX; }, mueve = e => { if (x0 === null || !dada) return; mano += (e.clientX - x0) * 0.01; x0 = e.clientX; }, suelta = () => { x0 = null; };
  marco.addEventListener('pointerdown', baja); marco.addEventListener('pointermove', mueve); addEventListener('pointerup', suelta);
  function limpiar() {
    cancelAnimationFrame(id); removeEventListener('resize', medir); marco.removeEventListener('pointerdown', baja); marco.removeEventListener('pointermove', mueve); removeEventListener('pointerup', suelta); lz2.remove();
    c.abrir(0); c.cerr.position.copy(c.cerr.userData.p); c.cerr.rotation.set(0, 0, 0); c.cerr.visible = true; sitio.clear();
    for (const q of P) { q.x.quitar(); if (q.aura) for (const s of q.aura) s.material.dispose(); } geoG.dispose(); granos.material.dispose();
    for (const m of [col, res, chispa, mon, ...polvo]) { if (m.geometry && !m.isSprite) m.geometry.dispose(); m.material.dispose(); } tl.dispose();
    r.setPixelRatio(1); r.setSize(LADO, LADO, false); ocupado = false; fin();
  }
  // Cada premio va hacia su hueco; si todavía no tiene, espera adentro del cofre.
  function moverPremios(t, dt, tg, an) {
    const D = cam.position.distanceTo(cof.position) - 2.1, mh = D * tg, caja = lz2.getBoundingClientRect(), suave = calmo ? 1 : 1 - Math.exp(-dt * 7);
    plano.position.copy(cam.position); plano.quaternion.copy(cam.quaternion);
    for (const q of P) {
      if (!q.h) continue;
      const b = q.h.getBoundingClientRect(), x = ((b.left + b.width / 2 - caja.left) / caja.width * 2 - 1) * mh * an, y = (1 - (b.top + b.height / 2 - caja.top) / caja.height * 2) * mh, gr = q.x.grande && q.h.matches('.unosolo > .hueco'), e = Math.min(Math.min(b.width, b.height) / caja.height * mh * 0.94 * (gr ? q.x.grande : 1), gr ? mh * an * b.width / caja.width * 0.8 : 1e9);
      if (!q.lugar) { q.lugar = { x: 0, y: -mh * 0.45, e: 0.02 }; if (q.x.nace && !calmo) suena('dados'); q.sale = t; q.p.visible = true; }
      const l = q.lugar; l.x += (x - l.x) * suave; l.y += (y - l.y) * suave; l.e += (e - l.e) * suave;
      const viejo = t - q.sale, vuelta = calmo ? 0 : Math.max(0, 1 - viejo / 0.9) ** 2 * 9;
      let e2 = l.e;
      if (q.k === 1) { const f = Math.min(1, (t - q.fue) / 0.55); e2 *= 1 - f * f; if (f >= 1) { q.x.quitar(); q.x = q.monton; q.vu.add(q.x.g); q.vu.parent.rotation.x = q.x.tilt; q.k = 2; q.fue = t; } }
      if (q.k === 2) e2 = l.e * Math.max(0.001, calmo ? 1 : rebota(Math.min(1, (t - q.fue) / 0.55)));
      q.p.position.set(l.x, l.y + (calmo ? 0 : Math.sin(t * 1.7 + q.i * 1.3) * l.e * 0.035), -D); q.p.scale.setScalar(Math.max(0.001, e2));
      q.vu.rotation.y = q.x.fijo && !q.k ? 0 : (q.x.vaiven ? (q.x.base || 0) + Math.sin(viejo * (q.x.base ? 0.5 : 0.9)) * 0.5 : viejo * 0.55 - 0.5) * (calmo ? 0 : 1) + vuelta + (q.k === 1 ? (t - q.fue) * 14 : 0);
      if (q.x.nace) { if (q.x.nace(viejo, t, calmo) && !q.k && t - tUno > 0.5) { tUno = t; suena(`uno:${premios[q.i].split(':')[1]}`); } } else for (const f of q.x.vivos) f(t);
      if (q.aura) {
        const nace = calmo ? 1 : sua(0.1, 0.8, viejo), late = calmo ? 1 : 1 + Math.sin(t * 2.1 + q.i) * 0.06, [halo, ray, nucleo] = q.aura;
        halo.scale.setScalar(4.7 * nace * late); halo.material.opacity = Math.min(1, 0.95 * q.fuerza) * nace;
        ray.scale.setScalar(4.6 * nace * (2 - late)); ray.material.opacity = Math.min(1, 0.9 * q.fuerza) * nace; ray.material.rotation = calmo ? 0 : t * 0.16 + q.i;
        nucleo.scale.setScalar(2.3 * nace * late); nucleo.material.opacity = 0.55 * q.fuerza * nace;
      }
    }
    for (let i = 0; i < NG; i++) {
      const v = vg[i]; if (!v) continue;
      v.t += dt; const f = v.t / v.dura;
      if (f >= 1) { vg[i] = null; og[i * 3 + 1] = -99; continue; }
      const u = f * f * (3 - 2 * f); for (let j = 0; j < 3; j++) og[i * 3 + j] = (v.a[j] + v.v[j] * Math.min(f * 2.2, 1)) * (1 - u) + v.b[j] * u;
    }
    geoG.attributes.position.needsUpdate = true;
  }
  function cuadroA() {
    if (!marco.isConnected) return limpiar();
    id = requestAnimationFrame(cuadroA);
    const ahora = performance.now(), t = ant = (ahora - t0) / 1000, dt = Math.min(0.05, Math.max(0, (ahora - tA) / 1000)); tA = ahora;
    // Caída y golpe.
    if (!calmo) { una('cae', 0.3, () => suena('impacto', 0.55)); una('tiembla', 0.5, () => suena('cofre-tiembla', 0.5)); }
    una('abre', Math.max(0, abreEn - 0.28), () => suena('cofre-abre', 0.75)); if (relic) una('relic', abreEn, () => suena('monumento', 0.7));
    const ca = calmo ? 1 : Math.min(1, t / 0.34), y = (1 - ca * ca) * 4.2, ap = calmo ? 0 : Math.max(0, 1 - Math.abs(t - 0.4) / 0.13) * 0.12, tm = calmo ? 0 : sua(0.55, abreEn - 0.1, t) * (t < abreEn ? 1 : 0);
    const abre = calmo ? 1 : rebota(Math.min(1, Math.max(0, (t - abreEn) / 0.5))), rend = tm * 0.05 * (0.5 + 0.5 * Math.sin(t * 34));
    const at = sua(sube, listo, t), le = calmo ? 1 : sua(abreEn - 0.15, listo - 0.25, t); cof.position.set(Math.sin(t * 71) * 0.022 * tm, y + Math.abs(Math.sin(t * 29)) * 0.05 * tm, -at * 0.55); cof.rotation.set(0, (1 - sua(0, 0.5, t)) * -0.5 * (calmo ? 0 : 1), Math.sin(t * 57) * 0.03 * tm); cof.scale.set(1 + ap, 1 - ap, 1 + ap);
    c.abrir(Math.max(rend, abre)); if (t >= abreEn && !abierta) { abierta = true; cuando.abre && cuando.abre(); }
    const q = Math.max(0, t - abreEn); if (q > 0 && !calmo) { c.cerr.position.set(c.cerr.userData.p.x + q * 0.9, c.cerr.userData.p.y + q * 2 - q * q * 5, c.cerr.userData.p.z + q * 2.2); c.cerr.rotation.set(q * 9, q * 4, q * 6); } c.cerr.visible = calmo ? false : q < 0.7;
    // Luz.
    const pl = sua(0, 0.3, q); col.material.opacity = pl * (0.7 - 0.3 * at) * (0.92 + 0.08 * Math.sin(t * 5)); col.scale.set(0.5 + pl * 0.5, pl || 0.01, 0.5 + pl * 0.5); res.material.opacity = tm * 0.12 + pl * (relic ? 0.6 : 0.42); chispa.material.opacity = calmo ? 0 : Math.max(0, 1 - Math.abs(q - 0.1) / 0.16) * 0.9;
    polvo.forEach(s => { const k = Math.max(0, t - 0.32) / 0.8; s.visible = !calmo && k > 0 && k < 1; s.position.set(Math.cos(s.userData.a) * (0.8 + k * 1.1), 0.1 + k * 0.25, Math.sin(s.userData.a) * (0.5 + k * 0.8)); s.scale.setScalar(0.5 + k * 1.1); s.material.opacity = 0.5 * (1 - k); });
    for (let i = 0; i < N; i++) { const v = vuelo[i], k = q - v.d; if (k > 0 && k < 2.2 && !calmo) { M.position.set(v.x * k * 1.25, 0.75 + v.y * k - 4.9 * k * k, v.z * k * 1.25); M.rotation.set(k * v.g, k * v.g * 0.7, 0); M.scale.setScalar(1.15 * (1 - sua(1.6, 2.2, k))); } else { M.position.set(0, -9, 0); M.scale.setScalar(0.001); } M.updateMatrix(); mon.setMatrixAt(i, M.matrix); } mon.instanceMatrix.needsUpdate = true;
    // Lo que sale: sube girando desde adentro.
    const e = calmo ? 1 : Math.min(1, Math.max(0, (t - sube) / 0.95)), ee = rebota(e); figura.visible = e > 0; figura.scale.setScalar(Math.max(0.001, (0.1 + 0.9 * Math.min(ee, sua(0, 0.85, e) * 1.06)) * (sal ? 1 - sua(0, 0.4, (ahora - sal) / 1000) * 0.85 : 1)));
    figura.position.set(0, 0.5 + 0.7 * sua(0, 0.75, e) + (dada && !calmo ? Math.sin(t * 1.5) * 0.03 : 0) - (sal ? sua(0, 0.4, (ahora - sal) / 1000) * 3.4 : 0), sua(0.45, 1, e) * 0.35);
    if (e >= 1 && !dada) { dada = true; cuando.muestra && cuando.muestra(); }
    giro = o.frente + (calmo ? 0 : (1 - sua(0, 1, e)) * -6.2 + (dada ? Math.sin((t - listo) * 0.55) * 0.5 : 0)) + mano; figura.rotation.y = giro;
    for (const f of c.vivos) f(t); if (figura.visible) for (const f of o.vivos) f(t);
    // Cámara: arranca cerca del cofre y se aleja para que entre todo. El texto ocupa la derecha, o el pie si la pantalla es angosta.
    const w = lz2.width, h = lz2.height, an = w / h, ladeado = an > 1.15 && tipo !== 'nada', alto = 1.95 + 1.85 * le, ancho = 2.1 + 0.4 * le, tg = Math.tan((cam.fov * Math.PI) / 360), uh = ladeado ? 0.93 : 0.6 + 0.2 * (1 - le), uw = ladeado ? 0.6 : 0.94;
    const dist = Math.max(alto / 2 / tg / uh, ancho / 2 / (tg * an) / uw) + 0.6, my = 0.55 + 1.14 * le, tr = calmo ? 0 : Math.max(0, 1 - Math.abs(t - 0.4) / 0.18) * 0.04; cam.position.set(Math.sin(t * 60) * tr, my + dist * (0.26 - le * 0.12), dist); cam.lookAt(0, my + Math.sin(t * 77) * tr, 0);
    cam.setViewOffset(w, h, ladeado ? w * 0.17 * le : 0, ladeado || tipo === 'nada' ? 0 : h * 0.17 * le, w, h);
    // Con los premios afuera el cofre se aparta y baja la luz, para que se vean ellos.
    if (P.length) { bajaCofre += ((dada ? 1 : 0) - bajaCofre) * (calmo ? 1 : 1 - Math.exp(-dt * 4)); cof.position.y -= bajaCofre * 6; cof.position.z -= bajaCofre * 0.8; col.material.opacity *= 1 - bajaCofre * 0.55; res.material.opacity *= 1 - bajaCofre * 0.5; cam.updateMatrixWorld(); moverPremios(t, dt, tg, an); }
    r.render(esc, cam); mapas();
    if (sal && ahora - sal > 420) limpiar();
  }
  id = requestAnimationFrame(cuadroA);
  return {
    get dada() { return dada; }, termino,
    // La página cambió: se busca de nuevo el hueco de cada premio.
    sitios() { for (const q of P) q.h = marco.querySelector(`[data-h="${q.i}"]`); },
    // Un premio se deshace en polvo que vuela hasta "hasta" (un elemento de la página).
    // En su lugar queda el montón de polvo que vale.
    async deshacer(i, hasta, vale) {
      const q = P[i]; if (!q || q.k || q.monton || !q.lugar) return;
      const b = hasta.getBoundingClientRect(); q.monton = await obj3.objeto3d(`polvo:${vale}`); if (sal || !marco.isConnected) { q.monton.quitar(); return; }
      q.k = 1; q.fue = ant; const caja = lz2.getBoundingClientRect(), tg = Math.tan((cam.fov * Math.PI) / 360), D = -q.p.position.z, mh = D * tg, an = caja.width / caja.height;
      const fin = [((b.left + b.width / 2 - caja.left) / caja.width * 2 - 1) * mh * an, (1 - (b.top + b.height / 2 - caja.top) / caja.height * 2) * mh, -D + 0.4];
      if (!calmo) for (let n = 0; n < 44; n++) { const a = Math.random() * TAU, s = Math.random() * q.lugar.e; vg[sigG] = { t: 0, dura: 0.8 + Math.random() * 0.6, a: [q.lugar.x + Math.cos(a) * s * 0.6, q.lugar.y + Math.sin(a) * s * 0.6, -D + 0.3], v: [Math.cos(a) * s * 1.3, Math.sin(a) * s * 1.3 + 0.12, 0.2], b: fin }; sigG = (sigG + 1) % NG; }
    },
    saltar() { if (!dada) t0 = Math.min(t0, performance.now() - (listo + 0.02) * 1000); },
    salir() { if (!sal) { sal = performance.now(); if (calmo) sal -= 420; } return termino; },
  };
}
