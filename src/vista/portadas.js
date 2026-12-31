// La escena de la portada: representa al juego, no a un imperio. Hay varias para elegir (Assets, "Portada del juego").
// Lleva su propio dibujante, que descansa cuando la portada no está o la tapa una ventana.
import * as THREE from 'three';
import { anotar, apagar } from './dibujantes.js';
import { casilla } from './objetos3d.js';
import { crearDado } from './dadostema.js';
import { calidad } from './calidad.js';

export const mate = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...o });
export const oro = () => mate(0xe0a93c, { metalness: 0.5, roughness: 0.4 });
export const malla = (padre, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; padre.add(m); return m; };
// Siempre los mismos números: la escena no cambia de una visita a otra.
const azar = n => () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };
export const TERR = ['montana', 'bosque', 'campos', 'pradera', 'barrial', 'bosque', 'pradera', 'campos', 'montana', 'pradera', 'desierto', 'bosque', 'campos', 'barrial', 'montana', 'pradera', 'bosque', 'campos', 'barrial'];

// Casillas en anillos alrededor del centro.
export function lugares(anillos) {
  const l = [];
  for (let q = -anillos; q <= anillos; q++) for (let s = Math.max(-anillos, -q - anillos); s <= Math.min(anillos, -q + anillos); s++) l.push([Math.sqrt(3) * (q + s / 2), 1.5 * s, Math.max(Math.abs(q), Math.abs(s), Math.abs(q + s))]);
  return l.sort((a, b) => a[2] - b[2]);
}
// El golpe de agua que sale de donde se tocó Jugar, mientras se prepara tu isla. r: hasta dónde llegó.
const golpe = { x: 0, z: 0, r: -1 }, sube = (x, z) => 0.32 * Math.exp(-(((Math.hypot(x - golpe.x, z - golpe.z) - golpe.r) / 1.5) ** 2));
export function isla(padre, vivos, anillos, y = 0) {
  lugares(anillos).forEach(([x, z], i) => { const c = casilla(TERR[i % TERR.length]); c.position.set(x, y, z); c.userData.celda = true; c.traverse(m => { if (m.isMesh) m.castShadow = true; }); padre.add(c); if (c.userData.animar) vivos.push(c.userData.animar); });
}
export function cielo(escena, arriba, abajo, medio = 0.5) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(arriba) }, b: { value: new THREE.Color(abajo) }, k: { value: medio } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 a, b; uniform float k; varying vec3 p; void main(){ gl_FragColor = vec4(mix(b, a, smoothstep(-.05, k, p.y)), 1.);\n#include <colorspace_fragment>\n}' }));
  m.renderOrder = -2; escena.add(m);
}
export function luces(escena, { sol, fuerza, de, hemi, lado = 7 }) {
  const s = new THREE.DirectionalLight(sol, fuerza); s.position.set(...de); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.03;
  Object.assign(s.shadow.camera, { left: -lado, right: lado, top: lado, bottom: -lado, near: 1, far: 60 });
  escena.add(s, new THREE.HemisphereLight(...hemi));
}
export function agua(padre, vivos, color, lado, n, y, alto = 0.09) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(lado, lado, n, n).rotateX(-Math.PI / 2), mate(color, { roughness: 0.75 })), reloj = { value: 0 }, golpea = { value: new THREE.Vector3() };
  // Las olas las mueve la placa de video. El golpe es el mismo que sube() le da a las casillas.
  m.material.onBeforeCompile = s => {
    Object.assign(s.uniforms, { reloj, golpea });
    s.vertexShader = s.vertexShader.replace('#include <common>', 'uniform float reloj; uniform vec3 golpea;\n#include <common>').replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y += (sin(position.x * 0.9 + reloj * 0.9) + sin(position.z * 1.1 - reloj * 0.7) + sin((position.x + position.z) * 0.6 + reloj * 0.5)) * ${alto.toFixed(4)};
      if (golpea.z >= 0.) { float g = (distance(position.xz, golpea.xy) - golpea.z) / 1.5; transformed.y += 0.32 * exp(-g * g); }`);
  };
  m.position.y = y; m.receiveShadow = true; padre.add(m);
  vivos.push(t => { reloj.value = t; golpea.value.set(golpe.x, golpe.z, golpe.r); });
}
export function nubes(padre, vivos, n, { radio, alto, talla, color = 0xffffff, semilla = 7 }) {
  const r = azar(semilla), mat = mate(color, { roughness: 1 }), geo = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(), a = i / n * Math.PI * 2 + r() * 0.8, d = radio[0] + r() * (radio[1] - radio[0]), y = alto[0] + r() * (alto[1] - alto[0]), s = talla * (0.6 + r() * 0.8);
    for (const [x, z, k] of [[0, 0, 1], [0.95, 0.1, 0.72], [-0.9, 0.15, 0.66], [0.3, 0.5, 0.6], [1.6, 0, 0.4]]) { const m = new THREE.Mesh(geo, mat); m.position.set(x, k * 0.3, z); m.scale.set(k, k * 0.6, k); g.add(m); }
    g.scale.setScalar(s); g.userData.nube = s; padre.add(g);
    const v = 0.012 + r() * 0.014; vivos.push(t => { const b = a + t * v; g.position.set(Math.cos(b) * d, y + Math.sin(t * 0.4 + i) * 0.08, Math.sin(b) * d); g.rotation.y = -b; });
  }
}
export function motas(padre, vivos, n, radio, alto, color, talla) {
  const r = azar(31), b = Array.from({ length: n }, () => [(r() - 0.5) * 2 * radio, r() * alto, (r() - 0.5) * 2 * radio, r() * 6.28]), pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const l = document.createElement('canvas'), x = l.getContext('2d'); l.width = l.height = 32; const d = x.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = d; x.fillRect(0, 0, 32, 32);
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(l), color, size: talla, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); p.frustumCulled = false; padre.add(p);
  vivos.push(t => { b.forEach(([px, py, pz, f], i) => { pos[i * 3] = px + Math.sin(t * 0.3 + f) * 0.4; pos[i * 3 + 1] = (py + t * 0.09) % alto; pos[i * 3 + 2] = pz + Math.cos(t * 0.25 + f) * 0.4; }); geo.attributes.position.needsUpdate = true; });
}
// Barra dorada entre dos puntos.
function barra(padre, a, b, r, mat) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), m = malla(padre, new THREE.CylinderGeometry(r, r, d.length(), 6), mat); m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.receiveShadow = false; return m; }
const hexagono = (r, y) => Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3 + Math.PI / 6; return [Math.cos(a) * r, y, Math.sin(a) * r]; });

// radio: cuánto ocupa lo importante. mira: altura a la que apunta. alto: ángulo de la cámara sobre el horizonte. giro: vueltas lentas, o solo un vaivén.
export const PORTADAS = [
  { id: 'terrario', nombre: 'El hextorium', nota: 'Una isla viva adentro de una urna de vidrio con seis caras. Es el nombre del juego hecho objeto.', radio: 3.9, mira: 1.35, alto: 0.36, giro: 0.05, armar(e, v) {
    cielo(e, 0x0d1b26, 0x3a2a1c, 0.7); luces(e, { sol: 0xffe2b0, fuerza: 3, de: [6, 11, 5], hemi: [0xa9c8e6, 0x5a4028, 1.3], lado: 5.5 });
    const g = oro(), mad = mate(0x5a3420), R = 3.5, H = 2.5, giro = Math.PI / 3;
    malla(e, new THREE.CylinderGeometry(R + 0.3, R + 0.55, 0.55, 6).rotateY(giro), mad, 0, -0.62); malla(e, new THREE.CylinderGeometry(R + 0.12, R + 0.12, 0.16, 6).rotateY(giro), g, 0, -0.27);
    malla(e, new THREE.CylinderGeometry(R - 0.06, R - 0.06, 0.3, 6).rotateY(giro), mate(0x2f8fae, { roughness: 0.3 }), 0, -0.1);
    isla(e, v, 1, 0.03);
    const abajo = hexagono(R, -0.2), arriba = hexagono(R, H), punta = [0, H + 1.5, 0], vid = new THREE.MeshStandardMaterial({ color: 0xcfeaf5, transparent: true, opacity: 0.09, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false });
    const cara = (...p) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute((p.length === 4 ? [p[0], p[1], p[2], p[0], p[2], p[3]] : p).flat(), 3)); q.computeVertexNormals(); e.add(new THREE.Mesh(q, vid)); };
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; barra(e, abajo[i], arriba[i], 0.055, g); barra(e, arriba[i], arriba[j], 0.055, g); barra(e, arriba[i], punta, 0.05, g); cara(abajo[i], abajo[j], arriba[j], arriba[i]); cara(arriba[i], arriba[j], punta); }
    malla(e, new THREE.OctahedronGeometry(0.26, 0), g, 0, H + 1.72);
    nubes(e, v, 4, { radio: [1.1, 2], alto: [1.75, 2.2], talla: 0.3 }); motas(e, v, 70, 6, 6, 0xffd98a, 0.13);
  } },
  { id: 'isla', nombre: 'Isla al amanecer', nota: 'La isla entera en medio del mar, con el sol saliendo.', radio: 4.5, mira: 0.1, alto: 0.5, giro: 0, armar(e, v) {
    cielo(e, 0x3f78b0, 0xffc58a, 0.42); e.fog = new THREE.Fog(0xf3b98a, 20, 62); luces(e, { sol: 0xffc98a, fuerza: 3.6, de: [-10, 8, -3], hemi: [0xbfdcff, 0x8a6a4a, 1.5], lado: 6.5 });
    agua(e, v, 0x2a86a6, 120, 90, -0.12, 0.05); isla(e, v, 2); nubes(e, v, 7, { radio: [7, 11], alto: [2.2, 3.6], talla: 0.62, color: 0xffeedd });
  } },
  { id: 'flotante', nombre: 'Archipiélago del cielo', nota: 'Hexágonos sueltos que flotan entre nubes, cada uno con su terreno.', radio: 4.5, mira: 0, alto: 0.42, giro: 0.025, armar(e, v) {
    cielo(e, 0x2f6fb8, 0x86bbec, 0.6); luces(e, { sol: 0xfff0d0, fuerza: 3.2, de: [6, 12, 5], hemi: [0xe4f1ff, 0x8f7a60, 1.6], lado: 7 });
    const roca = mate(0x7d6a58), r = azar(11);
    lugares(1).forEach(([x, z], i) => {
      const g = new THREE.Group(), c = casilla(TERR[i]), k = 1.42, y = i ? (r() - 0.5) * 1.7 : 0.75, f = r() * 6; c.children[0].material.color.set(0xb08a5c);
      malla(g, new THREE.ConeGeometry(1.14, 1.5 + r() * 0.7, 6).rotateX(Math.PI), roca, 0, -0.85); malla(g, new THREE.OctahedronGeometry(0.2 + r() * 0.12, 0), roca, 0.5, -1.7 - r() * 0.4, 0.2); g.add(c); e.add(g);
      if (c.userData.animar) v.push(c.userData.animar); v.push(t => { g.position.set(x * k, y + Math.sin(t * 0.6 + f) * 0.13, z * k); });
    });
    nubes(e, v, 9, { radio: [3, 8], alto: [-3.4, -2], talla: 1.05 }); nubes(e, v, 5, { radio: [7, 11], alto: [1, 3.5], talla: 0.7, semilla: 23 });
  } },
  { id: 'mesa', nombre: 'La mesa servida', nota: 'La partida armada sobre una mesa de madera, con los dados y las piezas de cada jugador.', radio: 5.4, mira: -0.1, alto: 0.62, giro: 0, armar(e, v) {
    cielo(e, 0x120c08, 0x2c1a0e, 0.6); luces(e, { sol: 0xffd9a0, fuerza: 3.4, de: [4, 12, 4], hemi: [0xffe2bd, 0x3a2414, 0.9], lado: 8.5 });
    const r = azar(5); for (let i = -9; i < 10; i++) malla(e, new THREE.BoxGeometry(44, 0.4, 1.68), mate(new THREE.Color(0x6f4326).multiplyScalar(0.82 + r() * 0.3).getHex()), 0, -0.36, i * 1.7);
    malla(e, new THREE.CylinderGeometry(5.35, 5.35, 0.12, 6), oro(), 0, -0.12); malla(e, new THREE.CylinderGeometry(5.22, 5.22, 0.16, 6), mate(0x2f7f9c, { roughness: 0.4 }), 0, -0.11); isla(e, v, 2);
    // Pueblos y caminos de madera, lisos: de nadie en particular.
    const casa = new THREE.Shape([[-0.22, 0], [0.22, 0], [0.22, 0.26], [0, 0.46], [-0.22, 0.26]].map(p => new THREE.Vector2(...p))), gc = new THREE.ExtrudeGeometry(casa, { depth: 0.36, bevelEnabled: false }).translate(0, 0, -0.18);
    [[0xc8372d, -5.7, 3.1], [0x2f6fc4, 5.7, 3.1], [0xe8a020, 5.9, -2.6], [0x3f9a4a, -5.9, -2.6]].forEach(([k, x, z]) => { const m = mate(k, { roughness: 0.6 }); for (let i = 0; i < 4; i++) { const h = malla(e, gc, m, x + (r() - 0.5) * 1.5, -0.16, z + (r() - 0.5) * 1.6); h.rotation.y = r() * 6; } for (let i = 0; i < 3; i++) malla(e, new THREE.BoxGeometry(0.85, 0.15, 0.17), m, x + (r() - 0.5) * 1.6, -0.08, z + (r() - 0.5) * 1.9).rotation.y = r() * 6; });
    [[-1.2, 5.5, 0.5], [0.3, 5.9, -0.8]].forEach(([x, z, a]) => { const d = crearDado('clasico'); d.traverse(m => { if (m.isMesh) m.castShadow = true; }); const caja = new THREE.Box3().setFromObject(d); d.position.set(x, -0.16 - caja.min.y, z); d.rotation.y = a; e.add(d); });
    motas(e, v, 50, 7, 5, 0xffcf8a, 0.09);
  } },
];
const CLAVE = 'imperios-portada', FOV = 30;
export const portadaElegida = () => { let x = null; try { x = localStorage.getItem(CLAVE); } catch { /* sin almacenamiento */ } return PORTADAS.some(p => p.id === x) ? x : 'isla'; };

function igualar(copia, o) {
  copia.position.copy(o.position); copia.quaternion.copy(o.quaternion); copia.scale.copy(o.scale); copia.visible = o.visible;
  if (o.isInstancedMesh) { copia.instanceMatrix.array.set(o.instanceMatrix.array); copia.instanceMatrix.needsUpdate = true; }
  o.children.forEach((h, i) => igualar(copia.children[i], h));
  return copia;
}

// donde(ancho, alto): el lugar libre de la página, en fracciones { x, y, w, h }. tapada(): si conviene dejar de dibujar.
let cuantas = 0;
function crearVista(donde, tapada, alSoltar) {
  const lienzo = document.createElement('canvas'); lienzo.setAttribute('aria-hidden', 'true');
  const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; calidad.seguir(r);
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.5, 200), calmo = matchMedia('(prefers-reduced-motion: reduce)');
  let el = null, def = null, escena = null, vivos = [], pose = null, pide = 0, t = 0, antes = 0, W = 0, H = 0;
  function soltar() {
    if (escena) escena.traverse(m => { if (m.geometry) m.geometry.dispose(); for (const x of [m.material].flat()) if (x) { if (x.map) x.map.dispose(); x.dispose(); } if (m.isLight && m.shadow && m.shadow.map) m.shadow.map.dispose(); });
    escena = null; vivos = [];
  }
  const nombre = 'portada' + ++cuantas;
  anotar(nombre, () => !!el && el.isConnected, () => { cancelAnimationFrame(pide); removeEventListener('resize', seguir); soltar(); apagar(r); alSoltar(); });
  function dibujar(dt) {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    if (w !== W || h !== H) { W = w; H = h; r.setSize(w, h, false); }
    t += dt; if (golpe.r >= 0) golpe.r += dt * 15; for (const f of vivos) f(t, dt);
    // Al tocar Jugar las nubes se van, y la isla se mece cuando le llega el golpe.
    if (def.id === 'isla') for (const o of escena.children) {
      if (o.userData.celda) o.position.y = golpe.r < 0 ? 0 : sube(o.position.x, o.position.z);
      else if (o.userData.nube) { const k = golpe.r < 0 ? 1 : Math.max(0, 1 - golpe.r / 6); o.scale.setScalar(o.userData.nube * k * k); o.visible = k > 0; }
    }
    const l = donde(w, h), a = 0.5 + (def.giro ? t * def.giro : Math.sin(t * 0.09) * 0.22), d = def.radio / Math.tan(FOV * Math.PI / 360) / Math.min(l.h, l.w * w / h), alto = def.alto + Math.sin(t * 0.13) * 0.03, mira = def.mira;
    pose = { a, d, alto, mira, fov: FOV, x: l.x * w, y: l.y * h };
    // En un celular se mira de más lejos: la niebla se corre lo mismo, si no tapa la isla.
    if (escena.fog) { const n = escena.fog, u = n.base || (n.base = [n.near, n.far]), mas = Math.max(0, d - 24); n.near = u[0] + mas; n.far = u[1] + mas; }
    cam.aspect = w / h; cam.position.set(Math.sin(a) * Math.cos(alto) * d, mira + Math.sin(alto) * d, Math.cos(a) * Math.cos(alto) * d); cam.lookAt(0, mira, 0);
    cam.setViewOffset(w, h, (0.5 - l.x) * w, (0.5 - l.y) * h, w, h); r.render(escena, cam);
  }
  function cuadro(ahora) {
    pide = 0; if (!el.isConnected || tapada()) return;
    dibujar(Math.min(0.05, (ahora - antes) / 1000)); antes = ahora;
    if (!calmo.matches) pide = requestAnimationFrame(cuadro);
  }
  const seguir = () => { if (!pide && el && escena) { antes = performance.now(); pide = requestAnimationFrame(cuadro); } };
  addEventListener('resize', seguir);
  return {
    // Se tocó Jugar en (px, py): de ahí sale el golpe de agua.
    tocar(px, py) {
      if (!escena || !W) return;
      const p = new THREE.Vector3(px / W * 2 - 1, 1 - py / H * 2, 0.5).unproject(cam).sub(cam.position), k = -(cam.position.y + 0.1) / p.y;
      golpe.x = k > 0 ? cam.position.x + p.x * k : 0; golpe.z = k > 0 ? cam.position.z + p.z * k : 8; golpe.r = 0; seguir();
    },
    calmar() { golpe.r = -1; },
    // Lo que se ve justo ahora, para que la escena que sigue arranque idéntica: la foto, desde dónde se miraba y las casillas.
    // Con lo que dio la vez anterior, lo pone al día sin volver a armarlo.
    // ensayo: sin que nadie haya tocado Jugar, para ir preparando la ola.
    partir(previa, ensayo) {
      if (!escena || !W || def.id !== 'isla' || (golpe.r < 0 && !ensayo)) return null;
      dibujar(0); escena.updateMatrixWorld(); const f = document.createElement('canvas'); f.width = lienzo.width; f.height = lienzo.height; f.getContext('2d').drawImage(lienzo, 0, 0);
      return { foto: f, pose, vp: new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), toque: { x: golpe.x, z: golpe.z }, casillas: escena.children.filter(o => o.userData.celda).map((o, i) => (previa ? igualar(previa.casillas[i], o) : o.clone())) };
    }, poner(marco, id) {
    el = marco; if (lienzo.parentNode !== el) el.prepend(lienzo);
    if (!def || def.id !== id) { soltar(); def = PORTADAS.find(p => p.id === id); escena = new THREE.Scene(); def.armar(escena, vivos); t = 3; r.shadowMap.needsUpdate = true; for (const f of vivos) f(t, 0.02); dibujar(0); el.classList.add('lista'); }
    seguir();
  } };
}

let vista = null, muestra = null, viendo = null;
// En la portada, el texto va a la izquierda (o abajo, en un celular parado) y la escena ocupa el resto.
export function ponerPortada(el) {
  if (!vista) vista = crearVista((w, h) => (w > 840 || h <= 520 ? { x: 0.68, y: 0.52, w: 0.6, h: 0.84 } : document.querySelector('.acceso') ? { x: 0.5, y: 0.18, w: 0.8, h: 0.3 } : { x: 0.5, y: 0.27, w: 0.94, h: 0.46 }), () => !!document.querySelector('.salon'), () => { vista = null; });
  vista.poner(el, portadaElegida());
}
// El paso de la portada a tu isla: ver viajar() en ui.js y la ola en losetas.js.
export const tocar = (x, y) => { if (vista) vista.tocar(x, y); };
export const calmar = () => { if (vista) vista.calmar(); };
export const partir = previa => (vista ? vista.partir(previa) : null);
export const ensayar = () => (vista ? vista.partir(null, true) : null);
// La página de Assets: se mira cada una y se prueba en la portada de este navegador.
export function montarPortadas(el, clic) {
  viendo = viendo || portadaElegida();
  if (!muestra) muestra = crearVista(() => ({ x: 0.5, y: 0.52, w: 0.92, h: 0.9 }), () => false, () => { muestra = null; });
  const pintar = () => {
    const p = PORTADAS.find(x => x.id === viendo), puesta = portadaElegida() === viendo;
    el.innerHTML = `<div class="achips">${PORTADAS.map(x => `<button class="${x.id === viendo ? 'on' : ''}" aria-pressed="${x.id === viendo}" data-ver="${x.id}">${x.nombre}</button>`).join('')}</div><div class="escenario"></div>
      <p>${p.nota}</p><button class="usar" data-usar ${puesta ? 'disabled' : ''}>${puesta ? 'Es la que se ve en tu portada' : 'Probarla en la portada'}</button><p class="anota">La prueba se ve solo en este navegador.</p>`;
    muestra.poner(el.querySelector('.escenario'), viendo);
  };
  el.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return; ev.stopPropagation(); clic();
    if (b.dataset.ver) viendo = b.dataset.ver; else try { localStorage.setItem(CLAVE, viendo); } catch { /* sin almacenamiento */ }
    pintar();
  };
  pintar();
}
