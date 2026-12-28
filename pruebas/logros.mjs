// Prueba los logros de cuenta: que cada uno salga cuando corresponde, que lo viejo cuente, y que se vean en el perfil propio y en el ajeno.
// Uso: node pruebas/logros.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { abrirCuentas, atenderCuentas, cerrarCuentas, guardarPartida } from '../servidor/cuentas.mjs';
import { cuentas, cumplidos } from '../servidor/logros.mjs';
import { HECHOS, LOGROS_CUENTA } from '../src/juego/logroscuenta.js';
import { CIVS } from '../src/juego/consts.js';
import { OBJETOS } from '../src/juego/catalogo.js';

let mal = 0; const ok = (n, si, x = '') => { if (!si) mal++; console.log(si ? 'bien' : 'MAL ', n, si ? '' : JSON.stringify(x).slice(0, 400)); };
const TODOS = LOGROS_CUENTA.flatMap(g => g.logros), YA = TODOS.filter(l => l.ya && !l.unico).map(l => l.id);

// Las cuentas solas, sin base de datos.
const OBRA = { pueblos: 2, ciudades: 2, caminos: 8, reliquias: 0, caballeros: 0 }, bot = (puntos = 6) => ({ bot: 1, usuario: null, puntos }), gente = (usuario, puntos = 6) => ({ bot: 0, usuario, puntos });
const F = (x = {}) => ({ civ: 'egipto', puntos: 10, gano: 1, abandono: 0, modo: 'bots', meta: 10, logros: ['ruta'], obra: OBRA, otros: [bot(), bot(), bot()], ...x });
const H = (h = {}, x = {}) => F({ hechos: { van: 1, ...h }, ...x });
const da = (filas = [], x = {}) => cumplidos({ filas, objetos: [], creados: [], abrio: false, amigos: 0, invitados: 0, ...x }), veces = (n, x) => Array.from({ length: n }, () => F(x));
// [logro, lo que alcanza, lo que se queda corto]
const CASOS = [
  ['estreno', [F({ gano: 0 })], [F({ gano: 0, abandono: 1 })]], ['primera', [F()], [F({ gano: 0 })]], ['mesa', [F({ otros: [gente(2), bot()] })], [F()]],
  ['gana5', veces(5), veces(4)], ['gana25', veces(25), veces(24)], ['gana100', veces(100), veces(99)], ['juega10', veces(10, { gano: 0 }), veces(9)], ['juega50', veces(50), veces(49)], ['juega200', veces(200), veces(199)],
  ['racha3', veces(3), [F(), F(), F({ gano: 0 }), F()]], ['racha5', veces(5, { modo: 'sala' }), veces(5)], ['completa4', [F({ otros: [gente(2), gente(3), gente(4)] })], [F({ otros: [gente(2), gente(3), bot()] })]],
  ['corta', [F({ meta: 8 })], [F()]], ['larga', [F({ meta: 12 })], [F({ meta: 12, gano: 0 })]],
  ['sinciudad', [F({ obra: { ...OBRA, ciudades: 0 } })], [F({ obra: null })]], ['cuatro', [F({ obra: { ...OBRA, ciudades: 4 } })], [F()]], ['sinlogros', [F({ logros: [] })], [F()]],
  ['dobles', [F({ logros: ['ruta', 'puerto'] })], [F()]], ['triples', [F({ logros: ['ruta', 'puerto', 'ejercito'] })], [F({ logros: ['ruta', 'puerto'] })]],
  ['rutero', [F()], [F({ gano: 0 })]], ['general', [F({ logros: ['ejercito'] })], [F()]], ['almirante', [F({ logros: ['puerto'] })], [F()]],
  ['aplasta', [F({ otros: [bot(5), bot(3)] })], [F()]], ['pelo', [F({ otros: [bot(9), bot(3)] })], [F()]],
  ['turista', ['egipto', 'roma', 'maya'].map(civ => F({ civ })), ['egipto', 'roma', 'roma'].map(civ => F({ civ }))], ['fiel', veces(20, { gano: 0 }), veces(19)], ['dinastia', veces(10), veces(9)],
  ['basicos', ['egipto', 'roma', 'china', 'maya', 'india'].map(civ => F({ civ, gano: 0 })), ['egipto', 'roma', 'china', 'maya', 'orcos'].map(civ => F({ civ }))], ['coronas', ['egipto', 'roma', 'china', 'maya', 'india'].map(civ => F({ civ })), ['egipto', 'roma', 'china', 'maya', 'india'].map(civ => F({ civ, gano: 0 }))],
  ['fantasia', [F({ civ: 'orcos' })], [F()]], ['orbe', Object.keys(CIVS).map(civ => F({ civ })), Object.keys(CIVS).slice(1).map(civ => F({ civ }))],
  ['quince', [F({ obra: { ...OBRA, caminos: 15 } })], [F({ obra: { ...OBRA, caminos: 14 } })]], ['obrero', veces(125), veces(124)], ['urbanista', veces(25), veces(24)],
  ['cinco5', [F({ obra: { ...OBRA, caballeros: 5 } })], [F({ obra: { ...OBRA, caballeros: 4 } })]], ['museo', [F({ obra: { ...OBRA, reliquias: 2 } })], [F({ obra: { ...OBRA, reliquias: 1 } })]], ['museo3', [F({ obra: { ...OBRA, reliquias: 3 } })], [F({ obra: { ...OBRA, reliquias: 2 } })]],
  ['casi', [F({ gano: 0, puntos: 9 })], [F({ gano: 0, puntos: 8 }), F({ gano: 0, puntos: 9, abandono: 1 })]], ['madrugada', [F({ fin: Date.UTC(2026, 11, 20, 7, 59) })], [F({ fin: Date.UTC(2026, 11, 20, 8, 0) }), F({ fin: Date.UTC(2026, 11, 20, 5, 59) })]],
  ['revancha', veces(10, { otros: [gente(2), bot()] }), veces(9, { otros: [gente(2), bot()] })], ['palabra', veces(20, { modo: 'sala' }), [...veces(19, { modo: 'sala' }), F({ modo: 'sala', abandono: 1 })]],
  // Lo que se anota durante la partida.
  ...[['tesorito', 'tesoros'], ['trato', 'tratos'], ['cerco', 'cercos'], ['ocho', 'cercos', 2], ['ruta8', 'ruta', 8], ['ruta10', 'ruta', 10], ['surtido', 'materiales', 5], ['barrio', 'juntos', 3], ['oro', 'oro'], ['abanico', 'numeros', 8], ['cinco', 'pueblos', 5], ['arena', 'arena'], ['regateo', 'contras'], ['negocio', 'negocio'],
    ['muelle', 'puertos'], ['puertos3', 'puertos', 3], ['remate', 'dosporuno', 5], ['amigable', 'todos'], ['granero', 'mano', 15], ['avaro', 'mano', 20], ['saqueo', 'robos'], ['monopolio', 'monopolio', 8], ['carreteras', 'atajo'], ['arrebato', 'arrebato'], ['bloqueo', 'bloqueo'], ['doble', 'dobles'], ['repite', 'repite'], ['siete3', 'sietes'],
    ['cosecha6', 'cosecha', 6], ['cosecha8', 'cosecha', 8], ['doce', 'cobradoce', 2], ['justo', 'justo'], ['raros', 'raros'], ['estilo', 'estilo'], ['combinado', 'combinado'], ['anfitrion', 'creo'], ['nada', 'nada'], ['desastre', 'descarte', 8], ['pobre', 'pobre'], ['paloma', 'paloma'], ['nadie', 'rechazos', 5], ['pensador', 'apuro'], ['pan', 'pan']]
    .map(([id, k, n = 1]) => [id, [H({ [k]: n }, { gano: 0 })], [H({ [k]: n - 1 }), H({ [k]: n }, { abandono: 1 }), F()]]),
  ...[['remonta', 'ultimo'], ['reliquia', 'reliquia'], ['publico', 'publico'], ['regreso', 'volvio']].map(([id, k]) => [id, [H({ [k]: 1 })], [H({ [k]: 1 }, { gano: 0 }), H()]]),
  ...[['sintesoro', 'tesoros'], ['sinpuerto', 'puertos'], ['sintrato', 'tratos']].map(([id, k]) => [id, [H()], [H({ [k]: 1 }), H({}, { gano: 0 }), F(), F({ hechos: {} })]]),
  ['intocable', [H({}, { gano: 0 })], [H({ robado: 1 }), F()]], ['docedos', [H({ dos: 1, doce: 1 })], [H({ dos: 1 }), H({ doce: 1 })]],
  ['mercader', [H({ tratos: 20 }), H({ tratos: 5 })], [H({ tratos: 24 })]], ['magnate', [H({ tratos: 100 }), H({ tratos: 50 })], [H({ tratos: 149 })]], ['cien', [H({ robos: 60 }), H({ robos: 40 })], [H({ robos: 99 })]],
  ['caritas', Array.from({ length: 10 }, () => H({ gestos: 1 })), Array.from({ length: 9 }, () => H({ gestos: 5 }))],
  ['fundador', [F({ gano: 0 })], [F({ obra: { ...OBRA, ciudades: 0 } }), F({ obra: null })]], ['espejo', [F({ otros: [{ ...bot(), civ: 'egipto' }] })], [F({ otros: [{ ...bot(), civ: 'roma' }] }), F({ gano: 0, otros: [{ ...bot(), civ: 'egipto' }] })]],
  ['rapida', [F({ turnos: 48 })], [F({ turnos: 49 }), F({ turnos: 30, meta: 8 }), F(), F({ turnos: 48, gano: 0 })]],
];
for (const [id, si, no] of CASOS) ok(id, da(si).includes(id) && !da(no).includes(id), [da(si).includes(id), da(no).includes(id)]);
const objs = Object.values(OBJETOS), de = g => objs.filter(o => o.grupo === g).map(o => o.id), raros = objs.filter(o => ['epico', 'legendario'].includes(o.rareza)).map(o => o.id), comunes = objs.filter(o => o.rareza === 'comun').map(o => o.id), todos = objs.map(o => o.id);
const caras = ['enojo', 'risa', 'triste'].flatMap(de);
const COSAS = [['cofre1', { abrio: true }, {}], ['objetos10', { objetos: comunes.slice(0, 10) }, { objetos: comunes.slice(0, 9) }], ['objetos50', { objetos: comunes.slice(0, 50) }, { objetos: comunes.slice(0, 49) }], ['objetostodos', { objetos: todos }, { objetos: todos.slice(1) }], ['legendario', { objetos: ['mar:lava'] }, { objetos: comunes }],
  ...[['campos', 'campos'], ['bosque', 'bosque'], ['pradera', 'pradera'], ['barranca', 'barrial'], ['montana', 'montana'], ['desierto', 'desierto'], ['amenazas', 'bandidos'], ['puertos5', 'puerto'], ['mapas', 'mar']].map(([id, g]) => [id, { objetos: de(g) }, { objetos: de(g).slice(1) }]),
  ['dados20', { objetos: de('dado').slice(0, 20) }, { objetos: de('dado').slice(0, 19) }], ['retratos20', { objetos: de('retrato').slice(0, 20) }, { objetos: de('retrato').slice(0, 19) }], ['caritas20', { objetos: caras.slice(0, 20) }, { objetos: caras.slice(0, 19) }],
  ['creado', { creados: comunes.slice(0, 1) }, {}], ['epico5', { creados: raros.slice(0, 5) }, { creados: [...raros.slice(0, 4), comunes[0]] }],
  ['amigo1', { amigos: 1 }, {}], ['amigo10', { amigos: 10 }, { amigos: 9 }], ['invita1', { invitados: 1 }, {}], ['invita10', { invitados: 10 }, { invitados: 9 }],
  ['alumno', { aparte: ['tutorial'] }, {}], ['mudanza', { vestido: true }, {}], ['visita', { aparte: ['visita'] }, {}], ['tribuna', { aparte: ['tribuna'] }, {}], ['cofre25', { cofres: 25 }, { cofres: 24 }], ['historia', { aparte: ['mapa:lava'] }, {}], ['tortuga', { aparte: ['mapa:tortuga'] }, { aparte: ['mapa:lava'] }],
  ['historias', { aparte: 'original lava neon mesa flor hielo'.split(' ').map(m => `mapa:${m}`) }, { aparte: 'original lava neon mesa flor'.split(' ').map(m => `mapa:${m}`) }]];
