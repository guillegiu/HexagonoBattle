// Piezas del tablero: pueblos, ciudades, caminos, puertos, bandidos y terrenos con movimiento.
// Lo que se mueve deja su función en userData.animar(t, dt).

import * as THREE from 'three';
import { conMando } from './mando.js';
import { RES_INFO } from '../juego/consts.js';
import { M, poner, caja, cil, cono, cupula, tejado, EDIFICIOS as EDIFICIOS_BASE } from './modelos.js';
import { EDIFICIOS_FANTASIA, VIAS_FANTASIA, SUELOS, PIELES_FANTASIA, GENTE, MONTURAS } from './fantasia.js';
import { fundir, aligerar, agrupar } from './construcciones.js';
import { VIAJEROS } from './viajeros.js';
import { despejar } from './despejar.js';
import { crearObra, dibujarMarco, dibujarMedalla, MARCO, PUERTOS_EPICOS } from './puertos.js';

const EDIFICIOS = { ...EDIFICIOS_BASE, ...EDIFICIOS_FANTASIA };

export const FICHA_Z = 0.47;

function parte(g, fn, col, x, z, s, rot = 0) {
  const sub = new THREE.Group();
  sub.position.set(x, 0.035, z);
  sub.scale.setScalar(s);
  sub.rotation.y = rot;
  fn(sub, 0, col);
  g.add(sub);
}

// nivel 1 = pueblo, nivel 2 = ciudad.
export function crearEdificio(civ, nivel, color) {
  const g = new THREE.Group();
  const col = M(color, { roughness: 0.6 });
  const [casa, templo, monumento] = EDIFICIOS[civ];
  if (nivel === 1) {
    cil(g, 0.25, 0.265, 0.035, 24, col, 0, 0, 0);
    cil(g, 0.215, 0.215, 0.037, 24, M(SUELOS[civ] || 0xcdbb8e), 0, 0, 0);
    parte(g, casa, col, -0.06, -0.03, 1.05);
    parte(g, casa, col, 0.09, 0.08, 0.72, 0.7);
    cil(g, 0.022, 0.022, 0.03, 8, M(0x8f8a80), -0.1, 0.035, 0.12);
    cil(g, 0.016, 0.016, 0.032, 8, M(0x3d6f9a), -0.1, 0.035, 0.12);
  } else {
    cil(g, 0.35, 0.37, 0.035, 28, col, 0, 0, 0);
    cil(g, 0.3, 0.3, 0.037, 28, M(SUELOS[civ] || 0xcdbb8e), 0, 0, 0);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const m = caja(g, 0.085, i % 2 ? 0.05 : 0.07, 0.03, col, Math.cos(a) * 0.325, 0.03, Math.sin(a) * 0.325);
      m.rotation.y = -a + Math.PI / 2;
    }
    parte(g, monumento, col, 0.07, -0.09, 0.56);
    parte(g, templo, col, -0.1, 0.1, 0.62, 0.3);
    parte(g, casa, col, 0.17, 0.14, 0.7, -0.5);
  }
  return g;
}

// Calzadas: empedrado propio de cada civilización, cordones del color del jugador y un hito al costado.
const ORO_VIA = 0xf2c84b;
const VIAS = {
  ...VIAS_FANTASIA,
  egipto: {
    lecho: 0xcbb07a, losas: [0xe9d8aa, 0xdcc48e, 0xd2b97f],
    hito: (g, col, x, z) => {
      cil(g, 0.01, 0.022, 0.15, 4, M(0xe9dcc0), x, 0, z).rotation.y = Math.PI / 4;
      cono(g, 0.014, 0.03, 4, M(ORO_VIA), x, 0.15, z, Math.PI / 4);
      caja(g, 0.05, 0.012, 0.05, col, x, 0, z);
    },
  },
  roma: {
    lecho: 0x6f6b63, losas: [0xaaa69c, 0x96928a, 0xb9b5aa],
    hito: (g, col, x, z) => {
      cil(g, 0.02, 0.022, 0.085, 8, M(0xf1ece0), x, 0, z);
      cupula(g, 0.02, M(0xf1ece0), x, 0.085, z);
      cil(g, 0.0225, 0.0225, 0.016, 8, col, x, 0.05, z);
    },
  },
  china: {
    lecho: 0x5f5a55, losas: [0x8f8a84, 0x9f9a94, 0x7d7872],
    hito: (g, col, x, z) => {
      cil(g, 0.008, 0.008, 0.13, 5, M(0x7a1f1a), x, 0, z);
      caja(g, 0.05, 0.008, 0.008, M(0x7a1f1a), x + 0.02, 0.12, z);
      cil(g, 0.016, 0.016, 0.03, 8, M(0xd8352a, { emissive: 0x7a1508 }), x + 0.04, 0.085, z);
      caja(g, 0.036, 0.006, 0.036, col, x + 0.04, 0.115, z);
    },
  },
  maya: {
    lecho: 0xb5ad96, losas: [0xf3eee0, 0xe6e0cf, 0xfaf6ea],
    hito: (g, col, x, z) => {
      caja(g, 0.06, 0.03, 0.06, M(0xbdb59e), x, 0, z);
      caja(g, 0.042, 0.03, 0.042, M(0xcfc8b2), x, 0.03, z);
      caja(g, 0.028, 0.035, 0.028, col, x, 0.06, z);
    },
  },
  india: {
    lecho: 0xa9765a, losas: [0xdcb096, 0xcf9f84, 0xe7c2ab],
    hito: (g, col, x, z) => {
      cil(g, 0.015, 0.018, 0.1, 8, M(0xf4efe6), x, 0, z);
      cupula(g, 0.022, col, x, 0.1, z, 1.3);
      cil(g, 0.004, 0.004, 0.03, 4, M(ORO_VIA), x, 0.125, z);
    },
  },
};

// Animal que recorre los caminos de cada civilización. Mira hacia +x y lleva una manta o
// montura del color del jugador. Devuelve el grupo, las patas (para el paso) y un gesto propio.
// Varias figuras caminando en fila, como una sola.
function crearFila(figs, paso) {
  const g = new THREE.Group();
  figs.forEach((f, i) => { f.grupo.position.x = ((figs.length - 1) / 2 - i) * paso; g.add(f.grupo); });
  return { grupo: g, patas: figs.flatMap(f => f.patas), gesto: t => figs.forEach((f, i) => f.gesto(t + i * 0.7)) };
}

