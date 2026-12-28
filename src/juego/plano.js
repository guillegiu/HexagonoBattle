// El tablero de una partida terminada, en poco espacio: se guarda con el resultado para poder verlo después desde el historial.
// c: casillas [q, r, terreno, número]. p: puertos [arista, material]. e: edificios [vértice, jugador, nivel]. a: caminos [arista, jugador].
// b: casilla de la amenaza. m: hasta dónde llegó la historia del mapa. l: qué logros valían. f: la jugada que ganó. s: skins del tablero de cada uno. t: quién tenía puerto propio.
import { LOGROS, N_PUERTOS, RES, TERRENOS, opcionesDe, skinsDe } from './consts.js';

const TIERRA = Object.keys(TERRENOS), CASILLAS = 19, VERTICES = 54, ARISTAS = 72;
const deTablero = s => { const k = skinsDe(s); return k && skinsDe({ hex: k.hex, bandidos: k.bandidos, mar: k.mar, ficha: k.ficha }); };
// Solo lo que se ve desde la mesa.
const cortas = s => { const k = deTablero(s); return k && Object.fromEntries(['hex', 'bandidos', 'mar', 'ficha'].filter(q => k[q]).map(q => [q, k[q]])); };

export const planoDe = e => ({
  c: e.casillas.map(c => [c.q, c.r, TIERRA.indexOf(c.terreno), c.num || 0]),
  p: e.puertos.map(p => [p.arista, RES.indexOf(p.tipo)]),
  e: e.vertices.filter(v => v.edificio).map(v => [v.id, v.edificio.dueno, v.edificio.nivel]),
  a: e.aristas.filter(a => a.dueno !== null).map(a => [a.id, a.dueno]),
  b: e.barbaros, m: e.mapa ? e.mapa.etapa : 0, l: opcionesDe(e.op).logros, f: { tipo: (e.final || {}).tipo || null, carta: (e.final || {}).carta || null, logro: (e.final || {}).logro || null },
  s: e.jugadores.map(p => cortas(p.skins)), t: e.jugadores.map(p => +!!p.puerto),
});

// Revisa lo que llegó de un navegador, para n jugadores. Devuelve el plano limpio, o null si algo no cierra.
export function limpiarPlano(d, n) {
  const ent = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, lista = (l, max, bien) => Array.isArray(l) && l.length <= max && l.every(x => Array.isArray(x) && bien(x)), unicos = (l, k) => new Set(l.map(k)).size === l.length;
  if (!d || typeof d !== 'object') return null;
  if (!lista(d.c, CASILLAS, x => ent(x[0], -2, 2) && ent(x[1], -2, 2) && Math.abs(x[0] + x[1]) <= 2 && ent(x[2], 0, TIERRA.length - 1) && (x[3] === 0 || ent(x[3], 2, 12))) || d.c.length !== CASILLAS || !unicos(d.c, x => `${x[0]},${x[1]}`)) return null;
  if (!lista(d.p, N_PUERTOS, x => ent(x[0], 0, ARISTAS - 1) && ent(x[1], -1, RES.length - 1)) || !unicos(d.p, x => x[0])) return null;
  if (!lista(d.e, VERTICES, x => ent(x[0], 0, VERTICES - 1) && ent(x[1], 0, n - 1) && ent(x[2], 1, 2)) || !unicos(d.e, x => x[0])) return null;
  if (!lista(d.a, ARISTAS, x => ent(x[0], 0, ARISTAS - 1) && ent(x[1], 0, n - 1)) || !unicos(d.a, x => x[0])) return null;
  if (!ent(d.b, 0, CASILLAS - 1)) return null;
  const f = d.f || {}, de = (l, i) => (Array.isArray(l) ? l[i] : null), cada = fn => Array.from({ length: n }, (_, i) => fn(i));
  return {
    c: d.c.map(x => x.slice(0, 4)), p: d.p.map(x => x.slice(0, 2)), e: d.e.map(x => x.slice(0, 3)), a: d.a.map(x => x.slice(0, 2)), b: d.b, m: ent(d.m, 0, 4) ? d.m : 0, l: opcionesDe({ logros: d.l }).logros,
    f: { tipo: ['aldea', 'ciudad', 'camino'].includes(f.tipo) ? f.tipo : null, carta: f.carta === 'monumento' ? f.carta : null, logro: LOGROS.includes(f.logro) ? f.logro : null },
    s: cada(i => cortas(de(d.s, i))), t: cada(i => +!!de(d.t, i)),
  };
}
