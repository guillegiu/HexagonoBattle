// Conduce la partida: une reglas, bots, escena 3D, sonido, salas e interfaz.
// La partida corre en un solo navegador: el de quien juega solo o el del anfitrión de la sala.
// Los invitados mandan sus acciones al anfitrión y dibujan el estado que él les devuelve.

import { FUTUROS } from './vista/futuros.js';
import { vestirMapa } from './vista/claridad.js';
import { gustos } from './gustos.js';
import { aliviar } from './vista/dibujantes.js';
import '@fontsource-variable/grenze-gotisch';
import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/700.css';
import '@fontsource/alegreya-sans/800.css';
import './estilo.css';
import './portada.css';
import './momentos.css';
import './galardon.css';
import './cuenta.css';
import { HAZANAS, EN_JUEGO, verHazana } from './vista/hazanas.js';
import './guia.css';
import './comercio.css';
import './pantalla.css';
import './costos.css';
import './flotante.css';
import './salas.css';
import './celular.css';
import './libreta.css';
import { crearOnda } from './onda.js';
import { crearCinematica } from './cinematica.js';
import { Mundo } from './vista/mundo.js';
import { crearUI } from './ui.js';
import { crearGuia, crearPista } from './guia.js';
import { sonido, SONIDOS_SKIN } from './sonido.js';
import { conectar } from './red.js';
import { mantenerDespierta } from './despierta.js';
import { partidaBots } from './guardada.js';
import { cuenta } from './cuenta.js';
import * as R from './juego/reglas.js';
import { bautizar, recordar, reacciones } from './juego/genio.js';
import { planoDe } from './juego/plano.js';
import { rearmar } from './partidavieja.js';
import { avisarLogros, hechosFinales, logrosAhora, tope } from './juego/hechos.js';
import { botPreparar, botBarbaros, botActuar, botAcepta, botDescartar, botOferta, botContra } from './juego/bot.js';
import { mezclar } from './juego/tablero.js';
import { skinDe } from './vista/skins.js';
import { TRAMOS } from './vista/victoria.js';
import { enAdmin, pantallaAdmin } from './admin.js';
import { duraTirada } from './vista/dadostema.js';
import { tienePuerto } from './juego/catalogo.js';
import { CIVS, COLORES, CARTAS, TERRENOS, colorDe } from './juego/consts.js';

const TIPOS = ['camino', 'aldea', 'ciudad'];
const NOMBRE = { camino: 'camino', aldea: 'pueblo', ciudad: 'ciudad' };
const SONIDO_DE = { carta: 'jugarCarta', compra: 'carta' };
const espera = ms => new Promise(r => setTimeout(r, ms));

const mundo = new Mundo(document.getElementById('escena'));
// Cada mapa puede tener su propia música de fondo.
mundo.alCambiarMar = id => sonido.musica.mapa(id);
// Un dado especial que saca un 1 despierta con su propio sonido, en todos los navegadores.
mundo.dados.alDespertar = id => sonido.dadoUno(id);
// Cuando el cerco de los bandidos cambia de casilla, suenan los bandidos en todos los navegadores.
mundo.alBandidos = id => { if (id === 'actual') sonido.material('ladron'); };
// La amenaza que tiene grabación suena solo con ella, desde que empieza a moverse. Las demás hacen su ruido hecho por código al mudarse.
mundo.alMudar = (id, fase) => {
  if (!SONIDOS_SKIN.bandidos[id]) sonido.mudanza(id, fase);
  else if (fase === 'sale') sonido.mudarGrabado(id);
};
// Suena una casilla o la amenaza ('bandidos') con la skin que se ve en esta pantalla.
function sonarSkin(grupo) {
  const v = skinDe(mundo.skins, grupo);
  sonido.material(grupo === 'bandidos' ? 'ladron' : TERRENOS[grupo].res || 'desierto', v && (SONIDOS_SKIN[grupo] || {})[v.id]);
}
let seguirJugadas = true;
try { seguirJugadas = localStorage.getItem('imperios-seguir') !== 'no'; } catch { /* sin almacenamiento */ }
let centrarSolo = true, turnoCentrado = '';
try { centrarSolo = localStorage.getItem('imperios-centrar') !== 'no'; } catch { /* sin almacenamiento */ }
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
// Cada navegador hace sonar lo que ve construirse: la aparición de su imperio o, si cae, el golpe.
// En Assets se puede oír la animación con otro sonido, sin cambiar el de las partidas.
const muestraNace = {};
mundo.alNacer = (civ, tipo, dura) => { if (dura) sonido.aparicion(civ, tipo, dura, muestraNace.estado === mundo.estado && muestraNace.tipo === tipo ? muestraNace.sonido : null); else sonido[tipo === 'aldea' ? 'pueblo' : tipo](); };
// En el menú el mar es solo fondo: suena en la partida o si se lo llama desde Assets.
mundo.jugando = () => !!e;
mundo.alCataclismo = (que, pedida) => { onda.suena(); if (e || pedida) (mundo.otroMar && mundo.otroMar.planeta ? sonido.planeta : sonido.secuencia)(que); };
mundo.oceano.alSonar = que => { onda.suena(); const v = mundo.oceano.visita; if (e || (v && v.pedida)) sonido.kraken(que, { calmo: 'bajo', hoy: 'hoy' }[mundo.oceano.modo]); };
// Los colores y las marcas del mapa: en la partida, los que eligió cada uno; en Assets, los que se están comparando.
let comparando = null, islaPartida = null;
const duenio = i => { const p = e.jugadores[i]; return { nombre: p.id === YO ? 'Vos' : p.esBot && !p.genio ? `Bot ${e.jugadores.filter(x => x.esBot).indexOf(p) + 1}` : p.nombre, lazo: p.id === YO ? 'yo' : !p.esBot && ui.esAmigo(usuarioDe(i)) ? 'amigo' : 'otro' }; };
mundo.alVestir = () => {
  const viva = e && mundo.terrenos === islaPartida && e.fase !== 'fin' && !mundo.muestra && !mundo.conquista.activa;
  vestirMapa(mundo, comparando && mundo.estado === islaClara && !mundo.muestra ? comparando : viva ? { terreno: gustos.terreno, marcas: gustos.marcas, nombres: gustos.nombres === 'si', quien: duenio } : null);
};
// La ruta más larga recorriéndose en el mapa. Si trae el logro, el nombre y la cantidad salen en la carta.
mundo.alRuta = (p, n, entrega) => {
  sonido.rutaArranca(p.civ, n);
  if (e && !entrega) ui.cartel(`<span class="pj" style="--c:${colorDe(p)}">${p.id === YO ? 'Tu ruta' : `Ruta de ${ui.quien(p)}`}</span> <b class="oro">${n} caminos seguidos</b>`, 3600);
};
mundo.alVueloRuta = p => sonido.rutaVuela(p.civ);
mundo.alPasoRuta = (i, de) => sonido.pasoRuta(i, de);
let e = null;
let YO = 0;
let modo = null;
let tiro = 0;
let partida = 0;
let ocupado = false;
let finSonado = false;
let roboVisto = 0;
let descarteVisto = 0, cartaVista = 0, pistaDada = false;
// Mientras dura la secuencia de victoria no se muestra la tarjeta final.
let cine = false;
let mapaRecien = true; // el tablero se acaba de armar: la historia del mapa sigue donde estaba, sin repetirse
let vistoRuta = null, vistoEjercito = null, vistoPuerto = null, cambioVisto = 0, cosechaVista = 0, compraVista = 0, ofertaVista = 0, logroVisto = 0;
const anunciados = new Set(), contados = new Set(); // logros de cuenta de esta partida: ya mostrados acá, ya contados a la mesa
// Reloj de turno: solo corre en salas con más de una persona. Lo lleva el anfitrión.
const T_TURNO = 90000, T_PREP = 60000, T_CORTO = 20000;
// entero: cuándo vence el turno completo. fuera: si a quien le toca no está. corrido: el turno en que ya se tiró por quien no está.
const reloj = { clave: null, fin: null, entero: 0, fuera: null, corrido: null };
// El descarte por un 7 tiene su propio reloj: corre a la par del turno de quien tiró.
const relojDesc = { turno: null, fin: null };
let finDescLocal = null;
// Quiénes figuraban desconectados en lo último que se dibujó; null: todavía no se dibujó nada.
let ausentes = null;
const conectado = p => !p.esBot && !p.ausente;
let finLocal = null, venciendo = false;
// Lo que está abierto en la ficha de la derecha: { clase, id } o null.
let visto = null;

// Sala: rol 'solo' (contra bots), 'anfitrion', 'invitado' o 'mira' (la partida de un amigo, sin jugar).
// Quien mira no ocupa un lugar: es el -1, un asiento de nadie que se agrega a cada estado sin entrar en la lista de jugadores.
let mirando = null; // { usuario, amigo, lugar, admin }
function sentarAlQueMira(d) {
  const p = d.jugadores[mirando.lugar] || d.jugadores[0];
  // El mapa se ve con el aspecto de quien administra la sala.
  const admin = d.jugadores[mirando.admin] || p;
  d.jugadores[-1] = { ...p, skins: admin.skins, id: -1, nombre: 'Quien mira', esBot: false, ausente: undefined, res: Object.fromEntries(Object.keys(p.res).map(k => [k, 0])), cartas: [], usadas: {}, jugadas: 0, exploradores: 0 };
}
const recibe = () => rol === 'invitado' || rol === 'mira';
let rol = 'solo';
let red = null;
let sala = null;
let reintento = 0, intentos = 0;
let miAsiento = null;
let pidDe = new Map();
// Lugar en una sala: con su llave se vuelve a entrar si se corta la conexión o se recarga la página.
// Si la partida todavía no empezó, el de esta pestaña se retoma solo. Con la partida en juego se queda en el inicio y se le pregunta.
const LUGAR = 'imperios-lugar';
let lugar = null, cortado = false, dejando = false;
// Rastro de que esta pestaña estaba jugando: si el celular la recarga por su cuenta, se vuelve a entrar sola.
const JUGABA = 'imperios-jugaba';
const jugabaRecien = () => { try { return Date.now() - (Number(sessionStorage.getItem(JUGABA)) || 0) < 15 * 60000; } catch { return false; } };
function anotarLugar(l) {
  lugar = l;
  for (const donde of ['sessionStorage', 'localStorage']) try { if (l) window[donde].setItem(LUGAR, JSON.stringify(l)); else window[donde].removeItem(LUGAR); } catch { /* sin almacenamiento */ }
}
function leerLugar(donde) {
  try { const l = JSON.parse(window[donde].getItem(LUGAR) || 'null'); return l && l.codigo && l.llave && Date.now() - l.cuando < 6 * 3600e3 ? l : null; } catch { return null; }
}
let nPedido = 0;
const pendientes = new Map();

