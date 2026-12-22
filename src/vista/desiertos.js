// Variantes del desierto. El desierto no lleva ficha de número, así que pueden usar el centro de la casilla.
// Las suma futuros.js al resto de las casillas temáticas.

import * as THREE from 'three';
import { M, poner, caja, cil, cono, cupula, tejado } from './modelos.js';

const TAU = Math.PI * 2;
const luz = (color, fuerza = 1) => M(color, { emissive: color, emissiveIntensity: fuerza, roughness: 0.5 });
const vidrio = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
const bola = (g, r, m, x, y, z, d = 1) => poner(g, new THREE.IcosahedronGeometry(r, d), m, x, y, z);
const grupo = (g, x = 0, y = 0, z = 0, giro = 0) => { const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.y = giro; g.add(s); return s; };
// Los perfiles que miran hacia arriba (cráteres, embudos) van de afuera hacia el centro.
const torno = (g, pts, m, n = 24) => poner(g, new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), m, 0, 0, 0);
const aro = (g, r1, r2, m, y = 0) => { const a = poner(g, new THREE.RingGeometry(r1, r2, 40).rotateX(-Math.PI / 2), m, 0, y, 0); a.castShadow = false; return a; };
function palo(g, a, b, r1, r2, m) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const o = poner(g, new THREE.CylinderGeometry(r2, r1, va.distanceTo(vb), 6), m, ...va.clone().add(vb).multiplyScalar(0.5).toArray());
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
  return o;
}
function palmera(g, x, z, h, giro) {
  const p = grupo(g, x, 0, z, giro), t = M(0x9a7146), v = [M(0x4f9a3a), M(0x3f8432)];
  let a = [0, 0, 0];
  for (let i = 1; i <= 4; i++) { const u = i / 4, b = [u * u * h * 0.3, u * h, 0]; palo(p, a, b, 0.02 - i * 0.002, 0.018 - i * 0.002, t); a = b; }
  const c = grupo(p, ...a);
  for (let i = 0; i < 7; i++) { const k = i * 0.898, x1 = Math.cos(k), z1 = Math.sin(k); palo(c, [0, 0, 0], [x1 * 0.08, 0.03, z1 * 0.08], 0.006, 0.014, v[i % 2]); palo(c, [x1 * 0.08, 0.03, z1 * 0.08], [x1 * 0.155, -0.035, z1 * 0.155], 0.014, 0.001, v[i % 2]); }
  for (let i = 0; i < 3; i++) bola(c, 0.013, M(0x6b4426), Math.cos(i * 2.1) * 0.018, -0.012, Math.sin(i * 2.1) * 0.018, 0);
  return c;
}

