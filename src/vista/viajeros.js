// Caminantes de los caminos: dos más por imperio, además de la montura y la gente a pie de piezas.js.
// Todos miran hacia +x. Cada uno devuelve { grupo, patas, gesto(t) }: las patas las mueve el paso
// y el resto, el gesto. Lo que se mueve tiene que hacerlo solo desde ahí, porque lo quieto se funde.

import * as THREE from 'three';
import { M, poner, caja, cil, cono, cupula } from './modelos.js';
import { mat, luz, oro, en, talud, bola, torno, barra } from './construcciones.js';

const TAU = Math.PI * 2;
const LADOS = [1, -1];
const HUESO = () => M(0xe8dfc6);
const NEGRO = () => M(0x1d1a20);
const ACERO = () => mat(0xc3c8d0, { metalness: 0.5, roughness: 0.4 });
const MADERA = () => M(0x7a5a36);

// ---------- Cuerpos

// Una pata con el eje en la cadera.
function pata(g, patas, x, y, z, r, m, pie = null) {
  const c = en(g, x, z, 0, 1, y);
  barra(c, [0, 0, 0], [0, -y + 0.003, 0], r, r * 0.75, m, 6);
  if (pie) caja(c, r * 2.6, r * 1.1, r * 2, pie, r * 0.5, -y, 0);
  patas.push(c);
  return c;
}
// Persona: piernas, tronco que se inclina, cabeza y dos brazos con el eje en el hombro.
function humano({ piel, ropa = piel, calza = piel, largo = 0.028, ancho = 1, cabeza = true }) {
  const g = new THREE.Group(), patas = [];
  for (const s of LADOS) pata(g, patas, 0, largo, s * 0.007 * ancho, 0.0052, calza, M(0x4a3626));
  const torso = en(g, 0, 0, 0, 1, largo);
  talud(torso, 0.014, 0.019 * ancho, 0.016, 0.027 * ancho, 0.031, ropa, 0, -0.002, 0);
  if (cabeza) bola(torso, 0.0098, piel, 0.001, 0.04, 0, 1.08);
  const brazos = LADOS.map(s => {
    const b = en(torso, 0, s * 0.0165 * ancho, 0, 1, 0.027);
    barra(b, [0, 0, 0], [0.004, -0.024, s * 0.002], 0.0042, 0.0034, piel, 5);
    return b;
  });
  const andar = (t, k = 0.5) => brazos.forEach((b, i) => { b.rotation.z = Math.sin(t * 9 + i * Math.PI) * k; });
  return { grupo: g, patas, torso, brazos, andar };
}
function ojos(g, x, y, z, m, r = 0.0018) { for (const s of LADOS) bola(g, r, m, x, y, s * z); }

function caballo(g, patas, { piel, crin, x = 0, alto = 0.044 }) {
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pata(g, patas, x + a * 0.025, alto, b * 0.01, 0.0055, piel, M(0x2c2420));
  const c = bola(g, 0.021, piel, x, alto + 0.011, 0, 0.82); c.scale.x = 2;
  const cuello = en(g, x + 0.032, 0, 0, 1, alto + 0.016);
  barra(cuello, [-0.006, -0.006, 0], [0.016, 0.034, 0], 0.0125, 0.0085, piel, 7);
  barra(cuello, [0.01, 0.036, 0], [0.036, 0.022, 0], 0.009, 0.006, piel, 7);
  for (const s of LADOS) cono(cuello, 0.003, 0.012, 4, piel, 0.012, 0.042, s * 0.005);
  ojos(cuello, 0.021, 0.034, 0.0075, NEGRO());
  for (let i = 0; i < 4; i++) barra(cuello, [-0.004 + i * 0.005, 0.01 + i * 0.01, 0], [-0.017 + i * 0.005, 0.006 + i * 0.01, 0], 0.005, 0.002, crin, 4);
  const cola = en(g, x - 0.04, 0, 0, 1, alto + 0.018);
  barra(cola, [0, 0, 0], [-0.014, -0.016, 0], 0.005, 0.006, crin, 5); barra(cola, [-0.014, -0.016, 0], [-0.016, -0.036, 0], 0.006, 0.001, crin, 5);
  return { cuello, cola };
}
// Felino: cuerpo bajo y largo, cabeza redonda y cola que ondula.
function felino({ piel, panza, talla = 1 }) {
  const g = new THREE.Group(), patas = [], q = en(g, 0, 0, 0, talla);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pata(q, patas, a * 0.026, 0.03, b * 0.011, 0.0065, piel, panza);
  const c = bola(q, 0.019, piel, 0, 0.036, 0, 0.92); c.scale.x = 2.2; const p = bola(q, 0.016, panza, 0, 0.031, 0, 0.8); p.scale.x = 2;
  const cabeza = en(q, 0.045, 0, 0, 1, 0.049);
  bola(cabeza, 0.0155, piel, 0, 0, 0, 0.95); bola(cabeza, 0.009, panza, 0.012, -0.004, 0, 0.8); bola(cabeza, 0.003, NEGRO(), 0.0205, -0.001, 0);
  for (const s of LADOS) bola(cabeza, 0.0055, piel, -0.002, 0.014, s * 0.0095);
  ojos(cabeza, 0.0125, 0.005, 0.0065, luz(0xffe04a, 0.6), 0.0023);
  const cola = en(q, -0.04, 0, 0, 1, 0.042);
  barra(cola, [0, 0, 0], [-0.022, 0.012, 0], 0.0045, 0.0038, piel, 5); barra(cola, [-0.022, 0.012, 0], [-0.034, 0.032, 0], 0.0038, 0.003, piel, 5);
  return { grupo: g, patas, q, cabeza, cola, gesto: t => { cabeza.rotation.set(0, Math.sin(t * 1.4) * 0.35, Math.sin(t * 4.5) * 0.06); cola.rotation.set(Math.sin(t * 2.6) * 0.5, 0, Math.sin(t * 1.9) * 0.2); } };
}

