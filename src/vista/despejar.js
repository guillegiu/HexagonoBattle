// Pueblos y ciudades grandes que tienen prioridad sobre lo que los rodea. En Assets (Tamaños) se compara con cómo era antes.
//  - despejar: saca, corre o achica los adornos de una casilla que pisan una ciudad.
//  - baseCostera: el malecón de piedra que baja hasta el mar cuando la ciudad se asoma al agua.
//  - puertaCiudad: la entrada donde el camino llega a la muralla.

import * as THREE from 'three';
import { M, poner, caja, cil } from './modelos.js';
import { FICHA_Z } from './piezas.js';

// Escala por nivel (1 pueblo, 2 ciudad). La ciudad es un 30 % más grande que hoy; el pueblo, un 35 %.
export const ESCALA = { 1: 1.55, 2: 1.495 };
// Radio de la base de cada pieza con esa escala.
export const radioDe = nivel => (nivel === 2 ? 0.368 : 0.268) * ESCALA[nivel];
// Hasta dónde llega la calzada desde el centro del camino: nada, pueblo o ciudad (mete apenas la punta bajo el borde).
export const PUNTA_GRANDE = [0.3, 0.515 - radioDe(1), 0.515 - radioDe(2)];

// Azar repetible, para que el antes y el después muestren los mismos árboles.
export function azarFijo(n) {
  let a = (n * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const caja3 = new THREE.Box3();
function medir(o) {
  caja3.setFromObject(o);
  if (caja3.isEmpty()) return null;
  const { min, max } = caja3;
  return { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2, r: Math.max(max.x - min.x, max.z - min.z) / 2, alto: max.y, bajo: min.y };
}

// El lugar libre más amplio de una casilla: { x, z, r }.
export function claro(zonas) {
  let mejor = { x: 0, z: 0, r: 0 };
  for (let x = -0.5; x <= 0.5; x += 0.05) for (let z = -0.5; z <= 0.5; z += 0.05) {
    const r = Math.min(0.9 - Math.hypot(x, z), ...zonas.map(w => Math.hypot(x - w.x, z - w.z) - w.r));
    if (r > mejor.r + 0.001) mejor = { x, z, r };
  }
  return mejor;
}

// Escenas de una sola pieza (los desiertos: un remolino, un oasis): se achican y se corren enteras al lugar libre.
export function correrEntero(g, zonas) {
  if (!zonas.length) return;
  const c = claro(zonas), s = Math.max(0.5, Math.min(1, c.r / 0.78)), todo = new THREE.Group();
  for (const o of [...g.children]) todo.add(o);
  todo.position.set(c.x, 0, c.z);
  todo.scale.setScalar(s);
  g.add(todo);
}

const zonasTocan = (q, zonas) => zonas.some(w => Math.hypot(q.x - w.x, q.z - w.z) < w.r + q.r * 0.9);

// zonas: [{ x, z, r }] en coordenadas de la casilla. Va antes de fundir las piezas, con cada adorno todavía suelto.
// caidos: { antes, lista } junta lo que se saca ahora y con las zonas de antes todavía estaba, para hundirlo a la vista.
export function despejar(g, zonas, caidos = null) {
  if (!zonas.length) return;
  const animar = g.userData.animar;
  if (animar) animar(0, 0.05);
  g.updateMatrixWorld(true);
  const pose = o => [...o.position.toArray(), ...o.quaternion.toArray()];
  // Lo que está plano contra el piso queda: la ciudad lo tapa.
  // Lo marcado con userData.guiado se ubica solo, siguiendo a otra pieza.
  const todos = g.children.filter(o => !o.userData.copias && !o.userData.guiado).map(o => ({ o, m: medir(o), antes: pose(o) })).filter(i => i.m && i.m.alto > 0.045);
  const items = todos.filter(i => i.m.bajo < 0.45), altos = todos.filter(i => i.m.bajo >= 0.45);
  if (animar) for (const t of [0.9, 2.3]) animar(t, 0.05);
  for (const i of todos) {
    const d = pose(i.o).map((n, q) => Math.abs(n - i.antes[q]) > 1e-5);
    i.mueve = d.some(Boolean);
    i.camina = d[0] || d[2];
  }
  // Las piezas con el mismo centro son una sola cosa (un cerro y su nieve): se tocan juntas.
  // Lo marcado con userData.entero (el dragón) se acomoda como una sola pieza, sin perder partes.
  const grupos = [];
  const enteros = items.filter(i => i.o.userData.entero);
  if (enteros.length) {
    const x0 = Math.min(...enteros.map(i => i.m.x - i.m.r)), x1 = Math.max(...enteros.map(i => i.m.x + i.m.r)), z0 = Math.min(...enteros.map(i => i.m.z - i.m.r)), z1 = Math.max(...enteros.map(i => i.m.z + i.m.r));
    grupos.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.max(x1 - x0, z1 - z0) / 2, items: enteros, entero: true });
  }
  for (const i of items.sort((a, b) => b.m.r - a.m.r)) {
    if (i.o.userData.entero) continue;
    const q = grupos.find(h => !h.entero && Math.hypot(h.x - i.m.x, h.z - i.m.z) < 0.04);
    if (q) q.items.push(i); else grupos.push({ x: i.m.x, z: i.m.z, r: i.m.r, items: [i] });
  }
  // Lo alto no estorba, pero lo que está apoyado en otra pieza (la nieve de una cumbre) va con ella.
  for (const i of altos) {
    if (i.mueve) continue;
    const lejos = h => Math.hypot(h.x - i.m.x, h.z - i.m.z);
    const q = grupos.filter(h => lejos(h) < h.r * 0.5 && Math.max(...h.items.map(k => k.m.alto)) >= i.m.bajo - 0.02).sort((a, b) => lejos(a) - lejos(b))[0];
    if (q) q.items.push(i);
  }
  // Al buscar otro lugar tampoco se tapa el número. Si la ficha se corrió, ya viene entre las zonas (ver zonasDe en mundo.js).
  const conFicha = zonas.some(w => w.x === 0 && w.r === 0.27) ? zonas : [...zonas, { x: 0, z: FICHA_Z, r: 0.27 }];
  const llevar = [];
  for (const q of grupos) {
    const choca = (x, z, r, cuales = zonas) => cuales.some(w => Math.hypot(x - w.x, z - w.z) < w.r + r);
    if (!choca(q.x, q.z, q.r * 0.9)) continue;
    // Los personajes que dan vueltas no se tocan: más abajo se los hace rodear la ciudad.
    if (!q.entero && q.items[0].camina && q.r < 0.3 && q.items[0].o.userData.parte) continue;
    let x = q.x, z = q.z, s = 1;
    // Lo chico y lo que camina o se hamaca se saca; lo grande se corre un poco y, si no alcanza, se achica.
    const parte = q.items[0].o.userData.parte, personaje = parte && parte !== 'cerco';
    if (q.entero || q.r >= 0.3 && !personaje) {
      const c = claro(conFicha);
      s = 1;
      for (const w of zonas) s = Math.min(s, (Math.hypot(x - w.x, z - w.z) - w.r) / q.r);
      // Si ahí mismo quedaría muy chico, va al claro más grande que haya.
      if (s < 0.75 && c.r / q.r > s) { x = c.x; z = c.z; s = Math.min(1, c.r / q.r); }
      s = Math.max(s, q.entero ? 0.62 : 0.5);
      // El número manda: antes que taparlo, la pieza se achica más todavía.
      if (!q.entero) for (const w of conFicha) if (w.x === 0 && w.r === 0.27) s = Math.max(0.3, Math.min(s, (Math.hypot(x, z - w.z) - 0.25) / q.r));
    } else if (personaje || q.r >= 0.1 && !q.items[0].mueve) {
      for (let v = 0; v < 6; v++) for (const w of zonas) {
        const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz) || 0.01, falta = w.r + q.r - d;
        if (falta > 0) { const p = Math.min(falta, 0.06); x += dx / d * p; z += dz / d * p; }
      }
      const lejos = Math.hypot(x - q.x, z - q.z);
      if (lejos > 0.2) { x = q.x + (x - q.x) * 0.2 / lejos; z = q.z + (z - q.z) * 0.2 / lejos; }
      const fuera = Math.hypot(x, z);
      if (personaje && fuera > 0.72) { x *= 0.72 / fuera; z *= 0.72 / fuera; }
      for (const w of zonas) s = Math.min(s, (Math.hypot(x - w.x, z - w.z) - w.r) / q.r);
      if (personaje && !zonas.some(w => Math.hypot(x - w.x, z - w.z) < w.r)) s = Math.max(s, 0.75);
    } else s = 0;
    if (s < (q.r >= 0.3 && !personaje ? 0.3 : 0.45)) {
      const estaba = caidos && !choca(q.x, q.z, q.r * 0.9, caidos.antes);
      for (const { o } of q.items) { g.remove(o); if (estaba) caidos.lista.push(o); }
      continue;
    }
    q.fin = { x, z, r: q.r * s, alto: Math.max(...q.items.map(i => i.m.alto)) * s, corrido: x !== q.x || z !== q.z };
    const T = p => p.set(x + (p.x - q.x) * s, p.y * s, z + (p.z - q.z) * s);
    for (const { o, mueve } of q.items) {
      o.scale.multiplyScalar(s);
      T(o.position);
      if (mueve) llevar.push({ o, T, ultima: o.position.clone() });
    }
  }
  // Si un cerro se corrió encima de otro más bajo, el de abajo se saca: asomaría apenas la punta, como un parche.
  for (const { fin: c } of grupos) {
    if (!c || !c.corrido || c.alto < 0.3) continue;
    for (const h of grupos) {
      const p = h.fin || h;
      if (p === c || h.entero || h.items.some(i => i.mueve || i.o.parent !== g) || Math.max(...h.items.map(i => i.m.alto)) >= c.alto) continue;
      if (Math.hypot(p.x - c.x, p.z - c.z) > c.r * 0.62) continue;
      const estaba = caidos && !zonasTocan(h, caidos.antes);
      for (const { o } of h.items) { g.remove(o); if (estaba) caidos.lista.push(o); }
    }
  }
  if (!animar) return;
  // Lo que se mueve solo: acompaña a la pieza que se corrió, y nadie entra caminando a la ciudad.
  const andan = items.filter(i => i.mueve && i.o.parent === g && !llevar.some(l => l.o === i.o)).map(i => i.o);
  g.userData.animar = (t, dt) => {
    animar(t, dt);
    for (const l of llevar) {
      // Solo se acomoda lo que la animación volvió a escribir: hay piezas que nada más suben y bajan.
      const p = l.o.position, u = l.ultima, x = p.x === u.x, y = p.y === u.y, z = p.z === u.z;
      if (x && y && z) continue;
      l.T(p);
      if (x) p.x = u.x;
      if (y) p.y = u.y;
      if (z) p.z = u.z;
      u.copy(p);
    }
    for (const o of andan) {
      if (o.position.y > 0.2) continue;
      for (const w of zonas) {
        const dx = o.position.x - w.x, dz = o.position.z - w.z, d = Math.hypot(dx, dz), m = w.r + 0.07;
        if (d < m && d > 0.001) { o.position.x = w.x + dx / d * m; o.position.z = w.z + dz / d * m; }
      }
    }
  };
}

