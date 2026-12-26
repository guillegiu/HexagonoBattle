// Los dados especiales. TEMAS_DADO (dadostema.js) los arma con esto a todos los que llevan fx.
// Cada uno es un material trabajado, con una guarda en el borde y los puntos engarzados. Al frenar, los puntos de la cara que salió se encienden
// uno tras otro, la luz corre por las vetas y el piso se ilumina. En el 1 sale del dado el emblema en relieve, con un sello de luz en el piso.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { emblema } from './dadoscalmos.js';
import { crearAura } from './dadofiguras.js';

const PUNTOS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const CARAS = [2, 5, 1, 6, 3, 4], L = 512, C = L / 2, TAU = Math.PI * 2, BORDE = 62;
const lugar = i => [C + (i % 3 - 1) * 104, C + (Math.floor(i / 3) - 1) * 104];
function azar(s) { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hoja() { const c = document.createElement('canvas'); c.width = c.height = L; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; return [c, x]; }

// ---- Trazos del material. Reciben r (azar propio de la cara) y devuelven los caminos, para repetirlos en la luz.
// Una veta que cruza la cara, quebrada o suave, con alguna rama.
function vetas(r, n, quiebre, ramas = 0.5) {
  const p = new Path2D();
  const una = (x, y, a, pasos, largo) => {
    p.moveTo(x, y);
    for (let i = 0; i < pasos; i++) { a += (r() - 0.5) * quiebre; x += Math.cos(a) * largo; y += Math.sin(a) * largo; p.lineTo(x, y); if (r() < ramas / pasos) { una(x, y, a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.6), Math.ceil(pasos / 2), largo * 0.8); p.moveTo(x, y); } }
  };
  for (let i = 0; i < n; i++) { const a = r() * TAU; una(C - Math.cos(a) * 330 + (r() - 0.5) * 240, C - Math.sin(a) * 330 + (r() - 0.5) * 240, a, 15, 46); }
  return p;
}
function ladrillos() { const p = new Path2D(); for (let f = 0; f <= 6; f++) { const y = f * L / 6; p.moveTo(0, y); p.lineTo(L, y); for (let k = 0; k < 4; k++) { const x = (k + (f % 2) * 0.5) * L / 4; p.moveTo(x, y); p.lineTo(x, y + L / 6); } } return p; }
function facetas(r) { const p = new Path2D(), q = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) q.push([(i + (r() - 0.5) * 0.5) * L / 4, (j + (r() - 0.5) * 0.5) * L / 4]); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = q[i * 5 + j], b = q[i * 5 + j + 1], c = q[(i + 1) * 5 + j], d = q[(i + 1) * 5 + j + 1]; p.moveTo(...a); p.lineTo(...b); p.lineTo(...c); p.closePath(); p.moveTo(...b); p.lineTo(...d); } return p; }
function mandala() { const p = new Path2D(); for (const [n, a, b] of [[12, 40, 96], [18, 96, 158], [24, 158, 226]]) for (let i = 0; i < n; i++) { const t = i * TAU / n, w = Math.PI / n, q = (x, y) => [C + Math.cos(y) * x, C + Math.sin(y) * x]; p.moveTo(...q(a, t - w)); p.quadraticCurveTo(...q(b, t - w), ...q(b, t)); p.quadraticCurveTo(...q(b, t + w), ...q(a, t + w)); } return p; }
function nubes(r) { const p = new Path2D(); for (let i = 0; i < 7; i++) { const x = r() * L, y = r() * L, s = 26 + r() * 22; p.moveTo(x - s * 2.4, y); p.lineTo(x + s * 2.2, y); p.moveTo(x + s, y); p.arc(x, y, s, 0, Math.PI, true); p.moveTo(x - s * 0.4, y - s * 0.1); p.arc(x - s * 0.9, y - s * 0.1, s * 0.5, 0, Math.PI * 1.4, true); } return p; }
function gajos() { const p = new Path2D(); for (let i = 0; i <= 6; i++) { const x = C + (i - 3) * 92; p.moveTo(C + (x - C) * 0.75, -8); p.quadraticCurveTo(x + (x - C) * 0.35, C, C + (x - C) * 0.75, L + 8); } return p; }
// Placas de roca o de hielo: los bordes entre celdas.
function placas(r, n) {
  const s = Array.from({ length: n }, () => [r() * L, r() * L]), p = new Path2D(), T = 8, cerca = (x, y) => { let m = 1e9, k = 0; s.forEach(([a, b], i) => { const d = (a - x) ** 2 + (b - y) ** 2; if (d < m) { m = d; k = i; } }); return k; };
  const g = []; for (let i = 0; i <= L / T; i++) { g.push([]); for (let j = 0; j <= L / T; j++) g[i].push(cerca(i * T, j * T)); }
  for (let i = 0; i < L / T; i++) for (let j = 0; j < L / T; j++) { const m = [], x = i * T, y = j * T; if (g[i][j] !== g[i + 1][j]) m.push([x + T / 2, y]); if (g[i][j] !== g[i][j + 1]) m.push([x, y + T / 2]); if (g[i + 1][j] !== g[i + 1][j + 1]) m.push([x + T, y + T / 2]); if (g[i][j + 1] !== g[i + 1][j + 1]) m.push([x + T / 2, y + T]); if (m.length > 1) { p.moveTo(...m[0]); for (const q of m.slice(1)) p.lineTo(...q); } }
  return p;
}

