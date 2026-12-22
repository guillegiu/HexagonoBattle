// El caballero no-muerto: cráneo, esqueleto, armadura oxidada, espada y escudo. Metros; mira hacia +z.
import { esfera, elip, caps, caja, cilY, toro, plano, contorno, cadena, sMin, union, talla, corte, cascara, infla, espejo, cerca, mueve, matriz, base, lleva, norm, cruz, punto, rugoso, ruido, paso, mezcla, TAU } from './sdf.mjs';
const { sin, cos, abs, max, min, PI, sqrt } = Math;

// ---------- Cráneo (unidad propia: del mentón a la coronilla mide cerca de 1.1)
export function craneo() {
  let f = union(
    elip(0, 0.23, -0.1, 0.355, 0.35, 0.45), elip(0, 0.2, 0.1, 0.315, 0.27, 0.27),
    espejo(caps([0.025, 0.045, 0.375], [0.26, 0.115, 0.255], 0.05, 0.052)),            // arco de las cejas
    espejo(caps([0.25, 0.1, 0.25], [0.315, -0.02, 0.2], 0.042, 0.036)),           // borde externo de la órbita
    espejo(caps([0.15, -0.16, 0.31], [0.285, -0.09, 0.215], 0.052, 0.055)),       // pómulo
    { k: 0.09 });
  f = union(f, espejo(caps([0.29, -0.09, 0.2], [0.345, -0.05, -0.06], 0.034, 0.028)), { k: 0.05 }); // arco cigomático
  f = union(f, elip(0, -0.25, 0.215, 0.158, 0.125, 0.165), caps([0, 0.05, 0.375], [0, -0.035, 0.42], 0.036, 0.028), { k: 0.075 }); // maxilar y tabique
  f = talla(f, espejo(mueve(elip(0, 0, 0, 0.108, 0.092, 0.15), [0.15, -0.035, 0.345], [0, 0.25, -0.26])), 0.025);
  f = talla(f, espejo(mueve(elip(0, 0, 0, 0.042, 0.08, 0.15), [0.036, -0.135, 0.42], [0, 0, 0.36])), 0.012);
  f = talla(f, espejo(elip(0.45, 0.06, 0.09, 0.12, 0.17, 0.18)), 0.09);
  f = talla(f, espejo(elip(0.29, -0.27, 0.2, 0.11, 0.115, 0.2)), 0.07);
  f = talla(f, elip(0, -0.28, 0.02, 0.13, 0.14, 0.17), 0.05);
  // Grietas y desgaste
  const g = f, linea = (x, y) => abs(ruido(x * 5 + 3.1, y * 5, 1.7) + ruido(x * 13, y * 13, 4.2) * 0.35);
  f = (x, y, z) => { const d = g(x, y, z); if (abs(d) > 0.05) return d; const v = z > 0 && y > 0.1 ? linea(x, y) : linea(z + 7, y); return d + (1 - paso(0, 0.05, v)) * 0.011 * paso(0.05, 0.2, y) + ruido(x * 16, y * 16, z * 16) * 0.004; };
  return f;
}
const arco = (a, w, d) => [sin(a) * w, cos(a) * d]; // arcada dental: x,z
export function dientes(arriba) {
  const fs = [];
  for (let i = 0; i < 6; i++) {
    const a = 0.15 + i * 0.275, [x, z] = arco(a, 0.137, 0.17), largo = [0.088, 0.08, 0.09, 0.074, 0.066, 0.06][i] * (arriba ? 1 : 0.92), r = [0.0275, 0.024, 0.024, 0.026, 0.027, 0.027][i];
    const y0 = arriba ? -0.315 : -0.485, y1 = arriba ? y0 - largo : y0 + largo, zz = z + (arriba ? 0.205 : 0.19);
    fs.push(mueve((px, py, pz) => { const q = caps([0, y0, 0], [0, y1, 0], r * 0.8, r)(px, py, pz * 1.25); return max(q * 0.85, arriba ? y1 - 0.006 - py : py - y1 - 0.006); }, [x, 0, zz], [0, a, (i % 3 - 1) * 0.04]));
  }
  return espejo(union(...fs, { k: 0.006 }));
}
export function mandibula() {
  let f = espejo(union(caps([0, -0.525, 0.33], [0.1, -0.515, 0.3], 0.05), caps([0.1, -0.515, 0.3], [0.235, -0.43, 0.05], 0.048, 0.043), caps([0.235, -0.43, 0.05], [0.272, -0.13, -0.035], 0.05, 0.03), caps([0.05, -0.56, 0.345], [0.03, -0.55, 0.35], 0.04), { k: 0.06 }));
  f = union(f, espejo(caps([0, -0.475, 0.335], [0.115, -0.47, 0.265], 0.032)), { k: 0.03 });
  return rugoso(f, 15, 0.004, 2);
}
// ---------- Casco (misma unidad que el cráneo)
const NUCA = [0, 0.2, -0.07, 0.425, 0.445, 0.515];
function abierto(x, y, z) { // recorte de la cara: negativo donde va el agujero
  const ax = abs(x), c = 0.265 + 0.03 * paso(-0.1, -0.5, y);
  return max(ax - c, y - 0.185 + ax * 0.08, -z - 0.02);
}
function capa(e) {
  const [cx, cy, cz, a, b, c] = NUCA, dom = elip(cx, cy, cz, a, b, c);
  return (x, y, z) => { const d = y > cy ? dom(x, y, z) : (() => { const k = 1 - (cy - y) * 0.1, k0 = sqrt((x / (a * k)) ** 2 + ((z - cz) / (c * k)) ** 2); return (k0 - 1) * min(a, c) * 0.92; })(); return abs(d) - e; };
}
export function casco() {
  const bajo = (x, y, z) => -0.33 - y - 0.1 * paso(0.05, -0.45, z) * -1 - 0.09 * paso(0.1, 0.3, z);
  const cuerpo = (x, y, z) => { const golpe = ruido(x * 4 + 2, y * 4, z * 4) * 0.012; return max(capa(0.02)(x, y, z) + golpe * 0.7, bajo(x, y, z), -abierto(x, y, z)); };
  const refuerzo = (x, y, z) => { const c = capa(0.036)(x, y, z);
    const banda = max(c, abs(y - 0.225) - 0.05), cresta = max(c, abs(x) - 0.045, 0.2 - y), borde = max(c, -abierto(x, y, z), abierto(x, y, z) - 0.032, bajo(x, y, z), y - 0.2), pie = max(c, bajo(x, y, z), -bajo(x, y, z) - 0.035, -abierto(x, y, z));
    return min(banda, cresta, borde, pie); };
  return union(cuerpo, infla(refuerzo, 0.004), { k: 0.012 });
}
export function remaches() {
  const fs = [], [cx, , cz, a, , c] = NUCA;
  for (let i = -5; i <= 5; i++) { const t = i * 0.33; fs.push(esfera(cx + sin(t) * (a + 0.035), 0.225, cz + cos(t) * (c + 0.035), 0.021)); }
  for (const y of [-0.05, -0.2]) for (const s of [-1, 1]) for (const t of [0.92, 1.6]) { const k = 1 - (0.2 - y) * 0.1; fs.push(esfera(s * sin(t) * (a * k + 0.02), y, cz + cos(t) * (c * k + 0.02), 0.018)); }
  return union(...fs);
}
export const cuerno = (p, d, l, r, curva = [0, 0, 0], n = 5) => { d = norm(d); const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([0, 1, 2].map(k => p[k] + d[k] * l * t + curva[k] * t * t).concat(r * (1 - t) ** 0.85 + 0.0008)); } return cadena(pts); };
export function pinchosCasco() {
  const fs = [cuerno([0, 0.63, -0.07], [0, 1, 0], 0.24, 0.05), cuerno([0, 0.585, 0.17], [0, 0.85, 0.6], 0.17, 0.04), cuerno([0, 0.585, -0.32], [0, 0.85, -0.6], 0.17, 0.04)];
  for (const s of [-1, 1]) fs.push(cuerno([s * 0.27, 0.5, 0.1], [s * 0.8, 0.8, 0.25], 0.17, 0.038), cuerno([s * 0.3, 0.47, -0.25], [s * 0.8, 0.8, -0.3], 0.16, 0.036), cuerno([s * 0.41, 0.225, 0.1], [s, 0.3, 0.2], 0.15, 0.034));
  return union(...fs);
}

