// La cuenta del jugador en este navegador: sesión, pedidos al servidor y las pantallas de entrar, perfil, historial,
// tienda y accesos. Es una beta cerrada: no hay registro, se entra con un enlace de alta que pasa un administrador.
// Para jugar hay que haber entrado: sin sesión solo se ve la pantalla de acceso. Todo lo demás se abre en una ventana grande sobre el menú.

import { API } from './red.js';
import { CIVS, COLORES, COLOR_DE_CIV } from './juego/consts.js';
import { ventana, polvo } from './ventana.js';
import { icono } from './iconos.js';
import { OBJETOS } from './juego/catalogo.js';
import { hay3d } from './vista/estante.js';
import { crearTienda, describir, retratoObjeto, mostrarPolvo, copiarObjeto } from './tienda.js';
import { repetirEscaparate } from './vista/escaparate.js';
import { elegidos } from './vista/skins.js';
import { RETRATOS } from './vista/retratos.js';

const LLAVE = 'imperios-cuenta', COLA = 'imperios-resultados';
const leer = (k, si) => { try { return JSON.parse(localStorage.getItem(k)) ?? si; } catch { return si; } };
const guardar = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

let sesion = leer(LLAVE, null); // { token, yo }
if (!sesion || !sesion.token || !sesion.yo || !CIVS[sesion.yo.civ] || !COLORES[sesion.yo.color]) sesion = null;
if (sesion) sesion.yo = { hexans: 0, sinleg: 0, objetos: [], repetidos: [], skins: null, ...sesion.yo };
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
export const cuenta = {
  get yo() { return sesion && sesion.yo; },
  get token() { return sesion && sesion.token; },
  // Al abrir el juego se confirma que la sesión siga valiendo. Sin conexión se la da por buena.
  async empezar(aviso, premio) {
    alCambiar = aviso; alPremio = premio;
    if (!sesion) return;
    try { const d = await pedir('yo'); if (sesion) ponerSesion({ ...sesion, yo: d.yo }); mandarCola(); } catch { /* pedir ya la cerró si venció */ }
  },
  tiene: id => !!sesion && sesion.yo.objetos.includes(id),
  // El servidor ya anotó una partida de sala: se trae el saldo nuevo.
  async cobrar() { try { ponerYo((await pedir('yo')).yo, true); } catch { /* se verá al volver a entrar */ } },
  // Lo que se lleva puesto queda en la cuenta. Se ve enseguida; el servidor descarta lo que no sea propio.
  async vestir(skins) {
    if (!sesion) return;
    const turno = ++vestidas;
    ponerSesion({ ...sesion, yo: { ...sesion.yo, skins } });
    try { const d = await pedir('vestir', { skins }); if (turno === vestidas) ponerYo(d.yo); } catch { /* queda puesto acá; se vuelve a mandar con el próximo cambio */ }
  },
  // Resultado de una partida contra bots.
  registrar(r) {
    if (!sesion) return;
    const clave = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
    guardar(COLA, [...leer(COLA, []), { clave, de: sesion.yo.usuario, r }].slice(-30));
    mandarCola();
  },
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

// puesto(grupo): variante que se lleva puesta. poner(grupo, variante): se la pone. jugarCon(civ): la elige para jugar.
export function crearPantallasCuenta({ pintar, hexa, foto, clic, suena, bloqueada, puesto, poner, jugarCon }) {
  // pag: null (cerrada), 'alta' (creando la cuenta), 'perfil', 'historial', 'coleccion', 'tienda', 'ajustes' o 'accesos'.
  // cuales: qué partidas se ven en el historial (null: todas).
  let cuales = null, pag = null, forma = 0, error = '', aviso = '', ocupado = false, est = null, hist = null, gente = null, enlace = null, invitado = null;
  // Otro jugador: null, { usuario, d } con su perfil, o { busca } con el buscador.
  let otro = null;
  // La foto de alguien, en grande: { quien, nombre, propia }.
  let grande = null;
  // El enlace de alta viene detrás del #, que no viaja al servidor ni queda en sus registros.
  let alta = (location.hash.match(/^#alta=([\w-]{16,64})$/) || [])[1] || null;
  if (alta) { pag = 'alta'; history.replaceState(null, '', location.pathname + location.search); setTimeout(traer); }

  const limpiar = () => { error = ''; aviso = ''; };
  const bt = (v, texto, clase = 'enlace', extra = '') => `<button class="${clase}" data-a="cuenta" data-v="${v}" ${extra}>${texto}</button>`;
  const mensajes = () => (error ? `<p class="avisosala" role="alert">${esc(error)}</p>` : '') + (aviso ? `<p class="avisobien" role="status">${esc(aviso)}</p>` : '');
  const tienda = crearTienda({ yo: () => cuenta.yo, puesto, bt, ocupado: () => ocupado, mensajes });
  async function hacer(fn) {
    if (ocupado) return;
    ocupado = true; limpiar(); pintar();
    try { await fn(); } catch (e) { error = e.message; }
    ocupado = false;
    pintar();
  }
  async function traer() {
    const esta = pag;
    try {
      if (esta === 'perfil') est = (await pedir('perfil')).est;
      else if (esta === 'historial') { const de = cuales, d = await pedir('historial', { cuales: de }); if (de !== cuales) return; hist = d; }
      else if (esta === 'accesos') gente = (await pedir('usuarios')).usuarios;
      else if (esta === 'alta' && !invitado) invitado = await pedir('altaver', { alta });
      else return;
    } catch (e) { if (pag === esta) error = e.message; }
    if (pag === esta) pintar();
  }
  function ir(a) {
    limpiar(); forma++; enlace = null; otro = null; tienda.soltar();
    pag = cuenta.yo ? a || null : null;
    pintar(); traer();
  }
  async function visitar(usuario) {
    limpiar(); otro = { usuario, d: null, busca: otro && otro.busca }; const este = otro; pintar();
    try { const d = await pedir('ficha', { usuario }); if (otro === este) este.d = d; } catch (e) { if (otro === este) error = e.message; }
    if (otro === este) pintar();
  }
  async function buscar(texto) {
    limpiar(); otro = { busca: { texto, lista: otro && otro.busca ? otro.busca.lista : null } }; const este = otro; pintar();
    try { const d = await pedir('jugadores', { texto }); if (otro === este) este.busca.lista = d.jugadores; } catch (e) { if (otro === este) error = e.message; }
    if (otro === este) pintar();
  }
  const entro = d => { est = null; hist = null; ponerSesion({ token: d.token, yo: d.yo }); mandarCola(); ir(null); };

  const ENVIOS = {
    entrar: async f => entro(await pedir('entrar', { usuario: f.usuario, clave: f.clave })),
    alta: async f => {
      if (f.clave !== f.repetida) throw new Error('Las dos claves no son iguales.');
      entro(await pedir('alta', { alta, nombre: f.nombre, clave: f.clave })); alta = null;
    },
    buscar: async f => buscar(f.texto),
    nombre: async f => { const d = await pedir('editar', { nombre: f.nombre }); ponerYo(d.yo); aviso = 'Nombre guardado.'; },
    clave: async f => {
      if (f.nueva !== f.repetida) throw new Error('Las dos claves nuevas no son iguales.');
      await pedir('clave', { actual: f.actual, nueva: f.nueva }); forma++; aviso = 'Clave cambiada. Se cerraron tus otras sesiones.';
    },
    invitar: async f => { const d = await pedir('invitar', { usuario: f.usuario }); gente = d.usuarios; enlace = d; forma++; },
  };
  const ACCIONES = {
    ir,
    salir: () => hacer(async () => { try { await pedir('salir'); } catch { /* igual se cierra acá */ } ponerSesion(null); est = hist = gente = null; pag = null; }),
    mas: () => hacer(async () => { const d = await pedir('historial', { antes: hist.lista.at(-1).id, cuales }); hist = { lista: [...hist.lista, ...d.lista], mas: d.mas }; }),
    civ: v => hacer(async () => { const d = await pedir('editar', { civ: v, color: COLOR_DE_CIV[v] }); ponerYo(d.yo); if (puesto('retrato')) poner('retrato', null); }),
    cuales: v => { cuales = v || null; hist = null; limpiar(); pintar(); traer(); },
    convertir: v => hacer(async () => { const foto = copiarObjeto(v), d = await pedir('convertir', v ? { objetos: [v] } : { todos: true }); ponerYo(d.yo); suena('magia', 0.45); const suma = d.hechos.reduce((s, x) => s + x.polvo, 0); if (!mostrarPolvo(suma, foto)) aviso = `Listo: sumaste ${suma.toLocaleString('es-AR')} de polvo de hexarium.`; }),
    enlace: v => hacer(async () => { const d = await pedir('enlace', { id: +v }); gente = d.usuarios; enlace = d; }),
    suspender: v => hacer(async () => { gente = (await pedir('activar', { id: +v, si: false })).usuarios; enlace = null; }),
    activar: v => hacer(async () => { gente = (await pedir('activar', { id: +v, si: true })).usuarios; }),
    local: () => hacer(async () => entro(await pedir('local'))),
    ver: v => visitar(v),
    gente: () => buscar(''),
    foto: () => { const j = otro && otro.d ? otro.d.jugador : null, u = j || cuenta.yo; grande = { quien: rostro(u), nombre: u.nombre, color: u.color, propia: !j }; pintar(); },
    retratar: () => { grande = null; ir('ajustes'); },
    soltar: () => { limpiar(); if (grande) grande = null; else if (tienda.soltar()) { /* se cerró la hoja de la tienda */ } else if (otro && otro.busca && otro.usuario) otro = { busca: otro.busca }; else otro = null; pintar(); },
    // Tienda y colección.
    estante: v => { tienda.estante(v); pintar(); },
    retratos: () => { ir('coleccion'); tienda.estante('retrato'); tienda.crear(true); pintar(); },
    crear: v => { tienda.crear(v === 'si'); pintar(); },
    objeto: v => { limpiar(); tienda.ver(v); pintar(); },
    parte: v => { tienda.parte(v); pintar(); },
    repetir: () => repetirEscaparate(),
    oir: v => { tienda.oir(v, pintar); pintar(); },
    hoja: v => { limpiar(); tienda.abrir(v); pintar(); if (v === 'movidas') { tienda.movidas = null; pedir('movimientos').then(d => { tienda.movidas = d.lista; pintar(); }, e => { error = e.message; pintar(); }); } },
    comprar: v => hacer(async () => { ponerYo((await pedir('comprar', { objeto: v })).yo); suena('monumento', 0.5); aviso = 'Listo, ya es tuyo.'; }),
    poner: v => { const [g, x] = v.split(':'); limpiar(); poner(g, x || null); pintar(); },
    jugarcon: v => { ir(null); jugarCon(v); },

    cofre: () => hacer(async () => {
      for (let sigue = true; sigue;) { const d = await pedir('cofre'); ponerYo(d.yo); sigue = await tienda.revelar(d.salen, suena, async objetos => ponerYo((await pedir('convertir', { objetos })).yo)); }
    }),
    irentrar: () => { alta = null; ir(null); },
    reintentar: () => { limpiar(); pintar(); traer(); },
    async copiar(v, b) {
      const campo = document.getElementById('enlacealta');
      let ok = false;
      try { await navigator.clipboard.writeText(campo.value); ok = true; } catch { campo.focus(); campo.select(); try { ok = document.execCommand('copy'); } catch { /* queda seleccionado */ } }
      b.textContent = ok ? 'Copiado' : 'Copialo a mano';
    },
  };

  // ---- HTML

  const campo = (id, nombre, texto, mas = '') => `<label for="${id}">${texto}</label><input id="${id}" name="${nombre}" required ${mas}>`;
  const enviar = (texto, clase = 'avanzar') => `<button class="${clase}" type="submit" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Un momento' : texto}</button>`;
  const cargando = que => error ? `<section class="espera"><p>No se pudo traer ${que}.</p>${bt('reintentar', 'Probar de nuevo', 'borde')}</section>` : `<section class="espera"><div class="ruedita"></div><p role="status">Buscando ${que}</p></section>`;

  const htmlEntrar = () => ({
    lema: 'Fundá pueblos, abrí caminos y quedate con la isla.',
    cuerpo: `<form id="fentrar" data-forma="entrar"><h2>Entrá para jugar</h2>
      ${campo('cusuario', 'usuario', 'Usuario', 'autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="40"')}
      ${campo('cclave', 'clave', 'Clave', 'type="password" autocomplete="current-password" maxlength="200"')}</form>
      <p class="nota">Es una beta cerrada: se entra con invitación. Si te olvidaste la clave, pedile un enlace nuevo a quien te invitó.</p>${EN_CASA ? `<section class="encasa"><h3>Estás en tu computadora</h3><p>Podés entrar como administrador sin clave, para probar la tienda y los cofres. Esto no existe en internet.</p>${bt('local', 'Entrar como administrador local', 'borde', ocupado ? 'disabled' : '')}</section>` : ''}`,
    pie: `<button class="avanzar grande" type="submit" form="fentrar" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Entrando' : 'Entrar'}</button>`,
  });
  function htmlAlta() {
    const base = { lema: 'Tu lugar está reservado. Falta que elijas tu clave.' };
    if (!invitado) return { ...base, cuerpo: cargando('tu invitación'), pie: bt('irentrar', 'Ya tengo cuenta') };
    return {
      ...base,
      cuerpo: `<form id="falta" data-forma="alta"><h2>${invitado.nueva ? 'Creá tu cuenta' : 'Elegí una clave nueva'}</h2>
        <input type="text" name="usuario" autocomplete="username" value="${esc(invitado.usuario)}" readonly hidden>
        ${campo('anombre', 'nombre', 'Cómo te ven los demás', `maxlength="16" autocomplete="nickname" value="${esc(invitado.nombre)}"`)}
        ${campo('aclave', 'clave', 'Clave, de 8 caracteres o más', 'type="password" autocomplete="new-password" minlength="8" maxlength="200"')}
        ${campo('arepe', 'repetida', 'Repetí la clave', 'type="password" autocomplete="new-password" minlength="8" maxlength="200"')}</form>
        <p class="nota">Vas a entrar con el usuario <b>${esc(invitado.usuario)}</b>.</p>`,
      pie: `<button class="avanzar grande" type="submit" form="falta" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Guardando' : 'Guardar y entrar'}</button>`,
    };
  }

  const puestos = (skins, vacio) => { const l = elegidos(skins).filter(x => OBJETOS[`${x.que}:${x.v.id}`]); return l.length ? `<ul class="puestos">${l.map(x => `<li>${retratoObjeto(`${x.que}:${x.v.id}`)}<span><b>${x.v.nombre}</b><small>${describir(`${x.que}:${x.v.id}`).tipo}</small></span></li>`).join('')}</ul>` : `<p class="vacio">${vacio}</p>`; };
  const botonFoto = (u, propia) => `<button class="verfoto" data-a="cuenta" data-v="foto" style="--c:${COLORES[u.color].color}" title="Ver la foto en grande" aria-label="${propia ? 'Ver tu foto en grande' : `Ver la foto de ${esc(u.nombre)} en grande`}">${hexa(rostro(u))}</button>`;
  // La foto en grande: el retrato, vivo y en 3D; la cara de un imperio, con su ilustración entera.
  function htmlFoto() {
    if (!grande) return '';
    const { quien, nombre, propia, color } = grande, r = quien.startsWith('r:') ? quien.slice(2) : null, que = r ? RETRATOS.find(x => x.id === r).nombre : CIVS[quien].nombre;
    const cuadro = !r ? foto(`/facciones/${quien}.jpeg`, 'lam') : hay3d() ? `<div class="lienzo3d" data-objeto="retrato:${r}" data-parte="" tabindex="0" role="img" aria-label="${que} en 3D. Con las flechas se da vuelta."><i class="ruedita" aria-hidden="true"></i></div>` : `<img src="/retratos/${r}.webp" alt="">`;
    return ventana({ id: `foto-${quien}`, titulo: esc(nombre), clase: 'fotogrande', cerrar: ['cuenta', 'soltar'],
      arriba: `<div class="retratazo${r ? '' : ' imperio'}" style="--c:${COLORES[color].color}">${cuadro}</div>`, cuerpo: `<p>${que}</p>`, pie: propia ? bt('retratar', 'Cambiar retrato', '') : '' });
  }
  function htmlPerfil() {
    const yo = cuenta.yo;
    return `<section class="mifoto">${botonFoto(yo, true)}<div><h3>${esc(yo.nombre)}</h3><p>${yo.rol === 'admin' ? 'Administra la beta' : `Juega desde ${mesAno.format(yo.creado)}`}</p><p class="acciones">${bt('foto', 'Ver en grande')}${bt('ajustes', 'Cambiar retrato')}</p></div></section>${est ? htmlCifras(est) : cargando('tus partidas')}<section><h3>Lo que llevás puesto${bt('coleccion', 'Cambiar')}</h3>${puestos(yo.skins, yo.objetos.length ? 'Todo original. En tu colección hay cosas para ponerte.' : 'Todo original. Lo que consigas en los cofres lo vas a ver acá.')}</section>`;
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
      <section><h3>Logros al terminar</h3><ul class="medallas">${Object.entries(NOMBRE_LOGRO).map(([k, n]) => `<li>${foto(`/bonos/${k}-${propio ? cuenta.yo.civ : otro.d.jugador.civ}.jpeg`, 'lam')}<b>${est.logros[k]}</b><small>${n}</small></li>`).join('')}</ul></section>`;
  }

  const FILTROS = [['', 'Todas'], ['ganadas', 'Ganadas'], ['sala', 'Con amigos'], ['bots', 'Contra bots']];
  function htmlHistorial() {
    const filtro = `<div class="estantes" role="group" aria-label="Qué partidas ver">${FILTROS.map(([k, n]) => `<button class="${k === (cuales || '') ? 'on' : ''}" aria-pressed="${k === (cuales || '')}" data-a="cuenta" data-v="cuales:${k}">${n}</button>`).join('')}</div>`;
    if (!hist) return filtro + cargando('tu historial');
    if (!hist.lista.length) return `${filtro}<section class="espera"><h3>${cuales ? 'Ninguna de estas todavía' : 'Sin partidas todavía'}</h3><p>${cuales === 'ganadas' ? 'Cuando ganes una partida la vas a ver acá.' : 'Acá queda cada partida que termines: quiénes jugaron, con qué llegó cada uno y cuánto polvo te dejó.'}</p></section>`;
    return `${filtro}${htmlCronica(hist.lista)}${hist.mas ? `<p class="centro">${bt('mas', 'Ver más', 'borde', ocupado ? 'disabled' : '')}</p>` : ''}`;
  }
  const nombreDe = j => (j.bot ? esc(j.nombre) : `<b>${esc(j.nombre)}</b>`);
  // En una o dos frases, cómo terminó la partida para quien la mira.
  function relato(p, mio, propio) {
    const primero = p.jugadores.find(j => j.gano), segundo = p.jugadores.find(j => !j.gano), con = j => (j.nombre === CIVS[j.civ].nombre ? nombreDe(j) : `${nombreDe(j)}, con ${CIVS[j.civ].nombre}`);
    const n = Math.abs(primero.puntos - (mio.gano ? segundo.puntos : mio.puntos)), pts = veces(n, 'punto', 'puntos'), logros = mio.logros.map(k => NOMBRE_LOGRO[k]);
    const y = logros.length ? ` ${propio ? 'Terminaste' : 'Terminó'} con ${lista(logros)}.` : '';
    if (mio.abandono) return `${propio ? 'Dejaste' : 'Dejó'} la partida antes del final. La ganó ${con(primero)}.`;
    if (mio.gano) return `${propio ? 'Le sacaste' : 'Le sacó'} ${pts} a ${con(segundo)}.${y}`;
    return `Ganó ${con(primero)}. ${n ? `${propio ? 'Quedaste' : 'Quedó'} a ${pts}.` : `${propio ? 'Terminaste' : 'Terminó'} con los mismos puntos.`}${y}`;
  }
  const OBRAS = [['ciudades', 'ciudad', 'ciudades'], ['pueblos', 'pueblo', 'pueblos'], ['caminos', 'camino', 'caminos'], ['reliquias', 'reliquia', 'reliquias'], ['caballeros', 'caballero', 'caballeros']];
  const tiempo = s => (s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min` : `${Math.round(s / 60)} min`);
  // propio: el historial de quien mira; si no, el de otro jugador.
  function htmlCronica(partidas, propio = true) {
    return `<ol class="cronica">${partidas.map(p => {
      const puesto = p.jugadores.findIndex(j => j.yo), mio = p.jugadores[puesto], gane = !!mio.gano && !mio.abandono, tope = Math.max(p.meta, ...p.jugadores.map(j => j.puntos));
      const datos = [p.modo === 'sala' ? 'Con amigos' : 'Contra bots', `A ${p.meta} puntos`, ...(p.segundos >= 60 ? [`Duró ${tiempo(p.segundos)}`] : []), ...(p.turnos ? [veces(p.turnos, 'turno', 'turnos')] : [])];
      return `<li class="${gane ? 'gane' : ''}"><header>${hexa(mio.civ, '', `background:${mio.color ? COLORES[mio.color].color : CIVS[mio.civ].color}`)}<div><b>${mio.abandono ? (propio ? 'Te fuiste antes' : 'Se fue antes') : !propio && !puesto ? 'Ganó' : PUESTO[puesto]}<i> con ${CIVS[mio.civ].nombre}</i></b>
          <time datetime="${new Date(p.fin).toISOString()}">${fechaLarga.format(p.fin)}</time></div>${p.polvo ? `<span class="dejo" title="Polvo de hexarium que te dejó">+${polvo(p.polvo)}</span>` : ''}</header>
        <p>${relato(p, mio, propio)}</p>
        <ol class="tabla">${p.jugadores.map((j, i) => {
          const obra = j.obra ? OBRAS.filter(([k]) => j.obra[k]).map(([k, u, v]) => veces(j.obra[k], u, v)) : [];
          return `<li class="${j.yo ? 'yo' : ''}" style="--c:${j.color ? COLORES[j.color].color : CIVS[j.civ].color}"><i class="pos">${i + 1}</i>${hexa(j.civ)}<div><b>${!j.yo && j.usuario && j.usuario !== cuenta.yo.usuario ? bt(`ver:${j.usuario}`, esc(j.nombre), 'enlace quienes', `title="Ver el perfil de ${esc(j.nombre)}"`) : j.yo && propio ? 'Vos' : esc(j.nombre)}</b> <span>${j.nombre === CIVS[j.civ].nombre ? 'Bot' : CIVS[j.civ].nombre}${j.abandono ? ', se fue antes' : ''}</span>
            ${obra.length || j.logros.length ? `<small>${[...j.logros.map(k => `<em>${NOMBRE_LOGRO[k]}</em>`), lista(obra)].filter(Boolean).join(' ')}</small>` : ''}<i class="victorias" aria-hidden="true"><i style="width:${Math.round(j.puntos / tope * 100)}%"></i></i></div><strong>${j.puntos}<span class="oculto"> puntos</span></strong></li>`; }).join('')}</ol>
        <ul class="datos">${datos.map(x => `<li>${x}</li>`).join('')}</ul></li>`;
    }).join('')}</ol>`;
  }

  // Encima de cualquier pantalla: el perfil de otro jugador o el buscador.
  function htmlOtro() {
    if (!otro) return '';
    if (otro.usuario) {
      const d = otro.d, vuelve = otro.busca ? bt('soltar', 'Volver a la lista', '') : '';
      if (!d) return ventana({ id: 'otro', titulo: 'Jugador', cerrar: ['cuenta', 'soltar'], cuerpo: error ? mensajes() : '<div class="espera"><div class="ruedita"></div><p role="status">Buscando su perfil</p></div>', pie: vuelve });
      const j = d.jugador;
      return ventana({ id: `otro-${otro.usuario}`, titulo: esc(j.nombre), clase: 'fichaotro', cerrar: ['cuenta', 'soltar'], pie: vuelve,
        cuerpo: `<div class="quienes2" style="--c:${COLORES[j.color].color}">${botonFoto(j, false)}<p>Usuario <b>${esc(j.usuario)}</b><br>Prefiere a ${CIVS[j.civ].nombre}, y juega desde ${mesAno.format(j.creado)}.<br>Tiene ${j.objetos} de ${Object.keys(OBJETOS).length} objetos de la colección.</p></div>
          ${htmlCifras(d.est, false)}<section><h3>Lo que lleva puesto</h3>${puestos(j.skins, 'Todo original.')}</section>
          ${d.hist.length ? `<section><h3>Últimas partidas</h3>${htmlCronica(d.hist, false)}</section>` : ''}` });
    }
    const b = otro.busca;
    return ventana({ id: 'gente', titulo: 'Jugadores', clase: 'chica', cerrar: ['cuenta', 'soltar'],
      arriba: `<form class="buscador" data-forma="buscar"><input id="qtexto" name="texto" maxlength="20" autocomplete="off" placeholder="Nombre o usuario" aria-label="Nombre o usuario" value="${esc(b.texto)}"><button type="submit" class="avanzar">Buscar</button></form>`,
      cuerpo: `${mensajes()}${!b.lista ? '<div class="espera"><div class="ruedita"></div></div>' : b.lista.length ? `<ul class="gente">${b.lista.map(j => `<li><button data-a="cuenta" data-v="ver:${j.usuario}" style="--c:${COLORES[j.color].color}">${hexa(rostro(j))}<span><b>${esc(j.nombre)}</b><small>${j.usuario === cuenta.yo.usuario ? 'Sos vos' : veces(j.partidas, 'partida', 'partidas')}</small></span></button></li>`).join('')}</ul>` : `<p>${b.texto ? 'No hay nadie con ese nombre.' : 'Todavía no hay otros jugadores.'}</p>`}` });
  }

  function htmlAjustes() {
    const yo = cuenta.yo, lleva = puesto('retrato');
    return `<form data-forma="nombre"><h3>Cómo te ven</h3>${campo('ynombre', 'nombre', 'Nombre', `maxlength="16" autocomplete="nickname" value="${esc(yo.nombre)}"`)}${enviar('Guardar nombre', 'borde')}</form>
      <section class="mirostro"><h3>Retrato${bt('retratos', 'Conseguir más')}</h3><div class="retratos" role="group" aria-label="Retrato">${Object.entries(CIVS).filter(([id]) => !bloqueada(id) || id === yo.civ).map(([id, c]) => { const va = id === yo.civ && !lleva; return `<button data-a="cuenta" data-v="civ:${id}" style="--c:${c.color}" class="${va ? 'on' : ''}" aria-pressed="${va}" aria-label="${c.nombre}" title="${c.nombre}">${hexa(id)}</button>`; }).join('')}
        ${RETRATOS.filter(r => cuenta.tiene(`retrato:${r.id}`)).map(r => `<button data-a="cuenta" data-v="poner:retrato:${r.id}" class="${r.id === lleva ? 'on' : ''}" aria-pressed="${r.id === lleva}" aria-label="${r.nombre}" title="${r.nombre}">${hexa(`r:${r.id}`)}</button>`).join('')}</div>
        <p class="nota">Es la cara que ven los demás en las salas, en las partidas y en tu perfil.</p></section>
      <form data-forma="clave"><h3>Cambiar la clave</h3><input type="text" name="usuario" autocomplete="username" value="${esc(yo.usuario)}" readonly hidden>
        ${campo('yactual', 'actual', 'Clave actual', 'type="password" autocomplete="current-password" maxlength="200"')}
        ${campo('ynueva', 'nueva', 'Clave nueva, de 8 caracteres o más', 'type="password" autocomplete="new-password" minlength="8" maxlength="200"')}
        ${campo('yrepe', 'repetida', 'Repetí la clave nueva', 'type="password" autocomplete="new-password" minlength="8" maxlength="200"')}${enviar('Cambiar clave', 'borde')}</form>`;
  }

  function htmlAccesos() {
    if (!gente) return cargando('los accesos');
    const estado = u => !u.activo ? 'Suspendido' : !u.lista ? 'Todavía no entró' : `${veces(u.partidas, 'partida', 'partidas')}${u.visto ? `, visto ${fecha.format(u.visto)}` : ''}`;
    return `<form data-forma="invitar"><h3>Invitar a la beta</h3>${campo('iusuario', 'usuario', 'Usuario, sin espacios', 'maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false"')}${enviar('Crear acceso', 'borde')}</form>
      ${enlace ? `<section class="invita"><h3>Enlace para ${esc(enlace.usuario)}</h3><div><input id="enlacealta" readonly value="${esc(`${location.origin}/#alta=${enlace.alta}`)}" aria-label="Enlace de alta"><button data-a="cuenta" data-v="copiar">Copiar</button></div>
        <small>Pasáselo solo a esa persona: con él elige su clave. Sirve una vez y vence en 7 días. No se vuelve a mostrar.</small></section>` : ''}
      <section><h3>Quiénes pueden entrar<span>${gente.length}</span></h3><ul class="admitidos">${gente.map(u => `<li class="${u.activo ? '' : 'baja'}" style="--c:${CIVS[u.civ].color}">${hexa(rostro(u))}<span><b>${esc(u.usuario)}</b><small>${estado(u)}</small></span>
        <span class="acc">${u.activo ? bt(`enlace:${u.id}`, u.lista ? 'Clave nueva' : 'Otro enlace', 'enlace', `aria-label="Enlace nuevo para ${esc(u.usuario)}"`) : ''}
        ${u.usuario === cuenta.yo.usuario ? '' : u.activo ? bt(`suspender:${u.id}`, 'Suspender', 'enlace', `aria-label="Suspender a ${esc(u.usuario)}"`) : bt(`activar:${u.id}`, 'Reactivar', 'enlace', `aria-label="Reactivar a ${esc(u.usuario)}"`)}</span></li>`).join('')}</ul></section>`;
  }

  const TITULOS = { perfil: 'Tu perfil', historial: 'Tus partidas', tienda: 'Tienda', coleccion: 'Tu colección', ajustes: 'Ajustes', accesos: 'Accesos a la beta' };
  const CUERPOS = { perfil: htmlPerfil, historial: htmlHistorial, tienda: tienda.htmlTienda, coleccion: tienda.htmlColeccion, ajustes: htmlAjustes, accesos: htmlAccesos };

  return {
    // Sin sesión, o con un enlace de alta abierto, no hay menú: solo la pantalla de acceso.
    get afuera() { return !cuenta.yo || pag === 'alta'; },
    get abierta() { return pag !== null && !this.afuera; },
    cerrar() { otro = grande = null; tienda.soltar(); if (pag !== null && pag !== 'alta') { pag = null; limpiar(); enlace = null; } },
    // Escape: cierra lo de más arriba.
    volver() { if (this.afuera) return; if (this.hayEncima) ACCIONES.soltar(); else ir(null); clic(); },
    get hayEncima() { return !!(grande || otro || tienda.encima()); },
    encima: () => (cuenta.yo ? tienda.encima() + htmlOtro() + htmlFoto() : ''),
    // Esquina de la portada: el retrato con el nombre y el polvo que hay.
    boton() {
      const yo = cuenta.yo;
      return `${bt('tienda', polvo(yo.hexans), 'enlace irtienda', 'title="Tu polvo de hexarium. Tocá para ir a la tienda." aria-label="Tienda. Tenés ' + yo.hexans + ' de polvo de hexarium"')}<button class="micuenta" data-a="cuenta" data-v="perfil" style="--c:${COLORES[yo.color].color}" title="Tu perfil" aria-label="Tu cuenta: ${esc(yo.nombre)}">${hexa(rostro(yo))}<b>${esc(yo.nombre)}</b></button>`;
    },
    tocar(v, b) { const i = v.indexOf(':'), que = i < 0 ? v : v.slice(0, i), dato = i < 0 ? undefined : v.slice(i + 1); clic(); if (ACCIONES[que]) ACCIONES[que](dato, b); else ir(v); },
    enviar(f) { const fn = ENVIOS[f.dataset.forma], d = Object.fromEntries(new FormData(f)); if (fn) hacer(() => fn(d)); },
    // La pantalla de acceso: el nombre del juego y el formulario, sobre la escena de la portada.
    htmlAcceso() {
      const x = pag === 'alta' ? htmlAlta() : htmlEntrar();
      return `<div class="portada tapa acceso" data-pag="acceso-${pag === 'alta' ? 'alta' : 'entrar'}-${forma}"><section class="titular"><h1>Hexarium</h1><p>${x.lema}</p></section>
        <section class="entrada">${mensajes()}${x.cuerpo}${x.pie ? `<div class="piecita">${x.pie}</div>` : ''}</section></div>`;
    },
    // La ventana grande de la cuenta, con todo adentro, y lo que se abra encima.
    html() {
      if (!this.abierta) return this.encima();
      const yo = cuenta.yo, n = (yo.repetidos || []).reduce((s, r) => s + r.n, 0);
      const solapa = (k, x, marca = '') => `<button class="${pag === k ? 'on' : ''}" ${pag === k ? 'aria-current="page"' : ''} data-a="cuenta" data-v="${k}">${icono(k)}<span>${x}</span>${marca}</button>`;
      return `<div class="velo" data-a="cuenta" data-v="ir"><div class="salon ventana" data-ventana="cuenta-${pag}-${forma}" role="dialog" aria-modal="true" aria-label="${TITULOS[pag]}" data-a="nada" style="--c:${COLORES[yo.color].color}">
        <aside><div class="quiensoy">${botonFoto(yo, true)}<div><b>${esc(yo.nombre)}</b><small>${yo.rol === 'admin' ? 'Administra la beta' : `Juega desde ${mesAno.format(yo.creado)}`}</small></div></div>
          <p class="saldo" title="Tu polvo de hexarium">${polvo(yo.hexans)}</p>
          <nav aria-label="Secciones">${solapa('perfil', 'Perfil')}${solapa('historial', 'Historial')}${solapa('coleccion', 'Colección', n ? `<em title="${veces(n, 'repetido', 'repetidos')} para convertir">${n}</em>` : '')}${solapa('tienda', 'Tienda')}
            <i></i><button data-a="cuenta" data-v="gente">${icono('gente')}<span>Jugadores</span></button>${solapa('ajustes', 'Ajustes')}${yo.rol === 'admin' ? solapa('accesos', 'Accesos') : ''}<button data-a="cuenta" data-v="salir">${icono('salir')}<span>Cerrar sesión</span></button></nav></aside>
        <header><h2>${TITULOS[pag]}</h2><button class="cerrarx" data-a="cuenta" data-v="ir" aria-label="Cerrar">×</button></header>
        <div class="vrollo ${pag}" tabindex="-1">${this.encima() ? '' : mensajes()}${CUERPOS[pag]()}</div></div></div>${this.encima()}`;
    },
  };
}
