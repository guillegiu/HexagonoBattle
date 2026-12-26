// Cómo aparece el puerto de cada imperio cuando el poblado ya llegó. Mismas ideas que apariciones.js, sobre el agua.
// Todo va en coordenadas del puerto: +x mar adentro, el agua en y = 0 y el piso del muelle en y = 0.14.

import * as THREE from 'three';
import { lote, lim, suave, tramo, rebote, azar, plano, mate, esfera } from './mudanzas.js';
import { M } from './modelos.js';
import { crearPersona, crearCaminante, caminantes } from './piezas.js';
import { meseta, brillo, mirar, polvos, cabezaDragon, petaloLoto, martillo } from './apariciones2.js';
import { manos, animas, legionarios, medano, escarabajo, HUESO } from './apariciones.js';
import { LARGO, DISCO, calendario } from './puertos.js';

const PI = Math.PI, TAU = PI * 2, PISO = 0.14;

// Gotas que saltan. donde(i) devuelve { x, z, k } o null.
function gotas(x, n, color = 0xeaf8ff) {
  const poner = lote(x, new THREE.OctahedronGeometry(1, 0), plano(color, 0.9), n);
  return donde => poner((o, i) => {
    const d = donde(i);
    if (!d || d.k <= 0 || d.k >= 1) return;
    const a = i * 2.4, v = 0.05 + azar(i) * 0.16;
    o.position.set(d.x + Math.cos(a) * v * d.k, Math.sin(d.k * PI) * (0.1 + azar(i + 9) * 0.24), d.z + Math.sin(a) * v * d.k);
    o.scale.setScalar(0.014 * (1 - d.k * 0.6) * (0.7 + azar(i + 3)));
  });
}
// Ondas que se abren sobre el agua.
function ondas(x, n, color) {
  const poner = lote(x, new THREE.RingGeometry(0.86, 1, 36).rotateX(-PI / 2), plano(color, 0.55), n);
  return donde => poner((o, i) => { const d = donde(i); if (!d || d.k <= 0 || d.k >= 1) return; o.position.set(d.x, 0.062 + i * 0.0006, d.z || 0); o.scale.setScalar(d.r * Math.sqrt(d.k) * (d.k > 0.75 ? (1 - d.k) * 4 : 1) + 0.0001); });
}

// Los legionarios salen del poblado y arman la calzada: pilares, losas y al final la fiesta.
function roma(x) {
  const grande = x.nivel === 2, filas = grande ? 5 : 4, gente = legionarios(x, filas * 2), nPil = grande ? 7 : 6, nLosa = grande ? 60 : 48;
  const pilar = lote(x, new THREE.BoxGeometry(0.05, 0.2, 0.17), mate(0xe6dfd0), nPil), losa = lote(x, new THREE.BoxGeometry(0.066, 0.022, 0.05), mate(0xa8a49a), nLosa), bloque = lote(x, new THREE.BoxGeometry(0.075, 0.055, 0.06), mate(0xf3eee2), 16);
  const polvo = lote(x, esfera(), plano(0xe9dcc0, 0.55), 26), agua = gotas(x, nPil * 9), onda = ondas(x, nPil, 0xffffff);
  const papel = lote(x, new THREE.PlaneGeometry(0.035, 0.022), new THREE.MeshBasicMaterial({ color: 0xc8202c, side: THREE.DoubleSide }), grande ? 40 : 24), hoja = lote(x, new THREE.PlaneGeometry(0.032, 0.02), new THREE.MeshBasicMaterial({ color: 0xf2c84b, side: THREE.DoubleSide }), grande ? 40 : 24);
  const L = x.b - x.a, A0 = 0.08, A1 = 0.74, llega = px => A0 + (A1 - A0) * (px - x.a) / L;
  return (k, t) => {
    const f = x.a + L * lim((k - A0) / (A1 - A0));
    // El frente de obra va apenas adelante de la primera fila.
    x.hasta(k < A0 ? -9 : k >= A1 ? 9 : f + 0.05);
    pilar((o, i) => {
      const px = x.a + (i + 0.5) / nPil * L, s = (k - llega(px) + 0.17) / 0.09;
      if (s <= 0 || f > px + 0.08) return;
      o.position.set(px, -0.24 + 0.25 * rebote(s), 0); o.scale.setScalar(1);
    });
    agua(i => { const px = x.a + (i % nPil + 0.5) / nPil * L; return { x: px, z: (i % 2 ? 1 : -1) * 0.08, k: (k - llega(px) + 0.17) / 0.16 }; });
    onda(i => { const px = x.a + (i + 0.5) / nPil * L; return { x: px, r: 0.3, k: (k - llega(px) + 0.17) / 0.2 }; });
    losa((o, i) => {
      const fila = Math.floor(i / 3), px = x.a + (fila + 0.5) / (nLosa / 3) * L, u = 1 - (llega(px) - k) / 0.12, l = i % 3 - 1;
      if (u <= 0 || u >= 1.1 || f > px + 0.02) return;
      const c = lim(u), lado = l || (fila % 2 ? 1 : -1);
      o.position.set(px, 0.13 + Math.sin(c * PI) * 0.3, l * 0.05 + lado * (1 - c) * 0.3); o.rotation.set((1 - c) * 6 * lado, 0, (1 - c) * 2); o.scale.setScalar(Math.min(1, c * 5));
    });
    // Bloques que vuelan desde el poblado para la cabecera.
    bloque((o, i) => {
      const u = (k - 0.5 - i * 0.014) / 0.13;
      if (u <= 0 || u >= 1) return;
      o.position.set(0.1 + (x.b - 0.05) * u, 0.18 + Math.sin(u * PI) * 0.55, (azar(i) - 0.5) * 0.2 * u); o.rotation.set(u * 7, i, u * 5); o.scale.setScalar(Math.min(1, u * 6));
    });
    gente.forEach((c, i) => {
      const fila = Math.floor(i / 2), l = i % 2 ? 1 : -1, fiesta = tramo(k, 0.76, 0.82), puesto = x.b - 0.12 - fila * (grande ? 0.2 : 0.21);
      const marcha = f - 0.02 - fila * 0.105, px = marcha + (puesto - marcha) * fiesta, sale = rebote((k - 0.01 - fila * 0.035) / 0.07) * (1 - tramo(k, 0.93 + fila * 0.006, 0.985));
      // Mientras la fila todavía no entró al muelle viene bajando por la pasarela.
      const atras = Math.max(0, x.a - px);
      c.g.position.set(Math.max(px, x.a - 0.02), PISO + atras * 0.1 + Math.abs(Math.sin(t * 9 + i % 2)) * 0.008 + fiesta * Math.abs(Math.sin(t * 8 + i * 0.7)) * 0.075, l * (0.036 + fiesta * 0.03) - Math.min(atras, 0.4) * 0.75);
      c.g.rotation.y = fiesta * l * -PI / 2;
      c.g.scale.setScalar(1.75 * sale + 0.0001);
      c.andar(t, 1 - fiesta * 0.8);
    });
    polvo((o, i) => { const px = x.a + (i + 0.5) / 26 * L, u = (k - llega(px)) / 0.12; if (u <= 0 || u >= 1) return; o.position.set(px, 0.13 + u * 0.08, (i % 2 ? 1 : -1) * (0.07 + u * 0.12)); o.scale.setScalar(Math.sin(u * PI) * 0.045); });
    const fiesta = (o, i, corre) => { const u = (k - 0.76 - azar(i + corre) * 0.07) / 0.17; if (u <= 0 || u >= 1) return; const a = i * 2.4 + corre, d = (0.1 + azar(i + corre + 4) * 0.42) * Math.sqrt(u); o.position.set(x.b - 0.05 + Math.cos(a) * d - azar(i) * 0.4, 0.25 + u * 0.95 - u * u * 1.1, Math.sin(a) * d); o.rotation.set(t * 7 + i, t * 5, i); o.scale.setScalar(Math.min(1, (1 - u) * 5) * 1.1); };
    papel((o, i) => fiesta(o, i, 0)); hoja((o, i) => fiesta(o, i, 60));
  };
}

