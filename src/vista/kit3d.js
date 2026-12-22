// Materiales y armados que comparten las escenas esculpidas.
import * as THREE from 'three';
import { matHorneado as H } from './horneado.js';
import { malla, grupo, palo, travesano, estandarte, figura, piso, borde } from './motor3d.js';
export const CAB = 0.235, DOS = { side: THREE.DoubleSide };
export const metal = (c, o) => H('metal', { tinte: c, ...o }), tela = (c, o) => H('pano', { tinte: c, ...DOS, ...o }), piedra = (c, o) => H('piedra', { tinte: c, ...o }), pelo = (c, o) => H('pelo', { tinte: c, escala: CAB, ...o }), cuero = (c = 0xb08a72, o) => H('cuero', { color: c, ...DOS, ...o });
export const filo = (c, o) => H('metal', { tinte: c, aj: [0, 1, 0, 0], relieve: 0.35, ...o });
export const cabeza = (tinte, aj = [0.8, 0, 0.3, 1]) => H('piel', { tinte, escala: CAB, aj: [aj[0], aj[1], aj[2], 1] });
export const madera = () => H('corteza', { sinDatos: true, escala: 2, color: 0xffc890 });
export const TERRAZA = [[-3.6, -13], [-1.05, -1.6], [0.56, -0.5], [1.3, 0.62], [2.15, 2.3]];
export function terraza(cerca, G, color, suelo = color, V = TERRAZA) { const m = piedra(color, { grano: 6 }); piso(cerca, G.losas, piedra(suelo, { grano: 5 }), V); borde(cerca, V, G.murete0, m, 1.64, G.bloque, m, 0.24, [0.2, -0.7, -0.95]); }
// Asta con travesaño, puntas y paño. remate: malla que va arriba.
export function pendon(k, padre, { alto = 2.72, asta, punta, w = 0.38, l = 0.98, color, dibujo, remate, sr = 1, semilla }) {
  palo(padre, asta, alto); travesano(padre, asta, alto - 0.1, w * 2 + 0.16); for (const s of [-1, 1]) { const f = malla(padre, new THREE.ConeGeometry(0.034, 0.12, 5), punta); f.rotation.z = -s * Math.PI / 2; f.position.set(s * (w + 0.14), alto - 0.1, 0.02); }
  if (remate) { const q = malla(padre, ...remate); q.position.set(0, alto - 0.02, 0.02); q.scale.setScalar(sr); } else { const q = malla(padre, new THREE.ConeGeometry(0.04, 0.24, 5), punta); q.position.y = alto + 0.1; }
  estandarte(k, padre, { alto: alto - 0.11, w, l, color, dibujo, semilla });
}
// Guardias con lanza: lista [x, y, z, giro]. arma(q): pone el arma en el puño.
export function guardias(k, G, m, cerca, lista, arma, o = {}) { return lista.map(([x, y, z, giro], i) => { const s = figura(k, G, m, cerca, { pref: 'g', x, y, z, giro, fase: i + 2, iris: '#3a2414', ...o }); arma(grupo(s.h, -0.2, 0, 0.27), i, s); return s; }); }
export const lanza = (q, asta, hoja, alto = 2.25) => { palo(q, asta, alto); const c = malla(q, new THREE.ConeGeometry(0.036, 0.3, 4), hoja); c.position.y = alto + 0.13; c.scale.z = 0.35; };
export const pendones = (k, W, lista, mat, o) => { for (const [x, z, alto = 2.4] of lista) { const q = grupo(W.lejos, x, W.altura(x, z), z); palo(q, mat, alto, 0.025); travesano(q, mat, alto - 0.1, 0.6); estandarte(k, q, { w: 0.25, l: 0.75, alto: alto - 0.12, semilla: x, ...o }); } };
export { H };
