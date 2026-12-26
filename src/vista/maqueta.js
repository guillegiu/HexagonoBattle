// Un mapa entero en miniatura: la isla en el centro y su mar alrededor, cortado en un cuadrado y puesto en una bandeja.
// El mar vive en su propia escena, con su luz, y se dibuja encima de la principal recortado por los cuatro lados.
import * as THREE from 'three';
import { MARES, ponerMar } from './mares.js';
import { casilla } from './objetos3d.js';
import { crearConstruccion } from './construcciones.js';
import { crearCaminoNuevo } from './caminos.js';
import { ESCALA, PUNTA_GRANDE } from './despejar.js';
import { FICHA_Z } from './piezas.js';
import { lugares, malla, mate, oro } from './portadas.js';

const ALTO = 0.2, K = 2;
// Mitad del lado del cuadrado, en medidas del mapa. Algunos tienen lo suyo más lejos.
const LADO = 15, LADOS = { neon: 11.5, lava: 12.5 };
// Los dibujos hechos a mano no saben recortarse: se les agrega.
function recortable(m) {
  if (!m.isShaderMaterial || m.clipping) return;
  m.clipping = true;
  const fin = m.vertexShader.lastIndexOf('}');
  m.vertexShader = `#include <clipping_planes_pars_vertex>\n${m.vertexShader.slice(0, fin)}\n#if NUM_CLIPPING_PLANES > 0\n vClipPosition = - (inverse(projectionMatrix) * gl_Position).xyz;\n#endif\n}`;
  m.fragmentShader = `#include <clipping_planes_pars_fragment>\n${m.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/, '$&\n#include <clipping_planes_fragment>\n')}`;
  m.needsUpdate = true;
}

// La ficha de número de siempre: marfil, y en rojo el 6 y el 8.
export function ficha(n, x, z) {
  const l = document.createElement('canvas'), k = l.getContext('2d'); l.width = l.height = 128;
  k.fillStyle = '#f8eed6'; k.fillRect(0, 0, 128, 128); k.fillStyle = n === 6 || n === 8 ? '#b3261e' : '#2b1d10'; k.font = '700 78px Georgia, serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(n, 64, 70);
  const t = new THREE.CanvasTexture(l); t.colorSpace = THREE.SRGBColorSpace;
  const lado = mate(0xe2d3ae), m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 28), [lado, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), lado]);
  m.rotation.y = Math.PI / 2; const g = new THREE.Group(); g.add(m); m.castShadow = true; g.position.set(x, ALTO + 0.03, z); return g;
}

