// Partidas completas entre bots, sin pantalla, para verificar que las reglas no se traban.
// Uso: npm run sim

import { crearPartida, sortear, tirarDados, terminarTurno, puntos, rutaMasLarga, totalRes, puertosDe, faltanDescartar } from '../src/juego/reglas.js';
import { botPreparar, botBarbaros, botActuar, botDescartar } from '../src/juego/bot.js';
import { CIVS, CARTAS, META, RES } from '../src/juego/consts.js';
import { SECUENCIA } from '../src/juego/tablero.js';

function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const civs = Object.keys(CIVS);
const MAZO = Object.values(CARTAS).reduce((s, c) => s + c.n, 0);
const jugadasPorTipo = {};
let pegados = 0;
let fallas = 0;
const turnos = [];
const victorias = {};
let cartasJugadas = 0, cartasCompradas = 0, conPuerto = 0, descartes = 0, ejercitos = 0;

for (let s = 1; s <= 60; s++) {
  const e = crearPartida({ civ: civs[s % civs.length], bots: 2 + (s % 2), rng: azar(s), todosBots: true });
  // Mapa: los números siguen el orden fijo recorriendo la espiral, el desierto no lleva y no hay 6 pegado a 8.
  const numeros = e.casillas.filter(c => c.terreno !== 'desierto').map(c => c.num);
  if (numeros.join() !== SECUENCIA.join() || e.casillas.some(c => c.terreno === 'desierto' && c.num !== null)) { fallas++; console.log(`semilla ${s}: números fuera del orden fijo`); }
  // Espiral continua: cada casilla toca a la anterior, y la 13 (primera del anillo interior) toca a la 12, la 1 y la 2.
  if (e.casillas.some((c, i) => i > 0 && !c.vecinas.includes(i - 1)) || ![11, 0, 1].every(i => e.casillas[12].vecinas.includes(i))) { fallas++; console.log(`semilla ${s}: el recorrido no es una espiral`); }
  const rojo = n => n === 6 || n === 8;
  if (e.casillas.some(c => rojo(c.num) && c.vecinas.some(v => rojo(e.casillas[v].num)))) pegados++;
  sortear(e);
  // Mazo: 25 cartas de evolución con las cantidades pedidas.
  const enMazo = {};
  for (const t of e.mazo) enMazo[t] = (enMazo[t] || 0) + 1;
  if (JSON.stringify(Object.entries(enMazo).sort()) !== JSON.stringify([['carreteras', 2], ['explorador', 14], ['invento', 2], ['monopolio', 2], ['monumento', 5]])) { fallas++; console.log(`semilla ${s}: mazo mal armado`, enMazo); }
  if (e.puertos.length !== 8) { fallas++; console.log(`semilla ${s}: ${e.puertos.length} puertos`); }
  for (const p of e.puertos) {
    if (e.aristas[p.arista].casillas.length !== 1) { fallas++; console.log(`semilla ${s}: puerto tierra adentro`); }
  }
  while (e.fase === 'preparacion') botPreparar(e);
  for (const p of e.jugadores) {
    const aldeas = e.vertices.filter(v => v.edificio && v.edificio.dueno === p.id).length;
    const caminos = e.aristas.filter(a => a.dueno === p.id).length;
    if (aldeas !== 2 || caminos !== 2) { fallas++; console.log(`semilla ${s}: preparación incompleta`); }
  }
  let guardia = 0;
  while (e.fase !== 'fin' && e.turno < 600) {
    tirarDados(e);
    // Con un 7 descarta primero quien tiró; los demás, antes o después de que se mueva la amenaza.
    const descartan = pids => {
      for (const pid of pids) {
        const antes = totalRes(e.jugadores[pid]), n = e.descartes[pid];
        if (!botDescartar(e, pid) || totalRes(e.jugadores[pid]) !== antes - n) { fallas++; console.log(`semilla ${s}: descarte mal hecho`); }
        descartes++;
      }
    };
    if (e.fase === 'descartar') descartan([e.actual]);
    if (e.fase === 'barbaros') {
      const otros = faltanDescartar(e);
      if (s % 2) descartan(otros);
      botBarbaros(e);
      if (!(s % 2) && otros.length) { if (e.fase !== 'descartar') { fallas++; console.log(`semilla ${s}: no esperó a los que faltaban descartar`); } descartan(otros); }
    }
    if (e.fase !== 'principal') { fallas++; console.log(`semilla ${s}: fase inesperada ${e.fase}`); break; }
    let acciones = 0;
    while (botActuar(e)) { if (++acciones > 60) { fallas++; console.log(`semilla ${s}: bucle de acciones`); break; } }
    if (e.fase === 'fin') break;
    for (const p of e.jugadores) {
      if (Object.values(p.res).some(n => n < 0)) { fallas++; console.log(`semilla ${s}: recursos negativos`); }
    }
    terminarTurno(e);
    if (++guardia > 5000) break;
  }
  if (e.fase !== 'fin') {
    fallas++;
    console.log(`semilla ${s}: sin ganador en ${e.turno} turnos`, e.jugadores.map(p => `${p.civ}=${puntos(e, p.id)} (${totalRes(p)} cartas, ruta ${rutaMasLarga(e, p.id)})`).join(' '));
  } else {
    const g = e.jugadores[e.ganador];
    if (puntos(e, g.id) < META) { fallas++; console.log(`semilla ${s}: ganador sin puntos`); }
    victorias[g.civ] = (victorias[g.civ] || 0) + 1;
    cartasJugadas += e.jugadores.reduce((n, p) => n + p.jugadas, 0);
    cartasCompradas += MAZO - e.mazo.length;
    for (const p of e.jugadores) for (const [t, n] of Object.entries(p.usadas)) jugadasPorTipo[t] = (jugadasPorTipo[t] || 0) + n;
    if (e.granEjercito !== null) ejercitos++;
    conPuerto +=e.jugadores.filter(p => puertosDe(e, p.id).size > 0).length;
    turnos.push(Math.round(e.turno / e.jugadores.length));
  }
}

turnos.sort((a, b) => a - b);
console.log('partidas terminadas:', turnos.length, '| rondas (min/mediana/max):', turnos[0], turnos[turnos.length >> 1], turnos[turnos.length - 1]);
console.log('victorias por civilización:', victorias);
console.log('cartas compradas / jugadas:', cartasCompradas, '/', cartasJugadas, '| jugadores con puerto:', conPuerto, '| descartes:', descartes, '| partidas con Gran Ejército:', ejercitos);
console.log('cartas jugadas por tipo:', jugadasPorTipo);
console.log('mapas con un 6 pegado a un 8 (pasa con la espiral continua, según dónde caiga el desierto):', pegados, 'de 60');
console.log(fallas ? `FALLAS: ${fallas}` : 'OK');
process.exit(fallas ? 1 : 0);
