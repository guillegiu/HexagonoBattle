// Escena de presentación de los no-muertos, con modelos esculpidos. Sigue la ilustración /facciones/muertos.jpeg.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { cargarModelo, matHorneado, GLSL_RUIDO } from './horneado.js';

const azar = semilla => { let s = semilla; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const VERDE = 0x2bf08a;
let halo = null;
function texturaHalo() {
  if (halo) return halo;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [a, b] of [[0, 1], [0.12, 0.55], [0.3, 0.2], [0.6, 0.05], [1, 0]]) g.addColorStop(a, `rgba(255,255,255,${b})`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (halo = new THREE.CanvasTexture(c));
}

// Entorno para los reflejos: cielo pálido, tierra oscura, un ventanal cálido y el resplandor verde de la torre.
export function entorno(r) {
  const e = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), c = [], p = g.attributes.position, q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; q.setRGB(0.62, 0.74, 0.78).lerp(new THREE.Color(0.28, 0.38, 0.48), Math.max(0, y)); if (y < 0) q.setRGB(0.10, 0.10, 0.08); c.push(q.r, q.g, q.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  e.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const luz = (color, f, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(f), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  luz(0xffe6bf, 13, -5, 6, 5, 4, 3); luz(0xffffff, 5, 2, 8, 1, 5, 2); luz(VERDE, 5, 7, 2, -4, 3, 6); luz(0xbfdcff, 3, -7, 2, -4, 2, 6);
  const pm = new THREE.PMREMGenerator(r), t = pm.fromScene(e, 0.03).texture; pm.dispose();
  return t;
}

// Paño que ondea, con el borde hecho jirones. forma(u, v, t) => [x, y, z]
function pano(k, padre, { nx = 44, ny = 36, forma, color, semilla = 1, roto = 0.16, agujeros = 5, dibujo, tex = [4, 5], cada = 1 }) {
  const g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, uv = g.attributes.uv, des = new THREE.BufferAttribute(new Float32Array(p.count * 2).fill(0.5), 2), W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), r = azar(semilla * 97 + 5);
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); if (dibujo) dibujo(x, W, H, r);
  // Jirones: triángulos y tajos que se comen el borde de abajo.
  x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(0, H);
  let px = 0; while (px < W) { const a = 10 + r() * 34, h = H * roto * (0.15 + r() * r() * 1.5); x.lineTo(px + a * 0.35, H - h * 0.55); x.lineTo(px + a * 0.5, H - h); x.lineTo(px + a * 0.62, H - h * 0.4); px += a; x.lineTo(px, H - r() * 8); } x.lineTo(W, H); x.fill();
  for (let i = 0; i < agujeros; i++) { const ax = W * (0.12 + r() * 0.76), ay = H * (0.55 + r() * 0.33), s = 5 + r() * 13; x.beginPath(); for (let j = 0; j < 8; j++) { const a = j * 0.785, l = s * (0.45 + r() * 0.8); x.lineTo(ax + Math.cos(a) * l * 0.7, ay + Math.sin(a) * l * 1.4); } x.fill(); }
  for (const s of [0, 1]) { x.beginPath(); x.moveTo(s * W, 0); for (let y = 0; y <= H; y += 16) x.lineTo(s * W + (s ? -1 : 1) * r() * 9 * (0.3 + y / H), y); x.lineTo(s * W, H); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = matHorneado('tela', { tinte: color, map: t, alphaTest: 0.5, side: THREE.DoubleSide, sinDatos: 'uv', escala: tex[0] / 4 });
  g.setAttribute('desgaste', des);
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; padre.add(o);
  k.vivos.push(tt => { for (let i = 0; i < p.count; i++) { const [a, b, d, s = 0.85] = forma(uv.getX(i) * 2 - 1, 1 - uv.getY(i), tt); p.setXYZ(i, a, b, d); des.setX(i, s); } des.needsUpdate = true; p.needsUpdate = true; g.computeVertexNormals(); });
  return o;
}

export function materiales() {
  return {
    hueso: matHorneado('hueso'), hueso2: matHorneado('hueso', { escala: 0.235 }),
    acero: matHorneado('acero', { side: THREE.DoubleSide }), casco: matHorneado('acero', { escala: 0.235, oxidado: 0.015, side: THREE.DoubleSide }), hoja: matHorneado('acero', { oxidado: -0.07 }), oro: matHorneado('acero', { oxidado: -0.05, color: 0xf0b468 }),
    madera: matHorneado('madera'), cuero: matHorneado('cuero', { side: THREE.DoubleSide }), bufanda: matHorneado('tela', { tinte: 0x5e1420 }), capucha: matHorneado('tela', { tinte: 0x4d1220, escala: 0.235, side: THREE.DoubleSide }),
    ojo: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 3.4, 1.6) }),
  };
}
const malla = (g, geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const grupo = (padre, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
// Grupo que gira alrededor de un punto, con las piezas en coordenadas del cuerpo.
const pivote = (padre, [x, y, z]) => { const a = grupo(padre, x, y, z), b = grupo(a, -x, -y, -z); a.dentro = b; return a; };

function cabeza(k, G, m, padre, { casco = true, brillo = 1, fase = 0 } = {}) {
  const c = grupo(padre, 0, 1.69, 0.015); c.scale.setScalar(0.235);
  malla(c, G.craneo, m.hueso2); malla(c, G.dientesA, m.hueso2);
  const j = pivote(c, [0, -0.13, -0.035]); malla(j.dentro, G.mandibula, m.hueso2); malla(j.dentro, G.dientesB, m.hueso2);
  if (casco) { malla(c, G.casco, m.casco); malla(c, G.remaches, m.casco); malla(c, G.pinchosCasco, m.casco); } else malla(c, G.capucha, m.capucha);
  const ojos = [];
  for (const s of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 14), m.ojo); o.position.set(s * 0.146, -0.035, 0.2); c.add(o);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaHalo(), color: VERDE, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 * brillo })); h.position.set(s * 0.146, -0.035, 0.3); h.scale.setScalar(0.11); c.add(h); ojos.push(h);
  }
  const ls = [-1, 1].map(s => { const l = new THREE.PointLight(VERDE, 0, 0, 2); l.position.set(s * 0.146, -0.035, 0.27); c.add(l); return l; });
  k.vivos.push(t => { const f = 0.8 + 0.2 * Math.sin(t * 2.1 + fase) + 0.08 * Math.sin(t * 9.7 + fase); for (const h of ojos) h.material.opacity = 0.5 * f * brillo; for (const l of ls) l.intensity = 0.0022 * f * brillo; j.rotation.x = 0.03 + 0.04 * Math.max(0, Math.sin(t * 0.8 + fase)); });
  return c;
}