export function panda({ talla = 1, sentado = false } = {}) {
  const g = new THREE.Group(), patas = [], q = en(g, 0, 0, 0, talla), bl = M(0xf4f1ea), ng = NEGRO();
  const cabeza = en(q, sentado ? 0.008 : 0.04, 0, 0, 1, sentado ? 0.075 : 0.05);
  bola(cabeza, 0.0205, bl, 0, 0, 0, 0.92); bola(cabeza, 0.0095, bl, 0.016, -0.005, 0, 0.8); bola(cabeza, 0.0035, ng, 0.0245, -0.002, 0);
  for (const s of LADOS) { bola(cabeza, 0.0078, ng, -0.003, 0.018, s * 0.0135); const o = bola(cabeza, 0.0058, ng, 0.0155, 0.004, s * 0.0085, 1.25); o.rotation.x = s * 0.5; bola(cabeza, 0.0017, bl, 0.0208, 0.006, s * 0.0085); }
  const caña = (h, x, y, z, rot) => { const b = en(h, x, z, 0, 1, y); b.rotation.set(rot, 0, 0.5); cil(b, 0.0028, 0.0032, 0.05, 6, M(0x86b04a), 0, -0.025, 0); for (const y2 of [-0.008, 0.01]) cil(b, 0.0038, 0.0038, 0.002, 6, M(0x5f8a34), 0, y2, 0); for (let i = 0; i < 4; i++) barra(b, [0, 0.02, 0], [Math.cos(i * 1.6) * 0.016, 0.034, Math.sin(i * 1.6) * 0.016], 0.0035, 0.0006, M(i % 2 ? 0x5fa83c : 0x7cc04e), 4); };
  if (sentado) {
    bola(q, 0.031, bl, 0, 0.03, 0, 1.05); const f = bola(q, 0.026, ng, 0.001, 0.054, 0, 0.5); f.scale.x = 1.05;
    for (const s of LADOS) { barra(q, [0.012, 0.012, s * 0.018], [0.042, 0.01, s * 0.024], 0.012, 0.0105, ng, 7); bola(q, 0.0105, ng, 0.045, 0.013, s * 0.024, 1.15); }
    const brazos = LADOS.map(s => { const b = en(q, 0.006, s * 0.021, 0, 1, 0.054); barra(b, [0, 0, 0], [0.028, -0.004, -s * 0.007], 0.0095, 0.0075, ng, 7); return b; });
    caña(brazos[0], 0.032, 0, -0.012, 0.9);
    return { grupo: g, patas, gesto: t => { const come = Math.max(0, Math.sin(t * 0.9)); brazos[0].rotation.z = 0.15 + come * (0.45 + Math.sin(t * 9) * 0.08); brazos[1].rotation.z = -0.15 + Math.sin(t * 1.3) * 0.12; cabeza.rotation.set(Math.sin(t * 0.8) * 0.14, Math.sin(t * 0.6) * 0.3 * (1 - come), -come * 0.12 + Math.sin(t * 9) * 0.03 * come); } };
  }
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pata(q, patas, a * 0.022, 0.026, b * 0.014, 0.0095, ng);
  const c = bola(q, 0.025, bl, -0.002, 0.038, 0, 0.95); c.scale.x = 1.55; const f = bola(q, 0.0245, ng, 0.02, 0.039, 0, 0.98); f.scale.x = 0.55; bola(q, 0.006, bl, -0.04, 0.042, 0);
  caña(cabeza, 0.02, -0.008, 0, Math.PI / 2 - 0.2);
  return { grupo: g, patas, gesto: t => { cabeza.rotation.set(Math.sin(t * 4.5) * 0.12, Math.sin(t * 1.1) * 0.25, 0); q.rotation.x = Math.sin(t * 4.5) * 0.07; } };
}

// Varias figuras en fila, como una sola.
function fila(figs, paso) {
  const g = new THREE.Group();
  figs.forEach((f, i) => { f.grupo.position.x = ((figs.length - 1) / 2 - i) * paso; g.add(f.grupo); });
  return { grupo: g, patas: figs.flatMap(f => f.patas), gesto: t => figs.forEach((f, i) => f.gesto(t + i * 0.7)) };
}

// ---------- Egipto

function anubis(col) {
  const piel = M(0x2b2733), lino = M(0xf2ead8), h = humano({ piel, largo: 0.032, ancho: 1.05, cabeza: false }), T = h.torso;
  talud(T, 0.022, 0.028, 0.017, 0.022, 0.017, lino, 0, -0.012, 0); caja(T, 0.004, 0.02, 0.008, col, 0.0115, -0.013, 0); caja(T, 0.0185, 0.004, 0.0245, oro(), 0, 0.004, 0);
  cil(T, 0.0115, 0.0165, 0.005, 10, oro(), 0, 0.026, 0); cil(T, 0.0085, 0.0115, 0.003, 10, col, 0, 0.0305, 0);
  // Cabeza de chacal con tocado.
  barra(T, [0, 0.03, 0], [0, 0.044, 0], 0.006, 0.007, piel, 6); bola(T, 0.0098, piel, 0, 0.046, 0); barra(T, [0.004, 0.046, 0], [0.025, 0.041, 0], 0.0068, 0.003, piel, 6);
  for (const s of LADOS) { barra(T, [-0.001, 0.052, s * 0.005], [-0.004, 0.074, s * 0.0085], 0.0042, 0.0006, piel, 4); caja(T, 0.008, 0.024, 0.004, col, -0.004, 0.024, s * 0.0105); caja(T, 0.0085, 0.003, 0.0045, oro(), -0.004, 0.028, s * 0.0105); }
  caja(T, 0.005, 0.026, 0.022, col, -0.0095, 0.023, 0); ojos(T, 0.007, 0.0485, 0.0066, luz(0xffd23a, 0.9), 0.0019);
  const lanza = en(h.brazos[0], 0.005, 0.003, 0, 1, -0.024); cil(lanza, 0.0018, 0.0018, 0.11, 6, MADERA(), 0, -0.032, 0); torno(lanza, [[0.0005, 0], [0.0055, 0.007], [0.0005, 0.024]], oro(), 0, 0.077, 0, 6);
  return { ...h, gesto: t => { h.brazos[1].rotation.z = Math.sin(t * 9) * 0.4; h.brazos[0].rotation.z = Math.sin(t * 4.5) * 0.07; T.rotation.x = Math.sin(t * 9) * 0.03; } };
}
function carroEgipcio(col) {
  const g = new THREE.Group(), patas = [], c = caballo(g, patas, { piel: M(0xe9dcc4), crin: M(0x3a2a20), x: 0.042 });
  talud(g, 0.03, 0.034, 0.026, 0.029, 0.006, col, 0.04, 0.066, 0); for (const s of LADOS) barra(c.cuello, [0.012, 0.048, 0], [0.004 - s * 0.004, 0.068, s * 0.005], 0.003, 0.0012, s > 0 ? col : M(0x2f7fa0), 4);
  // Carro dorado con el faraón.
  const x = -0.045; barra(g, [x + 0.012, 0.026, 0], [0.045, 0.05, 0], 0.0022, 0.0022, MADERA()); caja(g, 0.036, 0.004, 0.036, MADERA(), x, 0.024, 0);
  for (const s of LADOS) { talud(g, 0.034, 0.003, 0.02, 0.003, 0.026, oro(), x + 0.003, 0.027, s * 0.018); caja(g, 0.02, 0.008, 0.0035, col, x + 0.004, 0.034, s * 0.0185); } talud(g, 0.003, 0.036, 0.003, 0.036, 0.03, oro(), x + 0.019, 0.027, 0);
  const ruedas = LADOS.map(s => { const r = en(g, x, s * 0.025, 0, 1, 0.022); poner(r, new THREE.TorusGeometry(0.0195, 0.0024, 5, 16), oro()); for (let i = 0; i < 3; i++) { const p = caja(r, 0.037, 0.0025, 0.0025, MADERA(), 0, -0.00125, 0); p.rotation.z = (i * Math.PI) / 3; } bola(r, 0.004, col, 0, 0, 0); return r; });
  const f = en(g, x, 0, 0, 1, 0.028), piel = M(0xb9793f); talud(f, 0.018, 0.022, 0.014, 0.018, 0.02, M(0xf2ead8)); talud(f, 0.014, 0.019, 0.015, 0.026, 0.024, piel, 0, 0.02, 0); cil(f, 0.009, 0.0155, 0.005, 10, oro(), 0, 0.04, 0);
  bola(f, 0.0095, piel, 0.001, 0.053, 0, 1.08); talud(f, 0.015, 0.03, 0.013, 0.018, 0.022, col, -0.005, 0.041, 0); cil(f, 0.0075, 0.0095, 0.008, 9, oro(), -0.002, 0.06, 0); torno(f, [[0.006, 0], [0.0085, 0.008], [0.003, 0.02], [0.004, 0.023]], M(0xf4efe4), -0.003, 0.066, 0, 8);
  const br = en(f, 0.002, 0, 0, 1, 0.038); for (const s of LADOS) barra(br, [0, 0, s * 0.013], [0.022, -0.004, s * 0.006], 0.004, 0.0032, piel); for (const s of LADOS) barra(br, [0.022, -0.004, s * 0.006], [0.085, -0.005, s * 0.005], 0.0009, 0.0009, M(0x4a3020), 3);
  return { grupo: g, patas, gesto: t => { ruedas.forEach(r => { r.rotation.z = -t * 6; }); c.cuello.rotation.z = Math.sin(t * 9) * 0.07; c.cola.rotation.x = Math.sin(t * 5) * 0.35; br.rotation.z = Math.sin(t * 9) * 0.08; f.rotation.z = Math.sin(t * 9) * 0.03; } };
}

