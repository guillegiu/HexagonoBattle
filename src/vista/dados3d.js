// Dos dados de verdad, en 3D, que caen rebotando delante del tablero.
// Se dibujan en una escena aparte, encima de la principal.

import * as THREE from 'three';
import { crearDado } from './dadostema.js';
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
    this.pares = { clasico: this.dados };
    this.activo = false;
    this.t = 0;
    this.tiros = [];
    this.listo = null;
  }

  // Devuelve una promesa que se cumple cuando los dados ya se mostraron y se retiran.
  lanzar(vals, tema = 'clasico') {
    if (this.listo) this.listo();
    for (const v of this.dados) v.visible = false;
    if (!this.pares[tema]) {
      this.pares[tema] = [0, 1].map(() => {
        const g = crearDado(tema);
        this.escena.add(g);
        return g;
      });
    }
    this.dados = this.pares[tema];
    this.t = 0;
    this.activo = true;
    this.tiros = vals.map((n, i) => {
      const lado = i ? 1 : -1;
      const giro = new THREE.Quaternion().setFromAxisAngle(ARRIBA, (Math.random() - 0.5) * 1.1);
      return {
        desde: new THREE.Vector3(lado * (4.6 + Math.random()), 0, -2.2 + Math.random() * 1.6),
        hasta: new THREE.Vector3(lado * (0.72 + Math.random() * 0.12), 0, 0.3 + (Math.random() - 0.5) * 0.5),
        final: giro.multiply(new THREE.Quaternion().setFromUnitVectors(NORMAL[n], ARRIBA)),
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
    const q = new THREE.Quaternion();
    this.tiros.forEach((tiro, i) => {
      const d = this.dados[i];
      const k = Math.min(1, Math.max(0, (this.t - tiro.demora) / RODAR));
      const avance = 1 - Math.pow(1 - k, 3);
      const resto = (1 - k) * (1 - k);
      d.position.lerpVectors(tiro.desde, tiro.hasta, avance);
      d.position.y = 0.5 + 3.4 * resto * Math.abs(Math.cos(k * Math.PI * 3));
      q.setFromAxisAngle(tiro.eje, tiro.vueltas * resto);
      d.quaternion.copy(q).multiply(tiro.final);
      const sale = this.t > QUIETO ? Math.max(0.001, 1 - (this.t - QUIETO) / (FIN - QUIETO)) : 1;
      d.scale.setScalar(sale);
    });
    if (this.t >= FIN) {
      this.activo = false;
      for (const d of this.dados) d.visible = false;
      const ok = this.listo;
      this.listo = null;
      if (ok) ok();
    }
  }
}
