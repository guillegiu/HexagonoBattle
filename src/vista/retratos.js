// Retratos: la cara con la que cada cuenta se muestra a los demás. Son figuras del propio juego: animales, guerreros y criaturas.
// Los de los imperios son de todos; estos se consiguen. La imagen plana de cada uno está en public/retratos y sale de fotoRetrato.
import * as THREE from 'three';
import { M } from './modelos.js';
import { oveja, crearAnimal, crearCaminante, crearMolino } from './piezas.js';
import { crearConstruccion } from './construcciones.js';
import { OBRAS } from './reliquias.js';
import { invento, monopolio } from './tesoros.js';
import { gallina, cerdo, llama, pinguino, zorro, ovejaZombi, calabaza } from './futuros.js';
import { BLOQUEOS, crearBloqueoNuevo, arana, goblin } from './bloqueos.js';
import { cuerpoAbeja, batir, vaquita, gato } from './mares-nuevos.js';
import { cabezaTortuga } from './mares.js';
import { crearBallena, crearDelfin } from './oceano.js';
import { tropa } from './huestes.js';
import { VIAJEROS } from './viajeros.js';
import { CIVS } from '../juego/consts.js';

const TAU = Math.PI * 2;
// ---- Cómo se arma cada figura: { g, vivos: [t =>] }. Las que miran hacia +x se giran para mirar a quien las ve.
const alFrente = (m, vivos = [], giro = 0.55) => { const g = new THREE.Group(); m.rotation.y = -Math.PI / 2 + giro; g.add(m); return { g, vivos }; };
const bicho = (hacer, col = 0) => () => { const b = hacer(), vivos = []; if (b.cabeza) vivos.push(t => { b.cabeza.rotation.z = -Math.max(0, Math.sin(t * 0.8)) * 0.35; b.cabeza.rotation.y = Math.sin(t * 0.6 + col) * 0.3; }); return alFrente(b.g, vivos, 0.75); };
const guerrero = civ => () => { const s = tropa(civ).crear(M(CIVS[civ].color)); return alFrente(s.grupo, [t => s.gesto(t * 0.22)], 0.3); };
const viajero = (civ, id, giro = 0.6) => () => { const c = crearCaminante(VIAJEROS[civ].find(v => v.id === id), M(CIVS[civ].color)); return alFrente(c.g, [t => c.andar(t, 0)], giro); };
// Una figura suelta de una amenaza: corre toda la animación, pero se ve solo esa parte y quieta en su lugar.
const deAmenaza = (id, parte, giro) => () => {
  const b = crearBloqueoNuevo(BLOQUEOS.find(x => x.id === id)), g = new THREE.Group(), q = b.children.find(o => o.userData.parte === parte);
  for (const o of [...b.children]) if (o !== q) o.visible = false;
  g.add(b);
  return { g, solo: q, vivos: [t => { b.userData.animar(t); q.position.set(0, 0, 0); q.rotation.set(0, giro + Math.sin(t * 0.6) * 0.15, 0); }] };
};
// Lo que se construye: el pueblo de cada imperio, visto un poco desde arriba, y su gran obra.
const girado = (o, giro) => { const g = new THREE.Group(); o.rotation.y = giro; g.add(o); return g; };
const pueblo = (civ, giro = 0.5) => () => { const c = crearConstruccion(civ, 1, CIVS[civ].color); return { g: girado(c, giro), vivos: [t => c.userData.animar(t)] }; };
const obra = (civ, giro = 0.45) => () => { const o = new THREE.Group(), vivos = []; OBRAS[civ](o, M(CIVS[civ].color), vivos); return { g: girado(o, giro), vivos }; };
const PUEBLO = { alto: 0.55, k: 1.7, y: 0.42 }, OBRA = { alto: 0.3, k: 1.02 };