// El sol cruza el mar empujado por un escarabajo, destapa la calzada y enciende el faro.
function egipto(x) {
  const grande = x.nivel === 2, e = escarabajo(x), R = grande ? 0.15 : 0.125, L = x.b - x.a, oro = { roughness: 0.35, metalness: 0.4, emissive: 0xff9a10, emissiveIntensity: 0.8 };
  const bola = lote(x, esfera(2), mate(0xffc93c, oro), 1), veta = lote(x, new THREE.TorusGeometry(1, 0.09, 6, 24), mate(0xfff0b0, { emissive: 0xffb020, emissiveIntensity: 0.8 }), 2), aura = lote(x, esfera(2), plano(0xffc64a, 0.2), 2);
  const n = grande ? 9 : 8, monton = lote(x, medano(), mate(0xe6c583, { roughness: 1, flatShading: false }), n), grano = lote(x, new THREE.OctahedronGeometry(1, 0), mate(0xf3d999, { emissive: 0x6a4e18, emissiveIntensity: 0.4 }), 200);
  const onda = ondas(x, n, 0xfff0c0), aro = lote(x, new THREE.RingGeometry(0.88, 1, 48).rotateX(-PI / 2), plano(0xffd24a, 0.85), 3), rayo = lote(x, new THREE.ConeGeometry(0.03, 0.75, 4).translate(0, 0.5, 0), plano(0xffdc70, 0.75), 14), chispa = lote(x, new THREE.OctahedronGeometry(1, 0), plano(0xfff0b0), grande ? 60 : 40);
  const faro = grande ? 0.4 : 0.36;
  return (k, t) => {
    const crece = i => tramo(k, 0.02 + i / n * 0.14, 0.16 + i / n * 0.16), f = x.a - 0.05 + (L - 0.02) * tramo(k, 0.26, 0.74), entra = rebote((k - 0.12) / 0.1), salta = tramo(k, 0.74, 0.84), prende = tramo(k, 0.84, 0.87);
    x.hasta(k > 0.85 ? 9 : f - 0.02);
    // Una cadena de médanos sale del mar y se escurre cuando pasa el sol.
    monton((o, i) => { const px = x.a + (i + 0.5) / n * L, m = crece(i) * (1 - tramo(f, px - 0.12, px + 0.1)); o.position.set(px, -0.01, 0); o.rotation.y = i * 1.7 + k; o.scale.set(0.17 * m + 0.0001, (0.25 + (i === n - 1 ? 0.12 : azar(i) * 0.05)) * m + 0.0001, 0.21 * m + 0.0001); });
    onda(i => ({ x: x.a + (i + 0.5) / n * L, r: 0.42, k: (k - 0.02 - i / n * 0.14) / 0.2 }));
    const bx = f + 0.05 + salta * (x.b - 0.1 - f - 0.05), by = PISO + R + 0.02 + Math.sin(salta * PI) * 0.38 + salta * (faro - PISO - R), s = R * entra * (1 - salta * 0.55) * (1 + prende * 3) * (1 - tramo(k, 0.86, 0.9)) + 0.0001;
    bola(o => { o.position.set(bx, by, 0); o.rotation.z = -f / R; o.scale.setScalar(s); });
    veta((o, i) => { o.position.set(bx, by, 0); o.rotation.set(0, 0, -f / R - salta * 8); o.rotateY(i ? PI / 2 : 0.2); o.scale.setScalar(s); });
    aura((o, i) => { o.position.set(bx, by, 0); o.scale.setScalar(s * (1.45 + i * 0.5 + Math.sin(t * 7) * 0.06)); });
    // Empuja desde atrás y al final se va volando en círculo.
    const vuela = tramo(k, 0.76, 1), gira = vuela * 5;
    e.g.position.set(f - R - 0.07 + Math.sin(gira) * 0.35, PISO + 0.03 + vuela * 0.75, (1 - Math.cos(gira)) * 0.22);
    e.g.rotation.set(0, -gira, 0.25 * (1 - vuela)); e.g.scale.setScalar((grande ? 2 : 1.75) * entra * (1 - tramo(k, 0.93, 1)) + 0.0001);
    e.alas.forEach((a, i) => { const ab = tramo(k, 0.74, 0.79); a.rotation.set((i ? 1 : -1) * ab * (0.7 + Math.sin(t * 60) * 0.35), (i ? 1 : -1) * ab * 0.8, 0); });
    e.patas.forEach((p, i) => { p.rotation.y = Math.sin(t * 22 + (i % 2) * PI) * 0.45 * (1 - vuela); });
    // La arena cae al mar por los dos costados, como cascadas.
    grano((o, i) => {
      const px = x.a + azar(i) * L, u = (f - px + 0.12) / 0.42;
      if (u <= 0 || u >= 1 || k > 0.84) return;
      const l = i % 2 ? 1 : -1;
      o.position.set(px + u * 0.05, 0.14 + Math.sin(u * PI * 0.72) * (0.1 + azar(i + 5) * 0.16) - u * 0.17, l * (0.05 + u * (0.13 + azar(i + 9) * 0.16))); o.rotation.set(i + t * 5, i, 0); o.scale.setScalar(0.017 * (1 - u * 0.5));
    });
    // Estallido de luz cuando prende el faro.
    aro((o, i) => { const u = (k - 0.845 - i * 0.03) / 0.13; if (u <= 0 || u >= 1) return; o.position.set(x.b - 0.1, 0.064 + i * 0.002, 0); o.scale.setScalar((0.2 + u * (grande ? 1.1 : 0.85)) * (u > 0.8 ? (1 - u) * 5 : 1)); });
    rayo((o, i) => { const u = (k - 0.845) / 0.13; if (u <= 0 || u >= 1) return; o.position.set(x.b - 0.1, faro, 0); o.rotation.set(0, i / 14 * TAU, 0); o.rotateX(PI / 2 - 0.35 - (i % 2) * 0.5); const q = Math.sin(u * PI); o.scale.set(q, 0.4 + u, q); });
    chispa((o, i) => { const u = (k - 0.84 - azar(i) * 0.05) / 0.12; if (u <= 0 || u >= 1) return; const a = i * 2.4, d = (0.1 + azar(i) * 0.5) * Math.sqrt(u); o.position.set(x.b - 0.1 + Math.cos(a) * d, faro + 0.35 * u * azar(i + 3) - u * u * 0.3, Math.sin(a) * d); o.rotation.y = t * 6; o.scale.set(0.5, 1.6, 0.5).multiplyScalar(0.032 * (1 - u)); });
  };
}

