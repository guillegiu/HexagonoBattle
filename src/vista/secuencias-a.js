// Las historias de la mesa, la lava, el hielo, la tortuga y las nubes.

import * as THREE from 'three';
import { M, poner, caja, cil, cono } from './modelos.js';
import { mat, luz, oro, bola, torno, barra, suelto, fundir } from './construcciones.js';
import { sr, claro } from './mares.js';
import { llegada, manada, respuesta } from './manada.js';
import { VOLCAN, crearVolcan } from './volcan.js';
import { TAU, bruma, copias, destello, encendido, historia, mancha, mezcla, nada, pulso, relampagos, s } from './secuencias-base.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), ARRIBA = new THREE.Vector3(0, 1, 0), FRENTE = new THREE.Vector3(0, 0, 1);

// ---------- La mesa: el gato
export function mesa(k, FASES) {
  const { q, cab, cerrados, abiertos, patas, pelo, panza } = k.gato, Y = -0.34;
  for (const par of patas) for (const p of par) p.visible = false;
  // Patas de adelante que se estiran hasta donde haga falta.
  const brazos = [1, -1].map(l => {
    const g = suelto(q, l * 0.88, 0.95, 1.1), tira = poner(g, new THREE.SphereGeometry(1, 16, 12), pelo), mano = suelto(g, 0, 0, 0);
    poner(mano, new THREE.SphereGeometry(1, 16, 12).scale(0.66, 0.5, 0.82), panza); for (const d of [-0.3, 0, 0.3]) poner(mano, new THREE.SphereGeometry(1, 8, 6).scale(0.2, 0.2, 0.26), panza, d, -0.05, 0.66); fundir(mano);
    return (x, y, z) => { V.set(x - l * 0.88, y - 0.95, z - 1.1); const L = V.length(); mano.position.copy(V); V.normalize(); g.children[0].quaternion.setFromUnitVectors(FRENTE, V); tira.position.copy(V).multiplyScalar(L * 0.45); tira.scale.set(0.62, 0.56, L * 0.56 + 0.35); mano.rotation.y = Math.atan2(V.x, V.z); };
  });
  // La boca, que se abre para maullar.
  const { rosa, negro } = k.gato, boca = suelto(cab, 0, -0.62, 1.12); poner(boca, new THREE.SphereGeometry(1, 16, 12).scale(0.4, 0.42, 0.36), negro, 0, -0.16, 0.08); poner(boca, new THREE.SphereGeometry(1, 12, 8).scale(0.24, 0.12, 0.3), rosa, 0, -0.36, 0.2); for (const l of [1, -1]) cono(boca, 0.055, 0.2, 5, M(0xffffff), l * 0.22, 0.02, 0.36).rotation.x = Math.PI; fundir(boca);
  const mandibula = poner(cab, new THREE.SphereGeometry(1, 16, 10).scale(0.5, 0.2, 0.42), panza, 0, -0.74, 1.02);
  // El dado que tira y la taza de café.
  const dado = suelto(k.g, 0, 0, 0), pt = M(0xfff6e0); caja(dado, 1.15, 1.15, 1.15, M(0x2f6f86), 0, -0.575, 0);
  for (const [e, n] of [['x', 3], ['y', 5], ['z', 2]]) for (const c of [1, -1]) for (const [a, b] of n === 5 ? [[-1, -1], [1, 1], [0, 0], [-1, 1], [1, -1]] : n === 3 ? [[-1, -1], [0, 0], [1, 1]] : [[-1, -1], [1, 1]]) { const p = [a * 0.3, b * 0.3], v = e === 'x' ? [c * 0.575, p[0], p[1]] : e === 'y' ? [p[0], c * 0.575, p[1]] : [p[0], p[1], c * 0.575], o = bola(dado, 0.11, pt, ...v); o.scale[e] = 0.25; } fundir(dado);
  const VX = -10.9, VZ = 0.8, GIRO = 0.12, dx = Math.cos(GIRO), dz = Math.sin(GIRO), loza = M(0x2f6f86), crema = M(0xf6ead0), base = suelto(k.g, VX, Y, VZ); base.rotation.y = -GIRO; k.apoya(VX, VZ, 4.4, 4.4);
  const platito = suelto(base); torno(platito, [[0.001, 0.05], [0.9, 0.05], [1.62, 0.24], [1.58, 0.32], [0.95, 0.13], [0.001, 0.13]], crema, 0, 0, 0, 32); fundir(platito);
  const taza = suelto(base, 0.86, 0.12, 0), dentro = suelto(taza, -0.86, 0, 0), cuerpo = suelto(dentro); torno(cuerpo, [[0.001, 0], [0.84, 0], [0.9, 0.08], [1.1, 0.5], [1.19, 1.2], [1.2, 2], [1.14, 2.05], [1.07, 1.98], [1.06, 1.2], [0.95, 0.45], [0.001, 0.2]], loza, 0, 0, 0, 32); torno(cuerpo, [[1.195, 1.45], [1.215, 1.47], [1.215, 1.68], [1.205, 1.7]], crema, 0, 0, 0, 32);
  { const asa = poner(cuerpo, new THREE.TorusGeometry(0.5, 0.13, 10, 22, Math.PI * 1.25), loza, 0, 1.1, 1.24); asa.rotation.set(0, -Math.PI / 2, 0); asa.rotation.z = -Math.PI * 0.625; } fundir(cuerpo);
  const cafe = cil(dentro, 1.05, 1.05, 0.03, 28, mat(0x3a1c0c, { roughness: 0.12, flatShading: false }), 0, 1.72, 0); cafe.castShadow = false;
  let tt = 0, caliente = 1; const vapor = copias(k, new THREE.IcosahedronGeometry(1, 2), bruma(k, 0xfff4e4, 0.26), 10, (o, i) => { const u = (tt * 0.14 + i / 10) % 1; o.position.set(VX + Math.sin(u * 5 + i * 2 + tt * 0.4) * (0.15 + u * 0.4), Y + 2 + u * 3.4, VZ + Math.cos(u * 4 + i) * 0.25); o.scale.setScalar((0.22 + u * 0.55) * Math.sin(u * Math.PI) * caliente + 0.0001); });
  // La mancha: un solo dibujo en dos capas, porque el tablero está más alto que la mesa. Borde oscuro, como el café cuando seca, y gotas sueltas.
  const CX = -6.6, CZ = 1.2, TAM = 7, uM = { uE: { value: -0.4 } }, dibujo = lado => `vec2 W = vec2(p.x, -p.y) * ${TAM.toFixed(1)} + vec2(${CX.toFixed(1)}, ${CZ.toFixed(1)}), d = W - vec2(-7.6, 1.4); float r = length(d / vec2(3.7, 4.3)) + (n3(vec3(W * 0.55, 1.0)) - 0.5) * 0.85 + (n3(vec3(W * 1.8, 4.0)) - 0.5) * 0.24;
    float m = smoothstep(uE, uE - 0.035, r), borde = smoothstep(uE - 0.2, uE - 0.02, r), tono = n3(vec3(W * 0.9, 9.0)); c = mix(vec3(0.47, 0.25, 0.1), vec3(0.36, 0.17, 0.06), tono); c = mix(c, vec3(0.17, 0.07, 0.025), borde * 0.9); o = m * (0.87 + 0.1 * borde);
    vec2 g = floor(W * 1.05), q = fract(W * 1.05) - 0.5; float e = fract(sin(dot(g, vec2(127.1, 311.7))) * 43758.5453), e2 = fract(e * 57.3); float got = step(0.62, e) * smoothstep(0.09 + e2 * 0.17, 0.05 + e2 * 0.17, length(q - (vec2(e2, fract(e * 91.7)) - 0.5) * 0.45)) * step(length(d), uE * 7.4 * (0.55 + e2 * 0.45)); if (got > o) { o = got * 0.9; c = vec3(0.32, 0.15, 0.055); }
    o *= ${lado}; o *= smoothstep(1.0, 0.94, max(abs(p.x), abs(p.y)));`;
  const manchas = [['step(-8.4, W.x)', -0.016], ['step(W.x, -8.4)', Y + 0.03]].map(([l, y]) => { const m = mancha(k, TAM, uM, dibujo(l)); m.position.set(CX, y, CZ); m.renderOrder = 2; return m; });
  let miraY = 0, miraX = 0;
  historia(k, FASES, {
    foco: [-11, 1, -1], toma: [[-4.5, 7.5, 14, -9.6, 0.6, -0.6], [-4.5, 7.5, 14, -9.6, 0.6, -0.6], [-7, 5.2, 12.5, -11.8, 1.4, -1], [-1.5, 10, 13.5, -8.4, 0, 0.4]], tomaAlta: [[7, 11.4, 16, -9, 2.2, 1.4], [7, 11.4, 16, -9, 2.2, 1.4], [-1, 9, 19, -14.4, 2.2, 0.6], [6, 16, 17, -7.6, 1.6, 1.2]], colores: [0x4a2410, 0x6b3a1a, 0x3a1c0c],
    cuadro(p, t, dt, S) {
      tt = t; const alerta = s(p[0], 0.6, 2) * (1 - s(p[3], 9.6, 12)), f = S.fase, T = S.T;
      // El maullido: dos notas, con la cabeza en alto y mirando a quien juega.
      const maulla = f === 2 ? Math.max(pulso(T, 1.45, 2.6, 0.28), pulso(T, 3.85, 5.05, 0.28)) : f === 0 ? pulso(T, 1.6, 2.2, 0.18) * 0.7 : f === 3 ? pulso(T, 2.6, 3.2, 0.18) * 0.6 : 0, alza = f === 2 ? pulso(T, 0.6, 6.2, 0.9) : 0;
      boca.visible = maulla > 0.02; boca.scale.set(0.75 + maulla * 0.25, Math.max(0.01, maulla), 0.8 + maulla * 0.2); mandibula.position.set(0, -0.74 - maulla * 0.5, 1.02 - maulla * 0.08); mandibula.rotation.x = maulla * 0.35;
      S.suena(0, 1.55, '@mar-maullido:0.75'); S.suena(1, 1.75, 'toque'); S.suena(1, 2.7, '@mar-dado:0.8'); S.suena(2, 1.4, '@mar-maullido-largo:0.95'); S.suena(3, 2.55, '@mar-maullido:0.6');
      S.suena(3, 5.15, '@mar-taza:0.9'); S.en(3, 5.85, () => { S.alSonar('@mar-cafe:0.95'); S.tiembla(0.3); S.saltan([VX + dx * 2.9, Y + 0.7, VZ + dz * 2.9], 90, 3.2, 0.13, { dir: [dx * 1.1, 0.9, dz * 1.1], abre: 0.75, peso: 9 }); }); S.suena(3, 10, '@mar-ronroneo:0.7');
      // Hacia dónde mira: la isla, el dado, la taza y, justo antes de tirarla, a vos.
      let ay = 0.75 + Math.sin(t * 0.7) * 0.25, ax = 0; if (f === 1 && T < 4.6) { ay = -0.55 - s(T, 2, 3.2) * 0.5; ax = 0.34; } else if (f === 2) { ay = mezcla(0.6, 0.14, alza); ax = -0.3 * alza - maulla * 0.16; } else if (f === 3) { const vos = T > 2.3 && T < 4.6; ay = vos ? 0.12 : T < 7.5 ? 0.24 : 0.7; ax = vos ? -0.12 : 0.36; }
      miraY += (ay * alerta - miraY) * Math.min(1, dt * 5); miraX += ((alerta ? ax * alerta : 0.22) - miraX) * Math.min(1, dt * 5);
      cab.position.y = 1.55 + alerta * 1.4 + alza * 0.25 + Math.sin(t * 1.5) * 0.05; cab.rotation.set(miraX, miraY, (1 - alerta) * 0.14 + (f === 3 && T > 2.6 && T < 4.6 ? 0.16 : 0), 'YXZ');
      const guino = t % 4.2 < 0.16 || (f === 2 && maulla > 0.6); cerrados.visible = alerta < 0.5 || guino; abiertos.visible = !cerrados.visible;
      // Pata izquierda: el dado. Derecha: empuja la taza.
      const a = f === 1 ? pulso(T, 0.9, 2.8, 0.7) : 0, golpe = f === 1 ? s(T, 1.55, 1.8) : 0; brazos[1](mezcla(-0.85, -1.4 - golpe * 0.9, a), 0.45 + a * (0.75 - golpe * 0.5), mezcla(3.6, 4.1, a));
      const v = f === 3 ? pulso(T, 3.4, 7, 1) : 0, empuja = f === 3 ? s(T, 5, 5.75) : 0; brazos[0](mezcla(0.85, -0.35, v) + v * empuja * 0.95, 0.45 + v * 1.35, mezcla(3.6, 5, v) + v * empuja * 0.65);
      const r = p[1] - 1.8, corre = Math.max(0, r) * 4.4, borde = 6.9, cae = Math.max(0, r - borde / 4.4); dado.position.set(-13.9 - Math.min(corre, 11), Y + 0.575 + (r > 0 && corre < borde ? Math.abs(Math.sin(corre * 1.35)) * 0.32 : 0) - Math.min(15.6, cae * cae * 14), 0.9 + Math.min(corre, 11) * 0.12); dado.rotation.set(0, 0.4, corre < 11 ? corre / 0.75 : 0);
      // La taza cae hacia el tablero, rueda un poco y queda acostada.
      const cayo = s(p[3], 5.35, 6), rueda = s(p[3], 5.9, 7.2); taza.rotation.z = -cayo * cayo * Math.PI / 2; taza.position.set(0.86 + cayo * 0.35, 0.12 + cayo * 0.52, rueda * 0.25); dentro.rotation.y = rueda * 0.5; platito.position.x = -cayo * 0.12; cafe.visible = cayo < 0.55; cafe.position.y = 1.72 - cayo * 1.2; cafe.scale.setScalar(1 - cayo * 0.2);
      caliente = 1 - s(p[3], 5.2, 5.7); vapor(caliente > 0.01);
      const e = s(p[3], 5.7, 9.2); uM.uE.value = -0.4 + 1.42 * Math.pow(e, 0.7); for (const m of manchas) m.visible = e > 0;
    },
  });
}

