// El fondo de la mesa: la isla en vivo con el mapa, los hexágonos, las fichas y la amenaza que se van a jugar,
// y las construcciones de cada jugador sentado, con su color.
import * as THREE from 'three';
import { TERRENOS } from '../juego/consts.js';
import { MARES, ponerMar } from './mares.js';
import { prepararVolcan } from './volcan.js';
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
import { entre, salta, espiral, voltear, crearDorsos, crearOla, adelante } from './losetas.js';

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
// queda: la escena que sigue. Lo que las dos comparten no se tira, para no tener que subirlo otra vez.
const soltar = (g, queda = null) => {
  const usa = new Set(); if (queda) queda.traverse(m => { usa.add(m.geometry); for (const x of [m.material].flat()) if (x) usa.add(x).add(x.map); });
  g.traverse(m => { if (m.geometry && !usa.has(m.geometry)) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); for (const x of [m.material].flat()) if (x) { if (x.map && !usa.has(x.map)) x.map.dispose(); if (!usa.has(x)) x.dispose(); } if (m.isLight && m.shadow && m.shadow.map) m.shadow.map.dispose(); });
};
const sombra = g => { g.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; };
const respiro = () => new Promise(f => setTimeout(f, 0));

// marco(): el rectángulo de la pantalla donde tiene que quedar la isla. copia: un lienzo encima, donde queda lo de antes mientras aparece lo nuevo.
// nace(civ, dura): empieza a aparecer el pueblo de ese imperio. loseta(): una casilla se planta.
// prepara(si): empieza o termina de armar otro mapa, que puede llevar un rato.
// llegada: { partir(), lista() } si se viene de la portada. Se arranca viendo lo mismo que allá, y una ola va dando vuelta la tierra y el mar hasta dejar tu isla.
// antes: { ensayar() } para armarla escondida mientras se mira la portada. Queda lista y quieta hasta salir(llegada).
export function crearMesa(lienzo, marco, copia, { nace: alNacer, loseta, prepara = () => {}, llegada = null, antes: previa = null } = {}) {
  const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true }), cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 220), calmo = matchMedia('(prefers-reduced-motion: reduce)');
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; const dejar = calidad.seguir(r);
  let m = null, clave = '', quienes = '', dado = '', pide = 0, espera = 0, t = 3, antes = 0, W = 0, H = 0, vivo = true, encuadre = null, cuadro = 0, foco = 0, cerca = 0, obra = null, previo = null;
  let guardada = !!previa, sale = () => {}; const salida = guardada ? new Promise(ok => { sale = ok; }) : null;

  function numero(i, sf) {
    const [x, z] = FORMA[i], f = sf ? crearFicha(sf.id, NUM[i]) : ficha(NUM[i], x, z + FICHA_Z);
    if (sf) f.position.set(x, ALTO + 0.03, z + FICHA_Z);
    return f;
  }
  // Una casilla con todo lo suyo: el piso, lo que lleva encima y su número.
  function hacer(i, skins) {
    const [x, z] = FORMA[i], tipo = TERR[i], s = skinDe(skins, tipo), sf = skinDe(skins, 'ficha'), sb = skinDe(skins, 'bandidos'), con = i === AMENAZA;
    const zonas = ESQUINAS.map(({ p }) => ({ x: p[0] - x, z: p[1] - z, r: radioDe(1) })).filter(w => Math.hypot(w.x, w.z) < 1.1);
    if (tipo !== 'desierto') zonas.push({ x: 0, z: FICHA_Z, r: 0.31 });
    const cosa = con ? (sb ? crearBloqueoNuevo(sb, zonas) : crearBloqueo(zonas)) : s ? crearFuturo(s, Math.random, zonas) : crearAdornos(tipo, Math.random, zonas);
    const c = casilla(tipo, s, cosa); c.position.set(x, 0, z); if (!con) sombra(c);
    let f = null;
    if (NUM[i] && !con) f = numero(i, sf);
    return { x, z, c, f, tipo, cosa };
  }
  const elegidas = skins => Object.fromEntries(['mar', 'ficha', 'bandidos', ...Object.keys(TERRENOS)].map(x => [x, (skinDe(skins, x) || {}).id || 0]));

  async function armar(skins, sigue) {
    const mar = skinDe(skins, 'mar'), d = mar && MARES.find(x => x.id === mar.id), sf = skinDe(skins, 'ficha');
    if (sf) await letraLista(sf.id);
    if (mar && mar.id === 'lava') { await prepararVolcan(); if (!sigue()) return null; }
    const e = new THREE.Scene(), v = [], playa = new THREE.Color(0xe6d6a4), cieloC = d ? d.cielo : 0x9fd2ea, niebla = d ? d.niebla : [22, 60];
    e.background = new THREE.Color(cieloC); e.fog = new THREE.Fog(cieloC, ...niebla);
    const sol = new THREE.DirectionalLight(...(d ? d.sol : [0xfff0d2, 2.4])); if (d) sol.position.set(-7, 14, 6); else sol.position.set(7, 13, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.001;
    Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
    const hemi = new THREE.HemisphereLight(...(d ? d.hemi : [0xffffff, 0x3f6b86, 1.25])); e.add(sol, hemi);
    const pies = [], losetas = [];
    for (const i of FORMA.keys()) {
      const l = hacer(i, skins); losetas.push(l); pies.push(l.c.children[0].material); e.add(l.c); if (l.f) e.add(l.f);
      if (l.c.userData.animar) v.push(l.c.userData.animar);
      { await (guardada ? cuadroSiguiente() : respiro()); if (!sigue()) { soltar(e); return null; } }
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
    return { e, v, losetas, playa, ids: elegidas(skins), giros: null, cambios: [], puestos: [], niebla, otro, gente: new THREE.Group(), alto: d && d.vista ? Math.max(0.56, Math.min(0.95, Math.atan2(d.vista[1], Math.hypot(d.vista[0], d.vista[2])))) : 0.72, quitar(queda) { if (otro) otro.quitar(); soltar(e, queda); } };
  }
  // Saca algo de la escena sin tirar los materiales que otras piezas siguen usando.
  function retirar(g, e) {
    g.removeFromParent();
    const usa = new Set(); e.traverse(o => { for (const x of [o.material].flat()) if (x) usa.add(x); });
    g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); for (const x of [o.material].flat()) if (x && !usa.has(x)) { if (x.map) x.map.dispose(); x.dispose(); } });
  }
  // Se cambió un hexágono (o la amenaza): las casillas de ese tipo dan una vuelta entera en su lugar y muestran lo nuevo.
  async function girar(skins, cuales, sigue) {
    const n = m, lista = espiral(cuales.map(i => ({ i, vieja: n.losetas[i], ...hacer(i, skins), cayo: false })));
    for (const l of lista) l.c.children[0].material.color.copy(n.playa);
    await Promise.race([Promise.all(lista.map(l => r.compileAsync(l.c, cam, n.e))).catch(() => {}), new Promise(f => setTimeout(f, 2000))]);
    if (!sigue() || m !== n) { for (const l of lista) retirar(l.c, n.e), l.f && retirar(l.f, n.e); return; }
    n.ids = elegidas(skins);
    const dorsos = crearDorsos();
    for (const l of lista) {
      // El número es el mismo: queda el que estaba.
      if (l.f) retirar(l.f, n.e);
      l.f = l.vieja.f; l.fy = l.f && l.f.position.y;
      l.c.visible = false; n.e.add(l.c); l.dorso = [dorsos.poner(l.c, l.x, l.z), dorsos.poner(l.vieja.c, l.x, l.z)];
      n.v = n.v.filter(f => f !== l.vieja.c.userData.animar); if (l.c.userData.animar) n.v.push(l.c.userData.animar);
      n.losetas[l.i] = { x: l.x, z: l.z, c: l.c, f: l.f, tipo: l.tipo, cosa: l.cosa };
    }
    let te = 0;
    n.giros = dt => {
      te += dt; let faltan = 0;
      lista.forEach((l, i) => {
        const de = 0.05 + i * 0.12, u = entre(te, de, 0.95), a = Math.PI * 2 * (u * u * (3 - 2 * u)), nueva = u >= 0.5;
        l.vieja.c.visible = !nueva; l.c.visible = nueva;
        voltear(nueva ? l.c : l.vieja.c, l.x, l.z, a, Math.sin(u * Math.PI) * 1.15);
        l.cosa.scale.set(1, Math.max(0.001, salta(entre(te, de + 0.55, 0.6))), 1);
        if (l.f) { const cae = entre(te, de + 0.85, 0.3), va = entre(te, de, 0.12); l.f.visible = va < 1 || cae > 0; l.f.scale.setScalar(cae > 0 ? 1 : Math.max(0.001, 1 - va)); l.f.position.y = l.fy + (cae > 0 ? 1.5 * (1 - cae * cae) : 0); }
        if (u >= 1 && !l.cayo) { l.cayo = true; if (loseta) loseta(); }
        if (te < de + 1.2) faltan++;
      });
      if (faltan) return;
      n.giros = null; dorsos.quitar();
      for (const l of lista) { voltear(l.c, l.x, l.z, 0); retirar(l.vieja.c, n.e); }
    };
  }
  // Algo chico que cambia y da su vuelta: fn(k) de 0 a 1. de: para poder terminarlo antes de tiempo.
  const animar = (n, dura, fn, de = '') => { fn(0); n.cambios.push({ t: 0, dura, fn, de }); };
  const suave = u => u * u * (3 - 2 * u);
  // Cambiaron los números: cada ficha salta, gira como una moneda y cae siendo la nueva.
  async function girarFichas(skins, sigue) {
    const n = m, sf = skinDe(skins, 'ficha');
    if (sf) await letraLista(sf.id);
    const lista = espiral(n.losetas.map((l, i) => ({ i, x: l.x, z: l.z, vieja: l.f })).filter(l => l.vieja));
    for (const l of lista) l.f = numero(l.i, sf);
    await Promise.race([Promise.all(lista.map(l => r.compileAsync(l.f, cam, n.e))).catch(() => {}), new Promise(f => setTimeout(f, 2000))]);
    if (!sigue() || m !== n) { for (const l of lista) retirar(l.f, n.e); return; }
    n.ids = elegidas(skins);
    for (const l of lista) { l.y = l.vieja.position.y; l.f.visible = false; n.e.add(l.f); n.losetas[l.i].f = l.f; }
    const total = lista.length * 0.05 + 0.75;
    animar(n, total, k => lista.forEach((l, i) => {
      const u = entre(k * total, i * 0.05, 0.75), nueva = u >= 0.5, f = nueva ? l.f : l.vieja;
      l.vieja.visible = !nueva; l.f.visible = nueva; f.rotation.x = Math.PI * 2 * suave(u); f.position.y = l.y + Math.sin(u * Math.PI) * 0.9;
      if (k === 1) retirar(l.vieja, n.e);
    }));
  }
  // Cambió el mapa: toda la isla nueva da una vuelta, del centro hacia afuera.
  function darVueltas(n) {
    const dorsos = crearDorsos(), lista = espiral(n.losetas.map(l => ({ ...l, fy: l.f && l.f.position.y })));
    for (const l of lista) dorsos.poner(l.c, l.x, l.z);
    let te = 0;
    n.giros = dt => {
      te += dt; let faltan = 0;
      lista.forEach((l, i) => {
        const de = 0.1 + i * 0.06, u = entre(te, de, 0.95);
        voltear(l.c, l.x, l.z, Math.PI * 2 * suave(u), Math.sin(u * Math.PI) * 1.15);
        if (l.f) { const cae = entre(te, de + 0.85, 0.3); l.f.visible = u <= 0 || cae > 0; l.f.position.y = l.fy + (cae > 0 ? 1.5 * (1 - cae * cae) : 0); }
        if (u < 1 || te < de + 1.2) faltan++;
      });
      if (faltan) return;
      n.giros = null; dorsos.quitar();
    };
  }
  // La portada se da vuelta en ola: cada hexágono de mar cae y deja ver el tuyo, y cada casilla da una vuelta entera y vuelve siendo la propia.
  const cuadroSiguiente = () => new Promise(ok => { requestAnimationFrame(ok); setTimeout(ok, 120); });
  // Hace algo justo antes del próximo cuadro. Si no se está dibujando, ya mismo.
  const enCuadro = f => (!m || m.quieta ? Promise.resolve(f()).then(cuadroSiguiente) : new Promise(ok => { const mio = previo = () => { previo = null; f(); ok(); }; setTimeout(() => { if (previo === mio) mio(); else ok(); }, 400); }));
  // Deja una isla compilada y subida a la placa de video mientras se sigue viendo la de antes. Devuelve si todavía hace falta.
  async function calentar(n, sigue) {
    mirar(0, n);
    const listos = [];
    for (const o of [...n.e.children]) { if (o.isLight || !o.visible) continue; const de = performance.now(); listos.push(r.compileAsync(o, cam, n.e).catch(() => {})); if (performance.now() - de > 3) await cuadroSiguiente(); if (!sigue()) return false; }
    const tope = ms => new Promise(f => setTimeout(f, ms));
    await Promise.race([Promise.all(listos), guardada ? salida.then(() => tope(2500)) : tope(m && !m.quieta ? 6000 : 2500)]);
    if (!sigue()) return false;
    // La primera vez que se dibuja cada cosa hay que subirla a la placa de video: va de a poco, un grupo por cuadro, así lo que se ve no se traba. Se dibuja un solo punto.
    const cosas = n.e.children.filter(o => !o.isLight && o.visible), tanda = Math.ceil(cosas.length / 14);
    for (const o of cosas) o.visible = false;
    for (let i = 0; i < cosas.length && sigue(); i += tanda) {
      const van = cosas.slice(i, i + tanda);
      await enCuadro(() => {
        for (const o of van) o.visible = true;
        mirar(0, n); r.setScissor(0, 0, 1, 1); r.setScissorTest(true); r.shadowMap.needsUpdate = true; r.render(n.e, cam); r.setScissorTest(false);
        for (const o of van) o.visible = false;
      });
    }
    for (const o of cosas) o.visible = true;
    return sigue();
  }
  // Una ola de prueba, que no se ve, para que la de verdad no espere a la placa de video. Queda guardada hasta que la otra esté lista.
  async function ensayar(n) {
    const casa = previa.ensayar(); if (!casa) return null;
    const ola = crearOla(casa, FORMA), dorsos = crearDorsos();
    for (const c of casa.casillas) { const v = ola.pintar(c); ola.g.add(v); dorsos.poner(v); }
    n.e.add(ola.g); mirar(0, n);
    await Promise.race([r.compileAsync(ola.g, cam, n.e).catch(() => {}), salida]);
    await enCuadro(() => { if (!vivo || m !== n) return; mirar(0, n); r.setScissor(0, 0, 1, 1); r.setScissorTest(true); r.render(n.e, cam); r.setScissorTest(false); });
    ola.g.removeFromParent();
    // La forma de las casillas es la misma de la portada: no se tira.
    return () => { dorsos.quitar(); ola.quitar(); for (const c of casa.casillas) c.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); };
  }
  async function preparar(n) {
    const sigue = () => vivo && m === n;
    // Primero queda todo listo: mientras tanto la portada sigue viva encima.
    if (!await calentar(n, sigue)) return;
    let soltarEnsayo = null;
    if (guardada) { soltarEnsayo = await ensayar(n); await salida; }
    try { await llegar(n, sigue); } finally { if (soltarEnsayo) soltarEnsayo(); }
  }
  async function llegar(n, sigue) {
    const primera = sigue() && llegada && llegada.partir(); if (!primera) return;
    let casa = primera;
    const ola = crearOla(casa, FORMA), dorsos = crearDorsos();
    const lista = n.losetas.map((l, i) => {
      const v = ola.pintar(casa.casillas[i]); ola.g.add(v);
      return { ...l, v, y: v.position.y, de: 0.1 + ola.demora(l.x, l.z), fy: l.f && l.f.position.y, dorso: [v, l.c].map(o => dorsos.poner(o, l.x - ola.ox, l.z - ola.oz)), cayo: false };
    });
    n.e.add(ola.g); adelante(ola.g, true); for (const l of lista) { adelante(l.c, true); if (l.f) adelante(l.f, true); }
    const ultima = Math.max(...lista.map(l => l.de)) + 0.95, fin = Math.max(ola.dura + 0.1, ultima + 0.9);
    let te = 0;
    const paso = () => {
      ola.poner(te - 0.1);
      for (const l of lista) {
        const u = entre(te, l.de, 0.95), a = Math.PI * 2 * (u * u * (3 - 2 * u)), propia = u >= 0.5;
        l.v.visible = !propia; l.c.visible = propia;
        voltear(propia ? l.c : l.v, l.x, l.z, a, Math.sin(u * Math.PI) * 1.15 + (propia ? 0 : l.y), ola.ox, ola.oz);
        l.cosa.scale.set(1, Math.max(0.001, salta(entre(te, l.de + 0.55, 0.6))), 1);
        if (l.f) { const c = entre(te, l.de + 0.8, 0.3); l.f.visible = c > 0; l.f.position.y = l.fy + 1.5 * (1 - c * c); }
        if (u >= 1 && !l.cayo) { l.cayo = true; if (loseta) loseta(); }
      }
      const g = entre(te, ultima + 0.1, 0.5), k = entre(te, ultima + 0.3, 0.5);
      adelante(n.gente, true); n.gente.visible = g > 0; n.gente.position.y = 1.6 * (1 - salta(g));
      if (n.dados) { adelante(n.dados, true); n.dados.visible = k > 0; n.dados.position.y = 1.8 * (1 - salta(k)); }
    };
    n.entrada = { pose: casa.pose, cuanto: () => te, cuadro(dt) {
      te += dt; paso();
      if (te < fin) return;
      dorsos.quitar(); n.entrada = null; ola.quitar();
      for (const l of lista) { voltear(l.c, l.x, l.z, 0); adelante(l.c, false); if (l.f) adelante(l.f, false); l.v.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
      adelante(n.gente, false); if (n.dados) adelante(n.dados, false);
    } };
    // Un ensayo que no se ve, para que la ola también quede subida. Después se pone al día con la portada, que siguió moviéndose.
    paso(); mirar(0, n);
    await Promise.race([r.compileAsync(ola.g, cam, n.e).catch(() => {}), new Promise(f => setTimeout(f, 1500))]);
    if (!vivo) return;
    r.shadowMap.needsUpdate = true; r.render(n.e, cam); await cuadroSiguiente(); await cuadroSiguiente();
    if (!vivo) return;
    casa = llegada.partir(primera);
    // La portada ya no está: queda tu isla, sin ola.
    if (!casa) { for (const l of lista) l.cayo = true; n.entrada.cuadro(99); return; }
    for (const l of lista) l.y = l.v.position.y;
    ola.actualizar(casa); n.entrada.pose = casa.pose;
    // El primer cuadro es igual a la portada: ahí se hace el cambio.
    n.entrada.cuadro(0); mirar(0, n); r.render(n.e, cam);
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
    m.sentados = JSON.stringify(gente);
    const n = m, gira = !calmo.matches && !n.quieta && !n.entrada;
    // Lo que quedaba girando termina ya, antes de rehacer a todos.
    n.cambios = n.cambios.filter(c => c.de !== 'gente' || (c.fn(1), false));
    const era = n.puestos, puestos = n.puestos = [], van = [];
    // El pueblo y su camino juntos, para darlos vuelta desde el pie del pueblo.
    const junto = (x, donde) => { const g = new THREE.Group(); g.position.set(x.p[0], ALTO, x.p[1]); donde.add(g); g.attach(x.o); g.attach(x.c); return g; };
    if (obra) { if (obra.de === m) { soltar(obra.piezas); obra.piezas.removeFromParent(); } obra = null; } cerca = 0;
    if (gira) {
      const yoAhora = Math.max(0, gente.findIndex(g => g.yo));
      gente.forEach((g, i) => {
        const k = ORDEN[(i - yoAhora + gente.length) % gente.length], a = era[k];
        if (a && (a.civ !== g.civ || a.tinte !== g.tinte)) van.push({ k, vieja: junto(a, m.e) });
      });
    }
    soltar(m.gente); m.gente.removeFromParent(); m.gente = new THREE.Group(); m.e.add(m.gente);
    const yo = Math.max(0, gente.findIndex(g => g.yo));
    gente.forEach((g, i) => {
      const k = ORDEN[(i - yo + gente.length) % gente.length], { p, q } = ESQUINAS[k], nivel = i === yo && gente.length > 1 ? 2 : 1, o = sombra(crearConstruccion(g.civ, nivel, g.tinte)), c = sombra(crearCaminoNuevo(g.civ, g.tinte, false));
      o.position.set(p[0], ALTO, p[1]); o.scale.setScalar(ESCALA[nivel]);
      c.userData.recortar(nivel, 0, PUNTA_GRANDE); c.position.set((p[0] + q[0]) / 2, ALTO, (p[1] + q[1]) / 2); c.rotation.y = -Math.atan2(q[1] - p[1], q[0] - p[0]);
      m.gente.add(o, c);
      puestos[k] = { p, o, c, civ: g.civ, tinte: g.tinte };
      if (nace && i === yo && !calmo.matches) {
        const ob = obra = crearObra(); o.visible = c.visible = false; cerca = 9;
        ob.animar(0.65, k => {
          if (k < 1) return;
          c.visible = true;
          const dura = nacer(ob, g.civ, 'aldea', o, { escala: ESCALA[nivel], r: radioDe(nivel), color: g.tinte }); o.visible = !dura; cerca = dura + 1.1;
          if (alNacer) alNacer(g.civ, dura);
        });
      }
    });
    // Cambió el imperio o el color: lo de antes se da vuelta y vuelve siendo lo nuevo. Si va a aparecer el pueblo, lo viejo solo se va girando.
    for (const v of van) {
      const x = puestos[v.k], sola = !x.o.visible, nueva = sola ? null : junto(x, n.gente), [px, pz] = x.p, d = Math.hypot(px, pz), eje = new THREE.Vector3(pz / d, 0, -px / d);
      animar(n, sola ? 0.65 : 0.95, k => {
        const u = suave(k), otra = !!nueva && k >= 0.5, g = otra ? nueva : v.vieja;
        v.vieja.visible = !otra; if (nueva) nueva.visible = otra;
        g.quaternion.setFromAxisAngle(eje, Math.PI * 2 * u); g.position.y = ALTO + Math.sin(k * Math.PI) * 1.1;
        if (sola) g.scale.setScalar(Math.max(0.001, 1 - u * u));
        if (k < 1) return;
        v.vieja.removeFromParent(); soltar(v.vieja);
        if (nueva) { n.gente.attach(x.o); n.gente.attach(x.c); nueva.removeFromParent(); }
      }, 'gente');
    }
  }
  // Los dos dados flotan sobre el mar, adelante a la derecha: uno muestra su figura y el otro gira.
  function tirar(id) {
    if (!m) return;
    const n = m, gira = !!m.dados && m.dado !== id && !calmo.matches && !m.quieta && !m.entrada;
    n.cambios = n.cambios.filter(c => c.de !== 'dados' || (c.fn(1), false));
    m.dado = id;
    if (m.dados) { soltar(m.dados); m.dados.removeFromParent(); }
    const g = m.dados = new THREE.Group(); m.rodar = []; m.e.add(g);
    [[3.35, 3.75, 0.72], [4.5, 2.75, 0.6]].forEach(([x, z, k], i) => {
      const d = crearDado(id || 'clasico'), { vida, cae } = d.userData, eje = new THREE.Group(); sombra(d); d.scale.setScalar(k); eje.position.set(x, 0, z); eje.add(d); g.add(eje);
      if (gira) animar(n, 0.9 + i * 0.15, t => { eje.rotation.y = (1 - suave(t)) * Math.PI * 4; eje.position.y = Math.sin(t * Math.PI) * 0.8; eje.scale.setScalar(Math.max(0.001, salta(t))); }, 'dados');
      m.rodar.push(s => {
        d.position.y = 0.75 + Math.sin(s * 1.5 + i * 2) * 0.07;
        if (i) d.rotation.set(0.5 + Math.sin(s * 0.7) * 0.2, s * 0.5, 0.35); else d.rotation.set(0.12, Math.sin(s * 0.6) * 0.4, 0);
        if (cae) cae(s, i ? 0 : 2.85, 1); else if (vida) vida(s, i ? 0 : 1, 2.85);
      });
    });
  }
  function mirar(dt, m0 = m) {
    const m = m0;
    const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h) return false;
    if (w !== W || h !== H) { W = w; H = h; r.setSize(w, h, false); }
    const b = marco(), q = lienzo.getBoundingClientRect(), tg = Math.tan(FOV * Math.PI / 360), alto = m.alto;
    if (b && b.width > 40 && b.height > 40) {
      const f = { x: b.left - q.left + b.width / 2, y: b.top - q.top + b.height / 2, d: Math.max(ISLA * h / (b.width * tg), ISLA * (Math.sin(alto) + 0.12) * h / (b.height * tg)) + 1.2 };
      if (!encuadre) encuadre = f; else { const k = 1 - Math.exp(-dt * 6); for (const x in f) encuadre[x] += (f[x] - encuadre[x]) * k; }
    }
    // Al llegar de la portada se mira desde donde miraba ella, y durante la ola la vista se acomoda de una sola vez.
    const en = encuadre || { x: w / 2, y: h / 2, d: 20 }, q0 = m.entrada ? entre(m.entrada.cuanto(), 0.15, 2.3) : 1, s = q0 * q0 * (3 - 2 * q0), va = (a, b) => a + (b - a) * s, p0 = m.entrada ? m.entrada.pose : { x: 0, y: 0, d: 0, alto: 0, a: 0, mira: 0, fov: FOV };
    const x = va(p0.x, en.x), y = va(p0.y, en.y), d = va(p0.d, en.d), al = va(p0.alto, m.alto), g = va(p0.a, calmo.matches ? 0 : Math.sin(t * 0.16) * 0.22), k = Math.max(1, d / 17);
    cerca = Math.max(0, cerca - dt); foco += ((cerca ? 1 : 0) - foco) * (1 - Math.exp(-dt * 3.2));
    const [px, pz] = ESQUINAS[ORDEN[0]].p, l = d * (1 - 0.66 * foco), cx = px * foco, cy = 0.35 * foco + va(p0.mira, 0), cz = pz * foco;
    cam.fov = va(p0.fov, FOV); cam.aspect = w / h; cam.position.set(cx + Math.sin(g) * Math.cos(al) * l, cy + Math.sin(al) * l, cz + Math.cos(g) * Math.cos(al) * l); cam.lookAt(cx, cy, cz);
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
    if (!vivo) return; cuadro = requestAnimationFrame(andar); if (m && !guardada) calidad.medir(ms);
    if (!m || m.quieta || document.hidden || ms - antes < (m.entrada || m.giros || m.cambios.length || !calidad.nivel ? 0 : 30)) return;
    // Un equipo lento muestra menos cuadros, pero el giro dura lo mismo.
    const dt = Math.min(0.15, (ms - antes) / 1000); antes = ms; if (!calmo.matches) t += dt;
    if (m.entrada) m.entrada.cuadro(Math.min(dt, 0.05)); if (m.giros) m.giros(dt); if (previo) previo(); if (!mirar(dt)) return;
    if (obra) obra.cuadro(dt);
    if (m.cambios.length) m.cambios = m.cambios.filter(c => { c.t += dt; const k = Math.min(1, c.t / c.dura); c.fn(k); return k < 1; });
    for (const f of m.v) f(t, dt); if (m.rodar) for (const f of m.rodar) f(t);
    calidad.sombras(r, m.entrada ? 3 : 2); r.render(m.e, cam); lienzo.classList.add('listo');
  }
  if (import.meta.env.DEV) window.__mesa = () => m;
  cuadro = requestAnimationFrame(andar);
  return {
    // Una foto de la isla como se ve ahora, para despedirla cuando arranca la partida.
    foto() { if (!m || !W || m.quieta || m.entrada) return null; r.render(m.e, cam); const f = document.createElement('canvas'); f.width = lienzo.width; f.height = lienzo.height; f.getContext('2d').drawImage(lienzo, 0, 0); return f; },
    // gente: [{ civ, tinte, yo }]. estrena: si cambió el imperio de quien está solo en su isla, su pueblo aparece de nuevo.
    poner(skins, gente, estrena) {
      const k = JSON.stringify(elegidas(skins)), g = JSON.stringify(gente), nuevo = (skinDe(skins, 'dado') || {}).id || '', cambia = nuevo !== dado; dado = nuevo;
      if (k === clave) { if (cambia) tirar(dado); if (g !== quienes) { const era = quienes ? JSON.parse(quienes) : []; quienes = g; sentar(gente, !!m && estrena && era.length === 1 && gente.length === 1 && era[0].civ !== gente[0].civ); } return; }
      clave = k; quienes = g; const mio = ++pide; clearTimeout(espera);
      espera = setTimeout(async () => {
        const sigue = () => vivo && mio === pide;
        // Lo que está girando termina antes de empezar otra cosa.
        // Lo que se armó escondido y ya no es lo que lleva puesto se hace de nuevo.
        if (guardada && m) { m.quitar(); m = null; }
        while (m && (m.quieta || m.entrada || m.giros || m.cambios.length)) { await new Promise(f => setTimeout(f, 60)); if (!sigue()) return; }
        if (m && !calmo.matches && m.sentados === quienes) {
          const van = elegidas(skins), otras = Object.keys(van).filter(x => van[x] !== m.ids[x]);
          if (!otras.includes('mar')) {
            const cuales = TERR.map((_, i) => i).filter(i => otras.includes(TERR[i]) || (i === AMENAZA && otras.includes('bandidos')));
            if (cuales.length) await girar(skins, cuales, sigue);
            if (otras.includes('ficha')) { while (sigue() && m.giros) await new Promise(f => setTimeout(f, 60)); if (sigue()) await girarFichas(skins, sigue); }
            else if (!cuales.length) m.ids = van;
            if (sigue() && m.dado !== dado) tirar(dado);
            return;
          }
        }
        // Cambiar de mapa puede llevar un rato: se avisa, y la isla de antes sigue andando hasta que la nueva está lista.
        const cambiaMapa = !!m, avisa = cambiaMapa ? setTimeout(() => prepara(true), 350) : 0;
        let n = null;
        try { n = await armar(skins, sigue); if (n && cambiaMapa) await calentar(n, sigue); } finally { clearTimeout(avisa); if (cambiaMapa && sigue()) prepara(false); }
        if (!n) return;
        if (!sigue()) return n.quitar(m && m.e);
        const entra = (llegada || guardada) && !m && !calmo.matches, otroMar = !!m && m.ids.mar !== n.ids.mar && !calmo.matches; const deAntes = m; if (m) fundir();
        m = n; if (deAntes) setTimeout(() => deAntes.quitar(n.e), 900);
        n.quieta = entra; sentar(JSON.parse(quienes)); tirar(dado);
        if (!entra) { if (otroMar) darVueltas(n); return; }
        try { await preparar(n); } catch (err) { console.error(err); }
        if (m !== n) return;
        n.quieta = false; antes = performance.now(); if (vivo) lienzo.classList.add('listo'); if (llegada) llegada.lista();
      }, m ? 60 : 0);
    },
    // Se entró a Jugar: lo que se armó escondido sale a la vista, con la ola si hay llegada.
    salir(l) { if (!guardada) return; guardada = false; llegada = l; sale(); },
    soltar() { vivo = false; sale(); pide++; clearTimeout(espera); cancelAnimationFrame(cuadro); dejar(); if (m) m.quitar(); r.dispose(); r.forceContextLoss(); },
  };
}
