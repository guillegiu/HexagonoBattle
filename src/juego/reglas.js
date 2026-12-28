// Reglas y estado de la partida. No sabe nada de pantalla ni de bots.

import { anotarSalida } from './conteo.js';
import { empezarHechos, sumar, tope, verAmenaza, verManos, verObra, verPuntos, verTirada, verTrato } from './hechos.js';
import {
  RES, RES_INFO, CIVS, TERRENOS, CARTAS, LIMITES, PUNTOS_NIVEL, PRODUCE_NIVEL,
  COLORES, COLOR_DE_CIV, META, RUTA_MIN, EJERCITO_MIN, PUERTO_MIN, opcionesDe, skinsDe, LIMITE_MANO, TASA_BANCO, TASA_GENERAL, TASA_PUERTO,
  CAMINOS_CARRETERAS, RECURSOS_INVENTO, CARITAS, costoDe,
} from './consts.js';
import { generarTablero, mezclar } from './tablero.js';
import { CIVS_RESERVADAS } from './consts.js';
import { bautizar } from './genio.js';

export const ceroRes = () => Object.fromEntries(RES.map(r => [r, 0]));
export const totalRes = p => RES.reduce((s, r) => s + p.res[r], 0);
const NIVEL_DE = { aldea: 1, ciudad: 2 };
const NOMBRE = { aldea: 'un pueblo', ciudad: 'una ciudad' };
const minus = r => RES_INFO[r].nombre.toLowerCase();

// humanos = [{ civ, nombre }] para una sala con varias personas; sin eso juega una sola (civ) contra bots.
export function crearPartida({ civ, bots = 3, rng = Math.random, todosBots = false, humanos = null, opciones = null, skinsBots = null }) {
  const t = generarTablero(rng);
  const gente = humanos || [{ civ, nombre: 'Vos' }];
  const usadas = gente.map(h => h.civ);
  const fantasia = !!(opciones && opciones.fantasia);
  const otras = mezclar(Object.keys(CIVS).filter(c => !usadas.includes(c) && (fantasia || !CIVS_RESERVADAS.includes(c))), rng).slice(0, bots);
  // Colores: cada humano lleva el que eligió (si no está repetido); al resto le toca el de su imperio o el primero libre.
  const pedidos = gente.map(h => (COLORES[h.color] ? h.color : null));
  const colores = [];
  [...usadas, ...otras].forEach((c, i) => {
    colores.push([pedidos[i], COLOR_DE_CIV[c], ...Object.keys(COLORES)]
      .find(k => k && !colores.includes(k) && (k === pedidos[i] || !pedidos.slice(i + 1).includes(k))));
  });
  const jugadores = [...usadas, ...otras].map((c, i) => ({
    id: i, civ: c, color: colores[i], skins: skinsDe(i < gente.length ? gente[i].skins : (skinsBots || [])[i - gente.length]),
    // Puerto propio del imperio: los reservados siempre lo traen; los demás, si la persona lo consiguió.
    puerto: CIVS_RESERVADAS.includes(c) || !!(gente[i] && gente[i].puerto),
    nombre: i < gente.length && !todosBots ? gente[i].nombre : CIVS[c].nombre,
    esBot: todosBots || i >= gente.length,
    res: ceroRes(),
    cartas: [],
    jugadas: 0,
    usadas: {},
    exploradores: 0,
  }));
  bautizar(jugadores);
  const n = jugadores.length;
  const mazo = mezclar(Object.entries(CARTAS).flatMap(([tipo, c]) => Array(c.n).fill(tipo)), rng);
  return {
    ...t, jugadores, rng, mazo,
    // Lo elegido antes de empezar: a cuántos puntos se juega, segundos por turno y qué logros valen.
    op: opcionesDe(opciones), granPuerto: null,
    // La partida arranca en el sorteo de inicio: cada jugador tira sus dos dados (tirarSorteo).
    fase: 'sorteo', actual: 0,
    prep: { cola: [], idx: 0, paso: 'aldea', ultimo: null },
    sorteo: { tiros: jugadores.map(() => null), gana: null, ronda: 1 },
    barbaros: t.casillas.find(c => c.terreno === 'desierto').id,
    victimas: [], dados: [1, 1], tiradas: [], descartes: {}, granRuta: null, granEjercito: null, ganador: null, turno: 1, registro: [],
    cartaJugada: false, caminosGratis: 0, ultimoRobo: null, ultimoCambio: null, oferta: null,
    // Avisos para la pantalla: los descartes del último 7 y la última carta de evolución jugada.
    avisosDescarte: [], nDescarte: 0, ultimaCarta: null,
    // Lo que hace cada uno, para los logros de su cuenta (hechos.js).
    hechos: empezarHechos(n),
  };
}

