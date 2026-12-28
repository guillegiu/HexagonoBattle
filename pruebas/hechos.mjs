// Prueba lo que las reglas anotan de cada jugador durante la partida (src/juego/hechos.js), con jugadas armadas y con partidas completas entre bots.
// Uso: node pruebas/hechos.mjs
import * as R from '../src/juego/reglas.js';
import { avisarLogros, hechosFinales, logrosAhora } from '../src/juego/hechos.js';
import { limpiarPlano, planoDe } from '../src/juego/plano.js';
import { rearmar } from '../src/partidavieja.js';
import { HECHOS, logroDe } from '../src/juego/logroscuenta.js';
import { CARITAS, TERRENOS } from '../src/juego/consts.js';
import { botPreparar, botBarbaros, botActuar, botDescartar } from '../src/juego/bot.js';

let mal = 0; const ok = (n, si, x = '') => { if (!si) mal++; console.log(si ? 'bien' : 'MAL ', n, si ? '' : JSON.stringify(x).slice(0, 300)); };
const azar = s => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const TODO = { madera: 0, arcilla: 0, grano: 0, carne: 0, piedra: 0 }, mano = (e, i, x = {}) => { e.jugadores[i].res = { ...TODO, ...x }; };
// Una partida en el turno del jugador 0, con el mapa vacío.
function mesa(s = 1) {
  const e = R.crearPartida({ civ: 'egipto', bots: 3, rng: azar(s), todosBots: true }); R.sortear(e); while (e.fase === 'preparacion') botPreparar(e);
  for (const v of e.vertices) v.edificio = null; for (const a of e.aristas) a.dueno = null;
  for (const p of e.jugadores) mano(e, p.id);
  e.hechos.de = e.jugadores.map(() => ({ van: 1 })); Object.assign(e, { actual: 0, fase: 'principal' });
  return e;
}
const poner = (e, v, dueno, nivel = 1) => { e.vertices[v].edificio = { dueno, nivel }; };
const dados = (e, a, b) => { const l = [(a - 0.5) / 6, (b - 0.5) / 6], r = e.rng; e.fase = 'tirar'; e.rng = () => l.shift(); const x = R.tirarDados(e); e.rng = r; return x; };
const h = (e, i = 0) => e.hechos.de[i];

// Caminos y rodeos
{ const e = mesa(), c = e.casillas.find(x => x.vecinas.length === 6), borde = c2 => e.aristas.filter(a => a.casillas.includes(c2.id));
  const vuelta = cual => { let quedan = borde(cual).filter(a => a.dueno === null); while (quedan.length) { const a = quedan.find(x => R.construir(e, 0, 'camino', x.id)); if (!a) return false; quedan = quedan.filter(x => x !== a); } return true; };
  poner(e, c.vertices[0], 0); mano(e, 0, { madera: 20, arcilla: 20 });
  ok('5 caminos no rodean', (() => { for (let i = 0; i < 5; i++) { const a = borde(c).find(x => x.dueno === null && R.puedeCamino ? R.puedeCamino(e, 0, x.id) : x.dueno === null); if (a) R.construir(e, 0, 'camino', a.id); } return !h(e).cercos; })(), h(e));
  ok('rodea un hexágono', vuelta(c) && h(e).cercos === 1 && h(e).ruta === 6, h(e));
  ok('y después otro', vuelta(e.casillas[c.vecinas[0]]) && h(e).cercos === 2 && h(e).ruta >= 10, h(e)); }
// Pueblos
{ const e = mesa(), v = e.vertices.find(x => { const n = x.casillas.map(c => e.casillas[c].num); return n.includes(6) && n.includes(8); });
  if (v) { e.aristas[v.aristas[0]].dueno = 0; mano(e, 0, { madera: 1, arcilla: 1, grano: 1, carne: 1 }); ok('esquina de oro', R.construir(e, 0, 'aldea', v.id) && h(e).oro === 1 && h(e).pueblos === 1, h(e)); } else console.log('(sin 6 junto a 8 en este mapa)'); }
{ const e = mesa(), d = e.casillas.find(c => c.terreno === 'desierto'), p = e.puertos[0];
  for (const [n, id] of [['junto al desierto', d.vertices[0]], ['en un puerto', p.a]]) { e.aristas[e.vertices[id].aristas[0]].dueno = 0; mano(e, 0, { madera: 1, arcilla: 1, grano: 1, carne: 1 }); ok(`pueblo ${n}`, R.construir(e, 0, 'aldea', id), n); }
  ok('se anotan desierto y puerto', h(e).arena === 1 && h(e).puertos === 1 && h(e).pueblos === 2, h(e)); }
{ const e = mesa(), c = e.casillas.find(x => x.vecinas.length === 6); poner(e, c.vertices[0], 0); poner(e, c.vertices[2], 0); e.aristas[e.vertices[c.vertices[4]].aristas[0]].dueno = 0; mano(e, 0, { madera: 1, arcilla: 1, grano: 1, carne: 1 });
  ok('tres alrededor del mismo hexágono', R.construir(e, 0, 'aldea', c.vertices[4]) && h(e).juntos === 3, h(e)); }
