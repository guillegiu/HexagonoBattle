// Los dados de los imperios, la calabaza y el cerezo: cuerpo dibujado en 3D, figura del 1 y lo que le pasa al piso.
// dadosvivos.js los pone en marcha igual que a los de lava y hielo.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RUIDO } from './lavaviva.js';

const TAU = Math.PI * 2, { sin, cos, abs, max, min } = Math;
// Aparece con un rebote, y arranca y frena suave.
export const salto = (s, d = 0.35) => { const x = min(1, max(0, s / d)); return x <= 0 ? 0 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; };
export const suave = (s, d) => { const x = min(1, max(0, s / d)); return x * x * (3 - 2 * x); };

// ---------- Piezas: varias formas de distinto color en una sola malla

const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), W = new THREE.Vector3(), MX = new THREE.Matrix4(), COL = new THREE.Color();
function parte(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(MX.compose(V.set(...p), Q.setFromEuler(E.set(...r)), W.set(...s)));
  COL.set(color);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) COL.toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.deleteAttribute('uv');
  return g;
}
const unir = partes => mergeGeometries(partes.flat());
const esf = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const caja = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const cono = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const cil = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const mate = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, ...o });
const metal = () => mate({ roughness: 0.28, metalness: 0.35 });
const brasa = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
const fulgor = color => brasa(color, { transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
const pon = (g, geo, m, sombra = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = sombra; g.add(o); return o; };
const ORO = 0xf2c04a;
// Muchas copias de una pieza en un solo dibujo. set(i, x, y, z, rx, ry, rz, escala o [x, y, z]).
function enjambre(g, geo, m, n, sombra = true) {
  const o = new THREE.InstancedMesh(geo, m, n);
  o.castShadow = sombra; o.frustumCulled = false; g.add(o);
  o.userData.set = (i, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => {
    const [a, b, c] = Array.isArray(s) ? s : [s, s, s];
    o.setMatrixAt(i, MX.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), W.set(max(a, 1e-4), max(b, 1e-4), max(c, 1e-4))));
    o.instanceMatrix.needsUpdate = true;
  };
  for (let i = 0; i < n; i++) o.userData.set(i, 0, 0, 0, 0, 0, 0, 0);
  return o;
}
// Hoja, pétalo o pluma: nace en el origen y crece hacia +y, con la punta apenas levantada.
function hoja(largo, ancho, color, { punta = 0.55, curva = 0.12, borde = null } = {}) {
  const N = 7, tira = (an, c, z) => {
    const pos = [];
    const p = (i, s) => { const v = i / N, w = an * Math.pow(sin(Math.PI * Math.pow(v, punta) * 0.985 + 0.02), 0.8) * s; return [w, v * largo, z + curva * v * v + abs(s) * an * 0.28 * (1 - v)]; };
    for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const a = p(i, 0), b = p(i, s), d = p(i + 1, 0), e = p(i + 1, s); pos.push(...(s > 0 ? [a, b, e, a, e, d] : [a, e, b, a, d, e]).flat()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    return parte(g, c);
  };
  return borde ? unir([tira(ancho / 2, borde, 0), tira(ancho / 2 * 0.68, color, 0.008)]) : tira(ancho / 2, color, 0);
}
const dosCaras = o => mate({ side: THREE.DoubleSide, ...o });

// ---------- Cintas que salen del 1, doblan en el canto y bajan por el costado

// Punto a la distancia q del borde del 1, en la dirección a: posición, hacia dónde mira la superficie y hacia dónde se ensancha.
function porCostado(a, q) {
  const ca = cos(a), sa = sin(a), eje = abs(ca) > abs(sa), D = 0.5 / max(abs(ca), abs(sa)), arriba = D - 0.27;
  const l = [eje ? 0 : 1, eje ? 1 : 0], n = [eje ? Math.sign(ca) : 0, eje ? 0 : Math.sign(sa)];
  if (q < arriba - 0.06) return { p: [ca * (0.27 + q), sa * (0.27 + q), 0.012], n: [0, 0, 1], l };
  const c = min(1, (q - arriba + 0.06) / 0.12), an = c * Math.PI / 2, z = q > arriba + 0.06 ? -(q - arriba - 0.06) - 0.09 : 0.012 - 0.1 * (1 - cos(an)), r = D - 0.06, sale = 0.062 * sin(an);
  return { p: [ca * r + n[0] * sale, sa * r + n[1] * sale, z], n: [n[0] * c, n[1] * c, 1 - c], l };
}
function cinta(g, u, a, { ancho = 0.05, largo = 0.95, onda = 0.02, lomo = 0.012, fin = 0.5, semilla = a, avance }, frag) {
  const A = 4, T = 26, pos = [], uv = [], idx = [];
  for (let i = 0; i <= T; i++) for (let j = 0; j <= A; j++) {
    const v = i / T, s = (j / A) * 2 - 1, { p, n, l } = porCostado(a, v * largo), w = ancho * (1 - v * fin) * s + sin(v * 9 + semilla) * onda, h = lomo * (1 - s * s) + 0.004;
    pos.push(p[0] + l[0] * w + n[0] * h, p[1] + l[1] * w + n[1] * h, p[2] + n[2] * h); uv.push(j / A, v);
  }
  for (let i = 0; i < T; i++) for (let j = 0; j < A; j++) { const x = i * (A + 1) + j, y = x + A + 1; idx.push(x, y, x + 1, x + 1, y, y + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...u, uAv: avance, uS2: { value: semilla } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; uniform float uT, uK, uAv, uS2; ${RUIDO}
      void main(){ float s = vU.x * 2.0 - 1.0, v = vU.y, punta = uAv - v, orilla = abs(s); vec3 c = vec3(1.0); ${frag} if (punta < 0.0 || orilla > 0.97) discard; gl_FragColor = vec4(c, 1.0); }` }));
  m.frustumCulled = false; g.add(m);
  return m;
}
const ANGULOS = [0.35, 1.4, 2.42, 3.5, 4.55, 5.6];
const cintas = (g, u, o, frag) => { const avance = { value: 0 }, ms = ANGULOS.map((a, i) => cinta(g, u, a, { ...o, largo: (o.largo || 0.95) + (i % 3) * 0.1, avance }, frag)); return s => { avance.value = s; for (const m of ms) m.visible = s > 0.01; }; };

// Disco con dibujo propio en el hueco del 1.
function disco(g, u, r, frag, z = 0.012, mezcla = {}) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, ...mezcla, vertexShader: 'varying vec2 p; void main(){ p = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 p; uniform float uT, uK, uS; ${RUIDO} void main(){ float r = length(p), a = atan(p.y, p.x), o = 1.0; vec3 c = vec3(0.0); ${frag} gl_FragColor = vec4(c, o * smoothstep(1.0, 0.95, r)); }` }));
  m.position.z = z; g.add(m);
  return m;
}

// ---------- Figuras del 1. Se arman mirando a +z; mover(t, k, s): k despierta de 0 a 1, s segundos desde que despertó.

const mano = () => unir([
  parte(cil(0.022, 0.026, 0.2, 6), 0xe8dfc4, [0, 0.1, 0]), parte(caja(0.09, 0.08, 0.03), 0xf0e8d0, [0, 0.24, 0]),
  ...[-0.036, -0.012, 0.012, 0.036].flatMap((x, i) => [parte(cil(0.009, 0.011, 0.09, 5), 0xf0e8d0, [x * 1.25, 0.32, 0.008], [0.25, 0, -x * 5]), parte(cil(0.004, 0.009, 0.08, 5), 0xe0d6b8, [x * 1.7, 0.385 - (i % 3 ? 0 : 0.012), 0.045], [0.95, 0, -x * 6])]),
  parte(cil(0.006, 0.011, 0.09, 5), 0xf0e8d0, [0.066, 0.25, 0.02], [0.4, 0, -0.95]),
]);

const FIGURAS = {
  muertos(g, u) {
    disco(g, u, 0.33, 'float e = a + 5.0 * r - uT * (1.2 + uK * 2.0); float br = f3(vec2(sin(e), cos(e)) * 2.0 + r * 5.0 - uT * 0.5); float w = pow(0.5 + 0.5 * sin(e * 3.0 + br * 4.0), 3.0); c = mix(vec3(0.05, 0.01, 0.1), vec3(0.45, 0.1, 0.95), w * r) + vec3(0.2, 0.95, 0.5) * pow(br * r, 4.0) * 2.5 * (0.5 + uK); c *= smoothstep(0.1, 0.5, r) + uK * 0.3;');
    const H = 0xf0e8d0, N = 0x0c0414, c = new THREE.Group(), hueso = mate({ emissive: 0x5a18b8, emissiveIntensity: 0.1 }); g.add(c);
    pon(c, unir([
      parte(esf(0.22, 20, 14), H, [0, 0.07, 0.03], [0, 0, 0], [1, 0.97, 0.66]),
      ...[-1, 1].flatMap(s => [parte(esf(0.075), H, [s * 0.135, -0.055, 0.09], [0, 0, 0], [1.1, 0.7, 0.8]), parte(esf(0.07), N, [s * 0.088, 0.03, 0.142], [0, 0, s * 0.25], [1.05, 0.92, 0.5]), parte(caja(0.12, 0.03, 0.05), 0xd8ccaa, [s * 0.085, 0.105, 0.145], [0, 0, s * 0.35]),
        parte(cono(0.045, 0.24, 7), 0x4a3f38, [s * 0.21, 0.24, 0.05], [0.3, 0, -s * 0.75]), parte(cono(0.022, 0.13, 6), 0x2c2420, [s * 0.27, 0.36, 0.09], [0.3, 0, s * 0.25])]),
      parte(cono(0.034, 0.07, 3), N, [0, -0.06, 0.158]), parte(caja(0.19, 0.06, 0.1), H, [0, -0.115, 0.08]),
      ...[-2, -1, 0, 1, 2].map(i => parte(caja(0.027, 0.05, 0.02), 0xfff8e4, [i * 0.036, -0.155, 0.125])),
    ]), hueso);
    const boca = pon(c, unir([parte(caja(0.17, 0.055, 0.09), H, [0, -0.045, 0.02]), ...[-2, -1, 0, 1, 2].map(i => parte(caja(0.025, 0.04, 0.02), 0xfff8e4, [i * 0.034, -0.01, 0.065])), parte(esf(0.05), 0xd8ccaa, [0, -0.065, 0.04], [0, 0, 0], [1.2, 0.5, 0.9])]), hueso);
    const fuego = brasa(0x9a4aff), ojos = [-1, 1].map(s => { const o = pon(c, esf(0.032), fuego, false); o.position.set(s * 0.088, 0.03, 0.172); return o; });
    const llama = [0x7a2cff, 0x3dff9a].map(col => enjambre(g, cono(0.05, 0.3, 6).translate(0, 0.15, 0).rotateX(Math.PI / 2), fulgor(col), 11, false));
    const manos = enjambre(g, mano(), mate(), 6), baja = cintas(g, u, { ancho: 0.05, onda: 0.035, fin: 0.8 }, 'float f = f3(vec2(s * 2.0 + uS2, v * 9.0 - uT * 2.0)); c = mix(vec3(0.12, 0.02, 0.24), vec3(0.5, 0.16, 1.0), f * 1.3) + vec3(0.2, 1.0, 0.55) * smoothstep(0.62, 0.8, f) + smoothstep(0.12, 0.0, punta) * 0.5; orilla += (f - 0.4) * 0.6;');
    return (t, k, s) => {
      const late = 0.5 + 0.5 * sin(t * 4), sube = salto(s - 0.12, 0.5);
      c.scale.setScalar(1 + sube * 0.5); c.position.z = sube * 0.3; c.rotation.set(k * sin(t * 2.6) * 0.16, k * sin(t * 1.9) * 0.2, sin(t * 21) * 0.04 * k);
      boca.position.set(0, -0.17 - k * (0.05 + abs(sin(t * 8)) * 0.05), 0.05);
      ojos.forEach(o => o.scale.setScalar(0.85 + late * 0.3 + k * 0.55)); fuego.color.setRGB(0.55 - 0.3 * k, 0.25 + 0.75 * k * late, 1 - 0.3 * k);
      hueso.emissiveIntensity = 0.06 + late * 0.06 + k * 0.12;
      llama.forEach((l, j) => { for (let i = 0; i < 11; i++) { const a = ((i + j * 0.5) / 11) * TAU + t * (j ? -0.8 : 0.6), v = 0.6 + 0.4 * sin(t * 9 + i * 2.3 + j), r = 0.3 + sube * 0.06; l.userData.set(i, cos(a) * r, sin(a) * r, 0.01, -sin(a) * 0.3, cos(a) * 0.3, 0, [0.35 + sube * 0.7, 0.35 + sube * 0.7, (0.12 + sube * 1.1) * v]); } });
      for (let i = 0; i < 6; i++) { const a = ANGULOS[i] + 0.5, x = salto(s - 0.15 - (i % 3) * 0.09, 0.3), r = 0.2 + x * 0.06; manos.userData.set(i, cos(a) * r, sin(a) * r, 0.03 + x * 0.08, 0.25 + 0.2 * sin(t * 6 + i) * k, 0, a - Math.PI / 2, x * 0.95); }
      baja(suave(s - 0.2, 1.1) * 1.05);
    };
  },
  orcos(g, u) {
    // Un hacha de guerra sobre un escudo: se levanta girando, cae y parte el hierro.
    const HI = 0x7d7670, HO = 0x4a423d, HU = 0xf0e6c8, brillo = metal();
    const escudo = pon(g, unir([
      parte(cil(0.3, 0.32, 0.05, 20), 0x6a4426, [0, 0, 0.02], [Math.PI / 2, 0, 0]), ...[-2, -1, 0, 1, 2].map(i => parte(caja(0.008, 0.58 - abs(i) * 0.07, 0.01), 0x3a2414, [i * 0.1, 0, 0.047])),
      parte(new THREE.TorusGeometry(0.3, 0.026, 6, 24), HO, [0, 0, 0.035]), parte(esf(0.1), HI, [0, 0, 0.03], [0, 0, 0], [1, 1, 0.6]), parte(cono(0.035, 0.1, 6), HU, [0, 0, 0.12], [Math.PI / 2, 0, 0]),
      ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU + 0.39; return parte(cono(0.03, 0.1, 5), HU, [cos(a) * 0.33, sin(a) * 0.33, 0.05], [0, 0, a - Math.PI / 2]); }),
    ]), brillo);
    const f = new THREE.Shape(); f.moveTo(0.02, 0.05); f.quadraticCurveTo(0.12, 0.06, 0.19, 0.17); f.quadraticCurveTo(0.3, 0, 0.19, -0.17); f.quadraticCurveTo(0.12, -0.06, 0.02, -0.05);
    const filo = new THREE.Shape(); filo.moveTo(0.19, 0.17); filo.quadraticCurveTo(0.3, 0, 0.19, -0.17); filo.quadraticCurveTo(0.255, 0, 0.19, 0.17);
    const ex = (sh, d) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.008, bevelSegments: 1 });
    const hacha = pon(g, unir([
      parte(cil(0.02, 0.024, 0.72, 8), 0x5a3a20, [0, -0.06, 0]), ...[-0.34, -0.28, -0.22].map(y => parte(cil(0.027, 0.027, 0.025, 8), 0xa8321c, [0, y, 0])), parte(cil(0.035, 0.035, 0.13, 8), HO, [0, 0.17, 0]), parte(cono(0.035, 0.13, 6), HU, [0, 0.36, 0]), parte(cono(0.03, 0.08, 6), HU, [0, -0.45, 0], [Math.PI, 0, 0]),
      ...[0, Math.PI].flatMap(r => [parte(ex(f, 0.02), HI, [0, 0.17, r ? 0.01 : -0.01], [0, r, 0]), parte(ex(filo, 0.012), 0xe4e0da, [0, 0.17, r ? 0.014 : 0.002], [0, r, 0]), parte(esf(0.018), 0xa8321c, [r ? -0.1 : 0.1, 0.17, 0.02])]),
    ]), brillo);
    const giro = disco(g, u, 0.62, 'float q = fract(a / 3.14159 - uT * 4.5); c = mix(vec3(1.0, 0.45, 0.08), vec3(1.0, 0.85, 0.5), q); o = pow(q, 3.0) * smoothstep(0.35, 0.75, r) * 0.6 * smoothstep(0.05, 0.25, uS) * smoothstep(0.78, 0.6, uS);', 0.5, { blending: THREE.AdditiveBlending });
    const chispas = enjambre(g, new THREE.TetrahedronGeometry(0.035), brasa(0xffb040), 26, false);
    return (t, k, s) => {
      // El hacha sube dando vueltas hasta los 0,6 s y cae en los 0,75.
      const sube = suave(s, 0.45), cae = suave(s - 0.6, 0.15), alto = sube * (1 - cae), tras = max(0, s - 0.75);
      hacha.position.set(0, k * -0.05, 0.1 + alto * 0.75 + cae * 0.08); hacha.scale.setScalar(1 + sube * 0.55);
      hacha.rotation.set(cae * 0.12, sin(t * 60) * 0.12 * Math.exp(-tras * 6) * cae, -0.7 - TAU * 2.25 * suave(s, 0.75) + sin(t * 1.6) * 0.06 * (1 - k));
      giro.position.z = 0.1 + alto * 0.7; giro.visible = s > 0.02 && s < 0.8;
      escudo.position.z = -0.03 * cae; escudo.scale.setScalar(1 + k * 0.12); escudo.rotation.z = cae * 0.3 * Math.exp(-tras * 3) * sin(tras * 30);
      for (let i = 0; i < 26; i++) { const w = tras > 0 ? (tras * (1.1 + (i % 4) * 0.15) + (tras > 0.9 ? i * 0.13 : 0)) % 1 : 0, a = i * 2.399, r = 0.3 + w * (0.5 + (i % 5) * 0.12); chispas.userData.set(i, cos(a) * r, sin(a) * r, 0.05 + w * (1 - w) * 1.9, t * 9 + i, t * 7, 0, w > 0 ? (1 - w) * (tras > 0.9 ? 0.55 : 1.1) : 0); }
    };
  },
  elfos(g, u) {
    disco(g, u, 0.33, 'c = mix(vec3(0.04, 0.2, 0.13), vec3(0.12, 0.6, 0.38), pow(0.5 + 0.5 * sin(a * 8.0 + r * 9.0 - uT), 2.0) * (1.0 - r)) + vec3(0.5, 1.0, 0.65) * smoothstep(0.5, 0.0, r) * (0.35 + 0.5 * uK);');
    const om = metal(); om.side = THREE.DoubleSide;
    const fuera = enjambre(g, hoja(0.33, 0.15, 0xf6d06a, { borde: 0xb98a24, curva: 0.1 }), om, 8), dentro = enjambre(g, hoja(0.25, 0.13, 0x7fe0a8, { borde: 0x2f8a5a, curva: 0.1 }), dosCaras({ roughness: 0.35 }), 8);
    const gema = pon(g, new THREE.OctahedronGeometry(0.105, 0), new THREE.MeshStandardMaterial({ color: 0x2af090, emissive: 0x0fc870, emissiveIntensity: 0.35, roughness: 0.05, flatShading: true }));
    const chicas = enjambre(g, new THREE.OctahedronGeometry(0.035, 0), brasa(0xa8ffd0), 7, false);
    const tallo = cintas(g, u, { ancho: 0.028, largo: 1, onda: 0.045, lomo: 0.028, fin: 0.5 }, 'c = mix(vec3(0.16, 0.36, 0.17), vec3(0.42, 0.68, 0.3), 1.0 - s * s) * (0.8 + 0.3 * n(vec2(s * 3.0, v * 40.0))); c += vec3(0.6, 1.0, 0.6) * smoothstep(0.05, 0.0, abs(fract(v - uT * 0.5) - 0.5)) * 0.35;');
    const hojas = enjambre(g, hoja(0.17, 0.1, 0x57b877, { borde: 0x2f7a4c, curva: 0.05 }), dosCaras(), 42), flores = enjambre(g, unir([...Array.from({ length: 5 }, (_, i) => parte(hoja(0.075, 0.06, 0xffffff, { curva: 0.02 }), 0xf4fbff, [0, 0, 0], [0, 0, (i / 5) * TAU])), parte(esf(0.018, 8, 6), ORO, [0, 0, 0.012])]), dosCaras(), 12);
    const DE = new THREE.Vector3(0, 0, 1), n3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler();
    return (t, k, s) => {
      const late = 0.5 + 0.5 * sin(t * 2.4), ab = salto(s - 0.1, 0.55), br = suave(s - 0.2, 1.2);
      gema.position.z = 0.12 + late * 0.02 + ab * 0.5; gema.rotation.set(0, 0, t * 0.9); gema.scale.set(1 + ab * 0.55, 1 + ab * 0.55, 1.1 + ab * 1.1);
      gema.material.emissiveIntensity = 0.25 + late * 0.2 + k * 0.35;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; fuera.userData.set(i, 0, 0, 0.03, 0, 0, a + ab * 0.4, [1 + ab * 0.75, 1 + ab * 0.85, 1 + late * 0.5 + ab * 1.6]); dentro.userData.set(i, 0, 0, 0.07 + ab * 0.05, 0, 0, a + 0.39 - ab * 0.3, [1 + ab * 0.6, 1 + ab * 0.5, 2 + late + ab * 2.4]); }
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + t * 1.7; chicas.userData.set(i, cos(a) * 0.4, sin(a) * 0.4, 0.45 + sin(t * 3 + i * 2) * 0.07, t * 2, t + i, 0, ab); }
      tallo(br * 1.05);
      for (let i = 0; i < 42; i++) { const v = 0.12 + ((i % 7) / 7) * 0.85, { p, n, l } = porCostado(ANGULOS[Math.floor(i / 7)], v * 1.05), x = salto(br * 1.05 - v, 0.12), la = i % 2 ? 1 : -1; n3.set(...n); q1.setFromUnitVectors(DE, n3); e1.setFromQuaternion(q1.multiply(new THREE.Quaternion().setFromAxisAngle(DE, la * 1.2 + i + sin(t * 2 + i) * 0.15))); hojas.userData.set(i, p[0] + n[0] * 0.02, p[1] + n[1] * 0.02, p[2] + n[2] * 0.02, e1.x, e1.y, e1.z, x);
        if (i < 12) { const vf = i % 2 ? 0.42 : 0.72, f = porCostado(ANGULOS[i >> 1], vf * 1.05); n3.set(...f.n); e1.setFromQuaternion(q1.setFromUnitVectors(DE, n3)); flores.userData.set(i, f.p[0] + f.n[0] * 0.05, f.p[1] + f.n[1] * 0.05, f.p[2] + f.n[2] * 0.05, e1.x, e1.y, e1.z, salto(br * 1.05 - vf - 0.08, 0.15) * 1.25); } }
    };
  },
  egipto(g, u) {
    const AZ = 0x1c4fc8, TU = 0x2ac0c8, c = new THREE.Group(); g.add(c);
    pon(c, unir([
      parte(esf(0.115, 18, 12), AZ, [0, -0.05, 0.05], [0, 0, 0], [0.95, 1.25, 0.72]), parte(esf(0.085), 0x2a66e0, [0, 0.09, 0.055], [0, 0, 0], [1.15, 0.62, 0.75]), parte(esf(0.05), ORO, [0, 0.155, 0.05], [0, 0, 0], [1.25, 0.8, 0.8]), parte(caja(0.012, 0.25, 0.02), ORO, [0, -0.06, 0.13]), parte(caja(0.17, 0.014, 0.02), ORO, [0, 0.045, 0.115]),
      ...[-1, 1].flatMap(s => [[0.1, 0.75], [0, 0.05], [-0.11, -0.7]].flatMap(([y, a]) => [parte(caja(0.11, 0.02, 0.022), ORO, [s * 0.14, y - 0.03, 0.03], [0, 0, s * a]), parte(caja(0.02, 0.06, 0.02), ORO, [s * (0.14 + 0.05 * cos(a)), y - 0.03 + 0.055 * sin(a) + (y < 0 ? -0.03 : 0.03), 0.03])])),
    ]), metal());
    // Alas de plumas: tres hileras por lado, como en los pectorales.
    const pluma = (l, c1, c2) => parte(hoja(l, l * 0.23, c1, { punta: 0.9, curva: 0.01 }), c1);
    const alas = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * 0.05, 0.05, 0.075); c.add(e);
      pon(e, unir([...Array.from({ length: 8 }, (_, i) => parte(pluma(0.36 - i * 0.022, AZ), i % 2 ? AZ : 0x3a7cf0, [0, 0, 0], [0, 0, -s * (1.02 + i * 0.135)])), ...Array.from({ length: 7 }, (_, i) => parte(pluma(0.25 - i * 0.012, TU), i % 2 ? TU : 0x7fe8e0, [0, 0, 0.008], [0, 0, -s * (1.05 + i * 0.15)])), ...Array.from({ length: 6 }, (_, i) => parte(pluma(0.15, ORO), i % 2 ? ORO : 0xe0582a, [0, 0, 0.016], [0, 0, -s * (1.08 + i * 0.17)]))]), dosCaras({ roughness: 0.35 })); return { e, s }; });
    const sol = new THREE.Group(), sm = brasa(0xffa21e), disc = pon(sol, esf(0.07, 20, 12), sm, false), rayos = pon(sol, unir(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU; return parte(cono(0.014, i % 2 ? 0.07 : 0.12, 4), 0xffffff, [cos(a) * 0.12, sin(a) * 0.12, 0], [0, 0, a - Math.PI / 2]); })), brasa(0xffd860), false); g.add(sol);
    const luz = disco(g, u, 0.55, 'float q = pow(0.5 + 0.5 * cos(a * 8.0 + uT * 0.8), 4.0); c = vec3(1.0, 0.72, 0.2); o = (1.0 - r) * (0.35 + q * 0.7) * uK * 0.8;', 0.03, { blending: THREE.AdditiveBlending });
    const arena = cintas(g, u, { ancho: 0.085, onda: 0.02, lomo: 0.022, fin: -0.2 }, 'float f = n(vec2(s * 14.0 + uS2, v * 34.0 - uT * 9.0)) * 0.5 + n(vec2(s * 30.0, v * 60.0 - uT * 13.0)) * 0.5; c = mix(vec3(0.72, 0.5, 0.2), vec3(1.0, 0.88, 0.54), f) * (1.05 - 0.3 * s * s); c += smoothstep(0.8, 0.95, f) * 0.4; orilla += (n(vec2(v * 22.0 - uT * 6.0, uS2)) - 0.5) * 0.7;');
    return (t, k, s) => {
      const ab = salto(s - 0.08, 0.5), aleteo = sin(t * (2 + k * 7));
      c.position.z = ab * 0.3 + k * sin(t * 3.5) * 0.02; c.position.y = -0.03 - ab * 0.07; c.scale.setScalar(0.92 + ab * 0.45);
      for (const { e, s: l } of alas) { e.scale.set(0.62 + ab * 0.6, 0.62 + ab * 0.6, 1); e.rotation.set(0, -l * (0.12 + (0.1 + 0.32 * k) * (0.5 + 0.5 * aleteo)), l * (0.28 - ab * 0.42)); }
      sol.position.set(0, 0.2 + ab * 0.19, 0.08 + ab * 0.42); sol.scale.setScalar(0.85 + ab * 1.05); rayos.rotation.z = t * 0.7; rayos.scale.setScalar(0.55 + 0.45 * k + sin(t * 5) * 0.05); disc.scale.setScalar(1 + sin(t * 4) * 0.04);
      luz.position.set(0, sol.position.y * 0.6, 0.03); luz.scale.setScalar(1 + ab * 0.5);
      arena(suave(s - 0.2, 0.9) * 1.05);
    };
  },
  roma(g, u) {
    const RO = 0xc8202c, dorado = metal();
    // Atrás, un abanico de gladios; adelante, el casco con su penacho; alrededor, el laurel.
    const gladio = unir([parte(cil(0.012, 0.03, 0.3, 4), 0xe8ecf2, [0, 0.23, 0], [0, Math.PI / 4, 0], [1, 1, 0.35]), parte(cono(0.0175, 0.05, 4), 0xe8ecf2, [0, 0.4, 0], [0, Math.PI / 4, 0], [1, 1, 0.35]), parte(caja(0.09, 0.022, 0.035), ORO, [0, 0.075, 0]), parte(cil(0.013, 0.013, 0.07, 6), 0x7a1c22, [0, 0.03, 0]), parte(esf(0.02, 8, 6), ORO, [0, -0.015, 0])]);
    const armas = enjambre(g, gladio, dorado, 10), laurel = enjambre(g, hoja(0.12, 0.055, 0xf6d468, { borde: 0xb8861e, curva: 0.03 }), dosCaras({ roughness: 0.3, metalness: 0.3 }), 40);
    const c = new THREE.Group(); g.add(c);
    pon(c, unir([
      parte(esf(0.17, 20, 14), ORO, [0, 0.03, 0.03], [0, 0, 0], [0.95, 1.02, 0.7]), parte(caja(0.25, 0.04, 0.05), 0xffdf80, [0, 0.055, 0.125]), parte(caja(0.19, 0.055, 0.03), 0x140808, [0, 0.003, 0.125]), parte(caja(0.03, 0.12, 0.05), 0xffdf80, [0, -0.02, 0.14]), parte(caja(0.09, 0.15, 0.03), 0x140808, [0, -0.09, 0.09]),
      ...[-1, 1].flatMap(s => [parte(caja(0.075, 0.18, 0.05), ORO, [s * 0.095, -0.1, 0.105], [0, 0, s * 0.14]), parte(esf(0.018, 8, 6), 0xfff0b0, [s * 0.1, -0.06, 0.135]), parte(esf(0.02, 8, 6), RO, [s * 0.13, 0.055, 0.14])]), parte(caja(0.05, 0.2, 0.05), 0xb8861e, [0, 0.13, 0.1], [0.5, 0, 0]),
    ]), dorado);
    const plumas = enjambre(c, unir([parte(caja(0.036, 0.16, 0.06), RO, [0, 0.25, 0]), parte(caja(0.03, 0.035, 0.05), 0xff6a5a, [0, 0.335, 0])]), mate(), 17);
    const pano = [0, 1, 2, 3].map(i => i * Math.PI / 2 + 0.02), av = { value: 0 }, telas = pano.map((a, i) => cinta(g, u, a, { ancho: 0.17, largo: 0.92, onda: 0, lomo: 0.012, fin: 0, semilla: i * 2, avance: av }, 'float pl = sin(s * 9.0 + sin(v * 6.0 - uT * 3.0) * 0.8); c = mix(vec3(0.5, 0.03, 0.06), vec3(0.86, 0.12, 0.15), 0.5 + 0.5 * pl); float ribete = max(smoothstep(0.72, 0.76, abs(s)) * smoothstep(0.92, 0.88, abs(s)), smoothstep(0.1, 0.09, punta) * smoothstep(0.04, 0.05, punta)); float em = length(vec2(s * 0.17, (v - 0.68) * 0.92)); ribete = max(ribete, smoothstep(0.012, 0.006, abs(em - 0.075))); ribete = max(ribete, smoothstep(0.02, 0.014, abs(abs(s) * 0.17 - (v - 0.63) * 0.35)) * step(em, 0.07)); c = mix(c, vec3(1.0, 0.8, 0.32), ribete);'));
    return (t, k, s) => {
      const ab = salto(s - 0.1, 0.45);
      c.position.z = 0.02 + ab * 0.42; c.scale.setScalar(0.92 + ab * 0.5); c.rotation.set(-0.05 * ab, sin(t * 2.4) * 0.22 * k, 0);
      for (let i = 0; i < 17; i++) plumas.userData.set(i, 0, 0.03, 0.05, 0, 0, -(i / 16 - 0.5) * 2.7 + sin(t * 3 + i * 0.6) * (0.02 + k * 0.03), [1, 0.92 + sin(t * 4 + i * 0.9) * 0.04 + ab * 0.22, 1]);
      for (let i = 0; i < 10; i++) { const x = salto(s - 0.22 - i * 0.035, 0.28), a = (i / 10) * TAU + 0.31; armas.userData.set(i, cos(a) * 0.17 * x, sin(a) * 0.17 * x, 0.1 + x * 0.1, 0, 0, a - Math.PI / 2 + (1 - x) * 1.6, x * 1.25); }
      for (let i = 0; i < 40; i++) { const la = i % 2, j = i >> 1, a = Math.PI * 1.5 + (j < 10 ? 1 : -1) * (0.25 + (j % 10) * 0.275), dir = j < 10 ? 1 : -1, r = 0.285 + ab * 0.11; laurel.userData.set(i, cos(a) * r, sin(a) * r, 0.03 + ab * 0.14 + la * 0.01, 0, 0, a + (dir > 0 ? 0 : Math.PI) + (la ? 0.5 : -0.5) + sin(t * 2 + j) * 0.05, 0.85 + ab * 0.5); }
      av.value = suave(s - 0.15, 0.8) * 1.02; for (const x of telas) x.visible = av.value > 0.01;
    };
  },
  china(g, u) {
    // Un dragón enroscado en el 1: al despertar se desenrosca y rodea el dado persiguiendo la perla.
    const N = 70, RO = 0xe0301e;
    disco(g, u, 0.33, 'float e = a * 3.0 + r * 11.0 - uT * 1.1; float nu = smoothstep(0.55, 0.9, 0.5 + 0.5 * sin(e + 3.0 * n(p * 4.0))); c = mix(vec3(0.02, 0.2, 0.14), vec3(0.1, 0.48, 0.34), nu) + vec3(1.0, 0.75, 0.3) * smoothstep(0.35, 0.0, r) * uK * 0.6;');
    const cuerpo = enjambre(g, unir([parte(esf(0.05, 10, 8), RO, [0, 0, 0], [0, 0, 0], [1, 1.35, 0.9]), parte(cono(0.022, 0.075, 4), ORO, [0, -0.02, 0.06], [Math.PI / 2 - 0.5, 0, 0]), ...[-1, 1].map(s => parte(esf(0.02, 6, 5), 0xffd86a, [s * 0.04, 0, 0], [0, 0, 0], [0.7, 1.6, 0.8]))]), mate({ roughness: 0.3 }), N);
    const cab = new THREE.Group(); g.add(cab);
    pon(cab, unir([
      parte(esf(0.075), RO, [0, 0, 0.01], [0, 0, 0], [1, 1.05, 0.75]), parte(esf(0.05), RO, [0, 0.085, 0], [0, 0, 0], [1.05, 1.25, 0.7]), parte(esf(0.02, 8, 6), ORO, [-0.025, 0.135, 0.025]), parte(esf(0.02, 8, 6), ORO, [0.025, 0.135, 0.025]), parte(caja(0.09, 0.09, 0.012), 0xfff0d0, [0, 0.09, -0.028]),
      ...[-1, 1].flatMap(s => [parte(cil(0.004, 0.015, 0.17, 6), ORO, [s * 0.06, -0.085, 0.06], [0.5, 0, s * 2.75]), parte(cil(0.003, 0.009, 0.08, 5), ORO, [s * 0.11, -0.1, 0.09], [0.3, 0, s * 2]), parte(esf(0.021, 10, 8), 0xfff27a, [s * 0.047, 0.04, 0.05]), parte(esf(0.011, 8, 6), 0x140404, [s * 0.05, 0.05, 0.066]), parte(caja(0.045, 0.014, 0.02), ORO, [s * 0.045, 0.062, 0.062], [0, 0, s * 0.4]),
        ...[0, 1, 2].map(i => parte(cono(0.022, 0.11, 4), i % 2 ? ORO : 0xff7a2a, [s * (0.07 + i * 0.012), -0.02 - i * 0.03, 0.01], [0, 0, s * (2 + i * 0.3)]))]),
    ]), mate({ roughness: 0.3 }));
    const bigotes = [-1, 1].map(s => { const b = pon(cab, parte(new THREE.TorusGeometry(0.1, 0.006, 5, 14, 2.4), ORO, [s * 0.1, 0, 0], [0, 0, s > 0 ? 0.7 : 0]), metal()); b.position.set(s * 0.035, 0.12, 0.01); return { b, s }; });
    const fuego = enjambre(cab, cono(0.05, 0.2, 7).translate(0, 0.1, 0), fulgor(0xff8a1e), 6, false), perla = pon(g, esf(0.06, 18, 12), brasa(0xfff0b0), false), halo = pon(g, esf(0.085, 18, 12), fulgor(0xffb43a), false);
    const pt = new THREE.Vector3(), an = new THREE.Vector3(), rizo = new THREE.Vector3(), AR = new THREE.Vector3(0, 0, 1), xx = new THREE.Vector3(), mm = new THREE.Matrix4(), ee = new THREE.Euler();
    // i = 0 es la cabeza. x mezcla el rollo dormido con la vuelta alrededor del dado.
    const donde = (i, t, x, out) => {
      const v = i / N, a0 = 1.2 + v * 13.5 + sin(t * 1.2) * 0.12, r0 = 0.1 + v * 0.19;
      out.set(cos(a0) * r0, sin(a0) * r0, 0.055 + (1 - v) * 0.045);
      if (x <= 0) return out;
      const a = t * 1.9 - v * 7.4, z = 0.4 - v * 1.08 + sin(t * 3 - v * 12) * 0.05, r = 0.5 + 0.3 * suave(v, 0.34) + sin(t * 4 - v * 18) * 0.03;
      return out.lerp(rizo.set(cos(a) * r, sin(a) * r, z), x);
    };
    const orientar = (p, q) => { xx.crossVectors(an, AR).normalize(); mm.makeBasis(xx, an, rizo.crossVectors(xx, an)); return ee.setFromRotationMatrix(mm); };
    return (t, k, s) => {
      const talla = v => (1 - v ** 2.2 * 0.8) * (0.8 + 1.05 * k);
      for (let i = N; i >= 0; i--) {
        const v = i / N, x = salto(s - 0.05 - v * 0.45, 0.6); donde(i, t, x, pt); donde(max(0, i - 1), t, i ? salto(s - 0.05 - ((i - 1) / N) * 0.45, 0.6) : x, an);
        if (!i) { donde(0, t + 0.02, x, an); if (x <= 0.01) an.set(cab.position.x + 0.3, 0.8, pt.z); }
        an.sub(pt); if (an.lengthSq() < 1e-8) an.set(1, 0, 0); an.normalize(); orientar();
        if (i) cuerpo.userData.set(i - 1, pt.x, pt.y, pt.z, ee.x, ee.y, ee.z, talla(v)); else { cab.position.copy(pt); cab.position.z += 0.04; cab.rotation.copy(ee); cab.scale.setScalar(1.05 + 0.85 * k); }
      }
      for (const { b, s: l } of bigotes) b.rotation.z = l * sin(t * 3) * 0.25;
      for (let i = 0; i < 6; i++) { const w = (t * 2.2 + i / 6) % 1, f = suave(s - 0.7, 0.3) * (0.5 + 0.5 * sin(t * 2.2)); fuego.userData.set(i, sin(i * 9) * 0.02, 0.14 + w * 0.16, 0, 0, 0, sin(t * 9 + i) * 0.25, f * (0.4 + w) * (1.1 - w)); }
      const y = salto(s - 0.1, 0.5); perla.position.set(0, 0, 0.07 + y * (0.42 + sin(t * 3) * 0.04)); perla.scale.setScalar(0.8 + y * 0.9); halo.position.copy(perla.position); halo.scale.setScalar((0.85 + y * 1.1) * (1 + sin(t * 6) * 0.1));
    };
  },
  maya(g, u) {
    const JA = 0x1fa898, OS = 0x0f6a66;
    const rueda = disco(g, u, 0.34, 'float an = r * 4.0, f = floor(an), se = f < 2.0 ? 12.0 : 20.0, g2 = a / 6.28318 * se + uT * (mod(f, 2.0) * 0.5 - 0.25); vec2 q = vec2(fract(g2), fract(an)); vec2 cel = floor(q * vec2(5.0, 5.0)); float gl = step(0.48, h(vec2(floor(g2) + f * 31.0, 3.0) + vec2(min(cel.x, 4.0 - cel.x), cel.y) * 7.0)) * step(0.1, q.x) * step(q.x, 0.9) * step(0.12, q.y) * step(q.y, 0.88); float li = max(smoothstep(0.07, 0.03, q.y), smoothstep(0.93, 0.97, q.y)); c = mix(vec3(0.05, 0.2, 0.2), vec3(0.95, 0.75, 0.28), max(li, gl * 0.75)); c = mix(c, vec3(0.3, 1.0, 0.85), gl * (0.25 + 0.6 * smoothstep(0.4, 0.0, abs(r - fract(uT * 0.6) * 1.3))) * (0.4 + uK));', 0.02);
    const plumas = enjambre(g, unir([hoja(0.5, 0.11, 0x1fc08a, { borde: 0x0c6a58, curva: 0.1, punta: 0.75 }), parte(esf(0.04, 10, 6), 0xf0b030, [0, 0.4, 0.075], [0, 0, 0], [0.8, 1, 0.3]), parte(esf(0.022, 8, 6), 0x1a50d0, [0, 0.4, 0.09], [0, 0, 0], [1, 1, 0.4])]), dosCaras({ roughness: 0.35 }), 18);
    const rojas = enjambre(g, hoja(0.3, 0.08, 0xe0402a, { borde: 0x8a1a14, curva: 0.08 }), dosCaras({ roughness: 0.35 }), 18);
    const pasos = [0.4, 0.32, 0.24, 0.16].map((l, i) => pon(g, unir([parte(caja(l, l, 0.05), i % 2 ? JA : OS), ...[0, 1, 2, 3].map(j => { const a = j * Math.PI / 2; return parte(caja(0.05, 0.05, 0.02), ORO, [cos(a) * (l / 2 - 0.018), sin(a) * (l / 2 - 0.018), 0.022]); }), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, y]) => parte(caja(0.03, 0.03, 0.03), 0x3ae0c8, [x * (l / 2 - 0.02), y * (l / 2 - 0.02), 0.02]))]), mate({ roughness: 0.35 })));
    const ojo = pon(g, new THREE.OctahedronGeometry(0.055, 0), brasa(0xffd23a), false), rayo = disco(g, u, 0.42, 'float q = pow(0.5 + 0.5 * cos(a * 4.0 - uT * 1.5), 8.0) + pow(0.5 + 0.5 * cos(a * 4.0 + uT * 1.1 + 1.0), 12.0); c = mix(vec3(0.3, 1.0, 0.85), vec3(1.0, 0.95, 0.6), 1.0 - r); o = (pow(1.0 - r, 3.0) + q * (1.0 - r) * 0.7) * uK;', 0.5, { blending: THREE.AdditiveBlending });
    return (t, k, s) => {
      const ab = salto(s - 0.1, 0.5);
      rueda.scale.setScalar(1 + ab * 0.62); rueda.position.z = 0.02 + ab * 0.05; rueda.rotation.z = t * 0.15;
      pasos.forEach((p, i) => { const x = salto(s - 0.1 - i * 0.09, 0.4); p.position.z = 0.03 + i * 0.045 * (1 + x * 1.5) + x * 0.08; p.rotation.z = (i % 2 ? -1 : 1) * suave(s - 0.1 - i * 0.09, 0.8) * Math.PI / 2 + sin(t * 1.4 - i * 0.7) * 0.03; });
      ojo.position.z = 0.24 + ab * 0.42 + sin(t * 3) * 0.015; ojo.rotation.set(0, 0, t * 1.4); ojo.scale.setScalar(1 + ab * 0.9);
      rayo.position.z = ojo.position.z - 0.03; rayo.visible = k > 0.01; rayo.scale.setScalar(1 + sin(t * 7) * 0.05);
      for (let i = 0; i < 18; i++) { const x = salto(s - 0.2 - (i % 9) * 0.03, 0.35), a = (i / 18) * TAU + sin(t * 2 + i) * 0.03; plumas.userData.set(i, cos(a) * 0.24, sin(a) * 0.24, 0.045 + (i % 2) * 0.012, 0, 0, a - Math.PI / 2, [x, x, x * 1.2]); rojas.userData.set(i, cos(a + 0.17) * 0.24, sin(a + 0.17) * 0.24, 0.075, 0, 0, a + 0.17 - Math.PI / 2, x); }
    };
  },
  india(g, u) {
    disco(g, u, 0.33, 'float q = 0.5 + 0.5 * cos(a * 12.0); c = mix(vec3(0.3, 0.03, 0.26), vec3(1.0, 0.75, 0.3), smoothstep(0.05, 0.0, abs(r - 0.72 - q * 0.14))) + vec3(1.0, 0.6, 0.35) * (1.0 - r) * (0.2 + 0.7 * uK);');
    const capas = [[12, 0.34, 0.15, 0xff6cc4, 0xc42a92, 1.05], [10, 0.27, 0.135, 0xff9ad8, 0xe04cac, 0.85], [8, 0.2, 0.12, 0xffc8ea, 0xff86cc, 0.6], [6, 0.13, 0.09, 0xfff0fa, 0xffb4e0, 0.4]].map(([n, l, w, a, b, d]) => ({ n, d, e: enjambre(g, hoja(l, w, a, { borde: b, curva: 0.07, punta: 0.7 }), dosCaras({ roughness: 0.4, emissive: a, emissiveIntensity: 0.22 + (1 - d) * 0.45 }), n) }));
    const cen = pon(g, unir([parte(cil(0.055, 0.035, 0.05, 14), ORO, [0, 0, 0], [Math.PI / 2, 0, 0]), ...Array.from({ length: 9 }, (_, i) => parte(esf(0.011, 8, 6), 0xfff4b0, [cos(i * 2.4) * 0.014 * Math.sqrt(i), sin(i * 2.4) * 0.014 * Math.sqrt(i), 0.03]))]), mate({ emissive: 0xffa020, emissiveIntensity: 0.35, roughness: 0.4 }));
    const orbita = enjambre(g, new THREE.OctahedronGeometry(0.028, 0), brasa(0xffe07a), 24, false), M = 8, F = 12;
    const cal = unir([parte(esf(0.036, 8, 6), 0xff8a14, [0, 0, 0], [0, 0, 0], [1, 1, 0.75]), parte(esf(0.02, 6, 5), 0xffc83a, [0, 0, 0.02])]), guirnalda = enjambre(g, cal, mate(), M * F);
    return (t, k, s) => {
      const ab = salto(s - 0.08, 0.6), va = 0.5 + 0.5 * sin(t * 1.5), br = suave(s - 0.2, 1) * 1.05;
      // Dormido respira; al despertar se abre capa por capa, más grande que la cara.
      capas.forEach(({ n, d, e }, j) => { const x = salto(s - 0.06 - (3 - j) * 0.08, 0.55), cierra = 0.12 + j * 0.24 + (1 - va) * 0.22 * (1 - k) - x * 0.1; for (let i = 0; i < n; i++) e.userData.set(i, 0, 0, 0.02 + j * 0.022 + x * (0.05 + j * 0.07), 0, 0, (i / n) * TAU + j * 0.27 + t * 0.12 * (j % 2 ? -1 : 1), [1 + x * 0.85, (1 + x * 0.85) * cos(cierra), 1 + cierra * 4 * (1 - x) + x * 1.4]); });
      cen.position.z = 0.1 + ab * 0.3; cen.scale.setScalar(1 + ab * 0.9); cen.material.emissiveIntensity = 0.3 + va * 0.2 + k * 0.3;
      for (let i = 0; i < 24; i++) { const f = i % 2, a = (i / 24) * TAU + t * (f ? 1.1 : -0.8), r = (f ? 0.33 : 0.52); orbita.userData.set(i, cos(a) * r, sin(a) * r, 0.42 + sin(t * 3 + i) * 0.04, 0, 0, t * 3, salto(s - 0.35 - i * 0.012, 0.3) * (f ? 0.8 : 1.1)); }
      for (let i = 0; i < M * F; i++) { const m = Math.floor(i / F), v = (i % F) / F, a = (m / M) * TAU + 0.2, { p, n, l } = porCostado(a, 0.14 + v * 0.82), w = sin(v * 5 + t * 2 + m) * 0.012; guirnalda.userData.set(i, p[0] + n[0] * 0.02 + l[0] * w, p[1] + n[1] * 0.02 + l[1] * w, p[2] + n[2] * 0.02, 0, 0, i, salto(br - v, 0.1)); }
    };
  },
  halloween(g, u) {
    const NA = 0xf08022, c = new THREE.Group(), vela = brasa(0xffd23a); g.add(c);
    disco(g, u, 0.33, 'float f = f3(p * 2.5 + vec2(uT * 0.3, -uT * 0.2)); c = mix(vec3(0.06, 0.01, 0.1), vec3(0.4, 0.95, 0.2), pow(f, 2.5) * (0.6 + uK)) + vec3(1.0, 0.5, 0.05) * (1.0 - r) * (0.25 + 0.5 * uK) * (0.8 + 0.2 * sin(uT * 13.0));');
    pon(c, unir([...[-3, -2, -1, 0, 1, 2, 3].map(i => parte(esf(0.15, 14, 12), i % 2 ? 0xd9661a : NA, [i * 0.056, 0, 0.05 - abs(i) * 0.014], [0, 0, 0], [0.5, 1.22 - abs(i) * 0.09, 0.8])), parte(cil(0.018, 0.035, 0.12, 6), 0x4f7a2a, [0.01, 0.21, 0.05], [0, 0, -0.3]), parte(hoja(0.13, 0.09, 0x5f9a34), 0x5f9a34, [0.02, 0.17, 0.1], [0, 0, -1.3])]), mate({ roughness: 0.45 }));
    const cara = pon(c, unir([...[-1, 1].flatMap(s => [parte(cono(0.058, 0.08, 3), 0xffffff, [s * 0.085, 0.045, 0], [0, 0, s * 0.3], [1, 1, 0.35])]), parte(cono(0.024, 0.035, 3), 0xffffff, [0, 0, 0.01], [0, 0, 0], [1, 1, 0.35]), ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => parte(caja(0.031, i % 2 ? 0.062 : 0.034, 0.02), 0xffffff, [i * 0.029, -0.09 + i * i * 0.0042, -abs(i) * 0.008]))]), vela, false); cara.position.z = 0.168;
    const fantasma = unir([parte(esf(0.09, 14, 10), 0xf4f0ff, [0, 0.05, 0], [0, 0, 0], [1, 1.1, 0.75]), parte(cono(0.088, 0.26, 10), 0xe0d8ff, [0, -0.09, 0], [Math.PI, 0, 0], [1, 1, 0.75]), ...[-1, 1].flatMap(s => [parte(esf(0.018, 8, 6), 0x1a1030, [s * 0.033, 0.07, 0.066], [0, 0, 0], [0.9, 1.4, 0.6]), parte(esf(0.03, 8, 6), 0xe8e2ff, [s * 0.09, 0.0, 0.03], [0, 0, s * 0.8], [1.5, 0.7, 0.7])]), parte(esf(0.018, 8, 6), 0x1a1030, [0, 0.02, 0.07], [0, 0, 0], [1, 1.3, 0.5])]);
    const almas = enjambre(g, fantasma, mate({ emissive: 0x8a7ae0, emissiveIntensity: 0.4, transparent: true, opacity: 0.88 }), 4, false);
    const al = new THREE.Shape(); al.moveTo(0, 0.05); al.lineTo(0.03, 0.09); al.lineTo(0.05, 0.05); al.quadraticCurveTo(0.14, 0.13, 0.27, 0.06); al.quadraticCurveTo(0.21, 0.02, 0.2, -0.04); al.quadraticCurveTo(0.14, -0.01, 0.11, -0.06); al.quadraticCurveTo(0.06, -0.03, 0, -0.09);
    const lado = new THREE.ShapeGeometry(al, 5), murcis = [1, -1].map(l => enjambre(g, l > 0 ? lado : lado.clone().scale(-1, 1, 1), brasa(0x5a2a9a, { side: THREE.DoubleSide }), 12, false));
    const baba = cintas(g, u, { ancho: 0.062, onda: 0.012, lomo: 0.03, fin: 0.35 }, 'float f = f3(vec2(s * 1.5 + uS2, v * 7.0 - uT * 0.9)); c = mix(vec3(0.16, 0.5, 0.05), vec3(0.62, 1.0, 0.2), f * 0.8 + 0.4 * (1.0 - s * s)); c += smoothstep(0.7, 0.82, f + 0.25 * (1.0 - abs(s - 0.35))) * 0.5; orilla -= smoothstep(0.12, 0.02, punta) * 0.35; orilla += (n(vec2(v * 6.0, uS2)) - 0.4) * 0.5;');
    return (t, k, s) => {
      const ab = salto(s - 0.05, 0.5), brinco = abs(sin(t * 4.2)) * k, parpadeo = 0.86 + sin(t * 11) * 0.07 + sin(t * 17.3) * 0.07;
      c.position.set(0, -0.02, ab * 0.24 + brinco * 0.13); c.rotation.set(0, sin(t * 2.1) * 0.25 * k, sin(t * 4.2) * 0.13 * k + sin(t * 2) * 0.05); c.scale.set(1 + ab * 0.5 - brinco * 0.05, 1 + ab * 0.5 + brinco * 0.07, 1 + ab * 0.5);
      vela.color.setRGB(1, (0.72 + 0.2 * k) * parpadeo, 0.12 + 0.3 * k); cara.scale.y = 1 + k * 0.12 * sin(t * 8.4);
      for (let i = 0; i < 4; i++) { const x = salto(s - 0.3 - i * 0.12, 0.4), a = (i / 4) * TAU + t * 1.3; almas.userData.set(i, cos(a) * 0.5 * x, sin(a) * 0.5 * x, 0.28 + sin(t * 2.6 + i * 2) * 0.1, 0.25, 0, sin(t * 2 + i) * 0.3, x * 1.05); }
      murcis.forEach((m, j) => { for (let i = 0; i < 12; i++) { const w = s > 0.05 ? min(1, (s - 0.05) * (0.75 + (i % 3) * 0.12)) : 0, a = i * 2.4 + w * 2.6, r = 0.15 + w * (0.95 + (i % 4) * 0.12), al2 = 0.35 + 0.75 * sin(t * 15 + i); m.userData.set(i, cos(a) * r, sin(a) * r, 0.2 + w * 0.75, 0, (j ? 1 : -1) * al2, a - 1, w > 0 && w < 1 ? min(1, w * 8, (1 - w) * 5) * 0.8 : 0); } });
      baba(suave(s - 0.15, 1.3) * 1.05);
    };
  },
  cerezo(g, u) {
    disco(g, u, 0.33, 'float q = 0.5 + 0.5 * cos(a * 5.0 + sin(uT * 0.7) * 0.4); c = mix(vec3(1.0, 0.86, 0.91), vec3(0.98, 0.55, 0.72), smoothstep(0.3, 1.0, r)) + smoothstep(0.03, 0.0, abs(r - 0.7 - q * 0.2)) * vec3(0.0, 0.25, 0.1);');
    const flor = (l, a, b) => unir([...Array.from({ length: 5 }, (_, i) => parte(hoja(l, l * 0.92, a, { borde: b, curva: l * 0.25, punta: 1.05 }), 0xffffff, [0, 0, 0], [0, 0, (i / 5) * TAU])).map((x, i) => { const h = hoja(l, l * 0.92, a, { borde: b, curva: l * 0.25, punta: 1.05 }); h.rotateZ((i / 5) * TAU); return h; }), ...Array.from({ length: 8 }, (_, i) => parte(esf(l * 0.05, 6, 5), 0xffd84a, [cos(i * 0.785) * l * 0.24, sin(i * 0.785) * l * 0.24, l * 0.2])), parte(esf(l * 0.12, 8, 6), 0xe04a86, [0, 0, l * 0.06])]);
    const G1 = pon(g, flor(0.31, 0xffa8c8, 0xf06a9c), dosCaras({ roughness: 0.4 })), G2 = pon(g, flor(0.21, 0xffe4ee, 0xffa4c4), dosCaras({ roughness: 0.4 }));
    const rama = cintas(g, u, { ancho: 0.034, largo: 0.98, onda: 0.04, lomo: 0.03, fin: 0.75 }, 'float f = n(vec2(s * 4.0 + uS2, v * 30.0)); c = mix(vec3(0.2, 0.1, 0.09), vec3(0.5, 0.31, 0.25), 0.7 * (1.0 - s * s) + 0.4 * f);');
    const NF = 48, flores = [enjambre(g, flor(0.1, 0xffb8d2, 0xf27aa8), dosCaras({ roughness: 0.45 }), NF / 2), enjambre(g, flor(0.1, 0xfff0f5, 0xffb4d0), dosCaras({ roughness: 0.45 }), NF / 2)];
    const pet = enjambre(g, hoja(0.07, 0.055, 0xffa8c8, { curva: 0.02 }), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), 40, false);
    const DE = new THREE.Vector3(0, 0, 1), nn = new THREE.Vector3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler();
    return (t, k, s) => {
      const ab = salto(s - 0.08, 0.55), va = 0.5 + 0.5 * sin(t * 2), br = suave(s - 0.15, 1.2) * 1.05;
      G1.position.z = 0.03 + ab * 0.2; G1.rotation.z = t * 0.5 + suave(s, 0.9) * 2; G1.scale.set(1 + ab * 0.65, 1 + ab * 0.65, 1 + va * 0.5 + ab * 0.6);
      G2.position.z = 0.06 + ab * 0.3; G2.rotation.z = -t * 0.4 - suave(s, 0.9) * 2; G2.scale.set(1 + ab * 0.7, 1 + ab * 0.7, 1.4 + va * 0.5 + ab * 0.8);
      rama(br);
      for (let i = 0; i < NF; i++) { const m = i % 6, j = Math.floor(i / 6), v = 0.14 + j * 0.118, { p, n, l } = porCostado(ANGULOS[m], v), w = (j % 2 ? 1 : -1) * 0.055 + sin(v * 9 + ANGULOS[m]) * 0.04; nn.set(...n); e1.setFromQuaternion(q1.setFromUnitVectors(DE, nn)); flores[i % 2 ^ (j % 2)].userData.set(i >> 1, p[0] + n[0] * 0.045 + l[0] * w, p[1] + n[1] * 0.045 + l[1] * w, p[2] + n[2] * 0.045, e1.x, e1.y, e1.z, salto(br - v - 0.04, 0.12) * (0.85 + (i % 3) * 0.18)); }
      // Remolino de pétalos que sube alrededor.
      for (let i = 0; i < 40; i++) { const w = (t * 0.42 + i * 0.618) % 1, a = i * 2.4 + t * 2.2 + w * 3, r = 0.35 + w * 0.5; pet.userData.set(i, cos(a) * r, sin(a) * r, -0.35 + w * 1.25, t * 3 + i, t * 2 + i, i, k * min(1, w * 6, (1 - w) * 5) * 1.1); }
    };
  },
};
export { FIGURAS as FIGURAS_IMPERIO };

