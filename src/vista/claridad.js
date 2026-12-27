// Para que el mapa se lea mejor: cuánto se apaga el terreno y cómo se marca de quién es cada cosa. Lo elige cada persona en sus ajustes.
import * as THREE from 'three';
import { colorDe } from '../juego/consts.js';
import { esCompartido } from './modelos.js';
import { esDeConstruccion } from './construcciones.js';

const ALTO = 0.2, PAPEL = '#fffaf0', ORO = '#ffd45a';

// vivo: cuánto queda del color original. claro: cuánto se aclara.
export const TERRENO = {
  vivo: { nombre: 'Vivo, el de siempre', vivo: 1, claro: 0 },
  poco: { nombre: 'Un poco suave', vivo: 0.74, claro: 0.06 },
  suave: { nombre: 'Suave', vivo: 0.55, claro: 0.1 },
  pastel: { nombre: 'Pastel', vivo: 0.6, claro: 0.36 },
};
export const MARCAS = { no: 'Sin marcas', aro: 'Aro', escudo: 'Escudos', todo: 'Aro y escudos' };
export const VARIANTES = [
  ['hoy', 'Hoy', 'vivo', 'no', 'Como se veía hasta ahora.'],
  ['suave', 'Terreno suave', 'suave', 'no', 'El terreno baja de color y las construcciones quedan como siempre.'],
  ['pastel', 'Terreno pastel', 'pastel', 'no', 'El terreno además se aclara. Es donde más se despegan las piezas, pero el mapa queda más lavado.'],
  ['marcas', 'Marcas de dueño', 'vivo', 'todo', 'Un aro del color de cada jugador y un escudo: la casa es un pueblo y la estrella, una ciudad. Los tuyos llevan borde dorado.'],
  ['junto', 'Suave + marcas', 'poco', 'todo', 'La recomendada: el terreno apenas más suave y las marcas finas.'],
];

const uVivo = { value: 1 }, uClaro = { value: 0 }, listos = new WeakSet(), copias = new WeakMap();
const FIN = `
  { vec3 q = gl_FragColor.rgb; q = mix(vec3(dot(q, vec3(0.299, 0.587, 0.114))), q, uVivo); gl_FragColor.rgb = mix(q, vec3(0.93, 0.92, 0.88), uClaro); }
}`;
// Lo que comparten el terreno y las piezas de los jugadores se copia, para no apagar también las piezas.
// Lo que es solo del terreno se cambia en el lugar: así siguen andando la lava, el agua y todo lo que se anima.
function suavizar(m, dePiezas) {
  if (!m || listos.has(m)) return m;
  if (copias.has(m)) return copias.get(m);
  const n = esCompartido(m) || esDeConstruccion(m) || dePiezas.has(m) ? m.clone() : m, antes = m.onBeforeCompile, clave = m.customProgramCacheKey();
  n.onBeforeCompile = function (sh, r) {
    antes.call(this, sh, r);
    sh.uniforms.uVivo = uVivo; sh.uniforms.uClaro = uClaro;
    const f = sh.fragmentShader;
    sh.fragmentShader = 'uniform float uVivo, uClaro;\n' + f.slice(0, f.lastIndexOf('}')) + FIN;
  };
  n.customProgramCacheKey = () => clave + '|claridad';
  n.needsUpdate = true;
  listos.add(n);
  if (n !== m) copias.set(m, n);
  return n;
}
function suavizarTerreno(mundo) {
  const dePiezas = new Set(), numeros = new Set([...mundo.terrenos.values()].flatMap(q => q.numero));
  mundo.piezas.traverse(o => { for (const m of [o.material].flat()) if (m) dePiezas.add(m); });
  const ver = o => {
    // Los números y los carteles se tienen que leer: quedan a pleno color.
    if (o === mundo.marcasDuenio || numeros.has(o)) return;
    if (o.material && !o.isSprite) o.material = Array.isArray(o.material) ? o.material.map(m => suavizar(m, dePiezas)) : suavizar(o.material, dePiezas);
    o.children.forEach(ver);
  };
  ver(mundo.tablero);
}

