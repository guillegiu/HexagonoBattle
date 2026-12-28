// Las escenas de la tienda: cada objeto en su lugar, listo para mirarlo de cerca, y la versión chica para la grilla.
// armar(id, parte, o) devuelve { escena, cuadro(t, dt), enc, quitar() }. enc: { mira, radio o lejos, alto, giro, vueltas, fov }; repetir() vuelve a mostrar lo que pasa.
// o: { r: dibujante, color, sonido }. Los sonidos solo se usan cuando la parte tiene algo que se mueve.
import * as THREE from 'three';
import { CARITAS, CIVS, TERRENOS } from '../juego/consts.js';
import { OBJETOS } from '../juego/catalogo.js';
import { crearAdornos, crearBarco, crearCaminante, crearPuerto, FICHA_Z } from './piezas.js';
import { crearConstruccion } from './construcciones.js';
import { crearCaminoNuevo } from './caminos.js';
import { ESCALA, PUNTA_GRANDE, radioDe } from './despejar.js';
import { nacer } from './apariciones.js';
import { mudar } from './mudanzas.js';
import { crearPasarela } from './puertos.js';
import { nacerPuerto } from './puertos-nacer.js';
import { BLOQUEOS, crearBloqueoNuevo } from './bloqueos.js';
import { FUTUROS, crearFuturo } from './futuros.js';
import { MARES, ponerMar } from './mares.js';
import { crearFicha, letraLista } from './fichas.js';
import { TEMAS_DADO } from './dadostema.js';
import { Dados } from './dados3d.js';
import { OBRAS } from './reliquias.js';
import { VIAJEROS } from './viajeros.js';
import { tropa } from './huestes.js';
import { M } from './modelos.js';
import { casilla, objeto3d } from './objetos3d.js';
import { RETRATOS, crearRetrato } from './retratos.js';
import { TERR, lugares, isla, cielo, luces, agua, nubes, motas, malla, mate, oro } from './portadas.js';

const ALTO = 0.2, TAU = Math.PI * 2, W = Math.sqrt(3);
const LUZ = { comun: 0xe8d8b4, raro: 0x5fb4f0, epico: 0xb070ea, legendario: 0xffb52e };
const grupo = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const sombras = g => g.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
const mezcla = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();

// Lo mínimo del mundo del juego que piden las apariciones y las mudanzas.
class Mundito {
  constructor(r, escena) { this.r = r; this.piezas = grupo(escena); this.anims = []; this.tiempo = 0; }
  animar(dur, fn) { this.anims.push({ t: 0, dur, fn }); }
  sacarPieza(o) { o.removeFromParent(); o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); }
  cuadro(dt) { this.tiempo += dt; const l = this.anims; this.anims = []; for (const a of l) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(k); if (k < 1) this.anims.push(a); } }
}
function base() {
  const escena = new THREE.Scene(), v = [];
  return { escena, v, quitar() { escena.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); for (const x of [m.material].flat()) if (x) { if (x.map) x.map.dispose(); x.dispose(); } if (m.isLight && m.shadow && m.shadow.map) m.shadow.map.dispose(); }); } };
}