// Manos gigantes suben a la bestia desde el fondo del mar.
function muertos(x) {
  const grande = x.nivel === 2, n = grande ? 8 : 6, S = grande ? 1.3 : 1.15, mano = manos(x, n, x.recorta(HUESO())), L = x.b - x.a, medio = (x.a + x.b) / 2;
  const claro = lote(x, new THREE.CircleGeometry(1, 40).rotateX(-PI / 2), plano(0x04120c, 0.8), 1), borde = lote(x, new THREE.RingGeometry(0.975, 1, 64).rotateX(-PI / 2), plano(0x6dff9a, 0.75), 3), haz = lote(x, new THREE.CylinderGeometry(1.15, 0.9, 1, 32, 1, true).translate(0, 0.5, 0), brillo(0x3dff9c, 0.15), 1);
  const g = new THREE.Group(); g.position.x = medio; x.capa.add(g);
  const alma = animas({ ...x, capa: g }, grande ? 50 : 34, L * 0.55, 0.12, 0.74, 0.32), agua = gotas(x, 90, 0xc8ffe0), onda = ondas(x, 5, 0xa8ffd0), golpe = lote(x, new THREE.RingGeometry(0.93, 1, 64).rotateX(-PI / 2), plano(0x7dffb8, 0.8), 2);
  const lugar = i => ({ px: x.a + 0.14 + Math.floor(i / 2) / (n / 2 - 1) * (L - 0.36), l: i % 2 ? 1 : -1, nace: 0.06 + azar(i) * 0.1 });
  return (k, t) => {
    // Sube a tirones, primero la cola y al final la cabeza, y se deja caer sobre el agua.
    const v = lim((k - 0.25) / 0.45) * 3, tira = k < 0.25 ? 0 : (Math.floor(v) + suave((v % 1) * 1.7)) / 3, sube = Math.min(1, tira), y = -0.46 + 0.56 * sube - 0.1 * tramo(k, 0.78, 0.83), incl = -0.24 * (1 - sube) + 0.05 * meseta(k, 0.6, 0.7, 0.76, 0.83);
    x.obj.visible = k > 0.24;
    x.obj.position.set(0, y + (k < 0.78 ? Math.sin(t * 26) * 0.004 : 0), 0); x.obj.rotation.z = incl;
    const abre = meseta(k, 0.02, 0.2, 0.8, 0.95);
    claro(o => { o.position.set(medio, 0.05, 0); o.scale.set(L * 0.66 * abre + 0.0001, 1, 0.36 * abre + 0.0001); });
    borde((o, i) => { const p = 1 + i * 0.13 + Math.sin(t * 3 + i) * 0.02; o.position.set(medio, 0.053 + i * 0.002, 0); o.scale.set(L * 0.66 * abre * p + 0.0001, 1, 0.36 * abre * p + 0.0001); });
    haz(o => { const b = meseta(k, 0.14, 0.3, 0.74, 0.9); o.position.set(medio, 0.01, 0); o.scale.set(L * 0.6 * b + 0.0001, 0.75 * b + 0.0001, 0.32 * b + 0.0001); });
    alma(k);
    agua(i => { if (i < 48) { const q = lugar(i % n); return { x: q.px, z: q.l * 0.24, k: (k - q.nace) / 0.15 }; } return { x: x.a + azar(i) * L, z: (i % 2 ? 1 : -1) * 0.14, k: (k - 0.8 - azar(i) * 0.02) / 0.15 }; });
    onda(i => ({ x: x.a + (i + 0.5) / 5 * L, r: 0.4, k: (k - 0.27 - i * 0.09) / 0.2 }));
    golpe((o, i) => { const u = (k - 0.81 - i * 0.04) / 0.15; if (u <= 0 || u >= 1) return; o.position.set(medio, 0.064, 0); o.scale.set((L * 0.5 + u * 0.45) * (u > 0.8 ? (1 - u) * 5 : 1), 1, (0.2 + u * 0.5) * (u > 0.8 ? (1 - u) * 5 : 1)); });
    mano(i => {
      const q = lugar(i), brota = rebote((k - q.nace) / 0.14), mete = tramo(k, 0.2, 0.27), trae = tramo(k, 0.27, 0.33), suelta = tramo(k, 0.76, 0.8), seVa = tramo(k, 0.84 + azar(i + 5) * 0.03, 0.97);
      if (k < q.nace) return null;
      const libre = 1 - trae, agarra = y + 0.13 + Math.sin(incl) * q.px - 0.395 * S, py = libre * (-0.46 * S + brota * 0.42 * S - mete * 0.34 * S) + trae * (agarra + suelta * 0.12) - seVa * 0.7 * S;
      return {
        x: q.px, y: py, z: q.l * (0.17 + libre * 0.07 + suelta * 0.06), giro: q.l > 0 ? PI : 0, talla: S,
        inclina: libre * 0.2 * brota - 0.1 * trae + Math.sin(t * 3 + i * 1.7) * 0.1 * libre - suelta * 0.15, ladea: Math.sin(t * 2.6 + i * 2) * 0.16 * libre,
        dobla: 0.12 * trae - suelta * 0.2, cierra: Math.max(0.1 * libre, mete * libre, trae * 0.62) * (1 - suelta * 0.85), inquieta: libre * brota + suelta,
      };
    }, t);
  };
}

const sombra = x => { x.capa.children[x.capa.children.length - 1].castShadow = true; };
const petalo = () => new THREE.CircleGeometry(1, 6).scale(0.6, 1, 1), doble = color => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });

// Un dragón cose el mar de punta a punta y deja el paseo armado.
function china(x) {
  const grande = x.nivel === 2, N = grande ? 74 : 60, S = grande ? 1.05 : 0.88, L = x.b - x.a, cx = x.b - 0.13, cabeza = cabezaDragon(x);
  const cuerpo = lote(x, esfera(1), x.recorta(mate(0xd23a26)), N); sombra(x);
  const cresta = lote(x, new THREE.ConeGeometry(0.5, 1, 4).translate(0, 0.5, 0), x.recorta(mate(0xf2c84b, { metalness: 0.4, roughness: 0.4 })), N / 2);
  const agua = gotas(x, 80), onda = ondas(x, 8, 0xffffff), tabla = lote(x, new THREE.BoxGeometry(0.04, 0.018, 0.19), mate(0xc4834e), 40), F = grande ? 16 : 10;
  const farol = lote(x, new THREE.SphereGeometry(0.045, 10, 7).scale(1, 0.85, 1), mate(0xe8352a, { emissive: 0xff4a1a, emissiveIntensity: 0.7 }), F), tapa = lote(x, new THREE.CylinderGeometry(0.022, 0.022, 0.09, 8), mate(0xf2c84b), F);
  const flor = lote(x, petalo(), doble(0xffb7cf), 50), CH = grande ? 34 : 26, fuegos = [0xffd84a, 0xff5a4a, 0x7dffc8].slice(0, grande ? 3 : 2).map(c => lote(x, new THREE.OctahedronGeometry(1, 0), plano(c), CH));
  const p = new THREE.Vector3(), q = new THREE.Vector3(), CRUCES = [1, 2, 3, 4].map(i => i / 5);
  // Cinco arcos por arriba y por abajo del agua; después una espiral alrededor de la punta, para arriba.
  const lugar = (s, v) => {
    if (s < 1) return v.set(x.a + L * s, 0.13 + Math.sin(s * PI * 5) * 0.23, Math.sin(s * PI * 3) * 0.13);
    const e = s - 1, a = e * 9, r = 0.13 + Math.min(0.17, e * 0.5);
    return v.set(cx + Math.cos(a) * r, 0.13 + e * 1.05 + e * e * 1.1, Math.sin(a) * r);
  };
  return (k, t) => {
    const s0 = -0.06 + 1.06 * tramo(k, 0.02, 0.6) * 0.35 + 1.06 * lim((k - 0.02) / 0.58) * 0.65 + Math.max(0, k - 0.56) ** 1.3 * 3.6, f = x.a + L * (s0 - 0.06), chau = 1 - tramo(k, 0.88, 0.97);
    x.hasta(s0 > 1.08 ? 9 : f);
    cuerpo((o, i) => { const u = i / N, s = s0 - u * 0.62; if (s < -0.06) return; lugar(s, p); lugar(s + 0.004, q); o.position.copy(p); mirar(o, q.sub(p)); const g = 0.056 * S * (1 - u * u * 0.8) * chau * (i % 4 === 3 ? 0.9 : 1) + 0.0001; o.scale.set(g, g, g * 1.25); });
    cresta((o, i) => { const u = i * 2 / N, s = s0 - u * 0.62; if (s < -0.06) return; lugar(s, p); lugar(s + 0.004, q); const g = 0.056 * S * (1 - u * u * 0.8) * chau + 0.0001; o.position.copy(p).setY(p.y + g * 0.8); mirar(o, q.sub(p)); o.scale.set(g * 0.9, g * 1.1, g * 1.1); });
    lugar(s0 + 0.012, p); lugar(s0 + 0.03, q); cabeza.position.copy(p); cabeza.visible = p.y > -0.04 && k > 0.02; mirar(cabeza, q.sub(p)); cabeza.scale.setScalar(1.15 * S * chau + 0.0001);
    // Salpica cada vez que entra o sale.
    const cruce = i => { const u = CRUCES[i % 4]; return { x: x.a + L * (u + 0.012), z: Math.sin(u * PI * 3) * 0.13, r: 0.32, k: (s0 - u) / 0.24 - Math.floor(i / 4) % 2 * 0.15 }; };
    agua(cruce); onda(cruce);
    tabla((o, i) => { const px = x.a + (i + 0.5) / 40 * L, u = (px - f) / 0.24, c = 1 - lim(u); if (u <= 0 || u >= 1 || s0 > 1.05) return; o.position.set(px, 0.13 + Math.sin(c * PI) * 0.22 - (1 - c) * 0.25, (i % 2 ? 1 : -1) * (1 - c) * 0.18); o.rotation.set((1 - c) * 5 * (i % 2 ? 1 : -1), 0, (1 - c) * 2); });
    const luz = (o, i) => { const u = (k - 0.46 - azar(i) * 0.2) / 0.34; if (u <= 0 || u >= 1) return; o.position.set(x.a + azar(i + 2) * L, 0.2 + u * 0.85, (azar(i + 4) - 0.5) * 0.55 + Math.sin(t * 1.4 + i) * 0.03); o.rotation.z = Math.sin(t * 2 + i) * 0.12; o.scale.setScalar(Math.min(1, u * 6, (1 - u) * 5)); };
    farol(luz); tapa(luz);
    flor((o, i) => { const u = (k - 0.12 - azar(i) * 0.6) / 0.24; if (u <= 0 || u >= 1) return; o.position.set(x.a + azar(i + 1) * L + Math.sin(t * 2 + i) * 0.03, 0.05 + (1 - u) * 0.6, (azar(i + 2) - 0.5) * 0.6); o.rotation.set(t * 3 + i, i, t * 2); o.scale.setScalar(0.021 * Math.min(1, u * 5, (1 - u) * 5)); });
    fuegos.forEach((poner, n) => poner((o, i) => { const u = (k - 0.78 - n * 0.045) / 0.13; if (u <= 0 || u >= 1) return; const y = 1 - 2 * (i + 0.5) / CH, a = i * 2.4, w = Math.sqrt(1 - y * y), d = 0.4 * Math.sqrt(u); o.position.set(cx - n * 0.35 + Math.cos(a) * w * d, 0.75 + (n % 2) * 0.18 + y * d - u * u * 0.2, Math.sin(a) * w * d); o.scale.setScalar(0.024 * (1 - u) + 0.002); }));
  };
}

// La rueda del calendario rueda sobre el mar y cae acostada en su lugar.
function maya(x) {
  const grande = x.nivel === 2, L = x.b - x.a, R = grande ? 0.25 : 0.215, fin = DISCO[x.nivel], cx = LARGO[x.nivel] - 0.06, n = grande ? 10 : 9;
  const rueda = new THREE.Group(), eje = new THREE.Group(), disco = new THREE.Group(); calendario(disco, { col: M(x.color, { roughness: 0.6 }) }); disco.rotation.x = PI / 2; disco.position.z = -0.012; eje.add(disco); rueda.add(eje); x.prestado.add(rueda);
  const bloque = lote(x, new THREE.BoxGeometry(L / n - 0.012, 0.16, 0.1), x.recorta(mate(0xb9af96)), n * 2); sombra(x);
  const glifo = lote(x, new THREE.BoxGeometry(0.045, 0.012, 0.045), mate(0x35dccb, { emissive: 0x18e0d0, emissiveIntensity: 1 }), n * 2), agua = gotas(x, 90), onda = ondas(x, n, 0xbffff4), estela = lote(x, new THREE.OctahedronGeometry(1, 0), plano(0x9affee), 70);
  const aro = lote(x, new THREE.RingGeometry(0.88, 1, 48).rotateX(-PI / 2), plano(0x4af0e0, 0.85), 3), haz = lote(x, new THREE.CylinderGeometry(1, 0.94, 1, 32, 1, true).translate(0, 0.5, 0), brillo(0x4af0e0, 0.24), 1), pluma = [0x1fae7a, 0xd8482e, 0xf2c84b].map(c => lote(x, new THREE.CircleGeometry(1, 5).scale(0.28, 1, 1), doble(c), grande ? 16 : 11));
  return (k, t) => {
    const nace = rebote(k / 0.12), gira = tramo(k, 0.02, 0.18), corre = lim((k - 0.16) / 0.46), f = x.a + 0.02 + (cx - 0.2 - x.a) * (corre * 0.7 + corre * corre * 0.3), salto = lim((k - 0.62) / 0.16), golpe = 0.78;
    x.hasta(k > 0.66 ? 9 : k < 0.16 ? -9 : f + 0.02);
    // Salta girando y aterriza de plano.
    const cae = salto * salto * (3 - 2 * salto), esc = (R / 0.126) * nace * (1 - cae) + fin * cae;
    rueda.position.set(f + (cx - f) * cae, (PISO + R * nace + Math.abs(Math.sin(corre * PI * 7)) * 0.012) * (1 - cae) + (PISO + 0.004) * cae + Math.sin(salto * PI) * 0.42, 0);
    rueda.rotation.set(-PI / 2 * cae + (cae < 1 ? Math.sin(salto * PI) * -0.4 : 0), 0, 0); eje.rotation.z = -(f - x.a) / R - gira * TAU * (1 - corre) - cae * 6;
    rueda.scale.setScalar(esc + 0.0001); rueda.visible = k < 0.87;
    const brota = i => { const px = x.a + (Math.floor(i / 2) + 0.5) / n * L; return [px, (f - px + 0.42) / 0.3 + Math.max(0, k - 0.62) * 12]; };
    bloque((o, i) => { const [px, u] = brota(i); if (k < 0.1 || u <= 0 || f > px + 0.06 || k > 0.66) return; o.position.set(px, -0.18 + 0.225 * rebote(u - (i % 2) * 0.15), (i % 2 ? 1 : -1) * 0.052); o.scale.setScalar(1); });
    glifo((o, i) => { const [px, u] = brota(i); if (k < 0.1 || u <= 0.4 || f > px + 0.06 || k > 0.66) return; o.position.set(px, 0.13, (i % 2 ? 1 : -1) * 0.052); o.rotation.y = PI / 4; o.scale.setScalar(rebote(u - 0.4)); });
    agua(i => { if (i < 60) { const [px, u] = brota(i % (n * 2)); return { x: px, z: (i % 2 ? 1 : -1) * 0.12, k: k < 0.1 ? 0 : u / 0.75 }; } return { x: cx, z: 0, k: (k - golpe) / 0.13 }; });
    onda(i => { const [px, u] = brota(i * 2); return { x: px, r: 0.34, k: k < 0.1 ? 0 : u }; });
    // Chispas turquesas que salen de abajo de la rueda.
    estela((o, i) => { const w = azar(i), e = (corre - w) / 0.2; if (e <= 0 || e >= 1 || salto > 0.3) return; o.position.set(x.a + w * (cx - 0.2) - e * (0.1 + azar(i + 2) * 0.16), PISO + 0.03 + Math.sin(e * PI * 0.8) * (0.08 + azar(i + 5) * 0.16), (azar(i + 7) - 0.5) * 0.3 * e); o.rotation.y = t * 8; o.scale.setScalar(0.016 * (1 - e)); });
    aro((o, i) => { const u = (k - golpe - i * 0.03) / 0.14; if (u <= 0 || u >= 1) return; o.position.set(cx, 0.15 - i * 0.03, 0); o.scale.setScalar((0.15 + u * (grande ? 0.95 : 0.75)) * (u > 0.8 ? (1 - u) * 5 : 1)); });
    haz(o => { const b = tramo(k, golpe, golpe + 0.04) * (1 - tramo(k, 0.9, 0.99)); o.position.set(cx, PISO, 0); o.scale.set(0.13 * fin * b + 0.0001, 0.95 * b + 0.0001, 0.13 * fin * b + 0.0001); });
    pluma.forEach((poner, c) => poner((o, i) => { const n2 = i * 3 + c, u = (k - golpe - azar(n2) * 0.03) / 0.19; if (u <= 0 || u >= 1) return; const a = n2 * 2.4, d = (0.1 + azar(n2 + 3) * 0.42) * Math.sqrt(u); o.position.set(cx + Math.cos(a) * d, 0.2 + u * 1.25 - u * u * 1.2, Math.sin(a) * d); o.rotation.set(t * 4 + n2, n2, t * 3); o.scale.setScalar(0.052 * Math.min(1, (1 - u) * 4)); }));
  };
}

