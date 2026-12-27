// Conexión con el servidor de salas. Normalmente es el mismo origen que el juego; cuando la página
// se sirve desde un hosting de archivos estáticos (Vercel), que no mantiene conexiones abiertas,
// se usa el servidor de Railway. VITE_SALAS permite apuntar a otro al construir.
const RAILWAY = 'wss://juego-production-1467fbc5.up.railway.app';
const SERVIDOR = import.meta.env.VITE_SALAS
  || (/(\.vercel\.app|^(www\.)?hextorium\.com)$/.test(location.hostname) ? RAILWAY : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);

// Las cuentas se atienden en el mismo servidor que las salas.
export const API = SERVIDOR.replace(/^ws/, 'http');

export function conectar(alMensaje, alCerrar) {
  const ws = new WebSocket(`${SERVIDOR}/salas`);
  const cola = [];
  let abierta = false, recibio = false;
  // Si en 8 segundos no llegó nada del servidor, se corta para que se vuelva a intentar.
  const vence = setTimeout(() => { if (!recibio) ws.close(); }, 8000);
  ws.addEventListener('open', () => { abierta = true; for (const m of cola.splice(0)) ws.send(m); });
  ws.addEventListener('message', ev => {
    let m;
    try { m = JSON.parse(ev.data); } catch { return; }
    recibio = true;
    alMensaje(m);
  });
  ws.addEventListener('close', ev => { clearTimeout(vence); alCerrar(!abierta ? 'no abrió' : !recibio ? 'abrió sin datos' : `cortada (${ev.code})`, ev.code); });
  return {
    enviar(msg) {
      const s = JSON.stringify(msg);
      if (ws.readyState === 1) ws.send(s);
      else if (ws.readyState === 0) cola.push(s);
    },
    cerrar() { ws.close(); },
  };
}
