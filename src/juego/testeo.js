// Banco de prueba de la economía: las cuentas que dicen si un mercado está sano o a punto de desbalancearse.
// No cambia nada del mercado de verdad (catalogo.js). Lo usan Assets, Testear mercado, y pruebas/economia.mjs.
import { CARITAS, TERRENOS } from './consts.js';
import { COFRE, MINIMO, OBJETOS, PREMIOS, RAREZAS, mercadoDe, probabilidades, sortearCofre } from './catalogo.js';

export const ORDEN = Object.keys(RAREZAS);
export const CLASES = { civ: 'Imperios', mar: 'Mapas', hex: 'Hexágonos', bandidos: 'Amenazas', dado: 'Dados', ficha: 'Fichas', puerto: 'Puertos', retrato: 'Retratos', carita: 'Reacciones' };
export const claseDe = o => (TERRENOS[o.grupo] ? 'hex' : CARITAS[o.grupo] ? 'carita' : o.grupo);

// Por qué cada categoría tiene las rarezas que tiene.
export const REGLAS = {
  civ: 'Un imperio cambia todas tus piezas.', mar: 'Cambia toda la pantalla, con música e historia propias.', hex: 'Según cuánto se mueve y cuánto llama la atención.',
  bandidos: 'Todas tienen animación propia.', dado: 'De color o con números, común. Con un efecto en el 1, raro. Con figura y luz, épico.', ficha: 'Cambian los números de todo el mapa.',
  puerto: 'Tienen animación propia y los ven todos, pero solo se usan con su imperio.',
  retrato: 'Son un dibujo quieto: hasta raro.', carita: 'Se mandan seguido y son chiquitas.',
};
export const HOY = { rarezas: {}, chances: { ...COFRE.chances } };

// Márgenes sanos: [mal por debajo, bien desde, bien hasta, mal por encima]. Son un criterio nuestro, no una ley.
const PARTE = { comun: [30, 40, 55, 65], raro: [15, 20, 32, 38], epico: [8, 12, 20, 25], legendario: [3, 5, 10, 13] };
const nivel = (x, [a, b, c, d]) => (x < a || x > d ? 'mal' : x < b || x > c ? 'justo' : 'bien');
const suma = l => l.reduce((a, b) => a + b, 0), mediana = l => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
const n2 = x => x.toLocaleString('es-AR', { maximumFractionDigits: 2 });
const n1 = x => x.toLocaleString('es-AR', { maximumFractionDigits: 1 });

