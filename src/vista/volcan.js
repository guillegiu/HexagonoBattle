// El gran volcán: un cono de roca con laderas gastadas por la lluvia, el cráter roto por el frente, un cono chico en la ladera y los cauces por donde baja la lava.

import * as THREE from 'three';
import { capas, ruido } from './formas.js';
import { TAU, encendido } from './secuencias-base.js';

export const VOLCAN = { x: 0, z: -19.5, R: 12.5, H: 10.6, boca: 9.1 };
const { R, H, boca } = VOLCAN, RC = 1.75, sua = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Cauces: ángulo con que salen (el frente es PI / 2), ancho y hasta dónde llegan.
const CAUCES = [[1.62, 0.5, 1], [1.02, 0.34, 1], [2.3, 0.38, 1], [0.35, 0.26, 0.8], [2.95, 0.28, 0.85], [4.3, 0.3, 0.9]];
const vaga = (i, r) => (ruido(r * 0.42 + i * 9.1, i * 3.7) - 0.5) * 1.05 * sua(r, RC, 6);

// Altura y cauce en un punto de la ladera.
export function ladera(r, a) {
  const ca = Math.cos(a), sa = Math.sin(a), x = ca * r, z = sa * r, u = Math.max(0, (r - RC) / (R - RC)), frente = Math.exp(-Math.pow((Math.atan2(Math.sin(a - 1.62), Math.cos(a - 1.62))) / 0.55, 2));
  const borde = H - frente * 1.15 + (ruido(ca * 2.6 + 5, sa * 2.6 + 5) - 0.5) * 1.3 + (ruido(ca * 7, sa * 7, 4) - 0.5) * 0.45;
  let h, cauce = 0, luz = 0.55;
  if (r < RC) h = boca - 0.5 + (borde - boca + 0.5) * Math.pow(r / RC, 5);
  else {
    h = borde * Math.pow(1 - u, 1.9);
    // Barrancos que nacen arriba y se abren hacia abajo, con filos entre medio.
    const medio = Math.pow(Math.sin(Math.min(1, u * 1.12) * Math.PI), 0.8), tuerce = capas(x * 0.22, z * 0.22, 2, 2) * 1.5, filo = q => 1 - Math.abs(ruido(ca * q + tuerce, sa * q + tuerce, q) * 2 - 1);
    const f1 = filo(3.1), f2 = filo(8.3); luz = 0.3 + 0.55 * f1 * f1 + 0.6 * f2 * f2; h += medio * ((f1 - 0.5) * 2.7 + (f2 - 0.5) * 1.25) + (capas(x * 0.85, z * 0.85, 9) - 0.5) * 0.8 * sua(u, 0, 0.15);
    for (let i = 0; i < CAUCES.length; i++) { const [a0, ancho, hasta] = CAUCES[i], d = Math.atan2(Math.sin(a - a0 - vaga(i, r)), Math.cos(a - a0 - vaga(i, r))) * r, w = ancho * (0.75 + u * 1.7) * (0.8 + 0.5 * ruido(r * 1.1, i * 5)), c = Math.exp(-(d * d) / (w * w)) * (1 - sua(u, hasta - 0.12, hasta)); if (c > cauce) cauce = c; }
    h -= cauce * 0.42 * sua(u, 0, 0.1);
    // Un cono chico pegado a la ladera.
    const q = Math.hypot(x - 6.3, z - 3.4); if (q < 2.6) h += Math.pow(1 - q / 2.6, 1.3) * 2.5 - (q < 0.5 ? (0.5 - q) * 2.4 : 0);
  }
  return [h - sua(r, R - 1.6, R) * 0.9 - 0.12, cauce, luz];
}

