// La Mayor Ruta Comercial, recorrida sobre el mapa: una criatura de cada imperio pasa por todos los caminos que
// contaron y los va prendiendo fuego. Cuando se gana el logro, además vuela hasta la pantalla y lo deja ahí. No toca las piezas: se arma y se quita entera.

import { vibra } from '../gustos.js';
import * as THREE from 'three';
import { M, poner, cil, cono } from './modelos.js';
import { mat, luz, oro, en, talud, bola, barra } from './construcciones.js';
import { VIAJEROS } from './viajeros.js';
import { crearCaminante } from './piezas.js';

const CALMO = matchMedia('(prefers-reduced-motion: reduce)');
const LADOS = [1, -1];
const SUELO = 0.2;

// Qué pasa por la ruta de cada imperio. chispa: colores de la estela; forma: 'chispa' o 'hoja'.
export const CORREDORES = {
  china: { nombre: 'Dragón rojo', nota: 'Un dragón rojo largo baja del cielo y ondula camino por camino, dejando brasas.', vuela: 0.95, chispa: [0xff5a1e, 0xffc23a, 0xffe9a0], crear: () => serpiente(DRAGON) },
  maya: { nombre: 'Serpiente emplumada', nota: 'La serpiente emplumada de la selva: escamas de jade, collar de plumas y estela turquesa.', vuela: 0.8, chispa: [0x37e0b0, 0xf2c84b, 0xe0483a], forma: 'hoja', crear: () => serpiente(EMPLUMADA) },
  roma: { nombre: 'Águila de la legión', nota: 'El águila dorada de los estandartes sobrevuela la calzada con las alas abiertas.', vuela: 1.05, chispa: [0xffd45a, 0xfff1b8, 0xc0392b], crear: aguila },
  egipto: { nombre: 'Carro del faraón', nota: 'El faraón cruza el reino en su carro dorado y levanta arena.', chispa: [0xf0cf7a, 0xd8ab5c, 0xffeebb], crear: col => andante('egipto', 'carro', col, 5.4) },
  india: { nombre: 'Tigre real', nota: 'Un tigre corre toda la ruta entre pétalos de loto.', chispa: [0xff8fb8, 0xffd0e2, 0xff9a2e], forma: 'hoja', crear: col => andante('india', 'tigre', col, 6.6) },
  orcos: { nombre: 'Jinete de huargo', nota: 'Un goblin al galope en su huargo, con el suelo que echa chispas.', chispa: [0xff7a1e, 0xb8e04a, 0x8a5a2a], crear: col => andante('orcos', 'huargo', col, 6.8) },
  muertos: { nombre: 'La Parca', nota: 'La Parca se desliza sobre los caminos y los deja ardiendo en fuego verde.', vuela: 0.25, chispa: [0x6dff9a, 0x2ee0a0, 0xc9ffe0], crear: col => andante('muertos', 'parca', col, 7) },
  elfos: { nombre: 'Unicornio', nota: 'Un unicornio galopa y a su paso vuelan hojas y luces del bosque.', chispa: [0x9dffb0, 0xe8fff0, 0xb9a0ff], forma: 'hoja', crear: col => andante('elfos', 'unicornio', col, 6.6) },
};

// ---------- Las criaturas. Miran hacia +x. mover(t, en) las coloca; en(atras) da el punto y la dirección a esa distancia por detrás.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function apuntar(o, p, d) {
  o.position.copy(p);
  o.rotation.order = 'YZX';
  o.rotation.y = Math.atan2(-d.z, d.x);
  o.rotation.z = Math.atan2(d.y, Math.hypot(d.x, d.z)) * 0.8;
}

// Los caminantes de siempre, agrandados: así se reconocen de lejos.
function andante(civ, id, col, talla) {
  const quien = VIAJEROS[civ].find(v => v.id === id), { g, andar } = crearCaminante(quien, M(col, { roughness: 0.6 })), caja = new THREE.Group();
  g.scale.setScalar(talla);
  caja.add(g);
  return { grupo: caja, largo: 0, mover: (t, en) => { const [p, d] = en(0); apuntar(caja, p, d); andar(t * 1.5, 1); } };
}