// Una persona a pie con la ropa de su cultura. Mira hacia +x, igual que los animales.
// papel: 'cargador' lleva mercancía; si no, es un caminante típico de esa civilización.
export function crearPersona(civ, col, papel) {
  const g = new THREE.Group();
  const patas = [];
  const pieles = { egipto: 0xb9793f, roma: 0xe0b48a, china: 0xe6c498, maya: 0xa9683a, india: 0x9a623a, ...PIELES_FANTASIA };
  const piel = M(pieles[civ]);
  const blanco = M(0xf2ead8), madera = M(0x7a5a36), oscuro = M(0x2a211a);
  const L = 0.027;
  // Las piernas van primero y en este orden: con dos, alternan el paso.
  const piernas = mat => {
    for (const z of [0.007, -0.007]) {
      const cadera = new THREE.Group();
      cadera.position.set(0, L, z);
      caja(cadera, 0.009, L, 0.009, mat, 0, -L, 0);
      g.add(cadera);
      patas.push(cadera);
    }
  };
  // Tronco y cabeza en un grupo aparte, para poder inclinarlo bajo la carga.
  const torso = new THREE.Group();
  torso.position.y = L;
  g.add(torso);
  const brazos = [];
  const ponerBrazos = (mat, abiertos = 0) => {
    for (const s of [1, -1]) {
      const hombro = new THREE.Group();
      hombro.position.set(0, 0.029, s * 0.0155);
      caja(hombro, 0.007, 0.025, 0.007, mat, 0, -0.025, 0);
      hombro.rotation.x = -s * abiertos;
      torso.add(hombro);
      brazos.push(hombro);
    }
  };
  const cabeza = (y = 0.032) => caja(torso, 0.014, 0.014, 0.014, piel, 0, y, 0);
  let mover = () => {};
  let balanceo = 0.5;

  if (GENTE[civ]) {
    ({ balanceo, mover } = GENTE[civ]({ torso, piernas, cabeza, ponerBrazos, piel, col }));
  } else if (civ === 'maya' && papel === 'cargador') {
    // Cargador: taparrabos, torso desnudo y un fardo grande a la espalda sostenido con la banda de la frente.
    piernas(piel);
    caja(torso, 0.016, 0.03, 0.023, piel, 0, 0, 0);
    caja(torso, 0.019, 0.011, 0.025, blanco, 0, -0.003, 0);
    caja(torso, 0.006, 0.016, 0.01, col, 0.011, -0.012, 0);
    cabeza();
    caja(torso, 0.016, 0.004, 0.016, col, 0, 0.041, 0);
    ponerBrazos(piel);
    const cuero = M(0x5a3d22);
    caja(torso, 0.026, 0.036, 0.03, M(0xc9a563), -0.023, 0.004, 0);
    caja(torso, 0.027, 0.005, 0.031, cuero, -0.023, 0.014, 0);
    caja(torso, 0.027, 0.005, 0.031, cuero, -0.023, 0.028, 0);
    caja(torso, 0.022, 0.012, 0.034, col, -0.023, 0.04, 0);
    caja(torso, 0.03, 0.004, 0.006, cuero, -0.008, 0.043, 0);
    torso.rotation.z = -0.28;
    balanceo = 0.2;
    mover = t => { torso.rotation.z = -0.28 + Math.sin(t * 9) * 0.03; };
  } else if (civ === 'maya') {
    // Señor maya: capa del color del jugador, collar de jade y tocado de plumas.
    piernas(piel);
    caja(torso, 0.016, 0.03, 0.023, piel, 0, 0, 0);
    caja(torso, 0.019, 0.012, 0.025, blanco, 0, -0.003, 0);
    caja(torso, 0.005, 0.034, 0.026, col, -0.011, -0.006, 0);
    caja(torso, 0.018, 0.005, 0.024, M(0x3fa37a), 0, 0.026, 0);
    cabeza();
    caja(torso, 0.016, 0.005, 0.016, M(0xd9b24a), 0, 0.045, 0);
    const plumas = new THREE.Group();
    plumas.position.set(-0.005, 0.048, 0);
    [[0, 0x2f9e6b], [-0.5, 0xc8372d], [0.5, 0xc8372d], [-0.95, 0x2f9e6b], [0.95, 0x2f9e6b]].forEach(([a, c]) => {
      const pl = new THREE.Group();
      pl.rotation.x = a;
      caja(pl, 0.004, 0.03, 0.006, M(c), 0, 0, 0);
      plumas.add(pl);
    });
    plumas.rotation.z = 0.35;
    torso.add(plumas);
    ponerBrazos(piel);
    mover = t => { plumas.rotation.z = 0.35 + Math.sin(t * 6) * 0.08; };
  } else if (civ === 'egipto') {
    // Egipcio: faldellín de lino, collar ancho, tocado a rayas y un cántaro sobre la cabeza.
    piernas(piel);
    caja(torso, 0.015, 0.03, 0.022, piel, 0, 0, 0);
    caja(torso, 0.02, 0.014, 0.025, blanco, 0, -0.004, 0);
    caja(torso, 0.004, 0.016, 0.008, col, 0.011, -0.01, 0);
    caja(torso, 0.017, 0.005, 0.024, col, 0, 0.026, 0);
    cabeza();
    caja(torso, 0.016, 0.004, 0.017, blanco, 0, 0.045, 0);
    caja(torso, 0.005, 0.022, 0.018, blanco, -0.009, 0.026, 0);
    for (const z of [-0.0095, 0.0095]) caja(torso, 0.008, 0.02, 0.003, col, -0.003, 0.027, z);
    const barro = M(0xb5623a);
    caja(torso, 0.013, 0.014, 0.013, barro, 0, 0.049, 0);
    caja(torso, 0.008, 0.005, 0.008, barro, 0, 0.063, 0);
    ponerBrazos(piel);
    // Un brazo arriba, sosteniendo el cántaro.
    brazos[0].rotation.z = Math.PI * 0.92;
    brazos.shift();
  } else if (civ === 'roma') {
    // Legionario: coraza, faldón rojo, casco con cimera, escudo del color del jugador y jabalina.
    const metal = M(0xb9bcc4, { metalness: 0.5, roughness: 0.4 }), rojo = M(0xa3271f);
    piernas(piel);
    caja(torso, 0.017, 0.03, 0.024, metal, 0, 0, 0);
    caja(torso, 0.02, 0.012, 0.026, rojo, 0, -0.005, 0);
    cabeza();
    caja(torso, 0.016, 0.007, 0.016, metal, 0, 0.042, 0);
    caja(torso, 0.016, 0.008, 0.004, rojo, 0, 0.049, 0);
    caja(torso, 0.006, 0.02, 0.024, rojo, -0.011, 0.004, 0);
    ponerBrazos(piel);
    caja(torso, 0.004, 0.04, 0.024, col, 0.006, -0.008, 0.021);
    caja(torso, 0.005, 0.01, 0.008, M(0xd9b24a), 0.007, 0.007, 0.021);
    caja(torso, 0.003, 0.085, 0.003, madera, 0.006, -0.02, -0.021);
    caja(torso, 0.004, 0.012, 0.004, metal, 0.006, 0.065, -0.021);
    balanceo = 0.25;
  } else if (civ === 'china') {
    // Campesino: túnica larga, sombrero cónico de paja y una vara al hombro con dos canastos.
    piernas(oscuro);
    caja(torso, 0.017, 0.032, 0.024, col, 0, -0.002, 0);
    caja(torso, 0.018, 0.005, 0.025, oscuro, 0, 0.008, 0);
    cabeza();
    const sombrero = new THREE.Mesh(new THREE.ConeGeometry(0.021, 0.013, 10), M(0xd9c07a));
    sombrero.position.set(0, 0.051, 0);
    sombrero.castShadow = true;
    torso.add(sombrero);
    ponerBrazos(col);
    const vara = new THREE.Group();
    vara.position.set(0, 0.031, 0.012);
    caja(vara, 0.086, 0.004, 0.004, madera, 0, 0, 0);
    for (const x of [-0.038, 0.038]) {
      caja(vara, 0.002, 0.022, 0.002, oscuro, x, -0.022, 0);
      caja(vara, 0.018, 0.014, 0.018, M(0xc7a45c), x, -0.036, 0);
      caja(vara, 0.014, 0.005, 0.014, M(x < 0 ? 0x6f9a3f : 0xe8e2cf), x, -0.023, 0);
    }
    torso.add(vara);
    balanceo = 0.25;
    mover = t => { vara.rotation.z = Math.sin(t * 9) * 0.05; };
  } else {
    // India: turbante del color del jugador, kurta clara, dhoti y un cántaro de bronce en la cabeza.
    piernas(piel);
    caja(torso, 0.017, 0.032, 0.024, blanco, 0, -0.002, 0);
    caja(torso, 0.02, 0.014, 0.026, M(0xe9dcc0), 0, -0.006, 0);
    caja(torso, 0.018, 0.006, 0.025, col, 0, 0.012, 0);
    cabeza();
    caja(torso, 0.018, 0.008, 0.018, col, 0, 0.044, 0);
    caja(torso, 0.012, 0.005, 0.012, col, 0, 0.052, 0);
    caja(torso, 0.006, 0.006, 0.01, oscuro, 0.006, 0.033, 0);
    const bronce = M(0xc9973a, { metalness: 0.5, roughness: 0.4 });
    caja(torso, 0.014, 0.012, 0.014, bronce, 0, 0.057, 0);
    caja(torso, 0.008, 0.004, 0.008, bronce, 0, 0.069, 0);
    ponerBrazos(blanco);
    brazos[0].rotation.z = Math.PI * 0.92;
    brazos.shift();
  }
  const gesto = t => {
    brazos.forEach((b, i) => { b.rotation.z = Math.sin(t * 9 + i * Math.PI) * balanceo; });
    mover(t);
  };
  return { grupo: g, patas, gesto };
}

export function crearAnimal(civ, col) {
  const g = new THREE.Group();
  const patas = [];
  // Cuatro patas con el eje en la cadera, para que se balanceen al caminar.
  const ponerPatas = (mat, largo, ancho, dx, dz, grosor = 0.011) => {
    for (const [x, z] of [[dx, dz], [dx, -dz], [-dx, dz], [-dx, -dz]]) {
      const cadera = new THREE.Group();
      cadera.position.set(x, largo, z);
      caja(cadera, grosor, largo, grosor, mat, 0, -largo, 0);
      g.add(cadera);
      patas.push(cadera);
    }
    return largo + ancho * 0;
  };
  let gesto = () => {};

  if (MONTURAS[civ]) {
    gesto = MONTURAS[civ]({ g, ponerPatas, col });
  } else if (civ === 'egipto') {
    // Camello de una joroba.
    const piel = M(0xc9a063), oscura = M(0xa07c45);
    ponerPatas(oscura, 0.046, 0, 0.026, 0.012, 0.009);
    caja(g, 0.076, 0.03, 0.034, piel, 0, 0.044, 0);
    caja(g, 0.034, 0.024, 0.028, piel, -0.004, 0.072, 0);
    caja(g, 0.016, 0.03, 0.038, col, -0.004, 0.07, 0);
    const cuello = new THREE.Group();
    cuello.position.set(0.034, 0.062, 0);
    cuello.rotation.z = -0.45;
    caja(cuello, 0.014, 0.05, 0.015, piel, 0, 0, 0);
    caja(cuello, 0.032, 0.016, 0.017, piel, 0.008, 0.046, 0);
    g.add(cuello);
    const cola = caja(g, 0.006, 0.026, 0.006, oscura, -0.04, 0.04, 0);
    gesto = t => { cuello.rotation.z = -0.45 + Math.sin(t * 5) * 0.06; cola.rotation.x = Math.sin(t * 4) * 0.3; };
  } else if (civ === 'india') {
    // Elefante con manta y castillo en el lomo.
    const piel = M(0x8f9096), oscura = M(0x74757b), marfil = M(0xf3ecd8);
    ponerPatas(oscura, 0.03, 0, 0.026, 0.016, 0.017);
    caja(g, 0.084, 0.05, 0.05, piel, 0, 0.028, 0);
    caja(g, 0.05, 0.008, 0.056, col, -0.004, 0.078, 0);
    caja(g, 0.03, 0.02, 0.034, M(0xd9b24a), -0.004, 0.086, 0);
    caja(g, 0.036, 0.042, 0.042, piel, 0.054, 0.04, 0);
    for (const z of [-0.026, 0.026]) {
      caja(g, 0.006, 0.036, 0.026, oscura, 0.046, 0.044, z);
      const colmillo = caja(g, 0.022, 0.005, 0.005, marfil, 0.076, 0.04, z * 0.55);
      colmillo.rotation.z = -0.3;
    }
    const trompa = new THREE.Group();
    trompa.position.set(0.074, 0.052, 0);
    caja(trompa, 0.011, 0.044, 0.012, piel, 0, -0.044, 0);
    g.add(trompa);
    const cola = caja(g, 0.005, 0.03, 0.005, oscura, -0.044, 0.04, 0);
    gesto = t => { trompa.rotation.z = 0.15 + Math.sin(t * 2.6) * 0.35; cola.rotation.x = Math.sin(t * 5) * 0.4; };
  } else if (civ === 'maya') {
    // Los mayas no tenían animales de carga: las mercancías viajaban a espaldas de cargadores,
    // con el fardo colgado de una banda apoyada en la frente. Van dos en fila.
    return crearFila([crearPersona('maya', col, 'cargador'), crearPersona('maya', col, 'cargador')], 0.05);
  } else if (civ === 'china') {
    // Búfalo de agua cargado con fardos.
    const piel = M(0x45413f), oscura = M(0x2f2c2b), cuerno = M(0xd8cfb8);
    ponerPatas(oscura, 0.026, 0, 0.026, 0.014, 0.014);
    caja(g, 0.08, 0.04, 0.042, piel, 0, 0.024, 0);
    caja(g, 0.044, 0.007, 0.048, col, -0.004, 0.064, 0);
    for (const z of [-0.018, 0.018]) caja(g, 0.034, 0.02, 0.02, M(0xd9c79a), -0.004, 0.05, z * 1.5);
    caja(g, 0.03, 0.028, 0.03, piel, 0.052, 0.03, 0);
    caja(g, 0.012, 0.016, 0.024, oscura, 0.07, 0.03, 0);
    for (const s of [-1, 1]) {
      const c1 = caja(g, 0.006, 0.006, 0.028, cuerno, 0.05, 0.058, s * 0.026);
      c1.rotation.x = s * 0.5;
      const c2 = caja(g, 0.014, 0.006, 0.006, cuerno, 0.043, 0.07, s * 0.038);
      c2.rotation.y = s * 0.3;
    }
    const cola = caja(g, 0.005, 0.03, 0.005, oscura, -0.042, 0.03, 0);
    gesto = t => { cola.rotation.x = Math.sin(t * 4.5) * 0.45; };
  } else {
    // Roma: caballo con jinete.
    const piel = M(0x7a4a2a), crin = M(0x2e1c12), metal = M(0xb9bcc4);
    ponerPatas(piel, 0.042, 0, 0.024, 0.01, 0.009);
    caja(g, 0.07, 0.028, 0.026, piel, 0, 0.04, 0);
    caja(g, 0.03, 0.006, 0.03, col, -0.002, 0.068, 0);
    const cuello = new THREE.Group();
    cuello.position.set(0.03, 0.058, 0);
    cuello.rotation.z = -0.6;
    caja(cuello, 0.016, 0.04, 0.016, piel, 0, 0, 0);
    caja(cuello, 0.005, 0.036, 0.018, crin, -0.01, 0.004, 0);
    caja(cuello, 0.034, 0.015, 0.015, piel, 0.01, 0.036, 0);
    g.add(cuello);
    // Jinete: túnica del color del jugador, casco con cimera.
    caja(g, 0.016, 0.03, 0.02, col, -0.002, 0.074, 0);
    caja(g, 0.014, 0.014, 0.014, M(0xe3b98f), -0.002, 0.104, 0);
    caja(g, 0.016, 0.006, 0.016, metal, -0.002, 0.116, 0);
    caja(g, 0.014, 0.008, 0.004, M(0xb3261e), -0.002, 0.122, 0);
    const cola = caja(g, 0.006, 0.03, 0.006, crin, -0.038, 0.036, 0);
    cola.rotation.z = 0.3;
    gesto = t => { cuello.rotation.z = -0.6 + Math.sin(t * 9) * 0.05; cola.rotation.x = Math.sin(t * 5) * 0.35; };
  }
  return { grupo: g, patas, gesto };
}

