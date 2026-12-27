// Vida del mar alrededor de la isla: olas que vienen de lejos, espuma suelta y, cada tanto,
// una ballena, unos delfines o un kraken. Todo queda mar adentro, lejos de los puertos y sus barcos.

import * as THREE from 'three';
import { M, poner } from './modelos.js';
import { crearBarco } from './piezas.js';
import { CIVS, CIVS_RESERVADAS } from '../juego/consts.js';

const azar = (a, b) => a + Math.random() * (b - a);
const suave = k => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };
const tramo = (k, a, b) => suave((k - a) / (b - a));
const CERCA = 7.7, LEJOS = 13;
// Kraken: cuándo empieza a salir entero, cuánto dura esa parte, en qué segundo brama y por cuánto.
const INICIO = 9.8, KRAKEN = 15, BRAMIDO = INICIO + 3.4, BRAMA = 3.6;
// La historia del kraken, una parte por visita: primero solo un chorro, después un tentáculo, después se lleva un barco
// y recién en la última se deja ver entero. Todas usan los mismos tiempos; cada una muestra su ventana [desde, hasta].
const HISTORIA = [[0, 4.6], [2.2, 8.2], [1, 13.8], [INICIO - 0.7, INICIO + KRAKEN]];
const HIERVE = [0, 2.2, 5.4, INICIO - 0.7];
const BARCOS = Object.keys(CIVS).filter(c => !CIVS_RESERVADAS.includes(c));

