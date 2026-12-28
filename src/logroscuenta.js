// Assets, Logros de cuenta: la lista completa con sus emblemas, para elegir. Nada de esto se gana todavía.
// También simula el final de una partida: gana quien mira, vuelve a su isla y ahí le aparecen los logros nuevos.
// Lo que se saca de la lista queda anotado en este navegador y se puede copiar para pasarlo.
import './logroscuenta.css';
import { DIFICULTAD, LOGROS_CUENTA, nivelDe } from './juego/logroscuenta.js';
import { mostrarLogros } from './logronuevo.js';
import { emblema } from './emblemas.js';

const LUGAR = 'imperios-logros-cuenta', TODOS = LOGROS_CUENTA.flatMap(g => g.logros), POR = Object.fromEntries(TODOS.map(l => [l.id, l]));

const UNO = ['primera'], CUATRO = ['primera', 'racha3', 'triples', 'madrugada'];

// terminar(): juega el final de una partida de muestra y avisa cuando queda el mapa. irAIsla(): sale de Assets a tu isla. volver(): deja la escena de Assets. carga(tipo) y golpe(tipo): los sonidos de cada logro.
export function crearLogrosCuenta({ raiz, pintar, clic, terminar, volver, irAIsla, carga, golpe }) {
  let fin = null, van = UNO, tipo = 'todos', dif = 0, copiado = '', fuera = new Set();
  try { const g = JSON.parse(localStorage.getItem(LUGAR) || '{}'); fuera = new Set((g.fuera || []).filter(id => POR[id])); } catch { /* sin almacenamiento */ }
  const guardar = () => { try { localStorage.setItem(LUGAR, JSON.stringify({ fuera: [...fuera] })); } catch { /* sin almacenamiento */ } };
  const chip = (v, nombre, on) => `<button class="${on ? 'on' : ''}" aria-pressed="${on}" data-a="logrocuenta" data-v="${v}">${nombre}</button>`;
  const renglon = l => `<li class="${fuera.has(l.id) ? 'fuera' : ''}"><button class="lver" data-a="logrocuenta" data-v="ver:${l.id}" aria-label="Ver ${l.nombre} en grande">${emblema(l.id)}</button>
      <div><b>${l.nombre}</b><p>${l.texto || 'Solo para el administrador. No lleva texto.'}</p><small><i class="d${l.dif}">${nivelDe(l)}</i>${l.ya ? '' : ' Hay que empezar a contarlo'}</small></div>
      <button data-a="logrocuenta" data-v="saca:${l.id}" aria-label="${fuera.has(l.id) ? 'Volver a poner' : 'Sacar'} ${l.nombre}">${fuera.has(l.id) ? 'Poner' : 'Sacar'}</button></li>`;
  const aparecer = () => mostrarLogros(raiz, van.map(id => POR[id]), { carga, golpe });
  async function simular(cuantos) {
    van = cuantos === 1 ? UNO : cuantos === 4 ? CUATRO : alAzar(cuantos); fin = 'cine'; pintar();
    const bien = await terminar(); if (fin !== 'cine') return;
    if (!bien) { fin = null; volver(); return pintar(); }
    fin = 'mapa'; pintar();
  }
  // Uno cualquiera de esa dificultad, distinto del que se acaba de ver.
  const deTipo = t => { if (t === 'u') return ['desembarco']; if (t === 'm') return ['masalla']; const l = TODOS.filter(x => (t === 's' ? x.secreto : !x.secreto && !x.unico && x.dif === Number(t)) && !fuera.has(x.id) && x.id !== van[0]); return l.length ? [l[Math.floor(Math.random() * l.length)].id] : UNO; };
  const alAzar = n => { const quedan = TODOS.filter(l => !fuera.has(l.id) && !van.includes(l.id)), L = []; while (L.length < n && quedan.length) L.push(quedan.splice(Math.floor(Math.random() * quedan.length), 1)[0].id); return L.length ? L : UNO; };
  // La vuelta a tu isla de verdad: primero se la ve, y enseguida llegan los logros.
  const botonera = () => { document.getElementById('simisla')?.remove(); if (fin === 'isla') raiz.insertAdjacentHTML('beforeend', '<div class="barrafin" id="simisla"><div class="linea"><button data-a="logrocuenta" data-v="repite"><b>Repetir</b></button><button data-a="logrocuenta" data-v="otro">Ver otros logros</button><button data-a="logrocuenta" data-v="lista">Volver a Assets</button></div></div>'); };
  async function llegar() {
    fin = null; irAIsla(); fin = 'isla';
    await new Promise(ok => setTimeout(ok, 1800));
    if (fin === 'isla') { await aparecer(); botonera(); }
  }
  return {
    // Mientras dura la simulación: 'cine' en la escena final, 'mapa' cuando ya quedó el resultado escrito encima, 'isla' al volver.
    get fin() { return fin; },
    // Si desde la isla se va a otro lado, la simulación termina ahí.
    corta() { if (fin === 'isla') { fin = null; botonera(); } },
    barraFin: () => `<div class="simfin"><div class="barrafin"><div class="linea"><button data-a="logrocuenta" data-v="isla"><b>Volver a tu isla</b></button></div></div></div>`,
    html() {
      const grupos = LOGROS_CUENTA.filter(g => tipo === 'todos' || g.id === tipo).map(g => ({ ...g, ven: g.logros.filter(l => !dif || l.dif === dif) })).filter(g => g.ven.length);
      return `<div class="lcuenta">
        <section><h4>Una animación por dificultad</h4><p>Cada toque muestra un logro distinto de ese tipo, con su sonido.</p>
          <div class="lprueba">${[['1', 'Fácil'], ['2', 'Medio'], ['3', 'Difícil'], ['s', 'Secreto'], ['u', 'Primeros 30'], ['m', 'Más allá']].map(([t, n]) => `<button data-a="logrocuenta" data-v="anima:${t}">${n}</button>`).join('')}</div>
        </section>
        <section><h4>Cómo aparecen al volver a tu isla</h4><p>Ganás una partida de muestra, volvés a tu isla y ahí te esperan todos los logros nuevos juntos. Para ver uno en particular, tocá su emblema en la lista.</p>
          <div class="lprueba"><button data-a="logrocuenta" data-v="simula:1">Terminar con un logro</button><button data-a="logrocuenta" data-v="simula:4">Terminar con cuatro, uno de cada tipo</button><button data-a="logrocuenta" data-v="simula:14">Terminar con catorce</button></div>
        </section>
        <section><h4>La lista <em>${TODOS.length - fuera.size} logros</em></h4><p>${[1, 2, 3].map(d => `${TODOS.filter(l => l.dif === d && !fuera.has(l.id)).length} ${['fáciles', 'medios', 'difíciles'][d - 1]}`).join(', ')}. Sacá los que no te gusten y después copiá la lista para pasármela.</p>
          <div class="achips">${chip('tipo:todos', 'Todos', tipo === 'todos')}${LOGROS_CUENTA.map(g => chip(`tipo:${g.id}`, `${g.nombre} <small>${g.logros.length}</small>`, tipo === g.id)).join('')}</div>
          <div class="achips">${chip('dif:0', 'Cualquier dificultad', !dif)}${[1, 2, 3].map(d => chip(`dif:${d}`, DIFICULTAD[d], dif === d)).join('')}</div>
          ${fuera.size ? `<div class="achips"><button data-a="logrocuenta" data-v="copia">Copiar los ${fuera.size} que saqué</button><button data-a="logrocuenta" data-v="todos">Volver a poner todos</button><span role="status">${copiado}</span></div>` : ''}
        </section>
        ${grupos.map(g => `<section><h4>${g.nombre}</h4><p>${g.nota}</p><ul>${g.ven.map(l => renglon(l)).join('')}</ul></section>`).join('') || '<p>No hay ninguno con esa dificultad en este grupo.</p>'}</div>`;
    },
    async tocar(v) {
      const [que, cual] = v.split(':'); clic(); copiado = '';
      if (que === 'simula') return simular(Number(cual));
      if (que === 'anima') { van = deTipo(cual); return aparecer(); }
      if (que === 'ver') { van = [cual]; return aparecer(); }
      if (que === 'isla') return llegar();
      if (que === 'repite') return aparecer();
      if (que === 'otro') { van = alAzar(van.length); return aparecer(); }
      if (que === 'lista') { fin = null; botonera(); volver(); return pintar(); }
      if (que === 'tipo') tipo = cual;
      else if (que === 'dif') dif = Number(cual);
      else if (que === 'saca') { if (!fuera.delete(cual)) fuera.add(cual); }
      else if (que === 'todos') fuera.clear();
      else if (que === 'copia') try { await navigator.clipboard.writeText(`Saco estos logros:\n${[...fuera].map(id => `- ${POR[id].nombre}`).join('\n')}`); copiado = 'Copiado'; } catch { copiado = 'No se pudo copiar'; }
      guardar(); pintar();
    },
  };
}
