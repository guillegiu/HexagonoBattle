// El mapa del agujero negro. Empieza con un remolino de fuego en el piso y nada más.
// Su historia en cuatro fases: el remolino gira cada vez más rápido, de su centro sale un tornado que deja al agujero negro y todo lo de abajo se apaga, empieza a orbitar la basura espacial, y al final se traga todo y queda el vacío.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M, poner, cil, cono } from './modelos.js';
import { luz, oro, bola, suelto, fundir, barra } from './construcciones.js';
import { sr, claro, motas, COMUN } from './mares.js';
import { TAU, copias, destello, historia, mezcla, nada, pulso, s } from './secuencias-base.js';

// Dónde está el agujero, su radio y la altura del centro.
const Z = -16, Y = 2.1, R = 2.6;
const lim = x => Math.min(1, Math.max(0, x));

// ---------- La nave de los puertos: una cápsula dentro de aros que giran, para no dejarse arrastrar
export function naveGiroscopio(col) {
  const g = new THREE.Group(), suyo = M(col), casco = M(0x3a322e), brillo = luz(0xffd890, 1.4);
  bola(g, 0.062, casco, 0, 0.1, 0, 1).scale.x = 1.5; bola(g, 0.036, brillo, 0.07, 0.108, 0, 1); cono(g, 0.036, 0.09, 8, casco, -0.1, 0.055, 0).rotation.z = Math.PI / 2;
  for (const l of [1, -1]) barra(g, [0, 0.1, l * 0.04], [0, 0.1, l * 0.185], 0.007, 0.007, oro(), 5);
  cil(g, 0.01, 0.014, 0.05, 6, oro(), 0, 0.16, 0); fundir(g);
  const aros = [[0.19, suyo, 0.017], [0.155, oro(), 0.009]].map(([r, m, w]) => { const a = suelto(g, 0, 0.1, 0); poner(a, new THREE.TorusGeometry(r, w, 6, 30), m, 0, 0, 0); for (const l of [1, -1]) bola(a, w * 1.7, brillo, l * r, 0, 0, 0); fundir(a); return a; });
  return { g, y: 0.12, animar: (t, v) => { aros[0].rotation.set(Math.PI / 2 + Math.sin(t * 0.8) * 0.35, 0, t * 0.7); aros[1].rotation.set(t * (0.9 + v), t * 0.6, 0); g.rotation.z = Math.sin(t * 0.9) * 0.05; } };
}

