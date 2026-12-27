// Catálogo de la tienda y economía del polvo de hextorium. Lo usan el navegador y el servidor: acá no hay nada de dibujo.
// Cada objeto se llama grupo:variante ("mar:lava", "bosque:cerezos", "civ:orcos"). Lo que no figura acá es de todos.

import { CARITAS, CIVS, CIVS_RESERVADAS, SUELTOS, TERRENOS } from './consts.js';

export const RAREZAS = {
  comun: { nombre: 'Común', plural: 'comunes', color: '#c9c2b2', repetido: 60 },
  raro: { nombre: 'Raro', plural: 'raros', color: '#5fb4f0', repetido: 150 },
  epico: { nombre: 'Épico', plural: 'épicos', color: '#c78bf2', repetido: 450 },
  legendario: { nombre: 'Legendario', plural: 'legendarios', color: '#ffb52e', repetido: 1800 },
};

// Precio directo según qué es y qué tan raro es. Los imperios y los mapas son lo más caro.
const PRECIOS = {
  retrato: { comun: 400, raro: 900, epico: 2000, legendario: 6000 },
  carita: { comun: 200, raro: 500, epico: 1500, legendario: 5500 },
  ficha: { comun: 500, raro: 1000, epico: 2200, legendario: 6000 },
  hex: { comun: 600, raro: 1200, epico: 2500, legendario: 6000 },
  dado: { comun: 500, raro: 1500, epico: 3000, legendario: 7000 },
  bandidos: { comun: 800, raro: 1600, epico: 3200, legendario: 7500 },
  puerto: { comun: 700, raro: 1400, epico: 2800, legendario: 6500 },
  mar: { comun: 2000, raro: 4500, epico: 8000, legendario: 14000 },
  civ: { comun: 3000, raro: 6000, epico: 11000, legendario: 18000 },
};
// Dentro de una misma rareza, cuánto más o menos sale cada grupo.
const PESO = { retrato: 0.6, carita: 0.5, ficha: 1.5, mar: 0.5, civ: 0.4 };

// Los dados grabados (la versión tranquila de los especiales) y los que llevan números no tienen figura ni partículas: por eso salen menos.
const GRABADOS = 'egipto roma china maya india orcos muertos elfos halloween cerezo lava hielo'.split(' ').map(x => x + 'grabado');
const NUMERADOS = 'romano romanooro romanoazul pizarra pincel barras figuras'.split(' ');
const SENCILLOS = new Set([...GRABADOS, ...NUMERADOS]), PRECIO_SENCILLO = 900;

// La rareza sale de lo que hace el objeto: cuánto cambia la partida y cuánto se mueve. No hace falta que una categoría tenga las cuatro.
// Al agregar cosas conviene mirar Assets, Testear mercado: avisa cuándo sobra o falta de una rareza.
const GRUPO = {
  bosque: { comun: 'otono nevado', raro: 'cerezos halloween' },
  barrial: { comun: 'alfareria pantano', raro: 'canon', epico: 'volcanico' },
  campos: { comun: 'maiz girasoles arrozal', raro: 'bambu calabazar' },
  pradera: { comun: 'corral llamas', raro: 'chanchos', epico: 'unicornios zombis' },
  montana: { raro: 'mina glaciar', epico: 'cristales', legendario: 'volcan' },
  desierto: { comun: 'movedizas', raro: 'oasis', epico: 'ovni gusano', legendario: 'agujero' },
  retrato: {
    comun: 'oveja gallina chancho llama zorro pinguino camello abeja vaquita calabaza molino invento monopolio puebloroma puebloegipto pueblochina pueblomaya puebloindia puebloorcos pueblomuertos puebloelfos obraroma obraegipto obrachina obramaya obraindia obraorcos obramuertos obraelfos guardiaroma guardiaegipto guardiachina guardiamaya guardiaindia goblin lobo gato panda delfin arana zombi',
    raro: 'orco esqueleto elfo gladiador leon tigre jaguar unicornio ballena dragon trol ent anubis parca',
  },
  ficha: { raro: 'roma china maya india elfos orcos muertos oro plata' },
  // Cada carita es un objeto aparte: una por expresión y por imperio.
  ...Object.fromEntries(Object.keys(CARITAS).map(x => [x, { comun: 'egipto roma china maya india orcos muertos elfos' }])),
  // Dados: de color o con números, comunes; con un efecto en el 1, raros; con figura, sello y luz, épicos.
  dado: { comun: `rojo azul verde negro violeta naranja celeste rosa numero numerorojo palitos ${NUMERADOS.join(' ')}`, raro: GRABADOS.join(' '), epico: 'egipto roma china maya india orcos muertos elfos halloween cerezo lava hielo' },
  bandidos: { epico: 'goblins incendio aranas lobos toxica tormenta tornado selva helada dragon' },
  // El puerto de cada imperio de siempre: se usa solo con ese imperio, que tienen todos. Los de los imperios reservados vienen con ellos.
  puerto: { epico: 'egipto roma china maya india' },
  mar: { legendario: 'dunas nubes hielo pantano flor neon mesa espacio galaxia tortuga lava abismo' },
  civ: { legendario: CIVS_RESERVADAS.join(' ') },
};

