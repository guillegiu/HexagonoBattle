// Agregados futuros: pruebas de concepto de casillas temáticas. Se ven en Assets y cada jugador las puede elegir como skins de su tablero.
// Cada variante: { id, nombre, nota, color (del suelo), crear(g, rnd) }. Lo que se mueve va en g.userData.animar(t, dt).

import * as THREE from 'three';
import { correrEntero, despejar } from './despejar.js';
import { M, poner, caja, cil, cono, cupula, tejado } from './modelos.js';
import { lugares, FICHA_Z } from './piezas.js';
import { fundir, aligerar, agrupar } from './construcciones.js';
import { brilloLava, charcoLava, coladaLava, relojLava } from './lavaviva.js';
import { astillaCristal, racimoCristal, relojCristal, vetasCristal } from './cristalvivo.js';
import { DESIERTOS } from './desiertos.js';
import { panda } from './viajeros.js';

const TAU = Math.PI * 2;
const uno = (lista, rnd) => lista[Math.floor(rnd() * lista.length)];
const luz = (color, emite = color, fuerza = 1.3) => M(color, { emissive: emite, emissiveIntensity: fuerza, roughness: 0.5 });
const bola = (g, r, mat, x, y, z, d = 0) => poner(g, new THREE.IcosahedronGeometry(r, d), mat, x, y, z);
const grupo = (g, x, z, giro = 0, y = 0) => {
  const s = new THREE.Group();
  s.position.set(x, y, z);
  s.rotation.y = giro;
  g.add(s);
  return s;
};

// Un palo entre dos puntos: ramas, vigas, patas inclinadas.
function palo(g, a, b, r1, r2, mat) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const m = poner(g, new THREE.CylinderGeometry(r2, r1, va.distanceTo(vb), 5), mat, ...va.clone().add(vb).multiplyScalar(0.5).toArray());
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
  return m;
}

// Cosas chicas que caen (o suben) dando vueltas: pétalos, hojas, nieve, chispas.
function lluvia(g, n, colores, rnd, { alto = 0.95, tam = 0.016, vel = 0.12, sube = false, brilla = false, nieve = false } = {}) {
  const geo = nieve ? new THREE.IcosahedronGeometry(tam * 0.6, 0) : new THREE.PlaneGeometry(tam * 1.5, tam);
  const ps = Array.from({ length: n }, () => {
    const c = uno(colores, rnd);
    const m = new THREE.Mesh(geo, brilla ? new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.9 }));
    g.add(m);
    const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.72;
    return { m, x: Math.cos(a) * r, z: Math.sin(a) * r, f: rnd() * 6, u: rnd(), v: vel * (0.7 + rnd() * 0.6) };
  });
  return t => {
    for (const p of ps) {
      const u = (t * p.v + p.u) % 1;
      p.m.position.set(p.x + Math.sin(t * 1.3 + p.f) * 0.07, (sube ? u : 1 - u) * alto + 0.01, p.z + Math.cos(t * 1.1 + p.f) * 0.05);
      p.m.rotation.set(t * 2 + p.f, t * 1.4 + p.f, 0);
      p.m.scale.setScalar(Math.min(1, u * 8, (1 - u) * 8) || 0.001);
    }
  };
}

function humo(g, x, y, z, { color = 0xd8d2cc, n = 5, tam = 1, alto = 0.6 } = {}) {
  const ms = Array.from({ length: n }, () => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false, roughness: 1 }));
    g.add(m);
    return m;
  });
  return t => ms.forEach((m, i) => {
    const u = (t * 0.26 + i / n) % 1;
    m.position.set(x + u * u * 0.2 + Math.sin(t + i) * 0.015, y + u * alto, z);
    m.scale.setScalar((0.03 + u * 0.085) * tam);
    m.material.opacity = Math.sin(u * Math.PI) * 0.55;
  });
}

// Niebla baja: manchas aplastadas que se corren despacio.
function niebla(g, color, rnd, n = 6) {
  const ms = Array.from({ length: n }, (_, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.2 + rnd() * 0.1, 10, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false }));
    m.scale.y = 0.22;
    g.add(m);
    return { m, a: (i / n) * TAU, r: 0.3 + rnd() * 0.25 };
  });
  return t => ms.forEach(({ m, a, r }, i) => {
    const b = a + t * 0.07;
    m.position.set(Math.cos(b) * r, 0.05 + Math.sin(t * 0.6 + i) * 0.015, Math.sin(b) * r);
    // Se deshace al pasar por la ficha del número, para no taparla.
    m.material.opacity = 0.16 * Math.min(1, Math.max(0, (Math.hypot(m.position.x, m.position.z - FICHA_Z) - 0.42) / 0.14));
  });
}

// Animales que caminan de un lugar a otro y se paran a comer. Cada uno: { g, cabeza, vel, pica }.
function pasear(g, bichos, rnd, evitar = [], rmax = 0.64, sep = 0.17) {
  const libre = (x, z) => Math.hypot(x, z - FICHA_Z) > 0.36 && evitar.every(([ex, ez, er]) => Math.hypot(x - ex, z - ez) > er);
  const sitios = lugares(bichos.length, rnd, { sep, rmax, libre: 0.38, evitar });
  const vivos = bichos.slice(0, sitios.length).map((b, i) => {
    g.add(b.g);
    return { ...b, x: sitios[i][0], z: sitios[i][1], tx: sitios[i][0], tz: sitios[i][1], pausa: rnd() * 3, k: 0, giro: rnd() * TAU, f: rnd() * 6 };
  });
  const destino = a => {
    for (let i = 0; i < 12; i++) {
      const an = rnd() * TAU, r = Math.sqrt(rnd()) * rmax, tx = Math.cos(an) * r, tz = Math.sin(an) * r;
      let ok = libre(tx, tz);
      for (let s = 1; ok && s < 6; s++) ok = libre(a.x + ((tx - a.x) * s) / 6, a.z + ((tz - a.z) * s) / 6);
      if (ok) { a.tx = tx; a.tz = tz; return; }
    }
    a.pausa = 1 + rnd() * 2;
  };
  return (t, dt) => {
    for (const a of vivos) {
      let anda = false;
      if (a.pausa > 0) {
        a.pausa -= dt;
        a.k = Math.min(1, a.k + dt * 2);
        if (a.pausa <= 0) destino(a);
      } else {
        a.k = Math.max(0, a.k - dt * 4);
        const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz);
        if (d < 0.02) a.pausa = 1.5 + rnd() * 4;
        else {
          anda = true;
          a.x += (dx / d) * a.vel * dt;
          a.z += (dz / d) * a.vel * dt;
          const dif = -Math.atan2(dz, dx) - a.giro;
          a.giro += Math.atan2(Math.sin(dif), Math.cos(dif)) * Math.min(1, dt * 5);
        }
      }
      a.g.position.set(a.x, anda ? Math.abs(Math.sin(t * 10 + a.f)) * 0.01 : 0, a.z);
      a.g.rotation.y = a.giro;
      if (a.cabeza) a.cabeza.rotation.z = -a.k * (a.pica ? 0.55 + Math.sin(t * 9 + a.f) * 0.5 : 0.8 + Math.sin(t * 5 + a.f) * 0.08);
    }
  };
}

// Animal de cuatro patas mirando a +x.
function cuadrupedo({ cuerpo, patas = cuerpo, cara = cuerpo, largo = 0.1, alto = 0.055, ancho = 0.055, pata = 0.04, cuello = 0, s = 1, vel = 0.06, extra = null }) {
  const g = new THREE.Group(), d = new THREE.Group();
  d.scale.setScalar(s);
  g.add(d);
  caja(d, largo, alto, ancho, M(cuerpo), 0, pata, 0);
  for (const x of [-largo * 0.36, largo * 0.36]) for (const z of [-ancho * 0.3, ancho * 0.3]) caja(d, 0.014, pata, 0.014, M(patas), x, 0, z);
  const cabeza = new THREE.Group();
  cabeza.position.set(largo * 0.46, pata + alto * 0.7, 0);
  if (cuello) caja(cabeza, 0.026, cuello, 0.028, M(cuerpo), 0.004, 0, 0);
  caja(cabeza, 0.05, 0.036, 0.034, M(cara), 0.024, cuello - 0.01, 0);
  d.add(cabeza);
  if (extra) extra(d, cabeza, pata + alto);
  return { g, cabeza, vel };
}

export function calabaza(g, r, x, z, giro, cara = true) {
  const c = grupo(g, x, z, giro);
  for (let i = 0; i < 6; i++) {
    const m = poner(c, new THREE.SphereGeometry(r * 0.62, 7, 6), M(i % 2 ? 0xe8781e : 0xd9661a), Math.cos((i / 6) * TAU) * r * 0.42, r * 0.62, Math.sin((i / 6) * TAU) * r * 0.42);
    m.scale.y = 1.05;
  }
  cil(c, r * 0.1, r * 0.16, r * 0.4, 5, M(0x4f6a2a), 0, r * 1.15, 0);
  if (cara) {
    const f = luz(0xffd23a, 0xffa21a, 1.8);
    for (const s of [-1, 1]) cono(c, r * 0.17, r * 0.26, 3, f, s * r * 0.34, r * 0.72, r * 0.93).rotation.x = 0.1;
    caja(c, r * 0.8, r * 0.14, r * 0.1, f, 0, r * 0.34, r * 0.98);
  }
  return c;
}

function lapida(g, x, z, giro, mat = M(0x7a7886)) {
  const l = grupo(g, x, z, giro);
  caja(l, 0.075, 0.085, 0.022, mat, 0, 0, 0);
  poner(l, new THREE.CylinderGeometry(0.0375, 0.0375, 0.022, 10).rotateX(Math.PI / 2), mat, 0, 0.085, 0);
  l.rotation.z = Math.sin(x * 20) * 0.14;
}

function murcielagos(g, n, rnd, color = 0x1a1420) {
  const mat = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide });
  const ms = Array.from({ length: n }, (_, i) => {
    const m = new THREE.Group();
    bola(m, 0.016, mat, 0, 0, 0);
    const alas = [-1, 1].map(s => {
      const a = new THREE.Group();
      const f = new THREE.Shape();
      f.moveTo(0, 0.02); f.lineTo(0.075, 0.03); f.lineTo(0.06, -0.012); f.lineTo(0.035, 0); f.lineTo(0.02, -0.018); f.lineTo(0, -0.01);
      const p = new THREE.Mesh(new THREE.ShapeGeometry(f).rotateX(-Math.PI / 2), mat);
      p.scale.x = s;
      a.add(p); m.add(a);
      return { a, s };
    });
    g.add(m);
    return { m, alas, f: (i / n) * TAU, r: 0.35 + rnd() * 0.3, h: 0.6 + rnd() * 0.3, v: 0.7 + rnd() * 0.4 };
  });
  return t => ms.forEach(b => {
    const a = b.f + t * b.v;
    b.m.position.set(Math.cos(a) * b.r, b.h + Math.sin(t * 2 + b.f) * 0.06, Math.sin(a) * b.r * 0.8 - 0.1);
    b.m.rotation.y = -a;
    for (const { a: ala, s } of b.alas) ala.rotation.z = s * Math.sin(t * 15 + b.f) * 0.7;
  });
}

const mecer = (arboles, fuerza = 1) => t => {
  for (const { a, f } of arboles) {
    a.rotation.z = Math.sin(t * 1.5 + f) * 0.04 * fuerza;
    a.rotation.x = Math.sin(t * 1.1 + f * 2) * 0.025 * fuerza;
  }
};
// Junta varias animaciones en una.
const vida = (g, ...fs) => { g.userData.animar = (t, dt) => { for (const f of fs) f(t, dt); }; };

