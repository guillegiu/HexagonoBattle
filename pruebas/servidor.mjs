// Prueba el servidor de verdad (cuentas, tienda, salas y reconexión) con una base temporal que se borra al terminar.
// Uso: node pruebas/servidor.mjs

import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { WebSocket } from 'ws';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { planoDe } from '../src/juego/plano.js';
import { crearPartida } from '../src/juego/reglas.js';
import { OBJETOS, RAREZAS, COFRE, BIENVENIDA, PREMIOS } from '../src/juego/catalogo.js';

const RAIZ = path.resolve(import.meta.dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hex-prueba-')), PUERTO = 5391;
const esp = ms => new Promise(r => setTimeout(r, ms));
let registro = '', mal = 0;
const srv = spawn(process.execPath, [path.join(RAIZ, 'servidor/produccion.mjs')], { env: { ...process.env, PORT: PUERTO, DATOS: dir, COFRES_CORTE: '1', GRACIA_ESPERA_MS: 900, GRACIA_MANDO_MS: 900, GRACIA_VACIA_MS: 2500, OCULTO_MS: 500, PLAZO_LISTOS_MS: 700 } });
srv.stdout.on('data', d => { registro += d; }); srv.stderr.on('data', d => { registro += d; });
const ok = (nombre, si, x = '') => { if (!si) mal++; console.log(si ? 'bien' : 'MAL ', nombre, si ? '' : JSON.stringify(x).slice(0, 400)); };
const api = async (que, d = {}, t = null, cab = {}) => { const r = await fetch(`http://127.0.0.1:${PUERTO}/api/${que}`, { method: 'POST', body: JSON.stringify(d), headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}), ...cab } }); return { s: r.status, ...await r.json() }; };
const ws = async t => {
  const w = new WebSocket(`ws://127.0.0.1:${PUERTO}/salas`); w.m = [];
  w.on('message', d => w.m.push(JSON.parse(d))); w.on('error', () => {});
  await new Promise(r => w.on('open', r));
  w.en = x => w.send(JSON.stringify(x)); w.ult = k => w.m.findLast(m => m.t === k);
  if (t) w.en({ t: 'soy', token: t });
  return w;
};

