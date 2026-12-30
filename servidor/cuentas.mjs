// Cuentas: quién puede entrar, su perfil y los resultados de sus partidas.
// Una cuenta se crea de tres maneras: con un enlace que llega por correo, entrando con Google o Discord (ver registro.mjs),
// o con un enlace de alta que pasa un administrador. Cada enlace sirve una vez, y con él se elige la clave. Las claves se guardan con scrypt; sesiones y enlaces, solo su huella.
//
// Los datos van a un archivo SQLite. En internet hace falta un disco permanente (un volumen de Railway):
// sin él las cuentas quedan apagadas, porque se perderían con cada publicación.

import { createRequire } from 'node:module';
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARITAS, CIVS, COLORES, LOGROS, META_MIN, META_MAX, skinsDe } from '../src/juego/consts.js';
import { OBJETOS, SOLO_ADMIN, COFRE, INVITA, RAREZAS, PREMIOS, BIENVENIDA, premioDe, sortearCofre, puedeApagar, MINIMO, puedeCiv, tienePuerto, skinsPropios } from '../src/juego/catalogo.js';
import { TERMINOS } from '../src/juego/terminos.js';
import { crearSocial, TABLAS_SOCIAL } from './social.mjs';
import { crearLogros, TABLA_LOGROS } from './logros.mjs';
import { crearPagos, TABLA_COMPRAS } from './pagos.mjs';
import { HECHOS, HECHOS_SALA } from '../src/juego/logroscuenta.js';
import { limpiarPlano } from '../src/juego/plano.js';
import { hayCorreo, hayDiscord, correoDe, sitioDe, SITIO, TOPE_CORREOS, mandarCorreo, nuevoSello, quienGoogle, quienDiscord } from './registro.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIA = 24 * 3600 * 1000;
const DURA_SESION = 90 * DIA, DURA_ALTA = 7 * DIA, DURA_ENLACE = DIA;
const PAGINA = 15;
const scrypt = promisify(crypto.scrypt);
const LARGO = 32;

const huella = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const ficha = () => crypto.randomBytes(24).toString('base64url');
const limpio = (v, max) => String(v ?? '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const entero = (v, min, max) => { const n = Math.round(Number(v)); return n >= min && n <= max ? n : null; };
const usuarioDe = v => { const u = String(v ?? '').trim().toLowerCase(); return /^[a-z0-9][a-z0-9._-]{2,19}$/.test(u) ? u : null; };

let db = null;
const hechas = new Map();
// Consultas preparadas una sola vez.
const q = sql => { let s = hechas.get(sql); if (!s) hechas.set(sql, s = db.prepare(sql)); return s; };
let juntando = false; // una dentro de otra es la misma
const junto = fn => {
  if (juntando) return fn();
  db.exec('BEGIN IMMEDIATE'); juntando = true;
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } finally { juntando = false; }
};

const TABLAS = `
  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY, usuario TEXT NOT NULL UNIQUE, nombre TEXT NOT NULL, clave TEXT,
    rol TEXT NOT NULL DEFAULT 'jugador', activo INTEGER NOT NULL DEFAULT 1, civ TEXT NOT NULL DEFAULT 'egipto', color TEXT NOT NULL DEFAULT 'dorado',
    creado INTEGER NOT NULL, visto INTEGER, alta TEXT UNIQUE, altavence INTEGER
  );
  CREATE TABLE IF NOT EXISTS sesiones (huella TEXT PRIMARY KEY, usuario INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, vence INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS partidas (id INTEGER PRIMARY KEY, clave TEXT NOT NULL UNIQUE, modo TEXT NOT NULL, meta INTEGER NOT NULL, turnos INTEGER, segundos INTEGER, fin INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS lugares (
    partida INTEGER NOT NULL REFERENCES partidas(id) ON DELETE CASCADE, lugar INTEGER NOT NULL, usuario INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    nombre TEXT NOT NULL, civ TEXT NOT NULL, color TEXT, puntos INTEGER NOT NULL, bot INTEGER NOT NULL, gano INTEGER NOT NULL, abandono INTEGER NOT NULL DEFAULT 0, logros TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (partida, lugar)
  );
  CREATE INDEX IF NOT EXISTS lugares_usuario ON lugares (usuario, partida);
  CREATE TABLE IF NOT EXISTS objetos (usuario INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, objeto TEXT NOT NULL, origen TEXT NOT NULL, cuando INTEGER NOT NULL, PRIMARY KEY (usuario, objeto));
  CREATE TABLE IF NOT EXISTS repetidos (usuario INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, objeto TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (usuario, objeto));
  CREATE TABLE IF NOT EXISTS movimientos (id INTEGER PRIMARY KEY, usuario INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, hexans INTEGER NOT NULL, saldo INTEGER NOT NULL, motivo TEXT NOT NULL, detalle TEXT NOT NULL DEFAULT '', cuando INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS movimientos_usuario ON movimientos (usuario, id);
  CREATE TABLE IF NOT EXISTS apagados (objeto TEXT PRIMARY KEY, cuando INTEGER NOT NULL, usuario INTEGER REFERENCES usuarios(id) ON DELETE SET NULL);
  CREATE TABLE IF NOT EXISTS vinculos (via TEXT NOT NULL, sub TEXT NOT NULL, usuario INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, cuando INTEGER NOT NULL, PRIMARY KEY (via, sub), UNIQUE (usuario, via));
  CREATE TABLE IF NOT EXISTS enlaces (huella TEXT PRIMARY KEY, correo TEXT NOT NULL, usuario INTEGER REFERENCES usuarios(id) ON DELETE CASCADE, cuando INTEGER NOT NULL, usado INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS salas (codigo TEXT PRIMARY KEY, datos TEXT NOT NULL, cuando INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS invitaciones (id INTEGER PRIMARY KEY, de INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, usuario INTEGER UNIQUE REFERENCES usuarios(id) ON DELETE SET NULL, cuando INTEGER NOT NULL, pagado INTEGER NOT NULL DEFAULT 0);
  CREATE INDEX IF NOT EXISTS invitaciones_de ON invitaciones (de);
  CREATE TABLE IF NOT EXISTS retirados (objeto TEXT PRIMARY KEY, cuando INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS catalogo (objeto TEXT PRIMARY KEY, precio INTEGER NOT NULL, repetido INTEGER NOT NULL);${TABLAS_SOCIAL}${TABLA_LOGROS}${TABLA_COMPRAS}`;