// Sorteo de inicio: cada jugador tira dos dados y arranca el que saca más. Si hay empate
// en lo más alto, vuelven a tirar solo los que empataron. Devuelve los dos dados, o null si no le toca tirar.
export function tirarSorteo(e, pid) {
  const s = e.sorteo;
  if (e.fase !== 'sorteo' || !e.jugadores[pid] || s.tiros[pid]) return null;
  const dado = () => 1 + Math.floor(e.rng() * 6);
  const tiro = [dado(), dado()];
  s.tiros[pid] = tiro;
  if (s.tiros.some(t => !t)) return tiro;
  // Solo compiten los que siguen en carrera: al principio todos; después de un empate, los que empataron.
  const vivos = s.vivos || e.jugadores.map(p => p.id);
  const suma = id => s.tiros[id][0] + s.tiros[id][1];
  const tope = Math.max(...vivos.map(suma));
  const arriba = vivos.filter(id => suma(id) === tope);
  if (arriba.length > 1) {
    // Empate arriba: vuelven a tirar solo los que empataron; lo que sacó el resto queda a la vista.
    s.anterior = [...s.tiros];
    s.vivos = arriba;
    for (const id of arriba) s.tiros[id] = null;
    s.ronda++;
    return tiro;
  }
  const n = e.jugadores.length;
  s.gana = arriba[0];
  const orden = e.jugadores.map((_, i) => (s.gana + i) % n);
  e.prep.cola = [...orden, ...[...orden].reverse()];
  e.actual = e.prep.cola[0];
  e.fase = 'preparacion';
  return tiro;
}

// Resuelve el sorteo de una vez, para las partidas sin pantalla.
export function sortear(e) {
  while (e.fase === 'sorteo') for (const p of e.jugadores) tirarSorteo(e, p.id);
}

export function anotar(e, pid, texto) {
  e.registro.push({ pid, texto });
  if (e.registro.length > 200) e.registro.shift();
}

export const cuenta = (e, pid, nivel) =>
  e.vertices.filter(v => v.edificio && v.edificio.dueno === pid && v.edificio.nivel === nivel).length;
export const caminosDe = (e, pid) => e.aristas.filter(a => a.dueno === pid).length;
export const puedePagar = (p, costo) => Object.entries(costo).every(([r, n]) => p.res[r] >= n);

export function sitiosAldea(e, pid, libre = false) {
  return e.vertices.filter(v =>
    !v.edificio &&
    v.vecinos.every(w => !e.vertices[w].edificio) &&
    (libre || v.aristas.some(a => e.aristas[a].dueno === pid)),
  ).map(v => v.id);
}

export function sitiosCamino(e, pid, desde = null) {
  return e.aristas.filter(a => {
    if (a.dueno !== null) return false;
    if (desde !== null) return a.a === desde || a.b === desde;
    return [a.a, a.b].some(vid => {
      const v = e.vertices[vid];
      if (v.edificio) return v.edificio.dueno === pid;
      return v.aristas.some(x => x !== a.id && e.aristas[x].dueno === pid);
    });
  }).map(a => a.id);
}

export function sitios(e, pid, tipo) {
  if (tipo === 'camino') return sitiosCamino(e, pid);
  if (tipo === 'aldea') return sitiosAldea(e, pid);
  return e.vertices.filter(v => v.edificio && v.edificio.dueno === pid && v.edificio.nivel === 1).map(v => v.id);
}

export function dentroDeLimite(e, pid, tipo) {
  if (tipo === 'camino') return caminosDe(e, pid) < LIMITES.camino;
  return cuenta(e, pid, NIVEL_DE[tipo]) < LIMITES[tipo];
}

// Lo que impide poner una pieza aunque alcancen los recursos: 'limite' (ya no quedan piezas), 'lugar' (no hay dónde), 'mazo' (no quedan tesoros) o null.
export function traba(e, pid, tipo) {
  if (tipo === 'carta') return e.mazo.length ? null : 'mazo';
  if (!dentroDeLimite(e, pid, tipo)) return 'limite';
  return sitios(e, pid, tipo).length ? null : 'lugar';
}

const esGratis = (e, pid, tipo) => tipo === 'camino' && e.caminosGratis > 0 && e.actual === pid;

export function puedeConstruir(e, pid, tipo) {
  const p = e.jugadores[pid];
  if (!dentroDeLimite(e, pid, tipo) || !sitios(e, pid, tipo).length) return false;
  return esGratis(e, pid, tipo) || puedePagar(p, costoDe(p.civ, tipo));
}

