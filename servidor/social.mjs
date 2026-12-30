// Amigos y avisos. Vive en la misma base que las cuentas; "crearSocial" recibe de cuentas.mjs lo que necesita.

export const TABLAS_SOCIAL = `
  CREATE TABLE IF NOT EXISTS amistades (de INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, a INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, estado INTEGER NOT NULL DEFAULT 0, cuando INTEGER NOT NULL, PRIMARY KEY (de, a));
  CREATE INDEX IF NOT EXISTS amistades_a ON amistades (a);
  CREATE TABLE IF NOT EXISTS avisos (id INTEGER PRIMARY KEY, usuario INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, de INTEGER REFERENCES usuarios(id) ON DELETE CASCADE, tipo TEXT NOT NULL, datos TEXT NOT NULL DEFAULT '{}', cuando INTEGER NOT NULL, visto INTEGER NOT NULL DEFAULT 0);
  CREATE INDEX IF NOT EXISTS avisos_usuario ON avisos (usuario, id);
  CREATE TABLE IF NOT EXISTS novedades (cual TEXT PRIMARY KEY, cuando INTEGER NOT NULL);`;
// Lo nuevo del juego que se les avisa, una sola vez, a quienes entraron en los últimos 30 días. El texto está en src/cuenta.js.
const NOVEDADES = ['dados', 'invita', 'detres'], RECIENTE = 30 * 24 * 3600 * 1000;
// amistades, estado. 0: pedida. 1: son amigos. 2: no la quiso; quien la pidió la sigue viendo como enviada. 3: igual, pero además la retiró; si la repite vuelve a 2, sin molestar a nadie.
const PEDIDA = 0, AMIGOS = 1, NO = 2, RETIRADA = 3;
const MAX_AVISOS = 40, DURA_SALA = 30 * 60 * 1000, EN_LINEA = 60 * 1000;

