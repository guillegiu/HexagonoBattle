// Conexión con el servidor de salas. Normalmente es el mismo origen que el juego; cuando la página
// se sirve desde un hosting de archivos estáticos (Vercel), que no mantiene conexiones abiertas,
// se usa el servidor de Railway. VITE_SALAS permite apuntar a otro al construir.
const RAILWAY = 'wss://juego-production-1467fbc5.up.railway.app';
const SERVIDOR = import.meta.env.VITE_SALAS
  || (/(\.vercel\.app|^(www\.)?hextorium\.com)$/.test(location.hostname) ? RAILWAY : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);

// Las cuentas se atienden en el mismo servidor que las salas.
export const API = SERVIDOR.replace(/^ws/, 'http');

// Una conexión puede quedar muerta sin que el navegador avise: al pasar de wifi a datos, o al volver de otra aplicación. Por eso,
// si el servidor lleva un rato callado, se le pregunta; si no contesta, se da por cortada y se vuelve a entrar.
const CALLADO = 8000, PLAZO = 9000, PLAZO_AL_VOLVER = 3500;

export function conectar(alMensaje, alCerrar) {
  const ws = new WebSocket(`${SERVIDOR}/salas`);
  const cola = [];
  let abierta = false, recibio = false, terminada = false;
  let late = false, visto = Date.now(), vencePregunta = 0, ronda = Date.now();
  const terminar = (motivo, codigo) => {
    if (terminada) return;
    terminada = true;
    clearTimeout(vence); clearInterval(reloj);
    document.removeEventListener('visibilitychange', alVolver);
    for (const que of ['online', 'pageshow']) removeEventListener(que, alVolver);
    // Cerrar una conexión muerta puede tardar: no se espera a que el navegador confirme.
    try { ws.close(); } catch { /* ya cerrada */ }
    alCerrar(motivo, codigo);
  };
  // Si no llegó nada del servidor, se corta para que se vuelva a intentar.
  const vence = setTimeout(() => { if (!recibio) terminar(abierta ? 'abrió sin datos' : 'no abrió'); }, 8000);
  const preguntar = plazo => {
    if (!late || terminada || ws.readyState !== 1) return;
    vencePregunta = Date.now() + plazo;
    ws.send('{"t":"late"}');
  };
  const reloj = setInterval(() => {
    const ya = Date.now(), dormida = ya - ronda > 6000;
    ronda = ya;
    if (document.hidden) { vencePregunta = 0; return; }
    // La página estuvo congelada: lo que haya llegado mientras tanto todavía no se leyó. Se pregunta de nuevo antes de decidir.
    if (dormida) preguntar(PLAZO_AL_VOLVER);
    else if (vencePregunta) { if (ya > vencePregunta) terminar('sin respuesta', 4002); }
    else if (ya - visto > CALLADO) preguntar(PLAZO);
  }, 1000);
  const alVolver = () => { if (!document.hidden) { ronda = Date.now(); preguntar(PLAZO_AL_VOLVER); } };
  document.addEventListener('visibilitychange', alVolver);
  for (const que of ['online', 'pageshow']) addEventListener(que, alVolver);
  ws.addEventListener('open', () => { abierta = true; for (const m of cola.splice(0)) ws.send(m); });
  ws.addEventListener('message', ev => {
    if (terminada) return;
    let m;
    try { m = JSON.parse(ev.data); } catch { return; }
    recibio = true; visto = Date.now(); vencePregunta = 0;
    // El servidor avisa al entrar que sabe contestar.
    if (m.t === 'late') { late = true; return; }
    alMensaje(m);
  });
  ws.addEventListener('close', ev => terminar(!abierta ? 'no abrió' : !recibio ? 'abrió sin datos' : `cortada (${ev.code})`, ev.code));
  return {
    enviar(msg) {
      const s = JSON.stringify(msg);
      if (ws.readyState === 1) ws.send(s);
      else if (ws.readyState === 0) cola.push(s);
    },
    cerrar() { ws.close(); },
  };
}
