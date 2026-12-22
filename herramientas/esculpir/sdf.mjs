// Volúmenes por distancia: cada forma es una función (x,y,z) => distancia a la superficie (negativa adentro).
// Se combinan fundiéndolas o tallándolas, como si fuera arcilla.

const { sqrt, abs, max, min, sin, cos, atan2, floor, PI } = Math;
export const TAU = PI * 2;
const len = (a, b, c) => sqrt(a * a + b * b + c * c);
export const mezcla = (a, b, t) => a + (b - a) * t;
export const paso = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- Formas
export const esfera = (cx, cy, cz, r) => (x, y, z) => len(x - cx, y - cy, z - cz) - r;
export const elip = (cx, cy, cz, a, b, c) => { const m = min(a, b, c); return (x, y, z) => {
  x -= cx; y -= cy; z -= cz;
  const k0 = len(x / a, y / b, z / c), k1 = len(x / (a * a), y / (b * b), z / (c * c));
  return k1 < 1e-9 ? -m : k0 * (k0 - 1) / k1;
}; };
// Hueso, cuerno o rama: cápsula entre dos puntos, con radio distinto en cada punta.
export const caps = (a, b, r1, r2 = r1) => { const [ax, ay, az] = a, bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az, q = 1 / (bx * bx + by * by + bz * bz || 1); return (x, y, z) => {
  x -= ax; y -= ay; z -= az;
  let h = (x * bx + y * by + z * bz) * q; h = h < 0 ? 0 : h > 1 ? 1 : h;
  return len(x - bx * h, y - by * h, z - bz * h) - (r1 + (r2 - r1) * h);
}; };
export const caja = (cx, cy, cz, a, b, c, r = 0) => (x, y, z) => {
  x = abs(x - cx) - a + r; y = abs(y - cy) - b + r; z = abs(z - cz) - c + r;
  return len(max(x, 0), max(y, 0), max(z, 0)) + min(max(x, y, z), 0) - r;
};
export const cilY = (cx, cz, y0, y1, r1, r2 = r1, red = 0) => { const m = (y0 + y1) / 2, h = (y1 - y0) / 2, inc = (r2 - r1) / (y1 - y0), cs = 1 / sqrt(1 + inc * inc); return (x, y, z) => {
  const d = (sqrt((x - cx) ** 2 + (z - cz) ** 2) - (r1 + (y - y0) * inc)) * cs + red, e = abs(y - m) - h + red;
  return sqrt(max(d, 0) ** 2 + max(e, 0) ** 2) + min(max(d, e), 0) - red;
}; };
// Prisma de n lados (torres, pináculos); con r2 chico es una aguja.
export const prisma = (n, cx, cz, y0, y1, r1, r2 = r1, giro = 0) => { const s = TAU / n, m = (y0 + y1) / 2, h = (y1 - y0) / 2, inc = (r2 - r1) / (y1 - y0), cs = 1 / sqrt(1 + inc * inc); return (x, y, z) => {
  x -= cx; z -= cz;
  let a = atan2(z, x) + giro; a -= s * floor(a / s + 0.5);
  const d = (sqrt(x * x + z * z) * cos(a) - (r1 + (y - y0) * inc)) * cs, e = abs(y - m) - h;
  return sqrt(max(d, 0) ** 2 + max(e, 0) ** 2) + min(max(d, e), 0);
}; };
export const toro = (cx, cy, cz, R, r) => (x, y, z) => { const q = sqrt((x - cx) ** 2 + (z - cz) ** 2) - R; return sqrt(q * q + (y - cy) ** 2) - r; };
export const plano = (nx, ny, nz, d) => { const l = len(nx, ny, nz); nx /= l; ny /= l; nz /= l; return (x, y, z) => x * nx + y * ny + z * nz - d; };
// Contorno 2D (en x,y) con espesor en z. perfil(x,y) permite curvarlo o afinar los bordes.
export const contorno = (pts, zc, esp, red = 0) => { const n = pts.length; const d2 = (px, py) => {
  let d = 1e9, s = 1;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j], ex = xj - xi, ey = yj - yi, wx = px - xi, wy = py - yi;
    let t = (wx * ex + wy * ey) / (ex * ex + ey * ey); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const bx = wx - ex * t, by = wy - ey * t; d = min(d, bx * bx + by * by);
    const a = py >= yi, b = py < yj, c = ex * wy > ey * wx;
    if ((a && b && c) || (!a && !b && !c)) s = -s;
  }
  return s * sqrt(d);
}; const f = (x, y, z) => {
  const d = d2(x, y) + red, e = abs(z - (typeof zc === 'function' ? zc(x, y) : zc)) - esp + red;
  return sqrt(max(d, 0) ** 2 + max(e, 0) ** 2) + min(max(d, e), 0) - red;
}; f.d2 = d2; return f; };
// Cadena de cápsulas por una lista de puntos [x,y,z,r].
export const cadena = (pts, k = 0) => union(...pts.slice(1).map((p, i) => caps(pts[i], p, pts[i][3], p[3])).map(f => f), k ? { k } : {});

