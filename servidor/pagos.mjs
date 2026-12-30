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
import { OBJETOS, RAREZAS } from '../src/juego/catalogo.js';
import { VENTA, PACKS, ofertaPack } from '../src/juego/venta.js';
import { TERMINOS } from '../src/juego/terminos.js';

const E = process.env, DIA = 24 * 3600 * 1000;
const API = E.MERCADOPAGO_API || 'https://api.mercadopago.com';
// Mientras los términos no expliquen las compras solo compran los administradores. Las pruebas, con su Mercado Pago de mentira, no esperan.
const FALTAN = TERMINOS.version < VENTA.terminos && !E.MERCADOPAGO_API;
// Cuánto tiempo sirve el enlace de pago, y hasta cuándo se pregunta por una compra que quedó esperando (en efectivo se puede pagar días después).
const DURA = DIA, ESPERA = 10 * DIA, CADA = 5 * 60 * 1000;
// Las ya pagadas se vuelven a mirar una vez por día, por si se devolvió la plata y el aviso no llegó.
const VUELVE = 60 * DIA;
// Los días para arrepentirse que dicen los términos, y uno más porque se cuentan enteros.
const ARREPENTIRSE = (VENTA.arrepentirse + 1) * DIA;

// que: "pack:orcos" o "cofres:5". lista: los objetos que se pagaron. entregado: qué se dio y si era nuevo o repetido.
// pago: el número de la orden en Mercado Pago. estado: espera, pagada, anulada (venció o falló), devuelta o revisar (se cobró y no se pudo entregar).
// abiertos: cada cofre que se abrió y qué salió. compra: con cuál se pagó, o vacío si era gratis. Sirve para el registro de cada uno y para saber qué retirar si se devuelve.
// arrepentimientos: lo que llega por el botón de arrepentimiento, con el código que se le dio a la persona. hecho: cuándo se resolvió.
// Si alguien borra su cuenta la compra queda, sin su nombre, para las cuentas del negocio.
export const TABLA_COMPRAS = `
  CREATE TABLE IF NOT EXISTS compras (
    id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, usuario INTEGER REFERENCES usuarios(id) ON DELETE SET NULL, que TEXT NOT NULL, lista TEXT NOT NULL, precio INTEGER NOT NULL,
    estado TEXT NOT NULL DEFAULT 'espera', enlace TEXT, pago TEXT UNIQUE, entregado TEXT, cuando INTEGER NOT NULL, cerrada INTEGER, mirada INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS compras_usuario ON compras (usuario, id);
  CREATE INDEX IF NOT EXISTS compras_estado ON compras (estado, mirada);
  CREATE TABLE IF NOT EXISTS abiertos (id INTEGER PRIMARY KEY, usuario INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, compra INTEGER REFERENCES compras(id) ON DELETE SET NULL, salen TEXT NOT NULL, cuando INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS abiertos_usuario ON abiertos (usuario, id);
  CREATE INDEX IF NOT EXISTS abiertos_compra ON abiertos (compra);
  CREATE TABLE IF NOT EXISTS arrepentimientos (id INTEGER PRIMARY KEY, codigo TEXT NOT NULL UNIQUE, correo TEXT NOT NULL, nota TEXT NOT NULL DEFAULT '', usuario INTEGER REFERENCES usuarios(id) ON DELETE SET NULL, compra INTEGER REFERENCES compras(id) ON DELETE SET NULL, cuando INTEGER NOT NULL, hecho INTEGER);`;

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
        config: { statement_descriptor: 'HEXTORIUM', payment_method: { max_installments: 1 }, // en un solo pago, sin cuotas
          ...(sitio.startsWith('https://') ? { online: { success_url: vuelta, pending_url: vuelta, failure_url: vuelta, auto_return: 'approved' } } : {}) }, // solo aceptan https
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
    if (e.cofres) {
      const suyos = q('SELECT salen FROM abiertos WHERE compra = ?').all(c.id).map(x => JSON.parse(x.salen)), salio = suyos.flat();
      q('UPDATE usuarios SET cofres = MAX(0, cofres - ?) WHERE id = ?').run(Math.max(0, e.cofres - suyos.length), c.usuario);
      return sacarTodo(c.usuario, salio.filter(o => o.nuevo).map(o => o.id), salio.filter(o => !o.nuevo).map(o => o.id), 'cofre');
    }
    sacarTodo(c.usuario, e.nuevos || [], e.repetidos || [], 'dinero');
  }
  // Primero los repetidos y después los que eran nuevos. Lo que ya no está porque se convirtió o se retiró del juego se descuenta en polvo, sin bajar de cero.
  function sacarTodo(usuario, nuevos, repetidos, origen) {
    const cobrar = (id, polvo) => { const n = Math.min(porId(usuario).hexans, polvo); if (n > 0) mover(usuario, -n, 'devuelta', id); };
    for (const id of repetidos) if (!sacarRepetido(usuario, id) && Object.hasOwn(OBJETOS, id)) cobrar(id, RAREZAS[OBJETOS[id].rareza].repetido);
    for (const id of nuevos) if (!sacarRepetido(usuario, id)) {
      if (!q('DELETE FROM objetos WHERE usuario = ? AND objeto = ? AND origen = ?').run(usuario, id, origen).changes) { if (Object.hasOwn(OBJETOS, id)) cobrar(id, OBJETOS[id].precio); continue; }
      if (id.startsWith('civ:')) q("UPDATE usuarios SET civ = 'egipto' WHERE id = ? AND civ = ?").run(usuario, id.slice(4));
    }
  }
  // ---- Registro de cofres abiertos
  // Un cofre abierto no se devuelve: si no, se podría comprar, mirar qué salió, devolver y probar de nuevo sin gastar. Con uno abierto, toda esa compra queda firme.
  const abiertosDe = compra => q('SELECT COUNT(*) AS n FROM abiertos WHERE compra = ?').get(compra).n;
  // De qué compra sale el que se abre. Primero se gastan los gratis, para que lo pagado siga cerrado mientras se pueda. habia: cuántos tenía.
  // Los que están en un pedido de devolución quedan quietos hasta que se resuelva: si no, se abrirían mientras tanto.
  function deCompra(usuario, habia) {
    const l = q("SELECT c.id, c.entregado, (SELECT COUNT(*) FROM abiertos a WHERE a.compra = c.id) AS abrio, EXISTS (SELECT 1 FROM arrepentimientos r WHERE r.compra = c.id AND r.hecho IS NULL) AS quieta FROM compras c WHERE c.usuario = ? AND c.estado = 'pagada' AND c.que LIKE 'cofres:%' ORDER BY c.id").all(usuario)
      .map(c => ({ id: c.id, quieta: c.quieta, faltan: ((JSON.parse(c.entregado || '{}').cofres) || 0) - c.abrio })).filter(c => c.faltan > 0);
    const suma = x => x.reduce((s, c) => s + c.faltan, 0), libres = l.filter(c => !c.quieta), quedan = habia - suma(l.filter(c => c.quieta));
    if (quedan < 1) falla(409, 'Los cofres que te quedan están en un pedido de devolución. No se pueden abrir hasta que se resuelva.');
    return libres.length && quedan <= suma(libres) ? libres[0].id : null;
  }
  const PAGINA = 20;
  function abiertos(usuario, antes) {
    const l = q("SELECT a.id, a.salen, a.cuando, c.estado FROM abiertos a LEFT JOIN compras c ON c.id = a.compra WHERE a.usuario = ? AND a.id < ? ORDER BY a.id DESC LIMIT ?").all(usuario, Number.isInteger(antes) && antes > 0 ? antes : Number.MAX_SAFE_INTEGER, PAGINA + 1);
    return { total: q('SELECT COUNT(*) AS n FROM abiertos WHERE usuario = ?').get(usuario).n, mas: l.length > PAGINA, lista: l.slice(0, PAGINA).map(a => ({ id: a.id, cuando: a.cuando, salen: JSON.parse(a.salen), pago: !!a.estado, devuelto: a.estado === 'devuelta' })) };
  }

  // ---- Botón de arrepentimiento (Disposición 954/2025): sin registrarse ni otro trámite, y con un código que se muestra en el momento.
  // u: quien lo pide, si entró a su cuenta. La plata la devuelve una persona, desde Mercado Pago.
  function arrepentir(d, u, ip, correoDe) {
    const correo = correoDe(d.correo) || falla(400, 'Escribí un mail válido, para poder contestarte.'), k = `arrepentir ${ip}`;
    const c = u && d.compra ? q('SELECT id FROM compras WHERE ref = ? AND usuario = ?').get(String(d.compra).slice(0, 64), u.id) || falla(404, 'No encontramos esa compra.') : null;
    const ya = c && q('SELECT codigo FROM arrepentimientos WHERE compra = ? AND hecho IS NULL').get(c.id); if (ya) return { codigo: ya.codigo };
    if (c && abiertosDe(c.id)) falla(409, 'Ya abriste cofres de esta compra, así que no se puede devolver.');
    if (frenado(k, 10)) falla(429, 'Mandaste varios pedidos. Probá de nuevo en unos minutos.');
    anotar(k);
    const codigo = `ARR-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    q('INSERT INTO arrepentimientos (codigo, correo, nota, usuario, compra, cuando) VALUES (?, ?, ?, ?, ?, ?)').run(codigo, correo, String(d.nota ?? '').replace(/\s+/g, ' ').trim().slice(0, 300), u ? u.id : null, c && c.id, Date.now());
    for (const a of q("SELECT id FROM usuarios WHERE rol = 'admin' AND activo = 1").all()) avisar(a.id, 'arrepentimiento', { codigo });
    console.log(`Compras: llegó un pedido de arrepentimiento, ${codigo}.`);
    return { codigo };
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
        cerrar('devuelta'); q('UPDATE arrepentimientos SET hecho = ? WHERE compra = ? AND hecho IS NULL').run(Date.now(), c.id);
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
    puede, ofertas, pagar, ver, aviso, abiertos, arrepentir, vendiendo: () => modo() === 'todos',
    // Anota un cofre abierto. habia: cuántos tenía antes. gasto: si salió de los suyos (los de prueba de un administrador no).
    abrio(usuario, salen, habia, gasto) { q('INSERT INTO abiertos (usuario, compra, salen, cuando) VALUES (?, ?, ?, ?)').run(usuario, gasto ? deCompra(usuario, habia) : null, JSON.stringify(salen), Date.now()); },
    resolver(id) { q('UPDATE arrepentimientos SET hecho = ? WHERE id = ? AND hecho IS NULL').run(Date.now(), id); },
    suyas: id => q("SELECT * FROM compras WHERE usuario = ? AND estado NOT IN ('espera', 'anulada') ORDER BY id DESC LIMIT 50").all(id).map(c => ({ ...fila(c), ref: c.ref, arrepiente: c.estado === 'pagada' && Date.now() - c.cerrada < ARREPENTIRSE && !abiertosDe(c.id), abierta: c.estado === 'pagada' && abiertosDe(c.id) > 0, pedido: (q('SELECT codigo FROM arrepentimientos WHERE compra = ? AND hecho IS NULL').get(c.id) || {}).codigo || null })),
    // Para el administrador: lo último, y lo cobrado en total.
    todas: () => ({ modo: modo(), cofres: hayCofres(), cobrado: q("SELECT COALESCE(SUM(precio), 0) AS n FROM compras WHERE estado = 'pagada'").get().n, lista: q("SELECT c.*, u.usuario AS quien FROM compras c LEFT JOIN usuarios u ON u.id = c.usuario ORDER BY c.estado <> 'revisar', c.id DESC LIMIT 60").all().map(c => ({ ...fila(c), id: c.id, quien: c.quien, pago: c.pago, ...(c.que.startsWith('cofres:') ? { abrio: q('SELECT COUNT(*) AS n FROM abiertos WHERE compra = ?').get(c.id).n } : {}) })),
      arrepentidos: q('SELECT a.id, a.codigo, a.correo, a.nota, a.cuando, a.hecho, u.usuario AS quien, c.que, c.pago FROM arrepentimientos a LEFT JOIN usuarios u ON u.id = a.usuario LEFT JOIN compras c ON c.id = a.compra ORDER BY a.hecho IS NOT NULL, a.id DESC LIMIT 40').all() }),
    arrancar() { if (!hay()) return; console.log(`Compras: Mercado Pago configurado, ${{ admins: 'solo para administradores', todos: 'abiertas a todos' }[modo()] || 'cerradas'}.`); if (FALTAN && E.COMPRAS === 'todos') console.log('Compras: no se abren a todos hasta que los términos las expliquen.'); reloj = setInterval(repasar, CADA); reloj.unref(); },
    parar() { clearInterval(reloj); },
  };
}
