// Datos fijos del juego: recursos, terrenos, civilizaciones, cartas y costos.

export const RES = ['madera', 'arcilla', 'grano', 'carne', 'piedra'];

export const RES_INFO = {
  madera: { nombre: 'Madera', color: '#4f9a45' },
  arcilla: { nombre: 'Arcilla', color: '#c9603a' },
  grano: { nombre: 'Trigo', color: '#e8c648' },
  carne: { nombre: 'Carne', color: '#e58a9a' },
  piedra: { nombre: 'Mineral', color: '#9aa3ad' },
};

export const TERRENOS = {
  bosque: { nombre: 'Bosque', res: 'madera', color: 0x3c7a36 },
  barrial: { nombre: 'Barranca', res: 'arcilla', color: 0xb7603d },
  campos: { nombre: 'Campos', res: 'grano', color: 0xd9bf4a },
  pradera: { nombre: 'Pradera', res: 'carne', color: 0x86c25a },
  montana: { nombre: 'Montaña', res: 'piedra', color: 0x8b9299 },
  desierto: { nombre: 'Desierto', res: null, color: 0xe3cf95 },
};

// nombre es el corto, el que entra en las fichas; titulo, el completo. Son imperios inventados: la clave es solo interna.
export const CIVS = {
  egipto: { nombre: 'Anukar', titulo: 'Reino Solar de Anukar', color: '#e0b040' },
  roma: { nombre: 'Valtoria', titulo: 'República de Valtoria', color: '#c8362e' },
  china: { nombre: 'Shenru', titulo: 'Trono de Jade de Shenru', color: '#1e9e7a' },
  maya: { nombre: 'Ixara', titulo: 'Reino de Ixara', color: '#2d7dd2' },
  india: { nombre: 'Indrala', titulo: 'Loto de Indrala', color: '#b0409a' },
  // Imperios de fantasía: como los demás, cambian solo el aspecto.
  orcos: { nombre: 'Brugash', titulo: 'Clanes de Brugash', color: '#e2772a' },
  muertos: { nombre: 'Nekraal', titulo: 'Necrópolis de Nekraal', color: '#e6e2d6' },
  elfos: { nombre: 'Thalendir', titulo: 'Guardianes de Thalendir', color: '#4fc3e8' },
};

// Imperios reservados: no se pueden elegir (ni les tocan a los bots) hasta habilitarlos.
export const CIVS_RESERVADAS = ['orcos', 'muertos', 'elfos'];

// Tesoros que pueden salir de un cofre (25 en total): n es cuántas hay de cada una.
export const CARTAS = {
  explorador: { nombre: 'Caballero', n: 14, texto: 'Mové la amenaza a otra casilla y saqueá a un rival.' },
  monumento: { nombre: 'Reliquia', n: 5, texto: 'Vale 1 punto. Es secreta y cuenta sola: no hace falta usarla.' },
  carreteras: { nombre: 'Carreteras', n: 2, texto: 'Colocá 2 caminos sin costo, en el momento.' },
  invento: { nombre: 'Invento', n: 2, texto: 'Tomá de la reserva 2 materias primas a tu elección.' },
  monopolio: { nombre: 'Monopolio', n: 2, texto: 'Elegí un material: cada rival te entrega todos los que tenga en la mano.' },
};
export const CAMINOS_CARRETERAS = 2;
export const RECURSOS_INVENTO = 2;
// Caritas que se pueden mandar a la mesa desde "Avisar". Las básicas son de todos; las de cada imperio, objetos del catálogo. El dibujo está en ui.js.
export const CARITAS = { enojo: 'Enojado', risa: 'Muerto de risa', triste: 'Triste', confundido: 'Confundido', cansado: 'Cansado', pide: 'Pidiendo', sonrie: 'Sonriendo', guino: 'Guiñando' };

