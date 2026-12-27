// El Mayor Ejército y el Mayor Puerto: escenas sobre el mapa que terminan dejando la carta del logro en la pantalla.
// La marcha y la gran ola están en las partidas, con una versión de cada imperio (huestes.js); el resto son propuestas de Assets. Cada una se arma y se quita entera, con la misma forma que el recorrido de rutas.js.

import { vibra } from '../gustos.js';
import * as THREE from 'three';
import { M, poner, caja, cil, cono } from './modelos.js';
import { mat, luz, oro, en, talud, bola, barra } from './construcciones.js';
import { crearCaminante, crearBarco } from './piezas.js';
import { HUESTES, MAREAS } from './huestes.js';
import { crearKraken } from './oceano.js';
import { LUZ, UV, COLUMNA, tramo, lamina, alistar } from './rutas.js';

const CALMO = matchMedia('(prefers-reduced-motion: reduce)');
const LADOS = [1, -1], TAU = Math.PI * 2, SUELO = 0.24, CERCA = 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const azar = (a, b) => a + Math.random() * (b - a);
// Lo que viene hasta la cámara no deja sombra: caería suelta en medio del mar.
const sombra = (g, si) => g.traverse(o => { if (o.isMesh) o.castShadow = si; });
const lim = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));

// EN_JUEGO: la escena que se ve en las partidas por cada logro.
export const EN_JUEGO = { ejercito: 'marcha', puerto: 'ola' };
// clave: qué logro. dura: segundos hasta dejar la carta.
export const HAZANAS = {
  marcha: { clave: 'ejercito', civ: 'roma', rival: 'egipto', nombre: 'La marcha', dura: 5.7, crear: marcha, nota: 'Suena el cuerno y salen soldados de tus pueblos y ciudades. Se forman, golpean los escudos tres veces, se quiebra la bandera del rival y el general clava el estandarte en la pantalla.' },
  duelo: { clave: 'ejercito', civ: 'orcos', rival: 'elfos', nombre: 'El duelo', dura: 5, crear: duelo, nota: 'Tu campeón contra el de quien tenía el logro. Chocan en cámara lenta, el otro sale volando al mar y el tuyo salta a la pantalla con la carta.' },
  flechas: { clave: 'ejercito', civ: 'elfos', rival: 'orcos', nombre: 'Lluvia de flechas', dura: 4.8, crear: flechas, nota: 'Se hace de noche, llueven flechas encendidas y dibujan un arco de fuego sobre la isla. Las llamas suben y forjan la carta.' },
  coloso: { clave: 'puerto', civ: 'egipto', rival: 'roma', nombre: 'La flota y el coloso', dura: 5.7, crear: coloso, nota: 'Tus puertos se encienden como faros, sale la flota y del mar se levanta un coloso de tu imperio que alza la carta hasta la pantalla.' },
  ola: { clave: 'puerto', civ: 'china', rival: 'india', nombre: 'La gran ola', dura: 4.9, crear: ola, nota: 'Una ola gigante rodea la isla con tu nave en la cresta y rompe contra la pantalla. Cuando el agua escurre, queda la carta.' },
  tesoro: { clave: 'puerto', civ: 'muertos', rival: 'china', nombre: 'El tesoro del kraken', dura: 4.9, crear: tesoro, nota: 'El kraken sale del mar, escupe un cofre hacia la pantalla y al abrirse salta la carta entre monedas de oro.' },
};

// ---------- Lo común: la cámara, las chispas, las ondas, las columnas de luz y la carta

function tablado(mundo, e, { civ, color, clave, suena, pid, antes, colorAntes, entrega }) {
  const cam = mundo.cam, g = new THREE.Group(), mios = [], hechas = new Set(), tmp = new THREE.Object3D(), tinta = new THREE.Color();
  const der = V(), arr = V(), ade = V(), propio = m => { mios.push(m); return m; };
  const alto2 = d => 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  let temblor = 0;
  // Todo se orienta hacia donde está la cámara al empezar, por si giraron el mapa.
  const blanco = mundo.ctl.target, giro = Math.atan2(cam.position.x - blanco.x, cam.position.z - blanco.z), eje = V(0, 1, 0);
  const S = {
    giro, gira: v => v.applyAxisAngle(eje, giro),
    mundo, cam, g, civ, color, pid, antes, colorAntes, entrega, propio, suena, alto2, der, arr, ade,
    una: (t, cuando, id, fn) => { if (t >= cuando && !hechas.has(id)) { hechas.add(id); fn(); } },
    temblar: n => { temblor = Math.max(temblor, n); },
    // Un punto frente a la cámara: distancia, y corrimiento a la derecha y arriba en alturas de pantalla.
    frente: (a, r = 0, u = 0) => cam.position.clone().addScaledVector(ade, a).addScaledVector(der, r * alto2(a)).addScaledVector(arr, u * alto2(a)),
  };

  const CANT = 520, chispas = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.04), propio(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false })), CANT);
  const motas = Array.from({ length: CANT }, () => ({ vida: 0 }));
  let turno = 0;
  chispas.frustumCulled = false; for (let i = 0; i < CANT; i++) chispas.setColorAt(i, tinta.set(0xffffff)); g.add(chispas);
  S.soltar = (p, { v = [0, 0, 0], abre = 1, vida = 0.9, tam = 1, color: c = 0xffd45a, cae = 2, lugar = 0.1 } = {}) => {
    const i = turno++ % CANT, m = motas[i], r = () => Math.random() - 0.5;
    m.vida = m.total = vida * azar(0.7, 1.2); m.tam = tam * azar(0.6, 1.3); m.cae = cae; m.g = Math.random() * 6;
    m.p = V(p.x + r() * lugar * 2, p.y + r() * lugar * 2, p.z + r() * lugar * 2); m.v = V(v[0] + r() * abre * 2, v[1] + Math.random() * abre, v[2] + r() * abre * 2);
    chispas.setColorAt(i, tinta.set(c)); chispas.instanceColor.needsUpdate = true;
  };
  S.rociar = (n, p, o) => { for (let i = 0; i < n; i++) S.soltar(p, { ...o, color: Array.isArray(o.color) ? o.color[i % o.color.length] : o.color }); };

  const efectos = [];
  S.onda = (p, radio, c = 0xffd45a, dur = 0.7) => {
    const o = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48).rotateX(-Math.PI / 2), propio(new THREE.MeshBasicMaterial({ ...LUZ, color: c })));
    o.position.copy(p); g.add(o); efectos.push({ o, t: 0, dur, fn: k => { o.scale.setScalar(0.1 + radio * (1 - (1 - k) ** 3)); o.material.opacity = (1 - k) * 0.95; } });
  };
  S.columna = (p, c = 0xffd45a, dur = 0.9, h = 3, ancho = 1) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.2, 1, 16, 1, true).translate(0, 0.5, 0), propio(new THREE.ShaderMaterial({ ...LUZ, uniforms: { uK: { value: 1 }, uA: { value: new THREE.Color(c) } }, vertexShader: UV, fragmentShader: COLUMNA })));
    o.position.copy(p); g.add(o); efectos.push({ o, t: 0, dur, fn: k => { o.scale.set(ancho, h * Math.sin(Math.min(1, k * 3) * Math.PI / 2), ancho); o.material.uniforms.uK.value = Math.min(1, (1 - k) * 2); } });
  };

  // La luz del día baja y vuelve. Se guarda la de este mar para dejarla igual.
  const { sol, hemi } = mundo, dia = [sol.intensity, hemi.intensity];
  S.dia = k => { sol.intensity = dia[0] * k; hemi.intensity = dia[1] * k; };

  // La carta, de ancho 1. hoja es la lámina con su marco, que se puede desenrollar desde arriba.
  const carta = new THREE.Group(), hoja = en(carta, 0, 0);
  const placa = (padre, w, h, o, z, y = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), propio(new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, ...o }))); m.position.set(0, y, z); padre.add(m); return m; };
  hoja.position.y = 0.4;
  const aura = placa(carta, 1.7, 1.4, { ...LUZ, map: mundo.texturaAura(), color: 0xffd86a, opacity: 0.75 }, -0.04);
  placa(hoja, 1.06, 0.8, { color: 0xf0c659, side: THREE.DoubleSide }, -0.01, -0.4); placa(hoja, 1.025, 0.765, { color: 0x1c1208 }, -0.005, -0.4); placa(hoja, 1, 0.7266, { map: lamina(clave, civ, mundo.r) }, 0, -0.4);
  carta.visible = false; g.add(carta);
  Object.assign(S, { carta, hoja, aura });
  // El mismo lugar y tamaño que la carta de la pantalla.
  S.fin = () => ({ p: S.frente(CERCA, 0, 33 / innerHeight), s: alto2(CERCA) * Math.min(600, innerWidth * 0.92, innerHeight * 0.88) / innerHeight / 1.06 });
  // Lleva la carta desde un punto hasta su lugar. k de 0 a 1.
  S.llevar = (desde, talla, k, giro = 0) => {
    const f = S.fin();
    carta.visible = entrega; carta.position.lerpVectors(desde, f.p, k); carta.quaternion.copy(cam.quaternion); carta.rotateY(giro * (1 - k)); carta.rotateZ(giro * 0.3 * (1 - k)); carta.scale.setScalar(Math.max(0.001, talla + (f.s - talla) * k));
  };

  S.previo = () => { cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(der, arr, ade); ade.negate(); };
  S.despues = dt => {
    for (let i = efectos.length - 1; i >= 0; i--) { const x = efectos[i]; x.t += dt; const k = Math.min(1, x.t / x.dur); x.fn(k); if (k >= 1) { g.remove(x.o); x.o.geometry.dispose(); efectos.splice(i, 1); } }
    motas.forEach((m, i) => {
      if (m.vida > 0) { m.vida -= dt; m.v.y -= dt * m.cae; m.p.addScaledVector(m.v, dt); tmp.position.copy(m.p); tmp.rotation.set(m.g + m.vida * 5, m.g + m.vida * 3, 0); tmp.scale.setScalar(Math.max(0.0001, m.vida / m.total) * m.tam * 1.4); } else tmp.scale.setScalar(0.0001);
      tmp.updateMatrix(); chispas.setMatrixAt(i, tmp.matrix);
    });
    chispas.instanceMatrix.needsUpdate = true;
    temblor *= Math.exp(-dt * 7);
    if (temblor > 0.2) cam.setViewOffset(1000 * cam.aspect, 1000, (Math.random() - 0.5) * temblor * 2 * vibra(), (Math.random() - 0.5) * temblor * 2 * vibra(), 1000 * cam.aspect, 1000);
    else if (cam.view && cam.view.enabled) cam.clearViewOffset();
  };
  S.quitar = () => {
    S.dia(1); cam.clearViewOffset(); mundo.escena.remove(g);
    g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
    for (const m of mios) m.dispose();
  };
  return S;
}

