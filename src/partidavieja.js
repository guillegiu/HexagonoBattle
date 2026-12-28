// Vuelve a armar una partida terminada con lo que quedó guardado en el historial, lista para dibujarla.
import { crearPartida } from './juego/reglas.js';
import { armarTablero } from './juego/tablero.js';
import { RES, TERRENOS } from './juego/consts.js';

// d: { mapa, meta, jugadores }, con los jugadores en el orden de la mesa.
export function rearmar({ mapa: m, meta, jugadores }) {
  const tierra = Object.keys(TERRENOS), t = armarTablero(m.c.map(([q, r, k, num]) => ({ q, r, terreno: tierra[k], num: num || null })), m.p.map(([arista, k]) => ({ arista, tipo: RES[k] || null })));
  for (const [id, dueno, nivel] of m.e) t.vertices[id].edificio = { dueno, nivel };
  for (const [id, dueno] of m.a) t.aristas[id].dueno = dueno;
  const e = crearPartida({ humanos: jugadores.map((j, i) => ({ civ: j.civ, nombre: j.nombre, color: j.color, skins: m.s[i], puerto: !!m.t[i] })), bots: 0, opciones: { meta, logros: m.l } }), de = k => { const i = jugadores.findIndex(j => j.logros.includes(k)); return i < 0 ? null : i; };
  e.jugadores.forEach((p, i) => { const o = jugadores[i].obra || {}; p.esBot = !!jugadores[i].bot; p.exploradores = o.caballeros || 0; p.cartas = Array.from({ length: o.reliquias || 0 }, () => ({ tipo: 'monumento', turno: 0 })); });
  return Object.assign(e, t, { fase: 'fin', sorteo: null, vieja: true, barbaros: m.b, mapa: m.m ? { etapa: m.m } : null, final: { ...m.f, id: null }, ganador: jugadores.findIndex(j => j.gano), granRuta: de('ruta'), granEjercito: de('ejercito'), granPuerto: de('puerto') });
}
