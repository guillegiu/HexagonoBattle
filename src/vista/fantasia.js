// Piezas de los imperios de fantasía: orcos, no-muertos y elfos. Solo cambia el aspecto: las reglas son las de todos.
// piezas.js las suma a las de los demás imperios.

import * as THREE from 'three';
import { M, poner, caja, cil, cono, cupula, tejado, piramide, bandera, ORO, OSCURO } from './modelos.js';

const brillo = (color, fuerza = 0.9) => M(color, { emissive: color, emissiveIntensity: fuerza });
const HUESO = () => M(0xe6dcc0);

// Colmillo o púa: un cono inclinado hacia afuera (giro alrededor del eje vertical y caída).
function pua(g, r, alto, mat, x, y, z, rumbo = 0, caida = 0) {
  const eje = new THREE.Group();
  eje.position.set(x, y, z);
  eje.rotation.y = -rumbo;
  cono(eje, r, alto, 5, mat, 0, 0, 0);
  eje.children[0].rotation.z = -caida;
  eje.children[0].position.set(Math.sin(caida) * alto / 2, Math.cos(caida) * alto / 2, 0);
  g.add(eje);
}
const esfera = (g, r, mat, x, y, z, sy = 1) => {
  const m = poner(g, new THREE.IcosahedronGeometry(r, 1), mat, x, y, z);
  m.scale.y = sy;
  return m;
};

// Suelo de la base de pueblos y ciudades (los demás imperios usan el de arena).
export const SUELOS = { orcos: 0x8a6a48, muertos: 0x66636f, elfos: 0x86b06c };

