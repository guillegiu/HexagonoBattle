// La capital de los no-muertos: ciudadela, puerta, capilla, casas, acueducto, baranda, árboles, tumbas y tropa.
import { esfera, elip, caps, caja, cilY, prisma, toro, plano, contorno, cadena, sMin, union, talla, corte, cascara, infla, espejo, gajos, fila, cerca, mueve, norm, rugoso, ruido, paso, mezcla, azar, TAU } from './sdf.mjs';
const { sin, cos, abs, max, min, PI, sqrt, floor } = Math;
export const len2 = (a, b) => sqrt(a * a + b * b);
// Arco ojival: hueco de ancho 2w, recto hasta h y en punta arriba. base en y0.
export const ojiva = (w, h, y0, k = 2) => (x, y) => { x = abs(x); const R = w * k, top = len2(x + R - w, max(0, y - y0 - h)) - R; return max(y - y0 > h ? top : x - w, y0 - y); };
export const abertura = (w, h, y0, z0, z1, cx = 0) => { const o = ojiva(w, h, y0); return (x, y, z) => max(o(x - cx, y), z0 - z, z - z1); };
export const marco = (w, h, y0, z, g, s, cx = 0) => { const o = ojiva(w, h, y0); return (x, y, zz) => max(abs(o(x - cx, y)) - g, abs(zz - z) - s, y0 - y); };
const aguja = (cx, cz, y0, y1, r, alto) => union(prisma(4, cx, cz, y0, y1, r, r, PI / 4 * 0), prisma(4, cx, cz, y1 - 0.02, y1 + r * 0.45, r * 1.35, r * 1.1), prisma(4, cx, cz, y1 + r * 0.4, y1 + alto, r * 0.95, r * 0.05), ...[0.3, 0.55, 0.78].map(t => { const y = y1 + alto * t, q = r * (1 - t) * 1.25; return (x, yy, z) => max(abs(yy - y) - r * 0.09, abs(x - cx) - q, abs(z - cz) - q); }));
export const garra = (p, r) => cadena(p.map(([x, y, z], i) => [x, y, z, r * (1 - i / (p.length - 1)) ** 0.8 + 0.012]), 0.03);

