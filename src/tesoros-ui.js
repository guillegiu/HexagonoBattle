// Propuesta de Tesoros en Assets: el cofre que se abre, y cómo se verían en la partida los guerreros, las reliquias y los artefactos.
// Es una maqueta con datos de ejemplo: no toca las partidas.
import { RELIQUIAS, nombreTesoro as nombre, claseTesoro as clase, abrirTesoro } from './tesoro.js';
import { CIVS, CARTAS, RES, RES_INFO, costoDe, EJERCITO_MIN } from './juego/consts.js';
import { pintarTesoros, pieza } from './vista/tesoros.js';

const QUE = {
  explorador: { nombre: 'Caballero', clase: 'Guerrero', usar: 'Enviar al caballero', hecho: 'El caballero sale de tu mano y se suma a tu ejército. En la partida, acá elegís adónde va la amenaza.' },
  monumento: { nombre: 'Reliquia', clase: 'Reliquia', texto: 'Vale 1 punto. Es secreta y cuenta sola: no hace falta usarla.' },
  carreteras: { nombre: 'Carreteras', clase: 'Artefacto', usar: 'Usar las carreteras', hecho: 'En la partida, acá colocás tus 2 caminos sin costo.' },
  invento: { nombre: 'Invento', clase: 'Artefacto', usar: 'Usar el invento', hecho: 'En la partida, acá elegís 2 materias primas.' },
  monopolio: { nombre: 'Monopolio', clase: 'Artefacto', usar: 'Usar el monopolio', hecho: 'En la partida, acá elegís el material que te entregan todos.' },
};
const TIPOS = Object.keys(QUE), texto = t => QUE[t].texto || CARTAS[t].texto;
const VISTAS = [['abrir', 'Abrir un cofre'], ['partida', 'Así se vería en la partida'], ['reliquias', 'Reliquias y final'], ['galeria', 'Todas las figuras']];
const st = { vista: 'abrir', civ: null, gal: 'cofre', mano: null, usados: 1, ver: null, aviso: '', llega: null, abriendo: false, foco: null, revela: 0 };
const mazoNuevo = () => TIPOS.flatMap(t => Array(CARTAS[t].n).fill(t));
let raiz = null, api = null, mazo = mazoNuevo(), relojes = [];

const lienzo = (tipo, civ, extra = '') => `<canvas data-tesoro="${tipo}|${civ}" ${extra} role="img" aria-label="${tipo === 'cofre' ? 'Cofre' : QUE[tipo].nombre} de ${CIVS[civ].nombre}"></canvas>`;
const chips = (acc, lista, on, etiqueta) => `<div class="achips" role="group" aria-label="${etiqueta}">${lista.map(([k, n]) => `<button class="${k === on ? 'on' : ''}" aria-pressed="${k === on}" data-t="${acc}" data-v="${k}">${n}</button>`).join('')}</div>`;
const costo = civ => Object.entries(costoDe(civ, 'carta')).map(([r, n]) => api.mini(r).repeat(n)).join('');
const cuenta = t => st.mano.filter(q => q.tipo === t);
const empezar = () => { st.mano = [{ tipo: 'explorador' }, { tipo: 'explorador' }, { tipo: 'invento' }, { tipo: 'monumento' }]; st.usados = 1; st.ver = null; st.aviso = ''; st.llega = null; mazo = mazoNuevo(); };