export const EDIFICIOS_FANTASIA = {
  orcos: [
    // Toldo de cuero con los palos cruzados arriba y dos colmillos en la entrada.
    (g, y, col) => {
      const cuero = M(0x8c5a34), palo = M(0x4a3220);
      cono(g, 0.125, 0.17, 7, cuero, 0, y, 0);
      cil(g, 0.088, 0.1, 0.016, 7, col, 0, y + 0.035, 0);
      for (const a of [0.5, 2.6, 4.7]) pua(g, 0.008, 0.07, palo, 0, y + 0.145, 0, a, 0.45);
      caja(g, 0.045, 0.07, 0.02, OSCURO(), 0, y, 0.098);
      for (const s of [-1, 1]) pua(g, 0.014, 0.085, HUESO(), s * 0.048, y, 0.112, s > 0 ? Math.PI : 0, 0.3);
      bandera(g, col, 0.13, y, 0.03, 0.2);
    },
    // Salón de guerra: troncos, techo de cuero y costillas de hueso a lo largo de la cumbrera.
    (g, y, col) => {
      const tronco = M(0x5e3f26), cuero = M(0x7b4b2b);
      caja(g, 0.3, 0.1, 0.19, tronco, 0, y, 0);
      for (const x of [-0.13, -0.065, 0.065, 0.13]) cil(g, 0.014, 0.016, 0.12, 6, M(0x452d1a), x, y, 0.1);
      tejado(g, 0.34, 0.25, 0.12, cuero, 0, y + 0.1, 0);
      caja(g, 0.07, 0.085, 0.012, OSCURO(), 0, y, 0.1);
      for (const x of [-0.17, 0.17]) for (const s of [-1, 1]) pua(g, 0.013, 0.11, HUESO(), x, y + 0.17, s * 0.015, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0.45);
      caja(g, 0.09, 0.1, 0.008, col, 0.0, y + 0.1, 0.105).rotation.x = -0.5;
      bandera(g, col, -0.1, y + 0.2, 0, 0.14);
    },
    // Fortaleza: torre de roca negra con púas, empalizada y un fuego en lo alto.
    (g, y, col) => {
      const roca = M(0x55493f), clara = M(0x6d5d4e), estaca = M(0x5e3f26);
      cil(g, 0.27, 0.31, 0.07, 9, roca, 0, y, 0);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.13;
        pua(g, 0.022, 0.13 + (i % 2) * 0.03, estaca, Math.cos(a) * 0.27, y + 0.05, Math.sin(a) * 0.27, a, 0.18);
      }
      cil(g, 0.11, 0.17, 0.26, 7, clara, 0, y + 0.07, 0);
      cil(g, 0.15, 0.12, 0.05, 7, roca, 0, y + 0.33, 0);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; pua(g, 0.018, 0.1, HUESO(), Math.cos(a) * 0.13, y + 0.37, Math.sin(a) * 0.13, a, 0.4); }
      cono(g, 0.055, 0.12, 6, brillo(0xff7a1f), 0, y + 0.38, 0);
      cono(g, 0.03, 0.08, 5, brillo(0xffd04a), 0.012, y + 0.39, 0.012);
      caja(g, 0.09, 0.11, 0.03, OSCURO(), 0, y + 0.07, 0.15);
      caja(g, 0.07, 0.13, 0.008, col, 0, y + 0.2, 0.15).rotation.x = -0.2;
      bandera(g, col, 0.25, y + 0.06, 0.14, 0.26);
    },
  ],
  muertos: [
    // Cripta con techo a dos aguas, puerta que brilla y una lápida al lado.
    (g, y, col) => {
      const piedra = M(0x7d7a88);
      caja(g, 0.19, 0.02, 0.17, M(0x55525f), 0, y, 0);
      caja(g, 0.15, 0.1, 0.14, piedra, 0, y + 0.02, 0);
      const t = new THREE.Group();
      t.rotation.y = Math.PI / 2;
      tejado(t, 0.17, 0.19, 0.12, M(0x34313f), 0, y + 0.12, 0);
      g.add(t);
      caja(g, 0.045, 0.07, 0.012, brillo(0x6dffa8, 0.7), 0, y + 0.02, 0.067);
      caja(g, 0.035, 0.055, 0.014, M(0x94919e), 0.125, y, 0.07).rotation.z = 0.15;
      bandera(g, col, -0.12, y, 0.05, 0.22);
    },
    // Capilla con un campanario agudo y algo torcido.
    (g, y, col) => {
      const piedra = M(0x73707e), pizarra = M(0x2e2b39), luz = brillo(0x6dffa8, 0.7);
      caja(g, 0.24, 0.12, 0.16, piedra, 0.05, y, 0);
      tejado(g, 0.26, 0.2, 0.12, pizarra, 0.05, y + 0.12, 0);
      const torre = new THREE.Group();
      torre.position.set(-0.11, y, 0.02);
      torre.rotation.z = 0.05;
      caja(torre, 0.11, 0.25, 0.11, piedra);
      piramide(torre, 0.095, 0.2, pizarra, 0, 0.25, 0);
      caja(torre, 0.03, 0.055, 0.115, luz, 0, 0.16, 0);
      caja(torre, 0.04, 0.07, 0.115, OSCURO(), 0, 0, 0);
      g.add(torre);
      for (const x of [0.02, 0.1]) caja(g, 0.025, 0.055, 0.165, luz, x, y + 0.035, 0);
      bandera(g, col, 0.16, y + 0.18, 0, 0.14);
    },
    // Catedral en ruinas: torre central altísima, cuatro agujas y ventanales verdes.
    (g, y, col) => {
      const piedra = M(0x666371), oscura = M(0x4b4856), pizarra = M(0x282533), luz = brillo(0x6dffa8, 0.8);
      caja(g, 0.46, 0.045, 0.46, oscura, 0, y, 0);
      caja(g, 0.28, 0.15, 0.28, piedra, 0, y + 0.045, 0);
      caja(g, 0.17, 0.2, 0.17, piedra, 0, y + 0.195, 0);
      piramide(g, 0.15, 0.28, pizarra, 0, y + 0.395, 0);
      for (const r of [0, Math.PI / 2]) {
        const v = new THREE.Group();
        v.rotation.y = r;
        caja(v, 0.04, 0.1, 0.176, luz, 0, y + 0.25, 0);
        for (const x of [-0.075, 0.075]) caja(v, 0.03, 0.075, 0.286, luz, x, y + 0.09, 0);
        g.add(v);
      }
      [[-1, -1, 0.3], [1, -1, 0.24], [-1, 1, 0.2], [1, 1, 0.3]].forEach(([x, z, h]) => {
        caja(g, 0.065, h, 0.065, oscura, x * 0.18, y + 0.045, z * 0.18);
        piramide(g, 0.06, 0.13, pizarra, x * 0.18, y + 0.045 + h, z * 0.18);
      });
      caja(g, 0.07, 0.13, 0.008, col, 0, y + 0.05, 0.147);
      bandera(g, col, 0.21, y + 0.045, 0.02, 0.3);
    },
  ],
  elfos: [
    // Casa en un árbol: tronco, cuarto redondo y techo de hoja.
    (g, y, col) => {
      cil(g, 0.035, 0.055, 0.07, 7, M(0x8d7458), 0, y, 0);
      cil(g, 0.085, 0.07, 0.07, 12, M(0xf2efe2), 0, y + 0.06, 0);
      cil(g, 0.088, 0.088, 0.012, 12, col, 0, y + 0.105, 0);
      cono(g, 0.125, 0.13, 9, M(0x4f9a5a), 0, y + 0.125, 0);
      cil(g, 0.026, 0.026, 0.008, 10, brillo(0xffe9a0, 0.6), 0, y + 0.085, 0.074).rotation.x = Math.PI / 2;
      esfera(g, 0.045, M(0x6fb56a), -0.09, y + 0.03, 0.05);
      bandera(g, col, 0.12, y, 0.04, 0.22);
    },
    // Pabellón de columnas blancas con cúpula en punta y dos arbolitos plateados.
    (g, y, col) => {
      const blanco = M(0xf4f2e8), cobre = M(0x57b8a6);
      cil(g, 0.17, 0.18, 0.035, 12, blanco, 0, y, 0);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; cil(g, 0.011, 0.013, 0.13, 7, blanco, Math.cos(a) * 0.125, y + 0.035, Math.sin(a) * 0.125); }
      cil(g, 0.05, 0.05, 0.08, 8, brillo(0xa8f0ff, 0.45), 0, y + 0.035, 0);
      cil(g, 0.15, 0.15, 0.02, 12, blanco, 0, y + 0.165, 0);
      cil(g, 0.153, 0.153, 0.01, 12, col, 0, y + 0.17, 0);
      cono(g, 0.13, 0.19, 12, cobre, 0, y + 0.185, 0);
      cil(g, 0.005, 0.005, 0.06, 5, ORO(), 0, y + 0.36, 0);
      for (const s of [-1, 1]) { cil(g, 0.01, 0.014, 0.08, 6, M(0xc9c6bd), s * 0.2, y, 0.06); esfera(g, 0.05, M(0x7cc08a), s * 0.2, y + 0.11, 0.06, 1.25); }
    },
    // Gran árbol con torres blancas entre las ramas.
    (g, y, col) => {
      const tronco = M(0xb7a98f), blanco = M(0xf6f4ea), cobre = M(0x57b8a6);
      cil(g, 0.27, 0.29, 0.035, 14, M(0xe3e6d4), 0, y, 0);
      for (let i = 0; i < 6; i++) pua(g, 0.045, 0.16, tronco, Math.cos(i * 1.047) * 0.07, y + 0.03, Math.sin(i * 1.047) * 0.07, i * 1.047, 1);
      cil(g, 0.055, 0.095, 0.3, 8, tronco, 0, y + 0.035, 0);
      cil(g, 0.13, 0.11, 0.02, 12, blanco, 0, y + 0.19, 0);
      cil(g, 0.132, 0.132, 0.01, 12, col, 0, y + 0.2, 0);
      const hojas = [0x3f8f55, 0x58a866, 0x74bd78];
      [[0, 0.43, 0, 0.16], [0.14, 0.36, 0.03, 0.11], [-0.13, 0.37, -0.05, 0.12], [0.02, 0.36, 0.14, 0.1], [0, 0.37, -0.14, 0.11]]
        .forEach(([x, h, z, r], i) => esfera(g, r, M(hojas[i % 3]), x, y + h, z, 0.85));
      [[0.21, 0.12, 0.24], [-0.21, 0.1, 0.3], [0.02, -0.23, 0.36]].forEach(([x, z, h]) => {
        cil(g, 0.028, 0.034, h, 9, blanco, x, y + 0.035, z);
        cil(g, 0.036, 0.03, 0.02, 9, col, x, y + 0.03 + h, z);
        cono(g, 0.042, 0.13, 9, cobre, x, y + 0.05 + h, z);
      });
      for (const [x, h, z] of [[0.09, 0.3, 0.12], [-0.12, 0.29, 0.06], [0.05, 0.31, -0.12]]) esfera(g, 0.014, brillo(0xffe9a0), x, y + h, z);
    },
  ],
};

