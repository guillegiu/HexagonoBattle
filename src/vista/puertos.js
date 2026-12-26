// Puertos épicos: lo que levanta cada imperio sobre el muelle cuando construye en un puerto, y el detalle de su cartel.
// El agua está en y = 0, el muelle en y = 0.14 y +x apunta mar adentro. El barco amarra del lado de +z, que queda libre.
// Lo que se mueve va en userData.animar(t, dt).

import * as THREE from 'three';
import { M, poner, caja, cil, cono } from './modelos.js';
import { aligerar } from './construcciones.js';

const PI = Math.PI, TAU = PI * 2, PISO = 0.14;
const lim = v => Math.max(0, Math.min(1, v));

// Hasta dónde llega el muelle mar adentro, con pueblo y con ciudad.
export const LARGO = { 1: 1.06, 2: 1.2 };

export const PUERTOS_EPICOS = {
  egipto: { nombre: 'La calzada del sol', piso: 0xd9c08a, nota: { 1: 'Calzada larga de piedra dorada, con lámparas, un toldo de cañas y un faro bajo en la punta que barre el mar con su luz.', 2: 'La calzada se alarga, llegan los obeliscos y las esfinges, y el faro crece un poco.' }, nace: 'Un escarabajo sagrado empuja el sol por encima del mar: la arena se levanta a su paso, cae a los costados y descubre la calzada. En la punta, el sol enciende el faro.' },
  roma: { nombre: 'La vía marítima', piso: 0xcfc8ba, nota: { 1: 'Una calzada sobre arcos que se mete en el mar, con estandartes, un brasero y una columna con la Victoria.', 2: 'Un arco más, más estandartes y una cabecera ancha con dos fuegos.' }, nace: 'Una columna de legionarios sale del poblado y arma el puerto a su paso: suben los pilares, las losas caen delante de ellos y al llegar festejan.' },
  muertos: { nombre: 'El espinazo del leviatán', piso: 0x55535f, nota: { 1: 'El esqueleto de una bestia marina: las costillas abrazan las losas y la calavera mira al mar con los ojos encendidos.', 2: 'La bestia es más grande, con cuernos, más costillas y más fuego verde.' }, nace: 'El mar se abre en verde y manos gigantes de esqueleto levantan a la bestia desde el fondo. Al final se le encienden los ojos.' },
  china: { nombre: 'El paseo de los faroles', piso: 0xa9693c, nota: { 1: 'Un paseo de madera laqueada sobre pilotes rojos, con faroles de papel y una glorieta baja en la punta.', 2: 'El paseo se alarga, suma un portal a la entrada y la glorieta gana un segundo techo.' }, nace: 'Un dragón rojo entra y sale del agua como una costura y el paseo aparece a su paso. En la punta se enrosca, sube al cielo y deja faroles y fuegos artificiales.' },
  maya: { nombre: 'Las serpientes emplumadas', piso: 0xb9af96, nota: { 1: 'Dos serpientes de piedra bajan al mar con la calzada entre ellas. En la punta, el disco del calendario y dos fuegos.', 2: 'Más larga, con tótems a la entrada, serpientes más grandes y un calendario mayor.' }, nace: 'La rueda del calendario sale rodando sobre el mar: los bloques suben delante de ella y forman la calzada. Al llegar salta, cae acostada y se enciende en turquesa.' },
  india: { nombre: 'El ghat de los lotos', piso: 0xe6a894, nota: { 1: 'Escalones de mármol rosado, postes con guirnaldas de flores y un loto abierto que guarda la llama. Velitas flotando al costado.', 2: 'Más largo, con dos templetes dorados a la entrada, un loto mayor y más velitas.' }, nace: 'Un elefante sale del poblado y los lotos se abren en el agua a su paso. En la punta florece un loto gigante entre polvos de colores.' },
  orcos: { nombre: 'El muelle de los colmillos', piso: 0x6a4528, nota: { 1: 'Troncos atados a la fuerza, colmillos hacia afuera, antorchas y una ballesta gigante que vigila el mar.', 2: 'Más largo, con tambores de guerra, más antorchas y una ballesta mayor.' }, nace: 'Un martillo gigante cae del cielo golpe a golpe: cada uno clava los pilotes, hace saltar los troncos y suma un tramo. Los orcos lo siguen y festejan.' },
  elfos: { nombre: 'La raíz de plata', piso: 0xd9d3c0, nota: { 1: 'Raíces claras trenzadas que sostienen el paso, arcos de hojas con faroles de luna y un árbol joven en la punta.', 2: 'Un arco más, el árbol crece y se llena de flores de luz y luciérnagas.' }, nace: 'Un hada vuela mar adentro y las raíces la siguen, trenzándose, hasta formar el paso. En la punta planta una semilla de luz y crece el árbol.' },
};

const ORO = () => M(0xf2c84b, { metalness: 0.6, roughness: 0.32, emissive: 0x4a3000, emissiveIntensity: 0.5 });
const luz = (color, emite, fuerza = 1.6) => M(color, { emissive: emite, emissiveIntensity: fuerza, roughness: 0.5 });
const bola = (g, r, mat, x, y, z, d = 8) => poner(g, new THREE.SphereGeometry(r, d, Math.max(5, d - 2)), mat, x, y, z);
const en = (g, x, y, z, s = 1, giro = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = giro; g.add(o); return o; };

let texHalo = null;
function halo(g, color, x, y, z, tam, opacity = 0.7) {
  if (!texHalo) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const q = c.getContext('2d'), d = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, '#fff'); d.addColorStop(0.35, 'rgba(255,255,255,.45)'); d.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = d; q.fillRect(0, 0, 64, 64);
    texHalo = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.position.set(x, y, z); s.scale.setScalar(tam);
  g.add(s);
  return s;
}

// Llama de tres lenguas que se estiran y se tuercen, con su resplandor.
function llama(k, g, x, y, z, s, [fuera, medio, dentro], brilla = 1) {
  const f = en(g, x, y, z, s), n = k.vivos.length * 1.7;
  const lenguas = [[0.05, 0.17, fuera, 0, 0], [0.036, 0.14, medio, 0.014, 0.012], [0.022, 0.1, dentro, 0.004, 0.026]].map(([r, h, c, a, b]) => {
    const m = poner(f, new THREE.ConeGeometry(r, h, 7).translate(0, h / 2, 0), luz(c, c, 1.3), a, 0, b);
    m.castShadow = false;
    return m;
  });
  const h = halo(f, medio, 0, 0.08, 0, 0.55, 0.6 * brilla);
  k.vivos.push(t => {
    lenguas.forEach((m, i) => { m.scale.set(1 + Math.sin(t * 9 + n + i * 2) * 0.1, 1 + Math.sin(t * 11 + n + i * 1.3) * 0.2, 1); m.rotation.z = Math.sin(t * 6 + n + i) * 0.13; m.rotation.x = Math.cos(t * 5 + n + i * 2) * 0.1; });
    h.scale.setScalar(0.52 + Math.sin(t * 8 + n) * 0.05);
  });
}

// Paño colgado que flamea. Va en su propio grupo para moverse entero.
function pano(k, g, w, h, mat, x, y, z, giro = 0) {
  const p = en(g, x, y, z, 1, giro), n = k.vivos.length;
  caja(p, w, h, 0.007, mat, 0, -h, 0);
  k.vivos.push(t => { p.rotation.x = Math.sin(t * 2.1 + n) * 0.12; p.rotation.z = Math.sin(t * 1.6 + n * 2) * 0.04; });
  return p;
}

const FUEGO = [0xff6a1e, 0xffa52e, 0xffe27a], VERDE = [0x1fbf74, 0x4dffa6, 0xd2ffe6];