// Árbol de copa redonda sobre un tronco torcido.
function arbolCopa(g, x, z, h, tronco, hojas, rnd) {
  const a = grupo(g, x, z, rnd() * TAU), mat = M(tronco), q = 0.05;
  palo(a, [0, 0, 0], [q, h * 0.45, 0], 0.026, 0.018, mat);
  palo(a, [q, h * 0.45, 0], [-q * 0.4, h * 0.8, 0.02], 0.018, 0.01, mat);
  palo(a, [q, h * 0.45, 0], [q * 2.4, h * 0.75, -0.02], 0.013, 0.008, mat);
  for (const [bx, by, bz, r] of [[-0.02, 0.92, 0.02, 0.115], [0.11, 0.84, -0.02, 0.085], [-0.1, 0.8, 0.03, 0.08], [0.03, 0.82, 0.1, 0.075], [0.03, 1.12, 0, 0.075]]) {
    bola(a, r * (0.9 + rnd() * 0.25), M(uno(hojas, rnd)), bx, h * by, bz).rotation.set(rnd() * 3, rnd() * 3, 0);
  }
  return { a, f: rnd() * TAU };
}

// ---------- Bosque (madera)

function cerezos(g, rnd) {
  const torii = [0.02, -0.12, 0.26], farol = [-0.42, 0.12, 0.13];
  const rosas = [0xf7b5cd, 0xf49ac1, 0xfcd3e1, 0xee86b3];
  const arboles = lugares(9, rnd, { sep: 0.25, rmax: 0.7, evitar: [torii, farol] }).map(([x, z]) => arbolCopa(g, x, z, 0.3 + rnd() * 0.1, 0x5a3a34, rosas, rnd));
  const p = grupo(g, torii[0], torii[1]), rojo = M(0xd0342a), negro = M(0x2a2024);
  for (const s of [-1, 1]) { cil(p, 0.016, 0.02, 0.32, 8, rojo, s * 0.12, 0, 0); cil(p, 0.026, 0.028, 0.03, 8, negro, s * 0.12, 0, 0); }
  caja(p, 0.3, 0.022, 0.026, rojo, 0, 0.235, 0);
  caja(p, 0.36, 0.024, 0.04, rojo, 0, 0.31, 0);
  caja(p, 0.4, 0.016, 0.05, negro, 0, 0.334, 0);
  caja(p, 0.03, 0.05, 0.02, M(0xf2c84b), 0, 0.258, 0);
  const f = grupo(g, farol[0], farol[1]), piedra = M(0xa9aba6);
  cil(f, 0.03, 0.04, 0.02, 6, piedra); cil(f, 0.014, 0.018, 0.08, 6, piedra, 0, 0.02, 0);
  caja(f, 0.055, 0.045, 0.055, luz(0xffe2a0, 0xffb84a, 0.9), 0, 0.1, 0); cono(f, 0.06, 0.045, 4, piedra, 0, 0.145, 0, Math.PI / 4);
  for (const [x, z] of lugares(26, rnd, { sep: 0.05, rmax: 0.76 })) cil(g, 0.018, 0.018, 0.004, 5, M(uno(rosas, rnd)), x, 0, z);
  vida(g, mecer(arboles), lluvia(g, 26, rosas, rnd));
}

function bosqueHalloween(g, rnd) {
  const mat = M(0x3a2c30), mat2 = M(0x4a3a3c), arboles = [];
  const calas = [[0.46, 0.02], [-0.44, 0.14], [0.05, -0.02]];
  for (const [x, z] of lugares(18, rnd, { sep: 0.165, rmax: 0.76, evitar: calas.map(([a, b]) => [a, b, 0.12]) })) {
    const a = grupo(g, x, z, rnd() * TAU), h = 0.36 + rnd() * 0.24, m = rnd() < 0.5 ? mat : mat2;
    const d = 0.03 + rnd() * 0.03;
    palo(a, [0, 0, 0], [d, h * 0.5, 0], 0.034, 0.022, m);
    palo(a, [d, h * 0.5, 0], [-d * 0.6, h, 0], 0.022, 0.005, m);
    for (let i = 0; i < 5; i++) {
      const an = i * 2.3 + rnd(), y = h * (0.42 + i * 0.1), l = 0.17 - i * 0.017;
      const c = [Math.cos(an) * l, y + l * 0.45, Math.sin(an) * l];
      palo(a, [d * (1 - i * 0.2), y, 0], c, 0.012, 0.006, m);
      palo(a, c, [c[0] * 1.25, c[1] + 0.075, c[2] * 1.05], 0.006, 0.002, m);
      palo(a, c, [c[0] * 1.45, c[1] - 0.01, c[2] * 1.4], 0.006, 0.002, m);
    }
    for (let i = 0; i < 3; i++) palo(a, [0, 0.03, 0], [Math.cos(i * 2.1) * 0.06, 0, Math.sin(i * 2.1) * 0.06], 0.014, 0.005, m);
    fundir(a);
    arboles.push({ a, f: rnd() * 6 });
  }
  calas.forEach(([x, z], i) => calabaza(g, [0.075, 0.062, 0.05][i], x, z, (rnd() - 0.5) * 0.8));
  for (const [x, z] of lugares(3, rnd, { sep: 0.3, rmax: 0.6, evitar: calas.map(([a, b]) => [a, b, 0.15]) })) lapida(g, x, z, (rnd() - 0.5) * 0.6);
  vida(g, mecer(arboles, 0.5), murcielagos(g, 5, rnd), niebla(g, 0xb79ad0, rnd));
}

function bosqueNevado(g, rnd) {
  const cab = [-0.3, -0.18, 0.24], mun = [0.46, 0.06, 0.13];
  const arboles = lugares(13, rnd, { sep: 0.18, rmax: 0.72, evitar: [cab, mun] }).map(([x, z]) => {
    const a = grupo(g, x, z), h = 0.32 + rnd() * 0.22;
    cil(a, 0.018, 0.026, h * 0.3, 5, M(0x5a4030));
    [[0.13, 0.2, 0.5], [0.1, 0.48, 0.46], [0.066, 0.76, 0.38]].forEach(([r, y, k]) => {
      cono(a, r, h * k, 7, M(0x2f6a5a), 0, h * y, 0);
      cono(a, r * 0.72, h * k * 0.74, 7, M(0xf7fbff), 0, h * (y + k * 0.3), 0);
    });
    return { a, f: rnd() * 6 };
  });
  const c = grupo(g, cab[0], cab[1], 0.5), mad = M(0x7a5236);
  caja(c, 0.2, 0.1, 0.15, mad);
  for (let i = 1; i < 4; i++) caja(c, 0.206, 0.005, 0.156, M(0x55371f), 0, i * 0.025, 0);
  tejado(c, 0.25, 0.21, 0.1, M(0xf7fbff), 0, 0.1, 0);
  caja(c, 0.03, 0.09, 0.03, M(0x8d8f94), 0.06, 0.13, -0.03);
  for (const x of [-0.055, 0.055]) caja(c, 0.036, 0.034, 0.01, luz(0xffdf80, 0xffb030, 1.4), x, 0.04, 0.076);
  const n = grupo(g, mun[0], mun[1]), nieve = M(0xffffff);
  bola(n, 0.05, nieve, 0, 0.04, 0, 1); bola(n, 0.036, nieve, 0, 0.105, 0, 1); bola(n, 0.026, nieve, 0, 0.155, 0, 1);
  const nariz = cono(n, 0.007, 0.035, 5, M(0xf08a2a), 0, 0.14, 0.036); nariz.rotation.x = Math.PI / 2;
  cil(n, 0.02, 0.02, 0.03, 8, M(0x22252c), 0, 0.176, 0); cil(n, 0.032, 0.032, 0.006, 8, M(0x22252c), 0, 0.173, 0);
  cil(n, 0.03, 0.03, 0.012, 8, M(0xc8362e), 0, 0.126, 0);
  for (const [x, z] of lugares(6, rnd, { sep: 0.2, rmax: 0.65 })) poner(g, new THREE.SphereGeometry(0.1, 8, 5), nieve, x, 0, z).scale.y = 0.25;
  vida(g, mecer(arboles, 0.5), lluvia(g, 34, [0xffffff], rnd, { nieve: true, tam: 0.02 }), humo(g, cab[0] + 0.04, 0.24, cab[1] - 0.05));
}

export const zorro = () => cuadrupedo({ cuerpo: 0xe0702a, patas: 0x3a2420, largo: 0.09, alto: 0.036, ancho: 0.036, pata: 0.03, vel: 0.13, extra: (d, cab) => {
  for (const z of [-0.012, 0.012]) cono(cab, 0.01, 0.024, 3, M(0x3a2420), 0.01, 0.024, z);
  caja(cab, 0.02, 0.016, 0.02, M(0xffffff), 0.052, -0.01, 0);
  palo(d, [-0.045, 0.05, 0], [-0.1, 0.065, 0], 0.012, 0.02, M(0xe0702a)); bola(d, 0.018, M(0xffffff), -0.108, 0.067, 0);
} });
function bosqueOtono(g, rnd) {
  const hojas = [0xe0762a, 0xc8482a, 0xeaa72e, 0xb5371f, 0xf0c040];
  const arboles = lugares(10, rnd, { sep: 0.23, rmax: 0.7, evitar: [[0.38, 0.05, 0.2]] }).map(([x, z]) => arbolCopa(g, x, z, 0.32 + rnd() * 0.12, 0x6a4630, hojas, rnd));
  const t = cil(g, 0.035, 0.04, 0.24, 8, M(0x6a4630), 0.38, 0, 0.05);
  t.rotation.set(0, 0.5, Math.PI / 2); t.position.y = 0.035;
  for (const [x, z] of lugares(7, rnd, { sep: 0.12, rmax: 0.7 })) {
    cil(g, 0.008, 0.01, 0.035, 6, M(0xf4ecd8), x, 0, z);
    cupula(g, 0.026, M(0xc8302a), x, 0.03, z, 0.8);
  }
  for (const [x, z] of lugares(36, rnd, { sep: 0.05, rmax: 0.76 })) cil(g, 0.02, 0.02, 0.004, 4, M(uno(hojas, rnd)), x, 0, z).rotation.y = rnd() * 3;
  vida(g, mecer(arboles), lluvia(g, 22, hojas, rnd, { tam: 0.024 }), pasear(g, [zorro(), zorro()], rnd));
}

// ---------- Barrial (arcilla)

