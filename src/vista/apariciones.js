// Apariciones: cómo nace una pieza nueva (camino, pueblo o ciudad) según el imperio, en lugar de caer desde lo alto.
// Prueba de concepto: por ahora solo se ven en Assets. Cada una es una función de k, que va de 0 a 1.

import * as THREE from 'three';
import { M, caja, cil } from './modelos.js';
import { crearPersona, crearCaminante } from './piezas.js';
import { lote, lim, suave, tramo, rebote, azar, plano, mate, esfera } from './mudanzas.js';

const ALTO = 0.2, PI = Math.PI, TAU = PI * 2;
// Sube y vuelve a bajar entre a y d, quieto en el medio.
const meseta = (k, a, b, c, d) => tramo(k, a, b) * (1 - tramo(k, c, d));

// ---------- Mano de esqueleto

// Hueso de largo 1 con las puntas más anchas.
const hueso = () => new THREE.LatheGeometry([[0, 0], [1, 0.02], [1.05, 0.1], [0.62, 0.24], [0.55, 0.5], [0.62, 0.76], [1.05, 0.9], [1, 0.98], [0, 1]].map(([r, h]) => new THREE.Vector2(r, h)), 6);
// n manos con todos los dedos articulados, en una sola llamada de dibujo. El codo queda en el origen, los dedos hacia
// arriba y la palma mira a +z. pose(i) devuelve { x, y, z, giro, inclina, dobla, cierra, abre, talla } o null.
function manos(x, n, material) {
  const raiz = new THREE.Object3D(), piezas = [], dedos = [];
  const nudo = (padre, px, py, pz) => { const o = new THREE.Object3D(); o.position.set(px, py, pz); padre.add(o); return o; };
  const palo = (padre, largo, r) => { const o = new THREE.Object3D(); o.scale.set(r, largo, r); padre.add(o); piezas.push(o); return o; };
  palo(nudo(raiz, -0.021, 0, 0), 0.3, 0.021);
  palo(nudo(raiz, 0.021, 0, 0.004), 0.3, 0.018);
  const muneca = nudo(raiz, 0, 0.295, 0);
  palo(nudo(muneca, -0.03, 0.012, 0), 0.03, 0.022).parent.rotation.z = -PI / 2;
  for (let d = 0; d < 4; d++) {
    const a = (d - 1.5) * 0.17, base = nudo(muneca, (d - 1.5) * 0.024, 0.01, 0), s = [0.88, 1, 0.96, 0.78][d];
    base.rotation.z = -a;
    palo(base, 0.115, 0.0155);
    const f1 = nudo(base, 0, 0.115, 0), f2 = nudo(f1, 0, 0.078 * s, 0), f3 = nudo(f2, 0, 0.056 * s, 0);
    palo(f1, 0.078 * s, 0.0148); palo(f2, 0.056 * s, 0.0132); palo(f3, 0.045 * s, 0.0112);
    dedos.push({ base, a, f: [f1, f2, f3], d });
  }
  const pulgar = nudo(muneca, 0.036, 0.02, 0.008), p2 = nudo(pulgar, 0, 0.075, 0), p3 = nudo(p2, 0, 0.055, 0);
  palo(pulgar, 0.075, 0.016); palo(p2, 0.055, 0.014); palo(p3, 0.04, 0.012);
  const im = new THREE.InstancedMesh(hueso(), material, n * piezas.length), nada = new THREE.Matrix4().makeScale(0, 0, 0);
  im.frustumCulled = false; im.castShadow = true;
  x.capa.add(im);
  return (pose, t) => {
    for (let i = 0; i < n; i++) {
      const p = pose(i);
      if (p) {
        raiz.position.set(p.x, p.y, p.z);
        raiz.rotation.set(0, p.giro, 0); raiz.rotateX(p.inclina || 0); raiz.rotateZ(p.ladea || 0);
        raiz.scale.setScalar(p.talla);
        muneca.rotation.set(p.dobla || 0, 0, 0);
        for (const q of dedos) {
          const c = lim(p.cierra + (p.inquieta || 0) * Math.sin(t * 9 + q.d * 1.3 + i * 2.1) * 0.2);
          q.base.rotation.z = -q.a * (1 + (1 - c) * 0.9);
          q.f[0].rotation.x = 0.1 + c * 1.15; q.f[1].rotation.x = 0.16 + c * 1.1; q.f[2].rotation.x = 0.12 + c * 0.8;
        }
        pulgar.rotation.set(0.2 + p.cierra * 0.9, 0, -0.95 + p.cierra * 0.35); p2.rotation.x = 0.1 + p.cierra * 0.6; p3.rotation.x = 0.1 + p.cierra * 0.5;
        raiz.updateMatrixWorld(true);
      }
      piezas.forEach((o, j) => im.setMatrixAt(i * piezas.length + j, p ? o.matrixWorld : nada));
    }
    im.instanceMatrix.needsUpdate = true;
  };
}

// ---------- No-muertos