const DRAGON = {
  largo: 2.5, tramos: 34, grosor: 0.105, onda: 0.13, piel: 0xc4201c, panza: 0xf2b53a, cresta: 0xffc62e, patas: true,
  cabeza(g, { piel, panza, cresta }) {
    const dor = oro(), hueso = M(0xfff3d6);
    const c = bola(g, 0.135, piel, 0.04, 0.02, 0, 0.85); c.scale.x = 1.2;
    // Hocico, mandíbula abierta y dientes.
    talud(g, 0.24, 0.17, 0.2, 0.12, 0.075, piel, 0.2, 0.0, 0); talud(g, 0.19, 0.12, 0.2, 0.14, 0.035, panza, 0.17, -0.075, 0).rotation.z = -0.22;
    for (const s of LADOS) {
      bola(g, 0.032, piel, 0.3, 0.072, s * 0.05); bola(g, 0.034, luz(0xfff08a, 1), 0.12, 0.1, s * 0.075); bola(g, 0.016, M(0x1b0a06), 0.146, 0.106, s * 0.088);
      for (const x of [0.16, 0.22, 0.28]) { const d = cono(g, 0.011, 0.045, 4, hueso, x, -0.045, s * 0.065); d.rotation.x = Math.PI; }
      // Cuernos de ciervo, barbas largas y melena.
      barra(g, [0, 0.11, s * 0.05], [-0.16, 0.27, s * 0.1], 0.02, 0.011, dor, 6); barra(g, [-0.09, 0.2, s * 0.08], [-0.06, 0.31, s * 0.13], 0.011, 0.004, dor, 5); barra(g, [-0.16, 0.27, s * 0.1], [-0.26, 0.29, s * 0.11], 0.011, 0.003, dor, 5);
      barra(g, [0.3, 0.05, s * 0.06], [0.33, -0.02, s * 0.2], 0.009, 0.006, cresta, 5); barra(g, [0.33, -0.02, s * 0.2], [0.12, -0.08, s * 0.31], 0.006, 0.002, cresta, 5);
      for (let i = 0; i < 5; i++) barra(g, [-0.03, 0.09 - i * 0.045, s * (0.08 + (i % 2) * 0.02)], [-0.21 - (i % 2) * 0.05, 0.13 - i * 0.07, s * (0.16 + i * 0.01)], 0.026, 0.002, cresta, 4);
    }
  },
};
const EMPLUMADA = {
  largo: 2.2, tramos: 32, grosor: 0.085, onda: 0.17, piel: 0x12906a, panza: 0xf0d98a, cresta: 0xd8352a, plumas: true,
  cabeza(g, { piel, panza, cresta }) {
    const jade = M(0x35d0a0), hueso = M(0xfff3d6);
    const c = bola(g, 0.115, piel, 0.03, 0.01, 0, 0.8); c.scale.x = 1.3;
    talud(g, 0.22, 0.17, 0.18, 0.1, 0.06, piel, 0.16, 0.0, 0); talud(g, 0.18, 0.11, 0.19, 0.13, 0.03, panza, 0.14, -0.065, 0).rotation.z = -0.25;
    for (const s of LADOS) {
      bola(g, 0.032, luz(0xffe04a, 0.9), 0.1, 0.075, s * 0.07); bola(g, 0.014, M(0x14100c), 0.125, 0.08, s * 0.084);
      const d = cono(g, 0.012, 0.06, 4, hueso, 0.24, -0.055, s * 0.045); d.rotation.x = Math.PI;
      barra(g, [0.25, -0.03, 0], [0.38, -0.05, s * 0.03], 0.006, 0.002, cresta, 4);
    }
    // Collar de plumas largas, abierto como un sol.
    for (let i = 0; i < 15; i++) {
      const a = -0.55 + (i / 14) * (Math.PI + 1.1), q = en(g, -0.02, 0, 0, 1, 0), m = i % 3 === 0 ? cresta : i % 3 === 1 ? jade : M(0xf2c84b);
      const f = barra(q, [0, Math.sin(a) * 0.06, Math.cos(a) * 0.06], [-0.13, Math.sin(a) * 0.29, Math.cos(a) * 0.29], 0.03, 0.012, m, 4); f.scale.z = 0.5;
    }
  },
};
// Cuerpo largo hecho de anillos que siguen a la cabeza por el mismo camino.
function serpiente(o) {
  const g = new THREE.Group(), piel = mat(o.piel, { roughness: 0.45, metalness: 0.1, flatShading: false }), panza = M(o.panza), cresta = mat(o.cresta, { emissive: o.cresta, emissiveIntensity: 0.25 });
  const cabeza = new THREE.Group();
  o.cabeza(cabeza, { piel, panza, cresta });
  g.add(cabeza);
  const paso = o.largo / o.tramos, anillos = [], patas = [];
  for (let i = 1; i <= o.tramos; i++) {
    const k = i / o.tramos, r = o.grosor * (k < 0.12 ? 0.8 + k * 1.7 : Math.pow(1 - (k - 0.12) / 0.88, 0.62) * 0.92 + 0.08), q = new THREE.Group();
    const c = poner(q, new THREE.SphereGeometry(r, 10, 8), piel); c.scale.x = Math.max(1.05, (paso / r) * 0.95);
    const p = poner(q, new THREE.SphereGeometry(r * 0.86, 8, 6), panza, 0, -r * 0.27, 0); p.scale.x = c.scale.x;
    if (o.plumas) { if (i % 2) for (const s of [-0.7, 0, 0.7]) { const f = cono(q, r * 0.32, r * 1.5, 4, i % 4 === 1 ? cresta : M(0x35d0a0), -r * 0.4, 0, 0); f.position.set(-r * 0.5, r * 1.15 * Math.cos(s), r * 1.15 * Math.sin(s)); f.rotation.set(s, 0, 0.8); } }
    else { const f = cono(q, r * 0.42, r * 1.25, 4, cresta, -r * 0.2, r * 0.7, 0); f.rotation.z = 0.5; }
    if (o.patas && (i === 7 || i === 19)) for (const s of LADOS) {
      const h = en(q, 0, s * r * 0.8, 0, 1, -r * 0.3);
      barra(h, [0, 0, 0], [-0.05, -0.1, s * 0.07], 0.034, 0.024, piel, 6); barra(h, [-0.05, -0.1, s * 0.07], [0.06, -0.15, s * 0.09], 0.022, 0.016, panza, 6);
      for (const z of [-0.03, 0, 0.03]) barra(h, [0.06, -0.15, s * 0.09], [0.12, -0.18, s * 0.09 + z], 0.011, 0.003, M(0xfff3d6), 4);
      patas.push([h, i + s]);
    }
    g.add(q);
    anillos.push([q, i * paso, k]);
  }
  // Remate de la cola.
  const punta = anillos[anillos.length - 1][0];
  for (const s of [-0.6, 0, 0.6]) barra(punta, [0, 0, 0], [-0.2, Math.sin(s) * 0.13 + 0.03, s * 0.1], 0.026, 0.003, cresta, 4);
  const mover = (t, donde) => {
    const [p, d] = donde(0);
    apuntar(cabeza, p, d);
    cabeza.position.y += Math.sin(t * 5) * o.onda * 0.35;
    cabeza.rotation.x = Math.sin(t * 3) * 0.12;
    for (const [q, atras, k] of anillos) {
      const [pp, dd] = donde(atras + 0.06), f = t * 5 - atras * 4.6, amp = o.onda * Math.min(1, 0.35 + k * 1.6);
      apuntar(q, pp, dd);
      q.position.y += Math.sin(f) * amp;
      q.position.x += -dd.z * Math.cos(f * 0.8) * amp * 0.55;
      q.position.z += dd.x * Math.cos(f * 0.8) * amp * 0.55;
    }
    for (const [h, f] of patas) h.rotation.z = Math.sin(t * 7 + f) * 0.35;
  };
  return { grupo: g, largo: o.largo, mover };
}
function aguila() {
  const g = new THREE.Group(), cuerpo = en(g, 0, 0), d = oro(), osc = mat(0xb07a22, { metalness: 0.5, roughness: 0.4 }), blanco = M(0xfff4d8);
  const c = bola(cuerpo, 0.12, d, 0, 0, 0, 0.8); c.scale.x = 2;
  bola(cuerpo, 0.08, blanco, 0.24, 0.06, 0); const pico = cono(cuerpo, 0.034, 0.11, 6, luz(0xffb52a, 0.3), 0.33, 0.0, 0); pico.rotation.z = -Math.PI / 2 - 0.35;
  for (const s of LADOS) { bola(cuerpo, 0.014, M(0x1b130a), 0.292, 0.085, s * 0.05); barra(cuerpo, [0.02, -0.06, s * 0.05], [-0.09, -0.15, s * 0.05], 0.022, 0.012, osc, 5); }
  for (const s of [-0.5, -0.25, 0, 0.25, 0.5]) { const f = barra(cuerpo, [-0.18, 0, s * 0.1], [-0.42, 0.01, s * 0.34], 0.03, 0.045, s ? d : osc, 4); f.scale.z = 0.4; }
  // Alas de dos partes, con plumas largas.
  const alas = LADOS.map(s => {
    const a = en(cuerpo, 0.04, s * 0.07, 0, 1, 0.04), b = en(a, -0.01, s * 0.34, 0, 1, 0);
    barra(a, [0, 0, 0], [0.03, 0, s * 0.34], 0.04, 0.032, d, 6); barra(b, [0.04, 0, 0], [-0.03, 0, s * 0.36], 0.032, 0.014, d, 6);
    const pluma = (h, z, largo, m) => { const f = poner(h, new THREE.BoxGeometry(largo, 0.012, 0.075), m, -largo / 2 + 0.03, -0.004, s * z); f.rotation.y = s * 0.12; };
    for (let i = 0; i < 5; i++) pluma(a, 0.03 + i * 0.07, 0.24 + i * 0.012, i % 2 ? osc : d);
    for (let i = 0; i < 6; i++) pluma(b, 0.02 + i * 0.066, 0.3 - i * 0.026, i % 2 ? osc : d);
    return [a, b, s];
  });
  // El estandarte rojo de la legión colgando de las garras.
  const pano = en(cuerpo, -0.09, 0, 0, 1, -0.15); cil(pano, 0.011, 0.011, 0.34, 6, d, 0, -0.17, 0).rotation.x = Math.PI / 2;
  const tela = poner(pano, new THREE.BoxGeometry(0.012, 0.2, 0.26), M(0xb3261a), 0, -0.1, 0); poner(tela, new THREE.BoxGeometry(0.016, 0.04, 0.2), d, 0, 0.02, 0);
  return { grupo: g, largo: 0.4, mover: (t, donde) => {
    const [p, dir] = donde(0), a = Math.sin(t * 7);
    apuntar(g, p, dir);
    g.position.y += a * -0.03;
    for (const [x, y, s] of alas) { x.rotation.x = -s * (0.12 + a * 0.5); y.rotation.x = -s * (0.05 + Math.sin(t * 7 - 0.9) * 0.45); }
    tela.rotation.z = -0.35 + Math.sin(t * 6) * 0.15;
  } };
}