export async function maqueta(id) {
  const d = MARES.find(x => x.id === id), e = new THREE.Scene(), playa = new THREE.Color(), L = LADOS[id] || LADO, y = d.nivel || 0;
  const sol = new THREE.DirectionalLight(d.sol[0], d.sol[1]); sol.position.set(-7, 14, 6); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -0.001; sol.shadow.autoUpdate = false; sol.shadow.needsUpdate = true;
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
  const hemi = new THREE.HemisphereLight(...d.hemi); e.add(sol, hemi);
  // La isla: pocos hexágonos y grandes, con sus números, un par de pueblos y un camino, como en una partida.
  const isla = new THREE.Group(), vivos = []; isla.scale.setScalar(K); e.add(isla);
  const vivo = o => { if (o.userData.animar) vivos.push(o.userData.animar); o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); isla.add(o); return o; };
  const pies = [];
  lugares(1).forEach(([x, z], i) => {
    const c = vivo(casilla(['campos', 'bosque', 'montana', 'pradera', 'barrial', 'pradera', 'bosque'][i])); c.position.set(x, 0, z); pies.push(c.children[0].material);
    isla.add(ficha([6, 9, 4, 8, 10, 5, 3][i], x, z + FICHA_Z));
  });
  const punta = i => { const a = i * Math.PI / 3 + Math.PI / 6; return [Math.cos(a), Math.sin(a)]; };
  [[0, 2, 0xc8372d], [3, 1, 0x2f6fc4]].forEach(([i, nivel, color]) => {
    const [x, z] = punta(i), [x2, z2] = punta(i + 1), civ = i ? 'egipto' : 'roma', o = vivo(crearConstruccion(civ, nivel, color)), c = vivo(crearCaminoNuevo(civ, color, false));
    o.position.set(x, ALTO, z); o.scale.setScalar(ESCALA[nivel]); c.userData.recortar(nivel, nivel, PUNTA_GRANDE); c.position.set((x + x2) / 2, ALTO, (z + z2) / 2); c.rotation.y = -Math.atan2(z2 - z, x2 - x);
  });
  // Lo mínimo del mundo del juego que pide el mar. El cielo y la niebla quedan afuera: esto se mira de lejos.
  const aire = { background: new THREE.Color(), fog: { color: new THREE.Color() }, add: g => e.add(g), remove: g => e.remove(g) };
  const mundo = { estado: { puertos: [], casillas: lugares(2).map(([x, z]) => ({ x, z })) }, escena: aire, sol, hemi, playa: { color: playa }, espumas: [], mar: {}, puertos: [], muestra: true, jugando: () => false };
  const mar = ponerMar(mundo, id); mar.alcance(1e5, 1e6);
  for (const m of pies) m.color.copy(playa);
  for (let i = 0; i < 2; i++) mar.cuadro(2 + i * 0.05);
  e.traverse(m => { for (const x of [m.material].flat()) if (x) recortable(x); });
  // La bandeja.
  const g = new THREE.Group(), b = new THREE.Group(), mad = mate(0x5a3420), or = oro(), A = L * 2 + 1.5; b.position.y = y; g.add(b);
  malla(b, new THREE.BoxGeometry(A, 1.7, A), mad, 0, -1.35); malla(b, new THREE.BoxGeometry(A + 0.7, 0.5, A + 0.7), or, 0, -2.2);
  for (const s of [-1, 1]) { malla(b, new THREE.BoxGeometry(A, 1.15, 0.75), or, 0, -0.15, s * (L + 0.375)); malla(b, new THREE.BoxGeometry(0.75, 1.15, A), or, s * (L + 0.375), -0.15, 0); }
  const planos = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => new THREE.Plane(new THREE.Vector3(x, 0, z), L)), ojo = new THREE.PerspectiveCamera(), M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), uno = new THREE.Vector3(1, 1, 1);
  // Todo el conjunto cuelga un poco más arriba cuando el mar está muy abajo de la isla.
  const G = new THREE.Group(); G.add(g); g.position.y = -y / 2;
  return {
    g: G, r: L * 1.12, tilt: 0.72, vaiven: true, base: 0.55, grande: 1.18,
    vivos: [t => { mar.cuadro(t); for (const f of vivos) f(t, 0.016); }],
    // Después de dibujar la escena principal: la misma mirada, llevada a las medidas del mapa.
    dibujar(r, cam) {
      g.updateWorldMatrix(true, false); M.copy(g.matrixWorld).invert().multiply(cam.matrixWorld).decompose(p, q, s);
      const k = s.x; ojo.copy(cam, false); ojo.matrixAutoUpdate = ojo.matrixWorldAutoUpdate = false;
      ojo.near = cam.near * k; ojo.far = cam.far * k; ojo.updateProjectionMatrix(); ojo.matrixWorld.compose(p, q, uno); ojo.matrixWorldInverse.copy(ojo.matrixWorld).invert();
      const antes = [r.autoClear, r.clippingPlanes]; r.autoClear = false; r.clippingPlanes = planos; r.render(e, ojo); [r.autoClear, r.clippingPlanes] = antes;
    },
    soltar() { mar.quitar(); e.traverse(m => { if (m.geometry) m.geometry.dispose(); }); if (sol.shadow.map) sol.shadow.map.dispose(); },
  };
}