// ---------- Roma

function gladiador(col) {
  const piel = M(0xd9a679), h = humano({ piel, ancho: 1.12 }), T = h.torso, met = ACERO();
  talud(T, 0.021, 0.027, 0.017, 0.023, 0.014, col, 0, -0.01, 0); caja(T, 0.0185, 0.005, 0.0255, M(0x5a3a22), 0, 0.004, 0); bola(T, 0.0035, oro(), 0.0095, 0.0065, 0); barra(T, [0.0085, 0.028, 0.01], [0.0085, 0.006, -0.009], 0.0018, 0.0018, M(0x5a3a22), 4);
  cupula(T, 0.0118, met, 0, 0.041, 0, 1.1); cil(T, 0.0115, 0.0115, 0.003, 12, met, 0.001, 0.0395, 0).scale.x = 1.35; for (let i = 0; i < 6; i++) caja(T, 0.005, 0.011, 0.003, M(0xc8322b), -0.01 + i * 0.0042, 0.05 + Math.sin((i / 5) * Math.PI) * 0.004, 0); caja(T, 0.002, 0.009, 0.013, met, 0.0095, 0.032, 0);
  bola(T, 0.0085, met, 0, 0.029, 0.0185, 0.8);
  const tri = en(h.brazos[0], 0.005, 0.003, 0, 1, -0.024); tri.rotation.z = -0.2; cil(tri, 0.0017, 0.0017, 0.1, 6, MADERA(), 0, -0.03, 0); caja(tri, 0.017, 0.0025, 0.0025, met, 0, 0.069, 0); for (const x of [-0.0075, 0, 0.0075]) cono(tri, 0.002, 0.018, 4, met, x, 0.07, 0);
  const esc = en(h.brazos[1], 0.004, -0.0065, 0, 1, -0.018); esc.rotation.x = -Math.PI / 2; cil(esc, 0.0165, 0.0165, 0.003, 14, col, 0, 0, 0); cil(esc, 0.0175, 0.0175, 0.0018, 14, met, 0, 0, 0); cupula(esc, 0.005, met, 0, 0.003, 0);
  return { ...h, gesto: t => { const g = Math.max(0, Math.sin(t * 0.9) * 3 - 2); h.brazos[0].rotation.z = Math.sin(t * 9) * 0.12 + g * 1.7; h.brazos[1].rotation.z = -Math.sin(t * 9) * 0.25; T.rotation.x = Math.sin(t * 9) * 0.05; } };
}
function leon(col) {
  const f = felino({ piel: M(0xd9a14a), panza: M(0xf0d09a), talla: 1.12 }), mel = [M(0x8a4a1e), M(0xa85e26)];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; bola(f.cabeza, 0.0098, mel[i % 2], -0.007, Math.cos(a) * 0.0145, Math.sin(a) * 0.0145); } bola(f.cabeza, 0.0165, mel[0], -0.013, -0.003, 0);
  bola(f.cola, 0.0065, mel[0], -0.036, 0.036, 0, 1.3); talud(f.q, 0.026, 0.037, 0.024, 0.03, 0.007, col, -0.004, 0.051, 0); cil(f.q, 0.0145, 0.0155, 0.005, 10, oro(), 0.031, 0.04, 0);
  const q = en(f.cabeza, 0.008, 0, 0, 1, -0.009); talud(q, 0.011, 0.01, 0.01, 0.009, 0.004, M(0xf0d09a), 0.004, -0.003, 0); for (const s of LADOS) cono(q, 0.0011, 0.005, 4, HUESO(), 0.0075, 0.001, s * 0.003);
  return { ...f, gesto: t => { f.gesto(t); const r = Math.max(0, Math.sin(t * 0.8) * 4 - 3); q.rotation.z = -r * 0.6; f.cabeza.rotation.z = r * 0.35; } };
}

// ---------- China