const HUESO = () => mate(0xe9e1c8, { emissive: 0x2c3a26, emissiveIntensity: 0.5 });
// Grietas de luz que salen del centro, en zigzag. fn da qué tan abiertas están.
function grietas(x, n, r, largoX = 1, anchoZ = 1) {
  const poner = lote(x, new THREE.BoxGeometry(1, 0.012, 1), plano(0x7dffa0), n * 3);
  return abierta => poner((o, i) => {
    const g = Math.floor(i / 3), s = i % 3, a = (g / n) * TAU + azar(g) * 0.4, crece = lim(abierta * 3 - s);
    if (crece <= 0) return;
    let px = 0, pz = 0, b = a;
    for (let j = 0; j <= s; j++) { b = a + (azar(g * 3 + j) - 0.5) * 1.3; const l = r * (j === s ? 0.2 * crece : 0.4); px += Math.sin(b) * l; pz += Math.cos(b) * l; }
    const nace = r * 0.62;
    o.position.set((px + Math.sin(a) * nace) * largoX, 0.012, (pz + Math.cos(a) * nace) * anchoZ);
    o.rotation.y = b;
    o.scale.set(0.024 * (1 - s * 0.25) * Math.min(1, abierta * 2), 1, r * 0.42 * crece);
  });
}
// Ánimas que suben en espiral y se apagan.
function animas(x, n, r, desde = 0.1, hasta = 0.75, rz = r) {
  const poner = lote(x, esfera(1), plano(0x9dffbe, 0.75), n);
  return k => poner((o, i) => {
    const u = (k - desde - azar(i) * (hasta - desde)) / 0.24;
    if (u <= 0 || u >= 1) return;
    const a = i * 2.4 + u * 2.5, q = 0.45 + azar(i + 40) * 0.75;
    o.position.set(Math.cos(a) * r * q, 0.05 + u * 0.95, Math.sin(a) * rz * q);
    o.scale.set(1, 1.7, 1).multiplyScalar(0.026 * Math.sin(u * PI));
  });
}
// Terrones que saltan cuando algo rompe el suelo. donde(i) = { x, z, k } con k de 0 a 1.
function terrones(x, n, color) {
  const poner = lote(x, new THREE.DodecahedronGeometry(1, 0), mate(color), n);
  return donde => poner((o, i) => {
    const d = donde(i);
    if (!d || d.k <= 0 || d.k >= 1) return;
    const a = i * 2.4, v = 0.1 + azar(i) * 0.2;
    o.position.set(d.x + Math.cos(a) * v * d.k, 0.01 + Math.sin(d.k * PI) * (0.12 + azar(i + 9) * 0.22), d.z + Math.sin(a) * v * d.k);
    o.rotation.set(d.k * 7 + i, i, d.k * 5);
    o.scale.setScalar((0.016 + azar(i + 3) * 0.022) * (1 - d.k * d.k * 0.7));
  });
}

function manosTraen(x) {
  const n = x.nivel === 2 ? 7 : 5, S = x.nivel === 2 ? 1.5 : 1.2, r = x.r;
  const mano = manos(x, n, x.recorta(HUESO()));
  // El fondo del pozo va por encima del aura de color que tienen las ciudades en el suelo.
  const pozo = lote(x, new THREE.CircleGeometry(1, 40).rotateX(-PI / 2), plano(0x050c09, 0.97), 1), borde = lote(x, new THREE.RingGeometry(0.95, 1.06, 40).rotateX(-PI / 2), plano(0x6dff9a, 0.9), 1);
  x.capa.children.slice(-2).forEach(o => { o.renderOrder = 5; });
  const raja = grietas(x, 11, r), alma = animas(x, 34, r), tierra = terrones(x, 56, 0x4d4238);
  const hondo = -(x.h + 0.06);
  // Altura de la pieza: sube desde el fondo, queda en el aire en manos de los muertos y se apoya.
  const altura = k => (k < 0.7 ? hondo + (0.26 - hondo) * tramo(k, 0.27, 0.65) : k < 0.76 ? 0.26 : 0.26 * (1 - lim((k - 0.76) / 0.08) ** 2));
  const ang = i => ((i + 0.5) / n) * TAU;
  return (k, t) => {
    const y = altura(k), carga = tramo(k, 0.4, 0.6) * (1 - tramo(k, 0.72, 0.8));
    x.obj.visible = k > 0.27;
    x.obj.position.y = ALTO + y;
    x.obj.rotation.set(Math.sin(t * 13) * 0.02 * carga, 0, Math.cos(t * 11) * 0.02 * carga);
    if (x.previo) x.previo.position.y = ALTO + hondo * tramo(k, 0.08, 0.32);
    const abre = meseta(k, 0.02, 0.2, 0.84, 0.97);
    pozo(o => { o.position.y = 0.024; o.scale.setScalar(r * 1.1 * meseta(k, 0.12, 0.3, 0.8, 0.88) + 0.0001); });
    borde(o => { o.position.y = 0.026; o.scale.setScalar(r * 1.1 * meseta(k, 0.12, 0.3, 0.8, 0.88) + 0.0001); });
    raja(abre);
    alma(k);
    tierra(i => { const j = i % n, a = ang(j), nace = i < 28 ? 0.03 + azar(j) * 0.1 : 0.37; return { x: Math.sin(a) * r * 1.08, z: Math.cos(a) * r * 1.08, k: (k - nace) / 0.16 }; });
    mano(i => {
      const a = ang(i), brota = tramo(k, 0.02 + azar(i) * 0.1, 0.16 + azar(i) * 0.08), hunde = tramo(k, 0.23, 0.32), trae = tramo(k, 0.325, 0.38), suelta = tramo(k, 0.83, 0.88), seVa = tramo(k, 0.88 + azar(i + 5) * 0.03, 0.985);
      // Primero asoman abiertas, después se meten en el pozo y vuelven agarradas al borde de la pieza.
      const libre = 1 - trae, alto = -0.46 * S + brota * 0.4 * S - hunde * 0.5 * S;
      const agarrada = y + 0.02 - 0.395 * S, py = libre * alto + trae * (agarrada + suelta * 0.05) - seVa * 0.62 * S;
      const lejos = r * (1.12 - 0.02 * trae) + 0.055 + suelta * 0.05;
      return {
        x: Math.sin(a) * lejos, y: py, z: Math.cos(a) * lejos, giro: a + PI, talla: S,
        inclina: libre * (0.22 * brota - 0.1) - 0.1 * trae + Math.sin(t * 3 + i * 1.7) * 0.09 * libre - suelta * 0.12, ladea: Math.sin(t * 2.6 + i * 2) * 0.14 * libre,
        dobla: 0.2 * hunde * libre + 0.12 * trae - suelta * 0.2, cierra: Math.max(0.12 * libre, hunde * libre, trae * 0.62) * (1 - suelta * 0.85), inquieta: libre * brota + suelta,
      };
    }, t);
  };
}