// Una ola acostada a lo largo de x que avanza hacia +z, con las puntas adelantadas para abrazar la isla.
// perfil: por cada punto, cuánto avanza y cuánto sube.
// rota: cuánto se mueve el borde de atrás de un punto a otro, para que la espuma no quede pareja.
function geoOla(largo, perfil, curva = 0.05, n = 18, rota = 0) {
  const pos = [], idx = [], m = perfil.length;
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = (u - 0.5) * largo, fina = Math.sin(u * Math.PI) ** 0.7, rizo = 1 + Math.sin(i * 2.1) * 0.12;
    perfil.forEach(([z, y], j) => pos.push(x, y * fina * rizo, (z - (j ? 0 : rota * Math.abs(Math.sin(i * 1.7 + Math.sin(i * 4.3))))) * (0.35 + fina * 0.65) + x * x * curva));
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) {
    const a = i * m + j, b = a + m;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Cuerpo de revolución acostado: el perfil va de la cola (z negativo) al hocico (z positivo).
const huso = perfil => new THREE.LatheGeometry(perfil.map(([z, r]) => new THREE.Vector2(r, z)), 10).rotateX(Math.PI / 2);
function aleta(g, mat, puntos, x, y, z, grueso = 0.04) {
  const f = new THREE.Shape(puntos.map(([a, b]) => new THREE.Vector2(a, b)));
  return poner(g, new THREE.ExtrudeGeometry(f, { depth: grueso, bevelEnabled: false }).translate(0, 0, -grueso / 2).rotateX(-Math.PI / 2), mat, x, y, z);
}

export function crearBallena() {
  const g = new THREE.Group(), cuerpo = new THREE.Group(), lomo = M(0x3f6284), panza = M(0xdfe8ec), negro = M(0x14202c);
  g.add(cuerpo);
  poner(cuerpo, huso([[-1.25, 0.001], [-1.2, 0.09], [-0.7, 0.24], [0, 0.44], [0.6, 0.47], [1.02, 0.34], [1.22, 0.14], [1.26, 0.001]]), lomo);
  const p = poner(cuerpo, huso([[-0.75, 0.001], [-0.3, 0.27], [0.4, 0.42], [0.95, 0.31], [1.22, 0.1], [1.24, 0.001]]), panza, 0, -0.085, 0.01);
  p.scale.x = 0.93;
  for (const s of [1, -1]) {
    poner(cuerpo, new THREE.IcosahedronGeometry(0.045, 1), negro, s * 0.42, 0.02, 0.78);
    const a = aleta(cuerpo, lomo, [[0, 0], [0.2, 0.14], [0.62, -0.2], [0.5, -0.32], [0, -0.26]], s * 0.36, -0.16, 0.4);
    a.scale.x = s; a.rotation.z = -s * 0.35;
  }
  aleta(cuerpo, lomo, [[0, 0.16], [0.16, -0.14], [-0.02, -0.08]], 0, 0.42, -0.35).rotation.z = Math.PI / 2;
  const cola = new THREE.Group();
  cola.position.z = -1.12;
  cuerpo.add(cola);
  aleta(cola, lomo, [[0, 0.16], [0.3, 0.02], [0.68, -0.34], [0.3, -0.24], [0, -0.12], [-0.3, -0.24], [-0.68, -0.34], [-0.3, 0.02]], 0, 0, 0, 0.06);
  g.userData.partes = { cuerpo, cola };
  return g;
}

export function crearDelfin() {
  const g = new THREE.Group(), gris = M(0x6f93ad), claro = M(0xe6eef2);
  poner(g, huso([[-0.42, 0.001], [-0.38, 0.03], [-0.1, 0.1], [0.15, 0.115], [0.3, 0.075], [0.34, 0.032], [0.45, 0.02], [0.46, 0.001]]), gris);
  poner(g, huso([[-0.2, 0.001], [0.1, 0.1], [0.28, 0.062], [0.42, 0.012], [0.43, 0.001]]), claro, 0, -0.025, 0);
  aleta(g, gris, [[0, 0.07], [0.12, -0.07], [0, -0.04]], 0, 0.09, -0.02, 0.02).rotation.z = Math.PI / 2;
  aleta(g, gris, [[0, 0.05], [0.17, -0.09], [0, -0.04], [-0.17, -0.09]], 0, 0, -0.4, 0.025);
  for (const s of [1, -1]) { const a = aleta(g, gris, [[0, 0.04], [0.15, -0.08], [0, -0.06]], s * 0.08, -0.04, 0.12, 0.02); a.scale.x = s; a.rotation.z = -s * 0.5; }
  return g;
}

export function crearKraken() {
  const g = new THREE.Group(), piel = M(0x9c3350), manchas = M(0x6e2140), ventosa = M(0xf2b8a8), tentaculos = [];
  // En el medio asoma solo la boca: un montículo de carne con el labio arriba, la garganta oscura y tres coronas de dientes.
  const boca = new THREE.Group(), carne = M(0xc2455f), diente = M(0xf6ecd2), coronas = [];
  g.add(boca);
  const lado = (r1, r2, h, m, y, cara = THREE.FrontSide) => { const c = m.clone(); c.side = cara; return poner(boca, new THREE.CylinderGeometry(r1, r2, h, 18, 1, true), c, 0, y, 0); };
  lado(0.7, 0.98, 0.7, piel, 0.1);
  poner(boca, new THREE.TorusGeometry(0.66, 0.12, 8, 22).rotateX(Math.PI / 2), carne, 0, 0.45, 0);
  lado(0.62, 0.24, 0.42, M(0x7a1830), 0.24, THREE.BackSide);
  poner(boca, new THREE.CylinderGeometry(0.3, 0.3, 0.02, 16), M(0x14040a), 0, 0.05, 0);
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3; poner(boca, new THREE.IcosahedronGeometry(0.07 + (i % 3) * 0.03, 0), manchas, Math.sin(a) * 0.82, 0.18 + (i % 2) * 0.12, Math.cos(a) * 0.82); }
  // Cada diente gira sobre su encía: la corona se abre y se cierra hacia el centro.
  for (const [n, r, y, alto, ancho, cierre] of [[13, 0.62, 0.5, 0.36, 0.075, 0.55], [10, 0.5, 0.36, 0.26, 0.06, 0.8], [7, 0.36, 0.2, 0.18, 0.05, 0.95]]) {
    const dientes = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r, eje = new THREE.Group(), encia = new THREE.Group();
      eje.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      eje.rotation.y = a;
      const h = alto * (i % 2 ? 0.78 : 1);
      poner(encia, new THREE.ConeGeometry(ancho, h, 6), diente, 0, h / 2, 0);
      eje.add(encia); boca.add(eje); dientes.push(encia);
    }
    coronas.push({ dientes, cierre });
  }
  const TRAMO = 0.24, N = 10;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39, base = new THREE.Group(), huesos = [];
    base.position.set(Math.sin(a) * 1.02, 0, Math.cos(a) * 1.02);
    base.rotation.y = a;
    let padre = base;
    for (let j = 0; j < N; j++) {
      const h = new THREE.Group(), r1 = 0.17 * (1 - j / N) ** 0.8 + 0.018, r2 = 0.17 * (1 - (j + 1) / N) ** 0.8 + 0.018;
      if (j) h.position.y = TRAMO;
      poner(h, new THREE.CylinderGeometry(r2, r1, TRAMO * 1.12, 7), j % 3 === 2 ? manchas : piel, 0, TRAMO / 2, 0);
      if (j < N - 1) poner(h, new THREE.IcosahedronGeometry(r1 * 0.5, 0), ventosa, 0, TRAMO * 0.5, -r1 * 0.82);
      padre.add(h);
      padre = h;
      huesos.push(h);
    }
    g.add(base);
    tentaculos.push({ base, huesos, fase: i * 1.9 });
  }
  g.userData.partes = { boca, coronas, tentaculos };
  return g;
}

