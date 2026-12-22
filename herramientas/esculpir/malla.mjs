// Convierte un volumen en malla (redes de superficie), la simplifica donde es lisa y le calcula sombra y filo por vértice.
import { MeshoptSimplifier as S, MeshoptEncoder as E } from 'meshoptimizer';
await S.ready; await E.ready;

export function mallar(f, [x0, y0, z0, x1, y1, z1], h, { max = 30000, error = 0.0015, entorno = f, ao = 0.05, filo = h * 2.2 } = {}) {
  const B = 8, nx = Math.ceil((x1 - x0) / h / B), ny = Math.ceil((y1 - y0) / h / B), nz = Math.ceil((z1 - z0) / h / B);
  const bloques = new Map(), radio = h * B * 0.5 * Math.sqrt(3) * 1.35 + h, N = B + 1;
  const clave = (a, b, c) => (a * ny + b) * nz + c;
  for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) for (let c = 0; c < nz; c++) {
    const ox = x0 + a * B * h, oy = y0 + b * B * h, oz = z0 + c * B * h, m = B * h / 2;
    if (Math.abs(f(ox + m, oy + m, oz + m)) > radio) continue;
    const v = new Float32Array(N * N * N); let neg = false, pos = false;
    for (let i = 0, q = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++, q++) { const d = f(ox + i * h, oy + j * h, oz + k * h); v[q] = d; if (d < 0) neg = true; else pos = true; }
    if (neg && pos) bloques.set(clave(a, b, c), { a, b, c, ox, oy, oz, v, id: new Int32Array(B * B * B).fill(-1) });
  }
  const P = [];
  const grad = (x, y, z, e) => { const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; return [gx / l, gy / l, gz / l, l / (2 * e)]; };
  for (const b of bloques.values()) {
    const { v } = b;
    for (let i = 0; i < B; i++) for (let j = 0; j < B; j++) for (let k = 0; k < B; k++) {
      let sx = 0, sy = 0, sz = 0, n = 0;
      const val = (p, q, r) => v[((i + p) * N + j + q) * N + k + r];
      const ar = (p, q, r, p2, q2, r2) => { const a = val(p, q, r), c = val(p2, q2, r2); if ((a < 0) === (c < 0)) return; const t = a / (a - c); sx += p + (p2 - p) * t; sy += q + (q2 - q) * t; sz += r + (r2 - r) * t; n++; };
      for (let p = 0; p < 2; p++) for (let q = 0; q < 2; q++) { ar(0, p, q, 1, p, q); ar(p, 0, q, p, 1, q); ar(p, q, 0, p, q, 1); }
      if (!n) continue;
      let x = b.ox + (i + sx / n) * h, y = b.oy + (j + sy / n) * h, z = b.oz + (k + sz / n) * h;
      // Se acerca a la superficie real sin salirse de su celda.
      const d = f(x, y, z), g = grad(x, y, z, h * 0.3), t = Math.max(-h * 0.5, Math.min(h * 0.5, d / Math.max(0.5, g[3])));
      b.id[(i * B + j) * B + k] = P.length / 3; P.push(x - g[0] * t, y - g[1] * t, z - g[2] * t);
    }
  }
  const de = (a, b, c, i, j, k) => { if (i < 0) { a--; i += B; } if (j < 0) { b--; j += B; } if (k < 0) { c--; k += B; } if (a < 0 || b < 0 || c < 0) return -1; const q = bloques.get(clave(a, b, c)); return q ? q.id[(i * B + j) * B + k] : -1; };
  const I = [];
  for (const b of bloques.values()) for (let i = 0; i < B; i++) for (let j = 0; j < B; j++) for (let k = 0; k < B; k++) {
    const { v, a, b: bb, c } = b, o = v[(i * N + j) * N + k] < 0;
    const cara = (otro, c1, c2, c3) => { if (o === otro) return; const q0 = de(a, bb, c, i, j, k), q1 = de(a, bb, c, ...c1), q2 = de(a, bb, c, ...c2), q3 = de(a, bb, c, ...c3); if (q0 < 0 || q1 < 0 || q2 < 0 || q3 < 0) return; if (o) I.push(q0, q1, q2, q0, q2, q3); else I.push(q0, q2, q1, q0, q3, q2); };
    cara(v[((i + 1) * N + j) * N + k] < 0, [i, j - 1, k], [i, j - 1, k - 1], [i, j, k - 1]);
    cara(v[(i * N + j + 1) * N + k] < 0, [i, j, k - 1], [i - 1, j, k - 1], [i - 1, j, k]);
    cara(v[(i * N + j) * N + k + 1] < 0, [i - 1, j, k], [i - 1, j - 1, k], [i, j - 1, k]);
  }
  let idx = new Uint32Array(I); const pos = new Float32Array(P), crudo = idx.length / 3;
  if (!crudo) throw new Error('pieza vacía');
  const esc = S.getScale(pos, 3);
  if (crudo > max) idx = S.simplify(idx, pos, 3, max * 3, error / esc, ['Permissive'])[0];
  // Compactar y reordenar.
  const [remap, n] = E.reorderMesh(idx, true, true), Q = new Float32Array(n * 3);
  for (let i = 0; i < remap.length; i++) if (remap[i] < n) for (let k = 0; k < 3; k++) Q[remap[i] * 3 + k] = pos[i * 3 + k];
  const nor = new Float32Array(n * 3), som = new Float32Array(n), fil = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2], g = grad(x, y, z, h * 0.6);
    nor.set(g.slice(0, 3), i * 3);
    let a = 0, w = 0; for (let k = 1; k <= 5; k++) { const e = ao * k * k / 25, p = 1 / k; a += Math.max(0, Math.min(1, entorno(x + g[0] * e, y + g[1] * e, z + g[2] * e) / e)) * p; w += p; }
    som[i] = a / w;
    const d1 = f(x + g[0] * filo, y + g[1] * filo, z + g[2] * filo) / filo, d2 = -f(x - g[0] * filo, y - g[1] * filo, z - g[2] * filo) / filo;
    fil[i] = Math.max(0, Math.min(1, 0.5 + (d1 - d2) * 0.5)); // 0.5 plano, más alto en los filos, más bajo en los huecos
  }
  return { pos: Q, nor, som, fil, idx, n, crudo };
}