// ---- Guardas del borde. Se dibujan en un lado y se repiten girando.
const GUARDA = {
  lisa: () => { const p = new Path2D(); p.roundRect(BORDE - 12, BORDE - 12, L - 2 * BORDE + 24, L - 2 * BORDE + 24, 34); p.roundRect(BORDE + 2, BORDE + 2, L - 2 * BORDE - 4, L - 2 * BORDE - 4, 26); return [p, 4]; },
  greca: () => { const p = new Path2D(), n = 7, a = (L - 2 * BORDE) / n, h = 24; for (let i = 0; i < n; i++) { const x = BORDE + i * a, y = BORDE + 12; p.moveTo(x, y); p.lineTo(x, y - h); p.lineTo(x + a * 0.78, y - h); p.lineTo(x + a * 0.78, y - h * 0.3); p.lineTo(x + a * 0.36, y - h * 0.3); p.lineTo(x + a * 0.36, y - h * 0.62); } p.moveTo(BORDE, BORDE + 12); p.lineTo(L - BORDE, BORDE + 12); return [p, 5, 4]; },
  escalones: () => { const p = new Path2D(), n = 6, a = (L - 2 * BORDE) / n; for (let i = 0; i < n; i++) { const x = BORDE + i * a, y = BORDE + 14; p.moveTo(x, y); for (const [u, v] of [[0.16, 0], [0.16, 10], [0.33, 10], [0.33, 20], [0.67, 20], [0.67, 10], [0.84, 10], [0.84, 0], [1, 0]]) p.lineTo(x + a * u, y - v); } return [p, 5, 4]; },
  remaches: () => { const p = new Path2D(); p.roundRect(BORDE, BORDE, L - 2 * BORDE, L - 2 * BORDE, 22); for (const i of [0, 1, 2, 3]) { const x = BORDE + 8 + i * (L - 2 * BORDE - 16) / 4; p.moveTo(x + 7, BORDE); p.arc(x, BORDE, 7, 0, TAU); } return [p, 7, 4]; },
  barras: () => { const p = new Path2D(), n = 13, a = (L - 2 * BORDE) / n; for (let i = 0; i <= n; i++) { p.moveTo(BORDE + i * a, BORDE - 14); p.lineTo(BORDE + i * a, BORDE + 6); } p.moveTo(BORDE - 4, BORDE + 14); p.lineTo(L - BORDE + 4, BORDE + 14); return [p, 7, 4]; },
  petalos: () => { const p = new Path2D(), n = 9, a = (L - 2 * BORDE) / n; for (let i = 0; i < n; i++) { const x = BORDE + i * a; p.moveTo(x, BORDE + 10); p.quadraticCurveTo(x + a / 2, BORDE - 34, x + a, BORDE + 10); } p.moveTo(BORDE, BORDE + 10); p.lineTo(L - BORDE, BORDE + 10); return [p, 5, 4]; },
  roleo: () => { const p = new Path2D(), q = BORDE - 6; p.moveTo(q, q + 130); p.bezierCurveTo(q, q + 40, q + 40, q, q + 130, q); p.moveTo(q + 4, q + 92); p.bezierCurveTo(q + 60, q + 92, q + 64, q + 46, q + 36, q + 44); p.moveTo(q + 92, q + 4); p.bezierCurveTo(q + 92, q + 60, q + 46, q + 64, q + 44, q + 36); p.moveTo(q + 150, q); p.lineTo(L - q - 150, q); return [p, 5, 4]; },
};
// ---- Forma de los puntos
const PUNTO = {
  disco: r => { const p = new Path2D(); p.arc(0, 0, r, 0, TAU); return p; },
  rombo: r => new Path2D(`M0 ${-r * 1.2}L${r * 1.05} 0L0 ${r * 1.2}L${-r * 1.05} 0z`),
  cuadro: r => { const p = new Path2D(); p.roundRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8, r * 0.25); return p; },
  hoja: r => new Path2D(`M0 ${-r * 1.3}Q${r * 1.3} ${-r * 0.1} 0 ${r * 1.3}Q${-r * 1.3} ${-r * 0.1} 0 ${-r * 1.3}z`),
  hexa: r => new Path2D(`M${Array.from({ length: 6 }, (_, i) => `${(Math.sin(i * TAU / 6) * r * 1.1).toFixed(1)} ${(-Math.cos(i * TAU / 6) * r * 1.1).toFixed(1)}`).join('L')}z`),
  flor: r => { const p = new Path2D(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - TAU / 4, x = Math.cos(a) * r * 0.62, y = Math.sin(a) * r * 0.62; p.moveTo(x + r * 0.52, y); p.arc(x, y, r * 0.52, 0, TAU); } return p; },
  petalo8: r => { const p = new Path2D(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; p.moveTo(0, 0); p.quadraticCurveTo(Math.cos(a - 0.5) * r, Math.sin(a - 0.5) * r, Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25); p.quadraticCurveTo(Math.cos(a + 0.5) * r, Math.sin(a + 0.5) * r, 0, 0); } return p; },
};

