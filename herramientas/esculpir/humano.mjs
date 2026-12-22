// Cuerpo humano (y orco, y elfo): cabeza, torso, brazos con manos, piernas, y las prendas que se calcan sobre él. Metros; mira hacia +z.
import { esfera, elip, caps, caja, cilY, plano, contorno, cadena, union, talla, corte, cascara, infla, espejo, cerca, mueve, base, lleva, norm, cruz, punto, rugoso, ruido, paso, mezcla } from './sdf.mjs';
const { sin, cos, abs, max, min, PI, sqrt, atan2, round } = Math;
export const hyp = (a, b) => sqrt(a * a + b * b);

// ---------- Cabeza (unidad propia; en la escena va a escala 0.235)
export const OJO = [0.142, -0.03, 0.292, 0.08];
export function cara({ orco = 0, elfo = 0, mujer = 0, cuello = true } = {}) {
  const o = orco, w = 1 - mujer * 0.1 - elfo * 0.05;
  let f = union(
    elip(0, 0.2, -0.09, 0.365, 0.37, 0.455), elip(0, -0.1, 0.07, 0.285 * w, 0.42, 0.315),
    espejo(caps([0.215 * w + o * 0.075, -0.3, -0.02], [0.075 + o * 0.08, -0.505 - o * 0.03, 0.245 + o * 0.03], 0.09 + o * 0.03 - mujer * 0.012, 0.074 + o * 0.03)), espejo(caps([0.255 * w, -0.05, -0.02], [0.22 * w + o * 0.05, -0.3, 0.0], 0.075, 0.08)),       // mandíbula
    elip(0, -0.525 - o * 0.02, 0.285 + o * 0.05, 0.088 + o * 0.05, 0.068, 0.07),                                                   // mentón
    espejo(caps([0.165, -0.165, 0.265], [0.285, -0.09, 0.09], 0.066, 0.06)),                               // pómulo
    espejo(caps([0.045, 0.075 - o * 0.015, 0.352 + o * 0.03], [0.24, 0.085, 0.235], 0.05 + o * 0.022 - mujer * 0.012, 0.045)), { k: 0.09 });                    // ceja
  f = talla(f, espejo(elip(0.143, -0.032, 0.435, 0.098, 0.06, 0.105)), 0.05);
  f = talla(f, espejo(elip(0.27, -0.33, 0.31, 0.055, 0.11, 0.09)), 0.1);
  // Nariz
  const n = o ? union(caps([0, 0.03, 0.37], [0, -0.13, 0.43], 0.045, 0.06), espejo(esfera(0.06, -0.155, 0.4, 0.048)), { k: 0.05 })
    : union(caps([0, 0.045, 0.362], [0, -0.155, 0.468 - mujer * 0.015], 0.03, 0.036), esfera(0, -0.172, 0.462 - mujer * 0.015, 0.04), espejo(elip(0.045, -0.185, 0.415, 0.03, 0.028, 0.042)), { k: 0.035 });
  f = union(f, n, { k: 0.045 });
  f = talla(f, espejo(esfera(0.024 + o * 0.03, -0.212 + o * 0.015, 0.428 - o * 0.01, 0.015 + o * 0.006)), 0.012);
  // Boca
  f = union(f, elip(0, -0.33, 0.3, 0.13, 0.085, 0.1), { k: 0.06 });
  const lab = mujer ? 1.2 : 1;
  f = union(f, espejo(cadena([[0, -0.304, 0.398, 0.017 * lab], [0.04, -0.301, 0.394, 0.018 * lab], [0.085, -0.316, 0.362, 0.013], [0.115, -0.327, 0.33, 0.006]], 0.01)), espejo(cadena([[0, -0.358, 0.392, 0.022 * lab], [0.05, -0.352, 0.382, 0.019 * lab], [0.1, -0.334, 0.342, 0.008]], 0.01)), { k: 0.016 });
  f = talla(f, espejo(cadena([[0, -0.331, 0.424, 0.007], [0.06, -0.328, 0.405, 0.007], [0.125, -0.336 - o * 0.02, 0.338, 0.009]])), 0.012);
  f = talla(f, espejo(caps([0.082, -0.215, 0.42], [0.15, -0.33, 0.345], 0.008, 0.01)), 0.045);
  if (!o) f = talla(f, caps([0, -0.425, 0.4], [0.0, -0.425, 0.41], 0.03), 0.05);
  // Entrecejo
  f = talla(f, espejo(caps([0.022, 0.045, 0.425 + o * 0.035], [0.03, 0.105, 0.42 + o * 0.03], 0.006)), 0.03);
  // Párpados
  const [ex, ey, ez, er] = OJO, abre = (x, y) => { const dx = (x - ex) / 0.072, dy = y - ey; return max(dy - (0.0155 + mujer * 0.007 - o * 0.004) * (1 - dx * dx * 0.85) + dx * -0.007, -dy - 0.019 * (1 - dx * dx)); };
  const g = f, par = (x, y, z) => { const r = sqrt((x - ex) ** 2 + (y - ey) ** 2 + (z - ez) ** 2); return max(abs(r - er - 0.008) - 0.009, -abre(x, y), ez - z, abs(x - ex) - 0.092); };
  f = (x, y, z) => { x = abs(x); const d = g(x, y, z); if (d > 0.2) return d; const h = max(0.018 - abs(d - par(x, y, z)), 0) / 0.018; return max(min(d, par(x, y, z)) - h * h * 0.0045, -max(sqrt((x - ex) ** 2 + (y - ey) ** 2 + (z - ez) ** 2) - er - 0.002, -9)); };
  // Orejas
  const oreja = elfo || o ? union(talla(mueve(elip(0, 0, 0, 0.028, 0.1, 0.07), [0.345, -0.04, -0.05], [0.2, 0.35, -0.15]), mueve(elip(0.02, 0, 0.01, 0.018, 0.07, 0.045), [0.35, -0.04, -0.045], [0.2, 0.35, -0.15]), 0.015), cadena(o ? [[0.35, 0.0, -0.07, 0.045], [0.44, 0.06, -0.12, 0.035], [0.56, 0.14, -0.17, 0.006]] : [[0.35, 0.02, -0.07, 0.04], [0.385, 0.13, -0.12, 0.03], [0.42, 0.27, -0.19, 0.005]], 0.03), { k: 0.03 })
    : talla(mueve(elip(0, 0, 0, 0.03, 0.098, 0.066), [0.345, -0.06, -0.05], [0.18, 0.35, -0.1]), mueve(elip(0.02, 0.008, 0.012, 0.02, 0.066, 0.038), [0.352, -0.06, -0.045], [0.18, 0.35, -0.1]), 0.015);
  const h = f; f = (x, y, z) => { const a = h(x, y, z), b = oreja(abs(x), y, z), q = max(0.03 - abs(a - b), 0) / 0.03; return min(a, b) - q * q * 0.0075; };
  if (cuello) { const c = union(caps([0, -0.35, -0.12], [0, -1.05, -0.17], 0.225 + o * 0.06 - mujer * 0.05, 0.25 + o * 0.08 - mujer * 0.05), espejo(caps([0.22, -0.28, -0.12], [0.05, -0.98, 0.05], 0.045, 0.05)), { k: 0.08 }), nuez = mujer ? null : esfera(0, -0.72, 0.075, 0.045); f = union(f, nuez ? union(c, nuez, { k: 0.06 }) : c, { k: 0.05 }); }
  return f;
}
// Pelo pegado a la cara: región(x,y,z) negativa donde crece.
const dcurva = pts => (x, y) => { let d = 9; for (let i = 1; i < pts.length; i++) { const [ax, ay, ar] = pts[i - 1], [bx, by, br] = pts[i], ex = bx - ax, ey = by - ay; let t = ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey); t = max(0, min(1, t)); d = min(d, hyp(x - ax - ex * t, y - ay - ey * t) - mezcla(ar, br, t)); } return d; };
export const cejas = (f, { gruesa = 1, enojo = 1 } = {}) => { const c = dcurva([[0.04, 0.056 - 0.014 * enojo, 0.016 * gruesa], [0.12, 0.074, 0.018 * gruesa], [0.2, 0.09, 0.013 * gruesa], [0.265, 0.066, 0.004]]); return (x, y, z) => max(f(x, y, z) - 0.012, (c(abs(x), y)) * 0.8, 0.1 - z); };
const mechas = (x, y, z, n = 46) => sin(atan2(x, z + 0.1) * n + sin(y * 11) * 1.3) * 0.005 + ruido(x * 13, y * 5, z * 13) * 0.012;
export const barba = (f, { largo = 0.12, cand = false } = {}) => {
  const vol = union(elip(0, -0.5 - largo * 0.45, 0.24, cand ? 0.12 : 0.21, 0.14 + largo * 0.6, cand ? 0.12 : 0.17), caps([0, -0.55, 0.28], [0, -0.6 - largo * 1.5, 0.3], cand ? 0.075 : 0.13, 0.02), { k: 0.08 });
  const reg = (x, y) => { x = abs(x); const boca = hyp(x / 1.65, (y + 0.332) * 1.35) - 0.062; return cand ? max(-boca, min(max(x - 0.1, y + 0.41), hyp(x - 0.128, max(0, abs(y + 0.37) - 0.09)) - 0.017)) : max(-boca, y + 0.215 + (0.3 - x) * 0.32 - max(0, x - 0.22) * 2.6); };
  return (x, y, z) => { const p = max(f(x, y, z) - 0.034, reg(x, y), -0.03 - z, -0.62 - y, y + 0.02), q = max(vol(x, y, z), y + 0.41), h = max(0.05 - abs(p - q), 0) / 0.05; return (min(p, q) - h * h * 0.0125 + mechas(x, y, z)) * 0.8; };
};
export const bigote = (f, { largo = 1 } = {}) => union(espejo(cadena([[0.012, -0.262, 0.425, 0.022], [0.07, -0.272, 0.405, 0.026], [0.135, -0.3 - 0.03 * (largo - 1), 0.345, 0.018], [0.175 + 0.02 * largo, -0.29 - 0.12 * (largo - 1), 0.315, 0.005]], 0.012)));
// Pelo corto o base para casco/turbante.
export const peloCorto = (f, linea = 0.27) => (x, y, z) => max(f(x, y, z) - 0.035 + mechas(x, y, z, 30) * 0.8, (z > 0 ? linea - y - abs(x) * 0.25 : -0.32 - y + (z + 0.0) * 0.9) * 0.7, z > -0.02 && y < linea - 0.1 ? 0.05 : -1);