export function construir(e, pid, tipo, id) {
  if (e.fase !== 'principal' || e.actual !== pid) return false;
  if (!puedeConstruir(e, pid, tipo) || !sitios(e, pid, tipo).includes(id)) return false;
  const p = e.jugadores[pid], gratis = esGratis(e, pid, tipo), ruta = e.granRuta;
  if (gratis) e.caminosGratis--;
  else for (const [r, n] of Object.entries(costoDe(p.civ, tipo))) p.res[r] -= n;
  if (tipo === 'camino') {
    e.aristas[id].dueno = pid;
    anotar(e, pid, `${p.nombre}: nuevo camino.`);
  } else {
    e.vertices[id].edificio = { dueno: pid, nivel: NIVEL_DE[tipo] };
    const puerto = tipo === 'aldea' && e.vertices[id].puerto !== null ? ' con puerto' : '';
    anotar(e, pid, `${p.nombre}: levanta ${NOMBRE[tipo]}${puerto}.`);
  }
  actualizarGranRuta(e);
  actualizarPuerto(e);
  if (gratis && e.granRuta === pid && ruta !== pid) tope(e, pid, 'atajo', 1);
  verObra(e, pid, tipo, id); verManos(e);
  verificarFin(e, { tipo, id });
  return true;
}

// ---- Preparación: cada jugador coloca dos pueblos con su camino.

export function prepAldea(e, vid) {
  if (e.fase !== 'preparacion' || e.prep.paso !== 'aldea') return false;
  if (!sitiosAldea(e, e.actual, true).includes(vid)) return false;
  const p = e.jugadores[e.actual];
  e.vertices[vid].edificio = { dueno: p.id, nivel: 1 };
  e.prep.ultimo = vid;
  e.prep.paso = 'camino';
  if (e.prep.idx >= e.jugadores.length) {
    for (const cid of e.vertices[vid].casillas) {
      const r = TERRENOS[e.casillas[cid].terreno].res;
      if (r) p.res[r]++;
    }
  }
  verObra(e, p.id, 'aldea', vid);
  anotar(e, p.id, `${p.nombre}: funda un pueblo.`);
  return true;
}

export function prepCamino(e, aid) {
  if (e.fase !== 'preparacion' || e.prep.paso !== 'camino') return false;
  if (!sitiosCamino(e, e.actual, e.prep.ultimo).includes(aid)) return false;
  e.aristas[aid].dueno = e.actual;
  e.prep.idx++;
  e.prep.paso = 'aldea';
  if (e.prep.idx >= e.prep.cola.length) {
    e.fase = 'tirar';
    e.actual = e.prep.cola[0];
  } else {
    e.actual = e.prep.cola[e.prep.idx];
  }
  return true;
}

// ---- Turno.

export function tirarDados(e) {
  if (e.fase !== 'tirar') return null;
  const a = 1 + Math.floor(e.rng() * 6);
  const b = 1 + Math.floor(e.rng() * 6);
  e.dados = [a, b];
  const suma = a + b;
  anotarSalida(e, suma);
  e.tiradas.push({ pid: e.actual, a, b });
  if (e.tiradas.length > 300) e.tiradas.shift();
  const ganancias = e.jugadores.map(() => ceroRes());
  const casillas = [];
  const quien = e.jugadores[e.actual];
  if (suma === 7) {
    e.descartes = {};
    e.avisosDescarte = [];
    for (const p of e.jugadores) {
      if (totalRes(p) > LIMITE_MANO) e.descartes[p.id] = Math.floor(totalRes(p) / 2);
    }
    // Quien tiró descarta primero si le toca. Los demás eligen mientras él mueve la amenaza: nadie espera de más.
    e.fase = e.actual in e.descartes ? 'descartar' : 'barbaros';
    verTirada(e, e.actual, a, b, ganancias);
    anotar(e, e.actual, `${quien.nombre} saca 7: se mueve la amenaza.`);
    return { suma, ganancias, casillas };
  }
  for (const c of e.casillas) {
    if (c.num !== suma) continue;
    casillas.push(c.id);
    const r = TERRENOS[c.terreno].res;
    for (const vid of c.vertices) {
      const ed = e.vertices[vid].edificio;
      if (!ed) continue;
      const p = e.jugadores[ed.dueno];
      if (c.id === e.barbaros) continue;
      const n = PRODUCE_NIVEL[ed.nivel];
      p.res[r] += n;
      ganancias[p.id][r] += n;
      // Total de la partida, para el ayudamemoria.
      p.cosechado = p.cosechado || ceroRes();
      p.cosechado[r] += n;
    }
  }
  e.fase = 'principal';
  verTirada(e, e.actual, a, b, ganancias); verManos(e);
  // Lo que cosechó cada uno en esta tirada, para mostrarlo en pantalla.
  e.ultimaCosecha = { n: (e.ultimaCosecha ? e.ultimaCosecha.n : 0) + 1, ganancias };
  const partes = e.jugadores.map(p => {
    const g = RES.filter(r => ganancias[p.id][r] > 0).map(r => `${ganancias[p.id][r]} ${minus(r)}`);
    return g.length ? `${p.nombre} +${g.join(', ')}` : null;
  }).filter(Boolean);
  anotar(e, e.actual, `${quien.nombre} saca ${suma}. ${partes.length ? partes.join(' | ') : 'Nadie produce.'}`);
  return { suma, ganancias, casillas };
}

