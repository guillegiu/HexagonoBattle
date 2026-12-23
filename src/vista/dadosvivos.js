// Los dados temáticos: cada uno con su cuerpo, la figura del 1 y su piso. Los imperios, la calabaza y el cerezo se describen en dadosimperios.js.
// Acá están los de lava y de hielo: el cuerpo se dibuja en el shader, en 3D y sin costuras entre caras.
// Lava: roca partida en placas con metal fundido corriendo por las grietas. Hielo: fracturas y burbujas adentro, a distinta hondura.

import * as THREE from 'three';
import { RUIDO, charcoLava, coladaLava } from './lavaviva.js';
import { COMUN_CUERPO, CUERPO_IMPERIO, FIGURAS_IMPERIO, SUELO_COMUN, SUELO_IMPERIO, llamita, salto, suave } from './dadosimperios.js';

const TAU = Math.PI * 2;
const RUIDO3 = `${RUIDO}
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
vec3 v3(vec3 p){ return vec3(h3(p), h3(p + 19.7), h3(p + 47.3)); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec2 celdas3(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 9.0, b = 9.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 g = vec3(float(x), float(y), float(z));
    float d = length(g + 0.12 + 0.76 * v3(i + g) - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return vec2(a, b); }
uniform float uT, uK, uS; varying vec3 vObj; varying vec3 vVis;
`;
const RELIEVE = `#include <normal_fragment_maps>
  { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
    normal = normalize(abs(det) * normal - sign(det) * (dFdx(alt) * r1 + dFdy(alt) * r2)); }`;

