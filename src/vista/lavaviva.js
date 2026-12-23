// Lava que corre de verdad: placas de costra que se abren, se arrastran y dejan ver el metal fundido.
// La usan los hexágonos volcánicos y el dado de lava. Todo se calcula en el shader, a partir de uT.

import * as THREE from 'three';

export const RUIDO = `
float h(vec2 p){ p = mod(p, 289.0); return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
float f3(vec2 p){ return n(p) * 0.55 + n(p * 2.1 + 7.7) * 0.3 + n(p * 4.3 + 3.1) * 0.15; }
vec2 celdas(vec2 p, float t){ vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), q = i + g;
    vec2 o = 0.5 + 0.4 * sin(t + 6.283 * vec2(h(q), h(q + 41.3))); float d = length(g + o - f);
    if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return vec2(a, b); }
// De costra fría (0) a metal casi blanco (1).
vec3 calor(float t){ vec3 c = mix(vec3(0.1, 0.045, 0.04), vec3(0.46, 0.06, 0.015), smoothstep(0.0, 0.3, t));
  c = mix(c, vec3(0.97, 0.3, 0.02), smoothstep(0.25, 0.52, t)); c = mix(c, vec3(1.0, 0.7, 0.14), smoothstep(0.5, 0.8, t));
  return mix(c, vec3(1.0, 0.96, 0.66), smoothstep(0.8, 1.08, t)); }
`;
const FLUJO = `${RUIDO}
uniform float uT, uK, uE;
varying vec2 vU; varying vec2 vP;
float capa(vec2 p){ vec2 w = p + 0.55 * vec2(n(p * 1.3 + 5.0), n(p * 1.3 + 31.0)); vec2 c = celdas(w, uT * 0.35);
  return smoothstep(0.34, 0.02, c.y - c.x) * 0.62 + f3(p * 1.7 - uT * 0.12) * 0.42; }
// Arrastra el dibujo en la dirección v sin que se estire nunca: dos copias desfasadas que se van relevando.
float corre(vec2 p, vec2 v){ float a = fract(uT * 0.3), b = fract(a + 0.5);
  return mix(capa(p - v * (a - 0.5)), capa(p + 13.7 - v * (b - 0.5)), abs(a * 2.0 - 1.0)); }
`;
const VERT = 'varying vec2 vU; varying vec2 vP; void main(){ vU = uv; vP = EJES; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

function material(fragmentShader, uniforms, { ejes = 'position.xz', ...o } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT.replace('EJES', ejes), fragmentShader: FLUJO + fragmentShader,
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uE: { value: 0 }, ...uniforms }, side: THREE.DoubleSide, ...o,
  });
}
const suelta = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.userData.suelto = true; return m; };
// Las piezas de una misma escena comparten el reloj: { uT, uE }. uE es la fuerza de la erupción, de 0 a 1.
export const relojLava = () => ({ uT: { value: 0 }, uE: { value: 0 } });

// Charco: la lava brota en el medio, las placas se alejan girando y se hunden, ya oscuras, contra la orilla.
export function charcoLava(r, u = {}, { semilla = 0, escala = 13, parado = false } = {}) {
  const geo = new THREE.CircleGeometry(r, 48), p = geo.attributes.position;
  for (let i = 1; i < p.count; i++) {
    const a = Math.atan2(p.getY(i), p.getX(i)), s = 1 + Math.sin(a * 3 + semilla) * 0.05 + Math.sin(a * 5 + semilla * 2.3) * 0.035;
    p.setXY(i, p.getX(i) * s, p.getY(i) * s);
  }
  if (!parado) geo.rotateX(-Math.PI / 2);
  return suelta(geo, material(`uniform float uS, uEsc;
    void main(){ vec2 q = vU * 2.0 - 1.0; float d = length(q); vec2 dir = q / max(d, 0.001);
      vec2 v = dir * (0.9 + 0.5 * d) + vec2(-dir.y, dir.x) * (n(vec2(uS, uT * 0.2)) * 1.6 - 0.4);
      float t = corre(vP * uEsc + uS * 7.0, v * smoothstep(0.0, 0.25, d) * 1.5);
      float brota = smoothstep(0.55, 0.0, length(q - 0.22 * vec2(sin(uT * 0.5 + uS), cos(uT * 0.4 + uS * 2.0))));
      t = t * (1.0 - 0.3 * brota) + brota * (0.45 + 0.12 * sin(uT * 2.2 + uS)) + uE * 0.22 + uK * 0.25;
      t -= smoothstep(0.62, 1.0, d + n(vP * uEsc * 1.6 + uS) * 0.24) * (0.42 - uE * 0.15);
      gl_FragColor = vec4(calor(t), 1.0); }`, { uS: { value: semilla }, uEsc: { value: escala }, ...u }, { ejes: parado ? 'position.xy' : undefined }));
}

// Colada: una cinta que sigue la superficie punto(u, s), con u a lo largo y s de -1 a 1 a lo ancho.
// En el medio corre rápido y en los bordes se enfría; cada tanto baja una oleada más caliente.
export function coladaLava(punto, largo, ancho, u = {}, { tramos = 26, semilla = 0, avance = null, brillo = 0 } = {}) {
  const A = 6, pos = [], uv = [], idx = [];
  for (let i = 0; i <= tramos; i++) for (let j = 0; j <= A; j++) { pos.push(...punto(i / tramos, (j / A) * 2 - 1)); uv.push(j / A, i / tramos); }
  for (let i = 0; i < tramos; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + A + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const m = suelta(geo, material(`uniform float uS, uL, uW, uAv, uB;
    void main(){ float s = vU.x * 2.0 - 1.0, l = vU.y * uL; float orilla = abs(s) + (n(vec2(l * 16.0, uS + s * 2.0)) - 0.5) * 0.42;
      float punta = uAv - vU.y - s * s * 0.07; if (orilla > 0.93 || punta < 0.0) discard;
      float t = corre(vec2(s * uW * 9.0 + uS * 5.0, l * 11.0), vec2(0.0, 3.4 * (1.0 - s * s * 0.75)));
      float ola = fract(vU.y * 0.9 - uT * 0.24 + uS * 0.37); ola = smoothstep(0.0, 0.12, ola) * smoothstep(0.42, 0.12, ola);
      t = uB + t * 0.8 + 0.3 * (1.0 - s * s) + ola * (0.24 + uE * 0.3) + uE * 0.15 - vU.y * 0.16 - smoothstep(0.5, 0.95, orilla) * 0.42;
      if (uAv < 1.0) t += smoothstep(0.14, 0.0, punta) * 0.4;
      gl_FragColor = vec4(calor(t), 1.0); }`, { uS: { value: semilla }, uL: { value: largo }, uW: { value: ancho }, uAv: avance || { value: 2 }, uB: { value: brillo }, ...u }));
  m.frustumCulled = false;
  return m;
}

// Resplandor sobre lo que rodea a la lava.
export function brilloLava(r, u = {}, { fuerza = 0.5 } = {}) {
  const m = suelta(new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2), material(`uniform float uF;
    void main(){ float d = length(vU * 2.0 - 1.0); float b = min(1.0, pow(max(0.0, 1.0 - d), 1.7) * uF * (0.82 + 0.18 * sin(uT * 3.1) * sin(uT * 1.7) + uE * 0.7)); gl_FragColor = vec4(1.0, 0.33, 0.06, b); }`,
  { uF: { value: fuerza }, ...u }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.renderOrder = 2;
  return m;
}
