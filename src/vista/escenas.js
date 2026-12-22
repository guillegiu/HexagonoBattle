// Escenas animadas en 3D, una por imperio, para la carta de presentación y la de victoria.
// Siguen la composición de la ilustración de cada facción: el héroe grande a la izquierda, la capital a la derecha
// y su ejército marchando por el camino. Todo se mueve en bucle: telas, armas, tropas, clima y cámara.

import * as THREE from 'three';
import { CIVS } from '../juego/consts.js';
import { M, poner, caja, cil, cono, cupula, tejado, piramide } from './modelos.js';
import { en, talud, bola, torno, barra, suelto, fuego, luces, palmera, cipres, copa, bambu, secoArbol, lapida, obelisco, estela, techoChino, craneo, estaca, crearConstruccion } from './construcciones.js';
import { caminantes, crearCaminante } from './piezas.js';
import { tubo, placa, pluma, cuerno, calavera, caraOrco } from './marcos3d.js';
import { texturaLuz } from './victoria.js';

const TAU = Math.PI * 2;
const guardados = new Map();
const mat = (color, o) => { const k = color + JSON.stringify(o); if (!guardados.has(k)) guardados.set(k, M(color, o)); return guardados.get(k); };
const metal = color => mat(color, { metalness: 0.12, roughness: 0.4 });
const luz = (color, f = 1) => mat(color, { emissive: color, emissiveIntensity: f });
const doble = color => mat(color, { side: THREE.DoubleSide, flatShading: true, roughness: 0.8 });
const NEGRO = () => M(0x1a1512);
const azar = semilla => { let s = semilla; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

// ---------- Cosas que se mueven

// Tela que ondea. ancla 'arriba': cuelga (capas, estandartes); 'lado': flamea desde el mástil.
function tela(k, g, w, h, m, { ancla = 'arriba', fuerza = 0.12, vel = 3, abre = 1, x = 0, y = 0, z = 0, viento = 0 } = {}) {
  const nx = 9, ny = 9, geo = new THREE.PlaneGeometry(w, h, nx, ny).toNonIndexed(), p = geo.attributes.position, base = p.array.slice(), fase = x * 5 + w * 3;
  const o = poner(g, geo, m, x, y, z);
  k.vivos.push(t => {
    for (let i = 0; i < p.count; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1];
      const u = ancla === 'arriba' ? 0.5 - by / h : bx / w + 0.5, q = u * u * 0.4 + u * 0.6;
      const onda = Math.sin(t * vel + fase - u * 5 + (ancla === 'arriba' ? bx * 5 : by * 2)) * fuerza * q;
      if (ancla === 'arriba') p.setXYZ(i, bx * (1 + (abre - 1) * u) + viento * q * (0.85 + Math.sin(t * 1.3) * 0.15), by - h / 2 + Math.abs(viento) * q * 0.25, onda + Math.cos(bx * 14) * 0.035 * q);
      else p.setXYZ(i, bx + w / 2, by - u * u * h * 0.12 + Math.sin(t * vel * 0.7 + u * 3) * 0.05 * h * q, onda);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  });
  return o;
}
function estandarte(k, g, x, y, z, alto, c1, c2, emblema, punta) {
  const q = en(g, x, z, 0, 1, y);
  cil(q, 0.022, 0.028, alto, 6, M(0x6b4a2c)); barra(q, [-0.3, alto - 0.12, 0], [0.3, alto - 0.12, 0], 0.018, 0.018, M(0x6b4a2c), 6);
  tela(k, q, 0.52, 0.95, doble(c1), { y: alto - 0.13, z: 0.03, fuerza: 0.06, vel: 2.4 });
  for (const s of [-1, 1]) tela(k, q, 0.045, 0.95, doble(c2), { x: s * 0.235, y: alto - 0.13, z: 0.045, fuerza: 0.06, vel: 2.4 });
  const e = en(q, 0, 0.09, 0, 1, alto - 0.52); emblema(e);
  k.vivos.push(t => { e.position.z = 0.1 + Math.sin(t * 2.4 - 2) * 0.03; });
  if (punta) punta(en(q, 0, 0, 0, 1, alto)); else cono(q, 0.05, 0.16, 6, metal(0xf0c04a), 0, alto, 0);
}
let disco = null;
function texturaDisco() {
  if (disco) return disco;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(16, 16, 15, 10, 0.6, 0, 7); x.fill();
  return (disco = new THREE.CanvasTexture(c));
}
// Partículas que caen, suben o flotan dentro de una caja, y vuelven a empezar.
function particulas(k, g, n, color, tam, { sube = 0, deriva = 0.3, brillo = false, caja: [w, h, d] = [9, 4, 7], centro = [0.5, 0, -1] } = {}) {
  const r = azar(n * 7 + 3), geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), s = [];
  for (let i = 0; i < n; i++) s.push([r(), r(), r(), 0.6 + r() * 0.8]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color, size: tam, transparent: true, opacity: brillo ? 0.95 : 0.85, depthWrite: false, map: brillo ? texturaLuz() : texturaDisco(), toneMapped: false, blending: brillo ? THREE.AdditiveBlending : THREE.NormalBlending });
  const o = new THREE.Points(geo, m);
  o.frustumCulled = false;
  g.add(o);
  k.vivos.push(t => {
    s.forEach(([a, b, c, v], i) => {
      const y = (((b + sube * v * t * 0.1) % 1) + 1) % 1, x = (((a + deriva * v * t * 0.06) % 1) + 1) % 1;
      pos[i * 3] = centro[0] + (x - 0.5) * w + Math.sin(t * v + i) * 0.12;
      pos[i * 3 + 1] = centro[1] + y * h;
      pos[i * 3 + 2] = centro[2] + (c - 0.5) * d + Math.cos(t * 0.8 * v + i * 2) * 0.12;
    });
    geo.attributes.position.needsUpdate = true;
  });
}
function nube(k, g, x, y, z, s, color, vel = 0.12) {
  const q = en(g, x, z, 0, s, y), m = mat(color, { roughness: 1, emissive: color, emissiveIntensity: 0.25 });
  for (const [a, b, c, r] of [[-1.1, 0, 0, 0.55], [-0.4, 0.22, 0.1, 0.75], [0.4, 0.12, -0.1, 0.68], [1.1, -0.02, 0, 0.5], [0, -0.12, 0.2, 0.6]]) { const o = bola(q, r, m, a, b, c, 0.55); o.castShadow = o.receiveShadow = false; }
  k.vivos.push(t => { q.position.x = ((((x + t * vel + 14) % 28) + 28) % 28) - 14; });
}
function aves(k, g, n, color, y, z, vel = 0.5) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  for (let i = 0; i < n; i++) {
    const q = en(g, 0, 0), alas = [1, -1].map(s => { const a = en(q, 0, 0); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.05, 0, 0, -0.05, s * 0.2, 0.02, -0.03], 3)); geo.computeVertexNormals(); const o = new THREE.Mesh(geo, m); a.add(o); return [a, s]; });
    k.vivos.push(t => {
      const a = t * vel * 0.35 + i * 0.45 + (i % 2) * 2.6, r = 2.6 + (i % 3) * 0.5;
      q.position.set(1.8 + Math.cos(a) * r, y + Math.sin(a * 1.7 + i) * 0.35 + (i % 3) * 0.2, z + Math.sin(a) * r * 0.6);
      q.rotation.y = -a;
      for (const [w, s] of alas) w.rotation.z = s * Math.sin(t * 9 + i) * 0.6;
    });
  }
}
function humareda(k, g, x, y, z, color, alto = 2.4, s = 1, n = 7) {
  const m = mat(color, { transparent: true, opacity: 0.5, depthWrite: false });
  for (let i = 0; i < n; i++) {
    const b = bola(g, 0.3 * s, m, x, y, z); b.castShadow = b.receiveShadow = false;
    k.vivos.push(t => { const u = (t * 0.12 + i / n) % 1; b.position.set(x + u * u * 1.1 + Math.sin(u * 6 + i) * 0.1, y + u * alto, z); b.scale.setScalar((0.3 + u * 1.5) * Math.min(1, (1 - u) * 4)); b.rotation.z = t * 0.2 + i; });
  }
}
function hoguera(k, g, x, y, z, s = 1, c1 = 0xe85510, c2 = 0xf0a01c) { const q = en(g, x, z, 0, s * 6, y); fuego(k, q, 0, 0, 0, 0.03, c1, c2); for (let i = 0; i < 5; i++) barra(q, [Math.cos(i * 1.257) * 0.04, 0, Math.sin(i * 1.257) * 0.04], [0, 0.025, 0], 0.007, 0.006, M(0x3a2416)); }
function rio(k, g, puntos, ancho, color) {
  const c = new THREE.CatmullRomCurve3(puntos.map(p => new THREE.Vector3(p[0], 0, p[1]))), n = 40, pos = [], pt = [];
  for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n); pt.push([p.x - t.z * ancho, p.z + t.x * ancho, p.x + t.z * ancho, p.z - t.x * ancho]); }
  for (let i = 0; i < n; i++) { const [a, b, d, e] = pt[i], [f, h, j, l] = pt[i + 1]; pos.push(a, 0.03, b, f, 0.03, h, d, 0.03, e, d, 0.03, e, f, 0.03, h, j, 0.03, l); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  const o = poner(g, geo, mat(color, { side: THREE.DoubleSide, roughness: 0.2, metalness: 0.1 })); o.castShadow = false;
  // Reflejos que corren con la corriente.
  const m = mat(0xffffff, { transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 16; i++) { const b = caja(g, 0.3, 0.004, 0.028, m); b.castShadow = false; k.vivos.push(t => { const u = (t * 0.025 + i / 16) % 1, p = c.getPointAt(u), q = c.getTangentAt(u), l = Math.sin(i * 5) * ancho * 0.6; b.position.set(p.x - q.z * l, 0.045, p.z + q.x * l); b.rotation.y = -Math.atan2(q.z, q.x); b.scale.x = Math.sin(u * Math.PI); }); }
  return c;
}

// ---------- Terreno

function piso(g, colores, { sube = 0.5, camino, color2 } = {}) {
  const geo = new THREE.PlaneGeometry(44, 34, 60, 46).rotateX(-Math.PI / 2).toNonIndexed(), p = geo.attributes.position, col = [], c = new THREE.Color(), tierra = new THREE.Color(color2), pts = camino.getSpacedPoints(60);
  const alto = (x, z) => { const lejos = Math.max(0, Math.hypot(x * 0.7, z + 2) - 6.5); return (Math.sin(x * 0.9 + z * 0.4) + Math.cos(z * 1.1 - x * 0.3)) * 0.04 * Math.min(4, 1 + lejos * sube) + lejos * 0.03 * sube - 0.03; };
  const r = azar(77);
  for (let i = 0; i < p.count; i += 3) {
    let cx = 0, cz = 0;
    for (let j = i; j < i + 3; j++) { const x = p.getX(j), z = p.getZ(j) - 5; p.setXYZ(j, x, alto(x, z), z); cx += x / 3; cz += z / 3; }
    const d = Math.min(...pts.map(q => Math.hypot(q.x - cx, q.z - cz)));
    c.set(colores[Math.floor(r() * colores.length)]); if (d < 0.75) c.lerp(tierra, d < 0.5 ? 0.9 : 0.5);
    for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 })); o.receiveShadow = true; g.add(o);
}
function montes(g, color, nieve, n = 9, z = -17, h = 4.5) {
  const r = azar(n * 31 + 5);
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 3.4 + r() * 1.5, a = h * (0.6 + r() * 0.6), q = en(g, x, z - r() * 3, r() * 3); cono(q, a * 0.85, a, 6, M(color), 0, -0.3, 0); if (nieve) cono(q, a * 0.285, a * 0.336, 6, M(nieve), 0, -0.3 + a * 0.672, 0); }
}
const plantar = (g, lista, fn) => lista.forEach(([x, z, s = 1], i) => fn(en(g, x, z, i * 1.7, s * 7), i));

// ---------- Tropa que marcha