// Empaqueta varias piezas en un solo archivo: largo del índice, índice JSON y datos comprimidos.
export function empacar(piezas) {
  const datos = [], indice = {}; let off = 0;
  const mete = b => { const o = off; datos.push(b); off += b.length; const r = (4 - (off & 3)) & 3; if (r) { datos.push(new Uint8Array(r)); off += r; } return [o, b.length]; };
  for (const [nombre, m] of Object.entries(piezas)) {
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < m.n; i++) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], m.pos[i * 3 + k]); mx[k] = Math.max(mx[k], m.pos[i * 3 + k]); }
    const lado = Math.max(...mx.map((v, k) => v - mn[k])), buf = new ArrayBuffer(m.n * 12), u16 = new Uint16Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf);
    for (let i = 0; i < m.n; i++) {
      for (let k = 0; k < 3; k++) { u16[i * 6 + k] = Math.round((m.pos[i * 3 + k] - mn[k]) / lado * 65535); i8[i * 12 + 8 + k] = Math.round(m.nor[i * 3 + k] * 127); }
      u8[i * 12 + 6] = Math.round(m.som[i] * 255); u8[i * 12 + 7] = Math.round(m.fil[i] * 255);
    }
    const v = E.encodeVertexBufferLevel(u8, m.n, 12, 3, 0), ix = E.encodeIndexBuffer(new Uint8Array(m.idx.buffer, m.idx.byteOffset, m.idx.byteLength), m.idx.length, 4);
    indice[nombre] = { n: m.n, i: m.idx.length, min: mn.map(a => +a.toFixed(5)), lado: +lado.toFixed(5), v: mete(v), ix: mete(ix) };
  }
  const js = Buffer.from(JSON.stringify(indice)), rel = (4 - (js.length & 3)) & 3, cab = Buffer.alloc(4); cab.writeUInt32LE(js.length + rel);
  return Buffer.concat([cab, js, Buffer.alloc(rel, 32), ...datos]);
}
