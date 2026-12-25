// La cuenta del jugador en este navegador: sesión, pedidos al servidor y las pantallas de entrar, perfil, historial,
// tienda y accesos. Es una beta cerrada: no hay registro, se entra con un enlace de alta que pasa un administrador.
// Sin cuenta se juega igual; solo no se guardan los resultados.

import { API } from './red.js';
import { CIVS, COLORES, COLOR_DE_CIV } from './juego/consts.js';
import { ventana, hexans } from './ventana.js';
import { OBJETOS } from './juego/catalogo.js';
import { crearTienda, describir, retratoObjeto } from './tienda.js';
import { elegidos } from './vista/skins.js';

const LLAVE = 'imperios-cuenta', COLA = 'imperios-resultados';
const leer = (k, si) => { try { return JSON.parse(localStorage.getItem(k)) ?? si; } catch { return si; } };
const guardar = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

let sesion = leer(LLAVE, null); // { token, yo }
if (!sesion || !sesion.token || !sesion.yo || !CIVS[sesion.yo.civ] || !COLORES[sesion.yo.color]) sesion = null;
if (sesion) sesion.yo = { hexans: 0, sinleg: 0, objetos: [], skins: null, ...sesion.yo };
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
const mesAno = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' });
const PUESTO = ['Ganaste', 'Segundo puesto', 'Tercer puesto', 'Cuarto puesto'];
const veces = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// En la computadora donde corre el juego en desarrollo se entra como administrador sin clave (ver "local" en el servidor).
const EN_CASA = import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(location.hostname);