// Pone en marcha una escena. Devuelve en milisegundos cuándo deja la carta.
// pid: quién se lleva el logro. antes: quién lo tenía, o null. entrega: si termina con la carta en la pantalla; a quien lo pierde se le quema la suya.
export function verHazana(mundo, e, id, { pid = 0, civ = e.jugadores[pid].civ, color, antes = null, colorAntes = 0x888888, espera = 0, entrega = true, suena = () => {} }) {
  const H = HAZANAS[id];
  mundo.cortarRuta();
  if (entrega) alistar(H.clave, civ);
  if (CALMO.matches) return espera + 400;
  const S = tablado(mundo, e, { civ, color, clave: H.clave, suena, pid, antes, colorAntes, entrega }), nace = performance.now() + espera;
  suena('prepara', id);
  S.previo();
  const mover = H.crear(S, e);
  mundo.escena.add(S.g);
  S.g.visible = false;
  mundo.r.compileAsync(S.g, mundo.cam, mundo.escena).catch(() => {});
  const yo = {
    quitar() { suena('corta'); S.quitar(); if (mundo.ruta === yo) mundo.ruta = null; },
    cuadro(dt) {
      const t = (performance.now() - nace) / 1000;
      if (t < 0) return;
      if (t > H.dura + 1.4) return yo.quitar();
      S.g.visible = true;
      S.previo();
      mover(t, dt);
      if (t > H.dura + 0.14) S.carta.visible = false;
      S.despues(dt);
    },
  };
  mundo.ruta = yo;
  return espera + H.dura * 1000;
}

// ---------- Figura grande con articulaciones, de unas dos unidades de alto. Mira a +z.

function gigante({ piel, ropa, metal, cuero = M(0x4a3423), tela, ancho = 1, cabeza, pecho = () => {} }) {
  const g = new THREE.Group(), a = ancho, brazos = [], piernas = [];
  for (const s of LADOS) {
    const c = en(g, s * 0.16 * a, 0, 0, 1, 0.88), r = en(c, 0, 0, 0, 1, -0.42);
    barra(c, [0, 0, 0], [0, -0.42, 0], 0.13 * a, 0.095 * a, piel, 7); barra(r, [0, 0, 0], [0, -0.4, 0], 0.095 * a, 0.075 * a, metal, 7);
    bola(r, 0.1 * a, metal, 0, 0, 0.02); talud(r, 0.17 * a, 0.3, 0.14 * a, 0.2, 0.1, cuero, 0, -0.46, 0.05);
    piernas.push({ c, r });
  }
  const torso = en(g, 0, 0, 0, 1, 0.86);
  talud(torso, 0.42 * a, 0.3 * a, 0.64 * a, 0.36 * a, 0.52, ropa, 0, 0, 0); talud(torso, 0.5 * a, 0.36 * a, 0.44 * a, 0.33 * a, 0.12, cuero, 0, -0.05, 0);
  talud(torso, 0.56 * a, 0.4 * a, 0.43 * a, 0.32 * a, 0.3, tela, 0, -0.34, 0); talud(torso, 0.2 * a, 0.06, 0.16 * a, 0.05, 0.4, metal, 0, -0.42, 0.21 * a);
  pecho(torso, a);
  const cab = en(torso, 0, 0, 0, 1, 0.56);
  cabeza(cab);
  for (const s of LADOS) {
    const h = en(torso, s * 0.38 * a, 0, 0, 1, 0.46), c = en(h, s * 0.02, 0, 0, 1, -0.33 * a);
    bola(h, 0.17 * a, metal, s * 0.02, 0.05, 0, 0.8); bola(h, 0.125 * a, tela, s * 0.03, -0.03, 0);
    barra(h, [0, 0, 0], [s * 0.02, -0.33 * a, 0], 0.1 * a, 0.08 * a, piel, 7); barra(c, [0, 0, 0], [0, -0.3 * a, 0], 0.085 * a, 0.065 * a, metal, 7); bola(c, 0.085 * a, piel, 0, -0.35 * a, 0);
    brazos.push({ h, c, mano: en(c, 0, 0, 0, 1, -0.35 * a) });
  }
  // Paso de carrera: f es la fase y k cuánto se abre.
  const correr = (f, k) => piernas.forEach(({ c, r }, i) => { const x = Math.sin(f + i * Math.PI); c.rotation.x = x * 0.95 * k; r.rotation.x = Math.max(0, -Math.cos(f + i * Math.PI)) * 1.3 * k; });
  return { g, torso, cab, brazos, piernas, correr };
}
const cabezaOrco = g => {
  const p = M(0x6f9a45), h = M(0xefe4c8), m = mat(0x5b5f66, { metalness: 0.5, roughness: 0.45 });
  bola(g, 0.2, p, 0, 0.15, 0.03, 0.95); talud(g, 0.26, 0.22, 0.3, 0.26, 0.12, p, 0, 0, 0.09); bola(g, 0.05, p, 0, 0.16, 0.22);
  for (const s of LADOS) { cono(g, 0.034, 0.16, 5, h, s * 0.085, 0.07, 0.21); bola(g, 0.032, luz(0xffd23a, 1), s * 0.08, 0.2, 0.19); barra(g, [s * 0.15, 0.17, 0], [s * 0.36, 0.24, -0.06], 0.06, 0.005, p, 4); barra(g, [s * 0.13, 0.3, 0], [s * 0.34, 0.42, 0], 0.055, 0.035, h, 6); barra(g, [s * 0.34, 0.42, 0], [s * 0.36, 0.62, 0.05], 0.035, 0.003, h, 6); }
  talud(g, 0.4, 0.4, 0.2, 0.2, 0.17, m, 0, 0.24, 0); caja(g, 0.36, 0.05, 0.06, m, 0, 0.225, 0.18);
};
const cabezaElfo = g => {
  const p = M(0xf0d3b4), pelo = M(0xf0dc94), d = oro();
  bola(g, 0.165, p, 0, 0.15, 0.03, 1.2); talud(g, 0.38, 0.14, 0.3, 0.3, 0.5, pelo, 0, -0.18, -0.12); bola(g, 0.185, pelo, 0, 0.21, -0.03, 1);
  for (const s of LADOS) { barra(g, [s * 0.14, 0.15, 0.02], [s * 0.36, 0.3, -0.06], 0.04, 0.003, p, 4); bola(g, 0.024, M(0x2f6f8a), s * 0.065, 0.17, 0.165); barra(g, [s * 0.16, 0.24, 0.08], [s * 0.1, 0.46, 0.06], 0.02, 0.003, d, 4); }
  const c = poner(g, new THREE.TorusGeometry(0.175, 0.02, 5, 18).rotateX(Math.PI / 2), d, 0, 0.25, 0.01); c.scale.z = 1.05; bola(g, 0.035, luz(0x6fe0ff, 1), 0, 0.27, 0.19);
};
const cabezaAnubis = g => {
  const n = mat(0x20242c, { roughness: 0.4, metalness: 0.2 }), d = oro(), az = M(0x2456a8);
  bola(g, 0.17, n, 0, 0.17, 0, 1.05); talud(g, 0.2, 0.2, 0.13, 0.13, 0.36, n, 0, 0.12, 0.14).rotation.x = Math.PI / 2; bola(g, 0.045, M(0x0c0d10), 0, 0.14, 0.4);
  for (const s of LADOS) {
    const o = cono(g, 0.075, 0.44, 4, n, s * 0.1, 0.26, -0.03); o.rotation.z = -s * 0.12; const i = cono(g, 0.04, 0.32, 4, d, s * 0.1, 0.27, 0.012); i.rotation.z = -s * 0.12;
    bola(g, 0.034, luz(0x6ff0ff, 1.2), s * 0.09, 0.21, 0.13); barra(g, [s * 0.09, 0.21, 0.13], [s * 0.17, 0.2, 0.0], 0.018, 0.006, d, 4);
    for (let j = 0; j < 5; j++) talud(g, 0.13, 0.24, 0.13, 0.24, 0.075, j % 2 ? d : az, s * (0.19 + j * 0.008), 0.18 - j * 0.085, -0.03);
  }
  talud(g, 0.4, 0.14, 0.32, 0.12, 0.4, az, 0, -0.1, -0.15); caja(g, 0.34, 0.06, 0.3, d, 0, 0.27, -0.02);
};