// Un elefante camina hacia el mar y los lotos se abren a su paso.
function india(x) {
  const grande = x.nivel === 2, L = x.b - x.a, cx = LARGO[x.nivel] - 0.04, c = crearCaminante(caminantes('india')[0], M(x.color, { roughness: 0.6 })); x.prestado.add(c.g);
  const FL = grande ? 14 : 12, P = 7, petalos = [0xffc0da, 0xf27ab0].map(col => { const p = lote(x, petaloLoto(), mate(col, { side: THREE.DoubleSide, roughness: 0.6, vertexColors: true, flatShading: false }), FL * P); sombra(x); return p; }), hoja = lote(x, new THREE.CylinderGeometry(1, 1, 0.006, 10), mate(0x3a9a58), FL);
  const G = 9, gran = [[0xffd0e2, 0.6, 0.94], [0xf48ab8, 0.78, 1], [0xd8509a, 0.95, 0.84]].map(([col, d, h], j) => { const p = lote(x, petaloLoto(), mate(col, { side: THREE.DoubleSide, roughness: 0.6, vertexColors: true, flatShading: false }), G); sombra(x); return { p, d, h, j }; });
  const losa = lote(x, new THREE.BoxGeometry(L / 10 - 0.008, 0.05, 0.2), mate(0xf6ede0), 10); sombra(x);
  const holi = polvos(x, grande ? 18 : 13, [0xff4aa0, 0xffc22a, 0x3ac8f0, 0x8a4ae0], 0.7), cae = lote(x, petalo(), doble(0xffa8cc), 60), flores = [0xffa02a, 0xffd23a].map(col => lote(x, esfera(0), mate(col), 40)), onda = ondas(x, FL, 0xffe0f0), brilla = lote(x, new THREE.OctahedronGeometry(1, 0), plano(0xffe9a0), 40);
  return (k, t) => {
    const u = lim((k - 0.1) / 0.6), f = x.a + (cx - 0.16 - x.a) * u, H = grande ? 0.48 : 0.42, W = grande ? 0.24 : 0.2;
    x.hasta(k > 0.76 ? 9 : k < 0.09 ? -9 : f + 0.13);
    // Las losas suben mojadas delante de sus patas.
    losa((o, i) => { const px = x.a + (i + 0.5) / 10 * L, s = (f - px + 0.36) / 0.2; if (s <= 0 || k > 0.76 || f + 0.13 > px + L / 20) return; o.position.set(px, -0.12 + 0.235 * rebote(s), 0); o.rotation.x = (1 - lim(s)) * (i % 2 ? 0.5 : -0.5); o.scale.setScalar(1); });
    const alza = tramo(k, 0.7, 0.76), chau = tramo(k, 0.86, 0.95);
    c.g.position.set(f, PISO + 0.012 + Math.abs(Math.sin(t * 5)) * 0.01, 0); c.g.rotation.set(Math.sin(t * 5) * 0.05 * (1 - alza), 0, alza * 0.22 * (1 - chau)); c.g.scale.setScalar((grande ? 1.75 : 1.6) * rebote((k - 0.02) / 0.12) * (1 - chau) + 0.0001); c.andar(t * 0.85, 1 - alza);
    // Dos hileras de lotos, una a cada lado.
    const sitio = i => { const par = Math.floor(i / 2), l = i % 2 ? 1 : -1; return [x.a + 0.12 + par / (FL / 2 - 1) * (L - 0.34), l * (0.24 + (par % 2) * 0.05), par]; };
    const abierto = px => rebote((f - px + 0.16) / 0.26), queda = i => 1 - tramo(k, 0.86 + azar(i) * 0.05, 0.98);
    petalos.forEach((poner, j) => poner((o, n) => {
      const i = Math.floor(n / P), [px, z] = sitio(i), sube = tramo(k, 0.02 + azar(i) * 0.08, 0.14 + azar(i) * 0.08) * queda(i), ab = abierto(px) * (k > 0.09 ? 1 : 0), a = (n % P + j * 0.5) / P * TAU, s = 0.085 * sube + 0.0001;
      o.position.set(px + Math.sin(a) * 0.06 * sube, 0.03 - (1 - sube) * 0.05, z + Math.cos(a) * 0.06 * sube); o.rotation.y = a; o.rotateX(0.05 + ab * (j ? 1.05 : 0.62)); o.scale.set(s, s * (j ? 1.35 : 1.5), s * (1 - ab * 0.4));
    }));
    hoja((o, i) => { const [px, z] = sitio(i), s = tramo(k, 0.02, 0.14) * queda(i); o.position.set(px, 0.026, z); o.scale.set(0.075 * s + 0.0001, 1, 0.075 * s + 0.0001); });
    onda(i => { const [px, z] = sitio(i); return { x: px, z, r: 0.2, k: k < 0.1 ? 0 : (f - px + 0.16) / 0.3 }; });
    // El loto gigante de la punta: se cierra como un pimpollo, late y se abre.
    const crece = tramo(k, 0.5, 0.7), se = tramo(k, 0.9, 0.985), late = 1 + Math.sin(k * 110) * 0.025 * tramo(k, 0.66, 0.7) * (1 - tramo(k, 0.75, 0.78));
    for (const { p, d, h, j } of gran) p((o, i) => { const a = (i + j * 0.5) / G * TAU + (1 - crece) * 1.6, ab = rebote((k - 0.765 - (2 - j) * 0.018) / 0.11), s = Math.max(0.0001, crece * late * (1 - se)); o.position.set(cx + Math.sin(a) * W * d, 0.05 - se * 0.1, Math.cos(a) * W * d); o.rotation.y = a; o.rotateX(ab * (1.02 + j * 0.2) + se * 0.2); o.scale.set(W * s, H * h * s * (1 - ab * 0.2), W * s * (1 - ab * 0.45)); });
    holi(i => { const a = i * 2.4; if (i % 3) { const e = (k - 0.775 - azar(i) * 0.05) / 0.18, d = 0.1 + Math.sqrt(lim(e)) * (0.2 + azar(i + 5) * 0.3); return { x: cx + Math.sin(a) * d, y: 0.16 + lim(e) * (0.2 + azar(i + 7) * 0.45), z: Math.cos(a) * d, k: e, talla: 0.085 }; } const px = x.a + azar(i) * (cx - 0.2), e = (f - px - 0.05) / 0.3; return { x: px, y: 0.18 + lim(e) * 0.18, z: (azar(i + 3) > 0.5 ? 1 : -1) * (0.09 + lim(e) * 0.12), k: k < 0.1 ? 0 : e + tramo(k, 0.7, 0.8), talla: 0.055 }; });
    flores.forEach((poner, j) => poner((o, i) => { const n = i * 2 + j, e = (k - 0.12 - azar(n) * 0.55) / 0.12; if (e <= 0 || e >= 1) return; const px = x.a + azar(n + 1) * (f - x.a); o.position.set(px, 0.16 + Math.sin(e * PI) * 0.16, (azar(n + 2) - 0.5) * (0.1 + e * 0.35)); o.scale.setScalar(0.013); }));
    cae((o, i) => { const e = (k - 0.1 - azar(i) * 0.7) / 0.2; if (e <= 0 || e >= 1) return; o.position.set(x.a + azar(i + 1) * L, 0.04 + (1 - e) * 0.65, (azar(i + 2) - 0.5) * 0.6); o.rotation.set(t * 3 + i, i, t * 2); o.scale.setScalar(0.021 * Math.min(1, e * 5, (1 - e) * 5)); });
    brilla((o, i) => { const e = (k - 0.78 - azar(i) * 0.06) / 0.14; if (e <= 0 || e >= 1) return; const a = i * 2.4, d = 0.05 + azar(i + 5) * 0.22; o.position.set(cx + Math.cos(a) * d, 0.15 + e * 0.7, Math.sin(a) * d); o.rotation.y = t * 6; o.scale.set(0.5, 1.6, 0.5).multiplyScalar(0.028 * Math.sin(e * PI)); });
  };
}

