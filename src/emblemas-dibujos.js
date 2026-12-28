// El dibujo de cada logro de cuenta, armado con las piezas de emblemas-piezas.js. La clave es la del logro (juego/logroscuenta.js).
// Cada uno: función que lo arma, o [función, tamaño, fondo] si necesita otro tamaño o un fondo distinto al de su grupo.
import * as P from './emblemas-piezas.js';
const { pasar, espejo, tenir, anillo, HEX, G, cara, joya, aro, barra, gema, disco, cubo, bloque, estrella, rayos, flecha, giro, corona, trigo, cercado, casa, dado, torre, castillo, peon, losa, bandera, cofre, cofreAbierto, medalla, llama, espada, martillo, pala, escudo, hojas, corazon, ancla, barco, olas, mano, pino, montana, sol, libro, lineas, moneda, saco, equis, tramos, carita } = P;

const CINCO = ['pino', 'arcilla', 'oro', 'rosa', 'piedra']; // los cinco materiales
const mini = (L, x, y, k, g = 0) => pasar(L, x, y, k, g);
const ficha = (x, y, r, puntos, m = 'rojo', borde = 'crema') => [...disco(borde, x, y, r, 'crema', 0.8, 14, 0.4), ...puntos.flatMap(([a, b]) => cara(m, 0, ...anillo(8, r * 0.13, 0, r * 0.13, x + a * r, y + b * r)))];
const cruzada = L => [...pasar(L, 0, 0, 1, -0.7), ...pasar(L, 0, 0, 1, 0.7)];
const chispa = (x, y, r, m = 'crema') => estrella(m, x, y, r, 4, 0.3, 1.2);
const luna = (m = 'oro') => { const n = 9, a = i => (-60 - i * 240 / n) * G, L = []; for (let i = 0; i < n; i++) { const o = k => [Math.cos(a(k)) * 27, Math.sin(a(k)) * 27], d = k => { const g = (-38 - k * 284 / n) * G; return [11 + Math.cos(g) * 21, -4 + Math.sin(g) * 21]; }, q = [o(i), o(i + 1), d(i + 1), d(i)]; L.push([m, P.luz(...o(i + 0.5)) * 1.6, [q[0], q[1], q[3]]], [m, P.luz(...o(i + 0.5)) * 1.6 - 0.6, [q[1], q[2], q[3]]]); } return L; };
const reloj = () => [...bloque('madera', -20, -31, 40, 6, 0, 0), ...bloque('madera', -20, 25, 40, 6, 0, 0), ...cara('cielo', 1, [-15, -25], [0, -25], [0, 0], [-3, 0]), ...cara('cielo', -0.8, [15, -25], [0, -25], [0, 0], [3, 0]), ...cara('cielo', 0.4, [-3, 0], [0, 0], [0, 25], [-15, 25]), ...cara('cielo', -1.4, [3, 0], [0, 0], [0, 25], [15, 25]), ...cara('oro', 1, [-9, -14], [0, -14], [0, 0], [-2, 0]), ...cara('oro', -1, [9, -14], [0, -14], [0, 0], [2, 0]), ...cara('oro', 0, [-0.8, 0], [0.8, 0], [0.8, 16], [-0.8, 16]), ...cara('oro', 1, [0, 13], [-13, 25], [0, 25]), ...cara('oro', -1, [0, 13], [13, 25], [0, 25])];
const sobre = () => [...cara('crema', 0, [-28, -16], [28, -16], [28, 20], [-28, 20]), ...cara('crema', 0.8, [-28, 20], [-28, -16], [-2, 4]), ...cara('crema', -1, [28, 20], [28, -16], [2, 4]), ...cara('crema', -0.4, [-28, 20], [0, 1], [28, 20]), ...cara('crema', 1.4, [-28, -16], [0, -16], [0, 9]), ...cara('crema', 0.2, [28, -16], [0, -16], [0, 9]), ...disco('rojo', 0, 7, 8, 'rojo', 0.65)];
const ala = (m = 'crema') => [[-27, -20, 8], [-27, -9, 5], [-23, 1, 1], [-16, 10, -3]].flatMap(([x, y, z]) => [...cara(m, 1, [x, y], [10, z - 8], [4, z]), ...cara(m, -0.9, [x, y], [4, z], [-4, z + 5])]);
const columnas = (m = 'crema') => [...cara(m, 1.4, [0, -28], [-28, -12], [0, -12]), ...cara(m, -0.6, [0, -28], [28, -12], [0, -12]), ...cara(m, -1.4, [-26, -12], [26, -12], [26, -7], [-26, -7]), ...cara('tinta', 1, [-22, -7], [22, -7], [22, 18], [-22, 18]), ...[-21, -7.5, 7.5, 21].flatMap(x => barra(m, x, -7, x, 18, 3.6)), ...bloque(m, -27, 18, 54, 5, 0, 0), ...bloque(m, -31, 23, 62, 5, 0, 0)];
const vasija = (m = 'arcilla') => [...joya(m, [[-7, -20], [7, -20], [20, -2], [18, 14], [8, 26], [-8, 26], [-18, 14], [-20, -2]], [-2, 3], 1.6), ...cara('oro', 0.6, [-20, -2], [0, 1], [0, 8], [-19, 5]), ...cara('oro', -1, [20, -2], [0, 1], [0, 8], [19, 5]), ...bloque(m, -11, -28, 22, 7, 0, 0), ...barra(m, -11, -22, -20, -14, 1.8), ...barra(m, -20, -14, -18, -5, 1.8), ...barra(m, 11, -22, 20, -14, 1.8), ...barra(m, 20, -14, 18, -5, 1.8)];
const palmaCactus = () => [...barra('verde', 0, -26, 0, 26, 6.5, 6.5), ...cara('verde', 1.6, [-6.5, -26], [0, -33], [0, -26]), ...cara('verde', -0.4, [6.5, -26], [0, -33], [0, -26]), ...barra('verde', -5, 8, -18, 8, 4), ...barra('verde', -18, 12, -18, -9, 4.4, 3.6), ...barra('verde', 5, 0, 18, 0, 4), ...barra('verde', 18, 4, 18, -16, 4.4, 3.6), ...gema('rosa', 0, -33, 5, 4.5)];
const oveja = () => [...barra('tinta', -12, 14, -12, 27, 2.4), ...barra('tinta', -2, 14, -2, 28, 2.4), ...barra('tinta', 9, 14, 9, 27, 2.4), ...joya('crema', [[-22, -8], [-13, -17], [-2, -14], [7, -19], [18, -11], [21, 2], [16, 14], [4, 18], [-10, 17], [-21, 10], [-25, 1]], [-3, -1], 1.7), ...joya('tinta', [[-31, -12], [-20, -17], [-12, -10], [-14, 2], [-23, 8], [-30, 0]], null, 1.6, 0.8), ...cara('crema', 1, [-27, -7], [-24, -8], [-24, -4], [-27, -4]), ...joya('crema', [[-25, -20], [-16, -23], [-10, -16], [-19, -14]], null, 1, 0.6)];
const tortuga = () => [...cara('verde', 0, [-18, 12], [-7, 14], [-10, 25], [-19, 25]), ...cara('verde', -1, [9, 13], [20, 10], [22, 24], [12, 25]), ...joya('verde', [[20, 2], [25, -9], [34, -11], [39, -4], [36, 4], [25, 9]], null, 1.6, 0.4), ...cara('tinta', 0, [32, -6], [35, -6], [35, -2], [32, -2]), ...cara('verde', -0.6, [-25, 10], [-33, 14], [-24, 15]), ...cara('madera', 1.6, [-27, 10], [-19, -9], [-8, -2], [-10, 12]), ...cara('madera', 2.6, [-19, -9], [-2, -18], [-8, -2]), ...cara('madera', 1.2, [-2, -18], [11, -3], [-8, -2]), ...cara('madera', 0.4, [-8, -2], [11, -3], [9, 13], [-10, 12]), ...cara('madera', 0, [-2, -18], [15, -11], [11, -3]), ...cara('madera', -0.8, [15, -11], [25, 9], [9, 13], [11, -3]), ...barra('oro', -28, 11, 0, 15, 1.6), ...barra('oro', 0, 15, 26, 10, 1.6)];
const paloma = () => [...cara('crema', -1, [-4, 0], [6, -30], [17, -24], [12, 2]), ...cara('crema', -0.3, [6, -30], [-2, -24], [-4, 0]), ...joya('crema', [[-24, -6], [-17, -12], [-8, -5], [10, 0], [18, 8], [6, 17], [-9, 14], [-19, 3]], [-3, 5], 1.5), ...cara('crema', 0.6, [16, 5], [33, 7], [27, 14], [12, 12]), ...cara('crema', 1.5, [-7, 1], [-4, -29], [6, -20], [9, 5]), ...cara('crema', 0.2, [6, -20], [13, -10], [9, 5]), ...cara('oro', 0, [-24, -6], [-31, -3], [-22, -2]), ...cara('tinta', 0, [-19, -8], [-17, -8], [-17, -6], [-19, -6]), ...barra('verde', -34, 4, -25, -3, 1.2), ...pasar(gema('verde', 0, 0, 2.6, 5), -34, -1, 1, 0.4), ...pasar(gema('verde', 0, 0, 2.6, 5), -31, 6, 1, -0.9)];
const caballo = () => [...joya('crema', [[-3, -30], [5, -25], [15, -17], [20, -2], [19, 17], [-13, 17], [-11, 9], [0, -3], [-9, -1], [-18, 6], [-25, 0], [-19, -13], [-9, -23]], [3, -8], 1.5), ...cara('madera', 1, [5, -25], [15, -17], [11, -11]), ...cara('madera', 0, [15, -17], [20, -2], [13, -3], [11, -11]), ...cara('madera', -1, [20, -2], [19, 17], [12, 14], [13, -3]), ...cara('tinta', 0, [-10, -14], [-6, -17], [-6, -12]), ...bloque('madera', -18, 17, 42, 5, 0, 0), ...bloque('oro', -22, 22, 50, 7, 0, 0)];
const iman = () => { const n = 8, L = []; for (let i = 0; i < n; i++) { const q = k => (180 + k * 180 / n) * G, p = (k, r) => [Math.cos(q(k)) * r, Math.sin(q(k)) * r - 5], l = P.luz(Math.cos(q(i + 0.5)), Math.sin(q(i + 0.5))); L.push(['rojo', l * 1.4, [p(i, 17), p(i + 1, 17), p(i + 1, 25), p(i, 25)]], ['rojo', l * 0.6 - 0.7, [p(i, 17), p(i + 1, 17), p(i + 1, 10), p(i, 10)]]); } return [...L, ...[-17.5, 17.5].flatMap(x => [...barra('rojo', x, -5, x, 6, 7.5), ...barra('acero', x, 6, x, 15, 7.5)])]; };
const monstruo = () => [...cara('crema', 0.8, [-20, -14], [-31, -32], [-9, -22]), ...cara('crema', -0.8, [20, -14], [31, -32], [9, -22]), ...joya('violeta', [[-11, -23], [11, -23], [25, -9], [24, 13], [12, 27], [-12, 27], [-24, 13], [-25, -9]], [0, 0], 1.6), ...joya('oro', [[-18, -8], [-5, -2], [-7, 4], [-16, 3]], null, 1, 1), ...joya('oro', [[18, -8], [5, -2], [7, 4], [16, 3]], null, 1, 1), ...cara('tinta', 0, [-12, -4], [-10, -3], [-10, 3], [-12, 3]), ...cara('tinta', 0, [12, -4], [10, -3], [10, 3], [12, 3]), ...cara('tinta', 0, [-16, 10], [16, 10], [9, 20], [-9, 20]), ...[-12, -4, 4, 12].flatMap(x => cara('crema', 0.6, [x - 3.5, 10], [x + 3.5, 10], [x, 15.5]))];
const casco = () => [...[-24, -14, -3, 8, 18].map((x, i) => ['rojo', 1.4 - i * 0.6, [[x * 0.62, -14], [(x + 10) * 0.62, -14], [x + 12, -29 + Math.abs(i - 2) * 3], [x - 1, -29 + Math.abs(i - 1.5) * 3]]]), ...joya('oro', [[-19, 2], [-15, -13], [0, -20], [15, -13], [19, 2]], [0, 0], 1.6), ...cara('oro', 1, [-22, 1], [0, -2], [0, 5], [-22, 7]), ...cara('oro', -1, [22, 1], [0, -2], [0, 5], [22, 7]), ...cara('tinta', 0.6, [-13, 6], [13, 6], [11, 24], [-11, 24]), ...cara('oro', 0.8, [-20, 7], [-8, 6], [-6, 15], [-9, 28], [-18, 20]), ...cara('oro', -1, [20, 7], [8, 6], [6, 15], [9, 28], [18, 20]), ...cara('oro', 0, [-2, 5], [2, 5], [2, 14], [-2, 14])];
const fardo = () => [0, 1, 2, 3, 4].flatMap(f => Array.from({ length: 5 - f }, (_, i) => disco(['rojo', 'arcilla'][(i + f) % 2], (i - (4 - f) / 2) * 12.4, 22 - f * 10.8, 6.6, 'crema', 0.62, 8))).flat();
const nube = (m = 'crema') => joya(m, [[-27, -8], [-20, -20], [-9, -19], [-1, -29], [13, -26], [18, -17], [28, -11], [25, -2], [-23, -2]], [0, -9], 1.5);
const globo = () => [...barra('madera', -10, 9, -6, 21, 0.9), ...barra('madera', 10, 9, 6, 21, 0.9), ...[[-22, -13, 'rojo', 1], [-13, -4.5, 'crema', 0.6], [-4.5, 4.5, 'rojo', 0.2], [4.5, 13, 'crema', -0.7], [13, 22, 'rojo', -1.4]].map(([a, b, m, t]) => { const y = x => -10 - Math.sqrt(Math.max(0, 484 - x * x)) * 0.98; return [m, t, [[a, y(a)], [(a + b) / 2, y((a + b) / 2)], [b, y(b)], [b, -8], [b * 0.45, 11], [a * 0.45, 11], [a, -8]]]; }), ...bloque('madera', -7, 20, 14, 10, 0, 0), ...cara('oro', 0.6, [-8.5, 19], [8.5, 19], [8.5, 22], [-8.5, 22])];
const mundo = () => [...bloque('madera', -13, 27, 26, 5, 0, 0), ...barra('madera', 0, 20, 0, 28, 3), ...giro('oro', 26, 60, -110, 1.6, 0.1), ...joya('azul', anillo(12, 21), [-5, -6], 1.6), ...joya('verde', [[-14, -12], [-3, -17], [2, -8], [-4, -2], [-3, 7], [-10, 4], [-15, -3]], null, 1.1, 0.4), ...joya('verde', [[7, -11], [15, -8], [16, 2], [9, 8], [5, 0]], null, 1.1, -0.2)];
const mascara = () => [...joya('tinta', [[-27, -14], [-12, -17], [0, -10], [12, -17], [27, -14], [24, 6], [10, 12], [0, 3], [-10, 12], [-24, 6]], [0, -4], 1.8, 1.4), ...joya('crema', [[-20, -6], [-7, -3], [-9, 3], [-18, 2]], null, 0.8, 0.6), ...joya('crema', [[20, -6], [7, -3], [9, 3], [18, 2]], null, 0.8, 0.6)];
const caja3 = (L, y0 = 0) => L.flatMap(([m, x, y, s]) => cubo(m, x, y + y0, s));
const cuadro = L => [...aro('oro', [[-17, -20], [17, -20], [17, 20], [-17, 20]], [[-25, -28], [25, -28], [25, 28], [-25, 28]], 1.8), ...cara('azul', -0.6, [-17, -20], [17, -20], [17, 20], [-17, 20]), ...L];
const puesto = () => [...barra('madera', -21, -8, -21, 26, 1.8), ...barra('madera', 21, -8, 21, 26, 1.8), ...bloque('madera', -26, 12, 52, 14, 0, 0), ...[-15, -5, 5, 15].flatMap((x, i) => gema(['oro', 'rojo', 'verde', 'naranja'][i], x, 8, 5, 5)), ...[0, 1, 2, 3, 4, 5].map(i => { const a = -28 + i * 56 / 6, b = a + 56 / 6; return [i % 2 ? 'crema' : 'rojo', 1 - i * 0.35, [[a * 0.75, -27], [b * 0.75, -27], [b, -9], [(a + b) / 2, -4], [a, -9]]]; })];
const timon = () => [...anillo(8, 1, 22.5 * G).flatMap(([x, y]) => [...barra('madera', 0, 0, x * 30, y * 30, 2), ...gema('oro', x * 30, y * 30, 3, 3)]), ...aro('madera', anillo(16, 15), anillo(16, 21.5), 1.6, 0.8), ...disco('oro', 0, 0, 7, 'oro', 0.6, 8)];
const sobreMapa = () => [...cara('crema', 0.8, [-30, -17], [-10, -22], [-10, 16], [-30, 21]), ...cara('crema', -0.8, [-10, -22], [10, -16], [10, 22], [-10, 16]), ...cara('crema', 0.3, [10, -16], [30, -21], [30, 17], [10, 22]), ...joya('verde', [[-25, -8], [-12, -13], [-4, -6], [-9, 5], [-22, 7]], null, 1), ...joya('azul', [[2, 4], [12, -1], [24, 2], [22, 12], [8, 15]], null, 1), ...[[-18, -1], [-10, 3], [-3, 2], [3, -4], [9, -9]].flatMap(([x, y]) => gema('rojo', x, y, 1.8, 1.8)), ...barra('rojo', 14, -15, 24, -6, 1.7), ...barra('rojo', 24, -15, 14, -6, 1.7)];
const pergamino = () => [...cara('crema', 0.4, [-18, -20], [18, -20], [18, 20], [-18, 20]), ...cara('crema', -0.5, [18, -20], [18, 20], [4, 20]), ...bloque('crema', -24, -28, 48, 9, 0, 0), ...bloque('crema', -24, 18, 48, 9, 0, 0), ...lineas('madera', -12, 12, [-12, -5, 2]), ...lineas('madera', -12, 2, [9]), ...disco('rojo', 11, 14, 8, 'rojo', 0.65)];
const lupa = () => [...pasar(barra('madera', 0, 18, 0, 40, 4.4), 0, 0, 1, -0.75), ...disco('oro', 0, 0, 21, 'cielo', 0.78, 14), ...gema('rojo', 0, 0, 9, 10)];
const llave = () => [...aro('oro', anillo(8, 7, 0, 7, 0, -18), anillo(8, 14, 0, 14, 0, -18)), ...barra('oro', 0, -5, 0, 32, 3), ...bloque('oro', 3, 16, 9, 5, 0, 0), ...bloque('oro', 3, 25, 12, 5, 0, 0), ...gema('rojo', 0, -31, 4, 4)];
const vitrina = () => [...bloque('madera', -23, -28, 40, 56, 7, 5), ...cara('cielo', -1.6, [-19, -24], [13, -24], [13, 24], [-19, 24]), ...cara('cielo', -0.7, [-19, -24], [-2, -24], [-19, 6]), ...[-9, 7].flatMap(y => cara('madera', 1, [-19, y], [13, y], [13, y + 2.5], [-19, y + 2.5])), ...['rojo', 'oro', 'verde', 'violeta', 'crema', 'azul'].flatMap((m, i) => gema(m, -11 + (i % 2) * 16, -15 + Math.floor(i / 2) * 16, 5, 6))];
const diamante = (m = 'cielo') => [...cara(m, 1, [-28, -8], [-15, -22], [-10, -8]), ...cara(m, 1.9, [-15, -22], [0, -22], [-10, -8]), ...cara(m, 0.8, [0, -22], [10, -8], [-10, -8]), ...cara(m, 0.2, [0, -22], [15, -22], [10, -8]), ...cara(m, -0.6, [15, -22], [28, -8], [10, -8]), ...cara(m, 0.3, [-28, -8], [-10, -8], [0, 25]), ...cara(m, -0.5, [-10, -8], [10, -8], [0, 25]), ...cara(m, -1.6, [10, -8], [28, -8], [0, 25])];
const farol = () => [...aro('acero', anillo(8, 5, 0, 5, 0, -27), anillo(8, 8, 0, 8, 0, -27), 1.4), ...cara('acero', 0.6, [0, -22], [-15, -12], [0, -12]), ...cara('acero', -1.2, [0, -22], [15, -12], [0, -12]), ...cara('oro', 1.7, [-13, -12], [0, -12], [0, 18], [-13, 18]), ...cara('oro', 0.6, [13, -12], [0, -12], [0, 18], [13, 18]), ...joya('naranja', [[0, -8], [6, 5], [4, 13], [-4, 13], [-6, 5]], null, 1.4), ...[-13, 0, 13].flatMap(x => (x ? barra('acero', x, -12, x, 18, 1.8) : [])), ...bloque('acero', -17, 18, 34, 6, 0, 0)];
const yunque = () => [...joya('acero', [[-32, -4], [-13, -8], [24, -8], [24, 2], [10, 6], [8, 14], [17, 20], [17, 27], [-15, 27], [-15, 20], [-6, 14], [-9, 6], [-24, 3]], [0, 2], 1.6, -0.3), ...cara('acero', 1.6, [-32, -4], [-13, -8], [24, -8], [24, -5], [-13, -4])];
const anilloJoya = () => [...aro('oro', anillo(14, 15, 0, 15, 0, 10), anillo(14, 21, 0, 21, 0, 10)), ...mini(diamante('violeta'), 0, -17, 0.62)];
const fogata = () => [...mini(llama(), 0, -8, 0.82), ...barra('madera', -24, 26, 20, 14, 4), ...barra('madera', 24, 26, -20, 14, 4), ...[[-24, 14], [25, 14]].flatMap(([x, y]) => gema('crema', x, y, 0.01, 0.01))];
const libros = () => [['rojo', -22, 16, 42], ['azul', -18, 5, 38], ['verde', -23, -6, 40], ['violeta', -17, -17, 34]].flatMap(([m, x, y, w]) => [...bloque(m, x, y, w, 10, 8, 5), ...cara('crema', -0.6, [x + w, y + 2], [x + w + 8, y - 3], [x + w + 8, y + 3], [x + w, y + 8]), ...cara('oro', 0.8, [x + 5, y], [x + 8, y], [x + 8, y + 10], [x + 5, y + 10])]);
const paleta = () => [...joya('madera', [[-26, -8], [-14, -23], [6, -26], [23, -16], [28, 0], [20, 9], [9, 8], [8, 17], [-2, 25], [-18, 19], [-27, 6]], [0, -4], 1.4, 1), ...cara('tinta', 0, ...anillo(8, 4, 0, 4, 14, 1)), ...[['pino', -17, -5], ['oro', -10, -15], ['rosa', 3, -18], ['piedra', 14, -12], ['arcilla', -15, 7], ['crema', -5, 15]].flatMap(([m, x, y]) => mini(joya(m, HEX(5.6)), x, y, 1))];
const puerta = () => [...bloque('piedra', -22, -26, 44, 54, 0, 0), ...cara('piedra', 1.6, [-22, -26], [0, -34], [22, -26]), ...cara('oro', 1.8, [-15, 28], [-15, -14], [0, -22], [15, -14], [15, 28]), ...cara('crema', 1, [-9, 28], [-9, -9], [0, -14], [9, -9], [9, 28]), ...cara('madera', 1, [-15, -14], [-28, -10], [-28, 33], [-15, 28]), ...cara('madera', -0.4, [-28, -10], [-28, 33], [-21, 30], [-21, -12]), ...gema('oro', -25, 11, 2.2, 2.6)];
const megafono = () => pasar([...cara('rojo', 1.2, [-14, -7], [16, -22], [16, 0], [-14, 1]), ...cara('rojo', -1, [-14, 1], [16, 0], [16, 22], [-14, 9]), ...joya('crema', anillo(10, 6, 0, 22, 16, 0), null, 0.9, 0.4), ...bloque('oro', -22, -7, 9, 16, 0, 0), ...barra('madera', -9, 6, -5, 23, 3.4), ...[-22, 0, 22].flatMap(a => { const c = Math.cos(a * G), s = Math.sin(a * G); return barra('oro', 26 * c + 2, 32 * s, 38 * c + 2, 46 * s, 1.8); })], 0, 0, 1, -0.2);
const catalejo = () => pasar([...bloque('madera', -30, -6, 18, 12, 0, 0), ...bloque('oro', -13, -8, 5, 16, 0, 0), ...bloque('madera', -8, -9, 18, 18, 0, 0), ...bloque('oro', 10, -11, 5, 22, 0, 0), ...bloque('madera', 15, -13, 15, 26, 0, 0), ...joya('cielo', anillo(10, 5, 0, 13, 30, 0), null, 1, 0.4)], 0, 0, 1, -0.5);
const telon = L => [...cara('tinta', 1, [-28, -24], [28, -24], [28, 24], [-28, 24]), ...L, ...[1, -1].flatMap(s => { const T = [[-30, -24, -19, 24, 1], [-23, -15, -17, 18, -0.4], [-15, -8, -14, 8, -1.4]].map(([a, b, c, y, t]) => ['rojo', t, [[a, -24], [b, -24], [c, y - 6], [a, y]]]); return s > 0 ? T : espejo(T); }), ...bloque('oro', -31, -29, 62, 6, 0, 0), ...bloque('madera', -31, 24, 62, 5, 0, 0)];
const globito = L => [...joya('crema', [[-28, -22], [-20, -28], [20, -28], [28, -22], [28, 8], [20, 14], [-4, 14], [-15, 27], [-15, 14], [-20, 14], [-28, 8]], [0, -7], 1.3), ...L];
const telarana = () => { const L = [], n = 8; for (let i = 0; i < n; i++) { const p = (k, r) => { const a = (k * 45 + 22.5) * G; return [Math.cos(a) * r, Math.sin(a) * r]; }; L.push(...barra('crema', 0, 0, ...p(i, 31), 0.9)); for (const r of [9, 17, 25]) { const [a, b] = [p(i, r), p(i + 1, r)], m = [(a[0] + b[0]) * 0.44, (a[1] + b[1]) * 0.44]; L.push(...barra('crema', ...a, ...m, 0.8), ...barra('crema', ...m, ...b, 0.8)); } } return [...L, ...[-1, 1].flatMap(s => [-6, -1, 4].flatMap(d => barra('tinta', 11, 9, 11 + s * 10, 9 + d * 1.7, 1))), ...joya('violeta', anillo(8, 6, 0, 7, 11, 11), null, 1.6), ...joya('violeta', anillo(6, 3.6, 0, 3.6, 11, 3), null, 1.6)]; };
const salvavidas = () => { const n = 16, L = []; for (let i = 0; i < n; i++) { const p = (k, r) => { const a = (k * 22.5 - 45) * G; return [Math.cos(a) * r, Math.sin(a) * r]; }, l = P.luz(...p(i + 0.5, 1)), m = i % 4 < 2 ? 'rojo' : 'crema'; L.push([m, l * 1.6, [p(i, 20), p(i + 1, 20), p(i + 1, 28), p(i, 28)]], [m, -l * 1.6, [p(i, 20), p(i + 1, 20), p(i + 1, 12), p(i, 12)]]); } return L; };
const pan = () => [...joya('naranja', [[-30, 4], [-24, -10], [-9, -17], [10, -17], [25, -9], [30, 4], [24, 15], [-24, 15]], [-2, 0], 1.6, 0.2), ...[-15, 0, 15].flatMap(x => [...cara('crema', 0.4, [x - 5, 3], [x + 1, -11], [x + 4, -10], [x, 5])])];
const letrero = () => [...barra('madera', 0, -30, 0, 32, 3), ...cara('oro', 1, [-20, -25], [16, -25], [26, -17], [-20, -17]), ...cara('oro', -0.6, [-20, -17], [26, -17], [16, -9], [-20, -9]), ...cara('crema', 0.6, [18, -4], [-14, -4], [-23, 3], [18, 3]), ...cara('crema', -0.8, [18, 3], [-23, 3], [-14, 10], [18, 10])];
const balanza = () => [...barra('madera', 0, -26, 0, 24, 2.6), ...bloque('madera', -13, 23, 26, 6, 0, 0), ...barra('oro', -24, -16, 24, -22, 2), ...gema('oro', 0, -28, 4, 4.5), ...[[-24, -16], [24, -22]].flatMap(([x, y]) => [...barra('oro', x, y, x - 9, y + 22, 0.7), ...barra('oro', x, y, x + 9, y + 22, 0.7), ...cara('oro', 1, [x - 12, y + 22], [x, y + 22], [x, y + 30], [x - 7, y + 29]), ...cara('oro', -1, [x + 12, y + 22], [x, y + 22], [x, y + 30], [x + 7, y + 29])]), ...cubo('rojo', -24, 1, 7), ...cubo('verde', 24, -5, 7)];
const faro = () => [...joya('piedra', [[-24, 30], [-16, 20], [14, 19], [25, 30]], [0, 28], 1.5), ...cara('oro', 1.6, [-6, -20], [-33, -29], [-33, -12]), ...cara('oro', 0.8, [6, -20], [33, -29], [33, -12]), ...[0, 1, 2, 3].flatMap(i => { const y = -13 + i * 9, a = 7 + i * 1.3, b = a + 1.3, m = i % 2 ? 'crema' : 'rojo'; return [...cara(m, 0.9, [-a, y], [0, y], [0, y + 9], [-b, y + 9]), ...cara(m, -1, [a, y], [0, y], [0, y + 9], [b, y + 9])]; }), ...bloque('oro', -7, -25, 14, 9, 0, 0), ...bloque('madera', -10, -16, 20, 3.5, 0, 0), ...cara('rojo', 1, [0, -34], [-9, -25], [0, -25]), ...cara('rojo', -1, [0, -34], [9, -25], [0, -25])];
const granero = () => [...cara('rojo', 0.4, [-22, 27], [-22, -4], [-13, -20], [0, -28], [0, 27]), ...cara('rojo', -0.8, [22, 27], [22, -4], [13, -20], [0, -28], [0, 27]), ...barra('crema', -26, -3, -14, -22, 2.2), ...barra('crema', -14, -22, 0, -31, 2.2), ...barra('crema', 26, -3, 14, -22, 2.2), ...barra('crema', 14, -22, 0, -31, 2.2), ...cara('oro', 0.6, [-6, -16], [6, -16], [6, -7], [-6, -7]), ...cara('madera', -0.6, [-13, 1], [13, 1], [13, 27], [-13, 27]), ...barra('crema', -12, 2, 12, 26, 1.4), ...barra('crema', 12, 2, -12, 26, 1.4)];
const billetera = () => [...barra('madera', -9, -24, -9, -16, 2), ...barra('madera', 9, -24, 9, -16, 2), ...barra('madera', -11, -24, 11, -24, 2.4), ...bloque('arcilla', -29, -16, 52, 40, 6, 5), ...[-19, 11].flatMap(x => cara('oro', 0.4, [x, -16], [x + 5, -16], [x + 5, 24], [x, 24])), ...pasar(estrella('crema', 0, 0, 8, 5, 0.45), -4, 0, 1, -0.2), ...cara('azul', 0.4, [-25, 10], [-14, 7], [-12, 15], [-23, 18])];
const pata = () => pasar([...ala(), ...joya('arcilla', [[4, -20], [17, -20], [17, 4], [31, 9], [33, 18], [2, 18]], [12, 4], 1.6), ...cara('crema', 0.4, [2, 18], [33, 18], [33, 23], [2, 23]), ...cara('oro', 0.8, [3, -22], [18, -22], [18, -16], [3, -16])]);
const taza = () => [...aro('crema', anillo(8, 6, 0, 7, 20, 3), anillo(8, 11, 0, 12, 20, 3), 1.6, -0.4), ...cara('crema', 1, [-20, -9], [0, -9], [0, 25], [-13, 25]), ...cara('crema', -0.8, [20, -9], [0, -9], [0, 25], [13, 25]), ...joya('madera', anillo(12, 19, 0, 5, 0, -9), null, 0.8), ...bloque('crema', -24, 25, 48, 4, 0, 0), ...[-8, 5].flatMap(x => [...barra('crema', x, -17, x + 4, -23, 1.6), ...barra('crema', x + 4, -23, x, -29, 1.6)])];
const trono = () => [...cara('oro', 1, [-17, 12], [-17, -20], [0, -30], [0, 12]), ...cara('oro', -0.8, [17, 12], [17, -20], [0, -30], [0, 12]), ...cara('rojo', 0.6, [-11, 10], [-11, -15], [0, -21], [0, 10]), ...cara('rojo', -0.6, [11, 10], [11, -15], [0, -21], [0, 10]), ...cara('rojo', 1.6, [-16, 9], [16, 9], [20, 16], [-20, 16]), ...bloque('oro', -21, 16, 42, 6, 0, 0), ...[-23, 23].flatMap(x => [...barra('oro', x, 1, x, 30, 3), ...gema('rojo', x, 0, 4, 4.5)]), ...gema('crema', 0, -31, 4, 5)];
const espejoMano = () => [...barra('oro', 0, 13, 0, 34, 3.2), ...gema('rojo', 0, 35, 4, 4), ...aro('oro', anillo(14, 15, 0, 18, 0, -9), anillo(14, 21, 0, 24, 0, -9)), ...joya('cielo', anillo(14, 15, 0, 18, 0, -9), [-4, -14], 1, 0.2), ...mini(corona(), 0, -8, 0.38)];
const cristal = (m, x, y, w, h, g = 0) => pasar([...cara(m, 1.4, [-w, 0], [-w, -h], [0, -h - w * 1.3], [-w * 0.2, 0]), ...cara(m, -1, [w, 0], [w, -h], [0, -h - w * 1.3], [-w * 0.2, 0])], x, y, 1, g);
const pluma = () => pasar([...cara('crema', 1.2, [0, -36], [-9, -22], [-12, -4], [-9, 12], [0, 20]), ...cara('crema', -0.8, [0, -36], [8, -24], [11, -6], [8, 11], [0, 20]), ...cara('rojo', 0.4, [0, -36], [-9, -22], [0, -14]), ...cara('rojo', -1, [0, -36], [8, -24], [0, -14]), ...barra('madera', 0, -20, 0, 34, 1.1)], 0, 0, 1, 0.55);
const escalera = () => [[-28, 14, 14], [-14, 4, 24], [0, -6, 34], [14, -16, 44]].flatMap(([x, y, h]) => bloque('piedra', x, y, 14, h, 0, 0).concat(cara('crema', 0.4, [x, y - 2.5], [x + 14, y - 2.5], [x + 14, y], [x, y])));
const carta = (g, L, x = 0) => pasar([...cara('crema', 0.8, [-13, -21], [13, -21], [-13, 21]), ...cara('crema', -0.3, [13, -21], [13, 21], [-13, 21]), ...L], x, 0, 1, g);
const rota = L => [...pasar(L.filter(([, , p]) => p.reduce((s, q) => s + q[0], 0) / p.length < 0), -5, 1, 1, -0.16), ...pasar(L.filter(([, , p]) => p.reduce((s, q) => s + q[0], 0) / p.length >= 0), 5, 3, 1, 0.2)];
const tapado = L => [...L, ...equis('rojo', 25, 4)];
const ciudadela = () => [...torre(-22, 24, 7, 22, 'azul'), ...torre(22, 24, 7, 27, 'verde'), ...torre(-9, 26, 7, 38, 'rojo'), ...torre(9, 26, 7, 32, 'oro'), ...torre(0, 28, 7, 16, 'violeta')];
const camello = () => [...[[-17, -19], [-9, -8], [9, 9], [16, 18]].flatMap(([a, b], i) => barra('arcilla', a, 8, b, 29, 3, 1.8).map(([m, t, p]) => [m, t - i % 2, p])), ...joya('arcilla', [[-24, -2], [-17, -10], [-10, -22], [-2, -11], [3, -11], [10, -22], [17, -8], [23, -4], [28, -14], [28, -26], [35, -27], [35, -12], [27, 7], [17, 12], [-19, 12]], [2, 0], 1.5, 0.8), ...joya('arcilla', [[26, -26], [31, -33], [41, -29], [42, -24], [33, -21]], null, 1.5, 0.8), ...cara('tinta', 0, [32, -29], [34.5, -29], [34.5, -26.5], [32, -26.5]), ...barra('arcilla', -24, -2, -29, 9, 1.2), ...cara('rojo', 1, [-9, -14], [0, -13], [0, 10], [-11, 10]), ...cara('rojo', -0.6, [9, -14], [0, -13], [0, 10], [11, 10]), ...cara('oro', 0.5, [-11, 7], [11, 7], [11, 11], [-11, 11]), ...gema('oro', 0, -3, 4, 5)];