// Calzadas: tablones en los orcos, losas gastadas en los no-muertos y piedra clara sobre pasto en los elfos.
export const VIAS_FANTASIA = {
  orcos: {
    lecho: 0x4e3723, losas: [0x8a6238, 0x774f2b, 0x9a7043],
    hito: (g, col, x, z) => {
      cil(g, 0.008, 0.011, 0.12, 5, M(0x4a3220), x, 0, z);
      caja(g, 0.034, 0.028, 0.03, M(0xe6dcc0), x, 0.115, z);
      for (const s of [-1, 1]) pua(g, 0.006, 0.035, HUESO(), x + s * 0.016, 0.135, z, s > 0 ? 0 : Math.PI, 0.7);
      caja(g, 0.032, 0.035, 0.006, col, x, 0.065, z + 0.012);
    },
  },
  muertos: {
    lecho: 0x35323d, losas: [0x75727f, 0x625f6c, 0x86838f],
    hito: (g, col, x, z) => {
      caja(g, 0.05, 0.065, 0.016, M(0x94919e), x, 0, z).rotation.z = 0.1;
      cil(g, 0.005, 0.005, 0.12, 5, M(0x26242c), x + 0.045, 0, z);
      caja(g, 0.02, 0.024, 0.02, brillo(0x6dffa8), x + 0.045, 0.11, z);
      caja(g, 0.026, 0.007, 0.026, col, x + 0.045, 0.133, z);
    },
  },
  elfos: {
    lecho: 0x5d8f55, losas: [0xeef0e2, 0xdfe4d2, 0xf8f8ee],
    hito: (g, col, x, z) => {
      cil(g, 0.006, 0.01, 0.12, 7, M(0xf4f2e8), x, 0, z);
      esfera(g, 0.016, brillo(0xa8f0ff), x, 0.135, z, 1.4);
      cil(g, 0.015, 0.01, 0.012, 7, col, x, 0.11, z);
    },
  },
};