function vasija(g, x, z, s, mat, banda) {
  const pts = [[0, 0], [0.045, 0], [0.075, 0.05], [0.07, 0.1], [0.035, 0.14], [0.032, 0.16], [0.046, 0.175]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
  const m = poner(g, new THREE.LatheGeometry(pts, 12), M(mat, { side: THREE.DoubleSide }), x, 0, z);
  if (banda) cil(g, 0.077 * s, 0.077 * s, 0.018 * s, 12, M(banda), x, 0.055 * s, z);
  return m;
}

function alfareria(g, rnd) {
  const horno = [-0.36, -0.28, 0.24], torno = [0.02, -0.02, 0.17], techo = [0.36, -0.34, 0.28];
  const h = grupo(g, horno[0], horno[1], 0.3);
  cil(h, 0.15, 0.17, 0.08, 12, M(0xa8472c)); cupula(h, 0.15, M(0xb8542f), 0, 0.08, 0, 1.1); cil(h, 0.034, 0.042, 0.12, 8, M(0x7a3220), 0, 0.22, 0);
  caja(h, 0.08, 0.08, 0.03, luz(0xff8a2a, 0xff5a10, 1.3), 0, 0, 0.15);
  const c = grupo(g, techo[0], techo[1], -0.4);
  for (const x of [-0.13, 0.13]) for (const z of [-0.08, 0.08]) cil(c, 0.01, 0.01, 0.2, 5, M(0x5a3a26), x, 0, z);
  tejado(c, 0.34, 0.26, 0.09, M(0xc96a3a), 0, 0.2, 0);
  caja(c, 0.26, 0.012, 0.08, M(0x7a5236), 0, 0.075, -0.03);
  for (const x of [-0.08, 0, 0.08]) { const v = grupo(c, x, -0.03, 0, 0.087); vasija(v, 0, 0, 0.42, 0xd9824a, 0x2d6fa8); }
  const t = grupo(g, torno[0], torno[1]);
  cil(t, 0.05, 0.07, 0.07, 10, M(0x6b4a2f)); const plato = grupo(t, 0, 0, 0, 0.07);
  cil(plato, 0.085, 0.085, 0.016, 16, M(0x8d8f94)); const barro = grupo(plato, 0, 0, 0, 0.016); vasija(barro, 0, 0, 0.75, 0xb5633a);
  caja(plato, 0.02, 0.004, 0.02, M(0x3a3a3a), 0.07, 0.016, 0);
  for (const [x, z] of lugares(8, rnd, { sep: 0.17, rmax: 0.68, evitar: [horno, torno, techo] })) vasija(g, x, z, 0.55 + rnd() * 0.5, uno([0xc8623a, 0xd9824a, 0xa84a2c], rnd), rnd() < 0.6 ? uno([0x2d6fa8, 0xf0e2c0, 0x2a2024], rnd) : null);
  vida(g, x => { plato.rotation.y = x * 7; barro.scale.set(1 + Math.sin(x * 1.6) * 0.12, 1 - Math.sin(x * 1.6) * 0.14, 1 + Math.sin(x * 1.6) * 0.12); }, humo(g, horno[0], 0.36, horno[1]));
}

function canon(g, rnd) {
  const tonos = [0xc8623a, 0xe09a62, 0xb04a2c, 0xd9804a, 0x9a3e26];
  const mesas = [[-0.3, -0.36, 0.25, 6], [0.34, -0.42, 0.19, 7], [-0.56, 0.06, 0.13, 4]];
  for (const [x, z, r, n] of mesas) {
    let y = 0;
    for (let i = 0; i < n; i++) {
      const alto = 0.05 + rnd() * 0.035, rr = r * (1 - i * 0.055 + (i % 2) * 0.05);
      cil(g, rr * 0.96, rr, alto, 7, M(tonos[i % 5]), x, y, z).rotation.y = i * 0.12;
      y += alto;
    }
  }
  const arco = poner(g, new THREE.TorusGeometry(0.15, 0.048, 6, 12, Math.PI), M(0xc8623a), 0.3, 0.02, -0.02);
  arco.rotation.y = 0.35; arco.scale.y = 1.25;
  for (const [x, z] of lugares(4, rnd, { sep: 0.25, evitar: [...mesas.map(([a, b, r]) => [a, b, r + 0.06]), [0.3, -0.02, 0.22]] })) {
    const c = grupo(g, x, z, rnd() * 3), v = M(0x4f8a4a);
    cil(c, 0.02, 0.024, 0.17, 7, v); caja(c, 0.04, 0.015, 0.015, v, 0.025, 0.07, 0); cil(c, 0.013, 0.013, 0.06, 6, v, 0.045, 0.07, 0);
    caja(c, 0.035, 0.015, 0.015, v, -0.02, 0.1, 0); cil(c, 0.013, 0.013, 0.05, 6, v, -0.038, 0.1, 0);
  }
  for (const [x, z] of lugares(6, rnd, { sep: 0.12, evitar: mesas.map(([a, b, r]) => [a, b, r + 0.04]) })) bola(g, 0.025 + rnd() * 0.02, M(uno(tonos, rnd)), x, 0.015, z);
  // Un águila que planea.
  const ag = new THREE.Group(), osc = M(0x4a3024);
  caja(ag, 0.07, 0.016, 0.02, osc); bola(ag, 0.013, M(0xffffff), 0.042, 0.01, 0);
  const alas = [-1, 1].map(s => { const a = new THREE.Group(); caja(a, 0.035, 0.006, 0.1, osc, 0, 0.005, s * 0.055); ag.add(a); return { a, s }; });
  g.add(ag);
  vida(g, t => {
    const a = t * 0.55;
    ag.position.set(Math.cos(a) * 0.5, 0.82 + Math.sin(t * 0.8) * 0.05, Math.sin(a) * 0.4 - 0.1); ag.rotation.y = -a - Math.PI / 2;
    for (const { a: ala, s } of alas) ala.rotation.x = -s * (0.15 + Math.max(0, Math.sin(t * 0.9)) * Math.sin(t * 9) * 0.4);
  });
}

const METAL = () => new THREE.MeshBasicMaterial({ color: 0xffa832 });
function barroVolcanico(g, rnd) {
  const pozas = [[-0.36, -0.28, 0.25], [0.38, -0.36, 0.2], [0.5, 0.12, 0.13], [-0.52, 0.2, 0.12]], R = relojLava(), burbujas = [], gota = new THREE.IcosahedronGeometry(1, 1);
  const plano = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
  pozas.forEach(([x, z, r], j) => {
    cil(g, r * 1.02, r * 1.12, 0.02, 18, M(0x2a1c1a), x, 0, z);
    plano(charcoLava(r * 0.93, R, { semilla: j * 1.7 + 0.4 }), x, 0.0235, z);
    plano(brilloLava(r * 1.75, R, { fuerza: 0.5 }), x, 0.026, z);
    const n = Math.round(r * 46);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd() * 0.2, s = 0.02 + rnd() * 0.024; bola(g, s, M(uno([0x3a2a28, 0x4a3430, 0x2a1f1e], rnd)), x + Math.cos(a) * r * 1.03, 0.012, z + Math.sin(a) * r * 1.03).rotation.set(rnd() * 3, rnd() * 3, 0); }
    // Burbujas que se inflan despacio, revientan y salpican.
    for (let i = 0; i < (r > 0.18 ? 3 : 1); i++) {
      const a = rnd() * TAU, d = r * 0.55 * Math.sqrt(rnd()), piel = M(0x7a2408, { emissive: 0xff4a08, emissiveIntensity: 0.75, roughness: 0.35, flatShading: false }), oro = METAL();
      const m = poner(g, new THREE.SphereGeometry(1, 14, 7, 0, TAU, 0, Math.PI / 2), piel, x + Math.cos(a) * d, 0.022, z + Math.sin(a) * d);
      burbujas.push({ m, piel, r: 0.034 + rnd() * 0.022, f: rnd(), v: 0.2 + rnd() * 0.13, gotas: Array.from({ length: 4 }, (_, q) => ({ o: poner(g, gota, oro, m.position.x, 0, m.position.z), a: q * 1.57 + rnd() })) });
    }
  });
  // Un canal une las dos pozas grandes: la lava pasa de una a la otra.
  const canal = v => [-0.17 + v * 0.4, -0.33 - 0.055 * Math.sin(v * Math.PI) - 0.035 * Math.sin(v * 7)];
  const cruce = sep => (v, s) => { const [x, z] = canal(v), [x2, z2] = canal(v + 0.01), l = Math.hypot(x2 - x, z2 - z), w = sep * (1 + 0.25 * Math.sin(v * 9)) * s; return [x - ((z2 - z) / l) * w, 0.0245 + 0.006 * (1 - s * s), z + ((x2 - x) / l) * w]; };
  g.add(coladaLava(cruce(0.05), 0.42, 0.5, R, { semilla: 6 }));
  for (let i = 1; i < 9; i++) for (const s of [-1.35, 1.35]) { const p = cruce(0.05)(i / 9, s); bola(g, 0.018 + rnd() * 0.014, M(uno([0x3a2a28, 0x2a1f1e], rnd)), p[0], 0.012, p[2]).rotation.set(rnd() * 3, rnd() * 3, 0); }
  for (const [x, z] of lugares(7, rnd, { sep: 0.16, rmax: 0.7, evitar: [...pozas.map(([a, b, r]) => [a, b, r + 0.06]), [0.03, -0.38, 0.15]] })) {
    const n = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) { const h = 0.06 + rnd() * 0.14; cil(g, 0.03, 0.03, h, 6, M(uno([0x3a2e30, 0x4a3c3e], rnd)), x + (i % 2) * 0.052, 0, z + Math.floor(i / 2) * 0.045); }
  }
  vida(g, t => {
    R.uT.value = t;
    for (const b of burbujas) {
      const w = (t * b.v + b.f) % 1, infla = Math.min(1, w / 0.74), viva = w < 0.74, x = (w - 0.74) / 0.26, tam = b.r * (0.15 + 0.85 * infla * infla * (3 - 2 * infla));
      b.m.scale.set(tam, viva ? tam * (0.5 + 0.35 * infla) : 0.0001, tam);
      b.piel.emissiveIntensity = 0.55 + infla * infla * 0.9;
      for (const { o, a } of b.gotas) { const q = viva ? 0.0001 : 0.011 * (1 - x) + 0.0001; o.scale.setScalar(q); o.position.set(b.m.position.x + Math.cos(a) * 0.09 * Math.max(0, x), 0.03 + Math.max(0, 0.42 * x * (1 - x)), b.m.position.z + Math.sin(a) * 0.09 * Math.max(0, x)); }
    }
  }, lluvia(g, 18, [0xffa030, 0xff5a1a], rnd, { sube: true, brilla: true, tam: 0.012, alto: 0.7, vel: 0.2 }));
}

function pantano(g, rnd) {
  const pozas = [[-0.24, -0.3, 0.3], [0.38, -0.12, 0.23]], burb = [];
  for (const [x, z, r] of pozas) {
    cil(g, r, r * 1.05, 0.014, 16, M(0x6a4a30), x, 0, z);
    cil(g, r * 0.86, r * 0.86, 0.017, 16, M(0x5a6a3a, { roughness: 0.25 }), x, 0, z);
    for (let i = 0; i < 4; i++) { const a = rnd() * TAU, d = rnd() * r * 0.6; cil(g, 0.032, 0.032, 0.006, 9, M(0x4f9a45), x + Math.cos(a) * d, 0.017, z + Math.sin(a) * d); if (i < 2) bola(g, 0.014, M(0xf2b0d0), x + Math.cos(a) * d, 0.03, z + Math.sin(a) * d); }
    for (let i = 0; i < 3; i++) burb.push({ m: bola(g, 0.022, M(0x7a8a4a), 0, 0, 0, 1), x: x + (rnd() - 0.5) * r, z: z + (rnd() - 0.5) * r, f: rnd() });
    for (let i = 0; i < 9; i++) {
      const a = i * 0.75, px = x + Math.cos(a) * r * 1.04, pz = z + Math.sin(a) * r * 1.04, h = 0.13 + rnd() * 0.08;
      if (Math.hypot(px, pz - FICHA_Z) < 0.32) continue;
      cil(g, 0.004, 0.005, h, 4, M(0x5a7a3a), px, 0, pz); if (i % 2) cil(g, 0.01, 0.01, 0.04, 6, M(0x5a3a24), px, h, pz);
    }
  }
  const a = grupo(g, -0.58, 0.04), m = M(0x4a3a2c);
  palo(a, [0, 0, 0], [0.06, 0.25, 0], 0.04, 0.026, m); palo(a, [0.06, 0.25, 0], [-0.05, 0.46, 0.02], 0.026, 0.01, m); palo(a, [0.06, 0.25, 0], [0.22, 0.4, 0], 0.018, 0.007, m);
  for (const [x, y] of [[-0.05, 0.46], [0.22, 0.4], [0.06, 0.42]]) { bola(a, 0.085, M(0x5a7a3a), x, y, 0).scale.y = 0.6; for (let i = 0; i < 3; i++) caja(a, 0.006, 0.12, 0.006, M(0x7a9a4a), x + (i - 1) * 0.04, y - 0.13, 0.03); }
  const rana = new THREE.Group(), v = M(0x5fc04a);
  bola(rana, 0.03, v, 0, 0.02, 0, 1).scale.set(1.2, 0.8, 1); for (const z of [-0.014, 0.014]) { bola(rana, 0.01, M(0xffffff), 0.02, 0.043, z); bola(rana, 0.012, v, -0.015, 0.01, z * 2.2); }
  g.add(rana);
  vida(g, t => {
    for (const b of burb) { const u = (t * 0.4 + b.f) % 1; b.m.position.set(b.x, 0.012 + u * 0.016, b.z); b.m.scale.setScalar(u < 0.9 ? 0.2 + u : 0.001); }
    const k = (t * 0.25) % 2, ida = k < 1 ? k : 2 - k, s = Math.floor(ida * 4), u = Math.min(1, (ida * 4 - s) * 2.5), p = (s + u) / 4;
    rana.position.set(-0.1 + p * 0.42, 0.018 + Math.sin(u * Math.PI) * 0.09, 0.02 - p * 0.1); rana.rotation.y = k < 1 ? 0.2 : Math.PI + 0.2;
  }, niebla(g, 0xc8d8a0, rnd, 5));
}

