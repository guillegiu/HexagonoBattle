// Servidor de salas: junta a los jugadores y reparte mensajes. No conoce las reglas:
// la partida corre en el navegador de quien creó la sala (el anfitrión) y este servidor
// reenvía las acciones de los invitados al anfitrión y el estado del anfitrión a los invitados.

import { WebSocketServer } from 'ws';
import os from 'node:os';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { parseEnv } from 'node:util';
import { CARITAS, opcionesDe, skinsDe, COLORES, COLOR_DE_CIV, CIVS as IMPERIOS } from '../src/juego/consts.js';
import { abrirCuentas, cerrarCuentas, atenderCuentas, cuentaDe, guardarPartida, miroHasta, castigarMesa, cobrarAbandono, armarioDe, enlazarSalas, jugadorPor, avisarA, frenar, caraDe, amigosDe, escondido, guardarSala, olvidarSala, salasGuardadas } from './cuentas.mjs';
import { civLibre } from '../src/juego/catalogo.js';

const CIVS = Object.keys(IMPERIOS);
const salas = new Map();
const conectados = new Set();
let nAsiento = 0, nPropuesta = 0;
let puerto = 0;
const OCIO = Number(process.env.OCIO_MS) || 10 * 60 * 1000; // sin partida y sin mover nada: se corta a los 10 minutos. Esperando gente en una sala, a los 40
// Reconexión: a quien se le corta se le guarda el lugar. En la espera, unos minutos: alcanza para ir a pasarle el enlace a alguien. En plena partida, mientras dure:
// figura desconectado, y sus turnos pasan solos a los 20 segundos. Lo mismo si se fue porque quiso. Si se corta quien la lleva,
// la partida espera un momento y después la toma otra persona.
const GRACIA_ESPERA = Number(process.env.GRACIA_ESPERA_MS) || 3 * 60000, GRACIA_MANDO = Number(process.env.GRACIA_MANDO_MS) || 20000, GRACIA_VACIA = Number(process.env.GRACIA_VACIA_MS) || 30 * 60000;
const GUARDA_VIEJA = Number(process.env.GUARDA_VIEJA_MS) || 60 * 60000; // si el servidor estuvo apagado más que esto, las salas ya no se retoman
const PLAZO_LISTOS = Number(process.env.PLAZO_LISTOS_MS) || 45000; // lo que se espera a que todos confirmen que arranca la partida
// Partida dormida: hay gente conectada pero nadie toca nada. Se avisa un minuto antes y se cierra, para no dejarla prendida para siempre.
const DORMIDA = Number(process.env.DORMIDA_MS) || 15 * 60000, AVISO_DORMIDA = Number(process.env.AVISO_DORMIDA_MS) || 60000;
const OCULTO = Number(process.env.OCULTO_MS) || 10000; // quien lleva la partida se fue a otra aplicación: el celular la congela y nadie más puede jugar
let publico = false; // en internet no se anuncian las direcciones de la red local