function vistaAbrir() {
  return `<div class="tabrir"><div class="tcofre">${lienzo('cofre', st.civ, 'data-gira')}<small>Arrastralo para girarlo</small></div>
    <div class="tcol"><button class="tcomprar" data-t="comprar"><b>Comprar tesoro</b><span>${costo(st.civ)}</span></button>
      <p>Al azar, con las mismas chances que en la partida. O elegí qué sale para revisar cada apertura:</p>
      <div class="tque">${TIPOS.map(t => `<button data-t="sale" data-v="${t}">${lienzo(t, st.civ)}<b>${QUE[t].nombre}</b><small>${t === 'monumento' ? '+1 punto' : QUE[t].clase}</small></button>`).join('')}</div>
      <p class="tenue">Tocá la pantalla durante la apertura para adelantarla.</p></div></div>`;
}
function vistaPartida() {
  const c = st.civ, rel = cuenta('monumento').length, tipos = TIPOS.filter(t => t !== 'monumento' && cuenta(t).length), pts = 6 + rel + (st.usados >= EJERCITO_MIN ? 2 : 0);
  const estante = tipos.map(t => {
    const l = cuenta(t), lista = l.some(q => !q.nueva);
    return `<button class="tfig${lista ? ' lista' : ''}${st.llega === t ? ' llega' : ''}" data-t="ver" data-v="${t}" aria-label="${QUE[t].nombre}${l.length > 1 ? `, tenés ${l.length}` : ''}. ${lista ? 'Listo para usar' : 'Recién llegado'}">${l.length > 1 ? `<u>×${l.length}</u>` : ''}${lienzo(t, c)}<b>${QUE[t].nombre}</b><small>${lista ? 'listo' : 'recién llegado'}</small></button>`;
  }).join('') || '<p class="tvacio">Todavía no tenés tesoros. Comprá uno.</p>';
  const ejer = Array.from({ length: Math.max(EJERCITO_MIN, Math.min(5, st.usados)) }, (_, i) => `<i class="${i < st.usados ? 'on' : ''}">${lienzo('explorador', c)}</i>`).join('');
  const v = st.ver, l = v ? cuenta(v) : [], puede = l.some(q => !q.nueva);
  const ficha = v ? `<div class="tficha" role="dialog" aria-label="${QUE[v].nombre}"><button class="tcierra" data-t="cerrar" aria-label="Cerrar">×</button>${lienzo(v, c, 'data-gira')}<div><small>${clase(v, c)}</small><h3>${nombre(v, c)}</h3><p>${texto(v)}</p>${v === 'monumento' ? `<p class="tsec">Tenés ${l.length}. Nadie más las ve hasta el final.</p>` : `<button class="tusar" data-t="usar" data-v="${v}" ${puede ? '' : 'disabled'}>${puede ? QUE[v].usar : 'Listo desde tu próximo turno'}</button>`}</div></div>` : '';
  return `<p class="anota">Maqueta para tocar: comprá, mirá una figura, usala y pasá el turno.</p>
    <div class="tmesa"><div class="tarriba"><div class="tyo"><img src="/facciones/cara/${c}.webp" alt="" onerror="this.remove()"><span><b>${CIVS[c].nombre}</b><small>${pts} puntos</small></span>${rel ? `<button class="trel${st.llega === 'monumento' ? ' llega' : ''}" data-t="ver" data-v="monumento" aria-label="Tus reliquias: ${rel}">${lienzo('monumento', c)}<em>+${rel}</em></button>` : ''}</div>
      <div class="tejer" aria-label="Caballeros usados: ${st.usados}"><div>${ejer}</div><span><b>${st.usados >= EJERCITO_MIN ? 'Mayor Ejército' : 'Tu ejército'}</b><small>${st.usados >= EJERCITO_MIN ? '+2 puntos' : `falta${EJERCITO_MIN - st.usados > 1 ? 'n' : ''} ${EJERCITO_MIN - st.usados} para el Mayor Ejército`}</small></span></div></div>
      <div class="tpanel">${ficha || (st.aviso ? `<p class="taviso" role="status">${st.aviso}</p>` : '')}<div class="tmano">${RES.map((r, i) => `<span class="tres" style="--c:${RES_INFO[r].color}" title="${RES_INFO[r].nombre}"><b>${[1, 2, 3, 3, 4][i]}</b>${api.arteRes(r)}</span>`).join('')}</div>
        <div class="testante">${estante}</div>
        <div class="tacc"><button class="tcofrebtn" data-t="comprar">${lienzo('cofre', c)}<span><b>Comprar tesoro</b><i>${costo(c)}</i><small>quedan ${mazo.length}</small></span></button><button class="tturno" data-t="turno">Pasar turno</button></div></div></div>
    <div class="achips"><button data-t="deNuevo">Empezar de nuevo</button></div>`;
}
function vistaReliquias() {
  const c = st.civ, o = Object.keys(CIVS).filter(k => k !== c), filas = [[o[0], 1, 8], [c, 2, 8], [o[3], 1, 7]];
  return `<h4>Durante la partida</h4><div class="tvitrina">${[0, 1, 2, 3, 4].map(i => `<span class="${i < 2 ? 'on' : ''}">${lienzo('monumento', c)}<small>${i < 2 ? '+1 punto' : 'por descubrir'}</small></span>`).join('')}</div>
    <p class="anota">Al tocar tus puntos se abre esta vitrina. Solo la ves vos.</p>
    <h4>Al terminar la partida</h4><div class="tfinal${st.revela ? ' corre' : ''}">${filas.map(([k, n, p], i) => `<div class="tfila" style="--c:${CIVS[k].color}"><img src="/facciones/cara/${k}.webp" alt="" onerror="this.remove()"><b>${CIVS[k].nombre}</b><div>${Array.from({ length: n }, (_, j) => `<span class="tabre" style="--d:${(filas.slice(0, i).reduce((s, q) => s + q[1], 0) + j) * 1.1}s">${lienzo('cofre', k)}${lienzo('monumento', k)}<em>+1</em></span>`).join('')}</div><strong data-p="${p}" data-n="${n}">${p}</strong></div>`).join('')}</div>
    <div class="achips"><button class="on" data-t="revelar">${st.revela ? 'Ver de nuevo' : 'Abrir los cofres del final'}</button></div>
    <p class="anota">Cada cofre cerrado es una reliquia guardada: se abren de a uno y suman delante de todos.</p>`;
}
function vistaGaleria() {
  const imp = ['cofre', 'explorador', 'monumento', 'carreteras'].includes(st.gal), foco = st.foco && `${st.foco}`;
  const t2 = k => (st.gal === 'monumento' ? RELIQUIAS[k] : CIVS[k].nombre);
  const lista = imp ? Object.keys(CIVS).map(k => [st.gal, k, t2(k)]) : [];
  return chips('gal', [['cofre', 'Cofres'], ['explorador', 'Caballeros'], ['monumento', 'Reliquias'], ['carreteras', 'Carreteras'], ['resto', 'Invento y monopolio']], st.gal, 'Qué figuras ver')
    + `<div class="tgal">${(imp ? lista : [['invento', st.civ, 'Invento'], ['monopolio', st.civ, 'Monopolio']]).map(([t, k, n]) => `<button class="${foco === `${t}|${k}` ? 'on' : ''}" data-t="foco" data-v="${t}|${k}">${lienzo(t, k, foco === `${t}|${k}` ? 'data-gira' : '')}<b>${n}</b></button>`).join('')}</div><p class="anota">Tocá una para que gire. Después la podés arrastrar.</p>`;
}
function pintar() {
  if (!raiz || !raiz.isConnected) return;
  relojes.forEach(clearTimeout); relojes = [];
  const activo = document.activeElement && raiz.contains(document.activeElement) ? document.activeElement.dataset : null;
  const sel = activo && activo.t ? `[data-t="${activo.t}"]${activo.v ? `[data-v="${activo.v}"]` : ''}` : null;
  raiz.innerHTML = chips('vista', st.vista === 'partida' ? [['abrir', '‹ Volver']] : VISTAS, st.vista, 'Qué ver') + (st.vista === 'galeria' ? '' : chips('civ', Object.keys(CIVS).map(k => [k, CIVS[k].nombre]), st.civ, 'Imperio'))
    + `<div class="tcuerpo" style="--c:${CIVS[st.civ].color}">${{ abrir: vistaAbrir, partida: vistaPartida, reliquias: vistaReliquias, galeria: vistaGaleria }[st.vista]()}</div>`;
  if (api.ponerFotos) api.ponerFotos(raiz);
  pintarTesoros(raiz);
  const f = sel && raiz.querySelector(sel); if (f) f.focus({ preventScroll: true });
  st.llega = null;
}

