// Cómo se acomodan Crear sala, Buscar sala, Personalizar y Tienda en "Tu isla". Se elige en Ajustes, Pantalla, y queda en este dispositivo.
export const FORMAS = [
  ['columna', 'Columna', 'Los cuatro botones, uno debajo del otro.'],
  ['puertas', 'Fila abajo', 'Los cuatro juntos, debajo de la isla.'],
  ['hexagonos', 'Hexágonos', 'Cuatro botones grandes con forma de hexágono.'],
];
const CLAVE = 'imperios-isla', vale = k => FORMAS.some(f => f[0] === k);
let actual = 'columna';
try { const g = localStorage.getItem(CLAVE); if (vale(g)) actual = g; } catch { /* sin almacenamiento */ }
export const forma = { get isla() { return actual; }, elegir(k) { if (!vale(k)) return; actual = k; try { localStorage.setItem(CLAVE, k); } catch { /* sin almacenamiento */ } } };