// ---- Salón: un pedestal con la luz de la rareza, para lo que se mira de a uno.
function salon(id, { suelo = -1.25, ancho = 1.15 } = {}) {
  const b = base(), e = b.escena, c = LUZ[(OBJETOS[id] || { rareza: id.startsWith('cofre:') ? 'legendario' : 'comun' }).rareza];
  cielo(e, mezcla(c, 0x0e0a10, 0.84), mezcla(c, 0x1c120c, 0.72), 0.75);
  luces(e, { sol: 0xfff0d6, fuerza: 3.3, de: [3.5, 7, 5.5], hemi: [mezcla(c, 0xffffff, 0.72), 0x5a4632, 1.55], lado: 3.4 });
  const contra = new THREE.DirectionalLight(c, 2.2); contra.position.set(-4, 3.5, -5); e.add(contra);
  const piedra = mate(0x4a3a30), g = grupo(e, 0, suelo, 0);
  malla(g, new THREE.CylinderGeometry(ancho * 1.02, ancho * 1.16, 0.3, 6), piedra, 0, -0.15); malla(g, new THREE.CylinderGeometry(ancho * 1.06, ancho * 1.06, 0.07, 6), oro(), 0, -0.07); malla(g, new THREE.CylinderGeometry(ancho * 1.3, ancho * 1.5, 0.3, 6), mate(0x33271f), 0, -0.48);
  malla(g, new THREE.CylinderGeometry(ancho * 1.34, ancho * 1.34, 0.05, 6), oro(), 0, -0.34);
  malla(e, new THREE.CircleGeometry(30, 40).rotateX(-Math.PI / 2), mate(mezcla(c, 0x1a120e, 0.9), { flatShading: false }), 0, suelo - 0.63).castShadow = false;
  // Halo detrás de la pieza (opaco y primero en dibujarse, para no lavarla) y motas que suben.
  const l = document.createElement('canvas'), x = l.getContext('2d'); l.width = l.height = 256;
  const q = x.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [p, a] of [[0, 0.85], [0.3, 0.42], [0.65, 0.12], [1, 0]]) q.addColorStop(p, `rgba(255,255,255,${a})`); x.fillStyle = q; x.fillRect(0, 0, 256, 256);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(l), color: new THREE.Color(c).multiplyScalar(0.42), depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(6); halo.renderOrder = -1; e.add(halo);
  const m = grupo(e, 0, suelo, 0); motas(m, b.v, 46, 2.6, 4, c, 0.075);
  return { ...b, suelo };
}
// ---- Paisaje: la isla o un pedazo, con mar, cielo y nubes.
function paisaje({ arriba = 0x3f86c4, abajo = 0xffd9a8, mar = 0x2a86a6, lado = 4.4, sol = 0xffdcae, nubesR = [5, 8], nivel = -0.12, cuantas = 6 } = {}) {
  const b = base(), e = b.escena;
  cielo(e, arriba, abajo, 0.45); e.fog = new THREE.Fog(abajo, 16, 48);
  luces(e, { sol, fuerza: 3.4, de: [-5, 8, 5], hemi: [0xd4e8ff, 0x8a6a4a, 1.5], lado });
  agua(e, b.v, mar, 90, 70, nivel, 0.05);
  if (cuantas) nubes(e, b.v, cuantas, { radio: nubesR, alto: [2.2, 3.4], talla: 0.45, color: 0xfff4e6 });
  return b;
}
const cerrar = (b, enc, mas = {}) => ({ escena: b.escena, enc, quitar: b.quitar, cuadro: (t, dt) => { for (const f of b.v) f(t, dt); }, ...mas });
const vivo = (b, o) => { if (o.userData.animar) b.v.push(o.userData.animar); return o; };
// Algo que pasa, descansa y vuelve a pasar. pasa(primera) devuelve cuánto dura.
function ciclo(b, pasa, descanso = 2.4) {
  let falta = 0.7, primera = true;
  b.v.push((t, dt) => { falta -= dt; if (falta <= 0) { falta = pasa(primera) + descanso; primera = false; } });
  return () => { falta = 0; primera = true; };
}