function manosCamino(x) {
  const n = 10, S = 0.78, mano = manos(x, n, x.recorta(HUESO()));
  const medio = (x.a + x.b) / 2, raja = grietas({ ...x, capa: x.propio }, 10, 0.26, x.l * 1.5, 0.45), alma = animas({ ...x, capa: x.propio }, 22, 0.32, 0.1, 0.72, 0.16), tierra = terrones(x, 48, 0x4d4238);
  const lugar = i => ({ px: x.a + ((Math.floor(i / 2) + 0.5) / (n / 2)) * x.l, lado: i % 2 ? 1 : -1, nace: 0.04 + (i / n) * 0.42 });
  return (k, t) => {
    // Las manos salen de a pares, tiran del borde y el camino va quedando arriba.
    x.hasta(x.a + x.l * lim((k - 0.14) / 0.5));
    x.obj.position.y = ALTO - 0.05 * (1 - tramo(k, 0.2, 0.68)) + Math.sin(t * 24) * 0.004 * meseta(k, 0.1, 0.2, 0.6, 0.7);
    x.propio.position.x = medio;
    raja(meseta(k, 0.02, 0.35, 0.72, 0.95));
    alma(k);
    tierra(i => { const l = lugar(i % n); return { x: l.px, z: l.lado * 0.17, k: (k - l.nace) / 0.2 }; });
    mano(i => {
      const l = lugar(i), brota = rebote((k - l.nace) / 0.12), agarra = tramo(k, l.nace + 0.13, l.nace + 0.22), seVa = tramo(k, 0.74 + i * 0.012, 0.86 + i * 0.012);
      if (k < l.nace) return null;
      return {
        x: l.px, y: (-0.46 + brota * 0.33 - agarra * 0.18) * S - seVa * 0.32 * S - 0.0001, z: l.lado * (0.185 - agarra * 0.012), giro: l.lado > 0 ? PI : 0, talla: S,
        inclina: agarra * 0.12, ladea: Math.sin(t * 5 + i) * 0.12 * (1 - agarra), dobla: agarra * 0.5, cierra: 0.08 + agarra * 0.6 * (1 - seVa), inquieta: 1 - agarra,
      };
    }, t);
  };
}

// ---------- Roma

const MADERA = 0x9a6d3c;
function legionarios(x, n) {
  const capa = M(x.color, { roughness: 0.6 });
  return Array.from({ length: n }, () => {
    const c = crearCaminante({ crear: col => crearPersona('roma', col) }, capa);
    x.prestado.add(c.g);
    return c;
  });
}
// Grúa de madera: mástil inclinado, contrapeso y un bloque de mármol colgando.
function grua(x) {
  const g = new THREE.Group(), pluma = new THREE.Group(), carga = new THREE.Group(), palo = M(MADERA), soga = M(0xd8c9a0);
  caja(g, 0.2, 0.03, 0.2, palo);
  cil(g, 0.014, 0.018, 0.5, 6, palo, 0, 0.03, 0);
  const rueda = cil(g, 0.085, 0.085, 0.045, 12, M(0x7a5230), 0, 0.06, 0.09);
  rueda.rotation.x = PI / 2;
  pluma.position.y = 0.5;
  g.add(pluma);
  const viga = cil(pluma, 0.011, 0.016, 0.72, 6, palo, 0, 0, 0);
  viga.position.set(0.2, 0.1, 0); viga.rotation.z = -1.1;
  carga.position.set(0.51, 0.255, 0);
  pluma.add(carga);
  cil(carga, 0.004, 0.004, 0.24, 4, soga, 0, -0.24, 0);
  const bloque = caja(carga, 0.11, 0.08, 0.09, M(0xf0ebdf), 0, -0.32, 0);
  x.prestado.add(g);
  return { g, pluma, carga, bloque, rueda };
}