const OBRAS = {
  // Calzada de piedra dorada con lámparas, toldo de cañas y un faro bajo en la punta.
  egipto(k, g, nivel) {
    const arena = M(0xe2ca92), clara = M(0xf3e6c0), sombra = M(0xc6a868), lapis = M(0x2a5fa8), oro = ORO(), negro = M(0x24222a), grande = nivel === 2, fin = LARGO[nivel];
    caja(g, fin - 0.1, 0.17, 0.17, arena, (fin - 0.14) / 2, -0.05, 0);
    caja(g, fin - 0.09, 0.012, 0.176, k.col, (fin - 0.14) / 2, 0.092, 0);
    // Losas grandes, con junta y tono distinto cada una.
    const n = grande ? 9 : 8, paso = (fin - 0.14) / n;
    for (let i = 0; i < n; i++) caja(g, paso - 0.008, 0.022, 0.19, i % 3 === 1 ? sombra : i % 2 ? arena : clara, (i + 0.5) * paso, 0.118, 0);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) caja(g, 0.05, 0.13, 0.03, sombra, 0.16 + i * (fin - 0.4) / 3.4, -0.05, s * 0.095);
    // Cabecera redonda con el faro.
    const T = en(g, fin - 0.1, 0, 0), rp = grande ? 0.185 : 0.155;
    cil(T, rp, rp + 0.025, 0.18, 14, arena, 0, -0.05, 0); cil(T, rp + 0.004, rp + 0.006, 0.014, 14, k.col, 0, 0.09, 0); cil(T, rp + 0.01, rp + 0.01, 0.018, 14, clara, 0, 0.124, 0);
    const F = en(T, 0, 0.142, 0, grande ? 1.25 : 1);
    cil(F, 0.05, 0.078, 0.1, 4, clara, 0, 0, 0).rotation.y = PI / 4;
    caja(F, 0.082, 0.012, 0.082, oro, 0, 0.1, 0);
    cil(F, 0.031, 0.036, 0.05, 8, arena, 0, 0.112, 0); cil(F, 0.0365, 0.037, 0.012, 8, lapis, 0, 0.13, 0);
    cil(F, 0.05, 0.026, 0.024, 10, oro, 0, 0.162, 0);
    llama(k, F, 0, 0.18, 0, 0.72, FUEGO, 1.1);
    const haz = en(F, 0, 0.225, 0);
    haz.userData.final = true;
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
    for (const s of [0, PI]) {
      const geo = new THREE.CylinderGeometry(0.1, 0.012, 1, 12, 6, true).translate(0, 0.5, 0).rotateZ(-PI / 2 - 0.08).rotateY(s), p = geo.attributes.position, col = new Float32Array(p.count * 4);
      for (let i = 0; i < p.count; i++) { const f = Math.pow(1 - lim(Math.hypot(p.getX(i), p.getZ(i))), 1.6); col.set([1, 0.8 + f * 0.1, 0.42 + f * 0.2, f], i * 4); }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
      const m = poner(haz, geo, mat); m.castShadow = m.receiveShadow = false;
    }
    k.vivos.push(t => { haz.rotation.y = t * 0.7; });
    // Lámparas a los costados: papiros de piedra en el pueblo, obeliscos en la ciudad.
    for (const x of grande ? [0.2, 0.52, 0.84] : [0.28, 0.72]) for (const z of [-0.084, 0.084]) {
      const o = en(g, x, PISO, z);
      if (grande) { caja(o, 0.034, 0.012, 0.034, sombra); cil(o, 0.008, 0.015, 0.13, 4, clara, 0, 0.012, 0).rotation.y = PI / 4; cono(o, 0.012, 0.028, 4, oro, 0, 0.142, 0, PI / 4); }
      else { cil(o, 0.006, 0.009, 0.075, 6, clara); cil(o, 0.019, 0.007, 0.022, 7, lapis, 0, 0.075, 0); bola(o, 0.012, luz(0xffc85a, 0xff9a1e, 1.3), 0, 0.103, 0, 6); }
    }
    // Toldo de cañas con ánforas debajo.
    const C = en(g, grande ? 0.68 : 0.5, PISO, 0);
    for (const x of [-0.07, 0.07]) for (const z of [-0.066, 0.066]) cil(C, 0.005, 0.006, 0.11, 5, M(0x8a6238), x, 0, z);
    for (let i = 0; i < 4; i++) caja(C, 0.042, 0.008, 0.165, i % 2 ? clara : k.tela, -0.063 + i * 0.042, 0.11, 0).rotation.x = 0.1;
    for (const [x, z, c] of [[-0.045, -0.045, 0xc0703a], [-0.01, -0.052, 0xd08a4a], [0.035, -0.042, 0xb0602e]]) { const a = en(C, x, 0, z); bola(a, 0.016, M(c), 0, 0.02, 0, 7); cil(a, 0.008, 0.006, 0.014, 6, M(c), 0, 0.032, 0); }
    // Guardianes negros mirando al mar, uno a cada lado del faro.
    for (const s of [-1, 1]) {
      const c = en(T, 0.03, 0.142, s * (rp - 0.032), 0.9);
      caja(c, 0.07, 0.014, 0.04, sombra); cono(c, 0.022, 0.07, 6, negro, -0.006, 0.014, 0); caja(c, 0.046, 0.015, 0.027, negro, 0.008, 0.014, 0); bola(c, 0.016, negro, 0.004, 0.088, 0);
      cil(c, 0.0155, 0.019, 0.009, 8, oro, -0.002, 0.066, 0); for (const e of [-1, 1]) cono(c, 0.006, 0.028, 4, negro, -0.002, 0.098, e * 0.009);
    }
    if (grande) for (const s of [-1, 1]) {
      // Esfinges chicas a la entrada.
      const e = en(g, 0.07, PISO, s * 0.125, 0.85); caja(e, 0.15, 0.17, 0.075, arena, 0, -0.19, 0);
      caja(e, 0.09, 0.036, 0.044, clara, -0.015, 0, 0); for (const z of [-1, 1]) caja(e, 0.06, 0.014, 0.014, clara, 0.045, 0, z * 0.015);
      cil(e, 0.016, 0.03, 0.045, 6, lapis, 0.02, 0.034, 0); bola(e, 0.015, clara, 0.031, 0.06, 0, 7); cil(e, 0.018, 0.028, 0.008, 6, oro, 0.02, 0.05, 0);
    }
  },

  // Calzada sobre arcos, como un acueducto que se mete en el mar, con estandartes y una columna de naves.
  roma(k, g, nivel) {
    const marmol = M(0xf4f0e6), piedra = M(0xcfc8ba), rojo = M(0xb8322a), oro = ORO(), grande = nivel === 2, fin = LARGO[nivel];
    const arcos = grande ? 6 : 5, ini = -0.02, paso = (fin - ini) / arcos, r = paso * 0.31;
    const f = new THREE.Shape().moveTo(ini, -0.05);
    for (let i = 0; i < arcos; i++) { const c = ini + (i + 0.5) * paso; f.lineTo(c - r, -0.05).lineTo(c - r, 0.015).absarc(c, 0.015, r * 0.9, PI, 0, true).lineTo(c + r, -0.05); }
    f.lineTo(fin, -0.05).lineTo(fin, 0.118).lineTo(ini, 0.118).closePath();
    poner(g, new THREE.ExtrudeGeometry(f, { depth: 0.16, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -0.08), piedra);
    for (let i = 0; i <= arcos; i++) for (const s of [-1, 1]) { const x = Math.min(fin - 0.02, Math.max(0.01, ini + i * paso)); caja(g, 0.036, 0.15, 0.02, marmol, x, -0.05, s * 0.086); caja(g, 0.046, 0.01, 0.026, marmol, x, 0.1, s * 0.086); }
    // Losas de calzada y cordones del color del dueño.
    const n = Math.round(fin / 0.075), tonos = [0xaaa69c, 0x96928a, 0xbdb8ac].map(c => M(c));
    for (let i = 0; i < n; i++) for (const s of [-1, 0, 1]) caja(g, fin / n - 0.006, 0.02, 0.046, tonos[(i * 2 + s + 4) % 3], (i + 0.5) * fin / n + (s ? 0 : 0.012), 0.118, s * 0.05);
    for (const s of [-1, 1]) caja(g, fin - ini, 0.028, 0.02, k.col, (fin + ini) / 2, 0.118, s * 0.086);
    // Estandartes de a pares.
    for (const x of grande ? [0.22, 0.6, 0.98] : [0.26, 0.76]) for (const z of [-0.086, 0.086]) {
      cil(g, 0.005, 0.006, 0.2, 5, M(0x6a4a2e), x, PISO, z); cil(g, 0.004, 0.004, 0.056, 5, oro, x, PISO + 0.145, z).rotation.x = PI / 2; bola(g, 0.01, oro, x, PISO + 0.207, z, 6);
      const p = pano(k, g, 0.046, 0.08, k.tela, x + 0.002, PISO + 0.17, z, PI / 2); caja(p, 0.026, 0.026, 0.01, oro, 0, -0.054, 0);
    }
    // Cabecera cuadrada con la columna: proas de barcos vencidos y la Victoria arriba.
    const T = en(g, fin, 0, 0), a = grande ? 0.3 : 0.25;
    caja(T, a - 0.03, 0.18, a, piedra, 0, -0.05, 0); caja(T, a - 0.024, 0.014, a + 0.006, k.col, 0, 0.092, 0); caja(T, a - 0.015, 0.016, a + 0.015, marmol, 0, 0.126, 0);
    const columna = (z, s) => {
      const c = en(T, 0, PISO, z, s);
      caja(c, 0.06, 0.022, 0.06, marmol); cil(c, 0.017, 0.021, 0.15, 9, marmol, 0, 0.022, 0); caja(c, 0.046, 0.012, 0.046, oro, 0, 0.172, 0);
      for (const y of [0.07, 0.12]) for (const l of [0, PI]) { const p = en(c, 0, y, 0, 1, l); cono(p, 0.012, 0.04, 4, M(0x7a3a26), 0.03, -0.02, 0).rotation.z = -PI / 2; caja(p, 0.012, 0.01, 0.012, oro, 0.047, -0.004, 0); }
      const v = en(c, 0, 0.184, 0, 0.72);
      cono(v, 0.03, 0.1, 7, oro); bola(v, 0.017, oro, 0, 0.112, 0, 7);
      for (const l of [-1, 1]) for (let i = 0; i < 3; i++) caja(v, 0.008, 0.075 - i * 0.016, 0.018, oro, -0.016 - i * 0.003, 0.06 - i * 0.012, l * (0.026 + i * 0.016)).rotation.x = l * (0.35 + i * 0.25);
      const h = halo(v, 0xffd878, 0, 0.1, 0, 0.3, 0.3); k.vivos.push(t => { h.material.opacity = 0.22 + Math.sin(t * 1.7) * 0.1; });
    };
    const brasero = z => { cil(T, 0.012, 0.018, 0.05, 7, piedra, 0.04, PISO, z); cil(T, 0.03, 0.014, 0.018, 9, oro, 0.04, PISO + 0.05, z); llama(k, T, 0.04, PISO + 0.064, z, 0.5, FUEGO); };
    if (grande) { columna(0, 1.2); brasero(-0.115); brasero(0.115); for (const z of [-0.12, 0.12]) { cil(T, 0.01, 0.012, 0.1, 7, marmol, -0.09, PISO, z); bola(T, 0.014, oro, -0.09, PISO + 0.112, z, 6); } }
    else { columna(-0.055, 1); brasero(0.07); }
    // Mercadería a un costado.
    const C = en(g, grande ? 0.8 : 0.52, PISO, -0.045);
    caja(C, 0.036, 0.03, 0.032, M(0xa87a46), 0, 0, 0); caja(C, 0.028, 0.024, 0.026, M(0xc09458), 0.004, 0.03, 0.002);
    for (const x of [-0.04, -0.062]) { bola(C, 0.013, M(0xc0683a), x, 0.018, 0, 6); cil(C, 0.006, 0.005, 0.014, 5, M(0xc0683a), x, 0.028, 0); }
    if (grande) caja(C, 0.03, 0.026, 0.03, rojo, 0.045, 0, 0);
  },

  // El esqueleto de una bestia marina: su espinazo sostiene las losas y la calavera mira al mar.
  muertos(k, g, nivel) {
    const piedra = M(0x64616f), oscura = M(0x35333f), hueso = M(0xe9e1c8), grande = nivel === 2, fin = LARGO[nivel];
    const n = grande ? 10 : 9, paso = (fin - 0.1) / n;
    caja(g, fin - 0.12, 0.014, 0.14, k.col, (fin - 0.14) / 2, 0.082, 0);
    for (let i = 0; i < n; i++) { const l = caja(g, paso - 0.01, 0.036, 0.165 + (i % 3) * 0.014, i % 2 ? piedra : oscura, (i + 0.5) * paso - 0.02, 0.104, (i % 3 - 1) * 0.006); l.rotation.set((i % 3 - 1) * 0.045, (i % 2 ? 1 : -1) * 0.05, 0); }
    for (let i = 0; i < 4; i++) for (const z of [-0.07, 0.07]) { const x = 0.12 + i * (fin - 0.32) / 3; cil(g, 0.011, 0.015, 0.14, 6, hueso, x, -0.045, z); bola(g, 0.018, hueso, x, 0.082, z * 1.1, 6); }
    // Costillas abiertas arriba: altas en el medio y más bajas hacia las puntas.
    const m = grande ? 7 : 5;
    for (let i = 0; i < m; i++) {
      const u = (i + 0.5) / m, x = 0.16 + u * (fin - 0.42), r = 0.1 + Math.sin(u * PI) * (grande ? 0.045 : 0.03);
      for (const s of [1, -1]) {
        const c = poner(g, new THREE.TorusGeometry(r, 0.0105, 6, 8, PI * 0.36), hueso, x, 0.1, 0); c.rotation.y = s * PI / 2; c.scale.y = 1.25;
        const punta = cono(g, 0.0105, 0.04, 6, hueso, x, 0.1 + Math.sin(PI * 0.36) * r * 1.25 - 0.004, s * Math.cos(PI * 0.36) * r); punta.rotation.x = -s * 0.85;
      }
    }
    // Calavera en la punta.
    const V = en(g, fin, 0.1, 0, grande ? 1.5 : 1.15), ojo = luz(0x7dffb0, 0x2fff94, 1.5), negro = M(0x15141a);
    cil(V, 0.1, 0.12, 0.11, 9, oscura, -0.01, -0.12, 0); 
    // Cráneo de dragón: chato, con hocico largo, cejas marcadas y cuernos hacia atrás.
    bola(V, 0.066, hueso, -0.02, 0.052, 0, 9).scale.set(1.2, 0.78, 0.92);
    const hocico = cil(V, 0.024, 0.047, 0.13, 6, hueso, 0.092, -0.033, 0); hocico.rotation.z = -PI / 2 - 0.12; hocico.scale.z = 1.1;
    const quijada = cil(V, 0.016, 0.036, 0.12, 6, hueso, 0.07, -0.08, 0); quijada.rotation.z = -PI / 2 - 0.3;
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { cono(V, 0.0055, 0.022, 4, hueso, 0.07 + i * 0.022, 0.012 - i * 0.003, s * (0.031 - i * 0.004)).rotation.x = PI; }
    for (const s of [-1, 1]) {
      const cuenca = bola(V, 0.019, negro, 0.028, 0.062, s * 0.038, 8); cuenca.scale.set(1.25, 0.7, 0.8);
      bola(V, 0.0105, ojo, 0.036, 0.063, s * 0.045, 7); halo(V, 0x4dffa6, 0.045, 0.066, s * 0.052, 0.1, 0.75);
      const ceja = caja(V, 0.062, 0.013, 0.02, hueso, 0.022, 0.076, s * 0.034); ceja.rotation.set(0, s * 0.25, -0.28);
      const cuerno = en(V, -0.045, 0.078, s * 0.036); cuerno.rotation.set(s * 0.45, 0, 1.05);
      cil(cuerno, 0.013, 0.018, 0.05, 6, oscura); const punta = en(cuerno, 0, 0.048, 0); punta.rotation.z = -0.45; cono(punta, 0.013, grande ? 0.1 : 0.07, 6, oscura);
      if (grande) { const b = en(V, -0.03, 0.045, s * 0.056); b.rotation.set(s * 1.1, 0, 0.9); cono(b, 0.011, 0.06, 6, oscura); }
      bola(V, 0.006, negro, 0.153, 0.036, s * 0.012, 5);
    }
    for (let i = 0; i < 3; i++) cono(V, 0.009, 0.03, 4, hueso, -0.01 - i * 0.028, 0.096 - i * 0.008, 0).rotation.z = 0.5;
    k.vivos.push(t => { ojo.emissiveIntensity = 1.2 + Math.sin(t * 1.5) * 0.7; });
    // Faroles de fuego verde y pendones rasgados.
    for (const x of grande ? [0.1, 0.62, fin - 0.24] : [0.1, fin - 0.24]) for (const z of [-0.095, 0.095]) { cil(g, 0.007, 0.011, 0.09, 6, hueso, x, 0.09, z); cil(g, 0.022, 0.009, 0.018, 7, oscura, x, 0.18, z); llama(k, g, x, 0.192, z, 0.4, VERDE, 0.8); }
    const pz = -0.1, px = 0.36; cil(g, 0.006, 0.008, 0.24, 5, hueso, px, 0.09, pz); cil(g, 0.004, 0.004, 0.08, 5, hueso, px, 0.27, pz).rotation.x = PI / 2;
    const p = pano(k, g, 0.026, 0.12, k.tela, px + 0.003, 0.31, pz, PI / 2); caja(p, 0.022, 0.085, 0.007, k.tela, 0.024, -0.085, 0); caja(p, 0.022, 0.1, 0.007, k.tela, -0.024, -0.1, 0);
    // Almas que lo recorren y niebla sobre el agua.
    for (let i = 0; i < (grande ? 5 : 3); i++) {
      const a = en(g, 0.5, 0.3, 0), mt = new THREE.MeshBasicMaterial({ color: 0xc8ffe2, transparent: true, opacity: 0.85, depthWrite: false });
      const cuerpo = bola(a, 0.013, mt, 0, 0, 0, 7), cola = poner(a, new THREE.ConeGeometry(0.011, 0.06, 6).rotateX(-PI / 2).translate(0, 0, -0.032), mt);
      cuerpo.castShadow = cola.castShadow = false; a.userData.final = true;
      halo(a, 0x4dffa6, 0, 0, 0, 0.14, 0.7);
      const q = i * 1.9, vel = 0.55 + (i % 2) * 0.2;
      k.vivos.push(t => { const w = t * vel + q; a.position.set(fin / 2 + Math.cos(w) * fin * 0.48, 0.27 + Math.sin(t * 1.3 + q) * 0.05 + (i % 3) * 0.05, Math.sin(w) * 0.19); a.rotation.y = -w; });
    }
    for (let i = 0; i < 5; i++) {
      const h = halo(g, 0x3fae7c, 0, 0.05, 0, 1, 0.3);
      k.vivos.push(t => { h.position.set(0.15 + i * 0.25, 0.04, Math.sin(t * 0.3 + i * 2) * 0.14); h.scale.set(0.46, 0.18, 1); h.material.opacity = 0.22 + Math.sin(t * 0.7 + i) * 0.1; });
    }
  },
  // Paseo de madera laqueada sobre pilotes rojos, con faroles y una glorieta baja en la punta.
  china(k, g, nivel) {
    const rojo = M(0xb8301f), vino = M(0x7a1e16), tabla = M(0xa9693c), clara = M(0xc4834e), jade = M(0x23705c), jade2 = M(0x2f8a70), piedra = M(0xcfc6b4), oro = ORO(), papel = luz(0xff5a34, 0xff3a14, 1.1), grande = nivel === 2, fin = LARGO[nivel], T = fin - 0.1;
    const tabl = Math.round(T / 0.042);
    for (let i = 0; i < tabl; i++) caja(g, T / tabl - 0.004, 0.02, 0.19, i % 3 ? tabla : clara, (i + 0.5) * T / tabl, 0.12, 0);
    for (const s of [-1, 1]) { caja(g, T, 0.03, 0.02, k.col, T / 2, 0.094, s * 0.086); caja(g, T, 0.022, 0.026, vino, T / 2, 0.072, s * 0.06); }
    const pares = grande ? 6 : 5;
    for (let i = 0; i < pares; i++) for (const s of [-1, 1]) {
      const x = 0.05 + i * (T - 0.16) / (pares - 1);
      cil(g, 0.014, 0.014, 0.15, 7, rojo, x, -0.05, s * 0.07); cil(g, 0.024, 0.028, 0.045, 7, piedra, x, -0.05, s * 0.07);
      cil(g, 0.009, 0.009, 0.075, 6, rojo, x, PISO, s * 0.086); bola(g, 0.012, oro, x, PISO + 0.082, s * 0.086, 6);
    }
    for (const s of [-1, 1]) for (const y of [0.028, 0.058]) caja(g, T - 0.16, 0.009, 0.008, rojo, 0.05 + (T - 0.16) / 2, PISO + y, s * 0.086);
    // Faroles redondos colgados de un brazo.
    for (const x of grande ? [0.22, 0.5, 0.78] : [0.24, 0.62]) for (const s of [-1, 1]) {
      cil(g, 0.007, 0.009, 0.2, 6, vino, x, PISO, s * 0.1); caja(g, 0.012, 0.01, 0.05, vino, x, PISO + 0.19, s * 0.118);
      const f = en(g, x, PISO + 0.19, s * 0.138), n = k.vivos.length;
      bola(f, 0.026, papel, 0, -0.036, 0, 8).scale.y = 0.85; cil(f, 0.013, 0.013, 0.008, 7, oro, 0, -0.016, 0); cil(f, 0.013, 0.013, 0.008, 7, oro, 0, -0.064, 0); caja(f, 0.006, 0.03, 0.006, k.tela, 0, -0.095, 0);
      halo(f, 0xff7a3a, 0, -0.036, 0, 0.15, 0.55);
      k.vivos.push(t => { f.rotation.x = Math.sin(t * 1.5 + n) * 0.16; f.rotation.z = Math.cos(t * 1.2 + n) * 0.1; });
    }
    // Glorieta de cuatro columnas con techo de puntas levantadas.
    const G = en(g, T, 0, 0, grande ? 1.2 : 1);
    caja(G, 0.25, 0.17 / G.scale.x, 0.25, piedra, 0, -0.05, 0); caja(G, 0.262, 0.013, 0.262, k.col, 0, 0.092 / G.scale.x, 0); caja(G, 0.258, 0.02, 0.258, clara, 0, 0.124 / G.scale.x, 0);
    const P = en(G, 0, PISO / G.scale.x, 0);
    for (const x of [-0.085, 0.085]) for (const z of [-0.085, 0.085]) cil(P, 0.011, 0.012, 0.12, 7, rojo, x, 0, z);
    const techo = (y, r, h) => {
      caja(P, r * 1.3, 0.012, r * 1.3, vino, 0, y - 0.01, 0);
      const c = cil(P, r * 0.26, r, h, 4, jade, 0, y, 0); c.rotation.y = PI / 4;
      for (let i = 0; i < 4; i++) { const e = en(P, 0, 0, 0, 1, PI / 4 + i * PI / 2); const pu = cono(e, 0.013, 0.055, 5, oro, r * 0.97, y - 0.004, 0); pu.rotation.z = -0.75; const l = caja(e, Math.hypot(r * 0.74, h), 0.011, 0.012, jade2, r * 0.63, y + h / 2 - 0.004, 0); l.rotation.z = -Math.atan2(h, r * 0.74); }
    };
    techo(0.125, 0.185, 0.055);
    if (grande) { caja(P, 0.07, 0.035, 0.07, rojo, 0, 0.178, 0); techo(0.215, 0.115, 0.045); }
    const alto = grande ? 0.258 : 0.178; cil(P, 0.01, 0.016, 0.02, 6, oro, 0, alto, 0); bola(P, 0.016, oro, 0, alto + 0.032, 0, 7);
    // Brasero de incienso en el medio.
    cil(P, 0.026, 0.016, 0.03, 8, oro); bola(P, 0.016, luz(0xffa040, 0xff6a1e, 1.4), 0, 0.034, 0, 6); halo(P, 0xffa050, 0, 0.05, 0, 0.26, 0.6);
    if (grande) {
      // Portal de entrada.
      for (const s of [-1, 1]) { cil(g, 0.012, 0.014, 0.23, 7, rojo, 0.05, PISO, s * 0.088); cil(g, 0.02, 0.022, 0.022, 7, piedra, 0.05, PISO, s * 0.088); }
      caja(g, 0.018, 0.02, 0.23, rojo, 0.05, PISO + 0.17, 0); caja(g, 0.012, 0.034, 0.07, k.col, 0.05, PISO + 0.187, 0); caja(g, 0.03, 0.016, 0.27, jade, 0.05, PISO + 0.225, 0);
      for (const s of [-1, 1]) { const p = cono(g, 0.013, 0.05, 5, oro, 0.05, PISO + 0.225, s * 0.14); p.rotation.x = s * 0.7; }
    }
  },

  // Dos serpientes emplumadas de piedra bajan al mar y llevan la calzada entre ellas; en la punta, el calendario.
  maya(k, g, nivel) {
    const piedra = M(0xb9af96), oscura = M(0x958c78), clara = M(0xd4cab0), verde = M(0x2f9a6a), pluma = M(0x1fae7a), roja = M(0xc8482e), glifo = luz(0x35dccb, 0x18c8ba, 0.9), oro = ORO(), negro = M(0x1c1a16), grande = nivel === 2, fin = LARGO[nivel], T = fin - 0.12;
    caja(g, T, 0.09, 0.24, oscura, T / 2, -0.05, 0); caja(g, T, 0.08, 0.19, piedra, T / 2, 0.038, 0); caja(g, T, 0.014, 0.196, k.col, T / 2, 0.1, 0);
    const n = grande ? 8 : 7, paso = T / n;
    for (let i = 0; i < n; i++) { caja(g, paso - 0.008, 0.024, 0.136, i % 2 ? clara : piedra, (i + 0.5) * paso, 0.118, 0); if (i % 2) { caja(g, 0.034, 0.008, 0.034, glifo, (i + 0.5) * paso, 0.139, 0).rotation.y = PI / 4; } }
    for (const s of [-1, 1]) {
      // Cuerpo ondulado, con una cresta de plumas.
      const m = grande ? 19 : 17;
      for (let i = 0; i < m; i++) {
        const u = i / (m - 1), x = 0.03 + u * (T - 0.1), y = 0.135 + Math.sin(u * PI * 5) * 0.018, r = 0.026 + u * 0.007;
        const b = bola(g, r, i % 3 === 1 ? clara : verde, x, y, s * 0.093, 7); b.scale.x = 1.35;
        if (i % 2) { const p = cono(g, 0.012, 0.045, 4, i % 4 === 1 ? pluma : roja, x, y + r * 0.7, s * 0.097); p.rotation.set(s * 0.35, 0, 0.6); }
      }
      // Cabeza con la boca abierta, mirando al mar.
      const c = en(g, T - 0.03, 0.15, s * 0.115, grande ? 1.25 : 1.05, -s * 0.35);
      caja(c, 0.075, 0.034, 0.056, verde, 0.02, 0.008, 0); caja(c, 0.05, 0.022, 0.05, verde, 0.068, 0.012, 0).rotation.z = 0.22; caja(c, 0.075, 0.016, 0.048, clara, 0.052, -0.026, 0).rotation.z = -0.25;
      for (const z of [-1, 1]) { bola(c, 0.012, glifo, 0.035, 0.044, z * 0.024, 6); bola(c, 0.006, negro, 0.044, 0.046, z * 0.028, 5); cono(c, 0.006, 0.02, 4, M(0xf4ecd6), 0.082, -0.01, z * 0.018).rotation.x = PI; }
      caja(c, 0.05, 0.004, 0.012, roja, 0.1, -0.012, 0).rotation.z = 0.15;
      for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.7, e = en(c, -0.022, 0.012, 0); e.rotation.x = a; const p = cono(e, 0.014, 0.075, 4, [pluma, roja, oro][i % 3], 0, 0.022, 0); p.rotation.z = 0.5; }
    }
    // Plataforma escalonada con el disco del calendario.
    const R = en(g, fin - 0.06, 0, 0), rp = grande ? 0.2 : 0.17;
    cil(R, rp + 0.025, rp + 0.04, 0.09, 8, oscura, 0, -0.05, 0); cil(R, rp, rp + 0.006, 0.09, 8, piedra, 0, 0.04, 0); cil(R, rp + 0.005, rp + 0.005, 0.013, 8, k.col, 0, 0.098, 0); cil(R, rp - 0.012, rp - 0.006, 0.012, 8, clara, 0, 0.128, 0);
    const D = en(R, 0, 0.142, 0, DISCO[nivel]); D.userData.final = D.userData.suelto = true;
    calendario(D, k);
    for (const s of [-1, 1]) { const z = s * (rp - 0.018); cil(R, 0.016, 0.024, 0.055, 6, oscura, 0.03, 0.13, z); cil(R, 0.03, 0.016, 0.018, 8, oro, 0.03, 0.185, z); llama(k, R, 0.03, 0.198, z, 0.42, FUEGO); }
    if (grande) for (const s of [-1, 1]) {
      // Tótems a la entrada, con plantas.
      const t = en(g, 0.06, 0, s * 0.15); caja(t, 0.08, 0.19, 0.075, oscura, 0, -0.05, 0);
      for (let i = 0; i < 3; i++) { caja(t, 0.05, 0.05, 0.05, [piedra, verde, clara][i], 0, PISO + i * 0.052, 0); for (const z of [-1, 1]) caja(t, 0.008, 0.012, 0.012, i === 1 ? oro : negro, 0.026, PISO + 0.026 + i * 0.052, z * 0.012); }
      for (let i = 0; i < 5; i++) cono(t, 0.009, 0.06, 4, i % 2 ? roja : pluma, 0, PISO + 0.155, (i - 2) * 0.012).rotation.x = (i - 2) * 0.3;
    }
  },

  // Ghat de mármol rosado con guirnaldas de flores, y un loto abierto que guarda la llama.
  india(k, g, nivel) {
    const marmol = M(0xf6ede0), rosa = M(0xe6a894), arenisca = M(0xcf8a70), azul = M(0x2a7fa8), oro = ORO(), naranja = M(0xff9420), amarilla = M(0xffd034), petalo = M(0xf27ab0), petalo2 = M(0xffc0da), hoja = M(0x3a9a58), grande = nivel === 2, fin = LARGO[nivel], T = fin - 0.12;
    caja(g, T, 0.05, 0.3, arenisca, T / 2, -0.05, 0); caja(g, T, 0.05, 0.25, rosa, T / 2, 0, 0); caja(g, T, 0.07, 0.2, marmol, T / 2, 0.045, 0); caja(g, T, 0.014, 0.206, k.col, T / 2, 0.098, 0);
    const n = grande ? 7 : 6, paso = T / n;
    for (let i = 0; i < n; i++) { caja(g, paso - 0.007, 0.024, 0.19, i % 2 ? rosa : marmol, (i + 0.5) * paso, 0.117, 0); caja(g, 0.052, 0.006, 0.052, i % 2 ? marmol : azul, (i + 0.5) * paso, 0.139, 0).rotation.y = PI / 4; }
    // Postes con cupulita de cebolla y guirnaldas entre uno y otro.
    const pos = grande ? 5 : 4, dx = (T - 0.14) / (pos - 1);
    for (const s of [-1, 1]) for (let i = 0; i < pos; i++) {
      const x = 0.05 + i * dx, z = s * 0.088;
      caja(g, 0.024, 0.075, 0.024, marmol, x, PISO, z); caja(g, 0.032, 0.008, 0.032, oro, x, PISO + 0.075, z); bola(g, 0.017, i % 2 ? rosa : azul, x, PISO + 0.096, z, 8).scale.y = 1.1; cono(g, 0.006, 0.026, 6, oro, x, PISO + 0.11, z);
      if (i < pos - 1) for (let j = 1; j < 8; j++) { const u = j / 8; bola(g, 0.0105, j % 2 ? naranja : amarilla, x + u * dx, PISO + 0.066 - Math.sin(u * PI) * 0.034, z, 5); }
    }
    // Cabecera redonda: el loto con la llama adentro.
    const R = en(g, fin - 0.04, 0, 0), rp = grande ? 0.2 : 0.165;
    cil(R, rp + 0.03, rp + 0.04, 0.05, 16, arenisca, 0, -0.05, 0); cil(R, rp + 0.012, rp + 0.018, 0.05, 16, rosa, 0, 0, 0); cil(R, rp, rp, 0.09, 16, marmol, 0, 0.05, 0); cil(R, rp + 0.004, rp + 0.004, 0.014, 16, k.col, 0, 0.098, 0);
    const F = en(R, 0, PISO, 0, grande ? 1.2 : 1);
    for (const [cant, d, alto, cae, mat] of [[10, 0.066, 0.095, 1.05, petalo], [8, 0.044, 0.1, 0.62, petalo2], [6, 0.024, 0.088, 0.3, petalo]]) for (let i = 0; i < cant; i++) {
      const e = en(F, 0, 0, 0, 1, (i / cant) * TAU + cae), q = en(e, 0, 0.008, d); q.rotation.x = cae;
      poner(q, new THREE.SphereGeometry(1, 6, 5).scale(alto * 0.29, alto * 0.5, 0.008).translate(0, alto * 0.46, 0), mat);
    }
    cil(F, 0.022, 0.016, 0.03, 8, oro, 0, 0.012, 0); llama(k, F, 0, 0.044, 0, 0.46, FUEGO);
    if (grande) {
      // Dos templetes chicos a la entrada.
      for (const s of [-1, 1]) {
        const t = en(g, 0.09, 0, s * 0.155); caja(t, 0.12, 0.19, 0.11, rosa, 0, -0.05, 0);
        for (const x of [-0.04, 0.04]) for (const z of [-0.036, 0.036]) cil(t, 0.007, 0.008, 0.09, 6, marmol, x, PISO, z);
        caja(t, 0.116, 0.012, 0.108, marmol, 0, PISO + 0.09, 0); bola(t, 0.043, oro, 0, PISO + 0.12, 0, 10); cono(t, 0.009, 0.045, 6, oro, 0, PISO + 0.155, 0);
        bola(t, 0.012, luz(0xffb04a, 0xff8a1e, 1.3), 0, PISO + 0.016, 0, 6);
      }
    }
    // Hojas de loto y velitas que flotan al costado del cartel y en la punta.
    for (let i = 0; i < (grande ? 7 : 5); i++) {
      const f = en(g, 0.16 + i * (fin - 0.1) / (grande ? 6 : 4), 0.022, -0.24 - (i % 2) * 0.075), v = i * 1.7;
      cil(f, 0.036, 0.036, 0.005, 9, hoja);
      for (let j = 0; j < 5; j++) { const e = en(f, 0, 0.004, 0, 1, j * TAU / 5), p = cono(e, 0.01, 0.03, 4, i % 2 ? petalo2 : petalo, 0, 0, 0.014); p.rotation.x = 0.6; }
      bola(f, 0.008, luz(0xffc45a, 0xff9a2a, 1.6), 0, 0.022, 0, 5); halo(f, 0xffb04a, 0, 0.03, 0, 0.13, 0.65);
      k.vivos.push(t => { f.position.y = 0.024 + Math.sin(t * 1.4 + v) * 0.006; f.rotation.y = Math.sin(t * 0.4 + v) * 0.5; f.rotation.z = Math.sin(t * 1.1 + v) * 0.06; });
    }
  },

  // Troncos atados a los golpes, con colmillos hacia afuera, antorchas y una ballesta en la punta.
  orcos(k, g, nivel) {
    const palo = M(0x6a4528), claro = M(0x86592f), oscuro = M(0x43301f), hierro = M(0x4c4c54, { metalness: 0.45, roughness: 0.5 }), hueso = M(0xece3ca), cuero = M(0x7a3a24, { side: THREE.DoubleSide }), soga = M(0xb8945a), grande = nivel === 2, fin = LARGO[nivel], T = fin - 0.12;
    const tronco = (o, r, l, mat, x, y, z, eje) => { const geo = new THREE.CylinderGeometry(r, r * 0.92, l, 7); if (eje === 'z') geo.rotateX(PI / 2); else geo.rotateZ(PI / 2); return poner(o, geo, mat, x, y, z); };
    const n = Math.round(T / 0.05);
    for (let i = 0; i < n; i++) { const t = tronco(g, 0.026, 0.2 + ((i * 7) % 5) * 0.012, i % 3 === 0 ? claro : i % 3 === 1 ? palo : oscuro, (i + 0.5) * T / n, 0.114 + (i % 2) * 0.003, ((i * 3) % 4 - 1.5) * 0.006, 'z'); t.rotation.y = ((i * 5) % 3 - 1) * 0.045; }
    for (const s of [-1, 1]) { tronco(g, 0.02, T, oscuro, T / 2, 0.072, s * 0.06, 'x'); caja(g, T - 0.03, 0.012, 0.02, k.col, T / 2, 0.137, s * 0.068); }
    const pares = grande ? 5 : 4;
    for (let i = 0; i < pares; i++) for (const s of [-1, 1]) {
      const x = 0.08 + i * (T - 0.16) / (pares - 1), alza = i % 2 ? 0.05 : 0.02;
      const p = cil(g, 0.02, 0.024, 0.23 + alza, 7, palo, x, -0.06, s * 0.1); p.rotation.x = -s * 0.1; cono(g, 0.02, 0.035, 7, claro, x, 0.168 + alza, s * 0.1 - s * 0.012); cil(g, 0.027, 0.027, 0.018, 7, soga, x, 0.12, s * 0.1);
      // Colmillo curvo hacia afuera.
      if (i < pares - 1) { const e = en(g, x + (T - 0.16) / (pares - 1) / 2, 0.1, s * 0.1); e.rotation.x = s * 1.15; cil(e, 0.013, 0.019, 0.055, 6, hueso); const q = en(e, 0, 0.052, 0); q.rotation.x = -s * 0.65; cono(q, 0.013, 0.07, 6, hueso); cil(e, 0.022, 0.022, 0.014, 6, hierro); }
    }
    // Antorchas y pendones rotos.
    for (const [x, s] of grande ? [[0.2, 1], [0.2, -1], [0.72, 1], [0.72, -1]] : [[0.3, -1], [0.7, 1]]) { cil(g, 0.007, 0.01, 0.15, 6, oscuro, x, PISO, s * 0.086); cil(g, 0.019, 0.01, 0.024, 6, hierro, x, PISO + 0.145, s * 0.086); llama(k, g, x, PISO + 0.162, s * 0.086, 0.46, FUEGO); }
    for (const [x, s] of grande ? [[0.46, 1], [0.46, -1]] : [[0.5, -1]]) {
      cil(g, 0.007, 0.009, 0.25, 6, palo, x, PISO, s * 0.09); tronco(g, 0.006, 0.09, palo, x, PISO + 0.22, s * 0.09, 'z');
      const p = pano(k, g, 0.026, 0.12, k.tela, x + 0.008, PISO + 0.218, s * 0.09, PI / 2); caja(p, 0.02, 0.085, 0.007, k.tela, 0.024, -0.085, 0); caja(p, 0.02, 0.1, 0.007, k.tela, -0.024, -0.1, 0);
      const c = en(g, x, PISO + 0.262, s * 0.09); bola(c, 0.021, hueso, 0, 0.004, 0, 7); caja(c, 0.018, 0.014, 0.02, hueso, 0.012, -0.022, 0); for (const z of [-1, 1]) { bola(c, 0.0055, M(0x17140f), 0.018, 0.005, z * 0.009, 5); const h = cono(c, 0.008, 0.032, 5, hueso, 0, 0.008, z * 0.024); h.rotation.x = z * 0.9; }
    }
    // Cabecera: balsa cuadrada con la ballesta gigante.
    const R = en(g, fin - 0.04, 0, 0, grande ? 1.2 : 1), py = PISO / R.scale.x;
    for (let i = 0; i < 6; i++) tronco(R, 0.026, 0.3, i % 2 ? palo : claro, -0.115 + i * 0.046, py - 0.026, 0, 'z');
    for (const s of [-1, 1]) { tronco(R, 0.022, 0.29, oscuro, 0, py - 0.066, s * 0.1, 'x'); caja(R, 0.27, 0.012, 0.022, k.col, 0, py - 0.002, s * 0.122); for (const x of [-0.1, 0.1]) cil(R, 0.024, 0.028, 0.18, 7, oscuro, x, py - 0.2, s * 0.115); }
    for (const z of [-0.12, -0.06, 0, 0.06, 0.12]) { const e = en(R, 0.135, py - 0.025, z); e.rotation.z = -1.15; cono(e, 0.017, 0.085, 6, hueso); }
    const B = en(R, -0.01, py, 0);
    cil(B, 0.03, 0.045, 0.055, 7, oscuro); const A = en(B, 0, 0.062, 0); A.rotation.z = 0.2;
    caja(A, 0.2, 0.026, 0.032, palo, 0, 0, 0); caja(A, 0.03, 0.034, 0.042, hierro, 0.075, -0.004, 0);
    for (const s of [-1, 1]) { const b = tronco(A, 0.011, 0.125, claro, 0.062, 0.02, s * 0.066, 'z'); b.rotation.y = -s * 0.35; const c = tronco(A, 0.003, 0.155, soga, -0.02, 0.028, s * 0.062, 'z'); c.rotation.y = s * 0.62; cono(A, 0.011, 0.03, 5, hueso, 0.038, 0.012, s * 0.125); }
    tronco(A, 0.006, 0.2, claro, 0.03, 0.034, 0, 'x'); const pt = cono(A, 0.016, 0.05, 5, hierro, 0.15, 0.009, 0); pt.rotation.z = -PI / 2;
    k.vivos.push(t => { A.rotation.y = Math.sin(t * 0.5) * 0.28; });
    if (grande) for (const s of [-1, 1]) {
      // Tambores de guerra a la entrada.
      const d = en(g, 0.06, PISO, s * 0.13); tronco(d, 0.02, 0.1, oscuro, 0, -0.03, 0, 'z'); cil(d, 0.045, 0.036, 0.06, 9, cuero, 0, 0, 0); cil(d, 0.044, 0.044, 0.006, 9, hueso, 0, 0.06, 0); for (const y of [0.008, 0.046]) cil(d, 0.047, 0.045, 0.008, 9, hierro, 0, y, 0);
    }
  },

  // Raíces de plata trenzadas que sostienen el paso, arcos con luces y un árbol joven en la punta.
  elfos(k, g, nivel) {
    const corteza = M(0xd9d3c0), corteza2 = M(0xb7ad94), tabla = M(0xeae4d2), musgo = M(0x6fae5a), h1 = M(0x5cb56a), h2 = M(0x9fdc7e), h3 = M(0x3f9a7a), plata = M(0xcfe0e4, { metalness: 0.5, roughness: 0.3 }), luna = luz(0xc8fff0, 0x6af0d0, 1.3), lila = luz(0xd8c4ff, 0x9a7aff, 0.6), grande = nivel === 2, fin = LARGO[nivel], T = fin - 0.1;
    const tubo = (o, pts, r, mat, seg = 26) => poner(o, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 6), mat);
    // Raíces: se enroscan por debajo del paso y clavan las puntas en el agua.
    for (let i = 0; i < 4; i++) { const pts = []; for (let j = 0; j <= 14; j++) { const u = j / 14, a = u * 7.5 + i * PI / 2; pts.push([u * T, 0.066 + Math.sin(a) * 0.042, Math.cos(a) * 0.095]); } tubo(g, pts, 0.019 - i * 0.002, i % 2 ? corteza2 : corteza, 46); }
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = 0.1 + i * (T - 0.2) / 4; tubo(g, [[x, 0.09, s * 0.08], [x + 0.02, 0.05, s * 0.135], [x + 0.035, -0.06, s * 0.15]], 0.013, corteza2, 8); }
    // Losas con forma de hoja.
    const n = grande ? 9 : 8, paso = T / n;
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * paso; const l = cil(g, 0.096, 0.09, 0.02, 7, i % 2 ? tabla : corteza, x, 0.12, 0); l.scale.set(0.74, 1, 1.02); caja(g, paso * 0.62, 0.006, 0.007, i % 2 ? musgo : plata, x, 0.139, 0); }
    for (const s of [-1, 1]) caja(g, T, 0.014, 0.018, k.col, T / 2, 0.122, s * 0.094);
    // Arcos de ramas con hojas y un farol de luna colgado.
    const arcos = grande ? 4 : 3;
    for (let i = 0; i < arcos; i++) {
      const x = 0.13 + i * (T - 0.32) / (arcos - 1), h = grande ? 0.25 : 0.21, pts = [];
      for (let j = 0; j <= 8; j++) { const a = j / 8 * PI; pts.push([x + Math.sin(a) * 0.03, 0.11 + Math.sin(a) * h, Math.cos(a) * 0.105]); }
      tubo(g, pts, 0.0095, i % 2 ? corteza2 : corteza, 16);
      for (let j = 0; j < 11; j++) { const a = (j + 0.5) / 11 * PI, l = bola(g, 0.024, [h1, h2, h3][(i + j) % 3], x + Math.sin(a) * 0.03 + ((j * 7) % 3 - 1) * 0.013, 0.118 + Math.sin(a) * (h + 0.006), Math.cos(a) * 0.113, 5); l.scale.set(1.15, 0.5, 0.8); l.rotation.set(a, j, 0); }
      const f = en(g, x + 0.03, 0.11 + h, 0), v = i * 2.1;
      cil(f, 0.002, 0.002, 0.045, 3, plata, 0, -0.045, 0); poner(f, new THREE.OctahedronGeometry(0.017, 0).scale(0.8, 1.4, 0.8), luna, 0, -0.064, 0); halo(f, 0x7affdc, 0, -0.064, 0, 0.12, 0.35);
      k.vivos.push(t => { f.rotation.x = Math.sin(t * 1.3 + v) * 0.2; f.rotation.z = Math.cos(t * 0.9 + v) * 0.12; });
    }
    // Cabecera redonda con el árbol.
    const R = en(g, fin - 0.05, 0, 0), rp = grande ? 0.185 : 0.155;
    cil(R, rp, rp * 0.72, 0.13, 11, corteza2, 0, -0.01, 0); cil(R, rp + 0.005, rp + 0.003, 0.014, 11, k.col, 0, 0.108, 0); cil(R, rp - 0.004, rp, 0.018, 11, musgo, 0, 0.122, 0);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s = Math.sin(a); tubo(R, [[c * 0.04, 0.02, s * 0.04], [c * rp * 0.98, 0.04, s * rp * 0.98], [c * (rp + 0.03), -0.06, s * (rp + 0.03)]], 0.016, corteza, 8); }
    const A = en(R, 0, PISO, 0, grande ? 1.3 : 1); A.userData.crece = A.userData.suelto = true;
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3, pts = []; for (let j = 0; j <= 6; j++) { const u = j / 6, w = a + u * 3.4, d = 0.034 * (1 - u) + 0.01 + Math.max(0, u - 0.7) * 0.18; pts.push([Math.cos(w) * d, u * 0.15, Math.sin(w) * d]); } tubo(A, pts, 0.012, i ? corteza : corteza2, 14); }
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = i ? 0.05 + (i % 3) * 0.014 : 0, b = bola(A, 0.046 - (i % 3) * 0.006, [h2, h1, h3][i % 3], Math.cos(a) * d, 0.17 + (i ? ((i * 5) % 4) * 0.014 : 0.05), Math.sin(a) * d, 6); b.scale.y = 0.78; }
    for (let i = 0; i < 7; i++) { const a = i * 2.4 + 0.7, d = 0.075; bola(A, 0.0085, luna, Math.cos(a) * d, 0.165 + ((i * 3) % 4) * 0.018, Math.sin(a) * d, 5); }
    halo(A, 0x8affd8, 0, 0.18, 0, 0.4, 0.2);
    // Flores de luz en el borde.
    const fl = grande ? 9 : 5; for (let i = 0; i < fl; i++) { const a = i / fl * TAU + 0.3, x = Math.cos(a) * (rp - 0.028), z = Math.sin(a) * (rp - 0.028); if (Math.cos(a) < -0.8) continue; cil(R, 0.003, 0.004, 0.026, 4, h3, x, PISO, z); cono(R, 0.013, 0.018, 6, lila, x, PISO + 0.022, z).rotation.x = PI; }
    // Luciérnagas.
    for (let i = 0; i < (grande ? 8 : 5); i++) {
      const f = en(g, 0.5, 0.3, 0), v = i * 2.3; bola(f, 0.0055, luna, 0, 0, 0, 5).castShadow = false; halo(f, 0xc8ffb0, 0, 0, 0, 0.06, 0.6); f.userData.final = true;
      k.vivos.push(t => { f.position.set(0.12 + (i + 0.5) / 8 * fin + Math.sin(t * 0.5 + v) * 0.1, 0.24 + Math.sin(t * 0.8 + v * 2) * 0.07, Math.cos(t * 0.6 + v) * 0.16); });
    }
  },
};