function dragonDanza(col) {
  const g = new THREE.Group(), rojo = M(0xc8322b), piel = M(0xe6c498), or = oro();
  const gente = [0.056, 0, -0.056].map((x, i) => { const h = humano({ piel, ropa: rojo, calza: M(0x2a211a) }); caja(h.torso, 0.0165, 0.004, 0.024, col, 0, 0.004, 0); cupula(h.torso, 0.0102, NEGRO(), 0, 0.042, 0, 0.8); h.brazos.forEach(b => { b.rotation.z = 2.7; }); h.grupo.position.x = x; g.add(h.grupo); const v = en(g, x + 0.006, 0, 0, 1, 0.05); cil(v, 0.0015, 0.0015, 0.038, 5, MADERA()); return { ...h, v, i }; });
  const onda = (x, t) => 0.093 + Math.sin(t * 4 + x * 48) * 0.0105;
  const N = 11, xs = Array.from({ length: N }, (_, i) => 0.052 - i * 0.0135);
  const seg = xs.map((x, i) => { const s = en(g, x, 0, 0, 1, onda(x, 0)), r = 0.0125 * (1 - Math.max(0, i - 7) * 0.17); const b = bola(s, r, i % 2 ? col : rojo, 0, 0, 0, 0.92); b.scale.x = 1.05; cono(s, r * 0.42, r * 0.95, 4, or, 0, r * 0.75, 0); if (i === N - 1) for (const q of [-0.5, 0, 0.5]) barra(s, [0, 0, 0], [-0.018, 0.01, q * 0.018], 0.003, 0.0006, or, 4); return s; });
  const c = en(g, 0.068, 0, 0, 1, 0.1); talud(c, 0.026, 0.024, 0.021, 0.019, 0.015, col, 0, -0.005, 0); talud(c, 0.016, 0.019, 0.013, 0.015, 0.008, rojo, 0.017, -0.004, 0);
  for (const s of LADOS) { bola(c, 0.0048, M(0xf8f4e8), 0.009, 0.011, s * 0.0085); bola(c, 0.0023, NEGRO(), 0.0128, 0.0118, s * 0.0088); barra(c, [-0.004, 0.009, s * 0.007], [-0.02, 0.025, s * 0.012], 0.0028, 0.0008, or, 4); barra(c, [0.024, 0, s * 0.008], [0.031, -0.004, s * 0.021], 0.0012, 0.0005, or, 4); bola(c, 0.0022, NEGRO(), 0.0255, 0.004, s * 0.004); }
  for (let i = 0; i < 5; i++) { const a = -1.2 + i * 0.6; barra(c, [-0.01, 0.002, 0], [-0.02, 0.004 + Math.cos(a) * 0.017, Math.sin(a) * 0.021], 0.004, 0.0008, i % 2 ? or : rojo, 4); }
  const man = en(c, 0.01, 0, 0, 1, -0.006); talud(man, 0.02, 0.016, 0.02, 0.018, 0.0045, rojo, 0.006, -0.004, 0); barra(man, [0.014, -0.003, 0], [0.016, -0.018, 0], 0.004, 0.0006, M(0xf4efe4), 4);
  return { grupo: g, patas: gente.flatMap(h => h.patas), gesto: t => { seg.forEach((s, i) => { s.position.y = onda(xs[i], t); s.position.z = Math.sin(t * 3 + i * 0.55) * 0.005; }); c.position.y = onda(0.068, t) + 0.007; c.rotation.set(Math.sin(t * 3) * 0.18, 0, Math.cos(t * 4 + 3.2) * 0.2); man.rotation.z = -0.15 - Math.max(0, Math.sin(t * 7)) * 0.35; gente.forEach(({ torso, v, i }) => { const x = [0.056, 0, -0.056][i]; v.position.y = onda(x, t) - 0.043; torso.rotation.x = Math.sin(t * 4 + i) * 0.08; }); } };
}

// ---------- Mayas

function jaguar(col) {
  const f = felino({ piel: M(0xe0a63c), panza: M(0xf6e6c0), talla: 1.08 }), man = M(0x3a2410);
  for (let i = 0; i < 22; i++) { const u = ((i * 0.618) % 1) * 2 - 1, a = 0.25 + ((i * 0.37) % 1) * 2.7 - 0.05, r = Math.sqrt(1 - u * u * 0.85); bola(f.q, 0.0031, man, u * 0.038, 0.036 + Math.sin(a) * 0.0172 * r, Math.cos(a) * 0.0185 * r, 0.7); }
  for (const [y, z] of [[0.013, 0], [0.011, 0.006], [0.011, -0.006]]) bola(f.cabeza, 0.0022, man, 0.006, y, z); for (const x of [-0.012, -0.024]) cil(f.cola, 0.0048, 0.0048, 0.004, 6, man, x, 0.004 - x * 0.42, 0); bola(f.cola, 0.004, man, -0.034, 0.033, 0);
  // Collar de jade y manto real.
  poner(f.q, new THREE.TorusGeometry(0.0145, 0.0028, 5, 12).rotateY(Math.PI / 2), M(0x2fa37a), 0.032, 0.041, 0); bola(f.q, 0.0045, oro(), 0.044, 0.03, 0); talud(f.q, 0.022, 0.036, 0.02, 0.029, 0.006, col, -0.008, 0.0485, 0);
  return f;
}
function pelotero(col) {
  const piel = M(0xa9683a), h = humano({ piel, ancho: 1.05 }), T = h.torso, jade = M(0x2fa37a);
  talud(T, 0.019, 0.026, 0.019, 0.026, 0.009, M(0xf2ead8), 0, -0.008, 0); poner(T, new THREE.TorusGeometry(0.0135, 0.005, 6, 14).rotateX(Math.PI / 2), col, 0, 0.004, 0); cil(T, 0.009, 0.0125, 0.004, 10, jade, 0, 0.0275, 0);
  cil(T, 0.0105, 0.0105, 0.005, 10, col, 0, 0.0435, 0); const pl = en(T, -0.003, 0, 0, 1, 0.047); for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; barra(pl, [0, 0, 0], [-0.01, Math.cos(a) * 0.028, Math.sin(a) * 0.028], 0.0036, 0.0012, i % 2 ? M(0xd23a2a) : jade, 4); }
  for (const p of h.patas) cil(p, 0.0068, 0.0068, 0.006, 7, col, 0, -0.017, 0);
  // La pelota pica y vuelve a la cadera.
  const pel = en(h.grupo, 0.03, 0, 0, 1, 0.03); bola(pel, 0.0095, M(0x4a3526), 0, 0, 0); for (const r of [0, Math.PI / 2]) poner(pel, new THREE.TorusGeometry(0.0095, 0.0008, 4, 14), M(0x8a6a4a)).rotation.y = r;
  return { ...h, gesto: t => { const u = Math.abs(Math.sin(t * 3)); pel.position.set(0.021 + (1 - u) * 0.022, 0.0095 + u * 0.036, 0); pel.rotation.z = -t * 5; h.andar(t, 0.6); T.rotation.y = Math.sin(t * 3) * 0.25; pl.rotation.z = Math.sin(t * 9) * 0.1; } };
}

// ---------- India