// ---------- Campos (trigo)

export const gallina = (rnd, color = uno([0xffffff, 0xb5622e, 0xf0e2c0, 0x3a2c28], rnd), s = 1) => {
  const g = new THREE.Group(), d = new THREE.Group();
  d.scale.setScalar(s * 1.25);
  g.add(d);
  const c = M(color);
  bola(d, 0.034, c, 0, 0.045, 0, 1).scale.set(1.25, 1, 0.95);
  const cola = cono(d, 0.022, 0.05, 5, c, -0.045, 0.045, 0); cola.rotation.z = 0.8;
  for (const z of [-0.013, 0.013]) cil(d, 0.003, 0.003, 0.022, 4, M(0xf0a030), 0, 0, z);
  for (const z of [-0.032, 0.032]) bola(d, 0.02, c, -0.005, 0.045, z).scale.set(1.3, 0.8, 0.4);
  const cabeza = new THREE.Group();
  cabeza.position.set(0.028, 0.058, 0);
  cil(cabeza, 0.011, 0.015, 0.028, 6, c, 0.006, 0, 0); bola(cabeza, 0.017, c, 0.01, 0.036, 0, 1);
  const pico = cono(cabeza, 0.006, 0.018, 4, M(0xf0a030), 0.03, 0.026, 0); pico.rotation.z = -Math.PI / 2;
  if (s > 0.7) { caja(cabeza, 0.02, 0.014, 0.005, M(0xe03028), 0.008, 0.049, 0); bola(cabeza, 0.006, M(0xe03028), 0.024, 0.02, 0); }
  d.add(cabeza);
  return { g, cabeza, vel: 0.1 * (0.8 + rnd() * 0.5), pica: true };
};

// Gallinero con su rampa, cerco, nidos y gallinas sueltas. Lo usa la pradera.
function corral(g, rnd, n) {
  const gal = [-0.34, -0.36, 0.27];
  const c = grupo(g, gal[0], gal[1], 0.45);
  for (const x of [-0.08, 0.08]) for (const z of [-0.055, 0.055]) cil(c, 0.009, 0.009, 0.06, 5, M(0x5a3a26), x, 0, z);
  caja(c, 0.21, 0.12, 0.15, M(0xc23f2e), 0, 0.06, 0); tejado(c, 0.25, 0.2, 0.09, M(0xf0e8d8), 0, 0.18, 0);
  caja(c, 0.05, 0.07, 0.01, M(0x2a1c18), 0.03, 0.06, 0.076); caja(c, 0.045, 0.04, 0.01, M(0xf0e8d8), -0.055, 0.1, 0.076);
  const rampa = caja(c, 0.05, 0.008, 0.13, M(0x9a7248), 0.03, 0.026, 0.125); rampa.rotation.x = 0.48;
  for (const [x, z] of [[0.14, 0.03], [0.2, -0.03]]) { cil(c, 0.03, 0.022, 0.018, 8, M(0xd9b43a), x, 0, z); for (let i = 0; i < 3; i++) bola(c, 0.01, M(0xfff6e4), x + (i - 1) * 0.013, 0.022, z, 1); }
  for (let i = 0; i < 7; i++) {
    const a = 5.1 + i * 0.2; cil(g, 0.01, 0.01, 0.085, 5, M(0xf0e8d8), Math.cos(a) * 0.76, 0, Math.sin(a) * 0.76);
    if (i < 6) for (const y of [0.03, 0.062]) caja(g, 0.155, 0.01, 0.008, M(0xf0e8d8), Math.cos(a + 0.1) * 0.755, y, Math.sin(a + 0.1) * 0.755).rotation.y = -(a + 0.1 + Math.PI / 2);
  }
  const aves = [...Array.from({ length: n }, () => gallina(rnd)), gallina(rnd, 0xf6d84a, 0.5), gallina(rnd, 0xf6d84a, 0.5), gallina(rnd, 0xf6d84a, 0.5)];
  return { gal, aves };
}