// ---------- Mayor Ejército

function marcha(S, e) {
  const { g, color, soltar } = S, H = HUESTES[S.civ], casas = e.vertices.filter(v => v.edificio && v.edificio.dueno === S.pid), col = M(color, { roughness: 0.6 }), d = H.vara ? M(H.vara) : oro(), tela = M(H.tela), [ORO, POLVO, FOGON] = H.brillo;
  const N = H.forma.length, tropa = [];
  for (let i = 0; i < N; i++) {
    const { g: s, andar } = crearCaminante(H.tropa, col), casa = casas[i % casas.length], q = new THREE.Group();
    s.scale.setScalar(10.5); q.add(s); g.add(q);
    tropa.push({ q, andar, de: V(casa.x, SUELO, casa.z), a: S.gira(V(H.forma[i][0], SUELO, H.forma[i][1] + 1.1)), sale: 0.25 + Math.floor(i / casas.length) * 0.1 });
  }
  // La bandera del rival, en su ciudad: al tercer golpe se quiebra.
  const suya = S.antes === null ? null : e.vertices.filter(v => v.edificio && v.edificio.dueno === S.antes).sort((a, b) => b.edificio.nivel - a.edificio.nivel)[0];
  const asta = en(g, suya ? suya.x : 0, suya ? suya.z : 0, 0, 1, SUELO), rota = en(asta, 0, 0, 0, 1, 0.7), gris = M(S.colorAntes);
  cil(asta, 0.03, 0.035, 0.7, 6, M(0x5a4634)); cil(rota, 0.028, 0.03, 0.8, 6, M(0x5a4634)); caja(rota, 0.62, 0.4, 0.02, gris, 0.33, 0.36, 0); caja(rota, 0.62, 0.06, 0.024, d, 0.33, 0.52, 0);
  const general = crearCaminante(H.lider.quien, col), jinete = new THREE.Group();
  general.g.scale.setScalar(H.lider.talla); jinete.add(general.g); g.add(jinete);
  const estandarte = en(general.g, -0.01, 0, 0, 1, 0.05); cil(estandarte, 0.002, 0.002, 0.13, 5, d); caja(estandarte, 0.004, 0.045, 0.045, tela, 0, 0.075, 0); bola(estandarte, 0.009, d, 0, 0.135, 0);
  // El estandarte que cae en la pantalla: asta, travesaño, puntas y el remate de cada imperio.
  const mastil = en(S.carta, 0, 0); mastil.position.z = -0.03;
  cil(mastil, 0.018, 0.022, 2.6, 8, d, 0, -1.95, 0); const tr = cil(mastil, 0.018, 0.018, 1.24, 8, d, 0, 0, 0); tr.geometry.translate(0, 0, 0); tr.rotation.z = Math.PI / 2; tr.position.set(0, 0.42, 0.01);
  for (const s of LADOS) bola(mastil, 0.035, d, s * 0.63, 0.42, 0.01);
  H.remate(mastil, d);
  sombra(jinete, false); sombra(mastil, false);
  const GOLPES = [2.55, 2.95, 3.35], curva = new THREE.CubicBezierCurve3(S.gira(V(-3.4, SUELO, -1.6)), S.gira(V(-1.6, 2, 0.4)), S.gira(V(-0.4, 3, 3)), V(0, 0, 0)), sale = new THREE.QuadraticBezierCurve3(V(), V(), V());
  return (t, dt) => {
    S.una(t, 0, 'cuerno', () => { S.suena('cuerno'); casas.forEach(c => { S.onda(V(c.x, 0.3, c.z), 1.1, ORO); S.columna(V(c.x, 0.2, c.z), color, 1.1, 2.4); }); });
    S.una(t, 0.35, 'pasos', () => S.suena('pasos'));
    const fuera = tramo(t, 5.2, 5.9);
    if (H.noche) S.dia(1 - (1 - H.noche) * tramo(t, 0, 0.6) * (1 - tramo(t, 4.6, 5.6)));
    tropa.forEach((s, i) => {
      const k = tramo(t, s.sale, s.sale + 1.55), anda = k > 0 && k < 1;
      s.q.visible = t > s.sale && fuera < 1;
      s.q.position.lerpVectors(s.de, s.a, k);
      let salto = anda ? Math.abs(Math.sin(t * 13 + i)) * (H.brinca || 0.06) : 0;
      for (const h of GOLPES) if (t > h - 0.17 && t < h) salto = Math.sin((t - h + 0.17) / 0.17 * Math.PI) * 0.24;
      // Los que brotan salen de abajo de la tierra en vez de crecer.
      const nace = Math.min(1, (t - s.sale) / (H.brota ? 0.5 : 0.25));
      s.q.position.y = SUELO + salto - fuera * 0.8 - (H.brota ? (1 - nace) * 0.9 : 0);
      // Mira hacia donde va; formado, mira al frente.
      const va = Math.atan2(-(s.a.z - s.de.z), s.a.x - s.de.x), fin = tramo(k, 0.8, 1); let dif = S.giro - Math.PI / 2 - va; dif = Math.atan2(Math.sin(dif), Math.cos(dif)); s.q.rotation.y = va + dif * fin;
      s.q.scale.setScalar(H.brota ? 1 : Math.max(0.001, nace));
      if (H.brota && nace > 0 && nace < 1) soltar(V(s.de.x, SUELO + 0.1, s.de.z), { abre: 0.5, v: [0, 0.8, 0], color: ORO, vida: 0.6 });
      s.andar(t * 1.4 + i * 0.3, anda ? 1 : 0);
      if (anda && Math.random() < dt * 5) soltar(s.q.position, { abre: 0.3, color: POLVO, vida: 0.5, cae: 0.4 });
    });
    GOLPES.forEach((h, j) => S.una(t, h, 'g' + j, () => {
      S.suena('escudos', j); S.temblar(7 + j * 4); S.onda(S.gira(V(0, 0.34, 1.1)), 3 + j * 1.3, j === 2 ? FOGON : ORO, 0.75);
      S.rociar(34, S.gira(V(0, 0.4, 1.3)), { abre: 2.2, lugar: 1.3, color: [ORO, POLVO, color], vida: 0.8 });
      if (j === 2 && suya) { S.suena('quiebra'); S.rociar(16, V(suya.x, 1, suya.z), { abre: 1.2, color: [0x7a5a36, S.colorAntes] }); }
    }));
    const cae = Math.min(1, Math.max(0, t - 3.38) / 0.55); rota.rotation.z = -1.9 * cae * cae; rota.position.y = 0.7 - 0.3 * cae * cae; rota.position.x = 0.12 * cae; asta.visible = !!suya && fuera < 1; asta.scale.setScalar(Math.max(0.001, Math.min(1, t / 0.3) * (1 - fuera)));
    // El general pasa por arriba de los suyos, llega a la pantalla y sigue de largo.
    const k = lim(t, 3.4, 4.6), k2 = lim(t, 4.6, 5);
    jinete.visible = t > 3.3 && k2 < 1;
    if (jinete.visible) {
      curva.v3.copy(S.frente(3.3, 0, -0.3)); sale.v0.copy(curva.v3); sale.v1.copy(S.frente(2, 0.25, -0.2)); sale.v2.copy(S.frente(-0.8, 1.5, 0.3));
      const c = k < 1 ? curva : sale, u = k < 1 ? k ** 1.25 : k2 ** 1.3, p = c.getPoint(u), dir = c.getTangent(Math.min(0.999, u));
      jinete.position.copy(p); jinete.rotation.order = 'YZX'; jinete.rotation.y = Math.atan2(-dir.z, dir.x); jinete.rotation.z = Math.atan2(dir.y, Math.hypot(dir.x, dir.z)) * 0.35; jinete.rotation.x = 0;
      jinete.scale.setScalar(Math.min(1, (t - 3.3) / 0.2)); general.andar(t * 1.9, 1);
      S.rociar(2, p, { abre: 0.7, color: [ORO, POLVO], vida: 0.6 });
    }
    S.una(t, 3.4, 'galope', () => S.suena('galope'));
    // El asta cae y se clava; la carta se desenrolla.
    const baja = lim(t, 4.55, 4.8), abre = tramo(t, 4.88, 5.35);
    if (baja > 0 && S.entrega) {
      const f = S.fin(); S.llevar(f.p.clone(), f.s, 1);
      // Se clava un poco más abajo, para que se vea el remate, y sube a su lugar mientras se desenrolla.
      S.carta.position.addScaledVector(S.arr, ((1 - baja * baja) * 1.3 - 0.3 * (1 - tramo(t, 4.95, 5.4))) * S.alto2(CERCA));
      S.hoja.scale.y = Math.max(0.02, abre + Math.sin(abre * Math.PI) * 0.06); S.aura.material.opacity = 0.75 * abre;
      if (baja >= 1) S.carta.rotateZ(Math.sin((t - 4.8) * 34) * 0.03 * Math.exp(-(t - 4.8) * 5));
      S.una(t, 4.8, 'clava', () => { S.suena('planta'); S.temblar(16); S.rociar(40, S.frente(2.2, 0, -0.2), { abre: 1.1, lugar: 0.25, tam: 0.5, color: [ORO, FOGON], vida: 0.7 }); });
    }
  };
}

