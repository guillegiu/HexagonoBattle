// Figuras en relieve de la cara del 1 y partículas de los dados temáticos.
// Cada figura se arma mirando a +z, con el arriba en +y y dentro de un círculo de radio 0.34; devuelve su mover(t, k).

import * as THREE from 'three';

const TAU = Math.PI * 2;
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });
const luz = (color, fuerza = 1.6) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: fuerza, roughness: 0.4 });
const oro = () => mat(0xf2c84b, { metalness: 0.65, roughness: 0.28 });
const pon = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
const esf = (g, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = pon(g, new THREE.SphereGeometry(r, 18, 14), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
const caja = (g, w, h, d, m, x, y, z) => pon(g, new THREE.BoxGeometry(w, h, d), m, x, y, z);
const cono = (g, r, h, m, x, y, z, rx = 0, rz = 0, seg = 10) => { const o = pon(g, new THREE.ConeGeometry(r, h, seg), m, x, y, z); o.rotation.set(rx, 0, rz); return o; };
const sub = (g, x = 0, y = 0, z = 0) => { const s = new THREE.Group(); s.position.set(x, y, z); g.add(s); return s; };
// Pétalo u hoja: una esfera aplastada que nace en el centro y se abre con el grupo.
function petalos(g, n, largo, ancho, m, giro = 0) {
  return Array.from({ length: n }, (_, i) => {
    const eje = sub(g);
    eje.rotation.z = (i / n) * TAU + giro;
    const p = sub(eje);
    esf(p, 0.5, m, 0, largo / 2, 0, ancho, largo, 0.05);
    return p;
  });
}

export const FIGURAS = {
  muertos(g) {
    const hueso = mat(0xf0e8d0, { emissive: 0x6a1cc8, emissiveIntensity: 0.15 }), negro = mat(0x0c0414, { roughness: 1 });
    const fuego = luz(0x8a30ff, 1), aro = luz(0x6a18e0, 0.8);
    const c = sub(g);
    esf(c, 0.23, hueso, 0, 0.07, 0.03, 1, 0.95, 0.62);
    for (const s of [-1, 1]) { esf(c, 0.075, hueso, s * 0.135, -0.055, 0.09, 1.1, 0.7, 0.8); esf(c, 0.074, negro, s * 0.088, 0.03, 0.142, 1, 0.95, 0.5); }
    cono(c, 0.034, 0.07, negro, 0, -0.06, 0.158, 0, 0, 3);
    caja(c, 0.19, 0.06, 0.1, hueso, 0, -0.115, 0.08);
    for (let i = -2; i <= 2; i++) caja(c, 0.028, 0.045, 0.02, hueso, i * 0.036, -0.155, 0.125);
    const boca = sub(c, 0, -0.17, 0.05);
    caja(boca, 0.17, 0.055, 0.09, hueso, 0, -0.045, 0.02);
    for (let i = -2; i <= 2; i++) caja(boca, 0.026, 0.035, 0.02, hueso, i * 0.034, -0.01, 0.065);
    caja(boca, 0.15, 0.05, 0.03, fuego, 0, 0, 0.005);
    const ojos = [-1, 1].map(s => esf(c, 0.034, fuego, s * 0.088, 0.03, 0.172));
    // Dos anillos rotos de energía que giran al revés uno del otro.
    const anillos = [0.29, 0.335].map((r, i) => { const a = sub(g, 0, 0, 0.05); for (let k = 0; k < 3; k++) pon(a, new THREE.TorusGeometry(r, 0.011, 6, 18, 1.35 - i * 0.4), aro).rotation.z = (k / 3) * TAU; return a; });
    return (t, k) => {
      const late = 0.5 + 0.5 * Math.sin(t * 4);
      hueso.emissiveIntensity = 0.06 + late * 0.08 + k * 0.1;
      fuego.emissiveIntensity = 0.7 + late * 0.5 + k * 0.5;
      aro.emissiveIntensity = 0.5 + late * 0.4 + k * 0.4;
      ojos.forEach(o => o.scale.setScalar(0.9 + late * 0.35 + k * 0.45));
      boca.position.y = -0.17 - k * (0.035 + Math.abs(Math.sin(t * 9)) * 0.03);
      c.position.z = k * 0.09; c.rotation.z = Math.sin(t * 22) * 0.05 * k;
      anillos.forEach((a, i) => { a.rotation.z = t * (i ? -1.3 : 1.7) * (1 + k * 0.2); a.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.03 + k * 0.12); a.position.z = 0.05 + k * 0.12 * (i + 1); });
    };
  },
  orcos(g) {
    const piel = mat(0x5f8a34), oscura = mat(0x3f6322), hueso = mat(0xf4ead0), hierro = mat(0x6a6460, { metalness: 0.7, roughness: 0.35 }), ojo = luz(0xff3a10, 2);
    const c = sub(g);
    esf(c, 0.21, piel, 0, 0.05, 0.03, 1.05, 0.95, 0.6);
    for (const s of [-1, 1]) {
      cono(c, 0.06, 0.18, piel, s * 0.27, 0.07, 0.04, 0, -s * 1.35);
      const ceja = caja(c, 0.12, 0.035, 0.05, oscura, s * 0.075, 0.1, 0.135); ceja.rotation.z = s * 0.38;
      esf(c, 0.03, ojo, s * 0.08, 0.052, 0.143, 1.2, 0.75, 0.6);
    }
    esf(c, 0.05, oscura, 0, -0.01, 0.15, 1.2, 0.8, 0.8);
    esf(c, 0.12, hierro, 0, 0.2, 0.05, 1.25, 0.45, 0.8); cono(c, 0.03, 0.12, hueso, 0, 0.29, 0.05);
    const m = sub(c, 0, -0.1, 0.05);
    esf(m, 0.16, piel, 0, -0.04, 0.01, 1.05, 0.55, 0.65); caja(m, 0.17, 0.035, 0.03, mat(0x2a0c08), 0, 0, 0.095);
    for (const s of [-1, 1]) cono(m, 0.028, 0.14, hueso, s * 0.085, 0.045, 0.115, 0, -s * 0.18);
    return (t, k) => { ojo.emissiveIntensity = 1.6 + Math.sin(t * 5) * 0.7 + k * 3; m.position.y = -0.1 - k * (0.03 + Math.abs(Math.sin(t * 7)) * 0.045); c.position.z = k * 0.1; c.rotation.z = Math.sin(t * 7) * 0.12 * k; };
  },
  elfos(g) {
    const gema = mat(0x3affa0, { emissive: 0x1adf80, emissiveIntensity: 0.8, roughness: 0.08, flatShading: true });
    const fuera = petalos(sub(g, 0, 0, 0.02), 8, 0.31, 0.12, oro()), dentro = petalos(sub(g, 0, 0, 0.05), 8, 0.22, 0.1, mat(0x4fb07a), Math.PI / 8);
    const e = pon(g, new THREE.OctahedronGeometry(0.105), gema, 0, 0, 0.12);
    return (t, k) => {
      const late = 0.5 + 0.5 * Math.sin(t * 2.4);
      gema.emissiveIntensity = 0.15 + late * 0.25 + k * 0.3;
      e.rotation.set(t * 0.7, t * 1.1, 0); e.position.z = 0.12 + late * 0.02 + k * 0.17; e.scale.setScalar(1 + k * 0.3);
      fuera.forEach(p => { p.rotation.x = 0.12 + late * 0.08 + k * 0.35; }); dentro.forEach(p => { p.rotation.x = 0.35 + late * 0.12 + k * 0.45; });
    };
  },
  egipto(g) {
    const azul = mat(0x1c4fc8, { metalness: 0.3, roughness: 0.2 }), o = oro(), sol = luz(0xff8a1a, 1.2);
    const c = sub(g, 0, -0.05, 0);
    esf(c, 0.12, azul, 0, 0, 0.04, 0.95, 1.25, 0.75); esf(c, 0.075, o, 0, 0.15, 0.05, 1.2, 0.7, 0.8); caja(c, 0.012, 0.26, 0.02, o, 0, -0.01, 0.125);
    for (const s of [-1, 1]) for (const [y, a] of [[0.1, 0.7], [0, 0], [-0.1, -0.7]]) { const p = caja(c, 0.11, 0.018, 0.02, o, s * 0.145, y, 0.03); p.rotation.z = s * a; }
    const alas = [-1, 1].map(s => { const a = sub(c, s * 0.07, 0.06, 0.05); [0x2ab8c8, 0x1c4fc8, 0xf2c84b].forEach((col, i) => { const p = esf(a, 0.5, mat(col, { roughness: 0.3 }), s * (0.12 - i * 0.012), i * 0.045 - 0.05, i * 0.008, 0.25 - i * 0.03, 0.055, 0.03); p.rotation.z = s * (0.2 + i * 0.2); }); return { a, s }; });
    const d = esf(g, 0.07, sol, 0, 0.21, 0.07, 1, 1, 0.8);
    return (t, k) => { for (const { a, s } of alas) { a.rotation.y = -s * (0.15 + 0.25 * Math.abs(Math.sin(t * (1.6 + k * 0.4))) + k * 0.4 * Math.abs(Math.sin(t * 12))); a.rotation.z = s * k * 0.35; } sol.emissiveIntensity = 0.6 + Math.sin(t * 3) * 0.2 + k * 0.5; d.position.z = 0.07 + k * 0.18; d.scale.setScalar(1 + k * 0.45); c.position.z = k * 0.06; };
  },
  roma(g) {
    const o = oro(), rojo = mat(0xc8202c), c = sub(g, 0, -0.03, 0);
    esf(c, 0.19, o, 0, 0.03, 0.03, 0.95, 1, 0.65);
    caja(c, 0.24, 0.045, 0.04, mat(0xb88a22, { metalness: 0.6, roughness: 0.3 }), 0, 0.055, 0.14); caja(c, 0.2, 0.05, 0.03, mat(0x1a0c0c), 0, 0, 0.145); caja(c, 0.03, 0.12, 0.05, o, 0, -0.02, 0.15);
    for (const s of [-1, 1]) { const p = caja(c, 0.075, 0.17, 0.05, o, s * 0.1, -0.105, 0.115); p.rotation.z = s * 0.14; }
    const plumas = Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 2.5, e = sub(c, 0, 0.04, 0.06); e.rotation.z = -a; caja(e, 0.045, 0.12, 0.055, rojo, 0, 0.235, 0); return { e, a, i }; });
    return (t, k) => { for (const { e, a, i } of plumas) { e.rotation.z = -a + Math.sin(t * 3 + i * 0.6) * (0.03 + k * 0.05); e.scale.y = 1 + Math.sin(t * 4 + i * 0.9) * 0.05 + k * 0.18; } c.position.z = k * 0.13; c.rotation.y = Math.sin(t * 3) * 0.35 * k; };
  },
  china(g) {
    const rojo = mat(0xd8281c, { roughness: 0.3 }), o = oro(), ojo = luz(0xffe04a, 1.8), fuego = luz(0xff7a1a, 2.2), c = sub(g, 0, 0.02, 0);
    for (let i = 0; i < 11; i++) { const a = 0.35 + (i / 10) * (Math.PI - 0.7); cono(c, 0.05, 0.14, i % 2 ? o : rojo, Math.cos(a) * 0.23, 0.04 + Math.sin(a) * 0.2, 0.02, 0, a - Math.PI / 2, 6); }
    esf(c, 0.17, rojo, 0, 0.04, 0.05, 1.05, 0.95, 0.65);
    for (const s of [-1, 1]) {
      cono(c, 0.026, 0.2, o, s * 0.12, 0.22, 0.09, 0, -s * 0.45); cono(c, 0.018, 0.1, o, s * 0.18, 0.23, 0.09, 0, -s * 1.1);
      esf(c, 0.042, ojo, s * 0.085, 0.075, 0.13, 1, 0.8, 0.7); caja(c, 0.1, 0.025, 0.04, o, s * 0.085, 0.12, 0.13).rotation.z = s * 0.35;
    }
    esf(c, 0.095, rojo, 0, -0.06, 0.13, 1.15, 0.75, 0.8); for (const s of [-1, 1]) esf(c, 0.022, o, s * 0.045, -0.035, 0.2);
    const bigotes = [-1, 1].map(s => { const b = sub(c, s * 0.08, -0.06, 0.15); const p = pon(b, new THREE.TorusGeometry(0.1, 0.009, 6, 14, Math.PI * 0.9), o, s * 0.1, 0, 0); p.rotation.z = Math.PI; return { b, s }; });
    const q = sub(c, 0, -0.12, 0.09); esf(q, 0.08, rojo, 0, -0.02, 0, 1.1, 0.5, 0.8); const llama = cono(q, 0.05, 0.16, fuego, 0, 0, 0.06, Math.PI / 2);
    return (t, k) => { for (const { b, s } of bigotes) b.rotation.z = s * Math.sin(t * 2.6) * 0.25; ojo.emissiveIntensity = 1.4 + Math.sin(t * 4) * 0.5 + k * 2.5; q.position.y = -0.12 - k * 0.055; llama.scale.set(0.3 + k, 0.2 + k * (1.6 + Math.sin(t * 25) * 0.5), 0.3 + k); llama.position.z = 0.02 + k * 0.13; c.position.z = k * 0.08; c.rotation.z = Math.sin(t * 2) * 0.06; };
  },
  maya(g) {
    const pasos = [0.44, 0.34, 0.24, 0.14].map((l, i) => caja(g, l, l, 0.05, mat(i % 2 ? 0x2fc8b4 : 0x178a80, { roughness: 0.35 }), 0, 0, 0.02 + i * 0.045));
    const o = oro(), brasa = luz(0xffb02a, 1.6);
    for (let i = 0; i < 4; i++) { const e = sub(g); e.rotation.z = (i / 4) * TAU; caja(e, 0.055, 0.17, 0.02, o, 0, 0.145, 0.075).rotation.x = 0.75; }
    const s = pon(g, new THREE.OctahedronGeometry(0.06), brasa, 0, 0, 0.22), rayos = sub(g, 0, 0, 0.03);
    for (let i = 0; i < 12; i++) { const e = sub(rayos); e.rotation.z = (i / 12) * TAU; cono(e, 0.025, 0.07, o, 0, 0.32, 0, 0, 0, 4); }
    return (t, k) => { pasos.forEach((p, i) => { p.position.z = 0.02 + i * 0.045 * (1 + k * 0.9); p.rotation.z = Math.sin(t * 1.4 - i * 0.7) * 0.05 + k * Math.sin(t * 5 - i) * 0.2; }); rayos.rotation.z = t * 0.5; brasa.emissiveIntensity = 0.7 + Math.sin(t * 4) * 0.3 + k * 0.6; s.position.z = 0.22 + k * 0.2; s.rotation.set(t, t * 1.4, 0); s.scale.setScalar(1 + k * 0.5); };
  },
  india(g) {
    const capas = [petalos(sub(g, 0, 0, 0.02), 10, 0.33, 0.13, mat(0xff8ad0)), petalos(sub(g, 0, 0, 0.05), 8, 0.26, 0.12, mat(0xffb8e4), 0.3), petalos(sub(g, 0, 0, 0.08), 6, 0.18, 0.1, mat(0xffe6f6), 0.1)];
    const centro = luz(0xffc83a, 0.8), c = esf(g, 0.06, centro, 0, 0, 0.1);
    return (t, k) => { const abre = 0.5 + 0.5 * Math.sin(t * 1.5); capas.forEach((ps, i) => ps.forEach(p => { p.rotation.x = 0.15 + i * 0.28 + (1 - abre) * 0.4 * (1 - k); })); centro.emissiveIntensity = 0.3 + abre * 0.3 + k * 0.4; c.position.z = 0.1 + k * 0.12; c.scale.setScalar(1 + k * 0.5); g.children[0].rotation.z = t * 0.25 + k * 0.4; };
  },
  halloween(g) {
    const vela = luz(0xffc02a, 2), c = sub(g, 0, -0.02, 0);
    for (let i = -2; i <= 2; i++) esf(c, 0.15, mat(i % 2 ? 0xd9661a : 0xf08022), i * 0.075, 0, 0.05 - Math.abs(i) * 0.012, 0.62, 1.25 - Math.abs(i) * 0.08, 0.75);
    cono(c, 0.04, 0.12, mat(0x4f6a2a), 0.01, 0.22, 0.05, 0, -0.25, 6);
    const cara = sub(c, 0, 0, 0.165);
    for (const s of [-1, 1]) cono(cara, 0.055, 0.075, vela, s * 0.085, 0.045, -0.005, 0, 0, 3).scale.z = 0.4;
    cono(cara, 0.024, 0.035, vela, 0, 0, 0.005, 0, 0, 3).scale.z = 0.4;
    for (let i = -3; i <= 3; i++) caja(cara, 0.034, 0.03 + (i % 2 ? 0.018 : 0), 0.02, vela, i * 0.032, -0.085 + Math.abs(i) * 0.011, -Math.abs(i) * 0.007);
    return (t, k) => { vela.emissiveIntensity = 1.5 + Math.sin(t * 11) * 0.3 + Math.sin(t * 17.3) * 0.35 + k * 3; c.position.z = k * 0.1; c.rotation.z = Math.sin(t * 2.4) * 0.08 + Math.sin(t * 13) * 0.1 * k; c.scale.setScalar(1 + k * 0.12); };
  },
  cerezo(g) {
    const f = sub(g, 0, 0, 0.03), ps = petalos(f, 5, 0.31, 0.25, mat(0xf890b8)), ps2 = petalos(sub(f, 0, 0, 0.03), 5, 0.2, 0.15, mat(0xffd0e0), Math.PI / 5);
    const am = luz(0xffd84a, 0.7), est = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU; return esf(f, 0.017, am, Math.cos(a) * 0.065, Math.sin(a) * 0.065, 0.1); });
    esf(f, 0.04, mat(0xe84a86), 0, 0, 0.06);
    return (t, k) => { f.rotation.z = t * 0.6 + k * Math.sin(t * 2) * 0.3; f.position.z = 0.03 + k * 0.12; const s = 0.5 + 0.5 * Math.sin(t * 2); ps.forEach(p => { p.rotation.x = 0.12 + s * 0.14 + k * 0.25; }); ps2.forEach(p => { p.rotation.x = 0.4 + s * 0.15; }); est.forEach((e, i) => { e.position.z = 0.1 + Math.sin(t * 4 + i) * 0.012 + k * 0.05; }); am.emissiveIntensity = 0.6 + k * 2; };
  },
  lava(g) {
    const roca = mat(0x3a2a28, { flatShading: true, roughness: 0.95 }), l = luz(0xff5208, 1);
    const v = pon(g, new THREE.CylinderGeometry(0.13, 0.31, 0.17, 9, 1, true).rotateX(Math.PI / 2), roca, 0, 0, 0.07); v.material.side = THREE.DoubleSide;
    const charco = pon(g, new THREE.CircleGeometry(0.14, 18), l, 0, 0, 0.13);
    for (let i = 0; i < 5; i++) { const e = sub(g); e.rotation.z = (i / 5) * TAU + 0.3; caja(e, 0.035, 0.2, 0.02, l, 0, 0.215, 0.075).rotation.x = -0.76; }
    const gotas = Array.from({ length: 7 }, (_, i) => ({ m: esf(g, 0.028, l, 0, 0, 0.1), a: i * 2.4, f: i / 7 }));
    return (t, k) => { l.emissiveIntensity = 0.8 + Math.sin(t * 3.4) * 0.3 + k * 0.4; charco.position.z = 0.13 + Math.sin(t * 3) * 0.015; for (const { m, a, f } of gotas) { const u = (t * (0.7 + k * 0.05) + f) % 1, al = 0.3 + k * 0.6; m.position.set(Math.cos(a) * u * al * 0.7, Math.sin(a) * u * al * 0.7, 0.13 + al * 2.4 * u * (1 - u)); m.scale.setScalar(Math.sin(u * Math.PI) * (1 + k * 0.6) + 0.001); } };
  },
  hielo(g) {
    const m = mat(0xc0ecff, { roughness: 0.05, transparent: true, opacity: 0.9, emissive: 0x4ab8ff, emissiveIntensity: 0.4, flatShading: true });
    const cs = Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, r = i ? 0.09 + (i % 3) * 0.065 : 0, e = sub(g, Math.cos(a) * r, Math.sin(a) * r, 0); const p = cono(e, i ? 0.05 : 0.075, 1, m, 0, 0, 0.5, Math.PI / 2, 0, 6); e.rotation.set(-Math.sin(a) * r * 2.6, Math.cos(a) * r * 2.6, 0); return { e, h: i ? 0.13 + (i % 4) * 0.035 : 0.27, i, p }; });
    return (t, k) => { m.emissiveIntensity = 0.35 + Math.sin(t * 2.2) * 0.25 + k * 1.3; for (const { e, h, i } of cs) e.scale.z = h * (1 + Math.sin(t * 1.8 + i) * 0.12 + k * 0.9); };
  },
};

