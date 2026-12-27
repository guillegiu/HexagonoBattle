// Registro abierto: el correo con el enlace, y la verificación de quien entra con Google o con Discord.
// Todo se prende con variables del servidor; lo que no esté configurado no se ofrece en la pantalla de entrada.
//   RESEND_API_KEY y CORREO_DESDE ("Hextorium <hola@midominio.com>", de un dominio verificado en Resend): enlaces por correo.
//   GOOGLE_CLIENT_ID: entrar con Google. No es secreto.
//   DISCORD_CLIENT_ID y DISCORD_CLIENT_SECRET: entrar con Discord.
//   SITIOS: direcciones de la página, separadas por comas. CORREO_TOPE: cuántos correos por día, como mucho.

import crypto from 'node:crypto';

const E = process.env;
const SITIOS = (E.SITIOS || 'https://hextorium.com,https://www.hextorium.com,https://hextorium.vercel.app,https://jugar-hexarium.vercel.app,https://hexagonobattle.vercel.app').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
import { armarCorreo } from './correo.mjs';
export const TOPE_CORREOS = Number(E.CORREO_TOPE) || 80;

export const hayCorreo = () => !!(E.RESEND_API_KEY && E.CORREO_DESDE);
export const hayDiscord = () => !!(E.DISCORD_CLIENT_ID && E.DISCORD_CLIENT_SECRET);
export const correoDe = v => { const c = String(v ?? '').trim().toLowerCase(); return c.length <= 120 && /^[^\s@<>"'(),;:\\]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(c) ? c : null; };
// La dirección de la página para armar enlaces. Nunca sale tal cual de lo que manda el navegador: tiene que estar en la lista.
export const sitioDe = (origen, esLocal) => (SITIOS.includes(origen) || esLocal ? origen : null);
export const SITIO = SITIOS[0];

// ---- Correo

export async function mandarCorreo(para, tipo, enlace) {
  const r = await fetch(`${E.RESEND_API || 'https://api.resend.com'}/emails`, {
    method: 'POST', signal: AbortSignal.timeout(12000), headers: { Authorization: `Bearer ${E.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: E.CORREO_DESDE, to: [para], ...armarCorreo(tipo, enlace, SITIO) }),
  });
  if (!r.ok) throw new Error(`correo: ${r.status} ${(await r.text()).slice(0, 200)}`);
}

// ---- Google: el navegador trae una credencial firmada y acá se comprueba la firma.

// Un número de un solo pedido, sellado por este servidor, para que no sirva una credencial sacada de otro lado.
const SECRETO = crypto.randomBytes(32), DURA_SELLO = 12 * 3600 * 1000;
const sellar = t => crypto.createHmac('sha256', SECRETO).update(t).digest('base64url');
export const nuevoSello = () => { const t = `${Date.now().toString(36)}.${crypto.randomBytes(9).toString('base64url')}`; return `${t}.${sellar(t)}`; };
function selloVale(s) {
  const i = String(s).lastIndexOf('.'), t = String(s).slice(0, i), a = Buffer.from(String(s).slice(i + 1)), b = Buffer.from(sellar(t));
  return i > 0 && a.length === b.length && crypto.timingSafeEqual(a, b) && Date.now() - parseInt(t, 36) < DURA_SELLO;
}

let llaves = { hasta: 0, lista: [] };
async function llaveGoogle(kid) {
  const buscar = () => llaves.lista.find(k => k.kid === kid);
  if (llaves.hasta > Date.now() && buscar()) return buscar();
  if (llaves.pedida > Date.now() - 10000 && llaves.hasta > Date.now()) return null; // una firma desconocida no puede hacernos pedir sin parar
  const r = await fetch(E.GOOGLE_LLAVES || 'https://www.googleapis.com/oauth2/v3/certs', { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`llaves de Google: ${r.status}`);
  const dura = Number((/max-age=(\d+)/.exec(r.headers.get('cache-control') || '') || [])[1]) || 3600;
  llaves = { hasta: Date.now() + dura * 1000, pedida: Date.now(), lista: (await r.json()).keys };
  return buscar();
}
// Devuelve { sub, nombre, correo } o null si la credencial no vale. correo: solo si Google es quien responde por esa casilla.
export async function quienGoogle(credencial) {
  const partes = String(credencial ?? '').split('.');
  if (partes.length !== 3 || !E.GOOGLE_CLIENT_ID) return null;
  let cab, d;
  try { [cab, d] = partes.slice(0, 2).map(p => JSON.parse(Buffer.from(p, 'base64url'))); } catch { return null; }
  if (!cab || !d || cab.alg !== 'RS256' || typeof cab.kid !== 'string') return null;
  const jwk = await llaveGoogle(cab.kid);
  if (!jwk || !crypto.verify('RSA-SHA256', Buffer.from(`${partes[0]}.${partes[1]}`), crypto.createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(partes[2], 'base64url'))) return null;
  if (d.aud !== E.GOOGLE_CLIENT_ID || !['accounts.google.com', 'https://accounts.google.com'].includes(d.iss) || !(d.exp * 1000 > Date.now()) || !d.sub || !selloVale(d.nonce)) return null;
  const correo = correoDe(d.email), suya = correo && d.email_verified === true && (correo.endsWith('@gmail.com') || !!d.hd);
  return { sub: String(d.sub), nombre: d.given_name || d.name || '', correo: suya ? correo : null };
}

// ---- Discord: el navegador vuelve con un código que se cambia acá, con la clave de la aplicación.

export async function quienDiscord({ codigo, verificador, vuelta }) {
  const api = E.DISCORD_API || 'https://discord.com/api';
  const r = await fetch(`${api}/oauth2/token`, {
    method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${Buffer.from(`${E.DISCORD_CLIENT_ID}:${E.DISCORD_CLIENT_SECRET}`).toString('base64')}` },
    body: new URLSearchParams({ grant_type: 'authorization_code', code: codigo, redirect_uri: vuelta, code_verifier: verificador }),
  });
  if (r.status === 400) return null; // código vencido o ya usado
  if (!r.ok) throw new Error(`Discord: ${r.status}`);
  const t = await r.json(), q = await fetch(`${api}/v10/users/@me`, { signal: AbortSignal.timeout(10000), headers: { Authorization: `Bearer ${t.access_token}` } });
  if (!q.ok) throw new Error(`Discord: ${q.status}`);
  const u = await q.json();
  return u.id ? { sub: String(u.id), nombre: u.global_name || u.username || '', correo: null } : null;
}