function duelo(S) {
  const { g, color } = S, acero = mat(0xc3c8d0, { metalness: 0.55, roughness: 0.35 }), hierro = mat(0x5b5f66, { metalness: 0.5, roughness: 0.5 }), hueso = M(0xefe4c8), madera = M(0x5e3f26), verde = M(0x3f7a4d);
  const A = gigante({ piel: M(0x6f9a45), ropa: M(0x4e3421), metal: hierro, tela: M(color, { roughness: 0.7 }), ancho: 1.2, cabeza: cabezaOrco, pecho: (q, a) => { for (const s of LADOS) barra(q, [s * 0.3 * a, 0.5, 0.18 * a], [-s * 0.2 * a, 0.05, 0.19 * a], 0.035, 0.035, M(0x2a1c12), 5); bola(q, 0.08, hueso, 0, 0.28, 0.21 * a, 0.9); for (const s of LADOS) { const p = cono(q, 0.05, 0.22, 5, hueso, s * 0.47 * a, 0.56, 0); p.rotation.z = -s * 0.5; } } });
  const B = gigante({ piel: M(0xf0d3b4), ropa: verde, metal: oro(), tela: M(0x7fd0e8), ancho: 0.9, cabeza: cabezaElfo, pecho: q => { talud(q, 0.3, 0.05, 0.44, 0.05, 0.32, oro(), 0, 0.14, 0.17); bola(q, 0.05, luz(0x6fe0ff, 1), 0, 0.33, 0.21); } });
  // Hacha de dos filos y espada larga, apuntando hacia adelante desde la mano.
  const hacha = A.brazos[1].mano; barra(hacha, [0, 0, -0.35], [0, 0, 1.05], 0.035, 0.04, madera, 7);
  const filo = new THREE.Shape([[0, -0.1], [0.42, -0.3], [0.5, 0], [0.42, 0.3], [0, 0.1]].map(p => new THREE.Vector2(...p)));
  for (const s of LADOS) { const f = poner(hacha, new THREE.ExtrudeGeometry(filo, { depth: 0.05, bevelEnabled: false }), acero, 0.025, 0, 0.88); f.rotation.set(0, -Math.PI / 2, s > 0 ? Math.PI / 2 : -Math.PI / 2, 'YXZ'); }
  cono(hacha, 0.05, 0.2, 5, hueso, 0, 0, 1.05).rotation.x = Math.PI / 2;
  const espada = B.brazos[1].mano; talud(espada, 0.11, 0.025, 0.03, 0.012, 1.15, acero, 0, 0, 0).rotation.x = Math.PI / 2; espada.children.at(-1).position.set(0, 0, 0.7); caja(espada, 0.34, 0.05, 0.05, oro(), 0, -0.02, 0.12); bola(espada, 0.045, luz(0x6fe0ff, 1), 0, 0, -0.1);
  g.add(A.g, B.g); A.g.scale.setScalar(1.4); B.g.scale.setScalar(1.4);
  const ORO = 0xffd45a, z0 = 2, G = 1.4, medio = V(0, 2, z0 + 0.3), qA = new THREE.Quaternion(), eje = V(0, 1, 0);
  const pose = (F, der, izq, codo = -0.6) => { F.brazos[1].h.rotation.x = der; F.brazos[0].h.rotation.x = izq; F.brazos[0].h.rotation.z = 0.25; F.brazos[1].h.rotation.z = -0.2; F.brazos[1].c.rotation.x = F.brazos[0].c.rotation.x = codo; };
  return (t, dt) => {
    S.dia(1 - 0.45 * tramo(t, 0, 0.6) + 0.45 * tramo(t, 3.6, 4.4));
    S.una(t, 0, 'cae', () => S.suena('cae'));
    [[A, -1, 0, color], [B, 1, 0.3, 0x7fd0e8]].forEach(([F, s, d, c], i) => S.una(t, d + 0.5, 'pie' + i, () => { const p = V(s * 2.6, 0.32, z0); S.suena('pisa'); S.temblar(11); S.onda(p, 1.8, c); S.columna(p, c, 0.9, 3.4, 2); S.rociar(26, p, { abre: 2, color: [0xe8d3a0, c], lugar: 0.3 }); }));
    S.una(t, 1.05, 'grito', () => S.suena('grito'));
    S.una(t, 1.5, 'carga', () => S.suena('carga'));
    const corre = lim(t, 1.5, 2.1) ** 1.6, traba = lim(t, 2.1, 2.95), amaga = tramo(t, 0.9, 1.25) * (1 - corre);
    // El otro
    const vuela = lim(t, 2.95, 3.75);
    B.g.visible = vuela < 1;
    B.g.position.set(2.6 - corre * 1.6 - Math.sin(traba * Math.PI) * 0.03, SUELO + (1 - lim(t, 0.3, 0.8) ** 2) * 7, z0); B.g.rotation.set(0, -Math.PI / 2, 0);
    B.correr(t * 17, corre > 0 && corre < 1 ? 1 : 0.18); pose(B, -1.2 - amaga * 1.2 - corre * 0.5 + traba * 0.35, -0.5 - corre * 0.8);
    if (vuela > 0) { B.g.position.set(1 + vuela * 5.3, SUELO + Math.sin(vuela * Math.PI * 0.86) * 3 - vuela * 0.6, z0 + vuela * 1.2); B.g.rotation.set(vuela * 7, -Math.PI / 2, vuela * 9); pose(B, -2.6, -2.4, -0.1); S.rociar(2, B.g.position, { abre: 0.6, color: [0x7fd0e8, 0xffffff], vida: 0.6 }); }
    S.una(t, 3.72, 'agua', () => { S.suena('agua'); const p = V(6.3, 0.1, z0 + 1.2); S.onda(p, 1.7, 0xeaf7ff, 0.9); S.rociar(44, p, { v: [0, 2.6, 0], abre: 1.5, cae: 5, color: [0xeaf7ff, 0x8fd0ee], tam: 1.6 }); });
    // Choque en cámara lenta
    S.una(t, 2.1, 'choque', () => { S.suena('choque'); S.temblar(20); S.onda(medio, 4.6, 0xfff1b8, 1.1); S.onda(V(0, 0.34, z0), 3.4, ORO, 0.9); S.rociar(80, medio, { abre: 2.4, cae: 0.8, vida: 1.3, color: [ORO, 0xffffff, color, 0x7fd0e8] }); });
    if (traba > 0 && traba < 1) { S.temblar(4 + traba * 5); S.rociar(4, medio, { abre: 1.7, cae: 1.4, vida: 0.7, color: [ORO, 0xffffff, 0xff8a2a] }); }
    S.una(t, 2.95, 'gana', () => { S.suena('gana'); S.temblar(18); S.onda(medio, 3.4, color, 0.7); S.rociar(50, medio, { v: [2.4, 0.6, 0], abre: 1.8, color: [ORO, color, 0xffffff] }); });
    // El campeón: festeja, salta y estampa la carta
    const gira = tramo(t, 2.95, 3.3), alza = tramo(t, 3.3, 3.6), salta = lim(t, 3.7, 4.5), va = tramo(t, 4.35, 4.85), baja = lim(t, 4.55, 5.1);
    const suelo = V(-2.6 + corre * 1.6 + gira * 0.8, SUELO + (1 - lim(t, 0, 0.5) ** 2) * 7, z0);
    A.correr(t * 17, corre > 0 && corre < 1 ? 1 : 0.2);
    pose(A, -1.3 - amaga * 1.3 - corre * 0.5 + traba * 0.4 + gira * 1.1 - alza * 2.7, -0.6 - amaga * 0.8 - corre * 0.7 - alza * 1.6, -0.6 + alza * 0.4);
    A.torso.rotation.y = (gira - alza) * 0.8; A.cab.rotation.x = -alza * 0.35 - amaga * 0.3; A.torso.rotation.x = corre * 0.25 * (1 - gira);
    qA.setFromAxisAngle(eje, Math.PI / 2 * (1 - alza));
    A.g.position.copy(suelo); A.g.quaternion.copy(qA);
    if (salta > 0) {
      A.g.scale.setScalar(G - (G - 1) * salta); const f = S.frente(3.7, 0, -0.66); A.g.position.lerpVectors(suelo, f, salta ** 1.3); A.g.position.y += Math.sin(salta * Math.PI) * 1.2; A.g.quaternion.slerp(S.cam.quaternion, salta);
      A.g.position.addScaledVector(S.arr, -baja * baja * 3.4);
    }
    A.g.visible = baja < 1;
    S.una(t, 3.35, 'luz', () => { S.columna(V(suelo.x, 0.3, z0), ORO, 1, 5, 2.6); });
    S.una(t, 3.7, 'salto', () => { sombra(A.g, false); S.suena('salto'); S.rociar(24, suelo, { abre: 1.8, color: 0xe8d3a0 }); });
    if (alza > 0) {
      const sobre = V(0, 2.5, 0.35).applyMatrix4(A.g.matrixWorld);
      S.llevar(sobre, 1.05 * alza, va, Math.sin(t * 6) * 0.25);
      if (va >= 1) S.una(t, 4.85, 'golpe', () => { S.suena('clava'); S.temblar(16); S.rociar(40, S.frente(2.2), { abre: 1.2, lugar: 0.4, tam: 0.5, color: [ORO, color], vida: 0.7 }); });
    }
  };
}