// Un martillo gigante clava el muelle tramo por tramo.
function orcos(x) {
  const grande = x.nivel === 2, G = grande ? [0.14, 0.29, 0.44, 0.59, 0.75] : [0.16, 0.34, 0.52, 0.72], NG = G.length, L = x.b - x.a, tramoL = L / NG, S = grande ? 1.05 : 0.92, m = martillo(x), centro = i => x.a + (i + 0.5) * tramoL;
  const palo = lote(x, new THREE.CylinderGeometry(0.02, 0.026, 0.42, 7), x.recorta(mate(0x6a4528)), NG * 4); sombra(x);
  const punta = lote(x, new THREE.ConeGeometry(0.021, 0.045, 7), mate(0x86592f), NG * 4), tronco = lote(x, new THREE.CylinderGeometry(0.024, 0.024, 0.2, 7).rotateX(PI / 2), mate(0x7a5230), NG * 7); sombra(x);
  const agua = gotas(x, NG * 34), onda = ondas(x, NG * 2, 0xffffff), aro = lote(x, new THREE.RingGeometry(0.84, 1, 40).rotateX(-PI / 2), plano(0xffb25a, 0.8), NG), polvo = polvos(x, NG * 6, [0xb09a7c], 0.6), brasa = lote(x, esfera(0), plano(0xffb52a), grande ? 60 : 40);
  const fuego = [[0xf0480c, 1, 0.5], [0xff9a1a, 0.74, 0.7], [0xffe06a, 0.46, 1]].map(([c, e, op]) => ({ e, p: lote(x, new THREE.ConeGeometry(0.4, 1, 6).translate(0, 0.5, 0), plano(c, op), 12) }));
  const gente = Array.from({ length: grande ? 6 : 4 }, () => { const c = crearCaminante({ crear: col => crearPersona('orcos', col) }, M(x.color, { roughness: 0.6 })); x.prestado.add(c.g); return c; });
  return (k, t) => {
    const dados = G.filter(g => k >= g).length, tiembla = G.reduce((s, g) => s + (k > g && k < g + 0.07 ? 1 - (k - g) / 0.07 : 0), 0);
    x.hasta(dados === NG ? 9 : dados ? x.a + dados * tramoL : -9);
    x.obj.position.y = Math.abs(Math.sin(t * 38)) * 0.022 * tiembla; x.obj.rotation.x = Math.sin(t * 55) * 0.03 * tiembla;
    // El martillo salta de tramo en tramo: sube, avanza y cae de golpe.
    const i = G.findIndex(g => k < g), cima = 0.72; let px, y, esc = S;
    if (i < 0) { const w = lim((k - G[NG - 1] - 0.03) / 0.17); px = centro(NG - 1); y = cima * 1.5 * suave(w); esc *= 1 - tramo(w, 0.55, 1); }
    else { const desde = i ? G[i - 1] : 0, w = lim((k - desde) / (G[i] - desde)), cae = lim((w - 0.74) / 0.26); px = i ? centro(i - 1) + tramoL * tramo(w, 0.2, 0.7) : centro(0); y = cima * (i ? tramo(w, 0.14, 0.6) : 1) * (1 - cae * cae * cae); if (!i) esc *= rebote(w / 0.4); }
    const alza = lim(y / cima);
    m.position.set(px, PISO + 0.1 * S + y, 0); m.rotation.set(-alza * 0.75, -PI / 2, 0, 'YXZ'); m.scale.setScalar(esc + 0.0001);
    // Los pilotes esperan asomados y se hunden con el golpe; los troncos vuelan desde la costa.
    const espera = n => { const g = Math.floor(n / 4), nace = (k - (g ? G[g - 1] : 0) - 0.01 - (n % 4) * 0.012) / 0.07; return [g, nace]; };
    const pilote = alto => (o, n) => { const [g, nace] = espera(n); if (nace <= 0 || k > G[g] + 0.03) return; const h = rebote(nace) * 0.36 - 0.24 - 0.2 * lim((k - G[g]) / 0.02); o.position.set(centro(g) + (n % 2 ? 1 : -1) * tramoL * 0.27, h + alto, (n % 4 < 2 ? 1 : -1) * 0.1); o.rotation.z = Math.sin(t * 9 + n) * 0.03; o.scale.setScalar(1); };
    palo(pilote(0)); punta(pilote(0.23));
    tronco((o, n) => {
      const g = Math.floor(n / 7), j = n % 7, sale = (g ? G[g - 1] : 0) + 0.03, u = lim((k - sale - j * 0.008) / (G[g] - sale - 0.085)), fx = centro(g) + (j - 3) * tramoL / 7;
      if (u <= 0) return;
      if (k < G[g]) { o.position.set(x.a + (fx - x.a) * u, 0.13 + Math.sin(u * PI) * (0.3 + j * 0.03), (1 - u) * (j % 2 ? 0.12 : -0.12)); o.rotation.set((1 - u) * 5, (1 - u) * 3 + (j - 3) * 0.06 * u, 0); o.scale.setScalar(Math.min(1, u * 6)); return; }
      // Algunos quedan rebotando un instante.
      const r = (k - G[g]) / 0.1; if (r >= 1 || j % 2) return;
      o.position.set(fx, 0.14 + Math.sin(r * PI) * 0.2, (j - 3) * 0.03 * r); o.rotation.set(r * 6 * (j > 3 ? 1 : -1), r, 0); o.scale.setScalar(1 - r * r);
    });
    agua(n => { const g = n % NG, a = azar(n) * TAU; return { x: centro(g) + Math.cos(a) * tramoL * 0.45, z: Math.sin(a) > 0 ? 0.13 : -0.13, k: (k - G[g]) / 0.15 }; });
    onda(n => ({ x: centro(n % NG), r: 0.55, k: (k - G[n % NG] - (n >= NG ? 0.03 : 0)) / 0.17 }));
    aro((o, n) => { const u = (k - G[n]) / 0.1; if (u <= 0 || u >= 1) return; o.position.set(centro(n), PISO + 0.03, 0); o.scale.setScalar((0.06 + u * 0.34) * (u > 0.75 ? (1 - u) * 4 : 1)); });
    polvo(n => { const g = n % NG, a = n * 2.4, u = (k - G[g]) / 0.16; return { x: centro(g) + Math.cos(a) * (0.08 + lim(u) * 0.16), y: 0.16 + lim(u) * 0.1, z: Math.sin(a) * (0.08 + lim(u) * 0.16), k: u, talla: 0.06 }; });
    // Fuego en los bordes con el último golpe.
    const F = tramo(k, G[NG - 1], G[NG - 1] + 0.04) * (1 - tramo(k, 0.87, 0.97));
    fuego.forEach(({ p, e }, j) => p((o, n) => { const h = F * (0.11 + azar(n) * 0.09); if (h <= 0.001) return; o.position.set(x.b - 0.02 - Math.floor(n / 2) * 0.055, 0.12, (n % 2 ? 1 : -1) * 0.15 + j * 0.004); o.rotation.set(Math.sin(t * 5 + n) * 0.12, n, Math.sin(t * 6 + n) * 0.15); o.scale.set(h * 0.7 * e, h * e * (1 + Math.sin(t * 13 + n + j) * 0.25), h * 0.7 * e); }));
    brasa((o, n) => { const g = n % NG, u = (k - G[g] - azar(n) * 0.04) / 0.16; if (u <= 0 || u >= 1) return; const a = n * 2.4; o.position.set(centro(g) + Math.cos(a) * u * 0.2, 0.18 + u * (0.25 + azar(n + 2) * 0.4), Math.sin(a) * u * 0.2); o.scale.setScalar(0.013 * Math.sin(u * PI)); });
    // La horda sigue al martillo, un tramo atrás, y al final salta.
    const fr = G.reduce((s, g) => s + tramo(k, g + 0.04, g + 0.13), 0) * tramoL, fiesta = tramo(k, G[NG - 1] + 0.05, G[NG - 1] + 0.09);
    gente.forEach((c, n) => {
      const fila = Math.floor(n / 2), l = n % 2 ? 1 : -1, q = x.a + fr - 0.2 - fila * 0.17, sale = rebote((q - x.a + 0.02) / 0.06) * (1 - tramo(k, 0.93 + fila * 0.01, 0.99)), salta = Math.abs(Math.sin(t * 8 + n * 0.9));
      c.g.position.set(Math.max(q, x.a + 0.02), PISO + 0.014 + salta * (fiesta * 0.09 + tiembla * 0.03), l * 0.045); c.g.rotation.y = fiesta * l * -0.9; c.g.scale.setScalar(1.8 * Math.max(0, sale) + 0.0001); c.andar(t, 1 - fiesta);
    });
  };
}