// ---------- La lava: el gran volcán
export function lava(k, FASES) {
  const { x: X, z: Z, H, boca: YB } = VOLCAN, u = { uGr: { value: 0 }, uRio: { value: 0 } }, g = suelto(k.g, X, 0, Z); crearVolcan(k, g, u);
  const halo = destello(k, 0xff7a28, g); halo.position.y = H;
  let fuerza = 0, humo = 0, tt = 0, alto = 0;
  // El humo sale encendido por la lava y se va apagando a medida que sube.
  const uFu = { value: 0 }, ceniza = bruma(k, 0x3a302e, 0.62), base = ceniza.onBeforeCompile;
  ceniza.onBeforeCompile = p => { base(p); p.uniforms.uFu = uFu; p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = instanceMatrix[3].y + position.y * instanceMatrix[1].y * 1.4;'); p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA; uniform float uFu;').replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += (vec3(1.0, 0.24, 0.03) * smoothstep(${(H + 5).toFixed(1)}, ${(YB + 0.5).toFixed(1)}, vA) + vec3(0.11, 0.035, 0.02)) * uFu;`); }; ceniza.customProgramCacheKey = () => 'ceniza';
  const penacho = copias(k, new THREE.IcosahedronGeometry(1, 2), ceniza, 110, (o, i) => { const v = (tt * 0.09 + i / 110) % 1, a = i * 2.4 + v * 3, r = 0.9 + v * v * 6.4; o.position.set(X + Math.cos(a) * r * sr(i) + v * v * 3.4, alto + YB + 0.4 + v * 13, Z + Math.sin(a) * r * sr(i, 2)); o.scale.setScalar(humo * (1.1 + v * 3) * (0.35 + 0.65 * Math.min(1, v * 7)) * s(v, 0, 0.02) * s(1 - v, 0, 0.3) + 0.0001); });
  const fuente = copias(k, new THREE.DodecahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffa030, fog: false, toneMapped: false }), 150, (o, i) => { const v = (tt * (0.42 + sr(i, 5) * 0.2) + sr(i)) % 1, a = i * 2.4, r = v * (1 + sr(i, 2) * 3.6) * (0.5 + fuerza * 0.6); o.position.set(X + Math.cos(a) * r, alto + YB + 0.2 + fuerza * (v * (13 + sr(i, 3) * 8) - v * v * (15 + sr(i, 3) * 7)), Z + Math.sin(a) * r); o.rotation.set(tt * 3 + i, i, 0); o.scale.setScalar((0.3 - v * 0.17) * Math.min(1, fuerza * 1.6) + 0.0001); });
  // Bombas de lava: salen del cráter y caen alrededor.
  let tb = -1; const caen = Array.from({ length: 13 }, (_, i) => { const a = 0.5 + i * 0.36 + sr(i) * 0.3, r = 7.6 + sr(i, 2) * 5; return [Math.cos(a) * r * (i % 2 ? 1 : -1), Math.sin(a) * r * 0.8 - 5, 1.7 + i * 0.62]; });
  const donde = (i, v) => [mezcla(X, caen[i][0], v), alto + YB + 0.4 + v * 13 - v * v * (YB + 13.4 + alto), mezcla(Z, caen[i][1], v)];
  const bombas = copias(k, new THREE.DodecahedronGeometry(1, 0), mat(0x4a1c10, { emissive: 0xff4a08, emissiveIntensity: 0.6 }), 13, (o, i) => { const v = (tb - caen[i][2]) / 2.3; if (v <= 0 || v >= 1) return nada(o); o.position.set(...donde(i, v)); o.rotation.set(tb * 4, i, tb * 3); o.scale.setScalar(0.3 + sr(i, 4) * 0.3); });
  const estelas = copias(k, new THREE.IcosahedronGeometry(1, 2), bruma(k, 0xff8a2c, 0.8, { emissive: 0xff6a14, emissiveIntensity: 1 }), 13 * 9, (o, i) => { const j = i % 13, n = Math.floor(i / 13) + 1, v = (tb - caen[j][2]) / 2.3 - n * 0.022; if (v <= 0 || v >= 1 - n * 0.022) return nada(o); o.position.set(...donde(j, v)); o.scale.setScalar(0.5 * (1 - n / 11)); });
  const rayo = relampagos(k, 0xd8b8ff, 4); let cadaRayo = 3;
  historia(k, FASES, {
    foco: [X, 5, Z], alto: 4.4, lejos: 27, cielo: 0x140808, colores: [0xffd060, 0xff8a20, 0xff5a10],
    cuadro(p, t, dt, S) {
      tt = t; const f = S.fase, T = S.T, sube = 0.16 * s(p[0], 1, 6) + 0.84 * s(p[1], 0.4, 7.6); alto = (H + 1) * (sube - 1); g.position.y = alto; g.visible = sube > 0;
      u.uGr.value = 0.35 * s(p[0], 2, 6) + 0.65 * s(p[1], 2, 8) - 0.3 * s(p[3], 8, 14); u.uRio.value = s(p[3], 1.6, 7);
      // La colada: baja del volcán y va tapando la costra hasta dejar el mar de lava entero.
      S.etapa = Math.min(1, Math.max(0, (p[3] - 2.2) / 10.3)); S.etapa *= S.etapa * 0.35 + 0.65; const hierve = S.etapa > 0.35; k.lava.burbujas.visible = k.lava.brasas.visible = hierve; if (S.etapa < 0.8) for (const o of k.lava.serpiente) o.visible = false;
      S.suena(0, 0.3, '@mar-volcan-crece:0.5'); S.suena(1, 0.3, '@mar-volcan-crece:0.9'); S.suena(1, 5.9, 'temblor'); S.suena(2, 0.2, 'temblor');
      if (f === 0 && T < 6.5) S.tiembla(0.22 + 0.12 * Math.sin(T * 1.7)); if (f === 1 && T < 7.8) { S.tiembla(0.35); if (Math.random() < dt * 14) { const a = Math.random() * TAU; S.saltan([X + Math.cos(a) * 11, 0.1, Z + Math.sin(a) * 11], 3, 2.4, 0.13, { peso: 6 }); } }
      humo = 0.3 * s(p[0], 3, 6) + 0.7 * s(p[2], 0.3, 3); fuerza = s(p[3], 1.3, 2.3) * (1 - 0.68 * s(p[3], 9, 14)); S.sombra = 0.25 * s(p[1], 2, 8) + 0.55 * s(p[2], 0.5, 4) - 0.2 * s(p[3], 9, 14); S.calor = 0.75 * s(p[3], 1.3, 3);
      if (p[2] > 1.5) { cadaRayo -= dt; if (cadaRayo < 0) { cadaRayo = f === 2 ? 1.1 + Math.random() * 1.1 : 7 + Math.random() * 8; const a = Math.random() * TAU; rayo.lanza(X + Math.cos(a) * 1.4 + 1, alto + H + 6.5 + Math.random() * 2, Z + 1.5 + Math.sin(a), 6.5); if (f >= 2) { S.ilumina(0.22); if (f === 2 || T > 9) S.alSonar('@mar-trueno:0.6:3'); } } } rayo.cuadro(dt);
      S.suena(3, 0.05, 'temblor'); if (f === 3 && T < 1.4) S.tiembla(T * 0.5);
      S.en(3, 1.4, () => { S.alSonar('@mar-volcan-erupcion:1'); S.tiembla(1.1); S.ilumina(0.8); S.saltan([X, alto + H, Z], 150, 9, 0.26, { peso: 7, dir: [0, 1.3, 0] }); }); if (f === 3 && T > 1.4 && T < 9) S.tiembla(0.25);
      tb = f === 3 ? T : -1; if (f === 3) caen.forEach((c, i) => S.en(3, c[2] + 2.3, () => { S.saltan([c[0], 0.2, c[1]], 12, 3.4, 0.15); S.tiembla(0.3); if (i % 3 === 0) S.alSonar('impacto'); }));
      uFu.value = 0.12 * humo + fuerza * 0.75; penacho(humo > 0.01); fuente(fuerza > 0.01); bombas(f === 3); estelas(f === 3); halo.pon(sube > 0.3 ? 0.25 + fuerza * 0.6 + Math.sin(t * 3) * 0.04 : 0, 8 + fuerza * 12);
    },
  });
}

// ---------- El hielo: la ballena
// Una yubarta: cabeza ancha y chata con verrugas, garganta con pliegues, panza clara, aletas largas y cola con muesca. Mira a +x.
function ballena(padre) {
  const g = suelto(padre), A = 64, B = 72, L = { x: [3.85, 3.62, 3.1, 2.3, 1.3, 0.1, -1.1, -2.2, -3.1, -3.75], arriba: [0.05, 0.26, 0.46, 0.7, 0.98, 1.12, 0.98, 0.66, 0.38, 0.24], abajo: [0.08, 0.42, 0.78, 1.08, 1.18, 1.04, 0.74, 0.42, 0.24, 0.16], ancho: [0.08, 0.52, 0.86, 1.08, 1.22, 1.16, 0.88, 0.48, 0.2, 0.1] };
  const en1 = (l, v) => { const u = v * (l.length - 1), i = Math.min(l.length - 2, Math.floor(u)), d = u - i, a = l[Math.max(0, i - 1)], b = l[i], c = l[i + 1], e = l[Math.min(l.length - 1, i + 2)]; return 0.5 * (2 * b + (c - a) * d + (2 * a - 5 * b + 4 * c - e) * d * d + (3 * b - a - 3 * c + e) * d * d * d); };
  const pos = [], col = [], idx = [], oscuro = new THREE.Color(0x33698c), medio = new THREE.Color(0x6ba6c2), claro2 = new THREE.Color(0xf0f6f8), surco = new THREE.Color(0x8fa9b6), c = new THREE.Color();
  for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
    const v = i / A, x = en1(L.x, v), h = j / B * TAU, co = Math.cos(h), se = Math.sin(h), y0 = se > 0 ? en1(L.arriba, v) : en1(L.abajo, v), garganta = s(-se, 0.22, 0.42) * s(x, -0.9, 0.2), raya = Math.pow(Math.abs(Math.sin(h * 15)), 0.6), hunde = 1 - garganta * (1 - raya) * 0.07;
    pos.push(x, Math.sign(se) * Math.pow(Math.abs(se), 0.88) * y0 * hunde, Math.sign(co) * Math.pow(Math.abs(co), 0.8) * en1(L.ancho, v) * hunde);
    c.lerpColors(oscuro, medio, s(-se, -0.5, 0.25)); c.lerp(claro2, s(-se, 0.06, 0.3) * s(x, -2.9, -1)); c.lerp(surco, garganta * (1 - raya) * 0.95); if (se > 0.1) c.multiplyScalar(0.9 + 0.18 * sr(Math.floor(x * 5) * 13 + j, 3)); col.push(c.r, c.g, c.b);
    if (i < A && j < B) { const o = i * (B + 1) + j; idx.push(o, o + 1, o + B + 1, o + 1, o + B + 2, o + B + 1); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  poner(g, geo, mat(0xffffff, { vertexColors: true, roughness: 0.38, flatShading: false, side: THREE.DoubleSide })); const azul = mat(0x35698a, { flatShading: false, roughness: 0.42 }), blanca = mat(0xe8f0f4, { flatShading: false, roughness: 0.5 }), negro = M(0x0c1a24);
  // Boca, ojo, verrugas de la trompa, respiradero y aleta del lomo.
  const labio = [0.02, 0.09, 0.2, 0.32, 0.44, 0.52].map(v => { const h = -0.16 - v * 0.42; return [en1(L.x, v) + 0.02, Math.sin(h) * en1(L.abajo, v) * 1.12, Math.pow(Math.cos(h), 0.8) * en1(L.ancho, v) + 0.012]; });
  for (const l of [1, -1]) {
    for (let i = 0; i < 5; i++) { const [a, b] = [labio[i], labio[i + 1]]; barra(g, [a[0], a[1], a[2] * l], [b[0], b[1], b[2] * l], 0.03, 0.03, negro, 6); }
    bola(g, 0.12, M(0x3f7590), 1.2, -0.18, l * 1.14, 0.8); bola(g, 0.075, negro, 1.24, -0.17, l * 1.205); bola(g, 0.024, luz(0xffffff, 1), 1.29, -0.13, l * 1.265);
    for (let i = 0; i < 7; i++) { const v = 0.1 + i * 0.045, h = 0.55 + (i % 2) * 0.35; bola(g, 0.05 + sr(i) * 0.02, azul, en1(L.x, v), Math.sin(h) * en1(L.arriba, v), l * Math.pow(Math.cos(h), 0.8) * en1(L.ancho, v), 0.8); }
    bola(g, 0.07, negro, 1.35, 0.94, l * 0.09, 0.45);
  }
  { const d = new THREE.Shape(); d.moveTo(0.55, 0); d.quadraticCurveTo(0.05, 0.12, -0.4, 0.5); d.quadraticCurveTo(-0.3, 0.12, -0.5, 0); const q = poner(g, new THREE.ExtrudeGeometry(d, { depth: 0.05, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 3 }), azul, -1.35, 0.86, -0.025); q.rotation.z = 0.17; }
  const chapa = (forma, m, o) => { const e = new THREE.ExtrudeGeometry(forma, { depth: 0.05, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 14 }).rotateX(Math.PI / 2); return poner(o, e, m, 0, 0.025, 0); };
  // Cola: dos lóbulos en media luna con la muesca en el medio.
  const cola = suelto(g, -3.7, 0.03, 0), lob = new THREE.Shape(); lob.moveTo(0.15, 0); lob.bezierCurveTo(-0.15, 0.55, -0.35, 1.25, -1.05, 1.95); lob.bezierCurveTo(-1.05, 1.45, -1.0, 0.95, -0.78, 0.6); lob.bezierCurveTo(-0.7, 0.35, -0.72, 0.15, -0.58, 0); lob.bezierCurveTo(-0.72, -0.15, -0.7, -0.35, -0.78, -0.6); lob.bezierCurveTo(-1.0, -0.95, -1.05, -1.45, -1.05, -1.95); lob.bezierCurveTo(-0.35, -1.25, -0.15, -0.55, 0.15, 0); chapa(lob, azul, cola); fundir(cola);
  // Aletas del pecho, larguísimas, con el borde ondulado y claras por abajo.
  const aletas = [1, -1].map(l => { const a = suelto(g, 1.05, -0.62, l * 0.92), f = new THREE.Shape(); f.moveTo(0.32, 0); f.bezierCurveTo(0.42, l * 0.7, 0.22, l * 1.5, -0.42, l * 2.25); f.bezierCurveTo(-0.62, l * 2.2, -0.5, l * 1.9, -0.42, l * 1.7); f.bezierCurveTo(-0.5, l * 1.4, -0.3, l * 1.25, -0.28, l * 1.05); f.bezierCurveTo(-0.36, l * 0.8, -0.2, l * 0.5, -0.26, 0); chapa(f, azul, a); const b = chapa(f, blanca, a); b.position.y = -0.03; b.scale.set(0.96, 1, 0.98); fundir(a); return [a, l]; }); fundir(g); return { g, cola, aletas };
}
export function hielo(k, FASES) {
  const X = 0, Z = -13, R = 5.2, uC = { uR: { value: 0 }, uG: { value: 0.3 } }, uS = { uO: { value: 0 } }, uH = { uA: { value: 0 } };
  const grietas = mancha(k, 6.4, uC, `float r = length(p) * 1.05, a = atan(p.y, p.x); vec2 P = p * 5.2; float ra = abs(fract(a / 6.2831853 * 9.0 + (n3(vec3(P * 0.9, 1.0)) - 0.5) * 0.9) - 0.5), an = abs(fract(r * 3.6 + (n3(vec3(P * 1.3, 7.0)) - 0.5) * 0.9) - 0.5);
    float g = max(smoothstep(0.05 * uG / (r + 0.2), 0.0, ra), smoothstep(0.09 * uG, 0.0, an) * step(0.18, r) * step(mix(0.62, 0.45, uG), n3(vec3(P * 0.6, 3.0)))); o = g * mix(0.55, 1.0, uG) * smoothstep(uR, uR - 0.08, r) * smoothstep(1.0, 0.8, r); c = mix(vec3(0.95, 1.0, 1.0), vec3(0.05, 0.24, 0.38), smoothstep(0.3, 0.6, g));`); grietas.position.set(X, 0.03, Z);
  const agujero = mancha(k, R * 1.12, uH, `float a = atan(p.y, p.x), b = 0.9 + 0.05 * sin(a * 6.0) + 0.04 * sin(a * 11.0 + 2.0), r = length(p) / b; o = smoothstep(uA, uA - 0.03, r); float w = n3(vec3(p * 7.0 + uT * 0.25, uT * 0.4)); c = mix(vec3(0.02, 0.12, 0.22), vec3(0.08, 0.32, 0.46), w); c += vec3(0.7, 0.9, 1.0) * smoothstep(0.72, 0.8, w) * 0.35; c = mix(c, vec3(0.85, 0.96, 1.0), smoothstep(uA - 0.12, uA - 0.03, r) * 0.8);`); agujero.position.set(X, 0.045, Z); agujero.renderOrder = 1;
  const sombra = mancha(k, 4.4, uS, `vec2 q = p; float cuerpo = length(vec2(q.x * (q.x > 0.0 ? 1.25 : 1.0) - 0.05, q.y * (2.5 + max(0.0, -q.x) * 4.2))), cola = length(vec2((q.x + 0.74 + abs(q.y) * 0.75) * 8.0, q.y * 3.0)), al = length(vec2((q.x - 0.32 + abs(q.y) * 1.1) * 7.5, (abs(q.y) - 0.3) * 3.0)); float f = min(cuerpo / 0.86, min(cola, al / 0.9)); o = smoothstep(1.12, 0.75, f) * uO; c = vec3(0.02, 0.1, 0.2);`); sombra.position.set(X, 0.02, Z);
  const w = ballena(k.g), PZ = 34, pos = Array.from({ length: PZ }, (_, i) => { const r = Math.sqrt((i + 0.5) / PZ) * R * 0.98, a = i * 2.39996; return [X + Math.cos(a) * r, Z + Math.sin(a) * r, 0.62 + sr(i) * 0.5, r, a]; });
  let quiebre = 0, golpe = 0, vuela = 0, tt = 0;
  const placas = copias(k, new THREE.CylinderGeometry(1, 0.86, 0.34, 6), mat(0xcdeefb, { roughness: 0.2, emissive: 0x2a7ab0, emissiveIntensity: 0.2 }), PZ, (o, i) => {
    const [x, z, tam, r, a] = pos[i], afuera = r > R * 0.52 ? 1 : 0, v = Math.max(0, vuela - r * 0.05), salto = v > 0 && v < 1.7 ? v * (7 - r * 0.7) - v * v * (7 - r * 0.7) / 1.7 : 0, abre = quiebre * (0.25 + (afuera ? 0.7 : 1.9) * s(vuela, 0, 1.6)), b = Math.sin(tt * 1.1 + i * 2) * 0.07 * quiebre;
    o.position.set(x + Math.cos(a) * abre, -0.12 + 0.1 * quiebre + golpe * Math.exp(-r * 0.45) * (1.2 + sr(i, 3)) + b + salto, z + Math.sin(a) * abre); o.rotation.set((sr(i, 4) - 0.5) * golpe * 1.4 + salto * (sr(i, 6) - 0.5) + b, i, (sr(i, 5) - 0.5) * golpe * 1.4 + salto * (sr(i, 7) - 0.5) + b); o.scale.set(tam, 1, tam * 0.9).multiplyScalar(1 - 0.35 * quiebre * s(vuela, 0, 1.6)); });
  const lomo = (t, x, z, giro, y, cae = 0) => { w.g.position.set(x, y, z); w.g.rotation.set(0, giro, cae, 'YXZ'); w.cola.rotation.z = Math.sin(t * 2) * 0.35; for (const [a, l] of w.aletas) a.rotation.x = l * (0.35 + Math.sin(t * 1.3) * 0.2); };
  historia(k, FASES, {
    foco: [X, 1.5, Z], alto: 1.6, lejos: 20, cielo: 0x2a4a6a, colores: [0xffffff, 0xd8f2ff, 0xa8dcf2],
    cuadro(p, t, dt, S) {
      tt = t; const f = S.fase, T = S.T; // Al principio son apenas unas líneas finas que avanzan despacio; se abren de verdad cuando la ballena golpea.
      const abren = s(p[2], 1, 1.3) * 0.35 + s(p[2], 2.2, 2.5) * 0.3 + s(p[2], 3.4, 3.7) * 0.35; uC.uR.value = 0.5 * s(p[0], 0.9, 6.4) + 0.58 * abren; uC.uG.value = 0.3 + 0.7 * abren; grietas.visible = p[0] > 0.9 && p[3] < 3; S.suena(0, 0.9, '@mar-hielo-cruje:0.45');
      // La sombra da vueltas por debajo y se va al fondo antes de cada golpe.
      const nada2 = p[1] + p[2], ang = nada2 * 0.75 + 2, sr2 = 2.3; uS.uO.value = 0.62 * s(p[1], 0.6, 3) * (1 - s(p[2], 0.2, 0.9)); sombra.visible = uS.uO.value > 0.01; sombra.position.set(X + Math.cos(ang) * sr2, 0.02, Z + Math.sin(ang) * sr2); sombra.rotation.y = -ang - Math.PI / 2;
      S.suena(1, 1.4, '@mar-ballena-canto:0.7'); S.suena(1, 6, '@mar-ballena-canto:0.4:2');
      golpe = 0; for (const x of [1, 2.2, 3.4]) { S.en(2, x, () => { S.alSonar('impacto'); S.alSonar(x > 3 ? '@mar-hielo-rompe:1' : '@mar-hielo-cruje:0.9:2'); S.tiembla(0.55); S.saltan([X, 0.2, Z], 30, 3, 0.1, { peso: 8, abre: 1.4 }); }); if (f === 2 && T > x) golpe = Math.max(golpe, Math.exp(-(T - x) * 3.4) * (x > 3 ? 1.5 : 0.8)); }
      quiebre = s(p[2], 3.4, 4.2); vuela = Math.max(0, p[3] - 2.3); placas(p[2] > 1 || quiebre > 0); uH.uA.value = quiebre * (0.72 + 0.28 * s(vuela, 0, 0.8)); agujero.visible = quiebre > 0;
      S.suena(2, 5, '@ola-escurre:0.5'); S.suena(2, 7, '@mar-ballena-canto:0.6');
      // La aleta y el lomo cortan el agua; en la última fase salta entera y al final queda dando vueltas.
      const vuelta = f === 2 ? T : p[3] > 7.5 ? t * 0.55 : 0; w.g.visible = false;
      if ((f === 2 && T > 4.2 && T < 9.6) || p[3] > 8 || (S.dano === 3 && f < 0)) { const a = f === 2 ? 2.2 + T * 0.62 : t * 0.35, y = f === 2 ? -1.75 + 1.1 * pulso(T, 4.3, 9.4, 1) : -2.4 + 1.6 * s(Math.sin(t * 0.5), -0.1, 0.7), r = 2.3; w.g.visible = true; lomo(t, X + Math.cos(a) * r, Z + Math.sin(a) * r, -a - Math.PI / 2, y, Math.sin(t * 0.9) * 0.05); if (y > -1.4 && Math.random() < dt * (f === 2 ? 14 : 5)) S.saltan([X + Math.cos(a + 0.6) * r, 0.1, Z + Math.sin(a + 0.6) * r], 2, 1.4, 0.07); const c = t * 0.5 % TAU; if (f < 0 && c > 0.9 && c < 1.3 && Math.random() < dt * 40) S.saltan([X + Math.cos(a + 0.9) * r, 0.5, Z + Math.sin(a + 0.9) * r], 4, 3.4, 0.08, { abre: 0.2 }); }
      if (f === 3) {
        S.suena(3, 0.1, '@mar-ballena-canto:0.5'); if (T < 2.2) S.tiembla(T * 0.25); S.en(3, 2.2, () => { S.alSonar('@mar-hielo-rompe:1'); S.tiembla(0.9); S.saltan([X - 1.5, 0.2, Z], 130, 6.5, 0.15, { abre: 0.7 }); });
        const v = (T - 2.1) / 3.5; if (v > 0 && v < 1.12) { w.g.visible = true; lomo(t, X - 2.9 + v * 5.6, Z, 0, Math.sin(Math.min(1.1, v) * Math.PI) * 6.2 - 3 * (1 - Math.sin(Math.min(1, v) * Math.PI)), Math.cos(Math.min(1, v) * Math.PI) * 1.15); w.g.rotation.x = -0.35 - v * 1.2; if (v < 0.75 && Math.random() < dt * 50) S.saltan([w.g.position.x - 2, w.g.position.y - 1, Z], 3, 1.2, 0.09); }
        S.suena(3, 3.4, '@mar-ballena-salto:1'); S.en(3, 5.2, () => { S.alSonar('impacto'); S.tiembla(1); S.saltan([X + 2.2, 0.2, Z], 130, 7, 0.17, { abre: 0.9 }); }); S.suena(3, 9.6, '@mar-ballena-canto:0.5');
      }
    },
  });
}

// Zetas que suben de quien duerme, crecen, se mecen y se deshacen. Se corren hacia la isla para que asomen en la vista de siempre.
function dibujoZeta(k) {
  const lienzo = document.createElement('canvas'); lienzo.width = lienzo.height = 128;
  const x = lienzo.getContext('2d'); x.font = '900 112px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = 16; x.strokeStyle = '#4a3478'; x.strokeText('z', 64, 52); x.fillStyle = '#fff6dc'; x.fillText('z', 64, 52);
  const dibujo = new THREE.CanvasTexture(lienzo); dibujo.colorSpace = THREE.SRGBColorSpace; k.propios.push(dibujo); return dibujo;
}
function ronquido(k, dibujo, N = 4, talla = 1) {
  const DURA = 6.4, zetas = Array.from({ length: N }, () => { const m = new THREE.SpriteMaterial({ map: dibujo, transparent: true, depthWrite: false, fog: false }), q = new THREE.Sprite(m); q.visible = false; k.propios.push(m); k.g.add(q); return q; });
  return (t, p, cuanto) => zetas.forEach((q, i) => {
    const v = (t / DURA + i / N) % 1, o = s(v, 0, 0.12) * (1 - s(v, 0.72, 1)) * cuanto; q.visible = o > 0.01; if (!q.visible) return;
    q.material.opacity = o; q.material.rotation = Math.sin(v * 7 + i) * 0.22; q.scale.setScalar((0.7 + v * 1.3) * talla);
    q.position.set(p.x + 0.6 + v * 4.6, p.y + 1.6 + v * 3, p.z + Math.sin(v * 8) * 0.4);
  });
}

// ---------- La gran tortuga: todas duermen; las suyas se van mientras sigue dormida, despierta sola, las busca y vuelve a su hogar
export function tortuga(k, FASES) {
  const tor = k.tortuga, { cab, q, parpados, quijada, aletas, piel, sueno } = tor, cuello = [0, 1, 2, 3].map(() => bola(suelto(q), 1.25, piel, 0, 0, 0, 0.9).parent), ojo = destello(k, 0xffd878, cab); ojo.position.set(1.8, 0.6, -1.35);
  poner(quijada, new THREE.IcosahedronGeometry(1, 1).scale(0.95, 0.12, 0.62), M(0xd86a7a), 0.95, 0.12, 0); tor.viaje = 0;
  // Párpados enteros para dormir: los de siempre no llegan a tapar la pupila.
  const tapas = [1, -1].map(l => { const g = suelto(cab, 1.6, 0.54, l * 1.1), m = M(0x55806a); poner(g, new THREE.SphereGeometry(0.7, 16, 12), m, 0, -0.06, 0); const a = poner(g, new THREE.TorusGeometry(0.62, 0.06, 6, 18, Math.PI * 0.8), M(0x1c2c22), 0.06, -0.06, l * 0.3); a.rotation.set(l * 0.12, 0, Math.PI * 1.1); return [g, l]; });
  const zeta = dibujoZeta(k), zetas = ronquido(k, zeta), otras = manada(k, q.rotation.y), roncan = otras.cabezas.map(() => ronquido(k, zeta, 2, 1.7));
  // El llanto va pegado a la cabeza: se junta en el borde de abajo del ojo, baja por la mejilla y recién en la mandíbula se suelta y cae.
  let llora = 0; const cejas = suelto(cab); for (const l of [1, -1]) { const e = poner(cejas, new THREE.CapsuleGeometry(0.1, 0.66, 3, 8), M(0x35573f), 1.84, 1.12, l * 1.16); e.quaternion.setFromUnitVectors(ARRIBA, V.set(0.62, 0.5, -l * 0.6).normalize()); }
  const agua = claro(0x9fe2ff, 0.9, { emissive: 0x58b8f0, emissiveIntensity: 0.45, roughness: 0.15 }), SUELTA = 0.62, DURA = 2.3, NL = 6;
  // La mejilla: u va de 0, en el lagrimal, a 1, en la mandíbula. Sigue la redondez del cráneo.
  const mejilla = (u, l, v) => { const a = mezcla(0.02, -0.72, u), x = 1.86 + u * 0.1, r = Math.sqrt(1 - ((x - 0.9) / 1.875) ** 2); return v.set(x, 0.2 + 1.33 * r * Math.sin(a), l * 1.47 * r * Math.cos(a)); };
  const surcos = suelto(cab); for (const l of [1, -1]) { const w = poner(surcos, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(u => mejilla(u, l, new THREE.Vector3()))), 14, 0.065, 6), agua, 0, 0, 0); w.castShadow = false; const lago = poner(surcos, new THREE.SphereGeometry(0.15, 12, 8), agua, 0, 0, 0); mejilla(0, l, lago.position); lago.scale.set(1.5, 0.75, 0.9); lago.castShadow = false; }
  const vez = i => { const x = tt / DURA + (i >> 1) / 3 + (i % 2) * 0.17; return x - Math.floor(x); }, donde = Array.from({ length: NL }, () => ({ v: 0, p: new THREE.Vector3(), hay: false })), gota = new THREE.SphereGeometry(1, 10, 8);
  const ruedan = copias(k, gota, agua, NL, (o, i) => { const v = vez(i); if (v >= SUELTA) return nada(o); const x = v / SUELTA, u = s(x, 0.3, 1.25) / s(1, 0.3, 1.25); mejilla(u, i % 2 ? 1 : -1, o.position); const e = 0.2 * s(x, 0, 0.35) * llora + 0.0001; o.scale.set(e, e * (1 + u * 0.35), e); }, cab);
  const caen = copias(k, gota.clone(), agua, NL, (o, i) => { const v = vez(i), d = donde[i]; if (v < SUELTA) { d.hay = false; return nada(o); } if (!d.hay) { d.hay = true; cab.localToWorld(mejilla(1, i % 2 ? 1 : -1, d.p)); } const y = (v - SUELTA) * DURA; o.position.copy(d.p); o.position.y -= 4.6 * y * y; const e = 0.172 * (1 - s(v, 0.88, 1)) * llora + 0.0001; o.scale.set(e * 0.9, e * (1.35 + y * 0.7), e * 0.9); });
  let tt = 0, ola = -1, otro = 0;
  const ondas = copias(k, new THREE.TorusGeometry(1, 0.05, 6, 40), claro(0xfff0c8, 0.55, { emissive: 0xffd890, emissiveIntensity: 0.8 }), 6, (o, i) => { const v = (ola - i * 0.28) / 1.5; if (v <= 0 || v >= 1) return nada(o); cab.getWorldPosition(V); cab.getWorldQuaternion(o.quaternion); W.set(1, -0.1, 0).applyQuaternion(o.quaternion); o.quaternion.setFromUnitVectors(FRENTE, W); o.position.copy(V).addScaledVector(W, 2 + v * 3.5); o.scale.setScalar(0.5 + v * 2.6); o.scale.z = 1 - v; });
  // El otro sueño: un sol de papel y peces de luz que vuelan en cardumen.
  const sol = suelto(k.g, 15, 7, -21), disco = poner(sol, new THREE.SphereGeometry(3, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffe9b0, fog: false })); disco.castShadow = false; k.propios.push(disco.material); const brilla = destello(k, 0xffc27a, sol), rayitos = suelto(sol);
  { const m = new THREE.MeshBasicMaterial({ color: 0xffb765, fog: false, side: THREE.DoubleSide }); k.propios.push(m); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, l = i % 2 ? 1.1 : 1.8, r = poner(rayitos, new THREE.ConeGeometry(0.34, l, 4).scale(1, 1, 0.25), m, Math.cos(a) * (3.7 + l / 2), Math.sin(a) * (3.7 + l / 2), 0); r.rotation.z = a - Math.PI / 2; r.castShadow = false; } }
  const NP = 54, tonos = [0xffa25a, 0xffffff, 0xff7a9a, 0x6ad0e8], cuerpoPez = new THREE.SphereGeometry(1, 14, 10).scale(0.52, 0.24, 0.17), colaPez = new THREE.ConeGeometry(0.26, 0.5, 4).scale(1, 1, 0.16).rotateZ(-Math.PI / 2).translate(-0.68, 0, 0), velo = new THREE.ConeGeometry(0.16, 0.42, 4).scale(1, 1, 0.14).rotateZ(0.7).translate(-0.05, 0.27, 0);
  const pez = (o, i) => { const j = i % 3, a = tt * [0.2, -0.15, 0.17][j] + j * 2.1 + Math.floor(i / 3) * 0.075, l = [1, -1, 1][j], r = [14.2, 17.5, 20][j] + Math.sin(i * 1.7) * 0.9; o.position.set(Math.cos(a) * r, [3.6, 5.8, 1.4][j] + Math.sin(a * 3 + i) * 0.5 + sr(i, 4) * 1.3, Math.sin(a) * r); o.rotation.set(0, -a - l * Math.PI / 2 + Math.sin(tt * 6 + i) * 0.16, Math.sin(tt * 1.3 + i) * 0.12, 'YXZ'); o.scale.setScalar((0.8 + sr(i, 5) * 0.55) * s(otro * 1.6 - 0.5 - sr(i, 6) * 0.35, 0, 0.3) + 0.0001); };
  const peces = [cuerpoPez, colaPez, velo].map((geo, n) => { const f = copias(k, geo, mat(0xffffff, { roughness: 0.35, flatShading: n > 0, emissive: 0xffb890, emissiveIntensity: 0.28 }), NP, pez), c = new THREE.Color(); for (let i = 0; i < NP; i++) f.malla.setColorAt(i, c.set(tonos[Math.floor(i / 3) % 4])); return f; });
  historia(k, FASES, {
    foco: [-10, 0, 4.4], toma: [[-34, 13, 19, -3, -0.5, -1], [-27, 4.5, 9, -9.4, 0, 3], [-27, 3.6, 10, -8.8, -0.9, 2.6], [-27, 12, 24, -4, -1, -2]], tomaAlta: [[-34, 18, 25, -3, -0.5, -1.5], [-31, 7, 15, -9.6, 0.4, 3.4], [-30.5, 5, 16.4, -8.3, -2.3, 3.9], [-31, 17, 33, -4, 0, -2]], cielo: 0x241a48, brasa: 0xffd8ff, colores: [0xffe6b0, 0xffc0d8, 0xc8f0ff],
    cuadro(p, t, dt, S) {
      tt = t; const f = S.fase, T = S.T, alza = s(p[1], 2.4, 5.6), duerme = 1 - alza, sale = f === 1 ? pulso(T, 5.6, 9.9, 0.9) * 0.7 : 0, llama = f === 3 ? pulso(T, 0.7, 7.2, 0.6) : 0, grita = llama, nado = s(p[2], 0.5, 2.6), fuerte = f === 2 ? s(T, 0.5, 2) * (1 - s(T, 6, 8.4) * 0.85) : 0.4 * nado * (1 - s(p[3], 0, 2)) + (f === 3 ? 0.5 * pulso(T, 0.5, 9, 1.5) : 0);
      otro = Math.min(1, Math.max(0, (p[3] - 1) / 7.5)); otro *= otro * (3 - 2 * otro);
      // Despierta sola: mira a un lado y al otro, y no hay nadie. Nada buscándolas, y como no las encuentra baja la cabeza y llora hasta que las suyas le responden.
      llora = s(p[2], 8, 9.4) * (1 - s(p[3], 4.4, 7)); const abajo = llora * (1 - llama), busca = f === 1 ? pulso(T, 5.8, 7.8, 0.6) - pulso(T, 7.5, 9.8, 0.6) : f === 2 ? pulso(T, 1.8, 3.6, 0.6) - pulso(T, 3.3, 5.2, 0.6) + pulso(T, 5, 6.6, 0.5) - pulso(T, 6.3, 8, 0.5) : 0, triste = Math.max(llora, s(p[1], 6.6, 8.2) * 0.75 * (1 - s(p[3], 4.4, 7))), solloza = abajo * (Math.sin(t * 2.6) * 0.5 + Math.max(0, Math.sin(t * 9)) * 0.22);
      cejas.visible = triste > 0.02; cejas.scale.setScalar(0.88 + triste * 0.12); surcos.visible = llora > 0.02; surcos.scale.setScalar(0.94 + llora * 0.06);
      S.suena(0, 2.3, '@mar-tortuga-despierta:0.45'); for (const [x, v] of [[6.4, 0.5], [8.5, 0.4], [10.7, 0.25]]) S.suena(0, x, `@mar-tortuga-vuela:${v}:2`); S.suena(1, 0.6, '@mar-tortuga-despierta:0.8'); S.suena(1, 6.2, 'viento'); for (const x of [0.7, 3.4]) S.suena(2, x, '@mar-tortuga-vuela:0.85:2'); S.suena(2, 7.9, '@mar-tortuga-llora:0.9'); S.suena(3, 0.7, '@mar-tortuga-hogar:1'); S.suena(3, 4.6, '@mar-sueno-cambia:0.6'); S.en(3, 0.9, () => S.tiembla(0.5));
      if (grita > 0.5) S.tiembla(0.4); ola = f === 3 && T < 7.6 ? (T - 0.9) % 3.3 : -1; ondas(ola > 0 && ola < 3.6);
      // Dormida: la cabeza caída, los ojos cerrados y una respiración lenta. Abre un ojo primero y el otro después.
      const respira = Math.sin(t * 0.9) * 0.1 * duerme, quieta = f === 0 ? 1 : f === 1 ? 1 - s(T, 9, 10) : 0;
      cab.position.set(12 + (sale + llama * 0.7) * 2.3 - duerme * 0.35, cab.position.y + (sale + llama * 1.1) * 1.4 - duerme * 0.75 + respira - abajo * 0.45 + solloza * 0.12, 0); cab.rotation.set(0, cab.rotation.y * (1 - quieta) * alza * (1 - Math.max(llora, llama)) + busca * 0.95, mezcla(cab.rotation.z, -0.06, duerme) - grita * 0.05 + llama * 0.38 - abajo * 0.1 + solloza * 0.05 + Math.sin(t * 33) * 0.02 * grita, 'YXZ');
      cuello.forEach((c, i) => { const v = (i + 1) / 5; c.visible = sale + llama > 0.02; c.position.set(mezcla(11, cab.position.x, v), mezcla(-1.15, cab.position.y - 0.1, v), 0); }); quijada.rotation.z = -grita * 0.62 - (f === 1 ? pulso(T, 4.2, 5.8, 0.6) * 0.3 : 0);
      cab.updateWorldMatrix(true, false); ruedan(llora > 0.02); caen(llora > 0.02);
      for (const [o, l] of parpados) { const abre = l < 0 ? s(p[1], 1.6, 2.5) : s(p[1], 3.2, 3.9); if (abre < 1) o.rotation.x = l * mezcla(0.85, -1.15, abre); else if (llora > 0) o.rotation.x = mezcla(o.rotation.x, l * (-0.35 + Math.max(0, Math.sin(t * 2.6)) * 0.45), llora); o.rotation.z = llora * 0.5; } for (const [o, l] of tapas) { const abre = l < 0 ? s(p[1], 1.6, 2.5) : s(p[1], 3.2, 3.9); o.visible = abre < 0.97; o.scale.set(1, 1 - abre * 0.85, 1); o.position.y = 0.54 + abre * 0.5; } ojo.pon(f === 1 ? pulso(T, 1.8, 5.4, 0.6) * 0.6 : grita * 0.5, 2.6);
      cab.getWorldPosition(V); zetas(t, V, 1 - s(p[1], 0.8, 2.2));
      // Las otras duermen con ella. Se despiertan de a una, dan la vuelta, una detrás de otra, y se pierden en la niebla. Al final vuelven a rodearla.
      otras.cuadro(t, { despierta: p[0], vuelve: i => llegada(p[3], i), llama: i => (f === 3 ? respuesta(T, i) : 0) });
      roncan.forEach((z, i) => z(t + i * 1.9, otras.cabezas[i], p[0] > 7 ? 0 : otras.duerme(i, p[0]) * 0.9));
      if (f === 3) for (const i of [0, 1, 2, 7, 8, 9, 10]) S.en(3, 4.3 + ((i * 5) % 12) * 0.32, () => { W.copy(otras.cabezas[i]); S.saltan([W.x, -6, W.z], 9, 3.2, 0.24, { peso: 2.5, color: 0xffffff }); });
      // Las aletas: quietas, después una brazada larga y pareja, y al final el ritmo tranquilo de siempre.
      for (const [a, l, ang, fz, fase] of aletas) { const b = Math.sin(t * 2.3 + fase), h = Math.cos(t * 2.3 + fase); a.rotation.x = mezcla(-l * 0.06, mezcla(a.rotation.x, -l * b * 0.62 * fz, fuerte), nado); a.rotation.y = mezcla(-l * ang, mezcla(a.rotation.y, -l * (ang + h * 0.42 * fz), fuerte), nado); a.rotation.z = nado * fuerte * h * 0.22; }
      q.position.y = nado * ((Math.sin(t * 2.3 + 0.8) - 1) * 0.12 * fuerte + Math.sin(t * 0.75) * 0.05); tor.viaje += dt * nado * (1 + fuerte * 3.2) * (1 - llora * 0.75); S.viaje = tor.viaje; S.etapa = otro; S.cambio = s(otro, 0.14, 0.3);
      // Lo que llena el primer sueño aparece cuando empieza a nadar, y se va con el cambio.
      const m = sueno.cielo.uniforms; m.uVivo.value = nado; m.uCambio.value = otro; tor.estelas.opacity = 0.9 * nado * (1 - otro); const se2 = s(otro, 0.1, 0.6);
      sueno.seres.forEach(([o, e], i) => { const v = s(p[2], 1.4 + i * 0.45, 3 + i * 0.45) * (1 - s(p[3], 0.1, 1.3)); o.visible = v > 0.01; o.scale.setScalar(e * v + 0.0001); }); sueno.colgantes.forEach(([o], i) => { const v = s(p[2], 1 + i * 0.3, 2.4 + i * 0.3) * (1 - se2); o.visible = v > 0.01; o.scale.setScalar(v + 0.0001); }); sueno.luna.scale.setScalar(1 - se2 + 0.0001); sueno.luna.visible = se2 < 0.99;
      const nace = s(otro, 0.35, 0.95), hay = otro > 0.01; sol.visible = hay; sol.scale.setScalar(nace + 0.0001); sol.position.y = mezcla(-6, 7, nace) + Math.sin(t * 0.3) * 0.3; sol.rotation.y = -0.6; rayitos.rotation.z = t * 0.08; brilla.pon(0.75 * nace, 17);
      for (const h of peces) h(otro > 0.2);
      if (f === 3 && T > 1 && T < 8 && Math.random() < dt * 24) { const a = Math.random() * TAU, r = 9 + Math.random() * 7; S.saltan([Math.cos(a) * r, -3 + Math.random() * 6, Math.sin(a) * r], 1, 1, 0.1, { peso: -0.6 }); }
    },
  }); k.secuencia.nuevo = { cielo: new THREE.Color(0xffe2c6), sol: new THREE.Color(0xfff0cc), suelo: new THREE.Color(0xf0b8a0) };
}

// ---------- Las nubes: el dragón de tormenta
export function nubes(k, FASES) {
  let cierra = 0, tt = 0, c0 = 0, hondo = 0; const TORM = 170;
  const lugar = Array.from({ length: 34 }, (_, i) => [Math.PI + (i + sr(i)) / 34 * Math.PI, 18 + sr(i, 2) * 8, 5 + sr(i, 3) * 5]);
  const tormenta = copias(k, new THREE.IcosahedronGeometry(1, 2), mat(0x4a5470, { roughness: 1, flatShading: false, emissive: 0x1c2238, emissiveIntensity: 0.5 }), TORM, (o, i) => { const [a, r, y] = lugar[i % 34], e = Math.floor(i / 34), b = (1.9 + sr(i % 34, 4) * 1.5) * (e ? 0.8 : 1), A = a + Math.sin(tt * 0.1 + i % 34) * 0.05; o.position.set(Math.cos(A) * (r + (1 - cierra) * 20) + Math.cos(e * 1.7 + i) * (e ? b : 0), y + (e % 2) * 0.5, Math.sin(A) * (r + (1 - cierra) * 20) + Math.sin(e * 1.7 + i) * (e ? b * 0.6 : 0)); o.scale.set(b, b * 0.62, b).multiplyScalar(cierra + 0.0001); });
  const rayo = relampagos(k, 0xdfe8ff, 6); let cada = 0.6;
  // El dragón: un camino alrededor de la isla que el cuerpo entero sigue.
  let fuga = 0; const N = 64, camino = (c, v) => { const R = (12.6 + Math.sin(c * 2.3) * 1.1) * (1 + fuga * 1.5); return v.set(Math.cos(c) * R, hondo + fuga * 15 + Math.sin(c * 3) * 1.15 + Math.sin(c * 1.3) * 0.4, Math.sin(c) * R); }, P = new THREE.Vector3(), Q = new THREE.Vector3(), mira = new THREE.Matrix4();
  const orienta = (o, c) => { camino(c, P); camino(c + 0.02, Q); o.position.copy(P); mira.lookAt(Q, P, ARRIBA); o.quaternion.setFromRotationMatrix(mira); };
  const grosor = i => 0.78 * (i < 6 ? 0.72 + i * 0.05 : 1) * (1 - Math.pow(i / N, 2.4) * 0.88), paso = 0.036;
  const cuerpo = copias(k, new THREE.SphereGeometry(1, 14, 10), mat(0x2f6a8a, { roughness: 0.45, emissive: 0x123a66, emissiveIntensity: 0.5 }), N, (o, i) => { orienta(o, c0 - (i + 1.6) * paso); const g = grosor(i); o.scale.set(g, g, g * 1.15); });
  const vientre = copias(k, new THREE.SphereGeometry(1, 10, 8), M(0xe8d49a), N, (o, i) => { orienta(o, c0 - (i + 1.6) * paso); const g = grosor(i); o.translateY(-g * 0.24); o.scale.set(g * 0.8, g * 0.84, g * 0.8); });
  const cresta = copias(k, new THREE.ConeGeometry(0.3, 1.1, 5), luz(0x8ae0ff, 0.9), N, (o, i) => { orienta(o, c0 - (i + 1.6) * paso); const g = grosor(i); o.translateY(g * 1.15); o.rotateX(0.7); o.scale.setScalar(g); });
  const cab = suelto(k.g), d1 = suelto(cab), azul = M(0x35789a), crema = M(0xe8d49a), oroM = oro();
  // Cuatro patas de verdad: muslo, codo con penacho, canilla escamada y una garra de cuatro dedos. Van recogidas y reman con el vuelo.
  const garra = M(0xf6ead0), penacho = luz(0x8ae0ff, 0.6), patas = [[10, 1], [10, -1], [31, 1], [31, -1]].map(([n, l], j) => {
    const g = suelto(k.g), e = j < 2 ? 1 : 1.12, muslo = suelto(g, l * 0.34, -0.2, 0); poner(muslo, new THREE.SphereGeometry(1, 14, 10).scale(0.34, 0.6, 0.44), azul, l * 0.2, -0.32, -0.08).rotation.set(0.45, 0, l * 0.35); barra(muslo, [l * 0.28, -0.5, -0.2], [l * 0.42, -0.98, -0.5], 0.27, 0.17, azul, 10); bola(muslo, 0.19, azul, l * 0.42, -0.98, -0.5);
    for (const [a, b, z] of [[0.1, 0.12, -1.05], [0, -0.1, -1.0], [0.18, 0.3, -0.95]]) barra(muslo, [l * 0.42, -0.95, -0.55], [l * (0.42 + a), -0.95 + b, z - 0.1], 0.09, 0.01, penacho, 5);
    const canilla = suelto(muslo, l * 0.42, -0.98, -0.5); barra(canilla, [0, 0, 0], [l * 0.04, -0.52, 0.52], 0.17, 0.115, azul, 10); for (let i = 1; i < 4; i++) bola(canilla, 0.13 - i * 0.012, oroM, l * 0.04 * i / 4, -0.52 * i / 4 + 0.07, 0.52 * i / 4 + 0.07, 0.6);
    const pie = suelto(canilla, l * 0.04, -0.54, 0.54); poner(pie, new THREE.SphereGeometry(1, 12, 8).scale(0.2, 0.13, 0.24), azul, 0, 0, 0.05);
    for (const d of [-0.5, 0, 0.5]) { const x = Math.sin(d), z = Math.cos(d); barra(pie, [x * 0.1, 0, 0.1], [x * 0.36, 0.03, z * 0.42], 0.085, 0.07, azul, 7); bola(pie, 0.085, azul, x * 0.36, 0.03, z * 0.42); barra(pie, [x * 0.36, 0.03, z * 0.42], [x * 0.5, -0.05, z * 0.62], 0.065, 0.04, garra, 6); barra(pie, [x * 0.5, -0.05, z * 0.62], [x * 0.54, -0.22, z * 0.68], 0.04, 0.004, garra, 6); } barra(pie, [0, 0, -0.08], [0, -0.05, -0.3], 0.07, 0.05, azul, 6); barra(pie, [0, -0.05, -0.3], [0, -0.2, -0.42], 0.045, 0.004, garra, 6); fundir(pie); fundir(canilla); fundir(muslo); g.scale.setScalar(e * 1.25); return { g, n, l, j, muslo, canilla, pie };
  });
  const lejano = destello(k, 0xbfd8ff);
  // La cabeza mira a +z.
  poner(cab, new THREE.SphereGeometry(1, 16, 12).scale(0.95, 0.82, 1.1), azul); poner(cab, new THREE.SphereGeometry(1, 14, 10).scale(0.6, 0.38, 1.05), azul, 0, 0.02, 1.25); bola(cab, 0.3, azul, 0.3, 0.26, 2.05); bola(cab, 0.3, azul, -0.3, 0.26, 2.05); poner(d1, new THREE.SphereGeometry(1, 12, 8).scale(0.52, 0.2, 0.95), crema, 0, -0.1, 1.05); poner(d1, new THREE.SphereGeometry(1, 10, 6).scale(0.34, 0.1, 0.8), M(0xd84a4a), 0, 0.08, 1.05); d1.position.set(0, -0.38, 0.15);
  for (const l of [1, -1]) {
    bola(cab, 0.24, luz(0xffe04a, 1.6), l * 0.56, 0.42, 0.72); bola(cab, 0.1, M(0x201008), l * 0.66, 0.44, 0.9); const ceja = caja(cab, 0.5, 0.14, 0.5, azul, l * 0.55, 0.6, 0.7); ceja.rotation.z = -l * 0.4;
    barra(cab, [l * 0.4, 0.65, -0.1], [l * 0.85, 1.6, -1], 0.17, 0.1, oroM, 7); barra(cab, [l * 0.85, 1.6, -1], [l * 0.75, 2.2, -1.9], 0.1, 0.02, oroM, 7); barra(cab, [l * 0.78, 1.45, -0.85], [l * 1.4, 1.95, -0.9], 0.07, 0.015, oroM, 6);
    for (let i = 0; i < 4; i++) { cono(cab, 0.075, 0.3, 5, M(0xffffff), l * 0.42, -0.52, 1 + i * 0.32).rotation.x = Math.PI; const m = poner(cab, new THREE.ConeGeometry(0.3, 1.5, 5).rotateX(-Math.PI / 2 - 0.2), M(0xf4f8ff), l * (0.5 + i * 0.12), 0.3 - i * 0.32, -1); m.rotation.y = -l * (0.25 + i * 0.12); }
  }
  fundir(cab); fundir(d1); const vista = destello(k, 0xaee4ff, cab); vista.position.set(0, 0.3, 1.2); const bigote = copias(k, new THREE.SphereGeometry(0.07, 6, 4), oroM, 28, (o, i) => { const l = i % 2 ? 1 : -1, j = i >> 1, v = j / 13; o.position.set(l * (0.45 + v * 1.5 + Math.sin(tt * 3 - j * 0.5) * 0.2 * v), 0.05 + Math.sin(tt * 2.4 - j * 0.6) * 0.35 * v, 2 - v * 2.6); o.scale.setScalar(1.3 - v); }, cab);
  historia(k, FASES, {
    foco: [0, 2, -13], alto: 1.8, lejos: 21, cielo: 0x252c42, brasa: 0xb8d0ff, colores: [0xeaf4ff, 0x9ad4ff],
    cuadro(p, t, dt, S) {
      // El dragón abre la tormenta y se va con ella: al final el cielo queda como al principio.
      tt = t; const f = S.fase, T = S.T, limpia = s(p[3], 8.4, 13.2); cierra = s(p[0], 0.4, 6) * (1 - limpia); S.sombra = 0.8 * s(p[0], 0.8, 6.5) * (1 - limpia); tormenta(cierra > 0.01); k.nube.color.setRGB(1 - cierra * 0.42, 1 - cierra * 0.36, 1 - cierra * 0.24); k.nube.emissiveIntensity = 0.35 - cierra * 0.24;
      S.suena(0, 0.3, '@mar-tormenta:0.75'); S.en(0, 5.4, () => { S.alSonar('@mar-trueno:0.5:3'); S.ilumina(0.12); });
      if (p[1] > 0.4 && limpia < 0.25) { cada -= dt; if (cada < 0) { cada = f === 1 ? 1 + Math.random() * 0.8 : f === 3 ? 1.6 + Math.random() : f === 2 ? 3.4 + Math.random() * 2 : 5 + Math.random() * 7; const a = Math.PI * (1.12 + Math.random() * 0.76), r = 11 + Math.random() * 5; rayo.lanza(Math.cos(a) * r, 7.5, Math.sin(a) * r, 9.5); if (f >= 0) { S.ilumina(f === 2 ? 0.2 : 0.42); if (f !== 2) { S.tiembla(0.3); S.alSonar('@mar-trueno:0.8:3'); } S.saltan([Math.cos(a) * r, -1.6, Math.sin(a) * r], 9, 2.6, 0.12); } } } rayo.cuadro(dt);
      // Tercera fase: solo se lo escucha, lejos, con un resplandor que se mueve detrás de las nubes.
      S.suena(2, 1.4, '@mar-dragon-lejos:0.75'); S.suena(2, 5.6, '@mar-dragon-lejos:0.4:2'); if (f === 2) { const a = Math.PI * (1.3 + T * 0.045); lejano.position.set(Math.cos(a) * 25, 6.5, Math.sin(a) * 25); lejano.pon(pulso(T, 1.2, 4.6, 1) * 0.4 + pulso(T, 5.5, 8, 1) * 0.22, 15); } else lejano.pon(0);
      const esta = f === 3 && T > 0.4 && T < 15.4; if (f === 3 && T < dt * 1.5) c0 = -3.6; if (f === 3) c0 += dt * (0.3 + 0.35 * s(T, 10.5, 13.5)); fuga = s(p[3], 11.4, 15.2); hondo = mezcla(-3.4, 3.1, s(p[3], 0.8, 4.2)); for (const h of [cuerpo, vientre, cresta, bigote]) h(esta); cab.visible = esta; const ruge = f === 3 ? Math.max(pulso(T, 4.1, 6.9, 0.35), pulso(T, 8.3, 10.6, 0.35)) : 0;
      for (const { g, n, l, j, muslo, canilla, pie } of patas) { g.visible = esta; if (!esta) continue; orienta(g, c0 - (n + 1.6) * paso); const b = Math.sin(t * 2.2 + j * 1.6); muslo.rotation.set(0.35 + b * 0.3 - ruge * 0.35, 0, l * (0.12 + ruge * 0.2)); canilla.rotation.x = 0.25 + Math.cos(t * 2.2 + j * 1.6) * 0.28 - ruge * 0.4; pie.rotation.x = 0.5 - b * 0.2 - ruge * 0.7; }
      if (esta) { orienta(cab, c0); d1.rotation.x = 0.12 + ruge * 0.62 + Math.sin(t * 1.6) * 0.05; cab.rotateX(-ruge * 0.3); vista.pon(0.25 + ruge * 0.5, 3.4 + ruge * 3); cab.scale.setScalar(1.12); if (T < 4 && Math.random() < dt * 14) { camino(c0 - Math.random(), P); if (P.y > -2.6 && P.y < 0) S.saltan([P.x, -1.5, P.z], 3, 1.8, 0.16, { color: 0xffffff }); } }
      S.suena(3, 0.2, '@mar-tormenta:0.6'); S.en(3, 4.05, () => { S.alSonar('@mar-dragon-ruge:1'); S.tiembla(0.9); S.ilumina(0.5); for (let i = 0; i < 4; i++) { const a = Math.PI * (1.15 + i * 0.23); rayo.lanza(Math.cos(a) * 13, 8, Math.sin(a) * 13, 10); } });
      S.en(3, 8.3, () => { S.alSonar('@mar-dragon-ruge:0.8:2'); S.alSonar('@mar-tormenta-abre:0.9'); S.tiembla(0.6); S.ilumina(0.35); });
    },
  });
}
