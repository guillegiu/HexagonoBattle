// Escena 3D: tablero, piezas, marcas para elegir y cámara.

import { vibra } from '../gustos.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TERRENOS, CIVS, colorDe } from '../juego/consts.js';
import { PUERTOS_EPICOS, crearPasarela } from './puertos.js';
import { nacerPuerto } from './puertos-nacer.js';
import { crearEdificio, crearCamino, crearUnion, crearBloqueo, crearPuerto, crearAdornos, caminantes, crearCaminante, FICHA_Z } from './piezas.js';
import { Dados } from './dados3d.js';
import { FUTUROS, crearFuturo } from './futuros.js';
import { TEMAS_DADO, crearDado } from './dadostema.js';
import { crearConstruccion } from './construcciones.js';
import { ESCALA, PUNTA_GRANDE, radioDe, azarFijo, baseCostera, puertaCiudad } from './despejar.js';
import { crearCaminoNuevo, crearUnionNueva } from './caminos.js';
import { ponerMar } from './mares.js';
import { FICHAS, crearFicha } from './fichas.js';
import { recorrerRuta, duraRuta } from './rutas.js';
import { caminoMasLargo } from '../juego/reglas.js';
import { BLOQUEOS, crearBloqueoNuevo } from './bloqueos.js';
import { mudar } from './mudanzas.js';
import { APARICIONES, nacer } from './apariciones.js';
import { skinDe } from './skins.js';
import { crearCartel, crearMarcoMaterial } from './materiales.js';
import { Victoria, texturaLuz } from './victoria.js';
import { Conquista } from './conquista.js';
import { Oceano, crearMar } from './oceano.js';
import { calidad } from './calidad.js';
import { aliviar, perdido } from './dibujantes.js';
import { entre, salta, espiral, voltear, crearDorsos } from './losetas.js';

const CALMO = matchMedia('(prefers-reduced-motion: reduce)');

const ALTO = 0.2;
const RESALTE_DURA = 6;
const saltito = k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);

