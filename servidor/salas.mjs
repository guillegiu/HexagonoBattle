// Servidor de salas: junta a los jugadores y reparte mensajes. No conoce las reglas:
// la partida corre en el navegador de quien creó la sala (el anfitrión) y este servidor
// reenvía las acciones de los invitados al anfitrión y el estado del anfitrión a los invitados.

import { WebSocketServer } from 'ws';
import os from 'node:os';
import crypto from 'node:crypto';
import { opcionesDe, COLORES, COLOR_DE_CIV, CIVS as IMPERIOS } from '../src/juego/consts.js';
import { abrirCuentas, cerrarCuentas, atenderCuentas, cuentaDe, guardarPartida, armarioDe } from './cuentas.mjs';
import { civLibre } from '../src/juego/catalogo.js';

const CIVS = Object.keys(IMPERIOS);
const MAX = 4;
const salas = new Map();
const conectados = new Set();
let nAsiento = 0;
let puerto = 0;
const OCIO = Number(process.env.OCIO_MS) || 10 * 60 * 1000; // sin partida y sin mover nada: se corta a los 10 minutos
// Reconexión: a quien se le corta se le guarda el lugar. En la espera, un rato corto. En plena partida, mientras dure:
// lo sigue un bot hasta que vuelva. Si se corta quien la lleva, la partida espera y después la toma otra persona.
const GRACIA_ESPERA = Number(process.env.GRACIA_ESPERA_MS) || 45000, GRACIA_MANDO = Number(process.env.GRACIA_MANDO_MS) || 60000, GRACIA_VACIA = Number(process.env.GRACIA_VACIA_MS) || 5 * 60000;
let publico = false; // en internet no se anuncian las direcciones de la red local