// Malecón bajo una ciudad en la costa. enTierra(x, z) dice si ese punto, relativo a la ciudad, cae sobre la isla.
export function baseCostera(r, alto, enTierra, rnd, arena = M(0xe6d6a4)) {
  const g = new THREE.Group(), piedra = M(0xa39a8a), oscura = M(0x7f776b), clara = M(0xbdb3a0);
  cil(g, r * 0.985, r * 1.06, alto, 36, piedra);
  cil(g, r + 0.11, r + 0.2, 0.075, 28, arena);
  const n = Math.round(r * 40);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    if (enTierra(c * (r + 0.06), s * (r + 0.06))) continue;
    const p = caja(g, 0.05, alto * 0.96, 0.055, i % 2 ? clara : oscura, c * r * 1.01, 0, s * r * 1.01);
    p.rotation.y = -a;
    if (i % 2) {
      const t = 0.03 + rnd() * 0.035, d = r + 0.09 + rnd() * 0.12;
      const o = poner(g, new THREE.DodecahedronGeometry(t, 0), rnd() < 0.5 ? oscura : piedra, c * d, 0.05 + t * 0.4, s * d);
      o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    }
  }
  const espuma = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.33, r + 0.33, 0.012, 36), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false }));
  espuma.position.y = 0.011;
  g.add(espuma);
  g.userData.animar = t => { const s = 1 + Math.sin(t * 0.9) * 0.035; espuma.scale.set(s, 1, s); espuma.material.opacity = 0.27 + Math.sin(t * 0.9 + 1.2) * 0.12; };
  return g;
}

// Dos pilares y un dintel del color del jugador. El eje x mira hacia afuera de la ciudad.
export function puertaCiudad(color) {
  const g = new THREE.Group(), piedra = M(0xd8cdb4), col = M(color, { roughness: 0.6 });
  for (const z of [-0.105, 0.105]) {
    caja(g, 0.06, 0.17, 0.05, piedra, 0, 0, z);
    caja(g, 0.075, 0.025, 0.065, col, 0, 0.17, z);
  }
  caja(g, 0.045, 0.035, 0.2, piedra, 0, 0.15, 0);
  caja(g, 0.052, 0.014, 0.17, col, 0, 0.185, 0);
  return g;
}
