// Prueba las compras con dinero contra un Mercado Pago de mentira que corre acá mismo. No sale nada a internet y usa una base temporal.
// Uso: node pruebas/pagos.mjs

import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { OBJETOS } from '../src/juego/catalogo.js';
import { VENTA, PACKS, ofertaPack } from '../src/juego/venta.js';
import { TERMINOS } from '../src/juego/terminos.js';

const RAIZ = path.resolve(import.meta.dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hex-pagos-')), PUERTO = 5396, SECRETO = 'firma-de-prueba';
const esp = ms => new Promise(r => setTimeout(r, ms));
let mal = 0, registro = '', srv;
const ok = (nombre, si, x = '') => { if (!si) mal++; console.log(si ? 'bien' : 'MAL ', nombre, si ? '' : JSON.stringify(x).slice(0, 500)); };

// ---- El Mercado Pago de mentira
const ordenes = new Map(), pedidos = [], llaves = []; let caido = false;
const mp = http.createServer(async (req, res) => {
  let s = ''; for await (const t of req) s += t;
  const u = new URL(req.url, 'http://x'), dar = (e, d) => res.writeHead(e, { 'Content-Type': 'application/json' }).end(JSON.stringify(d));
  if (caido) return dar(500, {});
  if (req.headers.authorization !== 'Bearer token-de-prueba') return dar(401, {});
  if (req.method === 'POST' && u.pathname === '/v1/orders') {
    const o = JSON.parse(s), id = `ORDTST0${pedidos.length}ABC`; pedidos.push(o); llaves.push(req.headers['x-idempotency-key']);
    ordenes.set(id, { id, status: 'created', status_detail: 'created', external_reference: o.external_reference, total_amount: o.total_amount, total_paid_amount: '0.00', currency: 'ARS' });
    return dar(201, { ...ordenes.get(id), checkout_url: `https://mp.example/pagar?order_id=${id}` });
  }
  const p = u.pathname.startsWith('/v1/orders/') && ordenes.get(u.pathname.split('/').pop()); return p ? dar(200, p) : dar(404, {});
});
await new Promise(r => mp.listen(0, '127.0.0.1', r));

async function prender(mas = {}) {
  registro = '';
  srv = spawn(process.execPath, [path.join(RAIZ, 'servidor/produccion.mjs')], { env: { ...process.env, PORT: PUERTO, DATOS: dir, COFRES: 'cerrados', MERCADOPAGO_API: `http://127.0.0.1:${mp.address().port}`, MERCADOPAGO_TOKEN: 'token-de-prueba', MERCADOPAGO_FIRMA: SECRETO, COMPRAS: 'todos', VENTA_COFRES: 'si', ...mas } });
  srv.stdout.on('data', d => { registro += d; }); srv.stderr.on('data', d => { registro += d; });
  for (let i = 0; i < 60 && !registro.includes('en el puerto'); i++) await esp(100);
}
const apagar = () => new Promise(r => { srv.on('exit', r); srv.kill(); });
const api = async (que, d = {}, t = null) => { const r = await fetch(`http://127.0.0.1:${PUERTO}/api/${que}`, { method: 'POST', body: JSON.stringify(d), headers: { Origin: 'https://hextorium.com', ...(t ? { Authorization: `Bearer ${t}` } : {}) } }); return { s: r.status, ...await r.json() }; };
const base = fn => { const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite'), b = new DatabaseSync(path.join(dir, 'cuentas.db')); try { return fn(b); } finally { b.close(); } };
// Cambia la orden de esa compra, como si la persona hubiera pagado.
const pago = (ref, monto, mas = {}) => { const o = [...ordenes.values()].find(x => x.external_reference === ref); return Object.assign(o, { status: 'processed', status_detail: 'accredited', total_paid_amount: monto.toFixed(2) }, mas); };
async function avisar(id, { secreto = SECRETO, firmado = id } = {}) {
  const ts = String(Math.floor(Date.now() / 1000)), v1 = crypto.createHmac('sha256', secreto).update(`id:${String(firmado).toLowerCase()};request-id:pedido-1;ts:${ts};`).digest('hex');
  const r = await fetch(`http://127.0.0.1:${PUERTO}/api/mercadopago?data.id=${id}&type=order`, { method: 'POST', headers: { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': 'pedido-1' }, body: JSON.stringify({ type: 'order', data: { id: String(id) } }) });
  return r.status;
}

try {
  // Los precios
  const nada = () => false, de = l => id => l.includes(id);
  ok('cada pack trae 16 objetos que existen', Object.values(PACKS).every(l => l.length === 16 && new Set(l).size === 16 && l.every(id => OBJETOS[id])), PACKS);
  ok('sin nada propio, precio entero', Object.keys(PACKS).every(c => ofertaPack(c, nada).precio === VENTA.pack));
  for (const [q, l] of [['tres reacciones', ['enojo:muertos', 'risa:muertos', 'triste:muertos']], ['el imperio', ['civ:muertos']], ['el dado con figura', ['dado:muertos']]]) console.log(`     con ${q}: $${ofertaPack('muertos', de(l)).precio}`);
  ok('con el pack entero no se vende', ofertaPack('orcos', de(PACKS.orcos)).motivo === 'completo');
  ok('si falta muy poco no se vende', ofertaPack('orcos', id => id !== 'risa:orcos').motivo === 'poco');
  ok('nunca sube por tener algo', PACKS.elfos.every((_, i) => ofertaPack('elfos', de(PACKS.elfos.slice(0, i))).precio >= ofertaPack('elfos', de(PACKS.elfos.slice(0, i + 1))).precio));

  // Las cuentas
  await prender();
  const clave = 'solo-para-la-prueba';
  const A = (await api('alta', { alta: registro.match(/#alta=(\S+)/)[1], clave })).token;
  const nueva = async (usuario, mayor) => { const { alta } = await api('invitar', { usuario }, A), t = (await api('alta', { alta, clave })).token; await api('aceptar', { version: TERMINOS.version }, t); base(b => b.prepare('UPDATE usuarios SET mayor = ?, terminos = ?, correo = ? WHERE usuario = ?').run(mayor, TERMINOS.version, `${usuario}@prueba.example`, usuario)); return t; };
  const ana = await nueva('ana', 1), beto = await nueva('beto', 1), chico = await nueva('chico', 0), chicoNo = await nueva('sinmail', 1);
  base(b => b.prepare("UPDATE usuarios SET correo = NULL WHERE usuario = 'sinmail'").run());
  const yo = async t => (await api('yo', {}, t)).yo;

  // Un pack
  ok('la tienda muestra el precio', (await api('ofertas', {}, ana)).ofertas.packs.orcos.precio === VENTA.pack);
  const c = await api('pagar', { que: 'pack:orcos', precio: 1 }, ana), p0 = pedidos.at(-1);
  ok('abre el pago con el precio del servidor', c.enlace && p0.total_amount === '7500.00' && p0.items[0].unit_price === '7500.00' && p0.external_reference === c.ref && p0.type === 'online' && p0.processing_mode === 'manual' && llaves.at(-1) === c.ref, p0);
  ok('vuelve a la página', p0.config.online.success_url === `https://hextorium.com/?compra=${c.ref}` && p0.config.online.auto_return === 'approved', p0);
  ok('de la persona manda solo el mail', p0.payer.email === 'ana@prueba.example' && Object.keys(p0.payer).length === 1, p0);
  ok('tocar dos veces no arma dos compras', (await api('pagar', { que: 'pack:orcos' }, ana)).ref === c.ref);
  ok('sin pagar no se entrega', (await api('compra', { ref: c.ref }, ana)).estado === 'espera' && !(await yo(ana)).objetos.includes('civ:orcos'));
  ok('otro no ve esa compra', (await api('compra', { ref: c.ref }, beto)).s === 404);
  const p1 = pago(c.ref, VENTA.pack);
  ok('un aviso con otra firma no entra', await avisar(p1.id, { secreto: 'otra' }) === 401 && !(await yo(ana)).objetos.includes('civ:orcos'));
  ok('ni con la firma de otro pago', await avisar(p1.id, { firmado: 5 }) === 401);
  ok('el aviso bueno entrega', await avisar(p1.id) === 200 && PACKS.orcos.every((x => id => x.includes(id))((await yo(ana)).objetos)));
  await Promise.all([avisar(p1.id), avisar(p1.id), avisar(p1.id)]);
  ok('repetido no entrega de nuevo', !(await yo(ana)).repetidos.length, (await yo(ana)).repetidos);
  ok('queda en su historial', (await api('miscompras', {}, ana)).lista.map(x => x.estado).join() === 'pagada');
  ok('le llega el aviso', (await api('avisos', {}, ana)).lista.some(a => a.tipo === 'compra' && a.que === 'pack:orcos'));
  ok('no se vende dos veces', (await api('pagar', { que: 'pack:orcos' }, ana)).s === 409);

  // Devoluciones
  base(b => b.prepare("INSERT INTO repetidos (usuario, objeto, n) SELECT id, 'dado:orcos', 1 FROM usuarios WHERE usuario = 'ana'").run());
  base(b => b.prepare("UPDATE usuarios SET civ = 'orcos' WHERE usuario = 'ana'").run());
  p1.status = 'refunded'; await avisar(p1.id); await avisar(p1.id);
  { const y = await yo(ana); ok('devuelta: se retira el pack y queda lo que consiguió aparte', PACKS.orcos.filter(id => y.objetos.includes(id)).join() === 'dado:orcos' && !y.repetidos.length && y.civ === 'egipto', y); }
  p1.status = 'processed'; await avisar(p1.id);
  ok('una devuelta no se vuelve a entregar', !(await yo(ana)).objetos.includes('civ:orcos'));

  // Lo que no cierra
  const c2 = await api('pagar', { que: 'pack:elfos' }, beto); await avisar(pago(c2.ref, 100).id);
  ok('con otro monto no se entrega', !(await yo(beto)).objetos.includes('civ:elfos') && (await api('ventas', {}, A)).lista[0].estado === 'revisar');
  const c3 = await api('pagar', { que: 'pack:muertos' }, beto); await avisar(pago(c3.ref, VENTA.pack, { status: 'failed' }).id);
  ok('rechazado no se entrega', (await api('compra', { ref: c3.ref }, beto)).estado === 'anulada' && (await api('pagar', { que: 'pack:muertos' }, beto)).ref !== c3.ref);
  const c6 = await api('pagar', { que: 'cofres:1' }, chicoNo); ok('sin mail avisa que hace falta', c6.s === 409 && /mail/.test(c6.error), c6);
  ok('un aviso de un pago que no existe no rompe nada', await avisar('ORDNOEXISTE') === 200);
  caido = true;
  ok('si Mercado Pago no anda, avisa y no queda nada colgado', (await api('pagar', { que: 'cofres:5' }, beto)).s === 502 && !base(b => b.prepare("SELECT 1 FROM compras WHERE que = 'cofres:5'").get()));
  ok('si falla mientras avisa, pide que lo repita', await avisar(p1.id) >= 500);
  caido = false;

  // Cofres: se entregan al volver aunque el aviso no llegue, y hay tope por día
  const antes = (await yo(beto)).cofres, c4 = await api('pagar', { que: 'cofres:5' }, beto); pago(c4.ref, VENTA.cofres[5]);
  const v = await api('compra', { ref: c4.ref }, beto);
  ok('los cofres llegan al volver, sin aviso', v.estado === 'pagada' && v.yo.cofres === antes + 5, v);
  ok('con cinco comprados hoy, doce ya no', (await api('pagar', { que: 'cofres:12' }, beto)).s === 409 && (await api('ofertas', {}, beto)).ofertas.cofres.map(x => x.hoy).join() === 'true,true,false');
  ok('cantidades inventadas no', (await api('pagar', { que: 'cofres:2' }, beto)).s === 404 && (await api('pagar', { que: 'cofres:toString' }, beto)).s === 404 && (await api('pagar', { que: 'pack:constructor' }, beto)).s === 404);

  // Quién puede
  ok('menor de 18 no compra', (await api('pagar', { que: 'pack:orcos' }, chico)).s === 403);
  ok('sin sesión no compra', (await api('pagar', { que: 'pack:orcos' })).s === 401);
  ok('las ventas son solo del administrador', (await api('ventas', {}, ana)).s === 403);
  ok('la compra queda si borra la cuenta, sin su nombre', (await api('borrar', { confirma: 'borrar', clave }, beto)).s === 200 && (await api('ventas', {}, A)).lista.some(x => x.que === 'cofres:5' && x.estado === 'pagada' && x.quien === null));
  await apagar();

  await prender({ COMPRAS: 'admins', VENTA_COFRES: '' });
  ok('en prueba, un jugador no ve ni compra nada', (await api('ofertas', {}, ana)).ofertas === null && (await api('pagar', { que: 'pack:orcos' }, ana)).s === 403 && !(await yo(ana)).compras);
  const of = (await api('ofertas', {}, A)).ofertas;
  ok('el administrador sí, con lo suyo de verdad', of.prueba && of.packs.orcos.precio === VENTA.pack && of.cofres === null, of);
  base(b => b.prepare("UPDATE usuarios SET mayor = 1, correo = 'admin@prueba.example', terminos = ? WHERE rol = 'admin'").run(TERMINOS.version));
  const c5 = await api('pagar', { que: 'pack:orcos' }, A); await avisar(pago(c5.ref, VENTA.pack).id);
  ok('y su compra se entrega', (await api('compra', { ref: c5.ref }, A)).estado === 'pagada', c5);
  await apagar();

  await prender({ MERCADOPAGO_TOKEN: '', MERCADOPAGO_FIRMA: '' });
  ok('sin claves todo está cerrado', (await api('ofertas', {}, A)).ofertas === null && (await api('pagar', { que: 'pack:elfos' }, A)).s === 403 && await avisar(p1.id) === 404);
  ok('las claves no salen en el registro', !/token-de-prueba|firma-de-prueba/.test(registro));
} catch (e) { mal++; console.error(e, registro.slice(-1500)); }
finally { srv.kill(); mp.close(); await esp(300); fs.rmSync(dir, { recursive: true, force: true }); console.log(mal ? `\n${mal} MAL` : '\nTodo bien'); process.exit(mal ? 1 : 0); }
