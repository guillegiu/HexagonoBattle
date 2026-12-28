// Prueba que cada cuenta juegue una sola partida a la vez, que abandonar cobre una sola vez y que las mesas dormidas se cierren.
// Uso: node pruebas/partidas.mjs

import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PREMIOS } from '../src/juego/catalogo.js';

const RAIZ = path.resolve(import.meta.dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hex-partidas-')), PUERTO = 5397;
const esp = ms => new Promise(r => setTimeout(r, ms));
let registro = '', mal = 0;
const srv = spawn(process.execPath, [path.join(RAIZ, 'servidor/produccion.mjs')], { env: { ...process.env, PORT: PUERTO, DATOS: dir, GRACIA_ESPERA_MS: 900, GRACIA_MANDO_MS: 600, GRACIA_VACIA_MS: 60000, DORMIDA_MS: 3000, AVISO_DORMIDA_MS: 1500 } });
srv.stdout.on('data', d => { registro += d; }); srv.stderr.on('data', d => { registro += d; });
const ok = (nombre, si, x = '') => { if (!si) mal++; console.log(si ? 'bien' : 'MAL ', nombre, si ? '' : JSON.stringify(x)?.slice(0, 400)); };
const api = async (que, d = {}, t = null) => { const r = await fetch(`http://127.0.0.1:${PUERTO}/api/${que}`, { method: 'POST', body: JSON.stringify(d), headers: t ? { Authorization: `Bearer ${t}` } : {} }); return { s: r.status, ...await r.json() }; };
const ws = async (t, mas = {}) => {
  const w = new WebSocket(`ws://127.0.0.1:${PUERTO}/salas`); w.m = [];
  w.on('message', d => w.m.push(JSON.parse(d))); w.on('error', () => {});
  await new Promise(r => w.on('open', r));
  w.en = x => w.send(JSON.stringify(x)); w.ult = k => w.m.findLast(m => m.t === k);
  w.en({ t: 'soy', token: t, ...mas });
  return w;
};

try {
  for (let i = 0; i < 80 && !/#alta=\S+\s/.test(registro); i++) await esp(50);
  const clave = 'solo-para-la-prueba', A = (await api('alta', { alta: registro.match(/#alta=(\S+)/)[1], clave })).token;
  const crear = async usuario => (await api('alta', { alta: (await api('invitar', { usuario }, A)).alta, clave, nombre: usuario })).token;
  const [ana, beto, caro] = [await crear('ana'), await crear('beto'), await crear('caro')];
  const saldo = async t => (await api('yo', {}, t)).yo.hexans, avisos = async t => api('avisos', {}, t);
  const partida = async (gente, mas) => {
    const l = []; for (const t of gente) l.push(await ws(t, mas));
    l[0].en({ t: 'crear', nombre: 'Prueba', aprobar: false }); await esp(60);
    for (const w of l.slice(1)) { w.en({ t: 'unirse', codigo: l[0].ult('sala').sala.codigo }); await esp(50); }
    l[0].en({ t: 'iniciar' }); await esp(50); l[0].en({ t: 'estado', e: { n: 1 } }); await esp(50);
    return l;
  };
  const j = (puntos, gano, civ) => ({ puntos, gano, civ, color: 'rojo', logros: [] }), final = { meta: 10, turnos: 40, segundos: 900, jugadores: [j(10, true, 'egipto'), j(4, false, 'roma'), j(3, false, 'china'), j(2, false, 'maya')] };

  let [h, b, c] = await partida([ana, beto, caro]);
  const llave = { codigo: b.ult('sala').sala.codigo, llave: b.ult('sala').llave };
  let otra = await ws(beto); otra.en({ t: 'crear', nombre: 'Otra' }); await esp(60);
  ok('jugando, no puede crear otra desde otra pestaña', otra.ult('error')?.ocupado && !otra.ult('sala'), otra.m); otra.close();
  b.en({ t: 'salir' }); await esp(60);
  b.en({ t: 'crear', nombre: 'Otra' }); await esp(60); ok('la dejó: tampoco puede crear otra', b.ult('error')?.ocupado && b.ult('sala').sala.codigo === llave.codigo, b.m.slice(-3));
  const x = await ws(A); x.en({ t: 'crear', nombre: 'Ajena', aprobar: false }); await esp(60);
  b.en({ t: 'unirse', codigo: x.ult('sala').sala.codigo }); await esp(60); ok('ni entrar a la de otro', x.ult('sala').sala.jugadores.length === 1);
  ok('pero le queda para volver', (await avisos(beto)).curso?.codigo === llave.codigo);
  const antes = await saldo(beto);
  c.en({ t: 'abandonar', ...llave }); await esp(60); ok('nadie abandona por otro', (await avisos(beto)).curso !== null && await saldo(beto) === antes);
  b.en({ t: 'abandonar', ...llave }); await esp(80);
  const av = await avisos(beto);
  ok('abandonar cobra en el momento y libera', !!b.ult('abandonada') && await saldo(beto) === antes - Math.min(antes, PREMIOS.sala.abandono) && av.curso === null && av.lista.some(a => a.tipo === 'abandono' && a.quiso), av);
  b.en({ t: 'volver', ...llave }); await esp(60); ok('ya no puede volver', !!b.ult('novuelve') && !b.ult('volviste'));
  b.en({ t: 'unirse', codigo: x.ult('sala').sala.codigo }); await esp(60); ok('y puede entrar a otra', x.ult('sala').sala.jugadores.length === 2, b.m.slice(-2));
  const luego = await saldo(beto); h.en({ t: 'resultado', r: final }); await esp(120);
  ok('al terminar no le vuelve a cobrar', await saldo(beto) === luego && !!c.ult('premio'), [luego, await saldo(beto)]);
  for (const w of [h, b, c, x]) w.close(); await esp(1300);

  // Lo que solo sabe la sala vale para los logros: quién la creó, quién volvió de un corte y quién miraba hasta el final.
  await api('amistad', { usuario: 'ana', que: 'pedir' }, caro); await api('amistad', { usuario: 'caro', que: 'aceptar' }, ana);
  { const suyos = async t => (await api('yo', {}, t)).yo.logros, van = x => ({ ...x, hechos: { van: 1 } });
    [h, b] = await partida([ana, beto]); c = await ws(caro); c.en({ t: 'ver', usuario: 'ana' }); await esp(80);
    const l = { codigo: b.ult('sala').sala.codigo, llave: b.ult('sala').llave }; b.terminate(); await esp(120);
    const v = await ws(beto); v.en({ t: 'volver', ...l }); await esp(100); ok('vuelve después del corte', !!v.ult('volviste') && !!c.ult('mirando'), [v.m, c.m]);
    h.en({ t: 'resultado', r: { ...final, jugadores: [van(j(4, false, 'egipto')), van(j(10, true, 'roma')), van(j(3, false, 'maya'))] } }); await esp(150);
    const [de, a2, a3] = [await suyos(beto), await suyos(ana), await suyos(caro)];
    ok('gana quien se había cortado, con alguien mirando', ['regreso', 'publico'].every(x => de.includes(x)) && !de.includes('anfitrion'), de);
    ok('la sala tiene quien la creó', a2.includes('anfitrion') && !a2.includes('regreso') && !a2.includes('publico'), a2); ok('y quien miró hasta el final tiene el suyo', a3.includes('tribuna'), a3);
    for (const w of [h, v, c]) w.close(); await esp(1300); }

  // Entra a dos salas en espera y una arranca: la otra no puede empezar con esa persona.
  [h, b] = [await ws(ana), await ws(beto)]; const b2 = await ws(beto), k = await ws(caro);
  h.en({ t: 'crear', nombre: 'Una', aprobar: false }); k.en({ t: 'crear', nombre: 'Dos', aprobar: false }); await esp(60);
  b.en({ t: 'unirse', codigo: h.ult('sala').sala.codigo }); b2.en({ t: 'unirse', codigo: k.ult('sala').sala.codigo }); await esp(60);
  h.en({ t: 'iniciar' }); await esp(50); h.en({ t: 'estado', e: { n: 1 } }); k.en({ t: 'iniciar' }); await esp(60);
  ok('dos salas a la vez: solo arranca una', !!b.ult('iniciar') && !b2.ult('iniciar') && /otra partida/.test(k.ult('noempieza')?.texto), k.m.slice(-2));
  for (const w of [h, b, b2, k]) w.en({ t: 'salir' }); await esp(80);
  const la = h.ult('sala'), lb = b.ult('sala'); h.en({ t: 'abandonar', codigo: la.sala.codigo, llave: la.llave }); b.en({ t: 'abandonar', codigo: lb.sala.codigo, llave: lb.llave }); await esp(80);
  const mira = await ws(A); mira.en({ t: 'mirar', codigo: la.sala.codigo }); await esp(60); ok('abandonada por todos, se cierra enseguida', mira.ult('mirada').sala === null, mira.m);
  for (const w of [h, b, b2, k, mira]) w.close();

  // Mesa dormida.
  [h, b] = await partida([ana, beto], { siente: true }); const s0 = [await saldo(ana), await saldo(beto)];
  await esp(2100); ok('avisa antes de cerrarse', b.ult('dormida')?.falta > 0 && !!h.ult('dormida'), b.m.slice(-2));
  b.en({ t: 'activo' }); await esp(60); ok('si alguien toca, sigue', !!h.ult('despierta'));
  await esp(1200); ok('y no se cierra', !h.ult('cerrada'));
  await esp(3000); ok('sin nadie, se cierra y no cobra', /nadie jugaba/.test(h.ult('cerrada')?.texto) && !!b.ult('cerrada') && await saldo(ana) === s0[0] && await saldo(beto) === s0[1], h.m.slice(-2));
  { const a = (await api('avisos', {}, beto)).lista[0]; ok('y les queda el aviso, sin costo', a.tipo === 'abandono' && a.quieta && a.cerro && a.polvo === 0 && !!a.sala, a); }
  h.close(); b.close();
  // Contra bots: el navegador cuenta que se cerró sola.
  { const n = async () => (await api('avisos', {}, ana)).lista.filter(x => x.bots).length, clave = 'bots-que-vencio'; await api('vencio', { clave }, ana); await api('vencio', { clave }, ana);
    const a = (await api('avisos', {}, ana)).lista[0]; ok('contra bots: el mismo aviso, una sola vez', a.tipo === 'abandono' && a.bots && a.cerro && a.polvo === 0 && await n() === 1, a);
    ok('una clave mala no avisa', (await api('vencio', { clave: '<b>' }, ana)).s === 400 && await n() === 1); }
  [h, b] = await partida([ana, beto]); await esp(4300); ok('con un navegador de antes, no se cierra', !h.ult('cerrada') && !h.ult('dormida')); h.close(); b.close();
} catch (e) { mal++; console.log(e); }
if (mal) console.log(registro.replace(/alta=\S+/g, 'alta=(oculto)').slice(-1500));
const fin = new Promise(r => srv.on('exit', r)); srv.kill('SIGKILL'); await fin; await esp(200);
fs.rmSync(dir, { recursive: true, force: true });
console.log(mal ? `${mal} CON FALLAS` : 'OK');
process.exit(mal ? 1 : 0);