// conAnimal: true lo pone siempre, false nunca; sin indicar, en algunos caminos.
export function crearCamino(civ, color, conAnimal) {
  const g = new THREE.Group();
  const via = VIAS[civ];
  const col = M(color, { roughness: 0.6 });
  caja(g, 0.6, 0.03, 0.17, M(via.lecho), 0, 0, 0);
  for (const z of [-0.088, 0.088]) caja(g, 0.6, 0.05, 0.026, col, 0, 0, z);
  // Empedrado: dos hileras de losas trabadas, con juntas a la vista.
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 6; i++) {
      const x = -0.25 + i * 0.1 + (j ? 0.025 : -0.025);
      const tono = via.losas[(i * 2 + j) % 3];
      caja(g, 0.088, 0.012 + ((i + j) % 2) * 0.003, 0.066, M(tono), x, 0.03, j ? 0.036 : -0.036);
    }
  }
  via.hito(g, col, -0.13, 0.125);
  via.hito(g, col, 0.13, -0.125);
  const viaje = ponerViajero(g, civ, col, conAnimal);
  if (viaje) g.userData.animar = viaje;
  return g;
}

// Junta las partes quietas de un viajero. Las que se mueven se descubren haciendo correr su gesto.
function fundirViajero({ grupo, patas, gesto }) {
  const partes = [];
  grupo.traverse(o => { if (o !== grupo) partes.push(o); });
  const pose = o => [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].map(n => n.toFixed(5)).join();
  const antes = partes.map(pose), mueve = new Set(patas);
  for (const t of [0.13, 0.41, 0.97, 1.73, 2.9, 4.6, 7.7]) { gesto(t); partes.forEach((o, i) => { if (pose(o) !== antes[i]) mueve.add(o); }); }
  for (const o of mueve) o.userData.suelto = true;
  fundir(grupo);
}

// Quiénes pueden pasar por los caminos de un imperio: su montura (camello en Egipto, caballo en Roma, búfalo
// en China, cargadores mayas, elefante en la India...), su gente a pie y los de viajeros.js.
const MONTURA = { egipto: 'Camello', roma: 'Jinete', china: 'Búfalo de agua', maya: 'Cargadores', india: 'Elefante', orcos: 'Jabalí de guerra', muertos: 'Jinete en caballo muerto', elfos: 'Ciervo blanco' };
export function caminantes(civ) {
  const otro = civ === 'maya' ? 'cargador' : undefined;
  return [
    { id: 'montura', nombre: MONTURA[civ], crear: col => crearAnimal(civ, col) },
    { id: 'gente', nombre: 'A pie', crear: col => crearPersona(civ, col) },
    { id: 'pareja', nombre: 'De a dos', crear: col => crearFila([crearPersona(civ, col), crearPersona(civ, col, otro)], 0.05) },
    ...VIAJEROS[civ],
  ];
}
// Arma un caminante. andar(t, paso) mueve patas y gesto; paso va de 0 (quieto) a 1.
export function crearCaminante(quien, col) {
  const v = quien.crear(col), g = new THREE.Group();
  fundirViajero(v);
  v.grupo.scale.setScalar(quien.talla || 1);
  g.add(v.grupo);
  const andar = (t, paso) => {
    v.patas.forEach((p, i) => { p.rotation.z = Math.sin(t * 9 + (i % 4 === 0 || i % 4 === 3 ? 0 : Math.PI)) * 0.55 * paso; });
    v.gesto(t);
  };
  return { g, andar };
}

// Pone a alguien a ir y venir por un camino, y devuelve la función que lo mueve (nada si quedó vacío).
// quien: true = la montura, false = nadie, un id = ese; sin indicar, en algunos caminos y va cambiando:
// al llegar a una punta, cada tanto uno se va y aparece otro.
// tramo: centro y alcance de la caminata; puede cambiar si después se acorta el camino.
export function ponerViajero(g, civ, col, quien, tramo = { centro: 0, alcance: 0.19 }) {
  if (quien === false || (quien === undefined && Math.random() > 0.65)) return null;
  const lista = caminantes(civ), fijo = quien !== undefined;
  const sortear = menos => { const l = lista.filter(x => x !== menos); return l[Math.floor(Math.random() * l.length)]; };
  let actual = fijo ? lista.find(x => x.id === (quien === true ? 'montura' : quien)) : sortear();
  let c = crearCaminante(actual, col);
  g.add(c.g);
  const f = Math.random() * 6.28, vel = 0.4 + Math.random() * 0.25;
  let previo = -Infinity, relevo = null;
  // Las puntas del recorrido son las fases PI/2 + n * PI.
  const punta = fase => (Math.floor(fase / Math.PI - 0.5) + 2 + Math.floor(Math.random() * 4)) * Math.PI + Math.PI / 2;
  return t => {
    const fase = t * vel + f;
    let talla = 1;
    if (!fijo) {
      if (relevo === null) relevo = punta(fase);
      if (fase >= relevo) {
        g.remove(c.g);
        c.g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
        actual = sortear(actual);
        c = crearCaminante(actual, col);
        g.add(c.g);
        previo = relevo;
        relevo = punta(fase);
      }
      talla = Math.max(0.001, Math.min(1, (relevo - fase) / 0.3, (fase - previo) / 0.3));
    }
    // Mira hacia donde camina y gira al llegar a cada punta.
    const avance = Math.cos(fase), giro = Math.max(-1, Math.min(1, avance * 6)), paso = Math.abs(avance);
    c.g.position.set(tramo.centro + Math.sin(fase) * tramo.alcance, 0.043 + Math.abs(Math.sin(t * 9 + f)) * 0.003 * paso, 0);
    c.g.rotation.y = ((1 - giro) * Math.PI) / 2;
    c.g.scale.setScalar(talla);
    c.andar(t + f, paso);
  };
}

// Empalme: donde dos caminos del mismo jugador se encuentran en una esquina sin edificio,
// la calzada sigue de largo y forma una placita. La esquina queda libre para construir.
export function crearUnion(civ, color, angulos) {
  const g = new THREE.Group();
  const via = VIAS[civ];
  const col = M(color, { roughness: 0.6 });
  for (const a of angulos) {
    const tramo = new THREE.Group();
    tramo.rotation.y = -a;
    caja(tramo, 0.215, 0.03, 0.17, M(via.lecho), 0.1075, 0, 0);
    for (const z of [-0.088, 0.088]) caja(tramo, 0.09, 0.05, 0.026, col, 0.165, 0, z);
    caja(tramo, 0.085, 0.013, 0.066, M(via.losas[0]), 0.16, 0.03, -0.036);
    caja(tramo, 0.085, 0.015, 0.066, M(via.losas[2]), 0.16, 0.03, 0.036);
    g.add(tramo);
  }
  cil(g, 0.135, 0.145, 0.05, 18, col, 0, 0, 0);
  cil(g, 0.112, 0.112, 0.055, 18, M(via.losas[1]), 0, 0, 0);
  cil(g, 0.05, 0.05, 0.059, 10, M(via.losas[0]), 0, 0, 0);
  cil(g, 0.02, 0.02, 0.063, 8, col, 0, 0, 0);
  return g;
}

