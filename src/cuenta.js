// La cuenta del jugador en este navegador: sesión, pedidos al servidor y las pantallas de entrar, perfil, historial,
// tienda y accesos. Es una beta cerrada: no hay registro, se entra con un enlace de alta que pasa un administrador.
// Sin cuenta se juega igual; solo no se guardan los resultados.

import { API } from './red.js';
import { CIVS, COLORES, COLOR_DE_CIV } from './juego/consts.js';

const LLAVE = 'imperios-cuenta', COLA = 'imperios-resultados';
const leer = (k, si) => { try { return JSON.parse(localStorage.getItem(k)) ?? si; } catch { return si; } };
const guardar = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

let sesion = leer(LLAVE, null); // { token, yo }
if (!sesion || !sesion.token || !sesion.yo || !CIVS[sesion.yo.civ] || !COLORES[sesion.yo.color]) sesion = null;
let alCambiar = () => {};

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
      try { await pedir('partida', { clave: x.clave, r: x.r }); } catch (e) { if (e.estado !== 400) break; }
      const queda = leer(COLA, []).filter(y => y.clave !== x.clave);
      guardar(COLA, queda.length ? queda : null);
    }
  } finally { mandando = false; }
}

export const cuenta = {
  get yo() { return sesion && sesion.yo; },
  get token() { return sesion && sesion.token; },
  // Al abrir el juego se confirma que la sesión siga valiendo. Sin conexión se la da por buena.
  async empezar(aviso) {
    alCambiar = aviso;
    if (!sesion) return;
    try { const d = await pedir('yo'); if (sesion) ponerSesion({ ...sesion, yo: d.yo }); mandarCola(); } catch { /* pedir ya la cerró si venció */ }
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

// Dibujos de la tienda vacía: un puesto de mercado con la persiana baja.
const PUESTITO = `<svg class="puestito" viewBox="0 0 240 170" aria-hidden="true"><path d="M34 62h172v92H34z" fill="#3a2817"/><path d="M46 74h148v50H46z" fill="#20150c"/>
  <path d="M46 82h148M46 91h148M46 100h148M46 109h148M46 118h148" stroke="#6b4a28" stroke-width="5"/><path d="M26 124h188v12H26z" fill="#a8743a"/><path d="M34 136h172v18H34z" fill="#5a3b1f"/>
  <path d="M30 20h180l16 34H14z" fill="var(--c)"/><path d="M66 20h36l-4 34H50zM138 20h36l16 34h-48z" fill="#f5ebd3"/>
  <path d="M14 54a18 14 0 0 0 36 0zM98 54a22 14 0 0 0 44 0zM190 54a18 14 0 0 0 36 0z" fill="var(--c)"/><path d="M50 54a24 14 0 0 0 48 0zM142 54a24 14 0 0 0 48 0z" fill="#f5ebd3"/>
  <path d="M96 88h48v24H96z" fill="#efbd52"/><path d="M120 82v6" stroke="#efbd52" stroke-width="3"/><path d="M106 100h28" stroke="#2a1a05" stroke-width="4" stroke-linecap="round"/></svg>`;

export function crearPantallasCuenta({ pintar, hexa, foto, clic, bloqueada }) {
  // pag: null (portada), 'alta', 'entrar', 'perfil', 'historial', 'tienda', 'ajustes' o 'accesos'.
  let pag = null, forma = 0, error = '', aviso = '', ocupado = false, est = null, hist = null, gente = null, enlace = null, invitado = null;
  // El enlace de alta viene detrás del #, que no viaja al servidor ni queda en sus registros.
  let alta = (location.hash.match(/^#alta=([\w-]{16,64})$/) || [])[1] || null;
  if (alta) { pag = 'alta'; history.replaceState(null, '', location.pathname + location.search); setTimeout(traer); }

  const limpiar = () => { error = ''; aviso = ''; };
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
    limpiar(); forma++; enlace = null;
    pag = a && a !== 'alta' && !cuenta.yo ? 'entrar' : a || null;
    if (pag === 'entrar' && cuenta.yo) pag = 'perfil';
    pintar(); traer();
  }
  const entro = d => { est = null; hist = null; ponerSesion({ token: d.token, yo: d.yo }); mandarCola(); ir('perfil'); };

  const ENVIOS = {
    entrar: async f => entro(await pedir('entrar', { usuario: f.usuario, clave: f.clave })),
    alta: async f => {
      if (f.clave !== f.repetida) throw new Error('Las dos claves no son iguales.');
      entro(await pedir('alta', { alta, nombre: f.nombre, clave: f.clave })); alta = null;
    },
    nombre: async f => { const d = await pedir('editar', { nombre: f.nombre }); ponerSesion({ ...sesion, yo: d.yo }); aviso = 'Nombre guardado.'; },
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
    civ: v => hacer(async () => { const d = await pedir('editar', { civ: v, color: COLOR_DE_CIV[v] }); ponerSesion({ ...sesion, yo: d.yo }); }),
    enlace: v => hacer(async () => { const d = await pedir('enlace', { id: +v }); gente = d.usuarios; enlace = d; }),
    suspender: v => hacer(async () => { gente = (await pedir('activar', { id: +v, si: false })).usuarios; enlace = null; }),
    activar: v => hacer(async () => { gente = (await pedir('activar', { id: +v, si: true })).usuarios; }),
    reintentar: () => { limpiar(); pintar(); traer(); },
    async copiar(v, b) {
      const campo = document.getElementById('enlacealta');
      let ok = false;
      try { await navigator.clipboard.writeText(campo.value); ok = true; } catch { campo.focus(); campo.select(); try { ok = document.execCommand('copy'); } catch { /* queda seleccionado */ } }
      b.textContent = ok ? 'Copiado' : 'Copialo a mano';
    },
  };

  // ---- HTML

  const bt = (v, texto, clase = 'enlace', extra = '') => `<button class="${clase}" data-a="cuenta" data-v="${v}" ${extra}>${texto}</button>`;
  const campo = (id, nombre, texto, mas = '') => `<label for="${id}">${texto}</label><input id="${id}" name="${nombre}" required ${mas}>`;
  const enviar = (texto, clase = 'avanzar') => `<button class="${clase}" type="submit" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Un momento' : texto}</button>`;
  const mensajes = () => (error ? `<p class="avisosala" role="alert">${esc(error)}</p>` : '') + (aviso ? `<p class="avisobien" role="status">${esc(aviso)}</p>` : '');
  const cargando = que => error ? `<section class="espera"><p>No se pudo traer ${que}.</p>${bt('reintentar', 'Probar de nuevo', 'borde')}</section>` : `<section class="espera"><div class="ruedita"></div><p role="status">Buscando ${que}</p></section>`;

  const htmlEntrar = () => ({
    titulo: 'Beta cerrada', lema: 'Por ahora se entra con invitación. Tus partidas quedan guardadas en tu cuenta.',
    cuerpo: `<form id="fentrar" data-forma="entrar"><h3>Entrá a tu cuenta</h3>
      ${campo('cusuario', 'usuario', 'Usuario', 'autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="40"')}
      ${campo('cclave', 'clave', 'Clave', 'type="password" autocomplete="current-password" maxlength="200"')}</form>
      <p class="nota">Si te olvidaste la clave, pedile un enlace nuevo a quien te invitó. También podés jugar sin cuenta, pero no se guardan los resultados.</p>`,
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

  function htmlPerfil() {
    if (!est) return cargando('tus partidas');
    if (!est.jugadas) return `<section class="espera"><h3>Todavía sin batallas</h3><p>Cuando termines tu primera partida vas a ver acá tus estadísticas.</p></section>`;
    const dato = (n, texto) => `<div class="regla"><b>${n}</b><small>${texto}</small></div>`;
    const modo = (m, texto) => `<li><span>${texto}</span><b>${m.n ? `${m.g} de ${m.n}` : 'Ninguna'}</b></li>`;
    const civs = Object.entries(est.civs).sort((a, b) => b[1].n - a[1].n || b[1].g - a[1].g);
    return `<section><h3>Partidas</h3><div class="cifras">
        ${dato(est.jugadas, est.jugadas === 1 ? 'jugada' : 'jugadas')}${dato(est.ganadas, est.ganadas === 1 ? 'ganada' : 'ganadas')}${dato(`${Math.round(est.ganadas / est.jugadas * 100)}<i>%</i>`, 'de victorias')}
        ${dato(est.racha, 'racha actual')}${dato(est.mejor, 'mejor racha')}${dato(String(est.promedio).replace('.', ','), 'puntos por partida')}</div></section>
      <section><h3>Victorias por modo</h3><ul class="renglones">${modo(est.modos.sala, 'Con amigos')}${modo(est.modos.bots, 'Contra bots')}</ul></section>
      <section><h3>Tus imperios</h3><ul class="imperios">${civs.map(([id, c]) => `<li style="--c:${CIVS[id].color}">${hexa(id)}<span><b>${CIVS[id].nombre}</b><small>${veces(c.n, 'partida', 'partidas')}, ${veces(c.g, 'ganada', 'ganadas')}</small>
        <i class="victorias" aria-hidden="true"><i style="width:${Math.round(c.g / c.n * 100)}%"></i></i></span></li>`).join('')}</ul></section>
      <section><h3>Logros al terminar</h3><ul class="medallas">${Object.entries(NOMBRE_LOGRO).map(([k, n]) => `<li>${foto(`/bonos/${k}-${cuenta.yo.civ}.jpeg`, 'lam')}<b>${est.logros[k]}</b><small>${n}</small></li>`).join('')}</ul></section>`;
  }

  function htmlHistorial() {
    if (!hist) return cargando('tu historial');
    if (!hist.lista.length) return `<section class="espera"><h3>Sin partidas todavía</h3><p>Acá va a quedar el resultado final de cada una, contra bots o con amigos.</p></section>`;
    return `<ol class="cronica">${hist.lista.map(p => {
      const yo = p.jugadores.findIndex(j => j.yo), mio = p.jugadores[yo], gane = !!mio.gano && !mio.abandono;
      const dura = p.segundos >= 60 ? `, ${Math.round(p.segundos / 60)} min` : '';
      return `<li class="${gane ? 'gane' : ''}"><header><b>${mio.abandono ? 'Te fuiste antes' : PUESTO[yo]}</b><time datetime="${new Date(p.fin).toISOString()}">${fecha.format(p.fin)}</time></header>
        <ul>${p.jugadores.map(j => `<li class="${j.yo ? 'yo' : ''}" style="--c:${j.color ? COLORES[j.color].color : CIVS[j.civ].color}">${hexa(j.civ)}<b>${j.puntos}<span class="oculto"> puntos</span></b><small>${j.yo ? 'Vos' : esc(j.nombre)}</small></li>`).join('')}</ul>
        <small>${p.modo === 'sala' ? 'Con amigos' : 'Contra bots'}, a ${p.meta} puntos${dura}</small></li>`;
    }).join('')}</ol>${hist.mas ? `<p class="centro">${bt('mas', 'Ver más', 'borde', ocupado ? 'disabled' : '')}</p>` : ''}`;
  }

  const htmlTienda = () => `<section class="espera tienda">${PUESTITO}<h3>La tienda está cerrada</h3><p>Todavía no hay nada a la venta. Cuando abra, lo vas a ver acá.</p></section>`;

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

  const CUERPOS = { perfil: htmlPerfil, historial: htmlHistorial, tienda: htmlTienda, ajustes: htmlAjustes, accesos: htmlAccesos };

  return {
    get abierta() { return pag !== null; },
    cerrar() { if (pag !== null) { pag = null; limpiar(); enlace = null; } },
    volver() { clic(); ir(null); },
    // Botón de la portada: el retrato y el nombre, o "Entrar".
    boton() {
      const yo = cuenta.yo;
      return yo ? `<button class="micuenta" data-a="cuenta" data-v="perfil" style="--c:${COLORES[yo.color].color}" title="Tu perfil, historial y tienda" aria-label="Tu cuenta: ${esc(yo.nombre)}">${hexa(yo.civ)}<b>${esc(yo.nombre)}</b></button>` : bt('entrar', 'Entrar');
    },
    tocar(v, b) { const [que, dato] = v.split(':'); clic(); if (ACCIONES[que]) ACCIONES[que](dato, b); else ir(v); },
    enviar(f) { const fn = ENVIOS[f.dataset.forma], d = Object.fromEntries(new FormData(f)); if (fn) hacer(() => fn(d)); },
    html() {
      // La sesión se pudo cerrar sola mientras se miraba el perfil.
      if (!cuenta.yo && CUERPOS[pag]) { pag = 'entrar'; error = 'La sesión venció. Entrá de nuevo.'; }
      const yo = cuenta.yo, afuera = !CUERPOS[pag];
      const x = pag === 'alta' ? htmlAlta() : pag === 'entrar' ? htmlEntrar() : { titulo: esc(yo.nombre), lema: `${yo.rol === 'admin' ? 'Administra la beta' : 'En la beta'} desde ${mesAno.format(yo.creado)}.`, cuerpo: CUERPOS[pag]() };
      const civ = yo && !afuera ? yo.civ : 'egipto', color = yo && !afuera ? yo.color : 'dorado';
      const solapa = (k, n) => `<button class="${pag === k ? 'on' : ''}" ${pag === k ? 'aria-current="page"' : ''} data-a="cuenta" data-v="${k}">${n}</button>`;
      return `<div class="portada vestibulo" style="--c:${COLORES[color].color}" data-civ="${civ}" data-pag="${pag}-${forma}">
        <header><h1>Imperios del Hexágono</h1>${bt('ir', 'Volver al juego')}</header>
        <section class="heroe"><div class="presenta">${afuera ? '' : hexa(civ, 'mio')}<h2 class="${x.titulo.length > 9 ? 'largo' : ''}">${x.titulo}</h2><p>${x.lema}</p>
          ${afuera ? '' : `<nav class="atajos" aria-label="Tu cuenta">${bt('ajustes', 'Ajustes', 'enlace', pag === 'ajustes' ? 'aria-current="page"' : '')}${yo.rol === 'admin' ? bt('accesos', 'Accesos a la beta', 'enlace', pag === 'accesos' ? 'aria-current="page"' : '') : ''}${bt('salir', 'Cerrar sesión')}</nav>`}</div></section>
        <aside class="colgante">${afuera ? '' : `<nav class="modos tres" aria-label="Secciones">${solapa('perfil', 'Perfil')}${solapa('historial', 'Historial')}${solapa('tienda', 'Tienda')}</nav>`}
          <div class="pano">${mensajes()}${x.cuerpo}</div>${x.pie ? `<div class="pie">${x.pie}</div>` : ''}</aside></div>`;
    },
  };
}