// Quiénes todavía tienen que descartar por el último 7.
export const faltanDescartar = e => Object.keys(e.descartes || {}).map(Number);

// Con un 7, cada jugador con la mano cargada elige qué mitad entrega. sel = { recurso: cantidad }.
// La cantidad queda fija al salir el 7: si en el medio lo saquean, entrega lo mismo que hubiera entregado antes.
export function descartar(e, pid, sel) {
  if (e.fase === 'fin' || !(pid in (e.descartes || {}))) return false;
  const p = e.jugadores[pid];
  const n = RES.reduce((s, r) => s + (sel[r] || 0), 0);
  if (n !== e.descartes[pid] || RES.some(r => (sel[r] || 0) < 0 || (sel[r] || 0) > p.res[r])) return false;
  for (const r of RES) p.res[r] -= sel[r] || 0;
  delete e.descartes[pid];
  tope(e, pid, 'descarte', n); verManos(e);
  // Queda anotado qué entregó, para que todos lo vean en pantalla.
  e.avisosDescarte.push({ n: ++e.nDescarte, pid, sel: limpiarLote(sel) });
  anotar(e, pid, `${p.nombre} descarta ${n} recursos.`);
  // La fase 'descartar' es la de quien tiró: al principio elige él; al final espera a los que faltan para seguir su turno.
  if (e.fase === 'descartar') {
    if (pid === e.actual) e.fase = 'barbaros';
    else if (!faltanDescartar(e).length) e.fase = 'principal';
  }
  return true;
}

export function moverBarbaros(e, pid, cid) {
  if (e.fase !== 'barbaros' || e.actual !== pid || cid === e.barbaros || !e.casillas[cid]) return false;
  e.barbaros = cid;
  verAmenaza(e, pid, cid);
  const vistos = new Set();
  for (const vid of e.casillas[cid].vertices) {
    const ed = e.vertices[vid].edificio;
    if (!ed || ed.dueno === pid) continue;
    const p = e.jugadores[ed.dueno];
    if (totalRes(p) === 0) continue;
    vistos.add(p.id);
  }
  e.victimas = [...vistos];
  e.fase = e.victimas.length ? 'robar' : trasBandidos(e);
  return true;
}

// Fase que sigue a los bandidos: los dados si el Caballero se jugó antes de tirar; si no, el turno normal,
// una vez que todos hayan descartado.
function trasBandidos(e) {
  const f = e.sinTirar ? 'tirar' : faltanDescartar(e).length ? 'descartar' : 'principal';
  e.sinTirar = false;
  return f;
}

function quitarAlAzar(e, p) {
  const mano = RES.flatMap(r => Array(p.res[r]).fill(r));
  if (!mano.length) return null;
  const r = mano[Math.floor(e.rng() * mano.length)];
  p.res[r]--;
  return r;
}

export function robar(e, pid, victima) {
  if (e.fase !== 'robar' || e.actual !== pid || !e.victimas.includes(victima)) return null;
  const v = e.jugadores[victima];
  const r = quitarAlAzar(e, v);
  e.jugadores[pid].res[r]++;
  sumar(e, pid, 'robos'); sumar(e, victima, 'robado'); verManos(e);
  e.victimas = [];
  e.fase = trasBandidos(e);
  e.ultimoRobo = { n: (e.ultimoRobo ? e.ultimoRobo.n : 0) + 1, ladron: pid, victima, recurso: r };
  anotar(e, pid, `La amenaza saquea a ${v.nombre} para ${e.jugadores[pid].nombre}.`);
  return r;
}

// ---- Comercio.

// Tipos de puerto que tiene un jugador: nombres de recurso o 'general'.
export function puertosDe(e, pid) {
  const s = new Set();
  for (const p of e.puertos) {
    if ([p.a, p.b].some(v => e.vertices[v].edificio && e.vertices[v].edificio.dueno === pid)) s.add(p.tipo || 'general');
  }
  return s;
}

export function tasa(e, pid, r) {
  const ps = puertosDe(e, pid);
  if (ps.has(r)) return TASA_PUERTO;
  if (ps.has('general')) return TASA_GENERAL;
  return TASA_BANCO;
}

