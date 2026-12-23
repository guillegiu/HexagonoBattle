// Mares alternativos: lo que rodea la isla, con sus naves en los puertos y su vida alrededor.
// Por ahora solo se ven en Assets. ponerMar() cambia el piso, el cielo, la luz y los barcos, y devuelve cómo sacarlo todo.

import * as THREE from 'three';
import { M, poner, caja, cil, cono } from './modelos.js';
import { mat, luz, oro, en, talud, bola, torno, barra, suelto, fundir } from './construcciones.js';

const TAU = Math.PI * 2;
const sr = (i, k = 1) => { const v = Math.sin(i * 127.1 * k + k * 3.7) * 43758.5453; return v - Math.floor(v); };
const claro = (color, opacity, mas = {}) => mat(color, { transparent: true, opacity, depthWrite: false, ...mas });

// ---------- Piso: un plano enorme pintado por código, distinto para cada mar

const COMUN = `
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
uniform float uT;
float alto(vec2 p);
`;
function crearPiso(def, uT) {
  const alto = def.alto || 'return 0.0;';
  const u = { uT, uCielo: { value: new THREE.Vector3(...hex(def.cielo)) }, uNiebla: { value: new THREE.Vector2(...def.niebla) } };
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `${COMUN} float alto(vec2 p){ ${alto} }
      varying vec3 vP;
      void main(){ vec3 q = position; q.y += alto(position.xz); vec4 w = modelMatrix * vec4(q, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${COMUN} float alto(vec2 p){ ${alto} }
      varying vec3 vP; uniform vec3 uCielo; uniform vec2 uNiebla;
      vec3 pinta(vec2 p, float r){ ${def.pinta} }
      void main(){ vec3 c = pinta(vP.xz, length(vP.xz)); gl_FragColor = vec4(mix(c, uCielo, smoothstep(uNiebla.x, uNiebla.y, distance(vP, cameraPosition))), 1.0); }`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(130, 130, def.alto ? 180 : 1, def.alto ? 180 : 1).rotateX(-Math.PI / 2), m);
  o.position.y = def.nivel || 0;
  return o;
}
const hex = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];

// ---------- Ayudas de lo que se mueve

