// Los objetos de la tienda como piezas sueltas en 3D: lo que sale volando de un cofre.
// Cada uno viene centrado y de tamaño parecido. { g, vivos: [t =>], tilt: cuánto se inclina hacia quien mira, vaiven: se hamaca en vez de dar vueltas, quitar() }
import * as THREE from 'three';
import { CARITAS, TERRENOS } from '../juego/consts.js';
import { crearAdornos } from './piezas.js';
import { FUTUROS, crearFuturo } from './futuros.js';
import { BLOQUEOS, crearBloqueoNuevo } from './bloqueos.js';
import { crearDado, TEMAS_DADO } from './dadostema.js';
import { Estela } from './dadofiguras.js';
import { crearFicha, letraLista } from './fichas.js';
import { fotoDe } from './skins.js';
import { caritaDe } from '../caritas.js';
import { pieza } from './tesoros.js';
import { RETRATOS, crearRetrato } from './retratos.js';
import { CIVS } from '../juego/consts.js';
import { maquetaPuerto } from './puertos.js';

const ALTO = 0.2;
const mate = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...o });
const oro = () => mate(0xe9b545, { metalness: 0.35, roughness: 0.45 });

// Una casilla de la isla, con su borde de arena. v: variante de FUTUROS, o nada para la de siempre.
export function casilla(terreno, v = null, cosa = null) {
  const g = new THREE.Group();
  const pie = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.2, ALTO / 2, 6), mate(0xe6d6a4));
  pie.position.y = ALTO / 4;
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.965, 0.965, ALTO, 6), mate(v && v.color !== undefined ? v.color : TERRENOS[terreno].color));
  tapa.position.y = ALTO / 2;
  pie.receiveShadow = tapa.receiveShadow = pie.castShadow = true;
  const encima = cosa || (v ? crearFuturo(v) : crearAdornos(terreno, Math.random));
  encima.position.y = ALTO;
  g.add(pie, tapa, encima);
  g.userData.animar = encima.userData.animar;
  return g;
}