function texturaNumero(num) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#f6ecd2';
  x.beginPath(); x.arc(64, 64, 62, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#8a7350'; x.lineWidth = 5; x.stroke();
  const fuerte = num === 6 || num === 8;
  x.fillStyle = fuerte ? '#c0281f' : '#2c241a';
  x.font = 'bold 62px Georgia, serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(num), 64, 56);
  const n = 6 - Math.abs(7 - num);
  for (let i = 0; i < n; i++) {
    x.beginPath(); x.arc(64 + (i - (n - 1) / 2) * 13, 100, 4.5, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class Mundo {
  constructor(cont) {
    this.cont = cont;
    this.nuevoDibujante();
    // El lienzo que recibe los toques es siempre este, aunque después dibuje otro.
    this.dom = this.r.domElement;
    cont.appendChild(this.dom);

    this.escena = new THREE.Scene();
    this.escena.background = new THREE.Color(0x9fd2ea);
    this.escena.fog = new THREE.Fog(0x9fd2ea, 22, 48);

    this.cam = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.cam.position.set(0, 10.6, 10.4);
    this.ctl = new OrbitControls(this.cam, this.r.domElement);
    this.ctl.target.set(0, 0, 1.3);
    this.ctl.enableDamping = true;
    this.ctl.dampingFactor = 0.14;
    this.ctl.maxPolarAngle = 1.25;
    this.ctl.minPolarAngle = 0.12;
    this.ctl.minDistance = 1.5;
    this.ctl.maxDistance = 22;
    this.ctl.autoRotateSpeed = 0.6;
    // Manejo de mapa: arrastrar mueve el tablero sobre el suelo, el botón derecho lo gira
    // y la rueda acerca hacia donde está el puntero.
    this.ctl.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    this.ctl.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
    this.ctl.screenSpacePanning = false;
    this.ctl.zoomToCursor = true;
    this.ctl.rotateSpeed = 0.55;
    this.ctl.zoomSpeed = 0.9;
    // El centro de la vista no se aleja del tablero.
    this.ctl.addEventListener('change', () => {
      const t = this.ctl.target;
      const d = Math.hypot(t.x, t.z), M = this.muestra ? 17 : 7.5;
      if (d <= M) return;
      const dx = t.x * (M / d - 1), dz = t.z * (M / d - 1);
      t.x += dx; t.z += dz;
      this.cam.position.x += dx; this.cam.position.z += dz;
    });
    this.ctl.addEventListener('start', () => {
      this.toma = null;
      this.tomarVista();
      this.vistaTocada();
      if (this.seguida) this.seguida.agarre = this.cam.position.clone();
    });
    // Un toque suelto no corta el acompañamiento de una jugada; mover, girar o acercar la vista, sí.
    this.ctl.addEventListener('end', () => {
      this.vistaTocada();
      const s = this.seguida;
      if (s && s.agarre && s.agarre.distanceTo(this.cam.position) > 0.03) this.seguida = null; else if (s) s.agarre = null;
    });
    this.r.domElement.addEventListener('wheel', () => { this.seguida = null; this.vistaTocada(); }, { passive: true });
    // Teclado: WASD o flechas mueven, Q y E giran.
    this.teclas = new Set();
    const TECLAS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    window.addEventListener('keydown', ev => {
      if (ev.target instanceof HTMLInputElement || ev.ctrlKey || ev.metaKey || ev.altKey || !TECLAS.includes(ev.code)) return;
      this.teclas.add(ev.code);
      this.seguida = null;
      this.vistaTocada();
      this.tomarVista();
      if (ev.code.startsWith('Arrow')) ev.preventDefault();
    });
    window.addEventListener('keyup', ev => this.teclas.delete(ev.code));
    window.addEventListener('blur', () => this.teclas.clear());

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x3f6b86, 1.25);
    this.escena.add(this.hemi);
    const sol = this.sol = new THREE.DirectionalLight(0xfff0d2, 2.4);
    sol.position.set(7, 13, 5);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
    sol.shadow.bias = -0.0005;
    this.escena.add(sol);

    this.uMar = { value: 0 };
    this.uBravo = { value: 1 };
    this.mar = crearMar(this.uMar, this.uBravo);
    // Si hay una partida en juego: ahí las secuencias de los mapas avanzan solas.
    this.jugando = () => false;
    this.oceano = new Oceano(this.mar, this.uBravo, this.r.domElement);
    this.escena.add(this.mar, this.oceano.g);

    this.tablero = new THREE.Group();
    this.piezas = new THREE.Group();
    this.marcas = new THREE.Group();
    this.senales = new THREE.Group();
    this.senalesFx = new THREE.Group();
    this.auras = new THREE.Group();
    // Ayudas para elegir adónde van los bandidos.
    this.pistas = new THREE.Group();
    this.tocada = null; this.mirada = null; this.levantadas = [];
    this.turno = null;
    this.escena.add(this.tablero, this.piezas, this.marcas, this.pistas, this.auras, this.senales, this.senalesFx);

    this.caminos = new Map();
    this.edificios = new Map();
    this.uniones = new Map();
    this.casillas = new Map();
    this.animaciones = [];
    this.vivos = [];
    this.fichas = new Map();
    this.alElegir = null;
    this.alInspeccionar = null;
    this.estado = null;
    this.resalte = null;
    this.barbaros = null;
    this.barbarosEn = null;
    this.mudando = null;
    this.dados = new Dados();
    this.victoria = new Victoria(this);
    this.conquista = new Conquista(this);

    this.rayo = new THREE.Raycaster();
    this.puntero = new THREE.Vector2();
    const dom = this.r.domElement;
    let abajo = null;
    dom.addEventListener('pointerdown', ev => { abajo = [ev.clientX, ev.clientY]; });
    this.seguirVista(dom);
    dom.addEventListener('pointerup', ev => {
      if (!abajo) return;
      const movido = Math.hypot(ev.clientX - abajo[0], ev.clientY - abajo[1]);
      abajo = null;
      // Con el dedo el toque se corre más que con el mouse.
      if (movido > (ev.pointerType === 'mouse' ? 6 : 14)) return;
      const m = this.bajoPuntero(ev);
      // Con el dedo no hay "pasar por encima": el primer toque muestra a quién frenan los bandidos y el segundo confirma.
      if (ev.pointerType !== 'mouse' && (m ? m.userData.clase === 'casilla' : this.tocada !== null)) {
        const id = m ? m.userData.id : null;
        if (id === null || id !== this.tocada) { this.sobre = null; this.tocada = id; this.mirarCasilla(id); return; }
      }
      if (m && this.alElegir) { this.alElegir(m.userData.clase, m.userData.id); if (this.alInspeccionar) this.alInspeccionar(null); return; }
      if (this.muestra) { const id = this.muestraEn(ev); if (id && this.alMuestra) this.alMuestra(id); return; }
      if (this.alInspeccionar) this.alInspeccionar(this.queHay(ev));
    });
    dom.addEventListener('pointermove', ev => {
      const m = this.bajoPuntero(ev) || (this.muestra && !ev.buttons && this.muestraEn(ev));
      dom.style.cursor = m ? 'pointer' : 'grab';
      dom.dataset.toca = m ? '1' : '';
      this.sobre = this.muestra ? null : m;
      if (ev.pointerType === 'mouse' && !this.muestra && this.pistasActivas()) this.mirarCasilla(m ? m.userData.id : this.tocada);
    });

    window.addEventListener('resize', () => this.ajustar());
    this.ajustar();
    this.reloj = new THREE.Clock();
    this.r.setAnimationLoop(ms => this.cuadro(ms));
  }

  nuevoDibujante() {
    const r = new THREE.WebGLRenderer({ antialias: true });
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.r = r;
    this.noSeguir = calidad.seguir(r);
    r.domElement.addEventListener('webglcontextlost', () => { if (this.r === r) this.revivir(); });
    r.domElement.addEventListener('webglcontextrestored', () => {
      if (this.r === r) r.shadowMap.needsUpdate = true;
      // Volvió tarde: ya dibuja otro.
      else r.getContext().getExtension('WEBGL_lose_context')?.loseContext();
    });
  }

  // El navegador le cortó el dibujo al mapa: pasa en celulares, por falta de memoria o al volver de otra aplicación.
  // La partida sigue, pero no se ve nada. Se hace lugar, se espera un momento a que vuelva solo y, si no, se dibuja con otro.
  revivir() {
    if (this.reviviendo) return;
    this.reviviendo = true;
    calidad.aflojar(); aliviar();
    let veces = 0;
    const probar = () => {
      if (!perdido(this.r)) { this.reviviendo = false; if (this.alPerder) this.alPerder(false); return; }
      if (!document.hidden) {
        veces++;
        try { this.cambiarDibujante(); } catch { /* todavía no deja: se vuelve a probar */ }
        if (!perdido(this.r)) return probar();
        if (veces === 3 && this.alPerder) this.alPerder(true);
      }
      setTimeout(probar, Math.min(5000, 700 * (veces + 1)));
    };
    setTimeout(probar, 900);
  }

  // Un dibujante nuevo, en un lienzo nuevo debajo del de siempre, que queda transparente para recibir los toques.
  cambiarDibujante() {
    const viejo = this.r, dejar = this.noSeguir;
    this.nuevoDibujante();
    if (perdido(this.r)) { const malo = this.r; this.noSeguir(); this.r = viejo; this.noSeguir = dejar; malo.dispose(); return; }
    dejar(); viejo.setAnimationLoop(null); viejo.dispose();
    if (viejo.domElement !== this.dom) viejo.domElement.remove();
    this.r.domElement.style.position = 'absolute'; this.r.domElement.style.inset = '0';
    this.dom.style.position = 'relative'; this.dom.style.opacity = '0';
    this.cont.insertBefore(this.r.domElement, this.dom);
    this.ajustar();
    this.r.setAnimationLoop(ms => this.cuadro(ms));
  }

  ajustar() {
    const w = this.cont.clientWidth || window.innerWidth;
    const h = this.cont.clientHeight || window.innerHeight;
    this.r.setSize(w, h);
    this.dom.style.width = w + 'px'; this.dom.style.height = h + 'px';
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.dados.cam.aspect = w / h;
    // En una pantalla angosta los dados se miran desde más lejos, para que no caigan fuera de la vista.
    const kd = Math.max(1, 0.95 / (w / h));
    this.dados.cam.position.set(0, 16 * kd, 6.8 * kd);
    this.dados.cam.lookAt(0, 0, 0.3);
    this.dados.cam.updateProjectionMatrix();
    // En pantallas angostas (un celular parado) la cámara se aleja para que entre el tablero a lo ancho.
    const lejos = this.lejania();
    this.ctl.maxDistance = this.muestra ? 55 : this.topeLejos();
    this.ponerNiebla();
    // Forma de la pantalla: parada, acostada y baja (un celular de costado) o normal. Si cambia, la vista se vuelve a centrar.
    const forma = lejos > 0.5 ? 'parada' : h < 520 ? 'baja' : 'normal';
    const antes = this.forma;
    this.forma = forma;
    if (this.muestra) { if (this.marcoMuestra) this.encuadrar(...this.marcoMuestra, true); } else if (antes !== undefined && antes !== forma) { this.camaraInicial(); this.recentrar(this.desdeLejos); }
  }

  // Hasta dónde se puede alejar la vista. Los mares que se entienden de lejos, como la tortuga, dejan más.
  topeLejos() {
    return Math.max(22 * (1 + this.lejania() * 0.55), this.miraLejana().lejos + 0.5);
  }

  // En una pantalla angosta la vista se aleja, y la niebla con ella.
  ponerNiebla() {
    const lejos = this.lejania(), [cerca, fin] = this.otroMar ? this.otroMar.niebla : [22, 48], f = this.escena.fog;
    f.near = this.muestra ? 50 : cerca + lejos * 9;
    f.far = this.muestra ? 95 : fin + lejos * 12;
    if (this.otroMar) this.otroMar.alcance(f.near, f.far);
  }

  // Cuánto hay que alejar la vista según la forma de la pantalla: 0 en una ancha, 1 en un celular parado.
  lejania() {
    return Math.min(1, Math.max(0, (0.92 / this.cam.aspect - 1) / 0.7));
  }

  apuntar(ev) {
    const b = this.r.domElement.getBoundingClientRect();
    this.puntero.set(((ev.clientX - b.left) / b.width) * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1);
    this.rayo.setFromCamera(this.puntero, this.cam);
  }

  pistasActivas() {
    const m = this.marcas.children[0];
    return !!m && m.userData.clase === 'casilla';
  }

  bajoPuntero(ev) {
    if (!this.marcas.children.length) return null;
    this.apuntar(ev);
    const g = this.rayo.intersectObjects(this.marcas.children, false);
    if (g.length) return g[0].object;
    // Con el dedo no hace falta acertarle justo a la marca: vale la más cercana al toque.
    if (ev.pointerType === 'mouse') return null;
    const b = this.r.domElement.getBoundingClientRect(), v = new THREE.Vector3();
    let mejor = null, dMin = 30;
    for (const m of this.marcas.children) {
      m.getWorldPosition(v).project(this.cam);
      if (v.z > 1) continue;
      const d = Math.hypot(b.left + (v.x + 1) / 2 * b.width - ev.clientX, b.top + (1 - v.y) / 2 * b.height - ev.clientY);
      if (d < dMin) { dMin = d; mejor = m; }
    }
    return mejor;
  }

  // Qué se tocó en el mapa: una pieza de un jugador o una casilla.
  queHay(ev) {
    if (!this.estado) return null;
    this.apuntar(ev);
    // El cartel que flota sobre la casilla elegida cuenta como la casilla, aunque detrás se vea otra.
    const r = this.resalte, cartel = r && r.tipo === 'material' && r.marco.userData.cartel;
    if (cartel && cartel.parent && cartel.visible && this.rayo.intersectObject(cartel).length) return { clase: 'casilla', id: r.id };
    const objs = [...this.caminos.values(), ...[...this.uniones.values(), ...this.edificios.values()].map(u => u.obj)];
    const g = this.rayo.intersectObjects(objs, true);
    if (g.length) {
      let o = g[0].object;
      while (o && o.userData.dueno === undefined) o = o.parent;
      if (o) return { clase: 'jugador', id: o.userData.dueno };
    }
    // Un puerto: su muelle, su barco o su cartel.
    const enPuerto = this.rayo.intersectObjects(this.puertos || [], true);
    if (enPuerto.length) {
      let o = enPuerto[0].object;
      while (o && o.userData.puerto === undefined) o = o.parent;
      if (o) return { clase: 'puerto', id: o.userData.puerto };
    }
    const p = this.rayo.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -ALTO), new THREE.Vector3());
    if (!p) return null;
    for (const c of this.estado.casillas) {
      if (Math.hypot(c.x - p.x, c.z - p.z) < 0.9) return { clase: 'casilla', id: c.id };
    }
    return null;
  }

  animar(dur, fn) {
    this.animaciones.push({ t: 0, dur, fn });
  }

  // Deja armados y compilados los dados que se van a usar, de a uno, para que la primera tirada no se trabe.
  async prepararDados(temas) {
    for (const tema of new Set(temas)) {
      await new Promise(ok => setTimeout(ok, 400));
      if (this.dados.pares[tema]) continue;
      this.dados.par(tema);
      await this.r.compileAsync(this.dados.escena, this.dados.cam);
    }
  }

  tirarDados(vals, tema) {
    return this.dados.lanzar(vals, tema);
  }

  // El mapa recién armado se prepara entero antes de mostrarse, sin trabar la página. Hasta que está, no se dibuja.
  alistar() {
    const mio = this.alistando = {};
    if (this.alVestir) this.alVestir();
    return Promise.race([Promise.resolve().then(() => this.r.compileAsync(this.escena, this.cam)).catch(() => {}), new Promise(ok => setTimeout(ok, 1800))]).then(() => { if (this.alistando === mio) this.alistando = null; });
  }

  cuadro(ms) {
    calidad.medir(ms);
    // Con la portada o la página de Tesoros delante el mapa no se ve: espera quieto. Detrás del cofre de una partida se ve, pero alcanza con la mitad de los cuadros.
    const cofre = document.getElementById('cofreabre');
    if (cofre ? !cofre.classList.contains('sobremapa') || (this.salteo = !this.salteo) : document.querySelector('#capa > .portada') || document.getElementById('tesoprop')) return;
    if (this.alistando) return;
    calidad.sombras(this.r);
    const dt = Math.min(this.reloj.getDelta(), 0.05);
    this.tiempo = (this.tiempo || 0) + dt;
    this.uMar.value = this.tiempo;
    // Una animación puede encadenar otra al terminar, por eso se recorre una copia.
    const enCurso = this.animaciones;
    this.animaciones = [];
    for (const a of enCurso) {
      a.t += dt;
      const k = Math.min(1, a.t / a.dur);
      a.fn(k);
      if (k < 1) this.animaciones.push(a);
    }
    for (const f of this.vivos) f(this.tiempo, dt);
    this.moverSeguida(dt);
    this.moverResalte(dt);
    this.moverTurno(dt);
    if (this.ruta) this.ruta.cuadro(dt);
    this.conquista.cuadro(this.tiempo, dt);
    if (this.alVestir) this.alVestir();
    this.oceano.cuadro(this.tiempo, dt, this.cam, !this.muestra && !this.otroMar);
    if (this.otroMar) this.otroMar.cuadro(this.tiempo);
    const pulso = 1 + Math.sin(this.tiempo * 5) * 0.14;
    for (const m of this.marcas.children) {
      const s = m === this.sobre ? 1.45 : pulso;
      if (m.userData.clase === 'casilla') {
        // Los aros laten en ola desde el centro; en la casilla que se mira, además, se prende el borde.
        const { aro, borde } = m.userData, on = m.userData.id === this.mirada, lat = 0.5 + Math.sin(this.tiempo * 4.5 - m.userData.lejos * 1.1) * 0.5;
        aro.material.opacity = on ? 1 : 0.55 + lat * 0.45;
        aro.scale.setScalar(on ? 1.16 : 1 + lat * 0.07);
        borde.visible = on;
        borde.material.opacity = 0.75 + Math.sin(this.tiempo * 6) * 0.25;
      } else if (m.userData.clase === 'arista') m.scale.set(1, s, s);
      else m.scale.setScalar(s);
    }
    this.levantadas.forEach((o, i) => { o.position.y = ALTO + 0.13 + Math.sin(this.tiempo * 4 + i) * 0.035; });
    this.moverConTeclas(dt);
    this.ctl.update();
    // Una pellizcada rara puede dejar la cámara sin lugar, y ahí no se ve nada: se vuelve a la vista de siempre.
    if (!Number.isFinite(this.cam.position.x + this.cam.position.y + this.cam.position.z + this.ctl.target.x + this.ctl.target.z)) { this.ctl._sphericalDelta.set(0, 0, 0); this.ctl._panOffset.set(0, 0, 0); this.ctl.target.y = 0; this.camaraInicial(); this.ctl.update(); }
    if (this.alCuadro) this.alCuadro();
    // Con el bramido del kraken todo el mapa se mece y vibra: la vista se tuerce solo para dibujar y vuelve a su lugar.
    const tiembla = CALMO.matches ? 0 : Math.max(this.oceano.temblor, this.otroMar ? this.otroMar.temblor : 0) * 0.0055 * (this.oceano.modo === 'hoy' ? 1 : vibra()), T = this.tiempo;
    if (tiembla) {
      const q = this.cam.quaternion.clone();
      this.cam.rotateX((Math.sin(T * 71) + Math.sin(T * 43)) * 0.5 * tiembla);
      this.cam.rotateY((Math.sin(T * 59 + 1) + Math.sin(T * 37)) * 0.5 * tiembla);
      this.cam.rotateZ((Math.sin(T * 47) * 0.7 + Math.sin(T * 6.5) * 2.2) * tiembla);
      this.cam.rotateX(Math.sin(T * 5.1 + 1) * 1.1 * tiembla);
      this.r.render(this.escena, this.cam);
      this.cam.quaternion.copy(q);
    } else this.r.render(this.escena, this.cam);
    if (this.dados.activo) {
      this.dados.cuadro(dt);
      this.r.autoClear = false;
      this.r.clearDepth();
      this.r.shadowMap.needsUpdate = true;
      this.r.render(this.dados.escena, this.dados.cam);
      this.r.autoClear = true;
    }
  }

  vaciar(grupo) {
    for (const hijo of [...grupo.children]) {
      grupo.remove(hijo);
      hijo.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        for (const mat of [o.material].flat()) {
          if (!mat) continue;
          if (mat.map) mat.map.dispose();
          if (mat.emissiveMap) mat.emissiveMap.dispose();
          mat.dispose();
        }
      });
    }
  }

  // Hasta dónde puede alejarse un barco desde un puerto sin chocar con otra costa.
  alcanceMar(e, p) {
    let libre = 1;
    for (let d = 1.25; d <= 5; d += 0.25) {
      const choca = [-1, 0, 1].some(lado => {
        const x = p.x + p.nx * d - p.nz * lado * 0.7, z = p.z + p.nz * d + p.nx * lado * 0.7;
        return e.casillas.some(c => Math.hypot(c.x - x, c.z - z) < 1.45);
      });
      if (choca) break;
      libre = d;
    }
    return Math.max(0.35, Math.min(3.6, libre - 0.85)) * (0.8 + Math.random() * 0.2);
  }

  // skins: hexágonos y bandidos elegidos por quien mira; sin ellos, todo original.
  // muestra: { grande, semilla } arma una isla repetible para Assets; con grande en false, como era antes.
  construir(e, skins = null, muestra = null) {
    // El paseo del final deja la mira un poco alta: el tablero nuevo arranca con la de siempre.
    this.paseando = false;
    this.ctl.target.y = 0;
    this.grande = !muestra || muestra.grande;
    // Cada casilla se puede volver a armar con los mismos adornos cuando alguien construye al lado.
    this.semilla = muestra ? muestra.semilla : 1 + Math.floor(Math.random() * 1e6);
    this.skins = skins;
    this.pendientes = new Set();
    // Con esto prendido las piezas nuevas nacen con la aparición de su imperio; si no, caen desde lo alto.
    this.tematico = false;
    this.acompana = false;
    this.seguida = this.porSeguir = null;
    this.escenaHasta = 0;
    this.naciendo = 0;
    this.sacarMar();
    this.cortarRuta();
    this.reserva = null;
    this.terrenos = new Map();
    this.muelles = [];
    this.malecones = new Map();
    this.paseando = false;
    this.cortarMudanza();
    this.conquista.quitar();
    this.victoria.cortar();
    if (this.muestra) { this.muestra = null; this.marcoMuestra = null; this.ajustar(); this.camaraInicial(); }
    this.soltar();
    this.quitarTurno();
    this.vaciar(this.tablero);
    this.vaciar(this.piezas);
    this.vaciar(this.marcas);
    this.vaciar(this.pistas);
    this.vaciar(this.senalesFx);
    this.caminos.clear();
    this.edificios.clear();
    this.uniones.clear();
    this.casillas.clear();
    this.fichas.clear();
    this.vivos = [];
    this.adornos = [];
    this.carteles = [];
    this.animaciones = [];
    this.alElegir = null;
    this.estado = e;
    this.oceano.puertos = e.puertos;
    const vivo = obj => { if (obj.userData.animar) this.vivos.push(obj.userData.animar); };

    const playa = this.playa = new THREE.MeshStandardMaterial({ color: 0xe6d6a4, roughness: 1 });
    const hex = new THREE.CylinderGeometry(0.965, 0.965, ALTO, 6);
    const hexPlaya = new THREE.CylinderGeometry(1.12, 1.2, ALTO * 0.5, 6);
    // Espuma: un borde blanco que avanza y retrocede alrededor de la costa.
    const hexEspuma = new THREE.CylinderGeometry(1.36, 1.36, 0.012, 6);
    const matEspuma = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false });
    const espumas = this.espumas = [];
    for (const c of e.casillas) {
      const g = new THREE.Group();
      g.position.set(c.x, 0, c.z);
      const base = new THREE.Mesh(hexPlaya, playa);
      base.position.y = ALTO * 0.25;
      base.receiveShadow = true;
      const skin = skinDe(skins, c.terreno);
      const tapa = new THREE.Mesh(hex, new THREE.MeshStandardMaterial({ color: skin ? skin.color : TERRENOS[c.terreno].color, roughness: 0.95, flatShading: true }));
      tapa.position.y = ALTO / 2;
      tapa.receiveShadow = true;
      base.userData.piso = 'base'; tapa.userData.piso = 'tapa';
      g.add(base, tapa);
      const lugar = { g, skin, adornos: null, numero: [], clave: null, zonas: [] };
      this.terrenos.set(c.id, lugar);
      // Para la vista simple: qué material da, y el piso del color de siempre aunque la casilla tenga skin.
      const res = TERRENOS[c.terreno].res, color = tapa.material.color.getHex();
      const cartel = res ? crearCartel(res, 0.64) : new THREE.Group();
      cartel.position.set(0, ALTO + 0.42, -0.2);
      cartel.visible = !!this.esPlano;
      g.add(cartel);
      const pintarPiso = si => tapa.material.color.set(si ? TERRENOS[c.terreno].color : color);
      pintarPiso(this.esPlano);
      this.carteles.push({ cartel, pintarPiso });
      if (c.num) {
        const ficha = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 28), new THREE.MeshStandardMaterial({ color: 0xf6ecd2 }));
        ficha.position.set(0, ALTO + 0.02, FICHA_Z);
        ficha.castShadow = true;
        const cara = new THREE.Mesh(new THREE.CircleGeometry(0.25, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texturaNumero(c.num) }));
        cara.position.set(0, ALTO + 0.042, FICHA_Z);
        g.add(ficha, cara);
        lugar.numero = [ficha, cara];
        this.fichas.set(c.id, cara.material);
      }
      this.tablero.add(g);
      this.casillas.set(c.id, g);
      const espuma = new THREE.Mesh(hexEspuma, matEspuma);
      espuma.position.set(c.x, 0.012, c.z);
      this.tablero.add(espuma);
      espumas.push(espuma);
    }
    this.vivos.push(t => {
      const s = 1 + Math.sin(t * 0.9) * 0.035;
      for (const m of espumas) m.scale.set(s, 1, s);
      matEspuma.opacity = 0.3 + Math.sin(t * 0.9 + 1.2) * 0.14;
    });

    this.tabla = new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.9 });
    this.puertos = [];
    for (const p of e.puertos) {
      const g = crearPuerto(p.tipo, this.alcanceMar(e, p));
      g.userData.puerto = this.puertos.length;
      this.puertos.push(g);
      g.position.set(p.x, 0, p.z);
      vivo(g);
      this.tablero.add(g);
      this.muelles.push({ g, tablas: [], clave: null });
    }

    if (!this.barbaros) this.camaraInicial();
    const banda = skinDe(skins, 'bandidos');
    this.bandaId = banda ? banda.id : null;
    this.barbaros = null;
    this.barbarosEn = null;
    this.ponerBloqueo(e, false);
    this.sincronizar(e, false);
  }

  talla(nivel) { return this.grande ? ESCALA[nivel] : 1.15; }

  // Lo que tiene que quedar libre en una casilla, en sus coordenadas: el círculo de cada pueblo y ciudad,
  // la puerta de cada camino y, si la ficha del número se corrió, su lugar nuevo.
  zonasDe(c, conFicha = true) {
    const e = this.estado;
    if (!this.grande) return [];
    const zonas = [];
    for (const id of c.vertices) {
      const v = e.vertices[id], ed = v.edificio;
      if (!ed) continue;
      zonas.push({ x: v.x - c.x, z: v.z - c.z, r: radioDe(ed.nivel) + 0.02 });
      if (ed.nivel === 2) for (const i of v.aristas) {
        const a = e.aristas[i];
        if (a.dueno === null) continue;
        const w = e.vertices[a.a === v.id ? a.b : a.a], d = Math.hypot(w.x - v.x, w.z - v.z), r = radioDe(2) + 0.08;
        zonas.push({ x: v.x + (w.x - v.x) / d * r - c.x, z: v.z + (w.z - v.z) / d * r - c.z, r: 0.17 });
      }
    }
    const z = this.fichaZ(c);
    if (conFicha && c.num && z < FICHA_Z) zonas.push({ x: 0, z, r: 0.27 });
    return zonas;
  }
  // La ficha del número se corre hacia el centro cuando la construcción de abajo la taparía.
  fichaZ(c) {
    const v = this.grande && c.vertices.map(id => this.estado.vertices[id]).find(q => q.z - c.z > 0.9);
    return v && v.edificio ? Math.min(FICHA_Z, v.z - c.z - radioDe(v.edificio.nivel) - 0.29) : FICHA_Z;
  }

  // Los cambios del terreno esperan a que la pieza toque el mapa (o a que la victoria suelte la última).
  luego(hacer) {
    this.pendientes.add(hacer);
    if (!this.reserva) this.animar(0.48, k => { if (k >= 1 && this.pendientes.delete(hacer)) hacer(); });
  }
  cumplir() { for (const f of [...this.pendientes]) { this.pendientes.delete(f); f(); } }

  // Deja el terreno, los muelles y la costa de acuerdo con lo que hay construido. Solo rehace lo que cambió.
  acomodar(e, animado) {
    this.cumplir();
    const hacer = f => (animado ? this.luego(f) : f());
    const firma = zonas => zonas.map(w => [w.x, w.z, w.r].map(n => n.toFixed(2)).join()).join('|');
    let turno = 0;
    for (const c of e.casillas) {
      const q = this.terrenos.get(c.id), zonas = this.zonasDe(c), clave = firma(zonas);
      if (q.clave === clave) continue;
      const caidos = { antes: q.zonas, lista: [] }, rnd = azarFijo(this.semilla + c.id);
      let nuevos = null;
      const armar = () => {
        if (nuevos) return;
        nuevos = q.skin ? crearFuturo(q.skin, rnd, zonas, caidos) : crearAdornos(c.terreno, rnd, zonas, caidos);
        nuevos.position.y = ALTO;
      };
      // Mientras la pieza cae se arma una casilla por vez, para que el juego no se trabe.
      if (animado) this.animar(0.08 + 0.09 * turno++, k => { if (k >= 1) armar(); });
      q.clave = clave;
      q.zonas = zonas;
      hacer(() => {
        armar();
        const viejos = q.adornos;
        nuevos.visible = !this.esPlano;
        if (viejos) {
          q.g.remove(viejos);
          this.vivos = this.vivos.filter(f => f !== viejos.userData.animar);
          viejos.traverse(o => { if (o.geometry) o.geometry.dispose(); });
        }
        q.adornos = nuevos;
        q.g.add(nuevos);
        if (nuevos.userData.animar) this.vivos.push(nuevos.userData.animar);
        this.adornos = [...this.terrenos.values()].map(l => l.adornos).filter(Boolean);
        if (animado && !this.esPlano) this.hundir(q.g, caidos.lista);
        const z = this.fichaZ(c);
        for (const o of q.numero) {
          const z0 = o.position.z;
          if (z0 === z) continue;
          if (animado) this.animar(0.4, k => { o.position.z = z0 + (z - z0) * k * k * (3 - 2 * k); }); else o.position.z = z;
        }
        // El cerco de los bandidos también le deja lugar.
        if (this.barbaros && this.barbarosEn === c.id && e.barbaros === c.id) { this.cortarMudanza(); this.armarBloqueo(c); }
      });
    }
    e.puertos.forEach((p, i) => {
      const q = this.muelles[i], vecina = this.grande ? [p.a, p.b].map(id => e.vertices[id]).find(v => v.edificio) : null;
      const clave = vecina ? vecina.id + ':' + vecina.edificio.nivel : '';
      if (q.clave === clave) return;
      q.clave = clave;
      hacer(() => this.ponerMuelle(e, p, q, vecina, animado));
      // Quien tiene el puerto propio de su imperio lo levanta al construir ahí, y lo ven todos.
      const dueno = vecina && e.jugadores[vecina.edificio.dueno];
      if (dueno && dueno.puerto && PUERTOS_EPICOS[dueno.civ]) {
        const viste = { civ: dueno.civ, color: colorDe(dueno), nivel: vecina.edificio.nivel };
        // Al subir a ciudad ya tenía su pasarela: se reacomoda en el momento, sin volver a los tablones.
        const tenia = q.vestido === viste.civ;
        q.vestido = viste.civ;
        if (animado && tenia) hacer(() => this.ponerPasarela(p, q, vecina, viste, 0));
        if (animado) this.esperaPuerto(dueno.civ, viste.nivel, () => {
          const dura = nacerPuerto(this, viste, q.g);
          if (!tenia) this.ponerPasarela(p, q, vecina, viste, dura * 0.2);
          if (this.alNacer) this.alNacer(viste.civ, 'camino', dura);
        });
        else hacer(() => { q.g.userData.vestir(viste); this.ponerPasarela(p, q, vecina, viste, 0); });
      }
    });
    // Donde una construcción se asoma al mar, un malecón la sostiene hasta el agua.
    if (this.grande) for (const v of e.vertices) {
      if (!v.edificio || v.casillas.length === 3) continue;
      const nivel = v.edificio.nivel, previo = this.malecones.get(v.id);
      if (previo && previo.nivel === nivel) continue;
      const obj = baseCostera(radioDe(nivel), ALTO, (x, z) => e.casillas.some(c => Math.hypot(c.x - v.x - x, c.z - v.z - z) < 0.9), azarFijo(this.semilla + 500 + v.id), this.playa);
      obj.position.set(v.x, 0, v.z);
      this.malecones.set(v.id, { nivel, obj });
      hacer(() => {
        if (previo) {
          this.tablero.remove(previo.obj);
          this.vivos = this.vivos.filter(f => f !== previo.obj.userData.animar);
          previo.obj.traverse(o => { if (o.geometry) o.geometry.dispose(); });
        }
        this.tablero.add(obj);
        this.vivos.push(obj.userData.animar);
        if (animado) this.animar(0.45, k => { obj.position.y = -0.24 * (1 - k) * (1 - k); });
      });
    }
  }

  // El puerto se transforma apenas termina de llegar la construcción que lo gana.
  esperaPuerto(civ, nivel, f) {
    const dura = this.tematico && APARICIONES[civ] ? APARICIONES[civ].dura[nivel === 2 ? 'ciudad' : 'aldea'] : 0.5;
    this.animar(Math.max(0.3, dura - 0.35), k => { if (k >= 1) f(); });
  }

  // La pasarela propia del imperio, del borde de la construcción al muelle. La otra esquina ya no se puede ocupar: queda sin tablón.
  ponerPasarela(p, q, v, viste, dura) {
    for (const m of q.tablas) { this.tablero.remove(m); m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    const bx = q.lugar.x + p.nx * 0.13, bz = q.lugar.z + p.nz * 0.13, dx = bx - v.x, dz = bz - v.z, d = Math.hypot(dx, dz);
    const r = radioDe(viste.nivel) - 0.03, largo = d - r + 0.03, baja = ALTO + 0.035 - 0.142, m = crearPasarela(viste.civ, viste.color, Math.hypot(largo, baja));
    m.position.set(v.x + dx / d * r, ALTO + 0.035, v.z + dz / d * r);
    m.rotation.set(0, -Math.atan2(dz, dx), -Math.atan2(baja, largo), 'YXZ');
    this.tablero.add(m);
    q.tablas = [m];
    if (dura) { m.scale.x = 0.001; this.animar(dura, k => { m.scale.x = Math.max(0.001, k); }); }
  }

  // Los adornos que quedaron debajo de una construcción nueva se hunden en el suelo.
  hundir(g, lista) {
    if (!lista.length) return;
    const capa = new THREE.Group(), pose = lista.map(o => [o.position.y, o.scale.y]);
    capa.position.y = ALTO;
    capa.add(...lista);
    g.add(capa);
    this.animar(0.45, k => {
      lista.forEach((o, i) => { o.position.y = pose[i][0] - k * k * 0.35; o.scale.y = pose[i][1] * (1 - k * 0.75); });
      if (k >= 1) { g.remove(capa); capa.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    });
  }

  // Muelle y pasarelas. Con una construcción al lado, el muelle se corre a lo largo de la costa y mar adentro,
  // el barco queda del otro lado y la pasarela sale del borde de la construcción.
  ponerMuelle(e, p, q, vecina, animado) {
    const g = q.g;
    const lado = vecina ? Math.sign((p.x - vecina.x) * -p.nz + (p.z - vecina.z) * p.nx) : 0, corre = vecina ? (vecina.edificio.nivel === 2 ? 0.22 : 0.1) : 0, sale = vecina ? 0.1 : 0;
    const px = p.x - p.nz * lado * corre + p.nx * sale, pz = p.z + p.nx * lado * corre + p.nz * sale;
    const x0 = g.position.x, z0 = g.position.z;
    q.lugar = { x: px, z: pz };
    if (animado) this.animar(0.4, k => { const s = k * k * (3 - 2 * k); g.position.set(x0 + (px - x0) * s, 0, z0 + (pz - z0) * s); }); else g.position.set(px, 0, pz);
    g.rotation.y = -Math.atan2(p.nz, p.nx);
    g.scale.z = lado < 0 ? -1 : 1;
    for (const m of q.tablas) { this.tablero.remove(m); m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    q.tablas = [];
    const bx = px + p.nx * 0.24, bz = pz + p.nz * 0.24;
    for (const vid of [p.a, p.b]) {
      const v = e.vertices[vid], dx = bx - v.x, dz = bz - v.z, d = Math.hypot(dx, dz);
      let m;
      if (v === vecina) {
        const r = radioDe(v.edificio.nivel) - 0.03, largo = d - r + 0.05, baja = ALTO + 0.035 - 0.13;
        m = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(largo, baja), 0.022, 0.12), this.tabla);
        m.position.set(v.x + dx / d * (r + largo / 2), 0.13 + baja / 2, v.z + dz / d * (r + largo / 2));
        m.rotation.set(0, -Math.atan2(dz, dx), -Math.atan2(baja, largo), 'YXZ');
      } else {
        m = new THREE.Mesh(new THREE.BoxGeometry(d, 0.02, 0.06), this.tabla);
        m.position.set((v.x + bx) / 2, 0.125, (v.z + bz) / 2);
        m.rotation.y = -Math.atan2(dz, dx);
      }
      m.castShadow = true;
      this.tablero.add(m);
      q.tablas.push(m);
    }
  }

  // Una puerta donde el camino m (de la arista a) llega a la muralla de una ciudad. Va pegada al camino y se mueve con él.
  ponerPuertas(m, a, e, color, animado) {
    if (!this.grande) return;
    const hechas = m.userData.puertas || (m.userData.puertas = {});
    [a.a, a.b].forEach((id, i) => {
      const ed = e.vertices[id].edificio;
      if (hechas[id] || !ed || ed.nivel !== 2) return;
      const p = hechas[id] = puertaCiudad(color);
      p.position.x = (i ? 1 : -1) * (0.5 - radioDe(2) + 0.012);
      p.rotation.y = i ? Math.PI : 0;
      const sumar = () => { m.add(p); this.aparecer(p, animado); };
      if (animado) this.luego(sumar); else sumar();
    });
  }

  // Arma el cerco de los bandidos para esa casilla, dejando libres las ciudades que la tocan.
  armarBloqueo(c) {
    const zonas = this.zonasDe(c), clave = JSON.stringify(zonas), previo = this.barbaros;
    if (previo && previo.userData.clave === clave) return previo;
    const banda = skinDe(this.skins, 'bandidos');
    const b = this.barbaros = banda ? crearBloqueoNuevo(banda, zonas) : crearBloqueo(zonas, this.fichaZ(c));
    b.userData.clave = clave;
    if (previo) {
      b.position.copy(previo.position);
      if (b.userData.senal && previo.userData.senal) b.userData.senal.visible = previo.userData.senal.visible;
      this.sacarPieza(previo);
    }
    if (b.userData.animar) this.vivos.push(b.userData.animar);
    this.piezas.add(b);
    return b;
  }

  // Lleva la vista hasta una jugada (x, z), la deja unos segundos y la devuelve adonde estaba.
  // Si llega otra jugada mientras tanto, va a esa y vuelve al mismo lugar de antes.
  // Se resuelve en el cuadro siguiente: recién ahí se sabe si queda algo por elegir en el mapa.
  acompanar(p, dura = 1.5) { if (!this.enCinematica && !(this.seguida && this.seguida.historia && !this.seguida.vuelve) && performance.now() > (this.escenaHasta || 0)) this.porSeguir = { x: p.x, z: p.z, dura }; }
  // Para un logro: primero la construcción que lo consiguió, después la isla entera y centrada mientras corre la escena
  // (dura, en segundos), y al final la vista de antes. Devuelve en cuántos milisegundos queda centrada, o 0 si la cámara no se mueve.
  acompanarLogro(dura, minimo = 0) {
    const q = this.porSeguir;
    if (!q) return 0;
    this.porSeguir = null;
    if (!this.empezarSeguida({ ...q, fija: true })) return 0;
    const s = this.seguida, llega = (s.dur + q.dura + 1.05) * 1000, listo = Math.max(llega, minimo), lado = s.casa.c.clone().sub(s.casa.t);
    // La misma vista que la del botón Centrar, pero desde el lado en que cada uno tenga girado el mapa.
    s.luego = { ...this.centroGirado(lado), queda: (listo - llega) / 1000 + dura + 0.4 };
    this.escenaHasta = performance.now() + listo + dura * 1000;
    return listo;
  }
  empezarSeguida({ x, z, dura, fija = false }) {
    const p = { x, z };
    if (!this.acompana || this.muestra || this.paseando || this.alElegir || document.hidden || !this.estado || this.estado.fase === 'fin') return;
    const t = this.ctl.target, c = this.cam.position, s = this.seguida;
    if (s && s.agarre) return;
    const casa = s ? s.casa : this.centraSolo && this.quieta() ? this.casaDeTurno() : { t: t.clone(), c: c.clone() }, lado = casa.c.clone().sub(casa.t), lejos = lado.length();
    // Con la vista ya cerca y la jugada a la vista no hace falta moverse.
    const largo = Math.min(lejos, Math.max(6.2, Math.min(lejos * 0.62, 8.2 * (1 + this.lejania() * 0.5))));
    if (!fija && !s && lejos < 8 && Math.hypot(t.x - p.x, t.z - p.z) < 1.8) return;
    const meta = new THREE.Vector3(p.x, 0, p.z + 0.35);
    this.seguida = { casa, de: { t: t.clone(), c: c.clone() }, a: { t: meta, c: meta.clone().add(lado.setLength(largo)) }, k: 0, dur: 0.65, queda: dura, vuelve: false, agarre: null, fija };
    return true;
  }
  // Cada vez que alguien mueve la vista a mano. Mover el mapa descarta el centrado que estuviera por hacerse.
  vistaTocada() { this.vistaMovida = performance.now(); this.porCentrar = false; }
  // Nadie está moviendo el mapa ni lo movió recién.
  quieta() { return !this.teclas.size && performance.now() - (this.vistaMovida || 0) > 4000; }
  // La vista del botón Centrar, pero desde el lado en que cada uno tenga girado el mapa.
  centroGirado(lado = this.cam.position.clone().sub(this.ctl.target)) {
    const { t, c } = this.vistaCentrada(), eje = new THREE.Vector3(0, 1, 0), giro = Math.atan2(lado.x, lado.z);
    return { t: t.applyAxisAngle(eje, giro), c: c.applyAxisAngle(eje, giro) };
  }
  // Cómo es la vista de lejos en este mar: hacia dónde mira y a qué distancia entra todo.
  miraLejana() {
    let [x, y, z, lejos, parado] = (this.otroMar && this.otroMar.vista) || [0.22, 0.52, 0.82, 21];
    if (parado && this.cam.aspect < 0.9) [x, z] = parado;
    return { x, y, z, lejos: lejos * Math.min(parado || lejos > 21 ? 2.1 : 1.6, Math.max(1, 1.25 / this.cam.aspect)) };
  }
  // Dónde descansa la vista: de lejos mientras juega otro, para disfrutar el paisaje, y centrada en el turno propio.
  casaDeTurno(lado = this.cam.position.clone().sub(this.ctl.target)) {
    if (!this.desdeLejos) return this.centroGirado(lado);
    const { x, y, z, lejos } = this.miraLejana(), giro = Math.atan2(lado.x, lado.z), r = Math.hypot(x, z);
    // En un celular parado la isla sube y queda algo más cerca, para que no la tapen los botones.
    const parada = this.forma === 'parada', t = new THREE.Vector3(Math.sin(giro), 0, Math.cos(giro)).multiplyScalar(parada ? 4.2 : 0);
    return { t, c: new THREE.Vector3(Math.sin(giro) * r, y, Math.cos(giro) * r).setLength(lejos * (parada ? 0.92 : 1)).add(t) };
  }
  // Pide ir a esa vista con suavidad. Se hace apenas se pueda: sin nadie moviendo el mapa y sin otra escena.
  recentrar(lejos = false) {
    this.desdeLejos = lejos;
    if (!this.centraSolo) return;
    const q = this.enCinematica, s = this.seguida;
    // En la vista cinemática no se mueve nada, pero al salir se vuelve a la que corresponde.
    if (q) { q.casa = this.casaDeTurno(q.casa.c.clone().sub(q.casa.t)); return; }
    // Si está mostrando una jugada, de ahí va derecho.
    if (s && !s.vuelve && !s.agarre && this.quieta()) { s.casa = this.casaDeTurno(s.casa.c.clone().sub(s.casa.t)); this.porCentrar = false; } else this.porCentrar = true;
  }
  volverAlCentro() {
    if (this.seguida || this.porSeguir || this.paseando || this.muestra || (this.alElegir && this.desdeLejos) || document.hidden || !this.quieta() || !this.estado || this.estado.fase === 'fin') return;
    this.porCentrar = false;
    const t = this.ctl.target.clone(), c = this.cam.position.clone(), casa = this.casaDeTurno();
    if (t.distanceTo(casa.t) + c.distanceTo(casa.c) < 0.3) return;
    this.seguida = { casa, de: { t, c }, a: casa, k: 0, dur: this.desdeLejos ? 2 : 1.2, queda: 0, vuelve: true, agarre: null, fija: true };
  }
  moverSeguida(dt) {
    if (this.porCentrar) this.volverAlCentro();
    if (this.porSeguir) { const q = this.porSeguir; this.porSeguir = null; this.empezarSeguida(q); }
    const s = this.seguida;
    if (!s || s.agarre) return;
    if (!this.estado || this.estado.fase === 'fin' || this.paseando) { this.seguida = null; return; }
    if (s.lejana && s.k >= 1) return;
    // Si toca elegir un lugar en el mapa, se vuelve enseguida para verlo entero.
    if (this.alElegir && !s.vuelve && !s.fija) s.queda = 0;
    if (s.k < 1) {
      s.k = Math.min(1, s.k + dt / s.dur);
      const q = s.k * s.k * (3 - 2 * s.k);
      this.ctl.target.lerpVectors(s.de.t, s.a.t, q);
      this.cam.position.lerpVectors(s.de.c, s.a.c, q);
      if (s.k >= 1 && s.vuelve) { this.seguida = null; if (s.deLejos) this.ctl.maxDistance = this.topeLejos(); }
      if (s.k >= 1 && s.lejana && !CALMO.matches) { this.ctl.autoRotateSpeed = 0.35; this.ctl.autoRotate = true; }
      return;
    }
    s.queda -= dt;
    if (s.queda <= 0 && s.luego) {
      const { t, c, queda } = s.luego;
      Object.assign(s, { de: { t: this.ctl.target.clone(), c: this.cam.position.clone() }, a: { t, c }, k: 0, dur: 0.9, queda, luego: null });
    } else if (s.queda <= 0) Object.assign(s, { de: { t: this.ctl.target.clone(), c: this.cam.position.clone() }, a: s.casa, k: 0, dur: 0.9, vuelve: true });
  }

  // Vista cinemática: sube y se aleja hasta que entra todo el mapa con lo que lo rodea, y gira despacio. Devuelve si se pudo.
  verCinematica() {
    if (this.muestra || this.paseando || this.alElegir || this.cine || !this.estado || this.estado.fase === 'fin') return false;
    const t = this.ctl.target.clone(), c = this.cam.position.clone(), casa = this.seguida ? this.seguida.casa : { t, c };
    const { x, y, z, lejos } = this.miraLejana();
    this.ctl.maxDistance = Math.max(this.ctl.maxDistance, lejos + 0.5);
    this.enCinematica = { casa };
    this.porSeguir = null; this.porCentrar = false;
    this.seguida = { casa, de: { t, c }, a: { t: new THREE.Vector3(), c: new THREE.Vector3(x, y, z).setLength(lejos) }, k: 0, dur: CALMO.matches ? 0.01 : 2.4, queda: 0, vuelve: false, agarre: null, fija: true, lejana: true };
    return true;
  }
  dejarCinematica() {
    const q = this.enCinematica;
    this.enCinematica = null;
    this.ctl.autoRotate = false;
    if (!q || !this.estado || this.estado.fase === 'fin') { this.seguida = null; return; }
    this.seguida = { casa: q.casa, de: { t: this.ctl.target.clone(), c: this.cam.position.clone() }, a: q.casa, k: 0, dur: CALMO.matches ? 0.01 : 1.2, queda: 0, vuelve: true, agarre: null, fija: true, deLejos: true };
  }
  camaraInicial() {
    this.toma = null;
    this.seguida = this.porSeguir = null;
    this.porCentrar = false;
    const { t, c } = this.vistaCentrada();
    this.cam.position.copy(c);
    this.ctl.target.copy(t);
  }
  vistaCentrada() {
    const k = this.lejania();
    // En una pantalla baja el panel de abajo tapa buena parte: la vista se aleja un poco y el tablero sube.
    const b = this.forma === 'baja' ? 1 : 0;
    // En un celular parado el tablero sube, para quedar centrado entre los jugadores y el panel, y entra con sus puertos.
    // El último paso atrás deja aire alrededor de la isla, para que también se vea el mar.
    const t = new THREE.Vector3(0, 0, 1.3 + 1.1 * k + 1.7 * b), c = new THREE.Vector3(0, 10.6 + 11.6 * k + 0.8 * b, 10.4 + 4.6 * k + 2.2 * b);
    return { t, c: c.sub(t).multiplyScalar(b ? 1.03 : 1.14 - 0.06 * k).add(t) };
  }

  // Corre la vista para que el centro de la isla quede en ese punto de la pantalla (de 0 a 1), sin cambiar el ángulo ni la distancia.
  centrarEn(x, y) {
    const { cam, ctl } = this;
    cam.lookAt(ctl.target); cam.updateMatrixWorld();
    const en = (a, b) => { this.rayo.setFromCamera(new THREE.Vector2(a * 2 - 1, 1 - b * 2), cam); return this.rayo.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); };
    const p = en(x, y); if (!p) return;
    p.y = 0;
    cam.position.sub(p); ctl.target.sub(p);
  }

  // Muestrario para revisar todas las piezas: terrenos, edificios y caminos de cada civilización, puertos y bandidos.
  mesaMuestra() {
    this.sacarMar();
    this.cortarRuta();
    this.cortarMudanza();
    this.conquista.quitar();
    this.victoria.cortar();
    this.soltar();
    this.quitarTurno();
    this.vaciar(this.tablero);
    this.vaciar(this.piezas);
    this.vaciar(this.marcas);
    this.vaciar(this.pistas);
    this.vaciar(this.senalesFx);
    this.caminos.clear();
    this.edificios.clear();
    this.uniones.clear();
    this.casillas.clear();
    this.fichas.clear();
    this.vivos = [];
    this.adornos = [];
    this.carteles = [];
    this.animaciones = [];
    this.alElegir = null;
    this.estado = null;
    this.barbaros = null;
    this.muestra = [];
    this.ajustar();
    const poner = (obj, x, z, y = ALTO) => {
      obj.position.set(x, y, z);
      if (obj.userData.animar) this.vivos.push(obj.userData.animar);
      this.tablero.add(obj);
      return obj;
    };
    const cartel = (texto, x, z, y = 0.95, ancho = 1.7) => {
      const c = document.createElement('canvas');
      c.width = 384; c.height = 80;
      const k = c.getContext('2d');
      k.fillStyle = 'rgba(28,24,18,0.88)';
      k.beginPath(); k.roundRect(2, 2, 380, 76, 18); k.fill();
      k.fillStyle = '#f6d98a';
      k.font = 'bold 40px Georgia, serif';
      k.textAlign = 'center'; k.textBaseline = 'middle';
      k.fillText(texto, 192, 42, 360);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
      s.scale.set(ancho, ancho * (80 / 384), 1);
      s.position.set(x, y, z);
      s.renderOrder = 6;
      this.tablero.add(s);
    };
    const hex = (color, x, z, adornos) => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.2, ALTO * 0.5, 6), new THREE.MeshStandardMaterial({ color: 0xe6d6a4, roughness: 1 }));
      base.position.y = ALTO * 0.25;
      const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.965, 0.965, ALTO, 6), new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true }));
      tapa.position.y = ALTO / 2;
      tapa.receiveShadow = true;
      g.add(base, tapa);
      g.position.set(x, 0, z);
      this.tablero.add(g);
      poner(adornos, x, z);
    };
    return { poner, cartel, hex };
  }

  galeria() {
    const { poner, cartel, hex } = this.mesaMuestra();
    const hexBase = (terreno, x, z) => hex(TERRENOS[terreno].color, x, z, crearAdornos(terreno, Math.random));

    // Terrenos, y uno más cercado por los bandidos.
    Object.keys(TERRENOS).forEach((t, i) => {
      const x = -7.5 + i * 2.4;
      hexBase(t, x, -5);
      cartel(TERRENOS[t].nombre, x, -5, 1.75);
    });
    hexBase('pradera', 6.9, -5);
    poner(crearBloqueo(), 6.9, -5);
    cartel('Amenaza', 6.9, -5, 1.75);

    // Mesa con las piezas de cada civilización.
    const mesa = new THREE.Mesh(new THREE.BoxGeometry(10.6, ALTO, 0.85 + Object.keys(CIVS).length * 1.55), new THREE.MeshStandardMaterial({ color: 0x9cc46a, roughness: 1 }));
    mesa.position.set(-2.6, ALTO / 2, -2.675 + Object.keys(CIVS).length * 0.775);
    mesa.receiveShadow = true;
    this.tablero.add(mesa);
    ['Pueblo', 'Ciudad', 'Camino', 'Cruce de caminos'].forEach((n, i) => cartel(n, [-5, -3.2, -1.4, 0.9][i], -2.75, 0.5, 1.5));
    Object.keys(CIVS).forEach((civ, i) => {
      const z = -1.7 + i * 1.55;
      const color = CIVS[civ].color;
      cartel(CIVS[civ].nombre, -7.1, z, 0.55, 1.4);
      poner(crearConstruccion(civ, 1, color), -5, z).scale.setScalar(1.5);
      poner(crearConstruccion(civ, 2, color), -3.2, z).scale.setScalar(1.5);
      poner(crearCaminoNuevo(civ, color, true), -1.4, z).scale.setScalar(1.5);
      const angulos = [Math.PI, -Math.PI / 3, Math.PI / 3];
      poner(crearUnionNueva(civ, color, angulos), 0.9, z);
      for (const a of angulos) {
        const m = poner(crearCaminoNuevo(civ, color), 0.9 + Math.cos(a) * 0.5, z + Math.sin(a) * 0.5);
        m.rotation.y = -a;
      }
    });

    // Puertos, sobre el agua.
    [...Object.keys(TERRENOS).map(t => TERRENOS[t].res).filter(Boolean), null].forEach((tipo, i) => {
      const g = crearPuerto(tipo, 1.6);
      poner(g, 3.6 + (i % 2) * 3.4, -1.9 + Math.floor(i / 2) * 2.6, 0);
    });
    cartel('Puertos', 5.6, -2.9, 1.4);

    this.verMuestra('todo', true);
  }

  // Partes del muestrario a las que se puede saltar: x y z de cada extremo.
  verMuestra(parte, ya = false) {
    const n = Object.keys(CIVS).length;
    const zonas = { todo: [-8.8, 8.8, -6.2, 13.4], terrenos: [-8.8, 8.2, -6.2, -3.8], imperios: [-8.2, 2.6, -3, -1 + (n - 1) * 1.55], puertos: [1.8, 9, -3, 5] };
    this.encuadrar(...(zonas[parte] || zonas.todo), ya);
  }

  // Agregados futuros: casillas de prueba de un material, con la actual a la izquierda para comparar.
  galeriaHex(terreno) {
    const { cartel, hex } = this.mesaMuestra();
    // Un material solo va en dos filas, para verlo más grande; todos juntos, uno por fila.
    const una = (t, fila, filas, porFila) => {
      const lista = [null, ...FUTUROS[t]];
      lista.forEach((v, i) => {
        const f = fila + Math.floor(i / porFila), enFila = Math.min(porFila, lista.length - Math.floor(i / porFila) * porFila);
        const x = ((i % porFila) - (enFila - 1) / 2) * 2.7, z = (f - (filas - 1) / 2) * 3.3;
        hex(v ? v.color : TERRENOS[t].color, x, z, v ? crearFuturo(v) : crearAdornos(t, Math.random));
        cartel(v ? v.nombre : TERRENOS[t].nombre + ' actual', x, z + 1.42, 0.12, 2);
        this.muestra.push({ id: v ? v.id : 'actual', x, z, r: 1 });
        if (t === 'desierto') return;
        // La ficha del número va siempre, para ver cómo convive con cada adorno.
        const cara = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 28), new THREE.MeshStandardMaterial({ color: 0xf6ecd2 }));
        cara.position.set(x, ALTO + 0.02, z + FICHA_Z);
        const num = new THREE.Mesh(new THREE.CircleGeometry(0.25, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texturaNumero([8, 5, 9, 4, 10, 6][i]) }));
        num.position.set(x, ALTO + 0.042, z + FICHA_Z);
        this.tablero.add(cara, num);
      });
      return Math.min(porFila, lista.length);
    };
    const ts = terreno === 'todos' ? Object.keys(FUTUROS) : [terreno];
    const solo = ts.length === 1, filas = solo ? 2 : ts.length;
    const col = Math.max(...ts.map((t, i) => una(t, i, filas, solo ? 3 : 9)));
    this.encuadrar(-col * 1.35, col * 1.35, -filas * 1.65 + 0.2, filas * 1.65 + 0.3, true);
  }

  galeriaDados() {
    const { poner, cartel } = this.mesaMuestra();
    const col = 7, filas = Math.ceil(TEMAS_DADO.length / col);
    const tabla = new THREE.Mesh(new THREE.BoxGeometry(col * 2.3 + 0.5, ALTO, filas * 3.5 + 0.4), new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.9 }));
    tabla.position.y = ALTO / 2;
    tabla.receiveShadow = true;
    this.tablero.add(tabla);
    TEMAS_DADO.forEach((t, i) => {
      const fila = Math.floor(i / col), enFila = Math.min(col, TEMAS_DADO.length - fila * col);
      const x = ((i % col) - (enFila - 1) / 2) * 2.3, z = (fila - (filas - 1) / 2) * 3.5 - 0.2;
      const d = crearDado(t.id);
      d.scale.setScalar(1.15);
      // Gira mostrando la figura del 1 y, cada tanto, pega un salto con una vuelta entera.
      d.userData.animar = s => {
        const u = Math.min(1, ((s + i * 0.55) % 7) / 1.1), k = u * u * (3 - 2 * u), salto = Math.sin(u * Math.PI);
        d.rotation.set(0.5 + Math.sin(s * 0.9 + i) * 0.22 + k * Math.PI * 2, s * 0.55 + i * 2, 0);
        d.position.y = ALTO + 1.05 + salto * 0.75 + Math.sin(s * 1.6 + i) * 0.05;
        if (d.userData.vida) d.userData.vida(s + i * 3, salto);
      };
      poner(d, x, z, ALTO + 1.05);
      cartel(t.nombre, x, z + 1.25, ALTO + 0.12, 1.7);
      this.muestra.push({ id: t.id, x, z, r: 1.05 });
    });
    this.encuadrar(-col * 1.2, col * 1.2, -filas * 2.05, filas * 1.75, true);
  }

  // Construcciones nuevas. De un imperio: pueblo y ciudad, la actual a la izquierda de cada par; de todos: solo las nuevas.
  mesaVerde(w, d) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, ALTO, d), new THREE.MeshStandardMaterial({ color: 0x9cc46a, roughness: 1 }));
    m.position.y = ALTO / 2;
    m.receiveShadow = true;
    this.tablero.add(m);
  }

  // Caminos rediseñados. Con un imperio, camino y cruce al lado de los que se usaban antes; con 'todos', los ocho actuales.
  galeriaCaminos(cual) {
    const { poner, cartel } = this.mesaMuestra();
    if (cual !== 'todos') {
      const color = CIVS[cual].color, angulos = [Math.PI, -Math.PI / 3, Math.PI / 3];
      this.mesaVerde(11, 6.6);
      [['anterior', 'anterior', crearCamino, crearUnion, -2.75], ['actual', 'actual', crearCaminoNuevo, crearUnionNueva, 2.75]].forEach(([id, n, camino, union, x]) => {
        poner(camino(cual, color, true), x, -1.95).scale.setScalar(4.6);
        cartel('Camino ' + n, x, -0.85, ALTO + 0.12, 1.7);
        this.muestra.push({ id: 'camino-' + id, x, z: -1.95, r: 1.3 });
        const s = 2.3, z = 1.05;
        poner(union(cual, color, angulos), x, z).scale.setScalar(s);
        for (const a of angulos) {
          const m = poner(camino(cual, color), x + Math.cos(a) * 0.5 * s, z + Math.sin(a) * 0.5 * s);
          m.scale.setScalar(s);
          m.rotation.y = -a;
        }
        cartel('Cruce ' + n, x - 1.2, 2.5, ALTO + 0.12, 1.7);
        this.muestra.push({ id: 'cruce-' + id, x, z, r: 1.5 });
      });
      this.encuadrar(-5.2, 5.2, -3.2, 3.2, true);
      return;
    }
    const lista = Object.keys(CIVS), col = 4, filas = Math.ceil(lista.length / col);
    this.mesaVerde(col * 3 + 0.3, filas * 2.6 + 0.3);
    lista.forEach((civ, i) => {
      const x = ((i % col) - (col - 1) / 2) * 3, z = (Math.floor(i / col) - (filas - 1) / 2) * 2.6 - 0.1;
      poner(crearCaminoNuevo(civ, CIVS[civ].color, true), x, z).scale.setScalar(4.2);
      cartel(CIVS[civ].nombre, x, z + 1.12, ALTO + 0.1, 1.5);
      this.muestra.push({ id: civ, x, z, r: 1.3 });
    });
    this.encuadrar(-col * 1.55, col * 1.55, -filas * 1.35, filas * 1.35, true);
  }

  // Quiénes caminan por los caminos. Con un imperio, cada uno en su camino; con 'todos', la lista completa caminando en el lugar.
  galeriaCaminantes(cual) {
    const { poner, cartel } = this.mesaMuestra();
    if (cual !== 'todos') {
      const lista = caminantes(cual).filter(c => c.id !== 'pareja'), color = CIVS[cual].color;
      this.mesaVerde(7.4, 5.4);
      lista.forEach((c, i) => {
        const x = (i % 2 ? 1 : -1) * 1.8, z = (i < 2 ? -1 : 1) * 1.3 - 0.15;
        poner(crearCaminoNuevo(cual, color, c.id), x, z).scale.setScalar(5);
        cartel(c.nombre, x, z + 1.1, ALTO + 0.12, 1.9);
        this.muestra.push({ id: c.id, x, z, r: 1.4 });
      });
      this.encuadrar(-3.7, 3.7, -2.5, 2.5, true);
      return;
    }
    const civs = Object.keys(CIVS), ids = caminantes(civs[0]).filter(c => c.id !== 'pareja').length;
    this.mesaVerde(civs.length * 1.75 + 0.3, ids * 1.7 + 1);
    civs.forEach((civ, i) => {
      const x = (i - (civs.length - 1) / 2) * 1.75, col = new THREE.MeshStandardMaterial({ color: CIVS[civ].color, roughness: 0.6, flatShading: true });
      cartel(CIVS[civ].nombre, x, -(ids * 1.7) / 2 - 0.1, ALTO + 0.1, 1.2);
      caminantes(civ).filter(c => c.id !== 'pareja').forEach((c, j) => {
        const v = crearCaminante(c, col), z = (j - (ids - 1) / 2) * 1.7 + 0.3;
        v.g.userData.animar = t => v.andar(t + i + j, 0.8);
        v.g.rotation.y = -0.6;
        poner(v.g, x, z).scale.setScalar(8);
      });
      this.muestra.push(...[-2.2, -0.7, 0.8, 2.3].map(z => ({ id: civ, x, z, r: 0.85 })));
    });
    this.encuadrar(-civs.length * 0.9, civs.length * 0.9, -ids * 1, ids * 1, true);
  }

  galeriaConstrucciones(cual) {
    const { poner, cartel } = this.mesaMuestra();
    if (cual !== 'todos') {
      const color = CIVS[cual].color;
      this.mesaVerde(9.6, 3.6);
      [['pueblo-anterior', 'Pueblo anterior', crearEdificio(cual, 1, color), -3.5], ['pueblo', 'Pueblo actual', crearConstruccion(cual, 1, color), -1.4],
        ['ciudad-anterior', 'Ciudad anterior', crearEdificio(cual, 2, color), 0.9], ['ciudad', 'Ciudad actual', crearConstruccion(cual, 2, color), 3.4]].forEach(([id, nombre, obj, x]) => {
        poner(obj, x, -0.15).scale.setScalar(3);
        cartel(nombre, x, 1.3, ALTO + 0.12, 1.7);
        this.muestra.push({ id, x, z: -0.15, r: 1.05 });
      });
      this.encuadrar(-4.6, 4.6, -1.7, 1.7, true);
      return;
    }
    const lista = Object.keys(CIVS), col = 4, filas = Math.ceil(lista.length / col);
    this.mesaVerde(col * 3.2 + 0.3, filas * 2.6 + 0.3);
    lista.forEach((civ, i) => {
      const x = ((i % col) - (col - 1) / 2) * 3.2, z = (Math.floor(i / col) - (filas - 1) / 2) * 2.6 - 0.1;
      poner(crearConstruccion(civ, 1, CIVS[civ].color), x - 0.85, z + 0.1).scale.setScalar(2.2);
      poner(crearConstruccion(civ, 2, CIVS[civ].color), x + 0.55, z).scale.setScalar(2.2);
      cartel(CIVS[civ].nombre, x, z + 1.12, ALTO + 0.1, 1.5);
      this.muestra.push({ id: civ, x, z, r: 1.3 });
    });
    this.encuadrar(-col * 1.65, col * 1.65, -filas * 1.35, filas * 1.35, true);
  }

  // Acerca la vista a un punto del tablero, dejando lugar para el panel de abajo.
  // desde: hacia dónde queda la cámara (por defecto, al sur).
  mirarPunto(p, dist = 3.7, desde = { x: 0.19, z: 0.98 }) {
    this.seguida = null;
    const k = dist * (1 + this.lejania() * 0.35), sube = this.cam.aspect < 1 ? 0.95 : 0.12, x = p.x + desde.x * sube, z = p.z + desde.z * sube;
    this.cam.position.set(x + desde.x * k * 0.66, k * 0.86, z + desde.z * k * 0.66);
    this.ctl.target.set(x, 0.1, z);
  }

  // Vista general desde una dirección (x, y, z) y a cierta distancia, más lejos en pantallas angostas.
  // En una pantalla vertical se puede mirar desde otro costado (parado: x, z).
  mirarDesde(x, y, z, dist, parado) {
    this.seguida = this.porSeguir = null;
    if (parado && this.cam.aspect < 0.9) [x, z] = parado;
    const lejos = dist * Math.min(2.1, Math.max(1, 1.25 / this.cam.aspect));
    this.ctl.maxDistance = Math.max(this.ctl.maxDistance, lejos);
    this.cam.position.set(x, y, z).setLength(lejos);
    this.ctl.target.set(0, 0, 0);
  }

  // Bandidos de prueba sobre casillas reales, con los actuales primero para comparar.
  galeriaBloqueos() {
    const { poner, cartel, hex } = this.mesaMuestra();
    const lista = [null, ...BLOQUEOS], col = 6, filas = Math.ceil(lista.length / col);
    const suelos = ['pradera', 'pradera', 'bosque', 'montana', 'barrial', 'bosque', 'pradera', 'campos', 'barrial', 'montana'];
    lista.forEach((v, i) => {
      const t = suelos[i % suelos.length], x = ((i % col) - (col - 1) / 2) * 2.7, z = (Math.floor(i / col) - (filas - 1) / 2) * 3.5;
      hex(TERRENOS[t].color, x, z, v ? new THREE.Group() : crearAdornos(t, Math.random));
      const num = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 28), new THREE.MeshStandardMaterial({ color: 0xf6ecd2 }));
      num.position.set(x, ALTO + 0.02, z + FICHA_Z);
      const cara = new THREE.Mesh(new THREE.CircleGeometry(0.25, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texturaNumero([8, 5, 9, 4, 10, 6, 3, 11, 5, 8][i % 10]) }));
      cara.position.set(x, ALTO + 0.042, z + FICHA_Z);
      this.tablero.add(num, cara);
      poner(v ? crearBloqueoNuevo(v) : crearBloqueo(), x, z);
      cartel(v ? v.nombre : 'Bandidos', x, z + 1.42, 0.12, 2);
      this.muestra.push({ id: v ? v.id : 'actual', x, z, r: 1 });
    });
    this.encuadrar(-col * 1.35, col * 1.35, -filas * 1.9, filas * 1.75, true);
  }

  // Fichas de número de cada imperio, en grande: una común y una de las rojas.
  galeriaFichas() {
    const { poner, cartel } = this.mesaMuestra();
    const lista = Object.keys(FICHAS), col = this.cam.aspect < 1 ? 2 : 4, filas = Math.ceil(lista.length / col);
    this.mesaVerde(col * 3.2 + 0.3, filas * 2.6 + 0.3);
    lista.forEach((civ, i) => {
      const x = ((i % col) - (col - 1) / 2) * 3.2, z = (Math.floor(i / col) - (filas - 1) / 2) * 2.6 - 0.1;
      [[8, -0.76], [[5, 4, 10, 9, 3, 11, 12, 2][i % 8], 0.76]].forEach(([n, dx]) => poner(crearFicha(civ, n), x + dx, z - 0.1).scale.setScalar(2.5));
      cartel(FICHAS[civ].material, x, z + 1.05, ALTO + 0.1, 1.5);
      this.muestra.push({ id: civ, x, z, r: 1.4 });
    });
    // En una pantalla ancha se deja aire arriba: ahí va el menú de Assets.
    this.encuadrar(-col * 1.65, col * 1.65, -filas * 1.35 - (col > 2 ? 2.6 : 0), filas * 1.35, true);
  }
  // Cambia las fichas de la isla que esté armada. Sin imperio vuelven las de siempre.
  cambiarFichas(civ) {
    for (const [id, q] of this.terrenos) {
      if (!q.numero.length) continue;
      q.comunes ||= q.numero;
      const z = q.numero[0].position.z, color = this.fichas.get(id).color;
      q.g.remove(...q.numero);
      if (civ) {
        const f = crearFicha(civ, this.estado.casillas[id].num);
        f.position.set(0, ALTO, z);
        q.numero = [f];
      } else { q.numero = q.comunes; for (const o of q.numero) o.position.z = z; }
      q.g.add(...q.numero);
      const cara = civ ? q.numero[0].userData.cara : q.comunes[1].material;
      cara.color.copy(color);
      this.fichas.set(id, cara);
    }
  }

  // Mares alternativos, sobre la isla que esté armada. Sin id vuelve el de siempre.
  cambiarMar(id) {
    this.sacarMar();
    if (id) this.otroMar = ponerMar(this, id);
    if (this.otroMar && !this.muestra) this.ctl.maxDistance = this.topeLejos();
    this.ponerNiebla();
    if (this.alCambiarMar) this.alCambiarMar(this.otroMar ? id : null);
  }
  // Arranque de una partida: todas las casillas están boca abajo y se dan vuelta en espiral. A cada una le crece lo suyo y le cae el número,
  // y al final llegan los puertos y la amenaza. Mientras, la vista se aleja hasta su lugar de siempre; si alguien la mueve, la suelta.
  // suena(): cada casilla que se planta. Devuelve una promesa que se cumple al terminar.
  formar(e, suena) {
    const orden = espiral(e.casillas), dorsos = crearDorsos(), T = 3;
    for (const c of e.casillas) dorsos.poner(this.terrenos.get(c.id).g, c.x, c.z);
    const plantada = new Set(), numeros = new Map(e.casillas.map(c => [c.id, this.terrenos.get(c.id).numero.map(o => o.position.y)]));
    const fin = { c: this.cam.position.clone(), t: this.ctl.target.clone() }, ini = fin.c.clone().sub(fin.t), largo = ini.length();
    const toma = this.toma = {}, lado = new THREE.Vector3(), eje = new THREE.Vector3(0, 1, 0), amenaza = this.barbaros;
    const paso = t => {
      orden.forEach((c, i) => {
        const q = this.terrenos.get(c.id), de = 0.4 + i * 0.068, u = entre(t, de, 0.75);
        voltear(q.g, c.x, c.z, Math.PI * (1 - u * u * (3 - 2 * u)), Math.sin(u * Math.PI) * 1.1);
        if (q.adornos) q.adornos.scale.set(1, Math.max(0.001, salta(entre(t, de + 0.4, 0.55))), 1);
        const cae = entre(t, de + 0.7, 0.32);
        q.numero.forEach((o, n) => { o.visible = cae > 0; o.position.y = (numeros.get(c.id)[n] ?? o.position.y) + 1.6 * (1 - cae * cae); });
        if (u >= 1 && !plantada.has(c.id)) { plantada.add(c.id); this.polvo(c.x, c.z, 0.9); if (suena) suena(); }
      });
      this.puertos.forEach((g, i) => { const k = salta(entre(t, 2.05 + i * 0.05, 0.5)); g.visible = k > 0.01 && t > 2.05 + i * 0.05; g.position.y = -0.9 * (1 - k); });
      for (const q of this.muelles) for (const o of q.tablas) o.visible = t > 2.3;
      if (amenaza && amenaza === this.barbaros) { const k = salta(entre(t, 2.35, 0.5)); amenaza.visible = t > 2.35; amenaza.scale.setScalar(Math.max(0.001, k)); }
      if (this.toma === toma) {
        const k = entre(t, 0, T), u = k * k * (3 - 2 * k);
        lado.copy(ini).applyAxisAngle(eje, -0.3 * (1 - u)).setLength(largo * (0.86 + 0.14 * u));
        this.ctl.target.copy(fin.t); this.cam.position.copy(fin.t).add(lado);
        if (k >= 1) { this.cam.position.copy(fin.c); this.toma = null; }
      }
    };
    paso(0);
    // Lleva su propio reloj: el primer cuadro puede tardar, y ahí no tiene que saltearse nada ni ir en cámara lenta.
    return new Promise(ok => {
      let t = 0, ult = 0, listo = false;
      const a = { t: 0, dur: Infinity, fn: () => {
        if (listo) return;
        const ya = performance.now(); if (ult) t = Math.min(T, t + Math.min(0.12, (ya - ult) / 1000)); ult = ya;
        paso(t);
        if (t >= T) { listo = true; a.dur = 0; dorsos.quitar(); ok(); }
      } };
      this.animaciones.push(a);
    });
  }
  sacarMar() {
    if (this.otroMar && this.otroMar.vista) this.ctl.maxDistance = 22 * (1 + this.lejania() * 0.55);
    if (!this.otroMar) return;
    this.otroMar.quitar();
    this.otroMar = null;
    if (this.alCambiarMar) this.alCambiarMar(null);
    this.ponerNiebla();
  }

  // En qué etapa de su historia está el mapa. Al entrar a la partida (o al cambiar de mar) lo anterior ya pasó: el mapa aparece como quedó.
  // Cada etapa nueva se ve una sola vez; si se juntaron varias sin mirar, solo la última.
  etapaMapa(n, recien = false) {
    const s = this.otroMar && this.otroMar.secuencia, o = this.oceano;
    if (s) { if (recien || s !== this.secVista) s.dejar(n); else if (n - s.dano > 1 && s.fase < 0) s.dejar(n - 1); s.hasta = n; }
    if (s || recien) o.capitulo = n; else if (n - o.capitulo > 1) o.capitulo = n - 1;
    o.hasta = n; this.secVista = s;
  }
  // Muestra una fase de la secuencia del mapa. Si donde pasa no se ve en la pantalla, la vista gira hasta encontrarlo.
  verFase(i) {
    const s = this.otroMar && this.otroMar.secuencia;
    if (!s) return;
    s.ver(i);
    if (!s.toma) {
      const v = s.posicion.clone().project(this.cam);
      if (Math.abs(v.x) < 0.7 && v.y < 0.3 && v.y > -0.6 && v.z < 1) return;
    }
    const { t, c } = this.tomaDeFase(s, i);
    this.seguida = this.porSeguir = null;
    this.miraFase = true;
    this.ctl.maxDistance = Math.max(this.ctl.maxDistance, c.distanceTo(t));
    this.ctl.target.copy(t); this.cam.position.copy(c);
  }
  // Desde dónde se ve bien cada fase: su toma propia o, si no tiene, la isla adelante y la escena atrás, corrida hacia el lado libre de menús.
  tomaDeFase(s, i) {
    const parada = this.cam.aspect < 0.9;
    if (s.toma) {
      const [a, b, c, x, y, z] = (parada && s.tomaAlta && (s.tomaAlta[i].length ? s.tomaAlta[i] : s.tomaAlta)) || s.toma[i] || s.toma[0], t = new THREE.Vector3(x, y, z);
      return { t, c: new THREE.Vector3(a, b, c).sub(t).multiplyScalar(parada && !s.tomaAlta ? 1.45 : 1).add(t) };
    }
    const p = s.posicion, a = Math.atan2(-p.z, -p.x) + (parada ? -0.12 : -0.42), lejos = (s.lejos || 21) * (parada ? 1.28 : 1), t = new THREE.Vector3(p.x * 0.6, s.alto || 2.4, p.z * 0.6);
    return { t, c: new THREE.Vector3(Math.cos(a) * 0.92, 0.4, Math.sin(a) * 0.92).setLength(lejos).add(t) };
  }
  // En el mar común no hay historia por fases: las que avisan son la ballena, los delfines y el kraken.
  visitaDelMar() {
    const v = this.oceano.visita;
    return v && { fase: 0, pedida: v.pedida, posicion: new THREE.Vector3(v.x, 0.8, v.z), titulo: { ballena: 'Pasa una ballena', delfines: 'Saltan unos delfines' }[v.cual] || 'Algo se mueve en el mar', falta: v.dur - v.t, alto: 1.6, lejos: 15 };
  }
  // La fase que está pasando en la partida, para avisar si no se ve: dónde es y cómo se llama. Nada si no hay, o si ya se la está mirando.
  historiaLejos() {
    const o = this.otroMar, s = o ? o.secuencia : this.visitaDelMar();
    if (!s || s.fase < 0 || s.pedida || this.muestra || !this.jugando() || this.paseando || this.enCinematica || (this.seguida && this.seguida.historia) || !this.estado || this.estado.fase === 'fin' || s.callada) return null;
    if (!o) return { lugar: s.posicion, titulo: s.titulo, falta: s.falta };
    return { lugar: s.origen || s.posicion, titulo: o.fases[s.fase][0], falta: o.fases[s.fase][1] - s.T, invisible: s.invisible };
  }
  // Va a mirar la fase que está pasando y, cuando termina, vuelve a donde estaba.
  mirarHistoria() {
    const h = this.historiaLejos();
    if (!h) return;
    const s = this.otroMar ? this.otroMar.secuencia : this.visitaDelMar(), t = this.ctl.target.clone(), c = this.cam.position.clone(), a = this.tomaDeFase(s, s.fase);
    this.ctl.maxDistance = Math.max(this.ctl.maxDistance, a.c.distanceTo(a.t));
    this.porSeguir = null;
    this.seguida = { casa: this.seguida ? this.seguida.casa : { t, c }, de: { t, c }, a, k: 0, dur: CALMO.matches ? 0.01 : 1, queda: Math.max(1.5, h.falta - 0.6), vuelve: false, agarre: null, fija: true, historia: true };
  }

  // Mudanzas de los bandidos: una isla chica donde el cerco elegido viaja de una casilla a otra.
  galeriaMudanza(id) {
    const { poner, hex } = this.mesaMuestra();
    const suelos = ['campos', 'bosque', 'pradera', 'montana', 'pradera', 'barrial', 'campos', 'bosque', 'pradera', 'bosque'], nums = [9, 4, 10, 8, 5, 6, 3, 11, 9, 5];
    const W = Math.sqrt(3), casillas = [];
    [[3, -1.5], [4, 0], [3, 1.5]].forEach(([n, z]) => { for (let i = 0; i < n; i++) casillas.push({ x: (i - (n - 1) / 2) * W, z }); });
    casillas.forEach((c, i) => {
      hex(TERRENOS[suelos[i]].color, c.x, c.z, crearAdornos(suelos[i], Math.random));
      const ficha = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 28), new THREE.MeshStandardMaterial({ color: 0xf6ecd2 }));
      ficha.position.set(c.x, ALTO + 0.02, c.z + FICHA_Z);
      const cara = new THREE.Mesh(new THREE.CircleGeometry(0.25, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texturaNumero(nums[i]) }));
      cara.position.set(c.x, ALTO + 0.042, c.z + FICHA_Z);
      this.tablero.add(ficha, cara);
      this.muestra.push({ id: 'casilla-' + i, x: c.x, z: c.z, r: 0.85 });
    });
    const v = BLOQUEOS.find(b => b.id === id), b = v ? crearBloqueoNuevo(v) : crearBloqueo();
    poner(b, casillas[3].x, casillas[3].z);
    this.mudanza = { id, b, casillas, en: 3, ocupada: false };
    this.encuadrar(-3.9, 3.9, -4.3, 2.3, true);
    this.animar(0.6, k => { if (k >= 1) this.mudarA(6); });
  }
  // Sin casilla, cruza la isla de punta a punta. Mientras está en viaje no atiende otro pedido.
  mudarA(i) {
    const d = this.mudanza;
    if (!this.muestra || !d || d.ocupada || d.b.parent !== this.tablero) return;
    const a = i === undefined ? (d.en === 6 ? 3 : 6) : i;
    if (a === d.en || !d.casillas[a]) return;
    d.ocupada = true;
    mudar(this, d.b, d.id, d.casillas[d.en], d.casillas[a], { suena: this.alMudar, alTerminar: () => { d.en = a; d.ocupada = false; } });
  }

  // Puertos épicos: una fila por imperio, con el de hoy, la propuesta anterior y el nuevo con pueblo y con ciudad.
  galeriaPuertosEpicos() {
    const { poner, cartel } = this.mesaMuestra(), civs = Object.keys(PUERTOS_EPICOS), parado = this.cam.aspect < 0.9, juntos = parado ? 1 : 2;
    // Dos imperios por fila; en una pantalla vertical, uno.
    const cols = [['1', 'Con pueblo'], ['2', 'Con ciudad']], tipos = ['madera', null, 'piedra', 'grano'];
    const ancho = cols.length * juntos, filas = Math.ceil(civs.length / juntos), dx = 2.3, dz = 2.45;
    civs.forEach((civ, i) => cols.forEach(([id, txt], j) => {
      const x = (j + (i % juntos) * cols.length - (ancho - 1) / 2) * dx, z = (Math.floor(i / juntos) - (filas - 1) / 2) * dz, tema = { civ, color: colorDe({ civ }) };
      const p = crearPuerto(tipos[i % tipos.length], 0.35);
      p.userData.vestir({ ...tema, nivel: Number(id) });
      poner(p, x - 0.6, z, 0);
      cartel(`${CIVS[civ].nombre}: ${txt.toLowerCase()}`, x, z + 1.05, 0.12, 1.75);
      this.muestra.push({ id: `${civ}-${id}`, x, z, r: 1 });
    }));
    this.encuadrar(-ancho * dx / 2, ancho * dx / 2, -filas * dz / 2 - 0.5, filas * dz / 2, true);
  }

  // Puertos por imperio, propuesta anterior: en la partida todos los puertos son el de madera, tengan o no dueño.
  galeriaPuertos() {
    const { poner, cartel } = this.mesaMuestra();
    const lista = [null, ...Object.keys(CIVS)], col = 3, filas = Math.ceil(lista.length / col);
    lista.forEach((civ, i) => {
      const x = ((i % col) - (col - 1) / 2) * 3.6, z = (Math.floor(i / col) - (filas - 1) / 2) * 2.7;
      poner(crearPuerto(null, 1.2, civ ? { civ, color: CIVS[civ].color } : null), x - 0.5, z, 0);
      cartel(civ ? CIVS[civ].nombre : 'Puerto actual', x, z + 1.1, 0.12, 1.6);
      this.muestra.push({ id: civ || 'actual', x, z, r: 1.2 });
    });
    this.encuadrar(-col * 1.8, col * 1.8, -filas * 1.4, filas * 1.4, true);
  }

  // Acerca la vista a una pieza del muestrario.
  verPieza(id) {
    const p = (this.muestra || []).find(q => q.id === id);
    if (p) this.encuadrar(p.x - 1, p.x + 1, p.z - 0.4, p.z + 0.4);
  }

  muestraEn(ev) {
    if (!this.muestra || !this.muestra.length) return null;
    this.apuntar(ev);
    const p = this.rayo.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.5), new THREE.Vector3());
    const m = p && this.muestra.find(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r);
    return m ? m.id : null;
  }

  // Mueve la cámara para que entre un rectángulo del suelo, dejando aire abajo para el panel.
  encuadrar(x0, x1, z0, z1, ya = false) {
    this.marcoMuestra = [x0, x1, z0, z1];
    const alto = Math.tan((this.cam.fov * Math.PI) / 360), ancho = alto * this.cam.aspect;
    const w = (x1 - x0) / 2, h = (z1 - z0) / 2;
    const dist = Math.min(52, Math.max(w / ancho + h * 0.5, (h * 0.6 + 1) / (alto * 0.66), 4.5));
    const hasta = new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2 + dist * 0.09);
    const camHasta = hasta.clone().add(new THREE.Vector3(0, 0.77, 0.64).multiplyScalar(dist));
    const de = this.ctl.target.clone(), camDe = this.cam.position.clone();
    const turno = (this.turnoFoco = (this.turnoFoco || 0) + 1);
    const ir = k => {
      if (turno !== this.turnoFoco) return;
      const s = k * k * (3 - 2 * k);
      this.ctl.target.lerpVectors(de, hasta, s);
      this.cam.position.lerpVectors(camDe, camHasta, s);
    };
    if (ya) ir(1); else this.animar(0.6, ir);
  }

  // Avisa cómo se mueve la vista (alMoverVista: 'mover', 'girar' o 'acercar'), una vez por gesto, y cambia el cursor al arrastrar.
  seguirVista(dom) {
    const dedos = new Map(), avisar = q => { if (this.alMoverVista) this.alMoverVista(q); };
    let de = null, dicho = new Set();
    const medir = () => { const [a, b] = [...dedos.values()]; return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) } : { x: a.x, y: a.y, d: 0 }; };
    const decir = q => { if (!dicho.has(q)) { dicho.add(q); avisar(q); } };
    dom.addEventListener('pointerdown', ev => { dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); if (dedos.size <= 2) de = { ...medir(), boton: ev.button }; dicho = new Set(); });
    dom.addEventListener('pointermove', ev => {
      if (!de || !dedos.has(ev.pointerId)) return;
      dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      const m = medir(), corrio = Math.hypot(m.x - de.x, m.y - de.y), dos = dedos.size > 1;
      if (dos && Math.abs(m.d - de.d) > 36) decir('acercar');
      if (corrio < 6 || de.boton === 1) return;
      const gira = dos || de.boton === 2;
      dom.dataset.arrastra = gira ? 'gira' : 'mueve';
      if (corrio > 36) decir(gira ? 'girar' : 'mover');
    });
    const soltar = ev => { dedos.delete(ev.pointerId); if (dedos.size) de = { ...medir(), boton: 0 }; else { de = null; delete dom.dataset.arrastra; } };
    for (const q of ['pointerup', 'pointercancel']) window.addEventListener(q, soltar);
    dom.addEventListener('wheel', () => avisar('acercar'), { passive: true });
    window.addEventListener('keydown', ev => { if (this.teclas.has(ev.code) && !ev.repeat) avisar(ev.code === 'KeyQ' || ev.code === 'KeyE' ? 'girar' : 'mover'); });
  }

  moverConTeclas(dt) {
    const k = this.teclas;
    if (!k.size || this.ctl.autoRotate || this.cine) return;
    const t = this.ctl.target, c = this.cam.position;
    const has = (...cs) => cs.some(x => k.has(x));
    const ade = (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0);
    const lado = (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0);
    const giro = (k.has('KeyE') ? 1 : 0) - (k.has('KeyQ') ? 1 : 0);
    let fx = t.x - c.x, fz = t.z - c.z;
    const largo = Math.hypot(fx, fz) || 1;
    fx /= largo; fz /= largo;
    const v = Math.max(4, c.distanceTo(t) * 0.7) * dt;
    const dx = (fx * ade - fz * lado) * v, dz = (fz * ade + fx * lado) * v;
    t.x += dx; t.z += dz; c.x += dx; c.z += dz;
    if (giro) {
      const a = giro * 1.5 * dt, ox = c.x - t.x, oz = c.z - t.z;
      c.x = t.x + ox * Math.cos(a) - oz * Math.sin(a);
      c.z = t.z + ox * Math.sin(a) + oz * Math.cos(a);
    }
  }

  // Polvo del golpe: un aro que se abre y unas motas que saltan.
  polvo(x, z, tam = 1) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xf5ead0, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
    const aro = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 28).rotateX(-Math.PI / 2), mat);
    aro.position.set(x, ALTO + 0.03, z);
    const grano = new THREE.SphereGeometry(0.05, 6, 5);
    const motas = Array.from({ length: 7 }, (_, i) => {
      const m = new THREE.Mesh(grano, mat);
      m.userData.a = (i / 7) * Math.PI * 2 + Math.random();
      m.userData.v = 0.5 + Math.random() * 0.5;
      this.senalesFx.add(m);
      return m;
    });
    this.senalesFx.add(aro);
    this.animar(0.6, k => {
      const s = (0.2 + 0.75 * (1 - Math.pow(1 - k, 2))) * tam;
      aro.scale.set(s, 1, s);
      mat.opacity = 0.85 * (1 - k);
      for (const m of motas) {
        const r = (0.15 + k * m.userData.v) * tam;
        m.position.set(x + Math.cos(m.userData.a) * r, ALTO + 0.05 + Math.sin(k * Math.PI) * 0.35 * m.userData.v, z + Math.sin(m.userData.a) * r);
      }
      if (k >= 1) { this.senalesFx.remove(aro, ...motas); aro.geometry.dispose(); grano.dispose(); mat.dispose(); }
    });
  }

  // Con la pestaña oculta o con muchas a la vez no hay aparición: la pieza cae, que es más liviano.
  puedeNacer(civ) { return this.tematico && !!APARICIONES[civ] && this.naciendo < 3 && !document.hidden; }

  // Cómo llega una pieza nueva al mapa: con la aparición de su imperio o cayendo. Avisa cuánto dura (0 si cae), para el sonido.
  entrar(obj, tipo, civ, { nace, escala = 1, alto, r, color, previo }) {
    let dura = 0;
    if (nace) {
      this.naciendo++;
      dura = nacer(this, civ, tipo, obj, { escala, r, color, previo, alTerminar: () => { this.naciendo--; if (tipo !== 'camino') this.polvo(obj.position.x, obj.position.z, escala); } });
    } else this.caer(obj, escala, alto);
    if (this.alNacer) this.alNacer(civ, tipo, dura);
    this.acompanar(obj.position, Math.max(1.1, dura - 0.3));
  }

  // Cuánto tarda en aparecer la pieza que ganó la partida, o 0 si va a caer.
  duraReserva() {
    const q = this.reserva;
    return q && this.tematico && !document.hidden && APARICIONES[q.civ] ? APARICIONES[q.civ].dura[q.tipo] : 0;
  }
  // La pieza que ganó la partida nace con la aparición de su imperio, en plena secuencia de victoria.
  nacerReserva() {
    const q = this.reserva;
    if (!this.duraReserva()) return 0;
    this.naciendo++;
    const dura = nacer(this, q.civ, q.tipo, q.obj, { escala: q.escala, r: q.r, color: q.color, previo: q.previo, alTerminar: () => { this.naciendo--; } });
    // El pueblo que reemplaza lo saca la aparición. El terreno se acomoda enseguida, como en cualquier jugada.
    q.previo = null;
    this.animar(0.48, k => { if (k >= 1) this.cumplir(); });
    if (this.alNacer) this.alNacer(q.civ, q.tipo, dura);
    return dura;
  }

  // Una pieza nueva cae desde lo alto, se aplasta al tocar el mapa y rebota.
  caer(obj, escala = 1, alto = 3.4) {
    const y = obj.position.y, T = 0.48;
    let golpe = false;
    obj.position.y = y + alto;
    obj.scale.setScalar(escala);
    this.animar(1, k => {
      if (k < T) {
        const u = k / T;
        obj.position.y = y + alto * (1 - u * u);
        return;
      }
      if (!golpe) { golpe = true; this.polvo(obj.position.x, obj.position.z, escala); }
      const u = (k - T) / (1 - T);
      const amort = (1 - u) * (1 - u);
      const sq = 1 - 0.32 * amort * Math.cos(u * Math.PI * 3);
      const ancho = 1 + (1 - sq) * 0.55;
      obj.scale.set(escala * ancho, escala * sq, escala * ancho);
      obj.position.y = y + Math.max(0, Math.sin(u * Math.PI * 3)) * 0.2 * amort;
    });
  }

  aparecer(obj, animado) {
    if (!animado) return;
    const y = obj.position.y;
    obj.scale.setScalar(0.001);
    this.animar(0.45, k => {
      obj.scale.setScalar(Math.max(0.001, saltito(k)));
      obj.position.y = y + (1 - k) * 0.6;
    });
  }

  // Saca una pieza del tablero junto con su movimiento. Los materiales se comparten, así que quedan.
  sacarPieza(obj) {
    this.piezas.remove(obj);
    if (obj.userData.animar) this.vivos = this.vivos.filter(f => f !== obj.userData.animar);
    obj.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  }

  // final: la jugada que terminó la partida ({ tipo, id }). Esa pieza no aparece todavía: queda en reserva para la secuencia de victoria.
  sincronizar(e, animado = true, final = null) {
    this.estado = e;
    // Con la isla conquistada el tablero ya no muestra de quién era cada cosa.
    if (this.conquista.activa) return;
    for (const a of e.aristas) {
      if (a.dueno === null || this.caminos.has(a.id)) continue;
      const va = e.vertices[a.a], vb = e.vertices[a.b];
      const civ = e.jugadores[a.dueno].civ;
      const m = crearCaminoNuevo(civ, colorDe(e.jugadores[a.dueno]));
      this.vivos.push(m.userData.animar);
      m.userData.dueno = a.dueno;
      m.position.set((va.x + vb.x) / 2, ALTO, (va.z + vb.z) / 2);
      m.rotation.y = -Math.atan2(vb.z - va.z, vb.x - va.x);
      this.piezas.add(m);
      this.caminos.set(a.id, m);
      if (final && final.tipo === 'camino' && final.id === a.id) this.reserva = { obj: m, previo: null, escala: 1, tipo: 'camino', civ, color: colorDe(e.jugadores[a.dueno]) };
      else if (animado) this.entrar(m, 'camino', civ, { nace: this.puedeNacer(civ), color: colorDe(e.jugadores[a.dueno]), alto: 2.6 });
    }
    // Donde hay un pueblo o una ciudad, el camino termina en su borde.
    const nivel = id => (e.vertices[id].edificio ? e.vertices[id].edificio.nivel : 0);
    for (const [id, m] of this.caminos) m.userData.recortar(nivel(e.aristas[id].a), nivel(e.aristas[id].b), this.grande ? PUNTA_GRANDE : undefined);
    for (const v of e.vertices) {
      const ed = v.edificio;
      const clave = ed ? ed.dueno + ':' + ed.nivel : null;
      const previo = this.edificios.get(v.id);
      if ((previo ? previo.clave : null) !== clave) {
        const ultima = final && ed && (final.tipo === 'aldea' || final.tipo === 'ciudad') && final.id === v.id;
        const nace = animado && ed && this.puedeNacer(e.jugadores[ed.dueno].civ);
        if (previo && !ultima && !nace) this.sacarPieza(previo.obj);
        if (!ed) this.edificios.delete(v.id);
        else {
          const civ = e.jugadores[ed.dueno].civ;
          const obj = crearConstruccion(civ, ed.nivel, colorDe(e.jugadores[ed.dueno]));
          this.vivos.push(obj.userData.animar);
          obj.userData.dueno = ed.dueno;
          obj.position.set(v.x, ALTO, v.z);
          const talla = this.talla(ed.nivel);
          obj.scale.setScalar(talla);
          this.piezas.add(obj);
          this.edificios.set(v.id, { clave, obj });
          // El pueblo que se vuelve ciudad sigue a la vista hasta que la ciudad le cae encima.
          if (ultima) this.reserva = { obj, previo: previo ? previo.obj : null, escala: talla, tipo: ed.nivel === 2 ? 'ciudad' : 'aldea', civ, r: radioDe(ed.nivel), color: colorDe(e.jugadores[ed.dueno]) };
          else if (animado) this.entrar(obj, ed.nivel === 2 ? 'ciudad' : 'aldea', civ, { nace, escala: talla, r: radioDe(ed.nivel), color: colorDe(e.jugadores[ed.dueno]), alto: ed.nivel === 2 ? 4.2 : 3.4, previo: previo && nace ? previo.obj : null });
        }
      }
      this.empalmar(e, v, animado);
    }
    this.acomodar(e, animado);
    for (const [id, m] of this.caminos) this.ponerPuertas(m, e.aristas[id], e, colorDe(e.jugadores[m.userData.dueno]), animado);
    if (this.barbarosEn !== e.barbaros) this.ponerBloqueo(e, animado);
    this.auraTurno(e);
  }

  // Apoya la pieza que estaba en reserva para la victoria.
  soltarReserva() {
    const r = this.reserva;
    if (!r) return;
    this.reserva = null;
    if (r.previo) this.sacarPieza(r.previo);
    r.obj.visible = true;
    r.obj.position.y = ALTO;
    r.obj.scale.setScalar(r.escala);
    this.cumplir();
  }

  // Dónde mira la cámara en la victoria: la última pieza o, si fue una carta o un logro, la mejor construcción de quien ganó.
  focoFinal(e) {
    const f = e.final;
    if (f.tipo === 'camino') { const a = e.aristas[f.id], p = e.vertices[a.a], q = e.vertices[a.b]; return { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }; }
    if (f.tipo) return e.vertices[f.id];
    return e.vertices.filter(v => v.edificio && v.edificio.dueno === e.ganador).sort((p, q) => q.edificio.nivel - p.edificio.nivel)[0] || { x: 0, z: 0 };
  }

  texturaAura() {
    if (!this.texAura) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.55, 'rgba(255,255,255,0.9)');
      g.addColorStop(0.8, 'rgba(255,255,255,0.4)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
      this.texAura = new THREE.CanvasTexture(c);
    }
    return this.texAura;
  }

  quitarTurno() {
    for (const m of [...this.auras.children]) { this.auras.remove(m); m.geometry.dispose(); m.material.dispose(); }
    this.turno = null;
  }

  // Mientras dura el turno de un jugador, sus pueblos, ciudades y caminos laten con un aura de su color.
  // Las ciudades llevan más: halo doble, ondas que se abren y una luz que sube. Fuera de turno les queda un halo suave.
  halo(u, ciudad, pueblo = ciudad) { return u.clave.endsWith(':2') ? ciudad * this.talla(2) / 1.15 : pueblo * this.talla(1) / 1.15; }
  auraTurno(e) {
    const pid = e.fase === 'sorteo' ? null : e.fase === 'fin' ? e.ganador : e.actual;
    const suyos = [];
    if (pid !== null && pid !== undefined) {
      for (const [id, u] of this.edificios) if (u.obj.userData.dueno === pid) suyos.push({ k: 'e' + id + u.clave, obj: u.obj, ancho: this.halo(u, 1.75, 1.45), fondo: this.halo(u, 1.75, 1.45), giro: 0 });
      for (const [id, m] of this.caminos) if (m.userData.dueno === pid) suyos.push({ k: 'c' + id, obj: m, ancho: 1.2, fondo: 0.56, giro: m.rotation.y });
    }
    const ciudades = [...this.edificios].filter(([, u]) => u.clave.endsWith(':2'));
    const clave = pid + '|' + suyos.map(s => s.k).join(',') + '|' + ciudades.map(([id]) => id).join(',');
    if (this.turno && this.turno.clave === clave) return;
    const previo = this.turno;
    this.quitarTurno();
    if (!suyos.length && !ciudades.length) return;
    const sumar = (papel, tono, geo, donde, extra = {}, fase = 0) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: tono, transparent: true, opacity: 0, depthWrite: false, ...extra }));
      m.position.set(donde.x, ALTO + 0.02, donde.z);
      m.renderOrder = 2;
      m.userData = { papel, fase };
      this.auras.add(m);
      return m;
    };
    const piso = t => new THREE.PlaneGeometry(t, t).rotateX(-Math.PI / 2);
    for (const [, u] of ciudades) {
      const de = u.obj.userData.dueno, tono = new THREE.Color(colorDe(e.jugadores[de])), donde = u.obj.position;
      if (de !== pid) { sumar('calma', tono, piso(this.halo(u, 1.6)), donde, { map: this.texturaAura() }); continue; }
      sumar('halo', tono, piso(this.halo(u, 2.3)), donde, { map: this.texturaAura() });
      for (const f of [0, 0.5]) sumar('onda', tono, new THREE.RingGeometry(this.halo(u, 0.88), this.halo(u, 1), 40).rotateX(-Math.PI / 2), donde, { side: THREE.DoubleSide }, f).position.y = ALTO + 0.05;
      const luz = sumar('luz', tono, new THREE.CylinderGeometry(this.halo(u, 0.6), this.halo(u, 0.46), 1.1, 28, 1, true), donde, { map: texturaLuz(), side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      luz.position.y = ALTO + 0.55;
    }
    const color = suyos.length ? new THREE.Color(colorDe(e.jugadores[pid])) : null;
    for (const s of suyos) {
      const mat = new THREE.MeshBasicMaterial({ map: this.texturaAura(), color, transparent: true, opacity: 0, depthWrite: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s.ancho, s.fondo).rotateX(-Math.PI / 2), mat);
      m.position.set(s.obj.position.x, ALTO + 0.02, s.obj.position.z);
      m.rotation.y = s.giro;
      m.renderOrder = 2;
      this.auras.add(m);
    }
    // Si sigue el mismo jugador (acaba de construir), el aura no vuelve a encenderse desde cero.
    this.turno = { clave, pid, t: previo && previo.pid === pid ? Math.max(previo.t, 0.5) : 0 };
  }

  moverTurno(dt) {
    const r = this.turno;
    if (!r) return;
    r.t += dt;
    const sube = Math.min(1, r.t / 0.5);
    // Latido rápido con un temblor fino encima, para que se sienta que vibra.
    const lat = Math.sin(r.t * 4.2), tiembla = Math.sin(r.t * 23) * 0.04;
    const brillo = sube * (0.5 + lat * 0.22 + tiembla);
    const s = 1 + lat * 0.07 + tiembla * 0.5;
    // Al elegir a quién frenar ya hay un halo por dueño: el aura del turno taparía las construcciones.
    this.auras.visible = !this.pistas.children.length && !(this.conquista.activa && this.conquista.activa.corre);
    for (const m of this.auras.children) {
      const { papel, fase } = m.userData;
      if (papel === 'calma') m.material.opacity = 0.34 + Math.sin(r.t * 1.6) * 0.07;
      else if (papel === 'halo') { m.material.opacity = brillo * 0.75; m.scale.set(2 - s, 1, 2 - s); }
      else if (papel === 'onda') { const u = (r.t * 0.55 + fase) % 1, k = 0.4 + u * 0.95; m.scale.set(k, 1, k); m.material.opacity = sube * 0.85 * (1 - u); }
      else if (papel === 'luz') { m.material.opacity = sube * (0.42 + lat * 0.16); m.scale.set(s, 1 + lat * 0.12, s); }
      else { m.material.opacity = brillo; m.scale.set(s, 1, s); }
    }
  }

  // Une los caminos de un mismo jugador que se tocan en una esquina sin edificio.
  empalmar(e, v, animado) {
    let clave = null, dueno = null, propios = [];
    if (!v.edificio) {
      const porDueno = new Map();
      for (const aid of v.aristas) {
        const d = e.aristas[aid].dueno;
        if (d === null) continue;
        if (!porDueno.has(d)) porDueno.set(d, []);
        porDueno.get(d).push(aid);
      }
      for (const [d, ids] of porDueno) {
        if (ids.length < 2) continue;
        dueno = d; propios = ids; clave = d + ':' + ids.join(',');
      }
    }
    const previo = this.uniones.get(v.id);
    if ((previo ? previo.clave : null) === clave) return;
    if (previo) { this.sacarPieza(previo.obj); this.uniones.delete(v.id); }
    if (!clave) return;
    const civ = e.jugadores[dueno].civ;
    const angulos = propios.map(aid => {
      const a = e.aristas[aid];
      const w = e.vertices[a.a === v.id ? a.b : a.a];
      return Math.atan2(w.z - v.z, w.x - v.x);
    });
    const obj = crearUnionNueva(civ, colorDe(e.jugadores[dueno]), angulos);
    obj.userData.dueno = dueno;
    obj.position.set(v.x, ALTO, v.z);
    this.piezas.add(obj);
    this.uniones.set(v.id, { clave, obj });
    this.aparecer(obj, animado && !previo);
  }

  // Los bandidos levantan el cerco de una casilla y lo plantan en otra.
  ponerBloqueo(e, animado) {
    // Si todavía venían en viaje, llegan de golpe y salen de nuevo desde ahí.
    this.cortarMudanza();
    const antes = this.barbarosEn, c = e.casillas[e.barbaros], b = this.armarBloqueo(c), id = this.bandaId || 'actual';
    this.barbarosEn = e.barbaros;
    const tinte = (cual, color) => { if (cual !== null && this.fichas.has(cual)) this.fichas.get(cual).color.set(color); };
    if (!animado || antes === null) {
      tinte(antes, 0xffffff);
      tinte(c.id, 0x8a8580);
      b.position.set(c.x, ALTO, c.z);
      b.scale.set(1, 1, 1);
      return;
    }
    // Cada tipo de bandidos se muda a su manera. El número se apaga recién cuando llegan.
    if (this.alBandidos) this.alBandidos(id);
    b.scale.set(1, 1, 1);
    // La vista sale con ellos desde donde estaban y los sigue hasta donde se plantan.
    this.acompanar(e.casillas[antes], 6);
    this.mudando = mudar(this, b, id, e.casillas[antes], c, {
      suena: (q, fase) => { if (fase === 'viaja') { tinte(antes, 0xffffff); if (this.seguida && !this.seguida.vuelve) this.acompanar(c, 6); } if (this.alMudar) this.alMudar(q, fase); },
      alTerminar: () => { this.mudando = null; if (this.seguida && !this.seguida.fija) this.seguida.queda = Math.min(this.seguida.queda, 0.6); tinte(antes, 0xffffff); tinte(c.id, 0x8a8580); },
    });
  }
  // Cuánto falta para que la amenaza termine de mudarse, en milisegundos.
  faltaMudanza() { return this.mudando ? this.mudando.falta() : 0; }
  cortarMudanza() { if (this.mudando) this.mudando(); }

  // Marca en el mapa la ruta más larga de un jugador, camino por camino. Devuelve en cuántos milisegundos termina.
  // entrega: la criatura trae el logro hasta la pantalla.
  verRuta(e, pid, espera = 0, entrega = false) {
    this.cortarRuta();
    const camino = caminoMasLargo(e, pid), n = camino.aristas.length, p = e.jugadores[pid];
    if (!n) return 0;
    // Si el último camino se está construyendo, se lo deja terminar.
    const demora = espera + (this.naciendo ? 1500 : 300);
    this.ruta = recorrerRuta(this, e, {
      civ: p.civ, color: colorDe(p), camino, espera: demora, entrega,
      alEmpezar: () => { if (this.alRuta) this.alRuta(p, n, entrega); }, alPaso: (i, de) => { if (this.alPasoRuta) this.alPasoRuta(i, de); }, alVolar: () => { if (entrega && this.alVueloRuta) this.alVueloRuta(p); },
    });
    return demora + duraRuta(n, entrega);
  }
  cortarRuta() { if (this.ruta) this.ruta.quitar(); }

  // Las casillas del número que salió se levantan un momento. Devuelve si entre ellas está la de los bandidos,
  // que sube junto con su casilla (y no produce).
  destacarCasillas(ids) {
    let conBandidos = false;
    for (const id of ids) {
      const g = this.casillas.get(id);
      if (!g) continue;
      const cerco = id === this.barbarosEn ? this.barbaros : null;
      if (cerco) conBandidos = true;
      this.animar(cerco ? 0.9 : 0.6, k => {
        g.position.y = Math.sin(k * Math.PI) * 0.22;
        if (cerco && this.barbarosEn === id && !this.mudando) {
          // El cerco sube con la casilla y además da un salto propio, con un temblor.
          cerco.position.y = ALTO + g.position.y + Math.sin(k * Math.PI) * 0.3;
          cerco.rotation.y = Math.sin(k * Math.PI * 6) * 0.12 * (1 - k);
          if (k >= 1) { cerco.position.y = ALTO; cerco.rotation.y = 0; }
        }
      });
    }
    return conBandidos;
  }

  // Señala lo elegido al tocar el mapa: el borde de una casilla, o todas las piezas de un jugador
  // levantadas un rato con un haz de luz.
  resaltar(e, sel) {
    this.soltar();
    if (!sel) return;
    if (sel.clase === 'casilla') {
      const c = e.casillas[sel.id];
      // El borde encendido con el color del material que da, y su cartel flotando.
      const marco = crearMarcoMaterial(TERRENOS[c.terreno].res);
      marco.position.set(c.x, ALTO, c.z);
      this.senales.add(marco);
      this.resalte = { tipo: 'material', marco, id: sel.id, t: 0 };
      return;
    }
    if (sel.clase === 'puerto') {
      // Mismo borde amarillo que en las casillas, pero con la forma del puerto: un óvalo alargado
      // a ras del agua que rodea el muelle, su cartel y el amarradero, mar adentro desde la costa.
      const g = this.puertos && this.puertos[sel.id];
      if (!g) return;
      g.updateWorldMatrix(true, false);
      const w = g.localToWorld(new THREE.Vector3(0.5, 0, 0.1));
      const geo = new THREE.TorusGeometry(0.5, 0.035, 8, 48).rotateX(Math.PI / 2);
      geo.scale(1.12, 1, 0.84);
      const aro = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff27a, transparent: true, opacity: 0.95, depthTest: false }));
      aro.position.set(w.x, 0.1, w.z);
      aro.rotation.y = g.rotation.y;
      aro.renderOrder = 4;
      this.senales.add(aro);
      this.resalte = { tipo: 'casilla', aro, t: 0, base: 0.1 };
      return;
    }
    // Aura del color del jugador, apoyada en el suelo bajo cada edificio y cada camino.
    const color = new THREE.Color(colorDe(e.jugadores[sel.id]));
    this.texturaAura();
    const sumar = (obj, ancho, fondo, giro) => {
      const mat = new THREE.MeshBasicMaterial({ map: this.texAura, color, transparent: true, opacity: 0, depthWrite: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, fondo).rotateX(-Math.PI / 2), mat);
      m.position.set(obj.position.x, ALTO + 0.03, obj.position.z);
      m.rotation.y = giro;
      m.renderOrder = 3;
      this.senales.add(m);
    };
    // Además del aura, las piezas se elevan del mapa mientras el jugador siga elegido.
    const objs = [];
    for (const u of this.edificios.values()) if (u.obj.userData.dueno === sel.id) { const t = this.halo(u, 1.7); sumar(u.obj, t, t, 0); objs.push(u.obj); }
    for (const m of this.caminos.values()) if (m.userData.dueno === sel.id) { sumar(m, 1.25, 0.62, m.rotation.y); objs.push(m); }
    for (const u of this.uniones.values()) if (u.obj.userData.dueno === sel.id) objs.push(u.obj);
    this.resalte = { tipo: 'jugador', objs, t: 0 };
  }

  // Vista plana: esconde árboles, cerros y demás adornos de las casillas para que se vean
  // de un vistazo los pueblos, ciudades y caminos de todos.
  plano(si) {
    this.esPlano = si;
    for (const a of this.adornos || []) a.visible = !si;
    for (const { cartel, pintarPiso } of this.carteles || []) { cartel.visible = si; pintarPiso(si); }
    if (this.resalte && this.resalte.tipo === 'material') this.resalte.marco.userData.cartel.visible = !si;
  }

  // Foto de una casilla vista de cerca, para la ficha de información. Devuelve una imagen en data URL.
  fotoCasilla(id) {
    const c = this.estado && this.estado.casillas[id];
    if (!c) return null;
    return this.fotoDe(c.x, c.z, 2.5, 2.05, 0.35);
  }

  // Foto de un puerto, mirado desde el mar hacia la costa.
  fotoPuerto(id) {
    const g = this.puertos && this.puertos[id];
    if (!g) return null;
    const w = g.getWorldPosition(new THREE.Vector3());
    return this.fotoDe(w.x, w.z, 3.1, 2.3, 0.25);
  }

  fotoDe(x, z, lejos, altura, mira) {
    const c = { x, z };
    const lienzo = this.r.domElement;
    const cam = new THREE.PerspectiveCamera(34, lienzo.width / lienzo.height, 0.1, 60);
    // Se mira desde afuera del tablero hacia el centro, así de fondo queda el resto del mapa.
    const d = Math.hypot(c.x, c.z) || 1;
    const ux = d > 0.1 ? c.x / d : 0, uz = d > 0.1 ? c.z / d : 1;
    cam.position.set(c.x + ux * lejos, altura, c.z + uz * lejos);
    cam.lookAt(c.x, mira, c.z);
    // La foto siempre sale con los adornos, aunque se esté mirando en vista plana.
    const eraPlano = this.esPlano;
    if (eraPlano) for (const a of this.adornos) a.visible = true;
    const ocultos = [this.marcas, this.pistas, this.auras, this.senales, this.senalesFx].filter(g => g.visible);
    for (const g of ocultos) g.visible = false;
    this.r.render(this.escena, cam);
    const W = 600, H = 300;
    const foto = document.createElement('canvas');
    foto.width = W; foto.height = H;
    // Se recorta el centro del cuadro con la proporción de la ficha.
    const alto = lienzo.height * 0.62, ancho = Math.min(lienzo.width, alto * (W / H));
    foto.getContext('2d').drawImage(lienzo, (lienzo.width - ancho) / 2, (lienzo.height - alto) / 2, ancho, alto, 0, 0, W, H);
    for (const g of ocultos) g.visible = true;
    if (eraPlano) for (const a of this.adornos) a.visible = false;
    this.r.render(this.escena, this.cam);
    return foto.toDataURL('image/jpeg', 0.85);
  }

  // Lleva la vista, con un movimiento suave, al centro de lo que tiene un jugador.
  enfocarJugador(e, pid) {
    const suyos = e.vertices.filter(v => v.edificio && v.edificio.dueno === pid);
    if (!suyos.length) return;
    this.vistaTocada();
    this.seguida = null;
    const x = suyos.reduce((s, v) => s + v.x, 0) / suyos.length, z = suyos.reduce((s, v) => s + v.z, 0) / suyos.length;
    const t0 = this.ctl.target.clone(), c0 = this.cam.position.clone();
    const dir = c0.clone().sub(t0).setLength(9);
    this.animar(0.6, k => {
      const s = k * k * (3 - 2 * k);
      this.ctl.target.set(t0.x + (x - t0.x) * s, 0, t0.z + (z - t0.z) * s);
      this.cam.position.copy(this.ctl.target).add(c0.clone().sub(t0).lerp(dir, s));
    });
  }

  soltar() {
    if (this.resalte && this.resalte.tipo === 'jugador') {
      for (const o of this.resalte.objs) o.position.y = ALTO;
    }
    this.resalte = null;
    this.vaciar(this.senales);
  }

  moverResalte(dt) {
    const r = this.resalte;
    if (!r) return;
    r.t += dt;
    if (r.tipo === 'material') { r.marco.userData.mover(r.t); return; }
    if (r.tipo === 'casilla') {
      r.aro.scale.setScalar(1 + Math.sin(r.t * 5) * 0.025);
      r.aro.position.y = r.base + Math.sin(r.t * 3) * 0.02;
      return;
    }
    // El aura queda encendida, latiendo, mientras el jugador siga elegido.
    const sube = Math.min(1, r.t / 0.35);
    const brillo = sube * (0.78 + Math.sin(r.t * 3.5) * 0.17);
    const s = 1 + Math.sin(r.t * 3.5) * 0.05;
    for (const m of this.senales.children) { m.material.opacity = brillo; m.scale.set(s, 1, s); }
    const k = sube * sube * (3 - 2 * sube);
    r.objs.forEach((o, i) => { o.position.y = ALTO + k * (0.3 + Math.sin(r.t * 3 + i * 0.7) * 0.05); });
  }

  // Un aro que late en cada marca, para encontrarla de lejos cuando es una sola.
  latirMarcas() {
    for (const m of this.marcas.children) {
      const aro = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, depthTest: false, side: THREE.DoubleSide, forceSinglePass: true }));
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.texturaAura(), color: 0xffd21e, transparent: true, depthTest: false, depthWrite: false }));
      aro.renderOrder = halo.renderOrder = 4;
      m.material.color.set(0xffe14a);
      m.add(halo, aro);
      const latir = () => this.animar(1.2, k => {
        if (!m.parent) return;
        aro.scale.setScalar(0.7 + k * 0.8); aro.material.opacity = 1 - k * k;
        if (k >= 1) latir();
      });
      latir();
    }
  }

  marcar(e, { vertices = [], aristas = [], casillas = [] }, alElegir) {
    this.vaciar(this.marcas);
    this.vaciar(this.pistas);
    this.vaciar(this.senalesFx);
    this.sobre = null;
    this.alElegir = alElegir || null;
    const mat = () => new THREE.MeshBasicMaterial({ color: 0xfff3a8, transparent: true, opacity: 0.85, depthTest: false });
    for (const id of vertices) {
      const v = e.vertices[id];
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), mat());
      m.position.set(v.x, ALTO + 0.14, v.z);
      m.userData = { clase: 'vertice', id };
      m.renderOrder = 5;
      this.marcas.add(m);
    }
    for (const id of aristas) {
      const a = e.aristas[id];
      const va = e.vertices[a.a], vb = e.vertices[a.b];
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.16), mat());
      m.position.set((va.x + vb.x) / 2, ALTO + 0.08, (va.z + vb.z) / 2);
      m.rotation.y = -Math.atan2(vb.z - va.z, vb.x - va.x);
      m.userData = { clase: 'arista', id };
      m.renderOrder = 5;
      this.marcas.add(m);
    }
    // Bandidos: nada tapa la casilla. Un aro rodea su número, y las construcciones de todos llevan un halo del
    // color de su dueño. La casilla que se mira prende el borde y levanta lo que quedaría frenado.
    for (const id of casillas) {
      const c = e.casillas[id];
      const plano = (geo, color, y, z = 0) => {
        const p = new THREE.Mesh(geo.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
        p.position.set(0, y, z);
        p.renderOrder = 3;
        return p;
      };
      const m = plano(new THREE.CircleGeometry(0.97, 6).rotateZ(Math.PI / 6), 0xffffff, ALTO + 0.03);
      m.position.set(c.x, ALTO + 0.03, c.z);
      m.material.opacity = 0;
      const aro = plano(new THREE.RingGeometry(0.265, 0.34, 40), 0xff2a18, 0.02, this.fichaZ(c));
      const borde = plano(new THREE.RingGeometry(0.86, 0.985, 6).rotateZ(Math.PI / 6), 0xff2a18, 0.012);
      borde.visible = false;
      m.add(aro, borde);
      m.userData = { clase: 'casilla', id, aro, borde, lejos: Math.hypot(c.x, c.z) };
      this.marcas.add(m);
    }
    if (casillas.length) {
      for (const [vid, u] of this.edificios) {
        const v = e.vertices[vid];
        const h = new THREE.Mesh(new THREE.PlaneGeometry(this.halo(u, 1.25), this.halo(u, 1.25)).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.texturaAura(), color: colorDe(e.jugadores[u.obj.userData.dueno]), transparent: true, opacity: 0.8, depthWrite: false }));
        h.position.set(v.x, ALTO + 0.025, v.z);
        h.renderOrder = 2;
        this.pistas.add(h);
      }
    }
    // Si la partida se redibuja mientras se elige, la casilla tocada sigue elegida.
    this.tocada = casillas.includes(this.tocada) ? this.tocada : null;
    this.mirarCasilla(this.tocada, true);
  }

  // Casilla que se está por elegir para los bandidos (null: ninguna). Avisa afuera para mostrar a quién frena.
  mirarCasilla(id, deNuevo) {
    if (id === this.mirada && !deNuevo) return;
    for (const o of this.levantadas) o.position.y = ALTO;
    const c = id === null || !this.estado ? null : this.estado.casillas[id];
    this.levantadas = c ? c.vertices.map(v => this.edificios.get(v)).filter(Boolean).map(u => u.obj) : [];
    const cambio = id !== this.mirada;
    this.mirada = id;
    if (cambio && this.alMirarCasilla) this.alMirarCasilla(id, id !== null && id === this.tocada);
  }

  girarSolo(si) {
    this.ctl.autoRotateSpeed = 0.6;
    this.ctl.autoRotate = si;
  }

  // Paseo por la isla al terminar la partida: gira sola y despacio hasta que alguien mueve la vista.
  // Con desdeAca la cámara se acomoda de a poco desde donde quedó, sin saltar.
  pasear(si, desdeAca = false) {
    this.paseando = si;
    this.girarSolo(si);
    if (!si) return;
    // Se mira un poco por encima de la isla: así baja en la pantalla y deja lugar al título.
    const k = this.lejania(), meta = new THREE.Vector3(0, 0.9, 0), ojo = new THREE.Vector3(0, 9.6 + 12.8 * k, 11.2 + 2.6 * k);
    if (!desdeAca) { this.cam.position.copy(ojo); this.ctl.target.copy(meta); return; }
    const { cam, ctl } = this, hasta = new THREE.Spherical().setFromVector3(ojo.sub(meta)), t0 = ctl.target.clone();
    const de = new THREE.Spherical().setFromVector3(cam.position.clone().sub(t0)), v = new THREE.Vector3(), s = new THREE.Spherical();
    this.animar(2, u => {
      if (!this.paseando) return;
      const q = u * u * (3 - 2 * u);
      // El giro sigue por su cuenta: acá solo cambian la distancia, la altura y el centro.
      s.setFromVector3(v.copy(cam.position).sub(ctl.target));
      s.radius = de.radius + (hasta.radius - de.radius) * q;
      s.phi = de.phi + (hasta.phi - de.phi) * q;
      ctl.target.lerpVectors(t0, meta, q);
      cam.position.copy(ctl.target).add(v.setFromSpherical(s));
    });
  }
  tomarVista() { if (this.paseando) this.pasear(false); }
}
