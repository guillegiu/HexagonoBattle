// Señales para reconocer qué material da una casilla, aunque tenga un skin:
// un cartel con el icono (vista simple) y un marco en 3D hecho con ese material (casilla elegida).

import * as THREE from 'three';
import { RES_INFO } from '../juego/consts.js';
import { M, poner, caja, cil } from './modelos.js';
import { bola, barra, en, talud } from './construcciones.js';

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

// Una pata de carne con su hueso, acostada a lo largo de x. Mide cerca de 1.
export function pataDeCarne(g, x = 0, y = 0, z = 0, s = 1, giro = 0) {
  const q = en(g, x, z, giro, s, y);
  const hueso = M(0xf6ecd2), piel = M(0xa8452c), corte = M(0xe8786a), grasa = M(0xf8dcc0);
  const c = bola(q, 0.27, piel, -0.08, 0.27, 0, 0.95); c.scale.x = 1.15;
  barra(q, [0.05, 0.27, 0], [0.34, 0.29, 0], 0.22, 0.09, piel, 9);
  barra(q, [0.3, 0.29, 0], [0.56, 0.31, 0], 0.05, 0.045, hueso, 7);
  for (const k of [1, -1]) bola(q, 0.066, hueso, 0.59, 0.31 + k * 0.035, k * 0.045);
  // El corte, mirando adelante y a un costado: grasa, carne y el hueso al medio.
  const n = new THREE.Vector3(-0.5, 0.3, 0.81).normalize();
  const cara = (r, m, d) => {
    const o = poner(q, new THREE.CylinderGeometry(r, r * 1.04, 0.05, 16), m);
    o.position.set(-0.08, 0.27, 0).addScaledVector(n, d);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  };
  cara(0.19, grasa, 0.25); cara(0.155, corte, 0.262); cara(0.054, hueso, 0.276);
  return q;
}

// Lo que se apoya sobre cada lado del hexágono: x corre a lo largo del borde y +z mira hacia afuera.
const LADO = {
  madera(g, i) {
    const corteza = M(0x7a4e2a), claro = M(0xe0b87c), hoja = M(0x5fae4a);
    const tronco = (x, y, z, l, r) => {
      poner(g, new THREE.CylinderGeometry(r, r, l, 8).rotateZ(Math.PI / 2), corteza, x, y, z);
      for (const s of [1, -1]) poner(g, new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.012, 8).rotateZ(Math.PI / 2), claro, x + s * l / 2, y, z);
    };
    tronco(-0.2, 0.055, 0, 0.36, 0.055); tronco(0.21, 0.055, 0.01, 0.34, 0.055); tronco(i % 2 ? 0.06 : -0.06, 0.145, 0, 0.34, 0.048);
    for (const s of [1, -1]) { const h = bola(g, 0.05, hoja, s * 0.33, 0.13, 0, 0.5); h.rotation.z = s * 0.6; }
  },
  arcilla(g) {
    const tonos = [0xc9603a, 0xb24e2c, 0xdb7a50];
    for (let f = 0; f < 3; f++) for (let k = 0; k < 4 - f; k++) {
      const b = caja(g, 0.18, 0.062, 0.1, M(tonos[(k + f) % 3]), (k - (3 - f) / 2) * 0.196, f * 0.07, 0);
      b.rotation.y = ((k * 7 + f * 3) % 5 - 2) * 0.03;
    }
  },
  grano(g) {
    const tallo = M(0xd9a836), espiga = M(0xf6d24a), cinta = M(0xb5502c);
    for (let k = -2; k <= 2; k++) {
      const q = en(g, k * 0.165, 0, k * 0.7); q.scale.y = 0.68;
      for (let j = 0; j < 5; j++) {
        const a = j * 1.257, dx = Math.cos(a) * 0.055, dz = Math.sin(a) * 0.055;
        barra(q, [dx * 0.6, 0, dz * 0.6], [dx * 1.2, 0.17, dz * 1.2], 0.012, 0.01, tallo, 4);
        bola(q, 0.03, espiga, dx * 1.35, 0.215, dz * 1.35, 1.9);
      }
      cil(q, 0.045, 0.045, 0.028, 8, cinta, 0, 0.075, 0);
    }
  },
  carne(g, i) {
    for (const k of [-1, 0, 1]) pataDeCarne(g, k * 0.27, 0, 0, 0.27, (k + i) % 2 ? 0.25 : Math.PI + 0.25);
  },
  piedra(g, i) {
    const tonos = [0x9aa3ad, 0x7c858f, 0xb6bec7];
    for (let k = 0; k < 6; k++) {
      const r = 0.055 + ((k * 5 + i * 3) % 4) * 0.014, b = bola(g, r, M(tonos[(k + i) % 3]), (k - 2.5) * 0.142, r * 0.75, ((k * 3 + i) % 3 - 1) * 0.02, 1.15);
      b.rotation.set(k, i + k, 0);
    }
    const c = talud(g, 0.05, 0.05, 0.006, 0.006, 0.2, M(0x8fd8f0, { emissive: 0x3f9fc4, emissiveIntensity: 0.5 }), 0.05, 0.02, 0); c.rotation.z = -0.2;
  },
  nada(g, i) {
    for (let k = -2; k <= 2; k++) { const d = bola(g, 0.09, M(k % 2 ? 0xe0bd78 : 0xc99f58), k * 0.16, 0.01, 0, 0.55); d.scale.x = 1.25; }
    if (i % 2) { const v = M(0x5d9a4a); cil(g, 0.022, 0.026, 0.17, 7, v, 0, 0.04, 0); barra(g, [0, 0.11, 0], [0.06, 0.13, 0], 0.014, 0.014, v, 6); barra(g, [0.06, 0.13, 0], [0.06, 0.18, 0], 0.014, 0.012, v, 6); }
  },
};

// Marco completo de una casilla. mover(t) lo hace aparecer lado por lado y después lo deja latiendo.
export function crearMarcoMaterial(r) {
  const g = new THREE.Group(), color = new THREE.Color(COLOR(r)), lados = [];
  const banda = (a, b, c, op, y) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 6).rotateX(-Math.PI / 2).rotateY(Math.PI / 6), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false }));
    m.position.y = y; m.renderOrder = 4; g.add(m); return m;
  };
  const luz = banda(0.66, 0.99, color, 0.85, 0.03);
  banda(0.955, 0.995, 0xffffff, 0.95, 0.036); banda(0.655, 0.685, 0xffffff, 0.8, 0.036);
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i * Math.PI) / 3, q = en(g, Math.sin(a) * 0.735, Math.cos(a) * 0.735, a, 0.9, 0.035);
    LADO[r || 'nada'](q, i);
    lados.push(q);
  }
  const cartel = crearCartel(r, 0.62);
  if (r) g.add(cartel);
  g.userData.mover = t => {
    lados.forEach((q, i) => {
      const k = Math.min(1, Math.max(0, t * 3.2 - i * 0.22)), s = k < 1 ? k * (1 + Math.sin(k * Math.PI) * 0.45) : 1;
      q.scale.setScalar(0.9 * Math.max(0.001, s));
      q.position.y = 0.035 + (k < 1 ? 0 : Math.max(0, Math.sin(t * 3 - i * 1.05)) * 0.035);
    });
    luz.material.opacity = 0.62 + Math.sin(t * 4) * 0.25;
    cartel.position.y = 1.15 + Math.sin(t * 2.4) * 0.05;
    cartel.scale.setScalar(0.62 * Math.min(1, t * 4));
  };
  g.userData.cartel = cartel;
  g.userData.mover(0);
  return g;
}
