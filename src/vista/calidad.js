// Calidad del dibujo. En automática se mide la fluidez y, si el equipo no llega, se baja de a un escalón: menos nitidez y
// sombras que se renuevan menos seguido. Lo que se ve en el mapa es siempre lo mismo.

// nitidez: tope de puntos por píxel. sombra: cada cuántos cuadros se renuevan las sombras.
const NIVELES = [{ nitidez: 2, sombra: 1 }, { nitidez: 1.3, sombra: 3 }, { nitidez: 0.8, sombra: 6 }];
export const MODOS = [['auto', 'Automática', 'Se ajusta sola a tu equipo'], ['alta', 'Alta', 'La mejor imagen, siempre'], ['liviana', 'Liviana', 'Lo más fluido, con menos nitidez']];
const CLAVE = 'imperios-calidad', MINIMO = 42, VENTANA = 2500;

let modo = 'auto', nivel = 0;
try { const g = localStorage.getItem(CLAVE); if (MODOS.some(([k]) => k === g)) modo = g; nivel = Math.min(2, Math.max(0, +sessionStorage.getItem(CLAVE) || 0)); } catch { /* sin almacenamiento */ }
const oyen = new Set();
let antes = 0, desde = 0, n = 0, tiempo = 0, flojas = 0, previa = 0, fijo = false;
const reiniciar = () => { antes = desde = n = tiempo = flojas = 0; };

const cual = () => (modo === 'auto' ? nivel : modo === 'alta' ? 0 : 2);
function cambiar(v) { nivel = v; try { sessionStorage.setItem(CLAVE, v); } catch { /* sin almacenamiento */ } reiniciar(); for (const f of oyen) f(); }

export const calidad = {
  get modo() { return modo; },
  get nivel() { return cual(); },
  elegir(v) {
    modo = v; nivel = 0; previa = 0; fijo = false;
    try { localStorage.setItem(CLAVE, v); } catch { /* sin almacenamiento */ }
    cambiar(0);
  },
  // Deja un dibujante a tono con la calidad y lo mantiene así. tope: nitidez máxima de esa pantalla. Devuelve cómo dejar de hacerlo.
  seguir(r, tope = 2) {
    const poner = () => r.setPixelRatio(Math.min(devicePixelRatio, tope, NIVELES[cual()].nitidez));
    r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; oyen.add(poner); poner();
    return () => oyen.delete(poner);
  },
  // Antes de dibujar cada cuadro: decide si toca renovar las sombras.
  sombras(r) { r.cuantos = (r.cuantos || 0) + 1; if (r.cuantos % NIVELES[cual()].sombra === 0) r.shadowMap.needsUpdate = true; },
  // Un cuadro de pantalla. Los tirones largos (cargar algo, volver a la pestaña) no cuentan.
  medir(ms) {
    const d = ms - antes; antes = ms;
    if (modo !== 'auto' || fijo || d > 250 || d <= 0) return;
    n++; tiempo += d;
    if (tiempo < VENTANA) return;
    const cps = n * 1000 / tiempo; n = tiempo = 0;
    if (previa) {
      // Si bajar no cambió nada, el límite es otro (por ejemplo, el ahorro de energía): se vuelve a la imagen de antes.
      const sirvio = cps > previa * 1.1; previa = 0;
      if (!sirvio) { fijo = true; return cambiar(nivel - 1); }
    }
    flojas = cps < MINIMO ? flojas + 1 : 0;
    if (flojas >= 2 && nivel < 2) { previa = cps; cambiar(nivel + 1); }
  },
};
