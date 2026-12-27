// Formas básicas y partes de edificios por civilización: casa, templo y monumento.
// Las piezas completas del tablero se arman en piezas.js.

import * as THREE from 'three';

// Los materiales sin opciones se comparten: hay cientos de piezas del mismo color.
const cacheMat = new Map();
const M = (color, o) => {
  if (o) return new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...o });
  if (!cacheMat.has(color)) cacheMat.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true }));
  return cacheMat.get(color);
};
export const esCompartido = m => !!m.color && cacheMat.size > 0 && [...cacheMat.values()].includes(m);

function poner(g, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
}
const caja = (g, w, h, d, mat, x = 0, y = 0, z = 0) => poner(g, new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);
const cil = (g, rt, rb, h, seg, mat, x = 0, y = 0, z = 0) => poner(g, new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y + h / 2, z);
const cono = (g, r, h, seg, mat, x = 0, y = 0, z = 0, rot = 0) => {
  const m = poner(g, new THREE.ConeGeometry(r, h, seg), mat, x, y + h / 2, z);
  m.rotation.y = rot;
  return m;
};
const piramide = (g, r, h, mat, x = 0, y = 0, z = 0) => cono(g, r, h, 4, mat, x, y, z, Math.PI / 4);
const cupula = (g, r, mat, x, y, z, sy = 1) => {
  const m = poner(g, new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat, x, y, z);
  m.scale.y = sy;
  return m;
};
function tejado(g, largo, ancho, alto, mat, x, y, z) {
  const geo = new THREE.CylinderGeometry(1, 1, largo, 3, 1, false, Math.PI / 2);
  geo.rotateZ(Math.PI / 2);
  geo.translate(0, 0.5, 0);
  geo.scale(1, alto / 1.5, ancho / 1.732);
  return poner(g, geo, mat, x, y, z);
}
function bandera(g, mat, x, y, z, alto = 0.22) {
  cil(g, 0.006, 0.006, alto, 5, M(0x5a4634), x, y, z);
  caja(g, 0.07, 0.045, 0.006, mat, x + 0.038, y + alto - 0.05, z);
}

const ORO = () => M(0xf2c84b, { metalness: 0.6, roughness: 0.35 });
const OSCURO = () => M(0x3a2c22);

