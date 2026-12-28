// La partida contra bots corre en este navegador: se guarda en cada jugada para poder seguirla si se recarga o se cierra la página.
// Se guarda 15 minutos desde que se la dejó: pasado ese tiempo se cierra sola y queda anotada en VENCIDA, para avisarle a su dueño.
// Mientras está abierta, LATE dice hasta cuándo se la vio: pensar mucho una jugada no la vence.
const LLAVE = 'imperios-bots', LATE = 'imperios-bots-late', VENCIDA = 'imperios-bots-vencida', DURA = 15 * 60000;
const leerJson = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const vence = g => { const l = leerJson(LATE); return Math.max(g.cuando, l && l.clave === g.clave ? l.cuando : 0) + DURA; };
// Si cambia la forma de una partida, subir el número: las guardadas con otro no se retoman.
const FORMA = 1;
export const partidaBots = {
  guardar(de, clave, e, segundos) { try { localStorage.setItem(LLAVE, JSON.stringify({ forma: FORMA, de, clave, segundos, cuando: Date.now(), e })); } catch { /* sin almacenamiento */ } },
  leer(de) {
    try { const g = JSON.parse(localStorage.getItem(LLAVE) || 'null'); if (g && !(Date.now() < vence(g))) { if (g.forma === FORMA && g.e && g.e.fase !== 'fin') localStorage.setItem(VENCIDA, JSON.stringify({ de: g.de, clave: g.clave })); this.borrar(); return null; } return g && de && g.forma === FORMA && g.de === de && g.e && g.e.fase !== 'fin' ? g : null; } catch { return null; }
  },
  latir(clave) { try { localStorage.setItem(LATE, JSON.stringify({ clave, cuando: Date.now() })); } catch { /* sin almacenamiento */ } },
  // Cuándo se cierra sola.
  vence,
  // La que se cerró sola y todavía no se le avisó.
  vencida(de) { const v = leerJson(VENCIDA); return v && v.de === de ? v : null; },
  avisada() { try { localStorage.removeItem(VENCIDA); } catch { /* sin almacenamiento */ } },
  borrar() { try { localStorage.removeItem(LLAVE); localStorage.removeItem(LATE); } catch { /* sin almacenamiento */ } },
};
