// Lo que comparten las escenas esculpidas: telas que ondean, luces, cielo, terreno, ejércitos y la puesta en pantalla.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { cargarModelo, matHorneado, GLSL_RUIDO } from './horneado.js';

export const azar = semilla => { let s = semilla; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
let halo = null;
export function texturaHalo() {
  if (halo) return halo;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [a, b] of [[0, 1], [0.12, 0.55], [0.3, 0.2], [0.6, 0.05], [1, 0]]) g.addColorStop(a, `rgba(255,255,255,${b})`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (halo = new THREE.CanvasTexture(c));
}

// Paño que ondea, con el borde hecho jirones. forma(u, v, t) => [x, y, z]
export function pano(k, padre, { nx = 44, ny = 36, forma, color, semilla = 1, roto = 0.16, agujeros = 5, dibujo, tex = [4, 5], limpia = false }) {
  const g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, uv = g.attributes.uv, des = new THREE.BufferAttribute(new Float32Array(p.count * 2).fill(0.5), 2), W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), r = azar(semilla * 97 + 5);
  const pinta = limpia && dibujo; x.fillStyle = pinta ? '#' + new THREE.Color(color).getHexString() : '#fff'; x.fillRect(0, 0, W, H); if (dibujo) dibujo(x, W, H, r);
  // Jirones: triángulos y tajos que se comen el borde de abajo.
  x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(0, H);
  let px = 0; while (roto && px < W) { const a = 10 + r() * 34, h = H * roto * (0.15 + r() * r() * 1.5); x.lineTo(px + a * 0.35, H - h * 0.55); x.lineTo(px + a * 0.5, H - h); x.lineTo(px + a * 0.62, H - h * 0.4); px += a; x.lineTo(px, H - r() * 8); } x.lineTo(W, H); x.fill();
  for (let i = 0; i < agujeros; i++) { const ax = W * (0.12 + r() * 0.76), ay = H * (0.55 + r() * 0.33), s = 5 + r() * 13; x.beginPath(); for (let j = 0; j < 8; j++) { const a = j * 0.785, l = s * (0.45 + r() * 0.8); x.lineTo(ax + Math.cos(a) * l * 0.7, ay + Math.sin(a) * l * 1.4); } x.fill(); }
  if (!limpia) for (const s of [0, 1]) { x.beginPath(); x.moveTo(s * W, 0); for (let y = 0; y <= H; y += 16) x.lineTo(s * W + (s ? -1 : 1) * r() * 9 * (0.3 + y / H), y); x.lineTo(s * W, H); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = matHorneado(limpia ? 'pano' : 'tela', { tinte: pinta ? 0xffffff : color, map: t, alphaTest: 0.5, side: THREE.DoubleSide, sinDatos: 'uv', escala: tex[0] / 4 });
  g.setAttribute('desgaste', des);
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; padre.add(o);
  k.vivos.push(tt => { for (let i = 0; i < p.count; i++) { const [a, b, d, s = 0.85] = forma(uv.getX(i) * 2 - 1, 1 - uv.getY(i), tt); p.setXYZ(i, a, b, d); des.setX(i, s); } des.needsUpdate = true; p.needsUpdate = true; g.computeVertexNormals(); });
  return o;
}

export const malla = (g, geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
export const grupo = (padre, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
// Grupo que gira alrededor de un punto, con las piezas en coordenadas del cuerpo.
export const pivote = (padre, [x, y, z]) => { const a = grupo(padre, x, y, z), b = grupo(a, -x, -y, -z); a.dentro = b; return a; };

export const suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const bulto = (x, z, cx, cz, r, h) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
// ---------- Figuras
// Ojos de verdad: globo con iris pintado, que miran apenas hacia los lados. Van dentro del grupo de la cabeza.
export function ojos(k, padre, { iris = '#5a3a1e', fase = 0, mira = 0.1 } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), r = azar(7);
  x.fillStyle = '#d9cfc2'; x.fillRect(0, 0, 512, 256); const g = x.createRadialGradient(256, 128, 30, 256, 128, 110); g.addColorStop(0, 'rgba(255,250,240,.5)'); g.addColorStop(1, 'rgba(150,90,75,.55)'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  const q = new THREE.Color(iris), css = f => '#' + q.clone().multiplyScalar(f).getHexString(); x.save(); x.translate(256, 128); x.scale(1, 1);
  x.fillStyle = css(0.35); x.beginPath(); x.arc(0, 0, 40, 0, 7); x.fill(); x.fillStyle = css(1); x.beginPath(); x.arc(0, 0, 36, 0, 7); x.fill();
  for (let i = 0; i < 90; i++) { const a = r() * 6.3; x.strokeStyle = css(0.6 + r() * 1.3); x.lineWidth = 1.2; x.beginPath(); x.moveTo(Math.cos(a) * 13, Math.sin(a) * 13); x.lineTo(Math.cos(a) * 30, Math.sin(a) * 30); x.stroke(); }
  x.fillStyle = '#060404'; x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fill(); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.12, envMapIntensity: 0.9 }), geo = new THREE.SphereGeometry(0.08, 32, 20).rotateY(-Math.PI / 2), l = [];
  for (const s of [-1, 1]) { const o = new THREE.Mesh(geo, m); o.receiveShadow = true; o.position.set(s * 0.142, -0.03, 0.292); padre.add(o); l.push(o); }
  k.vivos.push(tt => { const a = Math.sin(tt * 0.6 + fase) + Math.sin(tt * 0.23 + fase * 2), b = mira * Math.max(-1, Math.min(1, a * 1.6)); for (const o of l) o.rotation.set(0.02, b, 0); });
}

// Arma una figura con las piezas horneadas. El nombre dice dónde va: b_ cadera, t_ torso, c_ cabeza, d_ brazo derecho, i_ brazo izquierdo.
// pref elige la figura ('' héroe, 'g' guardia...); mats da el material de cada pieza por su nombre.
export function figura(k, G, mats, padre, { pref = '', x = 0, y = 0, z = 0, giro = 0, escala = 1, iris, fase = 0, omite = [], vivo = 1, alto = 1.69, hombro = [0.245, 1.465, 0], mira = 0.16, cz = 0.015, cs = 0.235 } = {}) {
  const h = grupo(padre, x, y, z); h.rotation.y = giro; h.scale.setScalar(escala);
  const torso = pivote(h, [0, 1, 0]), T = torso.dentro, c = grupo(T, 0, alto, cz), d = pivote(T, [-hombro[0], hombro[1], hombro[2]]), i = pivote(T, hombro), donde = { b: h, t: T, c, d: d.dentro, i: i.dentro }; c.scale.setScalar(cs);
  for (const n of Object.keys(G)) { const q = /^([a-z]*)([btcdi])_(.+)$/.exec(n); if (!q || q[1] !== pref || omite.includes(q[3])) continue; const m = mats[q[3]]; if (!m) { console.warn('Falta el material de', n); continue; } malla(donde[q[2]], G[n], m); }
  if (iris) ojos(k, c, { iris, fase });
  k.vivos.push(t => { const r = Math.sin(t * 1.15 + fase) * vivo; torso.rotation.set(0.008 * r, 0.025 * Math.sin(t * 0.47 + fase) * vivo, 0); torso.scale.y = 1 + 0.004 * r; c.rotation.set(0.02 + 0.015 * Math.sin(t * 0.7 + fase), mira + 0.09 * Math.sin(t * 0.41 + fase) * vivo, 0.015 * Math.sin(t * 0.53 + fase)); d.rotation.set(0.015 * r, 0, 0.008 * Math.sin(t * 0.9 + fase) * vivo); });
  return { h, T, c, d: d.dentro, i: i.dentro };
}
// Capa que cuelga de los hombros y se abre al viento hacia la izquierda.
export function capa(k, h, { color, viento = 1, largo = 1.36, ancho = 1, y0 = 1.53, tex = [5, 5], roto = 0.012, dibujo, z0 = -0.135, semilla = 3 } = {}) {
  return pano(k, h, { nx: 64, ny: 48, color, semilla, roto, agujeros: 0, tex, dibujo, limpia: true, forma: (u, v, t) => {
    const w = Math.pow(v, 1.45), rafaga = (0.62 + 0.1 * Math.sin(t * 1.1 - v * 1.6)) * viento, pl = u * 8.5 - v * 1.4 + Math.sin(v * 4 - t * 1.3) * 0.4;
    return [(u * (0.21 + 0.36 * v)) * ancho - w * rafaga * (0.8 - u * 0.3), y0 - 0.03 * u * u - v * largo + w * (0.2 - u * 0.22) * rafaga + Math.sin(t * 1.7 - v * 4 + u * 2) * 0.02 * v, z0 - 0.05 * Math.cos(u * 1.4) - 0.16 * v + Math.cos(pl) * (0.022 + 0.062 * v) + Math.cos(pl * 1.9 + 1) * 0.016 * v, 0.68 + 0.3 * Math.cos(pl) * Math.min(1, v * 3)];
  } });
}
// Estandarte colgado de un travesaño en (0, alto): cae y ondea. Banderín: sujeto al asta por el costado.
export const estandarte = (k, p, { w = 0.37, l = 0.98, alto, color, dibujo, semilla = 31, z = 0.035, roto = 0.012 }) => pano(k, p, { nx: 34, ny: 40, color, semilla, roto, agujeros: 0, limpia: true, dibujo, tex: [4, 5], forma: (u, v, t) => { const q = v * v, o = Math.sin(t * 1.5 - v * 4.2 + u * 1.4 + semilla); return [u * w - q * (0.10 + 0.04 * Math.sin(t * 0.9)) * l, alto - 0.015 * (1 - u * u) * (1 - v) - v * l + q * 0.03, z + o * 0.055 * v * l + Math.cos(u * 7.5 + v * 1.5) * 0.02 * (0.35 + v), 0.82 + 0.16 * Math.cos(u * 7.5 + v * 1.5)]; } });
export const bandera = (k, p, { l = 0.6, h = 0.36, alto, color, dibujo, semilla = 5, lado = 1, nx = 26, ny = 10 }) => pano(k, p, { nx, ny, color, semilla, roto: 0, agujeros: 0, limpia: true, dibujo, tex: [4, 3], forma: (u, v, t) => { const s = (u + 1) / 2, o = Math.sin(t * 3.2 - s * 6 + semilla); return [lado * s * l, alto - v * h - s * s * l * 0.12 + o * 0.03 * s * l, o * 0.11 * s * l, 0.85 + 0.15 * Math.cos(t * 3.2 - s * 6 + semilla)]; } });
export const palo = (padre, m, alto, r = 0.016) => { const p = malla(padre, new THREE.CylinderGeometry(r * 0.9, r, alto, 12), m); p.position.y = alto / 2; return p; };
export const travesano = (padre, m, y, l, r = 0.013) => { const b = malla(padre, new THREE.CylinderGeometry(r, r, l, 10), m); b.rotation.z = Math.PI / 2; b.position.set(0, y, 0.02); return b; };

// Cielo, luces, terreno y montañas. Dos escenas (lejos: ciudad; cerca: terraza y héroe) con luces y sombras propias.
export function mundo(r, o) {
  const k = { vivos: [] }, lejos = new THREE.Scene(), cerca = new THREE.Scene(), C = v => new THREE.Color(v), v3 = c => `vec3(${C(c).toArray().map(v => v.toFixed(4)).join(',')})`;
  const env = (() => {
    const e = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), c = [], p = g.attributes.position, q = new THREE.Color(), bajo = C(o.cielo.bajo), alto = C(o.cielo.alto), tierra = C(o.env?.tierra ?? 0x5a4a36);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; if (y < 0) q.copy(tierra).multiplyScalar(0.55); else q.copy(bajo).lerp(alto, y); c.push(q.r, q.g, q.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); e.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const luz = (color, f, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(color).multiplyScalar(f), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    luz(0xffe6bf, 13, -5, 6, 5, 4, 3); luz(0xffffff, 5, 2, 8, 1, 5, 2); luz(o.env?.contra ?? 0xffd9a0, 4, 7, 2, -4, 3, 6); luz(0xbfdcff, 3, -7, 2, -4, 2, 6);
    const pm = new THREE.PMREMGenerator(r), t = pm.fromScene(e, 0.03).texture; pm.dispose(); return t;
  })();
  lejos.environment = cerca.environment = env; lejos.environmentIntensity = o.ambiente?.[0] ?? 0.55; cerca.environmentIntensity = o.ambiente?.[1] ?? 0.62; lejos.fog = new THREE.FogExp2(o.niebla[0], o.niebla[1]);
  const ds = new THREE.Vector3(...(o.cielo.sol ?? [0.6, 0.25, -1])).normalize();
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float t; ${GLSL_RUIDO} void main(){ vec3 v = normalize(d); float h = max(v.y,0.); vec3 c = mix(${v3(o.cielo.bajo)}, ${v3(o.cielo.alto)}, smoothstep(0.,.24,h)); float s = max(0.,dot(v,vec3(${ds.toArray().map(a => a.toFixed(3)).join(',')}))); c = mix(c, ${v3(o.cielo.brillo ?? 0xfff0d0)}, pow(s,${(o.cielo.foco ?? 6).toFixed(1)})*${(o.cielo.fuerza ?? 0.6).toFixed(2)});
      vec2 q = v.xz/(h+.22); float n = fb(vec3(q.x*1.1+t*.012, q.y*2.2, 2.)), n2 = fb(vec3(q.x*3.4+t*.02, q.y*6., 5.)); float nu = smoothstep(${(0.62 - (o.cielo.cant ?? 0.5) * 0.25).toFixed(3)},.74,n*.72+n2*.28)*smoothstep(.0,.10,h)*.85; c = mix(c, mix(${v3(o.cielo.nube ?? 0xffffff)}, ${v3(o.cielo.sombra ?? 0xd8dde2)}, smoothstep(.45,.75,n2)*.6), nu); c = max(vec3(0.), mix(vec3(dot(c,vec3(.3,.59,.11))), c, 1.4))*1.45; gl_FragColor = vec4(c,1.); }` }));
  lejos.add(cielo); k.vivos.push(t => { cielo.material.uniforms.t.value = t; });
  const dir = (es, color, f, pos, hacia, sm, cam, auto, bias, nb) => { const l = new THREE.DirectionalLight(color, f); l.position.set(...pos); l.target.position.set(...hacia); if (sm) { l.castShadow = true; l.shadow.mapSize.set(sm, sm); Object.assign(l.shadow.camera, cam); l.shadow.bias = bias; l.shadow.normalBias = nb; if (!auto) { l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; } } es.add(l, l.target); return l; };
  const S = o.sol ?? {}, K = o.clave ?? {};
  dir(lejos, S.color ?? 0xffe2b4, S.f ?? 4.2, S.pos ?? [-16, 26, -12], [6, -5, -36], 4096, { left: -30, right: 30, top: 26, bottom: -26, near: 1, far: 100 }, false, -0.0006, 0.04);
  dir(cerca, K.color ?? 0xffe6c4, K.f ?? 3.3, K.pos ?? [-2.6, 4.4, 3], [0, 0.9, -0.2], 2048, { left: -3.1, right: 2.7, top: 2.6, bottom: -2.5, near: 0.5, far: 14 }, true, -0.0004, 0.008);
  dir(cerca, o.contra?.color ?? 0xffd49a, o.contra?.f ?? 1.6, o.contra?.pos ?? [4, 2.4, -4], [0, 1, 0]);

  // Terreno: altura(x,z) y camino(x,z) entre 0 y 1.
  const alt = o.altura, gg = new THREE.PlaneGeometry(130, 104, 210, 176).rotateX(-Math.PI / 2).translate(6, 0, -58), gp = gg.attributes.position, des = new Float32Array(gp.count * 2);
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); gp.setY(i, alt(x, z)); des[i * 2] = 1; des[i * 2 + 1] = o.camino(x, z); }
  gg.setAttribute('desgaste', new THREE.BufferAttribute(des, 2)); gg.computeVertexNormals();
  const [pasto, seco, cam3, losas = 0, sec = 0.7] = o.suelo, suelo = new THREE.Mesh(gg, matHorneado('terreno', { tinte: pasto, tinte2: seco, tinte3: cam3, aj: [losas, sec, 0, 0] })); suelo.receiveShadow = true; lejos.add(suelo);
  for (const [z, h, color, s, base = 0.1, pico = 1] of o.montes ?? []) { const q = new THREE.PlaneGeometry(340, h, 170, 1), a = q.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) { const x = a.getX(i); a.setY(i, h * (base + 0.22 * Math.sin(x * 0.045 * pico + s) + 0.12 * Math.sin(x * 0.11 * pico + s * 3) + 0.05 * Math.sin(x * 0.31 + s) + 0.02 * Math.sin(x * 0.9))); } const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color, fog: false })); m.position.set(6, h * 0.5 - 7, z); lejos.add(m); }

  const pon = (geo, mat, x, z, giro = 0, s = 1, dy = 0) => { const m = malla(lejos, geo, mat); m.position.set(x, alt(x, z) + dy, z); m.rotation.y = giro; m.scale.setScalar(s); return m; };
  // Repite una o más piezas ([geo, mat] o lista de pares) en cada lugar [x, y, z, giro, escala].
  const inst = (pares, lista, sombra = true) => { if (!Array.isArray(pares[0])) pares = [pares]; const M = new THREE.Object3D(); return pares.map(([geo, mat]) => { const m = new THREE.InstancedMesh(geo, mat, lista.length); lista.forEach(([x, y, z, ry = 0, s = 1], i) => { M.position.set(x, y, z); M.rotation.set(0, ry, 0); M.scale.setScalar(s); M.updateMatrix(); m.setMatrixAt(i, M.matrix); }); m.castShadow = sombra; m.receiveShadow = true; m.frustumCulled = false; lejos.add(m); return m; }); };
  const rr = azar(o.semilla ?? 41), en = (n, x0, x1, z0, z1, ok, s0, s1) => { const l = []; let i = 0; while (l.length < n && i++ < n * 40) { const x = x0 + rr() * (x1 - x0), z = z0 + rr() * (z1 - z0); if (ok(x, z)) l.push([x, alt(x, z), z, rr() * 6.3, s0 + rr() * (s1 - s0)]); } return l; };
  const aqui = (...l) => l.map(([x, z, g = 0, s = 1, dy = 0]) => [x, alt(x, z) + dy, z, g, s]);
  const BAJA = new THREE.Matrix4().makeTranslation(-0.1, -0.93, 0);
  // Columna que marcha por una curva. cuerpo: pares [geo, mat]; pierna: [geo, mat].
  const marcha = (curva, cuerpo, pierna, { filas = 20, col = 5, esc = 0.62, desde = 0.14, vel = 0.011, sep = 0.44 } = {}) => {
    const n = filas * col, mk = (geo, mat, c) => { const m = new THREE.InstancedMesh(geo, mat, c); m.receiveShadow = true; m.frustumCulled = false; lejos.add(m); return m; }, cs = cuerpo.map(([a, b]) => mk(a, b, n)), pd = mk(pierna[0], pierna[1], n * 2), M = new THREE.Object3D(), q = new THREE.Vector3(), d = new THREE.Vector3(); M.rotation.order = 'YXZ';
    k.vivos.push(t => { for (let i = 0; i < n; i++) {
      const f = Math.floor(i / col), c = i % col - (col - 1) / 2, u = ((f / filas + t * vel) % 1) * (1 - desde) + desde; curva.getPointAt(u, q); curva.getTangentAt(u, d);
      const x = q.x - d.z * c * sep, z = q.z + d.x * c * sep, y0 = alt(x, z), paso = t * 4.1 + (f % 2) * 0.35 + c * 0.1, giro = Math.atan2(d.x, d.z);
      M.position.set(x, y0 + Math.abs(Math.sin(paso)) * 0.022, z); M.rotation.set(0, giro, Math.sin(paso) * 0.03); M.scale.setScalar(esc); M.updateMatrix(); for (const m of cs) m.setMatrixAt(i, M.matrix);
      for (const s of [0, 1]) { M.position.set(x - (s ? Math.cos(giro) * 0.2 * esc : 0), y0 + 0.93 * esc, z + (s ? Math.sin(giro) * 0.2 * esc : 0)); M.rotation.set(Math.sin(paso + s * Math.PI) * 0.42, giro, 0); M.updateMatrix(); M.matrix.multiply(BAJA); pd.setMatrixAt(i * 2 + s, M.matrix); }
    } for (const m of [...cs, pd]) m.instanceMatrix.needsUpdate = true; });
  };
  const bloque = (x0, z0, cols, filas, giro, esc, sx, sz) => { const l = []; for (let i = 0; i < filas; i++) for (let j = 0; j < cols; j++) { const a = (j - (cols - 1) / 2) * sx, b = -i * sz, x = x0 + a * Math.cos(giro) + b * Math.sin(giro), z = z0 - a * Math.sin(giro) + b * Math.cos(giro); l.push([x, alt(x, z), z, giro, esc]); } return l; };
  const formacion = (cuerpo, pierna, lista) => { inst(cuerpo, lista, false); inst(pierna, lista.flatMap(([x, y, z, g, s]) => [[x, y, z, g, s], [x - Math.cos(g) * 0.2 * s, y, z + Math.sin(g) * 0.2 * s, g, s]]), false); };
  const bruma = (x, y, z, s, color = 0xffffff, op = 0.35, vel = 0.3) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaHalo(), color, transparent: true, opacity: op, depthWrite: false, fog: false })); m.scale.set(s, s * 0.22, 1); lejos.add(m); k.vivos.push(t => m.position.set(x + Math.sin(t * 0.07 * vel * 3) * 3, y, z)); };
  // Agua: plano con ondas que refleja el cielo.
  const agua = (geo, y, { color = 0x2f7fa0, claro = 0xbfe4ea } = {}) => { const mat = new THREE.ShaderMaterial({ fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 } }]), vertexShader: `varying vec3 w; varying float vFogDepth; void main(){ vec4 q = modelMatrix*vec4(position,1.); w = q.xyz; vec4 mvPosition = viewMatrix*q; vFogDepth = -mvPosition.z; gl_Position = projectionMatrix*mvPosition; }`,
    fragmentShader: `varying vec3 w; varying float vFogDepth; uniform float t; uniform vec3 fogColor; uniform float fogDensity; ${GLSL_RUIDO} float al(vec2 p){ return fb(vec3(p*vec2(1.1,1.6)+vec2(t*.18,t*.07),t*.12))+fb(vec3(p*vec2(2.4,3.4)-vec2(t*.22,0.),t*.2+4.))*.5; } void main(){ vec2 p = w.xz; float a = al(p*.55), e = .10, q = 1./(1.+vFogDepth*.05); vec3 n = normalize(vec3((a-al((p+vec2(e,0.))*.55))*q, e*7., (a-al((p+vec2(0.,e))*.55))*q)); vec3 v = normalize(cameraPosition-w), rf = reflect(-v,n); float fr = .10+.90*pow(1.-max(0.,dot(n,v)),3.); vec3 c = mix(${v3(color)}*(.62+a*.45), mix(${v3(o.cielo.bajo)},${v3(o.cielo.alto)},smoothstep(0.,.5,rf.y)), fr*.75); c += ${v3(claro)}*smoothstep(1.0,1.2,a)*.22; float sp = pow(max(0.,dot(rf,normalize(vec3(-.35,.6,-.25)))),90.); c += vec3(1.,.93,.8)*sp*1.1; float f = 1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth); gl_FragColor = vec4(mix(c,fogColor,f),1.); }` });
    const m = new THREE.Mesh(geo, mat); m.position.y = y; lejos.add(m); k.vivos.push(t => { mat.uniforms.t.value = t; }); return m; };
  // Cascada: plano vertical con hilos de agua que caen. Fuego: llamas que titilan, con su halo.
  const cascada = (x, y, z, w, h, giro = 0) => { const mat = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; vec3 q = position; q.z += (1.-uv.y)*(1.-uv.y)*-.0 + sin(uv.y*1.57)*.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(q,1.); }', fragmentShader: `varying vec2 u; uniform float t; ${GLSL_RUIDO} void main(){ float a = fb(vec3(u.x*9., u.y*2.2+t*1.5, 1.)), b = fb(vec3(u.x*26., u.y*4.+t*2.3, 4.)); float s = a*.6+b*.5; vec3 c = mix(vec3(.20,.50,.62), vec3(.93,.98,1.), smoothstep(.40,.86,s+(1.-u.y)*.14)); float e = smoothstep(0.,.10,u.x+(a-.5)*.12)*smoothstep(0.,.10,1.-u.x+(b-.5)*.12); gl_FragColor = vec4(c, e*.94); }` }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 1), mat); m.position.set(x, y, z); m.rotation.y = giro; lejos.add(m); k.vivos.push(t => { mat.uniforms.t.value = t; }); bruma(x, y - h / 2 + 0.15, z + 0.3, w * 2.2, 0xffffff, 0.75, 0); };
  const cam = new THREE.PerspectiveCamera(28, 16 / 9, 0.1, 700), V = o.camara ?? {};
  const W = { k, lejos, cerca, env, cam, pon, inst, en, aqui, marcha, bloque, formacion, bruma, agua, cascada, altura: alt, brillo: o.brillo ?? [0.2, 0.5, 1.6] };
  W.mover = t => { for (const f of k.vivos) f(t); const a = t * 0.13, [x, y, z] = V.pos ?? [0.72, 1.56, 4.25], q = V.mira ?? [0.78, 1.31, 0]; cam.position.set(x + Math.sin(a) * 0.16, y + Math.sin(a * 0.7 + 1) * 0.045, z + Math.cos(a * 0.8) * 0.06); cam.lookAt(q[0] + Math.sin(a) * 0.05, q[1], q[2]); };
  return W;
}
export const curva = l => new THREE.CatmullRomCurve3(l.map(([x, z]) => new THREE.Vector3(x, 0, z)));
export const distancia = (c, n = 60) => { const P = c.getSpacedPoints(n); return (x, z) => { let d = 1e9; for (const p of P) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); }; };
// Fuego: llamas en cruz con ruido que sube, y un halo cálido.
export function fuego(k, padre, x, y, z, s = 1, halo = 1, vela = false) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; vec4 c = modelViewMatrix*vec4(0.,position.y,0.,1.); float e = length(modelMatrix[0].xyz); c.x += position.x*e; gl_Position = projectionMatrix*c; }', fragmentShader: `varying vec2 u; uniform float t; ${GLSL_RUIDO} void main(){ vec2 q = vec2(u.x*2.-1., u.y); float n = fb(vec3(q.x*2.2, q.y*2.4-t*1.9, t*.4+${(x * 3.1).toFixed(2)})); q.x += (n-.5)*.9*q.y; float f = 1.-smoothstep(.0,1.,abs(q.x)/(.62*pow(1.-q.y,.7)*(.55+n)+.001)); f *= smoothstep(0.,.08,u.y)*(1.-smoothstep(.55,1.,u.y)); vec3 c = mix(vec3(.85,.10,.01), vec3(1.35,.62,.10), smoothstep(.1,.75,f*(1.2-u.y*.6))); gl_FragColor = vec4(c, smoothstep(0.,.35,f)*.95); }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.5).translate(0, 0.72, 0), mat); m.position.set(x, y, z); m.scale.setScalar(s); m.renderOrder = 3; padre.add(m); let h; if (halo) { h = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaHalo(), color: 0xff7a26, transparent: true, opacity: 0.55 * halo, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); h.position.set(x, y + s * 0.5, z); padre.add(h); }
  k.vivos.push(t => { mat.uniforms.t.value = t; if (h) h.scale.setScalar(s * (3.4 + 0.3 * Math.sin(t * 7 + x) + 0.2 * Math.sin(t * 11.3 + z))); });
}
// Hojas sueltas repartidas sobre esferas [x, y, z, r]: follaje cercano.
export function follaje(padre, bolas, n, tam, mat, semilla = 5) {
  const g = new THREE.BufferGeometry(), r = azar(semilla); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.32, 0.45, 0.06, 0, 0.5, -0.05, -0.32, 0.45, 0.06, 0, 1.15, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3]); g.computeVertexNormals(); g.setAttribute('desgaste', new THREE.Float32BufferAttribute([0.35, 0.4, 0.8, 0.5, 0.75, 0.45, 0.8, 0.5, 1, 0.7], 2));
  const m = new THREE.InstancedMesh(g, mat, n), M = new THREE.Object3D(); for (let i = 0; i < n; i++) { const [x, y, z, R] = bolas[i % bolas.length], a = r() * 6.28, c = r() * 2 - 1, s = Math.sqrt(1 - c * c), q = R * (0.72 + r() * 0.35); M.position.set(x + Math.cos(a) * s * q, y + c * q * 0.62, z + Math.sin(a) * s * q); M.rotation.set(1.2 + r() * 1.6, a + r(), r() * 2 - 1); M.scale.setScalar(tam * (0.65 + r() * 0.7)); M.updateMatrix(); m.setMatrixAt(i, M.matrix); } m.castShadow = m.receiveShadow = true; m.frustumCulled = false; padre.add(m); return m;
}
// Piso de la terraza recortado contra el borde V (lista de [x, z] de atrás hacia adelante).
export function piso(padre, geo, mat, V, lado = 3) {
  const adentro = (x, z) => { for (let i = 0; i < V.length - 1; i++) { const [a, b] = V[i], [c, d] = V[i + 1]; if (z >= b && z <= d) return x < a + (c - a) * (z - b) / (d - b) + 0.04; } return z > 2; };
  const p0 = geo.attributes.position, I0 = geo.index.array, M = new THREE.Matrix4(), v = new THREE.Vector3();
  for (let i = -3; i < 2; i++) for (let j = -5; j < 2; j++) {
    M.makeRotationY(((i * 3 + j) & 3) * Math.PI / 2).setPosition(i * lado + 1.2, 0, j * lado + 0.5);
    const ok = new Uint8Array(p0.count), I = []; for (let q = 0; q < p0.count; q++) { v.fromBufferAttribute(p0, q).applyMatrix4(M); ok[q] = adentro(v.x, v.z) ? 1 : 0; }
    for (let q = 0; q < I0.length; q += 3) if (ok[I0[q]] && ok[I0[q + 1]] && ok[I0[q + 2]]) I.push(I0[q], I0[q + 1], I0[q + 2]);
    if (!I.length) continue; const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'desgaste']) g.setAttribute(n, geo.attributes[n]); g.setIndex(I); const o = malla(padre, g, mat); o.castShadow = false; o.applyMatrix4(M);
  }
}
// Tramos de baranda o murete a lo largo de V, y un pilar en cada vértice.
export function borde(padre, V, modulo, mat, largo, pilar, matP, sep = 0.18, giros = []) {
  for (let i = 0; i < V.length - 1; i++) { const [x0, z0] = V[i], [x1, z1] = V[i + 1], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), n = Math.max(1, Math.round((L - sep * 2) / largo)), s = (L - sep * 2) / n / largo; for (let j = 0; j < n; j++) { const o = malla(padre, modulo, mat), u = (sep + (j + 0.5) * s * largo) / L; o.position.set(x0 + dx * u, 0, z0 + dz * u); o.rotation.y = -Math.atan2(dz, dx) + (j & 1 ? Math.PI : 0); o.scale.x = s; } }
  if (pilar) V.slice(1, -1).forEach(([x, z], i) => { const o = malla(padre, pilar, matP); o.position.set(x, 0, z); o.rotation.y = giros[i] ?? -0.6; });
}