function agujeroNegro(g, rnd) {
  // El suelo cae en espiral hacia el centro.
  [0x3a2d58, 0x2c2148, 0x1e1636, 0x120c24, 0x07040f].forEach((c, i) => cil(g, 0.76 - i * 0.14, 0.78 - i * 0.14, 0.008 + i * 0.004, 32, M(c), 0, 0, 0));
  const espiral = grupo(g, 0, 0.03, 0), hilos = [luz(0xb06aff, 0.9), luz(0xff8a3a, 0.9)];
  for (let b = 0; b < 6; b++) for (let i = 0; i < 9; i++) {
    const u = i / 9, w = (i + 1) / 9, p = q => { const a = b * (TAU / 6) + q * 2.6, r = 0.74 - q * 0.62; return [Math.cos(a) * r, 0, Math.sin(a) * r]; };
    palo(espiral, p(u), p(w), 0.004 + u * 0.007, 0.005 + u * 0.007, hilos[b % 2]);
  }
  const h = grupo(g, 0, 0.36, 0);
  bola(h, 0.17, new THREE.MeshBasicMaterial({ color: 0x000000 }), 0, 0, 0, 3);
  // Luz que se curva por encima y disco de materia que gira.
  const halo = grupo(h);
  halo.rotation.x = -0.75;
  for (const [r, t, c] of [[0.185, 0.009, 0xfff2c8], [0.203, 0.007, 0xffa040]]) poner(halo, new THREE.TorusGeometry(r, t, 8, 44), new THREE.MeshBasicMaterial({ color: c })).castShadow = false;
  const plano = grupo(h);
  plano.rotation.set(0.24, 0, 0.16);
  [[0.21, 0.27, 0xfff0c0, 0.95], [0.27, 0.35, 0xffae48, 0.8], [0.35, 0.43, 0xe8562a, 0.55], [0.43, 0.5, 0x8a3ae0, 0.35]].forEach(([a, b, c, o]) => aro(plano, a, b, vidrio(c, o)));
  const vueltas = [0, 1, 2].map(k => {
    const q = grupo(plano), m = luz([0xfff2c0, 0xffa040, 0xc07aff][k], 1);
    for (let i = 0; i < 16; i++) { const a = rnd() * TAU, r = 0.23 + k * 0.09 + rnd() * 0.08; bola(q, 0.005 + rnd() * 0.006, m, Math.cos(a) * r, (rnd() - 0.5) * 0.02, Math.sin(a) * r, 0); }
    return q;
  });
  // Pedazos de desierto que se despegan del borde y rocas que se traga.
  const trozos = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * TAU + 0.2, t = grupo(g, Math.cos(a) * 0.7, 0.07, Math.sin(a) * 0.7, rnd() * 3), s = 0.05 + rnd() * 0.035;
    cil(t, s, s * 0.8, 0.02, 6, M(0xe3cf95), 0, 0, 0);
    const p = cono(t, s * 0.8, 0.06, 6, M(0x9a7a50), 0, -0.06, 0); p.rotation.x = Math.PI;
    if (i % 3 === 0) { cil(t, 0.012, 0.013, 0.07, 6, M(0x4f8a4a), 0, 0.02, 0); caja(t, 0.028, 0.009, 0.009, M(0x4f8a4a), 0.012, 0.05, 0); }
    return { t, f: rnd() * 6 };
  });
  const rocas = Array.from({ length: 11 }, (_, i) => ({ m: bola(g, 0.017 + rnd() * 0.017, M([0x8d7a9a, 0xb09468, 0x6a5a80][i % 3]), 0, 0, 0, 0), u: i / 11, a: rnd() * TAU }));
  g.userData.animar = t => {
    espiral.rotation.y = t * 0.5;
    vueltas.forEach((q, i) => { q.rotation.y = -t * (2.6 - i * 0.7); });
    h.position.y = 0.36 + Math.sin(t * 1.1) * 0.02;
    halo.scale.setScalar(1 + Math.sin(t * 3) * 0.025);
    for (const { t: o, f } of trozos) { o.position.y = 0.09 + Math.sin(t * 0.9 + f) * 0.03; o.rotation.z = Math.sin(t * 0.7 + f) * 0.14; }
    for (const r of rocas) {
      const u = (t * 0.09 + r.u) % 1, a = r.a - u * u * 13, d = 0.72 * (1 - u) + 0.12;
      r.m.position.set(Math.cos(a) * d, 0.08 + u * u * 0.28, Math.sin(a) * d);
      r.m.rotation.set(t * 2 + r.a, t * 1.6, 0);
      r.m.scale.setScalar(Math.max(0.001, Math.min(1, u * 8, (1 - u) * 4)));
    }
  };
}

