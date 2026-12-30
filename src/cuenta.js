// La cuenta del jugador en este navegador: sesión, pedidos al servidor y las pantallas de entrar, perfil, historial,
// tienda y accesos. La cuenta se crea con un mail, con Google o con Discord, o con un enlace de alta que pasa un administrador.
// Para jugar hay que haber entrado: sin sesión solo se ve la pantalla de acceso. Todo lo demás se abre en una ventana grande sobre el menú.

import { API } from './red.js';
import { CIVS, COLORES, COLOR_DE_CIV } from './juego/consts.js';
import { ventana, polvo } from './ventana.js';
import { icono } from './iconos.js';
import { PREMIOS, OBJETOS, INVITA } from './juego/catalogo.js';
import { hay3d } from './vista/estante.js';
import { FORMAS, forma as formaIsla } from './forma.js';
import { htmlGustos } from './gustos.js';
import { crearTienda, ESTANTES, describir, retratoObjeto, mostrarPolvo, copiarObjeto, pesos, decirCompra } from './tienda.js';
import { repetirEscaparate } from './vista/escaparate.js';
import { skinDe } from './vista/skins.js';
import { RETRATOS } from './vista/retratos.js';
import { figura } from './tesoro.js';
import { TERMINOS } from './juego/terminos.js';
import { VENTA } from './juego/venta.js';
import { EN_APP } from './enapp.js';
import './social.css';
import { htmlLogros, htmlLogro, htmlCambiar, htmlSolapaLogros, htmlListaLogros, ventanaElegir, oculto, decirLogros, juntar, SIN_FILTRO, MUESTRA } from './distintivos.js';
import { partidaBots } from './guardada.js';
import { htmlElegirObsequio, mostrarObsequio, FRASE } from './obsequio.js';
import { NOMBRE_VIA, LOGO_DISCORD, sePuede, ponerGoogle, irADiscord, vuelta } from './ingreso.js';

const LLAVE = 'imperios-cuenta', COLA = 'imperios-resultados';
const leer = (k, si) => { try { return JSON.parse(localStorage.getItem(k)) ?? si; } catch { return si; } };
const guardar = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// Quien llega con el link de un amigo (/?amigo=usuario) lo recuerda 30 días, por si crea la cuenta más tarde.
const LLEGO = 'imperios-invita', trae = (new URLSearchParams(location.search).get('amigo') || '').toLowerCase().match(/^[a-z0-9._-]{3,40}$/)?.[0] || null;
if (trae) { guardar(LLEGO, { usuario: trae, cuando: Date.now() }); const u = new URL(location.href); u.searchParams.delete('amigo'); history.replaceState(null, '', u.pathname + u.search + u.hash); }
// Vuelve de pagar en Mercado Pago. La dirección se limpia: agregan muchos datos detrás.
const PAGO = (new URLSearchParams(location.search).get('compra') || '').match(/^[0-9a-f]{36}$/)?.[0] || null;
if (PAGO) history.replaceState(null, '', location.pathname + location.hash);
const invitaDe = () => { const x = leer(LLEGO, null); return x && Date.now() - x.cuando < 30 * 24 * 3600000 ? x.usuario : null; };
let sesion = leer(LLAVE, null); // { token, yo }
if (!sesion || !sesion.token || !sesion.yo || !CIVS[sesion.yo.civ] || !COLORES[sesion.yo.color]) sesion = null;
if (sesion) sesion.yo = { hexans: 0, sinleg: 0, objetos: [], repetidos: [], apagados: [], skins: null, ...sesion.yo };
let alCambiar = () => {}, alPremio = () => {};
// Datos nuevos de la propia cuenta. Si vienen de una partida, se avisa cuánto se ganó.
function ponerYo(yo, dePartida = false) {
  if (!sesion) return;
  const gano = yo.hexans - sesion.yo.hexans;
  ponerSesion({ ...sesion, yo });
  if (dePartida && gano > 0) alPremio(gano);
}

async function pedir(que, datos = {}) {
  let r, d;
  const con = sesion && sesion.token;
  try {
    r = await fetch(`${API}/api/${que}`, {
      method: 'POST', signal: AbortSignal.timeout(20000), body: JSON.stringify(datos),
      headers: { 'Content-Type': 'application/json', ...(con ? { Authorization: `Bearer ${con}` } : {}) },
    });
    d = await r.json();
  } catch { throw Object.assign(new Error('No se pudo conectar con el servidor. Probá de nuevo.'), { estado: 0 }); }
  if (r.ok) return d;
  // La sesión dejó de valer (venció o se cerró en otro lado).
  if (r.status === 401 && con && sesion && sesion.token === con && que !== 'entrar') ponerSesion(null);
  throw Object.assign(new Error(d.error || 'Algo falló. Probá de nuevo.'), { estado: r.status });
}
function ponerSesion(s) { sesion = s; guardar(LLAVE, s); alCambiar(); }

// Resultados contra bots que todavía no llegaron al servidor: se reintentan la próxima vez.
let mandando = false;
async function mandarCola() {
  if (mandando || !sesion) return;
  mandando = true;
  try {
    for (const x of leer(COLA, [])) {
      if (!sesion) break;
      if (x.de !== sesion.yo.usuario) continue;
      try { ponerYo((await pedir('partida', { clave: x.clave, r: x.r })).yo, true); } catch (e) { if (e.estado !== 400) break; }
      const queda = leer(COLA, []).filter(y => y.clave !== x.clave);
      guardar(COLA, queda.length ? queda : null);
    }
  } finally { mandando = false; }
}

let vestidas = 0;
const festejados = new Set(), avisados = new Set();
export const cuenta = {
  get yo() { return sesion && sesion.yo; },
  get token() { return sesion && sesion.token; },
  // Al abrir el juego se confirma que la sesión siga valiendo. Sin conexión se la da por buena.
  async empezar(aviso, premio) {
    alCambiar = aviso; alPremio = premio;
    if (!sesion) return;
    try { const d = await pedir('yo'); if (sesion) ponerSesion({ ...sesion, yo: d.yo }); mandarCola(); } catch { /* pedir ya la cerró si venció */ }
  },
  // Lo que puede usar: lo suyo que no esté apagado por un administrador.
  tiene: id => !!sesion && sesion.yo.objetos.includes(id) && !cuenta.apagado(id),
  esSuyo: id => !!sesion && sesion.yo.objetos.includes(id),
  apagado: id => !!sesion && (sesion.yo.apagados || []).includes(id),
  // Control de mercado, solo administradores: prende, apaga o retira un objeto, o sin datos trae cuántos lo tienen y los retirados.
  async mercado(datos = {}, que = 'mercado') { const d = await pedir(que, datos); ponerYo(d.yo); return d; },
  // El servidor ya anotó una partida de sala: se trae el saldo nuevo.
  async cobrar() { try { ponerYo((await pedir('yo')).yo, true); } catch { /* se verá al volver a entrar */ } },
  // Los logros que todavía no se festejaron, recién traídos del servidor. Lo ya mostrado en esta visita no vuelve, aunque llegue una respuesta vieja.
  async estrenos() { try { ponerYo((await pedir('yo')).yo); } catch { return []; } return cuenta.porFestejar(); },
  porFestejar: () => (cuenta.yo && cuenta.yo.estrenos || []).filter(l => !festejados.has(cuenta.yo.usuario + l)),
  festejar(l) { for (const x of l) festejados.add(cuenta.yo.usuario + x); pedir('festejados', { logros: l }).catch(() => { /* se vuelven a mostrar la próxima vez */ }); },
  // Algo que pasó fuera del resultado de una partida y vale para un logro: 'tutorial', 'visita' (a quién) o 'mapa' (cuál se vio hasta la última etapa). Se avisa una vez; si falla, vuelve a probar la próxima.
  hecho(que, cual = '') {
    const k = `${cuenta.yo && cuenta.yo.usuario} ${que} ${cual}`; if (!sesion || avisados.has(k)) return;
    avisados.add(k); pedir('hecho', { que, cual }).catch(() => setTimeout(() => avisados.delete(k), 20000));
  },
  // Lo que se lleva puesto queda en la cuenta. Se ve enseguida; el servidor descarta lo que no sea propio.
  async vestir(skins) {
    if (!sesion) return;
    const turno = ++vestidas;
    ponerSesion({ ...sesion, yo: { ...sesion.yo, skins } });
    try { const d = await pedir('vestir', { skins }); if (turno === vestidas) ponerYo(d.yo); } catch { /* queda puesto acá; se vuelve a mandar con el próximo cambio */ }
  },
  // Resultado de una partida contra bots.
  // Con clave, la misma partida no se cuenta dos veces.
  registrar(r, clave = cuenta.clave()) {
    if (!sesion) return;
    guardar(COLA, [...leer(COLA, []), { clave, de: sesion.yo.usuario, r }].slice(-30));
    mandarCola();
  },
  clave: () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''),
};

// ---- Pantallas

const NOMBRE_LOGRO = { ruta: 'Mayor Ruta Comercial', ejercito: 'Mayor Ejército', puerto: 'Mayor Puerto' };
const fecha = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const fechaLarga = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const lista = l => new Intl.ListFormat('es', { type: 'conjunction' }).format(l);
const mesAno = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' });
const PUESTO = ['Ganaste', 'Segundo puesto', 'Tercer puesto', 'Cuarto puesto'];
// La cara con la que se muestra una cuenta: el retrato que lleva puesto o, sin uno, la de su imperio.
const rostro = u => { const r = u.skins ? u.skins.retrato : u.retrato; return r ? `r:${r}` : u.civ; };
const veces = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// En la computadora donde corre el juego en desarrollo se entra como administrador sin clave (ver "local" en el servidor).
const EN_CASA = import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(location.hostname);

const NADIE = 'No encontramos a nadie. Escribí el mail completo, o al menos las 3 primeras letras del usuario, sin espacios.';
const DONDE = { linea: 'En línea', sala: 'En una sala', partida: 'Jugando', ocupado: 'Ocupado', meditando: 'Meditando' };
// Lo que cada uno elige mostrarles a sus amigos.
const PRESENCIAS = [
  ['', 'Disponible', 'Tus amigos ven cuándo estás conectado y cuándo estás jugando.'],
  ['ocupado', 'Ocupado', 'Tus amigos te ven ocupado. Lo que te manden queda en la campana, sin cartel ni sonido.'],
  ['meditando', 'Meditando', 'Tus amigos te ven meditando. Lo que te manden queda en la campana, sin cartel ni sonido. Solo lo tienen los administradores.'],
  ['oculto', 'No conectado', 'Tus amigos te ven como no conectado, y no les llega aviso de tus logros. En una sala, los que están en la mesa te ven igual.'],
];
const hace = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'recién' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : fecha.format(t); };

