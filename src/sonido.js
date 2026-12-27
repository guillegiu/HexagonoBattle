// Efectos de sonido hechos con Web Audio, sin archivos. Se activan con el primer clic.

import { gustos } from './gustos.js';
let ctx = null;
let maestro = null;
let blanco = null;
let callado = false;
try { callado = localStorage.getItem('imperios-sonido') === 'no'; } catch { /* sin almacenamiento */ }

const VOLUMEN = 0.55;

// Música de fondo: archivos de public/musica. Cada momento tiene su lista y las pistas se cruzan de a poco.
// Tiene su propio volumen y su propio apagado.
const LISTAS = { menu: ['menu'], partida: ['fondo', 'partida2'], final: ['final'] };
// Música propia de algunos mapas (los mares de mares.js). Reemplaza a la de la partida; cuando alguien está por ganar suena la tensa de siempre.
const ESPACIO = ['espacio'], DE_MAPA = { espacio: ESPACIO, galaxia: ESPACIO, tortuga: ['sueno'], ...Object.fromEntries(['flor', 'mesa', 'lava', 'nubes', 'hielo', 'pantano', 'abismo', 'dunas', 'neon'].map(id => [id, [`mapa-${id}`]])) };
let mapa = null, cambioMapa = 0, enMares = false;
// En Assets > Mares suena lo mismo que sonaría en una partida en ese mapa.
const listaActual = () => (enMares || momento !== 'final') && DE_MAPA[mapa] || LISTAS[enMares ? 'partida' : momento];
const CRUCE = 3;
// Volumen con el que se emparejaron los temas de los imperios: siguen al control de la música.
const NORMAL = 0.35;
let musicaVol = NORMAL;
let musicaOff = false;
let efectosVol = 1;
try {
  const v = parseFloat(localStorage.getItem('imperios-musica-vol'));
  if (v >= 0 && v <= 1) musicaVol = v;
  musicaOff = localStorage.getItem('imperios-musica') === 'no';
  const f = parseFloat(localStorage.getItem('imperios-efectos-vol'));
  if (f >= 0 && f <= 1) efectosVol = f;
} catch { /* sin almacenamiento */ }
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
// En los sonidos de los mapas hechos por código baja todo junto.
let escala = 1;
const volEfecto = v => Math.min(1, v * efectosVol);
const volTema = v => (musicaOff ? 0 : Math.min(1, v * musicaVol / NORMAL));

let momento = 'menu', sonando = null, saliendo = [], latido = 0, antes = 0, baja = 1;
const bajas = new Set();
function siguiente() {
  const lista = listaActual(), i = sonando ? lista.indexOf(sonando.nombre) : -1;
  const nombre = i >= 0 ? lista[(i + 1) % lista.length] : lista[Math.floor(Math.random() * lista.length)];
  if (sonando) saliendo.push(sonando);
  const a = new Audio(`/musica/${nombre}.mp3`);
  a.addEventListener('ended', () => { if (sonando && sonando.a === a) siguiente(); });
  // La primera arranca a su volumen; las que siguen entran mientras se va la anterior.
  sonando = { a, nombre, lista, nivel: sonando ? 0 : 1 };
  a.volume = musicaVol * baja * sonando.nivel;
  a.play().catch(() => {});
}
function pulso() {
  const ahora = performance.now(), dt = Math.min(1.5, (ahora - antes) / 1000);
  antes = ahora;
  const meta = Math.min(1, ...[...bajas].map(b => b.nivel));
  baja += Math.max(-dt * 4, Math.min(dt * 0.8, meta - baja));
  if (sonando) {
    if (sonando.a.duration - sonando.a.currentTime < CRUCE) siguiente();
    sonando.nivel = Math.min(1, sonando.nivel + dt / CRUCE);
    sonando.a.volume = musicaVol * baja * sonando.nivel;
  }
  saliendo = saliendo.filter(s => {
    s.nivel -= dt / CRUCE;
    if (s.nivel <= 0) { s.a.pause(); return false; }
    s.a.volume = musicaVol * baja * s.nivel;
    return true;
  });
}
function sonarMusica() {
  if (musicaOff || musicaVol <= 0) {
    clearInterval(latido); latido = 0;
    if (sonando) sonando.a.pause();
    for (const s of saliendo) s.a.pause();
    saliendo = [];
    return;
  }
  if (!latido) { antes = performance.now(); latido = setInterval(pulso, 60); }
  if (!sonando || sonando.lista !== listaActual()) siguiente();
  else if (sonando.a.paused && !sonando.a.ended) sonando.a.play().catch(() => {});
}

const musica = {
  get volumen() { return musicaVol; },
  get apagada() { return musicaOff; },
  get pista() { return sonando && !sonando.a.paused ? sonando.nombre : null; },
  // Qué se está viviendo: 'menu', 'partida' o 'final' (alguien está por ganar).
  momento(m) {
    if (m === momento) return;
    momento = m;
    if (latido) sonarMusica();
  },
  // En qué mapa se está: null es el mar de siempre. Espera un instante, porque al armar una partida el mar se saca y se pone.
  mapa(id) {
    mapa = id;
    cortarPlaneta();
    clearTimeout(cambioMapa);
    cambioMapa = setTimeout(() => { if (latido) sonarMusica(); }, 60);
  },
  // Las canciones que le tocan a un mapa en la partida, y si son propias o las de siempre.
  deMapa: id => ({ propia: !!DE_MAPA[id], temas: DE_MAPA[id] || LISTAS.partida }),
  mares(si) {
    if (enMares === si) return;
    enMares = si;
    if (latido) sonarMusica();
  },
  fijar(v) {
    musicaVol = Math.max(0, Math.min(1, Number(v) || 0));
    guardar('imperios-musica-vol', String(musicaVol));
    sonarMusica();
  },
  alternar() {
    musicaOff = !musicaOff;
    guardar('imperios-musica', musicaOff ? 'no' : 'si');
    sonarMusica();
    return musicaOff;
  },
};

function activar() {
  sonarMusica();
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  maestro = ctx.createGain();
  maestro.gain.value = callado ? 0 : VOLUMEN * efectosVol;
  maestro.connect(ctx.destination);
  blanco = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = blanco.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Un poco de sala: le da cuerpo a los efectos, que solos suenan secos.
  const largo = Math.floor(ctx.sampleRate * 1.4);
  const impulso = ctx.createBuffer(2, largo, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const ch = impulso.getChannelData(c);
    for (let i = 0; i < largo; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / largo, 3.2);
  }
  const sala = ctx.createConvolver();
  sala.buffer = impulso;
  const mojado = ctx.createGain();
  mojado.gain.value = 0.3;
  maestro.connect(sala);
  sala.connect(mojado);
  mojado.connect(ctx.destination);
  oleaje();
}

// Nota con ataque corto y caída. "hasta" desliza la frecuencia.
function tono(f, t0, dur, { tipo = 'sine', vol = 0.2, hasta = null } = {}) {
  const t = ctx.currentTime + t0;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(f, t);
  if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol * escala, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(maestro);
  o.start(t);
  o.stop(t + dur + 0.03);
}

// Bocina de barco grande: sierras graves apenas desafinadas, tapadas por un filtro, que se sostienen y caen al final.
function bocina(t0, dur, vol) {
  const t = ctx.currentTime + t0, g = ctx.createGain(), fl = ctx.createBiquadFilter();
  fl.type = 'lowpass'; fl.Q.value = 0.8;
  fl.frequency.setValueAtTime(140, t); fl.frequency.linearRampToValueAtTime(620, t + 0.5); fl.frequency.setValueAtTime(620, t + dur - 0.6); fl.frequency.linearRampToValueAtTime(160, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.28); g.gain.setValueAtTime(vol, t + dur - 0.5); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  fl.connect(g).connect(maestro);
  for (const [f, v] of [[65.4, 0.34], [65.9, 0.3], [98, 0.24], [98.6, 0.2], [130.8, 0.14], [155.6, 0.08]]) {
    const o = ctx.createOscillator(), n = ctx.createGain();
    o.type = 'sawtooth'; n.gain.value = v;
    o.frequency.setValueAtTime(f * 0.94, t); o.frequency.linearRampToValueAtTime(f, t + 0.3); o.frequency.setValueAtTime(f, t + dur - 0.5); o.frequency.linearRampToValueAtTime(f * 0.93, t + dur);
    o.connect(n).connect(fl); o.start(t); o.stop(t + dur + 0.05);
  }
}

// Golpe de ruido filtrado: sirve para madera, piedra, cartas y dados.
function golpe(t0, dur, { vol = 0.25, f = 1200, q = 1, filtro = 'bandpass', hasta = null } = {}) {
  const t = ctx.currentTime + t0;
  const s = ctx.createBufferSource();
  s.buffer = blanco;
  const fl = ctx.createBiquadFilter();
  fl.type = filtro;
  fl.frequency.setValueAtTime(f, t);
  if (hasta) fl.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  fl.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol * escala, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(maestro);
  s.start(t, Math.random());
  s.stop(t + dur + 0.03);
}

// Mar de fondo: ruido grave que sube y baja despacio.
function oleaje() {
  const s = ctx.createBufferSource();
  s.buffer = blanco;
  s.loop = true;
  const fl = ctx.createBiquadFilter();
  fl.type = 'lowpass';
  fl.frequency.value = 520;
  const g = ctx.createGain();
  g.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const prof = ctx.createGain();
  prof.gain.value = 0.022;
  lfo.connect(prof).connect(g.gain);
  s.connect(fl).connect(g).connect(maestro);
  s.start();
  lfo.start();
}

