// La cara del hongo gigante: ojos grandes con párpados de carne, el ceño en pliegues y una boca ancha de labios gruesos con colmillos.

import * as THREE from 'three';
import { pintada, tubo, unir } from './formas.js';
import { TAU, destello, encendido } from './secuencias-base.js';
import { sr } from './mares.js';

// Contorno del tallo: [radio, altura]. La cara se apoya sobre él.
export const TALLO = [[2.75, -1.6], [2.5, -0.4], [2.28, 0.6], [2.2, 1.5], [2.14, 2.4], [1.95, 3.3], [1.6, 4.2], [1.3, 5.2]];
const radio = y => { let i = 0; while (i < TALLO.length - 2 && y > TALLO[i + 1][1]) i++; const [a, b] = TALLO[i], [c, d] = TALLO[i + 1]; return a + (c - a) * Math.min(1, Math.max(0, (y - b) / (d - b))); };
// Un punto sobre el tallo: x se mide a lo largo de la curva, y d es cuánto sobresale.
const piel = (x, y, d = 0) => { const r = radio(y), a = x / r; return [Math.sin(a) * (r + d), y, Math.cos(a) * (r + d)]; };

export function caraHongo(k, padre) {
  const g = new THREE.Group(); padre.add(g); const uB = { uBoca: { value: 0 }, uLuz: { value: 0 } };
  const carne = encendido(k, { color: 0xffffff, vertexColors: true, roughness: 0.75 }, uB, { forma: 'transformed.y -= uBoca * uv.x;', color: 'diffuseColor.rgb *= 0.85 + 0.55 * f3(vP * 3.0);' });
  const CLARA = 0xb3a67c, MEDIA = 0x8f8160, HONDA = 0x5e5238, MARFIL = 0xf0e6c4, MUSGO = 0x6a8a2c, P = [];
  const m = x => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / 1.62, 2.4)), 0.8), arriba = x => 1.5 - 0.2 * x * x + 0.1 * Math.cos(x * 4.2), pliegue = (pts, a, color, mueve = 0) => P.push(pintada(tubo(pts.map(p => piel(...p)), u => a * (0.25 + 0.75 * Math.sin(Math.min(1, Math.max(0, u)) * Math.PI)), 16, 8), color, mueve));
  const X = Array.from({ length: 13 }, (_, i) => -1.62 + i / 12 * 3.24);
  // Labios: el de arriba queda quieto y el de abajo baja con la mandíbula.
  const labio = (y, r) => tubo(X.map(x => piel(x, y(x), 0.04)), u => r * (0.45 + 0.55 * Math.sin(u * Math.PI)), 34, 9), enX = (a, b, c) => Math.atan2(a, c) * radio(b);
  P.push(pintada(labio(x => arriba(x) + 0.14, 0.22), CLARA), pintada(labio(x => arriba(x) - 0.2, 0.25), CLARA, (a, b, c) => m(enX(a, b, c))));
  pliegue([[-1.5, 1.95], [-0.8, 2.02], [0, 1.9], [0.8, 2.02], [1.5, 1.95]].map(p => [...p, -0.02]), 0.13, MEDIA); pliegue([[-1.2, 0.72, 0], [-0.5, 0.52, 0.04], [0.5, 0.52, 0.04], [1.2, 0.72, 0]], 0.17, MEDIA, 0.55);
  // Cachetes: pliegues que bajan del ojo y rodean la boca.
  for (const l of [1, -1]) { pliegue([[l * 1.05, 2.32, -0.02], [l * 1.7, 2.0, 0.02], [l * 1.98, 1.35, 0.02], [l * 1.75, 0.6, 0]], 0.2, MEDIA); pliegue([[l * 1.6, 2.5, -0.04], [l * 2.15, 2.0, 0], [l * 2.4, 1.2, 0]], 0.15, HONDA); }
  // Dientes gastados, desparejos, y dos colmillos que suben desde abajo.
  const diente = (x, y, h, r, mueve) => { const a = piel(x, y, 0), b = piel(x * 1.01, y + h * 0.55, 0.06), c = piel(x * 0.98, y + h, 0.03); P.push(pintada(tubo([a, b, c], u => r * (1 - u * 0.72), 5, 6), MARFIL, mueve)); };
  [-1.12, -0.74, -0.33, 0.12, 0.52, 0.95].forEach((x, i) => diente(x, arriba(x) + 0.02, -(0.24 + sr(i, 3) * 0.2) * (0.5 + 0.5 * m(x)), 0.125, 0)); [-0.62, -0.2, 0.3, 0.68].forEach((x, i) => diente(x, arriba(x) - 0.1, 0.2 + sr(i, 5) * 0.14, 0.12, m(x)));
  for (const l of [1, -1]) P.push(pintada(tubo([piel(l * 1.0, arriba(1) - 0.2, 0.06), piel(l * 1.12, arriba(1) + 0.2, 0.3), piel(l * 1.1, arriba(1) + 0.72, 0.3)], u => 0.17 * (1 - u * 0.9), 9, 8), MARFIL, m(1)));
  // Barba de raíces y musgo que cuelga de la mandíbula.
  for (let i = 0; i < 19; i++) { const x = -1.35 + i / 18 * 2.7, l = 0.5 + sr(i, 6) * 0.95 * m(x), q = arriba(x) - 0.36; P.push(pintada(tubo([piel(x, q, 0.1), piel(x + 0.05, q - l * 0.5, 0.24), piel(x + (sr(i) - 0.5) * 0.3, q - l, 0.2)], u => 0.075 * (1 - u * 0.85), 7, 5), i % 3 ? HONDA : MUSGO, m(x))); }
  // Ceño: dos rebordes gruesos que se juntan bajos en el medio, con arrugas arriba.
  for (const l of [1, -1]) { P.push(pintada(tubo([piel(l * 0.12, 2.72, 0.02), piel(l * 0.55, 3.0, 0.24), piel(l * 1.1, 3.38, 0.24), piel(l * 1.62, 3.42, 0.02)], u => 0.12 + 0.2 * Math.sin(Math.min(1, u * 1.1) * Math.PI), 16, 9), CLARA)); pliegue([[l * 0.1, 3.05, -0.02], [l * 0.55, 3.38, 0.02], [l * 1.15, 3.72, 0]], 0.13, MEDIA); }
  pliegue([[-0.14, 2.62, 0], [0, 3.0, 0.03], [-0.04, 3.4, -0.02]], 0.12, MEDIA);
  // Verrugas.
  for (let i = 0; i < 12; i++) { const l = i % 2 ? 1 : -1, [x, y, z] = piel(l * (1.75 + sr(i) * 0.7), 0.7 + sr(i, 2) * 2.6, 0.02); P.push(pintada(new THREE.IcosahedronGeometry(0.08 + sr(i, 3) * 0.09, 1).translate(x, y, z), MEDIA)); }
  const cuerpo = new THREE.Mesh(unir(P), carne); cuerpo.castShadow = cuerpo.receiveShadow = true; g.add(cuerpo);
  // El hueco de la boca: negro en los bordes y con una luz verde en la garganta.
  const FX = 24, FY = 6, pos = [], uv = [], idx = []; for (let i = 0; i <= FX; i++) for (let j = 0; j <= FY; j++) { const x = -1.6 + i / FX * 3.2, v = j / FY; pos.push(...piel(x, arriba(x) + 0.12 - v * 0.3, 0.015)); uv.push(v * m(x), m(x) * Math.sin(v * Math.PI)); if (i < FX && j < FY) { const o = i * (FY + 1) + j; idx.push(o, o + 1, o + FY + 1, o + 1, o + FY + 2, o + FY + 1); } }
  const hueco = new THREE.BufferGeometry(); hueco.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hueco.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); hueco.setIndex(idx);
  const garganta = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...uB, uT: k.uT }, vertexShader: 'varying vec2 v; uniform float uBoca; void main(){ v = uv; vec3 p = position; p.y -= uBoca * uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: 'varying vec2 v; uniform float uLuz, uT; void main(){ float h = smoothstep(0.45, 1.0, v.y); gl_FragColor = vec4(mix(vec3(0.02, 0.022, 0.012), vec3(0.42, 0.85, 0.16), h * (0.12 + uLuz * 0.75) * (0.85 + 0.15 * sin(uT * 7.0))), 1.0); }' });
  k.propios.push(garganta); g.add(new THREE.Mesh(hueco, garganta));
  // Ojos: globo ámbar, iris que brilla, pupila rasgada y párpados que se cierran.
  const de = (color, o) => { const q = new THREE.MeshStandardMaterial({ color, roughness: 0.35, ...o }); k.propios.push(q); return q; }, globo = de(0xe0a020, { emissive: 0xd88a08, emissiveIntensity: 0.55 }), iris = de(0xd8ff4a, { emissive: 0xb8f020, emissiveIntensity: 1 }), negro = new THREE.MeshBasicMaterial({ color: 0x070803 }), blanco = new THREE.MeshBasicMaterial({ color: 0xffffff }), parpado = encendido(k, { color: MEDIA, side: THREE.DoubleSide, roughness: 0.75 }, {}, { color: 'diffuseColor.rgb *= 0.7 + 0.5 * f3(vP * 5.0);' }); k.propios.push(negro, blanco);
  const ojos = [1, -1].map(l => {
    const q = new THREE.Group(), [x, y, z] = piel(l * 0.86, 2.72, -0.1), mete = (geo, mat, padre = q) => { const o = new THREE.Mesh(geo, mat); padre.add(o); return o; }; q.position.set(x, y, z); q.rotation.set(-0.08, l * 0.36, l * 0.2, 'YXZ'); q.scale.set(1.12, 0.92, 0.85); g.add(q);
    mete(new THREE.SphereGeometry(0.6, 22, 14).scale(1, 0.9, 0.42), negro); mete(new THREE.SphereGeometry(0.5, 24, 18), globo);
    const mira = new THREE.Group(); q.add(mira); mete(new THREE.SphereGeometry(0.505, 24, 8, 0, TAU, 0, 0.62).rotateX(Math.PI / 2), iris, mira); mete(new THREE.SphereGeometry(0.512, 20, 8, 0, TAU, 0, 0.5).rotateX(Math.PI / 2).scale(0.34, 1, 1), negro, mira); const b = mete(new THREE.SphereGeometry(0.06, 8, 6), blanco, mira); b.position.set(0.13, 0.17, 0.48);
    const tapa = mete(new THREE.SphereGeometry(0.56, 24, 10, 0, TAU, 0, Math.PI / 2), parpado), base = mete(new THREE.SphereGeometry(0.56, 24, 10, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI), parpado);
    for (const [padre2, a] of [[tapa, 0.06], [base, 0.05]]) mete(new THREE.TorusGeometry(0.555, a, 7, 30).rotateX(Math.PI / 2), parpado, padre2);
    const brillo = destello(k, 0xd8ff5a, q); brillo.position.z = 0.75; return { mira, tapa, base, brillo };
  });
  return {
    g,
    // boca: de 0 a 1, cuánto la abre. luz: brillo de la garganta y los ojos. abre: cuánto abre los ojos.
    cuadro(t, { boca, luz, abre, vista = 0 }) {
      const cierra = t % 5.3 < 0.18 ? Math.sin(t % 5.3 / 0.18 * Math.PI) : 0, q = abre * (1 - cierra); uB.uBoca.value = 0.05 + boca * 0.82; uB.uLuz.value = luz; iris.emissiveIntensity = 0.8 + luz * 0.7;
      for (const { mira, tapa, base, brillo } of ojos) { mira.rotation.set(0.16 + Math.sin(t * 0.37) * 0.05, vista + Math.sin(t * 0.5) * 0.12, 0); tapa.rotation.x = 1.02 - q * 1.02; base.rotation.x = -0.55 + q * 0.12; brillo.pon((0.16 + luz * 0.28) * q, 1.5 + luz); }
    },
  };
}
