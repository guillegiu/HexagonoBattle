// Dados temáticos: se ven en Assets y cada jugador los puede elegir como skin; todos los ven cuando tira.
// Las caras se dibujan en un lienzo: fondo, forma del punto y, si brilla, qué parte se enciende.
// La cara del 1 lleva una figura en relieve (dadofiguras.js) y cada tema suelta sus propias partículas.

import * as THREE from 'three';
import { FIGURAS, crearAura } from './dadofiguras.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PUNTOS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const CARAS = [2, 5, 1, 6, 3, 4];
const L = 256, TAU = Math.PI * 2;

// Azar con semilla: el dibujo de la cara y el de su brillo tienen que coincidir.
const azar = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

const degrade = (x, a, b) => {
  const g = x.createRadialGradient(L / 2, L / 2, 25, L / 2, L / 2, L * 0.72);
  g.addColorStop(0, a); g.addColorStop(1, b);
  x.fillStyle = g; x.fillRect(0, 0, L, L);
};
function motas(x, rnd, color, n, r = 3) {
  x.fillStyle = color;
  for (let i = 0; i < n; i++) { x.beginPath(); x.arc(rnd() * L, rnd() * L, rnd() * r + 0.5, 0, TAU); x.fill(); }
}
function grietas(x, rnd, color, n, ancho, pasos = 7, salto = 34) {
  x.strokeStyle = color; x.lineCap = 'round'; x.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    let px = rnd() * L, py = rnd() < 0.5 ? 0 : L, a = py ? -Math.PI / 2 : Math.PI / 2;
    x.lineWidth = ancho * (0.6 + rnd() * 0.8);
    x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < pasos; k++) { a += (rnd() - 0.5) * 1.5; px += Math.cos(a) * salto; py += Math.sin(a) * salto; x.lineTo(px, py); }
    x.stroke();
  }
}
const marco = (x, color, ancho, margen, radio = 18) => { x.strokeStyle = color; x.lineWidth = ancho; x.beginPath(); x.roundRect(margen, margen, L - margen * 2, L - margen * 2, radio); x.stroke(); };
const disco = (x, px, py, r, color) => { x.fillStyle = color; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); };
const poligono = (x, px, py, pts, color) => { x.fillStyle = color; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(px + a, py + b) : x.moveTo(px + a, py + b))); x.closePath(); x.fill(); };

function hoja(x, px, py, r, giro, color, nervio) {
  x.save(); x.translate(px, py); x.rotate(giro);
  x.fillStyle = color; x.beginPath(); x.moveTo(0, -r); x.quadraticCurveTo(r * 0.95, -r * 0.1, 0, r); x.quadraticCurveTo(-r * 0.95, -r * 0.1, 0, -r); x.fill();
  x.strokeStyle = nervio; x.lineWidth = r * 0.1; x.beginPath(); x.moveTo(0, -r * 0.7); x.lineTo(0, r * 1.15); x.stroke();
  x.restore();
}
function flor(x, px, py, r, petalos, color, centro, muesca = false) {
  for (let i = 0; i < petalos; i++) {
    x.save(); x.translate(px, py); x.rotate((i / petalos) * TAU);
    x.fillStyle = color; x.beginPath(); x.ellipse(0, -r * 0.55, r * 0.36, r * 0.5, 0, 0, TAU); x.fill();
    if (muesca) { x.fillStyle = 'rgba(200,60,110,0.55)'; x.fillRect(-r * 0.03, -r * 0.7, r * 0.06, r * 0.4); }
    x.restore();
  }
  disco(x, px, py, r * 0.24, centro);
}