// La gran tortuga del mapa: la misma cabeza, con el cuello y el borde del caparazón asomando atrás.
const granTortuga = () => {
  const q = new THREE.Group(), piel = M(0x5f8f6a), placa = M(0x9a6a34), filo = M(0xc89a52), { cab, parpados } = cabezaTortuga(q, 0, 0);
  const pieza = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); q.add(m); return m; };
  for (const [x, y, r] of [[-0.7, -0.35, 1.3], [-1.6, -0.75, 1.45], [-2.6, -1.1, 1.6]]) pieza(new THREE.IcosahedronGeometry(r, 2), piel, x, y, 0).scale.y = 0.88;
  const lomo = pieza(new THREE.SphereGeometry(3, 32, 16), M(0x6e4a2a), -3.9, -0.9, 0); lomo.scale.set(0.75, 1, 1);
  // Las placas, en dos filas sobre el arco que se ve de frente.
  for (const [n, alto, l] of [[7, 0.45, 0.62], [6, 0.95, 0.5]]) for (let i = 0; i < n; i++) {
    const an = (i / (n - 1) - 0.5) * 2.7, dir = new THREE.Vector3(Math.sin(alto) * 0.75, Math.cos(an) * Math.cos(alto), Math.sin(an) * Math.cos(alto)), giro = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dir.x / 0.5625, dir.y, dir.z).normalize());
    for (const [k, sube, mt] of [[1, 0, filo], [0.8, 0.08, placa]]) { const p = pieza(new THREE.CylinderGeometry(l * k * 0.88, l * k, 0.2, 6), mt, -3.9 + dir.x * (3 + sube), -0.9 + dir.y * (3 + sube), dir.z * (3 + sube)); p.quaternion.copy(giro); }
  }
  const o = alFrente(q, [t => {
    cab.rotation.set(0, Math.sin(t * 0.45) * 0.16, Math.sin(t * 0.6) * 0.06, 'YXZ'); cab.position.y = Math.sin(t * 0.6) * 0.06;
    const g = Math.max(0, 1 - Math.abs((t % 5.5) - 0.2) * 7); for (const [p, l] of parpados) p.rotation.x = l * (-1.15 + g * 2);
  }], 0.42);
  return { ...o, solo: cab };
};

