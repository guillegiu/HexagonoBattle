// El planeta de los mapas del espacio y su final, en cuatro fases: le caen meteoritos, después una lluvia entera, uno enorme lo raja
// y por último explota y queda convertido en una bola de fuego. El daño de cada fase queda a la vista hasta la siguiente.

import * as THREE from 'three';

const TAU = Math.PI * 2, az = (i, k = 1) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const tramo = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const CALMO = matchMedia('(prefers-reduced-motion: reduce)');

export const FASES_PLANETA = [['Primeros impactos', 7.5], ['Lluvia de meteoritos', 11], ['El planeta se raja', 10.5], ['La explosión', 15]];
// Meteoritos de cada fase: en qué segundo pega, tamaño, radio del cráter. El grande de la tercera es el que lo raja.
const GOLPES = [
  [[2, 0.13, 0.36], [3.9, 0.16, 0.42], [5.7, 0.2, 0.52]],
  Array.from({ length: 16 }, (_, i) => [1.6 + i * 0.48 + az(i) * 0.3, 0.1 + az(i, 2) * 0.13, 0.26 + az(i, 3) * 0.3]),
  [[3.4, 0.62, 1.05]],
];
const CRATERES = 20, BUM = 4.2, FUEGO = 4.3;
// De qué lado pegan: la cara que mira a la isla y a quien juega.
const FRENTE = new THREE.Vector3(0.5, 0.52, 0.7).normalize();

export const RUIDO = `
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float f3(vec3 p){ float s = 0.0, a = 0.53; for (int i = 0; i < 4; i++) { s += a * n3(p); p = p * 2.03 + 7.7; a *= 0.5; } return s; }`;