// ---- Imperios
const punta = i => { const a = (i * 60 + 30) * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; };
function reino(civ, color) {
  const b = paisaje({ arriba: mezcla(color, 0x3f86c4, 0.75), abajo: mezcla(color, 0xffe2b8, 0.82), lado: 4.2 }), e = b.escena, terr = ['bosque', 'campos', 'montana', 'pradera', 'barrial', 'bosque'];
  const nivel = i => (i % 2 ? 1 : 2);
  lugares(1).forEach(([x, z, anillo], k) => {
    let cosa;
    if (!anillo) { cosa = new THREE.Group(); const o = grupo(cosa); OBRAS[civ](o, M(color), b.v); o.scale.setScalar(0.5); }
    else {
      // Los adornos dejan lugar a los pueblos y ciudades que tocan esta casilla.
      const zonas = Array.from({ length: 6 }, (_, i) => { const [px, pz] = punta(i); return [px - x, pz - z, radioDe(nivel(i))]; }).filter(([a, c]) => Math.hypot(a, c) < 1.05);
      cosa = crearAdornos(terr[(k - 1) % 6], Math.random, zonas);
    }
    const c = casilla(anillo ? terr[(k - 1) % 6] : 'pradera', null, cosa); c.position.set(x, 0, z); if (anillo) sombras(c); e.add(vivo(b, c));
  });
  for (let i = 0; i < 6; i++) {
    const [x, z] = punta(i), [x2, z2] = punta(i + 1), o = vivo(b, crearConstruccion(civ, nivel(i), color)); o.position.set(x, ALTO, z); o.scale.setScalar(ESCALA[nivel(i)]); sombras(o); e.add(o);
    const c = vivo(b, crearCaminoNuevo(civ, color, i % 2 === 0)); c.userData.recortar(nivel(i), nivel(i + 1), PUNTA_GRANDE); c.position.set((x + x2) / 2, ALTO, (z + z2) / 2); c.rotation.y = -Math.atan2(z2 - z, x2 - x); sombras(c); e.add(c);
  }
  const barco = crearBarco(civ, color); barco.scale.setScalar(1.7); sombras(barco); e.add(barco);
  b.v.push(t => { const a = t * 0.13; barco.position.set(Math.cos(a) * 3.7, -0.06 + Math.sin(t * 1.4) * 0.03, Math.sin(a) * 3.7); barco.rotation.set(0, -a - Math.PI / 2, Math.sin(t * 1.1) * 0.05); });
  return cerrar(b, { mira: [0, 0.35, 0], radio: 2.75, alto: 0.6, giro: 0.4, vueltas: 0.09 });
}
// Un pueblo, una ciudad o un camino que nace con la aparición de su imperio y queda a la vista.
function nace(civ, tipo, { r, color, sonido }) {
  const b = paisaje({ arriba: mezcla(color, 0x3f86c4, 0.75), abajo: mezcla(color, 0xffe2b8, 0.82), lado: 2.4, nubesR: [4, 7] }), e = b.escena, m = new Mundito(r, e), ciudad = tipo === 'ciudad';
  lugares(1).forEach(([x, z, anillo], i) => { const c = casilla(anillo ? TERR[i] : 'pradera', null, anillo ? null : new THREE.Group()); c.position.set(x, 0, z); sombras(c); e.add(vivo(b, c)); });
  // Un camino se entiende uniendo dos pueblos.
  if (tipo === 'camino') for (const x of [-0.5, 0.5]) { const o = vivo(b, crearConstruccion(civ, 1, color)); o.position.set(x, ALTO, 0); o.scale.setScalar(ESCALA[1] * 0.8); sombras(o); e.add(o); }
  let vivas = [];
  const poner = (nivel, x) => { const o = nivel ? crearConstruccion(civ, nivel, color) : crearCaminoNuevo(civ, color, true), k = nivel ? ESCALA[nivel] : 1; if (!nivel) o.userData.recortar(1, 1, PUNTA_GRANDE); o.position.set(x, ALTO, 0); o.scale.setScalar(k); sombras(o); m.piezas.add(o); vivas.push(o); return [o, k]; };
  b.v.push((t, dt) => { m.cuadro(dt); for (const o of vivas) if (o.userData.animar) o.userData.animar(t); });
  const repetir = ciclo(b, primera => {
    if (m.anims.length) return 0.4; // todavía está naciendo la anterior
    for (const o of vivas) m.sacarPieza(o); vivas = [];
    const previo = ciudad ? poner(1, 0)[0] : null, [o, escala] = poner({ aldea: 1, ciudad: 2, camino: 0 }[tipo], 0);
    const dura = nacer(m, civ, tipo, o, { escala, r: ciudad ? radioDe(2) : tipo === 'aldea' ? radioDe(1) : 0, color, previo, alTerminar: () => { vivas = vivas.filter(q => q !== previo); } });
    if (primera && sonido) sonido.aparicion(civ, tipo, dura);
    return dura;
  }, 6);
  return cerrar(b, { mira: [0, ciudad ? 0.52 : tipo === 'camino' ? 0.3 : 0.42, 0], radio: ciudad ? 0.98 : tipo === 'camino' ? 0.95 : 0.82, alto: 0.42, giro: 0.5, vueltas: 0.12 }, { repetir });
}
// Su soldado y las dos criaturas que solo ese imperio tiene en los caminos.
function guerreros(id, civ, color) {
  const b = salon(id, { suelo: -1.1, ancho: 2.3 }), e = b.escena;
  const parar = (o, x, z, alto, giro) => { const c = new THREE.Box3().setFromObject(o), s = c.getSize(new THREE.Vector3()), k = Math.min(alto / s.y, 1.7 / Math.max(s.x, s.z)), q = grupo(e, x, b.suelo, z), m = c.getCenter(new THREE.Vector3()); o.position.set(-m.x, -c.min.y, -m.z); const w = grupo(q); w.add(o); w.scale.setScalar(k); q.rotation.y = -Math.PI / 2 + giro; sombras(q); };
  const s = tropa(civ).crear(M(color)); s.gesto(0); parar(s.grupo, 0, 0.75, 2, 0.1); b.v.push(t => s.gesto(t * 0.22));
  VIAJEROS[civ].slice(0, 2).forEach((v, i) => { const c = crearCaminante(v, M(color)); c.andar(0, 0); parar(c.g, i ? 1.5 : -1.5, -0.35, 1.6, i ? -0.35 : 0.45); b.v.push(t => c.andar(t, 0)); });
  return cerrar(b, { mira: [0, -0.35, 0], radio: 2.15, alto: 0.16, giro: 0, vaiven: 0.5 });
}
function reliquia(id, civ, color) {
  const b = salon(id, { suelo: -0.95, ancho: 1.5 }), o = grupo(b.escena, 0, b.suelo, 0); OBRAS[civ](o, M(color), b.v); for (const f of b.v) f(0, 0);
  const c = new THREE.Box3().setFromObject(o), s = c.getSize(new THREE.Vector3()), k = Math.min(2.2 / s.y, 2.3 / Math.max(s.x, s.z)); o.scale.setScalar(k); sombras(o);
  return cerrar(b, { mira: [0, b.suelo + s.y * k * 0.4, 0], radio: 1.75, alto: 0.24, giro: 0.45, vueltas: 0.22 });
}
function barco(civ, color) {
  const b = paisaje({ lado: 2.6 }), o = crearBarco(civ, color), g = grupo(b.escena), c = new THREE.Box3().setFromObject(o), s = c.getSize(new THREE.Vector3()), k = 1.7 / Math.max(s.x, s.y, s.z);
  o.scale.multiplyScalar(k); sombras(o); g.add(o); b.v.push(t => { g.position.y = -0.1 + Math.sin(t * 1.3) * 0.05; g.rotation.set(Math.sin(t * 0.9) * 0.04, 0, Math.sin(t * 1.1) * 0.06); });
  const lejos = grupo(b.escena, -7, 0, -9); isla(lejos, b.v, 1);
  return cerrar(b, { mira: [0, s.y * k * 0.36, 0], radio: 1.35, alto: 0.24, giro: 0.6, vueltas: 0.14 });
}