// Maizal: hileras de plantas altas con choclos, silo y un carro cargado.
function maizal(g, rnd) {
  const silo = [-0.4, -0.38, 0.21], carro = [0.4, -0.06, 0.2], plantas = [];
  const verde = [0x4f9a3a, 0x5fae42, 0x3f8432], choclo = M(0xf8cc2e), chala = M(0x9ccb5a), flor = M(0xe0c078);
  for (let fila = 0; fila < 8; fila++) for (let i = 0; i < 11; i++) {
    const x = -0.7 + i * 0.14 + (rnd() - 0.5) * 0.03, z = -0.68 + fila * 0.185 + (rnd() - 0.5) * 0.02;
    if (Math.hypot(x, z) > 0.76 || Math.hypot(x, z - FICHA_Z) < 0.36 || [silo, carro].some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
    const a = grupo(g, x, z, rnd() * TAU), h = 0.25 + rnd() * 0.07, v = M(uno(verde, rnd));
    cil(a, 0.006, 0.01, h, 5, v);
    for (let k = 0; k < 4; k++) {
      const an = k * 2.4, y = h * (0.2 + k * 0.18), c = Math.cos(an), s = Math.sin(an);
      palo(a, [0, y, 0], [c * 0.05, y + 0.045, s * 0.05], 0.007, 0.007, v);
      palo(a, [c * 0.05, y + 0.045, s * 0.05], [c * 0.092, y + 0.012, s * 0.092], 0.007, 0.001, v);
    }
    for (const s of i % 2 ? [1] : [1, -1]) {
      const m = grupo(a, s * 0.018, 0, 0, h * (s > 0 ? 0.5 : 0.62));
      m.rotation.z = -s * 0.42;
      cil(m, 0.011, 0.016, 0.06, 7, choclo); cono(m, 0.011, 0.014, 7, choclo, 0, 0.06, 0); cil(m, 0.018, 0.012, 0.026, 6, chala, 0, -0.005, 0);
    }
    for (let k = -1; k < 2; k++) palo(a, [0, h, 0], [k * 0.018, h + 0.045, 0.006 * k], 0.003, 0.002, flor);
    plantas.push({ a, f: x * 4 + z * 3 });
  }
  const s = grupo(g, silo[0], silo[1]), chapa = M(0xc8d0d6, { metalness: 0.4, roughness: 0.4 });
  cil(s, 0.105, 0.105, 0.36, 14, chapa); for (let i = 1; i < 5; i++) cil(s, 0.109, 0.109, 0.008, 14, M(0x98a2aa), 0, i * 0.07, 0);
  cono(s, 0.12, 0.09, 14, M(0xb83a2c), 0, 0.36, 0); caja(s, 0.05, 0.08, 0.01, M(0x5a3a26), 0, 0, 0.105);
  const c = grupo(g, carro[0], carro[1], -0.5), mad = M(0x8a5a34);
  caja(c, 0.19, 0.012, 0.11, mad, 0, 0.045, 0);
  for (const z of [-0.055, 0.055]) { caja(c, 0.19, 0.04, 0.01, mad, 0, 0.055, z); const r = cil(c, 0.038, 0.038, 0.012, 12, M(0x4a3020), 0.02, 0, z * 1.25); r.rotation.x = Math.PI / 2; r.position.y = 0.038; }
  for (const x of [-0.09, 0.09]) caja(c, 0.01, 0.04, 0.11, mad, x, 0.055, 0);
  palo(c, [-0.09, 0.05, 0], [-0.18, 0.012, 0], 0.007, 0.006, mad);
  for (let i = 0; i < 16; i++) { const m = cil(c, 0.011, 0.014, 0.05, 6, choclo, (rnd() - 0.5) * 0.13, 0, (rnd() - 0.5) * 0.06); m.position.y = 0.075 + rnd() * 0.035; m.rotation.set(1.4, 0, rnd() * 3); }
  for (const [x, z] of lugares(7, rnd, { sep: 0.12, rmax: 0.74, evitar: [silo] })) { const m = cil(g, 0.009, 0.012, 0.045, 6, choclo, x, 0, z); m.position.y = 0.012; m.rotation.set(Math.PI / 2, 0, rnd() * 3); }
  // Un cuervo que da vueltas buscando dónde bajar.
  const cv = new THREE.Group(), n = M(0x1c1a24);
  bola(cv, 0.022, n, 0, 0, 0, 1).scale.x = 1.6; bola(cv, 0.014, n, 0.038, 0.01, 0, 1); cono(cv, 0.005, 0.02, 4, M(0xf0a030), 0.06, 0, 0).rotation.z = -1.57;
  const alas = [-1, 1].map(l => { const a = new THREE.Group(); caja(a, 0.03, 0.005, 0.07, n, 0, 0, l * 0.04); cv.add(a); return { a, l }; });
  g.add(cv);
  vida(g, mecer(plantas, 1.8), t => {
    const a = t * 0.8;
    cv.position.set(Math.cos(a) * 0.48, 0.56 + Math.sin(t * 0.9) * 0.07, Math.sin(a) * 0.38 - 0.08); cv.rotation.y = -a - Math.PI / 2;
    for (const { a: ala, l } of alas) ala.rotation.x = -l * Math.sin(t * 11) * 0.6;
  });
}

function girasoles(g, rnd) {
  const col = [-0.44, -0.24, 0.16], flores = [];
  for (const [x, z] of lugares(26, rnd, { sep: 0.12, rmax: 0.74, evitar: [col] })) {
    const a = grupo(g, x, z), h = 0.17 + rnd() * 0.11;
    cil(a, 0.007, 0.009, h, 5, M(0x4f8a3a));
    for (const s of [-1, 1]) { const o = bola(a, 0.026, M(0x5fa843), s * 0.026, h * 0.5, 0); o.scale.set(1.3, 0.3, 0.7); o.rotation.z = s * 0.5; }
    const c = grupo(a, 0, 0, 0, h);
    for (let i = 0; i < 10; i++) { const an = (i / 10) * TAU; const p = caja(c, 0.032, 0.02, 0.006, M(i % 2 ? 0xf8c82a : 0xf2b01e), Math.cos(an) * 0.044, Math.sin(an) * 0.044 - 0.01, 0); p.rotation.z = an; }
    poner(c, new THREE.CylinderGeometry(0.031, 0.031, 0.014, 10).rotateX(Math.PI / 2), M(0x5a3418), 0, 0, 0.004);
    flores.push({ c, a, f: rnd() * 6 });
  }
  const k = grupo(g, col[0], col[1]);
  caja(k, 0.13, 0.02, 0.1, M(0x7a5236), 0, 0.03, 0);
  [0.062, 0.066, 0.058, 0.042, 0.022].forEach((r, i) => cil(k, r * 0.94, r, 0.032, 10, M(i % 2 ? 0xe8b23a : 0xd99a2a), 0, 0.05 + i * 0.03, 0));
  cil(k, 0.013, 0.013, 0.01, 8, M(0x2a1c14), 0, 0.075, 0.063).rotation.x = Math.PI / 2;
  const abejas = Array.from({ length: 6 }, () => {
    const b = new THREE.Group(); b.add(new THREE.Group());
    bola(b, 0.014, M(0xf8c82a), 0, 0, 0, 1); bola(b, 0.0125, M(0x2a2024), -0.011, 0, 0, 1);
    for (const z of [-0.012, 0.012]) bola(b, 0.011, M(0xffffff, { transparent: true, opacity: 0.7 }), 0, 0.013, z).scale.y = 0.3;
    g.add(b);
    return { b, f: rnd() * 6, r: 0.15 + rnd() * 0.35, v: 0.8 + rnd() * 0.6 };
  });
  vida(g, t => {
    for (const { c, a, f } of flores) { c.rotation.y = Math.sin(t * 0.25) * 0.7; c.rotation.x = -0.35; a.rotation.z = Math.sin(t * 1.6 + f) * 0.05; }
    for (const { b, f, r, v } of abejas) { const u = t * v + f; b.position.set(Math.cos(u) * r - 0.12, 0.3 + Math.sin(u * 2.3) * 0.06, Math.sin(u * 1.3) * r - 0.1); b.rotation.y = -u - Math.PI / 2; }
  });
}

function calabazar(g, rnd) {
  const esp = [0, -0.2, 0.2];
  const e = grupo(g, esp[0], esp[1]), mad = M(0x6a4a30), paja = M(0xe0b84a);
  cil(e, 0.012, 0.014, 0.36, 5, mad); caja(e, 0.3, 0.016, 0.016, mad, 0, 0.24, 0);
  caja(e, 0.11, 0.13, 0.05, M(0x7a3a8a), 0, 0.14, 0); caja(e, 0.022, 0.13, 0.054, M(0xe8781e), 0, 0.14, 0);
  for (const s of [-1, 1]) { caja(e, 0.09, 0.04, 0.04, M(0x7a3a8a), s * 0.095, 0.228, 0); cono(e, 0.024, 0.05, 5, paja, s * 0.155, 0.226, 0).rotation.z = -s * 1.57; }
  calabaza(e, 0.05, 0, 0, 0).position.y = 0.29;
  cil(e, 0.07, 0.07, 0.008, 10, M(0x2a2024), 0, 0.36, 0); cono(e, 0.042, 0.1, 8, M(0x2a2024), 0, 0.365, 0).rotation.z = 0.15;
  const cal = lugares(38, rnd, { sep: 0.112, rmax: 0.78, evitar: [esp] });
  // Unas pocas grandes y muchas chicas. Las de cara encendida son una de cada tres.
  cal.forEach(([x, z], i) => fundir(calabaza(g, i < 7 ? 0.072 + rnd() * 0.016 : 0.038 + rnd() * 0.028, x, z, (rnd() - 0.5) * 1.2, i % 3 === 0)));
  const tallos = lugares(9, rnd, { sep: 0.1, rmax: 0.8, evitar: [esp, ...cal.map(([x, z]) => [x, z, 0.06])] }).map(([x, z]) => {
    const a = grupo(g, x, z, rnd() * 3), h = 0.2 + rnd() * 0.08;
    cil(a, 0.006, 0.008, h, 4, M(0xb89a4a)); for (let i = 0; i < 4; i++) palo(a, [0, h * (0.3 + i * 0.18), 0], [(i % 2 ? 1 : -1) * 0.06, h * (0.26 + i * 0.18), 0.01], 0.006, 0.002, M(0xc8aa5a));
    return { a, f: rnd() * 6 };
  });
  const cuervos = [-0.12, 0.11].map((x, i) => { const c = grupo(e, x, 0, 0.6 - i, 0.256), n = M(0x1c1a24); bola(c, 0.022, n, 0, 0.02, 0, 1).scale.x = 1.4; bola(c, 0.013, n, 0.026, 0.038, 0, 1); cono(c, 0.005, 0.018, 4, M(0xf0a030), 0.044, 0.03, 0).rotation.z = -1.57; return c; });
  vida(g, mecer(tallos, 2), t => cuervos.forEach((c, i) => { c.position.y = 0.256 + Math.max(0, Math.sin(t * 1.3 + i * 2)) ** 8 * 0.03; c.rotation.y = Math.sin(t * 0.7 + i * 3) * 0.9; }), murcielagos(g, 3, rnd));
}

function arrozal(g, rnd) {
  const agua = M(0x6fb8c8, { roughness: 0.15, metalness: 0.1 }), brotes = [];
  // Terrazas escalonadas: suben hacia el fondo.
  const terr = [[-0.36, -0.42, 0.28, 0.13], [0.24, -0.46, 0.27, 0.16], [-0.06, -0.12, 0.25, 0.08], [0.5, -0.08, 0.2, 0.06], [-0.54, 0.02, 0.18, 0.045], [-0.44, 0.38, 0.12, 0.02], [0.48, 0.32, 0.13, 0.02]];
  for (const [x, z, r, h] of terr) {
    cil(g, r, r * 1.08, h, 9, M(0x8a6a42), x, 0, z); cil(g, r * 1.01, r * 1.01, 0.014, 9, M(0x7fb04a), x, h - 0.002, z); cil(g, r * 0.87, r * 0.87, 0.016, 9, agua, x, h, z);
    for (let i = 0; i < r * 85; i++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * 0.76, b = grupo(g, x + Math.cos(a) * d, z + Math.sin(a) * d, rnd() * 3, h + 0.012);
      for (const s of [-1, 0, 1]) cono(b, 0.006, 0.055, 3, M(uno([0x6fc04a, 0x8ad05a], rnd)), s * 0.008, 0, 0).rotation.z = -s * 0.3;
      brotes.push({ a: b, f: x * 5 + z * 4 });
    }
  }
  const c = grupo(g, 0.24, -0.5, -0.3, 0.17), mad = M(0x7a5236);
  for (const x of [-0.06, 0.06]) for (const z of [-0.04, 0.04]) cil(c, 0.007, 0.007, 0.06, 5, mad, x, 0, z);
  caja(c, 0.15, 0.07, 0.11, M(0xc8a060), 0, 0.05, 0); caja(c, 0.035, 0.05, 0.01, M(0x3a2418), 0, 0.05, 0.055); tejado(c, 0.21, 0.19, 0.1, M(0xb08a42), 0, 0.12, 0);
  const gente = [[-0.32, -0.36, 0.14, 0x2d5fa8], [0, -0.08, 0.09, 0xb03a4a]].map(([x, z, y, col], i) => {
    const p = grupo(g, x, z, i * 2, y); cil(p, 0.016, 0.026, 0.065, 7, M(col)); const s = grupo(p, 0, 0, 0, 0.06);
    bola(s, 0.017, M(0xe0b088), 0, 0.012, 0, 1); cono(s, 0.045, 0.028, 10, M(0xe8cf8a), 0, 0.018, 0); return p;
  });
  vida(g, mecer(brotes, 3), t => gente.forEach((p, i) => { p.rotation.x = 0.2 + Math.max(0, Math.sin(t * 1.4 + i * 2)) * 0.5; }));
}

// ---------- Pradera (oveja)

function praderaGallinas(g, rnd) {
  const { gal, aves } = corral(g, rnd, 8);
  for (const [x, z] of lugares(12, rnd, { sep: 0.12, evitar: [gal] })) cono(g, 0.022, 0.05, 4, M(uno([0x5fa843, 0x74b84f], rnd)), x, 0, z, rnd() * 3);
  for (const [x, z] of lugares(9, rnd, { sep: 0.12, evitar: [gal] })) bola(g, 0.011, M(0xe8b23a), x, 0.005, z);
  vida(g, pasear(g, aves, rnd, [gal], 0.68));
}

export const cerdo = (color, s, vel) => cuadrupedo({ cuerpo: color, largo: 0.105, alto: 0.06, ancho: 0.062, pata: 0.024, s, vel, extra: (d, cab) => {
  const h = cil(cab, 0.013, 0.013, 0.014, 8, M(0xe8869a), 0.052, -0.006, 0); h.rotation.z = Math.PI / 2; h.position.y = 0.004;
  for (const z of [-0.013, 0.013]) cono(cab, 0.01, 0.018, 3, M(0xe8869a), 0.014, 0.024, z);
  poner(d, new THREE.TorusGeometry(0.01, 0.003, 4, 8), M(0xe8869a), -0.056, 0.065, 0);
} });
function chanchos(g, rnd) {
  const chiq = [-0.38, -0.36, 0.24], charco = [0.3, -0.26, 0.26];
  const c = grupo(g, chiq[0], chiq[1], 0.5);
  caja(c, 0.22, 0.09, 0.15, M(0x9a7248)); tejado(c, 0.26, 0.2, 0.06, M(0x7a3a2a), 0, 0.09, 0); caja(c, 0.08, 0.065, 0.01, M(0x2a1c18), 0, 0, 0.076);
  caja(g, 0.17, 0.035, 0.06, M(0x6b4a2f), -0.08, 0, -0.12); caja(g, 0.15, 0.038, 0.04, M(0xe0b84a), -0.08, 0, -0.12);
  cil(g, charco[2], charco[2] * 1.05, 0.01, 14, M(0x6a4a30), charco[0], 0, charco[1]); cil(g, charco[2] * 0.8, charco[2] * 0.8, 0.013, 14, M(0x523622, { roughness: 0.3 }), charco[0], 0, charco[1]);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; if (Math.sin(a) > 0.45) continue; cil(g, 0.01, 0.01, 0.08, 5, M(0x8a6a48), Math.cos(a) * 0.77, 0, Math.sin(a) * 0.77); caja(g, 0.18, 0.012, 0.01, M(0x9a7a58), Math.cos(a) * 0.765, 0.05, Math.sin(a) * 0.765).rotation.y = -(a + Math.PI / 2); }
  const quieto = cerdo(0xf4a6b4, 1.15, 0); quieto.g.position.set(charco[0], -0.012, charco[1]); quieto.g.rotation.y = -2.4; g.add(quieto.g);
  for (const [x, z] of [[0.02, 0.03], [-0.03, -0.025]]) caja(quieto.g, 0.04, 0.004, 0.03, M(0x523622), x, 0.099, z);
  vida(g, pasear(g, [cerdo(0xf4a6b4, 1.1, 0.05), cerdo(0xf0b8a8, 1.1, 0.05), cerdo(0x5a4644, 1.05, 0.055), cerdo(0xf8bcc8, 0.6, 0.1), cerdo(0xf8bcc8, 0.6, 0.1), cerdo(0xf8bcc8, 0.6, 0.1)], rnd, [chiq, charco, [-0.08, -0.12, 0.14]]),
    t => { quieto.g.rotation.x = Math.sin(t * 1.7) * 0.12; });
}

