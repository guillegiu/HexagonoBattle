// Fichas de número de materiales: bronce, jade, piedra, mármol, hierro, hueso y madera, de un imperio cada uno, más oro y plata pulidos.
// Todas siguen la misma regla para leerse igual: el material a la vista, el número tallado y oscuro, y tallado en rojo el 6 y el 8.
// Cada ficha es una sola malla, y el tallado es relieve: la luz del juego le marca los bordes.

import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import cinzel from '@fontsource/cinzel/files/cinzel-latin-700-normal.woff2?url';
import almendra from '@fontsource/almendra/files/almendra-latin-700-normal.woff2?url';

// Lado de las texturas, y lo que miden en el mundo: la imagen cubre la ficha vista desde arriba.
const TAU = Math.PI * 2, N = 384, LADO = 0.58, ROJO = [0.6, 0.01, 0.02];

// ---------- Ruido y mezclas

const azar = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function ruido(x, y) {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (azar(i, j) * (1 - u) + azar(i + 1, j) * u) * (1 - v) + (azar(i, j + 1) * (1 - u) + azar(i + 1, j + 1) * u) * v;
}
const nube = (x, y) => (ruido(x, y) * 0.5 + ruido(x * 2.1 + 7, y * 2.1 + 3) * 0.28 + ruido(x * 4.3 + 1, y * 4.3 + 9) * 0.14 + ruido(x * 8.7, y * 8.7 + 5) * 0.08);
const paso = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mez = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = hex => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
// Una ranura de ancho a en el radio r0.
const ranura = (r, r0, a) => 1 - paso(a * 0.4, a, Math.abs(r - r0));
// Distancia al centro de la más cercana de n marcas en ronda, a la distancia r0.
const enRonda = (x, y, n, r0, desde = 0) => { const p = TAU / n, a = Math.round((Math.atan2(y, x) - desde) / p) * p + desde; return Math.hypot(x - Math.cos(a) * r0, y - Math.sin(a) * r0); };

// ---------- Materiales
// radio(a): contorno. perfil: escalones de afuera hacia adentro [fracción del radio, altura]. quiebre: ángulo que se ve como arista.
// superficie(x, y, r, a): x e y de -1 a 1 dentro de la ficha. Devuelve [color, relieve en milésimas, aspereza, metal].

const MONEDA = [[0.97, 0], [1, 0.008], [1, 0.05], [0.97, 0.062], [0.88, 0.062], [0.84, 0.05]];
const poligono = (n, r, giro = 0) => a => { const p = TAU / n, b = ((a - giro) % p + p) % p - p / 2; return r * Math.cos(p / 2) / Math.cos(b) * 0.7 + r * 0.3 * Math.cos(p / 2 * 0.4); };

