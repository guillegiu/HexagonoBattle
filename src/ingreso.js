// Entrar con cuentas de otros lados. Google dibuja su propio botón y trae una credencial; Discord manda a su página y vuelve con un código.
// Lo que trae cada uno lo comprueba el servidor (servidor/registro.mjs).

export const NOMBRE_VIA = { google: 'Google', discord: 'Discord' };
// Las dos cosas necesitan una página segura: internet con https, o la propia computadora.
export const sePuede = () => window.isSecureContext;
export const LOGO_DISCORD = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>';

let libreria = null;
const traerGoogle = () => (libreria = libreria || new Promise((si, no) => {
  const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client?hl=es'; s.async = true;
  s.onload = () => si(window.google.accounts.id); s.onerror = () => { libreria = null; s.remove(); no(new Error('No se pudo cargar el botón de Google.')); };
  document.head.append(s);
}));
let sellado = null, recibir = () => {};
// Dibuja el botón de Google adentro de "lugar". alEntrar(credencial): cuando la persona eligió su cuenta.
export async function ponerGoogle(lugar, { id, sello }, texto, alEntrar) {
  recibir = alEntrar;
  try {
    const g = await traerGoogle(); if (!lugar.isConnected) return;
    if (sellado !== sello) { g.initialize({ client_id: id, nonce: sello, ux_mode: 'popup', callback: r => recibir(r.credential) }); sellado = sello; }
    lugar.replaceChildren(); g.renderButton(lugar, { type: 'standard', theme: 'outline', size: 'large', text: texto, shape: 'rectangular', logo_alignment: 'left', locale: 'es', width: Math.min(400, Math.max(200, Math.round(lugar.clientWidth))) });
  } catch (e) { console.warn(e.message); lugar.textContent = 'No se pudo cargar el botón de Google.'; }
}

const GUARDA = 'imperios-discord', b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function irADiscord(id) {
  const azar = () => b64(crypto.getRandomValues(new Uint8Array(32))), estado = azar(), verificador = azar();
  sessionStorage.setItem(GUARDA, JSON.stringify({ estado, verificador, busca: location.search }));
  const reto = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador)));
  location.assign(`https://discord.com/oauth2/authorize?${new URLSearchParams({ response_type: 'code', client_id: id, scope: 'identify', state: estado, redirect_uri: `${location.origin}/`, code_challenge: reto, code_challenge_method: 'S256' })}`);
}
// Al volver de Discord: { codigo, verificador }, { error } o null. La dirección queda como estaba antes de ir.
export const vuelta = (() => {
  const p = new URLSearchParams(location.search), estado = p.get('state');
  if (!estado || !(p.has('code') || p.has('error'))) return null;
  let g = null; try { g = JSON.parse(sessionStorage.getItem(GUARDA)); sessionStorage.removeItem(GUARDA); } catch { /* sin almacenamiento */ }
  history.replaceState(null, '', location.pathname + (g && g.estado === estado ? g.busca : ''));
  if (!g || g.estado !== estado) return { error: 'No pudimos confirmar el ingreso con Discord. Probá de nuevo.' };
  return p.has('code') ? { codigo: p.get('code'), verificador: g.verificador } : { error: 'No se completó el ingreso con Discord.' };
})();
