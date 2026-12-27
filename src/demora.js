// Aviso suave de que la mesa espera por uno: un golpecito, un resplandor en los bordes con el color propio y un cartel con lo que falta hacer.
// Aparece si es tu turno y no tocás nada por un rato, y también al quedar 30 segundos. Los últimos 10 los marca la cuenta regresiva (ui.js).
import './demora.css';

const ESPERAS = [15, 20, 30]; // Segundos sin tocar nada antes de cada aviso. El último se repite.
const DURA = 4200, POCO = 30, CUENTA = 11;
const TITULO = document.title;

export function crearDemora(sonido) {
  let clave = null, desde = 0, van = 0, seg = null, el = null, fuera = 0;
  const toco = () => { desde = Date.now(); van = 0; sacar(); };
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, toco, { passive: true, capture: true });
  function sacar() { clearTimeout(fuera); if (el) el.remove(); el = null; document.body.classList.remove('apura'); }
  function mostrar(titulo, frase, color) {
    sacar();
    el = document.createElement('div'); el.id = 'demora'; el.style.setProperty('--c', color); el.setAttribute('role', 'status');
    const p = document.createElement('p'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = titulo; s.textContent = frase; p.append(b, s); el.append(p);
    document.body.append(el); document.body.classList.add('apura');
    sonido.demora(van > 1);
    if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate([70, 90, 70]);
    fuera = setTimeout(sacar, DURA);
  }
  // Se llama varias veces por segundo. que: null si no hay nada que esperar de uno, o { clave, turno, frase, color, seg } (seg: lo que queda de reloj, o null).
  // otro: algo distinto que también espera respuesta, para el título.
  return (que, otro = '') => {
    // Con el juego en otra pestaña, el título avisa.
    const titulo = document.hidden && (que || otro) ? `${que ? 'Te toca jugar' : otro} | ${TITULO}` : TITULO; if (document.title !== titulo) document.title = titulo;
    if (!que) { if (clave !== null) sacar(); clave = seg = null; return; }
    if (que.clave !== clave) { clave = que.clave; toco(); seg = null; }
    const antes = seg; seg = que.seg;
    if (seg !== null && seg < CUENTA) return sacar();
    if (antes !== null && antes > POCO && seg !== null && seg <= POCO) { van++; desde = Date.now(); mostrar(`Te quedan ${POCO} segundos`, que.frase, que.color); }
    else if (Date.now() - desde >= ESPERAS[Math.min(van, ESPERAS.length - 1)] * 1000) { van++; desde = Date.now(); mostrar('Te toca jugar', que.frase, que.color); }
  };
}