// Deja solo los recursos con cantidad entera positiva.
export function limpiarLote(lote) {
  const o = {};
  for (const r of RES) {
    const n = Math.floor(Number(lote && lote[r]) || 0);
    if (n > 0) o[r] = n;
  }
  return o;
}
const sumaLote = o => Object.values(o).reduce((s, n) => s + n, 0);
const listaLote = o => Object.entries(o).map(([r, n]) => `${n} ${minus(r)}`).join(', ');
// Lo último que se comerció, para que todos lo vean en pantalla. con = null es el banco.
function avisarCambio(e, de, con, da, recibe) {
  e.ultimoCambio = { n: (e.ultimoCambio ? e.ultimoCambio.n : 0) + 1, de, con, da, recibe };
}

// Cuántos recursos da el banco por un lote, o 0 si el lote no es múltiplo exacto de las tasas.
export function valeBanco(e, pid, da) {
  let k = 0;
  for (const [r, n] of Object.entries(da)) {
    const t = tasa(e, pid, r);
    if (n % t) return 0;
    k += n / t;
  }
  return k;
}

// Lo menos que hay que darle al banco, de lo que está puesto en "da", para que entregue "pide" recursos. null si no alcanza.
export function justoBanco(e, pid, da, pide) {
  if (!pide) return null;
  const lote = {};
  for (const [r, n] of Object.entries(da).sort((a, b) => tasa(e, pid, a[0]) - tasa(e, pid, b[0]))) {
    const t = tasa(e, pid, r), k = Math.min(pide, Math.floor(n / t));
    if (k) { lote[r] = k * t; pide -= k; }
    if (!pide) return lote;
  }
  return null;
}

// Cambio con el banco de un lote por otro: { recurso: cantidad }.
export function cambioBanco(e, pid, da, recibe) {
  if (e.fase !== 'principal' || e.actual !== pid) return false;
  da = limpiarLote(da); recibe = limpiarLote(recibe);
  const p = e.jugadores[pid];
  const k = valeBanco(e, pid, da);
  if (!k || k !== sumaLote(recibe) || !puedePagar(p, da) || Object.keys(da).some(r => recibe[r])) return false;
  if (Object.keys(da).some(r => tasa(e, pid, r) === TASA_PUERTO)) sumar(e, pid, 'dosporuno');
  for (const [r, n] of Object.entries(da)) p.res[r] -= n;
  for (const [r, n] of Object.entries(recibe)) p.res[r] += n;
  anotar(e, pid, `${p.nombre} cambia ${listaLote(da)} por ${listaLote(recibe)} con el banco.`);
  avisarCambio(e, pid, null, da, recibe);
  verManos(e);
  return true;
}

export function cambiarBanco(e, pid, da, recibe) {
  return cambioBanco(e, pid, { [da]: tasa(e, pid, da) }, { [recibe]: 1 });
}

export function intercambiar(e, a, b, da, recibe) {
  // a entrega "da" y recibe "recibe" de b.
  const pa = e.jugadores[a], pb = e.jugadores[b];
  if (!puedePagar(pa, da) || !puedePagar(pb, recibe)) return false;
  for (const [r, n] of Object.entries(da)) { pa.res[r] -= n; pb.res[r] += n; }
  for (const [r, n] of Object.entries(recibe)) { pb.res[r] -= n; pa.res[r] += n; }
  anotar(e, a, `${pa.nombre} le da ${listaLote(da)} a ${pb.nombre} por ${listaLote(recibe)}.`);
  avisarCambio(e, a, b, da, recibe);
  verTrato(e, a, b, da, recibe); verManos(e);
  return true;
}

// ---- Ofertas entre jugadores: quien tiene el turno propone, cada rival responde y el que propone elige con quién cerrar.

// Mensaje rápido para la mesa: "quiero" o "doy" un recurso, pedir que "muevan" la amenaza, o una "cara" de CARITAS. No cambia nada del juego: solo avisa.
export function gesto(e, pid, tipo, r) {
  if (e.fase === 'fin' || !e.jugadores[pid] || !(tipo === 'cara' ? Object.keys(CARITAS) : tipo === 'mueve' ? ['amenaza'] : ['quiero', 'doy'].includes(tipo) ? RES : []).includes(r)) return false;
  e.nGestos = (e.nGestos || 0) + 1;
  sumar(e, pid, 'gestos');
  e.gestos = { ...(e.gestos || {}), [pid]: { tipo, r, n: e.nGestos } };
  return true;
}

export function proponer(e, pid, da, recibe) {
  if (e.fase !== 'principal' || e.actual !== pid) return false;
  da = limpiarLote(da); recibe = limpiarLote(recibe);
  if (!sumaLote(da) || !sumaLote(recibe) || Object.keys(da).some(r => recibe[r])) return false;
  if (!puedePagar(e.jugadores[pid], da)) return false;
  const resp = {};
  for (const p of e.jugadores) if (p.id !== pid) resp[p.id] = null;
  e.oferta = { n: (e.nOferta = (e.nOferta || 0) + 1), de: pid, da, recibe, resp };
  return true;
}

