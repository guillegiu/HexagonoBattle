// Prueba que las salas sobrevivan a un reinicio del servidor: lo mata de golpe, lo vuelve a levantar y todos vuelven con su llave.
// Uso: node pruebas/reinicio.mjs

import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PREMIOS } from '../src/juego/catalogo.js';

const RAIZ = path.resolve(import.meta.dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hex-reinicio-')), PUERTO = 5396;
const esp = ms => new Promise(r => setTimeout(r, ms));
let registro = '', mal = 0, srv = null;
const ok = (nombre, si, x = '') => { if (!si) mal++; console.log(si ? 'bien' : 'MAL ', nombre, si ? '' : JSON.stringify(x)?.slice(0, 400)); };
async function prender(mas = {}) {
  registro = '';
  // En Windows no se puede mandar SIGTERM a otro proceso: se le pide por mensaje que se lo haga a sí mismo.
  srv = spawn(process.execPath, ['--import', "data:text/javascript,process.on('message',()=>process.emit('SIGTERM'))", path.join(RAIZ, 'servidor/produccion.mjs')], { stdio: ['ignore', 'pipe', 'pipe', 'ipc'], env: { ...process.env, PORT: PUERTO, DATOS: dir, GRACIA_ESPERA_MS: 2500, GRACIA_MANDO_MS: 1500, GRACIA_VACIA_MS: 2500, ...mas } });
  srv.stdout.on('data', d => { registro += d; }); srv.stderr.on('data', d => { registro += d; });
  for (let i = 0; i < 80 && !registro.includes('en el puerto'); i++) await esp(50);
}
// Sin aviso: el servidor no llega a guardar nada al apagarse.
const matar = async () => { const fin = new Promise(r => srv.on('exit', r)); srv.kill('SIGKILL'); await fin; };
const reiniciar = async mas => { await esp(1300); await matar(); await prender(mas); };
const api = async (que, d = {}, t = null) => { const r = await fetch(`http://127.0.0.1:${PUERTO}/api/${que}`, { method: 'POST', body: JSON.stringify(d), headers: t ? { Authorization: `Bearer ${t}` } : {} }); return { s: r.status, ...await r.json() }; };
const ws = async t => {
  const w = new WebSocket(`ws://127.0.0.1:${PUERTO}/salas`); w.m = [];
  w.on('message', d => w.m.push(JSON.parse(d))); w.on('error', () => {});
  await new Promise(r => w.on('open', r));
  w.en = x => w.send(JSON.stringify(x)); w.ult = k => w.m.findLast(m => m.t === k);
  if (t) w.en({ t: 'soy', token: t });
  return w;
};
const llaveDe = w => ({ t: 'volver', codigo: w.ult('sala').sala.codigo, llave: w.ult('sala').llave });
const vuelve = async (t, llave) => { const w = await ws(t); w.en(llave); await esp(80); return w; };

// Publicar un cambio que no toca al servidor no lo reinicia: la lista de railway.json tiene que nombrar todo lo que el servidor usa.
{
  const visto = new Set(), sigue = f => { if (visto.has(f)) return; visto.add(f); for (const [, r] of fs.readFileSync(f, 'utf8').matchAll(/^(?:import|export)[^'\n]*'(\.[^']+)'/gm)) sigue(path.resolve(path.dirname(f), r)); };
  sigue(path.join(RAIZ, 'servidor/produccion.mjs'));
  const lista = JSON.parse(fs.readFileSync(path.join(RAIZ, 'railway.json'), 'utf8')).build.watchPatterns, faltan = [...visto].map(f => '/' + path.relative(RAIZ, f).replaceAll('\\', '/')).filter(f => !lista.some(p => (p.endsWith('/**') ? f.startsWith(p.slice(0, -2)) : p === f)));
  ok('railway.json nombra todo lo que usa el servidor', visto.size > 6 && !faltan.length, [visto.size, faltan]);
}

try {
  await prender();
  const clave = 'solo-para-la-prueba';
  for (let i = 0; i < 60 && !/#alta=\S+\s/.test(registro); i++) await esp(50);
  const A = (await api('alta', { alta: registro.match(/#alta=(\S+)/)[1], clave })).token;
  const crear = async usuario => (await api('alta', { alta: (await api('invitar', { usuario }, A)).alta, clave, nombre: usuario })).token;
  const [ana, beto, caro] = [await crear('ana'), await crear('beto'), await crear('caro')];
  const saldo = async t => (await api('yo', {}, t)).yo.hexans, curso = async t => (await api('avisos', {}, t)).curso;
  const partida = async (gente, e) => {
    const l = []; for (const t of gente) l.push(await ws(t));
    l[0].en({ t: 'crear', nombre: 'Prueba', aprobar: false }); await esp(60);
    for (const w of l.slice(1)) { w.en({ t: 'unirse', codigo: l[0].ult('sala').sala.codigo }); await esp(50); }
    if (e) { l[0].en({ t: 'iniciar' }); await esp(40); l[0].en({ t: 'estado', e }); await esp(40); }
    return l;
  };

  // En plena partida, vuelven todos.
  let l = await partida([ana, beto, caro], { n: 5, casillas: [1, 2] }), ll = l.map(llaveDe);
  await reiniciar();
  ok('recupera la sala', /Salas recuperadas: 1/.test(registro), registro.replace(/alta=\S+/g, ''));
  ok('la cuenta sabe que tiene una partida en curso', (await curso(beto))?.codigo === ll[1].codigo);
  let h = await vuelve(ana, ll[0]), v = h.ult('volviste');
  ok('quien la llevaba vuelve y la sigue llevando', v?.manda && v.e.n === 5 && v.e.casillas.length === 2, h.m);
  ok('los que están volviendo cuentan como presentes', v?.presentes.length === 3 && !v.fueron.length, v);
  let b = await vuelve(beto, ll[1]);
  ok('el invitado vuelve con el estado', b.ult('volviste')?.e.n === 5 && !b.ult('volviste').manda && !!h.ult('volvio'), b.m);
  ok('nadie más aparece como ido todavía', !h.ult('salio'), h.m);
  await esp(1500 + 900); ok('quien no volvió figura ausente, recién pasada la espera', h.ult('salio')?.asiento === h.ult('sala').sala.jugadores[2].asiento, h.m);
  h.en({ t: 'estado', e: { n: 6 } }); await esp(40); ok('la partida sigue', b.ult('estado')?.e.n === 6);
  b.en({ t: 'accion', id: 1, a: { t: 'tirar' } }); await esp(40); ok('las acciones llegan', h.ult('accion')?.id === 1);
  // Otra conexión nueva no repite el número de asiento de nadie.
  const c = await vuelve(caro, ll[2]); ok('el que faltaba también vuelve', c.ult('volviste')?.e.n === 6);

  // Dos reinicios seguidos, con el resultado al final.
  ll = [h, b, c].map(llaveDe); await reiniciar(); await matar(); await prender();
  [h, b] = [await vuelve(ana, ll[0]), await vuelve(beto, ll[1])];
  ok('aguanta dos reinicios seguidos', h.ult('volviste')?.e.n === 6 && b.ult('volviste')?.e.n === 6);
  const c2 = await vuelve(caro, ll[2]), antes = await saldo(ana), j = (puntos, gano, civ) => ({ puntos, gano, civ, color: 'rojo', logros: [] });
  h.en({ t: 'resultado', r: { meta: 10, turnos: 40, segundos: 900, jugadores: [j(10, true, 'egipto'), j(4, false, 'roma'), j(3, false, 'china'), j(2, false, 'maya')] } }); await esp(120);
  ok('el resultado se guarda y se cobra', await saldo(ana) > antes && !!b.ult('premio'), [antes, await saldo(ana)]);
  for (const w of [h, b, c2]) w.close();
  await reiniciar(); ok('una partida terminada no se recupera', !/Salas recuperadas/.test(registro) && await curso(ana) === null);

  // Quien llevaba la partida no vuelve: la toma otro.
  l = await partida([ana, beto], { n: 8 }); ll = l.map(llaveDe); await reiniciar();
  b = await vuelve(beto, ll[1]); ok('el invitado espera a quien la llevaba', b.ult('volviste')?.falta > 0, b.ult('volviste'));
  await esp(2300); ok('si no vuelve, la toma él', b.ult('mando')?.e.n === 8, b.m.slice(-2));
  let sa = await saldo(ana), sb = await saldo(beto);
  b.close(); await esp(3900);
  ok('al quedar vacía paga quien volvió y la dejó, no a quien se le cortó', await saldo(ana) === sa && await saldo(beto) === sb - PREMIOS.sala.abandono, [sa, await saldo(ana), sb, await saldo(beto)]);

  // Nadie vuelve. Uno se había ido antes del reinicio.
  l = await partida([ana, beto, caro], { n: 9 }); l[2].en({ t: 'salir' }); await esp(60); const sc = await saldo(caro);
  sa = await saldo(ana); sb = await saldo(beto); await reiniciar(); await esp(3900);
  ok('nadie vuelve: no se cobra a los que cortó el reinicio', await saldo(ana) === sa && await saldo(beto) === sb && await curso(ana) === null, [sa, await saldo(ana)]);
  { const aviso = async t => (await api('avisos', {}, t)).lista[0], x = await aviso(ana), y = await aviso(caro); ok('a todos les llega el mismo aviso, con lo que costó', x.tipo === 'abandono' && x.cerro && x.polvo === 0 && y.tipo === 'abandono' && y.cerro && y.polvo === PREMIOS.sala.abandono, [x, y]); }
  ok('sí a quien se había ido antes', await saldo(caro) === sc - PREMIOS.sala.abandono, [sc, await saldo(caro)]);

  // Una sala que el anfitrión todavía prepara: vuelve igual, sin mostrarse.
  const pz = await ws(ana); pz.en({ t: 'crear', nombre: 'Preparando', prepara: true }); await esp(60); const lp = llaveDe(pz); await reiniciar();
  h = await vuelve(ana, lp); const mira = await ws(beto); mira.en({ t: 'listar' }); await esp(80);
  ok('la que se prepara sigue sin mostrarse', h.ult('sala')?.sala.prepara === true && !mira.ult('salas').salas.length, [h.ult('sala'), mira.ult('salas')]);
  h.en({ t: 'publicar' }); await esp(80); ok('y al crearla aparece', mira.ult('salas').salas.length === 1, mira.ult('salas')); h.en({ t: 'salir' }); await esp(60); h.close(); mira.close();

  // Una sala que no empezó.
  l = await partida([ana, beto]); ll = l.map(llaveDe); await reiniciar();
  [h, b] = [await vuelve(ana, ll[0]), await vuelve(beto, ll[1])];
  ok('la sala en espera sigue con los dos', h.ult('sala')?.sala.jugadores.filter(x => !x.ausente).length === 2, h.ult('sala'));
  const x = await ws(caro); x.en({ t: 'unirse', codigo: ll[0].codigo }); await esp(80);
  ok('entra alguien nuevo, con un asiento distinto', new Set(h.ult('sala').sala.jugadores.map(p => p.asiento)).size === 3, h.ult('sala'));
  h.en({ t: 'iniciar' }); await esp(60); ok('y se puede empezar', !!b.ult('iniciar') && !!x.ult('iniciar'));
  h.en({ t: 'estado', e: { n: 1 } }); await esp(40);

  // Publicar una versión: avisa, guarda lo último sin esperar y vuelven todos.
  { const l2 = [h, b], ll2 = l2.map(llaveDe), cortes = []; for (const w of l2) w.on('close', c => cortes.push(c));
    h.en({ t: 'estado', e: { n: 77 } }); await esp(30); const fin = new Promise(r => srv.on('exit', r)); srv.send('apagar'); await fin; await prender();
    ok('al publicar avisa con su código', cortes.length === 2 && cortes.every(c => c === 1012), cortes);
    h = await vuelve(ana, ll2[0]); b = await vuelve(beto, ll2[1]);
    ok('y no se pierde ni la última jugada', h.ult('volviste')?.manda && b.ult('volviste')?.e.n === 77, b.m); h.en({ t: 'estado', e: { n: 78 } }); await esp(40); }

  // El servidor estuvo apagado demasiado tiempo.
  await reiniciar({ GUARDA_VIEJA_MS: 1 }); ok('una sala vieja ya no se retoma', !/Salas recuperadas/.test(registro) && await curso(ana) === null);
} catch (e) { mal++; console.log(e); }
if (mal) console.log(registro.replace(/alta=\S+/g, 'alta=(oculto)'));
await matar(); await esp(200);
fs.rmSync(dir, { recursive: true, force: true });
console.log(mal ? `${mal} CON FALLAS` : 'OK');
process.exit(mal ? 1 : 0);
