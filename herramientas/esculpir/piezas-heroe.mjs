import * as H from './heroe.mjs';
import { union } from './sdf.mjs';
const cab = [-0.55, -0.7, -0.72, 0.55, 0.95, 0.56];
const craneo = H.craneo(), casco = H.casco(), mand = H.mandibula(), dA = H.dientes(true), dB = H.dientes(false);
const cabeza = union(craneo, casco, mand, dA, dB);
const col = H.columna(), cos = H.costillas(), est = H.esternon(), pel = H.pelvis();
const torso = union(col, cos, est), hombro = H.hombrera();
const cad = union(pel, H.cinturon(), H.faldares());
const pieza = (f, caja, h, max, entorno, ao = 0.06, error) => ({ f, caja, h, max, entorno: entorno || f, ao, error });
export const PIEZAS = {
  craneo: pieza(craneo, [-0.45, -0.45, -0.62, 0.45, 0.65, 0.5], 0.0095, 26000, cabeza, 0.3, 0.003),
  dientesA: pieza(dA, [-0.2, -0.42, 0.1, 0.2, -0.27, 0.45], 0.005, 5000, cabeza, 0.1, 0.002),
  dientesB: pieza(dB, [-0.2, -0.52, 0.1, 0.2, -0.38, 0.45], 0.005, 4000, cabeza, 0.1, 0.002),
  mandibula: pieza(mand, [-0.36, -0.64, -0.12, 0.36, -0.05, 0.44], 0.0085, 8000, cabeza, 0.2, 0.003),
  casco: pieza(casco, cab, 0.0095, 26000, casco, 0.22, 0.003),
  remaches: pieza(H.remaches(), cab, 0.007, 4000, null, 0.05, 0.003),
  pinchosCasco: pieza(H.pinchosCasco(), [-0.7, 0.1, -0.7, 0.7, 0.95, 0.5], 0.009, 4000, null, 0.05, 0.003),
  columna: pieza(col, [-0.08, 0.97, -0.17, 0.08, 1.67, 0.03], 0.0026, 16000, torso),
  costillas: pieza(cos, [-0.2, 1.05, -0.16, 0.2, 1.52, 0.16], 0.0027, 34000, torso, 0.08),
  esternon: pieza(est, [-0.25, 1.2, -0.15, 0.25, 1.53, 0.15], 0.0027, 12000, torso),
  pelvis: pieza(pel, [-0.22, 0.86, -0.16, 0.22, 1.12, 0.16], 0.0034, 9000, cad, 0.1),
  pierna: pieza(H.pierna(), [-0.24, 0.02, -0.06, 0.24, 1.0, 0.12], 0.0036, 9000, union(H.pierna(), H.faldares())),
  hombrera: pieza(hombro, [0.05, 1.28, -0.16, 0.42, 1.64, 0.18], 0.0025, 24000, null, 0.08),
  pinchosHombro: pieza(H.pinchosHombro(), [0.18, 1.42, -0.14, 0.52, 1.74, 0.08], 0.0024, 5000, union(H.pinchosHombro(), hombro)),
  remachesHombro: pieza(H.remachesHombro(), [0.2, 1.4, -0.15, 0.4, 1.5, 0.15], 0.0016, 2500),
  cinturon: pieza(H.cinturon(), [-0.22, 0.8, -0.18, 0.22, 1.08, 0.2], 0.0027, 9000, cad),
  hebilla: pieza(H.hebilla(), [-0.18, 0.9, 0.08, 0.12, 1.03, 0.2], 0.0018, 4000, null, 0.03),
  faldares: pieza(H.faldares(), [-0.28, 0.08, -0.06, 0.28, 1.04, 0.22], 0.0027, 24000, cad),
  brazoDer: pieza(H.brazoDer(), [-0.46, 0.8, -0.12, -0.18, 1.52, 0.32], 0.0022, 24000, union(H.brazoDer(), H.brazalDer())),
  brazoIzq: pieza(H.brazoIzq(), [0.18, 0.9, -0.08, 0.6, 1.52, 0.44], 0.0022, 24000, union(H.brazoIzq(), H.brazalIzq())),
  brazalDer: pieza(H.brazalDer(), [-0.5, 0.92, -0.18, -0.24, 1.3, 0.2], 0.0025, 9000),
  brazalIzq: pieza(H.brazalIzq(), [0.3, 1.0, -0.14, 0.54, 1.3, 0.28], 0.0025, 9000),
  hoja: pieza(H.hoja(), [0.05, -0.05, -0.02, 1.02, 0.05, 0.02], 0.0019, 9000, null, 0.02, 0.0006),
  empunadura: pieza(H.empunadura(), [-0.18, -0.15, -0.06, 0.15, 0.15, 0.06], 0.0022, 8000, null, 0.03),
  mango: pieza(H.mango(), [-0.12, -0.03, -0.03, 0.08, 0.03, 0.03], 0.0013, 5000, null, 0.01, 0.0005),
  tabla: pieza(H.tabla(), [-0.29, -0.52, -0.12, 0.29, 0.53, 0.04], 0.0033, 14000, union(H.tabla(), H.aro(), H.huesosEscudo(), H.plato()), 0.07),
  aro: pieza(H.aro(), [-0.29, -0.52, -0.12, 0.29, 0.53, 0.06], 0.0034, 12000, union(H.tabla(), H.aro()), 0.05),
  huesosEscudo: pieza(H.huesosEscudo(), [-0.26, -0.48, -0.08, 0.26, 0.48, 0.07], 0.0028, 14000, union(H.tabla(), H.huesosEscudo()), 0.05),
  plato: pieza(H.plato(), [-0.12, -0.17, 0.01, 0.12, 0.15, 0.06], 0.0024, 5000, null, 0.04),
  remachesEscudo: pieza(H.remachesEscudo(), [-0.26, -0.5, -0.06, 0.26, 0.52, 0.06], 0.0022, 4000),
  bufanda: pieza(H.bufanda(), [-0.21, 1.2, -0.2, 0.21, 1.6, 0.22], 0.003, 18000, union(H.bufanda(), torso)),
  capucha: pieza(H.capucha(), [-0.75, -1.05, -0.95, 0.75, 0.78, 0.6], 0.014, 14000, null, 0.3, 0.004),
  medalla: pieza(H.medalla(), [-0.045, -0.045, -0.015, 0.045, 0.045, 0.015], 0.0016, 2500, null, 0.02),
};