const CUERPO = {
  lava: {
    rug: 0.85,
    color: `vec3 marca = texture2D(map, vMapUv).rgb;
      vec3 q = vObj * 2.3 + 11.0, w = q + 0.45 * vec3(n3(q * 1.9), n3(q * 1.9 + 9.0), n3(q * 1.9 + 23.0));
      vec2 c = celdas3(w); float borde = c.y - c.x, pulso = n3(q * 0.9 + vec3(uT * 0.25, -uT * 0.6, uT * 0.15));
      float abre = 0.07 + 0.13 * pulso + uK * 0.05, grieta = smoothstep(abre, abre * 0.45, borde);
      float corre = n3(w * 3.2 + vec3(uT * 0.5, -uT * 1.3, uT * 0.3)) * 0.6 + n3(w * 7.0 + vec3(-uT * 0.9, uT * 0.7, 0.0)) * 0.4;
      float pip = smoothstep(0.35, 0.6, marca.r), hoyo = smoothstep(0.3, 0.6, marca.g);
      grieta *= 1.0 - hoyo;
      float temp = max(grieta * (0.42 + 0.5 * corre + 0.18 * uK), pip * (0.66 + 0.38 * corre));
      float alt = (smoothstep(0.02, 0.4, borde) * 0.045 + n3(q * 7.0) * 0.012) * (1.0 - hoyo) - pip * 0.02;
      diffuseColor.rgb = mix(vec3(0.035, 0.026, 0.028), vec3(0.15, 0.115, 0.11), n3(q * 5.0)) * (1.0 - hoyo * 0.85);`,
    luz: `totalEmissiveRadiance = pow(calor(temp), vec3(2.2)) * max(grieta, pip) * 1.35 + vec3(0.75, 0.09, 0.008) * pow(smoothstep(0.62, 0.0, borde), 2.0) * (0.16 + 0.5 * pulso + 0.15 * uK) * (1.0 - hoyo);`,
  },
  hielo: {
    rug: 0.12,
    color: `vec3 marca = texture2D(map, vMapUv).rgb;
      float pip = smoothstep(0.35, 0.6, marca.r), hoyo = smoothstep(0.3, 0.6, marca.g), aro = hoyo - pip;
      vec3 dir = -normalize(vVis), adentro = vec3(0.0); float fr = 0.0;
      // Tres capas de fracturas, cada una más adentro: al rodar se corren distinto y se nota el espesor.
      for (int i = 0; i < 3; i++) { float fi = float(i); vec3 P = vObj + dir * (0.02 + 0.17 * fi) + 7.0 * fi + 3.0;
        vec3 Q = P * (1.7 + fi * 0.5); vec2 c = celdas3(Q + 0.3 * n3(Q * 1.7)); float d = c.y - c.x;
        fr += smoothstep(0.075, 0.0, d) * (0.5 - fi * 0.12) + h3(floor(Q) + step(c.x, 0.4)) * 0.05;
        adentro += smoothstep(0.17, 0.05, celdas3(P * 5.5).x) * (0.35 - fi * 0.08); }
      vec3 av = abs(vObj); float canto = av.x + av.y + av.z - max(av.x, max(av.y, av.z)) - min(av.x, min(av.y, av.z));
      float fino = n3(vObj * 26.0) * 0.5 + n3(vObj * 11.0) * 0.5;
      float escarcha = smoothstep(0.34, 0.5, canto + fino * 0.12 - 0.03);
      // Al despertar, la escarcha avanza en agujas desde la cara del 1 hasta cubrir el dado.
      float lejos = length(vObj - vec3(0.0, 0.5, 0.0)); vec2 ag = celdas3(vObj * vec3(5.0, 3.4, 5.0) + 2.0 * n3(vObj * 3.0));
      float frente = uK * 1.75 - lejos + fino * 0.4 - 0.3 + smoothstep(0.3, 0.0, ag.y - ag.x) * 0.22;
      float manto = smoothstep(0.0, 0.3, frente) * (0.35 + 0.65 * smoothstep(0.22, 0.0, ag.y - ag.x)), filo = smoothstep(0.0, 0.06, frente) * smoothstep(0.2, 0.06, frente) * step(0.01, uK);
      float blanco = clamp(max(escarcha * 0.85, manto * 0.75) * (1.0 - pip) + aro, 0.0, 1.0);
      vec3 base = mix(vec3(0.02, 0.17, 0.42), vec3(0.16, 0.55, 0.82), clamp(0.55 + vObj.y * dir.y * -0.9 + (n3(vObj * 2.1 + 5.0) - 0.5) * 0.8, 0.0, 1.0));
      base += (fr + adentro) * vec3(0.42, 0.62, 0.7);
      diffuseColor.rgb = mix(mix(base, vec3(0.82, 0.94, 1.0), blanco), vec3(0.008, 0.055, 0.2), pip);
      float alt = blanco * fino * 0.03 - hoyo * 0.03;`,
    luz: `vec3 mira = normalize(vViewPosition), rebote = reflect(-mira, normal);
      float barre = fract(uT * 0.35) * 5.0 - 2.5, veta = smoothstep(0.16, 0.0, abs(dot(vObj, vec3(1.0, 0.8, 0.6)) - barre));
      vec3 cc = vObj * 15.0 + dir * 2.0; float chispa = step(0.9, h3(floor(cc) + 5.0)) * pow(0.5 + 0.5 * sin(uT * 3.0 + h3(floor(cc)) * 40.0 + dot(dir, vec3(17.0))), 14.0) * smoothstep(0.42, 0.0, length(fract(cc) - 0.5));
      totalEmissiveRadiance = vec3(0.45, 0.78, 1.0) * (pow(1.0 - max(0.0, dot(normal, mira)), 3.0) * 0.5 + smoothstep(0.55, 0.9, rebote.y) * 0.16 * (1.0 - blanco) + veta * 0.3 + filo * 1.6 + fr * 0.1) * (1.0 - pip * 0.7) + vec3(chispa * 1.8) + vec3(0.02, 0.07, 0.12);`,
  },
};

