// Rivales automáticos: deciden dónde fundar, qué construir, qué cartas usar y qué cambiar.

import { RES, TERRENOS, LIMITES, META, RECURSOS_INVENTO, costoDe } from './consts.js';
import {
  sitiosAldea, sitiosCamino, sitios, puedeConstruir, construir, cuenta, caminosDe,
  prepAldea, prepCamino, moverBarbaros, robar, cambiarBanco, tasa, puntos, totalRes,
  puedeComprarCarta, comprarCarta, cartasJugables, jugarCarta, descartar, ceroRes,
} from './reglas.js';

const pips = n => (n ? 6 - Math.abs(7 - n) : 0);

function recursosCubiertos(e, pid) {
  const s = new Set();
  for (const v of e.vertices) {
    if (!v.edificio || v.edificio.dueno !== pid) continue;
    for (const cid of v.casillas) {
      const r = TERRENOS[e.casillas[cid].terreno].res;
      if (r) s.add(r);
    }
  }
  return s;
}

export function valorVertice(e, vid, pid) {
  const v = e.vertices[vid];
  const tengo = recursosCubiertos(e, pid);
  const tipos = new Set();
  let s = 0;
  for (const cid of v.casillas) {
    const c = e.casillas[cid];
    const r = TERRENOS[c.terreno].res;
    if (!r) continue;
    s += pips(c.num);
    tipos.add(r);
    if (!tengo.has(r)) s += 1.5;
  }
  if (v.puerto !== null) s += 1.3;
  return s + tipos.size;
}

const mejor = (lista, valor) => {
  let top = null, max = -Infinity;
  for (const x of lista) {
    const v = valor(x);
    if (v > max) { max = v; top = x; }
  }
  return top;
};

const aldeaPosible = (e, vid) => {
  const v = e.vertices[vid];
  return !v.edificio && v.vecinos.every(w => !e.vertices[w].edificio);
};

function valorCamino(e, aid, pid) {
  const a = e.aristas[aid];
  let s = e.rng() * 0.3;
  for (const vid of [a.a, a.b]) {
    if (aldeaPosible(e, vid)) s = Math.max(s, 10 + valorVertice(e, vid, pid));
    for (const w of e.vertices[vid].vecinos) {
      if (aldeaPosible(e, w)) s = Math.max(s, valorVertice(e, w, pid) * 0.5);
    }
  }
  return s;
}

export function botPreparar(e) {
  const pid = e.actual;
  if (e.prep.paso === 'aldea') {
    const vid = mejor(sitiosAldea(e, pid, true), v => valorVertice(e, v, pid) + e.rng() * 0.5);
    prepAldea(e, vid);
    return { tipo: 'aldea', id: vid };
  }
  const desde = e.prep.ultimo;
  const aid = mejor(sitiosCamino(e, pid, desde), id => {
    const a = e.aristas[id];
    const w = a.a === desde ? a.b : a.a;
    let s = e.rng() * 0.3;
    for (const u of e.vertices[w].vecinos) {
      if (u !== desde && aldeaPosible(e, u)) s = Math.max(s, valorVertice(e, u, pid));
    }
    return s;
  });
  prepCamino(e, aid);
  return { tipo: 'camino', id: aid };
}

export function botBarbaros(e) {
  const pid = e.actual;
  const lider = mejor(e.jugadores.filter(p => p.id !== pid), p => puntos(e, p.id, false)).id;
  const cid = mejor(e.casillas.filter(c => c.id !== e.barbaros && c.num), c => {
    let s = e.rng() * 0.5;
    for (const vid of c.vertices) {
      const ed = e.vertices[vid].edificio;
      if (!ed) continue;
      const peso = ed.nivel * pips(c.num);
      if (ed.dueno === pid) s -= peso * 3;
      else s += peso * (ed.dueno === lider ? 1.5 : 1);
    }
    return s;
  }).id;
  moverBarbaros(e, pid, cid);
  if (e.fase === 'robar') robar(e, pid, mejor(e.victimas, v => puntos(e, v, false)));
  return cid;
}

const faltante = (p, costo) => {
  const f = {};
  for (const [r, n] of Object.entries(costo)) if (p.res[r] < n) f[r] = n - p.res[r];
  return f;
};
const sumar = o => Object.values(o).reduce((s, n) => s + n, 0);

