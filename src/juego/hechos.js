// Lo que hace cada jugador durante la partida y no se ve en el resultado final: intercambios, robos, tiradas, rodeos...
// Las reglas lo van anotando en e.hechos, que viaja con el estado (vale igual contra bots, en una sala o si otro pasa a llevar la partida).
// Al terminar va con el resultado, el servidor lo guarda y de ahí salen los logros de cuenta (servidor/logros.mjs). No cambia nada del juego.
// Las partidas que empezaron antes de que esto existiera no tienen e.hechos: esas no anotan nada.
import { CARITAS, RES, TERRENOS } from './consts.js';
import { EN_PARTIDA } from './logroscuenta.js';
import { resumenDados } from './conteo.js';
import { caminosDe, puntos, puertosDe, rutaMasLarga, totalRes } from './reglas.js';

export const empezarHechos = n => ({ de: Array.from({ length: n }, () => ({ van: 1 })), tiros: Array.from({ length: n }, () => []), tratos: Array.from({ length: n }, () => []), siete: false });
// Suma n a una cuenta, o se queda con lo más alto que llegó.
export function sumar(e, pid, clave, n = 1) { const h = e.hechos && e.hechos.de[pid]; if (h && n) h[clave] = (h[clave] || 0) + n; }
export function tope(e, pid, clave, n) { const h = e.hechos && e.hechos.de[pid]; if (h && n > (h[clave] || 0)) h[clave] = n; }

// Cuánto tiene cada uno en la mano. Va después de todo lo que mueve materiales.
export function verManos(e) {
  if (!e.hechos) return;
  for (const p of e.jugadores) { const n = totalRes(p); tope(e, p.id, 'mano', n); if (n >= 7 && p.res.grano === n) tope(e, p.id, 'pan', 1); }
}
// Al poner algo en el mapa. tipo: camino, aldea o ciudad; id: dónde.
export function verObra(e, pid, tipo, id) {
  if (!e.hechos) return;
  if (tipo === 'camino') {
    tope(e, pid, 'ruta', rutaMasLarga(e, pid));
    tope(e, pid, 'cercos', e.casillas.filter(c => { const l = e.aristas.filter(a => a.casillas.includes(c.id)); return l.length === 6 && l.every(a => a.dueno === pid); }).length);
    return;
  }
  const suyos = e.vertices.filter(v => v.edificio && v.edificio.dueno === pid), toca = suyos.flatMap(v => v.casillas.map(c => e.casillas[c]));
  const porCasilla = {}; for (const c of toca) porCasilla[c.id] = (porCasilla[c.id] || 0) + 1;
  tope(e, pid, 'materiales', new Set(toca.map(c => TERRENOS[c.terreno].res).filter(Boolean)).size);
  tope(e, pid, 'numeros', new Set(toca.map(c => c.num).filter(Boolean)).size);
  tope(e, pid, 'juntos', Math.max(0, ...Object.values(porCasilla)));
  tope(e, pid, 'pueblos', suyos.filter(v => v.edificio.nivel === 1).length);
  tope(e, pid, 'puertos', e.puertos.filter(p => suyos.some(v => v.id === p.a || v.id === p.b)).length);
  if (tipo !== 'aldea') return;
  const v = e.vertices[id], nums = v.casillas.map(c => e.casillas[c].num);
  if (nums.includes(6) && nums.includes(8)) tope(e, pid, 'oro', 1);
  if (v.casillas.some(c => e.casillas[c].terreno === 'desierto')) tope(e, pid, 'arena', 1);
}
// Quiénes iban últimos cuando el primero llegó a 7 puntos a la vista. Se mira una sola vez.
export function verPuntos(e) {
  if (!e.hechos || e.hechos.siete) return;
  const l = e.jugadores.map(p => puntos(e, p.id, false)), max = Math.max(...l), min = Math.min(...l);
  if (max < 7) return;
  e.hechos.siete = true;
  if (min < max) l.forEach((n, i) => { if (n === min) tope(e, i, 'ultimo', 1); });
}
export function verTirada(e, pid, a, b, ganancias) {
  if (!e.hechos) return;
  const suma = a + b, l = e.hechos.tiros[pid];
  if (a === b) sumar(e, pid, 'dobles');
  if (suma === 2) tope(e, pid, 'dos', 1); if (suma === 12) tope(e, pid, 'doce', 1);
  l.push(suma); if (l.length > 3) l.shift();
  if (l.length === 3 && l.every(x => x === suma)) { tope(e, pid, 'repite', 1); if (suma === 7) tope(e, pid, 'sietes', 1); }
  for (const p of e.jugadores) {
    const n = RES.reduce((s, r) => s + ganancias[p.id][r], 0);
    tope(e, p.id, 'cosecha', n); if (suma === 12 && n) sumar(e, p.id, 'cobradoce');
    if (suma === 7 && totalRes(p) === 7) tope(e, p.id, 'justo', 1);
  }
}
export function verAmenaza(e, pid, cid) {
  if (!e.hechos) return;
  const c = e.casillas[cid], tapados = [...new Set(c.vertices.map(v => e.vertices[v].edificio).filter(d => d && d.dueno !== pid).map(d => d.dueno))];
  if (!tapados.length) tope(e, pid, 'paloma', 1);
  if (tapados.length >= 2 && (c.num === 6 || c.num === 8)) tope(e, pid, 'bloqueo', 1);
  for (const otro of tapados) if (!totalRes(e.jugadores[otro])) tope(e, otro, 'pobre', 1);
}
// Un intercambio cerrado entre dos jugadores: da es lo que entrega a.
export function verTrato(e, a, b, da, recibe) {
  if (!e.hechos) return;
  const n = o => Object.values(o).reduce((s, x) => s + x, 0);
  for (const [yo, otro, doy, llega] of [[a, b, n(da), n(recibe)], [b, a, n(recibe), n(da)]]) {
    sumar(e, yo, 'tratos'); if (doy === 1 && llega >= 3) tope(e, yo, 'negocio', 1);
    const l = e.hechos.tratos[yo]; if (!l.includes(otro)) l.push(otro);
    if (l.length === e.jugadores.length - 1) tope(e, yo, 'todos', 1);
  }
}

