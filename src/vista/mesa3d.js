// El fondo de la mesa: la isla en vivo con el mapa, los hexágonos, las fichas y la amenaza que se van a jugar,
// y las construcciones de cada jugador sentado, con su color.
import * as THREE from 'three';
import { TERRENOS } from '../juego/consts.js';
import { MARES, ponerMar } from './mares.js';
import { skinDe } from './skins.js';
import { casilla } from './objetos3d.js';
import { crearAdornos, crearBloqueo, FICHA_Z } from './piezas.js';
import { crearFuturo } from './futuros.js';
import { crearBloqueoNuevo } from './bloqueos.js';
import { crearFicha, letraLista } from './fichas.js';
import { crearConstruccion } from './construcciones.js';
import { crearCaminoNuevo } from './caminos.js';
import { ESCALA, PUNTA_GRANDE, radioDe } from './despejar.js';
import { crearDado } from './dadostema.js';
import { nacer } from './apariciones.js';
import { ficha } from './maqueta.js';
import { calidad } from './calidad.js';
import { TERR, lugares } from './portadas.js';
import { Oceano, crearMar } from './oceano.js';

const ALTO = 0.2, FORMA = lugares(2), AMENAZA = 6, FOV = 42, ISLA = 4.9;
const NUM = [9, 4, 8, 5, 10, 3, 6, 11, 4, 9, 0, 6, 3, 10, 5, 12, 8, 2, 11];
// Ocho esquinas repartidas alrededor de la isla, cada una con el camino que sale hacia adentro. La primera queda al frente.
const ESQUINAS = (() => {
  const v = new Map();
  for (const [x, z] of FORMA) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, p = [x + Math.cos(a), z + Math.sin(a)]; v.set(p.map(n => n.toFixed(2)).join(), p); }
  const l = [...v.values()], cerca = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  return Array.from({ length: 8 }, (_, i) => {
    const a = Math.PI / 2 + i * Math.PI / 4, ideal = [Math.cos(a) * 2.75, Math.sin(a) * 2.75], p = l.reduce((m, q) => (cerca(q, ideal) < cerca(m, ideal) ? q : m));
    return { p, q: l.filter(q => Math.abs(cerca(q, p) - 1) < 0.05).reduce((m, q) => (Math.hypot(...q) < Math.hypot(...m) ? q : m)) };
  });
})();
const ORDEN = [0, 4, 2, 6, 1, 7, 3, 5];
const soltar = g => g.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); for (const x of [m.material].flat()) if (x) { if (x.map) x.map.dispose(); x.dispose(); } if (m.isLight && m.shadow && m.shadow.map) m.shadow.map.dispose(); });
const sombra = g => { g.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; };
const respiro = () => new Promise(f => setTimeout(f, 0));

