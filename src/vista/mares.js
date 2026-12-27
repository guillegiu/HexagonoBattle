// Mares alternativos: lo que rodea la isla, con sus naves en los puertos y su vida alrededor.
const CALMO = matchMedia('(prefers-reduced-motion: reduce)');
// Se eligen como fondo de la partida con /admin, y se ven todos en Assets. ponerMar() cambia el piso, el cielo, la luz y los barcos, y devuelve cómo sacarlo todo.

import * as THREE from 'three';
import { M, poner, caja, cil, cono } from './modelos.js';
import { mat, luz, oro, en, talud, bola, torno, barra, suelto, fundir } from './construcciones.js';
import { naveAbeja, naveJuguete, vidaFlor, vidaMesa } from './mares-nuevos.js';
import { naveGiroscopio, vidaAgujero } from './agujero.js';
import { FASES_PLANETA, planetaCondenado } from './planeta.js';
import { FASES, HISTORIAS, LUGAR } from './secuencias.js';

const TAU = Math.PI * 2;
export const sr = (i, k = 1) => { const v = Math.sin(i * 127.1 * k + k * 3.7) * 43758.5453; return v - Math.floor(v); };
export const claro = (color, opacity, mas = {}) => mat(color, { transparent: true, opacity, depthWrite: false, ...mas });

// ---------- Piso: un plano enorme pintado por código, distinto para cada mar

export const COMUN = `
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
float f4(vec2 p){ float s = 0.0, a = 0.53; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 17.7; a *= 0.5; } return s; }
vec2 rota(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
// Distancia a la celda más cercana y a la segunda: la diferencia dibuja las grietas.
vec2 celdas(vec2 p, float t){ vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), q = i + g;
    vec2 o = 0.5 + 0.42 * sin(t + 6.283 * vec2(h(q), h(q + 41.3))); float d = length(g + o - f);
    if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return vec2(a, b); }
uniform float uT, uEtapa, uViaje, uAlza; uniform vec4 uBulto, uFarol;
float alto(vec2 p);
`;
function crearPiso(def, uT) {
  // uEtapa: cuánto de lo que cambia su historia ya pasó (1 es el mapa completo). uViaje: cuánto avanzó el piso. uBulto y uAlza: dónde, hacia dónde y cuánto se levanta el piso. uFarol: una luz sobre el piso: x, z, radio y fuerza.
  const alto = `${def.extra || ''} float alto(vec2 p){ ${def.alto || 'return 0.0;'} }`;
  const u = { uT, uCielo: { value: new THREE.Vector3(...hex(def.cielo)) }, uNiebla: { value: new THREE.Vector2(...def.niebla) }, uSombra: { value: 0 }, uGiro: { value: 0 }, uEtapa: { value: def.etapa ?? 1 }, uViaje: { value: 0 }, uAlza: { value: 0 }, uBulto: { value: new THREE.Vector4(0, 0, 1, 0) }, uFarol: { value: new THREE.Vector4(0, 0, 1, 0) } };
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `${COMUN} ${alto}
      varying vec3 vP;
      void main(){ vec3 q = position; q.y += alto(position.xz); vec4 w = modelMatrix * vec4(q, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${COMUN} ${alto}
      varying vec3 vP; uniform vec3 uCielo; uniform vec2 uNiebla; uniform float uSombra, uGiro;
      vec3 pinta(vec2 p, float r){ ${def.pinta} }
      void main(){ float r = length(vP.xz); vec3 c = pinta(vP.xz, r); if (uGiro > 0.0) { c = mix(c, c.gbr, step(r, uGiro)); c += vec3(0.9, 1.0, 0.7) * exp(-pow((r - uGiro) * 1.3, 2.0)); } c *= 1.0 - uSombra; if (uFarol.w > 0.0) { float b = distance(vP.xz, uFarol.xy) / uFarol.z; c += (vec3(0.05, 0.2, 0.19) + c * vec3(0.9, 2.1, 1.9)) * exp(-b * b) * uFarol.w; } gl_FragColor = vec4(mix(c, uCielo, smoothstep(uNiebla.x, uNiebla.y, distance(vP, cameraPosition))), 1.0); }`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(130, 130, def.alto ? 180 : 1, def.alto ? 180 : 1).rotateX(-Math.PI / 2), m);
  o.position.y = def.nivel || 0;
  return o;
}
const hex = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];

// ---------- Ayudas de lo que se mueve

// n copias que se acomodan en cada cuadro.
export function enjambre(k, geo, m, n, fn, sombra = false) {
  const im = new THREE.InstancedMesh(geo, m, n), o = new THREE.Object3D();
  im.frustumCulled = false; im.castShadow = sombra;
  k.g.add(im);
  k.propios.push(geo);
  k.vivos.push(t => {
    for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); fn(o, i, t); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    im.instanceMatrix.needsUpdate = true;
  });
  return im;
}
// Copias quietas, que se ubican una sola vez.
export function sembrar(k, geo, m, n, fn, sombra = true) {
  const im = new THREE.InstancedMesh(geo, m, n), o = new THREE.Object3D();
  im.castShadow = sombra; im.receiveShadow = sombra; im.frustumCulled = false;
  for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); fn(o, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  k.g.add(im);
  k.propios.push(geo);
  return im;
}
// Lugar alrededor de la isla, lejos de los puertos. Si no entra ninguno, queda más afuera.
function lugar(k, i, r0 = 8, r1 = 13, aire = 1.6) {
  for (let j = 0; j < 30; j++) {
    const a = sr(i * 31 + j, 1.3) * TAU, r = r0 + sr(i * 17 + j, 2.1) * (r1 - r0), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (k.reserva && Math.hypot(k.reserva[0] - x, k.reserva[1] - z) < k.reserva[2]) continue;
    if (!k.puertos.some(p => [1, 2.6, 4.2].some(d => Math.hypot(p.x + p.nx * d - x, p.z + p.nz * d - z) < aire))) return [x, z, a, r];
  }
  const a = sr(i, 1.3) * TAU;
  return [Math.cos(a) * r1 * 1.15, Math.sin(a) * r1 * 1.15, a, r1 * 1.15];
}
// Puntitos que flotan: vel hacia arriba, giro alrededor de la isla.
export function motas(k, n, color, tam, { r0 = 3, r1 = 16, y0 = 0, y1 = 4, vel = 0.3, giro = 0, brillo = true, opacidad = 0.8 } = {}) {
  const pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color, size: tam, transparent: true, opacity: opacidad, depthWrite: false, blending: brillo ? THREE.AdditiveBlending : THREE.NormalBlending });
  const p = new THREE.Points(geo, m);
  p.frustumCulled = false;
  k.g.add(p); k.propios.push(geo, m);
  k.vivos.push(t => {
    for (let i = 0; i < n; i++) {
      const u = ((sr(i, 3.3) + t * vel * (0.6 + sr(i, 5.1) * 0.8) / (y1 - y0)) % 1 + 1) % 1, a = sr(i, 1.7) * TAU + t * giro + Math.sin(t * 0.7 + i) * 0.03, r = r0 + Math.sqrt(sr(i, 2.9)) * (r1 - r0);
      pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = y0 + u * (y1 - y0); pos[i * 3 + 2] = Math.sin(a) * r;
    }
    geo.attributes.position.needsUpdate = true;
  });
  return p;
}
// Burbujas que se inflan en la superficie y revientan.
function burbujas(k, n, m, tam, y = 0) {
  const pos = Array.from({ length: n }, (_, i) => lugar(k, i + 300, 6.6, 16, 1));
  return enjambre(k, new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, Math.PI / 2), m, n, (o, i, t) => {
    const u = (t * (0.18 + sr(i, 2.2) * 0.2) + sr(i)) % 1, s = u < 0.86 ? Math.pow(u / 0.86, 0.7) : Math.max(0, 1 - (u - 0.86) * 12);
    o.position.set(pos[i][0], y, pos[i][1]);
    o.scale.set(s, s * (u < 0.86 ? 0.8 : 1.5), s).multiplyScalar(tam * (0.5 + sr(i, 4.4)) + 0.0001);
  });
}
// Roca colgando debajo de cada casilla, para las islas que flotan.
function islaFlotante(k, color, hondo = 1.5) {
  const c = k.casillas;
  sembrar(k, new THREE.CylinderGeometry(1.12, 0.16, 1, 6, 2).translate(0, -0.5, 0), mat(color, {}), c.length, (o, i) => {
    const r = Math.hypot(c[i].x, c[i].z);
    o.position.set(c[i].x, 0.02, c[i].z); o.scale.set(1.03, hondo * (1.15 - r * 0.15) + sr(i) * 0.45, 1.03);
  });
}
// Bicho largo que salta de una punta a la otra: sale, arquea y se hunde. Lo usa la serpiente de fuego.
function saltador(k, { n, geo, m, radio, alto, largo, dura, cabeza, cada = 1.7 }) {
  const cuerpo = Array.from({ length: n }, () => { const q = new THREE.Mesh(geo, m); q.castShadow = true; k.g.add(q); return q; });
  k.g.add(cabeza); k.propios.push(geo);
  let vuelta = -1, x = 0, z = 0, rumbo = 0;
  const pone = (o, u, s) => {
    const v = Math.min(1, Math.max(0, u)), y = Math.sin(v * Math.PI) * alto - 0.55, d = (v - 0.5) * largo;
    o.visible = u > 0 && u < 1;
    o.position.set(x + Math.cos(rumbo) * d, y, z - Math.sin(rumbo) * d);
    o.rotation.set(0, rumbo, Math.atan2(Math.cos(v * Math.PI) * alto * Math.PI, largo), 'YXZ');
    o.scale.setScalar(s);
  };
  k.vivos.push(t => {
    const c = t / (dura * cada), v = Math.floor(c), u = (c - v) * cada * 1.45;
    if (v !== vuelta) { vuelta = v; const l = lugar(k, v + 77, 8.6, 11, 2.6); x = l[0]; z = l[1]; rumbo = -l[2] + Math.PI / 2; }
    cuerpo.forEach((o, i) => pone(o, u - 0.035 * (i + 1.2), radio * (1 - Math.pow(i / n, 2.2) * 0.85)));
    pone(cabeza, u, radio);
  });
  return [...cuerpo, cabeza];
}

// ---------- Naves. Miran a +x, con el agua en y = 0. animar(t, vel): vel es cuánto avanza.

