// Vitrina: piezas girando en 3D para el menú de construcción.
// Un solo renderizador chico dibuja cada pieza y la copia al lienzo 2D de su botón.

import * as THREE from 'three';
import { CIVS } from '../juego/consts.js';
import { crearConstruccion } from './construcciones.js';
import { crearCaminoNuevo } from './caminos.js';

const LADO = 220;
let r = null, escena = null, cam = null, pivote = null;
let piezas = {}, civActual = null, lienzos = [], cuadro = 0, t0 = 0;

function carta() {
  const g = new THREE.Group();
  const lomo = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.74, 0.03), new THREE.MeshStandardMaterial({ color: 0x2a2650, roughness: 0.6 }));
  const marco = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.64, 0.034), new THREE.MeshStandardMaterial({ color: 0xf6d98a, roughness: 0.4, metalness: 0.3 }));
  const centro = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.58, 0.038), new THREE.MeshStandardMaterial({ color: 0x45407a, roughness: 0.6 }));
  const sello = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.045, 5).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf6d98a, roughness: 0.4, metalness: 0.3 }));
  g.add(lomo, marco, centro, sello);
  g.position.y = 0.42;
  g.rotation.x = -0.12;
  return g;
}

function preparar(civ, color = null) {
  if (!r) {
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
    carta: encuadrar(carta()),
  };
}

function pintar() {
  const t = (performance.now() - t0) / 1000;
  lienzos = lienzos.filter(l => l.isConnected);
  if (!lienzos.length) { cuadro = 0; return; }
  for (const l of lienzos) {
    const p = piezas[l.dataset.pieza];
    if (!p) continue;
    pivote.clear();
    pivote.add(p.obj);
    if (p.obj.userData.animar) p.obj.userData.animar(t);
    pivote.rotation.y = t * 0.9;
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