// ---------- Puesta en pantalla
export const ACABADO = { uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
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
export function dibujar3D(t) {
  const a = activa; a.e.mover(t); a.comp.render();
  a.lienzo.getContext('2d').drawImage(a.r.domElement, 0, 0, a.lienzo.width, a.lienzo.height);
}
function medir(a, px) { a.px = px; const alto = Math.round(px * 9 / 16); a.r.setSize(px, alto, false); a.comp.setSize(px, alto); a.lienzo.width = px; a.lienzo.height = alto; }
// Anima la escena en ese <canvas>, a 30 cuadros por segundo. Si el equipo no llega, baja la resolución. Libera todo cuando el lienzo sale de la página.
export async function poner3D(canvas, civ, crear, ancho = 960) {
  const px = Math.round(Math.min(1440, ancho * Math.min(1.5, window.devicePixelRatio || 1)));
  if (activa && activa.civ !== civ) liberar(activa);
  if (activa) { activa.lienzo = canvas; canvas.width = activa.px || px; canvas.height = Math.round(canvas.width * 9 / 16); return; }
  const a = activa = { civ, lienzo: canvas, fin: false, id: 0 };
  canvas.width = px; canvas.height = Math.round(px * 9 / 16);
  const x = canvas.getContext('2d'); x.fillStyle = '#e9dfc8'; x.font = `${Math.round(px / 45)}px system-ui`; x.textAlign = 'center'; x.fillText('Cargando la escena...', px / 2, px * 0.28);
  try {
    const r = a.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
    a.e = await crear(r);
    if (a.fin) { a.r.dispose(); a.r.forceContextLoss(); return; }
    const { lejos, cerca, cam } = a.e;
    a.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(16, 9, { type: THREE.HalfFloatType, samples: 4 }));
    const p = new RenderPass(cerca, cam); p.clear = false;
    a.comp.addPass(new RenderPass(lejos, cam)); a.comp.addPass(p); a.comp.addPass(new UnrealBloomPass(new THREE.Vector2(16, 9), ...(a.e.brillo || [0.32, 0.5, 1.45]))); a.comp.addPass(new OutputPass()); a.comp.addPass(new ShaderPass(ACABADO));
    a.e.mover(0); await Promise.all([r.compileAsync(lejos, cam), r.compileAsync(cerca, cam)]);
    if (a.fin) return;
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
    ultimo = ahora; dibujar3D((ahora - t0) / 1000);
  };
  a.id = requestAnimationFrame(paso);
}
