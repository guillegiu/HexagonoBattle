// La vidriera de los cofres: un piso de hexágonos que se levanta para mostrar 1, 5 o 12, y por detrás un arco con cosas que pueden salir.
// Los doce cofres son copias de uno solo (seis piezas en total), así verlos todos cuesta casi lo mismo que ver uno.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pieza } from './tesoros.js';
import { objeto3d } from './objetos3d.js';
import { cielo, luces, motas, mate, oro } from './portadas.js';

const PASO = Math.sqrt(3), BASE = -0.06, TAU = Math.PI * 2;
// Dónde va cada cofre: [x, fila]. Los primeros no se mueven nunca: al pedir más, los nuevos caen alrededor.
const LUGAR = [[0, 0], [-1, 0], [1, 0], [-0.5, 1], [0.5, 1], [-1.5, 1], [1.5, 1], [0, 2], [-1, 2], [1, 2], [-0.5, 3], [0.5, 3]];
const VISTAS = [
  { hasta: 1, mira: [0, 1.32, -0.2], radio: 1.98, arco: [1.78, 1.72, 0.75, -1.2], talla: 0.42 },
  { hasta: 5, mira: [0, 1.95, -0.6], radio: 2.95, arco: [2.7, 2.1, 1.55, -2.4], talla: 0.55 },
  { hasta: 12, mira: [0, 2.75, -2], radio: 4.15, arco: [3.75, 2.35, 3.1, -5.4], talla: 0.74 },
];
const alto = fila => 0.34 + fila * 0.86;
const azar = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

// Junta las mallas quietas de un grupo en tres: lo opaco, lo metálico y lo que brilla. El color va en los vértices.
function juntar(raiz, desde) {
  const tipos = { opaco: [], metal: [], luz: [] };
  (function ver(o, m) {
    if (!o.visible) return;
    if (o.isMesh && !o.isInstancedMesh) {
      const mt = o.material, q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
      q.applyMatrix4(m); q.clearGroups();
      const n = q.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) mt.color.toArray(c, i * 3);
      q.setAttribute('color', new THREE.BufferAttribute(c, 3));
      tipos[mt.emissive && mt.emissive.getHex() ? 'luz' : mt.metalness > 0.1 ? 'metal' : 'opaco'].push(q);
    }
    for (const h of o.children) { h.updateMatrix(); ver(h, m.clone().multiply(h.matrix)); }
  })(raiz, desde);
  return Object.entries(tipos).filter(([, l]) => l.length).map(([k, l]) => { const q = mergeGeometries(l); for (const x of l) x.dispose(); return [k, q]; });
}