// Contraoferta: en vez de aceptar o rechazar, un rival propone otras cantidades. Los lotes van siempre mirados desde
// quien hizo la oferta: da es lo que entrega y recibe lo que le llega. Se guarda aparte y espera su decisión.
export function contraofertar(e, pid, da, recibe) {
  const o = e.oferta;
  if (!o || !(pid in o.resp) || o.resp[pid] !== null) return false;
  da = limpiarLote(da); recibe = limpiarLote(recibe);
  if (!sumaLote(da) || !sumaLote(recibe) || Object.keys(da).some(r => recibe[r])) return false;
  if (!puedePagar(e.jugadores[pid], recibe)) return false;
  // Si pide lo mismo que le ofrecían, es que acepta.
  if (RES.every(r => (da[r] || 0) === (o.da[r] || 0) && (recibe[r] || 0) === (o.recibe[r] || 0))) { o.resp[pid] = true; return true; }
  o.resp[pid] = 'contra';
  o.contra = { ...(o.contra || {}), [pid]: { da, recibe } };
  return true;
}

export function responderOferta(e, pid, si) {
  const o = e.oferta;
  if (!o || !(pid in o.resp) || o.resp[pid] !== null) return false;
  o.resp[pid] = !!si && puedePagar(e.jugadores[pid], o.recibe);
  if (Object.values(o.resp).every(x => x === false)) sumar(e, o.de, 'rechazos');
  return true;
}

export function cerrarOferta(e, pid, con) {
  const o = e.oferta;
  if (!o || o.de !== pid || e.actual !== pid || e.fase !== 'principal' || !o.resp[con]) return false;
  const lote = o.resp[con] === 'contra' ? o.contra[con] : o;
  if (!intercambiar(e, pid, con, lote.da, lote.recibe)) return false;
  if (lote !== o) sumar(e, con, 'contras');
  e.oferta = null;
  return true;
}

export function cancelarOferta(e, pid) {
  if (!e.oferta || e.oferta.de !== pid) return false;
  e.oferta = null;
  return true;
}

// ---- Cartas de evolución.

export function puedeComprarCarta(e, pid) {
  const p = e.jugadores[pid];
  return e.fase === 'principal' && e.actual === pid && e.mazo.length > 0 && puedePagar(p, costoDe(p.civ, 'carta'));
}

export function comprarCarta(e, pid) {
  if (!puedeComprarCarta(e, pid)) return null;
  const p = e.jugadores[pid];
  for (const [r, n] of Object.entries(costoDe(p.civ, 'carta'))) p.res[r] -= n;
  const tipo = e.mazo.pop();
  p.cartas.push({ tipo, turno: e.turno });
  // Para avisarle a la mesa: quién compró, nunca qué le tocó.
  e.ultimaCompra = { n: (e.ultimaCompra ? e.ultimaCompra.n : 0) + 1, pid };
  anotar(e, pid, `${p.nombre} compra un tesoro.`);
  sumar(e, pid, 'tesoros'); verManos(e);
  verificarFin(e, { carta: tipo });
  if (e.fase === 'fin' && tipo === 'monumento') tope(e, pid, 'reliquia', 1);
  return tipo;
}

// Cartas que el jugador puede jugar ahora: una por turno y nunca la recién comprada.
export function cartasJugables(e, pid) {
  if ((e.fase !== 'principal' && e.fase !== 'tirar') || e.actual !== pid || e.cartaJugada) return [];
  const p = e.jugadores[pid];
  const tipos = new Set(p.cartas.filter(c => c.turno < e.turno && c.tipo !== 'monumento').map(c => c.tipo));
  // Antes de tirar los dados solo se puede jugar el Caballero.
  if (e.fase === 'tirar') return tipos.has('explorador') ? ['explorador'] : [];
  if (tipos.has('carreteras') && !(caminosDe(e, pid) < LIMITES.camino && sitiosCamino(e, pid).length)) tipos.delete('carreteras');
  return [...tipos];
}

