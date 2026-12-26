// Las casillas como losetas que se dan vuelta: el dorso y el giro que comparten la llegada a "Tu isla" y el arranque de una partida.
import * as THREE from 'three';

const ALTO = 0.2, eje = new THREE.Vector3(), lim = x => Math.min(1, Math.max(0, x));
export const entre = (t, de, dura) => lim((t - de) / dura);
// Crece y se pasa apenas antes de quedar quieto.
export const salta = k => (k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2);
// Del centro hacia afuera, dando la vuelta.
export const espiral = l => [...l].sort((a, b) => Math.round(Math.hypot(a.x, a.z) / 1.7) - Math.round(Math.hypot(b.x, b.z) / 1.7) || Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));

// Gira una loseta parada en (x, z), hacia afuera de la isla o de (ox, oz). a: ángulo (0 es la cara para arriba). salto: cuánto se despega del mar.
export function voltear(o, x, z, a, salto = 0, ox = 0, oz = 0) {
  const dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz);
  if (d < 0.1) eje.set(1, 0, 0); else eje.set(dz / d, 0, -dx / d);
  o.quaternion.setFromAxisAngle(eje, a);
  o.position.y = salto + ALTO * (1 - Math.cos(a)) / 2;
}

// El dorso de las losetas: bordó con marco dorado y la H del título. Es un solo dibujo: a la izquierda el fondo y a la derecha la H suelta.
// La H va aparte porque cada loseta cae girada para un lado distinto, y así en todas se lee derecha.
const LETRA = '700 330px "Grenze Gotisch Variable"', RADIO = 1.1, LADO = 2.2;
let dibujo = null; const copiasDibujo = [];
function dibujar() {
  const x = dibujo.getContext('2d'), hex = (r, cx = 256) => { x.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x[i ? 'lineTo' : 'moveTo'](cx + Math.sin(a) * r, 256 + Math.cos(a) * r); } x.closePath(); };
  const oro = (y0, y1) => { const g = x.createLinearGradient(0, y0, 0, y1); for (const [p, q] of [[0, '#fff0b8'], [0.28, '#efbd52'], [0.52, '#b97a24'], [0.7, '#f3cb68'], [1, '#a4661c']]) g.addColorStop(p, q); return g; };
  x.clearRect(0, 0, 1024, 512);
  const f = x.createRadialGradient(256, 256, 20, 256, 256, 256); f.addColorStop(0, '#8d2434'); f.addColorStop(0.55, '#5f1524'); f.addColorStop(1, '#350b14'); x.fillStyle = f; x.fillRect(0, 0, 512, 512);
  // Trama de hexagonitos apenas más clara, y un halo de rayos detrás de la letra.
  x.strokeStyle = 'rgba(240, 176, 96, 0.17)'; x.lineWidth = 2.5;
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const cx = 256 + 44 * (i + (j & 1) / 2), cy = 256 + 38 * j; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; x[k ? 'lineTo' : 'moveTo'](cx + Math.sin(a) * 25.4, cy + Math.cos(a) * 25.4); } x.closePath(); x.stroke(); }
  const h = x.createRadialGradient(256, 256, 30, 256, 256, 150); h.addColorStop(0, 'rgba(196, 66, 58, 0.75)'); h.addColorStop(1, 'rgba(196, 66, 58, 0)'); x.fillStyle = h; x.fillRect(0, 0, 512, 512);
  // Marco: canto dorado ancho, un filete fino adentro y un rombo en cada punta.
  x.lineJoin = 'miter'; hex(241); x.strokeStyle = '#2a0810'; x.lineWidth = 36; x.stroke(); hex(239); x.strokeStyle = oro(10, 502); x.lineWidth = 22; x.stroke(); hex(204); x.lineWidth = 5; x.stroke();
  x.fillStyle = oro(40, 472); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x.save(); x.translate(256 + Math.sin(a) * 178, 256 + Math.cos(a) * 178); x.rotate(-a); x.beginPath(); x.moveTo(0, -17); x.lineTo(10, 0); x.lineTo(0, 17); x.lineTo(-10, 0); x.closePath(); x.fill(); x.restore(); }
  // La H.
  x.font = LETRA; x.textAlign = 'center'; const m = x.measureText('H'), y = 256 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, cx = 768 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
  x.lineJoin = 'round'; x.strokeStyle = '#2a0810'; x.lineWidth = 26; x.strokeText('H', cx, y + 5); x.fillStyle = '#7c4712'; x.fillText('H', cx, y + 8); x.fillStyle = oro(y - m.actualBoundingBoxAscent, y); x.fillText('H', cx, y);
  for (const t of copiasDibujo) t.needsUpdate = true;
}
// El dibujo se hace una vez y queda; si la letra del título todavía no llegó, se rehace cuando llega.
function dorso(espacio) {
  if (!dibujo) {
    dibujo = document.createElement('canvas'); dibujo.width = 1024; dibujo.height = 512; dibujar();
    document.fonts.load(LETRA, 'H').then(dibujar).catch(() => { /* queda con la letra de reserva */ });
  }
  let t = copiasDibujo.find(q => q.colorSpace === espacio);
  if (!t) { t = new THREE.CanvasTexture(dibujo); t.colorSpace = espacio; t.anisotropy = 4; copiasDibujo.push(t); }
  return t;
}