export function caballero(k, G, m, padre) {
  const h = grupo(padre), torso = pivote(h, [0, 1.0, 0]), T = torso.dentro;
  for (const [n, q] of [['pelvis', 'hueso'], ['pierna', 'hueso'], ['cinturon', 'cuero'], ['hebilla', 'oro'], ['faldares', 'acero']]) malla(h, G[n], m[q]);
  for (const [n, q] of [['columna', 'hueso'], ['costillas', 'hueso'], ['esternon', 'hueso'], ['bufanda', 'bufanda']]) malla(T, G[n], m[q]);
  for (const s of [1, -1]) { const e = grupo(T); e.scale.x = s; malla(e, G.hombrera, m.acero); malla(e, G.pinchosHombro, m.hoja); malla(e, G.remachesHombro, m.oro); }
  const med = (x, conCraneo) => { const g = grupo(T, x, 1.462, 0.158); g.rotation.set(-0.15, x * 1.6, 0); malla(g, G.medalla, m.oro); if (conCraneo) { const c = grupo(g, 0, 0.002, 0.001); c.scale.setScalar(0.044); malla(c, G.craneo, m.hueso); malla(c, G.mandibula, m.hueso); } };
  med(-0.15, true); med(0.152, false);
  const cab = cabeza(k, G, m, T);
  const der = pivote(T, [-0.245, 1.47, 0]); malla(der.dentro, G.brazoDer, m.hueso); malla(der.dentro, G.brazalDer, m.acero);
  const izq = pivote(T, [0.245, 1.47, 0]); malla(izq.dentro, G.brazoIzq, m.hueso); malla(izq.dentro, G.brazalIzq, m.acero);
  // Espada en la mano derecha.
  const hoja = new THREE.Vector3(0.72, -0.6, 0.34).normalize(), M = new THREE.Vector3(-0.315, 0.985, 0.13), f = M.clone().sub(new THREE.Vector3(-0.375, 1.195, -0.05)).normalize(), y = f.clone().addScaledVector(hoja, -f.dot(hoja)).normalize(), z = new THREE.Vector3().crossVectors(hoja, y);
  const esp = grupo(der.dentro), B = new THREE.Matrix4().makeBasis(hoja, y, z); esp.setRotationFromMatrix(B); esp.position.copy(new THREE.Vector3(0.012, 0.122, -0.032).applyMatrix4(B).add(M));
  const hj = malla(esp, G.hoja, m.hoja); hj.rotation.x = 0.9; const em = malla(esp, G.empunadura, m.oro); em.rotation.x = 0.9; malla(esp, G.mango, m.cuero);
  // Escudo apoyado adelante, con la otra mano encima.
  const esc = grupo(h, 0.5, 0.52, 0.31); esc.rotation.set(-0.06, 0.12, -0.03);
  for (const [n, q] of [['tabla', 'madera'], ['aro', 'oro'], ['huesosEscudo', 'hueso'], ['plato', 'acero'], ['remachesEscudo', 'acero']]) malla(esc, G[n], m[q]);
  const ce = grupo(esc, 0, 0.005, 0.045); ce.scale.setScalar(0.19); malla(ce, G.craneo, m.hueso2); malla(ce, G.dientesA, m.hueso2); malla(ce, G.mandibula, m.hueso2); malla(ce, G.dientesB, m.hueso2);
  // Capa al viento y faldón.
  pano(k, h, { nx: 64, ny: 48, color: 0x5a1220, semilla: 3, roto: 0.15, agujeros: 7, tex: [5, 5], forma: (u, v, t) => {
    const w = Math.pow(v, 1.45), q = 0.5 + 0.5 * Math.sin(t * 0.9), rafaga = 0.62 + 0.10 * Math.sin(t * 1.1 - v * 1.6), pl = u * 8.5 - v * 1.4 + Math.sin(v * 4 - t * 1.3) * 0.4;
    return [u * (0.21 + 0.36 * v) - w * rafaga * (0.80 - u * 0.30), 1.53 - 0.03 * u * u - v * 1.36 + w * (0.20 - u * 0.22) * rafaga + Math.sin(t * 1.7 - v * 4 + u * 2) * 0.02 * v, -0.135 - 0.05 * Math.cos(u * 1.4) - 0.16 * v + Math.cos(pl) * (0.022 + 0.062 * v) + Math.cos(pl * 1.9 + 1) * 0.016 * v + q * 0.02 * v, 0.52 + 0.42 * Math.cos(pl) * Math.min(1, v * 3)];
  } });
  const falda = (x0, w, l, z0, color, s, ab = 0) => pano(k, h, { nx: 22, ny: 24, color, semilla: s, roto: 0.3, agujeros: 3, tex: [2, 3], forma: (u, v, t) => { const a = (x0 + u * w) , cx = Math.sin(a) * (0.165 + v * 0.045), cz = Math.cos(a) * (0.135 + v * 0.05) * z0; return [cx + Math.sin(t * 1.4 - v * 3 + a) * 0.018 * v - 0.03 * v * v, 0.985 - v * l, cz + Math.cos(u * 7 + v) * 0.012 * (0.3 + v) + ab * v, 0.6 + 0.35 * Math.cos(u * 7 + v)]; } });
  falda(0, 0.5, 0.52, 1, 0x64121f, 11, 0.02); falda(0.95, 0.6, 0.44, 0.96, 0x33241c, 12); falda(-0.95, 0.6, 0.46, 0.96, 0x33241c, 13); falda(3.14, 1.7, 0.5, 1, 0x2c1d18, 14);
  // Jirones de tela que asoman bajo las hombreras.
  for (const s of [-1, 1]) pano(k, T, { nx: 18, ny: 14, color: 0x33241c, semilla: 20 + s, roto: 0.55, agujeros: 1, tex: [1.5, 1], forma: (u, v, t) => { const a = u * 1.9; return [s * (0.27 + 0.045 * v + Math.cos(a) * (0.052 + v * 0.026)), 1.46 - v * 0.19, Math.sin(a) * (0.06 + v * 0.03) + Math.sin(t * 1.6 + u * 3) * 0.006 * v]; } });
  k.vivos.push(t => {
    const r = Math.sin(t * 1.15); torso.rotation.set(0.008 * r, 0.03 * Math.sin(t * 0.47), 0); torso.scale.y = 1 + 0.004 * r;
    cab.rotation.set(0.03 + 0.02 * Math.sin(t * 0.7), 0.16 + 0.12 * Math.sin(t * 0.41), 0.02 * Math.sin(t * 0.53)); der.rotation.set(0.02 * r, 0, 0.012 * Math.sin(t * 0.9));
  });
  return h;
}