// Dados
{ const e = mesa(); dados(e, 1, 1); ok('dobles y un 2', h(e).dobles === 1 && h(e).dos === 1 && !h(e).doce, h(e)); dados(e, 6, 6); ok('un 12', h(e).doce === 1 && h(e).dobles === 2, h(e)); }
{ const e = mesa(); dados(e, 2, 3); dados(e, 1, 4); ok('dos iguales no alcanzan', !h(e).repite); e.actual = 1; dados(e, 6, 3); e.actual = 0; dados(e, 4, 1); ok('tres totales iguales en tiradas propias', h(e).repite === 1 && !h(e).sietes && !h(e, 1).repite, h(e)); }
{ const e = mesa(); mano(e, 1, { madera: 7 }); mano(e, 2, { madera: 6 }); for (let i = 0; i < 3; i++) dados(e, 3, 4); ok('tres 7 seguidos', h(e).sietes === 1 && h(e).repite === 1); ok('siete justos', h(e, 1).justo === 1 && !h(e, 2).justo); }
{ const e = mesa(), c = e.casillas.find(x => x.num === 12); e.barbaros = null; for (const i of [0, 2, 4]) poner(e, c.vertices[i], 1, 2); dados(e, 6, 6); ok('cosecha de 6 con un 12', h(e, 1).cosecha === 6 && h(e, 1).cobradoce === 1 && h(e, 1).mano === 6 && !h(e).cosecha, h(e, 1)); dados(e, 6, 6); ok('dos veces con el 12', h(e, 1).cobradoce === 2); }
// Amenaza y robo
{ const e = mesa(), c = e.casillas.find(x => [6, 8].includes(x.num)); poner(e, c.vertices[0], 1); poner(e, c.vertices[3], 2); mano(e, 1, { madera: 1 }); e.fase = 'barbaros'; e.barbaros = e.casillas.find(x => x.terreno === 'desierto').id;
  R.moverBarbaros(e, 0, c.id); if (e.fase === 'robar') R.robar(e, 0, 1);
  ok('bloquea a dos en un 6 u 8 y roba', h(e).bloqueo === 1 && h(e).robos === 1 && h(e, 1).robado === 1 && !h(e).paloma, h(e)); ok('a mano limpia: solo quien no tenía nada', h(e, 2).pobre === 1 && !h(e, 1).pobre, [h(e, 1), h(e, 2)]);
  const vacia = e.casillas.find(x => x.id !== e.barbaros && !x.vertices.some(v => e.vertices[v].edificio)); e.fase = 'barbaros'; R.moverBarbaros(e, 0, vacia.id); ok('paloma de la paz', h(e).paloma === 1, h(e)); }
{ const e = mesa(); mano(e, 0, { madera: 16 }); dados(e, 3, 4); R.descartar(e, 0, { ...TODO, madera: 8 }); ok('descarta 8', h(e).descarte === 8, [h(e), e.fase]); }
// Intercambios
{ const e = mesa(); mano(e, 0, { madera: 5 }); mano(e, 1, { grano: 3 }); mano(e, 2, { grano: 1 }); mano(e, 3, { grano: 1 });
  R.proponer(e, 0, { madera: 1 }, { grano: 3 }); R.responderOferta(e, 1, true); R.cerrarOferta(e, 0, 1); ok('negocio redondo', h(e).negocio === 1 && h(e).tratos === 1 && h(e, 1).tratos === 1 && !h(e, 1).negocio && !h(e).todos, h(e));
  for (const o of [2, 3]) { R.proponer(e, 0, { madera: 1 }, { grano: 1 }); R.responderOferta(e, o, true); R.cerrarOferta(e, 0, o); } ok('comerció con todos', h(e).todos === 1 && h(e).tratos === 3 && !h(e, 1).todos, h(e)); }
{ const e = mesa(); mano(e, 0, { madera: 3 }); for (const i of [1, 2, 3]) mano(e, i, { grano: 2 });
  R.proponer(e, 0, { madera: 1 }, { grano: 1 }); for (const i of [1, 2, 3]) R.responderOferta(e, i, false); ok('oferta rechazada por todos', h(e).rechazos === 1, h(e)); R.cancelarOferta(e, 0);
  R.proponer(e, 0, { madera: 1 }, { grano: 1 }); R.contraofertar(e, 1, { madera: 2 }, { grano: 1 }); R.cerrarOferta(e, 0, 1); ok('contraoferta aceptada', h(e, 1).contras === 1 && !h(e).contras, [h(e, 1), e.oferta]); }
{ const e = mesa(), p = e.puertos.find(x => x.tipo); poner(e, p.a, 0); mano(e, 0, { [p.tipo]: 2 }); const otro = Object.keys(TODO).find(r => r !== p.tipo); ok('banco con puerto de 2 a 1', R.cambioBanco(e, 0, { [p.tipo]: 2 }, { [otro]: 1 }) && h(e).dosporuno === 1, h(e)); mano(e, 0, { [otro]: 4 }); R.cambioBanco(e, 0, { [otro]: 4 }, { [p.tipo]: 1 }); ok('4 a 1 no cuenta', h(e).dosporuno === 1, h(e)); }
{ const e = mesa(); mano(e, 0, { piedra: 1, carne: 1, grano: 8 }); const antes = JSON.stringify(h(e)); R.comprarCarta(e, 0); ok('compra un tesoro y queda solo con trigo', h(e).tesoros === 1 && h(e).pan === 1 && !antes.includes('pan'), h(e)); }
{ const e = mesa(); const carta = tipo => { e.jugadores[0].cartas = [{ tipo, turno: -5 }]; e.cartaJugada = false; }; carta('monopolio'); ok('monopolio de nada', R.jugarCarta(e, 0, 'monopolio', 'piedra') && h(e).nada === 1, h(e));
  for (const i of [1, 2, 3]) mano(e, i, { piedra: 3 }); const f = mesa(); for (const i of [1, 2, 3]) mano(f, i, { piedra: 3 }); f.jugadores[0].cartas = [{ tipo: 'monopolio', turno: -5 }]; R.jugarCarta(f, 0, 'monopolio', 'piedra'); ok('monopolio de 9', h(f).monopolio === 9 && !h(f).nada, h(f)); }
{ for (const [tipo, gana] of [['monumento', 1], ['explorador', 0]]) { const e = mesa(); e.vertices.filter(v => !v.vecinos.some(n => n < v.id)).slice(0, 4).forEach(v => poner(e, v.id, 0, 2)); e.jugadores[0].cartas = [{ tipo: 'monumento', turno: -5 }]; mano(e, 0, { piedra: 1, carne: 1, grano: 1 }); e.mazo.push(tipo);
  const antes = R.puntos(e, 0); R.comprarCarta(e, 0); ok(`con ${antes} puntos compra ${tipo}`, antes === 9 && (e.fase === 'fin') === !!gana && (h(e).reliquia || 0) === gana, [antes, e.fase, h(e)]); } }