// El puerto propio de un imperio, unido a su pueblo o a su ciudad. Con nace, se transforma a la vista una y otra vez.
function puerto(civ, color, parte, { r, sonido }) {
  const nivel = parte === 'ciudad' ? 2 : 1, aparece = parte === 'nace', b = paisaje({ lado: 2.6, nubesR: [4, 7], nivel: -0.03 }), e = b.escena, m = new Mundito(r, e), X = -0.3 - radioDe(nivel) * 0.5;
  for (const [i, z] of [-W / 2, W / 2].entries()) { const c = casilla(i ? 'pradera' : 'bosque'); c.position.set(-1.5, 0, z); sombras(c); e.add(vivo(b, c)); }
  const o = vivo(b, crearConstruccion(civ, nivel, color)); o.position.set(X, ALTO, 0); o.scale.setScalar(ESCALA[nivel]); sombras(o); e.add(o);
  const pie = malla(e, new THREE.CylinderGeometry(radioDe(nivel) + 0.05, radioDe(nivel) + 0.14, ALTO + 0.08, 20), mate(0xd9c48e), X, ALTO / 2 - 0.05); pie.receiveShadow = true;
  const tabla = q => { const x0 = X + radioDe(nivel) - 0.03, largo = 0.16 - x0, baja = ALTO + 0.035 - 0.142; q.position.set(x0, ALTO + 0.035, 0); q.rotation.z = -Math.atan2(baja, largo); m.piezas.add(q); return q; }, medida = Math.hypot(0.16 - X - radioDe(nivel) + 0.03, 0.093);
  let muelle = null, paso = null;
  const armarlo = viste => { if (muelle) m.sacarPieza(muelle); if (paso) m.sacarPieza(paso); paso = null; muelle = crearPuerto(OBJETOS[`puerto:${civ}`] ? 'madera' : 'piedra', 0.35); m.piezas.add(muelle); if (viste) { muelle.userData.vestir({ civ, color, nivel }); paso = tabla(crearPasarela(civ, color, medida)); } };
  armarlo(!aparece);
  b.v.push((t, dt) => { m.cuadro(dt); muelle.userData.animar(t, dt); });
  const enc = { mira: [0.55, 0.2, 0], radio: nivel === 2 ? 1.75 : 1.65, alto: 0.55, giro: 0.35, vaiven: 0.3 };
  if (!aparece) return cerrar(b, enc);
  const repetir = ciclo(b, primera => {
    if (m.anims.length) return 0.4;
    armarlo(false);
    const dura = nacerPuerto(m, { civ, color, nivel }, muelle), q = paso = tabla(crearPasarela(civ, color, medida));
    q.scale.x = 0.001; m.animar(dura * 0.2, k => { q.scale.x = Math.max(0.001, k); });
    if (primera && sonido) sonido.aparicion(civ, 'camino', dura);
    return dura;
  }, 5);
  return cerrar(b, enc, { repetir });
}

// ---- Mapas: el mar de verdad, con su historia, sobre un mundo sin partida.
const FORMA = lugares(2);
// etapa: cuántos momentos de su historia ya pasaron.
function mapa(id, etapa = 0) {
  const d = MARES.find(x => x.id === id), b = base(), e = b.escena, isl = grupo(e), playa = new THREE.Color();
  e.background = new THREE.Color(d.cielo); e.fog = new THREE.Fog(d.cielo, ...d.niebla);
  const sol = new THREE.DirectionalLight(d.sol[0], d.sol[1]); sol.position.set(-7, 14, 6); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -0.001; Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
  const hemi = new THREE.HemisphereLight(...d.hemi); e.add(sol, hemi);
  isla(isl, b.v, 2);
  const mundo = { estado: { puertos: [], casillas: FORMA.map(([x, z]) => ({ x, z })) }, escena: e, sol, hemi, playa: { color: playa }, espumas: [], mar: {}, puertos: [], muestra: true, jugando: () => false };
  const mar = ponerMar(mundo, id), s = mar.secuencia; mar.alcance(...d.niebla);
  isl.traverse(m => { if (m.isMesh && m.geometry.type === 'CylinderGeometry' && m.geometry.parameters.radiusBottom === 1.2) m.material.color.copy(playa); });
  b.v.push(t => mar.cuadro(t));
  if (s && etapa) s.dejar(etapa);
  if (s) for (let i = 0; i < 2; i++) mar.cuadro(2 + i * 0.05);
  const vista = d.vista || [0, 0.62, 0.78, 24], v = new THREE.Vector3(...vista.slice(0, 3));
  const enc = { mira: [0, 0, 0], lejos: vista[3] * 0.92, alto: Math.atan2(v.y, Math.hypot(v.x, v.z)), giro: Math.atan2(v.x, v.z), vaiven: 0.35, fov: 42 };
  return { escena: e, enc, cuadro: (t, dt) => { for (const f of b.v) f(t, dt); }, quitar() { mar.quitar(); b.quitar(); } };
}