// ---------- Torso desnudo
export function torso({ ancho = 1, orco = 0, mujer = 0 } = {}) {
  const a = ancho, o = orco;
  let f = union(elip(0, 1.32, -0.012, 0.17 * a, 0.2, 0.118 + o * 0.03), elip(0, 1.1, 0, 0.138 * a, 0.17, 0.102 + o * 0.03), elip(0, 0.965, -0.004, 0.158 * a, 0.095, 0.118 + o * 0.02), elip(0, 1.465, -0.02, 0.18 * a, 0.075, 0.09 + o * 0.02), espejo(caps([0.02, 1.545, -0.055], [0.2 * a, 1.475, -0.02], 0.05 + o * 0.02, 0.05 + o * 0.01)), espejo(caps([0.155 * a, 1.36, -0.045], [0.105 * a, 1.13, -0.03], 0.052, 0.04)), { k: 0.06 });
  if (mujer) return union(f, espejo(esfera(0.075, 1.345, 0.085, 0.056)), { k: 0.04 });
  f = union(f, espejo(union(elip(0.082 * a, 1.375, 0.084 + o * 0.03, 0.092 * a, 0.066, 0.04), caps([0.11 * a, 1.4, 0.08], [0.2 * a, 1.45, 0.03], 0.034), { k: 0.04 })), { k: 0.035 });
  const abd = []; for (let i = 0; i < 3; i++) abd.push(elip(0.034 * a, 1.262 - i * 0.063, 0.09 + (i === 1 ? 0.003 : 0) + o * 0.03, 0.036 * a, 0.032, 0.022)); abd.push(elip(0.03, 1.06, 0.088 + o * 0.03, 0.034, 0.055, 0.02));
  f = union(f, espejo(union(...abd)), espejo(caps([0.1 * a, 1.22, 0.045], [0.12 * a, 1.03, 0.04], 0.03, 0.036)), { k: 0.036 });
  f = talla(f, caps([0, 1.42, 0.135 + o * 0.03], [0, 1.02, 0.12 + o * 0.03], 0.003), 0.03);
  return f;
}
// ---------- Manos: x hacia el pulgar, y hacia los dedos, z dorso
export const PUNO = [[[1.25, 1.35, 0.8], [1.3, 1.35, 0.8], [1.3, 1.4, 0.8], [1.25, 1.45, 0.8]], [[0.044, 0.05, -0.022], [0.04, 0.08, -0.05], [0.016, 0.094, -0.064]]];
export const APOYA = [[[0.2, 0.75, 0.35], [0.15, 0.8, 0.4], [0.2, 0.8, 0.4], [0.3, 0.8, 0.4]], [[0.042, 0.045, -0.01], [0.058, 0.078, -0.02], [0.06, 0.1, -0.036]]];
export const SENALA = [[[0.05, 0.06, 0.04], [1.35, 1.5, 0.8], [1.4, 1.5, 0.8], [1.4, 1.5, 0.8]], [[0.04, 0.046, -0.02], [0.034, 0.078, -0.042], [0.008, 0.088, -0.052]]];
export function mano([dobla, pulgar], s = 1.12) {
  const xs = [0.031, 0.0105, -0.0098, -0.0285], L = [[0.042, 0.027, 0.02], [0.047, 0.03, 0.022], [0.044, 0.028, 0.021], [0.035, 0.022, 0.018]], pal = [0.084, 0.088, 0.083, 0.075], fs = [];
  for (let d = 0; d < 4; d++) {
    let p = [xs[d], pal[d], -abs(d - 1.3) * 0.003], a = 0; const ab = (1.4 - d) * 0.04, R = [0.0108, 0.0112, 0.0106, 0.0094][d], seg = [];
    dobla[d].forEach((g, i) => { a += g; const l = L[d][i], q = [p[0] + sin(ab) * l * cos(a), p[1] + cos(a) * l, p[2] - sin(a) * l]; seg.push(caps(p, q, R * (1 - i * 0.08), R * (0.93 - i * 0.09)), esfera(...p, R * (1.07 - i * 0.05))); p = q; });
    fs.push(union(...seg, { k: 0.004 }));
  }
  const palma = union(caja(0.001, 0.048, -0.002, 0.036, 0.04, 0.013, 0.012), caps([0.02, 0.02, -0.01], [0.034, 0.05, -0.016], 0.018), caps([-0.026, 0.02, -0.008], [-0.03, 0.055, -0.008], 0.014), elip(0, 0, 0, 0.027, 0.03, 0.019), { k: 0.02 });
  let p = [0.018, 0.02, -0.006]; const pu = pulgar.map((q, i) => { const c = caps(p, q, 0.0145 - i * 0.0012, 0.0128 - i * 0.0014); p = q; return c; });
  const f = union(union(...fs, { k: 0.0035 }), union(palma, union(...pu, { k: 0.008 }), { k: 0.012 }), { k: 0.008 });
  return (x, y, z) => f(x / s, y / s, z / s) * s;
}
// Marco de la mano que empuña algo a lo largo de `eje` (hacia el pulgar). lado: -1 derecha, 1 izquierda.
export const agarre = (H, C, G, eje, lado, s = 1.12) => { // G: centro del agarre
  eje = norm(eje); let M = G; let B;
  for (let i = 0; i < 6; i++) { const f = norm(M.map((v, k) => v - C[k])), q = punto(f, eje), y = norm(f.map((v, k) => v - eje[k] * q)), z = cruz(eje, y).map(v => v * lado); B = base(eje, y, z); const d = lleva(B, [0, 0, 0], [0.006, 0.096, -0.03], s); M = G.map((v, k) => v - d[k]); }
  return { H, C, M, B };
};
export function brazo({ H, C, M, B }, pose, { gordo = 1, s = 1.12 } = {}) {
  const g = gordo, medio = (a, b, t) => a.map((v, k) => mezcla(v, b[k], t)), lad = H[0] > 0 ? 1 : -1;
  const f = union(elip(H[0] + lad * 0.004, H[1] - 0.012, H[2], 0.066 * g, 0.078 * g, 0.068 * g), caps(H, C, 0.05 * g, 0.039 * g), (() => { const m = medio(H, C, 0.52); return elip(m[0], m[1], m[2] + 0.014, 0.044 * g, 0.075 * g, 0.045 * g); })(), (() => { const m = medio(H, C, 0.42); return elip(m[0], m[1], m[2] - 0.02, 0.042 * g, 0.08 * g, 0.04 * g); })(), { k: 0.035 });
  const m1 = medio(C, M, 0.25), ante = union(caps(C, m1, 0.039 * g, 0.045 * g), caps(m1, medio(C, M, 0.75), 0.045 * g, 0.031 * g), caps(medio(C, M, 0.75), M, 0.031 * g, 0.026 * g), { k: 0.03 });
  const c = lleva(B, M, [0, 0.07, -0.02]);
  return union(union(f, ante, { k: 0.03 }), cerca(mueve(mano(pose, s), M, B), ...c, 0.12 * s), { k: 0.018 });
}
// Prenda tubular sobre el brazo: entre las fracciones a y b del antebrazo (o del brazo, con sup).
export const tubo = ({ H, C, M }, a, b, { e = 0.008, sup = false, g = 1, borde = 0, cola = 0, solo = false } = {}) => {
  const p = sup ? H : C, q = sup ? C : M, d = norm(q.map((v, k) => v - p[k])), L = sqrt(q.reduce((s, v, k) => s + (v - p[k]) ** 2, 0)), r = sup ? [0.056, 0.05, 0.043] : [0.046, 0.044, 0.028];
  return (x, y, z) => { x -= p[0]; y -= p[1]; z -= p[2]; const t = (x * d[0] + y * d[1] + z * d[2]) / L, l = sqrt(max(0, x * x + y * y + z * z - (t * L) ** 2)), R = (t < 0.3 ? mezcla(r[0], r[1], max(0, t) / 0.3) : mezcla(r[1], r[2], min(1, (t - 0.3) / 0.7))) * g + e + cola * max(0, t - a), ab = max(a - t, t - b) * L;
    const c = max(abs(l - R) - 0.0035, ab); if (!borde) return c; const bo = max(abs(l - R) - 0.007, ab, -ab - borde); return solo ? bo : min(c, bo); };
};
// ---------- Piernas
export function piernas({ g = 1, abre = 0.13, pie = true } = {}) {
  const A = [0.088, 0.93, 0], R = [abre, 0.5, 0.035], T = [abre + 0.012, 0.09, -0.015];
  return espejo(union(caps(A, R, 0.08 * g, 0.052 * g), esfera(R[0], R[1], R[2] + 0.008, 0.05 * g), caps(R, T, 0.047 * g, 0.032 * g), elip(R[0] + 0.005, 0.36, -0.005, 0.048 * g, 0.12, 0.05 * g), ...(pie ? [caps([T[0], 0.045, -0.03], [T[0] + 0.02, 0.03, 0.13], 0.04, 0.03)] : []), { k: 0.04 }));
}
export const greba = ({ e = 0.01, g = 1, abre = 0.13, y0 = 0.12, y1 = 0.56 } = {}) => { const p = infla(piernas({ g, abre, pie: false }), e); return (x, y, z) => { const d = p(x, y, z), r = max(y0 - y, y - y1 - 0.03 * cos((abs(x) - abre) * 40), -z - 0.012); return max(min(max(abs(d) - 0.004, r), max(abs(d) - 0.0085, r, -r - 0.012), max(abs(d) - 0.008, r, abs(abs(x) - abre - 0.004) - 0.004, 0.15 - y)), -y); }; };