// marco(): el rectángulo de la pantalla donde tiene que quedar la isla. copia: un lienzo encima, donde queda lo de antes mientras aparece lo nuevo.
// alNacer(civ, dura): empieza a aparecer el pueblo de ese imperio.
export function crearMesa(lienzo, marco, copia, alNacer) {
  const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true }), cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 220), calmo = matchMedia('(prefers-reduced-motion: reduce)');
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; const dejar = calidad.seguir(r, 1.5);
  let m = null, clave = '', quienes = '', dado = '', pide = 0, espera = 0, t = 3, antes = 0, W = 0, H = 0, vivo = true, encuadre = null, cuadro = 0, foco = 0, cerca = 0, obra = null;

  async function armar(skins, sigue) {
    const mar = skinDe(skins, 'mar'), d = mar && MARES.find(x => x.id === mar.id), sf = skinDe(skins, 'ficha'), sb = skinDe(skins, 'bandidos');
    if (sf) await letraLista(sf.id);
    const e = new THREE.Scene(), v = [], playa = new THREE.Color(0xe6d6a4), cieloC = d ? d.cielo : 0x9fd2ea, niebla = d ? d.niebla : [22, 60];
    e.background = new THREE.Color(cieloC); e.fog = new THREE.Fog(cieloC, ...niebla);
    const sol = new THREE.DirectionalLight(...(d ? d.sol : [0xfff0d2, 2.4])); if (d) sol.position.set(-7, 14, 6); else sol.position.set(7, 13, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.001;
    Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
    const hemi = new THREE.HemisphereLight(...(d ? d.hemi : [0xffffff, 0x3f6b86, 1.25])); e.add(sol, hemi);
    const pies = [];
    for (const [i, [x, z]] of FORMA.entries()) {
      const tipo = TERR[i], s = skinDe(skins, tipo), con = i === AMENAZA, zonas = ESQUINAS.map(({ p }) => ({ x: p[0] - x, z: p[1] - z, r: radioDe(1) })).filter(w => Math.hypot(w.x, w.z) < 1.1);
      if (tipo !== 'desierto') zonas.push({ x: 0, z: FICHA_Z, r: 0.31 });
      const cosa = con ? (sb ? crearBloqueoNuevo(sb, zonas) : crearBloqueo(zonas)) : s ? crearFuturo(s, Math.random, zonas) : crearAdornos(tipo, Math.random, zonas);
      const c = casilla(tipo, s, cosa); c.position.set(x, 0, z); pies.push(c.children[0].material); e.add(c);
      if (!con) sombra(c); if (c.userData.animar) v.push(c.userData.animar);
      if (NUM[i] && !con) { const f = sf ? crearFicha(sf.id, NUM[i]) : ficha(NUM[i], x, z + FICHA_Z); if (sf) f.position.set(x, ALTO + 0.03, z + FICHA_Z); e.add(f); }
      if (i % 3 === 2) { await respiro(); if (!sigue()) { soltar(e); return null; } }
    }
    let otro = null;
    if (d) {
      otro = ponerMar({ estado: { puertos: [], casillas: FORMA.map(([x, z]) => ({ x, z })) }, escena: e, sol, hemi, playa: { color: playa }, espumas: [], mar: {}, puertos: [], muestra: true, jugando: () => false }, d.id);
      for (const p of pies) p.color.copy(playa);
      for (let i = 0; i < 2; i++) otro.cuadro(2 + i * 0.05);
      v.push(x => otro.cuadro(x));
    } else {
      // El mar de siempre: el mismo de la partida, con sus olas, sus crestas y la espuma en la costa. Sin las visitas del kraken y compañía.
      const uT = { value: 0 }, uB = { value: 1 }, mar = crearMar(uT, uB), oceano = new Oceano(mar, uB, lienzo, [5.7, 12]); oceano.falta = Infinity;
      const borde = new THREE.CylinderGeometry(1.36, 1.36, 0.012, 6), blanco = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false });
      const espumas = FORMA.map(([x, z]) => { const q = new THREE.Mesh(borde, blanco); q.position.set(x, 0.012, z); return q; });
      e.add(mar, oceano.g, ...espumas);
      v.push((x, dt) => {
        uT.value = x; oceano.cuadro(x, dt, cam, true);
        const s = 1 + Math.sin(x * 0.9) * 0.035; for (const q of espumas) q.scale.set(s, 1, s); blanco.opacity = 0.3 + Math.sin(x * 0.9 + 1.2) * 0.14;
      });
    }
    return { e, v, niebla, otro, gente: new THREE.Group(), alto: d && d.vista ? Math.max(0.56, Math.min(0.95, Math.atan2(d.vista[1], Math.hypot(d.vista[0], d.vista[2])))) : 0.72, quitar() { if (otro) otro.quitar(); soltar(e); } };
  }
  // Lo que está pasando con el pueblo que aparece: lo mínimo del mundo del juego que pide la aparición.
  function crearObra() {
    const piezas = new THREE.Group(); m.e.add(piezas);
    return { de: m, r, piezas, tiempo: 0, anims: [], animar(dur, fn) { this.anims.push({ t: 0, dur, fn }); }, sacarPieza() {},
      cuadro(dt) { this.tiempo += dt; const l = this.anims; this.anims = []; for (const a of l) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(k); if (k < 1) this.anims.push(a); } } };
  }
  // nace: el pueblo propio llega con la aparición de su imperio y la cámara se acerca a verlo.
  function sentar(gente, nace = false) {
    if (!m) return;
    if (obra) { if (obra.de === m) { soltar(obra.piezas); obra.piezas.removeFromParent(); } obra = null; } cerca = 0;
    soltar(m.gente); m.gente.removeFromParent(); m.gente = new THREE.Group(); m.e.add(m.gente);
    const yo = Math.max(0, gente.findIndex(g => g.yo));
    gente.forEach((g, i) => {
      const { p, q } = ESQUINAS[ORDEN[(i - yo + gente.length) % gente.length]], nivel = i === yo && gente.length > 1 ? 2 : 1, o = sombra(crearConstruccion(g.civ, nivel, g.tinte)), c = sombra(crearCaminoNuevo(g.civ, g.tinte, false));
      o.position.set(p[0], ALTO, p[1]); o.scale.setScalar(ESCALA[nivel]);
      c.userData.recortar(nivel, 0, PUNTA_GRANDE); c.position.set((p[0] + q[0]) / 2, ALTO, (p[1] + q[1]) / 2); c.rotation.y = -Math.atan2(q[1] - p[1], q[0] - p[0]);
      m.gente.add(o, c);
      if (nace && i === yo && !calmo.matches) {
        const ob = obra = crearObra(); o.visible = false; cerca = 9;
        ob.animar(0.65, k => {
          if (k < 1) return;
          const dura = nacer(ob, g.civ, 'aldea', o, { escala: ESCALA[nivel], r: radioDe(nivel), color: g.tinte }); o.visible = !dura; cerca = dura + 1.1;
          if (alNacer) alNacer(g.civ, dura);
        });
      }
    });
  }
  // Los dos dados flotan sobre el mar, adelante a la derecha: uno muestra su figura y el otro gira.
  function tirar(id) {
    if (!m) return;
    if (m.dados) { soltar(m.dados); m.dados.removeFromParent(); }
    const g = m.dados = new THREE.Group(); m.rodar = []; m.e.add(g);
    [[3.35, 3.75, 0.72], [4.5, 2.75, 0.6]].forEach(([x, z, k], i) => {
      const d = crearDado(id || 'clasico'), { vida, cae } = d.userData, eje = new THREE.Group(); sombra(d); d.scale.setScalar(k); eje.position.set(x, 0, z); eje.add(d); g.add(eje);
      m.rodar.push(s => {
        d.position.y = 0.75 + Math.sin(s * 1.5 + i * 2) * 0.07;
        if (i) d.rotation.set(0.5 + Math.sin(s * 0.7) * 0.2, s * 0.5, 0.35); else d.rotation.set(0.12, Math.sin(s * 0.6) * 0.4, 0);
        if (cae) cae(s, i ? 0 : 2.85, 1); else if (vida) vida(s, i ? 0 : 1, 2.85);
      });
    });
  }
  function mirar(dt) {
    const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h) return false;
    if (w !== W || h !== H) { W = w; H = h; r.setSize(w, h, false); }
    const b = marco(), q = lienzo.getBoundingClientRect(), tg = Math.tan(FOV * Math.PI / 360), al = m.alto;
    if (b && b.width > 40 && b.height > 40) {
      const f = { x: b.left - q.left + b.width / 2, y: b.top - q.top + b.height / 2, d: Math.max(ISLA * h / (b.width * tg), ISLA * (Math.sin(al) + 0.12) * h / (b.height * tg)) + 1.2 };
      if (!encuadre) encuadre = f; else { const k = 1 - Math.exp(-dt * 6); for (const x in f) encuadre[x] += (f[x] - encuadre[x]) * k; }
    }
    const { x, y, d } = encuadre || { x: w / 2, y: h / 2, d: 20 }, g = calmo.matches ? 0 : Math.sin(t * 0.16) * 0.22, k = Math.max(1, d / 17);
    cerca = Math.max(0, cerca - dt); foco += ((cerca ? 1 : 0) - foco) * (1 - Math.exp(-dt * 3.2));
    const [px, pz] = ESQUINAS[ORDEN[0]].p, l = d * (1 - 0.66 * foco), cx = px * foco, cy = 0.35 * foco, cz = pz * foco;
    cam.aspect = w / h; cam.position.set(cx + Math.sin(g) * Math.cos(al) * l, cy + Math.sin(al) * l, cz + Math.cos(g) * Math.cos(al) * l); cam.lookAt(cx, cy, cz);
    cam.setViewOffset(w, h, w / 2 - x, h / 2 - y, w, h);
    m.e.fog.near = m.niebla[0] * k; m.e.fog.far = m.niebla[1] * k; if (m.otro) m.otro.alcance(m.e.fog.near, m.e.fog.far);
    return true;
  }
  // La isla que se va queda pintada encima y se desvanece.
  function fundir() {
    if (!copia || !W || !lienzo.classList.contains('listo') || calmo.matches) return;
    r.render(m.e, cam); copia.width = lienzo.width; copia.height = lienzo.height; copia.getContext('2d').drawImage(lienzo, 0, 0);
    copia.getAnimations().forEach(a => a.cancel()); copia.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 750, easing: 'ease-in-out' });
  }
  function andar(ms) {
    if (!vivo) return; cuadro = requestAnimationFrame(andar); if (m) calidad.medir(ms);
    if (!m || document.hidden || ms - antes < 30) return;
    const dt = Math.min(0.1, (ms - antes) / 1000); antes = ms; if (!calmo.matches) t += dt;
    if (!mirar(dt)) return;
    if (obra) obra.cuadro(dt);
    for (const f of m.v) f(t, dt); if (m.rodar) for (const f of m.rodar) f(t);
    calidad.sombras(r); r.render(m.e, cam); lienzo.classList.add('listo');
  }
  cuadro = requestAnimationFrame(andar);
  return {
    // gente: [{ civ, tinte, yo }]. estrena: si cambió el imperio de quien está solo en su isla, su pueblo aparece de nuevo.
    poner(skins, gente, estrena) {
      const k = JSON.stringify(['mar', 'ficha', 'bandidos', ...Object.keys(TERRENOS)].map(x => (skinDe(skins, x) || {}).id || 0)), g = JSON.stringify(gente), nuevo = (skinDe(skins, 'dado') || {}).id || '', cambia = nuevo !== dado; dado = nuevo;
      if (k === clave) { if (cambia) tirar(dado); if (g !== quienes) { const era = quienes ? JSON.parse(quienes) : []; quienes = g; sentar(gente, !!m && estrena && era.length === 1 && gente.length === 1 && era[0].civ !== gente[0].civ); } return; }
      clave = k; quienes = g; const mio = ++pide; clearTimeout(espera);
      espera = setTimeout(async () => {
        const n = await armar(skins, () => vivo && mio === pide); if (!n) return;
        if (!vivo || mio !== pide) return n.quitar();
        if (m) { fundir(); m.quitar(); } m = n; sentar(JSON.parse(quienes)); tirar(dado);
      }, m ? 180 : 0);
    },
    soltar() { vivo = false; pide++; clearTimeout(espera); cancelAnimationFrame(cuadro); dejar(); if (m) m.quitar(); r.dispose(); r.forceContextLoss(); },
  };
}