function obraRomana(x) {
  const ciudad = x.nivel === 2, r = x.r + 0.07, H = x.h, N = ciudad ? 12 : 8, pisos = ciudad ? 3 : 2, cursos = ciudad ? 8 : 6;
  const poste = lote(x, new THREE.CylinderGeometry(0.011, 0.014, 1, 6).translate(0, 0.5, 0), mate(MADERA), N), travesano = lote(x, new THREE.BoxGeometry(1, 0.016, 0.022), mate(0xb98a52), N * pisos), cruz = lote(x, new THREE.BoxGeometry(1, 0.011, 0.012), mate(0x7f5a30), N);
  const tabla = lote(x, new THREE.BoxGeometry(1, 0.012, 1), mate(0xc79a5e), 3), bloque = lote(x, new THREE.BoxGeometry(0.1, 0.06, 0.07), mate(0xf3eee2), ciudad ? 44 : 28);
  const polvo = lote(x, esfera(), plano(0xe9dcc0, 0.6), 30), papel = lote(x, new THREE.PlaneGeometry(0.035, 0.022), new THREE.MeshBasicMaterial({ color: 0xc8202c, side: THREE.DoubleSide }), 34), hoja = lote(x, new THREE.PlaneGeometry(0.03, 0.02), new THREE.MeshBasicMaterial({ color: 0xf2c84b, side: THREE.DoubleSide }), 34);
  const gente = legionarios(x, ciudad ? 7 : 5), gr = ciudad ? grua(x) : null;
  const lado = 2 * r * Math.sin(PI / N), A0 = 0.16, A1 = 0.78;
  const paso = new THREE.Object3D();
  return (k, t) => {
    // La obra sube por hileras: un tirón y una pausa.
    const v = lim((k - A0) / (A1 - A0)) * cursos, h = ((Math.floor(v) + suave((v % 1) * 2.2)) / cursos) * (H + 0.03), listo = k >= A1;
    x.obj.visible = k > A0;
    x.bajo(listo ? 99 : Math.max(0.004, h));
    if (x.previo) x.previo.position.y = ALTO - (H + 0.1) * tramo(k, 0.02, A0);
    const cae = tramo(k, 0.8, 0.92), borra = tramo(k, 0.89, 0.97), cuelga = o => { o.rotateX(cae * cae * 1.5); };
    // Los postes giran sobre su base al desarmar: todo lo demás cuelga de ellos.
    const enPoste = (a, alto) => { paso.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); paso.rotation.set(0, a, 0); cuelga(paso); paso.updateMatrix(); return new THREE.Vector3(0, alto, 0).applyMatrix4(paso.matrix); };
    const sube = i => rebote((k - (i / N) * 0.09) / 0.08);
    poste((o, i) => { const a = (i / N) * TAU; o.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); o.rotation.set(0, a, 0); cuelga(o); const s = sube(i) * (1 - borra); o.scale.set(s, (H + 0.1) * s, s); });
    travesano((o, j) => {
      const i = j % N, piso = Math.floor(j / N), a = ((i + 0.5) / N) * TAU, s = rebote((k - 0.05 - (i / N) * 0.08 - piso * 0.025) / 0.07) * (1 - borra);
      o.position.copy(enPoste(a, ((piso + 1) / (pisos + 0.35)) * (H + 0.1))); o.rotation.set(0, a, 0); cuelga(o); o.scale.set(lado * 1.05 * s, s, s);
    });
    cruz((o, i) => { if (i % 2) return; const a = ((i + 0.5) / N) * TAU, s = rebote((k - 0.1 - (i / N) * 0.06) / 0.06) * (1 - borra); o.position.copy(enPoste(a, (H + 0.1) * 0.33)); o.rotation.set(0, a, 0); cuelga(o); o.rotateZ(0.7 * (i % 4 ? 1 : -1)); o.scale.set(lado * 1.25 * s, s, s); });
    // Unos tablones cruzan la obra y van subiendo con ella.
    tabla((o, i) => { if (k < A0 || listo) return; const z = ((i + 0.5) / 3 - 0.5) * 1.8 * r, w = 2.06 * Math.sqrt(Math.max(0, r * r - z * z)); o.position.set(0, h + 0.03, z); o.rotation.y = (azar(i) - 0.5) * 0.1; o.scale.set(w, 1, 0.062); });
    bloque((o, i) => {
      const u = ((k - A0 + 0.06) / (A1 - A0) - (i / (ciudad ? 44 : 28)) * 0.86) / 0.14;
      if (u <= 0 || u >= 1) return;
      const a = i * 2.4, r1 = x.r * (0.3 + azar(i) * 0.6), q = r + 0.35 + (r1 - r - 0.35) * u;
      o.position.set(Math.sin(a) * q, 0.05 + (h + 0.02) * u + Math.sin(u * PI) * 0.5, Math.cos(a) * q); o.rotation.set(u * 5, a, (1 - u) * 3); o.scale.setScalar(Math.min(1, u * 5, (1 - u) * 8 + 0.4) * (ciudad ? 1 : 0.85));
    });
    gente.forEach((c, i) => {
      const a = (i / gente.length) * TAU + 0.35 + (k < 0.12 ? (1 - k / 0.12) * -0.5 : 0) + tramo(k, 0.2, 0.7) * 0.9, festeja = tramo(k, 0.84, 0.9), s = 2.3 * rebote(k / 0.09) * (1 - tramo(k, 0.96, 1));
      c.g.position.set(Math.sin(a) * (r + 0.12), Math.abs(Math.sin(t * (festeja ? 9 : 12) + i)) * (0.012 + festeja * 0.09), Math.cos(a) * (r + 0.12));
      // Mientras trabajan miran la obra; al caminar alrededor, hacia adelante.
      c.g.rotation.y = a + PI / 2;
      c.g.rotation.z = Math.sin(t * 12 + i * 2) * 0.16 * meseta(k, 0.12, 0.18, 0.74, 0.8);
      c.g.scale.setScalar(s + 0.0001);
      c.andar(t + i, 0.7);
    });
    if (gr) {
      const s = 1.05 * rebote((k - 0.04) / 0.1) * (1 - tramo(k, 0.84, 0.92)) + 0.0001, vaiven = Math.sin(k * 26);
      gr.g.position.set(-r - 0.2, 0, -0.12); gr.g.scale.setScalar(s); gr.pluma.rotation.y = 0.35 + vaiven * 0.75; gr.pluma.position.y = 0.42 + h * 0.4; gr.rueda.rotation.y = k * 60;
      gr.carga.rotation.z = Math.cos(k * 26) * 0.2; gr.bloque.visible = vaiven < 0.75;
    }
    polvo((o, i) => { const nace = i < 14 ? A0 + (Math.floor(i / 2) / 7) * 0.55 : 0.88, u = (k - nace) / 0.1; if (u <= 0 || u >= 1) return; const a = i * 2.4; o.position.set(Math.sin(a) * (r + u * 0.16), 0.03 + u * 0.1, Math.cos(a) * (r + u * 0.16)); o.scale.setScalar(Math.sin(u * PI) * 0.07); });
    const fiesta = (o, i, corre) => { const u = (k - 0.82 - azar(i + corre) * 0.05) / 0.13; if (u <= 0 || u >= 1) return; const a = i * 2.4 + corre, d = x.r * (0.25 + azar(i + corre + 4) * 1.1) * Math.sqrt(u); o.position.set(Math.sin(a) * d, H * 0.7 + u * 0.75 - u * u * 0.95, Math.cos(a) * d); o.rotation.set(t * 7 + i, t * 5, i); o.scale.setScalar(1.2 * Math.min(1, (1 - u) * 5)); };
    papel((o, i) => fiesta(o, i, 0)); hoja((o, i) => fiesta(o, i, 60));
  };
}