function naveEspacial(col, i) {
  const g = new THREE.Group(), casco = M(0xdfe4ea), gris = M(0x5a6470), suyo = M(col), brillo = luz(0x54e0ff, 1.3), fuego = suelto(g, -0.15, 0.03, 0);
  if (i % 3 === 2) { // Platillo
    torno(g, [[0.001, -0.02], [0.09, -0.018], [0.175, 0.012], [0.18, 0.022], [0.1, 0.05], [0.001, 0.055]], casco, 0, 0, 0, 18);
    torno(g, [[0.178, 0.01], [0.186, 0.017], [0.178, 0.025]], suyo, 0, 0, 0, 18);
    bola(g, 0.07, mat(0x7fe8ff, { transparent: true, opacity: 0.6, emissive: 0x2aa8d8, emissiveIntensity: 0.6 }), 0, 0.05, 0, 0.9); bola(g, 0.03, M(0x7fd06a), 0, 0.075, 0);
    const luces = suelto(g); for (let j = 0; j < 8; j++) bola(luces, 0.012, luz(j % 2 ? 0xffe06a : 0xff5ad0, 1.4), Math.cos(j * TAU / 8) * 0.14, -0.002, Math.sin(j * TAU / 8) * 0.14);
    cono(fuego, 0.1, 0.14, 12, claro(0x7dffd8, 0.35, { emissive: 0x4affc0, emissiveIntensity: 1 }), 0.15, -0.17, 0);
    fundir(g);
    return { g, y: 0.2, animar: (t, v) => { luces.rotation.y = t * 3; g.rotation.x = Math.sin(t * 2) * 0.08; fuego.scale.set(1, 0.7 + v * 0.3 + Math.sin(t * 20) * 0.05, 1); } };
  }
  const huso = torno(g, [[0.001, -0.17], [0.036, -0.165], [0.05, -0.06], [0.046, 0.05], [0.026, 0.14], [0.001, 0.2]], casco, 0, 0.03, 0, 12); huso.rotation.z = -Math.PI / 2;
  const banda = torno(g, [[0.049, -0.09], [0.054, -0.07], [0.054, -0.04], [0.05, -0.02]], suyo, 0, 0.03, 0, 12); banda.rotation.z = -Math.PI / 2;
  bola(g, 0.034, brillo, 0.07, 0.056, 0, 0.7).scale.x = 1.6;
  for (const s of [1, -1]) {
    const a = talud(g, 0.15, 0.11, 0.05, 0.1, 0.012, suyo, -0.07, 0.022, s * 0.085); a.rotation.y = s * 0.45;
    const m = cil(g, 0.02, 0.024, 0.12, 8, gris, -0.09, -0.03, s * 0.125); m.rotation.z = Math.PI / 2; m.position.y = 0.03;
    barra(g, [-0.03, 0.03, s * 0.125], [0.07, 0.03, s * 0.125], 0.006, 0.003, brillo, 4);
    const f = cono(fuego, 0.017, 0.14, 8, claro(0x6ac8ff, 0.8, { emissive: 0x3aa0ff, emissiveIntensity: 1.5 }), -0.07, 0, s * 0.125); f.rotation.z = Math.PI / 2; f.position.y = 0;
  }
  talud(g, 0.08, 0.012, 0.035, 0.01, 0.075, suyo, -0.12, 0.065, 0);
  const f = cono(fuego, 0.034, 0.2, 10, claro(0xffb35a, 0.85, { emissive: 0xff7a2a, emissiveIntensity: 1.5 }), -0.1, 0, 0); f.rotation.z = Math.PI / 2; f.position.y = 0;
  fundir(g);
  return { g, y: 0.17, animar: (t, v) => { fuego.scale.set(0.25 + v * 0.85 + Math.sin(t * 40) * 0.07, 1, 1); g.rotation.x = Math.sin(t * 1.4) * 0.12; } };
}
function barcazaDeHierro(col) {
  const g = new THREE.Group(), negro = M(0x26211f), hierro = M(0x4a4644), brasa = luz(0xff6a1a, 1.4), suyo = M(col);
  talud(g, 0.2, 0.07, 0.3, 0.13, 0.07, negro, 0, -0.015, 0); const p = cono(g, 0.066, 0.13, 4, negro, 0.19, 0, 0); p.rotation.z = -Math.PI / 2; p.position.y = 0.025;
  for (const s of [1, -1]) { caja(g, 0.22, 0.01, 0.004, brasa, 0, 0.018, s * 0.056); for (let i = 0; i < 4; i++) cono(g, 0.011, 0.05, 4, hierro, -0.1 + i * 0.065, 0.05, s * 0.063); }
  caja(g, 0.1, 0.05, 0.08, hierro, -0.07, 0.055, 0); caja(g, 0.11, 0.012, 0.09, suyo, -0.07, 0.105, 0);
  cil(g, 0.022, 0.028, 0.11, 8, negro, -0.09, 0.115, 0); cil(g, 0.026, 0.026, 0.014, 8, brasa, -0.09, 0.222, 0);
  cil(g, 0.005, 0.005, 0.2, 5, hierro, 0.06, 0.05, 0); caja(g, 0.012, 0.1, 0.12, suyo, 0.066, 0.13, 0);
  const llama = suelto(g, -0.09, 0.24, 0); cono(llama, 0.02, 0.08, 6, luz(0xffb03a, 1.4)); fundir(g);
  return { g, y: 0.01, animar: (t, v) => { llama.scale.set(1, 0.7 + v * 0.4 + Math.sin(t * 15) * 0.25, 1); g.rotation.z = Math.sin(t * 1.2) * 0.05; } };
}
function dirigible(col, i) {
  const g = new THREE.Group(), tela = M(col), crema = M(0xf6ead0), madera = M(0x7a4e2c), palo = M(0x4f3a26);
  if (i % 2) { // Globo aerostático
    for (let j = 0; j < 10; j++) { const s = poner(g, new THREE.SphereGeometry(0.15, 3, 10, j * TAU / 10, TAU / 10), j % 2 ? crema : tela, 0, 0.29, 0); s.scale.y = 1.15; }
    cono(g, 0.07, 0.08, 10, crema, 0, 0.1, 0).rotation.x = Math.PI; caja(g, 0.085, 0.06, 0.085, madera, 0, -0.02, 0); caja(g, 0.095, 0.012, 0.095, oro(), 0, 0.036, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) barra(g, [x * 0.04, 0.04, z * 0.04], [x * 0.055, 0.17, z * 0.055], 0.003, 0.003, palo, 4);
    const f = suelto(g, 0, 0.06, 0); cono(f, 0.016, 0.06, 6, luz(0xffa03a, 1.3)); fundir(g);
    return { g, y: 0.16, animar: (t, v) => { f.scale.y = 0.6 + Math.abs(Math.sin(t * 9)) * 0.6; g.rotation.z = Math.sin(t * 1.1) * 0.08 - v * 0.05; } };
  }
  const b = torno(g, [[0.001, -0.25], [0.05, -0.23], [0.095, -0.13], [0.108, 0], [0.095, 0.12], [0.05, 0.22], [0.001, 0.25]], tela, 0, 0.23, 0, 12); b.rotation.z = -Math.PI / 2;
  for (const x of [-0.13, 0, 0.12]) { const a = poner(g, new THREE.TorusGeometry(x ? 0.097 : 0.109, 0.007, 5, 16), crema, x, 0.23, 0); a.rotation.y = Math.PI / 2; }
  for (const [y, z] of [[0.08, 0], [-0.08, 0], [0, 0.08], [0, -0.08]]) caja(g, 0.08, y ? 0.07 : 0.008, z ? 0.07 : 0.008, crema, -0.21, 0.23 + y - (y ? 0.035 : 0.004), z);
  talud(g, 0.13, 0.04, 0.17, 0.06, 0.045, madera, 0.01, 0.03, 0); caja(g, 0.18, 0.008, 0.068, oro(), 0.01, 0.075, 0);
  for (const x of [-0.05, 0.07]) for (const s of [1, -1]) barra(g, [x, 0.08, s * 0.026], [x, 0.145, s * 0.05], 0.003, 0.003, palo, 4);
  const h = suelto(g, -0.095, 0.05, 0); for (let j = 0; j < 3; j++) { const p = caja(h, 0.006, 0.05, 0.014, oro()); p.geometry.translate(0, 0.025, 0); p.position.y = 0; p.rotation.x = j * TAU / 3; } fundir(h); fundir(g);
  return { g, y: 0.14, animar: (t, v) => { h.rotation.x += 0.12 + v * 0.35; g.rotation.x = Math.sin(t * 0.9) * 0.08; } };
}
function trineo(col) {
  const g = new THREE.Group(), madera = M(0x8a5a34), acero = mat(0xd4e2ea, { metalness: 0.6, roughness: 0.25 }), suyo = M(col), tela = mat(0xf6fbff, { side: THREE.DoubleSide });
  for (const s of [1, -1]) { barra(g, [-0.16, -0.028, s * 0.09], [0.13, -0.028, s * 0.09], 0.007, 0.007, acero, 5); barra(g, [0.13, -0.028, s * 0.09], [0.19, 0.03, s * 0.08], 0.007, 0.004, acero, 5); for (const x of [-0.09, 0.07]) barra(g, [x, -0.028, s * 0.09], [x, 0.03, s * 0.045], 0.005, 0.005, madera, 4); }
  talud(g, 0.22, 0.09, 0.27, 0.11, 0.035, madera, 0, 0.02, 0); caja(g, 0.28, 0.01, 0.115, suyo, 0, 0.055, 0); caja(g, 0.07, 0.05, 0.07, M(0xb8895a), -0.08, 0.06, 0); bola(g, 0.034, M(0xe8eef2), -0.02, 0.075, 0.015, 0.8);
  cil(g, 0.006, 0.007, 0.32, 5, madera, 0.035, 0.05, 0);
  const vela = suelto(g, 0.03, 0.09, 0), f = new THREE.Shape([[0, 0], [-0.17, 0.01], [0, 0.26]].map(p => new THREE.Vector2(...p))); poner(vela, new THREE.ShapeGeometry(f), tela); const b = new THREE.Shape([[0, 0.12], [-0.09, 0.12], [-0.055, 0.17], [0, 0.17]].map(p => new THREE.Vector2(...p))); poner(vela, new THREE.ShapeGeometry(b), mat(col, { side: THREE.DoubleSide }), 0, 0, 0.002); fundir(g);
  return { g, y: 0.01, animar: (t, v) => { vela.rotation.y = 0.25 + Math.sin(t * 1.3) * 0.15; g.rotation.x = Math.sin(t * 3) * 0.02 * v; } };
}
function balsa(col) {
  const g = new THREE.Group(), madera = M(0x5a4a30), suyo = M(col), verde = luz(0x9dff3a, 1.2);
  for (let i = 0; i < 5; i++) { const b = cil(g, 0.026, 0.026, 0.3 - (i % 2) * 0.03, 7, i % 2 ? M(0x4a3d28) : madera, 0, 0, -0.092 + i * 0.046); b.rotation.z = Math.PI / 2; b.position.y = 0.005; }
  for (const x of [-0.1, 0.1]) caja(g, 0.016, 0.012, 0.25, M(0xb09a68), x, 0.028, 0);
  cil(g, 0.04, 0.04, 0.08, 9, M(0x6a5a3a), -0.08, 0.03, 0.05); cil(g, 0.042, 0.042, 0.008, 9, verde, -0.08, 0.105, 0.05); cil(g, 0.032, 0.032, 0.065, 9, suyo, -0.085, 0.03, -0.05);
  // Techito de hongo y farol.
  cil(g, 0.016, 0.022, 0.16, 7, M(0xe0d4b4), 0.02, 0.03, 0); bola(g, 0.11, suyo, 0.02, 0.185, 0, 0.45); for (const [x, z] of [[0.05, 0.05], [-0.03, 0.04], [0.02, -0.06]]) bola(g, 0.017, M(0xf4ecd0), 0.02 + x, 0.224, z, 0.5);
  barra(g, [0.13, 0.02, 0], [0.15, 0.15, 0], 0.006, 0.005, madera, 4); bola(g, 0.022, verde, 0.15, 0.165, 0); fundir(g);
  return { g, y: 0.012, animar: t => { g.rotation.z = Math.sin(t * 1.1) * 0.04; } };
}
function submarino(col) {
  const g = new THREE.Group(), suyo = M(col), hierro = M(0x4d5a66), vidrio = luz(0xffe89a, 1.2);
  const c = torno(g, [[0.001, -0.19], [0.03, -0.18], [0.07, -0.09], [0.078, 0.02], [0.065, 0.12], [0.03, 0.17], [0.001, 0.178]], suyo, 0, 0, 0, 14); c.rotation.z = -Math.PI / 2;
  for (const x of [-0.09, 0.1]) { const a = poner(g, new THREE.TorusGeometry(0.07, 0.007, 5, 16), oro(), x, 0, 0); a.rotation.y = Math.PI / 2; }
  for (const s of [1, -1]) for (const x of [-0.045, 0.01, 0.065]) { bola(g, 0.017, vidrio, x, 0.018, s * 0.07); const a = poner(g, new THREE.TorusGeometry(0.018, 0.005, 5, 10), oro(), x, 0.018, s * 0.075); a.rotation.x = 0; }
  bola(g, 0.036, vidrio, 0.153, 0.008, 0, 1);
  talud(g, 0.085, 0.05, 0.065, 0.036, 0.05, hierro, 0, 0.068, 0); barra(g, [0, 0.11, 0], [0, 0.18, 0], 0.006, 0.006, oro(), 5); barra(g, [0, 0.18, 0], [0.035, 0.18, 0], 0.007, 0.009, oro(), 5);
  for (const [y, z] of [[0.05, 0], [-0.05, 0], [0, 0.05], [0, -0.05]]) caja(g, 0.05, y ? 0.06 : 0.008, z ? 0.06 : 0.008, hierro, -0.165, y - (y ? 0.03 : 0.004), z);
  const h = suelto(g, -0.2, 0, 0); for (let j = 0; j < 4; j++) { const p = caja(h, 0.006, 0.04, 0.02, oro()); p.geometry.translate(0, 0.02, 0); p.position.y = 0; p.rotation.x = j * TAU / 4; } fundir(h);
  // El haz del faro.
  const haz = suelto(g, 0.18, 0, 0), z = cono(haz, 0.12, 0.42, 12, claro(0xfff2b0, 0.2, { emissive: 0xffe890, emissiveIntensity: 0.6 }), 0.2, 0, 0); z.rotation.z = Math.PI / 2; z.position.y = 0; z.castShadow = false; fundir(g);
  return { g, y: 0.15, animar: (t, v) => { h.rotation.x += 0.05 + v * 0.3; g.rotation.z = Math.sin(t * 0.9) * 0.06; } };
}
function deslizador(col) {
  const g = new THREE.Group(), madera = M(0x9a6a3c), osc = M(0x5a3a22), suyo = mat(col, { side: THREE.DoubleSide }), tela = mat(0xf4e4c0, { side: THREE.DoubleSide });
  for (const s of [1, -1]) { talud(g, 0.24, 0.022, 0.3, 0.036, 0.034, osc, 0, -0.03, s * 0.095); const p = cono(g, 0.02, 0.08, 4, osc, 0.18, 0, s * 0.095); p.rotation.z = -1.25; p.position.y = 0; }
  for (const x of [-0.08, 0.08]) barra(g, [x, 0.01, -0.095], [x, 0.01, 0.095], 0.008, 0.008, madera, 5);
  talud(g, 0.17, 0.07, 0.2, 0.09, 0.03, madera, 0, 0.012, 0); cil(g, 0.02, 0.024, 0.05, 8, M(0xc4824a), -0.07, 0.042, 0.015); caja(g, 0.045, 0.035, 0.05, osc, -0.03, 0.042, -0.01);
  barra(g, [0.02, 0.03, 0], [0.0, 0.36, 0], 0.007, 0.004, osc, 5);
  const v1 = suelto(g, 0.015, 0.06, 0), tri = (p, m, z) => poner(v1, new THREE.ShapeGeometry(new THREE.Shape(p.map(q => new THREE.Vector2(...q)))), m, 0, 0, z);
  tri([[0, 0], [-0.2, 0.03], [-0.015, 0.29]], tela, 0); tri([[-0.008, 0.13], [-0.13, 0.13], [-0.08, 0.2], [-0.01, 0.2]], suyo, 0.002); tri([[0.012, 0.01], [0.15, -0.02], [0, 0.24]], suyo, 0); fundir(g);
  return { g, y: 0.03, animar: (t, v) => { v1.rotation.y = 0.3 + Math.sin(t * 1.2) * 0.12; g.rotation.x = Math.sin(t * 1.6) * 0.05 + v * 0.05; } };
}
function naveDeLuz(col) {
  const g = new THREE.Group(), negro = M(0x14121f), borde = luz(col, 1.6), cian = luz(0x3af0ff, 1.5);
  const f = new THREE.Shape([[0.2, 0], [-0.13, 0.11], [-0.09, 0], [-0.13, -0.11]].map(p => new THREE.Vector2(...p)));
  poner(g, new THREE.ExtrudeGeometry(f, { depth: 0.022, bevelEnabled: false }).rotateX(-Math.PI / 2), negro, 0, 0, 0);
  for (const s of [1, -1]) { barra(g, [0.2, 0.024, 0], [-0.13, 0.024, s * 0.11], 0.007, 0.007, borde, 4); barra(g, [-0.13, 0.024, s * 0.11], [-0.09, 0.024, 0], 0.006, 0.006, borde, 4); talud(g, 0.07, 0.008, 0.03, 0.006, 0.07, negro, -0.11, 0.02, s * 0.085); barra(g, [-0.145, 0.03, s * 0.085], [-0.125, 0.09, s * 0.085], 0.004, 0.004, cian, 4); }
  talud(g, 0.13, 0.055, 0.05, 0.03, 0.035, cian, 0.01, 0.022, 0);
  const rastro = suelto(g, -0.1, 0.012, 0), q = caja(rastro, 0.7, 0.012, 0.03, claro(col, 0.75, { emissive: col, emissiveIntensity: 1.4 })); q.geometry.translate(-0.35, 0, 0); q.castShadow = false; fundir(g);
  return { g, y: 0.1, animar: (t, v) => { rastro.scale.x = 0.1 + v * 0.95; g.position.y += Math.sin(t * 2.3) * 0.01; } };
}

// ---------- La vida de cada mar

