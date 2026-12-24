// Dos fondos que no son mares: una flor gigante en un campo florido, y el tablero apoyado en una mesa de verdad.
// Usan las mismas ayudas que mares.js, que es quien los pone en la lista.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M, poner, caja, cil, cono } from './modelos.js';
import { mat, luz, oro, en, talud, bola, torno, barra, suelto, fundir } from './construcciones.js';
import { sr, claro, COMUN, enjambre, sembrar, motas } from './mares.js';

const TAU = Math.PI * 2;
const tenir = (im, f) => { const c = new THREE.Color(); for (let i = 0; i < im.count; i++) im.setColorAt(i, c.set(f(i))); return im; };

// ---------- La gran flor

// Cuerpo de abeja que mira a +x, con el centro en 0. Devuelve las dos alas, que se baten aparte.
export function cuerpoAbeja(g) {
  const miel = M(0xffc22e), negro = M(0x2b2018), crema = M(0xffe9a8);
  poner(g, new THREE.SphereGeometry(0.3, 14, 10).scale(1.4, 1, 1), miel, 0, 0, 0);
  for (const x of [-0.24, -0.06, 0.12]) poner(g, new THREE.TorusGeometry(0.3 * Math.sqrt(1 - (x / 0.42) ** 2) - 0.012, 0.042, 5, 14).rotateY(Math.PI / 2), negro, x, 0, 0);
  poner(g, new THREE.ConeGeometry(0.05, 0.16, 6).rotateZ(Math.PI / 2), negro, -0.47, 0, 0);
  bola(g, 0.23, crema, 0.27, 0.01, 0, 0.96);
  bola(g, 0.2, miel, 0.46, 0.05, 0);
  for (const l of [1, -1]) {
    bola(g, 0.085, negro, 0.57, 0.1, l * 0.12); bola(g, 0.028, luz(0xffffff, 1), 0.635, 0.14, l * 0.13); bola(g, 0.035, M(0xff9a7a), 0.6, -0.01, l * 0.15);
    barra(g, [0.5, 0.2, l * 0.06], [0.64, 0.38, l * 0.13], 0.012, 0.01, negro, 4); bola(g, 0.032, negro, 0.64, 0.39, l * 0.13);
    for (const x of [-0.08, 0.06, 0.18]) barra(g, [x, -0.24, l * 0.08], [x - 0.03, -0.37, l * 0.12], 0.014, 0.01, negro, 4);
  }
  const ala = claro(0xeaf8ff, 0.62, { side: THREE.DoubleSide, roughness: 0.2 });
  return [1, -1].map(l => {
    const a = suelto(g, 0.06, 0.26, l * 0.06);
    poner(a, new THREE.CircleGeometry(0.22, 14).scale(0.72, 1.5, 1).rotateX(-Math.PI / 2), ala, 0, 0, l * 0.3).castShadow = false;
    poner(a, new THREE.CircleGeometry(0.15, 12).scale(0.75, 1.4, 1).rotateX(-Math.PI / 2), ala, -0.2, -0.01, l * 0.2).castShadow = false;
    return a;
  });
}
const batir = (alas, t) => alas.forEach((a, i) => { a.rotation.x = (i ? 1 : -1) * (0.35 + Math.sin(t * 38) * 0.55); });

// En los puertos: una abeja que lleva colgada una vasija del color de lo que comercia.
export function naveAbeja(col) {
  const g = new THREE.Group(), q = en(g, 0, 0, 0, 0.36), alas = cuerpoAbeja(q), cuerda = M(0x7a5a34), suyo = M(col);
  for (const [x, z] of [[-0.12, 0], [0.12, 0]]) barra(q, [x, -0.25, z], [x * 0.7, -0.52, z], 0.012, 0.012, cuerda, 4);
  torno(q, [[0.001, -0.86], [0.13, -0.86], [0.21, -0.74], [0.19, -0.6], [0.12, -0.53], [0.15, -0.49], [0.001, -0.49]], suyo, 0, 0, 0, 14);
  cil(q, 0.115, 0.115, 0.02, 12, luz(0xffb52a, 0.5), 0, -0.5, 0);
  fundir(q);
  return { g, y: 0.36, animar: (t, v) => { batir(alas, t); q.position.y = Math.sin(t * 2.2) * 0.03; g.rotation.z = -v * 0.1; } };
}