// ---------- Portaestandarte y guardias
function emblema(x, W, H, r) {
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${90 + r() * 40},${65 + r() * 25},35,${r() * 0.09})`; const s = 5 + r() * 50; x.fillRect(r() * W, r() * H, s * 0.3, s); }
  const cx = W / 2, cy = H * 0.4, R = W * 0.27; x.fillStyle = x.strokeStyle = '#3a2a1c'; x.lineWidth = 11;
  for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(cx, cy, R, i * 0.785 + 0.16, i * 0.785 + 0.62); x.stroke(); const a = i * 0.785, u = Math.cos(a), v = Math.sin(a); x.beginPath(); x.moveTo(cx + u * R * 1.42, cy + v * R * 1.42); x.lineTo(cx + u * R * 0.88 - v * 13, cy + v * R * 0.88 + u * 13); x.lineTo(cx + u * R * 0.88 + v * 13, cy + v * R * 0.88 - u * 13); x.fill(); }
  x.beginPath(); x.ellipse(cx, cy - R * 0.12, R * 0.6, R * 0.54, 0, 0, 7); x.fill(); x.fillRect(cx - R * 0.33, cy + R * 0.18, R * 0.66, R * 0.5);
  x.fillStyle = '#efe6cf';
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * R * 0.08, cy + R * 0.06); x.lineTo(cx + s * R * 0.46, cy - R * 0.14); x.lineTo(cx + s * R * 0.42, cy + R * 0.12); x.lineTo(cx + s * R * 0.18, cy + R * 0.2); x.fill(); }
  x.beginPath(); x.moveTo(cx, cy + R * 0.18); x.lineTo(cx + 9, cy + R * 0.36); x.lineTo(cx - 9, cy + R * 0.36); x.fill();
  for (let i = -2; i <= 2; i++) x.fillRect(cx + i * R * 0.13 - 2, cy + R * 0.46, 5, R * 0.24);
}
function guardia(k, G, m, padre, x, y, z, giro, { casco = true, bandera = false, fase = 0 } = {}) {
  const h = grupo(padre, x, y, z); h.rotation.y = giro;
  for (const [n, q] of [['pelvis', 'hueso'], ['pierna', 'hueso'], ['cinturon', 'cuero'], ['faldares', 'acero'], ['columna', 'hueso'], ['costillas', 'hueso'], ['esternon', 'hueso'], ['bufanda', 'bufanda'], ['brazosAsta', 'hueso'], ['brazalesAsta', 'acero']]) malla(h, G[n], m[q]);
  for (const s of [1, -1]) { const e = grupo(h); e.scale.x = s; malla(e, G.hombrera, m.acero); }
  const c = cabeza(k, G, m, h, { casco, fase, brillo: 0.8 });
  k.vivos.push(t => { c.rotation.y = 0.12 * Math.sin(t * 0.37 + fase); });
  pano(k, h, { nx: 24, ny: 16, color: 0x3a1a1c, semilla: 40 + fase, roto: 0.4, agujeros: 2, tex: [2, 2], forma: (u, v, t) => { const a = u * Math.PI; return [Math.sin(a) * (0.17 + v * 0.05), 0.98 - v * 0.42, Math.cos(a) * (0.14 + v * 0.05) + Math.sin(t * 1.5 + u * 4 + fase) * 0.01 * v, 0.6 + 0.35 * Math.cos(u * 14)]; } });
  const palo = grupo(h, -0.2, 0, 0.27), alto = bandera ? 2.84 : 2.3;
  const p = malla(palo, new THREE.CylinderGeometry(0.015, 0.018, alto, 12), m.asta); p.position.y = alto / 2;
  if (!bandera) { const f = malla(palo, new THREE.ConeGeometry(0.036, 0.3, 4), m.pua); f.position.y = alto + 0.14; f.scale.z = 0.35; return h; }
  const b = malla(palo, new THREE.CylinderGeometry(0.014, 0.014, 0.86, 10), m.asta); b.rotation.z = Math.PI / 2; b.position.set(0, alto - 0.16, 0.02);
  for (const s of [-1, 1]) { const f = malla(palo, new THREE.ConeGeometry(0.03, 0.12, 4), m.pua); f.rotation.z = -s * Math.PI / 2; f.position.set(s * 0.48, alto - 0.16, 0.02); }
  const c2 = grupo(palo, 0, alto + 0.12, 0); c2.scale.setScalar(0.24); for (const n of ['craneo', 'dientesA', 'mandibula', 'dientesB']) malla(c2, G[n], m.hueso2);
  pano(k, palo, { nx: 34, ny: 40, color: 0xb9a888, semilla: 31, roto: 0.42, agujeros: 3, dibujo: emblema, tex: [4, 5], forma: (u, v, t) => { const w = v * v, o = Math.sin(t * 1.5 - v * 4.2 + u * 1.4); return [u * (0.37 - v * 0.035) - w * (0.13 + 0.04 * Math.sin(t * 0.9)), alto - 0.17 - 0.02 * (1 - u * u) * (1 - v) - v * 0.98 + w * 0.03, 0.035 + o * 0.055 * v + Math.cos(u * 7.5 + v * 1.5) * 0.02 * (0.35 + v), 0.8 + 0.18 * Math.cos(u * 7.5 + v * 1.5)]; } });
  return h;
}

// ---------- La ciudad
const suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bulto = (x, z, cx, cz, r, h) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
const CAMINO = new THREE.CatmullRomCurve3([[5.75, -36], [6.0, -31], [6.3, -26], [6.7, -22], [8.3, -18], [10.6, -14.5], [14, -10]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
const PUNTOS = CAMINO.getSpacedPoints(60);
const alCamino = (x, z) => { let d = 1e9; for (const p of PUNTOS) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); };
function altura(x, z) {
  const on = Math.sin(x * 0.31 + z * 0.17) * 0.25 + Math.sin(x * 0.13 - z * 0.23 + 2) * 0.35;
  const l = bulto(x, z, -10, -51, 9, 6.0) + bulto(x, z, 30, -60, 13, 8.5) + bulto(x, z, -30, -40, 14, 7) + bulto(x, z, 45, -45, 13, 7) + bulto(x, z, 8, -78, 26, 3.5) + suave(-70, -110, z) * 2;
  const plano = Math.max(1 - suave(1.4, 4, alCamino(x, z)), 1 - suave(6, 9, Math.hypot(x - 5.75, z + 42)), 1 - suave(3.5, 6, Math.hypot(x - 1.6, z + 31)));
  return -5 + (l + on) * (1 - plano * 0.93);
}
export function ciudad(k, G, T, m, escena) {
  const g = new THREE.PlaneGeometry(130, 104, 200, 170).rotateX(-Math.PI / 2).translate(6, 0, -58), p = g.attributes.position, des = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); p.setY(i, altura(x, z));
    des[i * 2] = 1; des[i * 2 + 1] = Math.max(1 - suave(1.1, 1.9, alCamino(x, z)), 1 - suave(4.8, 6.6, Math.hypot(x - 5.75, z + 42)), 1 - suave(3, 4.4, Math.hypot(x - 1.6, z + 31)));
  }
  g.setAttribute('desgaste', new THREE.BufferAttribute(des, 2)); g.computeVertexNormals();
  const suelo = new THREE.Mesh(g, m.suelo); suelo.receiveShadow = true; escena.add(suelo);
  const pon = (n, mat, x, z, giro = 0, s = 1, dy = 0) => { const o = malla(escena, G[n], mat); o.position.set(x, altura(x, z) + dy, z); o.rotation.y = giro; o.scale.setScalar(s); return o; };
  // Ciudadela con vitrales, calaveras y cristales.
  const C = grupo(escena, 5.75, -5 + 0.55, -42); C.scale.setScalar(1.3); C.rotation.y = -0.1;
  malla(C, G.ciudadela, m.oscura); malla(C, G.vitralesCiudadela, m.vitral).castShadow = false;
  const cal = (x, y, z, s, ry = 0) => { const c = malla(C, G.craneoLejos, m.huesoLejos); c.position.set(x, y, z); c.scale.setScalar(s); c.rotation.y = ry; };
  cal(0, 5.0, 1.32, 0.52); cal(0, 7.45, 1.28, 0.42); cal(0, 3.15, 2.52, 0.3);
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; cal(Math.sin(a) * 3.35, 3.0, Math.cos(a) * 3.35, 0.32, a); if (i !== 0) cal(Math.sin(i * Math.PI / 4) * 1.2, 7.42, Math.cos(i * Math.PI / 4) * 1.2, 0.3, i * Math.PI / 4); }
  const cri = (padre, x, y, z, s, vel, amp) => { const c = new THREE.Mesh(G.cristal, m.cristal); c.position.set(x, y, z); c.scale.setScalar(s); padre.add(c); const f = x * 3 + y; k.vivos.push(t => { c.rotation.y = t * vel + f; c.position.y = y + Math.sin(t * 0.9 + f) * amp; }); return c; };
  cri(C, 0, 9.7, 0, 0.92, 0.35, 0.1); cri(C, 0, 3.95, 1.75, 0.62, 0.25, 0.05);
  for (const [x, y, z, s] of [[-2.1, 7.3, 1, 0.3], [-2.0, 8.6, 0.5, 0.16], [1.9, 9.1, 0.6, 0.24], [2.1, 6.2, 1, 0.2], [-1.3, 9.9, 0.4, 0.13], [1.0, 10.7, 0, 0.12], [2.9, 8.0, 0.2, 0.13]]) cri(C, x, y, z, s, 0.8, 0.16);
  const luzV = (x, y, z, f, d) => { const l = new THREE.PointLight(VERDE, f, d, 1.8); l.position.set(x, y, z); C.add(l); k.vivos.push(t => { l.intensity = f * (0.85 + 0.15 * Math.sin(t * 1.7 + x * 3)); }); };
  luzV(0, 9.6, 0.2, 60, 14); luzV(0, 4.2, 2.9, 34, 9); luzV(0, 1.2, 4.6, 26, 9);
  // Faroles de fuego verde
  const llama = (x, y, z, s = 1) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaHalo(), color: new THREE.Color(0.35, 1.9, 1.0), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); o.position.set(x, y, z); escena.add(o); const f = x * 7 + z; k.vivos.push(t => { const q = 0.85 + 0.15 * Math.sin(t * 5 + f) + 0.08 * Math.sin(t * 11 + f); o.scale.set(s * q, s * 1.5 * q, 1); }); };
  for (const [x, z] of [[4.35, -36.1], [7.1, -36.0], [4.9, -25.2], [7.7, -25.2]]) llama(x, z > -30 ? -3.9 : -3.35, z, 0.75);

  const Pu = pon('puerta', m.gris, 6.3, -26, 0.06, 0.95, 0.5); for (const [x, y, s] of [[0, 2.75, 0.5], [-1.35, 1.75, 0.38], [1.35, 1.75, 0.38]]) { const c = malla(Pu, G.craneoLejos, m.huesoLejos); c.position.set(x, y, x ? 0.52 : 0.36); c.scale.setScalar(s); }
  for (const [x, z, a] of [[2.95, -26.3, 0.06], [0.1, -26.5, 0.04], [9.7, -25.5, -0.12], [12.6, -25.0, -0.2], [15.5, -24.2, -0.3]]) pon('muralla', m.gris, x, z, a, 1, 0.4);
  const cap = (x, z, a, s) => { const o = pon('capilla', m.gris, x, z, a, s, 0.2); const v = malla(o, G.vitralesCapilla, m.vitral); v.castShadow = false; };
  cap(15.2, -34, -0.75, 1.15); cap(-9.5, -51, 0.45, 1.0); cap(28.5, -58, -0.5, 1.1); cap(20.5, -44, -0.5, 0.8);
  for (const [n, x, z, a, s] of [['casa2', -1.7, -34.5, 0.9, 1], ['casa0', 1.0, -37, 0.4, 0.95], ['casa1', -3.6, -38, 0.8, 1], ['casa0', -0.6, -28.6, 1.2, 1.05], ['casa2', -3.4, -30, 0.3, 1], ['casa1', -5.5, -33.6, 0.5, 1.05], ['casa0', -6.5, -39, 1, 0.95], ['casa2', 12.3, -21.7, -0.55, 1.1], ['casa0', 14.6, -24.9, -0.9, 1.1], ['casa1', 17.4, -28.5, -0.6, 1.1], ['casa2', 18.5, -23.2, -0.35, 1.2], ['casa0', 11.6, -30.6, -0.2, 0.9], ['casa0', 13.5, -40, -0.6, 0.9], ['casa1', 17, -41, -0.4, 0.9], ['casa0', -1.4, -44, 0.3, 0.8], ['casa1', -4.5, -45, 0.6, 0.8], ['casa0', -7.2, -45.5, 0.4, 0.8], ['casa2', 23, -49, -0.6, 0.85], ['casa0', 26, -51, -0.8, 0.8], ['casa0', 22.6, -38, -0.6, 0.9], ['casa0', -11.5, -44, 0.6, 0.9]]) pon(n, (Math.round(x) & 1) ? m.gris : m.gris2, x, z, a, s, 0.15);
  // Acueducto al fondo, roto a la izquierda de la torre.
  const mod = []; for (let x = -8; x < 46; x += 3) if (x < -3 || x > -1) mod.push([x, -53 - Math.sin((x - 10) * 0.05) * 3, 0.05]);
  const inst = (geo, mat, lista, sombra = true) => { const o = new THREE.InstancedMesh(geo, mat, lista.length), M = new THREE.Object3D(); lista.forEach(([x, y, z, ry = 0, s = 1, rx = 0], i) => { M.position.set(x, y, z); M.rotation.set(rx, ry, 0); M.scale.setScalar(s); M.updateMatrix(); o.setMatrixAt(i, M.matrix); }); o.castShadow = sombra; o.receiveShadow = true; o.frustumCulled = false; escena.add(o); return o; };
  inst(G.acueducto, m.gris2, mod.map(([x, z]) => [x, -5.2, z, 0, 1.0]));
  const r = azar(41), en = (n, x0, x1, z0, z1, ok, s0, s1) => { const l = []; let i = 0; while (l.length < n && i++ < n * 30) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (ok(x, z)) l.push([x, altura(x, z), z, r() * 6.3, s0 + r() * (s1 - s0)]); } return l; };
  const libre = (x, z) => alCamino(x, z) > 2 && Math.hypot(x - 5.75, z + 42) > 7.5 && Math.hypot(x - 1.6, z + 31) > 4.6;
  const cerro = (x, z) => libre(x, z) && altura(x, z) > -3.6;
  inst(G.arbol0, m.corteza, [[10.2, -5, -19.6, 1, 0.95], [4.2, -5, -23.2, 2.2, 0.85], [11.2, -5, -28, 0.4, 0.9], [15.8, -5, -19.8, 2.9, 1.15], [21, -4.6, -30, 1.8, 1.2], ...en(24, -24, 38, -66, -30, cerro, 0.7, 1.2)]);
  inst(G.arbol1, m.corteza, [[2.6, -5, -21.8, 0.3, 0.8], [13.6, -5, -29, 1.4, 1.0], [-1.6, -5, -25, 0.8, 0.9], [9.3, -5, -35, 2, 0.85], ...en(22, -24, 38, -66, -30, cerro, 0.7, 1.2)]);
  inst(G.tumba0, m.gris2, [...en(46, 8.5, 22, -36, -17, (x, z) => libre(x, z) && Math.hypot(x - 15.2, z + 34) > 3, 0.8, 1.1), ...en(50, -20, 36, -62, -44, cerro, 0.9, 1.3)]);
  inst(G.tumba1, m.gris2, [...en(26, 8.5, 22, -36, -17, libre, 0.8, 1.1), ...en(30, -20, 36, -62, -44, cerro, 0.9, 1.3)]);
  inst(G.mata, m.mata, [...en(110, -14, 26, -48, -15, libre, 0.7, 1.5), ...en(60, -30, 45, -72, -48, libre, 1, 2.2)]);
  // Montañas
  for (const [z, h, color, s] of [[-125, 15, 0x55655f, 1], [-160, 25, 0x66787a, 2]]) { const q = new THREE.PlaneGeometry(330, h, 150, 1), a = q.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) { const x = a.getX(i); a.setY(i, h * (0.1 + 0.22 * Math.sin(x * 0.045 + s) + 0.12 * Math.sin(x * 0.11 + s * 3) + 0.05 * Math.sin(x * 0.31 + s) + 0.02 * Math.sin(x * 0.9))); } const o = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color })); o.position.set(6, h * 0.5 - 7, z); escena.add(o); }

  // Ejército que marcha por el camino, y otro formado en la plaza.
  const filas = 21, col = 5, n = filas * col, tun = i => (i * 7) % 5 === 0, H = [], U = []; for (let i = 0; i < n; i++) (tun(i) ? U : H).push(i);
  const im = (geo, mat, c) => { const o = new THREE.InstancedMesh(geo, mat, c); o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; escena.add(o); return o; };
  const a = im(T.miniHueso, m.huesoLejos, H.length), b = im(T.miniTunica, m.tunica, U.length), pd = im(T.miniPierna, m.huesoLejos, n * 2), M = new THREE.Object3D(), L = CAMINO.getLength(), q = new THREE.Vector3(), d = new THREE.Vector3(), ESC = 0.62;
  M.rotation.order = 'YXZ';
  k.vivos.push(t => {
    let ih = 0, iu = 0;
    for (let i = 0; i < n; i++) {
      const f = Math.floor(i / col), c = i % col - 2, u = (((f + (c & 1) * 0.12) / filas + t * 0.011) % 1) * 0.86 + 0.14; CAMINO.getPointAt(u, q); CAMINO.getTangentAt(u, d);
      const x = q.x - d.z * c * 0.44, z = q.z + d.x * c * 0.44, paso = t * 4.1 + (f % 2) * 0.35 + c * 0.1, giro = Math.atan2(d.x, d.z);
      M.position.set(x, altura(x, z) + Math.abs(Math.sin(paso)) * 0.022, z); M.rotation.set(0, giro, Math.sin(paso) * 0.03); M.scale.setScalar(ESC); M.updateMatrix(); if (tun(i)) b.setMatrixAt(iu++, M.matrix); else a.setMatrixAt(ih++, M.matrix);
      for (const s of [0, 1]) { const g2 = Math.sin(paso + s * Math.PI) * 0.42, y = altura(x, z) + 0.93 * ESC; M.position.set(x - (s ? Math.cos(giro) * 0.2 * ESC : 0), y, z + (s ? Math.sin(giro) * 0.2 * ESC : 0)); M.rotation.set(g2, giro, 0); M.updateMatrix(); M.matrix.multiply(BAJA); pd.setMatrixAt(i * 2 + s, M.matrix); }
    }
    a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = pd.instanceMatrix.needsUpdate = true;
  });
  const form = []; for (let i = 0; i < 10; i++) for (let j = 0; j < 13; j++) form.push([-0.6 + j * 0.42, altura(-0.6 + j * 0.42, -29.4 - i * 0.5), -29.4 - i * 0.5, 0.35, 0.6]);
  inst(T.miniHueso, m.huesoLejos, form, false);
  // Energía: cintas que salen del cristal, abrazan la torre y se pierden en el cielo.
  const cinta = (pts, ancho, fase, claro) => {
    const cur = new THREE.CatmullRomCurve3(pts.map(v => new THREE.Vector3(...v))), N = 180, ge = new THREE.PlaneGeometry(1, 1, N, 6), po = ge.attributes.position, P = cur.getSpacedPoints(N), v = new THREE.Vector3(), t1 = new THREE.Vector3(), cam = new THREE.Vector3(-4, -2, 40);
    for (let i = 0; i <= N; i++) { t1.copy(P[Math.min(N, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); v.crossVectors(t1, cam).normalize(); const u = i / N, w = ancho * (0.25 + 0.75 * suave(0, 0.35, u)) * (1 + 0.9 * suave(0.6, 1, u)) * (0.75 + 0.25 * Math.sin(u * 17 + fase)); for (let j = 0; j <= 6; j++) { const o = P[i].clone().addScaledVector(v, (j / 6 - 0.5) * w); po.setXYZ(j * (N + 1) + i, o.x, o.y, o.z); } }
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, fase: { value: fase }, claro: { value: claro } },
      vertexShader: 'varying vec2 vU; uniform float t, fase; void main(){ vU = uv; vec3 p = position; p.y += sin(uv.x*9. - t*1.1 + fase)*.13*uv.x; p.x += cos(uv.x*7. - t*.9 + fase)*.12*uv.x; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: `varying vec2 vU; uniform float t, fase, claro; ${GLSL_RUIDO} void main(){ float x = vU.x, y = vU.y*2.-1.; float n = fb(vec3(x*7. - t*.28 + fase, y*1.3 + sin(x*11.-t*.6)*.4, t*.10+fase)), hilo = pow(1.-abs(sin((y*1.3 + n*2.2 + x*3.)*3.1416)), 5.);
        float borde = 1.-smoothstep(.25,1.,abs(y)+(n-.5)*.9), a = borde*(.45+hilo*.95)*smoothstep(0.,.04,x)*(1.-smoothstep(.72,1.,x)*.8); vec3 c = mix(vec3(.02,.42,.20), vec3(.30,1.7,.85), hilo*.85+claro); gl_FragColor = vec4(c, clamp(a,0.,.92)); }` });
    const o = new THREE.Mesh(ge, mat); o.frustumCulled = false; o.renderOrder = 5; C.add(o); k.vivos.push(t => { mat.uniforms.t.value = t; });
  };
  const esp = (n, y0, y1, a0, vueltas, r0, r1) => { const l = []; for (let i = 0; i <= n; i++) { const u = i / n, an = a0 + u * vueltas * Math.PI * 2, ra = r0 + (r1 - r0) * u; l.push([Math.sin(an) * ra, y0 + (y1 - y0) * u, Math.cos(an) * ra]); } return l; };
  cinta([...esp(14, 4.0, 8.0, 0.2, 1.2, 1.7, 1.75), [-3.2, 9.2, 1], [-5.0, 10.5, 1], [-6.2, 12.2, 0], [-9, 14, 0]], 1.5, 0, 0.1);
  cinta([...esp(14, 3.6, 7.2, 3.4, 1.35, 1.6, 1.9), [2.6, 8.2, 1.4], [4.6, 9.4, 1], [6.0, 11.2, 0], [9, 13.6, 0]], 1.6, 2.6, 0.05);
  cinta([[0, 8.8, 0], [-0.7, 9.8, 0.9], [0.6, 10.7, 0.8], [1.2, 11.9, 0], [0.4, 13.5, 0]], 0.9, 5, 0.25);
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaHalo(), color: 0x37e08c, transparent: true, opacity: 0.22, depthWrite: false })); aura.position.set(0, 9.2, -1.5); aura.scale.setScalar(12); C.add(aura);
  // Niebla baja
  for (const [x, y, z, s, v] of [[-3, -3.6, -47, 20, 0.3], [16, -3.4, -50, 24, -0.25], [6, -4.4, -37, 11, 0.2], [26, -1, -64, 34, 0.3], [-14, -1, -62, 32, -0.3]]) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaHalo(), color: 0xb9cbc8, transparent: true, opacity: 0.42, depthWrite: false, fog: false })); o.scale.set(s, s * 0.22, 1); escena.add(o); k.vivos.push(t => o.position.set(x + Math.sin(t * 0.07 * v * 3) * 3, y, z)); }
}
const BAJA = new THREE.Matrix4().makeTranslation(-0.1, -0.93, 0);

// ---------- Terraza
function terraza(G, m, esc) {
  const V = [[-3.6, -13], [-1.05, -1.6], [0.56, -0.5], [1.3, 0.62], [2.15, 2.3]];
  // Las losas se recortan contra el borde de la terraza.
  const adentro = (x, z) => { for (let i = 0; i < V.length - 1; i++) { const [a, b] = V[i], [c, d] = V[i + 1]; if (z >= b && z <= d) return x < a + (c - a) * (z - b) / (d - b) + 0.04; } return z > 2; };
  const p0 = G.losas.attributes.position, I0 = G.losas.index.array, M = new THREE.Matrix4(), v = new THREE.Vector3();
  for (let i = -3; i < 2; i++) for (let j = -5; j < 2; j++) {
    M.makeRotationY(((i * 3 + j) & 3) * Math.PI / 2).setPosition(i * 3 + 1.2, 0, j * 3 + 0.5);
    const ok = new Uint8Array(p0.count), I = []; for (let q = 0; q < p0.count; q++) { v.fromBufferAttribute(p0, q).applyMatrix4(M); ok[q] = adentro(v.x, v.z) ? 1 : 0; }
    for (let q = 0; q < I0.length; q += 3) if (ok[I0[q]] && ok[I0[q + 1]] && ok[I0[q + 2]]) I.push(I0[q], I0[q + 1], I0[q + 2]);
    if (!I.length) continue;
    const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'desgaste']) g.setAttribute(n, G.losas.attributes[n]); g.setIndex(I);
    const o = malla(esc, g, m.losa); o.castShadow = false; o.applyMatrix4(M);
  }
  const tramo = (x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), n = Math.max(1, Math.round((L - 0.36) / 0.9)), s = (L - 0.36) / n / 0.9, a = -Math.atan2(dz, dx); for (let i = 0; i < n; i++) { const o = malla(esc, G.baranda, m.clara); o.scale.y = 0.9; const u = (0.18 + (i + 0.5) * s * 0.9) / L; o.position.set(x0 + dx * u, 0, z0 + dz * u); o.rotation.y = a; o.scale.x = s; } };
  const ped = (x, z, a) => { const o = malla(esc, G.pedestal, m.clara); o.position.set(x, 0, z); o.scale.y = 0.92; o.rotation.y = a; for (let i = 0; i < 4; i++) { const c = malla(o, G.craneoLejos, m.huesoPiedra); c.scale.setScalar(0.2); c.rotation.y = i * Math.PI / 2; c.position.set(Math.sin(c.rotation.y) * 0.12, 0.47, Math.cos(c.rotation.y) * 0.12); } };
  for (let i = 0; i < V.length - 1; i++) tramo(...V[i], ...V[i + 1]);
  V.slice(1, 4).forEach(([x, z], i) => ped(x, z, [0.2, -0.78, -1.0][i]));
}

export async function crearMuertos(r) {
  const [H, T, C] = await Promise.all(['heroe', 'tropa', 'ciudad'].map(n => cargarModelo(`/modelos/muertos-${n}.bin`)));
  const k = { vivos: [] }, m = materiales(), P = (tinte, o) => matHorneado('piedra', { tinte, ...o });
  Object.assign(m, {
    oscura: P(0x1f2527, { grano: 1.3, ladrillo: 0.55, musgo: 0.25 }), gris: P(0x5f6361, { grano: 1.6, ladrillo: 0.75, musgo: 0.7 }), gris2: P(0x6d7069, { grano: 1.6, ladrillo: 0.7, musgo: 0.8 }),
    clara: P(0x6f716d, { grano: 7, musgo: 0.9 }), losa: P(0x6a6964, { grano: 5, musgo: 0.35 }), huesoPiedra: P(0x8b897f, { grano: 7 }), huesoLejos: matHorneado('hueso', { escala: 0.35, relieve: 0.6 }), tunica: matHorneado('tela', { tinte: 0x3d2350, escala: 0.5 }),
    suelo: matHorneado('suelo'), corteza: matHorneado('corteza'), mata: matHorneado('suelo', { color: 0x9db27a }), asta: matHorneado('corteza', { sinDatos: true, escala: 2, color: 0xffd8b0 }), pua: matHorneado('acero', { sinDatos: true }),
    vitral: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 2.3, 1.0) }), cristal: new THREE.MeshStandardMaterial({ color: 0x1fae66, emissive: 0x19e07c, emissiveIntensity: 1.5, roughness: 0.08, metalness: 0, flatShading: true, envMapIntensity: 1.6 }),
  });
  const env = entorno(r), lejos = new THREE.Scene(), cerca = new THREE.Scene();
  // Fondo: dos escenas, para que cada una tenga sus propias luces y sombras.
  lejos.environment = cerca.environment = env; lejos.environmentIntensity = 0.5; cerca.environmentIntensity = 0.62; lejos.fog = new THREE.FogExp2(0xb0c4c9, 0.0085);
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float t; ${GLSL_RUIDO} void main(){ vec3 v = normalize(d); float h = max(v.y,0.); vec3 c = mix(vec3(.68,.78,.80), vec3(.27,.42,.54), smoothstep(0.,.42,h)); vec2 q = v.xz/(h+.22); float n = fb(vec3(q.x*1.3+t*.012, q.y*2.6, 2.)), n2 = fb(vec3(q.x*4.+t*.02, q.y*7., 5.)); c = mix(c, vec3(.93,.95,.93), smoothstep(.42,.72,n*.75+n2*.25)*.75*smoothstep(0.,.10,h)); gl_FragColor = vec4(c,1.); }` }));
  lejos.add(cielo); k.vivos.push(t => { cielo.material.uniforms.t.value = t; });
  const sol = new THREE.DirectionalLight(0xffdca6, 4.6); sol.position.set(-16, 26, -12); sol.target.position.set(6, -5, -36); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 24, bottom: -24, near: 1, far: 90 }); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.04; sol.shadow.autoUpdate = false; sol.shadow.needsUpdate = true; lejos.add(sol, sol.target);
  const key = new THREE.DirectionalLight(0xffe2ba, 3.3); key.position.set(-2.6, 4.4, 3.0); key.target.position.set(0, 0.9, -0.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -2.9, right: 2.6, top: 2.3, bottom: -2.3, near: 0.5, far: 14 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.008; cerca.add(key, key.target);
  const contra = new THREE.DirectionalLight(0x62f0ae, 1.15); contra.position.set(4, 2.4, -4); cerca.add(contra);
  ciudad(k, C, T, m, lejos); terraza(C, m, cerca);
  caballero(k, H, m, cerca);
  guardia(k, T, m, cerca, -1.42, -0.12, -2.75, 0.42, { casco: false, bandera: true, fase: 1 });
  guardia(k, T, m, cerca, -2.55, -0.1, -3.5, 0.5, { fase: 2 }); guardia(k, T, m, cerca, -2.45, -0.1, -5.4, 0.45, { fase: 3 }); guardia(k, T, m, cerca, -3.35, -0.1, -5.0, 0.45, { fase: 4 });
  const ig = malla(cerca, C.capilla, P(0x74766f, { grano: 2.2, ladrillo: 0.7, musgo: 0.5 })); ig.position.set(-5.7, 0.3, -7.6); ig.rotation.y = 1.0; ig.scale.setScalar(1.55);
  const cam = new THREE.PerspectiveCamera(28, 16 / 9, 0.1, 700);
  return { k, lejos, cerca, cam, env, sol,
    mover(t) { for (const f of k.vivos) f(t); const a = t * 0.13; cam.position.set(0.72 + Math.sin(a) * 0.16, 1.56 + Math.sin(a * 0.7 + 1) * 0.045, 4.25 + Math.cos(a * 0.8) * 0.06); cam.lookAt(0.78 + Math.sin(a) * 0.05, 1.31, 0); } };
}

