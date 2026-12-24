// Servidor de salas: junta a los jugadores y reparte mensajes. No conoce las reglas:
// la partida corre en el navegador de quien creó la sala (el anfitrión) y este servidor
// reenvía las acciones de los invitados al anfitrión y el estado del anfitrión a los invitados.

import { WebSocketServer } from 'ws';
import os from 'node:os';
import crypto from 'node:crypto';
import { opcionesDe, skinsDe, COLORES, COLOR_DE_CIV, CIVS as IMPERIOS } from '../src/juego/consts.js';
import { abrirCuentas, cerrarCuentas, atenderCuentas, cuentaDe, guardarPartida } from './cuentas.mjs';

const CIVS = Object.keys(IMPERIOS);
const MAX = 4;
const salas = new Map();
const conectados = new Set();
let nAsiento = 0;
let puerto = 0;
const OCIO = Number(process.env.OCIO_MS) || 10 * 60 * 1000; // sin partida y sin mover nada: se corta a los 10 minutos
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

function avisarLista() {
  const lista = [...salas.values()].map(s => ({ codigo: s.codigo, nombre: s.nombre, n: s.miembros.length, max: MAX, enJuego: s.enJuego }));
  const msg = { t: 'salas', salas: lista, direcciones: direcciones() };
  for (const ws of conectados) if (!ws.sala) enviar(ws, msg);
}

function avisarSala(s) {
  const sala = {
    codigo: s.codigo, nombre: s.nombre, anfitrion: s.anfitrion, bots: s.bots, enJuego: s.enJuego, op: s.op, impone: s.impone,
    jugadores: s.miembros.map(m => ({ asiento: m.asiento, nombre: m.jugador, civ: m.civ, color: m.color })),
  };
  for (const m of s.miembros) enviar(m, { t: 'sala', sala, tu: m.asiento, direcciones: direcciones() });
}

const civLibre = (s, salvo = null) => CIVS.find(c => !s.miembros.some(m => m !== salvo && m.civ === c));
// Color de un jugador: el que pide si está libre; si no, el de su imperio o el primero que quede.
const colorLibre = (s, ws, pedido) => [pedido, COLOR_DE_CIV[ws.civ], ...Object.keys(COLORES)]
  .find(k => COLORES[k] && !s.miembros.some(x => x !== ws && x.color === k));
const ajustarBots = s => { s.bots = Math.max(s.miembros.length < 2 ? 1 : 0, Math.min(MAX - s.miembros.length, s.bots)); };

function salir(ws) {
  const s = ws.sala;
  if (!s) return;
  ws.sala = null;
  s.miembros = s.miembros.filter(m => m !== ws);
  if (s.mesa) for (const m of s.mesa) if (m.asiento === ws.asiento) m.abandono = true;
  if (ws.asiento === s.anfitrion || !s.miembros.length) {
    for (const m of s.miembros) { m.sala = null; enviar(m, { t: 'cerrada' }); }
    salas.delete(s.codigo);
  } else {
    if (s.enJuego) enviar(s.miembros.find(m => m.asiento === s.anfitrion), { t: 'salio', asiento: ws.asiento });
    ajustarBots(s);
    avisarSala(s);
  }
  avisarLista();
}

function recibir(ws, m) {
  const s = ws.sala;
  const soyAnfitrion = s && s.anfitrion === ws.asiento;
  switch (m.t) {
    // Quién es, si entró con su cuenta. Sirve para anotarle los resultados; sin cuenta se juega igual.
    case 'soy': {
      const u = cuentaDe(m.token);
      ws.cuenta = u ? { usuario: u.id, nombre: u.nombre } : null;
      break;
    }
    case 'listar':
      avisarLista();
      break;
    case 'crear': {
      if (s) return;
      let codigo;
      do codigo = String(1000 + Math.floor(Math.random() * 9000)); while (salas.has(codigo));
      ws.jugador = texto(m.jugador, 16) || 'Anfitrión';
      ws.skins = skinsDe(m.skins);
      ws.civ = CIVS.includes(m.civ) ? m.civ : CIVS[0];
      const sala = { codigo, nombre: texto(m.nombre, 24) || `Sala de ${ws.jugador}`, anfitrion: ws.asiento, miembros: [ws], bots: 2, enJuego: false, op: opcionesDe(m.op), impone: m.impone === true };
      ws.color = colorLibre(sala, ws, m.color);
      salas.set(codigo, sala);
      ws.sala = sala;
      avisarSala(sala);
      avisarLista();
      break;
    }
    case 'unirse': {
      if (s) return;
      const sala = salas.get(String(m.codigo));
      if (!sala) return enviar(ws, { t: 'error', texto: 'Esa sala ya no existe.' });
      if (sala.enJuego) return enviar(ws, { t: 'error', texto: 'Esa partida ya empezó.' });
      if (sala.miembros.length >= MAX) return enviar(ws, { t: 'error', texto: 'La sala está llena.' });
      ws.skins = skinsDe(m.skins);
      ws.jugador = texto(m.jugador, 16) || `Jugador ${sala.miembros.length + 1}`;
      ws.civ = CIVS.includes(m.civ) && !sala.miembros.some(x => x.civ === m.civ) ? m.civ : civLibre(sala);
      ws.color = colorLibre(sala, ws, m.color);
      sala.miembros.push(ws);
      ws.sala = sala;
      ajustarBots(sala);
      avisarSala(sala);
      avisarLista();
      break;
    }
    case 'civ':
      if (!s || s.enJuego || !CIVS.includes(m.civ) || s.miembros.some(x => x !== ws && x.civ === m.civ)) return;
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
      ws.skins = skinsDe(m.skins);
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
      ajustarBots(s);
      s.enJuego = true;
      s.clave = crypto.randomUUID();
      s.mesa = s.miembros.map(x => ({ asiento: x.asiento, usuario: x.cuenta ? x.cuenta.usuario : null, nombre: x.jugador, abandono: false }));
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
      for (const x of s.miembros) if (x !== ws) enviar(x, m);
      break;
    // Resultado final: lo manda el anfitrión, una vez por partida. Quién ocupaba cada lugar lo pone el servidor.
    case 'resultado':
      if (!soyAnfitrion || !s.mesa) return;
      try { guardarPartida({ clave: s.clave, modo: 'sala', r: m.r, mesa: s.mesa }); } catch (err) { console.error('Resultado sin guardar:', err.message); }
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
    ws.on('close', codigo => { conectados.delete(ws); salir(ws); if (publico) console.log(`sala- ${ws.asiento} codigo ${codigo}`); });
    ws.on('error', () => {});
    avisarLista();
  });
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