// Cartel de puerto con la tasa de cambio.
// Con dueño ({ civ, color }) el cartel lleva alrededor el marco de su imperio.
function texturaPuerto(tipo, dueno = null) {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  if (dueno) { c.width = MARCO.ancho; c.height = MARCO.alto; }
  const x = c.getContext('2d');
  if (dueno) { x.translate(MARCO.x, MARCO.y); dibujarMarco(x, dueno.civ, dueno.color); }
  x.fillStyle = '#2c241a';
  x.beginPath(); x.roundRect(6, 6, 148, 148, 26); x.fill();
  x.fillStyle = tipo ? RES_INFO[tipo].color : '#6fa3d8';
  x.beginPath(); x.roundRect(12, 12, 136, 136, 21); x.fill();
  x.fillStyle = '#f6ecd2';
  x.beginPath(); x.roundRect(12, 58, 136, 90, [0, 0, 21, 21]); x.fill();
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#1c160e';
  x.font = 'bold 27px system-ui, sans-serif';
  x.fillText(tipo ? RES_INFO[tipo].nombre : 'Cualquiera', 80, 37, 124);
  x.font = 'bold 62px Georgia, serif';
  x.fillText(tipo ? '2:1' : '3:1', 80, 106);
  if (dueno) dibujarMedalla(x, dueno.civ);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  // Con el icono del material (public/iconos): icono arriba y la tasa abajo. Si falta, queda el nombre.
  if (tipo) {
    const img = new Image();
    img.onload = () => {
      x.fillStyle = RES_INFO[tipo].color;
      x.beginPath(); x.roundRect(12, 12, 136, 136, 21); x.fill();
      x.fillStyle = 'rgba(255, 255, 255, 0.35)';
      x.beginPath(); x.roundRect(12, 12, 136, 136, 21); x.fill();
      x.fillStyle = '#f6ecd2';
      x.beginPath(); x.roundRect(12, 100, 136, 48, [0, 0, 21, 21]); x.fill();
      x.drawImage(img, 36, 12, 88, 88);
      x.fillStyle = '#1c160e';
      x.font = 'bold 44px Georgia, serif';
      x.fillText('2:1', 80, 126);
      if (dueno) dibujarMedalla(x, dueno.civ);
      t.needsUpdate = true;
    };
    img.src = `/iconos/${tipo}.png`;
  }
  return t;
}

// Texturas de espuma, compartidas por todos los barcos.
let texEstela = null, texRizo = null;
function texturaEstela() {
  if (texEstela) return texEstela;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  // La popa está a la derecha: de ahí salen dos brazos que se abren y un relleno suave entre ellos.
  const relleno = x.createLinearGradient(256, 0, 0, 0);
  relleno.addColorStop(0, 'rgba(255,255,255,0.75)');
  relleno.addColorStop(0.35, 'rgba(255,255,255,0.28)');
  relleno.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = relleno;
  x.beginPath();
  x.moveTo(256, 54); x.lineTo(0, 6); x.lineTo(0, 122); x.lineTo(256, 74);
  x.fill();
  const brazo = x.createLinearGradient(256, 0, 0, 0);
  brazo.addColorStop(0, 'rgba(255,255,255,1)');
  brazo.addColorStop(0.6, 'rgba(255,255,255,0.55)');
  brazo.addColorStop(1, 'rgba(255,255,255,0)');
  x.strokeStyle = brazo;
  x.lineCap = 'round';
  x.lineWidth = 9;
  for (const y of [10, 118]) { x.beginPath(); x.moveTo(250, 64 + (y < 64 ? -12 : 12)); x.lineTo(8, y); x.stroke(); }
  // Burbujas sueltas en el medio.
  x.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 26; i++) {
    const px = 40 + Math.random() * 200, ancho = (256 - px) / 256 * 44 + 6;
    x.globalAlpha = (px / 256) * 0.8;
    x.beginPath();
    x.arc(px, 64 + (Math.random() - 0.5) * ancho, 1.5 + Math.random() * 3, 0, Math.PI * 2);
    x.fill();
  }
  texEstela = new THREE.CanvasTexture(c);
  texEstela.colorSpace = THREE.SRGBColorSpace;
  return texEstela;
}
function texturaRizo() {
  if (texRizo) return texRizo;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const x = c.getContext('2d');
  x.translate(64, 32);
  x.scale(1, 0.5);
  const g = x.createRadialGradient(0, 0, 26, 0, 0, 62);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.9)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.beginPath();
  x.arc(0, 0, 62, 0, Math.PI * 2);
  x.fill();
  texRizo = new THREE.CanvasTexture(c);
  texRizo.colorSpace = THREE.SRGBColorSpace;
  return texRizo;
}

// Puerto con dueño: el muelle y el barco toman el aspecto de su imperio.
// vela: forma del aparejo. Los colores son los de la madera, la piedra y la tela de cada uno.
const PUERTOS_CIV = {
  egipto: { casco: 0xb98a4a, cubierta: 0xe0c078, muelle: 0xd9c08a, pilote: 0xa88a58, vela: 'cuadrada', tela: 0xf1e6c4 },
  roma: { casco: 0x7a3a26, cubierta: 0xb08a5a, muelle: 0xcfc8ba, pilote: 0x8f887a, vela: 'cuadrada', tela: 0xf4efe2 },
  china: { casco: 0x5a2a1e, cubierta: 0x9a5a36, muelle: 0x8a2f24, pilote: 0x3a2c22, vela: 'junco', tela: 0xc23a2a },
  maya: { casco: 0x6a4a2a, cubierta: 0x9a7a4a, muelle: 0x9aa08a, pilote: 0x6f7566, vela: 'toldo', tela: 0x2f9a6a },
  india: { casco: 0x6a3a2a, cubierta: 0xc08a4a, muelle: 0xd9a070, pilote: 0x8a5a3a, vela: 'latina', tela: 0xf0dfc0 },
  orcos: { casco: 0x2e2620, cubierta: 0x5a4636, muelle: 0x4f3a26, pilote: 0x2a2018, vela: 'rota', tela: 0x6a3226 },
  muertos: { casco: 0x2a2a33, cubierta: 0x4a4a58, muelle: 0x55535f, pilote: 0x25242b, vela: 'rota', tela: 0x3f6a52 },
  elfos: { casco: 0xe8e2cf, cubierta: 0xcdb98a, muelle: 0xd8d2bc, pilote: 0x9ab08a, vela: 'hoja', tela: 0x8fd0a0 },
};
const DORADO = () => M(0xf2c84b, { metalness: 0.6, roughness: 0.35 });
const HUESO = () => M(0xe6dfc8);
const brillo = (color, luz) => M(color, { emissive: luz, emissiveIntensity: 1.5, roughness: 0.5 });
const bola = (g, r, mat, x, y, z) => poner(g, new THREE.SphereGeometry(r, 8, 6), mat, x, y, z);

// Mástil, vela y detalles del casco de un imperio. Devuelve el grupo de la vela, que se hincha con el viento.
function aparejo(casco, tema, est) {
  const civ = tema.civ, palo = M(0x6a4a2e), cascoMat = M(est.casco), suyo = M(tema.color, { roughness: 0.7 });
  const tela = M(est.tela, { roughness: 0.8, side: THREE.DoubleSide });
  const vela = new THREE.Group();
  vela.position.x = 0.012;
  casco.add(vela);
  if (est.vela !== 'toldo') {
    cil(casco, 0.008, 0.008, 0.27, 5, palo, 0, 0.05, 0);
    // Gallardete del color del dueño, en la punta del palo.
    caja(casco, 0.075, 0.036, 0.006, suyo, -0.04, 0.3, 0);
  }
  const forma = dibujar => {
    const s = new THREE.Shape();
    dibujar(s);
    return poner(vela, new THREE.ShapeGeometry(s).rotateY(Math.PI / 2), tela);
  };
  if (est.vela === 'cuadrada') {
    caja(vela, 0.012, 0.15, 0.13, tela, 0, 0.13, 0);
    caja(vela, 0.014, 0.028, 0.132, suyo, 0, 0.19, 0);
  } else if (est.vela === 'junco') {
    for (let i = 0; i < 3; i++) {
      caja(vela, 0.012, 0.046, 0.15 - i * 0.014, tela, 0, 0.11 + i * 0.056, 0);
      caja(vela, 0.016, 0.008, 0.16 - i * 0.014, palo, 0, 0.156 + i * 0.056, 0);
    }
  } else if (est.vela === 'rota') {
    caja(vela, 0.016, 0.01, 0.15, palo, 0, 0.28, 0);
    [[-0.047, 0.15], [0, 0.1], [0.047, 0.13]].forEach(([z, h]) => caja(vela, 0.012, h, 0.042, tela, 0, 0.28 - h, z));
  } else if (est.vela === 'latina') {
    forma(s => { s.moveTo(-0.09, 0.09); s.lineTo(0.07, 0.11); s.lineTo(0.02, 0.31); });
  } else if (est.vela === 'hoja') {
    forma(s => { s.moveTo(0, 0.08); s.quadraticCurveTo(0.12, 0.19, 0, 0.32); s.quadraticCurveTo(-0.12, 0.19, 0, 0.08); });
  } else {
    // Canoa con toldo de hojas: sin vela.
    for (const x of [-0.05, 0.05]) for (const z of [-0.035, 0.035]) cil(casco, 0.005, 0.005, 0.075, 5, palo, x, 0.055, z);
    tejado(vela, 0.14, 0.11, 0.05, tela, -0.012, 0.13, 0);
    caja(casco, 0.006, 0.13, 0.006, palo, -0.11, 0.05, 0);
    caja(casco, 0.055, 0.032, 0.006, suyo, -0.14, 0.15, 0);
  }

  if (civ === 'egipto') {
    for (const [x, h] of [[-0.13, 0.1], [0.2, 0.075]]) { caja(casco, 0.022, h, 0.03, cascoMat, x, 0.03, 0); caja(casco, 0.028, 0.024, 0.036, DORADO(), x, 0.03 + h, 0); }
  } else if (civ === 'roma') {
    for (const x of [-0.07, 0, 0.07]) for (const s of [-1, 1]) caja(casco, 0.008, 0.006, 0.1, palo, x, 0.03, s * 0.085).rotation.x = s * 0.35;
    const e = cono(casco, 0.02, 0.07, 6, DORADO(), 0.24, 0, 0);
    e.rotation.z = -Math.PI / 2; e.position.y = 0.014;
    caja(casco, 0.245, 0.012, 0.104, M(0xc8362e), 0, 0.03, 0);
  } else if (civ === 'china') {
    caja(casco, 0.07, 0.045, 0.09, M(0x8a2f24), -0.085, 0.055, 0);
    caja(casco, 0.088, 0.01, 0.108, M(0x2e2620), -0.085, 0.1, 0);
  } else if (civ === 'maya') {
    for (const s of [-1, 1]) caja(casco, 0.008, 0.006, 0.09, palo, 0.09, 0.035, s * 0.08).rotation.x = s * 0.4;
  } else if (civ === 'india') {
    caja(casco, 0.06, 0.03, 0.08, M(0xc08a4a), -0.09, 0.055, 0);
    cupula(casco, 0.03, DORADO(), -0.09, 0.085, 0);
  } else if (civ === 'orcos') {
    for (const x of [-0.08, -0.02, 0.04, 0.1]) for (const s of [-1, 1]) cono(casco, 0.012, 0.055, 4, HUESO(), x, 0.035, s * 0.058).rotation.x = s * 0.9;
    for (const s of [-1, 1]) { const c = cono(casco, 0.013, 0.09, 5, HUESO(), 0.2, 0, s * 0.03); c.rotation.z = -1.25; c.position.y = 0.05; }
  } else if (civ === 'muertos') {
    for (const x of [-0.08, -0.03, 0.02, 0.07]) for (const s of [-1, 1]) caja(casco, 0.008, 0.055, 0.008, HUESO(), x, 0.05, s * 0.05);
    cil(casco, 0.005, 0.005, 0.07, 5, palo, 0.15, 0.05, 0);
    bola(casco, 0.022, brillo(0x7dffb0, 0x39ff9a), 0.15, 0.135, 0);
  } else if (civ === 'elfos') {
    const n = cil(casco, 0.009, 0.014, 0.13, 6, cascoMat, 0.2, 0.03, 0);
    n.rotation.z = -0.5;
    bola(casco, 0.017, cascoMat, 0.238, 0.155, 0);
    caja(casco, 0.245, 0.008, 0.104, DORADO(), 0, 0.046, 0);
  }
  return vela;
}

