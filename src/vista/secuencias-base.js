// Lo común a las secuencias por fases de los mapas: el reloj de las cuatro fases, las chispas, los rayos y los materiales que brillan por partes.
// Cada mapa cuenta su historia en secuencias.js como una función de q: cuántos segundos lleva cada fase. Así cualquiera se puede ver suelta y arranca bien.

import * as THREE from 'three';
import { RUIDO } from './planeta.js';
import { sr } from './mares.js';

export const TAU = Math.PI * 2;
export const s = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mezcla = (a, b, u) => a + (b - a) * u;
// Sube en a, se mantiene y baja en b.
export const pulso = (x, a, b, borde = 0.5) => s(x, a, a + borde) * (1 - s(x, b - borde, b));
const CALMO = matchMedia('(prefers-reduced-motion: reduce)');

// Material común con zonas pintadas o encendidas por código. u: números que cambian; vP es el punto de la pieza, antes de moverla.
export function encendido(k, base, u, { color = '', brillo = '', forma = '', decl: mas = '', datos = '' } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true, ...base });
  const decl = `uniform float uT; ${Object.keys(u).map(n => `uniform float ${n};`).join(' ')} varying vec3 vP; ${mas}\n${RUIDO}`;
  m.onBeforeCompile = p => {
    Object.assign(p.uniforms, u, { uT: k.uT });
    p.vertexShader = p.vertexShader.replace('#include <common>', `#include <common>\n${datos}\n${decl}`).replace('#include <begin_vertex>', `vP = position; vec3 transformed = position; ${forma}`);
    p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>\n${decl}`).replace('#include <color_fragment>', `#include <color_fragment>\n${color}`).replace('#include <emissivemap_fragment>', brillo);
  };
  m.customProgramCacheKey = () => mas + forma + color + brillo;
  k.propios.push(m);
  return m;
}
// Humo, polvo o niebla: esferas que se deshacen hacia el borde, sin contorno.
export function bruma(k, color, opacity, mas = {}) {
  const m = new THREE.MeshStandardMaterial({ color, transparent: true, opacity, depthWrite: false, roughness: 1, ...mas });
  m.onBeforeCompile = p => { p.fragmentShader = p.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= pow(abs(dot(normal, normalize(vViewPosition))), 1.7);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'bruma'; k.propios.push(m); return m;
}
// Mancha plana sobre el piso, pintada por código: "o" es cuánto tapa y "c" el color; p va de -1 a 1.
export function mancha(k, tam, u, codigo, mas = {}) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u, uT: k.uT }, vertexShader: 'varying vec2 p; void main(){ p = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; ${Object.keys(u).map(n => `uniform float ${n};`).join(' ')} varying vec2 p; ${RUIDO}\nvoid main(){ vec3 c = vec3(1.0); float o = 0.0; ${codigo} gl_FragColor = vec4(c, o); }`, ...mas });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(tam * 2, tam * 2).rotateX(-Math.PI / 2), m); k.propios.push(m); k.g.add(q); return q;
}
// n copias que solo se calculan cuando se ven. Devuelve f(visible).
export function copias(k, geo, m, n, fn, padre = k.g) {
  const q = new THREE.InstancedMesh(geo, m, n), o = new THREE.Object3D(); q.frustumCulled = false; q.visible = false; k.propios.push(geo); padre.add(q);
  const f = si => { q.visible = !!si; if (!si) return; for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0, 'XYZ'); o.scale.setScalar(1); fn(o, i); o.updateMatrix(); q.setMatrixAt(i, o.matrix); } q.instanceMatrix.needsUpdate = true; };
  f.malla = q; return f;
}
export const nada = o => o.scale.setScalar(0.0001);
// Resplandor que siempre mira a la cámara.
let fulgor = null;
export function destello(k, color, padre = k.g) {
  if (!fulgor) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [p, a] of [[0, 1], [0.12, 0.72], [0.3, 0.3], [0.6, 0.07], [1, 0]]) r.addColorStop(p, `rgba(255,255,255,${a})`); x.fillStyle = r; x.fillRect(0, 0, 128, 128); fulgor = new THREE.CanvasTexture(c); }
  const m = new THREE.SpriteMaterial({ map: fulgor, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), q = new THREE.Sprite(m); k.propios.push(m); padre.add(q);
  q.pon = (o, tam) => { q.visible = o > 0.005; m.opacity = o; if (tam) q.scale.setScalar(tam); }; q.pon(0); return q;
}
// Relámpagos quebrados: lanza(x, y, z, largo) y se apagan solos.
export function relampagos(k, color, n = 5) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); k.propios.push(m);
  const L = Array.from({ length: n }, (_, j) => {
    const pos = [], tramo = (x, y, z, hasta, g, sem) => { let i = 0; while (y > hasta) { const X = x + (sr(sem + i, 2) - 0.5) * 0.24, Y = y - 0.06 - sr(sem + i, 3) * 0.07, Z = z + (sr(sem + i, 4) - 0.5) * 0.24, w = g * (0.4 + 0.6 * (y - hasta)); for (const [a, b] of [[w, 0], [0, w]]) pos.push(x - a, y, z - b, x + a, y, z + b, X - a, Y, Z - b, X - a, Y, Z - b, x + a, y, z + b, X + a, Y, Z + b); if (g > 0.01 && sr(sem + i, 5) > 0.72) tramo(X, Y, Z, Y - 0.3, g * 0.5, sem + i * 7 + 50); x = X; y = Y; z = Z; i++; } };
    tramo(0, 0, 0, -1, 0.016, j * 100); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const q = new THREE.Mesh(geo, m); q.visible = false; q.frustumCulled = false; k.g.add(q); return { q, t: 9 };
  }); let v = 0;
  return { lanza(x, y, z, largo) { const r = L[v++ % n]; r.t = 0; r.q.position.set(x, y, z); r.q.scale.setScalar(largo); r.q.rotation.y = v * 1.7; }, cuadro(dt) { for (const r of L) { r.t += dt; r.q.visible = r.t < 0.3 && (CALMO.matches || r.t < 0.1 || r.t > 0.15); } } };
}