function marchaRomana(x) {
  const losa = lote(x, new THREE.BoxGeometry(0.05, 0.022, 0.045), mate(0x8d8a86), 34), polvo = lote(x, esfera(), plano(0xe2d3b0, 0.55), 22), gente = legionarios(x, 6);
  return (k, t) => {
    const f = x.a + x.l * lim((k - 0.1) / 0.7);
    x.hasta(f);
    x.obj.position.y = ALTO;
    // La columna marcha de a dos por delante de la obra, y las losas caen detrás de ella.
    gente.forEach((c, i) => {
      const fila = Math.floor(i / 2), px = f + 0.07 + fila * 0.095, s = 1.55 * rebote((k - fila * 0.02) / 0.09) * (1 - tramo(k, 0.86 - fila * 0.03, 0.95 - fila * 0.03));
      c.g.position.set(px, Math.abs(Math.sin(t * 9 + (i % 2))) * 0.007 + 0.002, i % 2 ? 0.042 : -0.042);
      c.g.scale.setScalar(s + 0.0001);
      c.andar(t, 1);
    });
    losa((o, i) => {
      const fin = x.a + (Math.floor(i / 2) + 0.5) / 17 * x.l, u = 1 - (fin - f + 0.02) / 0.24, l = i % 2 ? 1 : -1;
      if (u <= 0 || u >= 1.05 || k < 0.03) return;
      const c = lim(u);
      o.position.set(fin, 0.02 + Math.sin(c * PI) * 0.26, l * (0.34 - 0.29 * c)); o.rotation.set((1 - c) * 6 * l, 0, (1 - c) * 2); o.scale.setScalar(Math.min(1, c * 5));
    });
    polvo((o, i) => { const u = lim((k - 0.12 - (i / 22) * 0.66) / 0.14); if (u <= 0 || u >= 1) return; o.position.set(x.a + (i / 22) * x.l, 0.03 + u * 0.07, (i % 2 ? 1 : -1) * (0.1 + u * 0.1)); o.scale.setScalar(Math.sin(u * PI) * 0.045); });
  };
}

// ---------- Egipto

const ARENA = 0xe6c583;
// Médano de radio 1 y alto 1, con ondas. El borde llega a cero para fundirse con el suelo.
function medano() {
  const g = new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), anillos = 12, pos = [], idx = [];
  g.dispose();
  for (let a = 0; a <= anillos; a++) for (let s = 0; s < 48; s++) {
    const r = a / anillos, t = (s / 48) * TAU, y = Math.pow(1 - r * r, 0.85) * (1 + Math.sin(t * 3 + r * 6) * 0.05 * r) + (1 - r) * r * 0.12 * Math.sin(t * 7 + r * 14);
    pos.push(Math.cos(t) * r, y, Math.sin(t) * r);
  }
  for (let a = 0; a < anillos; a++) for (let s = 0; s < 48; s++) { const p = a * 48 + s, q = a * 48 + (s + 1) % 48; idx.push(p, q, p + 48, q, q + 48, p + 48); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}
const brillo = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

