// Logros de cuenta: cuáles cumplió cada persona, y los que eligió para mostrar en su isla.
// Salen de lo que ya está guardado (partidas, objetos, amigos e invitados), así que lo jugado antes de que existieran también cuenta.
// Una vez conseguido queda anotado: no se pierde si después saca a un amigo o se retira un objeto.
// Acá están solo los que la lista marca con "ya"; los demás necesitan datos que todavía no se guardan.

import { LOGROS_CUENTA, PIONEROS } from '../src/juego/logroscuenta.js';
import { CIVS, CIVS_RESERVADAS } from '../src/juego/consts.js';
import { OBJETOS } from '../src/juego/catalogo.js';

// visto: si su dueño ya vio la animación de ese logro en su isla.
export const TABLA_LOGROS = `
  CREATE TABLE IF NOT EXISTS logros (usuario INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, logro TEXT NOT NULL, cuando INTEGER NOT NULL, visto INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (usuario, logro));
  CREATE TABLE IF NOT EXISTS pioneros (n INTEGER PRIMARY KEY, usuario INTEGER UNIQUE REFERENCES usuarios(id) ON DELETE SET NULL);`;
export const MUESTRA = 3; // cuántos se lucen en la isla

const EXISTEN = new Set(LOGROS_CUENTA.flatMap(g => g.logros).map(l => l.id));
const TODAS = Object.keys(CIVS), BASICAS = TODAS.filter(c => !CIVS_RESERVADAS.includes(c));
const porGrupo = g => Object.values(OBJETOS).filter(o => o.grupo === g).length;
const CARITAS_DE = ['enojo', 'risa', 'triste', 'confundido', 'cansado', 'pide', 'sonrie', 'guino'];

