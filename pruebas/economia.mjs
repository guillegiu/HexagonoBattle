// Revisa la economía del polvo de hexarium: que abrir cofres no dé ganancia, cuánto cuesta completar todo y qué tan seguido sale cada cosa.
// Uso: node pruebas/economia.mjs

import { OBJETOS, COFRE, RAREZAS, PREMIOS, sortearCofre } from '../src/juego/catalogo.js';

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
for (const g of ['civ', 'mar', 'bandidos', 'dado', 'ficha', 'caritas', 'retrato']) console.log(`  ${g}: uno cada ${(cofres / grupos[g]).toFixed(1)} cofres`);
revisar(vuelta < COFRE.precio * 0.75, `con todo repetido un cofre devuelve ${Math.round(vuelta)} de ${COFRE.precio}`);
revisar(peorRacha <= COFRE.tope, `nunca pasan más de ${peorRacha} cofres sin legendario`);
revisar(Object.values(OBJETOS).every(o => o.precio > RAREZAS[o.rareza].repetido * 3), 'lo que devuelve un repetido queda lejos del precio');

// Una persona que abre cofres hasta tener la mitad y hasta tener todo, usando también lo que devuelven los repetidos.
const mitad = [], todo = [];
for (let k = 0; k < N; k++) {
  const mio = new Set(); let gasto = 0, r = 0, m = 0;
  while (mio.size < total) {
    gasto += COFRE.precio;
    const s = sortearCofre(r, Math.random); r = s.some(o => o.rareza === 'legendario') ? 0 : r + 1;
    for (const o of s) if (mio.has(o.id)) gasto -= RAREZAS[o.rareza].repetido; else mio.add(o.id);
    if (!m && mio.size >= total / 2) m = gasto;
  }
  mitad.push(m); todo.push(gasto);
}
const porSala = PREMIOS.sala.ganar * 0.3 + PREMIOS.sala.terminar * 0.7 + PREMIOS.sala.logro * 0.8;
console.log(`Media colección con cofres: ${mediana(mitad)} de polvo. Toda: ${mediana(todo)}.`);
console.log(`Una partida con amigos deja unos ${Math.round(porSala)}: un cofre cada ${(COFRE.precio / porSala).toFixed(1)} partidas; un imperio, ${Math.round(18000 / porSala)}.`);
console.log(falla ? 'CON FALLAS' : 'OK');
process.exit(falla ? 1 : 0);
