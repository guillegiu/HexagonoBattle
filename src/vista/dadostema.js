// Dados temáticos: se ven en Assets y cada jugador los puede elegir como skin; todos los ven cuando tira.
// Las caras se dibujan en un lienzo: la forma del punto y, en el clásico, también el fondo.
// Los que llevan fx son los especiales y se arman en dadosnobles.js. Su versión anterior, más cargada, está desestimada: dadosviejos.js.

import * as THREE from 'three';
import { crearDadoCalmo } from './dadoscalmos.js';
import { NUMEROS } from './dadosnumeros.js';
import { crearDadoNoble, notaNoble } from './dadosnobles.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const PUNTOS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export const CARAS = [2, 5, 1, 6, 3, 4];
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

// El emblema que sale en el 1 de cada especial.
const EMBLEMAS = {
  muertos: ['Hueso grabado', 'una calavera'], orcos: ['Hierro grabado', 'un hacha'], elfos: ['Esmeralda grabada', 'una hoja'], egipto: ['Arenisca grabada', 'la cruz de la vida'], roma: ['Mármol grabado', 'una corona de laureles'], china: ['Jade grabado', 'una moneda antigua'],
    maya: ['Obsidiana grabada', 'una pirámide'], india: ['Loto grabado', 'un loto'], halloween: ['Calabaza grabada', 'una calabaza'], cerezo: ['Cerezo grabado', 'una flor'], lava: ['Lava grabada', 'una llama'], hielo: ['Hielo grabado', 'un copo'],
};
// fx: partículas que lo rodean y que deja al rodar. antes, aro, hueco, punto, puas y esferas son de la versión desestimada.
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
  { id: 'muertos', nombre: 'Hueso de Nekraal', antes: 'Hueso rajado con energía oscura corriendo por adentro. En el 1 se abre un portal: sube una calavera con cuernos entre llamas y manos de hueso.', aro: '#5a1ca8', hueco: '#12061f',
    fx: { forma: 'alma', modo: 'espiral', n: 16, tam: 0.075, onda: 0.22, colores: [0xa24dff, 0x5a14b0, 0x2a0a4a, 0x5affa8] },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.12, '#241d14'); disco(x, px, py, r * 0.75, '#5affa8'); } },
  { id: 'orcos', nombre: 'Hierro de Brugash', antes: 'Hierro oxidado con remaches y púas. En el 1, un hacha de guerra se levanta girando, cae sobre el escudo y parte el dado.', puas: 0xd8cdb0, aro: '#e8682a', hueco: '#1c1210',
    fx: { forma: 'chispa', modo: 'sube', n: 14, tam: 0.05, onda: 0.22, colores: [0xff8a2a, 0xffc04a, 0xe03a1a] },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.15, '#1c1613'); disco(x, px, py, r * 0.88, '#e8682a'); } },
  { id: 'elfos', nombre: 'Esmeralda de Thalendir', antes: 'Madera con filigrana de oro por donde pasa la luz. En el 1 se eleva una esmeralda y crecen enredaderas por los costados.', aro: '#d0a43a', hueco: '#24503a',
    fx: { forma: 'hoja', modo: 'orbita', n: 12, tam: 0.09, onda: 0.22, colores: [0x5fc08a, 0x3f9a6a, 0xd8e87a] },
    punto: (x, px, py, r) => hoja(x, px, py, r * 1.35, 0.6, '#3f9a6a', '#24603f') },
  { id: 'egipto', nombre: 'Arenisca de Anukar', antes: 'Bloques de arenisca con jeroglíficos que se encienden. En el 1, un escarabajo abre las alas, levanta el sol y cae arena por los costados.', esferas: 0xf2c84b, aro: '#1c3f94', hueco: '#e8c878',
    fx: { forma: 'grano', modo: 'orbita', n: 20, tam: 0.032, onda: 0.22, colores: [0xf2c84b, 0xe8c070, 0xfff0b0] },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.15, '#8a6420'); disco(x, px, py, r * 0.92, '#2450b8'); } },
  { id: 'roma', nombre: 'Mármol de Valtoria', antes: 'Mármol con vetas de oro. En el 1, el casco del centurión sube entre gladios y laureles, y caen los estandartes.', esferas: 0xe0b040, aro: '#d0a02a', hueco: '#6a1420',
    fx: { forma: 'hoja', modo: 'cae', n: 12, tam: 0.075, onda: 0.22, colores: [0xd0a02a, 0xf0d070, 0x8a1c2a] },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.12, '#d0a02a'); disco(x, px, py, r * 0.84, '#8a1c2a'); } },
  { id: 'china', nombre: 'Jade de Shenru', antes: 'Jade con nubes adentro. En el 1, un dragón se desenrosca y rodea el dado persiguiendo la perla.', aro: '#f2c84b', hueco: '#0e4a36',
    fx: { forma: 'chispa', modo: 'espiral', n: 14, tam: 0.05, onda: 0.22, colores: [0xf2c84b, 0xff5a2a, 0xffe08a] },
    punto: (x, px, py, r) => { disco(x, px, py, r * 1.08, '#5a120c'); disco(x, px, py, r * 0.88, '#e03a2a'); } },
  { id: 'maya', nombre: 'Obsidiana de Ixara', antes: 'Obsidiana con glifos turquesa. En el 1, la pirámide se levanta sobre el calendario y se abre un penacho de quetzal.', aro: '#c9a03a', hueco: '#0c1c20',
    fx: { forma: 'cuadro', modo: 'espiral', n: 14, tam: 0.05, onda: 0.22, colores: [0x3ae0c8, 0x1a9a8c, 0xf2c84b] },
    punto: (x, px, py, r) => { const q = r * 0.98; x.fillStyle = '#0c5a54'; x.fillRect(px - q, py - q, q * 2, q * 2); x.fillStyle = '#3ae0c8'; x.fillRect(px - q * 0.8, py - q * 0.8, q * 1.6, q * 1.6); } },
  { id: 'india', nombre: 'Loto de Indrala', antes: 'Esmalte magenta con mandalas de oro. En el 1, el loto se abre capa por capa y bajan guirnaldas de flores.', esferas: 0xf2c84b, aro: '#f2c84b', hueco: '#4a0e42',
    fx: { forma: 'petalo', modo: 'orbita', n: 14, tam: 0.075, onda: 0.22, colores: [0xff9ad8, 0xffd860, 0xffffff] },
    punto: (x, px, py, r) => flor(x, px, py, r * 1.3, 8, '#ffd860', '#fff6e0') },
  { id: 'halloween', nombre: 'Calabaza', antes: 'Una calabaza con la vela adentro. En el 1 salta la calabaza, salen murciélagos y fantasmas y chorrea baba verde.', aro: '#ffb020', hueco: '#2a0e04',
    fx: { forma: 'murcielago', modo: 'orbita', n: 7, tam: 0.13, onda: 0.22, colores: [0x1a1024, 0x2c1a3c] },
    punto: (x, px, py, r) => disco(x, px, py, r * 1.05, '#2a1408') },
  { id: 'cerezo', nombre: 'Flor de cerezo', antes: 'Porcelana rosada, reparada con oro. En el 1 la flor se abre, crecen ramas floridas y sube un remolino de pétalos.', aro: '#e84a86', hueco: '#ffe0ea',
    fx: { forma: 'petalo', modo: 'cae', n: 18, tam: 0.075, onda: 0.22, colores: [0xffb0cc, 0xf47aa8, 0xffe0ea] },
    punto: (x, px, py, r) => flor(x, px, py, r * 1.4, 5, '#e84a86', '#fff0b0', true) },
  { id: 'lava', nombre: 'Lava', antes: 'Roca partida con metal fundido corriendo por las grietas. En el 1, el cráter revienta: un surtidor y coladas que bajan por los costados.',
    fx: { forma: 'chispa', modo: 'sube', n: 14, tam: 0.034, onda: 0.22, colores: [0xff6a1a, 0xffb03a, 0xff3a0a] } },
  { id: 'hielo', nombre: 'Hielo', antes: 'Hielo macizo, con fracturas y burbujas adentro. En el 1, la escarcha lo cubre, brotan cristales y se levanta un copo.',
    fx: { forma: 'copo', modo: 'cae', n: 16, tam: 0.042, onda: 0.22, colores: [0xffffff, 0xc8ecff] } },
  ...NUMEROS,
  // Los grabados: la versión tranquila de cada especial. Se dibujan en dadoscalmos.js; grabado dice de cuál salen.
  ...Object.entries(EMBLEMAS).map(([base, [nombre, que]]) => ({ id: base + 'grabado', grabado: base, nombre, nota: `Un material liso, con puntos simples. En el 1 se enciende ${que}.` })),
];
for (const t of TEMAS_DADO) if (t.fx) t.nota = `${notaNoble(t.id)} En el 1 sale girando ${EMBLEMAS[t.id][1]} y se dibuja un sello de luz.`;
// Cuánto tarda una tirada en mostrarse, en milisegundos: los especiales se lucen más.
export const duraTirada = d => (d && d.fx ? 3550 : d && d.grabado ? 2800 : 2150);

export function lienzo(tema, n) {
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
  if (tema.fx) return crearDadoNoble(id, tema.fx);
  if (tema.grabado) return crearDadoCalmo(tema.grabado);
  const g = new THREE.Group(), cubo = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 4, 0.14), CARAS.map(n => new THREE.MeshStandardMaterial({ map: lienzo(tema, n), roughness: tema.roughness })));
  cubo.castShadow = true; g.add(cubo);
  return g;
}