const LISTA = [
  // Comunes: la granja y el campo
  ['oveja', 'Oveja', 'La de la pradera. Mastica y no se apura.', 0x8fcf6a, bicho(oveja)],
  ['gallina', 'Gallina', 'La dueña del corral.', 0xf0b45a, bicho(() => gallina(() => 0.1, 0xffffff))],
  ['chancho', 'Chancho', 'Recién salido del barro.', 0xb9875c, bicho(() => cerdo(0xf4a6b4, 1, 0))],
  ['llama', 'Llama', 'Con su manta tejida.', 0x7ec4d8, bicho(() => llama(0xf6eedc, 0xd8304a, 1)), { y: 0.66, k: 1.35 }],
  ['zorro', 'Zorro', 'Vive en el bosque de otoño.', 0x4f8a5a, bicho(zorro), { k: 1.2 }],
  ['pinguino', 'Pingüino', 'Vino en un témpano.', 0x5ab0e0, bicho(() => pinguino(1))],
  ['camello', 'Camello', 'Cruza el desierto con la carga de Anukar.', 0xe8b860, () => { const a = crearAnimal('egipto', M(CIVS.egipto.color)); return alFrente(a.grupo, [t => a.gesto(t)], 0.7); }],
  ['abeja', 'Abeja', 'De la gran flor.', 0x6ab8e8, () => { const q = new THREE.Group(), alas = cuerpoAbeja(q); return alFrente(q, [t => { batir(alas, t); q.position.y = Math.sin(t * 2) * 0.03; }], 0.7); }],
  ['vaquita', 'Vaquita de San Antonio', 'Dicen que trae suerte.', 0x6fbf5a, () => alFrente(vaquita(new THREE.Group()), [], 0.8), { alto: 0.5 }],
  ['calabaza', 'Calabaza', 'Sonríe toda la noche.', 0x4a3a6a, () => { const g = new THREE.Group(); calabaza(g, 0.2, 0, 0, 0.15); return { g, vivos: [] }; }],
  // Comunes: lo que se construye en la isla
  ['molino', 'Molino', 'Muele todo el trigo de la isla.', 0xe0b23a, () => { const { g, aspas } = crearMolino(); return { g: girado(g, 0.45), vivos: [t => { aspas.rotation.z = -t * 1.2; }] }; }],
  ['invento', 'Invento', 'Nadie sabe bien qué hace, pero anda.', 0x3a7a9a, () => invento(0x2f6fb0)],
  ['monopolio', 'Monopolio', 'Una corona sobre las monedas de todos.', 0x8a2f4a, () => monopolio(0x8a2ac8), { alto: 0.3 }],
  ['pueblo-roma', 'Pueblo de Valtoria', 'Techos de teja, fuente y cipreses.', 0xd89a6a, pueblo('roma'), PUEBLO],
  ['pueblo-egipto', 'Pueblo de Anukar', 'Casas de adobe a la sombra de las palmeras.', 0x4a9ac0, pueblo('egipto'), PUEBLO],
  ['pueblo-china', 'Pueblo de Shenru', 'Techos curvos, bambú y faroles.', 0xd86a5a, pueblo('china'), PUEBLO],
  ['pueblo-maya', 'Pueblo de Ixara', 'Chozas de paja alrededor del fogón.', 0x4a8a5a, pueblo('maya'), PUEBLO],
  ['pueblo-india', 'Pueblo de Indrala', 'Casas de colores con cúpulas.', 0xb86aa8, pueblo('india'), PUEBLO],
  ['pueblo-orcos', 'Pueblo de Brugash', 'Carpas de cuero y una hoguera que no se apaga.', 0xc0703a, pueblo('orcos'), PUEBLO],
  ['pueblo-muertos', 'Pueblo de Nekraal', 'Criptas, tumbas y un caldero de almas.', 0x5a4a8a, pueblo('muertos'), PUEBLO],
  ['pueblo-elfos', 'Pueblo de Thalendir', 'Casas en los árboles, unidas por un puente.', 0x5ab8b0, pueblo('elfos'), PUEBLO],
  ['obra-roma', 'El Gran Coliseo', 'La reliquia de Valtoria.', 0xb0553a, obra('roma'), OBRA],
  ['obra-egipto', 'La Esfinge dorada', 'La reliquia de Anukar.', 0x2f7fb0, obra('egipto'), OBRA],
  ['obra-china', 'La Pagoda de jade', 'La reliquia de Shenru.', 0x3f8a72, obra('china'), OBRA],
  ['obra-maya', 'El Templo escalonado', 'La reliquia de Ixara.', 0x3a7a8a, obra('maya'), OBRA],
  ['obra-india', 'El Palacio blanco', 'La reliquia de Indrala.', 0x7a4a9a, obra('india'), OBRA],
  ['obra-orcos', 'La Torre de colmillos', 'La reliquia de Brugash.', 0x9a4a2a, obra('orcos'), OBRA],
  ['obra-muertos', 'La Ciudadela maldita', 'La reliquia de Nekraal.', 0x3a6a6a, obra('muertos'), OBRA],
  ['obra-elfos', 'El Árbol eterno', 'La reliquia de Thalendir.', 0x4a8a5a, obra('elfos'), OBRA],
  // Comunes: guardias y criaturas
  ['guardia-roma', 'Legionario', 'La infantería de Valtoria.', 0x8a2a22, guerrero('roma'), { y: 0.52, k: 2.1 }],
  ['guardia-egipto', 'Lancero del sol', 'La guardia de Anukar.', 0x2f6fb0, guerrero('egipto'), { y: 0.52, k: 2.1 }],
  ['guardia-china', 'Guardia de jade', 'Vigila las puertas de Shenru.', 0x1f8a6a, guerrero('china'), { y: 0.52, k: 2.1 }],
  ['guardia-maya', 'Guerrero emplumado', 'Defiende los templos de Ixara.', 0x2f7a4a, guerrero('maya'), { y: 0.68, k: 1.5 }],
  ['guardia-india', 'Guardia del loto', 'Custodia los palacios de Indrala.', 0xd87a3a, guerrero('india'), { y: 0.68, k: 1.7 }],
  ['goblin', 'Goblin', 'Se lleva todo lo que no está clavado.', 0x5a4a7a, () => { const k = { vivos: [] }, g = new THREE.Group(), q = (goblin(k, g, 0, 0, 0.35, 1, 1), g.children[0]); return { g, vivos: [t => { k.vivos[0](t); q.position.y *= 0.4; q.rotation.y = 0.35 + Math.sin(t) * 0.2; }] }; }, { y: 0.68, k: 1.5 }],
  ['lobo', 'Lobo', 'El jefe de la manada.', 0x3a4a78, deAmenaza('lobos', 'jefe', 0.55), { y: 0.66, k: 1.35 }],
  ['gato', 'Gato', 'El que duerme en la mesa y tira el café.', 0x3f7f8a, () => { const g = new THREE.Group(), k = { g, vivos: [] }; gato(k, 0, 0, 0, () => {}); const q = k.gato; q.q.rotation.y = 0.2; return { g, vivos: [t => { k.vivos[0](t + 15.4); q.cab.rotation.y = Math.sin(t * 0.7) * 0.25; const pestanea = t % 4 < 0.15; q.cerrados.visible = pestanea; q.abiertos.visible = !pestanea; }] }; }, { y: 0.66, k: 1.35 }],
  ['panda', 'Panda', 'Pasea por los caminos de Shenru.', 0x8fc46a, viajero('china', 'panda'), { k: 1.35 }],
  ['delfin', 'Delfín', 'Acompaña a los barcos.', 0x2f9ac8, () => { const d = crearDelfin(), g = new THREE.Group(); d.rotation.set(-0.35, 0.95, 0, 'YXZ'); g.add(d); return { g, vivos: [t => { d.rotation.x = -0.35 + Math.sin(t * 1.6) * 0.12; }] }; }, { k: 1.25 }],
  ['arana', 'Araña', 'Teje en silencio.', 0x7a5a9a, () => { const g = new THREE.Group(); arana(g, 0x3a2342, 0xff4ab0); g.rotation.y = 0.4; const G = new THREE.Group(); G.add(g); return { g: G, vivos: [t => { g.position.y = Math.sin(t * 1.6) * 0.008; g.rotation.z = Math.sin(t * 2.3) * 0.05; }] }; }, { k: 1.3 }],
  ['zombi', 'Oveja zombi', 'Era una oveja como cualquiera.', 0x4a5a6a, bicho(() => ovejaZombi(() => 0.1)), { k: 1.15 }],
  // Raros
  ['orco', 'Guerrero orco', 'De los primeros en entrar a la batalla de Brugash.', 0x7a4a2a, guerrero('orcos'), { y: 0.66, k: 1.45 }],
  ['esqueleto', 'Esqueleto', 'Nekraal lo volvió a llamar.', 0x2a5a5a, guerrero('muertos'), { y: 0.7, k: 1.75 }],
  ['elfo', 'Arquero elfo', 'Desde Thalendir no falla ninguna.', 0x3f8a6a, guerrero('elfos'), { y: 0.53, k: 2.1 }],
  ['gladiador', 'Gladiador', 'El favorito del coliseo.', 0xc89a5a, viajero('roma', 'gladiador'), { y: 0.68, k: 1.6 }],
  ['leon', 'León', 'Ruge desde la arena de Valtoria.', 0xc8743a, viajero('roma', 'leon'), { k: 1.35 }],
  ['tigre', 'Tigre', 'Se esconde en las selvas de Indrala.', 0x3f8a4a, viajero('india', 'tigre'), { k: 1.3 }],
  ['jaguar', 'Jaguar', 'Sagrado para Ixara.', 0x2a7a6a, viajero('maya', 'jaguar'), { k: 1.3 }],
  ['unicornio', 'Unicornio', 'Solo se deja ver en Thalendir.', 0x9a7ae0, viajero('elfos', 'unicornio')],
  ['ballena', 'Ballena', 'Asoma lejos de la costa.', 0x3fa0d0, () => { const b = crearBallena(), g = new THREE.Group(), { cola } = b.userData.partes; b.rotation.set(-0.15, 0.85, 0, 'YXZ'); g.add(b); return { g, vivos: [t => { cola.rotation.x = Math.sin(t * 1.4) * 0.35; b.rotation.x = -0.15 + Math.sin(t * 0.8) * 0.06; }] }; }, { k: 1.4 }],
  ['dragon', 'Dragón', 'El que sobrevuela la isla y deja un reguero de fuego.', 0xd8702a, deAmenaza('dragon', 'dragon', 0.6), { k: 1.4 }],
  ['trol', 'Trol', 'Un garrote y pocas palabras.', 0x5a6a3a, viajero('orcos', 'trol', -0.75), { y: 0.62, k: 1.35 }],
  ['ent', 'Ent', 'Un árbol muy viejo que decidió caminar.', 0x4a9a6a, viajero('elfos', 'ent'), { y: 0.62, k: 1.3 }],
  ['anubis', 'Guardia de Anubis', 'Pesa los corazones de Anukar.', 0xc89a3a, viajero('egipto', 'anubis'), { y: 0.56, k: 1.9 }],
  ['parca', 'La Parca', 'Al final, siempre llega.', 0x4a3a78, viajero('muertos', 'parca'), { y: 0.64, k: 1.45 }],
  // Solo del administrador: no sale en cofres ni se crea (SOLO_ADMIN, en catalogo.js)
  ['tortuga', 'La gran tortuga', 'Lleva el mundo sobre el caparazón.', 0x7a58b8, granTortuga, { y: 0.52, k: 1.35, alto: 0.12 }],
];
export const RETRATOS = LISTA.map(([id, nombre, nota, fondo]) => ({ id: id.replace('-', ''), nombre, nota, fondo }));