// ---------- Cuerpos. Reciben el punto del cubo en vObj y dejan el color (base), el relieve (alt) y la luz propia (emis).
// canto: qué tan cerca está de una arista. ola: la onda que baja desde el 1 cuando despierta.

export const COMUN_CUERPO = `
vec2 enCara(vec3 p){ vec3 a = abs(p); return a.x > a.y && a.x > a.z ? p.zy : a.y > a.z ? p.xz : p.xy; }
float glifo(vec2 cel, vec2 q){ vec2 g = floor(q * vec2(5.0, 6.0)); g.x = min(g.x, 4.0 - g.x); return step(0.5, h(cel * 3.7 + g * 11.3 + 2.0)) * step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0); }
float linea(float d, float w){ return smoothstep(w, w * 0.45, abs(d)); }
`;
export const CUERPO_IMPERIO = {
  muertos: { pip: 1.3, rug: 0.65, glsl: `vec2 c = celdas3(P * 2.5 + 0.4 * n3(P * 4.0)); float b = c.y - c.x, gr = smoothstep(0.11, 0.03, b), poro = smoothstep(0.24, 0.12, celdas3(P * 9.0).x);
    base = mix(vec3(0.7, 0.64, 0.5), vec3(0.95, 0.92, 0.81), n3(P * 6.0)) * (0.78 + 0.22 * smoothstep(0.0, 0.35, b)) * (1.0 - 0.3 * poro); float va = n3(P * 3.5 + vec3(uT * 0.3, -uT * 0.9, 0.0));
    base = mix(base, vec3(0.05, 0.02, 0.09), gr); emis = mix(vec3(0.12, 0.9, 0.4), vec3(0.42, 0.08, 1.0), smoothstep(0.35, 0.6, n3(P * 1.4 + uT * 0.25))) * gr * (0.12 + 1.6 * va * va + 1.3 * smoothstep(0.0, 0.4, ola));
    alt = smoothstep(0.0, 0.2, b) * 0.035 - poro * 0.012;` },
  orcos: { pip: 0.5, rug: 0.5, glsl: `float ox = n3(P * 3.0 + 4.0), ab = celdas3(P * 6.0).x, m = smoothstep(0.345, 0.36, canto); base = mix(vec3(0.33, 0.3, 0.28), vec3(0.47, 0.44, 0.41), n3(P * 13.0)); base = mix(base, vec3(0.5, 0.24, 0.1), smoothstep(0.5, 0.75, ox) * 0.75 * (1.0 - m * 0.6)); base *= 0.75 + 0.5 * ab;
    base = mix(base, vec3(0.25, 0.22, 0.21), m * 0.75); float rem = smoothstep(0.034, 0.026, length(vec2(canto - 0.42, mod(menor + 0.1, 0.2) - 0.1))); base = mix(base, vec3(0.72, 0.68, 0.62), rem); alt = ab * 0.02 + m * 0.03 + rem * 0.03 - smoothstep(0.5, 0.8, ox) * 0.01;
    vec2 c = celdas3(P * 2.1 + 0.4 * n3(P * 5.0)); float roto = smoothstep(0.72, 0.8, uS) * uK, gr = smoothstep(0.13, 0.04, c.y - c.x) * smoothstep(0.0, 0.3, (uS - 0.72) * 3.0 - lejos + 0.3) * roto; base = mix(base, vec3(0.05), gr); alt -= gr * 0.03; emis = mix(vec3(1.0, 0.16, 0.01), vec3(1.0, 0.6, 0.12), n3(P * 6.0 - uT)) * gr * (1.0 + 1.5 * exp(-max(0.0, uS - 0.75) * 3.0));` },
  elfos: { pip: 0.35, rug: 0.4, glsl: `float an = length(P.xz * vec2(1.0, 0.7) + 0.25 * vec2(n3(P * 2.0), n3(P * 2.0 + 9.0)) + 0.35) * 15.0; base = mix(vec3(0.91, 0.83, 0.64), vec3(0.7, 0.55, 0.34), smoothstep(0.2, 1.0, 0.5 + 0.5 * sin(an + n3(P * 8.0) * 1.5)) * 0.75);
    vec3 w = P * 1.9 + 0.5 * vec3(sin(P.y * 6.0), sin(P.z * 6.0), sin(P.x * 6.0)) * 0.35; vec2 c = celdas3(w + 3.0); float fi = max(smoothstep(0.055, 0.025, c.y - c.x), linea(canto - 0.395, 0.012)); float corre = pow(0.5 + 0.5 * sin(lejos * 9.0 - uT * 2.6), 6.0);
    base = mix(base, vec3(0.93, 0.72, 0.28), fi); alt = fi * 0.02 + sin(an) * 0.004; float mu = smoothstep(0.0, 0.35, ola - 0.5 * n3(P * 5.0)) * smoothstep(0.42, 0.62, n3(P * 4.5 + 2.0)); base = mix(base, mix(vec3(0.22, 0.45, 0.2), vec3(0.5, 0.74, 0.32), n3(P * 24.0)), mu); alt += mu * n3(P * 24.0) * 0.03; emis = vec3(0.25, 1.0, 0.5) * fi * (corre * 0.7 + uK * 0.45) * (1.0 - mu);` },
  egipto: { pip: 0.2, rug: 0.8, glsl: `vec2 f = enCara(P) + 0.5; vec2 br = f * vec2(3.0, 5.0); float fila = floor(br.y); br.x += mod(fila, 2.0) * 0.5; vec2 cel = vec2(floor(br.x), fila), q = fract(br); float junta = max(smoothstep(0.05, 0.02, min(q.x, 1.0 - q.x) * 1.6), smoothstep(0.07, 0.03, min(q.y, 1.0 - q.y))) * (1.0 - smoothstep(0.4, 0.42, canto));
    base = mix(vec3(0.8, 0.62, 0.34), vec3(0.96, 0.84, 0.58), n3(P * 9.0) * 0.7 + 0.3 * h(cel + 3.0)) * (0.92 + 0.14 * n3(P * 45.0)); float gl = glifo(cel, (q - vec2(0.22, 0.18)) / vec2(0.56, 0.64)) * (1.0 - smoothstep(0.39, 0.4, canto)); base *= 1.0 - 0.3 * junta - 0.33 * gl; alt = -junta * 0.02 - gl * 0.014 + n3(P * 30.0) * 0.006;
    float filo = linea(canto - 0.42, 0.018); base = mix(base, vec3(0.95, 0.74, 0.26), filo); alt += filo * 0.02; emis = vec3(1.0, 0.6, 0.12) * gl * (0.75 * pow(0.5 + 0.5 * sin(uT * 1.6 + h(cel) * 6.28), 8.0) + 1.1 * smoothstep(0.0, 0.3, ola)) + vec3(0.12, 0.08, 0.0) * filo;` },
  roma: { pip: 0.2, rug: 0.18, glsl: `float d = n3(P * 2.0) * 0.6 + n3(P * 4.5 + 3.0) * 0.4, v1 = pow(1.0 - abs(sin((P.x * 1.1 + P.y * 1.7 + P.z * 0.9 + d * 3.2) * 3.1)), 7.0), v2 = pow(1.0 - abs(sin((P.x * 1.6 - P.y * 0.8 + P.z * 1.3 + d * 2.6) * 2.3 + 1.0)), 16.0); base = mix(vec3(0.99, 0.985, 0.97), vec3(0.85, 0.85, 0.88), smoothstep(0.3, 0.8, d)); base = mix(base, vec3(0.55, 0.55, 0.62), v1 * 0.5); float oro = smoothstep(0.35, 0.7, v2);
    float ma = max(linea(canto - 0.4, 0.013), linea(canto - 0.365, 0.006)); base = mix(base, vec3(0.92, 0.7, 0.25), max(oro, ma)); alt = ma * 0.02 + oro * 0.006; emis = vec3(1.0, 0.7, 0.2) * oro * (0.5 * pow(0.5 + 0.5 * sin(P.y * 7.0 + P.x * 5.0 - uT * 2.4), 6.0) + 0.7 * smoothstep(0.0, 0.3, ola)) + 0.05;` },
  china: { pip: 0.35, rug: 0.1, glsl: `float nu = 0.0; for (int i = 0; i < 3; i++) { float fi = float(i); vec3 S = P + dir * (0.03 + 0.16 * fi); nu += smoothstep(0.42, 0.72, n3(S * (2.3 + fi) + vec3(uT * 0.12, 0.0, uT * 0.08) + fi * 7.0 + 0.8 * n3(S * 4.0))) * (0.5 - fi * 0.12); } base = mix(vec3(0.05, 0.38, 0.27), vec3(0.6, 0.93, 0.74), nu); float fre = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition))), 3.0);
    vec2 f = enCara(P); vec2 e = abs(f); float grec = max(linea(canto - 0.41, 0.012), linea(canto - 0.345, 0.008)), me = step(0.352, canto) * step(canto, 0.4) * step(0.5, fract(menor * 11.0 + floor((canto - 0.352) * 60.0) * 0.25)); grec = max(grec, me * 0.8); base = mix(base, vec3(0.95, 0.76, 0.32), grec); alt = grec * 0.018; emis = vec3(0.1, 0.55, 0.35) * (nu * 0.3 + fre * 0.6) + vec3(1.0, 0.7, 0.25) * grec * (0.35 * pow(0.5 + 0.5 * sin(menor * 9.0 + lejos * 6.0 - uT * 3.0), 6.0) + 0.6 * smoothstep(0.0, 0.3, ola)) + vec3(0.5, 1.0, 0.75) * smoothstep(0.0, 0.1, ola) * smoothstep(0.35, 0.1, ola) * 0.8;` },
  maya: { pip: 0.55, rug: 0.12, glsl: `vec3 Q = P * 2.6; vec2 c = celdas3(Q); vec3 ce = floor(Q * 1.7 + c.x); float fa = 0.5 + 0.5 * dot(normalize(v3(floor(Q + c.y * 0.5)) - 0.5), dir); base = mix(vec3(0.045, 0.05, 0.07), vec3(0.2, 0.23, 0.3), pow(fa, 3.0)); vec2 f = enCara(P) + 0.5;
    float u8 = fract(menor * 8.0), nivel = floor((canto - 0.35) / 0.03), gre = step(0.35, canto) * step(canto, 0.44) * step(abs(u8 - 0.5), 0.5 - nivel * 0.17); gre = max(gre, linea(canto - 0.34, 0.008)); base = mix(base, vec3(0.86, 0.66, 0.24), gre); vec2 gq = f * 6.0; float gl = glifo(floor(gq) + 5.0, (fract(gq) - 0.14) / 0.72) * (1.0 - step(0.32, canto)) * step(0.45, h(floor(gq) + 1.7)); alt = gre * 0.02 - gl * 0.012;
    emis = vec3(0.12, 0.95, 0.78) * gl * (0.1 + 0.8 * pow(0.5 + 0.5 * sin(uT * 1.7 - lejos * 5.0 + h(floor(gq)) * 2.0), 5.0) + 1.0 * smoothstep(0.0, 0.3, ola)) + vec3(0.35, 0.2, 0.02) * gre * uK;` },
  india: { pip: 0.35, rug: 0.22, glsl: `vec2 f = enCara(P); float r = length(f), a = atan(f.y, f.x); base = mix(vec3(0.88, 0.2, 0.66), vec3(0.45, 0.06, 0.42), smoothstep(0.1, 0.6, r)); float p1 = 0.27 + 0.07 * abs(cos(a * 6.0)), p2 = 0.4 + 0.055 * abs(cos(a * 8.0 + uT * 0.2)), p3 = 0.15 + 0.05 * abs(cos(a * 4.0)); float man = max(max(linea(r - p1, 0.008), linea(r - p2, 0.009)), max(linea(r - p3, 0.007), linea(canto - 0.415, 0.014)));
    man = max(man, smoothstep(0.016, 0.01, length(vec2(r - 0.375, (fract(a / 6.28318 * 24.0) - 0.5) * 0.09)))); base = mix(base, vec3(0.08, 0.55, 0.62), step(p1, r) * step(r, p2) * 0.4); base = mix(base, vec3(0.97, 0.76, 0.3), man); alt = man * 0.02; vec2 esp = f * 13.0; float espejo = smoothstep(0.24, 0.18, length(fract(esp) - 0.5)) * step(0.86, h(floor(esp) + 4.0)) * step(0.3, r); base = mix(base, vec3(0.92, 0.97, 1.0), espejo);
    emis = vec3(1.0, 0.65, 0.2) * man * (0.4 * pow(0.5 + 0.5 * sin(r * 24.0 - uT * 3.0), 5.0) + 0.7 * smoothstep(0.0, 0.3, ola)) + espejo * pow(0.5 + 0.5 * sin(uT * 4.0 + h(floor(esp)) * 40.0 + dir.x * 14.0), 6.0) * 1.2;` },
  halloween: { pip: 0.0, rug: 0.42, glsl: `float a = atan(P.z, P.x), ce = length(P.xz), gajo = abs(sin(a * 5.0 + 0.12 * sin(P.y * 7.0))), sur = smoothstep(0.32, 0.02, gajo) * smoothstep(0.02, 0.2, ce); base = mix(vec3(0.76, 0.3, 0.04), vec3(1.0, 0.6, 0.16), pow(gajo, 0.7)) * (0.9 + 0.16 * n3(P * 14.0)); base = mix(base, vec3(0.34, 0.1, 0.02), sur); alt = pow(gajo, 0.6) * 0.15 * smoothstep(0.02, 0.2, ce); float vela = 0.75 + 0.15 * sin(uT * 11.0) + 0.1 * sin(uT * 17.3);
    float ver = smoothstep(0.62, 0.78, n3(P * 5.0 + 7.0)) * 0.35; base = mix(base, vec3(0.42, 0.5, 0.12), ver); emis = vec3(1.0, 0.42, 0.04) * (sur * (0.25 + 1.2 * smoothstep(0.0, 0.4, ola)) + 0.16 * uK * gajo) * vela;` },
  cerezo: { pip: 0.2, rug: 0.15, glsl: `base = mix(vec3(1.0, 0.95, 0.96), vec3(0.97, 0.72, 0.81), smoothstep(-0.2, 0.75, canto + 0.35 * n3(P * 2.2) - 0.1)); float hond = 0.0; for (int i = 0; i < 2; i++) { float fi = float(i); vec3 S = P + dir * (0.04 + 0.13 * fi); vec3 G = S * (5.0 - fi) + vec3(uT * 0.1, uT * 0.22, 0.0) + fi * 5.0; vec3 ce = floor(G), lo = fract(G) - 0.3 - 0.4 * v3(ce); float an = h3(ce) * 6.28 + uT * 0.5; lo.xy = mat2(cos(an), -sin(an), sin(an), cos(an)) * lo.xy; hond += smoothstep(0.24, 0.17, length(lo * vec3(1.0, 1.7, 1.2))) * step(0.45, h3(ce + 3.0)) * (0.75 - 0.35 * fi); }
    base = mix(base, vec3(0.95, 0.46, 0.65), hond * 0.6); vec2 c = celdas3(P * 1.5 + 0.35 * n3(P * 3.0) + 2.0); float ki = smoothstep(0.045, 0.022, c.y - c.x); base = mix(base, vec3(0.93, 0.7, 0.28), ki); alt = ki * 0.018; emis = vec3(1.0, 0.7, 0.3) * ki * (0.35 * pow(0.5 + 0.5 * sin(lejos * 8.0 - uT * 2.4), 6.0) + 0.7 * smoothstep(0.0, 0.3, ola)) + vec3(0.09, 0.05, 0.06) + vec3(1.0, 0.4, 0.6) * smoothstep(0.0, 0.1, ola) * smoothstep(0.35, 0.1, ola) * 0.5;` },
};

