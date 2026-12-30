// Lo que se vende con dinero: qué trae cada pack y cuánto cuesta. El precio que se cobra lo calcula siempre el servidor.
import { CARITAS } from './consts.js';
import { OBJETOS } from './catalogo.js';

// En pesos. minimo: por debajo no se vende un pack, porque lo que falta conviene crearlo con polvo. tope: cuántos cofres puede comprar una persona por día.
// terminos: la versión de los términos que explica las compras. Con una anterior no se le puede abrir la venta a todos.
// arrepentirse: cuántos días corridos hay para devolver una compra.
export const VENTA = { terminos: 4, arrepentirse: 10, pack: 7500, minimo: 1000, tope: 12, cofres: { 1: 1000, 5: 4500, 12: 9600 } };

const CARAS = { muertos: ['esqueleto', 'parca'], elfos: ['elfo', 'ent'], orcos: ['orco', 'goblin'] };
// { orcos: ['civ:orcos', 'dado:orcos', ...] }
export const PACKS = Object.fromEntries(Object.entries(CARAS).map(([civ, caras]) => [civ, [`civ:${civ}`, `dado:${civ}`, `dado:${civ}grabado`, `ficha:${civ}`,
  ...[...caras, `pueblo${civ}`, `obra${civ}`].map(r => `retrato:${r}`), ...Object.keys(CARITAS).map(c => `${c}:${civ}`)]]));

const vale = l => l.reduce((s, id) => s + OBJETOS[id].precio, 0);
// Cuánto paga alguien por un pack. tiene(id): si ya es suyo. apagado(id): si está fuera del mercado, y entonces no se entrega ni se cobra.
// Lo que ya tiene se descuenta por lo que vale en polvo, redondeado a favor del jugador. precio: null si no se le vende, y por qué en motivo.
export function ofertaPack(civ, tiene, apagado = () => false) {
  const todo = PACKS[civ], suyos = todo.filter(tiene), lista = todo.filter(id => !tiene(id) && !apagado(id));
  const precio = Math.floor(VENTA.pack * vale(lista) / vale(todo) / 100) * 100;
  const motivo = !lista.length ? 'completo' : !tiene(`civ:${civ}`) && apagado(`civ:${civ}`) ? 'apagado' : precio < VENTA.minimo ? 'poco' : null;
  return { lista, suyos: suyos.length, total: todo.length, precio: motivo ? null : precio, motivo };
}