// ---- Hexágonos
function enLaIsla(terreno, v) {
  const b = paisaje({ lado: 5 });
  FORMA.forEach(([x, z], i) => { const suyo = i % 5 === 0, c = casilla(suyo ? terreno : TERR.filter(k => k !== terreno)[i % 13], suyo ? v : null); c.position.set(x, 0, z); if (!suyo) sombras(c); b.escena.add(c); if (c.userData.animar) { const f = c.userData.animar; b.v.push((t, dt) => f(t, dt)); } });
  return cerrar(b, { mira: [0, 0, 0], radio: 3.6, alto: 0.72, giro: 0.3, vueltas: 0.07 });
}
function casillaSola(terreno, v) {
  const b = paisaje({ lado: 2.2, nubesR: [4, 7] }), c = casilla(terreno, v); b.escena.add(c); if (c.userData.animar) b.v.push((t, dt) => c.userData.animar(t, dt));
  return cerrar(b, { mira: [0, 0.28, 0], radio: 1.12, alto: 0.66, giro: 0.5, vueltas: 0.16 });
}

// ---- Amenazas
function amenaza(id, mueve, { r, sonido }) {
  const d = BLOQUEOS.find(x => x.id === id), b = paisaje({ arriba: 0x4a5f86, abajo: 0xe8b890, sol: 0xffd0a0, lado: mueve ? 3.6 : 2.2, nubesR: [4.5, 8] }), e = b.escena, m = new Mundito(r, e), alta = ['dragon', 'tornado'].includes(id);
  const cerco = crearBloqueoNuevo(d), sitios = [{ x: -W, z: 0 }, { x: W, z: 0 }]; sombras(cerco);
  b.v.push((t, dt) => { m.cuadro(dt); cerco.userData.animar?.(t, dt); });
  if (!mueve) { e.add(casilla('pradera', null, new THREE.Group())); cerco.position.y = ALTO; m.piezas.add(cerco); return cerrar(b, { mira: [0, alta ? 0.75 : 0.42, 0], radio: alta ? 1.6 : 1.14, alto: 0.5, giro: 0.3, vueltas: 0.14 }); }
  lugares(1).forEach(([x, z], i) => { const libre = Math.abs(z) < 0.1 && Math.abs(x) > 1, c = casilla(libre ? 'pradera' : TERR[i], null, libre ? new THREE.Group() : null); c.position.set(x, 0, z); sombras(c); e.add(vivo(b, c)); });
  let en = 0, yendo = false, cuando = 0; cerco.position.set(sitios[0].x, ALTO, 0); m.piezas.add(cerco);
  const repetir = ciclo(b, primera => {
    if (yendo) return 0.4;
    yendo = true; const de = sitios[en]; en = 1 - en; cuando = m.tiempo;
    mudar(m, cerco, id, de, sitios[en], { suena: (q, fase) => { if (primera && sonido) sonido.amenaza(id, fase); }, alTerminar: () => { yendo = false; } });
    return Math.max(...m.anims.map(a => a.dur));
  });
  return cerrar(b, { mira: [0, 0.4, 0], radio: 2.5, alto: 0.55, giro: 0.25, vaiven: 0.25 }, { repetir });
}

// ---- Fichas de números
async function fichas(id, v, parte) {
  await letraLista(v);
  if (parte === 'puestas') {
    const b = paisaje({ lado: 5 }), N = [8, 5, 10, 3, 6, 9, 4, 11, 2, 12, 5, 9, 4, 10, 3, 8, 11, 6, 12];
    FORMA.forEach(([x, z], i) => { const c = casilla(TERR[i]); c.position.set(x, 0, z); sombras(c); b.escena.add(vivo(b, c)); if (TERR[i] === 'desierto') return; const f = crearFicha(v, N[i]); f.position.set(x, ALTO + 0.03, z + FICHA_Z); f.scale.setScalar(1.15); b.escena.add(f); });
    return cerrar(b, { mira: [0, 0, 0], radio: 3.5, alto: 0.95, giro: 0, vaiven: 0.3 });
  }
  const b = salon(id, { suelo: -1.15, ancho: 1.9 }), todas = parte === 'todas', L = todas ? [2, 3, 4, 5, 6, 8, 9, 10, 11, 12] : [8, 5];
  L.forEach((n, i) => {
    const g = grupo(b.escena), f = crearFicha(v, n); f.rotation.x = Math.PI / 2; g.add(f); g.scale.setScalar(todas ? 1.5 : 2.7);
    if (todas) g.position.set((i % 5 - 2) * 0.86, i < 5 ? 0.45 : -0.42, 0); else g.position.set(i ? 0.62 : -0.62, i ? -0.2 : 0.12, i ? -0.1 : 0.15);
    const y = g.position.y; b.v.push(t => { g.position.y = y + Math.sin(t * 1.3 + i) * 0.03; g.rotation.y = Math.sin(t * 0.8 + i * 0.5) * 0.4; });
  });
  return cerrar(b, { mira: [0, 0, 0], radio: todas ? 2.15 : 1.35, alto: 0.08, giro: 0, vaiven: 0.3 });
}

