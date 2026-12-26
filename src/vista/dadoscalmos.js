// Los dados grabados: la versión tranquila de los especiales. Un material liso, puntos simples y, en el 1,
// un emblema grabado que se enciende. Sin figura, sin partículas alrededor y sin oscurecer el mapa.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PUNTOS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const CARAS = [2, 5, 1, 6, 3, 4], L = 256, TAU = Math.PI * 2;

// Emblemas en un cuadrado de 100x100: [trazo, relleno o línea]. 'l:8' es una línea de ese ancho; 'h', un hueco del color del dado.
const giros = (n, f) => Array.from({ length: n }, (_, i) => f(i * TAU / n)).join('');
const p = (r, a) => `${(50 + Math.sin(a) * r).toFixed(1)} ${(50 - Math.cos(a) * r).toFixed(1)}`;
const redondo = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;
const EMBLEMA = {
  muertos: [['M50 10C26 10 14 26 14 46c0 12 5 20 14 25v15h44V71c9-5 14-13 14-25C86 26 74 10 50 10z'], [redondo(34, 48, 10) + redondo(66, 48, 10) + 'M50 58l-6 11h12zM41 76h4v10h-4zM55 76h4v10h-4z', 'h']],
  orcos: [['M46 8h8v84h-8z'], ['M54 16c18-2 30 6 34 20-4 14-16 22-34 20 6-12 6-28 0-40zM46 16C28 14 16 22 12 36c4 14 16 22 34 20-6-12-6-28 0-40z']],
  elfos: [['M50 6C82 26 84 62 50 88 16 62 18 26 50 6z'], ['M50 20v74M50 46l16-13M50 46L34 33M50 64l17-13M50 64L33 51', 'h:4']],
  egipto: [['M50 46C28 30 34 8 50 8s22 22 0 38z', 'l:9'], ['M50 46v46M24 54h52', 'l:11']],
  roma: [[giros(1, () => [0, 1, 2, 3, 4, 5].map(i => [-1, 1].map(s => { const a = s * (0.5 + i * 0.44), x = 50 + Math.sin(a) * 34, y = 50 - Math.cos(a) * 34, b = a + s * 1.1, ux = Math.sin(b) * 13, uy = -Math.cos(b) * 13, nx = -uy * 0.42, ny = ux * 0.42; return `M${x - ux} ${y - uy}Q${x + nx} ${y + ny} ${x + ux} ${y + uy}Q${x - nx} ${y - ny} ${x - ux} ${y - uy}z`; }).join('')).join(''))], ['M50 34l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z']],
  china: [[redondo(50, 50, 40)], ['M36 36h28v28H36z', 'h'], [redondo(50, 50, 32), 'h:3']],
  maya: [['M42 14h16v14h12v16h12v16h12v24H6V60h12V44h12V28h12z'], ['M44 84V40h12v44zM30 62v22M70 62v22', 'h:3']],
  india: [['M50 14c14 14 16 40 0 62-16-22-14-48 0-62z'], ['M20 26c16 4 26 24 27 50C28 70 16 50 20 26zM80 26c-16 4-26 24-27 50 19-6 31-26 27-50z'], ['M4 52c16-2 34 8 42 26C28 84 10 72 4 52zM96 52c-16-2-34 8-42 26 18 6 36-6 42-26z']],
  halloween: [['M47 20c0-8 3-12 9-14l3 6c-4 2-5 5-5 8zM50 22c24-8 42 6 42 32 0 24-18 36-42 32C26 90 8 78 8 54c0-26 18-40 42-32z'], ['M26 48l10-14 10 14zM54 48l10-14 10 14zM22 60l9 5 6-4 7 6 6-5 6 5 7-6 6 4 9-5c-4 14-14 20-28 20S26 74 22 60z', 'h']],
  cerezo: [[giros(5, a => `M50 50C${p(30, a - 0.62)} ${p(44, a - 0.42)} ${p(42, a - 0.14)}L${p(36, a)}L${p(42, a + 0.14)}C${p(44, a + 0.42)} ${p(30, a + 0.62)} 50 50z`)], [redondo(50, 50, 7), 'h']],
  lava: [['M52 6c4 20 28 28 28 54 0 20-13 32-30 32S20 80 20 60c0-14 9-20 13-32 6 5 8 10 8 16C49 34 54 22 52 6z'], ['M51 50c2 10 13 13 13 25 0 8-6 13-14 13s-14-5-14-13c0-9 12-12 15-25z', 'h']],
  hielo: [[giros(6, a => `M50 50L${p(42, a)}M${p(24, a)}L${p(36, a - 0.36)}M${p(24, a)}L${p(36, a + 0.36)}`), 'l:6']],
};
// claro y oscuro: el cuerpo. filo: línea fina del borde. tinta: puntos. luz: el emblema encendido.
const PIEL = {
  muertos: { claro: '#ece4cc', oscuro: '#cfc4a4', filo: '#a99a74', tinta: '#4a2a72', luz: '#7a1aff', rug: 0.6 },
  orcos: { claro: '#5a5450', oscuro: '#3c3734', filo: '#7a6a5c', tinta: '#e8793a', luz: '#ff8a3a', rug: 0.55, metal: 0.35 },
  elfos: { claro: '#3f8a60', oscuro: '#276042', filo: '#d0a43a', tinta: '#f0dc9a', luz: '#c8ff9a', rug: 0.35 },
  egipto: { claro: '#e8cd92', oscuro: '#cfa963', filo: '#a47c34', tinta: '#2450a8', luz: '#0a48ff', rug: 0.7 },
  roma: { claro: '#f4f1ea', oscuro: '#d9d3c6', filo: '#c79a34', tinta: '#9a2030', luz: '#c02a00', rug: 0.25 },
  china: { claro: '#3fa57c', oscuro: '#227555', filo: '#e0be52', tinta: '#f6dc84', luz: '#ffd34a', rug: 0.22 },
  maya: { claro: '#33444a', oscuro: '#1d2a30', filo: '#2f9a8e', tinta: '#4fe0cc', luz: '#4fffe0', rug: 0.2 },
  india: { claro: '#b03a8c', oscuro: '#7f2264', filo: '#f0c24a', tinta: '#ffe08a', luz: '#ffd860', rug: 0.3 },
  halloween: { claro: '#ee8a34', oscuro: '#c96218', filo: '#8a3c0c', tinta: '#3a1c0a', luz: '#ffd23a', rug: 0.5 },
  cerezo: { claro: '#fbe6ea', oscuro: '#f2c6d2', filo: '#e08aa8', tinta: '#d8487e', luz: '#d8005a', rug: 0.3 },
  lava: { claro: '#4a3c3a', oscuro: '#2a201f', filo: '#a8401a', tinta: '#ff7a2a', luz: '#ff7a1a', rug: 0.75 },
  hielo: { claro: '#d6f0fb', oscuro: '#9fd2ec', filo: '#ffffff', tinta: '#2a78ac', luz: '#0070ff', rug: 0.12 },
};