export function metaDe(e, pid) {
  const p = e.jugadores[pid];
  const op = [];
  if (cuenta(e, pid, 1) > 0 && cuenta(e, pid, 2) < LIMITES.ciudad) op.push('ciudad');
  const hayAldea = cuenta(e, pid, 1) < LIMITES.aldea && sitiosAldea(e, pid).length > 0;
  if (hayAldea) op.push('aldea');
  else if (cuenta(e, pid, 1) < LIMITES.aldea && caminosDe(e, pid) < LIMITES.camino && sitiosCamino(e, pid).length > 0) op.push('camino');
  if (!op.length) return null;
  return mejor(op, t => -sumar(faltante(p, costoDe(p.civ, t))) - op.indexOf(t) * 0.01);
}

function bloqueado(e, pid) {
  return e.casillas[e.barbaros].vertices.some(v => e.vertices[v].edificio && e.vertices[v].edificio.dueno === pid);
}

function usarCarta(e, pid, falta, costo, porPartes) {
  const p = e.jugadores[pid];
  const jug = cartasJugables(e, pid);
  if (!jug.length) return null;
  const quiero = mejor(Object.keys(falta), r => falta[r]);
  if (jug.includes('monopolio')) {
    // Pide el material del que más tienen los rivales; si le falta alguno para su meta, ese pesa más.
    const enRivales = r => e.jugadores.reduce((s, o) => s + (o.id === pid ? 0 : o.res[r]), 0);
    const r = mejor(RES, x => enRivales(x) + (falta[x] ? 1.5 : 0));
    if (enRivales(r) >= 3 || (falta[r] && enRivales(r) >= falta[r])) {
      jugarCarta(e, pid, 'monopolio', r);
      return 'monopolio';
    }
  }
  if (jug.includes('invento') && quiero) {
    // Toma lo que le falta para su meta; si le falta una sola carta, la otra es de lo que menos tiene.
    const pedido = Object.entries(falta).flatMap(([r, n]) => Array(n).fill(r)).slice(0, RECURSOS_INVENTO);
    while (pedido.length < RECURSOS_INVENTO) pedido.push(mejor(RES, r => -p.res[r] - (r === quiero ? 1 : 0)));
    jugarCarta(e, pid, 'invento', pedido);
    return 'invento';
  }
  if (jug.includes('carreteras')) {
    jugarCarta(e, pid, 'carreteras');
    return 'carreteras';
  }
  if (jug.includes('explorador') && (bloqueado(e, pid) || e.rng() < 0.4)) {
    jugarCarta(e, pid, 'explorador');
    if (!porPartes && e.fase === 'barbaros') botBarbaros(e);
    return 'explorador';
  }
  return null;
}

// Con un 7 entrega lo que menos le sirve para lo que está juntando.
export function botDescartar(e, pid) {
  let n = e.descartes[pid];
  if (!n) return false;
  const p = e.jugadores[pid];
  const meta = metaDe(e, pid);
  const costo = meta ? costoDe(p.civ, meta) : {};
  const sel = ceroRes();
  const queda = { ...p.res };
  for (; n > 0; n--) {
    const r = mejor(RES.filter(x => queda[x] > 0), x => queda[x] - (costo[x] || 0) * 1.5 + e.rng() * 0.1);
    sel[r]++;
    queda[r]--;
  }
  return descartar(e, pid, sel);
}