const ui = crearUI({
  guia: civ => { mundo.girarSolo(false); guia.abrir(civ); },
  // l: el lugar que el servidor guardó, cuando este navegador no lo tiene.
  volver: l => {
    if (l && l.bots) { retomarBots(); return; }
    if (l) { anotarLugar({ codigo: l.codigo, llave: l.llave, nombre: l.nombre, enJuego: true, cuando: Date.now() }); if (!red) { cortado = true; salas('abrir'); return; } }
    if (red && lugar) red.enviar({ t: 'volver', codigo: lugar.codigo, llave: lugar.llave });
  },
  // Deja el lugar guardado: vuelve un instante solo para avisar que se va.
  dejar: () => { if (red && lugar) { dejando = true; red.enviar({ t: 'volver', codigo: lugar.codigo, llave: lugar.llave }); red.enviar({ t: 'salir' }); } anotarLugar(null); ui.sala({ vuelta: null }); },
  // Deja del todo una partida que quedó a medias: ya no se puede volver a ella.
  abandonar(c) {
    if (c.bots) { partidaBots.borrar(); ui.avisar(); return; }
    anotarLugar(null); ui.sala({ vuelta: null });
    if (!red) salas('abrir');
    if (red) red.enviar({ t: 'abandonar', codigo: c.codigo, llave: c.llave });
  },
  conOtros: () => rol !== 'solo',
  // La partida de un amigo.
  mirar(usuario) { if (e || rol !== 'solo') return; if (!red) salas('abrir'); if (red) red.enviar({ t: 'ver', usuario }); },
  empezar, nueva, assets, muestra, probarDados, inspeccionar, salas,
  tirar: () => pedir({ t: 'tirar' }),
  sorteo: () => pedir({ t: 'sorteo' }),
  modo: cambiarModo,
  terminar: () => { modo = null; sonido.clic(); return pedir({ t: 'terminar' }); },
  banco: (da, recibe) => pedir({ t: 'banco', da, recibe }),
  oferta: (da, recibe) => pedir({ t: 'oferta', da, recibe }),
  gesto: (tipo, r) => pedir({ t: 'gesto', tipo, r }),
  // Quien mira manda una carita; el admin saca a quien mira.
  reaccionar: (cara, skins) => { if (rol === 'mira' && red && !cortado) red.enviar({ t: 'reaccion', cara, skins }); },
  echar: id => { if (rol === 'anfitrion' && red && !cortado) red.enviar({ t: 'echar', id }); },
  responder: si => pedir({ t: 'responder', si }),
  contraoferta: (da, recibe) => pedir({ t: 'contra', da, recibe }),
  armando: () => pedir({ t: 'armando' }),
  cerrarTrato: con => pedir({ t: 'cerrar', con }),
  cancelarOferta: () => pedir({ t: 'cancelar' }),
  centrar: () => mundo.camaraInicial(),
  // En qué punto de la pantalla está cada casilla, para que lo cosechado salga de ahí.
  brotan(ids) {
    return Object.fromEntries(ids.map(id => { const c = mundo.estado.casillas[id], p = mundo.cam.position.clone().set(c.x, 0.35, c.z).project(mundo.cam); return [id, { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }]; }));
  },
  // Marca en el mapa todo lo del jugador de este navegador y lleva la vista ahí.
  pasear: si => mundo.pasear(si),
  comoFue, verVieja,
  // La vista que va a cada jugada y vuelve: se puede apagar desde la tuerca.
  siguiendo: () => seguirJugadas,
  seguir() {
    seguirJugadas = !seguirJugadas;
    mundo.acompana = seguirJugadas && !calmo.matches;
    try { localStorage.setItem('imperios-seguir', seguirJugadas ? 'si' : 'no'); } catch { /* sin almacenamiento */ }
  },
  // La vista que vuelve sola al centro con cada turno.
  centrando: () => centrarSolo,
  centrarSolo() {
    centrarSolo = !centrarSolo;
    mundo.centraSolo = centrarSolo && !calmo.matches;
    try { localStorage.setItem('imperios-centrar', centrarSolo ? 'si' : 'no'); } catch { /* sin almacenamiento */ }
  },
  ubicar: () => { if (!e) return; inspeccionar({ clase: 'jugador', id: YO }); mundo.enfocarJugador(e, YO); },
  fotoCasilla: id => mundo.fotoCasilla(id),
  fotoPuerto: id => mundo.fotoPuerto(id),
  plano: si => mundo.plano(si),
  verRuta: () => { if (e && e.granRuta !== null) mundo.verRuta(e, e.granRuta); },
  mandarBandidos: id => pedir({ t: 'mover', id }),
  victima: v => pedir({ t: 'robar', victima: v }),
  carta: () => pedir({ t: 'carta' }),
  jugar: (tipo, opcion) => pedir({ t: 'jugar', tipo, opcion }).then(ok => { if (ok) { modo = tipo === 'carreteras' ? 'camino' : null; pintar(); } }),
  descartar: sel => pedir({ t: 'descartar', sel }),
  refrescar: () => { if (!e) return; if (recibe()) pintar(); else refrescar(); },
});
// Lo que pasa en el mapa fuera de la vista se avisa con unas ondas en el borde de la pantalla.
const onda = crearOnda(document.getElementById('ui'), mundo);
mundo.alCuadro = () => onda.cuadro();
// El navegador no deja volver a dibujar el mapa ni insistiendo: se dice y se ofrece recargar.
mundo.alPerder = si => {
  const hay = document.getElementById('sindibujo'); if (!si) { if (hay) hay.remove(); return; } if (hay) return;
  const d = document.createElement('div'); d.id = 'sindibujo'; d.setAttribute('role', 'alert');
  d.innerHTML = '<b>El teléfono dejó de dibujar el mapa</b><p>Suele ser por falta de memoria. Cerrá otras aplicaciones y recargá el juego.</p><button>Recargar</button>';
  d.querySelector('button').onclick = () => location.reload(); document.body.append(d);
};
const cinematica = crearCinematica(document.getElementById('ui'), mundo, () => sonido.clic());
const raizUI = document.getElementById('ui'), pistaCursor = crearPista(raizUI, mundo.r.domElement);
const guia = crearGuia(raizUI, {
  mundo, sonido, robo: (r, d) => ui.robo(r, d), pantalla: (d, ve) => ui.gira(d, ve),
  alAbrir: d => { mundo.construir(d); mundo.tematico = !calmo.matches; mundo.camaraInicial(); mundo.marcar(d, {}, null); },
  alCerrar: () => { ui.limpiar(); fondo(); }, alTerminar: () => cuenta.hecho('tutorial'),
});
mundo.alMoverVista = como => { pistaCursor.quitar(); guia.vista(como); };
// Tocar en el mapa lo mismo que ya está abierto lo cierra.
mundo.alInspeccionar = sel => (!sel && !visto ? null : inspeccionar(sel && visto && sel.clase === visto.clase && sel.id === visto.id ? null : sel));
// Mientras se elige adónde van los bandidos, el cartel cuenta a quién frena la casilla que se mira.
mundo.alMirarCasilla = (id, tocada) => { if (e) ui.previaBandidos(id, tocada); };
mundo.alMuestra = id => ui.muestraElegida(id);
fondo();
// Número de versión, chico, abajo a la izquierda.
document.body.insertAdjacentHTML('beforeend', `<div id="version" title="Versión">v${__VERSION__}</div>`);
if (enAdmin()) pantallaAdmin();
// Al entrar o salir de la cuenta, el servidor de salas también se entera.
// Sin sesión no hay salas: al cerrarla fuera de una partida, se corta la conexión. Al entrar se retoma el lugar que hubiera quedado.
let conCuenta = !!cuenta.token;
cuenta.empezar(() => {
  if (red) red.enviar({ t: 'soy', token: cuenta.token, confirma: true, siente: true });
  const entra = !conCuenta && !!cuenta.token, sale = conCuenta && !cuenta.token;
  conCuenta = !!cuenta.token;
  if (sale && rol === 'solo') { if (sala && red) red.enviar({ t: 'salir' }); sala = null; if (red) red.cerrar(); }
  ui.cuenta();
  if (entra) retomarLugar();
}, n => ui.premio(n));
retomarLugar();
if (import.meta.env.DEV) window.__juego = { get e() { return e; }, get yo() { return YO; }, get rol() { return rol; }, get ui() { return ui; }, reloj, mundo, R, sonido, avanzar, refrescar, inspeccionar, pedir };

// Tablero de muestra que gira detrás de la pantalla de inicio.
function fondo() {
  const demo = R.crearPartida({ civ: 'egipto', bots: 3, todosBots: true });
  R.sortear(demo);
  while (demo.fase === 'preparacion') botPreparar(demo);
  mundo.construir(demo);
  mundo.girarSolo(true);
  ui.inicio();
}

// Muestrario de piezas para revisar cómo quedaron.
function assets(abrir) {
  // Después de mirar una fase, la vista vuelve a la isla.
  if (!abrir && mundo.miraFase) { mundo.miraFase = false; mundo.camaraInicial(); }
  cortarDemoRuta();
  if (!abrir) return fondo();
  mundo.girarSolo(false);
  mundo.galeria();
}

// Cambia lo que se ve en 3D dentro de Assets.
let islaClara = null;
function muestra(que, v) {
  if (mundo.paseando) mundo.pasear(false);
  mundo.oceano.modo = { krakencalmo: 'calmo', krakenhoy: 'hoy' }[que] || null;
  if (!['claridad', 'krakencalmo', 'krakenhoy'].includes(que)) comparando = null;
  if (que !== 'rutaponer') cortarDemoRuta();
  if (que === 'piezas') mundo.galeria();
  else if (que === 'zona') mundo.verMuestra(v);
  else if (que === 'hex') mundo.galeriaHex(v);
  else if (que === 'dados') mundo.galeriaDados();
  else if (que === 'bloq') mundo.galeriaBloqueos();
  else if (que === 'mudanza') mundo.galeriaMudanza(v);
  else if (que === 'mudar') mundo.mudarA(v);
  else if (que === 'pue') { if (v === 'antes') mundo.galeriaPuertos(); else mundo.galeriaPuertosEpicos(); }
  else if (que === 'puertoisla') probarPuerto(v);
  else if (que === 'cam') mundo.galeriaCaminos(v);
  else if (que === 'via') mundo.galeriaCaminantes(v);
  else if (que === 'cons') mundo.galeriaConstrucciones(v);
  else if (que === 'pieza') mundo.verPieza(v);
  else if (que === 'mar') {
    if (v.nueva) { mundo.girarSolo(false); mundo.construir(partidaPorGanar('egipto').e); mundo.camaraInicial(); }
    const lejos = (mundo.otroMar && mundo.otroMar.vista) || mundo.miraFase;
    mundo.miraFase = false;
    mundo.cambiarMar(v.id === 'actual' ? null : v.id);
    // Hay mares que se entienden de lejos, como la tortuga: la vista se aleja, y vuelve al salir.
    if (mundo.otroMar && mundo.otroMar.vista) mundo.mirarDesde(...mundo.otroMar.vista); else if (lejos) mundo.camaraInicial();
  }
  else if (que === 'claridad') {
    // Siempre la misma isla, para comparar: cambia solo si se pide otra.
    const nueva = v.nueva || !islaClara, armar = nueva || v.rehacer;
    if (nueva) {
      islaClara = partidaPorGanar('egipto').e;
      // Quien mira va siempre de azul: el borde dorado de lo propio no se confunde con su color.
      const [yo, ...J] = islaClara.jugadores, otro = J.find(p => p.color === 'azul');
      if (otro) otro.color = yo.color;
      yo.color = 'azul';
    }
    if (armar) {
      mundo.girarSolo(false);
      mundo.construir(islaClara, v.hex === 'skins' ? { hex: Object.fromEntries(Object.keys(TERRENOS).filter(t => FUTUROS[t] && FUTUROS[t].length).map(t => [t, FUTUROS[t][0].id])) } : null, { grande: true, semilla: 7 });
      mundo.cambiarMar(v.mar === 'actual' ? null : v.mar);
      if (nueva) mundo.camaraInicial();
    }
    // Uno propio, uno de un amigo y dos de los demás, para ver los tres bordes.
    comparando = { terreno: v.terreno, marcas: v.marcas, nombres: v.nombres === 'si', quien: i => ({ nombre: ['Vos', 'Tu amiga', 'Otro', 'Bot 1'][i], lazo: ['yo', 'amigo', 'otro', 'otro'][i] }) };
  }
  else if (que === 'krakencalmo' || que === 'krakenhoy') mundo.oceano.llamar('kraken', mundo.cam, v);
  else if (que === 'fichas') mundo.galeriaFichas();
  else if (que === 'fichaisla') {
    // La misma isla para todas, así se comparan: se arma solo al entrar.
    if (v.nueva) { mundo.girarSolo(false); mundo.construir(partidaPorGanar('egipto').e); }
    mundo.cambiarFichas(v.civ);
    if (v.mirar) { if (v.foco === 'cerca') mundo.mirarPunto({ x: 0, z: 0.4 }, 5); else mundo.camaraInicial(); }
  }
  else if (que === 'pantalla') {
    // Partida de muestra a medio jugar, para ver cómo queda la pantalla: la mano y las cartas de un turno común.
    const d = partidaPorGanar('egipto').e, g = d.jugadores[0];
    mundo.girarSolo(false); mundo.construir(d); mundo.camaraInicial();
    Object.assign(g.res, { madera: 2, arcilla: 1, grano: 3, carne: 0, piedra: 1 });
    d.jugadores.forEach((p, i) => { if (i) { p.cartas = i > 1 ? [] : [{ tipo: 'monumento', turno: 0 }]; for (const r of Object.keys(p.res)) p.res[r] = (i + r.length) % 3; } });
    g.cartas = [{ tipo: Object.keys(CARTAS)[0], turno: 0 }, { tipo: 'monumento', turno: 0 }];
    return Object.assign(d, { turno: 9, dados: [3, 5] });
  }
  else if (que === 'fasemapa') mundo.verFase(v);
  else if (que === 'kraken') mundo.oceano.llamar('kraken', mundo.cam, v);
  else if (que === 'aparicion') probarAparicion(v);
  else if (que === 'ruta') probarRuta(v);
  else if (que === 'rutaponer') ponerUltimoCamino();
  else if (que === 'hazana') probarHazana(v);
  else if (que === 'conquista') probarConquista(v, false);
  else if (que === 'conquistar') probarConquista(v, true);
  // El final de una partida como lo ve quien gana, y después el mapa girando.
  else if (que === 'finpartida') return probarConquista(v, true, '').then(bien => { if (bien) mundo.pasear(true); return bien; });
}

// Muestra de los puertos épicos: un puerto de frente al que le llega un pueblo y, un rato después, la ciudad.
let pruebaPuerto = 0;
async function probarPuerto({ civ, mar, desde = 1 }) {
  const yo = ++pruebaPuerto, d = R.crearPartida({ civ, bots: 3, todosBots: true });
  const sigue = () => yo === pruebaPuerto && mundo.estado === d;
  const p = [...d.puertos].sort((a, b) => (b.nz + Math.abs(b.nx) * 0.35) - (a.nz + Math.abs(a.nx) * 0.35))[0], v = d.vertices[p.a];
  Object.assign(d, { fase: 'principal', actual: 1 });
  if (desde === 2) v.edificio = { dueno: 0, nivel: 1 };
  mundo.girarSolo(false);
  d.jugadores[0].puerto = true;
  mundo.construir(d, null, { grande: true, semilla: 7 });
  mundo.tematico = true;
  mundo.cambiarMar(mar === 'actual' ? null : mar);
  mundo.mirarPunto({ x: p.x + p.nx * 0.75, z: p.z + p.nz * 0.75 + (innerWidth < innerHeight ? -0.3 : 0.12) }, innerWidth < innerHeight ? 5 : 4, { x: p.nx * 0.5 + 0.35, z: 0.9 });
  for (const nivel of desde === 2 ? [2] : [1, 2]) {
    await espera(nivel === desde ? 900 : 6500);
    if (!sigue()) return;
    v.edificio = { dueno: 0, nivel };
    mundo.sincronizar(d, true);
    while (sigue() && mundo.naciendo) await espera(60);
  }
}

