// Tienda, colección y cofres de la cuenta. Los precios y los sorteos los decide el servidor: acá solo se muestran.
import './tienda.css';
import { CIVS, colorDe } from './juego/consts.js';
import { OBJETOS, RAREZAS, COFRE, PAQUETES, PREMIOS } from './juego/catalogo.js';
import { GRUPOS } from './vista/skins.js';
import { ventana, polvo } from './ventana.js';
import { caritaDe } from './caritas.js';
import { figura, abrirPremios } from './tesoro.js';

const DE_GRUPO = Object.fromEntries(GRUPOS.map(g => [g.id, g]));
// Qué es, cómo se llama y cómo se ve un objeto del catálogo.
export function describir(id) {
  const o = OBJETOS[id], { grupo, variante } = o;
  if (grupo === 'civ') return { ...o, nombre: CIVS[variante].nombre, tipo: 'Imperio', nota: 'Un imperio completo para jugar: retrato, piezas, construcciones, caballeros y música propios. No da ninguna ventaja.' };
  const g = DE_GRUPO[grupo], v = g.lista.find(x => x.id === variante);
  const tipo = { dado: 'Dados', bandidos: 'Amenaza', mar: 'Mapa', ficha: 'Fichas de números', caritas: 'Caritas' }[grupo] || `Hexágono de ${g.nombre.toLowerCase()}`;
  return { ...o, nombre: v.nombre, tipo, nota: v.nota };
}
export const retratoObjeto = id => {
  const { grupo, variante } = OBJETOS[id];
  return grupo === 'civ' ? `<img src="/facciones/cara/${variante}.webp" alt="" loading="lazy">` : grupo === 'caritas' ? `<span class="trio">${caritaDe(variante, 'risa')}</span>` : `<img data-skin="${id}" alt="">`;
};

const HEX = ['bosque', 'barrial', 'campos', 'pradera', 'montana', 'desierto'];
const ESTANTES = [
  ['todo', 'Todo', () => true], ['civ', 'Imperios', o => o.grupo === 'civ'], ['mar', 'Mapas', o => o.grupo === 'mar'], ['hex', 'Hexágonos', o => HEX.includes(o.grupo)],
  ['dado', 'Dados', o => o.grupo === 'dado'], ['bandidos', 'Amenazas', o => o.grupo === 'bandidos'], ['ficha', 'Fichas', o => o.grupo === 'ficha'], ['caritas', 'Caritas', o => o.grupo === 'caritas'],
];
const VALE = { legendario: 0, epico: 1, raro: 2, comun: 3 };
const fecha = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