// Un soldado mirando a +x, de 1 de alto. Las piernas llevan userData.paso para balancearse.
function soldado(f) {
  const g = new THREE.Group(), piel = M(f.piel), ropa = M(f.ropa), arm = f.metal ? metal(f.metal) : ropa;
  for (const s of [1, -1]) { const p = poner(g, new THREE.BoxGeometry(0.1, 0.42, 0.11).translate(0, -0.21, 0), M(f.pierna || f.piel), 0, 0.42, s * 0.075); p.userData.paso = s; }
  talud(g, 0.17, 0.3, 0.19, 0.34, 0.36, arm, 0, 0.42, 0); caja(g, 0.2, 0.14, 0.32, ropa, 0, 0.33, 0);
  bola(g, 0.11, piel, 0.01, 0.89, 0);
  for (const s of [1, -1]) barra(g, [0, 0.73, s * 0.2], [0.13, 0.52, s * 0.21], 0.05, 0.04, piel, 5);
  if (f.casco) { cupula(g, 0.13, metal(f.casco), 0, 0.89, 0, 1.05); if (f.cresta) caja(g, 0.22, 0.09, 0.04, M(f.cresta), -0.01, 0.99, 0); if (f.punta) cono(g, 0.04, 0.16, 5, metal(f.casco), 0, 1, 0); }
  if (f.pano) { cupula(g, 0.135, M(f.pano), 0, 0.88, 0, 0.9); caja(g, 0.05, 0.16, 0.2, M(f.pano), -0.1, 0.74, 0); }
  if (f.plumas) for (let i = -2; i <= 2; i++) { const p = cono(g, 0.04, 0.26, 4, M(i % 2 ? f.plumas : 0xd8482e), -0.02, 0.95, i * 0.05); p.rotation.x = i * 0.3; }
  if (f.cuernos) for (const s of [1, -1]) barra(g, [0, 0.95, s * 0.1], [0, 1.09, s * 0.2], 0.035, 0.005, M(0xf0e2bc), 5);
  if (f.capa) { const c = talud(g, 0.03, 0.4, 0.03, 0.28, 0.6, M(f.capa), -0.13, 0.2, 0); c.rotation.z = -0.15; }
  if (f.lanza !== 0) { barra(g, [0.14, 0.1, 0.22], [0.14, 1.4, 0.22], 0.017, 0.015, M(0x6b4a2c), 5); cono(g, 0.04, 0.17, 4, metal(0xdfe5ea), 0.14, 1.39, 0.22); }
  if (f.escudo) { const e = f.redondo ? poner(g, new THREE.CylinderGeometry(0.2, 0.2, 0.04, 10).rotateZ(Math.PI / 2), M(f.escudo), 0.17, 0.6, -0.2) : caja(g, 0.04, 0.46, 0.28, M(f.escudo), 0.17, 0.36, -0.18); bola(g, 0.05, metal(0xf0c04a), 0.2, e.position.y, e.position.z); }
  return g;
}
function marcha(k, g, ficha, camino, { filas = 11, columnas = 3, talla = 0.5, vel = 0.32, sep = 0.52 } = {}) {
  const modelo = soldado(ficha), n = filas * columnas, largo = camino.getLength(), partes = [];
  modelo.updateMatrixWorld(true);
  modelo.traverse(o => { if (o.isMesh) { const i = new THREE.InstancedMesh(o.geometry, o.material, n); i.castShadow = true; i.receiveShadow = true; i.frustumCulled = false; g.add(i); partes.push([i, o.matrixWorld.clone(), o.userData.paso || 0]); } });
  const base = new THREE.Matrix4(), r = new THREE.Matrix4(), f = new THREE.Matrix4(), pos = new THREE.Vector3(), rot = new THREE.Quaternion(), esc = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), total = Math.max(filas * sep, largo);
  k.vivos.push(t => {
    for (let i = 0; i < n; i++) {
      const fila = Math.floor(i / columnas), col = (i % columnas) - (columnas - 1) / 2;
      const s = (t * vel + (fila * total) / filas) % total, u = Math.min(1, s / largo), p = camino.getPointAt(u), d = camino.getTangentAt(u), paso = t * 6.5 + fila * 0.9;
      const e = talla * Math.min(1, u * 14, (1 - u) * 14);
      pos.set(p.x - d.z * col * 0.33, 0.02 + Math.abs(Math.sin(paso)) * 0.03 * talla, p.z + d.x * col * 0.33);
      rot.setFromAxisAngle(Y, -Math.atan2(d.z, d.x)); esc.setScalar(Math.max(0.001, e));
      base.compose(pos, rot, esc);
      for (const [m, propia, pie] of partes) { f.multiplyMatrices(base, propia); if (pie) f.multiply(r.makeRotationZ(Math.sin(paso) * pie * 0.5)); m.setMatrixAt(i, f); }
    }
    for (const [m] of partes) m.instanceMatrix.needsUpdate = true;
  });
}
// Alguno de los caminantes de la partida (elefante, caballo, carro...), agrandado, por el mismo camino.
function compania(k, g, civ, id, camino, fase, talla, lado = 0.95, vel = 0.32) {
  const c = crearCaminante(caminantes(civ).find(x => x.id === id), M(CIVS[civ].color)); c.g.scale.setScalar(talla); g.add(c.g);
  const largo = camino.getLength();
  k.vivos.push(t => { const u = (t * vel / largo + fase) % 1, p = camino.getPointAt(u), d = camino.getTangentAt(u); c.g.position.set(p.x - d.z * lado, 0.02, p.z + d.x * lado); c.g.rotation.y = -Math.atan2(d.z, d.x); c.g.scale.setScalar(Math.max(0.001, talla * Math.min(1, u * 12, (1 - u) * 12))); c.andar(t * 0.7, 1); });
}

// ---------- Héroe

// Cuerpo de 2 de alto con las articulaciones sueltas: torso (respira), cabeza (mira) y brazos.
function heroe(k, g, { piel, ropa, armadura, borde, bota = 0x4a3020, ancho = 1, falda }) {
  const h = en(g, -1.18, 1.45, 0.3, 1.18, -0.3), P = M(piel), A = armadura, B = borde;
  for (const s of [1, -1]) {
    barra(h, [s * 0.13, 0.98, 0], [s * 0.19, 0.52, 0.03], 0.135, 0.1, M(ropa), 8); barra(h, [s * 0.19, 0.52, 0.03], [s * 0.21, 0.1, 0], 0.1, 0.075, M(bota), 8);
    caja(h, 0.16, 0.12, 0.32, M(bota), s * 0.22, 0, 0.06); bola(h, 0.095, B, s * 0.19, 0.53, 0.08, 1.1); talud(h, 0.14, 0.05, 0.17, 0.06, 0.32, A, s * 0.205, 0.14, 0.09);
  }
  const torso = en(h, 0, 0, 0, 1, 0.95);
  const c = talud(torso, 0.4 * ancho, 0.27, 0.62 * ancho, 0.36, 0.5, A, 0, 0.06, 0);
  talud(torso, 0.62 * ancho, 0.36, 0.3, 0.22, 0.09, A, 0, 0.56, 0);
  for (const s of [1, -1]) { const p = bola(torso, 0.15 * ancho, A, s * 0.135 * ancho, 0.42, 0.12, 0.85); p.scale.z = 0.65; }
  caja(torso, 0.44 * ancho, 0.1, 0.32, M(0x5a3a22), 0, 0.0, 0); caja(torso, 0.13, 0.13, 0.05, B, 0, -0.015, 0.16);
  cil(torso, 0.085, 0.1, 0.13, 8, P, 0, 0.6, 0);
  if (falda) for (let i = -3; i <= 3; i++) { const f = talud(torso, 0.13, 0.03, 0.1, 0.03, 0.36, M(i % 2 ? falda[0] : falda[1]), i * 0.082, -0.34, 0.17 - Math.abs(i) * 0.022); f.rotation.x = -0.12; f.rotation.y = i * 0.18; k.vivos.push(t => { f.rotation.x = -0.12 + Math.sin(t * 2.4 + i) * 0.04; }); }
  const cabeza = en(torso, 0, 0.02, 0, 1, 0.85);
  k.vivos.push(t => { torso.scale.y = 1 + Math.sin(t * 1.9) * 0.012; torso.rotation.y = Math.sin(t * 0.6) * 0.045; cabeza.rotation.y = 0.12 + Math.sin(t * 0.45) * 0.2; cabeza.rotation.x = Math.sin(t * 0.8) * 0.035; });
  // Brazo: hombro, codo y mano relativos al hombro. Devuelve el grupo y el punto de la mano.
  const brazo = (s, codo, mano, manga = A, antebrazo = P) => {
    const b = en(torso, s * 0.36 * ancho, 0, 0, 1, 0.5);
    barra(b, [0, 0, 0], codo, 0.105, 0.085, manga, 8); barra(b, codo, mano, 0.085, 0.062, antebrazo, 8); bola(b, 0.09, manga, ...codo); bola(b, 0.082, P, ...mano);
    const m = new THREE.Vector3(...mano).sub(new THREE.Vector3(...codo)).normalize(), a = new THREE.Vector3(...mano).addScaledVector(m, -0.11); barra(b, a.clone().addScaledVector(m, -0.13).toArray(), a.toArray(), 0.09, 0.08, B, 8);
    return b;
  };
  const hombrera = (b, r = 0.17, m = B) => { const o = bola(b, r, m, 0, 0.05, 0, 0.75); return o; };
  const capa = (color, viento = -0.35, largo = 1.42) => { tela(k, torso, 0.62 * ancho, largo, doble(color), { y: 0.6, z: -0.2, fuerza: 0.16, vel: 2.6, abre: 1.8, viento }); };
  return { h, torso, cabeza, brazo, hombrera, capa, pecho: c };
}
// Cara humana: cráneo, mandíbula, ojos, cejas, nariz, boca y, si lleva, barba.
function cara(k, g, piel, { ojo = 0x3a2412, ceja = 0x2a1a10, barba, maquillaje, larga = 1 } = {}) {
  const P = M(piel), c = poner(g, new THREE.IcosahedronGeometry(0.17, 2), P, 0, 0.05, 0); c.scale.set(0.9, 1.08 * larga, 0.98);
  talud(g, 0.17, 0.16, 0.27, 0.24, 0.13, P, 0, -0.13 * larga, 0.03);
  const parpados = [];
  for (const s of [1, -1]) {
    const o = bola(g, 0.034, M(0xfffaf0), s * 0.062, 0.055, 0.138, 0.72); o.scale.z = 0.5; bola(g, 0.017, M(ojo), s * 0.06, 0.054, 0.156);
    const p = caja(g, 0.075, 0.034, 0.03, P, s * 0.062, 0.062, 0.142); parpados.push(p);
    barra(g, [s * 0.022, 0.092, 0.162], [s * 0.105, 0.115, 0.125], 0.015, 0.011, M(ceja), 5);
    if (maquillaje) barra(g, [s * 0.09, 0.055, 0.148], [s * 0.15, 0.05, 0.095], 0.01, 0.006, M(maquillaje), 4);
    const q = bola(g, 0.04, P, s * 0.155, 0.03, -0.01, 1.2); q.scale.x = 0.5;
  }
  k.vivos.push(t => { const cerrado = t % 3.7 < 0.13; for (const p of parpados) p.visible = cerrado; });
  barra(g, [0, 0.07, 0.158], [0, -0.01, 0.196], 0.018, 0.03, P, 5); caja(g, 0.085, 0.017, 0.02, M(0x9a4a3a), 0, -0.068, 0.146);
  if (barba) { const b = talud(g, 0.12, 0.1, 0.27, 0.17, 0.2, M(barba), 0, -0.27, 0.075); b.rotation.x = 0.08; for (const s of [1, -1]) { barra(g, [0, -0.045, 0.175], [s * 0.09, -0.065, 0.14], 0.021, 0.012, M(barba), 5); barra(g, [s * 0.145, 0.05, 0.03], [s * 0.13, -0.12, 0.08], 0.035, 0.04, M(barba), 5); } }
}
// Hoja de arma: silueta sobre un eje vertical con la empuñadura en el origen.
const hoja = (g, pts, m = metal(0xdfe6ec), prof = 0.022) => placa(g, pts, prof, m, 0, 0, -prof / 2);
function espada(g, largo = 1, pts, guarda = metal(0xf0c04a), puno = M(0x5a3420)) {
  hoja(g, pts || [[-0.045, 0.1], [-0.05, largo * 0.85], [0, largo], [0.05, largo * 0.85], [0.045, 0.1]]);
  caja(g, 0.28, 0.055, 0.075, guarda, 0, 0.07, 0); barra(g, [0, -0.14, 0], [0, 0.08, 0], 0.028, 0.028, puno, 6); bola(g, 0.045, guarda, 0, -0.16, 0);
}
// Cuelga algo de la mano, girado, sin que la escala de la mano importe.
const enMano = (b, p, rx, ry, rz) => { const q = en(b, p[0], p[2], 0, 1, p[1]); q.rotation.set(rx, ry, rz); return q; };
const mece = (k, b, eje, base, amp, vel, fase = 0) => k.vivos.push(t => { b.rotation[eje] = base + Math.sin(t * vel + fase) * amp; });

// ---------- Capital: la ciudad de la partida, agrandada, sobre una loma

