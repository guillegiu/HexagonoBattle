// Assets, Control de mercado: todo lo que puede salir en un cofre, con su probabilidad, rareza y costo, y una tilde para sacarlo del mercado.
// Solo para administradores. Lo que se apaga lo guarda el servidor y vale para todas las cuentas de ese servidor.
import './mercado.css';
import { OBJETOS, RAREZAS, COFRE, MINIMO, probabilidades, puedeApagar } from './juego/catalogo.js';
import { ESTANTES, describir, retratoObjeto } from './tienda.js';
import { ventana, polvo } from './ventana.js';

const VALE = Object.fromEntries(Object.keys(RAREZAS).map((k, i) => [k, i]));
const esc = s => String(s).replace(/[&<>"']/g, x => `&#${x.charCodeAt(0)};`);
const cifra = n => n.toLocaleString('es-AR', { maximumFractionDigits: n < 1 ? 2 : 1 });
const COLUMNAS = [['nombre', 'Nombre'], ['chance', 'Probabilidad'], ['rareza', 'Rareza'], ['costo', 'Costo en polvo'], ['estado', 'En el mercado']];

export function crearMercado({ cuenta, pintar, clic }) {
  let ultimo = null, tipo = 'todos', orden = 'rareza', baja = true, pregunta = null, error = '', ocupado = false, duenios = null, fuera = [], retira = false;
  const puede = () => !!cuenta.yo && cuenta.yo.rol === 'admin';
  const apagados = () => new Set(cuenta.yo.apagados || []);
  async function pedir(datos, que) {
    if (ocupado) return;
    ocupado = true; error = ''; pintar();
    try { ({ duenios, retirados: fuera } = await cuenta.mercado(datos, que)); } catch (e) { error = e.message; }
    ocupado = false; pregunta = null; retira = false; pintar();
  }
  const personas = id => { const n = (duenios || {})[id] || 0; return n === 1 ? 'Lo tiene 1 cuenta' : n ? `Lo tienen ${n} cuentas` : 'Nadie lo tiene'; };
  function html() {
    const no = apagados(), p = probabilidades(no), chicos = [['todos', 'Todo', () => true], ...ESTANTES, ['apagados', 'Apagados', o => no.has(o.id)]];
    const todos = Object.values(OBJETOS).map(o => ({ ...o, ...describir(o.id), chance: p[o.id], on: !no.has(o.id), ido: fuera.includes(o.id) }));
    const clave = { nombre: (a, b) => b.nombre.localeCompare(a.nombre, 'es'), chance: (a, b) => a.chance - b.chance, rareza: (a, b) => VALE[a.rareza] - VALE[b.rareza], costo: (a, b) => a.precio - b.precio, estado: (a, b) => a.on - b.on }[orden];
    const lista = todos.filter((chicos.find(x => x[0] === tipo) || chicos[0])[2]).sort((a, b) => (baja ? -1 : 1) * clave(a, b) || a.tipo.localeCompare(b.tipo, 'es') || a.nombre.localeCompare(b.nombre, 'es'));
    const fila = o => `<tr class="${o.rareza}${o.on ? '' : ' fuera'}"><td class="ver">${retratoObjeto(o.id)}</td>
      <th scope="row"><b>${esc(o.nombre)}</b><small>${esc(o.tipo)}</small>${duenios ? `<small>${personas(o.id)}</small>` : ''}</th>
      <td class="chance">${o.on ? `<b>${cifra(o.chance * 100)} %</b><small>1 de cada ${Math.round(1 / o.chance).toLocaleString('es-AR')} cofres</small>` : '<b>0 %</b><small>No sale</small>'}</td>
      <td class="rar"><b class="sellorareza ${o.rareza}">${RAREZAS[o.rareza].nombre}</b></td><td class="costo">${polvo(o.precio)}</td>
      <td class="llave">${o.ido ? `<button class="repone" data-a="mercado" data-v="pedir:${o.id}" ${ocupado ? 'disabled' : ''}>Retirado</button></td></tr>` : `<button role="switch" aria-checked="${o.on}" aria-label="${esc(o.nombre)}, ${esc(o.tipo)}: en el mercado" data-a="mercado" data-v="pedir:${o.id}" ${ocupado ? 'disabled' : ''}><i></i><span>${o.on ? 'Sí' : 'No'}</span></button></td></tr>`}`;
    return `<div class="mercontrol"><p class="anota">Probabilidad de que el objeto aparezca en un cofre, que trae ${COFRE.objetos}. No cuenta el legendario asegurado tras ${COFRE.tope} cofres sin uno. Al apagar algo, los demás de su rareza salen un poco más.</p>
      ${error ? `<p class="mal" role="alert">${esc(error)}</p>` : ''}
      <div class="achips" role="group" aria-label="Qué ver">${chicos.map(([k, n, si]) => `<button class="${k === tipo ? 'on' : ''}" aria-pressed="${k === tipo}" data-a="mercado" data-v="tipo:${k}">${n} <small>${todos.filter(si).length}</small></button>`).join('')}</div>
      <table><thead><tr><th class="ver">Vista</th>${COLUMNAS.map(([k, n]) => `<th class="c-${k}${k === orden ? ' on' : ''}" aria-sort="${k !== orden ? 'none' : baja ? 'descending' : 'ascending'}"><button data-a="mercado" data-v="orden:${k}">${n}<i>${k !== orden ? '' : baja ? '▼' : '▲'}</i></button></th>`).join('')}</tr></thead><tbody>${lista.map(fila).join('')}</tbody></table>
      ${lista.length ? '' : '<p class="anota">No hay nada apagado: todo está en el mercado.</p>'}</div>`;
  }
  // Retirarlo para siempre, o reponerlo.
  function encimaRetiro() {
    const d = describir(pregunta), ido = fuera.includes(pregunta), n = (duenios || {})[pregunta] || 0, bt = (v, t, clase = '') => `<button class="${clase}" data-a="mercado" data-v="${v}" ${ocupado ? 'disabled' : ''}>${t}</button>`;
    return ventana({ id: 'retiro', titulo: ido ? `¿Reponer ${esc(d.nombre)}?` : `¿Retirar ${esc(d.nombre)} para siempre?`, clase: 'chica', cerrar: ['mercado', 'no'],
      cuerpo: `<p>${esc(d.tipo)} <b class="sellorareza ${d.rareza}">${RAREZAS[d.rareza].nombre}</b></p>${ido ? '<p>Vuelve a salir en los cofres y a poder craftearse. A quienes lo tenían ya se les devolvió su costo, así que empieza sin dueños.</p>'
        : `<p>${n ? `${personas(pregunta)}. ${n === 1 ? 'Se le saca y se le devuelven' : 'Se le saca a cada una y se le devuelven'} ${polvo(d.precio)}, el 100 % de su costo, con un aviso. Las copias repetidas se pagan a su valor de conversión.` : 'Nadie lo tiene, así que no hay nada para devolver.'}</p><p><b>Sacárselo a quienes lo tienen no se puede deshacer.</b> Si solo querés que no salga por un tiempo, apagalo.</p>`}`,
      pie: `<div>${bt('no', 'Cancelar')}</div>${bt(`${ido ? 'reponer' : 'retirarsi'}:${pregunta}`, ocupado ? 'Guardando' : ido ? 'Sí, reponerlo' : 'Sí, retirarlo', 'avanzar')}` });
  }
  // La pregunta antes de cada cambio.
  function encima() {
    if (!pregunta) return '';
    if (retira || fuera.includes(pregunta)) return encimaRetiro();
    const d = describir(pregunta), on = !apagados().has(pregunta), n = (duenios || {})[pregunta] || 0, se = !on || puedeApagar(pregunta, apagados());
    const bt = (v, t, clase = '') => `<button class="${clase}" data-a="mercado" data-v="${v}" ${ocupado ? 'disabled' : ''}>${t}</button>`;
    const texto = !se ? `<p>Es uno de los últimos ${MINIMO} ${RAREZAS[d.rareza].plural} prendidos, y los cofres necesitan por lo menos esos. Prendé otro de la misma rareza antes de apagar este.</p>`
      : on ? `<p>Deja de salir en los cofres, no se puede craftear y nadie más lo ve en el mercado.</p><p>${n ? `${personas(pregunta)}. No se pierde: aparece como temporalmente bloqueado en su colección y no se puede usar hasta que lo prendas.` : 'Por ahora nadie lo tiene.'}</p>`
        : `<p>Vuelve a salir en los cofres y a poder craftearse. ${n ? 'Quien ya lo tenía lo puede usar otra vez.' : ''}</p>`;
    return ventana({ id: 'mercado', titulo: !se ? 'No se puede apagar' : `¿Seguro que querés ${on ? 'apagar' : 'prender'} ${esc(d.nombre)}?`, clase: 'chica', cerrar: ['mercado', 'no'],
      cuerpo: `<p>${esc(d.tipo)} <b class="sellorareza ${d.rareza}">${RAREZAS[d.rareza].nombre}</b></p>${texto}${se || !on ? `<p>${bt('retirar', 'Retirarlo para siempre', 'enlace')}</p>` : ''}`, pie: `<div>${bt('no', se ? 'Cancelar' : 'Entendido')}</div>${se ? bt(`si:${pregunta}`, ocupado ? 'Guardando' : on ? 'Sí, apagarlo' : 'Sí, prenderlo', 'avanzar') : ''}` });
  }
  return {
    puede, html, encima,
    abrir() { pregunta = null; error = ''; pedir(); },
    tocar(v) {
      if (!puede() || ocupado) return;
      const [que, ...r] = v.split(':'), x = r.join(':');
      clic();
      if (que === 'tipo') tipo = x;
      else if (que === 'orden') { if (orden === x) baja = !baja; else { orden = x; baja = true; } }
      else if (que === 'pedir') { pregunta = x; retira = false; ultimo = v; error = ''; }
      else if (que === 'no') { pregunta = null; retira = false; }
      else if (que === 'retirar') retira = true;
      else if ((que === 'retirarsi' || que === 'reponer') && x === pregunta) { pedir({ objeto: x, si: que === 'retirarsi' }, 'retirar'); return; }
      else if (que === 'si' && x === pregunta) { pedir({ objeto: x, si: apagados().has(x) }); return; }
      pintar();
    },
    // Tras redibujar: el foco va a la pregunta si se abrió, y si no vuelve a donde estaba.
    foco(raiz, antes) {
      if (!pregunta && ultimo && !ocupado) { antes = ultimo; ultimo = null; }
      const b = pregunta ? raiz.querySelector('.ventana footer button') : raiz.querySelector(`[data-a="mercado"][data-v="${CSS.escape(antes || '')}"]`);
      if (b) b.focus({ preventScroll: true });
      if (pregunta) for (const x of raiz.children) if (!x.classList.contains('velo')) x.inert = true;
    },
  };
}
