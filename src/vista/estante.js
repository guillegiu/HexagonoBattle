// Las miniaturas vivas de la tienda: cada <canvas data-obj3d="id"> muestra su objeto en 3D, moviéndose.
// Un solo dibujante para todas, que copia a cada lienzo. Dibuja solo lo que está a la vista y un rato por cuadro.
import * as THREE from 'three';
import { armarChica } from './escenarios.js';
import { camara } from './encuadre.js';
import { anotar, apagar } from './dibujantes.js';

const TOPE = 44, RATO = 6, ANCHO = 316, ALTO = 228;
export const hay3d = (() => { let si = null; return () => { if (si === null) { try { const x = document.createElement('canvas').getContext('webgl2'); si = !!x; if (x) x.getExtension('WEBGL_lose_context')?.loseContext(); } catch { si = false; } } return si; }; })();

let r = null, cam, ojo = null, pide = 0, t = 0, antes = 0, turno = 0, armando = false;
const lienzos = new Map(), objetos = new Map(), calmo = matchMedia('(prefers-reduced-motion: reduce)');
function motor() {
  if (r) return;
  anotar('estante', () => armando || [...lienzos.values()].some(l => l.isConnected), () => {
    if (pide) { cancelAnimationFrame(pide); clearTimeout(pide); pide = 0; }
    ojo.disconnect(); lienzos.clear(); for (const o of objetos.values()) if (o) o.quitar(); objetos.clear(); apagar(r); r = null;
  });
  r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(1); r.setSize(ANCHO, ALTO, false); r.toneMapping = THREE.ACESFilmicToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
  cam = new THREE.PerspectiveCamera(24, ANCHO / ALTO, 0.1, 200);
  ojo = new IntersectionObserver(l => { for (const x of l) x.target.alaVista = x.isIntersecting; seguir(); }, { rootMargin: '120px' });
}
// Mientras hay otra escena grande adelante, estas esperan quietas.
const tapado = () => document.hidden || !!document.querySelector('.lienzo3d, #cofreabre');
function dibujar(l) {
  const o = objetos.get(l.dataset.obj3d); objetos.delete(l.dataset.obj3d); objetos.set(l.dataset.obj3d, o); // el último usado, al final
  const paso = o.antes === undefined ? 0 : Math.min(0.06, t - o.antes); o.antes = t;
  o.cuadro(t, paso); camara(cam, o.enc, t, ANCHO, ALTO);
  if (o.g) o.escena.add(o.g);
  if (!o.visto) { o.visto = true; r.shadowMap.needsUpdate = true; }
  r.render(o.escena, cam);
  if (o.g) o.escena.remove(o.g);
  const x = l.getContext('2d'); x.clearRect(0, 0, l.width, l.height); x.drawImage(r.domElement, 0, 0, l.width, l.height);
  if (!l.listo) { l.listo = true; l.classList.add('listo'); }
}
async function armar(id) {
  armando = true;
  try {
    const o = await armarChica(id);
    if (o.g) o.escena.add(o.g);
    camara(cam, o.enc, t, ANCHO, ALTO);
    const listo = r.compileAsync(o.escena, cam);
    if (o.g) o.escena.remove(o.g);
    await listo;
    objetos.set(id, o);
    // Se van los que hace más que no se ven.
    const usados = new Set([...lienzos.values()].filter(l => l.isConnected && l.alaVista).map(l => l.dataset.obj3d));
    for (const [k, v] of objetos) { if (objetos.size <= TOPE) break; if (!usados.has(k)) { objetos.delete(k); v.quitar(); } }
  } catch (err) { console.error('miniatura', id, err); objetos.set(id, null); }
  // Un respiro entre uno y otro: los mapas tardan, y así la página sigue respondiendo.
  setTimeout(() => { armando = false; seguir(); }, 90);
}
function cuadro(ahora) {
  pide = 0;
  for (const [k, l] of lienzos) if (!l.isConnected && !l.guardado) { l.guardado = ahora; } else if (!l.isConnected && ahora - l.guardado > 20000) { ojo.unobserve(l); lienzos.delete(k); }
  if (tapado()) { pide = setTimeout(() => { pide = 0; seguir(); }, 300); return; }
  const vivos = [...lienzos.values()].filter(l => l.isConnected && l.alaVista && objetos.get(l.dataset.obj3d) !== null);
  if (!vivos.length) return;
  t += Math.min(0.1, (ahora - antes) / 1000); antes = ahora;
  const faltan = vivos.filter(l => !objetos.has(l.dataset.obj3d)), falta = faltan.find(l => l.closest('.polvera')) || faltan[0];
  if (falta && !armando) armar(falta.dataset.obj3d);
  const listos = vivos.filter(l => objetos.get(l.dataset.obj3d) && !(calmo.matches && l.listo)), hasta = performance.now() + RATO;
  // Primero los que todavía no se vieron; después, por turno.
  listos.sort((a, b) => !!a.listo - !!b.listo);
  const nuevos = listos.filter(l => !l.listo).length;
  for (let i = 0; i < listos.length && performance.now() < hasta; i++) dibujar(i < nuevos ? listos[i] : listos[nuevos + turno++ % (listos.length - nuevos)]);
  if (!calmo.matches || falta) pide = requestAnimationFrame(cuadro);
}
function seguir() { if (!pide && r) { antes = performance.now(); pide = requestAnimationFrame(cuadro); } }

// Después de cada redibujo de la página: el mismo objeto conserva su lienzo, así no parpadea.
export function ponerEstante(raiz) {
  const l = raiz.querySelectorAll('canvas[data-obj3d]');
  if (!l.length) return;
  motor();
  const cuenta = {};
  for (const c of l) {
    const id = c.dataset.obj3d, k = id + '#' + (cuenta[id] = (cuenta[id] || 0) + 1), viejo = lienzos.get(k);
    if (viejo && viejo !== c && !viejo.isConnected) { c.replaceWith(viejo); viejo.guardado = 0; continue; }
    if (viejo === c) continue;
    c.width = ANCHO; c.height = ALTO; lienzos.set(k, c); ojo.observe(c);
  }
  seguir();
}
document.addEventListener('visibilitychange', seguir);