// Un escudo por jugador y nivel, que comparten todas sus construcciones. lazo: 'yo', 'amigo' u 'otro'.
const BORDE = { yo: ORO, amigo: '#7fe6ff', otro: PAPEL }, escudos = new Map();
const claro = c => { const n = parseInt(c.slice(1), 16); return (n >> 16) * 0.299 + (n >> 8 & 255) * 0.587 + (n & 255) * 0.114 > 175; };
function escudo(color, ciudad, lazo, nombre) {
  const id = [color, ciudad, lazo, nombre].join('|');
  if (escudos.has(id)) return escudos.get(id);
  if (escudos.size > 60) { for (const t of escudos.values()) t.dispose(); escudos.clear(); }
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 384;
  x.translate(256, 0); x.lineJoin = 'round';
  x.beginPath(); x.moveTo(-84, 18); x.lineTo(84, 18); x.lineTo(84, 140); x.quadraticCurveTo(84, 196, 0, 240); x.quadraticCurveTo(-84, 196, -84, 140); x.closePath();
  x.strokeStyle = '#1c1812'; x.lineWidth = 34; x.stroke();
  x.strokeStyle = BORDE[lazo]; x.lineWidth = 24; x.stroke();
  x.fillStyle = color; x.fill();
  x.fillStyle = claro(color) ? '#2a2118' : PAPEL; x.strokeStyle = claro(color) ? 'rgba(255,250,240,.6)' : 'rgba(28,24,18,.55)'; x.lineWidth = 8; x.beginPath();
  if (ciudad) for (let i = 0; i < 10; i++) { const r = i % 2 ? 27 : 64, a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, 114 + Math.sin(a) * r); }
  else for (const [a, b] of [[0, 54], [58, 106], [40, 106], [40, 158], [-40, 158], [-40, 106], [-58, 106]]) x.lineTo(a, b);
  x.closePath(); x.stroke(); x.fill();
  if (nombre) {
    const letras = [...nombre], corto = letras.length > 11 ? letras.slice(0, 10).join('') + '…' : nombre;
    let t = 100; x.textAlign = 'center'; x.textBaseline = 'middle';
    do x.font = `800 ${t -= 2}px "Segoe UI", system-ui, sans-serif`; while (x.measureText(corto).width > 460 && t > 44);
    const w = x.measureText(corto).width / 2 + 20;
    x.fillStyle = BORDE[lazo]; x.beginPath(); x.roundRect(-w, 254, w * 2, 116, 26); x.fill();
    x.strokeStyle = '#1c1812'; x.lineWidth = 6; x.stroke();
    x.fillStyle = '#1c1812'; x.fillText(corto, 0, 316);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  escudos.set(id, t);
  return t;
}