// ---------- Prendas de cintura
export const banda = (cy, rx, rz, alto, e = 0.006, borde = 0) => (x, y, z) => { const k = sqrt((x / rx) ** 2 + (z / rz) ** 2), d = (k - 1) * min(rx, rz), v = abs(y - cy) - alto, c = max(abs(d) - e, v) - 0.0015; return borde ? min(c, max(abs(d) - e - 0.004, v, -v - borde) - 0.001) : c; };
// Pollera: cono elíptico con tablas. r(t) => [rx, rz], t de 0 arriba a 1 abajo.
export const pollera = (y0, y1, r, { n = 24, amp = 0.007, e = 0.004, abre = null, onda = 0.4, filoso = 0 } = {}) => (x, y, z) => {
  const t = max(0, min(1, (y0 - y) / (y0 - y1))), [rx, rz] = r(t), a = atan2(x / rx, z / rz), k = sqrt((x / rx) ** 2 + (z / rz) ** 2), w = a * n + sin(a * 3 + t * 2) * onda, s = filoso ? (2 / PI) * Math.asin(sin(w)) : sin(w);
  let d = max(abs((k - 1) * min(rx, rz) - s * amp * (0.35 + t)) - e, y - y0, y1 - y); if (abre) d = max(d, abre(a, t) * 0.12); return d * 0.8;
};
// Tiras que cuelgan alrededor de la cintura.
export const tiras = (y0, y1, r, { n = 20, ancho = 0.02, e = 0.004, desde = -PI, hasta = PI, punta = 0.015, nervio = 0 } = {}) => { const s = 2 * PI / n; return (x, y, z) => {
  const t = max(0, min(1, (y0 - y) / (y0 - y1))), [rx, rz] = r(t), q = rz / rx, zz = z / q, a = atan2(x, zz), R = hyp(x, zz); let i = round(a / s); i = max(Math.ceil(desde / s), min(Math.floor(hasta / s), i)); const b = a - i * s, lx = R * sin(b), lz = R * cos(b) - rx - ((i & 1) ? 0.0035 : 0);
  const w = ancho * (0.9 + 0.25 * t), bajo = y1 - y + abs(lx) * (punta / ancho); return (max(abs(lz) - e - nervio * paso(0.004, 0.0015, abs(lx)), abs(lx) - w, y - y0, bajo) - 0.0012) * 0.75; }; };
