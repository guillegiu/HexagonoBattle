// Vista cinemática: esconde los menús y aleja la cámara para apreciar el mapa entero, que gira despacio.
// El mismo botón, o Escape, devuelve la vista adonde estaba. Si hace falta jugar o responder algo, vuelve sola.
// Si pasa un rato sin que nadie toque nada se pone sola, como un salvapantallas, y con un toque se vuelve adonde se estaba.
import './cinematica.css';

const trazo = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const CAMARA = trazo('M3 7h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM16 11l6-3v9l-6-3'), CERRAR = trazo('M6 6l12 12M18 6L6 18');

const QUIETO = 45000; // Cuánto hay que estar sin tocar nada para que arranque sola.

export function crearCinematica(raiz, mundo, clic = () => {}) {
  const boton = document.createElement('button');
  const velo = document.createElement('button');
  let activa = false, sola = false, turno = '', tocado = performance.now();
  velo.id = 'descanso'; velo.type = 'button'; velo.hidden = true; velo.innerHTML = '<span>Tocá para volver a la partida</span>';
  boton.id = 'cinematica'; boton.type = 'button';
  raiz.append(boton, velo);
  const pintar = () => {
    const texto = activa ? 'Volver a la partida (Esc)' : 'Vista cinemática: aleja la cámara y esconde los menús';
    boton.innerHTML = activa ? `${CERRAR}<b>Volver</b>` : CAMARA; boton.title = texto; boton.setAttribute('aria-label', texto); boton.setAttribute('aria-pressed', activa);
    raiz.classList.toggle('cinematica', activa); raiz.classList.toggle('descansa', activa && sola); velo.hidden = !(activa && sola);
  };
  const poner = (si, porQuieto = false) => {
    if (si === activa || (si && !mundo.verCinematica())) return;
    activa = si; sola = si && porQuieto; tocado = performance.now();
    if (!si) mundo.dejarCinematica();
    pintar();
  };
  boton.addEventListener('click', () => { clic(); poner(!activa); });
  addEventListener('keydown', ev => { if (ev.key === 'Escape' || sola) poner(false); });
  velo.addEventListener('click', () => poner(false));
  const toca = () => { tocado = performance.now(); };
  for (const que of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(que, toca, { passive: true, capture: true });
  document.addEventListener('visibilitychange', toca);
  setInterval(() => {
    if (activa || document.hidden || performance.now() - tocado < QUIETO || !mundo.jugando()) return;
    if (raiz.matches('.en-inicio, .en-guia, .cine, .paseo') || document.querySelector('#capa.visible, #sorteo.visible')) return toca();
    poner(true, true);
  }, 1000);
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