function unicornios(g, rnd) {
  const arco = [0, -0.4, 0.1];
  [0xf0504a, 0xf8a03a, 0xf8e04a, 0x5fc86a, 0x4aa0f0, 0xa06ae0].forEach((c, i) => { const m = poner(g, new THREE.TorusGeometry(0.44 - i * 0.026, 0.0135, 6, 26, Math.PI), M(c, { emissive: c, emissiveIntensity: 0.25 }), 0, 0, -0.42); m.castShadow = false; });
  const nube = M(0xffffff);
  for (const s of [-1, 1]) for (const [x, y, r] of [[0, 0.04, 0.075], [0.08, 0.03, 0.055], [-0.08, 0.03, 0.055], [0.02, 0.09, 0.05]]) bola(g, r, nube, s * 0.38 + x, y, -0.42, 1);
  for (const [x, z] of lugares(8, rnd, { sep: 0.16, evitar: [arco, [-0.38, -0.42, 0.18], [0.38, -0.42, 0.18]] })) { const s = 0.7 + rnd() * 0.8; cil(g, 0.01 * s, 0.013 * s, 0.05 * s, 6, M(0xfff4ea), x, 0, z); cupula(g, 0.038 * s, M(uno([0xe86ab0, 0x9a6ae0, 0x4ac0d8], rnd)), x, 0.045 * s, z, 0.8); }
  for (const [x, z] of lugares(16, rnd, { sep: 0.08 })) bola(g, 0.013, M(uno([0xffa0d0, 0xffffff, 0xf8e04a, 0xb090f0], rnd)), x, 0.015, z);
  const uni = (crin, s) => cuadrupedo({ cuerpo: 0xffffff, largo: 0.11, alto: 0.05, ancho: 0.045, pata: 0.06, cuello: 0.055, s, vel: 0.08, extra: (d, cab) => {
    const o = M(0xf2c84b, { metalness: 0.5, roughness: 0.3, emissive: 0xf2a81b, emissiveIntensity: 0.4 }); cono(cab, 0.008, 0.055, 6, o, 0.036, 0.07, 0).rotation.z = -0.4;
    caja(cab, 0.014, 0.075, 0.012, M(crin), -0.014, 0.004, 0); caja(cab, 0.022, 0.012, 0.014, M(crin), 0.004, 0.08, 0);
    palo(d, [-0.052, 0.1, 0], [-0.09, 0.045, 0], 0.013, 0.007, M(crin));
  } });
  vida(g, pasear(g, [uni(0xf07ac0, 1.05), uni(0x8a7af0, 1.05), uni(0x4ac0d8, 1), uni(0xf8a03a, 0.65),
    uni(0x5fc86a, 1), uni(0xf0504a, 0.95), uni(0xa06ae0, 0.65), uni(0xf07ac0, 0.6)], rnd, [[0, -0.42, 0.14], [-0.38, -0.42, 0.18], [0.38, -0.42, 0.18]], 0.64, 0.14),
    lluvia(g, 20, [0xfff3a0, 0xffb0e0, 0xb0e8ff], rnd, { sube: true, brilla: true, tam: 0.014, vel: 0.1, alto: 0.6 }));
}

export function ovejaZombi(rnd) {
  const o = new THREE.Group(), cu = bola(o, 0.052, M(uno([0x9ab88a, 0x8aa87a], rnd)), 0, 0.068, 0, 1); cu.scale.set(1.35, 1, 1);
  const hueso = M(0xe6dfc8); for (const x of [-0.02, 0.005, 0.03]) poner(o, new THREE.TorusGeometry(0.043, 0.005, 4, 8, Math.PI * 0.8), hueso, x, 0.066, 0.012).rotation.y = Math.PI / 2;
  for (const x of [-0.035, 0.035]) for (const z of [-0.022, 0.022]) cil(o, 0.007, 0.007, 0.04, 5, M(0x3a4034), x, 0, z);
  const cabeza = new THREE.Group(); cabeza.position.set(0.06, 0.08, 0); caja(cabeza, 0.042, 0.036, 0.034, M(0x4a5a44), 0.022, -0.018, 0);
  for (const z of [-0.011, 0.011]) bola(cabeza, 0.0065, luz(0xff5040, 0xff2010, 2), 0.044, 0.004, z); o.add(cabeza);
  return { g: o, cabeza, vel: 0.032 + rnd() * 0.015 };
}
function ovejasZombi(g, rnd) {
  const cripta = [-0.36, -0.36, 0.23];
  const c = grupo(g, cripta[0], cripta[1], 0.45), p = M(0x6f6d7a);
  caja(c, 0.2, 0.12, 0.17, p); tejado(c, 0.24, 0.2, 0.07, M(0x55535f), 0, 0.12, 0); caja(c, 0.07, 0.09, 0.01, luz(0x5af0a0, 0x2ad080, 0.9), 0, 0, 0.086);
  for (const x of [-0.055, 0.055]) cil(c, 0.012, 0.012, 0.12, 6, M(0x8a8896), x, 0, 0.095);
  const tumbas = lugares(5, rnd, { sep: 0.25, rmax: 0.68, evitar: [cripta] }); tumbas.forEach(([x, z]) => lapida(g, x, z, (rnd() - 0.5) * 0.7));
  for (const [x, z] of lugares(9, rnd, { sep: 0.12, evitar: [cripta] })) cono(g, 0.018, 0.05, 4, M(0x5a6a42), x, 0, z, rnd() * 3);
  const manos = lugares(2, rnd, { sep: 0.4, rmax: 0.5, evitar: [cripta] }).map(([x, z]) => { const m = grupo(g, x, z), v = M(0x7aa06a); cil(m, 0.013, 0.015, 0.06, 6, v); for (let i = -1; i < 2; i++) palo(m, [i * 0.007, 0.055, 0], [i * 0.018, 0.092, 0.006], 0.005, 0.004, v); return m; });
  const zombi = () => ovejaZombi(rnd);
  vida(g, pasear(g, Array.from({ length: 9 }, zombi), rnd, [cripta, ...tumbas.map(([x, z]) => [x, z, 0.09])], 0.64, 0.14), niebla(g, 0x9ae0b0, rnd, 7), murcielagos(g, 2, rnd),
    t => manos.forEach((m, i) => { m.position.y = -0.03 + Math.sin(t * 1.1 + i * 2) * 0.03; m.rotation.z = Math.sin(t * 2.3 + i) * 0.25; }));
}

export const llama = (cuerpo, manta, s) => cuadrupedo({ cuerpo, cara: cuerpo, largo: 0.1, alto: 0.055, ancho: 0.05, pata: 0.055, cuello: 0.075, s, vel: 0.055, extra: (d, cab, y) => {
  caja(d, 0.05, 0.03, 0.056, M(manta), -0.005, y - 0.022, 0); caja(d, 0.012, 0.031, 0.057, M(0xf8d84a), -0.005, y - 0.022, 0);
  for (const z of [-0.011, 0.011]) { cono(cab, 0.006, 0.026, 4, M(cuerpo), 0.008, 0.098, z); bola(cab, 0.007, M(manta), 0.008, 0.094, z * 1.7); }
  caja(cab, 0.03, 0.01, 0.032, M(manta), 0.004, 0.025, 0);
} });
function llamas(g, rnd) {
  const casa = [-0.4, -0.36, 0.21];
  const c = grupo(g, casa[0], casa[1], 0.4); cil(c, 0.12, 0.13, 0.11, 10, M(0x9a8a72)); cono(c, 0.165, 0.13, 10, M(0xc8a24a), 0, 0.11, 0); caja(c, 0.05, 0.08, 0.02, M(0x3a2418), 0, 0, 0.122);
  // Pirca: muro bajo de piedras.
  for (let i = 0; i < 19; i++) { const a = 4.6 + i * 0.105; for (let y = 0; y < 2; y++) caja(g, 0.07, 0.035, 0.05, M(uno([0x9a9488, 0x85807a, 0xaaa498], rnd)), Math.cos(a + y * 0.05) * 0.75, y * 0.033, Math.sin(a + y * 0.05) * 0.75).rotation.y = -(a + Math.PI / 2) + (rnd() - 0.5) * 0.2; }
  for (const [x, z] of lugares(12, rnd, { sep: 0.12, evitar: [casa] })) for (let i = 0; i < 4; i++) cono(g, 0.007, 0.07, 3, M(0xd8c060), x + Math.cos(i * 1.6) * 0.012, 0, z + Math.sin(i * 1.6) * 0.012).rotation.set(Math.sin(i * 1.6) * 0.3, 0, -Math.cos(i * 1.6) * 0.3);
  vida(g, pasear(g, [llama(0xf6eedc, 0xd8304a, 1.1), llama(0x9a6a42, 0x2d7dd2, 1.1), llama(0xf6eedc, 0x8a3ab0, 1.05), llama(0xc8a27a, 0x1e9e7a, 1), llama(0xffffff, 0xf08a2a, 0.65),
    llama(0x6a4a34, 0xf0c030, 1.05), llama(0xf6eedc, 0x2d9a4a, 1), llama(0x9a6a42, 0xd8304a, 0.65), llama(0xc8a27a, 0x2d7dd2, 0.6)], rnd, [casa], 0.6, 0.14));
}

// ---------- Montaña (piedra)

const pico = (g, x, z, r, h, color, gorro, rnd) => { const rot = rnd() * 3; cono(g, r, h, 6, M(color), x, 0, z, rot); if (gorro) cono(g, r * 0.38, h * 0.37, 6, gorro, x, h * 0.64, z, rot); };

function cristales(g, rnd) {
  const u = relojCristal(), O = [0, -0.3], VI = [0xa24df5, 0xc98aff, 0x7a4af0], AZ = [0x4a7cff, 0x8ab8ff, 0x6a5af8], CE = [0x2cc8ea, 0x8af0ff, 0x3a9af5], RO = [0xf04cc0, 0xff9ae0, 0xb05af8], PIEDRA = [0x57526e, 0x6a6580, 0x45415a];
  const chicos = [[-0.54, -0.02, 0.32, 8, CE], [0.53, 0.02, 0.3, 8, AZ], [-0.5, -0.5, 0.2, 6, RO], [0.5, -0.47, 0.22, 6, CE], [-0.36, 0.42, 0.15, 5, AZ], [0.4, 0.45, 0.16, 5, RO]];
  const vetas = vetasCristal(u, O, chicos.map(([x, z]) => [x, z]), [...chicos.map(c => c[4][0])]); vetas.position.y = 0.012; g.add(vetas);
  // El racimo grande va con su geoda: media cáscara de piedra por detrás.
  const geoda = grupo(g, ...O); geoda.userData.entero = true;
  geoda.add(racimoCristal(u, { alto: 0.68, n: 15, colores: VI, semilla: 1.3 }));
  for (let i = 0; i < 15; i++) { const a = Math.PI * 0.94 + (i / 14) * Math.PI * 1.12, r = 0.3 + (i % 2) * 0.035, s = 0.055 + rnd() * 0.03 + 0.035 * Math.sin((i / 14) * Math.PI); const b = bola(geoda, s, M(uno(PIEDRA, rnd)), Math.cos(a) * r, s * 0.5, Math.sin(a) * r); b.scale.y = 1.25 + Math.sin((i / 14) * Math.PI) * 0.8; b.rotation.set(rnd() * 0.5, rnd() * 3, 0); }
  for (let i = 0; i < 7; i++) { const a = 0.25 + (i / 6) * 2.6; bola(geoda, 0.025 + rnd() * 0.02, M(uno(PIEDRA, rnd)), Math.cos(a) * 0.3, 0.012, Math.sin(a) * 0.3).rotation.set(rnd() * 3, rnd() * 3, 0); }
  const racimos = chicos.map(([x, z, alto, n, colores], j) => {
    const c = grupo(g, x, z);
    c.add(racimoCristal(u, { alto, n, colores, semilla: j * 2.1 + 0.7, lejos: Math.hypot(x - O[0], z - O[1]) }));
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + j; bola(c, alto * (0.08 + rnd() * 0.06), M(uno(PIEDRA, rnd)), Math.cos(a) * alto * 0.42, 0.008, Math.sin(a) * alto * 0.42).rotation.set(rnd() * 3, rnd() * 3, 0); }
    return c;
  });
  for (const [x, z] of lugares(9, rnd, { sep: 0.12, rmax: 0.76, evitar: [[...O, 0.4], ...chicos.map(([x, z]) => [x, z, 0.17])] })) bola(g, 0.022 + rnd() * 0.025, M(uno(PIEDRA, rnd)), x, 0.012, z).rotation.set(rnd() * 3, rnd() * 3, 0);
  // Astillas que giran alrededor de la punta más alta.
  const astillas = Array.from({ length: 7 }, (_, i) => { const m = astillaCristal(u, 0.075 + (i % 3) * 0.02, [VI, CE, RO][i % 3][1], i * 1.9); geoda.add(m); return m; });
  vida(g, t => {
    u.uT.value = t; vetas.userData.seguir(geoda, racimos);
    astillas.forEach((m, i) => { const a = (i / 7) * TAU + t * 0.45, r = 0.27 + (i % 2) * 0.07; m.position.set(Math.cos(a) * r, 0.52 + (i % 3) * 0.08 + Math.sin(t * 1.3 + i * 1.7) * 0.035, Math.sin(a) * r); m.rotation.set(0.35 * Math.sin(t * 0.8 + i), t * 0.9 + i, 0.3); });
  }, lluvia(g, 22, [VI[1], CE[1], RO[1], 0xffffff], rnd, { sube: true, brilla: true, tam: 0.01, vel: 0.1, alto: 0.85 }));
}