const claseDe = grupo => (TERRENOS[grupo] ? 'hex' : CARITAS[grupo] ? 'carita' : grupo);
const precioDe = (grupo, variante, rareza) => (rareza === 'raro' && grupo === 'dado' && SENCILLOS.has(variante) ? PRECIO_SENCILLO : PRECIOS[claseDe(grupo)][rareza]);

// { 'mar:lava': { id, grupo, variante, rareza, precio, peso } }
export const OBJETOS = {};
for (const [grupo, por] of Object.entries(GRUPO)) for (const [rareza, lista] of Object.entries(por)) for (const variante of lista.split(' ')) {
  const id = `${grupo}:${variante}`;
  OBJETOS[id] = { id, grupo, variante, rareza, precio: precioDe(grupo, variante, rareza), peso: PESO[claseDe(grupo)] || 1 };
}

// Lo que solo tienen los administradores. Queda fuera de OBJETOS a propósito: no sale en cofres, no se crea con polvo ni entra en el mercado.
export const SOLO_ADMIN = Object.fromEntries(['retrato:tortuga'].map(id => { const [grupo, variante] = id.split(':'); return [id, { id, grupo, variante, rareza: 'legendario', precio: 0, exclusivo: true }]; }));

// Cofres: 5 objetos distintos entre sí. El último es raro o mejor. Si pasan TOPE cofres sin un legendario, el siguiente lo trae seguro.
// No se pagan con polvo: al crear la cuenta se reciben alta, después llega uno gratis cada tantos días, y esos se juntan hasta guardados. Comprarlos con dinero todavía no está habilitado.
// Invitar con el link propio. cofres: los que recibe quien invita por cada amigo, hasta tope amigos. llega: los que recibe la persona invitada al crear su cuenta, además de los de bienvenida.
export const INVITA = { cofres: 2, tope: 25, llega: 3 };
export const COFRE = { alta: 3, cada: 7, guardados: 30, objetos: 5, tope: 15, chances: { comun: 72, raro: 18.5, epico: 8, legendario: 1.5 } };
export const BIENVENIDA = 1500;
// Lo que se gana jugando. Contra bots el resultado lo informa el navegador del jugador, por eso rinde menos y tiene un tope por día.
export const PREMIOS = {
  // abandono: lo que pierde quien deja una partida con otras personas y no vuelve antes de que termine.
  sala: { ganar: 250, terminar: 100, logro: 25, dia: 2000, abandono: 100 },
  bots: { ganar: 60, terminar: 25, logro: 5, dia: 300 },
};
export const premioDe = (modo, { gano, abandono, logros }) => (abandono ? 0 : (gano ? PREMIOS[modo].ganar : PREMIOS[modo].terminar) + logros * PREMIOS[modo].logro);