// Lo que el imperio levanta en el muelle: un andén al costado con su construcción y el estandarte del dueño.
function muelleDe(g, tema, est) {
  const civ = tema.civ, piso = M(est.muelle), pilote = M(est.pilote), suyo = M(tema.color, { roughness: 0.7 });
  const bx = 0.5, by = 0.135, bz = -0.165;
  caja(g, 0.22, 0.025, 0.17, piso, bx, 0.11, bz);
  for (const x of [bx - 0.09, bx + 0.09]) cil(g, 0.016, 0.016, 0.15, 6, pilote, x, 0, bz - 0.07);
  cil(g, 0.007, 0.007, 0.3, 5, M(0x5a4634), 0.24, by, 0.06);
  caja(g, 0.1, 0.065, 0.008, suyo, 0.295, by + 0.225, 0.06);

  if (civ === 'egipto') {
    caja(g, 0.05, 0.22, 0.05, M(0xe0c890), bx, by, bz);
    cono(g, 0.036, 0.05, 4, DORADO(), bx, by + 0.22, bz, Math.PI / 4);
  } else if (civ === 'roma') {
    const marmol = M(0xeeeae0);
    for (const s of [-1, 1]) cil(g, 0.016, 0.019, 0.18, 8, marmol, bx + s * 0.065, by, bz);
    caja(g, 0.18, 0.03, 0.05, marmol, bx, by + 0.18, bz);
    caja(g, 0.18, 0.012, 0.056, M(0xc8362e), bx, by + 0.21, bz);
  } else if (civ === 'china') {
    for (const s of [-1, 1]) cil(g, 0.012, 0.012, 0.17, 6, M(0xc23a2a), bx + s * 0.07, by, bz);
    tejado(g, 0.21, 0.1, 0.05, M(0x2e4a3a), bx, by + 0.17, bz);
    bola(g, 0.018, brillo(0xff8a4a, 0xff5a2a), bx, by + 0.13, bz);
  } else if (civ === 'maya') {
    const piedra = M(0xa8ad98);
    caja(g, 0.16, 0.05, 0.14, piedra, bx, by, bz);
    caja(g, 0.11, 0.05, 0.1, piedra, bx, by + 0.05, bz);
    caja(g, 0.065, 0.05, 0.065, M(0xc8502e), bx, by + 0.1, bz);
  } else if (civ === 'india') {
    const blanco = M(0xf0e6d8);
    for (const x of [-0.05, 0.05]) for (const z of [-0.045, 0.045]) cil(g, 0.008, 0.008, 0.12, 6, blanco, bx + x, by, bz + z);
    caja(g, 0.14, 0.015, 0.13, blanco, bx, by + 0.12, bz);
    cupula(g, 0.055, blanco, bx, by + 0.135, bz);
    cono(g, 0.01, 0.04, 6, DORADO(), bx, by + 0.185, bz);
  } else if (civ === 'orcos') {
    cil(g, 0.02, 0.024, 0.2, 6, M(0x3a2c22), bx, by, bz);
    bola(g, 0.032, HUESO(), bx, by + 0.215, bz);
    for (const s of [-1, 1]) cono(g, 0.011, 0.07, 5, HUESO(), bx + s * 0.04, by + 0.2, bz).rotation.z = -s * 0.9;
    for (const x of [-0.08, -0.04, 0.04, 0.08]) cono(g, 0.014, 0.09, 5, M(0x4f3a26), bx + x, by, bz - 0.07);
  } else if (civ === 'muertos') {
    const lapida = M(0x7a7886);
    caja(g, 0.05, 0.1, 0.016, lapida, bx - 0.06, by, bz - 0.03);
    caja(g, 0.045, 0.075, 0.016, lapida, bx + 0.07, by, bz - 0.05).rotation.z = 0.15;
    cil(g, 0.03, 0.018, 0.05, 8, M(0x25242b), bx, by, bz + 0.02);
    cono(g, 0.024, 0.09, 6, brillo(0x7dffb0, 0x39ff9a), bx, by + 0.05, bz + 0.02);
  } else if (civ === 'elfos') {
    const blanco = M(0xf4f0e2);
    for (const s of [-1, 1]) cil(g, 0.007, 0.011, 0.2, 6, blanco, bx + s * 0.05, by, bz).rotation.z = s * 0.22;
    poner(g, new THREE.OctahedronGeometry(0.035), brillo(0x9fe8ff, 0x4fc3e8), bx, by + 0.23, bz);
    for (const s of [-1, 1]) bola(g, 0.03, M(0x5fae6a), bx + s * 0.085, by + 0.02, bz - 0.05);
  }
}

// Un barco suelto de un imperio, con la proa hacia +x y el agua en y = 0.
export function crearBarco(civ, color) {
  const casco = new THREE.Group(), est = PUERTOS_CIV[civ], m = M(est.casco);
  caja(casco, 0.24, 0.05, 0.1, m, 0, 0, 0);
  const proa = cono(casco, 0.05, 0.1, 4, m, 0.165, 0, 0);
  proa.rotation.z = -Math.PI / 2;
  proa.position.y = 0.025;
  caja(casco, 0.2, 0.012, 0.08, M(est.cubierta), 0, 0.045, 0);
  aparejo(casco, { civ, color }, est);
  return casco;
}

// Casco y velas del barco de un puerto. Devuelve la vela, que se hincha al navegar.
function armarCasco(casco, tema, est, color) {
  const cascoMat = M(est ? est.casco : 0x4f3a26);
  // El barco de un imperio es algo más grande que el de madera, para que se reconozca de lejos.
  casco.scale.setScalar(est ? 1.3 : 1);
  caja(casco, 0.24, 0.05, 0.1, cascoMat, 0, 0, 0);
  const proa = cono(casco, 0.05, 0.1, 4, cascoMat, 0.165, 0, 0);
  proa.rotation.z = -Math.PI / 2;
  proa.position.y = 0.025;
  caja(casco, 0.2, 0.012, 0.08, M(est ? est.cubierta : 0xb08a5a), 0, 0.045, 0);
  if (est) return aparejo(casco, tema, est);
  cil(casco, 0.008, 0.008, 0.26, 5, M(0x7a5a3a), 0, 0.05, 0);
  return caja(casco, 0.012, 0.15, 0.13, M(color, { roughness: 0.8 }), 0.012, 0.13, 0);
}