function capital(k, g, civ, x, z, s, loma) {
  cil(g, s * 0.4, s * 0.52, 0.32, 12, M(loma), x, -0.05, z);
  const c = crearConstruccion(civ, 2, CIVS[civ].color); c.scale.setScalar(s); c.position.set(x, 0.26, z); c.rotation.y = -0.25; g.add(c);
  k.vivos.push(t => c.userData.animar(t));
}
const loma = (g, c1, c2) => { const o = bola(g, 1.5, M(c1), -1.35, -0.74, 1.4, 0.42); o.scale.x = 1.25; for (const [x, z, r] of [[-2.9, 2.3, 0.3], [-0.45, 2.15, 0.22], [-0.2, 1.7, 0.14], [-2.7, 1.1, 0.24]]) bola(g, r, M(c2), x, -0.05, z, 0.7).rotation.set(r * 9, r * 20, 0); };
const curva = pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])));
const RUTA = () => curva([[2.3, -3.6], [1.5, -2.5], [0.4, -1.5], [0.6, -0.3], [1.7, 0.7], [3.2, 1.6], [5.2, 2.4]]);

// ---------- Las ocho escenas

const ESCENAS = {
  egipto: {
    cielo: ['#3f93cf', '#a9d8ea', '#ffe6ad'], niebla: 0xf6deb0, sol: [0xffe2a8, 3], astro: ['#fff2b8', -3.5, 5.2],
    arma(k, g) {
      const ruta = RUTA(); piso(g, [0xe6c47c, 0xdfba6e, 0xecce8c], { camino: ruta, color2: 0xf4e0ac }); loma(g, 0xd2a85c, 0xb98d4c);
      for (const [x, z, s] of [[-1.2, -14, 5.4], [3.9, -16, 6.6], [7.8, -13, 3.6]]) { const q = en(g, x, z, 0.5); for (let i = 0; i < 7; i++) talud(q, s * (1 - i / 7.6), s * (1 - i / 7.6), s * (1 - (i + 0.8) / 7.6), s * (1 - (i + 0.8) / 7.6), s * 0.092, M(i % 2 ? 0xe8c784 : 0xdcb970), 0, i * s * 0.09, 0); piramide(q, s * 0.09, s * 0.09, metal(0xffd76a), 0, s * 0.63, 0); }
      capital(k, g, 'egipto', 2.9, -5, 6, 0xd9b468);
      const r = rio(k, g, [[-9, -6], [-4.5, -5.5], [-1.6, -4.2], [-1.9, -1.8], [-5, -0.2], [-9, 1]], 0.75, 0x3fa8c8);
      for (const f of [0.2, 0.62]) { const b = en(g, 0, 0); tubo(b, [[-0.5, 0.26, 0], [-0.25, 0.08, 0], [0.25, 0.08, 0], [0.5, 0.3, 0]], u => 0.04 + Math.sin(u * Math.PI) * 0.09, M(0x9a6a3a), { n: 14 }); cil(b, 0.018, 0.018, 0.95, 5, M(0x6b4a2c), 0, 0.12, 0); tela(k, b, 0.55, 0.6, doble(0xfff4dc), { y: 1.02, z: 0.03, fuerza: 0.05 }); k.vivos.push(t => { const u = (t * 0.012 + f) % 1, p = r.getPointAt(u), d = r.getTangentAt(u); b.position.set(p.x, 0.05 + Math.sin(t * 2 + f * 9) * 0.02, p.z); b.rotation.y = -Math.atan2(d.z, d.x); }); }
      plantar(g, [[-3.4, -3.6, 1.1], [-0.4, -3.4, 0.9], [-4.4, -1.7, 1.2], [4.9, -1.6, 1.1], [5.6, -2.8, 1.3], [-0.6, -5.6, 1], [5, 0.5, 0.9]], q => palmera(q, 0, 0, 0.15)); for (const [x, z] of [[1.3, -3.3], [3.5, -2.6]]) obelisco(en(g, x, z, 0, 5.5), 0, 0, 0.26);
      // Esfinge.
      const e = en(g, 4.5, -0.75, -0.7, 0.85), a = M(0xe2bd74); caja(e, 0.7, 0.42, 1.5, a, 0, 0.1, -0.3); caja(e, 0.95, 0.12, 2.2, M(0xcfa860), 0, 0, 0); for (const s of [1, -1]) caja(e, 0.2, 0.2, 0.9, a, s * 0.24, 0.12, 0.7); talud(e, 0.6, 0.4, 0.42, 0.3, 0.45, a, 0, 0.45, 0.3); talud(e, 0.72, 0.24, 0.4, 0.2, 0.5, M(0x2f86c0), 0, 0.72, 0.3); caja(e, 0.3, 0.36, 0.26, a, 0, 0.84, 0.42); caja(e, 0.08, 0.16, 0.06, M(0xcfa860), 0, 0.7, 0.55);
      marcha(k, g, { piel: 0xa8703c, ropa: 0xf6efdc, pano: 0x2f9ab0, escudo: 0xe0b040 }, ruta); compania(k, g, 'egipto', 'montura', ruta, 0.35, 5.5);
      const h = heroe(k, g, { piel: 0xb07842, ropa: 0xf2e6c8, armadura: metal(0xe9b440), borde: metal(0x2fa8b0), bota: 0xc99a4a, falda: [0xf6efdc, 0x2f9ab0] });
      cara(k, h.cabeza, 0xb07842, { maquillaje: 0x111111 });
      const c = h.cabeza; caja(c, 0.05, 0.17, 0.05, metal(0xe9b440), 0, -0.3, 0.13);
      for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const b = talud(c, 0.1, 0.13, 0.1, 0.13, 0.062, i % 2 ? M(0x2a8fb0) : metal(0xf0c04a), s * (0.2 + (i < 4 ? i * 0.009 : 0.03 - (i - 4) * 0.02)), 0.1 - i * 0.062, 0.02 + i * 0.014); b.rotation.z = s * 0.06; }
      for (let i = 0; i < 5; i++) cil(c, 0.215 - i * i * 0.006, 0.222 - i * i * 0.004, 0.045, 12, i % 2 ? M(0x2a8fb0) : metal(0xf0c04a), 0, 0.12 + i * 0.03, -0.02);
      torno(c, [[0.17, 0], [0.2, 0.16], [0.24, 0.26], [0.2, 0.27], [0.15, 0.16], [0.13, 0.36], [0.08, 0.48], [0.001, 0.52]], M(0xf6efdc), 0, 0.24, -0.02, 14); tubo(c, [[0, 0.17, 0.2], [0, 0.26, 0.25], [0, 0.32, 0.2], [0, 0.38, 0.24]], 0.02, metal(0xf0c04a), { n: 12, seg: 6 });
      for (let i = 0; i < 9; i++) for (let f = 0; f < 3; f++) bola(h.torso, 0.035, [M(0x2a8fb0), metal(0xf0c04a), M(0xc2452e)][f], Math.sin((i - 4) * 0.3) * (0.25 + f * 0.045), 0.6 - f * 0.055 - Math.cos((i - 4) * 0.3) * 0.06, 0.12 + Math.cos((i - 4) * 0.3) * (0.07 + f * 0.018));
      h.capa(0x1f8a9a);
      const d = h.brazo(-1, [-0.22, -0.24, 0.05], [-0.34, 0.06, 0.28], M(0xb07842)); h.hombrera(d); const w = enMano(d, [-0.34, 0.06, 0.28], 0.1, -0.35, 0.3); espada(w, 1, [[-0.035, 0.08], [-0.035, 0.42], [-0.16, 0.62], [-0.13, 0.9], [0.03, 1.08], [0.02, 0.98], [-0.05, 0.86], [-0.05, 0.66], [0.05, 0.46], [0.035, 0.08]]); mece(k, d, 'x', -0.05, 0.12, 0.9);
      const i = h.brazo(1, [0.16, -0.26, 0.08], [0.02, -0.18, 0.36], M(0xb07842)); h.hombrera(i); const y = enMano(i, [0.02, -0.18, 0.36], 0, 0, -0.25); tubo(y, [[0, -0.5, 0], [0, 0.45, 0], [0.02, 0.62, 0], [0.13, 0.66, 0], [0.16, 0.54, 0]], 0.025, metal(0xf0c04a), { n: 26, seg: 7 }); for (let j = 0; j < 6; j++) cil(y, 0.031, 0.031, 0.06, 8, M(0x2a8fb0), 0, -0.4 + j * 0.15, 0);
      const ojo = q => { poner(q, new THREE.CylinderGeometry(0.13, 0.13, 0.03, 16).rotateX(Math.PI / 2), metal(0xf0c04a)); for (const s of [1, -1]) for (let j = 0; j < 4; j++) pluma(q, 0.2 - j * 0.02, 0.06, M(0xffe2a0), 0, 0, 0, s * (1.1 + j * 0.28)); };
      estandarte(k, g, -2.35, -0.1, 0.1, 2.9, 0x1f8a9a, 0xf0c04a, ojo); estandarte(k, g, 0.25, 0, -0.9, 2.1, 0x1f8a9a, 0xf0c04a, ojo);
      nube(k, g, -4, 5.6, -12, 1, 0xffffff); nube(k, g, 6, 6.4, -14, 1.2, 0xffffff, 0.09); aves(k, g, 6, 0xfff8e8, 3.4, -5); particulas(k, g, 60, 0xffe9b0, 0.035, { sube: 0.1, deriva: 1.2 });
    },
  },
  roma: {
    cielo: ['#2f7fd0', '#8cc8f0', '#e8f4ff'], niebla: 0xd4e8f4, sol: [0xfff2d8, 3], astro: ['#fffbe0', -4, 5.6],
    arma(k, g) {
      const ruta = RUTA(); piso(g, [0x7fb04a, 0x74a542, 0x8cbb54], { camino: ruta, color2: 0xd8c8a4 }); loma(g, 0x6a9a3e, 0x9a9488); montes(g, 0x6f9a7a, 0xffffff, 9, -19, 4.6);
      capital(k, g, 'roma', 2.9, -5, 6, 0x9ab060); const p = M(0xeadfc6), s2 = M(0x6a5a48);
      // Coliseo y acueducto.
      const c = en(g, 6.4, -8.5, 0, 1); for (let f = 0; f < 3; f++) for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; if (f === 2 && i % 22 < 6) continue; const q = en(c, Math.sin(a) * 2, Math.cos(a) * 1.6, a, 1, f * 0.72); caja(q, 0.54, 0.7, 0.3, p); caja(q, 0.28, 0.42, 0.06, s2, 0, 0.06, 0.14); poner(q, new THREE.CylinderGeometry(0.14, 0.14, 0.06, 10).rotateX(Math.PI / 2), s2, 0, 0.48, 0.14); caja(q, 0.62, 0.06, 0.38, M(0xd8caa8), 0, 0.68, 0); }
      for (let i = 0; i < 15; i++) { const q = en(g, -11 + i * 0.92, -10.5, 0.04); caja(q, 0.22, 2.2, 0.4, p); caja(q, 0.95, 0.4, 0.4, p, 0.46, 2.1, 0); for (const m of [1, -1]) { const b = caja(q, 0.36, 0.13, 0.4, p, 0.46 + m * 0.24, 1.95, 0); b.rotation.z = -m * 0.7; } }
      plantar(g, [[-3.6, -4, 1.4], [-3, -4.3, 1.1], [-2.3, -5.2, 1.5], [0.2, -5.2, 1.5], [-0.5, -4.2, 1.1], [4.9, -2, 1.4], [5.5, -2.7, 1.7], [4.8, 0, 1.1], [-5, -3, 1.6]], q => cipres(q, 0, 0, 0.17));
      marcha(k, g, { piel: 0xe0b48a, ropa: 0xb3261e, metal: 0xc4c9d0, casco: 0xd0d5dc, cresta: 0xc8362e, escudo: 0xb3261e, capa: 0x9a1f18 }, ruta, { filas: 12 }); compania(k, g, 'roma', 'montura', ruta, 0.4, 5.5);
      const h = heroe(k, g, { piel: 0xe0b48a, ropa: 0xe0b48a, armadura: metal(0xe8b84a), borde: metal(0xffd877), bota: 0x7a4a2a, falda: [0xb3261e, 0x8a5a2e] }), b = h.cabeza;
      cara(k, b, 0xe0b48a, { ojo: 0x3a5a7a, ceja: 0x4a3020 });
      cupula(b, 0.205, metal(0xe8b84a), 0, 0.08, -0.01, 1.05); cil(b, 0.21, 0.215, 0.05, 14, metal(0xffd877), 0, 0.075, -0.01); for (const s of [1, -1]) placa(b, [[0, 0.06], [0.02, -0.14], [-0.05, -0.17], [-0.085, 0.06]], 0.03, metal(0xe8b84a), s * 0.17, 0, 0.06, 0).rotation.y = s * 1.1; const nuca = talud(b, 0.36, 0.14, 0.34, 0.06, 0.13, metal(0xe8b84a), 0, -0.1, -0.18); nuca.rotation.x = 0.2;
      for (let i = 0; i < 13; i++) { const t = -1.45 + i * 0.24, f = caja(b, 0.1, 0.2, 0.066, M(i % 2 ? 0xc8261c : 0xe23a2c)); f.position.set(0, 0.13 + Math.cos(t) * 0.27, Math.sin(t) * 0.28 - 0.01); f.rotation.x = t; }
      for (const s of [1, -1]) tubo(h.torso, [[s * 0.05, 0.4, 0.225], [s * 0.13, 0.46, 0.235], [s * 0.2, 0.38, 0.2]], 0.018, metal(0xfff0b0), { n: 10, seg: 5 }); bola(h.torso, 0.05, metal(0xfff0b0), 0, 0.36, 0.2);
      h.capa(0xb3261e, -0.45);
      const d = h.brazo(-1, [-0.2, -0.24, 0.02], [-0.36, 0.08, 0.22]); h.hombrera(d, 0.18); espada(enMano(d, [-0.36, 0.08, 0.22], 0.1, -0.2, 0.22), 0.92); mece(k, d, 'x', -0.1, 0.14, 0.85);
      const i = h.brazo(1, [0.14, -0.26, 0.1], [0.04, -0.3, 0.38]); h.hombrera(i, 0.18); const e = enMano(i, [0.06, -0.38, 0.46], 0, 0.15, 0); for (let j = -2; j <= 2; j++) { const f = caja(e, 0.15, 1.05, 0.05, M(0xb3261e), j * 0.135, -0.5, -Math.abs(j) * Math.abs(j) * 0.03); f.rotation.y = j * 0.2; caja(e, 0.15, 0.05, 0.06, metal(0xf0c04a), j * 0.135, 0.51, -j * j * 0.03).rotation.y = j * 0.2; caja(e, 0.15, 0.05, 0.06, metal(0xf0c04a), j * 0.135, -0.53, -j * j * 0.03).rotation.y = j * 0.2; } bola(e, 0.1, metal(0xf0c04a), 0, 0.02, 0.05); for (const s of [1, -1]) for (let j = 0; j < 3; j++) { pluma(e, 0.3 - j * 0.05, 0.08, metal(0xf0c04a), 0, 0.02, 0.05, s * (0.9 + j * 0.35)); pluma(e, 0.3 - j * 0.05, 0.08, metal(0xf0c04a), 0, 0.02, 0.05, Math.PI + s * (0.9 + j * 0.35)); } mece(k, i, 'x', 0, 0.03, 1.9);
      const lau = q => { for (const s of [1, -1]) for (let j = 0; j < 5; j++) { const a = -1 + j * 0.45; pluma(q, 0.12, 0.05, metal(0xf0c04a), s * Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0, s * -0.4 + (s < 0 ? 0.4 : -0.4)); } caja(q, 0.05, 0.16, 0.03, metal(0xf0c04a), 0, -0.08, 0); };
      const ag = q => { bola(q, 0.09, metal(0xf0c04a), 0, 0.08, 0, 1.4); bola(q, 0.055, metal(0xf0c04a), 0, 0.24, 0.02); for (const s of [1, -1]) for (let j = 0; j < 6; j++) pluma(q, 0.42 - j * 0.035, 0.09, metal(0xf0c04a), s * 0.04, 0.12, 0, -s * (0.55 + j * 0.22), { punta: 0.85 }); };
      estandarte(k, g, -2.35, -0.1, 0.1, 2.8, 0xb3261e, 0xf0c04a, lau, ag); estandarte(k, g, 0.25, 0, -0.9, 2.05, 0xb3261e, 0xf0c04a, lau, ag);
      nube(k, g, -5, 5.4, -12, 1.2, 0xffffff); nube(k, g, 2, 6.6, -14, 1, 0xffffff, 0.1); nube(k, g, 8, 5.8, -13, 1.3, 0xffffff, 0.14); aves(k, g, 7, 0xffffff, 3.6, -6); particulas(k, g, 40, 0xfff6c8, 0.035, { sube: 0.15, deriva: 0.8 });
    },
  },
  china: {
    cielo: ['#7fb8cc', '#cfe4dc', '#ffe9cf'], niebla: 0xe6e8dc, sol: [0xffe8c8, 2.7], astro: ['#fff0d0', 4.5, 5.6],
    arma(k, g) {
      const ruta = RUTA(); piso(g, [0x86ad5e, 0x7aa254, 0x94b86c], { camino: ruta, color2: 0xe0d2ae }); loma(g, 0x6f9650, 0x8a8f88); montes(g, 0x7fa294, 0, 11, -15, 6.5); montes(g, 0x6a9078, 0, 7, -11.5, 3.4);
      capital(k, g, 'china', 2.9, -5, 6, 0xc8c0a4);
      // Gran Muralla por el lomo de las sierras.
      const mu = new THREE.CatmullRomCurve3([[-10, 2.4, -10], [-7, 1.5, -9], [-4.4, 2.3, -9.5], [-2, 1.4, -8.8], [0.2, 2, -9.6], [2.6, 3, -10.5], [5.4, 2.2, -10], [8, 3.1, -11], [11, 2.4, -10]].map(p => new THREE.Vector3(...p))), pie = M(0xcfc4a4);
      for (let i = 0; i < 90; i++) { const p2 = mu.getPointAt(i / 90), d = mu.getTangentAt(i / 90), q = en(g, p2.x, p2.z, -Math.atan2(d.z, d.x), 1, p2.y - 2.6); caja(q, 0.3, 2.6, 0.34, pie); for (const s of [1, -1]) caja(q, 0.13, 0.13, 0.07, pie, 0, 2.6, s * 0.14); if (i % 18 === 9) { talud(q, 0.8, 0.7, 0.68, 0.6, 3.3, pie); techoChino(en(q, 0, 0, 0, 6, 3.3), 0.17, 0.15, 0.07, M(0x3f7a68), 0, 0, 0); } }
      // Pagoda.
      const pa = en(g, 5.6, -6.5, 0.3); for (let i = 0; i < 6; i++) { const w = 1.15 - i * 0.15; caja(pa, w * 0.72, 0.5, w * 0.72, M(0xb83224), 0, i * 0.62, 0); for (const s of [-1, 0, 1]) caja(pa, 0.06, 0.4, w * 0.74, M(0xf6e2b0), s * w * 0.2, i * 0.62 + 0.03, 0); techoChino(en(pa, 0, 0, 0, 6, i * 0.62 + 0.44), w / 5, w / 5, 0.055, M(0xe2a63a), 0, 0, 0, i === 5); } cono(pa, 0.05, 0.6, 6, metal(0xf0c04a), 0, 3.85, 0);
      plantar(g, [[-3.5, -3.6, 1.5], [-0.8, -4, 1.3], [4.9, -1.6, 1.5], [-4.8, -2, 1.7], [0.1, -5.6, 1.4], [5.3, 0.1, 1.2]], q => copa(q, 0, 0, 0.09, 0.075, [0xf7b6c8, 0xf28fb0, 0xffd2dc], 0x5a3a2c)); for (const [x, z] of [[-3, -2.5], [4.3, -2.7]]) bambu(en(g, x, z, 0, 8), 0, 0, 6);
      marcha(k, g, { piel: 0xe6c498, ropa: 0x1e7a5e, metal: 0x2c8a6a, casco: 0xe0b040, punta: 1, pierna: 0x3a2a22, capa: 0xb83224 }, ruta); compania(k, g, 'china', 'montura', ruta, 0.4, 5.5);
      const h = heroe(k, g, { piel: 0xe6c498, ropa: 0x9a2a1e, armadura: metal(0xe0aa3a), borde: metal(0xffd877), bota: 0x3a2620, ancho: 1.05, falda: [0x9a2a1e, 0xe0aa3a] }), b = h.cabeza;
      cara(k, b, 0xe6c498, { ojo: 0x1a120c, ceja: 0x1a120c }); barra(b, [0, -0.1, 0.15], [0, -0.3, 0.16], 0.035, 0.008, M(0x1a120c), 6); for (const s of [1, -1]) tubo(b, [[s * 0.02, -0.045, 0.18], [s * 0.09, -0.06, 0.165], [s * 0.13, -0.18, 0.15]], u => 0.016 - u * 0.006, M(0x1a120c), { n: 8, seg: 5 });
      for (let f = 0; f < 6; f++) for (let j = -3 + (f % 2) * 0.5; j <= 3; j++) { const x = j * 0.078; if (Math.abs(x) > 0.27) continue; const o = bola(h.torso, 0.05, metal(f % 2 ? 0xffd060 : 0xc88a2a), x, 0.12 + f * 0.075, 0.17 + Math.max(0, 0.05 - x * x * 0.8) + f * 0.005, 1.1); o.scale.z = 0.35; }
      cupula(b, 0.2, metal(0xe0aa3a), 0, 0.09, -0.01, 1.1); cil(b, 0.21, 0.225, 0.06, 12, M(0xb83224), 0, 0.075, -0.01); torno(b, [[0.06, 0], [0.09, 0.05], [0.02, 0.12], [0.03, 0.2], [0.001, 0.3]], metal(0xffd877), 0, 0.28, 0, 8); for (const s of [1, -1]) { talud(b, 0.05, 0.24, 0.05, 0.2, 0.2, metal(0xe0aa3a), s * 0.2, -0.13, -0.02); const pl = en(b, s * 0.07, -0.03, 0, 1, 0.3); tubo(pl, [[0, 0, 0], [s * 0.14, 0.34, -0.1], [s * 0.36, 0.54, -0.2], [s * 0.62, 0.5, -0.25], [s * 0.78, 0.34, -0.25]], u => 0.026 * (1 - u * 0.5), M(0xc23a24), { n: 26, seg: 6 }); mece(k, pl, 'z', 0, 0.09, 1.7, s); }
      h.capa(0x9a2a1e, -0.4);
      const drag = b2 => { bola(b2, 0.18, metal(0xe0aa3a), 0, 0.06, 0, 0.85); const z = 0.1; for (const s of [1, -1]) { bola(b2, 0.03, luz(0xff4a1a, 0.7), s * 0.06, 0.1, z + 0.06); cuerno(b2, [[s * 0.07, 0.16, 0.05], [s * 0.13, 0.28, 0], [s * 0.2, 0.32, -0.05]], 0.032, metal(0xffd877)); } caja(b2, 0.16, 0.07, 0.12, metal(0xffd877), 0, 0, z + 0.05); };
      const d = h.brazo(-1, [-0.22, -0.26, 0.04], [-0.3, -0.16, 0.34]); drag(d); const w = enMano(d, [-0.3, -0.16, 0.34], 0, -0.3, 0.12); barra(w, [0, -0.95, 0], [0, 0.75, 0], 0.028, 0.028, M(0x9a2a1e), 7); hoja(w, [[-0.03, 0.72], [-0.12, 0.8], [-0.17, 1.05], [-0.06, 1.42], [0.03, 1.3], [0.07, 1], [0.03, 0.72]]); torno(w, [[0.04, 0], [0.07, 0.04], [0.04, 0.09]], metal(0xf0c04a), 0, 0.68, 0, 8); tela(k, w, 0.16, 0.34, doble(0xd8341f), { y: 0.68, z: 0.03, fuerza: 0.1, vel: 4 }); mece(k, d, 'x', 0, 0.06, 1);
      const i = h.brazo(1, [0.28, -0.04, 0.12], [0.58, 0.06, 0.24]); drag(i); barra(i, [0.62, 0.07, 0.26], [0.74, 0.1, 0.3], 0.026, 0.02, M(0xe6c498), 5); mece(k, i, 'z', 0.03, 0.08, 0.8);
      const dr = q => { tubo(q, [[-0.15, -0.16, 0], [0.12, -0.12, 0], [-0.1, 0.02, 0], [0.12, 0.12, 0], [-0.02, 0.2, 0]], u => 0.035 - u * 0.012, metal(0xf0c04a), { n: 30, seg: 6 }); bola(q, 0.05, luz(0xff7a2a, 0.4), -0.08, 0.2, 0.01); };
      estandarte(k, g, -2.35, -0.1, 0.1, 2.9, 0x1e7a5e, 0xf0c04a, dr); estandarte(k, g, 0.25, 0, -0.9, 2.1, 0xb83224, 0xf0c04a, dr);
      for (const [x, y, z] of [[-6, 1.4, -8.2], [0, 1.1, -7.8], [6, 1.5, -9]]) nube(k, g, x, y, z, 0.8, 0xf6f6ee, 0.07); nube(k, g, -3, 6, -13, 1.1, 0xffffff); aves(k, g, 5, 0xffffff, 3.8, -6); particulas(k, g, 90, 0xf9a8c0, 0.06, { sube: -0.7, deriva: 1.6 });
    },
  },
  maya: {
    cielo: ['#2f8fc0', '#90d0d8', '#e8f0c0'], niebla: 0xb8dcc0, sol: [0xfff0c0, 2.9], astro: ['#fff6c8', -3.8, 5.5],
    arma(k, g) {
      const ruta = RUTA(); piso(g, [0x4f8f3e, 0x468637, 0x5c9c48], { camino: ruta, color2: 0xd4c69a }); loma(g, 0x44802f, 0x9a927c); montes(g, 0x3f7f4c, 0, 9, -16, 5.2);
      capital(k, g, 'maya', 2.3, -4.6, 5, 0x9a9a70); const p = [M(0xd6cba8), M(0xc4b892)], rj = M(0xb8432c);
      // Pirámide escalonada con templo y dos cascadas atrás.
      const c = en(g, 4.8, -10, -0.15, 0.9); for (let i = 0; i < 9; i++) { const w = 6 - i * 0.56; talud(c, w, w, w - 0.22, w - 0.22, 0.46, p[i % 2], 0, i * 0.46, 0); } for (let i = 0; i < 18; i++) caja(c, 1.1, 0.23, 0.2, p[1], 0, i * 0.23, 3 - i * 0.14); for (const s of [1, -1]) { const b = barra(c, [s * 0.68, 0.1, 3.1], [s * 0.68, 4.2, 0.65], 0.13, 0.13, rj, 4); b.castShadow = true; } caja(c, 1.3, 0.75, 1, p[0], 0, 4.14, 0); caja(c, 0.4, 0.5, 0.06, NEGRO(), 0, 4.14, 0.5); talud(c, 1.5, 1.2, 0.9, 0.6, 0.4, rj, 0, 4.89, 0); for (const s of [1, -1]) hoguera(k, c, s * 0.95, 4.14, 0.75, 0.9);
      for (const [x, a] of [[-4.6, 3.2], [-2.7, 2.5]]) { const q = en(g, x, -9.2); talud(q, 3.2, 1.8, 2.2, 1.2, a, M(0x5a7a52)); for (let i = 0; i < 5; i++) caja(q, 0.16, a, 0.12, mat(0xc8f0f8, { transparent: true, opacity: 0.85 }), (i - 2) * 0.15, 0, 0.78); const m = mat(0xffffff, { transparent: true, opacity: 0.75, depthWrite: false }); for (let i = 0; i < 9; i++) { const b = bola(q, 0.09, m, 0, 0, 0); b.castShadow = false; k.vivos.push(t => { const u = (t * 0.45 + i / 9) % 1; b.position.set(((i % 5) - 2) * 0.15, a * (1 - u * u), 0.85 + u * 0.1); b.scale.setScalar(0.6 + u); }); } }
      rio(k, g, [[-3.7, -8], [-3.4, -5.6], [-1.6, -4], [-2.2, -2], [-5, -0.6], [-9, 0]], 0.6, 0x3fb0b8);
      const V = [0x3f8f3a, 0x57a848, 0x2f7a34]; plantar(g, [[-5, -6, 2.2], [-6.4, -4.5, 2.4], [-1, -7, 2], [0.4, -7.4, 2.1], [6, -5.6, 2.3], [6.6, -3.4, 2.2], [5.3, -2, 1.7], [-4.6, -2.8, 1.9], [8, -7, 2.6], [5.2, 0.2, 1.3]], (q, i) => (i % 3 === 2 ? palmera(q, 0, 0, 0.17, 0.9) : copa(q, 0, 0, 0.09, 0.075, V))); for (const [x, z] of [[0.9, -2.6], [3.6, -1.7], [-0.6, -2.2]]) estela(en(g, x, z, 0.2, 8), 0, 0, 0.1);
      marcha(k, g, { piel: 0xa9683a, ropa: 0xf0b23a, plumas: 0x2f9e6b, escudo: 0x2d7dd2, redondo: 1 }, ruta); compania(k, g, 'maya', 'montura', ruta, 0.4, 5.5);
      const h = heroe(k, g, { piel: 0xa9683a, ropa: 0xa9683a, armadura: M(0xa9683a), borde: metal(0xe8b84a), bota: 0x8a5a34, falda: [0xf2e8cc, 0x2fa07a] }), b = h.cabeza;
      cara(k, b, 0xa9683a, { maquillaje: 0xc8452e }); const J = mat(0x2fb089, { roughness: 0.35 }); for (const s of [1, -1]) { poner(b, new THREE.TorusGeometry(0.045, 0.02, 6, 10), J, s * 0.18, -0.02, 0.03); barra(b, [s * 0.05, -0.02, 0.17], [s * 0.14, -0.03, 0.12], 0.012, 0.012, M(0xc8452e), 4); }
      const to = en(b, 0, -0.06, 0, 1, 0.16), C = [0x1f9a6a, 0x2f7fd0, 0xd8482e, 0x2fc08a]; for (let f = 0; f < 3; f++) for (let i = 0; i < 15 - f * 2; i++) { const n = 14 - f * 2, a = (i - n / 2) * (3 / n), q = pluma(to, 0.86 - f * 0.2 - Math.abs(a) * 0.08, 0.14 - f * 0.012, f === 1 ? M(i % 2 ? 0xf0c24a : 0xe8962a) : M(C[(i + f) % 4]), 0, 0, f * 0.05 - 0.08, -a, { punta: 0.8 }); k.vivos.push(t => { q.rotation.z = -a + Math.sin(t * 1.8 + i * 0.5) * 0.035; q.rotation.x = Math.sin(t * 1.4 + i * 0.7) * 0.05; }); }
      cil(b, 0.2, 0.205, 0.09, 12, metal(0xe8b84a), 0, 0.1, -0.01); for (let i = -2; i <= 2; i++) bola(b, 0.035, i % 2 ? M(0xc8452e) : J, Math.sin(i * 0.5) * 0.2, 0.145, Math.cos(i * 0.5) * 0.2 - 0.01); const ma = bola(b, 0.09, metal(0xf0b23a), 0, 0.25, 0.14); for (const s of [1, -1]) { bola(b, 0.018, luz(0x9fe84a, 0.6), s * 0.035, 0.27, 0.21); bola(b, 0.03, metal(0xf0b23a), s * 0.07, 0.33, 0.12); } ma.scale.y = 0.85;
      for (let f = 0; f < 3; f++) for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.27; bola(h.torso, 0.036, f === 1 ? metal(0xe8b84a) : J, Math.sin(a) * (0.23 + f * 0.05), 0.6 - f * 0.07 - Math.cos(a) * 0.07, 0.13 + Math.cos(a) * (0.06 + f * 0.025)); } poner(h.torso, new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12).rotateX(Math.PI / 2), metal(0xe8b84a), 0, 0.36, 0.22); bola(h.torso, 0.05, J, 0, 0.36, 0.24);
      h.capa(0x2a5a9a, -0.3);
      const jag = b2 => { const o = bola(b2, 0.17, M(0xf0b23a), 0, 0.05, 0, 0.8); o.scale.z = 1.05; for (const [x, y, z] of [[0.05, 0.17, 0.05], [-0.07, 0.16, 0.03], [0.1, 0.09, 0.11], [-0.02, 0.1, 0.15], [-0.11, 0.07, 0.1]]) bola(b2, 0.028, M(0x3a2010), x, y, z); };
      const d = h.brazo(-1, [-0.24, -0.2, 0.05], [-0.34, 0.14, 0.24], M(0xa9683a)); jag(d); const w = enMano(d, [-0.34, 0.14, 0.24], 0.1, -0.25, 0.2); caja(w, 0.13, 0.75, 0.05, M(0x8a5a34), 0, 0.12, 0); barra(w, [0, -0.2, 0], [0, 0.14, 0], 0.03, 0.03, M(0x6b4022), 6); for (const s of [1, -1]) for (let j = 0; j < 5; j++) placa(w, [[0, 0.05], [s * 0.09, 0], [0, -0.06]], 0.02, metal(0x2a3038), s * 0.065, 0.2 + j * 0.14, -0.01); mece(k, d, 'x', -0.05, 0.14, 0.9);
      const i = h.brazo(1, [0.18, -0.26, 0.06], [0.26, -0.1, 0.32], M(0xa9683a)); jag(i); const y = enMano(i, [0.26, -0.1, 0.32], 0, 0, -0.08); barra(y, [0, -1, 0], [0, 0.6, 0], 0.028, 0.028, M(0x6b4022), 7); poner(y, new THREE.TorusGeometry(0.12, 0.035, 6, 14), metal(0xe8b84a), 0, 0.74, 0); bola(y, 0.08, luz(0x2fc09a, 0.35), 0, 0.74, 0); for (let j = -2; j <= 2; j++) pluma(y, 0.34, 0.08, M(C[(j + 4) % 4]), 0, 0.84, 0, j * 0.38); mece(k, i, 'x', 0, 0.05, 1.1);
      const so = q => { bola(q, 0.09, metal(0xe8b84a), 0, 0, 0).scale.z = 0.4; for (let j = 0; j < 8; j++) pluma(q, 0.18, 0.06, metal(0xe8b84a), 0, 0, 0, (j * TAU) / 8); };
      estandarte(k, g, -2.35, -0.1, 0.1, 2.75, 0x2d7dd2, 0xe8b84a, so); estandarte(k, g, 0.25, 0, -0.9, 2, 0xc8452e, 0xe8b84a, so);
      nube(k, g, -4, 5.8, -13, 1.1, 0xffffff); nube(k, g, 6, 6.6, -14, 1.2, 0xffffff, 0.1); aves(k, g, 7, 0xe2402e, 3.2, -5); particulas(k, g, 50, 0xfff0a0, 0.09, { sube: 0.4, deriva: 0.5, brillo: true });
    },
  },
  india: {
    cielo: ['#5a6fb8', '#f0a884', '#ffdc96'], niebla: 0xf6c89a, sol: [0xffd0a0, 2.9], astro: ['#ffe9b0', 0.2, 2.9],
    arma(k, g) {
      const ruta = RUTA(); piso(g, [0xa8a858, 0x9c9c4e, 0xb6b464], { camino: ruta, color2: 0xecc890 }); loma(g, 0x8f8f44, 0xb08060); montes(g, 0xa07a90, 0, 9, -19, 4.4);
      capital(k, g, 'india', 2.9, -5, 6, 0xc88a5c); const rj = M(0xb8553a), bl = M(0xfff2e0);
      // Palacio de cúpulas blancas y murallas rojas.
      const c = en(g, 5.2, -10.5, -0.2, 0.92); caja(c, 7, 1.7, 2, rj); for (let i = 0; i < 12; i++) caja(c, 0.34, 0.24, 2.05, rj, -3.3 + i * 0.6, 1.7, 0); for (let i = -4; i <= 4; i++) { caja(c, 0.42, 0.85, 0.06, M(0x5a241c), i * 0.72, 0.2, 1); poner(c, new THREE.CylinderGeometry(0.21, 0.21, 0.06, 12).rotateX(Math.PI / 2), M(0x5a241c), i * 0.72, 1.05, 1); }
      const cup = (x, y, z, r) => { cil(c, r * 0.95, r, r * 0.5, 14, bl, x, y, z); torno(c, [[r * 0.85, 0], [r * 1.08, r * 0.45], [r * 0.95, r * 0.95], [r * 0.45, r * 1.5], [r * 0.06, r * 1.85], [0.001, r * 2.4]], bl, x, y + r * 0.5, z, 16); cono(c, r * 0.07, r * 0.6, 6, metal(0xf0c04a), x, y + r * 2.45, z); }; caja(c, 2.8, 1.1, 1.8, bl, 0, 1.7, 0); cup(0, 2.8, 0, 0.95); for (const s of [1, -1]) { cup(s * 1.7, 1.9, 0.2, 0.45); cil(c, 0.36, 0.42, 3, 10, rj, s * 3.5, 0, 0.8); cup(s * 3.5, 3, 0.8, 0.4); }
      rio(k, g, [[-9, -5.5], [-4.5, -5], [-1.6, -4], [-2.3, -2], [-5, -0.8], [-9, 0]], 0.7, 0xe0a078);
      plantar(g, [[-3.7, -3.2, 1.2], [-0.6, -4.4, 1.2], [4.9, -1.7, 1.3], [5.6, -2.7, 1.5], [-5, -2, 1.4]], q => palmera(q, 0, 0, 0.16)); plantar(g, [[-4.3, -6.8, 2], [0.2, -6.6, 1.7], [6.4, -4.2, 1.8], [5.2, 0.3, 1.2]], q => copa(q, 0, 0, 0.08, 0.07, [0x6a8a3e, 0x7c9a48, 0x5a7a36]));
      marcha(k, g, { piel: 0x9a623a, ropa: 0xb0409a, pano: 0xf0762a, escudo: 0xe8b84a, redondo: 1, pierna: 0xf6ead2 }, ruta, { filas: 10 }); compania(k, g, 'india', 'montura', ruta, 0.3, 8.5, 0.0); compania(k, g, 'india', 'montura', ruta, 0.72, 8.5, 0.0);
      const h = heroe(k, g, { piel: 0x9a623a, ropa: 0xf6ead2, armadura: metal(0xaeb4bc), borde: metal(0xe8b84a), bota: 0x7a3a2a, falda: [0x8a1f3e, 0xe8b84a] }), b = h.cabeza;
      cara(k, b, 0x9a623a, { barba: 0x1a120c, ceja: 0x1a120c }); for (const s of [1, -1]) tubo(b, [[s * 0.02, -0.04, 0.19], [s * 0.1, -0.05, 0.175], [s * 0.17, 0.015, 0.14]], u => 0.02 - u * 0.012, M(0x1a120c), { n: 8, seg: 5 });
      for (let i = 0; i < 7; i++) { const o = poner(b, new THREE.TorusGeometry(0.17 - Math.abs(i - 2.4) * 0.018, 0.055, 7, 16).rotateX(Math.PI / 2), M(i % 2 ? 0x8a1f3e : 0xa82a4c), 0, 0.13 + i * 0.045, -0.015); o.rotation.z = (i % 2 ? 1 : -1) * 0.18; } bola(b, 0.17, M(0x8a1f3e), 0, 0.28, -0.01, 0.9); bola(b, 0.05, luz(0x2fc07a, 0.5), 0, 0.22, 0.2); poner(b, new THREE.TorusGeometry(0.06, 0.016, 6, 12), metal(0xf0c04a), 0, 0.22, 0.195); const pl = en(b, 0, 0.17, 0, 1, 0.27); for (let i = -1; i <= 1; i++) pluma(pl, 0.46 - Math.abs(i) * 0.1, 0.1, M(i ? 0xfff2e0 : 0x2fb8a8), 0, 0, 0, i * 0.3, { punta: 0.75 }); mece(k, pl, 'z', 0, 0.08, 2); tela(k, b, 0.16, 0.5, doble(0x8a1f3e), { x: -0.08, y: 0.1, z: -0.2, fuerza: 0.1, viento: -0.25 });
      for (let f = 0; f < 7; f++) for (let j = -4 + (f % 2) * 0.5; j <= 4; j++) { const x = j * 0.062; if (Math.abs(x) < 0.27) { const o = bola(h.torso, 0.034, metal(f % 2 ? 0xd0d6de : 0x9aa2ac), x, 0.1 + f * 0.062, 0.175 + Math.max(0, 0.05 - x * x * 0.8) + f * 0.004); o.scale.z = 0.4; } } for (const x of [-0.12, 0.12]) caja(h.torso, 0.17, 0.2, 0.04, metal(0xe8b84a), x, 0.27, 0.225); for (let i = 0; i < 9; i++) bola(h.torso, 0.024, M(0xfffaf0), Math.sin((i - 4) * 0.33) * 0.19, 0.6 - Math.cos((i - 4) * 0.33) * 0.12, 0.2);
      h.capa(0x8a1f3e, -0.4);
      const d = h.brazo(-1, [-0.24, -0.18, 0.04], [-0.32, 0.16, 0.24]); h.hombrera(d, 0.17); const w = enMano(d, [-0.32, 0.16, 0.24], 0.1, -0.25, 0.16); espada(w, 1, [[-0.035, 0.08], [-0.05, 0.4], [-0.02, 0.75], [0.12, 1.05], [0.26, 1.18], [0.17, 0.98], [0.09, 0.7], [0.05, 0.4], [0.035, 0.08]]); mece(k, d, 'x', -0.05, 0.15, 0.9);
      const i = h.brazo(1, [0.18, -0.26, 0.08], [0.1, -0.2, 0.38]); h.hombrera(i, 0.17); const e = enMano(i, [0.1, -0.2, 0.45], 0, 0.2, 0); for (const [r, z, m] of [[0.38, 0, metal(0xe8b84a)], [0.34, 0.02, M(0x8a1f3e)], [0.22, 0.035, metal(0xe8b84a)], [0.18, 0.05, M(0x8a1f3e)]]) poner(e, new THREE.CylinderGeometry(r * 0.94, r, 0.045, 24).rotateX(Math.PI / 2), m, 0, 0, z); bola(e, 0.08, metal(0xf0c04a), 0, 0, 0.09); for (let j = 0; j < 8; j++) bola(e, 0.026, metal(0xf0c04a), Math.cos(j * TAU / 8) * 0.28, Math.sin(j * TAU / 8) * 0.28, 0.05); mece(k, i, 'x', 0, 0.04, 1.9);
      const lo = q => { for (let j = -3; j <= 3; j++) pluma(q, 0.22 - Math.abs(j) * 0.018, 0.075, M(j % 2 ? 0xffc0dc : 0xfff2e0), 0, -0.07, Math.abs(j) * -0.005, j * 0.42, { punta: 0.55 }); };
      estandarte(k, g, -2.35, -0.1, 0.1, 2.85, 0xb0409a, 0xe8b84a, lo); estandarte(k, g, 0.25, 0, -0.9, 2.05, 0xf0762a, 0xe8b84a, lo);
      nube(k, g, -5, 5.2, -14, 1.2, 0xffc8a8); nube(k, g, 6, 6.6, -15, 1.3, 0xffb898, 0.09); aves(k, g, 7, 0x5a3a48, 3.7, -6); particulas(k, g, 60, 0xffb04a, 0.055, { sube: -0.35, deriva: 1.1 });
    },
  },
  orcos: {
    cielo: ['#4a2a20', '#c8622a', '#ffb04a'], niebla: 0xb86a38, sol: [0xffb070, 2.7], astro: ['#ffd070', 0.6, 2.7],
    arma(k, g) {
      const ruta = RUTA(); piso(g, [0x7a5a3a, 0x6e5034, 0x866442], { camino: ruta, color2: 0xa88254 }); loma(g, 0x5e4630, 0x4e4640); montes(g, 0x4a3430, 0, 9, -17, 5.4);
      capital(k, g, 'orcos', 3, -5, 6, 0x5e4430); const h1 = M(0x3c3432), h2 = M(0x4c4240);
      // Torre con cuernos y fuego en lo alto.
      const c = en(g, 5.2, -10, -0.2, 0.68); talud(c, 3, 3, 1.7, 1.7, 4.2, h1); for (let i = 0; i < 4; i++) { const w = 2.75 - i * 0.33; caja(c, w, 0.16, w, h2, 0, 0.7 + i * 1, 0); for (const s of [1, -1]) cuerno(c, [[s * w / 2, 0.8 + i, 0.4], [s * (w / 2 + 0.4), 1 + i, 0.5], [s * (w / 2 + 0.55), 1.5 + i, 0.5]], 0.11, M(0xe8d8b0)); } caja(c, 2.3, 0.35, 2.3, h2, 0, 4.2, 0); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) cuerno(c, [[x, 4.4, z], [x * 1.6, 5, z * 1.3], [x * 1.5, 6.2, z * 1.1], [x * 0.9, 6.9, z * 0.6]], 0.24, M(0x2c2624)); hoguera(k, c, 0, 4.5, 0, 4.4); for (const y of [1.2, 2.3, 3.3]) for (const x of [-0.4, 0.4]) caja(c, 0.2, 0.4, 0.1, luz(0xff7a1f, 1), x, y, 1.38 - y * 0.15); humareda(k, c, 0, 5.6, 0, 0x3a2c28, 3.4, 1.6);
      for (let i = 0; i < 40; i++) { const x = -9 + i * 0.36, z = -6.9 + Math.sin(i * 0.5) * 0.25; if (x > 1 && x < 5.4) continue; estaca(en(g, x, z, 0, 6), 0, 0, 0.17 + ((i * 5) % 4) * 0.018); }
      for (const [x, z, s, r] of [[-3.8, -4.2, 1.2, 0.4], [-1.7, -5, 1, -0.2], [5.4, -2.2, 1.15, -0.5], [-5.6, -2.7, 1.3, 0.7]]) { const q = en(g, x, z, r, s); cil(q, 0.18, 0.7, 0.9, 8, M(0x9a6a40)); cil(q, 0.56, 0.62, 0.12, 8, M(0xe2772a), 0, 0.14, 0); caja(q, 0.26, 0.44, 0.1, NEGRO(), 0, 0, 0.56); for (let i = 0; i < 5; i++) { const a = i * 1.257; barra(q, [Math.cos(a) * 0.12, 0.85, Math.sin(a) * 0.12], [-Math.cos(a) * 0.2, 1.3, -Math.sin(a) * 0.2], 0.03, 0.02, M(0x40291a), 5); } }
      hoguera(k, g, -2.7, 0, -2.7, 1.1); hoguera(k, g, 4.6, 0, -0.4, 1); humareda(k, g, -2.7, 0.4, -2.7, 0x4a3a34, 2.6, 0.6); for (const [x, z] of [[4.2, -1.4], [0, -2.9]]) { const q = en(g, x, z, 0.2); cil(q, 0.09, 0.11, 1, 7, M(0x5a3a22)); craneo(q, 0, 0.95, 0, 7, 0.1); }
      marcha(k, g, { piel: 0x6fa03c, ropa: 0x5a3a24, metal: 0x4e545c, casco: 0x5a616a, cuernos: 1, escudo: 0x7a4a26, redondo: 1 }, ruta, { talla: 0.56 }); compania(k, g, 'orcos', 'montura', ruta, 0.4, 6);
      const h = heroe(k, g, { piel: 0x6fa03c, ropa: 0x4a3222, armadura: metal(0x4a5058), borde: metal(0xe0a83a), bota: 0x33241a, ancho: 1.22, falda: [0x5a3a24, 0x8a3a1c] });
      caraOrco(h.cabeza, 0, 0.05, 0.05, 0.23); for (const s of [1, -1]) { const tr = en(h.cabeza, s * 0.2, -0.02, 0, 1, -0.08); for (let i = 0; i < 5; i++) bola(tr, 0.04, M(0x2a1a12), s * i * 0.008, -i * 0.065, i * 0.02); cil(tr, 0.03, 0.03, 0.04, 6, metal(0xe0a83a), s * 0.03, -0.34, 0.09); mece(k, tr, 'z', 0, 0.12, 1.7, s); }
      calavera(h.torso, 0, 0.33, 0.27, 0.1); barra(h.torso, [-0.36, 0.55, 0.13], [0.32, 0.08, 0.19], 0.035, 0.035, M(0x5a3a22), 5); h.capa(0x7a2a18, -0.4, 1.3);
      const pin = b2 => { bola(b2, 0.23, metal(0x3c4148), 0, 0.05, 0, 0.8); for (const [x, y, z] of [[0, 0.32, 0], [-0.17, 0.22, 0.08], [0.17, 0.22, 0.08], [0, 0.17, 0.22]]) { const p = cono(b2, 0.05, 0.2, 6, metal(0xe0a83a)); p.position.set(x * 0.9, y * 0.8, z); p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y - 0.03, z).normalize()); } };
      const d = h.brazo(-1, [-0.26, -0.14, 0.05], [-0.36, 0.24, 0.24], M(0x6fa03c)); pin(d); const w = enMano(d, [-0.36, 0.24, 0.24], 0.1, -0.25, 0.2); espada(w, 1.05, [[-0.06, 0.08], [-0.14, 0.4], [-0.09, 0.46], [-0.17, 0.72], [-0.11, 0.78], [-0.17, 1], [0.04, 1.2], [0.12, 0.9], [0.09, 0.4], [0.06, 0.08]], metal(0xe0a83a)); mece(k, d, 'x', -0.1, 0.22, 1.1);
      const i = h.brazo(1, [0.2, -0.26, 0.1], [0.14, -0.22, 0.42], M(0x6fa03c)); pin(i); const e = enMano(i, [0.14, -0.26, 0.5], 0, 0.2, 0); poner(e, new THREE.CylinderGeometry(0.42, 0.42, 0.07, 12).rotateX(Math.PI / 2), M(0x7a4a26)); poner(e, new THREE.TorusGeometry(0.42, 0.045, 6, 18), metal(0x5a616a)); for (let j = -2; j <= 2; j++) caja(e, 0.02, 0.76 - j * j * 0.05, 0.02, M(0x4a2c18), j * 0.15, -0.38 + j * j * 0.025, 0.035); for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU, p = cono(e, 0.045, 0.15, 5, metal(0xd8dce2)); p.position.set(Math.cos(a) * 0.47, Math.sin(a) * 0.47, 0.02); p.rotation.z = a - Math.PI / 2; } calavera(e, 0, 0.02, 0.09, 0.15); mece(k, i, 'x', 0, 0.05, 2);
      const ca = q => calavera(q, 0, 0.04, 0.02, 0.13, 0, 0, { cuernos: true });
      estandarte(k, g, -2.35, -0.1, 0.1, 2.8, 0xe2772a, 0x33241a, ca, q => craneo(q, 0, 0, 0, 3.6)); estandarte(k, g, 0.25, 0, -0.9, 2, 0xe2772a, 0x33241a, ca, q => craneo(q, 0, 0, 0, 3.2));
      nube(k, g, -5, 5.2, -14, 1.5, 0x8a4a30); nube(k, g, 4, 6.4, -15, 1.7, 0x7a4030, 0.09); aves(k, g, 7, 0x1e1614, 3.8, -6); particulas(k, g, 110, 0xff9a3a, 0.085, { sube: 1.1, deriva: 0.9, brillo: true });
    },
  },
  muertos: {
    cielo: ['#141c28', '#33505a', '#7ab898'], niebla: 0x5c8684, sol: [0xcfeaf4, 3], astro: ['#e2fff0', 1.2, 4.7],
    arma(k, g) {
      const ruta = RUTA(); piso(g, [0x4a5250, 0x424a4a, 0x545c56], { camino: ruta, color2: 0x7c8078 }); loma(g, 0x3c4444, 0x5a6066); montes(g, 0x33414a, 0, 9, -17, 5.4);
      capital(k, g, 'muertos', 3, -5, 6, 0x3e4448); const o1 = M(0x3a3a4a), o2 = M(0x4c4c5e), al = luz(0x5fffa8, 1.1);
      // Torre gótica con cristales y energía que gira.
      const c = en(g, 5, -10, -0.2, 0.74); const ag = (x, z, w, a) => { caja(c, w, a, w, o1, x, 0, z); for (let i = 1; i < 4; i++) caja(c, w * 1.12, 0.1, w * 1.12, o2, x, (a * i) / 3.2, z); piramide(c, w * 0.8, w * 2.4, M(0x262634), x, a, z); for (let i = 0; i < 3; i++) caja(c, w * 0.24, a * 0.14, 0.05, al, x, a * (0.12 + i * 0.3), z + w / 2 + 0.01); for (const s of [1, -1]) cono(c, w * 0.11, w * 0.7, 4, M(0x262634), x + s * w * 0.48, a, z + w * 0.48); }; ag(0, 0, 1.6, 4.4); ag(-1.7, 0.4, 0.95, 2.7); ag(1.7, 0.4, 0.95, 3.1); ag(-2.8, 0.9, 0.7, 1.7); ag(2.8, 0.9, 0.7, 1.9);
      for (let b = 0; b < 3; b++) { const q = suelto(c, 0, 0, 0), pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, a = u * 9; pts.push([Math.cos(a) * (2.4 - u * 1.4), 0.4 + u * 7.4, Math.sin(a) * (2.4 - u * 1.4)]); } const t2 = tubo(q, pts, u => 0.075 * Math.sin(Math.max(0.02, u) * Math.PI) + 0.01, mat(0x6affb4, { emissive: 0x4dffa0, emissiveIntensity: 1.2, transparent: true, opacity: 0.6, depthWrite: false }), { n: 90, seg: 6 }); t2.castShadow = false; k.vivos.push(t => { q.rotation.y = -t * 0.7 + (b * TAU) / 3; }); }
      const cr = (x, z, s) => { const q = en(g, x, z, x, s); for (const [a, l] of [[0, 1], [0.45, 0.65], [-0.5, 0.7]]) { const p = en(q, a * 0.3, 0); p.rotation.z = -a; torno(p, [[0.09, 0], [0.12, 0.6 * l], [0.001, 0.95 * l]], luz(0x3fe08a, 0.7), 0, 0, 0, 6); } }; cr(0.1, -3, 0.8); cr(4.6, -0.9, 0.9); cr(-3.1, -2.6, 0.9); cr(-0.35, 1.0, 0.45);
      plantar(g, [[-3.7, -3.8, 1.6], [-0.9, -4.6, 1.4], [5.4, -2.1, 1.6], [-5, -2.2, 1.9], [5.2, 0.3, 1]], q => secoArbol(q, 0, 0, 0.19)); for (let i = 0; i < 16; i++) { const x = -5.2 + (i % 6) * 0.85 + Math.sin(i * 3) * 0.2, z = -4.6 + Math.floor(i / 6) * 1.05; if (x < 0.1) lapida(en(g, x, z, Math.sin(i) * 0.3, 7), 0, 0, 0, 1, i % 3 === 0); }
      for (let i = 0; i < 8; i++) { const q = en(g, -10 + i * 1.25, -9.5), hu = M(0xb8b49c); barra(q, [0, 0, 0], [0, 2, 0], 0.1, 0.08, hu, 6); bola(q, 0.17, hu, 0, 2, 0); tubo(q, [[0, 2, 0], [0.3, 2.35, 0], [0.62, 2.45, 0], [0.95, 2.35, 0], [1.25, 2, 0]], 0.08, hu, { n: 14, seg: 6 }); barra(q, [0, 2.6, 0], [1.25, 2.6, 0], 0.07, 0.07, hu, 6); }
      marcha(k, g, { piel: 0xe6dcc0, ropa: 0x4a2c38, metal: 0x6a6458, casco: 0x7a6a54, pierna: 0xd8ceb0, escudo: 0x3a4a48, redondo: 1 }, ruta, { filas: 13 }); compania(k, g, 'muertos', 'montura', ruta, 0.4, 5.8);
      const h = heroe(k, g, { piel: 0xeadfc2, ropa: 0x3a2c34, armadura: metal(0x6e6a68), borde: metal(0xa87a44), bota: 0x2c2628, falda: [0x4a2030, 0x3a3436] }), b = h.cabeza;
      calavera(b, 0, 0.04, 0.02, 0.2); cupula(b, 0.215, metal(0x8a6446), 0, 0.1, 0, 1.05); const ar = cil(b, 0.218, 0.23, 0.05, 12, metal(0x5a4a40), 0, 0.09, 0); ar.rotation.x = -0.12; for (let i = -2; i <= 2; i++) { const p = cono(b, 0.035, 0.24 - Math.abs(i) * 0.04, 5, metal(0x5a4a40), Math.sin(i * 0.55) * 0.2, 0.14, Math.cos(i * 0.55) * 0.2); p.rotation.x = 0.1; } for (const s of [1, -1]) cuerno(b, [[s * 0.18, 0.2, 0], [s * 0.36, 0.28, 0], [s * 0.42, 0.46, 0], [s * 0.34, 0.62, 0]], 0.055, M(0x2e2a30));
      for (let i = 0; i < 4; i++) for (const s of [1, -1]) tubo(h.torso, [[0, 0.46 - i * 0.09, 0.225], [s * 0.13, 0.48 - i * 0.09, 0.225], [s * 0.24, 0.43 - i * 0.09, 0.16]], u => 0.022 - u * 0.008, M(0xeadfc2), { n: 8, seg: 5 }); bola(h.torso, 0.06, luz(0x4dffa0, 1.2), 0, 0.33, 0.21); h.capa(0x5a1f30, -0.45, 1.5);
      const hh = (b2) => { bola(b2, 0.18, metal(0x5a5654), 0, 0.05, 0, 0.8); calavera(b2, 0, 0.11, 0.13, 0.075); };
      const d = h.brazo(-1, [-0.22, -0.2, 0.05], [-0.34, 0.14, 0.26], metal(0x6e6a68), M(0xeadfc2)); hh(d); const w = enMano(d, [-0.34, 0.14, 0.26], 0.1, -0.25, 0.2); hoja(w, [[-0.055, 0.1], [-0.07, 0.55], [-0.045, 0.6], [-0.06, 0.95], [0, 1.18], [0.06, 0.95], [0.045, 0.6], [0.07, 0.55], [0.055, 0.1]], metal(0x9aa8a8)); caja(w, 0.02, 0.8, 0.035, luz(0x4dffa0, 1.1), 0, 0.2, 0); caja(w, 0.32, 0.06, 0.08, metal(0x5a4a40), 0, 0.07, 0); barra(w, [0, -0.15, 0], [0, 0.08, 0], 0.028, 0.028, M(0x2c2024), 6); mece(k, d, 'x', -0.05, 0.13, 0.75);
      const i = h.brazo(1, [0.18, -0.26, 0.08], [0.1, -0.22, 0.4], metal(0x6e6a68), M(0xeadfc2)); hh(i); const e = enMano(i, [0.1, -0.26, 0.48], 0, 0.2, 0); placa(e, [[-0.32, 0.36], [0, 0.44], [0.32, 0.36], [0.3, -0.1], [0, -0.55], [-0.3, -0.1]], 0.05, metal(0x4c5254), 0, 0, -0.02); placa(e, [[-0.26, 0.3], [0, 0.37], [0.26, 0.3], [0.24, -0.08], [0, -0.45], [-0.24, -0.08]], 0.03, M(0x2c3436), 0, 0, 0.03); calavera(e, 0, 0.05, 0.1, 0.18); mece(k, i, 'x', 0, 0.04, 1.6);
      const ca = q => calavera(q, 0, 0.04, 0.02, 0.13); estandarte(k, g, -2.35, -0.1, 0.1, 2.8, 0x4a2030, 0x9ad8b8, ca); estandarte(k, g, 0.25, 0, -0.9, 2, 0x2a4a44, 0x9ad8b8, ca);
      nube(k, g, -5, 5.4, -14, 1.6, 0x3a4c58); nube(k, g, 5, 6.6, -15, 1.7, 0x33444e, 0.08); for (const [x, z] of [[-3, -1.2], [3, -1.9], [0.5, -4]]) nube(k, g, x, 0.12, z, 0.6, 0x7ea69a, 0.1); aves(k, g, 8, 0x0e0e14, 3.8, -6, 0.7); particulas(k, g, 100, 0x6affb0, 0.1, { sube: 0.6, deriva: 0.5, brillo: true });
    },
  },
  elfos: {
    cielo: ['#4a9fe0', '#a8dcf4', '#f0fbff'], niebla: 0xd4eef4, sol: [0xfff8e0, 2.9], astro: ['#ffffff', -3.8, 5.5],
    arma(k, g) {
      const ruta = RUTA(); piso(g, [0x74b86c, 0x68ac62, 0x84c47c], { camino: ruta, color2: 0xf0ead6 }); loma(g, 0x5a9c56, 0xc8d0d0); montes(g, 0x86b4c4, 0xffffff, 9, -19, 5.4);
      capital(k, g, 'elfos', 2.7, -4.8, 5.6, 0xa8cc98); const co = M(0xd8d2c4), bl = M(0xf8f8f2), H = [0xb4ecf4, 0xe2fbff, 0x92dcea, 0xc4f4e2];
      // Árbol gigante de hojas plateadas con casas y escalera.
      const c = en(g, 4.9, -10.5, 0, 0.72); tubo(c, [[0.2, -0.2, 0], [-0.1, 1.6, 0], [0.15, 3.2, 0], [0, 5, 0]], u => 1.15 - u * 0.6, co, { n: 20, seg: 10 }); for (let i = 0; i < 7; i++) { const a = i * 0.9; tubo(c, [[0, 0.7, 0], [Math.cos(a) * 1.2, 0.35, Math.sin(a) * 1.2], [Math.cos(a) * 2.3, -0.1, Math.sin(a) * 2.3]], u => 0.34 - u * 0.26, co, { n: 12, seg: 7 }); tubo(c, [[0, 3.2, 0], [Math.cos(a) * 1.4, 4.2, Math.sin(a) * 1.2], [Math.cos(a) * 2.5, 4.9, Math.sin(a) * 2]], u => 0.3 - u * 0.2, co, { n: 12, seg: 7 }); }
      const r = azar(12); for (let i = 0; i < 40; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 3.3, o = bola(c, 0.75 + r() * 0.45, mat(H[i % 4], { emissive: H[i % 4], emissiveIntensity: 0.3 }), Math.cos(a) * d, 5.3 + r() * 1.1 + (3.3 - d) * 0.42, Math.sin(a) * d * 0.8, 0.72), y0 = o.position.y; k.vivos.push(t => { o.position.y = y0 + Math.sin(t * 1.1 + i) * 0.05; }); }
      for (const [y, a] of [[1.7, 0.5], [2.7, 1.5], [3.4, 0.2], [2.2, 2.5]]) { const q = en(c, Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0, 1, y); cil(q, 0.42, 0.3, 0.1, 10, M(0xc9ab7c)); cil(q, 0.24, 0.26, 0.42, 9, bl, 0, 0.1, 0); cono(q, 0.38, 0.5, 9, M(0x4f9ac8), 0, 0.5, 0); caja(q, 0.12, 0.2, 0.06, luz(0xffe28a, 0.9), 0, 0.18, 0.23); } for (let i = 0; i < 44; i++) { const a = i * 0.21, q = en(c, Math.cos(a) * 1.15, Math.sin(a) * 1.15, -a, 1, i * 0.075); caja(q, 0.42, 0.05, 0.22, bl); }
      for (const u of [0.05, 0.2]) { const p = ruta.getPointAt(u), t = ruta.getTangentAt(u), q = en(g, p.x, p.z, -Math.atan2(t.z, t.x) + Math.PI / 2, 0.8); for (const s of [1, -1]) cil(q, 0.06, 0.08, 1.1, 8, bl, s * 0.85, 0, 0); tubo(q, [[-0.85, 1.1, 0], [-0.5, 1.6, 0], [0, 1.95, 0], [0.5, 1.6, 0], [0.85, 1.1, 0]], 0.06, bl, { n: 20, seg: 7 }); bola(q, 0.09, luz(0x6fe8f0, 0.8), 0, 1.98, 0); }
      rio(k, g, [[-9, -5.6], [-4.5, -5.2], [-1.7, -4.2], [-2.4, -2.2], [-5, -0.8], [-9, 0]], 0.65, 0x5fd0e0); plantar(g, [[-3.8, -3.4, 1.6], [-0.9, -5, 1.4], [-5.2, -2.2, 1.9], [5.6, -2.3, 1.6], [-4.4, -7, 2.1], [0.4, -7.4, 1.8], [5.3, 0.3, 1.1]], (q, i) => copa(q, 0, 0, 0.1, 0.07, i % 2 ? [0x8fd8b0, 0x6cc496, 0xb4e8cc] : [0x9fe4e8, 0xc4f4ee, 0x7fd0d8], 0xd8d2c4));
      marcha(k, g, { piel: 0xf4dcc0, ropa: 0x3f8fc8, metal: 0xdfe8ee, casco: 0xe8eef2, punta: 1, capa: 0x3f8fc8, pierna: 0x5a7a94, escudo: 0x4fc3e8 }, ruta); compania(k, g, 'elfos', 'montura', ruta, 0.4, 5.6);
      const h = heroe(k, g, { piel: 0xf6dcc0, ropa: 0x4a6a8a, armadura: metal(0xe2eaf0), borde: metal(0xe8c05a), bota: 0x8a94a0, ancho: 0.95, falda: [0x3f8fc8, 0xe2eaf0] }), b = h.cabeza, ru = M(0xf0d27a);
      cara(k, b, 0xf6dcc0, { ojo: 0x2f8fd0, ceja: 0xc8a04a, larga: 1.04 }); cupula(b, 0.195, ru, 0, 0.06, -0.025, 1.05); for (const s of [1, -1]) { const o = cono(b, 0.045, 0.24, 5, M(0xf6dcc0)); o.position.set(s * 0.235, 0.09, -0.03); o.rotation.z = -s * 1.05; tubo(b, [[s * 0.15, 0.12, 0.08], [s * 0.2, -0.05, 0.05], [s * 0.19, -0.28, 0.08], [s * 0.21, -0.45, 0.1]], u => 0.042 - u * 0.022, ru, { n: 14, seg: 6 }); } tela(k, b, 0.3, 0.72, doble(0xf0d27a), { y: 0.14, z: -0.17, fuerza: 0.09, vel: 2.2, abre: 1.3, viento: -0.22 });
      poner(b, new THREE.TorusGeometry(0.19, 0.018, 6, 20).rotateX(Math.PI / 2), metal(0xf0c04a), 0, 0.15, -0.005); for (let i = -3; i <= 3; i++) pluma(b, 0.24 - Math.abs(i) * 0.03, 0.05, metal(0xf0c04a), Math.sin(i * 0.42) * 0.19, 0.15, Math.cos(i * 0.42) * 0.19, -i * 0.12, { punta: 0.5 }); torno(b, [[0.001, -0.04], [0.026, 0], [0.001, 0.05]], luz(0x5fe8f0, 1), 0, 0.17, 0.205, 5);
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) pluma(h.torso, 0.3 - i * 0.05, 0.08, metal(0xe8c05a), 0, 0.2 + i * 0.03, 0.225, -s * (0.55 + i * 0.32)); torno(h.torso, [[0.001, -0.06], [0.04, 0], [0.001, 0.07]], luz(0x5fe8f0, 0.9), 0, 0.26, 0.25, 5); h.capa(0x2f7fc0, -0.45, 1.5);
      const al = (b2, s) => { bola(b2, 0.15, metal(0xe2eaf0), 0, 0.05, 0, 0.8); for (let i = 0; i < 4; i++) pluma(b2, 0.36 - i * 0.05, 0.1, i % 2 ? metal(0xe8c05a) : metal(0xe2eaf0), 0, 0.04, 0.03 - i * 0.03, -s * (0.75 + i * 0.3), { punta: 0.8 }); };
      const d = h.brazo(-1, [-0.22, -0.22, 0.04], [-0.32, 0.12, 0.26]); al(d, -1); const w = enMano(d, [-0.32, 0.12, 0.26], 0.1, -0.25, 0.14); espada(w, 1.15, [[-0.03, 0.08], [-0.055, 0.45], [-0.03, 0.85], [0.1, 1.25], [0.07, 0.95], [0.045, 0.7], [0.04, 0.4], [0.03, 0.08]], metal(0xe8c05a), M(0x2f5f8a)); caja(w, 0.014, 0.6, 0.03, luz(0x7ff0ff, 0.9), 0, 0.16, 0); mece(k, d, 'x', -0.05, 0.12, 0.8);
      const i = h.brazo(1, [0.16, -0.26, 0.08], [0.08, -0.22, 0.4]); al(i, 1); const e = enMano(i, [0.1, -0.28, 0.48], 0, 0.2, 0); placa(e, [[0, 0.6], [0.2, 0.36], [0.26, 0], [0.12, -0.42], [0, -0.66], [-0.12, -0.42], [-0.26, 0], [-0.2, 0.36]], 0.04, metal(0xe2eaf0), 0, 0, -0.02); for (const s of [1, -1]) for (let j = 0; j < 4; j++) pluma(e, 0.42 - j * 0.07, 0.1, j % 2 ? M(0x3f8fc8) : metal(0xe8c05a), 0, -0.1 + j * 0.03, 0.03 + j * 0.006, -s * (0.3 + j * 0.33), { punta: 0.8 }); torno(e, [[0.001, -0.12], [0.06, 0], [0.001, 0.14]], luz(0x5fe8f0, 0.9), 0, -0.08, 0.07, 6); mece(k, i, 'x', 0, 0.04, 1.8);
      const pa = q => { bola(q, 0.045, M(0xf4fafc), 0, 0, 0, 1.6); bola(q, 0.03, M(0xf4fafc), 0, 0.1, 0); for (const s of [1, -1]) for (let j = 0; j < 4; j++) pluma(q, 0.22 - j * 0.025, 0.055, M(0xf4fafc), 0, 0.03, 0, -s * (0.6 + j * 0.3), { punta: 0.8 }); };
      estandarte(k, g, -2.35, -0.1, 0.1, 2.9, 0x2f7fc0, 0xe8eef2, pa); estandarte(k, g, 0.25, 0, -0.9, 2.05, 0x2f7fc0, 0xe8eef2, pa);
      nube(k, g, -5, 5.6, -14, 1.2, 0xffffff); nube(k, g, 1, 6.8, -15, 1.1, 0xffffff, 0.09); aves(k, g, 7, 0xffffff, 3.6, -6); particulas(k, g, 80, 0xe8fbff, 0.075, { sube: -0.45, deriva: 1.1 }); particulas(k, g, 40, 0x9ff4ff, 0.11, { sube: 0.3, deriva: 0.4, brillo: true });
    },
  },
};