export function crearSocial({ q, junto, falla, frenado, anotar, conRetrato, LISTA }) {
  // Lo que saben las salas: dónde está cada uno, si una sala sigue abierta y cómo avisar al instante. Se conecta al arrancar.
  let salas = { estado: () => null, hay: () => false, empujar: () => {}, curso: () => null };
  const vistos = new Map(); // la última vez que cada cuenta pidió algo
  const quien = usuario => (typeof usuario === 'string' && q(`SELECT id, usuario, nombre FROM usuarios WHERE usuario = ? AND activo = 1 AND ${LISTA}`).get(usuario.slice(0, 40))) || falla(404, 'No encontramos a ese jugador.');
  const entre = (a, b) => q('SELECT * FROM amistades WHERE (de = ?1 AND a = ?2) OR (de = ?2 AND a = ?1) ORDER BY estado = 1 DESC').all(a, b);
  // Lo que eligió mostrar: '' (disponible), 'ocupado', 'meditando' (como ocupado, solo de los administradores) u 'oculto', que para los demás es igual a no estar conectado.
  const presencia = id => { const u = q('SELECT presencia, rol FROM usuarios WHERE id = ?').get(id); return !u ? '' : u.presencia === 'meditando' && u.rol !== 'admin' ? 'ocupado' : u.presencia; };
  function estadoDe(id) {
    const e = salas.estado(id) || (Date.now() - (vistos.get(id) || 0) < EN_LINEA ? 'linea' : null), p = e && presencia(id);
    return p === 'oculto' ? null : p && e !== 'partida' ? p : e;
  }
  // Qué es otro jugador para uno: 'yo', 'amigos', 'enviada', 'recibida' o null.
  function lazo(yo, otro) {
    if (yo === otro) return 'yo';
    const l = entre(yo, otro);
    if (l.some(x => x.estado === AMIGOS)) return 'amigos';
    if (l.some(x => x.a === yo && x.estado === PEDIDA)) return 'recibida';
    return l.some(x => x.de === yo && x.estado !== RETIRADA) ? 'enviada' : null;
  }
  function avisar(usuario, tipo, datos = {}, de = null) {
    // De la misma persona y por lo mismo queda solo el último.
    if (de) q('DELETE FROM avisos WHERE usuario = ? AND de = ? AND tipo = ?').run(usuario, de, tipo);
    q('INSERT INTO avisos (usuario, de, tipo, datos, cuando) VALUES (?, ?, ?, ?, ?)').run(usuario, de, tipo, JSON.stringify(datos), Date.now());
    q('DELETE FROM avisos WHERE usuario = ?1 AND id NOT IN (SELECT id FROM avisos WHERE usuario = ?1 ORDER BY id DESC LIMIT ?2)').run(usuario, MAX_AVISOS);
    salas.empujar(usuario);
  }
  // Algo bueno que le pasó a alguien, para sus amigos: 'logro' o 'legendario', con cuáles. Lo que un amigo todavía no leyó se junta en un solo aviso.
  function contarAmigos(id, tipo, cuales) {
    if (presencia(id) === 'oculto') return; // un aviso recién llegado diría que está
    for (const { a } of q('SELECT CASE WHEN de = ?1 THEN a ELSE de END AS a FROM amistades WHERE estado = 1 AND (de = ?1 OR a = ?1)').all(id)) {
      const sinleer = q('SELECT datos FROM avisos WHERE usuario = ? AND de = ? AND tipo = ? AND visto = 0').get(a, id, tipo);
      avisar(a, tipo, { cuales: [...cuales, ...(sinleer ? JSON.parse(sinleer.datos).cuales : [])].slice(0, 200) }, id);
    }
  }
  function contarNovedades() {
    for (const cual of NOVEDADES) junto(() => {
      if (!q('INSERT OR IGNORE INTO novedades (cual, cuando) VALUES (?, ?)').run(cual, Date.now()).changes) return;
      const l = q(`SELECT id FROM usuarios WHERE activo = 1 AND visto > ? AND ${LISTA}`).all(Date.now() - RECIENTE);
      for (const { id } of l) avisar(id, 'novedad', { cual });
      console.log(`Cuentas: novedad "${cual}" avisada a ${l.length} cuentas.`);
    });
  }
  const olvidar = (usuario, de, tipo) => q('DELETE FROM avisos WHERE usuario = ? AND de = ? AND tipo = ?').run(usuario, de, tipo);

  const CAMPOS = 'u.id, u.usuario, u.nombre, u.civ, u.color, u.skins';
  function amigos(d, { u }) {
    const con = (sql, ...x) => conRetrato(q(`SELECT ${CAMPOS} FROM usuarios u WHERE u.activo = 1 AND u.id IN (${sql}) ORDER BY u.nombre COLLATE NOCASE`).all(...x));
    const sin = l => l.map(({ id, ...x }) => x);
    const orden = { sala: 0, linea: 1, partida: 2, ocupado: 3, meditando: 3 };
    return {
      amigos: sin(con('SELECT CASE WHEN de = ?1 THEN a ELSE de END FROM amistades WHERE estado = 1 AND (de = ?1 OR a = ?1)', u.id).map(x => ({ ...x, estado: estadoDe(x.id) })).sort((a, b) => (orden[a.estado] ?? 4) - (orden[b.estado] ?? 4))),
      recibidas: sin(con('SELECT de FROM amistades WHERE estado = 0 AND a = ?', u.id)),
      enviadas: sin(con('SELECT a FROM amistades WHERE estado IN (0, 2) AND de = ?', u.id)),
    };
  }
  const HACER = {
    pedir(u, o) {
      const l = lazo(u.id, o.id);
      if (l === 'recibida') return HACER.aceptar(u, o);
      if (l) return;
      if (q('UPDATE amistades SET estado = ? WHERE de = ? AND a = ? AND estado = ?').run(NO, u.id, o.id, RETIRADA).changes) return;
      const k = `amistad ${u.id}`; if (frenado(k, 30)) falla(429, 'Mandaste muchas solicitudes. Probá de nuevo en unos minutos.');
      anotar(k);
      // Si antes uno no quiso y ahora es quien la pide, la de antes ya no cuenta.
      q('DELETE FROM amistades WHERE de = ? AND a = ?').run(o.id, u.id);
      q('INSERT INTO amistades (de, a, cuando) VALUES (?, ?, ?)').run(u.id, o.id, Date.now());
      avisar(o.id, 'amistad', {}, u.id);
    },
    aceptar(u, o) {
      if (!q('UPDATE amistades SET estado = 1, cuando = ? WHERE de = ? AND a = ? AND estado = 0').run(Date.now(), o.id, u.id).changes) { if (lazo(u.id, o.id) === 'amigos') return; falla(409, 'Esa solicitud ya no está.'); }
      olvidar(u.id, o.id, 'amistad'); avisar(o.id, 'amigo', {}, u.id);
    },
    rechazar(u, o) { q('UPDATE amistades SET estado = ? WHERE de = ? AND a = ? AND estado = 0').run(NO, o.id, u.id); olvidar(u.id, o.id, 'amistad'); },
    // Deja de ser amigo, o retira la solicitud que mandó. Un "no" recibido queda anotado: si no, se podría insistir.
    quitar(u, o) {
      q('DELETE FROM amistades WHERE ((de = ?1 AND a = ?2) OR (de = ?2 AND a = ?1)) AND estado = 1').run(u.id, o.id);
      if (q('DELETE FROM amistades WHERE de = ? AND a = ? AND estado = 0').run(u.id, o.id).changes) olvidar(o.id, u.id, 'amistad');
      q('UPDATE amistades SET estado = ? WHERE de = ? AND a = ? AND estado = ?').run(RETIRADA, u.id, o.id, NO);
    },
  };
  return {
    conectar(x) { salas = x; }, jugando: id => salas.estado(id) === 'partida' || !!salas.curso(id), soltar(id) { vistos.delete(id); salas.soltar(id); }, marcar(id) { vistos.set(id, Date.now()); }, quien, lazo, avisar, contarAmigos, estadoDe, presencia, contarNovedades,
    PROPIOS: {
      amigos,
      amistad(d, { u }) {
        const o = quien(d.usuario);
        if (o.id === u.id) falla(400, 'Esa cuenta es la tuya.');
        if (typeof d.que !== 'string' || !Object.hasOwn(HACER, d.que)) falla(404, 'No existe.');
        junto(() => HACER[d.que](u, o));
        return { ...amigos(d, { u }), lazo: lazo(u.id, o.id) };
      },
      // Los avisos, del más nuevo al más viejo. Con { leer: true } quedan todos vistos. curso: la partida que dejó y sigue, para volver a entrar.
      avisos(d, { u }) {
        // vio: uno solo que ya miró, como un regalo.
        if (Number.isInteger(d.vio)) q('UPDATE avisos SET visto = 1 WHERE usuario = ? AND id = ?').run(u.id, d.vio);
        const filas = q(`SELECT x.id, x.tipo, x.datos, x.cuando, x.visto, x.de, o.usuario, o.nombre, o.civ, o.color, o.skins, o.activo FROM avisos x LEFT JOIN usuarios o ON o.id = x.de WHERE x.usuario = ? ORDER BY x.id DESC`).all(u.id);
        // Una página abierta de antes no sabe mostrar las novedades, lo de los amigos ni los regalos: se le guardan para cuando recargue.
        const nosabe = [...(d.novedades === true ? [] : ['novedad']), ...(d.deamigos === true ? [] : ['logro', 'legendario']), ...(d.obsequios === true ? [] : ['obsequio'])];
        const lista = filas.filter(f => (!f.de || f.activo) && !nosabe.includes(f.tipo)).map(f => {
          const datos = JSON.parse(f.datos), de = f.de ? conRetrato([{ id: f.de, usuario: f.usuario, nombre: f.nombre, civ: f.civ, color: f.color, skins: f.skins }])[0] : null;
          if (de) delete de.id;
          return { id: f.id, tipo: f.tipo, cuando: f.cuando, visto: !!f.visto, de, ...datos, ...(f.tipo === 'sala' ? { vale: Date.now() - f.cuando < DURA_SALA && salas.hay(datos.codigo) } : {}) };
        });
        if (d.leer === true) q(`UPDATE avisos SET visto = 1 WHERE usuario = ? AND visto = 0${nosabe.map(t => ` AND tipo <> '${t}'`).join('')}`).run(u.id);
        // Para el botón de Amigos: cuántos están ahora y cuántas solicitudes esperan respuesta.
        const suyos = q('SELECT CASE WHEN de = ?1 THEN a ELSE de END AS id FROM amistades JOIN usuarios u ON u.id = CASE WHEN de = ?1 THEN a ELSE de END AND u.activo = 1 WHERE estado = 1 AND (de = ?1 OR a = ?1)').all(u.id);
        const piden = q('SELECT COUNT(*) AS n FROM amistades JOIN usuarios u ON u.id = de AND u.activo = 1 WHERE estado = 0 AND a = ?').get(u.id).n;
        return { lista, curso: salas.curso(u.id), gente: { estan: suyos.filter(x => estadoDe(x.id)).length, piden } };
      },
    },
  };
}
