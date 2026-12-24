// Reliquias: la gran obra de cada imperio, con las mismas formas simples de las construcciones del mapa.
// Van paradas sobre y = 0, con el frente hacia +z, y entran en un círculo de radio 0.8.
import * as THREE from 'three';
import { M, poner, caja, cil, cono, piramide, cupula } from './modelos.js';
import { en, talud, bola, torno, barra, bulbo, arco, luz, oro, mat } from './construcciones.js';

const TAU = Math.PI * 2, LADOS = [1, -1];
// Reparte algo en ronda, mirando hacia afuera.
const ronda = (g, n, r, y, f, d = 0) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + d; f(en(g, Math.sin(a) * r, Math.cos(a) * r, a, 1, y), i); } };

export const OBRAS = {
  egipto(g) {
    const ar = M(0xeed7a0), a2 = M(0xd9b976), d = oro(), az = M(0x2456a8);
    for (let i = 0; i < 5; i++) talud(g, 1.06 - i * 0.2, 1.06 - i * 0.2, 0.96 - i * 0.2, 0.96 - i * 0.2, 0.17, i % 2 ? a2 : ar, 0.12, i * 0.17, -0.22); piramide(g, 0.13, 0.2, d, 0.12, 0.85, -0.22);
    // La esfinge dorada.
    const e = en(g, -0.2, 0.46, 0.35, 1.15), oc = M(0x35271e); caja(e, 0.34, 0.06, 0.62, a2, 0, 0, 0); caja(e, 0.2, 0.17, 0.42, d, 0, 0.06, -0.08); caja(e, 0.26, 0.12, 0.16, d, 0, 0.06, -0.2);
    for (const s of LADOS) caja(e, 0.075, 0.07, 0.26, d, s * 0.075, 0.06, 0.18); talud(e, 0.2, 0.14, 0.15, 0.12, 0.16, d, 0, 0.2, 0.07);
    talud(e, 0.32, 0.12, 0.2, 0.13, 0.26, az, 0, 0.27, 0.06); for (const y of [0.31, 0.38, 0.45]) caja(e, 0.31 - (y - 0.27) * 0.45, 0.022, 0.135, d, 0, y, 0.062); caja(e, 0.15, 0.17, 0.12, M(0xe0a860), 0, 0.31, 0.12); caja(e, 0.16, 0.035, 0.13, d, 0, 0.47, 0.12); cono(e, 0.025, 0.08, 4, d, 0, 0.49, 0.18);
    for (const s of LADOS) caja(e, 0.035, 0.022, 0.01, oc, s * 0.036, 0.405, 0.182); caja(e, 0.028, 0.05, 0.02, M(0xc98f4a), 0, 0.355, 0.185); caja(e, 0.035, 0.08, 0.035, az, 0, 0.24, 0.175);
    for (const s of LADOS) { const q = en(g, s * 0.6 + 0.04, 0.34); caja(q, 0.17, 0.05, 0.17, a2); talud(q, 0.115, 0.115, 0.075, 0.075, 0.62, ar, 0, 0.05, 0); piramide(q, 0.056, 0.1, d, 0, 0.67, 0); }
  },
  roma(g, col) {
    const m = M(0xf0e6cf), s = M(0xd8c8a4), n = M(0x4a372a);
    cil(g, 0.8, 0.82, 0.05, 16, s); cil(g, 0.42, 0.42, 0.03, 16, M(0xe6c88a), 0, 0.05, 0);
    // Gradas por dentro y tres pisos de arcos por fuera; el último, caído adelante.
    for (let i = 0; i < 3; i++) { const t = poner(g, new THREE.CylinderGeometry(0.56 + i * 0.07, 0.5 + i * 0.07, 0.15, 16, 1, true), mat(0xd8c8a4, { side: THREE.DoubleSide }), 0, 0.12 + i * 0.15, 0); t.receiveShadow = true; }
    for (let p = 0; p < 4; p++) ronda(g, 16, 0.72, 0.05 + p * 0.21, (q, i) => { const f = Math.min(i, 16 - i); if ((p === 3 && f < 5) || (p === 2 && f < 2)) return; caja(q, 0.29, 0.19, 0.13, m); caja(q, 0.31, 0.03, 0.16, s, 0, 0.18, 0); if (p < 3) arco(q, 0.13, 0.15, n, 0, 0.015, 0.066, 0.012); else caja(q, 0.05, 0.07, 0.02, n, 0, 0.07, 0.066); for (const k of LADOS) caja(q, 0.03, 0.18, 0.03, s, k * 0.13, 0, 0.07); });
    ronda(g, 16, 0.72, 0.9, (q, i) => { if (Math.min(i, 16 - i) < 5 || i % 2) return; cil(q, 0.008, 0.008, 0.2, 4, M(0x7a5a36)); caja(q, 0.1, 0.07, 0.01, col, 0.055, 0.12, 0); });
  },
  china(g, col) {
    const j = M(0x1f9e7a), j2 = M(0x15785c), r = M(0xc4281f), d = oro(), n = M(0x35271e), p = M(0xf4e8cc);
    talud(g, 1.2, 1.2, 1.08, 1.08, 0.12, M(0xd9cfba)); caja(g, 0.34, 0.06, 0.2, M(0xc6bba2), 0, 0, 0.62);
    let y = 0.12; for (let i = 0; i < 5; i++) {
      const w = 0.66 - i * 0.1, h = 0.2 - i * 0.008; caja(g, w, h, w, i % 2 ? p : r, 0, y, 0);
      for (const a of LADOS) for (const b of LADOS) cil(g, 0.022, 0.022, h, 6, d, a * w * 0.5, y, b * w * 0.5); for (let k = 0; k < 4; k++) { const q = en(g, 0, 0, k * Math.PI / 2, 1, y); caja(q, w * 0.26, h * 0.72, 0.02, i ? luz(0xffc860, 0.55) : n, 0, 0.01, w / 2); }
      y += h; const t = w + 0.34; talud(g, t, t, w * 0.72, w * 0.72, 0.1, i % 2 ? j2 : j, 0, y, 0); caja(g, t, 0.02, t, d, 0, y - 0.012, 0);
      for (const a of LADOS) for (const b of LADOS) barra(g, [a * t * 0.45, y + 0.02, b * t * 0.45], [a * t * 0.57, y + 0.1, b * t * 0.57], 0.028, 0.004, d, 4); y += 0.085;
    }
    cil(g, 0.02, 0.03, 0.26, 6, d, 0, y, 0); for (const k of [0.06, 0.12, 0.18]) cil(g, 0.06 - k * 0.15, 0.06 - k * 0.15, 0.022, 8, d, 0, y + k, 0); bola(g, 0.035, d, 0, y + 0.28, 0); for (const s of LADOS) caja(g, 0.09, 0.3, 0.012, col, s * 0.25, 0.1, 0.345);
  },
  maya(g, col) {
    const p = M(0xe6dcba), q2 = M(0xcbbd92), v = M(0x6fae4e), r = M(0xc8382c), n = M(0x35271e), jade = luz(0x25d69a, 0.5);
    for (let i = 0; i < 6; i++) { const w = 1.36 - i * 0.18; talud(g, w, w, w - 0.08, w - 0.08, 0.15, p, 0, i * 0.17, 0); caja(g, w - 0.04, 0.025, w - 0.04, i % 2 ? q2 : v, 0, i * 0.17 + 0.148, 0); }
    for (let k = 0; k < 4; k++) { const e = en(g, 0, 0, k * Math.PI / 2); for (let i = 0; i < 12; i++) caja(e, 0.28, 0.087 * (i + 1), 0.056, i % 2 ? q2 : p, 0, 0, 0.75 - i * 0.045); for (const s of LADOS) { barra(e, [s * 0.17, 0.05, 0.74], [s * 0.17, 1.06, 0.24], 0.04, 0.04, q2, 4); if (!k) caja(e, 0.1, 0.1, 0.14, jade, s * 0.17, 0, 0.77); } }
    caja(g, 0.44, 0.22, 0.4, p, 0, 1.03, 0); caja(g, 0.5, 0.07, 0.46, r, 0, 1.25, 0); talud(g, 0.4, 0.32, 0.34, 0.2, 0.12, p, 0, 1.32, 0); for (let i = -1; i <= 1; i++) caja(g, 0.075, 0.15, 0.02, n, i * 0.13, 1.04, 0.2); caja(g, 0.07, 0.1, 0.02, col, 0, 1.33, 0.14); const o = poner(g, new THREE.OctahedronGeometry(0.075), jade, 0, 1.54, 0); o.scale.y = 1.4;
  },
  india(g, col) {
    const b = M(0xfaf5ea), s = M(0xe3d8c4), d = oro(), n = M(0x6a4a58), r = M(0xd8587a);
    caja(g, 1.3, 0.1, 1.3, s); caja(g, 1.2, 0.05, 1.2, b, 0, 0.1, 0); caja(g, 0.2, 0.02, 0.5, M(0x4fb6d8), 0, 0.15, 0.36);
    caja(g, 0.76, 0.46, 0.76, b, 0, 0.15, -0.06); const f = (q, a, h) => { caja(q, a, h, 0.05, b); caja(q, a * 0.86, h * 0.94, 0.02, s, 0, 0, 0.022); arco(q, a * 0.6, h * 0.8, n, 0, 0, 0.034, 0.012); };
    for (let k = 0; k < 4; k++) { const q = en(g, 0, -0.06, k * Math.PI / 2, 1, 0.15); f(en(q, 0, 0.38), 0.34, 0.56); for (const e of LADOS) for (const y of [0, 0.22]) f(en(q, e * 0.28, 0.375, 0, 1, y), 0.15, 0.2); }
    cil(g, 0.23, 0.25, 0.14, 10, b, 0, 0.61, -0.06); cil(g, 0.255, 0.255, 0.03, 10, r, 0, 0.7, -0.06); bulbo(g, 0.29, 0.5, d, 0, 0.74, -0.06); cil(g, 0.01, 0.012, 0.14, 5, d, 0, 1.22, -0.06);
    for (const x of LADOS) for (const z of LADOS) { cil(g, 0.075, 0.08, 0.1, 8, b, x * 0.27, 0.61, z * 0.27 - 0.06); bulbo(g, 0.09, 0.16, d, x * 0.27, 0.7, z * 0.27 - 0.06); const q = en(g, x * 0.55, z * 0.55, 0, 1, 0.1); cil(q, 0.052, 0.075, 0.86, 8, b); for (const y of [0.3, 0.58, 0.84]) cil(q, 0.085, 0.075, 0.03, 8, y === 0.58 ? col : s, 0, y, 0); cil(q, 0.045, 0.045, 0.08, 8, n, 0, 0.87, 0); bulbo(q, 0.07, 0.15, d, 0, 0.94, 0); }
  },
  orcos(g, col, vivos) {
    const m = M(0x7a5236), m2 = M(0x5e3e28), h = M(0xf0e6cc), f = mat(0x5b5f66, { metalness: 0.4, roughness: 0.5 }), n = M(0x2a1c14);
    const curvo = (q, l, r) => { barra(q, [0, 0, 0], [0, l * 0.22, l * 0.5], r, r * 0.8, h, 6); barra(q, [0, l * 0.22, l * 0.5], [0, l * 0.85, l * 0.62], r * 0.8, r * 0.05, h, 6); };
    talud(g, 1.2, 1.2, 1.05, 1.05, 0.08, M(0x8a6a48)); torno(g, [[0.52, 0.06], [0.38, 0.32], [0.32, 0.72], [0.36, 1.05], [0.3, 1.05]], m, 0, 0, 0, 9); ronda(g, 9, 0.35, 0.1, q => barra(q, [0, 0, 0.12], [0, 0.95, 0], 0.035, 0.035, m2, 5), 0.35);
    for (const [y, r] of [[0.3, 0.42], [0.64, 0.355], [0.96, 0.39]]) { cil(g, r, r, 0.07, 9, f, 0, y, 0); ronda(g, 9, r, y + 0.035, q => { const p = cono(q, 0.025, 0.08, 4, f); p.rotation.x = Math.PI / 2; p.position.set(0, 0, 0.03); }, 0.35); }
    ronda(g, 6, 0.46, 0.08, q => curvo(q, 0.32, 0.055), 0.52); ronda(g, 7, 0.32, 1.02, q => curvo(q, 0.34, 0.05), 0.45);
    // Calavera sobre la puerta, estandartes y la hoguera de arriba.
    arco(g, 0.2, 0.26, n, 0, 0.06, 0.46, 0.05); const c = en(g, 0, 0.42, 0, 1, 0.47); bola(c, 0.12, h, 0, 0.05, 0); caja(c, 0.13, 0.08, 0.11, h, 0, -0.09, 0.03); for (const s of LADOS) { bola(c, 0.036, n, s * 0.048, 0.04, 0.095); bola(c, 0.017, luz(0xff7a1e, 1.2), s * 0.048, 0.04, 0.125); barra(c, [s * 0.1, 0.08, 0], [s * 0.24, 0.12, 0.02], 0.035, 0.028, h, 6); barra(c, [s * 0.24, 0.12, 0.02], [s * 0.28, 0.27, 0.05], 0.028, 0.002, h, 6); const e = en(g, s * 0.37, 0.2, s * 1.05, 1, 0.42); caja(e, 0.15, 0.34, 0.015, col); }
    cil(g, 0.28, 0.24, 0.09, 9, f, 0, 1.05, 0); const ll = [[0, 0.2, 0.42, 0xff6a1a], [0.09, 0.12, 0.28, 0xff9a2a], [-0.09, 0.12, 0.3, 0xffb030], [0, 0.1, 0.26, 0xffe070]].map(([x, r, a, k], i) => { const q = en(g, x, i === 3 ? 0.08 : 0, 0, 1, 1.1); cono(q, r, a, 6, luz(k, 0.8)); return q; });
    vivos.push(t => ll.forEach((q, i) => { q.scale.y = 1 + Math.sin(t * 8 + i * 2) * 0.13; q.rotation.y = t + i; }));
  },
  muertos(g, col, vivos) {
    const p = M(0x7f7b8b), s = M(0x565264), n = M(0x2b2836), v = luz(0x35e88e, 0.8), h = M(0xe9e1c8);
    const torre = (q, r, a, t) => { cil(q, r * 0.92, r * 1.12, a, 6, p); cil(q, r * 1.2, r * 0.95, 0.06, 6, s, 0, a - 0.02, 0); cono(q, r * 1.18, t, 6, n, 0, a + 0.04, 0); for (let k = 0; k < 3; k++) { const e = en(q, Math.sin(k * 2.094) * r * 0.86, Math.cos(k * 2.094) * r * 0.86, k * 2.094, 1, a * 0.62); arco(e, r * 0.5, a * 0.22, v, 0, 0, 0, 0.05); } };
    talud(g, 1.25, 1.25, 1.05, 1.05, 0.1, s); caja(g, 0.72, 0.42, 0.56, p, 0, 0.1, -0.04); for (let i = -2; i <= 2; i++) caja(g, 0.09, 0.08, 0.57, s, i * 0.155, 0.52, -0.04);
    torre(en(g, 0, -0.1, 0, 1, 0.1), 0.2, 0.92, 0.5); for (const e of LADOS) { torre(en(g, e * 0.42, 0.24, 0, 1, 0.08), 0.13, 0.5, 0.36); torre(en(g, e * 0.38, -0.36, 0, 1, 0.08), 0.12, 0.66, 0.34); for (const z of [0.52, 0.36]) { barra(g, [e * 0.27, 0.08, z], [e * 0.22, 0.36, z + 0.03], 0.035, 0.025, h, 5); barra(g, [e * 0.22, 0.36, z + 0.03], [e * 0.06, 0.5, z + 0.02], 0.025, 0.004, h, 5); } caja(g, 0.1, 0.24, 0.015, col, e * 0.25, 0.22, 0.25); }
    arco(g, 0.22, 0.3, v, 0, 0.1, 0.24, 0.03); caja(g, 0.3, 0.05, 0.16, s, 0, 0.08, 0.36); const c = en(g, 0, 0.27, 0, 1, 0.5); bola(c, 0.095, h, 0, 0.05, 0); caja(c, 0.1, 0.06, 0.08, h, 0, -0.07, 0.03); for (const e of LADOS) { bola(c, 0.03, n, e * 0.037, 0.04, 0.075); bola(c, 0.014, v, e * 0.037, 0.04, 0.1); }
    const cr = [[0, 1.8, 0, 0.13], [-0.42, 1.24, 0.24, 0.055], [0.42, 1.24, 0.24, 0.055]].map(([x, y, z, r]) => { const o = poner(g, new THREE.OctahedronGeometry(r), v, x, y, z); o.scale.y = 1.55; return { o, y }; });
    vivos.push(t => cr.forEach((q, i) => { q.o.rotation.y = t * 0.8 + i; q.o.position.y = q.y + Math.sin(t * 1.6 + i * 2) * 0.03; }));
  },
  elfos(g, col) {
    const cz = M(0xa88a66), c2 = M(0x86694a), hs = [0x4f9f5e, 0x6cb972, 0x8ccf86].map(c => M(c)), b = M(0xf6f5ec), az = M(0x3f8fc4), d = oro(), l = luz(0xffe6a0, 0.7);
    cil(g, 0.76, 0.8, 0.06, 12, M(0x86b06c)); torno(g, [[0.38, 0.04], [0.23, 0.2], [0.18, 0.55], [0.2, 0.85], [0.3, 1.02]], cz, 0, 0, 0, 9); ronda(g, 7, 0.2, 0.05, q => barra(q, [0, 0.16, 0], [0, 0, 0.44], 0.075, 0.012, c2, 5)); ronda(g, 6, 0.14, 0.92, q => barra(q, [0, 0, 0], [0, 0.24, 0.38], 0.07, 0.03, c2, 5), 0.3);
    [[0, 1.42, 0, 0.42], [0.42, 1.24, 0.1, 0.28], [-0.4, 1.26, 0.14, 0.29], [0.1, 1.2, 0.42, 0.26], [0.16, 1.24, -0.42, 0.28], [-0.26, 1.24, -0.34, 0.26], [-0.2, 1.56, 0.12, 0.27], [0.24, 1.58, -0.06, 0.25]].forEach(([x, y, z, r], i) => bola(g, r, hs[i % 3], x, y, z, 0.78));
    // Terrazas con casitas de techo azul y escalera en espiral.
    for (const [y, r, n, e] of [[0.32, 0.4, 5, 0.2], [0.68, 0.36, 4, 0.75]]) { cil(g, r, r * 0.92, 0.035, 12, M(0xd8bd90), 0, y, 0); cil(g, r + 0.012, r + 0.012, 0.016, 12, col, 0, y + 0.03, 0); ronda(g, n, r - 0.05, y + 0.035, q => { cil(q, 0.075, 0.08, 0.12, 7, b); arco(q, 0.045, 0.08, l, 0, 0.01, 0.072, 0.014); cono(q, 0.12, 0.15, 7, az, 0, 0.12, 0); bola(q, 0.014, d, 0, 0.275, 0); }, e); }
    for (let i = 0; i < 9; i++) { const a = 0.5 + i * 0.24; caja(en(g, Math.sin(a) * 0.47, Math.cos(a) * 0.47, a), 0.11, 0.025, 0.14, M(0xd8bd90), 0, 0.05 + i * 0.032, 0); } for (let i = 0; i < 6; i++) bola(g, 0.028, l, Math.cos(i * 1.1) * 0.5, 1.1 + (i % 3) * 0.06, Math.sin(i * 1.1) * 0.5);
  },
};