function hoja() { const c = document.createElement('canvas'); c.width = c.height = L; return [c, c.getContext('2d')]; }
function textura(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export function emblema(x, id, tinta, hueco) {
  x.save(); x.translate(L / 2, L / 2); x.scale(1.5, 1.5); x.translate(-50, -50); x.lineCap = x.lineJoin = 'round';
  for (const [d, como = ''] of EMBLEMA[id]) {
    const [modo, ancho] = como.split(':'), color = modo === 'h' ? hueco : tinta, q = new Path2D(d);
    if (ancho) { x.strokeStyle = color; x.lineWidth = +ancho; x.stroke(q); } else { x.fillStyle = color; x.fill(q); }
  }
  x.restore();
}
function cara(id, n) {
  const k = PIEL[id], [c, x] = hoja(), g = x.createRadialGradient(L / 2, L / 2, 20, L / 2, L / 2, L * 0.74);
  g.addColorStop(0, k.claro); g.addColorStop(1, k.oscuro); x.fillStyle = g; x.fillRect(0, 0, L, L);
  x.strokeStyle = k.filo; x.lineWidth = 3; x.globalAlpha = 0.75; x.beginPath(); x.roundRect(25, 25, L - 50, L - 50, 24); x.stroke(); x.globalAlpha = 1;
  if (n === 1) emblema(x, id, k.tinta, k.claro);
  else for (const i of PUNTOS[n]) {
    const px = 70 + (i % 3) * 58, py = 70 + Math.floor(i / 3) * 58;
    x.fillStyle = 'rgba(0,0,0,0.28)'; x.beginPath(); x.arc(px, py + 2, 19, 0, TAU); x.fill();
    x.fillStyle = k.tinta; x.beginPath(); x.arc(px, py, 18, 0, TAU); x.fill();
  }
  return textura(c);
}

export const luzCalma = id => PIEL[id].luz;
export function crearDadoCalmo(id) {
  const k = PIEL[id], g = new THREE.Group();
  const mats = CARAS.map(n => new THREE.MeshStandardMaterial({ map: cara(id, n), roughness: k.rug, metalness: k.metal || 0 }));
  // En la cara del 1, el mismo emblema en negro y blanco: es lo único que se enciende.
  const [c, x] = hoja(); x.fillStyle = '#000'; x.fillRect(0, 0, L, L); emblema(x, id, '#fff', '#000');
  const uno = mats[CARAS.indexOf(1)]; uno.emissiveMap = textura(c); uno.emissive = new THREE.Color(k.luz); uno.emissiveIntensity = 0;
  const cubo = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 5, 0.15), mats); cubo.castShadow = true; g.add(cubo);
  g.userData.vida = (t, despierta) => { uno.emissiveIntensity = despierta * (0.95 + Math.sin(t * 3.2) * 0.2); };
  return g;
}