function flechas(S) {
  const { g, propio } = S, pts = [], linea = (a, b) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.17); for (let i = 0; i <= n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  // El dibujo, visto desde arriba: el arco, la cuerda tensa y la flecha.
  for (let i = 0; i <= 44; i++) { const a = THREE.MathUtils.degToRad(28 + i * 124 / 44); pts.push([Math.cos(a) * 3.7, Math.sin(a) * 3.7 - 1.5]); }
  linea([3.2, 0.2], [0, -1.5]); linea([-3.2, 0.2], [0, -1.5]); linea([0, -2], [0, 3.3]); linea([-0.7, 2.5], [0, 3.3]); linea([0.7, 2.5], [0, 3.3]); linea([-0.5, -2.5], [0, -2]); linea([0.5, -2.5], [0, -2]);
  const N = pts.length, tmp = new THREE.Object3D(), GRAV = 9, VUELO = 0.85, tintas = [0xff8a1e, 0xffc23a, 0x9dffb0];
  const orden = pts.map((_, i) => i).sort(() => Math.random() - 0.5), F = pts.map(([x, y], i) => {
    const a = V(x, 0.36, -y + 1), de = V(x * 0.5 + azar(-1.5, 1.5), 5 + azar(0, 1.5), -11 + azar(-1, 1));
    return { a, de, v: V((a.x - de.x) / VUELO, (a.y - de.y) / VUELO + GRAV * VUELO / 2, (a.z - de.z) / VUELO), sale: 0.65 + orden[i] / N * 1.25, cayo: false, f: Math.random() * 6 };
  });
  const malla = (geo, m) => { const o = new THREE.InstancedMesh(geo, m, N); o.frustumCulled = false; g.add(o); return o; };
  const varas = malla(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 5).rotateX(Math.PI / 2).translate(0, 0, -0.22), M(0xd8c39a)), plumas = malla(new THREE.BoxGeometry(0.09, 0.012, 0.12).translate(0, 0, -0.4), M(S.color));
  const fuego = malla(new THREE.ConeGeometry(0.085, 0.24, 6).translate(0, 0.1, 0), propio(new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85, depthWrite: false }))), alma = malla(new THREE.ConeGeometry(0.05, 0.16, 6).translate(0, 0.07, 0.03), propio(new THREE.MeshBasicMaterial({ color: 0xffe9a0 })));
  const brasa = malla(new THREE.PlaneGeometry(0.42, 0.42).rotateX(-Math.PI / 2), propio(new THREE.MeshBasicMaterial({ ...LUZ, map: S.mundo.texturaAura(), color: 0xffa030, opacity: 0.6 })));
  const p = V(), d = V();
  return (t, dt) => {
    S.dia(1 - 0.72 * tramo(t, 0, 0.7) + 0.72 * tramo(t, 4, 4.8));
    S.una(t, 0, 'noche', () => S.suena('noche')); S.una(t, 0.65, 'lluvia', () => S.suena('lluvia'));
    const late = 1 + Math.sin(lim(t, 2.85, 3.25) * Math.PI) * 0.7, centro = S.fin().p;
    F.forEach((x, i) => {
      const v = t - x.sale, k = v / VUELO, sube = tramo(t, 3.25 + (i % 7) * 0.05, 3.95 + (i % 7) * 0.06);
      if (v < 0) { tmp.scale.setScalar(0.0001); tmp.updateMatrix(); for (const o of [varas, plumas, fuego, alma, brasa]) o.setMatrixAt(i, tmp.matrix); return; }
      const c = Math.min(v, VUELO); p.copy(x.de).addScaledVector(x.v, c); p.y -= GRAV * c * c / 2; d.copy(x.v); d.y -= GRAV * c;
      tmp.position.copy(p); tmp.lookAt(p.x + d.x, p.y + d.y, p.z + d.z); if (k > 1) tmp.rotateX(Math.sin((v - VUELO) * 45) * 0.12 * Math.exp(-(v - VUELO) * 7)); tmp.scale.setScalar(1 - tramo(t, 3.3, 3.9) * 0.9999); tmp.updateMatrix(); varas.setMatrixAt(i, tmp.matrix); plumas.setMatrixAt(i, tmp.matrix);
      if (k >= 1 && !x.cayo) { x.cayo = true; for (let j = 0; j < 3; j++) S.soltar(p, { abre: 1.1, color: tintas[j], vida: 0.6 }); S.temblar(2.2); if (i % 6 === 0) S.suena('flecha'); }
      if (k < 1 && Math.random() < dt * 22) S.soltar(p, { abre: 0.1, color: tintas[i % 3], vida: 0.35, cae: 0 });
      // La llama; al final vuela y forma la carta.
      const llama = (k < 1 ? 0.6 : 1.15 * late) * (0.85 + Math.sin(t * 19 + x.f) * 0.2) * (1 - tramo(sube, 0.9, 1) * 0.9999);
      tmp.rotation.set(0, x.f, Math.sin(t * 9 + x.f) * 0.12); tmp.position.copy(p); tmp.position.y -= 0.12;
      if (sube > 0) { tmp.position.lerp(centro, sube); tmp.position.x += Math.sin(sube * Math.PI) * Math.sin(i * 2.4 + t * 4) * 0.6; }
      const lejos = 1 - sube * 0.55; tmp.scale.setScalar(llama * lejos); tmp.updateMatrix(); fuego.setMatrixAt(i, tmp.matrix); alma.setMatrixAt(i, tmp.matrix);
      tmp.position.set(x.a.x, 0.3, x.a.z); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(k >= 1 ? Math.max(0.0001, late * (1 - sube)) : 0.0001); tmp.updateMatrix(); brasa.setMatrixAt(i, tmp.matrix);
    });
    for (const o of [varas, plumas, fuego, alma, brasa]) o.instanceMatrix.needsUpdate = true;
    S.una(t, 2.85, 'prende', () => { S.suena('prende'); S.temblar(12); S.onda(V(0, 0.4, 0.8), 5, 0xffc23a, 0.9); S.rociar(90, V(0, 0.5, 0.8), { abre: 1.8, lugar: 1.6, v: [0, 1.6, 0], cae: 1, color: tintas, vida: 1.1 }); });
    const k = tramo(t, 3.65, 4.55);
    if (k > 0) { const f = S.fin(); S.llevar(f.p, f.s * k * (1 + Math.sin(k * Math.PI) * 0.2), 0, (1 - k) * 2.4); if (k < 1) S.rociar(3, S.frente(1.95), { abre: 0.7, lugar: 0.3, tam: 0.5, cae: 0.6, color: tintas, vida: 0.6 }); }
    S.una(t, 4.5, 'forja', () => { S.suena('clava'); S.temblar(14); S.rociar(50, S.frente(1.95), { abre: 1.3, lugar: 0.35, tam: 0.5, color: tintas, vida: 0.7 }); });
  };
}