// opcion: para Invento, la lista de materias primas que se toman (pueden repetirse); para Monopolio, el material.
export function jugarCarta(e, pid, tipo, opcion = null) {
  if (!cartasJugables(e, pid).includes(tipo)) return false;
  if (tipo === 'invento' && !(Array.isArray(opcion) && opcion.length === RECURSOS_INVENTO && opcion.every(r => RES.includes(r)))) return false;
  if (tipo === 'monopolio' && !RES.includes(opcion)) return false;
  const p = e.jugadores[pid];
  const aviso = { n: (e.ultimaCarta ? e.ultimaCarta.n : 0) + 1, pid, tipo };
  p.cartas.splice(p.cartas.findIndex(c => c.tipo === tipo && c.turno < e.turno), 1);
  p.jugadas++;
  p.usadas[tipo] = (p.usadas[tipo] || 0) + 1;
  e.cartaJugada = true;
  if (tipo === 'explorador') {
    // Jugado antes de tirar: al terminar con los bandidos se vuelve a los dados.
    e.sinTirar = e.fase === 'tirar';
    e.fase = 'barbaros';
    p.exploradores++;
    anotar(e, pid, `${p.nombre} juega un Caballero: se mueve la amenaza.`);
    actualizarEjercito(e);
  } else if (tipo === 'invento') {
    const lote = {};
    for (const r of opcion) { p.res[r]++; lote[r] = (lote[r] || 0) + 1; }
    aviso.lote = lote;
    anotar(e, pid, `${p.nombre} juega Invento: toma ${listaLote(lote)} de la reserva.`);
  } else if (tipo === 'monopolio') {
    // Cada rival entrega todo lo que tenga de ese material.
    const quitas = {};
    let total = 0;
    for (const otro of e.jugadores) {
      const n = otro.id === pid ? 0 : otro.res[opcion];
      if (!n) continue;
      otro.res[opcion] = 0;
      p.res[opcion] += n;
      quitas[otro.id] = n;
      total += n;
    }
    if (total) tope(e, pid, 'monopolio', total); else tope(e, pid, 'nada', 1);
    aviso.recurso = opcion; aviso.quitas = quitas; aviso.total = total;
    anotar(e, pid, `${p.nombre} juega Monopolio de ${minus(opcion)}: los rivales le entregan ${total}.`);
  } else if (tipo === 'carreteras') {
    e.caminosGratis = Math.min(CAMINOS_CARRETERAS, LIMITES.camino - caminosDe(e, pid));
    anotar(e, pid, `${p.nombre} juega Carreteras: ${CAMINOS_CARRETERAS} caminos sin costo.`);
  }
  e.ultimaCarta = aviso;
  verManos(e);
  verificarFin(e, { carta: tipo });
  return true;
}

// ---- Puntos.

export const rutaMasLarga = (e, pid) => caminoMasLargo(e, pid).aristas.length;

// La cadena de caminos seguidos más larga, en orden: por qué caminos pasa y qué esquinas toca.
export function caminoMasLargo(e, pid) {
  let mejor = { aristas: [], vertices: [] };
  const usados = new Set(), esquinas = [];
  const andar = (vid, largo) => {
    esquinas.length = largo;
    esquinas.push(vid);
    if (largo > mejor.aristas.length) mejor = { aristas: [...usados], vertices: [...esquinas] };
    const v = e.vertices[vid];
    if (largo > 0 && v.edificio && v.edificio.dueno !== pid) return;
    for (const aid of v.aristas) {
      const a = e.aristas[aid];
      if (a.dueno !== pid || usados.has(aid)) continue;
      usados.add(aid);
      andar(a.a === vid ? a.b : a.a, largo + 1);
      usados.delete(aid);
    }
  };
  for (const a of e.aristas) {
    if (a.dueno !== pid) continue;
    andar(a.a, 0);
    andar(a.b, 0);
  }
  return mejor;
}

// A cuántos puntos se juega esta partida y si un logro está en juego.
export const puntosMeta = e => (e.op && e.op.meta) || META;
export const logroActivo = (e, clave) => !e.op || e.op.logros.includes(clave);

function actualizarGranRuta(e) {
  if (!logroActivo(e, 'ruta')) return;
  const largos = e.jugadores.map(p => rutaMasLarga(e, p.id));
  const max = Math.max(...largos);
  const antes = e.granRuta;
  if (max < RUTA_MIN) e.granRuta = null;
  else if (antes !== null && largos[antes] === max) e.granRuta = antes;
  else {
    const lideres = largos.map((l, i) => (l === max ? i : -1)).filter(i => i >= 0);
    e.granRuta = lideres.length === 1 ? lideres[0] : null;
  }
  if (e.granRuta !== null && e.granRuta !== antes) {
    if (antes !== null && e.granRuta === e.actual) tope(e, e.actual, 'arrebato', 1);
    anotar(e, e.granRuta, `${e.jugadores[e.granRuta].nombre} tiene la Mayor Ruta Comercial (+2 puntos).`);
  }
}

// Gran Ejército: quien más Exploradores jugó, desde EJERCITO_MIN. En empate lo conserva quien ya lo tenía.
function actualizarEjercito(e) {
  if (!logroActivo(e, 'ejercito')) return;
  const n = e.jugadores.map(p => p.exploradores);
  const max = Math.max(...n);
  const antes = e.granEjercito;
  if (max < EJERCITO_MIN || (antes !== null && n[antes] === max)) return;
  const lideres = n.map((x, i) => (x === max ? i : -1)).filter(i => i >= 0);
  if (lideres.length !== 1) return;
  e.granEjercito = lideres[0];
  if (antes !== null) tope(e, e.granEjercito, 'arrebato', 1);
  anotar(e, e.granEjercito, `${e.jugadores[e.granEjercito].nombre} tiene el Mayor Ejército (+2 puntos).`);
}