// ---------- Combinar
export const sMin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const sMax = (a, b, k) => -sMin(-a, -b, k);
export const union = (...fs) => {
  const o = typeof fs.at(-1) === 'object' ? fs.pop() : {}, k = o.k || 0, n = fs.length;
  return k ? (x, y, z) => { let d = fs[0](x, y, z); for (let i = 1; i < n; i++) d = sMin(d, fs[i](x, y, z), k); return d; }
    : (x, y, z) => { let d = 1e9; for (let i = 0; i < n; i++) { const e = fs[i](x, y, z); if (e < d) d = e; } return d; };
};
export const talla = (f, g, k = 0) => k ? (x, y, z) => sMax(f(x, y, z), -g(x, y, z), k) : (x, y, z) => max(f(x, y, z), -g(x, y, z));
export const corte = (f, g, k = 0) => k ? (x, y, z) => sMax(f(x, y, z), g(x, y, z), k) : (x, y, z) => max(f(x, y, z), g(x, y, z));
export const cascara = (f, e) => (x, y, z) => abs(f(x, y, z)) - e;
export const infla = (f, e) => (x, y, z) => f(x, y, z) - e;
export const espejo = f => (x, y, z) => f(abs(x), y, z);
// Repite n veces alrededor del eje y (con espejo dentro de cada gajo).
export const gajos = (f, n, giro = 0) => { const s = TAU / n; return (x, y, z) => { const r = sqrt(x * x + z * z); let a = atan2(x, z) + giro; a = abs(a - s * floor(a / s + 0.5)); return f(r * sin(a), y, r * cos(a)); }; };
export const fila = (f, paso, desde, hasta) => (x, y, z) => { const i = max(desde, min(hasta, Math.round(x / paso))); return f(x - i * paso, y, z); };
// Atajo: lejos de la bola envolvente devuelve la distancia a ella sin calcular la forma.
export const cerca = (f, cx, cy, cz, r) => (x, y, z) => { const d = len(x - cx, y - cy, z - cz) - r; return d > r * 0.35 + 0.02 ? d : f(x, y, z); };

// Ubica una forma: posición, giro (XYZ, como three) y escala.
export function matriz(rx = 0, ry = 0, rz = 0) {
  const a = cos(rx), b = sin(rx), c = cos(ry), d = sin(ry), e = cos(rz), f = sin(rz);
  return [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c];
}
export const mueve = (f, [px, py, pz], rot = [0, 0, 0], s = 1) => { const m = rot.length === 9 ? rot : matriz(...rot); return (x, y, z) => {
  x = (x - px) / s; y = (y - py) / s; z = (z - pz) / s;
  return f(m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z) * s;
}; };
export const norm = v => { const l = len(...v); return v.map(a => a / l); };
export const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Matriz con los ejes dados (columnas).
export const base = (x, y, z) => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
export const lleva = (m, p, [x, y, z], s = 1) => [p[0] + (m[0] * x + m[1] * y + m[2] * z) * s, p[1] + (m[3] * x + m[4] * y + m[5] * z) * s, p[2] + (m[6] * x + m[7] * y + m[8] * z) * s];

// ---------- Ruido
const h3 = (i, j, k) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647 ^ 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export function ruido(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z); x -= i; y -= j; z -= k;
  const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z), L = mezcla;
  return L(L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
}
export const rugoso = (f, esc, amp, oct = 3) => (x, y, z) => { const d = f(x, y, z); if (d > amp * 6 || d < -amp * 6) return d; let s = 0, a = 1, e = esc; for (let i = 0; i < oct; i++) { s += ruido(x * e, y * e, z * e) * a; a *= 0.5; e *= 2.1; } return d + s * amp; };
export const azar = semilla => { let s = semilla; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
