// El carácter de los bots: cada uno tiene su nombre y su manera de tomarse las cosas. Solo cambia las reacciones que mandan a la mesa, nunca cómo juegan.

// Los nombres van de hasta 8 letras, para que entren en la tarjeta del celular.
// En cada momento: qué tan seguido reacciona (de 0 a 1) y con qué caritas (las repetidas salen más).
// robado: le sacaron una carta. roba: la sacó él. ignorado: nadie aceptó su cambio. burla: nadie aceptó el de otro. trato: cerró un cambio.
// frenado: le pusieron la amenaza encima. vaciado: le tocó un Monopolio. descarta: perdió cartas con un 7. pierde y logra: una hazaña que se va o que llega.
export const GENIOS = {
  grunon: {
    nombres: ['Gruñobot', 'Furibot', 'Ogrobot', 'Rabiobot', 'Botufo'],
    robado: [1, ['enojo']], roba: [0.25, ['guino']], ignorado: [0.9, ['enojo', 'enojo', 'cansado']], burla: [0.15, ['cansado']], trato: [0.1, ['sonrie']],
    frenado: [0.8, ['enojo']], vaciado: [1, ['enojo']], descarta: [0.7, ['enojo', 'cansado']], pierde: [1, ['enojo']], logra: [0.4, ['sonrie']],
  },
  sensible: {
    nombres: ['Botito', 'Snifbot', 'Llorobot', 'Mimobot', 'Penabot'],
    robado: [1, ['triste']], roba: [0.2, ['confundido', 'sonrie']], ignorado: [0.9, ['triste', 'triste', 'pide']], burla: [0.1, ['triste']], trato: [0.6, ['sonrie']],
    frenado: [0.7, ['triste', 'pide']], vaciado: [1, ['triste']], descarta: [0.7, ['triste']], pierde: [1, ['triste']], logra: [0.7, ['sonrie']],
  },
  burlon: {
    nombres: ['Botarate', 'Jajabot', 'Carcabot', 'Risobot', 'Pillobot'],
    robado: [0.8, ['risa', 'confundido', 'enojo']], roba: [0.8, ['risa', 'guino']], ignorado: [0.7, ['risa', 'confundido']], burla: [0.75, ['risa', 'risa', 'guino']], trato: [0.4, ['guino']],
    frenado: [0.4, ['guino', 'confundido']], vaciado: [0.9, ['confundido', 'enojo']], descarta: [0.5, ['risa']], pierde: [0.8, ['confundido', 'enojo']], logra: [0.8, ['risa', 'guino']],
  },
  simpatico: {
    nombres: ['Botess', 'Botilda', 'Botencio', 'Besobot', 'Dulcibot'],
    robado: [0.9, ['triste', 'confundido']], roba: [0.3, ['guino']], ignorado: [0.8, ['pide', 'pide', 'triste']], burla: [0.1, ['confundido']], trato: [0.9, ['sonrie', 'guino']],
    frenado: [0.5, ['pide']], vaciado: [0.9, ['triste', 'confundido']], descarta: [0.5, ['confundido', 'triste']], pierde: [0.8, ['triste', 'confundido']], logra: [0.8, ['sonrie']],
  },
  dormilon: {
    nombres: ['Zenbot', 'Botánico', 'Robotijo', 'Roncabot', 'Fiacabot'],
    robado: [0.8, ['cansado', 'confundido']], roba: [0.15, ['sonrie']], ignorado: [0.6, ['cansado']], burla: [0.2, ['cansado']], trato: [0.3, ['sonrie']],
    frenado: [0.4, ['cansado', 'confundido']], vaciado: [0.8, ['confundido', 'cansado']], descarta: [0.6, ['cansado']], pierde: [0.7, ['cansado', 'triste']], logra: [0.4, ['sonrie']],
  },
};
const uno = (l, azar) => l[Math.floor(azar() * l.length)];