function tigre(col) {
  const f = felino({ piel: M(0xee8425), panza: M(0xfbf0dc), talla: 1.18 }), ry = M(0x261a16);
  for (let i = 0; i < 7; i++) { const x = -0.032 + i * 0.0105, k = Math.sqrt(1 - (x / 0.0445) ** 2); const a = poner(f.q, new THREE.TorusGeometry(0.0186 * k, 0.0017, 4, 12, 2.3), ry, x, 0.036, 0); a.rotation.set(0, Math.PI / 2, 0); a.geometry.rotateZ(0.42); a.scale.y = 0.94; }
  for (const y of [0.0125, 0.0155]) caja(f.cabeza, 0.002, 0.0015, 0.011, ry, 0.004, y - 0.002, 0); for (const s of LADOS) for (const y of [-0.003, 0.001]) caja(f.cabeza, 0.007, 0.0014, 0.002, ry, 0.003, y, s * 0.0148);
  for (const [x, y] of [[-0.008, 0.0045], [-0.018, 0.01], [-0.027, 0.02]]) bola(f.cola, 0.0049, ry, x, y, 0, 0.6); bola(f.cola, 0.0042, ry, -0.034, 0.033, 0);
  poner(f.q, new THREE.TorusGeometry(0.0142, 0.003, 5, 12).rotateY(Math.PI / 2), col, 0.033, 0.041, 0); for (let i = 0; i < 8; i++) bola(f.q, 0.0034, M([0xff9a1f, 0xffc62e][i % 2]), 0.036, 0.041 + Math.cos(i * 0.785) * 0.0165, Math.sin(i * 0.785) * 0.0165);
  return f;
}
function encantador(col) {
  const piel = M(0x9a623a), h = humano({ piel, ropa: M(0xf2ead8), calza: M(0xe9dcc0) }), T = h.torso, or = oro();
  talud(T, 0.02, 0.026, 0.016, 0.022, 0.012, M(0xe9dcc0), 0, -0.01, 0); caja(T, 0.0175, 0.005, 0.0245, col, 0, 0.004, 0); barra(T, [0.009, 0.028, 0.011], [0.009, 0.006, -0.009], 0.0028, 0.0028, col, 4);
  bola(T, 0.0125, col, -0.001, 0.05, 0, 0.62); bola(T, 0.0085, col, -0.001, 0.056, 0, 0.6); bola(T, 0.0024, luz(0xff4a8a, 0.6), 0.011, 0.051, 0); talud(T, 0.004, 0.01, 0.004, 0.008, 0.007, M(0xf4f0e8), 0.0085, 0.029, 0);
  // Flauta con las dos manos adelante.
  h.brazos.forEach((b, i) => { b.rotation.z = 1.35; b.rotation.y = LADOS[i] * 0.45; }); barra(T, [0.0095, 0.036, 0], [0.036, 0.023, 0], 0.0018, 0.0022, MADERA()); bola(T, 0.0042, or, 0.021, 0.0305, 0);
  // Canasto a la espalda, con la cobra que baila.
  const cn = en(h.grupo, -0.027, 0, 0, 1, 0.026); torno(cn, [[0.0105, 0], [0.0155, 0.009], [0.0145, 0.02], [0.0115, 0.023]], M(0xc7a05a), 0, 0, 0, 10); cil(cn, 0.016, 0.016, 0.003, 10, col, 0, 0.0095, 0); barra(cn, [0.012, 0.018, 0], [0.026, 0.032, 0], 0.0018, 0.0018, M(0x5a3a22), 4);
  const verde = M(0x4f8f3e), tramos = []; let p = cn; for (let i = 0; i < 4; i++) { p = en(p, 0, 0, 0, 1, i ? 0.0125 : 0.018); barra(p, [0, 0, 0], [0, 0.0135, 0], 0.0046 - i * 0.0005, 0.0043 - i * 0.0005, i % 2 ? M(0x6fae4a) : verde, 6); tramos.push(p); }
  const cap = bola(p, 0.0095, verde, -0.001, 0.013, 0, 1.1); cap.scale.x = 0.4; bola(p, 0.0046, verde, 0.0035, 0.021, 0, 0.8); ojos(p, 0.0065, 0.0225, 0.0025, luz(0xff3a2a, 0.9), 0.0012); caja(p, 0.006, 0.0008, 0.0012, M(0xd23a2a), 0.0095, 0.0195, 0);
  return { ...h, gesto: t => { tramos.forEach((s, i) => { s.rotation.x = Math.sin(t * 2.4 - i * 0.8) * 0.3; s.rotation.z = Math.cos(t * 1.7 - i * 0.7) * 0.12; }); T.rotation.x = Math.sin(t * 2.4) * 0.12; } };
}

// ---------- Orcos

function huargo(col) {
  const g = new THREE.Group(), patas = [], piel = M(0x4a4650), osc = M(0x2e2b34), cuero = M(0x5a3a22);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pata(g, patas, a * 0.029, 0.034, b * 0.013, 0.007, osc, piel);
  const c = bola(g, 0.0225, piel, 0, 0.044, 0, 0.9); c.scale.x = 2; bola(g, 0.023, osc, 0.021, 0.05, 0, 0.9); for (let i = 0; i < 6; i++) cono(g, 0.0055, 0.015, 4, osc, 0.032 - i * 0.012, 0.06 - i * 0.0012, 0).rotation.z = 0.5;
  const cab = en(g, 0.048, 0, 0, 1, 0.057); talud(cab, 0.026, 0.024, 0.02, 0.018, 0.021, piel, 0, -0.01, 0); talud(cab, 0.022, 0.014, 0.019, 0.011, 0.01, piel, 0.018, -0.007, 0); bola(cab, 0.0033, NEGRO(), 0.029, 0.001, 0); for (const s of LADOS) cono(cab, 0.0045, 0.016, 4, osc, -0.005, 0.009, s * 0.008); ojos(cab, 0.0105, 0.005, 0.0082, luz(0xffb01a, 1), 0.0024);
  const man = en(cab, 0.008, 0, 0, 1, -0.008); talud(man, 0.024, 0.012, 0.024, 0.011, 0.0045, osc, 0.009, -0.005, 0); for (const s of LADOS) for (const x of [0.009, 0.017]) cono(man, 0.0013, 0.007, 4, HUESO(), x, -0.001, s * 0.0045);
  const cola = en(g, -0.043, 0, 0, 1, 0.05); barra(cola, [0, 0, 0], [-0.024, -0.013, 0], 0.0058, 0.0085, osc, 6); barra(cola, [-0.024, -0.013, 0], [-0.037, -0.026, 0], 0.0085, 0.0008, osc, 6);
  // Goblin jinete con lanza y banderín.
  talud(g, 0.028, 0.044, 0.024, 0.034, 0.008, cuero, -0.006, 0.058, 0); caja(g, 0.014, 0.0045, 0.045, col, -0.006, 0.0625, 0);
  const j = en(g, -0.006, 0, 0, 1, 0.066), vd = M(0x6fae3a); talud(j, 0.015, 0.02, 0.013, 0.023, 0.02, col); for (const s of LADOS) barra(j, [0, 0.002, s * 0.009], [0.009, -0.016, s * 0.022], 0.0045, 0.0035, vd); bola(j, 0.0112, vd, 0.002, 0.029, 0, 0.88); for (const s of LADOS) barra(j, [0, 0.031, s * 0.008], [-0.006, 0.038, s * 0.029], 0.0048, 0.0005, vd, 5); barra(j, [0.011, 0.029, 0], [0.021, 0.026, 0], 0.003, 0.0012, M(0x4c8227), 5); ojos(j, 0.011, 0.032, 0.0045, luz(0xffe23a, 0.8), 0.0022); cupula(j, 0.0112, ACERO(), 0.001, 0.032, 0, 0.75); cono(j, 0.0028, 0.01, 5, HUESO(), 0.001, 0.0395, 0);
  const br = en(j, 0, 0.013, 0, 1, 0.017); barra(br, [0, 0, 0], [0.013, -0.004, 0.005], 0.0035, 0.003, vd); const l = en(br, 0.013, 0.006, 0, 1, -0.004); l.rotation.z = -0.35; cil(l, 0.0016, 0.0016, 0.085, 5, MADERA(), 0, -0.022, 0); cono(l, 0.0038, 0.015, 4, ACERO(), 0, 0.062, 0); caja(l, 0.018, 0.012, 0.0012, col, -0.0105, 0.046, 0);
  return { grupo: g, patas, gesto: t => { cab.rotation.set(0, Math.sin(t * 1.3) * 0.25, Math.sin(t * 9) * 0.06); man.rotation.z = -0.12 - Math.max(0, Math.sin(t * 2.2)) * 0.4; cola.rotation.x = Math.sin(t * 6) * 0.4; j.rotation.z = Math.sin(t * 9) * 0.09; br.rotation.z = Math.max(0, Math.sin(t * 1.4) * 3 - 2) * 0.9; } };
}
function trol(col) {
  const piel = M(0x7d8f7a), osc = M(0x5f705e), g = new THREE.Group(), patas = [];
  for (const s of LADOS) { const p = pata(g, patas, -0.004, 0.035, s * 0.014, 0.011, piel); bola(p, 0.0105, osc, 0.005, -0.03, 0, 0.55).scale.x = 1.3; }
  const T = en(g, -0.004, 0, 0, 1, 0.034); T.rotation.z = -0.22; talud(T, 0.03, 0.04, 0.03, 0.038, 0.014, M(0x5a3a22), 0, -0.006, 0); caja(T, 0.004, 0.026, 0.018, col, 0.0165, -0.012, 0); bola(T, 0.0245, piel, 0, 0.021, 0, 0.98); const pz = bola(T, 0.0205, M(0x9aab92), 0.0075, 0.016, 0, 0.9); pz.scale.z = 1.05; bola(T, 0.026, piel, -0.004, 0.038, 0, 0.72).scale.z = 1.3;
  for (const [x, y, z] of [[-0.021, 0.046, 0.008], [-0.022, 0.034, -0.01], [-0.015, 0.053, -0.013]]) bola(T, 0.008, M(0x5f9a3c), x, y, z, 0.6); cono(T, 0.0045, 0.014, 5, M(0xd23a2a), -0.018, 0.052, 0.002);
  const cab = en(T, 0.019, 0, 0, 1, 0.05); bola(cab, 0.0135, piel, 0, 0, 0, 0.9); talud(cab, 0.016, 0.019, 0.014, 0.016, 0.009, piel, 0.006, -0.012, 0); bola(cab, 0.0056, osc, 0.0145, -0.0005, 0, 1.1); caja(cab, 0.005, 0.0035, 0.018, osc, 0.01, 0.0045, 0); ojos(cab, 0.0125, 0.0025, 0.0058, luz(0xffc02a, 0.9), 0.0019); for (const s of LADOS) { cono(cab, 0.0021, 0.0095, 4, HUESO(), 0.0135, -0.0045, s * 0.0055); barra(cab, [-0.002, 0.001, s * 0.011], [-0.007, 0.004, s * 0.023], 0.0042, 0.0006, piel, 4); }
  const brazos = LADOS.map(s => { const b = en(T, 0, s * 0.031, 0, 1, 0.041); barra(b, [0, 0, 0], [0.006, -0.028, s * 0.004], 0.0095, 0.008, piel, 7); barra(b, [0.006, -0.028, s * 0.004], [0.016, -0.05, s * 0.002], 0.0085, 0.0095, piel, 7); cil(b, 0.0108, 0.0108, 0.006, 8, col, 0.0085, -0.037, s * 0.003); bola(b, 0.01, osc, 0.017, -0.052, s * 0.002); return b; });
  // Garrote con púas al hombro.
  const m = en(brazos[0], 0.018, 0.002, 0, 1, -0.052); m.rotation.z = -0.85; barra(m, [0, -0.012, 0], [0, 0.062, 0], 0.0045, 0.012, M(0x5a3c24), 7); cil(m, 0.0108, 0.0095, 0.006, 8, M(0x4a4a50), 0, 0.04, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047; barra(m, [Math.cos(a) * 0.01, 0.052, Math.sin(a) * 0.01], [Math.cos(a) * 0.019, 0.055, Math.sin(a) * 0.019], 0.0024, 0.0004, HUESO(), 4); }
  return { grupo: g, patas, gesto: t => { T.rotation.x = Math.sin(t * 4.5) * 0.09; brazos[1].rotation.z = Math.sin(t * 4.5) * 0.45; brazos[0].rotation.z = 0.25 + Math.max(0, Math.sin(t * 0.8) * 3 - 2) * 1.3 + Math.sin(t * 4.5) * 0.08; cab.rotation.set(0, Math.sin(t * 1.1) * 0.35, 0.1); } };
}

