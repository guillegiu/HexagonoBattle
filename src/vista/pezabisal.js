// El pez abisal gigante del fondo del océano. Mira a +x. El cuerpo es una piel continua por secciones, de la cola al hocico,
// y la boca es un hueco de verdad: paladar, mandíbula con lengua, cachetes que se estiran y una garganta con costillas que se pierde hacia adentro.
import * as THREE from 'three';
import { M, poner } from './modelos.js';
import { luz, bola, barra, suelto, fundir } from './construcciones.js';
import { sr } from './mares.js';
import { destello, encendido, mezcla, s } from './secuencias-base.js';

// Curva por puntos [x, valor], suave entre uno y otro.
const curva = P => x => { let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; const at = j => P[Math.max(0, Math.min(P.length - 1, j))], [x0, a] = P[i], [x1, b] = P[i + 1], w = x1 - x0, u = Math.min(1, Math.max(0, (x - x0) / w)), pend = j => { const p = at(j - 1), q = at(j + 1); return (q[1] - p[1]) / (q[0] - p[0]); }, m = pend(i) * w, n = pend(i + 1) * w, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * b + (u3 - u2) * n; };
const LOMO = curva([[-3.3, 0.36], [-2.6, 0.52], [-1.7, 1.12], [-0.7, 1.72], [0.3, 1.92], [1.1, 1.72], [1.8, 1.25], [2.4, 0.72], [2.8, 0.04]]);
const PANZA = curva([[-3.3, -0.3], [-2.6, -0.42], [-1.7, -1], [-0.7, -1.6], [0.4, -1.62]]);
const ANCHO = curva([[-3.3, 0.12], [-2.6, 0.32], [-1.7, 0.92], [-0.7, 1.5], [0.3, 1.78], [1.1, 1.68], [1.8, 1.36], [2.4, 0.86], [2.8, 0.2]]);
const LABIO = curva([[-3.3, 0], [-1.5, -0.12], [0.4, -0.55], [1.2, -0.42], [2, -0.18], [2.8, 0.02]]);
// La mandíbula, desde la bisagra: hondo, medio ancho y borde.
const HONDO = curva([[0, -1.02], [0.8, -1.05], [1.6, -0.82], [2.2, -0.42], [2.55, -0.1]]), QUIJADA = curva([[0, 1.74], [0.8, 1.64], [1.5, 1.28], [2.1, 0.8], [2.55, 0.16]]), BORDE = curva([[0, 0], [1.2, 0.06], [2.55, 0.16]]);
// Con un brillo mínimo, fundir() no lo cambia por el material común y la pieza conserva lo pintado por código.
const PROPIO = 0x010101;
const BISAGRA = [0.4, -0.55], pot = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);

