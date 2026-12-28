// Genera una isla de hexágonos al azar, con sus vértices y aristas.

import { RES, N_PUERTOS } from './consts.js';

const SQ3 = Math.sqrt(3);
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

export function mezclar(lista, rng) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Panal de 19 casillas: cuántas hay de cada terreno. Dónde cae cada una es al azar.
export const REPARTO = { bosque: 5, pradera: 4, campos: 3, barrial: 3, montana: 3, desierto: 1 };
// Fichas de número, en el orden fijo en que se reparten recorriendo el panal en espiral:
// la casilla que lleva el 5 es la primera, la del 2 la segunda, y así. El desierto no lleva número y se saltea.
export const SECUENCIA = [5, 2, 6, 3, 8, 10, 9, 12, 11, 4, 8, 10, 9, 4, 11, 5, 6, 3];

// Recorre el panal de afuera hacia adentro, girando: anillo exterior, anillo interior y centro.
function espiral(radio, esquina, horario) {
  const celdas = [];
  for (let R = radio; R >= 1; R--) {
    const anillo = [];
    let q = DIRS[esquina][0] * R, r = DIRS[esquina][1] * R;
    for (let lado = 0; lado < 6; lado++) {
      const [dq, dr] = DIRS[(esquina + 2 + lado) % 6];
      for (let paso = 0; paso < R; paso++) { anillo.push({ q, r }); q += dq; r += dr; }
    }
    // Espiral continua: cada anillo arranca en la casilla que sigue a la última del anterior
    // (la 13 queda pegada a la 12, a la 1 y a la 2) y gira en el mismo sentido.
    celdas.push(...(horario ? anillo : [anillo[0], ...anillo.slice(1).reverse()]));
  }
  celdas.push({ q: 0, r: 0 });
  return celdas;
}

export function generarTablero(rng) {
  const tierra = espiral(2, Math.floor(rng() * 6), rng() < 0.5);
  const terrenosMezclados = mezclar(Object.entries(REPARTO).flatMap(([t, n]) => Array(n).fill(t)), rng);

  // El id de cada casilla es su lugar en la espiral. Números: se reparten en orden siguiendo la espiral; el desierto se saltea.
  let k = 0;
  const t = armarCasillas(tierra.map((c, id) => ({ ...c, terreno: terrenosMezclados[id], num: terrenosMezclados[id] === 'desierto' ? null : SECUENCIA[k++] })));
  return { ...t, puertos: repartirPuertos(t, rng) };
}

// El mismo tablero a partir de sus casillas { q, r, terreno, num }, en orden, y sus puertos { arista, tipo }.
export function armarTablero(celdas, muelles) {
  const t = armarCasillas(celdas), puertos = [];
  for (const m of muelles) ponerPuerto(t, puertos, t.aristas[m.arista], m.tipo);
  return { ...t, puertos };
}

function armarCasillas(celdas) {
  const clave = c => c.q + ',' + c.r;
  const casillas = celdas.map((c, id) => ({
    id, q: c.q, r: c.r,
    x: SQ3 * (c.q + c.r / 2), z: 1.5 * c.r,
    terreno: c.terreno, num: c.num, vertices: [], vecinas: [],
  }));
  const porClave = new Map(casillas.map(c => [clave(c), c]));
  for (const c of casillas) {
    for (const [dq, dr] of DIRS) {
      const v = porClave.get((c.q + dq) + ',' + (c.r + dr));
      if (v) c.vecinas.push(v.id);
    }
  }

  const vertices = [];
  const aristas = [];
  const vPorClave = new Map();
  const aPorClave = new Map();
  const vertice = (x, z) => {
    const k = Math.round(x * 100) + ',' + Math.round(z * 100);
    if (!vPorClave.has(k)) {
      const v = { id: vertices.length, x, z, casillas: [], vecinos: [], aristas: [], edificio: null, puerto: null };
      vertices.push(v);
      vPorClave.set(k, v);
    }
    return vPorClave.get(k);
  };
  for (const c of casillas) {
    const vs = [];
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 180) * (30 + 60 * i);
      const v = vertice(c.x + Math.cos(ang), c.z + Math.sin(ang));
      v.casillas.push(c.id);
      vs.push(v);
    }
    c.vertices = vs.map(v => v.id);
    for (let i = 0; i < 6; i++) {
      const a = vs[i], b = vs[(i + 1) % 6];
      const k = Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id);
      if (!aPorClave.has(k)) {
        const ar = { id: aristas.length, a: a.id, b: b.id, dueno: null, casillas: [] };
        aristas.push(ar);
        aPorClave.set(k, ar);
        a.vecinos.push(b.id); b.vecinos.push(a.id);
        a.aristas.push(ar.id); b.aristas.push(ar.id);
      }
      aPorClave.get(k).casillas.push(c.id);
    }
  }

  return { casillas, vertices, aristas };
}

function ponerPuerto({ casillas, vertices }, puertos, a, tipo) {
  const x = (vertices[a.a].x + vertices[a.b].x) / 2, z = (vertices[a.a].z + vertices[a.b].z) / 2;
  const c = casillas[a.casillas[0]];
  const d = Math.hypot(x - c.x, z - c.z);
  const id = puertos.length;
  puertos.push({ id, arista: a.id, a: a.a, b: a.b, tipo, x, z, nx: (x - c.x) / d, nz: (z - c.z) / d });
  vertices[a.a].puerto = id;
  vertices[a.b].puerto = id;
}

function repartirPuertos(t, rng) {
  const { vertices, aristas } = t;
  // Puertos: repartidos por la costa, cada uno sobre una arista que da al mar.
  const costa = aristas.filter(a => a.casillas.length === 1)
    .map(a => ({ a, x: (vertices[a.a].x + vertices[a.b].x) / 2, z: (vertices[a.a].z + vertices[a.b].z) / 2 }))
    .sort((p, q) => Math.atan2(p.z, p.x) - Math.atan2(q.z, q.x));
  const tiposPuerto = mezclar([...RES, null, null, null], rng).slice(0, N_PUERTOS);
  const puertos = [];
  const paso = costa.length / tiposPuerto.length;
  const ini = rng() * paso;
  tiposPuerto.forEach((tipo, i) => {
    for (let k = 0; k < 4; k++) {
      const { a } = costa[(Math.floor(ini + i * paso) + k) % costa.length];
      if (vertices[a.a].puerto !== null || vertices[a.b].puerto !== null) continue;
      ponerPuerto(t, puertos, a, tipo);
      break;
    }
  });
  return puertos;
}