export const FICHAS = {
  roma: {
    material: 'Bronce', nota: 'Un bronce de monumento, gastado en lo alto y con pátina verde en los rincones. Lleva una corona de laurel en relieve.',
    letra: 'cinzel', tinta: [0.075, 0.035, 0.02], radio: () => 0.262, perfil: MONEDA,
    superficie(x, y, r, a) {
      // Laurel: hojas en ronda, inclinadas hacia arriba a cada lado.
      const lado = x < 0 ? -1 : 1, b = Math.atan2(Math.abs(x), y) / 0.19, i = Math.floor(b), u = b - i - 0.5, v = (r - 0.745) / 0.075 - u * 0.5;
      const h = i > 0 && i < 15 ? 1 - paso(0.55, 1, Math.hypot(u * 1.7, v)) : 0, n = nube(x * 4 + 9 + lado, y * 4), fina = ruido(x * 26, y * 26);
      const verde = paso(0.4, 0.66, r) * paso(0.5, 0.72, nube(x * 5, y * 5 + 20) + (r > 0.8 && r < 0.89 ? 0.16 : 0)) * 0.6 * (1 - h);
      return [mez(mez(mez(mez(rgb(0xb9763c), rgb(0xdca365), n), rgb(0xf6cf98), (1 - paso(0.35, 0.68, r)) * 0.6), rgb(0xf0c28a), h * 0.55), rgb(0x5f9a80), verde), h * 7 + n * 5 + fina, 0.4 + verde * 0.5 + fina * 0.1, 0.92 - verde];
    },
  },
  china: {
    material: 'Jade', nota: 'Jade claro y pulido, con vetas adentro y ocho lados. Una guarda fina de meandros recorre el borde.',
    letra: 'cinzel', tinta: [0.012, 0.085, 0.06], radio: poligono(8, 0.275, Math.PI / 8), perfil: [[0.95, 0], [1, 0.01], [1, 0.046], [0.96, 0.06], [0.88, 0.064], [0.84, 0.054]], quiebre: 0.5,
    superficie(x, y, r, a) {
      const n = nube(x * 2 + 3, y * 2 + 8), v = Math.abs(nube(x * 2.4 + n * 2.2, y * 2.4 + 30) - 0.5), k = ((a / TAU * 24) % 1 + 1) % 1, q = (r - 0.7) / 0.1;
      const g = q > 0 && q < 1 ? Math.max(ranura(q, k < 0.5 ? 0.15 : 0.85, 0.2), ranura(k, 0.5, 0.12), ranura(k, 0.02, 0.12)) : 0;
      return [mez(mez(mez(rgb(0x7fc09a), rgb(0xc4e6c9), n * 1.25 - 0.1), rgb(0xe9f6e2), (1 - paso(0, 0.05, v)) * 0.6), rgb(0x2f7a5a), g * 0.7), n * 4 - g * 4, 0.16 + g * 0.3, 0];
    },
  },
  maya: {
    material: 'Piedra', nota: 'Piedra volcánica picada a mano, con poros y golpes en el contorno, y una ronda de muescas de calendario.',
    letra: 'cinzel', tinta: [0.085, 0.075, 0.065], radio: a => 0.264 + (nube(Math.cos(a) * 3 + 5, Math.sin(a) * 3 + 5) - 0.5) * 0.035, perfil: [[1, 0], [1.02, 0.02], [0.98, 0.052], [0.93, 0.064], [0.86, 0.066], [0.82, 0.056]], quiebre: 0.35,
    superficie(x, y, r, a) {
      const n = nube(x * 3, y * 3 + 2), f = ruido(x * 34, y * 34), poro = paso(0.76, 0.86, ruido(x * 17 + 40, y * 17)), k = Math.cos(a * 20), m = r > 0.66 && r < 0.78 ? paso(0.55, 0.85, k) : 0, g = ranura(r, 0.62, 0.02);
      const hondo = Math.max(m, g);
      return [mez(mez(rgb(0x9c9688), rgb(0xcfc8b6), n * 0.8 + f * 0.3), rgb(0x5d574b), Math.max(poro * 0.6, hondo * 0.65)), n * 14 + f * 5 - poro * 7 - hondo * 8, 0.95, 0];
    },
  },
  india: {
    material: 'Mármol', nota: 'Mármol blanco con vetas grises y un aro de latón embutido, como los pisos de sus palacios. Alrededor, pétalos calados.',
    letra: 'cinzel', tinta: [0.05, 0.05, 0.075], radio: () => 0.262, perfil: [[0.97, 0], [1, 0.01], [1, 0.05], [0.985, 0.058], [0.95, 0.062], [0.5, 0.062]],
    superficie(x, y, r, a) {
      const n = nube(x * 1.7 + 2, y * 1.7), v = Math.abs(nube(x * 1.6 + n * 1.8, y * 1.6 + 14) - 0.5), v2 = Math.abs(nube(x * 3.4 + n, y * 3.4 + 50) - 0.48), veta = Math.max(1 - paso(0, 0.035, v), (1 - paso(0, 0.02, v2)) * 0.5);
      const laton = r > 0.86 && r < 0.92 ? 1 : 0, k = Math.abs(((a / TAU * 20) % 1 + 1) % 1 - 0.5), petalo = ranura(r, 0.82 - k * k * 0.44, 0.022);
      if (laton) return [mez(rgb(0xd9aa52), rgb(0xf3d58e), ruido(a * 30, r * 9)), 4, 0.3, 1];
      return [mez(mez(mez(rgb(0xe3e1de), rgb(0xfbfaf6), n), rgb(0x8f939c), veta * 0.6), rgb(0xa9803c), petalo * 0.75), -petalo * 3, 0.2, 0];
    },
  },
  orcos: {
    material: 'Hierro', nota: 'Hierro forjado a golpes, con el centro pulido, óxido en los rincones y ocho remaches en el borde.',
    letra: 'cinzel', tinta: [0.03, 0.028, 0.03], radio: poligono(8, 0.275, 0), perfil: [[0.97, 0], [1, 0.012], [1, 0.05], [0.96, 0.064], [0.8, 0.064], [0.76, 0.05]], quiebre: 0.45,
    superficie(x, y, r, a) {
      // Marcas de martillo: la celda más cercana hunde un casquete.
      let d = 9; const X = x * 5.5, Y = y * 5.5, i = Math.floor(X), j = Math.floor(Y);
      for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) d = Math.min(d, Math.hypot(X - i - p - azar(i + p, j + q), Y - j - q - azar(i + p + 90, j + q)));
      const golpe = Math.min(1, d), f = ruido(x * 40, y * 40), rem = enRonda(x, y, 8, 0.87, Math.PI / 8), re = 1 - paso(0.045, 0.06, rem), sombra = 1 - paso(0.055, 0.1, rem), borde = paso(0.74, 0.8, r);
      const oxido = (0.25 + 0.75 * paso(0.45, 0.7, r)) * paso(0.52, 0.75, nube(x * 4 + 60, y * 4) + sombra * 0.22 + ranura(r, 0.76, 0.05) * 0.2) * 0.75 * (1 - re);
      return [mez(mez(mez(rgb(0xc9ccd1), rgb(0xeceef1), golpe), rgb(0x6e7178), borde * 0.75 * (1 - re)), rgb(0x8a4526), oxido), golpe * golpe * 9 + f * 1.5 + (re ? Math.sqrt(Math.max(0, 1 - (rem / 0.06) ** 2)) * 14 : 0), 0.42 + oxido * 0.45 + f * 0.1, 0.9 - oxido * 0.8];
    },
  },
  muertos: {
    material: 'Hueso', nota: 'Un disco cortado de hueso viejo: poroso en el borde, amarillento y con rajaduras finas. El número está quemado.',
    letra: 'almendra', tinta: [0.07, 0.045, 0.03], radio: a => 0.26 + Math.sin(a * 2 + 0.6) * 0.007 + Math.sin(a * 5) * 0.003, perfil: [[0.93, 0], [1, 0.016], [1, 0.044], [0.95, 0.06], [0.86, 0.064], [0.8, 0.058]],
    superficie(x, y, r) {
      const n = nube(x * 2.6 + 12, y * 2.6), f = ruido(x * 30, y * 30), orilla = paso(0.74, 0.9, r), poro = paso(0.62, 0.74, ruido(x * 24 + 5, y * 24)) * orilla, raja = (1 - paso(0, 0.012, Math.abs(nube(x * 1.5 + 70, y * 1.5 + 4) - 0.47))) * paso(0.35, 0.6, r);
      return [mez(mez(mez(rgb(0xd9c79c), rgb(0xf4ead0), n + 0.12), rgb(0xa98a55), orilla * 0.55), rgb(0x4a3620), Math.max(poro * 0.7, raja * 0.8)), n * 7 + f * 1.5 - poro * 7 - raja * 6, 0.62, 0];
    },
  },
  elfos: {
    material: 'Madera', nota: 'Una rodaja de tronco con sus anillos y su corteza, lustrada. El número está grabado a fuego.',
    letra: 'almendra', tinta: [0.1, 0.045, 0.02], radio: a => 0.262 + Math.sin(a * 3 + 1) * 0.004 + (ruido(Math.cos(a) * 9 + 20, Math.sin(a) * 9 + 20) - 0.5) * 0.014, perfil: [[0.98, 0], [1, 0.012], [1, 0.052], [0.97, 0.062], [0.9, 0.062], [0.87, 0.054]], quiebre: 0.6,
    superficie(x, y, r, a) {
      const d = Math.hypot(x - 0.12, y + 0.08) + (nube(x * 1.7, y * 1.7 + 6) - 0.5) * 0.24, anillo = Math.pow((Math.max(0, d) * 10.5) % 1, 2.2), f = ruido(a * 26, r * 3 + 9), corteza = paso(0.875, 0.905, r + (f - 0.5) * 0.02), raja = ranura(((a + 2.2 + (ruido(r * 9, 3) - 0.5) * 0.08) + TAU) % TAU, 0.3, 0.028) * paso(0.4, 0.85, r);
      if (corteza > 0.5) { const c = ruido(a * 22, r * 16); return [mez(rgb(0x3d2818), rgb(0x7a573a), c), c * 14, 0.95, 0]; }
      return [mez(mez(mez(rgb(0xf2cf98), rgb(0xdcab6c), nube(x * 2, y * 2)), rgb(0xa06a36), anillo * 0.55), rgb(0x3b2110), raja * 0.8), -anillo * 2.5 + f - raja * 9, 0.42 + anillo * 0.15, 0];
    },
  },
  oro: {
    material: 'Oro', nota: 'Oro pulido como un espejo, recién acuñado: una ronda de perlas en el borde y un aro doble alrededor del número.',
    letra: 'cinzel', tinta: [0.16, 0.06, 0.005], radio: () => 0.266, perfil: [[0.96, 0], [1, 0.012], [1, 0.054], [0.97, 0.068], [0.79, 0.068], [0.75, 0.052]],
    superficie(x, y, r) {
      const d = enRonda(x, y, 26, 0.885), perla = Math.sqrt(Math.max(0, 1 - (d / 0.066) ** 2)), hueco = r > 0.81 && r < 0.96 ? 1 - paso(0, 0.2, perla) : 0, g = Math.max(ranura(r, 0.68, 0.016), ranura(r, 0.725, 0.012)), n = nube(x * 1.4 + 3, y * 1.4);
      return [mez(mez(mez(rgb(0xffb916), rgb(0xffd95a), n), rgb(0xfff0a8), perla * 0.7), rgb(0x9a5a06), Math.max(hueco * 0.75, g * 0.8)), perla * 16 - hueco * 4 - g * 5, 0.13 + hueco * 0.3, 1];
    },
  },
  plata: {
    material: 'Plata', nota: 'Plata lustrada, con la sombra que le queda en los rincones. El borde lleva una soga torcida y rombos tallados.',
    letra: 'cinzel', tinta: [0.025, 0.035, 0.06], radio: () => 0.266, perfil: [[0.96, 0], [1, 0.012], [1, 0.054], [0.97, 0.066], [0.84, 0.066], [0.81, 0.054]],
    superficie(x, y, r, a) {
      const soga = r > 0.87 ? Math.pow(Math.abs(Math.sin(a * 20 + r * 16)), 0.7) : 0, hueco = r > 0.87 ? 1 - paso(0.15, 0.6, soga) : 0;
      const p = TAU / 16, u = (((a / p) % 1 + 1) % 1 - 0.5) * p * 0.73, rombo = 1 - paso(0.75, 1, Math.abs(u) / 0.062 + Math.abs(r - 0.73) / 0.05), g = Math.max(ranura(r, 0.65, 0.014), rombo * 0.8), n = nube(x * 1.6 + 30, y * 1.6), fina = ruido(r * 60, 4);
      return [mez(mez(rgb(0xd3dbe6), rgb(0xfbfdff), n * 0.7 + fina * 0.3), rgb(0x4d566a), Math.max(hueco * 0.8, g * 0.75)), soga * 12 - g * 6, 0.17 + fina * 0.08 + g * 0.25, 1];
    },
  },
};

