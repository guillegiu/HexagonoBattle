// Prueba el registro: crear la cuenta por correo, recuperar la clave, y entrar con Google y con Discord.
// Los servicios de afuera son de mentira y corren acá mismo: no se manda ningún correo ni se llama a nadie.
// Uso: node pruebas/registro.mjs

import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import crypto from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BIENVENIDA, COFRE, INVITA } from '../src/juego/catalogo.js';

const RAIZ = path.resolve(import.meta.dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hex-registro-')), PUERTO = 5392, AFUERA = 5393, CLIENTE = 'prueba.apps.googleusercontent.com', SITIO = 'https://juego.prueba.test';
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }), otra = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
const correos = []; let pideDiscord = null, caido = false, registro = '', mal = 0;
const afuera = http.createServer((req, res) => {
  let s = ''; req.on('data', d => { s += d; }); req.on('end', () => {
    const si = (d, estado = 200) => res.writeHead(estado, { 'Content-Type': 'application/json' }).end(JSON.stringify(d));
    if (req.url === '/emails') { if (caido) return si({ message: 'caído' }, 500); correos.push({ ...JSON.parse(s), auto: req.headers.authorization }); return si({ id: 'x' }); }
    if (req.url === '/llaves') return si({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' }] });
    if (req.url === '/oauth2/token') { pideDiscord = { d: new URLSearchParams(s), auto: req.headers.authorization }; return pideDiscord.d.get('code') === 'bueno' ? si({ access_token: 'ficha' }) : si({ error: 'invalid_grant' }, 400); }
    if (req.url === '/v10/users/@me') return si({ id: '777', username: 'dante', global_name: 'Dante' });
    si({}, 404);
  });
}).listen(AFUERA, '127.0.0.1');
const F = `http://127.0.0.1:${AFUERA}`;
const srv = spawn(process.execPath, [path.join(RAIZ, 'servidor/produccion.mjs')], { env: { ...process.env, PORT: PUERTO, DATOS: dir, SITIOS: SITIO, RESEND_API_KEY: 'llave-falsa', CORREO_DESDE: 'Prueba <hola@prueba.test>', RESEND_API: F, GOOGLE_CLIENT_ID: CLIENTE, GOOGLE_LLAVES: `${F}/llaves`, DISCORD_CLIENT_ID: 'dis', DISCORD_CLIENT_SECRET: 'secreto', DISCORD_API: F } });
srv.stdout.on('data', d => { registro += d; }); srv.stderr.on('data', d => { registro += d; });
const ok = (nombre, si, x = '') => { if (!si) mal++; console.log(si ? 'bien' : 'MAL ', nombre, si ? '' : JSON.stringify(x).slice(0, 400)); };
let n = 0;
// Cada pedido sale de una dirección distinta, salvo que se diga cuál, para no chocar con el freno.
const api = async (que, d = {}, t = null, { ip = `10.0.0.${++n}`, origen = SITIO } = {}) => { const r = await fetch(`http://127.0.0.1:${PUERTO}/api/${que}`, { method: 'POST', body: JSON.stringify(d), headers: { 'x-real-ip': ip, Origin: origen, ...(t ? { Authorization: `Bearer ${t}` } : {}) } }); return { s: r.status, ...await r.json() }; };
const base = fn => { const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite'), b = new DatabaseSync(path.join(dir, 'cuentas.db')); try { return fn(b); } finally { b.close(); } };
const enlace = () => correos.at(-1).text.match(/(https?:\S+)\/#alta=(\S+)/);
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const firmar = (datos, { llave = privateKey, cab = {} } = {}) => { const t = `${b64({ alg: 'RS256', kid: 'k1', ...cab })}.${b64({ iss: 'https://accounts.google.com', aud: CLIENTE, exp: Date.now() / 1000 + 600, email_verified: true, ...datos })}`; return `${t}.${crypto.sign('RSA-SHA256', Buffer.from(t), llave).toString('base64url')}`; };

try {
  for (let i = 0; i < 60 && !registro.includes('en el puerto'); i++) await new Promise(r => setTimeout(r, 100));
  const clave = 'solo-para-la-prueba';
  let r = await api('opciones'); ok('dice con qué se entra, sin mostrar secretos', r.correo === true && r.google.id === CLIENTE && r.discord === 'dis' && !JSON.stringify(r).includes('secreto') && !JSON.stringify(r).includes('llave-falsa'), r);
  const sello = r.google.sello;

  // Por correo
  r = await api('correo', { correo: 'no es un mail' }); ok('mail mal escrito', r.s === 400 && !correos.length, r);
  const pide = await api('correo', { correo: ' Ana@Prueba.test ' }, null, { origen: 'https://malo.test' });
  ok('manda el mail, sin contar el enlace en la respuesta', pide.s === 200 && Object.keys(pide).length === 1 && correos.length === 1 && correos[0].to[0] === 'ana@prueba.test' && correos[0].auto === 'Bearer llave-falsa', pide);
  ok('el enlace va siempre a la página del juego', enlace()[1] === SITIO, enlace());
  const uno = enlace()[2];
  r = await api('entrar', { usuario: 'ana@prueba.test', clave }); ok('sin abrir el enlace no hay cuenta', r.s === 401, r);
  r = await api('altaver', { alta: uno }); ok('el enlace es para una cuenta nueva', r.nueva && r.correo === 'ana@prueba.test', r);
  r = await api('alta', { alta: uno, nombre: 'Ána <b>', clave: 'corta' }); ok('clave corta', r.s === 400, r);
  const [a1, a2] = await Promise.all([api('alta', { alta: uno, nombre: 'Ána', clave }), api('alta', { alta: uno, nombre: 'Ána', clave })]);
  ok('el enlace sirve una sola vez', [a1.s, a2.s].sort().join() === '200,404', [a1.s, a2.s]);
  const ana = a1.token || a2.token, yoAna = (a1.yo || a2.yo);
  ok('cuenta nueva con su regalo', yoAna.usuario === 'ana' && yoAna.nombre === 'Ána' && yoAna.hexans === BIENVENIDA && yoAna.rol === 'jugador' && yoAna.correo === 'ana@prueba.test', yoAna);
  r = await api('entrar', { usuario: 'ANA@prueba.test', clave }); ok('entra con el mail', r.s === 200 && r.yo.usuario === 'ana', r);
  r = await api('entrar', { usuario: 'ana', clave }); ok('y con el usuario', r.s === 200, r);
  const repe = await api('correo', { correo: 'ana@prueba.test' }); ok('responde igual si ya tenía cuenta', JSON.stringify(repe) === JSON.stringify(pide), repe);
  r = await api('altaver', { alta: enlace()[2] }); ok('ahí el enlace es para otra clave', !r.nueva && r.nombre === 'Ána', r);
  r = await api('alta', { alta: enlace()[2], nombre: 'Ána', clave: `${clave}-2` }); ok('recupera la clave', r.s === 200 && r.yo.usuario === 'ana' && r.yo.hexans === BIENVENIDA, r);
  const ana2 = r.token; r = await api('yo', {}, ana); ok('se cierran las sesiones de antes', r.s === 401, r);
  r = await api('entrar', { usuario: 'ana', clave }); ok('la clave vieja no va más', r.s === 401, r);
  const antes = correos.length; for (let i = 0; i < 5; i++) r = await api('correo', { correo: 'pobre@prueba.test' }); ok('no se puede llenar de mails a alguien', r.s === 429 && correos.length === antes + 3, correos.length - antes);
  const van = correos.length; for (let i = 0; i < 10; i++) r = await api('correo', { correo: `x${i}@prueba.test` }, null, { ip: '10.9.9.9' }); ok('ni mandar muchos desde un mismo lugar', r.s === 429 && correos.length === van + 8, correos.length - van);
  caido = true; r = await api('correo', { correo: 'caido@prueba.test' }); ok('si el correo falla, lo dice', r.s === 502, r); caido = false;

  // Google
  const g = (datos, x) => api('via', { via: 'google', credencial: firmar({ nonce: sello, ...datos }, x) });
  r = await g({ sub: '1', email: 'ana@prueba.test' }); ok('Google: un mail que Google no respalda no entra a la cuenta de otro', r.s === 200 && r.yo.usuario !== 'ana' && r.yo.correo === null, r);
  r = await g({ sub: '2', email: 'beto@gmail.com', given_name: 'Beto' }); const beto = r.token; ok('Google: crea la cuenta', r.s === 200 && r.yo.usuario === 'beto' && r.yo.correo === 'beto@gmail.com' && r.yo.conclave === false && r.yo.vias.join() === 'google' && r.yo.hexans === BIENVENIDA, r);
  r = await g({ sub: '2', email: 'cambiado@gmail.com' }); ok('Google: vuelve a la misma', r.yo.usuario === 'beto', r);
  for (const [que, datos, x] of [['otra firma', { sub: '2' }, { llave: otra }], ['otra aplicación', { sub: '2', aud: 'otra' }], ['vencida', { sub: '2', exp: Date.now() / 1000 - 5 }], ['otro emisor', { sub: '2', iss: 'https://malo.test' }], ['sin nuestro sello', { sub: '2', nonce: 'x.y.z' }], ['sin firma', { sub: '2' }, { cab: { alg: 'none' } }], ['otra llave', { sub: '2' }, { cab: { kid: 'k9' } }]]) { r = await g(datos, x); ok(`Google: rechaza ${que}`, r.s === 401, r); }
  await api('correo', { correo: 'caro@gmail.com' }); const tc = (await api('alta', { alta: enlace()[2], nombre: 'Beto', clave }));
  ok('nombre repetido: el usuario lleva números', /^beto\d+$/.test(tc.yo.usuario) && tc.yo.nombre === 'Beto', tc);
  r = await g({ sub: '3', email: 'caro@gmail.com' }); ok('Google: un mail de Gmail se une a su cuenta', r.yo.usuario === tc.yo.usuario && r.yo.vias.join() === 'google', r);

  // Discord
  const d = (codigo, x) => api('via', { via: 'discord', codigo, verificador: 'v' }, null, x);
  r = await d('malo'); ok('Discord: código que no vale', r.s === 401, r);
  r = await d('bueno', { origen: 'https://malo.test' }); ok('Discord: solo desde la página del juego', r.s === 400, r);
  r = await d('bueno'); const dante = r.token; ok('Discord: crea la cuenta', r.yo.usuario === 'dante' && r.yo.vias.join() === 'discord' && pideDiscord.d.get('redirect_uri') === `${SITIO}/` && pideDiscord.d.get('code_verifier') === 'v', r);
  r = await d('bueno'); ok('Discord: vuelve a la misma', r.yo.usuario === 'dante', r);

  // Desde Ajustes
  r = await api('conectar', { via: 'discord', codigo: 'bueno', verificador: 'v' }, beto); ok('no se conecta lo que ya usa otro', r.s === 409, r);
  r = await api('desconectar', { via: 'google' }, beto); ok('no se quita la única forma de entrar', r.s === 409, r);
  r = await api('clave', { nueva: clave }, beto); ok('pone una clave si no tenía', r.s === 200 && r.yo.conclave, r);
  r = await api('clave', { nueva: `${clave}-3` }, beto); ok('si ya tenía, pide la actual', r.s === 400, r);
  r = await api('desconectar', { via: 'google' }, beto); ok('ahora sí la quita', r.s === 200 && !r.yo.vias.length, r);
  r = await api('micorreo', { correo: 'dante@prueba.test' }, dante); ok('sumar un mail', r.s === 200, r);
  r = await api('yo', {}, dante); ok('no queda hasta confirmarlo', r.yo.correo === null, r);
  r = await api('altaver', { alta: enlace()[2] }); ok('el enlace dice de quién es', r.sumar && r.usuario === 'dante', r);
  const conf = enlace()[2]; r = await api('alta', { alta: conf }); ok('confirmar no abre una sesión', r.sumado === 'dante@prueba.test' && !r.token, r);
  r = await api('yo', {}, dante); ok('quedó puesto', r.yo.correo === 'dante@prueba.test', r);
  await api('micorreo', { correo: 'ana@prueba.test' }, dante); r = await api('alta', { alta: enlace()[2] }); ok('no se puede tomar el mail de otro', r.s === 409, r);
  r = await api('ficha', { usuario: 'dante' }, ana2); ok('quien entra solo con Discord tiene perfil, y el mail no se muestra', r.jugador.nombre === 'Dante' && !JSON.stringify(r).includes('@'), r);
  r = await api('jugadores', { texto: 'dan' }, ana2); ok('y aparece al buscar', r.jugadores.length === 1 && !JSON.stringify(r).includes('@'), r);
  r = await api('jugadores', { texto: ' Dante@Prueba.test ' }, ana2); ok('se lo encuentra con su mail completo, sin devolverlo', r.jugadores.length === 1 && r.jugadores[0].usuario === 'dante' && !JSON.stringify(r).includes('@'), r);
  for (const texto of ['dante@', 'dante@prueba', '@prueba.test', '%@prueba.test', 'nadie@prueba.test']) { r = await api('jugadores', { texto }, ana2); ok(`"${texto}" no encuentra a nadie`, r.s === 200 && !r.jugadores.length, r); }
  for (let i = 0; i < 20; i++) r = await api('jugadores', { texto: `x${i}@prueba.test` }, ana2); ok('buscar muchos mails seguidos se frena', r.s === 429, r);

  // Invitar con el link propio
  { const cofres = async t => (await api('yo', {}, t)).yo.cofres, avisos = async t => (await api('avisos', {}, t)).lista;
    const res = (puntos = 10) => ({ meta: 10, turnos: 5, segundos: 100, jugadores: [{ puntos, civ: 'roma', color: 'rojo', gano: true, logros: [] }, { puntos: 4, civ: 'china', color: 'verde', gano: false, logros: [] }] });
    r = await api('invita', { usuario: 'ANA' }); ok('el link dice quién invita, y nada más', r.usuario === 'ana' && r.nombre === 'Ána' && Object.keys(r).sort().join() === 'civ,color,nombre,retrato,s,usuario', r);
    for (const usuario of ['fantasma', '', null, { a: 1 }]) { r = await api('invita', { usuario }); ok(`link de ${JSON.stringify(usuario)}`, r.s === 404, r); }
    const habia = await cofres(ana2);
    await api('correo', { correo: 'fede@prueba.test', invita: 'ana' }); r = await api('alta', { alta: enlace()[2], nombre: 'Fede', clave }); const fede = r.token;
    r = await api('amigos', {}, fede); ok('por mail: el invitado queda como amigo, aunque abra el enlace en otro lado', r.amigos.map(x => x.usuario).join() === 'ana', r);
    r = await cofres(fede); const suyo = (await avisos(fede)).find(x => x.tipo === 'amigo'); ok('la persona invitada arranca con los de bienvenida y los del link', r === COFRE.alta + INVITA.llega && suyo.invito && suyo.n === INVITA.llega, [r, suyo]); ok('una sola vez', await cofres(fede) === r);
    r = await avisos(ana2); ok('y a quien invitó le avisa', r[0].tipo === 'amigo' && r[0].invitado && r[0].de.usuario === 'fede', r[0]);
    r = await api('yo', {}, ana2); ok('todavía sin cofres', r.yo.cofres === habia && r.yo.invitados.n === 1 && r.yo.invitados.pagos === 0, r.yo.invitados);
    await api('partida', { clave: 'invitado-mal', r: res(3) }, fede); ok('un resultado inválido no paga', await cofres(ana2) === habia);
    await api('partida', { clave: 'invitado-1', r: res() }, fede); r = await api('yo', {}, ana2); ok('al terminar su primera partida llegan los 2', r.yo.cofres === habia + INVITA.cofres && r.yo.invitados.pagos === 1, r.yo.cofres);
    r = await avisos(ana2); ok('con su aviso', r[0].tipo === 'regalo' && r[0].n === INVITA.cofres && r[0].de.usuario === 'fede', r[0]);
    await api('partida', { clave: 'invitado-2', r: res() }, fede); ok('la segunda ya no paga', await cofres(ana2) === habia + INVITA.cofres);
    r = await g({ sub: '50', email: 'gabi@gmail.com', given_name: 'Gabi' }); ok('sin link no hay amigos ni cofres extra', !(await api('amigos', {}, r.token)).amigos.length && r.yo.cofres === COFRE.alta, r.yo.cofres);
    r = await api('via', { via: 'google', credencial: firmar({ nonce: sello, sub: '51', email: 'hugo@gmail.com', given_name: 'Hugo' }), invita: 'ana' }); const hugo = r.token; ok('con Google también cuenta', (await api('amigos', {}, hugo)).amigos[0].usuario === 'ana');
    r = await api('via', { via: 'google', credencial: firmar({ nonce: sello, sub: '50', email: 'gabi@gmail.com' }), invita: 'ana' }); ok('una cuenta que ya existía no', (await api('yo', {}, ana2)).yo.invitados.n === 2, r);
    r = await api('via', { via: 'google', credencial: firmar({ nonce: sello, sub: '52', email: 'ines@gmail.com', given_name: 'Ines' }), invita: { x: 1 } }); ok('un link roto no impide crear la cuenta', r.s === 200, r);
    r = await api('borrar', { confirma: 'borrar' }, hugo); r = (await api('yo', {}, ana2)).yo; ok('si el invitado borra su cuenta el renglón queda', r.invitados.n === 2, r.invitados); }
  // Un administrador borra una cuenta con su propia clave, y el mail queda libre
  { base(q => q.exec("UPDATE usuarios SET rol = 'admin', correo = NULL WHERE usuario = 'ana'")); const jefa = ana2, miclave = `${clave}-2`, mail = 'libre@prueba.test';
    await api('correo', { correo: mail }); const leo = await api('alta', { alta: enlace()[2], nombre: 'Leo', clave }), de = l => l.usuarios.find(x => x.usuario === leo.yo.usuario);
    let l = await api('usuarios', {}, jefa); const id = de(l).id, ella = l.usuarios.find(x => x.usuario === 'ana').id; ok('la lista dice si tiene mail, sin mostrarlo', de(l).conmail === 1 && !JSON.stringify(l).includes(mail), de(l));
    await api('correo', { correo: mail }); const viejo = enlace()[2];
    ok('un jugador no borra a nadie', (await api('quitar', { id: ella, confirma: 'ana' }, leo.token)).s === 403);
    ok('pide la clave de quien borra, no la de la cuenta borrada', (await api('quitar', { id, clave }, jefa)).s === 400 && (await api('quitar', { id }, jefa)).s === 400 && (await api('quitar', { id, confirma: leo.yo.usuario }, jefa)).s === 400 && !!de(await api('usuarios', {}, jefa)));
    ok('ni a sí misma', (await api('quitar', { id: ella, confirma: 'ana' }, jefa)).s === 400); ok('ni a quien no existe', (await api('quitar', { id: 99999, confirma: 'x' }, jefa)).s === 404 && (await api('quitar', {}, jefa)).s === 404);
    base(q => q.prepare("UPDATE usuarios SET rol = 'admin' WHERE id = ?").run(id)); ok('ni a otro administrador', (await api('quitar', { id, clave: miclave }, jefa)).s === 409); base(q => q.prepare("UPDATE usuarios SET rol = 'jugador' WHERE id = ?").run(id));
    l = await api('quitar', { id, clave: miclave }, jefa); ok('la borra', l.s === 200 && !de(l), l);
    ok('se cierra su sesión y no entra más', (await api('yo', {}, leo.token)).s === 401 && (await api('entrar', { usuario: mail, clave })).s === 401);
    ok('sus enlaces no sirven más', (await api('alta', { alta: viejo, clave })).s >= 400);
    r = await api('micorreo', { correo: mail }, jefa); r = await api('alta', { alta: enlace()[2] }, jefa); l = await api('yo', {}, jefa); ok('el mail queda libre para la administradora', r.s === 200 && l.yo.correo === mail, [r, l.yo.correo]); }
} catch (e) { mal++; console.log(e); }
srv.kill(); afuera.close(); await new Promise(r => setTimeout(r, 300));
fs.rmSync(dir, { recursive: true, force: true });
if (mal) console.log(registro.replace(/alta=\S+/g, 'alta=(oculto)'));
console.log(mal ? `${mal} CON FALLAS` : 'OK');
process.exit(mal ? 1 : 0);