// ---- Dados
let cubilete = null;
function tirada(id, { sonido }) {
  cubilete = cubilete || new Dados(); const D = cubilete; D.escena.background = new THREE.Color(0x3a2618);
  const cam = new THREE.PerspectiveCamera(25, 1, 0.1, 60); cam.position.set(0, 13, 9.5); cam.lookAt(0, 0, 0.2);
  if (D.listo) D.listo(); D.activo = false; D.alDespertar = null;
  let falta = 0.4, primera = true, t2 = 0;
  return { escena: D.escena, enc: null, cam, quitar() { D.activo = false; for (const d of D.dados) d.visible = false; D.estela.apagar(); D.velo.visible = false; }, repetir() { falta = 0; primera = true; },
    cuadro(t, dt) {
      t2 += dt;
      if (D.activo) { D.cuadro(dt); return; }
      falta -= dt; if (falta > 0) return; falta = 0.9;
      const suena = primera && sonido; D.alDespertar = suena ? q => sonido.dadoUno(q) : null; if (suena) sonido.dados(); primera = false;
      D.lanzar([1, 2 + Math.floor(Math.random() * 5)], id);
    } };
}

// ---- Una pieza suelta sobre el pedestal
async function sola(id, enc, op) {
  const b = salon(id, op), o = await objeto3d(id), g = grupo(b.escena); sombras(o.g); g.add(o.g); g.rotation.x = Math.max(0, o.tilt - (enc.alto || 0));
  // Las caritas son claras y planas: con toda la luz de la vitrina se lavan.
  if (CARITAS[id.split(':')[0]]) o.g.traverse(m => { if (m.isMesh) m.material = [m.material].flat().map(x => { const q = x.clone(); q.color.multiplyScalar(0.5); return q; }); if (m.isMesh && m.material.length === 1) m.material = m.material[0]; });
  b.v.push(t => { for (const f of o.vivos) f(t); g.position.y = Math.sin(t * 1.2) * 0.04; });
  return { ...cerrar(b, enc), quitar() { o.quitar(); b.quitar(); } };
}
// El cofre de la tienda, con algunas de las cosas que pueden salir dándole vueltas.
// Las primeras seis que estén en el mercado: lo apagado no se muestra.
const MUESTRAS = ['dado:lava', 'retrato:dragon', 'montana:volcan', 'risa:orcos', 'bandidos:aranas', 'ficha:oro', 'dado:hielo', 'retrato:ballena', 'ficha:muertos', 'enojo:elfos', 'bandidos:goblins', 'retrato:abeja'];
let fuera = [];
export const sinMuestras = ids => { fuera = ids; };
async function cofre(id) {
  const b = salon(id, { suelo: -0.95, ancho: 1.5 }), [c, ...L] = await Promise.all([id, ...MUESTRAS.filter(x => OBJETOS[x] && !fuera.includes(x)).slice(0, 6)].map(x => objeto3d(x))), g = grupo(b.escena);
  g.add(c.g); g.scale.setScalar(1.1); const caja = new THREE.Box3().setFromObject(g); g.position.y = b.suelo - caja.min.y; sombras(g);
  b.v.push(t => { const u = (t % 4.5) / 0.6; g.rotation.z = u < 1 ? Math.sin(u * 25) * 0.035 * (1 - u) : 0; });
  const P = L.map((o, i) => { const p = grupo(b.escena), q = grupo(p); q.add(o.g); q.rotation.x = o.tilt * 0.6; p.scale.setScalar(0.44); sombras(p); return { p, q, o, a: i / L.length * TAU }; });
  b.v.push(t => { for (const { p, q, o, a } of P) { const w = a + t * 0.32; p.position.set(Math.cos(w) * 1.95, 0.75 + Math.sin(w * 2 + a) * 0.18 - Math.sin(w) * 0.55, Math.sin(w) * 1.3); q.rotation.y = o.vaiven ? Math.sin(t * 0.8 + a) * 0.4 : t * 0.6 + a; for (const f of o.vivos) f(t); } });
  return { ...cerrar(b, { mira: [0, 0.15, 0], radio: 2.45, alto: 0.2, giro: 0, vaiven: 0.12 }), quitar() { for (const o of [c, ...L]) o.quitar(); b.quitar(); } };
}
// Un pack de imperio: su tierra con sus construcciones, y en el aire los dados, las fichas, las caritas y los retratos que trae.
// ancho: repartido a lo largo, para el cartel de la tienda; si no, en ronda, para la vitrina.
const AIRE = {
  muertos: { arriba: 0x14262c, abajo: 0x5f9a78, mar: 0x1c4a48, sol: 0xd8ffd8 }, elfos: { arriba: 0x2f7f8c, abajo: 0xffe3a6, mar: 0x2b8a8e, sol: 0xfff0c0 }, orcos: { arriba: 0x5a2c30, abajo: 0xffab62, mar: 0x3a5a66, sol: 0xffc890 },
};
const CARAS = { muertos: ['esqueleto', 'parca'], elfos: ['elfo', 'ent'], orcos: ['orco', 'goblin'] };
async function pack(civ, ancho) {
  const color = CIVS[civ].color, b = paisaje({ ...AIRE[civ], lado: 5.5, cuantas: 0 }), e = b.escena;
  // Las casillas de adelante quedan libres para lo construido; las de atrás llevan su bosque y su montaña.
  FORMA.forEach(([x, z], i) => { const llano = z > -1 && Math.abs(x) < 3, c = casilla(llano ? 'pradera' : ['bosque', 'montana', 'campos', 'bosque', 'barrial'][i % 5], null, llano ? new THREE.Group() : null); c.position.set(x, 0, z); sombras(c); e.add(vivo(b, c)); });
  const parar = (o, x, z, alto, giro = 0) => { const c = new THREE.Box3().setFromObject(o), s = c.getSize(new THREE.Vector3()), m = c.getCenter(new THREE.Vector3()), k = alto / s.y, w = grupo(e, x, ALTO, z), q = grupo(w); q.add(o); o.position.sub(new THREE.Vector3(m.x, c.min.y, m.z)); q.scale.setScalar(k); w.rotation.y = giro; sombras(w); return o; };
  const obra = new THREE.Group(), v = []; OBRAS[civ](obra, M(color), v); for (const f of v) f(0, 0); b.v.push(...v); parar(obra, 0, -0.75, 2.3);
  for (const [n, x, z, alto, giro] of [[2, -1.75, 0.15, 1.35, 0.35], [2, 1.75, 0.15, 1.35, -0.35], [1, -0.85, 1.05, 0.72, 0.2], [1, 0.95, 1.05, 0.72, -0.2]]) vivo(b, parar(crearConstruccion(civ, n, color), x, z, alto, giro));
  const s = tropa(civ).crear(M(color)); s.gesto(0); parar(s.grupo, 0.05, 1.75, 0.85, -Math.PI / 2 + 0.1); b.v.push(t => s.gesto(t * 0.22));
  const L = ancho ? [
    [`dado:${civ}`, -2.62, 1.95, 0.9, 0.8], [`dado:${civ}grabado`, 2.6, 2.0, 0.9, 0.72], [`ficha:${civ}`, 1.42, 2.95, 0.3, 0.62],
    [`retrato:${CARAS[civ][0]}`, -1.42, 2.85, 0.3, 0.6], [`retrato:${CARAS[civ][1]}`, 2.85, 3.0, 0, 0.56],
    [`risa:${civ}`, -2.75, 3.05, 0.3, 0.4], [`enojo:${civ}`, 3.0, 0.95, 1.2, 0.38], [`guino:${civ}`, -2.95, 0.85, 1.2, 0.38],
  ] : [
    [`dado:${civ}`, -1.75, 2.35, 1.1, 0.72], [`dado:${civ}grabado`, 1.75, 2.3, 1.1, 0.64], [`ficha:${civ}`, 0, 3.35, 0.2, 0.62],
    [`retrato:${CARAS[civ][0]}`, -1.22, 3.4, 0, 0.58], [`retrato:${CARAS[civ][1]}`, 1.25, 3.4, 0, 0.58],
    [`risa:${civ}`, -2.25, 3.15, 0, 0.38], [`enojo:${civ}`, 2.28, 3.15, 0, 0.38], [`guino:${civ}`, -1.7, 0.75, 2.1, 0.32],
  ];
  const van = await Promise.all(L.filter(([id]) => !fuera.includes(id)).map(async ([id, x, y, z, k]) => ({ o: await objeto3d(id), id, x, y, z, k })));
  van.forEach(({ o, id, x, y, z, k }, i) => {
    const p = grupo(e, x, y, z), q = grupo(p); q.add(o.g); q.rotation.x = id.startsWith('dado') ? o.tilt * 0.35 : 0; p.scale.setScalar(k); sombras(p);
    if (CARITAS[id.split(':')[0]]) o.g.traverse(m => { if (m.isMesh) m.castShadow = false; });
    b.v.push(t => { p.position.y = y + Math.sin(t * 1.1 + i * 1.7) * 0.07; q.rotation.y = o.vaiven ? Math.sin(t * 0.7 + i) * 0.35 - x * 0.06 : t * 0.5 + 0.6 + i; for (const f of o.vivos) f(t); });
  });
  return { ...cerrar(b, ancho ? { mira: [-1.8, 1.68, 0], radio: 2.08, alto: 0.2, giro: 0, vaiven: 0 } : { mira: [0, 1.85, 0], radio: 2.5, alto: 0.22, giro: 0, vaiven: 0.22 }), quitar() { for (const { o } of van) o.quitar(); b.quitar(); } };
}
// Un retrato que es un mapa: la escena de verdad, sin pedestal, con la cámara puesta en la cara.
const ENCUADRE = { tortuga: { etapa: 4, cerca: { mira: [-9.45, -0.4, 3.6], lejos: 9.2, alto: 0.2, giro: -0.62, vaiven: 0.12, fov: 30 }, entera: { mira: [-6.4, -0.6, 2.8], lejos: 21, alto: 0.24, giro: -0.62, vaiven: 0.4, fov: 38 } } };
export function retratoMapa(v, cual) { const m = mapa(RETRATOS.find(x => x.id === v).mapa, ENCUADRE[v].etapa); m.enc = ENCUADRE[v][cual]; return m; }
function figura(id, v) {
  if (ENCUADRE[v]) return retratoMapa(v, 'entera');
  const b = salon(id, { suelo: -1, ancho: 1.25 }), o = crearRetrato(v), k = Math.min(1, 2.1 / o.altura); o.g.scale.setScalar(k); o.g.position.y = b.suelo; b.escena.add(o.g); b.v.push(...o.vivos);
  return cerrar(b, { mira: [0, b.suelo + o.altura * k * 0.5, 0], radio: Math.max(1.12, o.altura * k * 0.62), alto: 0.16, giro: 0, vaiven: 0.45 });
}