// El disco del calendario de Ixara, de radio 1 en escala chica: lo usan la obra y la rueda que la construye.
export const DISCO = { 1: 1, 2: 1.18 };
export function calendario(D, k) {
  const piedra = M(0xc9b48c), oscura = M(0x8c8068), glifo = luz(0x35dccb, 0x18c8ba, 1), oro = ORO(), col = k ? k.col : M(0xc8482e);
  cil(D, 0.122, 0.126, 0.024, 24, piedra);
  for (const [r, m] of [[0.112, oscura], [0.078, col], [0.046, glifo]]) poner(D, new THREE.TorusGeometry(r, 0.0045, 5, 26).rotateX(PI / 2), m, 0, 0.025, 0);
  for (let i = 0; i < 16; i++) { const e = en(D, 0, 0.022, 0, 1, i / 16 * TAU); caja(e, 0.013, 0.008, 0.017, i % 2 ? glifo : oscura, 0, 0, 0.095); if (i % 2) caja(e, 0.008, 0.008, 0.012, oscura, 0, 0, 0.062); }
  cil(D, 0.026, 0.028, 0.012, 12, oro, 0, 0.022, 0);
  for (let i = 0; i < 8; i++) { const e = en(D, 0, 0.028, 0, 1, i / 8 * TAU), p = cono(e, 0.008, 0.02, 4, oro, 0, -0.01, 0.034); p.rotation.x = PI / 2; }
}

