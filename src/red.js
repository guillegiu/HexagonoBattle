// Conexión con el servidor de salas (mismo origen que el juego).

export function conectar(alMensaje, alCerrar) {
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/salas`);
  const cola = [];
  ws.addEventListener('open', () => { for (const m of cola.splice(0)) ws.send(m); });
  ws.addEventListener('message', ev => {
    let m;
    try { m = JSON.parse(ev.data); } catch { return; }
    alMensaje(m);
  });
  ws.addEventListener('close', () => alCerrar());
  return {
    enviar(msg) {
      const s = JSON.stringify(msg);
      if (ws.readyState === 1) ws.send(s);
      else if (ws.readyState === 0) cola.push(s);
    },
    cerrar() { ws.close(); },
  };
}
