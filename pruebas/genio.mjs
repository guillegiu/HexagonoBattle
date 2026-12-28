// Prueba el carácter de los bots (src/juego/genio.js): los nombres, y qué reacción sale de cada cosa que pasa.
// Uso: node pruebas/genio.mjs
import * as R from '../src/juego/reglas.js';
import { GENIOS, bautizar, reacciones, recordar } from '../src/juego/genio.js';
import { CARITAS } from '../src/juego/consts.js';
import { botPreparar, botBarbaros, botActuar, botDescartar, botOferta, botAcepta } from '../src/juego/bot.js';

let mal = 0; const ok = (n, si, x = '') => { if (!si) mal++; console.log(si ? 'bien' : 'MAL ', n, si ? '' : JSON.stringify(x).slice(0, 300)); };
const siempre = () => 0;
function mesa() {
  const e = R.crearPartida({ civ: 'egipto', bots: 3 }); R.sortear(e); while (e.fase === 'preparacion') botPreparar(e);
  ['grunon', 'sensible', 'burlon'].forEach((g, i) => { e.jugadores[i + 1].genio = g; });
  for (const p of e.jugadores) p.res = { madera: 2, arcilla: 2, grano: 2, carne: 2, piedra: 2 };
  return Object.assign(e, { actual: 0, fase: 'principal' });
}
const de = (van, pid) => (van.find(x => x.pid === pid) || {}).cara;

const eventos = Object.keys(GENIOS.grunon).filter(k => k !== 'nombres'), nombres = Object.values(GENIOS).flatMap(g => g.nombres);
ok('cada carácter sabe tomarse todo', Object.values(GENIOS).every(g => eventos.every(k => g[k][0] > 0 && g[k][0] <= 1 && g[k][1].every(c => CARITAS[c]))));
ok('los nombres son cortos, distintos y dicen bot', new Set(nombres).size === nombres.length && nombres.every(n => n.length <= 8 && /bot/i.test(n)), nombres);
let repetidos = 0; for (let i = 0; i < 300; i++) { const e = R.crearPartida({ civ: 'roma', bots: 3 }), b = e.jugadores.slice(1); if (new Set(b.map(p => p.nombre)).size < 3 || new Set(b.map(p => p.genio)).size < 3) repetidos++; }
ok('en 300 mesas no se repite nadie', repetidos === 0, repetidos);
{ const e = R.crearPartida({ humanos: [{ civ: 'roma', nombre: 'Ana' }, { civ: 'maya', nombre: 'Beto' }], bots: 2 }); ok('las personas quedan como están', e.jugadores[0].nombre === 'Ana' && !e.jugadores[1].genio && !!e.jugadores[3].genio);
  const v = e.jugadores.map(p => p.nombre).join(); bautizar(e.jugadores); ok('no se vuelve a bautizar', v === e.jugadores.map(p => p.nombre).join()); }

{ const e = mesa(), a = recordar(e); ok('sin novedades nadie dice nada', !reacciones(a, e, siempre).length);
  e.fase = 'robar'; e.victimas = [1]; R.robar(e, 0, 1); const van = reacciones(a, e, siempre); ok('el gruñón robado se enoja', de(van, 1) === 'enojo' && van.length === 1, van);
  ok('y lo dice una sola vez', !reacciones(recordar(e, a), e, siempre).length); }
{ const e = mesa(), a = recordar(e); e.fase = 'robar'; e.victimas = [2]; R.robar(e, 0, 2); ok('el sensible robado se pone triste', de(reacciones(a, e, siempre), 2) === 'triste'); }
{ const e = mesa(), a = recordar(e); R.proponer(e, 0, { madera: 1 }, { carne: 1 }); const b = recordar(e, a); for (const i of [1, 2, 3]) R.responderOferta(e, i, false);
  const van = reacciones(b, e, () => 0.5); ok('nadie acepta tu cambio: el burlón se ríe', van.length === 1 && de(van, 3) === 'risa', van);
  const c = recordar(e, b); R.cancelarOferta(e, 0); ok('al retirarla no se repite', !reacciones(c, e, siempre).length); }
{ const e = mesa(); e.actual = 1; const a = recordar(e); R.proponer(e, 1, { madera: 1 }, { carne: 1 }); const b = recordar(e, a); R.cancelarOferta(e, 1); ok('el bot al que nadie contesta se enoja', de(reacciones(b, e, siempre), 1) === 'enojo'); }
{ const e = mesa(), a = recordar(e); R.proponer(e, 0, { madera: 1 }, { carne: 1 }); R.responderOferta(e, 2, true); const b = recordar(e, a); R.cerrarOferta(e, 0, 2); const van = reacciones(b, e, siempre); ok('el que cierra un cambio sonríe, y nadie se burla', van.length === 1 && de(van, 2) === 'sonrie', van); }

// Partidas enteras entre bots: nada se rompe y las caritas son válidas.
{ let caras = 0, malas = 0, fines = 0; const que = {};
  for (let k = 0; k < 60; k++) {
    const e = R.crearPartida({ civ: 'egipto', bots: 3, todosBots: true }); let m = null;
    const mira = () => { for (const x of reacciones(m, e)) { caras++; que[x.cara] = (que[x.cara] || 0) + 1; if (!R.gesto(e, x.pid, 'cara', x.cara)) malas++; } m = recordar(e, m); };
    R.sortear(e); while (e.fase === 'preparacion') { botPreparar(e); mira(); }
    for (let i = 0; i < 4000 && e.fase !== 'fin'; i++) {
      if (e.fase === 'tirar') { R.tirarDados(e); for (const pid of R.faltanDescartar(e)) botDescartar(e, pid); } else if (e.fase === 'barbaros') botBarbaros(e);
      else { const idea = Math.random() < 0.2 && botOferta(e, e.actual); if (idea && R.proponer(e, e.actual, idea.da, idea.recibe)) { const o = e.oferta; for (const p of e.jugadores) if (p.id !== o.de) R.responderOferta(e, p.id, botAcepta(e, p.id, o.de, o.da, o.recibe)); mira(); const con = Object.keys(o.resp).find(x => o.resp[x] === true); if (con === undefined || !R.cerrarOferta(e, o.de, +con)) R.cancelarOferta(e, o.de); }
        else if (!botActuar(e, true)) R.terminarTurno(e); }
      mira();
    }
    fines += e.fase === 'fin';
  }
  ok('60 partidas enteras terminan', fines === 60, fines); ok('todas las caritas se pueden mandar', !malas && caras > 0, malas); console.log(`     ${Math.round(caras / 60)} reacciones por partida, sin contar las que la pausa deja afuera`, JSON.stringify(que)); }
console.log(mal ? `MAL: ${mal}` : 'OK'); process.exit(mal ? 1 : 0);