// Mar facetado: las olas se calculan en la placa de video y la luz las talla sola.
// uBravo: 1 en la partida, donde el agua se agita más lejos de la isla; 0 en las muestras de Assets.
export function crearMar(uTiempo, uBravo) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x2a86c6, roughness: 0.22, metalness: 0.2, flatShading: true });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uT = uTiempo;
    sh.uniforms.uBravo = uBravo;
    sh.vertexShader = 'uniform float uT;\nuniform float uBravo;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y += (sin(position.x * 1.7 + uT * 1.5) * 0.5
        + sin(position.z * 2.3 - uT * 1.2) * 0.4
        + sin((position.x + position.z) * 0.9 + uT * 0.8) * 0.5
        + sin((position.x - position.z) * 3.1 + uT * 2.1) * 0.18) * 0.034 * (1.0 + uBravo * 1.7 * smoothstep(6.5, 13.0, length(position.xz)));`);
  };
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(130, 130, 190, 190).rotateX(-Math.PI / 2), mat);
  mar.receiveShadow = true;
  return mar;
}

export class Oceano {
  // mar: la malla del agua. Las olas usan su mismo color, así acompañan cuando la conquista lo cambia.
  // rizos: entre qué distancias del centro aparece la espuma suelta.
  constructor(mar, uBravo, dom, rizos = [7.2, 19]) {
    this.dom = dom;
    this.franja = rizos;
    // Puertos de la partida que se está viendo: por delante navegan sus barcos.
    this.puertos = [];
    this.g = new THREE.Group();
    this.uBravo = uBravo;
    const agua = new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.15, flatShading: true, side: THREE.DoubleSide });
    agua.color = mar.material.color;
    const lomo = geoOla(5.4, [[-1.25, 0], [-0.6, 0.16], [-0.12, 0.36], [0.16, 0.4], [0.2, 0.22], [0.34, 0]]);
    const cresta = geoOla(4.9, [[0.04, 0.42], [0.15, 0.435], [0.23, 0.36], [0.25, 0.27]], 0.05, 40, 0.16);
    // Estela: el velo de espuma que la ola deja atrás.
    const velo = geoOla(4.4, [[-1.05, 0.09], [-0.6, 0.2], [-0.1, 0.4]], 0.05, 40, 0.5);
    this.olas = Array.from({ length: 11 }, (_, i) => {
      const g = new THREE.Group(), espuma = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false });
      const estela = espuma.clone();
      g.add(new THREE.Mesh(lomo, agua), new THREE.Mesh(velo, estela), new THREE.Mesh(cresta, espuma));
      this.g.add(g);
      const o = { g, espuma, estela, k: i / 11 };
      this.nuevaOla(o);
      return o;
    });

    // Espuma suelta: crestitas blancas que aparecen y se deshacen.
    this.rizos = new THREE.InstancedMesh(geoOla(0.62, [[-0.025, 0], [0, 0.05], [0.03, 0]], 0.3, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, forceSinglePass: true }), 70);
    this.rizos.frustumCulled = false;
    this.g.add(this.rizos);
    this.datosRizos = Array.from({ length: 70 }, () => this.nuevoRizo({ k: Math.random() }));

    // Gotas y aros de las salpicaduras: un solo juego que se reusa.
    this.gotas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.06, 0), new THREE.MeshBasicMaterial({ color: 0xf4fbff }), 260);
    this.gotas.frustumCulled = false;
    this.g.add(this.gotas);
    this.datosGotas = Array.from({ length: 260 }, () => ({ v: 0, p: new THREE.Vector3(), d: new THREE.Vector3(), t: 1 }));
    this.nGota = 0;
    this.aros = Array.from({ length: 10 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false;
      this.g.add(m);
      return { m, t: 9, r: 1 };
    });
    this.nAro = 0;
    this.aux = new THREE.Object3D();

    this.ballena = crearBallena();
    this.delfines = [0, 1, 2].map(() => crearDelfin());
    this.kraken = crearKraken();
    for (const o of [this.ballena, ...this.delfines, this.kraken]) {
      o.visible = false;
      this.g.add(o);
    }
    this.kraken.scale.setScalar(1.15);
    this.chorro = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x4f9cc8, emissiveIntensity: 0.3, roughness: 0.4, flatShading: true }), 130);
    for (let i = 0; i < 130; i++) this.chorro.setColorAt(i, new THREE.Color([0xffffff, 0xe2f3fc, 0xc4e4f6][i % 3]));
    this.chorro.frustumCulled = false;
    this.chorro.visible = false;
    this.g.add(this.chorro);
    this.astillas = Array.from({ length: 14 }, (_, i) => {
      const m = poner(this.g, new THREE.BoxGeometry(0.2 + (i % 3) * 0.08, 0.03, 0.06), M(i % 2 ? 0x7a5230 : 0xa8763e), 0, 0, 0);
      m.visible = false;
      return m;
    });
    this.barcos = {};
    // Cuánto vibra la pantalla (0 a 1) y a quién avisarle qué está pasando, para los sonidos.
    this.temblor = 0;
    this.alSonar = () => {};
    for (const d of this.delfines) d.scale.setScalar(1.4);
    this.visita = null;
    this.falta = 7;
    this.bolsa = [];
    this.capitulo = this.hasta = 0;
  }

  // Partida nueva: la historia del kraken arranca desde el chorro.
  empezar() {
    this.irse();
    this.bolsa = [];
    this.capitulo = this.hasta = 0;
  }

  nuevaOla(o) {
    o.a = Math.random() * Math.PI * 2;
    o.hasta = azar(7.6, 8.4);
    o.s = azar(0.75, 1.1);
    o.dur = azar(7, 9.5);
  }

  nuevoRizo(r) {
    const a = Math.random() * Math.PI * 2, d = azar(...this.franja);
    return Object.assign(r, { x: Math.cos(a) * d, z: Math.sin(a) * d, giro: Math.atan2(-Math.cos(a), -Math.sin(a)) + azar(-0.4, 0.4), dur: azar(2.2, 4.5), s: azar(0.7, 1.5) });
  }

  salpicar(x, z, fuerza = 1, n = 14) {
    for (let i = 0; i < n; i++) {
      const g = this.datosGotas[this.nGota++ % this.datosGotas.length], a = Math.random() * 7, v = azar(0.3, 1.1) * fuerza;
      g.p.set(x + Math.cos(a) * 0.15 * fuerza, 0.05, z + Math.sin(a) * 0.15 * fuerza);
      g.d.set(Math.cos(a) * v, azar(1.6, 3) * Math.sqrt(fuerza), Math.sin(a) * v);
      g.t = 0; g.s = azar(0.6, 1.3);
    }
    const o = this.aros[this.nAro++ % this.aros.length];
    o.t = 0; o.r = fuerza; o.m.position.set(x, 0.12, z);
  }

  // Un lugar mar adentro que en este momento se vea en pantalla: se prueban puntos de la pantalla y se descarta lo que
  // quede debajo del panel, las tarjetas o las fichas, cerca de la costa o en el camino de un barco. Si no hay ninguno despejado,
  // el que esté más lejos de los bordes de la pantalla. aire: cuánto lugar libre pide alrededor, en altos de pantalla.
  lugar(cam, aire = 0.06) {
    const dom = this.dom, b = dom.getBoundingClientRect(), v = new THREE.Vector3(), m = b.height * aire;
    const libre = (x, y) => document.elementFromPoint(x, y) === dom;
    let tapado = null;
    for (let i = 0; i < 160; i++) {
      const x = b.left + azar(0.05, 0.95) * b.width, y = b.top + azar(0.07, 0.95) * b.height;
      v.set(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2, 0.5).unproject(cam).sub(cam.position);
      if (v.y >= 0) continue;
      const k = -cam.position.y / v.y, px = cam.position.x + v.x * k, pz = cam.position.z + v.z * k, r = Math.hypot(px, pz);
      if (r < CERCA || r > LEJOS || this.hayBarco(px, pz)) continue;
      if (libre(x, y) && libre(x - m, y) && libre(x + m, y) && libre(x, y + m) && libre(x, y - m)) return { x: px, z: pz, a: Math.atan2(pz, px) };
      const nota = Math.min(x - b.left, b.right - x, y - b.top, b.bottom - y, b.height * 0.2) + (libre(x, y) ? b.height : 0);
      if (!tapado || nota > tapado.nota) tapado = { x: px, z: pz, a: Math.atan2(pz, px), nota };
    }
    // Si no entra con tanto lugar, se prueba con un poco menos: queda en el hueco más grande que haya.
    if (aire > 0.06) return this.lugar(cam, Math.max(0.06, aire - 0.02));
    if (tapado) return tapado;
    const a = Math.random() * Math.PI * 2;
    return { x: Math.cos(a) * LEJOS, z: Math.sin(a) * LEJOS, a };
  }

  hayBarco(x, z) {
    return this.puertos.some(p => [1, 2.6, 4.2].some(d => Math.hypot(p.x + p.nx * d - x, p.z + p.nz * d - z) < 2));
  }

  // cap: qué parte de la historia del kraken; sin indicar, la que sigue. Cada parte pasa una sola vez por partida, como en los demás mapas.
  llega(cual, cam, cap) {
    if (cual === 'kraken' && cap === undefined) cap = this.capitulo++;
    // Entero es lo más grande que sale del agua: pide más lugar para que no lo corte el borde.
    const p = this.lugar(cam, cap === 3 ? 0.2 : cap === 2 ? 0.11 : 0.06), lado = Math.random() < 0.5 ? 1 : -1;
    // Nada en círculo alrededor de la isla: rumbo es hacia dónde mira.
    const v = { cual, t: 0, ...p, lado, rumbo: Math.atan2(-Math.sin(p.a) * lado, Math.cos(p.a) * lado), hechos: new Set() };
    v.dx = Math.sin(v.rumbo); v.dz = Math.cos(v.rumbo);
    v.dur = { ballena: 12, delfines: 7.5 }[cual];
    // El kraken mira a quien juega.
    if (cual === 'kraken') {
      v.cap = cap;
      [v.t, v.dur] = HISTORIA[v.cap];
      this.kraken.position.set(p.x, 0, p.z); this.kraken.rotation.y = Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
      // El barco viene del lado que más se ve en pantalla.
      const orilla = s => Math.abs(new THREE.Vector3(p.x - v.dx * 4 * s, 0, p.z - v.dz * 4 * s).project(cam).x);
      if (orilla(-1) < orilla(1)) { v.dx *= -1; v.dz *= -1; v.rumbo += Math.PI; }
      const civ = BARCOS[Math.floor(Math.random() * BARCOS.length)];
      v.barco = this.barcos[civ];
      if (!v.barco) { v.barco = this.barcos[civ] = crearBarco(civ, CIVS[civ].color); this.g.add(v.barco); }
      v.barco.visible = false;
    }
    this.visita = v;
  }

  // Trae a uno ya mismo, sin esperar el turno.
  llamar(cual, cam, cap) {
    this.irse();
    this.llega(cual, cam, cap);
    this.visita.pedida = true;
  }

  una(clave, fn) { if (!this.visita.hechos.has(clave)) { this.visita.hechos.add(clave); fn(); } }

  // Asoma el lomo, larga el chorro, salta y se hunde mostrando la cola.
  moverBallena(v, t) {
    const b = this.ballena, { cuerpo, cola } = b.userData.partes, k = v.t / v.dur;
    b.visible = true;
    b.rotation.y = v.rumbo;
    const avance = (k - 0.5) * 5.5;
    b.position.set(v.x + v.dx * avance, 0, v.z + v.dz * avance);
    cola.rotation.x = Math.sin(t * 2.6) * 0.3;
    if (k < 0.44) {
      cuerpo.position.y = -1.1 + tramo(k, 0, 0.14) * 1.1 - tramo(k, 0.36, 0.44) * 1.3 + Math.sin(t * 1.7) * 0.05;
      cuerpo.rotation.x = -0.25 * (1 - tramo(k, 0, 0.14)) + 0.3 * tramo(k, 0.34, 0.44);
      if (k > 0.05) this.una('sale', () => this.salpicar(b.position.x, b.position.z, 0.9));
      if (k > 0.16 && k < 0.29) {
        const g = this.datosGotas[this.nGota++ % this.datosGotas.length], a = Math.random() * 7;
        g.p.set(b.position.x + v.dx * 0.6, 0.5, b.position.z + v.dz * 0.6);
        g.d.set(Math.cos(a) * 0.45, azar(3, 3.8), Math.sin(a) * 0.45);
        g.t = 0; g.s = azar(0.8, 1.4);
      }
    } else if (k < 0.72) {
      const s = (k - 0.44) / 0.28;
      cuerpo.position.y = -1.6 + Math.sin(s * Math.PI) * 2.7;
      cuerpo.rotation.x = -1.05 + s * 2.2;
      if (s > 0.2) this.una('salto', () => this.salpicar(b.position.x, b.position.z, 1.5, 26));
      if (s > 0.8) this.una('cae', () => this.salpicar(b.position.x + v.dx * 0.7, b.position.z + v.dz * 0.7, 2.1, 40));
    } else {
      // La cola, sola, antes de irse al fondo.
      const s = (k - 0.72) / 0.28;
      cuerpo.rotation.x = 1.35;
      cuerpo.position.y = -1.9 + Math.sin(Math.min(1, s * 1.15) * Math.PI) * 1.25;
      cola.rotation.x = Math.sin(t * 5) * 0.35;
      if (s > 0.82) this.una('fondo', () => this.salpicar(b.position.x, b.position.z, 1.1, 18));
    }
  }

  moverDelfines(v) {
    this.delfines.forEach((d, i) => {
      // Cada uno da tres saltos, un poco después que el anterior.
      const s = (v.t - i * 0.35) / 2.1, n = Math.floor(s), u = s - n;
      d.visible = s > 0 && n < 3;
      if (!d.visible) return;
      const avance = (s - 1.5) * 2, costado = (i - 1) * 0.55, y = Math.sin(u * Math.PI * 2 - 0.35) * 0.72 - 0.05;
      d.position.set(v.x + v.dx * avance + v.dz * costado, y, v.z + v.dz * avance - v.dx * costado);
      d.rotation.set(-Math.cos(u * Math.PI * 2 - 0.35) * 0.95, v.rumbo, 0, 'YXZ');
      if (u > 0.05) this.una(`s${i}${n}`, () => this.salpicar(d.position.x, d.position.z, 0.5, 6));
      if (u > 0.55) this.una(`c${i}${n}`, () => this.salpicar(d.position.x, d.position.z, 0.6, 8));
    });
  }

  // El chorro: bolas de agua que suben apretadas y se abren arriba.
  moverChorro(v, t, fuerza) {
    const x = this.aux;
    this.chorro.visible = fuerza > 0.01;
    if (!this.chorro.visible) return;
    for (let i = 0; i < 130; i++) {
      const u = (t * 1.7 + i / 130) % 1, a = i * 2.4 + t * 2, r = 0.1 + u * u * 0.42 + Math.sin(i * 5.3) * 0.05;
      x.position.set(v.x + Math.cos(a) * r, (1 - (1 - u) ** 1.7) * 3.3 * fuerza * (0.86 + 0.14 * Math.sin(i * 7.1)), v.z + Math.sin(a) * r);
      // Abajo son hilos largos de agua; arriba se abren y se redondean en espuma.
      x.rotation.set(Math.sin(a) * u * 0.5, i, -Math.cos(a) * u * 0.5);
      const g = fuerza * (0.085 + u * 0.055 + (i % 5) * 0.008) * (1 - Math.max(0, u - 0.75) * 3.2);
      x.scale.set(g, g * (3.4 - u * 2.3), g);
      x.updateMatrix();
      this.chorro.setMatrixAt(i, x.matrix);
    }
    this.chorro.instanceMatrix.needsUpdate = true;
  }

  // Gotas sueltas que caen alrededor del chorro.
  lluvia(v, dt) {
    v.gotas = (v.gotas || 0) + dt * 90;
    for (; v.gotas > 1; v.gotas--) {
      const g = this.datosGotas[this.nGota++ % this.datosGotas.length], a = Math.random() * 7, f = azar(0.5, 1.5);
      g.p.set(v.x, azar(0.2, 1.4), v.z);
      g.d.set(Math.cos(a) * f, azar(2.6, 4.2), Math.sin(a) * f);
      g.t = 0; g.s = azar(0.9, 1.9);
    }
  }

  astillar(x, y, z) {
    for (const m of this.astillas) {
      const a = Math.random() * 7, f = azar(0.6, 1.8);
      m.position.set(x, y, z);
      m.userData.d = new THREE.Vector3(Math.cos(a) * f, azar(1.6, 3.4), Math.sin(a) * f);
      m.rotation.set(a, a * 2, 0);
      m.visible = true;
    }
  }

  // Los tiempos, en segundos, de las cuatro partes: chorro, un tentáculo que tantea, dos que atrapan un barco y lo
  // hunden y, desde INICIO, el kraken completo: salen los ocho, asoma la boca, brama, golpea el agua y se va.
  moverKraken(v, t, dt) {
    const o = this.kraken, { boca, coronas, tentaculos } = o.userData.partes, T = v.t, cap = v.cap, entero = cap === 3, k = entero ? Math.max(0, (T - INICIO) / KRAKEN) : 0;
    const una = (de, cuando, clave, fn) => { if (cap === de && T > cuando) this.una(clave, fn); };
    o.visible = true;

    // Antes de cada parte el agua hierve. 1. Revienta en un chorro.
    if (T > HIERVE[cap] && T < HIERVE[cap] + 0.9) { v.hierve = (v.hierve || 0) + dt; if (v.hierve > 0.16) { v.hierve = 0; this.salpicar(v.x + azar(-0.5, 0.5), v.z + azar(-0.5, 0.5), 0.35, 3); } }
    const fuerza = cap === 0 ? tramo(T, 0.7, 1.15) * (1 - tramo(T, 3, 3.7)) : 0;
    this.moverChorro(v, t, fuerza * (1 + Math.sin(t * 17) * 0.05));
    if (fuerza > 0.4) this.lluvia(v, dt);
    una(0, 0.7, 'chorro', () => { this.salpicar(v.x, v.z, 1.8, 24); this.alSonar('chorro'); });
    una(0, 1.7, 'chorro2', () => this.salpicar(v.x, v.z, 2.3, 10));

    const sale = tramo(k, 0.12, 0.27) - tramo(k, 0.82, 0.93);
    boca.visible = sale > 0.01;
    boca.position.y = -1.2 + sale * 1.3 + Math.sin(t * 1.6) * 0.05;
    // Bramido: la boca abierta de par en par y temblando, y todo el mapa que se mueve mientras dura.
    const ruge = entero ? tramo(T, BRAMIDO - 0.1, BRAMIDO + 0.5) * (1 - tramo(T, BRAMIDO + BRAMA - 0.7, BRAMIDO + BRAMA + 0.3)) : 0;
    this.temblor = this.modo === 'calmo' ? 0 : ruge;
    boca.scale.setScalar(1 + ruge * 0.1 + Math.sin(t * 43) * 0.025 * ruge);
    // Apenas inclinada hacia quien juega, para que se vean la garganta y los dientes.
    boca.rotation.set(0.2 + Math.sin(t * 1.1) * 0.05 + ruge * 0.15, Math.sin(t * 0.5) * 0.3, Math.sin(t * 1.3) * 0.05 + Math.sin(t * 37) * 0.04 * ruge);
    // Mordisco: abre despacio y cierra de golpe. Hasta que termina de bramar queda abierta.
    const m = (t * 0.55) % 1, muerde = m < 0.62 ? 0.12 + 0.1 * Math.sin(t * 5) : Math.sin(((m - 0.62) / 0.38) * Math.PI);
    const cierra = T < BRAMIDO + BRAMA ? -0.35 : muerde;
    coronas.forEach(({ dientes, cierre }, i) => { for (const d of dientes) d.rotation.x = -cierre * (0.25 + 0.85 * Math.max(-0.4, cierra)) - i * 0.08; });
    una(3, INICIO + 0.14 * KRAKEN, 'boca', () => this.salpicar(v.x, v.z, 1.7, 30));
    una(3, BRAMIDO, 'ruge', () => { this.salpicar(v.x, v.z, 2.4, 34); this.alSonar('bramido'); });
    una(3, BRAMIDO + 1.5, 'ruge2', () => this.salpicar(v.x, v.z, 3, 24));
    una(3, INICIO + 0.86 * KRAKEN, 'chau', () => { this.salpicar(v.x, v.z, 1.9, 34); this.alSonar('hunde'); });

    // Los dos que atrapan: cuánto están cerrados sobre el barco y cuánto lo levantan.
    const agarra = cap === 2 ? tramo(T, 7.1, 7.9) : 0, alza = tramo(T, 8.4, 9.7), hunde = cap === 2 ? tramo(T, 10.7, 12.3) : 0, manos = [];
    tentaculos.forEach(({ base, huesos, fase }, i) => {
      const mano = cap === 2 && (i === 1 || i === 6), tarde = i === 6 ? 0.2 : 0;
      let s = tramo(k, i * 0.018, 0.13 + i * 0.018);
      if (mano) s = tramo(T, 6.2 + tarde, 7 + tarde) - hunde;
      s -= tramo(k, 0.84 + i * 0.012, 0.95 + i * 0.006);
      // 2. El primero asoma solo, da dos golpes en el agua y se va.
      const tantea = cap === 1 && i === 0, solo = tantea ? tramo(T, 3, 3.8) * (1 - tramo(T, 6.8, 7.6)) : 0;
      s = Math.max(s, solo);
      base.position.y = -2.6 + s * 2.55 - (mano ? agarra * (1 - alza) * 0.45 : 0);
      base.visible = s > 0.01;
      // Golpe: el tentáculo se estira y cae contra el agua, uno por vez.
      const g = tantea ? (T < 5.4 ? T - 4.2 : T - 5.5) / 0.9 : k > 0.4 && k < 0.8 ? ((k - 0.4) / 0.1 - (i % 4)) : -1;
      const pega = g > 0 && g < 1 && (i % 2 || tantea) ? Math.sin(g * Math.PI) ** 2 : 0;
      huesos.forEach((h, j) => {
        const u = j / huesos.length, f = mano ? agarra : 0;
        const libre = (j ? -0.03 - u * 0.3 : 0.3) + Math.sin(t * 2 - j * 0.45 + fase) * (0.05 + u * 0.17) + pega * (j < 6 ? 0.24 : 0.12);
        const preso = (j ? -0.3 + alza * 0.09 - (j > 7 ? 0.25 : 0) : alza * 0.08) + Math.sin(t * 9 + j) * 0.012;
        h.rotation.x = libre * (1 - f) + preso * f;
        h.rotation.z = Math.sin(t * 1.5 - j * 0.5 + fase * 1.7) * (0.04 + u * 0.12) * (1 - f * 0.85);
      });
      if (mano) una(2, 6.25 + tarde, 't' + i, () => { this.salpicar(...this.alMundo(base), 1, 12); this.alSonar('tentaculo'); });
      else if (k > 0.02 + i * 0.018) this.una('t' + i, () => this.salpicar(...this.alMundo(base), 0.7, 7));
      if (tantea) una(1, 3.05, 'solo', () => { this.salpicar(...this.alMundo(base), 1.1, 14); this.alSonar('tentaculo'); });
      if (pega > 0.9) this.una(tantea ? (T < 5.4 ? 'golpe' : 'golpe2') : 'g' + i, () => { this.salpicar(...this.alMundo(base, 1.5), 1.4, 16); this.alSonar('golpe'); });
      if (tantea) una(1, 7.1, 'seva', () => this.salpicar(...this.alMundo(base), 0.9, 12));
      if (mano) { base.updateWorldMatrix(true, true); manos.push(new THREE.Vector3().setFromMatrixPosition(huesos[7].matrixWorld)); }
    });

    // 3. El barco llega navegando, queda atrapado, sube por el aire y se lo llevan al fondo.
    if (cap !== 2) return;
    const b = v.barco, ll = Math.min(1, Math.max(0, (T - 1.2) / 5.6)), falta = (1 - ll) ** 1.6 * 5.2;
    b.visible = T > 1.2 && hunde < 1;
    if (b.visible) {
      const alto = (manos[0].y + manos[1].y) / 2 - 0.5, w = tramo(T, 7.8, 8.4), nada = 0.02 + Math.sin(t * 2.2) * 0.03;
      const y = nada + (Math.max(nada, alto) - nada) * w;
      b.position.set(v.x - v.dx * falta, y - hunde * hunde * 3, v.z - v.dz * falta);
      const susto = w * (1 - hunde);
      b.rotation.set(Math.sin(t * 2) * 0.07 + Math.sin(t * 13) * 0.09 * susto, v.rumbo - Math.PI / 2 + Math.sin(t * 5) * 0.12 * susto, Math.sin(t * 1.6) * 0.05 + 0.22 * susto + hunde * 0.9, 'YXZ');
      b.scale.setScalar(2.1 * tramo(T, 1.2, 1.9));
      v.espuma = (v.espuma || 0) + dt;
      if (falta > 0.4 && v.espuma > 0.3) { v.espuma = 0; this.salpicar(b.position.x - v.dx * 0.5, b.position.z - v.dz * 0.5, 0.3, 2); }
    }
    una(2, 7.8, 'atrapa', () => { this.salpicar(v.x, v.z, 1.3, 18); this.astillar(v.x, 0.5, v.z); this.alSonar('barco'); });
    una(2, 10.6, 'parte', () => { this.astillar(v.x, 0.9, v.z); this.salpicar(v.x, v.z, 1.2, 16); this.alSonar('barco'); });
    una(2, 11.5, 'traga', () => { this.astillar(v.x, 0.1, v.z); this.salpicar(v.x, v.z, 1.9, 30); this.alSonar('hunde'); });
  }

  alMundo(base, lejos = 0) {
    const v = new THREE.Vector3(0, 0, lejos).applyMatrix4(base.matrixWorld);
    return [v.x, v.z];
  }

  irse() {
    this.visita = null;
    this.falta = azar(9, 17);
    for (const o of [this.ballena, ...this.delfines, this.kraken, this.chorro, ...this.astillas, ...Object.values(this.barcos)]) o.visible = false;
    this.temblor = 0;
  }

  cuadro(t, dt, cam, ver) {
    this.g.visible = ver;
    this.uBravo.value = ver ? 1 : 0;
    if (!ver) { this.temblor = 0; return; }
    for (const o of this.olas) {
      o.k += dt / o.dur;
      if (o.k >= 1) { o.k = 0; this.nuevaOla(o); }
      const r = 15.5 + (o.hasta - 15.5) * o.k, alto = tramo(o.k, 0, 0.35) * (1 - tramo(o.k, 0.84, 1));
      o.g.position.set(Math.cos(o.a) * r, -0.05, Math.sin(o.a) * r);
      o.g.rotation.y = Math.atan2(-Math.cos(o.a), -Math.sin(o.a));
      o.g.scale.set(o.s, Math.max(0.001, alto * o.s), o.s);
      o.espuma.opacity = 0.85 * tramo(o.k, 0.25, 0.6) * (1 - tramo(o.k, 0.9, 1));
      o.estela.opacity = 0.2 * tramo(o.k, 0.45, 0.8) * (1 - tramo(o.k, 0.92, 1));
    }
    const x = this.aux;
    this.datosRizos.forEach((r, i) => {
      r.k += dt / r.dur;
      if (r.k >= 1) { r.k = 0; this.nuevoRizo(r); }
      const s = Math.sin(r.k * Math.PI) * r.s, av = r.k * 0.9;
      x.position.set(r.x + Math.sin(r.giro) * av, 0.05, r.z + Math.cos(r.giro) * av);
      x.rotation.set(0, r.giro, 0);
      x.scale.set(s, Math.max(0.001, s), s);
      x.updateMatrix();
      this.rizos.setMatrixAt(i, x.matrix);
    });
    this.rizos.instanceMatrix.needsUpdate = true;
    x.rotation.set(0, 0, 0);
    this.datosGotas.forEach((g, i) => {
      if (g.t < 1.6) { g.t += dt; g.d.y -= 5.2 * dt; g.p.addScaledVector(g.d, dt); }
      x.position.copy(g.p);
      x.scale.setScalar(g.t < 1.6 && g.p.y > -0.05 ? g.s : 0.0001);
      x.updateMatrix();
      this.gotas.setMatrixAt(i, x.matrix);
    });
    this.gotas.instanceMatrix.needsUpdate = true;
    for (const o of this.aros) {
      o.t += dt;
      o.m.visible = o.t < 1.8;
      if (!o.m.visible) continue;
      o.m.scale.setScalar((0.25 + o.t * 0.75) * o.r);
      o.m.material.opacity = 0.7 * (1 - o.t / 1.8);
    }
    for (const m of this.astillas) {
      if (!m.visible) continue;
      const d = m.userData.d;
      d.y -= 5.2 * dt;
      m.position.addScaledVector(d, dt);
      m.rotation.x += dt * 7; m.rotation.z += dt * 5;
      if (m.position.y < -0.1) m.visible = false;
    }
    if (!this.visita) {
      this.falta -= dt;
      // El kraken no viene por tiempo: sale cuando la partida llega a la etapa que sigue. Entre medio pasan ballenas y delfines.
      if (this.capitulo < this.hasta) this.llega('kraken', cam);
      else {
        if (this.falta > 0) return;
        if (!this.bolsa.length) this.bolsa = ['ballena', 'delfines', 'delfines'];
        this.llega(this.bolsa.shift(), cam);
      }
    }
    const v = this.visita;
    v.t += dt;
    if (v.t >= v.dur) return this.irse();
    if (v.cual === 'ballena') this.moverBallena(v, t);
    else if (v.cual === 'delfines') this.moverDelfines(v);
    else this.moverKraken(v, t, dt);
  }
}
