// Dos dados de verdad, en 3D, que caen rebotando delante del tablero.
// Se dibujan en una escena aparte, encima de la principal.

import * as THREE from 'three';
import { crearDado, TEMAS_DADO } from './dadostema.js';
import { Estela } from './dadofiguras.js';
import { luzCalma } from './dadoscalmos.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PUNTOS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
// Orden de las caras de una caja en three: +x, -x, +y, -y, +z, -z. Las opuestas suman 7.
const CARAS = [2, 5, 1, 6, 3, 4];
const NORMAL = {
  1: new THREE.Vector3(0, 1, 0), 6: new THREE.Vector3(0, -1, 0),
  2: new THREE.Vector3(1, 0, 0), 5: new THREE.Vector3(-1, 0, 0),
  3: new THREE.Vector3(0, 0, 1), 4: new THREE.Vector3(0, 0, -1),
};
const ARRIBA = new THREE.Vector3(0, 1, 0);
const RODAR = 1.15, QUIETO = 1.95, FIN = 2.15;
// Los desestimados, que solo se miran en Assets.
const TIEMPOS = { rodar: 1.7, quieto: 3.5, fin: 3.8 };
// Los grabados.
const TIEMPOS_CALMO = { rodar: 1.25, quieto: 2.55, fin: 2.8 };
// Los especiales ruedan más y se quedan un rato, para que se luzca el efecto. Va con duraTirada.
const TIEMPOS_NOBLE = { rodar: 1.5, quieto: 3.25, fin: 3.55 };
// Hacia dónde apunta la parte de arriba del dibujo de cada cara. Sirve para que los números queden derechos.
const ALTO_CARA = n => (n === 1 ? new THREE.Vector3(0, 0, -1) : n === 6 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0));
function alDerecho(n) {
  const q = new THREE.Quaternion().setFromUnitVectors(NORMAL[n], ARRIBA), v = ALTO_CARA(n).applyQuaternion(q);
  return new THREE.Quaternion().setFromAxisAngle(ARRIBA, Math.atan2(v.x, -v.z)).multiply(q);
}