// Puerto: muelle, barco y cartel. El eje +x apunta mar adentro.
// El barco zarpa, se aleja hasta "alcance" y vuelve a amarrar.
// tema: { civ, color } del jugador que lo ocupa; sin dueño queda el puerto de madera de siempre.
export function crearPuerto(tipo, alcance = 2.4, tema = null) {
  const g = new THREE.Group();
  const est = (tema && PUERTOS_CIV[tema.civ]) || null;
  const madera = M(est ? est.muelle : 0x7a5a3a), oscura = M(est ? est.pilote : 0x4f3a26);
  const color = tipo ? RES_INFO[tipo].color : '#f1ece0';
  const raiz = g, comun = new THREE.Group();
  g.add(comun);
  caja(comun, 0.64, 0.025, 0.17, madera, 0.46, 0.11, 0);
  for (const x of [0.2, 0.47, 0.75]) for (const z of [-0.075, 0.075]) cil(comun, 0.016, 0.016, 0.15, 6, oscura, x, 0, z);
  caja(comun, 0.075, 0.075, 0.075, M(color, { roughness: 0.7 }), 0.68, 0.135, 0.035);
  caja(comun, 0.06, 0.06, 0.06, madera, 0.6, 0.135, -0.04);
  cil(comun, 0.03, 0.03, 0.075, 10, oscura, 0.36, 0.135, 0.04);
  if (est) muelleDe(comun, tema, est);
  fundir(comun);

  // "barco" lleva el rumbo y la posición; "casco" se hamaca con las olas.
  const barco = new THREE.Group();
  const casco = new THREE.Group();
  barco.add(casco);
  let vela = null;
  const armarBarco = (d, e) => { vela = armarCasco(casco, d, e, color); vela.userData.suelto = true; fundir(casco); };
  armarBarco(tema, est);
  // Estela: una cuña de espuma que se abre detrás del barco y se desvanece, pegada al agua.
  // Bajo el casco, un rizo de espuma que late con las olas.
  const espuma = new THREE.MeshBasicMaterial({ map: texturaEstela(), transparent: true, opacity: 0, depthWrite: false });
  const estela = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.42).rotateX(-Math.PI / 2).translate(-0.5, 0, 0), espuma);
  estela.position.x = -0.06;
  estela.renderOrder = 2;
  const matRizo = new THREE.MeshBasicMaterial({ map: texturaRizo(), transparent: true, opacity: 0.3, depthWrite: false });
  const rizo = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.3).rotateX(-Math.PI / 2), matRizo);
  rizo.position.x = 0.03;
  rizo.renderOrder = 2;
  barco.add(estela, rizo);
  const X0 = 0.5, Z0 = 0.36, ANCHO = 0.32 + Math.random() * 0.3;
  barco.position.set(X0, 0.045, Z0);
  barco.rotation.y = -Math.PI / 2;
  g.add(barco);

  const poste = cil(g, 0.01, 0.01, 0.5, 5, oscura, 0.84, 0.1, 0);
  const cartel = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPuerto(tipo) }));
  cartel.scale.set(0.5, 0.5, 1);
  cartel.position.set(0.84, 0.82, 0);
  g.add(cartel);

  // Lo que hace falta para cambiar el barco por otra nave (mares.js).
  const barca = g.userData.barca = { barco, casco, rizo, estela, color: new THREE.Color(color).getHex(), vel: 0 };

  // Viste el puerto con la obra épica de su dueño, { civ, color, nivel }. nace(raiz, obra, vieja, alCartel, alTerminar) lo hace aparecer; sin eso, queda puesto.
  // El barco cambia solo en el mar de siempre: en los demás mapas navega la nave del mapa, que tapa a este.
  let obra = null, boya = null;
  g.userData.vestir = (d, nace = null) => {
    const nueva = crearObra(d.civ, d.nivel, d.color), vieja = obra || comun;
    obra = nueva;
    raiz.add(nueva);
    for (const o of [...casco.children]) { casco.remove(o); o.traverse(q => { if (q.geometry) q.geometry.dispose(); }); }
    armarBarco(d, PUERTOS_CIV[d.civ]);
    const marca = () => {
      cartel.material.map.dispose();
      cartel.material.map = texturaPuerto(tipo, d);
      cartel.material.needsUpdate = true;
      poste.material = M(PUERTOS_EPICOS[d.civ].piso);
      // Va sobre una boya, mar adentro y del lado contrario al barco, para no tapar el muelle.
      poste.position.set(1.6, 0.06, -0.5); poste.scale.y = 0.35;
      if (!boya) { boya = new THREE.Group(); boya.position.set(1.6, 0, -0.5); raiz.add(boya); }
      for (const o of [...boya.children]) { boya.remove(o); o.geometry.dispose(); }
      cil(boya, 0.05, 0.075, 0.05, 10, M(PUERTOS_EPICOS[d.civ].piso)); cil(boya, 0.066, 0.07, 0.02, 10, M(d.color), 0, 0.012, 0);
      cartel.position.set(1.6, 0.42, -0.5);
      cartel.scale.set(0.5 * MARCO.ancho / 160, 0.5 * MARCO.alto / 160, 1);
    };
    const limpiar = () => { raiz.remove(vieja); vieja.traverse(q => { if (q.geometry) q.geometry.dispose(); }); };
    if (!nace) { marca(); limpiar(); return; }
    // alCartel(u): con u negativo el cartel de antes se achica hasta 0; después se cambia y crece hasta 1.
    let puesta = false;
    const ancho = cartel.scale.x, alto = cartel.scale.y;
    nace(raiz, nueva, vieja, u => {
      if (u <= 0) { cartel.scale.set(ancho * Math.max(0.001, -u), alto * Math.max(0.001, -u), 1); poste.visible = u < -0.05; if (boya) boya.visible = poste.visible; return; }
      if (!puesta) { puesta = true; marca(); poste.visible = boya.visible = true; }
      const s = u >= 1 ? 1 : 1 + 2.9 * Math.pow(u - 1, 3) + 1.9 * Math.pow(u - 1, 2), e = 0.5 / 160 * Math.max(0.01, s);
      cartel.scale.set(e * MARCO.ancho, e * MARCO.alto, 1);
    }, limpiar);
  };

  const f = Math.random() * 6;
  const periodo = 20 + Math.random() * 14, desfase = Math.random(), AMARRADO = 0.16;
  g.userData.animar = (t, dt) => {
    if (obra) obra.userData.animar(t, dt);
    // Recorre un óvalo: sale por un lado, llega lejos y vuelve por el otro. Un rato queda amarrado.
    const u = (t / periodo + desfase) % 1;
    let ang = 0, vel = 0;
    if (u > AMARRADO) {
      const k = (u - AMARRADO) / (1 - AMARRADO);
      ang = k * k * (3 - 2 * k) * Math.PI * 2;
      vel = 6 * k * (1 - k);
    }
    barca.vel = vel;
    // Con el muelle largo el barco sale y vuelve en diagonal, siempre de su lado.
    const z = obra ? 0.06 + ANCHO * (0.6 * (1 - Math.cos(ang)) + 0.35 * Math.sin(ang)) : Math.sin(ang) * ANCHO, dz = obra ? 0.6 * Math.sin(ang) + 0.35 * Math.cos(ang) : Math.cos(ang);
    barco.position.set(X0 + ((1 - Math.cos(ang)) / 2) * alcance, 0.045 + Math.sin(t * 1.8 + f) * 0.014, Z0 + z);
    if (vel > 0.01) barco.rotation.y = -Math.atan2(dz * ANCHO, (Math.sin(ang) / 2) * alcance);
    casco.rotation.z = Math.sin(t * 1.3 + f) * 0.07;
    casco.rotation.x = Math.sin(t * 1.7 + f) * (0.05 + vel * 0.03);
    vela.scale.z = 1 + vel * 0.12 + Math.sin(t * 5 + f) * 0.03 * vel;
    // La espuma queda a la altura del agua aunque el barco suba y baje.
    const agua = 0.02 - barco.position.y;
    estela.position.y = agua;
    rizo.position.y = agua + 0.002;
    espuma.opacity = Math.min(0.8, vel * 0.6);
    estela.scale.set(0.25 + vel * 0.55, 1, 0.7 + vel * 0.35 + Math.sin(t * 2.3 + f) * 0.05);
    const late = 1 + Math.sin(t * 2.1 + f) * 0.08;
    rizo.scale.set(late, 1, late);
    matRizo.opacity = 0.22 + Math.min(0.3, vel * 0.25) + Math.sin(t * 2.1 + f) * 0.06;
  };
  return g;
}

// Bandidos: cierran la casilla con una empalizada, la oscurecen y se paran sobre su número.
export function crearBloqueo(zonas = [], fichaZ = FICHA_Z) {
  const g = new THREE.Group();
  const sombra = new THREE.Mesh(
    new THREE.CylinderGeometry(0.955, 0.955, 0.012, 6),
    new THREE.MeshBasicMaterial({ color: 0x140c08, transparent: true, opacity: 0.42, depthWrite: false }),
  );
  sombra.position.y = 0.008;
  sombra.userData.parte = 'manto';
  g.add(sombra);

  const palo = M(0x3d2b1d), punta = M(0x2a1d13);
  const esquina = i => {
    const a = (Math.PI / 180) * (30 + 60 * i);
    return [Math.cos(a) * 0.86, Math.sin(a) * 0.86];
  };
  for (let i = 0; i < 6; i++) {
    const [ax, az] = esquina(i), [bx, bz] = esquina(i + 1);
    for (let k = 0; k < 6; k++) {
      const u = 0.2 + (k / 5) * 0.6;
      const h = 0.2 + ((i * 7 + k * 3) % 4) * 0.022;
      const x = ax + (bx - ax) * u, z = az + (bz - az) * u;
      cil(g, 0.024, 0.028, h, 5, palo, x, 0, z);
      cono(g, 0.026, 0.06, 5, punta, x, h, z);
    }
    const rail = caja(g, 0.55, 0.025, 0.02, punta, (ax + bx) / 2, 0.1, (az + bz) / 2);
    rail.rotation.y = -Math.atan2(bz - az, bx - ax);
  }

  despejar(g, zonas);
  // Cada lado del cerco es una sola pieza, con su lugar propio: así se hunde y aparece en ola, un lado después del otro.
  const lados = Array.from({ length: 6 }, (_, i) => {
    const [ax, az] = esquina(i), [bx, bz] = esquina(i + 1), l = new THREE.Group();
    l.position.set((ax + bx) / 2, 0, (az + bz) / 2); l.userData.parte = 'cerco'; l.userData.hunde = true;
    return l;
  });
  for (const o of [...g.children]) {
    if (o === sombra) continue;
    const l = lados.reduce((m, q) => (Math.hypot(q.position.x - o.position.x, q.position.z - o.position.z) < Math.hypot(m.position.x - o.position.x, m.position.z - o.position.z) ? q : m));
    o.position.sub(l.position); l.add(o);
  }
  for (const l of lados) if (l.children.length) { fundir(l); g.add(l); }

  // Cada bandido va en su grupo, para poder moverlo; el último lleva el estandarte.
  const capa = M(0x2b2230), piel = M(0xc9a27a);
  let q;
  for (const [x, z, s] of [[-0.11, fichaZ + 0.03, 1], [0.1, fichaZ + 0.05, 0.9], [0, fichaZ - 0.1, 1.1]]) {
    q = new THREE.Group();
    q.position.set(x, 0, z);
    q.userData.parte = 'bandido';
    g.add(q);
    cono(q, 0.06 * s, 0.17 * s, 7, capa, 0, 0, 0);
    poner(q, new THREE.SphereGeometry(0.032 * s, 8, 6), piel, 0, 0.17 * s, 0);
    cono(q, 0.036 * s, 0.05 * s, 7, capa, 0, 0.175 * s, 0);
    cil(q, 0.005, 0.005, 0.26 * s, 4, punta, 0.055 * s, 0, 0);
  }
  cil(q, 0.009, 0.009, 0.62, 5, punta, 0, 0, 0.1);
  const estandarte = caja(q, 0.17, 0.12, 0.008, M(0xb81f1f), 0.09, 0.48, 0.1);

  const senal = new THREE.Group();
  const rojo = new THREE.MeshStandardMaterial({ color: 0xe02a20, emissive: 0x7a0f0a, roughness: 0.5 });
  senal.add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 28), rojo));
  const barra = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.05), rojo);
  barra.rotation.z = Math.PI / 4;
  senal.add(barra);
  senal.position.y = 1.15;
  g.add(senal);
  g.userData.senal = senal;
  senal.userData.parte = 'senal';

  conMando(g, t => {
    senal.rotation.y = t * 1.3;
    senal.position.y = 1.15 + Math.sin(t * 2.2) * 0.05;
    estandarte.rotation.y = Math.sin(t * 3) * 0.25;
  });
  return g;
}