// puesto(grupo): variante que se lleva puesta. poner(grupo, variante): se la pone. jugarCon(civ): la elige para jugar.
// viajarA(jugador): abre su isla, o la propia con null.
// enMenu(): si se está en el menú, donde se pueden mostrar avisos. sala(): la sala propia, si se la lleva, para invitar gente: { codigo, bots, dentro, invitados } o null.
export function crearPantallasCuenta({ enMenu, sala, pintar, hexa, foto, clic, suena, bloqueada, puesto, poner, jugarCon, sinSala, viajarA, abandonar, verVieja }) {
  // pag: null (cerrada), 'alta' (creando la cuenta), 'perfil', 'historial', 'logros', 'coleccion', 'cofres', 'tienda', 'amigos', 'avisos', 'ajustes' o 'accesos'.
  // detalle: la partida del historial que está abierta.
  let detalle = null, pag = null, forma = 0, error = '', aviso = '', ocupado = false, est = null, hist = null, gente = null, regala = null, quita = null, enlace = null, invitado = null;
  // Otro jugador: null, { usuario, d } con su perfil, o { busca } con el buscador.
  let otro = null;
  // Amigos: { amigos, recibidas, enviadas }. Avisos: la lista, y cuántos faltan ver. terminos: si se están leyendo.
  let amigos = null, avisos = null, sinver = 0, terminos = false;
  // El objeto que un administrador está por regalar: { id, usuario, tiene, no, estante, objeto }.
  let obsequia = null;
  // El pedido de devolución que se está escribiendo: { ref, que } si es de una compra, y codigo cuando ya se mandó.
  let arrepiente = null;
  // Lo que contesta sobre su edad: null hasta que elige. Se guarda junto con los términos.
  let edad = null;
  const faltaAceptar = () => !!cuenta.yo && (cuenta.yo.terminos === false || cuenta.yo.mayor === null);
  // Para el botón de Amigos: cuántos están ahora y cuántas solicitudes esperan respuesta. postales: las fotos de las islas ya sacadas.
  let presentes = { estan: 0, piden: 0 };
  const postales = new Map();
  // Ajustes: la solapa, y qué renglón se está cambiando. sesiones: cuántas hay abiertas.
  let ajuste = 'cara', cambia = null, sesiones = null;
  // La sala: a quién se encontró para sumar a la mesa.
  let hallados = null;
  // Lo que va saliendo mientras se escribe en un buscador: { id, texto, lista } con el campo donde se escribe.
  let sugeridos = null, tardaSugerir = 0;
  // La foto de alguien, en grande: { quien, nombre, propia }.
  let grande = null;
  // Un logro abierto: { id, propia }. eligeLogros: la ventana para elegir los de la isla. todosLogros: la lista completa en el perfil ajeno.
  // entraLogro: el que quiere poner cuando ya hay tres, mientras elige cuál sale. filtroLogros: lo que se busca en la solapa.
  let logro = null, eligeLogros = false, todosLogros = false, guardaLogros = 0, entraLogro = null, filtroLogros = { ...SIN_FILTRO };
  // La partida que dejó y todavía se juega: { codigo, llave, nombre, con }. cursoVisto: ya se le preguntó por esa. dejada: la acaba de dejar, no hace falta preguntarle.
  // directo: la pregunta se abrió desde el cartel del menú, así que al decir que no se vuelve ahí.
  // forzada: se quiso entrar a otra con esa pendiente. rindo: se le pregunta si la abandona del todo.
  let curso = null, cursoVisto = null, dejada = false, forzada = false, rindo = false, directo = false;
  const preguntaCurso = () => !!curso && (forzada || cursoVisto !== curso.llave) && !!cuenta.yo && !faltaAceptar() && (forzada || sinSala());
  const castigo = () => { const n = Math.min(PREMIOS.sala.abandono, cuenta.yo ? cuenta.yo.hexans : 0); return n ? `${n} de polvo de hextorium` : 'el polvo que ibas a ganar'; };
  // Sin sesión: 'entrar', 'crear', 'clave' (la olvidó) o 'enviado'. mandado: { correo, enlace } del último mail.
  let modo = 'entrar', mandado = null;
  // Con qué se puede entrar en este servidor: { correo, google: { id, sello }, discord }. null: todavía no se sabe.
  let opc = null, pidiendo = false, ventas = null;
  function traerOpciones() {
    if (opc || pidiendo) return; pidiendo = true;
    pedir('opciones').then(o => { opc = sePuede() ? o : { ...o, google: null, discord: null }; }, () => { opc = { fallo: true }; }).then(() => { pidiendo = false; pintar(); });
  }
  const conVia = (via, datos) => hacer(async () => {
    try {
      if (cuenta.yo) { ponerYo((await pedir('conectar', { via, ...datos })).yo); pag = 'ajustes'; ajuste = 'acceso'; aviso = `Listo: ya podés entrar con ${NOMBRE_VIA[via]}.`; } else entro(await pedir('via', { via, ...datos, invita: invitaDe() }));
    } catch (e) { opc = null; throw e; }
  });
  // El enlace de alta viene detrás del #, que no viaja al servidor ni queda en sus registros.
  let alta = (location.hash.match(/^#alta=([\w-]{16,64})$/) || [])[1] || null;
  if (alta) { pag = 'alta'; history.replaceState(null, '', location.pathname + location.search); setTimeout(traer); }
  if (vuelta) setTimeout(() => { if (vuelta.codigo) conVia('discord', vuelta); else { error = vuelta.error; if (cuenta.yo) { pag = 'ajustes'; ajuste = 'acceso'; } pintar(); } });

  // Quién lo invitó. Con la sesión abierta el link lleva al perfil de esa persona, para agregarla.
  let anfitrion = null;
  if (trae && cuenta.yo) { guardar(LLEGO, null); if (trae !== cuenta.yo.usuario) setTimeout(() => visitar(trae)); }
  else if (!cuenta.yo && invitaDe()) { if (trae && !vuelta) modo = 'crear'; pedir('invita', { usuario: invitaDe() }).then(j => { if (cuenta.yo) return; anfitrion = j; pintar(); }, () => { /* se entra igual, sin el cartel */ }); }
  // La compra que se acaba de pagar. Se pregunta cada tanto hasta que quede confirmada.
  let compra = null;
  if (PAGO && cuenta.yo) setTimeout(async () => {
    const esta = compra = { estado: 'espera' }; pag = 'tienda'; pintar(); traer();
    for (let i = 0; i < 12 && compra === esta && esta.estado === 'espera'; i++) {
      if (i) await new Promise(r => setTimeout(r, 3000));
      try { const d = await pedir('compra', { ref: PAGO }); Object.assign(esta, d); if (d.estado !== 'espera') { ponerYo(d.yo); if (d.estado === 'pagada' && compra === esta) suena('monumento', 0.5); traer(); } } catch (e) { if (e.estado) { if (compra === esta) compra = null; error = e.message; } }
      pintar();
    }
    if (esta.estado === 'espera') { esta.tarda = true; pintar(); }
  });
  // Para pagar hace falta un mail confirmado. Si no tiene, se lo pide acá mismo y después sigue con la compra.
  let pideMail = null;
  const irAPagar = async v => { const { enlace: a } = await pedir('pagar', { que: v }); location.assign(a); await new Promise(r => setTimeout(r, 4000)); };
  // Al volver de abrir el enlace en otra pestaña se fija solo.
  document.addEventListener('visibilitychange', async () => { if (document.hidden || !pideMail || !pideMail.enviado || ocupado) return; try { const { yo } = await pedir('yo'); if (yo.correo) { ponerYo(yo); limpiar(); pintar(); } } catch { /* queda el botón */ } });
  function htmlMail() {
    if (!pideMail) return '';
    const v = pideMail.que, a = pideMail.enviado, listo = !!cuenta.yo.correo, sin = opc && !opc.correo;
    const [cuerpo, pie] = listo ? [`<p>Tu mail quedó confirmado: <b>${esc(cuenta.yo.correo)}</b>.</p>`, bt('mailhecho', ocupado ? 'Abriendo Mercado Pago' : 'Seguir con la compra', 'avanzar', ocupado ? 'disabled' : '')]
      : a ? [`<p>Mandamos un enlace a <b>${esc(a.correo)}</b>. Abrilo, tocá Confirmar y volvé acá.</p><p class="nota">Si no llega en unos minutos, mirá en el correo no deseado.</p>${a.enlace ? `<p class="nota">Estás en tu computadora y acá no se mandan mails: <a href="${esc(a.enlace)}" target="_blank">abrir el enlace</a>.</p>` : ''}`, `${bt('otromail', 'Usar otro mail', '')}${bt('mailhecho', ocupado ? 'Un momento' : 'Ya lo confirmé', 'avanzar', ocupado ? 'disabled' : '')}`]
      : sin ? ['<p>Para comprar hace falta un mail en tu cuenta, y ahora no podemos mandar el que lo confirma. Probá de nuevo más tarde.</p>', '']
      : [`<p>Mercado Pago lo pide para mandarte el comprobante. También te sirve para recuperar tu cuenta.</p><form id="fmailpago" class="mailpago" data-forma="mailpago">${campo('mpcorreo', 'correo', 'Tu mail', 'type="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="120"')}</form>`, `<button class="avanzar" type="submit" form="fmailpago" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Un momento' : 'Mandarme el enlace'}</button>`];
    return ventana({ id: `mailpago-${listo ? 3 : a ? 2 : 1}`, titulo: listo ? 'Todo listo' : a ? 'Fijate en tu mail' : 'Falta tu mail', clase: 'chica', cerrar: ['cuenta', 'soltar'], cuerpo: `${mensajes()}<p class="nota">Tu compra: ${decirCompra(v)}</p>${cuerpo}`, pie: pie && `<div>${pie}</div>` });
  }
  function htmlCompra() {
    if (!compra) return '';
    const c = compra, pack = c.que && c.que.startsWith('pack:'), e = c.entregado || {}, rep = (e.repetidos || []).length;
    const [titulo, cuerpo, pie] = {
      espera: ['Tu compra', c.tarda ? '<p>Mercado Pago todavía no confirmó el pago. Si pagaste en efectivo puede tardar unos días. Cuando se confirme, lo tuyo llega solo y te avisamos.</p><p>Si no terminaste de pagar, no se cobró nada.</p>' : '<div class="espera"><div class="ruedita"></div></div><p>Estamos confirmando tu pago con Mercado Pago.</p>', ''],
      pagada: ['Gracias por tu compra', `<p><b>${c.que ? decirCompra(c.que) : ''}</b> ya está en tu cuenta.${rep ? ` ${veces(rep, 'objeto que conseguiste mientras pagabas quedó repetido', 'objetos que conseguiste mientras pagabas quedaron repetidos')}: los podés convertir en polvo.` : ''}</p>`, pack ? bt(`jugarcon:${c.que.slice(5)}`, `Jugar con ${CIVS[c.que.slice(5)].nombre}`, 'avanzar') : bt('cofres', 'Ir a abrirlos', 'avanzar')],
      devuelta: ['Tu compra', '<p>Esta compra se devolvió.</p>', ''],
      anulada: ['Tu compra', '<p>El pago no se completó y no se cobró nada. Podés probar de nuevo desde la tienda.</p>', ''],
    }[c.estado] || ['Tu compra', '<p>El pago llegó, pero no pudimos entregarlo solo. Ya quedó anotado para revisarlo.</p>', ''];
    return ventana({ id: `compra-${c.estado}`, titulo, clase: 'chica', cerrar: ['cuenta', 'soltar'], cuerpo, pie: pie && `<div>${pie}</div>` });
  }
  const limpiar = () => { error = ''; aviso = ''; };
  const bt = (v, texto, clase = 'enlace', extra = '') => `<button class="${clase}" data-a="cuenta" data-v="${v}" ${extra}>${texto}</button>`;
  const mensajes = () => (error ? `<p class="avisosala" role="alert">${esc(error)}</p>` : '') + (aviso ? `<p class="avisobien" role="status">${esc(aviso)}</p>` : '');
  const tienda = crearTienda({ yo: () => cuenta.yo, puesto, bt, ocupado: () => ocupado, mensajes, invitar: () => htmlLink(), arrepentir: () => { traerOpciones(); return botonArrepentir(); }, vistos: l => pedir('vistos', { objetos: l }).catch(() => { /* queda como nuevo para la próxima */ }) });
  async function hacer(fn) {
    if (ocupado) return;
    ocupado = true; limpiar(); pintar();
    try { await fn(); } catch (e) { error = e.message; }
    ocupado = false;
    pintar();
  }
  // Deja estos en la isla. Se ve al instante, y si el servidor no los guarda vuelve a como estaba.
  async function lucir(van) {
    const antes = cuenta.yo.distintivos || [], turno = ++guardaLogros; cuenta.yo.distintivos = van; logro = entraLogro = null; limpiar(); pintar();
    try { const { yo } = await pedir('distintivos', { logros: van }); if (turno === guardaLogros) ponerYo(yo); } catch (e) { if (turno === guardaLogros) { cuenta.yo.distintivos = antes; error = e.message; } }
    if (turno === guardaLogros) pintar();
  }
  async function traer() {
    const esta = pag;
    try {
      if (esta === 'perfil') { const [d, a] = await Promise.all([pedir('perfil'), pedir('amigos').catch(() => amigos)]); est = d.est; amigos = a; ponerYo(d.yo); }
      else if (esta === 'tienda') { ponerYo((await pedir('yo')).yo); tienda.ofertas = cuenta.yo.compras ? (await pedir('ofertas')).ofertas : null; }
      else if (esta === 'logros') ponerYo((await pedir('yo')).yo);
      else if (esta === 'historial') hist = await pedir('historial');
      else if (esta === 'amigos') amigos = await pedir('amigos');
      else if (esta === 'avisos') { avisos = (await pedir('avisos', { leer: true, novedades: true, deamigos: true, obsequios: true })).lista; sinver = 0; }
      else if (esta === 'ajustes') { if (ajuste !== 'cuenta') return; sesiones = (await pedir('sesiones')).n; }
      else if (esta === 'accesos') { const [g, v] = await Promise.all([pedir('usuarios'), pedir('ventas').catch(() => null)]); gente = g.usuarios; ventas = v; }
      else if (esta === 'alta' && !invitado) invitado = await pedir('altaver', { alta });
      else return;
    } catch (e) { if (pag === esta) error = e.message; }
    if (pag === esta) pintar();
  }
  function ir(a, solapa) {
    soltarSugeridos();
    tienda.dejar(); if (a === 'coleccion' && cuenta.yo) tienda.entrar(solapa);
    limpiar(); forma++; enlace = null; compra = pideMail = null; otro = logro = entraLogro = null; eligeLogros = todosLogros = false; filtroLogros = { ...SIN_FILTRO }; terminos = false; ajuste = 'cara'; cambia = null; modo = 'entrar'; mandado = null; tienda.soltar();
    pag = cuenta.yo ? a || null : null;
    if (cartelito && ['amigos', 'avisos', 'cofres'].includes(pag)) cartelito.remove();
    pintar(); traer();
  }
  async function visitar(usuario) {
    todosLogros = false; limpiar(); otro = { usuario, d: null, busca: otro && otro.busca }; const este = otro; pintar();
    try { const d = await pedir('ficha', { usuario }); if (otro === este) este.d = d; } catch (e) { if (otro === este) error = e.message; }
    if (otro === este) pintar();
  }
  async function buscar(texto) {
    soltarSugeridos(); limpiar(); otro = { busca: { texto, lista: otro && otro.busca ? otro.busca.lista : null } }; const este = otro; pintar();
    try { const d = await pedir('jugadores', { texto }); if (otro === este) este.busca.lista = d.jugadores; } catch (e) { if (otro === este) error = e.message; }
    if (otro === este) pintar();
  }
  // ---- Avisos. Se miran cada tanto mientras se está en el menú y alguien usa la página; con una sala abierta llegan al instante.
  let ultimoToque = Date.now(), cartelito = null, cierre = 0;
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { ultimoToque = Date.now(); }, { passive: true, capture: true });
  async function traerAvisos() {
    if (!cuenta.yo) return;
    // La de bots que se cerró sola: el servidor deja el aviso, igual que con las de una sala.
    // Solo en el menú: la que está abierta no vence, aunque el celular la haya tenido dormida un rato.
    if (enMenu()) partidaBots.leer(cuenta.yo.usuario);
    const v = partidaBots.vencida(cuenta.yo.usuario);
    if (v) try { await pedir('vencio', { clave: v.clave }); partidaBots.avisada(); } catch { /* se vuelve a probar en la próxima vuelta */ }
    if (!cuenta.yo) return;
    let l, c, g; try { ({ lista: l, curso: c, gente: g } = await pedir('avisos', { novedades: true, deamigos: true, obsequios: true })); } catch { c = curso && !curso.bots ? curso : null; }
    if (!cuenta.yo) return;
    // Sin una partida en sala pendiente, la que haya quedado contra bots en este equipo.
    const b = c || !enMenu() ? null : partidaBots.leer(cuenta.yo.usuario); clearTimeout(cierre); if (b) { const cuando = partidaBots.vence(b); c = { bots: true, llave: b.clave, nombre: 'Tu partida contra bots', con: [], hora: new Date(cuando).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }) }; cierre = setTimeout(() => { if (enMenu()) traerAvisos(); }, Math.max(0, cuando - Date.now()) + 500); }
    const cambio = !!g && JSON.stringify(g) !== JSON.stringify(presentes); if (g) presentes = g;
    if ((pag === 'amigos' || pag === 'perfil') && !ocupado) try { amigos = await pedir('amigos'); if (pag === 'amigos' || pag === 'perfil') pintar(); } catch { /* queda lo que había */ }
    const otroCurso = (c && c.llave) !== (curso && curso.llave); curso = c || null; if (otroCurso) forzada = rindo = false;
    if (!l) { if (otroCurso && enMenu()) pintar(); return; }
    if (curso && dejada) cursoVisto = curso.llave; dejada = false;
    const antes = avisos, nuevos = l.filter(a => !a.visto && antes && !antes.some(b => b.id === a.id)), faltan = l.filter(a => !a.visto).length;
    const igual = antes && JSON.stringify(antes) === JSON.stringify(l) && sinver === faltan;
    avisos = l; sinver = faltan; verObsequios();
    // Al entrar, el cofre del día se muestra aunque no haya llegado recién.
    // Una novedad del juego, también.
    if (!antes) for (const t of ['abandono', 'novedad', 'cofre']) { const a = l.find(x => x.tipo === t && !x.visto); if (a) nuevos.push(a); }
    // Si llegaron varios juntos se muestra uno: lo que pide una respuesta va antes que lo que le pasó a un amigo.
    nuevos.sort((x, y) => DEAMIGOS.includes(x.tipo) - DEAMIGOS.includes(y.tipo));
    if (igual) { if ((otroCurso || cambio) && enMenu()) pintar(); return; }
    if (nuevos.some(a => ['retiro', 'cofre', 'regalo', 'abandono'].includes(a.tipo))) try { ponerYo((await pedir('yo')).yo); } catch { /* se verá al volver a entrar */ }
    if (nuevos.some(a => a.tipo === 'amistad' || a.tipo === 'amigo') && amigos) try { amigos = await pedir('amigos'); } catch { /* queda lo que había */ }
    if (!enMenu()) return;
    // Ocupado: lo que viene de otra persona espera en la campana.
    const sale = nuevos.find(a => a.tipo !== 'obsequio' && (!['ocupado', 'meditando'].includes(cuenta.yo.presencia) || !a.de));
    if (sale && !faltaAceptar()) { mostrarAviso(sale); sonarAviso(sale); }
    pintar();
  }
  // Un objeto regalado se muestra a pantalla completa, de a uno. Si está jugando o mirando otra cosa, espera.
  const mostrados = new Set(); let mostrando = false, reintento;
  async function verObsequios() {
    clearTimeout(reintento);
    const a = cuenta.yo && !mostrando && (avisos || []).findLast(x => x.tipo === 'obsequio' && !x.visto && !mostrados.has(x.id) && OBJETOS[x.objeto]);
    if (!a) return;
    if (!enMenu() || document.hidden || faltaAceptar() || preguntaCurso() || document.querySelector('#cofreabre, #logronuevo, .lienzo3d, #ui.en-guia')) { reintento = setTimeout(verObsequios, 2500); return; }
    mostrando = true; mostrados.add(a.id); if (cartelito) cartelito.remove();
    const de = cuenta.yo.usuario, ver = await mostrarObsequio(a.objeto, suena); mostrando = false;
    if (!cuenta.yo || cuenta.yo.usuario !== de) return;
    a.visto = true; sinver = avisos.filter(x => !x.visto).length;
    await Promise.allSettled([pedir('avisos', { vio: a.id, novedades: true, deamigos: true, obsequios: true }), pedir('yo').then(d => ponerYo(d.yo))]);
    if (!enMenu()) return;
    if (ver) ACCIONES.obsver(a.objeto); else pintar();
    verObsequios();
  }
  const DEAMIGOS = ['logro', 'legendario'];
  const mirarAvisos = () => { if (cuenta.yo && enMenu() && !document.hidden && Date.now() - ultimoToque < 600000) traerAvisos(); };
  setTimeout(mirarAvisos, 1200); setInterval(mirarAvisos, 40000); document.addEventListener('visibilitychange', () => { if (!document.hidden) mirarAvisos(); });
  // El navegador no deja sonar nada hasta el primer toque: si el aviso llega antes, suena con ese toque.
  function sonarAviso(a) {
    const el = cartelito, que = a.tipo === 'abandono' ? 'aviso-malo' : 'aviso';
    if (!navigator.userActivation || navigator.userActivation.hasBeenActive) suena(que);
    else addEventListener('pointerup', () => setTimeout(() => { if (el.isConnected) suena(que); }, 60), { once: true });
  }
  // El aviso recién llegado, abajo de todo por unos segundos.
  function mostrarAviso(a) {
    if (cartelito) cartelito.remove();
    const el = cartelito = document.createElement('div');
    el.id = 'avisito'; el.className = a.tipo; el.setAttribute('role', 'status');
    el.innerHTML = `${caraAviso(a)}<p>${textoAviso(a)}</p>${botonesAviso(a, false) || bt('avisos', 'Ver', 'borde')}${bt('sacaraviso', '×', 'cerrarx', 'aria-label="Cerrar el aviso"')}`;
    document.getElementById('ui').append(el);
    setTimeout(() => el.remove(), 12000);
  }
  const caraAviso = a => (a.cual === 'invita' || a.tipo === 'cofre' || a.tipo === 'regalo' ? `<span class="deaviso retiro">${figura('cofre', 'reino', '#27406b')}</span>` : a.de ? `<span class="deaviso" style="--c:${COLORES[a.de.color].color}">${hexa(rostro(a.de))}</span>` : `<span class="deaviso retiro">${a.objeto && OBJETOS[a.objeto] ? retratoObjeto(a.objeto) : icono(a.tipo === 'novedad' ? 'avisos' : a.tipo === 'abandono' ? 'historial' : 'coleccion')}</span>`);
  // Lo nuevo del juego que se les cuenta a todos. La lista de cuáles se mandaron está en el servidor.
  const NOVEDADES = { dados: '<b>Nuevo:</b> mirá cuántas veces salió cada número en tu partida y si es lo que se espera. En la partida, tocá la tuerca y después <b>Mapa y dados</b>.',
    invita: `<b>Nuevo:</b> invitá amigos con tu link y ganan los dos. Tu amigo recibe <b>${INVITA.llega} cofres extra</b> al crear su cuenta, y vos <b>${INVITA.cofres} cofres</b> cuando termina su primera partida.`,
    detres: '<b>Nuevo:</b> ahora también se juega <b>de a 3</b>, con amigos o contra bots. El mapa y las reglas son los mismos. Se elige al crear la sala.' };
  function textoAviso(a) {
    if (a.tipo === 'novedad') return NOVEDADES[a.cual] || 'Hay novedades en el juego.';
    const de = a.de ? `<b>${esc(a.de.nombre)}</b>` : '';
    if (a.tipo === 'amistad') return `${de} te mandó una solicitud de amistad.`;
    if (a.tipo === 'amigo' && a.invitado) return `${de} creó su cuenta con tu link. Ya son amigos, y cuando termine su primera partida te llegan ${INVITA.cofres} cofres.`;
    if (a.tipo === 'amigo' && a.invito) return `Llegaste con el link de ${de}. Ya son amigos${a.n ? ` y te regalamos <b>${veces(a.n, 'cofre', 'cofres')} extra</b>` : ''}.`;
    if (a.tipo === 'regalo' && a.invitado) return `${de} terminó su primera partida. Por tu invitación te llegaron <b>${veces(a.n, 'cofre', 'cofres')}</b>.`;
    if (a.tipo === 'amigo') return `${de} aceptó tu solicitud. Ya son amigos.`;
    if (a.tipo === 'sala') return `${de} te invitó a su sala, <b>${esc(a.sala)}</b>.`;
    if (a.tipo === 'logro') return `${de} ${decirLogros(a.cuales, cuenta.yo.logros)}.`;
    if (a.tipo === 'legendario') { const l = a.cuales.filter(o => OBJETOS[o]).map(o => `<b>${describir(o).nombre}</b>`), n = a.cuales.length; return `A ${de} ${n > 1 ? `le salieron ${n} objetos legendarios de cofres` : 'le salió un objeto legendario de un cofre'}${l.length ? `: ${juntar(l.length > 4 ? [...l.slice(0, 3), `${l.length - 3} más`] : l)}` : ''}.`; }
    if (a.tipo === 'abandono') {
      // El mismo aviso para todas: qué partida, cómo terminó y qué costó.
      const cual = a.bots ? 'contra bots' : a.sala ? `en <b>${esc(a.sala)}</b>` : 'con otras personas';
      const que = a.quiso ? `Abandonaste tu partida ${cual}.` : a.quieta ? `Tu partida ${cual} se cerró porque nadie jugaba.` : `No volviste a tu partida ${cual} y ${a.cerro ? 'se cerró' : 'terminó sin vos'}.`;
      return `${que} ${a.polvo ? `Perdiste ${polvo(a.polvo)}.` : 'No perdiste polvo.'}`;
    }
    if (a.tipo === 'cofre') return a.n > 1 ? `Tenés <b>${a.n} cofres gratis</b> para abrir.` : 'Llegó tu <b>cofre gratis</b> de la semana.';
    if (a.tipo === 'regalo') return `Te regalaron <b>${veces(a.n, 'cofre', 'cofres')}</b>.`;
    if (a.tipo === 'obsequio') return `<i lang="en">${FRASE}.</i> Te regalaron <b>${OBJETOS[a.objeto] ? describir(a.objeto).nombre : 'un objeto'}</b>.`;
    if (a.tipo === 'compra') return a.devuelta ? `Se devolvió tu compra: <b>${decirCompra(a.que)}</b>. Lo que traía ya no está en tu cuenta.` : `Se confirmó tu compra: <b>${decirCompra(a.que)}</b>. Ya está en tu cuenta.`;
    if (a.tipo === 'arrepentimiento') return `Alguien pidió devolver una compra. Código <b>${esc(a.codigo)}</b>.`;
    if (a.tipo === 'retiro') return `Retiramos <b>${a.objeto && OBJETOS[a.objeto] ? describir(a.objeto).nombre : 'un objeto que tenías'}</b> del juego. Te devolvimos ${polvo(a.polvo)}.`;
    return '';
  }
  function botonesAviso(a, dice = true) {
    if (a.cual === 'invita') return bt('milink', 'Ver mi link', 'borde');
    if (a.cual === 'detres') return '<button class="borde" data-a="crearsala">Crear sala</button>';
    if (a.tipo === 'amistad') return `${bt(`amistad:aceptar:${a.de.usuario}`, 'Aceptar', 'borde')}${bt(`amistad:rechazar:${a.de.usuario}`, 'Rechazar')}`;
    if (a.tipo === 'sala') return a.vale ? `<button class="borde" data-a="entrarsala" data-v="${a.codigo}">Entrar</button>` : dice ? '<small>Ya no se puede entrar.</small>' : '';
    if (a.tipo === 'cofre' || a.tipo === 'regalo') return cuenta.yo.cofres ? bt('cofres', 'Ver cofres', 'borde') : '';
    if (a.tipo === 'obsequio') return OBJETOS[a.objeto] && cuenta.yo.objetos.includes(a.objeto) ? bt(`obsver:${a.objeto}`, 'Verlo', 'borde') : '';
    if (a.tipo === 'compra') return a.devuelta ? '' : a.que.startsWith('cofres') ? (cuenta.yo.cofres ? bt('cofres', 'Ver cofres', 'borde') : '') : bt('coleccion', 'Ver colección', 'borde');
    if (a.tipo === 'arrepentimiento') return bt('accesos', 'Ver pedido', 'borde');
    if (DEAMIGOS.includes(a.tipo)) return bt(`ver:${a.de.usuario}`, 'Ver perfil', dice ? '' : 'borde');
    if (a.tipo === 'retiro' && dice) return bt('leer', 'Por qué');
    return a.tipo === 'amigo' && dice ? bt(`ver:${a.de.usuario}`, 'Ver perfil') : '';
  }

  const entro = d => { guardar(LLEGO, null); anfitrion = null; est = null; hist = null; amigos = avisos = null; sinver = 0; setTimeout(traerAvisos, 300); ponerSesion({ token: d.token, yo: d.yo }); mandarCola(); ir(null); };

  // Los cofres abiertos: los de uno, o los de otra cuenta si mira un administrador.
  function verAbiertos(u = null) {
    limpiar(); tienda.abiertos = null; tienda.abrir('abiertos'); pintar();
    pedir(u ? 'abiertosde' : 'abiertos', u ? { id: u.id } : {}).then(d => { tienda.abiertos = { ...d, id: u && u.id, de: u && esc(u.usuario) }; pintar(); }, e => { error = e.message; pintar(); });
  }

  const ENVIOS = {
    arrepentir: async f => { const d = await pedir('arrepentir', { correo: f.correo, nota: f.nota, compra: arrepiente.ref }); arrepiente = { codigo: d.codigo, correo: f.correo.trim() }; },
    entrar: async f => entro(await pedir('entrar', { usuario: f.usuario, clave: f.clave })),
    // Pide el enlace para crear la cuenta o para elegir otra clave.
    correo: async f => { const d = await pedir('correo', { correo: f.correo, invita: invitaDe() }); mandado = { correo: f.correo.trim(), enlace: d.enlace }; modo = 'enviado'; },
    mailpago: async f => { const d = await pedir('micorreo', { correo: f.correo }); pideMail = { ...pideMail, enviado: { correo: f.correo.trim(), enlace: d.enlace } }; },
    micorreo: async f => { const d = await pedir('micorreo', { correo: f.correo }); mandado = { correo: f.correo.trim(), enlace: d.enlace }; forma++; cambia = null; aviso = `Te mandamos un enlace a ${mandado.correo}. Abrilo para confirmarlo.`; },
    sumar: async () => {
      const { sumado } = await pedir('alta', { alta }); alta = null; invitado = null;
      if (cuenta.yo) ponerYo((await pedir('yo')).yo);
      ir(cuenta.yo ? 'ajustes' : null); ajuste = 'acceso'; aviso = `Listo: ${sumado} quedó confirmado.`;
    },
    alta: async f => {
      if (f.clave !== f.repetida) throw new Error('Las dos claves no son iguales.');
      if (invitado.nueva && edad === null) throw new Error(FALTA_EDAD);
      entro(await pedir('alta', { alta, nombre: f.nombre, clave: f.clave, acepto: f.acepto === 'on', mayor: edad ?? undefined })); alta = null; edad = null;
    },
    buscar: async f => buscar(f.texto),
    // Buscar a alguien para sumarlo a la mesa.
    hallar: async f => { soltarSugeridos(); hallados = { texto: f.texto.trim(), lista: (await pedir('jugadores', { texto: f.texto })).jugadores }; },
    borrar: async f => { await pedir('borrar', { clave: f.clave, confirma: f.confirma }); olvidar(); modo = 'entrar'; aviso = 'Tu cuenta se borró.'; },
    nombre: async f => { const d = await pedir('editar', { nombre: f.nombre }); ponerYo(d.yo); cambia = null; aviso = 'Nombre guardado.'; },
    clave: async f => {
      if (f.nueva !== f.repetida) throw new Error('Las dos claves nuevas no son iguales.');
      const tenia = cuenta.yo.conclave !== false, d = await pedir('clave', { actual: f.actual, nueva: f.nueva }); if (d.yo) ponerYo(d.yo); forma++; cambia = null; aviso = tenia ? 'Clave cambiada. Se cerraron tus otras sesiones.' : 'Listo: ya podés entrar también con tu clave.';
    },
    // Desde Accesos: cofres de regalo para la cuenta elegida.
    cofres: async f => { const d = await pedir('regalarcofres', { id: regala, n: Number(f.n) }); gente = d.usuarios; regala = null; forma++; aviso = `Listo: ${d.usuario} recibió ${veces(d.n, 'cofre', 'cofres')}.`; if (d.usuario === cuenta.yo.usuario) ponerYo((await pedir('yo')).yo); },
    // Desde Accesos: borra la cuenta elegida.
    quitar: async f => { const d = await pedir('quitar', { id: quita, clave: f.clave, confirma: f.confirma }); gente = d.usuarios; ventas = await pedir('ventas').catch(() => ventas); if (enlace && enlace.usuario === d.usuario) enlace = null; quita = null; forma++; aviso = `Listo: la cuenta ${d.usuario} se borró.`; },
    invitar: async f => { const d = await pedir('invitar', { usuario: f.usuario }); gente = d.usuarios; enlace = d; forma++; },
  };
  const olvidar = () => { ponerSesion(null); est = hist = gente = amigos = avisos = null; sinver = 0; presentes = { estan: 0, piden: 0 }; pag = null; terminos = false; edad = null; if (cartelito) cartelito.remove(); };
  const ACCIONES = {
    ir,
    // Amistad: pedir, aceptar, rechazar o quitar, con el usuario detrás.
    amistad: v => { const [que, usuario] = v.split(':'); if (cartelito) cartelito.remove(); return hacer(async () => {
      const d = await pedir('amistad', { usuario, que }); amigos = d; presentes = { estan: d.amigos.filter(x => x.estado).length, piden: d.recibidas.length };
      if (otro && otro.d && otro.usuario === usuario) otro.d.lazo = d.lazo;
      for (const l of [otro && otro.busca && otro.busca.lista, hallados && hallados.lista, sugeridos && sugeridos.lista]) for (const j of l || []) if (j.usuario === usuario) j.lazo = d.lazo;
      if (avisos) avisos = avisos.filter(a => !(a.tipo === 'amistad' && a.de.usuario === usuario));
      sinver = (avisos || []).filter(a => !a.visto).length;
      if (que === 'aceptar') suena('carta');
    }); },
    sacaraviso: () => { if (cartelito) cartelito.remove(); },
    edad: v => { edad = v === 'si'; if (error === FALTA_EDAD) limpiar(); pintar(); },
    leer: () => { terminos = true; pintar(); },
    acepto: () => hacer(async () => { ponerYo((await pedir('terminos', { mayor: edad ?? undefined })).yo); edad = null; const a = (avisos || []).find(x => x.tipo === 'cofre' && !x.visto); if (a && enMenu()) mostrarAviso(a); }),
    ajuste: v => { limpiar(); ajuste = v; cambia = null; mandado = null; pintar(); traer(); },
    cambia: v => { limpiar(); cambia = cambia === v ? null : v; pintar(); const c = document.querySelector('.renglonajuste form input:not([hidden])'); if (cambia && c) c.focus({ preventScroll: true }); },
    cerrarotras: () => hacer(async () => { sesiones = (await pedir('sesiones', { cerrar: true })).n; aviso = 'Listo: quedó abierta solo esta.'; }),
    salir: () => hacer(async () => { try { await pedir('salir'); } catch { /* igual se cierra acá */ } olvidar(); }),
    mas: () => hacer(async () => { const d = await pedir('historial', { antes: hist.lista.at(-1).id }); hist = { lista: [...hist.lista, ...d.lista], mas: d.mas }; }),
    civ: v => hacer(async () => { const d = await pedir('editar', { civ: v, color: COLOR_DE_CIV[v] }); ponerYo(d.yo); if (puesto('retrato')) poner('retrato', null); }),
    vermapa: v => hacer(async () => { const d = await pedir('mapa', { id: +v }); if (pag === 'historial') verVieja(d); }),
    partida: v => { detalle = detalle === +v ? null : +v; pintar(); },
    convertir: v => hacer(async () => { const foto = copiarObjeto(v), d = await pedir('convertir', v ? { objetos: [v] } : { todos: true }); ponerYo(d.yo); suena('magia', 0.45); const suma = d.hechos.reduce((s, x) => s + x.polvo, 0); if (!mostrarPolvo(suma, foto)) aviso = `Listo: sumaste ${suma.toLocaleString('es-AR')} de polvo de hextorium.`; }),
    enlace: v => hacer(async () => { const d = await pedir('enlace', { id: +v }); gente = d.usuarios; enlace = d; }),
    quitar: v => { limpiar(); regala = null; quita = quita === +v ? null : +v; pintar(); const c = document.getElementById('qconfirma'); if (c) c.focus(); },
    regalar: v => { limpiar(); quita = null; regala = regala === +v ? null : +v; pintar(); const n = document.getElementById('rcofres'); if (n) { n.focus(); n.select(); } },
    // Desde Accesos: un objeto de regalo para la cuenta elegida.
    obsequiar: v => hacer(async () => { quita = regala = null; const d = await pedir('objetosde', { id: +v }); obsequia = { ...d, id: +v, estante: 'civ', objeto: null }; }),
    obsestante: v => { limpiar(); obsequia.estante = v; obsequia.objeto = null; pintar(); },
    obselijo: v => { limpiar(); obsequia.objeto = v; pintar(); },
    obsmandar: () => hacer(async () => { const x = obsequia, d = await pedir('regalarobjeto', { id: x.id, objeto: x.objeto }); obsequia = null; aviso = `Listo: ${d.usuario} recibió ${describir(d.objeto).nombre}.`; if (d.usuario === cuenta.yo.usuario) traerAvisos(); }),
    obsver: async v => { if (!cuenta.yo.objetos.includes(v)) return; await ir('coleccion'); tienda.estante(ESTANTES.find(e => e[2](OBJETOS[v]))[0]); tienda.ver(v); pintar(); },
    suspender: v => hacer(async () => { gente = (await pedir('activar', { id: +v, si: false })).usuarios; enlace = null; }),
    activar: v => hacer(async () => { gente = (await pedir('activar', { id: +v, si: true })).usuarios; }),
    local: () => hacer(async () => entro(await pedir('local'))),
    modo: v => { limpiar(); modo = v; forma++; if (opc && opc.fallo) opc = null; pintar(); },
    discord: () => hacer(() => irADiscord(opc.discord)),
    desconectar: v => hacer(async () => { ponerYo((await pedir('desconectar', { via: v })).yo); aviso = `Ya no se entra con ${NOMBRE_VIA[v]}.`; }),
    ver: v => { if (cartelito) cartelito.remove(); return visitar(v); },
    presencia: v => hacer(async () => { ponerYo((await pedir('presencia', { cual: v })).yo); if (['ocupado', 'meditando'].includes(v) && cartelito) cartelito.remove(); }),
    viajar: () => { const j = otro && otro.d ? { ...otro.d.jugador, estado: otro.d.estado } : null; ir(null); viajarA(j); },
    foto: () => { const j = otro && otro.d ? otro.d.jugador : null, u = j || cuenta.yo; grande = { quien: rostro(u), nombre: u.nombre, color: u.color, propia: !j }; pintar(); },
    logro: v => { const [id, de] = v.split(':'); logro = { id, propia: !de }; pintar(); },
    todoslogros: () => { todosLogros = !todosLogros; pintar(); },
    estadologros: v => { filtroLogros.estado = v; pintar(); },
    limpialogros: () => { filtroLogros = { ...SIN_FILTRO }; const c = document.getElementById('lbusca'); if (c) c.value = ''; pintar(); },
    distintivos: () => { logro = null; eligeLogros = true; pintar(); },
    // Pone o saca uno. Con los tres lugares ocupados, antes pregunta cuál sale.
    distintivo: id => {
      const van = cuenta.yo.distintivos || [];
      if (!van.includes(id) && van.length >= MUESTRA) { entraLogro = id; return pintar(); }
      return lucir(van.includes(id) ? van.filter(x => x !== id) : [...van, id]);
    },
    // El nuevo ocupa el lugar del que sale.
    cambialogro: sale => { const entra = entraLogro; if (!entra) return; return lucir((cuenta.yo.distintivos || []).map(x => (x === sale ? entra : x))); },
    retratar: () => { grande = null; ir('ajustes'); },
    rendirse: () => { rindo = true; directo = false; pintar(); },
    cerrarcurso: () => { if (!curso) return; forzada = rindo = directo = true; pintar(); },
    rendido: () => { const c = curso; rindo = forzada = directo = false; curso = null; abandonar(c); pintar(); },
    soltar: () => { limpiar(); if (rindo && !directo) rindo = false; else if (preguntaCurso()) { cursoVisto = curso.llave; forzada = rindo = directo = false; } else if (terminos) terminos = false; else if (arrepiente) arrepiente = null; else if (obsequia) obsequia = null; else if (compra) compra = null; else if (pideMail) pideMail = null; else if (grande) grande = null; else if (entraLogro) entraLogro = null; else if (logro) logro = null; else if (eligeLogros) eligeLogros = false; else if (tienda.soltar()) { /* se cerró la hoja de la tienda */ } else if (otro && otro.busca && otro.usuario) otro = { busca: otro.busca }; else otro = null; pintar(); },
    // Tienda y colección.
    estante: v => { tienda.estante(v); pintar(); },
    retratos: () => ir('coleccion', 'retrato'),
    objeto: v => { limpiar(); tienda.ver(v); pintar(); },
    parte: v => { tienda.parte(v); pintar(); },
    pack: v => { limpiar(); tienda.pack(v); pintar(); },
    delpack: v => { tienda.delpack(v); pintar(); },
    // Un objeto abierto directo en una de sus partes: civ:roma:ciudad.
    pieza: v => { limpiar(); const i = v.lastIndexOf(':'); tienda.ver(v.slice(0, i)); tienda.parte(v.slice(i + 1)); pintar(); },
    repetir: () => repetirEscaparate(),
    oir: v => { tienda.oir(v, pintar); pintar(); },
    masabiertos: () => hacer(async () => { const h = tienda.abiertos, u = h.lista.at(-1), d = await pedir(h.id ? 'abiertosde' : 'abiertos', { id: h.id, antes: u && u.id }); tienda.abiertos = { ...h, mas: d.mas, lista: [...h.lista, ...d.lista] }; }),
    cofresde: v => { const u = gente.find(x => x.id === +v); if (u) verAbiertos(u); },
    // Botón de arrepentimiento: solo, o desde una compra.
    arrepentimiento: () => { limpiar(); arrepiente = {}; pintar(); },
    arrepentirme: ref => { limpiar(); tienda.soltar(); arrepiente = { ref }; pintar(); },
    resuelto: v => hacer(async () => { ventas = await pedir('resuelto', { id: +v }); }),
    // Se paga en la página de Mercado Pago, y de ahí se vuelve.
    cuantos: v => { limpiar(); tienda.cuantos(v); pintar(); },
    pagar: v => { if (EN_APP) return; if (!cuenta.yo.correo) { limpiar(); pideMail = { que: v }; traerOpciones(); pintar(); } else hacer(() => irAPagar(v)); },
    // Ya abrió el enlace que confirma su mail: sigue con lo que estaba comprando.
    mailhecho: () => hacer(async () => { ponerYo((await pedir('yo')).yo); if (!cuenta.yo.correo) throw new Error('Todavía no figura confirmado. Abrí el enlace que te mandamos y tocá Confirmar.'); const v = pideMail.que; pideMail = null; await irAPagar(v); }),
    otromail: () => { limpiar(); pideMail = { que: pideMail.que }; pintar(); },
    hoja: v => { if (v === 'abiertos') { verAbiertos(); return; } limpiar(); tienda.abrir(v); pintar(); if (v === 'compras') { tienda.compras = null; pedir('miscompras').then(d => { tienda.compras = d.lista; pintar(); }, e => { error = e.message; pintar(); }); } if (v === 'movidas') { tienda.movidas = null; pedir('movimientos').then(d => { tienda.movidas = d.lista; pintar(); }, e => { error = e.message; pintar(); }); } },
    comprar: v => hacer(async () => { ponerYo((await pedir('comprar', { objeto: v })).yo); suena('monumento', 0.5); aviso = 'Listo, ya es tuyo.'; }),
    poner: v => { const [g, x] = v.split(':'); limpiar(); poner(g, x || null); pintar(); },
    jugarcon: v => { ir(null); jugarCon(v); },

    cofre: () => hacer(async () => {
      if (cartelito) cartelito.remove();
      for (let sigue = true; sigue;) { const d = await pedir('cofre'); ponerYo(d.yo); sigue = await tienda.revelar(d.salen, suena, async objetos => ponerYo((await pedir('convertir', { objetos })).yo)); }
      if (!cuenta.yo.cofres && avisos) { avisos = avisos.filter(a => a.tipo !== 'cofre'); sinver = avisos.filter(a => !a.visto).length; }
    }),
    irentrar: () => { alta = null; invitado = null; ir(null); },
    reintentar: () => { limpiar(); pintar(); traer(); },
    // La tienda, parada en el link para invitar.
    milink: () => { ir('tienda'); requestAnimationFrame(() => document.querySelector('.milink')?.scrollIntoView({ block: 'center' })); },
    // Manda el link propio con lo que tenga el teléfono: WhatsApp, mensajes y demás.
    compartir: async () => { try { await navigator.share({ title: 'Hextorium', text: 'Jugá conmigo a Hextorium: fundá pueblos, abrí caminos y quedate con la isla.', url: miLink() }); } catch { /* se arrepintió */ } },
    async copiar(v, b) {
      const campo = document.getElementById(v || 'enlacealta');
      let ok = false;
      try { await navigator.clipboard.writeText(campo.value); ok = true; } catch { campo.focus(); campo.select(); try { ok = document.execCommand('copy'); } catch { /* queda seleccionado */ } }
      b.textContent = ok ? 'Copiado' : 'Copialo a mano';
    },
  };

  // ---- HTML

  const campo = (id, nombre, texto, mas = '') => `<label for="${id}">${texto}</label><input id="${id}" name="${nombre}" required ${mas}>`;
  const enviar = (texto, clase = 'avanzar') => `<button class="${clase}" type="submit" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Un momento' : texto}</button>`;
  const cargando = que => error ? `<section class="espera"><p>No se pudo traer ${que}.</p>${bt('reintentar', 'Probar de nuevo', 'borde')}</section>` : `<section class="espera"><div class="ruedita"></div><p role="status">Buscando ${que}</p></section>`;

  // Google dibuja su botón en #congoogle, después de pintar (ver "despues").
  const vias = (sobre) => (opc && (opc.google || opc.discord) ? `<div class="vias"><p>${sobre}</p>${opc.google ? '<div id="congoogle"></div>' : ''}${opc.discord ? `<button class="condiscord" data-a="cuenta" data-v="discord" ${ocupado ? 'disabled' : ''}>${LOGO_DISCORD}<span>Continuar con Discord</span></button>` : ''}</div>` : '');
  const cartelInvita = () => (anfitrion ? `<div class="teinvita" style="--c:${COLORES[anfitrion.color].color}">${hexa(rostro(anfitrion))}<p><b>${esc(anfitrion.nombre)}</b> te invita a jugar. Al crear tu cuenta quedan como amigos y recibís ${INVITA.llega} cofres extra.</p></div>` : '');
  const grandeEnviar = (id, texto, espera) => `<button class="avanzar grande" type="submit" form="${id}" ${ocupado ? 'disabled' : ''}>${ocupado ? espera : texto}</button>`;
  const LEMA = 'Fundá pueblos, abrí caminos y quedate con la isla.';
  function htmlEntrar() {
    traerOpciones();
    const casa = EN_CASA && modo === 'entrar' ? `<section class="encasa"><h3>Estás en tu computadora</h3><p>Podés entrar como administrador sin clave, para probar la tienda y los cofres. Esto no existe en internet.</p>${bt('local', 'Entrar como administrador local', 'borde', ocupado ? 'disabled' : '')}</section>` : '';
    if (modo === 'enviado') return {
      lema: LEMA, cuerpo: `<div class="enviado"><h2>Fijate en tu mail</h2><p>Mandamos un enlace a <b>${esc(mandado.correo)}</b>. Abrilo para elegir tu clave y empezar a jugar.</p><p class="nota">Vence en 24 horas. Si no llega en unos minutos, mirá en el correo no deseado.</p>
        ${mandado.enlace ? `<section class="encasa"><h3>Estás en tu computadora</h3><p>Acá no se mandan mails. Este es el enlace que hubiera llegado.</p><a class="borde" href="${esc(mandado.enlace)}" data-enlace>Abrir el enlace</a></section>` : ''}</div>`,
      pie: bt('modo:entrar', 'Volver a entrar'),
    };
    if (modo === 'crear' || modo === 'clave') {
      const crea = modo === 'crear';
      return {
        lema: LEMA, cuerpo: `${crea ? cartelInvita() : ''}<h2>${crea ? 'Creá tu cuenta' : 'Recuperá tu clave'}</h2><p class="nota">${crea ? 'Te mandamos un enlace para confirmar tu mail. Con él elegís tu nombre y tu clave.' : 'Te mandamos un enlace para elegir una clave nueva.'}</p>
          <form id="fcorreo" data-forma="correo">${campo('ccorreo', 'correo', 'Tu mail', 'type="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="120"')}</form>`,
        pie: grandeEnviar('fcorreo', 'Mandarme el enlace', 'Mandando'), abajo: `${crea ? vias('O sin escribir nada') : ''}<p class="cambia">${crea ? '¿Ya tenés cuenta?' : '¿Te acordaste?'} ${bt('modo:entrar', 'Entrar')}</p>`,
      };
    }
    return {
      lema: LEMA, cuerpo: `${cartelInvita()}<h2>Entrá para jugar</h2><form id="fentrar" data-forma="entrar">
      ${campo('cusuario', 'usuario', 'Mail o usuario', 'autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="120"')}
      ${campo('cclave', 'clave', 'Clave', 'type="password" autocomplete="current-password" maxlength="200"')}</form>`,
      pie: `${grandeEnviar('fentrar', 'Entrar', 'Entrando')}${opc && opc.correo ? bt('modo:clave', 'Olvidé mi clave') : ''}`,
      abajo: `${vias('O entrá con')}${opc && opc.correo ? `<p class="cambia">¿Primera vez? ${bt('modo:crear', 'Crear cuenta', 'borde')}</p>` : opc && !opc.google && !opc.discord && !opc.fallo ? '<p class="nota">Por ahora se entra con invitación. Si te olvidaste la clave, pedile un enlace nuevo a quien te invitó.</p>' : ''}${casa}`,
    };
  }
  const FALTA_EDAD = 'Falta que nos digas si sos mayor de 18 años.';
  function htmlEdad(dijo) {
    return `<div class="edad" role="group" aria-label="¿Sos mayor de 18 años?"><b>¿Sos mayor de 18 años?</b><div>${[['si', 'Sí, tengo 18 o más', true], ['no', 'No, soy menor', false]].map(([v, n, x]) => bt(`edad:${v}`, n, dijo === x ? 'on' : '', `type="button" aria-pressed="${dijo === x}"`)).join('')}</div>${error === FALTA_EDAD ? `<p class="avisosala">${FALTA_EDAD}</p>` : ''}${dijo === false ? '<small role="status">Podés jugar igual, con permiso de un adulto. Las compras con dinero son solo para mayores de 18.</small>' : ''}</div>`;
  }
  function htmlAlta() {
    const base = { lema: invitado && invitado.nueva ? 'Ya casi. Elegí tu nombre y tu clave.' : 'Elegí una clave y seguí jugando.' };
    if (!invitado) return { lema: LEMA, cuerpo: cargando('tu enlace'), pie: bt('irentrar', cuenta.yo ? 'Volver al juego' : 'Ir a entrar') };
    if (invitado.sumar) return { lema: LEMA, cuerpo: `<form id="fsumar" data-forma="sumar"><h2>Confirmá tu mail</h2><p>${esc(invitado.correo)} va a quedar unido a la cuenta <b>${esc(invitado.usuario)}</b>, para entrar y para recuperar la clave.</p></form>`, pie: `${grandeEnviar('fsumar', 'Confirmar', 'Guardando')}${bt('irentrar', 'No es mío')}` };
    return {
      ...base,
      cuerpo: `<form id="falta" data-forma="alta"><h2>${invitado.nueva ? 'Creá tu cuenta' : 'Elegí una clave nueva'}</h2>
        <input type="text" name="usuario" autocomplete="username" value="${esc(invitado.usuario)}" readonly hidden>
        ${campo('anombre', 'nombre', 'Cómo te ven los demás', `maxlength="16" autocomplete="nickname" value="${esc(invitado.nombre)}"`)}
        ${campo('aclave', 'clave', 'Clave, de 8 caracteres o más', 'type="password" autocomplete="new-password" minlength="8" maxlength="200"')}
        ${campo('arepe', 'repetida', 'Repetí la clave', 'type="password" autocomplete="new-password" minlength="8" maxlength="200"')}
        ${invitado.nueva ? `${htmlEdad(edad)}<div class="acepta"><input type="checkbox" id="aacepto" name="acepto" required><label for="aacepto">Leí y acepto los términos y condiciones.</label>${bt('leer', 'Leerlos', 'enlace', 'type="button"')}</div>` : ''}</form>
        <p class="nota">Vas a entrar con <b>${esc(invitado.usuario)}</b>.</p>`,
      pie: `<button class="avanzar grande" type="submit" form="falta" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Guardando' : 'Guardar y entrar'}</button>`,
    };
  }

  // La isla de alguien en chico. Hasta que está la foto se ve la de su mapa.
  const llavePostal = u => JSON.stringify([u.skins ? { ...u.skins, retrato: null, dado: u.skins.dado || null } : null, u.civ, u.color]);
  const pideIsla = new Map();
  function htmlIsla(u, propia) {
    const k = llavePostal(u), lista = postales.get(k), mar = skinDe(u.skins, 'mar'), nombre = mar ? mar.nombre : 'Mapa original', texto = propia ? 'Ir a tu isla' : 'Viajar a su isla'; pideIsla.set(k, u);
    return `<section class="entera suisla"><button data-a="cuenta" data-v="viajar" ${propia || sinSala() ? '' : 'disabled'} aria-label="${texto}"><img class="${lista ? '' : 'espera'}" ${lista ? '' : `data-postal="${esc(k)}"`} src="${lista || `/mapas/${mar ? mar.id : 'original'}.webp`}" alt="${propia ? 'Tu isla' : `La isla de ${esc(u.nombre)}`}"><span><b>${propia ? 'Tu isla' : `La isla de ${esc(u.nombre)}`}<small>${CIVS[u.civ].nombre}, ${nombre}</small></b><em>${propia || sinSala() ? texto : 'Salí de tu sala para viajar'}</em></span></button></section>`;
  }
  async function ponerPostales(capa) {
    for (const img of capa.querySelectorAll('img[data-postal]')) {
      const k = img.dataset.postal, u = pideIsla.get(k); if (!u || !hay3d()) continue;
      try {
        const { postal } = await import('./vista/postal.js'), url = await postal(k, u.skins, u.civ, COLORES[u.color].color); if (!url) continue;
        postales.set(k, url);
        // La pantalla se pudo haber redibujado mientras tanto.
        for (const x of document.querySelectorAll('img[data-postal]')) if (x.dataset.postal === k) { const n = new Image(); n.src = url; await n.decode().catch(() => {}); x.src = url; x.classList.remove('espera'); x.removeAttribute('data-postal'); }
      } catch (err) { console.error(err); }
    }
  }
  const botonFoto = (u, propia) => `<button class="verfoto" data-a="cuenta" data-v="foto" style="--c:${COLORES[u.color].color}" title="Ver la foto en grande" aria-label="${propia ? 'Ver tu foto en grande' : `Ver la foto de ${esc(u.nombre)} en grande`}">${hexa(rostro(u))}</button>`;
  function htmlCurso() {
    if (!preguntaCurso()) return '';
    if (rindo) return ventana({ id: 'rindo', titulo: curso.bots ? '¿Cerrar la partida?' : '¿Abandonar la partida?', clase: 'chica', cerrar: ['cuenta', 'soltar'],
      cuerpo: curso.bots ? '<p>Se borra lo que jugaste. No perdés puntos ni polvo.</p>' : `<p class="pierdes">Perdés <b>${castigo()}</b> ahora y ya no podés volver a entrar.</p><p>Los demás siguen jugando sin vos.</p>`,
      pie: `<div>${bt('soltar', 'No, conservarla', '')}${bt('rendido', curso.bots ? 'Cerrar la partida' : 'Abandonar', 'avanzar')}</div>` });
    const con = curso.con.map(esc);
    return ventana({ id: 'encurso', titulo: 'Tenés una partida en curso', clase: 'chica', cerrar: ['cuenta', 'soltar'],
      cuerpo: `<p>${esc(curso.nombre)}${con.length ? `, con ${con.join(', ').replace(/, ([^,]*)$/, ' y $1')}` : ''}. ${forzada ? 'Antes de empezar otra, volvé a esta o dejala del todo.' : '¿Querés volver a entrar?'}</p><p>${curso.bots ? `Sigue donde la dejaste${curso.hora ? ` y se cierra sola a las ${curso.hora}` : ''}. No perdés polvo.` : `Si no volvés antes de que termine, perdés <b>${castigo()}</b>.`}</p>${bt('rendirse', curso.bots ? 'Cerrar esa partida' : 'Abandonar la partida', 'enlace')}`,
      pie: `<div>${bt('soltar', 'Ahora no', '')}<button class="avanzar" data-a="volversala">Volver a la partida</button></div>` });
  }
  // La foto en grande: el retrato, vivo y en 3D; la cara de un imperio, con su ilustración entera.
  function htmlFoto() {
    if (!grande) return '';
    const { quien, nombre, propia, color } = grande, r = quien.startsWith('r:') ? quien.slice(2) : null, que = r ? RETRATOS.find(x => x.id === r).nombre : CIVS[quien].nombre;
    const cuadro = !r ? foto(`/facciones/${quien}.jpeg`, 'lam') : hay3d() ? `<div class="lienzo3d" data-objeto="retrato:${r}" data-parte="" tabindex="0" role="img" aria-label="${que} en 3D. Con las flechas se da vuelta."><i class="ruedita" aria-hidden="true"></i></div>` : `<img src="/retratos/${r}.webp" alt="">`;
    return ventana({ id: `foto-${quien}`, titulo: esc(nombre), clase: 'fotogrande', cerrar: ['cuenta', 'soltar'],
      arriba: `<div class="retratazo${r ? '' : ' imperio'}" style="--c:${COLORES[color].color}">${cuadro}</div>`, cuerpo: `<p>${que}</p>`, pie: propia ? bt('retratar', 'Cambiar retrato', '') : '' });
  }
  // El link propio: quien crea su cuenta con él queda como amigo, y al terminar su primera partida deja los cofres.
  const miLink = () => `${import.meta.env.DEV ? location.origin : 'https://hextorium.com'}/?amigo=${cuenta.yo.usuario}`;
  // Va en la tienda, debajo del cofre. Desde el perfil, Amigos y el aviso se llega con "milink".
  function htmlLink() {
    const { n = 0, pagos = 0 } = cuenta.yo.invitados || {}, lleno = pagos >= INVITA.tope, faltan = n - pagos;
    const premio = (k, quien) => `<li><span class="pila" aria-hidden="true">${figura('cofre', 'reino', '#27406b').repeat(k)}</span><b>${veces(k, 'cofre', 'cofres')}</b><small>${quien}</small></li>`;
    return `<section class="milink"><ul class="reparto">${lleno ? '' : premio(INVITA.cofres, 'para vos')}${premio(INVITA.llega, 'para tu amigo')}</ul>
      <div class="invitadice"><h3>${lleno ? 'Seguí invitando amigos' : 'Invitá a un amigo y ganan los dos'}</h3>
      <p>${lleno ? `Ya ganaste los cofres por ${INVITA.tope} amigos, que es el máximo. Tu link sigue regalando cofres a quien lo use.` : 'Los suyos le llegan al crear su cuenta con tu link. Los tuyos, cuando termina su primera partida.'}</p>
      <div class="copialink"><input id="tlink" readonly value="${esc(miLink())}" aria-label="Tu link para invitar">${bt('copiar:tlink', 'Copiar', navigator.share ? '' : 'avanzar')}</div>
      ${navigator.share ? bt('compartir', `${icono('compartir')}<span>Compartir mi link</span>`, 'avanzar conicono') : ''}
      ${n ? `<small role="status">${veces(n, 'amigo se sumó', 'amigos se sumaron')}${pagos ? ` y ganaste ${veces(pagos * INVITA.cofres, 'cofre', 'cofres')}` : ''}.${faltan && !lleno ? ` ${faltan === 1 ? 'Falta que uno termine' : `Falta que ${faltan} terminen`} su primera partida.` : ''}</small>` : ''}</div></section>`;
  }
  const irALink = () => (cuenta.yo.invitados && cuenta.yo.invitados.pagos >= INVITA.tope ? 'Invitá con tu link' : `Invitá con tu link y ganá ${INVITA.cofres} cofres`);
  // Los amigos, a mano en el perfil: primero los que están, con su botón para invitarlos a jugar.
  const EN_PERFIL = 6;
  function htmlPresencia() {
    const p = cuenta.yo.presencia; if (p === undefined) return '';
    return `<section class="miestado"><h3>Tu estado</h3><div class="tanda" role="group" aria-label="Cómo te ven tus amigos">${PRESENCIAS.filter(x => x[0] !== 'meditando' || cuenta.yo.rol === 'admin').map(([k, n]) => `<button class="${k === p ? 'on' : ''}" aria-pressed="${k === p}" data-a="cuenta" data-v="presencia:${k}" ${nada()}><i class="mipunto p-${k}"></i>${n}</button>`).join('')}</div><p class="tenue" role="status">${PRESENCIAS.find(x => x[0] === p)[2]}</p></section>`;
  }
  function htmlMisAmigos() {
    const l = amigos && amigos.amigos, piden = amigos ? amigos.recibidas.length : 0;
    return `<section class="entera misamigos"><h3>Tus amigos${l && l.length ? `<span>${l.length}</span>` : ''}${bt('amigos', piden ? veces(piden, 'solicitud', 'solicitudes') : l && l.length > EN_PERFIL ? 'Ver todos' : 'Agregar')}</h3>${!l ? (error ? '<p class="tenue">No se pudieron traer.</p>' : '<div class="ruedita"></div>')
      : l.length ? `<ul class="personas">${l.slice(0, EN_PERFIL).map(j => persona(j, punto(j.estado), botonMirar(j.usuario, j.estado) + botonInvitar(j.usuario, j.estado, true))).join('')}</ul>` : '<p class="tenue">Todavía no agregaste a nadie. Buscalos por su usuario o pasales tu link.</p>'}<p class="acciones">${bt('milink', irALink())}</p></section>`;
  }
  function htmlPerfil() {
    const yo = cuenta.yo;
    return `<section class="mifoto">${botonFoto(yo, true)}<div><h3>${esc(yo.nombre)}</h3><p>${yo.rol === 'admin' ? 'Administrador' : `Juega desde ${mesAno.format(yo.creado)}`}</p><p class="acciones">${bt('foto', 'Ver en grande')}${bt('ajustes', 'Cambiar retrato')}</p></div></section>${htmlPresencia()}${htmlMisAmigos()}${htmlIsla(yo, true)}${est ? htmlCifras(est) : cargando('tus partidas')}`;
  }
  // Sirve para el perfil propio y para el de otro.
  function htmlCifras(est, propio = true) {
    if (!est.jugadas) return `<section class="espera"><h3>Todavía sin batallas</h3><p>${propio ? 'Cuando termines tu primera partida vas a ver acá tus estadísticas.' : 'No terminó ninguna partida.'}</p></section>`;
    const dato = (n, texto) => `<div class="regla"><b>${n}</b><small>${texto}</small></div>`;
    const modo = (m, texto) => `<li><span>${texto}</span><b>${m.n ? `${m.g} de ${m.n}` : 'Ninguna'}</b></li>`;
    const civs = Object.entries(est.civs).sort((a, b) => b[1].n - a[1].n || b[1].g - a[1].g);
    return `<section class="entera"><h3>Partidas</h3><div class="cifras">
        ${dato(est.jugadas, est.jugadas === 1 ? 'jugada' : 'jugadas')}${dato(est.ganadas, est.ganadas === 1 ? 'ganada' : 'ganadas')}${dato(`${Math.round(est.ganadas / est.jugadas * 100)}<i>%</i>`, 'de victorias')}
        ${dato(est.racha, 'racha actual')}${dato(est.mejor, 'mejor racha')}${dato(String(est.promedio).replace('.', ','), 'puntos por partida')}</div></section>
      <section><h3>Victorias por modo</h3><ul class="renglones">${modo(est.modos.sala, 'Con amigos')}${modo(est.modos.bots, 'Contra bots')}</ul></section>
      <section><h3>${propio ? 'Tus imperios' : 'Imperios que jugó'}</h3><ul class="imperios">${civs.map(([id, c]) => `<li style="--c:${CIVS[id].color}">${hexa(id)}<span><b>${CIVS[id].nombre}</b><small>${veces(c.n, 'partida', 'partidas')}, ${veces(c.g, 'ganada', 'ganadas')}</small>
        <i class="victorias" aria-hidden="true"><i style="width:${Math.round(c.g / c.n * 100)}%"></i></i></span></li>`).join('')}</ul></section>
`;
  }

  // Una lista corrida: una partida por renglón, y al tocarla se abre cómo terminó.
  function htmlHistorial() {
    if (!hist) return cargando('tu historial');
    if (!hist.lista.length) return '<section class="espera"><h3>Sin partidas todavía</h3><p>Acá queda cada partida que termines.</p></section>';
    return `${htmlCronica(hist.lista)}${hist.mas ? `<p class="centro">${bt('mas', 'Ver más', 'borde', ocupado ? 'disabled' : '')}</p>` : ''}`;
  }
  const OBRAS = [['ciudades', 'ciudad', 'ciudades'], ['pueblos', 'pueblo', 'pueblos'], ['caminos', 'camino', 'caminos'], ['reliquias', 'reliquia', 'reliquias'], ['caballeros', 'caballero', 'caballeros']];
  const tiempo = s => (s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min` : `${Math.round(s / 60)} min`);
  // propio: el historial de quien mira; si no, el de otro jugador.
  function htmlCronica(partidas, propio = true) {
    return `<ol class="cronica">${partidas.map(p => {
      const puesto = p.jugadores.findIndex(j => j.yo), mio = p.jugadores[puesto], abierta = detalle === p.id;
      return `<li><button class="partida" data-a="cuenta" data-v="partida:${p.id}" aria-expanded="${abierta}">${hexa(mio.civ, '', `background:${mio.color ? COLORES[mio.color].color : CIVS[mio.civ].color}`)}
          <span class="como"><b>${mio.abandono ? (propio ? 'Te fuiste antes' : 'Se fue antes') : !propio && !puesto ? 'Ganó' : PUESTO[puesto]}</b><small><time datetime="${new Date(p.fin).toISOString()}">${fechaLarga.format(p.fin)}</time></small></span>
          <span class="hizo"><b>${veces(mio.puntos, 'punto', 'puntos')}</b>${p.polvo ? `<small title="Polvo de hextorium que te ${p.polvo < 0 ? 'costó' : 'dejó'}">${p.polvo < 0 ? '−' : '+'}${polvo(Math.abs(p.polvo))}</small>` : ''}</span><i class="flecha" aria-hidden="true"></i></button>${abierta ? htmlDetalle(p, propio) : ''}</li>`;
    }).join('')}</ol>`;
  }
  function htmlDetalle(p, propio) {
    const tope = Math.max(p.meta, ...p.jugadores.map(j => j.puntos)), datos = [p.modo === 'sala' ? 'Con amigos' : 'Contra bots', `A ${p.meta} puntos`, ...(p.segundos >= 60 ? [`Duró ${tiempo(p.segundos)}`] : []), ...(p.turnos ? [veces(p.turnos, 'turno', 'turnos')] : [])], libre = sinSala();
    return `<div class="detalle"><ol class="tabla">${p.jugadores.map((j, i) => {
      const obra = j.obra ? OBRAS.filter(([k]) => j.obra[k]).map(([k, u, v]) => veces(j.obra[k], u, v)) : [];
      return `<li class="${j.yo ? 'yo' : ''}" style="--c:${j.color ? COLORES[j.color].color : CIVS[j.civ].color}"><i class="pos">${i + 1}</i>${hexa(j.civ)}<div><b>${!j.yo && j.usuario && j.usuario !== cuenta.yo.usuario ? bt(`ver:${j.usuario}`, esc(j.nombre), 'enlace quienes', `title="Ver el perfil de ${esc(j.nombre)}"`) : j.yo && propio ? 'Vos' : esc(j.nombre)}</b> <span>${j.nombre === CIVS[j.civ].nombre ? 'Bot' : CIVS[j.civ].nombre + (j.bot ? ', bot' : '')}${j.abandono ? ', se fue antes' : ''}</span>
            ${obra.length || j.logros.length ? `<small>${[...j.logros.map(k => `<em>${NOMBRE_LOGRO[k]}</em>`), lista(obra)].filter(Boolean).join(' ')}</small>` : ''}<i class="victorias" aria-hidden="true"><i style="width:${Math.round(j.puntos / tope * 100)}%"></i></i></div><strong>${j.puntos}<span class="oculto"> puntos</span></strong></li>`; }).join('')}</ol>
        <ul class="datos">${datos.map(x => `<li>${x}</li>`).join('')}</ul>${!propio ? '' : p.mapa ? `<p class="centro vermapa">${bt(`vermapa:${p.id}`, 'Ver cómo quedó el mapa', 'borde', ocupado || !libre ? 'disabled' : '')}${libre ? '' : '<small>Para verlo, primero salí de la sala.</small>'}</p>` : '<p class="tenue">El mapa de esta partida no quedó guardado: es de antes de que se pudiera ver.</p>'}</div>`;
  }

  // ---- Amigos
  const nada = () => (ocupado ? 'disabled' : '');
  // Lo que se puede hacer con otro jugador según lo que sea para uno.
  function botonesLazo(usuario, lazo, corto = false) {
    if (lazo === 'yo') return '';
    if (lazo === 'amigos') return corto ? '<small class="ya">Son amigos</small>' : `<b class="ya">Son amigos</b>${bt(`amistad:quitar:${usuario}`, 'Quitar de mis amigos', 'enlace', nada())}`;
    if (lazo === 'enviada') return `<${corto ? 'small' : 'b'} class="ya">Solicitud enviada</${corto ? 'small' : 'b'}>${corto ? '' : bt(`amistad:quitar:${usuario}`, 'Cancelarla', 'enlace', nada())}`;
    if (lazo === 'recibida') return `${corto ? '' : '<p>Te mandó una solicitud de amistad.</p>'}${bt(`amistad:aceptar:${usuario}`, 'Aceptar', corto ? 'borde' : 'avanzar', nada())}${bt(`amistad:rechazar:${usuario}`, 'Rechazar', 'enlace', nada())}`;
    return bt(`amistad:pedir:${usuario}`, `${icono('sumar')}<span>Agregar</span>`, 'borde conicono', nada());
  }
  // Desde una sala propia, para sumar a alguien a la mesa. A un amigo también sin sala: se crea una y le llega la invitación.
  function botonInvitar(usuario, estado, amigo = false) {
    const s = sala(); if (!s) return amigo && sinSala() && estado !== 'partida' ? `<button class="borde" data-a="invitarnueva" data-v="${usuario}">Invitar a partida</button>` : '';
    return s.dentro.includes(usuario) ? '<small class="ya">Ya está en la sala</small>' : s.invitados.includes(usuario) ? '<small class="ya">Invitación enviada</small>' : `<button class="borde" data-a="invitar" data-v="${usuario}">Invitar a la sala</button>`;
  }
  // Solo las partidas en sala: las que juega contra bots corren en su computadora.
  const botonMirar = (usuario, estado, clase = 'borde') => (estado === 'partida' && sinSala() ? `<button class="${clase}" data-a="vermesa" data-v="${usuario}">Ver su partida</button>` : '');
  const punto = e => `<small class="donde ${e === 'partida' ? 'jugando' : e || 'no'}">${DONDE[e] || 'Desconectado'}</small>`;
  const persona = (j, dice, botones) => `<li style="--c:${COLORES[j.color].color}"><button class="quienes3" data-a="cuenta" data-v="ver:${j.usuario}" title="Ver el perfil de ${esc(j.nombre)}">${hexa(rostro(j))}<span><b>${esc(j.nombre)}</b>${dice}</span></button><span class="hace">${botones}</span></li>`;
  // Marca en el texto la parte que coincide con lo escrito.
  const marcar = (s, t) => { const i = s.toLowerCase().indexOf(t.toLowerCase()); return i < 0 ? esc(s) : `${esc(s.slice(0, i))}<mark>${esc(s.slice(i, i + t.length))}</mark>${esc(s.slice(i + t.length))}`; };
  function htmlSugeridos(id) {
    const s = sugeridos; if (!s || s.id !== id) return '';
    if (s.texto.includes('@')) return `<p role="status">${correoEntero(s.texto)
      ? 'Tocá Buscar para encontrar a quien usa ese mail.' : 'Por mail, escribilo completo: así nadie puede averiguar el de otro.'}</p>`;
    if (!s.lista) return '';
    if (!s.lista.length) return `<p role="status">Nadie coincide con <b>${esc(s.texto)}</b>.</p>`;
    return `<p class="fuera" role="status">${veces(s.lista.length, 'coincidencia', 'coincidencias')}</p><ul class="personas">${s.lista.map(j => {
      const fila = persona(j, `<small>${marcar(j.usuario, s.texto)}</small>`, id === 'mbusca' ? botonInvitar(j.usuario) : botonesLazo(j.usuario, j.lazo, true));
      return fila.replace(`<b>${esc(j.nombre)}</b>`, () => `<b>${marcar(j.nombre, s.texto)}</b>`);
    }).join('')}</ul>`;
  }
  const correoEntero = t => /^\S+@[^\s@]+\.[^\s@]{2,}$/.test(t);
  const soltarSugeridos = () => { clearTimeout(tardaSugerir); sugeridos = null; };
  const verSugeridos = id => { const c = document.getElementById(`sug-${id}`); if (c) c.innerHTML = htmlSugeridos(id); };
  // Se escribió en un buscador. Espera un respiro entre letras, y lo que llega tarde no pisa a lo último que se escribió.
  function escribir(campo) {
    const id = campo.id;
    if (['lbusca', 'ltipo', 'ldif'].includes(id)) {
      if (id === 'lbusca') filtroLogros.texto = campo.value; else if (id === 'ltipo') filtroLogros.tipo = campo.value; else filtroLogros.dif = Number(campo.value);
      const c = document.getElementById('listalogros'); if (c) c.innerHTML = htmlListaLogros(cuenta.yo.logros || [], cuenta.yo.distintivos || [], filtroLogros, cuenta.yo.avances); return;
    }
    if (!['abusca', 'mbusca', 'qtexto'].includes(id)) return;
    const texto = campo.value.trim(), antes = sugeridos && sugeridos.id === id ? sugeridos.lista : null;
    soltarSugeridos();
    if (texto.length < 2) { verSugeridos(id); return; }
    const este = sugeridos = { id, texto, lista: null };
    if (texto.includes('@')) { verSugeridos(id); return; }
    // Mientras llega lo nuevo queda lo anterior, para que la lista no parpadee.
    if (antes && antes.length) { este.lista = antes.filter(j => `${j.usuario} ${j.nombre}`.toLowerCase().includes(texto.toLowerCase())); if (!este.lista.length) este.lista = null; }
    verSugeridos(id);
    tardaSugerir = setTimeout(async () => {
      let lista = null; try { lista = (await pedir('sugerir', { texto })).jugadores; } catch { /* queda el botón Buscar */ }
      if (este !== sugeridos) return;
      este.lista = lista; verSugeridos(id);
    }, 220);
  }
  function htmlAmigos() {
    const busca = `<form class="buscaamigo" data-forma="buscar"><label for="abusca">Agregar a un amigo</label><div><input id="abusca" name="texto" required maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Usuario o mail"><button class="borde" type="submit">Buscar</button></div><div class="sugeridos" id="sug-abusca">${htmlSugeridos('abusca')}</div><p class="nota">Tu usuario es <b>${esc(cuenta.yo.usuario)}</b>. Pasalo para que te agreguen.</p></form>`;
    if (!amigos) return error ? htmlPresencia() + busca : htmlPresencia() + busca + cargando('tus amigos');
    const { amigos: l, recibidas: r, enviadas: e } = amigos;
    return `${r.length ? `<section class="recibidas"><h3>Quieren ser tus amigos<span>${r.length}</span></h3><ul class="personas">${r.map(j => persona(j, `<small>${esc(j.usuario)}</small>`, botonesLazo(j.usuario, 'recibida', true))).join('')}</ul></section>` : ''}${htmlPresencia()}${busca}
      <section><h3>Tus amigos<span>${l.length || ''}</span></h3>${l.length ? `<ul class="personas">${l.map(j => persona(j, punto(j.estado), botonMirar(j.usuario, j.estado) + botonInvitar(j.usuario, j.estado, true))).join('')}</ul>` : '<p class="tenue">Todavía no agregaste a nadie. Buscá a alguien por su usuario o su mail, o abrí el perfil de quien jugó con vos desde el historial.</p>'}</section>
      ${e.length ? `<section><h3>Solicitudes enviadas</h3><ul class="personas">${e.map(j => persona(j, '<small>Falta que responda</small>', bt(`amistad:quitar:${j.usuario}`, 'Cancelar', 'enlace', nada()))).join('')}</ul></section>` : ''}<p class="acciones">${bt('milink', irALink())}</p>`;
  }
  function htmlAvisos() {
    if (!avisos) return cargando('tus avisos');
    if (!avisos.length) return '<section class="espera"><h3>Sin avisos</h3><p>Acá vas a ver las solicitudes de amistad, las invitaciones a jugar, los logros de tus amigos y las novedades de tus objetos.</p></section>';
    return `<ul class="listavisos">${avisos.map(a => `<li class="${a.visto ? '' : 'nuevo'}">${caraAviso(a)}<div><p>${textoAviso(a)}</p><small>${a.visto ? '' : '<b>Nuevo</b> '}<time datetime="${new Date(a.cuando).toISOString()}">${hace(a.cuando)}</time></small></div><span class="hace">${botonesAviso(a)}</span></li>`).join('')}</ul>`;
  }
  // Sumar a la mesa: un amigo o alguien que se busca. Los bots ya completan los lugares.
  function htmlSumar() {
    const s = sala(); if (!s) return '';
    const l = amigos ? amigos.amigos : null, fila = (j, dice) => persona(j, dice, j.usuario === cuenta.yo.usuario ? '' : botonInvitar(j.usuario));
    return ventana({ id: 'sumar', titulo: 'Sumar a la mesa', clase: 'chica', cerrar: ['salaventana', ''],
      arriba: `<form class="buscador" data-forma="hallar"><input id="mbusca" name="texto" required maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Usuario o mail" aria-label="Buscar por usuario o mail"><button type="submit" class="avanzar">Buscar</button></form><div class="sugeridos" id="sug-mbusca">${htmlSugeridos('mbusca')}</div>`,
      cuerpo: `${mensajes()}${hallados ? `<section><h3>Encontrados</h3>${hallados.lista.length ? `<ul class="personas">${hallados.lista.map(j => fila(j, `<small>${j.usuario === cuenta.yo.usuario ? 'Sos vos' : esc(j.usuario)}</small>`)).join('')}</ul>` : `<p>${NADIE}</p>`}</section>` : ''}
        <section><h3>Tus amigos</h3>${!l ? '<div class="espera"><div class="ruedita"></div></div>' : l.length ? `<ul class="personas">${l.map(j => fila(j, punto(j.estado))).join('')}</ul>` : '<p>Todavía no tenés amigos agregados. Buscá a alguien por su usuario o su mail.</p>'}</section>
        <p class="nota">A quien invites le llega un aviso y entra sin pedir permiso.${s.bots && s.dentro.length > 1 ? ' Ocupa el lugar de un bot.' : ''}</p>` });
  }
  // ---- Términos
  function htmlTerminos() {
    const frena = faltaAceptar() && pag !== 'alta';
    if (!terminos && !frena) return '';
    // Un servidor de antes no sabe guardar la edad: no se pregunta. Quien ya contestó tampoco la repite.
    const pregunta = frena && cuenta.yo.mayor === null, falta = pregunta && edad === null;
    return ventana({ id: `terminos-${frena}`, titulo: frena ? 'Antes de seguir' : 'Términos y condiciones', clase: 'terminos', cerrar: frena ? null : ['cuenta', 'soltar'],
      cuerpo: `${frena ? `${mensajes()}<p>${pregunta ? 'Para jugar, decinos si sos mayor de edad y aceptá' : 'Para jugar hay que aceptar'} los términos y condiciones de Hextorium.</p>${pregunta ? htmlEdad(edad) : ''}` : ''}<p class="resumen">${TERMINOS.resumen}</p>${TERMINOS.partes.map(([t, l]) => `<section><h3>${t}</h3>${l.map(x => `<p>${x}</p>`).join('')}</section>`).join('')}<p class="nota">Versión ${TERMINOS.version}, del ${TERMINOS.fecha}.</p>`,
      pie: frena ? `${bt('salir', 'Cerrar sesión', 'enlace', nada())}<div>${bt('acepto', ocupado ? 'Guardando' : falta ? 'Falta tu edad' : 'Acepto', 'avanzar', falta ? 'disabled' : nada())}</div>` : '' });
  }

  // Botón de arrepentimiento: está al pie de la entrada, en la tienda y en Ajustes. Se ve sin haber entrado, y el código aparece en el momento.
  const conVentas = () => (opc && opc.ventas) || !!(cuenta.yo && cuenta.yo.compras);
  const botonArrepentir = () => (conVentas() ? bt('arrepentimiento', 'Botón de arrepentimiento') : '');
  function htmlArrepentir() {
    if (!arrepiente) return '';
    if (arrepiente.codigo) return ventana({ id: 'arrepentir-listo', titulo: 'Recibimos tu pedido', clase: 'chica', cerrar: ['cuenta', 'soltar'], cuerpo: `<p>Tu código es</p><p class="codigo grande">${esc(arrepiente.codigo)}</p><p>Guardalo: identifica tu pedido. Te devolvemos la plata por el mismo medio con el que pagaste, y te escribimos a <b>${esc(arrepiente.correo)}</b> si hace falta algo.</p>`, pie: `<div>${bt('soltar', 'Listo', 'avanzar')}</div>` });
    return ventana({ id: 'arrepentir', titulo: 'Botón de arrepentimiento', clase: 'chica', cerrar: ['cuenta', 'soltar'],
      cuerpo: `${mensajes()}<p>Tenés ${VENTA.arrepentirse} días corridos desde que compraste para arrepentirte, sin explicar por qué. Se te devuelve toda la plata, y lo que vino con la compra sale de tu cuenta.</p><p><b>Los cofres se devuelven cerrados.</b> Si ya abriste alguno de esa compra, no se puede devolver.</p>
        <form id="farrepentir" class="mailpago" data-forma="arrepentir">${campo('acorreo', 'correo', 'Tu mail', `type="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="120" value="${esc((cuenta.yo && cuenta.yo.correo) || '')}"`)}${arrepiente.ref ? '' : '<label for="anota">Qué compraste, o tu usuario (opcional)</label><input id="anota" name="nota" maxlength="300" autocomplete="off">'}</form>`,
      pie: `<div><button class="avanzar" type="submit" form="farrepentir" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Mandando' : 'Pedir la devolución'}</button></div>` });
  }

  // Encima de cualquier pantalla: el perfil de otro jugador o el buscador.
  function htmlOtro() {
    if (!otro) return '';
    if (otro.usuario) {
      const d = otro.d, vuelve = otro.busca ? bt('soltar', 'Volver a la lista', '') : '';
      if (!d) return ventana({ id: 'otro', titulo: 'Jugador', cerrar: ['cuenta', 'soltar'], cuerpo: error ? mensajes() : '<div class="espera"><div class="ruedita"></div><p role="status">Buscando su perfil</p></div>', pie: vuelve });
      const j = d.jugador;
      return ventana({ id: `otro-${otro.usuario}`, titulo: esc(j.nombre), clase: 'fichaotro', cerrar: ['cuenta', 'soltar'], pie: vuelve,
        cuerpo: `<div class="quienes2" style="--c:${COLORES[j.color].color}">${botonFoto(j, false)}<p>Usuario <b>${esc(j.usuario)}</b><br>Prefiere a ${CIVS[j.civ].nombre}, y juega desde ${mesAno.format(j.creado)}.<br>Tiene ${veces(j.objetos, 'objeto', 'objetos')} en su colección.</p></div>
          ${d.lazo === 'yo' ? '' : `<div class="lazo">${mensajes()}${d.estado ? punto(d.estado) : ''}${botonMirar(j.usuario, d.estado, 'avanzar')}${botonesLazo(j.usuario, d.lazo)}${botonInvitar(j.usuario, d.estado, d.lazo === 'amigos')}</div>`}${htmlIsla(j, false)}${htmlLogros(j.logros, todosLogros, cuenta.yo.logros)}${htmlCifras(d.est, false)}
          ${d.hist.length ? `<section><h3>Últimas partidas</h3>${htmlCronica(d.hist, false)}</section>` : ''}` });
    }
    const b = otro.busca;
    return ventana({ id: 'gente', titulo: 'Jugadores', clase: 'chica', cerrar: ['cuenta', 'soltar'],
      arriba: `<form class="buscador" data-forma="buscar"><input id="qtexto" name="texto" required maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Usuario o mail" aria-label="Usuario o mail" value="${esc(b.texto)}"><button type="submit" class="avanzar">Buscar</button></form><div class="sugeridos" id="sug-qtexto">${htmlSugeridos('qtexto')}</div>`,
      cuerpo: `${mensajes()}${!b.lista ? '<div class="espera"><div class="ruedita"></div></div>' : b.lista.length ? `<ul class="personas">${b.lista.map(j => persona(j, `<small>${j.usuario === cuenta.yo.usuario ? 'Sos vos' : `${esc(j.usuario)}, ${veces(j.partidas, 'partida', 'partidas')}`}</small>`, botonesLazo(j.usuario, j.lazo, true))).join('')}</ul>` : `<p>${NADIE}</p>`}` });
  }

  // Ajustes, en tres solapas: cómo te ven, con qué entrás y la cuenta en sí.
  const AJUSTES = [['cara', 'Cómo te ven'], ['pantalla', 'Pantalla'], ['acceso', 'Cómo entrás'], ['cuenta', 'Tu cuenta']];
  // Un dato con su valor y un botón que abre el formulario ahí mismo.
  const renglon = (k, nombre, valor, boton, form = '') => `<li class="renglonajuste${cambia === k ? ' abierto' : ''}"><div><span><b>${nombre}</b><small>${valor}</small></span>${form ? bt(`cambia:${k}`, cambia === k ? 'Cancelar' : boton, cambia === k ? 'enlace' : 'borde', `aria-expanded="${cambia === k}" aria-label="${cambia === k ? 'Cancelar' : `${boton}: ${nombre}`}"`) : boton}</div>${form && cambia === k ? form : ''}</li>`;
  function htmlAjustes() {
    traerOpciones();
    return `<div class="estantes" role="group" aria-label="Qué ajustar">${AJUSTES.map(([k, n]) => `<button class="${k === ajuste ? 'on' : ''}" aria-pressed="${k === ajuste}" data-a="cuenta" data-v="ajuste:${k}">${n}</button>`).join('')}</div>${{ cara: ajusteCara, pantalla: ajustePantalla, acceso: ajusteAcceso, cuenta: ajusteCuenta }[ajuste]()}`;
  }
  function ajusteCara() {
    const yo = cuenta.yo, lleva = puesto('retrato'), propios = RETRATOS.filter(r => cuenta.tiene(`retrato:${r.id}`));
    const cual = (v, va, nombre, quien, color = '') => `<button data-a="cuenta" data-v="${v}" ${color ? `style="--c:${color}"` : ''} class="${va ? 'on' : ''}" aria-pressed="${va}" aria-label="${nombre}" title="${nombre}">${hexa(quien)}</button>`;
    return `<section class="tarjeta" style="--c:${COLORES[yo.color].color}">${botonFoto(yo, true)}<div><b>${esc(yo.nombre)}</b><p>Así te ven los demás en las salas, en las partidas y en tu perfil.</p></div></section>
      <ul class="listaajustes">${renglon('nombre', 'Nombre', esc(yo.nombre), 'Cambiar', `<form data-forma="nombre">${campo('ynombre', 'nombre', 'Nombre nuevo, hasta 16 letras', `maxlength="16" autocomplete="nickname" value="${esc(yo.nombre)}"`)}${enviar('Guardar nombre', 'avanzar')}</form>`)}</ul>
      <section><h3>Caras de tus imperios</h3><div class="retratos" role="group" aria-label="Caras de tus imperios">${Object.entries(CIVS).filter(([id]) => !bloqueada(id) || id === yo.civ).map(([id, c]) => cual(`civ:${id}`, id === yo.civ && !lleva, c.nombre, id, c.color)).join('')}</div></section>
      <section><h3>Retratos conseguidos${bt('retratos', 'Conseguir más')}</h3>${propios.length ? `<div class="retratos" role="group" aria-label="Retratos conseguidos">${propios.map(r => cual(`poner:retrato:${r.id}`, r.id === lleva, r.nombre, `r:${r.id}`)).join('')}</div>` : '<p class="tenue">Todavía ninguno. Salen en los cofres o se crean con polvo desde tu colección.</p>'}</section>`;
  }
  // Un dibujo chico de cada forma: la isla y dónde quedan los botones.
  const CROQUIS = { columna: '<path d="M80 8h30v10H80zM80 22h30v10H80zM80 36h30v10H80zM80 50h30v10H80z"/>', puertas: '<path d="M10 52h22v10H10zM36 52h22v10H36zM62 52h22v10H62zM88 52h22v10H88z"/>', hexagonos: '<path d="M88 5l7 4v8l-7 4-7-4V9zM97 19l7 4v8l-7 4-7-4v-8zM88 33l7 4v8l-7 4-7-4v-8zM97 47l7 4v8l-7 4-7-4v-8z"/>' };
  function ajustePantalla() {
    return `<section><h3>Los botones de Tu isla</h3><div class="formasisla" role="group" aria-label="Los botones de Tu isla">${FORMAS.map(([k, n, nota]) => { const on = k === formaIsla.isla; return `<button data-a="formaisla" data-v="${k}" class="${on ? 'on' : ''}" aria-pressed="${on}"><svg viewBox="0 0 120 70" aria-hidden="true"><path class="mar" d="M0 0h120v70H0z"/><path class="tierra" d="${k === 'puertas' ? 'M60 7l19 10v19L60 46 41 36V17z' : 'M40 12l21 12v23L40 59 19 47V24z'}"/><g class="botones">${CROQUIS[k]}</g></svg><b>${n}</b><small>${nota}</small></button>`; }).join('')}</div><p class="nota">Se guarda en este dispositivo: podés elegir una para la compu y otra para el celular.</p></section>
      <section><h3>En las partidas</h3>${htmlGustos()}<p class="nota">También se cambia durante la partida: tocá la tuerca y después Ajustes.</p></section>`;
  }
  function ajusteAcceso() {
    const yo = cuenta.yo, conClave = yo.conclave !== false, van = yo.vias || [], hay = v => (opc && opc[v]) || van.includes(v);
    const via = v => renglon(v, NOMBRE_VIA[v], van.includes(v) ? 'Conectada' : 'Sin conectar', van.includes(v) ? bt(`desconectar:${v}`, 'Quitar', 'enlace', `${nada()} aria-label="Dejar de entrar con ${NOMBRE_VIA[v]}"`) : v === 'google' ? '<div id="congoogle"></div>' : bt('discord', `${LOGO_DISCORD}<span>Conectar</span>`, 'condiscord', nada()));
    const mail = `<form data-forma="micorreo">${campo('ycorreo', 'correo', yo.correo ? 'Mail nuevo' : 'Tu mail', 'type="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="120"')}<p class="nota">Te mandamos un enlace para confirmarlo.</p>${enviar('Mandarme el enlace', 'avanzar')}</form>`;
    const clave = `<form data-forma="clave"><input type="text" name="usuario" autocomplete="username" value="${esc(yo.correo || yo.usuario)}" readonly hidden>
        ${conClave ? campo('yactual', 'actual', 'Clave actual', 'type="password" autocomplete="current-password" maxlength="200"') : ''}
        ${campo('ynueva', 'nueva', 'Clave nueva, de 8 caracteres o más', 'type="password" autocomplete="new-password" minlength="8" maxlength="200"')}
        ${campo('yrepe', 'repetida', 'Repetí la clave nueva', 'type="password" autocomplete="new-password" minlength="8" maxlength="200"')}${conClave ? '<p class="nota">Al cambiarla se cierran tus otras sesiones.</p>' : ''}${enviar('Guardar clave', 'avanzar')}</form>`;
    const riesgo = !yo.correo && !van.length;
    return `${riesgo ? '<p class="ojo"><b>No podrías recuperar tu cuenta.</b> Si te olvidás la clave, hace falta un mail, Google o Discord para volver a entrar.</p>' : ''}
      <ul class="listaajustes">${renglon('usuario', 'Usuario', esc(yo.usuario), '<small>No se cambia</small>')}
        ${renglon('correo', 'Mail', yo.correo ? `${esc(yo.correo)}. Sirve para entrar, recuperar la clave y que te encuentren tus amigos.` : 'Sin mail', opc && opc.correo ? (yo.correo ? 'Cambiar' : 'Agregar') : '<small>No disponible por ahora</small>', opc && opc.correo ? mail : '')}
        ${renglon('clave', 'Clave', conClave ? 'Puesta' : 'Sin clave: entrás solo con otra cuenta', conClave ? 'Cambiar' : 'Agregar', clave)}
        ${['google', 'discord'].filter(hay).map(via).join('')}</ul>
      ${mandado && mandado.enlace ? `<p class="nota">Estás en tu computadora y acá no se mandan mails: <a href="${esc(mandado.enlace)}" data-enlace>abrir el enlace</a>.</p>` : ''}`;
  }
  function ajusteCuenta() {
    const yo = cuenta.yo, conClave = yo.conclave !== false;
    const borrar = `<form data-forma="borrar"><p>Se borran tu perfil, tus objetos, tu polvo y tus amigos. <b>No se puede deshacer.</b> En las partidas que jugaste con otros queda el resultado, sin tu nombre.</p>
      ${conClave ? campo('bclave', 'clave', 'Tu clave', 'type="password" autocomplete="current-password" maxlength="200"') : ''}${campo('bconfirma', 'confirma', 'Escribí la palabra borrar', 'autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="12"')}${enviar('Borrar mi cuenta para siempre', 'peligro')}</form>`;
    return `<ul class="listaajustes">${renglon('sesiones', 'Sesiones abiertas', sesiones === null ? 'Contando' : sesiones === 1 ? 'Solo esta' : `${sesiones}, contando esta`, sesiones > 1 ? bt('cerrarotras', 'Cerrar las demás', 'borde', nada()) : '')}
        ${renglon('salir', 'Este dispositivo', `Entraste como ${esc(yo.nombre)}`, bt('salir', 'Cerrar sesión', 'borde', nada()))}
        ${renglon('terminos', 'Términos y condiciones', 'Qué pasa con tus objetos, tu polvo y tus datos', bt('leer', 'Leer', 'borde'))}
        ${EN_APP ? renglon('privacidad', 'Privacidad', 'Qué guardamos y para qué', '<a class="borde" href="/privacidad.html" target="_blank" rel="noopener">Leer</a>') : ''}
        ${conVentas() ? renglon('arrepentimiento', 'Botón de arrepentimiento', 'Devolver una compra hecha con dinero', bt('arrepentimiento', 'Pedir', 'borde')) : ''}
        ${renglon('borrar', 'Borrar la cuenta', 'Para siempre, con todo lo que tiene', 'Borrar', borrar)}</ul>`;
  }

  function htmlAccesos() {
    if (!gente) return cargando('los accesos');
    const estado = u => !u.activo ? 'Suspendido' : !u.lista ? 'Todavía no entró' : `${veces(u.partidas, 'partida', 'partidas')}${u.visto ? `, visto ${fecha.format(u.visto)}` : ''}`;
    const datos = u => `Creada el ${fecha.format(u.creado)}. ${u.cofres ? `Tiene ${veces(u.cofres, 'cofre', 'cofres')}` : 'Sin cofres'}. ${u.conmail ? 'Con mail' : 'Sin mail'}`;
    const regalo = u => `<form class="regalo" data-forma="cofres"><label for="rcofres">Cofres para ${esc(u.usuario)}</label><div><input id="rcofres" name="n" type="number" inputmode="numeric" min="1" max="100" step="1" value="1" required>${enviar('Regalar')}${bt(`regalar:${u.id}`, 'Cancelar', 'enlace', 'type="button"')}</div></form>`;
    const borra = u => `<form class="regalo" data-forma="quitar"><p>Se borran su perfil, sus objetos, su polvo y sus amigos${u.conmail ? ', y su mail queda libre para otra cuenta' : ''}. <b>No se puede deshacer.</b>${u.compras ? ` Tiene ${veces(u.compras, 'compra hecha', 'compras hechas')} con dinero: pierde lo que compró.` : ''}</p><label for="qconfirma">${cuenta.yo.conclave !== false ? `Tu clave de administrador, para borrar a ${esc(u.usuario)}` : `Para confirmar, escribí ${esc(u.usuario)}`}</label><div><input id="qconfirma" class="largo" required ${cuenta.yo.conclave !== false ? 'name="clave" type="password" maxlength="200" autocomplete="current-password"' : 'name="confirma" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false"'}>${enviar('Borrar para siempre', 'peligro')}${bt(`quitar:${u.id}`, 'Cancelar', 'enlace', 'type="button"')}</div></form>`;
    return `<form data-forma="invitar"><h3>Invitar a alguien</h3>${campo('iusuario', 'usuario', 'Usuario, sin espacios', 'maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false"')}${enviar('Crear acceso', 'borde')}</form>
      ${enlace ? `<section class="invita"><h3>Enlace para ${esc(enlace.usuario)}</h3><div><input id="enlacealta" readonly value="${esc(`${location.origin}/#alta=${enlace.alta}`)}" aria-label="Enlace de alta"><button data-a="cuenta" data-v="copiar">Copiar</button></div>
        <small>Pasáselo solo a esa persona: con él elige su clave. Sirve una vez y vence en 7 días. No se vuelve a mostrar.</small></section>` : ''}
      <section><h3>Cuentas creadas<span>${gente.length}</span></h3><ul class="admitidos">${gente.map(u => `<li class="${u.activo ? '' : 'baja'}" style="--c:${CIVS[u.civ].color}">${hexa(rostro(u))}<span><b>${esc(u.usuario)}</b><small>${estado(u)}</small><small>${datos(u)}</small></span>
        <span class="acc">${u.abrio ? bt(`cofresde:${u.id}`, 'Cofres abiertos', 'enlace', `aria-label="Cofres que abrió ${esc(u.usuario)}"`) : ''}${u.activo ? bt(`regalar:${u.id}`, 'Regalar cofres', 'enlace', `aria-expanded="${regala === u.id}" aria-label="Regalar cofres a ${esc(u.usuario)}"`) : ''}${u.activo ? bt(`obsequiar:${u.id}`, 'Regalar objeto', 'enlace', `aria-label="Regalar un objeto a ${esc(u.usuario)}"`) : ''}${u.activo ? bt(`enlace:${u.id}`, u.lista ? 'Clave nueva' : 'Otro enlace', 'enlace', `aria-label="Enlace nuevo para ${esc(u.usuario)}"`) : ''}
        ${u.usuario === cuenta.yo.usuario ? '' : u.activo ? bt(`suspender:${u.id}`, 'Suspender', 'enlace', `aria-label="Suspender a ${esc(u.usuario)}"`) : bt(`activar:${u.id}`, 'Reactivar', 'enlace', `aria-label="Reactivar a ${esc(u.usuario)}"`)}${u.rol === 'admin' ? '' : bt(`quitar:${u.id}`, 'Borrar', 'enlace', `aria-expanded="${quita === u.id}" aria-label="Borrar la cuenta de ${esc(u.usuario)}"`)}</span>${regala === u.id && u.activo ? regalo(u) : quita === u.id ? borra(u) : ''}</li>`).join('')}</ul></section>${htmlVentas()}`;
  }

  // Lo vendido, para el administrador. Primero lo que hay que atender.
  function htmlVentas() {
    if (!ventas) return '';
    const COMO = { espera: 'Sin pagar', pagada: 'Pagada', devuelta: 'Devuelta', revisar: 'Cobrada sin entregar: revisar', anulada: 'No se pagó' };
    return `<section><h3>Compras<span>${pesos(ventas.cobrado)}</span></h3><p class="nota">${{ admins: 'De prueba: solo pueden comprar los administradores.', todos: 'Abiertas a todos los mayores de 18.' }[ventas.modo] || 'Cerradas: nadie puede comprar.'}${ventas.modo ? ` Cofres con dinero: ${ventas.cofres ? 'sí' : 'no'}.` : ''} Para devolver una se usa el panel de Mercado Pago, y acá se retira sola. Si ya abrió algún cofre de esa compra, no corresponde devolverla.</p>
      ${(ventas.arrepentidos || []).length ? `<h4>Pedidos de arrepentimiento</h4><ul class="admitidos">${ventas.arrepentidos.map(a => `<li class="${a.hecho ? 'baja' : ''}"><span><b>${esc(a.codigo)}</b><small>${esc(a.correo)}${a.quien ? `, cuenta ${esc(a.quien)}` : ''}</small><small>${a.que ? `${decirCompra(a.que)}${a.pago ? `, orden ${esc(a.pago)}` : ''}. ` : ''}${fecha.format(a.cuando)}${a.hecho ? `. Resuelto el ${fecha.format(a.hecho)}` : ''}</small>${a.nota ? `<small>Dice: ${esc(a.nota)}</small>` : ''}</span><span class="acc">${a.hecho ? '' : bt(`resuelto:${a.id}`, 'Marcar resuelto', 'enlace', nada())}</span></li>`).join('')}</ul>` : ''}
      ${ventas.lista.length ? `<ul class="admitidos">${ventas.lista.map(c => `<li><span><b>${pesos(c.precio)}</b></span><span><b>${decirCompra(c.que)}</b><small>${c.quien ? esc(c.quien) : 'Cuenta borrada'}, ${fecha.format(c.cuando)}</small><small>${COMO[c.estado]}${c.pago ? `. Orden ${esc(c.pago)}` : ''}${c.abrio ? `. Abrió ${veces(c.abrio, 'cofre', 'cofres')}${c.estado === 'pagada' ? ': no se devuelve' : ''}` : ''}</small></span></li>`).join('')}</ul>` : ''}</section>`;
  }

  const TITULOS = { perfil: 'Tu perfil', historial: 'Tus partidas', logros: 'Tus logros', tienda: 'Tienda', cofres: 'Tus cofres', coleccion: 'Tu colección', amigos: 'Amigos', avisos: 'Avisos', ajustes: 'Ajustes', accesos: 'Accesos' };
  const CUERPOS = { perfil: htmlPerfil, historial: htmlHistorial, logros: () => htmlSolapaLogros(cuenta.yo.logros || [], cuenta.yo.distintivos || [], filtroLogros, cuenta.yo.avances), tienda: tienda.htmlTienda, cofres: tienda.htmlCofres, coleccion: tienda.htmlColeccion, amigos: htmlAmigos, avisos: htmlAvisos, ajustes: htmlAjustes, accesos: htmlAccesos };

  return {
    // Con la pantalla ya puesta: el botón de Google, y los enlaces que se abren en esta misma página.
    despues(capa) {
      ponerPostales(capa);
      const g = capa.querySelector('#congoogle');
      if (g && opc && opc.google) ponerGoogle(g, opc.google, cuenta.yo ? 'signin' : 'continue_with', credencial => conVia('google', { credencial }));
      for (const a of capa.querySelectorAll('a[data-enlace]')) a.onclick = e => { e.preventDefault(); location.hash = new URL(a.href).hash; location.reload(); };
    },
    // Sin sesión, o con un enlace de alta abierto, no hay menú: solo la pantalla de acceso.
    get afuera() { return !cuenta.yo || pag === 'alta'; },
    get abierta() { return pag !== null && !this.afuera; },
    cerrar() { obsequia = compra = pideMail = null; otro = grande = logro = entraLogro = null; eligeLogros = false; terminos = false; arrepiente = null; if (cartelito) cartelito.remove(); tienda.soltar(); tienda.dejar(); if (pag !== null && pag !== 'alta') { pag = null; limpiar(); enlace = null; } },
    // De vuelta de mirar una partida: la lista sigue como estaba, con esa abierta.
    alHistorial() { if (cuenta.yo) pag = 'historial'; },
    // Escape: cierra lo de más arriba.
    volver() { if (terminos || arrepiente || preguntaCurso()) { ACCIONES.soltar(); clic(); return; } if (this.afuera || this.frena) return; if (this.hayEncima) ACCIONES.soltar(); else ir(null); clic(); },
    get hayEncima() { return !!(preguntaCurso() || terminos || arrepiente || obsequia || compra || pideMail || grande || logro || entraLogro || eligeLogros || otro || tienda.encima()); },
    // Todavía no aceptó los términos: nada se puede usar hasta que responda.
    get frena() { return faltaAceptar(); },
    encima: () => (cuenta.yo ? tienda.encima() + (obsequia ? htmlElegirObsequio(obsequia, { bt, esc, ocupado, mensajes }) : '') + htmlMail() + htmlCompra() + htmlOtro() + (eligeLogros ? ventanaElegir(cuenta.yo.logros || [], cuenta.yo.distintivos || []) : '') + (logro ? htmlLogro(logro.id, logro.propia ? cuenta.yo.distintivos || [] : null, logro.propia && !(cuenta.yo.logros || []).includes(logro.id), !logro.propia && oculto(logro.id, cuenta.yo.logros), logro.propia && (cuenta.yo.avances || {})[logro.id]) : '') + (entraLogro ? htmlCambiar(entraLogro, cuenta.yo.distintivos || []) : '') + htmlFoto() + htmlCurso() : '') + htmlArrepentir() + htmlTerminos(),
    get curso() { return curso; }, castigo, mirado() { if (curso) cursoVisto = curso.llave; curso = null; forzada = rindo = false; },
    // Quiere entrar a otra partida con una pendiente. Devuelve si hay que frenarlo. La que quedó contra bots solo frena a otra contra bots.
    ocupada(conBots = false) { if (!curso || (curso.bots && !conBots)) return false; forzada = true; clic(); pintar(); return true; },
    // El servidor dijo que hay una y acá no se sabía.
    async ocupado() { await traerAvisos(); this.ocupada(); },
    dejo() { dejada = true; setTimeout(traerAvisos, 900); },
    // Ya se le preguntó y dijo que no: queda a mano en el inicio.
    tirita: () => (curso && !preguntaCurso() ? `<button class="tirita" data-a="volversala"><b>Tenés una partida en curso</b><span>${esc(curso.nombre)}</span><u>Volver a entrar</u></button>` : ''),
    // Algo que no se pudo hacer con un amigo: se dice en su lista.
    decir(texto) { if (!cuenta.yo) return; if (!otro && pag !== 'amigos') ir('amigos'); error = texto; pintar(); },
    esAmigo: usuario => !!usuario && !!amigos && amigos.amigos.some(j => j.usuario === usuario),
    traerAmigos() { if (cuenta.yo && !amigos) pedir('amigos').then(d => { amigos = d; }, () => {}); },
    avisar: traerAvisos, htmlSumar, get nuevos() { return tienda.nuevos; },
    // Se abre la ventana para sumar gente a la mesa.
    async sumar() { soltarSugeridos(); hallados = null; limpiar(); try { amigos = await pedir('amigos'); } catch (e) { amigos = amigos || { amigos: [], recibidas: [], enviadas: [] }; error = e.message; } pintar(); },
    // Quién espera que el anfitrión lo deje entrar.
    pedido: p => `<li style="--c:${COLORES[p.color].color}">${hexa(rostro(p))}<span><b>${esc(p.nombre)}</b><small>${p.partidas ? veces(p.partidas, 'partida jugada', 'partidas jugadas') : 'Todavía no jugó ninguna partida'}. ${bt(`ver:${p.usuario}`, 'Ver perfil')}</small></span><div><button class="avanzar" data-a="admitir" data-v="${p.asiento}:si">Aceptar</button><button class="enlace" data-a="admitir" data-v="${p.asiento}:no">Rechazar</button></div></li>`,
    // Esquina de la portada: el retrato con el nombre y el polvo que hay.
    boton() {
      const yo = cuenta.yo;
      return `${bt('tienda', polvo(yo.hexans), 'enlace irtienda', 'title="Tu polvo de hextorium. Tocá para ir a la tienda." aria-label="Tenés ' + yo.hexans + ' de polvo de hextorium"')}<button class="barratienda" data-a="cuenta" data-v="tienda" title="Tienda">${icono('tienda')}<span>Tienda</span></button><button class="barratienda deamigos" data-a="cuenta" data-v="amigos" title="Amigos" aria-label="Amigos${presentes.piden ? `, ${veces(presentes.piden, 'solicitud', 'solicitudes')} sin responder` : presentes.estan ? `, ${veces(presentes.estan, 'conectado', 'conectados')}` : ''}">${icono('gente')}<span>Amigos</span>${presentes.piden ? `<i class="piden">${presentes.piden}</i>` : presentes.estan ? `<i>${presentes.estan}</i>` : ''}</button><button class="campana${sinver ? ' hay' : ''}" data-a="cuenta" data-v="avisos" title="Avisos" aria-label="Avisos${sinver ? `, ${sinver} sin leer` : ''}">${icono('avisos')}${sinver ? `<i>${sinver}</i>` : ''}</button><button class="micuenta" data-a="cuenta" data-v="perfil" style="--c:${COLORES[yo.color].color}" title="Tu perfil" aria-label="Tu cuenta: ${esc(yo.nombre)}${yo.presencia ? `, ${PRESENCIAS.find(x => x[0] === yo.presencia)[1].toLowerCase()}` : ''}">${hexa(rostro(yo))}${yo.presencia ? `<i class="mipunto p-${yo.presencia}"></i>` : ''}<b>${esc(yo.nombre)}</b></button>`;
    },
    tocar(v, b) { const i = v.indexOf(':'), que = i < 0 ? v : v.slice(0, i), dato = i < 0 ? undefined : v.slice(i + 1); clic(); if (ACCIONES[que]) ACCIONES[que](dato, b); else ir(v); },
    escribir,
    enviar(f) { const fn = ENVIOS[f.dataset.forma], d = Object.fromEntries(new FormData(f)); if (fn) hacer(() => fn(d)); },
    // La pantalla de acceso: el nombre del juego y el formulario, sobre la escena de la portada.
    htmlAcceso() {
      const x = pag === 'alta' ? htmlAlta() : htmlEntrar();
      return `<div class="portada tapa acceso" data-pag="acceso-${pag === 'alta' ? 'alta' : modo}-${forma}"><section class="titular"><h1>Hextorium</h1><p>${x.lema}</p></section>
        <section class="entrada">${mensajes()}${x.cuerpo}${x.pie ? `<div class="piecita">${x.pie}</div>` : ''}${x.abajo || ''}<p class="piedetexto">${bt('leer', 'Términos y condiciones')}${EN_APP ? '<a class="enlace" href="/privacidad.html" target="_blank" rel="noopener">Privacidad</a>' : ''}${botonArrepentir()}</p></section></div>${htmlArrepentir()}${htmlTerminos()}`;
    },
    // La ventana grande de la cuenta, con todo adentro, y lo que se abra encima.
    html() {
      if (!this.abierta) return this.encima();
      // Amigos y avisos se abren desde arriba, en un panel propio al costado.
      if (pag === 'amigos' || pag === 'avisos') return `<div class="velo lateral" data-a="cuenta" data-v="ir"><div class="salon ventana suelta" data-ventana="cuenta-${pag}-${forma}" role="dialog" aria-modal="true" aria-label="${TITULOS[pag]}" data-a="nada" style="--c:${COLORES[cuenta.yo.color].color}"><header><h2>${TITULOS[pag]}</h2><button class="cerrarx" data-a="cuenta" data-v="ir" aria-label="Cerrar">×</button></header><div class="vrollo ${pag}" tabindex="-1">${this.encima() ? '' : mensajes()}${CUERPOS[pag]()}</div></div></div>${this.encima()}`;
      const yo = cuenta.yo, n = (yo.repetidos || []).reduce((s, r) => s + r.n, 0);
      const solapa = (k, x, marca = '') => `<button class="${pag === k ? 'on' : ''}" ${pag === k ? 'aria-current="page"' : ''} data-a="cuenta" data-v="${k}">${icono(k)}<span>${x}</span>${marca}</button>`;
      return `<div class="velo" data-a="cuenta" data-v="ir"><div class="salon ventana" data-ventana="cuenta-${pag}-${forma}" role="dialog" aria-modal="true" aria-label="${TITULOS[pag]}" data-a="nada" style="--c:${COLORES[yo.color].color}">
        <aside><div class="quiensoy">${botonFoto(yo, true)}<div><b>${esc(yo.nombre)}</b><small>${yo.rol === 'admin' ? 'Administrador' : `Juega desde ${mesAno.format(yo.creado)}`}</small></div></div>
          <p class="saldo" title="Tu polvo de hextorium">${polvo(yo.hexans)}</p>
          <nav aria-label="Secciones">${solapa('perfil', 'Perfil')}${solapa('historial', 'Historial')}${yo.logros ? solapa('logros', 'Logros') : ''}${solapa('coleccion', 'Colección', tienda.nuevos ? `<em title="${veces(tienda.nuevos, 'objeto nuevo', 'objetos nuevos')}">${tienda.nuevos}</em>` : n ? `<em title="${veces(n, 'repetido', 'repetidos')} para convertir">${n}</em>` : '')}${solapa('cofres', 'Cofres', yo.cofres ? `<em title="${veces(yo.cofres, 'cofre', 'cofres')} para abrir">${yo.cofres}</em>` : '')}${solapa('tienda', 'Tienda')}
            <i></i>${solapa('ajustes', 'Ajustes')}${yo.rol === 'admin' ? solapa('accesos', 'Accesos') : ''}<button data-a="cuenta" data-v="salir">${icono('salir')}<span>Cerrar sesión</span></button></nav></aside>
        <header><h2>${TITULOS[pag]}</h2><button class="cerrarx" data-a="cuenta" data-v="ir" aria-label="Cerrar">×</button></header>
        <div class="vrollo ${pag}" tabindex="-1">${this.encima() ? '' : mensajes()}${CUERPOS[pag]()}</div></div></div>${this.encima()}`;
    },
  };
}
