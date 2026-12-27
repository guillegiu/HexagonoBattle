// Cuántas veces salió cada número en la partida, contra cuántas se esperan con dados justos.
export const NUMEROS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
// De las 36 combinaciones de dos dados, cuántas suman ese número.
export const caminosDe36 = n => 6 - Math.abs(7 - n);
const PRUEBAS = 3000, MINIMO = 12;

export const contar = tiradas => { const c = Object.fromEntries(NUMEROS.map(n => [n, 0])); for (const { a, b } of tiradas) c[a + b]++; return c; };
// Se suma antes de anotar la tirada nueva. Las partidas que ya estaban empezadas arrancan con lo que tenían anotado.
export function anotarSalida(e, suma) { e.salidas = e.salidas || contar(e.tiradas); e.salidas[suma]++; }

const desparejo = (c, total) => NUMEROS.reduce((s, n) => { const x = total * caminosDe36(n) / 36; return s + (c[n] - x) ** 2 / x; }, 0);
// De cada 100 partidas con dados justos y la misma cantidad de tiradas, cuántas salen igual o más desparejas que esta. Se simulan.
let ultima = { clave: '', rareza: 100 };
function rarezaDe(c, total) {
  const clave = NUMEROS.map(n => c[n]).join();
  if (clave === ultima.clave) return ultima.rareza;
  const esta = desparejo(c, total) - 1e-9, dado = () => 1 + Math.floor(Math.random() * 6);
  let peores = 0;
  for (let i = 0; i < PRUEBAS; i++) {
    const p = Object.fromEntries(NUMEROS.map(n => [n, 0]));
    for (let j = 0; j < total; j++) p[dado() + dado()]++;
    if (desparejo(p, total) >= esta) peores++;
  }
  ultima = { clave, rareza: Math.max(0.1, 100 * peores / PRUEBAS) };
  return ultima.rareza;
}

// filas: { n, de36, salio, espera, lado }. lado: 1 si salió bastante más de lo esperable, -1 si bastante menos, 0 si está dentro de lo normal.
// veredicto: 'pocas', 'normal', 'algo' o 'raro'.
export function resumenDados(e) {
  const c = e.salidas || contar(e.tiradas), total = NUMEROS.reduce((s, n) => s + c[n], 0);
  const filas = NUMEROS.map(n => {
    const p = caminosDe36(n) / 36, espera = total * p, desvio = total ? (c[n] - espera) / Math.sqrt(espera * (1 - p)) : 0;
    return { n, de36: caminosDe36(n), salio: c[n], espera, lado: total < MINIMO || Math.abs(desvio) < 2 ? 0 : Math.sign(desvio) };
  });
  if (total < MINIMO) return { total, filas, veredicto: 'pocas', rareza: null, faltan: MINIMO - total };
  const rareza = rarezaDe(c, total);
  return { total, filas, rareza, veredicto: rareza >= 30 ? 'normal' : rareza >= 5 ? 'algo' : 'raro' };
}
