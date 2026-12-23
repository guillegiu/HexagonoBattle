// Señales para reconocer qué material da una casilla, aunque tenga un skin:
// un cartel con el icono (vista simple) y un borde encendido con su color y el cartel flotando (casilla elegida).

import * as THREE from 'three';
import { RES_INFO } from '../juego/consts.js';

const COLOR = r => (r ? RES_INFO[r].color : '#d9b878');

// Cartel redondo con el icono del material. Se comparte entre todas las casillas.
const carteles = new Map();
function texturaCartel(r) {
  if (carteles.has(r)) return carteles.get(r);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const disco = (radio, color) => { x.fillStyle = color; x.beginPath(); x.arc(128, 128, radio, 0, 7); x.fill(); };
  disco(124, '#2c241a'); disco(116, '#fff8e4'); disco(104, COLOR(r)); disco(92, '#fff4d6');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (r) {
    const img = new Image();
    img.onload = () => { x.drawImage(img, 44, 40, 168, 168); t.needsUpdate = true; };
    img.src = `/iconos/${r}.png`;
  }
  carteles.set(r, t);
  return t;
}
export function crearCartel(r, talla = 0.7) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaCartel(r), transparent: true, depthWrite: false }));
  s.scale.setScalar(talla);
  return s;
}

// Señal de la casilla elegida. mover(t) la hace aparecer y después la deja latiendo.
export function crearMarcoMaterial(r) {
  const g = new THREE.Group(), color = new THREE.Color(COLOR(r));
  const banda = (a, b, c, op, y) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 6).rotateX(-Math.PI / 2).rotateY(Math.PI / 6), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false }));
    m.position.y = y; m.renderOrder = 4; g.add(m); return m;
  };
  const luz = banda(0.66, 0.99, color, 0.85, 0.03);
  banda(0.955, 0.995, 0xffffff, 0.95, 0.036); banda(0.655, 0.685, 0xffffff, 0.8, 0.036);
  const cartel = crearCartel(r, 0.62);
  if (r) g.add(cartel);
  g.userData.mover = t => {
    luz.material.opacity = 0.62 + Math.sin(t * 4) * 0.25;
    cartel.position.y = 1.15 + Math.sin(t * 2.4) * 0.05;
    cartel.scale.setScalar(0.62 * Math.min(1, t * 4));
  };
  g.userData.cartel = cartel;
  g.userData.mover(0);
  return g;
}