// ---------- El recorrido

// Llega volando, corre cada vez más rápido y, si trae el logro, viene hasta la pantalla y lo deja ahí.
const LLEGA = 0.6, VUELA = 1.45, QUEDA = 1.1;
const corre = n => 0.95 + n * 0.14;
// Cuánto tarda en milisegundos, sin contar la espera, hasta dejar el logro: en ese momento sale la carta.
export const duraRuta = (n, entrega) => (CALMO.matches ? 1800 : (LLEGA + corre(n) + (entrega ? VUELA : QUEDA)) * 1000);

// Sin mezcla aditiva: sobre el mar y el pasto los colores se lavan hasta quedar blancos.
export const LUZ = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
export const UV = 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
// El camino encendido: fuego que corre en el sentido de la marcha. uF es el fogonazo al pasar.
const FUEGO = `varying vec2 vU; uniform float uT, uK, uF, uI; uniform vec3 uA, uB;
  float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main(){ float s = abs(vU.y - 0.5) * 2.0, x = vU.x + uI, f = n(vec2(x * 7.0 - uT * 6.0, vU.y * 5.0)) * 0.6 + n(vec2(x * 15.0 - uT * 11.0, vU.y * 9.0)) * 0.4;
    float cuerpo = smoothstep(0.98, 0.35, s + (0.5 - f) * 0.9), centro = smoothstep(0.42, 0.05, s), onda = pow(fract(x * 0.5 - uT * 1.5), 5.0);
    vec3 c = mix(uB, uA, f) * cuerpo * (1.0 + onda * 1.1) + vec3(1.0, 0.92, 0.7) * centro * (0.6 + onda * 0.7 + uF);
    gl_FragColor = vec4(c + uA * uF * cuerpo * 1.4, uK * min(1.0, cuerpo * 0.95 + centro * 0.5)); }`;