// Muestra de las apariciones: una esquina libre en el medio de la isla donde se construye lo elegido.
let pruebaNace = 0;
async function probarAparicion({ civ, tipo, modo, sonido: otro }) {
  const yo = ++pruebaNace, d = R.crearPartida({ civ, bots: 2, todosBots: true });
  // Una esquina con bosque, lejos de la costa y de la amenaza, y un camino que sale hacia el costado.
  const T = v => v.casillas.map(c => d.casillas[c]), dentro = v => v.casillas.length === 3 && v.vecinos.every(n => d.vertices[n].casillas.length === 3);
  const llano = c => c.terreno === 'pradera' || c.terreno === 'barrial' || c.terreno === 'campos';
  // Delante de la esquina no puede haber árboles ni cerros que tapen la vista.
  const bien = v => dentro(v) && T(v).every(c => c.terreno !== 'desierto' && (c.z < v.z - 0.1 || llano(c)));
  const v = d.vertices.find(q => bien(q) && T(q).some(c => c.terreno === 'bosque')) || d.vertices.find(bien) || d.vertices.find(dentro);
  const via = v.aristas.map(i => d.aristas[i]).sort((a, b) => Math.abs(d.vertices[a.a].z - d.vertices[a.b].z) - Math.abs(d.vertices[b.a].z - d.vertices[b.b].z))[0];
  const w = d.vertices[via.a === v.id ? via.b : via.a];
  Object.assign(d, { fase: 'principal', actual: 1 });
  const poner = que => { if (que === 'camino') via.dueno = 0; else v.edificio = { dueno: 0, nivel: que === 'ciudad' ? 2 : 1 }; };
  // Lo que ya tiene que estar para que la jugada sea válida.
  if (tipo === 'camino' || tipo === 'ciudad') poner('aldea');
  if (tipo === 'ciudad') poner('camino');
  mundo.girarSolo(false);
  Object.assign(muestraNace, { estado: d, tipo, sonido: otro });
  mundo.construir(d, null, { grande: true, semilla: 7 });
  mundo.tematico = modo !== 'hoy';
  mundo.mirarPunto(tipo === 'aldea' || tipo === 'ciudad' ? v : { x: (v.x * 2 + w.x) / 3, z: (v.z * 2 + w.z) / 3 }, (tipo === 'camino' ? 2.5 : 3.5) * (innerWidth < innerHeight ? 1.25 : 1));
  for (const que of tipo === 'todo' ? ['aldea', 'camino', 'ciudad'] : [tipo]) {
    await espera(700);
    if (yo !== pruebaNace || mundo.estado !== d) return;
    poner(que);
    mundo.sincronizar(d, true);
    // Se espera a que termine en pantalla: en un equipo lento tarda más que lo previsto.
    if (modo === 'hoy') await espera(1100);
    while (yo === pruebaNace && mundo.estado === d && mundo.naciendo) await espera(60);
  }
}

// Muestra de la ruta más larga: a un camino de sacársela a un rival. Se pone el último, tocando el mapa o desde el panel,
// y pasa lo mismo que en una partida: la carretera se construye, la criatura recorre la ruta y sale el cartel del logro.
let demoRuta = null;
function cortarDemoRuta() { if (demoRuta) { demoRuta = null; ui.limpiar(); } }
function islaDeRuta(civ, largo = 7) {
  const azar = l => l[Math.floor(Math.random() * l.length)];
  for (;;) {
    const d = R.crearPartida({ civ, bots: 3, todosBots: true }), V = d.vertices, tomadas = new Set();
    // Una cadena de n caminos que no se pisa con otra. Los edificios van cada tres esquinas, desde la primera.
    const cadena = (n, desde) => {
      const vs = [desde], as = [];
      while (as.length < n) {
        const v = V[vs.at(-1)], van = v.aristas.map(i => d.aristas[i]).map(a => ({ a, w: a.a === v.id ? a.b : a.a })).filter(({ w }) => !tomadas.has(w) && !vs.includes(w));
        if (!van.length) return null;
        const { a, w } = azar(van); vs.push(w); as.push(a);
      }
      // Que cruce la isla en vez de enroscarse.
      const p = V[vs[0]], q = V[vs[n]];
      return Math.hypot(p.x - q.x, p.z - q.z) > n * 0.55 ? { vs, as } : null;
    };
    const poblar = (c, pid, cuantos) => {
      c.as.slice(0, cuantos).forEach(a => { a.dueno = pid; });
      c.vs.forEach((id, i) => { if (i % 3 === 0 && i < cuantos && !V[id].vecinos.some(n => V[n].edificio)) V[id].edificio = { dueno: pid, nivel: i ? 1 : 2 }; });
      c.vs.forEach(id => tomadas.add(id));
    };
    let mia = null, suya = null;
    for (let i = 0; i < 80 && !mia; i++) { const c = cadena(largo, azar(V).id), z = c && V[c.vs[largo]].z; if (c && z > -1.6 && z < 1.2 && c.vs.every(v => V[v].z > -2.4) && V[c.vs[largo]].casillas.length === 3) mia = c; }
    if (!mia) continue;
    mia.vs.forEach(id => tomadas.add(id));
    for (let i = 0; i < 80 && !suya; i++) suya = tomadas.size && cadena(largo - 1, azar(V.filter(v => !tomadas.has(v.id))).id);
    if (!suya) continue;
    poblar(mia, 0, largo - 1); poblar(suya, 1, largo - 1);
    // Los otros dos, con un pueblo y un par de caminos cada uno.
    for (const pid of [2, 3]) {
      const libres = V.filter(v => !tomadas.has(v.id) && !v.vecinos.some(n => V[n].edificio));
      const c = libres.length && cadena(1, azar(libres).id);
      if (c) poblar(c, pid, 1);
    }
    Object.assign(d, { fase: 'principal', actual: 0, granRuta: 1 });
    d.jugadores[0].res = Object.fromEntries(Object.keys(d.jugadores[0].res).map(r => [r, 9]));
    const id = mia.as[largo - 1].id;
    if (R.sitios(d, 0, 'camino').includes(id) && R.rutaMasLarga(d, 0) === largo - 1 && R.rutaMasLarga(d, 1) === largo - 1) return { d, id };
  }
}
function probarRuta(civ) {
  demoRuta = { civ, puesto: false, ...islaDeRuta(civ) };
  mundo.girarSolo(false);
  mundo.construir(demoRuta.d);
  ui.entibiar(demoRuta.d);
  mundo.tematico = !calmo.matches;
  mundo.camaraInicial();
  mundo.marcar(demoRuta.d, { aristas: [demoRuta.id] }, ponerUltimoCamino);
  mundo.latirMarcas();
}
async function ponerUltimoCamino() {
  if (!demoRuta) return;
  // Si ya estaba puesto, se arma otra isla y se lo pone de nuevo.
  if (demoRuta.puesto) {
    const { civ } = demoRuta;
    cortarDemoRuta();
    probarRuta(civ);
    const mia = demoRuta;
    await espera(900);
    if (demoRuta !== mia || mia.puesto) return;
  }
  const { d, id } = demoRuta, antes = d.granRuta;
  demoRuta.puesto = true;
  ui.despejarMuestra();
  R.construir(d, 0, 'camino', id);
  mundo.marcar(d, {}, null);
  mundo.sincronizar(d, true);
  const mia = demoRuta, demora = mundo.verRuta(d, d.granRuta, 0, true);
  ui.logro('ruta', d.jugadores[d.granRuta], d.jugadores[antes], demora, d);
  await espera(demora + 4300);
  if (demoRuta === mia) ui.despejarMuestra(false);
}

// Escena del Mayor Ejército o del Mayor Puerto en el mapa. Devuelve en cuántos milisegundos sale la carta.
function escenaLogro(d, id, pid, antes, espera, entrega) {
  const p = d.jugadores[pid];
  // El Mayor Puerto se gana construyendo: la vista va a esa construcción, después se centra y recién ahí llega la escena.
  if (HAZANAS[id].clave === 'puerto') espera = mundo.acompanarLogro(HAZANAS[id].dura, espera) || espera;
  return verHazana(mundo, d, id, { pid, color: colorDe(p), antes, colorAntes: antes === null ? undefined : colorDe(d.jugadores[antes]), espera, entrega, suena: (que, n) => sonido.hazana(que, n, p.civ) });
}

// Muestra de esas escenas: se arma una isla, se ve la escena y queda la carta. v: 'escena' o 'escena:imperio'.
function islaDePuertos(civ) {
  const d = R.crearPartida({ civ, bots: 3, todosBots: true }), libre = v => !v.edificio && !v.vecinos.some(n => d.vertices[n].edificio);
  d.puertos.forEach((p, i) => { const v = [p.a, p.b].map(x => d.vertices[x]).find(libre); if (v && i % 2 === 0) v.edificio = { dueno: i < 7 ? 0 : 1, nivel: i % 4 ? 1 : 2 }; });
  Object.assign(d, { fase: 'principal', actual: 0 });
  return d;
}
async function probarHazana(v) {
  const [id, civ] = v.split(':'), H = { ...HAZANAS[id], ...(civ ? { civ, rival: civ === 'egipto' ? 'roma' : 'egipto' } : {}) }, mia = demoRuta = { hazana: id }, d = H.clave === 'puerto' ? islaDePuertos(H.civ) : islaDeRuta(H.civ).d;
  Object.assign(d.jugadores[1], { civ: H.rival, nombre: CIVS[H.rival].nombre });
  d.jugadores.slice(2).forEach((p, i) => { p.civ = Object.keys(CIVS).filter(c => c !== H.civ && c !== H.rival)[i]; });
  d.jugadores.forEach(p => { p.color = undefined; });
  Object.assign(d.jugadores[0], { exploradores: 4 }); d.jugadores[1].exploradores = 3;
  // El Mayor Puerto arranca con la construcción que lo consigue, como en las partidas.
  const ultima = H.clave === 'puerto' ? d.vertices.find(x => x.edificio && x.edificio.dueno === 0 && x.edificio.nivel === 1) : null, pieza = ultima && ultima.edificio;
  if (ultima) ultima.edificio = null;
  mundo.girarSolo(false);
  mundo.construir(d);
  ui.entibiar(d);
  mundo.tematico = !calmo.matches;
  mundo.camaraInicial();
  ui.despejarMuestra();
  if (ultima) {
    await espera(700);
    if (demoRuta !== mia) return;
    mundo.acompana = !calmo.matches;
    ultima.edificio = pieza;
    mundo.sincronizar(d, true);
  }
  const demora = escenaLogro(d, id, 0, 1, 900, true);
  ui.logro(H.clave, d.jugadores[0], d.jugadores[1], demora, d);
  await espera(demora + 4300);
  if (demoRuta === mia) ui.despejarMuestra(false);
}

// Muestra de la conquista: una partida a punto de terminar en la que gana el imperio elegido y conquista la isla.
// Con ver en false solo muestra cómo estaba la isla antes.
let prueba = 0;
async function probarConquista(civ, ver, lema = 'Conquistó la isla') {
  const yo = ++prueba, d = partidaPorGanar(civ);
  mundo.girarSolo(false);
  mundo.victoria.cortar();
  mundo.construir(d.e);
  mundo.tematico = !calmo.matches;
  mundo.camaraInicial();
  if (!ver) return;
  const g = d.e.jugadores[0];
  R.construir(d.e, 0, 'ciudad', d.ultima);
  mundo.sincronizar(d.e, true, d.e.final);
  const saltar = ui.victoria(d.e, lema), foco = mundo.focoFinal(d.e);
  const total = previa() * 1000 + TRAMOS.conquista * 1000;
  const como = await Promise.race([mundo.victoria.lanzar({
    x: foco.x, z: foco.z, color: colorDe(g), conquista: civ,
    alImpacto: () => { if (yo !== prueba) return; sonido.golpeFinal(); sonido.victoria(civ, !lema); ui.victoriaGolpe(); },
    alFuego: () => sonido.fuego(), alLoseta: () => sonido.loseta(),
  }), saltar.then(() => 'salto'), espera(total * 1.7)]);
  if (yo !== prueba) return;
  mundo.victoria.cortar();
  // Si se saltea, la cámara quedó encima de la ciudad: se vuelve a ver la isla entera.
  if (como === 'salto') mundo.camaraInicial();
  ui.victoria(null);
  return true;
}

// Tensión antes del golpe final. Si la pieza aparece con su animación, el suspenso termina ahí para dejar oír su sonido.
// Devuelve cuántos segundos faltan para el golpe.
function previa() {
  const seg = TRAMOS.acerca + mundo.victoria.espera();
  sonido.suspenso(mundo.duraReserva() ? TRAMOS.acerca + 0.4 : seg);
  return seg;
}