// ---------- Torso
const COL = y => -0.045 - 0.03 * sin((y - 1.0) / 0.58 * PI * 1.1); // curva de la columna
export function columna() {
  const fs = [];
  for (let i = 0; i < 18; i++) {
    const y = 1.0 + i * 0.037, z = COL(y), r = 0.031 - i * 0.0006;
    fs.push(cerca(union(
      (px, py, pz) => { const q = sqrt(px * px + (pz - z) ** 2), a = r * (0.86 + 0.14 * min(1, ((py - y) / 0.014) ** 2)); return max(q - a, abs(py - y) - 0.0135) - 0.002; },
      espejo(caps([0.02, y, z - 0.015], [0.058 - (i > 7 ? 0.012 : 0), y + 0.004, z - 0.03], 0.0085, 0.006)), caps([0, y, z - 0.02], [0, y - 0.014, z - 0.07], 0.009, 0.006), { k: 0.012 }), 0, y, z - 0.02, 0.075));
  }
  return rugoso(union(...fs, { k: 0.004 }), 60, 0.0009, 2);
}
export function costillas() {
  const fs = [];
  for (let i = 0; i < 10; i++) {
    const t = i / 9, w = 0.088 + 0.077 * sin(min(1, t * 1.5 + 0.12) * PI / 2) - 0.016 * max(0, t - 0.6) * 2.5, d = 0.078 + 0.045 * sin(min(1, t * 1.3 + 0.1) * PI / 2), y0 = 1.482 - i * 0.034, zc = -0.004;
    const fin = i < 7 ? 2.96 : [2.3, 1.95, 1.6][i - 7], n = 15, pts = [];
    for (let j = 0; j <= n; j++) {
      const a = 0.14 + (fin - 0.14) * j / n, baja = (0.06 + 0.035 * t) * sin(min(a, 2.1) / 2.1 * PI / 2), sube = paso(1.95, 2.96, a) * (0.012 + i * 0.013);
      pts.push([sin(a) * w, y0 - baja + sube, zc - cos(a) * d, (0.0108 + 0.002 * sin(a)) * (j === n && i > 6 ? 0.75 : 1)]);
    }
    const c = cadena(pts, 0.004), cy = y0 - 0.05;
    fs.push((x, y, z) => { const b = abs(y - cy) - 0.075; if (b > 0.03) return b; return c(x, y, z); });
  }
  return rugoso(espejo(union(...fs)), 55, 0.0011, 2);
}
export function esternon() {
  const z = y => 0.118 + (1.44 - y) * 0.02;
  let f = union(caja(0, 1.445, 0.1, 0.034, 0.024, 0.009, 0.008), caja(0, 1.36, 0.116, 0.021, 0.075, 0.008, 0.007), caps([0, 1.285, 0.121], [0, 1.235, 0.122], 0.012, 0.004), { k: 0.014 });
  f = union(f, espejo(cadena([[0.03, 1.452, 0.1, 0.014], [0.09, 1.476, 0.092, 0.0105], [0.15, 1.488, 0.05, 0.011], [0.205, 1.492, 0.005, 0.015]], 0.01)), { k: 0.01 });
  // Omóplatos
  f = union(f, espejo(corte(cascara(elip(0.1, 1.38, -0.01, 0.12, 0.17, 0.115), 0.005), (x, y, z) => max(z + 0.06, 1.32 - y, y - 1.48, 0.05 - x, x - 0.14))));
  return rugoso(f, 50, 0.0012, 2);
}
export function pelvis() {
  let f = espejo(union(corte(cascara(elip(0.02, 1.0, 0.0, 0.165, 0.13, 0.12), 0.0075), (x, y, z) => max(y - 1.075 + max(0, z) * 0.35, 0.93 - y, 0.045 - x), 0.012), esfera(0.105, 0.945, 0.01, 0.04), caps([0.1, 0.94, 0.05], [0, 0.915, 0.085], 0.02, 0.018), { k: 0.03 }));
  f = talla(f, elip(0, 1.1, 0.13, 0.115, 0.1, 0.12), 0.02);
  f = union(f, elip(0, 0.985, -0.07, 0.055, 0.075, 0.035), { k: 0.03 });
  return rugoso(f, 45, 0.0015, 2);
}
export function pierna() {
  const f = union(caps([0.105, 0.93, 0.01], [0.15, 0.52, 0.045], 0.024, 0.026), esfera(0.135, 0.505, 0.05, 0.034), esfera(0.172, 0.505, 0.05, 0.034), caps([0.152, 0.45, 0.045], [0.165, 0.08, 0.01], 0.026, 0.02), caps([0.185, 0.43, 0.025], [0.195, 0.08, 0], 0.011), { k: 0.025 });
  return rugoso(espejo(f), 40, 0.0014, 2);
}