// ---------- Piso. glsl deja color (c) y opacidad (o); av crece de 0 a 1. brote: lo que sale alrededor, con la base en y = 0 y alto cercano a 1.

const ANILLO = 'float anillo(float r, float d, float w){ return smoothstep(w, w * 0.4, abs(r - d)); }';
export const SUELO_COMUN = ANILLO;
const lampara = () => unir([parte(cil(0.34, 0.16, 0.24, 12), 0xc8622a, [0, 0.12, 0]), parte(new THREE.TorusGeometry(0.33, 0.04, 6, 14), ORO, [0, 0.24, 0], [Math.PI / 2, 0, 0]), parte(cil(0.28, 0.28, 0.02, 12), 0x5a2008, [0, 0.23, 0])]);
export const SUELO_IMPERIO = {
  muertos: { glsl: `float f = f3(vec2(cos(a + uT * 0.25), sin(a + uT * 0.25)) * r * 2.2 + uT * 0.12), g2 = a / 6.28318 * 16.0 + uT * 0.35; vec2 q = vec2(fract(g2), (r - 1.18) / 0.26); float gl = glifo(vec2(floor(g2), 2.0), (q - 0.12) / 0.76), ru = max(max(anillo(r, 1.12, 0.03), anillo(r, 1.5, 0.03)), gl) * smoothstep(r - 0.3, r, av * 2.0);
    c = mix(vec3(0.12, 0.02, 0.25), vec3(0.5, 0.18, 0.95), f); c = mix(c, vec3(0.35, 1.0, 0.62), ru); o = max(smoothstep(0.3, 0.7, f) * smoothstep(0.0, 0.5, av * 2.0 - r) * 0.7, ru * 0.9);`, n: 8, r: 0.98, alto: 0.95, pieza: () => mano().scale(2.4, 2.4, 2.4), mat: () => mate() },
  orcos: { golpe: 0.72, glsl: `vec2 k2 = celdas(p * 2.4 + 0.5 * n(p * 3.0) + 7.0, 0.4); float d = k2.y - k2.x, llega = av * 1.9 - r - n(vec2(a * 3.0 + 9.0, 1.0)) * 0.6, gr = smoothstep(0.15, 0.04, d) * smoothstep(0.0, 0.2, llega), pol = smoothstep(0.35, 0.0, abs(r - av * 2.1)) * n(p * 5.0) * (1.0 - av);
    c = mix(vec3(0.95, 0.22, 0.03), vec3(1.0, 0.7, 0.25), n(p * 5.0 - uT) * smoothstep(1.6, 0.4, r)); c = mix(vec3(0.07, 0.05, 0.04), c, smoothstep(0.1, 0.04, d)); c = mix(c, vec3(0.75, 0.6, 0.45), pol); o = max(gr, pol);`, n: 13, r: 0.96, alto: 0.62, pieza: () => unir([parte(cono(0.2, 0.62, 6), 0xd8cca8, [0, 0.31, 0]), parte(cono(0.105, 0.5, 6), 0xf6eed6, [0.045, 0.78, 0], [0, 0, -0.28]), parte(cil(0.23, 0.26, 0.12, 6), 0x5a4a3c, [0, 0.05, 0])]), mat: () => mate({ flatShading: true }) },
  elfos: { glsl: `float bo = av * 1.7 - r + (n(vec2(a * 4.0 + 9.0, 2.0)) - 0.5) * 0.7, ho = n(p * 14.0) * 0.6 + n(p * 30.0) * 0.4; c = mix(vec3(0.12, 0.34, 0.13), vec3(0.45, 0.72, 0.28), ho); vec2 k2 = celdas(p * 4.5, 1.0); c = mix(c, h(floor(p * 4.5)) > 0.5 ? vec3(1.0, 0.95, 0.7) : vec3(0.95, 0.97, 1.0), smoothstep(0.17, 0.12, k2.x)); c += vec3(0.4, 1.0, 0.5) * smoothstep(0.16, 0.0, abs(bo - 0.08)) * 0.4; o = smoothstep(0.0, 0.1, bo) * 0.93;`, n: 15, r: 0.95, alto: 0.42,
    pieza: () => unir([parte(cil(0.07, 0.1, 0.62, 7), 0xf6efdc, [0, 0.31, 0]), parte(new THREE.SphereGeometry(0.36, 12, 6, 0, TAU, 0, Math.PI / 2), 0x3fd0a0, [0, 0.55, 0], [0, 0, 0], [1, 0.8, 1]), ...[0, 1, 2, 3, 4].map(i => parte(esf(0.055, 6, 5), 0xeafff4, [cos(i * 1.26) * 0.2, 0.78 - (i % 2) * 0.04, sin(i * 1.26) * 0.2])), ...[0, 1, 2].map(i => parte(cono(0.05, 0.36, 4), 0x5fae4a, [cos(i * 2.1 + 0.5) * 0.24, 0.17, sin(i * 2.1 + 0.5) * 0.24]))]), mat: () => mate({ emissive: 0x0f7a50, emissiveIntensity: 0.3 }) },
  egipto: { glsl: `float du = r * 13.0 + sin(a * 3.0 + uT * 0.3) * 1.3 + 2.0 * n(p * 2.0) - uT * 1.2, bo = av * 1.75 - r + (n(vec2(a * 3.0 + 8.0, 4.0)) - 0.5) * 0.5; c = mix(vec3(0.72, 0.52, 0.24), vec3(1.0, 0.87, 0.55), 0.5 + 0.5 * sin(du)) * (0.9 + 0.2 * n(p * 40.0)); float rs = smoothstep(0.55, 0.9, cos(a * 8.0)) * smoothstep(0.7, 1.0, r); c += vec3(1.0, 0.7, 0.2) * rs * 0.25; o = smoothstep(0.0, 0.25, bo) * 0.92;`, n: 7, r: 1.04, alto: 0.95,
    pieza: () => unir([parte(caja(0.4, 0.1, 0.4), 0xb8863a, [0, 0.05, 0]), parte(cil(0.12, 0.19, 0.78, 4), 0xecca84, [0, 0.48, 0], [0, Math.PI / 4, 0]), parte(cono(0.12, 0.18, 4), 0xffd23a, [0, 0.96, 0], [0, Math.PI / 4, 0]), ...[0.3, 0.5, 0.7].map(y => parte(caja(0.09, 0.07, 0.3 - y * 0.08), 0x2450b8, [0, y, 0]))]), mat: () => mate({ flatShading: true }) },
  roma: { glsl: `float se = a / 6.28318 * 24.0, an = floor(r * 5.0), ti = mod(floor(se) + an, 2.0), jun = max(smoothstep(0.08, 0.03, min(fract(se), 1.0 - fract(se)) * r), smoothstep(0.09, 0.04, min(fract(r * 5.0), 1.0 - fract(r * 5.0)))), llega = av * 2.0 - r - h(vec2(floor(se), an)) * 0.35; c = mix(vec3(0.93, 0.91, 0.88), vec3(0.55, 0.1, 0.14), ti) * (0.88 + 0.18 * n(p * 9.0)); c = mix(c, vec3(0.9, 0.68, 0.25), jun); c += smoothstep(0.2, 0.0, llega) * 0.5; o = smoothstep(0.0, 0.08, llega) * 0.93;`, n: 8, r: 1.05, alto: 0.85,
    pieza: () => unir([parte(caja(0.46, 0.09, 0.46), 0xe0dcd4, [0, 0.045, 0]), parte(cil(0.14, 0.17, 0.72, 10), 0xfaf8f2, [0, 0.45, 0]), parte(cil(0.2, 0.14, 0.09, 10), ORO, [0, 0.85, 0]), parte(caja(0.42, 0.08, 0.42), 0xf2efe8, [0, 0.93, 0])]), mat: () => mate({ flatShading: true }) },
  china: { glsl: `float e = a * 2.0 + r * 5.5 - uT * 1.3, nu = 0.5 + 0.5 * sin(e + 2.6 * n(p * 2.6 + uT * 0.15)), fl = smoothstep(0.35, 0.75, nu) * smoothstep(0.0, 0.5, av * 2.1 - r); c = mix(vec3(0.7, 0.13, 0.07), vec3(1.0, 0.86, 0.5), smoothstep(0.55, 0.95, nu)); c = mix(c, vec3(1.0, 0.76, 0.25), smoothstep(0.12, 0.0, abs(nu - 0.5))); o = fl * 0.85;`, n: 9, r: 1.06, alto: 0.55, flota: 0.35,
    pieza: () => unir([parte(esf(0.33, 12, 8), 0xe0301e, [0, 0.45, 0], [0, 0, 0], [1, 0.95, 1]), ...[0.16, 0.74].map(y => parte(cil(0.17, 0.17, 0.08, 10), ORO, [0, y, 0])), parte(cil(0.03, 0.05, 0.24, 6), 0xffc83a, [0, 0, 0]), ...[0, 1, 2, 3].map(i => parte(caja(0.02, 0.5, 0.1), 0xffa83a, [cos(i * 1.57) * 0.3, 0.45, sin(i * 1.57) * 0.3], [0, -i * 1.57, 0]))]), mat: () => mate({ emissive: 0xb82808, emissiveIntensity: 0.55 }) },
  maya: { glsl: `float an = r * 3.0, f = floor(an), se = 6.0 + f * 6.0, g2 = a / 6.28318 * se + uT * (mod(f, 2.0) - 0.5) * 0.5; vec2 q = vec2(fract(g2), fract(an)); float gl = glifo(vec2(floor(g2), f), (q - 0.14) / 0.72), li = max(smoothstep(0.06, 0.02, q.y), smoothstep(0.94, 0.98, q.y)), llega = av * 2.1 - r; float ond = smoothstep(0.35, 0.0, abs(r - mod(uT * 0.9, 2.4))); c = mix(vec3(0.03, 0.12, 0.13), vec3(0.95, 0.74, 0.28), li); c = mix(c, vec3(0.25, 1.0, 0.85), gl * (0.5 + 0.5 * ond)); o = smoothstep(0.0, 0.1, llega) * max(0.72, max(li, gl)) * 0.92;`, n: 9, r: 1.02, alto: 0.55,
    pieza: () => unir([0.5, 0.38, 0.26, 0.15].flatMap((l, i) => [parte(caja(l, 0.2, l), i % 2 ? 0x2fc8b4 : 0x157a72, [0, 0.1 + i * 0.2, 0]), parte(caja(l + 0.03, 0.035, l + 0.03), ORO, [0, 0.19 + i * 0.2, 0])]).concat(parte(new THREE.OctahedronGeometry(0.1), 0xffe07a, [0, 0.92, 0]))), mat: () => mate({ emissive: 0x0a6a5c, emissiveIntensity: 0.3 }) },
  india: { glsl: `c = vec3(0.4, 0.05, 0.36); float bl = 0.0; for (int i = 0; i < 4; i++) { float f = float(i), np = 6.0 + f * 3.0, ra = 0.5 + f * 0.36, pe = ra + 0.15 * abs(cos(a * np + f)), de = smoothstep(pe + 0.01, pe - 0.02, r) * step(ra - 0.26, r); vec3 pc = i == 0 ? vec3(1.0, 0.8, 0.2) : i == 1 ? vec3(0.98, 0.3, 0.6) : i == 2 ? vec3(0.1, 0.68, 0.68) : vec3(1.0, 0.52, 0.12); c = mix(c, pc * (0.9 + 0.2 * n(p * 30.0)), de); bl = max(bl, max(anillo(r, pe, 0.03), smoothstep(0.03, 0.02, length(vec2(r - ra + 0.12, (fract(a / 6.28318 * np * 2.0) - 0.5) * 6.28 * r / (np * 2.0)))))); } c = mix(c, vec3(1.0, 0.97, 0.88), bl); float llega = av * 2.15 - r - 0.16 * (0.5 + 0.5 * cos(a * 12.0)); c += vec3(1.0, 0.8, 0.4) * smoothstep(0.16, 0.0, abs(llega)) * 0.6; o = smoothstep(0.0, 0.05, llega) * smoothstep(1.78, 1.7, r) * 0.95;`, n: 11, r: 1.03, alto: 0.34, pieza: lampara, mat: () => mate(), llama: 0xffc23a },
  halloween: { glsl: `float ra = 14.0, an = a / 6.28318 * ra, q = abs(fract(an) - 0.5) * 2.0, comba = r * 5.2 + (1.0 - q * q) * 0.55 * r, te = max(smoothstep(0.09, 0.03, (1.0 - q) * r * 0.22 * 2.0), smoothstep(0.12, 0.04, min(fract(comba), 1.0 - fract(comba)))) * smoothstep(0.0, 0.1, av * 2.0 - r), f = f3(p * 1.8 + vec2(uT * 0.25, -uT * 0.18)), nie = smoothstep(0.35, 0.75, f) * smoothstep(0.0, 0.5, av * 2.0 - r); c = mix(vec3(0.25, 0.07, 0.42), vec3(0.45, 0.95, 0.2), smoothstep(0.45, 0.8, f)); c = mix(c, vec3(0.94, 0.92, 1.0), te); o = max(nie * 0.72, te * 0.85);`, n: 9, r: 1.03, alto: 0.6,
    pieza: () => unir([parte(caja(0.46, 0.62, 0.15), 0x9a96a8, [0, 0.31, 0]), parte(cil(0.23, 0.23, 0.15, 14), 0x9a96a8, [0, 0.62, 0], [Math.PI / 2, 0, 0]), parte(caja(0.06, 0.34, 0.17), 0x4a4658, [0, 0.52, 0]), parte(caja(0.22, 0.06, 0.17), 0x4a4658, [0, 0.58, 0]), parte(caja(0.62, 0.08, 0.34), 0x5a4a3a, [0, 0.03, 0]), parte(esf(0.14, 10, 8), 0xf08022, [0.3, 0.12, 0.2], [0, 0, 0], [1, 0.8, 1]), parte(cil(0.02, 0.03, 0.1, 5), 0x4f7a2a, [0.3, 0.26, 0.2])]), mat: () => mate({ flatShading: true }) },
  cerezo: { glsl: `float on = 0.0; for (int i = 0; i < 3; i++) { float w = mod(uT * 0.55 + float(i) * 0.7, 2.1); on = max(on, anillo(r, w, 0.05) * (1.0 - w / 2.1)); } vec2 g = p * 4.2; vec2 ce = floor(g), lo = fract(g) - 0.3 - 0.4 * vec2(h(ce), h(ce + 7.0)); float an = h(ce + 3.0) * 6.28 + sin(uT + h(ce) * 6.0) * 0.3; lo = mat2(cos(an), -sin(an), sin(an), cos(an)) * lo; float pe = smoothstep(0.21, 0.17, length(lo * vec2(1.0, 1.75))) * step(0.22, h(ce + 9.0)); float llega = smoothstep(0.0, 0.3, av * 2.0 - r); c = mix(vec3(0.98, 0.7, 0.82), vec3(1.0, 0.9, 0.94), n(p * 2.0 + uT * 0.2)); c = mix(c, vec3(1.0), on); c = mix(c, mix(vec3(0.96, 0.48, 0.68), vec3(1.0, 0.84, 0.91), h(ce + 5.0)), pe); o = llega * max(0.62 * smoothstep(2.0, 0.5, r), max(pe * 0.96, on));`, n: 13, r: 0.98, alto: 0.42,
    pieza: () => unir([parte(cil(0.03, 0.045, 0.5, 5), 0x5a8a3a, [0, 0.25, 0]), ...[0, 1, 2, 3, 4].map(i => parte(esf(0.17, 8, 6), i % 2 ? 0xffb8d2 : 0xff9cc0, [cos(i * 1.257) * 0.2, 0.56, sin(i * 1.257) * 0.2], [0, 0, 0], [1, 0.3, 1])), parte(esf(0.08, 8, 6), 0xffd84a, [0, 0.61, 0])]), mat: () => mate() },
};
export const llamita = color => { const m = new THREE.InstancedMesh(cono(0.09, 0.36, 7).translate(0, 0.18, 0), brasa(color), 24); m.frustumCulled = false; return m; };