// ---------- No muertos

const ALMA = 0x7dffb0;
function parca(col) {
  const g = new THREE.Group(), q = en(g, 0, 0), ng = M(0x25222d), n2 = M(0x35313f);
  // Flota: la túnica se deshilacha antes de tocar el piso.
  torno(q, [[0.0215, 0.012], [0.0165, 0.034], [0.0125, 0.058], [0.0155, 0.068], [0.009, 0.077]], ng, 0, 0, 0, 9); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; barra(q, [Math.cos(a) * 0.019, 0.016, Math.sin(a) * 0.019], [Math.cos(a) * 0.0225 - 0.006, 0.001 + (i % 3) * 0.003, Math.sin(a) * 0.0225], 0.0062, 0.0006, i % 2 ? ng : n2, 4); }
  poner(q, new THREE.TorusGeometry(0.0145, 0.0022, 5, 14).rotateX(Math.PI / 2), col, 0, 0.05, 0); caja(q, 0.003, 0.024, 0.007, col, 0.0165, 0.026, 0);
  const capa = en(q, -0.012, 0, 0, 1, 0.071); talud(capa, 0.004, 0.044, 0.004, 0.025, 0.056, col, -0.004, -0.056, 0);
  const cab = en(q, 0.002, 0, 0, 1, 0.081); bola(cab, 0.0142, ng, -0.002, 0.001, 0, 1.08); barra(cab, [-0.006, 0.008, 0], [-0.021, 0.013, 0], 0.0085, 0.0008, ng, 6); bola(cab, 0.0098, HUESO(), 0.0045, -0.0005, 0, 1.05); caja(cab, 0.007, 0.006, 0.0085, HUESO(), 0.009, -0.0115, 0); for (const s of LADOS) { bola(cab, 0.003, NEGRO(), 0.0125, 0.0005, s * 0.0042); bola(cab, 0.0017, luz(ALMA, 1), 0.0146, 0.0008, s * 0.0042); }
  const br = en(q, 0.002, 0.013, 0, 1, 0.066); barra(br, [0, 0, 0], [0.018, -0.011, 0.003], 0.0062, 0.0075, ng, 6); barra(br, [0.018, -0.011, 0.003], [0.025, -0.012, 0.003], 0.0026, 0.0026, HUESO());
  // La guadaña, más alta que ella.
  const gu = en(br, 0.026, 0.003, 0, 1, -0.012); cil(gu, 0.0019, 0.0021, 0.128, 6, M(0x4a3626), 0, -0.05, 0); barra(gu, [0, -0.012, 0], [0.01, -0.012, 0], 0.0015, 0.0015, M(0x4a3626)); cil(gu, 0.0034, 0.0034, 0.006, 6, col, 0, 0.07, 0);
  const filo = [[0, 0.075], [0.018, 0.077], [0.035, 0.069], [0.047, 0.053]]; for (let i = 0; i < 3; i++) { const h = barra(gu, [...filo[i], 0], [...filo[i + 1], 0], 0.0062 - i * 0.0018, 0.0044 - i * 0.0019, ACERO(), 4); h.scale.z = 0.3; } bola(gu, 0.0026, luz(ALMA, 1), 0, 0.079, 0);
  barra(q, [0.002, 0.066, -0.013], [0.019, 0.05, -0.013], 0.0062, 0.0075, ng, 6); const f = en(q, 0.022, -0.013, 0, 1, 0.045); cil(f, 0.0045, 0.0045, 0.0015, 6, M(0x1c1a22), 0, -0.016, 0); cil(f, 0.0038, 0.0038, 0.009, 6, luz(ALMA, 0.9), 0, -0.0145, 0); cono(f, 0.0058, 0.0055, 6, M(0x1c1a22), 0, -0.0055, 0);
  const almas = [0, 1, 2].map(i => { const s = en(g, 0, 0); bola(s, 0.0032 - i * 0.0004, luz(ALMA, 1), 0, 0, 0, 1.4); return s; });
  return { grupo: g, patas: [], gesto: t => { q.position.y = 0.006 + Math.sin(t * 2.2) * 0.005; q.rotation.z = -0.08 + Math.sin(t * 1.6) * 0.04; capa.rotation.z = -0.3 + Math.sin(t * 3.4) * 0.16; cab.rotation.y = Math.sin(t * 0.9) * 0.45; br.rotation.z = Math.max(0, Math.sin(t * 0.7) * 3 - 2) * 0.75 + Math.sin(t * 2.2) * 0.05; f.rotation.z = Math.sin(t * 3) * 0.35; almas.forEach((s, i) => { const a = t * 1.5 + i * 2.1; s.position.set(Math.cos(a) * 0.031, 0.035 + Math.sin(t * 1.9 + i * 2) * 0.024, Math.sin(a) * 0.031); }); } };
}
function marchaHuesos(col) {
  const uno = i => {
    const h = HUESO(), g = new THREE.Group(), patas = []; for (const s of LADOS) pata(g, patas, 0, 0.028, s * 0.0065, 0.0026, h, h);
    const T = en(g, 0, 0, 0, 1, 0.027); caja(T, 0.008, 0.005, 0.017, h, 0, -0.001, 0); barra(T, [0, 0.002, 0], [0, 0.034, 0], 0.0024, 0.0024, h); for (let j = 0; j < 3; j++) { const r = poner(T, new THREE.TorusGeometry(0.0098 - j * 0.0012, 0.0016, 4, 10).rotateX(Math.PI / 2), h, 0.002, 0.029 - j * 0.0065, 0); r.scale.x = 0.7; }
    const cab = en(T, 0.001, 0, 0, 1, 0.044); bola(cab, 0.0102, h, 0, 0, 0, 0.95); const q = en(cab, 0.003, 0, 0, 1, -0.007); caja(q, 0.009, 0.005, 0.0098, h, 0.002, -0.005, 0); for (const s of LADOS) { bola(cab, 0.0029, NEGRO(), 0.0082, 0.0005, s * 0.004); bola(cab, 0.0014, luz(ALMA, 1), 0.0104, 0.0008, s * 0.004); }
    const brazos = LADOS.map(s => { const b = en(T, 0, s * 0.0125, 0, 1, 0.03); barra(b, [0, 0, 0], [0.003, -0.025, s * 0.002], 0.0021, 0.0018, h); return b; });
    if (i === 0) { cupula(cab, 0.0112, ACERO(), 0, 0.002, 0, 0.85); for (const s of LADOS) barra(cab, [0, 0.006, s * 0.009], [0.002, 0.017, s * 0.018], 0.0026, 0.0005, h, 4); } else if (i === 2) { cil(cab, 0.0112, 0.0118, 0.004, 9, col, 0, 0.003, 0); cil(cab, 0.0085, 0.0112, 0.004, 9, col, 0, 0.007, 0); }
    const d = en(brazos[0], 0.004, 0.002, 0, 1, -0.025);
    if (i === 1) { cil(d, 0.0016, 0.0016, 0.094, 5, M(0x3a3038), 0, -0.02, 0); caja(d, 0.024, 0.026, 0.0014, col, -0.0135, 0.045, 0); bola(d, 0.0048, h, 0, 0.076, 0); } else { d.rotation.z = -1.1; talud(d, 0.005, 0.0016, 0.002, 0.0012, 0.038, ACERO(), 0, 0.003, 0); caja(d, 0.012, 0.0024, 0.003, M(0x5a4632), 0, 0.001, 0); }
    if (i !== 1) { const e = en(brazos[1], 0.004, -0.004, 0, 1, -0.018); e.rotation.x = -Math.PI / 2; cil(e, 0.0135, 0.0135, 0.0028, 10, col, 0, 0, 0); cupula(e, 0.0045, ACERO(), 0, 0.0028, 0); }
    return { grupo: g, patas, gesto: t => { brazos[1].rotation.z = Math.sin(t * 9) * 0.35; brazos[0].rotation.z = i === 1 ? 0.12 : 0.5 + Math.max(0, Math.sin(t * 1.2) * 3 - 1.8) * 0.8; q.rotation.z = -Math.max(0, Math.sin(t * 11)) * 0.3; cab.rotation.set(Math.sin(t * 4.5) * 0.14, Math.sin(t * 0.9) * 0.3, 0); T.rotation.x = Math.sin(t * 9) * 0.07; } };
  };
  return fila([uno(0), uno(1), uno(2)], 0.044);
}