const enviar = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
const texto = (v, max) => String(v || '').replace(/[<>&"]/g, '').trim().slice(0, max);

// ---- Mirar la partida de un amigo. Quien mira recibe el estado sin lo que cada uno tiene oculto: qué recursos y qué tesoros guarda,
// qué se robó, qué queda en el mazo y a quién no le alcanza para una oferta. Al terminar la partida ya se puede ver todo.
const MAX_MIRAN = 12;
export function velar(e) {
  if (!e || !Array.isArray(e.jugadores) || e.fase === 'fin') return e;
  const cuantos = r => { const k = Object.keys(r || {}); return Object.fromEntries(k.map((x, i) => [x, i ? 0 : k.reduce((s, y) => s + (Number(r[y]) || 0), 0)])); };
  return { ...e, hechos: undefined, mazo: (e.mazo || []).map(() => null),
    jugadores: e.jugadores.map(p => ({ ...p, res: cuantos(p.res), cartas: (p.cartas || []).map(() => ({ tipo: 'oculta', turno: 0 })) })),
    ultimoRobo: e.ultimoRobo ? { ...e.ultimoRobo, recurso: null } : e.ultimoRobo, oferta: e.oferta ? { ...e.oferta, oculta: undefined } : e.oferta };
}
const aLosQueMiran = (s, m) => { for (const x of s.miran) enviar(x, m); };
function dejarDeMirar(ws, texto = null, echado = false) {
  const s = ws.mira; if (!s) return;
  ws.mira = null; s.miran.delete(ws);
  if (texto) enviar(ws, { t: 'nover', texto, echado });
  avisarMiran(s);
}
// Los que juegan ven quiénes miran, una vez cada persona. Solo quien administra la sala los puede sacar.
function avisarMiran(s) {
  const gente = new Map();
  for (const w of s.miran) if (!gente.has(w.cuenta.id)) gente.set(w.cuenta.id, { id: w.asiento, nombre: nombreDe(w) });
  for (const x of s.miembros) enviar(x, { t: 'mirones', lista: [...gente.values()], manda: x.asiento === s.anfitrion });
}
// Una carita de alguien que mira: la ven todos, sin entrar en el estado de la partida.
const PAUSA_REACCION = 1200;
let nReaccion = 0;
function reaccionar(ws, m) {
  const s = ws.mira, ya = Date.now();
  if (!s || !ws.cuenta || !Object.hasOwn(CARITAS, String(m.cara)) || ya - (ws.reacciono || 0) < PAUSA_REACCION) return;
  ws.reacciono = ya;
  const skins = skinsPara(ws, m.skins), msg = { t: 'reaccion', n: ++nReaccion, nombre: nombreDe(ws), cara: m.cara, skin: (skins && skins[m.cara]) || null };
  for (const x of [...s.miembros, ...s.miran]) enviar(x, msg);
}
function mirar(ws, usuario) {
  const no = texto => enviar(ws, { t: 'nover', texto });
  if (!ws.cuenta) return no(SIN_CUENTA);
  if (ws.sala || ws.pide) return no('Salí de tu sala para mirar otra partida.');
  const u = jugadorPor(usuario);
  if (!u || !amigosDe(ws.cuenta.id).includes(u.id)) return no('Solo podés mirar las partidas de tus amigos.');
  const suyas = escondido(u.id) ? [] : [...salas.values()].filter(s => viva(s) && s.ultimo).map(s => ({ s, m: s.miembros.find(x => x.cuenta && x.cuenta.id === u.id) })).filter(x => x.m);
  const va = suyas.find(x => !x.m.ausente) || suyas[0];
  if (!va) return no(`${texto(u.nombre, 16)} no está en una partida ahora.`);
  const { s, m } = va;
  if (s.miembros.some(x => x.cuenta && x.cuenta.id === ws.cuenta.id)) return no('Esa partida es tuya: volvé a entrar desde el inicio.');
  if (s.echados.has(ws.cuenta.id)) return no('El admin de la sala no te deja mirar esta partida.');
  if (ws.mira !== s && s.miran.size >= MAX_MIRAN) return no('Ya hay mucha gente mirando esa partida.');
  dejarDeMirar(ws);
  ws.mira = s; s.miran.add(ws);
  enviar(ws, { t: 'mirando', usuario, nombre: s.nombre, amigo: m.jugador, lugar: s.asientos.indexOf(m.asiento), admin: s.asientos.indexOf(s.anfitrion), e: velar(s.ultimo) });
  // Los que juegan se enteran, una sola vez por persona.
  if (!s.vieron.has(ws.cuenta.id)) { s.vieron.add(ws.cuenta.id); for (const x of s.miembros) enviar(x, { t: 'miran', nombre: nombreDe(ws) }); }
  avisarMiran(s);
}

function direcciones() {
  const lista = [];
  if (publico) return lista;
  for (const redes of Object.values(os.networkInterfaces())) {
    for (const r of redes || []) if (r.family === 'IPv4' && !r.internal && !r.address.startsWith('169.254.')) lista.push(`http://${r.address}:${puerto}`);
  }
  return lista;
}

// Lo que se ve de una sala antes de entrar: quiénes están (primero el anfitrión), las reglas y con qué skins se juega.
const enFila = s => [...s.miembros].sort((a, b) => (b.asiento === s.anfitrion) - (a.asiento === s.anfitrion));
const resumen = s => ({ codigo: s.codigo, nombre: s.nombre, n: s.miembros.length, max: cupo(s), enJuego: s.enJuego, meta: s.op.meta, segundos: s.op.segundos, logros: s.op.logros, impone: s.impone, aspecto: aspectoDe(s), privada: s.privada, aprobar: s.aprobar,
  gente: enFila(s).map(m => ({ nombre: m.jugador, civ: m.civ, color: m.color, retrato: (m.skins && m.skins.retrato) || null })) });
const aspectoDe = s => (s.impone && anfitrionDe(s) ? { ...anfitrionDe(s).skins, retrato: null } : null);
// Varios cambios seguidos salen en un solo aviso.
let listaPendiente = false;
function avisarLista() {
  if (listaPendiente) return;
  listaPendiente = true;
  setImmediate(mandarLista);
}
function mandarLista() {
  listaPendiente = false;
  const abiertas = [...salas.values()].filter(s => !s.privada && !s.prepara && !(s.vacia && !s.enJuego)), lista = abiertas.map(resumen), donde = direcciones();
  for (const ws of conectados) {
    if (ws.sala || ws.mira) continue;
    const suyos = ws.cuenta && lista.length ? new Set(amigosDe(ws.cuenta.id)) : null;
    enviar(ws, { t: 'salas', direcciones: donde, salas: suyos && suyos.size ? lista.map((x, i) => ({ ...x, amigos: abiertas[i].miembros.filter(m => m.cuenta && suyos.has(m.cuenta.id) && !escondido(m.cuenta.id)).map(m => m.jugador) })) : lista });
  }
}

// ---- Las condiciones de la sala (reglas y skins para todos) quedan como estaban cuando entró la gente. Solo, el anfitrión las cambia
// cuando quiere; con alguien adentro propone el cambio, y se aplica recién si aceptan todos. Quien está sin conexión también cuenta.
const acompaniado = s => s.miembros.length > 1;
const faltanVotar = s => s.miembros.filter(m => m.asiento !== s.anfitrion && !s.propuesta.aceptan.has(m.asiento));
const mismasSkins = (a, b) => JSON.stringify({ ...skinsDe(a), retrato: null }) === JSON.stringify({ ...skinsDe(b), retrato: null });
function cambiarSala(s, p) {
  const a = anfitrionDe(s);
  s.op = p.op; s.impone = p.impone;
  ajustarBots(s);
  if (p.impone) a.skins = skinsDe({ ...p.skins, retrato: a.skins && a.skins.retrato });
  negarTodos(s, 'La sala cambió sus condiciones mientras esperabas. Miralas y volvé a pedir entrar.');
}
function cerrarPropuesta(s, si, texto) {
  const p = s.propuesta;
  s.propuesta = null;
  if (si) cambiarSala(s, p);
  avisarSala(s);
  for (const m of s.miembros) enviar(m, { t: 'cambio', si, texto });
  avisarLista();
}

function avisarSala(s) {
  // Si se fue quien faltaba contestar, el cambio ya lo aceptaron todos los que quedan.
  if (s.propuesta && !faltanVotar(s).length) return cerrarPropuesta(s, true, acompaniado(s) ? 'Todos aceptaron: la sala ya cambió.' : 'La sala ya cambió: no quedaba nadie más para aceptarlo.');
  if (s.listos) {
    if (anfitrionDe(s).ausente) return noEmpieza(s, 'Se le cortó la conexión al anfitrión. La partida no empezó.');
    if (presentes(s).length < MIN) return noEmpieza(s, 'No quedó nadie más conectado. La partida no empezó.');
    if (!faltanListos(s).length) return empezar(s);
  }
  s.sucia = true;
  if (!s.enJuego) avisarLista();
  const sala = {
    codigo: s.codigo, nombre: s.nombre, anfitrion: s.anfitrion, bots: s.bots, enJuego: s.enJuego, op: s.op, impone: s.impone, aspecto: aspectoDe(s), privada: s.privada, aprobar: s.aprobar, prepara: !!s.prepara,
    listos: s.listos ? { id: s.listos.id, falta: Math.max(0, s.listos.vence - Date.now()), aceptan: s.miembros.filter(m => m.asiento === s.anfitrion || !m.confirma || s.listos.aceptan.has(m.asiento)).map(m => m.asiento) } : null,
    propuesta: s.propuesta ? { id: s.propuesta.id, op: s.propuesta.op, impone: s.propuesta.impone, aspecto: s.propuesta.impone ? s.propuesta.skins : null, aceptan: [...s.propuesta.aceptan] } : null,
    jugadores: s.miembros.map(m => ({ asiento: m.asiento, nombre: m.jugador, civ: m.civ, color: m.color, retrato: (m.skins && m.skins.retrato) || null, usuario: m.cuenta ? m.cuenta.usuario : null, ausente: !!m.ausente })),
  };
  // Quién quiere entrar y a quién se invitó lo ve solo el anfitrión.
  const extra = { piden: s.piden.map(w => ({ ...w.cara, asiento: w.asiento })), invitados: [...s.invitados.values()].map(id => (caraDe(id) || {}).usuario).filter(Boolean) };
  for (const m of s.miembros) enviar(m, { t: 'sala', sala: m.asiento === s.anfitrion ? { ...sala, ...extra } : sala, tu: m.asiento, llave: m.llave, direcciones: direcciones() });
}

// El imperio se puede repetir; el color no, porque es lo que distingue a cada jugador en el mapa.
// Color de un jugador: el que pide si está libre; si no, uno al azar de los que quedan. Sin pedir ninguno vale el de su imperio.
const colorLibre = (s, ws, pedido) => {
  const libres = Object.keys(COLORES).filter(k => !s.miembros.some(x => x !== ws && x.color === k)), quiere = COLORES[pedido] ? pedido : COLOR_DE_CIV[ws.civ];
  return libres.includes(quiere) ? quiere : libres[Math.floor(Math.random() * libres.length)];
};
// La mesa es de 3 o de 4, según las condiciones: hacen falta dos personas para empezar, y los bots completan lo que falta.
const MIN = 2;
const ajustarBots = s => { s.bots = s.op.jugadores - Math.max(MIN, s.miembros.length); };
// Cuántos entran. Mientras se vota achicar la mesa ya vale la más chica: si no, podría entrar alguien que después no tiene lugar.
const cupo = s => Math.min(s.op.jugadores, s.propuesta ? s.propuesta.op.jugadores : s.op.jugadores);
const NO_ENTRAN = 'Son más en la sala que los lugares de esa mesa.';

// La partida sigue en juego mientras no llegó su resultado.
const viva = s => s.enJuego && !!s.mesa;
// Una cuenta juega una sola partida a la vez. La que dejó sigue siendo suya hasta que termina, o hasta que la abandona del todo.
const partidaDe = id => { for (const s of salas.values()) { const m = viva(s) && s.miembros.find(x => x.cuenta && x.cuenta.id === id && !x.rindio && (s.ultimo || !x.ausente)); if (m) return { s, m }; } return null; };
function ocupado(ws) {
  const p = partidaDe(ws.cuenta.id); if (!p) return false;
  enviar(ws, { t: 'error', ocupado: true, texto: p.m.ausente ? 'Tenés una partida en curso. Volvé o abandonala antes de entrar a otra.' : 'Ya estás jugando una partida en otra pestaña o en otro equipo.' });
  return true;
}
const presentes = s => s.miembros.filter(m => !m.ausente);
// Quiénes están y quiénes no, para que el navegador que lleva la partida ponga o saque bots.
// Recién reiniciado el servidor, los que se cortaron por eso cuentan como presentes: están volviendo.
const quienes = s => ({ presentes: s.miembros.filter(m => !m.ausente || (s.tregua && s.cayeron.has(m.asiento))).map(m => m.asiento), fueron: s.miembros.filter(m => m.ausente && m.quiso).map(m => m.asiento) });
const anfitrionDe = s => s.miembros.find(m => m.asiento === s.anfitrion);
const marcarMesa = (s, asiento, si) => { const l = s.mesa && s.mesa.find(m => m.asiento === asiento); if (l) l.abandono = si; };
// Quien pidió entrar y está esperando la respuesta. texto: por qué se le dice que no.
function soltarPedido(ws, texto = null) {
  const s = ws.pide; if (!s) return;
  ws.pide = ws.pedido = null; s.piden = s.piden.filter(x => x !== ws);
  if (texto) enviar(ws, { t: 'negado', texto });
}
const negarTodos = (s, texto) => { for (const w of [...s.piden]) soltarPedido(w, texto); };
function entrar(s, ws, m) {
  ws.jugador = nombreDe(ws) || `Jugador ${s.miembros.length + 1}`;
  vestir(ws, m);
  ws.color = colorLibre(s, ws, m.color);
  s.miembros.push(ws);
  ws.sala = s;
  ajustarBots(s);
  if (s.miembros.length >= cupo(s)) negarTodos(s, 'La sala se llenó.');
}
function cerrar(s, texto = '', quieta = false) {
  negarTodos(s, 'La sala se cerró.');
  // A quien se le cortó por un reinicio del servidor no se le cobra que la partida quede sin nadie.
  for (const a of s.cayeron) marcarMesa(s, a, false);
  if (viva(s) && s.ultimo) try { castigarMesa({ clave: s.clave, mesa: s.mesa, sala: s.nombre, quieta }); } catch (err) { console.error('Abandono sin anotar:', err.message); }
  for (const w of [...s.miran]) dejarDeMirar(w, 'La partida se cerró.');
  for (const m of s.miembros) { m.sala = null; enviar(m, { t: 'cerrada', texto }); }
  salas.delete(s.codigo);
  olvidar(s);
}
// Abandona del todo una partida que ya había dejado: paga ahora, no puede volver y queda libre para jugar otra.
function rendir(s, m) {
  m.rindio = m.quiso = true;
  const l = s.mesa.find(x => x.asiento === m.asiento);
  s.cayeron.delete(m.asiento);
  if (l) { l.abandono = true; if (l.usuario && s.ultimo) { l.pagado = true; cobrarAbandono({ clave: s.clave, usuario: l.usuario, sala: s.nombre }); } }
  s.sucia = true;
  if (m.asiento === s.anfitrion && s.espera) s.espera = Date.now();
  // Si ya no puede volver nadie, no hay nada que guardar.
  if (s.miembros.every(x => x.rindio)) { cerrar(s); avisarLista(); }
}
// Otra persona pasa a llevar la partida, desde el último estado que mandó quien la llevaba.
function pasarMando(s, a) {
  const antes = s.anfitrion;
  s.anfitrion = a.asiento;
  s.espera = null;
  enviar(a, { t: 'mando', antes, asientos: s.asientos, e: s.ultimo, ausentes: s.miembros.filter(m => m.ausente).map(m => m.asiento), ...quienes(s) });
  for (const m of s.miembros) if (m !== a) enviar(m, { t: 'sigue', nombre: a.jugador });
  aLosQueMiran(s, { t: 'sigue' });
  avisarSala(s);
  avisarMiran(s);
}

// ---- Arrancar. El anfitrión da comienzo y cada persona confirma que está lista: si alguien dice que no, o no contesta a tiempo, no empieza.
// Un navegador con una versión de antes de este cambio no sabe contestar: a ese no se lo espera.
const faltanListos = s => s.miembros.filter(m => m.asiento !== s.anfitrion && m.confirma && !s.listos.aceptan.has(m.asiento));
function noEmpieza(s, texto) {
  s.listos = null;
  avisarSala(s);
  for (const m of s.miembros) enviar(m, { t: 'noempieza', texto });
}
function empezar(s) {
  s.listos = null;
  const ocupados = s.miembros.filter(x => !x.ausente && x.cuenta && partidaDe(x.cuenta.id)).map(x => x.jugador);
  if (ocupados.length) return noEmpieza(s, `${ocupados.join(' y ')} ${ocupados.length === 1 ? 'tiene' : 'tienen'} otra partida en curso. La partida no empezó.`);
  // Quien está sin conexión no entra a la partida.
  for (const x of s.miembros.filter(y => y.ausente)) salir(x);
  negarTodos(s, 'La partida empezó sin vos.');
  ajustarBots(s);
  s.enJuego = true;
  s.movida = Date.now();
  s.asientos = s.miembros.map(x => x.asiento);
  s.clave = crypto.randomUUID();
  s.mesa = s.miembros.map(x => ({ asiento: x.asiento, usuario: x.cuenta ? x.cuenta.id : null, nombre: x.jugador, abandono: false }));
  s.sucia = true;
  for (const x of s.miembros) {
    enviar(x, { t: 'iniciar', asientos: s.miembros.map(y => y.asiento), humanos: s.miembros.map(y => ({ nombre: y.jugador, civ: y.civ, color: y.color, skins: y.skins, puerto: !!y.cuenta && armarioDe(y.cuenta.id).puerto(y.civ) })), bots: s.bots, op: s.op });
  }
  avisarLista();
}

// Quién sigue llevando la partida: primero alguien que la tenga a la vista.
const quienSigue = s => { const l = presentes(s).filter(m => m.asiento !== s.anfitrion); return l.find(m => !m.oculto) || l[0]; };
// Quien la llevaba sigue conectado, pero con el juego escondido. Pasa a ser uno más de la mesa.
function cederMando(s, a, sigue) {
  pasarMando(s, sigue);
  enviar(a, { t: 'volviste', manda: false, asientos: s.asientos, e: s.ultimo, ausentes: s.miembros.filter(x => x.ausente).map(x => x.asiento), ...quienes(s), falta: 0 });
}

// Se fue porque quiso.
function salir(ws) {
  dejarDeMirar(ws);
  if (ws.pide) { const de = ws.pide; soltarPedido(ws); avisarSala(de); }
  const s = ws.sala;
  if (!s) return;
  // En plena partida el lugar no se pierde: queda guardado, como si se hubiera cortado, y puede volver mientras dure.
  if (viva(s) && !ws.ausente && (s.ultimo || ws.asiento !== s.anfitrion)) {
    const sombra = { ausente: null, quiso: true, readyState: 3 };
    for (const k of ['asiento', 'jugador', 'civ', 'color', 'skins', 'llave', 'cuenta']) sombra[k] = ws[k];
    s.miembros[s.miembros.indexOf(ws)] = sombra;
    ws.sala = null; ws.asiento = ++nAsiento;
    ausentar(s, sombra);
    return;
  }
  ws.sala = null;
  s.miembros = s.miembros.filter(m => m !== ws);
  const quedan = presentes(s);
  if (ws.asiento === s.anfitrion || !quedan.length) cerrar(s);
  else {
    if (s.enJuego) enviar(anfitrionDe(s), { t: 'salio', asiento: ws.asiento });
    ajustarBots(s);
    avisarSala(s);
  }
  avisarLista();
}

// Se cortó la conexión: el lugar queda guardado.
function cortar(ws) {
  dejarDeMirar(ws);
  if (ws.pide) { const de = ws.pide; soltarPedido(ws); avisarSala(de); }
  const s = ws.sala;
  if (!s) return;
  if (s.enJuego && !viva(s)) { salir(ws); return; }
  ausentar(s, ws);
}

// Alguien ya no está pero conserva su lugar. Si se fue quien lleva la partida, sigue otro: enseguida si quiso irse; si se cortó, se lo espera un momento.
function ausentar(s, m) {
  m.ausente = Date.now();
  marcarMesa(s, m.asiento, true);
  const quedan = presentes(s);
  if (!quedan.length) s.vacia = Date.now();
  if (s.enJuego && m.asiento !== s.anfitrion) enviar(anfitrionDe(s), { t: 'salio', asiento: m.asiento, quiso: !!m.quiso });
  else if (s.enJuego && m.quiso && quedan.length) { pasarMando(s, quienSigue(s)); avisarLista(); return; }
  else if (s.enJuego) {
    const falta = m.quiso ? 0 : GRACIA_MANDO;
    s.espera = Date.now() + falta;
    for (const x of [...quedan, ...s.miran]) enviar(x, { t: 'espera', nombre: m.jugador, falta });
  }
  avisarSala(s);
  avisarLista();
}

// Vuelve quien se había cortado, con la llave de su lugar.
function volver(ws, m) {
  const s = salas.get(String(m.codigo)), antes = s && typeof m.llave === 'string' && s.miembros.find(x => x.llave === m.llave && !x.rindio);
  if (ws.sala || !antes) return enviar(ws, { t: 'novuelve' });
  dejarDeMirar(ws);
  // Si la conexión vieja todavía figura abierta (otra pestaña, o una que no terminó de cortarse), se cierra.
  if (antes.readyState <= 1) { antes.sala = null; antes.close(4001, 'reemplazada'); }
  for (const k of ['asiento', 'jugador', 'civ', 'color', 'skins', 'llave']) ws[k] = antes[k];
  ws.cuenta ||= antes.cuenta;
  ws.sala = s;
  s.miembros[s.miembros.indexOf(antes)] = ws;
  s.vacia = null;
  despertar(s);
  // Volver después de un corte vale para un logro. No cuenta si se fue a propósito ni si el corte fue por un reinicio del servidor.
  const lugar = viva(s) && antes.ausente && !antes.quiso && !s.cayeron.has(ws.asiento) && s.mesa.find(x => x.asiento === ws.asiento);
  if (lugar) { lugar.hechos = { ...lugar.hechos, volvio: 1 }; s.sucia = true; }
  s.cayeron.delete(ws.asiento);
  marcarMesa(s, ws.asiento, false);
  const manda = ws.asiento === s.anfitrion;
  avisarSala(s);
  if (s.miran.size) avisarMiran(s);
  if (s.enJuego) {
    enviar(ws, { t: 'volviste', manda, asientos: s.asientos, e: s.ultimo, ausentes: s.miembros.filter(x => x.ausente).map(x => x.asiento), ...quienes(s), falta: s.espera && !manda ? Math.max(1, s.espera - Date.now()) : 0 });
    if (manda) { s.espera = null; for (const x of s.miembros) if (x !== ws) enviar(x, { t: 'sigue' }); aLosQueMiran(s, { t: 'sigue' }); }
    else enviar(anfitrionDe(s), { t: 'volvio', asiento: ws.asiento });
    // Todos se habían cortado y volvió primero un invitado: si quien la llevaba no vuelve, vencerEsperas le pasa la partida.
  }
  avisarLista();
}

// Alguien tocó algo: la partida sigue despierta, y si ya se había avisado que se cerraba, se saca el aviso.
function despertar(s) {
  s.movida = Date.now();
  if (s.bosteza) { s.bosteza = false; for (const m of s.miembros) enviar(m, { t: 'despierta' }); }
}
// Lugares guardados que ya vencieron.
function vencerEsperas() {
  const ya = Date.now();
  for (const s of [...salas.values()]) {
    if (s.vacia && ya - s.vacia > (s.enJuego ? GRACIA_VACIA : GRACIA_ESPERA)) { cerrar(s); avisarLista(); continue; }
    if (s.tregua && ya > s.tregua) {
      s.tregua = 0;
      if (s.enJuego) for (const m of s.miembros) if (m.ausente && s.cayeron.has(m.asiento) && m.asiento !== s.anfitrion) enviar(anfitrionDe(s), { t: 'salio', asiento: m.asiento });
    }
    // Solo si los navegadores de todos saben avisar que hay alguien del otro lado: los de una versión de antes, no.
    if (viva(s) && presentes(s).length && presentes(s).every(m => m.siente)) {
      const quieta = ya - s.movida;
      if (quieta > DORMIDA) { cerrar(s, 'La partida se cerró porque nadie jugaba hace rato.', true); avisarLista(); continue; }
      if (quieta > DORMIDA - AVISO_DORMIDA && !s.bosteza) { s.bosteza = true; for (const m of s.miembros) enviar(m, { t: 'dormida', falta: DORMIDA - quieta }); }
    }
    if (s.enJuego) {
      const otro = quienSigue(s), a = anfitrionDe(s);
      if (s.espera && ya > s.espera && otro) { if (s.ultimo) pasarMando(s, otro); else cerrar(s); }
      else if (viva(s) && s.ultimo && a && !a.ausente && a.oculto && ya - a.oculto > OCULTO && otro && !otro.oculto) cederMando(s, a, otro);
    } else {
      if (s.listos && ya > s.listos.vence) { const l = faltanListos(s).map(m => m.jugador); noEmpieza(s, `${l.join(' y ')} no ${l.length === 1 ? 'contestó' : 'contestaron'} a tiempo. La partida no empezó.`); }
      for (const m of s.miembros.filter(x => x.ausente && ya - x.ausente > GRACIA_ESPERA)) salir(m);
    }
  }
}

// ---- Reinicios del servidor (por ejemplo, al publicar). Las salas se guardan a cada segundo si cambiaron, sin esperar un aviso
// de apagado, que puede no llegar. Al arrancar se recuperan con todos desconectados; cada navegador vuelve solo con su llave.
const DE_SALA = ['codigo', 'nombre', 'anfitrion', 'bots', 'enJuego', 'op', 'impone', 'privada', 'aprobar', 'prepara', 'asientos', 'clave', 'mesa', 'ultimo', 'creo'];
const DE_MIEMBRO = ['asiento', 'jugador', 'civ', 'color', 'skins', 'llave', 'cuenta', 'ausente', 'quiso', 'rindio'];
const tomar = (o, claves) => Object.fromEntries(claves.map(k => [k, o[k]]));
function olvidar(s) { try { olvidarSala(s.codigo); } catch (err) { console.error('Sala sin borrar:', err.message); } }
export function guardarSalas() {
  for (const s of salas.values()) {
    if (!s.sucia || (s.enJuego && !s.mesa)) continue;
    s.sucia = false;
    try { guardarSala(s.codigo, JSON.stringify({ ...tomar(s, DE_SALA), invitados: [...s.invitados], negados: [...s.negados], echados: [...s.echados], cayeron: [...s.cayeron], miembros: s.miembros.map(m => tomar(m, DE_MIEMBRO)) })); } catch (err) { console.error('Sala sin guardar:', err.message); }
  }
}
// El servidor se apaga para dar lugar a otro: se guarda todo y se les avisa a los navegadores, que esperan un momento y vuelven solos.
let apagando = false;
export function apagarSalas() {
  guardarSalas();
  apagando = true;
  for (const ws of conectados) try { ws.close(1012, 'reinicio'); } catch { /* ya cerrada */ }
}
export function recuperarSalas() {
  const ya = Date.now();
  let n = 0;
  for (const f of salasGuardadas()) {
    if (salas.has(f.codigo)) continue;
    let d = null;
    try { d = JSON.parse(f.datos); } catch { /* ilegible: se descarta */ }
    if (!d || !Array.isArray(d.miembros) || !d.miembros.length || ya - f.cuando > GUARDA_VIEJA) { olvidar(f); continue; }
    const s = { ...tomar(d, DE_SALA), op: opcionesDe(d.op), piden: [], miran: new Set(), vieron: new Set(), invitados: new Set(d.invitados), negados: new Set(d.negados), echados: new Set(d.echados), cayeron: new Set(d.cayeron), vacia: ya, movida: ya, tregua: ya + GRACIA_MANDO, espera: d.enJuego ? ya + GRACIA_MANDO : null, sucia: true };
    s.miembros = d.miembros.map(m => {
      if (!m.ausente) s.cayeron.add(m.asiento);
      return { ...m, ausente: s.enJuego && m.ausente ? m.ausente : ya, readyState: 3, sala: s };
    });
    for (const m of s.miembros) { marcarMesa(s, m.asiento, true); nAsiento = Math.max(nAsiento, m.asiento); }
    salas.set(s.codigo, s);
    n++;
  }
  if (n) console.log(`Salas recuperadas: ${n}`);
}

// Lo que cada uno puede usar: lo libre y lo que tiene. Si su sesión se cerró estando en la sala, solo lo libre.
const SIN_CUENTA = 'Entrá con tu cuenta para jugar.';
const puedeUsar = (ws, civ) => (ws.cuenta ? armarioDe(ws.cuenta.id).civ(civ) : civLibre(civ));
const skinsPara = (ws, s) => (ws.cuenta ? armarioDe(ws.cuenta.id).skins(s) : null);
const nombreDe = ws => texto(ws.cuenta.nombre, 16);
function vestir(ws, m) {
  ws.skins = skinsPara(ws, m.skins);
  ws.civ = CIVS.includes(m.civ) && puedeUsar(ws, m.civ) ? m.civ : CIVS[0];
  ws.llave = crypto.randomUUID();
  ws.ausente = null;
}

function recibir(ws, m) {
  const s = ws.sala;
  const soyAnfitrion = s && s.anfitrion === ws.asiento;
  switch (m.t) {
    // Quién es. Sin cuenta no se crea ni se entra a una sala.
    case 'soy': {
      const u = cuentaDe(m.token);
      ws.confirma = m.confirma === true;
      ws.siente = m.siente === true;
      ws.cuenta = u ? { id: u.id, usuario: u.usuario, nombre: u.nombre } : null;
      break;
    }
    // Pasó a otra aplicación o volvió.
    case 'oculto':
      ws.oculto = m.si ? ws.oculto || Date.now() : null;
      break;
    // Hay alguien tocando la pantalla.
    case 'activo':
      if (s && s.enJuego) despertar(s);
      break;
    case 'volver':
      volver(ws, m);
      break;
    case 'abandonar': {
      const x = salas.get(String(m.codigo)), y = ws.cuenta && x && viva(x) && typeof m.llave === 'string' && x.miembros.find(z => z.llave === m.llave && z.ausente && !z.rindio && z.cuenta && z.cuenta.id === ws.cuenta.id);
      if (y) rendir(x, y);
      enviar(ws, { t: 'abandonada' });
      break;
    }
    case 'listar':
      avisarLista();
      break;
    // Mira una sala por su código, también si es privada: sirve para las invitaciones.
    case 'mirar': {
      const x = salas.get(String(m.codigo));
      enviar(ws, { t: 'mirada', codigo: String(m.codigo).slice(0, 4), sala: x ? resumen(x) : null });
      break;
    }
    case 'ver':
      mirar(ws, m.usuario);
      break;
    case 'reaccion':
      reaccionar(ws, m);
      break;
    // El admin saca a alguien que está mirando. No puede volver a mirar esa partida.
    case 'echar': {
      const w = soyAnfitrion && [...s.miran].find(x => x.asiento === m.id);
      if (!w) return;
      s.echados.add(w.cuenta.id); s.sucia = true;
      for (const x of [...s.miran]) if (x.cuenta.id === w.cuenta.id) dejarDeMirar(x, 'El admin de la sala te sacó de la partida.', true);
      break;
    }
    case 'crear': {
      if (s || ws.pide || ws.mira) return;
      if (!ws.cuenta) return enviar(ws, { t: 'error', texto: SIN_CUENTA });
      if (ocupado(ws)) return;
      let codigo;
      do codigo = String(1000 + Math.floor(Math.random() * 9000)); while (salas.has(codigo));
      ws.jugador = nombreDe(ws) || 'Anfitrión';
      vestir(ws, m);
      const op = opcionesDe(m.op), sala = { piden: [], miran: new Set(), vieron: new Set(), invitados: new Set(), negados: new Set(), echados: new Set(), cayeron: new Set(), aprobar: m.aprobar !== false, codigo, nombre: texto(m.nombre, 24) || `Sala de ${ws.jugador}`, anfitrion: ws.asiento, miembros: [ws], creo: ws.cuenta.id, bots: op.jugadores - MIN, enJuego: false, op, impone: m.impone === true, privada: m.privada === true,
        // Mientras el anfitrión la prepara no está en la lista ni entra nadie.
        prepara: m.prepara === true };
      ws.color = colorLibre(sala, ws, m.color);
      salas.set(codigo, sala);
      ws.sala = sala;
      avisarSala(sala);
      avisarLista();
      break;
    }
    case 'unirse': {
      if (s || ws.pide || ws.mira) return;
      if (!ws.cuenta) return enviar(ws, { t: 'error', texto: SIN_CUENTA });
      if (ocupado(ws)) return;
      const sala = salas.get(String(m.codigo));
      if (!sala) return enviar(ws, { t: 'error', texto: 'Esa sala ya no existe.' });
      if (sala.enJuego) return enviar(ws, { t: 'error', texto: 'Esa partida ya empezó.' });
      if (sala.prepara) return enviar(ws, { t: 'error', texto: 'El anfitrión todavía está preparando esa sala.' });
      if (sala.miembros.length >= cupo(sala)) return enviar(ws, { t: 'error', texto: 'La sala está llena.' });
      if (sala.negados.has(ws.cuenta.id)) return enviar(ws, { t: 'error', texto: 'El anfitrión prefirió no sumarte a esta sala.' });
      // Sin invitación del anfitrión hay que esperar a que él diga que sí.
      if (sala.aprobar && !sala.invitados.has(ws.cuenta.id)) {
        for (const x of sala.piden.filter(y => y.cuenta && y.cuenta.id === ws.cuenta.id)) soltarPedido(x, 'Lo pediste desde otra pestaña.');
        if (sala.piden.length >= 12) return enviar(ws, { t: 'error', texto: 'Hay mucha gente esperando para entrar. Probá en un rato.' });
        ws.pide = sala; ws.pedido = m; ws.cara = caraDe(ws.cuenta.id); sala.piden.push(ws);
        enviar(ws, { t: 'pidiendo', codigo: sala.codigo, nombre: sala.nombre });
        avisarSala(sala);
        break;
      }
      entrar(sala, ws, m);
      avisarSala(sala);
      avisarLista();
      break;
    }
    case 'civ':
      if (!s || s.enJuego || !CIVS.includes(m.civ) || !puedeUsar(ws, m.civ)) return;
      ws.civ = m.civ;
      avisarSala(s);
      break;
    case 'color':
      if (!s || s.enJuego || !COLORES[m.color] || s.miembros.some(x => x !== ws && x.color === m.color)) return;
      ws.color = m.color;
      avisarSala(s);
      break;
    // Skins propios: no se anuncian en la sala, viajan recién con la partida.
    case 'skins':
      if (!s || s.enJuego) return;
      // Si las del anfitrión valen para todos, son parte de lo que la gente aceptó al entrar.
      if (soyAnfitrion && s.impone) {
        const skins = skinsPara(ws, m.skins);
        if (acompaniado(s)) { ws.skins = skinsDe({ ...ws.skins, retrato: skins && skins.retrato }); break; }
        if (mismasSkins(skins, ws.skins)) ws.skins = skins; else cambiarSala(s, { op: s.op, impone: true, skins });
        avisarSala(s);
        break;
      }
      ws.skins = skinsPara(ws, m.skins);
      s.sucia = true;
      break;
    // El anfitrión le dice que sí o que no a quien pidió entrar.
    case 'admitir': {
      if (!soyAnfitrion || s.enJuego) return;
      const x = s.piden.find(y => y.asiento === m.asiento);
      if (!x) return;
      if (m.si === true && s.miembros.length >= cupo(s)) return enviar(ws, { t: 'error', texto: 'No quedan lugares en la mesa.' });
      const pedido = x.pedido;
      if (m.si === true) { soltarPedido(x); entrar(s, x, pedido); } else { s.negados.add(x.cuenta.id); soltarPedido(x, 'El anfitrión prefirió no sumarte a esta sala.'); }
      avisarSala(s);
      avisarLista();
      break;
    }
    // El anfitrión saca a alguien antes de empezar. Para que vuelva tiene que invitarlo.
    case 'quitar': {
      if (!soyAnfitrion || s.enJuego) return;
      const x = s.miembros.find(y => y.asiento === m.asiento);
      if (!x || x === ws) return;
      x.sala = null; s.miembros = s.miembros.filter(y => y !== x);
      if (x.cuenta) { s.negados.add(x.cuenta.id); s.invitados.delete(x.cuenta.id); }
      ajustarBots(s);
      enviar(x, { t: 'fuera', texto: 'El anfitrión te sacó de la sala.' });
      avisarSala(s);
      avisarLista();
      break;
    }
    // Invita a alguien por su usuario: le llega un aviso y entra sin esperar.
    case 'invitar': {
      if (!soyAnfitrion || s.enJuego || s.prepara || !ws.cuenta) return;
      const u = jugadorPor(m.usuario);
      if (!u || u.id === ws.cuenta.id || s.miembros.some(x => x.cuenta && x.cuenta.id === u.id)) return;
      if (s.invitados.has(u.id)) return;
      if (frenar(`invitar ${ws.cuenta.id}`, 20)) return enviar(ws, { t: 'error', texto: 'Mandaste muchas invitaciones. Probá de nuevo en unos minutos.' });
      s.invitados.add(u.id); s.negados.delete(u.id);
      const x = s.piden.find(y => y.cuenta.id === u.id);
      if (x && s.miembros.length < cupo(s)) { const pedido = x.pedido; soltarPedido(x); entrar(s, x, pedido); avisarLista(); } else avisarA(u.id, 'sala', { codigo: s.codigo, sala: s.nombre }, ws.cuenta.id);
      avisarSala(s);
      break;
    }
    // Terminó de prepararla: desde acá la ven los demás.
    case 'publicar':
      if (!soyAnfitrion || !s.prepara) return;
      s.prepara = false;
      avisarSala(s);
      break;
    case 'nombre':
      if (!soyAnfitrion || s.enJuego) return;
      s.nombre = texto(m.nombre, 24) || s.nombre;
      avisarSala(s);
      break;
    case 'aprobar':
      if (!soyAnfitrion || s.enJuego) return;
      s.aprobar = m.si === true;
      avisarSala(s);
      break;
    case 'privada':
      if (!soyAnfitrion || s.enJuego) return;
      s.privada = m.si === true;
      avisarSala(s);
      avisarLista();
      break;
    // Opciones de la partida: las cambia solo el anfitrión y las ven todos antes de empezar.
    case 'opciones':
    // El anfitrión superpone su aspecto (hexágonos, bandidos y dados) para todos: lo aplica él al crear la partida.
    case 'impone':
      if (!soyAnfitrion || s.enJuego) return;
      if (acompaniado(s)) { enviar(ws, { t: 'error', texto: 'Con gente en la sala, los cambios los tienen que aceptar todos.' }); break; }
      cambiarSala(s, m.t === 'opciones' ? { op: opcionesDe(m.op), impone: s.impone, skins: ws.skins } : { op: s.op, impone: m.si === true, skins: ws.skins });
      avisarSala(s);
      avisarLista();
      break;
    // Con gente adentro: el anfitrión propone y cada uno contesta. Con un solo no, la sala sigue como estaba.
    case 'proponer': {
      if (!soyAnfitrion || s.enJuego || s.propuesta || s.listos) return;
      const p = { id: ++nPropuesta, op: opcionesDe(m.op), impone: m.impone === true, skins: skinsPara(ws, m.skins), aceptan: new Set() };
      if (p.op.jugadores < s.miembros.length) return enviar(ws, { t: 'error', texto: NO_ENTRAN });
      if (JSON.stringify(p.op) === JSON.stringify(s.op) && p.impone === s.impone && (!p.impone || mismasSkins(p.skins, ws.skins))) return enviar(ws, { t: 'cambio', si: false, texto: 'No hay nada para cambiar.' });
      s.propuesta = p;
      avisarSala(s);
      break;
    }
    case 'votar':
      if (!s || soyAnfitrion || !s.propuesta || s.propuesta.id !== m.id) return;
      if (m.si === true) { s.propuesta.aceptan.add(ws.asiento); avisarSala(s); } else cerrarPropuesta(s, false, `${ws.jugador} no aceptó el cambio. La sala sigue como estaba.`);
      break;
    case 'despropone':
      if (!soyAnfitrion || !s.propuesta) return;
      cerrarPropuesta(s, false, 'El anfitrión retiró el cambio. La sala sigue como estaba.');
      break;
    case 'iniciar':
      if (!soyAnfitrion || s.enJuego) return;
      if (presentes(s).length < MIN) return enviar(ws, { t: 'error', texto: 'Hace falta al menos otra persona conectada para empezar.' });
      if (s.propuesta) return enviar(ws, { t: 'error', texto: 'Hay un cambio esperando respuesta. Retiralo o esperá a que contesten.' });
      if (s.listos) return;
      s.listos = { id: ++nPropuesta, aceptan: new Set(), vence: Date.now() + PLAZO_LISTOS };
      avisarSala(s);
      break;
    // Contestan si están listos. El anfitrión puede arrepentirse.
    case 'listo':
      if (!s || !s.listos || s.listos.id !== m.id) return;
      if (soyAnfitrion) noEmpieza(s, 'El anfitrión canceló el comienzo.');
      else if (m.si === true) { s.listos.aceptan.add(ws.asiento); avisarSala(s); } else noEmpieza(s, `${ws.jugador} pidió esperar un poco más. La partida no empezó.`);
      break;
    case 'salir':
      salir(ws);
      break;
    // Durante la partida.
    case 'estado':
    case 'ev':
      if (!soyAnfitrion) return;
      if (m.t === 'estado') { s.ultimo = m.e; s.sucia = true; }
      for (const x of s.miembros) if (x !== ws) enviar(x, m);
      if (s.miran.size) aLosQueMiran(s, m.t === 'estado' ? { ...m, e: velar(m.e) } : m);
      break;
    // Resultado final: lo manda el anfitrión, una vez por partida. Quién ocupaba cada lugar lo pone el servidor.
    case 'resultado':
      if (!soyAnfitrion || !s.mesa) return;
      for (const l of s.mesa) l.hechos = { ...l.hechos, creo: l.usuario && l.usuario === s.creo ? 1 : 0, publico: s.miran.size ? 1 : 0 };
      try {
        if (guardarPartida({ clave: s.clave, modo: 'sala', r: m.r, mesa: s.mesa, sala: s.nombre })) {
          for (const id of new Set([...s.miran].map(w => w.cuenta.id))) miroHasta(id);
          for (const x of s.miembros) if (x.cuenta) enviar(x, { t: 'premio' });
        }
      } catch (err) { console.error('Resultado sin guardar:', err.message); }
      s.mesa = null;
      olvidar(s);
      break;
    case 'accion':
      if (!s || soyAnfitrion) return;
      enviar(s.miembros.find(x => x.asiento === s.anfitrion), { t: 'accion', de: ws.asiento, id: m.id, a: m.a });
      break;
    case 'res':
      if (!soyAnfitrion) return;
      enviar(s.miembros.find(x => x.asiento === m.para), { t: 'res', id: m.id, v: m.v });
      break;
  }
}

// Para los avisos: dónde está un jugador, si una sala se puede abrir, y la forma de decirle que mire ya.
enlazarSalas({
  estado: id => { let r = null; for (const w of conectados) if (w.cuenta && w.cuenta.id === id) { if (w.sala) return !w.sala.enJuego ? 'sala' : viva(w.sala) ? 'partida' : 'linea'; r = 'linea'; } return r; },
  // La partida que esa cuenta dejó y todavía se juega, con la llave de su lugar.
  // La partida que dejó y todavía se juega. Si hay más de una, la última.
  curso: id => {
    let r = null;
    for (const s of salas.values()) { const m = viva(s) && s.ultimo && s.miembros.find(x => x.ausente && !x.rindio && x.cuenta && x.cuenta.id === id); if (m && (!r || m.ausente >= r.m.ausente)) r = { s, m }; }
    return r && { codigo: r.s.codigo, llave: r.m.llave, nombre: r.s.nombre, con: r.s.miembros.filter(x => x !== r.m).map(x => x.jugador) };
  },
  hay: codigo => { const s = salas.get(String(codigo)); return !!s && !s.enJuego && s.miembros.length < cupo(s); },
  // Se borró su cuenta: se le corta la conexión.
  soltar: id => { for (const w of [...conectados]) if (w.cuenta && w.cuenta.id === id) w.close(); },
  empujar: id => { for (const w of conectados) if (w.cuenta && w.cuenta.id === id) enviar(w, { t: 'aviso' }); },
});

export function adjuntarSalas(httpServer, op = {}) {
  if (!httpServer) return;
  publico = !!op.publico;
  const wss = new WebSocketServer({ noServer: true, maxPayload: 2 * 1024 * 1024 });
  httpServer.on('upgrade', (req, socket, head) => {
    if (!req.url || !req.url.startsWith('/salas')) return;
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws));
  });
  wss.on('connection', ws => {
    if (apagando) { ws.close(1012, 'reinicio'); return; }
    const dir = httpServer.address();
    if (dir && typeof dir === 'object') puerto = dir.port;
    ws.asiento = ++nAsiento;
    ws.sala = null;
    ws.viva = true;
    ws.oculto = null;
    ws.ultimo = Date.now();
    conectados.add(ws);
    enviar(ws, { t: 'late' });
    if (publico) console.log(`sala+ ${ws.asiento} (${conectados.size} conectados)`);
    ws.on('pong', () => { ws.viva = true; });
    ws.on('message', datos => {
      let m;
      try { m = JSON.parse(datos.toString()); } catch { return; }
      // El navegador pregunta si la conexión sigue viva. No cuenta como actividad.
      if (m && m.t === 'late') { ws.viva = true; enviar(ws, { t: 'late' }); return; }
      if (m && typeof m.t === 'string') { ws.ultimo = Date.now(); recibir(ws, m); }
    });
    ws.on('close', codigo => { conectados.delete(ws); if (apagando) return; cortar(ws); if (publico) console.log(`sala- ${ws.asiento} codigo ${codigo}`); });
    ws.on('error', () => {});
    avisarLista();
  });
  setInterval(vencerEsperas, Math.min(3000, GRACIA_ESPERA / 4)).unref();
  setInterval(guardarSalas, 1000).unref();
  // Latido: mantiene viva la conexión en redes de celular y suelta las que quedaron colgadas.
  setInterval(() => {
    for (const ws of conectados) {
      if (!ws.viva) { ws.terminate(); continue; }
      // Fuera de una partida, o con la partida ya terminada, una pestaña olvidada no tiene que mantener prendido el servidor.
      if (!(ws.sala && viva(ws.sala)) && !(ws.mira && viva(ws.mira)) && Date.now() - ws.ultimo > OCIO * (ws.sala ? 4 : 1)) { ws.close(4000, 'inactivo'); continue; }
      ws.viva = false;
      try { ws.ping(); } catch { /* ya cerrada */ }
    }
  }, 25000).unref();
}

function conTodo(server) {
  adjuntarSalas(server.httpServer);
  if (!server.httpServer) return;
  // En desarrollo, el ingreso con Google, Discord y el correo se configura en .env.local. Se toman solo esos nombres.
  try {
    const hay = parseEnv(fs.readFileSync('.env.local', 'utf8'));
    for (const k of ['RESEND_API_KEY', 'CORREO_DESDE', 'GOOGLE_CLIENT_ID', 'DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET']) if (hay[k] && !process.env[k]) process.env[k] = hay[k];
  } catch { /* sin archivo */ }
  abrirCuentas();
  recuperarSalas();
  server.httpServer.on('close', () => { guardarSalas(); cerrarCuentas(); });
  server.middlewares.use((req, res, sigue) => { if (!atenderCuentas(req, res)) sigue(); });
}

// Complemento de Vite: las salas y las cuentas viven en el mismo servidor y puerto que el juego.
export function salasVite() {
  return {
    name: 'salas',
    configureServer: conTodo,
    configurePreviewServer: conTodo,
  };
}