const enviar = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
const texto = (v, max) => String(v || '').replace(/[<>&"]/g, '').trim().slice(0, max);

function direcciones() {
  const lista = [];
  if (publico) return lista;
  for (const redes of Object.values(os.networkInterfaces())) {
    for (const r of redes || []) if (r.family === 'IPv4' && !r.internal && !r.address.startsWith('169.254.')) lista.push(`http://${r.address}:${puerto}`);
  }
  return lista;
}

const resumen = s => ({ codigo: s.codigo, nombre: s.nombre, n: s.miembros.length, max: MAX, enJuego: s.enJuego, meta: s.op.meta, segundos: s.op.segundos, privada: s.privada });
function avisarLista() {
  const lista = [...salas.values()].filter(s => !s.privada).map(resumen);
  const msg = { t: 'salas', salas: lista, direcciones: direcciones() };
  for (const ws of conectados) if (!ws.sala) enviar(ws, msg);
}

function avisarSala(s) {
  const sala = {
    codigo: s.codigo, nombre: s.nombre, anfitrion: s.anfitrion, bots: s.bots, enJuego: s.enJuego, op: s.op, impone: s.impone, privada: s.privada,
    jugadores: s.miembros.map(m => ({ asiento: m.asiento, nombre: m.jugador, civ: m.civ, color: m.color, retrato: (m.skins && m.skins.retrato) || null, usuario: m.cuenta ? m.cuenta.usuario : null, ausente: !!m.ausente })),
  };
  for (const m of s.miembros) enviar(m, { t: 'sala', sala, tu: m.asiento, llave: m.llave, direcciones: direcciones() });
}

// El imperio se puede repetir; el color no, porque es lo que distingue a cada jugador en el mapa.
// Color de un jugador: el que pide si está libre; si no, el de su imperio o el primero que quede.
const colorLibre = (s, ws, pedido) => [pedido, COLOR_DE_CIV[ws.civ], ...Object.keys(COLORES)]
  .find(k => COLORES[k] && !s.miembros.some(x => x !== ws && x.color === k));
const ajustarBots = s => { s.bots = Math.max(s.miembros.length < 2 ? 1 : 0, Math.min(MAX - s.miembros.length, s.bots)); };

// La partida sigue en juego mientras no llegó su resultado.
const viva = s => s.enJuego && !!s.mesa;
const presentes = s => s.miembros.filter(m => !m.ausente);
// Quiénes están y quiénes no, para que el navegador que lleva la partida ponga o saque bots.
const quienes = s => ({ presentes: presentes(s).map(m => m.asiento) });
const anfitrionDe = s => s.miembros.find(m => m.asiento === s.anfitrion);
const marcarMesa = (s, asiento, si) => { const l = s.mesa && s.mesa.find(m => m.asiento === asiento); if (l) l.abandono = si; };
function cerrar(s) {
  for (const m of s.miembros) { m.sala = null; enviar(m, { t: 'cerrada' }); }
  salas.delete(s.codigo);
}
// Otra persona pasa a llevar la partida, desde el último estado que mandó quien la llevaba.
function pasarMando(s, a) {
  const antes = s.anfitrion;
  s.anfitrion = a.asiento;
  s.espera = null;
  enviar(a, { t: 'mando', antes, asientos: s.asientos, e: s.ultimo, ausentes: s.miembros.filter(m => m.ausente).map(m => m.asiento), ...quienes(s) });
  for (const m of s.miembros) if (m !== a) enviar(m, { t: 'sigue', nombre: a.jugador });
  avisarSala(s);
}

// Se fue porque quiso.
function salir(ws) {
  const s = ws.sala;
  if (!s) return;
  ws.sala = null;
  s.miembros = s.miembros.filter(m => m !== ws);
  marcarMesa(s, ws.asiento, true);
  const quedan = presentes(s);
  if (ws.asiento === s.anfitrion && viva(s) && s.ultimo && quedan.length) pasarMando(s, quedan[0]);
  else if (ws.asiento === s.anfitrion || !quedan.length) cerrar(s);
  else {
    if (s.enJuego) enviar(anfitrionDe(s), { t: 'salio', asiento: ws.asiento });
    ajustarBots(s);
    avisarSala(s);
  }
  avisarLista();
}

// Se cortó la conexión: el lugar queda guardado.
function cortar(ws) {
  const s = ws.sala;
  if (!s) return;
  if (s.enJuego && !viva(s)) { salir(ws); return; }
  ws.ausente = Date.now();
  marcarMesa(s, ws.asiento, true);
  if (!presentes(s).length) s.vacia = Date.now();
  if (s.enJuego) {
    if (ws.asiento === s.anfitrion) {
      s.espera = Date.now() + GRACIA_MANDO;
      for (const m of s.miembros) enviar(m, { t: 'espera', nombre: ws.jugador, falta: GRACIA_MANDO });
    } else enviar(anfitrionDe(s), { t: 'salio', asiento: ws.asiento });
  }
  avisarSala(s);
  avisarLista();
}

// Vuelve quien se había cortado, con la llave de su lugar.
function volver(ws, m) {
  const s = salas.get(String(m.codigo)), antes = s && typeof m.llave === 'string' && s.miembros.find(x => x.llave === m.llave);
  if (ws.sala || !antes) return enviar(ws, { t: 'novuelve' });
  // Si la conexión vieja todavía figura abierta (otra pestaña, o una que no terminó de cortarse), se cierra.
  if (antes.readyState <= 1) { antes.sala = null; antes.close(4001, 'reemplazada'); }
  for (const k of ['asiento', 'jugador', 'civ', 'color', 'skins', 'llave']) ws[k] = antes[k];
  ws.cuenta ||= antes.cuenta;
  ws.sala = s;
  s.miembros[s.miembros.indexOf(antes)] = ws;
  s.vacia = null;
  marcarMesa(s, ws.asiento, false);
  const manda = ws.asiento === s.anfitrion;
  avisarSala(s);
  if (s.enJuego) {
    enviar(ws, { t: 'volviste', manda, asientos: s.asientos, e: s.ultimo, ausentes: s.miembros.filter(x => x.ausente).map(x => x.asiento), ...quienes(s), falta: s.espera && !manda ? Math.max(0, s.espera - Date.now()) : 0 });
    if (manda) { s.espera = null; for (const x of s.miembros) if (x !== ws) enviar(x, { t: 'sigue' }); }
    else enviar(anfitrionDe(s), { t: 'volvio', asiento: ws.asiento });
    // Todos se habían cortado y volvió primero un invitado: si quien la llevaba no vuelve, vencerEsperas le pasa la partida.
  }
  avisarLista();
}

// Lugares guardados que ya vencieron.
function vencerEsperas() {
  const ya = Date.now();
  for (const s of [...salas.values()]) {
    if (s.vacia && ya - s.vacia > (s.enJuego ? GRACIA_VACIA : GRACIA_ESPERA)) { cerrar(s); avisarLista(); continue; }
    if (s.enJuego) {
      const otro = presentes(s)[0];
      if (s.espera && ya > s.espera && otro) { if (s.ultimo) pasarMando(s, otro); else cerrar(s); }
    } else for (const m of s.miembros.filter(x => x.ausente && ya - x.ausente > GRACIA_ESPERA)) salir(m);
  }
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
      ws.cuenta = u ? { id: u.id, usuario: u.usuario, nombre: u.nombre } : null;
      break;
    }
    case 'volver':
      volver(ws, m);
      break;
    case 'listar':
      avisarLista();
      break;
    // Mira una sala por su código, también si es privada: sirve para las invitaciones.
    case 'mirar': {
      const x = salas.get(String(m.codigo));
      enviar(ws, { t: 'mirada', codigo: String(m.codigo).slice(0, 4), sala: x ? resumen(x) : null });
      break;
    }
    case 'crear': {
      if (s) return;
      if (!ws.cuenta) return enviar(ws, { t: 'error', texto: SIN_CUENTA });
      let codigo;
      do codigo = String(1000 + Math.floor(Math.random() * 9000)); while (salas.has(codigo));
      ws.jugador = nombreDe(ws) || 'Anfitrión';
      vestir(ws, m);
      const sala = { codigo, nombre: texto(m.nombre, 24) || `Sala de ${ws.jugador}`, anfitrion: ws.asiento, miembros: [ws], bots: 2, enJuego: false, op: opcionesDe(m.op), impone: m.impone === true, privada: m.privada === true };
      if (Number.isInteger(m.bots)) { sala.bots = m.bots; ajustarBots(sala); }
      ws.color = colorLibre(sala, ws, m.color);
      salas.set(codigo, sala);
      ws.sala = sala;
      avisarSala(sala);
      avisarLista();
      break;
    }
    case 'unirse': {
      if (s) return;
      if (!ws.cuenta) return enviar(ws, { t: 'error', texto: SIN_CUENTA });
      const sala = salas.get(String(m.codigo));
      if (!sala) return enviar(ws, { t: 'error', texto: 'Esa sala ya no existe.' });
      if (sala.enJuego) return enviar(ws, { t: 'error', texto: 'Esa partida ya empezó.' });
      if (sala.miembros.length >= MAX) return enviar(ws, { t: 'error', texto: 'La sala está llena.' });
      ws.jugador = nombreDe(ws) || `Jugador ${sala.miembros.length + 1}`;
      vestir(ws, m);
      ws.color = colorLibre(sala, ws, m.color);
      sala.miembros.push(ws);
      ws.sala = sala;
      ajustarBots(sala);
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
      ws.skins = skinsPara(ws, m.skins);
      break;
    case 'privada':
      if (!soyAnfitrion || s.enJuego) return;
      s.privada = m.si === true;
      avisarSala(s);
      avisarLista();
      break;
    case 'bots':
      if (!soyAnfitrion || s.enJuego) return;
      s.bots = Number(m.n) || 0;
      ajustarBots(s);
      avisarSala(s);
      break;
    // Opciones de la partida: las cambia solo el anfitrión y las ven todos antes de empezar.
    case 'opciones':
      if (!soyAnfitrion || s.enJuego) return;
      s.op = opcionesDe(m.op);
      avisarSala(s);
      break;
    // El anfitrión superpone su aspecto (hexágonos, bandidos y dados) para todos. Acá solo se avisa: lo aplica él al crear la partida.
    case 'impone':
      if (!soyAnfitrion || s.enJuego) return;
      s.impone = m.si === true;
      avisarSala(s);
      break;
    case 'iniciar':
      if (!soyAnfitrion || s.enJuego) return;
      // Quien está sin conexión no entra a la partida.
      for (const x of s.miembros.filter(y => y.ausente)) salir(x);
      ajustarBots(s);
      s.enJuego = true;
      s.asientos = s.miembros.map(x => x.asiento);
      s.clave = crypto.randomUUID();
      s.mesa = s.miembros.map(x => ({ asiento: x.asiento, usuario: x.cuenta ? x.cuenta.id : null, nombre: x.jugador, abandono: false }));
      for (const x of s.miembros) {
        enviar(x, { t: 'iniciar', asientos: s.miembros.map(y => y.asiento), humanos: s.miembros.map(y => ({ nombre: y.jugador, civ: y.civ, color: y.color, skins: y.skins })), bots: s.bots, op: s.op });
      }
      avisarLista();
      break;
    case 'salir':
      salir(ws);
      break;
    // Durante la partida.
    case 'estado':
    case 'ev':
      if (!soyAnfitrion) return;
      if (m.t === 'estado') s.ultimo = m.e;
      for (const x of s.miembros) if (x !== ws) enviar(x, m);
      break;
    // Resultado final: lo manda el anfitrión, una vez por partida. Quién ocupaba cada lugar lo pone el servidor.
    case 'resultado':
      if (!soyAnfitrion || !s.mesa) return;
      try { if (guardarPartida({ clave: s.clave, modo: 'sala', r: m.r, mesa: s.mesa })) for (const x of s.miembros) if (x.cuenta) enviar(x, { t: 'premio' }); } catch (err) { console.error('Resultado sin guardar:', err.message); }
      s.mesa = null;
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

export function adjuntarSalas(httpServer, op = {}) {
  if (!httpServer) return;
  publico = !!op.publico;
  const wss = new WebSocketServer({ noServer: true, maxPayload: 2 * 1024 * 1024 });
  httpServer.on('upgrade', (req, socket, head) => {
    if (!req.url || !req.url.startsWith('/salas')) return;
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws));
  });
  wss.on('connection', ws => {
    const dir = httpServer.address();
    if (dir && typeof dir === 'object') puerto = dir.port;
    ws.asiento = ++nAsiento;
    ws.sala = null;
    ws.viva = true;
    ws.ultimo = Date.now();
    conectados.add(ws);
    if (publico) console.log(`sala+ ${ws.asiento} (${conectados.size} conectados)`);
    ws.on('pong', () => { ws.viva = true; });
    ws.on('message', datos => {
      let m;
      try { m = JSON.parse(datos.toString()); } catch { return; }
      if (m && typeof m.t === 'string') { ws.ultimo = Date.now(); recibir(ws, m); }
    });
    ws.on('close', codigo => { conectados.delete(ws); cortar(ws); if (publico) console.log(`sala- ${ws.asiento} codigo ${codigo}`); });
    ws.on('error', () => {});
    avisarLista();
  });
  setInterval(vencerEsperas, Math.min(3000, GRACIA_ESPERA / 4)).unref();
  // Latido: mantiene viva la conexión en redes de celular y suelta las que quedaron colgadas.
  setInterval(() => {
    for (const ws of conectados) {
      if (!ws.viva) { ws.terminate(); continue; }
      // Fuera de una partida, una pestaña olvidada no tiene que mantener prendido el servidor.
      if (!(ws.sala && ws.sala.enJuego) && Date.now() - ws.ultimo > OCIO) { ws.close(4000, 'inactivo'); continue; }
      ws.viva = false;
      try { ws.ping(); } catch { /* ya cerrada */ }
    }
  }, 25000).unref();
}

function conTodo(server) {
  adjuntarSalas(server.httpServer);
  if (!server.httpServer) return;
  abrirCuentas();
  server.httpServer.on('close', cerrarCuentas);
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