// Puntos repartidos dentro de la casilla, sin pisar la ficha del número ni las zonas a evitar.
export function lugares(n, rnd, { rmax = 0.7, sep = 0.15, libre = 0.34, evitar = [] } = {}) {
  const pts = [];
  for (let i = 0; i < n * 40 && pts.length < n; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * rmax;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x, z - FICHA_Z) < libre) continue;
    if (evitar.some(([ex, ez, er]) => Math.hypot(x - ex, z - ez) < er)) continue;
    if (pts.some(p => Math.hypot(x - p[0], z - p[1]) < sep)) continue;
    pts.push([x, z]);
  }
  return pts;
}

function bosque(g, rnd) {
  const verdes = [0x2f6f33, 0x3a8440, 0x276029, 0x4a9442, 0x1f5527];
  const verde = () => M(verdes[Math.floor(rnd() * verdes.length)]);
  const arboles = [];
  for (const [x, z] of lugares(17, rnd, { sep: 0.15, rmax: 0.72 })) {
    const a = new THREE.Group();
    a.position.set(x, 0, z);
    const h = 0.3 + rnd() * 0.24;
    cil(a, 0.018, 0.028, h * 0.4, 5, M(0x6b4a2f), 0, 0, 0);
    if (rnd() < 0.62) {
      cono(a, 0.13, h * 0.55, 7, verde(), 0, h * 0.22, 0);
      cono(a, 0.1, h * 0.48, 7, verde(), 0, h * 0.5, 0);
      cono(a, 0.065, h * 0.38, 7, verde(), 0, h * 0.78, 0);
    } else {
      const r = 0.1 + rnd() * 0.04;
      poner(a, new THREE.IcosahedronGeometry(r, 0), verde(), 0, h * 0.4 + r * 0.7, 0);
      poner(a, new THREE.IcosahedronGeometry(r * 0.72, 0), verde(), r * 0.5, h * 0.4 + r * 1.35, r * 0.2);
      poner(a, new THREE.IcosahedronGeometry(r * 0.6, 0), verde(), -r * 0.6, h * 0.4 + r * 0.9, -r * 0.3);
    }
    g.add(a);
    arboles.push({ a, f: rnd() * 6.28, k: 0.7 + rnd() * 0.6, x });
  }
  for (const [x, z] of lugares(6, rnd, { sep: 0.1 })) {
    poner(g, new THREE.IcosahedronGeometry(0.045, 0), verde(), x, 0.025, z);
  }
  g.userData.animar = t => {
    for (const { a, f, k, x } of arboles) {
      const rafaga = 0.55 + 0.45 * Math.sin(t * 0.5 + x * 2);
      a.rotation.z = Math.sin(t * 1.9 + f + x * 1.5) * 0.085 * k * rafaga + 0.03 * rafaga;
      a.rotation.x = Math.sin(t * 1.3 + f * 2) * 0.05 * k * rafaga;
    }
  };
}

// Los animales miran hacia +x; la cabeza es un grupo aparte para poder bajarla al pastar.
export function oveja() {
  const g = new THREE.Group();
  const lana = M(0xf3f0e6), oscuro = M(0x2e2a28);
  const cuerpo = poner(g, new THREE.IcosahedronGeometry(0.05, 1), lana, 0, 0.068, 0);
  cuerpo.scale.set(1.35, 1, 1);
  for (const x of [-0.035, 0.035]) for (const z of [-0.022, 0.022]) cil(g, 0.007, 0.007, 0.04, 5, oscuro, x, 0, z);
  const cabeza = new THREE.Group();
  cabeza.position.set(0.06, 0.08, 0);
  caja(cabeza, 0.04, 0.034, 0.032, oscuro, 0.022, -0.017, 0);
  g.add(cabeza);
  return { g, cabeza };
}

function pradera(g, rnd) {
  const establo = [-0.36, -0.42, 0.26];
  const bebedero = [0.4, -0.3, 0.18];
  const est = new THREE.Group();
  est.position.set(establo[0], 0, establo[1]);
  est.rotation.y = 0.5;
  caja(est, 0.2, 0.11, 0.15, M(0xa63a2c), 0, 0, 0);
  tejado(est, 0.23, 0.18, 0.08, M(0x5a3a2a), 0, 0.11, 0);
  caja(est, 0.06, 0.075, 0.01, M(0xe8dcc0), 0, 0, 0.076);
  g.add(est);
  caja(g, 0.16, 0.035, 0.07, M(0x6b4a2f), bebedero[0], 0, bebedero[1]);
  caja(g, 0.14, 0.037, 0.05, M(0x4f8fc0), bebedero[0], 0, bebedero[1]);
  for (let i = 0; i < 7; i++) {
    const a = 3.5 + i * 0.22;
    cil(g, 0.012, 0.012, 0.09, 5, M(0x7a5a3a), Math.cos(a) * 0.76, 0, Math.sin(a) * 0.76);
    if (i < 6) {
      const b = a + 0.11;
      const rail = caja(g, 0.17, 0.014, 0.012, M(0x8a6a48), Math.cos(b) * 0.76, 0.055, Math.sin(b) * 0.76);
      rail.rotation.y = -(b + Math.PI / 2);
    }
  }
  for (const [x, z] of lugares(9, rnd, { sep: 0.12, evitar: [establo, bebedero] })) {
    cono(g, 0.022, 0.05, 4, M(rnd() < 0.5 ? 0x5fa843 : 0x74b84f), x, 0, z, rnd() * 3);
  }
  for (const [x, z] of lugares(5, rnd, { sep: 0.2, evitar: [establo, bebedero] })) {
    poner(g, new THREE.SphereGeometry(0.012, 5, 4), M([0xf4e04d, 0xffffff, 0xe86a8a][Math.floor(rnd() * 3)]), x, 0.02, z);
  }

  const libre = (x, z) =>
    Math.hypot(x, z) < 0.66 && Math.hypot(x, z - FICHA_Z) > 0.36 &&
    Math.hypot(x - establo[0], z - establo[1]) > establo[2] && Math.hypot(x - bebedero[0], z - bebedero[1]) > bebedero[2];
  const animales = [];
  lugares(5, rnd, { sep: 0.22, rmax: 0.62, libre: 0.38, evitar: [establo, bebedero] }).forEach(([x, z]) => {
    const m = oveja();
    const a = { ...m, x, z, tx: x, tz: z, vel: 0.075 * (0.8 + rnd() * 0.4), pausa: rnd() * 4, k: 0, giro: rnd() * 6.28, f: rnd() * 6 };
    g.add(m.g);
    animales.push(a);
  });
  const destino = a => {
    for (let i = 0; i < 12; i++) {
      const ang = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.64;
      const tx = Math.cos(ang) * r, tz = Math.sin(ang) * r;
      let ok = libre(tx, tz);
      for (let s = 1; ok && s < 6; s++) ok = libre(a.x + ((tx - a.x) * s) / 6, a.z + ((tz - a.z) * s) / 6);
      if (ok) { a.tx = tx; a.tz = tz; return; }
    }
    a.pausa = 1 + rnd() * 2;
  };
  g.userData.animar = (t, dt) => {
    for (const a of animales) {
      let andando = false;
      if (a.pausa > 0) {
        a.pausa -= dt;
        a.k = Math.min(1, a.k + dt * 1.8);
        if (a.pausa <= 0) destino(a);
      } else {
        a.k = Math.max(0, a.k - dt * 3);
        const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz);
        if (d < 0.02) a.pausa = 2.5 + rnd() * 5;
        else if (a.k < 0.3) {
          andando = true;
          a.x += (dx / d) * a.vel * dt;
          a.z += (dz / d) * a.vel * dt;
          let dif = -Math.atan2(dz, dx) - a.giro;
          dif = Math.atan2(Math.sin(dif), Math.cos(dif));
          a.giro += dif * Math.min(1, dt * 5);
        }
      }
      a.g.position.set(a.x, andando ? Math.abs(Math.sin(t * 9 + a.f)) * 0.008 : 0, a.z);
      a.g.rotation.y = a.giro;
      a.cabeza.rotation.z = -a.k * (0.95 + Math.sin(t * 6 + a.f) * 0.08);
    }
  };
}