// yo(): los datos de la cuenta. puesto(grupo): qué variante lleva. bt: botón de la cuenta. ocupado(): hay un pedido en curso.
export function crearTienda({ yo, puesto, bt, ocupado, mensajes }) {
  let estante = 'todo', mirando = null, hoja = null, movidas = null, soloMios = false;
  const tiene = id => yo().objetos.includes(id);
  const admin = () => yo().rol === 'admin';
  const estantes = () => `<div class="estantes" role="group" aria-label="Qué ver">${ESTANTES.map(([k, n]) => `<button class="${k === estante ? 'on' : ''}" aria-pressed="${k === estante}" data-a="cuenta" data-v="estante:${k}">${n}</button>`).join('')}</div>`;
  const delEstante = () => Object.values(OBJETOS).filter(ESTANTES.find(x => x[0] === estante)[2]);
  const lleva = o => o.grupo !== 'civ' && puesto(o.grupo) === o.variante;
  function carta(o) {
    const d = describir(o.id), mio = tiene(o.id);
    return `<button class="obj ${o.rareza}${mio ? ' mio' : ''}${lleva(o) ? ' llevo' : ''}" data-a="cuenta" data-v="objeto:${o.id}" aria-label="${d.nombre}, ${d.tipo}, ${RAREZAS[o.rareza].nombre.toLowerCase()}${mio ? ', lo tenés' : `, ${o.precio} de polvo`}">
      <span class="lamina">${retratoObjeto(o.id)}</span><b>${d.nombre}</b><small>${d.tipo}</small><span class="cinta">${lleva(o) ? 'Puesto' : mio ? 'Tuyo' : polvo(o.precio)}</span></button>`;
  }
  const grilla = lista => `<div class="objetos">${lista.map(carta).join('')}</div>`;
  const orden = (a, b) => VALE[a.rareza] - VALE[b.rareza] || b.precio - a.precio;

  const botonCofre = texto => bt('cofre', ocupado() ? 'Abriendo' : admin() ? `${texto} gratis` : `${texto} por ${polvo(COFRE.precio)}`, 'avanzar', ocupado() || (!admin() && yo().hexans < COFRE.precio) ? 'disabled' : '');
  function htmlTienda() {
    const falta = COFRE.precio - yo().hexans, resta = Math.max(1, COFRE.tope + 1 - yo().sinleg);
    return `<section class="cofrera"><div class="cofrefoto">${figura('cofre', yo().civ, colorDe(yo()))}</div>
        <div><h3>Cofre del reino</h3><p>Trae ${COFRE.objetos} objetos al azar, todos distintos. El último es siempre raro o mejor. Si te toca algo que ya tenés, lo convertís en polvo de hexarium.</p>
        <p class="acciones">${botonCofre('Abrir')}${bt('hoja:chances', 'Ver probabilidades')}</p>
        <p class="tenue">${admin() ? 'Como administrador abrís todos los que quieras sin pagar.' : falta > 0 ? `Te faltan ${polvo(falta)}.` : ''} ${resta === 1 ? 'El próximo trae un legendario seguro.' : `Legendario asegurado, como mucho, en ${resta} cofres.`}</p></div></section>
      <section><h3>Comprar directo<span>${delEstante().filter(o => !tiene(o.id)).length} por conseguir</span></h3>${estantes()}${grilla(delEstante().sort((a, b) => tiene(a.id) - tiene(b.id) || orden(a, b)))}</section>
      <section class="ganar"><h3>Cómo se consigue el polvo de hexarium</h3><ul class="renglones">
        <li><span>Ganar con amigos</span><b>${polvo(PREMIOS.sala.ganar)}</b></li><li><span>Terminar con amigos</span><b>${polvo(PREMIOS.sala.terminar)}</b></li>
        <li><span>Ganar contra bots</span><b>${polvo(PREMIOS.bots.ganar)}</b></li><li><span>Terminar contra bots</span><b>${polvo(PREMIOS.bots.terminar)}</b></li></ul>
        <p class="tenue">Cada logro que tengas al final suma un poco más. Contra bots se ganan hasta ${PREMIOS.bots.dia} por día, y con amigos hasta ${PREMIOS.sala.dia.toLocaleString('es-AR')}.</p>
        <p class="acciones">${bt('hoja:polvo', 'Comprar polvo', 'borde')}${bt('hoja:movidas', 'Tus movimientos')}</p></section>`;
  }
  // Copias de más: quedan guardadas hasta convertirlas en polvo.
  function htmlRepetidos() {
    const l = (yo().repetidos || []).map(r => ({ ...r, ...describir(r.objeto) })).sort(orden);
    if (!l.length) return '';
    const suma = l.reduce((s, r) => s + RAREZAS[r.rareza].repetido * r.n, 0);
    return `<section class="repes"><h3>Repetidos<span>${l.reduce((s, r) => s + r.n, 0)} para convertir</span></h3><ul>${l.map(r => `<li class="${r.rareza}">${retratoObjeto(r.objeto)}<span><b>${r.nombre}${r.n > 1 ? ` ×${r.n}` : ''}</b><small>${r.tipo}</small></span>${bt(`convertir:${r.objeto}`, `+${polvo(RAREZAS[r.rareza].repetido)}`, 'borde', `${ocupado() ? 'disabled' : ''} aria-label="Convertir ${r.nombre} en ${RAREZAS[r.rareza].repetido} de polvo"`)}</li>`).join('')}</ul>
      <p class="acciones">${bt('convertir', `Convertir todo, +${polvo(suma)}`, 'avanzar', ocupado() ? 'disabled' : '')}</p></section>`;
  }
  function htmlColeccion() {
    const total = Object.keys(OBJETOS).length, n = yo().objetos.length, lista = delEstante().filter(o => !soloMios || tiene(o.id)), grupos = [...new Set(lista.map(o => o.grupo))].sort((a, b) => ['civ', 'mar', ...HEX, 'dado', 'bandidos', 'ficha', 'caritas'].indexOf(a) - ['civ', 'mar', ...HEX, 'dado', 'bandidos', 'ficha', 'caritas'].indexOf(b));
    return `<section class="avancecol"><h3>${n} de ${total} objetos</h3><i class="barracol" aria-hidden="true"><i style="width:${n / total * 100}%"></i></i>
        <p class="tenue">Tocá algo tuyo para ponértelo. El mapa, los hexágonos, la amenaza y las fichas los ves vos en tu tablero; los dados y las caritas los ven todos.</p></section>
      ${htmlRepetidos()}
      <section>${estantes()}<button class="tilde${soloMios ? ' on' : ''}" role="checkbox" aria-checked="${soloMios}" data-a="cuenta" data-v="solomios"><i></i><span><b>Mostrar solo lo que tengo</b></span></button></section>
      ${grupos.map(g => { const l = lista.filter(o => o.grupo === g).sort((a, b) => tiene(b.id) - tiene(a.id) || orden(a, b)); return `<section><h3>${g === 'civ' ? 'Imperios' : g === 'mar' ? 'Mapas' : DE_GRUPO[g].nombre}<span>${l.filter(o => tiene(o.id)).length} de ${delEstante().filter(o => o.grupo === g).length}</span></h3>${grilla(l)}</section>`; }).join('')
        || '<section class="espera"><p>Todavía no tenés nada de esto. Abrí un cofre o pasá por la tienda.</p></section>'}`;
  }

  function hojaObjeto() {
    const o = OBJETOS[mirando], d = describir(mirando), mio = tiene(mirando), falta = o.precio - yo().hexans;
    const pie = !mio ? `<p>${falta > 0 ? `Te faltan ${polvo(falta)}.` : `Te quedarían ${polvo(-falta)}.`}</p><div>${bt(`comprar:${mirando}`, ocupado() ? 'Comprando' : `Comprar por ${polvo(o.precio)}`, 'avanzar', falta > 0 || ocupado() ? 'disabled' : '')}</div>`
      : o.grupo === 'civ' ? `<p>Ya es tuyo.</p><div>${bt(`jugarcon:${o.variante}`, 'Jugar con este imperio', 'avanzar')}</div>`
        : `<p>Ya es tuyo.</p><div>${lleva(o) ? bt(`poner:${o.grupo}:`, 'Volver al original', '') : bt(`poner:${mirando}`, 'Ponérmelo', 'avanzar')}</div>`;
    return ventana({ id: `objeto-${mirando}`, titulo: d.nombre, clase: 'chica', cerrar: ['cuenta', 'soltar'], pie,
      cuerpo: `${mensajes()}<div class="objgrande ${o.rareza}">${o.grupo === 'caritas' ? `<span class="trio">${['risa', 'enojo', 'triste'].map(x => caritaDe(o.variante, x)).join('')}</span>` : retratoObjeto(mirando)}</div>
        <p><b class="sellorareza ${o.rareza}">${RAREZAS[o.rareza].nombre}</b> ${d.tipo}</p><p>${d.nota || ''}</p>` });
  }
  const HOJAS = {
    chances: () => ({ titulo: 'Qué puede traer un cofre', cuerpo: `<table class="chances"><thead><tr><th>Rareza</th><th>Lugares 1 a 4</th><th>Lugar 5</th><th>Repetido, en polvo</th></tr></thead><tbody>${Object.entries(RAREZAS).map(([k, r]) => {
      const c = COFRE.chances, sin = 100 - c.comun; return `<tr><th><b class="sellorareza ${k}">${r.nombre}</b></th><td>${c[k]} %</td><td>${k === 'comun' ? 'Nunca' : `${Math.round(c[k] / sin * 100)} %`}</td><td>${polvo(r.repetido)}</td></tr>`; }).join('')}</tbody></table>
      <p>Dentro de cada rareza, las fichas y las caritas salen más seguido; los mapas y los imperios, menos. Si pasan ${COFRE.tope} cofres sin un legendario, el siguiente lo trae seguro.</p>` }),
    polvo: () => ({ titulo: 'Comprar polvo de hexarium', cuerpo: `<p>La compra todavía no está abierta y no se cobra nada. Los precios son de ejemplo.${admin() ? ' Como administrador podés simularla.' : ''}</p>
      <div class="paquetes">${PAQUETES.map(p => `<div class="paquete"><b>${p.nombre}</b>${polvo(p.hexans)}<small>${p.precio}</small>${bt(`recargar:${p.id}`, admin() ? 'Simular compra' : 'Muy pronto', 'avanzar', admin() && !ocupado() ? '' : 'disabled')}</div>`).join('')}</div>` }),
    movidas: () => ({ titulo: 'Tus movimientos', cuerpo: !movidas ? '<div class="espera"><div class="ruedita"></div></div>' : `<ul class="movidas">${movidas.map(m => {
      const que = m.detalle && OBJETOS[m.detalle] ? describir(m.detalle).nombre : '', texto = { bienvenida: 'Regalo de bienvenida', compra: `Compraste ${que}`, cofre: 'Abriste un cofre', repetido: `${que}, convertido en polvo`, sala: 'Partida con amigos', bots: 'Partida contra bots', simulada: 'Compra simulada' }[m.motivo] || m.motivo;
      return `<li><span>${texto}<small>${fecha.format(m.cuando)}</small></span><b class="${m.hexans < 0 ? 'menos' : 'mas'}">${m.hexans > 0 ? '+' : '−'}${Math.abs(m.hexans).toLocaleString('es-AR')}</b></li>`; }).join('')}</ul>` }),
  };
  return {
    htmlTienda, htmlColeccion,
    encima() {
      if (!yo()) return '';
      if (mirando) return hojaObjeto();
      if (!hoja) return '';
      const x = HOJAS[hoja](); return ventana({ id: hoja, titulo: x.titulo, clase: hoja === 'polvo' ? '' : 'chica', cerrar: ['cuenta', 'soltar'], cuerpo: mensajes() + x.cuerpo });
    },
    ver(id) { mirando = OBJETOS[id] ? id : null; hoja = null; },
    abrir(h) { hoja = HOJAS[h] ? h : null; mirando = null; },
    soltar() { const habia = !!(mirando || hoja); mirando = null; hoja = null; return habia; },
    set movidas(l) { movidas = l; },
    estante(k) { estante = k; }, solomios() { soloMios = !soloMios; },
    // Muestra lo que salió. Devuelve true si se pide abrir otro.
    revelar: (salen, suena, convertir) => abrirPremios({
      civ: yo().civ, color: colorDe(yo()), suena, convertir, saldo: () => yo().hexans,
      otra: () => (admin() ? 'Abrir otro gratis' : yo().hexans >= COFRE.precio ? `Abrir otro por ${polvo(COFRE.precio)}` : ''),
      premios: salen.map(s => ({ ...describir(s.id), ...s })).sort((a, b) => VALE[b.rareza] - VALE[a.rareza])
        .map(d => ({ id: d.id, rareza: d.rareza, clase: RAREZAS[d.rareza].nombre, nombre: d.nombre, tipo: d.tipo, nuevo: d.nuevo, polvo: RAREZAS[d.rareza].repetido, retrato: retratoObjeto(d.id) })),
    }),
  };
}
