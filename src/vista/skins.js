// Skins personales: qué hexágonos, fondo, bandidos y dados eligió cada jugador.
// Los hexágonos, el fondo y los bandidos los ve solo su dueño en su tablero; los demás, en fotos al abrir su ficha.
// Los dados los ven todos cuando tira. Acá está el catálogo y el taller que saca las fotos.

import * as THREE from 'three';
import { anotar, apagar, perdido } from './dibujantes.js';
import { CARITAS, COLORES, TERRENOS, CIVS } from '../juego/consts.js';
import { crearAdornos, crearBloqueo } from './piezas.js';
import { FUTUROS, crearFuturo } from './futuros.js';
import { BLOQUEOS, crearBloqueoNuevo } from './bloqueos.js';
import { TEMAS_DADO, crearDado } from './dadostema.js';
import { MARES, maquetaMar } from './mares.js';
import { FICHAS, crearFicha, letraLista } from './fichas.js';
import { IMPERIOS_CARITAS } from '../caritas.js';
import { RETRATOS } from './retratos.js';
import { PUERTOS_EPICOS, maquetaPuerto } from './puertos.js';
import { crearConstruccion } from './construcciones.js';
import { crearCaminoNuevo } from './caminos.js';
import { crearBarco } from './piezas.js';
import { OBRAS } from './reliquias.js';
import { tropa } from './huestes.js';
import { M } from './modelos.js';

// Grupos que se pueden personalizar, en el orden en que se muestran. id null = el original.
export const GRUPOS = [
  ...Object.keys(TERRENOS).map(t => ({ id: t, nombre: TERRENOS[t].nombre, lista: FUTUROS[t] })),
  { id: 'dado', nombre: 'Dados', lista: TEMAS_DADO.filter(d => d.id !== 'clasico') },
  { id: 'bandidos', nombre: 'Amenaza', lista: BLOQUEOS },
  { id: 'mar', nombre: 'Fondo', lista: MARES },
  { id: 'ficha', nombre: 'Fichas', lista: Object.entries(FICHAS).map(([id, f]) => ({ id, nombre: f.material, nota: f.nota })) },
  // Las caritas son dibujos planos: no pasan por el taller de fotos.
  ...Object.entries({ enojo: 'Enojo', risa: 'Risa', triste: 'Tristeza', confundido: 'Confusión', cansado: 'Cansancio', pide: 'Súplica', sonrie: 'Sonrisa', guino: 'Guiño' }).map(([x, n]) => ({ id: x, nombre: `Reacción: ${n.toLowerCase()}`, lista: IMPERIOS_CARITAS.map(id => ({ id, nombre: `${n} de ${CIVS[id].nombre}`, nota: `${CARITAS[x]}, con la cara de ${CIVS[id].nombre}. La ven todos cuando la mandás.` })) })),
  // Tampoco: su imagen ya está hecha, en public/retratos.
  { id: 'retrato', nombre: 'Retrato', lista: RETRATOS },
  // No se eligen: cada uno va solo con su imperio.
  { id: 'puerto', nombre: 'Puerto', lista: Object.entries(PUERTOS_EPICOS).map(([id, p]) => ({ id, nombre: p.nombre, nota: p.nota[1] })) },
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

// Las piezas de cada imperio, para mostrarlo entero. La clave es pieza:imperio~color.
const PIEZAS = {
  pueblo: (g, civ, color) => g.add(crearConstruccion(civ, 1, color)), ciudad: (g, civ, color) => g.add(crearConstruccion(civ, 2, color)),
  camino: (g, civ, color) => { const c = crearCaminoNuevo(civ, color, true); c.rotation.y = 0.5; g.add(c); },
  gente: (g, civ, color) => { const s = tropa(civ).crear(M(color)); s.gesto(0); s.grupo.rotation.y = -Math.PI / 2 + 0.35; g.add(s.grupo); },
  obra: (g, civ, color) => { const v = []; OBRAS[civ](g, M(color), v); for (const f of v) f(0, 0); },
  barco: (g, civ, color) => { const b = crearBarco(civ, color); b.rotation.y = 0.6; g.add(b); },
};
function sacar(clave) {
  // Con el dibujo cortado las fotos saldrían vacías, y quedan guardadas: se empieza con otro.
  if (r && perdido(r)) { apagar(r); r = null; }
  if (!r) {
    anotar('fotos', () => andando, () => { apagar(r); r = null; });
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
  const [que, resto] = clave.split(':'), [id, tono] = resto.split('~'), color = CIVS[id] && (tono ? COLORES[tono] : CIVS[id]).color, v = lista(que).find(x => x.id === id) || null, mar = que === 'mar' ? sacarMar(v) : null, g = mar ? mar.g : new THREE.Group();
  if (que === 'dado') {
    const d = crearDado(v ? v.id : 'clasico');
    d.rotation.set(0.35, -0.6, 0);
    if (d.userData.vida) for (let i = 0; i < 12; i++) d.userData.vida(1 + i * 0.05, 0.9);
    g.add(d);
    cam.position.set(0, 2.3, 3.1); cam.lookAt(0, 0.12, 0);
  } else if (que === 'ficha') {
    // Dos fichas paradas apenas de costado: una común y una de las rojas.
    [[8, -0.31], [5, 0.31]].forEach(([n, x]) => {
      let f;
      if (v) f = crearFicha(v.id, n);
      else {
        f = new THREE.Group();
        f.add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 28), new THREE.MeshStandardMaterial({ color: 0xf6ecd2 })));
        const l = document.createElement('canvas'); l.width = l.height = 128;
        const p = l.getContext('2d'); p.fillStyle = n === 8 ? '#b3261e' : '#2a1d0e'; p.font = 'bold 84px Georgia'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText(n, 64, 68);
        const cara = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(l), transparent: true })); cara.position.y = 0.022; f.add(cara);
      }
      f.position.x = x; f.rotation.x = 0.25; g.add(f);
    });
    cam.position.set(0, 1.75, 1.05); cam.lookAt(0, 0, 0.02);
  } else if (PIEZAS[que]) {
    // Cada una con su tamaño: se la lleva al mismo alto y se la centra.
    const q = new THREE.Group(); PIEZAS[que](q, id, color);
    const b = new THREE.Box3().setFromObject(q), s = b.getSize(new THREE.Vector3()), m = b.getCenter(new THREE.Vector3()), k = Math.min(1.8 / s.y, 2.35 / Math.hypot(s.x, s.z));
    q.position.set(-m.x * k, -m.y * k, -m.z * k); q.scale.setScalar(k); q.traverse(x => { if (x.isMesh) x.castShadow = x.receiveShadow = true; }); g.add(q);
    cam.position.set(1.1, 1.75, 3.3); cam.lookAt(0, 0, 0);
  } else if (que === 'puerto') {
    const m = maquetaPuerto(id, color); m.userData.animar(1); g.add(m);
    cam.position.set(0, 1.7, 2.6); cam.lookAt(0, 0.08, 0);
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
  if (que !== 'ficha') g.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    for (const m of [o.material].flat()) if (m) { if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); }
  });
  return src;
}