// Lo que se sabe al final
{ const e = mesa(), p = e.jugadores[0]; p.skins = { hex: Object.fromEntries(Object.keys(TERRENOS).map(t => [t, 'x'])), dado: 'egiptograbado', ...Object.fromEntries(Object.keys(CARITAS).slice(0, 3).map(k => [k, 'egipto'])) }; p.puerto = true;
  ok('todo de un imperio, pero sin puerto', hechosFinales(e)[0].estilo === 1 && !hechosFinales(e)[0].combinado); poner(e, e.puertos[0].a, 0); ok('de pies a cabeza', hechosFinales(e)[0].combinado === 1 && !hechosFinales(e)[1].combinado); }
{ const e = mesa(); delete e.hechos; const c = e.casillas[0]; dados(e, 6, 6); e.fase = 'barbaros'; R.moverBarbaros(e, 0, e.barbaros === c.id ? 1 : 0); ok('una partida de antes sigue sin problema', hechosFinales(e) === null); }

// Los avisos en plena partida.
{ const e = mesa(); ok('al empezar no hay ninguno', !logrosAhora(e, 0).length, logrosAhora(e, 0)); dados(e, 1, 1); dados(e, 6, 6); const l = logrosAhora(e, 0); ok('dobles y de punta a punta, apenas pasan', l.includes('doble') && l.includes('docedos') && !logrosAhora(e, 1).includes('doble'), l);
  ok('solo avisa lo que cumplió', !avisarLogros(e, 0, ['ruta10', 'gana100']) && !avisarLogros(e, 0, 'doble') && !avisarLogros(e, 1, ['doble']) && !e.nLogro);
  ok('una vez por partida', avisarLogros(e, 0, ['doble', 'ruta10']) && e.avisosLogro[0].ids.join() === 'doble' && !avisarLogros(e, 0, ['doble']) && avisarLogros(e, 0, ['docedos']) && e.nLogro === 2 && e.logrados[0].join() === 'doble,docedos', e.logrados);
  poner(e, 0, 0, 2); e.jugadores[0].exploradores = 5; e.mapa = { etapa: 4, turno: 0 }; const f = logrosAhora(e, 0); ok('ciudad, 5 caballeros e historia del mapa', ['fundador', 'cinco5', 'historia'].every(x => f.includes(x)) && !f.includes('tortuga') && f.every(x => logroDe(x)), f);
  delete e.hechos; ok('una partida de antes no avisa nada', !logrosAhora(e, 0).length); }

