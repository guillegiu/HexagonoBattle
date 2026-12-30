// Tienda, colección y cofres de la cuenta. Los precios y los sorteos los decide el servidor: acá solo se muestran.
import './tienda.css';
import { CARITAS, CIVS, CIVS_RESERVADAS, TERRENOS, colorDe } from './juego/consts.js';
import { OBJETOS, SOLO_ADMIN, RAREZAS, COFRE, PREMIOS } from './juego/catalogo.js';
import { PACKS as TRAEN, VENTA } from './juego/venta.js';
import { EN_APP } from './enapp.js';
import { GRUPOS } from './vista/skins.js';
import { ventana, polvo } from './ventana.js';
import { caritaDe } from './caritas.js';
import { MARES } from './vista/mares.js';
import { hay3d, ponerEstante } from './vista/estante.js';
import { sinMuestras, temaDado } from './vista/escenarios.js';
import { sonido, SONIDOS_SKIN } from './sonido.js';
import { figura, abrirPremios } from './tesoro.js';

const LEMAS = {
  egipto: 'Oro, arena y sol. Pirámides que se levantan piedra por piedra y barcas de junco en la costa.',
  roma: 'Mármol, estandartes rojos y legiones que marchan al compás. La república se planta donde quiere.',
  china: 'Techos curvos, faroles y jade. Un trono que crece entre pandas y pabellones.',
  maya: 'Templos escalonados que asoman entre la selva, plumas y fuego en lo más alto.',
  india: 'Cúpulas, flores de loto y elefantes engalanados. Cada ciudad es una fiesta.',
  orcos: 'Colmillos, fogatas y madera a los golpes. Donde llegan los clanes, tiembla el suelo.',
  muertos: 'La tierra se abre y suben torres de hueso con fuego verde. Nadie se fue del todo.',
  elfos: 'Árboles que se vuelven casas y luces que cuidan el bosque. La ciudad brota, no se construye.',
};
const DE_GRUPO = Object.fromEntries(GRUPOS.map(g => [g.id, g]));
// Los imperios de siempre: son de todos, no están en el catálogo.
const LIBRES = Object.fromEntries(Object.keys(CIVS).filter(k => !CIVS_RESERVADAS.includes(k)).map(k => [`civ:${k}`, { id: `civ:${k}`, grupo: 'civ', variante: k, rareza: 'comun', precio: 0, libre: true }]));
const cosa = id => OBJETOS[id] || LIBRES[id] || SOLO_ADMIN[id];
const rango = o => (o.libre ? 'Inicial' : o.exclusivo ? 'Exclusivo' : RAREZAS[o.rareza].nombre);
// Qué es, cómo se llama y cómo se ve un objeto del catálogo.
export function describir(id) {
  const o = cosa(id), { grupo, variante } = o;
  if (grupo === 'civ') return { ...o, nombre: CIVS[variante].nombre, tipo: 'Imperio', nota: LEMAS[variante] };
  const g = DE_GRUPO[grupo], v = g.lista.find(x => x.id === variante);
  const tipo = { dado: 'Dados', bandidos: 'Amenaza', mar: 'Mapa', ficha: 'Fichas de números', retrato: 'Retrato', puerto: `Puerto de ${CIVS[variante] ? CIVS[variante].nombre : ''}` }[grupo] || (CARITAS[grupo] && 'Reacción') || `Hexágono de ${g.nombre.toLowerCase()}`;
  return { ...o, nombre: v.nombre, tipo, nota: v.nota };
}
// La figura quieta, para cuando no se puede dibujar en 3D.
export const fotoObjeto = id => {
  const { grupo, variante } = cosa(id);
  return grupo === 'civ' ? `<img src="/facciones/cara/${variante}.webp" alt="" loading="lazy">` : grupo === 'retrato' ? `<img src="/retratos/${variante}.webp" alt="" loading="lazy">`
    : CARITAS[grupo] ? `<span class="trio">${caritaDe(variante, grupo)}</span>` : `<img data-skin="${id}" alt="">`;
};
export const retratoObjeto = id => (hay3d() ? `<canvas data-obj3d="${id}" aria-hidden="true"></canvas>` : fotoObjeto(id));

const HEX = ['bosque', 'barrial', 'campos', 'pradera', 'montana', 'desierto'];
export const ESTANTES = [
  ['civ', 'Imperios', o => o.grupo === 'civ'], ['mar', 'Mapas', o => o.grupo === 'mar'], ['hex', 'Hexágonos', o => HEX.includes(o.grupo)],
  ['dado', 'Dados', o => o.grupo === 'dado'], ['bandidos', 'Amenazas', o => o.grupo === 'bandidos'], ['ficha', 'Fichas', o => o.grupo === 'ficha'], ['puerto', 'Puertos', o => o.grupo === 'puerto'], ['caritas', 'Reacciones', o => !!CARITAS[o.grupo]], ['retrato', 'Retratos', o => o.grupo === 'retrato'],
];
const ORDEN = ['civ', 'mar', ...HEX, 'dado', 'bandidos', 'ficha', 'puerto', 'retrato', ...Object.keys(CARITAS)];
// Un pack por cada imperio reservado, con todo lo suyo. Qué trae y cuánto cuesta sale de juego/venta.js.
const PACKS = [
  ['muertos', 'Torres de hueso, fuego verde y un ejército que no descansa.'],
  ['elfos', 'Casas en los árboles, arqueros que no fallan y luces en el bosque.'],
  ['orcos', 'Colmillos, hogueras y un hacha que parte los dados.'],
].map(([civ, lema]) => { const son = (...g) => TRAEN[civ].filter(id => g.includes(id.split(':')[0])); return { civ, lema, dados: son('dado', 'ficha'), caritas: son(...Object.keys(CARITAS)), retratos: son('retrato') }; });
export const pesos = n => `$${n.toLocaleString('es-AR')}`;
export const decirCompra = que => { const [clase, x] = que.split(':'); return clase === 'pack' ? `Pack de ${CIVS[x].nombre}` : x === '1' ? '1 cofre' : `${x} cofres`; };
const VALE = { legendario: 0, epico: 1, raro: 2, comun: 3 };
const fecha = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