// ---------- Letras

const letras = new Map(), ARCHIVO = { cinzel, almendra };
function pedirLetra(id) {
  if (!letras.has(id)) {
    const f = new FontFace(`Ficha ${id}`, `url(${ARCHIVO[id]})`);
    letras.set(id, f.load().then(() => document.fonts.add(f)).catch(() => { /* sin la letra queda la de siempre */ }));
  }
  return letras.get(id);
}

// Se cumple cuando las fichas de ese imperio ya se pueden dibujar con su letra.
export const letraLista = civ => pedirLetra(FICHAS[civ].letra);

// El número y sus puntos, como máscara de 0 a 1.
let hoja = null;
function mascara(id, num) {
  hoja ||= Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d', { willReadFrequently: true });
  const x = hoja, s = String(num), e = N / 256;
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, N, N);
  x.setTransform(e, 0, 0, e, N / 2, N / 2); x.fillStyle = x.strokeStyle = '#fff'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
  // Cada letra tiene otro tamaño y otro renglón: se mide el dibujo real y se lleva a la misma altura.
  x.font = `200px "Ficha ${id}", Georgia, serif`;
  let m = x.measureText(s);
  x.font = `${200 * Math.min(100 / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent), 124 / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight))}px "Ficha ${id}", Georgia, serif`;
  m = x.measureText(s);
  const px = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, py = -13 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  // Un trazo engorda las líneas finas, para que se lean desde lejos.
  x.lineWidth = 6; x.strokeText(s, px, py); x.fillText(s, px, py);
  const n = 6 - Math.abs(7 - num);
  for (let i = 0; i < n; i++) { x.beginPath(); x.arc((i - (n - 1) / 2) * 17, 57, 6.6, 0, TAU); x.fill(); }
  const d = x.getImageData(0, 0, N, N).data, r = new Float32Array(N * N);
  for (let i = 0; i < r.length; i++) r[i] = d[i * 4] / 255;
  return r;
}
function borronear(o, k) {
  const t = new Float32Array(o.length), r = new Float32Array(o.length), w = 2 * k + 1;
  for (let y = 0; y < N; y++) { let s = 0; for (let x = -k; x < N; x++) { if (x + k < N) s += o[y * N + x + k]; if (x - k - 1 >= 0) s -= o[y * N + x - k - 1]; if (x >= 0) t[y * N + x] = s / w; } }
  for (let x = 0; x < N; x++) { let s = 0; for (let y = -k; y < N; y++) { if (y + k < N) s += t[(y + k) * N + x]; if (y - k - 1 >= 0) s -= t[(y - k - 1) * N + x]; if (y >= 0) r[y * N + x] = s / w; } }
  return r;
}