export const tachas = (y, r, { n = 20, rad = 0.0065, desde = -PI, hasta = PI, sale = 0.005 } = {}) => { const s = 2 * PI / n, fs = [], [rx, rz] = r; for (let i = Math.ceil(desde / s); i <= hasta / s; i++) { if (i === -n / 2) continue; const a = i * s; fs.push(esfera(sin(a) * (rx + sale), y, cos(a) * (rz + sale * 0.8), rad)); } return union(...fs); };
// Paño que cuelga adelante. perfil: lista [y, medio ancho]; curva alrededor del cuerpo.
export const panel = (pts, z, { curva = 2.5, e = 0.005, cx = 0, borde = 0, solo = false, pliegue = 0 } = {}) => { const P = [...pts.map(([y, w]) => [w, y]), ...pts.slice().reverse().map(([y, w]) => [-w, y])], c = contorno(P, 0, 1); return (x, y, zz) => { x -= cx; const d = c.d2(x, y); if (d > 0.08) return d; const q = zz - (typeof z === 'function' ? z(y) : z) + x * x * curva - pliegue * sin(x * 90), a = max(d, abs(q) - e); if (!borde) return a - 0.001; const b = max(d, -d - borde, abs(q) - e - 0.003) - 0.001; return solo ? b : min(a, b); }; };
export const cruzada = (a, b, cuerpo, e, ancho) => { const d = norm(b.map((v, k) => v - a[k])), n = norm(cruz(d, [0, 0, 1])), o = punto(a, n); return (x, y, z) => { const c = cuerpo(x, y, z) - e, l = abs(x * n[0] + y * n[1] + z * n[2] - o) - ancho; return max(abs(c) - 0.0045, l, 0.93 - y, y - 1.6); }; };
// Recorta la capa que está a distancia e del cuerpo; reg negativo adentro.
export const chapa = (cuerpo, e, reg, { gr = 0.004, borde = 0, solo = false, alto = 0.004 } = {}) => (x, y, z) => { const d = cuerpo(x, y, z) - e, r = reg(x, y, z); const c = max(abs(d) - gr, r); if (!borde) return c; const b = max(abs(d) - gr - alto, r, -r - borde); return solo ? b : min(c, b); };
export const zapato = ({ abre = 0.13, alto = 0.3, g = 1 } = {}) => espejo(union(corte(infla(piernas({ g, abre, pie: false }), 0.012), (x, y, z) => y - alto), caps([abre + 0.012, 0.045, -0.035], [abre + 0.035, 0.035, 0.14], 0.05, 0.036), { k: 0.03 }));
// Pieza lista para hornear; la caja se busca sola.
export function p(f, h, max_, { ao = 0.06, error, con = [], caja: c = [-0.9, -0.1, -0.7, 1.1, 2.8, 0.8] } = {}) {
  const N = 44, d = [0, 1, 2].map(i => (c[i + 3] - c[i]) / N), R = hyp(hyp(d[0], d[1]), d[2]) * 0.62, mn = [9e9, 9e9, 9e9], mx = [-9e9, -9e9, -9e9];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) { const q = [c[0] + (i + 0.5) * d[0], c[1] + (j + 0.5) * d[1], c[2] + (k + 0.5) * d[2]]; if (f(...q) < R) for (let a = 0; a < 3; a++) { mn[a] = min(mn[a], q[a] - d[a] * 0.6); mx[a] = max(mx[a], q[a] + d[a] * 0.6); } }
  const box = [...mn.map((v, i) => max(v, c[i]) - h), ...mx.map((v, i) => min(v, c[i + 3]) + h)];
  return { f, caja: box, h, max: max_, ao, error: error ?? h * 0.35, entorno: con.length ? union(f, ...con) : f };
}
export const CAB = { caja: [-1.2, -1.1, -1.2, 1.2, 2.2, 1.2] };
// Poses de brazos. DER empuña el arma cruzada adelante; ESC apoya la mano en un escudo; las de asta cierran sobre un palo vertical en (-0.2, 0.27).
export const ARMA = { c: [-0.235, 0.9, 0.2], eje: norm([0.72, -0.6, 0.34]) };
export const DER = agarre([-0.245, 1.465, 0], [-0.375, 1.195, -0.05], ARMA.c, ARMA.eje, -1);
export const ESCUDO = (() => { const M = [0.45, 1.05, 0.2], y = norm([0.12, -0.3, 0.9]), z = norm(cruz([-1, 0.02, 0.14], y)); return { H: [0.245, 1.465, 0], C: [0.375, 1.215, 0], M, B: base(cruz(y, z), y, z) }; })();
export const ASTA1 = agarre([-0.245, 1.465, 0], [-0.42, 1.27, 0.04], [-0.2, 1.47, 0.27], [0, 1, 0], -1), ASTA2 = agarre([0.245, 1.465, 0], [0.3, 1.2, 0.1], [-0.2, 1.14, 0.27], [0, 1, 0], 1);
export const asta2 = o => union(brazo(ASTA1, PUNO, o), brazo(ASTA2, PUNO, o));
export const enAsta = f => (x, y, z) => min(f(ASTA1)(x, y, z), f(ASTA2)(x, y, z));
// Pone un arma (hoja hacia +x local) en la mano derecha. giro: vuelta sobre su eje.
export const empuna = (f, giro = 0.9, c = ARMA.c, eje = ARMA.eje) => { const y0 = norm([0, 1, 0].map((v, k) => v - eje[k] * eje[1])), z0 = cruz(eje, y0), y = y0.map((v, k) => v * cos(giro) + z0[k] * sin(giro)), z = cruz(eje, y); return mueve(f, c, base(eje, y, z)); };
// Hoja recta: contorno [x, medio ancho] con filo en rombo y canal.
export const espada = (perfil, { e = 0.0068, canal = 0, xc = 0.6 } = {}) => { const P = [...perfil.map(([x, w]) => [x, w]), ...perfil.slice().reverse().filter(([, w]) => w > 0).map(([x, w]) => [x, -w])], c = contorno(P, 0, 1); return (x, y, z) => { const d = c.d2(x, y); if (d > 0.05) return d; const g = e * min(1, max(0, -d) / 0.02) + 0.0006 - canal * paso(0.009, 0.005, abs(y)) * paso(xc, xc - 0.06, x); return max(d, (abs(z) - g) * 0.9); }; };
export const mangoRecto = (r = 0.0145, l = 0.075) => (x, y, z) => { const a = atan2(z, y); return max(hyp(y, z) - r - 0.0014 * sin(x * 400 + a), abs(x) - l) * 0.8; };
// Tela envuelta al cuello, en vueltas.
export const envuelta = (vueltas) => union(...vueltas.map(([cy, R, r, inc, fase = 0]) => (x, y, z) => { const a = atan2(x, z), k = sqrt(x * x + (z * 1.12) ** 2), yy = cy + cos(a) * inc + sin(a * 2 + fase) * 0.007, rr = r * (1 + 0.17 * sin(a * 8 + fase + (y - cy) * 55)); return (sqrt((k - R) ** 2 + ((y - yy) * 0.8) ** 2) - rr) * 0.72; }), { k: 0.008 });
export const disco = (c, r, e, rot = [0, 0, 0]) => mueve(union((x, y, z) => max(hyp(x, y) - r, abs(z) - e) - 0.002, (x, y, z) => hyp(hyp(x, y) - r, z - e * 0.6) - e * 0.8, elip(0, 0, 0, r * 0.62, r * 0.62, e * 2.2)), c, rot);
// Tiras sueltas alrededor del brazo, desde el hombro; con tacha, solo los remaches.
export const tirasBrazo = ({ H, C }, { n = 9, a = 0.05, b = 0.55, w = 0.019, e = 0.024, cola = 0.06, tacha = false } = {}) => { const v = C.map((q, k) => q - H[k]), L = hyp(hyp(v[0], v[1]), v[2]), d = norm(v), n1 = norm(cruz(d, [0, 0, 1])), n2 = cruz(d, n1), s = 2 * PI / n; return (x, y, z) => { const q = [x - H[0], y - H[1], z - H[2]], t = punto(q, d) / L, l = sqrt(max(0, q[0] ** 2 + q[1] ** 2 + q[2] ** 2 - (t * L) ** 2)), R = 0.054 + e + cola * max(0, t), an = atan2(punto(q, n2), punto(q, n1)), an2 = an - s * round(an / s), lx = l * sin(an2); return tacha ? hyp(hyp(l - R - 0.004, lx), (t - b + 0.07) * L) - 0.0085 : (max(abs(l - R) - 0.0038, abs(lx) - w, (a - t) * L, (t - b) * L + abs(lx) * 0.6) - 0.001) * 0.8; }; };
// Hoja de contorno libre: lista [x, y, medio ancho] por el eje.
export const hojaCurva = (eje, e = 0.007) => { const n = eje.map(([x, y], i) => { const a = eje[max(0, i - 1)], b = eje[min(eje.length - 1, i + 1)], l = hyp(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), P = [...eje.map(([x, y, w], i) => [x + n[i][0] * w, y + n[i][1] * w]), ...eje.map(([x, y, w], i) => [x - n[i][0] * w, y - n[i][1] * w]).reverse()], c = contorno(P, 0, 1); return (x, y, z) => { const d = c.d2(x, y); return d > 0.05 ? d : max(d, (abs(z) - e * min(1, max(0, -d) / 0.018) - 0.0006) * 0.9); }; };
