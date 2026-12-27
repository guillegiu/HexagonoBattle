// Revisa la economía del polvo de hextorium: que abrir cofres no dé ganancia, cuánto cuesta completar todo y qué tan seguido sale cada cosa.
// Uso: node pruebas/economia.mjs

import { OBJETOS, SOLO_ADMIN, COFRE, RAREZAS, PREMIOS, sortearCofre, probabilidades, puedeApagar, mercadoDe, tienePuerto } from '../src/juego/catalogo.js';
import { HOY, ORDEN, analizar } from '../src/juego/testeo.js';

const N = 3000, total = Object.keys(OBJETOS).length, suma = l => l.reduce((a, b) => a + b, 0);
const mediana = l => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
let falla = 0;
const revisar = (ok, texto) => { console.log(`${ok ? 'bien ' : 'MAL  '} ${texto}`); if (!ok) falla++; };

const cuenta = Object.fromEntries(Object.keys(RAREZAS).map(r => [r, 0])), grupos = {};
let peorRacha = 0, vuelta = 0, racha = 0;
for (let i = 0; i < 200000; i++) {
  const salen = sortearCofre(racha, Math.random);
  if (new Set(salen).size !== COFRE.objetos) falla++;
  racha = salen.some(o => o.rareza === 'legendario') ? 0 : racha + 1;
  peorRacha = Math.max(peorRacha, racha);
  for (const o of salen) { cuenta[o.rareza]++; grupos[o.grupo] = (grupos[o.grupo] || 0) + 1; vuelta += RAREZAS[o.rareza].repetido; }
}
const cofres = 200000;
vuelta /= cofres;
console.log(`${total} objetos. Comprarlos uno por uno cuesta ${suma(Object.values(OBJETOS).map(o => o.precio))} de polvo.`);
for (const r in cuenta) console.log(`  ${r}: uno cada ${(cofres / cuenta[r]).toFixed(1)} cofres`);
for (const g of ['civ', 'mar', 'bandidos', 'dado', 'ficha', 'puerto', 'enojo', 'risa', 'triste', 'confundido', 'cansado', 'pide', 'sonrie', 'guino', 'retrato']) console.log(`  ${g}: uno cada ${(cofres / grupos[g]).toFixed(1)} cofres`);
const porSala = PREMIOS.sala.ganar * 0.3 + PREMIOS.sala.terminar * 0.7 + PREMIOS.sala.logro * 0.8;
revisar(vuelta < 1125, `con todo repetido un cofre deja ${Math.round(vuelta)} de polvo, como ${(vuelta / porSala).toFixed(1)} partidas con amigos`);
revisar(peorRacha <= COFRE.tope, `nunca pasan más de ${peorRacha} cofres sin legendario`);
revisar(Object.keys(SOLO_ADMIN).every(id => !OBJETOS[id]), 'lo exclusivo del administrador no sale en cofres');
revisar(Object.values(OBJETOS).every(o => o.precio > RAREZAS[o.rareza].repetido * 3), 'lo que devuelve un repetido queda lejos del precio');