// apaga: cuánto se oscurece la cara al encenderse, para que en los materiales claros la luz se lea. claro y oscuro: cuerpo. metal: guarda y engarce. gema: el punto apagado. luz: puntos encendidos. veta: [camino, color, ancho, luz de 0 a 1].
const NOBLE = {
  muertos: { apaga: 0.5, claro: '#ded4b8', oscuro: '#a99b78', metal: '#4b3a62', gema: '#5b2f9a', luz: 0x8a3dff, rug: 0.65, guarda: 'lisa', punto: 'disco', veta: [r => vetas(r, 3, 1.1), '#5a4a3c', 3, 0.9], nota: 'Hueso pulido con grietas finas. La luz violeta pasa de los puntos a las grietas.' },
  orcos: { claro: '#57504b', oscuro: '#2c2826', metal: '#9a6a44', gema: '#8a3412', luz: 0xff6a1c, rug: 0.45, guarda: 'remaches', punto: 'rombo', veta: [r => vetas(r, 5, 0.25, 0), '#77695d', 2, 0], nota: 'Hierro forjado con un marco remachado. Los puntos se ponen al rojo, como recién salidos de la fragua.' },
  elfos: { claro: '#1f9360', oscuro: '#0b4a30', metal: '#d9b45a', gema: '#c9f2b4', luz: 0x9cff8a, rug: 0.14, brillo: 1, guarda: 'roleo', punto: 'hoja', veta: [facetas, 'rgba(160,240,190,0.26)', 2, 0.1], nota: 'Esmeralda tallada con esquinas de oro. Los puntos son hojas que se encienden.' },
  egipto: { apaga: 0.5, claro: '#e6c786', oscuro: '#b88a48', metal: '#1f4f9e', gema: '#1c4fae', luz: 0x2f86ff, rug: 0.7, guarda: 'barras', punto: 'disco', veta: [ladrillos, 'rgba(120,80,30,0.45)', 3, 0.35], nota: 'Bloques de arenisca con una guarda de lapislázuli. La luz azul corre por las juntas.' },
  roma: { apaga: 0.62, claro: '#f7f4ee', oscuro: '#d2cbbd', metal: '#c0922e', gema: '#9c1f30', luz: 0xff9a10, rug: 0.16, brillo: 1, guarda: 'greca', punto: 'disco', veta: [r => vetas(r, 3, 0.7), '#c9a052', 3, 0.8], nota: 'Mármol blanco con una greca dorada. Al caer, el oro de las vetas se ilumina.' },
  china: { apaga: 0.3, claro: '#4fb58a', oscuro: '#1f7352', metal: '#ecca62', gema: '#c02a1e', luz: 0xffc23a, rug: 0.18, brillo: 1, guarda: 'greca', punto: 'disco', veta: [nubes, 'rgba(210,250,225,0.5)', 5, 0.2], nota: 'Jade con nubes adentro y puntos de laca roja que se vuelven dorados.' },
  maya: { claro: '#26343a', oscuro: '#10181c', metal: '#2fa898', gema: '#1f8f86', luz: 0x35ffe0, rug: 0.1, brillo: 1, guarda: 'escalones', punto: 'cuadro', veta: [facetas, 'rgba(90,130,140,0.3)', 2, 0.1], nota: 'Obsidiana con una guarda escalonada de turquesa. Los puntos cuadrados laten en turquesa.' },
  india: { claro: '#b52a8a', oscuro: '#6d1455', metal: '#f2c650', gema: '#ffd978', luz: 0xffc040, rug: 0.24, brillo: 0.7, guarda: 'petalos', punto: 'petalo8', veta: [mandala, 'rgba(250,200,90,0.42)', 3, 0.55], nota: 'Esmalte magenta con un mandala de oro que se enciende desde el centro.' },
  halloween: { apaga: 0.45, claro: '#f08c2e', oscuro: '#b04f10', metal: '#4a2410', gema: '#3a1a0a', luz: 0xffc428, rug: 0.5, guarda: 'lisa', punto: 'rombo', veta: [gajos, 'rgba(130,52,8,0.65)', 9, 0.12], nota: 'Una calabaza con sus gajos. Los puntos están calados y la vela de adentro se prende al caer.' },
  cerezo: { apaga: 0.6, claro: '#fdeef1', oscuro: '#f0c4d0', metal: '#d9a441', gema: '#e0447e', luz: 0xff2f86, rug: 0.16, brillo: 1, guarda: 'roleo', punto: 'flor', veta: [r => vetas(r, 2, 0.9), '#d9a441', 4, 0.6], nota: 'Porcelana reparada con oro. Cada punto es una flor que se abre en luz.' },
  lava: { claro: '#443532', oscuro: '#1d1514', metal: '#6b3a26', gema: '#c23a08', luz: 0xff6a12, rug: 0.8, guarda: null, punto: 'disco', veta: [r => placas(r, 13), '#8a2a08', 7, 1], nota: 'Roca partida. Los puntos se funden y el calor avanza por las grietas; después se enfría.' },
  hielo: { apaga: 0.68, claro: '#d3effc', oscuro: '#7fc0e4', metal: '#ffffff', gema: '#2f86c0', luz: 0x28a8ff, rug: 0.06, brillo: 1, guarda: 'lisa', punto: 'hexa', veta: [r => placas(r, 9), 'rgba(255,255,255,0.75)', 4, 0.55], nota: 'Hielo claro con fracturas adentro. La luz azul entra por los puntos y corre por las fracturas.' },
};
export const NOBLES = Object.keys(NOBLE);
export const notaNoble = id => NOBLE[id].nota;