// ---------- Armadura
export const placaCurva = (c, r, e, n, o) => { const d0 = elip(...c, ...r), pl = plano(...n, 0); return (x, y, z) => { const d = d0(x, y, z), q = o - pl(x - c[0], y - c[1], z - c[2]); return min(max(abs(d) - e, q), max(abs(d) - e - 0.0045, abs(q + 0.011) - 0.009)); }; };
export function hombrera() { // lado +x
  const golpe = f => (x, y, z) => { const d = f(x, y, z); return abs(d) > 0.03 ? d : d + ruido(x * 22, y * 22, z * 22) * 0.0022; };
  return golpe(union(
    placaCurva([0.225, 1.488, -0.005], [0.108, 0.088, 0.112], 0.0045, [0.35, 1, 0], -0.005),
    placaCurva([0.262, 1.462, -0.005], [0.108, 0.092, 0.117], 0.0045, [0.72, 0.75, 0], 0.022),
    placaCurva([0.285, 1.425, -0.005], [0.103, 0.095, 0.114], 0.0045, [0.95, 0.4, 0], 0.03),
    corte(corte(cascara(cilY(0, 0, 1.4, 1.75, 0.135, 0.15), 0.005), (x, y, z) => max(1.5 - y, y - 1.585 + (z + 0.05) * 0.75, 0.05 - x)), (x, y, z) => max(-z - 0.13, z - 0.045))));
}
export function pinchosHombro() {
  return union(cuerno([0.235, 1.568, 0.03], [0.35, 1, 0.12], 0.13, 0.024, [-0.03, 0.01, 0]), cuerno([0.315, 1.532, 0.02], [0.95, 0.75, 0.15], 0.115, 0.021, [0, 0.035, 0]), cuerno([0.365, 1.47, 0.015], [1, 0.22, 0.15], 0.095, 0.018, [0, 0.03, 0]), cuerno([0.26, 1.555, -0.06], [0.45, 1, -0.35], 0.1, 0.02, [0, 0.01, 0]));
}
export function remachesHombro() {
  const fs = [];
  for (let i = -3; i <= 3; i++) { const a = i * 0.38; fs.push(esfera(0.252 + cos(a) * 0.094, 1.455, -0.005 + sin(a) * 0.112, 0.0062)); }
  return union(...fs);
}
// Cinturón, faldares y rodilleras.
export function cinturon() {
  const aro = (cy, a, c, alto, e, tilt) => (x, y, z) => { y -= cy + x * tilt; const k0 = sqrt((x / a) ** 2 + (z / c) ** 2), d = (k0 - 1) * min(a, c); return max(abs(d) - e, abs(y) - alto) - 0.002; };
  const costura = (x, y, z) => 0.0012 * paso(0.6, 1, cos(Math.atan2(x, z) * 90));
  const a1 = aro(1.012, 0.172, 0.138, 0.024, 0.005, 0.03), a2 = aro(0.972, 0.186, 0.15, 0.019, 0.005, -0.22);
  const correa = caps([0.05, 0.97, 0.146], [0.075, 0.83, 0.17], 0.014);
  return (x, y, z) => min(a1(x, y, z), a2(x, y, z), max(correa(x, y, z), abs(z - 0.15 - (0.97 - y) * 0.15) - 0.004)) + costura(x, y, z) * 0;
}
export function hebilla() {
  const m = [0.045, 0.962, 0.158];
  const marco = talla(caja(0, 0, 0, 0.034, 0.03, 0.006, 0.005), caja(0, 0, 0, 0.021, 0.018, 0.02, 0.004));
  return union(mueve(marco, m, [0, 0.25, -0.2]), mueve(caps([-0.03, 0, 0.004], [0.026, 0, 0.007], 0.0045), m, [0, 0.25, -0.2]), ...[-0.07, -0.1, -0.13].map(x => esfera(x, 0.972 + x * -0.22, 0.155 - x * x * 2.2, 0.006)));
}
export function faldares() {
  const lado = (cx, ry) => { const pts = [[-0.062, 0.02], [0.062, 0.02], [0.072, -0.1], [0.045, -0.185], [0, -0.215], [-0.05, -0.18], [-0.072, -0.1]], b = contorno(pts, (x) => -x * x * 3.5, 0.0042, 0.002); const con = (x, y, z) => { const e = b.d2(x, y), zc = -x * x * 3.5; return min(b(x, y, z), max(e, -e - 0.012, abs(z - zc) - 0.0085), max(e, abs(x) - 0.004, abs(z - zc) - 0.0095)); }; return mueve(con, cx, ry); };
  const cen = [[-0.04, 0.015], [0.04, 0.015], [0.052, -0.045], [0, -0.115], [-0.052, -0.045]], cf = contorno(cen, x => -x * x * 4, 0.0042, 0.002);
  const c = mueve((x, y, z) => { const e = cf.d2(x, y); return min(cf(x, y, z), max(e, -e - 0.01, abs(z + x * x * 4) - 0.008)); }, [-0.01, 0.94, 0.163], [-0.12, 0, 0]);
  const rod = espejo(union(corte(cascara(elip(0.153, 0.51, 0.045, 0.068, 0.085, 0.07), 0.005), (x, y, z) => 0.045 - z), corte(cascara(elip(0.158, 0.36, 0.02, 0.058, 0.24, 0.062), 0.005), (x, y, z) => max(-z, y - 0.43, 0.1 - y))));
  const golpe = union(lado([0.165, 0.985, 0.07], [-0.12, 1.0, 0]), lado([-0.165, 0.985, 0.07], [-0.12, -1.0, 0]), lado([0.105, 0.965, 0.145], [-0.14, 0.42, 0.05]), lado([-0.118, 0.965, 0.142], [-0.14, -0.45, -0.05]), c, rod);
  return (x, y, z) => { const d = golpe(x, y, z); return abs(d) > 0.02 ? d : d + ruido(x * 25, y * 25, z * 25) * 0.0016; };
}