// n copias que se acomodan en cada cuadro.
function enjambre(k, geo, m, n, fn, sombra = false) {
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
function sembrar(k, geo, m, n, fn, sombra = true) {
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
    if (!k.puertos.some(p => [1, 2.6, 4.2].some(d => Math.hypot(p.x + p.nx * d - x, p.z + p.nz * d - z) < aire))) return [x, z, a, r];
  }
  const a = sr(i, 1.3) * TAU;
  return [Math.cos(a) * r1 * 1.15, Math.sin(a) * r1 * 1.15, a, r1 * 1.15];
}
// Puntitos que flotan: vel hacia arriba, giro alrededor de la isla.
function motas(k, n, color, tam, { r0 = 3, r1 = 16, y0 = 0, y1 = 4, vel = 0.3, giro = 0, brillo = true, opacidad = 0.8 } = {}) {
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
}
// Burbujas que se inflan en la superficie y revientan.
function burbujas(k, n, m, tam, y = 0) {
  const pos = Array.from({ length: n }, (_, i) => lugar(k, i + 300, 6.6, 16, 1));
  enjambre(k, new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, Math.PI / 2), m, n, (o, i, t) => {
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
// Bicho largo que salta de una punta a la otra: sale, arquea y se hunde. Sirve para la serpiente de fuego y el gusano.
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

function vidaEspacio(k) {
  islaFlotante(k, 0x4a4560, 1.3);
  // Asteroides que caen en espiral hacia el agujero.
  enjambre(k, new THREE.DodecahedronGeometry(1, 0), M(0x7a7288), 130, (o, i, t) => {
    const r = 7.4 + Math.pow(sr(i, 2), 0.8) * 13, a = sr(i) * TAU + t * 1.5 / Math.pow(r, 1.1), s = 0.05 + Math.pow(sr(i, 3), 4) * 0.32;
    o.position.set(Math.cos(a) * r, -1.15 + sr(i, 4) * 0.7, Math.sin(a) * r); o.rotation.set(t * 0.6 + i, i, t * 0.4); o.scale.set(s, s * 0.75, s * 1.15);
  }, true);
  const planeta = (x, y, z, r, color, anillo) => {
    const p = en(k.g, x, z, 0, 1, y); bola(p, r, M(color), 0, 0, 0); for (let i = 0; i < 3; i++) { const b = poner(p, new THREE.TorusGeometry(r * (0.99 - Math.abs(i - 1) * 0.12), r * 0.055, 6, 28), M(i % 2 ? 0xf0c890 : 0xb06848), 0, (i - 1) * r * 0.42, 0); b.rotation.x = Math.PI / 2; }
    if (anillo) { const a = poner(p, new THREE.RingGeometry(r * 1.35, r * 2, 48), mat(0xe8c8a0, { side: THREE.DoubleSide, transparent: true, opacity: 0.75 })); a.rotation.x = -Math.PI / 2 + 0.2; }
    p.rotation.z = 0.35; k.vivos.push(t => { p.rotation.y = t * 0.08; });
  };
  planeta(-13, 0.3, -9, 1.5, 0xd0885a, true);
  const luna = en(k.g, 0, 0); bola(luna, 0.5, M(0xb8c4d8)); for (const [x, y, z, r] of [[0.3, 0.3, 0.25, 0.12], [-0.2, 0.38, 0.2, 0.09], [0.1, 0.1, 0.46, 0.1]]) bola(luna, r, M(0x8d99b0), x, y, z, 0.6);
  k.vivos.push(t => { const a = t * 0.07 + 1; luna.position.set(Math.cos(a) * 12.5, 0.6, Math.sin(a) * 12.5); luna.rotation.y = t * 0.2; });
  // Satélite.
  const s = en(k.g, 0, 0); caja(s, 0.24, 0.2, 0.2, M(0xd8dde4)); for (const l of [1, -1]) { caja(s, 0.5, 0.014, 0.2, mat(0x2a56b8, { metalness: 0.4, roughness: 0.3 }), l * 0.42, 0.1, 0); } cono(s, 0.12, 0.08, 10, M(0xf2f4f6), 0, 0.2, 0).rotation.x = Math.PI; bola(s, 0.02, luz(0xff3a3a, 1.5), 0, 0.31, 0); fundir(s);
  k.vivos.push(t => { const a = -t * 0.05 - 0.9; s.position.set(Math.cos(a) * 9.6, 0.9 + Math.sin(t * 0.6) * 0.15, Math.sin(a) * 9.6); s.rotation.set(0.3, t * 0.2, 0.25); });
  motas(k, 500, 0xffffff, 0.09, { r0: 18, r1: 52, y0: -2, y1: 30, vel: 0, opacidad: 0.95 });
  motas(k, 160, 0xffb070, 0.06, { r0: 7.6, r1: 15, y0: -1.5, y1: -0.6, vel: 0.05, giro: 0.12 });
}
function vidaLava(k) {
  burbujas(k, 46, luz(0xff7a1e, 0.9), 0.2, 0.02);
  const p = Array.from({ length: 24 }, (_, i) => lugar(k, i + 20, 7.4, 17, 1.7));
  sembrar(k, new THREE.ConeGeometry(0.42, 1, 5).translate(0, 0.42, 0), M(0x2b2321), 72, (o, i) => { const [x, z] = p[i % 24], j = Math.floor(i / 24), s = 0.6 + sr(i, 3) * 0.9; o.position.set(x + (j ? Math.cos(i * 2.4) * 0.38 : 0), -0.05, z + (j ? Math.sin(i * 2.4) * 0.38 : 0)); o.rotation.set((sr(i) - 0.5) * 0.4, i, (sr(i, 2) - 0.5) * 0.4); o.scale.set(s, s * (j ? 0.8 : 1.6), s); });
  // Volcanes que escupen.
  [0, 1].forEach(j => {
    const [x, z] = lugar(k, 500 + j * 9, 11, 14, 2.4), v = en(k.g, x, z, j, 1.2, -0.1);
    torno(v, [[1.5, 0], [1.05, 0.45], [0.66, 1.05], [0.42, 1.6], [0.36, 1.62], [0.28, 1.45]], M(0x3a2c28), 0, 0, 0, 9); cil(v, 0.32, 0.32, 0.04, 9, luz(0xff8a20, 1.3), 0, 1.44, 0);
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + j; barra(v, [Math.cos(a) * 0.38, 1.6, Math.sin(a) * 0.38], [Math.cos(a + 0.12) * 0.74, 0.95, Math.sin(a + 0.12) * 0.74], 0.05, 0.075, luz(0xff5a14, 1.1), 5); } fundir(v);
    enjambre(k, new THREE.DodecahedronGeometry(1, 0), luz(0xffa030, 1.3), 16, (o, i, t) => { const u = (t * 0.45 + i / 16 + j * 0.4) % 1, a = i * 2.4 + j, r = u * (0.5 + sr(i) * 1.3); o.position.set(x + Math.cos(a) * r, 1.75 + u * 3.2 - u * u * 5.2, z + Math.sin(a) * r); o.scale.setScalar(0.09 * (1 - u * 0.5)); });
    enjambre(k, new THREE.IcosahedronGeometry(1, 1), claro(0x3a302e, 0.5), 9, (o, i, t) => { const u = (t * 0.1 + i / 9) % 1; o.position.set(x + Math.sin(i + t * 0.3) * 0.2 + u * 1.2, 2 + u * 2.6, z); o.scale.setScalar((0.25 + u * 0.65) * Math.sin(u * Math.PI) + 0.0001); });
  });
  // Serpiente de fuego.
  const cab = new THREE.Group(), piel = M(0x8a1f12), brasa = luz(0xffb02a, 1.3);
  bola(cab, 1.15, piel, 0, 0, 0, 0.8).scale.x = 1.35; bola(cab, 0.75, piel, 1.05, -0.12, 0, 0.65).scale.x = 1.3; for (const s of [1, -1]) { bola(cab, 0.2, brasa, 0.75, 0.55, s * 0.55); barra(cab, [-0.5, 0.6, s * 0.5], [-1.9, 1.5, s * 0.9], 0.24, 0.02, M(0xe8d8b0), 6); } for (let i = 0; i < 3; i++) cono(cab, 0.25, 0.8, 5, brasa, -0.6 + i * 0.5, 0.75, 0); fundir(cab);
  saltador(k, { n: 20, geo: new THREE.IcosahedronGeometry(1, 1), m: mat(0xa82814, { emissive: 0xff5a10, emissiveIntensity: 0.35 }), radio: 0.3, alto: 2, largo: 4.4, dura: 5, cabeza: cab });
  motas(k, 260, 0xffa040, 0.075, { r0: 5, r1: 18, y0: 0, y1: 5, vel: 0.7 });
}
function vidaNubes(k) {
  islaFlotante(k, 0x8a7a66, 1.7);
  // Colchón de nubes alrededor, abajo de la isla.
  const base = Array.from({ length: 70 }, (_, i) => ({ a: sr(i) * TAU, r: 6.2 + sr(i, 2) * 16, s: 0.6 + sr(i, 3) * 0.9 }));
  enjambre(k, new THREE.IcosahedronGeometry(1, 2), mat(0xffffff, { roughness: 1, flatShading: false, emissive: 0xb8d8f0, emissiveIntensity: 0.35 }), 350, (o, i, t) => {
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
  sembrar(k, new THREE.DodecahedronGeometry(1, 0), M(0xf4faff), 90, (o, i) => { const a = sr(i) * TAU, r = 6.4 + sr(i, 2) * 14; o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); o.rotation.y = i; const s = 0.08 + sr(i, 3) * 0.26; o.scale.set(s * 1.5, s * 0.5, s); });
  // Pingüinos en fila.
  const ping = (g, s) => { bola(g, 0.12 * s, M(0x1c2630), 0, 0.17 * s, 0, 1.4); bola(g, 0.1 * s, M(0xffffff), 0.045 * s, 0.155 * s, 0, 1.35); bola(g, 0.085 * s, M(0x1c2630), 0, 0.36 * s, 0); barra(g, [0.06 * s, 0.355 * s, 0], [0.15 * s, 0.34 * s, 0], 0.025 * s, 0.004 * s, M(0xf0962a), 5); for (const l of [1, -1]) { bola(g, 0.013 * s, M(0xffffff), 0.07 * s, 0.39 * s, l * 0.035 * s); barra(g, [0, 0.25 * s, l * 0.1 * s], [-0.02 * s, 0.09 * s, l * 0.17 * s], 0.03 * s, 0.012 * s, M(0x1c2630), 5); caja(g, 0.09 * s, 0.02 * s, 0.05 * s, M(0xf0962a), 0.03 * s, 0, l * 0.05 * s); } fundir(g); };
  for (let i = 0; i < 8; i++) { const q = new THREE.Group(); k.g.add(q); ping(q, i ? 1.15 : 1.5); k.vivos.push(t => { const a = t * 0.028 + 0.3 - i * 0.055, r = 7.6 + Math.sin(a * 6) * 0.15; q.position.set(Math.cos(a) * r, Math.abs(Math.sin(t * 5 + i)) * 0.05, Math.sin(a) * r); q.rotation.set(Math.sin(t * 5 + i) * 0.14, -a - Math.PI / 2, 0); }); }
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
  // Corales y algas sobre el fondo.
  const cols = [0xff6a7a, 0xffa04a, 0xc06aff, 0xff8ad0, 0x5ad0c0], Y = -1.2;
  for (let i = 0; i < 34; i++) {
    const [x, z] = lugar(k, i + 330, 7, 15, 1.1), q = en(k.g, x, z, i, 0.8 + sr(i) * 0.8, Y), c = M(cols[i % 5]);
    if (i % 3 === 0) for (let j = 0; j < 7; j++) { const a = j * 0.9, r = 0.16 + (j % 3) * 0.13; barra(q, [0, 0, 0], [Math.cos(a) * r, 0.42 + (j % 2) * 0.24, Math.sin(a) * r], 0.055, 0.035, c, 6); bola(q, 0.05, c, Math.cos(a) * r, 0.42 + (j % 2) * 0.24, Math.sin(a) * r); }
    else if (i % 3 === 1) { bola(q, 0.32, c, 0, 0.12, 0, 0.8); for (let j = 0; j < 9; j++) bola(q, 0.05, M(0xfff0d8), Math.cos(j * 2.4) * (0.1 + j * 0.02), 0.34 - j * 0.013, Math.sin(j * 2.4) * (0.1 + j * 0.02)); }
    else for (let j = 0; j < 4; j++) { const s = 1 - j * 0.18; const t = cil(q, 0.1 * s, 0.07 * s, 0.6 * s, 8, c, Math.cos(j * 1.7) * 0.15, 0, Math.sin(j * 1.7) * 0.15); t.rotation.x = Math.sin(j) * 0.15; cil(q, 0.07 * s, 0.07 * s, 0.02, 8, M(0x3a1a3a), Math.cos(j * 1.7) * 0.15, 0.59 * s, Math.sin(j * 1.7) * 0.15); }
    fundir(q);
  }
  const alga = Array.from({ length: 26 }, (_, i) => lugar(k, i + 380, 6.8, 14, 1.1));
  enjambre(k, new THREE.SphereGeometry(1, 6, 4), M(0x2f9a5a), 260, (o, i, t) => { const [x, z] = alga[i % 26], j = Math.floor(i / 26), v = Math.sin(t * 1.1 + j * 0.5 + i % 26) * 0.045 * j; o.position.set(x + v, Y + 0.1 + j * 0.17, z + v * 0.6); o.rotation.set(0, i + j * 1.2, Math.sin(j * 2) * 0.4); o.scale.set(0.09, 0.13, 0.025); });
  // Medusas.
  for (let i = 0; i < 9; i++) {
    const [x, z] = lugar(k, i + 430, 7.6, 12.5, 1.6), q = suelto(k.g, x, 0, z), c = [0xff9ae0, 0x8ac8ff, 0xc8a0ff][i % 3], m = mat(c, { transparent: true, opacity: 0.72, emissive: c, emissiveIntensity: 0.55, side: THREE.DoubleSide }), s = 0.26 + sr(i) * 0.18;
    const copa = suelto(q); poner(copa, new THREE.SphereGeometry(s, 14, 7, 0, TAU, 0, Math.PI * 0.55), m).castShadow = false; bola(copa, s * 0.45, luz(c, 1), 0, s * 0.25, 0, 0.6);
    const hilos = Array.from({ length: 6 }, (_, j) => { const h = suelto(q, Math.cos(j * TAU / 6) * s * 0.62, 0, Math.sin(j * TAU / 6) * s * 0.62); cil(h, 0.016, 0.005, s * 3, 4, m, 0, -s * 3, 0).castShadow = false; return h; });
    k.vivos.push(t => { const p = Math.sin(t * 1.9 + i * 1.7); q.position.y = 0.15 + Math.sin(t * 0.35 + i) * 0.55 + p * 0.05; copa.scale.set(1 - p * 0.13, 1 + p * 0.16, 1 - p * 0.13); hilos.forEach((h, j) => { h.rotation.set(Math.sin(t * 1.4 + j + i) * 0.22, 0, Math.cos(t * 1.2 + j) * 0.22); }); });
  }
  // Cardúmenes.
  const pez = new THREE.ConeGeometry(0.4, 1, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.45);
  [0xffc83a, 0xff7a3a, 0x7ae0ff].forEach((c, f) => enjambre(k, pez.clone(), M(c), 26, (o, i, t) => {
    const a = (f % 2 ? -1 : 1) * t * (0.1 + f * 0.02) + f * 2.1 + (sr(i) - 0.5) * 0.35, r = 8.2 + f * 1.3 + (sr(i, 2) - 0.5) * 1.3; o.position.set(Math.cos(a) * r, 0.1 + f * 0.3 + (sr(i, 3) - 0.5) * 0.7 + Math.sin(t * 2 + i) * 0.04, Math.sin(a) * r); o.rotation.y = -a + (f % 2 ? 1 : -1) * Math.PI / 2 + Math.sin(t * 9 + i) * 0.18; o.scale.setScalar(0.17);
  }));
  // Manta raya que pasa planeando.
  const manta = suelto(k.g), lomo = M(0x2c4668), forma = s => new THREE.Shape([[0.55, 0], [0.3, 0.2 * s], [-0.05, 1.15 * s], [-0.3, 0.35 * s], [-0.45, 0]].map(p => new THREE.Vector2(...p)));
  bola(manta, 0.34, lomo, 0.05, 0, 0, 0.4).scale.x = 1.5; const alas = [1, -1].map(s => { const w = suelto(manta); const e = poner(w, new THREE.ExtrudeGeometry(forma(1), { depth: 0.05, bevelEnabled: false }).rotateX(Math.PI / 2), lomo); if (s < 0) w.scale.z = -1; e.material = mat(0x2c4668, { side: THREE.DoubleSide }); return w; }); barra(manta, [-0.4, 0, 0], [-1.7, 0.05, 0], 0.035, 0.006, lomo, 5); for (const s of [1, -1]) { bola(manta, 0.035, M(0xf4faff), 0.42, 0.06, s * 0.2); barra(manta, [0.45, 0, s * 0.14], [0.72, -0.03, s * 0.17], 0.045, 0.02, lomo, 5); }
  k.vivos.push(t => { const a = t * 0.11 + 2; manta.position.set(Math.cos(a) * 9.8, 1.35 + Math.sin(t * 0.5) * 0.2, Math.sin(a) * 9.8); manta.rotation.set(0.18, -a - Math.PI / 2, 0, 'YXZ'); alas.forEach((w, i) => { w.rotation.x = Math.sin(t * 1.9) * 0.38 * (i ? -1 : 1); }); });
  motas(k, 260, 0xcff4ff, 0.08, { r0: 5.8, r1: 15, y0: -1.2, y1: 4, vel: 0.5, opacidad: 0.7 });
}
function vidaDunas(k) {
  // Costillares, ruinas y cactus.
  for (let i = 0; i < 4; i++) { const [x, z] = lugar(k, i + 480, 8.2, 13, 2), q = en(k.g, x, z, i * 1.8, 1.1), h = M(0xf0e4c8); for (let j = 0; j < 6; j++) { const s = 1 - Math.abs(j - 2.2) * 0.14; for (const l of [1, -1]) { barra(q, [j * 0.3 - 0.8, -0.1, l * 0.5 * s], [j * 0.3 - 0.8, 0.5 * s, l * 0.42 * s], 0.045, 0.04, h, 5); barra(q, [j * 0.3 - 0.8, 0.5 * s, l * 0.42 * s], [j * 0.3 - 0.8, 0.78 * s, l * 0.1], 0.04, 0.018, h, 5); } } bola(q, 0.3, h, 1.15, 0.12, 0, 0.8).scale.x = 1.35; for (const l of [1, -1]) bola(q, 0.07, M(0x2a1f16), 1.35, 0.2, l * 0.16); fundir(q); }
  for (let i = 0; i < 4; i++) { const [x, z] = lugar(k, i + 520, 8, 13, 1.9), q = en(k.g, x, z, i), p = M(0xd8b078); for (let j = 0; j < 4; j++) { const al = [1.3, 0.8, 1.05, 0.4][j]; const c = cil(q, 0.13, 0.16, al, 8, p, (j - 1.5) * 0.5, -0.12, Math.sin(j) * 0.1); c.rotation.z = j === 1 ? 0.2 : 0; if (j !== 3) caja(q, 0.36, 0.1, 0.36, p, (j - 1.5) * 0.5 - (j === 1 ? 0.14 : 0), al - 0.13, Math.sin(j) * 0.1); } fundir(q); }
  for (let i = 0; i < 14; i++) { const [x, z] = lugar(k, i + 560, 7, 14, 1.2), q = en(k.g, x, z, i, 0.7 + sr(i) * 0.5), v = M(0x5a8a42); cil(q, 0.08, 0.1, 0.8, 7, v, 0, -0.1, 0); bola(q, 0.08, v, 0, 0.7, 0); for (const l of [1, -1]) { barra(q, [0, 0.3, 0], [l * 0.24, 0.36, 0], 0.055, 0.055, v, 6); barra(q, [l * 0.24, 0.34, 0], [l * 0.24, 0.62, 0], 0.055, 0.045, v, 6); } bola(q, 0.045, M(0xff6a9a), 0, 0.79, 0); fundir(q); }
  // Gusano gigante: boca redonda llena de dientes.
  const cab = new THREE.Group(), piel = M(0xb07a4a), osc = M(0x5a1f1a); torno(cab, [[1, -0.7], [1.1, 0], [1.22, 0.55], [1.05, 0.72], [0.75, 0.5], [0.35, 0.05], [0.001, -0.1]], piel, 0, 0, 0, 14).rotation.z = -Math.PI / 2; const b = torno(cab, [[0.98, 0.7], [0.72, 0.52], [0.34, 0.08], [0.001, -0.05]], osc, 0.02, 0, 0, 14); b.rotation.z = -Math.PI / 2; b.material = mat(0x5a1f1a, { side: THREE.DoubleSide });
  for (let f = 0; f < 2; f++) for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + f * 0.26, r = f ? 0.68 : 1.02, x = f ? 0.52 : 0.75; barra(cab, [x, Math.cos(a) * r, Math.sin(a) * r], [x + 0.32, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5], 0.09, 0.004, M(0xf6ecd2), 5); } fundir(cab);
  saltador(k, { n: 22, geo: new THREE.TorusGeometry(0.72, 0.42, 7, 14).rotateY(Math.PI / 2), m: M(0xb8845a), radio: 0.42, alto: 2.4, largo: 5, dura: 6, cabeza: cab });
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
  { id: 'espacio', nombre: 'Agujero negro', nota: 'La isla flota sobre un agujero negro gigante, con su disco de fuego girando, asteroides, planetas y un satélite. En los puertos, naves y platillos.',
    cielo: 0x07050f, niebla: [30, 62], nivel: -1.7, sol: [0xffd8b0, 2.3], hemi: [0xb0a8ff, 0x7a3a5a, 1.35], costa: 0x8a84a0, nave: naveEspacial, estela: null, vida: vidaEspacio,
    pinta: `vec3 c = vec3(0.027, 0.02, 0.06) + pow(f4(p * 0.09 + 4.0), 2.5) * vec3(0.5, 0.14, 0.62) + pow(f4(p * 0.07 - 9.0), 3.0) * vec3(0.1, 0.3, 0.7);
      vec2 g = floor(p * 3.2); float e = h(g); c += step(0.982, e) * smoothstep(0.42, 0.0, length(fract(p * 3.2) - 0.5)) * (0.6 + 0.4 * sin(uT * 2.0 + e * 900.0));
      vec2 q = rota(p, uT * 0.1 + 3.4 * log(r + 0.01)); float d = f4(q * 0.62), l = f4(q * 1.7 + 3.0);
      float disco = smoothstep(7.5, 8.6, r) * (1.0 - smoothstep(11.0, 21.0, r));
      vec3 fuego = mix(vec3(1.0, 0.86, 0.58), mix(vec3(1.0, 0.42, 0.1), vec3(0.55, 0.13, 0.62), smoothstep(10.5, 17.0, r)), smoothstep(7.8, 10.5, r));
      c *= mix(1.0, 0.35, disco); c += fuego * disco * (pow(d, 1.7) * 1.9 + pow(l, 3.0) * 1.1);
      c *= smoothstep(7.1, 8.0, r); c += vec3(1.0, 0.82, 0.55) * exp(-pow((r - 7.75) * 4.2, 2.0)) * 1.1;
      return c;` },
  { id: 'lava', nombre: 'Mar de lava', nota: 'Costras negras que se mueven sobre lava viva, burbujas que revientan, volcanes que escupen y una serpiente de fuego que salta. Barcazas de hierro en los puertos.',
    cielo: 0x3a1712, niebla: [20, 46], sol: [0xffc08a, 2.3], hemi: [0xffb088, 0xff5a1a, 1.25], costa: 0x3e3431, nave: barcazaDeHierro, estela: 0xffb03a, vida: vidaLava,
    pinta: `vec2 w = p + vec2(f4(p * 0.6 + uT * 0.05), f4(p * 0.6 + 9.0 - uT * 0.04)) * 1.1; vec2 v = celdas(w * 0.5 + uT * 0.012, uT * 0.16); float e = v.y - v.x;
      float calor = 1.0 - smoothstep(4.8, 7.4, r); float costra = smoothstep(0.03, 0.26 + calor * 0.5, e - calor * 0.12);
      vec3 l = mix(vec3(1.0, 0.8, 0.25), vec3(0.95, 0.24, 0.03), smoothstep(0.0, 0.22, e + f4(p * 1.4 + uT * 0.1) * 0.16));
      vec3 k = vec3(0.12, 0.07, 0.065) + f4(p * 2.6) * vec3(0.12, 0.07, 0.06); k += vec3(0.5, 0.1, 0.0) * smoothstep(0.62, 0.8, f4(p * 1.1 - uT * 0.06)) * 0.7;
      return mix(l * (0.92 + 0.12 * sin(uT * 1.3 + p.x)), k, costra);` },
  { id: 'nubes', nombre: 'Mar de nubes', nota: 'La isla flota en el cielo sobre un colchón de nubes, con islotes que tienen cascadas y una bandada que pasa. En los puertos, dirigibles y globos.',
    cielo: 0x9fd4f4, niebla: [24, 54], nivel: -3.2, sol: [0xfff2d8, 2.6], hemi: [0xffffff, 0x9fc8e8, 1.4], costa: 0x9ac872, nave: dirigible, estela: null, vida: vidaNubes,
    pinta: `float a = f4(p * 0.15 + vec2(uT * 0.03, 0.0)), b = f4(p * 0.4 - vec2(uT * 0.04, 0.0)); return mix(vec3(0.36, 0.66, 0.92), vec3(0.97, 0.99, 1.0), smoothstep(0.38, 0.66, a * 0.7 + b * 0.35));` },
  { id: 'hielo', nombre: 'Mar congelado', nota: 'Una capa de hielo con grietas azules, témpanos, un iglú, pingüinos en fila, nevada y aurora de fondo. Los barcos son trineos a vela.',
    cielo: 0x5a86b0, niebla: [22, 48], sol: [0xeaf4ff, 2.3], hemi: [0xe0f0ff, 0x6a9ac8, 1.25], costa: 0xeaf4fa, nave: trineo, estela: 0xffffff, vida: vidaHielo,
    pinta: `vec2 v = celdas(p * 0.42 + f4(p * 0.8) * 0.5, 1.0); float e = v.y - v.x; vec3 c = mix(vec3(0.5, 0.77, 0.9), vec3(0.74, 0.91, 0.97), f4(p * 0.7));
      float fina = abs(f4(p * 0.9 + 5.0) - 0.5); c = mix(vec3(0.9, 0.98, 1.0), c, smoothstep(0.0, 0.018, fina)); c = mix(vec3(0.07, 0.34, 0.56), c, smoothstep(0.02, 0.085, e)); c = mix(c, vec3(0.95, 0.985, 1.0), smoothstep(0.5, 0.62, f4(p * 0.33 + 2.0))); return c;` },
  { id: 'pantano', nombre: 'Pantano tóxico', nota: 'Aguas verdes y espesas con burbujas, neblina, árboles muertos, hongos que brillan y bichos que asoman los ojos. Se navega en balsas con techo de hongo.',
    cielo: 0x4c6440, niebla: [17, 42], sol: [0xf0ffb8, 2], hemi: [0xe0ffc0, 0x4a7a2a, 1.25], costa: 0x6f6238, nave: balsa, estela: 0xc8f07a, vida: vidaPantano,
    pinta: `float a = f4(p * 0.5 + vec2(uT * 0.04, f4(p * 0.7 - uT * 0.05) * 1.6)); vec3 c = mix(vec3(0.09, 0.19, 0.09), vec3(0.4, 0.56, 0.13), smoothstep(0.25, 0.75, a));
      c = mix(c, vec3(0.7, 0.86, 0.26), smoothstep(0.018, 0.0, abs(a - 0.52)) * 0.55); c = mix(c, vec3(0.2, 0.13, 0.22), smoothstep(0.55, 0.72, f4(p * 0.28 + 7.0)) * 0.6); return c;` },
  { id: 'abismo', nombre: 'Fondo del océano', nota: 'La isla está sumergida: arena con luz que baila, corales, algas, medusas, cardúmenes y una manta raya. En los puertos, submarinos.',
    cielo: 0x0c4a72, niebla: [15, 38], nivel: -1.2, sol: [0xbfeaff, 2.3], hemi: [0xa8e4ff, 0x1a6a8a, 1.35], costa: 0xc8b88a, nave: submarino, estela: null, vida: vidaAbismo,
    pinta: `float a = f4(p * 0.35); vec3 c = mix(vec3(0.12, 0.36, 0.46), vec3(0.42, 0.6, 0.55), a); c *= 0.93 + 0.07 * sin(p.y * 5.0 + f4(p) * 9.0);
      vec2 v = celdas(p * 1.15 + f4(p * 0.8 + uT * 0.1) * 0.7, uT * 0.9); c += vec3(0.4, 0.7, 0.7) * pow(smoothstep(0.35, 1.0, v.x), 2.0) * 0.55; return c;` },
  { id: 'dunas', nombre: 'Mar de arena', nota: 'Dunas que se mueven como olas, costillares, columnas hundidas, cactus y un gusano gigante que salta. Deslizadores a vela en los puertos.',
    cielo: 0xf0c88a, niebla: [22, 50], sol: [0xffe0a8, 2.8], hemi: [0xfff0d0, 0xc88a4a, 1.15], costa: 0xd8a868, nave: deslizador, estela: 0xf8e4b8, vida: vidaDunas,
    alto: 'float r = length(p), k = smoothstep(6.2, 11.0, r); vec2 q = p * 0.42 + vec2(uT * 0.05, uT * 0.03); float s = sin(q.x + n(q * 0.7) * 3.5); return k * (pow(s * 0.5 + 0.5, 1.6) * 0.62 + n(q * 1.5) * 0.25) - 0.04;',
    pinta: `float e = 0.09, a = alto(p); vec3 N = normalize(vec3(a - alto(p + vec2(e, 0.0)), e, a - alto(p + vec2(0.0, e)))); float l = clamp(dot(N, normalize(vec3(7.0, 9.0, 5.0))), 0.0, 1.0);
      vec3 c = mix(vec3(0.62, 0.37, 0.2), vec3(0.98, 0.81, 0.5), smoothstep(0.35, 0.95, l)); c *= 0.965 + 0.035 * sin((p.x + p.y * 0.4) * 9.0 + f4(p * 0.8) * 14.0); return c + step(0.992, h(floor(p * 16.0))) * 0.12;` },
  { id: 'neon', nombre: 'Red de neón', nota: 'Una grilla de luz infinita con pulsos que salen de la isla, prismas de alambre, cubos que flotan y un sol a rayas. Naves de luz que dejan rastro.',
    cielo: 0x150a2c, niebla: [22, 50], sol: [0xffc0f0, 2.1], hemi: [0xc8b0ff, 0x3a2a9a, 1.35], costa: 0x3a2f66, nave: naveDeLuz, estela: null, vida: vidaNeon,
    pinta: `vec2 g = abs(fract(p) - 0.5), w = fwidth(p); float l = max(smoothstep(w.x * 1.8 + 0.012, 0.0, 0.5 - g.x), smoothstep(w.y * 1.8 + 0.012, 0.0, 0.5 - g.y));
      float o = exp(-pow((fract(r * 0.075 - uT * 0.16) - 0.5) * 7.0, 2.0)); vec3 t = mix(vec3(0.2, 0.9, 1.0), vec3(1.0, 0.22, 0.8), smoothstep(6.0, 15.0, r));
      return vec3(0.055, 0.03, 0.13) + t * (l * (0.55 + o) + o * 0.13) + t * exp(-pow((r - 6.1) * 1.1, 2.0)) * 0.22;` },
];

// Cambia el mar del mundo que se está viendo. Devuelve { cuadro(t), quitar() }.
export function ponerMar(mundo, id) {
  const d = MARES.find(x => x.id === id), e = mundo.estado, { escena, sol, hemi, playa } = mundo;
  if (!d || !e) return null;
  const g = new THREE.Group(), uT = { value: 0 };
  const k = { g, uT, vivos: [], propios: [], puertos: e.puertos, casillas: e.casillas };
  k.cubos = Array.from({ length: 40 }, (_, i) => lugar(k, i + 660, 6.8, 14, 1.2));
  const piso = crearPiso(d, uT);
  g.add(piso);
  d.vida(k);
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
  return {
    id, niebla: d.niebla,
    alcance(cerca, lejos) { piso.material.uniforms.uNiebla.value.set(cerca, lejos); },
    cuadro(t) {
      uT.value = t;
      for (const f of k.vivos) f(t);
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