// ---------- Ciudadela (alto ~11)
const OCT = TAU / 8;
export function ciudadela() {
  const esq = (r, a = OCT / 2) => [sin(a) * r, cos(a) * r];
  const [ex, ez] = esq(1), G = (f, g = 0) => gajos(f, 8, g);
  let cuerpo = union(
    prisma(8, 0, 0, -0.6, 0.35, 3.55, 3.25, OCT / 2), prisma(8, 0, 0, 0.3, 0.75, 2.75, 2.65, OCT / 2), prisma(8, 0, 0, 0.7, 0.82, 2.78, 2.78, OCT / 2),
    prisma(8, 0, 0, 0.7, 3.0, 1.95, 1.85, OCT / 2), prisma(8, 0, 0, 2.95, 3.12, 2.05, 2.05, OCT / 2), prisma(8, 0, 0, 3.1, 3.7, 1.85, 1.2, OCT / 2),
    prisma(8, 0, 0, 3.4, 7.5, 1.12, 0.86, OCT / 2), prisma(8, 0, 0, 5.3, 5.42, 1.1, 1.1, OCT / 2), prisma(8, 0, 0, 7.2, 7.62, 0.88, 1.12, OCT / 2), prisma(8, 0, 0, 7.6, 7.78, 1.16, 1.16, OCT / 2));
  cuerpo = talla(cuerpo, prisma(8, 0, 0, 7.45, 8.2, 0.85, 0.95, OCT / 2));
  // Huecos: ventanales abajo, saeteras en la torre y arcos en el zócalo.
  cuerpo = talla(cuerpo, G(union(abertura(0.3, 1.0, 1.15, 1.66, 3), abertura(0.12, 1.25, 3.95, 0.92, 2), abertura(0.1, 0.85, 5.75, 0.80, 2), abertura(0.24, 0.2, -0.3, 3.05, 5, 0.42))));
  const det = G(union(marco(0.34, 1.0, 1.15, 1.86, 0.045, 0.06), marco(0.15, 1.25, 3.95, 1.02, 0.032, 0.09), marco(0.13, 0.85, 5.75, 0.93, 0.026, 0.07), caja(0.1, 1.75, 1.72, 0.012, 0.75, 0.03), caja(0, 1.72, 1.72, 0.28, 0.014, 0.03), caja(0, 2.05, 1.72, 0.28, 0.014, 0.03),
    // piñón sobre cada ventanal
    (x, y, z) => { const t = abs(x) * 1.0 + (y - 3.62) * 0.62; return max(max(t, -t - 0.09) * 0.8, abs(z - 1.9) - 0.07, 2.75 - y); }, caps([0, 3.55, 1.9], [0, 4.0, 1.9], 0.05, 0.008)));
  // Pilares de esquina, contrafuertes y arbotantes.
  const [px, pz] = esq(3.05), [qx, qz] = esq(2.05), [tx, tz] = esq(1.08);
  const G2 = f => G(f, OCT / 2); // eje sobre la esquina: x=0
  const pilar = G2(union(
    caja(0, 1.5, 3.05, 0.17, 1.9, 0.26, 0.02), caja(0, 0.9, 3.2, 0.22, 1.3, 0.3, 0.02), caja(0, 3.35, 3.05, 0.22, 0.07, 0.31, 0.02),
    garra([[0, 3.3, 3.05], [0, 4.0, 3.12], [0, 4.6, 3.06], [0, 5.15, 2.88]], 0.2), garra([[0, 2.1, 3.3], [0, 2.5, 3.55], [0, 2.95, 3.62]], 0.09),
    // arbotante: anillo de arco entre el pilar y la torre
    (x, y, z) => { const r = len2(z - 3.0, (y - 2.35) * 0.93), ab = max(abs(r - 1.98) - 0.12, abs(x) - 0.085, z - 3.05, 2.6 - y); return ab; },
    (x, y, z) => { const t = (y - 4.78) + (z - 1.0) * 0.66; return max(abs(t) * 0.83 - 0.075, abs(x) - 0.11, z - 3.05, 0.9 - z); },
    ...[1.4, 1.8, 2.2, 2.6].map(z => caps([0, 4.8 - (z - 1) * 0.66, z], [0, 5.12 - (z - 1) * 0.66, z + 0.05], 0.045, 0.008)),
    caja(0, 1.9, 2.08, 0.13, 1.25, 0.13, 0.01), caps([0, 3.1, 2.08], [0, 4.1, 2.1], 0.12, 0.012),
    caja(0, 5.4, 1.08, 0.085, 2.2, 0.1, 0.01), caps([0, 5.3, 1.2], [0, 5.9, 1.3], 0.075, 0.01), caps([0, 7.0, 1.02], [0, 7.45, 1.32], 0.08, 0.012)));
  // Corona: cuatro garras grandes y cuatro chicas.
  const corona = union(gajos(garra([[0, 7.5, 0.98], [0, 8.1, 1.24], [0, 8.75, 1.22], [0, 9.35, 0.98], [0, 9.85, 0.62]], 0.24), 4, OCT / 2), gajos(garra([[0, 7.55, 1.02], [0, 8.0, 1.25], [0, 8.5, 1.27], [0, 8.95, 1.14]], 0.15), 4, OCT / 2 + PI / 4));
  // Portal del frente con escalinata.
  let portal = union((x, y, z) => { const t = abs(x) * 0.95 + (y - 3.0) * 0.7; return max(t * 0.8, abs(z - 2.15) - 0.38, 0.4 - y); }, aguja(-0.72, 2.45, 0.4, 2.1, 0.11, 0.9), aguja(0.72, 2.45, 0.4, 2.1, 0.11, 0.9), caps([0, 2.95, 2.4], [0, 3.6, 2.4], 0.07, 0.01));
  portal = talla(portal, abertura(0.36, 0.85, 0.75, 2.1, 4)); portal = union(portal, marco(0.42, 0.85, 0.75, 2.52, 0.035, 0.05), marco(0.5, 0.85, 0.75, 2.5, 0.025, 0.05));
  const escal = (x, y, z) => { const p = 0.14, k = floor((4.7 - z) / p), h = min(0.78, k * 0.075 - 0.3); return max((y - h) * 0.7, abs(x) - 0.95, z - 4.75, 2 - z, -0.7 - y); };
  const mur = union(...[-1, 1].map(s => union(caja(s * 1.05, 0.1, 3.5, 0.13, 0.75, 1.1, 0.02), caja(s * 1.05, 0.3, 4.6, 0.2, 0.75, 0.2, 0.02))));
  const f = union(cuerpo, det, pilar, corona, portal, escal, mur);
  return rugoso(f, 2.3, 0.012, 3);
}
export const vitralesCiudadela = () => union(gajos(union(abertura(0.29, 0.98, 1.17, 1.68, 1.705), abertura(0.12, 1.25, 3.95, 0.93, 0.955), abertura(0.1, 0.85, 5.75, 0.81, 0.835), abertura(0.22, 0.2, -0.28, 3.07, 3.1, 0.42)), 8), abertura(0.36, 0.85, 0.75, 2.12, 2.15));