// Va pegado abajo de cada loseta mientras dura el giro.
export function crearDorsos() {
  const tapa = new THREE.CircleGeometry(RADIO, 6, Math.PI / 6).rotateX(Math.PI / 2), letra = new THREE.PlaneGeometry(LADO, LADO).rotateX(Math.PI / 2), canto = new THREE.CylinderGeometry(RADIO, RADIO, 0.014, 6, 1, true), hechos = [];
  for (const [g, de] of [[tapa, 0], [letra, 0.5]]) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) / 2 + de); }
  const map = dorso(THREE.SRGBColorSpace), mt = new THREE.MeshStandardMaterial({ map, roughness: 0.75 }), ml = new THREE.MeshStandardMaterial({ map, roughness: 0.6, transparent: true, depthWrite: false }), mc = new THREE.MeshStandardMaterial({ color: 0xb97a24, roughness: 0.5 });
  return {
    // (dx, dz): hacia dónde se da vuelta la loseta, lo mismo que usa voltear().
    poner(padre, dx = 0, dz = 0) {
      const g = new THREE.Group(), borde = new THREE.Mesh(canto, mc), t = new THREE.Mesh(tapa, mt), l = new THREE.Mesh(letra, ml);
      borde.position.y = -0.007; t.position.y = -0.0145; l.position.y = -0.022; if (Math.hypot(dx, dz) >= 0.1) l.rotation.y = 2 * Math.atan2(dx, dz);
      g.add(borde, t, l); padre.add(g); hechos.push(g);
      return g;
    },
    quitar() { for (const g of hechos) g.removeFromParent(); for (const c of [tapa, letra, canto, mt, ml, mc]) c.dispose(); },
  };
}