// La figura centrada en su foco, de tamaño parecido para todas. y: a qué altura mira el retrato (0 a 1). k: cuánto se acerca. alto: ángulo de la cámara.
export function crearRetrato(id) {
  const [, , , , hacer, { y = 0.5, k = 1, alto = 0.2 } = {}] = LISTA.find(x => x[0].replace('-', '') === id), o = hacer(), g = new THREE.Group();
  for (const f of o.vivos) f(0);
  o.g.updateMatrixWorld(true);
  const caja = new THREE.Box3(); (o.solo || o.g).traverseVisible(m => { if (m.isMesh) caja.expandByObject(m); });
  const s = caja.getSize(new THREE.Vector3()), c = caja.getCenter(new THREE.Vector3()), r = Math.max(Math.hypot(s.x, s.z) * 0.42, s.y * 0.5);
  o.g.position.sub(new THREE.Vector3(c.x, caja.min.y, c.z));
  const e = new THREE.Group(); e.add(o.g); e.scale.setScalar(1 / r); g.add(e);
  g.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  return { g, vivos: o.vivos, altura: s.y / r, foco: s.y / r * y, k, alto };
}

let taller = null;
// Saca la imagen plana de un retrato, de lado por lado.
export function fotoRetrato(id, lado = 256) {
  if (!taller) {
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), escena = new THREE.Scene(), sol = new THREE.DirectionalLight(0xfff0d6, 2.7), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
    r.shadowMap.enabled = true; sol.position.set(2.5, 4, 4); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -0.002; Object.assign(sol.shadow.camera, { left: -2, right: 2, top: 3, bottom: -2, near: 0.5, far: 14 });
    escena.add(sol, sol.target, new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1.55)); taller = { r, escena, cam, sol };
  }
  const { r, escena, cam } = taller, o = crearRetrato(id), d = RETRATOS.find(x => x.id === id), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 256;
  const f = new THREE.Color(d.fondo), claro = f.clone().lerp(new THREE.Color(0xffffff), 0.45), osc = f.clone().multiplyScalar(0.55), q = x.createRadialGradient(128, 110, 10, 128, 128, 185);
  q.addColorStop(0, claro.getStyle()); q.addColorStop(0.55, f.getStyle()); q.addColorStop(1, osc.getStyle()); x.fillStyle = q; x.fillRect(0, 0, 256, 256);
  escena.background = new THREE.CanvasTexture(c); escena.background.colorSpace = THREE.SRGBColorSpace;
  for (const v of o.vivos) v(1.1);
  escena.add(o.g); r.setSize(lado, lado, false);
  const lejos = 1.22 / o.k / Math.tan(cam.fov * Math.PI / 360);
  cam.position.set(0, o.foco + Math.sin(o.alto) * lejos, Math.cos(o.alto) * lejos); cam.lookAt(0, o.foco, 0);
  r.render(escena, cam); o.g.removeFromParent(); escena.background.dispose();
  return r.domElement.toDataURL('image/webp', 0.9);
}
