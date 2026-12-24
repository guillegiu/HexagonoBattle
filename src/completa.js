// Pantalla completa: un botón que esconde el navegador. Si se dejó prendida, vuelve sola con el primer toque
// de la próxima visita (el navegador no deja entrar sin un toque de la persona).
import './completa.css';

const CLAVE = 'imperios-completa';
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
    const si = activa(), texto = si ? 'Salir de pantalla completa' : 'Pantalla completa';
    boton.innerHTML = si ? SALIR : ENTRAR; boton.title = texto; boton.setAttribute('aria-label', texto);
  };
  let reloj = 0;
  const avisar = texto => { nota.textContent = texto; clearTimeout(reloj); reloj = setTimeout(() => { nota.textContent = ''; }, 9000); };
  const entrar = async () => {
    await pedir.call(doc, { navigationUI: 'hide' });
    // Así Escape sigue cerrando ventanas del juego; para salir se mantiene apretado. Solo en algunos navegadores.
    try { await navigator.keyboard?.lock?.(['Escape']); } catch { /* no hace falta */ }
  };

  boton.addEventListener('click', async () => {
    if (!pedir) { avisar('Este navegador no permite pantalla completa. En iPhone: tocá Compartir, después "Agregar a inicio", y abrí el juego desde ese ícono.'); return; }
    try { if (activa()) await dejar.call(document); else await entrar(); } catch { avisar('El navegador no dejó pasar a pantalla completa.'); }
  });
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { pintar(); guardar(activa() ? 'si' : 'no'); });
  if (pedir && leer() === 'si') addEventListener('click', ev => { if (!activa() && !boton.contains(ev.target)) entrar().catch(() => {}); }, { capture: true, once: true });
  pintar();
}