// Colores de jugador: se eligen aparte del imperio. Los cinco primeros son los de siempre de cada imperio.
export const COLORES = {
  dorado: { nombre: 'Dorado', color: '#e0b040' },
  rojo: { nombre: 'Rojo', color: '#c8362e' },
  verde: { nombre: 'Verde', color: '#1e9e7a' },
  azul: { nombre: 'Azul', color: '#2d7dd2' },
  violeta: { nombre: 'Violeta', color: '#b0409a' },
  naranja: { nombre: 'Naranja', color: '#e2772a' },
  celeste: { nombre: 'Celeste', color: '#4fc3e8' },
  blanco: { nombre: 'Blanco', color: '#e6e2d6' },
  negro: { nombre: 'Negro', color: '#4a4652' },
};
export const COLOR_DE_CIV = { egipto: 'dorado', roma: 'rojo', china: 'verde', maya: 'azul', india: 'violeta', orcos: 'naranja', muertos: 'blanco', elfos: 'celeste' };
// Color de un jugador de la partida (las partidas viejas no lo traen: vale el de su imperio).
export const colorDe = p => (p && COLORES[p.color] ? COLORES[p.color].color : CIVS[p.civ].color);

export const LIMITES ={ camino: 15, aldea: 5, ciudad: 4 };
export const PUNTOS_NIVEL = [0, 1, 2];
export const PRODUCE_NIVEL = [0, 1, 2];
export const META = 10;
export const RUTA_MIN = 5;
export const EJERCITO_MIN = 3;
// Mayor Puerto: puntos en puertos (pueblo 1, ciudad 2, por cada puerto distinto que ocupa el jugador).
export const PUERTO_MIN = 3;
// Opciones que se eligen antes de empezar: de a cuántos se juega (personas y bots), a cuántos puntos se juega, segundos por turno y qué logros valen.
export const LOGROS = ['ruta', 'ejercito', 'puerto'];
export const MESAS = [3, 4];
export const META_MIN = 8, META_MAX = 12;
export const SEGUNDOS = [45, 60, 90, 120, 180];
export const LOGROS_MIN = 2;
export function opcionesDe(op) {
  const o = op || {};
  const meta = Math.round(Number(o.meta));
  const logros = LOGROS.filter(k => Array.isArray(o.logros) && o.logros.includes(k));
  return {
    jugadores: MESAS.includes(Number(o.jugadores)) ? Number(o.jugadores) : 4,
    meta: meta >= META_MIN && meta <= META_MAX ? meta : META,
    segundos: SEGUNDOS.includes(Number(o.segundos)) ? Number(o.segundos) : 90,
    logros: logros.length >= LOGROS_MIN ? logros : [...LOGROS],
  };
}
// Skins personales: { hex: { terreno: variante }, dado, bandidos, mar, ficha, una por carita, retrato }. Acá solo se controla la forma; el catálogo
// está en vista/skins.js. Devuelve null si está todo original.
export const SUELTOS = ['dado', 'bandidos', 'mar', 'ficha', ...Object.keys(CARITAS), 'retrato'];
export function skinsDe(s) {
  const id = v => (typeof v === 'string' && /^[a-z0-9]{1,20}$/.test(v) ? v : null);
  const o = s && typeof s === 'object' ? s : {}, h = o.hex && typeof o.hex === 'object' ? o.hex : {}, hex = {};
  for (const t of Object.keys(TERRENOS)) if (id(h[t])) hex[t] = h[t];
  // Antes las tres caritas de un imperio eran un solo objeto: lo que quedó guardado así vale para las tres.
  const suelto = Object.fromEntries(SUELTOS.map(k => [k, id(['enojo', 'risa', 'triste'].includes(k) && !(k in o) ? o.caritas : o[k])]));
  return Object.keys(hex).length || Object.values(suelto).some(Boolean) ? { hex, ...suelto } : null;
}
// Con un 7, quien tenga más recursos que esto descarta la mitad.
export const LIMITE_MANO = 7;
export const TASA_BANCO = 4;
export const TASA_GENERAL = 3;
export const TASA_PUERTO = 2;
export const N_PUERTOS = 8;

const COSTOS = {
  camino: { madera: 1, arcilla: 1 },
  aldea: { madera: 1, arcilla: 1, grano: 1, carne: 1 },
  ciudad: { grano: 2, piedra: 3 },
  carta: { grano: 1, carne: 1, piedra: 1 },
};

// Todas las civilizaciones pagan lo mismo: ninguna tiene habilidades propias.
export function costoDe(civ, tipo) {
  return { ...COSTOS[tipo] };
}
