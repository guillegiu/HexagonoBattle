// Vista cinemática: esconde los menús y aleja la cámara para apreciar el mapa entero, que gira despacio.
// El mismo botón, o Escape, devuelve la vista adonde estaba. Si hace falta jugar o responder algo, vuelve sola.
import './cinematica.css';

const trazo = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const CAMARA = trazo('M3 7h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM16 11l6-3v9l-6-3'), CERRAR = trazo('M6 6l12 12M18 6L6 18');

export function crearCinematica(raiz, mundo, clic = () => {}) {
  const boton = document.createElement('button');
  let activa = false, turno = '';
  boton.id = 'cinematica'; boton.type = 'button';
  raiz.append(boton);
  const pintar = () => {
    const texto = activa ? 'Volver a la partida (Esc)' : 'Vista cinemática: aleja la cámara y esconde los menús';
    boton.innerHTML = activa ? `${CERRAR}<b>Volver</b>` : CAMARA; boton.title = texto; boton.setAttribute('aria-label', texto); boton.setAttribute('aria-pressed', activa);
    raiz.classList.toggle('cinematica', activa);
  };
  const poner = si => {
    if (si === activa || (si && !mundo.verCinematica())) return;
    activa = si;
    if (!si) mundo.dejarCinematica();
    pintar();
  };
  boton.addEventListener('click', () => { clic(); poner(!activa); });
  addEventListener('keydown', ev => { if (ev.key === 'Escape') poner(false); });
  pintar();
  return {
    salir: () => poner(false),
    // Después de cada cambio de la partida: se sale si se abrió una ventana, si terminó o si empieza el turno propio.
    revisar(e, yo) {
      const ahora = e ? `${e.turno}:${e.actual}` : '', toca = !!e && ahora !== turno && e.actual === yo;
      turno = ahora;
      if (activa && (!e || e.fase === 'fin' || toca || mundo.alElegir || document.querySelector('#capa.visible'))) poner(false);
    },
  };
}
