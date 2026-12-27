// Una foto de la isla de un jugador, con su mapa, sus piezas y su pueblo, para mostrarla en su perfil.
// Se arma una sola vez con la misma escena de "Tu isla", fuera de la pantalla, y se suelta enseguida. De a una por vez.
import { crearMesa } from './mesa3d.js';

const ANCHO = 720, ALTO = 405, hechas = new Map(), pausa = ms => new Promise(f => setTimeout(f, ms));
let fila = Promise.resolve();

async function sacar(skins, civ, tinte) {
  const l = document.createElement('canvas');
  l.style.cssText = `position: fixed; left: -4000px; top: 0; width: ${ANCHO}px; height: ${ALTO}px; pointer-events: none`; l.setAttribute('aria-hidden', 'true');
  document.body.append(l);
  const mesa = crearMesa(l, () => { const b = l.getBoundingClientRect(); return { left: b.left + 10, top: b.top + 6, width: ANCHO - 20, height: ALTO - 12 }; });
  try {
    mesa.poner(skins, [{ civ, tinte, yo: true }]);
    for (let i = 0; i < 80; i++) {
      await pausa(150);
      if (!mesa.foto()) continue;
      // Un momento más: así termina de cargar lo que llega después, como las letras de las fichas.
      await pausa(450);
      const f = mesa.foto(); if (!f) continue;
      const b = await new Promise(ok => f.toBlob(ok, 'image/webp', 0.86));
      return b ? URL.createObjectURL(b) : null;
    }
    return null;
  } finally { mesa.soltar(); l.remove(); }
}
export function postal(clave, skins, civ, tinte) {
  if (!hechas.has(clave)) { const p = fila.then(() => sacar(skins, civ, tinte)); fila = p.catch(() => {}); hechas.set(clave, p); p.then(u => { if (!u) hechas.delete(clave); }, () => hechas.delete(clave)); }
  return hechas.get(clave);
}