function arenaEgipcia(x) {
  const r = x.r, H = x.h, cumbre = H * 1.22 + 0.1;
  const duna = lote(x, medano(), mate(ARENA, { roughness: 1, flatShading: false }), 1), grano = lote(x, new THREE.OctahedronGeometry(1, 0), mate(0xf3d999, { emissive: 0x6a4e18, emissiveIntensity: 0.4 }), 170);
  const sol = lote(x, new THREE.CylinderGeometry(0.2, 0.2, 0.035, 28).rotateX(PI / 2), mate(0xffcf40, { metalness: 0.5, roughness: 0.3, emissive: 0xff9a10, emissiveIntensity: 0.75 }), 1), rayo = lote(x, new THREE.ConeGeometry(0.03, 0.13, 4).translate(0, 0.29, 0), mate(0xffe08a, { emissive: 0xffa820, emissiveIntensity: 0.8 }), 12);
  const haz = lote(x, new THREE.CylinderGeometry(0.17, 1, 1, 32, 1, true).translate(0, 0.5, 0), brillo(0xffd36a, 0.2), 1), aro = lote(x, new THREE.RingGeometry(0.86, 1, 48).rotateX(-PI / 2), brillo(0xffe28a, 0.9), 2);
  const chispa = lote(x, new THREE.OctahedronGeometry(1, 0), plano(0xfff0b0), 26);
  const alto = H + 0.75;
  return (k, t) => {
    const crece = tramo(k, 0.06, 0.36), vacia = tramo(k, 0.44, 0.84);
    x.obj.visible = k > 0.22;
    x.obj.position.y = ALTO - (H + 0.05) * (1 - tramo(k, 0.24, 0.42));
    if (x.previo) { x.previo.visible = k < 0.36; x.previo.position.y = ALTO - H * tramo(k, 0.18, 0.36); }
    // La arena se junta en un médano y después se escurre desde arriba: la ciudad aparece por la punta.
    duna(o => { const w = r * (0.7 + 0.75 * crece + 0.3 * vacia); o.position.y = 0.002 - vacia * 0.02; o.rotation.y = -k * 2.4; o.scale.set(w * Math.min(1, k * 14), Math.max(0.0001, cumbre * crece * (1 - vacia)), w * Math.min(1, k * 14)); });
    grano((o, i) => {
      const a0 = i * 2.4;
      if (i < 100) {
        // Remolino que trae la arena desde afuera.
        const u = (k - azar(i) * 0.3) / 0.2;
        if (u <= 0 || u >= 1) return;
        const q = r * (2.1 - 1.5 * u), a = a0 - u * 5;
        o.position.set(Math.cos(a) * q, 0.03 + Math.sin(u * PI) * (0.2 + azar(i + 8) * 0.65), Math.sin(a) * q); o.scale.setScalar(0.017 * Math.sin(u * PI) + 0.004);
      } else {
        // Chorros que bajan por la ladera.
        const u = (k - 0.44 - azar(i) * 0.3) / 0.13;
        if (u <= 0 || u >= 1) return;
        const q = r * (0.35 + u * 1.15), y = cumbre * (1 - tramo(k, 0.44, 0.84)) * Math.max(0, 1 - (q / (r * 1.6)) ** 2);
        o.position.set(Math.cos(a0) * q, y + 0.02 + Math.sin(u * PI) * 0.04, Math.sin(a0) * q); o.scale.setScalar(0.018 * Math.sin(u * PI) + 0.003);
      }
      o.rotation.set(i + t * 4, i, 0);
    });
    const s = rebote((k - 0.02) / 0.14) * (1 - tramo(k, 0.86, 0.97)), y = alto + Math.sin(t * 2) * 0.02 + tramo(k, 0.86, 0.97) * 0.4;
    // El disco se inclina un poco hacia la cámara, que siempre mira desde arriba.
    sol(o => { o.position.y = y; o.rotation.set(-0.55, 0, 0); o.scale.setScalar(s + 0.0001); });
    rayo((o, i) => { o.position.y = y; o.rotation.set(-0.55, 0, 0); o.rotateZ((i / 12) * TAU + t * 0.5); o.scale.setScalar(s * (i % 2 ? 0.82 : 1) + 0.0001); });
    haz(o => { const b = meseta(k, 0.12, 0.24, 0.84, 0.93); o.scale.set(r * 1.15 * b + 0.0001, y, r * 1.15 * b + 0.0001); });
    aro((o, i) => { const u = (k - 0.8 - i * 0.05) / 0.15; if (u <= 0 || u >= 1) return; o.position.y = 0.02; o.scale.setScalar(r * (0.9 + u * 0.9) * (1 - Math.max(0, u - 0.8))); });
    chispa((o, i) => { const u = (k - 0.72 - azar(i) * 0.14) / 0.13; if (u <= 0 || u >= 1) return; const a = i * 2.4, q = r * (0.3 + azar(i + 5) * 0.8); o.position.set(Math.cos(a) * q, 0.1 + azar(i + 2) * H + u * 0.2, Math.sin(a) * q); o.rotation.y = t * 6; o.scale.set(0.5, 1.6, 0.5).multiplyScalar(0.03 * Math.sin(u * PI)); });
  };
}

// Escarabajo sagrado. Mira hacia +x; las alas se abren al final.
function escarabajo(x) {
  const g = new THREE.Group(), azul = M(0x1f7f8c, { metalness: 0.45, roughness: 0.3 }), osc = M(0x14323c), oro = M(0xf2c84b, { metalness: 0.55, roughness: 0.35 });
  const bola = (padre, mat, px, py, pz, sx, sy, sz) => { const m = new THREE.Mesh(esfera(2), mat); m.position.set(px, py, pz); m.scale.set(sx, sy, sz); m.castShadow = true; padre.add(m); return m; };
  bola(g, osc, -0.01, 0.03, 0, 0.055, 0.02, 0.04);
  bola(g, azul, 0.05, 0.034, 0, 0.022, 0.02, 0.034);
  bola(g, oro, 0.076, 0.032, 0, 0.012, 0.011, 0.02);
  const alas = [1, -1].map(l => { const p = new THREE.Group(); p.position.set(0.035, 0.036, 0); g.add(p); bola(p, azul, -0.045, 0.008, l * 0.019, 0.052, 0.022, 0.021); bola(p, oro, -0.045, 0.022, l * 0.02, 0.03, 0.01, 0.004); return p; });
  const patas = [];
  for (const l of [1, -1]) for (const px of [0.035, 0, -0.035]) { const p = new THREE.Group(); p.position.set(px, 0.026, l * 0.03); g.add(p); const h = caja(p, 0.007, 0.006, 0.042, osc, 0, 0, l * 0.02); h.rotation.x = l * 0.5; patas.push(p); }
  x.propio.add(g);
  return { g, alas, patas };
}