// Puntos en puertos de un jugador: por cada puerto distinto que ocupa, 1 si tiene un pueblo y 2 si tiene una ciudad.
export function puntosPuerto(e, pid) {
  let s = 0;
  for (const p of e.puertos) {
    const niveles = [p.a, p.b].map(v => e.vertices[v].edificio).filter(ed => ed && ed.dueno === pid).map(ed => ed.nivel);
    if (niveles.length) s += Math.max(...niveles);
  }
  return s;
}

// Mayor Puerto: quien más puntos en puertos tiene, desde PUERTO_MIN. En empate lo conserva quien ya lo tenía.
function actualizarPuerto(e) {
  if (!logroActivo(e, 'puerto')) return;
  const n = e.jugadores.map(p => puntosPuerto(e, p.id));
  const max = Math.max(...n);
  const antes = e.granPuerto ?? null;
  if (max < PUERTO_MIN || (antes !== null && n[antes] === max)) return;
  const lideres = n.map((x, i) => (x === max ? i : -1)).filter(i => i >= 0);
  if (lideres.length !== 1) return;
  e.granPuerto = lideres[0];
  if (antes !== null) tope(e, e.granPuerto, 'arrebato', 1);
  anotar(e, e.granPuerto, `${e.jugadores[e.granPuerto].nombre} tiene el Mayor Puerto (+2 puntos).`);
}

// Con ocultos = false no cuenta los monumentos, que los rivales no ven.
export function puntos(e, pid, ocultos = true) {
  let s = 0;
  for (const v of e.vertices) if (v.edificio && v.edificio.dueno === pid) s += PUNTOS_NIVEL[v.edificio.nivel];
  if (e.granRuta === pid) s += 2;
  if (e.granEjercito === pid) s += 2;
  if (e.granPuerto === pid) s += 2;
  if (ocultos) s += e.jugadores[pid].cartas.filter(c => c.tipo === 'monumento').length;
  return s;
}

// causa: la jugada que se acaba de hacer. Queda en e.final para mostrar la victoria en todas las pantallas.
function verificarFin(e, causa) {
  const duenos = { ruta: e.granRuta, ejercito: e.granEjercito, puerto: e.granPuerto ?? null };
  const nuevo = Object.keys(duenos).find(k => duenos[k] === e.actual && (e.duenosAntes || {})[k] !== e.actual);
  e.duenosAntes = duenos;
  verPuntos(e);
  if (e.fase !== 'fin' && puntos(e, e.actual) >= puntosMeta(e)) {
    e.fase = 'fin';
    e.ganador = e.actual;
    e.final = { tipo: null, id: null, carta: null, ...causa, logro: causa.logro || nuevo || null };
    anotar(e, e.actual, `${e.jugadores[e.actual].nombre} alcanza ${puntosMeta(e)} puntos y gana la partida.`);
  }
}

// La historia del mapa (el volcán, el kraken, la tortuga...) tiene cuatro etapas y acompaña a la partida: cada una llega cuando
// quien va primero junta esta parte de los puntos, y nunca antes de dos rondas y media desde la anterior. Va en el estado, así
// todos ven lo mismo y quien se reconecta la encuentra donde estaba.
const PASOS_MAPA = [0.3, 0.4, 0.6, 0.7], RONDAS_MAPA = 2.5;
function avanzarMapa(e) {
  const m = e.mapa || (e.mapa = { etapa: 0, turno: e.turno });
  if (m.etapa >= PASOS_MAPA.length || e.turno - m.turno < RONDAS_MAPA * e.jugadores.length) return;
  const lider = Math.max(...e.jugadores.map(p => puntos(e, p.id, false)));
  if (lider >= Math.ceil(PASOS_MAPA[m.etapa] * puntosMeta(e))) { m.etapa++; m.turno = e.turno; }
}

export function terminarTurno(e) {
  if (e.fase !== 'principal') return false;
  e.actual = (e.actual + 1) % e.jugadores.length;
  e.fase = 'tirar';
  e.turno++;
  e.cartaJugada = false;
  e.caminosGratis = 0;
  e.oferta = null;
  // Quien empieza el turno pudo heredar la ruta porque a otro se la cortaron.
  verificarFin(e, { logro: e.granRuta === e.actual ? 'ruta' : null });
  if (e.fase !== 'fin') avanzarMapa(e);
  return true;
}