// salas: las que están abiertas, para recuperarlas si el servidor se reinicia (ver salas.mjs).
// invitaciones: quién llegó con el link de quién, y si ya se le pagaron los cofres a quien invitó. Si el invitado borra su cuenta el renglón queda, para que no se pueda cobrar dos veces.
// retirados: objetos que ya no vuelven, salvo que un administrador los reponga. catalogo: lo último que costó cada uno, para poder devolverlo si se borra del código.
// vinculos: con qué cuentas de afuera entra cada uno. enlaces: los que se mandaron por correo; con usuario, es para sumarle ese correo a su cuenta.
// Cuentas en uso: con clave, con Google o Discord, o con una sesión abierta (la de administrador local no tiene ninguna de las dos).
const LISTA = '(clave IS NOT NULL OR id IN (SELECT usuario FROM vinculos) OR id IN (SELECT usuario FROM sesiones))';
// Columnas que se sumaron después: se agregan a las bases que ya existían.
// visto: si su dueño ya lo miró en la colección. Lo que había antes de que existiera cuenta como visto.
// mayor: si dijo tener 18 años o más (1) o no (0). Vacío si todavía no se le preguntó. No lo ve nadie más.
// distintivos: los logros que eligió para mostrar en su isla.
// obra: con qué terminó cada jugador (pueblos, ciudades, caminos, reliquias, caballeros), para contar la partida en el historial.
// hechos: lo que hizo durante la partida (intercambios, robos, tiradas...), para los logros de cuenta. Vacío en las partidas de antes de que se anotara.
// mapa: cómo quedó el tablero (plano.js), para verlo desde el historial. Vacío en las partidas de antes de que se guardara.
const COLUMNAS = { partidas: { mapa: 'TEXT' }, usuarios: { correo: 'TEXT', hexans: 'INTEGER NOT NULL DEFAULT 0', skins: 'TEXT', sinleg: 'INTEGER NOT NULL DEFAULT 0', terminos: 'INTEGER NOT NULL DEFAULT 0', aceptados: 'INTEGER', mayor: 'INTEGER', cofres: 'INTEGER NOT NULL DEFAULT 0', diacofre: 'INTEGER NOT NULL DEFAULT 0', distintivos: 'TEXT', presencia: "TEXT NOT NULL DEFAULT ''" }, enlaces: { invita: 'TEXT' }, lugares: { obra: "TEXT NOT NULL DEFAULT ''", hechos: "TEXT NOT NULL DEFAULT ''" }, objetos: { visto: 'INTEGER NOT NULL DEFAULT 1' }, logros: { visto: 'INTEGER NOT NULL DEFAULT 0' } };
function ponerAlDia() {
  for (const [tabla, columnas] of Object.entries(COLUMNAS)) {
    const hay = db.prepare(`PRAGMA table_info(${tabla})`).all().map(c => c.name);
    for (const [k, tipo] of Object.entries(columnas)) if (!hay.includes(k)) db.exec(`ALTER TABLE ${tabla} ADD COLUMN ${k} ${tipo}`);
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS usuarios_correo ON usuarios (correo)');
}
// Regalo de bienvenida, una sola vez por cuenta.
function regalar() {
  junto(() => { for (const u of q("SELECT id FROM usuarios WHERE id NOT IN (SELECT usuario FROM movimientos WHERE motivo = 'bienvenida')").all()) mover(u.id, BIENVENIDA, 'bienvenida'); });
}

// Abre la base. publico: servidor de internet, que solo guarda si tiene un disco permanente.
export function abrirCuentas({ publico = false, carpeta = null } = {}) {
  if (db) return true;
  const donde = carpeta || process.env.DATOS || process.env.RAILWAY_VOLUME_MOUNT_PATH || (publico ? null : path.join(RAIZ, 'datos'));
  if (!donde) { console.log('Cuentas apagadas: falta un disco permanente (volumen de Railway o la variable DATOS).'); return false; }
  try {
    fs.mkdirSync(donde, { recursive: true });
    const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
    db = new DatabaseSync(path.join(donde, 'cuentas.db'));
    db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
    db.exec(TABLAS);
    ponerAlDia();
    q('DELETE FROM sesiones WHERE vence < ?').run(Date.now()); q('DELETE FROM enlaces WHERE cuando < ?').run(Date.now() - 2 * DURA_ENLACE);
  } catch (e) { console.error('Cuentas apagadas:', e.message); db = null; hechas.clear(); return false; }
  primerAdmin();
  regalar();
  revisarCatalogo();
  social.contarNovedades();
  pagos.arrancar();
  return true;
}
export function guardarSala(codigo, datos) { if (db) q('INSERT OR REPLACE INTO salas (codigo, datos, cuando) VALUES (?, ?, ?)').run(codigo, datos, Date.now()); }
export function olvidarSala(codigo) { if (db) q('DELETE FROM salas WHERE codigo = ?').run(codigo); }
export const salasGuardadas = () => (db ? q('SELECT codigo, datos, cuando FROM salas').all() : []);
export function cerrarCuentas() { if (db) { pagos.parar(); hechas.clear(); db.close(); db = null; } }

const nuevaAlta = id => { const t = ficha(); q('UPDATE usuarios SET alta = ?, altavence = ? WHERE id = ?').run(huella(t), Date.now() + DURA_ALTA, id); return t; };

// Mientras no haya un administrador con clave, cada arranque deja en el registro del servidor un enlace para crearlo.
function primerAdmin() {
  if (q("SELECT 1 FROM usuarios WHERE rol = 'admin' AND clave IS NOT NULL").get()) return;
  let u = q("SELECT id FROM usuarios WHERE rol = 'admin'").get();
  if (!u) u = { id: Number(q("INSERT INTO usuarios (usuario, nombre, rol, creado) VALUES ('admin', 'Admin', 'admin', ?)").run(Date.now()).lastInsertRowid) };
  console.log(`Cuentas: todavía no hay administrador. Para crearlo, abrí el juego con esto al final de la dirección: /#alta=${nuevaAlta(u.id)}`);
}

// ---- Claves y sesiones

async function cifrar(clave) { const sal = crypto.randomBytes(16); return `${sal.toString('hex')}:${(await scrypt(clave, sal, LARGO)).toString('hex')}`; }
async function coincide(clave, guardada) {
  // Sin usuario se hace la misma cuenta igual, para que la demora no diga si existe.
  const [sal, h] = (guardada || `${'00'.repeat(16)}:${'00'.repeat(LARGO)}`).split(':');
  const r = await scrypt(String(clave ?? '').slice(0, 200), Buffer.from(sal, 'hex'), LARGO);
  return crypto.timingSafeEqual(r, Buffer.from(h, 'hex')) && !!guardada;
}
const claveValida = c => typeof c === 'string' && c.length >= 8 && c.length <= 200;
function abrirSesion(id) {
  const t = ficha();
  q('INSERT INTO sesiones (huella, usuario, vence) VALUES (?, ?, ?)').run(huella(t), id, Date.now() + DURA_SESION);
  return t;
}
// Usuario de una sesión, o null.
export function cuentaDe(token) {
  if (!db || typeof token !== 'string' || !token) return null;
  return q('SELECT u.* FROM sesiones s JOIN usuarios u ON u.id = s.usuario WHERE s.huella = ? AND s.vence > ? AND u.activo = 1').get(huella(token), Date.now()) || null;
}
const publica = u => ({ usuario: u.usuario, nombre: u.nombre, rol: u.rol, civ: u.civ, color: u.color, retrato: retratoDe(u), creado: u.creado });
// El retrato que lleva puesto, si sigue siendo suyo. Sin uno, se lo muestra con la cara de su imperio.
const retratoDe = u => { const s = skinsDeCuenta(u); return (s && s.retrato) || null; };
const conRetrato = l => l.map(({ skins, ...u }) => ({ ...u, retrato: retratoDe({ id: u.id, skins }) }));
const porId = id => q('SELECT * FROM usuarios WHERE id = ?').get(id);
// Lo que ve cada uno de su propia cuenta: también su saldo, lo que tiene y lo que lleva puesto.
const mia = u => ({ ...publica(u), ...logros.de(u, true), estrenos: logros.estrenos(u.id), correo: u.correo, conclave: !!u.clave, vias: q('SELECT via FROM vinculos WHERE usuario = ? ORDER BY via').all(u.id).map(v => v.via), hexans: u.hexans, cofres: sumarCofres(u.id), proximo: proximoCofre(u.id), sincofres: sinCofres(), sinleg: u.sinleg, terminos: u.terminos >= TERMINOS.version, mayor: u.mayor === null ? null : !!u.mayor, compras: pagos.puede(u), presencia: social.presencia(u.id), objetos: objetosDe(u.id), nuevos: q('SELECT objeto FROM objetos WHERE usuario = ? AND visto = 0').all(u.id).map(o => o.objeto), repetidos: repetidosDe(u.id), invitados: invitadosDe(u.id), apagados: [...apagados()], skins: skinsDeCuenta(u), jugo: !!q('SELECT 1 FROM lugares WHERE usuario = ? LIMIT 1').get(u.id) });

// ---- Cofres gratis: COFRE.alta la primera vez que se entra, y después uno cada COFRE.cada días, a la medianoche de Argentina. Se juntan aunque no se entre, y se cuentan recién cuando la persona vuelve.
const HUSO = 3 * 3600 * 1000, diaDe = () => Math.floor((Date.now() - HUSO) / DIA), proximoCofre = id => (porId(id).diacofre + COFRE.cada) * DIA + HUSO;
// Con COFRES=cerrados en las variables del servidor no llega ninguno nuevo. Los que cada uno ya tiene, o le regala un administrador, se abren igual.
const sinCofres = () => process.env.COFRES === 'cerrados';
// Hasta CORTE llegaba uno por día: a quien no volvió desde entonces se le cuentan esos días, porque se habían prometido.
const CORTE = Number(process.env.COFRES_CORTE) || Date.UTC(2026, 11, 26) / DIA;
// Los que tiene hoy, y desde qué día se cuenta el próximo. El tope es solo para los semanales: los demás pueden pasarlo y no se pierden.
function cofresDe({ cofres, diacofre }, dia = diaDe()) {
  if (!diacofre) return sinCofres() ? { hay: cofres, desde: 0 } : { hay: cofres + COFRE.alta, desde: dia };
  const diarios = Math.max(0, Math.min(dia, CORTE) - diacofre), base = diacofre + diarios, semanas = sinCofres() ? 0 : Math.max(0, Math.floor((dia - base) / COFRE.cada));
  return { hay: Math.max(cofres, Math.min(COFRE.guardados, cofres + diarios + semanas)), desde: sinCofres() ? Math.max(dia, diacofre) : base + semanas * COFRE.cada };
}
function sumarCofres(id) {
  const u = porId(id), { hay, desde } = cofresDe(u);
  if (desde === u.diacofre) return u.cofres;
  junto(() => {
    q('UPDATE usuarios SET cofres = ?, diacofre = ? WHERE id = ?').run(hay, desde, id);
    if (hay > u.cofres) { q("DELETE FROM avisos WHERE usuario = ? AND tipo = 'cofre'").run(id); social.avisar(id, 'cofre', { n: hay }); }
  });
  return hay;
}

// ---- Invitar amigos con el link propio: el invitado queda como amigo al crear su cuenta y recibe INVITA.llega cofres; al terminar su primera partida quien lo invitó recibe INVITA.cofres.
const invitadosDe = id => { const { n, pagos } = q('SELECT COUNT(*) AS n, COALESCE(SUM(pagado), 0) AS pagos FROM invitaciones WHERE de = ?').get(id); return { n, pagos }; };
const quienInvita = usuario => (typeof usuario === 'string' && usuario && q(`SELECT * FROM usuarios WHERE usuario = ? AND activo = 1 AND ${LISTA}`).get(usuario.toLowerCase().slice(0, 40))) || null;
function llegoInvitado(id, invita) {
  const de = quienInvita(invita); if (!de || de.id === id) return;
  q('INSERT OR IGNORE INTO invitaciones (de, usuario, cuando) VALUES (?, ?, ?)').run(de.id, id, Date.now());
  q('INSERT OR IGNORE INTO amistades (de, a, estado, cuando) VALUES (?, ?, 1, ?)').run(de.id, id, Date.now());
  social.avisar(de.id, 'amigo', { invitado: true }, id); q('UPDATE usuarios SET cofres = cofres + ? WHERE id = ?').run(INVITA.llega, id); social.avisar(id, 'amigo', { invito: true, n: INVITA.llega }, de.id);
}
function pagarInvitacion(id) {
  const x = q('SELECT id, de FROM invitaciones WHERE usuario = ? AND pagado = 0').get(id);
  if (!x || invitadosDe(x.de).pagos >= INVITA.tope || !porId(x.de)?.activo) return;
  sumarCofres(x.de);
  q('UPDATE invitaciones SET pagado = 1 WHERE id = ?').run(x.id); q('UPDATE usuarios SET cofres = cofres + ? WHERE id = ?').run(INVITA.cofres, x.de);
  social.avisar(x.de, 'regalo', { n: INVITA.cofres, invitado: true }, id);
}

// ---- Polvo de hextorium y objetos. En la base el polvo se llama hexans, su primer nombre. Todo cambio de saldo pasa por mover, que deja su renglón en movimientos.

const ganadosDe = id => q('SELECT objeto FROM objetos WHERE usuario = ? ORDER BY cuando, objeto').all(id).map(o => o.objeto);
// Un administrador usa todo el catálogo, para probar. No se guarda en la base: no cuenta como dueño en el mercado, y si deja de ser administrador le queda solo lo que ganó.
function objetosDe(id) {
  const suyos = ganadosDe(id);
  if (porId(id)?.rol !== 'admin') return suyos;
  const fuera = new Set(q('SELECT objeto FROM retirados').all().map(o => o.objeto));
  return [...new Set([...suyos, ...Object.keys(OBJETOS).filter(o => !fuera.has(o)), ...Object.keys(SOLO_ADMIN)])];
}
// Copias de más que salieron de los cofres: quedan guardadas hasta que su dueño las convierte en polvo.
const repetidosDe = id => q('SELECT objeto, n FROM repetidos WHERE usuario = ? ORDER BY objeto').all(id).filter(r => Object.hasOwn(OBJETOS, r.objeto)).map(r => ({ objeto: r.objeto, n: r.n }));
// Lo que un administrador sacó del mercado por ahora.
const apagados = () => new Set(q('SELECT objeto FROM apagados UNION SELECT objeto FROM retirados ORDER BY objeto').all().map(o => o.objeto).filter(o => Object.hasOwn(OBJETOS, o)));
// Lo que esa cuenta puede usar: lo suyo, menos lo que está apagado.
const tieneObjeto = id => { const s = new Set(objetosDe(id)), no = apagados(); return x => s.has(x) && !no.has(x); };
function mover(id, hexans, motivo, detalle = '') {
  const { hexans: hay } = q('SELECT hexans FROM usuarios WHERE id = ?').get(id), saldo = hay + hexans;
  if (saldo < 0) falla(409, `Te faltan ${-saldo} de polvo de hextorium.`);
  q('UPDATE usuarios SET hexans = ? WHERE id = ?').run(saldo, id);
  q('INSERT INTO movimientos (usuario, hexans, saldo, motivo, detalle, cuando) VALUES (?, ?, ?, ?, ?, ?)').run(id, hexans, saldo, motivo, detalle, Date.now());
}
// Saca un objeto de todas las cuentas y devuelve a cada una lo que cuesta crearlo; las copias repetidas, a su valor de conversión.
function devolver(objeto, precio, repetido) {
  const copias = new Map(q('SELECT usuario, n FROM repetidos WHERE objeto = ?').all(objeto).map(r => [r.usuario, r.n]));
  const duenios = new Set([...q('SELECT usuario FROM objetos WHERE objeto = ?').all(objeto).map(o => o.usuario), ...copias.keys()]);
  for (const id of duenios) {
    const suyo = q('DELETE FROM objetos WHERE usuario = ? AND objeto = ?').run(id, objeto).changes, polvo = suyo * precio + (copias.get(id) || 0) * repetido;
    mover(id, polvo, 'retiro', objeto); social.avisar(id, 'retiro', { objeto, polvo });
  }
  q('DELETE FROM repetidos WHERE objeto = ?').run(objeto);
  const [grupo, variante] = objeto.split(':'); if (grupo === 'civ') q("UPDATE usuarios SET civ = 'egipto' WHERE civ = ?").run(variante);
  return duenios.size;
}
// Las caritas venían de a tres en un solo objeto (caritas:orcos). Quien lo tenía recibe las tres sueltas; las copias repetidas valen lo mismo que antes.
function separarCaritas() {
  for (const x of Object.keys(CARITAS)) {
    q("INSERT OR IGNORE INTO objetos (usuario, objeto, origen, cuando, visto) SELECT usuario, ? || substr(objeto, 8), origen, cuando, visto FROM objetos WHERE objeto LIKE 'caritas:%'").run(x);
    for (const t of ['apagados', 'retirados']) q(`INSERT OR IGNORE INTO ${t} (objeto, cuando) SELECT ? || substr(objeto, 8), cuando FROM ${t} WHERE objeto LIKE 'caritas:%'`).run(x);
  }
  q("INSERT OR IGNORE INTO repetidos (usuario, objeto, n) SELECT usuario, 'risa' || substr(objeto, 8), n FROM repetidos WHERE objeto LIKE 'caritas:%'").run();
  for (const t of ['objetos', 'repetidos', 'apagados', 'retirados', 'catalogo']) q(`DELETE FROM ${t} WHERE objeto LIKE 'caritas:%'`).run();
}
// Al arrancar: lo que se borró del código se devuelve igual, con el último costo que tuvo. Después se anotan los costos de hoy.
function revisarCatalogo() {
  junto(() => {
    separarCaritas();
    for (const x of q('SELECT * FROM catalogo').all()) if (!Object.hasOwn(OBJETOS, x.objeto)) { const n = devolver(x.objeto, x.precio, x.repetido); q('DELETE FROM catalogo WHERE objeto = ?').run(x.objeto); console.log(`Cuentas: ${x.objeto} ya no existe. Se devolvió a ${n} cuentas.`); }
    for (const o of Object.values(OBJETOS)) q('INSERT INTO catalogo (objeto, precio, repetido) VALUES (?1, ?2, ?3) ON CONFLICT (objeto) DO UPDATE SET precio = ?2, repetido = ?3').run(o.id, o.precio, RAREZAS[o.rareza].repetido);
  });
}
const dar = (id, objeto, origen) => !!q('INSERT OR IGNORE INTO objetos (usuario, objeto, origen, cuando, visto) VALUES (?, ?, ?, ?, ?)').run(id, objeto, origen, Date.now(), origen === 'compra' ? 1 : 0).changes;
// Paga lo que dejó una partida, hasta el tope del día. Devuelve cuánto fue.
function premiar(id, modo, fila, clave) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const { n } = q('SELECT COALESCE(SUM(hexans), 0) AS n FROM movimientos WHERE usuario = ? AND motivo = ? AND cuando >= ?').get(id, modo, hoy.getTime());
  const premio = Math.min(premioDe(modo, fila), Math.max(0, PREMIOS[modo].dia - n));
  if (premio > 0) mover(id, premio, modo, clave);
  return premio;
}
// Dejó una partida con otras personas y no volvió: pierde polvo, sin quedar debajo de cero, y le llega el aviso.
function castigar(id, clave, sala, como = {}) {
  const u = porId(id); if (!u) return;
  const polvo = Math.min(PREMIOS.sala.abandono, u.hexans);
  if (polvo) mover(id, -polvo, 'abandono', clave);
  social.avisar(id, 'abandono', { polvo, sala, ...como });
}
// La abandonó del todo antes de que terminara: paga en el momento, y el resultado final no le vuelve a cobrar.
export function cobrarAbandono({ clave, usuario, sala }) { if (db) junto(() => castigar(usuario, clave, sala, { quiso: true })); }
// La partida se cerró sin resultado: no volvió nadie, o nadie jugaba hace rato (quieta). A todos les llega el mismo aviso; paga solo quien la dejó.
export function castigarMesa({ clave, mesa, sala, quieta = false }) {
  if (db) junto(() => { for (const m of mesa) if (m.usuario && !m.pagado) {
    if (m.abandono) castigar(m.usuario, clave, sala, { cerro: true });
    else if (porId(m.usuario)) social.avisar(m.usuario, 'abandono', { polvo: 0, sala, cerro: true, ...(quieta ? { quieta } : {}) });
  } });
}
function skinsDeCuenta(u) { try { return skinsDe(skinsPropios(skinsDe(JSON.parse(u.skins || 'null')), tieneObjeto(u.id))); } catch { return null; } }
// Para las salas: qué puede usar esa cuenta.
export const armarioDe = id => { const tiene = tieneObjeto(id); return { civ: c => puedeCiv(c, tiene), puerto: c => tienePuerto(c, tiene), skins: s => skinsDe(skinsPropios(skinsDe(s), tiene)) }; };