// filas: sus partidas en orden, cada una con lo suyo y con los otros lugares de esa mesa en "otros".
export function cumplidos({ filas, objetos, creados, abrio, amigos, invitados }) {
  const hechas = filas.filter(f => !f.abandono), ganadas = hechas.filter(f => f.gano), si = new Set();
  const poner = (id, ok) => { if (ok) si.add(id); };
  const cuenta = (l, clave) => { const m = new Map(); for (const x of l) for (const k of [clave(x)].flat()) m.set(k, (m.get(k) || 0) + 1); return m; };
  const tope = m => Math.max(0, ...m.values()), racha = (l, ok) => { let r = 0, mejor = 0; for (const x of l) { r = ok(x) ? r + 1 : 0; mejor = Math.max(mejor, r); } return mejor; };
  const gana = f => f.gano && !f.abandono, suma = k => hechas.reduce((n, f) => n + (f.obra ? f.obra[k] : 0), 0);
  // Primeros pasos y victorias
  poner('estreno', hechas.length); poner('primera', ganadas.length); poner('mesa', hechas.some(f => f.otros.some(o => !o.bot)));
  for (const n of [5, 25, 100]) poner(`gana${n}`, ganadas.length >= n);
  for (const n of [10, 50, 200]) poner(`juega${n}`, hechas.length >= n);
  poner('racha3', racha(filas, gana) >= 3); poner('racha5', racha(filas.filter(f => f.modo === 'sala'), gana) >= 5);
  poner('completa4', ganadas.some(f => f.otros.length === 3 && f.otros.every(o => !o.bot)));
  poner('corta', ganadas.some(f => f.meta === 8)); poner('larga', ganadas.some(f => f.meta === 12));
  // Cómo ganó. Las partidas viejas no guardaron con qué construcciones terminaron: esas no cuentan para las que lo piden.
  poner('sinciudad', ganadas.some(f => f.obra && !f.obra.ciudades)); poner('cuatro', ganadas.some(f => f.obra && f.obra.ciudades >= 4));
  poner('sinlogros', ganadas.some(f => !f.logros.length)); poner('dobles', ganadas.some(f => f.logros.length >= 2)); poner('triples', ganadas.some(f => f.logros.length >= 3));
  for (const [id, k] of [['rutero', 'ruta'], ['general', 'ejercito'], ['almirante', 'puerto']]) poner(id, ganadas.some(f => f.logros.includes(k)));
  poner('aplasta', ganadas.some(f => f.puntos - Math.max(...f.otros.map(o => o.puntos)) >= 5)); poner('pelo', ganadas.some(f => f.otros.some(o => o.puntos === f.meta - 1)));
  // Secretos. La madrugada se mide con la hora argentina (UTC-3): el servidor no sabe dónde está cada uno.
  poner('casi', hechas.some(f => !f.gano && f.puntos === f.meta - 1)); poner('madrugada', hechas.some(f => f.fin && [3, 4].includes(new Date(f.fin - 3 * 3600e3).getUTCHours())));
  // Imperios
  const jugo = cuenta(hechas, f => f.civ), gano = cuenta(ganadas, f => f.civ);
  poner('turista', jugo.size >= 3); poner('fiel', tope(jugo) >= 20); poner('dinastia', tope(gano) >= 10); poner('fantasia', CIVS_RESERVADAS.some(c => jugo.has(c)));
  poner('basicos', BASICAS.every(c => jugo.has(c))); poner('coronas', BASICAS.every(c => gano.has(c))); poner('orbe', TODAS.every(c => gano.has(c)));
  // Construcciones y tesoros
  poner('quince', hechas.some(f => f.obra && f.obra.caminos >= 15)); poner('obrero', suma('caminos') >= 1000); poner('urbanista', suma('ciudades') >= 50);
  poner('cinco5', hechas.some(f => f.obra && f.obra.caballeros >= 5)); poner('museo', hechas.some(f => f.obra && f.obra.reliquias >= 2)); poner('museo3', hechas.some(f => f.obra && f.obra.reliquias >= 3));
  // Colección
  const suyos = objetos.filter(o => Object.hasOwn(OBJETOS, o)).map(o => OBJETOS[o]), de = cuenta(suyos, o => o.grupo), hay = g => de.get(g) || 0;
  poner('cofre1', abrio); poner('objetos10', suyos.length >= 10); poner('objetos50', suyos.length >= 50); poner('objetostodos', suyos.length === Object.keys(OBJETOS).length);
  poner('legendario', suyos.some(o => o.rareza === 'legendario'));
  for (const [id, g] of [['campos', 'campos'], ['bosque', 'bosque'], ['pradera', 'pradera'], ['barranca', 'barrial'], ['montana', 'montana'], ['desierto', 'desierto'], ['amenazas', 'bandidos'], ['puertos5', 'puerto'], ['mapas', 'mar']]) poner(id, hay(g) >= porGrupo(g));
  poner('dados20', hay('dado') >= 20); poner('retratos20', hay('retrato') >= 20); poner('caritas20', CARITAS_DE.reduce((n, g) => n + hay(g), 0) >= 20);
  poner('creado', creados.length); poner('epico5', creados.filter(o => Object.hasOwn(OBJETOS, o) && ['epico', 'legendario'].includes(OBJETOS[o].rareza)).length >= 5);
  // Con otras personas
  poner('amigo1', amigos >= 1); poner('amigo10', amigos >= 10); poner('invita1', invitados >= 1); poner('invita10', invitados >= 10);
  poner('revancha', tope(cuenta(hechas, f => f.otros.filter(o => o.usuario).map(o => o.usuario))) >= 10);
  poner('palabra', racha(filas.filter(f => f.modo === 'sala'), f => !f.abandono) >= 20);
  return [...si];
}

