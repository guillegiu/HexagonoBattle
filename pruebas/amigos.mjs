// Prueba amigos, avisos, permiso para entrar a una sala, objetos retirados, términos y borrar la cuenta. Usa una base temporal.
// Uso: node pruebas/amigos.mjs

import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { WebSocket } from 'ws';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PREMIOS, OBJETOS, RAREZAS, COFRE, BIENVENIDA } from '../src/juego/catalogo.js';
import { crearPartida } from '../src/juego/reglas.js';

const RAIZ = path.resolve(import.meta.dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hex-amigos-')), PUERTO = 5394;
const esp = ms => new Promise(r => setTimeout(r, ms));
let registro = '', mal = 0, srv;
async function prender() {
  registro = '';
  srv = spawn(process.execPath, [path.join(RAIZ, 'servidor/produccion.mjs')], { env: { ...process.env, PORT: PUERTO, DATOS: dir, COFRES: 'cerrados' } });
  srv.stdout.on('data', d => { registro += d; }); srv.stderr.on('data', d => { registro += d; });
  for (let i = 0; i < 60 && !registro.includes('en el puerto'); i++) await esp(100);
}
const apagar = () => new Promise(r => { srv.on('exit', r); srv.kill(); });
const ok = (nombre, si, x = '') => { if (!si) mal++; console.log(si ? 'bien' : 'MAL ', nombre, si ? '' : JSON.stringify(x).slice(0, 500)); };
const api = async (que, d = {}, t = null) => { const r = await fetch(`http://127.0.0.1:${PUERTO}/api/${que}`, { method: 'POST', body: JSON.stringify(d), headers: t ? { Authorization: `Bearer ${t}` } : {} }); return { s: r.status, ...await r.json() }; };
const ws = async t => {
  const w = new WebSocket(`ws://127.0.0.1:${PUERTO}/salas`); w.m = [];
  w.on('message', d => w.m.push(JSON.parse(d))); w.on('error', () => {});
  await new Promise(r => w.on('open', r));
  w.en = x => w.send(JSON.stringify(x)); w.ult = k => w.m.findLast(m => m.t === k); w.en({ t: 'soy', token: t });
  return w;
};
const base = fn => { const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite'), b = new DatabaseSync(path.join(dir, 'cuentas.db')); try { return fn(b); } finally { b.close(); } };

try {
  await prender();
  const clave = 'solo-para-la-prueba';
  const A = (await api('alta', { alta: registro.match(/#alta=(\S+)/)[1], clave })).token;
  const crear = async (usuario, x = {}) => (await api('alta', { alta: (await api('invitar', { usuario }, A)).alta, clave, nombre: usuario[0].toUpperCase() + usuario.slice(1), ...x })).token;
  const [ana, beto, caro, dani] = [await crear('ana'), await crear('beto'), await crear('caro', { acepto: true, mayor: true }), await crear('dani')];
  let r;
  for (const [quien, t] of [['un jugador', ana], ['un administrador', A]]) { const y = (await api('yo', {}, t)).yo; r = await api('cofre', {}, t); const l = (await api('avisos', {}, t)).lista; ok(`sin cofres nuevos: ${quien} no recibe los gratis ni abre sin tener`, r.s === 409 && y.sincofres && y.cofres === 0 && (await api('yo', {}, t)).yo.cofres === 0 && !l.some(a => a.tipo === 'cofre'), [r, y.cofres]); }
  // Cofres de regalo, solo desde un administrador
  { const lista = (await api('usuarios', {}, A)).usuarios, id = lista.find(x => x.usuario === 'dani').id, antes = (await api('yo', {}, dani)).yo.cofres;
    r = await api('regalarcofres', { id, n: 5 }, ana); ok('un jugador no regala cofres', r.s === 403, r);
    for (const n of [0, -3, 1.5, '4', 101, null]) { r = await api('regalarcofres', { id, n }, A); ok(`no se regalan ${JSON.stringify(n)}`, r.s === 400, r); }
    r = await api('regalarcofres', { id: 9999, n: 1 }, A); ok('ni a quien no existe', r.s === 404, r);
    r = await api('regalarcofres', { id, n: 40 }, A); ok('le suma los cofres y lo dice la lista', r.s === 200 && r.usuarios.find(x => x.id === id).cofres === antes + 40 && !JSON.stringify(r).includes('diacofre'), r);
    // Un objeto elegido, también solo desde un administrador
    { const flor = await crear('flor'), id = (await api('usuarios', {}, A)).usuarios.find(x => x.usuario === 'flor').id, pide = (o, t = A) => api('regalarobjeto', { id, objeto: o }, t), suyos = (await api('objetosde', { id }, A)).tiene, o = Object.keys(OBJETOS).find(x => !suyos.includes(x) && OBJETOS[x].rareza === 'legendario'), otro = Object.keys(OBJETOS).find(x => !suyos.includes(x) && x !== o);
      r = await pide(o, ana); ok('un jugador no regala objetos', r.s === 403, r); r = await api('objetosde', { id }, ana); ok('ni mira los de otro', r.s === 403, r);
      for (const x of ['nada:nada', 'retrato:tortuga', '__proto__', 5, null]) { r = await pide(x); ok(`no se regala ${JSON.stringify(x)}`, r.s === 404, r); }
      r = await api('regalarobjeto', { id: 9999, objeto: o }, A); ok('ni un objeto a quien no existe', r.s === 404, r);
      r = await pide(o); const y = (await api('yo', {}, flor)).yo; ok('el objeto queda en su colección, como nuevo', r.s === 200 && y.objetos.includes(o) && y.nuevos.includes(o), [r, y.nuevos]);
      r = await pide(o); ok('no se regala lo que ya tiene', r.s === 409, r);
      const avisos = x => api('avisos', x, flor).then(q => q.lista.filter(a => a.tipo === 'obsequio'));
      ok('una página vieja no recibe un aviso que no sabe mostrar', !(await avisos({ leer: true })).length);
      let l = await avisos({ obsequios: true }); ok('le llega un solo aviso, sin leer', l.length === 1 && l[0].objeto === o && !l[0].visto && !l[0].de, l);
      await api('avisos', { vio: l[0].id }, ana); ok('otro no se lo marca como visto', !(await avisos({ obsequios: true }))[0].visto);
      l = await avisos({ obsequios: true, vio: l[0].id }); ok('después de mirarlo queda visto', l[0].visto, l);
      await api('mercado', { objeto: otro, si: false }, A); r = await pide(otro); ok('no se regala lo que está fuera del mercado', r.s === 409 && !(await api('yo', {}, flor)).yo.objetos.includes(otro), r); await api('mercado', { objeto: otro, si: true }, A); }
    { const eva = await crear('eva'), idEva = (await api('usuarios', {}, A)).usuarios.find(x => x.usuario === 'eva').id;
      await api('regalarcofres', { id: idEva, n: 2 }, A);
      r = await api('cofre', {}, eva); ok('los que tiene los abre', r.s === 200 && r.salen.length === COFRE.objetos && r.yo.cofres === 1, r);
      await api('cofre', {}, eva); r = await api('cofre', {}, eva); ok('y sin ninguno ya no', r.s === 409, r);
      const corte = Date.UTC(2026, 11, 26) / 86400000, desde = n => base(b => b.prepare('UPDATE usuarios SET cofres = 0, diacofre = ? WHERE id = ?').run(n, idEva));
      desde(corte - 2); ok('los días anteriores al corte se cuentan', (await api('yo', {}, eva)).yo.cofres === 2 && (await api('yo', {}, eva)).yo.cofres === 2);
      desde(corte); ok('los siguientes no', (await api('yo', {}, eva)).yo.cofres === 0); }
    base(b => b.prepare('UPDATE usuarios SET diacofre = diacofre - 3 WHERE id = ?').run(id));
    r = await api('yo', {}, dani); ok('al pasar los días no se pierden por el tope', r.yo.cofres === antes + 40, r.yo.cofres);
    r = await api('avisos', {}, dani); ok('y le llega el aviso', r.lista.some(a => a.tipo === 'regalo' && a.n === 40), r.lista); }
  // Términos
  r = await api('yo', {}, ana); ok('términos sin aceptar', r.yo.terminos === false && r.yo.mayor === null, r.yo);
  r = await api('yo', {}, caro); ok('aceptados al crear la cuenta, con la edad', r.yo.terminos === true && r.yo.mayor === true, r.yo);
  r = await api('terminos', {}, ana); ok('una página vieja los acepta sin decir la edad', r.yo.terminos === true && r.yo.mayor === null, r.yo);
  r = await api('terminos', { mayor: 'no' }, ana); ok('la edad es sí o no', r.yo.mayor === null, r.yo);
  r = await api('terminos', { mayor: false }, ana); ok('aceptarlos después, siendo menor', r.yo.terminos === true && r.yo.mayor === false, r.yo);
  r = await api('terminos', {}, ana); ok('volver a aceptar no borra lo que dijo', r.yo.mayor === false, r.yo);
  r = await api('ficha', { usuario: 'ana' }, beto); ok('nadie más ve la edad', /"nombre":"Ana"/.test(JSON.stringify(r)) && !JSON.stringify(r).includes('mayor'), r);

  // Amigos
  const pedir = (de, usuario, que = 'pedir') => api('amistad', { usuario, que }, de), avisos = async t => (await api('avisos', {}, t)).lista.filter(a => a.tipo !== 'cofre'); // el del cofre gratis se prueba en servidor.mjs
  r = await pedir(ana, 'ana'); ok('nadie se agrega a sí mismo', r.s === 400, r);
  r = await pedir(ana, 'fantasma'); ok('jugador que no existe', r.s === 404, r);
  r = await pedir(ana, 'beto', '__proto__'); ok('pedido inventado', r.s === 404, r);
  r = await pedir(ana, 'beto'); await pedir(ana, 'beto'); ok('solicitud enviada', r.lazo === 'enviada' && r.enviadas[0].usuario === 'beto' && !r.amigos.length, r);
  let l = await avisos(beto); ok('al otro le llega un solo aviso, sin leer', l.length === 1 && l[0].tipo === 'amistad' && l[0].de.usuario === 'ana' && !l[0].visto && !('id' in l[0].de), l);
  r = await api('ficha', { usuario: 'ana' }, beto); ok('el perfil dice que te la pidió', r.lazo === 'recibida', r.lazo);
  r = await pedir(beto, 'ana', 'aceptar'); ok('aceptar', r.lazo === 'amigos' && r.amigos[0].usuario === 'ana' && !r.recibidas.length, r);
  ok('el aviso atendido se va', !(await avisos(beto)).length); l = await avisos(ana); ok('y a quien la pidió le avisa', l[0].tipo === 'amigo' && l[0].de.usuario === 'beto', l);
  await api('avisos', { leer: true }, ana); l = await avisos(ana); ok('leídos', l[0].visto, l);
  await pedir(caro, 'ana'); r = await pedir(ana, 'caro', 'rechazar'); ok('rechazar', r.lazo === null && !r.recibidas.length, r);
  r = await pedir(caro, 'ana'); ok('quien la pidió no se entera ni puede insistir', r.lazo === 'enviada' && !(await avisos(ana)).some(x => x.tipo === 'amistad'), r);
  await pedir(caro, 'ana', 'quitar'); r = await pedir(caro, 'ana'); ok('ni retirándola y mandándola otra vez', r.lazo === 'enviada' && !(await avisos(ana)).some(x => x.tipo === 'amistad'), r);
  await pedir(ana, 'caro'); r = await pedir(caro, 'ana', 'aceptar'); ok('quien dijo que no la puede pedir después', r.lazo === 'amigos', r);
  await pedir(dani, 'beto'); r = await pedir(beto, 'dani'); ok('si los dos la piden, ya son amigos', r.lazo === 'amigos', r);
  r = await pedir(beto, 'dani', 'quitar'); ok('dejar de ser amigos', r.lazo === null && r.amigos.length === 1, r);
  r = await pedir(ana, 'dani', 'aceptar'); ok('no se acepta lo que nadie pidió', r.s === 409, r);
  // Sugerencias mientras se escribe
  const sug = async (texto, t = ana) => { const x = await api('sugerir', { texto }, t); return x.s === 200 ? x.jugadores : x; };
  r = await sug('be'); ok('con dos letras ya sugiere', r.length === 1 && r[0].usuario === 'beto' && r[0].lazo === 'amigos', r);
  r = await sug('ET'); ok('por el medio y sin mirar mayúsculas', r.some(j => j.usuario === 'beto'), r);
  r = await sug('an'); ok('no se sugiere a uno mismo', r.every(j => j.usuario !== 'ana'), r);
  r = await sug('a'); ok('con una letra no', Array.isArray(r) && !r.length, r);
  for (const texto of ['beto@', '%%', '__', "' OR 1=1"]) { r = await sug(texto); ok(`"${texto}" no sugiere a nadie`, Array.isArray(r) && !r.length, r); }
  r = await sug('be'); ok('sin mail, número de cuenta ni objetos', !JSON.stringify(r).includes('@') && !('id' in r[0]) && !('skins' in r[0]), r);
  r = await api('sugerir', { texto: 'beto' }); ok('sin sesión no se puede', r.s === 401, r);
  r = await api('jugadores', { texto: 'beto' }, ana); ok('el buscador dice quién ya es amigo', r.jugadores[0].lazo === 'amigos', r);

  // Mesa de a 3
  { const [w1, w2, w3, w4] = await Promise.all([ana, beto, caro, dani].map(ws)), sa = w => w.ult('sala')?.sala, propone = async n => { w1.en({ t: 'proponer', op: { ...sa(w1).op, jugadores: n }, impone: false }); await esp(50); }, vota = async (w, si) => { w.en({ t: 'votar', id: sa(w).propuesta.id, si }); await esp(50); };
    w1.en({ t: 'crear', nombre: 'De a tres', aprobar: true, op: { jugadores: 3 } }); await esp(80); const cod = sa(w1).codigo;
    ok('mesa de 3: sola, espera a otra persona y a un bot', sa(w1).op.jugadores === 3 && sa(w1).bots === 1, sa(w1));
    w1.en({ t: 'opciones', op: { jugadores: 5 } }); await esp(50); ok('otro número no vale: quedan 4', sa(w1).op.jugadores === 4 && sa(w1).bots === 2, sa(w1));
    w1.en({ t: 'opciones', op: { jugadores: 3 } }); await esp(50); ok('a solas se cambia al instante', sa(w1).bots === 1, sa(w1));
    w4.en({ t: 'mirar', codigo: cod }); await esp(50); ok('la lista dice de cuántos es', w4.ult('mirada').sala.max === 3, w4.m);
    w1.en({ t: 'invitar', usuario: 'beto' }); await esp(50); w2.en({ t: 'unirse', codigo: cod }); await esp(60); ok('dos personas y un bot', sa(w2)?.jugadores.length === 2 && sa(w2).bots === 1, sa(w2));
    w3.en({ t: 'unirse', codigo: cod }); w4.en({ t: 'unirse', codigo: cod }); await esp(60); w1.en({ t: 'admitir', asiento: sa(w1).piden[0].asiento, si: true }); await esp(60);
    ok('con tres se llena, y quien esperaba se entera', sa(w3)?.jugadores.length === 3 && sa(w3).bots === 0 && /se llenó/.test(w4.ult('negado')?.texto), w4.m);
    w4.en({ t: 'unirse', codigo: cod }); await esp(50); ok('el cuarto no entra', /llena/.test(w4.ult('error')?.texto) && !sa(w4), w4.m);
    await propone(4); w4.en({ t: 'unirse', codigo: cod }); await esp(50); ok('mientras se vota agrandarla, tampoco', !sa(w4) && !sa(w1).piden.length); await vota(w2, true); await vota(w3, true); ok('aceptan todos: pasa a ser de 4', sa(w3).op.jugadores === 4 && sa(w3).bots === 1, sa(w3));
    await propone(3); w1.en({ t: 'invitar', usuario: 'dani' }); await esp(50); w4.en({ t: 'unirse', codigo: cod }); await esp(50); ok('mientras se vota achicarla no entra nadie más', !sa(w4)); await vota(w2, false); ok('un no: sigue de 4', sa(w1).op.jugadores === 4, sa(w1));
    w4.en({ t: 'unirse', codigo: cod }); await esp(60); await propone(3); ok('con cuatro personas no se puede pasar a 3', !sa(w1).propuesta && /Son más/.test(w1.ult('error')?.texto), w1.m.slice(-2));
    w4.en({ t: 'salir' }); w3.en({ t: 'salir' }); await esp(60); await propone(3); await vota(w2, true); w1.en({ t: 'iniciar' }); await esp(60); if (!w2.ult('iniciar')) { w2.en({ t: 'listo', id: sa(w2).listos.id, si: true }); await esp(60); }
    const i = w2.ult('iniciar'), e3 = i && crearPartida({ humanos: i.humanos, bots: i.bots, opciones: i.op }); ok('la partida es de 3, con el mismo mapa', e3?.jugadores.length === 3 && e3.casillas.length === 19 && e3.puertos.length === 8 && e3.jugadores.filter(j => j.esBot).length === 1, i);
    for (const w of [w1, w2, w3, w4]) w.en({ t: 'salir' }); await esp(60); for (const w of [w1, w2, w3, w4]) w.close(); await esp(60);
    for (const t of [beto, dani]) await api('avisos', { leer: true }, t); }

  // Salas: pedir permiso
  const h = await ws(ana), b = await ws(beto), c = await ws(caro), d = await ws(dani), sala = w => w.ult('sala')?.sala;
  h.en({ t: 'crear', nombre: 'De Ana', civ: 'maya', color: 'rojo', bots: 0, impone: true }); await esp(80); const codigo = sala(h).codigo;
  ok('sola, la mesa espera a otra persona y a dos bots', sala(h).bots === 2, sala(h));
  // La lista: qué se ve de una sala antes de entrar.
  const enLista = w => (w.ult('salas')?.salas || []).find(x => x.codigo === codigo);
  let li = enLista(b); ok('la lista dice quién está, los logros y las skins de todos', li.gente.length === 1 && li.gente[0].civ === 'maya' && li.gente[0].color === 'rojo' && li.logros.length && li.aspecto && li.aspecto.retrato === null && !('usuario' in li.gente[0]), li);
  ok('un amigo adentro se señala, y solo a sus amigos', li.amigos?.length === 1 && !enLista(d).amigos?.length, [li, enLista(d)]);
  h.en({ t: 'civ', civ: 'roma' }); h.en({ t: 'color', color: 'verde' }); await esp(80); li = enLista(b); ok('la lista sigue los cambios de imperio y de color', li.gente[0].civ === 'roma' && li.gente[0].color === 'verde', li);
  h.en({ t: 'nombre', nombre: '<b>Mesa</b> nueva' }); await esp(60); ok('el anfitrión le cambia el nombre', enLista(b).nombre === 'bMesa/b nueva' && sala(h).nombre === enLista(b).nombre, enLista(b));
  h.en({ t: 'nombre', nombre: '  ' }); await esp(60); ok('nunca queda sin nombre', !!sala(h).nombre, sala(h).nombre); h.en({ t: 'nombre', nombre: 'De Ana' }); h.en({ t: 'civ', civ: 'maya' }); h.en({ t: 'color', color: 'rojo' }); await esp(60);
  // En preparación: no se ve ni se entra hasta que el anfitrión la crea.
  const pz = await ws(caro); pz.en({ t: 'crear', nombre: 'Preparando', prepara: true, aprobar: false }); await esp(80); const cp = sala(pz).codigo, estaP = () => b.ult('salas').salas.some(x => x.codigo === cp);
  ok('en preparación no está en la lista', sala(pz).prepara === true && !estaP(), b.ult('salas'));
  b.en({ t: 'unirse', codigo: cp }); await esp(50); ok('ni se entra con el código', /preparando/.test(b.ult('error')?.texto) && sala(pz).jugadores.length === 1, b.ult('error'));
  pz.en({ t: 'opciones', op: { meta: 12 } }); await esp(50); pz.en({ t: 'publicar' }); await esp(80);
  ok('al crearla aparece, con lo que eligió', !sala(pz).prepara && estaP() && b.ult('salas').salas.find(x => x.codigo === cp).meta === 12, b.ult('salas')); pz.en({ t: 'salir' }); await esp(50);
  // El color preferido: si está libre es ese; si no, otro libre al azar.
  const pc = await ws(caro), pd = await ws(dani), tocaron = new Set(); pc.en({ t: 'crear', nombre: 'Colores', aprobar: false, civ: 'roma', color: 'azul' }); await esp(60); const cc = sala(pc).codigo, suColor = () => sala(pc).jugadores.at(-1).color;
  pd.en({ t: 'unirse', codigo: cc, civ: 'roma', color: 'verde' }); await esp(40); ok('entra con su color preferido', suColor() === 'verde', sala(pc)); pd.en({ t: 'salir' }); await esp(30);
  for (let i = 0; i < 14; i++) { pd.en({ t: 'unirse', codigo: cc, civ: 'roma', color: 'azul' }); await esp(25); tocaron.add(suColor()); pd.en({ t: 'salir' }); await esp(25); }
  ok('si está ocupado le toca otro al azar', !tocaron.has('azul') && tocaron.size > 1, [...tocaron]); pc.en({ t: 'salir' }); pc.close(); pd.close(); await esp(50);
  h.en({ t: 'iniciar' }); await esp(50); ok('una persona sola no puede empezar', !h.ult('iniciar') && /otra persona/.test(h.ult('error')?.texto), h.m);
  b.en({ t: 'unirse', codigo, civ: 'maya', color: 'rojo' }); await esp(80);
  ok('entrar espera el permiso', b.ult('pidiendo')?.nombre === 'De Ana' && !b.ult('sala') && sala(h).jugadores.length === 1, b.m);
  ok('el anfitrión ve quién es', sala(h).piden[0].usuario === 'beto' && sala(h).piden[0].partidas === 0 && !('id' in sala(h).piden[0]), sala(h).piden);
  b.en({ t: 'admitir', asiento: sala(h).piden[0].asiento, si: true }); await esp(50); ok('no se acepta a sí mismo', !b.ult('sala'));
  h.en({ t: 'admitir', asiento: sala(h).piden[0].asiento, si: true }); await esp(80);
  ok('dos personas: dos bots, y no se pueden sacar', sala(h).bots === 2); h.en({ t: 'bots', n: 0 }); await esp(40); ok('siempre de 4', sala(h).bots === 2);
  ok('aceptado: adentro', sala(b)?.jugadores.length === 2 && !sala(h).piden.length && sala(b).impone === true, b.m);
  ok('mismo imperio, distinto color', sala(h).jugadores.every(j => j.civ === 'maya') && sala(h).jugadores[0].color === 'rojo' && sala(h).jugadores[1].color !== 'rojo', sala(h).jugadores);
  ok('los pedidos los ve solo el anfitrión', !('piden' in sala(b)) && !('invitados' in sala(b)), sala(b));
  b.en({ t: 'color', color: 'rojo' }); await esp(50); ok('no se puede tomar el color de otro', sala(h).jugadores[1].color !== 'rojo', sala(h).jugadores);
  d.en({ t: 'unirse', codigo }); await esp(60); h.en({ t: 'admitir', asiento: sala(h).piden[0].asiento, si: false }); await esp(60); ok('rechazado', /prefirió/.test(d.ult('negado')?.texto) && !d.ult('sala'), d.m);
  d.en({ t: 'unirse', codigo }); await esp(60); ok('no puede insistir', d.ult('error') && !sala(h).piden.length, d.m);
  // Invitar por nombre
  b.en({ t: 'invitar', usuario: 'caro' }); await esp(50); ok('solo el anfitrión invita', !(await avisos(caro)).some(x => x.tipo === 'sala'));
  h.en({ t: 'invitar', usuario: 'caro' }); h.en({ t: 'invitar', usuario: 'nadie' }); await esp(80);
  l = await avisos(caro); ok('invitación con su aviso, al instante', l[0].tipo === 'sala' && l[0].codigo === codigo && l[0].vale && l[0].de.usuario === 'ana' && !!c.ult('aviso') && sala(h).invitados.join() === 'caro', l);
  r = await api('amigos', {}, ana); ok('se ve dónde está cada amigo', r.amigos.find(x => x.usuario === 'beto').estado === 'sala' && r.amigos.find(x => x.usuario === 'caro').estado === 'linea', r.amigos);
  const ve = async u => (await api('amigos', {}, ana)).amigos.find(x => x.usuario === u).estado, cuantos = async () => (await api('avisos', {}, ana)).gente.estan, eran = await cuantos();
  r = await api('presencia', { cual: 'ocupado' }, caro); ok('ocupado', r.yo.presencia === 'ocupado' && await ve('caro') === 'ocupado' && await cuantos() === eran, r);
  r = await api('presencia', { cual: 'oculto' }, caro); ok('escondido figura como no conectado y no se cuenta', r.yo.presencia === 'oculto' && await ve('caro') === null && await cuantos() === eran - 1, r); ok('el estado elegido no se le dice a nadie', !JSON.stringify(await api('ficha', { usuario: 'caro' }, ana)).includes('oculto'));
  await api('presencia', { cual: 'oculto' }, beto); ok('tampoco en una sala', await ve('beto') === null); await api('presencia', { cual: '' }, beto); ok('un estado inventado no', (await api('presencia', { cual: 'xx' }, caro)).s === 400 && (await api('presencia', {}, caro)).s === 400);
  ok('meditar es solo del administrador', (await api('presencia', { cual: 'meditando' }, caro)).s === 400); base(b => b.prepare("UPDATE usuarios SET presencia = 'meditando' WHERE usuario = 'caro'").run()); ok('sin serlo, vale como ocupado', await ve('caro') === 'ocupado');
  base(b => b.prepare("UPDATE usuarios SET rol = 'admin' WHERE usuario = 'caro'").run()); r = await api('presencia', { cual: 'meditando' }, caro); ok('el administrador medita', r.yo.presencia === 'meditando' && await ve('caro') === 'meditando', r); base(b => b.prepare("UPDATE usuarios SET rol = 'jugador' WHERE usuario = 'caro'").run());
  await api('presencia', { cual: '' }, caro); ok('y vuelve', await ve('caro') === 'linea');
  c.en({ t: 'unirse', codigo, civ: 'maya' }); await esp(80); ok('el invitado entra sin esperar', sala(c)?.jugadores.length === 3 && sala(h).bots === 1, c.m);
  d.en({ t: 'unirse', codigo }); h.en({ t: 'invitar', usuario: 'dani' }); await esp(60); d.en({ t: 'unirse', codigo }); await esp(80); ok('invitar levanta el rechazo', sala(d)?.jugadores.length === 4 && sala(h).bots === 0, d.m);
  ok('cuatro del mismo imperio pueden, y los colores no se repiten', new Set(sala(h).jugadores.map(j => j.color)).size === 4, sala(h).jugadores);
  ok('sala llena: la invitación ya no vale', !(await avisos(caro))[0].vale);
  d.en({ t: 'salir' }); await esp(50); h.en({ t: 'aprobar', si: false }); await esp(40); d.en({ t: 'unirse', codigo }); await esp(60); ok('sin aprobación entran solos', sala(h).jugadores.length === 4, sala(h));
  const deDani = () => sala(h).jugadores.find(j => j.usuario === 'dani');
  b.en({ t: 'quitar', asiento: deDani().asiento }); h.en({ t: 'quitar', asiento: sala(h).anfitrion }); await esp(50); ok('solo el anfitrión saca gente, y no a sí mismo', sala(h).jugadores.length === 4, sala(h));
  h.en({ t: 'quitar', asiento: deDani().asiento }); await esp(60); ok('sacado: su lugar es de un bot', /sacó/.test(d.ult('fuera')?.texto) && !deDani() && sala(h).bots === 1, d.m);
  d.en({ t: 'unirse', codigo }); await esp(60); ok('no vuelve solo, aunque la sala no pida permiso', !deDani(), sala(h));
  h.en({ t: 'invitar', usuario: 'dani' }); await esp(50); d.en({ t: 'unirse', codigo }); await esp(60); ok('si lo invitan, vuelve', !!deDani(), d.m);
  d.en({ t: 'salir' }); h.en({ t: 'aprobar', si: true }); await esp(50);
  // Con gente adentro, las condiciones cambian solo si aceptan todos
  { const lee = w => sala(w), cambio = w => w.ult('cambio'), prop = () => lee(b).propuesta, vota = (w, si, id = prop()?.id) => w.en({ t: 'votar', id, si });
    ok('la gente ve las skins que valen para todos', 'aspecto' in lee(b));
    const reglas = JSON.stringify(lee(h).op); h.en({ t: 'opciones', op: { meta: 12 } }); h.en({ t: 'impone', si: false }); await esp(60);
    ok('con gente no se cambia de una', JSON.stringify(lee(b).op) === reglas && lee(b).impone === true && /aceptar todos/.test(h.ult('error')?.texto), lee(b));
    b.en({ t: 'proponer', op: { meta: 12 } }); await esp(40); ok('solo el anfitrión propone', !prop());
    const op = { ...lee(h).op, meta: 12, segundos: 120 }; h.en({ t: 'proponer', op, impone: false }); await esp(60);
    ok('todos ven la propuesta y la sala sigue igual', prop()?.op.meta === 12 && prop().impone === false && lee(c).propuesta && JSON.stringify(lee(c).op) === reglas, lee(b));
    const antes = h.m.filter(m => m.t === 'iniciar').length; h.en({ t: 'iniciar' }); await esp(50); ok('no se empieza con un cambio en el aire', h.m.filter(m => m.t === 'iniciar').length === antes && /esperando respuesta/.test(h.ult('error')?.texto));
    vota(h, true); vota(b, true, 9999); await esp(50); ok('el anfitrión no vota, y el voto es para esa propuesta', !prop().aceptan.length, prop());
    vota(b, true); await esp(50); ok('con uno solo no alcanza', prop()?.aceptan.length === 1 && JSON.stringify(lee(h).op) === reglas, lee(h));
    vota(c, false); await esp(50); ok('con un no, queda como estaba', !prop() && JSON.stringify(lee(b).op) === reglas && lee(b).impone === true && cambio(h).si === false && /Caro no aceptó/.test(cambio(h).texto), cambio(h));
    h.en({ t: 'proponer', op, impone: false }); await esp(50); vota(b, true); vota(c, true); await esp(60); ok('si aceptan todos, cambia', !prop() && lee(b).op.meta === 12 && lee(b).op.segundos === 120 && lee(b).impone === false && cambio(b).si === true, lee(b));
    h.en({ t: 'proponer', op: { ...op, meta: 9 }, impone: false }); await esp(50); h.en({ t: 'despropone' }); await esp(50); ok('el anfitrión lo puede retirar', !prop() && lee(b).op.meta === 12, lee(b));
    const d2 = await ws(dani); h.en({ t: 'invitar', usuario: 'dani' }); await esp(50); d2.en({ t: 'unirse', codigo }); await esp(60);
    h.en({ t: 'proponer', op: { ...op, meta: 9 }, impone: false }); await esp(50); vota(b, true); vota(c, true); await esp(50); ok('falta quien entró después', !!prop());
    d2.en({ t: 'salir' }); await esp(60); ok('si se va el que faltaba, ya aceptaron todos', !prop() && lee(b).op.meta === 9, lee(b)); d2.close(); }
  // A solas se cambia libremente, y a quien esperaba para entrar se le avisa
  { const s1 = await ws(A), q = await ws(dani); s1.en({ t: 'crear', impone: true, skins: { mar: 'lava' } }); await esp(60); const cod = sala(s1).codigo;
    q.en({ t: 'unirse', codigo: cod }); await esp(50); s1.en({ t: 'opciones', op: { ...sala(s1).op, meta: 8 } }); await esp(60); ok('a solas cambia al instante, y quien esperaba se entera', sala(s1).op.meta === 8 && /cambió sus condiciones/.test(q.ult('negado')?.texto), q.m);
    s1.en({ t: 'aprobar', si: false }); await esp(40); q.en({ t: 'unirse', codigo: cod }); await esp(60); ok('entra viendo el mapa', sala(q).aspecto?.mar === 'lava', sala(q));
    s1.en({ t: 'skins', skins: { mar: 'hielo' } }); await esp(50); ok('el mapa tampoco se cambia de una', sala(q).aspecto.mar === 'lava' && sala(s1).aspecto.mar === 'lava');
    s1.en({ t: 'iniciar' }); await esp(60); ok('se juega con el mapa que aceptaron', q.ult('iniciar')?.humanos[0].skins.mar === 'lava', q.ult('iniciar')); s1.close(); q.close(); await esp(60); }
  h.en({ t: 'iniciar' }); await esp(60); r = await api('amigos', {}, beto); ok('en partida', r.amigos.find(x => x.usuario === 'ana').estado === 'partida', r.amigos);
  const e = crearPartida({ humanos: b.ult('iniciar').humanos, bots: b.ult('iniciar').bots, opciones: b.ult('iniciar').op });
  ok('la partida es de 4', e.jugadores.length === 4, e.jugadores.length);
  ok('la partida arranca con imperios repetidos y colores distintos', e.jugadores.filter(j => j.civ === 'maya').length >= 2 && new Set(e.jugadores.map(j => j.color)).size === e.jugadores.length, e.jugadores.map(j => [j.civ, j.color]));
  // Mirar la partida de un amigo
  { const w = await ws(caro), x = await ws(A), cod = sala(h).codigo, ve = () => w.ult('mirando');
    w.en({ t: 'ver', usuario: 'ana' }); await esp(60); ok('sin estado todavía no hay qué mirar', !ve() && !!w.ult('nover'), w.m);
    const en = crearPartida({ humanos: b.ult('iniciar').humanos, bots: b.ult('iniciar').bots, opciones: b.ult('iniciar').op }), k = Object.keys(en.jugadores[0].res);
    en.jugadores[0].res[k[1]] = 3; en.jugadores[0].res[k[2]] = 2; en.jugadores[0].cartas = [{ tipo: 'monumento', turno: 1 }]; en.ultimoRobo = { n: 1, ladron: 0, victima: 1, recurso: k[1] }; en.oferta = { de: 0, n: 1, resp: {}, oculta: { 1: true } }; en.fase = 'principal';
    const tapado = m => { const s = JSON.stringify(m.e), p = m.e.jugadores[0]; return p.res[k[0]] === 5 && !p.res[k[1]] && p.cartas.length === 1 && !s.includes('"monumento"') && !s.includes('"explorador"') && m.e.ultimoRobo.recurso === null && !m.e.oferta.oculta && m.e.mazo.length === en.mazo.length && m.e.mazo.every(q => q === null); };
    h.en({ t: 'estado', e: en }); await esp(80);
    x.en({ t: 'ver', usuario: 'ana' }); await esp(60); ok('quien no es amigo no mira', !x.ult('mirando') && /tus amigos/.test(x.ult('nover')?.texto), x.m);
    ok('caro es parte de la partida: no la mira', !ve());
    await api('amistad', { usuario: 'ana', que: 'pedir' }, A); await api('amistad', { usuario: 'admin', que: 'aceptar' }, ana); const adm = (await api('yo', {}, A)).yo.usuario; await api('amistad', { usuario: adm, que: 'aceptar' }, ana);
    x.en({ t: 'ver', usuario: 'ana' }); await esp(80); const m = x.ult('mirando'); ok('un amigo mira, con lo oculto tapado', !!m && m.lugar >= 0 && tapado(m), x.m.slice(-3));
    ok('los que juegan se enteran', !!h.ult('miran')?.nombre && !!b.ult('miran'), h.m.slice(-3));
    h.en({ t: 'estado', e: en }); h.en({ t: 'ev', ev: 'son', n: 'pueblo' }); await esp(80); ok('le llega lo que va pasando, siempre tapado', tapado(x.ult('estado')) && x.ult('ev')?.n === 'pueblo' && b.ult('estado').e.jugadores[0].res[k[1]] === 3, x.m.slice(-2));
    const n = b.m.length, nh = h.m.length; x.en({ t: 'accion', id: 1, a: { t: 'terminar' } }); x.en({ t: 'estado', e: { fase: 'fin' } }); x.en({ t: 'resultado', r: {} }); x.en({ t: 'unirse', codigo: cod }); await esp(80); ok('mirar no deja tocar nada', b.m.length === n && h.m.length === nh, h.m.slice(nh));
    ok('se mira con el mapa del admin', m.admin === m.e.jugadores.findIndex(j => j.nombre === 'Ana' || j.nombre === h.ult('sala').sala.jugadores.find(y => y.asiento === h.ult('sala').sala.anfitrion).nombre), m.admin);
    ok('los que juegan ven quién mira, y solo el admin manda', h.ult('mirones').lista.length === 1 && h.ult('mirones').manda && b.ult('mirones').lista.length === 1 && !b.ult('mirones').manda, [h.ult('mirones'), b.ult('mirones')]);
    x.en({ t: 'reaccion', cara: 'risa', skins: { risa: 'orcos' } }); x.en({ t: 'reaccion', cara: 'triste' }); await esp(60); const re = h.m.filter(q => q.t === 'reaccion'); ok('la carita de quien mira les llega a todos, de a una', re.length === 1 && re[0].cara === 'risa' && !!re[0].nombre && b.ult('reaccion') && x.ult('reaccion'), re);
    b.en({ t: 'reaccion', cara: 'risa' }); await esp(1250); x.en({ t: 'reaccion', cara: 'constructor' }); await esp(50); ok('solo caritas de verdad y de quien mira', h.m.filter(q => q.t === 'reaccion').length === 1);
    x.en({ t: 'salir' }); await esp(40); ok('al irse sale de la lista', !h.ult('mirones').lista.length); const cuantos = x.m.filter(q => q.t === 'estado').length; h.en({ t: 'estado', e: en }); await esp(60); ok('al irse deja de recibirla', x.m.filter(q => q.t === 'estado').length === cuantos);
    const avisados = h.m.filter(q => q.t === 'miran').length; x.en({ t: 'ver', usuario: 'ana' }); await esp(60); ok('si vuelve no se avisa otra vez', h.m.filter(q => q.t === 'miran').length === avisados && x.ult('mirando'));
    { const id = h.ult('mirones').lista[0].id, va = x.m.length; b.en({ t: 'echar', id }); x.en({ t: 'echar', id }); await esp(60); ok('un jugador que no es admin no saca a nadie', x.m.length === va && h.ult('mirones').lista.length === 1);
      h.en({ t: 'echar', id }); await esp(60); const no = x.ult('nover'); ok('el admin saca a quien mira', no?.echado && /te sacó/.test(no.texto) && !h.ult('mirones').lista.length, no);
      const es = x.m.filter(q => q.t === 'estado').length, vi = x.m.filter(q => q.t === 'mirando').length; h.en({ t: 'estado', e: en }); x.en({ t: 'ver', usuario: 'ana' }); await esp(80); ok('ya no recibe la partida ni puede volver a mirarla', x.m.filter(q => q.t === 'estado').length === es && x.m.filter(q => q.t === 'mirando').length === vi && /no te deja/.test(x.ult('nover').texto), x.ult('nover')); }
    r = await api('avisos', {}, ana); ok('cuántos amigos están y cuántos esperan', r.gente.estan >= 2 && Number.isInteger(r.gente.piden), r.gente);
    r = await api('ficha', { usuario: 'ana' }, A); ok('la ficha dice que un amigo está jugando', r.estado === 'partida', r.estado); r = await api('ficha', { usuario: 'beto' }, A); ok('de quien no es amigo no se dice', r.estado === null, r.estado);
    await api('presencia', { cual: 'ocupado' }, ana); ok('ocupado, pero jugando se ve igual', (await api('ficha', { usuario: 'ana' }, A)).estado === 'partida');
    await api('presencia', { cual: 'oculto' }, ana); ok('escondido, la ficha no dice que juega', (await api('ficha', { usuario: 'ana' }, A)).estado === null); const zz = await ws(A); await esp(60); zz.en({ t: 'ver', usuario: 'ana' }); await esp(80); ok('ni se puede mirar su partida', !zz.ult('mirando') && !!zz.ult('nover'), zz.m); zz.close(); await api('presencia', { cual: '' }, ana);
    w.close(); x.close(); await esp(40); await api('amistad', { usuario: 'ana', que: 'quitar' }, A); }
  // Quien espera y se va, o la sala que se cierra
  const g = await ws(dani), h2 = await ws(A); h2.en({ t: 'crear' }); await esp(60); const otra = sala(h2).codigo;
  g.en({ t: 'unirse', codigo: otra }); await esp(50); g.en({ t: 'salir' }); await esp(50); ok('retira su pedido', !sala(h2).piden.length);
  g.en({ t: 'unirse', codigo: otra }); await esp(50); g.close(); await esp(60); ok('si se corta, el pedido se va', !sala(h2).piden.length);
  const g2 = await ws(dani); g2.en({ t: 'unirse', codigo: otra }); await esp(50); const deja = b.ult('sala'); b.en({ t: 'salir' }); await esp(40); b.en({ t: 'abandonar', codigo: deja.sala.codigo, llave: deja.llave }); await esp(40); const b2 = await ws(beto); h2.en({ t: 'aprobar', si: false }); await esp(40); b2.en({ t: 'unirse', codigo: otra }); await esp(50); h2.en({ t: 'iniciar' }); await esp(60); ok('si empieza la partida, se le avisa', /empezó/.test(g2.ult('negado')?.texto), g2.m);
  for (const w of [h, b, c, d, h2, g2, b2]) w.close();

  // Novedades del juego: una vez, a quien entró hace poco
  { const nov = async (t, x = { novedades: true }) => (await api('avisos', x, t)).lista.filter(a => a.tipo === 'novedad');
    ok('una base nueva no avisa novedades viejas', !(await nov(ana)).length);
    base(q => { q.exec('DELETE FROM novedades'); q.exec("UPDATE usuarios SET visto = 1000 WHERE usuario = 'caro'"); });
    await apagar(); await prender();
    const una = await nov(ana); ok('novedad avisada', una.map(a => a.cual).sort().join() === 'dados,detres,invita' && !una.some(a => a.visto), una);
    ok('no a quien hace mucho que no entra', !(await nov(caro)).length);
    ok('una página vieja no la recibe ni la da por leída', !(await nov(ana, { leer: true })).length && !(await nov(ana))[0].visto);
    await apagar(); await prender(); ok('no se repite al reiniciar', (await nov(ana)).length === 3);
    await nov(ana, { leer: true, novedades: true }); ok('y se lee', (await nov(ana)).every(a => a.visto));
    base(q => q.exec("DELETE FROM novedades WHERE cual = 'invita'")); await apagar(); await prender(); ok('una nueva no repite las anteriores', (await nov(ana)).map(a => a.cual).sort().join() === 'dados,detres,invita,invita'); }

  // Objetos retirados
  const O = 'ficha:roma', precio = OBJETOS[O].precio, rep = RAREZAS[OBJETOS[O].rareza].repetido;
  await api('comprar', { objeto: O }, ana); await api('comprar', { objeto: O }, beto); await api('vestir', { skins: { ficha: 'roma' } }, ana);
  base(q => q.prepare("INSERT INTO repetidos (usuario, objeto, n) SELECT id, ?, 2 FROM usuarios WHERE usuario = 'beto'").run(O));
  r = await api('retirar', { objeto: O, si: true }, ana); ok('un jugador no retira nada', r.s === 403, r);
  r = await api('retirar', { objeto: O, si: true }, A); ok('retirar', r.retirados.join() === O && !r.duenios[O], r);
  await api('retirar', { objeto: O, si: true }, A);
  r = await api('yo', {}, ana); ok('devuelve el 100 %, una sola vez', r.yo.hexans === BIENVENIDA && !r.yo.objetos.includes(O) && !r.yo.skins?.ficha, r.yo);
  r = await api('yo', {}, beto); ok('y las copias a su valor (menos lo que pagó por abandonar)', r.yo.hexans === BIENVENIDA - PREMIOS.sala.abandono + 2 * rep && !r.yo.repetidos.length, [r.yo.hexans, rep, precio]);
  l = await avisos(ana); ok('con su aviso', l[0].tipo === 'retiro' && l[0].objeto === O && l[0].polvo === precio, l);
  r = await api('comprar', { objeto: O }, ana); ok('no se puede crear', r.s === 409, r);
  r = await api('mercado', { objeto: O, si: true }, A); ok('no se prende como si estuviera apagado', r.s === 409, r);
  r = await api('retirar', { objeto: O, si: false }, A); ok('reponer', !r.retirados.length && !r.yo.apagados.includes(O), r);
  let n = 0; for (const o of Object.values(OBJETOS).filter(x => x.rareza === 'legendario')) { r = await api('retirar', { objeto: o.id, si: true }, A); if (r.s !== 409) n++; }
  ok('quedan los justos para los cofres', Object.values(OBJETOS).filter(x => x.rareza === 'legendario').length - n === COFRE.objetos, n);
  // Un objeto que se borra del código: al arrancar se devuelve con su último costo.
  await apagar();
  base(q => { q.exec("INSERT INTO catalogo (objeto, precio, repetido) VALUES ('mar:viejo', 900, 60)"); q.exec("INSERT INTO objetos (usuario, objeto, origen, cuando) SELECT id, 'mar:viejo', 'cofre', 1 FROM usuarios WHERE usuario = 'dani'"); });
  await prender(); r = await api('yo', {}, dani); ok('borrado del código: también se devuelve', r.yo.hexans === BIENVENIDA + 900 && !r.yo.objetos.length, r.yo);
  await apagar(); await prender(); r = await api('yo', {}, dani); ok('y no se repite en el próximo arranque', r.yo.hexans === BIENVENIDA + 900, r.yo);

  // Sesiones y borrar la cuenta
  const ana2 = (await api('entrar', { usuario: 'ana', clave })).token;
  r = await api('sesiones', {}, ana2); ok('cuenta las sesiones', r.n === 2, r); r = await api('sesiones', { cerrar: true }, ana2); ok('cierra las demás', r.n === 1 && (await api('yo', {}, ana)).s === 401, r);
  const j = (civ, puntos, gano) => ({ nombre: 'Bot', civ, color: 'rojo', puntos, gano, logros: [] });
  await api('partida', { clave: 'partida-100', r: { meta: 10, turnos: 5, segundos: 100, jugadores: [j('roma', 10, true), j('china', 4, false)] } }, ana2);
  r = await api('borrar', { clave, confirma: 'si' }, ana2); ok('borrar pide la palabra', r.s === 400, r);
  r = await api('borrar', { clave: 'otra-cosa-mal', confirma: 'borrar' }, ana2); ok('y la clave', r.s === 400, r);
  r = await api('borrar', { clave, confirma: 'Borrar' }, A); ok('el único administrador no se borra', r.s === 409, r);
  r = await api('borrar', { clave, confirma: 'Borrar' }, ana2); ok('borra', r.s === 200, r);
  ok('no queda nada suyo', (await api('yo', {}, ana2)).s === 401 && (await api('entrar', { usuario: 'ana', clave })).s === 401 && (await api('ficha', { usuario: 'ana' }, beto)).s === 404 && !(await api('amigos', {}, beto)).amigos.length);
  ok('en las partidas queda sin nombre', base(q => q.prepare("SELECT nombre, usuario FROM lugares WHERE lugar = 0").get()).nombre === 'Jugador');
  // Un administrador borra una cuenta: no mientras juega, y al borrarla se corta su conexión
  { const vera = await crear('vera', { acepto: true, mayor: true }), id = (await api('usuarios', {}, A)).usuarios.find(x => x.usuario === 'vera').id, quitar = () => api('quitar', { id, clave }, A);
    const v = await ws(vera), k = await ws(A); let corto = false; v.on('close', () => { corto = true; });
    k.en({ t: 'crear', aprobar: false }); await esp(60); v.en({ t: 'unirse', codigo: sala(k).codigo }); await esp(60); k.en({ t: 'iniciar' }); await esp(60); v.en({ t: 'listo' }); k.en({ t: 'listo' }); await esp(80);
    r = await api('ficha', { usuario: 'vera' }, A); ok('vera juega', !!v.ult('iniciar'), [r, v.m.map(m => m.t), k.m.at(-1)]);
    r = await quitar(); ok('no se borra a quien está jugando', r.s === 409 && !corto, r);
    k.en({ t: 'salir' }); v.en({ t: 'salir' }); await esp(80); k.close(); v.close(); await esp(80); r = await quitar();
    if (r.s === 409) ok('tampoco si puede volver a su partida', !!(await api('avisos', {}, vera)).curso, r); else ok('después sí', r.s === 200, r);
    const nora = await crear('nora'), w = await ws(nora); let fin = false; w.on('close', () => { fin = true; }); await esp(60);
    r = await api('quitar', { id: (await api('usuarios', {}, A)).usuarios.find(x => x.usuario === 'nora').id, clave }, A); await esp(120); ok('al borrarla se corta su conexión', r.s === 200 && fin, r); }
} catch (e) { mal++; console.log(e); }
await apagar();
fs.rmSync(dir, { recursive: true, force: true });
if (mal) console.log(registro.replace(/alta=\S+/g, 'alta=(oculto)'));
console.log(mal ? `${mal} CON FALLAS` : 'OK');
process.exit(mal ? 1 : 0);