// Tablero avanzado de muestra: cuatro imperios con piezas repartidas, y el elegido a una ciudad de ganar.
function partidaPorGanar(civ) {
  const d = R.crearPartida({ civ, bots: 3, todosBots: true });
  R.sortear(d);
  while (d.fase === 'preparacion') botPreparar(d);
  const azar = l => l[Math.floor(Math.random() * l.length)];
  for (let v = 0; v < 6; v++) for (const p of d.jugadores) {
    const c = R.sitiosCamino(d, p.id);
    if (c.length) d.aristas[azar(c)].dueno = p.id;
    const s = R.sitiosAldea(d, p.id);
    if (s.length && R.cuenta(d, p.id, 1) < 4) d.vertices[azar(s)].edificio = { dueno: p.id, nivel: 1 };
  }
  // Siempre queda al menos un pueblo sin ascender: es el que da la victoria.
  for (const p of d.jugadores) {
    const suyos = d.vertices.filter(v => v.edificio && v.edificio.dueno === p.id);
    suyos.slice(0, Math.min(p.id ? 1 : 2, suyos.length - 1)).forEach(v => { v.edificio.nivel = 2; });
  }
  const g = d.jugadores[0], ultima = d.vertices.find(v => v.edificio && v.edificio.dueno === 0 && v.edificio.nivel === 1).id;
  Object.assign(d, { fase: 'principal', actual: 0 });
  // Lo que le falte para quedar a un punto lo ponen monumentos.
  g.res = Object.fromEntries(Object.keys(g.res).map(r => [r, 9]));
  while (R.puntos(d, 0) < R.puntosMeta(d) - 1) g.cartas.push({ tipo: 'monumento', turno: 0 });
  return { e: d, ultima };
}

function probarDados(tema) {
  sonido.dados();
  // En la muestra de un tema siempre sale un 1, que es la cara con figura.
  const al = () => 1 + Math.floor(Math.random() * 6);
  mundo.tirarDados(tema ? [1, al()] : [al(), al()], tema);
}

function reiniciar() {
  cortarDemoRuta();
  mapaRecien = true;
  partida++;
  sentido = null; callados = {};
  visto = null;
  modo = null;
  ocupado = false;
  finSonado = false;
  cine = false;
  mundo.victoria.cortar();
  ui.victoria(null);
  ui.limpiar();
  ui.mirones([]);
  pistaCursor.quitar();
  pistaDada = false;
  roboVisto = 0;
  descarteVisto = 0; cartaVista = 0;
  vistoRuta = null; vistoEjercito = null; vistoPuerto = null; cambioVisto = 0; cosechaVista = 0; compraVista = 0; ofertaVista = 0; logroVisto = 0; anunciados.clear(); contados.clear();
  reloj.clave = null; reloj.fin = null; reloj.corrido = null; relojDesc.turno = null; relojDesc.fin = null; finDescLocal = null; finLocal = null; ausentes = null;
  pendientes.clear();
}

function empezar(civ, bots, opciones = null, color = null, skins = null, skinsBots = null) {
  reiniciar();
  rol = 'solo';
  YO = 0;
  e = R.crearPartida({ humanos: [{ civ, nombre: 'Vos', color, skins, puerto: tienePuerto(civ, cuenta.tiene) }], bots, opciones, skinsBots });
  claveBots = cuenta.clave();
  mundo.girarSolo(false);
  armarMapa();
  arrancar();
}
// Contra bots: lo jugado queda en este equipo y se sigue desde ahí.
let claveBots = null;
function guardarBots() {
  if (rol !== 'solo' || !e || !cuenta.yo) return;
  if (e.fase === 'fin') partidaBots.borrar(); else partidaBots.guardar(cuenta.yo.usuario, claveBots, e, Math.round((Date.now() - comienzo) / 1000));
}
function retomarBots() {
  const g = cuenta.yo && partidaBots.leer(cuenta.yo.usuario);
  if (!g) { ui.avisar(); return; }
  try {
    reiniciar();
    rol = 'solo'; YO = 0; claveBots = g.clave;
    mundo.girarSolo(false); ui.enJuego();
    e = g.e; e.rng = Math.random; bautizar(e.jugadores);
    armarMapa(); darPorVisto();
    comienzo = Date.now() - g.segundos * 1000;
    if (e.oferta && e.jugadores[e.oferta.de].esBot) e.oferta = null;
    if (e.fase === 'sorteo') { refrescar(); botsSortean(); }
    else { botsDescartan(); avanzar(); }
  } catch (err) { console.error(err); partidaBots.borrar(); nueva(); location.reload(); }
}

// El tablero se arma con los skins del jugador de este navegador: los de los demás se ven solo en su ficha.
// La cámara viene paseando por el fondo del menú: al empezar se centra, como con el botón Centrar.
let historiaVista = null;
function ponerMapa() {
  mundo.oceano.empezar(); mundo.construir(e, e.jugadores[YO].skins); islaPartida = mundo.terrenos;
  const mar = skinDe(mundo.skins, 'mar'), ficha = skinDe(e.jugadores[YO].skins, 'ficha');
  if (mar) mundo.cambiarMar(mar.id);
  if (ficha) mundo.cambiarFichas(ficha.id);
  mundo.camaraInicial();
}
// El cuadro con lo que construyó cada uno tapa una parte: la isla se corre al lugar que queda libre.
function hacerLugar() {
  const c = document.querySelector('.asifin'); if (!c) return;
  const r = c.getBoundingClientRect(), abajo = r.width > innerWidth * 0.6;
  mundo.centrarEn(abajo ? 0.5 : (r.right / innerWidth + 1) / 2, abajo ? r.top / innerHeight / 2 + 0.02 : 0.5);
}
// Terminada la partida: el tablero como quedó en la última jugada, o la isla conquistada otra vez.
function comoFue(si) {
  if (!e || e.fase !== 'fin') return;
  mundo.pasear(false);
  mapaRecien = true;
  ponerMapa();
  if (!si) {
    const g = e.jugadores[e.ganador], foco = mundo.focoFinal(e);
    mundo.victoria.lanzar({ x: foco.x, z: foco.z, color: colorDe(g), conquista: g.civ, alImpacto() {}, alFuego() {}, alLoseta() {} });
    mundo.victoria.cortar();
    mundo.pasear(true);
  }
  pintar();
  if (si) hacerLugar();
}
// Una partida del historial, en su último momento. d: lo que guardó el servidor.
function verVieja(d) {
  if (e || rol !== 'solo' || sala) return;
  const vieja = rearmar(d);
  reiniciar();
  YO = d.yo;
  mundo.girarSolo(false);
  ui.enJuego();
  e = vieja;
  finSonado = true;
  ponerMapa(); darPorVisto();
  ui.verVieja();
  pintar();
  hacerLugar();
}
function armarMapa() { historiaVista = null; ui.traerAmigos(); comienzo = Date.now(); sonido.inicio(); avisados.clear(); ponerMapa(); mundo.tematico = !calmo.matches; mundo.acompana = seguirJugadas && !calmo.matches; mundo.centraSolo = centrarSolo && !calmo.matches;
  // Solo al arrancar: quien vuelve a una partida empezada encuentra el mapa armado. Lo pesado espera a que termine de formarse.
  const forma = e.fase === 'sorteo' && !e.sorteo.tiros.some(Boolean) && !calmo.matches && !document.hidden, id = partida;
  ui.formando(forma ? mundo.formar(e, () => sonido.loseta()) : null, forma ? Promise.all([mundo.alistar(), import('./vista/tesoros.js').then(m => m.calentar()).catch(() => {})]) : null);
  setTimeout(() => { if (!e || id !== partida) return; aliviar('tesoros'); mundo.prepararDados(e.jugadores.map(p => skinDe(p.skins, 'dado')).filter(Boolean).map(d => d.id)); ui.entibiar(e); }, forma ? 3200 : 1200);
}

function nueva() {
  reiniciar();
  e = null;
  // Dejar de mirar no toca el lugar que uno tenga guardado en otra partida.
  if (rol === 'mira') { if (red) red.enviar({ t: 'salir' }); else clearTimeout(reintento); mirando = null; rol = 'solo'; YO = 0; ui.mirando(null); }
  const dejo = rol !== 'solo', deBots = !dejo && !!cuenta.yo && !!partidaBots.leer(cuenta.yo.usuario);
  if (dejo && red) red.enviar({ t: 'salir' });
  if (dejo) { anotarLugar(null); if (cortado) { clearTimeout(reintento); if (red) red.cerrar(); } }
  cortado = false;
  ui.conexion(null);
  rol = 'solo';
  sala = null;
  fondo();
  if (dejo || deBots) ui.dejo(); else if (cuenta.yo) ui.avisar();
}

// ---- Salas.

let publicando = 0;
const reintentar = ms => { clearTimeout(reintento); reintento = setTimeout(() => salas('abrir'), ms); };
// Al volver a la página o recuperar internet no se espera al próximo intento.
const yaVolvio = () => { if (!document.hidden && !red && reintento) { intentos = Math.min(intentos, 1); salas('abrir'); } };
addEventListener('online', yaVolvio); addEventListener('pageshow', yaVolvio);
// Si quien lleva la partida se fue a otra aplicación, el servidor se la pasa a otro para que la mesa no quede congelada.
document.addEventListener('visibilitychange', () => { if (red && rol !== 'solo') red.enviar({ t: 'oculto', si: document.hidden }); yaVolvio(); });
mantenerDespierta(() => !!e && e.fase !== 'fin');
setInterval(() => { try { if (rol !== 'mira' && e && e.fase !== 'fin') { sessionStorage.setItem(JUGABA, Date.now()); if (rol === 'solo' && claveBots) partidaBots.latir(claveBots); } } catch { /* sin almacenamiento */ } }, 3000);
// El cartel de "partida en curso" cuenta unos segundos y entra solo. Tocar "Ahora no" lo cancela.
function volverSolo() {
  let queda = 5, visto = false, vueltas = 0;
  const id = setInterval(() => {
    const b = document.querySelector('[data-ventana=encurso] button[data-a=volversala]');
    if (e || ++vueltas > 20 || (visto && !b)) return clearInterval(id);
    if (!b) return;
    visto = true;
    if (queda <= 0) { clearInterval(id); b.click(); return; }
    b.textContent = `Volver a la partida (${queda--})`;
  }, 1000);
}

function salas(que, dato) {
  if (que === 'abrir') {
    if (!cuenta.token) return;
    clearTimeout(reintento); reintento = 0;
    if (!red) ui.sala({ pausa: false });
    if (!red) red = conectar(recibir, (motivo, codigo) => {
      red = null;
      soltarPedidos();
      // 4001: el mismo lugar se abrió en otra pestaña.
      if (codigo === 4001) { lugar = null; try { sessionStorage.removeItem(LUGAR); } catch { /* sin almacenamiento */ } if (rol !== 'solo') { rol = 'solo'; nueva(); } sala = null; ui.sala({ conectado: false, sala: null, pausa: true }); ui.salaAviso('Seguís jugando en otra pestaña.'); return; }
      if (rol !== 'solo') {
        // Partida terminada: queda el mapa para mirar.
        if (e && e.fase === 'fin' && (!lugar || rol === 'mira')) { if (rol !== 'mira') rol = 'solo'; sala = null; return; }
        cortado = true;
        // 1012: el servidor se reinicia porque se publicó una versión nueva.
        if (codigo === 1012) publicando = Date.now();
        ui.conexion(Date.now() - publicando < 60000 ? 'Estamos actualizando el juego. En unos segundos seguís donde estabas.' : 'Se cortó la conexión. Volviendo a entrar', true);
        // La primera vez, enseguida. Después, cada pocos segundos por media hora: el lugar sigue guardado mientras dure la partida.
        if (intentos++ < 450) reintentar(codigo === 1012 ? 3000 : intentos === 1 ? 250 : Math.min(1000 * intentos, 4000));
        else { nueva(); ui.salaAviso('No se pudo volver a la partida.'); }
        return;
      }
      if (sala) cortado = true;
      sala = null; ui.sala({ pidiendo: null });
      // 4000: el servidor cortó por inactividad. No se reintenta sola, para dejarlo descansar.
      if (codigo === 4000) { ui.sala({ conectado: false, sala: null, pausa: true }); return; }
      ui.sala({ conectado: false, sala: null, falla: `${motivo}, intento ${intentos + 1}` });
      // En el celular la conexión se cae seguido (cambio de red, pantalla apagada): se vuelve a intentar sola.
      if (intentos++ < 20) reintentar(intentos === 1 ? 400 : Math.min(1000 * intentos, 5000));
    });
    if (cuenta.token) red.enviar({ t: 'soy', token: cuenta.token, confirma: true, siente: true });
    if (rol === 'mira') red.enviar({ t: 'ver', usuario: mirando.usuario });
    else if (cortado && lugar) red.enviar({ t: 'volver', codigo: lugar.codigo, llave: lugar.llave });
    else {
      red.enviar({ t: 'listar' });
      if (ui.invitacion) red.enviar({ t: 'mirar', codigo: ui.invitacion });
      if (lugar && !sala) red.enviar({ t: 'mirar', codigo: lugar.codigo });
    }
    return;
  }
  // Sin sala, la lista de salas abiertas vuelve a ponerse al día.
  if (que === 'salir') { anotarLugar(null); sala = null; }
  if (!red) return;
  // Retira el pedido para entrar a una sala, sin perder el lugar guardado en otra.
  if (que === 'retirar') { red.enviar({ t: 'salir' }); ui.sala({ pidiendo: null }); return; }
  if (que === 'crear') red.enviar({ t: 'crear', nombre: dato.sala, jugador: dato.jugador, civ: dato.civ, color: dato.color, op: dato.op, skins: dato.skins, impone: dato.impone, privada: dato.privada, aprobar: dato.aprobar });
  else if (que === 'unirse') red.enviar({ t: 'unirse', codigo: dato.codigo, jugador: dato.jugador, civ: dato.civ, color: dato.color, skins: dato.skins });
  else red.enviar({ t: que, ...dato });
}