for (const [id, si, no] of COSAS) ok(id, da([], si).includes(id) && !da([], no).includes(id));
const probados = new Set([...CASOS, ...COSAS].map(c => c[0]));
ok('están probados todos los que la lista da por hechos, y ninguno más', YA.every(id => probados.has(id)) && [...probados].every(id => YA.includes(id)), YA.filter(id => !probados.has(id)));
ok('sin nada no hay ninguno', !da().length, da());
// Cuánto lleva de los que piden una cantidad. En cada caso de arriba, el que alcanza llega a lo que pide y el que se queda corto no.
const va = (filas, x = {}) => cuentas({ filas, objetos: [], creados: [], abrio: false, amigos: 0, invitados: 0, ...x }).avances, igual = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), a);
for (const [id, si, no] of [...CASOS.map(([id, a, b]) => [id, va(a), va(b)]), ...COSAS.map(([id, a, b]) => [id, va([], a), va([], b)])]) if (si[id]) ok(`avance de ${id}`, si[id][0] >= si[id][1] && no[id][0] < no[id][1] || ['racha3', 'racha5', 'palabra'].includes(id), [si[id], no[id]]);
igual('avance: partidas con la misma persona', va([...veces(3, { otros: [gente(2), bot()] }), ...veces(2, { otros: [gente(3), bot()] })]).revancha, [3, 10, 0]);
igual('avance: la mejor marca en una partida', va([H({ ruta: 6 }), H({ ruta: 4 })]).ruta8, [6, 8, 1]);
igual('avance: la racha de ahora, no la mejor', va([F(), F(), F({ gano: 0 }), F()]).racha3, [1, 3, 2]); igual('avance: racha cortada', va([F(), F(), F({ gano: 0 })]).racha3, [0, 3, 2]);
ok('avance: sin partidas empieza en cero', Object.values(va([])).every(a => a[0] === 0 && a[1] > 1), va([])); ok('avance: los de una sola vez no llevan cuenta', !['estreno', 'primera', 'corta', 'oro', 'amigo1'].some(l => va([F()])[l]));