// Un pétalo: u va de la base a la punta, v de un borde al otro (-1 a 1).
const puntoPetalo = (p, u, v) => {
  const w = p.ancho * (0.3 + 0.7 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.14 + u * 0.86)), 0.62)) * (u > 0.94 ? 1 - (u - 0.94) * 5 : 1);
  return [p.r0 + u * p.largo - v * v * u * 0.5, p.y + p.sube * Math.sin(u * 2.5) - p.cae * u * u * u + v * v * w * 0.2 + Math.cos(v * 9) * 0.035 * u, v * w];
};
export function geoPetalo(p, base, medio, punta) {
  const A = 18, B = 10, pos = [], col = [], idx = [], c = new THREE.Color(), a = new THREE.Color(base), m = new THREE.Color(medio), z = new THREE.Color(punta);
  for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
    const u = i / A, v = j / B * 2 - 1; pos.push(...puntoPetalo(p, u, v));
    if (u < 0.35) c.lerpColors(a, m, u / 0.35); else c.lerpColors(m, z, (u - 0.35) / 0.65);
    c.multiplyScalar(0.93 + 0.07 * Math.cos(v * 26)); col.push(c.r, c.g, c.b);
    if (i < A && j < B) { const o = i * (B + 1) + j; idx.push(o, o + 1, o + B + 1, o + 1, o + B + 2, o + B + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function vidaFlor(k) {
  const NIVEL = -7.5, N = 12, verde = M(0x5f9f3e), hojaM = mat(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 });
  const dentro = { r0: 6.8, largo: 6.4, ancho: 2.15, y: -0.32, sube: 0.95, cae: 0.35 }, fuera = { r0: 6.6, largo: 9.4, ancho: 2.75, y: -0.85, sube: 0.7, cae: 2.3 };
  sembrar(k, geoPetalo(dentro, 0xffe27a, 0xff9ccb, 0xffd3ea), hojaM, N, (o, i) => { o.rotation.y = i / N * TAU; });
  sembrar(k, geoPetalo(fuera, 0xf0a840, 0xf0559f, 0xff8fc4), hojaM, N, (o, i) => { o.rotation.y = (i + 0.5) / N * TAU; });
  // Cáliz y tallo.
  const pie = en(k.g, 0, 0);
  torno(pie, [[7.3, -0.12], [7.5, -0.4], [6.6, -1.4], [4, -2.7], [1.6, -3.6], [1.25, -5], [1.35, NIVEL]], verde, 0, 0, 0, 36);

  // El centro es un lago de miel, con la trama de un panal.
  const miel = new THREE.ShaderMaterial({ uniforms: { uT: k.uT }, vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 p; ${COMUN} float alto(vec2 p){ return 0.0; }
      float panal(vec2 q){ q *= 1.25; vec2 s = vec2(1.0, 1.7320508), a = mod(q, s) - s * 0.5, b = mod(q - s * 0.5, s) - s * 0.5; vec2 g = dot(a, a) < dot(b, b) ? a : b; g = abs(g); return max(g.x, dot(g, normalize(s))); }
      void main(){ float r = length(p), a = f4(p * 0.55 + uT * 0.035), b = f4(p * 1.3 - uT * 0.05 + a * 2.0);
        vec3 c = mix(vec3(0.94, 0.62, 0.14), vec3(1.0, 0.8, 0.33), smoothstep(0.3, 0.72, a)); c = mix(c, vec3(1.0, 0.9, 0.56), smoothstep(0.42, 0.5, panal(p + a * 0.12)) * 0.6);
        c += vec3(1.0, 0.94, 0.75) * smoothstep(0.62, 0.9, b) * 0.16; c = mix(c, vec3(1.0, 0.86, 0.42), smoothstep(6.5, 7.3, r + b * 0.4) * 0.8); gl_FragColor = vec4(c, 1.0); }` });
  const lago = new THREE.Mesh(new THREE.CircleGeometry(7.32, 72).rotateX(-Math.PI / 2), miel); lago.position.y = -0.02; k.g.add(lago); k.propios.push(miel);
  // Estambres alrededor, más bajos frente a los puertos para que no tapen.
  const est = Array.from({ length: 150 }, (_, i) => { const a = i * 2.39996, r = 7.12 + sr(i, 2) * 0.62, x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, z, k.puertos.some(p => Math.hypot(p.x * 1.3 - x, p.z * 1.3 - z) < 1.6) ? 0.16 : 0.3 + sr(i, 3) * 0.34]; });
  sembrar(k, new THREE.CylinderGeometry(0.022, 0.035, 1, 5).translate(0, 0.5, 0), M(0xf6d25a), 150, (o, i) => { o.position.set(est[i][0], -0.1, est[i][1]); o.scale.y = est[i][2] + 0.1; }, false);
  tenir(sembrar(k, new THREE.IcosahedronGeometry(0.105, 0), mat(0xffffff, { roughness: 0.8 }), 150, (o, i) => { o.position.set(est[i][0], est[i][2] + 0.03, est[i][1]); o.scale.set(1, 0.8, 1).multiplyScalar(0.75 + sr(i, 5) * 0.6); }), i => [0xf08a1e, 0xffb52a, 0xffd65a][i % 3]);
  // Rocío sobre los pétalos.
  sembrar(k, new THREE.SphereGeometry(1, 8, 5), claro(0xd8f4ff, 0.42, { roughness: 0.05, metalness: 0.1, flatShading: false }), 60, (o, i) => {
    const p = i % 3 ? dentro : fuera, a = (i + (i % 3 ? 0 : 0.5)) / N * TAU, u = (i % 3 ? 0.25 : 0.72) + sr(i, 2) * (i % 3 ? 0.6 : 0.2), [x, y, z] = puntoPetalo(p, u, (sr(i, 3) - 0.5) * 1.1), s = 0.05 + sr(i, 4) * 0.1;
    o.position.set(x * Math.cos(a) + z * Math.sin(a), y + s * 0.5, -x * Math.sin(a) + z * Math.cos(a)); o.scale.set(s, s * 0.75, s);
  }, false);

  // El campo: flores altas alrededor, de cinco colores, mecidas por el viento.
  const n = 170, tonos = [0xff6f61, 0xffd23f, 0xf7f3ff, 0x9a6bff, 0xff8fc4, 0x5aa8ff], campo = Array.from({ length: n }, (_, i) => {
    const a = i * 2.39996 + sr(i) * 0.5, r = 15.5 + Math.sqrt(sr(i, 2)) * 21, grande = i % 9 === 0; return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: grande ? 2.1 + sr(i, 3) : 0.85 + sr(i, 3) * 0.75, h: grande ? 4.4 + sr(i, 4) * 2.6 : 1.2 + sr(i, 4) * 2.4, f: sr(i, 6) * 6 };
  });
  // Cuánto creció cada flor (0 a 1). La historia las hace brotar; sin historia están todas.
  let vuelan = 1;
  const cabeza = mergeGeometries(Array.from({ length: 9 }, (_, i) => new THREE.SphereGeometry(1, 6, 3).scale(0.44, 0.1, 0.21).rotateZ(0.28).translate(0.56, 0.1, 0).rotateY(i / 9 * TAU)));
  const mece = (o, c, t, y) => { const v = Math.sin(t * 1.1 + c.f + c.x * 0.2) * 0.05 * c.h; o.position.set(c.x + v, NIVEL + c.h * c.v + y, c.z + v * 0.6); };
  campo.forEach(c => { c.v = 1; });
  const acomoda = (im, m, fn) => { const o = new THREE.Object3D(); return () => { for (let i = 0; i < m; i++) { fn(o, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.instanceMatrix.needsUpdate = true; }; };
  const tallo = (o, i) => { const c = campo[i]; o.position.set(c.x, NIVEL, c.z); o.scale.set(c.s, c.h * c.v + 0.001, c.s).multiplyScalar(c.v ? 1 : 0.0001); }, hojita = (o, i) => { const c = campo[i >> 1]; o.position.set(c.x, NIVEL + c.h * c.v * (0.3 + (i % 2) * 0.22), c.z); o.rotation.set(0, c.f + (i % 2) * 2.6, 0.5, 'YXZ'); o.scale.setScalar(c.s * c.v + 0.0001); };
  const imT = sembrar(k, new THREE.CylinderGeometry(0.06, 0.09, 1, 5).translate(0, 0.5, 0), M(0x4f8f38), n, tallo, false), ponTallos = acomoda(imT, n, tallo);
  tenir(enjambre(k, cabeza, mat(0xffffff, { roughness: 0.8 }), n, (o, i, t) => { const c = campo[i]; mece(o, c, t, 0); o.rotation.set(0.22, c.f + (1 - c.v) * 3, 0.12); o.scale.setScalar(c.s * c.v + 0.0001); }), i => tonos[Math.floor(sr(i, 7) * 6)]);
  enjambre(k, new THREE.SphereGeometry(0.26, 7, 4).scale(1, 0.55, 1), M(0xf6a92a), n, (o, i, t) => { const c = campo[i]; mece(o, c, t, 0.12 * c.s * c.v); o.rotation.set(0.22, 0, 0.12); o.scale.setScalar(c.s * c.v + 0.0001); });
  const imH = sembrar(k, new THREE.SphereGeometry(1, 5, 3).scale(0.62, 0.05, 0.2).translate(0.55, 0, 0), M(0x6fb04a), n * 2, hojita, false), ponHojas = acomoda(imH, n * 2, hojita);
  // hasta(e, a0): el campo florece en ronda desde el ángulo a0; e va de 0 a 1.
  let ya = 1; k.campo = { lista: campo, hasta(e, a0) { vuelan = Math.min(1, Math.max(0, e * 3 - 1.6)); if (e === ya && (e === 0 || e === 1)) return; ya = e; campo.forEach((c, i) => { const f = ((Math.atan2(c.z, c.x) - a0) / TAU % 1 + 1) % 1, u = Math.min(1, Math.max(0, (e * 1.1 - f - sr(i, 9) * 0.02) / 0.075)); c.v = u >= 1 ? 1 : u * u * (3 - 2 * u) * (1 + Math.sin(u * Math.PI) * 0.18); }); ponTallos(); ponHojas(); } };

  // Mariposas.
  const ala = new THREE.CircleGeometry(0.17, 10).scale(1, 1.35, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.2);
  tenir(enjambre(k, ala, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), 28, (o, i, t) => {
    const j = i >> 1, l = i % 2 ? 1 : -1, a = sr(j, 8) * TAU + t * (0.07 + sr(j, 9) * 0.05), r = 9 + sr(j, 3) * 7 + Math.sin(t * 0.6 + j) * 0.8;
    o.position.set(Math.cos(a) * r, 1 + sr(j, 4) * 1.6 + Math.sin(t * 2.2 + j * 2) * 0.3, Math.sin(a) * r); o.rotation.set(l * (Math.sin(t * 9 + j) * 0.6 - 0.5), -a + Math.PI / 2 + (l < 0 ? Math.PI : 0), 0, 'YXZ'); if (l < 0) o.rotation.x = -o.rotation.x; o.scale.setScalar(vuelan + 0.0001);
  }), i => [0x5ab8ff, 0xffa23f, 0xffffff, 0xc58bff][(i >> 1) % 4]);
  // Una vaquita de San Antonio que pasea por un pétalo.
  const v = en(k.g, 0, 0, 0, 0.5), rojo = M(0xe03a2a), negro = M(0x241a18);
  poner(v, new THREE.SphereGeometry(0.5, 16, 8, 0, TAU, 0, Math.PI / 2).scale(1.15, 0.85, 1), rojo, 0, 0.06, 0); cil(v, 0.5, 0.48, 0.08, 14, negro, 0, 0, 0); bola(v, 0.24, negro, 0.55, 0.16, 0); caja(v, 1.05, 0.02, 0.03, negro, -0.02, 0.475, 0);
  for (const [x, z] of [[0.2, 0.25], [-0.15, 0.3], [0.2, -0.25], [-0.15, -0.3], [-0.4, 0.14], [-0.4, -0.14]]) bola(v, 0.095, negro, x, 0.36, z, 0.7);
  for (const l of [1, -1]) { bola(v, 0.06, M(0xffffff), 0.7, 0.26, l * 0.13); barra(v, [0.68, 0.3, l * 0.08], [0.85, 0.5, l * 0.16], 0.015, 0.012, negro, 4); }
  fundir(v);
  k.vivos.push(t => {
    const c = (t * 0.035) % 1, va = c < 0.5, u = 0.25 + (va ? c : 1 - c) * 1.1, a = 1 / N * TAU, lat = Math.sin(t * 0.3) * 0.3, [x, y, z] = puntoPetalo(dentro, u, lat), [x2, y2] = puntoPetalo(dentro, u + 0.02, lat);
    v.position.set(x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)); v.rotation.set(0, a + (va ? 0 : Math.PI), Math.atan2(y2 - y, x2 - x) * (va ? 1 : -1), 'YXZ');
  });
  // Polen.
  motas(k, 170, 0xffe89a, 0.11, { r0: 5, r1: 22, y0: -3, y1: 6, vel: 0.22, giro: 0.02, opacidad: 0.9 });
}

// ---------- La mesa

// Dibuja sobre un lienzo y lo devuelve como textura. Se libera con el mapa.
function lienzo(k, w, h, f) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; k.propios.push(t);
  return t;
}
const pintado = (k, map, mas = {}) => { const m = new THREE.MeshStandardMaterial({ map, roughness: 0.8, ...mas }); k.propios.push(m); return m; };
function vetas(x, w, h, tonos, tablas) {
  const alto = h / tablas;
  for (let i = 0; i < tablas; i++) {
    x.save(); x.beginPath(); x.rect(0, i * alto, w, alto); x.clip();
    x.fillStyle = tonos[i % tonos.length]; x.fillRect(0, i * alto, w, alto);
    for (let j = 0; j < 26; j++) {
      const y = (i + sr(i * 40 + j)) * alto, o = sr(i * 9 + j, 3) * 9;
      x.strokeStyle = `rgba(${j % 3 ? '60,30,12' : '255,214,160'},${0.05 + sr(j, 5) * 0.12})`; x.lineWidth = 1 + sr(j, 2) * 3; x.beginPath(); x.moveTo(0, y);
      for (let q = 0; q <= w; q += 32) x.lineTo(q, y + Math.sin(q * 0.008 + o) * 5 + Math.sin(q * 0.021 + o) * 2);
      x.stroke();
    }
    x.restore(); x.fillStyle = 'rgba(35,16,6,0.55)'; x.fillRect(0, i * alto, w, 2.5);
  }
}

// En los puertos: un barquito de madera pintada, como una pieza más del juego.
export function naveJuguete(col) {
  const g = new THREE.Group(), suyo = M(col), madera = M(0xd9b27a);
  talud(g, 0.17, 0.06, 0.32, 0.13, 0.08, suyo, 0, -0.03, 0); caja(g, 0.3, 0.018, 0.12, madera, 0, 0.05, 0); caja(g, 0.1, 0.06, 0.08, madera, -0.06, 0.066, 0); cil(g, 0.022, 0.022, 0.07, 10, suyo, -0.06, 0.125, 0);
  cil(g, 0.009, 0.009, 0.2, 6, madera, 0.06, 0.06, 0); const s = new THREE.Shape([[0, 0], [0.12, 0], [0, 0.15]].map(p => new THREE.Vector2(...p))); poner(g, new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), M(0xfdf6e4), 0.064, 0.1, -0.006);
  fundir(g);
  return { g, y: 0.015, animar: (t, v) => { g.rotation.z = Math.sin(t * 9) * 0.05 * v; } };
}

export function vidaMesa(k) {
  const g = k.g, Y = -0.34, PISO = -16, oscura = M(0x6b3f22), clara = M(0xb98350), crema = M(0xf6ead0);
  // Mesa: tapa con vetas, canto y patas.
  const tapa = new THREE.Mesh(new THREE.BoxGeometry(41, 1.1, 27.5), pintado(k, lienzo(k, 2048, 1376, (x, w, h) => vetas(x, w, h, ['#a56a3a', '#9c6234', '#ad7241', '#98602f'], 7)), { roughness: 0.55 }));
  tapa.position.y = Y - 0.55; tapa.receiveShadow = true; g.add(tapa);
  const pies = en(g, 0, 0); caja(pies, 38, 1.6, 24.5, oscura, 0, Y - 2.6, 0);
  for (const x of [-18, 18]) for (const z of [-11.5, 11.5]) cil(pies, 0.95, 0.6, 13.4, 10, oscura, x, PISO, z);
  // Sombra suave debajo de cada cosa: la luz del juego solo alcanza la isla.
  const borron = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: lienzo(k, 128, 128, x => { const r = x.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(28,12,4,0.62)'); r.addColorStop(0.55, 'rgba(28,12,4,0.42)'); r.addColorStop(1, 'rgba(28,12,4,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); }) }); k.propios.push(borron);
  const mancha = (x, z, w, d, giro = 0) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), borron); s.position.set(x - 0.25, Y + 0.012, z - 0.2); s.rotation.y = giro; s.renderOrder = 1; g.add(s); };

  // El tablero: una carta náutica impresa, con marco, rosa de los vientos y las marcas de haber estado doblada.
  const carta = lienzo(k, 1536, 1536, (x, w) => {
    const c = w / 2, r = x.createRadialGradient(c, c, 200, c, c, w * 0.72); r.addColorStop(0, '#7cc3d2'); r.addColorStop(0.55, '#4f9db8'); r.addColorStop(1, '#33779a'); x.fillStyle = r; x.fillRect(0, 0, w, w);
    x.strokeStyle = 'rgba(255,255,255,0.14)'; x.lineWidth = 2; for (let i = 1; i < 12; i++) { x.beginPath(); x.moveTo(i * w / 12, 0); x.lineTo(i * w / 12, w); x.moveTo(0, i * w / 12); x.lineTo(w, i * w / 12); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,0.42)'; x.lineWidth = 4; x.lineCap = 'round';
    for (let i = 0; i < 95; i++) { const px = 110 + sr(i) * (w - 220), py = 110 + sr(i, 2) * (w - 220); if (Math.hypot(px - c, py - c) < 560) continue; x.beginPath(); for (let j = 0; j < 3; j++) { x.moveTo(px + j * 22, py); x.quadraticCurveTo(px + j * 22 + 11, py - 13, px + j * 22 + 22, py); } x.stroke(); }
    x.strokeStyle = '#f3e2b4'; x.lineWidth = 46; x.strokeRect(34, 34, w - 68, w - 68); x.strokeStyle = '#8a4b2a'; x.lineWidth = 7; x.strokeRect(12, 12, w - 24, w - 24); x.strokeRect(60, 60, w - 120, w - 120);
    x.fillStyle = '#b5552f'; for (let i = 0; i < 48; i++) if (i % 2) for (const [a, b, p, q] of [[60 + i * 29.5, 24, 29.5, 20], [60 + i * 29.5, w - 44, 29.5, 20], [24, 60 + i * 29.5, 20, 29.5], [w - 44, 60 + i * 29.5, 20, 29.5]]) x.fillRect(a, b, p, q);
    // Rosa de los vientos y un barco dibujado, en dos esquinas.
    x.save(); x.translate(w - 205, w - 205); for (let i = 0; i < 16; i++) { const l = i % 4 ? (i % 2 ? 46 : 74) : 112; x.save(); x.rotate(i / 16 * TAU); for (const s of [1, -1]) { x.fillStyle = s > 0 ? '#f6e7bd' : '#8a4b2a'; x.beginPath(); x.moveTo(0, -l); x.lineTo(s * 15, -18); x.lineTo(0, 0); x.fill(); } x.restore(); }
    x.strokeStyle = '#f6e7bd'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 60, 0, TAU); x.stroke(); x.fillStyle = '#f6e7bd'; x.font = 'bold 34px Georgia, serif'; x.textAlign = 'center'; x.fillText('N', 0, -114); x.restore();
    x.save(); x.translate(200, 215); x.fillStyle = '#8a4b2a'; x.beginPath(); x.moveTo(-70, 20); x.lineTo(72, 20); x.lineTo(48, 58); x.lineTo(-48, 58); x.fill(); x.fillRect(-4, -78, 8, 98); x.fillStyle = '#f6e7bd'; x.beginPath(); x.moveTo(8, -72); x.quadraticCurveTo(76, -34, 60, 10); x.lineTo(8, 10); x.fill(); x.beginPath(); x.moveTo(-8, -58); x.quadraticCurveTo(-58, -24, -50, 10); x.lineTo(-8, 10); x.fill(); x.restore();
    for (const [a, b, p, q] of [[c, 0, c, w], [0, c, w, c]]) { x.strokeStyle = 'rgba(20,50,70,0.4)'; x.lineWidth = 5; x.beginPath(); x.moveTo(a, b); x.lineTo(p, q); x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.3)'; x.lineWidth = 2; x.beginPath(); x.moveTo(a + 4, b + 4); x.lineTo(p + 4, q + 4); x.stroke(); }
  });
  const canto = M(0xc9a970), arriba = pintado(k, carta, { roughness: 0.7 });
  const tablero = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.3, 16.8), [canto, canto, arriba, canto, canto, canto]); tablero.position.y = Y + 0.16; tablero.receiveShadow = true; g.add(tablero); mancha(0.2, 0.3, 20.5, 20.5);

  const cosas = en(g, 0, 0);
  // Mazos de cartas atrás, con el dorso de cada recurso.
  const dorsos = [0x2f7a3c, 0xb8532c, 0xd6a52c, 0xc4607a, 0x6f7682];
  dorsos.forEach((c, i) => {
    const x = -6.4 + i * 3.2, q = en(cosas, x, -11, (sr(i, 3) - 0.5) * 0.16), n = 5 + Math.floor(sr(i) * 5);
    for (let j = 0; j < n; j++) { const o = caja(q, 2, 0.05, 2.9, j === n - 1 ? M(c) : crema, (sr(i * 9 + j) - 0.5) * 0.09, Y + 0.02 + j * 0.055, (sr(i * 7 + j, 2) - 0.5) * 0.09); o.rotation.y = (sr(j + i, 4) - 0.5) * 0.05; }
    const y = Y + 0.03 + n * 0.055; caja(q, 1.7, 0.012, 2.6, crema, 0, y, 0); caja(q, 1.58, 0.014, 2.48, M(c), 0, y + 0.002, 0); cil(q, 0.52, 0.52, 0.02, 6, crema, 0, y + 0.01, 0); cil(q, 0.38, 0.38, 0.024, 6, M(c), 0, y + 0.012, 0); mancha(x, -11, 3, 4);
  });
  // Dados, monedas y piezas sueltas adelante.
  for (const [x, z, giro, n, col] of [[4.7, 10.7, 0.5, 5, 0xf8f1e0], [6.5, 11.4, -0.35, 3, 0xc8352b]]) {
    const q = en(cosas, x, z, giro), punto = M(col === 0xf8f1e0 ? 0x2a1c14 : 0xfff6e0), L = 1.15; caja(q, L, L, L, M(col), 0, Y, 0); mancha(x, z, 2.1, 2.1);
    const p = n === 5 ? [[-1, -1], [1, 1], [0, 0], [-1, 1], [1, -1]] : [[-1, -1], [0, 0], [1, 1]]; for (const [a, b] of p) cil(q, 0.11, 0.11, 0.02, 12, punto, a * 0.3, Y + L, b * 0.3);
    for (const [a, b] of [[-0.25, 0.3], [0.25, 0.8]]) poner(q, new THREE.CylinderGeometry(0.11, 0.11, 0.02, 12).rotateX(Math.PI / 2), punto, a, Y + b, L / 2 + 0.005); for (const b of [0.3, 0.57, 0.85]) poner(q, new THREE.CylinderGeometry(0.11, 0.11, 0.02, 12).rotateZ(Math.PI / 2), punto, L / 2 + 0.005, Y + b, (b - 0.57));
  }
  const gente = [0xe8a92c, 0xc8352b, 0x2f8f5a, 0x3a6fc4];
  for (let i = 0; i < 12; i++) {
    const c = gente[i % 4], x = -7.4 + (i % 6) * 1.35 + sr(i) * 0.4, z = 10.3 + Math.floor(i / 6) * 1.5 + sr(i, 2) * 0.4, q = en(cosas, x, z, sr(i, 3) * 3); mancha(x, z, 1.1, 1.1);
    if (i % 3 === 0) { cil(q, 0.2, 0.36, 0.62, 10, M(c), 0, Y, 0); bola(q, 0.24, M(c), 0, Y + 0.8, 0); } else if (i % 3 === 1) { caja(q, 0.6, 0.45, 0.5, M(c), 0, Y, 0); const te = cil(q, 0.001, 0.44, 0.34, 4, M(c), 0, Y + 0.45, 0); te.rotation.y = Math.PI / 4; } else caja(q, 1.05, 0.24, 0.24, M(c), 0, Y, 0);
  }
  for (let i = 0; i < 9; i++) cil(cosas, 0.42, 0.42, 0.1, 20, i % 2 ? oro() : M(0xd9992e), 9.6 + (i % 3) * 0.95 + sr(i) * 0.12, Y + Math.floor(i / 3) * 0.1, 10.6 + (i % 3 === 1 ? 0.7 : 0));
  // La caja del juego, con la tapa a la vista.
  const tapaJuego = pintado(k, lienzo(k, 1024, 768, (x, w, h) => {
    const r = x.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#2b1a4a'); r.addColorStop(0.5, '#c2562f'); r.addColorStop(1, '#f2b84b'); x.fillStyle = r; x.fillRect(0, 0, w, h);
    const hx = (a, b, s, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(a + Math.cos(i / 6 * TAU + Math.PI / 6) * s, b + Math.sin(i / 6 * TAU + Math.PI / 6) * s * 0.6); x.fill(); };
    ['#5a9a3e', '#d6a52c', '#b8532c', '#7d8590', '#8ac34a', '#2f7a3c', '#d6a52c'].forEach((c, i) => { const a = i ? (i - 1) / 6 * TAU : 0, d = i ? 158 : 0; hx(512 + Math.cos(a) * d, 548 + Math.sin(a) * d * 0.6, 88, '#5a2c18'); hx(512 + Math.cos(a) * d, 538 + Math.sin(a) * d * 0.6, 86, c); });
    x.textAlign = 'center'; x.fillStyle = '#fff0c4'; x.strokeStyle = '#2a1230'; x.lineWidth = 16; x.lineJoin = 'round'; x.font = 'bold 132px "Grenze Gotisch Variable", Georgia, serif'; x.strokeText('Imperios', 512, 170); x.fillText('Imperios', 512, 170); x.font = 'bold 84px "Grenze Gotisch Variable", Georgia, serif'; x.strokeText('del Hexágono', 512, 270); x.fillText('del Hexágono', 512, 270);
    x.strokeStyle = '#f6d98a'; x.lineWidth = 14; x.strokeRect(18, 18, w - 36, h - 36);
  })), lomo = M(0x5a2347);
  const cajaJ = new THREE.Mesh(new THREE.BoxGeometry(9, 2.1, 6.8), [lomo, lomo, tapaJuego, lomo, lomo, lomo]); cajaJ.position.set(14.6, Y + 1.05, -8.3); cajaJ.rotation.y = -0.16; cajaJ.castShadow = cajaJ.receiveShadow = true; g.add(cajaJ); mancha(14.6, -8.3, 11.6, 9.4, -0.16);
  // Plato de galletitas, anotador y lápiz. La taza de café está al lado del gato, en secuencias-a.js.
  const plato = en(cosas, 14.9, 4.4); mancha(14.9, 4.4, 6.6, 6.6); torno(plato, [[0.001, 0.05], [1.7, 0.05], [2.6, 0.36], [2.55, 0.46], [1.6, 0.17], [0.001, 0.17]], crema, 0, Y, 0, 30);
  [[-0.7, 0.4, 0], [0.8, 0.5, 0], [0.1, -0.8, 0], [0.1, 0.15, 1]].forEach(([x, z, p], i) => { cil(plato, 0.82, 0.86, 0.24, 14, M(0xc98d4b), x, Y + 0.18 + p * 0.25, z); for (let j = 0; j < 7; j++) bola(plato, 0.1, M(0x4a2814), x + Math.cos(j * 2.4) * 0.15 * (j % 4 + 1), Y + 0.43 + p * 0.25, z + Math.sin(j * 2.4) * 0.15 * (j % 4 + 1), 0.6); });
  const hoja = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 5.6), [crema, crema, pintado(k, lienzo(k, 384, 512, (x, w, h) => {
    x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a9c4dc'; x.lineWidth = 2; for (let y = 90; y < h; y += 40) { x.beginPath(); x.moveTo(20, y); x.lineTo(w - 20, y); x.stroke(); } x.strokeStyle = '#d98a8a'; x.beginPath(); x.moveTo(150, 60); x.lineTo(150, h - 20); x.stroke();
    x.fillStyle = '#34405e'; x.font = 'italic bold 40px Georgia, serif'; x.fillText('Puntos', 128, 48); x.font = 'italic 34px Georgia, serif'; [['Ana', '7 8'], ['Leo', '5 6 9'], ['Mía', '4 8'], ['Vos', '9 !']].forEach(([a, b], i) => { x.fillText(a, 40, 125 + i * 80); x.fillText(b, 175, 125 + i * 80); });
  })), crema, crema, crema]); hoja.position.set(-13.4, Y + 0.07, 7.6); hoja.rotation.y = 0.22; hoja.receiveShadow = true; g.add(hoja); mancha(-13.4, 7.6, 5.8, 7.2, 0.22);
  const lapiz = en(cosas, -10.6, 8.2, 1.15); for (const [r, l, x, c] of [[0.16, 3.6, 0, 0xf2b52c], [0.165, 0.3, -1.95, 0xc0c4c8], [0.15, 0.35, -2.25, 0xe88a90]]) poner(lapiz, new THREE.CylinderGeometry(r, r, l, 6).rotateZ(Math.PI / 2), M(c), x, Y + 0.17, 0); poner(lapiz, new THREE.CylinderGeometry(0.16, 0.05, 0.5, 6).rotateZ(Math.PI / 2), M(0xe8c898), 2.03, Y + 0.17, 0); poner(lapiz, new THREE.ConeGeometry(0.05, 0.16, 6).rotateZ(-Math.PI / 2), M(0x2a2a30), 2.34, Y + 0.17, 0);
  fundir(cosas);

  gato(k, -14.2, Y, -4.4, mancha);
  habitacion(k, PISO, Y);
  motas(k, 70, 0xffe6b8, 0.07, { r0: 4, r1: 20, y0: 0.5, y1: 12, vel: 0.12, giro: 0.008, opacidad: 0.45 });
}

// Un gato dormido en la punta de la mesa. Respira, mueve la cola y cada tanto levanta la cabeza.
function gato(k, x, y, z, mancha) {
  const q = en(k.g, x, z, 0.35); q.position.y = y; mancha(x, z, 8.6, 11.5, 0.35);
  const pelo = M(0xe0913f), raya = M(0xb8652a), panza = M(0xfbe6c4), rosa = M(0xe88a8a), negro = M(0x2a1c14);
  const cuerpo = suelto(q, 0, 0, -0.8); poner(cuerpo, new THREE.SphereGeometry(1, 24, 16).scale(2.5, 1.95, 3.6), pelo, 0, 1.55, 0); poner(cuerpo, new THREE.SphereGeometry(1, 18, 12).scale(2.7, 1.55, 1.9), pelo, 0, 1.4, -1.9);
  for (let i = 0; i < 5; i++) { const w = Math.sqrt(1 - ((i - 2.4) * 1.05 / 3.6) ** 2); poner(cuerpo, new THREE.TorusGeometry(1, 0.075, 6, 26, Math.PI * 0.7).rotateZ(Math.PI * 0.15).scale(2.5 * w, 1.95 * w, 1.7), raya, 0, 1.56, (i - 2.4) * 1.05); }
  const patas = [1, -1].map(l => [poner(q, new THREE.SphereGeometry(1, 14, 10).scale(0.66, 0.6, 2.1), pelo, l * 0.88, 0.58, 1.9), poner(q, new THREE.SphereGeometry(1, 14, 10).scale(0.62, 0.48, 0.85), panza, l * 0.85, 0.45, 3.6)]);
  poner(q, new THREE.SphereGeometry(1, 16, 12).scale(1.5, 1.45, 1.1), panza, 0, 1.35, 1.9);
  const cab = suelto(q, 0, 2.2, 2.9);
  poner(cab, new THREE.SphereGeometry(1, 22, 16).scale(1.62, 1.35, 1.35), pelo, 0, 0, 0); poner(cab, new THREE.SphereGeometry(1, 16, 10).scale(0.78, 0.5, 0.5), panza, 0, -0.42, 1.05); bola(cab, 0.15, rosa, 0, -0.14, 1.5, 0.75);
  for (const l of [1, -1]) {
    const o = poner(cab, new THREE.ConeGeometry(0.62, 1.05, 4), pelo, l * 0.98, 1.3, -0.1); o.rotation.set(0, Math.PI / 4, -l * 0.28); const d = poner(cab, new THREE.ConeGeometry(0.36, 0.7, 4), rosa, l * 0.97, 1.24, 0.14); d.rotation.set(0.05, Math.PI / 4, -l * 0.28);
    for (const b of [-0.1, 0.06]) barra(cab, [l * 0.5, -0.4, 1.3], [l * 1.9, -0.36 + b * 3, 1.35], 0.022, 0.01, M(0xfffaf0), 3);
  }
  for (const a of [-0.34, 0, 0.34]) { const s = caja(cab, 0.15, 0.06, 0.75, raya, a, 1.2 - Math.abs(a) * 0.3, 0.42); s.rotation.x = 0.55; }
  fundir(cab); fundir(cuerpo);
  // Ojos cerrados y abiertos: se muestra un juego por vez.
  const cerrados = suelto(cab, 0, 0, 0), abiertos = suelto(cab, 0, 0, 0);
  for (const l of [1, -1]) { poner(cerrados, new THREE.TorusGeometry(0.26, 0.05, 5, 12, Math.PI).rotateZ(Math.PI), negro, l * 0.62, 0.2, 1.22); bola(abiertos, 0.3, luz(0xb9e04a, 0.35), l * 0.62, 0.18, 1.05); const p = bola(abiertos, 0.17, negro, l * 0.64, 0.18, 1.24); p.scale.x = 0.5; }
  k.apoya = mancha; k.gato = { rosa, negro, q, cab, cerrados, abiertos, patas, pelo, panza };
  // La cola son bolas en fila que serpentean sobre la mesa.
  const N = 16, cola = Array.from({ length: N }, (_, i) => bola(suelto(q, 0, 0, 0), 0.46 - i * 0.012, i % 4 === 3 || i > 13 ? raya : pelo, 0, 0, 0).parent);
  k.vivos.push(t => {
    const c = (t % 24) / 24, s = Math.min(1, Math.max(0, (c - 0.55) * 14)) * Math.min(1, Math.max(0, (0.86 - c) * 14)), d = s * s * (3 - 2 * s), r = Math.sin(t * 1.5) * 0.02;
    cuerpo.scale.set(1 + r, 1 + r * 1.6, 1 + r * 0.5);
    cab.position.y = 1.55 + d * 1.35 + r * 3; cab.rotation.set(0.22 - d * 0.12, d * (0.55 + Math.sin(t * 0.9) * 0.35), (1 - d) * 0.14, 'YXZ');
    const guino = t % 4.2 < 0.16; cerrados.visible = d < 0.5 || guino; abiertos.visible = !cerrados.visible;
    cola.forEach((o, i) => { const u = i / (N - 1), a = -Math.PI / 2 - u * 2.5, R = 3.1 + u * 0.5; o.position.set(Math.cos(a) * R * -1, 0.42 + Math.max(0, Math.sin(t * 0.8) - 0.4) * u * u * 1.6, -1.6 + Math.sin(a) * R * 1.05 + Math.sin(t * 1.1 - u * 3) * u * 0.55); });
  });
}

function habitacion(k, P, Y) {
  const g = k.g, X = 42, Z = 36, H = 44, oscura = M(0x6b3f22), clara = M(0xa8703f), blanco = M(0xefe4cf);
  // Paredes que solo se ven desde adentro: si la vista sale del cuarto, no tapan.
  const papel = pintado(k, lienzo(k, 512, 512, (x, w) => { x.fillStyle = '#3f6a62'; x.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.save(); x.translate(i * 64 + (j % 2) * 32, j * 64 + 32); x.fillStyle = 'rgba(240,214,150,0.24)'; for (let a = 0; a < 4; a++) { x.rotate(Math.PI / 2); x.beginPath(); x.ellipse(0, -12, 5, 11, 0, 0, TAU); x.fill(); } x.restore(); } }), { roughness: 0.95 });
  papel.map.wrapS = papel.map.wrapT = THREE.RepeatWrapping; papel.map.repeat.set(7, 4);
  for (const [w, x, z, giro] of [[X * 2, 0, -Z, 0], [X * 2, 0, Z, Math.PI], [Z * 2, -X, 0, Math.PI / 2], [Z * 2, X, 0, -Math.PI / 2]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, H), papel); p.position.set(x, P + H / 2, z); p.rotation.y = giro; g.add(p);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, 9), clara); s.position.set(x * 0.995, P + 4.5, z * 0.995); s.rotation.y = giro; g.add(s); const f = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.8), oscura); f.position.set(x * 0.99, P + 9.2, z * 0.99); f.rotation.y = giro; g.add(f);
  }
  const q = en(g, 0, 0);
  // Biblioteca con libros y cajas de juegos.
  const bx = -23, bz = -Z + 2.4; caja(q, 20, 32, 0.5, oscura, bx, P, -Z + 0.6); for (const l of [-10, 10]) caja(q, 0.8, 32, 4, oscura, bx + l, P, bz); for (let i = 0; i < 6; i++) caja(q, 20, 0.7, 4, oscura, bx, P + i * 6.2, bz);
  const libros = []; for (let f = 0; f < 5; f++) for (let x = -9.2, i = 0; x < 8.6; i++) { const w = 0.7 + sr(f * 40 + i) * 0.9, h = 3.4 + sr(f * 40 + i, 2) * 1.7; if (sr(f * 40 + i, 3) > 0.08) libros.push([bx + x + w / 2, P + f * 6.2 + 0.7, w * 0.92, h]); x += w; }
  tenir(sembrar(k, new THREE.BoxGeometry(1, 1, 2.6).translate(0, 0.5, 0), mat(0xffffff, { roughness: 0.85 }), libros.length, (o, i) => { const [x, y, w, h] = libros[i]; o.position.set(x, y, bz + 0.2); o.scale.set(w, h, 1); }, false), i => [0xa83c32, 0x2f6f86, 0xd6a03a, 0x4f7a3c, 0x6a4a8a, 0xe2d2ac, 0x8a4b2a][Math.floor(sr(i, 4) * 7)]);
  // Chimenea con fuego.
  const cx = 3, ladrillo = M(0x9a4f38); for (const l of [-6, 6]) caja(q, 4, 14, 4.5, ladrillo, cx + l, P, -Z + 2.2); caja(q, 16, 5, 4.5, ladrillo, cx, P + 13, -Z + 2.2); caja(q, 18, 1.1, 5.6, oscura, cx, P + 18, -Z + 2.6); caja(q, 9, 13, 0.4, M(0x2a1a16), cx, P, -Z + 0.6); caja(q, 17, 0.7, 7, M(0x6f6a66), cx, P, -Z + 3.4);
  for (const [a, y] of [[0.25, 1.2], [-0.25, 1.2], [0, 2.1]]) { const t = poner(q, new THREE.CylinderGeometry(0.55, 0.55, 6, 8).rotateZ(Math.PI / 2), oscura, cx, P + y, -Z + 2.6 + a * 3); t.rotation.y = a; }
  enjambre(k, new THREE.ConeGeometry(0.9, 3, 7).translate(0, 1.5, 0), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }), 12, (o, i, t) => { const s = 0.75 + Math.sin(t * (7 + i % 4) + i * 2) * 0.28; o.position.set(cx + (i % 6 - 2.5) * 0.95, P + 2, -Z + 2.4 + (i > 5 ? 0.7 : 0)); o.scale.set(0.9 + (i > 5 ? -0.3 : 0), s * (1.5 - Math.abs(i % 6 - 2.5) * 0.3), 0.7); o.rotation.z = Math.sin(t * 5 + i) * 0.12; });
  // Sobre la repisa: reloj, velas y un cuadro arriba.
  cil(q, 0.35, 0.35, 2, 10, blanco, cx - 6, P + 19.1, -Z + 2.8); cil(q, 0.35, 0.35, 1.4, 10, blanco, cx - 4.8, P + 19.1, -Z + 2.8); for (const [x, y] of [[-6, 21.3], [-4.8, 20.7]]) bola(q, 0.3, luz(0xffc85a, 2), cx + x, P + y, -Z + 2.8, 1.7);
  poner(q, new THREE.CylinderGeometry(1.7, 1.7, 0.9, 24).rotateX(Math.PI / 2), oro(), cx + 5, P + 21, -Z + 2.8); poner(q, new THREE.CylinderGeometry(1.42, 1.42, 0.1, 24).rotateX(Math.PI / 2), blanco, cx + 5, P + 21, -Z + 3.3); caja(q, 0.12, 1.1, 0.06, oscura, cx + 5, P + 21, -Z + 3.4); caja(q, 0.8, 0.12, 0.06, oscura, cx + 5.35, P + 20.95, -Z + 3.4);
  // Ventana con noche y luna, y cortinas.
  const vx = 27, vy = P + 15; const noche = new THREE.Mesh(new THREE.PlaneGeometry(13, 17), new THREE.MeshBasicMaterial({ map: lienzo(k, 256, 336, (x, w, h) => { const r = x.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#16204a'); r.addColorStop(1, '#5a5a9a'); x.fillStyle = r; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (let i = 0; i < 50; i++) x.fillRect(sr(i) * w, sr(i, 2) * h * 0.8, 2, 2); x.fillStyle = '#fff3c8'; x.beginPath(); x.arc(170, 90, 30, 0, TAU); x.fill(); x.fillStyle = '#1c2438'; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 8; i++) x.lineTo(i * 32, h - 40 - sr(i, 3) * 40); x.lineTo(w, h); x.fill(); }) })); noche.position.set(vx, vy + 8, -Z + 0.3); g.add(noche); k.propios.push(noche.material);
  for (const l of [-6.7, 0, 6.7]) caja(q, l ? 0.9 : 0.4, 18, 0.8, blanco, vx + l, vy - 0.5, -Z + 0.6); for (const y of [-0.9, 8, 16.6]) caja(q, 14.2, y === 8 ? 0.4 : 0.9, y < 0 ? 2 : 0.8, blanco, vx, vy + y, -Z + 0.8);
  for (const l of [-1, 1]) for (let i = 0; i < 5; i++) cil(q, 0.62, 0.8, 24, 8, M(i % 2 ? 0xb0413a : 0xc24c42), vx + l * (7.4 + i * 0.95), vy - 5, -Z + 1.4); poner(q, new THREE.CylinderGeometry(0.25, 0.25, 26, 8).rotateZ(Math.PI / 2), oro(), vx, vy + 19.3, -Z + 1.5);
  // Lámpara de pie, planta y sillón.
  cil(q, 2, 2.3, 0.5, 18, oscura, -37, P, -28); cil(q, 0.25, 0.25, 22, 8, oro(), -37, P, -28); torno(q, [[3.4, 20], [2, 25]], mat(0xffdf9a, { emissive: 0xffb84a, emissiveIntensity: 0.9, side: THREE.DoubleSide }), -37, P, -28, 24);
  cil(q, 2.4, 1.7, 4, 14, M(0xc46a3f), 37.5, P, -30); for (let i = 0; i < 13; i++) { const h = poner(q, new THREE.SphereGeometry(1, 10, 6).scale(0.75, 0.1, 3).translate(0, 0, 2.6).rotateX(-0.95 + (i % 3) * 0.28), M(i % 2 ? 0x4f8f3f : 0x3c7434), 37.5, P + 4.5, -30); h.rotation.y = i * 2.4; }
  const tela = M(0x8a3f55); caja(q, 9, 5, 18, tela, -35, P, 4); caja(q, 3.4, 12, 18, tela, -38.5, P, 4); for (const l of [-8, 8]) caja(q, 9, 7.5, 3, tela, -35, P, 4 + l); caja(q, 6, 1.4, 6, M(0xe0b04a), -34.5, P + 5, 0).rotation.y = 0.3;
  // Sillas alrededor de la mesa.
  for (const [x, z, giro] of [[-7.5, -18.5, Math.PI / 2], [8, -19, Math.PI / 2 + 0.12], [-7, 18.5, -Math.PI / 2], [9, 19.2, -Math.PI / 2 - 0.2], [26, 1, 0], [-26.5, -1, Math.PI]]) {
    const s = en(q, x, z, giro); caja(s, 8, 0.9, 8, clara, 0, P + 8, 0); caja(s, 7.2, 0.5, 7.2, M(0xb0413a), 0, P + 8.9, 0); for (const a of [-3.4, 3.4]) for (const b of [-3.4, 3.4]) cil(s, 0.42, 0.34, 8, 8, oscura, a, P, b);
    for (const b of [-3.4, 0, 3.4]) caja(s, 0.6, 9, b ? 0.7 : 2.2, clara, 3.7, P + 8.9, b); caja(s, 0.8, 2, 8, clara, 3.7, P + 17, 0);
  }
  fundir(q);
}
