// Vitrina: piezas girando en 3D para el menú de construcción.
// Un solo renderizador chico dibuja cada pieza y la copia al lienzo 2D de su botón.

import * as THREE from 'three';
import { CIVS } from '../juego/consts.js';
import { crearConstruccion } from './construcciones.js';
import { crearCaminoNuevo } from './caminos.js';
import { anotar, apagar } from './dibujantes.js';

const LADO = 220;
let r = null, escena = null, cam = null, pivote = null;
let piezas = {}, civActual = null, lienzos = [], cuadro = 0, t0 = 0;

// La carta tapada, con el mismo dorso que en el resto del juego.
function carta() {
  const g = new THREE.Group(), W = 0.6, H = W * 248 / 180, R = 0.045;
  const s = new THREE.Shape();
  s.moveTo(-W / 2 + R, -H / 2); s.lineTo(W / 2 - R, -H / 2); s.absarc(W / 2 - R, -H / 2 + R, R, -Math.PI / 2, 0);
  s.lineTo(W / 2, H / 2 - R); s.absarc(W / 2 - R, H / 2 - R, R, 0, Math.PI / 2);
  s.lineTo(-W / 2 + R, H / 2); s.absarc(-W / 2 + R, H / 2 - R, R, Math.PI / 2, Math.PI);
  s.lineTo(-W / 2, -H / 2 + R); s.absarc(-W / 2 + R, -H / 2 + R, R, Math.PI, Math.PI * 1.5);
  const lienzo = document.createElement('canvas');
  lienzo.width = 540; lienzo.height = 744;
  const x = lienzo.getContext('2d'), dibujo = new Image(), tex = new THREE.CanvasTexture(lienzo);
  x.fillStyle = '#6b1d1c'; x.fillRect(0, 0, 540, 744);
  dibujo.onload = () => { x.drawImage(dibujo, 0, 0, 540, 744); tex.needsUpdate = true; };
  dibujo.src = '/cartas/dorso.svg';
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const canto = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xe2ab45, roughness: 0.45 }));
  canto.position.z = -0.015;
  const tapa = new THREE.ShapeGeometry(s), p = tapa.attributes.position, uv = tapa.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
  const cara = new THREE.Mesh(tapa, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
  cara.position.z = 0.017;
  g.add(canto, cara);
  g.position.y = 0.42;
  g.rotation.x = -0.12;
  return g;
}

function preparar(civ, color = null) {
  if (!r) {
    anotar('vitrina', () => lienzos.some(l => l.isConnected), () => { apagar(r); r = null; civActual = null; piezas = {}; });
    r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setSize(LADO, LADO, false);
    escena = new THREE.Scene();
    escena.add(new THREE.HemisphereLight(0xffffff, 0x4a4030, 1.5));
    const sol = new THREE.DirectionalLight(0xfff0d2, 2.2);
    sol.position.set(3, 5, 4);
    escena.add(sol);
    cam = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
    pivote = new THREE.Group();
    escena.add(pivote);
  }
  if (civ + color === civActual) return;
  civActual = civ + color;
  color = color || CIVS[civ].color;
  // Cada pieza se encuadra sola: la cámara se aleja lo justo para que entre entera al girar.
  const encuadrar = obj => {
    const esfera = new THREE.Box3().setFromObject(obj).getBoundingSphere(new THREE.Sphere());
    return { obj, alto: esfera.center.y, dist: (esfera.radius / Math.sin((cam.fov * Math.PI) / 360)) * 0.84 };
  };
  piezas = {
    camino: encuadrar(crearCaminoNuevo(civ, color, true)),
    aldea: encuadrar(crearConstruccion(civ, 1, color)),
    ciudad: encuadrar(crearConstruccion(civ, 2, color)),
    // Se hamaca en vez de girar entera: siempre se ve el dorso.
    carta: { ...encuadrar(carta()), vaiven: true },
  };
}

function pintar() {
  const t = (performance.now() - t0) / 1000;
  lienzos = lienzos.filter(l => l.isConnected);
  if (!lienzos.length || !r) { cuadro = 0; return; }
  for (const l of lienzos) {
    const p = piezas[l.dataset.pieza];
    if (!p) continue;
    pivote.clear();
    pivote.add(p.obj);
    if (p.obj.userData.animar) p.obj.userData.animar(t);
    pivote.rotation.y = p.vaiven ? Math.sin(t * 1.3) * 0.55 : t * 0.9;
    cam.position.set(0, p.alto + p.dist * 0.38, p.dist * 0.925);
    cam.lookAt(0, p.alto, 0);
    r.render(escena, cam);
    const x = l.getContext('2d');
    x.clearRect(0, 0, l.width, l.height);
    x.drawImage(r.domElement, 0, 0, l.width, l.height);
  }
  cuadro = requestAnimationFrame(pintar);
}

// Empieza a dibujar en todos los <canvas data-pieza="camino|aldea|ciudad|carta"> que haya dentro de "raiz".
// Se detiene sola cuando esos lienzos dejan de estar en la página.
export function vitrina(raiz, civ, color = null) {
  const nuevos = [...raiz.querySelectorAll('canvas[data-pieza]')];
  if (!nuevos.length) return;
  preparar(civ, color);
  for (const l of nuevos) { l.width = LADO; l.height = LADO; }
  lienzos = nuevos;
  if (!t0) t0 = performance.now();
  if (!cuadro) cuadro = requestAnimationFrame(pintar);
}