// ---------- Mayor Puerto

const ESPUMA = [0xeaf7ff, 0x8fd0ee, 0xffffff];
function coloso(S, e) {
  const { g, color } = S, d = oro(), negro = mat(0x20242c, { roughness: 0.4, metalness: 0.2 }), az = M(0x2456a8), ORO = 0xffd45a;
  const A = gigante({ piel: negro, ropa: negro, metal: d, tela: M(0xf2ead8), cuero: d, ancho: 1.12, cabeza: cabezaAnubis, pecho: (q, a) => { for (let i = 0; i < 4; i++) { const r = poner(q, new THREE.TorusGeometry((0.15 + i * 0.055) * a, 0.03, 5, 20).rotateX(Math.PI / 2 - 0.25), i % 2 ? az : d, 0, 0.55 - i * 0.05, 0.03); r.scale.z = 0.85; } bola(q, 0.055, luz(0x6ff0ff, 1.2), 0, 0.3, 0.22 * a); } });
  const T = 3.3, Z = 6.1; A.g.scale.setScalar(T); g.add(A.g);
  const mis = e.puertos.filter(p => [p.a, p.b].some(v => { const x = e.vertices[v].edificio; return x && x.dueno === 0; }));
  // La flota: sale de los puertos propios, bordea la isla y escolta al coloso.
  const naves = Array.from({ length: 10 }, (_, i) => {
    const p = mis[i % mis.length], b = crearBarco('egipto', color), a0 = Math.atan2(p.x, p.z), s = i % 2 ? 1 : -1, q = new THREE.Group(); b.scale.setScalar(2.5); q.add(b); g.add(q);
    const a1 = s * (0.42 + Math.floor(i / 2) * 0.17); let dif = a1 - a0; dif = Math.atan2(Math.sin(dif), Math.cos(dif));
    return { q, b, a0, dif, sale: 0.5 + i * 0.13, r: 6.2 + (i % 3) * 0.45 };
  });
  return (t, dt) => {
    mis.forEach((p, i) => S.una(t, i * 0.32, 'faro' + i, () => { const c = V(p.x, 0.15, p.z); S.suena('faro', i); S.columna(c, ORO, 2.6, 4.2, 1.5); S.onda(c, 1.7, ORO); S.rociar(16, c, { abre: 0.9, v: [0, 1.4, 0], color: [ORO, 0xfff1b8] }); }));
    const chau = tramo(t, 5.4, 6.6);
    naves.forEach((n, i) => {
      const k = tramo(t, n.sale, n.sale + 2.7), a = n.a0 + n.dif * k, r = 5.2 + (n.r - 5.2) * tramo(k, 0, 0.3);
      n.q.visible = t > n.sale; n.q.position.set(Math.sin(a) * r, 0.02 + Math.sin(t * 3 + i) * 0.04, Math.cos(a) * r);
      n.q.rotation.y = a + (n.dif > 0 ? 0 : Math.PI); n.b.rotation.set(Math.sin(t * 2.6 + i) * 0.08, 0, Math.sin(t * 3.1 + i) * 0.06); n.q.scale.setScalar(Math.max(0.001, Math.min(1, (t - n.sale) / 0.3) * (1 - chau)));
      if (k > 0.02 && k < 0.98 && Math.random() < dt * 16) S.soltar(n.q.position, { abre: 0.35, color: ESPUMA[i % 3], vida: 0.7, cae: 0.8 });
    });
    S.una(t, 0.55, 'flota', () => S.suena('flota'));
    // Sale del mar chorreando agua.
    const sube = tramo(t, 1.5, 3.1), hunde = lim(t, 4.75, 5.7) ** 2, pie = V(0, 0.08, Z);
    if (t > 1 && t < 3) { S.temblar(3 + sube * 4); S.rociar(4, pie, { v: [0, 2.8, 0], abre: 2, lugar: 0.8, cae: 6, tam: 1.7, color: ESPUMA }); }
    S.una(t, 1.1, 'hierve', () => S.suena('hierve')); [1.3, 1.8, 2.3, 2.8].forEach((x, i) => S.una(t, x, 'o' + i, () => S.onda(pie, 2.2 + i * 0.5, 0xeaf7ff, 1.1)));
    S.una(t, 1.9, 'ruge', () => S.suena('coloso'));
    A.g.visible = sube > 0 && hunde < 1;
    A.g.position.set(0, -6.6 + sube * 5.6 - hunde * 7, Z); A.g.rotation.x = -0.12;
    const alza = tramo(t, 2.9, 3.9), mira = tramo(t, 2.4, 3.2);
    A.torso.rotation.x = -0.12 - mira * 0.25; A.cab.rotation.x = 0.35 - mira * 0.75; A.cab.rotation.y = Math.sin(t * 1.3) * 0.12 * (1 - alza);
    A.brazos.forEach(({ h, c }, i) => { const s = LADOS[i]; h.rotation.x = -0.75 - alza * 1.85; h.rotation.z = -s * (0.05 + alza * 0.12); c.rotation.x = -0.9 + alza * 0.75; });
    if (sube > 0.2 && t < 4.6) for (let i = 0; i < 3; i++) S.soltar(V(azar(-1.4, 1.4), A.g.position.y + azar(3.4, 5.4), Z + azar(0.2, 0.8)), { abre: 0.12, cae: 6, vida: 0.7, color: ESPUMA[i], tam: 1.2, lugar: 0.1 });
    // La carta entre las manos, arriba de la cabeza y después a la pantalla.
    if (t > 2.5) {
      A.g.updateMatrixWorld(true);
      const m = A.brazos.map(b => V().setFromMatrixPosition(b.mano.matrixWorld)), entre = m[0].add(m[1]).multiplyScalar(0.5).addScaledVector(S.arr, 0.5), k = tramo(t, 4.05, 5.1);
      S.llevar(entre, 2 * tramo(t, 2.5, 3), k, Math.sin(t * 2.4) * 0.12);
      S.una(t, 3.9, 'alza', () => { S.suena('alza'); S.onda(entre, 3, ORO, 0.9); S.rociar(50, entre, { abre: 2, color: [ORO, 0xfff1b8, 0x6ff0ff], vida: 1, cae: 1 }); });
      S.una(t, 5.1, 'deja', () => { S.suena('clava'); S.temblar(14); S.rociar(40, S.frente(1.95), { abre: 1.2, lugar: 0.35, tam: 0.5, color: [ORO, 0xeaf7ff], vida: 0.7 }); });
    }
  };
}