// obras: los nombres de lo que se guarda en la columna obra, en orden. lista: la condición de una cuenta ya terminada de crear.
export function crearLogros({ q, junto, obras, lista }) {
  // Primer Desembarco: un lugar para cada una de las primeras cuentas, en el orden en que se crearon, sin contar a los administradores.
  // Cuál le tocó a cada uno no se muestra ni sale de acá. Queda para siempre: si alguien borra su cuenta, su lugar no se vuelve a dar.
  function numerar() {
    const { n } = q('SELECT COALESCE(MAX(n), 0) AS n FROM pioneros').get(); if (n >= PIONEROS) return;
    q(`INSERT INTO pioneros (n, usuario) SELECT ?1 + ROW_NUMBER() OVER (ORDER BY creado, id), id FROM usuarios WHERE rol <> 'admin' AND activo = 1 AND ${lista} AND id NOT IN (SELECT usuario FROM pioneros WHERE usuario IS NOT NULL) ORDER BY creado, id LIMIT ?2`).run(n, PIONEROS - n);
  }
  const esPionero = id => !!q('SELECT 1 FROM pioneros WHERE usuario = ?').get(id);
  const esAdmin = id => !!q("SELECT 1 FROM usuarios WHERE id = ? AND rol = 'admin'").get(id);
  function datosDe(id) {
    const filas = q('SELECT l.partida, l.civ, l.puntos, l.gano, l.abandono, l.logros, l.obra, p.modo, p.meta, p.fin FROM lugares l JOIN partidas p ON p.id = l.partida WHERE l.usuario = ? ORDER BY p.id').all(id)
      .map(f => ({ ...f, logros: f.logros ? f.logros.split(',') : [], obra: f.obra ? Object.fromEntries(f.obra.split(',').map((n, i) => [obras[i], +n])) : null, otros: [] }));
    const mesa = new Map(filas.map(f => [f.partida, f]));
    for (const o of q('SELECT partida, usuario, puntos, bot FROM lugares WHERE partida IN (SELECT partida FROM lugares WHERE usuario = ?1) AND usuario IS NOT ?1').all(id)) mesa.get(o.partida).otros.push(o);
    const suyos = q('SELECT objeto, origen FROM objetos WHERE usuario = ?').all(id);
    return {
      filas, objetos: suyos.map(o => o.objeto), creados: suyos.filter(o => o.origen === 'compra').map(o => o.objeto),
      abrio: suyos.some(o => o.origen === 'cofre') || !!q('SELECT 1 FROM repetidos WHERE usuario = ? LIMIT 1').get(id),
      amigos: q('SELECT COUNT(*) AS n FROM amistades WHERE estado = 1 AND (de = ?1 OR a = ?1)').get(id).n,
      invitados: q('SELECT COUNT(*) AS n FROM invitaciones i WHERE i.de = ? AND (i.pagado = 1 OR EXISTS (SELECT 1 FROM lugares l WHERE l.usuario = i.usuario AND l.abandono = 0))').get(id).n,
    };
  }
  const guardados = id => q('SELECT logro FROM logros WHERE usuario = ? ORDER BY cuando, logro').all(id).map(l => l.logro).filter(l => EXISTEN.has(l));
  // Los que tiene, después de anotar los que haya cumplido desde la última vez.
  function logrosDe(id) {
    const hay = new Set(guardados(id)), nuevos = [...cumplidos(datosDe(id)), ...(esPionero(id) ? ['desembarco'] : []), ...(esAdmin(id) ? ['masalla'] : [])].filter(l => !hay.has(l));
    if (!nuevos.length) return [...hay];
    junto(() => { for (const l of nuevos) q('INSERT OR IGNORE INTO logros (usuario, logro, cuando) VALUES (?, ?, ?)').run(id, l, Date.now()); });
    return guardados(id);
  }
  const filtrar = (lista, tiene) => [...new Set(Array.isArray(lista) ? lista : [])].filter(l => tiene.includes(l)).slice(0, MUESTRA);
  const elegidos = (u, tiene) => { try { return filtrar(JSON.parse(u.distintivos || '[]'), tiene); } catch { return []; } };
  return {
    // Para el perfil, propio o ajeno.
    de(u) { numerar(); const logros = logrosDe(u.id); return { logros, distintivos: elegidos(u, logros) }; },
    // Los que consiguió y todavía no se le festejaron. Se piden después de de(), que anota los nuevos.
    estrenos: id => q('SELECT logro FROM logros WHERE usuario = ? AND visto = 0 ORDER BY cuando, logro').all(id).map(l => l.logro).filter(l => EXISTEN.has(l)),
    festejados(id, lista) { junto(() => { for (const l of lista) q('UPDATE logros SET visto = 1 WHERE usuario = ? AND logro = ?').run(id, l); }); },
    // Lo que no consiguió se descarta.
    elegir(id, lista) { q('UPDATE usuarios SET distintivos = ? WHERE id = ?').run(JSON.stringify(filtrar(lista, logrosDe(id))), id); },
  };
}