// La portada recortada en hexágonos, tierra y mar: cada uno lleva pintado lo que se veía en ese lugar, así que quietos no se distinguen de la portada.
// Se dan vuelta en ola desde donde se tocó, y abajo queda la escena nueva.
// casa: lo que da partir() en portadas.js. sitios: los lugares de la isla, que no llevan mar.
export function crearOla(casa, sitios) {
  const foto = new THREE.CanvasTexture(casa.foto); foto.colorSpace = THREE.NoColorSpace; foto.generateMipmaps = false; foto.minFilter = THREE.LinearFilter;
  const { x: ox, z: oz } = casa.toque, q = new THREE.Vector4(), g = new THREE.Group(), mar = [], hechos = [], tapa = new Set(sitios.map(([x, z]) => `${x.toFixed(1)},${z.toFixed(1)}`)), Y = -0.1, AN = 28;
  let lejos = 1;
  for (let f = -AN; f <= AN; f++) for (let s = Math.max(-AN, -f - AN); s <= Math.min(AN, -f + AN); s++) {
    const x = Math.sqrt(3) * (f + s / 2), z = 1.5 * s; q.set(x, Y, z, 1).applyMatrix4(casa.vp); if (q.w < 0.5) continue;
    if (Math.abs(q.x) < q.w && Math.abs(q.y) < q.w) lejos = Math.max(lejos, Math.hypot(x - ox, z - oz));
    if (!tapa.has(`${x.toFixed(1)},${z.toFixed(1)}`)) mar.push([x, z]);
  }
  const demora = (x, z) => 1.6 * Math.min(1.15, Math.hypot(x - ox, z - oz) / lejos) ** 0.8, reloj = { value: 0 };
  // El mar: una sola malla, y el giro lo hace la placa de video.
  const geo = new THREE.InstancedBufferGeometry(), base = new THREE.CylinderGeometry(1.012, 1.012, 0.08, 6), datos = new Float32Array(mar.length * 3);
  geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('normal', base.attributes.normal);
  mar.forEach(([x, z], i) => datos.set([x, z, demora(x, z)], i * 3)); geo.setAttribute('sitio', new THREE.InstancedBufferAttribute(datos, 3)); geo.instanceCount = mar.length;
  const agua = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { foto: { value: foto }, atras: { value: dorso(THREE.NoColorSpace) }, vp: { value: casa.vp }, t: reloj, desde: { value: new THREE.Vector2(ox, oz) } },
    vertexShader: `attribute vec3 sitio; uniform mat4 vp; uniform float t; uniform vec2 desde; varying vec4 q; varying vec3 n; varying vec2 l, w; varying float s;
      void main() {
        vec3 c = vec3(sitio.x, ${Y.toFixed(2)}, sitio.y); float u = clamp((t - sitio.z) / 0.85, 0., 1.), a = 3.14159 * u * u * (3. - 2. * u);
        vec2 d = sitio.xy - desde; d /= max(length(d), 0.01); vec3 k = vec3(d.y, 0., -d.x), p = position * (1. - smoothstep(0.6, 1., u));
        q = vp * vec4(c + position, 1.); n = normal; l = position.xz; w = l - 2. * d * dot(d, l); s = sin(a);
        p = p * cos(a) + cross(k, p) * s + k * dot(k, p) * (1. - cos(a));
        gl_Position = projectionMatrix * viewMatrix * vec4(c + p + vec3(0., sin(3.14159 * u) * 0.95, 0.), 1.);
      }`,
    fragmentShader: `uniform sampler2D foto, atras; varying vec4 q; varying vec3 n; varying vec2 l, w; varying float s;
      void main() {
        vec3 f = texture2D(foto, q.xy / q.w * 0.5 + 0.5).rgb;
        // El marco va con la loseta; la H, derecha para quien mira.
        vec4 letra = texture2D(atras, clamp(vec2(w.x, -w.y) / ${(LADO * 0.93).toFixed(3)} + 0.5, 0.01, 0.99) * vec2(0.5, 1.) + vec2(0.5, 0.));
        vec3 dorso = mix(texture2D(atras, (l / 2.024 + 0.5) * vec2(0.5, 1.)).rgb, letra.rgb, letra.a);
        gl_FragColor = vec4(n.y > 0.5 ? f * (1. - 0.35 * s) : n.y < -0.5 ? dorso * (1. - 0.25 * s) : f * 0.65, 1.);
      }` }));
  agua.frustumCulled = false; g.add(agua);
  return {
    g, demora, ox, oz, dura: 1.6 * 1.15 + 0.85, poner(t) { reloj.value = t; },
    // Una casilla de la portada, con la foto pegada desde donde estaba la cámara.
    pintar(c) {
      c.updateMatrixWorld(true);
      c.traverse(m => {
        if (!m.isMesh) return;
        m.castShadow = m.receiveShadow = false;
        m.material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { foto: { value: foto }, desde: { value: new THREE.Matrix4().multiplyMatrices(casa.vp, m.matrixWorld) } },
          vertexShader: `uniform mat4 desde; varying vec4 q;
            void main() {
              vec4 p = vec4(position, 1.);
              #ifdef USE_INSTANCING
                p = instanceMatrix * p;
              #endif
              q = desde * p; gl_Position = projectionMatrix * modelViewMatrix * p;
            }`,
          fragmentShader: 'uniform sampler2D foto; varying vec4 q; void main() { gl_FragColor = vec4(texture2D(foto, q.xy / q.w * 0.5 + 0.5).rgb, 1.); }' });
        hechos.push(m.material);
      });
      return c;
    },
    quitar() { g.removeFromParent(); base.dispose(); geo.dispose(); agua.material.dispose(); for (const m of hechos) m.dispose(); foto.dispose(); },
  };
}

// Mientras dura la ola, la isla y los hexágonos de la portada van delante de todo lo demás: lo nuevo no asoma antes de tiempo.
const cerca = r => r.getContext().depthRange(0, 0.05), normal = r => r.getContext().depthRange(0, 1);
export function adelante(o, si) {
  o.traverse(m => {
    if (si && !m.userData.adelante) { const { onBeforeRender: a, onAfterRender: b } = m; m.userData.adelante = [a, b]; m.onBeforeRender = function (...x) { cerca(x[0]); a.apply(this, x); }; m.onAfterRender = function (...x) { b.apply(this, x); normal(x[0]); }; }
    if (!si && m.userData.adelante) { [m.onBeforeRender, m.onAfterRender] = m.userData.adelante; delete m.userData.adelante; }
  });
}