function recibir(m) {
  intentos = 0;
  if (m.t === 'salas') { if (!sala) ui.sala({ conectado: true, salas: m.salas, direcciones: m.direcciones, sala: null }); }
  else if (m.t === 'sala') {
    if (dejando) return;
    sala = m.sala; miAsiento = m.tu; cortado = cortado && m.sala.enJuego;
    if (!(e && e.fase === 'fin')) anotarLugar({ codigo: m.sala.codigo, llave: m.llave, nombre: m.sala.nombre, enJuego: m.sala.enJuego, cuando: Date.now() });
    if (!e && !m.sala.enJuego) ui.sala({ conectado: true, sala: m.sala, tu: m.tu, direcciones: m.direcciones, vuelta: null, pidiendo: null });
  }
  else if (m.t === 'pidiendo') ui.sala({ pidiendo: { codigo: m.codigo, nombre: m.nombre } });
  else if (m.t === 'negado') { ui.sala({ pidiendo: null }); ui.salaAviso(m.texto); red.enviar({ t: 'listar' }); }
  else if (m.t === 'fuera') { sala = null; anotarLugar(null); ui.sala({ sala: null, vuelta: null }); ui.salaAviso(m.texto); red.enviar({ t: 'listar' }); }
  else if (m.t === 'cambio') ui.salaCambio(m);
  else if (m.t === 'noempieza') ui.salaAviso(m.texto);
  else if (m.t === 'aviso') ui.avisar();
  else if (m.t === 'mirada') {
    if (lugar && m.codigo === lugar.codigo && !sala) { if (m.sala) ui.sala({ vuelta: { ...lugar, enJuego: m.sala.enJuego } }); else { anotarLugar(null); ui.sala({ vuelta: null }); } }
    ui.sala({ mirada: m });
  }
  else if (m.t === 'mirando') empezarAMirar(m);
  else if (m.t === 'nover') {
    // Si la partida ya había terminado, queda el mapa para mirar.
    if (rol === 'mira' && e && e.fase === 'fin' && !m.echado) return;
    if (rol === 'mira') ui.dejarDeMirar();
    ui.nota(m.texto);
    red.enviar({ t: 'listar' });
  }
  else if (m.t === 'mirones') { if (rol !== 'solo') ui.mirones(m.lista, m.manda); }
  else if (m.t === 'reaccion') { if (e) ui.reaccion(m); }
  else if (m.t === 'miran') { if (e) ui.cartel(`<b class="oro">${m.nombre}</b> está mirando la partida`, 4200); }
  else if (m.t === 'novuelve') {
    const jugaba = rol !== 'solo' || (lugar && lugar.enJuego), dejo = dejando;
    dejando = false; cortado = false; anotarLugar(null); ui.sala({ vuelta: null });
    if (rol !== 'solo') { rol = 'solo'; nueva(); }
    if (!dejo) ui.salaAviso(jugaba ? 'Esa partida ya terminó o se cerró.' : 'La sala ya no está abierta.');
    ui.avisar();
    red.enviar({ t: 'listar' });
  }
  else if (m.t === 'volviste') volviste(m);
  else if (m.t === 'mando') tomarMando(m);
  else if (m.t === 'espera') { soltarPedidos(); esperando = true; ui.conexion(m.falta > 0 ? `Se cortó la conexión de <b>${m.nombre}</b>.` : `<b>${m.nombre}</b> dejó la partida. En un momento sigue.`, true, m.falta > 0 ? Date.now() + m.falta : 0); }
  else if (m.t === 'sigue') { soltarPedidos(); esperando = false; ui.conexion(null); }
  else if (m.t === 'volvio') alVolver(m.asiento);
  else if (m.t === 'premio') cuenta.cobrar();
  else if (m.t === 'error') { ui.salaAviso(m.texto); if (m.ocupado) ui.ocupado(); }
  else if (m.t === 'abandonada') ui.avisar();
  else if (m.t === 'dormida') { bosteza = true; ui.conexion('¿Siguen ahí? Hace rato que nadie juega. Tocá la pantalla para seguir.', false, Date.now() + m.falta, true); }
  else if (m.t === 'despierta') { bosteza = false; if (!esperando && !cortado) ui.conexion(null); }
  else if (m.t === 'cerrada') {
    sala = null; dejando = false; anotarLugar(null);
    // Con la partida terminada, cada uno se queda mirando el mapa todo lo que quiera.
    if (e && e.fase === 'fin') rol = 'solo';
    else if (e && rol !== 'solo') {
      rol = 'solo'; ui.salaAviso(m.texto || 'El anfitrión cerró la sala.'); nueva(); }
    red.enviar({ t: 'listar' });
  } else if (m.t === 'iniciar') iniciarSala(m);
  else if (m.t === 'estado') recibirEstado(m.e);
  else if (m.t === 'ev') recibirEvento(m);
  else if (m.t === 'accion') {
    const pid = pidDe.get(m.de);
    const v = pid === undefined ? null : aplicar(pid, m.a);
    Promise.resolve(v).then(valor => red && red.enviar({ t: 'res', para: m.de, id: m.id, v: valor === undefined ? null : valor }));
  } else if (m.t === 'res') {
    const ok = pendientes.get(m.id);
    pendientes.delete(m.id);
    if (ok) ok(m.v);
  } else if (m.t === 'salio') alIrse(m.asiento, m.quiso);
}