// ---------- Brazos y manos
const hueso = (a, b, r, k1 = 1.45, k2 = 1.35) => union(caps(a, b, r), esfera(...a, r * k1), esfera(...b, r * k2), { k: r * 1.6 });
// Mano de huesos. Ejes locales: x hacia el pulgar, y hacia los dedos, z dorso. dobla[d] = ángulos de cada falange.
export function mano(dobla, pulgar, s = 1) {
  const fs = [], xs = [0.03, 0.0105, -0.0095, -0.028], L = [[0.046, 0.03, 0.024], [0.051, 0.034, 0.026], [0.048, 0.032, 0.025], [0.038, 0.026, 0.021]], pal = [0.084, 0.088, 0.083, 0.075];
  for (let d = 0; d < 4; d++) {
    let p = [xs[d], pal[d], -Math.abs(d - 1.3) * 0.003], a = 0; const ab = (1.4 - d) * 0.05;
    fs.push(hueso([xs[d] * 0.55, 0.018, 0], p, 0.0058, 1.35, 1.6));
    dobla[d].forEach((g, i) => { a += g; const l = L[d][i], q = [p[0] + sin(ab) * l * cos(a), p[1] + cos(a) * l, p[2] - sin(a) * l]; fs.push(i < 2 ? hueso(p, q, 0.0058 - i * 0.0008, 1.5, 1.4) : caps(p, q, 0.0056, 0.0022)); p = q; });
  }
  let p = [0.016, 0.02, -0.004]; pulgar.forEach((q, i) => { fs.push(i < 2 ? hueso(p, q, 0.0068 - i * 0.0008) : caps(p, q, 0.0064, 0.003)); p = q; });
  for (const [x, y, z] of [[-0.018, 0.006, 0], [-0.005, 0.002, 0.001], [0.009, 0.004, 0], [-0.012, 0.018, 0.001], [0.003, 0.018, 0.002], [0.016, 0.015, -0.002]]) fs.push(esfera(x, y, z, 0.0098));
  const f = union(...fs); return (x, y, z) => f(x / s, y / s, z / s) * s;
}
export const POSE = (() => {
  const H1 = [-0.245, 1.47, 0], C1 = [-0.375, 1.195, -0.05], M1 = [-0.315, 0.985, 0.13];
  const hoja = norm([0.72, -0.6, 0.34]), f1 = norm(M1.map((v, k) => v - C1[k])), q = punto(f1, hoja), y1 = norm(f1.map((v, k) => v - hoja[k] * q)), z1 = cruz(hoja, y1);
  const H2 = [0.245, 1.47, 0], C2 = [0.375, 1.215, 0.0], M2 = [0.45, 1.05, 0.2];
  const y2 = norm([0.12, -0.3, 0.9]), z2 = norm(cruz([-1, 0.02, 0.14], y2)), x2 = cruz(y2, z2);
  return { H1, C1, M1, B1: base(hoja, y1, z1), H2, C2, M2, B2: base(x2, y2, z2), escudo: { p: [0.5, 0.5, 0.33], r: [-0.05, 0.16, -0.03] } };
})();
// Brazos del portaestandarte: las dos manos cierran sobre un asta vertical en x = -0.2, z = 0.27.
const ASTA = (() => { const eje = [0, 1, 0], arma = (H, C, y) => { const M = [-0.2, y, 0.27], f = norm([M[0] - C[0], 0, M[2] - C[2]]), z = cruz(eje, f), m = M.map((v, k) => v - f[k] * 0.122 + z[k] * 0.032); return { H, C, M: m, B: base(eje, f, z) }; }; return { a: arma([-0.245, 1.47, 0], [-0.43, 1.32, 0.02], 1.5), b: arma([0.245, 1.47, 0], [0.3, 1.2, 0.1], 1.16) }; })();
export const brazosAsta = () => union(...[ASTA.a, ASTA.b].map(({ H, C, M, B }) => union(hueso(H, C, 0.0165, 1.7, 1.55), antebrazo(C, M), cerca(mueve(mano([[1.25, 1.35, 0.8], [1.3, 1.35, 0.8], [1.3, 1.4, 0.8], [1.25, 1.45, 0.8]], [[0.042, 0.05, -0.022], [0.036, 0.075, -0.052], [0.012, 0.088, -0.066]], 1.18), M, B), ...lleva(B, M, [0, 0.08, -0.02]), 0.12), { k: 0.006 })));
export const brazalesAsta = () => union(brazal(ASTA.a.C, ASTA.a.M, 0.15, 0.85), codera(ASTA.a.C, -1), brazal(ASTA.b.C, ASTA.b.M, 0.15, 0.85), codera(ASTA.b.C, 1));
const antebrazo = (c, m) => { const d = norm(m.map((v, k) => v - c[k])), l = norm(cruz(d, [0, 1, 0.3])), o = (p, s) => p.map((v, k) => v + l[k] * s); return union(hueso(o(c, 0.012), o(m, 0.013), 0.0115, 1.5, 1.3), hueso(o(c, -0.016), o(m, -0.013), 0.0098, 1.7, 1.2), esfera(...c, 0.021), { k: 0.012 }); };
const brazal = (c, m, a, b) => { const d = norm(m.map((v, k) => v - c[k])), l = norm(cruz(d, [0, 1, 0.3])), z = cruz(l, d), L = sqrt(m.reduce((s, v, k) => s + (v - c[k]) ** 2, 0)), B = base(l, d, z);
  return mueve((x, y, zz) => { const t = y / L, r = mezcla(0.05, 0.037, t), k0 = sqrt((x / r) ** 2 + (zz / (r * 0.88)) ** 2), q = (k0 - 1) * r * 0.9, ab = max(a - t, t - b) * L; const lam = min(max(abs(q) - 0.004, ab), max(abs(q) - 0.0085, ab, -ab - 0.011), max(abs(q) - 0.0085, abs(abs(x) - r * 0.55) - 0.004, ab, -zz)); return lam + ruido(x * 30, y * 30, zz * 30) * 0.0012; }, c, B); };