// ---------- Dibujo

function fondoCielo([a, b, c], [color, x, y]) {
  const l = document.createElement('canvas'); l.width = 1024; l.height = 576;
  const p = l.getContext('2d'), d = p.createLinearGradient(0, 0, 0, 400);
  d.addColorStop(0, a); d.addColorStop(0.6, b); d.addColorStop(1, c); p.fillStyle = d; p.fillRect(0, 0, 1024, 576);
  const sx = 512 + x * 92, sy = 330 - y * 48, s = p.createRadialGradient(sx, sy, 0, sx, sy, 230);
  s.addColorStop(0, color); s.addColorStop(0.13, color); s.addColorStop(0.17, color + '88'); s.addColorStop(1, color + '00'); p.fillStyle = s; p.fillRect(0, 0, 1024, 576);
  const t = new THREE.CanvasTexture(l); t.colorSpace = THREE.SRGBColorSpace; return t;
}

let r = null, cam = null, actual = null, lienzo = null, cuadroId = 0, t0 = 0;

function armar(civ) {
  const f = ESCENAS[civ], escena = new THREE.Scene(), k = { vivos: [], tela: doble(CIVS[civ].color), col: M(CIVS[civ].color) };
  escena.background = fondoCielo(f.cielo, f.astro);
  escena.fog = new THREE.Fog(f.niebla, 8, 30);
  escena.add(new THREE.HemisphereLight(f.niebla, 0x6a5a48, 1.6));
  const sol = new THREE.DirectionalLight(f.sol[0], f.sol[1]);
  sol.position.set(-5, 9, 7); sol.target.position.set(0.8, 0, -1.5); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02;
  Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 32 });
  escena.add(sol, sol.target);
  f.arma(k, escena);
  return { civ, escena, vivos: k.vivos };
}
function soltar(a) {
  a.escena.background.dispose();
  a.escena.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh || (o.shadow && o.shadow.map)) o.dispose(); });
}
function pintar() {
  cuadroId = 0;
  if (!lienzo || !lienzo.isConnected) { if (actual) soltar(actual); actual = null; lienzo = null; return; }
  dibujarEscena((performance.now() - t0) / 1000);
  cuadroId = requestAnimationFrame(pintar);
}
// Dibuja el instante t de la escena abierta.
export function dibujarEscena(t) {
  for (const f of actual.vivos) f(t);
  cam.position.set(0.05 + Math.sin(t * 0.28) * 0.42, 1.72 + Math.sin(t * 0.21) * 0.1, 6.6 + Math.cos(t * 0.17) * 0.22);
  cam.lookAt(0.28, 1.46, 0);
  r.render(actual.escena, cam);
  lienzo.getContext('2d').drawImage(r.domElement, 0, 0, lienzo.width, lienzo.height);
}
const ESCULPIDAS = { muertos: () => import('./muertos3d.js'), egipto: () => import('./egipto3d.js'), roma: () => import('./roma3d.js'), china: () => import('./china3d.js'), india: () => import('./india3d.js'), maya: () => import('./maya3d.js'), orcos: () => import('./orcos3d.js'), elfos: () => import('./elfos3d.js') };
// Anima la escena del imperio en ese <canvas>. Se detiene y libera todo cuando el lienzo sale de la página.
export function ponerEscena(canvas, civ, ancho = 960) {
  // Las versiones esculpidas se cargan aparte, solo cuando se abren, para no pesar en el juego.
  if (ESCULPIDAS[civ]) { Promise.all([import('./motor3d.js'), ESCULPIDAS[civ]()]).then(([m, e]) => { if (canvas.isConnected) m.poner3D(canvas, civ, e.crear, ancho); }); return; }
  if (!r) {
    r = new THREE.WebGLRenderer({ antialias: true });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.08;
    cam = new THREE.PerspectiveCamera(37, 16 / 9, 0.1, 60);
  }
  const px = Math.round(Math.min(1280, ancho * Math.min(2, window.devicePixelRatio || 1)));
  r.setSize(px, Math.round((px * 9) / 16), false);
  canvas.width = px; canvas.height = Math.round((px * 9) / 16);
  if (!actual || actual.civ !== civ) { if (actual) soltar(actual); actual = armar(civ); t0 = performance.now(); }
  lienzo = canvas;
  if (!cuadroId) cuadroId = requestAnimationFrame(pintar);
}