function quitarMarcas(mundo) {
  const g = mundo.marcasDuenio;
  if (!g) return;
  mundo.marcasDuenio = null; g.removeFromParent();
  g.traverse(o => { if (o.isMesh) o.geometry.dispose(); if (o.material) o.material.dispose(); });
}
// desde: cuándo aparece cada marca. Las de una pieza nueva esperan a que termine de llegar.
function ponerMarcas(mundo, { marcas, nombres, quien }, desde) {
  quitarMarcas(mundo);
  if (marcas === 'no') return;
  const e = mundo.estado, g = mundo.marcasDuenio = new THREE.Group(), pines = g.userData.pines = [], espera = g.userData.espera = [];
  const sumar = (o, clave) => { o.raycast = () => {}; const t = desde(clave); if (t > mundo.tiempo) { o.visible = false; espera.push([o, t]); } g.add(o); };
  const piso = (clave, geo, color, x, z, y, giro = 0) => {
    const m = new THREE.Mesh(geo.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, depthWrite: false }));
    m.position.set(x, ALTO + y, z); m.rotation.y = giro; m.renderOrder = 3; sumar(m, clave);
  };
  for (const [id, u] of mundo.edificios) {
    const de = u.obj.userData.dueno, ciudad = u.clave.endsWith(':2'), color = colorDe(e.jugadores[de]), { x, z } = u.obj.position, { lazo, nombre } = quien(de), clave = `e${id}:${u.clave}`;
    if (marcas !== 'escudo') {
      const r = (ciudad ? 0.37 : 0.265) * mundo.talla(ciudad ? 2 : 1);
      piso(clave, new THREE.RingGeometry(r, r + 0.075, 48), color, x, z, 0.014);
      piso(clave, new THREE.RingGeometry(r + 0.075, r + (lazo === 'otro' ? 0.1 : 0.115), 48), BORDE[lazo], x, z, 0.016);
    }
    if (marcas !== 'aro') {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: escudo(color, ciudad, lazo, nombres ? nombre : ''), depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
      s.center.set(0.5, 0.63); s.renderOrder = 20;
      s.userData = { x, z, r: (ciudad ? 0.42 : 0.31) * mundo.talla(ciudad ? 2 : 1), talla: (ciudad ? 0.5 : 0.4) * (lazo === 'yo' ? 1.1 : 1) };
      sumar(s, clave); pines.push(s);
    }
  }
  if (marcas !== 'escudo') for (const [id, m] of mundo.caminos) {
    const de = m.userData.dueno, { x, z } = m.position;
    piso('c' + id, new THREE.PlaneGeometry(0.56, 0.36), BORDE[quien(de).lazo], x, z, 0.008, m.rotation.y);
    piso('c' + id, new THREE.PlaneGeometry(0.56, 0.31), colorDe(e.jugadores[de]), x, z, 0.011, m.rotation.y);
  }
  mundo.tablero.add(g);
}
// El escudo va al pie de la construcción, siempre del lado de la cámara: ahí no tapa ni los números ni el edificio.
// De lejos crece un poco, para que en el celular se siga leyendo.
function acomodarEscudos(mundo) {
  const g = mundo.marcasDuenio, c = mundo.cam.position, t = mundo.ctl.target, l = Math.hypot(c.x - t.x, c.z - t.z) || 1, dx = (c.x - t.x) / l, dz = (c.z - t.z) / l;
  for (const s of g.userData.pines) {
    const { x, z, r, talla } = s.userData;
    s.position.set(x + dx * r, ALTO + 0.06, z + dz * r);
    const n = talla * Math.min(1.8, Math.max(0.8, c.distanceTo(s.position) / 8.5));
    s.scale.set(n * 4 / 3, n, 1);
  }
  if (g.userData.espera.length) g.userData.espera = g.userData.espera.filter(([o, cuando]) => !(o.visible = mundo.tiempo >= cuando));
}

// Se llama en cada cuadro. ver: { terreno, marcas, nombres, quien(id) } con quien => { nombre, lazo }, o null si el mapa va como siempre.
const estado = { firma: '', isla: null, vistos: new Map(), repaso: 0, mira: 0 };
export function vestirMapa(mundo, ver) {
  const T = TERRENO[ver ? ver.terreno : 'vivo'];
  uVivo.value = T.vivo; uClaro.value = T.claro;
  if (!ver) { if (mundo.marcasDuenio) quitarMarcas(mundo); estado.firma = ''; return; }
  // Al construir al lado, el terreno se rehace con adornos nuevos: cada tanto se repasa.
  if (ver.terreno !== 'vivo' && (mundo.tiempo > estado.repaso || mundo.tiempo < estado.repaso - 1 || estado.isla !== mundo.terrenos)) { suavizarTerreno(mundo); estado.repaso = mundo.tiempo + 0.4; }
  if (estado.isla === mundo.terrenos && mundo.tiempo < estado.mira && mundo.tiempo > estado.mira - 1) { if (mundo.marcasDuenio) acomodarEscudos(mundo); return; }
  estado.mira = mundo.tiempo + 0.12;
  const claves = [...mundo.edificios].map(([id, u]) => `e${id}:${u.clave}`).concat([...mundo.caminos.keys()].map(id => 'c' + id)), gente = mundo.estado.jugadores.map((p, i) => { const q = ver.quien(i); return colorDe(p) + q.lazo + q.nombre; });
  const firma = [ver.marcas, ver.nombres, gente, claves].join('/'), otra = estado.isla !== mundo.terrenos;
  if (firma !== estado.firma || otra || (ver.marcas !== 'no' && (!mundo.marcasDuenio || !mundo.marcasDuenio.parent))) {
    if (otra) { estado.vistos = new Map(claves.map(k => [k, 0])); estado.isla = mundo.terrenos; mundo.marcasDuenio = null; }
    ponerMarcas(mundo, ver, k => { if (!estado.vistos.has(k)) estado.vistos.set(k, mundo.tiempo + 1.4); return estado.vistos.get(k); });
    estado.firma = firma;
  }
  if (mundo.marcasDuenio) acomodarEscudos(mundo);
}