// Los dibujos de una cara: el color, y la luz en tres canales. Rojo: puntos. Verde: el turno de cada punto. Azul: vetas.
function cara(id, n) {
  const k = NOBLE[id], [c, x] = hoja(), [m, y] = hoja(), r = azar(n * 977 + id.length * 131 + id.charCodeAt(0)), g = x.createRadialGradient(C, C * 0.8, 40, C, C, L * 0.74);
  g.addColorStop(0, k.claro); g.addColorStop(1, k.oscuro); x.fillStyle = g; x.fillRect(0, 0, L, L);
  for (let i = 0; i < 700; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'; const s = 2 + r() * 7; x.fillRect(r() * L, r() * L, s, s); }
  y.fillStyle = '#000'; y.fillRect(0, 0, L, L); y.globalCompositeOperation = 'lighter';
  const [hace, color, ancho, luz] = k.veta, v = hace(r);
  x.strokeStyle = 'rgba(0,0,0,0.22)'; x.lineWidth = ancho + 1; x.save(); x.translate(0, 2); x.stroke(v); x.restore(); x.strokeStyle = color; x.lineWidth = ancho; x.stroke(v);
  if (luz) { y.save(); y.shadowColor = '#00f'; y.shadowBlur = 12; y.strokeStyle = `rgb(0,0,${Math.round(luz * 255)})`; y.lineWidth = ancho + 1; y.stroke(v); y.restore(); }
  if (k.guarda) {
    const [p, w, veces = 1] = GUARDA[k.guarda]();
    for (let i = 0; i < veces; i++) { x.save(); x.translate(C, C); x.rotate(i * TAU / 4); x.translate(-C, -C); x.lineWidth = w; x.strokeStyle = 'rgba(0,0,0,0.35)'; x.translate(0, 2); x.stroke(p); x.translate(0, -2); x.strokeStyle = k.metal; x.stroke(p); x.restore(); }
  }
  const lista = PUNTOS[n];
  lista.forEach((i, orden) => {
    const [px, py] = lugar(i), R = 33, turno = Math.round((lista.length > 1 ? orden / (lista.length - 1) : 0) * 200);
    // El turno ocupa todo el lugar del punto, con su resplandor, para que se prenda parejo.
    y.fillStyle = `rgb(0,${turno},0)`; y.fillRect(px - 52, py - 52, 104, 104);
    if (n === 1) {
      const s = 2.7; x.save(); x.translate(C, C); x.scale(s / 1.5 / 2, s / 1.5 / 2); x.translate(-C / 2, -C / 2); emblema(x, id, k.gema, k.claro); x.restore();
      const e = y.createRadialGradient(C, C, 20, C, C, 170); e.addColorStop(0, 'rgba(70,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = e; y.fillRect(0, 0, L, L);
      const [h, z] = hoja(); z.save(); z.translate(C, C); z.scale(s / 1.5 / 2, s / 1.5 / 2); z.translate(-C / 2, -C / 2); emblema(z, id, '#f00', '#000'); z.restore(); y.drawImage(h, 0, 0);
      return;
    }
    const p = PUNTO[k.punto](R);
    x.save(); x.translate(px, py);
    x.save(); x.scale(1.24, 1.24); x.translate(0, 2); x.fillStyle = 'rgba(0,0,0,0.4)'; x.fill(p); x.translate(0, -2); x.fillStyle = k.metal; x.fill(p); x.restore();
    const b = x.createRadialGradient(-9, -11, 3, 0, 0, R * 1.25); b.addColorStop(0, '#ffffff'); b.addColorStop(0.22, k.gema); b.addColorStop(1, k.gema); x.fillStyle = b; x.fill(p); x.restore();
    const e = y.createRadialGradient(px, py, R * 0.6, px, py, 52); e.addColorStop(0, 'rgba(90,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = e; y.fillRect(px - 52, py - 52, 104, 104);
    y.save(); y.translate(px, py); y.fillStyle = '#f00'; y.fill(p); y.restore();
  });
  const t = new THREE.CanvasTexture(c), l = new THREE.CanvasTexture(m); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = l.anisotropy = 4;
  return [t, l];
}
// El resplandor que sale de la cara: los mismos puntos, borrosos, en una lámina apenas por encima.
function velo(n, luz) {
  const [c, x] = hoja(); x.globalCompositeOperation = 'lighter';
  for (const i of PUNTOS[n]) { const [a, b] = lugar(i), px = C + (a - C) * 0.77, py = C + (b - C) * 0.77, R = n === 1 ? 190 : 84, g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.35, 'rgba(255,255,255,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, L, L); }
  return lamina(new THREE.CanvasTexture(c), luz, 1.3);
}
const lamina = (map, color, lado) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(lado, lado), new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 3; return m; };
const HACIA = { 1: [0, 1, 0], 6: [0, -1, 0], 2: [1, 0, 0], 5: [-1, 0, 0], 3: [0, 0, 1], 4: [0, 0, -1] };
const GIRO = { 1: [-Math.PI / 2, 0, 0], 6: [Math.PI / 2, 0, 0], 2: [0, Math.PI / 2, 0], 5: [0, -Math.PI / 2, 0], 3: [0, 0, 0], 4: [0, Math.PI, 0] };
const tramo = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

// El sello del piso: dos aros finos, la forma del punto repetida alrededor y rayos cortos.
function sello(id) {
  const k = NOBLE[id], [c, x] = hoja(), p = PUNTO[k.punto](15); x.translate(C, C); x.strokeStyle = x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 10;
  for (const [r, w] of [[238, 5], [180, 3]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
  for (let i = 0; i < 12; i++) { x.save(); x.rotate(i * TAU / 12); x.translate(0, -209); x.fill(p); x.restore(); x.save(); x.rotate((i + 0.5) * TAU / 12); x.globalAlpha = 0.7; x.fillRect(-2, -174, 4, 34); x.restore(); }
  const [d, y] = hoja(), g = y.createRadialGradient(C, C, 20, C, C, C); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.45, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); y.fillStyle = g; y.fillRect(0, 0, L, L);
  const s = lamina(new THREE.CanvasTexture(c), k.luz, 3.3), h = lamina(new THREE.CanvasTexture(d), k.luz, 3); s.rotation.x = h.rotation.x = -Math.PI / 2; h.position.y = 0.004; s.position.y = 0.012; s.renderOrder = h.renderOrder = 1;
  const grupo = new THREE.Group(); grupo.add(h, s); return { grupo, s, h };
}
// El emblema con cuerpo: muchas láminas recortadas, una detrás de otra. Las de adentro van más oscuras y se ven como el canto.
function relieve(id, f) {
  const g = new THREE.Group(), map = new THREE.CanvasTexture(f), luz = new THREE.Color(NOBLE[id].luz), cara = luz.clone().lerp(new THREE.Color(CALIDOS.includes(id) ? 0xffd45a : 0xffffff), 0.45), canto = luz.clone().multiplyScalar(0.45), geo = new THREE.PlaneGeometry(1.35, 1.35), N = 13;
  const m = color => new THREE.MeshBasicMaterial({ map, color, alphaTest: 0.5, side: THREE.DoubleSide }), mc = m(cara), mb = m(canto);
  for (let i = 0; i < N; i++) { const p = new THREE.Mesh(geo, i === 0 || i === N - 1 ? mc : mb); p.position.z = (i / (N - 1) - 0.5) * 0.15; g.add(p); }
  g.visible = false; return g;
}
const CALIDOS = ['orcos', 'lava', 'roma', 'halloween'];
const salto = x => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);

// fx: las partículas propias del tema.
export function crearDadoNoble(id, fx) {
  const k = NOBLE[id], g = new THREE.Group(), us = {}, velos = {};
  const mats = CARAS.map(n => {
    const [map, luz] = cara(id, n), u = us[n] = { uP: { value: 0 }, uB: { value: 0 }, uV: { value: 0 }, uD: { value: 0 }, uC: { value: new THREE.Color(k.luz) } };
    const m = new THREE.MeshPhysicalMaterial({ map, emissiveMap: luz, emissive: 0xffffff, roughness: k.rug, clearcoat: k.brillo || 0, clearcoatRoughness: 0.12 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uP, uB, uV, uD; uniform vec3 uC;\nvoid main() {')
        .replace('#include <emissivemap_fragment>', 'vec3 lz = texture2D(emissiveMap, vEmissiveMapUv).rgb; float va = smoothstep(lz.g, lz.g + 0.2, uP);\n totalEmissiveRadiance = uC * (lz.r * va * uB + lz.b * uV) + vec3(1.0) * pow(lz.r, 4.0) * va * uB * 0.16;\n diffuseColor.rgb *= (1.0 - 0.85 * lz.r * va * min(1.0, uB)) * (1.0 - uD);');
    };
    m.customProgramCacheKey = () => 'dado-noble';
    return m;
  });
  const cubo = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 5, 0.13), mats); cubo.castShadow = true; g.add(cubo);
  for (const n of CARAS) { const v = velos[n] = velo(n, k.luz); v.position.set(...HACIA[n]).multiplyScalar(0.515); v.rotation.set(...GIRO[n]); g.add(v); }
  // El emblema de luz que se despega en el 1.
  const [c, x] = hoja(), [f, z] = hoja(); z.save(); z.translate(C, C); z.scale(1.7, 1.7); z.translate(-C / 2, -C / 2); emblema(z, id, '#fff', '#000'); z.restore();
  // Los huecos se dibujan en negro: se vuelven transparentes.
  const pix = z.getImageData(0, 0, L, L); for (let i = 0; i < pix.data.length; i += 4) { pix.data[i + 3] = pix.data[i]; pix.data[i] = pix.data[i + 1] = pix.data[i + 2] = 255; } z.putImageData(pix, 0, 0);
  x.shadowColor = 'rgba(255,255,255,0.8)'; x.shadowBlur = 44; x.globalAlpha = 0.75; x.drawImage(f, 0, 0);
  const brillo = lamina(new THREE.CanvasTexture(c), k.luz, 1.55), figura = relieve(id, f); brillo.visible = true;
  // Lo que no gira con el dado: el emblema, el piso y las partículas.
  const quieto = new THREE.Group(), alza = new THREE.Group(), piso = sello(id), aura = crearAura({ ...fx, n: Math.ceil(fx.n * 0.7) }), giro = new THREE.Quaternion(); alza.add(figura, brillo); quieto.add(alza, aura.grupo, piso.grupo); g.add(quieto);
  // cae(t, s, n, sale): s son los segundos desde que frenó; n, la cara que quedó arriba.
  g.userData.cae = (t, s, n, sale = 1) => {
    for (const q of CARAS) {
      const u = us[q], arriba = q === n && s > 0, golpe = arriba ? Math.exp(-Math.max(0, s - 0.45) * 2.2) : 0, late = 0.88 + Math.sin(t * 3.4) * 0.12;
      u.uP.value = arriba ? Math.min(1.25, s / 0.5) : 0;
      u.uB.value = arriba ? (1.15 * late + golpe * 1.3) * sale : 0;
      u.uD.value = s > 0 ? tramo(s, 0, 0.4) * (arriba ? 1 : 0.45) * (k.apaga || 0.1) * sale : 0;
      u.uV.value = s > 0 ? tramo(s, 0.25, 0.9) * (0.4 + (arriba ? 0.35 : 0) + golpe * 0.7) * late * sale : 0.05;
      velos[q].visible = arriba; velos[q].material.opacity = arriba ? tramo(s, 0.05, 0.5) * (0.3 * late + golpe * 0.45) * (1 - (k.apaga || 0) * 0.9) * (n === 1 ? 0.4 : 1) * sale : 0;
    }
    quieto.quaternion.copy(giro.copy(g.quaternion).invert());
    const uno = n === 1 && s > 0, e = uno ? (s - 0.3) / 0.75 : 0, alto = 1 / g.scale.y, golpe = Math.exp(-Math.max(0, s - 0.35) * 2.4);
    figura.visible = brillo.visible = alza.visible = e > 0;
    if (e > 0) {
      const b = salto(e) * sale; alza.position.set(0, 0.35 + b * 0.85 + Math.sin(t * 2.2) * 0.04, 0.12 * b); alza.scale.setScalar(Math.max(0.001, 0.25 + b * 1) * Math.min(1, sale * 1.4));
      // Sale dando una vuelta y queda de frente, meciéndose.
      alza.rotation.set(-0.85, 0, 0); figura.rotation.y = brillo.rotation.y = (1 - tramo(e, 0, 1.25)) * TAU + Math.sin(t * 1.7) * 0.3 * tramo(e, 1, 1.6); brillo.material.opacity = (0.4 + golpe * 0.4) * sale;
    }
    // El piso solo existe en una tirada: en las muestras el dado está en el aire.
    piso.grupo.visible = !!g.userData.rueda && s > 0;
    if (piso.grupo.visible) {
      piso.grupo.position.y = (0.014 - g.position.y) * alto; piso.grupo.scale.setScalar(alto); piso.h.visible = true; piso.s.visible = uno;
      piso.h.scale.setScalar((uno ? 1.15 : 0.75) * (0.4 + 0.6 * tramo(s, 0, 0.35))); piso.h.material.opacity = tramo(s, 0, 0.2) * (uno ? 0.45 + golpe * 0.4 : 0.22 + golpe * 0.45) * sale;
      if (uno) { const a = tramo(s, 0.1, 0.8); piso.s.scale.setScalar(0.35 + a * 0.65); piso.s.rotation.z = -0.5 * a - t * 0.18; piso.s.material.opacity = a * (0.6 + golpe * 0.4) * sale; }
    }
    aura.grupo.visible = uno; if (uno) { aura.mover(t, tramo(s, 0.1, 0.8)); aura.grupo.scale.setScalar(Math.max(0.001, tramo(s, 0.1, 0.7) * sale)); }
  };
  // Dónde queda en el mundo el punto i de la cara n, y en qué segundo se prende.
  g.userData.puntos = n => PUNTOS[n].map((i, o, l) => { const [a, b] = lugar(i); return { t: 0.42 * (l.length > 1 ? o / (l.length - 1) : 0) + 0.06, en: v => velos[n].localToWorld(v.set((a - C) / L, (C - b) / L, 0.05)) }; });
  // En las muestras: k va de 0 a 1.
  g.userData.vida = (t, q = 0) => g.userData.cae(t, q > 0 ? 0.3 + q * 1.2 : 0, 1, 1);
  return g;
}