// aro: borde del hueco donde va la figura del 1. fx: partículas que lo rodean y que deja al rodar.
export const TEMAS_DADO = [
  { id: 'clasico', nombre: 'Clásico', nota: 'El que usa hoy el juego.', roughness: 0.35,
    fondo: x => degrade(x, '#fffaf0', '#eadfc4'),
    punto: (x, px, py, r, n) => { disco(x, px, py + 2, r, n === 1 ? '#7d1410' : '#0e0b08'); disco(x, px, py, r - 2.5, n === 1 ? '#c9281f' : '#2c241a'); } },
  { id: 'muertos', nombre: 'Hueso de Nekraal', nota: 'Hueso agrietado. En el 1, una calavera que despierta y arde con energía oscura.', roughness: 0.6, luz: 0x3dff9a, luzUno: 0x6a18e0, fuerza: 1.5, aro: '#5a1ca8', hueco: '#12061f',
    fx: { forma: 'alma', modo: 'espiral', n: 16, tam: 0.075, colores: [0xa24dff, 0x5a14b0, 0x2a0a4a, 0x5affa8] },
    fondo: (x, rnd) => { degrade(x, '#e6dfc6', '#a89c7c'); motas(x, rnd, 'rgba(90,76,50,0.35)', 60, 4); grietas(x, rnd, 'rgba(50,40,26,0.75)', 4, 2.6); },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.12, '#241d14'); disco(x, px, py, r * 0.75, '#5affa8'); },
    brillo: (x, px, py, r) => disco(x, px, py, r * 0.75, '#fff') },
  { id: 'orcos', nombre: 'Hierro de Brugash', nota: 'Hierro con púas. En el 1, un orco de ojos encendidos que ruge entre chispas.', roughness: 0.5, metalness: 0.45, puas: 0xd8cdb0, aro: '#e8682a', hueco: '#1c1210',
    fx: { forma: 'chispa', modo: 'sube', n: 14, tam: 0.05, colores: [0xff8a2a, 0xffc04a, 0xe03a1a] },
    fondo: (x, rnd) => { degrade(x, '#6a5a4c', '#3a302a'); motas(x, rnd, 'rgba(180,90,40,0.3)', 80, 6); grietas(x, rnd, 'rgba(20,14,10,0.6)', 5, 3, 3, 40); marco(x, '#241c18', 14, 14); for (const a of [30, L - 30]) for (const b of [30, L - 30]) { disco(x, a, b, 9, '#1c1613'); disco(x, a - 1, b - 2, 6.5, '#9a8f84'); } },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.15, '#1c1613'); disco(x, px, py, r * 0.88, '#e8682a'); } },
  { id: 'elfos', nombre: 'Esmeralda de Thalendir', nota: 'Madera clara y hojas. En el 1, una esmeralda que late dentro de una flor de oro.', roughness: 0.4, aro: '#d0a43a', hueco: '#24503a',
    fx: { forma: 'hoja', modo: 'orbita', n: 12, tam: 0.09, colores: [0x5fc08a, 0x3f9a6a, 0xd8e87a] },
    fondo: (x, rnd) => { degrade(x, '#f2ead0', '#cdbb8c'); x.strokeStyle = 'rgba(150,120,70,0.28)'; x.lineWidth = 3; for (let i = 0; i < 10; i++) { const y = i * 27 + rnd() * 10; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(80, y + rnd() * 26 - 13, 170, y + rnd() * 26 - 13, L, y); x.stroke(); } marco(x, '#d0a43a', 5, 17, 30); },
    punto: (x, px, py, r) => hoja(x, px, py, r * 1.35, 0.6, '#3f9a6a', '#24603f') },
  { id: 'egipto', nombre: 'Arenisca de Anukar', nota: 'Arenisca y lapislázuli. En el 1, un escarabajo que abre las alas y levanta el sol.', roughness: 0.75, esferas: 0xf2c84b, aro: '#1c3f94', hueco: '#e8c878',
    fx: { forma: 'grano', modo: 'orbita', n: 20, tam: 0.032, colores: [0xf2c84b, 0xe8c070, 0xfff0b0] },
    fondo: (x, rnd) => { degrade(x, '#ecd59a', '#c49c54'); motas(x, rnd, 'rgba(120,84,34,0.35)', 130, 2.5); marco(x, '#b8862a', 7, 16, 6); },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.15, '#8a6420'); disco(x, px, py, r * 0.92, '#2450b8'); } },
  { id: 'roma', nombre: 'Mármol de Augustia', nota: 'Mármol veteado y púrpura. En el 1, un casco de centurión con penacho.', roughness: 0.2, esferas: 0xe0b040, aro: '#d0a02a', hueco: '#6a1420',
    fx: { forma: 'hoja', modo: 'cae', n: 12, tam: 0.075, colores: [0xd0a02a, 0xf0d070, 0x8a1c2a] },
    fondo: (x, rnd) => { degrade(x, '#ffffff', '#dcd8d2'); grietas(x, rnd, 'rgba(130,130,146,0.4)', 5, 3.4, 9, 30); grietas(x, rnd, 'rgba(190,160,110,0.35)', 2, 2, 9, 30); },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.12, '#d0a02a'); disco(x, px, py, r * 0.84, '#8a1c2a'); } },
  { id: 'china', nombre: 'Jade de Shenru', nota: 'Jade pulido. En el 1, un dragón rojo y dorado que echa fuego.', roughness: 0.12, aro: '#f2c84b', hueco: '#0e4a36',
    fx: { forma: 'chispa', modo: 'espiral', n: 14, tam: 0.05, colores: [0xf2c84b, 0xff5a2a, 0xffe08a] },
    fondo: (x, rnd) => { degrade(x, '#7fd8ae', '#2f9470'); grietas(x, rnd, 'rgba(230,255,240,0.3)', 5, 9, 7, 36); marco(x, 'rgba(14,74,54,0.7)', 5, 16, 10); marco(x, 'rgba(14,74,54,0.45)', 3, 26, 6); },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.08, '#5a120c'); disco(x, px, py, r * 0.88, '#e03a2a'); } },
  { id: 'maya', nombre: 'Obsidiana de Ixara', nota: 'Vidrio volcánico y turquesa. En el 1, una pirámide que se enciende por dentro.', roughness: 0.1, metalness: 0.2, aro: '#c9a03a', hueco: '#0c1c20',
    fx: { forma: 'cuadro', modo: 'espiral', n: 14, tam: 0.05, colores: [0x3ae0c8, 0x1a9a8c, 0xf2c84b] },
    fondo: (x, rnd) => { degrade(x, '#3a3f4a', '#12141a'); for (let i = 0; i < 9; i++) poligono(x, rnd() * L, rnd() * L, [[0, 0], [70 * rnd() + 20, 24 * rnd()], [30 * rnd(), 70 * rnd() + 20]], 'rgba(150,170,200,0.1)'); x.fillStyle = '#c9a03a'; for (let i = 0; i < 8; i++) for (const y of [12, L - 20]) x.fillRect(24 + i * 27, y, 15, 8); },
    punto: (x, px, py, r) => { const q = r * 0.98; x.fillStyle = '#0c5a54'; x.fillRect(px - q, py - q, q * 2, q * 2); x.fillStyle = '#3ae0c8'; x.fillRect(px - q * 0.8, py - q * 0.8, q * 1.6, q * 1.6); } },
  { id: 'india', nombre: 'Loto de Indrala', nota: 'Esmalte magenta y oro. En el 1, un loto que se abre y se cierra.', roughness: 0.25, esferas: 0xf2c84b, aro: '#f2c84b', hueco: '#4a0e42',
    fx: { forma: 'petalo', modo: 'orbita', n: 14, tam: 0.075, colores: [0xff9ad8, 0xffd860, 0xffffff] },
    fondo: x => { degrade(x, '#d84ab4', '#7a1c6a'); marco(x, '#f2c84b', 6, 15, 26); x.strokeStyle = 'rgba(255,220,140,0.55)'; x.lineWidth = 3; for (let i = 0; i < 8; i++) for (const y of [30, L - 30]) { x.beginPath(); x.arc(38 + i * 26, y, 11, y < 99 ? 0 : Math.PI, y < 99 ? Math.PI : TAU); x.stroke(); } },
    punto: (x, px, py, r) => flor(x, px, py, r * 1.3, 8, '#ffd860', '#fff6e0') },
  { id: 'halloween', nombre: 'Calabaza', nota: 'Gajos naranjas y murciélagos. En el 1, una calabaza con la vela titilando.', roughness: 0.55, aro: '#ffb020', hueco: '#2a0e04',
    fx: { forma: 'murcielago', modo: 'orbita', n: 7, tam: 0.13, colores: [0x1a1024, 0x2c1a3c] },
    fondo: x => { degrade(x, '#f8922a', '#c2540e'); x.strokeStyle = 'rgba(120,46,4,0.45)'; x.lineWidth = 8; for (const k of [-0.85, -0.4, 0, 0.4, 0.85]) { x.beginPath(); x.moveTo(L / 2 + k * 40, 0); x.quadraticCurveTo(L / 2 + k * 210, L / 2, L / 2 + k * 40, L); x.stroke(); } },
    punto: (x, px, py, r) => disco(x, px, py, r * 1.05, '#2a1408') },
  { id: 'cerezo', nombre: 'Flor de cerezo', nota: 'Rosa pálido, una flor por punto. En el 1, una flor grande que gira y suelta pétalos.', roughness: 0.3, aro: '#e84a86', hueco: '#ffe0ea',
    fx: { forma: 'petalo', modo: 'cae', n: 18, tam: 0.075, colores: [0xffb0cc, 0xf47aa8, 0xffe0ea] },
    fondo: (x, rnd) => { degrade(x, '#fff4f7', '#f6bcd0'); for (let i = 0; i < 12; i++) { x.save(); x.translate(rnd() * L, rnd() * L); x.rotate(rnd() * 6); x.fillStyle = 'rgba(240,130,170,0.25)'; x.beginPath(); x.ellipse(0, 0, 12, 6, 0, 0, TAU); x.fill(); x.restore(); } },
    punto: (x, px, py, r) => flor(x, px, py, r * 1.4, 5, '#e84a86', '#fff0b0', true) },
  { id: 'lava', nombre: 'Lava', nota: 'Roca con grietas al rojo vivo. En el 1, un cráter que entra en erupción.', roughness: 0.8, luz: 0xff5a10, fuerza: 1.9, aro: '#ff7a20', hueco: '#120808',
    fx: { forma: 'chispa', modo: 'sube', n: 18, tam: 0.055, colores: [0xff6a1a, 0xffb03a, 0xff3a0a] },
    fondo: (x, rnd) => { degrade(x, '#3a2c2a', '#171010'); motas(x, rnd, 'rgba(90,70,66,0.5)', 70, 5); grietas(x, rnd, '#ff7a20', 5, 4); },
    fondoLuz: (x, rnd) => { for (let i = 0; i < 70 * 3; i++) rnd(); grietas(x, rnd, '#fff', 5, 4); },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.15, '#0c0606'); disco(x, px, py, r * 0.9, '#ff8a2a'); disco(x, px, py, r * 0.45, '#ffe08a'); },
    brillo: (x, px, py, r) => disco(x, px, py, r * 0.9, '#fff') },
  { id: 'hielo', nombre: 'Hielo', nota: 'Translúcido y con escarcha. En el 1, cristales que crecen y brillan.', roughness: 0.06, opacidad: 0.86, aro: '#ffffff', hueco: '#2a78b8',
    fx: { forma: 'copo', modo: 'cae', n: 18, tam: 0.06, colores: [0xffffff, 0xc8ecff] },
    fondo: (x, rnd) => { degrade(x, '#d6f2ff', '#6cbcea'); grietas(x, rnd, 'rgba(255,255,255,0.75)', 6, 3, 5, 40); marco(x, 'rgba(255,255,255,0.7)', 12, 6, 30); },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.05, '#ffffff'); disco(x, px, py, r * 0.86, '#17548c'); } },
];

