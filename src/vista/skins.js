// Skins personales: qué hexágonos, fondo, bandidos y dados eligió cada jugador.
// Los hexágonos, el fondo y los bandidos los ve solo su dueño en su tablero; los demás, en fotos al abrir su ficha.
// Los dados los ven todos cuando tira. Acá está el catálogo y el taller que saca las fotos.

import * as THREE from 'three';
import { TERRENOS } from '../juego/consts.js';
import { crearAdornos, crearBloqueo } from './piezas.js';
import { FUTUROS, crearFuturo } from './futuros.js';
import { BLOQUEOS, crearBloqueoNuevo } from './bloqueos.js';
import { TEMAS_DADO, crearDado } from './dadostema.js';
import { MARES, maquetaMar } from './mares.js';

// Grupos que se pueden personalizar, en el orden en que se muestran. id null = el original.
export const GRUPOS = [
  ...Object.keys(TERRENOS).map(t => ({ id: t, nombre: TERRENOS[t].nombre, lista: FUTUROS[t] })),
  { id: 'dado', nombre: 'Dados', lista: TEMAS_DADO.filter(d => d.id !== 'clasico') },
  { id: 'bandidos', nombre: 'Amenaza', lista: BLOQUEOS },
  { id: 'mar', nombre: 'Fondo', lista: MARES },
];
const lista = que => (GRUPOS.find(g => g.id === que) || { lista: [] }).lista;
const idDe = (skins, que) => (!skins ? null : TERRENOS[que] ? skins.hex && skins.hex[que] : skins[que]) || null;
// La variante elegida de un grupo, o null si es la original (o si no existe).
export const skinDe = (skins, que) => lista(que).find(v => v.id === idDe(skins, que)) || null;
// Todo lo que un jugador cambió: [{ que, grupo, v }].
export const elegidos = skins => GRUPOS.map(g => ({ que: g.id, grupo: g.nombre, v: skinDe(skins, g.id) })).filter(x => x.v);

const ANCHO = 264, ALTURA = 190, ALTO = 0.2;
const fotos = new Map(), cola = [];
let r = null, escena = null, cam = null, luces = null, andando = false;

// El fondo se fotografía de lejos, con una isla de muestra en el medio y la luz de ese mar.
function sacarMar(v) {
  const m = v ? maquetaMar(v) : { g: new THREE.Group(), propios: [] }, W = Math.sqrt(3), tipos = Object.keys(TERRENOS);
  if (!v) m.g.add(new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a7fb0 })));
  [3, 4, 5, 4, 3].forEach((n, f) => { for (let i = 0; i < n; i++) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.97, 1.06, ALTO * 2, 6), new THREE.MeshStandardMaterial({ color: TERRENOS[tipos[(f * 5 + i * 2) % tipos.length]].color, roughness: 0.95, flatShading: true }));
    h.position.set((i - (n - 1) / 2) * W, 0, (f - 2) * 1.5); m.g.add(h);
  } });
  const { sol, hemi } = luces, antes = [sol.color.getHex(), sol.intensity, hemi.color.getHex(), hemi.groundColor.getHex(), hemi.intensity];
  if (v) { sol.color.set(v.sol[0]); sol.intensity = v.sol[1]; hemi.color.set(v.hemi[0]); hemi.groundColor.set(v.hemi[1]); hemi.intensity = v.hemi[2]; }
  sol.castShadow = false;
  escena.background = new THREE.Color(v ? v.cielo : 0x9fd2ea);
  const [x, y, z, d] = v && v.vista ? v.vista : [0, 0.62, 0.78, 24];
  cam.position.set(x, y, z).setLength(d * 1.25); cam.far = 160; cam.updateProjectionMatrix(); cam.lookAt(0, 0, 0);
  return { ...m, volver() {
    sol.color.set(antes[0]); sol.intensity = antes[1]; hemi.color.set(antes[2]); hemi.groundColor.set(antes[3]); hemi.intensity = antes[4];
    sol.castShadow = true; escena.background = null; cam.far = 20; cam.updateProjectionMatrix();
    for (const p of m.propios) p.dispose();
  } };
}

