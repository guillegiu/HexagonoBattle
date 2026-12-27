// La partida contra bots corre en este navegador: se guarda en cada jugada para poder seguirla si se recarga o se cierra la página.
// Se guarda un día desde la última jugada: pasado ese tiempo se borra sola.
const LLAVE = 'imperios-bots', DURA = 24 * 3600000;
// Si cambia la forma de una partida, subir el número: las guardadas con otro no se retoman.
const FORMA = 1;
export const partidaBots = {
  guardar(de, clave, e, segundos) { try { localStorage.setItem(LLAVE, JSON.stringify({ forma: FORMA, de, clave, segundos, cuando: Date.now(), e })); } catch { /* sin almacenamiento */ } },
  leer(de) {
    try { const g = JSON.parse(localStorage.getItem(LLAVE) || 'null'); if (g && !(Date.now() - g.cuando < DURA)) { this.borrar(); return null; } return g && de && g.forma === FORMA && g.de === de && g.e && g.e.fase !== 'fin' ? g : null; } catch { return null; }
  },
  // Cuántas horas le quedan, para avisarlo.
  horas: g => Math.max(1, Math.ceil((g.cuando + DURA - Date.now()) / 3600000)),
  borrar() { try { localStorage.removeItem(LLAVE); } catch { /* sin almacenamiento */ } },
};