// El cielo del espacio abierto: un planeta con anillo, una luna, un satélite y las estrellas del fondo.
function planeta(k, x, y, z, r, color, { anillo = 0, franjas = [0xb06848, 0xf0c890] } = {}) {
  const p = en(k.g, x, z, 0, 1, y); bola(p, r, M(color), 0, 0, 0); for (let i = 0; i < 3; i++) { const b = poner(p, new THREE.TorusGeometry(r * (0.99 - Math.abs(i - 1) * 0.12), r * 0.055, 6, 28), M(franjas[i % 2]), 0, (i - 1) * r * 0.42, 0); b.rotation.x = Math.PI / 2; }
  if (anillo) { const a = poner(p, new THREE.RingGeometry(r * 1.35, r * 2, 48), mat(anillo, { side: THREE.DoubleSide, transparent: true, opacity: 0.75 })); a.rotation.x = -Math.PI / 2 + 0.2; }
  p.rotation.z = 0.35; k.vivos.push(t => { p.rotation.y = t * 0.08; });
}
function cielo(k) {
  planetaCondenado(k, -13, 0.3, -9, 1.5);
  const luna = en(k.g, 0, 0); bola(luna, 0.5, M(0xb8c4d8)); for (const [x, y, z, r] of [[0.3, 0.3, 0.25, 0.12], [-0.2, 0.38, 0.2, 0.09], [0.1, 0.1, 0.46, 0.1]]) bola(luna, r, M(0x8d99b0), x, y, z, 0.6);
  k.vivos.push(t => { const a = t * 0.07 + 1; luna.position.set(Math.cos(a) * 12.5, 0.6, Math.sin(a) * 12.5); luna.rotation.y = t * 0.2; });
  const s = en(k.g, 0, 0); caja(s, 0.24, 0.2, 0.2, M(0xd8dde4)); for (const l of [1, -1]) { caja(s, 0.5, 0.014, 0.2, mat(0x2a56b8, { metalness: 0.4, roughness: 0.3 }), l * 0.42, 0.1, 0); } cono(s, 0.12, 0.08, 10, M(0xf2f4f6), 0, 0.2, 0).rotation.x = Math.PI; bola(s, 0.02, luz(0xff3a3a, 1.5), 0, 0.31, 0); fundir(s);
  k.vivos.push(t => { const a = -t * 0.05 - 0.9; s.position.set(Math.cos(a) * 9.6, 0.9 + Math.sin(t * 0.6) * 0.15, Math.sin(a) * 9.6); s.rotation.set(0.3, t * 0.2, 0.25); });
  motas(k, 500, 0xffffff, 0.09, { r0: 18, r1: 52, y0: -2, y1: 30, vel: 0, opacidad: 0.95 });
}
// Espacio abierto: asteroides a la deriva, otro planeta, estrellas en varias capas y cometas que cruzan.
function vidaGalaxia(k) {
  islaFlotante(k, 0x4a4560, 1.6);
  cielo(k);
  planeta(k, 14, -1.6, 5, 0.95, 0x4a8fc0, { franjas: [0x8fd0e8, 0x2f6a9a] });
  planeta(k, 7, -2.4, -14, 0.6, 0xb06ad0, { anillo: 0xd8b0ff, franjas: [0xe0a8f0, 0x7a3fa0] });
  const sitio = Array.from({ length: 70 }, (_, i) => lugar(k, i + 900, 7.5, 21, 1.5));
  enjambre(k, new THREE.DodecahedronGeometry(1, 0), M(0x7a7288), 70, (o, i, t) => {
    const [x, z] = sitio[i], s = 0.05 + Math.pow(sr(i, 3), 3) * 0.36;
    o.position.set(x + Math.sin(t * 0.09 + i) * 0.5, -2.6 + sr(i, 4) * 3 + Math.sin(t * 0.3 + i * 2) * 0.12, z + Math.cos(t * 0.08 + i) * 0.5); o.rotation.set(t * 0.18 + i, i, t * 0.12); o.scale.set(s, s * 0.75, s * 1.15);
  }, true);
  for (const [n, c, tam, y0, y1] of [[220, 0xffffff, 0.07, -4.6, -2.2], [120, 0xa8c8ff, 0.11, -4.4, -1.6], [60, 0xffd0f0, 0.14, -4, -1.2]]) motas(k, n, c, tam, { r0: 3, r1: 30, y0, y1, vel: 0, giro: 0.004, opacidad: 0.9 });
  // Cada cometa cruza un rato y vuelve a salir por otro lado.
  const cola = new THREE.ConeGeometry(0.075, 2.6, 8).translate(0, -1.3, 0), brillo = claro(0xbfe8ff, 0.5, { emissive: 0x8fd0ff, emissiveIntensity: 1.4 }), arriba = new THREE.Vector3(0, 1, 0), hacia = new THREE.Vector3();
  k.propios.push(cola, brillo);
  for (let i = 0; i < 3; i++) {
    const c = en(k.g, 0, 0), q = new THREE.Mesh(cola, brillo); bola(c, 0.09, luz(0xffffff, 1.8), 0, 0, 0); c.add(q);
    k.vivos.push(t => {
      const v = t / 9 + i / 3, n = Math.floor(v), u = (v - n) / 0.45; c.visible = u < 1; if (!c.visible) return;
      const a = sr(n * 3 + i, 1.9) * TAU, l = 9 + sr(n + i, 2.7) * 6; hacia.set(Math.cos(a), -0.06, Math.sin(a));
      c.position.set(-Math.sin(a) * l, 1.2 + sr(n, 4.1) * 2, Math.cos(a) * l).addScaledVector(hacia, (u - 0.5) * 34); c.quaternion.setFromUnitVectors(arriba, hacia.normalize());
    });
  }
}
// Barquito con alas, para un mundo que flota.
function barcoAlado(col) {
  const g = new THREE.Group(), madera = M(0x8a5a34), osc = M(0x5f3c22), vela = mat(col, { side: THREE.DoubleSide }), pluma = mat(0xf6f0e0, { side: THREE.DoubleSide });
  talud(g, 0.17, 0.05, 0.29, 0.12, 0.065, madera, 0, -0.01, 0); caja(g, 0.29, 0.012, 0.125, oro(), 0, 0.053, 0); barra(g, [0.14, 0.05, 0], [0.21, 0.13, 0], 0.013, 0.006, osc, 5); bola(g, 0.018, oro(), 0.212, 0.138, 0);
  cil(g, 0.006, 0.008, 0.3, 5, osc, 0, 0.05, 0); poner(g, new THREE.ShapeGeometry(new THREE.Shape([[-0.1, 0], [0.1, 0], [0.075, 0.17], [-0.075, 0.17]].map(p => new THREE.Vector2(...p)))), vela, 0.012, 0.12, 0).rotation.y = Math.PI / 2;
  const alas = [1, -1].map(l => { const a = suelto(g, 0, 0.045, l * 0.06); for (let j = 0; j < 4; j++) { const q = poner(a, new THREE.CircleGeometry(0.075, 7).scale(0.42, 1.5 - j * 0.2, 1).rotateX(-Math.PI / 2), pluma, 0.055 - j * 0.045, j * 0.003, l * (0.12 - j * 0.012)); q.rotation.y = l * j * 0.17; } fundir(a); return a; });
  fundir(g);
  return { g, y: 0.2, animar: (t, v) => { alas.forEach((a, i) => { a.rotation.x = (i ? 1 : -1) * (0.15 + Math.sin(t * (3 + v * 4)) * 0.42); }); g.rotation.x = Math.sin(t * 1.3) * 0.06; } };
}
// El cielo de la tortuga: un sueño. Bóveda de colores que respiran, una luna con estrellas colgadas de hilos, ballenas de luz, medusas y nubes de algodón.
function sueno(k) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: k.uT, uVivo: { value: 1 }, uCambio: { value: 0 } },
    // Va siempre centrada en la cámara: por más que se aleje la vista, no se le ve el borde.
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
    fragmentShader: `varying vec3 d; uniform float uVivo, uCambio; ${COMUN} float alto(vec2 p){ return 0.0; }
      void main(){ vec3 v = normalize(d); float y = v.y, a = atan(v.z, v.x);
        vec3 c = mix(vec3(0.29, 0.18, 0.47), vec3(0.86, 0.47, 0.64), smoothstep(-0.12, 0.1, y)); c = mix(c, vec3(0.42, 0.3, 0.72), smoothstep(0.08, 0.38, y)); c = mix(c, vec3(0.1, 0.12, 0.36), smoothstep(0.35, 0.9, y));
        vec2 q = vec2(cos(a), sin(a)) * 2.0; float o = f4(q + vec2(y * 3.0, uT * 0.03)), cinta = exp(-pow((y - 0.24 - o * 0.3 + 0.08 * sin(a * 3.0 + uT * 0.12)) * 7.0, 2.0)), otra = exp(-pow((y - 0.42 - o * 0.35) * 8.0, 2.0));
        c += uVivo * (cinta * vec3(0.12, 0.62, 0.6) * (0.55 + 0.45 * n(vec2(a * 22.0, y * 2.0 + uT * 0.15))) + otra * vec3(0.55, 0.25, 0.6) * 0.6);
        vec2 g = vec2(a * 26.0, y * 34.0), i = floor(g); float e = h(i); c += step(0.93, e) * smoothstep(0.16, 0.0, length(fract(g) - 0.5)) * smoothstep(0.12, 0.4, y) * (0.6 + 0.4 * sin(uT * 1.4 + e * 700.0));
        // El otro sueño: un amanecer de acuarela que sube desde el horizonte.
        if (uCambio > 0.0) {
          vec3 q2 = mix(vec3(1.0, 0.83, 0.74), vec3(1.0, 0.91, 0.72), smoothstep(-0.1, 0.1, y)); q2 = mix(q2, vec3(0.99, 0.74, 0.8), smoothstep(0.03, 0.22, y)); q2 = mix(q2, vec3(0.7, 0.84, 0.95), smoothstep(0.2, 0.46, y)); q2 = mix(q2, vec3(0.42, 0.72, 0.9), smoothstep(0.55, 1.0, y));
          float vel = f4(vec2(cos(a), sin(a)) * 3.0 + vec2(y * 6.0, uT * 0.02)); q2 = mix(q2, vec3(1.0, 0.97, 0.93), smoothstep(0.5, 0.78, vel) * 0.75); q2 += vec3(0.1, -0.02, 0.06) * sin((y + vel * 0.35) * 34.0 + vec3(0.0, 2.1, 4.2)) * smoothstep(0.02, 0.3, y) * 0.55;
          float sube = uCambio * 1.7 - 0.1 - (y * 0.5 + 0.35) - (o - 0.5) * 0.4, paso2 = smoothstep(0.0, 0.16, sube); c = mix(c, q2, paso2) + vec3(1.0, 0.86, 0.6) * exp(-pow((sube - 0.04) * 11.0, 2.0)) * (1.0 - smoothstep(0.85, 1.0, uCambio)) * 0.7;
        }
        gl_FragColor = vec4(c, 1.0); }` });
  const todoSueno = k.tortuga.sueno = { cielo: m, colgantes: [], seres: [] };
  const boveda = new THREE.Mesh(new THREE.SphereGeometry(72, 48, 32), m); boveda.renderOrder = -10; boveda.frustumCulled = false; k.g.add(boveda); k.propios.push(m);

  // Luna creciente, con halo y estrellas que cuelgan de hilos como en un móvil de cuna.
  const luna = en(k.g, -15, -15, 0.7, 1, 6.5), f = new THREE.Shape(); f.absarc(0, 0, 3, 0.55, TAU - 0.55, false); f.absarc(1.25, 0, 2.06, TAU - 0.86, 0.86, true);
  poner(luna, new THREE.ExtrudeGeometry(f, { depth: 0.5, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.16, bevelSegments: 3, curveSegments: 36 }), luz(0xffe6a8, 0.75)).castShadow = false;
  const hm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; void main(){ gl_FragColor = vec4(1.0, 0.8, 0.6, pow(max(0.0, 1.0 - length(v)), 2.0) * 0.55); }' });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), hm); halo.position.z = -0.4; luna.add(halo); k.propios.push(hm);
  const e5 = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.2 : 0.46; e5[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const estrella = new THREE.ExtrudeGeometry(e5, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), hilo = claro(0xffffff, 0.35), tonos = [luz(0xffd98a, 0.9), luz(0xffa8c8, 0.8), luz(0x9fe8e0, 0.8)];
  const cuelga = (g, x, y, z, largo, i, s = 1) => { const p = suelto(g, x, y, z); todoSueno.colgantes.push([p, 1]); cil(p, 0.014, 0.014, largo, 4, hilo, 0, -largo, 0).castShadow = false; const o = poner(p, estrella, tonos[i % 3], 0, -largo - 0.42 * s, 0); o.scale.setScalar(s); o.castShadow = false; k.vivos.push(t => { p.rotation.set(Math.sin(t * 0.5 + i) * 0.05, 0, Math.sin(t * 0.7 + i * 1.7) * 0.11); o.rotation.y = t * 0.5 + i; }); };
  [-1.7, -0.5, 0.7].forEach((x, i) => cuelga(luna, x, -Math.sqrt(9 - x * x), 0.25, 1.1 + (i % 2) * 1.3, i, 1.2));
  for (let i = 0; i < 11; i++) { const a = -2.75 + i * 0.5 + sr(i, 2) * 0.2, r = 17 + sr(i) * 7; cuelga(k.g, Math.cos(a) * r, 22, Math.sin(a) * r, 13 + sr(i, 3) * 6, i, 1.1 + sr(i, 4) * 0.5); }
  todoSueno.luna = luna;
  k.vivos.push(t => { luna.position.y = 6.5 + Math.sin(t * 0.3) * 0.35; luna.rotation.z = -0.35 + Math.sin(t * 0.22) * 0.06; });

  // Ballenas de luz que nadan por el cielo.
  const cuero = mat(0x86c8f0, { transparent: true, opacity: 0.72, emissive: 0x4a7ae0, emissiveIntensity: 0.55, roughness: 0.5 }), vientre = mat(0xf0d8ff, { transparent: true, opacity: 0.8, emissive: 0xc88ae0, emissiveIntensity: 0.45 });
  for (let j = 0; j < 3; j++) {
    const b = suelto(k.g, 0, 0, 0), s = [1.5, 0.75, 1.15][j], cuerpo = bola(b, 1, cuero, 0, 0, 0); cuerpo.scale.set(2.3, 0.86, 0.95); const p = bola(b, 1, vientre, 0.25, -0.18, 0); p.scale.set(1.9, 0.74, 0.86);
    for (const l of [1, -1]) bola(b, 0.09, M(0x1a1438), 1.65, 0.06, l * 0.68);
    const cola = suelto(b, -1.9, 0.1, 0), tallo = bola(cola, 0.4, cuero, -0.4, 0, 0); tallo.scale.set(2.2, 0.75, 0.8);
    for (const l of [1, -1]) { const a = bola(cola, 0.5, cuero, -1.35, 0.05, l * 0.5); a.scale.set(0.7, 0.16, 1.3); a.rotation.y = l * 0.5; }
    const alas = [1, -1].map(l => { const a = suelto(b, 0.6, -0.3, l * 0.8), o = bola(a, 0.5, cuero, -0.25, 0, l * 0.6); o.scale.set(0.75, 0.14, 1.7); o.rotation.y = -l * 0.4; return [a, l]; });
    b.traverse(o => { if (o.isMesh) o.castShadow = false; }); b.scale.setScalar(s); todoSueno.seres.push([b, s]);
    const r = [17.5, 14.5, 21][j], alto = [2.2, 3.6, 6][j], gira = [0.045, 0.07, -0.035][j], sal = [3.6, 5.6, 1.2][j];
    k.vivos.push(t => {
      const a = sal + t * gira, y = Math.sin(t * 0.35 + j * 2); b.position.set(Math.cos(a) * r, alto + y * 0.9, Math.sin(a) * r); b.rotation.set(0, -a - Math.sign(gira) * Math.PI / 2, Math.cos(t * 0.35 + j * 2) * 0.14, 'YXZ');
      cola.rotation.z = Math.sin(t * 1.1 + j) * 0.3; for (const [q, l] of alas) q.rotation.x = l * (0.25 + Math.sin(t * 0.8 + j) * 0.35);
    });
  }
  // Medusas farol.
  const campana = new THREE.SphereGeometry(1, 18, 10, 0, TAU, 0, Math.PI * 0.56), hebra = new THREE.CylinderGeometry(0.03, 0.008, 1, 4).translate(0, -0.5, 0), piel = [0xff9ad0, 0x9ae8ff, 0xffd0a0].map(c => mat(c, { transparent: true, opacity: 0.6, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.55 }));
  k.propios.push(campana, hebra);
  for (let j = 0; j < 9; j++) {
    const a0 = j * 0.7 + sr(j) * 0.4, r = 13.5 + sr(j, 2) * 7, y0 = -1 + sr(j, 3) * 6, s = 0.45 + sr(j, 4) * 0.5, q = suelto(k.g, 0, 0, 0), c = poner(q, campana, piel[j % 3]), hs = [];
    todoSueno.seres.push([q, s]); c.castShadow = false; bola(q, 0.32, luz(0xfff0d0, 1), 0, 0.25, 0).castShadow = false;
    for (let i = 0; i < 6; i++) { const w = poner(q, hebra, piel[j % 3], Math.cos(i * TAU / 6) * 0.6, 0, Math.sin(i * TAU / 6) * 0.6); w.scale.y = 1.6 + sr(i + j, 5); w.castShadow = false; hs.push(w); }
    k.vivos.push(t => { const l = Math.sin(t * 1.5 + j * 1.3), a = a0 + t * 0.012; q.position.set(Math.cos(a) * r, y0 + Math.sin(t * 0.4 + j) * 0.7 + l * 0.08, Math.sin(a) * r); q.scale.setScalar(s); c.scale.set(1 + l * 0.1, 1 - l * 0.14, 1 + l * 0.1); hs.forEach((w, i) => { w.rotation.set(Math.sin(t * 1.2 + i) * 0.22, 0, Math.cos(t * 1.1 + i * 2) * 0.22); }); });
  }
  // Nubes de algodón que quedan atrás mientras la tortuga avanza.
  const nubes = Array.from({ length: 22 }, (_, i) => ({ x: sr(i, 6) * 80, z: (sr(i, 7) - 0.5) * 64, y: -7.4 + sr(i, 8) * 2, s: 1 + sr(i, 9) * 1.4 }));
  const copos = [[0, 0, 0, 1.15], [-1.15, -0.22, 0.15, 0.82], [1.2, -0.2, -0.1, 0.88], [-0.5, 0.42, -0.35, 0.8], [0.6, 0.5, 0.2, 0.72], [-2.1, -0.4, 0, 0.5], [2.15, -0.4, 0.1, 0.55], [0.1, -0.15, 0.85, 0.75], [-0.3, -0.2, -0.95, 0.7]];
  [0xffc4dc, 0xc8b8ff].forEach((c, n) => enjambre(k, new THREE.IcosahedronGeometry(1, 2), mat(c, { flatShading: false, roughness: 1, emissive: c, emissiveIntensity: 0.28 }), 99, (o, i, t) => {
    const b = nubes[Math.floor(i / 9) * 2 + n], q = copos[i % 9], u = 40 - (b.x + (k.tortuga.viaje ?? t) * 0.55) % 80, borde = Math.min(1, (40 - Math.abs(u)) / 9), s = b.s * q[3] * borde;
    const x = u + q[0] * b.s, z = b.z + q[2] * b.s; o.position.set(x * -0.913 - z * 0.408, b.y + q[1] * b.s, x * 0.408 - z * 0.913); o.scale.set(s, s * 0.78, s);
  }));
}
// La cabeza de la gran tortuga, mirando hacia +x. La usan el mapa y su retrato.
export function cabezaTortuga(q, x, y) {
  const piel = M(0x5f8f6a), oscura = M(0x3f6a52), panza = M(0xd8c890);
  const cab = suelto(q, x, y, 0), parpados = [];
  const craneo = poner(cab, new THREE.IcosahedronGeometry(1.5, 2), piel, 0.9, 0.2, 0); craneo.scale.set(1.25, 0.86, 0.95);
  const pico = poner(cab, new THREE.IcosahedronGeometry(1, 2), panza, 2.25, -0.12, 0); pico.scale.set(0.95, 0.66, 0.86); const quijada = suelto(cab, 0.9, -0.5, 0), mand = poner(quijada, new THREE.IcosahedronGeometry(1, 1), oscura, 0.95, -0.12, 0); mand.scale.set(1.1, 0.36, 0.8);
  for (const l of [1, -1]) {
    bola(cab, 0.46, M(0xf8f2dc), 1.55, 0.52, l * 1.02); bola(cab, 0.33, M(0x2a1a10), 1.7, 0.55, l * 1.24); bola(cab, 0.1, luz(0xffffff, 1.2), 1.86, 0.72, l * 1.45); bola(cab, 0.07, M(0x3a2a1a), 3.05, 0.14, l * 0.26);
    const p = suelto(cab, 1.55, 0.52, l * 1.02); poner(p, new THREE.SphereGeometry(0.5, 12, 6, 0, TAU, 0, Math.PI / 2), oscura); parpados.push([p, l]);
    for (let i = 0; i < 7; i++) bola(cab, 0.16 + sr(i) * 0.14, oscura, 0.9 - i * 0.24, 1.2 - i * 0.05 - sr(i, 2) * 0.12, l * (0.18 + sr(i, 3) * 0.7), 0.4);
  }
  fundir(cab);
  return { cab, parpados, quijada };
}
// La gran tortuga que lleva el mundo encima: un disco de agua sobre el caparazón, que se derrama por el borde.
function vidaTortuga(todo) {
  const k = { ...todo, g: en(todo.g, 0, 0, 0, 0.86) };
  const RUMBO = Math.PI + 0.42, piel = M(0x5f8f6a), oscura = M(0x3f6a52), panza = M(0xd8c890), carey = M(0x6e4a2a), placa = M(0x9a6a34), filo = M(0xc89a52);
  const q = en(k.g, 0, 0, RUMBO);
  // Caparazón, de abajo hacia arriba, con sus placas.
  const cuerpo = en(q, 0, 0); cuerpo.scale.set(1.08, 1, 1);
  torno(cuerpo, [[0.001, -4], [4.5, -3.8], [7.6, -3], [9, -2.15], [9.4, -1.7]], panza, 0, 0, 0, 40);
  torno(cuerpo, [[9.4, -1.7], [9.85, -1.5], [9.8, -1.25], [9.2, -0.8], [8.4, -0.42], [7.4, -0.2], [0.001, -0.2]], carey, 0, 0, 0, 40); fundir(cuerpo);
  const deLado = (o, a, R, y, cae) => { o.position.set(Math.cos(a) * R * 1.08, y, Math.sin(a) * R); o.rotation.set(0, -a, -cae, 'YXZ'); };
  for (const [n, R, y, cae, l, w] of [[22, 8.35, -0.4, 0.4, 0.72, 1.12], [30, 9.45, -1.02, 0.62, 0.5, 0.93]]) {
    sembrar(k, new THREE.CylinderGeometry(0.86, 1, 0.2, 6), filo, n, (o, i) => { deLado(o, i * TAU / n, R, y - 0.04, cae); o.scale.set(l * 1.08, 1, w * 1.05); }).applyMatrix4(new THREE.Matrix4().makeRotationY(RUMBO));
    sembrar(k, new THREE.CylinderGeometry(0.72, 0.95, 0.26, 6), placa, n, (o, i) => { deLado(o, i * TAU / n, R, y + 0.03, cae); o.scale.set(l * 0.9, 1, w * 0.88); }).applyMatrix4(new THREE.Matrix4().makeRotationY(RUMBO));
  }
  // Cuello y cabeza: mira al frente y cada tanto se da vuelta a ver la isla.
  for (const [x, y, r] of [[9.2, -1.7, 1.55], [10.3, -1.45, 1.4], [11.3, -1.1, 1.3]]) bola(q, r, piel, x, y, 0, 0.88);
  const { cab, parpados, quijada } = cabezaTortuga(q, 12, -0.75);
  k.tortuga = todo.tortuga = { q, cab, parpados, quijada, aletas: [], piel };
  k.vivos.push(t => {
    const c = (t % 26) / 26, mira = Math.min(1, Math.max(0, (c - 0.5) * 9)) * Math.min(1, Math.max(0, (0.88 - c) * 9)), giro = mira * mira * (3 - 2 * mira);
    cab.rotation.set(0, Math.sin(t * 0.35) * 0.1 - giro * 0.75, Math.sin(t * 0.5) * 0.05 + giro * 0.12, 'YXZ'); cab.position.y = -0.75 + Math.sin(t * 0.5) * 0.12;
    const g = Math.max(0, 1 - Math.abs((t % 5.5) - 0.2) * 7); for (const [p, l] of parpados) p.rotation.x = l * (-1.15 + g * 2);
  });
  // Aletas: las de adelante reman largo, las de atrás acompañan.
  const aleta = (x, z, l, largo, ang, fase, fuerza) => {
    const a = suelto(q, x, -1.75, z * l), geo = new THREE.SphereGeometry(1, 18, 8).translate(0, 0, 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getZ(i) / 2, an = 0.55 + Math.sin(Math.min(1, u * 1.25) * Math.PI) * 0.75; p.setXYZ(i, p.getX(i) * an * largo * 0.24 - u * u * largo * 0.42, p.getY(i) * 0.36 * (1.1 - u * 0.75), u * largo * l); }
    geo.computeVertexNormals(); const w = new THREE.Mesh(geo, mat(0x5f8f6a, { side: THREE.DoubleSide })); w.castShadow = w.receiveShadow = true; a.add(w);
    for (let i = 0; i < 16; i++) { const u = 0.16 + (i % 8) * 0.1, o = bola(a, 0.2 + sr(i, 2) * 0.16, oscura, -u * u * largo * 0.42 + (i > 7 ? 0.36 : -0.3) * (1 - u * 0.5), 0.27 * (1.15 - u * 0.75), u * largo * l, 0.3); o.castShadow = false; }
    fundir(a); todo.tortuga.aletas.push([a, l, ang, fuerza, fase]);
    k.vivos.push(t => { const s = Math.sin(t * 0.75 + fase); a.rotation.set(-l * s * 0.24 * fuerza, -l * (ang + Math.cos(t * 0.75 + fase) * 0.2 * fuerza), 0, 'YXZ'); });
  };
  for (const l of [1, -1]) { aleta(5.6, 6.6, l, 8.2, -0.12, 0, 1); aleta(-6.6, 5.4, l, 4.6, 0.75, 1.6, 0.8); }
  const cola = cono(q, 0.75, 3, 7, piel, -9.6, -2.1, 0); cola.rotation.z = Math.PI / 2; cola.position.set(-10.7, -2, 0); fundir(q);
  // Musgo y arbolitos en el borde: la tortuga es viejísima.
  sembrar(k, new THREE.IcosahedronGeometry(1, 0), M(0x5f9a48), 46, (o, i) => { const a = sr(i) * TAU, u = sr(i, 2); deLado(o, a, 8.1 + u * 1.5, -0.22 - u * 0.85, 0.5); o.scale.set(0.2 + sr(i, 3) * 0.3, 0.1, 0.2 + sr(i, 4) * 0.34); });

  // El agua que cae por el borde.
  const perfil = [[7.35, 0.0], [7.62, -0.03], [8.1, -0.22], [8.75, -0.48], [9.55, -1.0], [10.1, -1.75], [10.35, -2.8], [10.5, -4.2], [10.6, -6]].map(p => new THREE.Vector2(...p));
  const cae = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: k.uT },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 v; ${COMUN} float alto(vec2 p){ return 0.0; }
      void main(){ float a = v.x * 6.28318; vec2 c = vec2(cos(a), sin(a)); float chorro = smoothstep(0.47, 0.6, n(c * 3.4 + 20.0)), u = v.y, hebra = n(vec2(v.x * 230.0, u * 7.0 - uT * 1.7)) * 0.6 + n(vec2(v.x * 90.0, u * 4.0 - uT * 1.2)) * 0.4;
        float o = chorro * smoothstep(0.3, 0.62, hebra + (1.0 - u) * 0.28) * smoothstep(1.0, 0.45, u); o = max(o, smoothstep(0.13, 0.03, u));
        gl_FragColor = vec4(mix(vec3(0.42, 0.8, 0.93), vec3(1.0), smoothstep(0.5, 0.85, hebra)), o * 0.88); }` });
  const cascada = new THREE.Mesh(new THREE.LatheGeometry(perfil, 96), cae); cascada.rotation.y = RUMBO; cascada.scale.x = 1.04; cascada.renderOrder = 3; k.g.add(cascada); k.propios.push(cae);
  // El mar chico que rodea la isla.
  const mar = new THREE.ShaderMaterial({ uniforms: { uT: k.uT }, vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 p; ${COMUN} float alto(vec2 p){ return 0.0; }
      void main(){ float r = length(p), a = f4(p * 0.7 + uT * 0.08); vec3 c = mix(vec3(0.05, 0.36, 0.58), vec3(0.2, 0.66, 0.8), a); vec2 v = celdas(p * 1.2 + a, uT * 0.6); c += vec3(0.35, 0.5, 0.5) * smoothstep(0.07, 0.0, v.y - v.x) * 0.2;
        c = mix(c, vec3(0.93, 0.99, 1.0), smoothstep(6.9, 7.45, r + n(p * 2.0 - normalize(p) * uT * 1.2) * 0.5) * 0.8); gl_FragColor = vec4(c, 1.0); }` });
  const disco = new THREE.Mesh(new THREE.CircleGeometry(7.5, 72).rotateX(-Math.PI / 2), mar); disco.scale.x = 1.04; disco.rotation.y = RUMBO; disco.position.y = -0.015; k.g.add(disco); k.propios.push(mar);

  k.g = todo.g;
  sueno(k);
  // Las estrellas pasan hacia atrás: la tortuga avanza.
  const pasa = new THREE.BufferGeometry(), N = 420, pos = new Float32Array(N * 3), pm = new THREE.PointsMaterial({ color: 0xe8f0ff, size: 0.11, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
  pasa.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const est = new THREE.Points(pasa, pm); est.frustumCulled = false; est.rotation.y = RUMBO; k.g.add(est); k.propios.push(pasa, pm);
  todo.tortuga.estelas = pm;
  k.vivos.push(t => { const v = todo.tortuga.viaje ?? t; for (let i = 0; i < N; i++) { pos[i * 3] = 32 - (sr(i) * 64 + v * (0.5 + sr(i, 2) * 0.7)) % 64; pos[i * 3 + 1] = -7.5 + sr(i, 3) * 4; pos[i * 3 + 2] = (sr(i, 4) - 0.5) * 60; } pasa.attributes.position.needsUpdate = true; });
  motas(k, 160, 0xffd8f0, 0.13, { r0: 9, r1: 26, y0: -5, y1: 9, vel: 0.25, opacidad: 0.85 });
}
function vidaLava(k) {
  // Lo que la historia prende cuando la colada cubre todo: las burbujas, la serpiente y las brasas.
  const hervor = k.lava = { burbujas: burbujas(k, 46, luz(0xff7a1e, 0.9), 0.2, 0.02) };
  const p = Array.from({ length: 24 }, (_, i) => lugar(k, i + 20, 7.4, 17, 1.7));
  sembrar(k, new THREE.ConeGeometry(0.42, 1, 5).translate(0, 0.42, 0), M(0x2b2321), 72, (o, i) => { const [x, z] = p[i % 24], j = Math.floor(i / 24), s = 0.6 + sr(i, 3) * 0.9; o.position.set(x + (j ? Math.cos(i * 2.4) * 0.38 : 0), -0.05, z + (j ? Math.sin(i * 2.4) * 0.38 : 0)); o.rotation.set((sr(i) - 0.5) * 0.4, i, (sr(i, 2) - 0.5) * 0.4); o.scale.set(s, s * (j ? 0.8 : 1.6), s); });
  // Serpiente de fuego.
  const cab = new THREE.Group(), piel = M(0x8a1f12), brasa = luz(0xffb02a, 1.3);
  bola(cab, 1.15, piel, 0, 0, 0, 0.8).scale.x = 1.35; bola(cab, 0.75, piel, 1.05, -0.12, 0, 0.65).scale.x = 1.3; for (const s of [1, -1]) { bola(cab, 0.2, brasa, 0.75, 0.55, s * 0.55); barra(cab, [-0.5, 0.6, s * 0.5], [-1.9, 1.5, s * 0.9], 0.24, 0.02, M(0xe8d8b0), 6); } for (let i = 0; i < 3; i++) cono(cab, 0.25, 0.8, 5, brasa, -0.6 + i * 0.5, 0.75, 0); fundir(cab);
  hervor.serpiente = saltador(k, { n: 20, geo: new THREE.IcosahedronGeometry(1, 1), m: mat(0xa82814, { emissive: 0xff5a10, emissiveIntensity: 0.35 }), radio: 0.3, alto: 2, largo: 4.4, dura: 5, cabeza: cab });
  hervor.brasas = motas(k, 260, 0xffa040, 0.075, { r0: 5, r1: 18, y0: 0, y1: 5, vel: 0.7 });
}
function vidaNubes(k) {
  islaFlotante(k, 0x8a7a66, 1.7);
  // Colchón de nubes alrededor, abajo de la isla.
  const base = Array.from({ length: 70 }, (_, i) => ({ a: sr(i) * TAU, r: 6.2 + sr(i, 2) * 16, s: 0.6 + sr(i, 3) * 0.9 }));
  k.nube = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xb8d8f0, emissiveIntensity: 0.35 }); k.propios.push(k.nube);
  enjambre(k, new THREE.IcosahedronGeometry(1, 2), k.nube, 350, (o, i, t) => {
    const b = base[i % 70], j = Math.floor(i / 70), a = b.a + t * 0.012, s = b.s * (j ? 0.72 - j * 0.06 : 1);
    o.position.set(Math.cos(a) * b.r + Math.cos(j * 1.9 + i) * b.s * (j ? 0.95 : 0), -1.75 + b.s * 0.15 + Math.sin(t * 0.5 + b.a * 3) * 0.06 + (j % 2) * 0.12, Math.sin(a) * b.r + Math.sin(j * 1.9 + i) * b.s * (j ? 0.95 : 0)); o.scale.set(s, s * 0.62, s);
  });
  // Islotes que flotan, con árbol y cascada.
  for (let i = 0; i < 5; i++) {
    const [x, z] = lugar(k, 40 + i * 7, 9, 13, 2.2), q = en(k.g, x, z, i * 1.3, 0.8 + sr(i) * 0.5), y = -0.4 + sr(i, 2) * 0.8;
    cil(q, 0.72, 0.66, 0.16, 8, M(0x7cc05a), 0, 0, 0); const r = cono(q, 0.66, 1.25, 8, M(0x8a7a66), 0, -1.25, 0); r.rotation.x = Math.PI;
    for (const [a, b, s] of [[-0.25, -0.2, 1], [0.2, -0.3, 0.75], [-0.05, 0.2, 0.6]]) { cil(q, 0.04 * s, 0.055 * s, 0.35 * s, 6, M(0x7a5232), a, 0.16, b); bola(q, 0.24 * s, M(i % 2 ? 0xf0a0c0 : 0x4f9f4a), a, 0.16 + 0.48 * s, b, 0.95); }
    cil(q, 0.2, 0.2, 0.02, 12, M(0x5ab8e0), 0.34, 0.155, 0.2); fundir(q);
    const agua = suelto(q, 0.62, 0.1, 0.34); const c = caja(agua, 0.07, 1.5, 0.2, claro(0xbfe8ff, 0.75, { emissive: 0x6ac0f0, emissiveIntensity: 0.3 }), 0, -1.5, 0); c.castShadow = false;
    k.vivos.push(t => { q.position.y = y + Math.sin(t * 0.6 + i * 2) * 0.14; agua.scale.set(1 + Math.sin(t * 9 + i) * 0.12, 1, 1); });
  }
  // Bandada en V.
  const ala = new THREE.BufferGeometry(); ala.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.09, 0, 0, -0.09, 0.34, 0, -0.02], 3)); ala.computeVertexNormals();
  enjambre(k, ala, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), 22, (o, i, t) => {
    const j = i >> 1, s = i % 2 ? 1 : -1, fila = Math.ceil(j / 2) * 0.42, a = -t * 0.12 - fila / 9, r = 9.5 + (j % 2 ? 1 : -1) * fila;
    o.position.set(Math.cos(a) * r, 2.3 + Math.sin(t * 0.7 + j) * 0.08, Math.sin(a) * r); o.rotation.set(0, -a + (s > 0 ? 0 : Math.PI), Math.sin(t * 7 + j) * 0.55, 'YXZ'); if (s < 0) o.rotation.z = Math.sin(t * 7 + j) * 0.55;
  });
}
function vidaHielo(k) {
  const p = Array.from({ length: 13 }, (_, i) => lugar(k, i + 60, 8, 16, 1.9)), hielo = mat(0xb8e6fa, { roughness: 0.15, emissive: 0x2a7ab0, emissiveIntensity: 0.22 });
  sembrar(k, new THREE.ConeGeometry(0.7, 1, 6).translate(0, 0.42, 0), hielo, 52, (o, i) => { const [x, z] = p[i % 13], j = Math.floor(i / 13), s = 0.7 + sr(i % 13, 3) * 0.8; o.position.set(x + (j ? Math.cos(j * 2.1 + i) * 0.55 * s : 0), -0.05, z + (j ? Math.sin(j * 2.1 + i) * 0.55 * s : 0)); o.rotation.set((sr(i) - 0.5) * 0.35, i * 1.7, (sr(i, 2) - 0.5) * 0.35); o.scale.set(s * (j ? 0.55 : 1), s * (j ? 0.9 : 2), s * (j ? 0.55 : 1)); });
  // Olas que se congelaron al romper: el perfil se enrula y termina en carámbanos.
  const ola = new THREE.Shape(); ola.moveTo(-1.5, -0.1); ola.bezierCurveTo(-0.8, 0.1, -0.55, 0.95, 0.1, 1.2); ola.bezierCurveTo(0.55, 1.36, 0.95, 1.05, 0.86, 0.66); ola.bezierCurveTo(0.72, 0.92, 0.42, 0.98, 0.24, 0.72); ola.bezierCurveTo(0.02, 0.42, 0.2, 0.12, 0.62, -0.1);
  const perfil = ola.getPoints(6), cara2 = mat(0xa8dcf2, { side: THREE.DoubleSide, roughness: 0.15, emissive: 0x2a7ab0, emissiveIntensity: 0.22 });
  const cresta = mat(0xf2fbff, { roughness: 0.3, emissive: 0x9ad4f0, emissiveIntensity: 0.25 });
  for (let i = 0; i < 7; i++) {
    const [x, z, a] = lugar(k, i + 700, 9, 14.5, 2.6), q = en(k.g, x, z, -a + Math.PI + (sr(i) - 0.5) * 0.7, 0.75 + sr(i, 2) * 0.55);
    // Una sola pieza: el perfil recorre el largo, se achica hacia las puntas y serpentea.
    const A = perfil.length, B = 16, L = 2.1 + sr(i, 3), pos = [], ind = [], corre = v => { const u = v / (B - 1) * 2 - 1; return { t: Math.pow(Math.max(0, 1 - u * u), 0.55) * (0.88 + 0.16 * Math.sin(v * 1.7 + i)) + 0.02, x: Math.sin(u * 2 + i) * 0.22 - u * u * 0.35, z: u * L }; };
    for (let v = 0; v < B; v++) { const c = corre(v); for (const p of perfil) pos.push(p.x * c.t + c.x, p.y * c.t, c.z); }
    for (let v = 0; v < B - 1; v++) for (let j = 0; j < A - 1; j++) { const a = v * A + j; ind.push(a, a + 1, a + A, a + 1, a + A + 1, a + A); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(ind); geo.computeVertexNormals(); poner(q, geo, cara2);
    for (let v = 2; v < B - 2; v++) { const c = corre(v), l = 0.14 + sr(i * 20 + v, 3) * 0.34; barra(q, [c.x + 0.85 * c.t, 0.72 * c.t, c.z], [c.x + 0.87 * c.t, (0.72 - l) * c.t, c.z], 0.05, 0.004, cresta, 5); }
    fundir(q);
  }
  sembrar(k, new THREE.OctahedronGeometry(1, 0), hielo, 80, (o, i) => { const [x, z] = lugar(k, i + 740, 7, 18, 1.2), t = 0.07 + sr(i, 3) * 0.2; o.position.set(x, 0, z); o.rotation.set((sr(i) - 0.5) * 1.1, i, (sr(i, 5) - 0.5) * 1.1); o.scale.set(t * 0.7, t * 1.9, t); });
  // Pingüinos en fila.
  const ping = (g, s) => { bola(g, 0.12 * s, M(0x1c2630), 0, 0.17 * s, 0, 1.4); bola(g, 0.1 * s, M(0xffffff), 0.045 * s, 0.155 * s, 0, 1.35); bola(g, 0.085 * s, M(0x1c2630), 0, 0.36 * s, 0); barra(g, [0.06 * s, 0.355 * s, 0], [0.15 * s, 0.34 * s, 0], 0.025 * s, 0.004 * s, M(0xf0962a), 5); for (const l of [1, -1]) { bola(g, 0.013 * s, M(0xffffff), 0.07 * s, 0.39 * s, l * 0.035 * s); barra(g, [0, 0.25 * s, l * 0.1 * s], [-0.02 * s, 0.09 * s, l * 0.17 * s], 0.03 * s, 0.012 * s, M(0x1c2630), 5); caja(g, 0.09 * s, 0.02 * s, 0.05 * s, M(0xf0962a), 0.03 * s, 0, l * 0.05 * s); } fundir(g); };
  for (let i = 0; i < 8; i++) { const q = new THREE.Group(); k.g.add(q); ping(q, i ? 0.3 : 0.37); k.vivos.push(t => { const a = t * 0.028 + 0.3 - i * 0.02, r = 7.6 + Math.sin(a * 6) * 0.15; q.position.set(Math.cos(a) * r, Math.abs(Math.sin(t * 7 + i)) * 0.014, Math.sin(a) * r); q.rotation.set(Math.sin(t * 5 + i) * 0.14, -a - Math.PI / 2, 0); }); }
  // Iglú y muñeco de nieve.
  const [ix, iz] = lugar(k, 90, 8, 9.5, 2), ig = en(k.g, ix, iz, 0.6, 1.3); bola(ig, 0.45, M(0xeaf6ff), 0, 0, 0, 0.85); for (const y of [0.12, 0.25]) { const a = poner(ig, new THREE.TorusGeometry(Math.sqrt(0.2025 - y * y * 1.38) + 0.003, 0.008, 4, 24), M(0xa8cce0), 0, y, 0); a.rotation.x = Math.PI / 2; } const tu = cil(ig, 0.17, 0.17, 0.3, 10, M(0xf4fbff), 0, -0.05, 0.42); tu.rotation.x = Math.PI / 2; tu.position.y = 0.06; bola(ig, 0.12, luz(0xffb050, 1), 0, 0.07, 0.5); fundir(ig);
  // Aurora.
  const uT = k.uT, col = [[0x3affb0, 0x6a5aff], [0x5affe0, 0xd05aff]];
  col.forEach((c, i) => {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT, a: { value: new THREE.Vector3(...hex(c[0])) }, b: { value: new THREE.Vector3(...hex(c[1])) } },
      vertexShader: 'uniform float uT; varying vec2 v; void main(){ v = uv; vec3 p = position; p.z += sin(p.x * 0.35 + uT * 0.4) * 1.6 + sin(p.x * 0.8 - uT * 0.3) * 0.6; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'uniform float uT; uniform vec3 a, b; varying vec2 v; void main(){ float r = 0.6 + 0.4 * sin(v.x * 70.0 + sin(v.x * 23.0 + uT) * 3.0); float o = pow(1.0 - v.y, 1.6) * smoothstep(0.0, 0.12, v.y) * smoothstep(0.0, 0.2, v.x) * smoothstep(1.0, 0.8, v.x); gl_FragColor = vec4(mix(a, b, v.y), o * r * 0.55); }' });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(34, 6, 60, 1), m); q.position.set(i * 4 - 2, 3.2, -13 - i * 4); q.rotation.y = i * 0.2 - 0.1; k.g.add(q); k.propios.push(q.geometry, m);
  });
  motas(k, 380, 0xffffff, 0.075, { r0: 0, r1: 17, y0: 0, y1: 7, vel: -0.55, brillo: false, opacidad: 0.9 });
}
function vidaPantano(k) {
  burbujas(k, 60, mat(0x9ad82a, { transparent: true, opacity: 0.85, roughness: 0.15, emissive: 0x5a9a10, emissiveIntensity: 0.5 }), 0.21, 0.01);
  // Árboles muertos con lianas.
  for (let i = 0; i < 9; i++) {
    const [x, z] = lugar(k, i + 130, 7.8, 14, 1.8), q = en(k.g, x, z, i, 0.9 + sr(i) * 0.6), c = M(0x3c3224); talud(q, 0.4, 0.4, 0.16, 0.16, 0.5, c); barra(q, [0, 0.4, 0], [0.1, 1.5, 0.05], 0.09, 0.05, c, 6);
    for (let j = 0; j < 5; j++) { const a = j * 1.3 + i, y = 0.8 + j * 0.16, X = 0.05 + Math.cos(a) * 0.62, Z = Math.sin(a) * 0.62; barra(q, [0.05, y, 0], [X, y + 0.3, Z], 0.045, 0.012, c, 5); barra(q, [X * 0.8, y + 0.23, Z * 0.8], [X * 0.8, y - 0.25, Z * 0.8], 0.012, 0.006, M(0x5f7a2c), 4); } for (let j = 0; j < 4; j++) barra(q, [0, 0.12, 0], [Math.cos(j * 1.6) * 0.42, -0.06, Math.sin(j * 1.6) * 0.42], 0.07, 0.03, c, 5); fundir(q);
  }
  // Hongos que brillan y nenúfares.
  const h = Array.from({ length: 16 }, (_, i) => lugar(k, i + 170, 7, 14, 1.4));
  for (let i = 0; i < 16; i++) { const q = en(k.g, h[i][0], h[i][1], i); for (let j = 0; j < 3; j++) { const s = 0.6 + sr(i * 3 + j) * 0.8, X = Math.cos(j * 2.1) * 0.17, Z = Math.sin(j * 2.1) * 0.17; cil(q, 0.03 * s, 0.045 * s, 0.26 * s, 6, M(0xd8d0a8), X, -0.02, Z); bola(q, 0.13 * s, luz([0x5affc0, 0xc06aff, 0xffd04a][i % 3], 0.75), X, 0.24 * s, Z, 0.55); } fundir(q); }
  sembrar(k, new THREE.CylinderGeometry(1, 1, 0.05, 12, 1, false, 0.3, 5.7), M(0x5d9a34), 48, (o, i) => { const [x, z] = lugar(k, i + 210, 6.6, 15, 1.2); o.position.set(x, 0.035, z); o.rotation.y = i * 1.9; const s = 0.13 + sr(i, 3) * 0.2; o.scale.set(s, 1, s); }, false);
  // Ojos que siguen a quien mira, y se hunden.
  for (let i = 0; i < 4; i++) {
    const [x, z, a] = lugar(k, i + 260, 7.6, 11, 1.7), q = en(k.g, x, z, 0, 1.25), piel = M(0x46682a); bola(q, 0.42, piel, -0.32, -0.12, 0, 0.55).scale.x = 1.7; bola(q, 0.24, piel, 0.32, -0.08, 0, 0.45).scale.x = 1.7; for (const s of [1, -1]) { bola(q, 0.11, piel, 0, 0.14, s * 0.18); bola(q, 0.075, luz(0xffe04a, 0.9), 0.055, 0.16, s * 0.18); caja(q, 0.02, 0.09, 0.022, M(0x101408), 0.125, 0.115, s * 0.18); bola(q, 0.03, piel, 0.6, 0.02, s * 0.07); } for (let j = 0; j < 5; j++) cono(q, 0.05, 0.12, 4, M(0x34501e), -0.25 - j * 0.16, 0.08 - j * 0.02, 0); fundir(q);
    k.vivos.push(t => { const u = t * 0.09 + i * 0.37, d = Math.sin(u * 2) * 0.09; q.position.set(Math.cos(a + d) * Math.hypot(x, z), -0.42 + 0.44 * Math.min(1, Math.max(0, Math.sin(u * 4 + i) * 2 + 1)), Math.sin(a + d) * Math.hypot(x, z)); q.rotation.y = -(a + d) + (Math.cos(u * 2) > 0 ? -Math.PI / 2 : Math.PI / 2); });
  }
  enjambre(k, new THREE.IcosahedronGeometry(1, 2), claro(0xa8d060, 0.13, { flatShading: false }), 34, (o, i, t) => { const a = sr(i) * TAU + t * 0.02, r = 7 + sr(i, 2) * 11; o.position.set(Math.cos(a) * r, 0.35 + Math.sin(t * 0.4 + i) * 0.1, Math.sin(a) * r); o.scale.set(1.3 + sr(i, 3), 0.32, 1 + sr(i, 4)); });
  motas(k, 130, 0xd8ff6a, 0.085, { r0: 5.5, r1: 15, y0: 0.2, y1: 1.8, vel: 0.08, giro: 0.01 });
}
function vidaAbismo(k) {
  // La burbuja: casi invisible de frente y con brillo de jabón en los bordes, así el mapa se lee igual.
  const piel = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: k.uT },
    vertexShader: 'uniform float uT; varying vec3 vN, vV, vP; void main(){ vec3 d = normalize(position); float o = sin(d.x * 5.0 + uT * 1.1) * sin(d.y * 6.0 - uT * 0.8) * sin(d.z * 5.0 + uT * 0.9); vec3 q = position + d * o * 0.13; vec4 w = modelMatrix * vec4(q, 1.0); vP = d; vN = d; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; varying vec3 vN, vV, vP; void main(){ vec3 V = normalize(vV); float b = pow(1.0 - abs(dot(normalize(vN), V)), 2.6), f = b * 7.0 + vP.y * 4.0 + sin(vP.x * 4.0 + uT * 0.5) + uT * 0.25;
      vec3 jabon = 0.6 + 0.4 * cos(f + vec3(0.0, 2.1, 4.2)); vec3 c = mix(vec3(0.62, 0.92, 1.0), jabon, 0.42);
      float brillo = smoothstep(0.955, 0.985, dot(vP, normalize(vec3(-0.5, 0.62, 0.45)))) * 0.5 + smoothstep(0.991, 0.996, dot(vP, normalize(vec3(-0.27, 0.72, 0.5)))) * 0.6;
      gl_FragColor = vec4(mix(c, vec3(1.0), brillo), clamp(0.035 + b * 0.8 + brillo * 0.5, 0.0, 0.9)); }` });
  const pompa = new THREE.Mesh(new THREE.SphereGeometry(7.8, 64, 40), piel); pompa.renderOrder = 5; k.g.add(pompa); k.pompa = pompa; k.propios.push(piel);
  // Burbujitas pegadas a la pared, que suben resbalando.
  enjambre(k, new THREE.IcosahedronGeometry(1, 1), claro(0xd8f8ff, 0.55, { emissive: 0x8ad8f0, emissiveIntensity: 0.5, flatShading: false }), 90, (o, i, t) => {
    const u = (sr(i, 2.4) + t * (0.03 + sr(i, 3) * 0.04)) % 1, h = -0.15 + u * 0.95, a = sr(i) * TAU + Math.sin(t * 0.4 + i) * 0.05, c = Math.sqrt(Math.max(0, 1 - h * h)) * 7.93;
    o.position.set(Math.cos(a) * c, h * 7.93, Math.sin(a) * c); o.scale.setScalar((0.03 + sr(i, 5) * 0.09) * Math.min(1, u * 8, (1 - u) * 8) + 0.0001);
  });
  // Corales y algas sobre el fondo.
  const cols = [0xff6a7a, 0xffa04a, 0xc06aff, 0xff8ad0, 0x5ad0c0], Y = -1.2;
  for (let i = 0; i < 34; i++) {
    const [x, z] = lugar(k, i + 330, 8.6, 16.5, 1.1), q = en(k.g, x, z, i, 0.8 + sr(i) * 0.8, Y), c = M(cols[i % 5]);
    if (i % 3 === 0) for (let j = 0; j < 7; j++) { const a = j * 0.9, r = 0.16 + (j % 3) * 0.13; barra(q, [0, 0, 0], [Math.cos(a) * r, 0.42 + (j % 2) * 0.24, Math.sin(a) * r], 0.055, 0.035, c, 6); bola(q, 0.05, c, Math.cos(a) * r, 0.42 + (j % 2) * 0.24, Math.sin(a) * r); }
    else if (i % 3 === 1) { bola(q, 0.32, c, 0, 0.12, 0, 0.8); for (let j = 0; j < 9; j++) bola(q, 0.05, M(0xfff0d8), Math.cos(j * 2.4) * (0.1 + j * 0.02), 0.34 - j * 0.013, Math.sin(j * 2.4) * (0.1 + j * 0.02)); }
    else for (let j = 0; j < 4; j++) { const s = 1 - j * 0.18; const t = cil(q, 0.1 * s, 0.07 * s, 0.6 * s, 8, c, Math.cos(j * 1.7) * 0.15, 0, Math.sin(j * 1.7) * 0.15); t.rotation.x = Math.sin(j) * 0.15; cil(q, 0.07 * s, 0.07 * s, 0.02, 8, M(0x3a1a3a), Math.cos(j * 1.7) * 0.15, 0.59 * s, Math.sin(j * 1.7) * 0.15); }
    fundir(q);
  }
  // Más allá, el fondo sigue poblado: corales grandes, rocas, arcos, almejas, estrellas y chimeneas. Todo va en una sola pieza.
  const campo = suelto(k.g), planta = (i, r0, r1, aire, s) => { const [x, z] = lugar(k, i, r0, r1, aire), q = en(campo, x, z, i * 1.7, s, Y); q.userData.suelto = false; return q; }, roca = [M(0x3f5666), M(0x4c6472), M(0x34495a)], limo = M(0x3f7a5a);
  for (let i = 0; i < 74; i++) { const q = planta(i + 720, 9, 40, 1.2, 0.7 + sr(i, 61) * 1.7); for (let j = 0; j < 3; j++) { const r = 0.55 - j * 0.13, a = i + j * 2.2; const b = poner(q, new THREE.DodecahedronGeometry(r, 0), roca[(i + j) % 3], Math.cos(a) * j * 0.42, r * 0.35, Math.sin(a) * j * 0.42); b.rotation.set(i, j, i * 0.7); b.scale.y = 0.75; } if (i % 2) bola(q, 0.3, limo, 0.05, 0.42, 0, 0.35); }
  for (let i = 0; i < 96; i++) { const q = planta(i + 820, i < 26 ? 8.6 : 15, i < 26 ? 16 : 40, 1.1, (i < 26 ? 0.8 : 1.4) + sr(i, 62) * (i < 26 ? 0.8 : 2)), c = M(cols[(i * 3) % 5]);
    if (i % 4 === 0) for (let j = 0; j < 8; j++) { const a = -1.2 + j * 0.34, h = 0.75 + Math.sin(j * 1.9) * 0.14; barra(q, [0, 0, 0], [Math.sin(a) * h * 0.6, h * 0.62, 0], 0.05, 0.035, c, 5); barra(q, [Math.sin(a) * h * 0.6, h * 0.62, 0], [Math.sin(a) * h, h * 1.1, 0.03], 0.035, 0.015, c, 4); }
    else if (i % 4 === 1) for (let j = 0; j < 6; j++) { const h = 0.5 + (j % 3) * 0.28, a = j * 1.05; const t = cil(q, 0.13, 0.08, h, 9, c, Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2); t.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18); }
    else if (i % 4 === 2) { for (let j = 0; j < 3; j++) { const m = cil(q, 0.52 - j * 0.13, 0.3 - j * 0.07, 0.09, 12, c, (j - 1) * 0.12, 0.22 + j * 0.24, (j % 2) * 0.12); m.rotation.z = (j - 1) * 0.12; } cil(q, 0.07, 0.12, 0.72, 7, c, 0, 0, 0); }
    else { bola(q, 0.42, c, 0, 0.16, 0, 0.72); for (let j = 0; j < 12; j++) barra(q, [Math.cos(j * 2.4) * 0.2, 0.34, Math.sin(j * 2.4) * 0.2], [Math.cos(j * 2.4) * 0.42, 0.66 + (j % 3) * 0.07, Math.sin(j * 2.4) * 0.42], 0.05, 0.03, M(0xffd8c0), 5); } }
  for (let i = 0; i < 6; i++) { const q = planta(i + 930, 17, 34, 2, 1.6 + sr(i, 63) * 1.2); for (let j = 0; j < 9; j++) { const a = j / 8 * Math.PI, b = poner(q, new THREE.DodecahedronGeometry(0.52 - Math.sin(a) * 0.12, 0), roca[j % 3], Math.cos(a) * 1.35, Math.sin(a) * 1.75, sr(i * 9 + j) * 0.2); b.rotation.set(j, i, j * 2); if (j > 2 && j < 6) for (let l = 0; l < 2; l++) barra(q, [Math.cos(a) * 1.35 + l * 0.2, Math.sin(a) * 1.75 - 0.2, 0.1], [Math.cos(a) * 1.3 + l * 0.2, Math.sin(a) * 1.75 - 0.95 - l * 0.2, 0.16], 0.05, 0.01, limo, 4); } }
  for (let i = 0; i < 46; i++) { const q = planta(i + 950, 8.4, 24, 0.9, 0.7 + sr(i, 64) * 0.8), c = M([0xffa04a, 0xff6a7a, 0xf4e2c0][i % 3]); if (i % 3 < 2) for (let j = 0; j < 5; j++) barra(q, [0, 0.05, 0], [Math.cos(j * TAU / 5) * 0.32, 0.03, Math.sin(j * TAU / 5) * 0.32], 0.09, 0.03, c, 5); else torno(q, [[0.001, 0], [0.16, 0.05], [0.13, 0.14], [0.09, 0.2], [0.05, 0.28], [0.001, 0.36]], c, 0, 0, 0, 8).rotation.z = 1.2; }
  for (let i = 0; i < 6; i++) { const q = planta(i + 1000, 9, 22, 1.4, 1.1 + sr(i, 65) * 0.9), c = M(0x9a7ac0); for (const l of [0, 1]) { const v = poner(q, new THREE.SphereGeometry(0.5, 14, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.55, 0.8), c, 0, l ? 0.12 : 0.24, l ? 0 : -0.1); v.rotation.x = l ? Math.PI : -0.65; } bola(q, 0.13, luz(0xf4f0ff, 0.6), 0, 0.2, 0.12); }
  const humo = []; for (let i = 0; i < 5; i++) { const q = planta(i + 1010, 15, 30, 1.6, 1.5 + sr(i, 66)); for (let j = 0; j < 3; j++) { const h = 1.5 - j * 0.42, a = j * 2.1; cil(q, 0.14, 0.34, h, 8, roca[2], Math.cos(a) * j * 0.3, 0, Math.sin(a) * j * 0.3); cil(q, 0.11, 0.11, 0.05, 8, luz(0xff8a3a, 1.2), Math.cos(a) * j * 0.3, h, Math.sin(a) * j * 0.3); } humo.push([q.position.x, q.position.z, 1.5 * q.scale.x]); } fundir(campo); campo.traverse(o => { if (o.isMesh) o.castShadow = false; });
  enjambre(k, new THREE.IcosahedronGeometry(1, 1), claro(0xbfeaf4, 0.4, { flatShading: false }), 60, (o, i, t) => { const [x, z, h] = humo[i % 5], u = (sr(i) + t * 0.12) % 1; o.position.set(x + Math.sin(t + i) * 0.25 * u, Y + h + u * 5, z + Math.cos(t * 0.8 + i) * 0.25 * u); o.scale.setScalar((0.05 + sr(i, 3) * 0.09) * Math.min(1, u * 6, (1 - u) * 4) + 0.0001); });
  // Bosques de algas altas que se mecen.
  const bosque = Array.from({ length: 44 }, (_, i) => { const [x, z] = lugar(k, Math.floor(i / 5) + 1030, 16, 34, 1.4); return [x + (sr(i, 67) - 0.5) * 3.4, z + (sr(i, 68) - 0.5) * 3.4, 0.24 + sr(i, 69) * 0.14]; });
  enjambre(k, new THREE.SphereGeometry(1, 6, 4), M(0x2a8052), 44 * 15, (o, i, t) => { const [x, z, p] = bosque[i % 44], j = Math.floor(i / 44), v = Math.sin(t * 0.8 + j * 0.35 + i % 44) * 0.05 * j; o.position.set(x + v, Y + 0.1 + j * p, z + v * 0.6); o.rotation.set(0, i % 44 + j * 1.2, Math.sin(j * 2) * 0.5); o.scale.set(0.2, p * 0.8, 0.05); });
  const alga = Array.from({ length: 26 }, (_, i) => lugar(k, i + 380, 8.5, 15, 1.1));
  enjambre(k, new THREE.SphereGeometry(1, 6, 4), M(0x2f9a5a), 260, (o, i, t) => { const [x, z] = alga[i % 26], j = Math.floor(i / 26), v = Math.sin(t * 1.1 + j * 0.5 + i % 26) * 0.045 * j; o.position.set(x + v, Y + 0.1 + j * 0.17, z + v * 0.6); o.rotation.set(0, i + j * 1.2, Math.sin(j * 2) * 0.4); o.scale.set(0.09, 0.13, 0.025); });
  // Medusas.
  for (let i = 0; i < 9; i++) {
    const [x, z] = lugar(k, i + 430, 9, 14, 1.6), q = suelto(k.g, x, 0, z), c = [0xff9ae0, 0x8ac8ff, 0xc8a0ff][i % 3], m = mat(c, { transparent: true, opacity: 0.72, emissive: c, emissiveIntensity: 0.55, side: THREE.DoubleSide }), s = 0.26 + sr(i) * 0.18;
    const copa = suelto(q); poner(copa, new THREE.SphereGeometry(s, 14, 7, 0, TAU, 0, Math.PI * 0.55), m).castShadow = false; bola(copa, s * 0.45, luz(c, 1), 0, s * 0.25, 0, 0.6);
    const hilos = Array.from({ length: 6 }, (_, j) => { const h = suelto(q, Math.cos(j * TAU / 6) * s * 0.62, 0, Math.sin(j * TAU / 6) * s * 0.62); cil(h, 0.016, 0.005, s * 3, 4, m, 0, -s * 3, 0).castShadow = false; return h; });
    k.vivos.push(t => { const p = Math.sin(t * 1.9 + i * 1.7); q.position.y = 0.15 + Math.sin(t * 0.35 + i) * 0.55 + p * 0.05; copa.scale.set(1 - p * 0.13, 1 + p * 0.16, 1 - p * 0.13); hilos.forEach((h, j) => { h.rotation.set(Math.sin(t * 1.4 + j + i) * 0.22, 0, Math.cos(t * 1.2 + j) * 0.22); }); });
  }
  // Cardúmenes.
  const pez = new THREE.ConeGeometry(0.4, 1, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.45);
  [0xffc83a, 0xff7a3a, 0x7ae0ff].forEach((c, f) => enjambre(k, pez.clone(), M(c), 26, (o, i, t) => {
    const a = (f % 2 ? -1 : 1) * t * (0.1 + f * 0.02) + f * 2.1 + (sr(i) - 0.5) * 0.35, r = 9.4 + f * 1.4 + (sr(i, 2) - 0.5) * 1.3; o.position.set(Math.cos(a) * r, 0.1 + f * 0.3 + (sr(i, 3) - 0.5) * 0.7 + Math.sin(t * 2 + i) * 0.04, Math.sin(a) * r); o.rotation.y = -a + (f % 2 ? 1 : -1) * Math.PI / 2 + Math.sin(t * 9 + i) * 0.18; o.scale.setScalar(0.17);
  }));
  // Manta raya que pasa planeando.
  const manta = suelto(k.g), lomo = M(0x2c4668), forma = s => new THREE.Shape([[0.55, 0], [0.3, 0.2 * s], [-0.05, 1.15 * s], [-0.3, 0.35 * s], [-0.45, 0]].map(p => new THREE.Vector2(...p)));
  bola(manta, 0.34, lomo, 0.05, 0, 0, 0.4).scale.x = 1.5; const alas = [1, -1].map(s => { const w = suelto(manta); const e = poner(w, new THREE.ExtrudeGeometry(forma(1), { depth: 0.05, bevelEnabled: false }).rotateX(Math.PI / 2), lomo); if (s < 0) w.scale.z = -1; e.material = mat(0x2c4668, { side: THREE.DoubleSide }); return w; }); barra(manta, [-0.4, 0, 0], [-1.7, 0.05, 0], 0.035, 0.006, lomo, 5); for (const s of [1, -1]) { bola(manta, 0.035, M(0xf4faff), 0.42, 0.06, s * 0.2); barra(manta, [0.45, 0, s * 0.14], [0.72, -0.03, s * 0.17], 0.045, 0.02, lomo, 5); }
  k.vivos.push(t => { const a = t * 0.11 + 2; manta.position.set(Math.cos(a) * 11, 1.35 + Math.sin(t * 0.5) * 0.2, Math.sin(a) * 11); manta.rotation.set(0.18, -a - Math.PI / 2, 0, 'YXZ'); alas.forEach((w, i) => { w.rotation.x = Math.sin(t * 1.9) * 0.38 * (i ? -1 : 1); }); });
  motas(k, 260, 0xcff4ff, 0.08, { r0: 8.6, r1: 17, y0: -1.2, y1: 6, vel: 0.5, opacidad: 0.7 });
}
function vidaDunas(k) {
  // Costillares, ruinas y cactus.
  for (let i = 0; i < 4; i++) { const [x, z] = lugar(k, i + 480, 8.2, 13, 2), q = en(k.g, x, z, i * 1.8, 1.1), h = M(0xf0e4c8); for (let j = 0; j < 6; j++) { const s = 1 - Math.abs(j - 2.2) * 0.14; for (const l of [1, -1]) { barra(q, [j * 0.3 - 0.8, -0.1, l * 0.5 * s], [j * 0.3 - 0.8, 0.5 * s, l * 0.42 * s], 0.045, 0.04, h, 5); barra(q, [j * 0.3 - 0.8, 0.5 * s, l * 0.42 * s], [j * 0.3 - 0.8, 0.78 * s, l * 0.1], 0.04, 0.018, h, 5); } } bola(q, 0.3, h, 1.15, 0.12, 0, 0.8).scale.x = 1.35; for (const l of [1, -1]) bola(q, 0.07, M(0x2a1f16), 1.35, 0.2, l * 0.16); fundir(q); }
  for (let i = 0; i < 4; i++) { const [x, z] = lugar(k, i + 520, 8, 13, 1.9), q = en(k.g, x, z, i), p = M(0xd8b078); for (let j = 0; j < 4; j++) { const al = [1.3, 0.8, 1.05, 0.4][j]; const c = cil(q, 0.13, 0.16, al, 8, p, (j - 1.5) * 0.5, -0.12, Math.sin(j) * 0.1); c.rotation.z = j === 1 ? 0.2 : 0; if (j !== 3) caja(q, 0.36, 0.1, 0.36, p, (j - 1.5) * 0.5 - (j === 1 ? 0.14 : 0), al - 0.13, Math.sin(j) * 0.1); } fundir(q); }
  for (let i = 0; i < 14; i++) { const [x, z] = lugar(k, i + 560, 7, 14, 1.2), q = en(k.g, x, z, i, 0.7 + sr(i) * 0.5), v = M(0x5a8a42); cil(q, 0.08, 0.1, 0.8, 7, v, 0, -0.1, 0); bola(q, 0.08, v, 0, 0.7, 0); for (const l of [1, -1]) { barra(q, [0, 0.3, 0], [l * 0.24, 0.36, 0], 0.055, 0.055, v, 6); barra(q, [l * 0.24, 0.34, 0], [l * 0.24, 0.62, 0], 0.055, 0.045, v, 6); } bola(q, 0.045, M(0xff6a9a), 0, 0.79, 0); fundir(q); }
  motas(k, 300, 0xf4dca8, 0.07, { r0: 4, r1: 18, y0: 0, y1: 2.4, vel: 0.12, giro: 0.05, brillo: false, opacidad: 0.6 });
}
function vidaNeon(k) {
  // Prismas y pirámides de alambre, cubos que laten y un sol a rayas en el fondo.
  const cols = [0xff3ad0, 0x3af0ff, 0xffd23a, 0x8a5aff];
  for (let i = 0; i < 20; i++) {
    const [x, z] = lugar(k, i + 600, 8, 16, 1.7), c = cols[i % 4], al = 0.8 + sr(i) * 2, geo = i % 3 ? new THREE.BoxGeometry(0.7, al, 0.7) : new THREE.ConeGeometry(0.75, al, 4), q = new THREE.Group();
    const cu = new THREE.Mesh(geo, M(0x120e22)), li = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: c })); cu.castShadow = true; q.add(cu, li); q.position.set(x, al / 2, z); q.rotation.y = i; k.g.add(q); k.propios.push(geo, li.geometry, li.material);
  }
  enjambre(k, new THREE.BoxGeometry(1, 1, 1), luz(0x3af0ff, 1.2), 40, (o, i, t) => { const [x, z] = k.cubos[i]; o.position.set(x, 0.35 + Math.abs(Math.sin(t * 1.3 + i)) * 0.7, z); o.rotation.set(t + i, t * 0.7, 0); o.scale.setScalar(0.13); });
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; void main(){ vec2 p = v * 2.0 - 1.0; if (length(p) > 1.0) discard; if (v.y < 0.55 && fract(v.y * 14.0) < 0.55 - v.y * 0.8) discard; gl_FragColor = vec4(mix(vec3(1.0, 0.2, 0.65), vec3(1.0, 0.85, 0.3), v.y), 1.0); }' });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), m); s.position.set(0, 3, -24); k.g.add(s); k.propios.push(s.geometry, m);
  motas(k, 200, 0x7af0ff, 0.06, { r0: 5, r1: 18, y0: 0, y1: 5, vel: 0.35 });
}

// ---------- Los mares

export const MARES = [
  { id: 'flor', nombre: 'La gran flor', nota: 'La isla está en el corazón de una flor gigante, sobre un lago de miel rodeado de estambres. Los pétalos se abren alrededor con gotas de rocío y una vaquita de San Antonio pasea. Al lado crece un árbol viejo y florecido, con un panal a medio hacer colgado de una rama: cuando llegan las abejas y su reina, el campo de abajo se llena de flores y mariposas. En los puertos, abejas de carga.',
    cielo: 0xa9dcf0, niebla: [44, 80], nivel: -7.5, sol: [0xfff2d0, 2.7], hemi: [0xe8f6ff, 0x9ac06a, 1.4], costa: 0xf6dfa0, nave: naveAbeja, estela: null, vista: [0.2, 0.68, 0.72, 29, [0.12, 0.7]], vida: vidaFlor,
    pinta: `float a = f4(p * 0.16), b = f4(p * 1.1 + 5.0); vec3 c = mix(vec3(0.25, 0.5, 0.17), vec3(0.52, 0.74, 0.28), smoothstep(0.25, 0.75, a)); c *= 0.82 + b * 0.36; c += vec3(0.07, 0.1, 0.02) * smoothstep(0.6, 1.0, sin(p.x * 9.0 + f4(p * 2.0) * 9.0));
      // Flores chiquitas pintadas, en manchones de color.
      for (int i = 0; i < 2; i++) { float s = i == 0 ? 0.85 : 1.6; vec2 q = p * s + float(i) * 9.3, g = floor(q); float e = h(g + 3.0); vec2 d = fract(q) - 0.5 - 0.36 * (vec2(h(g + 11.0), h(g + 23.0)) - 0.5); float l = length(d), an = atan(d.y, d.x) + e * 6.0;
        float f = 0.21 + 0.075 * cos(an * 5.0), z = f4(g * 0.09 + 4.0); vec3 t = z < 0.4 ? vec3(1.0, 0.82, 0.25) : z < 0.52 ? vec3(0.98, 0.95, 1.0) : z < 0.62 ? vec3(0.95, 0.42, 0.5) : vec3(0.66, 0.5, 0.96);
        float hay = step(0.34, e) * smoothstep(0.0, 0.05, uEtapa * 1.1 - fract((atan(p.y, p.x) - uViaje) / 6.2831853)); float si = hay * smoothstep(0.0, 0.04, f - l); c = mix(c, t * (0.78 + l * 1.1), si); c = mix(c, vec3(0.98, 0.66, 0.15), hay * smoothstep(0.08, 0.05, l)); } return c;` },
  { id: 'mesa', nombre: 'La mesa', nota: 'El juego como es de verdad: el tablero desplegado sobre una mesa de madera, en una habitación con chimenea, biblioteca y luna en la ventana. Alrededor están la caja, los mazos, los dados, las piezas y un gato dormido al lado de una taza de café que humea. En los puertos, barquitos de madera.',
    cielo: 0x2a1c16, niebla: [80, 150], nivel: -16, sol: [0xffe2b4, 2.5], hemi: [0xffe8c8, 0x9a6a48, 1.25], costa: 0xd9c08c, nave: naveJuguete, estela: null, vista: [0.24, 0.6, 0.76, 30, [0.16, 0.76]], vida: vidaMesa,
    pinta: `vec2 q = vec2(p.x / 3.2, p.y / 15.0); float f = floor(q.x); q.y += h(vec2(f, 3.0)); float e = h(vec2(f, floor(q.y))); vec3 c = mix(vec3(0.3, 0.17, 0.09), vec3(0.44, 0.26, 0.14), e); c *= 0.86 + 0.28 * f4(vec2(p.x * 2.4 + e * 20.0, p.y * 0.18)); vec2 j = abs(fract(q) - 0.5); c *= 1.0 - 0.5 * max(smoothstep(0.485, 0.5, j.x), smoothstep(0.497, 0.5, j.y));
      // Alfombra tejida debajo de la mesa.
      vec2 m = abs(p) / vec2(33.0, 25.0); float o = max(m.x, m.y); if (o < 1.0) { vec3 t = vec3(0.56, 0.16, 0.14); vec2 r2 = abs(fract(p * 0.22) - 0.5); float ro = r2.x + r2.y; t = mix(t, vec3(0.86, 0.66, 0.34), smoothstep(0.05, 0.02, abs(ro - 0.36))); t = mix(t, vec3(0.13, 0.24, 0.32), smoothstep(0.19, 0.17, ro)); t = mix(t, vec3(0.13, 0.24, 0.32), step(0.84, o)); t = mix(t, vec3(0.9, 0.74, 0.44), step(0.93, o) + step(0.82, o) * step(o, 0.85)); c = t * (0.88 + 0.12 * sin(p.x * 14.0) * sin(p.y * 14.0)); }
      // Penumbra de la mesa y luz de la chimenea.
      c *= 1.0 - 0.5 * smoothstep(1.25, 0.8, max(abs(p.x) / 21.0, abs(p.y) / 14.0)); c += vec3(0.55, 0.24, 0.06) * exp(-length(p - vec2(3.0, -31.0)) * 0.13) * (0.85 + 0.15 * sin(uT * 7.0) * sin(uT * 4.3)); return c;` },
  { id: 'espacio', nombre: 'Agujero negro', nota: 'Al principio solo hay un remolino de fuego girando en el vacío. Gira cada vez más rápido, de su centro sube un tornado que deja un agujero negro, y alrededor empiezan a orbitar pedazos de otras islas. Al final se traga todo, hasta la luz, y la isla queda sola en la oscuridad. En los puertos, cápsulas con aros que giran.',
    cielo: 0x0a0706, niebla: [34, 70], nivel: -2.6, sol: [0xffdcb0, 2.4], hemi: [0xffe0c0, 0x7a4a2e, 1.35], costa: 0x5a4a42, nave: naveGiroscopio, estela: null, vida: vidaAgujero,
    // uEtapa: cuánto remolino queda. uBulto: radio de la onda, hasta dónde queda luz, furia del remolino y cuánto alumbra el agujero.
    alto: `vec2 q = p - vec2(0.0, -16.0); float d = length(q); return -2.4 * uEtapa * exp(-d * d / 20.0) + uAlza * 0.8 * exp(-pow((d - uBulto.x) * 0.5, 2.0)) * smoothstep(6.0, 9.0, length(p));`,
    pinta: `vec2 q = p - vec2(0.0, -16.0); float d = length(q); vec3 c = vec3(0.02, 0.014, 0.015);
      if (uEtapa > 0.0) { vec2 w = rota(q, uViaje * 0.1 + 3.2 * log(d + 0.3)); float f = f4(w * 0.42), l = f4(w * 1.25 + 3.0), cerca = exp(-d * 0.085);
        vec3 fuego = mix(vec3(0.36, 0.1, 0.03), vec3(1.0, 0.6, 0.22), smoothstep(17.0, 6.0, d)); vec3 z = fuego * (pow(f, 2.3) * (0.3 + 2.5 * cerca) + pow(l, 4.0) * (0.35 + 2.6 * cerca)) * uBulto.z;
        z = 1.0 - exp(-z * vec3(1.45, 1.05, 0.75)); c += z * uEtapa * smoothstep(0.8, 4.4, d); }
      // Sin remolino queda el espacio quieto: estrellas, algo de polvo y el resplandor del agujero.
      if (uEtapa < 1.0) { vec2 g = floor(p * 1.7); float e = h(g); vec3 z = step(0.95, e) * smoothstep(0.17, 0.0, length(p * 1.7 - g - 0.5 - 0.3 * vec2(h(g + 5.0) - 0.5, h(g + 9.0) - 0.5))) * vec3(1.0, 0.9, 0.76) * (0.6 + 0.4 * sin(uT * 1.6 + e * 900.0));
        z += pow(f4(p * 0.1 + 4.0), 3.0) * vec3(0.3, 0.13, 0.07) + vec3(1.0, 0.45, 0.14) * uBulto.w * (0.42 * exp(-d * d / 34.0) + 0.1 * exp(-d * 0.12)); c += z * (1.0 - uEtapa); }
      if (uBulto.y > 0.0) c *= 1.0 - smoothstep(uBulto.y - 7.0, uBulto.y, d);
      // Las ondas y el destello final se ven aunque ya no quede luz.
      float o = exp(-pow((d - uBulto.x) * 0.8, 2.0)) + 0.4 * exp(-pow((d - uBulto.x + 3.2) * 1.1, 2.0)); c += uAlza * o * vec3(1.0, 0.78, 0.5) * 0.7 + max(0.0, uBulto.w - 1.0) * exp(-d * 0.085) * vec3(1.0, 0.74, 0.44);
      return c;` },
  { id: 'galaxia', fases: FASES_PLANETA, nombre: 'Espacio abierto', nota: 'La isla flota entre nebulosas y estrellas, sin agujero negro: planetas, una luna, asteroides a la deriva y cometas que cruzan. En los puertos, naves y platillos.',
    cielo: 0x070614, niebla: [34, 70], nivel: -5, sol: [0xfff0e0, 2.4], hemi: [0xb8b4ff, 0x4a3a7a, 1.35], costa: 0x8a84a0, nave: naveEspacial, estela: null, vida: vidaGalaxia,
    pinta: `vec2 w = p + vec2(f4(p * 0.12 + uT * 0.006), f4(p * 0.12 + 7.0 - uT * 0.005)) * 7.0;
      float a = f4(w * 0.085 + 4.0), b = f4(w * 0.11 - 9.0), d = f4(w * 0.3 + 2.0);
      vec3 c = vec3(0.018, 0.017, 0.05) + pow(a, 3.4) * vec3(0.62, 0.15, 0.7) + pow(b, 3.4) * vec3(0.08, 0.42, 0.9) + pow(a * b * 1.7, 4.0) * vec3(0.8, 0.45, 0.42);
      c *= 0.5 + 0.9 * d;
      for (int i = 0; i < 2; i++) { float z = i == 0 ? 2.4 : 1.1; vec2 q = p * z + float(i) * 31.0, g = floor(q); float e = h(g); vec2 o = 0.5 + 0.3 * vec2(h(g + 5.0) - 0.5, h(g + 9.0) - 0.5);
        c += step(i == 0 ? 0.95 : 0.975, e) * smoothstep(i == 0 ? 0.2 : 0.13, 0.0, length(q - g - o)) * (0.65 + 0.35 * sin(uT * 1.6 + e * 900.0)) * mix(vec3(1.0), vec3(0.65, 0.8, 1.0), h(g + 2.0)); }
      return c;` },
  { id: 'tortuga', nombre: 'La gran tortuga', nota: 'El mundo como lo imaginaban los antiguos: la isla y su mar descansan sobre el caparazón de una tortuga gigante, y el agua se derrama por el borde. Mientras duerme, las otras tortugas se van sin ella. Despierta sola, las busca y llora entre ballenas de luz, medusas farol y una luna de la que cuelgan estrellas, hasta que su llamado la lleva de vuelta a su hogar. En los puertos, barcos con alas.',
    cielo: 0x4a2e78, niebla: [34, 70], nivel: -9, sol: [0xfff0d8, 2.6], hemi: [0xdcd0ff, 0x7a5a98, 1.45], costa: 0xe6d6a4, nave: barcoAlado, estela: null, etapa: 0, vista: [-0.16, 0.66, 0.74, 21.5, [-0.66, 0.42]], vida: vidaTortuga,
    pinta: `vec2 m = p + vec2(-0.913, 0.408) * uViaje * 0.3, w = m + vec2(f4(m * 0.12), f4(m * 0.12 + 7.0)) * 7.0; float a = f4(w * 0.08 + 14.0), b = f4(w * 0.1 - 5.0), d = f4(w * 0.16 + vec2(a, b) * 3.0);
      // Acuarela: violeta, rosa, durazno y turquesa que se mezclan, con ondas que salen de la tortuga.
      vec3 c = mix(vec3(0.15, 0.13, 0.42), vec3(0.44, 0.25, 0.66), smoothstep(0.25, 0.7, a)); c = mix(c, vec3(0.88, 0.46, 0.66), smoothstep(0.5, 0.78, b) * 0.75); c = mix(c, vec3(0.2, 0.66, 0.72), smoothstep(0.52, 0.8, d) * 0.6); c = mix(c, vec3(1.0, 0.76, 0.6), smoothstep(0.62, 0.85, a * 0.5 + b * 0.6) * 0.7);
      c += vec3(0.5, 0.42, 0.6) * smoothstep(0.86, 1.0, sin(r * 0.9 - uT * 0.5 + a * 5.0)) * 0.16 * smoothstep(34.0, 12.0, r);
      vec2 q = m * 1.5, g = floor(q); float e = h(g); c += step(0.95, e) * smoothstep(0.17, 0.0, length(q - g - 0.5 - 0.3 * vec2(h(g + 5.0) - 0.5, h(g + 9.0) - 0.5))) * (0.65 + 0.35 * sin(uT * 1.6 + e * 900.0));
      // El otro sueño: pasteles con curvas de oro, que avanzan en ronda desde la tortuga.
      if (uEtapa > 0.0) { vec3 z = mix(vec3(1.0, 0.92, 0.82), vec3(1.0, 0.77, 0.68), smoothstep(0.3, 0.7, a)); z = mix(z, vec3(0.66, 0.92, 0.86), smoothstep(0.42, 0.72, b) * 0.85); z = mix(z, vec3(0.6, 0.82, 0.96), smoothstep(0.5, 0.78, d) * 0.8); z = mix(z, vec3(1.0, 0.97, 0.94), smoothstep(0.6, 0.85, f4(w * 0.22 + 20.0)) * 0.8);
        float cu = abs(fract(d * 6.0 + a * 3.0 + uT * 0.02) - 0.5); z = mix(z, vec3(0.96, 0.74, 0.38), smoothstep(0.05, 0.015, cu) * 0.5); float R = uEtapa * 74.0; c = mix(c, z, smoothstep(0.0, 6.0, R - r)) + vec3(1.0, 0.85, 0.55) * exp(-pow((R - r - 1.0) * 0.45, 2.0)) * (1.0 - smoothstep(0.8, 1.0, uEtapa)); }
      return c;` },
  { id: 'lava', nombre: 'Mar de lava', nota: 'Una costra de basalto oscuro con grietas encendidas y algunos ríos de lava. Si el gran volcán entra en erupción, la colada cubre todo: un mar de lava líquida con olas espesas, burbujas que revientan y una serpiente de fuego que salta. Barcazas de hierro en los puertos.',
    cielo: 0x3a1712, niebla: [20, 46], sol: [0xffc08a, 2.3], hemi: [0xffb088, 0xff5a1a, 1.25], costa: 0x3e3431, nave: barcazaDeHierro, estela: 0xffe08a, vida: vidaLava,
    // Dónde hay lava: la orilla y unos ríos siempre; con la erupción, la colada que baja del volcán y cubre todo.
    extra: `float colada(vec2 p){ float r = length(p), w = n(p * 0.5) * 2.0 + n(p * 1.4) * 0.7, av = uEtapa * 109.0 - length(p - vec2(0.0, -19.5)) - w * 1.6 - 2.0;
      float rio = abs(n(p * 0.15 + 3.0) + n(p * 0.42 + 8.0) * 0.32 - 0.66); return max(smoothstep(0.0, 1.6, av), max(smoothstep(7.9, 7.2, r + (w - 1.3) * 0.8), smoothstep(0.034, 0.02, rio))); }
      float costra(vec2 p){ float a = n(p * 0.55 + 30.0), b = n(p * 1.7); return smoothstep(0.25, 0.75, a) * 0.42 + b * 0.16; }`,
    alto: 'float k = smoothstep(6.4, 10.5, length(p)), m = colada(p); vec2 q = p * 0.34 + vec2(uT * 0.07, -uT * 0.05); float ola = (n(q + n(q * 0.8 - uT * 0.04) * 1.6) - 0.42) * 0.95; return k * mix(costra(p) + 0.05, ola * (0.25 + 0.75 * uEtapa), m) - 0.03;',
    pinta: `vec2 a = vec2(f4(p * 0.3 + uT * 0.05), f4(p * 0.3 + 5.2 - uT * 0.04)), b = vec2(f4(p * 0.34 + a * 3.0 + uT * 0.07), f4(p * 0.34 + a * 3.0 + 8.3 - uT * 0.06));
      float f = f4(p * 0.4 + b * 3.2), veta = 1.0 - abs(f4(p * 0.55 + b * 4.0 - uT * 0.05) * 2.0 - 1.0);
      vec3 c = mix(vec3(0.5, 0.045, 0.01), vec3(0.9, 0.2, 0.015), smoothstep(0.3, 0.68, f)); c = mix(c, vec3(1.0, 0.56, 0.08), smoothstep(0.62, 0.86, f)); c += vec3(0.55, 0.3, 0.06) * pow(veta, 10.0);
      c = mix(c, vec3(0.2, 0.03, 0.015), smoothstep(0.42, 0.22, f) * 0.75);
      float e = 0.16, h0 = alto(p); vec3 N = normalize(vec3(h0 - alto(p + vec2(e, 0.0)), e, h0 - alto(p + vec2(0.0, e))) + vec3(b.x - 0.5, 0.0, b.y - 0.5) * 0.07), V = normalize(cameraPosition - vP);
      c *= 0.82 + 0.5 * clamp(dot(N, normalize(vec3(5.0, 6.0, 3.0))), 0.0, 1.0); c += vec3(1.0, 0.85, 0.55) * pow(max(dot(N, normalize(V + normalize(vec3(4.0, 7.0, -5.0)))), 0.0), 70.0) * 0.55;
      // La costra: placas oscuras con las juntas encendidas. Al borde de la colada, un filo que quema.
      float m = colada(p); if (m < 1.0) { vec2 pl = celdas(p * 0.62 + (a - 0.5) * 0.9, 1.7); float gr = pl.y - pl.x, viva = smoothstep(0.42, 0.62, n(p * 0.24 + 11.0) * 0.7 + n(p * 0.6) * 0.3 + 0.06 * sin(uT * 0.8 + p.x));
        vec3 ro = mix(vec3(0.085, 0.066, 0.068), vec3(0.2, 0.15, 0.14), n(p * 1.1) * 0.6 + n(p * 4.0) * 0.4); ro *= 0.5 + 0.85 * clamp(dot(N, normalize(vec3(5.0, 6.0, 3.0))), 0.0, 1.0); ro *= 0.55 + 0.45 * smoothstep(0.0, 0.12, gr);
        ro += vec3(1.0, 0.3, 0.04) * smoothstep(0.05, 0.0, gr) * viva * (0.8 + 0.2 * sin(uT * 1.7 + p.y)) + vec3(0.5, 0.09, 0.01) * smoothstep(0.22, 0.0, gr) * viva * 0.55; c = mix(ro, c, m); c += vec3(1.0, 0.5, 0.1) * m * (1.0 - m) * 2.2; }
      return c + vec3(0.5, 0.2, 0.02) * exp(-pow((r - 6.0) * 0.9, 2.0)) * 0.5;` },
  { id: 'nubes', nombre: 'Mar de nubes', nota: 'La isla flota en el cielo sobre un colchón de nubes, con islotes que tienen cascadas y una bandada que pasa. En los puertos, dirigibles y globos.',
    cielo: 0x9fd4f4, niebla: [24, 54], nivel: -3.2, sol: [0xfff2d8, 2.6], hemi: [0xffffff, 0x9fc8e8, 1.4], costa: 0x9ac872, nave: dirigible, estela: null, vida: vidaNubes,
    pinta: `float a = f4(p * 0.15 + vec2(uT * 0.03, 0.0)), b = f4(p * 0.4 - vec2(uT * 0.04, 0.0)); return mix(vec3(0.36, 0.66, 0.92), vec3(0.97, 0.99, 1.0), smoothstep(0.38, 0.66, a * 0.7 + b * 0.35));` },
  { id: 'hielo', nombre: 'Mar congelado', nota: 'El mar entero hecho hielo: una placa lisa y brillante que deja ver las profundidades, con fisuras blancas y burbujas atrapadas, y olas que se congelaron en el momento de romper. Agujas de hielo, un iglú, pingüinos, nevada y aurora. Los barcos son trineos a vela.',
    cielo: 0x5a86b0, niebla: [22, 48], sol: [0xeaf4ff, 2.3], hemi: [0xe0f0ff, 0x6a9ac8, 1.25], costa: 0xd6eefa, nave: trineo, estela: 0xffffff, vida: vidaHielo,
    pinta: `vec3 V = normalize(cameraPosition - vP); vec2 hondo = -V.xz / max(V.y, 0.3), z = p + (vec2(f4(p * 0.5), f4(p * 0.5 + 9.0)) - 0.5) * 1.5;
      vec3 c = mix(vec3(0.3, 0.58, 0.72), vec3(0.62, 0.84, 0.92), smoothstep(0.2, 0.7, f4(p * 0.2 + hondo * 0.1)));
      c = mix(c, vec3(0.8, 0.93, 0.97), smoothstep(0.45, 0.8, f4(p * 0.42 + hondo * 0.06 + 6.0)) * 0.7);
      // Fisuras a tres profundidades: cuanto más hondas, más anchas, apagadas y corridas.
      for (int i = 0; i < 3; i++) { float j = float(i); vec2 q = (z + hondo * j * 0.42) * (0.21 + j * 0.13) + j * 13.0, v = celdas(q, 1.0 + j); float e = v.y - v.x, viva = smoothstep(0.34, 0.56, f4(q * 1.1 + 3.0));
        c = mix(c, vec3(0.86, 0.97, 1.0), smoothstep(0.008 + j * 0.012, 0.0, e) * viva * (0.9 - j * 0.3)); c -= vec3(0.13, 0.07, 0.04) * smoothstep(0.1, 0.01, e) * viva * (0.8 - j * 0.25); }
      // Rayones finos de la superficie.
      float ry = n(rota(p, 0.6) * vec2(0.7, 26.0)); c += vec3(0.07) * smoothstep(0.78, 0.95, ry) * smoothstep(0.4, 0.7, f4(p * 0.5 + 40.0));
      // Burbujas de aire atrapadas, en racimos.
      vec2 g = (p + hondo * 0.3) * 2.6, gi = floor(g); float bu = h(gi), d = length(g - gi - 0.5 - 0.25 * vec2(h(gi + 3.0) - 0.5, h(gi + 8.0) - 0.5)), ra = 0.1 + bu * 0.2;
      c += vec3(0.3, 0.34, 0.35) * step(0.5, h(gi + 21.0)) * smoothstep(0.55, 0.7, f4(p * 0.3 + 15.0)) * (smoothstep(ra, ra - 0.05, d) * 0.25 + smoothstep(0.05, 0.0, abs(d - ra)) * 0.6);
      vec3 N = normalize(vec3(f4(p * 1.3) - 0.5, 26.0, f4(p * 1.3 + 31.0) - 0.5)); float fr = pow(1.0 - max(V.y, 0.0), 3.0);
      c = mix(c, vec3(0.66, 0.84, 0.95), fr * 0.65); c += vec3(0.16) * pow(max(dot(N, normalize(V + normalize(vec3(-3.0, 6.0, -7.0)))), 0.0), 260.0) * 0.8;
      return c + vec3(0.12, 0.1, 0.08) * exp(-pow((r - 5.4) * 1.1, 2.0));` },
  { id: 'pantano', nombre: 'Pantano tóxico', nota: 'Aguas verdes y espesas con burbujas, neblina, árboles muertos, hongos que brillan y bichos que asoman los ojos. Se navega en balsas con techo de hongo.',
    cielo: 0x4c6440, niebla: [17, 42], sol: [0xf0ffb8, 2], hemi: [0xe0ffc0, 0x4a7a2a, 1.25], costa: 0x6f6238, nave: balsa, estela: 0xc8f07a, vida: vidaPantano,
    pinta: `float a = f4(p * 0.5 + vec2(uT * 0.04, f4(p * 0.7 - uT * 0.05) * 1.6)); vec3 c = mix(vec3(0.09, 0.19, 0.09), vec3(0.4, 0.56, 0.13), smoothstep(0.25, 0.75, a));
      c = mix(c, vec3(0.7, 0.86, 0.26), smoothstep(0.018, 0.0, abs(a - 0.52)) * 0.55); c = mix(c, vec3(0.2, 0.13, 0.22), smoothstep(0.55, 0.72, f4(p * 0.28 + 7.0)) * 0.6); return c;` },
  { id: 'abismo', nombre: 'Fondo del océano', nota: 'Una burbuja de aire gigante guarda la isla en el fondo del mar. Adentro está seco y claro; afuera, agua profunda con corales, algas, medusas, cardúmenes y una manta raya. Los submarinos cruzan la pared para llegar a los puertos.',
    cielo: 0x0a3c60, niebla: [25, 54], nivel: -1.2, sol: [0xe8f6ff, 2.5], hemi: [0xc8ecff, 0x2a6a86, 1.4], costa: 0xd8c898, nave: submarino, estela: null, vista: [0, 0.6, 0.8, 19], vida: vidaAbismo,
    pinta: `float a = f4(p * 0.35), borde = 7.72 + 0.07 * sin(atan(p.y, p.x) * 9.0 + uT * 1.4), fuera = smoothstep(borde - 0.08, borde + 0.08, r);
      vec3 seca = mix(vec3(0.68, 0.58, 0.4), vec3(0.86, 0.77, 0.56), a) * (0.95 + 0.05 * sin(p.y * 6.0 + f4(p) * 9.0)); seca *= 0.72 + 0.28 * smoothstep(5.0, 7.2, r);
      vec3 c = mix(vec3(0.05, 0.24, 0.36), vec3(0.2, 0.44, 0.48), a); c = mix(c, vec3(0.07, 0.3, 0.24), smoothstep(0.5, 0.64, f4(p * 0.17 + 9.0)) * 0.6); c = mix(c, vec3(0.42, 0.5, 0.44), smoothstep(0.52, 0.68, f4(p * 0.13 + 31.0)) * 0.55); c += vec3(0.16, 0.2, 0.18) * step(0.985, h(floor(p * 9.0))); c *= 0.93 + 0.07 * sin(p.y * 5.0 + f4(p) * 9.0);
      vec2 v = celdas(p * 1.0 + f4(p * 0.8 + uT * 0.1) * 0.7, uT * 0.9); c += vec3(0.3, 0.62, 0.68) * pow(smoothstep(0.35, 1.0, v.x), 2.0) * 0.6;
      c = mix(seca, c, fuera); float d = r - borde; return c + vec3(0.6, 0.95, 1.0) * (exp(-d * d * 90.0) * 0.75 + exp(-d * d * 4.0) * 0.16);` },
  { id: 'dunas', nombre: 'Mar de arena', nota: 'Dunas que se mueven como olas, costillares, columnas hundidas, cactus y un gran templo a lo lejos. Deslizadores a vela en los puertos.',
    cielo: 0xf0c88a, niebla: [22, 50], sol: [0xffe0a8, 2.8], hemi: [0xfff0d0, 0xc88a4a, 1.15], costa: 0xd8a868, nave: deslizador, estela: 0xf8e4b8, vida: vidaDunas,
    alto: 'float r = length(p), k = smoothstep(6.2, 11.0, r) * (0.3 + 0.7 * smoothstep(5.0, 8.5, length(p - vec2(0.0, -14.5)))); vec2 q = p * 0.42 + vec2(uT * 0.05, uT * 0.03); float s = sin(q.x + n(q * 0.7) * 3.5), y = k * (pow(s * 0.5 + 0.5, 1.6) * 0.62 + n(q * 1.5) * 0.25) - 0.04; if (uAlza > 0.0) { vec2 d = p - uBulto.xy; float a = dot(d, uBulto.zw), b = dot(d, vec2(-uBulto.w, uBulto.z)) + sin(a * 0.55 + uT * 2.0) * 0.35 * smoothstep(0.0, -4.0, a), f = a > 0.0 ? a / 1.7 : a / 7.5; y += uAlza * smoothstep(5.8, 7.6, r) * exp(-f * f - b * b / 2.6) * (0.86 + 0.28 * n(p * 1.6)); } return y;',
    pinta: `float e = 0.09, a = alto(p); vec3 N = normalize(vec3(a - alto(p + vec2(e, 0.0)), e, a - alto(p + vec2(0.0, e)))); float l = clamp(dot(N, normalize(vec3(7.0, 9.0, 5.0))), 0.0, 1.0);
      vec3 c = mix(vec3(0.62, 0.37, 0.2), vec3(0.98, 0.81, 0.5), smoothstep(0.35, 0.95, l)); c *= 0.965 + 0.035 * sin((p.x + p.y * 0.4) * 9.0 + f4(p * 0.8) * 14.0); return c + step(0.992, h(floor(p * 16.0))) * 0.12;` },
  { id: 'neon', nombre: 'Red de neón', nota: 'Una grilla de luz infinita con pulsos que salen de la isla, prismas de alambre, cubos que flotan y un sol a rayas. Naves de luz que dejan rastro.',
    cielo: 0x150a2c, niebla: [22, 50], sol: [0xffc0f0, 2.1], hemi: [0xc8b0ff, 0x3a2a9a, 1.35], costa: 0x3a2f66, nave: naveDeLuz, estela: null, vida: vidaNeon,
    pinta: `vec2 g = abs(fract(p) - 0.5), w = fwidth(p); float l = max(smoothstep(w.x * 1.8 + 0.012, 0.0, 0.5 - g.x), smoothstep(w.y * 1.8 + 0.012, 0.0, 0.5 - g.y));
      float o = exp(-pow((fract(r * 0.075 - uT * 0.16) - 0.5) * 7.0, 2.0)); vec3 t = mix(vec3(0.2, 0.9, 1.0), vec3(1.0, 0.22, 0.8), smoothstep(6.0, 15.0, r));
      return vec3(0.055, 0.03, 0.13) + t * (l * (0.55 + o) + o * 0.13) + t * exp(-pow((r - 6.1) * 1.1, 2.0)) * 0.22;` },
];

for (const d of MARES) if (FASES[d.id]) d.fases = FASES[d.id];

// Una porción de mar con su vida, para la foto del catálogo.
export function maquetaMar(d) {
  const g = new THREE.Group(), uT = { value: 3 };
  const k = { g, uT, vivos: [], propios: [], puertos: [], casillas: [{ x: 0, z: 0 }] };
  k.cubos = Array.from({ length: 40 }, (_, i) => lugar(k, i + 660, 6.8, 14, 1.2));
  g.add(crearPiso(d, uT));
  d.vida(k);
  for (let i = 0; i < 12; i++) for (const f of k.vivos) f(2.4 + i * 0.05);
  return { g, propios: k.propios };
}

// Cambia el mar del mundo que se está viendo. Devuelve { cuadro(t), quitar() }.
export function ponerMar(mundo, id) {
  const d = MARES.find(x => x.id === id), e = mundo.estado, { escena, sol, hemi, playa } = mundo;
  if (!d || !e) return null;
  const g = new THREE.Group(), uT = { value: 0 };
  const k = { g, uT, vivos: [], propios: [], puertos: e.puertos, casillas: e.casillas, reserva: LUGAR[id] };
  k.cubos = Array.from({ length: 40 }, (_, i) => lugar(k, i + 660, 6.8, 14, 1.2));
  const piso = crearPiso(d, uT);
  g.add(piso);
  k.piso = piso;
  d.vida(k);
  if (HISTORIAS[id]) HISTORIAS[id](k, FASES[id]);
  escena.add(g);

  const antes = { fondo: escena.background.clone(), niebla: escena.fog.color.clone(), sol: [sol.color.clone(), sol.intensity], hemi: [hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity], playa: playa.color.clone(), espumas: mundo.espumas };
  escena.background.set(d.cielo); escena.fog.color.set(d.cielo);
  sol.color.set(d.sol[0]); sol.intensity = d.sol[1];
  hemi.color.set(d.hemi[0]); hemi.groundColor.set(d.hemi[1]); hemi.intensity = d.hemi[2];
  playa.color.set(d.costa);
  mundo.mar.visible = false;
  for (const m of antes.espumas) m.visible = false;

  // Cada puerto cambia su barco por la nave de este mar, con el color de lo que comercia.
  const naves = mundo.puertos.map((p, i) => {
    const b = p.userData.barca, n = d.nave(b.color, i), y = n.y;
    n.g.scale.setScalar(1.75);
    b.barco.add(n.g);
    b.casco.visible = false; b.rizo.visible = false; b.estela.visible = d.estela !== null;
    if (d.estela !== null) b.estela.material.color.set(d.estela);
    return { b, n, y };
  });
  const claridad = new THREE.Color(), brasa = new THREE.Color(0xff8a48), fondo = new THREE.Color(d.cielo), aire = new THREE.Color(), sec = k.secuencia;
  let visto = 0;
  if (sec) sec.alSonar = que => mundo.alCataclismo && mundo.alCataclismo(que, sec.pedida);
  return {
    id, niebla: d.niebla, vista: d.vista, secuencia: sec, temblor: 0, planeta: d.fases === FASES_PLANETA, fases: d.fases,
    alcance(cerca, lejos) { piso.material.uniforms.uNiebla.value.set(cerca, lejos); },
    cuadro(t) {
      uT.value = t;
      for (const f of k.vivos) f(t);
      if (sec) {
        sec.cuadro(t, visto ? Math.min(0.1, Math.max(0, t - visto)) : 0, !mundo.muestra && mundo.jugando());
        visto = t; this.temblor = sec.temblor;
        // La explosión alumbra la isla, y después la bola de fuego la deja un poco más cálida.
        const oscuro = sec.sombra || 0;
        const otro = sec.cambio || 0, nuevo = sec.nuevo, activo = sec.luz > 0.001 || sec.calor > 0.001 || oscuro > 0.001 || otro > 0.001;
        if (activo || this.tibio) {
          // Cuando el cielo se cierra se oscurecen el sol, el piso y el fondo, pero la isla se sigue leyendo.
          sol.intensity = d.sol[1] * (1 - oscuro * 0.6); aire.copy(fondo); sol.color.set(d.sol[0]); hemi.groundColor.set(d.hemi[1]);
          // Una historia puede dejar el mapa con otro cielo y otra luz.
          if (otro) { aire.lerp(nuevo.cielo, otro); sol.color.lerp(nuevo.sol, otro); hemi.groundColor.lerp(nuevo.suelo, otro); }
          escena.background.copy(aire.lerp(sec.cielo || fondo, oscuro).lerp(claridad.set(0xffffff), sec.luz * 0.25)); escena.fog.color.copy(aire); piso.material.uniforms.uCielo.value.set(...hex(aire.getHex())); piso.material.uniforms.uSombra.value = oscuro * 0.62 - sec.luz * 0.4;
          hemi.intensity = d.hemi[2] * (1 - oscuro * 0.42) * (1 + sec.luz * 1.5); hemi.color.copy(claridad.set(d.hemi[0])).lerp(sec.brasa || brasa, Math.min(0.75, sec.luz * 0.6 + sec.calor * 0.28));
          this.tibio = activo;
        }
        const u = piso.material.uniforms; u.uGiro.value = sec.onda || 0; if (sec.etapa !== undefined) u.uEtapa.value = sec.etapa; if (sec.viaje !== undefined) u.uViaje.value = sec.viaje; if (sec.farol) u.uFarol.value.copy(sec.farol); if (sec.bulto) { u.uBulto.value.copy(sec.bulto); u.uAlza.value = sec.alza; }
      }
      for (const { b, n, y } of naves) { n.g.position.y = y; n.animar(t, b.vel); }
    },
    quitar() {
      escena.remove(g);
      piso.geometry.dispose(); piso.material.dispose();
      for (const x of k.propios) x.dispose();
      g.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.isMesh) o.geometry.dispose(); });
      escena.background.copy(antes.fondo); escena.fog.color.copy(antes.niebla);
      sol.color.copy(antes.sol[0]); sol.intensity = antes.sol[1];
      hemi.color.copy(antes.hemi[0]); hemi.groundColor.copy(antes.hemi[1]); hemi.intensity = antes.hemi[2];
      playa.color.copy(antes.playa);
      mundo.mar.visible = true;
      for (const m of antes.espumas) m.visible = true;
      for (const { b, n } of naves) {
        b.barco.remove(n.g);
        n.g.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
        b.casco.visible = b.rizo.visible = b.estela.visible = true;
        b.estela.material.color.set(0xffffff);
      }
    },
  };
}
