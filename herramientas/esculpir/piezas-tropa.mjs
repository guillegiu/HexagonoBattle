// Soldados: las mismas formas del caballero con menos triángulos, y un esqueleto mínimo para las filas lejanas.
import * as H from './heroe.mjs'; import { PIEZAS as P } from './piezas-heroe.mjs';
import { union, infla, mueve, caps, contorno } from './sdf.mjs';
const menos = (n, k, h = 1.7) => ({ ...P[n], h: P[n].h * h, max: Math.round(P[n].max * k), error: 0.01 });
const o = {}; for (const n of ['craneo', 'dientesA', 'dientesB', 'mandibula', 'casco', 'remaches', 'pinchosCasco', 'columna', 'costillas', 'esternon', 'pelvis', 'pierna', 'hombrera', 'cinturon', 'faldares', 'bufanda']) o[n] = menos(n, ['remaches', 'dientesA', 'dientesB'].includes(n) ? 0.3 : 0.16, ['remaches', 'dientesA', 'dientesB'].includes(n) ? 1.3 : 1.7);
o.capucha = { ...P.capucha, max: 9000 };
const br = H.brazosAsta(), bz = H.brazalesAsta();
o.brazosAsta = { f: br, caja: [-0.52, 0.95, -0.1, 0.4, 1.7, 0.45], h: 0.0036, max: 12000, entorno: union(br, bz), ao: 0.06, error: 0.004 };
o.brazalesAsta = { f: bz, caja: [-0.52, 0.95, -0.14, 0.42, 1.7, 0.42], h: 0.0036, max: 5000, entorno: bz, ao: 0.06, error: 0.004 };
const lanza = union(caps([-0.2, 0.05, 0.27], [-0.2, 2.15, 0.27], 0.017), caps([-0.2, 2.15, 0.27], [-0.2, 2.42, 0.27], 0.035, 0.003));
const cr = mueve(union(H.craneo(), H.mandibula()), [0, 1.69, 0.015], [0, 0, 0], 0.235);
const mini = infla(union(cr, H.columna(), H.costillas(), H.pelvis(), H.brazosAsta(), lanza), 0.007), min2 = infla(union(mueve(H.capucha(), [0, 1.69, 0.015], [0, 0, 0], 0.235), cr, caps([0, 1.35, 0], [0, 0.55, -0.02], 0.13, 0.2), H.brazosAsta(), lanza), 0.007);
o.miniHueso = { f: mini, caja: [-0.55, 0.0, -0.25, 0.45, 2.5, 0.5], h: 0.0125, max: 2600, entorno: mini, ao: 0.12, error: 0.03 };
o.miniTunica = { f: min2, caja: [-0.55, 0.0, -0.3, 0.45, 2.5, 0.5], h: 0.0125, max: 1800, entorno: min2, ao: 0.12, error: 0.03 };
const pi = union(caps([0.1, 0.93, 0], [0.1, 0.5, 0.03], 0.036), caps([0.1, 0.5, 0.03], [0.1, 0.06, -0.02], 0.032, 0.026), caps([0.1, 0.04, -0.03], [0.1, 0.03, 0.12], 0.032, 0.022), { k: 0.02 });
o.miniPierna = { f: pi, caja: [0.02, -0.02, -0.1, 0.18, 1.0, 0.18], h: 0.012, max: 220, entorno: pi, ao: 0.1, error: 0.03 };
export const PIEZAS = o;