// Si se cambia de fase o de mapa, lo que venía sonando del planeta se corta.
const deSecuencia = new Set(['planeta-carga', 'planeta-explota']);
function cortarPlaneta() { for (const n of deSecuencia) if (deHazana.has(n)) deHazana.get(n).pause(); }
const con = fn => (...a) => { if (ctx && !callado) fn(...a); };
// Las animaciones de los mapas siguen lo que cada uno eligió en sus ajustes: fuerte, bajo o sin sonido.
// BAJOS: a cuánto quedan las grabaciones más fuertes para emparejarse con la música. Las demás bajan un poco.
export const BAJOS = { 'mar-pez-grito': 0.22, 'mar-maullido-largo': 0.32, 'mar-maullido': 0.32, 'mar-pantano-grave': 0.33, 'mar-dragon-ruge': 0.35, 'mar-ballena-salto': 0.37, 'mar-florece': 0.38, 'mar-volcan-erupcion': 0.41, 'mar-pez-embiste': 0.41, 'mar-neon-reinicio': 0.45, 'mar-tortuga-hogar': 0.48, 'planeta-carga': 0.55, 'planeta-explota': 0.5 };
const volMapa = (n, v) => (gustos.sonidos === 'bajo' ? v * (BAJOS[n] || 0.7) : v);
const delGusto = fn => con((...a) => { if (gustos.sonidos === 'no') return; escala = gustos.sonidos === 'bajo' ? 0.7 : 1; try { fn(...a); } finally { escala = 1; } });

// Efectos grabados de public/sonidos. Si el archivo falta, no suena nada.
const grabados = {};
function archivo(nombre, vol = 0.5) {
  if (callado) return;
  const a = grabados[nombre] || (grabados[nombre] = new Audio(`/sonidos/${nombre}.mp3`));
  a.volume = volEfecto(vol);
  a.currentTime = 0;
  a.play().catch(() => {});
}
// Las grabaciones de las dos escenas de logro, de cada imperio. Se bajan antes de empezar, para que cada una entre justo, y se cortan juntas si la escena se corta.
const deHazana = new Map();
const tomaDe = n => deHazana.get(n) || deHazana.set(n, Object.assign(new Audio(`/sonidos/${n.split('#')[0]}.mp3`), { preload: 'auto' })).get(n);
function toma(nombre, vol, ritmo = 1) {
  const a = tomaDe(nombre);
  a.volume = volEfecto(vol);
  a.preservesPitch = false;
  a.playbackRate = ritmo;
  a.currentTime = 0;
  a.play().catch(() => {});
}
// Sonido de un material al tocar su casilla. Los archivos largos se cortan con una caída a los 3 segundos.
let ambiente = null, turnoAmbiente = 0, muestraActual = null;
// Puerto: sus dos grabaciones suenan a la vez, superpuestas, y se apagan juntas a los 5 segundos.
let delPuerto = [];
function puerto() {
  if (callado) return;
  const turno = ++turnoAmbiente;
  if (ambiente) ambiente.pause();
  for (const a of delPuerto) a.pause();
  const audios = delPuerto = ['puerto-1', 'puerto-2'].map(n => {
    const a = new Audio(`/sonidos/${n}.mp3`);
    a.volume = volEfecto(0.6);
    return a;
  });
  for (const a of audios) a.play().catch(() => {});
  setTimeout(() => {
    const baja = setInterval(() => {
      if (turno !== turnoAmbiente || audios[0].volume <= 0.05) { for (const a of audios) a.pause(); clearInterval(baja); return; }
      for (const a of audios) a.volume = Math.max(0, a.volume - 0.04);
    }, 60);
  }, 5000);
}
// propio: el sonido de la skin que tiene puesta esa casilla o amenaza, si tiene uno.
// desde: segundos que se saltean al principio; hasta: cuándo empieza a apagarse, en milisegundos.
function material(r, propio = null, { desde = 0, hasta = propio ? 3600 : 3000 } = {}) {
  if (callado) return;
  const turno = ++turnoAmbiente;
  if (ambiente) ambiente.pause();
  for (const a of delPuerto) a.pause();
  const a = ambiente = new Audio(`/sonidos/${propio || 'res-' + r}.mp3`);
  // La arcilla está grabada más baja que el resto: suena al doble.
  a.volume = volEfecto(propio ? (FUERTES.has(propio) ? 0.5 : 0.9) : r === 'arcilla' ? 1 : 0.5);
  if (desde) a.currentTime = desde;
  a.play().catch(() => {});
  // El del trigo es muy corto (menos de un segundo): suena dos veces seguidas.
  if (r === 'grano' && !propio) {
    a.addEventListener('ended', () => {
      if (turno !== turnoAmbiente || callado) return;
      a.currentTime = 0;
      a.play().catch(() => {});
    }, { once: true });
  }
  setTimeout(() => {
    const baja = setInterval(() => {
      if (turno !== turnoAmbiente || a.volume <= 0.05) { a.pause(); clearInterval(baja); return; }
      a.volume = Math.max(0, a.volume - 0.05);
    }, 60);
  }, hasta);
}
// Baja la música un rato para que se luzca otro sonido. Devuelve cómo soltarla antes de tiempo.
function bajarMusica(seg, nivel = 0.25) {
  const b = { nivel };
  bajas.add(b);
  setTimeout(() => bajas.delete(b), seg * 1000);
  return () => bajas.delete(b);
}
// Tema de un imperio (public/sonidos/victoria-<civ>.mp3): suena tantos segundos y se va bajando. Hay uno por vez.
// Si falta el archivo suena el hecho por código.
function cantar(civ, vol, seg, demora = 0) {
  if (muestraActual) muestraActual.cortar();
  muestraActual = null;
  if (!civ || !volTema(vol)) return;
  const a = new Audio(`/sonidos/victoria-${civ}.mp3`), yo = muestraActual = {};
  a.volume = volTema(vol);
  let soltar = () => {}, fin = 0;
  const entrar = setTimeout(() => {
    a.play().catch(() => { if (muestraActual === yo) (TEMAS[civ] ? tema(civ) : sonido.fanfarria()); });
    fin = setTimeout(() => yo.cortar(), seg * 1000);
  }, demora * 1000);
  yo.cortar = () => {
    clearTimeout(entrar); clearTimeout(fin); soltar();
    if (muestraActual === yo) muestraActual = null;
    const paso = a.volume / 8, irse = setInterval(() => {
      if (a.volume <= paso + 0.001) { a.pause(); clearInterval(irse); } else a.volume -= paso;
    }, 50);
  };
  return s => { soltar = s; };
}
// Acorde de metales: varias sierras apenas desafinadas.
function metal(notas, t0, dur, vol = 0.07) {
  for (const f of notas) for (const d of [0.996, 1, 1.004]) tono(f * d, t0, dur, { tipo: 'sawtooth', vol });
}
const timbal = (t0, vol = 0.4) => { tono(98, t0, 0.5, { vol, hasta: 55 }); golpe(t0, 0.18, { vol: vol * 0.6, f: 180, q: 0.8 }); };

// Temas cortos de los imperios de fantasía, para mientras no tengan su música grabada.
const TEMAS = {
  // Tambores de guerra y cuernos graves.
  orcos() {
    for (const t of [0, 0.22, 0.44, 0.88, 1.1, 1.32, 1.76, 1.98, 2.2, 2.42, 2.64]) timbal(t, t % 0.88 < 0.01 ? 0.5 : 0.34);
    metal([98, 147], 0, 0.8, 0.09); metal([117, 175], 0.88, 0.8, 0.09); metal([131, 196], 1.76, 0.8, 0.09);
    timbal(3.08, 0.6); metal([98, 147, 196, 294], 3.08, 1.5, 0.08);
  },
  // Órgano menor y campana.
  muertos() {
    const acorde = (notas, t, d) => { for (const f of notas) { tono(f, t, d, { tipo: 'square', vol: 0.035 }); tono(f * 2, t, d, { tipo: 'triangle', vol: 0.05 }); } };
    acorde([147, 175, 220], 0, 1.3); acorde([117, 147, 175], 1.1, 1.3); acorde([98, 117, 147], 2.2, 1.3); acorde([110, 139, 165], 3.1, 0.9); acorde([73, 147, 175, 220], 3.8, 2);
    for (const t of [0, 2.2, 3.8]) { tono(440, t, 1.8, { vol: 0.1 }); tono(1108, t, 1.1, { vol: 0.04 }); }
  },
  // Arpa y flauta.
  elfos() {
    [294, 370, 440, 587, 740, 587, 440, 370, 330, 415, 494, 659, 831, 659, 494, 415, 294, 370, 440, 587, 740, 880, 1175]
      .forEach((f, i) => tono(f, i * 0.16, 0.9, { tipo: 'triangle', vol: 0.11 }));
    for (const [f, t, d] of [[880, 0.3, 0.7], [988, 1, 0.5], [831, 1.5, 0.9], [740, 2.5, 0.5], [880, 3, 0.6], [1175, 3.6, 1.6]]) tono(f, t, d, { vol: 0.09 });
  },
};
const tema = con(civ => TEMAS[civ]());