export const brazoDer = () => { const { H1, C1, M1, B1 } = POSE; return rugoso(union(hueso(H1, C1, 0.0165, 1.7, 1.55), antebrazo(C1, M1), cerca(mueve(mano([[1.25, 1.35, 0.8], [1.3, 1.35, 0.8], [1.3, 1.4, 0.8], [1.25, 1.45, 0.8]], [[0.042, 0.05, -0.022], [0.036, 0.075, -0.052], [0.012, 0.088, -0.066]], 1.18), M1, B1), ...lleva(B1, M1, [0, 0.08, -0.02]), 0.12), { k: 0.006 }), 70, 0.0008, 2); };
export const brazoIzq = () => { const { H2, C2, M2, B2 } = POSE; return rugoso(union(hueso(H2, C2, 0.0165, 1.7, 1.55), antebrazo(C2, M2), cerca(mueve(mano([[0.2, 0.75, 0.35], [0.15, 0.8, 0.4], [0.2, 0.8, 0.4], [0.3, 0.8, 0.4]], [[0.042, 0.045, -0.01], [0.058, 0.078, -0.02], [0.06, 0.1, -0.036]], 1.18), M2, B2), ...lleva(B2, M2, [0, 0.08, -0.02]), 0.13), { k: 0.006 }), 70, 0.0008, 2); };
export const brazalDer = () => union(brazal(POSE.C1, POSE.M1, 0.2, 0.93), codera(POSE.C1, -1));
export const brazalIzq = () => union(brazal(POSE.C2, POSE.M2, 0.2, 0.93), codera(POSE.C2, 1));
const codera = (c, s) => union(corte(cascara(elip(c[0] + s * 0.004, c[1], c[2] - 0.004, 0.044, 0.05, 0.046), 0.0045), (x, y, z) => (z - c[2]) - 0.012 - s * (x - c[0]) * 0.8), cuerno([c[0] + s * 0.03, c[1], c[2] - 0.03], [s * 0.8, 0.1, -0.8], 0.06, 0.014));

