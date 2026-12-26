// Dados temáticos: se ven en Assets y cada jugador los puede elegir como skin; todos los ven cuando tira.
// Las caras se dibujan en un lienzo: la forma del punto y, en el clásico, también el fondo.
// El cuerpo, la figura del 1 y el piso de cada uno se arman en dadosvivos.js; acá van los puntos y las partículas.

import * as THREE from 'three';
import { crearDadoCalmo } from './dadoscalmos.js';
import { NUMEROS } from './dadosnumeros.js';
import { crearAura } from './dadofiguras.js';
import { FIGURAS, cuerpoVivo, sueloVivo } from './dadosvivos.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PUNTOS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const CARAS = [2, 5, 1, 6, 3, 4];
const L = 256, TAU = Math.PI * 2;

const degrade = (x, a, b) => {
  const g = x.createRadialGradient(L / 2, L / 2, 25, L / 2, L / 2, L * 0.72);
  g.addColorStop(0, a); g.addColorStop(1, b);
  x.fillStyle = g; x.fillRect(0, 0, L, L);
};
const disco = (x, px, py, r, color) => { x.fillStyle = color; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); };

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
  // De un solo color: ruedan como el clásico, sin figura ni partículas. [claro, oscuro, punto, borde del punto, punto del 1]
  ...Object.entries({
    rojo: ['Rojo', '#d8392e', '#a8201a', '#fff6e6', '#7a1410', '#ffd95a'], azul: ['Azul', '#2f6fd0', '#1c4798', '#fff6e6', '#12306a', '#ffd95a'], verde: ['Verde', '#2f9a5a', '#1c6c3c', '#fff6e6', '#104a28', '#ffd95a'],
    negro: ['Negro', '#3a3a40', '#1c1c21', '#fff6e6', '#08080a', '#ff5a4a'], violeta: ['Violeta', '#8a4fc4', '#5f2f94', '#fff6e6', '#3c1a62', '#ffd95a'], naranja: ['Naranja', '#f08a2a', '#cc6412', '#2c1a0c', '#a84c08', '#fff6e6'],
    celeste: ['Celeste', '#8fd4f0', '#5fb0d8', '#173a52', '#4a94ba', '#c9281f'], rosa: ['Rosa', '#f7a8c4', '#e67fa4', '#5a1a34', '#cc6488', '#c9281f'],
  }).map(([id, [nombre, claro, oscuro, tinta, hundido, uno]]) => ({ id, nombre, nota: 'El dado de siempre, en otro color.', roughness: 0.35, fondo: x => degrade(x, claro, oscuro),
    punto: (x, px, py, r, n) => { disco(x, px, py + 2, r, hundido); disco(x, px, py, r - 2.5, n === 1 ? uno : tinta); } })),
  { id: 'muertos', nombre: 'Hueso de Nekraal', nota: 'Hueso rajado con energía oscura corriendo por adentro. En el 1 se abre un portal: sube una calavera con cuernos entre llamas y manos de hueso.', aro: '#5a1ca8', hueco: '#12061f',
    fx: { forma: 'alma', modo: 'espiral', n: 16, tam: 0.075, onda: 0.22, colores: [0xa24dff, 0x5a14b0, 0x2a0a4a, 0x5affa8] },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.12, '#241d14'); disco(x, px, py, r * 0.75, '#5affa8'); } },
  { id: 'orcos', nombre: 'Hierro de Brugash', nota: 'Hierro oxidado con remaches y púas. En el 1, un hacha de guerra se levanta girando, cae sobre el escudo y parte el dado.', puas: 0xd8cdb0, aro: '#e8682a', hueco: '#1c1210',
    fx: { forma: 'chispa', modo: 'sube', n: 14, tam: 0.05, onda: 0.22, colores: [0xff8a2a, 0xffc04a, 0xe03a1a] },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.15, '#1c1613'); disco(x, px, py, r * 0.88, '#e8682a'); } },
  { id: 'elfos', nombre: 'Esmeralda de Thalendir', nota: 'Madera con filigrana de oro por donde pasa la luz. En el 1 se eleva una esmeralda y crecen enredaderas por los costados.', aro: '#d0a43a', hueco: '#24503a',
    fx: { forma: 'hoja', modo: 'orbita', n: 12, tam: 0.09, onda: 0.22, colores: [0x5fc08a, 0x3f9a6a, 0xd8e87a] },
    punto: (x, px, py, r) => hoja(x, px, py, r * 1.35, 0.6, '#3f9a6a', '#24603f') },
  { id: 'egipto', nombre: 'Arenisca de Anukar', nota: 'Bloques de arenisca con jeroglíficos que se encienden. En el 1, un escarabajo abre las alas, levanta el sol y cae arena por los costados.', esferas: 0xf2c84b, aro: '#1c3f94', hueco: '#e8c878',
    fx: { forma: 'grano', modo: 'orbita', n: 20, tam: 0.032, onda: 0.22, colores: [0xf2c84b, 0xe8c070, 0xfff0b0] },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.15, '#8a6420'); disco(x, px, py, r * 0.92, '#2450b8'); } },
  { id: 'roma', nombre: 'Mármol de Valtoria', nota: 'Mármol con vetas de oro. En el 1, el casco del centurión sube entre gladios y laureles, y caen los estandartes.', esferas: 0xe0b040, aro: '#d0a02a', hueco: '#6a1420',
    fx: { forma: 'hoja', modo: 'cae', n: 12, tam: 0.075, onda: 0.22, colores: [0xd0a02a, 0xf0d070, 0x8a1c2a] },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.12, '#d0a02a'); disco(x, px, py, r * 0.84, '#8a1c2a'); } },
  { id: 'china', nombre: 'Jade de Shenru', nota: 'Jade con nubes adentro. En el 1, un dragón se desenrosca y rodea el dado persiguiendo la perla.', aro: '#f2c84b', hueco: '#0e4a36',
    fx: { forma: 'chispa', modo: 'espiral', n: 14, tam: 0.05, onda: 0.22, colores: [0xf2c84b, 0xff5a2a, 0xffe08a] },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.08, '#5a120c'); disco(x, px, py, r * 0.88, '#e03a2a'); } },
  { id: 'maya', nombre: 'Obsidiana de Ixara', nota: 'Obsidiana con glifos turquesa. En el 1, la pirámide se levanta sobre el calendario y se abre un penacho de quetzal.', aro: '#c9a03a', hueco: '#0c1c20',
    fx: { forma: 'cuadro', modo: 'espiral', n: 14, tam: 0.05, onda: 0.22, colores: [0x3ae0c8, 0x1a9a8c, 0xf2c84b] },
    punto: (x, px, py, r) => { const q = r * 0.98; x.fillStyle = '#0c5a54'; x.fillRect(px - q, py - q, q * 2, q * 2); x.fillStyle = '#3ae0c8'; x.fillRect(px - q * 0.8, py - q * 0.8, q * 1.6, q * 1.6); } },
  { id: 'india', nombre: 'Loto de Indrala', nota: 'Esmalte magenta con mandalas de oro. En el 1, el loto se abre capa por capa y bajan guirnaldas de flores.', esferas: 0xf2c84b, aro: '#f2c84b', hueco: '#4a0e42',
    fx: { forma: 'petalo', modo: 'orbita', n: 14, tam: 0.075, onda: 0.22, colores: [0xff9ad8, 0xffd860, 0xffffff] },
    punto: (x, px, py, r) => flor(x, px, py, r * 1.3, 8, '#ffd860', '#fff6e0') },
  { id: 'halloween', nombre: 'Calabaza', nota: 'Una calabaza con la vela adentro. En el 1 salta la calabaza, salen murciélagos y fantasmas y chorrea baba verde.', aro: '#ffb020', hueco: '#2a0e04',
    fx: { forma: 'murcielago', modo: 'orbita', n: 7, tam: 0.13, onda: 0.22, colores: [0x1a1024, 0x2c1a3c] },
    punto: (x, px, py, r) => disco(x, px, py, r * 1.05, '#2a1408') },
  { id: 'cerezo', nombre: 'Flor de cerezo', nota: 'Porcelana rosada, reparada con oro. En el 1 la flor se abre, crecen ramas floridas y sube un remolino de pétalos.', aro: '#e84a86', hueco: '#ffe0ea',
    fx: { forma: 'petalo', modo: 'cae', n: 18, tam: 0.075, onda: 0.22, colores: [0xffb0cc, 0xf47aa8, 0xffe0ea] },
    punto: (x, px, py, r) => flor(x, px, py, r * 1.4, 5, '#e84a86', '#fff0b0', true) },
  // El cuerpo de estos dos se dibuja en dadosvivos.js.
  { id: 'lava', nombre: 'Lava', nota: 'Roca partida con metal fundido corriendo por las grietas. En el 1, el cráter revienta: un surtidor y coladas que bajan por los costados.',
    fx: { forma: 'chispa', modo: 'sube', n: 14, tam: 0.034, onda: 0.22, colores: [0xff6a1a, 0xffb03a, 0xff3a0a] } },
  { id: 'hielo', nombre: 'Hielo', nota: 'Hielo macizo, con fracturas y burbujas adentro. En el 1, la escarcha lo cubre, brotan cristales y se levanta un copo.',
    fx: { forma: 'copo', modo: 'cae', n: 16, tam: 0.042, onda: 0.22, colores: [0xffffff, 0xc8ecff] } },
  ...NUMEROS,
  // Los grabados: la versión tranquila de cada especial. Se dibujan en dadoscalmos.js; grabado dice de cuál salen.
  ...Object.entries({ muertos: ['Hueso grabado', 'una calavera'], orcos: ['Hierro grabado', 'un hacha'], elfos: ['Esmeralda grabada', 'una hoja'], egipto: ['Arenisca grabada', 'la cruz de la vida'], roma: ['Mármol grabado', 'una corona de laureles'], china: ['Jade grabado', 'una moneda antigua'],
    maya: ['Obsidiana grabada', 'una pirámide'], india: ['Loto grabado', 'un loto'], halloween: ['Calabaza grabada', 'una calabaza'], cerezo: ['Cerezo grabado', 'una flor'], lava: ['Lava grabada', 'una llama'], hielo: ['Hielo grabado', 'un copo'],
  }).map(([base, [nombre, que]]) => ({ id: base + 'grabado', grabado: base, nombre, nota: `Un material liso, con puntos simples. En el 1 se enciende ${que}.` })),
];
// Cuánto tarda una tirada en mostrarse, en milisegundos: los especiales se lucen más.
export const duraTirada = d => (d && d.fx ? 3800 : d && d.grabado ? 2800 : 2150);