// Sonidos propios de las skins, por grupo (terreno o 'bandidos') y variante: archivos de public/sonidos.
// En la partida reemplazan al del material. Una skin que no esté acá usa el original.
const hexes = ids => Object.fromEntries(ids.split(' ').map(id => [id, 'hex-' + id]));
export const SONIDOS_SKIN = {
  bosque: hexes('cerezos halloween nevado otono'),
  barrial: hexes('alfareria canon volcanico pantano'),
  campos: hexes('maiz bambu girasoles calabazar arrozal'),
  pradera: hexes('corral zombis chanchos unicornios llamas'),
  montana: hexes('cristales volcan mina glaciar'),
  desierto: hexes('agujero movedizas oasis ovni gusano'),
  // Suenan cuando sale un 1 y la figura despierta.
  dado: { muertos: 'dado-muertos-risa', ...Object.fromEntries('orcos elfos egipto roma china maya india halloween cerezo lava hielo'.split(' ').map(id => [id, 'dado-' + id])) },
  bandidos: { dragon: 'bandido-dragon', tormenta: 'bandido-tormenta', tornado: 'bandido-tornado', helada: 'bandido-helada', goblins: 'bandido-goblins', incendio: 'bandido-incendio', toxica: 'bandido-toxica', aranas: 'bandido-aranas', lobos: 'bandido-lobos', selva: 'bandido-selva' },
};
// Las que esperan revisión en Assets: varias por skin, cada una con su archivo y su nombre. La elegida pasa a la lista de arriba.
// Por ejemplo: { bandidos: { tornado: [['bandido-tornado-2', 'Rugido grave']] } }.
export const SONIDOS_PROPUESTOS = { dado: { muertos: [['dado-muertos-risa-2', 'Otra risa, más rápida'], ['dado-muertos', 'El de antes']] } };
// Lo mismo para lo que suena al construir, por imperio y pieza.
// Por ejemplo: { 'roma-ciudad': [['nacer-roma-ciudad-2', 'Bloques de mármol']] }.
export const NACER_PROPUESTOS = {};
// Silencio con el que arranca cada grabación: al mudarse se saltea, para que suene con el primer movimiento.
// Las que suenan un rato después de empezar a moverse, en milisegundos.
const ESPERAN = { incendio: 1000, goblins: 1000 };
const MUDOS = { aranas: 0.08, dragon: 0.09, lobos: 0.14, tornado: 0.13 };
// Grabados más fuerte que el resto: suenan a la mitad para quedar parejos.
const FUERTES = new Set(['hex-corral', 'hex-zombis', 'hex-volcan', 'hex-ovni', 'hex-gusano', 'bandido-tormenta', 'bandido-helada']);
// Prueba de un archivo entero, sin recortes. Tocar el mismo otra vez lo corta; con null se corta el que suene.
let enPrueba = null;
function probar(nombre, alTerminar) {
  const igual = enPrueba && enPrueba.nombre === nombre && !enPrueba.a.paused && !enPrueba.a.ended;
  if (enPrueba) { enPrueba.a.pause(); enPrueba.soltar(); }
  enPrueba = null;
  if (!nombre || igual) return;
  const a = new Audio(nombre.includes('/') ? `/${nombre}.mp3` : `/sonidos/${nombre}.mp3`);
  a.volume = 0.6;
  const b = { nivel: 0.05 };
  bajas.add(b);
  enPrueba = { nombre, a, soltar: () => bajas.delete(b) };
  a.addEventListener('ended', () => { bajas.delete(b); if (alTerminar) alTerminar(); });
  a.play().catch(() => {});
}