// El puerto con ciudad sobre un pedazo de mar, para mostrarlo suelto. Queda centrado en el origen.
export function maquetaPuerto(civ, color) {
  const g = new THREE.Group(), o = crearObra(civ, 2, color), giro = new THREE.Group();
  poner(g, new THREE.CylinderGeometry(0.86, 0.8, 0.1, 6), M(0x2a7fb0), 0, -0.05, 0); poner(g, new THREE.CylinderGeometry(0.89, 0.86, 0.03, 6), M(0x5fb0d8), 0, -0.02, 0);
  o.position.x = -LARGO[2] / 2 - 0.03; giro.rotation.y = PI / 6; giro.add(o); g.add(giro);
  g.userData.animar = t => o.userData.animar(t, 0.03);
  return g;
}

// Pasarela del pueblo al muelle, de x = 0 (la construcción) a x = largo.
export function crearPasarela(civ, color, largo) {
  const g = new THREE.Group(), col = M(color, { roughness: 0.6 }), n = Math.max(3, Math.round(largo / 0.05)), paso = largo / n;
  if (civ === 'egipto') {
    caja(g, largo, 0.03, 0.1, M(0xc6a868), largo / 2, -0.022, 0);
    for (let i = 0; i < n; i++) caja(g, paso - 0.005, 0.014, 0.112, M(i % 2 ? 0xe2ca92 : 0xf3e6c0), (i + 0.5) * paso, 0.004, 0);
    for (const s of [-1, 1]) caja(g, largo, 0.022, 0.01, col, largo / 2, 0.004, s * 0.06);
  } else if (civ === 'roma') {
    caja(g, largo, 0.03, 0.1, M(0xcfc8ba), largo / 2, -0.022, 0);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) caja(g, paso - 0.005, 0.014, 0.044, M([0xaaa69c, 0x96928a, 0xbdb8ac][(i + (s > 0 ? 1 : 0)) % 3]), (i + 0.5) * paso, 0.004, s * 0.024);
    for (const s of [-1, 1]) caja(g, largo, 0.026, 0.012, col, largo / 2, 0, s * 0.055);
  } else if (civ === 'china') {
    for (let i = 0; i < n; i++) caja(g, paso - 0.004, 0.014, 0.11, M(i % 3 ? 0xa9693c : 0xc4834e), (i + 0.5) * paso, 0.004, 0);
    for (const s of [-1, 1]) { caja(g, largo, 0.024, 0.012, M(0x7a1e16), largo / 2, -0.02, s * 0.045); caja(g, largo, 0.016, 0.01, col, largo / 2, 0.012, s * 0.055); }
  } else if (civ === 'maya') {
    caja(g, largo, 0.034, 0.12, M(0x958c78), largo / 2, -0.03, 0);
    for (let i = 0; i < n; i++) caja(g, paso - 0.006, 0.016, 0.1, i % 2 ? M(0xd4cab0) : M(0xb9af96), (i + 0.5) * paso, 0.002, 0);
    for (const s of [-1, 1]) caja(g, largo, 0.022, 0.012, col, largo / 2, 0.002, s * 0.058);
  } else if (civ === 'india') {
    caja(g, largo, 0.034, 0.12, M(0xcf8a70), largo / 2, -0.03, 0);
    for (let i = 0; i < n; i++) caja(g, paso - 0.005, 0.016, 0.106, M(i % 2 ? 0xe6a894 : 0xf6ede0), (i + 0.5) * paso, 0.002, 0);
    for (const s of [-1, 1]) caja(g, largo, 0.022, 0.012, col, largo / 2, 0.002, s * 0.058);
  } else if (civ === 'orcos') {
    for (let i = 0; i < n; i++) poner(g, new THREE.CylinderGeometry(paso * 0.5, paso * 0.46, 0.12 + (i * 7) % 4 * 0.007, 6).rotateX(PI / 2), M([0x6a4528, 0x86592f, 0x43301f][i % 3]), (i + 0.5) * paso, -0.008, 0);
    for (const s of [-1, 1]) caja(g, largo, 0.01, 0.014, col, largo / 2, 0.012, s * 0.045);
  } else if (civ === 'elfos') {
    for (const s of [-1, 1]) { const pts = Array.from({ length: 6 }, (_, i) => new THREE.Vector3(i / 5 * largo, -0.012 + Math.sin(i * 1.6 + s) * 0.008, s * 0.042 + Math.cos(i * 1.6) * 0.01)); poner(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.013, 6), M(0xb7ad94)); caja(g, largo, 0.012, 0.01, col, largo / 2, 0.006, s * 0.056); }
    for (let i = 0; i < n; i++) cil(g, 0.054, 0.05, 0.014, 7, M(i % 2 ? 0xeae4d2 : 0xd9d3c0), (i + 0.5) * paso, 0.003, 0).scale.x = paso / 0.1;
  } else {
    // Huesos atravesados sobre dos sogas.
    for (const s of [-1, 1]) caja(g, largo, 0.01, 0.01, col, largo / 2, -0.012, s * 0.042);
    for (let i = 0; i < n + 2; i++) { const x = (i + 0.5) * largo / (n + 2), h = cil(g, 0.009, 0.009, 0.11, 6, M(i % 2 ? 0xe9e1c8 : 0xcfc6aa), x, -0.055, 0); h.geometry.translate(0, 0, 0); h.rotation.x = PI / 2; h.position.set(x, 0.004, 0); for (const s of [-1, 1]) bola(g, 0.013, M(0xe9e1c8), x, 0.004, s * 0.056, 6); }
  }
  return aligerar(g);
}