const pedidas = clave => document.querySelectorAll(`img[data-skin="${clave}"]`);
// Cada foto cuesta un rato de placa: se sacan solo las que están a la vista, y mientras se abre un cofre, solo las suyas.
function aLaVista(im) {
  const cofre = document.getElementById('cofreabre');
  if (cofre) return cofre.contains(im);
  const r = im.getBoundingClientRect();
  return r.width > 0 && r.bottom > -120 && r.top < innerHeight + 120;
}
let porMirar = 0;
document.addEventListener('scroll', () => {
  if (andando || !cola.length || porMirar) return;
  porMirar = setTimeout(() => { porMirar = 0; if (!andando) { andando = true; seguir(); } }, 120);
}, { capture: true, passive: true });
async function seguir() {
  // Lo que ya no está en la página no se fotografía; lo que quedó más abajo espera a que se llegue.
  for (let i = cola.length - 1; i >= 0; i--) if (fotos.has(cola[i]) || cola.indexOf(cola[i]) < i || !pedidas(cola[i]).length) cola.splice(i, 1);
  const cual = cola.findIndex(k => [...pedidas(k)].some(aLaVista)), clave = cual < 0 ? null : cola.splice(cual, 1)[0];
  if (!clave) { andando = false; return; }
  const [que, id] = clave.split(':');
  if (que === 'ficha' && FICHAS[id]) await letraLista(id);
  fotos.set(clave, sacar(clave));
  for (const im of pedidas(clave)) im.src = fotos.get(clave);
  setTimeout(seguir, 40);
}
// La foto suelta de una variante, para usarla fuera de un <img>.
export async function fotoDe(clave) { if (!fotos.has(clave)) fotos.set(clave, sacar(clave)); return fotos.get(clave); }
// Completa los <img data-skin="grupo:variante"> que haya dentro de "raiz". Las que faltan se sacan de a una, sin trabar la pantalla.
// primero: pasan adelante de las que ya estaban esperando.
export function ponerFotos(raiz, primero = false) {
  const pide = primero ? k => cola.unshift(k) : k => cola.push(k);
  for (const im of raiz.querySelectorAll('img[data-skin]')) {
    const k = im.dataset.skin;
    if (fotos.has(k)) im.src = fotos.get(k); else pide(k);
  }
  if (cola.length && !andando) { andando = true; setTimeout(seguir, 30); }
}