// b: la escena vacía. ids: lo que gira por detrás. Devuelve { enc, cuantos(n, ya), quitar }.
export async function crearCofrera(b, reino, ids) {
  const e = b.escena, [c, ...cosas] = await Promise.all([pieza('cofre', ...reino.split('|')), ...ids.map(x => objeto3d(x))]);
  cielo(e, 0x0d1430, 0x3a2a4c, 0.55); e.fog = new THREE.Fog(0x241d3c, 11, 30);
  luces(e, { sol: 0xfff3e0, fuerza: 2.7, de: [-4.5, 9, 7], hemi: [0xb9c8ff, 0x4a3a52, 1.35], lado: 6.2 });
  const contra = new THREE.DirectionalLight(0xffb45a, 2.4); contra.position.set(4, 5, -7); e.add(contra);

  // Resplandor y rayos detrás de todo.
  const dibujo = fn => { const l = document.createElement('canvas'); l.width = l.height = 512; fn(l.getContext('2d')); return new THREE.CanvasTexture(l); };
  const fondo = (map, color, orden) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); s.renderOrder = orden; e.add(s); return s; };
  const halo = fondo(dibujo(x => { const g = x.createRadialGradient(256, 256, 0, 256, 256, 256); for (const [p, a] of [[0, 0.9], [0.3, 0.4], [0.65, 0.1], [1, 0]]) g.addColorStop(p, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 512, 512); }), 0x9a5a24, -3);
  const rayos = fondo(dibujo(x => {
    const r = azar(11); x.translate(256, 256);
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + r() * 0.2, w = 0.04 + r() * 0.09, g = x.createRadialGradient(0, 0, 30, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - w) * 256, Math.sin(a - w) * 256); x.lineTo(Math.cos(a + w) * 256, Math.sin(a + w) * 256); x.fill(); }
  }), 0x4a3018, -2);
  b.v.push(t => { rayos.material.rotation = t * 0.03; });

  // El piso: columnas de seis lados. Las que llevan un cofre suben y tienen el borde dorado.
  const r = azar(29), O = new THREE.Object3D(), piso = [], tono = new THREE.Color();
  for (let f = -3; f <= 7; f++) for (let i = -6; i <= 6; i++) { const x = i + (f & 1 ? 0.5 : 0); if (Math.abs(x) <= 6) piso.push({ x, f, bajo: r() * 0.16 - 0.1, h: 0, quiero: 0, lugar: LUGAR.findIndex(l => l[0] === x && l[1] === f) }); }
  const losas = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.975, 0.975, 8, 6).translate(0, -4, 0), mate(0xffffff), piso.length);
  piso.forEach((p, i) => losas.setColorAt(i, tono.set(0x4b4a72).multiplyScalar(0.72 + r() * 0.4)));
  const bordes = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.09, 6), oro(), LUGAR.length), tapete = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.9, 0.9, 0.05, 6), mate(0x7a2436), LUGAR.length);
  losas.castShadow = losas.receiveShadow = bordes.castShadow = bordes.receiveShadow = tapete.receiveShadow = true;
  for (const m of [losas, bordes, tapete]) { m.frustumCulled = false; e.add(m); }

  // Los cofres.
  const [cuerpo, tapa, cerradura] = c.g.children, giro0 = tapa.rotation.x; tapa.rotation.x = 0;
  const bisagra = tapa.position.clone(), mat = { opaco: mate(0xffffff, { vertexColors: true }), metal: mate(0xffffff, { vertexColors: true, metalness: 0.35, roughness: 0.42 }), luz: mate(0xffffff, { vertexColors: true, emissive: 0xffb52e, emissiveIntensity: 0.35, roughness: 0.35 }) };
  const de = (o, m) => { o.updateMatrix(); return juntar(o, m || o.matrix.clone()); };
  const copias = (l, van) => l.map(([k, q]) => { const m = new THREE.InstancedMesh(q, mat[k], LUGAR.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; e.add(m); van.push(m); return m; });
  const abajo = [], arriba = []; copias(de(cuerpo), abajo); copias(de(cerradura), abajo); copias(de(tapa, new THREE.Matrix4()), arriba);
  tapa.rotation.x = giro0;
  const brasa = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 0.1, 0.74).translate(0, 0.6, 0), new THREE.MeshBasicMaterial({ color: 0xffd36a }), LUGAR.length); brasa.frustumCulled = false; e.add(brasa); abajo.push(brasa);
  const luz = new THREE.PointLight(0xffc860, 0, 5, 1.5); e.add(luz);
  const C = LUGAR.map(([x, f], i) => ({ x: x * PASO, z: -f * 1.5, i, esta: false, t: 9, espera: 0, abre: 0, giro: (r() - 0.5) * 0.24 })), M = new THREE.Matrix4(), T = new THREE.Matrix4();

  // Monedas: las que quedaron tiradas en el piso y las que saltan cuando cae un cofre.
  const chapa = new THREE.CylinderGeometry(0.1, 0.1, 0.035, 6), dorado = mate(0xffcf55, { metalness: 0.45, roughness: 0.35, emissive: 0x7a4a08, emissiveIntensity: 0.5 });
  const tiradas = new THREE.InstancedMesh(chapa, dorado, 70), saltan = new THREE.InstancedMesh(chapa, dorado, 60), S = Array.from({ length: 60 }, () => ({ t: 9 })); let turno = 0;
  for (let i = 0; i < 70; i++) { const a = r() * TAU, d = 1.05 + r() * 1.5; O.position.set(Math.cos(a) * d * 1.25, 0.1 + r() * 0.03, 0.5 + Math.abs(Math.sin(a)) * d); O.rotation.set((r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5); O.scale.setScalar(1); O.updateMatrix(); tiradas.setMatrixAt(i, O.matrix); }
  tiradas.castShadow = tiradas.receiveShadow = true; for (const m of [tiradas, saltan]) { m.frustumCulled = false; e.add(m); }
  function salpicar(q, y) { for (let k = 0; k < 9; k++) { const a = r() * TAU, v = 1.1 + r() * 1.3; Object.assign(S[turno++ % 60], { t: 0, x: q.x, y, z: q.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2.2 + r() * 1.6 }); } }
  const polvo = new THREE.Group(); e.add(polvo); motas(polvo, b.v, 60, 4.5, 6, 0xffd58a, 0.06);

  // El arco: cada cosa sale por un costado, pasa por arriba y se guarda por el otro. Nunca tapa los cofres.
  const V = cosas.map((o, i) => { const p = new THREE.Group(), q = new THREE.Group(); q.add(o.g); q.rotation.x = o.tilt * 0.6; p.add(q); e.add(p); p.traverse(m => { if (m.isMesh) m.castShadow = false; }); return { p, q, o, u: i / cosas.length }; });

  let n = 0, meta = VISTAS[0], cada = 1.6, quien = null, va = 0; const ahora = { arco: [...meta.arco], talla: meta.talla };
  const enc = { mira: [...meta.mira], radio: meta.radio, alto: 0.24, giro: 0, vaiven: 0.13 };
  function cuantos(k, ya) {
    k = Math.max(1, Math.min(LUGAR.length, k || 1)); if (k === n) return;
    let nuevos = 0; n = k; meta = VISTAS.find(v => k <= v.hasta); quien = null; cada = 2.2;
    for (const q of C) { const si = q.i < k; if (si !== q.esta) { q.esta = si; q.t = ya ? 9 : 0; q.espera = si ? 0.12 + nuevos++ * 0.085 : (C.length - q.i) * 0.02; q.cayo = !!ya; } q.abre = 0; }
    for (const p of piso) p.quiero = p.lugar >= 0 && p.lugar < k ? alto(p.f) : p.bajo;
    if (ya) { for (const p of piso) p.h = p.quiero; enc.mira = [...meta.mira]; enc.radio = meta.radio; ahora.arco = [...meta.arco]; ahora.talla = meta.talla; }
  }
  b.v.push((t, dt) => {
    const k = 1 - Math.exp(-dt * 4.5), k2 = 1 - Math.exp(-dt * 8), hacia = (a, z) => a + (z - a) * k;
    enc.mira = enc.mira.map((x, i) => hacia(x, meta.mira[i])); enc.radio = hacia(enc.radio, meta.radio); ahora.arco = ahora.arco.map((x, i) => hacia(x, meta.arco[i])); ahora.talla = hacia(ahora.talla, meta.talla);
    e.fog.near = enc.radio * 5.2; e.fog.far = enc.radio * 11; halo.position.set(0, enc.mira[1] + 0.3, -11); halo.scale.setScalar(enc.radio * 4.4); rayos.position.copy(halo.position); rayos.scale.setScalar(enc.radio * 6);
    const h = [];
    piso.forEach((p, i) => {
      p.h += (p.quiero - p.h) * k2; O.position.set(p.x * PASO, p.h, -p.f * 1.5); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); losas.setMatrixAt(i, O.matrix);
      if (p.lugar < 0) return;
      h[p.lugar] = p.h; const s = p.lugar < n ? 1 : 0.0001; O.scale.set(s, 1, s); O.position.y = p.h - 0.02; O.updateMatrix(); bordes.setMatrixAt(p.lugar, O.matrix); O.position.y = p.h + 0.03; O.updateMatrix(); tapete.setMatrixAt(p.lugar, O.matrix);
    });
    for (const m of [losas, bordes, tapete]) m.instanceMatrix.needsUpdate = true;
    // Cada tanto uno se sacude y se entreabre.
    cada -= dt;
    if (cada <= 0 && !quien) { const l = C.filter(q => q.esta && q.t > 1.4); quien = l[Math.floor(Math.random() * l.length)] || null; va = 0; if (!quien) cada = 0.5; }
    let sacude = 0; if (quien) { va += dt; sacude = va < 0.55 ? Math.sin(va * 48) * 0.05 * (1 - va / 0.55) : 0; quien.abre = Math.max(0, Math.min(1, (va - 0.45) * 5, (2.3 - va) * 4)); if (va > 2.3) { quien.abre = 0; quien = null; cada = n > 5 ? 0.5 : n > 1 ? 0.9 : 2.2; } }
    luz.intensity = quien ? quien.abre * 9 : 0; if (quien) luz.position.set(quien.x, h[quien.i] + 1.15, quien.z + 0.75);
    for (const q of C) {
      if (q.espera > 0) q.espera -= dt; else q.t += dt;
      let y = 0, s = q.esta ? 1 : 0, a = 1;
      if (q.esta) {
        if (q.espera > 0) s = 0;
        else if (q.t < 0.42) y = 5.5 * (1 - (q.t / 0.42) ** 2);
        else { if (!q.cayo) { q.cayo = true; salpicar(q, h[q.i] + 0.15); } const w = q.t - 0.42; if (w < 0.7) { y = Math.abs(Math.sin(w * 9)) * 0.3 * Math.exp(-w * 6); a = 1 - Math.cos(w * 18) * 0.13 * Math.exp(-w * 8); } }
      } else s = q.espera > 0 ? 1 : Math.max(0, 1 - q.t / 0.22);
      O.position.set(q.x, h[q.i] + 0.12 + BASE + y, q.z); O.rotation.set(0, q.giro, q === quien ? sacude : 0); O.scale.set(s * (2 - a) + 1e-4, s * a + 1e-4, s * (2 - a) + 1e-4); O.updateMatrix(); M.copy(O.matrix);
      for (const m of abajo) m.setMatrixAt(q.i, M);
      T.makeRotationX(-q.abre * 0.72).setPosition(bisagra); T.premultiply(M); for (const m of arriba) m.setMatrixAt(q.i, T);
    }
    for (const m of [...abajo, ...arriba]) m.instanceMatrix.needsUpdate = true;
    S.forEach((p, i) => { p.t += dt; const v = p.t < 0.9; if (v) { O.position.set(p.x + p.vx * p.t, p.y + p.vy * p.t - 4.6 * p.t * p.t, p.z + p.vz * p.t); O.rotation.set(p.t * 9 + i, i, p.t * 7); } O.scale.setScalar(v ? 1 - Math.max(0, p.t - 0.6) / 0.3 : 0.0001); O.updateMatrix(); saltan.setMatrixAt(i, O.matrix); }); saltan.instanceMatrix.needsUpdate = true;
    V.forEach(({ p, q, o, u }, i) => { const w = (u + t * 0.022) % 1, g = Math.PI * (1.04 - w * 1.08), [rx, ry, y, z] = ahora.arco; p.position.set(Math.cos(g) * rx, y + Math.sin(g) * ry + Math.sin(t * 1.1 + i) * 0.05, z); p.scale.setScalar(ahora.talla * Math.min(1, w * 9, (1 - w) * 9) + 1e-4); q.rotation.y = o.vaiven ? Math.sin(t * 0.8 + i) * 0.4 : t * 0.6 + i; for (const f of o.vivos) f(t); });
  });
  return { enc, cuantos, quitar() { for (const o of cosas) o.quitar(); } };
}