function lienzo(tema, n, encendido) {
  const c = document.createElement('canvas');
  c.width = c.height = L;
  const x = c.getContext('2d'), rnd = azar(n * 7919 + 13);
  if (encendido) { x.fillStyle = '#000'; x.fillRect(0, 0, L, L); if (tema.fondoLuz) tema.fondoLuz(x, rnd); } else tema.fondo(x, rnd);
  // El hueco donde se apoya la figura del 1; si el tema brilla, se enciende el aro.
  if (n === 1 && tema.aro) {
    if (!encendido) disco(x, L / 2, L / 2, 92, tema.hueco);
    x.strokeStyle = encendido ? '#fff' : tema.aro; x.lineWidth = 9;
    x.beginPath(); x.arc(L / 2, L / 2, 92, 0, TAU); x.stroke();
  }
  const pinta = encendido ? tema.brillo : tema.punto;
  if (n !== 1 || !tema.aro) for (const i of PUNTOS[n]) pinta(x, 67 + (i % 3) * 61, 67 + Math.floor(i / 3) * 61, n === 1 ? 25 : 21, n);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Un dado de lado 1, centrado, con las caras en el mismo orden que el clásico. Se puede tirar o exhibir.
export function crearDado(id) {
  const tema = TEMAS_DADO.find(t => t.id === id) || TEMAS_DADO[0];
  const g = new THREE.Group();
  const mats = CARAS.map(n => {
    const o = { map: lienzo(tema, n, false), roughness: tema.roughness, metalness: tema.metalness || 0 };
    if (tema.luz) Object.assign(o, { emissive: (n === 1 && tema.luzUno) || tema.luz, emissiveIntensity: tema.fuerza, emissiveMap: lienzo(tema, n, true) });
    if (tema.opacidad) Object.assign(o, { transparent: true, opacity: tema.opacidad });
    return new THREE.MeshStandardMaterial(o);
  });
  const cubo = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 4, tema.puas ? 0.18 : 0.14), mats);
  cubo.castShadow = true;
  g.add(cubo);
  // Adornos de esquina: quedan dentro del cubo de lado 1, así el dado sigue apoyando bien.
  if (tema.puas || tema.esferas) {
    const mat = tema.puas ? new THREE.MeshStandardMaterial({ color: tema.puas, roughness: 0.5, flatShading: true }) : new THREE.MeshStandardMaterial({ color: tema.esferas, metalness: 0.7, roughness: 0.25 });
    const geo = tema.puas ? new THREE.ConeGeometry(0.085, 0.24, 6) : new THREE.SphereGeometry(0.085, 12, 10);
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
      const m = new THREE.Mesh(geo, mat), d = new THREE.Vector3(x, y, z);
      m.position.copy(d).multiplyScalar(tema.puas ? 0.43 : 0.412);
      if (tema.puas) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      m.castShadow = true;
      g.add(m);
    }
  }
  // vida(t, k): mueve figura, brillo y partículas. k va de 0 a 1: cuánto "despertó" la figura del 1.
  if (FIGURAS[tema.id]) {
    const figura = new THREE.Group();
    figura.position.y = 0.49;
    figura.rotation.x = -Math.PI / 2;
    g.add(figura);
    const mover = FIGURAS[tema.id](figura);
    const aura = crearAura(tema.fx);
    g.add(aura.grupo);
    g.userData.vida = (t, k = 0) => {
      mover(t, k);
      if (tema.luz) mats.forEach((m, i) => { m.emissiveIntensity = tema.fuerza * (1 + Math.sin(t * 3 + i) * 0.35 + (CARAS[i] === 1 ? k * 0.4 : 0)); });
      // Las partículas no giran con el dado: flotan siempre derechas a su alrededor.
      aura.grupo.quaternion.copy(g.quaternion).invert();
      aura.mover(t, k);
    };
  }
  return g;
}