// Intentos fallidos: por dirección y por usuario, para frenar a quien prueba claves.
const fallos = new Map();
const VENTANA = 10 * 60 * 1000;
const frenado = (k, max) => { const f = fallos.get(k); return !!f && f.hasta > Date.now() && f.n >= max; };
function anotarFallo(k) {
  if (fallos.size > 5000) for (const [x, f] of fallos) if (f.hasta < Date.now()) fallos.delete(x);
  const f = fallos.get(k);
  if (f && f.hasta > Date.now()) f.n++; else fallos.set(k, { n: 1, hasta: Date.now() + VENTANA });
}

// ---- Resultados

const OBRA = ['pueblos', 'ciudades', 'caminos', 'reliquias', 'caballeros'];
const logros = crearLogros({ q, junto, obras: OBRA, lista: LISTA, alConseguir: (id, l) => social.contarAmigos(id, 'logro', l) });
// De lo que informa el navegador entra solo lo conocido, en números y con tope. deSala: lo que anotó el servidor de salas.
function hechosDe(o, deSala) {
  const r = {};
  if (o && typeof o === 'object') for (const [k, max] of Object.entries(HECHOS)) if (Object.hasOwn(o, k) && Number.isInteger(o[k]) && o[k] > 0) r[k] = Math.min(max, o[k]);
  if (deSala) for (const k of HECHOS_SALA) if (deSala[k]) r[k] = 1;
  return Object.keys(r).length ? JSON.stringify(r) : '';
}
// Guarda el resultado final. mesa: por lugar, { usuario, nombre, abandono, hechos } de las personas; el resto son bots. Devuelve si quedó guardado.
export function guardarPartida({ clave, modo, r, mesa, sala = '' }) {
  if (!db || !r || !Array.isArray(r.jugadores) || !mesa.some(m => m.usuario)) return false;
  if (typeof clave !== 'string' || !/^[\w-]{8,64}$/.test(clave)) return false;
  const js = r.jugadores, meta = entero(r.meta, META_MIN, META_MAX);
  if (js.length < 2 || js.length > 4 || js.length < mesa.length || !meta) return false;
  const filas = js.map((j, i) => ({
    puntos: entero(j && j.puntos, 0, 30), civ: j && Object.hasOwn(CIVS, j.civ) ? j.civ : null, color: j && Object.hasOwn(COLORES, j.color) ? j.color : null, gano: !!(j && j.gano),
    logros: LOGROS.filter(k => j && Array.isArray(j.logros) && j.logros.includes(k)).join(','),
    hechos: hechosDe(j && j.hechos, mesa[i] && mesa[i].hechos),
    obra: OBRA.map(k => entero(j && j.obra && j.obra[k], 0, 99) ?? 0),
    nombre: mesa[i] ? mesa[i].nombre : limpio(j && j.nombre, 24) || 'Bot', usuario: (mesa[i] && mesa[i].usuario) || null, bot: !mesa[i], abandono: !!(mesa[i] && mesa[i].abandono), pagado: !!(mesa[i] && mesa[i].pagado),
  }));
  for (const f of filas) if (f.usuario && !porId(f.usuario)) f.usuario = null; // borró su cuenta mientras jugaba
  if (filas.some(f => f.puntos === null || !f.civ) || filas.filter(f => f.gano).length !== 1 || filas.find(f => f.gano).puntos < meta) return false;
  const mapa = limpiarPlano(r.mapa, js.length);
  return junto(() => {
    const p = q('INSERT OR IGNORE INTO partidas (clave, modo, meta, turnos, segundos, fin, mapa) VALUES (?, ?, ?, ?, ?, ?, ?)').run(clave, modo, meta, entero(r.turnos, 0, 9999), entero(r.segundos, 0, DIA / 1000), Date.now(), mapa && JSON.stringify(mapa));
    if (!p.changes) return true; // ya estaba: el mismo resultado mandado dos veces
    filas.forEach((f, i) => { q('INSERT INTO lugares (partida, lugar, usuario, nombre, civ, color, puntos, bot, gano, abandono, logros, obra, hechos) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(p.lastInsertRowid, i, f.usuario, f.nombre, f.civ, f.color, f.puntos, +f.bot, +f.gano, +f.abandono, f.logros, f.obra.some(Boolean) ? f.obra.join(',') : '', f.usuario ? f.hechos : '');
      if (f.usuario && f.abandono && modo === 'sala') { if (!f.pagado) castigar(f.usuario, clave, sala); }
      else if (f.usuario) { premiar(f.usuario, modo, { ...f, logros: f.logros ? f.logros.split(',').length : 0 }, clave); if (!f.abandono) pagarInvitacion(f.usuario); }
    });
    return true;
  });
}

// Todo sale de los resultados guardados: no hay contadores aparte que se puedan desfasar. Irse a mitad de una partida cuenta como perdida.
function estadisticas(id) {
  const filas = q('SELECT l.civ, l.puntos, l.gano AND NOT l.abandono AS gano, l.logros, p.modo FROM lugares l JOIN partidas p ON p.id = l.partida WHERE l.usuario = ? ORDER BY p.id').all(id);
  const modos = { sala: { n: 0, g: 0 }, bots: { n: 0, g: 0 } }, civs = {}, logros = Object.fromEntries(LOGROS.map(k => [k, 0]));
  let racha = 0, mejor = 0, ganadas = 0, puntos = 0;
  for (const f of filas) {
    const c = civs[f.civ] ??= { n: 0, g: 0 }, m = modos[f.modo];
    c.n++; m.n++; puntos += f.puntos;
    if (f.gano) { c.g++; m.g++; ganadas++; racha++; mejor = Math.max(mejor, racha); } else racha = 0;
    for (const k of f.logros ? f.logros.split(',') : []) logros[k]++;
  }
  return { jugadas: filas.length, ganadas, racha, mejor, promedio: filas.length ? Math.round(puntos / filas.length * 10) / 10 : 0, modos, civs, logros };
}

// polvo: lo que le dejó esa partida; solo se cuenta en el historial propio.
function historial(id, antes, cuantas = PAGINA, propio = false) {
  const ps = q(`SELECT p.*, l.lugar AS yo, (SELECT SUM(m.hexans) FROM movimientos m WHERE m.usuario = l.usuario AND m.detalle = p.clave) AS polvo FROM lugares l JOIN partidas p ON p.id = l.partida
    WHERE l.usuario = ?1 AND p.id < ?2 ORDER BY p.id DESC LIMIT ?3`).all(id, antes || Number.MAX_SAFE_INTEGER, cuantas + 1);
  const lista = ps.slice(0, cuantas).map(p => ({
    id: p.id, modo: p.modo, meta: p.meta, turnos: p.turnos, segundos: p.segundos, fin: p.fin, ...(propio ? { polvo: p.polvo || 0, mapa: !!p.mapa } : {}),
    jugadores: q('SELECT l.lugar, l.nombre, l.civ, l.color, l.puntos, l.bot, l.gano, l.abandono, l.logros, l.obra, u.usuario FROM lugares l LEFT JOIN usuarios u ON u.id = l.usuario AND u.activo = 1 WHERE l.partida = ? ORDER BY l.gano DESC, l.puntos DESC, l.lugar').all(p.id).map(({ lugar, logros, obra, ...j }) => ({ ...j, logros: logros ? logros.split(',') : [], obra: obra ? Object.fromEntries(obra.split(',').map((n, i) => [OBRA[i], +n])) : null, yo: lugar === p.yo })),
  }));
  return { lista, mas: ps.length > cuantas };
}
// Cómo quedó el tablero de una partida que jugó. Los jugadores van en el orden de la mesa.
function mapaDe(id, partida) {
  const p = q('SELECT p.id, p.meta, p.mapa, l.lugar FROM partidas p JOIN lugares l ON l.partida = p.id WHERE p.id = ? AND l.usuario = ?').get(partida, id);
  if (!p || !p.mapa) return null;
  return { mapa: JSON.parse(p.mapa), meta: p.meta, yo: p.lugar, jugadores: q('SELECT nombre, civ, color, puntos, bot, gano, logros, obra FROM lugares WHERE partida = ? ORDER BY lugar').all(p.id)
    .map(({ logros, obra, ...j }) => ({ ...j, logros: logros ? logros.split(',') : [], obra: obra ? Object.fromEntries(obra.split(',').map((n, i) => [OBRA[i], +n])) : null })) };
}

// ---- Pedidos

class Falla extends Error { constructor(estado, texto) { super(texto); this.estado = estado; } }
const falla = (estado, texto) => { throw new Falla(estado, texto); };

const porAlta = t => (typeof t === 'string' && t && q('SELECT * FROM usuarios WHERE alta = ? AND altavence > ? AND activo = 1').get(huella(t), Date.now())) || falla(404, 'Este enlace ya se usó o venció. Pedí uno nuevo.');
// Un enlace de los que llegan por correo, si todavía vale.
const porCorreo = t => (typeof t === 'string' && t && q('SELECT * FROM enlaces WHERE huella = ? AND usado = 0 AND cuando > ?').get(huella(t), Date.now() - DURA_ENLACE)) || null;
const conCorreo = c => q('SELECT * FROM usuarios WHERE correo = ?').get(c) || null;
// Crea una cuenta. El usuario, con el que se la busca, sale del nombre; si está tomado lleva números.
function nuevaCuenta(nombre, { correo = null, clave = null, invita = null } = {}) {
  const visible = limpio(nombre, 16) || 'Jugador';
  const base = visible.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14).padEnd(3, '0'), limpia = /^0*$/.test(base) ? 'jugador' : base;
  let usuario = limpia;
  while (q('SELECT 1 FROM usuarios WHERE usuario = ?').get(usuario)) usuario = `${limpia}${crypto.randomInt(10, 99999)}`;
  const id = Number(q('INSERT INTO usuarios (usuario, nombre, correo, clave, creado, visto) VALUES (?, ?, ?, ?, ?, ?)').run(usuario, visible, correo, clave, Date.now(), Date.now()).lastInsertRowid);
  regalar(); llegoInvitado(id, invita);
  return id;
}
// Manda un enlace. Lo que se responde es igual exista o no la cuenta, para no contarle a cualquiera quién juega.
async function mandarEnlace(correo, tipo, usuario, { ip, origen, esLocal }, invita = null) {
  if (!hayCorreo() && !esLocal) falla(503, 'Por ahora no se pueden mandar mails.');
  const kIp = `correo ip ${ip}`, kC = `correo a ${correo}`;
  if (frenado(kIp, 8) || frenado(kC, 3)) falla(429, 'Ya te mandamos varios. Fijate en el correo no deseado, o probá de nuevo en unos minutos.');
  if (q('SELECT COUNT(*) AS n FROM enlaces WHERE cuando > ?').get(Date.now() - DIA).n >= TOPE_CORREOS) falla(503, 'Hoy ya no podemos mandar más mails. Probá mañana.');
  anotarFallo(kIp); anotarFallo(kC);
  const t = ficha(), enlace = `${sitioDe(origen, esLocal) || SITIO}/#alta=${t}`;
  q('INSERT INTO enlaces (huella, correo, usuario, cuando, invita) VALUES (?, ?, ?, ?, ?)').run(huella(t), correo, usuario, Date.now(), invita);
  // En la computadora de desarrollo, sin correo configurado, el enlace se muestra ahí mismo.
  if (!hayCorreo()) return { enlace };
  try { await mandarCorreo(correo, tipo, enlace); } catch (e) { console.error(e.message); q('DELETE FROM enlaces WHERE huella = ?').run(huella(t)); falla(502, 'No pudimos mandar el mail. Probá de nuevo en un rato.'); }
  return {};
}
// Entra, o crea la cuenta, con alguien que ya comprobó Google o Discord. Con usuario, se lo suma a esa cuenta.
function porVia(via, quien, usuario = null, invita = null) {
  const ya = q('SELECT usuario FROM vinculos WHERE via = ? AND sub = ?').get(via, quien.sub);
  if (usuario) {
    if (ya && ya.usuario !== usuario) falla(409, 'Esa cuenta ya la usa otro jugador de Hextorium.');
    if (!ya) { if (q('SELECT 1 FROM vinculos WHERE usuario = ? AND via = ?').get(usuario, via)) falla(409, 'Ya tenés otra cuenta conectada. Quitala primero.'); unir(via, quien.sub, usuario); }
    return usuario;
  }
  if (ya) return ya.usuario;
  return junto(() => { const u = quien.correo && conCorreo(quien.correo), id = u ? u.id : nuevaCuenta(quien.nombre, { correo: quien.correo, invita }); unir(via, quien.sub, id); return id; });
}
const unir = (via, sub, usuario) => q('INSERT INTO vinculos (via, sub, usuario, cuando) VALUES (?, ?, ?, ?)').run(via, sub, usuario, Date.now());
function entrarComo(id) {
  const u = porId(id);
  if (!u.activo) falla(403, 'Esta cuenta está suspendida.');
  q('UPDATE usuarios SET visto = ? WHERE id = ?').run(Date.now(), id);
  return { token: abrirSesion(id), yo: mia(u) };
}
const VIAS = {
  async google(d) { return (await quienGoogle(d.credencial)) || falla(401, 'Google no confirmó la cuenta. Probá de nuevo.'); },
  async discord(d, { origen, esLocal }) {
    if (!hayDiscord()) falla(404, 'No existe.');
    const sitio = sitioDe(origen, esLocal) || falla(400, 'Desde esta dirección no se puede entrar con Discord.');
    return (await quienDiscord({ codigo: String(d.codigo ?? '').slice(0, 200), verificador: String(d.verificador ?? '').slice(0, 128), vuelta: `${sitio}/` })) || falla(401, 'Discord no confirmó la cuenta. Probá de nuevo.');
  },
};
// Cualquier error de afuera (Google o Discord caídos) se cuenta en simple.
async function comprobar(via, d, con) {
  if (typeof via !== 'string' || !Object.hasOwn(VIAS, via)) falla(404, 'No existe.');
  const k = `via ip ${con.ip}`; if (frenado(k, 20)) falla(429, 'Demasiados intentos. Probá de nuevo en unos minutos.');
  try { return await VIAS[via](d, con); } catch (e) { anotarFallo(k); if (e instanceof Falla) throw e; console.error(e.message); return falla(502, 'No pudimos hablar con ese servicio. Probá de nuevo en un rato.'); }
}
const listaUsuarios = () => conRetrato(q(`SELECT u.id, u.usuario, u.nombre, u.rol, u.civ, u.skins, u.activo, u.visto, u.creado, u.cofres, u.diacofre, (u.clave IS NOT NULL OR u.id IN (SELECT usuario FROM vinculos)) AS lista, u.correo IS NOT NULL AS conmail, (SELECT COUNT(*) FROM abiertos a WHERE a.usuario = u.id) AS abrio,
  (SELECT COUNT(*) FROM compras c WHERE c.usuario = u.id AND c.estado IN ('pagada', 'revisar')) AS compras,
  (SELECT COUNT(*) FROM lugares l WHERE l.usuario = u.id) AS partidas FROM usuarios u ORDER BY u.id`).all()).map(({ diacofre, ...u }) => ({ ...u, cofres: cofresDe({ cofres: u.cofres, diacofre }).hay }));