export const PIELES_FANTASIA = { orcos: 0x6f9a45, muertos: 0xe2dcc8, elfos: 0xf0d3b4 };

// Gente a pie. Reciben las mismas ayudas que usa crearPersona y devuelven el gesto propio y cuánto mueve los brazos.
export const GENTE = {
  orcos({ torso, piernas, cabeza, ponerBrazos, piel, col }) {
    // Ancho de hombros, con hombrera, colmillos y hacha.
    const metal = M(0x8b8f96, { metalness: 0.5, roughness: 0.5 }), cuero = M(0x4e3421);
    piernas(cuero);
    caja(torso, 0.021, 0.032, 0.03, piel, 0, 0, 0);
    caja(torso, 0.023, 0.013, 0.031, cuero, 0, -0.004, 0);
    caja(torso, 0.005, 0.02, 0.012, col, 0.012, -0.014, 0);
    cabeza(0.031);
    for (const s of [-1, 1]) caja(torso, 0.003, 0.007, 0.003, HUESO(), 0.008, 0.032, s * 0.004);
    caja(torso, 0.01, 0.007, 0.004, OSCURO(), -0.002, 0.045, 0);
    caja(torso, 0.016, 0.009, 0.012, col, 0, 0.027, 0.018);
    ponerBrazos(piel);
    caja(torso, 0.004, 0.06, 0.004, M(0x5e3f26), 0.012, -0.012, -0.024);
    caja(torso, 0.018, 0.016, 0.004, metal, 0.018, 0.034, -0.024);
    return { balanceo: 0.45, mover: t => { torso.rotation.x = Math.sin(t * 9) * 0.06; } };
  },
  muertos({ torso, piernas, cabeza, ponerBrazos, piel, col }) {
    // Esqueleto con capucha rota y farol.
    const negro = M(0x24222b);
    piernas(piel);
    caja(torso, 0.005, 0.03, 0.005, piel, 0, 0, 0);
    for (const y of [0.01, 0.017, 0.024]) caja(torso, 0.012, 0.003, 0.02, piel, 0, y, 0);
    caja(torso, 0.004, 0.036, 0.026, col, -0.01, -0.008, 0);
    cabeza();
    caja(torso, 0.015, 0.005, 0.018, col, -0.002, 0.045, 0);
    caja(torso, 0.005, 0.018, 0.018, col, -0.009, 0.03, 0);
    for (const s of [-1, 1]) caja(torso, 0.002, 0.004, 0.003, negro, 0.007, 0.038, s * 0.0035);
    ponerBrazos(piel);
    const farol = new THREE.Group();
    farol.position.set(0.012, 0.006, 0.021);
    caja(farol, 0.003, 0.012, 0.003, negro, 0, 0, 0);
    caja(farol, 0.009, 0.011, 0.009, brillo(0x6dffa8), 0, -0.011, 0);
    torso.add(farol);
    return { balanceo: 0.35, mover: t => { torso.rotation.z = -0.12 + Math.sin(t * 4.5) * 0.06; farol.rotation.z = Math.sin(t * 6) * 0.3; } };
  },
  elfos({ torso, piernas, cabeza, ponerBrazos, piel, col }) {
    // Arquero de capa larga, pelo claro y orejas en punta.
    const pelo = M(0xe9d58a), verde = M(0x3f7a4d), madera = M(0x7a5a36);
    piernas(M(0x5a4a38));
    caja(torso, 0.014, 0.034, 0.021, verde, 0, -0.003, 0);
    caja(torso, 0.016, 0.004, 0.023, ORO(), 0, 0.008, 0);
    caja(torso, 0.004, 0.042, 0.025, col, -0.01, -0.014, 0);
    cabeza(0.033);
    caja(torso, 0.016, 0.005, 0.016, pelo, -0.001, 0.046, 0);
    caja(torso, 0.004, 0.022, 0.016, pelo, -0.009, 0.026, 0);
    for (const s of [-1, 1]) caja(torso, 0.004, 0.004, 0.01, piel, 0, 0.04, s * 0.011).rotation.x = -s * 0.5;
    ponerBrazos(verde);
    const arco = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0018, 5, 12, Math.PI), madera);
    arco.position.set(0.008, 0.014, -0.022);
    arco.rotation.z = -Math.PI / 2;
    arco.castShadow = true;
    torso.add(arco);
    return { balanceo: 0.35, mover: () => {} };
  },
};

