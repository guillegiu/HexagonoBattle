// Pantalla completa: viene prendida y arranca con el primer toque (el navegador no deja entrar sin un toque de la persona).
// Escape sale por esta visita; salir con el botón se recuerda para las próximas.
import './completa.css';

const CLAVE = 'imperios-en-ventana';
const trazo = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ENTRAR = trazo('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'), SALIR = trazo('M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5');
const leer = () => { try { return localStorage.getItem(CLAVE); } catch { return null; } };
const guardar = v => { try { localStorage.setItem(CLAVE, v); } catch { /* sin almacenamiento */ } };

export function crearCompleta(raiz) {
  const doc = document.documentElement, pedir = doc.requestFullscreen || doc.webkitRequestFullscreen, dejar = document.exitFullscreen || document.webkitExitFullscreen;
  const activa = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  // Abierto desde el ícono de la pantalla de inicio ya no hay navegador que esconder.
  if (navigator.standalone || matchMedia('(display-mode: standalone)').matches || (!activa() && matchMedia('(display-mode: fullscreen)').matches)) return;
  const boton = document.createElement('button'), nota = document.createElement('div');
  boton.id = 'completa'; boton.type = 'button';
  nota.id = 'completanota'; nota.setAttribute('role', 'status');
  raiz.append(boton, nota);

  const pintar = () => {
    const si = activa(), texto = si ? 'Salir de pantalla completa (Esc)' : 'Pantalla completa';
    boton.innerHTML = si ? SALIR : ENTRAR; boton.title = texto; boton.setAttribute('aria-label', texto);
  };
  let reloj = 0;
  const avisar = texto => { nota.textContent = texto; clearTimeout(reloj); reloj = setTimeout(() => { nota.textContent = ''; }, 9000); };
  const entrar = async () => { await pedir.call(doc, { navigationUI: 'hide' }); };

  const primero = ev => { if (!activa() && !boton.contains(ev.target)) entrar().then(soltar, () => {}); };
  const soltar = () => removeEventListener('click', primero, true);

  // En pantalla completa el navegador se queda con el Escape para salir: se lo pasa al juego, así también cierra lo que esté abierto o pregunta si dejar la partida.
  let conBoton = false, ultimoEsc = 0;
  addEventListener('keydown', ev => { if (ev.key === 'Escape') ultimoEsc = Date.now(); }, true);
  const pasarEsc = () => setTimeout(() => { if (!conBoton && !document.hidden && document.hasFocus() && matchMedia('(hover: hover)').matches && Date.now() - ultimoEsc > 400) document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); conBoton = false; }, 60);
  boton.addEventListener('click', async () => {
    soltar();
    if (!pedir) { avisar('Este navegador no permite pantalla completa. En iPhone: tocá Compartir, después "Agregar a inicio", y abrí el juego desde ese ícono.'); return; }
    try { if (activa()) { conBoton = true; await dejar.call(document); guardar('si'); } else { await entrar(); guardar('no'); } } catch { avisar('El navegador no dejó pasar a pantalla completa.'); }
  });
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { soltar(); pintar(); if (!activa()) pasarEsc(); });
  if (pedir && leer() !== 'si') addEventListener('click', primero, true);
  pintar();
}
