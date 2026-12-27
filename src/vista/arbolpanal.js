// El árbol que crece al lado de la gran flor: tronco viejo con raíces, copa florecida y la rama de la que cuelga el panal.

import * as THREE from 'three';
import { capas, pintada, ruido, tubo, unir } from './formas.js';
import { TAU, encendido } from './secuencias-base.js';

export const ARBOL = { x: -16.4, z: -9.6, piso: -7.5 };
// Dónde cuelga el panal: pegado al tronco, del lado de la isla y de la cámara.
export const PANAL = { x: ARBOL.x + 2.7, y: 6.7, z: ARBOL.z + 2.2, e: 1.3 };

export function crearArbol(k) {
  const g = new THREE.Group(), { x: X, z: Z, piso } = ARBOL; g.position.set(X, piso, Z); k.g.add(g);
  const corteza = encendido(k, { color: 0xffffff, vertexColors: true, roughness: 0.95 }, {}, { color: 'float ve = n3(vec3(vP.x * 3.2, vP.y * 0.55, vP.z * 3.2)), gr = f3(vP * 1.4); diffuseColor.rgb *= 0.5 + 0.75 * ve + 0.25 * gr; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.27, 0.07), smoothstep(0.5, 0.68, f3(vP * 0.7 + 4.0)) * smoothstep(9.0, 0.5, vP.y) * 0.75);' });
  const tono = 0x8a6242, partes = [], ALTO = 17.5;
  // Tronco: se tuerce un poco, con nervios que bajan a las raíces.
  { const t = new THREE.CylinderGeometry(1, 1, ALTO, 34, 30, true).translate(0, ALTO / 2, 0), p = t.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), v = y / ALTO, a = Math.atan2(p.getZ(i), p.getX(i)) + v * 0.7, r = (1.5 + 2.1 * Math.exp(-v * 9) + 0.35 * v) * (1 + (0.1 + 0.28 * Math.exp(-v * 7)) * Math.sin(a * 5 + 1) + (ruido(Math.cos(a) * 2.5 + 4, y * 0.5, Math.sin(a) * 2.5) - 0.5) * 0.3); p.setXYZ(i, Math.cos(a) * r + Math.sin(v * 2.6) * 0.7, y, Math.sin(a) * r - Math.sin(v * 3.1) * 0.5); } t.computeVertexNormals(); partes.push(pintada(t, tono)); }
  const rama = (pts, a, b) => partes.push(pintada(tubo(pts, u => a + (b - a) * u, 14, 9), tono));
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, l = 4.2 + ruido(i * 3.1) * 2.6; rama([[Math.cos(a) * 1.6, 1.9, Math.sin(a) * 1.6], [Math.cos(a) * 3, 0.6, Math.sin(a) * 3], [Math.cos(a + 0.2) * l * 0.85, 0.22, Math.sin(a + 0.2) * l * 0.85], [Math.cos(a + 0.35) * l * 1.15, -0.5, Math.sin(a + 0.35) * l * 1.15]], 0.75, 0.16); }
  // La rama del panal pasa justo por encima de él; las demás sostienen la copa.
  const px = PANAL.x - X, pz = PANAL.z - Z, py = PANAL.y - piso + 0.35;
  rama([[0.3, py - 1.7, 0], [px * 0.5, py - 0.2, pz * 0.45], [px * 1.05, py + 0.12, pz * 1.05], [px * 1.9, py + 0.9, pz * 1.55], [px * 2.7, py + 2.2, pz * 1.8]], 1, 0.22);
  const puntas = [[px * 2.7, py + 2.6, pz * 1.8]];
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.9, l = 4.4 + ruido(i * 5.7) * 2.6, y0 = ALTO * (0.72 + (i % 3) * 0.08), y1 = ALTO + 0.6 + ruido(i * 2.3, 3) * 2.6; rama([[0.5, y0, -0.2], [Math.cos(a) * l * 0.45, y0 + 1.4, Math.sin(a) * l * 0.45], [Math.cos(a) * l, y1, Math.sin(a) * l]], 0.85, 0.2); puntas.push([Math.cos(a) * l, y1, Math.sin(a) * l]); }
  const madera = new THREE.Mesh(unir(partes), corteza); madera.castShadow = madera.receiveShadow = true; g.add(madera);
  // Copa: matas grandes y chicas, más claras arriba, con flores.
  const matas = [[0.4, ALTO + 2.6, 0, 3.7]]; for (const [i, [x, y, z]] of puntas.entries()) { matas.push([x, y + 0.7, z, i ? 2.7 + ruido(i * 9) * 0.8 : 1.7]); for (let j = 0; j < 4; j++) { const a = j * 1.7 + i, e = (i ? 1.5 : 0.95) + ruido(i * 4 + j, 8) * 0.8, d = i ? 2.1 : 1.3; matas.push([x + Math.cos(a) * d, y + 0.4 + (j % 2) * 1.4, z + Math.sin(a) * d, e]); } }
  const hojas = [], claro = new THREE.Color(0xa4d45a), oscuro = new THREE.Color(0x3f7f34), c = new THREE.Color();
  matas.forEach(([x, y, z, e], n) => { const m = new THREE.IcosahedronGeometry(1, e > 2 ? 3 : 2), p = m.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), d = p.getZ(i), q = e * (0.78 + 0.5 * capas(a * 2.1 + n * 3, b * 2.1, d * 2.1, 3)); p.setXYZ(i, x + a * q, y + b * q * 0.78, z + d * q); } m.computeVertexNormals(); const h = pintada(m, 0xffffff), q = h.attributes.position, col = h.attributes.color; for (let i = 0; i < q.count; i += 3) { const v = Math.min(1, Math.max(0, (q.getY(i) - y) / e * 0.6 + 0.45 + (ruido(i * 0.37 + n) - 0.5) * 0.35)); c.lerpColors(oscuro, claro, v); for (let j = 0; j < 3; j++) c.toArray(col.array, (i + j) * 3); } hojas.push(h); });
  const follaje = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 }), copa = new THREE.Mesh(unir(hojas), follaje); copa.castShadow = true; copa.receiveShadow = true; g.add(copa); k.propios.push(follaje);
  const N = 230, flores = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.7 }), N), o = new THREE.Object3D(); k.propios.push(flores.geometry, flores.material);
  for (let i = 0; i < N; i++) { const [x, y, z, e] = matas[i % matas.length], a = i * 2.4, b = -0.35 + ruido(i * 3.9) * 1.5; o.position.set(x + Math.cos(a) * Math.cos(b) * e * 1.08, y + Math.sin(b) * e * 0.86, z + Math.sin(a) * Math.cos(b) * e * 1.08); o.scale.setScalar(0.7 + ruido(i, 4) * 0.9); o.updateMatrix(); flores.setMatrixAt(i, o.matrix); flores.setColorAt(i, c.set([0xffd0e4, 0xffffff, 0xff9cc8][i % 3])); }
  g.add(flores);
  k.vivos.push(t => { copa.position.x = flores.position.x = Math.sin(t * 0.7) * 0.08; copa.rotation.z = flores.rotation.z = Math.sin(t * 0.55) * 0.004; });
  // Donde está el árbol no crecen flores del campo.
  for (const f of k.campo.lista) if (Math.hypot(f.x - X, f.z - Z) < 4.6) f.s = f.h = 0.0001;
}