function volcan(todo, rnd) {
  const X = 0, Z = -0.24, H = 0.52, roca = M(0x4a3c3c), R = relojLava(), rios = [[1.2, 0.84], [2.25, 0.78], [0.12, 1], [3.35, 1], [4.7, 0.6]];
  // Va todo en un grupo: si una ciudad lo achica o lo corre, la lava se mueve con el cerro.
  const g = new THREE.Group(); g.position.set(X, 0, Z); todo.add(g);
  cil(g, 0.13, 0.5, H, 9, roca);
  // La ladera tiene nueve caras: la colada se apoya justo sobre ellas.
  const cara = a => { const paso = TAU / 9, b = ((Math.PI / 2 - a) % paso + paso) % paso; return Math.cos(paso / 2) / Math.cos(b - paso / 2); };
  const boca = charcoLava(0.122, R, { semilla: 2, escala: 17 }); boca.position.y = H + 0.012; g.add(boca);
  const luzBoca = brilloLava(0.3, R, { fuerza: 0.75 }); luzBoca.position.y = H + 0.03; g.add(luzBoca);
  for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU; if (rios.every(([b]) => Math.cos(a - b) < 0.95)) bola(g, 0.03 + rnd() * 0.012, M(0x3a2e2e), Math.cos(a) * 0.128, H, Math.sin(a) * 0.128).rotation.set(rnd() * 3, rnd() * 3, 0); }
  rios.forEach(([a, l], j) => {
    const punto = (v, s) => {
      const w = v * l, ancho = 0.034 + 0.022 * w + 0.008 * Math.sin(w * 11 + j), an = a + Math.sin(w * 6 + j) * 0.09 * w + (s * ancho) / (0.13 + 0.37 * w), lomo = 0.02 * (1 - s * s) + 0.002;
      const r = (0.13 + 0.37 * w) * cara(an) + lomo * 0.81; return [Math.cos(an) * r, H * (1 - w) + lomo * 0.58 + (v < 0.02 ? 0.008 : 0), Math.sin(an) * r];
    };
    g.add(coladaLava(punto, l * 0.64, 0.4, R, { semilla: j + 1 }));
    if (l < 1) return;
    // Las que llegan abajo se juntan en un charco.
    const an = a + Math.sin(6 + j) * 0.09, c = charcoLava(0.105, R, { semilla: j + 5, escala: 15 }), b = brilloLava(0.23, R, { fuerza: 0.5 });
    c.position.set(Math.cos(an) * 0.545, 0.014, Math.sin(an) * 0.545); b.position.set(c.position.x, 0.03, c.position.z); g.add(c, b);
    for (let i = 0; i < 7; i++) { const q = an + (i / 6 - 0.5) * 3.6; bola(g, 0.018 + rnd() * 0.014, M(uno([0x3a2e2e, 0x574848], rnd)), c.position.x + Math.cos(q) * 0.115, 0.01, c.position.z + Math.sin(q) * 0.115); }
  });
  for (const [x, z] of lugares(9, rnd, { sep: 0.13, rmax: 0.76, evitar: [[X, Z, 0.56], [0.55, -0.2, 0.18], [-0.55, -0.35, 0.18]] })) bola(todo, 0.035 + rnd() * 0.03, M(uno([0x3a2e2e, 0x574848], rnd)), x, 0.02, z);
  // Hierve todo el tiempo y, cada unos diez segundos, entra en erupción: más bombas, más alto y las coladas se encienden.
  const erupcion = t => Math.max(0, Math.sin(t * 0.62)) ** 5, metal = [METAL(), new THREE.MeshBasicMaterial({ color: 0xff5a14 })];
  const bombas = Array.from({ length: 16 }, (_, i) => ({ m: poner(g, new THREE.IcosahedronGeometry(1, 0), metal[i % 2], 0, H, 0), a: i * 2.4 + rnd(), f: i / 16, v: 0.62 + rnd() * 0.2, r: 0.55 + rnd() * 0.45, s: 0.014 + rnd() * 0.012 }));
  vida(todo, t => {
    R.uT.value = t; R.uE.value = erupcion(t);
    for (const b of bombas) {
      const n = t * b.v + b.f, w = n % 1, fz = erupcion((Math.floor(n) - b.f) / b.v), sale = fz > 0.12 || b.f < 0.26, r = 0.06 + b.r * (0.16 + fz * 0.42), alto = 0.09 + fz * 0.4;
      // Cae sobre la ladera, o en el llano si voló lejos.
      const piso = Math.max(0.01, H * (1 - Math.max(0, r - 0.13) / 0.37));
      b.m.position.set(Math.cos(b.a) * r * w, H + (piso - H) * w * w + 4 * alto * w * (1 - w), Math.sin(b.a) * r * w);
      b.m.scale.setScalar(sale ? b.s * Math.min(1, w * 12, (1 - w) * 10) + 0.0001 : 0.0001);
    }
  }, humo(g, 0, H + 0.05, 0, { color: 0x5a5254, n: 7, tam: 1.7, alto: 0.7 }));
}

function minaOro(g, rnd) {
  const oro = M(0xf6c83a, { metalness: 0.65, roughness: 0.3, emissive: 0x8a5a00, emissiveIntensity: 0.35 }), mad = M(0x6a4a2e);
  pico(g, -0.02, -0.4, 0.4, 0.66, 0x8a7a68, null, rnd); pico(g, -0.46, -0.24, 0.24, 0.38, 0x7a6c5c, null, rnd); pico(g, 0.46, -0.3, 0.23, 0.42, 0x968672, null, rnd);
  for (let i = 0; i < 20; i++) { const a = 0.25 + rnd() * 2.6, u = 0.2 + rnd() * 0.65, r = 0.4 * u * 0.94; bola(g, 0.014 + rnd() * 0.014, oro, -0.02 + Math.cos(a) * r, 0.66 * (1 - u), -0.4 + Math.sin(a) * r); }
  const b = grupo(g, 0, -0.06); caja(b, 0.13, 0.13, 0.05, M(0x1a1210), 0, 0, -0.02); for (const s of [-1, 1]) caja(b, 0.022, 0.15, 0.03, mad, s * 0.075, 0, 0.012); caja(b, 0.2, 0.024, 0.04, mad, 0, 0.145, 0.012);
  bola(b, 0.016, luz(0xffd070, 0xffa030, 1.6), 0.1, 0.12, 0.02, 1);
  // Vía que sale de la mina y dobla hacia un costado.
  const via = u => new THREE.Vector3(-0.56 * u * u, 0, -0.06 + 0.24 * Math.sin(u * 1.9));
  for (let i = 0; i <= 13; i++) {
    const p = via(i / 13), q = via(Math.min(1, i / 13 + 0.02)), pr = via(Math.max(0, i / 13 - 0.02)), an = -Math.atan2(q.z - pr.z, q.x - pr.x);
    caja(g, 0.016, 0.008, 0.095, mad, p.x, 0, p.z).rotation.y = an;
    if (i < 13) for (const s of [-1, 1]) { const n = via((i + 1) / 13), dx = Math.sin(an) * 0.032 * s, dz = Math.cos(an) * 0.032 * s; palo(g, [p.x + dx, 0.013, p.z + dz], [n.x + dx, 0.013, n.z + dz], 0.004, 0.004, M(0x9aa0a6)); }
  }
  const v = new THREE.Group(); caja(v, 0.085, 0.045, 0.06, M(0x5a6068), 0, 0.026, 0); for (let i = 0; i < 7; i++) bola(v, 0.017, oro, (rnd() - 0.5) * 0.055, 0.075, (rnd() - 0.5) * 0.035);
  for (const x of [-0.026, 0.026]) for (const z of [-0.03, 0.03]) cil(v, 0.013, 0.013, 0.007, 8, M(0x2a2c30), x, 0.013, z).rotation.x = Math.PI / 2; g.add(v);
  for (const [x, z] of lugares(6, rnd, { sep: 0.14, evitar: [[0, -0.36, 0.46], [-0.3, 0.12, 0.2], [-0.5, 0.15, 0.15]] })) { bola(g, 0.036 + rnd() * 0.02, M(0x8a7a68), x, 0.02, z); bola(g, 0.017, oro, x + 0.02, 0.045, z + 0.01); }
  vida(g, t => { const u = 0.5 - 0.5 * Math.cos(t * 0.6), p = via(u), q = via(Math.min(1, u + 0.02)), r = via(Math.max(0, u - 0.02)); v.position.copy(p); v.rotation.y = -Math.atan2(q.z - r.z, q.x - r.x); });
}