export const sonido = {
  activar,
  musica,
  get callado() { return callado; },
  alternar() {
    callado = !callado;
    try { localStorage.setItem('imperios-sonido', callado ? 'no' : 'si'); } catch { /* sin almacenamiento */ }
    if (maestro) maestro.gain.value = callado ? 0 : VOLUMEN * efectosVol;
    return callado;
  },
  // Volumen de los efectos, de 0 a 1. Los temas de los imperios van con el de la música.
  get volumen() { return efectosVol; },
  fijar(v) {
    efectosVol = Math.max(0, Math.min(1, Number(v) || 0));
    guardar('imperios-efectos-vol', String(efectosVol));
    if (maestro && !callado) maestro.gain.value = VOLUMEN * efectosVol;
  },
  clic: con(() => golpe(0, 0.04, { vol: 0.12, f: 2600, q: 2 })),
  // Los tiempos acompañan los rebotes de los dados en pantalla.
  dados: con(() => {
    for (let i = 0; i < 5; i++) golpe(i * 0.035, 0.03, { vol: 0.1, f: 2200 + Math.random() * 1500, q: 3 });
    for (const [t, v] of [[0.2, 0.42], [0.27, 0.3], [0.6, 0.3], [0.68, 0.22], [1.0, 0.16], [1.06, 0.1]]) {
      golpe(t, 0.07, { vol: v, f: 900 + Math.random() * 500, q: 1.5 });
      tono(150, t, 0.06, { vol: v * 0.5, hasta: 70 });
    }
  }),
  recurso: con(() => { tono(880, 0, 0.16, { tipo: 'triangle', vol: 0.14 }); tono(1320, 0.07, 0.22, { tipo: 'triangle', vol: 0.12 }); }),
  // Camino: el mismo impacto que pueblos y ciudades, más suave, cuando toca el mapa.
  camino: con(() => setTimeout(() => archivo('impacto', 0.45), 450)),
  // Pueblo y ciudad: el impacto grabado (public/sonidos/impacto.mp3), un poco más fuerte para la ciudad.
  // Suena cuando la pieza toca el mapa: la caída dura 0,48 s (Mundo.caer).
  pueblo: con(() => setTimeout(() => archivo('impacto', 0.7), 450)),
  ciudad: con(() => setTimeout(() => archivo('impacto', 1), 450)),
  // De la portada a la mesa: el aire pasa y se abre un acorde.
  vuelo: con(() => { golpe(0, 1.1, { vol: 0.2, f: 260, q: 0.8, hasta: 2400 }); [392, 587, 784].forEach((f, i) => tono(f, 0.75 + i * 0.07, 1, { vol: 0.07 })); }),
  // Llegó un aviso: dos campanitas que suben. Si es una mala noticia, bajan.
  aviso: con(malo => { (malo ? [[587, 0], [440, 0.17]] : [[880, 0], [1319, 0.13], [1760, 0.26]]).forEach(([f, t]) => { tono(f, t, 0.9, { vol: 0.13 }); tono(f * 2.76, t, 0.3, { vol: 0.03 }); golpe(t, 0.03, { vol: 0.08, f: 3800, q: 2 }); }); }),
  carta: con(() => { golpe(0, 0.16, { vol: 0.22, f: 3200, q: 0.7, filtro: 'highpass', hasta: 6000 }); tono(700, 0.1, 0.12, { vol: 0.08 }); }),
  jugarCarta: con(() => {
    archivo('magia', 0.35);
    golpe(0, 0.12, { vol: 0.2, f: 3000, q: 0.7, filtro: 'highpass' });
    for (const [f, t] of [[587, 0.06], [880, 0.16], [1175, 0.26]]) tono(f, t, 0.3, { vol: 0.12 });
  }),
  bandidos: con(() => {
    tono(110, 0, 0.7, { tipo: 'sawtooth', vol: 0.12, hasta: 62 });
    tono(165, 0.05, 0.6, { tipo: 'square', vol: 0.05, hasta: 90 });
    for (const t of [0.1, 0.32]) golpe(t, 0.12, { vol: 0.3, f: 220, q: 1.2 });
  }),
  descarte: con(() => { for (const t of [0, 0.08, 0.16]) golpe(t, 0.1, { vol: 0.16, f: 2400, q: 0.8, filtro: 'highpass' }); tono(330, 0.1, 0.3, { vol: 0.1, hasta: 196 }); }),
  // Monedas: varios tintineos metálicos.
  cambio: con(() => {
    for (const [f, t] of [[2637, 0], [3136, 0.07], [2349, 0.15], [3520, 0.22], [2794, 0.31]]) {
      tono(f, t, 0.22, { tipo: 'triangle', vol: 0.09 });
      tono(f * 1.5, t, 0.12, { vol: 0.04 });
      golpe(t, 0.03, { vol: 0.08, f: 6000, q: 2 });
    }
  }),
  // Logro: toque de trompetas con redoble.
  logro: con(() => {
    bajarMusica(3.5);
    // Suena solo el efecto grabado (public/sonidos/logro.mp3).
    archivo('logro', 0.8);
  }),
  // La mesa te espera: dos golpecitos en la madera y una campanita. Si ya van varios, un tercer golpe.
  demora: con(insiste => { (insiste ? [0, 0.16, 0.32] : [0, 0.16]).forEach(t => { golpe(t, 0.07, { vol: 0.34, f: 520, q: 3 }); tono(196, t, 0.09, { vol: 0.14, hasta: 150 }); }); const t = insiste ? 0.56 : 0.4; tono(784, t, 0.7, { vol: 0.11 }); tono(1175, t + 0.13, 0.8, { vol: 0.09 }); }),
  // Cuenta regresiva del turno: un toque por segundo, más agudo y fuerte en los últimos tres.
  tic: con(fuerte => { tono(fuerte ? 1320 : 880, 0, 0.1, { tipo: 'square', vol: fuerte ? 0.13 : 0.07 }); if (fuerte) tono(660, 0.1, 0.12, { tipo: 'square', vol: 0.08 }); }),
  // La oferta armada sirve para el banco: tres notas que suben, como una caja que se abre.
  bancoListo: con(() => { tono(784, 0, 0.14, { tipo: 'triangle', vol: 0.15 }); tono(1047, 0.1, 0.16, { tipo: 'triangle', vol: 0.15 }); tono(1568, 0.2, 0.34, { tipo: 'triangle', vol: 0.16 }); }),
  turno: con(() => { tono(659, 0, 0.35, { vol: 0.13 }); tono(988, 0.12, 0.5, { vol: 0.11 }); }),
  error: con(() => tono(180, 0, 0.18, { tipo: 'square', vol: 0.06, hasta: 120 })),
  ver: con(() => { tono(1245, 0, 0.09, { vol: 0.08 }); tono(1661, 0.05, 0.14, { vol: 0.07 }); }),
  material,
  puerto,
  probar,
  // Suspenso de la jugada final: un grave que sube y latidos cada vez más seguidos, hasta el golpe.
  suspenso: con(seg => {
    bajarMusica(seg + 1);
    tono(48, 0, seg, { tipo: 'sawtooth', vol: 0.09, hasta: 190 });
    tono(96, seg * 0.4, seg * 0.6, { tipo: 'triangle', vol: 0.12, hasta: 400 });
    for (let t = 0.2, paso = 0.85; t < seg - 0.15; t += paso, paso = Math.max(0.2, paso * 0.84)) { tono(70, t, 0.16, { vol: 0.42, hasta: 40 }); tono(62, t + 0.13, 0.14, { vol: 0.26, hasta: 38 }); }
  }),
  golpeFinal: con(() => {
    archivo('impacto', 1);
    tono(95, 0, 1.3, { vol: 0.6, hasta: 26 });
    golpe(0, 0.9, { vol: 0.5, f: 1800, q: 0.5, filtro: 'lowpass', hasta: 90 });
  }),
  // Mudanza de la amenaza: cada tipo suena distinto al salir, viajar y llegar.
  mudanza: con((id, fase) => {
    const r = Math.random, sale = fase === 'sale', viaja = fase === 'viaja';
    const pasos = (n, sep, f, vol) => { for (let i = 0; i < n; i++) golpe(i * sep + r() * 0.03, 0.06, { vol, f: f + r() * 120, q: 1.2, filtro: 'lowpass' }); };
    const llegada = () => golpe(0, 0.35, { vol: 0.4, f: 260, q: 0.8, filtro: 'lowpass', hasta: 60 });
    if (id === 'incendio') {
      if (sale) for (let i = 0; i < 9; i++) golpe(i * 0.13, 0.22, { vol: 0.09, f: 5200, q: 0.6, filtro: 'highpass', hasta: 2400 });
      else if (viaja) golpe(0, 0.8, { vol: 0.16, f: 500, q: 1.5, hasta: 2600 });
      else { golpe(0, 0.9, { vol: 0.42, f: 900, q: 0.6, filtro: 'lowpass', hasta: 130 }); for (let i = 0; i < 14; i++) golpe(0.1 + r() * 1.3, 0.04, { vol: 0.09, f: 3000 + r() * 1500, q: 2 }); }
    } else if (id === 'goblins') {
      if (sale) for (let i = 0; i < 4; i++) tono(620 + r() * 260, i * 0.14, 0.11, { tipo: 'square', vol: 0.035, hasta: 900 + r() * 300 });
      else if (viaja) { pasos(16, 0.12, 320, 0.2); for (let i = 0; i < 10; i++) tono(2300 + r() * 1200, 0.15 + i * 0.17, 0.14, { tipo: 'triangle', vol: 0.05 }); }
      else { llegada(); pasos(5, 0.09, 700, 0.2); }
    } else if (id === 'dragon') {
      if (sale) tono(95, 0, 0.9, { tipo: 'sawtooth', vol: 0.13, hasta: 50 });
      else if (viaja) for (let i = 0; i < 4; i++) golpe(i * 0.42, 0.32, { vol: 0.3, f: 420, q: 0.8, filtro: 'lowpass', hasta: 120 });
      else { llegada(); golpe(0.25, 1, { vol: 0.35, f: 1400, q: 0.6, filtro: 'lowpass', hasta: 160 }); }
    } else if (id === 'toxica') {
      if (viaja) golpe(0, 2, { vol: 0.1, f: 700, q: 1.4, hasta: 300 });
      for (let i = 0; i < (viaja ? 14 : 8); i++) tono(180 + r() * 160, i * 0.13, 0.1, { vol: 0.09, hasta: 420 + r() * 300 });
    } else if (id === 'aranas') {
      if (sale) golpe(0.35, 0.5, { vol: 0.15, f: 1500, q: 4, hasta: 5200 });
      else for (let i = 0; i < (viaja ? 34 : 14); i++) golpe(i * 0.055 + r() * 0.02, 0.02, { vol: 0.09, f: 3800 + r() * 1600, q: 3 });
    } else if (id === 'lobos') {
      if (sale) { tono(330, 0, 0.3, { vol: 0.13, hasta: 560 }); tono(560, 0.28, 0.75, { vol: 0.13, hasta: 400 }); }
      else if (viaja) pasos(24, 0.075, 260, 0.22);
      else { llegada(); tono(120, 0.1, 0.4, { tipo: 'sawtooth', vol: 0.06, hasta: 80 }); }
    } else if (id === 'tormenta') {
      if (!sale && !viaja) golpe(0, 0.12, { vol: 0.45, f: 3500, q: 0.5, filtro: 'highpass' });
      golpe(0, viaja ? 2 : 1.3, { vol: viaja ? 0.2 : 0.4, f: 240, q: 0.7, filtro: 'lowpass', hasta: 50 });
    } else if (id === 'tornado') {
      // Viento que sube y baja, con maderas que crujen.
      golpe(0, viaja ? 2.3 : 1.2, { vol: viaja ? 0.34 : 0.26, f: 260, q: 1.1, hasta: viaja ? 720 : 180 });
      golpe(0, viaja ? 2.3 : 1, { vol: 0.09, f: 900, q: 4, hasta: viaja ? 1900 : 500 });
      for (let i = 0; i < (viaja ? 9 : 4); i++) golpe(0.2 + i * 0.22 + r() * 0.1, 0.05, { vol: 0.13, f: 700 + r() * 700, q: 2.5 });
      if (!sale && !viaja) llegada();
    } else if (id === 'selva') {
      if (viaja) golpe(0, 1.4, { vol: 0.3, f: 160, q: 1, filtro: 'lowpass', hasta: 90 });
      else { if (!sale) llegada(); for (let i = 0; i < 12; i++) golpe(i * 0.08, 0.05, { vol: 0.12, f: 900 + r() * 900, q: 2.5 }); }
    } else if (id === 'helada') {
      if (viaja) golpe(0, 1.8, { vol: 0.11, f: 3000, q: 1, hasta: 1500 });
      else if (sale) for (let i = 0; i < 9; i++) tono(1500 + i * 190, i * 0.09, 0.2, { tipo: 'triangle', vol: 0.05 });
      else { llegada(); golpe(0.15, 0.8, { vol: 0.25, f: 2200, q: 0.5, hasta: 500 }); }
    } else if (viaja) pasos(12, 0.13, 300, 0.24);
    else { pasos(9, 0.07, 800, 0.2); if (!sale) llegada(); }
  }),
  // El planeta de los mapas del espacio: meteoritos, la rajadura y la explosión.
  // Las secuencias de los demás mapas. '@archivo:volumen' es una grabación, y '@archivo:volumen:3' puede sonar hasta tres veces encimada; el resto está hecho por código.
  secuencia: delGusto(que => {
    if (que[0] === '@') { const [n, v, voces] = que.slice(1).split(':'); let clave = n; if (voces) { const L = Array.from({ length: +voces }, (_, i) => `${n}#${i}`); clave = L.find(c => tomaDe(c).paused || tomaDe(c).ended) || L[Math.floor(Math.random() * L.length)]; } deSecuencia.add(clave); bajarMusica(4, 0.35); toma(clave, volMapa(n, +v || 0.7), voces ? 0.9 + Math.random() * 0.2 : 1); return; }
    const r = Math.random, tri = 'triangle', sie = 'sawtooth';
    ({
      // Se lleva hasta la música: queda casi muda mientras el agujero negro se traga todo.
      calla() { bajarMusica(12, 0.05); },
      temblor() { tono(42, 0, 2.8, { vol: 0.34, hasta: 30 }); golpe(0, 2.8, { vol: 0.3, f: 170, q: 0.6, filtro: 'lowpass', hasta: 50 }); for (let i = 0; i < 9; i++) golpe(i * 0.28 + r() * 0.15, 0.16, { vol: 0.09, f: 180 + r() * 380, q: 2 }); },
      cruje() { for (let i = 0; i < 12; i++) golpe(i * 0.09 + r() * 0.1, 0.09, { vol: 0.12 + r() * 0.14, f: 500 + r() * 1900, q: 3.2 }); golpe(0, 0.6, { vol: 0.2, f: 300, q: 0.8, hasta: 80 }); },
      impacto() { golpe(0, 0.9, { vol: 0.42, f: 480, q: 0.5, filtro: 'lowpass', hasta: 45 }); tono(86, 0, 0.8, { vol: 0.34, hasta: 30 }); },
      viento() { for (const [t, a, b] of [[0, 260, 820], [0.9, 820, 300], [1.9, 300, 640]]) golpe(t, 1.5, { vol: 0.13, f: a, q: 1.6, hasta: b }); },
      trueno() { golpe(0, 0.12, { vol: 0.34, f: 3000, q: 0.5, hasta: 900 }); golpe(0.04, 2.1, { vol: 0.4, f: 420, q: 0.5, filtro: 'lowpass', hasta: 45 }); golpe(0.35, 1.7, { vol: 0.22, f: 200, q: 0.7, filtro: 'lowpass', hasta: 50 }); },
      rugido() { bajarMusica(4, 0.2); for (const [f, v] of [[96, 0.2], [101, 0.17], [143, 0.12], [72, 0.2]]) { tono(f, 0, 0.5, { tipo: sie, vol: v * 0.8, hasta: f * 1.5 }); tono(f * 1.5, 0.35, 2.4, { tipo: sie, vol: v, hasta: f * 0.5 }); } golpe(0, 2.7, { vol: 0.34, f: 900, q: 0.8, hasta: 180 }); for (let i = 0; i < 26; i++) golpe(0.2 + i * 0.085, 0.07, { vol: 0.15 * (1 - i / 30), f: 420 + r() * 240, q: 2 }); },
      'gruñido'() { for (let i = 0; i < 20; i++) golpe(i * 0.065, 0.07, { vol: 0.17 * Math.sin((i + 1) / 21 * Math.PI), f: 190 + r() * 80, q: 2.4 }); tono(58, 0, 1.3, { tipo: sie, vol: 0.13, hasta: 40 }); },
      latido() { for (const t of [0, 0.26, 1.05, 1.31]) tono(62, t, 0.24, { vol: 0.42, hasta: 36 }); },
      canto() { tono(210, 0, 1.3, { vol: 0.13, hasta: 390 }); tono(390, 1.1, 1.7, { vol: 0.13, hasta: 165 }); tono(105, 0.2, 2.4, { tipo: tri, vol: 0.09, hasta: 82 }); },
      maullido() { tono(520, 0, 0.2, { tipo: tri, vol: 0.12, hasta: 860 }); tono(860, 0.14, 0.52, { tipo: tri, vol: 0.17, hasta: 430 }); tono(1720, 0.14, 0.4, { vol: 0.04, hasta: 880 }); golpe(0.1, 0.4, { vol: 0.03, f: 1500, q: 3, hasta: 800 }); },
      ronroneo() { for (let i = 0; i < 44; i++) golpe(i * 0.052, 0.05, { vol: 0.16 * Math.sin((i + 1) / 45 * Math.PI), f: 130, q: 1.6 }); },
      toque() { golpe(0, 0.09, { vol: 0.22, f: 700, q: 1.4, hasta: 260 }); },
      dado() { for (const t of [0, 0.16, 0.3, 0.4, 0.62]) golpe(t, 0.06, { vol: 0.24 - t * 0.2, f: 1700 + r() * 500, q: 3 }); },
      vidrio() { golpe(0, 0.12, { vol: 0.24, f: 2600, q: 2 }); tono(2350, 0, 0.7, { vol: 0.09 }); tono(3160, 0.02, 0.5, { vol: 0.06 }); golpe(0.12, 1.1, { vol: 0.14, f: 900, q: 0.8, hasta: 420 }); for (let i = 0; i < 6; i++) tono(500 + r() * 500, 0.3 + i * 0.12, 0.09, { vol: 0.06, hasta: 900 }); },
      burbuja() { tono(130, 0, 0.2, { vol: 0.24, hasta: 480 }); golpe(0.16, 0.16, { vol: 0.14, f: 800, q: 1.5, hasta: 260 }); tono(90, 0.2, 0.2, { vol: 0.18, hasta: 260 }); },
      brillo() { [784, 988, 1319, 1760].forEach((f, i) => tono(f, i * 0.07, 0.8, { vol: 0.07 })); },
      zumbido() { for (let i = 0; i < 4; i++) { const f = 190 + r() * 60; tono(f, i * 0.5, 0.9, { tipo: sie, vol: 0.045, hasta: f * (0.86 + r() * 0.3) }); tono(f * 1.01, i * 0.5, 0.9, { tipo: sie, vol: 0.035, hasta: f * 0.95 }); } },
      celda() { tono(620 + r() * 260, 0, 0.12, { tipo: tri, vol: 0.12, hasta: 1100 }); golpe(0, 0.05, { vol: 0.12, f: 1300, q: 2 }); },
      fanfarria() { bajarMusica(3, 0.3); [[523, 0], [659, 0.16], [784, 0.32], [1047, 0.5]].forEach(([f, t]) => { tono(f, t, t > 0.4 ? 1.1 : 0.22, { tipo: sie, vol: 0.075 }); tono(f / 2, t, t > 0.4 ? 1.1 : 0.22, { tipo: tri, vol: 0.12 }); }); },
      aleteo() { golpe(0, 0.8, { vol: 0.3, f: 190, q: 0.7, hasta: 520 }); golpe(0.6, 0.7, { vol: 0.2, f: 480, q: 0.8, hasta: 130 }); },
      falla() { for (let i = 0; i < 9; i++) tono(120 + Math.floor(r() * 14) * 130, i * 0.045, 0.04, { tipo: 'square', vol: 0.06 }); golpe(0.1, 0.25, { vol: 0.1, f: 4200, q: 0.6 }); },
      apagon() { tono(420, 0, 1.6, { tipo: sie, vol: 0.13, hasta: 26 }); tono(210, 0, 1.6, { tipo: 'square', vol: 0.06, hasta: 24 }); golpe(0, 0.4, { vol: 0.25, f: 700, q: 0.6, hasta: 90 }); },
      virus() { for (let i = 0; i < 8; i++) { tono(i % 2 ? 92 : 87, i * 0.2, 0.17, { tipo: 'square', vol: 0.1 }); tono(i % 2 ? 370 : 392, i * 0.2, 0.09, { tipo: sie, vol: 0.05 }); } tono(46, 0, 1.8, { tipo: sie, vol: 0.12 }); },
      reinicio() { bajarMusica(3, 0.3); golpe(0, 1.6, { vol: 0.34, f: 300, q: 0.6, hasta: 3600 }); tono(65, 0, 1.6, { vol: 0.35, hasta: 34 }); [262, 392, 523, 784, 1047, 1568].forEach((f, i) => tono(f, 0.15 + i * 0.09, 1.4, { tipo: tri, vol: 0.09 })); },
    })[que]?.();
  }),
  // Una grabación de los mapas a un volumen cualquiera, para comparar en Assets. Corta la que estaba sonando.
  delMapa: con((nombre, vol, hoy) => { cortarPlaneta(); deSecuencia.add(nombre); bajarMusica(4, hoy ? 0.35 : 0.65); toma(nombre, vol); }),
  callarMapa: () => cortarPlaneta(),
  planeta: delGusto(que => {
    if (que !== 'explota') cortarPlaneta();
    const r = Math.random;
    if (que === 'silbido') { tono(1500 + r() * 500, 0, 1.4, { tipo: 'sine', vol: 0.035, hasta: 260 }); golpe(0, 1.4, { vol: 0.05, f: 2600, q: 1.2, hasta: 500 }); }
    else if (que === 'impacto') { golpe(0, 0.75, { vol: 0.24, f: 420, q: 0.6, filtro: 'lowpass', hasta: 55 }); tono(88 + r() * 24, 0, 0.5, { tipo: 'sine', vol: 0.16, hasta: 36 }); golpe(0.03, 0.4, { vol: 0.07, f: 2200, q: 0.7, hasta: 700 }); }
    else if (que === 'viene') { bajarMusica(9); tono(720, 0, 2.6, { tipo: 'sawtooth', vol: 0.045, hasta: 90 }); golpe(0, 2.6, { vol: 0.2, f: 300, q: 0.6, hasta: 1900 }); }
    else if (que === 'grande') { golpe(0, 2.4, { vol: 0.5, f: 520, q: 0.5, filtro: 'lowpass', hasta: 40 }); tono(74, 0, 2.2, { tipo: 'sine', vol: 0.36, hasta: 26 }); golpe(0.05, 1.1, { vol: 0.16, f: 1900, q: 0.5, hasta: 300 }); }
    else if (que === 'grieta') { for (let i = 0; i < 16; i++) golpe(i * 0.22 + r() * 0.14, 0.14, { vol: 0.1 + r() * 0.12, f: 260 + r() * 900, q: 2.6 }); tono(40, 0, 4, { tipo: 'triangle', vol: 0.13, hasta: 54 }); }
    // Crece, se corta de golpe, queda un instante de silencio y revienta.
    else if (que === 'carga') { bajarMusica(15, 0.06); tomaDe('planeta-explota').load(); toma('planeta-carga', volMapa('planeta-carga', 0.75)); }
    else if (que === 'explota') { toma('planeta-explota', volMapa('planeta-explota', 0.94)); golpe(0, 1.6, { vol: 0.5, f: 700, q: 0.4, filtro: 'lowpass', hasta: 34 }); tono(58, 0, 3.2, { tipo: 'sine', vol: 0.4, hasta: 22 }); }
  }),
  // Los momentos del kraken en el mar.
  // El bajo es más corto, sin eco y casi no tapa la música. modo: para comparar en Assets; sin indicar, lo que eligió cada uno.
  kraken: con((que, modo = { todo: 'hoy', bajo: 'bajo', no: 'no' }[gustos.sonidos]) => {
    const r = Math.random;
    if (modo === 'no') return;
    if (que === 'bramido' && modo !== 'hoy') {
      const k = modo === 'bajo' ? 0.38 : 0.18;
      bajarMusica(2.6, 0.65);
      bocina(0, 2.2, 0.5 * k);
      tono(46, 0, 2.3, { tipo: 'sine', vol: 0.3 * k, hasta: 36 });
      golpe(0, 2.2, { vol: 0.22 * k, f: 200, q: 0.7, filtro: 'lowpass', hasta: 60 });
      return;
    }
    if (que === 'bramido') {
      // Bocina de crucero: larga y muy grave, y después su eco a lo lejos.
      bajarMusica(6);
      bocina(0, 3.6, 0.5); bocina(4.1, 1.7, 0.1);
      tono(46, 0, 3.8, { tipo: 'sine', vol: 0.3, hasta: 36 });
      golpe(0, 3.6, { vol: 0.22, f: 200, q: 0.7, filtro: 'lowpass', hasta: 60 });
      return;
    }
    if (que === 'chorro') { golpe(0, 0.5, { vol: 0.3, f: 300, q: 0.7, filtro: 'lowpass', hasta: 70 }); golpe(0.05, 2.3, { vol: 0.2, f: 900, q: 0.5, hasta: 2600 }); }
    else if (que === 'tentaculo') { golpe(0, 0.6, { vol: 0.2, f: 1500, q: 0.6, hasta: 350 }); tono(150, 0.05, 0.6, { tipo: 'triangle', vol: 0.09, hasta: 62 }); }
    else if (que === 'golpe') { golpe(0, 0.5, { vol: 0.32, f: 700, q: 0.6, filtro: 'lowpass', hasta: 90 }); golpe(0.05, 0.7, { vol: 0.12, f: 2600, q: 0.5, hasta: 900 }); }
    else if (que === 'barco') for (let i = 0; i < 7; i++) golpe(i * 0.07 + r() * 0.05, 0.09, { vol: 0.24, f: 500 + r() * 900, q: 2.5 });
    else golpe(0, 1.2, { vol: 0.24, f: 800, q: 0.6, filtro: 'lowpass', hasta: 80 });
  }),
  // Aparición temática de una pieza nueva: la grabación de cada imperio, pensada para durar lo que su animación.
  // Si falta el archivo suena la versión hecha por código, con d de duración.
  aparicion(civ, tipo, d, otro) {
    if (callado) return;
    const a = new Audio(`/sonidos/${otro || `nacer-${civ}-${tipo}`}.mp3`);
    a.volume = volEfecto(0.7);
    a.addEventListener('error', () => sonido.aparicionCodigo(civ, tipo, d), { once: true });
    a.play().catch(() => {});
  },
  // Carta recién comprada: el destello va con la vuelta, a los `vuelta` segundos. El monumento suena desde el principio.
  suelto(nombre, vol = 0.5) { archivo(nombre, vol); },
  descubrir(tipo, vuelta) {
    if (tipo === 'monumento') { bajarMusica(4, 0.25); archivo('monumento', 0.75); }
    else setTimeout(() => archivo('descubrir', 0.55), vuelta * 1000);
  },
  aparicionCodigo: con((civ, tipo, d) => {
    const r = Math.random, camino = tipo === 'camino', toque = (t, vol) => setTimeout(() => archivo('impacto', vol), t * 1000);
    const asienta = tipo === 'ciudad' ? 0.9 : 0.6;
    // Los pueblos suenan cortos y livianos: pocos golpes y tres notas al terminar.
    if (tipo === 'aldea') {
      const seco = (t, f, vol = 0.24) => golpe(d * t, 0.14, { vol, f, q: 1, filtro: 'lowpass', hasta: f * 0.35 });
      const notas = { muertos: [147, 175, 220], roma: [392, 494, 587], egipto: [587, 740, 880], china: [784, 880, 1047], maya: [330, 392, 494], india: [740, 880, 1175], orcos: [110, 123, 165], elfos: [1047, 1319, 1568] }[civ];
      if (civ === 'muertos') { for (let i = 0; i < 9; i++) golpe(d * (0.04 + i * 0.08), 0.035, { vol: 0.15, f: 1300 + r() * 1700, q: 5 }); seco(0.37, 240); }
      else if (civ === 'roma') for (let i = 0; i < 9; i++) { const t = 0.18 + i * 0.065; tono(1500 + r() * 700, d * t, 0.07, { tipo: 'triangle', vol: 0.05 }); golpe(d * t, 0.03, { vol: 0.1, f: 2600, q: 3 }); }
      else if (civ === 'egipto') { golpe(0, d * 0.45, { vol: 0.12, f: 1200, q: 0.9, hasta: 3000 }); golpe(d * 0.42, d * 0.4, { vol: 0.12, f: 3600, q: 0.6, filtro: 'highpass', hasta: 1800 }); }
      else if (civ === 'china') for (let i = 0; i < 8; i++) { seco(0.05 + i * 0.075, 260, 0.18); if (i % 3 === 0) golpe(d * (0.05 + i * 0.075), 0.2, { vol: 0.05, f: 6200, q: 0.8, filtro: 'highpass' }); }
      else if (civ === 'maya') { golpe(0, d * 0.32, { vol: 0.18, f: 260, q: 1.6, hasta: 380 }); for (const t of [0.31, 0.46, 0.64]) seco(t, 380); }
      else if (civ === 'india') { tono(293.7, 0, d * 0.7, { tipo: 'triangle', vol: 0.05 }); golpe(d * 0.44, 0.5, { vol: 0.14, f: 800, q: 0.6, hasta: 2600 }); }
      else if (civ === 'orcos') for (const t of [0.26, 0.56]) { golpe(d * t, 0.3, { vol: 0.38, f: 420, q: 0.8, filtro: 'lowpass', hasta: 90 }); tono(150, d * t, 0.16, { tipo: 'triangle', vol: 0.13, hasta: 80 }); }
      else { tono(1568, 0, d * 0.12, { tipo: 'sine', vol: 0.06, hasta: 620 }); [523, 659, 784, 880].forEach((f, i) => tono(f, d * (0.2 + i * 0.12), 0.6, { tipo: 'triangle', vol: 0.06 })); }
      notas.forEach((f, i) => tono(f, d * 0.8 + i * 0.08, 0.5, { tipo: 'triangle', vol: 0.09 }));
      return;
    }
    if (civ === 'muertos') {
      // Tierra que se rompe, huesos que crujen y un lamento grave.
      golpe(0, d * 0.7, { vol: 0.3, f: 90, q: 0.8, filtro: 'lowpass', hasta: 170 });
      for (const f of [98, 116.5, 147]) tono(f, d * 0.1, d * 0.75, { tipo: 'triangle', vol: 0.06, hasta: f * 1.06 });
      for (let i = 0; i < (camino ? 14 : 20); i++) golpe(d * 0.03 + (i / 20) * d * 0.72 + r() * 0.05, 0.035, { vol: 0.17, f: 1300 + r() * 1700, q: 5 });
      if (!camino) { golpe(d * 0.37, 0.6, { vol: 0.4, f: 240, q: 0.7, filtro: 'lowpass', hasta: 60 }); toque(d * 0.83, asienta); }
    } else if (civ === 'roma') {
      if (camino) {
        // Paso de marcha y losas que caen.
        for (let t = 0.1; t < d * 0.88; t += 0.3) golpe(t, 0.09, { vol: 0.3, f: 210, q: 1, filtro: 'lowpass', hasta: 90 });
        for (let i = 0; i < 16; i++) golpe(d * (0.14 + (i / 16) * 0.68), 0.05, { vol: 0.16, f: 700 + r() * 500, q: 2.5 });
      } else {
        for (let i = 0; i < 10; i++) golpe(d * (0.02 + i * 0.013), 0.06, { vol: 0.18, f: 420 + r() * 250, q: 2.5 });
        for (let i = 0; i < 24; i++) { const t = d * (0.17 + (i / 24) * 0.6) + r() * 0.03; tono(1500 + r() * 700, t, 0.07, { tipo: 'triangle', vol: 0.05 }); golpe(t, 0.03, { vol: 0.12, f: 2600, q: 3 }); }
        for (let i = 0; i < 6; i++) golpe(d * (0.82 + i * 0.016), 0.1, { vol: 0.22, f: 500 + r() * 300, q: 1.5, hasta: 200 });
        metal([392, 494, 587], d * 0.84, 0.18, 0.03); metal([523, 659, 784], d * 0.84 + 0.2, 0.6, 0.035);
      }
    } else if (civ === 'china') {
      if (camino) { golpe(0, d * 0.7, { vol: 0.11, f: 2600, q: 0.7, hasta: 4200 }); for (let i = 0; i < 9; i++) tono([587, 659, 784, 880, 1047][i % 5], d * (0.12 + i * 0.075), 0.35, { tipo: 'triangle', vol: 0.08 }); }
      else {
        // Tambor de fiesta que se apura, platillos y fuegos artificiales.
        for (let i = 0; i < 16; i++) golpe(d * 0.66 * Math.sqrt(i / 16), 0.14, { vol: 0.28, f: 170, q: 1, filtro: 'lowpass', hasta: 70 });
        for (let i = 0; i < 5; i++) golpe(d * (0.1 + i * 0.13), 0.35, { vol: 0.07, f: 6200, q: 0.8, filtro: 'highpass' });
        for (let i = 0; i < 3; i++) { golpe(d * (0.72 + i * 0.055), 0.45, { vol: 0.25, f: 900, q: 0.6, filtro: 'lowpass', hasta: 120 }); for (let j = 0; j < 6; j++) golpe(d * (0.75 + i * 0.055) + r() * 0.35, 0.03, { vol: 0.09, f: 4200, q: 3 }); }
        [523, 587, 784, 1047].forEach((f, i) => tono(f, d * 0.74 + i * 0.09, 0.6, { tipo: 'triangle', vol: 0.09 }));
      }
    } else if (civ === 'maya') {
      if (camino) { for (let t = 0.12; t < d * 0.74; t += 0.13) golpe(t, 0.05, { vol: 0.2, f: 330 + r() * 80, q: 1.5, filtro: 'lowpass' }); golpe(0.1, d * 0.7, { vol: 0.1, f: 3000, q: 0.6, filtro: 'highpass', hasta: 1800 }); tono(120, d * 0.74, 0.5, { tipo: 'sawtooth', vol: 0.09, hasta: 62 }); }
      else {
        // Piedra que raspa al girar, el golpe del encaje y un caracol.
        golpe(0, d * 0.34, { vol: 0.26, f: 210, q: 1.6, hasta: 330 });
        for (let i = 0; i < 3; i++) golpe(d * (0.31 + i * 0.022), 0.12, { vol: 0.34, f: 420, q: 1, filtro: 'lowpass', hasta: 90 });
        for (let i = 0; i < 4; i++) golpe(d * (0.44 + i * 0.09), 0.3, { vol: 0.32, f: 260, q: 0.8, filtro: 'lowpass', hasta: 60 });
        for (const f of [220, 330]) tono(f, d * 0.42, d * 0.42, { tipo: 'triangle', vol: 0.09, hasta: f * 1.12 });
        toque(d * 0.8, asienta * 0.8);
      }
    } else if (civ === 'india') {
      // Campanas sobre una nota larga; al abrirse el loto, un soplo.
      for (const f of [146.8, 220, 293.7]) tono(f, 0, d * 0.9, { tipo: 'triangle', vol: 0.045 });
      if (camino) for (let t = 0.15; t < d * 0.8; t += 0.34) { golpe(t, 0.16, { vol: 0.26, f: 150, q: 1, filtro: 'lowpass', hasta: 60 }); tono(1760 + r() * 500, t + 0.08, 0.25, { tipo: 'sine', vol: 0.05 }); }
      else { golpe(d * 0.44, 0.9, { vol: 0.2, f: 700, q: 0.6, hasta: 3000 }); for (let i = 0; i < 5; i++) golpe(d * (0.48 + i * 0.045), 0.2, { vol: 0.1, f: 1300, q: 0.7, hasta: 500 }); }
      [587, 622, 740, 880, 932, 1175].forEach((f, i) => tono(f, d * (camino ? 0.74 : 0.5) + i * 0.1, 0.7, { tipo: 'triangle', vol: 0.08 }));
    } else if (civ === 'orcos') {
      if (camino) { for (let i = 0; i < 6; i++) { golpe(d * (0.12 + i * 0.103), 0.22, { vol: 0.32, f: 240, q: 0.9, filtro: 'lowpass', hasta: 70 }); tono(105 + r() * 25, d * (0.12 + i * 0.103), 0.16, { tipo: 'sawtooth', vol: 0.06, hasta: 75 }); } tono(130, d * 0.78, 0.45, { tipo: 'sawtooth', vol: 0.1, hasta: 190 }); }
      else {
        for (const g of [0.2, 0.39, 0.58]) { golpe(d * g, 0.7, { vol: 0.5, f: 320, q: 0.7, filtro: 'lowpass', hasta: 40 }); tono(72, d * g, 0.5, { tipo: 'triangle', vol: 0.2, hasta: 34 }); golpe(d * (g - 0.05), 0.2, { vol: 0.09, f: 500, q: 1, hasta: 1500 }); for (let i = 0; i < 5; i++) golpe(d * g + 0.05 + r() * 0.3, 0.06, { vol: 0.13, f: 600 + r() * 700, q: 2 }); toque(d * g, asienta * 0.7); }
        for (const f of [82, 110, 123]) tono(f, d * 0.66, 0.9, { tipo: 'sawtooth', vol: 0.06, hasta: f * 1.2 });
      }
    } else if (civ === 'elfos') {
      // Arpa que sube, brisa de hojas y destellos.
      const notas = [392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319];
      notas.forEach((f, i) => tono(f, d * (0.1 + i * 0.062), 0.8, { tipo: 'triangle', vol: 0.075 }));
      golpe(d * 0.1, d * 0.7, { vol: 0.07, f: 4200, q: 0.5, filtro: 'highpass', hasta: 2600 });
      if (!camino) { tono(1568, 0, d * 0.12, { tipo: 'sine', vol: 0.07, hasta: 520 }); for (const f of [196, 294, 392]) tono(f, d * 0.2, d * 0.6, { tipo: 'sine', vol: 0.06 }); }
      [1568, 1760, 2093].forEach((f, i) => tono(f, d * 0.78 + i * 0.09, 0.6, { tipo: 'sine', vol: 0.06 }));
    } else {
      // Viento con arena, y campanitas cuando brilla el sol.
      golpe(0, d * 0.5, { vol: 0.14, f: 1200, q: 0.9, hasta: 3200 });
      golpe(d * 0.42, d * 0.45, { vol: 0.16, f: 3600, q: 0.6, filtro: 'highpass', hasta: 1800 });
      if (camino) for (let i = 0; i < 18; i++) golpe(d * (0.14 + i * 0.036), 0.02, { vol: 0.07, f: 3400 + r() * 900, q: 4 });
      else tono(110, d * 0.1, d * 0.75, { tipo: 'triangle', vol: 0.09, hasta: 165 });
      [587, 622, 740, 880, 1175].forEach((f, i) => tono(f, d * 0.8 + i * 0.07, 0.6, { tipo: 'triangle', vol: 0.09 }));
    }
  }),
  // La grabación de una amenaza cuando empieza a moverse, o un poco después (ESPERAN). El incendio sale con un disparo de flecha y enseguida arde.
  mudarGrabado(id) {
    const propio = SONIDOS_SKIN.bandidos[id], turno = ++turnoAmbiente, espera = ESPERAN[id] || 0;
    // Si en el medio empieza otra cosa, lo que faltaba ya no suena.
    const luego = (ms, f) => { if (ms) setTimeout(() => { if (turno === turnoAmbiente) f(); }, ms); else f(); };
    if (ambiente) ambiente.pause();
    if (id !== 'incendio') { luego(espera, () => material('ladron', propio, { desde: MUDOS[id] || 0, hasta: 4200 })); return; }
    luego(espera, () => archivo('flecha-fuego', 0.85));
    luego(espera + 550, () => material('ladron', propio, { hasta: 3800 }));
  },
  // Una loseta que cae al dar la vuelta, en la conquista de la isla.
  loseta: con(() => golpe(0, 0.13, { vol: 0.2, f: 240 + Math.random() * 160, q: 0.8, filtro: 'lowpass', hasta: 90 })),
  fuego: con(() => { golpe(0, 0.35, { vol: 0.13, f: 500 + Math.random() * 500, q: 0.8, hasta: 160 }); for (let i = 0; i < 4; i++) golpe(0.12 + Math.random() * 0.4, 0.04, { vol: 0.05, f: 3500, q: 2 }); }),
  // Cuando despierta la figura de un dado especial.
  // Los especiales tienen su sonido; los demás, una campanita.
  dadoUno(id) { if (SONIDOS_SKIN.dado[id]) archivo(SONIDOS_SKIN.dado[id], id === 'muertos' ? 0.85 : 0.6); else this.campanita(); },
  campanita: con(() => { tono(784, 0, 0.5, { tipo: 'triangle', vol: 0.1 }); tono(1175, 0.09, 0.7, { tipo: 'triangle', vol: 0.08 }); }),
  // Un logro que arde: la llamarada al empezar y el crepitar hasta que se deshace.
  quema: con(() => {
    golpe(0.55, 1.1, { vol: 0.26, f: 300, q: 0.6, hasta: 1500 }); golpe(1.2, 2, { vol: 0.17, f: 900, q: 0.5, hasta: 180 });
    for (let i = 0; i < 34; i++) golpe(0.8 + Math.random() * 2.4, 0.02 + Math.random() * 0.03, { vol: 0.05 + Math.random() * 0.09, f: 1800 + Math.random() * 3600, q: 3 });
    [392, 330, 262, 196].forEach((f, i) => tono(f, 0.9 + i * 0.42, 0.7, { tipo: 'triangle', vol: 0.07 }));
  }),
  // La ruta más larga: la criatura entra en picada y corre, con tambores que se aprietan. Las que pisan el suelo galopan; las otras baten el aire.
  rutaArranca: con((civ, n) => {
    const corre = 0.95 + n * 0.14, r = Math.random, pisa = ['india', 'orcos', 'elfos', 'egipto'].includes(civ);
    bajarMusica(corre + 5.5, 0.12);
    golpe(0, 0.65, { vol: 0.34, f: 3200, q: 0.8, hasta: 260 });
    golpe(0.55, corre, { vol: 0.16, f: 240, q: 1.6, hasta: 4200 }); tono(55, 0.55, corre, { tipo: 'sawtooth', vol: 0.09, hasta: 165 });
    for (let t = 0.6, paso = 0.26; t < 0.6 + corre; t += paso, paso = Math.max(0.1, paso * 0.9)) {
      tono(92, t, 0.24, { vol: 0.42, hasta: 38 }); golpe(t, 0.12, { vol: 0.2, f: 420, q: 0.7, filtro: 'lowpass' });
      if (pisa) for (const d of [0.05, 0.1]) golpe(t + d + r() * 0.01, 0.05, { vol: 0.26, f: 620 + r() * 260, q: 1.4 });
      else golpe(t, paso * 1.1, { vol: 0.17, f: 900, q: 0.9, hasta: 320 });
    }
  }),
  // Cada camino que se enciende: un fogonazo y una nota más aguda que la anterior.
  pasoRuta: con((i, de) => {
    const escala = [0, 3, 5, 7, 10], f = 196 * 2 ** ((escala[i % 5] + 12 * Math.floor(i / 5)) / 12);
    tono(f, 0, 0.5, { tipo: 'sawtooth', vol: 0.07 }); tono(f * 2, 0, 0.4, { tipo: 'triangle', vol: 0.12 }); tono(f * 3, 0.02, 0.25, { vol: 0.04 });
    golpe(0, 0.32, { vol: 0.24, f: 2600, q: 0.6, hasta: 380 });
    if (i === de - 1) [1, 1.5, 2, 3].forEach(k => tono(f * k, 0.05, 1.3, { tipo: 'sawtooth', vol: 0.05 }));
  }),
  // Despega y viene hacia la pantalla: la voz grabada de su imperio y un zumbido que crece hasta el golpe final.
  rutaVuela: con(civ => {
    archivo(`dado-${civ}`, 0.75);
    golpe(0, 1.4, { vol: 0.12, f: 260, q: 1.1, hasta: 1500 }); golpe(0.7, 0.75, { vol: 0.42, f: 420, q: 0.8, hasta: 5200 });
    tono(70, 0.1, 1.35, { tipo: 'sawtooth', vol: 0.12, hasta: 280 });
    setTimeout(() => archivo('impacto', 0.95), 1450); tono(82, 1.45, 1.4, { vol: 0.6, hasta: 26 }); golpe(1.45, 0.8, { vol: 0.5, f: 2400, q: 0.5, filtro: 'lowpass', hasta: 80 });
    [1, 1.25, 1.5, 2, 2.5].forEach((k, j) => tono(392 * k, 1.5 + j * 0.05, 1.6, { tipo: 'triangle', vol: 0.09 }));
  }),
  // Escenas del Mayor Ejército y el Mayor Puerto: cada momento con su sonido.
  hazana: con((que, n = 0, civ) => {
    const r = Math.random, bronce = (f, t, d, vol) => { tono(f, t, d, { tipo: 'sawtooth', vol }); tono(f * 1.005, t, d, { tipo: 'sawtooth', vol: vol * 0.7 }); tono(f / 2, t, d, { tipo: 'square', vol: vol * 0.4 }); };
    const bombo = (t, vol = 0.5) => { tono(95, t, 0.4, { vol, hasta: 32 }); golpe(t, 0.18, { vol: vol * 0.5, f: 420, q: 0.7, filtro: 'lowpass' }); };
    const agua = (t, d, vol) => { golpe(t, d, { vol, f: 1500, q: 0.4, hasta: 260 }); golpe(t, d * 1.3, { vol: vol * 0.6, f: 260, q: 0.6, filtro: 'lowpass', hasta: 70 }); };
    if (que === 'prepara') {
      const propias = n === 'marcha' ? ['llama', 'pasos', 'golpe', 'carga'].map(x => `marcha-${x}-${civ}`).concat('estandarte') : n === 'ola' ? [`ola-voz-${civ}`, 'ola-crece', 'ola-rompe', 'ola-escurre'] : [];
      for (const x of propias) tomaDe(x).load();
    }
    else if (que === 'corta') for (const a of deHazana.values()) a.pause();
    // La marcha: la llamada de cada imperio, su paso, su golpe de escudos y la montura de su jefe.
    else if (que === 'cuerno') { bajarMusica(9, 0.1); toma(`marcha-llama-${civ}`, 0.75); }
    else if (que === 'pasos') toma(`marcha-pasos-${civ}`, 0.75);
    // Tres golpes: cada uno más fuerte y más grave que el anterior.
    else if (que === 'escudos') { toma(`marcha-golpe-${civ}`, 0.7 + n * 0.12, 1.08 - n * 0.08); bombo(0, 0.3 + n * 0.12); if (n === 2) archivo('impacto', 0.5); }
    else if (que === 'quiebra') for (let i = 0; i < 6; i++) golpe(0.05 + i * 0.05 + r() * 0.03, 0.08, { vol: 0.25, f: 700 + r() * 900, q: 2.5 });
    else if (que === 'galope') { toma(`marcha-carga-${civ}`, 0.95); golpe(0.4, 1, { vol: 0.2, f: 380, q: 0.8, hasta: 4600 }); }
    else if (que === 'planta') { toma('estandarte', 0.9); archivo('impacto', 0.6); [1, 1.25, 1.5, 2].forEach((k, j) => tono(392 * k, 0.05 + j * 0.05, 1.4, { tipo: 'triangle', vol: 0.06 })); }
    else if (que === 'clava') { archivo('impacto', 0.95); tono(82, 0, 1.3, { vol: 0.6, hasta: 26 }); golpe(0, 0.7, { vol: 0.45, f: 2400, q: 0.5, filtro: 'lowpass', hasta: 80 }); [1, 1.25, 1.5, 2].forEach((k, j) => tono(392 * k, 0.05 + j * 0.05, 1.4, { tipo: 'triangle', vol: 0.08 })); }
    else if (que === 'cae') { bajarMusica(8.5, 0.1); golpe(0, 0.5, { vol: 0.35, f: 3000, q: 0.9, hasta: 300 }); golpe(0.3, 0.5, { vol: 0.3, f: 3400, q: 0.9, hasta: 340 }); }
    else if (que === 'pisa') { bombo(0, 0.7); golpe(0, 0.5, { vol: 0.4, f: 700, q: 0.5, filtro: 'lowpass', hasta: 80 }); }
    else if (que === 'grito') archivo(`dado-${civ}`, 0.75);
    else if (que === 'carga') for (let i = 0; i < 6; i++) bombo(i * 0.1, 0.25 + i * 0.06);
    else if (que === 'choque') { archivo('impacto', 1); for (const [f, v] of [[880, 0.12], [1320, 0.1], [2093, 0.08], [3130, 0.05]]) tono(f, 0, 1.3, { tipo: 'triangle', vol: v }); golpe(0, 0.4, { vol: 0.5, f: 4200, q: 1.2, hasta: 1400 }); for (let i = 0; i < 9; i++) golpe(0.12 + i * 0.08, 0.07, { vol: 0.14, f: 3200 + r() * 1800, q: 4 }); tono(60, 0, 0.9, { tipo: 'sawtooth', vol: 0.16, hasta: 120 }); }
    else if (que === 'gana') { bombo(0, 0.8); golpe(0, 0.8, { vol: 0.4, f: 500, q: 0.8, hasta: 3200 }); archivo('vitoreo', 0.4); }
    else if (que === 'agua') agua(0, 0.9, 0.4);
    else if (que === 'salto') { golpe(0, 0.85, { vol: 0.38, f: 320, q: 0.8, hasta: 4200 }); tono(80, 0, 0.9, { tipo: 'sawtooth', vol: 0.1, hasta: 260 }); }
    else if (que === 'noche') { bajarMusica(8.5, 0.08); tono(55, 0, 2.4, { tipo: 'sawtooth', vol: 0.1, hasta: 41 }); golpe(0, 1.6, { vol: 0.12, f: 200, q: 1, hasta: 700 }); }
    else if (que === 'lluvia') for (let i = 0; i < 26; i++) golpe(i * 0.05 + r() * 0.04, 0.5, { vol: 0.055, f: 4200 + r() * 1800, q: 2.5, hasta: 900 });
    else if (que === 'flecha') { golpe(0, 0.06, { vol: 0.22, f: 600 + r() * 500, q: 1.8 }); golpe(0.01, 0.3, { vol: 0.1, f: 2400, q: 0.6, hasta: 700 }); }
    else if (que === 'prende') { bombo(0, 0.6); golpe(0, 1.6, { vol: 0.42, f: 260, q: 0.6, hasta: 1700 }); golpe(0.5, 1.1, { vol: 0.3, f: 420, q: 0.8, hasta: 5200 }); archivo('magia', 0.5); }
    else if (que === 'faro') { if (!n) bajarMusica(9.5, 0.1); const f = [262, 330, 392, 523, 659][Math.min(4, n)]; tono(f, 0, 1.1, { tipo: 'triangle', vol: 0.16 }); tono(f * 2, 0, 0.7, { vol: 0.06 }); golpe(0, 0.5, { vol: 0.18, f: 600, q: 0.7, hasta: 2600 }); }
    else if (que === 'flota') { bocina(0, 0.9, 0.16); bocina(0.75, 0.9, 0.12); agua(0.2, 1.6, 0.14); }
    else if (que === 'hierve') { if (civ === 'muertos') bajarMusica(8.5, 0.1); golpe(0, 1.6, { vol: 0.3, f: 120, q: 0.7, filtro: 'lowpass', hasta: 420 }); for (let i = 0; i < 12; i++) tono(120 + r() * 160, i * 0.1, 0.12, { vol: 0.07, hasta: 300 + r() * 200 }); }
    else if (que === 'coloso') { agua(0, 1.8, 0.42); tono(48, 0, 2, { tipo: 'sawtooth', vol: 0.24, hasta: 66 }); archivo(`dado-${civ}`, 0.6); bombo(0, 0.7); }
    else if (que === 'alza') { bronce(196, 0, 1.2, 0.07); bronce(294, 0.05, 1.2, 0.07); golpe(0.3, 0.9, { vol: 0.35, f: 420, q: 0.8, hasta: 5000 }); }
    // La gran ola: el mar que crece, con la voz de lo que cada imperio trae adentro.
    else if (que === 'ola') { bajarMusica(8.5, 0.08); toma('ola-crece', 0.85); toma(`ola-voz-${civ}`, 0.8); }
    else if (que === 'viene') tono(50, 0, 0.85, { tipo: 'sawtooth', vol: 0.14, hasta: 150 });
    else if (que === 'rompe') { toma('ola-rompe', 1); archivo('impacto', 0.55); }
    else if (que === 'escurre') { toma('ola-escurre', 0.8); [1, 1.25, 1.5, 2].forEach((k, j) => tono(440 * k, 0.45 + j * 0.06, 1.3, { tipo: 'triangle', vol: 0.07 })); }
    else if (que === 'tentaculo') { sonido.kraken('chorro'); sonido.kraken('tentaculo'); }
    else if (que === 'ruge') { bocina(0, 1, 0.45); tono(46, 0, 1.1, { vol: 0.3, hasta: 36 }); }
    else if (que === 'escupe') { bombo(0, 0.8); tono(70, 0, 0.35, { tipo: 'square', vol: 0.2, hasta: 260 }); agua(0, 0.8, 0.35); golpe(0.1, 0.75, { vol: 0.3, f: 380, q: 0.9, hasta: 3000 }); }
    else if (que === 'monedas') { golpe(0, 0.4, { vol: 0.2, f: 420, q: 3, hasta: 900 }); for (let i = 0; i < 22; i++) tono(2100 + r() * 2300, 0.1 + i * 0.045, 0.16, { tipo: 'triangle', vol: 0.05 }); archivo('magia', 0.5); }
  }),
  // Final de partida: todos oyen lo mismo, el tema del imperio que ganó con la gente festejando. Al que no ganó le llega un poco más bajo.
  victoria(civ, gano = true) {
    const soltar = bajarMusica(7, 0.08);
    archivo('vitoreo', gano ? 0.5 : 0.35);
    const al = cantar(civ, gano ? 0.85 : 0.6, 6.5);
    if (al) al(soltar);
  },
  // Al elegir un imperio en el menú suena su tema. Suave es para la ficha de un jugador: dos segundos y bajito.
  // Con null se corta el que esté sonando.
  muestra(civ, suave = false) {
    const al = cantar(civ, suave ? 0.28 : 0.55, suave ? 2 : 6.5);
    if (al) al(suave ? bajarMusica(2, 0.45) : bajarMusica(6));
  },
  // Momentos de la partida, con su grabación.
  inicio() { bajarMusica(3.5, 0.3); archivo('inicio', 0.6); },
  saqueo(mio) { archivo('saqueo', mio ? 0.85 : 0.4); },
  alerta() { bajarMusica(3, 0.2); archivo('alerta', 0.6); },
  fanfarria: con(() => {
    const DO = [262, 330, 392, 523], FA = [349, 440, 523, 698], SOL = [392, 494, 587, 784], LAm = [220, 330, 440, 523];
    for (const t of [0, 0.3, 0.45, 0.6]) timbal(t, 0.4);
    metal(DO, 0, 0.28); metal(DO, 0.3, 0.13); metal(DO, 0.45, 0.13); metal(SOL, 0.6, 0.85);
    timbal(1.5, 0.45); metal(LAm, 1.5, 0.7); timbal(2.25, 0.45); metal(FA, 2.25, 0.7);
    for (const t of [3, 3.18, 3.36]) timbal(t, 0.42);
    metal(SOL, 3, 0.5); metal([523, 659, 784, 1047, 1319], 3.55, 2.6, 0.075);
    timbal(3.55, 0.6);
    tono(131, 3.55, 2.6, { tipo: 'sawtooth', vol: 0.09 });
    for (const [f, t] of [[1047, 3.6], [1319, 3.85], [1568, 4.1], [2093, 4.35], [1568, 4.7], [2093, 5.05]]) tono(f, t, 0.9, { tipo: 'triangle', vol: 0.1 });
    for (let i = 0; i < 10; i++) golpe(3.55 + i * 0.05, 0.4, { vol: 0.05, f: 7000, q: 0.5, filtro: 'highpass' });
  }),
};