// ---------- Espada (local: hoja hacia +x, empuñadura alrededor del origen)
export function hoja() {
  const r = [[0.09, 0.034], [0.5, 0.031], [0.52, 0.024], [0.545, 0.031], [0.7, 0.029], [0.718, 0.022], [0.735, 0.0285], [0.86, 0.025], [1.0, 0.0]], pts = [...r.map(([x, y]) => [x, y]), ...[[0.93, -0.017], [0.86, -0.025], [0.66, -0.0285], [0.645, -0.021], [0.62, -0.029], [0.34, -0.0325], [0.325, -0.026], [0.305, -0.033], [0.09, -0.034]]];
  const c = contorno(pts, 0, 1);
  return (x, y, z) => { const d = c.d2(x, y); if (d > 0.05) return d; const e = 0.0066 * min(1, max(0, -d) / 0.016) + 0.0006 - 0.0032 * paso(0.0085, 0.005, abs(y)) * paso(0.82, 0.74, x); return max(d, (abs(z) - e) * 0.9); };
}
export function empunadura() {
  const guarda = espejoY(cadena([[0.075, 0, 0, 0.016], [0.078, 0.05, 0, 0.0125], [0.094, 0.095, 0, 0.0115], [0.11, 0.115, 0, 0.0155]], 0.01));
  return union(guarda, caja(0.078, 0, 0, 0.017, 0.026, 0.017, 0.006), esfera(-0.105, 0, 0, 0.024), mueve(craneoBarato(), [-0.112, 0, 0], [0, -PI / 2, PI / 2], 0.055), { k: 0.006 });
}
const espejoY = f => (x, y, z) => f(x, abs(y), z);
const craneoBarato = () => { let f = union(elip(0, 0.15, 0, 0.34, 0.36, 0.4), elip(0, -0.25, 0.16, 0.18, 0.2, 0.18), { k: 0.15 }); f = talla(f, espejo(esfera(0.14, 0, 0.36, 0.1)), 0.04); return talla(f, elip(0, -0.13, 0.38, 0.045, 0.07, 0.1), 0.02); };
export const mango = () => (x, y, z) => { const a = Math.atan2(z, y), q = sqrt(y * y + z * z), r = 0.0135 + 0.0016 * sin(x * 420 + a) + (x + 0.02) ** 2 * -0.25; return max(q - r, abs(x + 0.015) - 0.085) * 0.8; };