function arenasMovedizas(g, rnd) {
  const arena = M(0xd6b973), oscura = M(0xb8975a), mad = M(0x7a5434);
  // Embudo de arena, con surcos que giran hacia el centro.
  torno(g, [[0.0005, 0.004], [0.1, 0.008], [0.26, 0.028], [0.44, 0.062], [0.56, 0.09], [0.63, 0.088], [0.72, 0.03], [0.76, 0]].reverse(), arena, 30);
  const surcos = grupo(g);
  const alto = r => 0.008 + Math.pow(Math.max(0, r - 0.08) / 0.48, 1.35) * 0.082;
  for (let b = 0; b < 7; b++) for (let i = 0; i < 8; i++) {
    const p = q => { const a = b * (TAU / 7) + q * 2.3, r = 0.54 - q * 0.47; return [Math.cos(a) * r, alto(r) + 0.001, Math.sin(a) * r]; };
    palo(surcos, p(i / 8), p((i + 1) / 8), 0.007, 0.007, oscura);
  }
  // Lo que se va hundiendo: carreta, cofre, calavera y la mano de alguien con su sombrero al lado.
  const cosas = [];
  const hundir = (x, z, giro, y, armar, vira = 0.1) => { const q = grupo(g, x, y, z, giro); armar(q); cosas.push({ q, x, z, y, f: rnd() * 6, vira }); };
  hundir(-0.24, -0.17, 0.6, 0.05, q => {
    q.rotation.z = 0.5;
    caja(q, 0.2, 0.012, 0.11, mad, 0, 0, 0); for (const z of [-0.055, 0.055]) caja(q, 0.2, 0.045, 0.01, mad, 0, 0.01, z);
    for (const z of [-0.07, 0.07]) { const r = poner(q, new THREE.TorusGeometry(0.045, 0.007, 5, 14), M(0x4a3020), 0.05, 0.01, z); for (let i = 0; i < 3; i++) { const p = caja(q, 0.085, 0.005, 0.005, M(0x4a3020), 0.05, 0.0075, z); p.rotation.z = i * 1.047; } r.castShadow = true; }
    for (let i = 0; i < 4; i++) poner(q, new THREE.TorusGeometry(0.056, 0.004, 4, 10, Math.PI).rotateY(Math.PI / 2), M(0xefe6d0), -0.08 + i * 0.05, 0.05, 0);
  });
  hundir(0.27, -0.13, -0.5, 0.04, q => {
    q.rotation.x = -0.35; caja(q, 0.11, 0.055, 0.075, M(0x8a5a2e), 0, 0, 0); caja(q, 0.114, 0.008, 0.079, M(0xe0b040, { metalness: 0.5, roughness: 0.4 }), 0, 0.045, 0);
    const t = grupo(q, 0, 0.055, -0.037); t.rotation.x = -0.9; caja(t, 0.11, 0.025, 0.075, M(0x7a4a24), 0, 0, 0.037); for (let i = 0; i < 9; i++) bola(q, 0.012, luz(0xffd040, 0.25), (rnd() - 0.5) * 0.08, 0.06, (rnd() - 0.5) * 0.05, 0);
  });
  hundir(0.08, 0.3, 0.2, 0.045, q => {
    const h = M(0xefe6cf); q.rotation.x = -0.25; bola(q, 0.055, h, 0, 0.035, 0, 1); caja(q, 0.055, 0.035, 0.05, h, 0, -0.01, 0.018); for (const x of [-0.02, 0.02]) bola(q, 0.014, M(0x241a12), x, 0.036, 0.045, 0);
    for (const x of [-1, 1]) { palo(q, [x * 0.045, 0.055, 0], [x * 0.105, 0.085, 0], 0.012, 0.009, h); palo(q, [x * 0.105, 0.085, 0], [x * 0.115, 0.125, 0.01], 0.009, 0.001, h); }
  });
  const mano = grupo(g, 0.01, 0.01, 0.01, 0.4), piel = M(0xd9a679);
  palo(mano, [0, -0.02, 0], [0, 0.095, 0], 0.017, 0.013, piel); cil(mano, 0.021, 0.02, 0.035, 8, M(0x3f6a9a), 0, 0, 0); bola(mano, 0.02, piel, 0, 0.108, 0, 1); for (let i = 0; i < 4; i++) palo(mano, [-0.012 + i * 0.008, 0.115, 0], [-0.02 + i * 0.0135, 0.15, 0], 0.0045, 0.0035, piel); palo(mano, [0.014, 0.104, 0], [0.036, 0.122, 0], 0.005, 0.0035, piel);
  hundir(-0.12, 0.13, 0.3, 0.025, q => { cil(q, 0.056, 0.056, 0.006, 14, M(0xa8763e), 0, 0, 0); cil(q, 0.026, 0.032, 0.034, 12, M(0xa8763e), 0, 0.004, 0); cil(q, 0.033, 0.033, 0.008, 12, M(0x3a2416), 0, 0.006, 0); }, 0.2);
  // Cartel de peligro, soga y cactus en el borde firme.
  const c = grupo(g, -0.52, 0.06, 0.33, 0.45); caja(c, 0.016, 0.17, 0.016, mad, 0, 0, 0); const tb = caja(c, 0.15, 0.08, 0.012, M(0xb98a52), 0, 0.12, 0.012); tb.rotation.z = 0.08; bola(c, 0.018, M(0x2a1a10), 0, 0.17, 0.02, 1); for (const s of [-1, 1]) palo(c, [-0.035, 0.16 - s * 0.018, 0.021], [0.035, 0.16 + s * 0.018, 0.021], 0.004, 0.004, M(0x2a1a10));
  for (const [x, z, h] of [[0.6, 0.18, 0.16], [0.2, -0.64, 0.19], [-0.6, -0.22, 0.14]]) { const q = grupo(g, x, 0.05, z, rnd() * 3), v = M(0x4f8a4a); cil(q, 0.022, 0.025, h, 7, v, 0, 0, 0); cupula(q, 0.022, v, 0, h, 0); for (const s of [-1, 1]) { palo(q, [0, h * 0.45, 0], [s * 0.045, h * 0.5, 0], 0.012, 0.012, v); palo(q, [s * 0.045, h * 0.5, 0], [s * 0.047, h * 0.85, 0], 0.012, 0.009, v); } }
  const burbujas = Array.from({ length: 6 }, (_, i) => ({ m: bola(g, 0.024, arena, 0, 0, 0, 1), f: i / 6, a: i * 2.4 }));
  g.userData.animar = t => {
    surcos.rotation.y = t * 0.35;
    for (const { q, y, f, vira } of cosas) { q.position.y = y + Math.sin(t * 0.7 + f) * 0.012; q.rotation.y += Math.sin(t * 0.5 + f) * 0.0006 * vira * 10; }
    mano.position.y = -0.005 + Math.sin(t * 0.8) * 0.025; mano.rotation.z = Math.sin(t * 4.2) * 0.28;
    for (const b of burbujas) { const u = (t * 0.45 + b.f) % 1, r = 0.1 + (b.f * 0.3); b.m.position.set(Math.cos(b.a) * r, alto(r) + u * 0.008, Math.sin(b.a) * r); b.m.scale.setScalar(Math.max(0.001, Math.sin(u * Math.PI) * (u > 0.85 ? 1.4 : 1))); }
  };
}