function lienzo(tema, n) {
  const c = document.createElement('canvas');
  c.width = c.height = L;
  const x = c.getContext('2d');
  if (tema.cara) tema.cara(x, n);
  if (tema.fondo) tema.fondo(x);
  // El hueco donde se apoya la figura del 1.
  if (n === 1 && tema.aro) { disco(x, L / 2, L / 2, 97, tema.aro); disco(x, L / 2, L / 2, 88, tema.hueco); }
  else if (!tema.cara) for (const i of PUNTOS[n]) tema.punto(x, 67 + (i % 3) * 61, 67 + Math.floor(i / 3) * 61, n === 1 ? 25 : 21, n);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Un dado de lado 1, centrado, con las caras en el mismo orden que el clásico. Se puede tirar o exhibir.
export function crearDado(id) {
  const tema = TEMAS_DADO.find(t => t.id === id) || TEMAS_DADO[0];
  if (tema.grabado) return crearDadoCalmo(tema.grabado);
  const g = new THREE.Group();
  const vivo = FIGURAS[tema.id] ? { uT: { value: 0 }, uK: { value: 0 }, uS: { value: 0 } } : null;
  const mats = vivo ? cuerpoVivo(tema.id, CARAS, PUNTOS, vivo, n => lienzo(tema, n)) : CARAS.map(n => new THREE.MeshStandardMaterial({ map: lienzo(tema, n), roughness: tema.roughness }));
  const cubo = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 4, tema.puas ? 0.18 : 0.14), mats);
  cubo.castShadow = true;
  g.add(cubo);
  // Adornos de esquina: quedan dentro del cubo de lado 1, así el dado sigue apoyando bien.
  if (tema.puas || tema.esferas) {
    const mat = tema.puas ? new THREE.MeshStandardMaterial({ color: tema.puas, flatShading: true }) : new THREE.MeshStandardMaterial({ color: tema.esferas, roughness: 0.25 });
    const geo = tema.puas ? new THREE.ConeGeometry(0.085, 0.24, 6) : new THREE.SphereGeometry(0.085, 12, 10);
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
      const m = new THREE.Mesh(geo, mat), d = new THREE.Vector3(x, y, z);
      m.position.copy(d).multiplyScalar(tema.puas ? 0.43 : 0.412);
      if (tema.puas) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      m.castShadow = true;
      g.add(m);
    }
  }
  // vida(t, k, s): mueve figura, brillo y partículas. k va de 0 a 1: cuánto "despertó" la figura del 1. s: segundos desde que despertó.
  if (vivo) {
    const figura = new THREE.Group();
    figura.position.y = 0.49;
    figura.rotation.x = -Math.PI / 2;
    g.add(figura);
    const mover = FIGURAS[tema.id](figura, vivo);
    const aura = crearAura(tema.fx);
    g.add(aura.grupo);
    // El piso solo cambia en una tirada: en las muestras el dado está en el aire.
    const suelo = sueloVivo(tema.id, vivo);
    g.add(suelo.grupo);
    g.userData.vida = (t, k = 0, s = k * 1.6) => {
      vivo.uT.value = t; vivo.uK.value = k; vivo.uS.value = s;
      if (g.userData.rueda) suelo.mover(k, s, g);
      mover(t, k, s);
      // Las partículas no giran con el dado: flotan siempre derechas a su alrededor.
      aura.grupo.quaternion.copy(g.quaternion).invert();
      aura.mover(t, k);
    };
  }
  return g;
}