// Un hada guía a las raíces mar adentro y planta el árbol.
function elfos(x) {
  const grande = x.nivel === 2, L = x.b - x.a, cx = LARGO[x.nivel] - 0.05, RA = grande ? 7 : 6, TR = 60, raices = [], brotes = [];
  let arbol = null; x.obj.traverse(o => { if (o.userData.crece) arbol = o; }); const talla = arbol ? arbol.scale.x : 1;
  for (let i = 0; i < RA; i++) {
    const pts = []; for (let j = 0; j <= 22; j++) { const u = j / 22, a = i / RA * TAU + u * 9, d = 0.15 + Math.sin(u * 14 + i) * 0.025, junta = 1 - Math.max(0, u - 0.88) * 5; pts.push(new THREE.Vector3(x.a - 0.02 + (cx - x.a) * u, 0.1 + Math.sin(a) * d * 0.95 * junta, Math.cos(a) * d * junta)); }
    const curva = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curva, TR, 0.014, 6), mesh = new THREE.Mesh(geo, x.recorta(mate(i % 2 ? 0xd9d3c0 : 0x8fae6a))); mesh.castShadow = true; mesh.frustumCulled = false; x.propio.add(mesh); raices.push(geo);
    for (let j = 1; j < 14; j++) { const u = j / 14; brotes.push({ u, i, p: curva.getPointAt(u) }); }
  }
  const verde = [0x6fc46a, 0xa4e48c].map(c => { const p = lote(x, new THREE.SphereGeometry(1, 6, 4).scale(0.5, 0.18, 1), x.recorta(mate(c, { emissive: c, emissiveIntensity: 0.15 })), Math.ceil(brotes.length / 2)); sombra(x); return p; });
  const g = new THREE.Group(), luz = new THREE.Mesh(esfera(2), plano(0xf6fff0)), aura = new THREE.Mesh(esfera(2), plano(0xb8ffe0, 0.22)), alas = []; luz.scale.setScalar(0.022); aura.scale.setScalar(0.07); g.add(luz, aura);
  for (const s of [1, -1]) for (const j of [0, 1]) { const p = new THREE.Group(), a = new THREE.Mesh(petalo().translate(0, 1, 0), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); a.scale.setScalar(j ? 0.042 : 0.058); a.rotation.x = s * (j ? 1.9 : 0.9); p.add(a); g.add(p); alas.push([p, s]); }
  x.propio.add(g);
  const estela = lote(x, new THREE.OctahedronGeometry(1, 0), plano(0xeaffb0), 110), onda = ondas(x, 9, 0xc8fff0), agua = gotas(x, 60), aro = lote(x, new THREE.RingGeometry(0.9, 1, 48).rotateX(-PI / 2), plano(0x9affdc, 0.8), 3), semilla = lote(x, esfera(2), plano(0xf4fff0), 1), cupula = lote(x, esfera(2), brillo(0x8affc8, 0.24), 1);
  const flor = [0xffffff, 0xc8b0ff, 0xffd86a].map(c => lote(x, new THREE.ConeGeometry(1, 0.6, 6).rotateX(PI), mate(c, { emissive: c, emissiveIntensity: 0.25 }), 14)), cae = lote(x, petalo(), doble(0xb8f0a0), grande ? 70 : 50);
  const vuelo = (u, v) => v.set(x.a + (cx - x.a) * u, 0.34 + Math.sin(u * 15) * 0.09, Math.sin(u * 11) * 0.2 * (1 - u)), v3 = new THREE.Vector3();
  return (k, t) => {
    const u = tramo(k, 0.03, 0.6) * 0.4 + lim((k - 0.03) / 0.57) * 0.6, crece = lim((k - 0.06) / 0.55), suelta = tramo(k, 0.66, 0.92), f = x.a + L * lim((k - 0.2) / 0.5);
    x.hasta(k > 0.71 ? 9 : k < 0.19 ? -9 : f);
    vuelo(u, v3); const chau = tramo(k, 0.7, 0.94), a = chau * 11; g.position.set(v3.x + Math.sin(a) * 0.26 * Math.min(1, chau * 4), v3.y + chau * 0.75, v3.z + (1 - Math.cos(a)) * 0.13); g.rotation.y = Math.sin(t * 3) * 0.4 - a; g.scale.setScalar(1.5 * rebote(k / 0.08) * (1 - tramo(chau, 0.8, 1)) + 0.0001);
    for (const [p, s] of alas) p.rotation.x = s * Math.sin(t * 34) * 0.45;
    // Las raíces se trenzan de la costa a la punta y después se deshacen en hojas.
    raices.forEach((geo, i) => { const hasta = Math.floor(TR * lim(crece * 1.12 - azar(i) * 0.12)), desde = Math.min(hasta, Math.floor(TR * suelta)); geo.setDrawRange(desde * 36, (hasta - desde) * 36); });
    verde.forEach((poner, c) => poner((o, n) => { const h = brotes[n * 2 + c]; if (!h) return; const s = rebote((crece * 1.12 - azar(h.i) * 0.12 - h.u) / 0.12) * (1 - tramo(suelta, h.u - 0.08, h.u + 0.06)); o.position.copy(h.p); o.rotation.set(Math.sin(t * 3 + n) * 0.2 + 0.4, n * 2.1, 0); o.scale.setScalar(0.046 * Math.max(0, s) + 0.0001); }));
    estela((o, i) => { const w = azar(i), e = (u - w) / 0.22; if (e <= 0 || e >= 1 || k > 0.75) return; vuelo(w, v3); o.position.set(v3.x + (azar(i + 5) - 0.5) * 0.05, v3.y - e * 0.24, v3.z + (azar(i + 3) - 0.5) * 0.09); o.rotation.y = t * 6; o.scale.set(0.6, 1.5, 0.6).multiplyScalar(0.018 * (1 - e)); });
    const paso = i => (crece - (i + 0.5) / 9) / 0.2 + Math.max(0, k - 0.6) * 12; onda(i => ({ x: x.a + (i + 0.5) / 9 * (cx - x.a), r: 0.34, k: paso(i) })); agua(i => ({ x: x.a + (i % 9 + 0.5) / 9 * (cx - x.a), z: (i % 2 ? 1 : -1) * 0.12, k: paso(i % 9) }));
    // Semilla de luz: cae, estalla y sube el árbol.
    semilla(o => { const c = lim((k - 0.62) / 0.09); if (k < 0.6) return; o.position.set(cx, PISO + 0.03 + (1 - c * c) * 0.3, 0); o.scale.setScalar(0.035 * tramo(k, 0.6, 0.64) * (1 - tramo(k, 0.72, 0.77)) + 0.0001); });
    if (arbol) { const e = lim((k - 0.72) / 0.17), s = rebote(e); arbol.visible = e > 0; arbol.scale.set(talla * s, talla * s * (0.6 + 0.4 * e), talla * s).addScalar(0.0001); arbol.rotation.y = (1 - suave(e)) * -3; }
    cupula(o => { const e = lim((k - 0.71) / 0.16); if (e <= 0 || e >= 1) return; o.position.set(cx, PISO, 0); o.scale.setScalar((0.05 + e * 0.38) * (1 - Math.max(0, e - 0.6) * 2.5) + 0.0001); });
    aro((o, i) => { const e = (k - 0.71 - i * 0.04) / 0.16; if (e <= 0 || e >= 1) return; o.position.set(cx, 0.07 + i * 0.003, 0); o.scale.setScalar((0.15 + e * 0.75) * (e > 0.8 ? (1 - e) * 5 : 1)); });
    flor.forEach((poner, j) => poner((o, i) => { const n = i * 3 + j, px = x.a + azar(n) * (cx - x.a - 0.1), s = rebote((f - px) / 0.12) * (k < 0.2 ? 0 : 1) * (1 - tramo(k, 0.85 + azar(n + 2) * 0.06, 0.97)); o.position.set(px, PISO + 0.016, (n % 2 ? 1 : -1) * (0.045 + azar(n + 4) * 0.035)); o.scale.setScalar(0.017 * Math.max(0, s) + 0.0001); }));
    cae((o, i) => { const e = (k - 0.68 - azar(i) * 0.13) / 0.18; if (e <= 0 || e >= 1) return; const an = i * 2.4 + e * 1.4, d = 0.08 + azar(i + 3) * 0.45; o.position.set(cx - azar(i + 8) * 0.5 + Math.cos(an) * d, 0.06 + (1 - e) * (0.4 + azar(i + 5) * 0.45), Math.sin(an) * d); o.rotation.set(t * 3 + i, i, Math.sin(t * 4 + i)); o.scale.setScalar(0.026 * Math.min(1, e * 6, (1 - e) * 5)); });
  };
}

