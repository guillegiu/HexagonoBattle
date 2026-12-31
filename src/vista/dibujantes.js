// Los dibujantes 3D de apoyo (tienda, menús, fotos). El navegador permite pocos a la vez, unos 8 en un celular, y al pasarse
// le corta el dibujo a otro, que puede ser el mapa. Acá se anotan, y los que no están en uso se cierran: cada uno se vuelve a crear solo.
const TOPE = matchMedia('(pointer: coarse)').matches ? 4 : 8;
const abiertos = new Map();

export function apagar(r) { r.setAnimationLoop(null); r.dispose(); r.forceContextLoss(); }
export const perdido = r => r.getContext().isContextLost();
function cerrar(nombre) { const d = abiertos.get(nombre); abiertos.delete(nombre); d.soltar(); }
function achicar(hasta, salvo) {
  for (const [nombre, d] of [...abiertos]) { if (abiertos.size <= hasta) return; if (nombre !== salvo && !d.usando()) cerrar(nombre); }
}
// Se llama al crear uno. usando(): si se está viendo o tiene trabajo. soltar(): lo apaga y deja todo listo para volver a crearlo.
export function anotar(nombre, usando, soltar) { achicar(TOPE - 1); abiertos.set(nombre, { usando, soltar }); }
// Cierra todos los que están quietos. salvo: uno que conviene tener listo.
export const aliviar = salvo => achicar(0, salvo);
export const cuantos = () => [...abiertos.keys()];