// ---------- Texturas

const bases = new Map(), pintadas = new Map(), cuerpos = new Map();
function baseDe(civ) {
  if (bases.has(civ)) return bases.get(civ);
  const d = FICHAS[civ], b = { color: new Float32Array(N * N * 3), alto: new Float32Array(N * N), aspero: new Float32Array(N * N), metal: new Float32Array(N * N) };
  for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i++) {
    const X = ((k + 0.5) / N - 0.5) * LADO, Y = ((j + 0.5) / N - 0.5) * LADO, a = Math.atan2(Y, X), R = d.radio(a), r = Math.min(1, Math.hypot(X, Y) / R), [c, h, ro, me] = d.superficie(Math.cos(a) * r, Math.sin(a) * r, r, a);
    b.color.set(c, i * 3); b.alto[i] = h / 1000; b.aspero[i] = ro; b.metal[i] = me;
  }
  bases.set(civ, b);
  return b;
}
const textura = (srgb) => { const t = new THREE.DataTexture(new Uint8Array(N * N * 4), N, N); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; return t; };
const byte = v => Math.max(0, Math.min(255, Math.round(v * 255)));

function pintar(t, civ, num) {
  const d = FICHAS[civ], b = baseDe(civ), m = mascara(d.letra, num), suave = borronear(m, 2), sombra = borronear(m, 7), alto = new Float32Array(N * N), tinta = num === 6 || num === 8 ? ROJO : d.tinta;
  const C = t.map.image.data, O = t.orm.image.data, H = t.normal.image.data, esc = LADO / N;
  for (let i = 0; i < N * N; i++) {
    const s = m[i], o = (0.82 + b.metal[i] * 0.14) * (1 - Math.min(0.32, sombra[i] * 0.55) * (1 - s));
    for (let c = 0; c < 3; c++) C[i * 4 + c] = byte(b.color[i * 3 + c] * o * (1 - s) + tinta[c] * s);
    C[i * 4 + 3] = O[i * 4 + 3] = H[i * 4 + 3] = 255;
    O[i * 4 + 1] = byte(b.aspero[i] * (1 - s) + 0.62 * s); O[i * 4 + 2] = byte(b.metal[i] * (1 - s));
    alto[i] = b.alto[i] * (1 - suave[i] * 0.7) - suave[i] * 0.009;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = (alto[y * N + Math.min(N - 1, x + 1)] - alto[y * N + Math.max(0, x - 1)]) / (2 * esc), dy = (alto[Math.min(N - 1, y + 1) * N + x] - alto[Math.max(0, y - 1) * N + x]) / (2 * esc), l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
    H[i * 4] = byte(-dx * l * 0.5 + 0.5); H[i * 4 + 1] = byte(-dy * l * 0.5 + 0.5); H[i * 4 + 2] = byte(l * 0.5 + 0.5);
  }
  t.map.needsUpdate = t.orm.needsUpdate = t.normal.needsUpdate = true;
}
function texturas(civ, num) {
  const clave = civ + num;
  if (!pintadas.has(clave)) {
    const t = { map: textura(true), orm: textura(), normal: textura() }, id = FICHAS[civ].letra, lista = document.fonts.check(`20px "Ficha ${id}"`) && letras.has(id);
    pintar(t, civ, num);
    // Al llegar la letra se vuelve a dibujar.
    if (!lista) pedirLetra(id).then(() => pintar(t, civ, num));
    pintadas.set(clave, t);
  }
  return pintadas.get(clave);
}