function granLago(g, rnd) {
  const pasto = M(0x8fc45e), mad = M(0x8a6038);
  // Orilla irregular y tres tonos de agua.
  const borde = (r, y, m, k) => { const f = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, q = r * (1 + Math.sin(a * 3 + 0.6) * 0.05 + Math.sin(a * 5) * 0.03); f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const o = poner(g, new THREE.ExtrudeGeometry(f, { depth: k, bevelEnabled: false }).rotateX(-Math.PI / 2), m, 0, y, 0); o.castShadow = false; return o; };
  borde(0.76, 0, pasto, 0.012); borde(0.7, 0, M(0xecd9a0), 0.018);
  borde(0.64, 0, M(0x58bcd8, { roughness: 0.2 }), 0.022); borde(0.5, 0, M(0x3a9cc8, { roughness: 0.2 }), 0.0245); borde(0.32, 0, M(0x2a7fb4, { roughness: 0.2 }), 0.027);
  const ondas = Array.from({ length: 5 }, (_, i) => ({ m: aro(g, 0.9, 1, vidrio(0xffffff, 0.35), 0.031), x: Math.cos(i * 2.2) * 0.34, z: Math.sin(i * 2.2) * 0.3, f: i / 5 }));
  // Isla con palmeras.
  const isla = grupo(g, -0.12, 0.02, -0.14); const s = bola(isla, 0.15, M(0xecd9a0), 0, 0, 0, 2); s.scale.y = 0.24; const p2 = bola(isla, 0.1, pasto, -0.01, 0.02, 0, 2); p2.scale.y = 0.26;
  const copas = [palmera(isla, -0.03, 0, 0.24, 0.4), palmera(isla, 0.035, 0.015, 0.18, 2.6)];
  // Muelle con cabaña.
  const mu = grupo(g, 0.5, 0, 0.2, 0.35); for (let i = 0; i < 6; i++) caja(mu, 0.036, 0.008, 0.075, mad, -0.04 - i * 0.042, 0.05, 0); for (const x of [-0.05, -0.25]) for (const z of [-0.032, 0.032]) cil(mu, 0.007, 0.007, 0.075, 5, M(0x5a3c24), x, 0, z);
  caja(mu, 0.12, 0.085, 0.11, M(0xc89a62), 0.06, 0.015, 0); tejado(mu, 0.16, 0.15, 0.065, M(0xb8482e), 0.06, 0.1, 0); caja(mu, 0.006, 0.055, 0.034, M(0x4a3020), -0.002, 0.02, 0);
  // Velero, nenúfares, juncos, peces que saltan y patos.
  const barco = grupo(g); const casco = cil(barco, 0.045, 0.028, 0.026, 8, M(0xa8442e), 0, 0, 0); casco.scale.x = 1.9; const cu = cil(barco, 0.04, 0.04, 0.005, 8, mad, 0, 0.025, 0); cu.scale.x = 1.8; cil(barco, 0.004, 0.005, 0.17, 5, mad, 0, 0.02, 0);
  const vela = new THREE.Shape(); vela.moveTo(0, 0); vela.lineTo(0, 0.13); vela.lineTo(-0.075, 0); poner(barco, new THREE.ShapeGeometry(vela), M(0xfdf8ea, { side: THREE.DoubleSide }), -0.006, 0.05, 0); const foque = new THREE.Shape(); foque.moveTo(0, 0); foque.lineTo(0, 0.11); foque.lineTo(0.055, 0); poner(barco, new THREE.ShapeGeometry(foque), M(0xe8564a, { side: THREE.DoubleSide }), 0.007, 0.05, 0);
  for (const [x, z] of [[-0.42, 0.2], [-0.36, 0.28], [-0.47, 0.11], [0.3, -0.36], [0.38, -0.3]]) { cil(g, 0.032, 0.032, 0.004, 10, M(0x4f9a4a), x, 0.024, z); if (rnd() < 0.7) { cono(g, 0.014, 0.018, 6, M(0xf4a0c4), x, 0.028, z); } }
  for (let i = 0; i < 26; i++) { const a = [2.4, 4.2, 5.4][i % 3] + (rnd() - 0.5) * 0.5, r = 0.66 + rnd() * 0.05, h = 0.07 + rnd() * 0.06, x = Math.cos(a) * r, z = Math.sin(a) * r; palo(g, [x, 0, z], [x + 0.01, h, z], 0.004, 0.003, M(0x5a9a3e)); cil(g, 0.007, 0.007, 0.025, 5, M(0x7a4e2c), x + 0.01, h, z); }
  const peces = [0, 1].map(i => { const q = grupo(g); const c = bola(q, 0.018, M(i ? 0xff9a3a : 0xc8d8e4), 0, 0, 0, 1); c.scale.set(1.7, 0.9, 0.6); palo(q, [-0.025, 0, 0], [-0.048, 0, 0], 0.002, 0.015, M(i ? 0xe87820 : 0xa8bccc)); return q; });
  const patos = [0, 1, 2].map(i => { const q = grupo(g), b = M(i ? 0xf6d850 : 0xfafafa), k = i ? 0.65 : 1; const c = bola(q, 0.024 * k, b, 0, 0.012 * k, 0, 1); c.scale.set(1.4, 0.8, 1); bola(q, 0.014 * k, b, 0.027 * k, 0.036 * k, 0, 1); cono(q, 0.006 * k, 0.016 * k, 5, M(0xf08a2a), 0.044 * k, 0.028 * k, 0).rotation.z = -Math.PI / 2; return q; });
  g.userData.animar = t => {
    for (const o of ondas) { const u = (t * 0.22 + o.f) % 1; o.m.position.set(o.x, 0.031, o.z); o.m.scale.setScalar(0.02 + u * 0.13); o.m.material.opacity = 0.4 * (1 - u); }
    copas.forEach((c, i) => { c.rotation.z = Math.sin(t * 1.4 + i) * 0.08; });
    const a = -t * 0.28; barco.position.set(Math.cos(a) * 0.4, 0.024 + Math.sin(t * 2) * 0.004, Math.sin(a) * 0.36 - 0.02); barco.rotation.set(Math.sin(t * 1.7) * 0.07, -a + Math.PI / 2, 0);
    peces.forEach((q, i) => { const u = ((t + i * 2.3) % 4.6) / 0.95, x = i ? 0.14 : -0.2, z = i ? 0.3 : 0.32; const v = Math.min(1, u); q.position.set(x + (v - 0.5) * 0.17, 0.02 + Math.sin(v * Math.PI) * 0.12, z); q.rotation.z = (0.5 - v) * 2.2; q.scale.setScalar(u < 1 ? 1 : 0.001); });
    patos.forEach((q, i) => { const b = t * 0.22 + 2.6 - i * 0.24; q.position.set(Math.cos(b) * 0.52, 0.024 + Math.sin(t * 2.4 + i) * 0.003, Math.sin(b) * 0.46); q.rotation.y = -b - Math.PI / 2; });
  };
}