export function historia(k, FASES, { foco, alto = 2.4, lejos = 21, toma = null, tomaAlta = null, cielo = 0x0a0a12, brasa = 0xff8a48, colores = [0xffffff], farol = null, cuadro }) {
  const S = { fase: -1, dano: 0, T: 0, temblor: 0, luz: 0, calor: 0, sombra: 0, giro: 0, onda: 0, cielo: new THREE.Color(cielo), brasa: new THREE.Color(brasa), posicion: new THREE.Vector3(...foco), alto, lejos, toma, tomaAlta, farol, pedida: false, calmo: false, alSonar: () => {} };
  const q = [0, 0, 0, 0]; let hechos = new Set();
  // Chispas, polvo, agua o nieve: saltan(punto, cuántas, velocidad, tamaño, { peso, dir, color }).
  const N = 260, P = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), d: new THREE.Vector3(), t: 9, vida: 1, s: 0, peso: 0 })), im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), N), o = new THREE.Object3D(), tono = new THREE.Color(); let np = 0, vivas = false;
  im.frustumCulled = false; im.visible = false; for (let i = 0; i < N; i++) im.setColorAt(i, tono.set(colores[i % colores.length])); k.g.add(im); k.propios.push(im.geometry, im.material);
  S.saltan = (p, n, vel, tam, { peso = 6, dir = [0, 1, 0], abre = 1, color = null } = {}) => { vivas = true; for (let i = 0; i < n; i++) { const j = np++ % N, c = P[j]; c.p.set(p[0], p[1], p[2]); c.d.set((Math.random() - 0.5) * 2 * abre + dir[0], (Math.random() - 0.5) * abre + dir[1], (Math.random() - 0.5) * 2 * abre + dir[2]).multiplyScalar(vel * (0.4 + Math.random() * 0.8)); c.t = 0; c.vida = 0.9 + Math.random() * 1.3; c.s = tam * (0.4 + Math.random()); c.peso = peso; im.setColorAt(j, tono.set(color === null ? colores[j % colores.length] : color)); } im.instanceColor.needsUpdate = true; };
  // Lo que pasa una sola vez, en tal segundo de tal fase.
  S.en = (f, seg, fn) => { const c = `${f}:${seg}`; if (S.fase === f && S.T >= seg && !hechos.has(c)) { hechos.add(c); fn(); } };
  S.suena = (f, seg, que) => S.en(f, seg, () => S.alSonar(que));
  S.tiembla = v => { S.temblor = Math.max(S.temblor, v); };
  S.ilumina = v => { S.luz = Math.max(S.luz, CALMO.matches ? v * 0.25 : v); };
  const arranca = f => { S.fase = S.dano = f; S.T = 0; S.temblor = S.luz = 0; hechos = new Set(); for (const c of P) c.t = 9; };
  S.ver = f => { S.pedida = true; arranca(f); };
  // hasta: cuántas etapas lleva la partida (lo dice el estado). La que falta se ve una vez; dejar() las da por vistas.
  S.hasta = 0; S.dejar = n => { S.fase = -1; S.dano = n; S.T = 0; S.temblor = S.luz = 0; };
  S.cuadro = (t, dt, sola) => {
    if (S.fase < 0 && sola && !S.pedida && S.dano < S.hasta) arranca(S.dano);
    S.T += dt; S.calmo = CALMO.matches;
    if (S.fase >= 0 && S.T > FASES[S.fase][1]) { S.dano = S.fase + 1; S.fase = -1; }
    for (let i = 0; i < 4; i++) q[i] = i < S.dano ? FASES[i][1] : i === S.fase ? S.T : 0;
    S.temblor = Math.max(0, S.temblor - dt * 0.9); S.luz = Math.max(0, S.luz * (1 - dt * 2.4) - dt * 0.02);
    cuadro(q, t, dt, S);
    im.visible = vivas;
    if (vivas) { vivas = false; P.forEach((c, i) => { c.t += dt; const v = c.t / c.vida; if (v < 1) { vivas = true; c.d.y -= c.peso * dt; c.p.addScaledVector(c.d, dt); o.rotation.set(c.t * 5 + i, c.t * 4, 0); } o.position.copy(c.p); o.scale.setScalar(v < 1 ? c.s * (1 - v * v) : 0.0001); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true; }
  };
  k.secuencia = S;
  return S;
}
