// La vitrina grande de la tienda: un solo dibujante que se queda quieto en su lugar aunque la ventana se redibuje.
// Se arrastra para girar, se acerca con la rueda y con las flechas del teclado también se da vuelta.
import * as THREE from 'three';
import { armar } from './escenarios.js';
import { camara } from './encuadre.js';
import { sonido, SONIDOS_SKIN } from '../sonido.js';

const CON_SONIDO = {
  aparicion: (c, tipo, d) => sonido.aparicion(c, tipo, d, null), planeta: q => sonido.planeta(q), secuencia: q => sonido.secuencia(q), dadoUno: id => sonido.dadoUno(id), dados: () => sonido.dados(),
  amenaza: (id, fase) => { if (!SONIDOS_SKIN.bandidos[id]) sonido.mudanza(id, fase); else if (fase === 'sale') sonido.mudarGrabado(id); },
};
let r = null, lienzo, cam, marco = null, clave = null, o = null, pide = 0, t = 0, antes = 0, W = 0, H = 0, pedido = 0;
const mano = { giro: 0, alto: 0, zoom: 1 }, calmo = matchMedia('(prefers-reduced-motion: reduce)'), dedos = new Map();
let quieto = 0, pinza = 0, tomada = null;
function motor() {
  if (r) return;
  lienzo = document.createElement('canvas');
  r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.6)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
  cam = new THREE.PerspectiveCamera(30, 1, 0.1, 220);
  lienzo.addEventListener('pointerdown', ev => { lienzo.setPointerCapture(ev.pointerId); dedos.set(ev.pointerId, [ev.clientX, ev.clientY]); pinza = 0; });
  lienzo.addEventListener('pointermove', ev => {
    const a = dedos.get(ev.pointerId); if (!a) return;
    if (dedos.size === 1) { mano.giro -= (ev.clientX - a[0]) * 0.008; mano.alto += (ev.clientY - a[1]) * 0.005; }
    dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinza) acercar(pinza / d); pinza = d; }
    tocar();
  });
  for (const e of ['pointerup', 'pointercancel']) lienzo.addEventListener(e, ev => { dedos.delete(ev.pointerId); pinza = 0; });
  lienzo.addEventListener('wheel', ev => { ev.preventDefault(); acercar(Math.exp(ev.deltaY * 0.001)); tocar(); }, { passive: false });
}
const acercar = k => { mano.zoom = Math.max(0.55, Math.min(1.35, mano.zoom * k)); };
// Al tocarla, la vista queda en manos de la persona: deja de dar vueltas sola un rato.
function tocar() { mano.alto = Math.max(-1, Math.min(1, mano.alto)); quieto = 3; if (tomada) soltarToma(); if (calmo.matches) dibujar(0); }
function soltarToma() { const v = cam.position.clone().sub(tomada.t); Object.assign(o.enc, { mira: tomada.t.toArray(), radio: 0, lejos: v.length() / Math.max(1, 1.35 / (W / H)), alto: Math.asin(v.y / v.length()), giro: Math.atan2(v.x, v.z), vaiven: 0, vueltas: 0 }); mano.giro = mano.alto = 0; mano.zoom = 1; tomada = null; }
let tCam = 0;
function dibujar(dt) {
  if (!o || !marco) return;
  const w = marco.clientWidth, h = marco.clientHeight; if (!w || !h) return;
  if (w !== W || h !== H) { W = w; H = h; r.setSize(w, h, false); }
  t += dt; o.cuadro(t, dt);
  quieto = Math.max(0, quieto - dt); if (!quieto && !dedos.size && !calmo.matches) tCam += dt;
  if (o.cam) { o.cam.aspect = w / h; o.cam.updateProjectionMatrix(); r.render(o.escena, o.cam); return; }
  if (tomada) { cam.fov = 42; cam.aspect = w / h; cam.near = 0.1; cam.position.copy(tomada.c); cam.lookAt(tomada.t); cam.updateProjectionMatrix(); }
  else camara(cam, o.enc, tCam, w, h, mano);
  const q = o.tiembla ? o.tiembla() : 0; if (q) { cam.position.x += Math.sin(t * 71) * 0.06 * q; cam.position.y += Math.sin(t * 57) * 0.06 * q; }
  r.render(o.escena, cam);
}
function cuadro(ahora) {
  pide = 0;
  if (!lienzo.isConnected) { soltar(); return; }
  if (!document.hidden) dibujar(Math.min(0.05, (ahora - antes) / 1000)); antes = ahora;
  if (!calmo.matches || o && o.repetir) pide = requestAnimationFrame(cuadro);
}
const seguir = () => { if (!pide && o) { antes = performance.now(); pide = requestAnimationFrame(cuadro); } };
function soltar() { pedido++; if (o) { o.quitar(); o = null; r.renderLists.dispose(); } clave = null; marco = null; tomada = null; dedos.clear(); }

// Se llama después de cada redibujo. Si no hay vitrina en la página, suelta todo.
export function ponerEscaparate(raiz) {
  const m = [...raiz.querySelectorAll('.lienzo3d')].pop();
  if (!m) { if (clave) soltar(); return; }
  motor(); marco = m; m.prepend(lienzo);
  const id = m.dataset.objeto, parte = m.dataset.parte || '', k = `${id}|${parte}`;
  m.onkeydown = ev => {
    const f = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, 0.15], ArrowDown: [0, -0.15] }[ev.key];
    if (f) { ev.preventDefault(); mano.giro += f[0]; mano.alto += f[1]; tocar(); } else if (ev.key === '+' || ev.key === '-') { acercar(ev.key === '+' ? 0.88 : 1.14); tocar(); }
  };
  if (k === clave) { if (o) { m.classList.add('lista'); dibujar(0); } seguir(); return; }
  soltar(); clave = k; marco = m; t = tCam = 0; mano.giro = mano.alto = 0; mano.zoom = 1; quieto = 0;
  const yo = ++pedido;
  // Un respiro para que la ventana aparezca antes de armar la escena.
  requestAnimationFrame(() => setTimeout(async () => {
    if (yo !== pedido) return;
    try {
      const n = await armar(id, parte, { r, sonido: CON_SONIDO });
      if (yo !== pedido) { n.quitar(); return; }
      o = n; if (o.toma) tomada = o.toma(marco.clientWidth / marco.clientHeight < 0.9);
      o.cuadro(0, 0); await r.compileAsync(o.escena, o.cam || cam);
      if (yo !== pedido || !marco) return;
      dibujar(0); marco.classList.add('lista'); seguir();
    } catch (err) { console.error('vitrina', k, err); if (marco) marco.classList.add('lista', 'sin3d'); }
  }));
}
// Vuelve a mostrar lo que pasa en la escena: la aparición, la fase del mapa, la tirada.
export function repetirEscaparate() { if (o && o.repetir) { o.repetir(); seguir(); } }
export const _estado = () => ({ clave, lista: !!o, info: r && r.info.render });