// Piel por secciones: f(u, v) devuelve [x, y, z, rugosidad]. cierra: la sección da toda la vuelta.
function piel(nu, nv, f, cierra = false) {
  const pos = [], rug = [], idx = [], fila = cierra ? nv : nv + 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j < fila; j++) { const [x, y, z, r = 0] = f(i / nu, j / nv); pos.push(x, y, z); rug.push(r); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * fila + j, b = i * fila + (j + 1) % fila, c = a + fila, d = b + fila; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (rug.some(r => r)) g.setAttribute('rugoso', new THREE.Float32BufferAttribute(rug, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Un punto del lomo: x a lo largo, a de 0 (labio izquierdo) a PI (labio derecho). Con a negativo, la panza.
const enPiel = (x, a, fuera = 0) => { const m = LABIO(x), c = Math.cos(a), q = Math.sin(a); return [x, m + (q >= 0 ? LOMO(x) - m : m - PANZA(Math.min(0.4, x))) * pot(q, 0.92) * (1 + fuera), ANCHO(x) * pot(c, 0.82) * (1 + fuera)]; };
// Aleta: púas y, entre ellas, una tela con el borde comido.
function aleta(g, puas, tela, hueso, r = 0.05) {
  const pos = [], v = (a, b, u) => a.map((q, i) => mezcla(q, b[i], u));
  puas.forEach(([a, b], i) => { barra(g, a, b, r, r * 0.25, hueso, 5); if (!i) return; const [c, d] = puas[i - 1], e = v(v(c, d, 0.78), v(a, b, 0.78), 0.5), f = v(c, a, 0.5), p = v(c, d, 0.94), q = v(a, b, 0.94); pos.push(...c, ...p, ...f, ...f, ...p, ...e, ...f, ...e, ...q, ...f, ...q, ...a); });
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.computeVertexNormals(); poner(g, o, tela);
}

export function crearPezAbisal(k, padre) {
  const pez = suelto(padre), cabeza = suelto(pez), cuerpo = suelto(cabeza), boca = suelto(cabeza, ...BISAGRA, 0), cola = suelto(cabeza, -3.15, 0.03, 0);
  const propio = (base) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true, side: THREE.DoubleSide, ...base }); k.propios.push(m); return m; };
  const oscuro = M(0x1c2c3e), hueso = propio({ color: 0xeef0d8, emissive: 0x8a9478, emissiveIntensity: 0.42, side: THREE.FrontSide }), pua = propio({ color: 0x9fb4ae, emissive: 0x2a4a50, emissiveIntensity: 0.4 }), tela = propio({ color: 0x2f6478, emissive: 0x16465a, emissiveIntensity: 0.55 });
  // La piel se aclara cerca del farol, que es la única luz ahí abajo, y el contorno se despega del agua oscura.
  const luzPropia = (x, y) => `totalEmissiveRadiance += diffuseColor.rgb * vec3(0.55, 1.5, 1.35) * exp(-distance(vP, vec3(${x}, ${y}, 0.0)) * 0.6) * 1.7 + diffuseColor.rgb * 0.2 + vec3(0.03, 0.13, 0.17) * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.6) ; if (!gl_FrontFacing) { totalEmissiveRadiance = vec3(0.0); diffuseColor.rgb *= 0.15; }`;
  const cuero = (x, y, panza) => encendido(k, { color: 0x34495f, side: THREE.DoubleSide, emissive: PROPIO }, {}, {
    datos: 'attribute float rugoso;', forma: 'transformed += normal * rugoso * ((n3(position * 2.2) - 0.5) * 0.42 + (n3(position * 6.0) - 0.5) * 0.2); vP = transformed;',
    color: `float ma = f3(vP * 1.7); diffuseColor.rgb *= 0.2 + 1.7 * f3(vP * 2.4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.09, 0.15), smoothstep(0.5, 0.6, ma) * 0.7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.55, 0.48), smoothstep(${panza[0]}, ${panza[1]}, vP.y) * 0.55);`, brillo: luzPropia(x, y) });
  const pielArriba = cuero('3.4', '2.45', ['-0.2', '-1.5']), pielAbajo = cuero('3.0', '3.0', ['0.1', '-0.9']);
  // La carne se ve sola: rosada en la entrada, más honda y oscura hacia la garganta. vP.x es cuánto falta para salir.
  const carne = (color, x0, fondo = false) => encendido(k, { color, side: THREE.DoubleSide, roughness: 0.7, emissive: PROPIO }, {}, { color: `diffuseColor.rgb *= 0.75 + 0.5 * f3(vP * 3.2); float aden = smoothstep(${x0} - 2.4, ${x0} + 1.0, vP.x);`, brillo: `diffuseColor.rgb *= mix(0.05, 0.5, aden); totalEmissiveRadiance += diffuseColor.rgb * 0.7${fondo ? ' + vec3(0.03, 0.42, 0.34) * exp(-distance(vP, vec3(-1.9, -0.45, 0.0)) * 2.6) * (0.8 + 0.2 * sin(uT * 2.6))' : ''};` });
  const adentro = carne(0x9c2436, '1.0', true), piso = carne(0x9c2638, '0.9'), lengua = carne(0xd8506a, '0.7');

  // Cuerpo: anillos cerrados de la cola a la bisagra, y de ahí al hocico solo la mitad de arriba.
  const suave = x => 1 - s(x, -0.4, 0.36);
  poner(cuerpo, piel(26, 34, (u, v) => { const x = mezcla(-3.3, 0.4, u); return [...enPiel(x, v * Math.PI * 2 <= Math.PI ? v * Math.PI * 2 : v * Math.PI * 2 - Math.PI * 2), suave(x)]; }, true), pielArriba);
  poner(cuerpo, piel(20, 20, (u, v) => { const x = mezcla(0.4, 2.8, Math.sin(u * Math.PI / 2)), b = Math.min(1, Math.min(v, 1 - v) * 6); return [...enPiel(x, v * Math.PI), b * s(x, 0.44, 1) * s(2.8 - x, 0, 0.4)]; }), pielArriba);
  // Paladar con pliegues, que sigue en la garganta.
  poner(cuerpo, piel(26, 16, (u, v) => { const x = mezcla(0.34, 2.5, Math.sin(u * Math.PI / 2)), m = LABIO(x), a = v * Math.PI, pl = 1 - 0.07 * (0.5 + 0.5 * Math.sin(x * 15)); return [x, m + (LOMO(x) - m) * 0.55 * (1 - 0.65 * s(x, 1.5, 2.4)) * Math.sin(a) * pl, ANCHO(x) * 0.96 * pot(Math.cos(a), 0.8)]; }), adentro);
  const HOYO = curva([[-1.9, 0.2], [-1.2, 0.5], [-0.4, 0.82], [0.4, 1]]);
  const tubo = (x, a, k2 = 1) => { const h = HOYO(x) * k2, y = mezcla(-0.5, LABIO(0.4), s(x, -1.5, 0.4)), q = Math.sin(a); return [x, y + (q >= 0 ? (LOMO(0.4) - LABIO(0.4)) * 0.55 : 0.98) * q * h, ANCHO(0.4) * 0.95 * pot(Math.cos(a), 0.8) * h]; };
  poner(cuerpo, piel(20, 24, (u, v) => tubo(mezcla(0.55, -1.9, u), v * Math.PI * 2, 1 - 0.06 * (0.5 + 0.5 * Math.sin(u * 32))), true), adentro);
  // Costillas de la garganta y una segunda ronda de dientes, bien adentro.
  for (const x of [0.1, -0.4, -0.85, -1.25]) { const P = Array.from({ length: 20 }, (_, i) => new THREE.Vector3(...tubo(x, i / 20 * Math.PI * 2, 0.95))); poner(cuerpo, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), 32, 0.07 * HOYO(x) + 0.02, 6, true), lengua); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; barra(cuerpo, tubo(-0.62, a, 0.97), tubo(-0.45, a, 0.55), 0.06, 0.008, hueso, 5); }

  // Labios: un cordón grueso que sigue el borde. Los dientes nacen de ahí.
  const borde = (x, l) => new THREE.Vector3(x, LABIO(x), l * ANCHO(x) * 0.98), bordeAbajo = (x, l) => new THREE.Vector3(x, BORDE(x), l * QUIJADA(x) * 0.98);
  const contorno = (f, x0, x1, n = 14) => { const P = []; for (let i = 0; i <= n; i++) P.push(f(mezcla(x0, x1, Math.sin(i / n * Math.PI / 2)), 1)); for (let i = n - 1; i >= 0; i--) P.push(f(mezcla(x0, x1, Math.sin(i / n * Math.PI / 2)), -1)); return new THREE.CatmullRomCurve3(P); };
  const arriba = contorno(borde, 0.4, 2.78), abajo = contorno(bordeAbajo, 0, 2.53);
  poner(cuerpo, new THREE.TubeGeometry(arriba, 70, 0.13, 8), oscuro); poner(boca, new THREE.TubeGeometry(abajo, 70, 0.13, 8), oscuro);
  const diente = (g, p, dir, largo, r) => { const m = [p.x + dir[0] * largo * 0.55, p.y + dir[1] * largo * 0.55, p.z + dir[2] * largo * 0.55]; barra(g, [p.x, p.y, p.z], m, r, r * 0.62, hueso, 6); barra(g, m, [m[0] + (dir[0] * 0.45 - 0.12) * largo, m[1] + dir[1] * largo * 0.45, m[2] + (dir[2] * 0.45 - Math.sign(p.z) * 0.06) * largo], r * 0.62, 0.008, hueso, 6); };
  for (let i = 0; i < 21; i++) { const u = 0.13 + i / 20 * 0.74, p = arriba.getPoint(u), f = 1 - Math.abs(u - 0.5) * 1.5; diente(cuerpo, p, [0.1, -1, 0], (0.28 + 0.62 * f * (0.45 + sr(i) * 0.55)) * (i % 2 ? 0.55 : 1.05), 0.075); }
  for (let i = 0; i < 20; i++) { const u = 0.15 + i / 19 * 0.7, p = abajo.getPoint(u), f = 1 - Math.abs(u - 0.5) * 1.4; diente(boca, p, [0.16, 1, Math.sign(p.z) * 0.08], (0.3 + 0.72 * f * (0.45 + sr(i, 2) * 0.55)) * (i % 2 ? 1.05 : 0.55), 0.078); }
  // Mandíbula: por fuera cuero, por dentro el piso de la boca y la lengua.
  poner(boca, piel(20, 20, (u, v) => { const x = mezcla(-0.25, 2.55, Math.sin(u * Math.PI / 2)), q = Math.max(0, x), a = (1 - v) * Math.PI; return [x, BORDE(q) + (HONDO(q) - BORDE(q)) * pot(Math.sin(a), 0.85), QUIJADA(q) * pot(Math.cos(a), 0.82), Math.min(1, Math.min(v, 1 - v) * 6) * 0.6 * s(2.55 - x, 0, 0.4)]; }), pielAbajo);
  poner(boca, piel(20, 16, (u, v) => { const x = mezcla(-0.5, 2.5, Math.sin(u * Math.PI / 2)), q = Math.max(0, x), a = v * Math.PI; return [x, BORDE(q) + (HONDO(q) - BORDE(q)) * 0.62 * Math.sin(a), QUIJADA(q) * 0.985 * pot(Math.cos(a), 0.8)]; }), piso);
  poner(boca, piel(18, 14, (u, v) => { const x = mezcla(-0.75, 1.85, u), a = v * Math.PI * 2, w = 0.62 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (x - 0.7) / 1.15), 2))) + 0.01, c = Math.cos(a), surco = Math.exp(-c * c * 14) * 0.09; return [x, -0.44 + 0.14 * Math.sin(u * 4.4) + (Math.sin(a) > 0 ? 0.2 * Math.sin(a) - surco : 0.14 * Math.sin(a)) * Math.min(1, w * 2.2), c * w]; }, true), lengua);

  // Ojos hundidos, con la ceja dura encima.
  const mira = new THREE.Vector3();
  for (const l of [1, -1]) {
    const a = l > 0 ? 0.74 : Math.PI - 0.74, p = enPiel(1.42, a, -0.07), o = new THREE.Group(); o.position.set(...p); cuerpo.add(o); mira.set(0.86, 0.12, l * 0.62).normalize(); o.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), mira);
    poner(o, new THREE.SphereGeometry(0.33, 20, 14), luz(0xe2f07a, 1.1)); poner(o, new THREE.SphereGeometry(1, 14, 10).scale(0.08, 0.27, 0.19), luz(0xff9a2e, 1), 0.27, 0, 0); poner(o, new THREE.SphereGeometry(1, 12, 8).scale(0.07, 0.23, 0.065), M(0x080a04), 0.31, 0, 0);
    poner(o, new THREE.TorusGeometry(0.36, 0.11, 8, 20).rotateY(Math.PI / 2), oscuro, 0.02, 0, 0); const ce = poner(o, new THREE.SphereGeometry(1, 14, 8).scale(0.34, 0.15, 0.5), oscuro, 0.08, 0.33, 0); ce.rotation.set(l * 0.42, 0, -0.2);
    for (let i = 0; i < 4; i++) { const b = (l > 0 ? 1.02 + i * 0.05 : Math.PI - 1.02 - i * 0.05), x = 1.5 - i * 0.36; barra(cuerpo, enPiel(x, b, -0.03), enPiel(x - 0.3, b, 0.2 + i * 0.02), 0.08, 0.012, pua, 5); }
    // Agallas, la línea de luces del costado y las verrugas.
    for (let i = 0; i < 4; i++) { const P = Array.from({ length: 7 }, (_, j) => { const b = 0.62 - j * 0.2, x = -0.05 - i * 0.24 - Math.sin(j / 6 * Math.PI) * 0.17; return new THREE.Vector3(...enPiel(x, l > 0 ? b : Math.PI - b, 0.012)); }); poner(cuerpo, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 14, 0.05, 5), oscuro); }
    for (let i = 0; i < 10; i++) { const x = -0.95 - i * 0.23, b = 0.2 + Math.sin(i * 0.7) * 0.07; bola(cuerpo, 0.075 - i * 0.004, luz(0x6affea, 1.5), ...enPiel(x, l > 0 ? b : Math.PI - b, 0.05)); }
    for (let i = 0; i < 22; i++) { const x = -2.4 + sr(i, 3) * 4, b = 0.3 + sr(i, 4) * 1.15; if (Math.abs(x - 1.42) < 0.6 && b < 1.1) continue; bola(cuerpo, 0.05 + sr(i, 5) * 0.08, oscuro, ...enPiel(x, l > 0 ? b : Math.PI - b, 0)); }
    // Aletas del costado y de abajo.
    aleta(cuerpo, Array.from({ length: 7 }, (_, i) => { const q = enPiel(-0.98 - i * 0.03, l > 0 ? -0.1 - i * 0.075 : Math.PI + 0.1 + i * 0.075), g = 0.5 - i * 0.26, L = 1.35 - Math.abs(i - 2) * 0.13; return [q, [q[0] - Math.cos(g) * L, q[1] + Math.sin(g) * L * 0.8, q[2] + l * 0.62 * L]]; }), tela, pua, 0.045);
  }
  aleta(cuerpo, Array.from({ length: 11 }, (_, i) => { const x = 0.55 - i * 0.29, h = 0.5 + 0.75 * Math.sin((i + 1.4) / 12.5 * Math.PI); return [[x, LOMO(x) - 0.08, 0], [x - 0.42 - i * 0.02, LOMO(x) + h, 0]]; }), tela, pua, 0.06);
  aleta(cuerpo, Array.from({ length: 6 }, (_, i) => { const x = -1.45 - i * 0.24; return [[x, PANZA(x) + 0.08, 0], [x - 0.42, PANZA(x) - 0.75 + i * 0.07, 0]]; }), tela, pua, 0.045);
  aleta(cola, Array.from({ length: 11 }, (_, i) => { const a = (i - 5) / 5, L = 1.45 + Math.abs(a) * 0.55; return [[0, a * 0.3, 0], [-Math.cos(a * 0.95) * L, Math.sin(a * 0.95) * L, 0]]; }), tela, pua, 0.055);
  // La caña y el farol.
  const caña = new THREE.CatmullRomCurve3([[0.75, 1.75, 0], [1.05, 2.7, 0], [1.9, 3.3, 0], [2.8, 3.15, 0], [3.4, 2.6, 0]].map(q => new THREE.Vector3(...q))); for (let i = 0; i < 12; i++) barra(cuerpo, caña.getPoint(i / 12).toArray(), caña.getPoint((i + 1) / 12).toArray(), 0.1 - i * 0.005, 0.095 - i * 0.005, oscuro, 6);
  const farol = suelto(cabeza, 3.4, 2.45, 0); bola(farol, 0.27, luz(0x9affea, 2.2), 0, 0, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; barra(farol, [Math.cos(a) * 0.16, -0.16, Math.sin(a) * 0.16], [Math.cos(a) * 0.3, -0.62 - sr(i) * 0.2, Math.sin(a) * 0.3], 0.03, 0.006, luz(0x6affea, 0.9), 4); }
  for (const g of [cuerpo, boca, cola]) fundir(g);

  // Cachetes: la piel que une los dos labios se estira con la boca.
  const NA = 9, NB = 6, cach = [1, -1].map(l => { const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((NA + 1) * (NB + 1) * 3), 3)); for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) { const a = i * (NB + 1) + j; idx.push(a, a + NB + 1, a + 1, a + 1, a + NB + 1, a + NB + 2); } g.setIndex(idx); const o = poner(cabeza, g, tela); o.material = propio({ color: 0x7a3448, emissive: 0x4a1a2c, emissiveIntensity: 0.6, roughness: 0.5 }); o.frustumCulled = false; return { l, p: g.attributes.position }; });
  const brillo = destello(k, 0x8affea, farol), brOjos = destello(k, 0xd8ff8a, cabeza); brOjos.position.set(2.2, 0.8, 0);
  return { pez, brillo, brOjos,
    // abre: cuánto abre la boca. colea: giro de la cola.
    pose(abre, colea) {
      boca.rotation.z = -abre; cabeza.rotation.z = abre * 0.16; cola.rotation.y = colea;
      const c = Math.cos(-abre), q = Math.sin(-abre);
      for (const { l, p } of cach) {
        for (let i = 0; i <= NA; i++) for (let j = 0; j <= NB; j++) { const v = j / NB, comba = Math.sin(v * Math.PI), u = i / NA * (1 - 0.55 * comba), a = borde(0.4 + u * 1.15, l), b = bordeAbajo(u * 1.15, l), bx = BISAGRA[0] + b.x * c - b.y * q, by = BISAGRA[1] + b.x * q + b.y * c; p.setXYZ(i * (NB + 1) + j, mezcla(a.x, bx, v), mezcla(a.y, by, v), mezcla(a.z, b.z, v) * (1 - 0.06 * comba)); }
        p.needsUpdate = true;
      }
    } };
}