// Una ola con el labio enroscado. ancho en unidades; curva: cuánto se dobla para abrazar la isla (0 = recta).
function geoOlaGrande(ancho, alto, radio, tintes) {
  const P = [[-1.5, 0], [-1, 0.16], [-0.6, 0.45], [-0.25, 0.78], [0.06, 0.98], [0.3, 1], [0.46, 0.88], [0.42, 0.74], [0.24, 0.7], [0.1, 0.56], [0.06, 0.34], [0.2, 0.12], [0.5, 0]], n = 40, m = P.length;
  const pos = [], col = [], idx = [], [hondo, claro, blanca] = tintes.map(x => new THREE.Color(x)), c = new THREE.Color();
  for (let i = 0; i <= n; i++) {
    const u = i / n, fina = Math.sin(u * Math.PI) ** 0.6, riz = 1 + Math.sin(i * 1.9) * 0.05 + Math.sin(i * 4.7) * 0.03;
    P.forEach(([z, y], j) => {
      const s = (u - 0.5) * ancho, f = z * alto * (0.4 + fina * 0.6), h = y * alto * fina * riz;
      if (radio) { const a = s / radio, r = radio + f; pos.push(Math.sin(a) * r, h, Math.cos(a) * r); } else pos.push(s, h, f);
      if (j >= 4 && j <= 7) c.copy(blanca); else if (j > 7) c.copy(claro).lerp(blanca, (j - 8) % 2 ? 0.05 : 0.35); else c.copy(hondo).lerp(claro, y); col.push(c.r, c.g, c.b);
    });
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// El agua que tapa la pantalla y escurre: uB es hasta dónde bajó.
const CORTINA = `varying vec2 vU; uniform float uT, uB, uS; uniform vec3 uHondo, uClaro, uEspuma;
  float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main(){ float tiras = n(vec2(vU.x * 18.0, 1.0)) * 0.5 + n(vec2(vU.x * 60.0, 3.0)) * 0.3, y = vU.y + (0.4 - tiras) * 0.55 * smoothstep(0.0, 0.3, uB);
    float cae = n(vec2(vU.x * 34.0, vU.y * 3.0 + uT * 5.0)) * 0.6 + n(vec2(vU.x * 90.0, vU.y * 6.0 + uT * 9.0)) * 0.4, espuma = smoothstep(0.47, 0.62, n(vec2(vU.x * 14.0, vU.y * 10.0 + uT * 3.2)) * 0.4 + n(vec2(vU.x * 40.0, vU.y * 26.0 + uT * 6.0)) * 0.3 + cae * 0.32), nivel = 1.3 - uB * 1.75;
    float hay = smoothstep(nivel + 0.015, nivel - 0.015, y), borde = smoothstep(nivel - 0.13, nivel, y) * hay;
    vec3 c = mix(uHondo, uClaro, cae); c = mix(c, uEspuma, max(espuma * (0.55 + 0.45 * (1.0 - uB)), borde * 0.8));
    gl_FragColor = vec4(c, hay * uS * (0.96 - uB * 0.3)); }`;
function ola(S) {
  const { g, color, propio } = S, H = MAREAS[S.civ], GOTAS = H.gotas, parada = S.cam.aspect < 1, ALTO = parada ? 2.5 : 1.9, agua = propio(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.05, side: THREE.DoubleSide, flatShading: true })), R = 6.7;
  // El labio de la que rodea mira hacia la isla; la otra, hacia la pantalla.
  const vuelta = new THREE.Group(), geo = geoOlaGrande(7.5, ALTO, R, H.agua), aro = new THREE.Mesh(geo, agua); vuelta.add(aro); g.add(vuelta);
  const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), r = Math.hypot(x, z), q = (2 * R - r) / r; pa.setX(i, x * q); pa.setZ(i, z * q); } geo.computeVertexNormals();
  const final = new THREE.Group(), recta = new THREE.Mesh(geoOlaGrande(13, 2.6, 0, H.agua), agua); final.add(recta); g.add(final);
  const nave = new THREE.Group(), b = crearBarco(S.civ, color); b.scale.setScalar(4.4); nave.add(b); g.add(nave);
  H.mascaron(nave, oro());
  // Lo que salta en la cresta, alrededor de la nave.
  const saltan = Array.from({ length: 6 }, (_, i) => { const q = new THREE.Group(); H.salta(q); sombra(q, false); g.add(q); return { q, d: (i - 2.5) * 0.17 + (i < 3 ? -0.04 : 0.1), f: i * 2.3 }; });
  sombra(nave, false); sombra(final, false);
  const cort = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), propio(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uT: { value: 0 }, uB: { value: 0 }, uS: { value: 0 }, uHondo: { value: new THREE.Color(H.agua[0]).convertLinearToSRGB() }, uClaro: { value: new THREE.Color(H.agua[1]).convertLinearToSRGB() }, uEspuma: { value: new THREE.Color(H.agua[2]).convertLinearToSRGB() } }, vertexShader: UV, fragmentShader: CORTINA }))); cort.renderOrder = 50; cort.frustumCulled = false; g.add(cort);
  const p = V(), giro = new THREE.Quaternion(), frenteQ = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), S.giro - Math.PI / 2);
  final.rotation.order = 'YXZ'; final.rotation.y = S.giro;
  return (t, dt) => {
    S.una(t, 0, 'crece', () => S.suena('ola'));
    if (H.noche) S.dia(1 - (1 - H.noche) * tramo(t, 0, 0.6) * (1 - tramo(t, 3.6, 4.6)));
    // En una pantalla parada los costados no se ven: nace detrás de la isla, pasa rápido por el lado y se demora adelante.
    const k = lim(t, 0, 2.75), crece = tramo(t, 0, 0.7), v0 = -(1 - k ** 0.9) * (Math.PI + 0.5), a = S.giro + (parada ? v0 - 0.4 * Math.sin(2 * v0) : -0.5 - (1 - k ** 0.85) * TAU * 1.05 + 0.5 * k), viene = lim(t, 2.6, 3.5), alta = crece * (1 - tramo(t, 2.65, 3.05));
    vuelta.visible = alta > 0.01; vuelta.rotation.y = a; vuelta.scale.set(1, Math.max(0.01, alta), 1);
    final.visible = viene > 0 && t < 3.6;
    // La nave: en la cresta mientras rodea, y al final sube con la ola y pasa por encima.
    const an = a + 0.12; p.set(Math.sin(an) * (R - 0.2), (ALTO - 0.05) * alta, Math.cos(an) * (R - 0.2)); nave.position.copy(p); nave.rotation.set(Math.sin(t * 5) * 0.12, an, Math.sin(t * 4) * 0.12 + 0.12);
    if (viene > 0) {
      const v = viene ** 1.7, desde = S.gira(V(0, 0, 5.4)), hasta = S.frente(1.1, 0, -0.75), s = 0.75 + v * 0.7; final.position.lerpVectors(desde, hasta, v); final.scale.setScalar(s * Math.min(1, viene / 0.2)); final.rotation.x = -0.45 * v;
      const cresta = final.position.clone().addScaledVector(V(0, 1, 0), 2.45 * s).lerp(S.frente(-0.8, 0.15, 0.9), v ** 3); nave.position.lerp(cresta, tramo(viene, 0, 0.25)); giro.copy(nave.quaternion); nave.quaternion.slerp(frenteQ, tramo(viene, 0, 0.3)); nave.rotateZ(0.4 * v);
      S.temblar(3 + v * 12);
      for (let i = 0; i < 6; i++) S.soltar(final.position.clone().add(S.gira(V(azar(-4, 4) * s, 2.4 * s, 0.6))), { abre: 1.2, v: [0, 1, 0], cae: 5, color: GOTAS[i % 3], tam: 1.4 });
    }
    nave.visible = t < 3.5; nave.scale.setScalar(Math.max(0.001, crece));
    if (alta > 0.1) for (let i = 0; i < 5; i++) { const x = a + azar(-0.5, 0.5); S.soltar(V(Math.sin(x) * (R - 0.5), (ALTO - 0.05) * alta, Math.cos(x) * (R - 0.5)), { abre: 0.8, v: [0, 0.6, 0], cae: 4, color: GOTAS[i % 3], tam: 1.5, vida: 0.8 }); }
    saltan.forEach(({ q, d, f }, i) => {
      const x = t * 5 + f, sube = Math.sin(x), an2 = a + d * 1.15, r = R - 1.25;
      q.visible = t > 0.25 && t < 3.45;
      if (!q.visible) return;
      q.rotation.order = 'YZX';
      if (viene > 0) {
        const s = final.scale.x; q.position.copy(final.position).add(S.gira(V((i - 2.5) * 1.5 * s + (i < 3 ? -0.5 : 0.5) * s, (1.7 + sube * 0.35) * s, (1.25 + (i % 2) * 0.25) * s))); q.rotation.set(0, S.giro - Math.PI / 2, Math.cos(x) * 0.35 - 0.1); q.scale.setScalar(1.15 * s);
      } else { q.position.set(Math.sin(an2) * r, (0.75 + sube * 0.55) * alta, Math.cos(an2) * r); q.rotation.set(0, an2, Math.cos(x) * 0.7); q.scale.setScalar(Math.max(0.001, crece * 1.15)); }
    });
    if (alta > 0.1) S.temblar(2);
    S.una(t, 2.6, 'viene', () => S.suena('viene')); S.una(t, 3.42, 'rompe', () => { S.suena('rompe'); S.temblar(26); });
    const u = cort.material.uniforms; cort.visible = t > 3.3;
    if (cort.visible) { const h = S.alto2(1.2); cort.position.copy(S.frente(1.2)); cort.quaternion.copy(S.cam.quaternion); cort.scale.set(h * S.cam.aspect * 1.1, h * 1.1, 1); u.uT.value = t; u.uS.value = lim(t, 3.3, 3.45); u.uB.value = tramo(t, 3.7, 5); }
    if (t > 3.5) { const f = S.fin(); S.llevar(f.p, f.s, 1); if (t < 4.9) S.rociar(2, S.frente(1.9, azar(-0.35, 0.35), 0.25), { abre: 0.1, cae: 2.4, tam: 0.45, color: GOTAS, vida: 0.7 }); }
    S.una(t, 3.9, 'escurre', () => S.suena('escurre'));
  };
}