// Con el servidor.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hex-logros-')); let srv, db;
try {
  abrirCuentas({ carpeta: dir }); db = new DatabaseSync(path.join(dir, 'cuentas.db')); db.exec('PRAGMA busy_timeout = 3000');
  const alta = n => { const id = Number(db.prepare('INSERT INTO usuarios (usuario, nombre, creado) VALUES (?, ?, ?)').run(n, n, Date.now()).lastInsertRowid), t = crypto.randomBytes(12).toString('hex'); db.prepare('INSERT INTO sesiones VALUES (?, ?, ?)').run(crypto.createHash('sha256').update(t).digest('hex'), id, Date.now() + 1e8); return { id, t }; };
  const jefe = alta('jefe'), ana = alta('ana'), beto = alta('beto'); db.prepare("UPDATE usuarios SET rol = 'admin' WHERE id = ?").run(jefe.id);
  srv = http.createServer((req, res) => atenderCuentas(req, res)); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const api = async (que, d = {}, quien = ana) => { const r = await fetch(`http://127.0.0.1:${srv.address().port}/api/${que}`, { method: 'POST', body: JSON.stringify(d), headers: { Authorization: `Bearer ${quien.t}` } }); return { s: r.status, ...await r.json() }; };
  let r = await api('yo'); ok('cuenta nueva: solo el de las primeras cuentas', r.s === 200 && r.yo.logros.join() === 'desembarco' && !r.yo.distintivos.length, r);
  const j = (puntos, gano, x = {}) => ({ nombre: 'x', civ: 'roma', color: 'rojo', puntos, gano, logros: [], obra: OBRA, ...x });
  const guarda = (clave, rs, mesa) => guardarPartida({ clave, modo: 'sala', r: { meta: 10, turnos: 30, segundos: 900, jugadores: rs }, mesa });
  ok('se guarda la partida', guarda('partida-uno', [j(10, true, { logros: ['ruta', 'puerto', 'ejercito'] }), j(9, false), j(4, false), j(3, false)], [{ usuario: ana.id, nombre: 'ana' }, { usuario: beto.id, nombre: 'beto' }]));
  r = await api('yo'); ok('avance: el dueño ve cuánto lleva', r.yo.avances.gana5.join() === '1,5,0' && r.yo.avances.revancha.join() === '1,10,0', r.yo.avances); ok('avance: ni de los conseguidos ni de los secretos', !Object.keys(r.yo.avances).some(l => r.yo.logros.includes(l) || TODOS.find(x => x.id === l).secreto), r.yo.avances); ok('gana los suyos', ['estreno', 'primera', 'mesa', 'dobles', 'triples', 'pelo'].every(l => r.yo.logros.includes(l)) && !r.yo.logros.includes('sinlogros'), r.yo.logros);
  r = await api('yo', {}, beto); ok('quien perdió solo tiene los de jugar', [...r.yo.logros].filter(l => l !== 'madrugada' && l !== 'desembarco').sort().join() === 'casi,estreno,fundador,mesa', r.yo.logros);
  r = await api('ficha', { usuario: 'ana' }, beto); ok('avance: es privado', r.jugador.avances === undefined); ok('se ven en el perfil ajeno', r.jugador.logros.includes('triples') && !r.jugador.distintivos.length, r);
  r = await api('distintivos', { logros: ['triples', 'gana100', 'triples', 'pelo', 'mesa', 'primera'] }); ok('elige hasta tres, sin repetir y solo de los suyos', r.yo.distintivos.join() === 'triples,pelo,mesa', r.yo.distintivos);
  for (const x of [null, 'triples', { a: 1 }, [null, 7, {}]]) { r = await api('distintivos', { logros: x }); ok(`algo raro no rompe: ${JSON.stringify(x)}`, r.s === 200 && !r.yo.distintivos.length, r); }
  await api('distintivos', { logros: ['pelo'] }); r = await api('ficha', { usuario: 'ana' }, beto); ok('el visitante ve los elegidos', r.jugador.distintivos.join() === 'pelo', r.jugador);
  db.prepare('INSERT INTO amistades VALUES (?, ?, 1, ?)').run(ana.id, beto.id, Date.now()); r = await api('yo'); ok('primer amigo', r.yo.logros.includes('amigo1'), r.yo.logros);
  db.prepare('DELETE FROM amistades').run(); r = await api('yo'); ok('lo ganado no se pierde', r.yo.logros.includes('amigo1'), r.yo.logros);
  // El festejo en la isla: una vez por logro.
  r = await api('yo'); ok('lo conseguido espera su festejo', r.yo.logros.length > 5 && [...r.yo.estrenos].sort().join() === [...r.yo.logros].sort().join(), r.yo.estrenos);
  r = await api('ficha', { usuario: 'ana' }, beto); ok('lo pendiente de festejar es privado', r.jugador.estrenos === undefined);
  const pasan = (await api('yo')).yo.logros.filter(l => l !== 'pelo'); await api('festejados', { logros: [...pasan, 7, 'nada'] }); r = await api('yo'); ok('lo festejado no vuelve', r.yo.estrenos.join() === 'pelo' && r.yo.logros.includes('triples'), r.yo.estrenos);
  ok('el festejo de uno no toca al otro', (await api('yo', {}, beto)).yo.estrenos.includes('estreno'));
  for (const x of [null, 'pelo', { a: 1 }]) ok(`festejar algo raro no rompe: ${JSON.stringify(x)}`, (await api('festejados', { logros: x })).s === 200 && (await api('yo')).yo.estrenos.join() === 'pelo');
  // Lo que se anota en la partida y fuera de ella.
  guarda('partida-dos', [j(10, true, { hechos: { van: 1, tratos: 9999, mano: 15, robos: 2.5, dobles: -3, oro: '1', inventado: 7, volvio: 1, creo: 1, publico: 1 } }), j(4, false, { hechos: 'x' }), j(3, false, { hechos: { van: 1 } })], [{ usuario: ana.id, nombre: 'ana' }, { usuario: beto.id, nombre: 'beto', hechos: { creo: 1, volvio: 0 } }]);
  const hechos = u => db.prepare("SELECT l.hechos FROM lugares l JOIN partidas p ON p.id = l.partida WHERE p.clave = 'partida-dos' AND l.usuario = ?").get(u.id).hechos;
  ok('de los hechos entra lo conocido, entero y con tope; lo que sabe el servidor no lo dice el navegador', hechos(ana) === JSON.stringify({ van: 1, mano: 15, tratos: HECHOS.tratos }) && hechos(beto) === '{"creo":1}', [hechos(ana), hechos(beto)]);
  r = await api('yo'); ok('de ahí salen los logros', ['granero', 'sintesoro', 'magnate'].every(l => r.yo.logros.includes(l)) && !r.yo.logros.includes('regreso') && !r.yo.logros.includes('anfitrion'), r.yo.logros);
  ok('quien creó la sala tiene el suyo', (await api('yo', {}, beto)).yo.logros.includes('anfitrion'));
  for (const d of [{ que: 'mapa', cual: 'nada' }, { que: 'tribuna' }, { que: 'visita', cual: 'beto' }, { que: 'visita', cual: 9 }, {}, { que: '__proto__' }]) await api('hecho', d);
  ok('no se anota un mapa que no existe, ni mirar, ni visitar a quien no es amigo', !db.prepare('SELECT COUNT(*) AS n FROM hechos').get().n);
  db.prepare('INSERT INTO amistades VALUES (?, ?, 1, ?)').run(ana.id, beto.id, Date.now()); for (const d of [{ que: 'visita', cual: 'beto' }, { que: 'tutorial' }, { que: 'tutorial' }, { que: 'mapa', cual: 'tortuga' }, { que: 'mapa', cual: 'original' }]) await api('hecho', d);
  r = await api('yo'); ok('tutorial, visita y mapas', ['alumno', 'visita', 'historia', 'tortuga'].every(l => r.yo.logros.includes(l)) && !r.yo.logros.includes('historias') && !r.yo.logros.includes('mudanza'), r.yo.logros);
  await api('vestir', { skins: { hex: { bosque: 'otono' } } }); ok('sin tenerlo no cuenta como puesto', !(await api('yo')).yo.logros.includes('mudanza'));
  db.prepare("INSERT INTO objetos (usuario, objeto, origen, cuando) VALUES (?, 'bosque:otono', 'cofre', 1)").run(ana.id); await api('vestir', { skins: { hex: { bosque: 'otono' } } }); ok('la isla cambiada', (await api('yo')).yo.logros.includes('mudanza'));
  // Cofres abiertos: 1 objeto que tiene, 7 repetidos guardados y 117 convertidos en polvo a 60 cada uno. 125 objetos son 25 cofres.
  db.prepare("INSERT INTO repetidos VALUES (?, 'bosque:otono', 2)").run(ana.id); db.prepare("INSERT INTO movimientos (usuario, hexans, saldo, motivo, detalle, cuando) VALUES (?, ?, 0, 'repetido', 'bosque:otono', 1)").run(ana.id, 60 * 117); ok('24 cofres no alcanzan', !(await api('yo')).yo.logros.includes('cofre25'));
  db.prepare('UPDATE repetidos SET n = 7 WHERE usuario = ?').run(ana.id); ok('25 cofres, contando los repetidos convertidos', (await api('yo')).yo.logros.includes('cofre25'));
  // Las primeras 30 cuentas.
  const lugar = u => db.prepare('SELECT n FROM pioneros WHERE usuario = ?').get(u.id)?.n;
  r = await api('yo', {}, jefe); ok('los lugares van por orden de creación, sin contar al administrador', lugar(ana) === 1 && lugar(beto) === 2 && !lugar(jefe) && !r.yo.logros.includes('desembarco'));
  ok('Más allá del hexágono es solo del administrador', r.yo.logros.includes('masalla') && r.yo.estrenos.includes('masalla') && !(await api('yo')).yo.logros.includes('masalla') && !(await api('yo', {}, beto)).yo.logros.includes('masalla'), r.yo.logros);
  ok('nadie más lo puede poner en su isla', (await api('distintivos', { logros: ['masalla'] }, beto)) && !(await api('yo', {}, beto)).yo.distintivos.includes('masalla'));
  ok('qué lugar le tocó no se manda', (await api('yo')).yo.pionero === undefined && (await api('ficha', { usuario: 'ana' }, beto)).jugador.pionero === undefined);
  const amedias = Number(db.prepare("INSERT INTO usuarios (usuario, nombre, creado) VALUES ('amedias', 'x', 5)").run().lastInsertRowid);
  const mas = Array.from({ length: 29 }, (_, i) => alta(`p${i + 3}`)); r = await api('yo', {}, mas[27]); ok('la cuenta 30 entra', lugar(mas[27]) === 30 && r.yo.logros.includes('desembarco'), r.yo);
  r = await api('yo', {}, mas[28]); ok('la 31 ya no', !lugar(mas[28]) && !r.yo.logros.includes('desembarco'), r.yo);
  ok('una cuenta sin terminar de crear no ocupa lugar', !db.prepare('SELECT 1 FROM pioneros WHERE usuario = ?').get(amedias));
  db.exec('PRAGMA foreign_keys = ON'); db.prepare('DELETE FROM usuarios WHERE id = ?').run(mas[0].id); r = await api('yo', {}, mas[28]); ok('si alguien borra su cuenta, el lugar no se vuelve a dar', !lugar(mas[28]) && lugar(mas[1]) === 4, r.yo);
  // Avisos a los amigos: lo conseguido y lo legendario de los cofres. A nadie más, y lo que no leyó se junta.
  const [eva, fito, gala] = ['eva', 'fito', 'gala'].map(alta), sus = async (quien, x = { deamigos: true }) => (await api('avisos', x, quien)).lista.filter(a => a.tipo === 'logro' || a.tipo === 'legendario');
  for (const x of [eva, fito, gala]) await api('yo', {}, x); db.prepare('INSERT INTO amistades VALUES (?, ?, 1, ?)').run(fito.id, eva.id, Date.now()); await api('yo', {}, eva); await api('yo', {}, fito); await api('avisos', { leer: true, deamigos: true }, fito);
  guarda('partida-eva', [j(10, true), j(4, false)], [{ usuario: eva.id, nombre: 'eva' }, { usuario: gala.id, nombre: 'gala' }]); await api('yo', {}, eva); let av = await sus(fito);
  ok('al amigo le llega qué logros consiguió', av.length === 1 && av[0].tipo === 'logro' && av[0].de.usuario === 'eva' && av[0].cuales.includes('primera') && !av[0].cuales.includes('amigo1') && !av[0].visto, av);
  ok('a quien no es amigo, no', !(await sus(gala)).length); await api('yo', {}, eva); ok('no se repite', (await sus(fito))[0].cuales.length === av[0].cuales.length);
  await api('hecho', { que: 'tutorial' }, eva); await api('yo', {}, eva); ok('lo que no leyó se junta', (await sus(fito)).length === 1 && (await sus(fito))[0].cuales[0] === 'alumno' && (await sus(fito))[0].cuales.includes('primera'), await sus(fito));
  ok('una página de antes no los recibe ni los da por leídos', !(await sus(fito, { leer: true, novedades: true })).length && !(await sus(fito))[0].visto);
  await api('avisos', { leer: true, deamigos: true }, fito); ok('leído', (await sus(fito))[0].visto);
  db.prepare('UPDATE usuarios SET cofres = 2, sinleg = 99 WHERE id = ?').run(eva.id); r = await api('cofre', {}, eva); const legs = (r.salen || []).map(o => o.id).filter(o => OBJETOS[o].rareza === 'legendario');
  av = (await sus(fito)).filter(a => a.tipo === 'legendario'); ok('lo legendario de un cofre también', legs.length >= 1 && av.length === 1 && av[0].cuales.join() === legs.join() && av[0].de.usuario === 'eva', [r.s, legs, av]); ok('y tampoco a los demás', !(await sus(gala)).some(a => a.tipo === 'legendario'));
  r = await api('cofre', {}, eva); if (!r.salen.some(o => OBJETOS[o.id].rareza === 'legendario')) ok('un cofre sin nada legendario no avisa', (await sus(fito)).filter(a => a.tipo === 'legendario')[0].cuales.length === legs.length);
  await api('avisos', { leer: true, deamigos: true }, fito); await api('presencia', { cual: 'oculto' }, eva); db.prepare('UPDATE usuarios SET cofres = 1, sinleg = 99 WHERE id = ?').run(eva.id); await api('cofre', {}, eva); ok('escondido no avisa a nadie', (await sus(fito)).filter(a => a.de.usuario === 'eva').every(a => a.visto)); await api('presencia', { cual: '' }, eva);
  const viejo = alta('viejo'); db.prepare('INSERT INTO amistades VALUES (?, ?, 1, ?)').run(fito.id, viejo.id, Date.now()); for (const c of ['partida-vieja1', 'partida-vieja2']) guarda(c, [j(10, true), j(4, false)], [{ usuario: viejo.id, nombre: 'viejo' }, { usuario: gala.id, nombre: 'gala' }]);
  r = await api('yo', {}, viejo); ok('los viejos que llegan todos juntos no se cuentan', r.yo.logros.includes('primera') && !(await sus(fito)).some(a => a.de.usuario === 'viejo'), await sus(fito));
  db.prepare('BEGIN').run(); for (let i = 0; i < 1500; i++) { const p = Number(db.prepare("INSERT INTO partidas (clave, modo, meta, fin) VALUES (?, 'bots', 10, 1)").run(`vieja-${i}`).lastInsertRowid); for (let k = 0; k < 4; k++) db.prepare("INSERT INTO lugares (partida, lugar, usuario, nombre, civ, puntos, bot, gano) VALUES (?, ?, ?, 'x', 'maya', 5, ?, 0)").run(p, k, k ? null : ana.id, +!!k); } db.prepare('COMMIT').run();
  const t = performance.now(); r = await api('yo'); const ms = Math.round(performance.now() - t); ok(`las partidas viejas cuentan, y con 1500 tarda poco (${ms} ms)`, r.yo.logros.includes('juega200') && ms < 400, r.yo.logros);
} catch (e) { mal++; console.log(e); }
if (srv) srv.close(); if (db) db.close(); cerrarCuentas(); fs.rmSync(dir, { recursive: true, force: true });
console.log(mal ? `${mal} CON FALLAS` : 'OK'); process.exit(mal ? 1 : 0);