// Les pone carácter y nombre a los bots que no tienen. En una mesa no se repiten.
export function bautizar(jugadores, azar = Math.random) {
  for (const p of jugadores) {
    if (!p.esBot || GENIOS[p.genio]) continue;
    const libres = Object.keys(GENIOS).filter(g => !jugadores.some(x => x.genio === g));
    p.genio = uno(libres.length ? libres : Object.keys(GENIOS), azar);
    const nombres = GENIOS[p.genio].nombres.filter(n => !jugadores.some(x => x.nombre === n));
    p.nombre = uno(nombres.length ? nombres : GENIOS[p.genio].nombres, azar);
  }
  return jugadores;
}

const ultimo = x => (x ? x.n : 0);
const nadieQuiso = o => !!o && Object.values(o.resp).every(r => r === false);
const HAZANAS = ['granRuta', 'granEjercito', 'granPuerto'];
// Lo que hay que recordar de la partida para saber, la próxima vez, qué pasó de nuevo.
export function recordar(e, antes = null) {
  const o = e.oferta;
  return {
    robo: ultimo(e.ultimoRobo), cambio: ultimo(e.ultimoCambio), carta: ultimo(e.ultimaCarta), descarte: e.nDescarte || 0,
    // Mientras falta elegir a quién robarle, la amenaza todavía no cuenta: primero reacciona el robado.
    amenaza: antes && e.fase === 'robar' ? antes.amenaza : e.barbaros,
    oferta: o ? { n: o.n, de: o.de, contada: nadieQuiso(o) } : null, ...Object.fromEntries(HAZANAS.map(k => [k, e[k] ?? null])),
  };
}

// Qué bots reaccionan a lo que acaba de pasar, uno por renglón: { pid, cara, fuerte }. fuerte: le pasó algo a él, así que no se lo calla.
export function reacciones(antes, e, azar = Math.random) {
  if (!antes || e.fase === 'fin') return [];
  const van = [], siente = (pid, que, fuerte = false) => {
    const p = e.jugadores[pid], g = p && p.esBot && GENIOS[p.genio];
    if (g && !van.some(x => x.pid === pid) && azar() < g[que][0]) van.push({ pid, cara: uno(g[que][1], azar), fuerte });
  };
  const bots = e.jugadores.filter(p => p.esBot).map(p => p.id);
  if (ultimo(e.ultimoRobo) > antes.robo) { siente(e.ultimoRobo.victima, 'robado', true); siente(e.ultimoRobo.ladron, 'roba'); }
  if (ultimo(e.ultimaCarta) > antes.carta && e.ultimaCarta.quitas) for (const id of Object.keys(e.ultimaCarta.quitas)) siente(Number(id), 'vaciado', true);
  for (const k of HAZANAS) if ((e[k] ?? null) !== antes[k]) { if (antes[k] !== null) siente(antes[k], 'pierde', true); if ((e[k] ?? null) !== null) siente(e[k], 'logra'); }
  if (e.fase !== 'robar' && e.barbaros !== antes.amenaza) for (const id of new Set(e.casillas[e.barbaros].vertices.map(v => e.vertices[v].edificio).filter(Boolean).map(x => x.dueno))) if (id !== e.actual) siente(id, 'frenado');
  for (const a of e.avisosDescarte || []) if (a.n > antes.descarte) siente(a.pid, 'descarta');
  const cerro = ultimo(e.ultimoCambio) > antes.cambio, c = e.ultimoCambio, o = e.oferta, vieja = antes.oferta;
  if (cerro && c.con !== null) { siente(c.con, 'trato'); siente(c.de, 'trato'); }
  // Nadie quiso el cambio: lo rechazaron todos, o se venció sin que nadie contestara. Reacciona quien lo ofreció, y a lo sumo un burlón.
  const fallo = o && nadieQuiso(o) && !(vieja && vieja.n === o.n && vieja.contada) ? o.de
    : vieja && !vieja.contada && !cerro && (!o || o.n !== vieja.n) && e.jugadores[vieja.de].esBot ? vieja.de : null;
  if (fallo !== null) {
    siente(fallo, 'ignorado', true);
    const otros = bots.filter(id => id !== fallo), n = van.length;
    for (let i = otros.length; i-- && van.length === n;) siente(otros.splice(Math.floor(azar() * otros.length), 1)[0], 'burla');
  }
  return van;
}