function texturaCara(n) {
  const c = document.createElement('canvas');
  c.width = c.height = 192;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(96, 96, 20, 96, 96, 135);
  g.addColorStop(0, '#fffaf0');
  g.addColorStop(1, '#eadfc4');
  x.fillStyle = g;
  x.fillRect(0, 0, 192, 192);
  for (const i of PUNTOS[n]) {
    const px = 50 + (i % 3) * 46, py = 50 + Math.floor(i / 3) * 46;
    const r = n === 1 ? 23 : 16;
    x.fillStyle = n === 1 ? '#7d1410' : '#0e0b08';
    x.beginPath(); x.arc(px, py + 1.5, r, 0, Math.PI * 2); x.fill();
    x.fillStyle = n === 1 ? '#c9281f' : '#2c241a';
    x.beginPath(); x.arc(px, py, r - 2, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class Dados {
  constructor() {
    this.escena = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    this.cam.position.set(0, 16, 6.8);
    this.cam.lookAt(0, 0, 0.3);
    this.escena.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1.5));
    const luz = new THREE.DirectionalLight(0xfff3dc, 2.2);
    luz.position.set(3, 11, 5);
    luz.castShadow = true;
    luz.shadow.mapSize.set(1024, 1024);
    Object.assign(luz.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
    this.escena.add(luz);
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.38 }));
    piso.receiveShadow = true;
    this.escena.add(piso);

    const geo = new RoundedBoxGeometry(1, 1, 1, 4, 0.14);
    const mats = CARAS.map(n => new THREE.MeshStandardMaterial({ map: texturaCara(n), roughness: 0.35 }));
    this.dados = [0, 1].map(() => {
      const m = new THREE.Mesh(geo, mats);
      m.castShadow = true;
      m.visible = false;
      this.escena.add(m);
      return m;
    });
    // Solo con dados temáticos: oscurece el fondo y deja una estela propia de cada tema.
    this.velo = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a0710, transparent: true, opacity: 0, depthWrite: false }));
    this.velo.position.y = -0.02;
    this.velo.visible = false;
    this.escena.add(this.velo);
    this.estela = new Estela(this.escena);
    this.pares = { clasico: this.dados };
    this.activo = false;
    this.t = 0;
    this.tiros = [];
    this.listo = null;
  }

  // El par de dados de un tema. Se arma una sola vez y queda guardado.
  par(tema, viejo = null) {
    return this.pares[viejo ? tema + '-viejo' : tema] ||= [0, 1].map(() => {
      const g = (viejo || crearDado)(tema);
      g.userData.rueda = true;
      g.visible = false;
      this.escena.add(g);
      return g;
    });
  }

  // Devuelve una promesa que se cumple cuando los dados ya se mostraron y se retiran.
  // viejo: la función que arma la versión desestimada de un especial (solo Assets).
  lanzar(vals, tema = 'clasico', { viejo = null } = {}) {
    if (this.listo) this.listo();
    for (const v of this.dados) v.visible = false;
    this.dados = this.par(tema, viejo);
    // Los de un solo color ruedan como el clásico: sin estela, sin velo y sin figura.
    const def = TEMAS_DADO.find(x => x.id === tema);
    this.noble = !viejo && def && def.fx ? def : null;
    this.tema = viejo ? def : null;
    this.calmo = def && def.grabado ? def : null;
    this.velo.visible = !!this.tema || (!!this.noble && vals.includes(1));
    this.velo.material.opacity = 0;
    this.estela.preparar(this.noble ? { ...def.fx, onda: 0.4 } : this.calmo ? { forma: 'grano', tam: 0.03, onda: 0.35, colores: [luzCalma(this.calmo.grabado), luzCalma(this.calmo.grabado)] } : this.tema && this.tema.fx);
    this.t = 0;
    this.despertado = false;
    this.activo = true;
    this.tiros = vals.map((n, i) => {
      const lado = i ? 1 : -1;
      const giro = new THREE.Quaternion().setFromAxisAngle(ARRIBA, (Math.random() - 0.5) * (def && def.cara ? 0.6 : 1.1));
      return {
        n, golpes: 0,
        desde: new THREE.Vector3(lado * (4.6 + Math.random()), 0, -2.2 + Math.random() * 1.6),
        hasta: new THREE.Vector3(lado * (0.72 + Math.random() * 0.12), 0, 0.3 + (Math.random() - 0.5) * 0.5),
        final: giro.multiply(alDerecho(n)),
        eje: new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.6, -lado * (0.6 + Math.random())).normalize(),
        vueltas: 11 + Math.random() * 5,
        demora: i * 0.05,
      };
    });
    for (const d of this.dados) d.visible = true;
    this.cuadro(0);
    return new Promise(ok => { this.listo = ok; });
  }

  cuadro(dt) {
    if (!this.activo) return;
    this.t += dt;
    const { rodar, quieto, fin } = this.tema ? TIEMPOS : this.noble ? TIEMPOS_NOBLE : this.calmo ? TIEMPOS_CALMO : { rodar: RODAR, quieto: QUIETO, fin: FIN };
    const rebotes = this.tema ? 4 : 3;
    const q = new THREE.Quaternion();
    this.tiros.forEach((tiro, i) => {
      const d = this.dados[i];
      const k = Math.min(1, Math.max(0, (this.t - tiro.demora) / rodar));
      const avance = 1 - Math.pow(1 - k, 3);
      const resto = (1 - k) * (1 - k);
      d.position.lerpVectors(tiro.desde, tiro.hasta, avance);
      d.position.y = 0.5 + 3.4 * resto * Math.abs(Math.cos(k * Math.PI * rebotes));
      q.setFromAxisAngle(tiro.eje, tiro.vueltas * resto);
      d.quaternion.copy(q).multiply(tiro.final);
      const sale = this.t > quieto ? Math.max(0.001, 1 - (this.t - quieto) / (fin - quieto)) : 1;
      d.scale.setScalar(sale);
      if (this.tema) this.lucir(d, tiro, k, sale, rebotes);
      else if (this.noble) this.lucirNoble(d, tiro, k, sale);
      else if (this.calmo) this.lucirCalmo(d, tiro, k, sale);
    });
    if (this.tema) {
      this.velo.material.opacity = 0.62 * Math.min(1, this.t * 4, Math.max(0, (fin - this.t) * 4));
    }
    // El nuevo apenas baja la luz, y solo si salió un 1.
    else if (this.noble) this.velo.material.opacity = 0.26 * Math.min(1, Math.max(0, this.t - rodar) * 3, Math.max(0, (fin - this.t) * 4));
    if (this.tema || this.calmo || this.noble) this.estela.mover(dt);
    if (this.t >= fin) {
      this.activo = false;
      for (const d of this.dados) d.visible = false;
      this.velo.visible = false;
      this.estela.apagar();
      const ok = this.listo;
      this.listo = null;
      if (ok) ok();
    }
  }

  // El especial: estela corta, golpe en cada pique y una chispa por cada punto que se prende. En el 1 sale el emblema.
  lucirNoble(d, tiro, k, sale) {
    const s = this.t - tiro.demora - TIEMPOS_NOBLE.rodar, uno = tiro.n === 1, m = Math.min(1, this.noble.fx.n / 14); // las figuras grandes, como los murciélagos, van de a menos
    if (k > 0 && k < 1 && Math.random() < 0.6 * m * m) this.estela.soltar(d.position, 1, 0.4);
    const golpes = Math.floor(k * 3 + 0.5);
    if (golpes > tiro.golpes) { tiro.golpes = golpes; this.estela.soltar(d.position, Math.ceil(5 * m * m), 1.2); }
    if (k >= 1 && !tiro.freno) {
      tiro.freno = true; tiro.faltan = d.userData.puntos(tiro.n); this.estela.anillo(d.position, uno); this.estela.soltar(d.position, Math.ceil((uno ? 26 : 10) * m * m), uno ? 2.2 : 1.5);
      if (uno && !this.despertado) { this.despertado = true; if (this.alDespertar) this.alDespertar(this.noble.id); }
    }
    if (s > 0) d.scale.setScalar(sale * (1 + 0.12 * Math.exp(-s * 5) * Math.cos(s * 16)));
    if (uno && s > 0) { const e = Math.min(1, s / 0.6), p = e * e * (3 - 2 * e) * sale; d.position.y += p * (0.36 + Math.sin(s * 3) * 0.05); d.scale.multiplyScalar(1 + p * 0.14); }
    while (tiro.faltan && tiro.faltan.length && s >= tiro.faltan[0].t) { d.updateMatrixWorld(true); this.estela.soltar(tiro.faltan.shift().en(new THREE.Vector3()), m < 1 ? 1 : 3, 0.9, 0.08); }
    d.userData.cae(this.t, Math.max(0, s), tiro.n, sale);
  }

  // El tranquilo: frena con un aro fino y, si salió el 1, se despega apenas del piso y el emblema se enciende.
  lucirCalmo(d, tiro, k, sale) {
    const quieto = this.t - tiro.demora - TIEMPOS_CALMO.rodar, uno = tiro.n === 1;
    if (k >= 1 && !tiro.freno) { tiro.freno = true; if (uno) { this.estela.anillo(d.position, false); this.estela.soltar(d.position, 8, 0.8); if (this.alDespertar && !this.despertado) this.alDespertar(this.calmo.id); this.despertado = true; } }
    const p = uno ? Math.min(1, Math.max(0, quieto) / 0.5) : 0, prende = p * p * (3 - 2 * p) * sale;
    d.position.y += prende * 0.16;
    d.scale.multiplyScalar(1 + prende * 0.08);
    d.userData.vida(this.t, prende);
  }

  // El desestimado: estela al rodar, estallido en cada pique y, si salió el 1, la figura despierta.
  lucir(d, tiro, k, sale, rebotes) {
    if (k > 0 && k < 1) this.estela.soltar(d.position, 1, 0.5);
    const golpes = Math.floor(k * rebotes + 0.5);
    if (golpes > tiro.golpes) {
      tiro.golpes = golpes;
      this.estela.soltar(d.position, 9, 1.6);
    }
    const quieto = this.t - tiro.demora - TIEMPOS.rodar;
    if (k >= 1 && !tiro.freno) {
      tiro.freno = true;
      // Una vez por tiro, aunque salgan dos 1.
      if (tiro.n === 1 && !this.despertado) { this.despertado = true; if (this.alDespertar) this.alDespertar(this.tema.id); }
      this.estela.anillo(d.position, tiro.n === 1);
      this.estela.soltar(d.position, tiro.n === 1 ? 45 : 14, tiro.n === 1 ? 3 : 2);
    }
    let despierta = 0;
    if (quieto > 0) {
      d.scale.setScalar(sale * (1 + 0.16 * Math.exp(-quieto * 5) * Math.cos(quieto * 16)));
      if (tiro.n === 1) {
        despierta = Math.min(1, quieto / 0.45) * sale;
        // Se despega del piso, se inclina hacia quien mira y tiembla.
        d.position.y += despierta * (0.55 + Math.sin(quieto * 4) * 0.08);
        d.scale.multiplyScalar(1 + despierta * 0.22);
        d.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.28 * despierta, Math.sin(quieto * 3) * 0.12 * despierta, 0)));
        this.estela.resplandor(d.position, despierta, quieto);
        if (Math.random() < 0.5) this.estela.soltar(d.position, 1, 1.2);
      }
    }
    d.userData.vida(this.t, despierta, tiro.n === 1 ? Math.max(0, quieto) : 0);
  }
}