function brillo() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [p, a] of [[0, 1], [0.12, 0.72], [0.3, 0.3], [0.6, 0.07], [1, 0]]) r.addColorStop(p, `rgba(255,255,255,${a})`);
  x.fillStyle = r; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function planetaCondenado(k, x, y, z, r) {
  const g = new THREE.Group(), giro = new THREE.Group(), guardar = (...o) => { k.propios.push(...o); return o[0]; }, O = new THREE.Object3D(), V = new THREE.Vector3(), W = new THREE.Vector3(), ARRIBA = new THREE.Vector3(0, 1, 0);
  g.position.set(x, y, z); giro.rotation.z = 0.35; g.add(giro); k.g.add(g);

  // ---------- El planeta: franjas, cráteres que hunden la superficie y grietas de lava
  const u = { uT: k.uT, uCr: { value: Array.from({ length: CRATERES }, () => new THREE.Vector4(0, 1, 0, 0)) }, uCalor: { value: new Array(CRATERES).fill(0) }, uFoco: { value: new THREE.Vector3(0, 1, 0) }, uGrieta: { value: 0 }, uFuerza: { value: 0 } };
  const piel = guardar(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }));
  piel.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    const comun = `uniform vec4 uCr[${CRATERES}]; uniform float uCalor[${CRATERES}]; uniform float uT, uGrieta, uFuerza; uniform vec3 uFoco; varying vec3 vP;\n${RUIDO}`;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${comun}`).replace('#include <begin_vertex>', `
      vP = normalize(position); float hondo = 0.0;
      for (int i = 0; i < ${CRATERES}; i++) { float w = uCr[i].w; if (w > 0.0) { float d = distance(vP, uCr[i].xyz) / w; hondo += w * (0.09 * smoothstep(0.75, 1.0, d) * (1.0 - smoothstep(1.0, 1.35, d)) - 0.17 * (1.0 - smoothstep(0.0, 0.95, d))); } }
      vec3 transformed = position * (1.0 + hondo + uFuerza * 0.035 * sin(uT * 9.0 + vP.y * 7.0 + vP.x * 5.0));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${comun}`).replace('#include <color_fragment>', `
      vec3 q = normalize(vP); float lat = q.y * 5.5 + (f3(q * 2.4) - 0.5) * 1.6, b = 0.5 + 0.5 * sin(lat * 2.1);
      vec3 tono = mix(vec3(0.62, 0.23, 0.1), vec3(0.94, 0.62, 0.32), smoothstep(0.2, 0.8, b)); tono = mix(tono, vec3(0.42, 0.14, 0.07), smoothstep(0.6, 0.78, f3(q * 5.0 + 9.0)) * 0.6);
      float ardor = 0.0, quemado = 0.0, tosco = (n3(q * 14.0) - 0.5) * 0.22;
      for (int i = 0; i < ${CRATERES}; i++) { float w = uCr[i].w; if (w > 0.0) { float d = distance(q, uCr[i].xyz) / w + tosco; quemado = max(quemado, 1.0 - smoothstep(0.75, 1.5, d)); ardor = max(ardor, uCalor[i] * (1.0 - smoothstep(0.1, 0.95, d))); } }
      tono = mix(tono, vec3(0.13, 0.07, 0.055), quemado * 0.82); diffuseColor.rgb *= tono;
      float raja = 0.0;
      if (uGrieta > 0.0) {
        // Placas: donde dos celdas quedan a la misma distancia corre una grieta.
        vec3 c = q * 2.3 + (f3(q * 4.0) - 0.5) * 0.7, ci = floor(c), cf = fract(c); float d1 = 9.0, d2 = 9.0;
        for (int a = -1; a <= 1; a++) for (int e = -1; e <= 1; e++) for (int o = -1; o <= 1; o++) { vec3 m = vec3(float(a), float(e), float(o)), p = m + vec3(h3(ci + m), h3(ci + m + 31.0), h3(ci + m + 57.0)) - cf; float d = dot(p, p); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        float borde = sqrt(d2) - sqrt(d1), ancho = 0.05 + uFuerza * 0.2;
        raja = (1.0 - smoothstep(ancho * 0.35, ancho, borde)) * smoothstep(uGrieta, uGrieta - 0.12, acos(clamp(dot(q, uFoco), -1.0, 1.0)) / 3.14159);
      }`).replace('#include <emissivemap_fragment>', `
      float late = 0.82 + 0.18 * sin(uT * 3.0 + q.x * 6.0);
      totalEmissiveRadiance += mix(vec3(0.9, 0.12, 0.01), vec3(1.0, 0.72, 0.24), ardor) * ardor * 1.9 * late + mix(vec3(1.0, 0.27, 0.03), vec3(1.0, 0.86, 0.5), uFuerza) * raja * (1.3 + uFuerza * 1.6) * late + vec3(0.8, 0.16, 0.02) * uFuerza * uFuerza * 0.7;`);
  };
  const planeta = new THREE.Mesh(guardar(new THREE.IcosahedronGeometry(r, 15)), piel); planeta.castShadow = true; giro.add(planeta);
  const anillo = new THREE.Mesh(new THREE.RingGeometry(r * 1.35, r * 2, 64), guardar(new THREE.MeshStandardMaterial({ color: 0xe8c8a0, side: THREE.DoubleSide, transparent: true, opacity: 0.75, roughness: 0.8 }))); anillo.rotation.x = -Math.PI / 2 + 0.2; giro.add(anillo);

  // ---------- Grupos de piezas que se repiten
  const varios = (geo, m, n) => { const q = new THREE.InstancedMesh(guardar(geo), guardar(m), n); q.frustumCulled = false; for (let i = 0; i < n; i++) { O.position.set(0, 0, 0); O.scale.setScalar(0.0001); O.updateMatrix(); q.setMatrixAt(i, O.matrix); } g.add(q); return q; };
  const pone = (q, i, esc) => { if (esc.isVector3) O.scale.copy(esc); else O.scale.setScalar(Math.max(0.0001, esc)); O.updateMatrix(); q.setMatrixAt(i, O.matrix); };
  const roca = () => new THREE.DodecahedronGeometry(1, 0);
  // Las piedras del anillo se van desparramando con cada golpe.
  const cintura = varios(roca(), new THREE.MeshStandardMaterial({ color: 0xd8b48a, roughness: 0.9, flatShading: true }), 130);
  // Pedazos del planeta: salen disparados y quedan girando alrededor del fuego.
  const pedazos = varios(roca(), new THREE.MeshStandardMaterial({ color: 0x5a2c1c, emissive: 0xff4a10, emissiveIntensity: 0.4, roughness: 0.9, flatShading: true }), 64); pedazos.visible = false;
  // Meteoritos: piedra encendida y cola.
  const NM = 10, piedras = varios(roca(), new THREE.MeshStandardMaterial({ color: 0x4a2a20, emissive: 0xff5a18, emissiveIntensity: 0.75, roughness: 1, flatShading: true }), NM);
  // Los conos de luz se apagan hacia la punta, con el color en cada vértice.
  const apaga = (geo, m, n) => { const y = geo.attributes.position; geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: y.count * 3 }, (_, i) => Math.max(0, 1 - y.getY(Math.floor(i / 3))) ** n), 3)); m.vertexColors = true; return [geo, m]; };
  const colaGeo = () => new THREE.ConeGeometry(1, 1, 14, 6, true).translate(0, 0.5, 0), cola = (color, op) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const colas = varios(...apaga(colaGeo(), cola(0xff6a1c, 0.6), 1.3), NM), nucleos = varios(...apaga(colaGeo(), cola(0xffe0a0, 0.75), 1.6), NM);
  // Chispas.
  const NC = 340, chispas = varios(new THREE.TetrahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), NC), dc = Array.from({ length: NC }, (_, i) => { chispas.setColorAt(i, new THREE.Color([0xfff0b8, 0xffb040, 0xff6a1c, 0xd83a10][i % 4])); return { p: new THREE.Vector3(), d: new THREE.Vector3(), t: 1, vida: 1, s: 0 }; }); let nc = 0;
  const saltan = (p, dir, n, vel, s) => { for (let i = 0; i < n; i++) { const c = dc[nc++ % NC]; c.p.copy(p); c.d.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); if (dir) c.d.addScaledVector(dir, 0.9); c.d.multiplyScalar(vel * (0.35 + Math.random())); c.t = 0; c.vida = 0.9 + Math.random() * 1.5; c.s = s * (0.4 + Math.random()); } };
  // Destellos: siempre miran a la cámara.
  const mapa = guardar(brillo()), destello = (color, prueba = true) => { const s = new THREE.Sprite(guardar(new THREE.SpriteMaterial({ map: mapa, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: prueba, fog: false }))); s.visible = false; g.add(s); return s; };
  const fogonazos = Array.from({ length: 6 }, () => ({ s: destello(0xffb860), t: 9, tam: 1 })); let nf = 0;
  const fogonazo = (p, tam) => { const f = fogonazos[nf++ % 6]; f.t = 0; f.tam = tam; f.s.position.copy(p); };
  const halo = destello(0xff7a28, false), centro = destello(0xfff0d0, false);
  // Rayos que se escapan por las grietas antes de reventar.
  const rayos = varios(...apaga(new THREE.ConeGeometry(0.13, 1, 14, 6, true).rotateX(Math.PI).translate(0, 0.5, 0), cola(0xffb050, 0.55), 1.7), 14), dirRayo = Array.from({ length: 14 }, (_, i) => { const h = 1 - 2 * (i + 0.5) / 14, a = i * 2.39996, s = Math.sqrt(1 - h * h); return new THREE.Vector3(Math.cos(a) * s, h, Math.sin(a) * s); });
  // Ondas de choque.
  const ondas = [0, 1].map(i => { const m = guardar(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !i, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uA; varying vec2 v; void main(){ float r = length(v), a = pow(smoothstep(0.62, 0.975, r), 3.0) * (1.0 - smoothstep(0.97, 1.0, r)); gl_FragColor = vec4(mix(vec3(1.0, 0.35, 0.08), vec3(1.0, 0.9, 0.65), smoothstep(0.85, 0.98, r)), a * uA); }' }));
    const o = new THREE.Mesh(new THREE.RingGeometry(0.5, 1, 96), m); o.rotation.set(-Math.PI / 2 + (i ? 0.95 : 0.06), i ? 0.5 : 0, 0); o.visible = false; g.add(o); return o; });
  // La bola de fuego.
  const uf = { uT: k.uT, uV: { value: 0 } }, fuego = new THREE.Mesh(guardar(new THREE.IcosahedronGeometry(1, 28)), guardar(new THREE.ShaderMaterial({ uniforms: uf,
    vertexShader: `uniform float uT; varying vec3 p, nv, ojo; ${RUIDO} void main(){ p = normalize(position); float o = f3(p * 2.2 + vec3(0.0, -uT * 0.35, uT * 0.12)); vec3 q = p * (0.9 + o * 0.24); vec4 m = modelViewMatrix * vec4(q, 1.0); nv = normalMatrix * p; ojo = -m.xyz; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float uT, uV; varying vec3 p, nv, ojo; ${RUIDO}
      void main(){ vec3 q = normalize(p); float a = f3(q * 3.0 + vec3(0.0, -uT * 0.4, uT * 0.1)), b = f3(q * 7.0 + a * 3.0 + vec3(uT * 0.25, -uT * 0.55, 0.0)), v = a * 0.62 + b * 0.5, f = max(0.0, dot(normalize(nv), normalize(ojo)));
        vec3 c = mix(vec3(0.42, 0.03, 0.01), vec3(0.96, 0.24, 0.02), smoothstep(0.3, 0.48, v)); c = mix(c, vec3(1.0, 0.58, 0.1), smoothstep(0.46, 0.62, v)); c = mix(c, vec3(1.0, 0.92, 0.62), smoothstep(0.62, 0.8, v));
        c += vec3(1.0, 0.36, 0.06) * pow(1.0 - f, 2.5) * 0.9; c = mix(c, vec3(1.0, 0.95, 0.8), uV); gl_FragColor = vec4(c, 1.0); }` })));
  fuego.visible = false; g.add(fuego);

  // ---------- La historia
  // dano: cuántas fases ya pasaron. fase: la que se está viendo, o -1.
  const S = { fase: -1, dano: 0, T: 0, temblor: 0, luz: 0, calor: 0, posicion: g.position, alSonar: () => {}, pedida: false }, base = g.position.clone();
  let cr = 0, voladores = [], hechos = new Set(), falta = 40, roto = 0;
  const direccion = i => V.set(az(i, 4) - 0.5, az(i, 5) - 0.5, az(i, 6) - 0.5).multiplyScalar(1.5).add(FRENTE).normalize().clone();
  const marcar = (dir, radio, calor) => { giro.updateMatrixWorld(); const l = dir.clone().applyQuaternion(giro.getWorldQuaternion(O.quaternion).invert()), i = cr++ % CRATERES; u.uCr.value[i].set(l.x, l.y, l.z, radio); u.uCalor.value[i] = calor; return l; };
  const hit = (f, i) => ({ dir: f === 2 ? FRENTE.clone().add(V.set(0.1, 0.1, 0)).normalize() : direccion(f * 20 + i), g: GOLPES[f][i] });
  const una = (clave, si, fn) => { if (si && !hechos.has(clave)) { hechos.add(clave); fn(); } };

  // Deja el planeta como quedó al terminar tantas fases, sin animar nada.
  function dejar(n) {
    cr = 0; voladores = []; hechos = new Set(); S.dano = n; S.fase = -1; S.T = 0; S.temblor = S.luz = 0; roto = n > 3 ? 99 : 0;
    for (let i = 0; i < CRATERES; i++) { u.uCr.value[i].set(0, 1, 0, 0); u.uCalor.value[i] = 0; }
    for (let f = 0; f < Math.min(3, n); f++) GOLPES[f].forEach((_, i) => { const h = hit(f, i), l = marcar(h.dir, h.g[2], 0.3); if (f === 2) u.uFoco.value.copy(l); });
    u.uGrieta.value = n > 2 ? 1.2 : 0; u.uFuerza.value = 0; for (const c of dc) c.t = 9; for (const f of fogonazos) f.t = 9;
  }
  function ver(f) {
    dejar(f); S.fase = f;
    voladores = (GOLPES[f] || []).map((_, i) => { const h = hit(f, i), vuelo = f === 2 ? 2.6 : 1.5, desde = f === 2 ? new THREE.Vector3(17, 9, -7) : h.dir.clone().multiplyScalar(5).add(new THREE.Vector3(3 + az(i, 8) * 7, 6 + az(i, 9) * 4, (az(i, 10) - 0.6) * 9)); return { ...h, desde, vuelo, pego: false }; });
  }
  S.ver = f => { S.pedida = true; ver(f); };

  S.cuadro = (t, dt, sola) => {
    // En la partida avanza sola, una fase cada tanto; en Assets, cuando se la pide.
    if (S.fase < 0 && sola && !S.pedida && S.dano < 4) { falta -= dt; if (falta <= 0) { falta = 80 + Math.random() * 30; const f = S.dano; ver(f); } }
    const f = S.fase, T = S.T += dt, calmo = CALMO.matches;
    if (f >= 0 && T > FASES_PLANETA[f][1]) { S.dano = f + 1; S.fase = -1; S.temblor = 0; }

    // Meteoritos en vuelo.
    S.temblor = Math.max(0, S.temblor - dt * 0.9);
    let en = 0;
    for (const m of voladores) {
      const v = (T - m.g[0]) / m.vuelo + 1; if (v < 0 || m.pego || en >= NM) continue;
      W.copy(m.dir).multiplyScalar(r * 0.94);
      if (v >= 1) {
        m.pego = true; const l = marcar(m.dir, m.g[2], 1.25), grande = f === 2; if (grande) u.uFoco.value.copy(l);
        fogonazo(W, m.g[1] * (grande ? 15 : 17)); saltan(W, m.dir, grande ? 110 : 16, grande ? 4.6 : 2.6, grande ? 0.1 : 0.05);
        S.temblor = grande ? 0.9 : Math.max(S.temblor, 0.12); S.luz = Math.max(S.luz, grande ? 0.5 : 0.08); S.alSonar(grande ? 'grande' : 'impacto'); continue;
      }
      const s = m.g[1]; V.lerpVectors(m.desde, W, v * (0.75 + 0.25 * v)); W.sub(m.desde).normalize().negate();
      O.position.copy(V); O.rotation.set(t * 3 + s * 40, t * 2, 0); pone(piedras, en, s);
      O.quaternion.setFromUnitVectors(ARRIBA, W); const largo = s * 15 * Math.min(1, v * 4), tit = 1 + Math.sin(t * 40 + en) * 0.08;
      pone(colas, en, V.set(s * 1.45 * tit, largo * tit, s * 1.45 * tit)); pone(nucleos, en, V.set(s * 0.95, largo * 0.5 * tit, s * 0.95)); en++;
      una('silba' + voladores.indexOf(m), f !== 1 || voladores.indexOf(m) % 4 === 0, () => S.alSonar(f === 2 ? 'viene' : 'silbido'));
      if (f === 2 && Math.random() < dt * 60) { O.getWorldPosition(V); saltan(O.position, W, 1, 1.2, 0.05); }
    }
    for (let i = en; i < NM; i++) for (const q of [piedras, colas, nucleos]) { O.position.set(0, 0, 0); pone(q, i, 0); }
    for (const q of [piedras, colas, nucleos]) q.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < CRATERES; i++) if (u.uCalor.value[i] > 0.3) u.uCalor.value[i] = Math.max(0.3, u.uCalor.value[i] - dt * 0.16);

    // 3. Desde el golpe grande las grietas dan la vuelta al planeta.
    if (f === 2) { u.uGrieta.value = tramo(T, 3.4, 8.6) * 1.2; una('cruje', T > 4.4, () => S.alSonar('grieta')); u.uFuerza.value = 0.22 * tramo(T, 3.4, 4) * (1 - tramo(T, 7.5, 10)); if (T > 3.6 && T < 8.2) S.temblor = Math.max(S.temblor, 0.22); }
    // 4. Se hincha de luz, se encoge un instante y revienta.
    let rayo = 0, talla = 1;
    if (f === 3) {
      const carga = tramo(T, 0.3, BUM - 0.5); u.uFuerza.value = carga; rayo = tramo(T, 1.2, BUM - 0.7) * (1 - tramo(T, BUM - 0.25, BUM)); talla = 1 + carga * 0.12 - tramo(T, BUM - 0.55, BUM) * 0.5;
      una('carga', T > 0.2, () => S.alSonar('carga')); if (T < BUM) { S.temblor = Math.max(S.temblor, carga * 0.35); if (Math.random() < carga * dt * 30) saltan(V.copy(direccion(Math.floor(T * 60))).multiplyScalar(r), null, 2, 1.5, 0.04); }
      una('bum', T >= BUM, () => { roto = 0.0001; saltan(V.set(0, 0, 0), null, 230, 9, 0.13); S.temblor = 1.15; S.luz = 1; S.alSonar('explota'); });
    }
    if (roto) roto += dt;
    const entero = !roto; planeta.visible = entero; planeta.scale.setScalar(talla);
    planeta.position.set(0, 0, 0); if (f === 3 && entero && !calmo) planeta.position.set(Math.sin(t * 61), Math.sin(t * 53 + 1), Math.sin(t * 47 + 2)).multiplyScalar(0.035 * u.uFuerza.value);
    giro.rotation.y = t * 0.08;
    rayos.visible = rayo > 0.01; if (rayos.visible) { dirRayo.forEach((d, i) => { O.position.set(0, 0, 0); O.quaternion.setFromUnitVectors(ARRIBA, W.copy(d).applyAxisAngle(ARRIBA, t * 0.35)); const l = rayo * (3.2 + 1.8 * Math.sin(t * 5 + i * 2.1)), a = 1.2 + rayo * 1.6; pone(rayos, i, V.set(a, l + r * 0.8, a)); }); rayos.instanceMatrix.needsUpdate = true; }

    // Anillo: cada vez más revuelto, hasta que la explosión se lo lleva.
    const lio = S.dano > 3 ? 1 : [0, 0.12, 0.45, 1][f < 0 ? S.dano : f] + (f === 0 ? 0.12 * tramo(T, 2, 6) : f === 1 ? 0.33 * tramo(T, 2, 9) : f === 2 ? 0.55 * tramo(T, 3.4, 6) : 0), barre = Math.min(1, roto / 1.6);
    anillo.visible = entero && lio < 0.98; anillo.material.opacity = 0.75 * (1 - lio); anillo.rotation.y = lio * 0.12 * Math.sin(t * 0.7);
    cintura.visible = !roto || roto < 1.6;
    if (cintura.visible) { for (let i = 0; i < 130; i++) { const a = az(i) * TAU + t * (0.1 + az(i, 2) * 0.05), R = r * (1.38 + az(i, 3) * 0.6 + lio * (az(i, 4) - 0.3) * 0.9) * (1 + barre * 3.5), h = lio * (az(i, 5) - 0.5) * r * 1.3; O.position.set(Math.cos(a) * R, h + Math.sin(a) * R * -0.2, Math.sin(a) * R).applyAxisAngle(V.set(0, 0, 1), 0.35); O.rotation.set(i + t * 0.5, i, 0); pone(cintura, i, (0.018 + az(i, 6) * 0.05) * (0.6 + lio) * (1 - barre)); } cintura.instanceMatrix.needsUpdate = true; }

    // Bola de fuego: crece de golpe, se pasa y se acomoda. Se corre un poco hacia afuera y arriba para no meterse en la isla.
    fuego.visible = !!roto; const crece = roto ? 1 - Math.exp(-roto * 2.1) * Math.cos(roto * 2.2) : 0, R = roto ? 0.4 + (FUEGO - 0.4) * crece : 0;
    if (roto) { fuego.scale.setScalar(R); fuego.rotation.y = t * 0.05; uf.uV.value = Math.exp(-roto * 1.5); }
    const lejos = roto ? tramo(roto, 0, 2.5) : 0; g.position.set(base.x * (1 + lejos * 0.13), base.y + lejos * 2.1, base.z * (1 + lejos * 0.13));
    const pre = f === 3 && entero ? u.uFuerza.value : 0, grieta = u.uGrieta.value > 0.4 && entero ? 0.18 : 0;
    halo.visible = !!roto || pre > 0 || grieta > 0; halo.scale.setScalar(roto ? R * (4.4 + Math.sin(t * 1.7) * 0.12) + Math.exp(-roto * 1.2) * 16 : r * (4.5 + pre * 4)); halo.material.opacity = roto ? 0.62 + Math.exp(-roto) * 0.38 : grieta + pre * 0.7;
    const luzazo = roto ? Math.exp(-roto * 1.9) : 0; centro.visible = luzazo > 0.01; centro.scale.setScalar(12 + roto * 26); centro.material.opacity = luzazo * (calmo ? 0.4 : 1);
    ondas.forEach((o, i) => { const v = (roto - i * 0.18) / (i ? 2 : 2.8); o.visible = roto > 0 && v > 0 && v < 1; if (o.visible) { o.scale.setScalar(1.5 + (1 - (1 - v) ** 2) * (i ? 15 : 30)); o.material.uniforms.uA.value = (1 - v) ** 1.4; } });
    pedazos.visible = !!roto;
    if (roto) { for (let i = 0; i < 64; i++) { const h = az(i, 11) * 2 - 1, a = az(i, 12) * TAU + (1 - Math.exp(-roto * 0.6)) * 0.4 + roto * (0.02 + az(i, 13) * 0.025), q = Math.sqrt(1 - h * h), l = FUEGO * (1.12 + az(i, 14) * 0.62), D = l * (1 - Math.exp(-roto * (0.9 + az(i, 15)))) + Math.sin(Math.min(1, roto / 3) * Math.PI) * 1.6; O.position.set(Math.cos(a) * q * D, h * D * (0.75 - 0.45 * tramo(roto, 1, 7)), Math.sin(a) * q * D); O.rotation.set(roto * (0.4 + az(i, 16)) + i, roto * 0.5, i); pone(pedazos, i, 0.07 + az(i, 17) ** 3 * 0.42); } pedazos.instanceMatrix.needsUpdate = true; pedazos.material.emissiveIntensity = 0.4 + Math.exp(-roto * 0.5) * 1.4; }
    if (roto > 3 && Math.random() < dt * 5) { V.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize(); W.copy(V); saltan(V.multiplyScalar(FUEGO * 0.98), W, 3, 0.9, 0.06); }

    for (const o of fogonazos) { o.t += dt; const v = o.t / 0.75; o.s.visible = v < 1; if (v < 1) { o.s.scale.setScalar(o.tam * (0.5 + v * 0.7)); o.s.material.opacity = (1 - v) ** 1.6; } }
    dc.forEach((c, i) => { c.t += dt; const v = c.t / c.vida; if (v < 1) { c.p.addScaledVector(c.d, dt); c.d.multiplyScalar(Math.max(0, 1 - dt * 0.9)); O.rotation.set(c.t * 5 + i, c.t * 4, 0); } O.position.copy(c.p); pone(chispas, i, v < 1 ? c.s * (1 - v) : 0); });
    chispas.instanceMatrix.needsUpdate = true;

    // Cuánto alumbra a la isla: el fogonazo, que se va, y el calor de la bola de fuego, que queda.
    S.luz = Math.max(0, S.luz * (1 - dt * 1.5) - dt * 0.02); S.calor = roto ? tramo(roto, 0, 2) : pre * 0.35;
  };
  S.cuadro(0, 0, false);
  k.secuencia = S;
  return S;
}