// Los logros de cuenta que un jugador ya cumplió en esta partida. Los que suman varias partidas o piden ganar se saben recién al final.
export function logrosAhora(e, pid) {
  const h = e.hechos && e.hechos.de[pid], p = e.jugadores[pid]; if (!h || !p) return [];
  const l = EN_PARTIDA.filter(([, k, n = 1]) => h[k] >= n).map(([id]) => id), si = (id, ok) => { if (ok) l.push(id); };
  si('docedos', h.dos && h.doce); si('fundador', e.vertices.some(v => v.edificio && v.edificio.dueno === pid && v.edificio.nivel === 2)); si('quince', caminosDe(e, pid) >= 15); si('cinco5', p.exploradores >= 5);
  if (e.mapa && e.mapa.etapa >= 4) { l.push('historia'); si('tortuga', (p.skins || {}).mar === 'tortuga'); }
  return l;
}
// Un jugador avisa a la mesa lo que consiguió: cuáles son nuevos para su cuenta lo sabe solo su navegador. Pasa lo que de verdad cumplió, una vez por partida.
export function avisarLogros(e, pid, ids) {
  if (!Array.isArray(ids)) return false;
  const ya = (e.logrados && e.logrados[pid]) || [], van = logrosAhora(e, pid).filter(id => ids.includes(id) && !ya.includes(id));
  if (!van.length) return false;
  e.logrados = { ...(e.logrados || {}), [pid]: [...ya, ...van] };
  e.avisosLogro = [...(e.avisosLogro || []), { n: (e.nLogro = (e.nLogro || 0) + 1), pid, ids: van }].slice(-8);
  return true;
}

// Lo de cada jugador para el resultado, con lo que recién se sabe al final. null si la partida no lo anotó.
export function hechosFinales(e) {
  if (!e.hechos) return null;
  const raros = resumenDados(e).veredicto === 'raro';
  return e.jugadores.map((p, i) => {
    const h = { ...e.hechos.de[i] }, s = p.skins || {}, hex = s.hex || {}, suyo = v => v === p.civ || v === `${p.civ}grabado`;
    if (raros) h.raros = 1;
    if (Object.keys(TERRENOS).every(t => hex[t])) h.estilo = 1;
    if (p.puerto && puertosDe(e, i).size && s.dado && suyo(s.dado) && Object.keys(CARITAS).filter(k => s[k] === p.civ).length >= 3) h.combinado = 1;
    return h;
  });
}