function sacar(clave) {
  if (!r) {
    r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setSize(ANCHO, ALTURA, false);
    r.shadowMap.enabled = true;
    escena = new THREE.Scene();
    const hemi = new THREE.HemisphereLight(0xffffff, 0x6a5a44, 1.6);
    escena.add(hemi);
    const sol = new THREE.DirectionalLight(0xfff0d2, 2.3);
    sol.position.set(2.5, 5, 2.5);
    sol.castShadow = true;
    sol.shadow.mapSize.set(1024, 1024);
    Object.assign(sol.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 12 });
    escena.add(sol);
    luces = { sol, hemi };
    cam = new THREE.PerspectiveCamera(30, ANCHO / ALTURA, 0.1, 20);
  }
  const [que, id] = clave.split(':'), v = lista(que).find(x => x.id === id) || null, mar = que === 'mar' ? sacarMar(v) : null, g = mar ? mar.g : new THREE.Group();
  if (que === 'dado') {
    const d = crearDado(v ? v.id : 'clasico');
    d.rotation.set(0.35, -0.6, 0);
    if (d.userData.vida) for (let i = 0; i < 12; i++) d.userData.vida(1 + i * 0.05, 0.6);
    g.add(d);
    cam.position.set(0, 2.3, 3.1); cam.lookAt(0, 0.12, 0);
  } else if (!mar) {
    const terreno = que === 'bandidos' ? 'pradera' : que;
    const pie = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.2, ALTO / 2, 6), new THREE.MeshStandardMaterial({ color: 0xe6d6a4, roughness: 1 }));
    pie.position.y = ALTO / 4;
    const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.965, 0.965, ALTO, 6), new THREE.MeshStandardMaterial({ color: que !== 'bandidos' && v ? v.color : TERRENOS[terreno].color, roughness: 0.95, flatShading: true }));
    tapa.position.y = ALTO / 2; tapa.receiveShadow = true;
    const cosa = que === 'bandidos' ? (v ? crearBloqueoNuevo(v) : crearBloqueo()) : v ? crearFuturo(v) : crearAdornos(terreno, Math.random);
    cosa.position.y = ALTO;
    if (cosa.userData.animar) for (let i = 0; i < 8; i++) cosa.userData.animar(2 + i * 0.05, 0.05);
    g.add(pie, tapa, cosa);
    // Los que vuelan llevan su símbolo más arriba: la foto se toma desde más lejos.
    const alta = que === 'bandidos' && ['dragon', 'tornado'].includes(id);
    cam.position.set(0, alta ? 3.4 : 3.1, alta ? 4.9 : 3.9); cam.lookAt(0, alta ? 0.78 : que === 'bandidos' ? 0.42 : 0.24, 0);
  }
  escena.add(g);
  r.render(escena, cam);
  const src = r.domElement.toDataURL('image/webp', 0.85);
  escena.remove(g);
  if (mar) mar.volver();
  g.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    for (const m of [o.material].flat()) if (m) { if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); }
  });
  return src;
}

const pedidas = clave => document.querySelectorAll(`img[data-skin="${clave}"]`);
function seguir() {
  // Lo que ya no está en pantalla no se fotografía.
  let clave;
  do clave = cola.shift(); while (clave && (fotos.has(clave) || !pedidas(clave).length));
  if (!clave) { andando = false; return; }
  fotos.set(clave, sacar(clave));
  for (const im of pedidas(clave)) im.src = fotos.get(clave);
  setTimeout(seguir, 10);
}
// Completa los <img data-skin="grupo:variante"> que haya dentro de "raiz". Las que faltan se sacan de a una, sin trabar la pantalla.
export function ponerFotos(raiz) {
  for (const im of raiz.querySelectorAll('img[data-skin]')) {
    const k = im.dataset.skin;
    if (fotos.has(k)) im.src = fotos.get(k); else cola.push(k);
  }
  if (cola.length && !andando) { andando = true; setTimeout(seguir, 30); }
}