function platoVolador(g, rnd) {
  const tierra = M(0xc2a468), quemada = M(0x5a4a38), metal = M(0xb8c2cc, { metalness: 0.6, roughness: 0.35 }), osc = M(0x5a646e, { metalness: 0.5, roughness: 0.4 }), verde = 0x6dff7a;
  torno(g, [[0.0005, 0.004], [0.3, 0.006], [0.42, 0.055], [0.5, 0.075], [0.58, 0.03], [0.64, 0]].reverse(), tierra, 22); cil(g, 0.32, 0.36, 0.011, 20, quemada, 0, 0, 0);
  for (let i = 0; i < 11; i++) { const a = i * 0.571 + rnd() * 0.2, r = 0.32 + rnd() * 0.34; palo(g, [Math.cos(a) * 0.26, 0.012, Math.sin(a) * 0.26], [Math.cos(a) * r, 0.02, Math.sin(a) * r], 0.008, 0.002, quemada); }
  for (let i = 0; i < 12; i++) { const a = rnd() * TAU, r = 0.52 + rnd() * 0.2; bola(g, 0.018 + rnd() * 0.022, M(0xa8895a), Math.cos(a) * r, 0.02, Math.sin(a) * r, 0); }
  // Nave clavada de costado.
  const n = grupo(g, -0.04, 0.12, -0.12, 0.3); n.rotation.set(0.3, 0.3, -0.38);
  torno(n, [[0.0005, -0.05], [0.12, -0.045], [0.3, 0], [0.305, 0.012], [0.2, 0.05], [0.12, 0.065]], metal, 26); poner(n, new THREE.TorusGeometry(0.302, 0.011, 6, 32).rotateX(Math.PI / 2), osc, 0, 0.006, 0);
  cil(n, 0.128, 0.138, 0.02, 20, osc, 0, 0.055, 0); const cab = cupula(n, 0.115, new THREE.MeshStandardMaterial({ color: 0x8affc0, transparent: true, opacity: 0.45, roughness: 0.1 }), 0, 0.072, 0, 0.85); cab.castShadow = false; cil(n, 0.03, 0.04, 0.045, 8, osc, 0, 0.07, 0); bola(n, 0.02, luz(0xff5a4a, 1), 0, 0.125, 0, 1);
  const focos = [0, 1, 2].map(k => { const m = luz([0x6dff7a, 0xffe04a, 0x5ac8ff][k], 1); for (let i = 0; i < 4; i++) { const a = ((i * 3 + k) / 12) * TAU; bola(n, 0.017, m, Math.cos(a) * 0.245, 0.036, Math.sin(a) * 0.245, 1); } return m; });
  // Rastro de humo, marcianos y su baliza.
  const humos = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x5a5a62, transparent: true, opacity: 0.5, depthWrite: false })); g.add(m); return m; });
  const marciano = (x, z, giro, e) => {
    const q = grupo(g, x, 0.01, z, giro), v = M(0x7ad84a), s = grupo(q); s.scale.setScalar(e);
    for (const k of [-1, 1]) palo(s, [0, 0, k * 0.012], [0, 0.045, k * 0.01], 0.007, 0.007, v); cil(s, 0.016, 0.022, 0.05, 8, M(0x9aa4b4), 0, 0.04, 0); const c = bola(s, 0.036, v, 0, 0.12, 0, 2); c.scale.set(0.9, 1, 1.1);
    for (const k of [-1, 1]) { const o = bola(s, 0.0135, M(0x0c0c14, { roughness: 0.15 }), 0.028, 0.122, k * 0.016, 1); o.scale.y = 1.35; palo(s, [0, 0.148, k * 0.012], [0, 0.185, k * 0.026], 0.003, 0.002, v); bola(s, 0.0075, luz(verde, 0.9), 0, 0.188, k * 0.027, 0); }
    const b = [1, -1].map(k => { const w = grupo(s, 0, 0.082, k * 0.018); palo(w, [0, 0, 0], [0.012, -0.036, k * 0.014], 0.006, 0.0045, v); return w; });
    return { q, b };
  };
  const ms = [marciano(0.32, 0.26, -1.2, 1.15), marciano(0.1, 0.44, -1.7, 1), marciano(-0.42, 0.3, -0.7, 0.9)];
  const ba = grupo(g, 0.52, 0.02, -0.2); for (let i = 0; i < 3; i++) palo(ba, [Math.cos(i * 2.09) * 0.04, 0, Math.sin(i * 2.09) * 0.04], [0, 0.1, 0], 0.005, 0.005, osc); const plato = grupo(ba, 0, 0.11, 0); const pl = cupula(plato, 0.05, metal, 0, 0, 0, 0.5); pl.rotation.x = Math.PI * 0.75; const punta = luz(verde, 1); bola(plato, 0.01, punta, 0, 0.035, 0.03, 1);
  const pulsos = [0, 1, 2].map(i => ({ m: aro(g, 0.92, 1, vidrio(verde, 0.4), 0), f: i / 3 }));
  g.userData.animar = t => {
    focos.forEach((m, i) => { m.emissiveIntensity = Math.floor(t * 4) % 3 === i ? 1.6 : 0.15; });
    humos.forEach((m, i) => { const u = (t * 0.22 + i / 6) % 1; m.position.set(-0.24 - u * u * 0.2, 0.16 + u * 0.6, -0.24 + Math.sin(t + i) * 0.02); m.scale.setScalar(0.03 + u * 0.1); m.material.opacity = Math.sin(u * Math.PI) * 0.55; });
    ms.forEach(({ q, b }, i) => { q.position.y = 0.01 + Math.abs(Math.sin(t * 2.6 + i)) * 0.012; q.rotation.z = Math.sin(t * 1.9 + i) * 0.05; b[0].rotation.x = i === 1 ? -2.4 + Math.sin(t * 7) * 0.4 : Math.sin(t * 2 + i) * 0.4; b[1].rotation.x = Math.sin(t * 2.4 + i) * 0.4; });
    plato.rotation.y = t * 0.8;
    for (const p of pulsos) { const u = (t * 0.5 + p.f) % 1; p.m.position.set(0.52, 0.15 + u * 0.3, -0.2); p.m.scale.setScalar(0.03 + u * 0.12); p.m.material.opacity = 0.55 * (1 - u); }
  };
}

