// Piezas sueltas con las que se arman los emblemas. Cada una es una lista de facetas [material, tono, puntos], con y hacia abajo.
// Tono: 0 el color del material, positivo más claro, negativo más oscuro. La luz viene de arriba a la izquierda.
export const luz = (x, y) => (-x * 0.5 - y * 0.86) / (Math.hypot(x, y) || 1);
export const pasar = (L, dx = 0, dy = 0, k = 1, giro = 0) => { const c = Math.cos(giro) * k, s = Math.sin(giro) * k; return L.map(([m, t, p]) => [m, t, p.map(([x, y]) => [x * c - y * s + dx, x * s + y * c + dy])]); };
export const espejo = L => L.map(([m, t, p]) => [m, t, p.map(([x, y]) => [-x, y])]);
export const tenir = (L, de, a) => L.map(([m, t, p]) => [m === de ? a : m, t, p]);
export const anillo = (n, r, giro = 0, ry = r, x = 0, y = 0) => Array.from({ length: n }, (_, i) => { const a = giro + i * 2 * Math.PI / n; return [Math.cos(a) * r + x, Math.sin(a) * ry + y]; });
export const HEX = r => anillo(6, r, -Math.PI / 2);
export const G = Math.PI / 180;

export const cara = (m, t, ...p) => [[m, t, p]];
// Una forma cualquiera tallada desde su centro: cada lado recibe la luz según hacia dónde mira.
export function joya(m, P, c, k = 1.8, t = 0) {
  c = c || [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
  return P.map((a, i) => { const b = P[(i + 1) % P.length]; let x = b[1] - a[1], y = a[0] - b[0]; if (x * ((a[0] + b[0]) / 2 - c[0]) + y * ((a[1] + b[1]) / 2 - c[1]) < 0) { x = -x; y = -y; } return [m, luz(x, y) * k + t, [c, a, b]]; });
}
// Un marco de caras entre dos contornos con la misma cantidad de puntos (A adentro, B afuera).
export const aro = (m, A, B, k = 1.8, t = 0) => { const c = [A.reduce((s, p) => s + p[0], 0) / A.length, A.reduce((s, p) => s + p[1], 0) / A.length]; return A.map((a, i) => { const j = (i + 1) % A.length; return [m, luz(a[0] + A[j][0] - 2 * c[0], a[1] + A[j][1] - 2 * c[1]) * k + t, [a, A[j], B[j], B[i]]]; }); };
export const barra = (m, x1, y1, x2, y2, w = 3, w2 = w) => { const h = Math.hypot(x2 - x1, y2 - y1) || 1, nx = (y2 - y1) / h, ny = -(x2 - x1) / h, l = luz(nx, ny) >= 0 ? 1 : -1; return [[m, l, [[x1, y1], [x1 + nx * w, y1 + ny * w], [x2 + nx * w2, y2 + ny * w2], [x2, y2]]], [m, -l, [[x1, y1], [x1 - nx * w, y1 - ny * w], [x2 - nx * w2, y2 - ny * w2], [x2, y2]]]]; };
export const gema = (m, x = 0, y = 0, w = 6, h = w * 1.2) => joya(m, [[x, y - h], [x + w, y], [x, y + h], [x - w, y]]);
export const disco = (m, x = 0, y = 0, r = 12, m2 = m, dentro = 0.72, n = 12, t2 = 0) => { const A = anillo(n, r * dentro, 0, r * dentro, x, y); return [...aro(m, A, anillo(n, r, 0, r, x, y)), ...joya(m2, A, [x, y], 0.5, t2)]; };
export const cubo = (m, x = 0, y = 0, s = 12) => { const a = s * 0.87, h = s / 2; return pasar([...cara(m, 1.6, [0, -s], [a, -h], [0, 0], [-a, -h]), ...cara(m, 0, [-a, -h], [0, 0], [0, s], [-a, h]), ...cara(m, -1.7, [a, -h], [0, 0], [0, s], [a, h])], x, y); };
// Caja vista de frente, con el costado derecho y la tapa. x, y: arriba a la izquierda del frente.
export const bloque = (m, x, y, w, h, dx = 7, dy = 5) => [...cara(m, 0.5, [x, y], [x + w, y], [x, y + h]), ...cara(m, -0.1, [x + w, y], [x + w, y + h], [x, y + h]), ...cara(m, 1.8, [x, y], [x + dx, y - dy], [x + w + dx, y - dy], [x + w, y]), ...cara(m, -1.7, [x + w, y], [x + w + dx, y - dy], [x + w + dx, y + h - dy], [x + w, y + h])];
export const estrella = (m, x = 0, y = 0, r = 12, n = 5, ri = 0.44, k = 1.5) => { const P = Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * ri : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }); return joya(m, P, [x, y], k); };
export const rayos = (m, n, r1, r2, w = 3, desde = -90, hasta = 270) => Array.from({ length: n }, (_, i) => { const a = (desde + (hasta - desde) * i / (hasta - desde === 360 ? n : n - 1)) * G, c = Math.cos(a), s = Math.sin(a), q = i % 2 ? r2 * 0.86 : r2; return [[m, 0.8, [[c * r1 - s * w, s * r1 + c * w], [c * q, s * q], [c * r1, s * r1]]], [m, -0.8, [[c * r1 + s * w, s * r1 - c * w], [c * q, s * q], [c * r1, s * r1]]]]; }).flat();
export const flecha = (m, x1, y1, x2, y2, w = 3.5, p = 10) => { const h = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / h, uy = (y2 - y1) / h, cx = x2 - ux * p, cy = y2 - uy * p; return [...barra(m, x1, y1, cx + ux, cy + uy, w), ...barra(m, cx, cy, x2, y2, p * 0.95, 0.01)]; };
// Flecha que gira: de un ángulo al otro, en grados.
export function giro(m, r, de, a, w = 3.5, p = 10) {
  const n = 7, q = i => (de + (a - de) * i / n) * G, L = [], s = Math.sign(a - de);
  for (let i = 0; i < n; i++) { const [c, d] = [q(i), q(i + 1)], pt = (g, R) => [Math.cos(g) * R, Math.sin(g) * R], l = luz(...pt((c + d) / 2, 1)); L.push([m, l * 1.6, [pt(c, r), pt(d, r), pt(d, r + w), pt(c, r + w)]], [m, -l * 1.6, [pt(c, r), pt(d, r), pt(d, r - w), pt(c, r - w)]]); }
  const g = a * G, x = Math.cos(g) * r, y = Math.sin(g) * r; return [...L, ...barra(m, x, y, x - Math.sin(g) * p * s * 1.1, y + Math.cos(g) * p * s * 1.1, p * 0.9, 0.01)];
}