const GRUPOS = [
  ['#1f5f5a', { // inicio
    estreno: () => [...losa('oro', 12), ...bandera('rojo', -4, 14, 44, 27)],
    primera: [() => corona(), 1, '#7d231c'],
    fundador: () => [...castillo(), ...bloque('oro', -28, 24, 56, 6, 0, 0)],
    mesa: () => [...mini(peon('rojo'), -15, -10, 0.72), ...mini(peon('azul'), 15, -10, 0.72), ...losa('madera', 14, 'madera', 31), ...mini(dado('crema', 'tinta', [1, 2, 3]), 0, 9, 0.42)],
    tesorito: () => cofre(),
    trato: () => [...flecha('rojo', -26, -13, 27, -13, 5, 14), ...flecha('azul', 26, 13, -27, 13, 5, 14), ...moneda(0, 0, 11)],
    mudanza: () => [...losa('verde', 17), ...joya('rojo', [[0, 18], [-12, 0], [-17, -13], [-12, -25], [0, -31], [12, -25], [17, -13], [12, 0]], [0, -12], 1.7), ...joya('crema', anillo(10, 8, 0, 8, 0, -13), null, 0.8)],
    alumno: () => libro('rojo'),
  }],
  ['#7d231c', { // victorias
    gana5: () => [[-14, -19], [14, -19], [0, 0], [-14, 19], [14, 19]].flatMap(([x, y]) => mini(corona(), x, y, 0.45)),
    gana25: () => [...hojas(), ...mini(corona(), 0, 0, 0.72)],
    gana100: () => [...rayos('oro', 16, 20, 40, 4), ...disco('rojo', 0, 0, 25, 'crema', 0.84, 16), ...mini(corona(), 0, 1, 0.68)],
    racha3: [() => [...mini(llama(), 0, -5, 0.95), ...[-14, 0, 14].flatMap(x => gema('crema', x, 27, 5, 5))], 1, '#3b2a4a'],
    racha5: [() => [...llama().filter(f => f[0] !== 'crema'), ...mini(corona('crema'), 0, 12, 0.5)], 1, '#3b2a4a'],
    completa4: [() => [...mini(peon('azul'), -10, -10, 0.68), ...mini(peon('verde'), 10, -10, 0.68), ...mini(peon('oro'), -19, 8, 0.78), ...mini(peon('rojo'), 19, 8, 0.78), ...mini(corona(), 0, 21, 0.4)], 1, '#1f4a5c'],
    corta: () => pata(),
    larga: [() => [...cara('pino', 0.5, [-30, 28], [-30, 6], [0, -6], [30, 6], [30, 28]), ...[[[-13, 28], [11, 28], [15, 17], [-3, 17]], [[-3, 17], [15, 17], [2, 8], [-11, 8]], [[-11, 8], [2, 8], [7, 1], [-1, 1]], [[-1, 1], [7, 1], [3, -5], [-1, -5]]].map((q, i) => ['crema', 0.6 - i * 0.5, q]), ...bandera('rojo', 0, -4, 28, 20)], 1, '#7a4a1e'],
    juega10: [() => taza(), 1, '#6b3d1f'],
    juega50: () => [...hojas(), ...mini(casa(), 0, -2, 0.7)],
    juega200: [() => [...sol(13, -20, 8), ...mini(montana(), 0, 0, 1), ...mini(pino(), -20, 11, 0.55), ...mini(pino(), 20, 12, 0.5), ...cara('verde', 0.6, [-34, 24], [0, 20], [34, 24], [26, 32], [-26, 32])], 1, '#2a4f73'],
  }],
  ['#8a4a1c', { // formas de ganar
    sinciudad: [() => [...casa(), ...mini(corona(), 0, -25, 0.44)], 0.95, '#1f5f5a'],
    cuatro: () => [[0, -17], [-17, 0], [17, 0], [0, 17]].flatMap(([x, y]) => mini(castillo(), x, y, 0.5)),
    sinlogros: [() => tapado(tenir(medalla('acero', 'piedra'), 'oro', 'acero')), 1, '#35302e'],
    dobles: [() => [...mini(medalla('oro', 'rojo'), -13, -3, 0.75, 0.12), ...mini(medalla('acero', 'azul', gema('crema', 0, 9, 8, 9)), 13, 4, 0.75, -0.12)], 1, '#3a2b52'],
    triples: [() => [...mini(medalla('acero', 'azul', gema('crema', 0, 9, 8, 9)), -18, -5, 0.66, 0.15), ...mini(medalla('arcilla', 'verde', gema('oro', 0, 9, 8, 9)), 18, -5, 0.66, -0.15), ...mini(medalla(), 0, 5, 0.8)], 1, '#3a2b52'],
    rutero: [() => [...cara('piedra', 1.4, [-24, 30], [0, 30], [0, -2], [-7, -2]), ...cara('piedra', 0.4, [24, 30], [0, 30], [0, -2], [7, -2]), ...[[4, 0.7], [12, 1.1], [22, 1.6]].flatMap(([y, w]) => cara('crema', 1, [-w, y], [w, y], [w * 1.4, y + 4 + w], [-w * 1.4, y + 4 + w])), ...mini(corona(), 0, -14, 0.66)], 1, '#23603f'],
    general: [() => [...cruzada(espada()), ...mini(corona(), 0, -2, 0.55)], 1, '#5c1f2b'],
    almirante: [() => [...mini(barco('crema'), 0, 3, 0.95), ...mini(corona(), 0, -31, 0.34), ...olas(26)], 1, '#1f5670'],
    sintesoro: () => tapado(cofre()),
    sinpuerto: [() => tapado(ancla()), 1, '#1f4a5c'],
    sintrato: [() => [...losa('oro', 18), ...mini(peon('rojo'), 0, -3, 0.9), ...mini(corona(), 0, -31, 0.36)], 1, '#23506f'],
    aplasta: () => [...rayos('oro', 7, 8, 30, 3, 180, 360).map(([m, t, p]) => [m, t, p.map(([x, y]) => [x, y + 22])]), ...mini(martillo(), 2, -4, 0.95, 0.35), ...bloque('piedra', -28, 20, 56, 9, 0, 0)],
    pelo: [() => pluma(), 1, '#23506f'],
    remonta: [() => [...escalera(), ...flecha('oro', -26, 2, 4, -24, 3.4, 11), ...mini(corona(), 21, -27, 0.34)], 1, '#4a2140'],
    reliquia: [() => [...carta(-0.38, gema('verde', 0, 0, 6, 8), -13), ...carta(0.38, gema('azul', 0, 0, 6, 8), 13), ...carta(0, [...gema('rojo', 0, 0, 8, 11), ...gema('rojo', -9, -17, 2, 2.6), ...gema('rojo', 9, 17, 2, 2.6)])], 1, '#23503a'],
    rapida: [() => [...cara('oro', 1.6, [7, -34], [-17, 4], [-3, 4], [4, -12]), ...cara('oro', 0, [7, -34], [4, -12], [16, -34]), ...cara('oro', 0.8, [4, -12], [-3, 4], [18, -7]), ...cara('oro', -1.2, [18, -7], [-3, 4], [-10, 34]), ...cara('oro', 0.4, [-3, 4], [-10, 34], [-7, 4])], 1, '#2d3a78'],
  }],
  ['#4a2f5e', { // imperios
    turista: () => billetera(),
    basicos: () => ['oro', 'rojo', 'verde', 'azul', 'naranja'].flatMap((m, i) => { const [x, y] = anillo(5, 19, -90 * G)[i]; return mini(escudo(m), x, y, 0.4); }),
    coronas: () => [...['oro', 'rojo', 'verde', 'azul', 'naranja'].flatMap((m, i) => { const [x, y] = anillo(5, 24, -90 * G)[i]; return mini(escudo(m), x, y, 0.3); }), ...mini(corona(), 0, 0, 0.5)],
    fiel: () => [...pasar(espada('oro'), 0, 0, 1.05, 0.75), ...mini(corazon(), 0, 1, 0.86)],
    dinastia: () => trono(),
    fantasia: [() => [...cristal('cielo', -13, 24, 7, 22, -0.32), ...cristal('rosa', 14, 24, 7, 18, 0.34), ...cristal('violeta', 0, 26, 9, 36), ...chispa(-22, -18, 7), ...chispa(21, -22, 9, 'oro'), ...bloque('piedra', -22, 24, 44, 6, 0, 0)], 1, '#1f4f4a'],
    orbe: () => mundo(),
    espejo: () => espejoMano(),
  }],
  ['#23506f', { // caminos y ciudades
    cerco: () => cercado(),
    ocho: () => [...mini(cercado('verde'), -7.2, -12.4, 0.6), ...mini(cercado('oro'), 7.2, 12.4, 0.6)],
    quince: () => fardo(),
    ruta8: [() => camello(), 1, '#8a4a1c'],
    ruta10: () => [...cara('azul', 0.6, [-29, -29], [0, -29], [0, 31], [-29, 31]), ...cara('azul', -0.8, [29, -29], [0, -29], [0, 31], [29, 31]), ...[-1, 1].flatMap(s => [-20, -5, 10, 25].flatMap(y => cara('cielo', 0.4, [s * 19, y], [s * 23, y - 3], [s * 27, y], [s * 23, y - 1]))), ...cara('oro', 0.8, [-14, -29], [0, -29], [0, 31], [-13, 31], [-17, 14], [-11, 0], [-16, -14]), ...cara('oro', -0.6, [13, -29], [0, -29], [0, 31], [15, 31], [11, 14], [16, 0], [11, -14]), ...tramos('rojo', [[0, -30], [0, -22], [7, -18], [7, -10], [0, -6], [0, 2], [-7, 6], [-7, 14], [0, 18], [0, 26], [7, 30]], 2.4)],
    surtido: () => [...CINCO.flatMap((m, i) => { const [x, y] = anillo(5, 18, -90 * G)[i]; return mini(joya(m, HEX(11)), x, y, 1); }), ...mini(casa(), 0, 0, 0.42)],
    barrio: () => [...joya('verde', HEX(27), null, 0.9), ...[[0, -20], [-18, 13], [18, 13]].flatMap(([x, y]) => mini(casa(), x, y, 0.48))],
    oro: () => [...ficha(-17, -13, 15, [[-0.45, 0.05], [-0.15, 0.05], [0.15, 0.05], [0.45, 0.05], [0, -0.35]]), ...ficha(17, -13, 15, [[-0.45, 0.05], [-0.15, 0.05], [0.15, 0.05], [0.45, 0.05], [0, -0.35]]), ...mini(casa('oro'), 0, 14, 0.62)],
    abanico: () => [...Array.from({ length: 8 }, (_, i) => { const a = (-172 + i * 20.5) * G, b = a + 20.5 * G, p = (g, r) => [Math.cos(g) * r, Math.sin(g) * r + 16]; return [[i % 2 ? 'crema' : 'rojo', 0.9 - i * 0.25, [p(a, 10), p(a, 36), p((a + b) / 2, 38), p(b, 36), p(b, 10)]], ['madera', 0, [p(a + 0.12, 0), p(b - 0.12, 0), p(b - 0.12, 11), p(a + 0.12, 11)]]]; }).flat(), ...gema('oro', 0, 16, 4, 4)],
    cinco: () => [[0, -20], [-18, -6], [18, -6], [-10, 14], [12, 14]].flatMap(([x, y], i) => mini(casa(['rojo', 'azul', 'oro', 'rojo', 'azul'][i]), x, y, 0.44)),
    arena: [() => [...sol(17, -19, 8), ...cara('oro', 1, [-34, 26], [-8, 8], [4, 26]), ...cara('oro', -0.4, [-8, 8], [34, 26], [4, 26]), ...mini(casa('arcilla'), -5, -2, 0.72), ...cara('oro', 1.4, [-34, 30], [-18, 17], [4, 23], [34, 18], [34, 30])], 1, '#2f6d80'],
    obrero: () => [...pasar(martillo(), 0, 0, 1, 0.75), ...pasar(pala(), 0, 0, 1, -0.75)],
    urbanista: () => ciudadela(),
  }],
  ['#2f6141', { // comercio y puertos
    mercader: () => balanza(),
    magnate: [() => puesto(), 1, '#2a4f73'],
    regateo: () => [...pasar(moneda(0, 0, 24).filter(f => f[2].reduce((s, q) => s + q[0], 0) < 0), -5, 2, 1, -0.12), ...pasar(moneda(0, 0, 24).filter(f => f[2].reduce((s, q) => s + q[0], 0) >= 0), 5, -2, 1, 0.12)],
    negocio: () => [...cubo('piedra', -21, 0, 9), ...flecha('crema', -11, 0, 5, 0, 2.6, 8), ...caja3([['oro', 17, -15, 9.5], ['oro', 17, 1, 9.5], ['oro', 17, 17, 9.5]])],
    muelle: [() => ancla(), 1, '#1f5670'],
    puertos3: [() => faro(), 1, '#1f4a5c'],
    remate: () => [...cubo('piedra', -12, -10, 14), ...cubo('piedra', 12, -10, 14), ...cara('oro', 1, [-9, 6], [9, 6], [0, 15]), ...cubo('oro', 0, 21, 11)],
    amigable: [() => [...['rojo', 'azul', 'verde', 'naranja'].flatMap((m, i) => pasar([...flecha(m, 0, -34, 0, -13, 5, 11)], 0, 0, 1, i * Math.PI / 2)), ...moneda(0, 0, 12)], 1, '#4a2f5e'],
    granero: () => granero(),
    avaro: () => [...saco(), ...cubo('piedra', -9, -28, 7), ...cubo('rojo', 6, -30, 7), ...cubo('verde', -25, 24, 6.5), ...cubo('oro', 24, 24, 6.5), ...estrella('oro', 0, 8, 9, 6, 0.6)],
  }],
  ['#5c1f2b', { // amenaza y tesoros
    saqueo: () => [...pasar(mano(), 0, 0, 1, -0.2), ...moneda(-1, 3, 12)],
    cien: [() => [...mascara(), ...barra('rojo', 25, -6, 34, 6, 2.4), ...barra('rojo', 25, -6, 31, 14, 2.4)], 1, '#8a4a1c'],
    cinco5: [() => caballo(), 1, '#23506f'],
    monopolio: [() => [...mini(iman(), 0, 5, 1, Math.PI), ...cubo('verde', -17, -19, 7), ...cubo('oro', 0, -25, 7), ...cubo('piedra', 17, -19, 7)], 1, '#1f5f5a'],
    carreteras: [() => letrero(), 1, '#23603f'],
    museo: [() => [...columnas(), ...gema('rojo', 0, 5, 5, 7)], 1, '#4a2f5e'],
    museo3: [() => [...[[-20, 0.42, 8], [20, 0.42, 8]].flatMap(([x, k, y]) => [...bloque('crema', x - 9, 18, 18, 12, 0, 0), ...mini(vasija(x < 0 ? 'azul' : 'verde'), x, y - 2, k)]), ...bloque('crema', -11, 9, 22, 21, 0, 0), ...mini(vasija('rojo'), 0, -10, 0.62)], 1, '#4a2f5e'],
    arrebato: () => [...mini(medalla(), -6, -7, 0.85), ...giro('crema', 30, 130, 15, 3, 11)],
    intocable: [() => escudo('azul'), 1, '#1f5f5a'],
    bloqueo: () => [...losa('oro', 8), ...barra('madera', -22, -18, 22, 12, 4), ...barra('madera', 22, -18, -22, 12, 4), ...disco('rojo', 0, -3, 10, 'crema', 0.7)],
  }],
  ['#4a2f5e', { // dados y suerte
    doble: () => [...pasar(dado('rojo', 'crema', [5, 2, 3]), -14, 2, 1.1), ...pasar(dado('rojo', 'crema', [5, 2, 3]), 15, 2, 1.1)],
    docedos: () => [...pasar(dado('crema', 'rojo', [1, 1, 1]), -13, -12, 1.1, -0.1), ...pasar(dado('azul', 'crema', [6, 6, 6]), 13, 12, 1.1, 0.1)],
    repite: () => [...pasar(dado('crema', 'tinta', [4, 2, 1]), 0, 0, 1), ...giro('oro', 28, 200, 335, 2.8, 9), ...giro('oro', 28, 20, 155, 2.8, 9)],
    siete3: () => [...pasar(dado('rojo', 'crema', [4, 1, 2]), 14, -6, 1.1, 0.16), ...pasar(dado('crema', 'tinta', [3, 2, 1]), -13, 11, 1.18, -0.12)],
    cosecha6: [() => [...caja3([['pino', -14, -10, 9], ['rosa', 14, -10, 9], ['oro', 0, -17, 10], ['arcilla', -8, -3, 9], ['piedra', 8, -3, 9]]), ...cara('madera', 1.4, [-28, 0], [0, 0], [0, 26], [-20, 26]), ...cara('madera', 0, [28, 0], [0, 0], [0, 26], [20, 26]), ...cara('oro', 0.6, [-30, -2], [30, -2], [29, 4], [-29, 4]), ...cara('oro', -0.4, [-26, 12], [26, 12], [25, 16], [-25, 16])], 1, '#2f6141'],
    cosecha8: [() => [...nube(), ...[[-18, 8], [0, 6], [18, 8], [-10, 21], [9, 21]].flatMap(([x, y], i) => cubo(CINCO[i], x, y, 6.5))], 1, '#2a4f73'],
    doce: () => [...ficha(0, 0, 29, anillo(12, 0.55), 'violeta', 'oro'), ...estrella('oro', 0, 0, 9, 6, 0.5, 2)],
    justo: () => [[0, 0], ...anillo(6, 18.5, -90 * G)].flatMap(([x, y], i) => gema(i ? CINCO[(i - 1) % 5] : 'crema', x, y, 7.6, 8.6)),
    raros: [() => [...rayos('violeta', 10, 18, 33, 4), ...pasar(dado('tinta', 'verde', [3, 0, 0]), 0, 0, 1.25), ...joya('verde', [[-16, 7], [-10, 4], [-4, 14], [-10, 17]], null, 1, 0.8), ...cara('tinta', 0, [-11, 6], [-9, 7], [-9, 15], [-11, 14]), ...joya('verde', [[16, 7], [10, 4], [4, 14], [10, 17]], null, 1, 0.8), ...cara('tinta', 0, [11, 6], [9, 7], [9, 15], [11, 14])], 1, '#233a2c'],
  }],
  ['#2a4672', { // colección
    cofre1: () => [...rayos('oro', 7, 8, 34, 4, 195, 345).map(([m, t, p]) => [m, t, p.map(([x, y]) => [x + 2, y - 6])]), ...cofreAbierto([...gema('cielo', -8, -7, 6, 7), ...gema('oro', 8, -8, 6, 7), ...gema('rojo', 0, -10, 6, 8)])],
    cofre25: () => llave(),
    objetos10: () => lupa(),
    objetos50: () => vitrina(),
    objetostodos: () => [...rayos('oro', 16, 14, 40, 4), ...diamante()],
    legendario: [() => farol(), 1, '#241f38'],
    campos: [() => trigo(), 0.95, '#2f6141'],
    bosque: [() => [...mini(pino(), -14, 1, 0.75), ...mini(pino(), 15, 2, 0.7), ...mini(pino('verde'), 0, 4, 0.95)], 1, '#6b3d1f'],
    pradera: [() => [...cara('verde', 0.8, [-34, 24], [0, 20], [32, 24], [26, 33], [-28, 33]), ...oveja()], 1, '#2f6d80'],
    barranca: [() => vasija(), 1, '#1f5f5a'],
    montana: [() => [...mini(montana(), 0, 5, 0.95), ...mini(corona(), -7.5, -31, 0.4)], 1, '#2f5d8a'],
    desierto: [() => [...sol(17, -18, 8), ...mini(palmaCactus(), -5, -1, 0.9), ...cara('oro', 1.2, [-32, 29], [-6, 19], [6, 29]), ...cara('oro', -0.3, [-6, 19], [32, 29], [6, 29])], 1, '#8a4a1c'],
    dados20: () => [...pasar(dado('azul', 'crema', [2, 4, 1]), 0, -15, 0.9, 0.06), ...pasar(dado('rojo', 'crema', [3, 5, 2]), -15, 10, 0.9, -0.08), ...pasar(dado('crema', 'tinta', [6, 1, 4]), 15, 11, 0.9, 0.1)],
    retratos20: () => cuadro([...joya('arcilla', [[-14, 20], [-9, 9], [9, 9], [14, 20]], null, 1.4), ...joya('piel', anillo(8, 8.5, 22.5 * G, 10, 0, -1), [-2, -3], 1.3), ...mini(corona(), 0, -14, 0.3)]),
    caritas20: [() => carita(1), 0.88],
    amenazas: [() => monstruo(), 1, '#23503a'],
    puertos5: [() => timon(), 1, '#1f5670'],
    creado: () => [...mini(yunque(), 0, 10, 0.95), ...mini(martillo('oro'), 8, -16, 0.6, 0.8), ...chispa(-16, -12, 9), ...chispa(-5, -22, 6, 'oro')],
    epico5: [() => [...anilloJoya(), ...chispa(21, -25, 7), ...chispa(-22, -12, 5)], 1, '#5c1f2b'],
  }],
  ['#1f6a72', { // mapas e isla
    historia: [() => fogata(), 1, '#241f38'],
    historias: () => libros(),
    mapas: [() => sobreMapa(), 1, '#6b3d1f'],
    tortuga: () => [...tortuga(), ...mini(corazon(), 24, -23, 0.26)],
    estilo: [() => paleta(), 1, '#2a4672'],
    combinado: [() => casco(), 1, '#4a2f5e'],
  }],
  ['#8a3f2a', { // amigos
    amigo1: [() => [...mini(peon('oro'), -14, 3, 0.95), ...mini(peon('azul'), 14, 3, 0.95), ...mini(corazon(), 0, -23, 0.28)], 1, '#1f5f5a'],
    amigo10: [() => [...[[-10, -16, 'azul'], [10, -16, 'verde'], [-20, 0, 'naranja'], [20, 0, 'violeta'], [0, -2, 'crema'], [-11, 15, 'rojo'], [11, 15, 'azul']].flatMap(([x, y, m]) => mini(peon(m), x, y, 0.55)), ...estrella('oro', 0, 26, 9)], 1, '#1f4a5c'],
    revancha: [() => [...pasar(espada('rojo'), 0, 0, 1, -0.7), ...pasar(espada('azul'), 0, 0, 1, 0.7)], 1, '#5c1f2b'],
    visita: [() => globo(), 1, '#2f6d99'],
    anfitrion: () => puerta(),
    invita1: [() => megafono(), 1, '#23506f'],
    invita10: () => [...espejo(pasar(ala('oro'), -19, -4, 0.62)), ...pasar(ala('oro'), -19, -4, 0.62), ...mini(sobre(), 0, 4, 0.74)],
    tribuna: [() => catalejo(), 1, '#2a4672'],
    publico: [() => telon([...cara('oro', -1.6, [-8, -24], [8, -24], [17, 24], [-17, 24]), ...mini(corona(), 0, 6, 0.44)]), 1, '#23503a'],
    caritas: () => globito(pasar(carita(), 0, -7, 0.6)),
    palabra: () => pergamino(),
  }],
  ['#2f2a3a', { // secretos
    nada: () => telarana(),
    casi: () => [...rota(corona()), ...barra('tinta', -2, -22, 2, -10, 0.01)],
    desastre: () => [...[[-17, -17, 'oro', 0.3], [8, -23, 'rojo', -0.4], [20, -4, 'verde', 0.5], [-4, 0, 'piedra', 0.2], [-22, 10, 'arcilla', -0.5], [12, 16, 'oro', -0.2], [-7, 23, 'rosa', 0.4]].flatMap(([x, y, m, g]) => pasar(cubo(m, 0, 0, 9), x, y, 1, g))],
    pobre: () => mano(),
    paloma: [() => paloma(), 1, '#2a4672'],
    nadie: () => rota(corazon()),
    pensador: () => reloj(),
    regreso: [() => salvavidas(), 1, '#1f5670'],
    pan: () => pan(),
    madrugada: [() => [...luna(), ...estrella('crema', 13, -5, 9), ...chispa(24, -21, 5), ...chispa(25, 14, 6)], 1, '#1f2448'],
  }],
];
export const DIBUJOS = {}, FONDOS = {};
for (const [fondo, uno] of GRUPOS) for (const [id, d] of Object.entries(uno)) { DIBUJOS[id] = Array.isArray(d) ? d : [d]; FONDOS[id] = fondo; }