// Montura de cada uno: jabalí de guerra, caballo de huesos y ciervo blanco.
export const MONTURAS = {
  orcos({ g, ponerPatas, col }) {
    const piel = M(0x5a4030), crin = M(0x2c1d14);
    ponerPatas(crin, 0.026, 0, 0.026, 0.015, 0.014);
    caja(g, 0.082, 0.044, 0.046, piel, 0, 0.022, 0);
    caja(g, 0.07, 0.012, 0.01, crin, 0.002, 0.066, 0);
    caja(g, 0.03, 0.006, 0.052, col, -0.008, 0.066, 0);
    const cabeza = new THREE.Group();
    cabeza.position.set(0.042, 0.04, 0);
    caja(cabeza, 0.034, 0.032, 0.034, piel, 0.012, -0.018, 0);
    caja(cabeza, 0.016, 0.015, 0.02, M(0x8c6a58), 0.034, -0.018, 0);
    for (const s of [-1, 1]) {
      pua(cabeza, 0.005, 0.026, HUESO(), 0.032, -0.012, s * 0.013, 0, 0.4);
      caja(cabeza, 0.006, 0.012, 0.008, crin, 0.002, 0.012, s * 0.012);
    }
    g.add(cabeza);
    const cola = caja(g, 0.004, 0.022, 0.004, crin, -0.043, 0.036, 0);
    return t => { cabeza.rotation.z = Math.sin(t * 5) * 0.1; cola.rotation.x = Math.sin(t * 8) * 0.5; };
  },
  muertos({ g, ponerPatas, col }) {
    const hueso = HUESO(), negro = M(0x24222b);
    ponerPatas(hueso, 0.042, 0, 0.026, 0.01, 0.006);
    caja(g, 0.074, 0.006, 0.006, hueso, 0, 0.064, 0);
    for (const x of [-0.018, -0.006, 0.006, 0.018]) caja(g, 0.004, 0.024, 0.024, hueso, x, 0.041, 0);
    caja(g, 0.01, 0.012, 0.022, hueso, -0.03, 0.046, 0);
    const cuello = new THREE.Group();
    cuello.position.set(0.032, 0.062, 0);
    cuello.rotation.z = -0.6;
    caja(cuello, 0.007, 0.036, 0.007, hueso, 0, 0, 0);
    caja(cuello, 0.032, 0.013, 0.013, hueso, 0.01, 0.034, 0);
    caja(cuello, 0.005, 0.004, 0.0145, brillo(0x6dffa8), 0.006, 0.041, 0);
    g.add(cuello);
    // Jinete encapuchado, sin cara.
    caja(g, 0.034, 0.006, 0.03, negro, -0.004, 0.068, 0);
    caja(g, 0.016, 0.032, 0.022, col, -0.004, 0.073, 0);
    caja(g, 0.016, 0.017, 0.017, col, -0.004, 0.104, 0);
    caja(g, 0.002, 0.011, 0.011, negro, 0.0045, 0.106, 0);
    const capa = caja(g, 0.004, 0.044, 0.026, col, -0.016, 0.054, 0);
    return t => { cuello.rotation.z = -0.6 + Math.sin(t * 6) * 0.06; capa.rotation.z = -0.3 + Math.sin(t * 5) * 0.12; };
  },
  elfos({ g, ponerPatas, col }) {
    const piel = M(0xf1ece0), gris = M(0xcfc8b8), asta = M(0xd8b878);
    ponerPatas(gris, 0.046, 0, 0.024, 0.01, 0.007);
    caja(g, 0.068, 0.027, 0.026, piel, 0, 0.044, 0);
    caja(g, 0.028, 0.006, 0.031, col, -0.002, 0.07, 0);
    const cuello = new THREE.Group();
    cuello.position.set(0.03, 0.062, 0);
    cuello.rotation.z = -0.4;
    caja(cuello, 0.012, 0.038, 0.013, piel, 0, 0, 0);
    caja(cuello, 0.028, 0.013, 0.013, piel, 0.009, 0.034, 0);
    for (const s of [-1, 1]) {
      caja(cuello, 0.003, 0.034, 0.003, asta, -0.002, 0.046, s * 0.007).rotation.x = s * 0.45;
      caja(cuello, 0.014, 0.003, 0.003, asta, 0.005, 0.06, s * 0.012).rotation.z = 0.5;
      caja(cuello, 0.012, 0.003, 0.003, asta, -0.008, 0.07, s * 0.016).rotation.z = -0.5;
    }
    g.add(cuello);
    const cola = caja(g, 0.007, 0.012, 0.007, piel, -0.036, 0.056, 0);
    return t => { cuello.rotation.z = -0.4 + Math.sin(t * 4) * 0.07; cola.rotation.x = Math.sin(t * 7) * 0.4; };
  },
};
