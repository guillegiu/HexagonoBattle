// La pantalla de "Jugar", a pantalla completa: elegir sala (o crear la propia) y la mesa. De fondo está siempre la isla de verdad, como se va a jugar.
// Acá se arma lo que se ve y lo que es solo de esta pantalla (búsqueda, filtros, qué se mira). Lo demás lo lleva ui.js, que recibe los toques por data-a.
import './entradas.css';
import './isla.css';
import { CIVS, COLORES, CARITAS, TERRENOS, LOGROS, MESAS, META_MIN, META_MAX, SEGUNDOS, RUTA_MIN, EJERCITO_MIN, PUERTO_MIN } from './juego/consts.js';
import { icono } from './iconos.js';
import { GRUPOS, ponerFotos, skinDe } from './vista/skins.js';
import { forma } from './forma.js';
import { htmlDistintivos, htmlElegir } from './distintivos.js';

const HEX = Object.keys(TERRENOS), CARAS = Object.keys(CARITAS), VISIBLES = ['mar', ...HEX, 'ficha', 'bandidos', 'dado'];
const grupo = k => GRUPOS.find(g => g.id === k);
const BONO = { ruta: ['Mayor Ruta Comercial', `Los caminos seguidos más largos, desde ${RUTA_MIN}.`], ejercito: ['Mayor Ejército', `Quien use más caballeros, desde ${EJERCITO_MIN}.`], puerto: ['Mayor Puerto', `Quien sume más en los puertos, desde ${PUERTO_MIN}.`] };
const ENTRA = { publica: ['Pública', 'Aparece en la lista y entra cualquiera.'], permiso: ['Con permiso', 'Aparece en la lista, pero vos aceptás a cada uno.'], privada: ['Privada', 'No aparece en la lista: se entra con tu enlace o el código.'] };
const FILTROS = [
  ['seg', 'Tiempo', { 60: 'Hasta 60 seg', 90: '90 seg', 120: '120 seg o más' }, (s, v) => (v === '60' ? s.seg <= 60 : v === '90' ? s.seg === 90 : s.seg >= 120)],
  ['meta', 'Puntos', { corta: '8 o 9 puntos', clasica: '10 puntos', larga: '11 o 12 puntos' }, (s, v) => (v === 'corta' ? s.meta < 10 : v === 'larga' ? s.meta > 10 : s.meta === 10)],
  ['mapa', 'Mapa', { host: 'El del anfitrión', mio: 'Cada uno el suyo' }, (s, v) => !!s.todos === (v === 'host')],
  ['entra', 'Entrada', { ya: 'Directa', permiso: 'Con permiso' }, (s, v) => (s.entra === 'permiso') === (v === 'permiso')],
];
const trazo = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const flecha = trazo('<path d="M14.500 5L8 12l6.500 7"/>'), mas = trazo('<path d="M12 5v14M5 12h14"/>'), lupa = trazo('<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>'), cruz = trazo('<path d="M6 6l12 12M18 6L6 18"/>');
const lapiz = trazo('<path d="M4 20l1-4L16 5l3 3L8 19z"/>');
const llave = trazo('<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
const ACCION = { crear: ['Crear sala', trazo('<path d="M12 2.500l8.200 4.750v9.500L12 21.500l-8.200-4.750v-9.500z"/><path d="M12 8v8M8 12h8"/>')], buscar: ['Buscar sala', lupa], personalizar: ['Personalizar', lapiz], tienda: ['Tienda', icono('tienda')] };
// Lo que trae cada imperio, en el orden en que se muestra: grupo de la foto, nombre y parte de la vitrina que la muestra en grande.
const PIEZAS = [['pueblo', 'Pueblo', 'aldea'], ['ciudad', 'Ciudad', 'ciudad'], ['camino', 'Camino', 'camino'], ['gente', 'Su gente', 'guerrero'], ['obra', 'Gran obra', 'reliquia'], ['barco', 'Barco', 'barco']];
const PV = '<img class="e-pv" src="/iconos/pv.png" alt="">';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const dice = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`, tinte = c => COLORES[c].color;
const CORREN = '.e-filtros, .e-mesa, .e-modal-cuerpo, .e-imperios, .e-elige > div, .e-elige nav, .e-hojea, .e-reglas, .e-lado, .e-panel, .e-datos, .e-noticias';
const ir = (que, v = '') => `data-a="mesa" data-v="${que}:${v}"`;
const ENTRADA = s => (s.privada ? 'privada' : s.aprobar ? 'permiso' : 'publica');

// o: lo que lleva ui.js, siempre al día. lobby(), yo() { nombre, civ, color, retrato }, skins() las propias, quiere() lo que el anfitrión tiene elegido,
// anfitrion(), frena() por qué no se puede empezar, cambio(sala) y pedido(persona) en HTML, invitada() código de la invitación, curso() y castigo() de la partida
// opciones() las condiciones elegidas para la próxima sala, nueva() las vuelve a las de siempre, impone() si se juega con lo del anfitrión, crear({ nombre, entra }),
// lema(civ), puerto(civ) 'incluido', 'tuyo', 'falta' o 'viene' (con el imperio, que no se tiene), pendiente, aviso() { texto, bien }, avisoReglas(), boton() la cuenta, cerrado(civ), oculto(civ), suyo(objeto), conBots(), duracion, ritmo, reloj(seg), bot, candado, clic(), pintar().
export function crearJugar(o) {
  let mirada = null, modal = null, viendo = null, idea = { nombre: '', entra: 'permiso' }, elige = null, busca = '', filtro = {}, pedida = null, invitacion = null, anterior = '', antesModal = null, antesElige = null;
  // De quién es la isla que se está visitando: { usuario, nombre, civ, color, skins, retrato, estado }. null: la propia.
  let visita = null;
  const chica = matchMedia('(max-width: 840px), (max-height: 520px)');
  let lienzo = null, telon = null, copia = null, mesa = null, turno = 0;

  // ---- De lo que manda el servidor a lo que se muestra
  const deLista = x => ({ cod: x.codigo, nombre: x.nombre, meta: x.meta, seg: x.segundos, logros: x.logros || LOGROS, entra: ENTRADA(x), todos: !!x.impone, skins: x.aspecto || null, max: x.max, llena: x.n >= x.max, enJuego: x.enJuego, amigos: x.amigos || [],
    gente: (x.gente || []).map(g => ({ n: g.nombre, civ: g.civ, color: g.color, retrato: g.retrato })), n: x.n });
  function deSala() {
    const l = o.lobby(), s = l.sala, mia = o.anfitrion(), q = mia && !s.propuesta ? o.quiere() : { op: s.op, impone: s.impone };
    return { cod: s.codigo, nombre: s.nombre, meta: q.op.meta, seg: q.op.segundos, logros: q.op.logros, entra: ENTRADA(s), todos: !!q.impone, skins: mia ? o.skins() : s.aspecto, max: Math.max(q.op.jugadores || 4, s.jugadores.length), son: s.jugadores.length, mia, prepara: !!s.prepara, toca: mia && !s.propuesta && !s.listos,
      gente: [...s.jugadores].sort((a, b) => (b.asiento === s.anfitrion) - (a.asiento === s.anfitrion)).map(j => ({ n: j.nombre, civ: j.civ, color: j.color, retrato: j.retrato, usuario: j.usuario, asiento: j.asiento, ausente: j.ausente, listo: !!s.listos && s.listos.aceptan.includes(j.asiento), yo: j.asiento === l.tu })) };
  }
  const enSala = () => !!o.lobby().sala;
  function salas() {
    const l = o.lobby(), lista = l.salas.filter(x => !x.enJuego && x.n < x.max).map(deLista), m = l.mirada && l.mirada.sala;
    // Una sala privada no está en la lista: se la conoce por la invitación o por el código.
    if (m && [o.invitada(), pedida].includes(l.mirada.codigo) && !lista.some(x => x.cod === m.codigo)) lista.unshift(deLista(m));
    const primero = x => (x.cod === o.invitada() || x.cod === pedida ? 2 : x.amigos.length ? 1 : 0);
    return lista.sort((a, b) => primero(b) - primero(a) || libres(a) - libres(b));
  }
  const vistas = () => { const q = llano(busca); return salas().filter(s => s.cod === pedida || ((!q || s.cod === q || llano(`${s.nombre} ${s.gente.map(g => g.n).join(' ')}`).includes(q)) && FILTROS.every(([k, , , pasa]) => !filtro[k] || pasa(s, filtro[k])))); };
  // La sala que se eligió mirar. Donde entra la lista al lado, arranca abierta la primera.
  const elegida = () => (mirada && vistas().find(x => x.cod === mirada)) || null;
  const actual = () => elegida() || (chica.matches ? null : vistas()[0]) || null;
  // La que se miraba dejó de estar abierta (no es que la tape un filtro).
  const caida = () => !!mirada && o.lobby().conectado && ![pedida, o.invitada()].includes(mirada) && !salas().some(x => x.cod === mirada);
  const libres = s => s.max - s.gente.length, activos = () => !!busca || Object.values(filtro).some(Boolean);
  const skinsDeSala = s => (s && s.todos ? s.skins : o.skins());
  const elMapa = s => { const v = skinDe(s, 'mar'); return v ? v.nombre : 'Mapa original'; };
  const fotoMapa = s => `/mapas/${(skinDe(s, 'mar') || { id: 'original' }).id}.webp`;

  // ---- Piezas compartidas
  const cara = g => `<span class="hexa" style="--c:${tinte(g.color)}" title="${esc(g.n || CIVS[g.civ].nombre)}"><span><img src="${g.retrato ? `/retratos/${g.retrato}` : `/facciones/cara/${g.civ}`}.webp" alt=""></span></span>`;
  const hueco = `<span class="hexa e-hueco"><span>${mas}</span></span>`, robot = `<span class="hexa e-bot"><span>${o.bot}</span></span>`;
  const caras = s => `<div class="e-caras${s.max > 4 ? ' panal' : ''}" style="--fila:${Math.ceil(s.max / 2)}" role="img" aria-label="${s.gente.length} de ${s.max} jugadores">${s.gente.map(cara).join('')}${hueco.repeat(Math.max(0, libres(s)))}</div>`;
  const quienes = s => s.gente.map(g => esc(g.n)).join(', ').replace(/, ([^,]*)$/, ' y $1');
  const host = s => (s.mia ? 'vos' : s.gente.length ? esc(s.gente[0].n) : 'el anfitrión');
  // Qué se va a ver en la partida: lo del anfitrión o lo de cada uno. Es lo primero que se avisa.
  const queSeVe = s => (s.todos ? [s.mia ? 'Se juega con tu mapa y tus piezas' : `Se juega con el mapa y las piezas de ${host(s)}`, `Todos ven lo mismo: ${elMapa(s.skins)}.`] : ['Cada jugador ve su propio mapa y sus piezas', `Vos vas a ver lo tuyo: ${elMapa(o.skins())}.`]);
  const puestas = sk => VISIBLES.map(k => [k, skinDe(sk, k)]).filter(x => x[1] && x[0] !== 'mar');
  const cosas = sk => { const l = puestas(sk); return l.length ? `<ul class="e-cosas">${l.map(([k, v]) => `<li><img data-skin="${k}:${v.id}" alt=""><span><small>${grupo(k).nombre}</small>${v.nombre}</span></li>`).join('')}</ul>` : ''; };
  const visto = s => { const [a, b] = queSeVe(s); return `<div class="e-visto${s.todos ? '' : ' propio'}"><b>${a}</b><span>${b}</span></div>`; };
  const logro = (k, si, toca, civ) => `<${toca ? `button role="switch" aria-checked="${si}" data-a="oplogro" data-v="${k}"` : 'div'} class="e-logro${si ? '' : ' no'}"><img src="/bonos/${k}-${civ}.jpeg" alt=""><span><b>${BONO[k][0]}</b><small>${si || toca ? BONO[k][1] : 'En esta partida no se juega.'}</small></span><strong>${si ? '+2' : 'No'}</strong></${toca ? 'button' : 'div'}>`;
  const aviso = () => { const a = o.aviso(); return a.texto ? `<p class="avisosala${a.bien ? ' bien' : ''}" role="status">${a.texto}</p>` : ''; };
  const pidiendo = () => { const p = o.lobby().pidiendo; return p ? `<span class="e-pide" role="status"><i class="ruedita"></i><span>Pediste entrar a <b>${p.nombre}</b>. Falta que te acepten.</span></span><button class="e-linea" data-a="retirarpedido">Cancelar el pedido</button>` : ''; };
  const entrar = s => (o.lobby().pidiendo ? pidiendo() : s.enJuego || s.llena ? `<p class="e-pide">${s.enJuego ? 'Ya están jugando.' : 'La sala está llena.'}</p>` : `<button class="avanzar" data-a="unirse" data-v="${s.cod}">${s.entra === 'permiso' ? 'Pedir entrar' : 'Entrar'}</button>`);

  // ---- Las salas
  const resultados = () => {
    const w = o.lobby(), hay = salas().length, l = vistas(), s = actual(), q = busca.trim(), codigo = /^\d{4}$/.test(q);
    if (!w.conectado) return w.pausa ? '<div class="e-nada"><h2>Conexión en pausa</h2><p>Pasó un rato sin actividad.</p><button class="e-linea" data-a="menu" data-v="salas">Volver a conectar</button></div>'
      : `<div class="e-nada"><i class="ruedita"></i><h2>Buscando salas</h2><p>${w.falla ? `No se pudo conectar todavía. Revisá tu conexión. <small>[${esc(w.falla)}]</small>` : 'Un momento.'}</p>${w.falla ? '<button class="e-linea" data-a="empezar">Jugar contra bots mientras tanto</button>' : ''}</div>`;
    if (!l.length && codigo) return `<div class="e-nada"><h2>Código ${q}</h2><p>${w.mirada && w.mirada.codigo === q && !w.mirada.sala ? 'No hay ninguna sala abierta con ese código.' : 'No está en la lista: puede ser una sala privada.'}</p><button class="e-linea" ${ir('codigo', q)}>Buscar esa sala</button></div>`;
    if (!hay) return '<div class="e-nada"><h2>Todavía no hay salas abiertas</h2><p>Creá la tuya, o escribí arriba el código que te pasaron.</p><button class="avanzar" ' + ir('abrir', 'crear') + '>Crear sala</button></div>';
    if (!l.length) return `<div class="e-nada"><h2>Ninguna sala coincide</h2><p>Probá con otro nombre o sacá algún filtro.</p><button class="e-linea" ${ir('limpiar')}>Borrar la búsqueda</button></div>`;
    return `<ul>${l.map((x, i) => `<li style="--i:${i}"><button ${ir('mirar', x.cod)} aria-pressed="${!!s && x.cod === s.cod}" class="${s && x.cod === s.cod ? 'on' : ''}"><img src="${fotoMapa(skinsDeSala(x))}" alt=""><span><b>${esc(x.nombre)}</b><small>${x.meta} puntos, ${x.seg} seg${x.cod === o.invitada() ? '. <em>Te invitaron</em>' : x.amigos.length ? '. <em>Con amigos</em>' : ''}</small><small class="${x.todos ? 'suyo' : ''}">${x.todos ? `Mapa de ${host(x)}` : 'Cada uno ve lo suyo'}${x.entra === 'permiso' ? ', con permiso' : x.entra === 'privada' ? ', privada' : ''}</small></span><strong>${x.n}<small> de ${x.max}</small></strong></button></li>`).join('')}</ul>`;
  };
  // Lo que se sabe de una sala antes de entrar: quiénes están, qué se va a ver y con qué reglas se juega.
  const detalle = () => {
    const s = actual(), n = s && libres(s); if (!s) return '';
    return `<section class="e-ficha" aria-label="${esc(s.nombre)}"><div class="e-lamina"><img src="${fotoMapa(skinsDeSala(s))}" alt=""><button class="e-linea e-vuelve" ${ir('lista')}>${flecha}Todas las salas</button><h3>${esc(s.nombre)}</h3></div>
      <header>${caras(s)}<p>${s.cod === o.invitada() ? '<em>Te invitaron a esta sala.</em> ' : s.amigos.length ? `<em>${s.amigos.length > 1 ? 'Hay amigos tuyos' : `Está ${esc(s.amigos[0])}, de tus amigos`}.</em> ` : ''}${s.gente.length ? `${s.gente.length > 1 ? 'Están' : 'Está'} ${quienes(s)}.` : ''} ${n === 1 ? 'Queda 1 lugar' : n > 0 ? `Quedan ${n} lugares` : 'No quedan lugares'}.</p></header>
      <div class="e-resumen"><div class="e-dato">${PV}<b>${s.meta}</b><span>puntos de victoria<small>${o.duracion[s.meta][0]}</small></span></div><div class="e-dato">${o.reloj(s.seg)}<b>${s.seg}</b><span>segundos por turno<small>${o.ritmo[s.seg][0]}</small></span></div></div>
      <div class="e-logros">${LOGROS.map(k => logro(k, s.logros.includes(k), false, o.yo().civ)).join('')}</div>
      ${visto(s)}${cosas(skinsDeSala(s))}
      <div class="e-va">${entrar(s)}</div></section>`;
  };
  const cuantas = () => { const n = vistas().length; return !o.lobby().conectado || !salas().length ? '' : activos() ? `${dice(n, 'sala coincide', 'salas coinciden')} de ${salas().length}. <button ${ir('limpiar')}>Borrar filtros</button>` : `<i></i>${dice(n, 'sala abierta', 'salas abiertas')} para entrar ahora`; };
  // Lo que quedó a medias: una partida, un lugar guardado o un pedido para entrar.
  const pendiente = () => { const v = o.curso(), i = o.invitada(), m = o.lobby().mirada; return `${v ? `<section class="e-pendiente"><h3>${v.enJuego ? 'Tenés una partida en curso' : 'Tu lugar sigue guardado'}</h3><p>${esc(v.nombre)}. ${v.bots ? `Sigue donde la dejaste.${v.hora ? ` Se cierra sola a las ${v.hora}.` : ''}` : v.enJuego ? `Si no volvés antes de que termine, perdés ${o.castigo()}.` : 'La sala todavía no empezó.'}</p><div><button class="e-linea" data-a="volversala">Volver</button>${v.cierra ? `<button class="e-linea" data-a="cuenta" data-v="cerrarcurso">${v.bots ? 'Cerrar partida' : 'Abandonar'}</button>` : v.enJuego ? '' : '<button class="e-linea" data-a="dejarsala">Abandonar</button>'}</div></section>` : ''}
    ${o.lobby().pidiendo ? `<section class="e-pendiente">${pidiendo()}</section>` : ''}${i && m && m.codigo === i && !m.sala ? '<p class="avisosala">La sala de la invitación ya no está abierta.</p>' : ''}${aviso()}`; };
  // Las dos ventanas del medio: armar una sala o elegir una de las abiertas.
  const CUERPO = {
    crear() {
      const op = o.opciones(), y = o.yo(), s = { max: op.jugadores, son: 1, meta: op.meta, seg: op.segundos, logros: op.logros, todos: o.impone(), skins: o.skins(), mia: true, toca: true, gente: [y] }, no = o.lobby().conectado && !o.lobby().pidiendo ? '' : 'disabled';
      return [`${o.lobby().conectado ? '' : '<p class="e-pide" role="status"><i class="ruedita"></i>Conectando con las salas</p>'}<div class="e-crea"><div class="e-crea-sala">
          <div class="e-lamina"><img src="${fotoMapa(o.skins())}" alt=""><h3>${elMapa(o.skins())}</h3></div>
          <div class="e-bloque"><h3><label for="jnombre">Nombre de la sala</label></h3><input id="jnombre" data-f="nombre" type="text" maxlength="24" autocomplete="off" value="${esc(idea.nombre)}" placeholder="Sala de ${esc(y.nombre)}"></div>
          ${quienEntra(idea.entra, k => ir('entra', k))}
          <div class="e-bloque"><h3>Qué ve cada jugador</h3><div class="e-seg" role="group" aria-label="Qué ve cada jugador">${dosVistas(s.todos)}</div><p><b>${queSeVe(s)[0]}.</b> ${queSeVe(s)[1]}</p></div></div>
        ${condiciones(s, y.civ, false)}</div>`,
        `<button class="e-linea" data-a="empezar">Jugar ya con bots</button><button class="avanzar" ${ir('crear')} ${no}>Crear sala</button>`];
    },
    buscar() {
      return [`<div class="e-hay${elegida() ? ' mirando' : ''}${actual() ? '' : ' sola'}"><section class="e-lista" aria-label="Salas abiertas"><div class="e-busca">${lupa}<input id="jbusca" type="search" data-f="busca" value="${esc(busca)}" placeholder="Nombre, jugador o código" aria-label="Buscar salas por nombre, jugador o código" autocomplete="off"></div>
        <div class="e-filtros" role="group" aria-label="Filtrar las salas">${FILTROS.map(([k, n, ops]) => `<label class="${filtro[k] ? 'on' : ''}"><span>${n}</span><select id="j${k}" data-f="${k}"><option value="">Todos</option>${Object.entries(ops).map(([v, t]) => `<option value="${v}" ${filtro[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}</div>
        ${caida() ? '<p class="avisosala" role="status">La sala que mirabas se llenó o se cerró.</p>' : ''}<p class="e-cuantas" role="status">${cuantas()}</p><div class="e-hojea">${resultados()}</div></section><div class="e-detalle">${detalle()}</div></div>`, ''];
    },
  };
  const ventana = () => {
    const [cuerpo, pie] = CUERPO[modal](), nueva = antesModal !== modal; antesModal = modal;
    return `<div class="e-velo${nueva ? ' asoma' : ''}" ${ir('cerrar')}><section class="e-modal ${modal}" role="dialog" aria-modal="true" aria-label="${ACCION[modal][0]}" data-a="nada"><header>${ACCION[modal][1]}<h2>${ACCION[modal][0]}</h2><button class="e-x" ${ir('cerrar')} aria-label="Cerrar">${cruz}</button></header>${aviso()}<div class="e-modal-cuerpo">${cuerpo}</div>${pie ? `<footer>${pie}</footer>` : ''}</section></div>`;
  };
  // Cuántas salas esperan gente, a la vista desde Tu isla. Sin conexión todavía no se sabe.
  const disponibles = () => { const n = salas().length; return o.lobby().conectado ? `<i class="e-num${n ? '' : ' cero'}">${n > 99 ? '99+' : n}</i>` : ''; };
  const dicen = { crear: () => 'Con bots, amigos o abierta', buscar: () => { const n = salas().length; return !o.lobby().conectado ? 'Conectando' : n ? (n === 1 ? 'Partida disponible' : 'Partidas disponibles') : 'Entrá con un código'; }, personalizar: () => `${CIVS[o.yo().civ].nombre}, ${elMapa(o.skins())}`, tienda: () => { const n = o.cofres(); return n ? `Tenés ${dice(n, 'cofre', 'cofres')} para abrir` : 'Cofres para tu colección'; } };
  // Tu isla: vos arriba, los cuatro botones y, al personalizar, el panel a la derecha con la isla a la vista.
  // La isla de otro: se mira y nada más.
  const ajena = () => {
    const v = visita;
    return `<header class="e-arriba e-duenio"><button class="e-atras" ${ir('volver')} aria-label="Volver a tu isla">${flecha}<span>Volver</span></button>${cara({ ...v, n: v.nombre })}<div class="e-soyyo"><h1>Isla de ${esc(v.nombre)}</h1><p>${CIVS[v.civ].nombre}, ${elMapa(v.skins)}</p></div>${htmlDistintivos(v, false, o.logros().logros)}<div class="e-cuenta">${o.boton()}</div></header>
      <main class="e-isla f-puertas"><div class="e-ventana"></div><nav class="e-visita" aria-label="Qué hacer en esta isla">${v.estado === 'partida' ? `<button class="avanzar" data-a="vermesa" data-v="${esc(v.usuario)}">Ver su partida</button>` : ''}<button class="e-linea" data-a="cuenta" data-v="ver:${esc(v.usuario)}">Ver su perfil</button><button class="e-linea" ${ir('volver')}>Volver a tu isla</button></nav></main>`;
  };
  const lista = () => {
    if (visita) return ajena();
    const y = o.yo(), quieto = modal ? 'inert' : '';
    return `<header class="e-arriba e-duenio" ${quieto}><button class="e-atras" data-a="menu" data-v="casa" aria-label="Volver al inicio">${flecha}<span>Inicio</span></button>${cara({ ...y, n: y.nombre })}<div class="e-soyyo"><h1>Tu isla</h1><p>${esc(y.nombre)}</p></div>${htmlDistintivos(o.logros(), true)}<div class="e-cuenta">${o.boton()}</div></header>
      <main class="e-isla f-${forma.isla}${elige ? ' abre' : ''}" ${quieto}><div class="e-ventana"></div><div class="e-pend">${modal ? '' : pendiente()}</div>
        <nav class="e-tres" aria-label="Qué hacer en tu isla">${Object.entries(ACCION).map(([k, [n, d]], i) => { const on = k === 'personalizar' && !!elige; return `<button class="e-tres-b${on ? ' on' : ''}" style="--i:${i}" ${k === 'tienda' ? 'data-a="cuenta" data-v="tienda" aria-haspopup="dialog"' : k === 'personalizar' ? `${ir('elegir', on ? '' : 'imperio')} aria-expanded="${on}"` : `${ir('abrir', k)} aria-haspopup="dialog"`}>${d}<span><b>${n}</b><small>${dicen[k]()}</small></span>${k === 'buscar' ? disponibles() : ''}</button>`; }).join('')}</nav>
        ${elige ? eligeSkins(null) : ''}</main>${modal ? ventana() : ''}`;
  };

  // ---- La mesa: todo en un solo lugar. El anfitrión toca las condiciones ahí mismo.
  const metas = Array.from({ length: META_MAX - META_MIN + 1 }, (_, i) => META_MIN + i);
  const paleta = (yo, otros) => `<div class="e-colores" role="group" aria-label="Tu color">${Object.entries(COLORES).map(([k, x]) => { const d = otros.find(g => g.color === k), on = k === yo.color; return `<button class="${on ? 'on' : ''}" style="--c:${x.color}" data-a="micolor" data-v="${k}" aria-pressed="${on}" aria-label="${x.nombre}${d ? `, lo tiene ${esc(d.n)}` : ''}" title="${x.nombre}${d ? `: lo tiene ${esc(d.n)}` : ''}" ${d ? 'disabled' : ''}>${d ? `<img src="/facciones/cara/${d.civ}.webp" alt="">` : ''}</button>`; }).join('')}</div>`;
  const facciones = (yo, otros) => `<nav class="e-imperios" aria-label="Tu imperio">${Object.entries(CIVS).filter(([k]) => !o.oculto(k) || k === yo.civ || otros.some(g => g.civ === k)).map(([k, x]) => { const l = otros.filter(g => g.civ === k), on = k === yo.civ, no = o.cerrado(k); return `<button class="${on ? 'on' : ''}" data-a="civsala" data-v="${k}" aria-pressed="${on}" title="${x.nombre}${no ? ': bloqueado' : l.length ? `: también lo juega ${esc(l.map(g => g.n).join(' y '))}` : ''}" ${no ? 'disabled' : ''}>${cara({ civ: k, color: on ? yo.color : 'negro' })}${no ? o.candado : ''}${l.length ? `<i class="e-usan">${l.map(g => `<s style="--c:${tinte(g.color)}"></s>`).join('')}</i>` : ''}<b>${x.nombre}</b></button>`; }).join('')}</nav>`;
  // Con qué reglas se juega. toca: si se pueden cambiar ahí mismo.
  function condiciones(s, civ, solo, arriba = '') {
    const dudas = o.avisoReglas();
    return `<section class="e-reglas" aria-label="Reglas de la partida">${arriba}
      <div class="e-bloque"><h3>${icono('gente')}<span>Se juega de a <b>${s.max}</b></span></h3>${s.toca ? `<div class="e-seg" role="group" aria-label="Cuántos juegan">${MESAS.map(x => `<button data-a="opmesa" data-v="${x}" class="${x === s.max ? 'on' : ''}" aria-pressed="${x === s.max}" ${x < s.son ? 'disabled' : ''}>${x} jugadores</button>`).join('')}</div>` : ''}<p>${s.toca && s.son > MESAS[0] ? 'Ya son cuatro personas en la sala.' : 'Entre personas y bots. El mapa y las reglas son los mismos.'}</p></div>
      <div class="e-bloque"><h3>${PV}<span>Gana quien llega a <b>${s.meta}</b> puntos de victoria</span></h3>${s.toca ? `<div class="e-metas" role="group" aria-label="Puntos para ganar">${metas.map(x => `<button data-a="opmeta" data-v="${x}" class="${x === s.meta ? 'on' : ''}${x < s.meta ? ' antes' : ''}" aria-pressed="${x === s.meta}">${x}</button>`).join('')}</div>` : ''}<p><b>${o.duracion[s.meta][0]}.</b> ${o.duracion[s.meta][1]}</p></div>
      <div class="e-bloque"><h3>${o.reloj(s.seg)}<span><b>${s.seg}</b> segundos por turno</span></h3>${s.toca ? `<div class="e-tiempos" role="group" aria-label="Segundos por turno">${SEGUNDOS.map(x => `<button data-a="opseg" data-v="${x}" class="${x === s.seg ? 'on' : ''}" aria-pressed="${x === s.seg}" aria-label="${x} segundos">${o.reloj(x)}${x}</button>`).join('')}</div>` : ''}<p>${solo ? 'El reloj corre cuando juegan al menos dos personas.' : `<b>${o.ritmo[s.seg][0]}.</b> ${o.ritmo[s.seg][1]}`}</p></div>
      <div class="e-bloque"><h3><span>Logros que dan 2 puntos extra</span></h3>${LOGROS.map(k => logro(k, s.logros.includes(k), s.toca, civ)).join('')}${dudas ? `<p class="avisosala" role="status">${dudas}</p>` : ''}</div></section>`;
  }
  const quienEntra = (cual, va) => `<div class="e-bloque"><h3>${llave}Quién puede entrar</h3><div class="e-seg" role="group" aria-label="Quién puede entrar">${Object.entries(ENTRA).map(([k, x]) => `<button ${va(k)} class="${k === cual ? 'on' : ''}" aria-pressed="${k === cual}">${x[0]}</button>`).join('')}</div><p>${ENTRA[cual][1]}</p></div>`;
  const dosVistas = todos => [['Todos lo mío', true], ['Cada uno lo suyo', false]].map(([t, v]) => `<button data-a="${v === todos ? 'nada' : 'impone'}" data-v="${v}" class="${v === todos ? 'on' : ''}" aria-pressed="${v === todos}">${t}</button>`).join('');
  function enMesa() {
    const s = deSala(), w = o.lobby().sala, yo = s.gente.find(g => g.yo) || s.gente[0], otros = s.gente.filter(g => g !== yo), n = libres(s), solo = s.gente.length === 1, falta = s.gente.find(g => g.ausente), frena = o.frena() || (!solo && s.gente.filter(g => !g.ausente).length < 2 ? `Esperando que vuelva ${esc(falta.n)}.` : '');
    const lugares = Array.from({ length: s.max }, (_, i) => s.gente[i] || null), faltan = s.mia ? (w.invitados || []).filter(u => !s.gente.some(g => g.usuario === u)) : [];
    const gente = `<ul class="e-gente n${s.max}">${lugares.map((g, i) => (g ? `<li class="${g.yo ? 'yo' : ''}${g.ausente ? ' ausente' : ''}" style="--c:${tinte(g.color)};--i:${i}">${g.usuario && !g.yo ? `<button class="e-quien" data-a="cuenta" data-v="ver:${esc(g.usuario)}" title="Ver el perfil de ${esc(g.n)}">${cara(g)}</button>` : cara(g)}<span><b>${esc(g.n)}</b><small>${g.ausente ? 'Sin conexión' : w.listos ? (g.listo ? 'Listo' : 'Esperando') : CIVS[g.civ].nombre}${i ? '' : ', anfitrión'}</small></span>${s.mia && !g.yo ? `<button class="e-saca" data-a="salaventana" data-v="quitar:${g.asiento}" aria-label="Quitar a ${esc(g.n)} de la sala" title="Quitar de la sala">${cruz}</button>` : ''}</li>`
      : `<li class="libre" style="--i:${i}">${robot}<span>${faltan[i - s.gente.length] ? `<b>${esc(faltan[i - s.gente.length])}</b><small class="e-falta">Invitado</small>` : '<b>Bot</b><small>Lugar libre</small>'}</span>${s.mia && !s.prepara && !faltan[i - s.gente.length] ? '<button data-a="salaventana" data-v="sumar">Invitar</button>' : ''}</li>`)).join('')}</ul>`;
    const dudan = s.gente.filter(g => !g.listo).map(g => (g.yo ? 'vos' : esc(g.n)));
    const reglas = condiciones(s, yo.civ, solo, s.mia && !solo ? '<p class="e-pacto">Ya hay gente: los cambios valen si aceptan todos.</p>' : !s.mia ? '<p class="e-pacto">Las reglas cambian solo si aceptan todos.</p>' : '');
    const entra = quienEntra(s.entra, k => `data-a="salaentra" data-v="${k}"`), dos = dosVistas(s.todos);
    const piden = s.mia ? w.piden || [] : [], noticias = `${piden.length ? `<section class="pedidos" role="status"><h3>${piden.length === 1 ? 'Alguien quiere entrar' : 'Quieren entrar'}</h3><ul>${piden.map(o.pedido).join('')}</ul></section>` : ''}${o.cambio(w)}${aviso()}`;
    const puedo = !s.todos || s.toca; if (!puedo) elige = null;
    return `<header class="e-arriba"><button class="e-atras" data-a="salirsala" aria-label="Salir de la sala">${flecha}<span>Salir</span></button><h1>${esc(s.nombre)}</h1>${s.mia ? `<button class="e-nombre" data-a="salaventana" data-v="nombre" title="Cambiar el nombre de la sala" aria-label="Cambiar el nombre de la sala">${lapiz}</button>` : ''}<div class="e-cuenta">${o.boton()}</div>${s.prepara ? '' : `<div class="e-invita"><span class="e-cod" role="img" aria-label="Código de la sala: ${[...s.cod].join(' ')}">${[...s.cod].map(x => `<i>${x}</i>`).join('')}</span><input class="oculto" readonly tabindex="-1" value="${o.enlace(s.cod)}" aria-label="Enlace de la sala">${navigator.share && matchMedia('(pointer: coarse)').matches ? `<button class="e-linea" data-a="compartir">${icono('compartir')}<span>Compartir</span></button>` : `<button class="e-linea" data-a="copiar">${icono('enlace')}<span>Copiar enlace</span></button>`}</div>`}</header>
      <main class="e-mesa"><div class="e-ventana"></div>${noticias ? `<div class="e-noticias">${noticias}</div>` : ''}<div class="e-queseve">${visto(s)}${s.toca ? `<div class="e-seg" role="group" aria-label="Qué ve cada jugador">${dos}</div>` : ''}${puedo ? `<button class="e-linea" ${ir('elegir', 'mar')}>Cambiar ${s.todos ? 'mapa y piezas' : 'lo mío'}</button>` : ''}</div>
        <div class="e-panel"><section class="e-lado" aria-label="Jugadores">${gente}${s.mia ? entra : ''}</section><section class="e-elegi"><h2>${CIVS[yo.civ].nombre}<small>Tu imperio y tu color</small></h2>${facciones(yo, otros)}${paleta(yo, otros)}</section>${reglas}</div>
        <div class="e-fin${s.prepara ? ' prepara' : ''}">${w.listos ? `<p class="e-pide" role="status"><i class="ruedita"></i><span>${dudan.length ? `Falta que ${dudan.length === 1 ? 'confirme' : 'confirmen'} ${dudan.join(' y ')}` : 'Empezando'} (${o.resta()})</span></p>${s.mia ? '<button class="e-linea" data-a="listo" data-v="no">Cancelar</button>' : ''}` : s.prepara ? '<p role="status">Todavía no la ve nadie. Elegí las condiciones y creala.</p><button class="avanzar" data-a="publicarsala">Crear sala</button><button class="e-linea" data-a="iniciarsala">Jugar ya con bots</button>' : s.mia ? `<p role="status">${frena || (n > 0 ? `${faltan.length ? `Todavía no entró ${esc(faltan[0])}. ` : ''}Podés empezar ya: ${dice(n, 'lugar libre lo juega un bot', 'lugares libres los juegan bots')}.` : 'La mesa está completa.')}</p><button class="avanzar" data-a="iniciarsala" ${frena ? 'disabled' : ''}>Empezar partida</button>` : `<p class="e-pide"><i class="ruedita"></i>Esperando que empiece ${host(s)}</p>`}</div>${elige ? eligeSkins(s) : ''}</main>`;
  }
  const visible = k => !o.oculto(k) || k === o.yo().civ;
  const PUERTO = { incluido: ['Incluido con el imperio', true], tuyo: ['Ya es tuyo', true], falta: ['Bloqueado', false], viene: ['Bloqueado: viene con el imperio', false] };
  const verPuerto = k => (grupo('puerto') && ['incluido', 'viene'].includes(o.puerto(k)) ? `pieza:civ:${k}:puerto` : `objeto:puerto:${k}`);
  // Un imperio con todo lo suyo. Los que no se tienen también se pueden mirar. Tocar una pieza la abre en grande, para girarla.
  function fichaImperio() {
    const y = o.yo(), k = viendo && visible(viendo) ? viendo : y.civ, no = o.cerrado(k), p = PUERTO[o.puerto(k)];
    return `<nav class="e-imperios" aria-label="Imperio">${Object.entries(CIVS).filter(([x]) => visible(x)).map(([x, c]) => { const mal = o.cerrado(x), on = x === k; return `<button class="${on ? 'on' : ''}${mal ? ' cerrado' : ''}" ${mal ? ir('ver', x) : 'data-a="civsala" data-v="' + x + '"'} aria-pressed="${on}" title="${c.nombre}${mal ? ': bloqueado' : ''}">${cara({ civ: x, color: on ? y.color : 'negro' })}${mal ? o.candado : ''}<b>${c.nombre}</b></button>`; }).join('')}</nav>
      ${paleta(y, [])}
      <section class="e-reino" aria-label="${CIVS[k].nombre}"><div class="e-lamina"><img src="/facciones/fondo/${k}.webp" alt=""><h3>${CIVS[k].titulo}<small>${no ? 'Bloqueado' : 'Tu imperio preferido'}</small></h3></div><p>${o.lema(k)}</p>
        ${no ? `<button class="e-linea" data-a="cuenta" data-v="objeto:civ:${k}">${o.candado}Cómo conseguirlo</button>` : ''}
        <div class="e-piezas">${PIEZAS.map(([g, n, parte]) => `<button data-a="cuenta" data-v="pieza:civ:${k}:${parte}" title="Ver en grande"><img data-skin="${g}:${k}~${y.color}" alt=""><b>${n}</b></button>`).join('')}
          <button class="e-supuerto ${p[1] ? 'tengo' : 'falta'}" data-a="cuenta" data-v="${verPuerto(k)}" title="Ver en grande"><img data-skin="puerto:${k}~${y.color}" alt="">${p[1] ? '' : o.candado}<span><b>Puerto propio</b><small>${grupo('puerto').lista.find(x => x.id === k).nombre}</small><em>${p[0]}</em></span></button></div></section>
      <p>Con tu imperio y tu color entrás a cada partida. Si el color ya lo tiene otro, te toca uno libre al azar.</p>`;
  }
  // Los cambios se ven en la isla mientras se elige: por eso la hoja no la tapa. Solo se ofrece lo que uno tiene.
  const faltanMas = n => (n ? `<p>${n === 1 ? 'Hay 1 más' : `Hay ${n} más`} para conseguir en <button data-a="cuenta" data-v="coleccion">tu colección</button>.</p>` : '');
  function eligeSkins(s) {
    if (!s && elige === 'imperio') return hoja(s, `<div class="e-soy">${fichaImperio()}</div>`);
    if (!s && elige === 'puerto') return hoja(s, `<div class="e-puertos"><p>No se eligen: cada puerto aparece solo cuando jugás con su imperio y construís junto a un muelle.</p>${Object.keys(CIVS).filter(visible).map(k => { const p = PUERTO[o.puerto(k)]; return `<button class="${p[1] ? 'tengo' : 'falta'}" data-a="cuenta" data-v="${verPuerto(k)}"><img data-skin="puerto:${k}~${o.yo().color}" alt="">${p[1] ? '' : o.candado}<b>${grupo('puerto').lista.find(x => x.id === k).nombre}</b><small>${CIVS[k].nombre}. ${p[0]}</small></button>`; }).join('')}</div>`);
    if (!s && elige === 'logros') { const { logros = [], distintivos = [] } = o.logros(); return hoja(s, htmlElegir(logros, distintivos)); }
    if (!s && elige === 'icono') {
      const y = o.yo(), l = grupo('retrato').lista, mios = l.filter(x => o.suyo(`retrato:${x.id}`));
      return hoja(s, `<div class="e-iconos">${[null, ...mios].map(x => { const on = (y.retrato || null) === (x ? x.id : null); return `<button data-a="miicono" data-v="${x ? x.id : ''}" class="${on ? 'on' : ''}" aria-pressed="${on}">${cara({ ...y, retrato: x && x.id, n: x ? x.nombre : CIVS[y.civ].nombre })}<b>${x ? x.nombre : 'Tu imperio'}</b></button>`; }).join('')}${faltanMas(l.length - mios.length)}</div>`);
    }
    if (elige === 'caritas') {
      let faltan = 0;
      const filas = CARAS.map(k => { const l = grupo(k).lista, mias = l.filter(x => o.suyo(`${k}:${x.id}`)), v = skinDe(o.skins(), k); faltan += l.length - mias.length;
        return `<section><h3>${CARITAS[k]}</h3><div>${[null, ...mias].map(x => { const on = (v ? v.id : null) === (x ? x.id : null), n = x ? CIVS[x.id].nombre : 'Original'; return `<button data-a="skin" data-v="${k}:${x ? x.id : ''}" class="${on ? 'on' : ''}" aria-pressed="${on}">${o.carita(k, x && x.id)}<b>${n}</b></button>`; }).join('')}</div></section>`; }).join('');
      return hoja(s, `<div class="e-caritas"><p>Elegí el dibujo de cada reacción. Las ven todos cuando las mandás desde Avisar.</p>${filas}${faltanMas(faltan)}</div>`);
    }
    const g = grupo(elige), v = skinDe(o.skins(), elige), mias = g.lista.filter(x => o.suyo(`${elige}:${x.id}`)), faltan = g.lista.length - mias.length;
    return hoja(s, `<div class="${elige === 'mar' ? 'mapas' : ''}">${[null, ...mias].map(x => { const on = (v ? v.id : null) === (x ? x.id : null); return `<button data-a="skin" data-v="${elige}:${x ? x.id : ''}" class="${on ? 'on' : ''}" aria-pressed="${on}">${elige === 'mar' ? `<img src="/mapas/${x ? x.id : 'original'}.webp" alt="">` : `<img data-skin="${elige}:${x ? x.id : 'original'}" alt="">`}<b>${x ? x.nombre : 'Original'}</b></button>`; }).join('')}${faltanMas(faltan)}</div>`);
  }
  const hoja = (s, cuerpo) => `<section class="e-elige${s ? '' : ` e-casa${antesElige ? '' : ' asoma'}`}" role="${s ? 'dialog' : 'region'}" aria-label="${s ? 'El mapa y las piezas de la partida' : 'Personalizar tu isla'}"><header><h2>${!s ? 'Personalizar' : s.todos ? 'Mapa y piezas' : 'Tu mapa y tus piezas'}</h2><button class="e-linea" ${ir('elegir')}>Listo</button></header>
      <nav aria-label="Qué cambiar">${s ? '' : `<button ${ir('grupo', 'imperio')} class="${elige === 'imperio' ? 'on' : ''}" aria-pressed="${elige === 'imperio'}">Imperio y color</button><button ${ir('grupo', 'puerto')} class="${elige === 'puerto' ? 'on' : ''}" aria-pressed="${elige === 'puerto'}">Puertos</button><button ${ir('grupo', 'icono')} class="${elige === 'icono' ? 'on' : ''}" aria-pressed="${elige === 'icono'}">Icono</button><button ${ir('grupo', 'logros')} class="${elige === 'logros' ? 'on' : ''}" aria-pressed="${elige === 'logros'}">Logros</button>`}${VISIBLES.map(k => `<button ${ir('grupo', k)} class="${k === elige ? 'on' : ''}" aria-pressed="${k === elige}">${k === 'mar' ? 'Mapa' : grupo(k).nombre}</button>`).join('')}<button ${ir('grupo', 'caritas')} class="${elige === 'caritas' ? 'on' : ''}" aria-pressed="${elige === 'caritas'}">Reacciones</button>${s && o.conBots() ? '<button data-a="skindueno" data-v="0">Bots</button>' : ''}</nav>
      ${cuerpo}</section>`;

  // ---- El fondo: un solo lienzo, que se vuelve a colgar en cada redibujo
  function sentados(s) {
    if (s) return s.gente;
    if (visita) return [{ civ: visita.civ, color: visita.color, yo: true }];
    const y = o.yo(); return [{ civ: y.civ, color: y.color, yo: true }];
  }
  function mundo() {
    if (!telon) return;
    const s = enSala() ? deSala() : null, sk = visita && !s ? visita.skins : skinsDeSala(s);
    // La foto está para la primera carga: después, la isla que se veía espera a la nueva.
    if (!lienzo.classList.contains('listo')) telon.src = fotoMapa(sk);
    if (mesa) mesa.poner(sk, sentados(s).map(g => ({ civ: g.civ, tinte: tinte(g.color), ...(g.yo ? { yo: true } : {}) })), !s);
  }
  // Un mapa pesado tarda en armarse en un celular: se avisa sobre la isla, que mientras sigue a la vista.
  let cartelMapa = null;
  function armando(si) {
    if (!si) { if (cartelMapa) cartelMapa.hidden = true; return; }
    if (!cartelMapa) { cartelMapa = document.createElement('p'); cartelMapa.className = 'e-armando'; cartelMapa.setAttribute('role', 'status'); cartelMapa.innerHTML = '<i></i>Preparando el mapa'; }
    cartelMapa.hidden = false; if (!cartelMapa.isConnected && lienzo && lienzo.isConnected) lienzo.parentElement.append(cartelMapa);
    const v = document.querySelector('#entradas .e-ventana'), q = lienzo && lienzo.getBoundingClientRect(), b = v && v.getBoundingClientRect();
    if (b && b.width) { cartelMapa.style.left = `${b.left - q.left + b.width / 2}px`; cartelMapa.style.top = `${b.top - q.top + b.height / 2}px`; }
  }
  // escondida: se arma antes de tocar Jugar, mientras se mira la portada, y así la ola sale enseguida.
  let escondite = null;
  function crear(escondida) {
    telon = new Image(); telon.className = 'e-telon'; telon.alt = '';
    lienzo = document.createElement('canvas'); lienzo.className = 'e-mundo'; lienzo.setAttribute('aria-hidden', 'true');
    copia = document.createElement('canvas'); copia.className = 'e-copia'; copia.setAttribute('aria-hidden', 'true');
    const mio = ++turno;
    import('./vista/mesa3d.js').then(({ crearMesa }) => { if (mio !== turno) return; mesa = crearMesa(lienzo, () => { const v = document.querySelector('#entradas .e-ventana'); return v && v.getBoundingClientRect(); }, copia, { nace: o.nace, loseta: o.loseta, prepara: armando, ...(escondite ? { antes: { ensayar: o.ensayar } } : { llegada: o.llegada() }) }); mundo(); }, err => console.error(err));
    if (escondida) { escondite = document.createElement('div'); escondite.className = 'e-escondite'; escondite.append(lienzo, copia); document.body.append(escondite); }
  }
  function colgar(raiz) {
    if (!lienzo) crear(false);
    if (escondite) { escondite.remove(); escondite = null; if (mesa) mesa.salir(o.llegada()); }
    raiz.querySelector('.e-todo').prepend(telon, lienzo, copia); if (cartelMapa) raiz.querySelector('.e-todo').append(cartelMapa);
    mundo();
  }
  // Al escribir o filtrar cambian solo los resultados: el campo no se toca.
  function filtrar(raiz) {
    raiz.querySelector('.e-hojea').innerHTML = resultados(); raiz.querySelector('.e-cuantas').innerHTML = cuantas(); raiz.querySelector('.e-detalle').innerHTML = detalle(); raiz.querySelector('.e-hay').classList.toggle('sola', !actual());
    raiz.querySelectorAll('.e-filtros label').forEach((x, i) => x.classList.toggle('on', !!filtro[FILTROS[i][0]])); ponerFotos(raiz, true);
  }
  // El volcán del mapa de lava es lo que más tarda: se va calculando mientras se mira la lista de mapas.
  const adelantar = () => { if (elige === 'mar' && mesa && o.suyo('mar:lava')) import('./vista/volcan.js').then(m => m.prepararVolcan()).catch(() => {}); };
  const HACE = {
    abrir(v) { if (v === 'crear' && o.ocupada()) return; modal = v; elige = viendo = null; mirada = null; if (v === 'crear') { o.nueva(); idea = { nombre: '', entra: 'permiso' }; } },
    cerrar() { modal = null; mirada = null; }, lista() { mirada = null; }, mirar(v) { mirada = v; },
    limpiar() { busca = ''; filtro = {}; pedida = null; },
    codigo(v) { pedida = mirada = v; o.mirar(v); },
    entra(v) { idea.entra = v; }, crear() { if (!o.ocupada()) o.crear(idea); }, ver(v) { viendo = v; },
    volver() { visita = null; },
    elegir(v) { elige = v || null; viendo = null; o.propias(); adelantar(); }, grupo(v) { elige = v; viendo = null; adelantar(); },
  };
  return {
    html() {
      const i = o.invitada(); if (i && i !== invitacion) { invitacion = mirada = i; modal = 'buscar'; visita = null; }
      const dentro = enSala(); if (dentro) { modal = pedida = mirada = visita = null; if (['imperio', 'puerto', 'icono', 'logros'].includes(elige)) elige = null; }
      const cuerpo = dentro ? enMesa() : lista(), vista = dentro ? 'mesa' : visita ? 'visita' : 'salas', yo = o.yo();
      const clase = `portada v-${dentro ? 'mesa' : 'salas'}${visita ? ' v-visita' : ''}${elige ? ' eligiendo' : ''}${vista === anterior ? '' : ' entra'}`;
      anterior = vista; antesModal = modal; antesElige = elige;
      return `<div id="entradas" class="${clase}" data-pag="jugar-${vista}" style="--c:${tinte(yo.color)}"><div class="e-todo"><div class="e-capa">${cuerpo}</div></div></div>`;
    },
    // Llegó la lista de nuevo mientras se escribe o se elige un filtro: se cambia sin tocar el campo. Devuelve si alcanzó con eso.
    refrescar() {
      const act = document.activeElement, raiz = act && act.dataset.f && act.closest('#entradas');
      if (!raiz || enSala() || !raiz.isConnected || anterior !== 'salas') return false;
      if (act.dataset.f !== 'nombre') filtrar(raiz);
      return true;
    },
    // Antes de redibujar se anota lo bajado; después se repone y se cuelga la isla.
    guardar(capa) {
      const corre = [...capa.querySelectorAll('#entradas')].flatMap(r => [...r.querySelectorAll(CORREN)]).map(x => [x.className || x.parentElement.className + x.tagName, x.scrollTop, x.scrollLeft]), antes = elige;
      return () => {
        const raiz = capa.querySelector('#entradas'); if (!raiz) return;
        for (const [k, y, x] of corre) { const n = [...raiz.querySelectorAll(CORREN)].find(q => (q.className || q.parentElement.className + q.tagName) === k); if (n) { n.scrollTop = y; n.scrollLeft = x; } }
        const hoja = raiz.querySelector('.e-elige > div'); if (hoja && antes !== elige) hoja.scrollTop = 0;
        raiz.oninput = ev => { const k = ev.target.dataset.f; if (!k) return; if (k === 'nombre') { idea.nombre = ev.target.value; return; } if (k === 'busca') busca = ev.target.value; else filtro[k] = ev.target.value; pedida = null; filtrar(raiz); };
        ponerFotos(raiz, true); colgar(raiz);
      };
    },
    tocar(v) {
      const i = v.indexOf(':'), que = v.slice(0, i); o.clic(); if (caida()) mirada = null; HACE[que](v.slice(i + 1)); o.pintar();
      if (que === 'grupo' || que === 'ver') { const h = document.querySelector('.e-elige > div'); if (h) h.scrollTop = 0; }
      // En el celular los grupos van en una fila que se corre: el elegido queda a la vista.
      const va = elige && document.querySelector('.e-elige > nav .on'); if (va) { const f = va.parentElement, a = va.getBoundingClientRect(), b = f.getBoundingClientRect(); f.scrollLeft += a.left - b.left - (b.width - a.width) / 2; }
      if (que === 'abrir') { const f = document.querySelector('.e-modal .e-x'); if (f) f.focus({ preventScroll: true }); }
      if (que === 'cerrar' || (que === 'elegir' && !elige)) { const f = document.querySelector('.e-tres-b'); if (f) f.focus({ preventScroll: true }); }
      if (que === 'elegir' && elige) { const m = document.querySelector('#entradas .e-mesa'); if (m) m.scrollTop = 0; }
    },
    // Escape: cierra lo de más arriba. Devuelve si había algo para cerrar.
    atras() { if (visita) visita = null; else if (modal) { if (chica.matches && mirada) mirada = null; else modal = mirada = null; } else if (elige) elige = viendo = null; else return false; o.clic(); o.pintar(); return true; },
    // Viaja a la isla de otro jugador, o vuelve a la propia con null.
    visitar(j) { visita = j; modal = mirada = elige = viendo = null; },
    foto: () => (mesa ? mesa.foto() : null),
    // Va armando la isla propia sin mostrarla. Si ya está, la pone al día con lo que se lleva puesto.
    adelantar() { if (enSala() || visita) return; if (!lienzo) crear(true); else if (escondite) mundo(); },
    // Fuera de esta pantalla no se dibuja nada. enPortada: ahí se conserva la que está escondida.
    apagar(enPortada) { if (!lienzo || (enPortada && escondite)) return; if (escondite) { escondite.remove(); escondite = null; } turno++; if (mesa) mesa.soltar(); if (cartelMapa) cartelMapa.remove(); cartelMapa = null; lienzo.remove(); telon.remove(); copia.remove(); lienzo = telon = copia = mesa = null; anterior = ''; antesModal = antesElige = modal = mirada = elige = viendo = visita = null; },
  };
}
