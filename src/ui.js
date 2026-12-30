// Interfaz en HTML sobre la escena: inicio, jugadores, mano en cartas, acciones, dados, comercio y final.

import { VARIANTES, TERRENO, MARCAS } from './vista/claridad.js';
import { gustos, elegirGusto, htmlGustos } from './gustos.js';
import { RES, RES_INFO, CIVS, CARTAS, TERRENOS, META, RUTA_MIN, EJERCITO_MIN, LIMITE_MANO, TASA_BANCO, PRODUCE_NIVEL, LIMITES, RECURSOS_INVENTO, costoDe, PUERTO_MIN, LOGROS, LOGROS_MIN, opcionesDe, skinsDe, COLORES, COLOR_DE_CIV, colorDe, CARITAS, CIVS_RESERVADAS } from './juego/consts.js';
import { puntosPuerto, puntos, totalRes, rutaMasLarga, tasa, puertosDe, cuenta, caminosDe, valeBanco, justoBanco, limpiarLote, puedePagar, traba } from './juego/reglas.js';
import { REPARTO, SECUENCIA } from './juego/tablero.js';
import { resumenDados } from './juego/conteo.js';
import { sonido, SONIDOS_SKIN, SONIDOS_PROPUESTOS, NACER_PROPUESTOS } from './sonido.js';
import { fuente, sinImagen } from './laminas.js';
import { vitrina } from './vista/vitrina.js';
import { ponerEstante } from './vista/estante.js';
import { ponerEscaparate } from './vista/escaparate.js';
import { MARCOS3D, ponerMarcos3d } from './vista/marcos3d.js';
import { ponerEscena } from './vista/escenas.js';
import { desbloqueado, civBloqueada } from './admin.js';
import { aplicarTema } from './tema.js';
import { FUTUROS } from './vista/futuros.js';
import { TEMAS_DADO } from './vista/dadostema.js';
import { crearDemora } from './demora.js';
import { CONSTRUCCIONES } from './vista/construcciones.js';
import { CAMINOS } from './vista/caminos.js';
import { BLOQUEOS } from './vista/bloqueos.js';
import { crearCompleta } from './completa.js';
import { crearMercado } from './mercado.js';
import { LISTA_MUDANZAS } from './vista/mudanzas.js';
import { MARES } from './vista/mares.js';
import { TITULOS } from './vista/secuencias.js';
import { FICHAS } from './vista/fichas.js';
import { APARICIONES } from './vista/apariciones.js';
import { GRUPOS, skinDe, elegidos, ponerFotos } from './vista/skins.js';
import { TRAMOS } from './vista/victoria.js';
import { notaConquista } from './vista/conquista.js';
import { PUERTOS_EPICOS } from './vista/puertos.js';
import { calidad, MODOS } from './vista/calidad.js';
import { crearJugar } from './entradas.js';
import { forma } from './forma.js';
import { describir } from './tienda.js';
import { caritaDe, IMPERIOS_CARITAS } from './caritas.js';
import { CORREDORES } from './vista/rutas.js';
import { HAZANAS } from './vista/hazanas.js';
import { HUESTES, MAREAS } from './vista/huestes.js';
import { PROPUESTAS, TAMANOS_PROPUESTA } from './propuestas.js';
import { objetoHtml, volarObjetos, cosechaDe } from './objetos.js';
import { cuenta as miCuenta, crearPantallasCuenta } from './cuenta.js';
import { ventana, polvo } from './ventana.js';
import { icono as dibujo } from './iconos.js';
import { puedeCiv } from './juego/catalogo.js';
import { crearTesteo } from './testeo.js';
import { crearLogrosCuenta } from './logroscuenta.js';
import { mostrarLogros, logroEnMesa, logroPropio } from './logronuevo.js';
import { logroDe } from './juego/logroscuenta.js';
import { crearMomentos, quemar } from './momentos.js';
import { figura, encender, abrirTesoro, prepararTesoros, nombreTesoro, RELIQUIAS } from './tesoro.js';
import { guiaVista, guiaDescartada, htmlBienvenida, htmlAyuda } from './guia.js';

const CANDADO = `<svg class="candado" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
const TUERCA = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.9 2.9l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.9-2.9l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.9-2.9l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.9 2.9l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`;
const FOCO = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/></svg>`;
// Herramientas de la disposición flotante.
const util = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const UTIL = {
  avisar: util('<path d="M4 5h16v11h-9l-4.5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
  puntos: util('<path d="M12 3.5l2.5 5.3 5.800.7-4.3 4 1.1 5.800L12 16.5l-5.1 2.800L8 13.5l-4.3-4 5.800-.7z"/>'),
  costos: util('<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
  centrar: util('<circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/>'),
  mas: util('<path d="M5 7h14M5 12h14M5 17h14"/>'),
};
const UTIL_X = '<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="#ffe7a6" stroke-width="5" stroke-linecap="round"><path d="M11 11l18 18M29 11L11 29"/></svg>';
const PLANO = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l8 4.5-8 4.5-8-4.5z"/><path d="M4 13l8 4.5 8-4.5" opacity="0.55"/></svg>`;
const PESTANAS = [['reg', 'Registro'], ['logros', 'Logros'], ['cartas', 'Tesoros'], ['mapa', 'Mapa y dados'], ['reglas', 'Reglas'], ['ajustes', 'Ajustes']];

// Cómo se siente cada duración de partida y cada ritmo de turno.
const DURACION = { 8: ['Escaramuza', 'La más corta: cada punto pesa desde el arranque.'], 9: ['Campaña breve', 'Un poco más corta que la habitual.'], 10: ['Clásica', 'La de siempre: hay tiempo para expandirse y para pelear.'], 11: ['Campaña larga', 'Un punto más para dar vuelta la partida.'], 12: ['Epopeya', 'La más larga: imperios grandes y muchas ciudades.'] };
const RITMO = { 45: ['Relámpago', 'Hay que venir con la jugada pensada.'], 60: ['Ágil', 'Un minuto justo por turno.'], 90: ['Clásico', 'Alcanza para comerciar sin apuro.'], 120: ['Tranquilo', 'Dos minutos para pensar y negociar.'], 180: ['Sin apuro', 'Tres minutos: ideal para aprender a jugar.'] };
const reloj = seg => `<svg class="relojito" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="8" pathLength="180" stroke-dasharray="${seg} 180" transform="rotate(-90 12 12)"/></svg>`;

const TIPOS = [['camino', 'Camino'], ['aldea', 'Pueblo'], ['ciudad', 'Ciudad']];

const svg = cuerpo => `<svg viewBox="0 0 40 40" aria-hidden="true">${cuerpo}</svg>`;
const ICONOS = {
  madera: svg(`<g stroke="#3b2413" stroke-width="1.3"><rect x="4" y="22" width="27" height="11" rx="5.5" fill="#8a5a2b"/><circle cx="31" cy="27.5" r="5.5" fill="#dcae6e"/><rect x="9" y="9" width="27" height="11" rx="5.5" fill="#7a4d22"/><circle cx="9.5" cy="14.5" r="5.5" fill="#dcae6e"/></g><circle cx="31" cy="27.5" r="2" fill="none" stroke="#8a5a2b"/><circle cx="9.5" cy="14.5" r="2" fill="none" stroke="#8a5a2b"/>`),
  arcilla: svg(`<g fill="#c8502e" stroke="#6e2514" stroke-width="1.3"><rect x="3" y="23" width="16" height="10" rx="1.5"/><rect x="21" y="23" width="16" height="10" rx="1.5"/><rect x="12" y="11" width="16" height="10" rx="1.5"/></g><g stroke="#e58a6a" stroke-width="1.2"><path d="M6 26h8M24 26h8M15 14h8"/></g>`),
  grano: svg(`<path d="M20 37V13" stroke="#8a6a12" stroke-width="1.8"/><g fill="#e8c648" stroke="#8a6a12" stroke-width="1"><ellipse cx="20" cy="7.5" rx="3.3" ry="5.2"/><ellipse cx="14" cy="14" rx="3" ry="4.8" transform="rotate(-30 14 14)"/><ellipse cx="26" cy="14" rx="3" ry="4.8" transform="rotate(30 26 14)"/><ellipse cx="14" cy="22.5" rx="3" ry="4.8" transform="rotate(-30 14 22.5)"/><ellipse cx="26" cy="22.5" rx="3" ry="4.8" transform="rotate(30 26 22.5)"/></g>`),
  carne: svg(`<path d="M25 15l8-7a3.200 3.200 0 1 1 3 4.500l-7 7z" fill="#f6ecd2" stroke="#4a2418" stroke-width="1.500"/><path d="M6 24C5 14 15 8 23 11C31 14 31 23 25 29C18 36 7 33 6 24z" fill="#a8452c" stroke="#4a2418" stroke-width="1.600"/><ellipse cx="14" cy="24" rx="7" ry="7.500" fill="#e8786a" stroke="#f8dcc0" stroke-width="2"/><circle cx="14" cy="24" r="2.300" fill="#f6ecd2"/>`),
  piedra: svg(`<g stroke="#4c535a" stroke-width="1.3" stroke-linejoin="round"><path d="M4 32l5-13 10-6 9 5 8 14z" fill="#9aa3ad"/><path d="M19 13l-3 9 6 10M9 19l7 3M28 18l-6 14" fill="none"/><path d="M19 13l9 5-6 14-6-10z" fill="#b9c1c9"/></g>`),
};
const DIBUJO_CARTA = {
  explorador: svg(`<circle cx="20" cy="20" r="13" fill="none" stroke="#f6d98a" stroke-width="2"/><path d="M20 9l4 11-4 11-4-11z" fill="#f6d98a"/><circle cx="20" cy="20" r="2" fill="#2a2440"/>`),
  monumento: svg(`<path d="M8 33h24M11 33V17M17 33V17M23 33V17M29 33V17M7 17h26L20 7z" fill="none" stroke="#f6d98a" stroke-width="2" stroke-linejoin="round"/>`),
  invento: svg(`<path d="M14 27h12M16 31h8M20 6a9 9 0 0 0-5.4 16.2c1 .9 1.6 2 1.6 3.3h7.6c0-1.3.6-2.4 1.6-3.3A9 9 0 0 0 20 6z" fill="none" stroke="#f6d98a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`),
  monopolio: svg(`<ellipse cx="20" cy="27" rx="11" ry="4.5" fill="none" stroke="#f6d98a" stroke-width="2"/><ellipse cx="20" cy="20" rx="11" ry="4.5" fill="none" stroke="#f6d98a" stroke-width="2"/><ellipse cx="20" cy="13" rx="11" ry="4.5" fill="#f6d98a"/>`),
  carreteras: svg(`<path d="M13 34l4-28h6l4 28z" fill="none" stroke="#f6d98a" stroke-width="2" stroke-linejoin="round"/><path d="M20 10v5M20 19v5M20 28v4" stroke="#f6d98a" stroke-width="2"/>`),
};

// Ilustraciones de public/: si falta el archivo, los imperios de fantasía muestran su lámina provisoria (laminas.js);
// en los demás casos la imagen se quita y queda el dibujo de siempre.
window.__sinImagen = sinImagen;
const foto = (src, clase = 'arte') => `<img class="${clase}" src="${fuente(src)}" alt="" draggable="false" onerror="__sinImagen(this)">`;
const arteRes = r => ICONOS[r] + foto(`/iconos/${r}.png`, 'arte item');
// La carta ilustrada de antes: queda solo en Assets, para comparar.
const arteAntes = r => ICONOS[r] + foto(`/recursos/${r}.jpeg`);
// Cada carta de evolución tiene una ilustración por civilización.
const LAMINA = { explorador: 'caballero', monumento: 'monumento', carreteras: 'carreteras', invento: 'invento', monopolio: 'monopolio' };
const lamina = (tipo, civ) => (LAMINA[tipo] && civ ? `/cartas/${LAMINA[tipo]}-${civ}.jpeg` : null);
const BONOS_ASSETS = { ruta: 'Mayor Ruta Comercial', ejercito: 'Mayor Ejército', puerto: 'Mayor Puerto' };
const SECCIONES_CARTAS = ['materiales', ...Object.keys(CARTAS), ...Object.keys(BONOS_ASSETS)];
const arteCarta = (tipo, civ) => DIBUJO_CARTA[tipo] + (lamina(tipo, civ) ? foto(lamina(tipo, civ)) : '');
// En la partida, los tesoros se ven como figuras en 3D: la foto de la pieza en el color del jugador. El dibujo queda de reserva.
const arteTes = (tipo, p) => (DIBUJO_CARTA[tipo] || '') + figura(tipo, p.civ, colorDe(p));
// La misma figura, viva y girando: encender() la pone en marcha.
const figuraViva = (tipo, p) => `<span class="figviva">${arteTes(tipo, p)}<canvas data-tesoro="${tipo}|${p.civ}" data-gira aria-hidden="true"></canvas></span>`;
// Icono chico de un material (costos, puertos, comercio): el PNG de public/iconos, o el dibujo si falta.
const mini = r => `<i class="mi" title="${RES_INFO[r].nombre}">${ICONOS[r]}${foto(`/iconos/${r}.png`, 'ico')}</i>`;
const costoHtml = (civ, tipo) => {
  const c = Object.entries(costoDe(civ, tipo));
  return c.length ? c.map(([r, n]) => mini(r).repeat(n)).join('') : 'gratis';
};
// Icono grande de un material y un lote de materiales con su cantidad.
const icono = r => `<i class="mi g" title="${RES_INFO[r].nombre}">${ICONOS[r]}${foto(`/iconos/${r}.png`, 'ico')}</i>`;
const loteHtml = lote => RES.filter(r => lote[r] > 0).map(r => `<span class="lote">${icono(r)}<b>×${lote[r]}</b></span>`).join('');
// Un recurso como carta chica, con su ilustración y su nombre: se usa al comerciar.
const loteTexto = lote => { const l = RES.filter(r => lote[r] > 0).map(r => `${lote[r]} ${RES_INFO[r].nombre.toLowerCase()}`); return l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}` : l[0] || 'nada'; };
const sumaDe = lote => RES.reduce((s, r) => s + (lote[r] || 0), 0);
// Dibujos chicos de línea para las tarjetas de jugadores.
const glifo = cuerpo => `<svg class="gl" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${cuerpo}</svg>`;
const GL = {
  mano: glifo('<path d="M7.500 6.800 6 2.500l2.300 1L10 2l1.700 1.500 2.300-1-1.500 4.300C16.500 9 18 12 17.500 15c-.4 2.400-3 3-7.500 3s-7.100-.6-7.500-3C2 12 3.500 9 7.500 6.800zM7 7.200h6"/>'),
  carta: glifo('<path d="M3 9.500V8a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v1.500M3 9.500V16h14V9.500zM8.300 8.200h3.400v3.600H8.300z"/>'),
  espada: glifo('<path d="M15.5 2.5l2 2-9 9-2.5.5.5-2.5zM4.5 11.5l4 4M3 17l2.5-2.5"/>'),
  ruta: glifo('<path d="M3 16c3-1 2-5 5-6s3-4 4.5-6M12.5 4l4-1.5-1 4"/><circle cx="3" cy="16" r="1.2"/>'),
  camino: glifo('<path d="M6 17l2-14h4l2 14zM10 5.5v2M10 10v2M10 14.5v1.5"/>'),
  aldea: glifo('<path d="M3.5 9.5L10 4l6.5 5.5V17h-13zM8.5 17v-4h3v4"/>'),
  ciudad: glifo('<path d="M2.5 17V9l3-2.5 3 2.5v8M8.5 17V5.5L13 3l4.5 2.5V17zM11.5 8h3M11.5 11.5h3"/>'),
};
// Dibujos de los botones grandes del panel: tirar dados, comprar y comerciar.
const BOTON = {
  dados: svg(`<g stroke="#3b2f1c" stroke-width="1.4" stroke-linejoin="round"><rect x="3" y="14" width="19" height="19" rx="4" fill="#fff8e6" transform="rotate(-12 12.5 23.5)"/><rect x="19" y="6" width="18" height="18" rx="4" fill="#f6d98a" transform="rotate(14 28 15)"/></g><g fill="#3b2f1c"><circle cx="8.5" cy="20.5" r="1.7"/><circle cx="12.5" cy="23.5" r="1.7"/><circle cx="16.5" cy="26.5" r="1.7"/><circle cx="25" cy="11.5" r="1.6"/><circle cx="31" cy="18.5" r="1.6"/><circle cx="31.5" cy="11" r="1.6"/><circle cx="24.5" cy="19" r="1.6"/></g>`),
  comprar: svg(`<g stroke="#3b2413" stroke-width="1.4" stroke-linejoin="round"><path d="M14 12c-6 5-9 11-9 16 0 6 5 8 13 8s13-2 13-8c0-5-3-11-9-16z" fill="#b27a3c"/><path d="M13 6h10l-1.5 6h-7z" fill="#8a5a2b"/><path d="M12.5 12h11" stroke="#f6d98a" stroke-width="2.2" stroke-linecap="round"/></g><circle cx="30" cy="27" r="7.5" fill="#f6d98a" stroke="#8a6a12" stroke-width="1.6"/><path d="M30 23v8M27.5 25.5c0-1.5 5-1.5 5 0s-5 1.5-5 3 5 1.500 5 0" fill="none" stroke="#8a6a12" stroke-width="1.4" stroke-linecap="round"/>`),
  // Los de la disposición flotante: una obra con su martillo y una balanza.
  obra: svg(`<g stroke="#2a1a0c" stroke-width="1.4" stroke-linejoin="round"><path d="M6 20h20v14H6z" fill="#f4e4bd"/><path d="M3 21 16 9l13 12z" fill="#d8583c"/><path d="M12.5 34v-8h7v8z" fill="#8a5a2b"/><g transform="rotate(38 28 20)"><path d="M26.4 14h3.4v21h-3.4z" fill="#c98f4a"/><path d="M21 7h11.5l3 3.5-3 3.5H21z" fill="#cfd6dc"/></g></g>`),
  balanza: svg(`<g stroke="#2a1a0c" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"><path d="M18.5 7h3v24h-3z" fill="#e3a836"/><path d="M11 31h18v4H11z" fill="#c98f4a"/><path d="M5 9.5h30v3H5z" fill="#f2c84b"/><circle cx="20" cy="7" r="3" fill="#ffe7a6"/><path d="M8 12.5 3 23M8 12.5 13 23M32 12.5 27 23M32 12.5 37 23" stroke="#f6d98a" fill="none"/><path d="M4.5 22.5 8 17.5l3.5 5z" fill="#6cc26a"/><path d="M28.5 18h7v4.5h-7z" fill="#e8743a"/><path d="M2 23h12c0 4-2.5 5.5-6 5.5S2 27 2 23zM26 23h12c0 4-2.5 5.5-6 5.5S26 27 26 23z" fill="#e3a836"/></g>`),
  comerciar: svg(`<g fill="none" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 14h24" stroke="#f6d98a"/><path d="M24 7l7 7-7 7" stroke="#f6d98a"/><path d="M34 27H10" stroke="#7fc4ee"/><path d="M16 20l-7 7 7 7" stroke="#7fc4ee"/></g>`),
};
const PARLANTE = si => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" fill-opacity="0.25"/>${si ? '<path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.7a7.5 7.5 0 0 1 0 10.6"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
// Formas de acomodar la pantalla de la partida en una computadora (ver pantalla.css). La primera es la que viene puesta.
// Solapas de Assets. Las que juntan varias páginas llevan la lista; 'futuros:x' es una clase de skin.
const SOLAPAS = [
  ['modelos', 'Modelos', [['piezas', 'Piezas del juego'], ['futuros:hex', 'Hexágonos'], ['futuros:cons', 'Construcciones'], ['futuros:cam', 'Caminos'], ['futuros:via', 'Caminantes'], ['futuros:bloq', 'Amenazas'], ['futuros:pue', 'Puertos'], ['futuros:dados', 'Dados'], ['fichas', 'Monedas']]],
  ['animaciones', 'Animaciones', [['nacer', 'Construir'], ['puertos', 'Puertos'], ['mudanza', 'Mover la amenaza'], ['logros', 'Logros animados'], ['conquista', 'Conquista'], ['tesoros', 'Tesoros']]],
  ['cartas', 'Cartas'], ['mano', 'Opciones de mano'], ['caritas', 'Reacciones'], ['pantalla', 'Pantalla de partida'], ['claridad', 'Mapa más claro'], ['mares', 'Mares'], ['sonidos', 'Sonidos'], ['portadas', 'Portada del juego'], ['lcuenta', 'Logros de cuenta'], ['propuestas', 'Propuestas'], ['mercado', 'Mercado', [['mercado', 'Control de mercado'], ['testeo', 'Testear mercado']]],
  ['desestimados', 'Desestimados', [['escenas', 'Escenas'], ['marcos', 'Marcos 3D'], ['dadosviejos', 'Dados exagerados']]],
];
const DISPOSICIONES = [
  ['flotante', 'Flotante', 'Las herramientas a la izquierda, Comprar y Comerciar en dos hexágonos grandes y Terminar turno abajo a la derecha. Es la que viene puesta.'],
  ['esquinas', 'Esquinas', 'Tu mano abajo a la izquierda y las acciones a la derecha. El medio queda libre.'],
  ['barra', 'Barra', 'Todo en una sola fila finita, abajo.'],
  ['lateral', 'Columna', 'Una columna a la derecha, de arriba a abajo. Deja libre todo el alto del mapa, a cambio de ancho.'],
  ['clasica', 'Clásica', 'El panel grande de antes, con la guarda del imperio. Para monitores altos.'],
];
// Los sonidos más fuertes de los mapas: archivo, mapa, qué es, volumen fuerte y bajo, que los deja parejos con la música.
const FUERTES_MAPA = [
  ['mar-pez-grito', 'Fondo del océano', 'El grito del pez', 1, 0.22], ['mar-maullido-largo', 'Mesa', 'El maullido largo', 0.95, 0.32], ['mar-pantano-grave', 'Pantano', 'El gruñido del fondo', 1, 0.33],
  ['mar-dragon-ruge', 'Nubes', 'El rugido del dragón', 1, 0.35], ['mar-ballena-salto', 'Hielo', 'El salto de la ballena', 1, 0.37], ['mar-florece', 'Flor', 'Florece todo', 1, 0.38],
  ['mar-volcan-erupcion', 'Lava', 'La erupción', 1, 0.41], ['mar-neon-reinicio', 'Neón', 'El reinicio', 1, 0.45], ['mar-tortuga-hogar', 'Tortuga', 'El llamado al hogar', 1, 0.48],
];
const BARCO = `<svg class="barco" viewBox="0 0 40 30" aria-hidden="true"><path d="M4 20h32l-5 7H9z" fill="#7a5a3a" stroke="#2c241a" stroke-width="1.2"/><path d="M20 3v17" stroke="#2c241a" stroke-width="1.6"/><path d="M21.5 4.5c7 2 9 8 9 13h-9z" fill="#f6ecd2" stroke="#2c241a" stroke-width="1.2"/><path d="M18.5 7c-5 2-7 6-7 10.5h7z" fill="#e7d9b4" stroke="#2c241a" stroke-width="1.2"/></svg>`;
const CORONA = `<svg class="corona" viewBox="0 0 60 36" aria-hidden="true"><path d="M5 31L2 8l14 11L30 3l14 16L58 8l-3 23z" fill="#f6d98a" stroke="#8a6a12" stroke-width="2" stroke-linejoin="round"/><circle cx="30" cy="3.5" r="3" fill="#e0483a"/><circle cx="2.5" cy="8" r="2.5" fill="#4fb0e0"/><circle cx="57.5" cy="8" r="2.5" fill="#4fb0e0"/></svg>`;
const BONOS = {
  ruta: { nombre: 'Mayor Ruta Comercial', min: RUTA_MIN, texto: `La tiene quien arma la cadena de caminos seguidos más larga, con un mínimo de ${RUTA_MIN}. Si otro jugador arma una más larga, se la lleva.` },
  ejercito: { nombre: 'Mayor Ejército', min: EJERCITO_MIN, masc: true, texto: `Lo tiene quien más Caballeros usó, con un mínimo de ${EJERCITO_MIN}. Si otro jugador usa más, se lo lleva.` },
  puerto: { nombre: 'Mayor Puerto', min: PUERTO_MIN, masc: true, texto: `Lo tiene quien suma más puntos en puertos, con un mínimo de ${PUERTO_MIN}: cada puerto donde tenés un pueblo vale 1 y cada puerto donde tenés una ciudad vale 2 (tres pueblos en tres puertos, o una ciudad y un pueblo en dos). Si otro jugador suma más, se lo lleva.` },
};
const pips = n => (n ? 6 - Math.abs(7 - n) : 0);
const ceroSel = () => Object.fromEntries(RES.map(r => [r, 0]));

export function crearUI(h) {
  const raiz = document.getElementById('ui');
  raiz.innerHTML = '<div id="jugadores"></div><div id="lateral"></div><div id="memo"></div><div id="panel"></div><div id="tirada"></div><div id="avisos"></div><div id="vuelos"></div><div id="logro"></div><div id="descubre" data-a="descubrecerrar"></div><div id="revela"></div><div id="centro"></div><div id="turno"></div><div id="sorteo"></div><div id="capa"></div><div id="victoria"></div><div id="ayudajuego"></div><button id="ayudaboton" data-a="ayudajuego" data-v="si" title="Cómo se juega" aria-label="Ayuda: cómo se juega">?</button><button id="tuerca" data-a="info" data-v="reg" title="Registro, logros, cartas, mapa, reglas y terminar la partida">' + TUERCA + '</button>';
  const $ = id => document.getElementById(id);
  const momentos = crearMomentos(raiz);
  crearCompleta(raiz);
  // Pantalla chica (celular): los jugadores van en una tira arriba y no en una columna a la izquierda.
  const chica = matchMedia('(max-width: 840px), (max-height: 520px)');
  // Ubica un cartelito junto a la tarjeta de un jugador: a su derecha, o debajo (alternando la altura) si van en tira.
  const junto = (el, rc) => {
    if (chica.matches) {
      el.style.left = Math.max(4, Math.min(rc.left, innerWidth - 120)) + 'px';
      el.style.top = rc.bottom + 18 + (Math.round(rc.left / Math.max(1, rc.width)) % 2) * 30 + 'px';
    } else {
      el.style.left = rc.right + 14 + 'px';
      el.style.top = rc.top + rc.height / 2 + 'px';
    }
  };

  // Cómo se acomoda la pantalla. Queda guardado en este navegador.
  const leido = clave => { try { return localStorage.getItem(clave); } catch { return null; } };
  const guardado = (clave, valor) => { try { localStorage.setItem(clave, valor); } catch { /* sin almacenamiento */ } };
  // Esquinas era la que venía puesta: a quien la tenía guardada se le pasa a la nueva, una sola vez.
  if (!leido('imperios-panel-nuevo')) { guardado('imperios-panel-nuevo', 'si'); if (leido('imperios-panel') === 'esquinas') guardado('imperios-panel', DISPOSICIONES[0][0]); }
  let disp = DISPOSICIONES.some(([k]) => k === leido('imperios-panel')) ? leido('imperios-panel') : DISPOSICIONES[0][0];
  // En una computadora las tarjetas muestran cara, nombre y puntos: esta es la que está agrandada con el resto.
  let jugAbierta = null;
  const ponerPantalla = (cual = disp) => { raiz.dataset.disp = cual; };
  ponerPantalla();

  // Controles de música y efectos: un botón redondo que los abre. Quedan fijos arriba y no se redibujan con el resto, así se puede arrastrar el volumen.
  const barraVol = (cual, vol, off, nombre) => `<input type="range" min="0" max="100" step="1" value="${Math.round(vol * 100)}" data-vol="${cual}" title="${nombre}" aria-label="${nombre}" ${off ? 'disabled' : ''}>`;
  const audio = document.createElement('div');
  audio.id = 'audio';
  raiz.appendChild(audio);
  let audioAbierto = false;
  const pintarAudio = () => {
    const m = sonido.musica, enPartida = !!e && !enInicio, suena = !(m.apagada && sonido.callado);
    audio.classList.toggle('abierto', audioAbierto);
    audio.innerHTML = `<button class="abreaudio${audioAbierto ? ' on' : ''}" data-a="audioabrir" aria-expanded="${audioAbierto}" aria-label="Música y efectos" title="Música y efectos">${PARLANTE(suena)}</button>
      <div class="perillas"><button data-a="musica" class="${m.apagada ? '' : 'on'}" title="Prender o apagar la música"><b>Música</b><span>${m.apagada ? 'apagada' : 'prendida'}</span></button>
      ${barraVol('musica', m.volumen, m.apagada, 'Volumen de la música')}
      <div class="efe"><button data-a="sonido" class="${sonido.callado ? '' : 'on'}" title="Prender o apagar los efectos"><b>Efectos</b></button>
      ${barraVol('efectos', sonido.volumen, sonido.callado, 'Volumen de los efectos')}</div>${enPartida ? '<button class="masajustes" data-a="info" data-v="ajustes"><b>Más ajustes</b></button>' : ''}</div>`;
  };
  setTimeout(pintarAudio);
  // Se cierra solo al tocar afuera o con Escape.
  const cerrarAudio = () => { if (audioAbierto) { audioAbierto = false; pintarAudio(); } };
  window.addEventListener('pointerdown', ev => { if (!audio.contains(ev.target)) cerrarAudio(); }, true);
  window.addEventListener('keydown', ev => { if (ev.key === 'Escape') cerrarAudio(); });
  // Las mismas barras están arriba y en la tuerca. Mientras se arrastra una, la capa no se redibuja.
  let arrastrando = false, capaPendiente = false;
  raiz.addEventListener('input', ev => {
    vestibulo.escribir(ev.target);
    const cual = ev.target.dataset.vol;
    if (!cual) return;
    (cual === 'musica' ? sonido.musica : sonido).fijar(ev.target.value / 100);
    for (const i of raiz.querySelectorAll(`[data-vol="${cual}"]`)) if (i !== ev.target) i.value = ev.target.value;
  });
  raiz.addEventListener('change', ev => { if (ev.target.dataset.vol === 'efectos') sonido.ver(); });
  raiz.addEventListener('pointerdown', ev => { if (ev.target.dataset.vol) arrastrando = true; });
  for (const que of ['pointerup', 'pointercancel']) window.addEventListener(que, () => {
    if (!arrastrando) return;
    arrastrando = false;
    if (capaPendiente) { capaPendiente = false; setTimeout(pintarCapa); }
  });

  let e = null, ctx = null;
  // Mientras se abre un cofre, lo que salió no se cuenta en ningún lado: cuántos tesoros se muestran, o null si van todos.
  let aLaVista = null, llega = null;
  const susCartas = p => (aLaVista !== null && p.id === YO && e.fase !== 'fin' ? p.cartas.slice(0, aLaVista) : p.cartas);
  const susPuntos = (id, ocultos = true) => { const p = e.jugadores[id]; return puntos(e, id, ocultos) - (ocultos ? p.cartas.filter(c => c.tipo === 'monumento').length - susCartas(p).filter(c => c.tipo === 'monumento').length : 0); };
  let enInicio = true, civElegida = 'egipto', favCiv = 'egipto';
  // El imperio y el color preferidos se eligen en "Tu isla" y quedan en este navegador: con ellos se entra a cada sala. Lo que se cambia adentro vale para esa partida.
  try { const g = localStorage.getItem('imperios-civ'); if (Object.hasOwn(CIVS, g)) favCiv = civElegida = g; } catch { /* sin almacenamiento */ }
  const elegirCiv = v => { civElegida = favCiv = v; try { localStorage.setItem('imperios-civ', v); } catch { /* sin almacenamiento */ } };
  // elegirRecurso: carta que espera que se elijan materiales ({ tipo: 'invento' | 'monopolio', sel: [] }).
  let comercio = null, ayuda = false, elegirRecurso = null, aviso = '';
  let manoPrevia = {};
  let plegado = { reg: false, tir: false, mapa: true, cartas: true }, detalle = null, descarte = null;
  // Assets: pestaña abierta, panel minimizado, secciones plegadas y lo elegido en Modelos.
  const as = { pag: 'piezas', min: false, cerradas: new Set(), zona: 'todo', tipo: 'hex', mat: 'bosque', civ: 'todos', sel: null, marco: 'muertos', escena: 'muertos', mud: 'incendio', mar: 'tortuga', mano: 'caballeros', ficha: 'todas', fichafoco: 'isla', ruta: 'china', pue: 'nuevos', pueciv: 'egipto', puemar: 'actual', nace: 'muertos', nacetipo: 'ciudad', nacemodo: 'nueva', sub: {}, prop: 'todas', cl: { ver: 'mapa', terreno: 'poco', marcas: 'todo', nombres: 'si', hex: 'base', mar: 'actual' } };
  // En pantallas chicas el panel arranca minimizado, para que se vea el mapa.
  const abrirClaridad = () => { as.min = innerWidth < 760 || innerHeight < 500; h.muestra('claridad', { ...as.cl, nueva: true }); };
  const porImperio = () => ['cons', 'cam', 'via'].includes(as.tipo);
  const verPuerto = (desde = 1) => { if (innerWidth < innerHeight || innerHeight < 500) { as.min = true; pintarCapa(); } h.muestra('puertoisla', { civ: as.pueciv, mar: as.puemar, desde }); };
  const verFuturos = () => { as.sel = null; h.muestra(as.tipo, as.tipo === 'pue' ? as.pue : porImperio() ? as.civ : as.mat); };
  const verNacer = () => h.muestra('aparicion', { civ: as.nace, tipo: as.nacetipo, modo: as.nacemodo, sonido: as.nacesonido });
  const verFichas = (nueva, mirar = nueva) => (as.ficha === 'todas' ? h.muestra('fichas') : h.muestra('fichaisla', { civ: as.ficha === 'actual' ? null : as.ficha, foco: as.fichafoco, nueva, mirar }));
  function elegirFicha(v) { const deTodas = as.ficha === 'todas'; as.ficha = v; sonido.clic(); verFichas(deTodas); pintarCapa(); }
  function elegirMuestra(id) {
    if (enAssets && as.pag === 'fichas') { if (as.ficha === 'todas') elegirFicha(id); return; }
    // En "Mover bandidos", tocar una casilla los manda ahí.
    if (enAssets && as.pag === 'mudanza') { h.muestra('mudar', Number(id.replace('casilla-', ''))); return; }
    if (!enAssets || as.pag !== 'futuros') return;
    const repite = as.sel === id;
    as.sel = id;
    sonido.clic();
    // En la vista de todos los imperios, tocar uno abre su comparación.
    if (porImperio() && as.civ === 'todos') { as.civ = id; verFuturos(); }
    else if (as.tipo === 'dados') h.probarDados(id);
    else if (repite) verFuturos();
    else h.muestra('pieza', id);
    pintarCapa();
  }
  let victimaSel = null, saqueo = null, desdeRobo = null, enAssets = false, assetsVar = 'a', repisaMin = true;
  let firmaRepisa = '', repisaVista = '', repisaSabida = false, ofertaMin = false, cancionDe = null;
  // nomas: en "¿Terminás el turno?" se marcó no preguntar más. Se guarda recién al terminar.
  let nomas = false;
  let confirmar = null, turnoLogro = 0, formado = null;
  // Modales del juego: información (tuerca), construir y la ficha de un logro.
  let info = null, salirConf = false, construir = false, bonoModal = null;
  let fotoDet = { clave: '', src: null }, turnoAviso = 0, sorteoPend = false, turnoSorteo = 0;
  // Sorteo de inicio: cada jugador muestra sus dos dados, uno tras otro, y se marca quién empieza.
  // Quien mira tira los suyos con el botón de su fila; los demás aparecen a medida que tiran.
  const sorteoVisto = new Set();
  function pintarSorteo() {
    const s = e.sorteo, n = e.jugadores.length;
    const listo = s.gana !== null;
    const filas = e.jugadores.map((p, i) => {
      const t = s.tiros[i];
      // Los dados ruedan solo la primera vez que se ve esa tirada, no en cada redibujo.
      const clave = s.ronda + ':' + i;
      // Tras un empate siguen solo los que empataron: el resto queda atenuado con lo que sacó.
      const fuera = s.vivos && !s.vivos.includes(i);
      const nueva = t && !fuera && !sorteoVisto.has(clave);
      if (t) sorteoVisto.add(clave);
      const toca = !t && !listo && i === YO;
      return `<div class="fila${fuera ? ' fuera' : ''}${i === s.gana ? ' gana' : ''}${t ? ' ver' + (nueva ? '' : ' quieta') : ''}${toca ? ' toca' : ''}" style="--c:${colorDe(p)};--i:${i};--n:${n}">
        ${cara(p, 'cara chica')}<b>${p.id === YO ? 'Vos' : p.nombre}</b>
        ${toca ? '<button class="principal" data-a="sorteo"><b>Tirar dados</b></button>'
    : `<span class="dados"><span>${t ? t[0] : ''}</span><span>${t ? t[1] : ''}</span></span><em>${t ? t[0] + t[1] : ''}</em>`}
      </div>`;
    }).join('');
    const g = listo ? e.jugadores[s.gana] : null;
    const el = $('sorteo');
    el.innerHTML = `<div class="marco${listo ? ' listo' : ''}" style="--n:${n}"><small>Sorteo de inicio</small><h2>El que saca más, empieza</h2>
      ${s.ronda > 1 && !listo ? `<div class="empate">Empate en lo más alto: tiran de nuevo ${s.vivos.map(i => (i === YO ? 'vos' : e.jugadores[i].nombre)).join(' y ')}</div>` : ''}${filas}
      <p style="--c:${g ? colorDe(g) : '#f6d98a'}">${g ? (g.id === YO ? 'Empezás vos' : `Empieza ${g.nombre}`) : '&nbsp;'}</p></div>`;
    el.className = 'visible';
  }
  const colaLogros = [];
  // La lámina de un logro perdido arde y se deshace. quien: a manos de quién pasó, o null si quedó vacante.
  // En la partida, el nombre del jugador, igual que en su tarjeta. Las muestras de Assets no tienen jugadores: ahí va el imperio.
  const comoVos = (j, est = e) => (j.id === YO ? 'Vos' : e && est === e ? quienEs(j) : j.nombre);
  // La carta de un logro conseguido.
  function tarjetaLogro(est, k, quien, previo) {
    // Si el logro ya era de otro, se muestra el relevo: quién lo pierde y quién se lo queda.
    const cambia = previo && previo.id !== quien.id;
    const cuanto = k === 'ruta' ? `${rutaMasLarga(est, quien.id)} caminos seguidos` : k === 'puerto' ? `${puntosPuerto(est, quien.id)} puntos en puertos` : `${quien.exploradores} caballeros jugados`;
    return `<div class="galardon" role="status" style="--c:${colorDe(quien)}">
      <i class="rayos"></i>
      <div class="placa">
        <div class="cuadro">${foto(`/bonos/${k}-${quien.civ}.jpeg`, 'lam')}<i class="brillo"></i>
          <div class="titulo"><small>${BONOS[k].masc ? 'Lo' : 'La'} ${quien.id === YO ? 'ganaste vos' : `ganó ${comoVos(quien, est)}`}</small><h2>${BONOS[k].nombre}</h2><b>${cuanto}</b></div>
        </div>
        <div class="sello"><strong>+2</strong><span>puntos</span></div>
      </div>
      <div class="relevo">
        ${cambia ? `<span class="deja" style="--c:${colorDe(previo)}">${cara(previo, 'cara')}<b>${comoVos(previo, est)}</b><em>−2</em></span><svg viewBox="0 0 30 22" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11h23M18 3l8 8-8 8"/></svg>` : ''}
        <span class="toma">${cara(quien, 'cara')}<b>${comoVos(quien, est)}</b></span>
      </div>
      <i class="fogonazo"></i>
    </div>`;
  }
  // La primera carta tarda en dibujarse: se arma una casi invisible antes de que haga falta.
  let tibia = false;
  function entibiar(est) {
    if (tibia) return;
    // Con la cuenta del comienzo en pantalla se notaría el tirón.
    if (raiz.classList.contains('contando')) { setTimeout(() => { if (e && !enInicio) entibiar(e); }, 700); return; }
    tibia = true;
    const el = document.createElement('div'), [x, y] = est.jugadores;
    el.className = 'entibia'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = tarjetaLogro(est, 'ruta', x, y).replace(' role="status"', '');
    document.body.append(el);
    setTimeout(() => el.remove(), 2500);
  }
  function perder(el, k, civ, quien, est = e) {
    const b = BONOS[k];
    el.innerHTML = `<div class="quema" role="status"><canvas width="640" height="560"></canvas><h2>Perdiste ${b.masc ? 'el' : 'la'} ${b.nombre}</h2><p>${quien ? `${cara(quien, 'cara chica')}Ahora es de ${comoVos(quien, est)}` : 'Por ahora no es de nadie'}</p></div>`;
    el.className = 'visible perdido';
    quemar(el.querySelector('canvas'), fuente(`/bonos/${k}-${civ}.jpeg`));
    sonido.quema();
  }
  const nuevoComercio = () => ({ da: ceroSel(), rec: ceroSel(), msg: '' });
  // Lo que todavía se puede hacer en el turno, para avisar antes de terminarlo.
  // Contraoferta que se está armando: da es lo que entregás y rec lo que pedís. Vale solo para la oferta n.
  let contra = null, contraMandada = null;
  const pendientesDeTurno = () => {
    const p = ctx.puede;
    return [p.ciudad ? 'ciudad' : '', p.aldea ? 'aldea' : '', p.camino ? 'camino' : '', p.carta ? 'carta' : '', ctx.jugables.length ? 'tesoro' : ''].filter(Boolean);
  };
  // Se puede comerciar si alcanza para el banco o si hay algo para ofrecerle a un rival que tenga recursos.
  const puedeComerciar = () => ctx.puede.comercio && (RES.some(r => e.jugadores[YO].res[r] >= tasa(e, YO, r)) || (totalRes(e.jugadores[YO]) > 0 && e.jugadores.some(p => p.id !== YO && totalRes(p) > 0)));
  // No queda absolutamente nada para hacer: ni construir, ni cartas para comprar o jugar, ni cambios con el banco o con los rivales.
  const sinAcciones = () => ctx.puede.terminar && !ctx.modo && !pendientesDeTurno().length && !puedeComerciar();
  // Alcanzan los recursos pero no se puede poner: hay que decir por qué, para que no parezca una falla.
  const frenada = t => ctx.puede.terminar && !ctx.puede[t] && puedePagar(e.jugadores[YO], costoDe(e.jugadores[YO].civ, t)) ? traba(e, YO, t) : null;
  const PORQUE = {
    aldea: { corto: 'Sin lugar', lugar: ['Te alcanza para un pueblo, pero no tenés dónde ponerlo.', 'Tiene que tocar un camino tuyo y quedar al menos a dos caminos de cualquier otro pueblo o ciudad. Hacé más caminos para llegar a un cruce libre.'], limite: ['Ya pusiste todos tus pueblos.', 'Convertí uno en ciudad y vas a poder fundar otro.'] },
    ciudad: { corto: 'Sin pueblo', lugar: ['Te alcanza para una ciudad, pero no tenés un pueblo para mejorar.', 'Las ciudades se construyen sobre un pueblo tuyo: primero fundá otro.'], limite: ['Ya construiste todas tus ciudades.', 'No te quedan más piezas de ciudad.'] },
    camino: { corto: 'Sin lugar', lugar: ['Te alcanza para un camino, pero no tenés dónde ponerlo.', 'Tiene que salir de un pueblo, una ciudad o un camino tuyo, y no quedan bordes libres al lado.'], limite: ['Ya pusiste todos tus caminos.', 'No te quedan más piezas de camino.'] },
    carta: { corto: 'Agotados', mazo: ['No quedan tesoros.', 'Ya se abrieron todos los cofres de esta partida.'] },
  };
  const cortoDe = (t, m) => m === 'limite' ? 'Sin piezas' : PORQUE[t].corto;
  // Qué pieza frenada se explica en la ventana de comprar.
  let porque = null;
  // En el panel se avisa solo lo del pueblo sin lugar: es lo que más desconcierta.
  const avisoLugar = () => !ctx.modo && frenada('aldea') === 'lugar' ? 'Te alcanza para un pueblo, pero no tenés lugar: hacé más caminos.' : '';
  const guiaTurno = () => avisoLugar() ? avisoLugar() : sinAcciones() ? 'No te queda nada por hacer: terminá el turno.'
    : ctx.puede.terminar && !ctx.modo && !pendientesDeTurno().length ? 'Todavía podés comerciar, o terminar el turno.' : ctx.pista;
  // YO es el lugar de quien mira este navegador entre los jugadores de la partida.
  let YO = 0;
  // Menú de salas: lo que informa el servidor y lo que se está escribiendo.
  let menu = 'casa', lobby = { conectado: false, salas: [], sala: null, tu: null, direcciones: [] }, avisoSala = '', avisoBien = false;
  let miNombre = '';
  // Ventana abierta en "Con amigos" (null, 'crear', 'buscar' o, dentro de una sala propia, 'sumar') y lo elegido para la sala nueva.
  let ventanaSala = null, cuentaInicio = 0;
  // Código de la sala a la que lleva un enlace de invitación (?sala=1234), o null.
  let salaInvitada = (new URLSearchParams(location.search).get('sala') || '').match(/^\d{4}$/)?.[0] || null;
  const olvidarInvitacion = () => { if (salaInvitada) { salaInvitada = null; history.replaceState(null, '', location.pathname); } };
  // Opciones de la partida que se eligen en el menú. Entre partidas se recuerdan solo los logros: los puntos y el tiempo arrancan en 10 y 90.
  let opciones = opcionesDe(null);
  try { opciones = opcionesDe({ logros: JSON.parse(localStorage.getItem('imperios-opciones') || 'null')?.logros }); } catch { /* sin almacenamiento */ }
  // Color elegido (null: el del imperio).
  let avisoReglas = '', colorElegido = null, favColor = null;
  try { const c = localStorage.getItem('imperios-color'); if (COLORES[c]) colorElegido = favColor = c; } catch { /* sin almacenamiento */ }
  const miColor = () => colorElegido || COLOR_DE_CIV[civElegida];
  const preferido = () => { const civ = civCerrada(favCiv) ? Object.keys(CIVS)[0] : favCiv; return { civ, color: favColor || COLOR_DE_CIV[civ] }; };
  // Skins propios (con /admin): hexágonos, dados y bandidos. Se recuerdan en este navegador.
  // skinTab: grupo abierto en el selector (null: cerrado).
  let skins = null, skinTab = null;
  try { skins = skinsDe(JSON.parse(localStorage.getItem('imperios-skins') || 'null')); } catch { /* sin almacenamiento */ }
  if (miCuenta.yo) skins = skinsDe(miCuenta.yo.skins);
  // Con cuenta se usa lo que uno tiene. Sin cuenta, todo o nada según /admin.
  const conSkins = () => !!miCuenta.yo || desbloqueado();
  const suyo = id => (miCuenta.yo ? miCuenta.tiene(id) : desbloqueado());
  const civCerrada = civ => (miCuenta.yo ? !puedeCiv(civ, miCuenta.tiene) : civBloqueada(civ));
  // El muestrario no se menciona siquiera a quien no puede abrirlo.
  const puedeAssets = () => desbloqueado() || (!!miCuenta.yo && miCuenta.yo.rol === 'admin');
  const misSkins = () => (conSkins() ? skins : null);
  // Skins de los bots, también con /admin: uno por bot, en el orden en que aparecen. En una sala valen los del anfitrión.
  // skinDuenio: de quién se están eligiendo: 'yo' o el número de bot (0 a 2).
  let skinsBots = [null, null, null], skinDuenio = 'yo';
  try { const g = JSON.parse(localStorage.getItem('imperios-skins-bots') || '[]'); skinsBots = skinsBots.map((_, i) => skinsDe(g[i])); } catch { /* sin almacenamiento */ }
  const misSkinsBots = () => (desbloqueado() ? skinsBots : null);
  // Las mismas skins para todos: en una sala propia, valen las del anfitrión. Se recuerda para la próxima sala.
  let impone = { si: false };
  try { const g = JSON.parse(localStorage.getItem('imperios-impone') || '{}'); impone = { si: g.si === true }; } catch { /* sin almacenamiento */ }
  let enSala = null;
  // A quién se invita en cuanto esté creada la sala.
  let convidado = null;
  const soyAnfitrion = () => menu === 'salas' && !!lobby.sala && lobby.sala.anfitrion === lobby.tu;
  // Las condiciones de una sala con gente no se tocan: el anfitrión arma los cambios en un borrador, los propone, y valen si aceptan todos.
  let borrador = null;
  const conAlguien = () => soyAnfitrion() && lobby.sala.jugadores.length > 1;
  const quiere = () => { const s = lobby.sala; return { op: opcionesDe(borrador ? borrador.op : s.op), impone: borrador ? borrador.impone : !!s.impone }; };
  const imponiendo = () => soyAnfitrion() && quiere().impone;
  const DE_TODOS = GRUPOS.filter(g => !['retrato', 'puerto'].includes(g.id));
  // Qué cambia entre la sala como está y lo que se propone, en palabras.
  function cambiosDe(s, p) {
    const a = opcionesDe(s.op), b = opcionesDe(p.op), l = [], nom = k => BONOS[k].nombre;
    if (a.jugadores !== b.jugadores) l.push(`Se juega <b>de a ${b.jugadores}</b>, en vez de a ${a.jugadores}.`);
    if (a.meta !== b.meta) l.push(`Se gana con <b>${b.meta} puntos</b>, en vez de ${a.meta}.`);
    if (a.segundos !== b.segundos) l.push(`Turnos de <b>${b.segundos} segundos</b>, en vez de ${a.segundos}.`);
    for (const k of b.logros.filter(x => !a.logros.includes(x))) l.push(`Se suma el logro <b>${nom(k)}</b>.`);
    for (const k of a.logros.filter(x => !b.logros.includes(x))) l.push(`Se saca el logro <b>${nom(k)}</b>.`);
    if (!!s.impone !== !!p.impone) l.push(p.impone ? '<b>Las mismas skins para todos</b>: las del anfitrión.' : '<b>Cada uno ve sus propias skins</b>, en vez de las del anfitrión.');
    if (p.impone) for (const g of DE_TODOS) { const de = skinDe(s.impone ? s.aspecto : null, g.id), v = skinDe(p.aspecto, g.id); if (de !== v) l.push(`${g.nombre}: <b>${v ? v.nombre : 'Original'}</b>${s.impone ? `, en vez de ${de ? de.nombre : 'Original'}` : ''}.`); }
    return l;
  }
  // Lo que el anfitrión cambió y todavía no propuso.
  function sinProponer() {
    if (!conAlguien() || lobby.sala.propuesta) return null;
    const p = { ...quiere(), aspecto: misSkins() };
    return cambiosDe(lobby.sala, p).length ? p : null;
  }
  // La sala quedó como estaba: el aspecto para todos vuelve a ser el que aceptaron.
  function soltarBorrador() {
    borrador = null;
    const s = lobby.sala;
    if (soyAnfitrion() && s.impone && cambiosDe(s, { op: s.op, impone: true, aspecto: misSkins() }).length) ponerSkins(skinsDe({ ...s.aspecto, retrato: (skins && skins.retrato) || null }));
  }
  function htmlCambio(s) {
    const lista = p => `<ul>${cambiosDe(s, p).map(x => `<li>${x}</li>`).join('')}</ul>`, p = s.propuesta;
    const pliego = (titulo, cuerpo, pie = '') => `<section class="pedidos cambio" role="status"><h3>${titulo}</h3>${cuerpo}${pie ? `<div>${pie}</div>` : ''}</section>`;
    if (!p) { const mio = sinProponer(); return mio ? pliego('Cambios sin proponer', `${lista(mio)}<p>Ya hay gente en la sala: valen solo si aceptan todos.</p>`, '<button class="avanzar" data-a="proponer">Proponer a la sala</button><button class="enlace" data-a="soltarcambios">Descartar</button>') : ''; }
    const faltan = s.jugadores.filter(j => j.asiento !== s.anfitrion && !p.aceptan.includes(j.asiento)), espera = `<p>Falta que ${faltan.length === 1 ? 'conteste' : 'contesten'}: <b>${faltan.map(j => j.nombre + (j.ausente ? ' (sin conexión)' : '')).join(', ')}</b>.</p>`;
    if (soyAnfitrion()) return pliego('Esperando que acepten', lista(p) + espera, '<button class="enlace" data-a="despropone">Retirar el cambio</button>');
    return p.aceptan.includes(lobby.tu) ? pliego('Aceptaste el cambio', lista(p) + espera) : '';
  }
  const htmlVotar = s => (!s.propuesta || soyAnfitrion() || s.propuesta.aceptan.includes(lobby.tu) ? '' : ventana({ id: `votar-${s.propuesta.id}`, titulo: 'El anfitrión quiere cambiar la sala', clase: 'chica',
    cuerpo: `<ul class="cambios">${cambiosDe(s, s.propuesta).map(x => `<li>${x}</li>`).join('')}</ul><p>Se aplica solo si aceptan todos. Si alguien dice que no, la sala sigue como estaba.</p>`,
    pie: '<div><button data-a="votar" data-v="no">No acepto</button><button class="avanzar" data-a="votar" data-v="si">Aceptar el cambio</button></div>' }));
  // El anfitrión da comienzo: cada uno confirma. venceListos: hasta cuándo, con el reloj de este equipo.
  let venceListos = 0;
  const restaListos = () => `<span class="restalistos">${Math.max(0, Math.ceil((venceListos - Date.now()) / 1000))}</span>`;
  setInterval(() => { if (lobby.sala && lobby.sala.listos) for (const x of document.querySelectorAll('.restalistos')) x.outerHTML = restaListos(); }, 500);
  const htmlListo = s => (!s.listos || soyAnfitrion() || s.listos.aceptan.includes(lobby.tu) ? '' : ventana({ id: `listo-${s.listos.id}`, titulo: '¿Empezamos la partida?', clase: 'chica',
    cuerpo: `<p><b>${s.jugadores.find(j => j.asiento === s.anfitrion).nombre}</b> quiere arrancar. Empieza cuando todos confirmen.</p><p>Tenés ${restaListos()} segundos para contestar.</p>`,
    pie: '<div><button data-a="listo" data-v="no">Todavía no</button><button class="avanzar" data-a="listo" data-v="si">Estoy listo</button></div>' }));
  const editando = () => (skinDuenio === 'yo' ? skins : skinsBots[skinDuenio]);
  // Cuántos bots puede vestir quien mira: en una sala, solo el anfitrión.
  const botsVestibles = () => (!soyAnfitrion() || lobby.sala.impone ? 0 : conAlguien() ? lobby.sala.bots : quiere().op.jugadores - 1);
  // El fondo es de quien mira: a un bot no le corresponde. El retrato es de la cuenta y se cambia solo desde el perfil.
  const gruposDe = quien => GRUPOS.filter(g => !(quien === 'yo' ? ['retrato', 'puerto'] : ['mar', 'ficha', ...Object.keys(CARITAS), 'retrato', 'puerto']).includes(g.id));
  // Lo que se ve como un botón en Personalizar: todas las caritas comparten el mismo.
  const CARAS = { id: 'caritas', nombre: 'Reacciones' };
  const pestaniasDe = quien => { const l = gruposDe(quien), i = l.findIndex(g => CARITAS[g.id]), resto = l.filter(g => !CARITAS[g.id]); if (i >= 0) resto.splice(i, 0, CARAS); return resto; };
  const pestaniaDe = que => (CARITAS[que] ? CARAS.id : que);
  const skinsAlAzar = quien => {
    const s = { hex: {} };
    for (const g of gruposDe(quien)) { const l = quien === 'yo' ? g.lista.filter(v => suyo(`${g.id}:${v.id}`)) : g.lista; if (!l.length) continue; const id = l[Math.floor(Math.random() * l.length)].id; if (TERRENOS[g.id]) s.hex[g.id] = id; else s[g.id] = id; }
    return s;
  };
  function guardarSkinsBots(lista) {
    skinsBots = lista.map(skinsDe);
    try { localStorage.setItem('imperios-skins-bots', JSON.stringify(skinsBots)); } catch { /* sin almacenamiento */ }
    pintarCapa();
  }
  // Con cuenta quedan en la cuenta; sin cuenta, en este navegador.
  function ponerSkins(s) {
    skins = s;
    if (miCuenta.yo) miCuenta.vestir(skins);
    else try { localStorage.setItem('imperios-skins', JSON.stringify(skins)); } catch { /* sin almacenamiento */ }
  }
  function guardarSkins(s) {
    if (skinDuenio !== 'yo') { guardarSkinsBots(skinsBots.map((x, i) => (i === skinDuenio ? s : x))); return; }
    ponerSkins(skinsDe({ ...s, retrato: (skins && skins.retrato) || null }));
    if (menu === 'salas' && lobby.sala) h.salas('skins', { skins });
    pintarCapa();
  }
  function elegirSkin(que, id) {
    const de = editando() || {}, s = { ...de, hex: { ...(de.hex || {}) } };
    if (TERRENOS[que]) s.hex[que] = id; else s[que] = id;
    return s;
  }
  const fotoSkin = (que, v) => (que === 'retrato' ? `<img src="${v ? `/retratos/${v.id}` : `/facciones/cara/${miCuenta.yo ? miCuenta.yo.civ : civElegida}`}.webp" alt="" loading="lazy">` : CARITAS[que] ? `<span class="lacara">${v ? caritaDe(v.id, que) : carita(que)}</span>` : `<img data-skin="${que}:${v ? v.id : 'original'}" alt="">`);
  function htmlSkins() {
    if (!skinTab || !conSkins()) return '';
    const para = imponiendo();
    const n = desbloqueado() ? botsVestibles() : 0;
    if (skinDuenio !== 'yo' && skinDuenio >= n) skinDuenio = 'yo';
    const g = pestaniasDe(skinDuenio).find(x => x.id === skinTab);
    if (!g) return '';
    const suyos = editando(), bot = skinDuenio !== 'yo';
    const puesto = skinDe(suyos, g.id);
    const nota = para ? 'Lo ven todos los jugadores de la sala, y reemplaza lo que haya elegido cada uno.' : bot ? (g.id === 'dado' ? 'Los ven todos los jugadores cuando tira este bot.' : 'Se ven al abrir la ficha de este bot. Tu tablero sigue con tus skins.') + ' El imperio de cada bot sale al azar; el número es su orden entre los bots.' : g.id === 'dado' ? 'Los ven todos los jugadores cuando te toca tirar.' : g.id === 'mar' ? 'Lo que rodea la isla. Lo ves solo vos. El kraken aparece solo en el original.' : g.id === 'ficha' ? 'Los números de tu tablero. Los ves solo vos.' : g === CARAS ? 'Elegí una por reacción; podés mezclar imperios. Las ven todos cuando las mandás desde Avisar.' : 'Los ves solo vos en tu tablero. Los demás los ven si abren tu ficha.';
    const casilla = (que, v) => `<button class="skin${v === skinDe(suyos, que) ? ' on' : ''}" aria-pressed="${v === skinDe(suyos, que)}" data-a="skin" data-v="${que}:${v ? v.id : ''}" title="${v ? v.nota : 'La de siempre.'}">${fotoSkin(que, v)}<b>${v ? CIVS[v.id].nombre : 'Original'}</b></button>`;
    // Una fila por reacción, con las que se tienen. Las que faltan se cuentan, no se muestran.
    const filasCaras = () => { let faltan = 0; const filas = GRUPOS.filter(x => CARITAS[x.id]).map(x => { const l = x.lista.filter(v => suyo(`${x.id}:${v.id}`)); faltan += x.lista.length - l.length; return `<section><h4>${CARITAS[x.id]}</h4><div>${[null, ...l].map(v => casilla(x.id, v)).join('')}</div></section>`; }).join('');
      return `<div class="eligecaras">${filas}</div>${faltan ? `<p>Te ${faltan === 1 ? 'falta 1 reacción' : `faltan ${faltan} reacciones`}. Están en tu colección.</p>` : ''}`; };
    if (g === CARAS) return marco(filasCaras());
    // Lo que todavía no se tiene va al final y no se toca: se consigue desde la colección.
    const mios = g.lista.filter(v => bot || suyo(`${g.id}:${v.id}`)), apagado = v => miCuenta.apagado(`${g.id}:${v.id}`), faltan = g.lista.filter(v => !mios.includes(v) && (!apagado(v) || miCuenta.esSuyo(`${g.id}:${v.id}`)));
    return marco(`<div class="skinslista">${[null, ...mios].map(v => `<button class="skin${v === puesto ? ' on' : ''}" aria-pressed="${v === puesto}" data-a="skin" data-v="${g.id}:${v ? v.id : ''}" title="${v ? v.nota : 'El de siempre.'}">${fotoSkin(g.id, v)}<b>${v ? v.nombre : 'Original'}</b></button>`).join('')}${faltan.map(v => `<div class="skin cerrado" title="${apagado(v) ? 'Es tuyo, pero está bloqueado por ahora' : 'Bloqueado. Se consigue en tu colección o en un cofre'}">${fotoSkin(g.id, v)}${CANDADO}<b>${v.nombre}</b><small>${apagado(v) ? 'Temporalmente bloqueado' : 'Bloqueado'}</small></div>`).join('')}</div>`);
    // Función declarada: se usa arriba.
    function marco(cuerpo) { return ventana({
      id: `skins-${skinDuenio}-${g.id}`, titulo: para ? 'Aspecto para todos' : 'Personalizar', clase: 'grande', cerrar: ['skintab', 'cerrar'],
      arriba: `<div class="solapas2">${n ? `<div class="tanda">${['yo', ...Array(n).keys()].map(d => `<button class="${d === skinDuenio ? 'on' : ''}" aria-pressed="${d === skinDuenio}" data-a="skindueno" data-v="${d}">${d === 'yo' ? 'Vos' : `Bot ${d + 1}`}${(d === 'yo' ? skins : skinsBots[d]) ? '<i></i>' : ''}</button>`).join('')}</div>` : ''}
        <div class="tanda">${pestaniasDe(skinDuenio).map(x => `<button class="${x === g ? 'on' : ''}" aria-pressed="${x === g}" data-a="skintab" data-v="${x.id}">${x.nombre}${elegidos(suyos).some(y => pestaniaDe(y.que) === x.id) ? '<i></i>' : ''}</button>`).join('')}</div></div>`,
      cuerpo: `${cuerpo}
        <p>${nota}</p>`,
      pie: `<div><button data-a="skintodo" data-v="azar">Al azar</button><button data-a="skintodo" data-v="original">Todo original</button></div><button class="avanzar" data-a="skintab" data-v="cerrar">Listo</button>`,
    }); }
  }
  // Los skins de un jugador, en su ficha.
  function skinsJugador(p) {
    const s = elegidos(p.skins);
    return s.length ? `<h4>${p.id === YO ? 'Tus skins' : 'Sus skins'}</h4><div class="skinsjug">${s.map(x => `<figure title="${x.v.nota}">${fotoSkin(x.que, x.v)}<figcaption>${x.v.nombre}<small>${x.grupo}</small></figcaption></figure>`).join('')}</div>` : '';
  }
  // Cambia una regla de la sala. Queda guardada acá para la próxima que se cree.
  function cambiarOpcion(a, v) {
    const enSala = menu === 'salas' && lobby.sala;
    if (enSala && lobby.sala.propuesta) return;
    const op = opcionesDe(enSala ? quiere().op : opciones);
    avisoReglas = '';
    if (a === 'opmesa') op.jugadores = Number(v);
    else if (a === 'opmeta') op.meta = Number(v);
    else if (a === 'opseg') op.segundos = Number(v);
    else {
      const quedan = op.logros.includes(v) ? op.logros.filter(k => k !== v) : [...op.logros, v];
      if (quedan.length < LOGROS_MIN) { sonido.error(); avisoReglas = `Tienen que quedar al menos ${LOGROS_MIN} logros. Sumá otro antes de sacar este.`; pintarCapa(); return; }
      op.logros = LOGROS.filter(k => quedan.includes(k));
    }
    sonido.clic();
    if (conAlguien()) { borrador = { op: opcionesDe(op), impone: quiere().impone }; pintarCapa(); return; }
    opciones = opcionesDe(op);
    try { localStorage.setItem('imperios-opciones', JSON.stringify(opciones)); } catch { /* sin almacenamiento */ }
    if (enSala) h.salas('opciones', { op: opciones }); else pintarCapa();
  }
  try { miNombre = localStorage.getItem('imperios-nombre') || ''; } catch { /* sin almacenamiento */ }
  // Con cuenta se juega con el nombre del perfil.
  const leerNombre = () => {
    if (miCuenta.yo) return miCuenta.yo.nombre;
    const campo = $('minombre');
    if (campo) miNombre = campo.value.trim().slice(0, 16);
    try { localStorage.setItem('imperios-nombre', miNombre); } catch { /* sin almacenamiento */ }
    return miNombre || 'Jugador';
  };
  const victimaActual = () => (ctx.elegirVictima && ctx.elegirVictima.length === 1 ? ctx.elegirVictima[0] : victimaSel);

  function cerrarCapa() {
    if (comercio && e && e.oferta && e.oferta.de === YO) h.cancelarOferta();
    // Lo de arriba se cierra primero: la ficha de un logro puede estar abierta sobre la información.
    if (bonoModal) bonoModal = null;
    else { comercio = null; ayuda = false; elegirRecurso = null; confirmar = null; info = null; construir = false; salirConf = false; }
    pintarCapa();
  }
  // Lo que ya se cierra solo con Escape (la vista de cine, el volumen) se mira antes de que se cierre.
  let escAjeno = false;
  addEventListener('keydown', ev => { if (ev.key === 'Escape') escAjeno = audioAbierto || raiz.matches('.cinematica, .cine, .en-guia') || !!document.getElementById('cofreabre'); }, true);
  // Escape en plena partida: primero cierra lo que esté abierto; sin nada abierto, pregunta si dejar la partida.
  function escaparEnPartida() {
    if (escAjeno || e.fase === 'fin' || ctx.cine) return;
    if (comercio || elegirRecurso || confirmar || bonoModal || construir || info) { sonido.clic(); cerrarCapa(); return; }
    if (ctx.modo) { h.modo(ctx.modo); return; }
    if (gestosAbierto || utiles) { gestosAbierto = utiles = false; sonido.clic(); pintarPanel(); return; }
    salirConf = true; sonido.clic(); pintarCapa();
  }
  addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && salirConf && !enInicio) { salirConf = false; pintarCapa(); return; }
    if (ev.key === 'Escape' && $('ayudajuego').innerHTML) { verAyuda(false); return; }
    if (ev.key === 'Escape' && e && !enInicio && !$('capa').classList.contains('visible') && (detalle || jugAbierta !== null || recMenu)) { if (recMenu) { recMenu = null; pintarPanel(); return; } jugAbierta = null; if (detalle) h.inspeccionar(null); else pintarJugadores(); return; }
    if (ev.key === 'Escape' && e && !enInicio && ctx) { escaparEnPartida(); return; }
    if (ev.key === 'Escape' && enInicio && !enAssets && !enGuia && (vestibulo.hayEncima || vestibulo.abierta)) { vestibulo.volver(); return; }
    if (ev.key === 'Escape' && enInicio && enAssets && as.pag === 'mercado' && ferial.encima()) { ferial.tocar('no'); return; }
    if (ev.key === 'Escape' && enInicio && !enAssets && ventanaSala) { ventanaSala = null; avisoSala = ''; sonido.clic(); pintarCapa(); return; }
    if (ev.key === 'Escape' && enInicio && !enAssets && skinTab) { skinTab = null; sonido.clic(); pintarCapa(); return; }
    if (ev.key === 'Escape' && enInicio && !enAssets && !enGuia && menu === 'salas') jugar.atras();
  });

  // El detalle abierto, la tarjeta agrandada y el menú de avisos se cierran al tocar cualquier otra cosa.
  // Los toques en el mapa sobre el detalle los resuelve mundo.js, que sabe qué se tocó.
  let alTocar = null;
  addEventListener('pointerdown', ev => { alTocar = { x: ev.clientX, y: ev.clientY }; }, true);
  addEventListener('click', ev => { alTocar = { ...alTocar, detalle, jugAbierta, gestosAbierto, recMenu }; }, true);
  addEventListener('click', ev => {
    if (!e || enInicio || !alTocar) return;
    const camino = ev.composedPath().filter(n => n.matches), en = q => camino.some(n => n.matches(q)), antes = alTocar;
    if (Math.hypot(ev.clientX - antes.x, ev.clientY - antes.y) > 14 && ev.detail) return;
    if (en('#capa, #ayudajuego')) return;
    if (antes.detalle && detalle === antes.detalle && !en('canvas, #lateral, [data-a="memo"]')) h.inspeccionar(null);
    if (antes.jugAbierta !== null && jugAbierta === antes.jugAbierta && !en('#jugadores, #lateral')) { jugAbierta = null; pintarJugadores(); }
    if (antes.recMenu && recMenu === antes.recMenu && !en('.recmenu')) { recMenu = null; pintarPanel(); }
    if (antes.gestosAbierto && gestosAbierto && !en('.gestos, [data-a="gestos"]')) { gestosAbierto = false; pintarPanel(); }
  });
  // La jugada viaja hasta quien lleva la partida: mientras tanto el botón ya se ve apretado.
  const enviando = b => { if (!b) return; b.classList.add('enviando'); setTimeout(() => b.classList.remove('enviando'), 1500); };
  // Si la pantalla se redibuja mientras se aprieta un botón, el navegador pierde el clic: el botón apretado ya no existe.
  // Se lo pasa al mismo botón recién dibujado, salvo que el navegador lo haya mandado igual.
  let apretado = null;
  addEventListener('pointerdown', ev => { const b = ev.isPrimary && ev.button === 0 && ev.target.closest && ev.target.closest('#ui [data-a]'); apretado = b && b.dataset.a !== 'plano' ? { b, a: b.dataset.a, v: b.dataset.v, x: ev.clientX, y: ev.clientY } : null; }, true);
  addEventListener('pointercancel', () => { apretado = null; }, true);
  addEventListener('click', ev => { const q = apretado && ev.target.closest && ev.target.closest('[data-a]'); if (q && q.dataset.a === apretado.a && q.dataset.v === apretado.v) apretado.listo = true; }, true);
  addEventListener('pointerup', ev => {
    const p = apretado; if (!p || p.b.isConnected || Math.hypot(ev.clientX - p.x, ev.clientY - p.y) > 14) return;
    const n = document.elementFromPoint(ev.clientX, ev.clientY), igual = x => x && x.dataset.a === p.a && x.dataset.v === p.v && !x.disabled;
    if (!igual(n && n.closest('[data-a]'))) return;
    p.b = n.closest('[data-a]');
    setTimeout(() => { if (p.listo) return; const m = document.elementFromPoint(p.x, p.y), q = m && m.closest('[data-a]'); if (igual(q)) q.click(); }, 40);
  }, true);
  raiz.addEventListener('submit', ev => { ev.preventDefault(); if (ev.target.dataset.forma === 'nombresala') { const nombre = $('nombresala').value.trim(); ventanaSala = null; sonido.clic(); if (nombre) h.salas('nombre', { nombre }); pintarCapa(); } else if (ev.target.dataset.forma) vestibulo.enviar(ev.target); });
  raiz.addEventListener('click', async ev => {
    sonido.activar();
    const b = ev.target.closest('[data-a]');
    if (!b || b.disabled) return;
    const a = b.dataset.a, v = b.dataset.v;
    // Quien mira la partida de otro solo observa: responden nada más que estos botones.
    if (miro && !enInicio && !DE_MIRAR.includes(a)) return;
    if (a !== 'carta') aviso = '';
    if (['civ', 'info', 'ayuda', 'cerrar', 'comercio', 'desc', 'construir', 'bono', 'salirpartida'].includes(a)) sonido.clic();
    if ((a === 'civ' || a === 'civsala') && civCerrada(v)) return;
    if (a === 'assets' && v === 'si' && !puedeAssets()) return;
    // Sin haber entrado no se juega: solo responde la pantalla de acceso y el sonido.
    if (enInicio && !enAssets && vestibulo.afuera && !['cuenta', 'nada', 'audioabrir', 'sonido', 'musica', 'completa'].includes(a)) { pintarCapa(); return; }
    // La muestra de Assets es solo para mirar: responden los botones que la acomodan.
    if (demo && b.closest('#panel, #jugadores') && !['verjug', 'repisa', 'utiles', 'gestos', 'costos'].includes(a)) return;
    if (a === 'audioabrir') { audioAbierto = !audioAbierto; sonido.clic(); pintarAudio(); audio.querySelector('.abreaudio').focus({ preventScroll: true }); }
    else if (a === 'verjug' && !chica.matches) { jugAbierta = jugAbierta === Number(v) ? null : Number(v); sonido.clic(); if (demo) pintarDemo(); else pintarJugadores(); }
    else if (a === 'dispver') { as.disp = v; sonido.clic(); pintarDemo(); pintarCapa(); }
    else if (a === 'gusto') { const [k, x] = v.split(':'); elegirGusto(k, x); if (k === 'sonidos') sonido.callarMapa(); sonido.clic(); pintarCapa(); }
    else if (a === 'formaisla') { forma.elegir(v); sonido.clic(); pintarCapa(); }
    else if (a === 'calidad') { calidad.elegir(v); sonido.clic(); pintarCapa(); }
    else if (a === 'disp') { disp = v; guardado('imperios-panel', v); sonido.clic(); if (demo) pintarDemo(); else { ponerPantalla(); pintarPanel(); } pintarCapa(); }
    else if (a === 'opmesa' || a === 'opmeta' || a === 'opseg' || a === 'oplogro') cambiarOpcion(a, v);
    else if (a === 'nada') return;
    else if (a === 'costos') { costos = !costos; gestosAbierto = utiles = false; if (!chica.matches) guardado('imperios-costos', costos ? 'si' : 'no'); sonido.clic(); repintar(); $('panel').querySelector(':is(.esquina, .utiles) [data-a=costos]').focus({ preventScroll: true }); }
    else if (a === 'utiles') { utiles = !utiles; sonido.clic(); repintar(); $('panel').querySelector('[data-a=utiles]').focus({ preventScroll: true }); }
    else if (a === 'demover') { as.demover = v; sonido.clic(); pintarDemo(); pintarCapa(); }
    else if (a === 'gestos') { gestosAbierto = !gestosAbierto; utiles = false; sonido.clic(); repintar(); }
    else if (a === 'gesto') { const [t, r] = v.split(':'); gestosAbierto = false; sonido.clic(); h.gesto(t, r); pintarPanel(); }
    else if (a === 'copiar') copiarInvitacion(b);
    else if (a === 'mesa') { avisoSala = ''; jugar.tocar(v); }
    else if (a === 'impone') {
      if (lobby.sala && lobby.sala.propuesta) return;
      sonido.clic();
      if (conAlguien()) { const q = quiere(); borrador = { op: q.op, impone: !q.impone }; pintarCapa(); return; }
      impone = { si: !(lobby.sala ? lobby.sala.impone : impone.si) };
      try { localStorage.setItem('imperios-impone', JSON.stringify(impone)); } catch { /* sin almacenamiento */ }
      if (lobby.sala) h.salas('impone', { si: impone.si }); else pintarCapa();
    }
    else if (a === 'skintab') { sonido.clic(); skinTab = v === 'cerrar' ? null : v; pintarCapa(); }
    else if (a === 'skindueno') { sonido.clic(); skinDuenio = v === 'yo' ? v : Number(v); skinTab = pestaniasDe(skinDuenio).some(g => g.id === skinTab) ? skinTab : GRUPOS[0].id; pintarCapa(); }
    else if (a === 'skinbots') { sonido.clic(); guardarSkinsBots(skinsBots.map(() => (v === 'azar' ? skinsAlAzar('bot') : null))); }
    else if (a === 'miicono') { if (lobby.sala || (v && !suyo(`retrato:${v}`))) return; sonido.clic(); ponerSkins(skinsDe({ ...skins, retrato: v || null })); pintarCapa(); }
    else if (a === 'skin') { sonido.clic(); const [que, id] = v.split(':'); guardarSkins(elegirSkin(que, id || null)); }
    else if (a === 'skintodo') {
      sonido.clic();
      guardarSkins(v === 'azar' ? skinsAlAzar(skinDuenio) : null);
    }
    else if (a === 'micolor') {
      sonido.clic();
      if (menu !== 'salas' || !lobby.sala) { colorElegido = favColor = v; try { localStorage.setItem('imperios-color', v); } catch { /* sin almacenamiento */ } }
      if (menu === 'salas' && lobby.sala) h.salas('color', { color: v }); else pintarCapa();
    }
    else if (a === 'cuenta') { vestibulo.tocar(v, b); }
    else if (a === 'empezar') { if (vestibulo.ocupada(true)) return; ({ civ: civElegida, color: colorElegido } = preferido()); empezarSolo(opciones); }
    else if (a === 'menu' && v === 'jugar') viajar(b);
    else if (a === 'menu') {
      menu = v; avisoSala = ''; avisoReglas = ''; sonido.clic();
      if (v !== 'salas') { olvidarInvitacion(); if (lobby.pidiendo) h.salas('retirar'); }
      if (v === 'salas') h.salas('abrir');
      pintarCapa();
    } else if (a === 'salaventana') { sonido.clic(); avisoSala = ''; avisoReglas = ''; ventanaSala = v || null; if (v === 'sumar') vestibulo.sumar(); pintarCapa(); }
    // Quién puede entrar: pública, con permiso o privada. A una privada se entra directo, con el enlace o el código.
    else if (a === 'salaentra') { sonido.clic(); h.salas('privada', { si: v === 'privada' }); h.salas('aprobar', { si: v === 'permiso' }); }
    else if (a === 'proponer') { const p = sinProponer(); sonido.clic(); avisoSala = ''; if (p) h.salas('proponer', { op: p.op, impone: p.impone, skins: p.aspecto }); }
    else if (a === 'soltarcambios') { sonido.clic(); soltarBorrador(); pintarCapa(); }
    else if (a === 'despropone') { sonido.clic(); h.salas('despropone', {}); }
    else if (a === 'listo') { sonido.clic(); b.disabled = true; if (lobby.sala && lobby.sala.listos) h.salas('listo', { id: lobby.sala.listos.id, si: v === 'si' }); }
    else if (a === 'votar') { sonido.clic(); b.disabled = true; if (lobby.sala && lobby.sala.propuesta) h.salas('votar', { id: lobby.sala.propuesta.id, si: v === 'si' }); }
    else if (a === 'admitir') { sonido.clic(); const [asiento, si] = v.split(':'); h.salas('admitir', { asiento: Number(asiento), si: si === 'si' }); }
    else if (a === 'invitar') { sonido.clic(); b.disabled = true; h.salas('invitar', { usuario: v }); }
    // Desde la lista de amigos: arma una sala privada y, apenas existe, lo invita. Entra cuando acepta.
    else if (a === 'invitarnueva') {
      if (vestibulo.ocupada()) return;
      sonido.clic(); if (lobby.sala || lobby.pidiendo) return;
      vestibulo.cerrar(); enAssets = false; avisoSala = ''; ventanaSala = null; menu = 'salas'; convidado = { usuario: v, cuando: Date.now() };
      h.salas('abrir'); h.salas('crear', { jugador: leerNombre(), sala: '', privada: true, aprobar: true, ...preferido(), op: { ...opciones, fantasia: desbloqueado() }, skins: misSkins(), impone: impone.si });
      pintarCapa();
    }
    else if (a === 'retirarpedido') { sonido.clic(); h.salas('retirar'); }
    // Desde un aviso: a la sala de quien invitó.
    // Desde un aviso: va derecho a crear una sala. Si ya está en una, vuelve a esa.
    else if (a === 'crearsala') {
      if (vestibulo.ocupada()) return;
      vestibulo.cerrar(); enAssets = false; avisoSala = ''; ventanaSala = null; menu = 'salas';
      if (lobby.sala) { sonido.clic(); pintarCapa(); } else { h.salas('abrir'); jugar.visitar(null); jugar.tocar('abrir:crear'); }
    }
    else if (a === 'entrarsala') {
      if (vestibulo.ocupada()) return;
      sonido.clic(); vestibulo.cerrar(); enAssets = false; avisoSala = lobby.sala ? 'Para entrar a otra sala, primero salí de esta.' : ''; ventanaSala = null; menu = 'salas';
      if (!lobby.sala) { h.salas('abrir'); h.salas('unirse', { codigo: v, jugador: leerNombre(), ...preferido(), skins: misSkins() }); }
      pintarCapa();
    }
    else if (a === 'compartir') { sonido.clic(); try { await navigator.share({ title: 'Hextorium', text: `Te invito a jugar a Hextorium. El código de la sala es ${lobby.sala.codigo}.`, url: enlaceSala(lobby.sala.codigo) }); } catch { /* se arrepintió */ } }
    else if (a === 'unirse') { if (vestibulo.ocupada()) return; avisoSala = ''; h.salas('unirse', { codigo: v, jugador: leerNombre(), ...preferido(), skins: misSkins() }); }
    else if (a === 'volversala') { sonido.clic(); avisoSala = ''; vestibulo.cerrar(); ventanaSala = null; menu = 'salas'; if (lobby.sala) { h.salas('salir', {}); lobby.sala = null; } h.volver(vestibulo.curso); vestibulo.mirado(); pintarCapa(); }
    else if (a === 'dejarsala') { sonido.clic(); h.dejar(); }
    else if (a === 'vermesa') { sonido.clic(); h.mirar(v); }
    else if (a === 'dejarver') { sonido.clic(); dejarDeMirar(); }
    else if (a === 'reaccionar') { sonido.clic(); h.reaccionar(v, misSkins()); const f = b.parentElement; f.inert = true; setTimeout(() => { f.inert = false; }, 1300); }
    else if (a === 'echar') { sonido.clic(); h.echar(Number(v)); }
    else if (a === 'cortarespera') { sonido.clic(); if (miro) { dejarDeMirar(); return; } if (!e) h.nueva(); else { salirConf = true; pintarCapa(); } }
    else if (a === 'salirsala') { ventanaSala = null; h.salas('salir', {}); lobby.sala = null; pintarCapa(); }
    else if (a === 'civsala') { if (lobby.sala) { sonido.muestra(v); civElegida = v; h.salas('civ', { civ: v }); } else { sonido.clic(); elegirCiv(v); pintarCapa(); } }
    else if (a === 'quitarde') { sonido.clic(); ventanaSala = null; h.salas('quitar', { asiento: Number(v) }); pintarCapa(); }
    // Las condiciones ya están elegidas: la sala pasa a estar abierta.
    else if (a === 'publicarsala') { sonido.clic(); avisoReglas = ''; h.salas('publicar', {}); }
    // Con alguien más se juega en la sala; solo, la misma mesa se juega contra bots en este navegador.
    else if (a === 'iniciarsala' && conAlguien()) { avisoSala = ''; h.salas('iniciar', {}); }
    else if (a === 'iniciarsala') {
      const s = lobby.sala, yo = s && s.jugadores[0]; if (!yo || !soyAnfitrion() || vestibulo.ocupada(true)) return;
      civElegida = yo.civ; colorElegido = yo.color;
      h.salas('salir', {}); lobby.sala = null;
      empezarSolo(s.op);
    }
    else if (a === 'repisa') { repisaMin = !repisaMin; repisaVista = firmaRepisa; sonido.clic(); if (demo) pintarDemo(); else pintarPanel(); }
    else if (a === 'ofertamin' || a === 'ofertaver') { ofertaMin = a === 'ofertamin'; sonido.clic(); pintarPanel(); pintarCapa(); }
    else if (a === 'descubrecerrar') cerrarDescubre();
    else if (a === 'descubrever') { sonido.clic(); descubrir(v, civElegida, true); }
    else if (a === 'manover') { as.mano = v; sonido.clic(); pintarCapa(); }
    else if (a === 'assetsvar') { assetsVar = v; sonido.clic(); pintarCapa(); }
    else if (a === 'assetspag') {
      sonido.clic();
      const [pag, tipo = as.tipo] = v.split(':');
      if (as.pag !== pag || as.tipo !== tipo) {
        const habia = as.pag;
        as.pag = pag; as.tipo = tipo; as.min = false;
        sonido.probar(null); as.tema = null; sonido.musica.mares(v === 'mares');
        if (habia === 'pantalla') quitarDemo();
        if (pag === 'futuros') verFuturos();
        else if (v === 'conquista') { as.conq = null; h.muestra('conquista', 'egipto'); }
        else if (v === 'logros') h.muestra('ruta', as.ruta);
        else if (v === 'mudanza') h.muestra('mudanza', as.mud);
        else if (v === 'nacer') verNacer();
        else if (v === 'puertos') verPuerto();
        else if (v === 'pantalla') verDemo();
        else if (v === 'fichas') verFichas(true);
        else if (v === 'claridad') abrirClaridad();
        else if (v === 'mercado') ferial.abrir();
        else if (v === 'testeo') probeta.abrir();
        else if (v === 'mares') h.muestra('mar', { id: as.mar, nueva: true });
        else if (['futuros', 'conquista', 'logros', 'mudanza', 'nacer', 'puertos', 'mares', 'pantalla', 'fichas', 'claridad'].includes(habia)) { as.zona = 'todo'; h.muestra('piezas'); }
      }
      pintarCapa();
    }
    else if (a === 'mercado') ferial.tocar(v);
    else if (a === 'testeo') probeta.tocar(v);
    else if (a === 'logrocuenta') hazanario.tocar(v);
    else if (a === 'assetsmin') { as.min = !as.min; sonido.clic(); pintarCapa(); }
    else if (a === 'assetssec') { if (!as.cerradas.delete(v)) as.cerradas.add(v); sonido.clic(); pintarCapa(); }
    else if (a === 'assetstodas') { as.cerradas = new Set(v === 'cerrar' ? SECCIONES_CARTAS : []); sonido.clic(); pintarCapa(); }
    else if (a === 'assetszona') { as.zona = v; sonido.clic(); h.muestra('zona', v); pintarCapa(); }
    else if (a === 'futmat') { as.mat = v; sonido.clic(); verFuturos(); pintarCapa(); }
    else if (a === 'futciv') { as.civ = v; sonido.clic(); verFuturos(); pintarCapa(); }
    else if (a === 'futver') elegirMuestra(v);
    else if (a === 'puevista') { as.pue = v; sonido.clic(); pintarCapa(); verFuturos(); }
    else if (a === 'pueciv' || a === 'puemar') { as[a] = v; sonido.clic(); pintarCapa(); verPuerto(); }
    else if (a === 'puever') { sonido.clic(); verPuerto(+v); }
    else if (a === 'marcociv') { as.marco = v; sonido.clic(); pintarCapa(); }
    else if (a === 'conqciv') { as.conq = v; pintarCapa(); h.muestra('conquistar', v); }
    else if (a === 'conqver') { sonido.clic(); h.muestra(v === 'si' ? 'conquistar' : 'conquista', as.conq); }
    else if (a === 'guia') { ofrecer = false; sonido.clic(); sonido.muestra(null); enGuia = true; pintarCapa(); h.guia(civElegida); }
    else if (a === 'guiano') { ofrecer = false; guiaDescartada(); sonido.clic(); pintarCapa(); }
    else if (a === 'ayudajuego') { sonido.clic(); verAyuda(v === 'si'); }
    else if (a === 'rutaciv') { as.ruta = v; sonido.clic(); pintarCapa(); h.muestra('ruta', v); }
    else if (a === 'hazana') { as.hazana = v; sonido.clic(); pintarCapa(); h.muestra('hazana', v); }
    else if (a === 'rutaponer') { sonido.clic(); h.muestra('rutaponer'); }
    else if (a === 'quemaver') { sonido.clic(); api.verQuema(v, as.ruta); }
    else if (a === 'verruta') { info = null; bonoModal = null; sonido.clic(); pintarCapa(); h.verRuta(); }
    else if (a === 'mudtipo') { as.mud = v; sonido.clic(); pintarCapa(); h.muestra('mudanza', v); }
    else if (a === 'nacesonido') { as.nacesonido = v || null; pintarCapa(); verNacer(); }
    else if (a === 'naceciv' || a === 'nacetipo' || a === 'nacemodo') { as.nacesonido = null; as[a === 'naceciv' ? 'nace' : a] = v; sonido.clic(); pintarCapa(); verNacer(); }
    else if (a === 'nacever') { sonido.clic(); verNacer(); }
    else if (a === 'mudver') { sonido.clic(); h.muestra('mudar'); }
    else if (a === 'fasever') { sonido.clic(); as.fase = +v; as.min = true; pintarCapa(); h.muestra(as.mar === 'actual' ? 'kraken' : 'fasemapa', +v); }
    else if (a === 'clver') { as.cl.ver = v; sonido.callarMapa(); sonido.clic(); pintarCapa(); }
    else if (a === 'clvar') { const [, , t, m] = VARIANTES.find(x => x[0] === v); Object.assign(as.cl, { terreno: t, marcas: m }); sonido.clic(); h.muestra('claridad', as.cl); pintarCapa(); }
    else if (a === 'clterreno' || a === 'clmarcas' || a === 'clnombres') { as.cl[a.slice(2)] = v; sonido.clic(); h.muestra('claridad', as.cl); pintarCapa(); }
    else if (a === 'clhex' || a === 'clmar') { as.cl[a.slice(2)] = v; sonido.clic(); h.muestra('claridad', { ...as.cl, rehacer: true }); pintarCapa(); }
    else if (a === 'clotra') { sonido.clic(); h.muestra('claridad', { ...as.cl, nueva: true }); }
    else if (a === 'clkraken') {
      sonido.callarMapa(); as.min = innerWidth < 760 || innerHeight < 500;
      if (as.cl.mar !== 'actual') { as.cl.mar = 'actual'; h.muestra('claridad', { ...as.cl, rehacer: true }); }
      h.muestra(v === 'calmo' ? 'krakencalmo' : 'krakenhoy', 3); pintarCapa();
    }
    else if (a === 'clsuena') {
      const [n, modo] = v.split(':'), f = FUERTES_MAPA.find(x => x[0] === n);
      if (n === 'kraken') { sonido.callarMapa(); sonido.kraken('bramido', modo); }
      else if (n === 'dados') sonido.dados();
      else if (n === 'pueblo') sonido.pueblo();
      else sonido.delMapa(n, modo === 'hoy' ? f[3] : modo === 'bajo' ? f[4] : f[4] / 2, modo === 'hoy');
    }
    else if (a === 'fichaver') elegirFicha(v);
    else if (a === 'fichafoco') { as.fichafoco = v; sonido.clic(); verFichas(false, true); pintarCapa(); }
    else if (a === 'temaver') { as.tema = as.tema === v ? null : v; sonido.probar(`musica/${v}`, () => { as.tema = null; if (enAssets && as.pag === 'mares') pintarCapa(); }); pintarCapa(); }
    else if (a === 'marver') { sonido.probar(null); as.tema = null; as.mar = v; as.fase = null; sonido.clic(); h.muestra('mar', { id: v }); pintarCapa(); }
    else if (a === 'sonprobar') sonido.probar(v || null);
    // Siempre la misma ventana: si el editor ya está abierto, cambia de sonido sin recargar.
    else if (a === 'soneditar') { sonido.probar(null); const w = window.open(`/revision/editor-sonidos.html#${v}`, 'editor-sonidos'); if (w) w.focus(); }
    else if (a === 'propver') { as.prop = v; sonido.clic(); pintarCapa(); }
    else if (a === 'escenaciv') { as.escena = v; sonido.clic(); pintarCapa(); }
    else if (a === 'assets') { quitarDemo(); sonido.probar(null); sonido.musica.mares(false); as.tema = null; enAssets = v === 'si'; as.pag = 'piezas'; as.min = false; as.zona = 'todo'; sonido.clic(); h.assets(enAssets); pintarCapa(); }
    else if (a === 'probardados') h.probarDados();
    else if (a === 'info') { if (!e || enInicio) return; cerrarAudio(); info = v; salirConf = false; pintarCapa(); }
    else if (a === 'salirpartida') { salirConf = v === 'si'; pintarCapa(); }
    else if (a === 'construir') {
      // Con una pieza ya elegida, el mismo botón cancela la colocación.
      if (ctx.modo) h.modo(ctx.modo); else { construir = true; porque = null; pintarCapa(); }
    }
    else if (a === 'porque') { construir = true; porque = v; sonido.clic(); pintarCapa(); }
    else if (a === 'ubicar') h.ubicar();
    else if (a === 'verjug' || a === 'fichajug') h.inspeccionar(detalle && detalle.clase === 'jugador' && detalle.id === Number(v) ? null : { clase: 'jugador', id: Number(v) });
    else if (a === 'cerrardet') h.inspeccionar(null);
    else if (a === 'musica') { sonido.musica.alternar(); sonido.clic(); pintarAudio(); if (info) pintarCapa(); }
    else if (a === 'sonido') { sonido.alternar(); sonido.clic(); pintarAudio(); if (e && ctx && !enInicio) pintarPanel(); if (info) pintarCapa(); }
    else if (a === 'desc') {
      const [r, d] = v.split(':');
      descarte[r] += Number(d);
      pintarCapa();
    } else if (a === 'descartar') h.descartar(descarte);
    // Los dados van primero: se cierra lo que esté abierto, para verlos caer.
    else if (a === 'tirar') { $('centro').innerHTML = ''; if (info || bonoModal) { info = bonoModal = null; pintarCapa(); } h.tirar(); }
    else if (a === 'sorteo') h.sorteo();
    else if (a === 'modo') { construir = false; h.modo(v); pintarCapa(); }
    else if (a === 'terminar') {
      const queda = [...pendientesDeTurno(), ...(puedeComerciar() ? ['comerciar'] : [])];
      if (queda.length && gustos.fin === 'si') { confirmar = queda; nomas = false; sonido.clic(); pintarCapa(); } else { enviando(b); h.terminar(); }
    } else if (a === 'nomas') { nomas = !nomas; sonido.clic(); pintarCapa(); }
    else if (a === 'terminarsi') { if (nomas) elegirGusto('fin', 'no'); confirmar = null; pintarCapa(); enviando($('panel').querySelector('[data-a=terminar]')); h.terminar(); }
    // Desde "¿Terminás el turno?": va directo a lo que quedaba por hacer.
    else if (a === 'quedaba') {
      confirmar = null; sonido.clic();
      if (TIPOS.some(([t]) => t === v)) h.modo(v);
      else if (v === 'carta') { construir = true; porque = null; }
      else if (v === 'comerciar') { recMenu = null; comercio = nuevoComercio(); }
      pintarPanel(); pintarCapa();
    }
    else if (a === 'centrarsolo') { h.centrarSolo(); sonido.clic(); pintarCapa(); }
    else if (a === 'seguirjugadas') { h.seguir(); sonido.clic(); pintarCapa(); }
    else if (a === 'centrar') { sonido.clic(); h.centrar(); }
    else if (a === 'bono') { bonoModal = v; pintarCapa(); }
    else if (a === 'tsum' || a === 'tres') {
      // Arma la oferta: suma o quita un recurso de lo que se da ("da") o de lo que se pide ("rec").
      const [lado, r] = v.split(':');
      const yo = e.jugadores[YO];
      const comercio = armado();
      if (!comercio) return;
      const d = a === 'tsum' ? 1 : -1;
      const tope = lado === 'da' ? yo.res[r] : 19;
      comercio[lado][r] = Math.max(0, Math.min(tope, comercio[lado][r] + d));
      if (d > 0) comercio[lado === 'da' ? 'rec' : 'da'][r] = 0;
      comercio.msg = '';
      sonido.clic();
      pintarCapa();
    } else if (a === 'tbanco') {
      // Pone en la mesa justo lo que el banco pide de ese recurso.
      comercio.da = { ...ceroSel(), [v]: tasa(e, YO, v) }; comercio.rec[v] = 0; comercio.msg = '';
      sonido.clic(); pintarCapa();
    } else if (a === 'tvaciar') { comercio = nuevoComercio(); sonido.clic(); pintarCapa(); }
    else if (a === 'cerrartrato') {
      const hecho = await h.cerrarTrato(Number(v));
      if (!comercio) return;
      if (!hecho) sonido.error();
      comercio = nuevoComercio();
      comercio.msg = hecho ? 'Trato cerrado.' : 'Ese trato ya no se puede hacer.';
      pintarCapa();
    } else if (a === 'cancelaroferta') { sonido.clic(); h.cancelarOferta(); }
    else if (a === 'contraabrir') { abrirContra(); sonido.clic(); h.armando(); pintarCapa(); }
    else if (a === 'contrareset') { abrirContra(); sonido.clic(); pintarCapa(); }
    else if (a === 'contravolver') { contra = null; sonido.clic(); pintarCapa(); }
    else if (a === 'contramandar') {
      const c = contra, o = e.oferta;
      if (!c || !o) return;
      // Las reglas guardan los lotes mirados desde quien hizo la oferta.
      const hecho = await h.contraoferta(limpiarLote(c.rec), limpiarLote(c.da));
      if (hecho) { sonido.clic(); ponerCartel(`Contraoferta enviada a <span class="pj" style="--c:${colorDe(e.jugadores[o.de])}">${nombreDe(e.jugadores[o.de])}</span>`); }
      else { sonido.error(); if (contra) contra.msg = 'No se pudo mandar esa contraoferta.'; }
      pintarCapa();
    }
    else if (a === 'memo') {
      if (memo && detalle) h.inspeccionar(null);
      else { memo = !memo; if (memo && detalle) h.inspeccionar(null); else sonido.clic(); }
      if (!chica.matches) try { localStorage.setItem('imperios-memo', memo ? 'si' : 'no'); } catch { /* sin almacenamiento */ }
      pintarMemo(); pintarPanel();
    }
    else if (a === 'responder') { sonido.clic(); enviando(b); h.responder(v === 'si'); }
    else if (a === 'carta') {
      if (aLaVista !== null) return;
      aLaVista = e.jugadores[YO].cartas.length;
      try {
      const tipo = await h.carta();
      construir = false;
      pintarCapa();
      const contar = () => {
        aLaVista = null;
        if (!tipo || !e || enInicio) return;
        llega = tipo; aviso = `Te tocó: ${nombreTesoro(tipo, e.jugadores[YO].civ)}. ${tipo === 'monumento' ? 'Ya suma 1 punto.' : 'Lo podés usar desde el próximo turno.'}`;
        pintarJugadores(); pintarLateral(); pintarMemo(); pintarPanel();
        llega = null;
      };
      if (tipo && e.fase !== 'fin') {
        const yo = e.jugadores[YO];
        const bien = await abrirTesoro({ tipo, civ: yo.civ, color: colorDe(yo), suena: (n, v) => sonido.suelto(n, v), fondo: true, solo: tipo === 'monumento' ? 5500 : 4500, espera: 7000, corta: () => enInicio || !e || e.fase === 'fin' });
        contar();
        if (!bien && e && !enInicio) descubrir(tipo, yo.civ);
      } else contar();
      } finally { aLaVista = null; }
    } else if (a === 'jugar') {
      if (v === 'invento' || v === 'monopolio') { elegirRecurso = { tipo: v, sel: [] }; sonido.clic(); pintarCapa(); } else h.jugar(v);
    } else if (a === 'recurso') {
      // Monopolio: un material. Invento: se van sumando hasta completar los que da la carta.
      const el = elegirRecurso;
      if (!el) return;
      sonido.clic();
      if (el.tipo === 'monopolio') { elegirRecurso = null; h.jugar('monopolio', v); }
      else {
        el.sel.push(v);
        if (el.sel.length >= RECURSOS_INVENTO) { elegirRecurso = null; h.jugar('invento', el.sel); }
        else pintarCapa();
      }
    } else if (a === 'recursomenos') { if (elegirRecurso) { elegirRecurso.sel.pop(); sonido.clic(); pintarCapa(); } }
    else if (a === 'comercio') { recMenu = null; comercio = nuevoComercio(); pintarPanel(); pintarCapa(); }
    else if (a === 'tocares') { if (demo) return; recMenu = recMenu === v ? null : v; gestosAbierto = false; sonido.clic(); pintarPanel(); $('panel').querySelector(recMenu ? '.recmenu button' : `[data-a=tocares][data-v=${v}]`)?.focus({ preventScroll: true }); }
    else if (a === 'recbanco' || a === 'recrival') {
      // Abre el comercio con lo elegido ya puesto: solo queda completar o confirmar.
      const [x, y] = v.split(':');
      comercio = nuevoComercio();
      if (a === 'recbanco') { comercio.da[x] = tasa(e, YO, x); comercio.rec[y] = 1; } else comercio[x][y] = 1;
      recMenu = null; sonido.clic(); pintarPanel(); pintarCapa();
    }
    else if (a === 'cerrar') cerrarCapa();
    else if (a === 'ayuda') { info = 'reglas'; pintarCapa(); }
    else if (a === 'banco') {
      const hecho = await h.banco(pagoBanco(comercio) || limpiarLote(comercio.da), limpiarLote(comercio.rec));
      if (!comercio) return;
      if (!hecho) sonido.error();
      comercio = nuevoComercio();
      comercio.msg = hecho ? 'Cambio hecho: llegó el barco del banco.' : 'El banco no acepta ese cambio.';
      pintarCapa();
    } else if (a === 'oferta') {
      const hecho = await h.oferta(limpiarLote(comercio.da), limpiarLote(comercio.rec));
      if (!comercio) return;
      if (!hecho) { sonido.error(); comercio.msg = 'No se pudo hacer esa oferta.'; }
      pintarCapa();
    } else if (a === 'mandar') { sonido.clic(); h.mandarBandidos(Number(v));
    } else if (a === 'victima') { victimaSel = Number(v); sonido.clic(); pintarCapa(); }
    else if (a === 'robar') {
      if (saqueo) return;
      // La carta elegida se levanta de su lugar: la escena del robo arranca desde ahí.
      const quien = victimaActual(), rc = b.firstElementChild.getBoundingClientRect();
      desdeRobo = { left: rc.left, top: rc.top, width: rc.width, height: rc.height };
      b.classList.add('elegida');
      saqueo = { espera: true };
      const recurso = await h.victima(quien);
      saqueo = null; victimaSel = null;
      if (!recurso) desdeRobo = null;
      h.refrescar();
    }
    else if (a === 'comofue') { sonido.clic(); comofue = v === 'si'; cerrarRevela(); h.comoFue(comofue); }
    else if (a === 'paseo') { sonido.clic(); paseo = v === 'si'; h.pasear(paseo); pintarCapa(); }
    else if (a === 'nueva') { enInicio = true; comercio = null; detalle = null; info = null; salirConf = false; construir = false; bonoModal = null; const alHistorial = vieja; h.nueva(); if (alHistorial) vestibulo.alHistorial(); pintarCapa(); }
  });
  // Vista plana: dura mientras se mantiene apretado su botón.
  let enPlano = false;
  const soltarPlano = () => { if (enPlano) { enPlano = false; h.plano(false); raiz.classList.remove('plano'); } };
  raiz.addEventListener('pointerdown', ev => {
    if (!ev.target.closest('[data-a=plano]')) return;
    enPlano = true;
    h.plano(true);
    raiz.classList.add('plano');
  });
  for (const tipo of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(tipo, soltarPlano);
  const nombreDe = p => (p.id === YO ? 'Vos' : p.nombre);
  // Quién es, para las tarjetas: el nombre de la cuenta. El imperio va abajo. Los bots se numeran.
  const quienEs = p => (p.esBot && !p.genio ? `Bot ${e.jugadores.filter(x => x.esBot).indexOf(p) + 1}` : p.id === YO && miCuenta.yo ? esc(miCuenta.yo.nombre) : nombreDe(p));
  const valorBono = (clave, p) => (clave === 'ruta' ? rutaMasLarga(e, p.id) : clave === 'puerto' ? puntosPuerto(e, p.id) : p.exploradores);
  // A cuántos puntos se juega esta partida y qué logros están en juego (se eligen antes de empezar).
  const metaJ = () => (e && e.op ? e.op.meta : META);
  const bonosActivos = () => Object.keys(BONOS).filter(k => !e || !e.op || e.op.logros.includes(k));
  // La cara de un jugador lleva su color, porque dos pueden tener el mismo imperio. También acepta el imperio solo.
  const colorCiv = civ => { const p = e && !enInicio ? e.jugadores.find(x => x.civ === civ) : null; return p ? colorDe(p) : CIVS[civ].color; };
  const cara = (de, clase = 'cara') => { const civ = de.civ || de; return `<span class="${clase}" style="--c:${de.civ ? colorDe(de) : colorCiv(civ)}"><i>${CIVS[civ].nombre[0]}</i>${foto(de.skins && de.skins.retrato ? `/retratos/${de.skins.retrato}.webp` : `/cartas/caballero-${civ}.jpeg`, 'img')}</span>`; };

  // Insignia de punto de victoria, y una fila con una por cada punto.
  const PV = '<img class="pv" src="/iconos/pv.png" alt="" draggable="false">';
  const filaPuntos = n => `<div class="filapv" title="${n} de ${metaJ()} puntos">${PV.repeat(Math.min(n, metaJ()))}${'<i></i>'.repeat(Math.max(0, metaJ() - n))}</div>`;
  // Puntos secretos propios (monumentos): se muestran aparte de los que ven todos. Al final ya no hay secretos.
  const secretos = p => (p.id === YO && e.fase !== 'fin' ? susPuntos(p.id) - puntos(e, p.id, false) : 0);
  const duenoBono = clave => (clave === 'ruta' ? e.granRuta : clave === 'puerto' ? e.granPuerto ?? null : e.granEjercito);
  // Ficha de un logro: lámina, qué es, quién lo tiene y cuánto llevás vos. Se usa en su modal y en la información.
  function bonoFicha(clave, grande = false) {
    const b = BONOS[clave], yo = e.jugadores[YO];
    const dueno = duenoBono(clave);
    const d = dueno !== null ? e.jugadores[dueno] : null;
    const lider = Math.max(...e.jugadores.map(p => valorBono(clave, p)));
    return `<div class="logroficha${d ? ' tomado' : ''}${grande ? ' grande' : ''}" style="--c:${d ? colorDe(d) : '#6b5a3c'}">
      <div class="lamina">${foto(`/bonos/${clave}-${(d || yo).civ}.jpeg`, 'lam')}<em>+2 ${grande ? PV : 'puntos'}</em>${grande ? `<strong>${b.nombre}</strong>` : ''}</div>
      <div>
        <h3>${b.nombre}</h3>
        <p>${b.texto}</p>
        ${grande ? '' : `<ul class="carrera" aria-label="Cuánto lleva cada uno">${e.jugadores.map(p => `<li class="${p.id === dueno ? 'tiene' : ''}" title="${p.nombre}: ${valorBono(clave, p)}">${cara(p, 'cara mini')}<b>${valorBono(clave, p)}</b></li>`).join('')}</ul>`}
        <p class="quien">${d ? `${cara(d, 'cara chica')} ${b.masc ? 'Lo' : 'La'} tiene <b>${d.id === YO ? 'vos' : quienEs(d)}</b> con ${valorBono(clave, d)}.` : `Todavía no ${b.masc ? 'lo' : 'la'} tiene nadie.${grande ? ` El que más lleva tiene ${lider}.` : ''}`}</p>
        <p class="tenue">${miro || !grande ? 'Hace' : `Vos llevás ${valorBono(clave, yo)}; hace`} falta un mínimo de ${b.min}.</p>
      </div>
    </div>`;
  }
  // Insignias de los logros que tiene un jugador, para su tarjeta.
  const insignias = p => bonosActivos().filter(k => duenoBono(k) === p.id)
    .map(k => `<button class="insignia" data-a="bono" data-v="${k}" title="${BONOS[k].nombre}: +2 puntos. Tocá para ver de qué se trata.">${foto(`/bonos/${k}-${p.civ}.jpeg`, 'lam')}</button>`).join('');

  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const CUENTA_DESDE = 10;
  let ultimoSeg = null;
  // ¿El reloj que corre es el mío? En el descarte y el sorteo corre para varios a la vez.
  const relojMio = () => e && e.fase !== 'fin' && (e.descartes && e.descartes[YO] ? true : e.fase === 'descartar' ? false
    : e.fase === 'sorteo' ? !(e.sorteo && e.sorteo.tiros[YO]) : e.actual === YO);
  // Le toca a alguien que no está: todos ven cuánto falta para que la partida siga sin esa persona.
  const seCierra = ms => (ms > 0 ? `Se cierra en <b>${Math.ceil(ms / 1000)} s</b>.` : 'Cerrando.');
  const siNoVuelve = ms => (ms > 0 ? `Si no vuelve en <b>${Math.ceil(ms / 1000)} s</b>, la partida sigue.` : 'La partida sigue.');
  function pintarEspera(falta) {
    const cuenta = document.querySelector('#conexion [data-hasta]'); if (cuenta) cuenta.innerHTML = (cuenta.dataset.cierra ? seCierra : siNoVuelve)(cuenta.dataset.hasta - Date.now());
    const p = e && !enInicio && !['fin', 'sorteo', 'descartar'].includes(e.fase) && e.jugadores[e.actual], si = !!p && !!p.ausente && p.id !== YO && falta > 0 && !$('conexion');
    let el = $('esperavuelta'); const clave = si ? `${e.turno}:${e.prep ? e.prep.idx : ''}:${p.id}` : '';
    if (el && el.dataset.de !== clave) { el.remove(); el = null; }
    if (!si || (!el && falta < 3000)) return;
    if (!el) { el = document.createElement('div'); el.id = 'esperavuelta'; el.dataset.de = clave; el.setAttribute('role', 'status'); el.style.setProperty('--c', colorDe(p)); el.innerHTML = `<b class="seg" aria-hidden="true"></b><span><b>Esperamos a ${nombreDe(p)}</b><small>Si no vuelve, su turno pasa y la partida sigue.</small></span>`; $('ui').append(el); }
    el.firstElementChild.textContent = Math.ceil(falta / 1000);
  }
  // Salió un 7 y falta que alguien elija qué descartar: todos ven a quién se espera, cuánto le queda y qué pasa mientras.
  function pintarDescartan() {
    const faltan = ctx && e && !enInicio && !ctx.cine && !demo && !ctx.descartar ? ctx.descartan || [] : [];
    let el = $('esperadescarte');
    if (!faltan.length) { if (el) el.remove(); return; }
    const mio = e.actual === YO, mueve = ['barbaros', 'robar'].includes(e.fase), quien = e.jugadores[e.actual];
    const nota = mio ? (mueve ? 'Mientras tanto, mové la amenaza.' : 'Después seguís con tu turno.') : `Después sigue ${nombreDe(quien)}.`;
    const clave = faltan.join() + nota;
    if (!el) { el = document.createElement('div'); el.id = 'esperadescarte'; el.setAttribute('role', 'status'); $('ui').append(el); }
    if (el.dataset.de !== clave) {
      el.dataset.de = clave; el.style.setProperty('--c', colorDe(e.jugadores[faltan[0]]));
      const nombres = faltan.map(i => nombreDe(e.jugadores[i]));
      el.innerHTML = `<b class="seg" aria-hidden="true"></b>${faltan.map(i => cara(e.jugadores[i], 'cara mini')).join('')}<span><b>${nombres.join(' y ')} ${nombres.length > 1 ? 'descartan' : 'descarta'} por el 7</b><small>${nota}</small></span>`;
    }
    const s = ctx.finDesc ? Math.max(0, Math.ceil((ctx.finDesc - Date.now()) / 1000)) : null;
    el.firstElementChild.textContent = s === null ? '' : s; el.firstElementChild.hidden = s === null;
  }
  // Qué se espera de mí en este momento, para avisar si me demoro. Mientras otros contestan mi oferta, la demora no es mía.
  const demora = crearDemora(sonido);
  function loMio(seg) {
    if (!e || !ctx || enInicio || enGuia || demo || ctx.cine || e.fase === 'fin' || !relojMio()) return null;
    const o = e.oferta, tirada = e.fase === 'sorteo', descarte = !!(e.descartes && e.descartes[YO]);
    if (tirada ? !$('sorteo').classList.contains('visible') : descarte ? !ctx.descartar : !ctx.mio) return null;
    if (o && o.de === YO && !o.contra && Object.values(o.resp).some(r => r === null)) return null;
    return { clave: [e.turno, descarte ? 'descarte' : e.fase, tirada ? e.sorteo.ronda : '', e.prep ? e.prep.idx + e.prep.paso : ''].join(':'), color: colorDe(e.jugadores[YO]), seg,
      frase: tirada ? 'Tirá los dados para ver quién empieza.' : descarte ? 'Elegí qué recursos descartar.' : guiaTurno().replace(/^Tu turno: ./, x => x.slice(-1).toUpperCase()) };
  }
  function pintarReloj() {
    const falta = ctx && ctx.reloj ? ctx.reloj - Date.now() : null;
    pintarEspera(falta);
    pintarDescartan();
    const seg = falta === null ? null : Math.ceil(falta / 1000);
    const s = lobby.sala; demora(loMio(seg), enInicio && s && s.listos && !s.listos.aceptan.includes(lobby.tu) ? 'Confirmá la partida' : '');
    let c = $('cuentaatras');
    if (seg !== null && seg >= 1 && seg <= CUENTA_DESDE && relojMio()) {
      if (!c) { c = document.createElement('div'); c.id = 'cuentaatras'; c.innerHTML = '<b></b><span>se te termina el tiempo</span>'; document.body.appendChild(c); }
      if (seg !== ultimoSeg) {
        ultimoSeg = seg;
        c.firstChild.textContent = seg;
        c.classList.remove('pum'); void c.offsetWidth; c.classList.add('pum');
        sonido.tic(seg <= 3);
      }
    } else { if (c) c.remove(); ultimoSeg = null; }
    const el = $('reloj');
    if (!el || falta === null) return;
    el.textContent = mmss(falta);
    el.classList.toggle('poco', falta <= 15000);
    el.classList.toggle('mio', relojMio());
  }
  setInterval(pintarReloj, 250);

  // Caritas para la mesa. Van dibujadas para que se vean iguales en todos los equipos; se mueven en el globo.
  const RASGOS = {
    enojo: ['#e8452c', '<path d="M13 21l13 6M51 21l-13 6" class="trazo"/><circle cx="22" cy="31" r="4"/><circle cx="42" cy="31" r="4"/><path d="M20 49c5-9 19-9 24 0" class="trazo"/>'],
    risa: ['#ffcf3a', '<path d="M13 27c3-7 10-7 13 0M38 27c3-7 10-7 13 0" class="trazo"/><path d="M15 34h34c0 12-8 19-17 19s-17-7-17-19z"/><path d="M22 48c5-6 15-6 20 0-3 3-6 5-10 5s-7-2-10-5z" fill="#f0563f"/><path d="M17 34h30v4H17z" fill="#fff"/><path class="gota" d="M11 29c-5 5-8 9-6 13s8 2 8-3z" fill="#4fb4f0"/><path class="gota" d="M53 29c5 5 8 9 6 13s-8 2-8-3z" fill="#4fb4f0"/>'],
    triste: ['#ffcf3a', '<path d="M14 24l11-5M50 24l-11-5" class="trazo"/><circle cx="22" cy="31" r="4.5"/><circle cx="42" cy="31" r="4.5"/><path d="M22 50c4-7 16-7 20 0" class="trazo"/><path class="gota" d="M44 37c-4 6-5 8-5 11a5 5 0 0 0 10 0c0-3-1-5-5-11z" fill="#4fb4f0"/>'],
    confundido: ['#ffcf3a', '<path d="M13 19c3-4 9-5 13-2M39 23l12 1" class="trazo"/><circle cx="21" cy="31" r="5.500"/><circle cx="44" cy="32" r="3.400"/><path d="M20 47c4-5 8-5 12-1s9 3 13-2" class="trazo"/><g class="duda"><path d="M49 6c1-7 13-7 13 1 0 5-6 5-6 10" fill="none" stroke="#3a2209" stroke-width="7" stroke-linecap="round"/><circle cx="56" cy="25" r="4"/><path d="M49 6c1-7 13-7 13 1 0 5-6 5-6 10" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/><circle cx="56" cy="25" r="2.300" fill="#fff"/></g>'],
    cansado: ['#f0c25a', '<path d="M13 24l12-2M51 24l-12-2M14 32h14M36 32h14" class="trazo"/><path d="M16 33a5 5 0 0 0 10 0zM38 33a5 5 0 0 0 10 0z"/><path d="M15 42c3 2 8 2 11 0M38 42c3 2 8 2 11 0" class="trazo" style="stroke-width:2;opacity:.55"/><ellipse cx="32" cy="50" rx="6" ry="4.500"/><path class="gota" d="M54 10c-4 6-5 8-5 11a5 5 0 0 0 10 0c0-3-1-5-5-11z" fill="#4fb4f0"/>'],
    pide: ['#ffcf3a', '<path d="M13 21l12-6M51 21l-12-6" class="trazo"/><circle cx="21" cy="31" r="7.500"/><circle cx="43" cy="31" r="7.500"/><g fill="#fff"><circle cx="18.500" cy="28" r="2.800"/><circle cx="40.500" cy="28" r="2.800"/><circle cx="24" cy="34" r="1.500"/><circle cx="46" cy="34" r="1.500"/></g><path d="M28 45c2-2 6-2 8 0" class="trazo" style="stroke-width:3"/><g class="manos"><path d="M32 47c-2 0-3 1-4 4l-2 6-5 4 5 5h12l5-5-5-4-2-6c-1-3-2-4-4-4z" fill="#f5a83a" stroke="#3a2209" stroke-width="2" stroke-linejoin="round"/><path d="M32 49v17" class="trazo" style="stroke-width:1.600"/></g>'],
    // Las dos de siempre: ojos redondos y una sonrisa simple.
    sonrie: ['#ffcf3a', '<ellipse cx="22" cy="25" rx="4.200" ry="6.200"/><ellipse cx="42" cy="25" rx="4.200" ry="6.200"/><path d="M15 38c5 13 29 13 34 0" class="trazo"/><path d="M11.500 38.500c1.500-2 4.500-2.500 6.500-1M52.500 38.500c-1.500-2-4.500-2.500-6.500-1" class="trazo" style="stroke-width:2.600"/>'],
    guino: ['#ffcf3a', '<path d="M14.500 15c3-4 9-5 13-2" class="trazo" style="stroke-width:3"/><ellipse cx="22" cy="26" rx="4.200" ry="6.200"/><path d="M35 28c3-6 11-7 15-1" class="trazo"/><path d="M15 38c5 13 29 13 34 0" class="trazo"/><path d="M11.500 38.500c1.500-2 4.500-2.500 6.500-1M52.500 38.500c-1.500-2-4.500-2.500-6.500-1" class="trazo" style="stroke-width:2.600"/>'],
  };
  // Pedir que muevan la amenaza: un encapuchado y la flecha de salida.
  const MUEVE = '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M4 37c0-9 3-12 5-17C10 9 14 3 19 3s9 6 10 17c2 5 5 8 5 17z" fill="#5a2a3a" stroke="#2c140c" stroke-width="2.400" stroke-linejoin="round"/><path d="M12 20c0-6 3-10 7-10s7 4 7 10c-2 5-4 7-7 7s-5-2-7-7z" fill="#1c1014"/><path d="M14.500 18l4 2.200M23.500 18l-4 2.200" stroke="#ff8a3a" stroke-width="2.600" stroke-linecap="round"/><path d="M32 21h7v-6l8 9-8 9v-6h-7z" fill="#f6d98a" stroke="#2c140c" stroke-width="2" stroke-linejoin="round"/></svg>';
  const carita = k => `<span class="carita ${k}"><svg viewBox="0 0 64 64" role="img" aria-label="${CARITAS[k]}"><circle cx="32" cy="32" r="29" fill="${RASGOS[k][0]}" stroke="#4a2c0c" stroke-width="3"/>${RASGOS[k][1]}</svg></span>`;
  // Mensajes rápidos ("quiero" / "doy" un recurso, o una carita): un globo al lado de la tarjeta de quien lo manda, por unos segundos.
  const GLOBO_DURA = 6000;
  const globos = {};
  // utiles: en el celular, las herramientas de la disposición flotante que no entran a la vista.
  let gestosAbierto = false, recMenu = null, utiles = false;
  const repintar = () => { if (demo) pintarDemo(); else pintarPanel(); };
  // Tabla de costos: se abre con su botón y queda a la vista hasta que se cierra. En la computadora se recuerda.
  // Si la tabla chica ya entra en el panel, el botón no hace falta.
  const verPrecios = () => { const q = $('panel').querySelector('.precios'); $('panel').classList.toggle('conprecios', !!q && getComputedStyle(q).display !== 'none'); };
  addEventListener('resize', verPrecios);
  let costos = !chica.matches && leido('imperios-costos') === 'si';
  let ultimoGesto = 0;
  function verGestos() {
    // Partida nueva: la cuenta de mensajes arranca de cero y se olvidan los globos de la anterior.
    if ((e.nGestos || 0) < ultimoGesto) for (const k of Object.keys(globos)) delete globos[k];
    ultimoGesto = e.nGestos || 0;
    for (const [pid, g] of Object.entries(e.gestos || {})) {
      const previo = globos[pid];
      if (previo && previo.n >= g.n) continue;
      // Al entrar a una partida ya empezada no se muestran los mensajes viejos.
      globos[pid] = { ...g, hasta: gestosListos ? Date.now() + GLOBO_DURA : 0, nuevo: true };
      if (gestosListos) {
        sonido.clic();
        setTimeout(() => { if (e && !enInicio) pintarJugadores(); }, GLOBO_DURA + 60);
      }
    }
    gestosListos = true;
  }
  let gestosListos = false;
  const caraDe = (p, x) => (p.skins && skinDe(p.skins, x) ? caritaDe(p.skins[x], x) : carita(x));
  function globo(p) {
    const g = globos[p.id];
    if (!g || Date.now() >= g.hasta) return '';
    const nuevo = g.nuevo;
    g.nuevo = false;
    const dentro = g.tipo === 'cara' ? caraDe(p, g.r) : g.tipo === 'mueve' ? `<span class="icomueve">${MUEVE}</span><span><em>Mové la amenaza</em></span>` : `${icono(g.r)}<span><em>${g.tipo === 'quiero' ? 'Quiero' : 'Doy'}</em> <i>${RES_INFO[g.r].nombre.toLowerCase()}</i></span>`;
    return `<div class="globoancla" style="--c:${colorDe(p)}"><div class="globo ${g.tipo === 'cara' ? 'concarita' : g.tipo}${nuevo ? ' nuevo' : ''}">${dentro}</div></div>`;
  }
  // Aviso de que te toca colocar algo en el mapa: entra grande y queda latiendo arriba mientras dure.
  const colocarEl = document.createElement('div');
  colocarEl.id = 'colocar';
  raiz.appendChild(colocarEl);
  let claveColocar = null;
  const PIN = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.800 7-13a7 7 0 0 0-7-7zm0 9.500a2.500 2.500 0 1 1 0-5 2.500 2.500 0 0 1 0 5z"/></svg>';
  // A quién frena la casilla que se está mirando para los bandidos. Sin casilla, la consigna.
  function subBandidos(id, tocada) {
    if (id === null || id === undefined) return `<em>${matchMedia('(hover: none)').matches ? 'Tocá' : 'Recorré'} los números con aro rojo para ver a quién frenás</em>`;
    const c = e.casillas[id], t = TERRENOS[c.terreno], porJug = new Map();
    for (const vid of c.vertices) {
      const ed = e.vertices[vid].edificio;
      if (!ed) continue;
      if (!porJug.has(ed.dueno)) porJug.set(ed.dueno, [0, 0, 0]);
      porJug.get(ed.dueno)[ed.nivel]++;
    }
    const gente = [...porJug].map(([pid, n]) => {
      const p = e.jugadores[pid], cartas = totalRes(p);
      const obras = [n[2] ? `${n[2]} ${n[2] > 1 ? 'ciudades' : 'ciudad'}` : '', n[1] ? `${n[1]} ${n[1] > 1 ? 'pueblos' : 'pueblo'}` : ''].filter(Boolean).join(' y ');
      return `<span class="frena" style="--c:${colorDe(p)}">${cara(p, 'cara mini')}<span><b>${nombreDe(p)}</b>${obras}${pid === YO ? '' : `, ${cartas} ${cartas === 1 ? 'recurso' : 'recursos'}`}</span></span>`;
    }).join('');
    return `<em>${t.nombre}${c.num ? ` <strong>${c.num}</strong> · sale ${pips(c.num)} de 36` : ' · no produce'}</em>
      <span class="frenados">${gente || '<em>No hay construcciones: no frena a nadie.</em>'}</span>
      ${tocada ? `<button class="principal" data-a="mandar" data-v="${id}"><b>Mandar la amenaza acá</b></button>` : ''}`;
  }

  function avisarColocar() {
    let texto = null, clave = null, sub = 'Tocá uno de los lugares marcados en el mapa';
    const mio = e.actual === YO && e.fase !== 'fin';
    if (mio && e.fase === 'preparacion') { texto = e.prep.paso === 'aldea' ? 'Colocá tu pueblo' : 'Colocá tu camino'; clave = 'p' + e.prep.idx + e.prep.paso; }
    else if (mio && e.fase === 'barbaros') { texto = 'Mové la amenaza'; clave = 'b' + e.turno; sub = subBandidos(null); }
    else if (mio && ctx.modo) { texto = `Colocá tu ${{ camino: 'camino', aldea: 'pueblo', ciudad: 'ciudad' }[ctx.modo] || ctx.modo}`; clave = 'm' + ctx.modo + e.turno; }
    if (!texto) { colocarEl.className = ''; claveColocar = null; return; }
    if (clave === claveColocar) return;
    claveColocar = clave;
    colocarEl.innerHTML = `<div style="--c:${colorDe(e.jugadores[YO])}">${PIN}<p><b>${texto}</b><span class="sub1">${sub}</span></p></div>`;
    colocarEl.className = '';
    void colocarEl.offsetWidth;
    colocarEl.className = e.fase === 'barbaros' ? 'visible bandidos' : 'visible';
    if (e.fase === 'preparacion') sonido.turno();
  }

  function pintarJugadores() {
    const fin = e.fase === 'fin';
    $('jugadores').style.setProperty('--n', e.jugadores.length);
    $('jugadores').innerHTML = e.jugadores.map(p => {
      const civ = { ...CIVS[p.civ], color: colorDe(p) };
      const activo = e.actual === p.id && !fin;
      const sel = detalle && detalle.clase === 'jugador' && detalle.id === p.id;
      const piezas = [['camino', 'Caminos', caminosDe(e, p.id)], ['aldea', 'Pueblos', cuenta(e, p.id, 1)], ['ciudad', 'Ciudades', cuenta(e, p.id, 2)]]
        .map(([t, n, usadas]) => `<span class="${usadas >= LIMITES[t] ? 'agotado' : ''}" title="${n} que le quedan por construir: ${LIMITES[t] - usadas} de ${LIMITES[t]}">${GL[t]}<b>${LIMITES[t] - usadas}</b></span>`).join('');
      return `<div class="jug${activo ? ' activo' : ''}${sel ? ' sel' : ''}${p.id === YO ? ' yo' : ''}${p.ausente ? ' ausente' : ''}${jugAbierta === p.id ? ' abierta' : ''}" data-a="verjug" data-v="${p.id}" style="--c:${civ.color}" title="${chica.matches ? 'Tocá para ver sus piezas en el mapa y lo que tiene.' : jugAbierta === p.id ? 'Tocá para achicarla.' : 'Tocá para ver lo que tiene y sus piezas.'}">
        ${cara(p)}
        <div class="nom"><b>${quienEs(p)}</b><span>${civ.nombre}${p.ausente ? ' · desconectado' : ''}</span></div>
        <div class="pts" title="Puntos de victoria${p.id !== YO && !fin ? ' a la vista' : ''}: se gana con ${metaJ()}${secretos(p) ? `. Tenés ${secretos(p)} en secreto por tus reliquias: los rivales no las ven.` : ''}">${PV}<b>${puntos(e, p.id, fin)}</b>${secretos(p) ? `<i class="secreto">+${secretos(p)}</i>` : ''}</div>
        <div class="chips">
          <span class="${totalRes(p) > LIMITE_MANO && !fin ? 'rojo' : ''}" title="Recursos en la mano${totalRes(p) > LIMITE_MANO && !fin ? `: más de ${LIMITE_MANO}. Si sale un 7, descarta ${Math.floor(totalRes(p) / 2)}` : ''}">${GL.mano}<b>${totalRes(p)}</b></span>
          <span title="Tesoros guardados">${GL.carta}<b>${susCartas(p).length}</b></span>
          <span class="${e.granEjercito === p.id ? 'oro' : ''}" title="Caballeros usados${e.granEjercito === p.id ? ': tiene el Mayor Ejército' : ''}">${GL.espada}<b>${p.exploradores}</b></span>
          <span class="${e.granRuta === p.id ? 'oro' : ''}" title="Cadena de caminos más larga${e.granRuta === p.id ? ': tiene la Mayor Ruta Comercial' : ''}">${GL.ruta}<b>${rutaMasLarga(e, p.id)}</b></span>
        </div>
        <div class="stock">${piezas}${activo && ctx.reloj ? '<u id="reloj" title="Tiempo que le queda para jugar"></u>' : ''}<span class="insig">${insignias(p)}</span></div>
        ${jugAbierta === p.id && !chica.matches ? `<button class="verficha" data-a="fichajug" data-v="${p.id}">${sel ? 'Cerrar ficha' : 'Ver ficha y mapa'}</button>` : ''}
        ${activo ? `<em class="juega">${p.id === YO ? 'Tu turno' : p.ausente ? 'No está' : 'Juega'}</em>` : ''}
      </div>${globo(p)}`;
    }).join('');
    pintarReloj();
  }

  // Vista 3D de la casilla elegida, tomada de la escena. Se vuelve a sacar solo si cambió algo en la partida.
  function fotoCasilla(id) {
    const clave = `${id}:${e.registro.length}:${e.barbaros}`;
    if (fotoDet.clave !== clave) fotoDet = { clave, src: h.fotoCasilla(id) };
    return fotoDet.src ? `<img class="vista3d" src="${fotoDet.src}" alt="" draggable="false">` : '';
  }
  function fotoPuerto(id) {
    const clave = `p${id}:${e.registro.length}`;
    if (fotoDet.clave !== clave) fotoDet = { clave, src: h.fotoPuerto(id) };
    return fotoDet.src ? `<img class="vista3d" src="${fotoDet.src}" alt="" draggable="false">` : '';
  }

  // Detalle de lo que se tocó en el mapa: una casilla o un jugador.
  function detalleCasilla(c) {
    const t = TERRENOS[c.terreno];
    const cercada = e.barbaros === c.id;
    const porJug = new Map();
    for (const vid of c.vertices) {
      const ed = e.vertices[vid].edificio;
      if (!ed) continue;
      if (!porJug.has(ed.dueno)) porJug.set(ed.dueno, [0, 0, 0]);
      porJug.get(ed.dueno)[ed.nivel]++;
    }
    const filas = [...porJug].map(([pid, n]) => {
      const p = e.jugadores[pid];
      const saca = n[1] * PRODUCE_NIVEL[1] + n[2] * PRODUCE_NIVEL[2];
      const partes = [n[1] ? `${n[1]} ${n[1] > 1 ? 'pueblos' : 'pueblo'}` : '', n[2] ? `${n[2]} ${n[2] > 1 ? 'ciudades' : 'ciudad'}` : ''].filter(Boolean).join(' y ');
      const frenado = cercada;
      return `<tr><td class="quiencosecha">${cara(p, 'cara mini')} ${nombreDe(p)}</td><td>${partes}</td><td>${t.res ? (frenado ? 'frenado' : `+${saca} ${mini(t.res)}`) : ''}</td></tr>`;
    }).join('');
    const puertos = e.puertos.filter(p => c.vertices.includes(p.a) || c.vertices.includes(p.b))
      .map(p => (p.tipo ? `${RES_INFO[p.tipo].nombre.toLowerCase()} 2:1` : 'general 3:1'));
    const libres = c.vertices.filter(vid => !e.vertices[vid].edificio && e.vertices[vid].vecinos.every(w => !e.vertices[w].edificio)).length;
    return `<header style="--c:${t.res ? RES_INFO[t.res].color : '#e3cf95'}"><b>${t.nombre}</b><button class="x" data-a="cerrardet" title="Cerrar">×</button></header>
      ${fotoCasilla(c.id)}
      <div class="cuerpo">
        ${t.res ? `<p>${mini(t.res)} Da <b>${RES_INFO[t.res].nombre.toLowerCase()}</b> cuando sale el <b class="num${c.num === 6 || c.num === 8 ? ' fuerte' : ''}">${c.num}</b></p>
        <p class="tenue">Sale ${pips(c.num)} de cada 36 tiradas (${Math.round((pips(c.num) / 36) * 100)} %).</p>` : '<p>No produce nada.</p>'}
        ${cercada ? '<p class="alerta">Cercada por la amenaza: no produce.</p>' : ''}
        <h4>Quién cosecha acá</h4>
        ${filas ? `<table>${filas}</table>` : '<p class="tenue">Nadie todavía.</p>'}
        <p class="tenue">${libres ? `${libres} ${libres > 1 ? 'esquinas libres' : 'esquina libre'} para fundar.` : 'Sin esquinas libres para fundar.'}${puertos.length ? ` Puerto: ${puertos.join(', ')}.` : ''}</p>
      </div>`;
  }

  // Tesoros de un jugador: los que usó, a la vista; los que guarda, en su cofre cerrado (salvo los tuyos).
  function cartasDe(p) {
    const ver = p.id === YO || e.fase === 'fin';
    const carta = (tipo, n, extra = '') => `<span class="cartita tes${extra}" title="${CARTAS[tipo].nombre}${n > 1 ? ' ×' + n : ''}">${arteTes(tipo, p)}${n > 1 ? `<b>${n}</b>` : ''}</span>`;
    const jugadas = Object.entries(p.usadas || {}).map(([t, n]) => carta(t, n)).join('');
    const cuenta = {};
    for (const c of susCartas(p)) cuenta[c.tipo] = (cuenta[c.tipo] || 0) + 1;
    const guarda = ver
      ? Object.entries(cuenta).map(([t, n]) => carta(t, n, ' propia')).join('')
      : p.cartas.map(() => `<span class="cartita tes" title="Tesoro sin abrir">${arteTes('cofre', p)}</span>`).join('');
    return `<p class="tenue">Usados</p><div class="cartitas">${jugadas || '<span class="tenue">Ninguno todavía.</span>'}</div>
      <p class="tenue">${ver ? 'Guardados' : `En sus cofres: ${p.cartas.length}`}</p><div class="cartitas">${guarda || '<span class="tenue">Ninguno.</span>'}</div>`;
  }

  // Qué cosecha un jugador: por recurso, con qué números y cuánto, y cuánto da en promedio por tirada.
  function produccion(p) {
    const prod = Object.fromEntries(RES.map(r => [r, { nums: new Map(), frenados: new Set(), esperado: 0 }]));
    for (const v of e.vertices) {
      if (!v.edificio || v.edificio.dueno !== p.id) continue;
      for (const cid of v.casillas) {
        const c = e.casillas[cid];
        const r = TERRENOS[c.terreno].res;
        if (!r) continue;
        const n = PRODUCE_NIVEL[v.edificio.nivel];
        prod[r].nums.set(c.num, (prod[r].nums.get(c.num) || 0) + n);
        if (e.barbaros !== c.id) prod[r].esperado += (n * pips(c.num)) / 36;
        else prod[r].frenados.add(c.num);
      }
    }
    return prod;
  }

  // Ayudamemoria: qué cosechás y de dónde pueden salir los puntos. Queda a la derecha, en el lugar de la ficha.
  let memo = false;
  // Arranca abierto si hay lugar al costado del mapa; después se respeta lo que se haya elegido.
  const holgada = innerWidth >= 1200 && innerHeight >= 800;
  try { const g = localStorage.getItem('imperios-memo'); memo = !chica.matches && (g ? g === 'si' : holgada); } catch { memo = !chica.matches && holgada; }
  function memoBono(k) {
    const yo = e.jugadores[YO], mio = valorBono(k, yo), dueno = duenoBono(k), otros = Math.max(...e.jugadores.filter(p => p.id !== YO).map(p => valorBono(k, p)));
    const falta = Math.max(1, Math.max(BONOS[k].min, otros >= BONOS[k].min ? otros + 1 : 0) - mio);
    const cosa = { ruta: n => `${n} ${n === 1 ? 'camino seguido' : 'caminos seguidos'}`, ejercito: n => `${n} ${n === 1 ? 'caballero jugado' : 'caballeros jugados'}`, puerto: n => `${n} en puertos` }[k];
    const nota = dueno === YO ? `Es ${BONOS[k].masc ? 'tuyo' : 'tuya'}, con ${cosa(mio)}.`
      : `Llevás ${cosa(mio)}: te ${falta === 1 ? 'falta 1' : 'faltan ' + falta}${dueno !== null ? ` para sacársel${BONOS[k].masc ? 'o' : 'a'} a ${nombreDe(e.jugadores[dueno])}` : ''}.`;
    return `<li class="${dueno === YO ? 'mio' : ''}"><button data-a="bono" data-v="${k}" title="Ver el detalle de este logro"><b>+2</b><span>${BONOS[k].nombre}<small>${nota}</small></span></button></li>`;
  }
  function pintarMemo() {
    const el = $('memo'), ver = memo && !detalle && e && e.fase !== 'fin' && e.jugadores[YO];
    if (!ver) { el.innerHTML = ''; return; }
    const yo = e.jugadores[YO], prod = produccion(yo), dado = yo.cosechado || {};
    const filas = RES.map(r => {
      const nums = [...prod[r].nums].sort((a, b) => a[0] - b[0]).map(([num, n]) => `<i class="ch${prod[r].frenados.has(num) ? ' fren' : ''}"${prod[r].frenados.has(num) ? ' title="Frenado por la amenaza"' : ''}>${num}${n > 1 ? `<sup>×${n}</sup>` : ''}</i>`).join('');
      return `<tr><td>${icono(r)}</td><td>${nums || '<span class="tenue">nada</span>'}</td><td>${prod[r].esperado ? (prod[r].esperado * 10).toFixed(1).replace('.', ',') : '0'}</td><td>${dado[r] || 0}</td></tr>`;
    }).join('');
    const nP = cuenta(e, YO, 1), nC = cuenta(e, YO, 2), nM = susCartas(yo).filter(c => c.tipo === 'monumento').length;
    const li = (n, t, nota) => `<li><b>+${n}</b><span>${t}<small>${nota}</small></span></li>`;
    const bajado = el.querySelector('.cuerpo') ? el.querySelector('.cuerpo').scrollTop : 0;
    el.innerHTML = `<section class="bloque"><header style="--c:${colorDe(yo)}"><b>Ayudamemoria</b><button class="x" data-a="memo" title="Esconder. Se vuelve a abrir con el botón Puntos, sobre tu panel.">×</button></header>
      <div class="cuerpo">
        <h4>Lo que cosechás</h4>
        <table><tr><th></th><th>sale con</th><th title="Promedio cada 10 tiradas de dados, sin contar lo que frena la amenaza">cada 10 tiradas</th><th title="Lo que ya cosechaste en esta partida">llevás</th></tr>${filas}</table>
        <h4>Cómo sumar puntos <em>${susPuntos(YO)} de ${metaJ()}</em></h4>
        <ul>${li(1, 'Fundar un pueblo', `Tenés ${nP}. Te quedan ${LIMITES.aldea - nP}.`)}${li(1, 'Pasar un pueblo a ciudad', `Vale 2 y cosecha doble. Tenés ${nC}.`)}
          ${bonosActivos().map(memoBono).join('')}
          ${li(1, 'Encontrar una reliquia', nM ? `Tenés ${nM}, en secreto.` : 'Sale al comprar tesoros. Los rivales no la ven.')}</ul>
      </div></section>`;
    ponerFotos(el);
    if (bajado) el.querySelector('.cuerpo').scrollTop = bajado;
  }

  function detalleJugador(p) {
    const civ = { ...CIVS[p.civ], color: colorDe(p) };
    const fin = e.fase === 'fin';
    const prod = produccion(p);
    const filas = RES.map(r => {
      const nums = [...prod[r].nums].sort((a, b) => a[0] - b[0]).map(([num, n]) => `<span class="ch">${num}${n > 1 ? `<sup>×${n}</sup>` : ''}</span>`).join('');
      return `<tr><td>${mini(r)} ${RES_INFO[r].nombre}</td><td>${nums || '<span class="tenue">nada</span>'}</td><td class="tenue">${prod[r].esperado ? prod[r].esperado.toFixed(2) : ''}</td></tr>`;
    }).join('');
    const total = RES.reduce((s, r) => s + prod[r].esperado, 0);
    const ps = [...puertosDe(e, p.id)].map(t => (t === 'general' ? 'general 3:1' : `${RES_INFO[t].nombre.toLowerCase()} 2:1`));
    const bonos = bonosActivos().filter(k => duenoBono(k) === p.id).map(k => BONOS[k].nombre);
    // Lo que se sabe de este jugador, con dibujos: piezas en el mapa, caballeros jugados, logros y lo que guarda.
    const ver = p.id === YO || fin;
    const nPueblos = cuenta(e, p.id, 1), nCiudades = cuenta(e, p.id, 2), nCaminos = caminosDe(e, p.id);
    const renglon = (nombre, texto, glifo, n) => `<div class="ren"><span>${nombre}</span><div class="piezas">${n ? glifo.repeat(n) : '<i class="tenue">ninguno</i>'}</div><b>${texto}</b></div>`;
    const naipe = (tipo, extra = '') => `<span class="cartita tes${extra}" title="${CARTAS[tipo].nombre}">${arteTes(tipo, p)}</span>`;
    const caballeros = naipe('explorador').repeat(p.exploradores);
    const otras = Object.entries(p.usadas || {}).filter(([t]) => t !== 'explorador').map(([t, n]) => naipe(t).repeat(n)).join('');
    const manoRes = ver
      ? RES.filter(r => p.res[r] > 0).map(r => `<span class="lote chico">${icono(r)}<b>×${p.res[r]}</b></span>`).join('')
      : '<span class="cartita dorso res"></span>'.repeat(Math.min(totalRes(p), 14));
    const guarda = ver ? susCartas(p).map(c => naipe(c.tipo, ' propia')).join('') : `<span class="cartita tes">${arteTes('cofre', p)}</span>`.repeat(p.cartas.length);
    const logros = bonosActivos().filter(k => duenoBono(k) === p.id)
      .map(k => `<button class="logrojug" data-a="bono" data-v="${k}" title="${BONOS[k].nombre}: +2 puntos">${foto(`/bonos/${k}-${p.civ}.jpeg`, 'lam')}<span>${BONOS[k].nombre}<b>+2</b></span></button>`).join('');
    const puertosJug = [...puertosDe(e, p.id)].map(t => `<span class="puertojug">${t === 'general' ? '<b>3:1</b> general' : `${icono(t)}<b>2:1</b>`}</span>`).join('');
    return `<header style="--c:${civ.color}"><b class="conCara">${cara(p, 'cara mini')}${quienEs(p)} (${civ.nombre})</b><button class="x" data-a="cerrardet" title="Cerrar">×</button></header>
      ${foto(`/facciones/${p.civ}.jpeg`, 'vista3d presenta')}
      <div class="cuerpo">
        <p><b class="grande">${puntos(e, p.id, fin)}</b>${secretos(p) ? ` <b class="massecreto">+ ${secretos(p)} ${secretos(p) > 1 ? 'secretos' : 'secreto'}</b>` : ''} de ${metaJ()} puntos${!fin ? ' a la vista' : ''}${bonos.length ? ` · <em>${bonos.join(' y ')}</em>` : ''}</p>
        ${filaPuntos(susPuntos(p.id, p.id === YO || fin))}
        ${logros ? `<div class="logrosjug">${logros}</div>` : ''}
        <div class="sabemos" style="--c:${civ.color}">
          ${renglon('Pueblos', nPueblos, GL.aldea, nPueblos)}
          ${renglon('Ciudades', nCiudades, GL.ciudad, nCiudades)}
          ${renglon('Caminos', `${nCaminos} · ruta de ${rutaMasLarga(e, p.id)}`, GL.camino, nCaminos)}
          <div class="ren"><span>Caballeros</span><div class="cartitas">${caballeros || '<i class="tenue">ninguno</i>'}</div><b>${p.exploradores}</b></div>
          ${otras ? `<div class="ren"><span>Otros tesoros</span><div class="cartitas">${otras}</div><b></b></div>` : ''}
          <div class="ren"><span>Recursos</span><div class="cartitas">${manoRes || '<i class="tenue">sin recursos</i>'}</div><b>${totalRes(p)}</b></div>
          <div class="ren"><span>${ver ? 'Tesoros' : 'Tesoros ocultos'}</span><div class="cartitas">${guarda || '<i class="tenue">ninguno</i>'}</div><b>${susCartas(p).length}</b></div>
          ${puertosJug ? `<div class="ren"><span>Puertos</span><div class="cartitas">${puertosJug}</div><b></b></div>` : ''}
        </div>
        ${skinsJugador(p)}
        <h4>Qué cosecha y con qué número</h4>
        <table>${filas}</table>
        <p class="tenue">En promedio ${total.toFixed(2)} recursos por tirada.</p>
      </div>`;
  }

  // Cuántas veces salió cada número y cuántas se esperaban con las tiradas que van. La raya marca lo esperado.
  function dadosHtml() {
    const { total, filas, veredicto, rareza, faltan } = resumenDados(e), coma = x => x.toFixed(1).replace('.', ',');
    const tope = Math.max(3, ...filas.map(f => Math.max(f.salio, f.espera))) * 1.06, cien = rareza === null ? '' : rareza < 1 ? 'menos de 1' : Math.round(rareza);
    const [titulo, dice] = {
      pocas: total ? ['Todavía son pocas tiradas', `Con ${faltan} más ya se puede decir si los números vienen parejos.`] : ['Todavía no se tiraron los dados', 'Acá vas a ver cuántas veces sale cada número.'],
      normal: ['Los números vienen como se espera', `De cada 100 partidas con dados justos, ${cien} salen igual o más desparejas que esta.`],
      algo: ['Vienen algo desparejos, pero es normal', `De cada 100 partidas con dados justos, ${cien} salen igual o más desparejas que esta.`],
      raro: ['Es una racha poco común', `De cada 100 partidas con dados justos, ${rareza < 1 ? '' : 'solo '}${cien} ${cien === 1 || rareza < 1 ? 'sale' : 'salen'} así de despareja${cien === 1 || rareza < 1 ? '' : 's'}. Pasa cada tanto: no quiere decir que los dados estén mal.`],
    }[veredicto];
    return `<section class="conteo" aria-label="Los números que salieron"><h3>Los números que salieron<span>${total} ${total === 1 ? 'tirada' : 'tiradas'}</span></h3>
      <div class="comovienen ${veredicto}"><b>${titulo}</b><p>${dice}</p></div>
      <table><thead><tr><th>Número</th><th><i class="marcaesp"></i>Lo esperado</th><th>Salió</th><th>Debería</th></tr></thead><tbody>${filas.map(f => `<tr class="${f.lado > 0 ? 'mas' : f.lado < 0 ? 'menos' : ''}"><th scope="row" class="${f.n === 6 || f.n === 8 ? 'f' : ''}" title="Sale ${f.de36} de cada 36 tiradas">${f.n}</th>
        <td><div class="barrasale"><i style="width:${f.salio / tope * 100}%"></i><u style="left:${f.espera / tope * 100}%"></u></div></td><td><b>${f.salio}</b>${f.lado ? `<small>${f.lado > 0 ? 'de más' : 'de menos'}</small>` : ''}</td><td>${coma(f.espera)}</td></tr>`).join('')}</tbody></table>
      <p class="tenue">Cada 36 tiradas se espera que el 7 salga 6 veces, el 6 y el 8 salgan 5, y el 2 y el 12 una sola. No se cuenta el sorteo del comienzo.</p></section>`;
  }

  // Plano del panal con el orden en que se repartieron los números.
  function mapaHtml() {
    const K = 23;
    const hexes = e.casillas.map(c => {
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI / 180) * (30 + 60 * i);
        return `${(c.x + Math.cos(a) * 0.96) * K},${(c.z + Math.sin(a) * 0.96) * K}`;
      }).join(' ');
      const color = '#' + TERRENOS[c.terreno].color.toString(16).padStart(6, '0');
      return `<polygon points="${pts}" fill="${color}" stroke="#2c241a" stroke-width="1.5"><title>Lugar ${c.id + 1} de la espiral: ${TERRENOS[c.terreno].nombre}${c.num ? ', número ' + c.num : ''}</title></polygon>
        <text x="${c.x * K}" y="${c.z * K + 6}" class="n${c.num === 6 || c.num === 8 ? ' f' : ''}">${c.num || ''}</text>
        <text x="${c.x * K}" y="${c.z * K - 8}" class="o">${c.id + 1}</text>`;
    }).join('');
    const camino = e.casillas.map(c => `${c.x * K},${c.z * K}`).join(' ');
    const cuantos = Object.entries(REPARTO).map(([t, n]) => `${n} ${TERRENOS[t].nombre.toLowerCase()}`).join(', ');
    return `<div class="cuerpo conconteo">${dadosHtml()}<section><h3>Cómo se armó el mapa</h3>
      <svg class="plano" viewBox="-112 -98 224 196">${hexes}<polyline points="${camino}" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="1.3" stroke-dasharray="3 3"/></svg>
      <p class="tenue">El mapa es siempre un panal de 19 casillas: ${cuantos}. Dónde cae cada terreno se sortea en cada partida.</p>
      <p class="tenue">Los números se reparten en un orden fijo (${SECUENCIA.join(', ')}) recorriendo el panal en espiral, de afuera hacia adentro: la línea punteada y el número chico de cada casilla muestran el recorrido de esta partida. El desierto no lleva número y se saltea.</p>
    </section></div>`;
  }

  function estadoCarta(tipo, g) {
    if (tipo === 'monumento') return 'Suma 1 punto sola: no hace falta usarla y los rivales no la ven.';
    if (g && g.nuevas === g.n) return 'Llegó en este turno: lo podés usar desde el próximo.';
    if (ctx.jugables.includes(tipo)) return 'Listo: tocalo para usarlo ahora.';
    if (e.cartaJugada && e.actual === YO) return 'Ya usaste un tesoro en este turno.';
    return 'Se usa en tu turno, después de tirar los dados. Uno solo por turno.';
  }

  function cartasInfoHtml() {
    const yo = e.jugadores[YO];
    const filas = Object.entries(CARTAS).map(([tipo, c]) => {
      const tengo = susCartas(yo).filter(x => x.tipo === tipo).length;
      return `<div class="fichacarta tes"><i>${arteTes(tipo, yo)}</i><div><b>${c.nombre}</b> <span class="tenue">${c.n} entre los cofres${tengo ? ` · tenés ${tengo}` : ''}</span><br>${c.texto}</div></div>`;
    }).join('');
    return `<div class="cuerpo">
      <p class="tenue">Cada cofre trae uno al azar. Lo que sale se puede usar recién desde tu próximo turno, después de tirar los dados, y solo uno por turno. El Caballero también se puede usar antes de tirar. Quedan ${e.mazo.length} cofres.</p>
      ${filas}
    </div>`;
  }

  function pintarLateral() {
    // A la derecha queda solo la ficha de lo que se tocó en el mapa. El registro y lo informativo están en la tuerca.
    const ficha = !detalle ? '' : detalle.clase === 'casilla' ? detalleCasilla(e.casillas[detalle.id])
      : detalle.clase === 'puerto' ? detallePuerto(e.puertos[detalle.id]) : detalleJugador(e.jugadores[detalle.id]);
    // Si se redibuja la misma ficha, queda donde se la estaba leyendo.
    const clave = detalle ? `${detalle.clase}${detalle.id}` : '', viejo = $('lateral').querySelector('.cuerpo');
    const bajado = viejo && $('lateral').dataset.clave === clave ? viejo.scrollTop : 0;
    $('lateral').dataset.clave = clave;
    $('lateral').innerHTML = ficha ? `<section class="bloque detalle">${ficha}</section>` : '';
    ponerFotos($('lateral'));
    const cuerpo = $('lateral').querySelector('.cuerpo');
    if (cuerpo && bajado) cuerpo.scrollTop = bajado;
  }

  // Ficha de un puerto: qué cambia, quién lo usa y cómo se consigue.
  function detallePuerto(p) {
    if (!p) return '';
    const r = p.tipo;
    const nombre = r ? `Puerto de ${RES_INFO[r].nombre.toLowerCase()}` : 'Puerto general';
    const duenos = [...new Set([p.a, p.b].map(v => e.vertices[v].edificio).filter(Boolean).map(ed => ed.dueno))];
    const filas = duenos.map(pid => `<tr><td class="quiencosecha">${cara(e.jugadores[pid], 'cara mini')} ${nombreDe(e.jugadores[pid])}</td><td>lo usa</td></tr>`).join('');
    const libres = [p.a, p.b].filter(v => !e.vertices[v].edificio && e.vertices[v].vecinos.every(w => !e.vertices[w].edificio)).length;
    const mio = duenos.includes(YO);
    return `<header style="--c:${r ? RES_INFO[r].color : '#f1ece0'}"><b>${nombre}</b><button class="x" data-a="cerrardet" title="Cerrar">×</button></header>
      ${fotoPuerto(e.puertos.indexOf(p))}
      <div class="cuerpo">
        <p class="tasagrande">${r ? `${icono(r)}${icono(r)} <span>→</span> 1 a elección` : '3 iguales <span>→</span> 1 a elección'}</p>
        <p>${r ? `Quien tiene este puerto le cambia al banco <b>2 de ${RES_INFO[r].nombre.toLowerCase()} por 1</b> recurso cualquiera.` : 'Quien tiene este puerto le cambia al banco <b>3 recursos iguales por 1</b> cualquiera, sea cual sea.'} Sin puerto el banco cobra ${TASA_BANCO} por 1.</p>
        <h4>Quién lo usa</h4>
        ${filas ? `<table>${filas}</table>` : '<p class="tenue">Nadie todavía.</p>'}
        <p class="${mio ? 'ok' : 'tenue'}">${mio ? 'Es tuyo: ya lo podés usar desde Comerciar.' : libres ? `Se consigue fundando un pueblo en una de sus dos esquinas (${libres} ${libres > 1 ? 'libres' : 'libre'}): son las que tienen pasarela al muelle.` : 'Sus esquinas ya no están libres para fundar.'}</p>
        <p class="tenue">La amenaza no frena los puertos: solo corta la cosecha de la casilla que ocupa.</p>
      </div>`;
  }

  // Antes de irse: qué se pierde. En una sala el lugar queda guardado; contra bots la partida queda guardada en este equipo.
  const conGente = () => h.conOtros();
  // Lo que puede tocar quien mira: reaccionar, leer la partida y acomodar cómo la ve y la oye.
  const DE_MIRAR = ['dejarver', 'salirpartida', 'cortarespera', 'reaccionar', 'nada', 'verjug', 'fichajug', 'cerrardet', 'info', 'bono', 'verruta', 'cerrar', 'descubrecerrar', 'paseo', 'comofue', 'audioabrir', 'sonido', 'musica', 'gusto', 'seguirjugadas', 'calidad'];
  const PARA_MIRAR = ['reg', 'logros', 'mapa', 'reglas', 'ajustes'];
  // Quiénes miran esta partida. La lista la ven todos los que juegan; sacarlos, solo el admin.
  let mirones = [], mandoSala = false;
  const OJO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const gradas = document.createElement('div'); gradas.id = 'gradas'; gradas.innerHTML = '<button data-a="info" data-v="mirones" hidden></button><div role="status"></div>'; raiz.append(gradas);
  const mironesHtml = () => `<div class="mirones"><p class="tenue">Ven el mapa y lo que está a la vista de todos. No ven los recursos ni los tesoros de nadie.${mandoSala ? ' Si sacás a alguien, no puede volver a mirar esta partida.' : ''}</p>${mirones.length ? `<ul>${mirones.map(x => `<li>${OJO}<b>${x.nombre}</b>${mandoSala ? `<button data-a="echar" data-v="${x.id}">Sacar</button>` : ''}</li>`).join('')}</ul>` : '<p>No hay nadie mirando ahora.</p>'}</div>`;
  // Mirando la partida de un amigo: su nombre, o null. No hay mano ni botones de juego, solo una barra para salir.
  let miro = null;
  function dejarDeMirar() { enInicio = true; detalle = null; info = null; bonoModal = null; jugAbierta = null; salirConf = false; h.nueva(); menu = 'salas'; avisoSala = ''; pintarCapa(); h.salas('abrir'); }
  const htmlSalir = () => miro ? ventana({ id: 'dejarpartida', titulo: '¿Dejar de mirar?', clase: 'chica', cerrar: ['salirpartida', 'no'], cuerpo: '<p>Volvés a tu isla. La partida sigue sin cambios.</p>',
    pie: '<div><button data-a="salirpartida" data-v="no">Seguir mirando</button><button class="avanzar" data-a="dejarver">Dejar de mirar</button></div>' }) : ventana({ id: 'dejarpartida', titulo: '¿Dejar la partida?', clase: 'chica', cerrar: ['salirpartida', 'no'],
    cuerpo: conGente() ? `<p class="pierdes">Si no volvés antes de que termine, perdés <b>${vestibulo.castigo()}</b>.</p><p>Los demás siguen jugando y ven que abandonaste. En cada turno tuyo te esperan 20 segundos y después pasa solo. Mientras dure podés volver a entrar desde el inicio.</p>` : '<p>No perdés puntos ni polvo.</p><p>Queda guardada en este equipo: podés seguirla desde el inicio. Si no volvés en 15 minutos se cierra sola y te avisamos.</p>',
    pie: `<div><button data-a="salirpartida" data-v="no">Seguir jugando</button><button class="avanzar" data-a="nueva">Dejar la partida</button></div>` });
  // El panel de la tuerca: al costado en una computadora, abajo en un celular. El mapa y los dados quedan siempre a la vista.
  const trazo = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const LOMO = {
    reg: trazo('<path d="M6 4h10a2 2 0 0 1 2 2v11.500a2.500 2.500 0 0 0 2.500 2.500H8.500A2.500 2.500 0 0 1 6 17.500zM6 4a2.300 2.300 0 0 0-2.300 2.300V8H6M9.500 9h5M9.500 13h5"/>'),
    logros: trazo('<path d="M7.500 4h9v6a4.500 4.500 0 0 1-9 0zM7.500 5.500H4.300c0 3.300 1.300 5 3.700 5.200M16.500 5.500h3.200c0 3.300-1.300 5-3.700 5.200M12 14.500V18M8.500 20h7"/>'),
    cartas: trazo('<path d="M4 11V9a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2M4 11v8h16v-8zM10 9.500h4v4.500h-4z"/>'),
    mapa: trazo('<rect x="3.500" y="9" width="11.500" height="11.500" rx="2.500"/><path d="M9.500 6l1.200-1.600a2 2 0 0 1 2.700-.4l6 4.200a2 2 0 0 1 .5 2.700L18 13.600"/><path d="M7 12.500h.01M11.500 17h.01M9.250 14.750h.01" stroke-width="2.6"/>'),
    reglas: trazo('<path d="M12 6.500C10 4.700 7 4.300 3.500 4.500v13.700c3.500-.2 6.500.2 8.500 2 2-1.800 5-2.200 8.500-2V4.500C17 4.300 14 4.700 12 6.500zM12 6.500v13.700"/>'),
    ajustes: trazo('<path d="M4 7h8M17 7h3M4 17h3M12 17h8"/><circle cx="14.500" cy="7" r="2.500"/><circle cx="9.500" cy="17" r="2.500"/>'),
    mirones: OJO,
  };
  const PUERTA = trazo('<path d="M13.500 4H5.500v16h8M10.500 12H20M16.500 8.500 20 12l-3.500 3.500"/>');
  // Una elección entre varias, y una que se prende o se apaga.
  const eleccion = (nombre, nota, botones, clase = '') => `<div class="gusto ${clase}" role="group" aria-label="${nombre}"><b>${nombre}</b><small>${nota}</small><div>${botones}</div></div>`;
  const llave = (a, si, nombre, nota) => `<button class="llave" data-a="${a}" aria-pressed="${si}"><span><b>${nombre}</b><small>${nota}</small></span><i></i></button>`;
  const volumen = (a, cual, nombre, de, apagado) => `<div class="vol${apagado ? ' mudo' : ''}"><button data-a="${a}" aria-pressed="${!apagado}" aria-label="${apagado ? 'Prender' : 'Apagar'}: ${nombre.toLowerCase()}" title="${apagado ? 'Prender' : 'Apagar'}">${PARLANTE(!apagado)}</button><b>${nombre}</b>${barraVol(cual, de, apagado, `Volumen: ${nombre.toLowerCase()}`)}</div>`;
  // Lo que cada uno acomoda a su gusto durante la partida, viendo en el mapa cómo queda.
  const ajustesHtml = () => {
    const modo = MODOS.find(([k]) => k === calidad.modo), dis = DISPOSICIONES.find(([k]) => k === disp);
    return `<p class="tenue">${miro ? 'Estás mirando: esto cambia solo cómo ves y oís la partida.' : 'Solo cambia en tu pantalla.'} Se guarda en este dispositivo.</p>
      ${miro ? '' : `<section><h3>Tu turno</h3>${htmlGustos(false, ['fin'])}</section>`}
      <section><h3>El mapa</h3>${htmlGustos(!!miro, ['terreno', 'marcas', 'nombres'])}</section>
      <section><h3>Sonido</h3>${volumen('musica', 'musica', 'Música', sonido.musica.volumen, sonido.musica.apagada)}${volumen('sonido', 'efectos', 'Efectos', sonido.volumen, sonido.callado)}${htmlGustos(!!miro, ['sonidos'])}</section>
      <section><h3>Cámara</h3>${llave('seguirjugadas', h.siguiendo(), 'Ir a cada jugada', 'La vista va a donde alguien construye o mueve la amenaza, y después vuelve.')}${miro ? '' : llave('centrarsolo', h.centrando(), 'Alejar y centrar según el turno', 'Se aleja mientras juega otro y vuelve al centro cuando te toca.')}${htmlGustos(!!miro, ['vibra'])}</section>
      <section><h3>Pantalla</h3>${miro ? '' : eleccion('Disposición', dis ? dis[2] : '', DISPOSICIONES.map(([k, n, nota]) => `<button class="${disp === k ? 'on' : ''}" data-a="disp" data-v="${k}" aria-pressed="${disp === k}" title="${nota}">${n}</button>`).join(''), 'solocompu')}
        ${eleccion('Calidad de la imagen', modo ? modo[2] : '', MODOS.map(([k, n, nota]) => `<button class="${calidad.modo === k ? 'on' : ''}" data-a="calidad" data-v="${k}" aria-pressed="${calidad.modo === k}" title="${nota}">${n}</button>`).join(''))}</section>`;
  };
  const registroHtml = () => `<ol class="cronicas">${e.registro.slice(-80).map(l => `<li style="--c:${colorDe(e.jugadores[l.pid])}">${cara(e.jugadores[l.pid], 'cara mini')}<p>${l.texto}</p></li>`).join('') || '<li class="nada">Todavía no pasó nada.</li>'}</ol>`;
  function htmlInfo() {
    if (info === 'mirones' ? miro || !conGente() : miro && !PARA_MIRAR.includes(info)) info = 'reg';
    const cuerpo = { mirones: mironesHtml, reg: registroHtml, logros: () => `<div class="logrosinfo">${bonosActivos().map(k => bonoFicha(k)).join('')}</div>`, cartas: cartasInfoHtml, mapa: mapaHtml, ajustes: ajustesHtml }[info] || reglasHtml;
    const hojas = [...PESTANAS, ...(mirones.length || info === 'mirones' ? [['mirones', `Miran (${mirones.length})`]] : [])].filter(([k]) => !miro || PARA_MIRAR.includes(k));
    const actual = hojas.find(([k]) => k === info) || ['reglas', 'Reglas'], salir = miro ? 'Dejar de mirar' : conGente() ? 'Dejar la partida' : 'Terminar partida';
    return `<div class="infocaja" data-hoja="${actual[0]}" role="dialog" aria-label="${actual[1]}">
      <h2>${actual[1]}</h2>
      <button class="cerrarx" data-a="cerrar" aria-label="Cerrar" title="Cerrar">×</button>
      <nav aria-label="Información de la partida">${hojas.map(([k, n]) => `<button class="${k === actual[0] ? 'on' : ''}" data-a="info" data-v="${k}" aria-current="${k === actual[0]}">${LOMO[k]}<b>${k === 'mapa' ? '<span class="ancho">Mapa y dados</span><span class="corto">Dados</span>' : n}</b></button>`).join('')}</nav>
      <button class="sale" data-a="${miro ? 'dejarver' : 'salirpartida'}" data-v="si" title="${salir}">${PUERTA}<b>${salir}</b></button>
      <div class="infocuerpo">${cuerpo()}</div>
    </div>`;
  }

  // Reserva por si el equipo no puede mostrar el cofre en 3D. El tesoro aparece como una carta tapada en el medio, tiembla, se da vuelta y al cerrarse cae hacia tu mano.
  // Solo la ve quien la compró. Se cierra con un toque, o sola, para no comerse el turno.
  let turnoDescubre = 0;
  function descubrir(tipo, civ, muestra = false) {
    const el = $('descubre'), mon = tipo === 'monumento', vuelta = mon ? 1.45 : 0.95, turno = ++turnoDescubre;
    if (!muestra && (!e || e.fase === 'fin')) return;
    el.innerHTML = `<div class="rayos"></div>
      <div class="gira"><div class="cara1"></div><div class="cara2">${arteCarta(tipo, civ)}${mon ? `<em>+1 ${PV}</em>` : ''}</div></div>
      <div class="dice"><small>${mon ? 'Descubriste un' : 'Te tocó'}</small><h2>${CARTAS[tipo].nombre}</h2><p>${CARTAS[tipo].texto}</p><p class="tenue">${mon ? 'Es secreto: los rivales no lo ven hasta el final.' : 'La podés jugar desde tu próximo turno.'}</p><i>Tocá para seguir</i></div>`;
    ponerFotos(el);
    el.style.setProperty('--v', vuelta + 's');
    el.className = '';
    void el.offsetWidth;
    el.className = `visible${mon ? ' monu' : ''}`;
    sonido.descubrir(tipo, vuelta);
    setTimeout(() => { if (turno === turnoDescubre) cerrarDescubre(); }, (vuelta + (mon ? 5 : 4)) * 1000);
  }
  function cerrarDescubre() {
    const el = $('descubre'), turno = ++turnoDescubre;
    if (!el.classList.contains('visible')) return;
    el.classList.add('sale');
    setTimeout(() => { if (turno === turnoDescubre) { el.className = ''; el.innerHTML = ''; } }, 380);
  }

  // Las reliquias propias: la figura en grande, girando.
  function cartaFicha() {
    const yo = e.jugadores[YO], n = susCartas(yo).filter(c => c.tipo === 'monumento').length;
    return `<div class="fichareliquia" style="--c:${colorDe(yo)}">
      ${figuraViva('monumento', yo)}
      <div><h2>${RELIQUIAS[yo.civ]}</h2><b class="suma">+${n} ${PV}</b><p>${CARTAS.monumento.texto}</p><p class="tenue">Tenés ${n} ${n === 1 ? 'reliquia' : 'reliquias'}: ${n === 1 ? 'vale' : 'valen'} 1 punto cada una. Los rivales no las ven hasta el final.</p></div>
    </div>`;
  }

  // Tus caballeros usados: una espada por cada uno y qué falta para el Mayor Ejército. Al tocarlo se abre la carrera.
  function contadorHtml(yo) {
    const n = yo.exploradores, vale = bonosActivos().includes('ejercito');
    if (e.fase === 'sorteo' || e.fase === 'preparacion' || (!vale && !n)) return '';
    const lider = e.granEjercito, mio = vale && lider === YO, rival = vale && lider !== null && !mio ? e.jugadores[lider] : null;
    const faltan = rival ? rival.exploradores + 1 - n : EJERCITO_MIN - n;
    const texto = !vale ? (n === 1 ? 'caballero usado' : 'caballeros usados') : mio ? 'Mayor Ejército' : rival ? `${faltan === 1 ? 'te falta 1' : `te faltan ${faltan}`} para pasar a ${rival.nombre}` : faltan === 1 ? 'falta 1' : `faltan ${faltan}`;
    const lugares = Math.min(5, Math.max(n, EJERCITO_MIN));
    return `<button class="ejercito${mio ? ' tuyo' : rival && faltan === 1 ? ' pelea' : ''}" data-a="bono" data-v="explorador" title="Caballeros que usaste: ${n}.${vale ? ` Con ${EJERCITO_MIN} o más, y más que nadie, tenés el Mayor Ejército (+2 puntos).` : ''} Tocá para ver cómo van todos.">
      <span class="espadas">${Array.from({ length: lugares }, (_, i) => `<i class="${i < n ? 'on' : ''}">${GL.espada}</i>`).join('')}</span><b>${n}</b><span class="falta">${texto}</span></button>`;
  }
  // Carrera por el Mayor Ejército: una barra por jugador, del que más caballeros usó al que menos.
  function carreraHtml() {
    const vale = bonosActivos().includes('ejercito'), lider = vale ? e.granEjercito : null, tope = Math.max(EJERCITO_MIN + 1, ...e.jugadores.map(p => p.exploradores));
    const filas = [...e.jugadores].sort((a, b) => b.exploradores - a.exploradores || (b.id === lider) - (a.id === lider)).map(p => `<div class="puesto${p.id === YO ? ' yo' : ''}" style="--c:${colorDe(p)}">${cara(p, 'cara chica')}
        <div class="tramo"><span>${nombreDe(p)}</span><div class="pistaejer"><u style="width:${p.exploradores / tope * 100}%"></u>${vale ? `<s style="left:${EJERCITO_MIN / tope * 100}%"></s>` : ''}</div></div>
        <b>${p.exploradores}</b>${lider === p.id ? `<em>+2 ${PV}</em>` : '<em></em>'}</div>`).join('');
    return `<div class="caja bonocaja vertical carreracaja"><button class="cerrarx" data-a="cerrar" title="Cerrar"><b>Cerrar</b> ×</button>
      <h2>${vale ? 'Mayor Ejército' : 'Caballeros usados'}</h2><div class="carrera">${filas}</div>
      <p class="tenue">${vale ? `Lo tiene quien más caballeros usó, desde ${EJERCITO_MIN} (la marca en la barra), y vale 2 puntos. En empate lo conserva quien ya lo tenía.` : 'En esta partida el Mayor Ejército no está en juego.'}</p></div>`;
  }

  function htmlBono() {
    if (bonoModal === 'explorador') return carreraHtml();
    if (bonoModal === 'monumento') return `<div class="caja bonocaja vertical"><button class="cerrarx" data-a="cerrar" title="Cerrar"><b>Cerrar</b> ×</button>${cartaFicha()}</div>`;
    return `<div class="caja bonocaja"><button class="cerrarx" data-a="cerrar" title="Cerrar"><b>Cerrar</b> ×</button>${bonoFicha(bonoModal, true)}${bonoModal === 'ruta' && e && !enInicio && e.granRuta !== null && e.fase !== 'fin' ? '<div class="linea"><button data-a="verruta"><b>Ver la ruta en el mapa</b></button></div>' : ''}</div>`;
  }

  // Modal de construcción: cada pieza gira en 3D, con su costo y lo que te queda por poner.
  function htmlConstruir() {
    const yo = e.jugadores[YO], p = ctx.puede;
    const usadas = { camino: caminosDe(e, YO), aldea: cuenta(e, YO, 1), ciudad: cuenta(e, YO, 2) };
    const nota = {
      camino: 'Une tus pueblos y abre lugar para fundar.',
      aldea: 'Vale 1 punto y cosecha 1 por casilla.',
      ciudad: 'Mejora un pueblo: 2 puntos y cosecha doble.',
      carta: 'Un caballero, una reliquia o un artefacto, al azar.',
    };
    const frenadas = [...TIPOS.map(([t]) => t), 'carta'].filter(frenada), cual = frenadas.includes(porque) ? porque : frenadas[0], dice = cual && PORQUE[cual][frenada(cual)];
    const tarjeta = (t, nombre) => {
      const esCarta = t === 'carta';
      const gratis = t === 'camino' && e.caminosGratis > 0 && e.actual === YO;
      const queda = esCarta ? `Quedan ${e.mazo.length} cofres` : `Te quedan ${LIMITES[t] - usadas[t]} de ${LIMITES[t]}`;
      const no = frenada(t);
      return `<button class="obra${no ? ' frenada' : ''}${no && t === cual ? ' vista' : ''}" data-a="${no ? 'porque' : esCarta ? 'carta' : 'modo'}" data-v="${t}" ${p[t] || no ? '' : 'disabled'}>
        ${no ? `<em class="traba">${cortoDe(t, no)}</em>` : !p[t] && p.terminar ? '<em class="traba falta">No te alcanza</em>' : ''}
        ${esCarta ? figuraViva('cofre', yo) : `<canvas data-pieza="${t}"></canvas>`}
        <b>${nombre}</b>
        <span class="costo">${gratis ? 'gratis' : costoHtml(yo.civ, t)}</span>
        <small>${nota[t]}</small>
        <small class="tenue">${queda}</small>
      </button>`;
    };
    return `<div class="caja construir" style="--c:${colorDe(yo)}">
      <button class="cerrarx" data-a="cerrar" title="Cerrar"><b>Cerrar</b> ×</button>
      <h2>Comprar</h2>
      <p class="sub">${ctx.puede.terminar ? 'Elegí qué comprar.' : 'Podés comprar en tu turno, después de tirar los dados.'}</p>
      ${dice ? `<div class="porque" role="status"><b>${dice[0]}</b><span>${dice[1]}</span></div>` : ''}
      <div class="obras">${[...TIPOS, ['carta', 'Tesoro']].map(([t, n]) => tarjeta(t, n)).join('')}</div>
    </div>`;
  }

  // Los recursos van en casilleros. Con null irían las cartas de antes.
  const conObjetos = () => 'casillero';
  // Lo cosechado que todavía viene en camino: el casillero lo suma recién cuando cae.
  const porLlegar = Object.fromEntries(RES.map(r => [r, 0]));
  async function llevarObjetos(vuelos, mesa, mio, sigue) {
    const boton = r => document.querySelector(`#panel .naipe.objeto[data-v="${r}"]`);
    const poner = (r, cae) => {
      const b = boton(r), n = Math.max(0, mesa.jugadores[mio].res[r] - porLlegar[r]);
      if (!b || !sigue()) return;
      b.innerHTML = objetoHtml(r, n, conObjetos() || 'casillero', RES_INFO[r].nombre);
      b.classList.toggle('vacio', !n);
      if (cae) { b.classList.remove('cae'); void b.offsetWidth; b.classList.add('cae'); sonido.clic(); }
    };
    const mios = vuelos.filter(v => v.pid === mio);
    for (const v of mios) porLlegar[v.r]++;
    for (const r of new Set(mios.map(v => v.r))) poner(r);
    await volarObjetos(vuelos, {
      capa: $('vuelos'), sigue,
      destino: v => (v.pid === mio && (boton(v.r) || $('panel').querySelector('.minis'))) || document.querySelector(`#jugadores .jug[data-v="${v.pid}"]`),
      alLlegar: v => { if (v.pid === mio) { porLlegar[v.r]--; poner(v.r, true); } },
    });
  }
  function manoHtml(yo, animar) {
    const obj = conObjetos();
    return RES.map(r => {
      const n = Math.max(0, yo.res[r] - porLlegar[r]);
      const sube = animar && manoPrevia[r] !== undefined && n > manoPrevia[r];
      return `<div class="contip res${recMenu === r ? ' abierto' : ''}"><button data-a="tocares" data-v="${r}" aria-expanded="${recMenu === r}" aria-label="${RES_INFO[r].nombre}: tenés ${n}. Ver qué podés hacer" class="naipe${obj ? ` objeto o-${obj}` : ''}${n ? '' : ' vacio'}${n > 1 && !obj ? ' pila' : ''}${sube ? ' sube' : ''}" style="--c:${RES_INFO[r].color}">
        ${obj ? objetoHtml(r, n, obj, RES_INFO[r].nombre) : `<span class="cant">${n}</span>${arteAntes(r)}<small>${RES_INFO[r].nombre}</small>`}</button>
        <div class="tip">${obj ? foto(`/iconos/${r}.png`, 'objetotip') : foto(`/recursos/${r}.jpeg`, 'lamina')}<b>${RES_INFO[r].nombre}</b>${n ? `Tenés ${n} en la mano.` : 'No tenés ninguno.'}<i>Tocalo para comerciar o comprar.</i></div></div>`;
    }).join('');
  }

  // Lo que se puede hacer con un recurso de la mano: cambiarlo en el banco, ofrecerlo a la mesa o gastarlo en algo.
  function menuRecurso(r) {
    const yo = e.jugadores[YO], n = yo.res[r], t = tasa(e, YO, r), p = ctx.puede, nombre = RES_INFO[r].nombre, min = nombre.toLowerCase();
    const cabeza = `<header>${icono(r)}<b>${nombre}</b><span>${n ? `tenés ${n}` : 'no tenés'}</span><button data-a="tocares" data-v="${r}" aria-label="Cerrar">×</button></header>`;
    if (!p.comercio) return `<div class="recmenu" role="dialog" aria-label="${nombre}">${cabeza}<p>${e.actual === YO ? 'Primero tirá los dados: después vas a poder comerciar y comprar.' : 'En tu turno vas a poder comerciarlo o gastarlo desde acá.'}</p></div>`;
    const usos = [...TIPOS, ['carta', 'Tesoro']].filter(([q]) => costoDe(yo.civ, q)[r]);
    return `<div class="recmenu" role="dialog" aria-label="${nombre}: qué podés hacer">${cabeza}
      <section><h5>Banco: ${t} por 1</h5>${n >= t
    ? `<div class="recbanco">${RES.filter(q => q !== r).map(q => `<button data-a="recbanco" data-v="${r}:${q}" title="Cambiar ${t} de ${min} por 1 de ${RES_INFO[q].nombre.toLowerCase()}" aria-label="Cambiar ${t} de ${min} por 1 de ${RES_INFO[q].nombre.toLowerCase()}">${icono(q)}<small>${RES_INFO[q].nombre}</small></button>`).join('')}</div>`
    : `<p>Te ${t - n === 1 ? 'falta 1' : `faltan ${t - n}`} de ${min} para cambiar.</p>`}</section>
      <section><h5>Rivales</h5><div class="recfila">${n ? `<button data-a="recrival" data-v="da:${r}"><b>Ofrecer</b></button>` : ''}<button data-a="recrival" data-v="rec:${r}"><b>Pedir</b></button></div></section>
      ${usos.length ? `<section><h5>Sirve para comprar</h5><div class="recfila">${usos.map(([q, nom]) => { const no = frenada(q); return `<button data-a="${no ? 'porque' : q === 'carta' ? 'carta' : 'modo'}" data-v="${q}" class="${p[q] ? 'listo' : ''}" ${p[q] || no ? '' : 'disabled'} title="${p[q] ? `Comprar: ${nom}` : no ? `${PORQUE[q][no].join(' ')}` : 'Todavía no te alcanza'}"><b>${nom}</b>${no ? `<small>${cortoDe(q, no)}</small>` : ''}</button>`; }).join('')}</div></section>` : ''}</div>`;
  }
  // El menú se apoya justo arriba de su naipe, sin salirse de la pantalla.
  function ubicarMenu() {
    const m = $('panel').querySelector('.recmenu'), n = $('panel').querySelector('.contip.abierto');
    if (!m || !n) return;
    const p = $('panel').getBoundingClientRect(), c = n.getBoundingClientRect(), w = m.offsetWidth;
    m.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, c.left + c.width / 2 - w / 2)) - p.left - $('panel').clientLeft}px`;
    m.style.bottom = `${p.bottom - c.top + 12 - $('panel').clientTop}px`;
  }
  addEventListener('resize', ubicarMenu);

  function desarrolloHtml(yo) {
    const grupos = {};
    for (const c of susCartas(yo)) {
      const g = grupos[c.tipo] || (grupos[c.tipo] = { n: 0, nuevas: 0 });
      g.n++;
      if (c.turno >= e.turno) g.nuevas++;
    }
    // Las reliquias no se usan: se muestran junto a los puntos y no en la mano.
    return Object.entries(grupos).filter(([tipo]) => tipo !== 'monumento').map(([tipo, g]) => {
      const jugable = ctx.jugables.includes(tipo);
      const nota = tipo === 'monumento' ? '+1 punto' : g.nuevas === g.n ? 'recién llegado' : jugable ? 'listo' : '';
      const antes = jugable && ctx.puede.tirar;
      return `<div class="contip${antes ? ' antes' : ''}">${antes ? '<span class="antesde">Podés usarlo antes de tirar</span>' : ''}<button class="naipe des tesoro${tipo === llega ? ' llega' : ''}${jugable ? ' jugable' : ''}" data-a="jugar" data-v="${tipo}" aria-label="${CARTAS[tipo].nombre}${g.n > 1 ? `, tenés ${g.n}` : ''}. ${estadoCarta(tipo, g)}" ${jugable ? '' : 'disabled'}>
        ${g.n > 1 ? `<u class="veces">×${g.n}</u>` : ''}${arteTes(tipo, yo)}<small>${CARTAS[tipo].nombre}</small><em>${nota}</em></button>
        <div class="tip"><span class="figtip">${arteTes(tipo, yo)}</span><b>${CARTAS[tipo].nombre}</b>${CARTAS[tipo].texto}<i>${estadoCarta(tipo, g)}</i></div></div>`;
    }).join('');
  }

  // Muestra de la pantalla de la partida en Assets: una partida armada, dibujada con lo mismo que se usa al jugar.
  let demo = null, gira = null, costosAntes = false;
  function pintarDemo() {
    const de = [e, ctx, YO, aviso, aLaVista];
    e = demo; aLaVista = null; YO = 0; aviso = '';
    const m = !gira ? as.demover : gira.fin ? 'fin' : 'turno', si = m !== 'espera';
    ctx = { yo: 0, modo: null, pista: si ? m === 'fin' ? 'No te queda nada por hacer: terminá el turno.' : 'Construí, comprá o usá un tesoro, comerciá o terminá el turno.' : 'Está jugando otro. Mirá tus cartas mientras tanto.', puede: { comercio: si && m !== 'fin', terminar: si, camino: si && m !== 'fin', aldea: si && m !== 'fin', carta: si && m !== 'fin' }, jugables: si && m !== 'fin' ? ['explorador'] : [], reloj: null };
    try { ponerPantalla(as.disp); pintarJugadores(); pintarPanel(); } finally { [e, ctx, YO, aviso, aLaVista] = de; }
  }
  function verDemo() {
    as.disp = disp;
    demo = h.muestra('pantalla');
    raiz.classList.add('demo-hud');
    pintarDemo();
  }
  // De qué punto de la pantalla sale cada objeto. Si la casilla quedó afuera de la vista, del borde más cercano.
  function conLugar(van) {
    const p = h.brotan([...new Set(van.map(v => v.casilla).filter(c => c !== undefined))]), entre = (x, m) => Math.max(40, Math.min(m - 40, x));
    return van.map(v => { const q = p[v.casilla] || { x: innerWidth / 2, y: innerHeight * 0.42 }; return { ...v, x: entre(q.x, innerWidth), y: entre(q.y, innerHeight) }; });
  }
  // La cosecha de una tirada. Lo que cobró cada uno manda; de qué casilla salió se deduce del número, y si no se sabe, sale del medio.
  function cosechar(ganancias) {
    const mesa = e, sale = cosechaDe(e, e.dados ? e.dados[0] + e.dados[1] : 0, YO), van = [];
    for (const p of [e.jugadores[YO], ...e.jugadores.filter(q => q.id !== YO)]) for (const r of RES) {
      const suyos = sale.filter(v => v.pid === p.id && v.r === r);
      for (let k = 0; k < Math.min((ganancias[p.id] || {})[r] || 0, p.id === YO ? 6 : 4); k++) van.push(suyos[k] || { r, pid: p.id });
    }
    if (!van.length) return;
    // En una sala el estado se reemplaza con cada novedad: siempre se mira el último.
    const viva = { get jugadores() { return (e || mesa).jugadores; } };
    llevarObjetos(conLugar(van), viva, YO, () => !enInicio && !!e && e.fase !== 'fin');
  }
  function quitarDemo() {
    if (!demo) return;
    demo = null; repisaMin = true; repisaVista = ''; manoPrevia = {};
    raiz.classList.remove('demo-hud');
    $('jugadores').innerHTML = ''; $('panel').innerHTML = '';
    ponerPantalla();
  }

  // Tirar es lo único que hay que hacer al empezar el turno: el botón va en el medio y no se redibuja mientras espera.
  // Dado visto desde una esquina: tres caras con sus puntos.
  const cubo = (clase, arriba, izq, der, punto) => `<svg class="${clase}" viewBox="0 0 60 66" aria-hidden="true"><g stroke="${izq}" stroke-width="5" stroke-linejoin="round"><path d="M30 5 55 18 30 31 5 18z" fill="${arriba}" stroke="${arriba}"/><path d="M5 20 29 33v28L5 48z" fill="${izq}"/><path d="M55 20 31 33v28l24-13z" fill="${der}" stroke="${der}"/></g><g fill="${punto}"><ellipse cx="30" cy="18" rx="5" ry="3"/><ellipse cx="11" cy="30" rx="2.6" ry="3.8" transform="rotate(-14 11 30)"/><ellipse cx="17" cy="41" rx="2.6" ry="3.8" transform="rotate(-14 17 41)"/><ellipse cx="23" cy="52" rx="2.6" ry="3.8" transform="rotate(-14 23 52)"/><ellipse cx="38" cy="50" rx="2.6" ry="3.8" transform="rotate(14 38 50)"/><ellipse cx="48" cy="32" rx="2.6" ry="3.8" transform="rotate(14 48 32)"/></g></svg>`;
  function pintarCentro() {
    const el = $('centro'), si = gira ? gira.tirar : !demo && ctx.puede.tirar;
    if (!!el.innerHTML === !!si) return;
    // La lámina de un logro taparía el botón: se cierra sola. El panel de la tuerca deja lugar.
    if (si && bonoModal) { bonoModal = null; queueMicrotask(pintarCapa); }
    el.innerHTML = si ? `<button data-a="tirar"><i>${cubo('uno', '#fffaf0', '#e2d2ae', '#c4ae80', '#3a2712')}${cubo('dos', '#d8583c', '#a93722', '#7f2415', '#fff2d2')}</i><b>Tirar dados</b></button>` : '';
  }

  let tesorosDe = null;
  function pintarPanel() {
    if (e && !enInicio && tesorosDe !== e.jugadores[YO].civ + colorDe(e.jugadores[YO])) { tesorosDe = e.jugadores[YO].civ + colorDe(e.jugadores[YO]); prepararTesoros(e.jugadores[YO].civ, colorDe(e.jugadores[YO])); const mesa = e; setTimeout(() => { if (e === mesa || !enInicio) for (const p of mesa.jugadores) if (p.id !== YO) figura('cofre', p.civ, colorDe(p)); }, 6000); }
    pintarCentro();
    if (demo || ctx.modo || e.fase === 'fin') recMenu = null;
    const nadaMas = demo ? (gira ? gira.fin : as.demover === 'fin') : sinAcciones();
    const yo = e.jugadores[YO];
    const mano = manoHtml(yo, true);
    manoPrevia = { ...yo.res };
    const p = ctx.puede;
    const des = desarrolloHtml(yo);
    // Tus logros van con tus posesiones, al lado de los materiales.
    const logros = bonosActivos().filter(k => duenoBono(k) === YO)
      .map(k => `<button class="trofeo" data-a="bono" data-v="${k}" title="${BONOS[k].nombre}: es tuya y te da 2 puntos. Tocá para ver el detalle.">${foto(`/bonos/${k}-${yo.civ}.jpeg`, 'lam')}<span>${BONOS[k].nombre}<b>+2 ${PV}</b></span></button>`).join('');
    const nRepisa = bonosActivos().filter(k => duenoBono(k) === YO).length;
    // La solapa arranca cerrada. Si hay algo nuevo adentro, llama la atención hasta que se abre.
    firmaRepisa = `${bonosActivos().filter(k => duenoBono(k) === YO).join()}`;
    if (!repisaMin || repisaSabida) repisaVista = firmaRepisa;
    repisaSabida = false;
    const repisaNueva = repisaMin && firmaRepisa !== repisaVista;
    const repisa = !nRepisa ? '' : repisaMin
      ? `<button class="repisaboton${repisaNueva ? ' nuevo' : ''}" data-a="repisa" title="${repisaNueva ? 'Tenés algo nuevo: tocá para verlo' : 'Mostrar tus logros'}"><b>Logros (${nRepisa}) ▴</b>${repisaNueva ? '<em>nuevo</em>' : ''}</button>`
      : `${logros}<button class="repisaboton" data-a="repisa" title="Esconder la repisa para ver mejor el mapa"><b>▾</b></button>`;
    // Una propuesta de cambio minimizada: queda un botón para volver a abrirla.
    const ofertaChica = ofertaMin && ofertaParaMi()
      ? `<button class="ofertamin" data-a="ofertaver" style="--c:${colorDe(e.jugadores[e.oferta.de])}" title="Volver a abrir la propuesta para aceptarla o rechazarla"><b>${e.jugadores[e.oferta.de].nombre} te propone un cambio ▴</b><span>tocá para responder</span></button>` : '';
    const nombreModo = ctx.modo ? TIPOS.find(([t]) => t === ctx.modo)[1] : '';
    // Costo de cada cosa con los materiales que ya tenés encendidos, uno por uno.
    const costoTengo = (yo, t) => {
      const c = Object.entries(costoDe(yo.civ, t));
      if (!c.length) return 'gratis';
      return c.map(([r, n]) => Array.from({ length: n }, (_, i) => mini(r).replace('class="mi"', `class="mi${i < yo.res[r] ? ' tengo' : ''}"`)).join('')).join('');
    };
    const algo = p.camino || p.aldea || p.ciudad || p.carta;
    // Tus puntos, grandes: cuentan también los secretos de tus monumentos.
    const misPts = susPuntos(YO);
    // Cada monumento es un sello pegado al puntaje, para que se entienda de dónde sale el punto extra.
    const nMonu = susCartas(yo).filter(c => c.tipo === 'monumento').length;
    const sellos = nMonu ? `<button class="sellos${llega === 'monumento' ? ' llega' : ''}" data-a="bono" data-v="monumento" title="${nMonu > 1 ? `${nMonu} reliquias: valen` : 'Reliquia: vale'} 1 punto cada una. Los rivales no las ven hasta el final.">${`<i class="sello tes">${arteTes('monumento', yo)}</i>`.repeat(nMonu)}${nMonu > 1 ? `<u>×${nMonu}</u>` : ''}</button>` : '';
    const misPuntos = `<span class="mispv${misPts >= metaJ() - 2 ? ' cerca' : ''}" title="Tus puntos de victoria: ${misPts} de ${metaJ()}${secretos(yo) ? `. ${secretos(yo)} son secretos, por tus reliquias` : ''}">${PV}<b>${misPts}</b><small>de ${metaJ()}</small>${sellos}</span>`;
    // Botones chicos sobre la esquina del panel: vista, sonido, y dónde estoy.
    // Tus logros quedan siempre a la vista, en una repisa propia sobre el panel, y no mezclados con la mano.
    const conteo = contadorHtml(yo);
    const tablaCostos = `<section class="costos" aria-label="Lo que cuesta cada cosa"><table>${[...TIPOS, ['carta', 'Tesoro']].map(([t, n]) => {
      const si = puedePagar(yo, costoDe(yo.civ, t));
      return `<tr class="${si ? 'alcanza' : ''}"><th scope="row">${GL[t]}${n}</th><td>${costoTengo(yo, t)}</td><td class="paga">${frenada(t) ? `<small title="${PORQUE[t][frenada(t)].join(' ')}">${cortoDe(t, frenada(t))}</small>` : si ? `<span title="Te alcanza">${glifo('<path d="M4 10.5l4 4 8-9"/>')}</span>` : ''}</td></tr>`;
    }).join('')}</table><button class="x" data-a="costos" aria-label="Cerrar los costos" title="Cerrar. Se vuelve a abrir con el botón Costos.">×</button></section>`;
    const flota = raiz.dataset.disp === 'flotante';
    const herramienta = (a, dibujo, nombre, nota, clase = '', extra = '') => `<button data-a="${a}" class="${clase}" title="${nota}" ${extra}>${dibujo}<span>${nombre}</span></button>`;
    const barraUtiles = () => `<nav class="utiles${utiles ? ' todas' : ''}" aria-label="Herramientas">
        ${herramienta('gestos', UTIL.avisar, 'Avisar', 'Avisale a la mesa qué recurso querés o cuál ofrecés, o mandá una reacción.', gestosAbierto ? 'on' : '', `aria-expanded="${gestosAbierto}"`)}
        ${herramienta('centrar', UTIL.centrar, 'Centrar', 'Vuelve a centrar el mapa. Arrastrar lo mueve, el botón derecho lo gira y la rueda acerca. Con el teclado: W A S D o las flechas mueven, Q y E giran.')}
        ${herramienta('memo', UTIL.puntos, 'Puntos', 'Ayudamemoria: qué recursos cosechás y de qué formas podés sumar puntos.', memo && !demo ? 'on otra' : 'otra')}
        ${herramienta('costos', UTIL.costos, 'Costos', 'Qué materiales lleva cada cosa. Queda abierta hasta que la cierres.', costos ? 'on otra' : 'otra', `aria-expanded="${costos}"`)}
        ${herramienta('ubicar', FOCO, 'Lo mío', 'Ilumina tus pueblos, ciudades y caminos y lleva la vista ahí.', 'otra')}
        ${herramienta('plano', PLANO, 'Plano', 'Vista plana: mantené apretado para esconder árboles, cerros y demás adornos.', 'otra capas')}
        ${herramienta('utiles', UTIL.mas, utiles ? 'Menos' : 'Más', utiles ? 'Mostrar menos herramientas' : 'Mostrar todas las herramientas', 'abremas', `aria-expanded="${utiles}"`)}
      </nav>`;
    const mandos = () => `<div class="mandos">
        <button data-a="construir" class="hexboton ${ctx.modo ? 'on' : algo ? 'listo' : ''}" ${p.terminar || ctx.modo ? '' : 'disabled'} title="${ctx.modo ? `Colocando: ${nombreModo}. Tocá para cancelar.` : 'Camino, pueblo, ciudad o tesoro'}"><i>${ctx.modo ? UTIL_X : BOTON.obra}</i><b>${ctx.modo ? 'Cancelar' : 'Comprar'}</b></button>
        <button data-a="comercio" class="hexboton" ${p.comercio ? '' : 'disabled'} title="Con el banco o con los rivales"><i>${BOTON.balanza}</i><b>Comerciar</b></button>
        <button class="finturno${nadaMas ? ' toca' : ''}" data-a="terminar" ${p.terminar ? '' : 'disabled'}><b>Terminar turno</b></button>
      </div>`;
    const esquina = `${ofertaChica}${repisa || conteo ? `<div class="trofeos${repisaMin || !repisa ? ' cerrada"' : ' abierta" data-a="repisa" title="Tocá el fondo para esconder tus logros"'}>${conteo}${repisa}</div>` : ''}${gestosAbierto ? `<div class="gestos" data-a="nada">
          ${[['quiero', 'Quiero'], ['doy', 'Doy']].map(([t, n]) => `<div><span>${n}</span>${RES.map(r => `<button data-a="gesto" data-v="${t}:${r}" title="${n} ${RES_INFO[r].nombre.toLowerCase()}">${icono(r)}<small>${RES_INFO[r].nombre}</small></button>`).join('')}</div>`).join('')}
          <div class="mueve"><span>Pedir</span><button data-a="gesto" data-v="mueve:amenaza" title="Pedile a la mesa que mueva la amenaza"><span class="icomueve">${MUEVE}</span><b>Mové la amenaza</b></button></div>
          <div class="caras"><span>Reacciones</span>${Object.keys(CARITAS).map(k => `<button data-a="gesto" data-v="cara:${k}" title="${CARITAS[k]}">${caraDe(yo, k)}</button>`).join('')}</div>
        </div>` : ''}${costos && !gestosAbierto && !recMenu ? tablaCostos : ''}${flota ? barraUtiles() : `<div class="esquina">
        <button data-a="gestos" class="${gestosAbierto ? 'on' : ''}" title="Avisale a la mesa qué recurso querés o cuál ofrecés, o mandá una reacción. Aparece al lado de tu tarjeta."><b>Avisar</b></button>
        <button data-a="memo" class="${memo ? 'on' : ''}" title="Ayudamemoria: qué recursos cosechás y de qué formas podés sumar puntos."><b>Puntos</b></button>
        <button data-a="costos" class="${costos ? 'on' : ''}" aria-expanded="${costos}" title="Qué materiales lleva cada cosa. Queda abierta hasta que la cierres."><b>Costos</b></button>
        <button data-a="centrar" title="Arrastrar mueve el mapa, el botón derecho lo gira y la rueda acerca. Con el teclado: W A S D o las flechas mueven, Q y E giran. Este botón vuelve a centrar el mapa."><b>Centrar</b></button>
        <button data-a="sonido" class="${sonido.callado ? '' : 'on'}" title="Activar o silenciar los efectos de sonido"><b>Sonido</b><span>${sonido.callado ? 'no' : 'sí'}</span></button>
        <button data-a="ubicar" class="foco" title="¿Dónde estoy? Ilumina tus pueblos, ciudades y caminos y lleva la vista ahí.">${FOCO}</button>
        <button data-a="plano" class="foco capas" title="Vista plana: mantené apretado para esconder árboles, cerros y demás adornos, y ver de un vistazo las construcciones de todos.">${PLANO}</button>
      </div>`}`;
    const panel = $('panel');
    panel.classList.toggle('miturno', e.actual === YO && e.fase !== 'fin');
    panel.style.setProperty('--c', colorDe(yo));
    panel.innerHTML = `${esquina}${recMenu ? menuRecurso(recMenu) : ''}
      <div class="pista">${aviso || (demo ? ctx.pista : guiaTurno())}</div>
      <div class="manofila">
        ${misPuntos}
        <span class="totalmano${totalRes(yo) > LIMITE_MANO ? ' rojo' : ''}" title="Recursos que tenés en la mano${totalRes(yo) > LIMITE_MANO ? `: más de ${LIMITE_MANO}. Si sale un 7 perdés ${Math.floor(totalRes(yo) / 2)}` : `. Con más de ${LIMITE_MANO}, un 7 te hace perder la mitad`}">${GL.mano}<b>${totalRes(yo)}</b></span>
        <div class="mano">${mano}${des ? '<span class="sep"></span>' + des : ''}</div>
        <table class="precios" title="Lo que cuesta cada cosa. Se iluminan los materiales que ya tenés; en dorado, lo que hoy te alcanza para pagar.">
          ${[...TIPOS, ['carta', 'Tesoro']].map(([t, n]) => `<tr class="${puedePagar(yo, costoDe(yo.civ, t)) ? 'alcanza' : ''}"><td>${n}</td><td>${costoTengo(yo, t)}</td></tr>`).join('')}
        </table>
      </div>
      ${flota ? mandos() : `<div class="fila">
        <button data-a="construir" class="conico ${ctx.modo ? 'on' : algo ? 'listo' : ''}" ${p.terminar || ctx.modo ? '' : 'disabled'}>
          <i class="icb">${BOTON.comprar}</i><b>${ctx.modo ? `Colocando: ${nombreModo}` : 'Comprar'}</b><span class="costo">${ctx.modo ? 'tocá para cancelar' : 'camino, pueblo, ciudad o tesoro'}</span></button>
        <button class="conico" data-a="comercio" ${p.comercio ? '' : 'disabled'}><i class="icb">${BOTON.comerciar}</i><b>Comerciar</b><span class="costo">banco o rivales</span></button>
        <button class="principal${nadaMas ? ' toca' : ''}" data-a="terminar" ${p.terminar ? '' : 'disabled'}><b>Terminar turno</b></button>
      </div>`}`;
    verPrecios();
    ubicarMenu();
  }

  // Portada: la ilustración del imperio elegido ocupa la pantalla. Abajo se elige entre todos; a la derecha cuelga
  // el estandarte, teñido del color del jugador, con lo que falta para empezar (contra bots, lista de salas o sala).
  const hexa = (civ, clase = '', estilo = '') => `<span class="hexa ${clase}"${estilo ? ` style="${estilo}"` : ''}><span>${civ ? foto(civ.startsWith('r:') ? `/retratos/${civ.slice(2)}.webp` : `/facciones/cara/${civ}.webp`, 'retrato') : ''}</span></span>`;
  // civ también puede ser un retrato, como 'r:abeja'.
  const vestibulo = crearPantallasCuenta({ enMenu: () => enInicio && !enAssets && !enGuia,
    sala: () => (soyAnfitrion() ? { codigo: lobby.sala.codigo, bots: lobby.sala.bots, dentro: lobby.sala.jugadores.map(j => j.usuario), invitados: lobby.sala.invitados || [] } : null),
    pintar: () => { if (enInicio) pintarCapa(); }, hexa, foto, clic: () => sonido.clic(), bloqueada: civ => civCerrada(civ), suena: (n, v) => (n === 'carta' ? sonido.carta() : n === 'aviso' ? sonido.aviso() : n === 'aviso-malo' ? sonido.aviso(true) : n === 'dados' ? sonido.dados() : n.startsWith('uno:') ? sonido.dadoUno(n.slice(4)) : sonido.suelto(n, v)),
    puesto: g => { const v = skinDe(skins, g); return v ? v.id : null; },
    // guardarSkins conserva el retrato que había: cuando lo que se elige es el retrato, va directo.
    poner: (g, id) => { skinDuenio = 'yo'; if (g === 'retrato') { ponerSkins(skinsDe({ ...skins, retrato: id })); pintarCapa(); } else guardarSkins(elegirSkin(g, id)); },
    sinSala: () => !lobby.sala && !lobby.pidiendo,
    viajarA: j => { if (j && (lobby.sala || lobby.pidiendo)) return; if (menu !== 'salas') { menu = 'salas'; avisoSala = ''; h.salas('abrir'); } if (j) miCuenta.hecho('visita', j.usuario); jugar.visitar(j); sonido.vuelo(); pintarCapa(); },
    abandonar: c => h.abandonar(c), verVieja: d => h.verVieja(d),
    jugarCon: civ => { elegirCiv(civ); sonido.muestra(civ); if (menu === 'salas' && lobby.sala) h.salas('civ', { civ }); pintarCapa(); } });

  // La cara de un bot: un autómata de bronce, del mundo del juego.
  const BOT = '<svg class="marca robot" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 5v8" stroke="#e9c877" stroke-width="3.500" stroke-linecap="round"/><circle cx="32" cy="5.500" r="4" fill="#59d0c4"/><path d="M8 29h6v13H8zM50 29h6v13h-6z" fill="#8d6330"/><path d="M19 13h26l7 8v24l-8 9H20l-8-9V21z" fill="#c08a45"/><path d="M19 13h26l7 8H12z" fill="#e3b468"/><path d="M12 45l8 9h24l8-9z" fill="#94672f"/><rect x="17" y="24" width="30" height="13" rx="6.500" fill="#2a1c10"/><circle cx="25" cy="30.500" r="4.300" fill="#59d0c4"/><circle cx="39" cy="30.500" r="4.300" fill="#59d0c4"/><circle cx="26.500" cy="29" r="1.400" fill="#fff"/><circle cx="40.500" cy="29" r="1.400" fill="#fff"/><path d="M22 43h20v5H22z" fill="#2a1c10"/><path d="M27 43v5M32 43v5M37 43v5" stroke="#c08a45" stroke-width="2"/><g fill="#ffe2a0"><circle cx="17.500" cy="20" r="1.500"/><circle cx="46.500" cy="20" r="1.500"/></g></svg>';
  // Primera vez en este navegador: se ofrece el recorrido. A quien llega con una invitación no se lo frena.
  let enGuia = false, ofrecer = !guiaVista() && !salaInvitada;
  const verAyuda = si => {
    $('ayudajuego').innerHTML = si ? htmlAyuda(e && !enInicio ? metaJ() : META) : '';
    (si ? $('ayudajuego').querySelector('.cerrarx') : $('ayudaboton')).focus({ preventScroll: true });
  };
  // El recorrido se ofrece solo a quien nunca jugó: ni en este navegador, ni con esta cuenta en otro.
  const novato = () => ofrecer && miCuenta.yo && !miCuenta.yo.jugo && !vestibulo.curso;
  function htmlInicio() { return vestibulo.afuera ? vestibulo.htmlAcceso() : htmlMenu() + (novato() && !vestibulo.abierta && !vestibulo.frena ? htmlBienvenida() : '') + vestibulo.html(); }
  // La portada del juego: no es de ningún imperio. Se elige con quién jugar, y recién ahí el imperio.
  function htmlCasa() {
    const ir = (k, n, a = 'cuenta', v = k, t = '', n2 = 0, que = '') => `<button data-a="${a}" data-v="${v}" ${t ? `title="${t}"` : ''}>${dibujo(k)}<span>${n}</span>${n2 ? `<em title="${que}">${n2}</em>` : ''}</button>`;
    return `<div class="portada tapa casa" data-pag="casa"><header>${vestibulo.boton()}</header>
      <section class="titular"><h1>Hextorium</h1><p>Fundá pueblos, abrí caminos y quedate con la isla.</p>${vestibulo.tirita()}
        <nav class="jugar" aria-label="Jugar y tienda"><button class="avanzar" data-a="menu" data-v="jugar">Jugar</button><button class="avanzar segundo" data-a="cuenta" data-v="tienda">${dibujo('tienda')}<span>Tienda</span></button></nav>
        <nav class="rincones" aria-label="Tu cuenta y ayuda">${ir('perfil', 'Perfil')}${ir('historial', 'Historial')}${ir('coleccion', 'Colección', 'cuenta', 'coleccion', '', vestibulo.nuevos, 'Objetos nuevos')}${ir('cofres', 'Cofres', 'cuenta', 'cofres', '', (miCuenta.yo && miCuenta.yo.cofres) || 0, 'Cofres para abrir')}${ir('tutorial', 'Tutorial', 'guia', 'si', 'Un minuto en un mapa de práctica')}${puedeAssets() ? ir('assets', 'Assets', 'assets', 'si', 'Muestrario de piezas, terrenos, puertos y cartas') : ''}</nav></section></div>`;
  }
  function htmlMenu() {
    if (menu === 'casa') return htmlCasa();
    return jugar.html() + ventanasDeSala();
  }
  // Contra bots, con estas reglas.
  function empezarSolo(op) {
    sonido.muestra(null); sorteoPend = true; sorteoVisto.clear(); turnoSorteo++; enInicio = false; comercio = null; contra = null; contraMandada = null; manoPrevia = {}; detalle = null; descarte = null; skinTab = null; ventanaSala = null; borrador = null;
    h.empezar(civElegida, opcionesDe(op).jugadores - 1, { ...opcionesDe(op), fantasia: desbloqueado() }, miColor(), misSkins(), misSkinsBots());
  }

  // Fuera de la red local (un dominio público) alcanza con compartir la dirección de la página.
  const enInternet = !/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)/.test(location.hostname) && location.hostname.includes('.');
  // Enlace para invitar: entra derecho a la sala. En la red de casa sirve la dirección de esta PC, no "localhost".
  const enlaceSala = codigo => `${enInternet || !(lobby.direcciones || []).length ? location.origin : lobby.direcciones[0]}/?sala=${codigo}`;
  let copiado = 0;
  async function copiarInvitacion(b) {
    const campo = $('capa').querySelector('.e-invita input');
    if (!campo) return;
    sonido.clic();
    let ok = false; const dice = b.querySelector('span');
    try { await navigator.clipboard.writeText(campo.value); ok = true; } catch { campo.classList.remove('oculto'); campo.focus(); campo.select(); try { ok = document.execCommand('copy'); } catch { /* queda seleccionado para copiarlo a mano */ } }
    if (ok) campo.classList.add('oculto');
    clearTimeout(copiado);
    dice.textContent = ok ? 'Enlace copiado' : 'Copialo a mano';
    copiado = setTimeout(() => { if (dice.isConnected) dice.textContent = 'Copiar enlace'; }, 2200);
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const htmlQuitar = j => (!j ? '' : ventana({ id: 'quitardesala', titulo: `¿Sacar a ${j.nombre} de la sala?`, clase: 'chica', cerrar: ['salaventana', ''],
    cuerpo: '<p>Su lugar lo ocupa un bot. Para que vuelva a entrar, vas a tener que invitarlo.</p>',
    pie: `<div><button data-a="salaventana" data-v="">Cancelar</button><button class="avanzar" data-a="quitarde" data-v="${j.asiento}">Sacar de la sala</button></div>` }));
  const htmlNombre = () => ventana({ id: 'nombresala', titulo: 'Nombre de la sala', clase: 'chica', cerrar: ['salaventana', ''],
    arriba: `<form class="buscador" data-forma="nombresala"><input id="nombresala" maxlength="24" required autocomplete="off" value="${esc(lobby.sala.nombre)}" aria-label="Nombre de la sala"><button type="submit" class="avanzar">Guardar</button></form>`,
    cuerpo: '<p>Es lo que ven los demás en la lista de salas.</p>' });
  // Lo que se abre encima de la mesa.
  function ventanasDeSala() {
    if (!skinTab) skinDuenio = 'yo';
    const s = lobby.sala; if (!s) return '';
    return htmlSkins() + (ventanaSala === 'sumar' ? vestibulo.htmlSumar() : ventanaSala === 'nombre' ? htmlNombre() : ventanaSala && ventanaSala.startsWith('quitar:') ? htmlQuitar(s.jugadores.find(j => `quitar:${j.asiento}` === ventanaSala)) : '') + (htmlVotar(s) || htmlListo(s));
  }
  // La pantalla de "Jugar": las salas y la mesa.
  const jugar = crearJugar({
    lobby: () => lobby, anfitrion: soyAnfitrion, quiere, skins: misSkins, bot: BOT, candado: CANDADO, duracion: DURACION, ritmo: RITMO, reloj,
    yo: () => { const j = lobby.sala && lobby.sala.jugadores.find(x => x.asiento === lobby.tu); return { nombre: leerNombre(), ...(j ? { civ: j.civ, color: j.color } : preferido()), retrato: (misSkins() || {}).retrato || null }; },
    resta: restaListos,
    frena: () => (lobby.sala.propuesta ? 'Falta que contesten el cambio que propusiste.' : sinProponer() ? 'Proponé o descartá los cambios antes de empezar.' : ''),
    cambio: htmlCambio, pedido: p => vestibulo.pedido(p), invitada: () => salaInvitada, curso: () => (vestibulo.curso ? { ...vestibulo.curso, enJuego: true, cierra: true } : lobby.vuelta), castigo: () => vestibulo.castigo(), ocupada: () => vestibulo.ocupada(),
    aviso: () => ({ texto: avisoSala, bien: avisoBien }), avisoReglas: () => avisoReglas, boton: () => vestibulo.boton(), enlace: enlaceSala, mirar: codigo => h.salas('mirar', { codigo }),
    nace: (civ, dura) => sonido.aparicion(civ, 'aldea', dura), loseta: () => sonido.loseta(), llegada: () => llegada, ensayar: () => (isla3d ? isla3d.ensayar() : null), carita: (que, id) => (id ? caritaDe(id, que) : carita(que)), cerrado: civCerrada, oculto: k => miCuenta.apagado(`civ:${k}`) && !miCuenta.esSuyo(`civ:${k}`), suyo,
    opciones: () => opciones, impone: () => impone.si, nueva: () => { avisoSala = avisoReglas = ''; opciones = opcionesDe({ logros: opciones.logros }); },
    crear: ({ nombre, entra }) => { avisoSala = ''; h.salas('crear', { jugador: leerNombre(), sala: nombre.trim(), privada: entra === 'privada', aprobar: entra === 'permiso', ...preferido(), op: { ...opciones, fantasia: desbloqueado() }, skins: misSkins(), impone: impone.si }); },
    logros: () => miCuenta.yo || {}, cofres: () => (miCuenta.yo && miCuenta.yo.cofres) || 0,
    lema: k => describir(`civ:${k}`).nota,
    puerto: k => (CIVS_RESERVADAS.includes(k) ? (civCerrada(k) ? 'viene' : 'incluido') : suyo(`puerto:${k}`) ? 'tuyo' : 'falta'),
    conBots: () => desbloqueado() && botsVestibles() > 0,
    propias: () => { skinDuenio = 'yo'; skinTab = null; }, clic: () => sonido.clic(), pintar: () => pintarCapa(),
  });

  // Muestrario para revisar cómo se ven las piezas y las cartas. La escena 3D queda libre para girar.
  // Control de mercado: solo para la cuenta de un administrador, porque los cambios los guarda el servidor.
  const probeta = crearTesteo({ pintar: () => { if (enInicio && enAssets && as.pag === 'testeo') pintarCapa(); }, clic: () => sonido.clic() });
  // Los sonidos de la aparición de un logro de cuenta, según su tipo (logronuevo.js).
  const SUENAN = {
    carga: t => (t === 'm' ? sonido.suelto('agujero-sube', 0.45) : t === 3 ? sonido.suspenso(2.2) : t === 's' ? [0.35, 1.3].forEach((x, i) => setTimeout(() => sonido.suelto('cofre-tiembla', 0.4 + i * 0.2), x * 1000)) : null),
    golpe: t => (t === 'm' ? sonido.suelto('agujero-destello', 0.75) : t === 'u' ? (sonido.suelto('estandarte', 0.7), setTimeout(() => sonido.logro(), 350)) : t === 1 ? sonido.suelto('descubrir', 0.5) : t === 's' ? sonido.suelto('magia', 0.7) : sonido.logro()),
  };
  const hazanario = crearLogrosCuenta({ raiz, ...SUENAN, terminar: () => { YO = 0; return h.muestra('finpartida', 'roma'); }, volver: () => { if (enAssets) return h.muestra('piezas'); vestibulo.cerrar(); enAssets = true; as.pag = 'lcuenta'; as.min = false; h.assets(true); },
    irAIsla: () => { enAssets = false; h.assets(false); menu = 'salas'; avisoSala = ''; h.salas('abrir'); pintarCapa(); }, pintar: () => { if (enInicio && enAssets && as.pag === 'lcuenta') pintarCapa(); }, clic: () => sonido.clic() });
  // Los logros nuevos se festejan en la isla propia, cuando ya se la ve entera y no hay nada abierto encima. Vienen de cualquier lado (una partida, un cofre,
  // un amigo), así que se preguntan cada vez que se llega y al cerrar lo que la tapaba.
  const enMiIsla = () => enInicio && !enAssets && !enGuia && menu === 'salas' && !lobby.sala && !hazanario.fin && !viajando && !despedida && !document.hidden && miCuenta.yo && !novato()
    && !vestibulo.abierta && !vestibulo.hayEncima && !vestibulo.frena && !vestibulo.afuera && !raiz.classList.contains('llegando')
    && !!raiz.querySelector('#entradas[data-pag="jugar-salas"]:not(.eligiendo)') && !document.querySelector('.velo, .e-velo, #logronuevo');
  let quieta = 0, festejo = false;
  setInterval(async () => {
    if (festejo) return;
    if (!enMiIsla()) { quieta = 0; return; }
    // Un instante para que se vea la isla. Después se vuelve a mirar si llegó alguno más tarde, como el de una partida que se estaba guardando.
    if (++quieta !== 2 && !(quieta % 6 === 0 && miCuenta.porFestejar().length)) return;
    festejo = true;
    try {
      const van = (await miCuenta.estrenos()).map(logroDe).filter(Boolean).sort((a, b) => a.unico - b.unico || a.dif - b.dif);
      if (!van.length) return;
      if (!enMiIsla()) { quieta = 0; return; }
      miCuenta.festejar(van.map(l => l.id));
      await mostrarLogros(raiz, van, SUENAN);
      if (enInicio && !enAssets) pintarCapa();
    } finally { festejo = false; }
  }, 700);
  const ferial = crearMercado({ cuenta: miCuenta, pintar: () => { if (enInicio && enAssets && as.pag === 'mercado') pintarCapa(); }, clic: () => sonido.clic() });
  function htmlAssets() {
    const solapas = SOLAPAS.filter(([k]) => k !== 'mercado' || ferial.puede());
    const recursos = RES.map(r => `<div class="naipe" style="--c:${RES_INFO[r].color}"><span class="cant">3</span>${arteRes(r)}<small>${RES_INFO[r].nombre}</small></div>`).join('');
    const aqui = as.pag === 'futuros' ? `futuros:${as.tipo}` : as.pag, grupo = solapas.find(([k, , subs]) => k === aqui || (subs && subs.some(([x]) => x === aqui)));
    if (grupo[2]) as.sub[grupo[0]] = aqui;
    const irA = ([k, , subs]) => (subs ? as.sub[k] || subs[0][0] : k);
    const subsolapas = grupo[2] && !as.min ? `<div class="asubs" role="group" aria-label="${grupo[1]}">${grupo[2].map(([k, n]) => `<button class="${k === aqui ? 'on' : ''}" aria-pressed="${k === aqui}" data-a="assetspag" data-v="${k}">${n}</button>`).join('')}</div>` : '';
    const barra = `<div class="barra abarra ${as.min && as.pag === 'mares' && as.fase != null ? 'solo' : ''}">
        <b>Assets</b>
        <div class="apags">${solapas.map(g => `<button class="${g === grupo ? 'on' : ''}" data-a="assetspag" data-v="${irA(g)}"><b>${g[1]}</b></button>`).join('')}</div>
        <button class="principal" data-a="assets" data-v="no"><b>Volver</b></button>
      </div>`;
    const panel = (titulo, cuerpo, { extra = '', clase = '', fijo = '' } = {}) => `<div class="apanel ${clase} ${as.min ? 'min' : ''}">
        ${subsolapas}<div class="acab"><h3>${titulo}</h3>${as.min ? '' : extra}<button class="aminimo" data-a="assetsmin">${as.min ? 'Mostrar' : 'Minimizar'}</button></div>
        ${as.min ? fijo : `<div class="rollo">${cuerpo}</div>`}
      </div>`;
    const chips = (accion, lista, on) => `<div class="achips">${lista.map(([k, n]) => `<button class="${on === k ? 'on' : ''}" data-a="${accion}" data-v="${k}">${n}</button>`).join('')}</div>`;
    if (as.pag === 'testeo' && ferial.puede()) return barra + panel('Testear mercado', probeta.html(), { clase: 'alto' });
    if (as.pag === 'lcuenta' && hazanario.fin) return hazanario.fin === 'cine' ? '' : htmlPaseo().replace(/<div class="barrafin"[\s\S]*$/, hazanario.barraFin());
    if (as.pag === 'lcuenta') return barra + panel('Logros de cuenta', hazanario.html(), { clase: 'alto' });
    if (as.pag === 'mercado') return barra + panel('Control de mercado', ferial.html(), { clase: 'alto' }) + ferial.encima();
    if (as.pag === 'sonidos') {
      // Cada skin con su sonido nuevo, si ya lo tiene, y el original para comparar.
      const grupos = GRUPOS.filter(g => TERRENOS[g.id] || ['dado', 'bandidos'].includes(g.id));
      const hoy = g => (g.id === 'dado' ? null : g.id === 'bandidos' ? 'res-ladron' : `res-${TERRENOS[g.id].res || 'desierto'}`);
      // El editor es una herramienta local: en internet no está.
      const editar = n => (import.meta.env.DEV ? `<button data-a="soneditar" data-v="${n}" title="Abre ${n} en el editor de pistas">Editar</button>` : '');
      let hechos = 0, propuestos = 0, total = 0;
      const cuerpo = grupos.map(g => `<section class="songrupo"><h4>${g.nombre}</h4><div class="sonlista">${g.lista.filter(v => g.id !== 'dado' || v.fx).map(v => {
        const listo = (SONIDOS_SKIN[g.id] || {})[v.id], n = listo, nuevos = (SONIDOS_PROPUESTOS[g.id] || {})[v.id] || [];
        total++; if (listo) hechos++;
        propuestos += nuevos.length;
        return `<article class="${nuevos.length ? 'propuesto' : listo ? '' : 'falta'}">${fotoSkin(g.id, v)}<b>${v.nombre}</b>
          <div class="achips">${n ? `<button class="on" data-a="sonprobar" data-v="${n}" title="${n}.mp3">En la partida</button>` : g.id === 'dado' ? '' : '<span>Falta</span>'}${hoy(g) ? `<button data-a="sonprobar" data-v="${hoy(g)}" title="El del material, sin skin">Original</button>` : ''}${n ? editar(n) : ''}</div>${nuevos.map(([a, nombre], i) => `<div class="achips"><button data-a="sonprobar" data-v="${a}" title="${a}.mp3">${i + 1}. ${nombre}</button>${editar(a)}</div>`).join('')}</article>`;
      }).join('')}</div></section>`).join('');
      const alConstruir = Object.entries(CIVS).map(([k, c]) => `<div class="sonciv"><b style="--c:${c.color}">${c.nombre}</b>${chips('sonprobar', TIPOS.map(([t, n]) => [`nacer-${k}-${t}`, n]), null)}</div>${TIPOS.filter(([t]) => NACER_PROPUESTOS[`${k}-${t}`]).map(([t, n]) => `<div class="sonciv otros"><b>${n}: opciones</b>${chips('sonprobar', NACER_PROPUESTOS[`${k}-${t}`].map(([a, nombre], i) => [a, `${i + 1}. ${nombre}`]), null)}</div>`).join('')}`).join('');
      const nuevos = [['musica/menu', 'Música del menú'], ['musica/fondo', 'Partida 1'], ['musica/partida2', 'Partida 2'], ['musica/final', 'Alguien por ganar'], ['musica/espacio', 'Mapas del espacio'], ['musica/sueno', 'La gran tortuga'], ['musica/mapa-flor', 'La gran flor'], ['musica/mapa-mesa', 'La mesa'], ['musica/mapa-lava', 'Mar de lava'], ['musica/mapa-nubes', 'Mar de nubes'], ['musica/mapa-hielo', 'Mar congelado'], ['musica/mapa-pantano', 'Pantano tóxico'], ['musica/mapa-abismo', 'Fondo del océano'], ['musica/mapa-dunas', 'Mar de arena'], ['musica/mapa-neon', 'Red de neón'], ['inicio', 'Empieza la partida'], ['saqueo', 'Saqueo'], ['alerta', 'A un punto de ganar'], ['vitoreo', 'Festejo al ganar'], ['descubrir', 'Descubrir una carta'], ['monumento', 'Descubrir un monumento']];
      return barra + panel('Sonidos', `<section class="songrupo"><h4>Música y momentos</h4>${chips('sonprobar', nuevos, null)}</section><section class="songrupo"><h4>Al construir</h4><p class="anota">Para oírlos junto con la animación, andá a Animaciones, Construir.</p>${alConstruir}</section><h4>Skins</h4><p class="anota">${hechos} de ${total} con sonido propio${propuestos ? `. Hay ${propuestos} opciones nuevas para elegir (borde punteado)` : ''}. En la partida suenan al tocar la casilla o la amenaza. "Original" es el que suena sin skin. Tocar el mismo otra vez lo corta.${import.meta.env.DEV ? ' "Editar" lo abre en el editor de pistas.' : ''}</p>${cuerpo}`, { clase: 'alto', extra: '<button data-a="sonprobar" data-v="">Cortar</button>' });
    }
    if (as.pag === 'marcos') {
      // Marcos propuestos, puestos alrededor de un panel y un recuadro de muestra con los materiales reales.
      const uno = (civ, solo) => `<div class="mesamarco">${solo ? `<div class="jugprueba" data-marco3d="${civ}" data-talla="0.4" style="--c:${CIVS[civ].color}">${cara(civ)}<div><b>Vos</b><span>${CIVS[civ].nombre}</span></div><strong>${PV} 7</strong></div>` : ''}
        <div class="panelprueba" data-marco3d="${civ}"><p class="pista">${solo ? 'Tu turno: construí, comerciá o terminá.' : CIVS[civ].nombre}</p><div class="mano">${recursos}</div></div></div>`;
      const elegidos = MARCOS3D[as.marco] ? [as.marco] : Object.keys(MARCOS3D);
      return barra + panel('Marcos 3D', `${chips('marcociv', [['todos', 'Todos'], ...Object.entries(CIVS).map(([k, c]) => [k, c.nombre])], as.marco)}
        <p class="anota">${MARCOS3D[as.marco] ? `<b>${CIVS[as.marco].nombre}.</b> ${MARCOS3D[as.marco].nota}` : 'Propuestas para el panel de cada imperio. Tocá uno para verlo también en el recuadro del jugador.'}</p>
        <div class="mesasmarco">${elegidos.map(k => uno(k, elegidos.length === 1)).join('')}</div>`, { clase: 'alto' });
    }
    if (as.pag === 'conquista') {
      return barra + panel('Conquista del mapa', `${chips('conqciv', Object.entries(CIVS).map(([k, c]) => [k, c.nombre]), as.conq)}
        <p class="anota">${as.conq ? `<b>${CIVS[as.conq].nombre}.</b> ${notaConquista(as.conq)}` : 'Así terminan las partidas: al ganar, la isla entera se transforma en la del imperio ganador. Elegí uno para verlo.'}</p>
        ${as.conq ? `<div class="achips"><button data-a="conqver" data-v="si">Ver de nuevo</button><button data-a="conqver" data-v="no">Ver la isla antes</button></div>` : ''}`);
    }
    if (as.pag === 'caritas') {
      const caras = Object.keys(CARITAS), fila = (nombre, cual, color) => `<section class="ficaritas" style="--c:${color}"><h4>${nombre}</h4>
          <div class="grandes">${caras.map(k => `<figure>${cual(k)}<figcaption>${CARITAS[k]}</figcaption></figure>`).join('')}</div>
          <div class="chicas" title="Así de grandes se ven en la partida">${caras.map(cual).join('')}</div></section>`;
      return barra + panel('Reacciones de cada imperio', `<p class="anota">Las de "Avisar", con la cara de cada imperio. Abajo de cada una, el tamaño del menú de la partida. Las básicas son de todos; las de cada imperio se consiguen.</p>
        <div class="muestracaritas">${fila('Actuales, iguales para todos', carita, '#c9a85a')}${IMPERIOS_CARITAS.map(c => fila(CIVS[c].nombre, k => caritaDe(c, k), CIVS[c].color)).join('')}</div>`, { clase: 'alto' });
    }
    if (as.pag === 'pantalla') {
      const d = DISPOSICIONES.find(([k]) => k === as.disp) || DISPOSICIONES[0], usada = d[0] === disp;
      // Sin título y en un renglón: lo que hay que mirar es la pantalla de atrás.
      const minimo = `<button class="aminimo" data-a="assetsmin">${as.min ? 'Mostrar opciones' : 'Minimizar'}</button>`;
      return barra + (as.min ? `<div class="apanel apantalla min">${minimo}</div>` : `<div class="apanel apantalla">
        <div class="acab">${chips('dispver', DISPOSICIONES.map(([k, n]) => [k, k === disp ? `${n} <small>en uso</small>` : n]), d[0])}<button class="principal" data-a="disp" data-v="${d[0]}" ${usada ? 'disabled' : ''}>Usar en mis partidas</button>${minimo}</div>
        <p class="anota">${d[2]}</p>
        <div class="acab">${chips('demover', [['turno', 'Tu turno'], ['fin', 'Sin nada por hacer'], ['espera', 'Juega otro']], as.demover || 'turno')}</div>
        ${d[0] === 'flotante' ? '' : '<p class="anota solocel">Esta no cambia el celular, que tiene su propio diseño.</p>'}</div>`);
    }
    if (as.pag === 'fichas') {
      const d = FICHAS[as.ficha];
      return barra + panel('Monedas con los números', `${chips('fichaver', [['todas', 'Todas'], ['actual', 'La de siempre'], ...Object.keys(FICHAS).map(k => [k, FICHAS[k].material])], as.ficha)}
        ${as.ficha === 'todas' ? '' : chips('fichafoco', [['isla', 'Isla entera'], ['cerca', 'De cerca']], as.fichafoco)}
        <p class="anota">${d ? `<b>${d.material}${CIVS[as.ficha] ? `, para ${CIVS[as.ficha].nombre}` : ''}.</b> ${d.nota}` : as.ficha === 'todas' ? 'Los nueve materiales, en grande. El número va tallado y oscuro en todas, y tallado en rojo en el 6 y el 8. Los puntos de abajo se mantienen. Tocá una para verla en una isla.' : 'La ficha que se usa hoy en las partidas, para comparar sobre la misma isla.'}</p>`);
    }
    if (as.pag === 'claridad') {
      const c = as.cl, cual = VARIANTES.find(x => x[2] === c.terreno && x[3] === c.marcas);
      const partes = chips('clver', [['mapa', 'Colores y marcas'], ['sonido', 'Sonidos del mapa']], c.ver);
      const variantes = `<div class="achips clvars">${VARIANTES.map(([k, n], i) => `<button class="${cual && cual[0] === k ? 'on' : ''}" aria-pressed="${!!cual && cual[0] === k}" data-a="clvar" data-v="${k}">${i + 1}. ${n}</button>`).join('')}</div>`;
      if (c.ver === 'sonido') {
        const fila = (n, titulo, sub) => `<div class="clfila"><span><b>${titulo}</b><small>${sub}</small></span><div class="achips">${[['hoy', 'Hoy'], ['bajo', 'Más bajo'], ['muybajo', 'Muy bajo']].map(([k, t]) => `<button data-a="clsuena" data-v="${n}:${k}" aria-label="${titulo}: ${t}">${t}</button>`).join('')}</div></div>`;
        return barra + panel('Mapa más claro', `${partes}
          <p class="anota">Tocá cada botón para comparar. "Más bajo" es la propuesta: deja a todos parejos con la música. ${sonido.callado ? '<b>Tenés los efectos apagados: prendelos para escuchar.</b>' : ''}</p>
          <h4>Mar común</h4>${fila('kraken', 'El bramido del kraken', 'La propuesta además es más corta y sin eco')}
          <div class="achips"><button data-a="clkraken" data-v="hoy">Ver al kraken como hoy</button><button data-a="clkraken" data-v="calmo">Verlo tranquilo: más bajo y sin temblor</button></div>
          <h4>Los demás mapas</h4>${FUERTES_MAPA.map(([n, mapa, que]) => fila(n, que, mapa)).join('')}
          <h4>Para tener de referencia</h4><div class="achips"><button data-a="clsuena" data-v="dados">Los dados</button><button data-a="clsuena" data-v="pueblo">Construir un pueblo</button></div>`, { clase: 'cllado', fijo: `<div class="achips clvars"><button data-a="clkraken" data-v="hoy">Kraken como hoy</button><button data-a="clkraken" data-v="calmo">Kraken tranquilo</button></div>` });
      }
      return barra + panel('Mapa más claro', `${partes}${variantes}
        <p class="anota">${cual ? `<b>${cual[1]}.</b> ${cual[4]}` : '<b>Tu mezcla.</b>'} Vos sos el azul. Es siempre la misma isla, para comparar.</p>
        <h4>Cuánto se apaga el terreno</h4>${chips('clterreno', Object.entries(TERRENO).map(([k, t]) => [k, t.nombre]), c.terreno)}
        <h4>Marcas de dueño</h4>${chips('clmarcas', Object.entries(MARCAS), c.marcas)}
        <h4>Nombre bajo el escudo</h4>${chips('clnombres', [['si', 'Sí'], ['no', 'No']], c.nombres)}
        <h4>Probar en otro mapa</h4>${chips('clhex', [['base', 'Hexágonos de siempre'], ['skins', 'Hexágonos con skins']], c.hex)}
        ${chips('clmar', [['actual', 'Mar de siempre'], ...MARES.map(x => [x.id, x.nombre])], c.mar)}
        <div class="achips"><button data-a="clotra">Armar otra isla</button></div>`, { clase: 'cllado', fijo: variantes });
    }
    if (as.pag === 'mares') {
      const d = MARES.find(x => x.id === as.mar);
      // Lo que pasa en cada mapa, por partes. En los que todavía no tienen se dice dónde ver las que ya están.
      const fases = !d ? ['El chorro', 'Un tentáculo', 'Hunde un barco', 'El kraken entero'] : d.fases && d.fases.map(f => f[0]);
      const secuencia = fases ? `<h4>${d ? TITULOS[d.id] || 'El fin del planeta' : 'El kraken'}, por fases</h4><div class="achips fases">${fases.map((n, i) => `<button class="${as.fase === i ? 'on' : ''}" data-a="fasever" data-v="${i}">Fase ${i + 1} <small>${n}</small></button>`).join('')}</div>`
        : '<p class="anota">Este mapa todavía no tiene su secuencia. </p>';
      // Qué canción suena en cada mapa. La de este ya suena de fondo; el botón la pone fuerte y desde el principio.
      const mus = sonido.musica.deMapa(as.mar), TEMAS = { fondo: 'Partida 1', partida2: 'Partida 2', espacio: 'Espacio', sueno: 'Sueño de la tortuga' };
      const propias = MARES.filter(x => sonido.musica.deMapa(x.id).propia).map(x => x.nombre);
      const musica = `<h4>Música de este mapa</h4><div class="achips fases">${mus.temas.map(t => `<button class="${as.tema === t ? 'on' : ''}" data-a="temaver" data-v="${t}" aria-pressed="${as.tema === t}">${as.tema === t ? 'Parar' : 'Escuchar'} <small>${TEMAS[t] || t}</small></button>`).join('')}</div>
        <p class="anota">${mus.propia ? '<b>Tiene música propia.</b>' : '<b>No tiene música propia:</b> suenan las dos canciones de siempre, una después de la otra.'} Con música propia están ${propias.join(', ').replace(/, ([^,]*)$/, ' y $1')}.${sonido.musica.apagada ? ' Ahora tenés la música apagada, pero con el botón se escucha igual.' : ''}</p>`;
      return barra + panel('Mares alternativos', `${chips('marver', [['actual', 'El de siempre'], ...MARES.map(x => [x.id, x.nombre])], as.mar)}
        ${secuencia}
        ${musica}
        <p class="anota">${d ? `<b>${d.nombre}.</b> ${d.nota}` : 'El mar que se usa hoy en las partidas, para comparar.'} Girá y acercate para ver las naves de los puertos.</p>`, { fijo: fases ? secuencia : '' });
    }
    if (as.pag === 'propuestas') {
      const lista = PROPUESTAS.filter(g => as.prop === 'todas' || g.id === as.prop);
      return barra + panel('Propuestas para el futuro', `${chips('propver', [['todas', 'Todas'], ...PROPUESTAS.map(g => [g.id, `${g.nombre} <small>${g.ideas.length}</small>`])], as.prop)}
        <p class="anota">Ideas para elegir, nada de esto está hecho. La etiqueta dice cuánto trabajo lleva cada una.</p>
        ${lista.map(g => `<section class="propgrupo"><h4>${g.nombre}</h4><div class="propuestas">${g.ideas.map(([n, tam, txt]) => `<article><header><b>${n}</b><i class="t${tam}">${TAMANOS_PROPUESTA[tam]}</i></header><p>${txt}</p></article>`).join('')}</div></section>`).join('')}`, { clase: 'alto' });
    }
    if (as.pag === 'logros') {
      const d = CORREDORES[as.ruta], [hz, hc] = (as.hazana || '').split(':');
      // La escena que está en las partidas, por imperio, y las otras propuestas del mismo logro.
      const grupo = (clave, id, tabla) => `${chips('hazana', Object.keys(tabla).map(c => [`${id}:${c}`, CIVS[c].nombre]), as.hazana)}
        <p class="anota">${hz === id ? `<b>${tabla[hc].nombre}.</b> ${tabla[hc].nota} Tocalo de nuevo para repetirla.` : `<b>${HAZANAS[id].nombre}.</b> ${HAZANAS[id].nota} Elegí un imperio para ver la suya.`}</p>
        <p class="anota"><b>Otras propuestas</b>, solo para mirar:</p>${chips('hazana', Object.entries(HAZANAS).filter(([k, x]) => x.clave === clave && k !== id).map(([k, x]) => [k, x.nombre]), as.hazana)}
        ${hz !== id && HAZANAS[hz] && HAZANAS[hz].clave === clave ? `<p class="anota"><b>${HAZANAS[hz].nombre}.</b> ${HAZANAS[hz].nota}</p>` : ''}`;
      return barra + panel('Logros animados', `<p class="anota"><b>Sonidos nuevos para revisar.</b> Cada imperio tiene ahora su llamada, su paso, su golpe de escudos y su montura en la marcha, y su propia voz en la ola. Prendé los efectos y tocá un imperio.</p><h4>Mayor Ejército: en las partidas</h4>${grupo('ejercito', 'marcha', HUESTES)}
        <h4>Mayor Puerto: en las partidas</h4>${grupo('puerto', 'ola', MAREAS)}
        <h4>Mayor Ruta Comercial</h4>${chips('rutaciv', Object.keys(CORREDORES).map(k => [k, CIVS[k].nombre]), as.ruta)}
        <p class="anota"><b>${d.nombre}.</b> ${d.nota}</p>
        <p class="anota">Un rival tiene la Mayor Ruta Comercial con 6 caminos y vos también llegaste a 6. Tocá la marca amarilla del mapa para poner el que falta y quedártela.</p>
        <div class="achips"><button data-a="rutaponer"><b>Poner la última carretera</b></button><button data-a="rutaciv" data-v="${as.ruta}">Armar otro mapa</button></div>
        <p class="anota"><b>Logro perdido.</b> Si te sacan uno, tu lámina se quema delante tuyo.</p>
        <div class="achips">${LOGROS.map(k => `<button data-a="quemaver" data-v="${k}">Quemar ${BONOS[k].nombre}</button>`).join('')}</div>`);
    }
    if (as.pag === 'mudanza') {
      const d = LISTA_MUDANZAS.find(x => x.id === as.mud);
      return barra + panel('Mover la amenaza', `${chips('mudtipo', LISTA_MUDANZAS.map(x => [x.id, x.nombre]), as.mud)}
        <p class="anota"><b>${d.nombre}.</b> ${d.nota} Tocá cualquier casilla para mandarla ahí.</p>
        <div class="achips"><button data-a="mudver"><b>Mover otra vez</b></button></div>`);
    }
    if (as.pag === 'nacer') {
      const n = APARICIONES[as.nace].nota, hoy = as.nacemodo === 'hoy';
      return barra + panel('Cómo aparece lo que se construye', `<div class="dosfilas">${chips('naceciv', Object.keys(APARICIONES).map(k => [k, CIVS[k].nombre]), as.nace)}${chips('nacemodo', [['nueva', 'En la partida'], ['hoy', 'Como antes']], as.nacemodo)}</div>
        ${chips('nacetipo', [...TIPOS, ['todo', 'Los tres seguidos']], as.nacetipo)}
        <p class="anota"><b>${CIVS[as.nace].nombre}.</b> ${hoy ? 'Así era antes: la pieza cae desde lo alto, igual para todos los imperios.' : as.nacetipo === 'todo' ? 'Pueblo, camino y ciudad, uno detrás del otro.' : n[as.nacetipo]}</p>
        ${!hoy && NACER_PROPUESTOS[`${as.nace}-${as.nacetipo}`] ? `<div class="sonciv otros"><b>Sonido</b>${chips('nacesonido', [['', 'En la partida'], ...NACER_PROPUESTOS[`${as.nace}-${as.nacetipo}`].map(([a, nombre], i) => [a, `${i + 1}. ${nombre}`])], as.nacesonido || '')}</div>` : ''}
        <div class="achips"><button data-a="nacever"><b>Ver otra vez</b></button></div>`);
    }
    if (as.pag === 'puertos') return barra + panel('Cómo cambia el puerto', `${chips('pueciv', Object.keys(PUERTOS_EPICOS).map(k => [k, CIVS[k].nombre]), as.pueciv)}
      ${chips('puemar', [['actual', 'Mapa de siempre'], ...['hielo', 'nubes', 'lava', 'abismo'].map(id => [id, MARES.find(x => x.id === id).nombre])], as.puemar)}
      <p class="anota"><b>${PUERTOS_EPICOS[as.pueciv].nombre}.</b> ${PUERTOS_EPICOS[as.pueciv].nace} Después el poblado sube a ciudad y el puerto crece.</p>
      <div class="achips"><button data-a="puever" data-v="1"><b>Ver otra vez</b></button><button data-a="puever" data-v="2">Solo la ciudad</button></div>`);
    if (as.pag === 'dadosviejos') return barra + panel('Dados exagerados', '<div id="dadosprop"></div>', { clase: 'alto' });
    if (as.pag === 'portadas') return barra + panel('Portada del juego', '<div id="portadaprop"></div>', { clase: 'alto' });
    if (as.pag === 'escenas') {
      return barra + panel('Escenas en movimiento', `${chips('escenaciv', Object.entries(CIVS).map(([k, c]) => [k, c.nombre]), as.escena)}
        <p class="anota"><b>Versión nueva.</b> Modelos esculpidos, materiales con relieve y luz de entorno, a partir de la ilustración.</p>
        <div class="escenaprueba"><canvas data-escena="${as.escena}"></canvas><figure>${foto(`/facciones/${as.escena}.jpeg`, 'lam')}<figcaption>Ilustración original</figcaption></figure></div>`, { clase: 'alto' });
    }
    if (as.pag === 'mano' && as.mano !== 'vieja') {
      // Propuestas para revisar: cómo contar los caballeros y cómo mostrar los monumentos. Datos de ejemplo, con las piezas reales.
      const temas = chips('manover', [['caballeros', 'Caballeros'], ['monumentos', 'Monumentos'], ['vieja', 'Dónde van las cartas (anterior)']], as.mano);
      const civ = civElegida, otros = Object.keys(CIVS).filter(k => k !== civ).slice(0, 3);
      const op = (letra, nombre, txt, cuerpo) => `<section class="opmano"><h4><b>${letra}</b>${nombre}</h4><div class="muestra">${cuerpo}</div><p>${txt}</p></section>`;
      const espadas = (n, de = EJERCITO_MIN) => `<span class="espadas">${Array.from({ length: Math.max(n, de) }, (_, i) => `<i class="${i < n ? 'on' : ''}">${GL.espada}</i>`).join('')}</span>`;
      const contador = (n, texto, clase = '') => `<div class="ejercito ${clase}">${espadas(n)}<span><b>${n}</b>${texto}</span></div>`;
      if (as.mano === 'caballeros') {
        const fila = (k, n, corona) => `<div class="puesto" style="--c:${CIVS[k].color}">${cara(k, 'cara chica')}<div class="pistaejer"><u style="width:${n * 20}%"></u></div><b>${n}</b>${corona ? `<em>+2 ${PV}</em>` : ''}</div>`;
        return barra + panel('Caballeros usados', `${temas}<p class="anota">Aplicado en la partida: la A, y al tocarla se abre la B. Estos son dibujos de muestra.</p><div class="opsmano">
          ${op('A', 'Contador de espadas', 'Fijo sobre el panel. Cada caballero usado enciende una espada y te dice cuántos faltan para el Mayor Ejército.', contador(1, 'faltan 2') + contador(3, 'Mayor Ejército', 'tuyo') + contador(3, 'te falta 1 para pasar a ' + CIVS[otros[0]].nombre, 'pelea'))}
          ${op('B', 'Carrera entre todos', 'Una barra por jugador: se ve de un vistazo quién va primero. Ocupa más lugar.', `<div class="carrera">${fila(otros[0], 4, true)}${fila(civ, 3)}${fila(otros[1], 1)}${fila(otros[2], 0)}</div>`)}
          ${op('C', 'Tropa formada', 'Tus caballeros en fila, con la carta de tu imperio. El tercero abre el estandarte. Es la más vistosa y la que menos explica.', `<div class="tropa">${Array.from({ length: 3 }, (_, i) => `<span class="${i < 2 ? '' : 'falta'}">${i < 2 ? arteCarta('explorador', civ) : '?'}</span>`).join('')}<div class="estandarte">${foto(`/bonos/ejercito-${civ}.jpeg`, 'lam')}<small>con el tercero</small></div></div>`)}
        </div><p class="anota">La C quedó sin usar.</p>`, { clase: 'alto' });
      }
      const sello = `<span class="sello">${arteCarta('monumento', civ)}</span>`;
      return barra + panel('Monumentos descubiertos', `${temas}<p class="anota">Aplicado en la partida: la A mientras se juega y la C al final. Estos son dibujos de muestra.</p><div class="opsmano">
        ${op('A', 'Sellos junto a tus puntos', 'Cada monumento es un sello dorado pegado a tu puntaje, así se entiende de dónde sale el punto extra.', `<div class="consellos"><span class="mispv">${PV}<b>7</b><small>de 10</small></span>${sello}${sello}</div>`)}
        ${op('B', 'Vitrina de cinco lugares', 'Una colección: los descubiertos brillan y los que faltan son siluetas.', `<div class="vitrina5">${Array.from({ length: 5 }, (_, i) => `<span class="${i < 2 ? 'on' : ''}">${arteCarta('monumento', civ)}${i < 2 ? `<em>+1 ${PV}</em>` : ''}</span>`).join('')}</div>`)}
        ${op('C', 'Revelación al final', 'Al terminar la partida, los monumentos de cada jugador se dan vuelta uno por uno y suman sus puntos delante de todos.', `<div class="revela">${[[otros[0], 1], [civ, 2]].map(([k, n]) => `<div style="--c:${CIVS[k].color}">${cara(k, 'cara chica')}${Array.from({ length: n }, (_, i) => `<span class="volteo" style="--i:${i + (k === civ ? 1 : 0)}"><i></i>${arteCarta('monumento', k)}</span>`).join('')}<b>+${n}</b></div>`).join('')}</div>`)}
      </div><p class="anota">La B quedó sin usar.</p><div class="achips"><button data-a="descubrever" data-v="monumento"><b>Ver cómo se descubre un monumento</b></button></div>`, { clase: 'alto' });
    }
    if (as.pag === 'tesoros') return barra + panel('Tesoros', '<div id="tesoprop"></div>', { clase: 'alto' });
    if (as.pag === 'mano') {
      // Tres maneras de ubicar monumentos, caballeros y logros, armadas con las piezas reales para comparar.
      const civ = 'egipto';
      const jugables = `<div class="naipe des jugable">${arteCarta('explorador', civ)}<small>Caballero</small><em>tocá para jugarla</em></div>
        <div class="naipe des jugable">${arteCarta('invento', civ)}<small>Invento</small><em>tocá para jugarla</em></div>`;
      const ruta = `<button class="trofeo">${foto(`/bonos/ruta-${civ}.jpeg`, 'lam')}<span>Mayor Ruta Comercial<b>+2 ${PV}</b></span></button>`;
      const monu = `<div class="trofeo monu" title="Monumento: +1 punto">${arteCarta('monumento', civ)}<span>Monumento<b>+1 ${PV}</b></span></div>`;
      const cab = `<div class="trofeo cabs" title="Caballeros jugados"><div>${`<i class="cartita">${arteCarta('explorador', civ)}</i>`.repeat(3)}</div><span>Caballeros jugados<b>3</b></span></div>`;
      const sep = '<span class="sep"></span>';
      return `${barra}
        <div class="opciones una">
          <div class="abc"><button data-a="manover" data-v="caballeros" style="width:auto">‹ Volver</button>${[['a', 'A'], ['b', 'B'], ['c', 'C']].map(([k, n]) => `<button class="${assetsVar === k ? 'on' : ''}" data-a="assetsvar" data-v="${k}"><b>${n}</b></button>`).join('')}</div>
          ${assetsVar === 'a' ? `<section><h3>A. Repisa de trofeos sobre el panel</h3>
            <div class="repisa">${ruta}${monu}${monu}${cab}</div>
            <div class="panelfalso"><div class="mano">${recursos}${sep}${jugables}</div></div></section>` : ''}
          ${assetsVar === 'b' ? `<section><h3>B. Dos renglones rotulados dentro del panel</h3>
            <div class="panelfalso">
              <div class="renglon"><i>Materiales</i><div class="mano">${recursos}</div></div>
              <div class="renglon"><i>Cartas y logros</i><div class="mano">${jugables}${sep}${monu}${monu}${ruta}${cab}</div></div>
            </div></section>` : ''}
          ${assetsVar === 'c' ? `<section><h3>C. Mano limpia y un botón que abre tus cartas</h3>
            <div class="panelfalso abierta"><h4>Mis cartas <small>así se ve al abrir</small></h4><div class="mano">${jugables}${sep}${monu}${monu}${ruta}${cab}</div></div>
            <div class="panelfalso"><div class="mano">${recursos}${sep}
              <button class="abrecartas"><b>Mis cartas</b><span>2 para jugar · 4 guardadas</span></button>
              <span class="totalpv">${PV}<b>+4</b></span></div></div></section>` : ''}
        </div>`;
    }
    if (as.pag === 'cartas') {
      const carta = (tipo, civ) => `<div class="contip"><div class="naipe des jugable">${arteCarta(tipo, civ)}<small>${civ ? CIVS[civ].nombre : CARTAS[tipo].nombre}</small></div>
        <div class="tip">${civ && lamina(tipo, civ) ? foto(lamina(tipo, civ), 'lamina') : ''}<b>${CARTAS[tipo].nombre}${civ ? ` · ${CIVS[civ].nombre}` : ''}</b>${CARTAS[tipo].texto}</div></div>`;
      const bono = clave => Object.entries(CIVS).map(([civ, c]) => `<div class="contip"><div class="bono tomado" style="--c:${c.color}">${foto(`/bonos/${clave}-${civ}.jpeg`, 'lam')}<span>${c.nombre}</span></div>
        <div class="tip">${foto(`/bonos/${clave}-${civ}.jpeg`, 'lamina')}<b>${BONOS_ASSETS[clave]} · ${c.nombre}</b>+2 puntos</div></div>`).join('');
      const cuerpos = {
        materiales: ['Materiales y dorso', `${recursos}<div class="naipe tapada quieta" style="opacity:1"><span></span></div>`],
        ...Object.fromEntries(Object.keys(CARTAS).map(t => [t, [CARTAS[t].nombre, (LAMINA[t] ? Object.keys(CIVS) : [null]).map(civ => carta(t, civ)).join('')]])),
        ...Object.fromEntries(Object.keys(BONOS_ASSETS).map(k => [k, [BONOS_ASSETS[k], bono(k)]])),
      };
      const cuerpo = `<section class="asec"><p class="anota">Así se descubre la carta que comprás. Tocá una para verla.</p>${chips('descubrever', Object.keys(CARTAS).map(k => [k, CARTAS[k].nombre]), null)}</section>` + SECCIONES_CARTAS.map(k => {
        const abierta = !as.cerradas.has(k);
        return `<section class="asec"><button class="asectit" data-a="assetssec" data-v="${k}" aria-expanded="${abierta}"><i>${abierta ? '&#9662;' : '&#9656;'}</i>${cuerpos[k][0]}</button>${abierta ? `<div class="mano">${cuerpos[k][1]}</div>` : ''}</section>`;
      }).join('');
      const todas = as.cerradas.size < SECCIONES_CARTAS.length ? ['cerrar', 'Plegar todo'] : ['abrir', 'Desplegar todo'];
      return barra + panel('Cartas y logros', cuerpo, { clase: 'alto', extra: `<button data-a="assetstodas" data-v="${todas[0]}">${todas[1]}</button>` });
    }
    if (as.pag === 'futuros') {
      const nombre = grupo[2].find(([x]) => x === aqui)[1];
      if (as.tipo === 'via') {
        return barra + panel(nombre, `${chips('futciv', [['todos', 'Todos'], ...Object.entries(CIVS).map(([k, c]) => [k, c.nombre])], as.civ)}
          <p class="anota">${as.civ === 'todos' ? 'Los que pasan por los caminos de cada imperio. Tocá uno para verlos en su camino.' : 'En la partida se van turnando: al llegar a una punta, cada tanto uno se va y aparece otro.'}</p>`);
      }
      if (porImperio()) {
        const que = as.tipo === 'cam' ? 'sus caminos con los' : 'sus construcciones con las', notas = as.tipo === 'cam' ? CAMINOS : CONSTRUCCIONES;
        const cuerpo = `${chips('futciv', [['todos', 'Todos'], ...Object.entries(CIVS).map(([k, c]) => [k, c.nombre])], as.civ)}
          <p class="anota">${as.civ === 'todos' ? 'Tocá un imperio para comparar ' + que + ' que usaba antes el juego.' : `<b>${CIVS[as.civ].nombre}.</b> ${notas[as.civ].nota} Tocá una pieza para acercarte y otra vez para volver.`}</p>`;
        return barra + panel(nombre, cuerpo);
      }
      if (as.tipo === 'bloq') {
        const b = BLOQUEOS.find(x => x.id === as.sel);
        return barra + panel(nombre, `${chips('futver', BLOQUEOS.map(x => [x.id, x.nombre]), as.sel)}
          <p class="anota">${b ? `<b>${b.nombre}.</b> ${b.nota}` : 'Tocá una casilla para acercarte y otra vez para volver. La primera es la que usa hoy el juego.'}</p>`);
      }
      if (as.tipo === 'pue') {
        const vistas = chips('puevista', [['nuevos', 'Comparar'], ['antes', 'Los ocho anteriores']], as.pue);
        if (as.pue === 'antes') return barra + panel(nombre, `${vistas}${chips('futver', Object.entries(CIVS).map(([k, c]) => [k, c.nombre]), as.sel)}
          <p class="anota">La primera propuesta de puertos por imperio. Tocá uno para acercarte y otra vez para volver.</p>`);
        const [civ, cual] = (as.sel || '').split('-'), q = PUERTOS_EPICOS[civ];
        return barra + panel(nombre, `${vistas}${chips('futver', Object.keys(PUERTOS_EPICOS).flatMap(k => [[`${k}-1`, `${CIVS[k].nombre}: pueblo`], [`${k}-2`, `${CIVS[k].nombre}: ciudad`]]), as.sel)}
          <p class="anota">${q ? `<b>${CIVS[civ].nombre}. ${q.nombre}.</b> ${q.nota[cual] || (cual === 'hoy' ? 'El de madera que usa hoy el juego. Queda para los puertos sin dueño.' : 'La primera propuesta.')}` : 'Aparecen en la partida cuando su dueño construye en un puerto. El cartel del 2:1 o 3:1 lleva un filo del color del jugador y una medalla chica del imperio. Tocá uno para acercarte y otra vez para volver.'}</p>`);
      }
      const esHex = as.tipo === 'hex';
      const lista = !esHex ? TEMAS_DADO : as.mat === 'todos' ? Object.values(FUTUROS).flat() : FUTUROS[as.mat];
      const sel = lista.find(x => x.id === as.sel);
      const filtro = esHex ? chips('futmat', [...Object.keys(FUTUROS).map(t => [t, `${TERRENOS[t].nombre}${TERRENOS[t].res ? ` <small>${RES_INFO[TERRENOS[t].res].nombre}</small>` : ''}`]), ['todos', 'Todos']], as.mat) : '';
      const cuerpo = `${filtro}
        ${esHex && as.mat === 'todos' ? '' : chips('futver', lista.map(x => [x.id, x.nombre]), as.sel)}
        <p class="anota">${sel ? `<b>${sel.nombre}.</b> ${sel.nota}` : esHex ? 'Tocá una casilla para acercarte y otra vez para volver. A la izquierda está la que usa hoy el juego.' : 'Tocá un dado para tirarlo. En esta muestra siempre sale un 1, para ver despertar la figura de los especiales. Los de colores y los de números ruedan como los clásicos.'}</p>`;
      return barra + panel(nombre, cuerpo);
    }
    return barra + panel('Piezas del juego', `${chips('assetszona', [['todo', 'Ver todo'], ['terrenos', 'Terrenos'], ['imperios', 'Imperios'], ['puertos', 'Puertos']], as.zona)}
      <p class="anota">Arrastrá para mover, botón derecho para girar, rueda para acercar.</p>`, { extra: '<button data-a="probardados">Tirar dados</button>' });
  }

  function reglasHtml() {
    const yo = e.jugadores[YO];
    const filas = [...TIPOS, ['carta', 'Tesoro']].map(([t, n]) => `<tr><td>${n}</td><td class="costo">${costoHtml(yo.civ, t)}</td></tr>`).join('');
    const cartas = Object.values(CARTAS).map(c => `<tr><td>${c.nombre} (${c.n})</td><td>${c.texto}</td></tr>`).join('');
    return `<div class="reglas">
      <ul>
        <li><h4>Cómo se gana</h4>Gana quien llega primero a <b>${metaJ()} puntos</b>: pueblo 1, ciudad 2, cada reliquia 1, y +2 por cada logro en juego: ${bonosActivos().map(k => ({ ruta: `Mayor Ruta Comercial (la ruta más larga, desde ${RUTA_MIN} caminos)`, ejercito: `Mayor Ejército (quien más Caballeros usó, desde ${EJERCITO_MIN})`, puerto: `Mayor Puerto (quien más puntos en puertos suma, desde ${PUERTO_MIN}: pueblo en un puerto 1, ciudad 2)` }[k])).join('; ')}.</li>
        <li><h4>Tirar los dados</h4>Cada turno se tiran dos dados: las casillas con ese número dan su recurso a quien tenga un edificio en sus esquinas (pueblo 1, ciudad 2).</li>
        <li><h4>Si sale un 7</h4>Con un 7, todo jugador con más de ${LIMITE_MANO} recursos descarta la mitad, a su elección. Mientras eligen, quien tiró mueve la amenaza: ocupa una casilla, que deja de producir, y saquea un recurso a un rival que esté en ella.</li>
        <li><h4>Mirar el mapa</h4>Tocá una casilla del mapa para ver su número y quién cosecha ahí. Tocá un edificio o un camino para ver todo lo de ese jugador.</li>
        <li><h4>Construir</h4>Los pueblos van unidos a tus caminos y nunca pegados a otro edificio. La ciudad mejora un pueblo.</li>
        <li><h4>Banco y puertos</h4>El banco cambia ${TASA_BANCO} iguales por 1. Con un pueblo o ciudad en un puerto mejora: 3 a 1 en un puerto general, 2 a 1 en el puerto de ese recurso.</li>
        <li><h4>Cambios con rivales</h4>En tu turno podés ofrecerle un cambio a los rivales, con los recursos y cantidades que quieras. Cada uno acepta, rechaza o te hace una contraoferta, y vos elegís con quién cerrar el trato.</li>
        <li><h4>El tiempo</h4>En salas con más de una persona cada turno tiene un minuto y medio. Si se acaba, se tiran los dados o termina el turno solo.</li>
        <li><h4>Los tesoros</h4>Los tesoros vienen en cofres y traen algo al azar. Se usa uno por turno y nunca en el turno en que se compró.</li>
      </ul>
      <h3>Lo que cuesta</h3><table>${filas}</table>
      <h3>Tesoros</h3>
      <table>${cartas}</table>
      <p class="sub">Todos los imperios juegan con las mismas reglas: ninguno tiene habilidades propias.</p>
    </div>`;
  }

  const FLECHAS = '<svg viewBox="0 0 34 34" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h27M23 4l7 7-7 7M31 23H4M11 16l-7 7 7 7"/></svg>';
  const naipito = (r, n) => `${arteRes(r)}<small>${RES_INFO[r].nombre}</small>${n ? `<em>${n}</em>` : ''}`;

  // Fila de una contraoferta: qué darías y qué recibirías si la aceptás. Queda resaltado lo que cambió de lo que ofreciste.
  function contraHtml(c, p, yo, o) {
    const alcanza = puedePagar(yo, c.da);
    const lote = (l, antes) => RES.filter(r => l[r] > 0).map(r => `<span class="lote${l[r] !== (antes[r] || 0) ? ' dif' : ''}">${icono(r)}${l[r]}</span>`).join('');
    return `<p class="suya"><span class="dequien suyo">Contraoferta de ${p.nombre}</span> No acepta tu oferta: te propone esto otro.</p>
      <div class="pide"><span class="da"><small>Vos das</small>${lote(c.da, o.da)}</span><span class="rec"><small>${p.nombre} te da</small>${lote(c.recibe, o.recibe)}</span></div>
      <button class="avanzar" data-a="cerrartrato" data-v="${p.id}" ${alcanza ? '' : 'disabled title="No tenés lo que te pide"'}>${alcanza ? 'Aceptar contraoferta' : 'No te alcanza'}</button>`;
  }

  // Mesa para armar un cambio: lo que das y lo que recibís, con la cantidad sobre cada carta. c = { da, rec }.
  // antes: lo que se había propuesto ({ da, rec }), en una contraoferta. Se recuerda debajo de cada carta.
  function mesaHtml(c, yo, antes = null) {
    const fila = (lado, titulo, nota) => `<section class="${lado}"><h3>${titulo}<small>${nota}</small></h3><div class="celdas">${RES.map(r => {
      const n = c[lado][r], nombre = RES_INFO[r].nombre.toLowerCase(), lleno = lado === 'da' ? n >= yo.res[r] : n >= 19;
      const v = `data-v="${lado}:${r}"`, que = lado === 'da' ? 'lo que das' : 'lo que recibís';
      const pie = [];
      if (lado === 'da') pie.push(`<span>tenés <b>${yo.res[r]}</b></span>`);
      if (antes) { if (antes[lado][r] || n) pie.push(`<span class="${antes[lado][r] !== n ? 'cambio' : ''}">${antes[lado][r] === n ? 'igual' : `antes <b>${antes[lado][r]}</b>`}</span>`); }
      return `<div class="celda${n ? ' con' : ''}"><button class="naipito" style="--c:${RES_INFO[r].color}" data-a="tsum" ${v} ${lleno ? 'disabled' : ''} aria-label="Sumar 1 ${nombre} a ${que}. Van ${n}">${naipito(r, n)}<u aria-hidden="true">+</u></button>
        <div class="pasitos"><button data-a="tres" ${v} ${n ? '' : 'disabled'} aria-label="Sacar 1 ${nombre} de ${que}">−</button><button class="mas" data-a="tsum" ${v} ${lleno ? 'disabled' : ''} tabindex="-1" aria-hidden="true">+</button></div>${pie.join('')}</div>`;
    }).join('')}</div></section>`;
    return `<div class="mesas">${fila('da', 'Vos das', 'de tu mano')}${fila('rec', 'Vos recibís', 'lo que querés')}</div>`;
  }
  // Recordatorio de a cuánto te cambia el banco cada recurso, contando tus puertos. Tocar uno lo pone en la mesa.
  const tasasHtml = yo => `<div class="tasas"><b>Tus cambios con el banco</b><div>${RES.map(r => {
    const t = tasa(e, YO, r), p = t < TASA_BANCO, n = RES_INFO[r].nombre.toLowerCase(), si = yo.res[r] >= t;
    return `<button data-a="tbanco" data-v="${r}" class="${p ? 'puerto' : ''}" ${si ? '' : 'disabled'} title="${t} de ${n} por 1 a elección${p ? ', gracias a tu puerto' : ''}. ${si ? 'Tocá para ponerlo en la mesa' : `Tenés ${yo.res[r]}`}" aria-label="${t} de ${n} por 1 a elección${p ? ', por tu puerto' : ''}. Tenés ${yo.res[r]}">${icono(r)}<b>${t}:1</b>${p ? '<small>puerto</small>' : ''}</button>`;
  }).join('')}</div></div>`;
  // El trato dicho en palabras, justo arriba de los botones: lo último que se lee antes de confirmar.
  const resumenHtml = (da, rec, nota = '', clase = '') => `<p class="resumen" role="status">${sumaDe(da) || sumaDe(rec) ? `Das <b class="d">${loteTexto(da)}</b> y recibís <b class="r">${loteTexto(rec)}</b>` : 'Tocá un recurso para sumarlo, y el botón de menos para sacarlo.'}${nota ? `<small class="${clase}">${nota}</small>` : ''}</p>`;
  // Un trato ya planteado, en pilas. pie(r) agrega una línea debajo de cada carta que das.
  // p: con quién es el trato; sin nadie, es la oferta propia puesta para todos.
  const acuerdoHtml = (da, recibe, pie = () => '', p = null) => {
    const pilas = (lote, f) => `<div class="pilas">${RES.filter(r => lote[r] > 0).map(r => `<div class="pila"><span class="naipito" style="--c:${RES_INFO[r].color}">${naipito(r, lote[r])}</span>${f(r)}</div>`).join('')}</div>`;
    return `<div class="acuerdo"><section class="da"><h3>Vos das<small>${p ? `lo que pide ${p.nombre}` : 'lo que ofrecés'}</small></h3>${pilas(da, pie)}</section>${FLECHAS}<section class="rec"><h3>${p ? `${p.nombre} te da` : 'Vos recibís'}<small>${p ? 'lo que ofrece' : 'lo que pedís'}</small></h3>${pilas(recibe, () => '')}</section></div>`;
  };

  // Lo que se lleva el banco del trato armado, o null si no alcanza.
  const pagoBanco = c => justoBanco(e, YO, limpiarLote(c.da), sumaDe(c.rec));
  function htmlComercio() {
    const yo = e.jugadores[YO], c = comercio;
    const cabeza = '<button class="cerrarx" data-a="cerrar" aria-label="Cerrar">×</button><h2>Comerciar</h2>';
    const o = e.oferta && e.oferta.de === YO ? e.oferta : null;
    // Con una oferta en la mesa: quién acepta, y con quién se cierra el trato.
    if (o) {
      const filas = e.jugadores.filter(p => p.id !== YO).map(p => {
        const r = o.resp[p.id];
        const estado = r === null ? `<span>${o.arma && o.arma[p.id] ? 'Está armando una contraoferta...' : 'Lo está pensando...'}</span>`
          : r === 'contra' ? contraHtml(o.contra[p.id], p, yo, o)
          : r ? `<span class="acepta">Acepta tu oferta</span><button class="avanzar" data-a="cerrartrato" data-v="${p.id}">Cerrar trato</button>`
            : '<span>Rechazó tu oferta</span>';
        return `<div class="respuesta${r === 'contra' ? ' contra' : r === false ? ' no' : ''}" style="--c:${colorDe(p)}">${cara(p, 'cara')}<b>${p.nombre}</b>${estado}</div>`;
      }).join('');
      const alguno = Object.values(o.resp).some(r => r);
      const todos = Object.values(o.resp).every(r => r !== null);
      return `<div class="reglamento mercado" role="dialog" aria-modal="true" aria-label="Comerciar">${cabeza}
        <p class="bajada"><span class="dequien">Tu oferta</span> ${o.contra ? 'Te respondieron con una contraoferta: mirala abajo. En amarillo, lo que cambia.' : alguno ? 'Elegí con quién cerrás el trato.' : todos ? 'Nadie aceptó. Probá con otra oferta.' : 'Esperando la respuesta de los rivales...'}</p>
        ${acuerdoHtml(o.da, o.recibe)}
        <div class="respuestas">${filas}</div>
        <footer><button data-a="cancelaroferta">${todos && !alguno ? 'Hacer otra oferta' : 'Cancelar la oferta'}</button></footer>
      </div>`;
    }
    const nDa = sumaDe(c.da), nRec = sumaDe(c.rec);
    // El banco cobra lo justo: si se puso de más, se cambia solo lo que hace falta y el resto queda en la mano.
    const justo = pagoBanco(c), k = valeBanco(e, YO, limpiarLote(c.da)), pago = justo ? sumaDe(justo) : 0, sobra = justo ? nDa - pago : 0;
    const banco = !!justo, puede = ctx.puede.comercio;
    if (banco && !c.bancoAntes && puede) sonido.bancoListo();
    c.bancoAntes = banco;
    const usa = l => Object.keys(l).some(r => tasa(e, YO, r) < TASA_BANCO), unico = Object.keys(limpiarLote(c.da)).length === 1 ? Object.keys(limpiarLote(c.da))[0] : null;
    let nota = c.msg, clase = '', barato = '';
    if (!nota && sobra) {
      barato = `<div class="barato" role="status">${BARCO}<p><b>El banco te cobra menos: ${loteTexto(justo)}.</b><span>${usa(justo) ? 'Es por tu puerto. ' : ''}<span class="ancho">${sobra === 1 ? 'El que sobra queda' : `Los ${sobra} que sobran quedan`} en tu mano. </span>${k > nRec ? `Si preferís dar ${nDa}, pedile ${k}.` : ''}</span></p></div>`;
    } else if (!nota && banco) { nota = 'El banco acepta este cambio, al instante.'; clase = 'si'; }
    else if (!nota && nDa) {
      const t = unico ? tasa(e, YO, unico) : 0;
      nota = k ? (nRec > k ? `Por eso el banco da ${k}, y estás pidiendo ${nRec}. A los rivales podés ofrecerles lo que quieras.` : `Por eso el banco te da ${k}: elegí qué querés recibir.`)
        : unico ? `El banco pide ${t} de ${RES_INFO[unico].nombre.toLowerCase()} por cada recurso${t < TASA_BANCO ? ', gracias a tu puerto' : ''}. A los rivales podés ofrecerles lo que quieras.`
          : 'Para el banco todavía falta: mirá arriba cuánto pide de cada uno. A los rivales podés ofrecerles lo que quieras.';
    }
    return `<div class="reglamento mercado" role="dialog" aria-modal="true" aria-label="Comerciar">${cabeza}
      ${tasasHtml(yo)}
      ${mesaHtml(c, yo)}
      ${resumenHtml(c.da, c.rec, nota, clase)}
      <footer>${barato}
        <button class="izq" data-a="tvaciar" ${nDa || nRec ? '' : 'disabled'}>Vaciar</button>
        <button class="${banco ? 'avanzar' : ''}" data-a="banco" ${puede && banco ? '' : 'disabled'} title="El barco del banco trae el cambio al instante">${banco ? BARCO : ''}${sobra ? `Dar solo ${pago} al banco` : 'Cambiar con el banco'}</button>
        <button class="${banco ? '' : 'avanzar'}" data-a="oferta" ${puede && nDa && nRec ? '' : 'disabled'} title="Cada rival acepta, rechaza o te contraoferta">Ofrecer a los rivales</button>
      </footer>
    </div>`;
  }

  // Cartel corto arriba de la pantalla. Se apilan si llegan varios.
  function ponerCartel(html, ms = 3000, clase = '') {
    if (enInicio) return;
    const el = document.createElement('div');
    el.className = 'aviso ' + clase;
    el.innerHTML = html;
    $('avisos').appendChild(el);
    setTimeout(() => el.classList.add('sale'), ms - 350);
    setTimeout(() => el.remove(), ms);
  }

  // Un rival te ofrece un cambio: aceptás, contraofertás o no. Quien ofrece decide después con quién cierra.
  // ¿Hay una propuesta esperando mi respuesta? Si no tengo lo que piden, no se me muestra.
  const ofertaParaMi = () => !!(e && e.oferta && e.oferta.de !== YO && e.oferta.resp[YO] === null && !(e.oferta.oculta && e.oferta.oculta[YO]));

  // Lo que se está armando en la mesa: la contraoferta, si hay una abierta, o la oferta propia.
  const armado = () => (contra && ofertaParaMi() ? contra : comercio);
  // La contraoferta arranca con lo que te propusieron, hasta donde te alcanza.
  function abrirContra() {
    const o = e.oferta, yo = e.jugadores[YO];
    contra = { ...nuevoComercio(), n: o.n };
    for (const r of RES) { contra.da[r] = Math.min(o.recibe[r] || 0, yo.res[r]); contra.rec[r] = o.da[r] || 0; }
  }
  // Quien propone, con su cara: arriba de la propuesta y de la contraoferta.
  const cabezaTrato = (p, sello, titulo, bajada) => `<div class="rival2">${cara(p, 'cara')}<div>${sello}<h2>${titulo}</h2><p class="bajada">${bajada}</p></div></div>`;
  function htmlContra(p, yo) {
    const o = e.oferta, c = contra, listo = sumaDe(c.da) && sumaDe(c.rec);
    const antes = { da: { ...ceroSel(), ...o.recibe }, rec: { ...ceroSel(), ...o.da } };
    const igual = RES.every(r => c.da[r] === antes.da[r] && c.rec[r] === antes.rec[r]);
    const nota = c.msg || (igual ? 'Es lo mismo que te propuso: cambiá alguna cantidad.' : listo ? `Si ${nombreDe(p)} acepta, el cambio se hace en el momento.` : 'Falta al menos un recurso de cada lado.');
    return `<div class="reglamento mercado" role="dialog" aria-modal="true" aria-label="Contraoferta" style="--c:${colorDe(p)}">
      ${cabezaTrato(p, '<span class="dequien">Tu contraoferta</span>', `Proponele otra cosa a ${nombreDe(p)}`, `Te daba <b class="r">${loteTexto(antes.rec)}</b> y te pedía <b class="d">${loteTexto(antes.da)}</b>. Cambiá lo que quieras.`)}
      ${mesaHtml(c, yo, antes)}
      ${resumenHtml(c.da, c.rec, nota, c.msg || !listo ? 'no' : '')}
      <footer>
        <button class="izq" data-a="contravolver">Volver</button>
        <button data-a="contrareset" ${igual ? 'disabled' : ''}>Deshacer cambios</button>
        <button class="avanzar" data-a="contramandar" ${listo && !igual ? '' : 'disabled'}>Enviar contraoferta</button>
      </footer>
    </div>`;
  }

  function htmlOfertaRecibida() {
    const o = e.oferta;
    const p = e.jugadores[o.de];
    const yo = e.jugadores[YO];
    if (contra) return htmlContra(p, yo);
    const alcanza = puedePagar(yo, o.recibe);
    return `<div class="reglamento mercado" role="dialog" aria-modal="true" aria-label="Propuesta de cambio" style="--c:${colorDe(p)}">
      ${cabezaTrato(p, `<span class="dequien suyo">Oferta de ${p.nombre}</span>`, `${p.nombre} te propone un cambio`, `Te da <b class="r">${loteTexto(o.da)}</b> y te pide <b class="d">${loteTexto(o.recibe)}</b>. ${alcanza ? 'Si aceptás, se hace si te elige a vos.' : 'No tenés lo que te pide, pero podés contraofertar.'}`)}
      ${acuerdoHtml(o.recibe, o.da, r => (yo.res[r] >= o.recibe[r] ? `tenés ${yo.res[r]}, te ${yo.res[r] - o.recibe[r] === 1 ? 'queda' : 'quedan'} ${yo.res[r] - o.recibe[r]}` : `<b class="no">tenés ${yo.res[r]}</b>`), p)}
      <p class="tumano">Tu mano ${RES.map(r => `<span class="${yo.res[r] ? '' : 'cero'}">${icono(r)}${yo.res[r]}</span>`).join('')}</p>
      <footer>
        <button class="izq flechita" data-a="ofertamin" aria-label="Minimizar la propuesta" title="Esconde la propuesta un momento para mirar el mapa o tus recursos. Queda un botón para volver a abrirla.">▾</button>
        <button data-a="responder" data-v="no">Rechazar</button>
        <button data-a="contraabrir" title="Proponele otras cantidades u otros recursos">Contraofertar</button>
        <button class="avanzar" data-a="responder" data-v="si" ${alcanza ? '' : 'disabled'}>Aceptar</button>
      </footer>
    </div>`;
  }

  const QUEDA = { ciudad: 'Construir una ciudad', aldea: 'Fundar un pueblo', camino: 'Construir un camino', carta: 'Comprar un tesoro', tesoro: 'Usar un tesoro', comerciar: 'Comerciar' };
  function htmlConfirmar() {
    const yo = e.jugadores[YO], dibujo = k => (GL[k] && k !== 'carta' ? GL[k] : k === 'comerciar' ? BOTON.balanza : arteTes('cofre', yo));
    const detalle = k => (k === 'comerciar' ? 'Con el banco o los rivales' : k === 'tesoro' ? 'Está en tu mano' : costoHtml(yo.civ, k));
    return ventana({ id: 'finturno', titulo: '¿Terminás el turno?', clase: 'chica', cerrar: ['cerrar', ''],
      cuerpo: `<p>Te ${confirmar.length === 1 ? 'queda algo' : 'quedan cosas'} por hacer. Tocá para ir directo.</p><div class="quedaba">${confirmar.map(k => `<button data-a="quedaba" data-v="${k}"><i class="q-${k}">${dibujo(k)}</i><b>${QUEDA[k]}</b><span>${detalle(k)}</span></button>`).join('')}</div><button class="nomas" role="checkbox" aria-checked="${nomas}" data-a="nomas"><i></i><span><b>No volver a preguntarme</b><small>Se vuelve a prender en la tuerca, Ajustes.</small></span></button>`,
      pie: '<div><button data-a="cerrar">Seguir jugando</button><button class="avanzar" data-a="terminarsi">Terminar turno</button></div>' });
  }

  function htmlRecurso() {
    const el = elegirRecurso, yo = e.jugadores[YO];
    const mono = el.tipo === 'monopolio';
    // En el Monopolio cada material muestra cuántas cartas tienen en total los rivales en la mano: no se sabe de qué.
    const sub = mono
      ? `Elegí un material: cada rival te entrega todos los que tenga. Entre todos tienen ${e.jugadores.reduce((s, p) => s + (p.id === YO ? 0 : totalRes(p)), 0)} recursos en la mano.`
      : `Tomá ${RECURSOS_INVENTO} materias primas de la reserva, iguales o distintas. Llevás ${el.sel.length} de ${RECURSOS_INVENTO}${el.sel.length ? ': ' + el.sel.map(r => mini(r)).join('') : '.'}`;
    return `<div class="caja">
      <h2>${CARTAS[el.tipo].nombre}</h2>
      <span class="figelige">${arteTes(el.tipo, yo)}</span>
      <p class="sub">${sub}</p>
      <div class="mano">${RES.map(r => `<button class="naipe" data-a="recurso" data-v="${r}" style="--c:${RES_INFO[r].color}">${arteRes(r)}<small>${RES_INFO[r].nombre}</small></button>`).join('')}</div>
      <div class="linea">${!mono && el.sel.length ? '<button data-a="recursomenos"><b>Deshacer</b></button>' : ''}<button data-a="cerrar"><b>Cancelar</b></button></div>
    </div>`;
  }

  function htmlDescarte() {
    const yo = e.jugadores[YO];
    const n = ctx.descartar;
    const van = RES.reduce((s, r) => s + descarte[r], 0);
    const cartas = RES.map(r => `<div class="tanda">
        <div class="naipe${yo.res[r] - descarte[r] ? '' : ' vacio'}" style="--c:${RES_INFO[r].color}"><span class="cant">${yo.res[r] - descarte[r]}</span>${arteRes(r)}<small>${RES_INFO[r].nombre}</small></div>
        <div class="masmenos">
          <button data-a="desc" data-v="${r}:-1" ${descarte[r] > 0 ? '' : 'disabled'}>−</button>
          <b>${descarte[r]}</b>
          <button data-a="desc" data-v="${r}:1" ${descarte[r] < yo.res[r] && van < n ? '' : 'disabled'}>+</button>
        </div>
      </div>`).join('');
    return `<div class="caja">
      <h2>Salió un 7</h2>
      <p class="sub">Tenés ${totalRes(yo)} recursos, más de ${LIMITE_MANO}: elegí ${n} para descartar. Llevás ${van} de ${n}.</p>
      <div class="mano">${cartas}</div>
      <div class="linea"><button class="principal" data-a="descartar" ${van === n ? '' : 'disabled'}><b>Descartar ${n}</b></button></div>
    </div>`;
  }

  // La tarjeta final no lleva barra de desplazamiento: si no entra en la ventana, se achica entera hasta entrar.
  function ajustarFinal() {
    const c = $('capa').querySelector('.final');
    if (!c) return;
    let z = 1;
    c.style.zoom = '';
    c.style.maxHeight = '';
    // Los rayos de fondo son un adorno que sobresale a propósito: no cuentan para medir.
    const rayos = c.querySelector('.rayos');
    if (rayos) rayos.style.display = 'none';
    for (let i = 0; i < 8 && c.scrollHeight > c.clientHeight + 1; i++) {
      z = Math.max(0.35, z * Math.max(0.6, c.clientHeight / c.scrollHeight) * 0.98);
      c.style.zoom = z;
      // Con zoom, el tope en vh también se achica: se fija en píxeles reales de la ventana.
      c.style.maxHeight = (window.innerHeight - 32) / z + 'px';
    }
    if (rayos) rayos.style.display = '';
  }
  window.addEventListener('resize', () => { ajustarFinal(); encajar(); });

  // Ventanas sin barra de desplazamiento siempre que se pueda: si una no entra, primero se achica un poco. Si ni así
  // alcanza, queda fija la cabecera y los botones de abajo, y se desplaza solo lo del medio.
  function encajar() {
    // Con el teclado del celular abierto no se toca nada: mover el campo le sacaría el foco.
    if (document.activeElement && document.activeElement.matches('#capa input')) return;
    // Se mide con las cartas quietas: a mitad de una animación parecen ocupar más.
    $('capa').classList.add('midiendo');
    for (const c of $('capa').querySelectorAll('.caja:not(.final)')) {
      const previa = c.querySelector(':scope > .rueda');
      const bajado = previa ? previa.scrollTop : 0;
      if (previa) { previa.replaceWith(...previa.childNodes); c.classList.remove('conrueda'); }
      Object.assign(c.style, { zoom: '', maxHeight: '', maxWidth: '', width: '' });
      const entra = () => c.scrollHeight <= c.clientHeight + 1;
      // Estas ya tienen su parte del medio que se desplaza.
      if (c.matches('.infocaja, .skinscaja') || entra()) continue;
      const tope = parseFloat(getComputedStyle(c).maxHeight), ancho = c.offsetWidth;
      let z = 1;
      while (!entra() && z > (chica.matches ? 0.87 : 0.8)) {
        z -= 0.03;
        Object.assign(c.style, { zoom: z, maxHeight: `${tope / z}px`, maxWidth: 'none', width: `${ancho / z}px` });
      }
      if (entra()) continue;
      Object.assign(c.style, { zoom: '', maxHeight: '', maxWidth: '', width: '' });
      const hijos = [...c.children];
      let i = 0, j = hijos.length;
      while (i < j && hijos[i].matches('h1, h2, .cerrarx, .sub, .pestanas, .pasos')) i++;
      while (j > i + 1 && hijos[j - 1].matches('.linea, .msg')) j--;
      const rueda = document.createElement('div');
      rueda.className = 'rueda';
      hijos[i].before(rueda);
      rueda.append(...hijos.slice(i, j));
      c.classList.add('conrueda');
      rueda.scrollTop = bajado;
    }
    $('capa').classList.remove('midiendo');
  }

  // Con qué jugada se ganó: título y lámina (null si fue una pieza, que se ve caer en el mapa).
  function jugadaFinal() {
    const f = e.final || {}, civ = e.jugadores[e.ganador].civ;
    if (f.logro) return { titulo: BONOS[f.logro].nombre, lamina: foto(`/bonos/${f.logro}-${civ}.jpeg`, 'lam'), pieza: !!f.tipo };
    if (f.carta === 'monumento') return { titulo: RELIQUIAS[civ], lamina: `<span class="figfin">${arteTes('monumento', e.jugadores[e.ganador])}</span>`, pieza: false };
    return { titulo: { aldea: 'Último pueblo', ciudad: 'Última ciudad', camino: 'Último camino' }[f.tipo] || `${metaJ()} puntos`, lamina: '', pieza: !!f.tipo };
  }

  const otraPartida = () => (miro ? '<button class="principal" data-a="dejarver"><b>Volver a tu isla</b></button>' : '<button class="principal" data-a="nueva"><b>Volver a tu isla</b></button>');
  function htmlFin() {
    const g = e.jugadores[e.ganador];
    const gane = g.id === YO;
    const dato = (glifo, n, titulo) => `<span title="${titulo}">${glifo}<b>${n}</b></span>`;
    const ficha = (p, puesto) => {
      const mon = p.cartas.filter(c => c.tipo === 'monumento').length;
      const logros = bonosActivos().filter(k => duenoBono(k) === p.id).map(k => BONOS[k].nombre);
      return `<div class="puesto" style="--c:${colorDe(p)}">
        <i class="lugar">${puesto}°</i>${cara(p)}
        <div class="quien"><b>${quienEs(p)}</b><span>${CIVS[p.civ].nombre}${logros.length ? ' · ' + logros.join(' y ') : ''}</span>
          <div class="chips">${dato(GL.aldea, cuenta(e, p.id, 1), 'Pueblos')}${dato(GL.ciudad, cuenta(e, p.id, 2), 'Ciudades')}${dato(GL.camino, caminosDe(e, p.id), 'Caminos')}${dato(GL.ruta, rutaMasLarga(e, p.id), 'Cadena de caminos más larga')}${dato(GL.espada, p.exploradores, 'Caballeros usados')}${dato(GL.carta, mon, 'Reliquias')}</div>
        </div>
        <div class="pts">${puntos(e, p.id)}</div>
      </div>`;
    };
    const orden = [...e.jugadores].sort((a, b) => puntos(e, b.id) - puntos(e, a.id));
    const resto = orden.filter(p => p.id !== g.id).map((p, i) => ficha(p, i + 2)).join('');
    const mon = g.cartas.filter(c => c.tipo === 'monumento').length;
    return `<div class="caja final" style="--c:${colorDe(g)}">
      <div class="ganador">
        <div class="rayos"></div>
        <div class="estampa">${foto(`/facciones/${g.civ}.jpeg`, 'faccion')}${cara(g, 'cara enorme')}</div>
        <h1>${gane ? 'Ganaste' : 'Ganó ' + g.nombre}</h1>
        <p class="sub">${CIVS[g.civ].nombre} llega a <b>${puntos(e, g.id)} puntos</b>. Jugada final: <b>${jugadaFinal().titulo}</b>. ${miro ? '' : gane ? 'Tu imperio domina la isla.' : 'Tu imperio quedó a la sombra esta vez.'}</p>
        <div class="chips grandes">${dato(GL.aldea, cuenta(e, g.id, 1), 'Pueblos')}${dato(GL.ciudad, cuenta(e, g.id, 2), 'Ciudades')}${dato(GL.ruta, rutaMasLarga(e, g.id), 'Cadena de caminos más larga')}${dato(GL.espada, g.exploradores, 'Caballeros usados')}${dato(GL.carta, mon, 'Reliquias')}</div>
        <div class="linea"><button data-a="paseo" data-v="si"><b>Volver al mapa</b></button>${otraPartida()}</div>
      </div>
      <div class="resto"><h3>El resto de los imperios</h3>${resto}</div>
    </div>`;
  }

  // Una bolsa del abanico, cerrada: k es cuánto se aleja del centro, y con eso se inclina y baja.
  const dorso = (i, n) => {
    const k = i - (n - 1) / 2, paso = Math.min(6, 44 / n);
    return `<button class="naipe tapada" data-a="robar" data-v="${i}" aria-label="Robar la bolsa ${i + 1} de ${n}" style="--i:${i};--gira:${(k * paso).toFixed(1)}deg;--baja:${(k * k * paso * 0.55).toFixed(1)}px"><span></span></button>`;
  };

  // Saqueo: primero a quién (si hay más de un rival en la casilla) y después cuál de sus bolsas, sin saber qué hay adentro.
  function htmlVictima() {
    const v = victimaActual();
    if (v === null || v === undefined) {
      return `<div class="caja">
        <h2>¿A quién saquea la amenaza?</h2>
        <div class="linea">${ctx.elegirVictima.map(id => {
          const p = e.jugadores[id];
          return `<button data-a="victima" data-v="${id}" style="--c:${colorDe(p)}" class="civ">${cara(p, 'cara')}<b>${p.nombre}</b><span>${totalRes(p)} ${totalRes(p) === 1 ? 'recurso' : 'recursos'}</span></button>`;
        }).join('')}</div>
      </div>`;
    }
    const p = e.jugadores[v];
    const n = totalRes(p);
    return `<div class="caja cajarobo" style="--c:${colorDe(p)}">
      <div class="devictima">${cara(p, 'cara')}<div><h2>Robale un recurso a ${p.nombre}</h2><p>Tiene ${n}, cada uno en su bolsa. Tocá la que te quieras llevar.</p></div></div>
      <div class="abanico grande">${Array.from({ length: n }, (_, i) => dorso(i, n)).join('')}</div>
    </div>`;
  }

  // Final de la partida: el mapa del ganador con el resultado escrito encima y dos botones.
  let paseo = false, comofue = false, vieja = false;
  function htmlPaseo() {
    if (comofue) return htmlComoFue();
    const g = e.jugadores[e.ganador];
    return `<div class="titulofin" style="--c:${colorDe(g)}">${cara(g, 'cara')}<h1>${g.id === YO ? '¡Ganaste!' : `¡Ganó ${g.nombre}!`}</h1><p>La isla es de ${CIVS[g.civ].nombre} · ${puntos(e, g.id)} puntos · ${jugadaFinal().titulo}</p></div>
      <div class="barrafin" style="--c:${colorDe(g)}"><div class="linea"><button data-a="comofue" data-v="si"><b>Ver cómo terminó</b></button><button data-a="paseo" data-v="no"><b>Ver puntajes</b></button>${otraPartida()}</div></div>`;
  }
  // El tablero en la última jugada, con lo que construyó cada uno. Es la misma pantalla al terminar y desde el historial.
  function htmlComoFue() {
    const g = e.jugadores[e.ganador], cols = [[GL.aldea, 'Pueblos', p => cuenta(e, p.id, 1)], [GL.ciudad, 'Ciudades', p => cuenta(e, p.id, 2)], [GL.camino, 'Caminos', p => caminosDe(e, p.id)], [GL.espada, 'Caballeros usados', p => p.exploradores], [GL.carta, 'Reliquias', p => p.cartas.filter(c => c.tipo === 'monumento').length]];
    const orden = [...e.jugadores].sort((a, b) => (b.id === g.id) - (a.id === g.id) || puntos(e, b.id) - puntos(e, a.id)), tops = cols.map(([, , f]) => Math.max(1, ...e.jugadores.map(f)));
    return `<div class="asifin" style="--c:${colorDe(g)}"><h1>Así terminó la partida</h1><p>${g.id === YO ? 'Ganaste' : `Ganó ${quienEs(g)}`} con ${puntos(e, g.id)} puntos. Jugada final: ${jugadaFinal().titulo}.</p>
      <table><thead><tr><th scope="col"><span class="oculto">Jugador</span></th>${cols.map(([d, n]) => `<th scope="col" title="${n}">${d}<span class="oculto">${n}</span></th>`).join('')}<th scope="col">Puntos</th></tr></thead><tbody>${orden.map(p => {
        const bonos = bonosActivos().filter(k => duenoBono(k) === p.id).map(k => BONOS[k].nombre);
        return `<tr style="--c:${colorDe(p)}"><th scope="row"><b>${quienEs(p)}</b>${bonos.length ? `<small>${bonos.join(', ')}</small>` : ''}</th>${cols.map(([, , f], i) => `<td class="${f(p) === tops[i] ? 'top' : f(p) ? '' : 'cero'}">${f(p)}</td>`).join('')}<td class="pts">${puntos(e, p.id)}</td></tr>`;
      }).join('')}</tbody></table>
      <div class="linea">${vieja ? '<button class="principal" data-a="nueva"><b>Volver al historial</b></button>' : `<button data-a="comofue" data-v="no"><b>Ver la conquista</b></button>${otraPartida()}`}</div></div>`;
  }

  // Al terminar, los cofres de cada jugador se abren de a uno, sale la reliquia y su puntaje sube, con todos mirando. El ganador va último.
  let turnoRevela = 0;
  function cerrarRevela() { turnoRevela++; $('revela').className = ''; $('revela').innerHTML = ''; }
  function revelar() {
    cerrarRevela();
    const de = p => p.cartas.filter(c => c.tipo === 'monumento').length, turno = turnoRevela, el = $('revela');
    const lista = e.jugadores.filter(de).sort((a, b) => (a.id === e.ganador) - (b.id === e.ganador) || puntos(e, a.id, true) - puntos(e, b.id, true));
    if (!lista.length) return;
    el.innerHTML = `<h3>Reliquias secretas</h3>${lista.map(p => `<div class="de" style="--c:${colorDe(p)}">${cara(p, 'cara chica')}<span class="n">${nombreDe(p)}</span><span class="cartas">${`<span class="volteo tes"><i>${arteTes('cofre', p)}</i><s>${arteTes('monumento', p)}</s></span>`.repeat(de(p))}</span><b>${puntos(e, p.id, false)}</b>${PV}</div>`).join('')}`;
    ponerFotos(el);
    el.className = 'visible';
    let t = 1300;
    const al = (ms, fn) => setTimeout(() => { if (turno === turnoRevela) fn(); }, ms);
    lista.forEach((p, i) => {
      const fila = el.querySelectorAll('.de')[i], num = fila.querySelector('b');
      fila.querySelectorAll('.volteo').forEach((c, j) => {
        al(t, () => { c.classList.add('abierto'); num.textContent = puntos(e, p.id, false) + j + 1; num.classList.remove('salta'); void num.offsetWidth; num.classList.add('salta'); if (paseo) sonido.suelto('cofre-abre', 0.45); });
        t += 850;
      });
      t += 250;
    });
    // Después deja el mapa libre: el detalle queda en "Ver puntajes".
    al(t + 4200, () => el.classList.add('sale'));
    al(t + 4800, cerrarRevela);
  }

  // El fondo y el foco sobreviven a cada redibujo de la portada: la ilustración se funde solo al cambiar de imperio,
  // y se puede seguir escribiendo el nombre aunque el servidor avise algo en el medio.
  // La portada del juego y la pantalla de acceso llevan una escena 3D sin ningún imperio (vista/portadas.js).
  const escena = document.createElement('div');
  escena.className = 'fondo escena';
  let portadas = null;
  function ponerEscenaPortada(p) {
    p.prepend(escena);
    (portadas = portadas || import('./vista/portadas.js')).then(m => { m.ponerPortada(escena); // Lo que hace falta al tocar Jugar se baja antes, con la portada ya a la vista.
      setTimeout(() => adelantarIsla(m), 1500); }, err => { portadas = null; console.error(err); });
  }
  // Tu isla se arma escondida mientras se mira la portada, así al tocar Jugar no hay que esperar ni se traba.
  const enPortada = () => enInicio && !enAssets && !enGuia && menu === 'casa' && !vestibulo.afuera;
  async function adelantarIsla(m) {
    try { await import('./vista/mesa3d.js'); } catch { return; }
    if (!enPortada() || viajando || m.portadaElegida() !== 'isla' || navigator.deviceMemory < 3 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    isla3d = m; jugar.adelantar();
  }
  let isla3d = null;
  // De la portada a tu isla: un golpe de agua sale del botón mientras se prepara, y atrás una ola da vuelta la tierra y el mar hasta dejar lo tuyo.
  let viajando = false, llegada = null, listaPendiente = false;
  const pausa = ms => new Promise(ok => setTimeout(ok, ms));
  async function viajar(boton) {
    if (viajando) return;
    if ($('avisito')) $('avisito').remove();
    const llegar = () => { menu = 'salas'; avisoSala = ''; h.salas('abrir'); pintarCapa(); };
    const casa = $('capa').querySelector('.casa');
    if (!casa || !portadas || matchMedia('(prefers-reduced-motion: reduce)').matches) { sonido.clic(); llegar(); return; }
    viajando = true; casa.classList.add('zarpa'); casa.inert = true; sonido.vuelo();
    import('./vista/mesa3d.js').catch(() => {});
    let p = null; try { p = await portadas; const b = boton && boton.getBoundingClientRect(); p.tocar(b ? b.left + b.width / 2 : innerWidth / 2, b ? b.top + b.height / 2 : innerHeight * 0.8); } catch { /* sin 3D, sigue igual */ }
    await pausa(380);
    viajando = false;
    if (!enInicio || menu !== 'casa') { if (p) p.calmar(); return; }
    if (!p) { llegar(); return; }
    // La portada sigue viva encima hasta que la otra escena dibuja su primer cuadro, que es igual.
    const velo = document.createElement('div'); velo.className = 'alba'; velo.append(escena); $('ui').append(velo);
    const lista = new Promise(ok => { llegada = { lista: ok, partir: p.partir }; });
    raiz.classList.add('llegando'); llegar();
    await Promise.race([lista, pausa(6000)]);
    llegada = null; if (escena.parentNode === velo) escena.remove(); velo.remove(); p.calmar();
    // Los paneles esperan a que la ola ya haya pasado por la isla.
    await pausa(2100);
    if (listaPendiente) { listaPendiente = false; if (enInicio && !enAssets && menu === 'salas') { pintarCapa(); void raiz.offsetWidth; } }
    raiz.classList.remove('llegando');
  }
  // Al arrancar una partida, tu isla queda encima como una foto y se funde con el mapa que se está dando vuelta.
  let despedida = null;
  function dejarIsla() {
    const f = enInicio || despedida || matchMedia('(prefers-reduced-motion: reduce)').matches ? null : jugar.foto();
    if (f) { const velo = despedida = document.createElement('div'); velo.className = 'alba'; velo.append(f); $('ui').append(velo); setTimeout(() => soltarIsla(velo), 3000); }
    jugar.apagar(enPortada());
  }
  function soltarIsla(velo = despedida) {
    if (!velo || velo !== despedida) return;
    despedida = null; velo.classList.add('va'); setTimeout(() => velo.remove(), 600);
  }
  let abridor = null; // el botón que abrió una ventana recupera el foco al cerrarla
  function guardarPortada(capa) {
    const act = document.activeElement, dentro = act && capa.contains(act) ? act : null;
    const pista = dentro && (dentro.id ? `#${dentro.id}` : dentro.dataset.a ? `[data-a="${dentro.dataset.a}"][data-v="${dentro.dataset.v}"]` : null);
    const cursor = dentro && ['jbusca', 'jnombre', 'abusca', 'mbusca', 'qtexto', 'lbusca'].includes(dentro.id) ? [dentro.id, dentro.value, dentro.selectionStart, dentro.selectionEnd] : null, mesa = jugar.guardar(capa);
    // Las pantallas de la cuenta conservan lo escrito mientras se siga en la misma.
    const de = capa.querySelector('.portada'), pagina = de && de.dataset.pag, escrito = pagina ? [...de.querySelectorAll('form input[id]')].map(x => [x.id, x.value, x.checked]) : [];
    // Lo mismo la ventana de arriba, mientras sea la misma.
    const deArriba = () => [...capa.querySelectorAll('.ventana')].map(v => [v.dataset.ventana, v]), viejas = new Map(deArriba().map(([k, v]) => [k, { bajo: v.querySelector('.vrollo').scrollTop, tiras: [...v.querySelectorAll('.tanda')].map(x => x.scrollLeft), campos: [...v.querySelectorAll('input[id]')].map(x => [x.id, x.value]) }]));
    let bajado = [...capa.querySelectorAll('.portada')].map(x => [x.classList[0], x.scrollTop, x.scrollLeft]);
    const velos = () => [...capa.querySelectorAll('.velo')], arriba = v => v.map(x => (x.querySelector('.ventana') || x).className + (x.querySelector('.ventana') || x).dataset.ventana).join(), teniaVelo = arriba(velos());
    return () => {
      const p = capa.querySelector('.portada');
      if (p.dataset.pag !== pagina) bajado = []; else for (const [id, x, si] of escrito) if ($(id)) { $(id).value = x; $(id).checked = si; }
      if (p.id === 'entradas') mesa(); else ponerEscenaPortada(p);
      for (const [c, y, x] of bajado) { const o = capa.querySelector('.' + c); if (o) { o.scrollTop = y; o.scrollLeft = x; } }
      for (const [k, v] of deArriba()) {
        const x = viejas.get(k); if (!x) continue;
        v.querySelector('.vrollo').scrollTop = x.bajo; v.querySelectorAll('.tanda').forEach((t, i) => { t.scrollLeft = x.tiras[i] || 0; });
        for (const [id, valor] of x.campos) if ($(id)) $(id).value = valor;
      }
      // La solapa elegida queda siempre a la vista, aunque la tira se corra de costado.
      for (const t of capa.querySelectorAll('.solapas2 .tanda')) {
        const on = t.querySelector('.on'); if (!on || t.scrollWidth <= t.clientWidth) continue;
        const a = on.getBoundingClientRect(), b = t.getBoundingClientRect();
        if (a.left < b.left || a.right > Math.min(b.right, innerWidth)) t.scrollLeft += a.left - b.left - (b.width - a.width) / 2;
      }
      const todos = velos(), velo = todos.at(-1), igual = !!velo && arriba(todos) === teniaVelo;
      p.inert = !!velo;
      if (velo && !teniaVelo) abridor = pista;
      const vuelveA = !velo && teniaVelo && abridor ? capa.querySelector(abridor) : null;
      todos.forEach(v => { v.inert = v !== velo; if (teniaVelo) v.classList.add('quieto'); });
      for (const nav of capa.querySelectorAll('.salon nav, .salon .estantes')) { const aca = nav.querySelector('.on'); if (aca && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = aca.offsetLeft - nav.offsetLeft - (nav.clientWidth - aca.offsetWidth) / 2; }
      if (cursor && $(cursor[0])) { const i = $(cursor[0]); i.value = cursor[1]; i.focus({ preventScroll: true }); i.setSelectionRange(cursor[2], cursor[3]); }
      else if (velo && !igual) { const f = velo.querySelector('.hoja [aria-checked="true"]') || velo.querySelector('.hoja button') || velo.querySelector('.salon nav .on') || velo.querySelector('.buscador input') || velo.querySelector('button'); if (f) f.focus({ preventScroll: true }); }
      else if (vuelveA) vuelveA.focus({ preventScroll: true });
      else if (pista) { const f = capa.querySelector(pista); if (f) f.focus({ preventScroll: true }); }
    };
  }

  function pintarCapa() {
    if (arrastrando) { capaPendiente = true; return; }
    if (!enInicio || enAssets || enGuia || menu !== 'salas' || vestibulo.afuera) dejarIsla();
    if (!enInicio || enAssets || enGuia || menu !== 'salas') hazanario.corta();
    if (enInicio || !e || e.fase !== 'fin') { paseo = comofue = vieja = false; if ($('revela').innerHTML) cerrarRevela(); }
    raiz.classList.toggle('paseo', paseo || (enInicio && enAssets && hazanario.fin === 'mapa'));
    aplicarTema(e && !enInicio ? e.jugadores[YO].civ : civElegida);
    let html = '';
    raiz.classList.toggle('en-guia', enGuia && !gira);
    if (enGuia) {
      $('capa').innerHTML = ''; $('capa').className = ''; $('capa').dataset.obra = '';
      raiz.classList.toggle('en-inicio', !gira);
      return;
    }
    if (enInicio && enAssets) {
      $('capa').dataset.obra = '';
      const rollo = $('capa').querySelector('.apanel .rollo'), alto = rollo ? rollo.scrollTop : 0, tenia = document.activeElement, foco = tenia && $('capa').contains(tenia) && /^(mercado|testeo|logrocuenta)$/.test(tenia.dataset.a) ? tenia.dataset.v : null;
      $('capa').innerHTML = htmlAssets();
      if (as.pag === 'mercado') { ponerEstante($('capa')); ferial.foco($('capa'), foco); }
      if (as.pag === 'lcuenta' && foco) $('capa').querySelector(`[data-a="logrocuenta"][data-v="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
      if (as.pag === 'testeo') { ponerEstante($('capa')); const b = foco && $('capa').querySelector(`[data-a="testeo"][data-v="${CSS.escape(foco)}"]`); if (b) b.focus({ preventScroll: true }); }
      ponerMarcos3d($('capa'));
      ponerFotos($('capa'));
      const esc = $('capa').querySelector('canvas[data-escena]');
      if (esc) ponerEscena(esc, esc.dataset.escena, esc.offsetWidth);
      const por = $('portadaprop');
      const dad = $('dadosprop'); if (dad) import('./vista/dadosviejos.js').then(m => m.montarDadosViejos(dad, { dados: () => sonido.dados(), dadoUno: id => sonido.dadoUno(id) }, () => sonido.clic()));
      if (por) import('./vista/portadas.js').then(m => m.montarPortadas(por, () => sonido.clic()));
      const tes = $('tesoprop');
      if (tes) import('./tesoros-ui.js').then(m => m.montarTesoros(tes, { sonido, arteRes, mini, foto, ponerFotos, civ: civElegida }));
      const nuevo = $('capa').querySelector('.apanel .rollo'), aqui = [as.pag, as.tipo, as.prop].join();
      // Se conserva lo bajado solo si sigue la misma página, y la pestaña elegida queda siempre a la vista.
      if (nuevo && as.vista === aqui) nuevo.scrollTop = alto;
      as.vista = aqui;
      $('capa').className = 'visible libre';
      for (const tira of $('capa').querySelectorAll('.apags, .asubs, .mercontrol .achips, .mercontrol thead tr')) {
        const on = tira.querySelector('.on');
        if (on) tira.scrollLeft = on.offsetLeft - tira.offsetLeft - (tira.clientWidth - on.offsetWidth) / 2;
      }
      raiz.classList.add('en-inicio');
      return;
    }
    if (!enInicio) vestibulo.cerrar();
    if (enInicio) html = htmlInicio();
    else if (!e) html = '';
    else if (e.fase === 'fin') html = ctx && ctx.cine ? '' : paseo ? htmlPaseo() : htmlFin();
    else if (salirConf) html = htmlSalir();
    else if (ctx && ctx.descartar && descarte) html = htmlDescarte();
    else if (ctx && ctx.elegirVictima) html = htmlVictima();
    else if (ofertaParaMi() && !ofertaMin) html = htmlOfertaRecibida();
    else if (confirmar) html = htmlConfirmar();
    else if (bonoModal) html = htmlBono();
    else if (elegirRecurso) html = htmlRecurso();
    else if (comercio) html = htmlComercio();
    else if (construir) html = htmlConstruir();
    else if (info) html = htmlInfo();
    const capa = $('capa');
    raiz.classList.toggle('en-inicio', enInicio);
    // El modal de construcción no se redibuja si no cambió: así las piezas siguen girando sin saltos.
    const esObra = html.includes('data-pieza=');
    if (esObra && capa.dataset.obra === html) return;
    const portada = enInicio ? guardarPortada(capa) : null;
    capa.dataset.obra = esObra ? html : '';
    const listaVieja = capa.querySelector('.skinslista'), bajado = listaVieja ? listaVieja.scrollTop : 0;
    // Al redibujar la misma ventana (elegir un color, sumar una carta) se sigue viendo la misma parte.
    const vista = () => { const x = capa.querySelector('.caja, .portada, .infocaja'); return x ? x.className.replace(' conrueda', '') + (info || '') + menu : ''; };
    const queEra = vista(), medio = capa.querySelector('.rueda, .infocuerpo'), alto = medio ? medio.scrollTop : 0;
    const mercado = capa.querySelector('.mercado'), act = document.activeElement;
    const foco = mercado && mercado.contains(act) && act.dataset.a ? act.dataset : null, corrido = mercado ? mercado.scrollTop : 0;
    const habiaInfo = !!capa.querySelector('.infocaja');
    capa.innerHTML = html;
    // El panel entra desde el costado solo al abrirse. El registro se abre por lo último.
    const panelInfo = capa.querySelector('.infocaja'); if (panelInfo && !habiaInfo) panelInfo.dataset.entra = '';
    if (panelInfo && info === 'reg' && vista() !== queEra) { const c = panelInfo.querySelector('.infocuerpo'); c.scrollTop = c.scrollHeight; }
    // El comercio se redibuja en cada toque: no repite la entrada, y conserva el foco y lo bajado.
    const mercadoNuevo = capa.querySelector('.mercado');
    if (mercado && mercadoNuevo) {
      mercadoNuevo.classList.add('quieta');
      mercadoNuevo.scrollTop = corrido;
      const b = foco && [...mercadoNuevo.querySelectorAll(`[data-a="${foco.a}"]`)].find(x => x.dataset.v === foco.v && !x.disabled);
      if (b) b.focus({ preventScroll: true });
    }
    // Lo que se abre encima (skins, avisos) va suelto: adentro de la otra ventana heredaría su tamaño.
    capa.append(...capa.querySelectorAll('.caja .velo, .portada .velo'));
    if (portada) portada();
    if (enInicio) vestibulo.despues(capa);
    ponerEscaparate(capa);
    ponerEstante(capa);
    if (bajado && capa.querySelector('.skinslista')) capa.querySelector('.skinslista').scrollTop = bajado;
    ponerFotos(capa);
    capa.className = html ? 'visible' : '';
    ajustarFinal();
    encajar();
    const medioNuevo = capa.querySelector('.rueda, .infocuerpo');
    if (medioNuevo && alto && vista() === queEra) medioNuevo.scrollTop = alto;
    for (const im of capa.querySelectorAll('.final img')) if (!im.complete) im.addEventListener('load', ajustarFinal, { once: true });
    if (e && !enInicio) encender(capa, colorDe(e.jugadores[YO]));
    if (esObra) {
      const elegido = capa.querySelector('[data-civ]');
      vitrina(capa, elegido ? elegido.dataset.civ : e.jugadores[YO].civ, elegido ? elegido.dataset.color || null : colorDe(e.jugadores[YO]));
    }
  }

  let entrado = !!miCuenta.yo;
  const api = {
    previaBandidos(id, tocada) {
      const s = colocarEl.querySelector('.sub1');
      if (s && colocarEl.classList.contains('bandidos')) s.innerHTML = subBandidos(id, tocada);
    },
    muestraElegida: elegirMuestra,
    inicio() {
      enInicio = true; enGuia = false; $('ayudajuego').innerHTML = ''; sonido.muestra(null); sonido.musica.momento('menu');
      if (miCuenta.yo && (salaInvitada || menu === 'salas')) { menu = 'salas'; h.salas('abrir'); }
      pintarCapa();
    },
    // Cambió la sesión: se rehace la portada.
    cuenta() {
      if (miCuenta.yo) skins = skinsDe(miCuenta.yo.skins); else try { skins = skinsDe(JSON.parse(localStorage.getItem('imperios-skins') || 'null')); } catch { skins = null; }
      if (civCerrada(civElegida)) civElegida = Object.keys(CIVS)[0];
      // Recién entra: si venía por una invitación, sigue a la sala. Al salir, se vuelve al principio.
      if (!!miCuenta.yo !== entrado) { entrado = !!miCuenta.yo; if (!entrado) { menu = 'casa'; lobby.sala = null; lobby.vuelta = null; ventanaSala = null; } else if (enInicio && (salaInvitada || menu === 'salas')) { menu = 'salas'; h.salas('abrir'); } }
      if (enInicio && !enAssets) { pintarCapa(); }
    },
    // Aviso de conexión: quién se cortó o que se está volviendo a entrar. Sin texto se va. salir: ofrece dejar la partida.
    // hasta: cuándo se deja de esperar a quien se cortó, o con cierra, cuándo se cierra la partida. Se ve la cuenta regresiva.
    conexion(texto, salir = false, hasta = 0, cierra = false) {
      let el = $('conexion');
      if (!texto) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement('div'); el.id = 'conexion'; el.setAttribute('role', 'status'); raiz.append(el); }
      el.innerHTML = `<i class="ruedita"></i><span>${texto}${hasta ? ` <span data-hasta="${hasta}"${cierra ? ' data-cierra="si"' : ''}></span>` : ''}</span>${salir ? '<button data-a="cortarespera">Salir de la partida</button>' : ''}`;
    },
    // Polvo ganado al terminar.
    premio(n) {
      const el = document.createElement('div');
      el.id = 'premiohex'; el.setAttribute('role', 'status'); el.innerHTML = `<b>+${polvo(n)}</b> de polvo de hextorium`;
      document.body.append(el); setTimeout(() => el.remove(), 6500);
    },
    // Datos del servidor de salas: lista de salas abiertas o la sala en la que se está.
    sala(datos) {
      const pedian = lobby.sala && lobby.sala.piden ? lobby.sala.piden.length : 0, antes = lobby.sala;
      lobby = { ...lobby, ...datos };
      const s = lobby.sala, nueva = !!s && !!s.propuesta && (!antes || !antes.propuesta || antes.propuesta.id !== s.propuesta.id);
      if (s && s.listos) {
        venceListos = Date.now() + s.listos.falta;
        if (!antes || !antes.listos || antes.listos.id !== s.listos.id) { avisoSala = ''; if (enInicio && !soyAnfitrion()) { sonido.aviso(); if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate([70, 90, 70]); } }
      }
      if (!s || (antes && antes.codigo !== s.codigo)) borrador = null;
      if (s && !antes && convidado) { if (soyAnfitrion() && Date.now() - convidado.cuando < 20000) h.salas('invitar', { usuario: convidado.usuario }); convidado = null; }
      // Dejaron de valer para todos: la sala vuelve a necesitar las de ahora.
      if (s && antes && antes.impone && !s.impone && soyAnfitrion()) h.salas('skins', { skins: misSkins() });
      if (nueva) { avisoSala = ''; if (enInicio && !soyAnfitrion()) sonido.aviso(); }
      if (lobby.sala) { olvidarInvitacion(); const saca = ventanaSala && ventanaSala.startsWith('quitar:') && lobby.sala.jugadores.some(j => `quitar:${j.asiento}` === ventanaSala); if (!(['sumar', 'nombre'].includes(ventanaSala) || saca) || !soyAnfitrion()) ventanaSala = null; }
      const llega = enInicio && lobby.sala && (lobby.sala.piden || []).length > pedian;
      if (llega) sonido.aviso();
      if (enInicio && !enAssets && menu === 'salas') {
        // Durante la ola la lista no se ve: se redibuja una sola vez, al final.
        if (!s && raiz.classList.contains('llegando')) { listaPendiente = true; return; }
        if (!s && jugar.refrescar()) return;
        pintarCapa();
        // En el celular el pedido queda más abajo que la portada: se lo trae a la vista.
        const pedidos = llega && $('capa').querySelector('.pedidos'); if (pedidos) pedidos.scrollIntoView({ block: 'center' });
      }
    },
    // Cómo terminó el cambio que propuso el anfitrión.
    salaCambio({ si, texto }) {
      if (!lobby.sala) return;
      if (si) borrador = null; else soltarBorrador();
      this.salaAviso(texto + (!si && conAlguien() ? ' Si querés jugar con otras condiciones, podés salir y crear otra sala.' : ''), si);
    },
    get invitacion() { return salaInvitada; },
    ocupado() { vestibulo.ocupado(); },
    irASalas() { menu = 'salas'; pintarCapa(); h.salas('abrir'); },
    salaAviso(texto, bien = false) {
      avisoSala = texto; avisoBien = bien; if (!enInicio) return;
      pintarCapa(); const dice = $('capa').querySelector('.avisosala'); if (texto && dice) dice.scrollIntoView({ block: 'center' });
    },
    // Empieza una partida de sala: se sale del menú.
    enJuego() {
      enInicio = false; comercio = null; contra = null; contraMandada = null; manoPrevia = {}; detalle = null; descarte = null; e = null; ctx = null;
      // Al empezar se suelta la sala: queda anotado si las skins son las mismas para todos.
      enSala = menu === 'salas' && lobby.sala ? { impone: !!lobby.sala.impone } : null; borrador = null;
      lobby.sala = null; skinTab = null; ventanaSala = null; lobby.vuelta = null; vestibulo.cerrar();
      sorteoPend = true; sorteoVisto.clear(); turnoSorteo++;
      sonido.muestra(null);
      dejarIsla();
      $('capa').dataset.obra = '';
      $('capa').innerHTML = '<div class="caja"><h2>Repartiendo el mapa...</h2></div>';
      $('capa').className = 'visible';
      raiz.classList.remove('en-inicio');
    },
    // Cuenta 3, 2, 1 sobre el mapa recién armado. Mientras, el sorteo espera tapado; si el mapa todavía se está formando, espera a que termine.
    async contar() {
      const mia = ++cuentaInicio;
      let el = $('cuentainicio'); if (el) el.remove();
      el = document.createElement('div'); el.id = 'cuentainicio'; el.setAttribute('role', 'status'); el.innerHTML = '<p>La partida empieza en</p><b></b>';
      raiz.append(el); raiz.classList.add('contando');
      const tapa = si => { for (const id of ['sorteo', 'capa']) { const x = $(id); if (x) x.inert = si; } };
      tapa(true);
      for (const n of [3, 2, 1]) {
        const b = document.createElement('b'); b.textContent = n; el.lastElementChild.replaceWith(b);
        sonido.tic(n === 1);
        await new Promise(ok => setTimeout(ok, 1000));
        if (mia !== cuentaInicio || enInicio) { if (mia === cuentaInicio) { el.remove(); raiz.classList.remove('contando'); tapa(false); } return; }
      }
      el.style.visibility = 'hidden';
      if (formado) await Promise.race([formado, new Promise(ok => setTimeout(ok, 4000))]);
      if (mia !== cuentaInicio) return;
      el.remove(); raiz.classList.remove('contando'); tapa(false);
    },
    // El mapa se está formando: la cuenta se corre para dejarlo ver.
    // listo: cuando el mapa ya se puede dibujar. Hasta entonces queda la foto de la isla.
    formando(promesa, listo = null) { Promise.resolve(listo).then(() => requestAnimationFrame(() => requestAnimationFrame(() => soltarIsla()))); formado = promesa; raiz.classList.toggle('formando', !!promesa); },
    // Los skins elegidos para los bots (null sin /admin).
    skinsBots: misSkinsBots,
    avisar: () => vestibulo.avisar(),
    nota: texto => vestibulo.decir(texto),
    dejarDeMirar,
    mirando(nombre) {
      miro = nombre; raiz.classList.toggle('mirando', !!nombre);
      let el = $('mirando'); if (!nombre) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement('div'); el.id = 'mirando'; raiz.append(el); }
      el.innerHTML = `<p role="status"><span>Estás mirando la partida de</span> <b>${nombre}</b></p><div class="reacciona" role="group" aria-label="Reaccionar">${Object.keys(CARITAS).map(k => `<button data-a="reaccionar" data-v="${k}" title="${CARITAS[k]}">${caraDe({ skins: misSkins() }, k)}</button>`).join('')}</div><button data-a="dejarver">Dejar de mirar</button>`;
    },
    mirones(lista, manda = false) {
      mirones = lista; mandoSala = manda;
      const b = gradas.firstElementChild; b.hidden = !lista.length; b.innerHTML = `${OJO}<b>${lista.length}</b>`; b.title = `${lista.length === 1 ? 'Está mirando' : 'Están mirando'}: ${lista.map(x => x.nombre).join(', ')}`; b.setAttribute('aria-label', b.title);
      if (info && e && !enInicio) pintarCapa();
    },
    // La carita de alguien que mira, unos segundos y con su nombre.
    reaccion(m) {
      if (enInicio) return;
      const q = gradas.lastElementChild, x = document.createElement('p');
      x.innerHTML = `${caraDe({ skins: m.skin ? { [m.cara]: m.skin } : null }, m.cara)}<b>${m.nombre}</b>${OJO}`;
      q.append(x); while (q.children.length > 3) q.firstElementChild.remove();
      if (!miro) sonido.clic();
      setTimeout(() => x.remove(), 5000);
    },
    // Acaba de dejar una partida con otros: se ofrece volver sin tapar la pantalla.
    dejo: () => vestibulo.dejo(),
    pintar(estado, contexto) {
      e = estado; ctx = contexto; YO = contexto.yo;
      if (!e.jugadores[YO] || enInicio) { pintarCapa(); return; }
      if (sorteoPend && e.sorteo) {
        const s = e.sorteo;
        if (e.fase === 'sorteo') pintarSorteo();
        else {
          // Ya tiraron todos: se marca quién empieza y el cartel se va solo.
          sorteoPend = false;
          if (e.fase === 'preparacion' && e.prep.idx === 0 && s.gana !== null) {
            pintarSorteo();
            const turno = ++turnoSorteo;
            setTimeout(() => { if (turno === turnoSorteo) $('sorteo').className = ''; }, 2600);
          } else $('sorteo').className = '';
        }
      }
      if (!ctx.puede.comercio) { comercio = null; elegirRecurso = null; }
      // Sin propuesta pendiente, la próxima vuelve a abrirse entera.
      if (!ofertaParaMi()) ofertaMin = false;
      if (contra && (!ofertaParaMi() || e.oferta.n !== contra.n)) contra = null;
      if (contra) for (const r of RES) contra.da[r] = Math.min(contra.da[r], e.jugadores[YO].res[r]);
      // Si la oferta terminó y tu contraoferta no se cerró, se avisa.
      const oc = e.oferta;
      if (contraMandada && (!oc || oc.n !== contraMandada.n)) {
        const u = e.ultimoCambio, mia = contraMandada;
        contraMandada = null;
        if (!(u && u.n > mia.cambio && u.con === YO) && e.fase !== 'fin') this.cartel(`<span class="pj" style="--c:${colorDe(e.jugadores[mia.de])}">${nombreDe(e.jugadores[mia.de])}</span> no tomó tu contraoferta`, 3000);
      }
      if (oc && oc.contra && oc.contra[YO]) contraMandada = { n: oc.n, de: oc.de, cambio: e.ultimoCambio ? e.ultimoCambio.n : 0 };
      if (e.actual !== YO || e.fase === 'fin') construir = false;
      if (e.fase === 'fin') { info = null; bonoModal = null; }
      if (!ctx.puede.terminar) confirmar = null;
      // Si cambió la mano, lo ofrecido no puede pasar de lo que hay.
      if (comercio) for (const r of RES) comercio.da[r] = Math.min(comercio.da[r], e.jugadores[YO].res[r]);
      if (!ctx.elegirVictima && !saqueo) victimaSel = null;
      if (!ctx.descartar) descarte = null;
      else if (!descarte) descarte = ceroSel();
      // Me pueden saquear mientras elijo: lo marcado no pasa de lo que queda.
      else for (const r of RES) descarte[r] = Math.min(descarte[r], e.jugadores[YO].res[r]);
      verGestos();
      avisarColocar();
      pintarJugadores();
      pintarLateral();
      pintarMemo();
      pintarPanel();
      pintarCapa();
    },
    // Abre el detalle de una casilla o de un jugador ({ clase, id }), o lo cierra con null.
    detalle(sel) {
      detalle = sel;
      // Al abrir la ficha de un imperio suena su canción; al cerrarla o pasar a otra cosa, se corta.
      const civ = sel && sel.clase === 'jugador' && e && !enInicio ? e.jugadores[sel.id].civ : null;
      if (civ !== cancionDe) { cancionDe = civ; sonido.muestra(civ, true); }
      if (e && !enInicio) { pintarJugadores(); pintarLateral(); pintarMemo(); }
    },
    // Cuánto falta para que terminen de verse las escenas de esta pantalla: los bots esperan eso.
    faltaEscena: () => momentos.falta(),
    enCola: () => momentos.enCola(),
    // Al arrancar otra partida no queda nada de la anterior.
    // Se entró a una partida empezada: los logros que ya tenía no son nuevos.
    darPorVisto() { repisaSabida = true; },
    limpiar() { momentos.limpiar(); colaLogros.length = 0; turnoLogro++; $('logro').className = ''; $('logro').innerHTML = ''; $('avisos').innerHTML = ''; $('centro').innerHTML = ''; recMenu = null; desdeRobo = null; jugAbierta = null; },
    // La pantalla de una partida para el tutorial, con el estado que le pasen. ve: qué se muestra abierto. Sin estado, se saca. Es solo para mirar.
    gira(estado, ve = {}) {
      if (!estado && !gira) return;
      if (!gira) costosAntes = costos;
      gira = estado ? ve : null;
      gestosAbierto = !!(gira && ve.gestos); utiles = !!(gira && ve.utiles); costos = gira ? !!ve.costos : costosAntes;
      for (const x of raiz.children) if (x.id !== 'guia') x.inert = !!gira;
      raiz.classList.toggle('en-gira', !!gira); raiz.classList.toggle('en-inicio', !gira); raiz.classList.toggle('en-guia', enGuia && !gira);
      if (gira) { demo = estado; as.disp = disp; pintarDemo(); } else { $('centro').innerHTML = ''; quitarDemo(); }
    },
    // Robo: todos ven quién a quién. Qué carta es, solo quien roba y quien la pierde.
    // practica: el estado del tutorial, donde quien mira es siempre el primero.
    robo(r, practica = null) {
      const est = practica || (enInicio ? null : e), yo = practica ? 0 : YO;
      if (!est || est.fase === 'fin') return;
      const L = est.jugadores[r.ladron], V = est.jugadores[r.victima], parte = p => ({ nombre: p.id === yo ? 'Vos' : p.nombre, color: colorDe(p), cara: cara(p, 'cara') });
      const mio = r.ladron === yo, sufro = r.victima === yo, que = RES_INFO[r.recurso] && RES_INFO[r.recurso].nombre, res = `<b class="oro">1 ${(que || '').toLowerCase()}</b>`;
      momentos.robo({
        color: RES_INFO[r.recurso] && RES_INFO[r.recurso].color,
        victima: parte(V), ladron: parte(L), desde: mio ? desdeRobo : null, medio: !!practica,
        frente: mio || sufro ? `${arteRes(r.recurso)}<strong>${que}</strong>` : null,
        leyenda: mio ? `Le robaste ${res} a ${V.nombre}` : sufro ? `${L.nombre} te robó ${res}` : `${L.nombre} le robó un recurso a ${V.nombre}`,
        alEmpezar: () => sonido.saqueo(mio || sufro),
      });
      if (mio) desdeRobo = null;
    },
    cartel: ponerCartel,
    // Un cambio hecho: los recursos viajan entre los dos jugadores, o los trae el barco del banco.
    trato(c) {
      const a = e.jugadores[c.de], b = c.con === null ? null : e.jugadores[c.con];
      const fila = lote => RES.filter(r => lote[r] > 0).map(r => `<span class="lote">${icono(r)}<b>×${lote[r]}</b></span>`).join('');
      // Con el banco: si quien cambia tiene un puerto que le sirve para lo que entrega, el trato es por el puerto.
      const ps = b ? null : puertosDe(e, a.id);
      const porPuerto = !!ps && (ps.has('general') || RES.some(r => c.da[r] > 0 && ps.has(r)));
      this.cartel(`<span class="pj" style="--c:${colorDe(a)}">${nombreDe(a)}</span>
        <div class="via"><div class="ida">${fila(c.da)}<i class="fl da">⟶</i></div><div class="vuelta"><i class="fl recibe">⟵</i>${fila(c.recibe)}</div></div>
        ${b ? `<span class="pj" style="--c:${colorDe(b)}">${nombreDe(b)}</span>` : `<span class="pj banco">${BARCO}${porPuerto ? 'Puerto' : 'Banco'}</span>`}`, 4200, 'trato');
    },
    // Un rival ofrece un cambio y no tenés lo que pide.
    ofertaAjena(o) {
      if (enInicio || !e || e.fase === 'fin') return;
      const p = e.jugadores[o.de];
      this.cartel(`<span class="nopuedo"><span><span class="pj" style="--c:${colorDe(p)}">${nombreDe(p)}</span> ofrece ${loteHtml(o.da)} por ${loteHtml(o.recibe)}</span><small>No tenés para aceptar</small></span>`, 5000);
    },
    // Un logro de cuenta conseguido en plena partida: el propio, en grande; el de otro, un cartel.
    logroMio(ids) {
      const l = ids.map(logroDe).filter(Boolean); if (enInicio || !e || !l.length) return;
      this.cartel(logroPropio(l), 6500, 'logrado'); SUENAN.golpe(l.some(x => x.secreto) ? 's' : Math.max(...l.map(x => x.dif)));
    },
    logroAjeno(pid, ids) {
      const p = e.jugadores[pid], l = ids.map(logroDe).filter(Boolean); if (enInicio || !p || !l.length) return;
      this.cartel(logroEnMesa(l, `<span class="pj" style="--c:${colorDe(p)}">${quienEs(p)}</span>`), 4600, 'compra');
    },
    // Un rival compró un tesoro: se avisa quién y cuántos guarda, sin decir qué salió.
    compra(pid) {
      if (enInicio || !e || e.fase === 'fin') return;
      const p = e.jugadores[pid], n = p.cartas.length;
      this.cartel(`<span class="cofrecito">${arteTes('cofre', p)}</span><span><span class="pj" style="--c:${colorDe(p)}">${quienEs(p)}</span> compró un <b class="oro">tesoro</b>${n > 1 ? `<small>Tiene ${n} guardados</small>` : ''}</span>`, 4200, 'compra');
      const t = document.querySelector(`#jugadores .jug[data-v="${pid}"]`);
      if (t) { t.classList.add('compro'); setTimeout(() => t.classList.remove('compro'), 1800); }
    },
    // Descarte por un 7: cartel para todos y las cartas que salen volando de la tarjeta del jugador.
    descarte(p, sel, orden = 0) {
      if (enInicio || !e) return;
      const n = sumaDe(sel);
      setTimeout(() => {
        if (enInicio || !e) return;
        sonido.descarte();
        this.cartel(`<span class="pj" style="--c:${colorDe(p)}">${nombreDe(p)}</span> ${p.id === YO ? 'perdés' : 'pierde'} la mitad por el 7: <b class="pierde">−${n}</b> ${loteHtml(sel)}`, 4200, 'rojo descarte');
        const tarjeta = document.querySelector(`#jugadores .jug[data-v="${p.id}"]`);
        if (!tarjeta) return;
        const rc = tarjeta.getBoundingClientRect();
        const capa = $('vuelos');
        const x0 = rc.right - 30, y0 = rc.top + rc.height / 2;
        const cx = innerWidth / 2, cy = innerHeight * 0.42;
        tarjeta.classList.add('pierde');
        setTimeout(() => tarjeta.classList.remove('pierde'), 1600);
        let i = 0;
        // Cada carta descartada sale de la tarjeta, se agranda para que se vea y se pierde hacia el centro.
        for (const r of RES) for (let k = 0; k < Math.min(sel[r] || 0, 5); k++) {
          const img = document.createElement('img');
          img.className = 'vuelo descartada';
          img.src = `/iconos/${r}.png`;
          img.style.left = x0 + 'px';
          img.style.top = y0 + 'px';
          capa.appendChild(img);
          const dx = cx - x0 + (Math.random() - 0.5) * 240, dy = cy - y0 + (Math.random() - 0.5) * 160;
          const anim = img.animate([
            { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0 },
            { transform: 'translate(calc(-50% + 46px), -50%) scale(1.3)', opacity: 1, offset: 0.2 },
            { transform: `translate(calc(-50% + ${dx * 0.6}px), calc(-50% + ${dy * 0.6 - 30}px)) scale(1.25) rotate(${k % 2 ? 25 : -25}deg)`, opacity: 1, offset: 0.65 },
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 60}px)) scale(0.5) rotate(${k % 2 ? 70 : -70}deg)`, opacity: 0 },
          ], { duration: 1500, delay: i * 120, easing: 'ease-in', fill: 'both' });
          anim.onfinish = () => img.remove();
          setTimeout(() => img.remove(), 5000);
          i++;
        }
        const chip = document.createElement('div');
        chip.className = 'ganancia menos';
        chip.style.setProperty('--c', '#e0483a');
        junto(chip, rc);
        chip.style.animationDelay = '0.1s';
        chip.innerHTML = `<span>−${n} ${GL.mano}</span>`;
        capa.appendChild(chip);
        setTimeout(() => chip.classList.add('sale'), 3300);
        setTimeout(() => chip.remove(), 3700);
      }, orden * 700);
    },
    // Tesoro usado: la figura aparece en grande para todos, con quién lo usó y qué hizo.
    cartaJugada(j) {
      if (enInicio || !e || e.fase === 'fin') return;
      const p = e.jugadores[j.pid], tarjeta = document.querySelector(`#jugadores .jug[data-v="${j.pid}"]`);
      let efecto = '';
      if (j.tipo === 'explorador') efecto = 'mueve la amenaza';
      else if (j.tipo === 'carreteras') efecto = '2 caminos sin costo';
      else if (j.tipo === 'invento') efecto = `toma de la reserva ${loteHtml(j.lote)}`;
      else if (j.tipo === 'monopolio') efecto = `todos le entregan ${icono(j.recurso)} <b>×${j.total}</b>`;
      momentos.jugada({
        frente: figuraViva(j.tipo, p), figura: true, alMostrar: el => encender(el, colorDe(p)), color: colorDe(p), mia: p.id === YO,
        desde: tarjeta && tarjeta.getBoundingClientRect(),
        leyenda: `<span class="pj" style="--c:${colorDe(p)}">${nombreDe(p)}</span> ${p.id === YO ? 'usás' : 'usa'} <b class="oro">${CARTAS[j.tipo].nombre}</b>${efecto ? ': ' + efecto : ''}`,
      });
      if (j.tipo !== 'monopolio') return;
      // Monopolio: de cada rival sale una carta hacia quien la jugó, con lo que pierde cada uno.
      const victimas = Object.keys(j.quitas).map(Number);
      const despues = momentos.enCola() - 500;
      victimas.forEach((v, i) => setTimeout(() => {
        if (!enInicio && e) this.cartaViaja(v, j.pid, `−${j.quitas[v]}`, i === victimas.length - 1 ? `+${j.total}` : null);
      }, despues + i * 450));
    },
    cartaViaja(victima, ladron, menos = '−1', mas = '+1') {
      if (enInicio || !e) return;
      const de = document.querySelector(`#jugadores .jug[data-v="${victima}"]`), a = document.querySelector(`#jugadores .jug[data-v="${ladron}"]`);
      if (!de || !a) return;
      const r0 = de.getBoundingClientRect(), r1 = a.getBoundingClientRect();
      const capa = $('vuelos');
      const x0 = r0.right - 30, y0 = r0.top + r0.height / 2, x1 = r1.right - 30, y1 = r1.top + r1.height / 2;
      const carta = document.createElement('div');
      carta.className = 'cartarobada';
      carta.style.left = x0 + 'px';
      carta.style.top = y0 + 'px';
      capa.appendChild(carta);
      // Sale hacia la derecha, hace un arco y cae sobre la tarjeta del ladrón.
      const arco = 150 + Math.abs(y1 - y0) * 0.25;
      const anim = carta.animate([
        { transform: 'translate(-50%, -50%) scale(0.4) rotate(0deg)', opacity: 0 },
        { transform: 'translate(calc(-50% + 40px), -50%) scale(1.25) rotate(-8deg)', opacity: 1, offset: 0.18 },
        { transform: `translate(calc(-50% + ${arco}px), calc(-50% + ${(y1 - y0) / 2}px)) scale(1.5) rotate(200deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${x1 - x0 + 40}px), calc(-50% + ${y1 - y0}px)) scale(1.2) rotate(352deg)`, opacity: 1, offset: 0.88 },
        { transform: `translate(calc(-50% + ${x1 - x0}px), calc(-50% + ${y1 - y0}px)) scale(0.4) rotate(360deg)`, opacity: 0 },
      ], { duration: 1700, easing: 'ease-in-out', fill: 'both' });
      anim.onfinish = () => carta.remove();
      setTimeout(() => carta.remove(), 4000);
      const chip = (rc, texto, clase, espera) => {
        const el = document.createElement('div');
        el.className = 'ganancia ' + clase;
        el.style.setProperty('--c', clase === 'menos' ? '#e0483a' : '#7fd37a');
        junto(el, rc);
        el.style.animationDelay = espera + 's';
        el.innerHTML = `<span>${texto} ${GL.mano}</span>`;
        capa.appendChild(el);
        setTimeout(() => el.classList.add('sale'), 2900);
        setTimeout(() => el.remove(), 3300);
      };
      chip(r0, menos, 'menos', 0.1);
      if (mas) chip(r1, mas, '', 1.4);
    },
    // Aviso grande de que te toca jugar.
    tuTurno() {
      if (enInicio || !e) return;
      const el = $('turno');
      const yo = e.jugadores[YO];
      el.innerHTML = `<div style="--c:${colorDe(yo)}"><img src="/facciones/fondo/${yo.civ}.webp" alt=""><p><em>${CIVS[yo.civ].nombre}</em><b>Tu turno</b><span>Tirá los dados</span></p></div>`;
      el.className = '';
      void el.offsetWidth;
      el.className = 'visible';
      const turno = ++turnoAviso;
      setTimeout(() => { if (turno === turnoAviso) el.className = ''; }, 2100);
    },
    // Cosecha de una tirada: los recursos vuelan desde el mapa hasta la tarjeta de cada jugador
    // que cosechó, y al lado queda un rato el detalle de lo que sumó.
    // mesa: la partida de muestra, cuando se ve desde Assets. antes: los íconos salen del centro, como con las cartas.
    cosecha(ganancias, mesa = null, antes = false) {
      if (!mesa && (enInicio || !e)) return;
      if (!mesa) cosechar(ganancias);
      const capa = $('vuelos');
      const cx = innerWidth / 2, cy = innerHeight * 0.42;
      (mesa || e).jugadores.forEach(p => {
        const lote = ganancias[p.id];
        const tarjeta = document.querySelector(`#jugadores .jug[data-v="${p.id}"]`);
        if (!lote || !sumaDe(lote) || !tarjeta) return;
        const rc = tarjeta.getBoundingClientRect();
        let i = 0;
        if (antes) for (const r of RES) for (let k = 0; k < Math.min(lote[r], 4); k++) {
          const img = document.createElement('img');
          img.className = 'vuelo';
          img.src = `/iconos/${r}.png`;
          const x0 = cx + (Math.random() - 0.5) * 220, y0 = cy + (Math.random() - 0.5) * 150;
          img.style.left = x0 + 'px';
          img.style.top = y0 + 'px';
          capa.appendChild(img);
          const dx = rc.left + 30 - x0, dy = rc.top + rc.height / 2 - y0;
          const anim = img.animate([
            { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 0 },
            { transform: 'translate(-50%, -50%) scale(1.5)', opacity: 1, offset: 0.25 },
            { transform: `translate(calc(-50% + ${dx * 0.55}px), calc(-50% + ${dy * 0.55 - 40}px)) scale(1.1)`, opacity: 1, offset: 0.65 },
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.5)`, opacity: 0.2 },
          ], { duration: 1150, delay: i * 110, easing: 'ease-in-out', fill: 'both' });
          anim.onfinish = () => img.remove();
          setTimeout(() => img.remove(), 4000);
          i++;
        }
        // En la muestra de Assets, en celular, las tarjetas no se ven: no hay dónde poner el detalle.
        if (mesa && !rc.width) return;
        const chip = document.createElement('div');
        chip.className = 'ganancia';
        chip.style.setProperty('--c', colorDe(p));
        junto(chip, rc);
        chip.innerHTML = RES.filter(r => lote[r] > 0).map(r => `<span>+${lote[r] > 1 ? lote[r] : ''}${icono(r)}</span>`).join('');
        capa.appendChild(chip);
        setTimeout(() => chip.classList.add('sale'), 2900);
        setTimeout(() => chip.remove(), 3300);
      });
    },
    // El nombre de un jugador, como sale en su tarjeta.
    quien: p => quienEs(p),
    esAmigo: usuario => vestibulo.esAmigo(usuario), traerAmigos: () => vestibulo.traerAmigos(),
    // Logro conseguido: cartel grande en el centro, para todos. Si era de quien mira, antes se ve su lámina quemarse.
    // p en null: nadie lo tiene ahora. demora: lo que tarda en verse la ruta marcada en el mapa. muestra: la partida de ejemplo, cuando se ve desde Assets.
    logro(clave, p, antes = null, demora = 0, muestra = null) {
      const mio = antes && antes.id === YO && (!p || p.id !== YO);
      if ((enInicio && !muestra) || (!p && !mio)) return;
      const FIN = 4200, QUEMA = 4000, inicio = performance.now() + momentos.enCola() + demora;
      colaLogros.push([clave, p, antes, mio, inicio]);
      momentos.esperar(momentos.enCola() + demora + (mio ? QUEMA : 0) + (p ? FIN : 0));
      if (colaLogros.length > 1) return;
      const el = $('logro');
      const luego = (ms, fn) => { const turno = ++turnoLogro; setTimeout(() => { if (turno === turnoLogro) fn(); }, ms); };
      const siguiente = () => { el.className = ''; el.innerHTML = ''; colaLogros.shift(); if (colaLogros.length) mostrar(); };
      const cartel = (k, quien, previo) => {
        el.innerHTML = tarjetaLogro(muestra || e, k, quien, previo);
        el.className = 'visible';
        sonido.logro();
        luego(FIN, siguiente);
      };
      const mostrar = () => {
        const [k, quien, previo, quema, desde] = colaLogros[0];
        luego(Math.max(0, desde - performance.now()), () => {
          if (!quema) return cartel(k, quien, previo);
          perder(el, k, previo.civ, quien, muestra || e);
          luego(QUEMA, () => (quien ? cartel(k, quien, previo) : siguiente()));
        });
      };
      mostrar();
    },
    entibiar,
    // El panel de Assets se achica para dejar ver el mapa, y vuelve cuando la muestra termina.
    // Abre Assets directo en la comparación de colores. Solo se usa en desarrollo, para mirarla desde otros equipos de la red.
    comparar() { enAssets = true; as.pag = 'claridad'; h.assets(true); abrirClaridad(); pintarCapa(); },
    despejarMuestra(si = true) { if (enAssets && as.min !== si) { as.min = si; pintarCapa(); } },
    // Desde Assets: la lámina de un logro quemándose, sin partida.
    verQuema(k, civ) {
      const el = $('logro'), turno = ++turnoLogro;
      perder(el, k, civ, null);
      setTimeout(() => { if (turno === turnoLogro) { el.className = ''; el.innerHTML = ''; } }, 4000);
    },
    // Secuencia de victoria: franjas de cine, lámina que cae y cartel. Con null se cierra.
    // Devuelve una promesa que se cumple si, ya pasado el golpe, alguien toca para seguir.
    // lema: reemplaza la línea de los puntos (lo usa la prueba de conquista, desde Assets).
    victoria(estado, lema = '') {
      const el = $('victoria');
      raiz.classList.toggle('cine', !!estado);
      if (!estado) { el.className = ''; el.innerHTML = ''; return null; }
      this.limpiar();
      e = estado;
      const g = e.jugadores[e.ganador], j = jugadaFinal(), gane = !lema && g.id === YO;
      el.style.setProperty('--c', colorDe(g));
      el.innerHTML = `<i class="franja"></i><i class="franja abajo"></i><div class="vineta"></div>
        ${j.lamina ? `<div class="cae${j.pieza ? ' alGolpe' : ''}" style="--t:${TRAMOS.cae}s;--d:${TRAMOS.acerca}s">${j.lamina}</div>` : ''}
        <div class="destello"></div>
        <div class="cartelfin">${cara(g, 'cara')}<small>${j.titulo}</small><h1>${gane ? '¡Victoria!' : `¡Ganó ${g.nombre}!`}</h1><p>${lema || `${CIVS[g.civ].nombre} llega a ${puntos(e, g.id)} puntos`}</p></div>
        <span class="seguir">Tocá para seguir</span>`;
      el.className = 'visible';
      return new Promise(ok => { el.onclick = () => { if (el.classList.contains('golpe')) ok(); }; });
    },
    // Al terminar la secuencia se ve el mapa; los puntajes quedan a un toque.
    verVieja() { paseo = comofue = vieja = true; },
    verMapa() { paseo = true; revelar(); },
    victoriaGolpe() { $('victoria').classList.add('golpe'); },
    // Cartel de la tirada: quién tira y cuánto sumó. Los dados los dibuja la escena 3D.
    dados(vals, titulo, color, ms = 2150) {
      const cont = $('tirada');
      cont.innerHTML = `<div class="quien" style="--c:${color}">${titulo}</div><div class="hueco"></div><div class="suma${vals[0] + vals[1] === 7 ? ' siete' : ''}">${vals[0] + vals[1]}</div>`;
      cont.className = 'visible';
      return new Promise(listo => setTimeout(() => {
        cont.className = '';
        listo();
      }, ms));
    },
  };
  return api;
}