function escarabajoCamino(x) {
  const e = escarabajo(x);
  const bola = lote(x, esfera(2), mate(0xffc93c, { metalness: 0.4, roughness: 0.35, emissive: 0xff9a10, emissiveIntensity: 0.6 }), 1), veta = lote(x, new THREE.TorusGeometry(1, 0.09, 6, 24), mate(0xfff0b0, { emissive: 0xffb020, emissiveIntensity: 0.7 }), 2);
  const monton = lote(x, medano(), mate(ARENA, { roughness: 1, flatShading: false }), 5), grano = lote(x, new THREE.OctahedronGeometry(1, 0), mate(0xf3d999, { emissive: 0x6a4e18, emissiveIntensity: 0.4 }), 90), luz = lote(x, new THREE.OctahedronGeometry(1, 0), plano(0xfff0b0), 30);
  const R = 0.105;
  return (k, t) => {
    const f = x.a + x.l * lim((k - 0.16) / 0.6), entra = rebote(k / 0.12), vuela = tramo(k, 0.8, 1), explota = tramo(k, 0.78, 0.84);
    x.hasta(f - 0.02);
    x.obj.position.y = ALTO;
    // Montones de arena que tapan el trazado y desaparecen cuando pasa la bola.
    monton((o, i) => { const px = x.a + ((i + 0.5) / 5) * x.l, m = tramo(k, 0.02, 0.14) * (1 - tramo(f, px - 0.13, px + 0.07)); o.position.set(px, 0.002, 0); o.rotation.y = i * 1.7; o.scale.set(0.16 * m + 0.0001, 0.07 * m + 0.0001, 0.15 * m + 0.0001); });
    bola(o => { o.position.set(f + 0.02, R + 0.015, 0); o.rotation.z = -f / R; o.scale.setScalar(R * entra * (1 + explota * 0.5) * (1 - tramo(k, 0.82, 0.86)) + 0.0001); });
    veta((o, i) => { o.position.set(f + 0.02, R + 0.015, 0); o.rotation.set(0, 0, -f / R); o.rotateY(i ? PI / 2 : 0.2); o.scale.setScalar(R * entra * (1 + explota * 0.5) * (1 - tramo(k, 0.82, 0.86)) + 0.0001); });
    // Empuja la bola desde atrás y al terminar se va volando.
    e.g.position.set(f - 0.14 + vuela * 0.35, 0.045 + vuela * vuela * 0.9, Math.sin(vuela * 5) * 0.1);
    e.g.rotation.set(0, 0, 0.3 * (1 - vuela) + vuela * 0.5);
    e.g.scale.setScalar(1.35 * entra * (1 - tramo(k, 0.93, 1)) + 0.0001);
    e.alas.forEach((a, i) => { a.rotation.set((i ? 1 : -1) * tramo(k, 0.79, 0.84) * (0.7 + Math.sin(t * 60) * 0.35), (i ? 1 : -1) * tramo(k, 0.79, 0.84) * 0.8, 0); });
    e.patas.forEach((p, i) => { p.rotation.y = Math.sin(t * 22 + (i % 2) * PI) * 0.45 * (1 - vuela); });
    grano((o, i) => {
      const px = x.a + azar(i) * x.l, u = (f - px + 0.08) / 0.26;
      if (u <= 0 || u >= 1 || k > 0.84) return;
      const l = i % 2 ? 1 : -1;
      o.position.set(px + u * 0.05, 0.02 + Math.sin(u * PI) * (0.06 + azar(i + 5) * 0.14), l * (0.05 + u * (0.12 + azar(i + 9) * 0.14))); o.rotation.set(i + t * 5, i, 0); o.scale.setScalar(0.014 * (1 - u * 0.6));
    });
    luz((o, i) => { const u = (k - 0.8) / 0.16; if (u <= 0 || u >= 1) return; const a = i * 2.4, d = (0.08 + azar(i) * 0.3) * Math.sqrt(u); o.position.set(x.b - 0.02 + Math.cos(a) * d, 0.1 + azar(i + 3) * 0.3 * u, Math.sin(a) * d); o.rotation.y = t * 6; o.scale.set(0.5, 1.6, 0.5).multiplyScalar(0.03 * (1 - u)); });
  };
}

// ---------- Lista

