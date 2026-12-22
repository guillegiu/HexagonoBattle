// Lo que comparten todos los héroes, guardias y terrazas.
import * as U from './humano.mjs'; import * as K from './comun.mjs';
import { union, espejo, esfera, elip, caja, cilY, corte, mueve, norm, cruz, base, paso, TAU } from './sdf.mjs';
const { p, CAB } = U, { sin, cos, abs, max, min, PI, sqrt, atan2 } = Math;
export const C = { ...CAB, ao: 0.25, error: 0.002 };
export const POSE = {
  baculo: U.agarre([0.245, 1.465, 0], [0.40, 1.2, -0.01], [0.33, 1.1, 0.25], [0.1, 1, 0.05], 1),
  lanza: U.agarre([0.245, 1.465, 0], [0.42, 1.24, 0.02], [0.43, 1.3, 0.3], [0, 1, 0], 1),
  senala: (() => { const y = norm([0.93, 0.12, 0.3]), z = norm(cruz([0, 1, 0], y)); return { H: [0.245, 1.465, 0], C: [0.46, 1.33, 0.06], M: [0.69, 1.41, 0.17], B: base(cruz(y, z), y, z) }; })(),
  cadera: (() => { const y = norm([-0.35, -0.35, 0.8]), z = norm(cruz([-0.85, -0.1, -0.4], y)); return { H: [0.245, 1.465, 0], C: [0.44, 1.21, -0.06], M: [0.3, 1.02, 0.13], B: base(cruz(y, z), y, z) }; })(),
};
export const heroe = ({ cara = {}, izq = U.ESCUDO, manoI = U.APOYA, der = U.DER, cejas = {}, brazo = {}, pies = 0.14, pier = {} } = {}) => { const f = U.cara(cara); return {
  c_cara: p(f, 0.0078, 22000, C), c_cejas: p(U.cejas(f, { gruesa: 1.1, ...cejas }), 0.006, 1800, C), d_piel: p(U.brazo(der, U.PUNO, brazo), 0.003, 15000), i_piel: p(U.brazo(izq, manoI, brazo), 0.003, 15000), b_piernas: p(U.piernas(pier), 0.006, 5000), b_botas: p(U.zapato({ alto: pies, ...pier }), 0.006, 2500) }; };
export const guardia = ({ cara = {}, brazo = {}, pies = 0.14, pier = {} } = {}) => { const f = U.cara(cara); return {
  gc_cara: p(f, 0.013, 6000, C), gc_cejas: p(U.cejas(f), 0.01, 500, C), gt_piel: p(U.asta2(brazo), 0.0042, 14000), gb_piernas: p(U.piernas(pier), 0.009, 1500), gb_botas: p(U.zapato({ alto: pies, ...pier }), 0.009, 900) }; };
export const terraza = () => ({ murete0: K.muretePieza(1), bloque: p(K.bloque(), 0.0085, 4000, { ao: 0.12, caja: [-0.4, -0.1, -0.4, 0.4, 0.8, 0.4], error: 0.002 }), losas: { f: K.losas(), caja: [-1.5, -0.05, -1.5, 1.5, 0.02, 1.5], h: 0.011, max: 20000, ao: 0.05, error: 0.001 } });
export const verde = () => ({ copa: K.q(K.copa(5), 0.045, 1200, 0.35), tronco: K.q(K.tronco(5), 0.028, 400, 0.2), arbusto: K.q(K.arbusto(), 0.05, 420, 0.2), miniPierna: K.miniPierna });
export const palma = () => ({ palmaT: K.q(K.palmaTronco(), 0.035, 500, 0.15), palmaH: K.q(K.palmaHojas(), 0.03, 2600, 0.25, [-2.4, 0, -2.4, 2.8, 5, 2.4], 0.012) });
// Mangas, brazales y guantes de los dos brazos: nombre -> piezas d_ e i_.
export const dos = (nombre, f, h, m, o, der = U.DER, izq = U.ESCUDO) => ({ ['d_' + nombre]: p(f(der, -1), h, m, o), ['i_' + nombre]: p(f(izq, 1), h, m, o) });
// Peto liso que sigue el torso entre dos alturas.
export const petoReg = (y0 = 1.0, y1 = 1.51, brazo = 0.2) => (x, y, z) => max(y0 - y, y - y1 + 0.09 * paso(0.13, 0.02, U.hyp(x, z)), abs(x) - brazo + max(0, 1.42 - y) * -0.25 + paso(1.34, 1.48, y) * 0.03);
// Collar ancho: anillos concéntricos sobre el pecho, de radio r0 a r1.
export const collar = (tor, r0, r1, e = 0.028, gr = 0.004) => (x, y, z) => { const r = U.hyp(x * 0.92, (1.575 - y) * 1.0 + (z < 0 ? 0.03 : 0)); return max(abs(tor(x, y, z) - e) - gr, r0 - r, r - r1, 1.3 - y); };
export const cuentas = (tor, r0, n, rad, e = 0.034, cae = 0) => { const fs = []; for (let i = 0; i < n; i++) { const a = -1.25 + 2.5 * i / (n - 1), x = sin(a) * r0, y = 1.575 - cos(a) * r0 * (1 + cae * cos(a)); let z = 0.3; for (let k = 0; k < 40; k++) z -= tor(x, y, z) - e; fs.push(esfera(x, y, z, rad)); } return union(...fs); };
export const pegado = (tor, x, y, e = 0.02) => { let z = 0.4; for (let k = 0; k < 40; k++) z -= tor(x, y, z) - e; return [x, y, z]; };
// Envoltura de cabeza en vueltas (turbante). Unidades de cabeza.
export const vueltas = l => union(...l.map(([cy, rx, rz, r, inc, f = 0, lad = 0]) => (x, y, z) => { const a = atan2(x, z), k = sqrt((x / rx) ** 2 + ((z + 0.07) / rz) ** 2), d = (k - 1) * min(rx, rz), yy = cy + cos(a) * inc + sin(a) * lad; return (U.hyp(d, (y - yy) * 0.75) - r * (1 + 0.1 * sin(a * 9 + f + y * 20))) * 0.7; }), { k: 0.02 });
// Techo de aleros curvos (planta w x l), con puntas levantadas.
export const techoCurvo = (w, l, y0, H, { alza = 0.16, e = 0.05, cumbre = 0.35 } = {}) => (x, y, z) => { const ax = abs(x), az = abs(z), t = max(ax / w, (az - l * cumbre) / (l * (1 - cumbre)), 0), q = max(0, min(ax / w, az / l)); if (t > 1.6) return max(ax - w, az - l); const h = y0 + H * max(0, 1 - t) ** 1.55 + alza * q ** 4 + 0.03 * (t > 0.96 ? 1 : 0); return max((abs(y - h + e) - e) * 0.62, ax - w, az - l); };
export { K, U };