// ---------- Escudo (local: centro en el origen, frente +z)
const ESC = [[-0.235, 0.47], [-0.1, 0.505], [0, 0.49], [0.1, 0.505], [0.235, 0.47], [0.262, 0.1], [0.215, -0.24], [0.1, -0.42], [0, -0.5], [-0.1, -0.42], [-0.215, -0.24], [-0.262, 0.1]];
const comba = x => -x * x * 1.1;
const escC = contorno(ESC, 0, 1);
export const tabla = () => (x, y, z) => { const d = escC.d2(x, y); if (d > 0.06) return d; const v = abs(((x + 0.5) / 0.083) % 1 - 0.5) * 0.083, sur = 0.005 * (1 - paso(0, 0.006, abs(v - 0.0415) + ruido(x * 9, y * 9, 0) * 0.001)); return max(d + 0.012, abs(z - comba(x)) - 0.012 + sur + max(0, ruido(x * 60, y * 5, 2)) * 0.0015); };
export const aro = () => (x, y, z) => { const d = escC.d2(x, y); if (abs(d) > 0.08) return abs(d) - 0.05; const e = max(d, -d - 0.034), q = z - comba(x); return sMax2(e, abs(q) - 0.022 + ruido(x * 18, y * 18, 0) * 0.0025, 0.008); };
const sMax2 = (a, b, k) => -sMin(-a, -b, k);
export function huesosEscudo() {
  const z = 0.02, fs = [], q = (x, y) => [x, y, comba(x) + z];
  const punta = (pts, r) => fs.push(cadena(pts.map(([x, y], i) => [...q(x, y), r * (1 - i / (pts.length - 1) * 0.82)]), 0.006));
  punta([[0, 0.05], [0, 0.2], [0, 0.32], [0, 0.42]], 0.02); punta([[0, -0.05], [0, -0.2], [0, -0.33], [0, -0.44]], 0.02);
  for (const s of [-1, 1]) {
    punta([[s * 0.06, 0.07], [s * 0.13, 0.13], [s * 0.155, 0.23], [s * 0.13, 0.33]], 0.0175); punta([[s * 0.06, -0.09], [s * 0.12, -0.16], [s * 0.135, -0.25], [s * 0.1, -0.34]], 0.017);
    fs.push(hueso(q(s * 0.09, 0), q(s * 0.2, -0.005), 0.0135, 1.3, 1.2), esfera(s * 0.207, 0.012, comba(0.2) + z, 0.0165), esfera(s * 0.207, -0.022, comba(0.2) + z, 0.0165));
  }
  return rugoso(union(...fs, { k: 0.008 }), 50, 0.0012, 2);
}
export const plato = () => { const p = [[0, 0.135], [0.075, 0.1], [0.1, 0.02], [0.082, -0.085], [0, -0.155], [-0.082, -0.085], [-0.1, 0.02], [-0.075, 0.1]], c = contorno(p, 0, 1); return (x, y, z) => { const d = c.d2(x, y); return min(max(d, abs(z - 0.03) - 0.008), max(d, -d - 0.013, abs(z - 0.034) - 0.011)); }; };
export const remachesEscudo = () => union(...[[-0.2, 0.44], [0.2, 0.44], [0, 0.47], [-0.235, 0.15], [0.235, 0.15], [-0.215, -0.15], [0.215, -0.15], [-0.13, -0.36], [0.13, -0.36], [0, -0.465], [0.1, 0.485], [-0.1, 0.485]].map(([x, y]) => esfera(x, y, comba(x) + 0.024, 0.0095)), ...[[0, 0.105], [0.068, 0.07], [-0.068, 0.07], [0.07, -0.07], [-0.07, -0.07], [0, -0.13]].map(([x, y]) => esfera(x, y, 0.045, 0.006)));