// La cara lleva solo dónde van los puntos: rojo el punto, verde el punto con su borde.
function marcas(puntos, n) {
  const L = 256, c = document.createElement('canvas'); c.width = c.height = L;
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, L, L); x.globalCompositeOperation = 'lighter';
  const disco = (a, b, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
  if (n === 1) { disco(L / 2, L / 2, 92, '#f00'); disco(L / 2, L / 2, 101, '#0f0'); }
  else for (const i of puntos) { const a = 67 + (i % 3) * 61, b = 67 + Math.floor(i / 3) * 61; disco(a, b, 21, '#f00'); disco(a, b, 28, '#0f0'); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  return t;
}
for (const [id, c] of Object.entries(CUERPO_IMPERIO)) CUERPO[id] = {
  color: `vec4 marca = texture2D(map, vMapUv); vec3 P = vObj, dir = -normalize(vVis), av = abs(P), base = vec3(1.0), emis = vec3(0.0); float alt = 0.0, menor3 = min(av.x, min(av.y, av.z));
    float canto = av.x + av.y + av.z - max(av.x, max(av.y, av.z)) - menor3, menor = P.x * step(av.x, menor3 + 0.0001) + P.y * step(av.y, menor3 + 0.0001) * step(menor3 + 0.0001, av.x) + P.z * step(av.z, menor3 + 0.0001) * step(menor3 + 0.0001, min(av.x, av.y));
    float lejos = length(P - vec3(0.0, 0.5, 0.0)), ola = uK * 1.75 - lejos;
    ${c.glsl}
    diffuseColor.rgb = mix(pow(clamp(base, 0.0, 1.0), vec3(2.2)), marca.rgb, marca.a); alt *= 0.35 * (1.0 - marca.a);`,
  luz: `totalEmissiveRadiance = emis * (1.0 - marca.a) + marca.rgb * marca.a * ${c.pip.toFixed(2)};`, rug: c.rug, previo: COMUN_CUERPO,
};
export const FIGURAS = { ...FIGURAS_IMPERIO, lava: figuraLava, hielo: figuraHielo };
// Seis materiales para el cubo. u = { uT, uK, uS } se comparte con todo el dado. pintar(n) da los puntos de los que llevan dibujo propio, sobre fondo transparente.
export function cuerpoVivo(id, caras, puntos, u, pintar) {
  return caras.map(n => {
    const m = new THREE.MeshStandardMaterial({ map: id in CUERPO_IMPERIO ? pintar(n) : marcas(puntos[n], n), roughness: CUERPO[id].rug });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = 'varying vec3 vObj; varying vec3 vVis;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position; vVis = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - position;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', RUIDO3 + (CUERPO[id].previo || '') + 'void main() {').replace('#include <map_fragment>', CUERPO[id].color)
        .replace('#include <normal_fragment_maps>', RELIEVE).replace('#include <emissivemap_fragment>', CUERPO[id].luz);
    };
    m.customProgramCacheKey = () => 'dado-' + id;
    return m;
  });
}

// ---------- Hielo: cristales facetados

const CRISTAL = new THREE.LatheGeometry([[0, 0], [0.75, 0.02], [1, 0.68], [0, 1]].map(p => new THREE.Vector2(...p)), 6);
const PUA = new THREE.LatheGeometry([[0, 0], [1, 0.25], [0, 1]].map(p => new THREE.Vector2(...p)), 4);
const matCristal = (u, claro = 0) => new THREE.ShaderMaterial({ uniforms: { ...u, uC: { value: claro } }, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 v; varying vec3 o; void main(){ o = position; vec4 p = modelViewMatrix * vec4(position, 1.0); v = p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: `varying vec3 v; varying vec3 o; uniform float uT, uK, uC;
    void main(){ vec3 m = normalize(cross(dFdx(v), dFdy(v))); float l = max(0.0, dot(m, normalize(vec3(0.45, 0.75, 0.5)))), f = pow(1.0 - abs(dot(m, normalize(v))), 2.0);
      vec3 c = mix(vec3(0.1, 0.4, 0.78), vec3(0.8, 0.95, 1.0), clamp(l * 0.75 + f * 0.45 + o.y * 0.22, 0.0, 1.0));
      c += pow(max(0.0, sin(uT * 2.6 + m.x * 6.0 + m.y * 9.0 + v.x * 3.0)), 24.0) * 0.55; c = mix(c, vec3(0.9, 0.98, 1.0), uC * (0.55 + 0.45 * l)); gl_FragColor = vec4(c, 1.0); }` });

export function figuraHielo(g, u) {
  const mat = matCristal(u, 0.25), blanco = matCristal(u, 0.95), pieza = (p, geo, r, l, giro, y = 0) => { const m = new THREE.Mesh(geo, blanco); m.position.y = y; m.rotation.z = giro; m.scale.set(r, l, r); p.add(m); return m; };
  // Un copo de seis brazos, y un ramo de cristales que revienta por debajo.
  const copo = new THREE.Group(); g.add(copo);
  const brazos = Array.from({ length: 6 }, (_, i) => {
    const b = new THREE.Group(); b.rotation.z = (i / 6) * TAU; copo.add(b);
    pieza(b, PUA, 0.045, 0.33, 0);
    const ramas = [[0.12, 0.09], [0.2, 0.115]].map(([y, l]) => [-1, 1].map(s => ({ m: pieza(b, PUA, 0.03, l, s * 1.02, y), l }))).flat();
    return { b, ramas };
  });
  const centro = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), blanco); centro.scale.z = 0.6; copo.add(centro);
  const ramo = Array.from({ length: 12 }, (_, i) => {
    const a = i * 0.5236 + (i % 2) * 0.1, r = 0.27 - (i % 2) * 0.1, e = new THREE.Group(); e.position.set(Math.cos(a) * r, Math.sin(a) * r, -0.02);
    const m = new THREE.Mesh(CRISTAL, mat), ancho = 0.05 + (i % 3) * 0.014; m.rotation.x = Math.PI / 2; m.scale.set(ancho, 1, ancho); m.castShadow = true;
    e.rotation.set(-Math.sin(a) * r * 2.9, Math.cos(a) * r * 2.9, 0); e.add(m); g.add(e);
    return { e, largo: 0.3 + (i % 4) * 0.07, d: 0.12 + r * 0.9 };
  });
  return (t, k, s) => {
    copo.rotation.z = t * 0.5 + suave(s, 0.7) * 1.6;
    copo.position.z = 0.045 + salto(s - 0.25, 0.5) * 0.52;
    copo.scale.setScalar(0.86 + Math.sin(t * 2) * 0.03 + salto(s - 0.25, 0.5) * 0.55);
    brazos.forEach(({ ramas }, i) => ramas.forEach(({ m, l }, j) => { m.scale.y = l * (0.72 + 0.28 * Math.sin(t * 2.4 + i + j) * (1 - k) + 0.45 * k); }));
    for (const { e, largo, d } of ramo) { const c = k > 0 ? salto(s - d, 0.3) : 0; e.visible = c > 0.01; e.scale.z = Math.max(0.001, largo * c); }
  };
}