// Un dibujo puesto en la cara de una medalla dorada de n lados.
function medalla(textura, n, r = 1, hondo = 0.2) {
  const g = new THREE.Group(), borde = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.94, hondo, n), oro());
  borde.rotation.x = Math.PI / 2; borde.castShadow = true;
  const cara = new THREE.Mesh(new THREE.CircleGeometry(r * 0.88, n, Math.PI / 2), new THREE.MeshBasicMaterial({ map: textura, toneMapped: false }));
  cara.position.z = hondo / 2 + 0.006;
  g.add(borde, cara);
  return g;
}
const cargar = src => new Promise((si, no) => { const im = new Image(); im.onload = () => si(im); im.onerror = () => no(new Error('dibujo')); im.src = src; });
// Pasa una imagen a una textura cuadrada, recortada por el centro.
async function cuadrada(src, lado, fondo, zoom = 1) {
  const im = await cargar(src), l = document.createElement('canvas'), x = l.getContext('2d');
  l.width = l.height = lado; x.fillStyle = fondo; x.fillRect(0, 0, lado, lado);
  const k = lado / Math.min(im.width, im.height) * zoom, w = im.width * k, h = im.height * k;
  x.drawImage(im, (lado - w) / 2, (lado - h) / 2, w, h);
  const t = new THREE.CanvasTexture(l); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const deSvg = html => { const s = html.slice(html.indexOf('<svg'), html.indexOf('</svg>') + 6).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"'); return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`; };

const HACER = {
  // El dado rueda, cae en 1 y despierta su figura, igual que en una partida.
  async dado(v) {
    const g = new THREE.Group(), d = crearDado(v), vida = d.userData.vida, tema = TEMAS_DADO.find(x => x.id === v), eje = new THREE.Vector3(0.5, 0.2, -1).normalize(), q = new THREE.Quaternion(), RODAR = 1.15;
    const estela = tema && tema.fx ? new Estela(g) : null, cae = d.userData.cae, m = tema && tema.fx ? Math.min(1, tema.fx.n / 14) ** 2 : 1; if (estela) estela.preparar(tema.fx);
    d.userData.rueda = true; d.position.y = 0.5; g.add(d); g.position.y = -0.55;
    // En los especiales el emblema sube bastante: se achica para que entre entero.
    if (cae) { g.scale.setScalar(0.76); g.position.y = -0.82; }
    const G = new THREE.Group(); G.add(g); let golpes = 0, listo = false, antes = 0;
    // seg: segundos desde que salió del cofre. Devuelve true en el momento en que despierta.
    const nace = (seg, t, quieta) => {
      const dt = Math.min(0.05, Math.max(0, seg - antes)); antes = seg; if (quieta) seg = Math.max(seg, 4);
      const k = Math.min(1, seg / RODAR), resto = (1 - k) ** 2, quieto = seg - RODAR; let ya = false, des = 0;
      d.position.set(-2.4 * resto, 0.5 + 2.2 * resto * Math.abs(Math.cos(k * Math.PI * 3)), 0); d.quaternion.setFromAxisAngle(eje, 12 * resto); d.scale.setScalar(1);
      if (estela && k < 1) { if (Math.random() < 0.7 * m) estela.soltar(d.position, 1, 0.5); const n = Math.floor(k * 3 + 0.5); if (n > golpes) { golpes = n; estela.soltar(d.position, Math.ceil(6 * m), 1.4); } }
      if (k >= 1) {
        if (!listo && !quieta) { listo = ya = true; if (estela) { estela.anillo(d.position, true); estela.soltar(d.position, Math.ceil(28 * m), 2.4); } }
        des = vida ? Math.min(1, quieto / 0.45) : 0; d.position.y += des * (0.3 + Math.sin(quieto * 4) * 0.06); d.scale.setScalar(1 + 0.16 * Math.exp(-quieto * 5) * Math.cos(quieto * 16) + des * 0.22);
        d.quaternion.premultiply(q.setFromEuler(new THREE.Euler(0.2 * des, Math.sin(quieto * 1.6) * 0.16 * des, 0)));
      }
      if (cae) cae(t, Math.max(0, quieto), 1); else if (vida) vida(t, des, Math.max(0, quieto)); if (estela) estela.mover(dt);
      return ya;
    };
    return { g: G, r: 1.32, tilt: 0.92, fijo: true, nace, vivos: [t => nace(0, t, true)] };
  },
  async ficha(v) {
    await letraLista(v);
    const g = new THREE.Group();
    [[8, -0.24, 0.05], [5, 0.24, -0.05]].forEach(([n, x, z]) => { const f = crearFicha(v, n); f.rotation.x = Math.PI / 2; f.position.set(x, z, z); g.add(f); });
    return { g, r: 0.54, tilt: -0.08, vaiven: true, ajena: true };
  },
  // Un mapa entero, en miniatura.
  async mar(v) { return (await import('./maqueta.js')).maqueta(v); },
  async civ(v) { const o = await pieza('explorador', v), g = new THREE.Group(); g.add(o.g); const c = o.caja.getCenter(new THREE.Vector3()), s = o.caja.getSize(new THREE.Vector3()); o.g.position.set(0, -c.y, 0); return { g, r: Math.max(s.x, s.y) * 0.56, tilt: 0.12, vivos: o.vivos, ajena: true }; },
  async bandidos(v) {
    const d = BLOQUEOS.find(x => x.id === v), g = casilla('pradera', null, crearBloqueoNuevo(d)), alta = ['dragon', 'tornado'].includes(v), a = g.userData.animar;
    g.position.y = alta ? -0.75 : -0.35; const G = new THREE.Group(); G.add(g);
    return { g: G, r: alta ? 1.55 : 1.24, tilt: 0.42, vivos: a ? [a] : [] };
  },
};
// Una carita: la medalla con la cara de ese imperio.
for (const x of Object.keys(CARITAS)) HACER[x] = async v => { const g = new THREE.Group(); g.add(medalla(await cuadrada(deSvg(caritaDe(v, x)), 384, '#f6e7c0', 0.8), 36, 1, 0.16)); return { g, r: 1.12, tilt: 0, vaiven: true }; };
// Un retrato: la figura asomada en su marco hexagonal, con el fondo de su color.
HACER.retrato = v => {
  const d = RETRATOS.find(x => x.id === v), o = crearRetrato(v), g = new THREE.Group(), borde = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.94, 0.2, 6), oro()), cara = new THREE.Mesh(new THREE.CircleGeometry(0.88, 6, Math.PI / 2), mate(d.fondo));
  borde.rotation.x = Math.PI / 2; cara.position.z = 0.106; borde.castShadow = cara.receiveShadow = true;
  const justo = 0.74 * o.k, k = Math.min(justo, 1.5 / o.altura); o.g.scale.multiplyScalar(k); o.g.position.set(0, -(k < justo ? o.altura / 2 : o.foco) * k, 0.5); g.add(borde, cara, o.g);
  return { g, r: 1.05, tilt: 0.1, vaiven: true, vivos: o.vivos };
};
HACER.puerto = v => { const m = maquetaPuerto(v, CIVS[v].color), g = new THREE.Group(); m.position.y = -0.12; g.add(m); return { g, r: 0.92, tilt: 0.5, vivos: [m.userData.animar] }; };
// Un montón de polvo de hextorium: crece con la cantidad. Es en lo que se convierte un repetido.
HACER.polvo = v => {
  const n = Number(v) || 60, k = n < 100 ? 0.74 : n < 300 ? 0.84 : n < 1000 ? 0.94 : 1.06, g = new THREE.Group(), m = grupoDe(g), claro = mate(0xffd766, { metalness: 0.35, roughness: 0.4, emissive: 0x7a4a00, emissiveIntensity: 0.35 }), hondo = mate(0xd9962a, { metalness: 0.3, roughness: 0.55 });
  let s = 7; const az = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // La loma: un cono con la superficie movida, más un par de lomas chicas al costado.
  for (const [x, z, r, h, mat] of [[0, 0, 0.92, 0.86, claro], [0.52, 0.28, 0.48, 0.38, hondo], [-0.5, 0.34, 0.42, 0.32, hondo]]) {
    const q = new THREE.ConeGeometry(r, h, 11, 4), p = q.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + Math.sin(a * 3 + y * 5) * 0.08 + Math.sin(a * 5 + 1) * 0.05, panza = 1 + Math.sin(y * Math.PI) * 0.16; p.setX(i, p.getX(i) * f * panza); p.setZ(i, p.getZ(i) * f * panza); if (y > 0.95) p.setY(i, (y - 0.56) * h); }
    q.computeVertexNormals(); const o = new THREE.Mesh(q, mat); o.position.set(x, h / 2, z); m.add(o);
  }
  const O = new THREE.Object3D(), granos = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.07, 0), claro, 60);
  for (let i = 0; i < 60; i++) { const a = az() * 6.283, d = 0.25 + az() * 0.95; O.position.set(Math.cos(a) * d, Math.max(0.03, (0.95 - d) * 0.9), Math.sin(a) * d); O.rotation.set(az() * 6, az() * 6, 0); O.scale.setScalar(0.5 + az() * 0.9); O.updateMatrix(); granos.setMatrixAt(i, O.matrix); }
  // Hexágonos chiquitos que suben desde el montón.
  const vuelan = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 6), mate(0xfff0b0, { emissive: 0xffc84a, emissiveIntensity: 0.9 }), 16), b = Array.from({ length: 16 }, () => [az() * 6.283, 0.15 + az() * 0.6, az()]);
  vuelan.frustumCulled = false; m.add(granos, vuelan); m.scale.setScalar(k); m.position.y = -0.62;
  return { g, r: 1.12, tilt: 0.3, vivos: [t => { b.forEach(([a, d, f], i) => { const u = (t * 0.35 + f) % 1; O.position.set(Math.cos(a + u * 1.5) * d, 0.3 + u * 1.35, Math.sin(a + u * 1.5) * d); O.rotation.set(t * 2 + i, t + i, 0); O.scale.setScalar(Math.sin(u * Math.PI) * 1.1 + 0.001); O.updateMatrix(); vuelan.setMatrixAt(i, O.matrix); }); vuelan.instanceMatrix.needsUpdate = true; }] };
};
const grupoDe = p => { const g = new THREE.Group(); p.add(g); return g; };
// El cofre cerrado, con el color de su dueño: "cofre:imperio|color". Es una copia: el que se abre es otro.
HACER.cofre = async v => {
  const [civ, color] = v.split('|'), o = await pieza('cofre', civ, color), g = new THREE.Group(), q = o.g.clone(true), m = o.caja.getCenter(new THREE.Vector3()), s = o.caja.getSize(new THREE.Vector3());
  q.position.sub(m); g.add(q); return { g, r: Math.max(s.x, s.y) * 0.6, tilt: 0.3, ajena: true };
};
export async function objeto3d(id) {
  const [grupo, v] = id.split(':');
  let o;
  if (HACER[grupo]) o = await HACER[grupo](v);
  else { const c = casilla(grupo, FUTUROS[grupo].find(x => x.id === v)), a = c.userData.animar, g = new THREE.Group(); c.position.y = -0.3; g.add(c); let antes = 0; o = { g, r: 1.2, tilt: 0.62, vivos: a ? [t => { a(t, Math.min(0.05, Math.max(0, t - antes))); antes = t; }] : [] }; }
  const g = new THREE.Group(); g.add(o.g); o.g.scale.multiplyScalar(1 / o.r);
  o.g.position.multiplyScalar(1 / o.r);
  for (const f of o.vivos || []) f(o.dibujar ? 2 : 0);
  return { vivos: [], ...o, g, quitar() {
    g.removeFromParent(); if (o.soltar) o.soltar();
    if (o.ajena) { o.g.clear(); return; } // piezas compartidas con el resto del juego
    g.traverse(m => { if (m.geometry) m.geometry.dispose(); for (const x of [m.material].flat()) if (x) { if (x.map) x.map.dispose(); if (x.emissiveMap) x.emissiveMap.dispose(); x.dispose(); } });
  } };
}