// ---------- Partículas

function geoDe(forma) {
  if (forma === 'alma') return new THREE.SphereGeometry(0.5, 8, 6).scale(0.5, 1.5, 0.5);
  if (forma === 'cuadro') return new THREE.BoxGeometry(1, 1, 0.25);
  if (forma === 'copo') return new THREE.OctahedronGeometry(0.5, 0);
  if (forma === 'chispa' || forma === 'grano') return new THREE.TetrahedronGeometry(0.6, 0);
  const s = new THREE.Shape();
  if (forma === 'murcielago') {
    s.moveTo(0, 0.12); s.lineTo(0.12, 0.28); s.lineTo(0.16, 0.12); s.lineTo(0.95, 0.34); s.lineTo(0.75, -0.12); s.lineTo(0.48, 0.02); s.lineTo(0.26, -0.18); s.lineTo(0, -0.3);
    s.lineTo(-0.26, -0.18); s.lineTo(-0.48, 0.02); s.lineTo(-0.75, -0.12); s.lineTo(-0.95, 0.34); s.lineTo(-0.16, 0.12); s.lineTo(-0.12, 0.28);
  } else { s.moveTo(0, -0.6); s.quadraticCurveTo(forma === 'petalo' ? 0.7 : 0.45, 0, 0, 0.6); s.quadraticCurveTo(forma === 'petalo' ? -0.7 : -0.45, 0, 0, -0.6); }
  return new THREE.ShapeGeometry(s, 5);
}
const matDe = (color, opacity = 0.9) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });

// Partículas que acompañan al dado. modo: 'sube', 'cae', 'orbita' o 'espiral'. Con k se agitan y se abren.
export function crearAura({ forma, modo, n, tam, colores }) {
  const grupo = new THREE.Group(), geo = geoDe(forma), ms = colores.map(c => matDe(c));
  const ps = Array.from({ length: n }, (_, i) => {
    const m = new THREE.Mesh(geo, ms[i % ms.length]);
    grupo.add(m);
    return { m, a: i * 2.399, f: (i * 0.618) % 1, r: 0.82 + ((i * 7) % 5) * 0.07, v: 0.8 + ((i * 3) % 4) * 0.13 };
  });
  return { grupo, mover(t, k) {
    for (const p of ps) {
      const u = (t * 0.32 * p.v + p.f) % 1;
      let a = p.a, r = p.r + k * 0.22, y = 0, s = Math.min(1, u * 6, (1 - u) * 6);
      if (modo === 'orbita') { a += t * p.v; y = Math.sin(t * 1.3 * p.v + p.a) * 0.55; s = 1; }
      else if (modo === 'espiral') { a += u * 5; y = u * 1.9 - 0.75; r *= 1 - u * 0.45; }
      else if (modo === 'sube') { a += Math.sin(t + p.a) * 0.3; y = u * 1.7 - 0.6; }
      else { a += Math.sin(t * 0.8 + p.a) * 0.4; y = 0.95 - u * 1.6; }
      p.m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      if (forma === 'murcielago') { p.m.rotation.set(-0.9, 0, Math.sin(t * 2 + p.a) * 0.4); p.m.scale.set(tam * (0.55 + 0.45 * Math.abs(Math.sin(t * 13 + p.a))), tam, tam); }
      else { if (forma === 'alma') p.m.rotation.set(0, 0, Math.sin(t * 3 + p.a) * 0.5); else p.m.rotation.set(t * 2 * p.v + p.a, t * 1.5 + p.a, p.a); p.m.scale.setScalar(Math.max(0.001, s) * tam * (1 + k * 0.5)); }
    }
  } };
}