function montana(g, rnd) {
  const tonos = [0x7f868d, 0x6c7379, 0x8f969c];
  const nieve = M(0xf4f6f8);
  const picos = [[0.02, -0.27, 0.44, 0.8], [-0.4, -0.02, 0.25, 0.42], [0.42, -0.06, 0.23, 0.36], [-0.2, -0.5, 0.2, 0.5]];
  let mayor;
  picos.forEach(([x, z, r, h], i) => {
    const rot = rnd() * 3, cerro = cono(g, r, h, 6, M(tonos[i % 3]), x, 0, z, rot);
    mayor ||= cerro;
    if (h > 0.4) cono(g, r * 0.38, h * 0.37, 6, nieve, x, h * 0.64, z, rot);
  });
  for (const [x, z] of lugares(6, rnd, { sep: 0.14, evitar: picos.map(([px, pz, pr]) => [px, pz, pr * 0.9]) })) {
    const r = 0.04 + rnd() * 0.05;
    const m = poner(g, new THREE.DodecahedronGeometry(r, 0), M(tonos[Math.floor(rnd() * 3)]), x, r * 0.6, z);
    m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
  }
  // Piedras que se desprenden del pico mayor y ruedan por la ladera que mira al frente.
  // Siguen al pico: junto a una ciudad se corre o se achica (ver despejar.js).
  const [px, pz, pr, ph] = picos[0];
  const rocas = [];
  for (let i = 0; i < 5; i++) {
    const m = poner(g, new THREE.DodecahedronGeometry(0.036 + rnd() * 0.02, 0), M(tonos[i % 3]), px, ph, pz);
    m.userData.guiado = true;
    rocas.push({ m, ang: Math.PI * (0.12 + 0.76 * ((i + rnd() * 0.6) / 5)), dur: 2.6 + rnd() * 1.6, fase: rnd() * 1.6 });
  }
  g.userData.animar = (t, dt) => {
    const { x: cx, z: cz } = mayor.position, s = mayor.scale.x;
    for (const r of rocas) {
      const u = (t / r.dur + r.fase) % 1.6;
      r.m.visible = u <= 1;
      if (u > 1) continue;
      const caida = u * u * 0.5 + u * 0.5;
      const d = caida * pr * 1.08;
      const y = ph * (1 - caida) + Math.abs(Math.sin(u * Math.PI * 5)) * 0.07 * (1 - u * 0.6) + 0.02;
      r.m.position.set(cx + Math.cos(r.ang) * d * s, y * s, cz + Math.sin(r.ang) * d * s);
      r.m.rotation.x += dt * 9;
      r.m.rotation.z += dt * 6;
      r.m.scale.setScalar(Math.max(0.001, u < 0.08 ? u / 0.08 : u > 0.9 ? (1 - u) / 0.1 : 1));
    }
  };
}

function barrial(g, rnd) {
  const horno = [-0.32, -0.34, 0.24];
  const pozo = [0.3, -0.3, 0.3];
  const ladrillo = M(0xc8502e), ladrillo2 = M(0xb1432a);
  const h = new THREE.Group();
  h.position.set(horno[0], 0, horno[1]);
  cil(h, 0.14, 0.15, 0.07, 12, M(0xa8472c), 0, 0, 0);
  cupula(h, 0.14, M(0xa8472c), 0, 0.07, 0, 0.85);
  cil(h, 0.03, 0.036, 0.12, 8, M(0x7a3220), 0, 0.17, 0);
  caja(h, 0.07, 0.07, 0.02, M(0x1c120c), 0, 0, 0.14);
  caja(h, 0.05, 0.04, 0.022, new THREE.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0xff5a10, emissiveIntensity: 1.2 }), 0, 0.005, 0.141);
  g.add(h);

  cil(g, 0.26, 0.28, 0.02, 14, M(0x9a4a2e), pozo[0], 0, pozo[1]);
  cil(g, 0.19, 0.2, 0.024, 14, M(0x7f3a24), pozo[0], 0, pozo[1]);
  cil(g, 0.11, 0.12, 0.028, 12, M(0x6d6a4a), pozo[0], 0, pozo[1]);
  caja(g, 0.012, 0.14, 0.012, M(0x6b4a2f), pozo[0] + 0.2, 0, pozo[1] + 0.05);
  caja(g, 0.1, 0.012, 0.012, M(0x6b4a2f), pozo[0] + 0.16, 0.14, pozo[1] + 0.05);

  for (const [x, z] of lugares(4, rnd, { sep: 0.24, evitar: [horno, pozo] })) {
    const pila = new THREE.Group();
    pila.position.set(x, 0, z);
    pila.rotation.y = rnd() * 3;
    [[-0.04, 0], [0.04, 0], [-0.04, 0.045], [0.04, 0.045]].forEach(([bx, bz], i) => caja(pila, 0.072, 0.03, 0.038, i % 2 ? ladrillo : ladrillo2, bx, 0, bz - 0.02));
    caja(pila, 0.072, 0.03, 0.038, ladrillo, 0, 0.031, -0.02);
    caja(pila, 0.072, 0.03, 0.038, ladrillo2, 0, 0.031, 0.025);
    if (rnd() < 0.6) caja(pila, 0.072, 0.03, 0.038, ladrillo, 0, 0.062, 0);
    g.add(pila);
  }
  for (const [x, z] of lugares(4, rnd, { sep: 0.2, evitar: [horno, pozo] })) {
    const m = poner(g, new THREE.SphereGeometry(0.08 + rnd() * 0.05, 8, 5), M(rnd() < 0.5 ? 0xb5522f : 0xc76a40), x, 0, z);
    m.scale.y = 0.4;
  }

  const humos = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ color: 0xd8d2cc, transparent: true, opacity: 0.5, depthWrite: false, roughness: 1 }),
    );
    g.add(m);
    humos.push(m);
  }
  g.userData.animar = t => {
    humos.forEach((m, i) => {
      const u = (t * 0.28 + i / humos.length) % 1;
      m.position.set(horno[0] + u * u * 0.22 + Math.sin(t + i) * 0.015, 0.3 + u * 0.6, horno[1] + Math.sin(u * 5 + i) * 0.02);
      m.scale.setScalar(0.03 + u * 0.085);
      m.material.opacity = Math.sin(u * Math.PI) * 0.55;
    });
  };
}

// El molino de los trigales: { g, aspas }.
export function crearMolino() {
  const m = new THREE.Group();
  cil(m, 0.05, 0.09, 0.32, 8, M(0xefe6d0), 0, 0, 0);
  cono(m, 0.075, 0.09, 8, M(0x8a4a2e), 0, 0.32, 0);
  caja(m, 0.035, 0.06, 0.01, M(0x4f3a26), 0, 0, 0.088);
  const aspas = new THREE.Group();
  aspas.position.set(0, 0.29, 0.075);
  for (let i = 0; i < 4; i++) {
    const brazo = new THREE.Group();
    brazo.rotation.z = (i * Math.PI) / 2;
    caja(brazo, 0.012, 0.24, 0.008, M(0x5a4634), 0, 0, 0);
    caja(brazo, 0.05, 0.17, 0.005, M(0xf4ecd8), 0.028, 0.06, 0);
    aspas.add(brazo);
  }
  cil(aspas, 0.016, 0.016, 0.03, 8, M(0x5a4634), 0, -0.015, 0).rotation.x = Math.PI / 2;
  m.add(aspas);
  return { g: m, aspas };
}

function campos(g, rnd) {
  const molino = [-0.08, -0.46, 0.2], { g: m, aspas } = crearMolino();
  m.position.set(molino[0], 0, molino[1]);
  g.add(m);

  const parcelas = [];
  const dorados = [0xe9c949, 0xd9b43a, 0xf0d560, 0xcfa935];
  for (const [x, z] of lugares(9, rnd, { sep: 0.27, rmax: 0.66, evitar: [molino] })) {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    p.rotation.y = Math.floor(rnd() * 2) * (Math.PI / 2) + 0.3;
    const filas = [];
    for (let i = -2; i <= 2; i++) {
      const f = new THREE.Group();
      f.position.x = i * 0.045;
      caja(f, 0.03, 0.1 + rnd() * 0.03, 0.21, M(dorados[Math.floor(rnd() * 4)]), 0, 0, 0);
      p.add(f);
      filas.push(f);
    }
    g.add(p);
    parcelas.push({ filas, x, z });
  }
  for (const [x, z] of lugares(2, rnd, { sep: 0.2, evitar: [molino] })) {
    const fardo = cil(g, 0.04, 0.04, 0.07, 10, M(0xd9b43a), x, 0, z);
    fardo.rotation.z = Math.PI / 2;
    fardo.position.y = 0.04;
  }
  g.userData.animar = t => {
    aspas.rotation.z = -t * 1.5;
    for (const { filas, x, z } of parcelas) {
      filas.forEach((f, i) => {
        f.rotation.z = Math.sin(t * 2.2 + x * 4 + z * 3 + i * 0.5) * 0.16 * (0.6 + 0.4 * Math.sin(t * 0.5 + x * 2));
      });
    }
  };
}

function desierto(g, rnd) {
  for (const [x, z] of lugares(6, rnd, { sep: 0.26, rmax: 0.6 })) {
    const m = poner(g, new THREE.SphereGeometry(0.16 + rnd() * 0.1, 10, 6), M(rnd() < 0.5 ? 0xd6bd7c : 0xe0c98c), x, 0, z);
    m.scale.set(1.3, 0.3, 0.9);
    m.rotation.y = rnd() * 3;
  }
  for (const [x, z] of lugares(3, rnd, { sep: 0.3 })) {
    const c = new THREE.Group();
    c.position.set(x, 0, z);
    c.rotation.y = rnd() * 3;
    const verde = M(0x4f8a4a);
    cil(c, 0.025, 0.028, 0.2, 7, verde, 0, 0, 0);
    cil(c, 0.016, 0.016, 0.07, 6, verde, 0.045, 0.09, 0);
    caja(c, 0.04, 0.016, 0.016, verde, 0.025, 0.08, 0);
    cil(c, 0.016, 0.016, 0.06, 6, verde, -0.04, 0.12, 0);
    caja(c, 0.04, 0.016, 0.016, verde, -0.02, 0.11, 0);
    g.add(c);
  }
  const piedra = poner(g, new THREE.DodecahedronGeometry(0.06, 0), M(0xa89468), 0.3, 0.03, -0.55);
  piedra.rotation.set(1, 2, 0.5);
  const bola = poner(g, new THREE.IcosahedronGeometry(0.045, 1), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, wireframe: true }), 0, 0.05, -0.3);
  const f = rnd() * 6;
  g.userData.animar = t => {
    const x = Math.sin(t * 0.35 + f) * 0.55;
    bola.position.set(x, 0.05 + Math.abs(Math.sin(t * 2.4 + f)) * 0.04, -0.32 + Math.sin(t * 0.7 + f) * 0.14);
    bola.rotation.z = -x / 0.045;
    bola.rotation.x = t * 0.7;
  };
}

const ADORNOS = { bosque, pradera, montana, barrial, campos, desierto };

// zonas: círculos que tienen que quedar libres (ver despejar.js).
export function crearAdornos(terreno, rnd, zonas = [], caidos = null) {
  const g = new THREE.Group();
  ADORNOS[terreno](g, rnd);
  despejar(g, zonas, caidos);
  return agrupar(aligerar(g));
}