// Azar repetible: el mismo mercado da siempre las mismas cuentas.
const dado = semilla => () => { semilla = (semilla + 0x6D2B79F5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Una persona que abre los cofres gratis (los del alta y uno por semana), suma polvo jugando y crea lo más barato que le falta. Devuelve los días hasta tener media colección y toda.
function jugador(m, porDia, azar) {
  const precios = [...m.objetos].sort((a, b) => a.precio - b.precio), mio = new Set(), total = precios.length;
  let dias = 0, racha = 0, polvo = 0, media = 0, i = 0;
  while (mio.size < total && dias < 9000) {
    dias++; polvo += porDia;
    for (let k = dias === 1 ? COFRE.alta : dias % COFRE.cada === 1 ? 1 : 0; k > 0; k--) {
      const s = sortearCofre(racha, azar, undefined, m); racha = s.some(o => o.rareza === 'legendario') ? 0 : racha + 1;
      for (const o of s) if (mio.has(o.id)) polvo += RAREZAS[o.rareza].repetido; else mio.add(o.id);
    }
    for (; i < total; i++) { const o = precios[i]; if (mio.has(o.id)) continue; if (polvo < o.precio) break; polvo -= o.precio; mio.add(o.id); }
    if (!media && mio.size >= total / 2) media = dias;
  }
  return { media, dias };
}
export const POR_PARTIDA = Math.round(PREMIOS.sala.ganar * 0.3 + PREMIOS.sala.terminar * 0.7 + PREMIOS.sala.logro * 0.8);

const guardado = new Map();
export function analizar(cfg) {
  const clave = JSON.stringify([Object.entries(cfg.rarezas).sort(), cfg.chances]);
  if (guardado.has(clave)) return guardado.get(clave);
  const m = mercadoDe(cfg), total = m.objetos.length, cuantos = Object.fromEntries(ORDEN.map(r => [r, m.porRareza[r].length])), parte = Object.fromEntries(ORDEN.map(r => [r, cuantos[r] / total * 100]));
  const tabla = Object.fromEntries(Object.keys(CLASES).map(k => [k, Object.fromEntries(ORDEN.map(r => [r, m.porRareza[r].filter(o => claseDe(o) === k).length]))]));
  const luces = [], luz = (estado, titulo, dato, texto) => luces.push({ estado, titulo, dato, texto }), a = { m, total, cuantos, parte, tabla, luces, p: null };
  // Cuánto falta, en objetos, para salirse del margen sano.
  for (const r of ORDEN) {
    const [, b, c] = PARTE[r], n = cuantos[r], estado = nivel(parte[r], PARTE[r]), quien = RAREZAS[r].plural;
    let mas = 0, menos = 0;
    while (mas < 200 && (n + mas + 1) / (total + mas + 1) * 100 <= c) mas++;
    while (menos < n && (n - menos - 1) / total * 100 >= b) menos++;
    const sobran = parte[r] > c, texto = estado === 'bien' ? `Sano entre ${b} y ${c} %. Podés sumar ${mas} más, o pasar ${menos} a otra rareza, antes de quedar justo.`
      : sobran ? { comun: 'Sobran: casi todo lo que sale es relleno y cada común en particular tarda en aparecer.', raro: 'Sobran: si casi todo es raro, raro deja de decir algo.', epico: 'Sobran: dejan de sentirse especiales.', legendario: 'Sobran: el que uno quiere no llega nunca, y dejan de ser especiales.' }[r] + ` Lo sano es hasta ${c} %.`
        : { comun: 'Faltan: se repiten enseguida y los cofres aburren.', raro: 'Faltan: se repiten enseguida y regalan polvo.', epico: 'Faltan: se terminan rápido y no hay escalón antes del legendario.', legendario: 'Faltan: se completan y ya no queda qué perseguir.' }[r] + ` Lo sano es desde ${b} %.`;
    luz(estado, `Cantidad de ${quien}`, `${n1(parte[r])} %`, texto);
  }
  const corta = ORDEN.find(r => cuantos[r] < MINIMO || !(cfg.chances[r] > 0));
  if (corta) {
    luz('mal', 'El cofre no se puede armar', RAREZAS[corta].nombre, `Hacen falta por lo menos ${MINIMO} objetos ${RAREZAS[corta].plural} y una chance mayor que cero.`);
  } else {
    const p = a.p = probabilidades(undefined, m), azar = dado(7);
    // Escalones: a igual tipo de objeto, cuánto más seguido sale uno que otro de la rareza siguiente.
    const base = r => suma(m.porRareza[r].map(o => p[o.id])) / suma(m.porRareza[r].map(o => o.peso)), pasos = ORDEN.slice(1).map((r, i) => [ORDEN[i], r, base(ORDEN[i]) / base(r)]), peor = pasos.reduce((x, y) => (y[2] < x[2] ? y : x));
    a.pasos = pasos;
    luz(peor[2] < 1 ? 'mal' : peor[2] < 1.15 ? 'justo' : 'bien', 'Orden de las rarezas', `${n2(peor[2])} veces`, peor[2] < 1 ? `Un ${RAREZAS[peor[1]].nombre.toLowerCase()} sale más seguido que un ${RAREZAS[peor[0]].nombre.toLowerCase()} del mismo tipo. Bajá su chance en el cofre o sumale objetos.` : `El escalón más chico: un ${RAREZAS[peor[0]].nombre.toLowerCase()} sale ${n2(peor[2])} veces lo que un ${RAREZAS[peor[1]].nombre.toLowerCase()} del mismo tipo.`);
    let racha = 0, con = 0; const C = 20000;
    for (let i = 0; i < C; i++) { const hay = sortearCofre(racha, azar, undefined, m).some(o => o.rareza === 'legendario'); racha = hay ? 0 : racha + 1; con += hay; }
    a.cadaLeg = C / con;
    luz(nivel(a.cadaLeg, [4, 6, 11, 14]), 'Cada cuánto cae un legendario', `1 de cada ${n1(a.cadaLeg)} cofres`, a.cadaLeg > 11 ? 'Tarda demasiado: casi siempre llega por el asegurado.' : a.cadaLeg < 6 ? 'Cae muy seguido para ser legendario.' : `Con un cofre por semana, uno cada ${Math.round(a.cadaLeg)} semanas. A los ${COFRE.tope} cofres sin uno, sale seguro.`);
    a.vuelta = suma(m.objetos.map(o => p[o.id] * RAREZAS[o.rareza].repetido));
    const caro = Math.min(...m.porRareza.legendario.map(o => o.precio)), junta = caro / a.vuelta;
    luz(nivel(junta, [5, 7, 25, 40]), 'Polvo de los repetidos', `${Math.round(a.vuelta).toLocaleString('es-AR')} por cofre`, `Con todo repetido, hacen falta ${n1(junta)} cofres para crear el legendario más barato (${caro.toLocaleString('es-AR')}).`);
    const clases = Object.keys(CLASES).map(k => [k, suma(m.objetos.filter(o => claseDe(o) === k).map(o => p[o.id])) / COFRE.objetos * 100]).sort((x, y) => y[1] - x[1]);
    a.clases = clases;
    luz(nivel(clases[0][1], [0, 0, 33, 42]), 'Variedad en los cofres', `${CLASES[clases[0][0]]}: ${n1(clases[0][1])} %`, 'Es la categoría que más sale. Pasando el 33 %, los cofres se sienten todos iguales.');
    const tanda = polvo => { const l = Array.from({ length: 80 }, () => jugador(m, polvo, azar)); return { media: mediana(l.map(x => x.media)), dias: mediana(l.map(x => x.dias)) }; };
    a.solo = tanda(0); a.activo = tanda(POR_PARTIDA * 2);
    luz(nivel(a.activo.dias, [120, 180, 730, 1095]), 'Cuánto dura la colección', `${a.activo.dias} días`, `Con el cofre semanal y 2 partidas con amigos por día. La mitad se junta en ${a.activo.media} días. Solo con el cofre: ${a.solo.media} días la mitad y ${a.solo.dias} toda.`);
  }
  guardado.set(clave, a);
  return a;
}