export async function armar(id, parte, o) {
  const [que, v] = id.split(':');
  if (que === 'civ') {
    const color = CIVS[v].color;
    return ['aldea', 'ciudad', 'camino'].includes(parte) ? nace(v, parte, { ...o, color }) : parte === 'guerrero' ? guerreros(id, v, color) : parte === 'reliquia' ? reliquia(id, v, color) : parte === 'barco' ? barco(v, color) : parte === 'puerto' ? puerto(v, color, 'nace', o) : reino(v, color);
  }
  if (que === 'puerto') return puerto(v, CIVS[v].color, parte, o);
  if (que === 'cofre') return cofre(id);
  if (que === 'pack') return pack(v, parte === 'ancho');
  if (que === 'mar') return mapa(v);
  if (que === 'dado') return parte === 'tirar' ? tirada(v, o) : sola(id, { mira: [0, 0, 0], radio: 1.35, alto: 0.3, giro: 0.5, vueltas: 0.5 });
  if (que === 'bandidos') return amenaza(v, parte === 'mover', o);
  if (que === 'ficha') return fichas(id, v, parte);
  if (CARITAS[que]) return sola(id, { mira: [0, 0.02, 0], radio: 1.3, alto: 0.04, giro: 0, vaiven: 0.32 });
  if (que === 'retrato') return figura(id, v);
  const f = FUTUROS[que].find(x => x.id === v); return parte === 'isla' ? enLaIsla(que, f) : casillaSola(que, f);
}

