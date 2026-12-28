// Los logros de cuenta conseguidos: en el perfil (propio o ajeno) y los tres que cada uno luce en su isla.
import './distintivos.css';
import { LOGROS_CUENTA, DIFICULTAD, nivelDe } from './juego/logroscuenta.js';
import { emblema, misterio, vacio } from './emblemas.js';
import { ventana } from './ventana.js';

export const MUESTRA = 3;
const EN_PERFIL = 12, TODOS = LOGROS_CUENTA.flatMap(g => g.logros), POR = Object.fromEntries(TODOS.map(l => [l.id, l]));
// Primero el único y los más difíciles: son los que más dicen de alguien.
const ordenar = ids => TODOS.filter(l => ids.includes(l.id)).sort((a, b) => b.unico - a.unico || b.dif - a.dif);
// Un secreto que quien mira todavía no consiguió: se ve que está, pero no cuál es.
export const oculto = (id, mios) => !!POR[id] && POR[id].secreto && !(mios || []).includes(id);
// Los que consiguió un amigo, para el aviso. Los secretos que quien mira no tiene se cuentan sin decir cuáles son.
export function decirLogros(ids, mios) {
  const n = ids.length, abiertos = ids.filter(id => POR[id] && !oculto(id, mios)).map(id => `<b>${POR[id].nombre}</b>`), sobran = n - Math.min(abiertos.length, 3);
  if (n === 1) return abiertos.length ? `consiguió un logro: ${abiertos[0]}` : POR[ids[0]] ? 'consiguió un <b>logro secreto</b>' : 'consiguió un logro';
  return `consiguió <b>${n} logros</b>${abiertos.length ? `: ${juntar([...abiertos.slice(0, 3), ...(sobran ? [`${sobran} más`] : [])])}` : ''}`;
}
export const juntar = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] || '');
const boton = (l, v, extra = '') => `<button class="medallita" data-a="cuenta" data-v="${v}" title="${l.nombre}" ${extra}>${emblema(l.id)}<b>${l.nombre}</b></button>`;

const TAPADO = id => `<button class="medallita" data-a="cuenta" data-v="logro:${id}:otro" title="Logro secreto">${misterio()}<b>Logro secreto</b></button>`;
// Los logros de otra persona, en su perfil. entero: la lista completa y no solo los primeros. ids undefined: el servidor todavía no los manda.
export function htmlLogros(ids, entero, mios) {
  if (!ids) return '';
  const l = ordenar(ids), ver = entero ? l : l.slice(0, EN_PERFIL);
  return `<section class="entera mislogros"><h3>Sus logros${l.length ? `<span>${l.length}</span>` : ''}</h3>
    ${l.length ? `<div class="medallitas">${ver.map(x => (oculto(x.id, mios) ? TAPADO(x.id) : boton(x, `logro:${x.id}:otro`))).join('')}</div>${l.length > EN_PERFIL ? `<p class="acciones"><button class="enlace" data-a="cuenta" data-v="todoslogros" aria-expanded="${entero}">${entero ? 'Ver menos' : `Ver los ${l.length}`}</button></p>` : ''}` : '<p class="tenue">Todavía no consiguió ninguno.</p>'}</section>`;
}