const social = crearSocial({ q, junto, falla, frenado, anotar: anotarFallo, conRetrato, LISTA });
const pagos = crearPagos({ q, junto, falla, frenado, anotar: anotarFallo, porId, ganados: ganadosDe, apagados, retirados: () => new Set(q('SELECT objeto FROM retirados').all().map(o => o.objeto)), dar, mover, sumarCofres, avisar: social.avisar });
// Para las salas: avisos, y quién es un jugador.
export const enlazarSalas = x => social.conectar(x);
export const jugadorPor = usuario => { try { return db ? social.quien(usuario) : null; } catch { return null; } };
export const avisarA = (id, tipo, datos, de) => { if (db) social.avisar(id, tipo, datos, de); };
export const frenar = (k, max) => { if (frenado(k, max)) return true; anotarFallo(k); return false; };
// La cara de una cuenta y cuánto jugó, para que el anfitrión sepa quién quiere entrar.
export const caraDe = id => { const u = db && porId(id); return u ? { ...conRetrato([{ id, usuario: u.usuario, nombre: u.nombre, civ: u.civ, color: u.color, skins: u.skins }])[0], id: undefined, partidas: q('SELECT COUNT(*) AS n FROM lugares WHERE usuario = ?').get(id).n } : null; };
// Se quedó mirando la partida de un amigo hasta el final.
export const miroHasta = id => { if (db) logros.anotar(id, 'tribuna'); };
// Para señalar en la lista las salas donde hay un amigo.
export const escondido = id => !!db && social.presencia(id) === 'oculto';
export const amigosDe = id => (db ? q('SELECT CASE WHEN de = ?1 THEN a ELSE de END AS id FROM amistades WHERE estado = 1 AND (de = ?1 OR a = ?1)').all(id).map(x => x.id) : []);
// Una página de antes acepta sin decir la edad: queda vacía, y se le pregunta cuando recargue.
const aceptar = (id, mayor) => q('UPDATE usuarios SET terminos = ?, aceptados = ?, mayor = COALESCE(?, mayor) WHERE id = ?').run(TERMINOS.version, Date.now(), typeof mayor === 'boolean' ? +mayor : null, id);