const EDIFICIOS = {
  egipto: [
    (g, y, col) => {
      const arena = M(0xdcc08a);
      caja(g, 0.2, 0.11, 0.16, arena, 0, y, 0);
      caja(g, 0.1, 0.06, 0.1, M(0xcfae74), -0.04, y + 0.11, -0.02);
      caja(g, 0.04, 0.06, 0.01, OSCURO(), 0.04, y, 0.081);
      bandera(g, col, 0.07, y + 0.11, -0.04, 0.14);
    },
    (g, y, col) => {
      const arena = M(0xdcc08a);
      caja(g, 0.34, 0.04, 0.3, M(0xcfae74), 0, y, 0);
      caja(g, 0.18, 0.13, 0.16, arena, -0.06, y + 0.04, -0.03);
      caja(g, 0.1, 0.08, 0.1, arena, 0.1, y + 0.04, -0.07);
      cil(g, 0.012, 0.028, 0.32, 4, M(0xe9dcc0), 0.1, y + 0.04, 0.08);
      piramide(g, 0.02, 0.04, ORO(), 0.1, y + 0.36, 0.08);
      bandera(g, col, -0.1, y + 0.17, -0.06, 0.14);
    },
    (g, y, col) => {
      piramide(g, 0.33, 0.36, M(0xe0c488), 0, y, 0);
      piramide(g, 0.066, 0.072, ORO(), 0, y + 0.288, 0);
      caja(g, 0.07, 0.07, 0.03, OSCURO(), 0, y, 0.225);
      bandera(g, col, 0.26, y, 0.22, 0.2);
    },
  ],
  roma: [
    (g, y, col) => {
      caja(g, 0.2, 0.1, 0.15, M(0xefe3c8), 0, y, 0);
      tejado(g, 0.23, 0.18, 0.07, M(0xb5533a), 0, y + 0.1, 0);
      caja(g, 0.04, 0.06, 0.01, OSCURO(), 0, y, 0.076);
      bandera(g, col, 0.13, y, 0.05, 0.2);
    },
    (g, y, col) => {
      const marmol = M(0xf1ece0);
      caja(g, 0.36, 0.04, 0.28, marmol, 0, y, 0);
      caja(g, 0.22, 0.13, 0.14, M(0xe6dcc4), 0, y + 0.04, -0.03);
      for (const x of [-0.14, -0.047, 0.047, 0.14]) {
        cil(g, 0.014, 0.016, 0.13, 8, marmol, x, y + 0.04, 0.11);
        cil(g, 0.014, 0.016, 0.13, 8, marmol, x, y + 0.04, -0.11);
      }
      caja(g, 0.36, 0.02, 0.28, marmol, 0, y + 0.17, 0);
      tejado(g, 0.36, 0.28, 0.07, M(0xb5533a), 0, y + 0.19, 0);
      bandera(g, col, 0, y + 0.24, 0, 0.12);
    },
    (g, y, col) => {
      const s = new THREE.Group();
      s.scale.set(1.12, 1, 0.92);
      g.add(s);
      const muro = M(0xe9dfc6, { side: THREE.DoubleSide });
      poner(s, new THREE.CylinderGeometry(0.3, 0.31, 0.16, 28, 1, true), muro, 0, y + 0.08, 0);
      poner(s, new THREE.CylinderGeometry(0.3, 0.3, 0.07, 28, 1, true), M(0xf4eddc, { side: THREE.DoubleSide }), 0, y + 0.195, 0);
      poner(s, new THREE.CylinderGeometry(0.29, 0.15, 0.15, 28, 1, true), M(0xc9bda2, { side: THREE.DoubleSide }), 0, y + 0.085, 0);
      cil(s, 0.16, 0.16, 0.02, 24, M(0xd9c48f), 0, y, 0);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const m = caja(s, 0.04, 0.08, 0.02, OSCURO(), Math.sin(a) * 0.305, y + 0.02, Math.cos(a) * 0.305);
        m.rotation.y = a;
      }
      bandera(g, col, 0, y + 0.02, 0, 0.3);
    },
  ],
  china: [
    (g, y, col) => {
      caja(g, 0.18, 0.09, 0.14, M(0xb5372e), 0, y, 0);
      piramide(g, 0.19, 0.08, M(0x39424e), 0, y + 0.09, 0);
      caja(g, 0.035, 0.055, 0.01, OSCURO(), 0, y, 0.071);
      bandera(g, col, 0.12, y, 0.06, 0.2);
    },
    (g, y, col) => {
      const rojo = M(0xb5372e), teja = M(0x39424e);
      caja(g, 0.22, 0.08, 0.22, rojo, 0, y, 0);
      piramide(g, 0.22, 0.06, teja, 0, y + 0.08, 0);
      caja(g, 0.14, 0.07, 0.14, rojo, 0, y + 0.11, 0);
      piramide(g, 0.16, 0.07, teja, 0, y + 0.18, 0);
      cil(g, 0.008, 0.008, 0.06, 5, ORO(), 0, y + 0.24, 0);
      bandera(g, col, 0.16, y, 0.1, 0.2);
    },
    (g, y, col) => {
      const rojo = M(0xb5372e), teja = M(0x2f3a48);
      caja(g, 0.4, 0.05, 0.4, M(0xb9b3a6), 0, y, 0);
      let yy = y + 0.05;
      for (let i = 0; i < 5; i++) {
        const w = 0.27 - i * 0.04;
        caja(g, w, 0.07, w, rojo, 0, yy, 0);
        piramide(g, w * 0.95, 0.055, teja, 0, yy + 0.07, 0);
        yy += 0.1;
      }
      cil(g, 0.01, 0.012, 0.12, 6, ORO(), 0, yy + 0.01, 0);
      bandera(g, col, 0.17, y + 0.05, 0.17, 0.2);
    },
  ],
  maya: [
    (g, y, col) => {
      cil(g, 0.08, 0.085, 0.09, 10, M(0xc9a27a), 0, y, 0);
      cono(g, 0.12, 0.11, 10, M(0xb89545), 0, y + 0.09, 0);
      bandera(g, col, 0.12, y, 0.04, 0.2);
    },
    (g, y, col) => {
      const piedra = M(0xb8b09a);
      caja(g, 0.36, 0.05, 0.36, piedra, 0, y, 0);
      caja(g, 0.27, 0.05, 0.27, piedra, 0, y + 0.05, 0);
      caja(g, 0.18, 0.05, 0.18, piedra, 0, y + 0.1, 0);
      caja(g, 0.07, 0.15, 0.2, M(0xd8d0b8), 0, y, 0.1).rotation.x = 0;
      caja(g, 0.11, 0.07, 0.1, M(0xd8d0b8), 0, y + 0.15, 0);
      caja(g, 0.13, 0.025, 0.12, col, 0, y + 0.22, 0);
    },
    (g, y, col) => {
      const piedra = M(0xbdb59e), clara = M(0xddd6c0);
      let yy = y;
      for (let i = 0; i < 6; i++) {
        const w = 0.5 - i * 0.06;
        caja(g, w, 0.05, w, piedra, 0, yy, 0);
        caja(g, 0.09, 0.05, 0.04, clara, 0, yy, w / 2);
        yy += 0.05;
      }
      caja(g, 0.14, 0.09, 0.12, clara, 0, yy, 0);
      caja(g, 0.16, 0.025, 0.14, col, 0, yy + 0.09, 0);
      caja(g, 0.14, 0.07, 0.03, clara, 0, yy + 0.115, -0.03);
      caja(g, 0.04, 0.06, 0.01, OSCURO(), 0, yy, 0.061);
    },
  ],
  india: [
    (g, y, col) => {
      const blanco = M(0xf4efe6);
      caja(g, 0.17, 0.1, 0.17, blanco, 0, y, 0);
      cupula(g, 0.07, blanco, 0, y + 0.1, 0, 1.1);
      cil(g, 0.006, 0.006, 0.05, 5, ORO(), 0, y + 0.17, 0);
      caja(g, 0.04, 0.06, 0.01, OSCURO(), 0, y, 0.086);
      bandera(g, col, 0.12, y, 0.06, 0.2);
    },
    (g, y, col) => {
      const blanco = M(0xf4efe6);
      caja(g, 0.34, 0.04, 0.34, M(0xd9b8a0), 0, y, 0);
      caja(g, 0.19, 0.12, 0.19, blanco, 0, y + 0.04, 0);
      cupula(g, 0.085, blanco, 0, y + 0.16, 0, 1.25);
      cil(g, 0.006, 0.006, 0.05, 5, ORO(), 0, y + 0.26, 0);
      for (const [x, z] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) {
        cil(g, 0.015, 0.018, 0.16, 8, blanco, x, y + 0.04, z);
        cupula(g, 0.022, col, x, y + 0.2, z, 1.2);
      }
    },
    (g, y, col) => {
      const blanco = M(0xf7f3ea);
      caja(g, 0.5, 0.04, 0.5, M(0xe6dccb), 0, y, 0);
      caja(g, 0.26, 0.16, 0.26, blanco, 0, y + 0.04, 0);
      caja(g, 0.08, 0.11, 0.01, M(0x5b4a5e), 0, y + 0.04, 0.131);
      cil(g, 0.1, 0.1, 0.03, 16, blanco, 0, y + 0.2, 0);
      cupula(g, 0.115, blanco, 0, y + 0.23, 0, 1.35);
      cil(g, 0.007, 0.007, 0.08, 5, ORO(), 0, y + 0.38, 0);
      for (const [x, z] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) {
        cil(g, 0.016, 0.02, 0.3, 8, blanco, x, y + 0.04, z);
        cupula(g, 0.026, col, x, y + 0.34, z, 1.2);
      }
    },
  ],
};

export { M, poner, caja, cil, cono, cupula, tejado, piramide, bandera, ORO, OSCURO, EDIFICIOS };

