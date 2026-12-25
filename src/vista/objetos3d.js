// Los objetos de la tienda como piezas sueltas en 3D: lo que sale volando de un cofre.
// Cada uno viene centrado y de tamaño parecido. { g, vivos: [t =>], tilt: cuánto se inclina hacia quien mira, vaiven: se hamaca en vez de dar vueltas, quitar() }
import * as THREE from 'three';
import { TERRENOS } from '../juego/consts.js';
import { crearAdornos } from './piezas.js';
import { FUTUROS, crearFuturo } from './futuros.js';
import { BLOQUEOS, crearBloqueoNuevo } from './bloqueos.js';
import { crearDado } from './dadostema.js';
import { crearFicha, letraLista } from './fichas.js';
import { fotoDe } from './skins.js';
import { caritaDe } from '../caritas.js';
import { pieza } from './tesoros.js';

const ALTO = 0.2;
const mate = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...o });
const oro = () => mate(0xe9b545, { metalness: 0.35, roughness: 0.45 });

// Una casilla de la isla, con su borde de arena. v: variante de FUTUROS, o nada para la de siempre.
export function casilla(terreno, v = null, cosa = null) {
  const g = new THREE.Group();
  const pie = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.2, ALTO / 2, 6), mate(0xe6d6a4));
  pie.position.y = ALTO / 4;
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.965, 0.965, ALTO, 6), mate(v && v.color !== undefined ? v.color : TERRENOS[terreno].color));
  tapa.position.y = ALTO / 2;
  pie.receiveShadow = tapa.receiveShadow = pie.castShadow = true;
  const encima = cosa || (v ? crearFuturo(v) : crearAdornos(terreno, Math.random));
  encima.position.y = ALTO;
  g.add(pie, tapa, encima);
  g.userData.animar = encima.userData.animar;
  return g;
}

// Un dibujo puesto en la cara de una medalla dorada de n lados.
function medalla(textura, n, r = 1, hondo = 0.2) {
  const g = new THREE.Group(), borde = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.94, hondo, n), oro());
  borde.rotation.x = Math.PI / 2; borde.castShadow = true;
  const cara = new THREE.Mesh(new THREE.CircleGeometry(r * 0.88, n, Math.PI / 2), new THREE.MeshBasicMaterial({ map: textura, toneMapped: false }));
  cara.position.z = hondo / 2 + 0.006;
  g.add(borde, cara);
  return g;
}
const cargar = src => new Promise((si, no) => { const im = new Image(); im.onload = () => si(im); im.onerror = () => no(new Error('dibujo')); im.src = src; });
// Pasa una imagen a una textura cuadrada, recortada por el centro.
async function cuadrada(src, lado, fondo, zoom = 1) {
  const im = await cargar(src), l = document.createElement('canvas'), x = l.getContext('2d');
  l.width = l.height = lado; x.fillStyle = fondo; x.fillRect(0, 0, lado, lado);
  const k = lado / Math.min(im.width, im.height) * zoom, w = im.width * k, h = im.height * k;
  x.drawImage(im, (lado - w) / 2, (lado - h) / 2, w, h);
  const t = new THREE.CanvasTexture(l); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const deSvg = html => { const s = html.slice(html.indexOf('<svg'), html.indexOf('</svg>') + 6).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"'); return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`; };

const HACER = {
  async dado(v) { const g = crearDado(v), vida = g.userData.vida; return { g, r: 0.86, tilt: 0.42, vivos: vida ? [t => vida(t, 0.6)] : [] }; },
  async ficha(v) {
    await letraLista(v);
    const g = new THREE.Group();
    [[8, -0.24, 0.05], [5, 0.24, -0.05]].forEach(([n, x, z]) => { const f = crearFicha(v, n); f.rotation.x = Math.PI / 2; f.position.set(x, z, z); g.add(f); });
    return { g, r: 0.54, tilt: -0.08, vaiven: true, ajena: true };
  },
  async caritas(v) {
    const g = new THREE.Group();
    for (const [x, px, py, k] of [['enojo', -0.72, -0.28, 0.62], ['triste', 0.72, -0.28, 0.62], ['risa', 0, 0.16, 0.86]]) {
      const m = medalla(await cuadrada(deSvg(caritaDe(v, x)), 256, '#f6e7c0', 0.8), 28, k, 0.16); m.position.set(px, py, x === 'risa' ? 0.2 : 0); g.add(m);
    }
    return { g, r: 1.25, tilt: 0, vaiven: true };
  },
  // Un mapa entero no entra en la mano: va su vista en un medallón con la forma de un hexágono.
  async mar(v) { return { g: medalla(await cuadrada(await fotoDe(`mar:${v}`), 256, '#000', 1.12), 6, 1, 0.26), r: 1.02, tilt: 0, vaiven: true }; },
  async civ(v) { const o = await pieza('explorador', v), g = new THREE.Group(); g.add(o.g); const c = o.caja.getCenter(new THREE.Vector3()), s = o.caja.getSize(new THREE.Vector3()); o.g.position.set(0, -c.y, 0); return { g, r: Math.max(s.x, s.y) * 0.56, tilt: 0.12, vivos: o.vivos, ajena: true }; },
  async bandidos(v) {
    const d = BLOQUEOS.find(x => x.id === v), g = casilla('pradera', null, crearBloqueoNuevo(d)), alta = ['dragon', 'tornado'].includes(v), a = g.userData.animar;
    g.position.y = alta ? -0.75 : -0.35; const G = new THREE.Group(); G.add(g);
    return { g: G, r: alta ? 1.55 : 1.24, tilt: 0.42, vivos: a ? [a] : [] };
  },
};
export async function objeto3d(id) {
  const [grupo, v] = id.split(':');
  let o;
  if (HACER[grupo]) o = await HACER[grupo](v);
  else { const c = casilla(grupo, FUTUROS[grupo].find(x => x.id === v)), a = c.userData.animar, g = new THREE.Group(); c.position.y = -0.3; g.add(c); let antes = 0; o = { g, r: 1.2, tilt: 0.62, vivos: a ? [t => { a(t, Math.min(0.05, Math.max(0, t - antes))); antes = t; }] : [] }; }
  const g = new THREE.Group(); g.add(o.g); o.g.scale.multiplyScalar(1 / o.r);
  o.g.position.multiplyScalar(1 / o.r);
  for (const f of o.vivos || []) f(0);
  return { vivos: [], ...o, g, quitar() {
    g.removeFromParent();
    if (o.ajena) { o.g.clear(); return; } // piezas compartidas con el resto del juego
    g.traverse(m => { if (m.geometry) m.geometry.dispose(); for (const x of [m.material].flat()) if (x) { if (x.map) x.map.dispose(); if (x.emissiveMap) x.emissiveMap.dispose(); x.dispose(); } });
  } };
}