// Borra una cuenta con todo lo suyo. Su mail queda libre. En las partidas compartidas queda el resultado, sin su nombre.
const quitarCuenta = u => junto(() => { q("UPDATE lugares SET nombre = 'Jugador' WHERE usuario = ?").run(u.id); if (u.correo) q('DELETE FROM enlaces WHERE correo = ?').run(u.correo); q('DELETE FROM usuarios WHERE id = ?').run(u.id); });

// Sin sesión.
const LIBRES = {
  async entrar(d, { ip }) {
    const usuario = String(d.usuario ?? '').trim().toLowerCase().slice(0, 120), kIp = `ip ${ip}`, kUs = `us ${usuario}`;
    if (frenado(kIp, 12) || frenado(kUs, 30)) falla(429, 'Demasiados intentos. Probá de nuevo en unos minutos.');
    const u = q('SELECT * FROM usuarios WHERE usuario = ?1 OR correo = ?1').get(usuario);
    if (!(await coincide(d.clave, u && u.clave)) || !u.activo) { anotarFallo(kIp); anotarFallo(kUs); falla(401, 'El mail o la clave no coinciden.'); }
    q('UPDATE usuarios SET visto = ? WHERE id = ?').run(Date.now(), u.id);
    return { token: abrirSesion(u.id), yo: mia(u) };
  },
  // Solo en la computadora donde corre el juego en desarrollo: entra como el administrador sin pedir clave.
  // No existe en el servidor de internet ni para los demás equipos de la red.
  local(d, { esLocal }) {
    if (!esLocal) falla(404, 'No existe.');
    const u = q("SELECT * FROM usuarios WHERE rol = 'admin' AND activo = 1 ORDER BY id").get();
    return { token: abrirSesion(u.id), yo: mia(u) };
  },
  // Mercado Pago avisa que cambió un pago.
  // Botón de arrepentimiento: anda igual sin haber entrado.
  arrepentir: (d, { ip, cabeceras }) => pagos.arrepentir(d, cuentaDe((/^Bearer (.+)$/.exec(cabeceras.authorization || '') || [])[1]), ip, correoDe),
  mercadopago: (d, { url, cabeceras }) => pagos.aviso(url, cabeceras),
  // Con qué se puede entrar en este servidor.
  opciones: (d, { esLocal }) => ({ ventas: pagos.vendiendo(), correo: hayCorreo() || esLocal, google: process.env.GOOGLE_CLIENT_ID ? { id: process.env.GOOGLE_CLIENT_ID, sello: nuevoSello() } : null, discord: hayDiscord() ? process.env.DISCORD_CLIENT_ID : null }),
  // Crear la cuenta o recuperar la clave: el mismo enlace, según ese correo ya tenga cuenta o no.
  async correo(d, con) {
    const correo = correoDe(d.correo) || falla(400, 'Ese mail no parece estar bien escrito.'), u = conCorreo(correo);
    if (u && !u.activo) return {};
    return mandarEnlace(correo, u ? 'clave' : 'crear', null, con, u ? null : quienInvita(d.invita)?.usuario ?? null);
  },
  async via(d, con) { return entrarComo(porVia(d.via, await comprobar(d.via, d, con), null, d.invita)); },
  // De quién es un link de invitación, para mostrarlo al crear la cuenta.
  invita(d, { ip }) {
    const k = `invita ip ${ip}`; if (frenado(k, 60)) falla(429, 'Probá de nuevo en unos minutos.');
    anotarFallo(k);
    const u = quienInvita(d.usuario) || falla(404, 'Ese link no es de nadie.'), [{ usuario, nombre, civ, color, retrato }] = conRetrato([u]);
    return { usuario, nombre, civ, color, retrato };
  },
  altaver(d) {
    const e = porCorreo(d.alta);
    if (!e) { const u = porAlta(d.alta); return { usuario: u.usuario, nombre: u.nombre, nueva: !u.clave }; }
    if (e.usuario) return { sumar: true, correo: e.correo, usuario: porId(e.usuario).usuario };
    const u = conCorreo(e.correo); return { usuario: e.correo, nombre: u ? u.nombre : '', nueva: !u, correo: e.correo };
  },
  async alta(d) {
    const e = porCorreo(d.alta);
    if (e && e.usuario) {
      const de = conCorreo(e.correo); if (de && de.id !== e.usuario) falla(409, 'Ese mail ya es de otra cuenta.');
      junto(() => { q('UPDATE usuarios SET correo = ? WHERE id = ?').run(e.correo, e.usuario); q('UPDATE enlaces SET usado = 1 WHERE usuario = ?').run(e.usuario); });
      return { sumado: e.correo };
    }
    if (e) {
      if (!claveValida(d.clave)) falla(400, 'La clave necesita al menos 8 caracteres.');
      const cifrada = await cifrar(d.clave);
      const id = junto(() => {
        if (!porCorreo(d.alta)) falla(404, 'Este enlace ya se usó o venció. Pedí uno nuevo.'); // se vuelve a mirar: sirve una sola vez
        const u = conCorreo(e.correo); if (u && !u.activo) falla(403, 'Esta cuenta está suspendida.');
        q('UPDATE enlaces SET usado = 1 WHERE correo = ? AND usuario IS NULL').run(e.correo);
        if (!u) return nuevaCuenta(d.nombre, { correo: e.correo, clave: cifrada, invita: e.invita });
        q('UPDATE usuarios SET clave = ?, nombre = ? WHERE id = ?').run(cifrada, limpio(d.nombre, 16) || u.nombre, u.id); q('DELETE FROM sesiones WHERE usuario = ?').run(u.id);
        return u.id;
      });
      if (d.acepto === true) aceptar(id, d.mayor);
      return entrarComo(id);
    }
    porAlta(d.alta);
    if (!claveValida(d.clave)) falla(400, 'La clave necesita al menos 8 caracteres.');
    const clave = await cifrar(d.clave), u = porAlta(d.alta); // se vuelve a mirar: el enlace sirve una sola vez
    q('UPDATE usuarios SET clave = ?, nombre = ?, alta = NULL, altavence = NULL, visto = ? WHERE id = ?').run(clave, limpio(d.nombre, 16) || u.nombre, Date.now(), u.id);
    q('DELETE FROM sesiones WHERE usuario = ?').run(u.id); if (d.acepto === true) aceptar(u.id, d.mayor);
    return { token: abrirSesion(u.id), yo: mia(q('SELECT * FROM usuarios WHERE id = ?').get(u.id)) };
  },
};
// Con sesión: reciben los datos y el usuario.
const PROPIOS = {
  ...social.PROPIOS,
  terminos(d, { u }) { aceptar(u.id, d.mayor); return { yo: mia(porId(u.id)) }; },
  // Cuántas sesiones abiertas hay. Con { cerrar: true } deja solo esta.
  sesiones(d, { u, token }) {
    if (d.cerrar === true) q('DELETE FROM sesiones WHERE usuario = ? AND huella <> ?').run(u.id, huella(token));
    return { n: q('SELECT COUNT(*) AS n FROM sesiones WHERE usuario = ? AND vence > ?').get(u.id, Date.now()).n };
  },
  // Borra la cuenta y todo lo suyo. En las partidas compartidas queda el resultado, sin su nombre.
  async borrar(d, { u }) {
    const k = `clave ${u.id}`;
    if (frenado(k, 8)) falla(429, 'Demasiados intentos. Probá de nuevo en unos minutos.');
    if (String(d.confirma ?? '').trim().toLowerCase() !== 'borrar') falla(400, 'Escribí la palabra borrar para confirmar.');
    if (u.clave && !(await coincide(d.clave, u.clave))) { anotarFallo(k); falla(400, 'La clave no coincide.'); }
    if (u.rol === 'admin' && !q("SELECT 1 FROM usuarios WHERE rol = 'admin' AND activo = 1 AND clave IS NOT NULL AND id <> ?").get(u.id)) falla(409, 'Es la única cuenta de administrador. No se puede borrar.');
    quitarCuenta(u);
    return {};
  },
  yo(d, { u }) { q('UPDATE usuarios SET visto = ? WHERE id = ?').run(Date.now(), u.id); return { yo: mia(u) }; },
  salir(d, { token }) { q('DELETE FROM sesiones WHERE huella = ?').run(huella(token)); return {}; },
  perfil: (d, { u }) => ({ yo: mia(u), est: estadisticas(u.id) }),
  // La partida contra bots corre en el navegador: cuando se cierra sola por no volver, él lo cuenta y queda el aviso, una vez por partida.
  vencio(d, { u }) {
    const clave = String(d.clave ?? '').slice(0, 64), k = `vencio ${u.id}`;
    if (!/^[\w-]{8,64}$/.test(clave)) falla(400, 'Esa partida no existe.');
    if (q("SELECT datos FROM avisos WHERE usuario = ? AND tipo = 'abandono'").all(u.id).some(a => JSON.parse(a.datos).clave === clave)) return {};
    if (frenado(k, 20)) falla(429, 'Probá de nuevo en unos minutos.');
    anotarFallo(k); social.avisar(u.id, 'abandono', { polvo: 0, bots: true, cerro: true, clave });
    return {};
  },
  historial: (d, { u }) => historial(u.id, entero(d.antes, 1, Number.MAX_SAFE_INTEGER), PAGINA, true),
  mapa: (d, { u }) => mapaDe(u.id, entero(d.id, 1, Number.MAX_SAFE_INTEGER)) || falla(404, 'El mapa de esa partida no quedó guardado.'),
  editar(d, { u }) {
    const nombre = d.nombre === undefined ? u.nombre : limpio(d.nombre, 16);
    if (!nombre) falla(400, 'Escribí un nombre.');
    if (d.civ !== undefined && d.civ !== u.civ && !puedeCiv(d.civ, tieneObjeto(u.id))) falla(403, 'Todavía no tenés ese imperio.');
    q('UPDATE usuarios SET nombre = ?, civ = ?, color = ? WHERE id = ?').run(nombre, Object.hasOwn(CIVS, d.civ) ? d.civ : u.civ, Object.hasOwn(COLORES, d.color) ? d.color : u.color, u.id);
    return { yo: mia(q('SELECT * FROM usuarios WHERE id = ?').get(u.id)) };
  },
  async clave(d, { u, token }) {
    const k = `clave ${u.id}`;
    if (frenado(k, 8)) falla(429, 'Demasiados intentos. Probá de nuevo en unos minutos.');
    if (u.clave && !(await coincide(d.actual, u.clave))) { anotarFallo(k); falla(400, 'La clave actual no coincide.'); }
    if (!claveValida(d.nueva)) falla(400, 'La clave nueva necesita al menos 8 caracteres.');
    q('UPDATE usuarios SET clave = ? WHERE id = ?').run(await cifrar(d.nueva), u.id);
    q('DELETE FROM sesiones WHERE usuario = ? AND huella <> ?').run(u.id, huella(token)); // se cierran las demás
    return { yo: mia(porId(u.id)) };
  },
  // Suma o cambia el correo: queda puesto recién cuando se abre el enlace que llega ahí.
  async micorreo(d, { u, ...con }) {
    const correo = correoDe(d.correo) || falla(400, 'Ese mail no parece estar bien escrito.');
    if (correo === u.correo) falla(409, 'Ese ya es tu mail.');
    return mandarEnlace(correo, 'sumar', u.id, con);
  },
  async conectar(d, { u, ...con }) { porVia(d.via, await comprobar(d.via, d, con), u.id); return { yo: mia(porId(u.id)) }; },
  desconectar(d, { u }) {
    const n = q('SELECT COUNT(*) AS n FROM vinculos WHERE usuario = ? AND via <> ?').get(u.id, String(d.via ?? '')).n;
    if (!u.clave && !n) falla(409, 'Es la única forma que tenés de entrar. Poné una clave primero.');
    q('DELETE FROM vinculos WHERE usuario = ? AND via = ?').run(u.id, String(d.via ?? ''));
    return { yo: mia(porId(u.id)) };
  },
  // El perfil de otro jugador: lo que se puede mostrar, sin saldo ni datos de acceso.
  ficha(d, { u: yo }) {
    const u = q('SELECT * FROM usuarios WHERE usuario = ? AND activo = 1 AND ' + LISTA).get(String(d.usuario ?? '').slice(0, 40)) || falla(404, 'No encontramos a ese jugador.');
    return { jugador: { ...publica(u), ...logros.de(u), rol: undefined, skins: skinsDeCuenta(u), objetos: ganadosDe(u.id).length }, lazo: social.lazo(yo.id, u.id), estado: social.lazo(yo.id, u.id) === 'amigos' ? social.estadoDe(u.id) : null, est: estadisticas(u.id), hist: historial(u.id, null, 5).lista };
  },
  // Por usuario (como empieza) o por mail, que tiene que estar entero: así nadie puede ir adivinando mails. El mail nunca se devuelve.
  jugadores(d, { u: yo }) {
    const crudo = String(d.texto ?? '').trim().slice(0, 120), mail = crudo.includes('@'), k = `buscar ${yo.id}`;
    let como;
    if (mail) {
      if (frenado(k, 20)) falla(429, 'Buscaste muchos mails. Probá de nuevo en unos minutos.');
      anotarFallo(k); como = correoDe(crudo);
    } else { como = crudo.toLowerCase().replace(/[^a-z0-9._-]/g, ''); if (como.length < 3 || como !== crudo.toLowerCase()) como = null; }
    if (!como) return { jugadores: [] };
    return { jugadores: conRetrato(q(`SELECT id, usuario, nombre, civ, color, skins, (SELECT COUNT(*) FROM lugares l WHERE l.usuario = u.id) AS partidas FROM usuarios u
      WHERE activo = 1 AND ${LISTA} AND ${mail ? 'correo = ?' : 'substr(usuario, 1, length(?1)) = ?1'} ORDER BY length(usuario), usuario LIMIT 20`).all(como)).map(({ id, ...j }) => ({ ...j, lazo: social.lazo(yo.id, id) })) };
  },
  // Lo que va apareciendo mientras se escribe: el usuario o el nombre, por cualquier parte. Primero los amigos y los que empiezan así.
  // Con un mail a medias no se sugiere a nadie: sería una forma de averiguar mails ajenos.
  sugerir(d, { u: yo }) {
    const texto = String(d.texto ?? '').trim().toLowerCase().slice(0, 40), k = `sugerir ${yo.id}`;
    if (texto.length < 2 || texto.includes('@')) return { jugadores: [] };
    if (frenado(k, 400)) falla(429, 'Buscaste muchas veces. Probá de nuevo en unos minutos.');
    anotarFallo(k);
    const llano = texto.normalize('NFD').replace(/[^a-z0-9._-]/g, '');
    return { jugadores: conRetrato(q(`SELECT id, usuario, nombre, civ, color, skins FROM usuarios u
      WHERE activo = 1 AND id <> ?1 AND ${LISTA} AND ((length(?2) > 1 AND instr(usuario, ?2) > 0) OR instr(lower(nombre), ?3) > 0)
      ORDER BY EXISTS (SELECT 1 FROM amistades a WHERE a.estado = 1 AND ((a.de = u.id AND a.a = ?1) OR (a.a = u.id AND a.de = ?1))) DESC,
        (substr(usuario, 1, length(?2)) = ?2 OR substr(lower(nombre), 1, length(?3)) = ?3) DESC, length(usuario), usuario LIMIT 6`).all(yo.id, llano, texto)).map(({ id, ...j }) => ({ ...j, lazo: social.lazo(yo.id, id) })) };
  },
  // ---- Tienda. Los precios y el sorteo los pone siempre el servidor.
  movimientos: (d, { u }) => ({ lista: q('SELECT hexans, saldo, motivo, detalle, cuando FROM movimientos WHERE usuario = ? ORDER BY id DESC LIMIT 30').all(u.id) }),
  comprar(d, { u }) {
    const o = Object.hasOwn(OBJETOS, d.objeto) ? OBJETOS[d.objeto] : falla(404, 'Eso no está en la tienda.');
    if (apagados().has(o.id)) falla(409, 'Eso no está disponible por ahora.');
    junto(() => { if (!dar(u.id, o.id, 'compra')) falla(409, 'Ya lo tenés.'); mover(u.id, -o.precio, 'compra', o.id); });
    return { yo: mia(porId(u.id)) };
  },
  // Compras con dinero (ver pagos.mjs): qué hay y a cuánto, empezar a pagar, cómo quedó una, y las que ya hizo.
  ofertas: (d, { u }) => ({ ofertas: pagos.ofertas(u) }),
  pagar: (d, { u, origen, esLocal }) => pagos.pagar(u, d, sitioDe(origen, esLocal) || SITIO),
  async compra(d, { u }) { const c = await pagos.ver(u, d.ref); return { ...c, yo: mia(porId(u.id)) }; },
  miscompras: (d, { u }) => ({ lista: pagos.suyas(u.id) }),
  // Los cofres que abrió y qué salió de cada uno.
  abiertos: (d, { u }) => pagos.abiertos(u.id, d.antes),
  // Ya los miró en su colección: dejan de figurar como nuevos.
  vistos(d, { u }) {
    const l = Array.isArray(d.objetos) ? d.objetos.filter(o => typeof o === 'string').slice(0, 400) : [];
    junto(() => { for (const o of l) q('UPDATE objetos SET visto = 1 WHERE usuario = ? AND objeto = ?').run(u.id, o); });
    return {};
  },
  // Gasta uno de los guardados. Con los cofres habilitados, un administrador puede seguir abriendo, para probar.
  cofre(d, { u }) {
    const salen = junto(() => {
      sumarCofres(u.id);
      const { sinleg, cofres: habia } = porId(u.id), gasto = q('UPDATE usuarios SET cofres = cofres - 1 WHERE id = ? AND cofres > 0').run(u.id).changes;
      if (!gasto && (sinCofres() || u.rol !== 'admin')) falla(409, sinCofres() ? 'No te quedan cofres.' : 'No te quedan cofres. Cada semana llega otro.');
      if (!porId(u.id).cofres) q("DELETE FROM avisos WHERE usuario = ? AND tipo = 'cofre'").run(u.id);
      const lista = sortearCofre(sinleg, () => crypto.randomInt(2 ** 32) / 2 ** 32, apagados()).map(o => {
        const nuevo = dar(u.id, o.id, 'cofre');
        if (!nuevo) q('INSERT INTO repetidos (usuario, objeto, n) VALUES (?, ?, 1) ON CONFLICT (usuario, objeto) DO UPDATE SET n = n + 1').run(u.id, o.id);
        return { id: o.id, nuevo };
      });
      q('UPDATE usuarios SET sinleg = ? WHERE id = ?').run(lista.some(o => OBJETOS[o.id].rareza === 'legendario') ? 0 : sinleg + 1, u.id);
      pagos.abrio(u.id, lista, habia, !!gasto);
      return lista;
    });
    const legendarios = salen.map(o => o.id).filter(o => OBJETOS[o].rareza === 'legendario'); if (legendarios.length) social.contarAmigos(u.id, 'legendario', legendarios);
    return { salen, yo: mia(porId(u.id)) };
  },
  // Convierte repetidos en polvo: uno de cada objeto pedido, o todos los que tenga.
  convertir(d, { u }) {
    const hechos = junto(() => {
      const hay = new Map(repetidosDe(u.id).map(r => [r.objeto, r.n]));
      const cuales = d.todos === true ? [...hay] : [...new Set(Array.isArray(d.objetos) ? d.objetos.slice(0, 20) : [])].filter(o => hay.has(o)).map(o => [o, 1]);
      if (!cuales.length) falla(409, 'Eso ya no lo tenés repetido.');
      return cuales.map(([o, n]) => {
        const polvo = RAREZAS[OBJETOS[o].rareza].repetido * n;
        if (n >= hay.get(o)) q('DELETE FROM repetidos WHERE usuario = ? AND objeto = ?').run(u.id, o); else q('UPDATE repetidos SET n = n - ? WHERE usuario = ? AND objeto = ?').run(n, u.id, o);
        mover(u.id, polvo, 'repetido', o);
        return { objeto: o, n, polvo };
      });
    });
    return { hechos, yo: mia(porId(u.id)) };
  },
  // Guarda lo que lleva puesto. Lo que no es suyo se descarta.
  vestir(d, { u }) {
    q('UPDATE usuarios SET skins = ? WHERE id = ?').run(JSON.stringify(skinsDe(skinsPropios(skinsDe(d.skins), tieneObjeto(u.id)))), u.id);
    return { yo: mia(porId(u.id)) };
  },
  // Los logros que muestra en su isla, hasta tres.
  // Ya vio la animación de estos logros en su isla: no se repite, ni en otro equipo.
  festejados(d, { u }) { logros.festejados(u.id, Array.isArray(d.logros) ? d.logros.filter(l => typeof l === 'string').slice(0, 200) : []); return {}; },
  // Lo que pasa fuera del resultado de una partida: terminar el tutorial, viajar a la isla de un amigo o ver la historia de un mapa hasta el final.
  hecho(d, { u }) {
    const cual = typeof d.cual === 'string' ? d.cual : '';
    if (d.que === 'tutorial') logros.anotar(u.id, 'tutorial');
    else if (d.que === 'visita') { const j = jugadorPor(cual); if (j && amigosDe(u.id).includes(j.id)) logros.anotar(u.id, 'visita'); }
    else if (d.que === 'mapa' && (cual === 'original' || Object.hasOwn(OBJETOS, `mar:${cual}`))) logros.anotar(u.id, `mapa:${cual}`);
    return {};
  },
  // Cómo quiere que lo vean sus amigos.
  presencia(d, { u }) {
    if (!['', 'ocupado', 'oculto', ...(u.rol === 'admin' ? ['meditando'] : [])].includes(d.cual)) falla(400, 'Ese estado no existe.');
    q('UPDATE usuarios SET presencia = ? WHERE id = ?').run(d.cual, u.id);
    return { yo: mia(porId(u.id)) };
  },
  distintivos(d, { u }) { logros.elegir(u.id, d.logros); return { yo: mia(porId(u.id)) }; },
  // Contra bots la partida corre entera en el navegador del jugador, y él mismo trae el resultado.
  partida(d, { u }) {
    if (!guardarPartida({ clave: `b${u.id}-${String(d.clave).slice(0, 50)}`, modo: 'bots', r: d.r, mesa: [{ usuario: u.id, nombre: u.nombre }] })) falla(400, 'Ese resultado no se puede guardar.');
    return { yo: mia(porId(u.id)) };
  },
};
const mercado = id => ({ duenios: Object.fromEntries(q('SELECT objeto, COUNT(*) AS n FROM objetos GROUP BY objeto').all().map(o => [o.objeto, o.n])), retirados: q('SELECT objeto FROM retirados').all().map(o => o.objeto), yo: mia(porId(id)) });
const MAX_REGALO = 100;
const DE_ADMIN = {
  // Control de mercado: qué está apagado y cuántas personas tienen cada objeto. Con { objeto, si } lo prende o lo apaga.
  mercado(d, { u }) {
    if (d.objeto !== undefined) {
      if (typeof d.objeto !== 'string' || !Object.hasOwn(OBJETOS, d.objeto)) falla(404, 'Eso no está en el catálogo.');
      if (typeof d.si !== 'boolean') falla(400, 'Falta decir si va prendido o apagado.');
      if (q('SELECT 1 FROM retirados WHERE objeto = ?').get(d.objeto)) falla(409, 'Está retirado. Para que vuelva hay que reponerlo.');
      junto(() => {
        if (d.si) { q('DELETE FROM apagados WHERE objeto = ?').run(d.objeto); return; }
        if (!puedeApagar(d.objeto, apagados())) falla(409, `Tienen que quedar por lo menos ${MINIMO} objetos prendidos de cada rareza, para que los cofres se puedan armar. Prendé otro ${RAREZAS[OBJETOS[d.objeto].rareza].nombre.toLowerCase()} antes de apagar este.`);
        q('INSERT OR IGNORE INTO apagados (objeto, cuando, usuario) VALUES (?, ?, ?)').run(d.objeto, Date.now(), u.id);
      });
    }
    return mercado(u.id);
  },
  // Retira un objeto para siempre: se lo saca a todos y les devuelve lo que cuesta crearlo. Con si: false vuelve al mercado, sin dueños.
  retirar(d, { u }) {
    const o = typeof d.objeto === 'string' && Object.hasOwn(OBJETOS, d.objeto) ? OBJETOS[d.objeto] : falla(404, 'Eso no está en el catálogo.');
    junto(() => {
      if (d.si !== true) { q('DELETE FROM retirados WHERE objeto = ?').run(o.id); return; }
      if (!puedeApagar(o.id, apagados())) falla(409, `Tienen que quedar por lo menos ${MINIMO} objetos de cada rareza en el mercado.`);
      q('DELETE FROM apagados WHERE objeto = ?').run(o.id);
      if (q('INSERT OR IGNORE INTO retirados (objeto, cuando) VALUES (?, ?)').run(o.id, Date.now()).changes) devolver(o.id, o.precio, RAREZAS[o.rareza].repetido);
    });
    return mercado(u.id);
  },
  usuarios: () => ({ usuarios: listaUsuarios() }),
  ventas: () => pagos.todas(),
  abiertosde: d => pagos.abiertos(entero(d.id, 1, 1e9), d.antes),
  resuelto(d) { pagos.resolver(entero(d.id, 1, 1e9)); return pagos.todas(); },
  invitar(d) {
    const usuario = usuarioDe(d.usuario) || falla(400, 'El usuario lleva de 3 a 20 letras, números, puntos o guiones, sin espacios.');
    if (q('SELECT 1 FROM usuarios WHERE usuario = ?').get(usuario)) falla(409, 'Ese usuario ya existe.');
    const id = Number(q('INSERT INTO usuarios (usuario, nombre, creado) VALUES (?, ?, ?)').run(usuario, limpio(d.nombre, 16) || usuario.slice(0, 16), Date.now()).lastInsertRowid);
    regalar();
    return { alta: nuevaAlta(id), usuario, usuarios: listaUsuarios() };
  },
  enlace(d) {
    const u = q('SELECT id, usuario FROM usuarios WHERE id = ? AND activo = 1').get(entero(d.id, 1, 1e9)) || falla(404, 'Ese usuario no está activo.');
    return { alta: nuevaAlta(u.id), usuario: u.usuario, usuarios: listaUsuarios() };
  },
  // Le suma cofres a una cuenta y le avisa. Los puede abrir aunque por ahora no se consigan nuevos.
  regalarcofres(d) {
    const n = d.n, u = q('SELECT id, usuario FROM usuarios WHERE id = ? AND activo = 1').get(entero(d.id, 1, 1e9)) || falla(404, 'Ese usuario no está activo.');
    if (!Number.isInteger(n) || n < 1 || n > MAX_REGALO) falla(400, `Se pueden regalar de 1 a ${MAX_REGALO} cofres por vez.`);
    junto(() => { sumarCofres(u.id); q('UPDATE usuarios SET cofres = cofres + ? WHERE id = ?').run(n, u.id); social.avisar(u.id, 'regalo', { n }); });
    return { usuario: u.usuario, n, usuarios: listaUsuarios() };
  },
  // Para elegir qué regalarle: lo que ya ganó, y lo que hoy está fuera del mercado.
  objetosde(d) {
    const u = porId(entero(d.id, 1, 1e9)) || falla(404, 'Esa cuenta ya no existe.');
    return { usuario: u.usuario, tiene: ganadosDe(u.id), no: [...apagados()] };
  },
  // Le da un objeto del catálogo a una cuenta y le avisa.
  regalarobjeto(d) {
    const u = q('SELECT id, usuario FROM usuarios WHERE id = ? AND activo = 1').get(entero(d.id, 1, 1e9)) || falla(404, 'Ese usuario no está activo.');
    if (typeof d.objeto !== 'string' || !Object.hasOwn(OBJETOS, d.objeto)) falla(404, 'Eso no está en el catálogo.');
    if (apagados().has(d.objeto)) falla(409, 'Ese objeto está fuera del mercado. Para regalarlo hay que prenderlo antes.');
    junto(() => { if (!dar(u.id, d.objeto, 'regalo')) falla(409, `${u.usuario} ya tiene ese objeto.`); social.avisar(u.id, 'obsequio', { objeto: d.objeto }); });
    return { usuario: u.usuario, objeto: d.objeto };
  },
  activar(d, { u }) {
    const id = entero(d.id, 1, 1e9);
    if (id === u.id) falla(400, 'No podés suspender tu propia cuenta.');
    q('UPDATE usuarios SET activo = ? WHERE id = ?').run(d.si ? 1 : 0, id);
    if (!d.si) { q('DELETE FROM sesiones WHERE usuario = ?').run(id); q('UPDATE usuarios SET alta = NULL WHERE id = ?').run(id); }
    return { usuarios: listaUsuarios() };
  },
  // Borra la cuenta de otro para siempre. Pide la clave de quien la borra; si entra sin clave (en su computadora, o con Google), el usuario a borrar. Las de administrador no se borran desde acá.
  async quitar(d, { u }) {
    const x = porId(entero(d.id, 1, 1e9)) || falla(404, 'Esa cuenta ya no existe.');
    if (x.id === u.id) falla(400, 'Tu propia cuenta se borra desde Ajustes.');
    if (x.rol === 'admin') falla(409, 'Las cuentas de administrador no se borran desde acá.');
    if (u.clave) {
      const k = `clave ${u.id}`;
      if (frenado(k, 8)) falla(429, 'Demasiados intentos. Probá de nuevo en unos minutos.');
      if (!(await coincide(d.clave, u.clave))) { anotarFallo(k); falla(400, 'Tu clave no coincide. No se borró nada.'); }
    } else if (String(d.confirma ?? '').trim().toLowerCase() !== x.usuario) falla(400, `Para confirmar, escribí el usuario: ${x.usuario}`);
    if (social.jugando(x.id)) falla(409, 'Está jugando una partida. Probá cuando termine.');
    quitarCuenta(x); social.soltar(x.id);
    return { usuario: x.usuario, usuarios: listaUsuarios() };
  },
};