// puesto(grupo): variante que se lleva puesta. poner(grupo, variante): se la pone. jugarCon(civ): la elige para jugar.
export function crearPantallasCuenta({ pintar, hexa, foto, clic, suena, bloqueada, puesto, poner, jugarCon }) {
  // pag: null (portada), 'alta', 'entrar', 'perfil', 'historial', 'coleccion', 'tienda', 'ajustes' o 'accesos'.
  let pag = null, forma = 0, error = '', aviso = '', ocupado = false, est = null, hist = null, gente = null, enlace = null, invitado = null;
  // Otro jugador: null, { usuario, d } con su perfil, o { busca } con el buscador.
  let otro = null;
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
      else if (esta === 'historial') hist = await pedir('historial');
      else if (esta === 'accesos') gente = (await pedir('usuarios')).usuarios;
      else if (esta === 'alta' && !invitado) invitado = await pedir('altaver', { alta });
      else return;
    } catch (e) { if (pag === esta) error = e.message; }
    if (pag === esta) pintar();
  }
  function ir(a) {
    limpiar(); forma++; enlace = null; otro = null; tienda.soltar();
    pag = a && a !== 'alta' && !cuenta.yo ? 'entrar' : a || null;
    if (pag === 'entrar' && cuenta.yo) pag = 'perfil';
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
  const entro = d => { est = null; hist = null; ponerSesion({ token: d.token, yo: d.yo }); mandarCola(); ir('perfil'); };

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
    mas: () => hacer(async () => { const d = await pedir('historial', { antes: hist.lista.at(-1).id }); hist = { lista: [...hist.lista, ...d.lista], mas: d.mas }; }),
    civ: v => hacer(async () => { const d = await pedir('editar', { civ: v, color: COLOR_DE_CIV[v] }); ponerYo(d.yo); }),
    enlace: v => hacer(async () => { const d = await pedir('enlace', { id: +v }); gente = d.usuarios; enlace = d; }),
    suspender: v => hacer(async () => { gente = (await pedir('activar', { id: +v, si: false })).usuarios; enlace = null; }),
    activar: v => hacer(async () => { gente = (await pedir('activar', { id: +v, si: true })).usuarios; }),
    local: () => hacer(async () => entro(await pedir('local'))),
    ver: v => visitar(v),
    gente: () => buscar(''),
    soltar: () => { limpiar(); if (tienda.soltar()) { /* se cerró la hoja de la tienda */ } else if (otro && otro.busca && otro.usuario) otro = { busca: otro.busca }; else otro = null; pintar(); },
    // Tienda y colección.
    estante: v => { tienda.estante(v); pintar(); },
    solomios: () => { tienda.solomios(); pintar(); },
    objeto: v => { limpiar(); tienda.ver(v); pintar(); },
    hoja: v => { limpiar(); tienda.abrir(v); pintar(); if (v === 'movidas') { tienda.movidas = null; pedir('movimientos').then(d => { tienda.movidas = d.lista; pintar(); }, e => { error = e.message; pintar(); }); } },
    comprar: v => hacer(async () => { ponerYo((await pedir('comprar', { objeto: v })).yo); suena('monumento', 0.5); aviso = 'Listo, ya es tuyo.'; }),
    poner: v => { const [g, x] = v.split(':'); limpiar(); poner(g, x || null); pintar(); },
    jugarcon: v => { ir(null); jugarCon(v); },
    recargar: v => hacer(async () => { ponerYo((await pedir('recargar', { paquete: v })).yo); aviso = 'Compra simulada: los hexans ya están en tu cuenta.'; }),
    cofre: () => hacer(async () => {
      for (let sigue = true; sigue;) { const d = await pedir('cofre'); ponerYo(d.yo); sigue = await tienda.revelar(d.salen, suena); }
    }),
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
    titulo: 'Beta cerrada', lema: 'Por ahora se entra con invitación. Tus partidas quedan guardadas en tu cuenta.',
    cuerpo: `<form id="fentrar" data-forma="entrar"><h3>Entrá a tu cuenta</h3>
      ${campo('cusuario', 'usuario', 'Usuario', 'autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="40"')}
      ${campo('cclave', 'clave', 'Clave', 'type="password" autocomplete="current-password" maxlength="200"')}</form>
      <p class="nota">Si te olvidaste la clave, pedile un enlace nuevo a quien te invitó. También podés jugar sin cuenta, pero no se guardan los resultados.</p>${EN_CASA ? `<section class="encasa"><h3>Estás en tu computadora</h3><p>Podés entrar como administrador sin clave, para probar la tienda y los cofres. Esto no existe en internet.</p>${bt('local', 'Entrar como administrador local', 'borde', ocupado ? 'disabled' : '')}</section>` : ''}`,
    pie: `<button class="avanzar grande" type="submit" form="fentrar" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Entrando' : 'Entrar'}</button>`,
  });
  function htmlAlta() {
    const base = { titulo: invitado ? esc(invitado.usuario) : 'Beta cerrada', lema: 'Tu lugar en la beta está reservado. Falta que elijas tu clave.' };
    if (!invitado) return { ...base, lema: 'Por ahora se entra con invitación.', cuerpo: cargando('tu invitación') };
    return {
      ...base,
      cuerpo: `<form id="falta" data-forma="alta"><h3>${invitado.nueva ? 'Creá tu cuenta' : 'Elegí una clave nueva'}</h3>
        <input type="text" name="usuario" autocomplete="username" value="${esc(invitado.usuario)}" readonly hidden>
        ${campo('anombre', 'nombre', 'Cómo te ven los demás', `maxlength="16" autocomplete="nickname" value="${esc(invitado.nombre)}"`)}
        ${campo('aclave', 'clave', 'Clave, de 8 caracteres o más', 'type="password" autocomplete="new-password" minlength="8" maxlength="200"')}
        ${campo('arepe', 'repetida', 'Repetí la clave', 'type="password" autocomplete="new-password" minlength="8" maxlength="200"')}</form>
        <p class="nota">Vas a entrar con el usuario <b>${esc(invitado.usuario)}</b>.</p>`,
      pie: `<button class="avanzar grande" type="submit" form="falta" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Guardando' : 'Guardar y entrar'}</button>`,
    };
  }

  const puestos = (skins, vacio) => { const l = elegidos(skins).filter(x => OBJETOS[`${x.que}:${x.v.id}`]); return l.length ? `<ul class="puestos">${l.map(x => `<li>${retratoObjeto(`${x.que}:${x.v.id}`)}<span><b>${x.v.nombre}</b><small>${describir(`${x.que}:${x.v.id}`).tipo}</small></span></li>`).join('')}</ul>` : `<p class="vacio">${vacio}</p>`; };
  function htmlPerfil() {
    const yo = cuenta.yo;
    return `<section><h3>Lo que llevás puesto${bt('coleccion', 'Cambiar')}</h3>${puestos(yo.skins, yo.objetos.length ? 'Todo original. En tu colección hay cosas para ponerte.' : 'Todo original. Lo que consigas en la tienda lo vas a ver acá.')}</section>
      ${est ? htmlCifras(est) : cargando('tus partidas')}`;
  }
  // Sirve para el perfil propio y para el de otro.
  function htmlCifras(est, propio = true) {
    if (!est.jugadas) return `<section class="espera"><h3>Todavía sin batallas</h3><p>${propio ? 'Cuando termines tu primera partida vas a ver acá tus estadísticas.' : 'No terminó ninguna partida.'}</p></section>`;
    const dato = (n, texto) => `<div class="regla"><b>${n}</b><small>${texto}</small></div>`;
    const modo = (m, texto) => `<li><span>${texto}</span><b>${m.n ? `${m.g} de ${m.n}` : 'Ninguna'}</b></li>`;
    const civs = Object.entries(est.civs).sort((a, b) => b[1].n - a[1].n || b[1].g - a[1].g);
    return `<section><h3>Partidas</h3><div class="cifras">
        ${dato(est.jugadas, est.jugadas === 1 ? 'jugada' : 'jugadas')}${dato(est.ganadas, est.ganadas === 1 ? 'ganada' : 'ganadas')}${dato(`${Math.round(est.ganadas / est.jugadas * 100)}<i>%</i>`, 'de victorias')}
        ${dato(est.racha, 'racha actual')}${dato(est.mejor, 'mejor racha')}${dato(String(est.promedio).replace('.', ','), 'puntos por partida')}</div></section>
      <section><h3>Victorias por modo</h3><ul class="renglones">${modo(est.modos.sala, 'Con amigos')}${modo(est.modos.bots, 'Contra bots')}</ul></section>
      <section><h3>${propio ? 'Tus imperios' : 'Imperios que jugó'}</h3><ul class="imperios">${civs.map(([id, c]) => `<li style="--c:${CIVS[id].color}">${hexa(id)}<span><b>${CIVS[id].nombre}</b><small>${veces(c.n, 'partida', 'partidas')}, ${veces(c.g, 'ganada', 'ganadas')}</small>
        <i class="victorias" aria-hidden="true"><i style="width:${Math.round(c.g / c.n * 100)}%"></i></i></span></li>`).join('')}</ul></section>
      <section><h3>Logros al terminar</h3><ul class="medallas">${Object.entries(NOMBRE_LOGRO).map(([k, n]) => `<li>${foto(`/bonos/${k}-${propio ? cuenta.yo.civ : otro.d.jugador.civ}.jpeg`, 'lam')}<b>${est.logros[k]}</b><small>${n}</small></li>`).join('')}</ul></section>`;
  }

  function htmlHistorial() {
    if (!hist) return cargando('tu historial');
    if (!hist.lista.length) return `<section class="espera"><h3>Sin partidas todavía</h3><p>Acá va a quedar el resultado final de cada una, contra bots o con amigos.</p></section>`;
    return `${htmlCronica(hist.lista)}${hist.mas ? `<p class="centro">${bt('mas', 'Ver más', 'borde', ocupado ? 'disabled' : '')}</p>` : ''}`;
  }
  // propio: el historial de quien mira; si no, el de otro jugador.
  function htmlCronica(lista, propio = true) {
    const cual = propio ? 'Vos' : esc(otro.d.jugador.nombre);
    return `<ol class="cronica">${lista.map(p => {
      const yo = p.jugadores.findIndex(j => j.yo), mio = p.jugadores[yo], gane = !!mio.gano && !mio.abandono;
      const dura = p.segundos >= 60 ? `, ${Math.round(p.segundos / 60)} min` : '';
      return `<li class="${gane ? 'gane' : ''}"><header><b>${mio.abandono ? (propio ? 'Te fuiste antes' : 'Se fue antes') : !propio && !yo ? 'Ganó' : PUESTO[yo]}</b><time datetime="${new Date(p.fin).toISOString()}">${fecha.format(p.fin)}</time></header>
        <ul>${p.jugadores.map(j => `<li class="${j.yo ? 'yo' : ''}" style="--c:${j.color ? COLORES[j.color].color : CIVS[j.civ].color}">${hexa(j.civ)}<b>${j.puntos}<span class="oculto"> puntos</span></b>${!j.yo && j.usuario && j.usuario !== cuenta.yo.usuario ? bt(`ver:${j.usuario}`, esc(j.nombre), 'enlace quienes', `title="Ver el perfil de ${esc(j.nombre)}"`) : `<small>${j.yo ? cual : esc(j.nombre)}</small>`}</li>`).join('')}</ul>
        <small>${p.modo === 'sala' ? 'Con amigos' : 'Contra bots'}, a ${p.meta} puntos${dura}</small></li>`;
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
        cuerpo: `<div class="quienes2" style="--c:${COLORES[j.color].color}">${hexa(j.civ)}<p>Usuario <b>${esc(j.usuario)}</b><br>Prefiere a ${CIVS[j.civ].nombre}, y juega desde ${mesAno.format(j.creado)}.<br>Tiene ${j.objetos} de ${Object.keys(OBJETOS).length} objetos de la colección.</p></div>
          ${htmlCifras(d.est, false)}<section><h3>Lo que lleva puesto</h3>${puestos(j.skins, 'Todo original.')}</section>
          ${d.hist.length ? `<section><h3>Últimas partidas</h3>${htmlCronica(d.hist, false)}</section>` : ''}` });
    }
    const b = otro.busca;
    return ventana({ id: 'gente', titulo: 'Jugadores', clase: 'chica', cerrar: ['cuenta', 'soltar'],
      arriba: `<form class="buscador" data-forma="buscar"><input id="qtexto" name="texto" maxlength="20" autocomplete="off" placeholder="Nombre o usuario" aria-label="Nombre o usuario" value="${esc(b.texto)}"><button type="submit" class="avanzar">Buscar</button></form>`,
      cuerpo: `${mensajes()}${!b.lista ? '<div class="espera"><div class="ruedita"></div></div>' : b.lista.length ? `<ul class="gente">${b.lista.map(j => `<li><button data-a="cuenta" data-v="ver:${j.usuario}" style="--c:${COLORES[j.color].color}">${hexa(j.civ)}<span><b>${esc(j.nombre)}</b><small>${j.usuario === cuenta.yo.usuario ? 'Sos vos' : veces(j.partidas, 'partida', 'partidas')}</small></span></button></li>`).join('')}</ul>` : `<p>${b.texto ? 'No hay nadie con ese nombre.' : 'Todavía no hay otros jugadores.'}</p>`}` });
  }

  function htmlAjustes() {
    const yo = cuenta.yo;
    return `<form data-forma="nombre"><h3>Cómo te ven</h3>${campo('ynombre', 'nombre', 'Nombre', `maxlength="16" autocomplete="nickname" value="${esc(yo.nombre)}"`)}${enviar('Guardar nombre', 'borde')}</form>
      <section><h3>Retrato</h3><div class="retratos" role="group" aria-label="Retrato">${Object.entries(CIVS).map(([id, c]) => `<button data-a="cuenta" data-v="civ:${id}" style="--c:${c.color}" class="${id === yo.civ ? 'on' : ''}" aria-pressed="${id === yo.civ}" aria-label="${c.nombre}"
        ${bloqueada(id) && id !== yo.civ ? 'disabled title="Bloqueado"' : `title="${c.nombre}"`}>${hexa(id)}</button>`).join('')}</div></section>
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
      <section><h3>Quiénes pueden entrar<span>${gente.length}</span></h3><ul class="admitidos">${gente.map(u => `<li class="${u.activo ? '' : 'baja'}" style="--c:${CIVS[u.civ].color}">${hexa(u.civ)}<span><b>${esc(u.usuario)}</b><small>${estado(u)}</small></span>
        <span class="acc">${u.activo ? bt(`enlace:${u.id}`, u.lista ? 'Clave nueva' : 'Otro enlace', 'enlace', `aria-label="Enlace nuevo para ${esc(u.usuario)}"`) : ''}
        ${u.usuario === cuenta.yo.usuario ? '' : u.activo ? bt(`suspender:${u.id}`, 'Suspender', 'enlace', `aria-label="Suspender a ${esc(u.usuario)}"`) : bt(`activar:${u.id}`, 'Reactivar', 'enlace', `aria-label="Reactivar a ${esc(u.usuario)}"`)}</span></li>`).join('')}</ul></section>`;
  }

  const CUERPOS = { perfil: htmlPerfil, historial: htmlHistorial, tienda: tienda.htmlTienda, coleccion: tienda.htmlColeccion, ajustes: htmlAjustes, accesos: htmlAccesos };

  return {
    get abierta() { return pag !== null; },
    cerrar() { otro = null; tienda.soltar(); if (pag !== null) { pag = null; limpiar(); enlace = null; } },
    // Escape: cierra lo de más arriba.
    volver() { if (this.hayEncima) ACCIONES.soltar(); else ir(null); clic(); },
    get hayEncima() { return !!(otro || tienda.encima()); },
    encima: () => (cuenta.yo ? tienda.encima() + htmlOtro() : ''),
    // Botón de la portada: el retrato y el nombre, o "Entrar".
    boton() {
      const yo = cuenta.yo;
      return yo ? `<button class="micuenta" data-a="cuenta" data-v="perfil" style="--c:${COLORES[yo.color].color}" title="Tu perfil, historial y colección" aria-label="Tu cuenta: ${esc(yo.nombre)}">${hexa(yo.civ)}<b>${esc(yo.nombre)}</b></button>${bt('tienda', `${hexans(yo.hexans)} Tienda`, 'enlace irtienda')}` : bt('entrar', 'Entrar');
    },
    tocar(v, b) { const i = v.indexOf(':'), que = i < 0 ? v : v.slice(0, i), dato = i < 0 ? undefined : v.slice(i + 1); clic(); if (ACCIONES[que]) ACCIONES[que](dato, b); else ir(v); },
    enviar(f) { const fn = ENVIOS[f.dataset.forma], d = Object.fromEntries(new FormData(f)); if (fn) hacer(() => fn(d)); },
    html() {
      // La sesión se pudo cerrar sola mientras se miraba el perfil.
      if (!cuenta.yo && CUERPOS[pag]) { pag = 'entrar'; error = 'La sesión venció. Entrá de nuevo.'; }
      const yo = cuenta.yo, afuera = !CUERPOS[pag];
      const x = pag === 'alta' ? htmlAlta() : pag === 'entrar' ? htmlEntrar() : { titulo: esc(yo.nombre), lema: `${yo.rol === 'admin' ? 'Administra la beta' : 'En la beta'} desde ${mesAno.format(yo.creado)}.`, cuerpo: CUERPOS[pag]() };
      const civ = yo && !afuera ? yo.civ : 'egipto', color = yo && !afuera ? yo.color : 'dorado';
      const solapa = (k, n) => `<button class="${pag === k ? 'on' : ''}" ${pag === k ? 'aria-current="page"' : ''} data-a="cuenta" data-v="${k}">${n}</button>`;
      return `<div class="portada vestibulo${['tienda', 'coleccion'].includes(pag) ? ' amplio' : ''}" style="--c:${COLORES[color].color}" data-civ="${civ}" data-pag="${pag}-${forma}">
        <header><h1>Imperios del Hexágono</h1>${bt('ir', 'Volver al juego')}</header>
        <section class="heroe"><div class="presenta">${afuera ? '' : hexa(civ, 'mio')}<h2 class="${x.titulo.length > 9 ? 'largo' : ''}">${x.titulo}</h2><p>${x.lema}</p>${afuera ? '' : `<p class="saldo" title="Tus hexans">${hexans(yo.hexans)}</p>`}
          ${afuera ? '' : `<nav class="atajos" aria-label="Tu cuenta">${bt('gente', 'Buscar jugadores')}${bt('ajustes', 'Ajustes', 'enlace', pag === 'ajustes' ? 'aria-current="page"' : '')}${yo.rol === 'admin' ? bt('accesos', 'Accesos a la beta', 'enlace', pag === 'accesos' ? 'aria-current="page"' : '') : ''}${bt('salir', 'Cerrar sesión')}</nav>`}</div></section>
        <aside class="colgante">${afuera ? '' : `<nav class="modos cuatro" aria-label="Secciones">${solapa('perfil', 'Perfil')}${solapa('historial', 'Historial')}${solapa('coleccion', 'Colección')}${solapa('tienda', 'Tienda')}</nav>`}
          <div class="pano">${this.encima() ? '' : mensajes()}${x.cuerpo}</div>${x.pie ? `<div class="pie">${x.pie}</div>` : ''}</aside></div>${this.encima()}`;
    },
  };
}
