// Durante la partida la pantalla no se apaga sola: en el celular, al apagarse se corta la conexión.
// Si nadie toca nada por un buen rato, se la deja descansar.
const QUIETO = 10 * 60000;
export function mantenerDespierta(jugando) {
  if (!navigator.wakeLock) return;
  let traba = null, pidiendo = false, tocado = Date.now();
  for (const que of ['pointerdown', 'keydown']) addEventListener(que, () => { tocado = Date.now(); }, { passive: true, capture: true });
  setInterval(async () => {
    const quiere = !document.hidden && jugando() && Date.now() - tocado < QUIETO;
    if (!quiere) { if (traba) { const t = traba; traba = null; t.release().catch(() => {}); } return; }
    if (traba || pidiendo) return;
    pidiendo = true;
    // El navegador la suelta al ocultar la página y puede negarla con poca batería: se vuelve a pedir sola.
    try { const t = await navigator.wakeLock.request('screen'); traba = t; t.addEventListener('release', () => { if (traba === t) traba = null; }); } catch { /* sin permiso por ahora */ }
    pidiendo = false;
  }, 3000);
}