// La solapa Logros. Entran los que ya se pueden ganar y los secretos, que hasta conseguirlos son un signo de pregunta sin nada escrito.
const GANABLES = LOGROS_CUENTA.map(g => ({ ...g, logros: g.logros.filter(l => l.ya || l.secreto) }));
// El único solo le figura a quien lo tiene: el resto ya no lo puede conseguir.
const ganables = ids => GANABLES.map(g => ({ ...g, logros: g.logros.filter(l => !l.unico || ids.includes(l.id)) })).filter(g => g.logros.length);
const CANDADO = '<svg class="candado" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 11V8a4.500 4.500 0 0 1 9 0v3" fill="none" stroke="currentColor" stroke-width="2.400"/><rect x="4.500" y="10.500" width="15" height="10.500" rx="1.500" fill="currentColor"/></svg>';
const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Cuánto lleva de un logro que pide una cantidad: [lleva, pide, cómo se cuenta], como lo manda el servidor (servidor/logros.mjs).
const COMO = ['Llevás', 'Tu mejor partida', 'Racha actual'], cifra = n => n.toLocaleString('es-AR');
const htmlAvance = a => (a ? `<span class="avanza"><i aria-hidden="true"><i style="width:${Math.min(100, (a[0] / a[1]) * 100)}%"></i></i><em>${COMO[a[2]] || COMO[0]} <b>${cifra(a[0])}/${cifra(a[1])}</b></em></span>` : '');
export const SIN_FILTRO = { texto: '', estado: 'todos', tipo: '', dif: 0 };
export function htmlListaLogros(ids, puestos, f, avances = {}) {
  const pide = llano(f.texto).split(/\s+/).filter(Boolean), tiene = new Set(ids);
  const grupos = ganables(ids).filter(g => !f.tipo || g.id === f.tipo).map(g => ({ ...g, ven: g.logros.filter(l => (f.estado === 'todos' || tiene.has(l.id) === (f.estado === 'si')) && (l.secreto && !tiene.has(l.id) ? !f.dif && !pide.length : (!f.dif || (!l.unico && l.dif === f.dif)) && pide.every(p => llano(`${l.nombre} ${l.texto}`).includes(p)))) })).filter(g => g.ven.length);
  if (!grupos.length) return `<p>${f.estado === 'si' && !ids.length ? 'Todavía no conseguiste ninguno. El primero llega cuando terminás una partida.' : 'Ningún logro coincide con lo que buscás.'}</p><p><button class="borde" data-a="cuenta" data-v="limpialogros">Ver todos</button></p>`;
  return grupos.map(g => `<section><h3>${g.nombre}<span>${g.logros.filter(l => tiene.has(l.id)).length} de ${g.logros.length}</span></h3><ul class="${g.id === 'secretos' ? 'desecretos' : ''}">${(g.id === 'secretos' ? [...g.ven].sort((a, b) => tiene.has(b.id) - tiene.has(a.id)) : g.ven).map(l => { const va = tiene.has(l.id); return l.secreto && !va ? `<li class="nosesabe" role="img" aria-label="Logro secreto sin conseguir">${misterio()}</li>` : `<li><button class="${va ? '' : 'falta'}" data-a="cuenta" data-v="logro:${l.id}"><span class="caralogro">${emblema(l.id)}${va ? '' : CANDADO}</span><span><b>${l.nombre}</b>${l.texto ? `<span>${l.texto}</span>` : ''}<small>${va ? (puestos.includes(l.id) ? 'En tu isla' : 'Conseguido') : 'Bloqueado'}. ${nivelDe(l)}</small>${va ? '' : htmlAvance(avances[l.id])}</span></button></li>`; }).join('')}</ul></section>`).join('');
}
export function htmlSolapaLogros(ids, puestos, f, avances) {
  const TIENE = ganables(ids), TOTAL = TIENE.reduce((s, g) => s + g.logros.length, 0);
  const van = ordenar(ids).length, chip = (v, n) => `<button class="${f.estado === v ? 'on' : ''}" aria-pressed="${f.estado === v}" data-a="cuenta" data-v="estadologros:${v}">${n}</button>`;
  const elige = (id, nombre, todo, l, va) => `<select id="${id}" aria-label="${nombre}"><option value="">${todo}</option>${l.map(([k, n]) => `<option value="${k}" ${String(va) === String(k) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  return `<div class="solapalogros"><section class="enisla"><div><h3>En tu isla</h3><p class="tenue">${puestos.length ? 'Los ve cualquiera que te visite.' : `Elegí hasta ${MUESTRA} para mostrar a quien te visite.`}</p></div>
      <div class="lugares">${Array.from({ length: MUESTRA }, (_, i) => (puestos[i] ? `<button data-a="cuenta" data-v="logro:${puestos[i]}" title="${POR[puestos[i]].nombre}" aria-label="${POR[puestos[i]].nombre}">${emblema(puestos[i])}</button>` : `<button data-a="cuenta" data-v="distintivos" title="Elegir un logro" aria-label="Elegir un logro">${vacio()}</button>`)).join('')}</div></section>
    <div class="filtralogros"><input id="lbusca" type="search" maxlength="60" autocomplete="off" spellcheck="false" placeholder="Buscar un logro" aria-label="Buscar un logro" value="${f.texto.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}">
      ${elige('ltipo', 'Tipo de logro', 'Todos los tipos', TIENE.map(g => [g.id, g.nombre]), f.tipo)}${elige('ldif', 'Dificultad', 'Toda dificultad', [1, 2, 3].map(n => [n, DIFICULTAD[n]]), f.dif || '')}
      <div class="estados" role="group" aria-label="Cuáles ver">${chip('todos', `Todos <i>${TOTAL}</i>`)}${chip('si', `Conseguidos <i>${van}</i>`)}${chip('no', `Bloqueados <i>${TOTAL - van}</i>`)}</div></div>
    <div id="listalogros" aria-live="polite">${htmlListaLogros(ids, puestos, f, avances)}</div></div>`;
}

// Uno en grande, con lo que hay que hacer. puestos: los que ya luce en su isla; null si es de otro. falta: todavía no lo consiguió.
export function htmlLogro(id, puestos, falta, tapado, avance) {
  if (tapado) return ventana({ id: `logro-${id}`, titulo: 'Logro secreto', clase: 'chica unlogro', cerrar: ['cuenta', 'soltar'], cuerpo: `<span class="caralogro">${misterio()}</span><p>Conseguilo vos para saber qué es.</p>` });
  const l = POR[id], va = puestos && puestos.includes(id);
  return ventana({ id: `logro-${id}`, titulo: l.nombre, clase: `chica unlogro${falta ? ' falta' : ''}`, cerrar: ['cuenta', 'soltar'], cuerpo: `<span class="caralogro">${emblema(id)}${falta ? CANDADO : ''}</span>${l.texto ? `<p>${l.texto}</p><small>${falta ? 'Todavía no lo tenés. ' : ''}${nivelDe(l)}</small>${falta ? htmlAvance(avance) : ''}` : ''}`,
    pie: !puestos || falta ? '' : `<button class="${va ? '' : 'avanzar'}" data-a="cuenta" data-v="distintivo:${id}">${va ? 'Quitar de tu isla' : 'Mostrar en tu isla'}</button>` });
}
// Ya hay tres y quiere poner otro: primero elige cuál sale.
export const htmlCambiar = (id, puestos) => ventana({ id: `cambio-${id}`, titulo: '¿Cuál sacás?', clase: 'chica cambialogro', cerrar: ['cuenta', 'soltar'],
  cuerpo: `<div class="entra">${emblema(id)}<p>Ya tenés ${MUESTRA} logros en tu isla. Para poner <b>${POR[id].nombre}</b>, tocá el que querés sacar.</p></div><div class="medallitas">${puestos.map(x => boton(POR[x], `cambialogro:${x}`, `aria-label="Sacar ${POR[x].nombre}"`)).join('')}</div>`,
  pie: '<button data-a="cuenta" data-v="soltar">Dejar como está</button>' });
// La elección de los tres.
export function htmlElegir(ids, puestos) {
  const l = ordenar(ids), lleno = puestos.length >= MUESTRA;
  if (!l.length) return '<div class="eligelogros"><p>Todavía no conseguiste ningún logro. El primero llega cuando terminás una partida.</p></div>';
  return `<div class="eligelogros"><p role="status">${lleno ? `Ya tenés ${MUESTRA} en tu isla. Si tocás otro, elegís cuál sale.` : `Elegí hasta ${MUESTRA} logros. Los ve cualquiera que visite tu isla.${puestos.length ? ` Llevás ${puestos.length}.` : ''}`}</p>
    <div class="medallitas">${l.map(x => boton(x, `distintivo:${x.id}`, `aria-pressed="${puestos.includes(x.id)}"`)).join('')}</div></div>`;
}
export const ventanaElegir = (ids, puestos) => ventana({ id: 'distintivos', titulo: 'Los logros de tu isla', clase: 'distintivos', cerrar: ['cuenta', 'soltar'], cuerpo: htmlElegir(ids, puestos), pie: '<button class="avanzar" data-a="cuenta" data-v="soltar">Listo</button>' });
// Los tres, sobre la isla. En la propia, si no eligió ninguno, se le ofrece.
export function htmlDistintivos({ logros = [], distintivos = [] }, propia, mios) {
  const van = distintivos.filter(id => POR[id]);
  if (!van.length) return propia && logros.length ? `<div class="e-distin"><button class="sin" data-a="cuenta" data-v="distintivos">${vacio().repeat(Math.min(MUESTRA, logros.length))}<b>Mostrá tus logros</b></button></div>` : '';
  return `<div class="e-distin" role="group" aria-label="${propia ? 'Tus distintivos' : 'Sus distintivos'}">${van.map((id, i) => { const tapa = !propia && oculto(id, mios), n = tapa ? 'Logro secreto' : POR[id].nombre; return `<button class="${id === 'masalla' ? 'dm' : POR[id].unico ? 'du' : POR[id].secreto ? 'ds' : `d${POR[id].dif}`}" style="--i:${i}" data-a="cuenta" data-v="logro:${id}${propia ? '' : ':otro'}" title="${n}" aria-label="${n}">${tapa ? misterio() : emblema(id)}</button>`; }).join('')}</div>`;
}
