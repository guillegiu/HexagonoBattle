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

// Pared del remolino: brazos en espiral que se oscurecen hasta el negro del fondo. v = 0 es el fondo y v = 1 el borde.
function texturaRemolino() {
  const L = 512, c = document.createElement('canvas');
  c.width = c.height = L;
  const x = c.getContext('2d');
  const f = x.createLinearGradient(0, L, 0, 0);
  for (const [k, col] of [[0, '#000000'], [0.3, '#050308'], [0.55, '#150d22'], [0.8, '#3a2844'], [0.93, '#7d6350'], [1, '#c9ad74']]) f.addColorStop(k, col);
  x.fillStyle = f;
  x.fillRect(0, 0, L, L);
  x.lineCap = 'round';
  for (let b = 0; b < 26; b++) {
    const claro = b % 3 === 0, u0 = (b / 26) * L;
    for (let i = 0; i < 40; i++) {
      const k = i / 40, y = k * L, a = (claro ? 0.75 : 0.6) * (1 - k) ** 1.2;
      x.strokeStyle = claro ? `rgba(${190 - k * 60}, ${150 - k * 90}, ${150 + k * 90}, ${a})` : `rgba(6, 2, 12, ${a})`;
      x.lineWidth = (claro ? 4 : 13) * (1 - k * 0.6);
      const p = q => ((u0 + q * q * L * 0.55 + q * L * 0.25) % L + L) % L, x0 = p(k), x1 = p(k + 1 / 40);
      if (Math.abs(x1 - x0) < L / 2) { x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y + L / 40); x.stroke(); }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Un tornado oscuro hundido en el piso: el borde de arena se levanta y todo gira hacia el fondo negro.
function agujeroNegro(g, rnd) {
  const arena = M(0xd9c08a), roca = M(0x8d7350);
  const perfil = u => 0.006 + 0.125 * Math.pow(u, 1.7);
  const R = 0.61;
  torno(g, [[0.8, 0], [0.74, 0.03], [0.68, 0.095], [0.635, 0.132], [R, 0.131]], arena, 40);
  const pts = Array.from({ length: 15 }, (_, i) => { const u = 1 - i / 14; return [Math.max(0.0005, R * u), perfil(u)]; });
  const pared = grupo(g);
  const geo = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 48);
  // v sigue el radio: así los brazos se aprietan al llegar al centro.
  const uv = geo.attributes.uv, po = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setY(i, Math.hypot(po.getX(i), po.getZ(i)) / R);
  const mp = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texturaRemolino() }));
  pared.add(mp);
  const fondo = cil(g, 0.13, 0.13, 0.004, 28, new THREE.MeshBasicMaterial({ color: 0x000000 }), 0, 0.014, 0); fondo.castShadow = false;
  // Jirones oscuros que corren por encima del embudo, más rápido cuanto más adentro.
  const jirones = [0.52, 0.4, 0.28].map((r, i) => {
    const q = grupo(g, 0, perfil(r / R) + 0.022, 0), m = new THREE.MeshBasicMaterial({ color: [0x1a1024, 0x3a2452, 0x0a0610][i], transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
    for (let k = 0; k < 3; k++) { const a = new THREE.Mesh(new THREE.RingGeometry(r * 0.93, r, 22, 1, k * 2.09, 1.25).rotateX(-Math.PI / 2), m); q.add(a); }
    return { q, v: 1.4 + i * 1.1 };
  });
  // Grietas que llegan desde las puntas y pedazos de borde ya sueltos.
  for (let i = 0; i < 12; i++) { const a = i * 0.5236 + rnd() * 0.25, r = 0.84 + rnd() * 0.05, b = a + (rnd() - 0.5) * 0.12; palo(g, [Math.cos(a) * 0.72, 0.045, Math.sin(a) * 0.72], [Math.cos(b) * r, 0.003, Math.sin(b) * r], 0.013, 0.002, M(0x2a1c30)); }
  for (let i = 0; i < 11; i++) { const a = rnd() * TAU, p = bola(g, 0.022 + rnd() * 0.024, roca, Math.cos(a) * 0.7, 0.075, Math.sin(a) * 0.7, 0); p.rotation.set(rnd() * 3, rnd() * 3, 0); }
  // Lo que se traga: rocas, un cactus, un cráneo, un carro roto y polvo.
  const cosas = [];
  const cae = (armar, vel, e = 1) => { const q = grupo(g); armar(q); cosas.push({ q, vel, e, u: rnd(), a: rnd() * TAU }); };
  for (let i = 0; i < 9; i++) cae(q => bola(q, 0.02 + rnd() * 0.02, i % 2 ? roca : M(0x5a4668), 0, 0, 0, 0), 0.13 + rnd() * 0.05);
  cae(q => { const v = M(0x4f8a4a); cil(q, 0.018, 0.02, 0.12, 7, v, 0, -0.06, 0); for (const k of [-1, 1]) { palo(q, [0, 0, 0], [k * 0.04, 0.005, 0], 0.01, 0.01, v); palo(q, [k * 0.04, 0.005, 0], [k * 0.042, 0.045, 0], 0.01, 0.007, v); } }, 0.1);
  cae(q => { const h = M(0xefe6cf); bola(q, 0.038, h, 0, 0, 0, 1); caja(q, 0.036, 0.022, 0.032, h, 0, -0.034, 0.012); for (const k of [-0.014, 0.014]) bola(q, 0.01, M(0x140c10), k, 0.002, 0.031, 0); }, 0.095);
  cae(q => { const m = M(0x7a5434); caja(q, 0.12, 0.01, 0.065, m, 0, 0, 0); for (const k of [-0.035, 0.035]) { caja(q, 0.12, 0.028, 0.007, m, 0, 0.004, k); poner(q, new THREE.TorusGeometry(0.03, 0.006, 5, 12), M(0x4a3020), 0.03, 0, k * 1.25); } }, 0.085);
  const polvo = Array.from({ length: 26 }, (_, i) => ({ q: bola(g, 0.007 + rnd() * 0.007, i % 3 ? arena : M(0x9a6ad0, { emissive: 0x7a3ad0, emissiveIntensity: 0.7 }), 0, 0, 0, 0), vel: 0.2 + rnd() * 0.14, e: 1, u: rnd(), a: rnd() * TAU, polvo: true }));
  g.userData.animar = t => {
    pared.rotation.y = t * 1.5;
    for (const { q, v } of jirones) q.rotation.y = t * v;
    for (const c of [...cosas, ...polvo]) {
      // Gira cada vez más rápido y más cerca, hasta desaparecer en el fondo.
      const u = (t * c.vel + c.u) % 1, r = 0.66 * Math.pow(1 - u, 0.8), a = c.a - t * 0.5 - u * u * 11;
      c.q.position.set(Math.cos(a) * r, perfil(Math.min(1, r / R)) + (c.polvo ? 0.03 + 0.07 * (1 - u) : 0.035), Math.sin(a) * r);
      c.q.rotation.set(t * 1.7 + c.a, -a, t * 1.1);
      c.q.scale.setScalar(Math.max(0.001, c.e * Math.min(1, u * 10) * Math.min(1, (1 - u) * 1.8)));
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

function oasis(g, rnd) {
  const arena = M(0xe6d096), clara = M(0xf0dfae), pasto = M(0x7fb84e), tela = [M(0xc8443a), M(0xf4e8cc)];
  for (const [x, z, r, a] of [[-0.6, -0.36, 0.2, 0.7], [0.62, -0.32, 0.19, 2.2], [0.02, -0.72, 0.2, 0.1], [0.62, 0.38, 0.14, 1], [-0.1, 0.72, 0.15, 0]]) { const d = bola(g, r, rnd() < 0.5 ? arena : clara, x, 0, z, 2); d.scale.set(1.3, 0.36, 0.75); d.rotation.y = a; }
  // Charca chica con orilla verde: alrededor sigue el desierto.
  const charco = (r, y, m, k) => { const f = new THREE.Shape(); for (let i = 0; i <= 36; i++) { const a = (i / 36) * TAU, q = r * (1 + Math.sin(a * 2 + 0.8) * 0.11 + Math.sin(a * 3) * 0.05); f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q * 1.15, Math.sin(a) * q * 0.85); } const o = poner(g, new THREE.ExtrudeGeometry(f, { depth: k, bevelEnabled: false }).rotateX(-Math.PI / 2), m, 0.02, y, 0.02); o.castShadow = false; return o; };
  charco(0.46, 0, pasto, 0.01); charco(0.36, 0, clara, 0.015); charco(0.32, 0, M(0x5cc4cc, { roughness: 0.15 }), 0.019); charco(0.21, 0, M(0x35a0b8, { roughness: 0.15 }), 0.022);
  for (let i = 0; i < 13; i++) { const a = i * 0.483 + rnd() * 0.2, p = bola(g, 0.017 + rnd() * 0.017, M(0xb9a27a), 0.02 + Math.cos(a) * 0.43, 0.008, 0.02 + Math.sin(a) * 0.32, 0); p.scale.y = 0.7; }
  const copas = [[-0.38, -0.16, 0.34, 0.2], [-0.29, -0.29, 0.25, 1.1], [0.36, -0.24, 0.36, 2.7], [0.47, -0.1, 0.24, 3.3], [-0.47, 0.03, 0.22, 5.8], [0.08, -0.4, 0.29, 1.5]].map(([x, z, h, a]) => palmera(g, x, z, h, a));
  for (let i = 0; i < 30; i++) { const a = rnd() * TAU, r = 1 + rnd() * 0.18, x = 0.02 + Math.cos(a) * 0.45 * r, z = 0.02 + Math.sin(a) * 0.34 * r, h = 0.03 + rnd() * 0.05; for (const k of [-1, 0, 1]) palo(g, [x, 0, z], [x + k * 0.013, h, z + k * 0.004], 0.0045, 0.001, M(rnd() < 0.5 ? 0x5a9a3e : 0x76b04a)); if (i % 5 === 0) bola(g, 0.011, M([0xf06a8a, 0xffd84a][(i / 5) % 2]), x, h + 0.008, z, 0); }
  // Carpa a rayas con alfombra, almohadones y fogata.
  const c = grupo(g, -0.4, 0, 0.36, 0.55);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.155, 0.13, 3, 1, false, a, TAU / 10), tela[i % 2]); s.position.y = 0.145; s.castShadow = true; c.add(s); if (i !== 2 && i !== 3) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.085, 3, 1, false, a, TAU / 10), tela[(i + 1) % 2]); w.position.y = 0.042; w.castShadow = true; c.add(w); } }
  cil(c, 0.004, 0.004, 0.08, 5, M(0x7a5434), 0, 0.2, 0); const gallardete = grupo(c, 0, 0.265, 0); caja(gallardete, 0.055, 0.026, 0.004, tela[0], 0.028, 0, 0);
  caja(g, 0.16, 0.005, 0.1, M(0xa8343c), -0.25, 0.012, 0.44).rotation.y = 0.5; caja(g, 0.13, 0.006, 0.07, M(0xf0c04a), -0.25, 0.012, 0.44).rotation.y = 0.5;
  for (const [x, z, k] of [[-0.29, 0.47, 0x3a78b8], [-0.2, 0.44, 0xe8883a]]) { const a = bola(g, 0.024, M(k), x, 0.026, z, 1); a.scale.y = 0.55; }
  const fg = grupo(g, -0.1, 0, 0.5); for (let i = 0; i < 4; i++) palo(fg, [Math.cos(i * 1.57) * 0.03, 0.004, Math.sin(i * 1.57) * 0.03], [0, 0.022, 0], 0.006, 0.005, M(0x5a3820)); const llama = grupo(fg, 0, 0.015, 0); cono(llama, 0.018, 0.05, 6, luz(0xff8a2a, 1), 0, 0, 0); cono(llama, 0.01, 0.032, 6, luz(0xffe06a, 1.2), 0, 0, 0.006);
  // Camellos: uno toma agua y el otro mira.
  const camello = (x, z, giro, e) => {
    const q = grupo(g, x, 0, z, giro), s = grupo(q), p = M(0xc8955a), o = M(0xa87442); s.scale.setScalar(e);
    const cu = bola(s, 0.05, p, 0, 0.115, 0, 1); cu.scale.set(1.45, 0.8, 0.8); for (const k of [-0.028, 0.032]) { const j = bola(s, 0.026, o, k, 0.158, 0, 1); j.scale.y = 1.2; }
    caja(s, 0.03, 0.006, 0.085, M(0xc8443a), 0.002, 0.148, 0); for (const k of [-1, 1]) caja(s, 0.05, 0.035, 0.005, M(0xc8443a), 0.002, 0.108, k * 0.043);
    for (const a of [-0.045, 0.045]) for (const b of [-0.022, 0.022]) { palo(s, [a, 0.1, b], [a, 0, b], 0.0095, 0.007, p); }
    const cue = grupo(s, 0.062, 0.12, 0); palo(cue, [0, 0, 0], [0.038, 0.012, 0], 0.017, 0.013, p); palo(cue, [0.038, 0.012, 0], [0.058, 0.075, 0], 0.013, 0.011, p); const h = bola(cue, 0.02, p, 0.072, 0.082, 0, 1); h.scale.x = 1.5; bola(cue, 0.011, o, 0.098, 0.074, 0, 0); for (const b of [-0.012, 0.012]) cono(cue, 0.005, 0.014, 4, o, 0.056, 0.095, b);
    palo(s, [-0.07, 0.12, 0], [-0.088, 0.075, 0], 0.005, 0.003, o);
    return cue;
  };
  const bebe = camello(0.42, 0.2, Math.PI - 0.35, 1.15), mira = camello(0.33, 0.44, 2.3, 1);
  // Cántaros, brillos del agua y pajaritos que dan vueltas.
  for (const [x, z, k] of [[-0.2, 0.33, 1], [-0.155, 0.35, 0.75]]) { const q = grupo(g, x, 0.008, z); q.scale.setScalar(k); torno(q, [[0.0005, 0], [0.016, 0], [0.026, 0.024], [0.012, 0.046], [0.017, 0.056]], M(0xb8623a), 12); }
  const ondas = Array.from({ length: 4 }, (_, i) => ({ m: aro(g, 0.9, 1, vidrio(0xffffff, 0.4), 0.027), x: i ? 0.02 + Math.cos(i * 2.3) * 0.14 : 0.27, z: i ? 0.02 + Math.sin(i * 2.3) * 0.1 : 0.12, f: i / 4 }));
  const aves = Array.from({ length: 4 }, (_, i) => { const q = grupo(g), b = M(0xfafafa), alas = [1, -1].map(k => { const w = grupo(q); caja(w, 0.013, 0.003, 0.034, b, 0, 0, k * 0.017); return w; }); const cu = bola(q, 0.009, b, 0, 0, 0, 0); cu.scale.x = 1.8; return { q, alas, i }; });
  g.userData.animar = t => {
    copas.forEach((p, i) => { p.rotation.z = Math.sin(t * 1.3 + i * 1.1) * 0.08; p.rotation.x = Math.sin(t * 0.9 + i) * 0.04; });
    for (const o of ondas) { const u = (t * 0.28 + o.f) % 1; o.m.position.set(o.x, 0.027, o.z); o.m.scale.setScalar(0.015 + u * 0.09); o.m.material.opacity = 0.45 * (1 - u); }
    bebe.rotation.z = -1.25 + Math.max(0, Math.sin(t * 0.6)) * 0.9 + Math.sin(t * 3) * 0.03;
    mira.rotation.y = Math.sin(t * 0.7) * 0.5; mira.rotation.z = Math.sin(t * 1.1) * 0.08;
    llama.scale.set(1 + Math.sin(t * 13) * 0.12, 1 + Math.sin(t * 17) * 0.25, 1 + Math.cos(t * 11) * 0.12);
    gallardete.rotation.y = Math.sin(t * 2.4) * 0.5;
    for (const { q, alas, i } of aves) { const a = t * 0.6 + i * 0.3, r = 0.42 + (i % 2) * 0.07; q.position.set(Math.cos(a) * r, 0.52 + Math.sin(t + i) * 0.03, Math.sin(a) * r); q.rotation.y = -a - Math.PI / 2; alas[0].rotation.x = Math.sin(t * 11 + i) * 0.7; alas[1].rotation.x = -Math.sin(t * 11 + i) * 0.7; }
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
  { id: 'agujero', nombre: 'Agujero negro', nota: 'Un remolino oscuro hundido en el piso, que succiona rocas, cactus y todo lo que se acerca.', color: 0xd9c08a, crear: agujeroNegro },
  { id: 'movedizas', nombre: 'Arenas movedizas', nota: 'Un remolino de arena que hunde una carreta, un cofre y a alguien que pide ayuda.', color: 0xdcc17e, crear: arenasMovedizas },
  { id: 'oasis', nombre: 'Oasis', nota: 'Una charca entre las dunas, con palmeras, camellos que toman agua y una carpa a rayas.', color: 0xe8d49a, crear: oasis },
  { id: 'ovni', nombre: 'Plato volador', nota: 'Una nave estrellada en su cráter y tres marcianos pidiendo rescate.', color: 0xd8bc80, crear: platoVolador },
  { id: 'gusano', nombre: 'Gusano gigante', nota: 'Sale de un pozo, arquea sobre las dunas y se mete por el otro.', color: 0xe3cb8c, crear: gusanoArena },
];