const tiene = (o, k) => Object.hasOwn(o, k);
// El pedido sale de esta misma computadora y de la propia página del juego (no de otro sitio abierto en el navegador).
function desdeAca(req) {
  const ip = req.socket.remoteAddress || '', host = req.headers.host || '';
  return /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(ip) && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) && req.headers.origin === `http://${host}` && !req.headers['x-forwarded-for'];
}
function leer(req) {
  return new Promise((ok, mal) => {
    let s = '', n = 0;
    req.setEncoding('utf8');
    req.on('data', t => { n += t.length; if (n > 16384) { mal(new Falla(413, 'Pedido demasiado grande.')); req.destroy(); } else s += t; });
    req.on('end', () => { try { const d = s ? JSON.parse(s) : {}; ok(d && typeof d === 'object' ? d : {}); } catch { mal(new Falla(400, 'Pedido mal armado.')); } });
    req.on('error', mal);
  });
}

// Atiende /api/<acción>, siempre por POST. Devuelve false si el pedido no es para acá.
// La sesión viaja en una cabecera y no en una cookie, así que se puede atender a la página desde cualquier dirección.
export function atenderCuentas(req, res, { publico = false } = {}) {
  const m = /^\/api\/([a-z]+)$/.exec((req.url || '').split('?')[0]);
  if (!m) return false;
  const cab = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' };
  if (req.method === 'OPTIONS') { res.writeHead(204, { ...cab, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' }).end(); return true; }
  const responder = (estado, d) => { if (!res.headersSent && !res.destroyed) res.writeHead(estado, cab).end(JSON.stringify(d)); };
  (async () => {
    if (req.method !== 'POST') falla(405, 'Solo por POST.');
    if (!db) falla(503, 'Las cuentas todavía no están activas en este servidor.');
    const que = m[1], d = await leer(req);
    const ip = (publico && req.headers['x-real-ip']) || req.socket.remoteAddress || '';
    const con = { ip, esLocal: !publico && desdeAca(req), origen: req.headers.origin || '', url: req.url, cabeceras: req.headers };
    if (tiene(LIBRES, que)) return LIBRES[que](d, con);
    if (!tiene(PROPIOS, que) && !tiene(DE_ADMIN, que)) falla(404, 'No existe.');
    const token = (/^Bearer (.+)$/.exec(req.headers.authorization || '') || [])[1], u = cuentaDe(token);
    if (!u) falla(401, 'La sesión venció. Entrá de nuevo.');
    social.marcar(u.id);
    if (que === 'avisos') sumarCofres(u.id);
    if (tiene(DE_ADMIN, que)) { if (u.rol !== 'admin') falla(403, 'Solo para administradores.'); return DE_ADMIN[que](d, { u }); }
    return PROPIOS[que](d, { u, token, ...con });
  })().then(r => responder(200, r), e => {
    if (!(e instanceof Falla)) console.error('Cuentas:', e);
    responder(e.estado || 500, { error: e instanceof Falla ? e.message : 'Algo falló en el servidor. Probá de nuevo.' });
  });
  return true;
}