// ---------- Elfos

function unicornio(col) {
  const g = new THREE.Group(), patas = [], c = caballo(g, patas, { piel: M(0xf8f6f8), crin: M(0xc9a2f0), alto: 0.047 }), arco = [0xf2a0d0, 0x9ad0ff, 0xb8f0c0];
  const cu = en(c.cuello, 0.018, 0, 0, 1, 0.038); cu.rotation.z = -0.55; for (let i = 0; i < 4; i++) cil(cu, 0.0026 - i * 0.0006, 0.0031 - i * 0.0006, 0.0075, 6, i % 2 ? luz(0xfff0b0, 0.7) : oro(), 0, i * 0.0072, 0);
  for (let i = 0; i < 4; i++) barra(c.cuello, [-0.002 + i * 0.005, 0.012 + i * 0.01, 0.005], [-0.012 + i * 0.005, -0.002 + i * 0.009, 0.0125], 0.004, 0.001, M(arco[i % 3]), 4); arco.forEach((a, i) => barra(c.cola, [-0.012, -0.012, (i - 1) * 0.004], [-0.02 - i * 0.002, -0.034, (i - 1) * 0.008], 0.0042, 0.0006, M(a), 4));
  talud(g, 0.028, 0.036, 0.024, 0.029, 0.006, col, -0.002, 0.071, 0); for (const s of LADOS) { talud(g, 0.026, 0.0025, 0.026, 0.0025, 0.018, col, -0.002, 0.05, s * 0.0195); caja(g, 0.027, 0.0025, 0.0032, oro(), -0.002, 0.05, s * 0.0195); }
  const br = Array.from({ length: 5 }, (_, i) => { const s = en(g, 0, 0); poner(s, new THREE.OctahedronGeometry(0.0033), luz([0xfff0a0, 0xffb0e0, 0xa0e8ff][i % 3], 0.9)); return s; });
  return { grupo: g, patas, gesto: t => { c.cuello.rotation.z = Math.sin(t * 4.5) * 0.1; c.cola.rotation.x = Math.sin(t * 4) * 0.4; br.forEach((s, i) => { const u = (t * 0.5 + i / 5) % 1; s.position.set(-0.045 - u * 0.038, 0.04 + Math.sin(i * 2.4 + t) * 0.02 + u * 0.012, Math.cos(i * 2.4) * 0.018); s.scale.setScalar(Math.sin(u * Math.PI) + 0.001); }); } };
}
function ent(col) {
  const g = new THREE.Group(), patas = [], cz = M(0x7a5a3c), c2 = M(0x5e4430), hj = [0x5fae5a, 0x4a944a, 0x86cc72].map(c => M(c));
  for (const s of LADOS) { const p = pata(g, patas, 0, 0.034, s * 0.012, 0.0085, cz); for (const [a, b] of [[0.016, 0.004], [0.008, -0.011], [-0.012, 0.004]]) barra(p, [0, -0.026, 0], [a, -0.033, b], 0.0055, 0.0012, c2, 4); }
  const T = en(g, 0, 0, 0, 1, 0.03); torno(T, [[0.0165, 0], [0.0145, 0.016], [0.0155, 0.036], [0.0195, 0.05], [0.008, 0.056]], cz, 0, 0, 0, 8); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5; barra(T, [Math.cos(a) * 0.0155, 0.003, Math.sin(a) * 0.0155], [Math.cos(a + 0.25) * 0.0165, 0.046, Math.sin(a + 0.25) * 0.0165], 0.0024, 0.0016, c2, 4); }
  poner(T, new THREE.TorusGeometry(0.0158, 0.003, 5, 14).rotateX(Math.PI / 2), col, 0, 0.0155, 0); caja(T, 0.003, 0.018, 0.009, col, 0.0165, -0.002, 0);
  // Cara en la corteza, barba de musgo y copa.
  for (const s of LADOS) { bola(T, 0.0037, NEGRO(), 0.0155, 0.04, s * 0.006); bola(T, 0.0023, luz(0xfff07a, 1), 0.0184, 0.0402, s * 0.006); barra(T, [0.0175, 0.0455, s * 0.0025], [0.0165, 0.0475, s * 0.0105], 0.0021, 0.0015, c2, 4); } barra(T, [0.0155, 0.036, 0], [0.024, 0.0335, 0], 0.0033, 0.002, c2); for (let i = -1; i <= 1; i++) barra(T, [0.0165, 0.03, i * 0.0045], [0.0195, 0.015 + Math.abs(i) * 0.004, i * 0.005], 0.0038, 0.0008, hj[i + 1], 4);
  const cp = en(T, 0, 0, 0, 1, 0.056); [[0, 0.012, 0, 0.0205], [0.012, 0.004, 0.012, 0.0135], [-0.013, 0.006, 0.009, 0.014], [0.003, 0.004, -0.0165, 0.0145], [-0.011, 0.007, -0.01, 0.0125]].forEach(([x, y, z, r], i) => bola(cp, r, hj[i % 3], x, y, z, 0.82)); for (let i = 0; i < 6; i++) bola(cp, 0.0034, i % 2 ? col : M(0xffd0ee), Math.cos(i * 1.05) * 0.0195, 0.013 + (i % 3) * 0.004, Math.sin(i * 1.05) * 0.0195);
  const brazos = LADOS.map(s => { const b = en(T, 0, s * 0.0165, 0, 1, 0.043); barra(b, [0, 0, 0], [0.006, -0.018, s * 0.012], 0.0062, 0.0048, cz, 6); barra(b, [0.006, -0.018, s * 0.012], [0.017, -0.035, s * 0.011], 0.0048, 0.0038, cz, 6); for (const d of [-0.005, 0, 0.005]) barra(b, [0.017, -0.035, s * 0.011], [0.023, -0.044, s * 0.011 + d], 0.0022, 0.0006, c2, 4); bola(b, 0.0062, hj[1], 0.005, -0.015, s * 0.0155, 0.7); return b; });
  // Un hada que le revolotea alrededor.
  const ha = en(g, 0, 0), al = [1, -1].map(s => { const a = en(ha, -0.001, 0); const m = poner(a, new THREE.CircleGeometry(0.0068, 8).rotateX(-Math.PI / 2), mat(0xc8f4ff, { side: THREE.DoubleSide, transparent: true, opacity: 0.75 }), 0, 0.002, s * 0.0068); m.castShadow = false; return a; }); bola(ha, 0.0033, luz(0xfff0a0, 1), 0, 0.004, 0); barra(ha, [0, 0.002, 0], [-0.002, -0.006, 0], 0.0026, 0.0008, luz(0xffb0e0, 0.6), 5);
  return { grupo: g, patas, gesto: t => { T.rotation.x = Math.sin(t * 4.5) * 0.08; cp.rotation.z = Math.sin(t * 2) * 0.06; brazos.forEach((b, i) => { b.rotation.z = Math.sin(t * 4.5 + i * Math.PI) * 0.45; }); const a = t * 1.4; ha.position.set(Math.cos(a) * 0.036, 0.072 + Math.sin(t * 2.7) * 0.014, Math.sin(a) * 0.036); ha.rotation.y = -a - Math.PI / 2; al.forEach((w, i) => { w.rotation.x = (i ? 1 : -1) * Math.sin(t * 26) * 0.7; }); } };
}