// ---------- Techo a dos aguas; el largo va en z
export const aguas = (cx, y0, cz, w, alto, l, e) => { const n = 1 / sqrt(1 + (alto / w) ** 2); return (x, y, z) => { const t = (y - y0 - alto + abs(x - cx) * alto / w) * n, tejas = 0.012 * abs(sin((y - y0) * 26)); return max(t - tejas, -t - e, abs(z - cz) - l, y0 - 0.12 - y); }; };
export function capilla() { // 2 x 3.4, alto 3.6; frente +z
  let f = union(caja(0, 0.8, 0, 0.92, 0.85, 1.6, 0.02), (x, y, z) => max((y - 2.75 + abs(x) * 1.18) * 0.65, abs(z) - 1.6, 1.4 - y));
  f = talla(f, union(espejo((x, y, z) => { const q = max(-1, min(1, Math.round(z / 0.95))); return abertura(0.17, 0.62, 0.45, 0.86, 2)(z - q * 0.95, y, x); }), abertura(0.27, 0.55, 0, 1.52, 3), (x, y, z) => max(len2(x, y - 1.75) - 0.28, 1.53 - z)));
  f = union(f, aguas(0, 1.62, 0, 1.12, 1.32, 1.66, 0.09), marco(0.32, 0.55, 0, 1.63, 0.035, 0.05), (x, y, z) => max(abs(len2(x, y - 1.75) - 0.3) - 0.035, abs(z - 1.62) - 0.05), aguja(-1.0, 1.62, 0, 2.0, 0.12, 1.0), aguja(1.0, 1.62, 0, 2.0, 0.12, 1.0), aguja(-1.0, -1.62, 0, 1.9, 0.12, 0.9), aguja(1.0, -1.62, 0, 1.9, 0.12, 0.9), espejo(union(...[-0.48, 0.48].map(z => aguja(1.0, z, 0, 1.35, 0.1, 0.75)))),
    caja(0, 3.25, 1.62, 0.03, 0.32, 0.03), caja(0, 3.32, 1.62, 0.14, 0.03, 0.03), ...[-1.2, -0.6, 0, 0.6, 1.2].map(z => caps([0, 2.95, z], [0, 3.2, z], 0.045, 0.008)), ...[0, 1, 2, 3].map(i => caja(0, -0.05 - i * 0.07, 1.8 + i * 0.14, 0.5 + i * 0.1, 0.05, 0.14)));
  f = union(f, (x, y, z) => { const a = Math.atan2(y - 1.75, x), r = len2(x, y - 1.75); return max(r - 0.28, abs(z - 1.56) - 0.025, min(abs(sin(a * 3)) * r - 0.018, abs(r - 0.14) - 0.014)); });
  return rugoso(f, 3, 0.008, 3);
}
export const vitralesCapilla = () => union(espejo((x, y, z) => { const q = max(-1, min(1, Math.round(z / 0.95))); return abertura(0.17, 0.62, 0.45, 0.87, 0.89)(z - q * 0.95, y, x); }), (x, y, z) => max(len2(x, y - 1.75) - 0.28, abs(z - 1.54) - 0.012));
export function casa(v = 0) {
  const w = [0.8, 0.62, 1.0][v], l = [1.25, 0.9, 1.7][v], h = [1.0, 1.5, 0.9][v], t = [0.95, 1.0, 0.95][v];
  let f = union(caja(0, h / 2 - 0.3, 0, w, h / 2 + 0.3, l, 0.01), (x, y, z) => max((y - h - t + abs(x) * t / w) * 0.65, abs(z) - l, h - 0.1 - y));
  const vent = union(espejo((x, y, z) => { const n = v === 2 ? 2 : 1, q = max(-n, min(n, Math.round(z / 0.7))); return abertura(0.11, 0.26, h * 0.45, w - 0.06, 3)(z - q * 0.7, y, x); }), abertura(0.17, 0.42, 0, l - 0.08, 9), abertura(0.1, 0.2, h + 0.12, l - 0.08, 9));
  f = talla(f, vent);
  f = union(f, aguas(0, h, 0, w + 0.13, t * (w + 0.13) / w, l + 0.09, 0.07), marco(0.2, 0.42, 0, l + 0.02, 0.025, 0.03), caja(w * 0.5, h + t * 0.75, -l * 0.45, 0.11, 0.4, 0.13, 0.01), espejo(union(caja(w, h * 0.5, l, 0.07, h * 0.52, 0.07), caja(w, h * 0.5, -l, 0.07, h * 0.52, 0.07))), caps([0, h + t, l], [0, h + t + 0.45, l], 0.05, 0.008), caps([0, h + t, -l], [0, h + t + 0.4, -l], 0.05, 0.008));
  return rugoso(f, 3, 0.009, 3);
}
export function puerta() { // ancho ~5, alto ~3.4
  let f = union((x, y, z) => { const t = abs(x) * 0.95 + (y - 3.1) * 0.72; return max(t * 0.8, abs(z) - 0.32, -0.6 - y, abs(x) - 1.1); }, espejo(union(caja(1.35, 0.9, 0, 0.42, 1.5, 0.45, 0.02), caja(1.35, 2.42, 0, 0.48, 0.07, 0.5, 0.01))));
  f = talla(f, union((x, y, z) => ojiva(0.62, 1.1, -0.7)(x, y), espejo((x, y, z) => max(ojiva(0.17, 0.75, -0.2)(x - 1.35, y), 0.3 - abs(z)))));
  f = union(f, marco(0.68, 1.1, -0.7, 0, 0.05, 0.38), espejo(union(aguja(0.95, 0.38, 0, 2.35, 0.1, 0.95), aguja(1.78, 0.4, -0.6, 2.4, 0.1, 0.95), aguja(1.78, -0.4, -0.6, 2.4, 0.1, 0.9), aguja(1.35, 0, 2.3, 2.75, 0.17, 0.95))), caps([0, 3.0, 0], [0, 3.95, 0], 0.09, 0.012),
    ...[-0.4, -0.2, 0, 0.2, 0.4].map(x => caps([x, 2.1, 0], [x, 1.05, 0], 0.022, 0.012)), caja(0, 1.6, 0, 0.6, 0.02, 0.02), caja(0, 1.3, 0, 0.6, 0.02, 0.02));
  return rugoso(f, 3, 0.009, 3);
}
export function muralla() { // tramo de 3 con verja
  const s = 0.25; return rugoso(union(caja(0, -0.05, 0, 1.52, 0.55, 0.12, 0.01), caja(0, 0.52, 0, 1.54, 0.045, 0.17, 0.01), (x, y, z) => { const i = max(-5.5, min(5.5, floor(x / s) + 0.5)); return union2(caps([0, 0.5, 0], [0, 1.0, 0], 0.02), caps([0, 0.98, 0], [0, 1.16, 0], 0.038, 0.004))(x - i * s, y, z); }, caja(0, 0.86, 0, 1.5, 0.014, 0.014), aguja(-1.5, 0, -0.6, 0.75, 0.1, 0.5)), 3, 0.006, 2);
}
export const union2 = (a, b) => (x, y, z) => min(a(x, y, z), b(x, y, z));
export function acueducto() { // módulo de 3, alto 5
  let f = union(caja(0, 0, 0, 0.42, 4.2, 0.38, 0.02), caja(0, 3.0, 0, 0.5, 0.08, 0.46, 0.01), caja(0, 4.55, 0, 1.5, 0.75, 0.33, 0.0));
  f = talla(f, (x, y, z) => { const q = 1.5 - abs(x); return ojiva(1.04, 0.05, 3.1, 1.35)(q, y); });
  f = union(f, caja(0, 5.28, 0, 1.5, 0.06, 0.42), garra([[0, 5.3, 0], [0, 5.8, 0.04], [0, 6.25, 0], [0, 6.6, -0.08]], 0.15), ...[-1.1, -0.75, 0.75, 1.1].map(x => garra([[x, 5.3, 0.2], [x, 5.62, 0.34], [x, 5.85, 0.3], [x, 6.0, 0.16]], 0.06)));
  return rugoso(f, 2, 0.014, 3);
}
// ---------- Baranda de la terraza (metros reales; módulo de 0.9 a lo largo de x)
export function baranda() {
  const m = 0.225;
  let f = caja(0, 0.36, 0, 0.45, 0.3, 0.055, 0.004);
  f = talla(f, (x, y, z) => { const i = max(-1.5, min(1.5, floor(x / m) + 0.5)); return union2(ojiva(0.078, 0.24, 0.16), (a, b) => len2(abs(a) - 0.1125, b - 0.595) - 0.026)(x - i * m, y); });
  f = union(f, (x, y, z) => { const i = max(-1.5, min(1.5, floor(x / m) + 0.5)); return max(abs(ojiva(0.09, 0.24, 0.16)(x - i * m, y)) - 0.009, abs(z) - 0.068, 0.12 - y); }, (x, y, z) => { const i = max(-2, min(2, Math.round(x / m))); return union2(cilY(0, 0, 0.12, 0.18, 0.05, 0.036), cilY(0, 0, 0.37, 0.41, 0.036, 0.052))(x - i * m, y, z); },
    caja(0, 0.06, 0, 0.45, 0.07, 0.1, 0.012), caja(0, 0.69, 0, 0.45, 0.045, 0.105, 0.016), caja(0, 0.645, 0, 0.45, 0.018, 0.078, 0.006), prisma(4, 0, 0, 0.72, 0.95, 0.04, 0.002), prisma(4, 0, 0, 0.72, 0.752, 0.052, 0.045));
  return rugoso(f, 14, 0.0035, 3);
}
export function pedestal() {
  let f = union(caja(0, 0.4, 0, 0.17, 0.42, 0.17, 0.012), caja(0, 0.06, 0, 0.205, 0.08, 0.205, 0.015), caja(0, 0.81, 0, 0.21, 0.04, 0.21, 0.018), caja(0, 0.87, 0, 0.165, 0.035, 0.165, 0.015), caja(0, 0.93, 0, 0.12, 0.03, 0.12, 0.012));
  f = talla(f, gajos((x, y, z) => max(abs(x) - 0.115, abs(y - 0.44) - 0.24, 0.15 - z), 4)); return rugoso(f, 14, 0.004, 3);
}
export function losas() { // piso de la terraza, 3 x 3
  const r = azar(77), g = []; for (let i = 0; i < 26; i++) g.push([r() * 3 - 1.5, r() * 3 - 1.5]);
  return (x, y, z) => { let a = 9, b = 9; for (const [u, v] of g) for (const [du, dv] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) { const d = len2(x - u - du, z - v - dv); if (d < a) { b = a; a = d; } else if (d < b) b = d; } const j = (b - a) * 0.5; return max(y + 0.018 * (1 - paso(0.006, 0.03, j)) + ruido(x * 5, 0, z * 5) * 0.006 + ruido(x * 20, 0, z * 20) * 0.002, -0.06 - y) * 0.7; };
}
// ---------- Naturaleza muerta
export function arbol(semilla) {
  const r = azar(semilla), fs = [];
  const rama = (p, d, l, g, n) => { let q = p, dd = d; const k = 3; for (let i = 0; i < k; i++) { dd = norm([dd[0] + (r() - 0.5) * 0.75, dd[1] + (r() - 0.35) * 0.3, dd[2] + (r() - 0.5) * 0.75]); const s = q.map((v, j) => v + dd[j] * l / k), g1 = g * (1 - (i + 1) / k * 0.38); fs.push(caps(q, s, g * (1 - i / k * 0.38), g1)); q = s; if (n > 0 && i > 0 || n === 3 && i === 2) { const a = r() * TAU; rama(q, norm([dd[0] * 0.5 + cos(a) * 0.9, dd[1] * 0.7 + 0.25, dd[2] * 0.5 + sin(a) * 0.9]), l * (0.5 + r() * 0.25), g1 * 0.68, n - 1); } } if (n > 0) rama(q, dd, l * 0.62, g * 0.55, n - 1); };
  rama([0, -0.1, 0], [0.08, 1, 0], 0.95, 0.12, 3);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + r(); fs.push(caps([0, 0.12, 0], [cos(a) * 0.32, -0.08, sin(a) * 0.32], 0.075, 0.03)); }
  return union(...fs, { k: 0.03 });
}
export const tumba = v => rugoso(v ? union(caja(0, 0.3, 0, 0.055, 0.42, 0.045), caja(0, 0.45, 0, 0.19, 0.05, 0.045), (x, y, z) => max(abs(len2(x, y - 0.45) - 0.12) - 0.022, abs(z) - 0.035), caja(0, -0.02, 0, 0.17, 0.08, 0.12)) : union((x, y, z) => max(y > 0.4 ? len2(x, y - 0.4) - 0.2 : abs(x) - 0.2, abs(z) - 0.055, -0.1 - y), caja(0, -0.02, 0, 0.26, 0.07, 0.12)), 9, 0.008, 3);
export const mata = () => { const r = azar(9), fs = []; for (let i = 0; i < 9; i++) fs.push(esfera((r() - 0.5) * 0.9, 0.12 + r() * 0.25, (r() - 0.5) * 0.7, 0.16 + r() * 0.14)); return rugoso(union(...fs, { k: 0.05 }), 9, 0.05, 3); };
export const cristal = () => (x, y, z) => { const a = Math.atan2(z, x), s = TAU / 6, q = a - s * floor(a / s + 0.5), r = len2(x, z) * cos(q); return max(r + (y > 0.12 ? (y - 0.12) * 0.3 : (0.12 - y) * 0.23) - 0.3, abs(y) - 1.3) * 0.9 - 0.004; };