// ---------- El agujero: una esfera negra, su disco de fuego y la luz del fondo doblada alrededor
function crearHoyo(k) {
  const g = new THREE.Group(), u = { uT: k.uT, uR: { value: 0 }, uFuego: { value: 0.62 }, uCurva: { value: 1 } };
  g.position.set(0, Y, Z); g.scale.setScalar(R); k.g.add(g);
  const guardar = m => { k.propios.push(m); return m; }, cab = `uniform float uR, uFuego, uCurva; ${COMUN} float alto(vec2 p){ return 0.0; }`;
  const negro = guardar(new THREE.MeshBasicMaterial({ color: 0x000000, fog: false })), esfera = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), negro); g.add(esfera);
  const disco = new THREE.Mesh(new THREE.RingGeometry(1.22, 2.85, 128, 1).rotateX(-Math.PI / 2), guardar(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 q; ${cab} void main(){ float r = length(q); vec2 w = rota(q, uR * 0.55 + 3.0 * log(r)); float d = f4(w * 2.3), l = f4(w * 6.5 + 5.0), v = smoothstep(1.24, 2.7, r);
      vec3 c = mix(vec3(1.0, 0.95, 0.82), vec3(1.0, 0.6, 0.2), smoothstep(0.0, 0.42, v)); c = mix(c, vec3(0.6, 0.14, 0.04), smoothstep(0.35, 1.0, v));
      float lado = 1.0 + 0.4 * q.x / r, o = smoothstep(1.24, 1.36, r) * (1.0 - smoothstep(1.7, 2.8, r + (d - 0.5) * 0.9)) * (0.35 + 0.95 * d + 0.7 * pow(l, 2.0));
      c *= lado * (0.55 + 0.6 * uFuego + 0.7 * pow(l, 3.0)); c /= max(1.0, max(c.r, c.g)); gl_FragColor = vec4(c, clamp(o * 1.25 * min(1.0, uFuego * 1.6), 0.0, 1.0)); }` })));
  disco.rotation.set(0.1, 0, 0.13); disco.renderOrder = 3; g.add(disco);
  // La luz de lo que hay detrás llega doblada: un aro que siempre mira a la cámara, más ancho arriba.
  const aro = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), guardar(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 q; void main(){ q = position.xy; float e = length(modelMatrix[0].xyz); vec4 v = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); v.xy += position.xy * e; gl_Position = projectionMatrix * v; }',
    fragmentShader: `varying vec2 q; ${cab} void main(){ float r = length(q), a = atan(q.y, q.x), an = 0.2 + 0.24 * smoothstep(-0.5, 1.0, q.y / max(r, 0.01)) * uCurva, x = (r - 1.05) / an, n1 = f4(vec2(cos(a), sin(a)) * 3.0 + r * 3.0 - uR * 0.12);
      float arco = smoothstep(0.0, 0.25, x) * (1.0 - smoothstep(0.35, 1.25, x + (n1 - 0.5) * 0.5)), foton = exp(-pow((r - 1.035) * 34.0, 2.0)), aura = exp(-max(0.0, r - 1.0) * 1.9) * step(1.0, r) * (1.0 - smoothstep(2.2, 3.2, r));
      vec3 c = mix(vec3(1.0, 0.74, 0.4), vec3(0.95, 0.38, 0.1), clamp(x, 0.0, 1.0)); c = mix(c, vec3(1.0, 0.97, 0.9), foton);
      c *= 0.7 + 0.45 * uFuego; c /= max(1.0, c.r); gl_FragColor = vec4(c, clamp((arco * (0.5 + 0.7 * n1) + foton + aura * 0.2) * min(1.0, uFuego * 1.7), 0.0, 1.0)); }` })));
  aro.renderOrder = 2; aro.frustumCulled = false; g.add(aro);
  // aparece y cae: de 0 a 1, para cada pedazo que orbita, cuánto llegó y cuánto se lo tragó.
  return { g, u, disco, reloj: 0, propio: false, tam: 1, y: Y, aparece: () => 1, cae: () => 0 };
}

// Lo que orbita nunca pasa por la isla ni por los puertos: se abre a su alrededor.
const lugarDe = (a, d, e) => { const x = Math.cos(a) * d, z = Z + Math.sin(a) * d, f = mezcla(1, Math.sqrt(1 + 100 / Math.max(1, x * x + z * z)), s(d, 5, 11)); e.x = x * f; e.z = z * f; };
// Dónde está la pieza i: en su órbita, llegando desde lejos o cayendo en espiral. Devuelve qué tan cerca está de caer (0 a 1) y su tamaño.
function orbita(H, i, d0, a0, y0, e) {
  const llega = H.aparece(i), cae = H.cae(i), d = mezcla(d0 + (1 - llega) * 16, 1.5, cae), a = a0 + H.reloj * 1.15 / Math.pow(d0, 0.8) + cae * cae * 7 - (1 - llega) * 0.7;
  lugarDe(a, d, e); e.a = a; e.cerca = cae * s(d, 14, 4); e.y = mezcla(y0, H.y, s(d, 13, 4)); e.t = llega * lim((1 - cae) * 9);
}

export function vidaAgujero(k) {
  const H = k.hoyo = crearHoyo(k), e = {};
  // La isla flota sobre roca quemada.
  const c = k.casillas, roca = copias(k, new THREE.CylinderGeometry(1.12, 0.2, 1, 6, 2).translate(0, -0.5, 0), M(0x3a2e2a), c.length, (o, i) => { const r = Math.hypot(c[i].x, c[i].z); o.position.set(c[i].x, 0.02, c[i].z); o.scale.set(1.03, 1.5 - r * 0.17 + sr(i) * 0.4, 1.03); }); roca(true);

  // Basura espacial: pedazos de otras islas, con sus árboles secos, y cascotes. Al caer se estiran.
  const N = 30, tonos = [0x7a8a4a, 0xb89a52, 0x9a5a3c, 0x7d7a80, 0x4f6a3a, 0xc9ae78].map(x => new THREE.Color(x)), sitio = Array.from({ length: N }, () => ({}));
  const trozo = (o, i) => {
    const q = sitio[i]; if (!(q.s > 0.001)) return nada(o);
    o.position.set(q.x, q.y, q.z); o.rotation.set(q.vx, -q.a, q.vz, 'YXZ'); o.scale.set(q.s * q.estira, q.s / Math.sqrt(q.estira), q.s / Math.sqrt(q.estira));
  };
  const tierra = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), hoja = new THREE.MeshStandardMaterial({ color: 0x5a5a3a, roughness: 0.9, flatShading: true }); k.propios.push(tierra, hoja);
  const base = copias(k, new THREE.CylinderGeometry(1, 0.35, 0.9, 6).translate(0, -0.45, 0), M(0x4a3c36), N, trozo), tapa = copias(k, new THREE.CylinderGeometry(0.92, 0.98, 0.16, 6).translate(0, 0.08, 0), tierra, N, trozo); for (let i = 0; i < N; i++) tapa.malla.setColorAt(i, tonos[i % 6]);
  const pinos = mergeGeometries([[0.3, 0.2, 0.62], [-0.32, -0.12, 0.8], [0.02, -0.46, 0.5]].map(([x, z, a]) => new THREE.ConeGeometry(0.2, a, 6).translate(x, 0.16 + a / 2, z))), arboles = copias(k, pinos, hoja, N, (o, i) => (i % 3 === 2 ? nada(o) : trozo(o, i)));
  const NC = 190, cascotes = copias(k, new THREE.DodecahedronGeometry(1, 0), M(0x6a5850), NC, (o, i) => {
    orbita(H, i % N, 6.5 + 15 * Math.pow(sr(i, 3.7), 0.8), sr(i) * TAU, -2 + sr(i, 4) * 1.3, e); const t = (0.05 + Math.pow(sr(i, 3), 4) * 0.3) * e.t; if (t < 0.001) return nada(o);
    o.position.set(e.x, e.y + (sr(i, 8) - 0.5) * 0.6, e.z); o.rotation.set(H.reloj * 0.4 * (1 - e.cerca), -e.a, 0, 'YXZ'); o.scale.set(t * (1 + e.cerca * 4), t * 0.8, t);
  });
  H.estrellas = motas(k, 420, 0xffe8cc, 0.09, { r0: 20, r1: 54, y0: -1, y1: 30, vel: 0, opacidad: 0.9 });
  k.vivos.push(t => {
    if (!H.propio) H.reloj = t;
    H.u.uR.value = H.reloj; H.g.visible = H.tam > 0.01; H.g.position.y = H.y; H.g.scale.setScalar(R * Math.max(0.01, H.tam)); H.disco.scale.setScalar(Math.pow(Math.max(1, H.tam), -0.7));
    const hay = H.aparece(0) > 0 && H.cae(N - 1) < 1;
    if (hay) for (let i = 0; i < N; i++) {
      const q = sitio[i]; orbita(H, i, 7.5 + 12.5 * ((i * 0.618) % 1), i * 2.4, -1.7 + sr(i, 4) * 0.6 + Math.sin(H.reloj * 0.4 + i) * 0.08, e);
      q.x = e.x; q.y = e.y; q.z = e.z; q.a = e.a; q.s = (0.42 + sr(i, 6) * 0.5) * e.t; q.estira = 1 + e.cerca * 3.4; q.vx = Math.sin(H.reloj * 0.16 + i * 2) * 0.6; q.vz = Math.cos(H.reloj * 0.13 + i) * 0.55;
    }
    base(hay); tapa(hay); arboles(hay); cascotes(hay);
  });
}

// El tornado: nace del fondo mismo del remolino. Abajo se abre pegado al piso y se funde con el espiral, se afina en el cuello y arriba se vuelve a abrir.
// Son capas una adentro de la otra, y cada una se esfuma hacia el borde para que no se le vea el contorno.
function crearTornado(k, u) {
  const g = suelto(k.g, 0, 0, Z), v = { uT: k.uT, uR: u.uR, uAlto: { value: 0 }, uOpaco: { value: 0 }, uHondo: { value: 1 } };
  [[1.25, 0.34, 0.0], [0.95, 0.5, 2.1], [0.66, 0.7, 4.4], [0.36, 0.95, 1.2]].forEach(([ancho, fuerza, fase], i) => {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...v, uAncho: { value: ancho }, uFuerza: { value: fuerza }, uFase: { value: fase } },
      vertexShader: `varying vec3 q; varying float cara; uniform float uT, uAlto, uAncho, uHondo;
        // k: 0 en el borde de la falda, 0.22 en el cuello, 1 arriba de todo.
        vec3 punto(float k, float a){
          float sube = max(0.0, (k - 0.22) / 0.78), falda = 1.0 - smoothstep(0.0, 0.22, k), r = mix(0.75 * uAncho + 0.25, 4.8, falda * falda) + uAncho * 5.2 * pow(sube, 1.7) * (0.35 + 0.65 * uAlto);
          r *= 1.0 + 0.06 * sin(a * 2.0 + sube * 8.0 - uT * 4.0) * smoothstep(0.0, 0.2, sube);
          float piso = -2.6 - 2.4 * uHondo * exp(-r * r / 20.0) * step(sube, 0.0) - 2.4 * uHondo * step(0.0001, sube), y = piso + 0.12 + 0.5 * smoothstep(0.08, 0.22, k) * (1.0 - step(0.0001, sube)) + (sube > 0.0 ? 0.5 + sube * 14.0 * uAlto : 0.0);
          vec2 eje = vec2(sin(sube * 3.6 - uT * 1.9), cos(sube * 2.9 - uT * 1.5)) * sube * sube * 1.5;
          return vec3(cos(a) * r + eje.x, y, sin(a) * r + eje.y); }
        void main(){ float a = uv.x * 6.28318, k = uv.y; vec3 p = punto(k, a), n = normalize(cross(punto(k, a + 0.05) - p, punto(min(1.0, k + 0.01), a) - punto(max(0.0, k - 0.01), a)) + 1e-5);
          vec4 m = modelViewMatrix * vec4(p, 1.0); cara = abs(dot(normalize(normalMatrix * n), normalize(m.xyz))); q = vec3(a, k, length(p.xz)); gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying vec3 q; varying float cara; uniform float uR, uOpaco, uFuerza, uFase, uAncho; ${COMUN} float alto(vec2 p){ return 0.0; }
        void main(){ float sube = max(0.0, (q.y - 0.22) / 0.78), b = q.x + sube * 5.5 + 2.6 * log((q.z + 0.4) / (0.75 * uAncho + 0.65)) * (1.0 - step(0.0001, sube)) + uR * 1.1 + uFase; vec2 e = vec2(cos(b), sin(b));
          float d = f4(e * 1.9 + vec2(sube * 2.4 + uFase, 3.0)), l = f4(e * 5.0 + vec2(sube * 3.4, 9.0 + uFase)), brillo = 1.0 - 0.75 * sube;
          vec3 c = mix(vec3(0.2, 0.075, 0.02), vec3(1.0, 0.6, 0.17), smoothstep(0.34, 0.62, d) * brillo); c = mix(c, vec3(1.0, 0.9, 0.58), smoothstep(0.46, 0.74, l) * brillo * brillo * 0.85);
          float falda = q.y < 0.22 ? smoothstep(0.0, 0.14, q.y) : 1.0, borde = q.y < 0.22 ? mix(1.0, smoothstep(0.05, 0.6, cara), q.y / 0.22) : smoothstep(0.05, 0.6, cara);
          float o = (0.4 + 1.2 * smoothstep(0.3, 0.62, d)) * falda * borde * (1.0 - smoothstep(0.45, 1.0, sube + (d - 0.5) * 0.6)) * uFuerza; gl_FragColor = vec4(c, clamp(o, 0.0, 1.0) * uOpaco); }` });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 72, 60), m); o.frustumCulled = false; o.renderOrder = 7 - i; k.propios.push(m); g.add(o);
  });
  // hondo: cuánto queda de la hondura del remolino, para que la base la siga.
  return { pon(altura, opaco, hondo) { g.visible = opaco > 0.01; v.uAlto.value = altura; v.uOpaco.value = opaco; v.uHondo.value = hondo; } };
}

// ---------- La historia
export function espacio(k, FASES) {
  const H = k.hoyo; H.propio = true; H.reloj = 0;
  // x: radio de la onda. y: hasta dónde queda luz cuando empieza a tragársela. z: furia del remolino. w: cuánto alumbra el agujero el piso.
  const piso = new THREE.Vector4(0, 0, 1, 0), tornado = crearTornado(k, H.u), guardar = m => { k.propios.push(m); return m; }, N = 30;
  let alza = 0, p2 = 0, p3 = 0;
  H.aparece = i => s(p2, 0.4 + i * 0.17, 3.4 + i * 0.17); H.cae = i => Math.pow(lim((p3 - 1.6 - ((i * 0.618) % 1) * 3.6) / 3.2), 2);
  // Brasas y piedras que el tornado levanta.
  const brasas = copias(k, new THREE.DodecahedronGeometry(1, 0), guardar(new THREE.MeshBasicMaterial({ color: 0xffb468 })), 80, (o, i) => {
    const v = (sr(i, 2) + H.reloj * (0.05 + sr(i, 3) * 0.05)) % 1, a = sr(i) * TAU + H.reloj * (2.2 - v), r = (0.9 + 5.4 * Math.pow(v, 1.6)) * (0.85 + sr(i, 5) * 0.5), g = (0.018 + sr(i, 4) * 0.035) * lim(v * 10) * lim((1 - v) * 5); o.position.set(Math.cos(a) * r, -4.6 + v * 13 * alza, Z + Math.sin(a) * r); o.rotation.set(a, v * 9, 0); o.scale.setScalar(Math.max(0.0001, g));
  });
  // Hebras de fuego: polvo encendido que el agujero arranca de todos lados y cae en espiral, cada vez más fino y brillante.
  const NH = 64, tira = new THREE.PlaneGeometry(1, 1, 30, 1), hebras = new THREE.InstancedBufferGeometry(), azar = new Float32Array(NH * 4), uH = { uV: { value: 0 }, uFuerza: { value: 0 }, uY: { value: Y } };
  hebras.index = tira.index; hebras.setAttribute('position', tira.attributes.position); hebras.setAttribute('uv', tira.attributes.uv); for (let i = 0; i < NH * 4; i++) azar[i] = sr(i, 2.3); hebras.setAttribute('azar', new THREE.InstancedBufferAttribute(azar, 4)); hebras.instanceCount = NH;
  const fuego = new THREE.Mesh(hebras, guardar(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: uH,
    vertexShader: `attribute vec4 azar; uniform float uV, uY; varying vec3 q; varying float cerca; float libre;
      vec3 punto(float v){ float k = v * v, d = mix(27.0, 2.3, k), a = azar.x * 6.28318 + k * (2.6 + azar.w) + 3.0 * pow(v, 6.0); vec2 p = vec2(cos(a), sin(a)) * d + vec2(0.0, ${Z.toFixed(1)});
        libre = smoothstep(8.5, 14.0, length(p)); return vec3(p.x, mix(-1.9 + azar.y * azar.y * 9.0, uY, smoothstep(17.0, 3.0, d)), p.y); }
      void main(){ float cabeza = fract(azar.z + uV * (0.75 + 0.5 * azar.w)) * 1.3, v = clamp(cabeza - (1.0 - uv.x) * 0.3, 0.0, 1.0); vec3 a = punto(v), b = punto(v + 0.012);
        vec4 m = modelViewMatrix * vec4(a, 1.0), n = modelViewMatrix * vec4(b, 1.0); vec2 lado = normalize(vec2(m.y - n.y, n.x - m.x) + 1e-5);
        float ancho = (0.05 + 0.13 * azar.y) * (1.2 - 0.5 * v); m.xy += lado * (uv.y - 0.5) * ancho * 2.0; q = vec3(uv, v); cerca = libre * step(0.001, v) * step(v, 0.999); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec3 q; varying float cerca; uniform float uFuerza; void main(){ float f = 1.0 - abs(q.y - 0.5) * 2.0, o = f * f * pow(q.x, 1.6) * smoothstep(1.0, 0.93, q.x) * smoothstep(0.03, 0.3, q.z) * cerca;
      gl_FragColor = vec4(mix(vec3(0.75, 0.16, 0.03), vec3(1.0, 0.62, 0.24), q.z * q.z * q.x), o * uFuerza); }` }))); fuego.frustumCulled = false; fuego.renderOrder = 5; fuego.visible = false; k.g.add(fuego); k.propios.push(hebras, tira);
  // El destello del final: un fogonazo, un trazo de luz a lo ancho y un aro que se abre. Va por delante de todo.
  const delante = (o, orden) => { o.material.depthTest = false; o.renderOrder = orden; return o; }, fogonazo = delante(destello(k, 0xffe6bc), 20), trazo = delante(destello(k, 0xffc27a), 21);
  const aro = delante(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), guardar(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } },
    vertexShader: 'varying vec2 q; void main(){ q = position.xy; vec4 m = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); m.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying vec2 q; uniform float uA; void main(){ float d = length(q), o = pow(smoothstep(0.5, 0.965, d), 3.0) * smoothstep(1.0, 0.975, d); gl_FragColor = vec4(mix(vec3(1.0, 0.5, 0.18), vec3(1.0, 0.9, 0.72), smoothstep(0.9, 0.98, d)), o * uA); }' }))), 19); aro.frustumCulled = false; aro.visible = false; aro.position.set(0, Y, Z); k.g.add(aro); k.propios.push(aro.geometry);
  const chispazo = destello(k, 0xffe0b0);

  historia(k, FASES, {
    foco: [0, 1.6, Z], alto: 2.6, lejos: 26, cielo: 0x000000, brasa: 0xffb060, colores: [0xffe0a0, 0xffb050, 0xff7a30],
    cuadro(p, t, dt, S) {
      const f = S.fase, T = S.T; p2 = p[2]; p3 = p[3];
      const furia = pulso(p[0], 0.3, 8.7, 2.6), nace = s(p[1], 3.6, 7.4), apaga = s(p[1], 5, 9.6), chupa = pulso(p[3], 0.3, 9.2, 2.4), fin = p[3] >= 9.4 ? 1 : 0;
      let v = 1 + 13 * furia + 6 * pulso(p[1], 0.2, 8.5, 2) + (f === 3 ? 9 * chupa : 0); if (S.calmo) v = Math.min(v, 1.8);
      H.reloj += dt * v; S.viaje = H.reloj;

      // Fase 1: el remolino gira cada vez más rápido, y nada más.
      S.suena(0, 0.4, '@agujero-tornado:0.5');

      // Fase 2: del centro del remolino sube un tornado, la esfera sale por adentro, y los dos se apagan.
      const quedan = 1 - s(p[1], 4.9, 7.2); alza = s(p[1], 0.3, 3.6) * (1 - 0.4 * s(p[1], 5, 7.6)); tornado.pon(alza, s(p[1], 0.1, 1.2) * quedan, 1 - apaga); brasas(alza > 0.02 && quedan > 0.02);
      S.suena(1, 0.2, '@agujero-tornado:0.65'); S.suena(1, 1.6, '@agujero-sube:0.8'); S.suena(1, 5.5, '@agujero-nace:0.95'); S.en(1, 5.6, () => { S.tiembla(0.9); S.saltan([0, H.y, Z + 2], 80, 9, 0.06, { peso: 0.5 }); });

      // Fase 3: llega la basura espacial y se queda orbitando.
      S.suena(2, 0.5, '@agujero-orbita:0.8');

      // Fase 4: succiona con toda la fuerza. Se lleva las islitas, las estrellas y hasta la luz, se cierra sobre sí mismo y no queda nada.
      S.suena(3, 0.2, 'calla'); S.suena(3, 1.3, '@agujero-succion:0.38'); S.suena(3, 8.75, '@agujero-destello:0.6'); for (const x of [2, 3.4, 4.8, 6, 7, 8, 8.8]) S.en(3, x, () => S.tiembla(0.35 + x * 0.06)); S.en(3, 9.33, () => { S.tiembla(0.4); S.ilumina(0.28); });
      const arrastra = f === 3 ? pulso(T, 0.8, 9, 1.8) * (S.calmo ? 0 : 1) : 0; fuego.visible = arrastra > 0.01; uH.uFuerza.value = arrastra * 0.85; uH.uV.value += dt * (0.16 + 0.34 * s(T, 2, 8.5)); uH.uY.value = Y;
      H.y = mezcla(-4.2, Y, nace); H.tam = nace * (1 + 0.45 * s(p[3], 0.6, 8.2)) * (1 - s(p[3], 8.3, 8.9)); if (fin) H.tam = 0;
      H.u.uFuego.value = (0.12 + 0.75 * s(p[1], 5.2, 9.4) + 0.3 * chupa) * (1 - 0.9 * s(p[3], 7.8, 9.2)); H.u.uCurva.value = 1 + chupa * 1.2;
      chispazo.position.set(0, H.y, Z); chispazo.pon(f === 1 ? 0.75 * pulso(T, 5.3, 6.8, 0.6) : 0, 20);
      // Se cierra hasta quedar un punto, medio segundo de nada, y ahí estalla toda la luz que se había tragado.
      const x = f === 3 ? T - 9.25 : -1, luz = x > 0 ? s(x, 0, 0.09) * Math.pow(1 - s(x, 0.05, 2.1), 2) * (S.calmo ? 0.35 : 1) : 0, punto = f === 3 ? pulso(T, 8.6, 9.3, 0.3) : 0;
      fogonazo.position.set(0, Y, Z); fogonazo.pon(Math.max(luz, punto), x > 0 ? 26 + 110 * s(x, 0, 0.4) : 2.4); trazo.position.set(0, Y, Z); trazo.pon(luz, 1); trazo.scale.set(30 + 70 * s(x, 0, 0.35), 2.6 * (1 - s(x, 0.1, 1.5)) + 0.01, 1);
      aro.visible = x > 0 && x < 1.1; aro.scale.setScalar(1 + 40 * Math.pow(lim(x / 1.1), 0.7)); aro.material.uniforms.uA.value = 0.26 * (1 - s(x, 0.05, 1)) * (S.calmo ? 0.35 : 1);
      const jala = Math.pow(lim((p[3] - 3) / 5.7), 1.6); H.estrellas.visible = p[3] < 8.75; H.estrellas.scale.setScalar(1 - jala * 0.97); H.estrellas.position.set(0, Y * jala, Z * jala);

      S.alza = 0; S.bulto = piso; const onda = (fase, a, w) => { if (f === fase && T >= a && T < a + 3) { piso.x = (T - a) * 13; S.alza = w * (1 - s(T, a + 1.8, a + 3)); } };
      onda(1, 5.6, 0.5); if (f === 3 && T > 1.6 && T < 9 && !S.calmo) { piso.x = 34 * (1 - ((T - 1.6) / 1.5) % 1); S.alza = 0.5 * chupa * (1 - s(T, 6.5, 8.6)); } onda(3, 9.25, 1.3);
      piso.y = p[3] > 4 ? Math.max(0.01, 80 * (1 - Math.pow(lim((p[3] - 4) / 5.2), 0.5))) : 0; piso.z = 1 + 0.9 * furia + 0.7 * pulso(p[1], 0.2, 7, 2) + 0.5 * chupa; piso.w = s(p[1], 5.4, 9.4) * (1 - s(p[3], 8, 9.1)) + (luz > 0 ? 1 + luz : 0);
      S.etapa = Math.max(1 - apaga, 0.75 * s(p[3], 0.6, 3.4)) * (1 - fin);
      S.sombra = Math.max(0.25 * furia, 0.8 * s(p[3], 4.5, 9.1) * (1 - 0.7 * luz));
    },
  });
}