// ---------- Lava: cráter de roca, charco hirviendo, coladas por los costados y un surtidor

export function figuraLava(g, u) {
  const roca = new THREE.MeshStandardMaterial({ color: 0x2c2120, roughness: 0.95, flatShading: true, emissive: 0xff3a00, emissiveIntensity: 0 });
  const charco = charcoLava(0.31, u, { semilla: 3, escala: 9, parado: true }); charco.position.z = 0.02; g.add(charco);
  const losas = Array.from({ length: 10 }, (_, i) => {
    const e = new THREE.Group(); e.rotation.z = (i / 10) * TAU + 0.12; const b = new THREE.Group(); b.position.set(0.315, 0, 0); e.add(b);
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), roca); m.scale.set(0.75, 1.35, 1 + (i % 3) * 0.35); m.rotation.z = i; m.castShadow = true; b.add(m); g.add(e);
    return { b, i };
  });
  // Cada colada sale del cráter, dobla en el canto y baja por el costado del dado.
  const avance = { value: 0 };
  const coladas = [0.35, 1.4, 2.42, 3.5, 4.55, 5.6].map((a, i) => {
    const ca = Math.cos(a), sa = Math.sin(a), eje = Math.abs(ca) > Math.abs(sa), D = 0.5 / Math.max(Math.abs(ca), Math.abs(sa)), baja = 0.62 + (i % 3) * 0.13, arriba = D - 0.27, largo = arriba + baja;
    const lx = eje ? 0 : 1, ly = eje ? 1 : 0, nx = eje ? Math.sign(ca) : 0, ny = eje ? 0 : Math.sign(sa);
    const punto = (v, s) => {
      const q = v * largo, w = 1.35 * (0.075 - 0.02 * v + 0.025 * Math.max(0, v - 0.75) * 4) * s, lomo = 0.02 * (1 - s * s) + 0.004;
      const onda = Math.sin(q * 9 + i) * 0.02;
      if (q < arriba - 0.06) { const r = 0.27 + q; return [ca * r + lx * (w + onda), sa * r + ly * (w + onda), 0.012 + lomo]; }
      const c = Math.min(1, (q - arriba + 0.06) / 0.12), ang = c * Math.PI / 2, z = q > arriba + 0.06 ? -(q - arriba - 0.06) - 0.09 : 0.012 - 0.1 * (1 - Math.cos(ang));
      const r = D - 0.06, sale = 0.062 * Math.sin(ang);
      return [ca * r + lx * (w + onda) + nx * (sale + lomo * c), sa * r + ly * (w + onda) + ny * (sale + lomo * c), z + lomo * (1 - c)];
    };
    const m = coladaLava(punto, largo, 0.5, u, { tramos: 30, semilla: i + 1, avance, brillo: 0.24 }); g.add(m);
    return m;
  });
  const metal = [0xffc446, 0xff9420, 0xff5a10].map(c => new THREE.MeshBasicMaterial({ color: c })), bolita = new THREE.IcosahedronGeometry(1, 1);
  const gotas = Array.from({ length: 34 }, (_, i) => { const m = new THREE.Mesh(bolita, metal[i % 3]); g.add(m); return { m, a: i * 2.399, f: (i * 0.618) % 1, v: 1.15 + (i % 5) * 0.09, r: 0.35 + (i % 7) * 0.11, h: 0.75 + (i % 4) * 0.2, g: 0.016 + (i % 4) * 0.007 }; });
  const FRENTE = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3();
  return (t, k, s) => {
    avance.value = suave(s - 0.12, 1.15) * 1.08;
    for (const c of coladas) c.visible = avance.value > 0.01;
    charco.position.z = 0.02 + Math.sin(t * 3) * 0.006 + k * 0.03;
    roca.emissiveIntensity = k * (0.1 + Math.sin(t * 9) * 0.03);
    for (const { b, i } of losas) { const c = salto(s - (i % 5) * 0.03, 0.3); b.rotation.y = 0.25 + c * 0.45; b.position.x = 0.315 + c * 0.035; b.position.z = Math.sin(t * 40 + i * 2) * 0.006 * k; }
    // Dormido apenas salpica; al despertar sale un surtidor que cae alrededor.
    const fuerza = suave(s, 0.35);
    for (const p of gotas) {
      const w = (t * p.v + p.f) % 1, r = p.r * (0.22 + fuerza * 1.15), alto = p.h * (0.12 + fuerza * 0.95), cae = 0.9 * fuerza;
      p.m.visible = fuerza > 0.02 || p.f < 0.25;
      p.m.position.set(Math.cos(p.a) * r * w, Math.sin(p.a) * r * w, 0.04 + 4 * alto * w * (1 - w) - cae * w * w);
      dir.set(Math.cos(p.a) * r, Math.sin(p.a) * r, 4 * alto * (1 - 2 * w) - 2 * cae * w); const vel = dir.length(); p.m.quaternion.setFromUnitVectors(FRENTE, dir.normalize());
      const q = p.g * Math.min(1, w * 9, (1 - w) * 7) * (0.6 + fuerza * 0.6) + 0.0001; p.m.scale.set(q, q, q * (1 + Math.min(1.8, vel * 0.45)));
    }
  };
}

