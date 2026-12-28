// Compras con dinero, por Mercado Pago (Checkout Pro, con su API de Orders). Cada compra es una orden de ellos. La persona paga en la página de ellos: acá nunca se ve una tarjeta.
// Se prende con variables del servidor. Sin las dos primeras no se vende nada, y la tienda dice que todavía no está disponible.
//   MERCADOPAGO_TOKEN: el Access Token de la aplicación. Es secreto.
//   MERCADOPAGO_FIRMA: la clave secreta de los avisos (Webhooks). Es secreta.
//   COMPRAS: "admins" (para probar: solo compran los administradores) o "todos". Con cuentas de prueba tiene que ser "admins": una orden no dice si la plata es de verdad. Con cualquier otra cosa, cerradas.
//   VENTA_COFRES: "si" para vender también cofres.
//
// Una compra se entrega una sola vez y solo cuando Mercado Pago, preguntado desde acá, dice que esa orden está pagada.
// Lo que trae el aviso o la dirección de vuelta no alcanza: es apenas la señal para ir a preguntar.
// Para devolver la plata se usa el panel de Mercado Pago: llega el aviso y acá se retira lo entregado.

import crypto from 'node:crypto';
import { OBJETOS } from '../src/juego/catalogo.js';
import { VENTA, PACKS, ofertaPack } from '../src/juego/venta.js';
import { TERMINOS } from '../src/juego/terminos.js';

const E = process.env, DIA = 24 * 3600 * 1000;
const API = E.MERCADOPAGO_API || 'https://api.mercadopago.com';
// Falta escribir en los términos cómo son las compras: hasta entonces solo compran los administradores. Las pruebas, con su Mercado Pago de mentira, no esperan.
const FALTAN = TERMINOS.version < VENTA.terminos && !E.MERCADOPAGO_API;
// Cuánto tiempo sirve el enlace de pago, y hasta cuándo se pregunta por una compra que quedó esperando (en efectivo se puede pagar días después).
const DURA = DIA, ESPERA = 10 * DIA, CADA = 5 * 60 * 1000;
// Las ya pagadas se vuelven a mirar una vez por día, por si se devolvió la plata y el aviso no llegó.
const VUELVE = 60 * DIA;

// que: "pack:orcos" o "cofres:5". lista: los objetos que se pagaron. entregado: qué se dio y si era nuevo o repetido.
// pago: el número de la orden en Mercado Pago. estado: espera, pagada, anulada (venció o falló), devuelta o revisar (se cobró y no se pudo entregar).
// Si alguien borra su cuenta la compra queda, sin su nombre, para las cuentas del negocio.
export const TABLA_COMPRAS = `
  CREATE TABLE IF NOT EXISTS compras (
    id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, usuario INTEGER REFERENCES usuarios(id) ON DELETE SET NULL, que TEXT NOT NULL, lista TEXT NOT NULL, precio INTEGER NOT NULL,
    estado TEXT NOT NULL DEFAULT 'espera', enlace TEXT, pago TEXT UNIQUE, entregado TEXT, cuando INTEGER NOT NULL, cerrada INTEGER, mirada INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS compras_usuario ON compras (usuario, id);
  CREATE INDEX IF NOT EXISTS compras_estado ON compras (estado, mirada);`;