// ---------- Lista

// talla: cuánto se agrandan para que se distingan en el tablero.
export const VIAJEROS = {
  egipto: [{ id: 'anubis', nombre: 'Guardia de Anubis', talla: 1.15, crear: anubis }, { id: 'carro', nombre: 'Faraón en su carro', talla: 1, crear: carroEgipcio }],
  roma: [{ id: 'gladiador', nombre: 'Gladiador', talla: 1.25, crear: gladiador }, { id: 'leon', nombre: 'León del coliseo', talla: 1.1, crear: leon }],
  china: [{ id: 'dragon', nombre: 'Danza del dragón', talla: 1.05, crear: dragonDanza }, { id: 'panda', nombre: 'Panda', talla: 1.15, crear: col => panda({ col }) }],
  maya: [{ id: 'jaguar', nombre: 'Jaguar', talla: 1.15, crear: jaguar }, { id: 'pelotero', nombre: 'Jugador de pelota', talla: 1.25, crear: pelotero }],
  india: [{ id: 'tigre', nombre: 'Tigre de Bengala', talla: 1.1, crear: tigre }, { id: 'encantador', nombre: 'Encantador de serpientes', talla: 1.2, crear: encantador }],
  orcos: [{ id: 'huargo', nombre: 'Goblin en huargo', talla: 1, crear: huargo }, { id: 'trol', nombre: 'Trol con garrote', talla: 1.1, crear: trol }],
  muertos: [{ id: 'parca', nombre: 'La Parca', talla: 1.05, crear: parca }, { id: 'huesos', nombre: 'Marcha de esqueletos', talla: 1.1, crear: marchaHuesos }],
  elfos: [{ id: 'unicornio', nombre: 'Unicornio', talla: 1.05, crear: unicornio }, { id: 'ent', nombre: 'Ent con un hada', talla: 1.05, crear: ent }],
};