const ORDEN = Object.keys(RAREZAS);
// Un mercado: qué hay de cada rareza y con qué chances sale. Sin nada, el de verdad; con rarezas ({ id: rareza }) o chances, uno para probar (testeo.js).
export function mercadoDe({ rarezas = {}, chances = COFRE.chances } = {}) {
  const objetos = Object.values(OBJETOS).map(o => { const r = rarezas[o.id]; return r && r !== o.rareza ? { ...o, rareza: r, precio: precioDe(o.grupo, o.variante, r) } : o; });
  return { objetos, chances, porRareza: Object.fromEntries(ORDEN.map(r => [r, objetos.filter(o => o.rareza === r)])) };
}
const VIVO = mercadoDe();
const alAzar = (lista, peso, azar) => {
  let n = azar() * lista.reduce((s, x) => s + peso(x), 0);
  return lista.find(x => (n -= peso(x)) < 0) || lista[lista.length - 1];
};
// Un administrador puede apagar objetos desde Assets, Control de mercado: no salen, no se crean y quien ya los tenía no los puede usar.
// De cada rareza quedan prendidos por lo menos los que entran en un cofre: así el sorteo siempre cumple los porcentajes publicados.
export const MINIMO = COFRE.objetos;
const NADA = new Set();
const prendidos = (rareza, apagados, m = VIVO) => m.porRareza[rareza].filter(o => !apagados.has(o.id));
export const puedeApagar = (id, apagados) => apagados.has(id) || prendidos(OBJETOS[id].rareza, apagados).length > MINIMO;
// Sortea un cofre. sinLegendario: cuántos cofres seguidos lleva sin uno. azar() devuelve de 0 a 1.
export function sortearCofre(sinLegendario, azar, apagados = NADA, m = VIVO) {
  const salen = [];
  for (let i = 0; i < COFRE.objetos; i++) {
    const ultimo = i === COFRE.objetos - 1;
    const seguro = ultimo && sinLegendario >= COFRE.tope && !salen.some(o => o.rareza === 'legendario');
    const rareza = seguro ? 'legendario' : alAzar(ultimo ? ORDEN.slice(1) : ORDEN, r => m.chances[r], azar);
    salen.push(alAzar(prendidos(rareza, apagados, m).filter(o => !salen.includes(o)), o => o.peso, azar));
  }
  return salen;
}

// Con qué probabilidad (0 a 1) aparece cada objeto en un cofre cualquiera, sin contar el legendario asegurado. Es la cuenta exacta, no una simulación.
export function probabilidades(apagados = NADA, m = VIVO) {
  const N = COFRE.objetos - 1, C = m.chances, sinComun = 100 - C.comun, r = {};
  for (const rareza of ORDEN) {
    // Los objetos del mismo peso tienen la misma suerte: se cuentan juntos.
    const pesos = new Map(); for (const o of prendidos(rareza, apagados, m)) pesos.set(o.peso, (pesos.get(o.peso) || 0) + 1);
    const P = [...pesos.keys()], hay = P.map(p => pesos.get(p)), p = C[rareza] / 100, ultimo = rareza === 'comun' ? 0 : C[rareza] / sinComun;
    // salidos[k]: cuántos de cada peso se esperan al sacar k objetos de esta rareza.
    const salidos = Array.from({ length: N + 2 }, () => P.map(() => 0));
    const sacar = (quedan, chance, k) => {
      const total = quedan.reduce((s, n, i) => s + n * P[i], 0);
      if (k > N || !total) return;
      quedan.forEach((n, i) => { if (!n) return; const q = chance * n * P[i] / total; for (let j = k + 1; j <= N + 1; j++) salidos[j][i] += q; sacar(quedan.map((x, y) => x - (y === i)), q, k + 1); });
    };
    sacar(hay, 1, 0);
    // Cuántos de esta rareza trae el cofre: los primeros lugares, y el último, que nunca es común.
    const cuantos = Array(N + 2).fill(0); let comb = 1;
    for (let k = 0; k <= N; k++) { const b = comb * p ** k * (1 - p) ** (N - k); cuantos[k] += b * (1 - ultimo); cuantos[k + 1] += b * ultimo; comb = comb * (N - k) / (k + 1); }
    for (const o of m.porRareza[rareza]) { const i = P.indexOf(o.peso); r[o.id] = apagados.has(o.id) ? 0 : cuantos.reduce((s, q, k) => s + q * salidos[k][i], 0) / hay[i]; }
  }
  return r;
}

// ---- Qué puede usar cada cuenta. tiene(id) dice si el objeto es suyo.
export const civLibre = civ => !CIVS_RESERVADAS.includes(civ);
export const puedeCiv = (civ, tiene) => Object.hasOwn(CIVS, civ) && (civLibre(civ) || tiene(`civ:${civ}`));
// Si sus pueblos y ciudades levantan el puerto propio del imperio con el que juega, o les queda el de madera.
export const tienePuerto = (civ, tiene) => !civLibre(civ) || tiene(`puerto:${civ}`);
// Deja en los skins solo lo que es suyo.
export function skinsPropios(s, tiene) {
  if (!s) return null;
  const r = { hex: {} };
  for (const [t, v] of Object.entries(s.hex || {})) if (tiene(`${t}:${v}`)) r.hex[t] = v;
  for (const g of SUELTOS) if (s[g] && tiene(`${g}:${s[g]}`)) r[g] = s[g];
  return r;
}