// Estela en el mundo: lo que el dado va dejando al rodar, los estallidos y la onda al frenar.
export class Estela {
  constructor(escena, n = 150) {
    this.ps = Array.from({ length: n }, () => {
      const m = new THREE.Mesh(new THREE.BufferGeometry(), matDe(0xffffff));
      m.visible = false;
      escena.add(m);
      return { m, vida: 0, v: new THREE.Vector3() };
    });
    this.ondas = Array.from({ length: 4 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), matDe(0xffffff, 0));
      m.visible = false;
      escena.add(m);
      return { m, t: 9, tam: 1 };
    });
    // Resplandor en el piso, debajo del dado que sacó el 1.
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false }));
    this.halo.visible = false;
    escena.add(this.halo);
    this.sig = 0; this.sigOnda = 0; this.geos = {}; this.fx = null;
  }
  preparar(fx) {
    this.apagar();
    this.fx = fx;
    if (!fx) return;
    const geo = this.geos[fx.forma] || (this.geos[fx.forma] = geoDe(fx.forma));
    this.ps.forEach((p, i) => { p.m.geometry = geo; p.m.material.color.set(fx.colores[i % fx.colores.length]); });
    this.ondas.forEach((o, i) => o.m.material.color.set(fx.colores[i % 2]));
  }
  soltar(pos, n, fuerza) {
    for (let i = 0; i < n; i++) {
      const p = this.ps[this.sig++ % this.ps.length], a = Math.random() * TAU, f = fuerza * (0.4 + Math.random() * 0.8);
      p.m.position.set(pos.x + Math.cos(a) * 0.45, pos.y + (Math.random() - 0.5) * 0.6, pos.z + Math.sin(a) * 0.45);
      p.v.set(Math.cos(a) * f, 0.4 + Math.random() * fuerza, Math.sin(a) * f);
      p.dura = p.vida = 0.7 + Math.random() * 0.7;
      p.m.visible = true;
    }
  }
  anillo(pos, grande) {
    for (let i = 0; i < (grande ? 2 : 1); i++) {
      const o = this.ondas[this.sigOnda++ % this.ondas.length];
      o.m.position.set(pos.x, 0.01, pos.z); o.t = -i * 0.18; o.tam = grande ? 3 : 1.7;
    }
  }
  resplandor(pos, k, t) {
    this.halo.visible = k > 0;
    this.halo.position.set(pos.x, 0.005, pos.z);
    this.halo.scale.setScalar(3.4 * k * (1 + Math.sin(t * 7) * 0.07));
    this.halo.material.color.set(this.fx.colores[0]);
    this.halo.material.opacity = 0.85 * k;
  }
  mover(dt) {
    if (!this.fx) return;
    // Lo liviano flota; las chispas y los granos caen.
    const peso = { chispa: 2.4, grano: 3, cuadro: 2.8, alma: -1.1, murcielago: -0.8 }[this.fx.forma] ?? 0.7;
    for (const p of this.ps) {
      if (p.vida <= 0) continue;
      p.vida -= dt;
      p.v.y -= peso * dt; p.v.multiplyScalar(1 - 1.6 * dt);
      p.m.position.addScaledVector(p.v, dt);
      if (p.m.position.y < 0.03) p.m.position.y = 0.03;
      if (this.fx.forma === 'murcielago') p.m.rotation.set(-1.2, 0, p.v.x * 0.3); else { p.m.rotation.x += dt * 5; p.m.rotation.y += dt * 4; }
      const k = Math.max(0, p.vida / p.dura);
      p.m.scale.setScalar(this.fx.tam * 1.7 * Math.min(1, k * 2) + 0.0001);
      p.m.visible = p.vida > 0;
    }
    for (const o of this.ondas) {
      o.t += dt;
      const k = o.t / 0.8;
      o.m.visible = k > 0 && k < 1;
      if (o.m.visible) { o.m.scale.setScalar(0.5 + o.tam * (1 - (1 - k) ** 3)); o.m.material.opacity = 0.75 * (1 - k); }
    }
  }
  apagar() { this.halo.visible = false; for (const p of this.ps) { p.vida = 0; p.m.visible = false; } for (const o of this.ondas) { o.t = 9; o.m.visible = false; } }
}