// ---------- El cofre a pantalla completa
async function abrir(tipo, guarda) {
  if (st.abriendo) return; st.abriendo = true;
  await abrirTesoro({ tipo, civ: st.civ, color: CIVS[st.civ].color, suena: (n, v) => api.sonido.suelto(n, v) });
  st.abriendo = false; if (guarda) guarda();
}
function sacar() {
  if (!mazo.length) mazo = mazoNuevo();
  return mazo.splice(Math.floor(Math.random() * mazo.length), 1)[0];
}
function tocar(e) {
  const b = e.target.closest('[data-t]'); if (!b || !raiz.contains(b) || b.disabled) return;
  const a = b.dataset.t, v = b.dataset.v; e.stopPropagation();
  if (a !== 'comprar' && a !== 'sale') api.sonido.clic();
  if (a === 'vista') { st.vista = v; st.ver = null; st.aviso = ''; st.revela = 0; } else if (a === 'civ') { st.civ = v; st.revela = 0; } else if (a === 'gal') { st.gal = v; st.foco = null; } else if (a === 'foco') { if (st.foco === v) return; st.foco = v; }
  else if (a === 'sale') return void abrir(v);
  else if (a === 'comprar') {
    const t = sacar(); if (st.vista !== 'partida') return void abrir(t);
    st.ver = null; return void abrir(t, () => { st.mano.push({ tipo: t, nueva: t !== 'monumento' }); st.llega = t; st.aviso = t === 'monumento' ? 'Tu reliquia quedó junto a tus puntos.' : ''; pintar(); });
  } else if (a === 'ver') { st.ver = v; st.aviso = ''; } else if (a === 'cerrar') st.ver = null; else if (a === 'deNuevo') empezar();
  else if (a === 'turno') { st.mano.forEach(q => { q.nueva = false; }); st.ver = null; st.aviso = 'Empezó tu próximo turno: todo lo que brilla se puede usar.'; }
  else if (a === 'usar') { st.mano.splice(st.mano.findIndex(q => q.tipo === v && !q.nueva), 1); st.ver = null; if (v === 'explorador') { st.usados++; api.sonido.suelto('estandarte', 0.5); } st.aviso = v === 'explorador' && st.usados === EJERCITO_MIN ? 'Con el tercero ganás el Mayor Ejército: acá arranca su animación.' : QUE[v].hecho; }
  else if (a === 'revelar') { st.revela = 1; pintar(); return revelar(); }
  pintar();
}
function revelar() {
  let i = 0; raiz.querySelector('.tfinal').scrollIntoView({ block: 'nearest' });
  for (const f of raiz.querySelectorAll('.tfila')) { const s = f.querySelector('strong'); for (let j = 0; j < +s.dataset.n; j++) { const k = j + 1, t = i++ * 1100; relojes.push(setTimeout(() => api.sonido.suelto('cofre-abre', 0.45), t + 350), setTimeout(() => { s.textContent = +s.dataset.p + k; s.classList.remove('salta'); void s.offsetWidth; s.classList.add('salta'); }, t + 900)); } }
}
export function montarTesoros(el, a) {
  api = a; st.civ = st.civ || a.civ || 'egipto'; if (!st.mano) empezar();
  if (raiz !== el) { raiz = el; el.addEventListener('click', tocar); }
  pintar();
  // El cofre y el caballero del imperio elegido quedan listos, así la primera apertura no espera.
  pieza('cofre', st.civ); pieza('explorador', st.civ).catch(() => {});
}