function tesoro(S) {
  const { g } = S, K = crearKraken(), { boca, coronas, tentaculos } = K.userData.partes, d = oro(), madera = M(0x6b4526), Z = 5.7, ORO = 0xffd45a, tintas = [ORO, 0xfff1b8, 0x6dff9a];
  K.position.set(0, 0.1, Z); K.scale.setScalar(1.45); g.add(K);
  // El cofre, de ancho 1.
  const cofre = new THREE.Group(), tapa = en(cofre, 0, -0.3, 0, 1, 0.42);
  caja(cofre, 1, 0.42, 0.6, madera); for (const x of [-0.42, 0, 0.42]) caja(cofre, 0.09, 0.44, 0.63, d, x, -0.01, 0); caja(cofre, 1.04, 0.07, 0.64, d, 0, 0, 0); caja(cofre, 0.86, 0.06, 0.48, luz(ORO, 0.9), 0, 0.38, 0);
  const t1 = cil(tapa, 0.3, 0.3, 1, 14, madera, 0, 0, 0.3); t1.rotation.z = Math.PI / 2; t1.position.set(0, 0, 0.3); t1.scale.set(0.75, 1, 1); for (const x of [-0.42, 0, 0.42]) { const a = cil(tapa, 0.315, 0.315, 0.09, 14, d); a.rotation.z = Math.PI / 2; a.position.set(x, 0, 0.3); a.scale.set(0.76, 1, 1); }
  bola(tapa, 0.085, M(0xe8e0cc), 0, 0.02, 0.62); for (const s of LADOS) bola(tapa, 0.022, luz(0x6dff9a, 1.2), s * 0.032, 0.035, 0.692);
  g.add(cofre); sombra(cofre, false);
  const pie = V(0, 0.1, Z), garganta = V(0, 0.9, Z);
  return (t, dt) => {
    S.una(t, 0, 'hierve', () => S.suena('hierve'));
    if (t < 1.2) S.rociar(2, pie, { v: [0, 1.4, 0], lugar: 0.8, abre: 1, cae: 4, color: ESPUMA });
    [0.1, 0.5, 0.9].forEach((x, i) => S.una(t, x, 'o' + i, () => S.onda(pie, 1.8 + i * 0.5, 0xeaf7ff, 1)));
    S.una(t, 0.8, 'sale', () => { S.suena('tentaculo'); S.temblar(12); S.rociar(60, pie, { v: [0, 3, 0], abre: 2.6, lugar: 1, cae: 6, tam: 1.8, color: ESPUMA }); });
    const sale = tramo(t, 1.1, 1.75), va = tramo(t, 3.7, 4.7), ruge = tramo(t, 1.75, 2) * (1 - tramo(t, 2.6, 2.9)), junta = tramo(t, 1.5, 2.3) * (1 - tramo(t, 2.4, 2.6));
    K.visible = va < 1; boca.position.y = -1.5 + sale * 1.65 - va * 1.8; boca.rotation.set(0.12 + ruge * 0.12, 0, Math.sin(t * 37) * 0.04 * ruge); boca.scale.setScalar(1 + ruge * 0.12 + Math.sin(t * 43) * 0.02 * ruge);
    coronas.forEach(({ dientes, cierre }, i) => { for (const x of dientes) x.rotation.x = cierre * (0.35 * ruge - 0.7 * (1 - ruge)) - i * 0.08; });
    tentaculos.forEach(({ base, huesos, fase }, i) => {
      const s = tramo(t, 0.75 + i * 0.05, 1.35 + i * 0.05) - va; base.position.y = -2.7 + s * 2.65; base.visible = s > 0.01;
      huesos.forEach((h, j) => { const q = j / huesos.length; h.rotation.x = (j ? -0.03 - q * 0.3 : 0.32) + Math.sin(t * 2.6 - j * 0.45 + fase) * (0.05 + q * 0.17) - junta * 0.1; h.rotation.z = Math.sin(t * 1.9 - j * 0.5 + fase) * (0.04 + q * 0.12); });
    });
    S.una(t, 1.75, 'ruge', () => S.suena('ruge')); if (ruge > 0.1) S.temblar(9 * ruge);
    // Escupe el cofre, que llega girando y frena frente a la pantalla.
    S.una(t, 2.5, 'escupe', () => { S.suena('escupe'); S.temblar(16); S.columna(garganta, 0x6dff9a, 0.9, 5, 2.6); S.rociar(70, garganta, { v: [0, 4, 0.6], abre: 1.6, cae: 5, color: [...ESPUMA, 0x6dff9a], tam: 1.5 }); });
    const v = lim(t, 2.5, 3.35), abre = tramo(t, 3.6, 3.9), chau = lim(t, 4.4, 4.95), sitio = S.frente(2.5, 0, -0.33);
    cofre.visible = v > 0 && chau < 1;
    if (cofre.visible) {
      const s = 1 - (1 - v) ** 1.8; cofre.position.lerpVectors(garganta, sitio, s); cofre.position.addScaledVector(S.arr, Math.sin(v * Math.PI) * 0.9 - chau * chau * 2.4);
      cofre.quaternion.copy(S.cam.quaternion); cofre.rotateX(0.38 + (1 - s) * 9); cofre.rotateY((1 - s) * 5 + Math.sin(t * 60) * 0.05 * tramo(t, 3.35, 3.6) * (1 - abre)); cofre.scale.setScalar(0.35 + 0.5 * s); tapa.rotation.x = -abre * 1.9;
      if (v < 1) S.rociar(3, cofre.position, { abre: 0.5, color: [...ESPUMA, ORO], vida: 0.5 });
    }
    S.una(t, 3.35, 'llega', () => { S.suena('pisa'); S.temblar(10); });
    S.una(t, 3.62, 'abre', () => { S.suena('monedas'); S.temblar(8); });
    if (t > 3.62 && t < 4.5) S.rociar(4, sitio.clone().addScaledVector(S.arr, 0.3), { v: [S.arr.x * 1.6, S.arr.y * 1.6, S.arr.z * 1.6], abre: 0.8, lugar: 0.12, cae: 2.2, tam: 0.8, color: tintas, vida: 0.9 });
    const k = tramo(t, 3.75, 4.6); if (k > 0) S.llevar(sitio.clone().addScaledVector(S.arr, 0.16), 0.3 * Math.min(1, k * 4), k, (1 - k) * 1.1);
    S.una(t, 4.6, 'deja', () => { S.suena('clava'); S.temblar(14); S.rociar(40, S.frente(1.95), { abre: 1.2, lugar: 0.35, tam: 0.5, color: tintas, vida: 0.7 }); });
  };
}