// La firma del aviso, igual que la arma su biblioteca oficial (sdk-nodejs, src/utils/webhook).
export function firmaVale({ firma, pedido, id, secreto }) {
  const partes = Object.fromEntries(String(firma || '').split(',').map(x => { const i = x.indexOf('='); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }));
  if (!secreto || !/^\d+$/.test(partes.ts || '') || !partes.v1) return false;
  // El número va en minúsculas, dice su documentación; su biblioteca lo usa tal cual llega. Sirve cualquiera de las dos.
  return [...new Set([String(id || '').toLowerCase(), String(id || '')])].some(x => firmaDe(x, pedido, partes.ts, secreto, partes.v1));
}
function firmaDe(id, pedido, ts, secreto, v1) {
  const texto = `${id ? `id:${id};` : ''}${pedido ? `request-id:${pedido};` : ''}ts:${ts};`;
  const a = Buffer.from(crypto.createHmac('sha256', secreto).update(texto).digest('hex')), b = Buffer.from(v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ganados(id): los objetos que son de esa cuenta de verdad. apagados(), retirados(): los que están fuera del mercado, por ahora o para siempre.
export function crearPagos({ q, junto, falla, frenado, anotar, porId, ganados, apagados, retirados, dar, mover, sumarCofres, avisar }) {
  const hay = () => !!(E.MERCADOPAGO_TOKEN && E.MERCADOPAGO_FIRMA), modo = () => (!hay() || !['admins', 'todos'].includes(E.COMPRAS) ? null : FALTAN ? 'admins' : E.COMPRAS);
  const puede = u => modo() === 'todos' || (modo() === 'admins' && u.rol === 'admin'), hayCofres = () => E.VENTA_COFRES === 'si';

  async function llamar(ruta, cuerpo, llave) {
    const r = await fetch(API + ruta, { method: cuerpo ? 'POST' : 'GET', signal: AbortSignal.timeout(12000), headers: { Authorization: `Bearer ${E.MERCADOPAGO_TOKEN}`, ...(cuerpo ? { 'Content-Type': 'application/json', 'X-Idempotency-Key': llave } : {}) }, body: cuerpo && JSON.stringify(cuerpo) });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`Mercado Pago: ${ruta.split('?')[0]} ${r.status} ${(await r.text()).slice(0, 200)}`);
    return r.json();
  }

  const compradosHoy = id => q("SELECT que FROM compras WHERE usuario = ? AND que LIKE 'cofres:%' AND estado = 'pagada' AND cerrada > ?").all(id, Date.now() - DIA).reduce((s, c) => s + Number(c.que.slice(7)), 0);
  const packPara = (id, civ) => { const suyos = new Set(ganados(id)), no = apagados(); return ofertaPack(civ, x => suyos.has(x), x => no.has(x)); };
  // Lo que ve cada uno en la tienda, con su precio.
  function ofertas(u) {
    if (!puede(u)) return null;
    const quedan = Math.max(0, VENTA.tope - compradosHoy(u.id));
    return { prueba: modo() !== 'todos', lista: VENTA.pack, packs: Object.fromEntries(Object.keys(PACKS).map(civ => [civ, packPara(u.id, civ)])), cofres: hayCofres() ? Object.entries(VENTA.cofres).map(([n, precio]) => ({ n: Number(n), precio, hoy: Number(n) <= quedan })) : null };
  }
  function pedido(u, que) {
    const [clase, cual] = String(que ?? '').split(':');
    if (clase === 'pack' && Object.hasOwn(PACKS, cual)) {
      const o = packPara(u.id, cual); if (o.motivo) falla(409, { completo: 'Ya tenés todo lo que trae este pack.', apagado: 'Este pack no está disponible por ahora.', poco: 'Te falta muy poco para completarlo: conviene crearlo con polvo.' }[o.motivo]);
      return { que: `pack:${cual}`, titulo: `Hextorium: pack de ${{ orcos: 'Brugash', muertos: 'Nekraal', elfos: 'Thalendir' }[cual]}`, lista: o.lista, precio: o.precio };
    }
    if (clase === 'cofres' && hayCofres() && Object.hasOwn(VENTA.cofres, cual)) {
      if (compradosHoy(u.id) + Number(cual) > VENTA.tope) falla(409, `Se pueden comprar hasta ${VENTA.tope} cofres por día.`);
      return { que: `cofres:${cual}`, titulo: `Hextorium: ${cual === '1' ? '1 cofre' : `${cual} cofres`}`, lista: [], precio: VENTA.cofres[cual] };
    }
    return falla(404, 'Eso no está a la venta.');
  }
  // Arma la compra y devuelve la dirección donde se paga. sitio: a dónde vuelve después.
  async function pagar(u, d, sitio) {
    if (!puede(u)) falla(403, 'Las compras todavía no están disponibles.');
    if (u.terminos < TERMINOS.version || u.mayor === null) falla(409, 'Antes de comprar hay que aceptar los términos. Recargá la página.');
    if (!u.mayor) falla(403, 'Las compras son solo para mayores de 18 años.');
    if (!u.correo) falla(409, 'Para comprar hace falta un mail: Mercado Pago lo pide y te manda ahí el comprobante. Agregalo en Ajustes, en Acceso.');
    const p = pedido(u, d.que), k = `pagar ${u.id}`, lista = JSON.stringify(p.lista);
    // Quien vuelve atrás y toca de nuevo sigue con la misma, así no puede pagar dos.
    const ya = q("SELECT ref, enlace FROM compras WHERE usuario = ? AND que = ? AND lista = ? AND precio = ? AND estado = 'espera' AND enlace IS NOT NULL AND cuando > ? ORDER BY id DESC").get(u.id, p.que, lista, p.precio, Date.now() - DURA / 2);
    if (ya) return { enlace: ya.enlace, ref: ya.ref };
    if (frenado(k, 10)) falla(429, 'Demasiados intentos. Probá de nuevo en unos minutos.');
    anotar(k);
    const ref = crypto.randomBytes(18).toString('hex'), vuelta = `${sitio}/?compra=${ref}`;
    q('INSERT INTO compras (ref, usuario, que, lista, precio, cuando) VALUES (?, ?, ?, ?, ?, ?)').run(ref, u.id, p.que, lista, p.precio, Date.now());
    try {
      const monto = p.precio.toFixed(2), r = await llamar('/v1/orders', {
        type: 'online', processing_mode: 'manual', total_amount: monto, external_reference: ref, expiration_time: 'P1D', payer: { email: u.correo },
        items: [{ title: p.titulo, quantity: 1, unit_price: monto, external_code: p.que.replace(':', '-') }],
        config: { statement_descriptor: 'HEXTORIUM', ...(sitio.startsWith('https://') ? { online: { success_url: vuelta, pending_url: vuelta, failure_url: vuelta, auto_return: 'approved' } } : {}) }, // solo aceptan https
      }, ref);
      if (!r || typeof r.checkout_url !== 'string' || typeof r.id !== 'string') throw new Error('Mercado Pago: la compra volvió sin enlace');
      q('UPDATE compras SET enlace = ?, pago = ? WHERE ref = ?').run(r.checkout_url, r.id, ref);
      return { enlace: r.checkout_url, ref };
    } catch (e) { q('DELETE FROM compras WHERE ref = ?').run(ref); console.error(e.message); return falla(502, 'No pudimos abrir Mercado Pago. No se cobró nada. Probá de nuevo en un rato.'); }
  }

  function entregar(c) {
    if (c.que.startsWith('cofres:')) { const n = Number(c.que.slice(7)); sumarCofres(c.usuario); q('UPDATE usuarios SET cofres = cofres + ? WHERE id = ?').run(n, c.usuario); return { cofres: n }; }
    const fuera = retirados(), r = { nuevos: [], repetidos: [], polvo: 0 };
    for (const id of JSON.parse(c.lista)) {
      const o = Object.hasOwn(OBJETOS, id) ? OBJETOS[id] : null; if (!o) continue;
      if (fuera.has(id)) { r.polvo += o.precio; mover(c.usuario, o.precio, 'retiro', id); } // se retiró mientras pagaba: lo que cuesta crearlo
      else if (dar(c.usuario, id, 'dinero')) r.nuevos.push(id);
      else { q('INSERT INTO repetidos (usuario, objeto, n) VALUES (?, ?, 1) ON CONFLICT (usuario, objeto) DO UPDATE SET n = n + 1').run(c.usuario, id); r.repetidos.push(id); }
    }
    return r;
  }
  const sacarRepetido = (usuario, id) => { const s = q('UPDATE repetidos SET n = n - 1 WHERE usuario = ? AND objeto = ?').run(usuario, id).changes; q('DELETE FROM repetidos WHERE usuario = ? AND objeto = ? AND n < 1').run(usuario, id); return s; };
  // Se devolvió la plata: se va lo que trajo la compra. Si consiguió otra copia por su cuenta, se queda con esa.
  function quitar(c) {
    if (!c.usuario) return;
    const e = JSON.parse(c.entregado || '{}');
    if (e.cofres) { q('UPDATE usuarios SET cofres = MAX(0, cofres - ?) WHERE id = ?').run(e.cofres, c.usuario); return; }
    for (const id of e.repetidos || []) sacarRepetido(c.usuario, id);
    for (const id of e.nuevos || []) if (!sacarRepetido(c.usuario, id)) {
      q("DELETE FROM objetos WHERE usuario = ? AND objeto = ? AND origen = 'dinero'").run(c.usuario, id);
      if (id.startsWith('civ:')) q("UPDATE usuarios SET civ = 'egipto' WHERE id = ? AND civ = ?").run(c.usuario, id.slice(4));
    }
  }
  // Aplica lo que Mercado Pago dice de una orden. Se puede repetir cuantas veces haga falta.
  function aplicar(o) {
    junto(() => {
      const c = q('SELECT * FROM compras WHERE pago = ?').get(String(o.id)); if (!c || o.external_reference !== c.ref) return;
      const cerrar = (estado, entregado = null) => q('UPDATE compras SET estado = ?, entregado = COALESCE(?, entregado), cerrada = ? WHERE id = ?').run(estado, entregado && JSON.stringify(entregado), Date.now(), c.id);
      const sinpagar = ['espera', 'anulada'].includes(c.estado);
      if (o.status === 'processed') {
        if (!sinpagar) return;
        const mal = !c.usuario || !porId(c.usuario) ? 'la cuenta ya no existe' : o.currency !== 'ARS' || Number(o.total_amount) !== c.precio || !(Number(o.total_paid_amount) >= c.precio) ? 'el monto no coincide' : null;
        if (mal) { cerrar('revisar'); console.error(`Compras: la ${c.id} no se entregó, ${mal}. Orden ${c.pago}.`); return; }
        cerrar('pagada', entregar(c)); avisar(c.usuario, 'compra', { que: c.que });
        console.log(`Compras: la ${c.id} (${c.que}) quedó pagada y entregada.`);
      } else if (['refunded', 'charged_back'].includes(o.status)) {
        if (c.estado === 'devuelta') return;
        if (c.estado === 'pagada') { quitar(c); if (c.usuario) avisar(c.usuario, 'compra', { que: c.que, devuelta: true }); }
        cerrar('devuelta');
      } else if (['canceled', 'expired', 'failed'].includes(o.status) && c.estado === 'espera') cerrar('anulada');
    });
  }
  // Pregunta por una compra.
  async function mirar(c) {
    q('UPDATE compras SET mirada = ? WHERE id = ?').run(Date.now(), c.id);
    const o = c.pago && await llamar(`/v1/orders/${encodeURIComponent(c.pago)}`); if (o) aplicar(o);
  }
  // Cómo va una compra propia, al volver de pagar.
  async function ver(u, ref) {
    const leer = () => q('SELECT * FROM compras WHERE ref = ? AND usuario = ?').get(String(ref ?? '').slice(0, 64), u.id);
    let c = leer() || falla(404, 'No encontramos esa compra.');
    if (c.estado === 'espera' && hay() && Date.now() - c.mirada > 2500) { try { await mirar(c); } catch (e) { console.error(e.message); } c = leer(); }
    return { estado: c.estado, que: c.que, precio: c.precio, entregado: c.entregado ? JSON.parse(c.entregado) : null };
  }
  // El aviso de Mercado Pago. Hay que contestarle rápido; si algo falla de este lado se contesta mal y lo vuelve a mandar.
  async function aviso(url, cabeceras) {
    if (!hay()) falla(404, 'No existe.');
    const p = new URL(url, 'http://x').searchParams, id = p.get('data.id') || '';
    if (!firmaVale({ firma: cabeceras['x-signature'], pedido: cabeceras['x-request-id'], id, secreto: E.MERCADOPAGO_FIRMA })) { console.error('Compras: llegó un aviso con una firma que no vale.'); falla(401, 'La firma no coincide.'); }
    const c = id && q('SELECT * FROM compras WHERE lower(pago) = lower(?)').get(id.slice(0, 80)); if (c) await mirar(c); // lo que no es de acá no interesa
    return {};
  }
  // Cada tanto se repasan las que siguen esperando, y una vez por día las pagadas: primero las que hace más que no se miran.
  let reloj = null, repasando = false;
  async function repasar() {
    if (!hay() || repasando) return;
    repasando = true;
    try { for (const c of q("SELECT * FROM compras WHERE (estado = 'espera' AND cuando > ?) OR (estado = 'pagada' AND cerrada > ? AND mirada < ?) ORDER BY mirada LIMIT 20").all(Date.now() - ESPERA, Date.now() - VUELVE, Date.now() - DIA)) await mirar(c); } catch (e) { console.error(e.message); } finally { repasando = false; }
  }

  const fila = c => ({ que: c.que, precio: c.precio, estado: c.estado, cuando: c.cuando });
  return {
    puede, ofertas, pagar, ver, aviso,
    suyas: id => q("SELECT * FROM compras WHERE usuario = ? AND estado NOT IN ('espera', 'anulada') ORDER BY id DESC LIMIT 50").all(id).map(fila),
    // Para el administrador: lo último, y lo cobrado en total.
    todas: () => ({ modo: modo(), cofres: hayCofres(), cobrado: q("SELECT COALESCE(SUM(precio), 0) AS n FROM compras WHERE estado = 'pagada'").get().n, lista: q("SELECT c.*, u.usuario AS quien FROM compras c LEFT JOIN usuarios u ON u.id = c.usuario ORDER BY c.estado <> 'revisar', c.id DESC LIMIT 60").all().map(c => ({ ...fila(c), id: c.id, quien: c.quien, pago: c.pago })) }),
    arrancar() { if (!hay()) return; console.log(`Compras: Mercado Pago configurado, ${{ admins: 'solo para administradores', todos: 'abiertas a todos' }[modo()] || 'cerradas'}.`); if (FALTAN && E.COMPRAS === 'todos') console.log('Compras: no se abren a todos hasta que los términos las expliquen.'); reloj = setInterval(repasar, CADA); reloj.unref(); },
    parar() { clearInterval(reloj); },
  };
}
