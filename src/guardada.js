// La partida contra bots corre en este navegador: se guarda en cada jugada para poder seguirla si se recarga o se cierra la página.
const LLAVE = 'imperios-bots', DURA = 7 * 86400000;
// Si cambia la forma de una partida, subir el número: las guardadas con otro no se retoman.
const FORMA = 1;
export const partidaBots = {
  guardar(de, clave, e, segundos) { try { localStorage.setItem(LLAVE, JSON.stringify({ forma: FORMA, de, clave, segundos, cuando: Date.now(), e })); } catch { /* sin almacenamiento */ } },
  leer(de) {
    try { const g = JSON.parse(localStorage.getItem(LLAVE) || 'null'); return g && de && g.forma === FORMA && g.de === de && g.e && g.e.fase !== 'fin' && Date.now() - g.cuando < DURA ? g : null; } catch { return null; }
  },
  borrar() { try { localStorage.removeItem(LLAVE); } catch { /* sin almacenamiento */ } },
};