function gusanoArena(g, rnd) {
  const arena = M(0xdcc07c), clara = M(0xe8d298), roca = M(0xa8744a);
  for (const [x, z, r, a] of [[-0.45, -0.38, 0.2, 0.3], [0.45, -0.42, 0.18, 1], [0.05, -0.62, 0.17, 0.1], [-0.55, 0.2, 0.17, 1.4], [0.55, 0.22, 0.16, 2], [0.02, 0.56, 0.2, 0.2]]) { const d = bola(g, r, rnd() < 0.5 ? arena : clara, x, 0, z, 2); d.scale.set(1.25, 0.34, 0.8); d.rotation.y = a; }
  for (const [x, z, h] of [[-0.62, -0.1, 0.2], [0.63, -0.08, 0.25], [0.56, -0.2, 0.14]]) { const p = cil(g, 0.035, 0.06, h, 6, roca, x, 0, z); p.rotation.y = h * 9; cil(g, 0.052, 0.04, 0.03, 6, M(0xc08a58), x, h, z); }
  for (const x of [-0.36, 0.36]) torno(grupo(g, x, 0, 0.02), [[0.07, 0.002], [0.1, 0.035], [0.13, 0.04], [0.19, 0]].reverse(), arena, 16);
  // El gusano sale por un pozo, arquea y se vuelve a meter por el otro.
  const N = 17, piel = [M(0xb0704a), M(0x9a5c3c)], aros = Array.from({ length: N }, (_, i) => {
    const s = grupo(g), r = 0.074 * (i < 2 ? 0.95 : 1 - Math.max(0, i - 9) * 0.075);
    const c = poner(s, new THREE.CylinderGeometry(r * 0.92, r, 0.062, 11).rotateZ(-Math.PI / 2), piel[i % 2], 0, 0, 0); c.castShadow = true;
    poner(s, new THREE.TorusGeometry(r * 0.97, 0.007, 5, 14).rotateY(Math.PI / 2), M(0x7a4630), 0.02, 0, 0);
    if (i % 2 === 0) for (const k of [-0.6, 0, 0.6]) palo(s, [0, Math.cos(k) * r, Math.sin(k) * r], [-0.02, Math.cos(k) * (r + 0.028), Math.sin(k) * (r + 0.028)], 0.008, 0.001, M(0xe8d8b0));
    return s;
  });
  const b = aros[0], dientes = M(0xf8f0d8); poner(b, new THREE.CylinderGeometry(0.085, 0.07, 0.03, 12).rotateZ(-Math.PI / 2), piel[0], 0.042, 0, 0); poner(b, new THREE.CircleGeometry(0.076, 14).rotateY(Math.PI / 2), M(0x5a1420), 0.058, 0, 0); poner(b, new THREE.CircleGeometry(0.036, 12).rotateY(Math.PI / 2), M(0x1a0408), 0.0595, 0, 0);
  for (const [n, r, l] of [[12, 0.075, 0.034], [8, 0.052, 0.024]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; palo(b, [0.056, Math.cos(a) * r, Math.sin(a) * r], [0.056 + l, Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72], 0.0075, 0.0005, dientes); }
  const polvo = Array.from({ length: 18 }, (_, i) => ({ m: bola(g, 0.016 + rnd() * 0.014, i % 2 ? arena : clara, 0, 0, 0, 0), a: rnd() * TAU, v: 0.6 + rnd() * 0.5, f: rnd(), lado: i % 2 ? 1 : -1 }));
  // Un explorador que sale corriendo.
  const ex = grupo(g); cil(ex, 0.013, 0.017, 0.045, 7, M(0xc8a868), 0, 0.03, 0); bola(ex, 0.015, M(0xe0b48a), 0, 0.09, 0, 1); cil(ex, 0.026, 0.026, 0.004, 10, M(0x8a5a30), 0, 0.099, 0); cil(ex, 0.013, 0.015, 0.013, 8, M(0x8a5a30), 0, 0.1, 0);
  const pies = [1, -1].map(s => { const p = grupo(ex, 0, 0.034, s * 0.008); palo(p, [0, 0, 0], [0, -0.033, 0], 0.006, 0.005, M(0x5a4030)); return p; }), manos = [1, -1].map(s => { const p = grupo(ex, 0, 0.07, s * 0.016); palo(p, [0, 0, 0], [0.004, 0.04, s * 0.012], 0.005, 0.004, M(0xe0b48a)); return p; });
  g.userData.animar = t => {
    const T = 6.5, p = ((t % T) / T) * 1.95;
    let entra = 0, sale = 0;
    aros.forEach((s, i) => {
      const u = p - i * 0.056, th = Math.PI * (1 - u);
      if (u <= 0 || u >= 1) { s.scale.setScalar(0.001); s.position.set(u <= 0 ? -0.36 : 0.36, -0.05, 0.02); return; }
      if (u < 0.12) sale = 1; if (u > 0.88) entra = 1;
      s.scale.setScalar(1);
      s.position.set(Math.cos(th) * 0.36, Math.sin(th) * 0.46 - 0.02, 0.02 + Math.sin(u * TAU) * 0.03);
      s.rotation.z = Math.atan2(-Math.cos(th) * 0.46, Math.sin(th) * 0.36);
    });
    for (const d of polvo) { const u = (t * d.v + d.f) % 1, si = d.lado < 0 ? sale : entra; d.m.position.set(d.lado * 0.36 + Math.cos(d.a) * u * 0.17, 0.03 + Math.sin(u * Math.PI) * 0.16, 0.02 + Math.sin(d.a) * u * 0.17); d.m.scale.setScalar(si ? Math.max(0.001, 1 - u * 0.7) : 0.001); }
    const a = t * 0.55; ex.position.set(Math.cos(a) * 0.3, Math.abs(Math.sin(t * 9)) * 0.008, 0.36 + Math.sin(a) * 0.05); ex.rotation.y = -Math.atan2(Math.cos(a) * 0.05, -Math.sin(a) * 0.3);
    pies.forEach((q, i) => { q.rotation.z = Math.sin(t * 13 + i * Math.PI) * 0.8; }); manos.forEach((q, i) => { q.rotation.x = Math.sin(t * 11 + i) * 0.3; });
  };
}

export const DESIERTOS = [
  { id: 'agujero', nombre: 'Agujero negro', nota: 'Curva la luz, gira su disco de fuego y se va tragando rocas y pedazos de desierto.', color: 0x4a3a6a, crear: agujeroNegro },
  { id: 'movedizas', nombre: 'Arenas movedizas', nota: 'Un remolino de arena que hunde una carreta, un cofre y a alguien que pide ayuda.', color: 0xdcc17e, crear: arenasMovedizas },
  { id: 'lago', nombre: 'Gran lago', nota: 'Isla con palmeras, velero, muelle, patos y peces que saltan.', color: 0x9acb68, crear: granLago },
  { id: 'ovni', nombre: 'Plato volador', nota: 'Una nave estrellada en su cráter y tres marcianos pidiendo rescate.', color: 0xd8bc80, crear: platoVolador },
  { id: 'gusano', nombre: 'Gusano gigante', nota: 'Sale de un pozo, arquea sobre las dunas y se mete por el otro.', color: 0xe3cb8c, crear: gusanoArena },
];