// La malla se calcula una vez y queda guardada. Va fila por fila, para poder repartirla en varios cuadros.
let malla = null, armando = null;
function* calcular() {
  const A = 190, B = 78, pos = [], uv = [], col = [], idx = [];
  for (let i = 0; i <= B; i++) { yield; const v = i / B, r = v < 0.16 ? v / 0.16 * RC * 1.1 : RC * 1.1 + (R - RC * 1.1) * Math.pow((v - 0.16) / 0.84, 1.25); for (let j = 0; j <= A; j++) { const a = (j % A) / A * TAU, [h, c, l] = ladera(r, a), t = r < RC ? 0 : (capas(Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5, h * 1.5, 2) - 0.4) * 0.3; pos.push(Math.cos(a) * (r + t), h, Math.sin(a) * (r + t)); uv.push(c, r / R); col.push(l, l, l); if (i < B && j < A) { const o = i * (A + 1) + j; idx.push(o, o + 1, o + A + 1, o + 1, o + A + 2, o + A + 1); } } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  malla = geo;
}
// Antes de mostrar el volcán en un equipo lento: lo arma sin trabar lo que se está viendo.
export const prepararVolcan = () => (armando = armando || (async () => {
  const paso = calcular();
  while (!malla) { const de = performance.now(); while (!malla && performance.now() - de < 8) paso.next(); await new Promise(ok => setTimeout(ok, 0)); }
})());

export function crearVolcan(k, padre, u) {
  if (!malla) for (const _ of calcular());
  const geo = malla.clone();
  const roca = encendido(k, { color: 0x4a3d39, roughness: 0.95, vertexColors: true }, u, {
    decl: 'varying vec2 vC;', forma: 'vC = uv;',
    // Capas de ceniza y piedra, óxido cerca del cráter, coladas viejas y negras en los barrancos.
    color: `float gr = f3(vP * 1.3), capa = f3(vec3(vP.x * 0.35, vP.y * 2.6, vP.z * 0.35)); vec3 pie = mix(vec3(0.075, 0.062, 0.062), vec3(0.29, 0.235, 0.215), gr); pie = mix(pie, vec3(0.36, 0.31, 0.29), smoothstep(0.52, 0.72, capa) * 0.55);
      pie = mix(pie, vec3(0.4, 0.15, 0.075), smoothstep(${(H * 0.5).toFixed(1)}, ${(H * 0.95).toFixed(1)}, vP.y + gr * 2.0) * 0.6); pie = mix(pie, vec3(0.045, 0.036, 0.04), smoothstep(0.12, 0.6, vC.x)); pie *= 0.7 + 0.6 * n3(vP * 4.2); pie = mix(pie, vec3(0.2, 0.06, 0.03), smoothstep(1.5, -0.2, vP.y) * 0.6); diffuseColor.rgb = pie * vColor.rgb * 1.15;`,
    // La lava corre por el centro del cauce; hacia los bordes se enfría y se le hacen placas.
    brillo: `float fr = ${H.toFixed(1)} * (1.0 - uRio) - 0.2, baja = smoothstep(fr - 0.15, fr + 0.7, vP.y + (n3(vP * 1.6) - 0.5) * 1.2) * step(0.01, uRio), an = vC.x + (n3(vP * 2.4 + vec3(0.0, uT * 0.5, 0.0)) - 0.5) * 0.3;
      float rio = smoothstep(0.42, 0.72, an) * baja, corre = f3(vec3(vP.x * 1.5, vP.y * 1.1 + uT * 1.25, vP.z * 1.5)), placa = smoothstep(0.44, 0.56, f3(vec3(vP.x * 3.4, vP.y * 2.1 + uT * 0.95, vP.z * 3.4))) * (1.0 - smoothstep(0.75, 1.0, an) * 0.75);
      vec3 calor = mix(vec3(0.8, 0.07, 0.005), vec3(1.0, 0.25, 0.015), smoothstep(0.5, 0.85, an + corre * 0.3)); calor = mix(calor, vec3(1.0, 0.5, 0.07), smoothstep(1.0, 1.35, an + corre * 0.45)); totalEmissiveRadiance += calor * rio * (1.0 - placa * 0.72) * 1.6;
      totalEmissiveRadiance += vec3(0.9, 0.16, 0.02) * baja * smoothstep(0.03, 0.42, vC.x) * (1.0 - rio) * 0.3;
      float gt = abs(n3(vP * vec3(1.7, 0.75, 1.7) + 3.0) * 2.0 - 1.0); totalEmissiveRadiance += vec3(1.0, 0.27, 0.03) * smoothstep(0.045, 0.0, gt) * smoothstep(0.5, 0.66, f3(vP * 0.55 + 11.0)) * max(smoothstep(0.45, 0.2, vC.y), smoothstep(0.75, 0.95, vC.y)) * uGr * (0.75 + 0.35 * sin(uT * 1.7 + vP.y * 2.0));
      float hondo = smoothstep(${(RC / R * 1.02).toFixed(3)}, ${(RC / R * 0.45).toFixed(3)}, vC.y); totalEmissiveRadiance += vec3(1.0, 0.3, 0.04) * hondo * (0.3 + 0.9 * uGr) + vec3(1.0, 0.25, 0.03) * smoothstep(${(RC / R * 1.9).toFixed(3)}, ${(RC / R).toFixed(3)}, vC.y) * uRio * 0.35;` });
  const cerro = new THREE.Mesh(geo, roca); cerro.receiveShadow = true; cerro.castShadow = false; padre.add(cerro);
  // El lago del cráter: lava con costra que se parte.
  const lava = encendido(k, { color: 0x1a0a06 }, u, { brillo: 'float c1 = f3(vec3(vP.xz * 1.7, uT * 0.35)), c2 = abs(n3(vec3(vP.xz * 2.6 + c1 * 1.5, uT * 0.22)) * 2.0 - 1.0); totalEmissiveRadiance += mix(vec3(1.0, 0.72, 0.22), vec3(0.75, 0.1, 0.01), smoothstep(0.05, 0.5, c2)) * (0.75 + uRio * 0.9);' });
  const lago = new THREE.Mesh(new THREE.CircleGeometry(RC * 0.97, 36).rotateX(-Math.PI / 2), lava); lago.position.y = boca; padre.add(lago);
  // Peñascos sueltos por la ladera y al pie.
  const N = 150, piedras = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x2e2624, flatShading: true, roughness: 1 }), N), o = new THREE.Object3D(); k.propios.push(piedras.geometry, piedras.material);
  for (let i = 0; i < N; i++) { const a = i * 2.39996, v = ruido(i * 3.3, 1), r = R * (0.42 + 0.55 * v), [h, c] = ladera(r, a), e = c > 0.25 ? 0.0001 : 0.08 + Math.pow(ruido(i * 7.1, 2), 3) * 0.42; o.position.set(Math.cos(a) * r, h + e * 0.25, Math.sin(a) * r); o.rotation.set(i, i * 2, i * 3); o.scale.set(e * 1.2, e * 0.85, e); o.updateMatrix(); piedras.setMatrixAt(i, o.matrix); }
  padre.add(piedras);
}