export const APARICIONES = {
  muertos: {
    dura: { camino: 2.4, aldea: 3.2, ciudad: 3.8 },
    nota: {
      camino: 'Manos de esqueleto rompen la tierra de a pares y tiran del camino hasta sacarlo.',
      aldea: 'El suelo se raja con luz verde, asoman las manos, se hunden y vuelven cargando el pueblo.',
      ciudad: 'Siete manos abren un pozo y suben la ciudad en alto. La apoyan, la sueltan y vuelven a la tumba.',
    },
    camino: manosCamino, pieza: manosTraen,
  },
  roma: {
    dura: { camino: 2.6, aldea: 3.2, ciudad: 4 },
    nota: {
      camino: 'Una columna de legionarios marcha y las losas van cayendo en su lugar detrás de ella.',
      aldea: 'Los legionarios arman un andamio y levantan el pueblo hilera por hilera.',
      ciudad: 'Andamios, bloques de mármol y una grúa. Al terminar, el andamio cae y los legionarios festejan.',
    },
    camino: marchaRomana, pieza: obraRomana,
  },
  egipto: {
    dura: { camino: 2.6, aldea: 3.2, ciudad: 3.8 },
    nota: {
      camino: 'Un escarabajo sagrado empuja una bola de sol que barre la arena y descubre el camino. Al final sale volando.',
      aldea: 'El viento junta un médano bajo el disco del sol. La arena se escurre y el pueblo queda a la vista.',
      ciudad: 'El sol baja un haz de luz, se levanta un médano enorme y al escurrirse aparece la ciudad.',
    },
    camino: escarabajoCamino, pieza: arenaEgipcia,
  },
};

// Hace nacer obj en su lugar. tipo: 'camino', 'aldea' o 'ciudad'. previo es el pueblo que la ciudad reemplaza.
// Devuelve cuánto dura, o 0 si ese imperio todavía no tiene la suya.
export function nacer(m, civ, tipo, obj, { escala = 1, r = 0, color, previo = null, alTerminar = () => {} } = {}) {
  const A = APARICIONES[civ];
  if (!A) return 0;
  const camino = tipo === 'camino', dura = A.dura[tipo], capa = new THREE.Group(), propio = new THREE.Group(), prestado = new THREE.Group();
  const suelo = new THREE.Plane(new THREE.Vector3(0, 1, 0), -ALTO), corte = new THREE.Plane(new THREE.Vector3(0, -1, 0), 99);
  const eje = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), obj.rotation.y), centro = obj.position.clone().setY(ALTO), giro = obj.rotation.clone();
  // Largo real de la calzada, medido sobre su propio eje. Nace desde la punta que ya tiene un pueblo o una ciudad.
  const medir = () => {
    const caja3 = new THREE.Box3(), v = new THREE.Vector3(), inversa = obj.updateWorldMatrix(true, true) || obj.matrixWorld.clone().invert();
    obj.traverse(o => { if (!o.isMesh) return; const q = o.geometry.attributes.position, mt = inversa.clone().multiply(o.matrixWorld); for (let i = 0; i < q.count; i++) caja3.expandByPoint(v.fromBufferAttribute(q, i).applyMatrix4(mt)); });
    let a = Math.max(-0.4, caja3.min.x), b = Math.min(0.4, caja3.max.x);
    if (b < -a - 0.02) { capa.rotation.y += PI; eje.negate(); [a, b] = [-b, -a]; }
    Object.assign(x, { a: a - 0.01, b: b + 0.01, l: b - a + 0.02 });
  };
  capa.position.copy(centro);
  capa.rotation.copy(giro);
  // propio: se tira entero al final. prestado: usa materiales compartidos con el resto del juego, solo se tiran las formas.
  capa.add(propio, prestado);
  // La pieza usa copias de sus materiales mientras dura, para poder cortarla sin tocar a las demás.
  const cambiados = [];
  const cortar = (o, planos) => {
    const copias = new Map();
    o.traverse(h => {
      if (!h.isMesh) return;
      const de = h.material, copia = q => { if (!copias.has(q)) { const c = q.clone(); c.side = THREE.DoubleSide; c.clippingPlanes = planos; c.clipShadows = true; copias.set(q, c); } return copias.get(q); };
      h.material = Array.isArray(de) ? de.map(copia) : copia(de);
      cambiados.push([h, de]);
    });
  };
  const x = {
    m, obj, capa, propio, prestado, previo, r, h: 0, color, nivel: tipo === 'ciudad' ? 2 : 1,
    recorta: mat => { mat.clippingPlanes = [suelo]; return mat; },
    // Muestra el camino solo hasta f, a lo largo de su propio eje.
    hasta: f => { corte.normal.copy(eje).negate(); corte.constant = eje.dot(centro) + f; },
    // Muestra la pieza solo por debajo de una altura.
    bajo: h => { corte.normal.set(0, -1, 0); corte.constant = ALTO + h; },
  };
  let paso = null, listo = false;
  const fin = () => {
    if (listo) return;
    listo = true;
    for (const [h, de] of cambiados) { for (const c of [h.material].flat()) c.dispose(); h.material = de; }
    if (previo) m.sacarPieza(previo);
    obj.visible = true;
    obj.position.copy(centro); obj.rotation.copy(giro); obj.scale.setScalar(escala);
    m.piezas.remove(capa);
    capa.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); let p = o; while (p && p !== prestado) p = p.parent; if (!p) { o.material.dispose(); if (o.isInstancedMesh) o.dispose(); } });
    alTerminar();
  };
  m.r.localClippingEnabled = true;
  obj.visible = false;
  m.animar(dura, k => {
    if (listo) return;
    if (!paso) {
      // Se arma en el primer cuadro: recién ahí la pieza quedó con su forma definitiva.
      const caja3 = new THREE.Box3().setFromObject(obj);
      x.h = caja3.max.y - ALTO;
      if (camino) medir();
      cortar(obj, [suelo, corte]);
      if (previo) cortar(previo, [suelo]);
      paso = A[camino ? 'camino' : 'pieza'](x);
      m.piezas.add(capa);
      obj.visible = true;
    }
    if (k < 1) paso(k, k * dura); else fin();
  });
  return dura;
}