// Un repetido se vuelve polvo a la vista: el objeto se deshace y queda el montón que vale. Devuelve false si no se puede dibujar.
// foto: copia de la miniatura que ya estaba en pantalla, de copiarObjeto.
let polvera = null;
export function copiarObjeto(id) {
  const l = id && document.querySelector(`canvas[data-obj3d="${id}"].listo`); if (!l) return null;
  const q = document.createElement('canvas'); q.width = l.width; q.height = l.height; q.getContext('2d').drawImage(l, 0, 0); q.className = 'antes'; return q;
}
export function mostrarPolvo(n, foto) {
  if (!hay3d()) return false;
  if (polvera) polvera.remove();
  const el = polvera = document.createElement('div'); el.className = 'polvera'; el.setAttribute('role', 'status');
  el.innerHTML = `<div><canvas class="monton" data-obj3d="polvo:${n}"></canvas></div><b>+${polvo(n)}</b>`;
  if (foto) el.firstElementChild.prepend(foto);
  document.body.append(el); ponerEstante(el);
  // Arranca cuando el montón ya está dibujado.
  const desde = performance.now(), espera = setInterval(() => {
    if (!el.isConnected) return clearInterval(espera);
    if (!el.querySelector('.monton.listo') && performance.now() - desde < 2500) return;
    clearInterval(espera); el.classList.add('va');
    setTimeout(() => el.classList.add('sale'), 2900); setTimeout(() => { el.remove(); if (polvera === el) polvera = null; }, 3300);
  }, 60);
  return true;
}
// yo(): los datos de la cuenta. puesto(grupo): qué variante lleva. bt: botón de la cuenta. ocupado(): hay un pedido en curso.
export function crearTienda({ yo, puesto, bt, ocupado, mensajes, invitar, vistos, arrepentir }) {
  let estante = 'civ', pack = null, mirando = null, parte = '', oyendo = false, hoja = null, llevo = 1, movidas = null, ofertas = null, compras = null, abiertos = null; // abiertos: { total, mas, lista, de }; de: de quién son, si los mira un administrador
  const tiene = id => !!LIBRES[id] || yo().objetos.includes(id);
  // Apagado por un administrador: quien no lo tiene ni lo ve; quien lo tiene lo ve bloqueado por ahora.
  const apagado = id => (yo().apagados || []).includes(id), pausado = id => tiene(id) && apagado(id), seVe = id => tiene(id) || !(apagado(id) || SOLO_ADMIN[id]);
  // Lo que ganó y todavía no miró acá. La marca queda mientras sigue en la misma solapa; al servidor se le avisa apenas se ve.
  const marca = new Set(), esNuevo = id => tiene(id) && (marca.has(id) || (yo().nuevos || []).includes(id));
  const nuevosDe = k => deEstante(k).filter(o => esNuevo(o.id));
  function anotar() { const l = nuevosDe(estante).map(o => o.id).filter(id => !marca.has(id)); if (!l.length) return; for (const id of l) marca.add(id); vistos(l); }
  function dejar() { if (!marca.size) return; if (yo()) yo().nuevos = (yo().nuevos || []).filter(id => !marca.has(id)); marca.clear(); }
  const admin = () => yo().rol === 'admin';
  const TODOS = [...Object.values(LIBRES), ...Object.values(OBJETOS), ...Object.values(SOLO_ADMIN)], deEstante = k => TODOS.filter(o => seVe(o.id) && ESTANTES.find(x => x[0] === k)[2](o));
  const estantes = () => `<div class="estantes" role="group" aria-label="Qué ver">${ESTANTES.map(([k, n]) => { const l = deEstante(k), m = l.filter(o => tiene(o.id)).length; return `<button class="${k === estante ? 'on' : ''}" aria-pressed="${k === estante}" data-a="cuenta" data-v="estante:${k}">${n} <small>${m}</small>${nuevosDe(k).length ? '<em class="nuevo">Nuevo</em>' : ''}</button>`; }).join('')}${cuantos() ? `<button class="${estante === 'rep' ? 'on' : ''}" aria-pressed="${estante === 'rep'}" data-a="cuenta" data-v="estante:rep">Repetidos <small>${cuantos()}</small></button>` : ''}</div>`;
  const cuantos = () => (yo().repetidos || []).reduce((s, r) => s + r.n, 0);
  const lleva = o => o.grupo !== 'civ' && puesto(o.grupo) === o.variante;
  const CANDADO = '<svg class="candado" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7.500a5 5 0 0 1 10 0V10" fill="none" stroke="currentColor" stroke-width="2.400"/><rect x="4.500" y="10" width="15" height="11" rx="2" fill="currentColor"/></svg>';
  function carta(o) {
    const d = describir(o.id), mio = tiene(o.id), pausa = pausado(o.id), alcanza = yo().hexans >= o.precio;
    return `<button class="obj ${o.rareza}${mio ? ' mio' : ' cerrado'}${pausa ? ' pausado' : ''}${mio || alcanza ? '' : ' caro'}${lleva(o) ? ' llevo' : ''}" data-a="cuenta" data-v="objeto:${o.id}" aria-label="${esNuevo(o.id) ? 'Nuevo: ' : ''}${d.nombre}, ${d.tipo}, ${rango(o).toLowerCase()}${pausa ? ', es tuyo, temporalmente bloqueado' : mio ? ', lo tenés' : `, bloqueado, se crea con ${o.precio} de polvo`}">
      <span class="lamina">${retratoObjeto(o.id)}${mio && !pausa ? '' : CANDADO}${esNuevo(o.id) ? '<em class="nuevo">Nuevo</em>' : ''}</span><b>${d.nombre}</b><small>${d.tipo}</small><span class="cinta">${pausa ? 'Temporalmente bloqueado' : lleva(o) ? 'Equipado' : mio ? 'Tuyo' : polvo(o.precio)}</span></button>`;
  }
  const grilla = lista => `<div class="objetos">${lista.map(carta).join('')}</div>`;
  const orden = (a, b) => VALE[a.rareza] - VALE[b.rareza] || b.precio - a.precio;

  const quedan = () => yo().cofres || 0, cerrado = () => !!yo().sincofres; // cerrado: por ahora no se consiguen cofres nuevos, pero los guardados se abren
  const enCuanto = () => { const m = Math.max(1, Math.round(((yo().proximo || 0) - Date.now()) / 60000)); return m > 2880 ? `${Math.round(m / 1440)} días` : m > 90 ? `${Math.round(m / 60)} horas` : m === 1 ? '1 minuto' : `${m} minutos`; };
  // El mismo cofre para todos: no depende del imperio ni del color de cada uno.
  const REINO = ['reino', '#27406b'];
  // Acá se compran los cofres, cuando esté habilitado. Los que ya se tienen se juntan y se abren en htmlCofres. Lo demás se crea con polvo, desde la colección.
  // ofertas: lo que mandó el servidor si esta cuenta puede comprar con dinero. null: todavía no se vende.
  const menor = () => yo().mayor === false, vende = () => (yo().compras && !EN_APP ? ofertas : null);
  function precioPack(civ) {
    const o = vende() && ofertas.packs[civ]; if (!o) return EN_APP ? 'Próximamente' : 'Todavía no está disponible.';
    const van = o.suyos ? `Ya tenés ${o.suyos} de ${o.total}.` : '';
    if (o.motivo) return { completo: 'Ya tenés todo lo que trae.', apagado: 'No está disponible por ahora.', poco: `${van} Lo que falta conviene crearlo con polvo.` }[o.motivo];
    return `${o.precio < ofertas.lista ? `<s><span class="oculto">Antes </span>${pesos(ofertas.lista)}</s> ` : ''}<b class="precio">${pesos(o.precio)}</b> ${van && `${van} Pagás solo lo que falta.`}`;
  }
  function piePack() {
    const o = vende() && ofertas.packs[pack]; if (!o) return '<div><button class="avanzar" disabled>' + (EN_APP ? 'Próximamente' : 'Todavía no está disponible') + '</button></div>';
    if (o.motivo) return `<p>${precioPack(pack)}</p>`;
    return `${o.suyos ? `<p>${precioPack(pack)}</p>` : ''}<div>${menor() ? '<button class="avanzar" disabled>Solo para mayores de 18 años</button>' : bt(`pagar:pack:${pack}`, ocupado() ? 'Abriendo Mercado Pago' : `Comprar por ${pesos(o.precio)}`, 'avanzar', ocupado() ? 'disabled' : '')}</div>${menor() ? '' : `<p>Lo podés devolver hasta ${VENTA.arrepentirse} días después de comprarlo.</p>`}`;
  }
  function compraCofres() {
    // En la app se ven las cantidades, sin precio, y el botón apagado.
    if (EN_APP) return `<div class="cantidades" role="group" aria-label="Cuántos cofres">${Object.keys(VENTA.cofres).map(Number).map(n => bt(`cuantos:${n}`, `<span>${n === 1 ? '1 cofre' : `${n} cofres`}</span>`, `cantidad${n === llevo ? ' on' : ''}`, `aria-pressed="${n === llevo}"`)).join('')}</div>
        <div class="compra"><button class="avanzar" disabled>Próximamente</button></div>`;
    const l = vende() && ofertas.cofres; if (!l) return '<p class="compra"><button class="avanzar" disabled>Comprar cofres</button><small>Todavía no está disponible.</small></p>';
    // Primero se elige cuántos, y se ven en la vidriera; después se paga.
    const c = l.find(x => x.n === llevo) || l[0], uno = l.find(x => x.n === 1), ahorra = uno ? uno.precio * c.n - c.precio : 0, dice = n => (n === 1 ? '1 cofre' : `${n} cofres`);
    return `<div class="cantidades" role="group" aria-label="Cuántos cofres">${l.map(x => bt(`cuantos:${x.n}`, `<span>${dice(x.n)}</span><b>${pesos(x.precio)}</b>`, `cantidad${x === c ? ' on' : ''}`, `aria-pressed="${x === c}"`)).join('')}</div>
        <div class="compra">${bt(`pagar:cofres:${c.n}`, ocupado() ? 'Un momento' : `Comprar ${dice(c.n)} por ${pesos(c.precio)}`, 'avanzar', menor() || !c.hoy || ocupado() ? 'disabled' : '')}</div>
        <p class="tenue">${menor() ? 'Las compras son solo para mayores de 18 años.' : !c.hoy ? 'Con esos pasarías el tope de cofres por día.' : `${ahorra > 0 ? `Ahorrás ${pesos(ahorra)}. ` : ''}Se paga con Mercado Pago, en un solo pago. Un cofre abierto no se devuelve; cerrado, hasta ${VENTA.arrepentirse} días.`}</p>`;
  }
  function htmlTienda() {
    sinMuestras(yo().apagados || []);
    const n = quedan(), id = `cofre:${REINO.join('|')}`;
    return `${vende() && ofertas.prueba ? '<p class="nota">Venta de prueba: por ahora solo la ven los administradores.</p>' : ''}<section class="cofrera"><div class="cofrefoto">${hay3d() && !hoja ? `<div class="lienzo3d" data-objeto="${id}" data-parte="" data-cuantos="${vende() || EN_APP ? llevo : 1}" tabindex="0" role="img" aria-label="${(vende() || EN_APP) && llevo > 1 ? `${llevo} cofres del reino` : 'El cofre del reino'}, con algunas de las cosas que pueden salir"><i class="ruedita" aria-hidden="true"></i></div>` : figura('cofre', ...REINO)}</div>
        <div class="cofredice"><h3>Cofre del reino</h3><p>Trae ${COFRE.objetos} objetos al azar, todos distintos: imperios, mapas, hexágonos, dados, retratos y más. El último es siempre raro o mejor.</p>
        <ul class="suerte">${Object.entries(RAREZAS).map(([k, r]) => `<li class="${k}"><b class="sellorareza ${k}">${r.nombre}</b><span>${COFRE.chances[k].toLocaleString('es-AR')} %</span></li>`).join('')}</ul>
        ${compraCofres()}
        <p class="acciones">${bt('cofres', n ? `Ir a tus cofres, ${n === 1 ? 'tenés 1' : `tenés ${n}`}` : 'Ir a tus cofres')}${bt('hoja:chances', 'Cómo funciona')}</p></div></section>
      ${htmlPacks()}
      ${invitar()}
      <section class="ganar"><h3>Cómo se consigue el polvo de hextorium</h3><ul class="renglones">
        <li><span>Ganar con amigos</span><b>${polvo(PREMIOS.sala.ganar)}</b></li><li><span>Terminar con amigos</span><b>${polvo(PREMIOS.sala.terminar)}</b></li>
        <li><span>Ganar contra bots</span><b>${polvo(PREMIOS.bots.ganar)}</b></li><li><span>Terminar contra bots</span><b>${polvo(PREMIOS.bots.terminar)}</b></li></ul>
        <p class="tenue">Cada logro que tengas al final suma un poco más. Contra bots se ganan hasta ${PREMIOS.bots.dia} por día, y con amigos hasta ${PREMIOS.sala.dia.toLocaleString('es-AR')}. Los objetos repetidos también se convierten en polvo. Con el polvo creás lo que quieras desde tu colección.</p>
        <p class="acciones">${bt('hoja:movidas', 'Tus movimientos')}${yo().compras ? bt('hoja:compras', 'Tus compras') : ''}${bt('leer', 'Términos y condiciones')}${arrepentir()}</p></section>`;
  }
  // Cada pack es un cartel a lo largo. Al tocarlo se abre su ventana: la escena a la izquierda y todo lo que trae a la derecha.
  const enLista = l => l.join(', ').replace(/, ([^,]*)$/, ' y $1');
  const cuenta = p => { const n = l => l.filter(seVe).length, d = n(p.dados.filter(x => x.startsWith('dado:'))), c = n(p.caritas), r = n(p.retratos); return enLista(['El imperio completo', d && `${d} juegos de dados`, n(p.dados) > d && 'fichas', c && `${c} reacciones`, r && `${r} retratos`].filter(Boolean)); };
  function htmlPacks() {
    return `<section class="packs"><h3>Packs de imperio</h3><p>Un imperio con todo lo suyo, sin sorteo. Tocá uno para ver qué trae.</p>${PACKS.map(p => `<article class="cartelpack" style="--c:${CIVS[p.civ].color}">
      <img src="/facciones/pack/${p.civ}-alto.webp" alt="" loading="lazy">
      <div style="--f:url(/facciones/pack/${p.civ}-gente.webp)"><h4>Pack de ${CIVS[p.civ].nombre}</h4><p>${p.lema}</p><p class="cuanto">${cuenta(p)}.</p>${bt(`pack:${p.civ}`, 'Ver qué trae', 'avanzar', `aria-label="Ver qué trae el pack de ${CIVS[p.civ].nombre}"`)}<small>${precioPack(p.civ)}</small></div></article>`).join('')}</section>`;
  }
  // Lo del imperio se mira por partes: [parte de la escena, nombre, miniatura, qué es].
  const DEL_IMPERIO = [['', 'El reino', 'ciudad', 'La isla entera, con todo puesto.'], ['aldea', 'Pueblo', 'pueblo', 'Aparece con su propia animación.'], ['ciudad', 'Ciudad', 'ciudad', 'El pueblo crece y se transforma.'], ['camino', 'Camino', 'camino', 'Une pueblos y ciudades.'],
    ['guerrero', 'Su gente', 'gente', 'Su soldado y las dos criaturas que andan por sus caminos.'], ['reliquia', 'Su gran obra', 'obra', 'La reliquia que lo representa.'], ['barco', 'Su barco', 'barco', 'Navega alrededor de la isla.'], ['puerto', 'Su puerto', 'puerto', 'Reemplaza al muelle cuando construís en la costa.']];
  function hojaPack() {
    const p = PACKS.find(x => x.civ === pack), n = CIVS[pack].nombre, civ = `civ:${pack}`, esCiv = mirando === civ, d = mirando ? describir(mirando) : null, x = esCiv ? DEL_IMPERIO.find(q => q[0] === parte) : null, P = mirando && !esCiv ? partes(d) : [];
    const fila = (id, sub, nombre, tipo, foto) => { const on = mirando === id && (id !== civ || sub === parte); return `<li><button class="${on ? 'on' : ''}" aria-pressed="${on}" data-a="cuenta" data-v="delpack:${id}|${sub}">${foto}<span><b>${nombre}</b>${tipo ? `<small>${tipo}</small>` : ''}</span></button></li>`; };
    const suelta = id => { const q = describir(id); return fila(id, '', q.nombre, { dado: id.endsWith('grabado') ? 'Dados grabados' : 'Dados con figura', ficha: 'Fichas de números' }[q.grupo] || '', fotoObjeto(id)); };
    const grupo = (titulo, clase, filas) => (filas.length ? `<h3>${titulo}</h3><ul class="loquetrae ${clase}">${filas.join('')}</ul>` : '');
    const titulo = x ? x[1] : d ? d.nombre : `Pack de ${n}`, nota = x ? x[3] : d ? d.nota || trae(d)[0] : p.lema;
    const escena = hay3d() ? `<div class="lienzo3d" data-objeto="${mirando || `pack:${pack}`}" data-parte="${parte}" tabindex="0" role="img" aria-label="${titulo} en 3D. Con las flechas se da vuelta."><i class="ruedita" aria-hidden="true"></i></div>` : `<div class="lienzoplano">${mirando ? fotoObjeto(mirando) : `<img src="/facciones/pack/${pack}-alto.webp" alt="">`}</div>`;
    return ventana({ id: `pack-${pack}`, titulo: `Pack de ${n}`, clase: 'escaparate legendario elpack', cerrar: ['cuenta', 'soltar'],
      arriba: `<div class="tarima">${escena}${mirando ? `<div class="quees" aria-live="polite"><b>${titulo}</b><p>${nota}</p></div>` : ''}
        <div class="partes tanda" role="group" aria-label="Qué mirar">${mirando ? bt('delpack:', 'Ver todo el pack', '') : ''}${P.length > 1 ? P.map(([k, m]) => `<button class="${k === parte ? 'on' : ''}" aria-pressed="${k === parte}" data-a="cuenta" data-v="parte:${k}">${m}</button>`).join('') : ''}${hay3d() && SE_REPITE.includes(parte) ? bt('repetir', 'Verlo de nuevo', '') : ''}</div></div>`,
      cuerpo: `${mensajes()}<p>${p.lema} Tocá cada cosa para verla de cerca.</p>
        ${grupo('El imperio', '', DEL_IMPERIO.map(([k, m, f]) => fila(civ, k, m, '', `<img data-skin="${f}:${pack}" alt="">`)))}${bt(`oir:${civ}`, 'Escuchar su música', 'borde')}
        ${grupo('Dados y fichas', 'largas', p.dados.filter(seVe).map(suelta))}
        ${grupo('Retratos', '', p.retratos.filter(seVe).map(suelta))}
        ${grupo('Reacciones', '', p.caritas.filter(seVe).map(suelta))}
        <p class="nota">Solo cambia cómo se ve la partida: no da ventajas.</p>`,
      pie: piePack() });
  }
  // Los cofres guardados, juntos en el piso. Cada uno se abre tocándolo.
  const MONTON = 40;
  function htmlCofres() {
    const n = quedan(), resta = Math.max(1, COFRE.tope + 1 - yo().sinleg), prueba = !n && admin() && !cerrado(), no = ocupado() ? 'disabled' : '';
    const llegan = cerrado() ? 'Por ahora no se consiguen cofres nuevos.' : n >= COFRE.guardados ? 'Es el máximo que juntan los gratis de cada semana: abrí alguno para seguir sumando.' : `El próximo cofre gratis llega en ${enCuanto()}.`;
    return `<section class="miscofres"><h3>${n ? `${n} ${n === 1 ? 'cofre' : 'cofres'} para abrir` : 'No tenés cofres para abrir'}</h3>
      <p>${n ? `Tocá ${n === 1 ? 'el cofre para abrirlo' : 'cualquiera para abrirlo'}. Trae ${COFRE.objetos} objetos al azar. ` : ''}${resta === 1 ? 'El próximo trae un legendario seguro.' : `Legendario asegurado, como mucho, en ${resta} cofres.`}</p>
      ${n ? `<div class="monton-cofres${n < 4 ? ' pocos' : ''}">${Array.from({ length: Math.min(n, MONTON) }, (_, i) => `<button data-a="cuenta" data-v="cofre" ${no} aria-label="Abrir el cofre ${i + 1} de ${n}">${figura('cofre', ...REINO)}<span>Abrir</span></button>`).join('')}</div>${n > MONTON ? `<p class="tenue">Y ${n - MONTON} más, que aparecen a medida que abrís.</p>` : ''}` : `<div class="sincofres">${figura('cofre', ...REINO)}</div>`}
      <p class="tenue">${llegan}</p>
      ${n && yo().compras ? '<p class="tenue">Si abrís un cofre comprado, esa compra ya no se puede devolver. Los gratis se abren primero.</p>' : ''}<p class="acciones">${prueba ? bt('cofre', 'Abrir uno de prueba', 'borde', no) : ''}${bt('hoja:abiertos', 'Los que abriste')}${bt('hoja:chances', 'Cómo funciona')}${bt('tienda', 'Ir a la tienda')}</p></section>`;
  }
  // Copias de más: quedan guardadas hasta convertirlas en polvo.
  function htmlRepetidos() {
    const l = (yo().repetidos || []).map(r => ({ ...r, ...describir(r.objeto) })).sort(orden);
    if (!l.length) return '';
    const suma = l.reduce((s, r) => s + RAREZAS[r.rareza].repetido * r.n, 0);
    return `<section class="repes"><h3>Repetidos<span>${l.reduce((s, r) => s + r.n, 0)} para convertir</span></h3><ul>${l.map(r => `<li class="${r.rareza}">${retratoObjeto(r.objeto)}<span><b>${r.nombre}${r.n > 1 ? ` ×${r.n}` : ''}</b><small>${r.tipo}</small></span>${bt(`convertir:${r.objeto}`, `+${polvo(RAREZAS[r.rareza].repetido)}`, 'borde', `${ocupado() ? 'disabled' : ''} aria-label="Convertir ${r.nombre} en ${RAREZAS[r.rareza].repetido} de polvo"`)}</li>`).join('')}</ul>
      <p class="acciones">${bt('convertir', `Convertir todo, +${polvo(suma)}`, 'avanzar', ocupado() ? 'disabled' : '')}</p></section>`;
  }
  // Primero lo que uno tiene; abajo, lo bloqueado, que se crea con polvo desde su ficha.
  function htmlColeccion() {
    if (estante === 'rep' && !cuantos()) estante = 'civ';
    if (estante === 'rep') return `<section>${estantes()}</section>${htmlRepetidos()}`;
    anotar();
    const nombre = ESTANTES.find(x => x[0] === estante)[1].toLowerCase(), todos = deEstante(estante), mios = todos.filter(o => tiene(o.id)), faltan = todos.filter(o => !tiene(o.id));
    const ordenar = l => grilla(l.sort((a, b) => esNuevo(b.id) - esNuevo(a.id) || ORDEN.indexOf(a.grupo) - ORDEN.indexOf(b.grupo) || !!b.libre - !!a.libre || lleva(b) - lleva(a) || orden(a, b)));
    return `<section>${estantes()}
      <h3>Tuyos</h3>${mios.length ? ordenar(mios) : `<p class="tenue">Todavía no tenés ${nombre}. Pueden salir en un cofre, o los creás con polvo desde acá abajo.</p>`}${estante === 'retrato' ? `<p class="tenue">Las caras de tus imperios también son tuyas. ${bt('ajustes', 'Elegir retrato')}</p>` : ''}${estante === 'puerto' ? `<p class="tenue">Cada puerto se usa con su imperio. Los de ${CIVS_RESERVADAS.map(k => CIVS[k].nombre).join(', ').replace(/, ([^,]*)$/, ' y $1')} vienen incluidos con el suyo.</p>` : ''}</section>
      ${faltan.length ? `<section class="faltan"><h3>Bloqueados<span>Tenés <b class="tengo">${polvo(yo().hexans)}</b></span></h3><p class="tenue">Tocá uno para ver qué trae y crearlo con polvo.</p>${ordenar(faltan)}</section>` : ''}`;
  }
  // Lo que se puede mirar de cada cosa. La primera parte es la que se abre.
  function partes({ grupo, variante }) {
    if (grupo === 'civ') return [['', 'El reino'], ['aldea', 'Nace un pueblo'], ['ciudad', 'Nace una ciudad'], ['camino', 'Caminos'], ['guerrero', 'Su gente'], ['reliquia', 'Su gran obra'], ['barco', 'Su barco'], ...(CIVS_RESERVADAS.includes(variante) ? [['puerto', 'Su puerto']] : [])];
    if (grupo === 'puerto') return [['', 'Con pueblo'], ['ciudad', 'Con ciudad'], ['nace', 'Cómo aparece']];
    if (grupo === 'dado') return [['', 'De cerca'], ['tirar', 'Tirarlos']];
    if (grupo === 'bandidos') return [['', 'De cerca'], ['mover', 'Cambia de casilla']];
    if (grupo === 'ficha') return [['', 'De cerca'], ['todas', 'Todos los números'], ['puestas', 'En el tablero']];
    return HEX.includes(grupo) ? [['', 'De cerca'], ['isla', 'En la isla']] : [];
  }
  const SE_REPITE = ['aldea', 'ciudad', 'camino', 'tirar', 'mover', 'puerto', 'nace'];
  // Qué trae, en pocas palabras y sin prometer nada que no esté.
  function trae({ grupo, variante }) {
    if (grupo === 'civ') return ['Pueblos, ciudades y caminos propios', 'Una animación distinta para cada construcción', 'Su gente, sus animales y sus barcos', 'Su gran obra y su música', ...(CIVS_RESERVADAS.includes(variante) ? ['Su puerto propio, ya incluido'] : []), 'Solo cambia cómo se ve: no da ventajas'];
    if (grupo === 'mar') { const m = MARES.find(x => x.id === variante), propia = sonido.musica.deMapa(variante).propia; return ['El mar, el cielo y la luz cambian enteros', m.fases ? `Una historia en ${m.fases.length} momentos durante la partida` : '', propia ? 'Música propia' : ''].filter(Boolean); }
    if (grupo === 'dado' && temaDado(variante).cara) return ['Números en vez de puntos', 'Ruedan como los de siempre', 'Los ven todos los de la mesa'];
    if (grupo === 'dado') return OBJETOS[`dado:${variante}`].rareza === 'comun' ? ['Los dados de siempre, en otro color', 'Los ven todos los de la mesa'] : variante.endsWith('grabado') ? ['Material liso y puntos simples', 'El emblema se enciende cuando sale un 1', 'Los ven todos los de la mesa'] : ['Se tiran con su propia estela', 'La figura despierta cuando sale un 1', 'Los ven todos los de la mesa'];
    if (grupo === 'bandidos') return ['Reemplaza a los bandidos en tu tablero', 'Se muda de casilla a su manera, con sonido'];
    if (grupo === 'ficha') return ['Los diez números de tu tablero', 'El 6 y el 8 siguen resaltados'];
    if (CARITAS[grupo]) return ['La mandás en la partida desde Avisar', 'La ven todos los de la mesa', 'Podés mezclar reacciones de distintos imperios'];
    if (grupo === 'puerto') return [`Aparece cuando construís en un puerto jugando con ${CIVS[variante].nombre}`, 'Crece cuando el pueblo pasa a ciudad', 'Lo ven todos los de la mesa', 'No cambia lo que pagás al comerciar'];
    if (grupo === 'retrato') return ['Tu cara en el perfil, las salas y la partida', 'Lo ven todos los que juegan con vos'];
    return [`Todas las casillas de ${TERRENOS[grupo].nombre.toLowerCase()} de tu tablero`, 'Se mueve durante toda la partida', (SONIDOS_SKIN[grupo] || {})[variante] ? 'Suena distinto cuando produce' : ''].filter(Boolean);
  }
  const suenaAlgo = ({ grupo, variante }) => (grupo === 'civ' || grupo === 'mar' ? 'Escuchar su música' : HEX.includes(grupo) && (SONIDOS_SKIN[grupo] || {})[variante] ? 'Escuchar cómo suena' : '');
  function callar() { if (oyendo) sonido.probar(null); oyendo = false; }
  function oir(id, pintar) {
    const { grupo, variante } = cosa(id);
    if (oyendo) { callar(); return; }
    if (grupo === 'civ') sonido.muestra(variante);
    else if (grupo === 'mar') { oyendo = true; sonido.probar(`musica/${sonido.musica.deMapa(variante).temas[0]}`, () => { oyendo = false; if (mirando) pintar(); }); }
    else sonido.material(TERRENOS[grupo].res || 'desierto', SONIDOS_SKIN[grupo][variante]);
  }
  function hojaObjeto() {
    const o = cosa(mirando), d = describir(mirando), mio = tiene(mirando), falta = o.precio - yo().hexans, retrato = o.grupo === 'retrato', P = partes(o), oye = suenaAlgo(o);
    const pie = pausado(mirando) ? '<p><b>Temporalmente bloqueado.</b> Sigue siendo tuyo: cuando vuelva, lo podés usar otra vez.</p>' : !mio ? `<p>${falta > 0 ? `Te faltan ${polvo(falta)}.` : `Te quedarían ${polvo(-falta)}.`}</p><div>${bt(`comprar:${mirando}`, ocupado() ? 'Creando' : `Crear por ${polvo(o.precio)}`, 'avanzar', falta > 0 || ocupado() ? 'disabled' : '')}</div>`
      : o.grupo === 'civ' ? `<p>${o.libre ? 'Viene con el juego.' : 'Ya es tuyo.'}</p><div>${bt(`jugarcon:${o.variante}`, 'Jugar con este imperio', 'avanzar')}</div>`
        : o.grupo === 'puerto' ? `<p>Ya es tuyo. Se pone solo cuando jugás con ${CIVS[o.variante].nombre}.</p><div>${bt(`jugarcon:${o.variante}`, `Jugar con ${CIVS[o.variante].nombre}`, 'avanzar')}</div>`
        : `<p>${o.libre ? 'Viene con el juego.' : o.exclusivo ? 'Es tuyo por ser administrador.' : 'Ya es tuyo.'}</p><div>${lleva(o) ? bt(`poner:${o.grupo}:`, retrato ? 'Volver al de tu imperio' : 'Volver al original', '') : bt(`poner:${mirando}`, 'Equipar', 'avanzar')}</div>`;
    const escena = hay3d() ? `<div class="lienzo3d" data-objeto="${mirando}" data-parte="${parte}" tabindex="0" role="img" aria-label="${d.nombre} en 3D. Con las flechas se da vuelta."><i class="ruedita" aria-hidden="true"></i></div>` : `<div class="lienzoplano">${fotoObjeto(mirando)}</div>`;
    return ventana({ id: `objeto-${mirando}`, titulo: d.nombre, clase: `escaparate ${o.rareza}`, cerrar: ['cuenta', 'soltar'], pie,
      arriba: `<div class="tarima">${escena}${hay3d() ? `${parte === 'tirar' ? '' : '<span class="comogira">Arrastrá para girar</span>'}${SE_REPITE.includes(parte) ? bt('repetir', 'Verlo de nuevo', 'otravez') : ''}
        ${P.length > 1 ? `<div class="partes tanda" role="group" aria-label="Qué mirar">${P.map(([k, n]) => `<button class="${k === parte ? 'on' : ''}" aria-pressed="${k === parte}" data-a="cuenta" data-v="parte:${k}">${n}</button>`).join('')}</div>` : ''}` : ''}</div>`,
      cuerpo: `${mensajes()}<p class="queson"><b class="sellorareza ${o.rareza}">${rango(o)}</b> ${d.tipo}</p><p class="lema${(d.nota || '').length > 130 ? ' largo' : ''}">${d.nota || ''}</p>
        <ul class="trae">${trae(o).map(x => `<li>${x}</li>`).join('')}</ul>
        ${retrato ? `<div class="asiseve"><span class="hexa" style="--c:${colorDe(yo())}"><span><img src="/retratos/${o.variante}.webp" alt=""></span></span><p>Así te van a ver los demás.</p></div>` : ''}
        ${o.exclusivo ? '<p class="nota">No sale en cofres ni se crea con polvo.</p>' : o.libre ? '' : `<p class="nota">Los objetos pueden cambiar o retirarse. Si este se retira, te devolvemos el 100 % de lo que cuesta crearlo. ${bt('leer', 'Leer más')}</p>`}
        ${oye ? bt(`oir:${mirando}`, oyendo ? 'Parar la música' : oye, 'borde', `aria-pressed="${oyendo}"`) : ''}` });
  }
  const HOJAS = {
    chances: () => ({ titulo: 'Cómo funciona el cofre', cuerpo: `<table class="chances"><thead><tr><th>Rareza</th><th>Lugares 1 a 4</th><th>Lugar 5</th><th>Repetido, en polvo</th></tr></thead><tbody>${Object.entries(RAREZAS).map(([k, r]) => {
      const c = COFRE.chances, sin = 100 - c.comun; const n = x => x.toLocaleString('es-AR', { maximumFractionDigits: 1 }); return `<tr><th><b class="sellorareza ${k}">${r.nombre}</b></th><td>${n(c[k])} %</td><td>${k === 'comun' ? 'Nunca' : `${n(c[k] / sin * 100)} %`}</td><td>${polvo(r.repetido)}</td></tr>`; }).join('')}</tbody></table>
      <p>Dentro de cada rareza, las fichas salen más seguido; los retratos, las reacciones, los mapas y los imperios, menos. Si pasan ${COFRE.tope} cofres sin un legendario, el siguiente lo trae seguro.</p>` }),
    compras: () => ({ titulo: 'Tus compras', cuerpo: !compras ? '<div class="espera"><div class="ruedita"></div></div>' : compras.length ? `<ul class="movidas">${compras.map(c => `<li><span>${decirCompra(c.que)}<small>${fecha.format(c.cuando)}${{ devuelta: '. Se devolvió', revisar: '. La estamos revisando' }[c.estado] || ''}</small>${c.pedido ? `<small>Pediste devolverla. Tu código: <b class="codigo">${c.pedido}</b></small>` : c.arrepiente ? bt(`arrepentirme:${c.ref}`, 'Me arrepentí de esta compra') : c.abierta ? '<small>Ya abriste cofres de esta compra: no se devuelve.</small>' : ''}</span><b>${pesos(c.precio)}</b></li>`).join('')}</ul>` : '<p>Todavía no compraste nada.</p>' }),
    abiertos: () => ({ titulo: abiertos && abiertos.de ? `Cofres que abrió ${abiertos.de}` : 'Cofres que abriste', cuerpo: !abiertos ? '<div class="espera"><div class="ruedita"></div></div>' : !abiertos.lista.length ? `<p>Todavía no hay ninguno. ${abiertos.de ? 'Se anotan' : 'Acá queda cada cofre que abras y lo que salió. Se anotan'} desde el 29 de diciembre de 2026.</p>` : `<ol class="abiertos">${abiertos.lista.map(a => `<li><h3>${fecha.format(a.cuando)}<span>${a.devuelto ? 'Comprado y devuelto' : a.pago ? 'Comprado' : 'Gratis'}</span></h3><ul>${a.salen.map(s => {
      const hay = Object.hasOwn(OBJETOS, s.id), d = hay ? describir(s.id) : { nombre: 'Un objeto que ya no está', tipo: '' }; return `<li><i style="background:${hay ? RAREZAS[d.rareza].color : '#999'}"></i><span>${d.nombre}<small>${d.tipo}${hay ? `. ${RAREZAS[d.rareza].nombre}` : ''}</small></span><em>${s.nuevo ? 'Nuevo' : 'Repetido'}</em></li>`; }).join('')}</ul>${a.devuelto ? '<p>Lo que salió de este cofre se retiró con la devolución.</p>' : ''}</li>`).join('')}</ol>${abiertos.mas ? `<p class="centro">${bt('masabiertos', 'Ver más', 'borde', ocupado() ? 'disabled' : '')}</p>` : ''}` }),
    movidas: () => ({ titulo: 'Tus movimientos', cuerpo: !movidas ? '<div class="espera"><div class="ruedita"></div></div>' : `<ul class="movidas">${movidas.map(m => {
      const que = m.detalle && OBJETOS[m.detalle] ? describir(m.detalle).nombre : 'un objeto', texto = { bienvenida: 'Regalo de bienvenida', compra: `Creaste ${que}`, cofre: 'Abriste un cofre', repetido: `Repetido convertido en polvo: ${que}`, sala: 'Partida con amigos', bots: 'Partida contra bots', simulada: 'Compra simulada', retiro: `Se retiró ${que}: devolución`, devuelta: `Devolviste una compra: ${que} ya no estaba` }[m.motivo] || m.motivo;
      return `<li><span>${texto}<small>${fecha.format(m.cuando)}</small></span><b class="${m.hexans < 0 ? 'menos' : 'mas'}">${m.hexans > 0 ? '+' : '−'}${Math.abs(m.hexans).toLocaleString('es-AR')}</b></li>`; }).join('')}</ul>` }),
  };
  return {
    htmlTienda, htmlCofres, htmlColeccion,
    encima() {
      if (!yo()) return '';
      if (pack) return hojaPack();
      if (mirando) return hojaObjeto();
      if (!hoja) return '';
      const x = HOJAS[hoja](); return ventana({ id: hoja, titulo: x.titulo, clase: 'chica', cerrar: ['cuenta', 'soltar'], cuerpo: mensajes() + x.cuerpo });
    },
    pack(civ) { callar(); pack = PACKS.some(p => p.civ === civ) ? civ : null; mirando = null; parte = ''; hoja = null; },
    // Dentro de un pack: qué se mira. Vacío, el pack entero.
    delpack(v) { callar(); const [id, k = ''] = v.split('|'); mirando = cosa(id) ? id : null; parte = mirando ? k : ''; },
    ver(id) { callar(); pack = null; mirando = cosa(id) && seVe(id) ? id : null; parte = ''; hoja = null; },
    parte(k) { parte = k; }, oir, cuantos(n) { llevo = Number(n) || 1; },
    abrir(h) { callar(); hoja = HOJAS[h] ? h : null; mirando = pack = null; },
    soltar() { callar(); const habia = !!(pack || mirando || hoja); pack = mirando = null; hoja = null; return habia; },
    set movidas(l) { movidas = l; }, set compras(l) { compras = l; }, get abiertos() { return abiertos; }, set abiertos(l) { abiertos = l; }, set ofertas(o) { ofertas = o; },
    estante(k) { dejar(); estante = k; }, dejar,
    // Al abrir la colección: la solapa pedida, o la primera que tenga algo nuevo.
    entrar(k) { dejar(); const con = ESTANTES.find(x => nuevosDe(x[0]).length); if (k) estante = k; else if (con) estante = con[0]; },
    get nuevos() { return yo() ? ESTANTES.reduce((s, x) => s + nuevosDe(x[0]).length, 0) : 0; },
    // Muestra lo que salió. Devuelve true si se pide abrir otro.
    revelar: (salen, suena, convertir) => abrirPremios({
      civ: REINO[0], color: REINO[1], suena, convertir, saldo: () => yo().hexans,
      otra: () => (quedan() ? `Abrir otro, ${quedan() === 1 ? 'te queda 1' : `te quedan ${quedan()}`}` : admin() && !cerrado() ? 'Abrir otro de prueba' : ''),
      premios: salen.map(s => ({ ...describir(s.id), ...s })).sort((a, b) => VALE[b.rareza] - VALE[a.rareza])
        .map(d => ({ id: d.id, rareza: d.rareza, clase: RAREZAS[d.rareza].nombre, nombre: d.nombre, tipo: d.tipo, nuevo: d.nuevo, polvo: RAREZAS[d.rareza].repetido, retrato: fotoObjeto(d.id) })),
    }),
  };
}