// La probabilidad que muestra Control de mercado, contra cofres sorteados de verdad, con todo prendido y con cosas apagadas.
for (const no of [new Set(), new Set(['mar:lava', 'civ:orcos', 'dado:lava', 'retrato:oveja', 'ficha:roma', 'bandidos:lobos'])]) {
  const p = probabilidades(no), veces = {}, C = 400000;
  for (let i = 0; i < C; i++) for (const o of sortearCofre(0, Math.random, no)) veces[o.id] = (veces[o.id] || 0) + 1;
  const peor = Math.max(...Object.keys(OBJETOS).map(id => Math.abs((veces[id] || 0) / C - p[id]) / Math.max(1e-9, Math.sqrt(Math.max(p[id], 1e-6) / C))));
  revisar(peor < 5 && Math.abs(suma(Object.values(p)) - COFRE.objetos) < 1e-9 && [...no].every(id => !veces[id]), `la probabilidad que se muestra es la real con ${no.size} apagados (${peor.toFixed(1)} desvíos el peor)`);
}
// El mercado de prueba de Assets: mismas cuentas, con otras rarezas y otras chances, sin tocar el de verdad.
{
  const OTRO = { rarezas: { 'mar:lava': 'epico', 'dado:rojo': 'raro', 'retrato:abeja': 'legendario', 'dado:lava': 'comun' }, chances: { comun: 55, raro: 30, epico: 11.5, legendario: 3.5 } };
  const m = mercadoDe(OTRO), p = probabilidades(undefined, m), veces = {}, C = 400000, antes = JSON.stringify(OBJETOS);
  for (let i = 0; i < C; i++) for (const o of sortearCofre(0, Math.random, undefined, m)) veces[o.id] = (veces[o.id] || 0) + 1;
  const peor = Math.max(...m.objetos.map(o => Math.abs((veces[o.id] || 0) / C - p[o.id]) / Math.sqrt(p[o.id] / C)));
  revisar(peor < 5 && Math.abs(suma(Object.values(p)) - COFRE.objetos) < 1e-9, `las probabilidades de un mercado de prueba son las reales (${peor.toFixed(1)} desvíos el peor)`);
  analizar(OTRO); revisar(JSON.stringify(OBJETOS) === antes, 'probar otro mercado no cambia el de verdad');
}
// El de verdad, con las mismas luces que muestra Assets.
revisar(Math.abs(suma(Object.values(COFRE.chances)) - 100) < 1e-9, 'las chances del cofre suman 100 %');
{ const a = analizar(HOY); for (const l of a.luces.filter(x => x.estado !== 'bien')) console.log(`  ${l.estado}: ${l.titulo}, ${l.dato}`); revisar(a.luces.every(l => l.estado !== 'mal'), `el mercado está sano: ${ORDEN.map(r => `${a.cuantos[r]} ${RAREZAS[r].plural}`).join(', ')}`); }
revisar(puedeApagar('mar:lava', new Set()), 'se puede apagar mientras queden de sobra');

// Una persona que abre los del alta y el de cada semana, sin jugar nunca, y gasta el polvo de los repetidos en lo más barato que le falta.
const mitad = [], todo = [], precios = Object.values(OBJETOS).sort((a, b) => a.precio - b.precio);
for (let k = 0; k < N; k++) {
  const mio = new Set(); let abiertos = 0, r = 0, m = 0, polvo = 0; const semana = () => Math.max(0, abiertos - COFRE.alta);
  while (mio.size < total) {
    abiertos++;
    const s = sortearCofre(r, Math.random); r = s.some(o => o.rareza === 'legendario') ? 0 : r + 1;
    for (const o of s) if (mio.has(o.id)) polvo += RAREZAS[o.rareza].repetido; else mio.add(o.id);
    for (const o of precios) if (!mio.has(o.id)) { if (polvo < o.precio) break; polvo -= o.precio; mio.add(o.id); }
    if (!m && mio.size >= total / 2) m = semana() || 1;
  }
  mitad.push(m); todo.push(semana());
}
{
  const con = id => x => x === id, nada = () => false, uno = tienePuerto('egipto', con('puerto:egipto')) && !tienePuerto('roma', con('puerto:egipto')) && !tienePuerto('egipto', nada);
  const vienen = ['orcos', 'muertos', 'elfos'].every(c => tienePuerto(c, nada) && !OBJETOS[`puerto:${c}`]);
  console.log(`${uno && vienen ? 'bien' : 'MAL'}  cada puerto vale solo con su imperio, y los de los legendarios vienen incluidos`);
  if (!uno || !vienen) falla = true;
}
console.log(`Solo con los cofres gratis: media colección en ${mediana(mitad)} semanas, toda en ${mediana(todo)}.`);
console.log(`Una partida con amigos deja unos ${Math.round(porSala)}; un imperio, ${Math.round(18000 / porSala)} partidas.`);
console.log(falla ? 'CON FALLAS' : 'OK');
process.exit(falla ? 1 : 0);