// ---------- Ropa rígida: bufanda, capucha y broche
export function bufanda() {
  const vuelta = (cy, R, r, inc, fase) => (x, y, z) => { const a = Math.atan2(x, z), k = sqrt(x * x + (z * 1.12) ** 2), yy = cy + cos(a) * inc + sin(a * 2 + fase) * 0.006, rr = r * (1 + 0.16 * sin(a * 9 + fase + (y - cy) * 60)); return (sqrt((k - R) ** 2 + ((y - yy) * 0.8) ** 2) - rr) * 0.75; };
  let f = union(vuelta(1.535, 0.098, 0.03, -0.022, 0), vuelta(1.5, 0.125, 0.032, -0.035, 2), vuelta(1.47, 0.148, 0.026, -0.052, 4), { k: 0.008 });
  const cola = [[0.045, 1.48], [0.11, 1.48], [0.13, 1.36], [0.14, 1.27], [0.105, 1.235], [0.1, 1.27], [0.075, 1.225], [0.06, 1.3]], c = contorno(cola, (x, y) => 0.152 + 0.007 * sin(x * 150 + y * 12) - (1.45 - y) * 0.03 - paso(1.41, 1.485, y) * 0.06, 0.005, 0.002);
  return union(f, c, { k: 0.02 });
}
export const capucha = () => { // para el portaestandarte, en unidades del cráneo
  const e = elip(0, 0.16, -0.12, 0.47, 0.52, 0.56), cuello = cilY(0, -0.12, -0.95, -0.1, 0.62, 0.43), cuerpo = union(e, cuello, { k: 0.16 }), punta = caps([0, 0.55, -0.35], [0, 0.42, -0.72], 0.16, 0.06), s = union(cuerpo, punta, { k: 0.2 });
  const cara = elip(0, -0.06, 0.45, 0.31, 0.52, 0.5);
  return (x, y, z) => { const pl = 0.013 * sin(Math.atan2(x, z) * 15 + y * 5) * paso(0.3, -0.7, y) + ruido(x * 5, y * 5, z * 5) * 0.012, d = abs(s(x, y, z) + pl) - 0.02; return max(d, -cara(x, y, z), -0.9 - y + ruido(x * 7, 0, z * 7) * 0.08) * 0.8; };
};
export const medalla = () => union(cilZ(0, 0, 0.034, 0.007), toroZ(0.032, 0.005)); const cilZ = (cx, cy, r, h) => (x, y, z) => max(sqrt((x - cx) ** 2 + (y - cy) ** 2) - r, abs(z) - h); const toroZ = (R, r) => (x, y, z) => sqrt((sqrt(x * x + y * y) - R) ** 2 + (z - 0.004) ** 2) - r;