// Lo que reflejan los metales y lo pulido: un cielo claro con dos ventanas de luz. Es fijo, así la ficha se ve igual en cualquier mapa.
let cielo = null;
function reflejo() {
  if (cielo) return cielo;
  const w = 256, h = 128, d = new Uint16Array(w * h * 4), f = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = y / h, u = x / w, i = (y * w + x) * 4, base = v < 0.5 ? 0.16 + v * 0.35 : 0.55 + (v - 0.5) * 1.1;
    const foco = (a, b, s) => { let e = Math.abs(u - a); e = Math.min(e, 1 - e); return Math.exp(-((e / s) ** 2 + ((v - b) / 0.11) ** 2)); };
    const l = foco(0.18, 0.72, 0.07) * 2.4 + foco(0.62, 0.78, 0.09) * 1.6;
    d[i] = f(base + l); d[i + 1] = f(base * 0.98 + l * 0.96); d[i + 2] = f(base * 0.95 + l * 0.88); d[i + 3] = f(1);
  }
  cielo = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  cielo.mapping = THREE.EquirectangularReflectionMapping; cielo.minFilter = cielo.magFilter = THREE.LinearFilter; cielo.needsUpdate = true;
  return cielo;
}

// Disco con el contorno y los escalones del material. La textura se proyecta desde arriba.
function cuerpoDe(civ) {
  if (cuerpos.has(civ)) return cuerpos.get(civ);
  const { radio, perfil, quiebre = 0.7 } = FICHAS[civ], S = 64, pos = [], idx = [];
  for (const [f, y] of perfil) for (let i = 0; i < S; i++) { const a = i / S * TAU, r = radio(a) * f; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); }
  const filas = perfil.length, centro = pos.length / 3; pos.push(0, perfil[filas - 1][1], 0);
  for (let i = 0; i < S; i++) {
    const j = (i + 1) % S;
    for (let k = 0; k < filas - 1; k++) { const p = k * S + i, q = k * S + j; idx.push(p, p + S, q, q, p + S, q + S); }
    idx.push((filas - 1) * S + i, centro, (filas - 1) * S + j);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const c = toCreasedNormals(g, quiebre), p = c.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / LADO + 0.5; uv[i * 2 + 1] = p.getZ(i) / LADO + 0.5; }
  c.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  cuerpos.set(civ, c);
  return c;
}

// Ficha apoyada en y = 0. userData.cara es el material que se oscurece cuando la casilla queda bloqueada.
// Las geometrías y las texturas se comparten entre fichas: no hay que liberarlas al sacarlas.
export function crearFicha(civ, num) {
  const t = texturas(civ, num), g = new THREE.Group();
  const cara = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, roughnessMap: t.orm, metalnessMap: t.orm, roughness: 1, metalness: 1, envMap: reflejo(), envMapIntensity: 0.6 });
  const m = new THREE.Mesh(cuerpoDe(civ), cara);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  g.userData.cara = cara;
  return g;
}