// El mapa que queda en el historial.
let mapas = 0, malos = 0, pesoMapa = 0;

// Partidas completas: nada se pasa de lo que acepta el servidor y las cuentas cierran.
const vistos = {}; let raras = [], peso = 0;
for (let s = 1; s <= 80; s++) {
  let e = R.crearPartida({ civ: 'egipto', bots: 3, rng: azar(s), todosBots: true }); R.sortear(e); while (e.fase === 'preparacion') botPreparar(e);
  for (let n = 0; e.fase !== 'fin' && n < 900; n++) {
    R.tirarDados(e); if (e.fase === 'descartar') botDescartar(e, e.actual); if (e.fase === 'barbaros') { botBarbaros(e); for (const p of R.faltanDescartar(e)) botDescartar(e, p); }
    for (let k = 0; k < 60 && botActuar(e); k++); if (e.fase === 'fin') break; R.terminarTurno(e);
    // Como al reconectarse: el estado va y vuelve en JSON.
    if (n === 20) { const rng = e.rng; e = JSON.parse(JSON.stringify(e)); e.rng = rng; }
  }
  if (e.fase === 'fin') { mapas++;
    const m = limpiarPlano(JSON.parse(JSON.stringify(planoDe(e))), 4), l = { ruta: e.granRuta, ejercito: e.granEjercito, puerto: e.granPuerto }, v = m && rearmar({ mapa: m, meta: 10, jugadores: e.jugadores.map(p => ({ nombre: p.nombre, civ: p.civ, color: p.color, bot: 1, gano: p.id === e.ganador, logros: Object.keys(l).filter(k => l[k] === p.id), obra: { caballeros: p.exploradores, reliquias: p.cartas.filter(c => c.tipo === 'monumento').length } })) });
    const tab = x => JSON.stringify([x.casillas, x.vertices, x.aristas, x.puertos, x.barbaros, x.ganador, x.jugadores.map(p => [p.civ, p.color, R.puntos(x, p.id), R.rutaMasLarga(x, p.id)])]);
    if (!v || tab(v) !== tab(e)) malos++; pesoMapa = Math.max(pesoMapa, JSON.stringify(m).length); }
  const f = hechosFinales(e); peso = Math.max(peso, JSON.stringify(e.hechos).length);
  for (const x of f) for (const [k, v] of Object.entries(x)) { vistos[k] = (vistos[k] || 0) + 1; if (!(k in HECHOS) || !Number.isInteger(v) || v < 1 || v > HECHOS[k]) raras.push([s, k, v]); }
  const suma = k => f.reduce((n, x) => n + (x[k] || 0), 0); if (suma('robos') !== suma('robado') || suma('tratos') % 2) raras.push([s, 'cuentas', suma('robos'), suma('robado'), suma('tratos')]);
  if (f.some((x, i) => (x.ruta || 0) < R.rutaMasLarga(e, i) || x.van !== 1)) raras.push([s, 'ruta']);
}
ok('el mapa guardado se vuelve a armar igual', mapas > 40 && !malos, [mapas, malos]); console.log(`${mapas} mapas, el más pesado ${pesoMapa} letras`);
{ const e = mesa(), b = () => JSON.parse(JSON.stringify(planoDe(e))), roto = f => { const m = b(); f(m); return limpiarPlano(m, 4) === null; };
  ok('rechaza mapas imposibles', !!limpiarPlano(b(), 4) && limpiarPlano(null, 4) === null && limpiarPlano('x', 4) === null && roto(m => m.c.pop()) && roto(m => { m.c[0] = m.c[1]; }) && roto(m => { m.e.push([99, 0, 1]); }) && roto(m => { m.a.push([0, 4]); }) && roto(m => { m.b = -1; }) && roto(m => { m.p[0][0] = 'a'; })); }
ok('80 partidas completas con las cuentas bien', !raras.length, raras); console.log('pesa como mucho', peso, 'letras. En cuántos lugares de 320 apareció cada cosa:', JSON.stringify(vistos));
console.log(mal ? `${mal} CON FALLAS` : 'OK'); process.exit(mal ? 1 : 0);
