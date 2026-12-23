// Tamaños de pueblos y ciudades para comparar en Assets. Cada uno: [ancho, alto] por nivel (1 pueblo, 2 ciudad).
// La partida usa los de ESCALA (despejar.js): 1.55 los pueblos y 1.495 las ciudades. Antes era 1.15 en todo.
export const TALLAS = {
  actual: { nombre: 'Antes', nota: 'Como eran antes en la partida.', 1: [1.15, 1.15], 2: [1.15, 1.15] },
  a: { nombre: 'A. Un poco más grandes', corto: 'A. Más grandes', nota: 'Un 20 % más en todo.', 1: [1.38, 1.38], 2: [1.38, 1.38] },
  b: { nombre: 'B. Bien grandes', corto: 'B. Bien grandes', nota: 'Pueblos un 35 % más y ciudades un 40 % más.', 1: [1.55, 1.55], 2: [1.61, 1.61] },
  c: { nombre: 'C. Más altas', corto: 'C. Más altas', nota: 'Casi el mismo piso, apenas un 10 % más, pero un 45 % más de altura.', 1: [1.27, 1.67], 2: [1.27, 1.67] },
};
export const tallar = (obj, talla, nivel) => { const [a, h] = TALLAS[talla][nivel]; obj.scale.set(a, h, a); };