// nivel 1 = pueblo en el puerto, nivel 2 = ciudad.
export function crearObra(civ, nivel, color) {
  const g = new THREE.Group();
  const k = { col: M(color, { roughness: 0.6 }), tela: M(color, { roughness: 0.75, side: THREE.DoubleSide }), vivos: [] };
  OBRAS[civ](k, g, nivel);
  g.userData.animar = (t, dt) => { for (const f of k.vivos) f(t, dt); };
  return aligerar(g);
}

// Marco del cartel, alrededor de un cuadrado de 160 que ya tiene su propio borde. Se dibuja antes que el contenido.
// Apenas más grande que el cartel común: un filo del color del dueño y una medalla chica del imperio arriba.
export const MARCO = { ancho: 176, alto: 184, x: 8, y: 20 };
export function dibujarMarco(x, civ, color) {
  const placa = (m, relleno) => { x.beginPath(); x.roundRect(6 - m, 6 - m, 148 + m * 2, 148 + m * 2, 26 + m); x.fillStyle = relleno; x.fill(); };
  placa(7, '#1c160e'); placa(5, new THREE.Color(color).getStyle());
}
// La medalla va encima del cartel ya dibujado, montada en el borde de arriba.
const MEDALLA = { egipto: ['#1f56a6', '#f0c34a'], roma: ['#a3241c', '#f0c34a'], muertos: ['#2f2d38', '#7dffb8'], china: ['#a8261c', '#f0c34a'], maya: ['#1c6f68', '#e8c070'], india: ['#8a2f6a', '#f4b84a'], orcos: ['#4a3320', '#d8c9a4'], elfos: ['#2f6a52', '#d6e6dc'] };
export function dibujarMedalla(x, civ) {
  const [fondo, filo] = MEDALLA[civ], punto = (a, b, r, tinta) => { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fillStyle = tinta; x.fill(); };
  x.save(); x.translate(80, 3);
  punto(0, 0, 18, '#1c160e'); punto(0, 0, 15.5, filo); punto(0, 0, 13, fondo);
  if (civ === 'egipto') {
    // Sol sobre el horizonte.
    punto(0, -1, 6, '#f7a531'); x.fillStyle = filo; x.fillRect(-8, 6.5, 16, 2.2);
  } else if (civ === 'roma') {
    // Corona de laurel abierta arriba.
    x.fillStyle = filo;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = PI / 2 - s * (0.35 + i * 0.6); x.save(); x.translate(Math.cos(a) * 7.5, Math.sin(a) * 7.5); x.rotate(a - s * 0.5); x.beginPath(); x.ellipse(0, 0, 2, 4, 0, 0, TAU); x.fill(); x.restore(); }
  } else if (civ === 'china') {
    // Farol de papel.
    x.fillStyle = filo; x.fillRect(-1, -10, 2, 20); x.fillRect(-4, -7.5, 8, 2.4); x.fillRect(-4, 4.6, 8, 2.4);
    x.beginPath(); x.ellipse(0, -0.2, 7.5, 5.4, 0, 0, TAU); x.fill(); x.fillStyle = fondo; x.fillRect(-3.2, -5, 1.2, 9.6); x.fillRect(2, -5, 1.2, 9.6);
  } else if (civ === 'maya') {
    // Pirámide escalonada.
    x.fillStyle = filo; x.fillRect(-9, 3.6, 18, 3.6); x.fillRect(-6.5, -0.4, 13, 3.4); x.fillRect(-4, -4.4, 8, 3.4); x.fillStyle = '#35dccb'; x.fillRect(-1.5, -8, 3, 3);
  } else if (civ === 'india') {
    // Loto.
    for (const [a, tinta] of [[-1.15, '#f27ab0'], [1.15, '#f27ab0'], [-0.6, '#ff9cc8'], [0.6, '#ff9cc8'], [0, '#ffd6e8']]) { x.save(); x.translate(0, 6); x.rotate(a); x.beginPath(); x.ellipse(0, -6.5, 3, 6.5, 0, 0, TAU); x.fillStyle = tinta; x.fill(); x.restore(); }
  } else if (civ === 'orcos') {
    // Dos colmillos cruzados.
    for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.beginPath(); x.moveTo(-7.5, 7); x.quadraticCurveTo(5.5, 5, 6.5, -8.5); x.quadraticCurveTo(0, 0, -8.5, 2.6); x.closePath(); x.fillStyle = '#f2e9d0'; x.fill(); x.lineWidth = 1; x.strokeStyle = fondo; x.stroke(); x.restore(); }
  } else if (civ === 'elfos') {
    // Hoja con su nervadura.
    x.rotate(0.6); x.beginPath(); x.moveTo(0, -10); x.quadraticCurveTo(8.5, -1, 0, 8.5); x.quadraticCurveTo(-8.5, -1, 0, -10); x.fillStyle = '#a8e08a'; x.fill(); x.fillStyle = fondo; x.fillRect(-0.7, -5, 1.4, 15);
  } else {
    punto(0, -2, 7.5, '#efe7cf'); x.fillStyle = '#efe7cf'; x.fillRect(-4, 3, 8, 5.5);
    for (const s of [-1, 1]) punto(s * 3, -1.5, 2.2, '#1f8a58');
  }
  x.restore();
}