try {
  for (let i = 0; i < 40 && !registro.includes('en el puerto'); i++) await esp(100);
  const clave = 'solo-para-la-prueba';
  const A = (await api('alta', { alta: registro.match(/#alta=(\S+)/)[1], clave })).token;
  const crear = async usuario => (await api('alta', { alta: (await api('invitar', { usuario }, A)).alta, clave, nombre: usuario[0].toUpperCase() + usuario.slice(1) })).token;
  const [ana, beto, caro] = [await crear('ana'), await crear('beto'), await crear('caro')];
  let r, antes;

  // Tienda
  r = await api('yo', {}, ana); ok('bienvenida', r.yo.hexans === BIENVENIDA && r.yo.objetos.length === 0, r);
  r = await api('comprar', { objeto: 'civ:orcos' }, ana); ok('sin saldo no compra', r.s === 409 && /faltan/.test(r.error), r);
  r = await api('yo', {}, ana); ok('y no queda nada a medias', r.yo.hexans === BIENVENIDA && r.yo.objetos.length === 0, r);
  r = await api('comprar', { objeto: '__proto__' }, ana); ok('objeto inventado', r.s === 404, r);
  const [x, y] = await Promise.all([api('comprar', { objeto: 'ficha:roma' }, ana), api('comprar', { objeto: 'ficha:roma' }, ana)]);
  ok('doble clic compra una vez', [x.s, y.s].sort().join() === '200,409', [x, y]);
  r = await api('yo', {}, ana); ok('cobra una vez', r.yo.hexans === BIENVENIDA - OBJETOS['ficha:roma'].precio, r);
  // Los cofres del alta y el de cada semana
  const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite'), dbs = new DatabaseSync(path.join(dir, 'cuentas.db')); dbs.exec('PRAGMA busy_timeout = 3000');
  const atras = (n, u) => dbs.prepare('UPDATE usuarios SET diacofre = diacofre - ? WHERE usuario = ?').run(n, u), deCofre = async t => (await api('avisos', {}, t)).lista.filter(a => a.tipo === 'cofre');
  r = await api('yo', {}, ana); ok('tres cofres gratis al crear la cuenta', r.yo.cofres === COFRE.alta && COFRE.alta === 3 && r.yo.proximo - Date.now() > 6 * 86400000 && r.yo.proximo - Date.now() <= 7 * 86400000, r.yo);
  ok('y no se repiten al volver a entrar', (await api('yo', {}, ana)).yo.cofres === COFRE.alta);
  ok('con su aviso', (await deCofre(ana)).map(a => a.n).join() === '3');
  dbs.prepare("UPDATE usuarios SET cofres = 1 WHERE usuario = 'ana'").run();
  antes = r.yo.hexans; const dos = await Promise.all([api('cofre', {}, ana), api('cofre', {}, ana)]);
  ok('se abre una sola vez y no cuesta polvo', dos.map(x => x.s).sort().join() === '200,409' && dos.some(x => x.s === 200 && x.yo.cofres === 0 && x.yo.hexans === antes && x.salen.length === COFRE.objetos), dos.map(x => x.error));
  ok('abierto, el aviso se va', !(await deCofre(ana)).length);
  atras(6, 'ana'); ok('a los seis días todavía no llega otro', (await api('yo', {}, ana)).yo.cofres === 0);
  atras(1, 'ana'); r = await api('yo', {}, ana); ok('a los siete sí', r.yo.cofres === 1 && r.yo.proximo > Date.now(), r.yo);
  atras(17, 'ana'); r = await api('avisos', {}, ana); ok('se juntan los de las semanas sin entrar, en un solo aviso', (await api('yo', {}, ana)).yo.cofres === 3 && (await deCofre(ana)).map(a => a.n).join() === '3', r.lista);
  atras(500, 'ana'); r = await api('yo', {}, ana); ok('hasta el máximo', r.yo.cofres === COFRE.guardados, r.yo.cofres);
  // Lo que le tocó por azar se va: lo que sigue cuenta con que solo tenga la ficha que compró.
  for (const t of ['objetos', 'repetidos']) dbs.prepare(`DELETE FROM ${t} WHERE usuario = (SELECT id FROM usuarios WHERE usuario = 'ana') AND ${t === 'objetos' ? "objeto <> 'ficha:roma'" : '1'}`).run();
  dbs.close();
  r = await api('vestir', { skins: { mar: 'lava', dado: 'romanooro' } }, A); ok('el administrador usa todo el catálogo', Object.keys(OBJETOS).every(o => r.yo.objetos.includes(o)) && r.yo.skins.mar === 'lava' && r.yo.skins.dado === 'romanooro', r.yo.skins);
  { const b = new DatabaseSync(path.join(dir, 'cuentas.db')), { n } = b.prepare("SELECT COUNT(*) AS n FROM objetos WHERE usuario IN (SELECT id FROM usuarios WHERE rol = 'admin')").get(); b.close(); ok('pero no queda guardado como dueño', n === 0, n); }
  r = await api('vestir', { skins: { retrato: 'tortuga' } }, A); ok('la tortuga es del administrador', r.yo.objetos.includes('retrato:tortuga') && r.yo.skins?.retrato === 'tortuga', r.yo.skins);
  await api('vestir', { skins: {} }, A);
  r = await api('recargar', { paquete: 'boveda' }, A); ok('el polvo no se compra, ni siendo administrador', r.s === 404, r);
  r = await api('cofre', {}, beto); ok('lo que sale queda en la colección', r.salen.length === COFRE.objetos && r.yo.hexans === BIENVENIDA && r.yo.objetos.length === 5 && r.salen.every(o => o.nuevo), r);
  ok('lo que sale de un cofre figura como nuevo', r.yo.nuevos.length === COFRE.objetos && r.salen.every(o => r.yo.nuevos.includes(o.id)), r.yo.nuevos);
  { const [uno, ...resto] = r.yo.nuevos; await api('vistos', { objetos: [uno, 'no:existe', 7] }, beto); const y = (await api('yo', {}, beto)).yo; ok('al mirarlo deja de ser nuevo, y el resto sigue', !y.nuevos.includes(uno) && y.nuevos.length === resto.length && y.objetos.includes(uno), y.nuevos); }
  let repetidos = 0;
  const copias = () => r.yo.repetidos.reduce((s, x) => s + x.n, 0), vale = o => RAREZAS[OBJETOS[o].rareza].repetido;
  for (let i = 0; i < 60; i++) { r = await api('cofre', {}, A); repetidos += r.salen.filter(o => !o.nuevo).length; }
  ok('cofres del administrador, gratis, y los repetidos quedan guardados', r.yo.hexans === BIENVENIDA && repetidos > 50 && copias() === repetidos && new Set(r.yo.objetos).size === r.yo.objetos.length, [r.yo.hexans, copias(), repetidos]);
  const uno = r.yo.repetidos[0].objeto; antes = r.yo.hexans;
  r = await api('convertir', { objetos: [uno, uno, 'mar:inventado'] }, A); ok('convierte uno en polvo', r.yo.hexans === antes + vale(uno) && copias() === repetidos - 1, r.hechos);
  antes = r.yo.hexans; const resto = r.yo.repetidos.reduce((s, x) => s + x.n * vale(x.objeto), 0);
  const [c1, c2x] = await Promise.all([api('convertir', { todos: true }, A), api('convertir', { todos: true }, A)]);
  r = await api('yo', {}, A); ok('convierte todos, una sola vez', r.yo.hexans === antes + resto && !r.yo.repetidos.length && [c1.s, c2x.s].sort().join() === '200,409', [c1.s, c2x.s]);
  r = await api('convertir', { objetos: ['ficha:roma'] }, ana); ok('lo que no está repetido no se convierte', r.s === 409, r);
  // Control de mercado
  r = await api('mercado', { objeto: 'ficha:roma', si: false }, ana); ok('un jugador no maneja el mercado', r.s === 403, r);
  await api('vestir', { skins: { ficha: 'roma' } }, ana);
  r = await api('mercado', { objeto: 'ficha:roma', si: false }, A); ok('apagar un objeto', r.yo.apagados.join() === 'ficha:roma' && r.duenios['ficha:roma'] >= 1, r);
  r = await api('mercado', { objeto: 'toString', si: false }, A); ok('apagar algo inventado', r.s === 404, r);
  r = await api('yo', {}, ana); ok('apagado: sigue siendo suyo, no lo lleva puesto', r.yo.objetos.includes('ficha:roma') && r.yo.apagados.includes('ficha:roma') && !r.yo.skins?.ficha, r.yo);
  r = await api('vestir', { skins: { ficha: 'roma' } }, ana); ok('apagado: no se lo puede poner', !r.yo.skins?.ficha, r.yo);
  r = await api('comprar', { objeto: 'ficha:roma' }, caro); ok('apagado: no se crea', r.s === 409 && /disponible/.test(r.error), r);
  const legendarios = Object.values(OBJETOS).filter(o => o.rareza === 'legendario'); let apagadas = 0;
  for (const o of legendarios) { r = await api('mercado', { objeto: o.id, si: false }, A); if (!r.s || r.s === 200) apagadas++; }
  ok('quedan los justos de cada rareza', legendarios.length - apagadas === COFRE.objetos && r.s === 409, [apagadas, r]);
  const malos = new Set((await api('yo', {}, A)).yo.apagados); let salio = 0;
  for (let i = 0; i < 60; i++) { r = await api('cofre', {}, A); salio += r.salen.filter(o => malos.has(o.id)).length; if (r.salen.length !== COFRE.objetos) salio += 100; }
  ok('apagado: no sale en los cofres', salio === 0, salio);
  await api('convertir', { todos: true }, A);
  for (const o of malos) r = await api('mercado', { objeto: o, si: true }, A);
  ok('prender todo de nuevo', r.yo.apagados.length === 0, r.yo.apagados);
  r = await api('vestir', { skins: { ficha: 'roma', mar: 'lava', hex: { bosque: 'cerezos' } } }, ana); ok('viste solo lo suyo', r.yo.skins.ficha === 'roma' && !r.yo.skins.mar && !r.yo.skins.hex.bosque, r.yo);
  r = await api('vestir', { skins: { ficha: 'roma', retrato: 'tortuga' } }, ana); ok('nadie más se la puede poner', !r.yo.skins?.retrato && !r.yo.objetos.includes('retrato:tortuga'), r.yo.skins);
  r = await api('comprar', { objeto: 'retrato:tortuga' }, ana); ok('no se crea con polvo', r.s === 404, r);
  r = await api('editar', { civ: 'elfos' }, ana); ok('imperio que no tiene', r.s === 403, r);
  r = await api('ficha', { usuario: 'ana' }, beto); ok('perfil ajeno sin datos privados', r.jugador.nombre === 'Ana' && !('hexans' in r.jugador) && !JSON.stringify(r).includes('"clave"'), r);
  r = await api('jugadores', { texto: 'Ana' }, beto); ok('buscar por usuario', r.jugadores.length === 1 && r.jugadores[0].usuario === 'ana', r);
  for (const texto of ['', 'an', 'an%', '%%%', '___', 'ana beto']) { r = await api('jugadores', { texto }, beto); ok(`no encuentra con "${texto}"`, r.jugadores.length === 0, r); }
  r = await api('local', {}, null, { Origin: `http://127.0.0.1:${PUERTO}` }); ok('la entrada local no existe en internet', r.s === 404, r);

  // Salas
  const h = await ws(ana), b = await ws(beto), c = await ws(caro), nadie = await ws();
  nadie.en({ t: 'crear' }); await esp(50); ok('sin cuenta no se crea una sala', /cuenta/.test(nadie.ult('error')?.texto) && !nadie.ult('sala'), nadie.m);
  h.en({ t: 'crear', aprobar: false, nombre: 'Prueba', civ: 'elfos', privada: true, skins: { mar: 'lava', ficha: 'roma' }, bots: 1 }); await esp(80);
  const sala = () => h.ult('sala').sala, codigo = sala().codigo;
  ok('imperio ajeno no entra a la sala', sala().jugadores[0].civ !== 'elfos' && sala().jugadores[0].nombre === 'Ana', sala());
  c.en({ t: 'listar' }); c.en({ t: 'mirar', codigo }); await esp(60);
  ok('privada: fuera de la lista, visible con el código', !c.ult('salas').salas.length && c.ult('mirada').sala.nombre === 'Prueba', c.m);
  nadie.en({ t: 'unirse', codigo }); b.en({ t: 'unirse', codigo }); await esp(40); c.en({ t: 'unirse', codigo, civ: 'maya' }); await esp(80);
  ok('sin cuenta no se entra', nadie.m.filter(m => m.t === 'error').length === 2 && !nadie.ult('sala'), nadie.m); nadie.close();
  ok('tres en la sala', sala().jugadores.length === 3 && sala().jugadores[1].usuario === 'beto' && sala().jugadores[2].usuario === 'caro', sala());
  const llave = w => ({ t: 'volver', codigo, llave: w.ult('sala').llave });
  c.close(); await esp(80); ok('corte en la espera', sala().jugadores[2].ausente, sala());
  const c2 = await ws(caro); c2.en(llave(c)); await esp(80); ok('vuelve a la espera', sala().jugadores.length === 3 && !sala().jugadores[2].ausente, sala());
  h.en({ t: 'iniciar' }); await esp(60); h.en({ t: 'estado', e: { n: 1 } }); await esp(60);
  ok('el puerto propio lo decide el servidor', b.ult('iniciar').humanos.every(x => typeof x.puerto === 'boolean'), b.ult('iniciar').humanos);
  ok('los skins viajan filtrados', JSON.stringify(b.ult('iniciar').humanos[0].skins).includes('roma') && !b.ult('iniciar').humanos[0].skins.mar, b.ult('iniciar').humanos[0]);
  b.close(); await esp(60); ok('el anfitrión se entera del corte', !!h.ult('salio'));
  const b2 = await ws(beto); b2.en(llave(b)); await esp(60);
  ok('el invitado vuelve a su lugar', b2.ult('volviste').e.n === 1 && !b2.ult('volviste').manda && h.ult('volvio').asiento === b.ult('sala').tu, b2.m);
  const malo = await ws(); malo.en({ t: 'volver', codigo, llave: 'cualquiera' }); await esp(50); ok('sin la llave no se entra', !!malo.ult('novuelve')); malo.close();
  h.close(); await esp(60); ok('se espera al anfitrión', !!b2.ult('espera') && !b2.ult('mando'));
  const h2 = await ws(ana); h2.en(llave(h)); await esp(60); ok('el anfitrión vuelve y la sigue llevando', h2.ult('volviste').manda && !!b2.ult('sigue'), h2.m);
  h2.en({ t: 'estado', e: { n: 2 } }); await esp(40); h2.close(); await esp(1700);
  ok('si no vuelve, la toma otro', b2.ult('mando')?.e.n === 2 && c2.ult('sigue')?.nombre === 'Beto', b2.m.slice(-3));
  const h3 = await ws(ana); h3.en(llave(h)); await esp(60); ok('y si vuelve después, entra como invitado', h3.ult('volviste') && !h3.ult('volviste').manda, h3.m);
  const j = (civ, puntos, gano, logros = []) => ({ nombre: 'Bot', civ, color: 'rojo', puntos, gano, logros, obra: { pueblos: 3, ciudades: 2, caminos: 9, reliquias: 1, caballeros: 500 } });
  const res = { meta: 10, turnos: 50, segundos: 1500, mapa: planoDe(crearPartida({ civ: 'roma' })), jugadores: [j('roma', 6, false), j('china', 10, true, ['ruta']), j('maya', 7, false), j('india', 3, false)] };
  // La partida sigue si quien la lleva pasa a otra aplicación.
  h3.m.length = 0; b2.en({ t: 'late' }); await esp(40); ok('contesta que la conexión sigue viva', b2.m.at(-1).t === 'late', b2.m.at(-1));
  b2.en({ t: 'oculto', si: true }); await esp(200); b2.en({ t: 'oculto', si: false }); await esp(700); ok('mirar otra aplicación un momento no cambia nada', !c2.ult('mando') && !h3.ult('mando'));
  b2.en({ t: 'oculto', si: true }); h3.en({ t: 'oculto', si: true }); await esp(1000);
  ok('si se queda afuera, la lleva quien tiene el juego a la vista', c2.ult('mando')?.presentes.length === 3 && !h3.ult('mando') && b2.ult('volviste')?.manda === false, [c2.m.slice(-2), b2.m.slice(-2)]);
  c2.en({ t: 'oculto', si: true }); await esp(800); ok('con todos afuera no se pasa de mano en mano', !h3.ult('mando'));
  b2.en({ t: 'oculto', si: false }); await esp(500); ok('la retoma el primero que vuelve', b2.ult('mando')?.antes === c2.ult('sala').tu, b2.m.slice(-2)); c2.en({ t: 'oculto', si: false }); h3.en({ t: 'oculto', si: false });
  h3.en({ t: 'resultado', r: res }); await esp(40); ok('solo quien la lleva manda el resultado', !h3.ult('premio'));
  b2.en({ t: 'resultado', r: res }); b2.en({ t: 'resultado', r: res }); await esp(100);
  { const h = (await api('historial', {}, ana)).lista[0], v = await api('mapa', { id: h.id }, ana), otro = await api('mapa', { id: h.id }, A);
    ok('el historial trae el mapa de la partida', h.mapa === true && v.mapa.c.length === 19 && v.jugadores.length === 4 && v.jugadores[v.yo].nombre === h.jugadores.find(x => x.yo).nombre && v.jugadores[1].gano === 1 && v.jugadores[1].logros[0] === 'ruta', v);
    ok('solo quien la jugó puede verlo', !otro.mapa, otro); }
  r = await api('yo', {}, beto); ok('premio al ganador, una vez', r.yo.hexans === BIENVENIDA + PREMIOS.sala.ganar + PREMIOS.sala.logro && !!b2.ult('premio'), r.yo);
  r = await api('yo', {}, ana); ok('premio por terminar', r.yo.hexans === BIENVENIDA - OBJETOS['ficha:roma'].precio + PREMIOS.sala.terminar, r.yo);
  for (let i = 0; i < 9; i++) await api('partida', { clave: `partida-${i}00`, r: { ...res, jugadores: [j('roma', 10, true), j('china', 4, false)] } }, ana);
  r = await api('yo', {}, ana); ok('tope diario contra bots', r.yo.hexans === BIENVENIDA - OBJETOS['ficha:roma'].precio + PREMIOS.sala.terminar + PREMIOS.bots.dia, r.yo);
  r = await api('historial', {}, ana); ok('el historial dice lo que dejó cada partida', r.lista.at(-1).polvo === PREMIOS.sala.terminar && r.lista[0].polvo === 0 && r.lista.at(-1).jugadores[0].logros[0] === 'ruta' && r.lista.at(-1).jugadores[0].obra.pueblos === 3 && r.lista.at(-1).jugadores[0].obra.caballeros === 0, r.lista.at(-1));
  r = await api('ficha', { usuario: 'ana' }, beto); ok('el polvo ajeno no se cuenta', !('polvo' in r.hist[0]), r.hist[0]);
  for (const w of [b2, c2, h3]) w.close();
  // Al dar comienzo, cada uno confirma.
  { const con = async t => { const w = await ws(); w.en({ t: 'soy', token: t, confirma: true }); await esp(30); return w; }, sala = w => w.ult('sala').sala;
    const x = await con(ana), y = await con(beto), z = await con(caro); x.en({ t: 'crear', aprobar: false }); await esp(60); for (const w of [y, z]) { w.en({ t: 'unirse', codigo: sala(x).codigo }); await esp(50); }
    x.en({ t: 'iniciar' }); await esp(60); ok('no arranca hasta que confirmen', !y.ult('iniciar') && sala(y).listos?.aceptan.length === 1 && sala(y).listos.falta > 0, sala(y).listos);
    y.en({ t: 'listo', id: sala(y).listos.id, si: true }); await esp(60); ok('con uno solo no alcanza', !y.ult('iniciar') && sala(z).listos.aceptan.length === 2, sala(z).listos);
    z.en({ t: 'listo', id: sala(z).listos.id, si: false }); await esp(60); ok('si alguien dice que no, no empieza', !sala(x).listos && /Caro/.test(x.ult('noempieza')?.texto) && !x.ult('iniciar'), x.m.slice(-2));
    x.m.length = 0; x.en({ t: 'iniciar' }); await esp(1500); ok('si no contestan, tampoco', !sala(x).listos && /no contestaron/.test(x.ult('noempieza')?.texto) && !x.ult('iniciar'), x.m.slice(-2));
    x.en({ t: 'iniciar' }); await esp(60); const id = sala(y).listos.id; y.en({ t: 'listo', id: id - 1, si: true }); await esp(40); ok('una respuesta vieja no vale', sala(x).listos.aceptan.length === 1);
    y.en({ t: 'listo', id, si: true }); z.en({ t: 'listo', id, si: true }); await esp(80); ok('con todos listos, arranca', [x, y, z].every(w => w.ult('iniciar')?.asientos.length === 3), x.m.slice(-2));
    for (const w of [x, y, z]) { w.en({ t: 'salir' }); await esp(30); w.close(); } await esp(60); }
  // El anfitrión se va porque quiere, en plena partida.
  const p = await ws(ana), q = await ws(beto); p.en({ t: 'crear', aprobar: false }); await esp(60); q.en({ t: 'unirse', codigo: p.ult('sala').sala.codigo }); await esp(50); p.en({ t: 'iniciar' }); await esp(40); p.en({ t: 'estado', e: { n: 7 } }); await esp(40);
  p.en({ t: 'salir' }); await esp(60); ok('si se va quien la lleva, sigue otro al instante', q.ult('mando')?.e.n === 7 && !q.ult('cerrada'), q.m.slice(-2));
  // Quien se fue conserva el lugar: su cuenta lo sabe y puede volver desde cualquier lado.
  const saldo = async t => (await api('yo', {}, t)).yo.hexans, cod2 = p.ult('sala').sala.codigo;
  ok('los demás saben que se fue', q.ult('mando').fueron.length === 1 && !q.ult('mando').presentes.includes(q.ult('mando').fueron[0]), q.ult('mando'));
  r = await api('avisos', {}, ana); ok('se le avisa que su partida sigue', r.curso && r.curso.codigo === cod2 && r.curso.con.join() === 'Beto', r.curso);
  ok('la llave la ve solo el dueño', (await api('avisos', {}, beto)).curso === null && (await api('avisos', {}, caro)).curso === null);
  p.en({ t: 'volver', codigo: r.curso.codigo, llave: r.curso.llave }); await esp(80); ok('vuelve con la misma conexión', p.ult('volviste')?.e.n === 7 && !p.ult('volviste').manda && !!q.ult('volvio'), p.m.slice(-3));
  ok('adentro ya no se lo ofrece', (await api('avisos', {}, ana)).curso === null);
  p.en({ t: 'salir' }); await esp(60); ok('un invitado que se va figura como que se fue', q.ult('salio')?.quiso === true, q.m.slice(-2));
  let antesA = await saldo(ana), antesB = await saldo(beto);
  q.en({ t: 'resultado', r: res }); await esp(100);
  ok('quien no volvió pierde polvo; el resto cobra', await saldo(ana) === antesA - PREMIOS.sala.abandono && await saldo(beto) > antesB, [antesA, await saldo(ana), antesB, await saldo(beto)]);
  r = await api('avisos', {}, ana); ok('y le llega el aviso, sin partida en curso', r.curso === null && r.lista[0].tipo === 'abandono' && r.lista[0].polvo === PREMIOS.sala.abandono && r.lista[0].sala === 'Sala de Ana', r);
  ok('la cuenta sabe si ya jugó', (await api('yo', {}, ana)).yo.jugo === true && (await api('yo', {}, A)).yo.jugo === false, [(await api('yo', {}, ana)).yo.jugo, (await api('yo', {}, caro)).yo.jugo, (await api('historial', {}, caro)).lista?.length, (await api('yo', {}, A)).yo?.jugo]);
  r = await api('historial', {}, ana); ok('el historial lo cuenta', r.lista[0].polvo === -PREMIOS.sala.abandono && r.lista[0].jugadores.some(x => x.abandono), r.lista[0]);
  // Se van todos: la sala se cierra sola y pierden los dos, una vez.
  const p3 = await ws(ana), q3 = await ws(beto); p3.en({ t: 'crear', aprobar: false }); await esp(60); q3.en({ t: 'unirse', codigo: p3.ult('sala').sala.codigo }); await esp(50); p3.en({ t: 'iniciar' }); await esp(40); p3.en({ t: 'estado', e: { n: 9 } }); await esp(40);
  antesA = await saldo(ana); antesB = await saldo(beto); q3.close(); await esp(40); p3.en({ t: 'salir' }); await esp(60); ok('con todos afuera, la partida todavía se ofrece', (await api('avisos', {}, beto)).curso !== null);
  q.close(); await esp(4200); ok('nadie volvió: pierden todos', await saldo(ana) === antesA - PREMIOS.sala.abandono && await saldo(beto) === antesB - PREMIOS.sala.abandono && (await api('avisos', {}, beto)).curso === null, [antesA, await saldo(ana), antesB, await saldo(beto)]); p3.close();
  const z = await ws(); z.en({ t: 'mirar', codigo: p.ult('sala').sala.codigo }); await esp(60); ok('la sala vacía se cierra', z.ult('mirada').sala === null, z.m); z.close();
  // Dejó una partida: no puede armar otra, y se le sigue ofreciendo esa.
  const dejar = async nombre => { const x = await ws(ana), y = await ws(beto); x.en({ t: 'crear', nombre, aprobar: false }); await esp(50); if (!x.ult('sala')) { x.close(); y.close(); return false; } const { codigo } = x.ult('sala').sala; y.en({ t: 'unirse', codigo }); await esp(50); x.en({ t: 'iniciar' }); await esp(40); x.en({ t: 'estado', e: { n: 1 } }); await esp(40); x.close(); await esp(50); return true; };
  const una = await dejar('Vieja'), otra = await dejar('Nueva'); r = await api('avisos', {}, ana); ok('con una partida dejada no arma otra, y se la ofrece', una && !otra && r.curso.nombre === 'Vieja', [una, otra, r.curso]);
} catch (e) { mal++; console.log(e); }
srv.kill(); await esp(300);
fs.rmSync(dir, { recursive: true, force: true });
if (mal) console.log(registro.replace(/alta=\S+/g, 'alta=(oculto)'));
console.log(mal ? `${mal} CON FALLAS` : 'OK');
process.exit(mal ? 1 : 0);