export const corona = (m = 'oro') => [
  ...cara(m, 0, [-26, -14], [-13, 1], [-23, 13]), ...cara(m, 1, [-13, 1], [0, 13], [-23, 13]), ...cara(m, 2, [0, -23], [-13, 1], [0, 13]), ...cara(m, -1, [0, -23], [13, 1], [0, 13]), ...cara(m, 0, [13, 1], [23, 13], [0, 13]), ...cara(m, -2, [26, -14], [23, 13], [13, 1]),
  ...cara(m, 1, [-23, 13], [0, 13], [0, 23], [-21, 23]), ...cara(m, -1, [0, 13], [23, 13], [21, 23], [0, 23]), ...gema('rojo', 0, 18, 5, 4.5), ...[[-26, -16], [0, -26], [26, -16]].flatMap(([x, y]) => gema('crema', x, y, 4, 4)),
];
const grano = [...cara('oro', -2, [-1.3, 0], [1.3, 0], [1.3, 34], [-1.3, 34]), ...[4, -4, -12, -20].flatMap(y => [...cara('oro', 1, [0, y], [-7.5, y - 6], [-6, y - 13], [0, y - 7]), ...cara('oro', -1, [0, y], [7.5, y - 6], [6, y - 13], [0, y - 7])]), ...cara('oro', 2, [0, -26], [-4, -32], [0, -40]), ...cara('oro', 0, [0, -26], [4, -32], [0, -40])];
export const trigo = () => [...pasar(grano, -4, 10, 0.86, -0.42), ...pasar(grano, 4, 10, 0.86, 0.42), ...pasar(grano, 0, 8), ...cara('oro', 0, [-6, 17], [0, 17], [0, 33], [-12, 31]), ...cara('oro', -2, [0, 17], [6, 17], [12, 31], [0, 33]), ...cara('rojo', 1, [-7.5, 12], [0, 13], [0, 20], [-7.5, 19]), ...cara('rojo', -1, [0, 13], [7.5, 12], [7.5, 19], [0, 20])];
// Hexágono rodeado por seis caminos.
export function cercado(centro = 'verde', camino = 'rojo') {
  const L = [], C = HEX(19), A = HEX(23.5), B = HEX(31.5), t = [-1, -2, -1, 0, 1, 0], z = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  for (let i = 0; i < 6; i++) L.push([centro, t[i], [[0, 0], C[i], C[(i + 1) % 6]]]);
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, q = (k, f) => z(z(A[i], B[i], k), z(A[j], B[j], k), f); L.push([camino, t[i] + 1, [q(0, 0.13), q(0, 0.87), q(0.5, 0.87), q(0.5, 0.13)]], [camino, t[i] - 0.5, [q(0.5, 0.13), q(0.5, 0.87), q(1, 0.87), q(1, 0.13)]]); }
  return [...L, ...HEX(27.5).flatMap(([x, y]) => gema('crema', x, y, 4, 4.5))];
}
export const casa = (techo = 'rojo', pared = 'crema') => [
  ...cara(pared, 1, [-21, 7], [-9, -7], [4, 8], [4, 30], [-21, 26]), ...cara(pared, -1.5, [4, 8], [23, 3], [23, 24], [4, 30]), ...cara(techo, 0, [-9, -11], [12, -15], [28, 2], [5, 9]), ...cara(techo, 1.5, [-9, -11], [-26, 7], [-22, 10], [-9, -4]), ...cara(techo, -1.5, [-9, -11], [5, 9], [2, 12], [-9, -4]),
  ...cara('madera', 0, [-13, 27.3], [-13, 15], [-8.5, 11], [-4, 16], [-4, 28.7]), ...cara('tinta', 1, [9, 13], [18, 10.6], [18, 18], [9, 20.6]),
];
const PINTAS = { 1: [[0.5, 0.5]], 2: [[0.27, 0.27], [0.73, 0.73]], 3: [[0.24, 0.24], [0.5, 0.5], [0.76, 0.76]], 4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]], 5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]], 6: [[0.27, 0.22], [0.27, 0.5], [0.27, 0.78], [0.73, 0.22], [0.73, 0.5], [0.73, 0.78]] };
// caras: cuántos puntos tienen la de arriba, la izquierda y la derecha.
export function dado(m, punto, caras) {
  const s = 17, x = 0.87, L = [], f = (u, v) => (a, b) => [(u[0] * a + v[0] * b) * s, (u[1] * a + v[1] * b) * s];
  [[f([-x, -0.5], [x, -0.5]), 1.5], [f([-x, -0.5], [0, 1]), 0], [f([x, -0.5], [0, 1]), -1.5]].forEach(([q, t], i) => { L.push([m, t, [q(0, 0), q(1, 0), q(1, 1), q(0, 1)]]); for (const [a, b] of PINTAS[caras[i]] || []) L.push([punto, 0, anillo(8, 0.115).map(([c, d]) => q(a + c, b + d))]); });
  return L;
}