// Jugando con otros se le avisa al servidor que hay alguien de este lado, cada medio minuto como mucho: si nadie toca nada, la partida se cierra sola.
let bosteza = false, tocado = 0;
for (const que of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(que, () => {
  if (!red || cortado || !e || e.fase === 'fin' || !['anfitrion', 'invitado'].includes(rol) || (!bosteza && Date.now() - tocado < 30000)) return;
  tocado = Date.now(); bosteza = false; red.enviar({ t: 'activo' });
}, { passive: true, capture: true });

// Al dejar la página se corta enseguida, así los demás no esperan a que el servidor se dé cuenta.
// Cerrar la página con una partida en juego: el navegador pregunta, con su propio cartel.
addEventListener('beforeunload', ev => { if (!['solo', 'mira'].includes(rol) && e && e.fase !== 'fin') ev.preventDefault(); });
addEventListener('pagehide', () => { if (red) red.cerrar(); });

function soltarPedidos() { for (const ok of pendientes.values()) ok(null); pendientes.clear(); }
let esperando = false;

// Al abrir la página: si esta pestaña estaba en una sala que no empezó, vuelve sola.
function retomarLugar() {
  const mio = leerLugar('sessionStorage');
  lugar = mio || leerLugar('localStorage');
  if (!cuenta.token || enAdmin() || ui.invitacion) return;
  if (!lugar && cuenta.yo && partidaBots.leer(cuenta.yo.usuario)) { if (jugabaRecien()) volverSolo(); ui.avisar(); return; }
  if (!lugar) return;
  // Con una partida en curso, el servidor avisa y se pregunta si quiere volver. Se mira otra vez por si todavía no se había enterado del corte.
  if (lugar.enJuego) {
    if (mio && jugabaRecien()) volverSolo();
    for (const ms of [900, 3000]) setTimeout(() => ui.avisar(), ms);
    return;
  }
  if (mio) { cortado = true; ui.irASalas(); }
}

// Marca quiénes están conectados. Solo en el navegador que lleva la partida. fueron: los que se fueron porque quisieron.
function acomodar(asientos, presentes, fueron = []) {
  pidDe = new Map(asientos.map((a, i) => [a, i]));
  asientos.forEach((a, i) => {
    if (i === YO) { delete e.jugadores[i].ausente; return; }
    if (presentes.includes(a)) alVolver(a); else if (!e.jugadores[i].ausente) alIrse(a, fueron.includes(a));
  });
}
// Volvió alguien que se había cortado.
function alVolver(asiento) {
  const pid = asientosDe.indexOf(asiento);
  if (!e || pid < 0 || rol !== 'anfitrion') return;
  pidDe.set(asiento, pid);
  delete e.jugadores[pid].ausente;
  if (!ocupado) refrescar(); else difundir({ t: 'estado', e });
}
let asientosDe = [];
// La cuenta de quien juega en ese lugar, si está en la sala con una.
function usuarioDe(pid) { if (mirando) return pid === mirando.lugar ? mirando.usuario : null; const j = rol !== 'solo' && sala && (sala.jugadores || []).find(x => x.asiento === asientosDe[pid]); return j ? j.usuario : null; }

// Volví a la partida después de un corte o de recargar la página.
function volviste(m) {
  if (dejando) { dejando = false; return; }
  cortado = false; intentos = 0;
  asientosDe = m.asientos;
  const pid = m.asientos.indexOf(miAsiento);
  if (m.manda && e && rol === 'anfitrion') {
    // La partida siguió viva acá: vale lo que hay en este navegador.
    ui.conexion(null);
    if (e.fase === 'fin') { difundir({ t: 'estado', e }); anotarResultado(); return; }
    acomodar(m.asientos, m.presentes, m.fueron);
    reloj.clave = null;
    refrescar();
    return;
  }
  // Quien la llevaba y volvió tarde, o una página recargada, arman todo de nuevo.
  if (!e || rol === 'anfitrion') { reiniciar(); e = null; mundo.girarSolo(false); ui.enJuego(); }
  YO = pid;
  rol = 'invitado';
  esperando = m.falta > 0;
  ui.conexion(esperando ? 'Se cortó la conexión de quien lleva la partida.' : null, true, Date.now() + m.falta);
  if (m.manda) { tomarMando(m); return; }
  if (m.e) recibirEstado(m.e);
}

// Paso a llevar la partida, desde el último estado que se conoció.
function tomarMando(m) {
  if (!m.e) { rol = 'solo'; nueva(); return; }
  soltarPedidos();
  if (e !== m.e) recibirEstado(m.e);
  e.rng = Math.random;
  rol = 'anfitrion';
  asientosDe = m.asientos;
  esperando = false; ocupado = false; finLocal = null; reloj.clave = null;
  ui.conexion(null);
  if (e.fase === 'fin') return;
  if (e.oferta && !conectado(e.jugadores[e.oferta.de])) e.oferta = null;
  acomodar(m.asientos, m.presentes, m.fueron);
  if (e.fase === 'sorteo') { refrescar(); botsSortean(); }
  else { botsDescartan(); avanzar(); }
}

// Entro a mirar la partida de un amigo, o vuelvo después de un corte.
function empezarAMirar(m) {
  if (rol !== 'mira') { if (e) return; reiniciar(); mundo.girarSolo(false); ui.enJuego(); }
  mirando = { usuario: m.usuario, amigo: m.amigo, lugar: Math.max(0, m.lugar), admin: m.admin };
  rol = 'mira'; YO = -1; cortado = false; esperando = false;
  ui.conexion(null); ui.mirando(m.amigo);
  recibirEstado(m.e);
}

function iniciarSala(m) {
  reiniciar();
  asientosDe = m.asientos; esperando = false;
  if (lugar) anotarLugar({ ...lugar, enJuego: true, cuando: Date.now() });
  YO = m.asientos.indexOf(miAsiento);
  pidDe = new Map(m.asientos.map((a, i) => [a, i]));
  mundo.girarSolo(false);
  ui.enJuego();
  if (sala && sala.anfitrion === miAsiento) {
    rol = 'anfitrion';
    e = R.crearPartida({ humanos: m.humanos, bots: m.bots, opciones: m.op, skinsBots: ui.skinsBots() });
    // Las mismas skins para todos: valen las del anfitrión que quedaron en la sala, las que todos aceptaron.
    // El retrato es de cada uno y no se impone.
    if (sala.impone) for (const p of e.jugadores) p.skins = { ...m.humanos[YO].skins, retrato: (p.skins && p.skins.retrato) || null };
    armarMapa();
    arrancar();
  } else {
    rol = 'invitado';
    e = null;
    ui.contar();
  }
}

// Al entrar a una partida empezada, lo que ya pasó no se vuelve a festejar: ni los logros, ni la última carta, robo, cosecha o cambio.
function darPorVisto() {
  if (['sorteo', 'fin'].includes(e.fase)) return;
  const n = x => (x ? x.n : 0);
  vistoRuta = e.granRuta ?? null; vistoEjercito = e.granEjercito ?? null; vistoPuerto = e.granPuerto ?? null;
  cartaVista = n(e.ultimaCarta); roboVisto = n(e.ultimoRobo); cosechaVista = n(e.ultimaCosecha); cambioVisto = n(e.ultimoCambio); compraVista = n(e.ultimaCompra); ofertaVista = n(e.oferta); logroVisto = e.nLogro || 0;
  descarteVisto = Math.max(0, ...(e.avisosDescarte || []).map(n));
  pistaDada = e.fase !== 'preparacion';
  for (const p of e.jugadores) if (R.puntosMeta(e) - R.puntos(e, p.id, p.id === YO) <= 1) avisados.add(p.id);
  ui.darPorVisto();
}

// Invitado: llega el estado nuevo desde el anfitrión.
function recibirEstado(nuevo) {
  if (!recibe()) return;
  if (esperando) { esperando = false; ui.conexion(null); }
  if (rol === 'mira') sentarAlQueMira(nuevo);
  const antes = e;
  const primero = !e;
  e = nuevo;
  finLocal = typeof e.resta === 'number' ? Date.now() + e.resta : null;
  finDescLocal = typeof e.restaDesc === 'number' ? Date.now() + e.restaDesc : null;
  ocupado = false;
  if (primero) { armarMapa(); darPorVisto(); }
  // El anfitrión cambió el fondo para todos.
  const mar = d => { const x = skinDe(d.jugadores[YO].skins, 'mar'); return x ? x.id : null; };
  if (antes && mar(antes) !== mar(e)) mundo.cambiarMar(mar(e));
  if (antes) {
    if (R.totalRes(e.jugadores[YO]) > R.totalRes(antes.jugadores[YO]) && e.tiradas.length > antes.tiradas.length) sonido.recurso();
    if (e.fase === 'tirar' && e.actual === YO && !(antes.fase === 'tirar' && antes.actual === YO)) avisarTurno();
  }
  pintar();
}

function recibirEvento(m) {
  if (!recibe() || !e) return;
  if (m.ev === 'son') sonido[m.n]();
  else if (m.ev === 'destacar') { if (mundo.destacarCasillas(m.ids)) sonarSkin('bandidos'); }
  else if (m.ev === 'dados') {
    const p = e.jugadores[m.pid];
    ocupado = true;
    pintar();
    sonido.dados();
    const dado = skinDe(p.skins, 'dado');
    ui.dados(m.vals, m.pid === YO ? 'Tu tirada' : `Tira ${p.nombre}`, colorDe(p), duraTirada(dado));
    mundo.tirarDados(m.vals, dado ? dado.id : undefined);
  }
}

// Anfitrión: alguien se fue en plena partida. Conserva su imperio y figura desconectado: en sus turnos se lo espera 20 segundos y pasan solos.
function alIrse(asiento, quiso = false) {
  const pid = pidDe.get(asiento);
  pidDe.delete(asiento);
  if (!e || pid === undefined || e.fase === 'fin') return;
  e.jugadores[pid].ausente = quiso ? 'fue' : 'corte';
  if (e.oferta && e.oferta.resp[pid] === null) R.responderOferta(e, pid, false);
  if (e.oferta && e.oferta.de === pid) e.oferta = null;
  if (e.fase === 'sorteo') tirarEnSorteo(pid);
  else botDescartar(e, pid);
  refrescar();
}

const difundir = msg => { if (rol === 'anfitrion' && red && !cortado) red.enviar(msg); };
// Suena acá y en los demás navegadores de la sala.
function son(n) {
  sonido[n]();
  difundir({ t: 'ev', ev: 'son', n });
}

// Pide una acción del jugador de este navegador. Devuelve una promesa con el resultado.
function pedir(a) {
  if (!e) return Promise.resolve(null);
  if (rol === 'mira') return Promise.resolve(null);
  if (rol !== 'invitado') return Promise.resolve(aplicar(YO, a));
  if (!red || cortado || esperando) return Promise.resolve(null);
  return new Promise(ok => {
    const id = ++nPedido;
    pendientes.set(id, ok);
    red.enviar({ t: 'accion', id, a });
  });
}

// Aplica la acción de un jugador sobre la partida (solo en el navegador que la lleva).
function aplicar(pid, a) {
  if (!e || e.fase === 'fin') return null;
  const esTurno = e.actual === pid;
  switch (a.t) {
    case 'sorteo':
      return tirarEnSorteo(pid);
    case 'prepAldea': {
      const ok = esTurno && R.prepAldea(e, a.id);
      if (ok) son('pueblo');
      refrescar();
      return ok;
    }
    case 'prepCamino': {
      const ok = esTurno && R.prepCamino(e, a.id);
      if (ok) { son('camino'); avanzar(); }
      return ok;
    }
    case 'tirar':
      if (!esTurno || e.fase !== 'tirar' || ocupado) return false;
      lanzar();
      return true;
    case 'mover': {
      const ok = R.moverBarbaros(e, pid, a.id);
      refrescar();
      return ok;
    }
    case 'robar': {
      const r = R.robar(e, pid, a.victima);
      if (r) son('carta');
      // Quien roba desde este navegador refresca cuando termina de ver la carta.
      if (pid !== YO) refrescar();
      return r;
    }
    case 'construir': {
      const ok = R.construir(e, pid, a.tipo, a.id);
      refrescar();
      return ok;
    }
    case 'terminar':
      if (!esTurno || e.fase !== 'principal') return false;
      // Con reloj, terminar a último momento también se anota.
      if (reloj.fin && !reloj.fuera && reloj.fin - Date.now() < 3000) tope(e, pid, 'apuro', 1);
      R.terminarTurno(e);
      avanzar();
      return true;
    case 'banco': {
      const ok = R.cambioBanco(e, pid, a.da, a.recibe);
      refrescar();
      return ok;
    }
    // Oferta a los rivales: los bots responden al instante; las personas, desde su pantalla.
    // A quien no tiene lo que se pide no se le muestra: pasados entre 3 y 7 segundos figura como que no quiso,
    // así quien ofrece no sabe si fue por falta de recursos o por decisión.
    case 'oferta': {
      if (!R.proponer(e, pid, a.da, a.recibe)) return false;
      const o = e.oferta;
      o.oculta = {};
      for (const b of e.jugadores) {
        if (b.id === pid) continue;
        if (b.esBot) {
          const si = botAcepta(e, b.id, pid, o.da, o.recibe), contra = si ? null : botContra(e, b.id, pid, o.da, o.recibe);
          if (!contra || !R.contraofertar(e, b.id, contra.da, contra.recibe)) R.responderOferta(e, b.id, si);
        } else if (b.ausente) R.responderOferta(e, b.id, false);
        else if (!R.puedePagar(b, o.recibe)) {
          o.oculta[b.id] = true;
          setTimeout(() => { if (e && e.oferta === o && R.responderOferta(e, b.id, false)) refrescar(); }, 3000 + Math.random() * 4000);
        }
      }
      refrescar();
      return true;
    }
    case 'gesto': {
      const ok = R.gesto(e, pid, a.tipo, a.r);
      if (ok) refrescar();
      return ok;
    }
    // Consiguió un logro de cuenta: se le cuenta a la mesa.
    case 'logro': {
      const ok = avisarLogros(e, pid, a.ids);
      if (ok) refrescar();
      return ok;
    }
    case 'responder': {
      const ok = R.responderOferta(e, pid, a.si);
      if (ok) refrescar();
      return ok;
    }
    case 'contra': {
      const ok = R.contraofertar(e, pid, a.da, a.recibe);
      if (ok) refrescar();
      return ok;
    }
    // Alguien se puso a armar una contraoferta: quien ofreció lo ve y, si es un bot, lo espera un poco más.
    case 'armando': {
      const o = e.oferta;
      if (!o || o.resp[pid] !== null) return false;
      o.arma = { ...(o.arma || {}), [pid]: true };
      refrescar();
      return true;
    }
    case 'cerrar': {
      const ok = R.cerrarOferta(e, pid, a.con);
      refrescar();
      return ok;
    }
    case 'cancelar': {
      const ok = R.cancelarOferta(e, pid);
      refrescar();
      return ok;
    }
    case 'carta': {
      const tipo = R.comprarCarta(e, pid);
      if (tipo) son('carta');
      refrescar();
      return tipo;
    }
    case 'jugar': {
      const ok = R.jugarCarta(e, pid, a.tipo, a.opcion);
      if (ok) son('jugarCarta');
      refrescar();
      return ok;
    }
    case 'descartar': {
      const ok = R.descartar(e, pid, a.sel);
      // El sonido y la animación del descarte salen al dibujar, en todos los navegadores.
      if (ok) refrescar();
      return ok;
    }
  }
  return null;
}

function pista() {
  if (e.fase === 'fin') return '';
  if (e.fase === 'sorteo') return e.sorteo.tiros[YO] ? (e.sorteo.vivos ? 'Sorteo de inicio: desempatan los que sacaron más.' : 'Sorteo de inicio: faltan tirar los demás.') : 'Sorteo de inicio: tirá tus dados.';
  if (e.fase === 'descartar') {
    if (e.descartes[YO]) return 'Salió un 7: descartá la mitad de tus recursos.';
    const faltan = R.faltanDescartar(e).map(i => e.jugadores[i].nombre);
    return `Falta que ${faltan.length > 1 ? 'descarten' : 'descarte'} ${faltan.join(' y ')}.`;
  }
  const p = e.jugadores[e.actual];
  if (p.ausente && e.actual !== YO) return `${p.nombre} no está. Si no vuelve, su turno pasa solo.`;
  if (e.actual !== YO) return `Juega ${p.nombre}...`;
  if (e.fase === 'preparacion') {
    return e.prep.paso === 'aldea' ? 'Elegí una esquina para fundar tu pueblo.' : 'Elegí hacia dónde sale el camino de ese pueblo.';
  }
  if (e.fase === 'tirar') return R.cartasJugables(e, YO).length ? 'Tu turno: tirá los dados, o usá antes tu Caballero.' : 'Tu turno: tirá los dados.';
  if (e.fase === 'barbaros') return 'Elegí en el mapa a qué hexágono va la amenaza.';
  if (e.fase === 'robar') return 'Elegí a quién saquear.';
  if (modo) return `Elegí dónde va: ${NOMBRE[modo]}. Tocá de nuevo el botón para cancelar.`;
  return 'Construí, comprá o usá un tesoro, comerciá o terminá el turno.';
}

const finDesc = () => (recibe() ? finDescLocal : relojDesc.fin);
function contexto() {
  const mio = e.actual === YO && !ocupado && e.fase !== 'sorteo';
  const principal = mio && e.fase === 'principal';
  const puede = { tirar: mio && e.fase === 'tirar', comercio: principal, terminar: principal, carta: principal && R.puedeComprarCarta(e, YO) };
  for (const t of TIPOS) puede[t] = principal && R.puedeConstruir(e, YO, t);
  return {
    yo: YO, mio, cine, puede, modo, tiro, pista: pista(),
    reloj: e.descartes && e.descartes[YO] ? finDesc() : recibe() ? finLocal : reloj.fin,
    jugables: principal || puede.tirar ? R.cartasJugables(e, YO) : [],
    elegirVictima: mio && e.fase === 'robar' ? e.victimas : null,
    descartar: !ocupado && e.fase !== 'fin' ? (e.descartes || {})[YO] || 0 : 0,
    // A quiénes falta esperar por el 7, y hasta cuándo.
    descartan: ocupado || e.fase === 'fin' ? [] : R.faltanDescartar(e), finDesc: finDesc(),
  };
}

function marcar() {
  if (e.fase === 'fin' || e.fase === 'sorteo' || e.actual !== YO || ocupado) return mundo.marcar(e, {}, null);
  if (e.fase === 'preparacion') {
    if (e.prep.paso === 'aldea') {
      return mundo.marcar(e, { vertices: R.sitiosAldea(e, YO, true) }, (_, id) => pedir({ t: 'prepAldea', id }));
    }
    return mundo.marcar(e, { aristas: R.sitiosCamino(e, YO, e.prep.ultimo) }, (_, id) => pedir({ t: 'prepCamino', id }));
  }
  if (e.fase === 'barbaros') {
    const casillas = e.casillas.filter(c => c.id !== e.barbaros).map(c => c.id);
    return mundo.marcar(e, { casillas }, (_, id) => pedir({ t: 'mover', id }));
  }
  if (e.fase === 'principal' && modo) {
    const ids = R.sitios(e, YO, modo);
    const tipo = modo;
    // Cada compra coloca una sola pieza: para otro camino hay que volver a comprarlo, aunque alcancen
    // los materiales. La excepción es la carta Carreteras, que deja poner seguidos sus caminos sin costo.
    const deRegalo = tipo === 'camino' && e.caminosGratis > 0;
    return mundo.marcar(e, tipo === 'camino' ? { aristas: ids } : { vertices: ids }, (_, id) => {
      pedir({ t: 'construir', tipo, id }).then(() => {
        if (!e) return;
        if (!(deRegalo && e.caminosGratis > 0 && R.puedeConstruir(e, YO, tipo))) modo = null;
        pintar();
      });
    });
  }
  return mundo.marcar(e, {}, null);
}

// La música acompaña: se pone tensa cuando alguien queda a dos puntos, y suena un aviso cuando queda a uno.
// De los rivales solo cuentan los puntos a la vista, para no delatar sus monumentos.
const avisados = new Set();
function ambientar() {
  if (e.fase === 'fin') { if (!cine) sonido.musica.momento('menu'); return; }
  const falta = e.jugadores.map(p => R.puntosMeta(e) - R.puntos(e, p.id, p.id === YO));
  sonido.musica.momento(Math.min(...falta) <= 2 ? 'final' : 'partida');
  const nuevos = e.jugadores.filter((p, i) => falta[i] <= 1 && !avisados.has(p.id));
  for (const p of nuevos) avisados.add(p.id);
  if (nuevos.length) sonido.alerta();
}

// Alguien se fue o volvió: lo ven todos. Al entrar a una partida empezada no se cuenta lo que ya había pasado.
function avisarAusentes() {
  const antes = ausentes;
  ausentes = new Set(e.jugadores.filter(p => p.ausente).map(p => p.id));
  if (!antes || e.fase === 'fin') return;
  for (const p of e.jugadores) if (p.id !== YO && antes.has(p.id) !== ausentes.has(p.id)) ui.cartel(`<span class="pj" style="--c:${colorDe(p)}">${p.nombre}</span> ${!p.ausente ? 'volvió a la partida' : p.ausente === 'fue' ? 'abandonó la partida' : 'se desconectó de la partida'}`, 4200);
}

// Logros de cuenta conseguidos en plena partida. El propio se anuncia en grande apenas pasa y se le cuenta a la mesa; el de otro es un cartel más.
function verLogros() {
  for (const a of (e.avisosLogro || []).filter(x => x.n > logroVisto)) {
    logroVisto = a.n;
    if (a.pid !== YO || rol === 'mira') ui.logroAjeno(a.pid, a.ids);
  }
  if (rol === 'mira' || !cuenta.yo || e.fase === 'fin') return;
  const ya = [...(cuenta.yo.logros || []), ...((e.logrados || {})[YO] || [])], van = logrosAhora(e, YO).filter(id => !ya.includes(id));
  const nuevos = van.filter(id => !anunciados.has(id)), contar = van.filter(id => !contados.has(id));
  for (const id of nuevos) anunciados.add(id);
  for (const id of contar) contados.add(id);
  const mia = partida;
  // Primero terminan de verse las cartas que estén en pantalla.
  if (nuevos.length) setTimeout(() => { if (mia === partida && e && e.fase !== 'fin') ui.logroMio(nuevos); }, ui.enCola() + 400);
  // Si el pedido no llegó a salir, se prueba de nuevo la próxima vez.
  if (contar.length) setTimeout(async () => { if (mia !== partida || !e) return; const ok = await pedir({ t: 'logro', ids: contar }); if (ok === null && mia === partida) for (const id of contar) contados.delete(id); }, 0);
}

// Dibuja el estado en este navegador.
function pintar() {
  mundo.etapaMapa(e.mapa ? e.mapa.etapa : 0, mapaRecien); mapaRecien = false;
  // Vio la historia entera. Vale el mapa con el que llegó al final: cambiarlo después no suma otro.
  if (rol !== 'mira' && !e.vieja && e.mapa && e.mapa.etapa >= 4) { historiaVista ||= (e.jugadores[YO].skins || {}).mar || 'original'; cuenta.hecho('mapa', historiaVista); }
  const gana = e.fase === 'fin' && !finSonado;
  if (gana) { finSonado = true; cine = true; }
  mundo.sincronizar(e, true, gana ? e.final : null);
  marcar();
  // Mientras juega otro la vista se aleja; en el turno propio vuelve al centro.
  const deOtro = e.actual !== YO && !['sorteo', 'fin'].includes(e.fase), turno = `${e.turno}:${e.actual}:${deOtro}`;
  if (turno !== turnoCentrado) { turnoCentrado = turno; mundo.recentrar(deOtro); }
  ambientar();
  ui.pintar(e, contexto());
  avisarAusentes();
  cinematica.revisar(e, YO);
  // Una vez por partida, al salir del sorteo, el cursor recuerda cómo se mueve la vista.
  if (!pistaDada && e.fase === 'preparacion' && rol !== 'mira') {
    pistaDada = true;
    const mia = partida, cartel = document.getElementById('sorteo');
    const ver = () => { if (mia !== partida) return; if (cartel.className) setTimeout(ver, 300); else pistaCursor.mostrar(); };
    ver();
  }
  // Descartes por un 7: en todos los navegadores se ve quién pierde la mitad y qué entrega.
  const nuevos = (e.avisosDescarte || []).filter(d => d.n > descarteVisto);
  nuevos.forEach((d, i) => {
    descarteVisto = d.n;
    ui.descarte(e.jugadores[d.pid], d.sel, i);
  });
  // Carta de evolución jugada: se muestra en grande para todos; el Monopolio muestra además a quién le saca.
  const jugada = e.ultimaCarta;
  if (jugada && jugada.n !== cartaVista) {
    cartaVista = jugada.n;
    ui.cartaJugada(jugada);
  }
  // Robo: en todos los navegadores la carta cruza la pantalla de la víctima al ladrón.
  const robo = e.ultimoRobo;
  if (robo && robo.n !== roboVisto) {
    roboVisto = robo.n;
    ui.robo(robo);
  }
  // Cosecha de la tirada: los recursos vuelan hacia cada jugador que cosechó.
  const cosecha = e.ultimaCosecha;
  if (cosecha && cosecha.n !== cosechaVista) {
    cosechaVista = cosecha.n;
    ui.cosecha(cosecha.ganancias);
  }
  // Comercio y logros: se muestran en todos los navegadores.
  const cambio = e.ultimoCambio;
  if (cambio && cambio.n !== cambioVisto) {
    cambioVisto = cambio.n;
    sonido.cambio();
    ui.trato(cambio);
  }
  // Alguien compró un tesoro: lo ve toda la mesa, menos quien lo compró, que está abriendo su cofre.
  const compra = e.ultimaCompra;
  if (compra && compra.n !== compraVista) {
    compraVista = compra.n;
    if (compra.pid !== YO) ui.compra(compra.pid);
  }
  // Una oferta que no puede aceptar por falta de materiales: se entera igual, solo en su pantalla. Quien ofrece no se entera de que es por eso.
  if (e.oferta && e.oferta.n !== ofertaVista) {
    ofertaVista = e.oferta.n;
    if (rol !== 'mira' && e.oferta.de !== YO && !R.puedePagar(e.jugadores[YO], e.oferta.recibe)) ui.ofertaAjena(e.oferta);
  }
  verLogros();
  // Un logro que cambia de dueño: primero su escena en el mapa y después el cartel. Si cambian dos a la vez, solo el primero tiene escena.
  let escena = false;
  const logro = (clave, ahora, antes) => {
    if (e.fase === 'fin' || ahora === antes) return;
    // Antes tienen que terminar de verse las cartas (la jugada, la robada) y la amenaza yendo a su lugar.
    const cola = ui.enCola(), antesDe = Math.max(cola, mundo.faltaMudanza() + (mundo.mudando ? 500 : 0));
    let demora = antesDe;
    if (ahora !== null && !escena) {
      escena = true;
      demora = clave === 'ruta' ? mundo.verRuta(e, ahora, antesDe, antes !== YO) : escenaLogro(e, EN_JUEGO[clave], ahora, antes, antesDe + (mundo.naciendo ? 1500 : 300), antes !== YO);
    }
    // El cartel ya cuenta por su lado las cartas que faltan mostrar.
    demora = Math.max(0, demora - cola);
    ui.logro(clave, ahora === null ? null : e.jugadores[ahora], antes === null ? null : e.jugadores[antes], demora);
  };
  const [ruta, ejercito, puerto] = [e.granRuta ?? null, e.granEjercito ?? null, e.granPuerto ?? null];
  logro('ruta', ruta, vistoRuta); vistoRuta = ruta;
  // El Mayor Ejército se gana al jugar el caballero, pero se festeja recién cuando ya eligió a dónde va la amenaza y robó su carta.
  if (!['barbaros', 'robar'].includes(e.fase)) { logro('ejercito', ejercito, vistoEjercito); vistoEjercito = ejercito; }
  logro('puerto', puerto, vistoPuerto); vistoPuerto = puerto;
  if (gana) festejar();
}

// Con qué terminó cada uno, para contarlo en el historial.
function obraDe(p) {
  const suyos = e.vertices.filter(v => v.edificio && v.edificio.dueno === p.id);
  return { pueblos: suyos.filter(v => v.edificio.nivel === 1).length, ciudades: suyos.filter(v => v.edificio.nivel === 2).length, caminos: R.caminosDe(e, p.id),
    reliquias: p.cartas.filter(x => x.tipo === 'monumento').length, caballeros: p.exploradores || 0 };
}
// Resultado final para el historial. En una sala lo manda el anfitrión para todos; contra bots, cada uno el suyo.
let comienzo = 0;
function anotarResultado() {
  if (rol === 'mira') return;
  if (rol === 'invitado') { anotarLugar(null); return; }
  const duenos = { ruta: e.granRuta, ejercito: e.granEjercito, puerto: e.granPuerto }, hechos = hechosFinales(e);
  const r = {
    meta: R.puntosMeta(e), turnos: e.turno, segundos: Math.round((Date.now() - comienzo) / 1000), mapa: planoDe(e),
    jugadores: e.jugadores.map(p => ({ nombre: p.nombre, civ: p.civ, color: p.color, puntos: R.puntos(e, p.id), gano: p.id === e.ganador, logros: Object.keys(duenos).filter(k => duenos[k] === p.id), obra: obraDe(p), ...(hechos ? { hechos: hechos[p.id] } : {}) })),
  };
  if (rol === 'anfitrion') { if (red && !cortado) { red.enviar({ t: 'resultado', r }); anotarLugar(null); } } else cuenta.registrar(r, claveBots);
}

// Final en todas las pantallas: la cámara va a la jugada que dio la victoria, la pieza aparece y el imperio ganador conquista la isla.
async function festejar() {
  anotarResultado();
  const id = partida, g = e.jugadores[e.ganador], foco = mundo.focoFinal(e);
  let golpeo = false;
  const golpe = () => {
    if (golpeo || id !== partida) return;
    golpeo = true;
    sonido.golpeFinal();
    sonido.victoria(g.civ, g.id === YO);
    ui.victoriaGolpe();
  };
  const total = (previa() + TRAMOS.conquista) * 1000;
  const saltar = ui.victoria(e);
  // Si la pestaña está oculta la escena no avanza: el tope hace que igual se llegue al mapa final.
  const como = await Promise.race([mundo.victoria.lanzar({
    x: foco.x, z: foco.z, color: colorDe(g), conquista: g.civ, alImpacto: golpe, alFuego: () => sonido.fuego(), alLoseta: () => sonido.loseta(),
  }), saltar.then(() => 'salto'), espera(total * 1.7)]);
  if (id !== partida || !e) return;
  golpe();
  mundo.victoria.cortar();
  cine = false;
  ui.victoria(null);
  // Queda el mapa del ganador girando despacio, con el resultado escrito encima.
  ui.verMapa();
  mundo.pasear(true, como !== 'salto' && !document.hidden);
  pintar();
}

// Dibuja y, si hay invitados, les manda el estado.
function refrescar() {
  armarReloj();
  pintar();
  if (rol === 'anfitrion') { e.resta = reloj.fin ? reloj.fin - Date.now() : null; e.restaDesc = relojDesc.fin ? relojDesc.fin - Date.now() : null; }
  difundir({ t: 'estado', e });
  guardarBots();
  botsSienten();
}

// ---- Reacciones de los bots: según el carácter de cada uno, contestan con una carita a lo que les pasa (juego/genio.js).
let sentido = null, callados = {};
function botsSienten() {
  if (rol !== 'solo' && rol !== 'anfitrion') { sentido = null; return; }
  const van = reacciones(sentido, e);
  sentido = recordar(e, sentido);
  van.sort((a, b) => b.fuerte - a.fuerte).slice(0, 2).forEach((x, i) => mandarCarita(x, i));
}
async function mandarCarita({ pid, cara, fuerte }, i) {
  // Para que no llenen la pantalla: cada uno espera un rato entre una carita y otra.
  const id = partida, ahora = Date.now();
  if (ahora < (callados[pid] || 0) + (fuerte ? 8000 : 25000)) return;
  callados[pid] = ahora;
  // Primero se ve lo que pasó (el robo, la carta, los dados) y después la reacción.
  await espera(500 + i * 1100 + Math.random() * 700);
  for (const tope = Date.now() + 12000; id === partida && e && (ocupado || ui.faltaEscena() > 0) && Date.now() < tope;) await espera(150);
  if (id === partida && e && e.jugadores[pid].esBot && R.gesto(e, pid, 'cara', cara)) refrescar();
}

// ---- Reloj de turno.

function armarReloj() {
  const faltan = rol === 'anfitrion' && e && e.fase !== 'fin' && e.jugadores.filter(conectado).length > 1 && R.faltanDescartar(e).length > 0;
  // Lo que se esperó a los demás no se le descuenta a quien juega: al menos le quedan 20 segundos.
  if (!faltan) {
    if (relojDesc.fin && reloj.fin) reloj.entero = reloj.fin = Math.max(reloj.fin, Date.now() + T_CORTO);
    relojDesc.turno = null; relojDesc.fin = null;
  }
  else if (relojDesc.turno !== e.turno) { relojDesc.turno = e.turno; relojDesc.fin = Date.now() + T_CORTO; }
  const varios = e ? e.jugadores.filter(conectado).length > 1 : false, juntos = e && e.fase === 'sorteo', fuera = !!e && !juntos && !!e.jugadores[e.actual].ausente;
  const corre = rol === 'anfitrion' && e && e.fase !== 'fin'
    && (juntos ? varios && e.jugadores.some(p => conectado(p) && !e.sorteo.tiros[p.id]) : fuera || (varios && !e.jugadores[e.actual].esBot));
  if (!corre) { reloj.clave = null; reloj.fin = null; return; }
  const clave = e.fase === 'sorteo' ? 's' + e.sorteo.ronda : e.fase === 'preparacion' ? 'p' + e.prep.idx : 't' + e.turno;
  if (clave !== reloj.clave) {
    reloj.clave = clave;
    reloj.fuera = null;
    reloj.entero = Date.now() + (e.fase === 'preparacion' ? T_PREP : e.fase === 'sorteo' ? T_CORTO : e.op && e.op.segundos ? e.op.segundos * 1000 : T_TURNO);
  }
  // Quien no está tiene 20 segundos para volver, una vez por turno. Si vuelve, le queda lo que faltaba, y nunca menos que eso.
  if (reloj.fuera !== fuera) { reloj.fuera = fuera; reloj.fin = !fuera ? Math.max(reloj.entero, Date.now() + T_CORTO) : Date.now() + (reloj.corrido === e.turno ? 1500 : T_CORTO); }
}

// Se acabó el tiempo: se hace lo mínimo por el jugador y la partida sigue.
function vencer() {
  venciendo = true;
  try {
    if (e.fase === 'sorteo') {
      // Quien no tiró a tiempo en el sorteo: se tiran sus dados.
      const ronda = e.sorteo.ronda;
      for (const p of e.jugadores) if (e.fase === 'sorteo' && e.sorteo.ronda === ronda && !e.sorteo.tiros[p.id]) tirarEnSorteo(p.id);
      return;
    }
    const pid = e.actual, falto = !!e.jugadores[pid].ausente;
    if (pid === YO) modo = null;
    if (e.fase === 'tirar') {
      R.anotar(e, pid, `${e.jugadores[pid].nombre} ${falto ? 'no está' : 'se quedó sin tiempo'}: se tiran los dados.`);
      if (falto) reloj.corrido = e.turno;
      reloj.fin = Date.now() + (falto ? 1500 : T_CORTO);
      lanzar();
      return;
    }
    R.anotar(e, pid, `${e.jugadores[pid].nombre} ${falto ? 'no está: pasa su turno.' : 'se quedó sin tiempo.'}`);
    if (e.fase === 'preparacion') {
      const hecho = botPreparar(e);
      if (hecho.tipo === 'aldea' && e.fase === 'preparacion' && e.actual === pid) botPreparar(e);
      son('pueblo');
      avanzar();
      return;
    }
    if (e.fase === 'barbaros') botBarbaros(e);
    if (e.fase === 'robar') R.robar(e, pid, e.victimas[0]);
    if (e.fase === 'principal') R.terminarTurno(e);
    avanzar();
  } finally { venciendo = false; }
}
setInterval(() => {
  if (rol !== 'anfitrion' || !e || e.fase === 'fin' || ocupado || venciendo || cortado) return;
  // A quien no eligió a tiempo qué descartar, se le elige.
  if (relojDesc.fin && Date.now() >= relojDesc.fin) { for (const pid of R.faltanDescartar(e)) botDescartar(e, pid); refrescar(); return; }
  if (!reloj.fin || e.fase === 'descartar' || Date.now() < reloj.fin) return;
  vencer();
}, 400);

// Arranque de una partida: primero se ve el sorteo de dados que decide quién empieza.
// Cada persona tira sus dados con un botón; los bots tiran solos, uno tras otro.
async function arrancar() {
  const id = partida;
  refrescar();
  await ui.contar();
  if (id !== partida || !e) return;
  // El tiempo para tirar corre desde que termina la cuenta.
  reloj.clave = null;
  refrescar();
  botsSortean();
}

async function botsSortean() {
  const id = partida;
  for (const p of e.jugadores) {
    if (conectado(p)) continue;
    await espera(800);
    if (id !== partida || !e || e.fase !== 'sorteo') return;
    if (!e.sorteo.tiros[p.id]) tirarEnSorteo(p.id);
  }
}

// Tira los dados de un jugador en el sorteo. Cuando ya tiraron todos, se ve quién ganó y arranca
// la partida; si hubo empate arriba, se vuelve a tirar.
function tirarEnSorteo(pid) {
  const ronda = e.sorteo.ronda;
  const tiro = R.tirarSorteo(e, pid);
  if (!tiro) return null;
  son('dados');
  refrescar();
  const id = partida;
  if (e.fase === 'preparacion') {
    setTimeout(() => {
      // Si quien empieza ya jugó mientras tanto, la partida sigue sola.
      if (id === partida && e && e.fase === 'preparacion' && e.prep.idx === 0 && e.prep.paso === 'aldea') avanzar();
    }, 2600);
  } else if (e.sorteo.ronda !== ronda) {
    setTimeout(() => { if (id === partida && e && e.fase === 'sorteo') botsSortean(); }, 1200);
  }
  return tiro;
}

function avanzar() {
  refrescar();
  if (e.fase !== 'fin' && e.jugadores[e.actual].esBot) turnoBot();
  else if (e.fase === 'tirar' && e.actual === YO) avisarTurno();
}

function avisarTurno() {
  sonido.turno();
  ui.tuTurno();
}

// Con un 7: los bots y quienes no están descartan solos. Cada persona elige en su pantalla, sin frenar a quien mueve la amenaza.
function botsDescartan() {
  for (const pid of R.faltanDescartar(e)) if (!conectado(e.jugadores[pid])) botDescartar(e, pid);
}

// Tira los dados, muestra cómo ruedan y recién después reparte lo producido en pantalla.
async function lanzar() {
  const id = partida;
  const p = e.jugadores[e.actual];
  const t = R.tirarDados(e);
  if (!t) return false;
  guardarBots();
  ocupado = true;
  mundo.marcar(e, {}, null);
  sonido.dados();
  difundir({ t: 'ev', ev: 'dados', vals: e.dados, pid: p.id });
  // Si la pestaña queda oculta la escena no avanza: el tope evita que la partida se trabe.
  // Los dados propios de quien tira los ven todos; ruedan un poco más que los clásicos.
  const dado = skinDe(p.skins, 'dado');
  await Promise.all([
    ui.dados(e.dados, p.id === YO ? 'Tu tirada' : `Tira ${p.nombre}`, colorDe(p), duraTirada(dado)),
    Promise.race([mundo.tirarDados(e.dados, dado ? dado.id : undefined), espera(duraTirada(dado) + 500)]),
  ]);
  if (id !== partida || !e) return false;
  ocupado = false;
  tiro++;
  if (t.suma === 7) son('bandidos');
  else if (Object.values(t.ganancias[YO]).some(n => n > 0)) sonido.recurso();
  // Si salió el número de la casilla cercada, se levanta con el cerco encima y suenan los bandidos.
  if (mundo.destacarCasillas(t.casillas)) sonarSkin('bandidos');
  difundir({ t: 'ev', ev: 'destacar', ids: t.casillas });
  botsDescartan();
  refrescar();
  // Si quien tiró quedó a cargo de un bot mientras rodaban los dados, sigue el bot.
  if (e.fase !== 'fin' && e.jugadores[e.actual].esBot && !botCorriendo) turnoBot();
  return true;
}

let botCorriendo = false;
async function turnoBot() {
  if (botCorriendo) return;
  botCorriendo = true;
  try { await jugarBots(); } finally { botCorriendo = false; }
}

// Los bots esperan un poco si hay más de una pieza apareciendo, así se puede ver cada una.
async function obras() {
  for (const tope = Date.now() + 3000; mundo.naciendo > 1 && !document.hidden && Date.now() < tope;) await espera(60);
}

async function jugarBots() {
  const id = partida;
  // Si la persona vuelve en pleno turno, el bot suelta los controles ahí mismo.
  const sigue = () => id === partida && e && e.fase !== 'fin' && e.jugadores[e.actual].esBot;
  // Las escenas (carta jugada, robo, ruta, logro) se ven enteras antes de la próxima jugada.
  const pausa = async () => { while (sigue() && ui.faltaEscena() > 0) await espera(Math.min(400, ui.faltaEscena() + 20)); };
  while (sigue() && e.jugadores[e.actual].esBot) {
    if (e.fase === 'preparacion') {
      await espera(520);
      if (!sigue()) return;
      botPreparar(e);
      refrescar();
      await obras();
      continue;
    }
    if (e.fase === 'tirar') {
      await espera(350);
      if (!sigue()) return;
      if (!(await lanzar())) return;
    }
    // El bot no tiene apuro: espera a que las personas terminen de descartar, así ven a dónde va la amenaza.
    while (sigue() && R.faltanDescartar(e).length) await espera(200);
    if (!sigue()) return;
    if (e.fase === 'barbaros') {
      await espera(850);
      if (!sigue()) return;
      botBarbaros(e);
      refrescar();
      // Se deja ver la mudanza antes de seguir con el turno.
      await espera(2200);
      if (!sigue()) return;
      await pausa();
      if (!sigue()) return;
    }
    // A veces, antes de construir, el bot le propone un cambio a los demás.
    if (sigue() && e.fase === 'principal' && Math.random() < 0.35) {
      await ofertaDeBot(sigue);
      if (!sigue()) return;
    }
    for (let i = 0; i < 60; i++) {
      await espera(650);
      if (!sigue() || e.fase !== 'principal') break;
      const hecho = botActuar(e, true);
      if (!hecho) break;
      if (SONIDO_DE[hecho.tipo]) son(SONIDO_DE[hecho.tipo]);
      refrescar();
      await obras();
      await pausa();
      // Jugó un caballero: ya vista la carta, muda la amenaza y roba.
      if (sigue() && e.fase === 'barbaros') {
        botBarbaros(e);
        refrescar();
        await espera(2200);
        await pausa();
      }
    }
    if (!sigue() || e.fase !== 'principal') break;
    R.terminarTurno(e);
    refrescar();
  }
  if (id === partida && e) {
    if (e.fase === 'tirar' && e.actual === YO) avisarTurno();
    refrescar();
  }
}

// Un bot ofrece un cambio: los otros bots responden solos y las personas ven la propuesta
// en su pantalla, con unos segundos para aceptar o rechazar. El bot cierra con quien acepte.
async function ofertaDeBot(sigue) {
  const pid = e.actual;
  const idea = botOferta(e, pid);
  if (!idea || !R.proponer(e, pid, idea.da, idea.recibe)) return;
  const o = e.oferta;
  for (const p of e.jugadores) {
    if (p.id === pid) continue;
    if (p.esBot) R.responderOferta(e, p.id, botAcepta(e, p.id, pid, o.da, o.recibe));
    else if (p.ausente || !R.puedePagar(p, o.recibe)) R.responderOferta(e, p.id, false);
  }
  refrescar();
  const desde = Date.now();
  while (sigue() && e.oferta === o && Object.values(o.resp).some(r => r === null) && Date.now() < desde + (o.arma ? 45000 : 20000)) await espera(250);
  if (!sigue() || e.oferta !== o) return;
  // Prefiere cerrar con una persona; si no, con otro bot.
  const aceptan = Object.keys(o.resp).map(Number).filter(id => o.resp[id] === true);
  // Si alguien contraofertó, el bot lo piensa un momento y la toma solo si le conviene.
  const contra = Object.keys(o.contra || {}).map(Number)
    .find(id => R.puedePagar(e.jugadores[pid], o.contra[id].da) && botAcepta(e, pid, id, o.contra[id].recibe, o.contra[id].da));
  if (o.contra) { await espera(1100); if (!sigue() || e.oferta !== o) return; }
  const con = aceptan.find(id => !e.jugadores[id].esBot) ?? contra ?? aceptan[0];
  if (con === undefined || !R.cerrarOferta(e, pid, con)) R.cancelarOferta(e, pid);
  refrescar();
  await espera(900);
}

function cambiarModo(t) {
  if (!e || e.actual !== YO || e.fase !== 'principal') return;
  modo = modo === t ? null : t;
  sonido.clic();
  pintar();
}

// Lo que se tocó en el mapa o en la lista de jugadores: { clase: 'casilla' | 'jugador', id } o null.
function inspeccionar(sel) {
  // Terminada la partida, el mapa es solo para mirar.
  if (!e || e.fase === 'fin') return;
  if (!sel && visto) sonido.clic();
  visto = sel;
  // Una casilla suena a su material, o a su skin; lo demás, con el aviso corto de siempre.
  // Con los bandidos encima suena el ladrón; el desierto tiene su propio viento.
  if (sel && sel.clase === 'puerto') {
    sonido.puerto();
    mundo.resaltar(e, sel);
    ui.detalle(sel);
    return;
  }
  if (sel && sel.clase === 'casilla') sonarSkin(e.barbaros === sel.id ? 'bandidos' : e.casillas[sel.id].terreno); else if (sel) sonido.ver();
  mundo.resaltar(e, sel);
  ui.detalle(sel);
}

// En la red local, /#claridad abre la comparación sin entrar a una cuenta. En internet no existe.
if (import.meta.env.DEV && location.hash === '#claridad') ui.comparar();

// La pantalla de carga de index.html se va cuando la portada dibujó su isla y llegaron las letras; si se entró por otro lado o tarda, a los 4 segundos.
{
  const carga = document.getElementById('carga'), tope = performance.now() + 4000;
  const mirar = () => {
    if ((!document.querySelector('.portada .lista') || document.fonts.status !== 'loaded') && performance.now() < tope) { setTimeout(mirar, 80); return; }
    carga.classList.add('fuera'); setTimeout(() => carga.remove(), 500);
  };
  if (carga) mirar();
}