// ---------- Lo que le pasa al piso debajo del dado que sacó el 1

export function sueloVivo(id, u) {
  const g = new THREE.Group(), lava = id === 'lava', imp = SUELO_IMPERIO[id];
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...u, uA: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 p; uniform float uT, uK, uA; ${RUIDO} ${imp ? COMUN_CUERPO + SUELO_COMUN : ''}
      void main(){ float r = length(p), a = atan(p.y, p.x);
      ${imp ? `float av = uA, o = 1.0; vec3 c = vec3(1.0); ${imp.glsl} gl_FragColor = vec4(c, o * uK * smoothstep(2.15, 1.65, r)); }` : lava ? `vec2 c = celdas(p * 2.3 + 0.5 * n(p * 3.0) + 3.0, 0.4); float d = c.y - c.x, llega = uA * 1.75 - r - n(vec2(a * 2.5 + 9.0, 1.0)) * 0.55;
        float grieta = smoothstep(0.13, 0.03, d) * smoothstep(0.0, 0.25, llega), pozo = smoothstep(0.0, 0.1, uA * 0.95 - r - 0.3 * n(vec2(a * 3.0 + 4.0, uT * 0.3)));
        float t = max(grieta * (0.55 + 0.4 * n(p * 5.0 - uT)), pozo * (0.35 + 0.6 * f3(p * 4.0 + vec2(n(p * 2.0 + uT * 0.4) * 2.0 - uT * 0.3))));
        float o = max(max(grieta, pozo), smoothstep(0.45, 0.0, d) * smoothstep(0.0, 0.5, llega) * 0.3); gl_FragColor = vec4(calor(max(t, 0.34)), o * uK * smoothstep(2.1, 1.5, r)); }`
    : `float s = abs(fract(a / 6.28318 * 6.0) - 0.5) * 2.0, llega = uA * 1.8 - r - (1.0 - s) * 0.45 - n(vec2(a * 5.0 + 20.0, r * 3.0)) * 0.3;
        vec2 c = celdas(vec2(a * 5.0 + 20.0, r * 3.2) + n(p * 6.0) * 0.6, 0.6); float aguja = smoothstep(0.24, 0.02, c.y - c.x), nervio = smoothstep(0.06, 0.0, (1.0 - s) * r);
        float o = smoothstep(0.0, 0.18, llega) * (0.34 + 0.5 * aguja + 0.4 * nervio) + smoothstep(0.0, 0.05, llega) * smoothstep(0.16, 0.05, llega) * 0.5;
        gl_FragColor = vec4(mix(vec3(0.45, 0.78, 0.98), vec3(1.0), aguja * 0.7 + nervio), min(0.94, o) * uK * smoothstep(2.15, 1.5, r)); }`}` }));
  m.renderOrder = 1; g.add(m);
  // Alrededor brota lo propio de cada imperio, en un solo dibujo.
  let brotes = null;
  if (imp) {
    const m2 = new THREE.InstancedMesh(imp.pieza(), imp.mat(), imp.n), fuego = imp.llama ? llamita(imp.llama) : null, o = new THREE.Object3D();
    m2.castShadow = true; m2.frustumCulled = false; g.add(m2); if (fuego) g.add(fuego);
    brotes = (s, k, lado, t) => {
      for (let i = 0; i < imp.n; i++) {
        const a = ((i + 0.5) / imp.n) * TAU, x = Math.cos(a), r = imp.r + (i % 2) * 0.17, c = x * lado < -0.35 ? 0 : salto(s - 0.18 - ((i * 5) % 7) * 0.05, 0.32) * Math.min(1, k * 1.5);
        o.position.set(x * r, imp.flota ? imp.flota * c + Math.sin(t * 2.4 + i) * 0.05 : 0, Math.sin(a) * r);
        o.rotation.set(Math.sin(a) * 0.22, i * 1.7, -x * 0.22, 'XZY'); o.scale.setScalar(Math.max(0.0001, c * imp.alto * (0.85 + ((i * 3) % 4) * 0.1))); o.updateMatrix(); m2.setMatrixAt(i, o.matrix);
        if (fuego) { o.position.y += 0.22 * o.scale.y; o.scale.y *= 1.1 + 0.3 * Math.sin(t * 12 + i * 2); o.scale.x *= 1.25; o.scale.z *= 1.25; o.updateMatrix(); fuego.setMatrixAt(i, o.matrix); }
      }
      m2.instanceMatrix.needsUpdate = true; if (fuego) { fuego.count = imp.n; fuego.instanceMatrix.needsUpdate = true; }
    };
  }
  // En el hielo son púas.
  const puas = [];
  if (id === 'hielo') {
    const mat = matCristal(u);
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * TAU + (i % 2) * 0.1, r = 0.86 + (i % 3) * 0.13, e = new THREE.Group(); e.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6).normalize());
      const p = new THREE.Mesh(CRISTAL, mat), w = 0.055 + (i % 4) * 0.014; p.scale.set(w, 1, w); p.castShadow = true; e.add(p); g.add(e);
      puas.push({ e, x: Math.cos(a), h: 0.32 + ((i * 5) % 4) * 0.11, d: 0.2 + ((i * 7) % 5) * 0.035 });
    }
  }
  g.visible = false;
  // dado: el grupo que se apoya; el piso está en y = 0 y no gira ni crece con él.
  return { grupo: g, mover(k, s, dado) {
    g.visible = k > 0.001;
    if (!g.visible) return;
    s = Math.max(0, s - ((imp && imp.golpe) || 0));
    m.material.uniforms.uA.value = suave(s, 1);
    g.quaternion.copy(dado.quaternion).invert();
    g.position.set(0, (0.012 - dado.position.y) / dado.scale.y, 0).applyQuaternion(g.quaternion);
    g.scale.setScalar(1 / dado.scale.y);
    // Del lado del otro dado no salen púas: lo atravesarían.
    const lado = Math.sign(dado.position.x);
    if (brotes) brotes(s, k, lado, u.uT.value);
    for (const p of puas) { const c = p.x * lado < -0.35 ? 0 : salto(s - p.d, 0.28) * Math.min(1, k * 1.5); p.e.visible = c > 0.01; p.e.scale.y = Math.max(0.001, p.h * c); }
  } };
}