// Hace una sola acción y la devuelve, o null si ya no tiene nada que hacer.
// porPartes: tras un caballero deja la amenaza sin mover, para que se vea la carta antes que la mudanza.
export function botActuar(e, porPartes = false) {
  const pid = e.actual;
  const p = e.jugadores[pid];
  if (e.fase !== 'principal') return null;

  const hacerCamino = () => {
    const id = mejor(sitiosCamino(e, pid), a => valorCamino(e, a, pid));
    construir(e, pid, 'camino', id);
    return { tipo: 'camino', id };
  };
  if (e.caminosGratis > 0 && puedeConstruir(e, pid, 'camino')) return hacerCamino();

  for (const tipo of ['ciudad', 'aldea']) {
    if (!puedeConstruir(e, pid, tipo)) continue;
    const id = mejor(sitios(e, pid, tipo), v => valorVertice(e, v, pid));
    construir(e, pid, tipo, id);
    return { tipo, id };
  }

  const meta = metaDe(e, pid);
  const costo = meta ? costoDe(p.civ, meta) : {};
  const falta = faltante(p, costo);

  const carta = usarCarta(e, pid, falta, costo, porPartes);
  if (carta) return { tipo: 'carta', carta };

  if (meta === 'camino' && puedeConstruir(e, pid, 'camino')) return hacerCamino();

  const quiero = mejor(Object.keys(falta), r => falta[r]);
  if (quiero) {
    const sobra = RES
      .filter(r => r !== quiero && p.res[r] - (costo[r] || 0) >= tasa(e, pid, r))
      .sort((a, b) => (p.res[b] - (costo[b] || 0)) - (p.res[a] - (costo[a] || 0)))[0];
    if (sobra && cambiarBanco(e, pid, sobra, quiero)) return { tipo: 'banco' };
  }

  if (puedeComprarCarta(e, pid)) {
    const cc = costoDe(p.civ, 'carta');
    const noEstorba = Object.entries(cc).every(([r, n]) => p.res[r] - n >= (costo[r] || 0));
    if (noEstorba || totalRes(p) >= 8) {
      comprarCarta(e, pid);
      return { tipo: 'compra' };
    }
  }

  if (totalRes(p) >= 9 && puedeConstruir(e, pid, 'camino')) return hacerCamino();
  return null;
}

// Oferta que un bot le haría a los rivales: da 1 de lo que le sobra por 1 de lo que le falta. null si no le conviene.
export function botOferta(e, pid) {
  const p = e.jugadores[pid];
  const meta = metaDe(e, pid);
  if (!meta) return null;
  const costo = costoDe(p.civ, meta);
  const falta = faltante(p, costo);
  const quiero = mejor(Object.keys(falta), r => falta[r]);
  if (!quiero) return null;
  const sobra = RES.filter(r => r !== quiero && p.res[r] - (costo[r] || 0) >= 1)
    .sort((a, b) => (p.res[b] - (costo[b] || 0)) - (p.res[a] - (costo[a] || 0)))[0];
  if (!sobra) return null;
  if (!e.jugadores.some(o => o.id !== pid && o.res[quiero] > 0)) return null;
  return { da: { [sobra]: 1 }, recibe: { [quiero]: 1 } };
}

// Contraoferta de un bot a una oferta que no le sirve tal cual: baja lo que entrega a lo que le sobra y pide lo que
// necesita, o un poco más de lo mismo. Lotes mirados desde quien ofrece. null si no hay nada razonable para proponer.
export function botContra(e, botId, de, da, recibe) {
  const b = e.jugadores[botId], el = e.jugadores[de], meta = metaDe(e, botId), costo = meta ? costoDe(b.civ, meta) : {};
  const entrega = {};
  for (const [r, n] of Object.entries(recibe)) {
    const libre = Math.min(n, b.res[r] - (costo[r] || 0));
    if (libre > 0) entrega[r] = libre;
  }
  const n = sumar(entrega), falta = faltante(b, costo);
  if (!n) return null;
  const quiero = mejor(Object.keys(falta).filter(r => !entrega[r] && el.res[r] >= n), r => falta[r]);
  const mas = Object.keys(da).find(r => !entrega[r] && el.res[r] > n);
  const ideas = [da, quiero && { [quiero]: n }, mas && { [mas]: n + 1 }].filter(Boolean);
  const pide = ideas.find(x => Object.entries(x).every(([r, k]) => el.res[r] >= k) && botAcepta(e, botId, de, x, entrega));
  return pide ? { da: { ...pide }, recibe: entrega } : null;
}

// Respuesta de un bot a una oferta: el humano entrega "da" y pide "recibe".
export function botAcepta(e, botId, humanoId, da, recibe) {
  const b = e.jugadores[botId];
  if (puntos(e, humanoId, false) >= ((e.op && e.op.meta) || META) - 2) return false;
  if (!Object.entries(recibe).every(([r, n]) => b.res[r] >= n)) return false;
  const meta = metaDe(e, botId);
  const costo = meta ? costoDe(b.civ, meta) : {};
  for (const [r, n] of Object.entries(recibe)) {
    if (b.res[r] - n < (costo[r] || 0)) return false;
  }
  const falta = faltante(b, costo);
  const meSirve = Object.keys(da).some(r => falta[r]);
  const nDa = sumar(da), nRecibe = sumar(recibe);
  if (nDa < nRecibe) return false;
  return meSirve || nDa > nRecibe;
}