// Columna de luz que salta del suelo.
export const COLUMNA = 'varying vec2 vU; uniform float uK; uniform vec3 uA; void main(){ float y = vU.y; gl_FragColor = vec4(mix(vec3(1.0, 0.96, 0.85), uA, smoothstep(0.0, 0.4, y)), pow(1.0 - y, 1.8) * uK); }';

const laminas = new Map();
export function lamina(que, civ, r) {
  const id = `${que}-${civ}`;
  if (!laminas.has(id)) { const t = new THREE.TextureLoader().load(`/bonos/${id}.jpeg`, x => r.initTexture(x)); t.colorSpace = THREE.SRGBColorSpace; laminas.set(id, t); }
  return laminas.get(id);
}
// La carta de la pantalla usa la misma lámina: se decodifica antes para que no trabe al aparecer.
const listas = {};
export const alistar = (que, civ) => { const id = `${que}-${civ}`; if (!listas[id]) { listas[id] = new Image(); listas[id].src = `/bonos/${id}.jpeg`; listas[id].decode().catch(() => {}); } };
export const tramo = (x, a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// camino: { aristas, vertices } en orden (caminoMasLargo de las reglas). entrega: la criatura termina frente a la cámara y deja el logro.
// alPaso(i) avisa cada camino que se enciende; alVolar, cuando deja el suelo.
export function recorrerRuta(mundo, e, { civ, color, camino, espera = 0, entrega = false, alEmpezar = () => {}, alPaso = () => {}, alVolar = () => {} }) {
  const C = CORREDORES[civ], n = camino.aristas.length, g = new THREE.Group(), nace = performance.now() + espera, quieto = CALMO.matches, cam = mundo.cam;
  const mios = [];
  if (entrega) alistar('ruta', civ);
  mundo.escena.add(g);
  g.visible = false;
  const propio = m => { mios.push(m); return m; };
  const vivo = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.25), tintas = C.chispa.map(c => new THREE.Color(c));

  // Cada camino: el fuego, su resplandor, una columna de luz y una onda que se abre.
  const fuegoGeo = new THREE.PlaneGeometry(1.08, 0.52).rotateX(-Math.PI / 2), haloGeo = new THREE.PlaneGeometry(1.5, 0.95).rotateX(-Math.PI / 2);
  const colGeo = new THREE.CylinderGeometry(0.26, 0.15, 1, 14, 1, true).translate(0, 0.5, 0), aroGeo = new THREE.RingGeometry(0.8, 1, 36).rotateX(-Math.PI / 2);
  const tramos = camino.aristas.map((id, i) => {
    const p = e.vertices[camino.vertices[i]], q = e.vertices[camino.vertices[i + 1]], o = new THREE.Group(), tinta = tintas[i % tintas.length];
    o.position.set((p.x + q.x) / 2, SUELO, (p.z + q.z) / 2);
    const giro = -Math.atan2(q.z - p.z, q.x - p.x);
    const fuego = new THREE.Mesh(fuegoGeo, propio(new THREE.ShaderMaterial({ ...LUZ, uniforms: { uT: { value: 0 }, uK: { value: 0 }, uF: { value: 0 }, uI: { value: i }, uA: { value: tintas[0] }, uB: { value: vivo } }, vertexShader: UV, fragmentShader: FUEGO })));
    fuego.position.y = 0.12; fuego.rotation.y = giro;
    const halo = new THREE.Mesh(haloGeo, propio(new THREE.MeshBasicMaterial({ ...LUZ, color: vivo, map: mundo.texturaAura(), opacity: 0 })));
    halo.position.y = 0.08; halo.rotation.y = giro;
    const columna = new THREE.Mesh(colGeo, propio(new THREE.ShaderMaterial({ ...LUZ, uniforms: { uK: { value: 0 }, uA: { value: tinta } }, vertexShader: UV, fragmentShader: COLUMNA })));
    const aro = new THREE.Mesh(aroGeo, propio(new THREE.MeshBasicMaterial({ ...LUZ, color: tinta, opacity: 0 })));
    columna.position.y = 0.05; aro.position.y = 0.14;
    o.add(fuego, halo, columna, aro);
    g.add(o);
    return { fuego, halo, columna, aro, lugar: o.position, desde: Infinity };
  });

  // Por dónde pasa: las esquinas y el medio de cada camino. Quien va por el suelo salta los edificios.
  const alto = C.vuela || 0, pts = [];
  camino.vertices.forEach((id, i) => {
    const v = e.vertices[id], salta = v.edificio ? (v.edificio.nivel === 2 ? 0.95 : 0.7) : 0.05;
    pts.push(V(v.x, SUELO + Math.max(alto, salta), v.z));
    if (i < n) { const w = e.vertices[camino.vertices[i + 1]]; pts.push(V((v.x + w.x) / 2, SUELO + Math.max(alto, 0.05), (v.z + w.z) / 2)); }
  });
  const curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const p0 = curva.getPoint(0), d0 = curva.getTangent(0), p1 = curva.getPoint(1), d1 = curva.getTangent(1), subir = C.vuela ? 0.9 : 0.12;

  // El vuelo final se calcula en cada cuadro desde la cámara, por si mueven la vista: ida termina frente a la pantalla y salida pasa por encima.
  const der = V(), arr = V(), ade = V();
  const ida = new THREE.CubicBezierCurve3(V(), V(), V(), V()), salida = new THREE.QuadraticBezierCurve3(V(), V(), V());
  ida.arcLengthDivisions = 36; salida.arcLengthDivisions = 12;
  const LEJOS = 2.5, CERCA = 2;
  let largoIda = 1, largoSalida = 1;
  const alto2 = d => 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const apuntarCamara = () => {
    cam.matrixWorld.extractBasis(der, arr, ade); ade.negate();
    const desde = (a, r, u) => cam.position.clone().addScaledVector(ade, a).addScaledVector(der, r).addScaledVector(arr, u);
    ida.v0.copy(p1); ida.v1.copy(p1).addScaledVector(d1, 1.3).add(V(0, 0.7, 0));
    ida.v3.copy(desde(LEJOS, 0, -alto2(LEJOS) * 0.06)); ida.v2.copy(desde(LEJOS + 2.6, -0.6, -0.2));
    salida.v0.copy(ida.v3); salida.v1.copy(desde(LEJOS * 0.5, 0.05, alto2(LEJOS) * 0.1)); salida.v2.copy(desde(-1.2, 0.5, 1.7));
    for (const c of [ida, salida]) c.updateArcLengths();
    largoIda = ida.getLength(); largoSalida = salida.getLength();
  };
  // u va de 0 a n por los caminos; después es la distancia recorrida en el vuelo.
  const punto = u => {
    if (u < 0) return p0.clone().addScaledVector(d0, u).add(V(0, u * u * 0.35 * subir - u * 0.25 * subir, 0));
    if (u <= n) return curva.getPoint(u / n);
    const x = u - n;
    if (!entrega) return p1.clone().addScaledVector(d1, x).add(V(0, x * x * 0.35 * subir + x * 0.25 * subir, 0));
    return x <= largoIda ? ida.getPointAt(x / largoIda) : salida.getPointAt(Math.min(1, (x - largoIda) / largoSalida));
  };
  const lugar = u => { const p = punto(u), d = punto(u + 0.04).sub(p); if (d.lengthSq() < 1e-9) d.copy(punto(u).sub(punto(u - 0.04))); return [p, d.normalize()]; };

  const bicho = quieto ? null : C.crear(color);
  if (bicho) { bicho.grupo.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); g.add(bicho.grupo); }

  // La lámina del logro que trae: se forma con la luz de los caminos y mira siempre a la pantalla.
  let carta = null, luces = null;
  if (entrega && !quieto) {
    carta = new THREE.Group();
    const placa = (w, h, o, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), propio(new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, ...o }))); m.position.z = z; carta.add(m); return m; };
    placa(1.7, 1.4, { ...LUZ, map: mundo.texturaAura(), color: 0xffd86a, opacity: 0.75 }, -0.03);
    placa(1.06, 0.8, { color: 0xf0c659 }, -0.01); placa(1.025, 0.765, { color: 0x1c1208 }, -0.005); placa(1, 0.7266, { map: lamina('ruta', civ, mundo.r) }, 0);
    carta.visible = false; g.add(carta);
    luces = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.05), propio(new THREE.MeshBasicMaterial({ ...LUZ, fog: false })), n * 5);
    luces.frustumCulled = false; for (let i = 0; i < n * 5; i++) luces.setColorAt(i, tintas[i % tintas.length]);
    luces.visible = false; g.add(luces);
  }

  // Estela.
  const CANT = 420, hojas = C.forma === 'hoja', estela = quieto ? null : new THREE.InstancedMesh(hojas ? new THREE.CircleGeometry(0.045, 5) : new THREE.OctahedronGeometry(0.032), propio(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })), CANT);
  const motas = Array.from({ length: CANT }, () => ({ vida: 0 })), tmp = new THREE.Object3D(), tinta = new THREE.Color();
  if (estela) { estela.frustumCulled = false; for (let i = 0; i < CANT; i++) estela.setColorAt(i, tinta.set(C.chispa[i % C.chispa.length])); g.add(estela); }
  let turno = 0;
  const soltar = (p, fuerza, sube = 0.8) => {
    const m = motas[turno++ % CANT];
    m.vida = m.total = 0.6 + Math.random() * 0.8;
    m.p = p.clone().add(V((Math.random() - 0.5) * 0.22, (Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.22));
    m.v = V((Math.random() - 0.5) * fuerza, Math.random() * fuerza * sube, (Math.random() - 0.5) * fuerza);
    m.g = Math.random() * 6;
  };

  // Los materiales se compilan mientras espera, para que no se trabe al salir.
  mundo.r.compileAsync(g, cam, mundo.escena).catch(() => {});

  let arranco = false, volo = false, resto = 0, hecho = false, temblor = 0;
  const CORRE = corre(n), fin = duraRuta(n, entrega) / 1000, SALE = 0.38;
  const quitar = () => {
    if (hecho) return;
    hecho = true;
    cam.clearViewOffset();
    mundo.escena.remove(g);
    g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
    for (const m of mios) m.dispose();
    if (mundo.ruta === yo) mundo.ruta = null;
  };
  const cuadro = dt => {
    const t = (performance.now() - nace) / 1000;
    if (t < 0) return;
    if (!arranco) { arranco = true; g.visible = true; alEmpezar(); }
    if (t > fin + 1.5) return quitar();
    if (entrega) apuntarCamara();
    const tr = (t - LLEGA) / CORRE, tv = (t - LLEGA - CORRE) / VUELA, sale = 1 - tramo(t, fin + 0.7, fin + 1.5);
    // Entra en picada, acelera sobre los caminos, frena al llegar a la pantalla y se va por encima.
    let u;
    if (quieto) u = n + 1;
    else if (tr < 0) u = -2.4 * (1 - t / LLEGA) ** 1.4;
    else if (tr < 1) u = n * tr ** 1.3;
    else if (!entrega) u = n + (t - LLEGA - CORRE) * 5;
    else if (tv < 0.7) u = n + largoIda * (1 - (1 - tv / 0.7) ** 1.7);
    else u = n + largoIda + largoSalida * Math.min(1, (tv - 0.7) / SALE) ** 1.9;

    tramos.forEach((x, i) => {
      if (x.desde === Infinity && u >= i + 0.4) {
        x.desde = t; temblor = Math.max(temblor, 2.5 + 2 * i / n);
        if (!quieto || i === 0) alPaso(i, n);
        if (!quieto) for (let j = 0; j < 16; j++) soltar(x.lugar, 2.1, 1.5);
      }
      if (x.desde === Infinity) return;
      const v = t - x.desde, golpe = quieto ? 0 : Math.max(0, 1 - v / 0.45);
      const w = x.fuego.material.uniforms; w.uT.value = t; w.uK.value = Math.min(1, v / 0.12) * sale; w.uF.value = golpe * golpe;
      x.halo.material.opacity = (0.4 + golpe * 0.6) * sale; x.halo.scale.setScalar(1 + golpe * 0.7);
      const c = quieto ? 1 : Math.min(1, v / 0.65);
      x.columna.visible = x.aro.visible = c < 1;
      x.columna.scale.set(1 - c * 0.6, 0.3 + 2.1 * Math.sin(Math.min(1, c * 1.6) * Math.PI / 2), 1 - c * 0.6); x.columna.material.uniforms.uK.value = (1 - c) * 0.85;
      x.aro.scale.setScalar(0.15 + 0.95 * (1 - (1 - c) ** 3)); x.aro.material.opacity = (1 - c) * 0.9;
    });
    if (!bicho) return;
    if (tr >= 1 && !volo) { volo = true; temblor = 6; alVolar(); for (let j = 0; j < 50; j++) soltar(p1, 3, 1.4); }
    if (entrega && t >= fin && t - dt < fin) temblor = 9;
    // El temblor va en el encuadre y no en la cámara, así no molesta a quien la esté moviendo.
    temblor *= Math.exp(-dt * 8);
    if (temblor > 0.2) cam.setViewOffset(1000 * cam.aspect, 1000, (Math.random() - 0.5) * temblor * 2 * vibra(), (Math.random() - 0.5) * temblor * 2 * vibra(), 1000 * cam.aspect, 1000);
    else if (cam.view && cam.view.enabled) cam.clearViewOffset();

    const seVa = entrega ? (tv > 0.7 + SALE ? 0 : 1) : 1 - tramo(t, fin - 0.6, fin + 0.2), talla = Math.max(0.001, Math.min(1, t / 0.35) * seVa);
    bicho.mover(t * 1.7, atras => lugar(u - atras));
    bicho.grupo.visible = seVa > 0;
    if (bicho.largo > 1) bicho.grupo.children.forEach(o => o.scale.setScalar(talla)); else bicho.grupo.scale.setScalar(talla);
    const [pb] = lugar(u);
    resto += dt * (seVa > 0.3 && t < fin ? 190 : 0);
    while (resto > 1) { resto--; soltar(lugar(u - 0.15 - Math.random() * (bicho.largo + 0.5))[0], (hojas ? 0.7 : 0.5) * (tv > 0.4 ? 0.6 : 1.3)); }

    if (carta) {
      carta.visible = tv > 0 && t < fin + 0.14;
      luces.visible = tv > 0 && tv < 0.7;
      if (carta.visible) {
        // Cuelga detrás y debajo de quien la trae; al soltarla ocupa el mismo lugar que la carta de la pantalla.
        const k = tramo(tv, 0.6, 1), nace2 = Math.min(1, tv / 0.22), v = alto2(CERCA), cuelga = tramo(tv, 0.12, 0.5);
        const final = v * Math.min(600, innerWidth * 0.92, innerHeight * 0.88) / innerHeight / 1.06;
        const llevada = lugar(Math.min(u, n + largoIda))[0].addScaledVector(ade, cuelga * 0.8).addScaledVector(arr, 0.5 - cuelga * 1.05);
        carta.position.lerpVectors(llevada, cam.position.clone().addScaledVector(ade, CERCA).addScaledVector(arr, v * 33 / innerHeight), k);
        carta.quaternion.copy(cam.quaternion); carta.rotateY(Math.sin(t * 7) * 0.35 * (1 - k)); carta.rotateZ(Math.sin(t * 5) * 0.1 * (1 - k));
        carta.scale.setScalar(Math.max(0.001, (0.95 + (final - 0.95) * k) * nace2 * (1 + 0.35 * Math.sin(nace2 * Math.PI))));
      }
      if (luces.visible) {
        for (let i = 0; i < n * 5; i++) {
          const a = tramos[i % n].lugar, w = tramo(tv, (i % 5) * 0.05, 0.4 + (i % 5) * 0.06), arco = Math.sin(w * Math.PI);
          tmp.position.lerpVectors(a, carta.position, w); tmp.position.y += arco * (0.7 + (i % 3) * 0.3); tmp.position.x += Math.sin(i * 2.4 + w * 5) * arco * 0.4;
          tmp.rotation.set(t * 6 + i, t * 5, 0); tmp.scale.setScalar(w >= 1 ? 0.0001 : 0.5 + arco * 1.3); tmp.updateMatrix(); luces.setMatrixAt(i, tmp.matrix);
        }
        luces.instanceMatrix.needsUpdate = true;
      }
    }
    motas.forEach((m, i) => {
      if (m.vida > 0) {
        m.vida -= dt;
        m.v.y -= dt * (hojas ? 0.6 : 2);
        m.p.addScaledVector(m.v, dt);
        tmp.position.copy(m.p); tmp.rotation.set(m.g + m.vida * 5, m.g * 2 + m.vida * 3, 0); tmp.scale.setScalar(Math.max(0.001, m.vida / m.total) * 1.4);
      } else tmp.scale.setScalar(0.0001);
      tmp.updateMatrix();
      estela.setMatrixAt(i, tmp.matrix);
    });
    estela.instanceMatrix.needsUpdate = true;
  };
  const yo = { cuadro, quitar };
  return yo;
}