const NACEN = { roma, egipto, muertos, china, maya, india, orcos, elfos }, DURA = { china: [4, 4.6], maya: [3.8, 4.4], india: [4, 4.6], orcos: [3.8, 4.6], elfos: [3.8, 4.4], roma: [4.2, 4.8], egipto: [3.8, 4.4], muertos: [3.6, 4.4] };

// Viste el puerto g con la obra de d = { civ, color, nivel } y lo hace aparecer. Devuelve cuánto dura.
export function nacerPuerto(m, d, g) {
  const dura = DURA[d.civ][d.nivel - 1];
  g.userData.vestir(d, (raiz, obj, vieja, alCartel, alTerminar) => {
    const capa = new THREE.Group(), propio = new THREE.Group(), prestado = new THREE.Group();
    capa.add(propio, prestado);
    raiz.add(capa);
    const suelo = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), corte = new THREE.Plane(new THREE.Vector3(0, -1, 0), 99), resto = new THREE.Plane(new THREE.Vector3(0, -1, 0), 99);
    // Mientras dura usa copias de los materiales, para cortarlos sin tocar a los demás puertos.
    const cambiados = [], cortar = (o, planos) => {
      const copias = new Map();
      o.traverse(h => {
        if (!h.isMesh) return;
        const de = h.material;
        if (!copias.has(de)) { const c = de.clone(); c.side = THREE.DoubleSide; c.clippingPlanes = planos; c.clipShadows = true; copias.set(de, c); }
        h.material = copias.get(de);
        cambiados.push([h, de]);
      });
    };
    const eje = new THREE.Vector3(), centro = new THREE.Vector3(), madera = d.nivel === 1;
    const x = {
      m, obj, capa, propio, prestado, color: d.color, nivel: d.nivel, a: 0, b: LARGO[d.nivel] + 0.1,
      recorta: mat => { mat.clippingPlanes = [suelo]; return mat; },
      // Muestra el muelle nuevo solo hasta f, y del anterior solo lo que falta.
      hasta: f => {
        eje.set(1, 0, 0).applyAxisAngle(suelo.normal, raiz.rotation.y); centro.copy(raiz.position);
        corte.normal.copy(eje).negate(); corte.constant = eje.dot(centro) + f;
        if (!madera) { resto.normal.copy(eje); resto.constant = -eje.dot(centro) - f; }
      },
    };
    const luces = [];
    obj.traverse(o => { if (o.isSprite || o.userData.final) luces.push(o); });
    for (const o of luces) o.visible = false;
    m.r.localClippingEnabled = true;
    cortar(obj, [suelo, corte]);
    cortar(vieja, d.civ === 'muertos' || madera ? [suelo] : [suelo, resto]);
    vieja.traverse(o => { if (o.isSprite || o.userData.final) o.visible = false; });
    const paso = NACEN[d.civ](x);
    m.animar(dura, k => {
      if (k < 1) {
        // El de madera se hunde apenas empieza; el del poblado aguanta hasta que lo reemplazan.
        if (madera || d.civ === 'muertos') { vieja.position.y = -suave(k / 0.16) * 0.7; vieja.visible = k < 0.16; } else vieja.visible = k < 0.8;
        paso(k, k * dura);
        if (k > 0.86) for (const o of luces) o.visible = true;
        alCartel(k > 0.82 ? lim((k - 0.82) / 0.14) : -lim(1 - k / 0.08));
        return;
      }
      alCartel(1);
      for (const [h, de] of cambiados) { h.material.dispose(); h.material = de; }
      for (const o of luces) o.visible = true;
      obj.visible = true; obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0);
      raiz.remove(capa);
      capa.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); let p = o; while (p && p !== prestado) p = p.parent; if (!p) { o.material.dispose(); if (o.isInstancedMesh) o.dispose(); } });
      alTerminar();
    });
  });
  return dura;
}