// ---- La versión chica, para la grilla. Los mapas y los retratos traen su propia escena; lo demás comparte la luz.
let comun = null;
export async function armarChica(id) {
  const [que, v] = id.split(':');
  if (que === 'mar') { const m = mapa(v); m.enc.lejos *= 0.86; return m; }
  if (que === 'retrato') {
    if (ENCUADRE[v]) return retratoMapa(v, 'cerca');
    const b = base(), e = b.escena, o = crearRetrato(v), f = RETRATOS.find(x => x.id === v).fondo;
    e.background = new THREE.Color(mezcla(f, 0xffffff, 0.12)); luces(e, { sol: 0xfff0d6, fuerza: 2.7, de: [2.5, 4, 4], hemi: [0xffffff, 0x8a7a66, 1.6], lado: 2 }); e.children.find(x => x.isDirectionalLight).castShadow = false; e.add(o.g); b.v.push(...o.vivos);
    return cerrar(b, { mira: [0, o.foco, 0], radio: 1.22 / o.k, alto: o.alto, giro: 0, vaiven: 0.45, fov: 24 });
  }
  if (!comun) {
    comun = new THREE.Scene(); const s = new THREE.DirectionalLight(0xfff0d6, 2.8); s.position.set(3, 6, 4.5); comun.add(s, new THREE.HemisphereLight(0xffffff, 0x6a5a48, 1.6));
  }
  const g = new THREE.Group(), v2 = []; let o = null, enc = { mira: [0, 0, 0], radio: 0.98, alto: 0, giro: 0.4, vueltas: 0.35 };
  if (que === 'civ') {
    const c = casilla('pradera', null, new THREE.Group()), q = crearConstruccion(v, 2, CIVS[v].color); q.scale.setScalar(2.35); q.position.y = ALTO; g.add(c, q); if (q.userData.animar) v2.push(q.userData.animar);
    const s = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()); enc = { mira: [0, s.y * 0.45, 0], radio: Math.max(1.02, s.y * 0.58), alto: 0.42, giro: 0.4, vueltas: 0.3 };
  } else { o = await objeto3d(id); g.add(o.g); g.rotation.x = 0; enc.alto = o.tilt; if (o.vaiven) { enc.vueltas = 0; enc.vaiven = CARITAS[que] ? 0.3 : 0.8; enc.giro = 0; } v2.push(...o.vivos); }
  return { escena: comun, g, enc, cuadro: t => { for (const f of v2) f(t); }, quitar() { g.removeFromParent(); if (o) o.quitar(); else g.traverse(m => { if (m.geometry) m.geometry.dispose(); }); } };
}
export const calorTerreno = que => TERRENOS[que] && TERRENOS[que].color;
export const temaDado = id => TEMAS_DADO.find(x => x.id === id);
export { crearFuturo };