// Torre con techo en punta. x: el centro; y: el piso.
export const torre = (x, y, w, h, techo = 'rojo', pared = 'crema') => [...cara(pared, 0.9, [x - w, y], [x - w, y - h], [x, y - h], [x, y]), ...cara(pared, -1.3, [x, y], [x, y - h], [x + w, y - h], [x + w, y]), ...cara(techo, 1.2, [x - w - 2, y - h], [x, y - h - w * 1.9], [x, y - h + 2]), ...cara(techo, -1.2, [x + w + 2, y - h], [x, y - h - w * 1.9], [x, y - h + 2]), ...cara('tinta', 0.5, [x - 2, y - h * 0.5], [x, y - h * 0.5 - 4], [x + 2, y - h * 0.5], [x + 2, y - h * 0.5 + 5], [x - 2, y - h * 0.5 + 5])];
export const castillo = (techo = 'rojo') => [...torre(0, 20, 9, 40, techo), ...torre(-17, 22, 7, 25, techo), ...torre(17, 22, 7, 25, techo), ...cara('crema', 0.4, [-13, 8], [0, 8], [0, 24], [-13, 24]), ...cara('crema', -0.8, [0, 8], [13, 8], [13, 24], [0, 24]), ...cara('madera', -1, [-5, 24], [-5, 15], [0, 10.5], [5, 15], [5, 24])];
export const peon = m => [...joya(m, [[-4, -8], [4, -8], [7, 10], [13, 19], [13, 24], [-13, 24], [-13, 19], [-7, 10]], [0, 10]), ...joya(m, anillo(8, 9.5, G * 22, 9.5, 0, -15), [-1.5, -17])];
// Hexágono del tablero, acostado y con espesor.
export const losa = (m, y = 0, canto = 'arcilla', r = 29) => { const P = anillo(6, r, 0, r * 0.55, 0, y), b = (i, j, t) => cara(canto, t, P[i], P[j], [P[j][0], P[j][1] + 8], [P[i][0], P[i][1] + 8]); return [...b(2, 3, 0.8), ...b(1, 2, -0.6), ...b(0, 1, -2), ...joya(m, P, [0, y], 0.8)]; };
export const bandera = (m, x = 0, y = 14, h = 42, l = 24) => [...barra('madera', x, y - h, x, y, 1.6), ...cara(m, 1, [x + 1.5, y - h], [x + l * 0.5, y - h + 4], [x + l * 0.5, y - h + 19], [x + 1.5, y - h + 15]), ...cara(m, -1, [x + l * 0.5, y - h + 4], [x + l, y - h + 1], [x + l * 0.8, y - h + 9], [x + l, y - h + 16], [x + l * 0.5, y - h + 19]), ...gema('oro', x, y - h - 2, 3, 3.5)];
const herraje = (x, w, y, h) => cara('oro', 0.5, [x, y], [x + w, y], [x + w, y + h], [x, y + h]);
export const cofre = (m = 'madera') => [...bloque(m, -25, 0, 40, 20, 10, 7), ...cara(m, 1.2, [-25, 0], [-22, -13], [18, -13], [15, 0]), ...cara(m, 2.2, [-22, -13], [-11, -20], [26, -20], [18, -13]), ...cara(m, -1.4, [15, 0], [18, -13], [26, -20], [25, -7]), ...cara('oro', 1, [-26, -2], [16, -2], [16, 3], [-26, 3]), ...cara('oro', -1.5, [16, -2], [26, -9], [26, -4], [16, 3]), ...herraje(-26, 4, 3, 17), ...herraje(11, 4, 3, 17), ...cara('oro', 1.6, [-10, -5], [0, -5], [0, 8], [-5, 11], [-10, 8]), ...cara('tinta', 0, [-6.5, -1], [-3.5, -1], [-3.5, 5], [-6.5, 5])];
export const cofreAbierto = (dentro = []) => [...cara('madera', -1.5, [-25, 0], [-18, -8], [26, -8], [15, 0]), ...cara('madera', -0.4, [-18, -8], [-15, -27], [23, -27], [26, -8]), ...cara('madera', 1.5, [-15, -27], [-10, -32], [27, -32], [23, -27]), ...cara('oro', 0.4, [-18, -8], [-17, -12], [25.5, -12], [26, -8]), ...dentro, ...bloque('madera', -25, 0, 40, 21, 0, 0), ...cara('madera', -1.7, [15, 0], [26, -8], [26, 12], [15, 21]), ...cara('oro', 1, [-26, -2], [16, -2], [16, 3], [-26, 3]), ...cara('oro', -1.5, [16, -2], [27, -10], [27, -5], [16, 3]), ...herraje(-26, 4, 3, 18), ...herraje(11, 4, 3, 18), ...gema('rojo', -5, 7, 4, 5)];
export const medalla = (m = 'oro', cinta = 'rojo', adentro) => [...cara(cinta, 1, [-15, -30], [-4, -30], [5, -4], [-5, -4]), ...cara(cinta, -1, [15, -30], [4, -30], [-5, -4], [5, -4]), ...disco(m, 0, 9, 17), ...(adentro || estrella(m, 0, 9, 10.5, 5, 0.45, 2.2))];
export const llama = () => [...joya('naranja', [[1, -32], [9, -17], [13, -21], [20, -2], [17, 15], [7, 24], [-8, 24], [-18, 14], [-19, -2], [-11, -13], [-8, -7]], [0, 6], 1.6, -0.3), ...joya('oro', [[1, -13], [8, 0], [11, -1], [12, 12], [5, 22], [-6, 22], [-12, 12], [-9, 0], [-5, 3]], [0, 12], 1.3, 0.3), ...joya('crema', [[0, 4], [5, 13], [2, 21], [-3, 21], [-5, 13]], null, 1)];
// Con la punta hacia arriba.
export const espada = (puno = 'rojo') => [...cara('acero', 1.8, [0, -36], [-4.5, -29], [-4.5, 8], [0, 8]), ...cara('acero', -1, [0, -36], [4.5, -29], [4.5, 8], [0, 8]), ...cara('oro', 1, [-13, 7], [0, 8], [0, 13], [-11, 13]), ...cara('oro', -1, [13, 7], [0, 8], [0, 13], [11, 13]), ...barra(puno, 0, 13, 0, 25, 2.8), ...gema('oro', 0, 28, 5, 5)];
export const martillo = (m = 'acero') => [...barra('madera', 0, -14, 0, 34, 3), ...bloque(m, -18, -26, 32, 16, 6, 5)];
export const pala = () => [...barra('madera', 0, -30, 0, 10, 2.4), ...barra('madera', -7, -31, 7, -31, 2.4), ...joya('acero', [[-9, 8], [9, 8], [9, 22], [0, 34], [-9, 22]], [0, 17])];
const ESCUDO = [[-22, -24], [0, -29], [22, -24], [21, 2], [12, 18], [0, 29], [-12, 18], [-21, 2]];
export const escudo = (m, borde = 'oro') => { const A = ESCUDO.map(([x, y]) => [x * 0.78, y * 0.78]); return [...aro(borde, A, ESCUDO), ...joya(m, A, [0, -2], 1.3)]; };
export const hojas = (m = 'verde') => { const una = [], n = 7; for (let i = 0; i < n; i++) { const a = (100 + i * 21) * G, x = Math.cos(a) * 29, y = Math.sin(a) * 29; for (const l of [-1, 1]) una.push(...pasar([...cara(m, 1, [0, 0], [-3.6, -6], [0, -13]), ...cara(m, -1, [0, 0], [3.6, -6], [0, -13])], x, y, 1, a + Math.PI + l * 0.6)); } return [...una, ...espejo(una).map(([q, t, p]) => [q, -t, p])]; };
export const corazon = (m = 'rojo') => joya(m, [[0, -12], [7, -22], [18, -23], [26, -14], [26, -2], [16, 12], [0, 27], [-16, 12], [-26, -2], [-26, -14], [-18, -23], [-7, -22]], [0, 0]);
export const ancla = (m = 'acero') => [...aro(m, anillo(8, 4, 0, 4, 0, -26), anillo(8, 8, 0, 8, 0, -26)), ...barra(m, 0, -19, 0, 26, 3.2), ...barra('madera', -14, -12, 14, -12, 2.8), ...[1, -1].flatMap(s => { const L = [...cara(m, s > 0 ? 0 : 0.8, [0, 30], [0, 22], [13, 16], [17, 22]), ...cara(m, s > 0 ? -1 : 1.4, [17, 22], [13, 16], [19, 6], [25, 9]), ...cara(m, s > 0 ? -1.6 : 0.4, [13, 7], [30, 13], [25, -5])]; return s > 0 ? L : espejo(L); })];
export const barco = (vela = 'rojo') => [...barra('madera', 0, -30, 0, 12, 1.6), ...cara(vela, 1.2, [-2, -26], [-2, 6], [-22, 4]), ...cara(vela, 0, [2, -29], [22, -8], [2, -8]), ...cara(vela, -1.2, [2, -8], [22, -8], [25, 6], [2, 6]), ...cara('madera', 1, [-27, 9], [0, 11], [0, 26], [-17, 25]), ...cara('madera', -0.8, [0, 11], [28, 7], [18, 25], [0, 26]), ...cara('oro', 0.5, [-27, 9], [0, 11], [28, 7], [27, 10], [0, 14], [-26, 12])];
export const olas = (y = 0, m = 'azul') => [-24, -8, 8, 24].flatMap(x => [...cara(m, 1.2, [x - 8, y + 6], [x - 1, y - 4], [x + 2, y + 6]), ...cara(m, -0.6, [x - 1, y - 4], [x + 8, y + 1], [x + 8, y + 6], [x + 2, y + 6]), ...cara(m, -1.4, [x - 8, y + 6], [x + 8, y + 6], [x + 8, y + 12], [x - 8, y + 12])]);
// Mano abierta, con la palma a la vista.
export const mano = () => [...[[-13, -8, -18, -24], [-5, -10, -6, -33], [4, -10, 6, -32], [12, -7, 17, -23]].flatMap(d => barra('piel', ...d, 4.2, 3.2)), ...barra('piel', 12, 12, 27, -2, 4.6, 3.4), ...joya('piel', [[-17, -10], [16, -10], [17, 8], [9, 20], [-10, 20], [-17, 8]], [-2, 2], 1.2), ...cara('rojo', 0.6, [-12, 20], [0, 20], [0, 31], [-13, 31]), ...cara('rojo', -1, [0, 20], [11, 20], [12, 31], [0, 31])];
export const pino = (m = 'pino') => [...cara('madera', 0, [-3, 20], [3, 20], [3, 30], [-3, 30]), ...[[22, 19, 0], [10, 15.5, -10], [-3, 11.5, -19]].flatMap(([y, w, z]) => [...cara(m, 1.3, [0, z - 9], [-w, y], [0, y + 3]), ...cara(m, -1, [0, z - 9], [w, y], [0, y + 3])])];
export const montana = (nieve = 'crema') => [...cara('piedra', -0.6, [14, -12], [2, 24], [34, 24]), ...cara('piedra', 0.9, [14, -12], [0, 8], [2, 24]), ...cara('piedra', 1, [-8, -28], [-34, 24], [-6, 24]), ...cara('piedra', -1.3, [-8, -28], [-6, 24], [18, 24]), ...cara(nieve, 1, [-8, -28], [-17, -10], [-12, -13], [-7.4, -7]), ...cara(nieve, -1, [-8, -28], [-7.4, -7], [-3, -12], [1.4, -9])];
export const sol = (x, y, r) => pasar([...rayos('oro', 12, r * 0.9, r * 1.55, r * 0.22), ...disco('oro', 0, 0, r, 'oro', 0.7, 12, 0.8)], x, y);
export const libro = (m = 'azul') => [...cara(m, 0, [-31, -13], [0, -7], [0, 26], [-31, 20]), ...cara(m, -1.4, [31, -13], [0, -7], [0, 26], [31, 20]), ...cara('crema', 0.2, [-28, -18], [-13, -19], [-13, 13], [-28, 15]), ...cara('crema', 1, [-13, -19], [0, -12], [0, 21], [-13, 13]), ...cara('crema', -0.8, [13, -19], [0, -12], [0, 21], [13, 13]), ...cara('crema', -0.2, [28, -18], [13, -19], [13, 13], [28, 15])];
export const lineas = (m, x1, x2, ys, w = 1, caida = 0) => ys.flatMap(y => cara(m, 0.5, [x1, y - w], [x2, y - w + caida], [x2, y + w + caida], [x1, y + w]));
export const moneda = (x = 0, y = 0, r = 12, m = 'oro') => disco(m, x, y, r, m, 0.72, 12, -0.5);
export const saco = (m = 'arcilla') => [...joya(m, [[-9, -12], [9, -12], [21, 4], [24, 17], [16, 27], [-16, 27], [-24, 17], [-21, 4]], [-3, 7], 1.5), ...joya(m, [[-8, -14], [-13, -25], [-4, -21], [1, -27], [5, -21], [13, -24], [8, -14]], [0, -16], 1.4), ...barra('oro', -10, -13, 10, -13, 2.4)];
export const equis = (m = 'rojo', r = 27, w = 4) => [...barra(m, -r, -r, r, r, w), ...barra(m, r, -r, -r, r, w)];
// Cadena de caminos por los bordes de los hexágonos: P son las esquinas.
export const tramos = (m, P, w = 3) => [...P.slice(1).flatMap((b, i) => { const a = P[i], k = 0.14, q = f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; return barra(m, ...q(k), ...q(1 - k), w); }), ...P.flatMap(([x, y]) => gema('crema', x, y, 2.6, 3))];
export const carita = (gesto = 0) => [...joya('oro', anillo(12, 27, 15 * G), [-4, -6], 1.2, 0.3), ...[-9, 9].flatMap(x => joya('tinta', anillo(6, 3.6, 0, 5.5, x, -6), null, 0.8)), ...(gesto ? cara('tinta', 0, [-15, 6], [15, 6], [9, 17], [0, 20], [-9, 17]).concat(cara('crema', 0.8, [-12, 7.5], [12, 7.5], [10, 11], [-10, 11])) : [[-14, 7, -7, 14], [-7, 14, 7, 14], [7, 14, 14, 7]].flatMap(d => barra('tinta', ...d, 1.6)))];
