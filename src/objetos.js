// Los recursos como objetos: los casilleros de la mano y la cosecha, que sale de cada casilla y cae en su lugar.
import './objetos.css';
import { RES, TERRENOS } from './juego/consts.js';

export const MODOS_OBJETO = [
  ['casillero', 'Casilleros', 'Cada recurso tiene su casillero, como el inventario de un juego de aventuras. Es la que se usa en las partidas.'],
  ['suelto', 'Sueltos', 'Los objetos van en grande y sin marco, apoyados sobre el panel. Es la que más se aleja de las cartas.'],
  ['monton', 'Montones', 'Se apilan hasta cinco: de un vistazo se nota de qué tenés mucho y de qué poco. El número sigue estando.'],
  ['cartas', 'Cartas, como antes', 'La mano que se usaba antes, para comparar.'],
];

const dibujo = r => `<img src="/iconos/${r}.png" alt="" draggable="false">`;
// Lo que va adentro del lugar de un recurso. En los montones, la fila de abajo se llena primero.
const cosas = (r, n, modo) => `<span class="cosa c${modo === 'monton' ? Math.max(1, Math.min(n, 5)) : 1}">${dibujo(r).repeat(modo === 'monton' ? Math.max(1, Math.min(n, 5)) : 1)}</span>`;
export const objetoHtml = (r, n, modo, nombre) => `<span class="cant">${n}</span>${cosas(r, n, modo)}<small>${nombre}</small>`;

const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const espera = ms => new Promise(f => setTimeout(f, ms));

// vuelos: [{ r, pid, x, y }], desde dónde sale cada objeto. alLlegar(vuelo): se llama siempre una vez por objeto, aunque la animación se corte. sigue(): si la partida todavía está a la vista.
export async function volarObjetos(vuelos, { capa, destino, alLlegar, sigue }) {
  const lado = innerWidth < 700 || innerHeight < 500 ? 44 : 62, paso = Math.min(120, 1100 / vuelos.length);
  await Promise.all(vuelos.map(async (v, i) => {
    const el = destino(v), rc = el && el.getBoundingClientRect();
    if (quieto() || !rc || !rc.width) { alLlegar(v); return; }
    await espera(i * paso);
    if (!sigue()) { alLlegar(v); return; }
    const img = document.createElement('img');
    img.className = 'objetovuela'; img.alt = ''; img.src = `/iconos/${v.r}.png`;
    img.style.width = img.style.height = `${lado}px`;
    capa.appendChild(img);
    const fx = rc.left + rc.width / 2, fy = rc.top + rc.height / 2, salto = (i % 2 ? 1 : -1) * (14 + (i % 3) * 12), fin = Math.min(1, rc.width / lado) * 0.8;
    const en = (x, y, s, g) => `translate(${x - lado / 2}px, ${y - lado / 2}px) scale(${s}) rotate(${g}deg)`;
    try {
      // Salta de la casilla, rebota donde cae y recién después viaja, en arco, hasta su lugar.
      // Con la pestaña oculta la animación puede no terminar: el tope la da por llegada.
      await Promise.race([espera(2600), img.animate([
        { transform: en(v.x, v.y, 0.15, 0), opacity: 0, easing: 'cubic-bezier(0.2, 0.8, 0.4, 1)' },
        { transform: en(v.x + salto * 0.6, v.y - 58, 1.15, salto / 2), opacity: 1, offset: 0.18, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
        { transform: en(v.x + salto, v.y - 6, 1, 0), offset: 0.32, easing: 'cubic-bezier(0.2, 0.8, 0.4, 1)' },
        { transform: en(v.x + salto * 1.1, v.y - 22, 1, salto / 4), offset: 0.41, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
        { transform: en(v.x + salto * 1.2, v.y - 6, 1, 0), offset: 0.5, easing: 'ease-in' },
        { transform: en((v.x + fx) / 2, Math.min(v.y, fy) + Math.abs(fy - v.y) * 0.3 - 30, 1.05, salto / 3), offset: 0.76, easing: 'ease-in' },
        { transform: en(fx, fy, fin, 0), opacity: 1 },
      ], { duration: 1500, fill: 'both' }).finished]);
    } catch { /* se cortó la animación: el objeto llega igual */ }
    img.remove();
    alLlegar(v);
  }));
}

// De qué casillas y para quién sale cada objeto con esa suma. Los de yo van primero.
export function cosechaDe(e, suma, yo = 0) {
  const van = [];
  for (const c of e.casillas) {
    if (c.num !== suma || c.id === e.barbaros) continue;
    for (const id of c.vertices) { const ed = e.vertices[id].edificio; if (ed) for (let k = 0; k < ed.nivel; k++) van.push({ casilla: c.id, r: TERRENOS[c.terreno].res, pid: ed.dueno }); }
  }
  return van.sort((a, b) => (b.pid === yo) - (a.pid === yo) || a.pid - b.pid);
}
export const ganado = (e, vuelos) => Object.fromEntries(e.jugadores.map(p => [p.id, Object.fromEntries(RES.map(r => [r, vuelos.filter(v => v.pid === p.id && v.r === r).length]))]));