export const pinguino = s => { const p = new THREE.Group(), d = new THREE.Group(), nieve = M(0xffffff); d.scale.setScalar(s); p.add(d); const n = M(0x22283a); bola(d, 0.034, n, 0, 0.048, 0, 1).scale.set(0.9, 1.35, 0.95); bola(d, 0.028, nieve, 0.012, 0.045, 0, 1).scale.set(0.85, 1.3, 0.85); bola(d, 0.022, n, 0.002, 0.1, 0, 1); const k = cono(d, 0.007, 0.022, 4, M(0xf8a02a), 0.028, 0.088, 0); k.rotation.z = -1.57; for (const z of [-0.013, 0.013]) caja(d, 0.024, 0.006, 0.014, M(0xf8a02a), 0.008, 0, z); for (const z of [-1, 1]) caja(d, 0.016, 0.045, 0.006, n, 0, 0.03, z * 0.034).rotation.x = -z * 0.3; return { g: p, cabeza: null, vel: 0.06 }; };
function glaciar(g, rnd) {
  const hielo = M(0xa8dcf4, { roughness: 0.12, transparent: true, opacity: 0.88 }), hielo2 = M(0x7cc4ea, { roughness: 0.12, transparent: true, opacity: 0.88 }), nieve = M(0xffffff);
  [[0.02, -0.4, 0.36, 0.76, hielo], [-0.38, -0.32, 0.25, 0.48, hielo2], [0.4, -0.3, 0.23, 0.42, hielo2], [-0.6, 0.02, 0.13, 0.24, hielo]].forEach(([x, z, r, h, m]) => { const rot = rnd() * 3; cono(g, r, h, 5, m, x, 0, z, rot); cono(g, r * 0.36, h * 0.35, 5, nieve, x, h * 0.66, z, rot); cil(g, r * 0.8, r * 1.02, 0.03, 9, nieve, x, 0, z); });
  const lago = [0.38, 0.1, 0.2]; cil(g, lago[2], lago[2], 0.008, 12, M(0x5ab0e0, { roughness: 0.08 }), lago[0], 0, lago[1]);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; poner(g, new THREE.SphereGeometry(0.045, 7, 5), nieve, lago[0] + Math.cos(a) * lago[2], 0, lago[1] + Math.sin(a) * lago[2]).scale.y = 0.5; }
  vida(g, pasear(g, [pinguino(1.1), pinguino(1.1), pinguino(1.1), pinguino(0.65)], rnd, [[0.02, -0.4, 0.4], [-0.38, -0.32, 0.3], [0.4, -0.3, 0.28], [-0.6, 0.02, 0.17]], 0.68), lluvia(g, 28, [0xffffff], rnd, { nieve: true, tam: 0.018 }));
}

// Cañas altas atrás y a los costados, y pandas en el claro.
function bambuzal(g, rnd) {
  const verdes = [0x7fae42, 0x93c050, 0x6a9a38].map(c => M(c)), hojas = [0x4f9a3a, 0x6fba48, 0x3f8632].map(c => M(c)), nudo = M(0xc8d88a), vivos = [];
  const claros = [[0.02, -0.12, 0.27], [-0.42, 0.24, 0.16], [0.44, 0.2, 0.15]];
  for (const [x, z] of lugares(26, rnd, { rmax: 0.74, sep: 0.13, libre: 0.36, evitar: claros })) {
    const m = grupo(g, x, z, rnd() * TAU), alto = (z > 0.05 ? 0.3 : 0.5) + rnd() * 0.16;
    m.userData.suelto = true;
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + rnd(), r = 0.012 + i * 0.009, h = alto * (0.72 + rnd() * 0.28), dx = Math.cos(a), dz = Math.sin(a), n = 5, ver = uno(verdes, rnd);
      const en = u => [dx * (r + u * u * 0.05), h * u, dz * (r + u * u * 0.05)];
      for (let k = 0; k < n; k++) { palo(m, en(k / n), en((k + 1) / n), 0.0095 - k * 0.0011, 0.0088 - k * 0.0011, ver); if (k) { const [nx, ny, nz] = en(k / n); cil(m, 0.0112 - k * 0.0011, 0.0112 - k * 0.0011, 0.006, 6, nudo, nx, ny - 0.003, nz); } }
      for (let k = 0; k < 7; k++) { const [hx, hy, hz] = en(0.5 + k * 0.083), b = k * 2.4 + i, c = Math.cos(b), s = Math.sin(b); palo(m, [hx, hy, hz], [hx + c * 0.042, hy + 0.012, hz + s * 0.042], 0.002, 0.0085, uno(hojas, rnd)); palo(m, [hx + c * 0.042, hy + 0.012, hz + s * 0.042], [hx + c * 0.086, hy - 0.016, hz + s * 0.086], 0.0085, 0.0008, uno(hojas, rnd)); }
    }
    fundir(m);
    const f = x * 4 + z * 3;
    vivos.push(t => { m.rotation.x = Math.sin(t * 1.1 + f) * 0.035; m.rotation.z = Math.cos(t * 0.9 + f) * 0.035; });
  }
  // Brotes, piedras con musgo y cañas cortadas para la merienda.
  for (const [x, z] of lugares(12, rnd, { rmax: 0.78, sep: 0.12, libre: 0.33, evitar: [claros[0]] })) { cono(g, 0.013, 0.05 + rnd() * 0.03, 6, M(0xa8a860), x, 0, z); cono(g, 0.015, 0.03, 6, M(0x8a7a48), x, 0, z); }
  for (const [x, z, r] of [[0.26, -0.22, 0.05], [0.31, -0.17, 0.032], [-0.24, 0.05, 0.036]]) { bola(g, r, M(0x8d938c), x, r * 0.45, z, 1); bola(g, r * 0.75, hojas[0], x - 0.006, r * 0.85, z, 1).scale.y = 0.45; }
  for (let i = 0; i < 5; i++) { const m = palo(g, [-0.16 + i * 0.02, 0.01 + (i % 2) * 0.012, 0.02], [-0.06 + i * 0.012, 0.01 + (i % 2) * 0.012, 0.1], 0.0085, 0.0085, verdes[i % 3]); m.castShadow = true; }
  // Mamá comiendo, otro que pasea y una cría que rueda.
  const sumar = (op, x, z, giro, mover) => { const p = panda(op), q = grupo(g, x, z, giro); const antes = []; p.grupo.traverse(o => antes.push(o)); q.userData.suelto = true; antes.forEach(o => { if (o.isGroup) o.userData.suelto = true; }); fundir(p.grupo); q.add(p.grupo); vivos.push(t => { p.gesto(t); mover(t, q, p.patas); }); };
  sumar({ talla: 3.1, sentado: true }, 0.02, -0.14, -Math.PI / 2 + 0.15, () => {});
  sumar({ talla: 2.3 }, -0.42, 0.24, 0, (t, q, patas) => { const a = t * 0.45; q.position.set(-0.43 + Math.cos(a) * 0.075, 0, 0.22 + Math.sin(a) * 0.09); q.rotation.y = -a - Math.PI / 2; patas.forEach((p, i) => { p.rotation.z = Math.sin(t * 5 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.4; }); });
  sumar({ talla: 1.6, sentado: true }, 0.44, 0.2, -Math.PI / 2 - 0.4, (t, q) => { const u = (t % 6) / 6, k = Math.min(1, u * 3), s = k * k * (3 - 2 * k); const v = u < 0.66 ? s : 1 - Math.min(1, (u - 0.66) * 3); q.position.set(0.38 + v * 0.12, 0.045 * Math.sin(v * Math.PI), 0.2); q.children[0].rotation.x = v * TAU; });
  const caen = lluvia(g, 14, [0x9ccc5a, 0x7fb544, 0xc8d870], rnd, { tam: 0.02, vel: 0.09 });
  g.userData.animar = t => { for (const f of vivos) f(t); caen(t); };
}

export const FUTUROS = {
  bosque: [
    { id: 'cerezos', nombre: 'Cerezos japoneses', nota: 'Pétalos que caen, torii rojo y farol de piedra.', color: 0x8fc27a, crear: cerezos },
    { id: 'halloween', nombre: 'Bosque de Halloween', nota: 'Árboles pelados, calabazas encendidas, lápidas y murciélagos.', color: 0x4a4258, crear: bosqueHalloween },
    { id: 'nevado', nombre: 'Bosque nevado', nota: 'Pinos con nieve, cabaña con humo y muñeco de nieve.', color: 0xe6eff5, crear: bosqueNevado },
    { id: 'otono', nombre: 'Bosque de otoño', nota: 'Hojas naranjas y rojas, hongos y zorros.', color: 0xb08a48, crear: bosqueOtono },
  ],
  barrial: [
    { id: 'alfareria', nombre: 'Taller de alfarero', nota: 'Torno girando, horno y vasijas pintadas.', color: 0xc07a4a, crear: alfareria },
    { id: 'canon', nombre: 'Cañón rojo', nota: 'Mesetas en capas, arco de roca y un águila.', color: 0xd08a52, crear: canon },
    { id: 'volcanico', nombre: 'Barro volcánico', nota: 'Pozas de lava que burbujean y columnas de basalto.', color: 0x4a3230, crear: barroVolcanico },
    { id: 'pantano', nombre: 'Pantano', nota: 'Barro, juncos, nenúfares y una rana.', color: 0x7a6a42, crear: pantano },
  ],
  campos: [
    { id: 'maiz', nombre: 'Maizal', nota: 'Hileras altas con choclos, silo, carro cargado y un cuervo.', color: 0x9a8a48, crear: maizal },
    { id: 'bambu', nombre: 'Bambuzal con pandas', nota: 'Cañas altas que se mecen, una panda comiendo, otro paseando y una cría que rueda.', color: 0x8fb858, crear: bambuzal },
    { id: 'girasoles', nombre: 'Girasoles', nota: 'Flores que siguen al sol, colmena y abejas.', color: 0x9ab04a, crear: girasoles },
    { id: 'calabazar', nombre: 'Calabazar de Halloween', nota: 'Espantapájaros, calabazas con cara y cuervos.', color: 0x8a6a3a, crear: calabazar },
    { id: 'arrozal', nombre: 'Arrozal en terrazas', nota: 'Terrazas con agua, brotes y campesinos.', color: 0x86b050, crear: arrozal },
  ],
  pradera: [
    { id: 'corral', nombre: 'Corral de gallinas', nota: 'Gallinero, nidos con huevos, gallinas y pollitos sueltos.', color: 0x86c25a, crear: praderaGallinas },
    { id: 'chanchos', nombre: 'Chanchos en el barro', nota: 'Chiquero, charco, chanchos y lechones.', color: 0x9ab85a, crear: chanchos },
    { id: 'unicornios', nombre: 'Pradera de unicornios', nota: 'Arcoíris, hongos de colores y destellos.', color: 0xa8e0a0, crear: unicornios },
    { id: 'zombis', nombre: 'Ovejas zombi', nota: 'Costillas al aire, ojos rojos, cripta y manos que asoman.', color: 0x5f6f52, crear: ovejasZombi },
    { id: 'llamas', nombre: 'Llamas andinas', nota: 'Mantas de colores, pirca de piedra e ichu.', color: 0xb8b060, crear: llamas },
  ],
  montana: [
    { id: 'cristales', nombre: 'Cristales mágicos', nota: 'Una geoda partida: racimos con la luz atrapada adentro, vetas que la reparten por el suelo y astillas que flotan.', color: 0x5f5a78, crear: cristales },
    { id: 'volcan', nombre: 'Volcán en erupción', nota: 'Coladas de lava, humo y rocas que saltan.', color: 0x574a48, crear: volcan },
    { id: 'mina', nombre: 'Mina de oro', nota: 'Vetas doradas y un vagón que entra y sale.', color: 0xa8926c, crear: minaOro },
    { id: 'glaciar', nombre: 'Glaciar con pingüinos', nota: 'Picos de hielo, lago congelado y nieve.', color: 0xdcebf4, crear: glaciar },
  ],
  desierto: DESIERTOS,
};

export function crearFuturo(v, rnd = Math.random, zonas = [], caidos = null) {
  const g = new THREE.Group();
  v.crear(g, rnd, zonas);
  const entera = FUTUROS.desierto.includes(v);
  if (!entera) despejar(g, zonas, caidos);
  aligerar(g);
  // Las fijas ocupan la casilla entera y ya saben esquivar lo construido: ni se corren ni se achican.
  if (entera && !v.fijo) correrEntero(g, zonas);
  // Lo muy chico no proyecta sombra: no se nota y alivia bastante el dibujo.
  g.traverse(o => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingSphere();
    if (o.geometry.boundingSphere.radius < 0.045) o.castShadow = false;
  });
  return agrupar(g);
}
