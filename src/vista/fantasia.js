// Piezas de los imperios de fantasía: orcos, no-muertos y elfos. Solo cambia el aspecto: las reglas son las de todos.
// piezas.js las suma a las de los demás imperios.

import * as THREE from 'three';
import { carahueso } from './construcciones.js';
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

// Vara redonda de un punto a otro: huesos, brazos, mangos. Puede afinarse hacia la punta.
function vara(g, a, b, r, mat, r2 = r) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A);
  const m = poner(g, new THREE.CylinderGeometry(r2, r, d.length(), 6), mat, ...A.addScaledVector(d, 0.5).toArray());
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}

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
    carahueso(torso, 0.001, 0.032, 0);
    caja(torso, 0.018, 0.004, 0.0205, col, -0.002, 0.0485, 0);
    caja(torso, 0.005, 0.024, 0.0205, col, -0.0095, 0.026, 0);
    for (const s of [-1, 1]) caja(torso, 0.012, 0.018, 0.0028, col, -0.004, 0.031, s * 0.0092);
    ponerBrazos(piel);
    const farol = new THREE.Group();
    farol.position.set(0.012, 0.006, 0.021);
    caja(farol, 0.003, 0.012, 0.003, negro, 0, 0, 0);
    caja(farol, 0.0062, 0.0075, 0.0062, brillo(0x35ec8e), 0, -0.0075, 0);
    cono(farol, 0.0058, 0.004, 4, negro, 0, 0, 0, Math.PI / 4);
    caja(farol, 0.0074, 0.0014, 0.0074, negro, 0, -0.0088, 0);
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
    const hueso = HUESO(), sombra = M(0xb9ad8c), negro = M(0x24222b), hierro = M(0x565a68), capa = M(0x3b2f52), fuego = brillo(0x6dffa8);
    // Caballo: patas finas con rodilla y casco, espinazo curvo, costillas y pelvis.
    ponerPatas(hueso, 0.044, 0, 0.026, 0.009, 0.005);
    for (const p of g.children.slice(0, 4)) {
      esfera(p, 0.0045, sombra, 0, -0.021, 0);
      cil(p, 0.0045, 0.0065, 0.008, 6, negro, 0.001, -0.044, 0);
    }
    vara(g, [-0.034, 0.063, 0], [0, 0.06, 0], 0.0042, hueso);
    vara(g, [0, 0.06, 0], [0.034, 0.066, 0], 0.0042, hueso);
    vara(g, [-0.012, 0.041, 0], [0.028, 0.045, 0], 0.003, sombra);
    [[-0.013, 0.0105], [-0.002, 0.0125], [0.009, 0.013], [0.02, 0.0115]].forEach(([x, r]) => {
      const c = poner(g, new THREE.TorusGeometry(r, 0.0019, 5, 12), hueso, x, 0.052, 0);
      c.rotation.y = Math.PI / 2;
    });
    // Paletas y caderas: huesos planos que bajan del espinazo a cada pata.
    for (const z of [-1, 1]) for (const [x, x2] of [[-0.03, -0.026], [0.031, 0.026]]) {
      vara(g, [x, 0.063, z * 0.003], [x2, 0.044, z * 0.0095], 0.0052, hueso, 0.0036).scale.z = 0.6;
      esfera(g, 0.0046, sombra, x2, 0.044, z * 0.0095);
    }
    vara(g, [0.03, 0.062, 0], [0.028, 0.045, 0], 0.0034, sombra);
    const cola = new THREE.Group();
    cola.position.set(-0.034, 0.063, 0);
    vara(cola, [0, 0, 0], [-0.013, -0.008, 0], 0.0028, hueso);
    vara(cola, [-0.013, -0.008, 0], [-0.019, -0.03, 0], 0.0036, fuego, 0.0006);
    g.add(cola);
    // Cuello con crin de fuego verde y calavera de caballo con testera de hierro.
    const cuello = new THREE.Group();
    cuello.position.set(0.032, 0.064, 0);
    vara(cuello, [0, 0, 0], [0.011, 0.018, 0], 0.0048, hueso, 0.004);
    vara(cuello, [0.011, 0.018, 0], [0.016, 0.037, 0], 0.004, hueso, 0.0036);
    [[-0.004, 0.012, 0.5], [0, 0.024, 0.35], [0.007, 0.036, 0.2]].forEach(([x, y, giro]) => { cono(cuello, 0.0042, 0.019, 5, fuego, x, y, 0).rotation.z = giro + 0.35; });
    const calavera = new THREE.Group();
    calavera.position.set(0.017, 0.04, 0);
    calavera.rotation.z = -0.55;
    esfera(calavera, 0.0095, hueso, 0.001, 0, 0, 0.95);
    vara(calavera, [0.003, 0.001, 0], [0.029, -0.002, 0], 0.0075, hueso, 0.0048);
    vara(calavera, [0.001, -0.008, 0], [0.025, -0.0115, 0], 0.0036, sombra, 0.0026);
    vara(calavera, [0.002, 0.0072, 0], [0.024, 0.0028, 0], 0.0034, hierro, 0.0022);
    cono(calavera, 0.0024, 0.01, 5, hierro, 0.005, 0.0085, 0).rotation.z = -0.3;
    for (const z of [-1, 1]) {
      esfera(calavera, 0.0032, negro, 0.007, 0.0018, z * 0.0063);
      esfera(calavera, 0.0014, fuego, 0.0076, 0.002, z * 0.0087);
      esfera(calavera, 0.0014, negro, 0.0285, 0, z * 0.0036);
      cono(calavera, 0.0026, 0.01, 4, hueso, -0.004, 0.006, z * 0.0055).rotation.x = z * 0.35;
    }
    cuello.add(calavera);
    g.add(cuello);
    // Manta del color del jugador, con puntas a los costados, y montura.
    caja(g, 0.032, 0.003, 0.027, col, -0.002, 0.065, 0);
    for (const z of [-1, 1]) {
      caja(g, 0.032, 0.013, 0.002, col, -0.002, 0.053, z * 0.0142);
      for (const x of [-0.013, -0.002, 0.009]) { const p = cono(g, 0.0054, 0.009, 4, col, x, 0.044, z * 0.0142); p.rotation.x = Math.PI; p.scale.z = 0.25; }
    }
    caja(g, 0.02, 0.004, 0.018, negro, -0.003, 0.068, 0);
    caja(g, 0.004, 0.009, 0.016, negro, -0.014, 0.07, 0);
    // Jinete: caballero esqueleto. Piernas a los costados del caballo, con botas de hierro.
    for (const z of [-1, 1]) {
      vara(g, [-0.004, 0.074, z * 0.005], [0.011, 0.066, z * 0.0175], 0.0042, negro, 0.0036);
      vara(g, [0.011, 0.066, z * 0.0175], [0.006, 0.046, z * 0.018], 0.0034, hierro, 0.003);
      caja(g, 0.012, 0.005, 0.006, hierro, 0.009, 0.042, z * 0.018);
    }
    const cuerpo = new THREE.Group();
    cuerpo.position.set(-0.004, 0.072, 0);
    const pecho = cil(cuerpo, 0.0115, 0.0075, 0.022, 7, hierro, 0, 0.004, 0);
    pecho.scale.x = 0.72;
    const faja = cil(cuerpo, 0.0086, 0.009, 0.005, 7, col, 0, 0.003, 0);
    faja.scale.x = 0.8;
    caja(cuerpo, 0.003, 0.016, 0.008, col, 0.0078, 0.007, 0);
    vara(cuerpo, [0, 0.025, 0], [0.001, 0.032, 0], 0.003, hueso);
    for (const z of [-1, 1]) {
      esfera(cuerpo, 0.0066, hierro, 0, 0.024, z * 0.0135, 0.85);
      cono(cuerpo, 0.0024, 0.009, 5, hueso, 0, 0.027, z * 0.0155).rotation.x = z * 0.5;
    }
    // Un brazo lleva las riendas; el otro, la guadaña.
    vara(cuerpo, [0, 0.023, 0.014], [0.006, 0.012, 0.018], 0.0026, hueso);
    vara(cuerpo, [0.006, 0.012, 0.018], [0.018, 0.013, 0.008], 0.0024, hueso);
    esfera(cuerpo, 0.0034, hierro, 0.018, 0.013, 0.008);
    vara(cuerpo, [0, 0.023, -0.014], [0.003, 0.011, -0.021], 0.0026, hueso);
    vara(cuerpo, [0.003, 0.011, -0.021], [0.015, 0.016, -0.021], 0.0024, hueso);
    esfera(cuerpo, 0.0036, hierro, 0.015, 0.016, -0.021);
    vara(cuerpo, [0.019, -0.026, -0.021], [0.01, 0.062, -0.021], 0.0016, M(0x4a3626));
    [[[0.01, 0.061], [0.024, 0.064], 0.0042, 0.0036], [[0.024, 0.064], [0.036, 0.058], 0.0036, 0.0026], [[0.036, 0.058], [0.044, 0.046], 0.0026, 0.0003]].forEach(([p, q, r1, r2]) => {
      vara(cuerpo, [...p, -0.021], [...q, -0.021], r1, M(0xc3cad6), r2).scale.z = 0.4;
    });
    // Calavera con capucha abierta, ojos encendidos y corona de hierro.
    const cabeza = new THREE.Group();
    cabeza.position.set(0.001, 0.038, 0);
    esfera(cabeza, 0.0088, hueso, 0.001, 0.001, 0);
    caja(cabeza, 0.008, 0.005, 0.009, hueso, 0.0035, -0.0098, 0);
    caja(cabeza, 0.001, 0.0012, 0.007, negro, 0.0078, -0.0068, 0);
    for (const z of [-1, 1]) {
      esfera(cabeza, 0.0025, negro, 0.0073, 0.0008, z * 0.0035);
      esfera(cabeza, 0.0011, fuego, 0.0093, 0.0008, z * 0.0035);
    }
    const capucha = poner(cabeza, new THREE.SphereGeometry(0.0118, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.62), capa, -0.0032, 0.001, 0);
    capucha.rotation.z = 0.75;
    cil(cabeza, 0.0094, 0.0088, 0.0034, 8, hierro, 0, 0.0058, 0);
    for (let i = 0; i < 6; i++) cono(cabeza, 0.0018, 0.008, 4, hierro, Math.cos(i * Math.PI / 3) * 0.0084, 0.0085, Math.sin(i * Math.PI / 3) * 0.0084);
    cuerpo.add(cabeza);
    g.add(cuerpo);
    // Capa rasgada: tiras de distinto largo que flamean, con una del color del jugador en el medio.
    const manto = new THREE.Group();
    manto.position.set(-0.012, 0.098, 0);
    [[-0.0095, 0.036], [-0.0032, 0.045], [0.0032, 0.04], [0.0095, 0.033]].forEach(([z, largo], i) => {
      caja(manto, 0.002, largo, 0.0064, i === 1 || i === 2 ? col : capa, 0, -largo, z);
      const p = cono(manto, 0.0044, 0.009, 4, i === 1 || i === 2 ? col : capa, 0, -largo - 0.009, z);
      p.rotation.x = Math.PI; p.scale.x = 0.3;
    });
    g.add(manto);
    return t => {
      cuello.rotation.z = Math.sin(t * 6) * 0.07;
      cuerpo.rotation.z = Math.sin(t * 6 + 1) * 0.035;
      cabeza.rotation.y = Math.sin(t * 1.3) * 0.3;
      manto.rotation.z = -0.42 + Math.sin(t * 5) * 0.1;
      cola.rotation.z = Math.sin(t * 4) * 0.2;
    };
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
