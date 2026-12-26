// Propuesta para todo el recorrido de "Jugar", a pantalla completa y navegable. Es de muestra: las salas y la gente son inventadas
// y nada llega al servidor. Se abre desde Assets, "Pantalla de jugar".
// Son dos momentos: elegir sala (o crear la propia) y la mesa. De fondo está siempre la isla de verdad, como se va a jugar.
import './entradas.css';
import { CIVS, COLORES, COLOR_DE_CIV, TERRENOS, LOGROS, LOGROS_MIN, META_MIN, META_MAX, SEGUNDOS, RUTA_MIN, EJERCITO_MIN, PUERTO_MIN } from './juego/consts.js';
import { icono } from './iconos.js';
import { GRUPOS, elegidos, ponerFotos, skinDe } from './vista/skins.js';

const p = (n, civ, color = COLOR_DE_CIV[civ]) => ({ n, civ, color });
// todos: las skins del anfitrión valen para toda la mesa. Si no, cada uno ve las suyas.
const SALAS = [
  { cod: '4821', nombre: 'Sala de Lucía', meta: 10, seg: 90, logros: LOGROS, amigo: 'Lucía es tu amiga', todos: true, skins: { mar: 'tortuga', dado: 'cerezo', bandidos: 'dragon', ficha: 'elfos', hex: { bosque: 'cerezos', pradera: 'unicornios' } }, gente: [p('Lucía', 'maya'), p('Tomás', 'roma'), p('Mora', 'elfos')] },
  { cod: '7306', nombre: 'Noche de domingo', meta: 12, seg: 120, logros: ['ruta', 'ejercito'], entra: 'permiso', todos: true, skins: { mar: 'lava', dado: 'lava', bandidos: 'incendio', ficha: 'orcos', hex: { montana: 'volcan', barrial: 'volcanico' } }, gente: [p('Bruno', 'orcos'), p('Inés', 'india'), p('Ramiro', 'orcos', 'negro')] },
  { cod: '1195', nombre: 'Partida corta', meta: 8, seg: 45, logros: LOGROS, gente: [p('Vera', 'china'), p('Julián', 'muertos')] },
  { cod: '6042', nombre: 'Sala de Nadia', meta: 10, seg: 90, logros: ['ruta', 'puerto'], todos: true, skins: { mar: 'mesa', dado: 'romano', hex: {} }, gente: [p('Nadia', 'roma')] },
  { cod: '3358', nombre: 'Los de siempre', meta: 11, seg: 60, logros: LOGROS, entra: 'permiso', todos: true, skins: { mar: 'galaxia', dado: 'numero', bandidos: 'tornado', ficha: 'plata', hex: { montana: 'cristales' } }, gente: [p('Facundo', 'muertos')] },
  { cod: '8127', nombre: 'Para aprender', meta: 8, seg: 180, logros: LOGROS, gente: [p('Olivia', 'egipto'), p('Dante', 'maya')] },
  { cod: '2954', nombre: 'Sala de Emilia', meta: 9, seg: 60, logros: ['ejercito', 'puerto'], todos: true, skins: { mar: 'hielo', bandidos: 'helada', hex: { bosque: 'nevado', montana: 'glaciar' } }, gente: [p('Emilia', 'india'), p('Bautista', 'china')] },
];
// No está en la lista: se entra solo con el código.
const PRIVADA = { cod: '2740', nombre: 'Sala de Paula', meta: 10, seg: 120, logros: LOGROS, entra: 'privada', todos: true, skins: { mar: 'flor', hex: { campos: 'girasoles' } }, gente: [p('Paula', 'china')] };
const MAS_GENTE = [p('Camila', 'egipto'), p('Iván', 'china'), p('Renata', 'india'), p('Simón', 'maya')];
const LLEGAN = [p('Lucía', 'maya'), p('Bruno', 'orcos'), ...MAS_GENTE];
// Si la cuenta no tiene nada elegido, algo para que la muestra no quede vacía.
const EJEMPLO = { mar: 'nubes', dado: 'egiptograbado', bandidos: 'lobos', ficha: 'oro', hex: { bosque: 'otono', campos: 'girasoles' } };
const HEX = Object.keys(TERRENOS), VISIBLES = ['mar', ...HEX, 'ficha', 'bandidos', 'dado'];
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
const llave = trazo('<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
const PV = '<img class="e-pv" src="/iconos/pv.png" alt="">';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const dice = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`, tinte = c => COLORES[c].color;
const CORREN = '.e-mesa, .e-otras ul, .e-imperios, .e-elige > div, .e-hojea, .e-reglas, .e-lado, .e-panel';

// o: { clic, bot (dibujo), candado, cerrado(civ), nombre, skins, duracion, ritmo, reloj(seg) }
export function abrirEntradas(o) {
  const el = document.createElement('div'), previo = document.activeElement, propias = elegidos(o.skins).some(x => VISIBLES.includes(x.que));
  let mias = propias ? o.skins : EJEMPLO; const copia = s => ({ ...s, hex: { ...s.hex } });
  el.id = 'entradas'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Propuesta para la pantalla de jugar');
  el.innerHTML = '<div class="e-todo"><img class="e-telon" alt=""><canvas class="e-mundo" aria-hidden="true"></canvas><div class="e-capa"></div></div><div class="e-muestra" role="toolbar" aria-label="Muestra"></div>';
  const capa = el.querySelector('.e-capa'), telon = el.querySelector('.e-telon');
  let vista = 'salas', hay = true, tam = 4, civ = 'egipto', color = 'dorado', gusto = null, sala = null, mirada = null, abierta = false, pide = null, elige = null, aviso = '', relojes = [], anterior = '', busca = '', filtro = {}, mesa = null, cerrado = false;
  const luego = (f, ms) => relojes.push(setTimeout(f, ms));
  const parar = () => { relojes.forEach(clearTimeout); relojes = []; };
  const yo = () => ({ n: o.nombre, civ, color, yo: true });
  const conColor = (gente, g) => { const u = gente.map(x => x.color); return u.includes(g.color) ? { ...g, color: Object.keys(COLORES).find(k => !u.includes(k)) } : g; };
  // Con mesas más grandes, las mismas salas con más gente: para ver cómo crece el diseño.
  const llenar = (s, i) => { const gente = [...s.gente]; for (const g of MAS_GENTE.slice(0, Math.max(0, tam - 4 - i % 3))) gente.push(conColor(gente, g)); return { entra: 'publica', ...s, max: tam, gente }; };
  const salas = () => (!hay ? [] : SALAS.map(llenar).sort((a, b) => !!b.amigo - !!a.amigo || a.max - a.gente.length - (b.max - b.gente.length)));
  const vistas = () => { const q = llano(busca); return salas().filter(s => (!q || s.cod === q || llano(`${s.nombre} ${s.gente.map(g => g.n).join(' ')}`).includes(q)) && FILTROS.every(([k, , , pasa]) => !filtro[k] || pasa(s, filtro[k]))); };
  const actual = () => { const l = vistas(); return l.find(s => s.cod === mirada) || l[0] || null; };
  const libres = s => s.max - s.gente.length, activos = () => !!busca || Object.values(filtro).some(Boolean);
  const skinsDeSala = s => (s && s.todos ? s.skins : mias);
  const elMapa = s => { const v = skinDe(s, 'mar'); return v ? v.nombre : 'Mapa original'; };
  const fotoMapa = s => `/mapas/${(skinDe(s, 'mar') || { id: 'original' }).id}.webp`;

  // ---- Piezas compartidas
  const cara = g => `<span class="hexa" style="--c:${tinte(g.color)}" title="${esc(g.n || CIVS[g.civ].nombre)}"><span><img src="/facciones/cara/${g.civ}.webp" alt=""></span></span>`;
  const hueco = `<span class="hexa e-hueco"><span>${mas}</span></span>`, robot = `<span class="hexa e-bot"><span>${o.bot}</span></span>`;
  const caras = s => `<div class="e-caras${s.max > 4 ? ' panal' : ''}" style="--fila:${Math.ceil(s.max / 2)}" role="img" aria-label="${s.gente.length} de ${s.max} jugadores">${s.gente.map(cara).join('')}${hueco.repeat(libres(s))}</div>`;
  const quienes = s => s.gente.map(g => esc(g.n)).join(', ').replace(/, ([^,]*)$/, ' y $1');
  const host = s => (s.mia ? 'vos' : esc(s.gente[0].n));
  // Qué se va a ver en la partida: lo del anfitrión o lo de cada uno. Es lo primero que se avisa.
  const queSeVe = s => (s.todos ? [s.mia ? 'Se juega con tu mapa y tus piezas' : `Se juega con el mapa y las piezas de ${host(s)}`, `Todos ven lo mismo: ${elMapa(s.skins)}.`] : ['Cada jugador ve su propio mapa y sus piezas', `Vos vas a ver lo tuyo: ${elMapa(mias)}.`]);
  const puestas = sk => VISIBLES.map(k => [k, skinDe(sk, k)]).filter(x => x[1] && x[0] !== 'mar');
  const cosas = sk => { const l = puestas(sk); return l.length ? `<ul class="e-cosas">${l.map(([k, v]) => `<li><img data-skin="${k}:${v.id}" alt=""><span><small>${grupo(k).nombre}</small>${v.nombre}</span></li>`).join('')}</ul>` : ''; };
  const visto = s => { const [a, b] = queSeVe(s); return `<div class="e-visto${s.todos ? '' : ' propio'}"><b>${a}</b><span>${b}</span></div>`; };
  const logro = (k, si, toca) => `<${toca ? `button role="switch" aria-checked="${si}" data-ir="logro:${k}"` : 'div'} class="e-logro${si ? '' : ' no'}"><img src="/bonos/${k}-${civ}.jpeg" alt=""><span><b>${BONO[k][0]}</b><small>${si || toca ? BONO[k][1] : 'En esta partida no se juega.'}</small></span><strong>${si ? '+2' : 'No'}</strong></${toca ? 'button' : 'div'}>`;
  const entrar = s => (pide === s.cod ? `<span class="e-pide" role="status"><i class="ruedita"></i>Le avisamos a ${host(s)}. Esperá que te acepte.</span>` : `<button class="avanzar" data-ir="entrar:${s.cod}">${s.entra === 'permiso' ? 'Pedir entrar' : 'Entrar'}</button>`);

  // ---- Las salas
  const resultados = () => {
    const l = vistas(), s = actual(), q = busca.trim();
    if (!hay) return '<div class="e-nada"><h2>Todavía no hay salas abiertas</h2><p>Creá la tuya: podés empezar enseguida con bots o esperar gente.</p></div>';
    if (!l.length) return `<div class="e-nada"><h2>${/^\d{4}$/.test(q) ? `Código ${q}` : 'Ninguna sala coincide'}</h2><p>${/^\d{4}$/.test(q) ? 'No está en la lista: puede ser una sala privada.' : 'Probá con otro nombre o sacá algún filtro.'}</p>${/^\d{4}$/.test(q) ? `<button class="e-linea" data-ir="codigo:${q}">Entrar con este código</button>` : '<button class="e-linea" data-ir="limpiar">Borrar la búsqueda</button>'}</div>`;
    return `<ul>${l.map((x, i) => `<li style="--i:${i}"><button data-ir="mirar:${x.cod}" aria-pressed="${x === s}" class="${x === s ? 'on' : ''}"><img src="${fotoMapa(skinsDeSala(x))}" alt=""><span><b>${esc(x.nombre)}</b><small>${x.meta} puntos, ${x.seg} seg${x.amigo ? '. <em>Con amigos</em>' : ''}</small><small class="${x.todos ? 'suyo' : ''}">${x.todos ? `Mapa de ${host(x)}` : 'Cada uno ve lo suyo'}${x.entra === 'permiso' ? ', con permiso' : ''}</small></span><strong>${x.gente.length}<small> de ${x.max}</small></strong></button></li>`).join('')}</ul>`;
  };
  const detalle = () => {
    const s = actual(); if (!s) return '<section class="e-sala vacia"><div class="e-ventana"></div></section>';
    return `<section class="e-sala"><div class="e-ventana"></div><div class="e-datos">
      <header><div><h2>${esc(s.nombre)}</h2><p>${s.amigo ? `<em>${s.amigo}.</em> ` : ''}${s.gente.length > 1 ? 'Están' : 'Está'} ${quienes(s)}. ${libres(s) === 1 ? 'Queda 1 lugar' : `Quedan ${libres(s)} lugares`}.</p></div>${caras(s)}</header>
      <div class="e-aviso-skins">${visto(s)}${cosas(skinsDeSala(s))}</div>
      <div class="e-resumen"><div class="e-dato">${PV}<b>${s.meta}</b><span>puntos de victoria<small>${o.duracion[s.meta][0]}</small></span></div><div class="e-dato">${o.reloj(s.seg)}<b>${s.seg}</b><span>segundos por turno<small>${o.ritmo[s.seg][0]}</small></span></div></div>
      <div class="e-logros">${LOGROS.map(k => logro(k, s.logros.includes(k))).join('')}</div>
      <div class="e-va">${entrar(s)}</div></div></section>`;
  };
  const lista = () => `<header class="e-arriba"><button class="e-atras" data-ir="${abierta ? 'lista' : 'cerrar'}">${flecha}<span>Inicio</span></button><h1>Jugar</h1></header>
    <main class="e-elegir${abierta ? ' mirando' : ''}">${detalle()}
      <section class="e-otras"><div class="e-busca">${lupa}<input type="search" data-f="busca" value="${esc(busca)}" placeholder="Buscar por nombre, jugador o código" aria-label="Buscar salas por nombre, jugador o código" autocomplete="off"></div>
        <div class="e-filtros">${FILTROS.map(([k, n, ops]) => `<label class="${filtro[k] ? 'on' : ''}"><span>${n}</span><select data-f="${k}"><option value="">Todos</option>${Object.entries(ops).map(([v, t]) => `<option value="${v}" ${filtro[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}</div>
        <p class="e-cuantas" role="status">${cuantas()}</p><div class="e-hojea">${resultados()}</div>
        <button class="e-crear" data-ir="crear"><b>Crear tu sala</b><small>Con bots, con amigos o abierta a todos</small></button></section></main>`;
  const cuantas = () => { const n = vistas().length; return !hay ? 'Buscando salas. Apenas se abra una, aparece acá.' : activos() ? `${dice(n, 'sala coincide', 'salas coinciden')} de ${salas().length}. <button data-ir="limpiar">Borrar filtros</button>` : `<i></i>${dice(n, 'sala abierta', 'salas abiertas')} para entrar ahora`; };

  // ---- La mesa: todo en un solo lugar. El anfitrión toca las condiciones ahí mismo.
  const mia = () => sala.mia, otros = () => sala.gente.filter(g => !g.yo);
  const lugares = () => Array.from({ length: sala.max }, (_, i) => sala.gente[i] || null);
  const gente = () => `<ul class="e-gente n${sala.max}">${lugares().map((g, i) => (g ? `<li class="${g.yo ? 'yo' : ''}" style="--c:${tinte(g.color)};--i:${i}">${cara(g)}<span><b>${esc(g.n)}</b><small>${CIVS[g.civ].nombre}${i ? '' : ', anfitrión'}</small></span>${mia() && !g.yo ? `<button class="e-saca" data-ir="sacar:${esc(g.n)}" aria-label="Quitar a ${esc(g.n)} de la sala" title="Quitar de la sala">${cruz}</button>` : ''}</li>` : `<li class="libre" style="--i:${i}">${robot}<span><b>Bot</b><small>Lugar libre</small></span><button data-ir="invitar">Invitar</button></li>`)).join('')}</ul>`;
  const colores = () => `<div class="e-colores" role="group" aria-label="Tu color">${Object.entries(COLORES).map(([k, x]) => { const d = otros().find(g => g.color === k); return `<button class="${k === color ? 'on' : ''}" style="--c:${x.color}" data-ir="color:${k}" aria-pressed="${k === color}" aria-label="${x.nombre}${d ? `, lo tiene ${esc(d.n)}` : ''}" title="${x.nombre}${d ? `: lo tiene ${esc(d.n)}` : ''}" ${d ? 'disabled' : ''}>${d ? `<img src="/facciones/cara/${d.civ}.webp" alt="">` : ''}</button>`; }).join('')}</div>`;
  const imperios = () => `<nav class="e-imperios" aria-label="Tu imperio">${Object.entries(CIVS).map(([k, x]) => { const l = otros().filter(g => g.civ === k); return `<button class="${k === civ ? 'on' : ''}" data-ir="civ:${k}" aria-pressed="${k === civ}" title="${x.nombre}${o.cerrado(k) ? ': bloqueado' : l.length ? `: también lo juega ${esc(l.map(g => g.n).join(' y '))}` : ''}" ${o.cerrado(k) ? 'disabled' : ''}>${cara({ civ: k, color: k === civ ? color : 'negro' })}${o.cerrado(k) ? o.candado : ''}${l.length ? `<i class="e-usan">${l.map(g => `<s style="--c:${tinte(g.color)}"></s>`).join('')}</i>` : ''}<b>${x.nombre}</b></button>`; }).join('')}</nav>`;
  const metas = Array.from({ length: META_MAX - META_MIN + 1 }, (_, i) => META_MIN + i);
  const seg3 = (que, ops, v, nombre) => `<div class="e-seg" role="group" aria-label="${nombre}">${ops.map(([k, t]) => `<button data-ir="${que}:${k}" class="${k === v ? 'on' : ''}" aria-pressed="${k === v}">${t}</button>`).join('')}</div>`;
  const reglas = () => `<section class="e-reglas" aria-label="Reglas de la partida">
    <div class="e-bloque"><h3>${PV}<span>Gana quien llega a <b>${sala.meta}</b> puntos de victoria</span></h3>${mia() ? `<div class="e-metas" role="group" aria-label="Puntos para ganar">${metas.map(n => `<button data-ir="meta:${n}" class="${n === sala.meta ? 'on' : ''}${n < sala.meta ? ' antes' : ''}" aria-pressed="${n === sala.meta}">${n}</button>`).join('')}</div>` : ''}<p><b>${o.duracion[sala.meta][0]}.</b> ${o.duracion[sala.meta][1]}</p></div>
    <div class="e-bloque"><h3>${o.reloj(sala.seg)}<span><b>${sala.seg}</b> segundos por turno</span></h3>${mia() ? `<div class="e-tiempos" role="group" aria-label="Segundos por turno">${SEGUNDOS.map(n => `<button data-ir="seg:${n}" class="${n === sala.seg ? 'on' : ''}" aria-pressed="${n === sala.seg}" aria-label="${n} segundos">${o.reloj(n)}${n}</button>`).join('')}</div>` : ''}<p><b>${o.ritmo[sala.seg][0]}.</b> ${o.ritmo[sala.seg][1]}</p></div>
    <div class="e-bloque"><h3><span>Logros que dan 2 puntos extra</span></h3>${LOGROS.map(k => logro(k, sala.logros.includes(k), mia())).join('')}</div></section>`;
  // Los cambios se ven en la isla mientras se elige: por eso la hoja no la tapa.
  const eligeSkins = () => { const g = grupo(elige), v = skinDe(skinsDeSala(sala), elige), ops = [null, ...g.lista]; return `<section class="e-elige" role="dialog" aria-label="El mapa y las piezas de la partida"><header><h2>${sala.todos ? 'Mapa y piezas' : 'Tu mapa y tus piezas'}</h2><button class="e-linea" data-ir="elegir">Listo</button></header>
    <nav aria-label="Qué cambiar">${VISIBLES.map(k => `<button data-ir="grupo:${k}" class="${k === elige ? 'on' : ''}" aria-pressed="${k === elige}">${k === 'mar' ? 'Mapa' : grupo(k).nombre}</button>`).join('')}</nav>
    <div class="${elige === 'mar' ? 'mapas' : ''}">${ops.map(x => { const on = (v ? v.id : null) === (x ? x.id : null); return `<button data-ir="skin:${x ? x.id : ''}" class="${on ? 'on' : ''}" aria-pressed="${on}">${elige === 'mar' ? `<img src="/mapas/${x ? x.id : 'original'}.webp" alt="">` : `<img data-skin="${elige}:${x ? x.id : ''}" alt="">`}<b>${x ? x.nombre : 'Original'}</b></button>`; }).join('')}</div></section>`; };
  const acceso = () => (mia() ? `<div class="e-bloque"><h3>${llave}Quién puede entrar</h3>${seg3('entra', Object.entries(ENTRA).map(([k, x]) => [k, x[0]]), sala.entra, 'Quién puede entrar')}<p>${ENTRA[sala.entra][1]}</p></div>` : '');
  const enMesa = () => { const n = libres(sala); return `<header class="e-arriba"><button class="e-atras" data-ir="salir">${flecha}<span>Salir</span></button><h1>${esc(sala.nombre)}</h1><div class="e-invita"><span class="e-cod" role="img" aria-label="Código de la sala: ${[...sala.cod].join(' ')}">${[...sala.cod].map(x => `<i>${x}</i>`).join('')}</span><button class="e-linea" data-ir="copiar">${icono('enlace')}<span>Copiar enlace</span></button></div></header>
    <main class="e-mesa"><div class="e-ventana"></div><div class="e-queseve">${visto(sala)}${mia() ? `${seg3('todos', [['1', 'Todos lo mío'], ['', 'Cada uno lo suyo']], sala.todos ? '1' : '', 'Qué ve cada jugador')}` : ''}${mia() || !sala.todos ? `<button class="e-linea" data-ir="elegir:mar">Cambiar ${sala.todos ? 'mapa y piezas' : 'lo mío'}</button>` : ''}</div>
      <div class="e-panel"><section class="e-lado" aria-label="Jugadores">${gente()}${acceso()}</section><section class="e-elegi"><h2>${CIVS[civ].nombre}<small>Tu imperio y tu color</small></h2>${imperios()}${colores()}</section>${reglas()}</div>
      <div class="e-fin">${mia() ? `<p role="status">${n ? `Podés empezar ya: ${dice(n, 'lugar libre lo juega un bot', 'lugares libres los juegan bots')}.` : 'La mesa está completa.'}</p><button class="avanzar" data-ir="empezar">Empezar partida</button>` : `<p class="e-pide"><i class="ruedita"></i>Esperando que empiece ${host(sala)}</p>`}</div>${elige ? eligeSkins() : ''}</main>`; };

  function mundo() {
    const s = vista === 'mesa' ? sala : actual(), sk = skinsDeSala(s);
    telon.src = fotoMapa(sk);
    if (mesa) mesa.poner(sk, (s ? s.gente : []).map(g => ({ civ: g.civ, tinte: tinte(g.color), ...(g.yo ? { yo: true } : {}) })));
  }
  function pintar() {
    const clave = [vista, !!elige].join(), igual = clave === anterior, act = document.activeElement, foco = act && el.contains(act) ? act.dataset.ir : null, corre = [...capa.querySelectorAll(CORREN)].map(x => [x.className, x.scrollTop, x.scrollLeft]);
    el.className = `v-${vista}${abierta ? ' abierta' : ''}${elige ? ' eligiendo' : ''}${vista === anterior.split(',')[0] ? '' : ' entra'}`;
    capa.innerHTML = `${vista === 'salas' ? lista() : enMesa()}${aviso ? `<p class="e-aviso" role="status">${aviso}</p>` : ''}`;
    el.querySelector('.e-muestra').innerHTML = `<span>Muestra: salas y gente inventadas</span><button data-ir="tam" class="aparte">Mesas de ${tam}</button><button data-ir="hay">${hay ? 'Sin salas' : 'Con salas'}</button><button data-ir="cerrar">Cerrar</button>`;
    for (const [c, y, x] of corre) { const n = [...capa.querySelectorAll(CORREN)].find(q => q.className === c); if (n) { n.scrollTop = y; n.scrollLeft = x; } }
    ponerFotos(el, true); mundo();
    const b = igual && foco && el.querySelector(`[data-ir="${foco}"]:not(:disabled)`); (b || el).focus({ preventScroll: true });
    anterior = clave;
  }
  // Al escribir o filtrar cambian solo los resultados: el campo no se toca.
  function filtrar() {
    capa.querySelector('.e-hojea').innerHTML = resultados(); capa.querySelector('.e-cuantas').innerHTML = cuantas(); capa.querySelector('.e-sala').outerHTML = detalle();
    capa.querySelectorAll('.e-filtros label').forEach((x, i) => x.classList.toggle('on', !!filtro[FILTROS[i][0]])); ponerFotos(el, true); mundo();
  }
  const avisar = t => { aviso = t; pintar(); luego(() => { aviso = ''; pintar(); }, 2600); };
  const limpio = v => { parar(); sala = null; pide = null; elige = null; aviso = ''; vista = v; color = gusto || COLOR_DE_CIV[civ]; };
  const lugarPara = g => { const u = g.map(x => x.color); if (u.includes(color)) color = [COLOR_DE_CIV[civ], ...Object.keys(COLORES)].find(k => !u.includes(k)); };
  function sentarse(s) { pide = null; abierta = false; lugarPara(s.gente); sala = { ...s, gente: [...s.gente, yo()] }; vista = 'mesa'; pintar(); }
  const yoCambio = () => { sala.gente = sala.gente.map(g => (g.yo ? yo() : g)); pintar(); };
  const llega = () => LLEGAN.slice(0, tam - 2).forEach((g, i) => luego(() => { if (!sala || !libres(sala) || sala.entra === 'privada' && i) return; sala.gente.push(conColor(sala.gente, g)); avisar(`Entró ${g.n}.`); }, 5000 + i * 4000));
  const HACE = {
    cerrar() { cerrado = true; parar(); removeEventListener('keydown', tecla, true); if (mesa) mesa.soltar(); el.remove(); if (previo && previo.isConnected) previo.focus({ preventScroll: true }); },
    hay() { hay = !hay; abierta = false; limpio('salas'); pintar(); },
    tam() { tam = tam === 8 ? 4 : tam + 2; if (sala) { sala.gente = sala.gente.filter((g, i) => g.yo || i < tam - 1); sala.max = tam; } pintar(); },
    lista() { abierta = false; pide = null; pintar(); }, salir() { limpio('salas'); pintar(); },
    mirar(v) { mirada = v; pide = null; abierta = true; pintar(); },
    limpiar() { busca = ''; filtro = {}; pintar(); },
    codigo(v) { if (v === PRIVADA.cod) sentarse(llenar(PRIVADA, 0)); else avisar(`No hay ninguna sala con ese código. De muestra, probá ${PRIVADA.cod}.`); },
    entrar(v) { const s = salas().find(x => x.cod === v); if (s.entra !== 'permiso') return sentarse(s); parar(); pide = v; pintar(); luego(() => { if (pide === v) sentarse(s); }, 2200); },
    // Crear es un toque: la sala nace con las reglas de siempre y se cambian en la mesa. De muestra, va llegando gente.
    crear() { limpio('mesa'); abierta = false; sala = { cod: '5170', nombre: `Sala de ${o.nombre}`, meta: 10, seg: 90, logros: [...LOGROS], entra: 'publica', max: tam, mia: true, todos: true, skins: copia(mias), gente: [yo()] }; pintar(); llega(); },
    civ(v) { civ = v; color = gusto || COLOR_DE_CIV[v]; lugarPara(otros()); yoCambio(); }, color(v) { color = gusto = v; yoCambio(); },
    entra(v) { sala.entra = v; pintar(); }, meta(v) { sala.meta = +v; pintar(); }, seg(v) { sala.seg = +v; pintar(); },
    logro(k) { const l = sala.logros; if (l.includes(k) && l.length <= LOGROS_MIN) return avisar(`Quedan ${LOGROS_MIN} logros como mínimo.`); sala.logros = l.includes(k) ? l.filter(x => x !== k) : LOGROS.filter(x => x === k || l.includes(x)); pintar(); },
    todos(v) { sala.todos = !!v; elige = null; pintar(); }, elegir(v) { elige = v || null; pintar(); if (elige) capa.querySelector('.e-mesa').scrollTop = 0; }, grupo(v) { elige = v; pintar(); capa.querySelector('.e-elige > div').scrollTop = 0; },
    skin(v) { const s = copia(skinsDeSala(sala)); if (TERRENOS[elige]) s.hex[elige] = v || null; else s[elige] = v || null; if (sala.todos) sala.skins = s; else mias = s; pintar(); },
    sacar(n) { sala.gente = sala.gente.filter(g => g.yo || g.n !== n); avisar(`${esc(n)} salió de la sala.`); },
    invitar() { avisar('Acá se abre tu lista de amigos.'); }, copiar() { avisar('Acá se copia el enlace para invitar.'); }, empezar() { avisar('Acá empieza la partida.'); },
  };
  el.addEventListener('click', ev => {
    ev.stopPropagation(); const b = ev.target.closest('[data-ir]'); if (!b || b.disabled) return;
    const i = b.dataset.ir.indexOf(':'), que = i < 0 ? b.dataset.ir : b.dataset.ir.slice(0, i); o.clic(); HACE[que](i < 0 ? '' : b.dataset.ir.slice(i + 1));
  });
  el.addEventListener('input', ev => { const k = ev.target.dataset.f; if (!k) return; if (k === 'busca') busca = ev.target.value; else filtro[k] = ev.target.value; filtrar(); });
  function tecla(ev) { if (ev.key !== 'Escape') return; ev.stopPropagation(); ev.preventDefault(); if (elige) HACE.elegir(); else if (abierta) HACE.lista(); else HACE.cerrar(); }
  addEventListener('keydown', tecla, true);
  document.body.append(el); pintar();
  import('./vista/mesa3d.js').then(({ crearMesa }) => { if (cerrado) return; mesa = crearMesa(el.querySelector('.e-mundo'), () => { const v = capa.querySelector('.e-ventana'); return v && v.getBoundingClientRect(); }); mundo(); });
}
