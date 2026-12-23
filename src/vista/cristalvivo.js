// Cristales mágicos: prismas facetados con la luz atrapada adentro, y las vetas del suelo que se la llevan de un racimo al otro.
// Todo se calcula en el shader a partir de uT; el pulso sale del racimo grande y va encendiendo a los demás.

import * as THREE from 'three';
import { RUIDO } from './lavaviva.js';

const TAU = Math.PI * 2;
export const relojCristal = () => ({ uT: { value: 0 } });
// El pulso: cada 4,5 segundos sale una onda de luz del centro. d es la distancia al racimo grande.
const PULSO = 'float pulso(float d){ float w = fract(uT / 4.5) * 2.6 - 0.25; return smoothstep(0.34, 0.0, abs(w - d)); }';

// Un prisma de seis caras, con la punta corrida como en el cuarzo. Queda en pos, tinte (color) y dato (altura 0..1, semilla, distancia).
function prisma(sale, { x = 0, z = 0, r, h, giro = 0, rx = 0, rz = 0, color, semilla, lejos }) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(1, 1, 1)), v = new THREE.Vector3(), c = new THREE.Color(color);
  const anillo = (rr, y, cae = 0) => Array.from({ length: 6 }, (_, i) => { const a = giro + (i / 6) * TAU, k = 1 + Math.sin(i * 2.4 + semilla) * 0.12; return [Math.cos(a) * rr * k, y - cae * (0.5 + 0.5 * Math.sin(a * 1 + semilla * 3)), Math.sin(a) * rr * k]; });
  const abajo = anillo(r * 0.8, -0.02), medio = anillo(r, h * 0.76, h * 0.12), punta = [Math.cos(semilla) * r * 0.3, h, Math.sin(semilla) * r * 0.3];
  const tri = (...ps) => { for (const p of ps) { v.set(...p).applyMatrix4(m); sale.pos.push(v.x, v.y, v.z); sale.col.push(c.r, c.g, c.b); sale.dato.push(Math.max(0, p[1] / h), semilla, lejos); } };
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tri(abajo[i], medio[i], medio[j]); tri(abajo[i], medio[j], abajo[j]); tri(medio[i], punta, medio[j]); }
}
const mallaDe = (sale, u) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(sale.pos, 3)); g.setAttribute('tinte', new THREE.Float32BufferAttribute(sale.col, 3)); g.setAttribute('dato', new THREE.Float32BufferAttribute(sale.dato, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 tinte; attribute vec3 dato; varying vec3 vC, vD, vV, vO; void main(){ vC = pow(tinte, vec3(0.4545)); vD = dato; vO = position; vec4 p = modelViewMatrix * vec4(position, 1.0); vV = p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec3 vC, vD, vV, vO; uniform float uT; ${RUIDO} ${PULSO}
      void main(){ vec3 m = normalize(cross(dFdx(vV), dFdy(vV))), mira = normalize(-vV); if (dot(m, mira) < 0.0) m = -m;
        float luz = max(0.0, dot(m, normalize(vec3(0.4, 0.8, 0.45)))), borde = pow(1.0 - max(0.0, dot(m, mira)), 2.5), y = vD.x, p = pulso(vD.z);
        // Fracturas y nubes adentro: se corren con la mirada, como si estuvieran más hondo.
        vec3 hondo = vO * 9.0 + mira * 0.9; float nube = f3(hondo.xy + hondo.z * 0.7 + vD.y), veta = smoothstep(0.08, 0.0, abs(fract(hondo.y * 0.55 + hondo.x * 0.35 + nube * 0.8 + vD.y) - 0.5));
        float nucleo = smoothstep(0.95, 0.0, y) * (0.55 + 0.2 * sin(uT * 1.4 + vD.y * 2.0));
        vec3 c = vC * (0.46 + 0.62 * luz) + vC * nucleo * 0.5;
        c = mix(c, vC * 0.45 + 0.52, clamp(borde * 0.6 + smoothstep(0.62, 1.05, y) * 0.42 * (0.4 + luz) + veta * 0.22, 0.0, 1.0));
        float sube = fract(uT * 0.28 + vD.y * 0.37); c += (vC * 0.6 + 0.3) * smoothstep(0.13, 0.0, abs(y - sube * 1.5 + 0.2)) * 0.4;
        c += (vC * 0.55 + 0.25) * p * (0.5 + 0.5 * nube); c += pow(max(0.0, dot(reflect(-mira, m), normalize(vec3(0.35, 0.8, 0.5)))), 22.0) * 0.8;
        gl_FragColor = vec4(c, 1.0); }` }));
  m.userData.suelto = true; m.castShadow = true;
  return m;
};

// Un racimo: uno grande al medio y los demás abriéndose alrededor, cada vez más bajos y acostados.
export function racimoCristal(u, { alto = 0.4, n = 9, colores, semilla = 1, lejos = 0, ancho = 0.17 }) {
  const sale = { pos: [], col: [], dato: [] };
  prisma(sale, { r: alto * ancho, h: alto, giro: semilla, rx: 0.05, rz: Math.sin(semilla * 5) * 0.08, color: colores[0], semilla, lejos });
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + semilla, f = i / n, t = alto * (0.74 - f * 0.42) * (0.9 + 0.2 * Math.sin(i * 5 + semilla)), cae = 0.24 + f * 0.62, d = alto * (0.13 + f * 0.16);
    prisma(sale, { x: Math.cos(a) * d, z: Math.sin(a) * d, r: t * ancho * 0.95, h: t, giro: i, rx: Math.sin(a) * cae, rz: -Math.cos(a) * cae, color: colores[i % colores.length], semilla: semilla + i * 1.7, lejos });
  }
  return mallaDe(sale, u);
}
// Astilla suelta, con punta de los dos lados: para que flote.
export function astillaCristal(u, alto, color, semilla) {
  const sale = { pos: [], col: [], dato: [] };
  prisma(sale, { r: alto * 0.2, h: alto * 0.6, color, semilla, lejos: 0 }); prisma(sale, { r: alto * 0.2, h: alto * 0.4, rx: Math.PI, color, semilla, lejos: 0 });
  return mallaDe(sale, u);
}
// Vetas en el suelo: grietas encendidas que salen del centro hacia cada racimo, con la luz corriendo hacia afuera.
export function vetasCristal(u, centro, puntas, colores) {
  const pts = puntas.map(p => new THREE.Vector2(p[0], p[1])), cs = puntas.map((_, i) => { const c = new THREE.Color(colores[i % colores.length]).convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); });
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.84, 6, Math.PI / 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u, uP: { value: pts }, uCo: { value: cs }, uO: { value: new THREE.Vector2(...centro) } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 p; uniform float uT; uniform vec2 uO, uP[${pts.length}]; uniform vec3 uCo[${pts.length}]; ${RUIDO} ${PULSO}
      void main(){ vec2 q = p + 0.09 * vec2(n(p * 7.0) - 0.5, n(p * 7.0 + 20.0) - 0.5) + 0.03 * vec2(n(p * 24.0) - 0.5, n(p * 24.0 + 9.0) - 0.5); vec3 c = vec3(0.0); float o = 0.0;
        for (int i = 0; i < ${pts.length}; i++) { vec2 v = uP[i] - uO; float l = length(v), t = clamp(dot(q - uO, v) / (l * l), 0.0, 1.0), d = length(q - uO - v * t), an = 0.02 * (1.0 - t * 0.55);
          float k = smoothstep(an, an * 0.35, d), hal = smoothstep(0.13, 0.0, d) * 0.3, co = 0.55 + 0.25 * sin(t * 26.0 - uT * 4.0 + float(i)) + pulso(t * l) * 0.9;
          c = max(c, uCo[i] * (k + hal) * co + k * 0.35 * co); o = max(o, max(k, hal * 1.4)); float w = smoothstep(0.2, 0.0, length(p - uP[i])); c = max(c, uCo[i] * w * (0.45 + 0.6 * pulso(l))); o = max(o, w * 0.6); }
        float w0 = smoothstep(0.42, 0.05, length(p - uO)); c = max(c, uCo[0] * w0 * (0.55 + 0.4 * pulso(0.0))); o = max(o, w0 * 0.65);
        o = min(1.0, o); gl_FragColor = vec4(c / max(o, 0.02), o); }` }));
  m.userData.suelto = true; m.renderOrder = 1;
  // Una ciudad vecina puede correr o sacar un racimo: las vetas van a donde quedó.
  m.userData.seguir = (origen, racimos) => { m.material.uniforms.uO.value.set(origen.position.x, origen.position.z); racimos.forEach((r, i) => (r.parent ? pts[i].set(r.position.x, r.position.z) : pts[i].set(origen.position.x + 0.02, origen.position.z + 0.1))); };
  return m;
}
