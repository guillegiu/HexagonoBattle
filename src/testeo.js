// Assets, Testear mercado: muestra las rarezas de hoy, deja probar otras y avisa cuándo la economía queda justa.
// Es un banco de prueba: nada de lo que se toca acá cambia los cofres ni los precios de nadie. Lo probado queda en este navegador.
import './testeo.css';
import { COFRE, OBJETOS, RAREZAS, sortearCofre } from './juego/catalogo.js';
import { CLASES, HOY, ORDEN, REGLAS, analizar } from './juego/testeo.js';
import { ESTANTES, describir, retratoObjeto } from './tienda.js';
import { polvo } from './ventana.js';

const LUGAR = 'imperios-testeo', PASO = 0.5;
const esc = s => String(s).replace(/[&<>"']/g, x => `&#${x.charCodeAt(0)};`);
const cifra = n => n.toLocaleString('es-AR', { maximumFractionDigits: n < 1 ? 2 : 1 });
const copia = c => ({ rarezas: { ...c.rarezas }, chances: { ...c.chances } });
const ESTADO = { bien: 'Bien', justo: 'Justo', mal: 'Mal' };
const sello = r => `<b class="sellorareza ${r}">${RAREZAS[r].nombre}</b>`;

export function crearTesteo({ pintar, clic }) {
  let cual = 'hoy', tipo = 'todos', mia = null, abiertos = null;
  try {
    const g = JSON.parse(localStorage.getItem(LUGAR) || 'null');
    if (g && g.rarezas && ORDEN.every(r => Number.isFinite(g.chances[r]) && g.chances[r] >= 0)) mia = { rarezas: Object.fromEntries(Object.entries(g.rarezas).filter(([id, r]) => OBJETOS[id] && RAREZAS[r])), chances: Object.fromEntries(ORDEN.map(r => [r, g.chances[r]])) };
  } catch { /* sin almacenamiento */ }
  const visto = () => (cual === 'mia' ? mia : HOY);
  // Tocar algo arma una prueba propia a partir de lo que se está mirando.
  function editar(cambio) {
    if (cual !== 'mia') mia = copia(visto());
    cambio(mia); cual = 'mia'; abiertos = null;
    try { localStorage.setItem(LUGAR, JSON.stringify(mia)); } catch { /* sin almacenamiento */ }
  }
  const poner = (c, id, r) => { if (OBJETOS[id].rareza === r) delete c.rarezas[id]; else c.rarezas[id] = r; };

  function abrirCofres(n, m) {
    if (!abiertos) abiertos = { cofres: 0, tuyos: new Set(), racha: 0, polvo: 0, cuenta: Object.fromEntries(ORDEN.map(r => [r, 0])), ultimo: [] };
    const s = abiertos;
    for (let i = 0; i < n; i++) {
      const salen = sortearCofre(s.racha, Math.random, undefined, m);
      s.cofres++; s.racha = salen.some(o => o.rareza === 'legendario') ? 0 : s.racha + 1;
      s.ultimo = salen.map(o => { const nuevo = !s.tuyos.has(o.id); s.tuyos.add(o.id); s.cuenta[o.rareza]++; if (!nuevo) s.polvo += RAREZAS[o.rareza].repetido; return { ...o, nuevo }; });
    }
  }

  function html() {
    const cfg = visto(), a = analizar(cfg), hoy = analizar(HOY), peores = a.luces.filter(l => l.estado === 'mal').length, justos = a.luces.filter(l => l.estado === 'justo').length;
    const bt = (v, t, clase = '', mas = '') => `<button class="${clase}" data-a="testeo" data-v="${v}" ${mas}>${t}</button>`;
    const pie = (b, titulo) => `<div class="tbarra"><span>${titulo}</span><div>${ORDEN.map(r => (b.cuantos[r] ? `<i style="flex:${b.cuantos[r]};--r:${RAREZAS[r].color}" title="${b.cuantos[r]} ${RAREZAS[r].plural}">${b.cuantos[r]}</i>` : '')).join('')}</div></div>`;
    const celda = (n, antes) => `<td class="${n !== antes ? 'cambia' : ''}">${n || '<span>0</span>'}${n !== antes ? `<small>antes ${antes}</small>` : ''}</td>`;
    const estantes = [...(cual === 'mia' ? [['cambian', 'Cambian', o => o.rareza !== OBJETOS[o.id].rareza]] : []), ['todos', 'Todo', () => true], ...ESTANTES], de = estantes.find(x => x[0] === tipo) || estantes[0];
    const lista = a.m.objetos.filter(de[2]).map(o => ({ ...o, ...describir(o.id), rareza: o.rareza, precio: o.precio })).sort((x, y) => ORDEN.indexOf(y.rareza) - ORDEN.indexOf(x.rareza) || x.tipo.localeCompare(y.tipo, 'es') || x.nombre.localeCompare(y.nombre, 'es'));
    const fila = o => { const era = OBJETOS[o.id].rareza; return `<li class="${o.rareza}"><div class="ver">${retratoObjeto(o.id)}</div><div class="que"><b>${esc(o.nombre)}</b><small>${esc(o.tipo)}${era !== o.rareza ? `. Hoy es ${RAREZAS[era].nombre.toLowerCase()}` : ''}</small><small>${a.p ? `1 de cada ${Math.round(1 / a.p[o.id]).toLocaleString('es-AR')} cofres` : 'Sin calcular'} · ${polvo(o.precio)}</small></div>
      <div class="cuatro" role="group" aria-label="Rareza de ${esc(o.nombre)}">${ORDEN.map(r => bt(`r:${r}:${o.id}`, RAREZAS[r].nombre, r === o.rareza ? 'on' : '', `aria-pressed="${r === o.rareza}" style="--r:${RAREZAS[r].color}"`)).join('')}</div></li>`; };
    const s = abiertos;
    return `<div class="testeo">
      <p class="anota">Un banco de prueba: tocá una rareza o una chance y se arma tu prueba. Nada de esto cambia el juego. Cada rareza es un nivel, no un lugar que haya que llenar en todas las categorías.</p>
      <div class="achips" role="group" aria-label="Qué mercado mirar">${[['hoy', 'Como está hoy'], ...(mia ? [['mia', 'Mi prueba']] : [])].map(([k, n]) => bt(`cual:${k}`, n, k === cual ? 'on' : '', `aria-pressed="${k === cual}"`)).join('')}${cual === 'mia' ? bt('borrar', 'Descartar mi prueba', 'enlace') : ''}</div>
      <section><h4>¿Está sana la economía? <em class="${peores ? 'mal' : justos ? 'justo' : 'bien'}">${peores ? `${peores} ${peores === 1 ? 'problema' : 'problemas'}${justos ? ` y ${justos} al límite` : ''}` : justos ? `${justos} al límite` : 'Todo en orden'}</em></h4>
        <ul class="luces">${a.luces.map(l => `<li class="${l.estado}"><div><em>${ESTADO[l.estado]}</em><b>${l.titulo}</b><strong>${l.dato}</strong></div><p>${l.texto}</p></li>`).join('')}</ul>
        <p class="anota">Los márgenes son un criterio de partida, no una regla fija: conviene corregirlos cuando haya gente abriendo cofres.</p></section>
      <section><h4>Qué hay de cada rareza</h4>${cual === 'hoy' ? '' : pie(hoy, 'Hoy')}${pie(a, cual === 'hoy' ? 'Hoy' : 'Tu prueba')}
        <div class="tdeslizar"><table><thead><tr><th>Categoría</th>${ORDEN.map(r => `<th>${sello(r)}</th>`).join('')}${cual === 'hoy' ? '<th class="trazon">Por qué</th>' : ''}</tr></thead><tbody>${Object.entries(CLASES).map(([k, n]) => `<tr><th scope="row">${n}</th>${ORDEN.map(r => celda(a.tabla[k][r], hoy.tabla[k][r])).join('')}${cual === 'hoy' ? `<td class="trazon">${REGLAS[k]}</td>` : ''}</tr>`).join('')}</tbody></table></div></section>
      <section><h4>Chance de cada rareza en el cofre</h4><p class="anota">Vale para los primeros ${COFRE.objetos - 1} objetos; el último siempre es raro o mejor. Lo que suma una se lo saca a las comunes.</p>
        <div class="chances">${ORDEN.map(r => `<div style="--r:${RAREZAS[r].color}">${sello(r)}<strong>${cifra(cfg.chances[r])} %</strong>${cfg.chances[r] !== HOY.chances[r] ? `<small>hoy ${cifra(HOY.chances[r])} %</small>` : ''}${r === 'comun' ? '<small>es el resto</small>' : `<span>${bt(`menos:${r}`, '-', '', `aria-label="Menos ${RAREZAS[r].plural}" ${cfg.chances[r] <= PASO ? 'disabled' : ''}`)}${bt(`mas:${r}`, '+', '', `aria-label="Más ${RAREZAS[r].plural}" ${cfg.chances.comun <= PASO ? 'disabled' : ''}`)}</span>`}</div>`).join('')}</div></section>
      <section><h4>Abrir cofres de prueba</h4>${a.p ? `<div class="achips">${[1, 10, 100].map(n => bt(`abrir:${n}`, `Abrir ${n}`)).join('')}${s ? bt('vaciar', 'Empezar de cero', 'enlace') : ''}</div>
        ${s ? `<p role="status"><b>${s.cofres} ${s.cofres === 1 ? 'cofre' : 'cofres'}:</b> ${s.tuyos.size} objetos distintos de ${a.total} y ${polvo(s.polvo)} de repetidos. Salieron ${ORDEN.map(r => `${s.cuenta[r]} ${s.cuenta[r] === 1 ? RAREZAS[r].nombre.toLowerCase() : RAREZAS[r].plural}`).join(', ')}.</p>
        <ul class="salio">${s.ultimo.map(o => { const d = describir(o.id); return `<li style="--r:${RAREZAS[o.rareza].color}">${retratoObjeto(o.id)}<b>${esc(d.nombre)}</b>${sello(o.rareza)}<small>${o.nuevo ? 'Nuevo' : `Repetido, ${RAREZAS[o.rareza].repetido} de polvo`}</small></li>`; }).join('')}</ul>` : ''}` : '<p>Primero hay que poder armar el cofre: mirá el aviso de arriba.</p>'}</section>
      <section><h4>Objeto por objeto</h4>
        <div class="achips estantes" role="group" aria-label="Qué ver">${estantes.map(([k, n, si]) => bt(`tipo:${k}`, `${n} <small>${a.m.objetos.filter(si).length}</small>`, k === tipo ? 'on' : '', `aria-pressed="${k === tipo}"`)).join('')}</div>
        ${ESTANTES.some(x => x[0] === tipo) ? `<div class="toda"><span>Toda la categoría:</span>${ORDEN.map(r => bt(`toda:${r}`, RAREZAS[r].nombre, '', `style="--r:${RAREZAS[r].color}"`)).join('')}</div>` : ''}
        ${lista.length ? `<ul class="tlista">${lista.map(fila).join('')}</ul>` : '<p class="anota">Nada cambia respecto de hoy.</p>'}</section>
    </div>`;
  }
  return {
    html,
    abrir() { pintar(); },
    tocar(v) {
      const [que, x, ...r] = v.split(':'), id = r.join(':');
      clic();
      if (que === 'cual') { cual = x; abiertos = null; }
      else if (que === 'tipo') tipo = x;
      else if (que === 'borrar') { mia = null; cual = 'hoy'; if (tipo === 'cambian') tipo = 'todos'; abiertos = null; try { localStorage.removeItem(LUGAR); } catch { /* sin almacenamiento */ } }
      else if (que === 'abrir') abrirCofres(Number(x), analizar(visto()).m);
      else if (que === 'vaciar') abiertos = null;
      else if (que === 'r') editar(c => poner(c, id, x));
      else if (que === 'toda') { const de = ESTANTES.find(e => e[0] === tipo); if (de) editar(c => { for (const o of Object.values(OBJETOS).filter(de[2])) poner(c, o.id, x); }); }
      else if (que === 'mas' || que === 'menos') editar(c => { const d = que === 'mas' ? PASO : -PASO; c.chances[x] = Math.round((c.chances[x] + d) * 10) / 10; c.chances.comun = Math.round((100 - ORDEN.slice(1).reduce((s, k) => s + c.chances[k], 0)) * 10) / 10; });
      pintar();
    },
  };
}