// ---------- Puesta en pantalla
const ACABADO = { uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 u; void main(){ vec3 c = texture2D(tDiffuse,u).rgb; float l = dot(c,vec3(.3,.59,.11)); c = mix(vec3(l),c,1.16); c = mix(c, c*c*(3.-2.*c), .16); c += vec3(.012,.0,-.012)*smoothstep(.4,1.,l) + vec3(-.008,.004,.012)*(1.-smoothstep(0.,.4,l)); vec2 q = u-.5; c *= 1.-dot(q,q)*.45; gl_FragColor = vec4(c,1.); }' };
let activa = null;
function liberar(a) {
  a.fin = true; cancelAnimationFrame(a.id); if (activa === a) activa = null;
  if (!a.r) return;
  if (a.e) for (const s of [a.e.lejos, a.e.cerca]) s.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && o.material.map !== halo) o.material.map.dispose(); o.material.dispose(); } if (o.isInstancedMesh || (o.shadow && o.shadow.map)) o.dispose(); });
  if (a.e) a.e.env.dispose();
  if (a.comp) { for (const p of a.comp.passes) p.dispose && p.dispose(); a.comp.dispose(); }
  if (halo) halo.dispose();
  a.r.dispose(); a.r.forceContextLoss();
}
export function dibujarMuertos(t) {
  const a = activa; a.e.mover(t); a.comp.render();
  a.lienzo.getContext('2d').drawImage(a.r.domElement, 0, 0, a.lienzo.width, a.lienzo.height);
}
function medir(a, px) { a.px = px; const alto = Math.round(px * 9 / 16); a.r.setSize(px, alto, false); a.comp.setSize(px, alto); a.lienzo.width = px; a.lienzo.height = alto; }
// Anima la escena en ese <canvas>, a 30 cuadros por segundo. Si el equipo no llega, baja la resolución. Libera todo cuando el lienzo sale de la página.
export async function ponerMuertos(canvas, ancho = 960) {
  const px = Math.round(Math.min(1440, ancho * Math.min(1.5, window.devicePixelRatio || 1)));
  if (activa) { activa.lienzo = canvas; canvas.width = activa.px || px; canvas.height = Math.round(canvas.width * 9 / 16); return; }
  const a = activa = { lienzo: canvas, fin: false, id: 0 };
  canvas.width = px; canvas.height = Math.round(px * 9 / 16);
  const x = canvas.getContext('2d'); x.fillStyle = '#e9dfc8'; x.font = `${Math.round(px / 45)}px system-ui`; x.textAlign = 'center'; x.fillText('Cargando la escena...', px / 2, px * 0.28);
  try {
    const r = a.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
    a.e = await crearMuertos(r);
    const { lejos, cerca, cam } = a.e;
    a.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(16, 9, { type: THREE.HalfFloatType, samples: 4 }));
    const p = new RenderPass(cerca, cam); p.clear = false;
    a.comp.addPass(new RenderPass(lejos, cam)); a.comp.addPass(p); a.comp.addPass(new UnrealBloomPass(new THREE.Vector2(16, 9), 0.32, 0.5, 1.45)); a.comp.addPass(new OutputPass()); a.comp.addPass(new ShaderPass(ACABADO));
    a.e.mover(0); await Promise.all([r.compileAsync(lejos, cam), r.compileAsync(cerca, cam)]);
    if (!a.lienzo.isConnected) return liberar(a);
    medir(a, px);
  } catch (err) {
    console.error(err); const l = a.lienzo; liberar(a);
    if (l.isConnected) { const y = l.getContext('2d'); y.clearRect(0, 0, l.width, l.height); y.fillText('No se pudo cargar la escena en este equipo.', l.width / 2, l.height / 2); }
    return;
  }
  const t0 = performance.now(); let ultimo = 0, lentos = 0;
  const paso = ahora => {
    if (a.fin) return;
    if (!a.lienzo.isConnected) return liberar(a);
    a.id = requestAnimationFrame(paso);
    const d = ahora - ultimo; if (d < 31) return;
    if (ultimo && document.visibilityState === 'visible') { lentos = d > 55 && d < 1000 ? lentos + 1 : Math.max(0, lentos - 1); if (lentos > 20 && a.px > 560) { medir(a, Math.round(a.px * 0.75)); lentos = 0; } }
    ultimo = ahora; dibujarMuertos((ahora - t0) / 1000);
  };
  a.id = requestAnimationFrame(paso);
}
