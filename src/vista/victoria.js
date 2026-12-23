// Final de partida en la escena: la cámara baja hasta la última jugada, la pieza aparece con la
// animación de su imperio (o cae en cámara lenta) y estalla la victoria. Si lo que dio los puntos fue una carta o un logro, la cámara va a la mejor
// construcción de quien ganó y la lámina la hace caer ui.js al mismo tiempo.

import * as THREE from 'three';

const ALTO = 0.2;
const ORO = 0xffd766;
// Segundos de cada tramo: acercarse, caída lenta y festejo.
export const TRAMOS = { acerca: 1.5, cae: 2.7, festejo: 4.4, conquista: 9.5 };
const suave = k => k * k * (3 - 2 * k);

let texLuz = null;
// Degradado que se apaga hacia arriba, para las columnas de luz. También lo usa el aura de las ciudades.
export function texturaLuz() {
  if (texLuz) return texLuz;
  const c = document.createElement('canvas');
  c.width = 4; c.height = 128;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.4)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 128);
  return (texLuz = new THREE.CanvasTexture(c));
}

let texChispa = null;
function texturaChispa() {
  if (texChispa) return texChispa;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.35, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return (texChispa = new THREE.CanvasTexture(c));
}

export class Victoria {
  constructor(mundo) {
    this.m = mundo;
    this.fx = new THREE.Group();
    mundo.escena.add(this.fx);
    this.activa = null;
  }

  // Segundos entre que la cámara llega y el golpe.
  espera() { const d = this.m.duraReserva(); return d ? d + 0.3 : TRAMOS.cae; }

  // que: { x, z, color, alImpacto, alFuego, conquista, alLoseta }. Con conquista (el imperio ganador) el festejo dura más
  // y la isla entera se transforma. La pieza que falta caer está en mundo.reserva.
  // Devuelve una promesa que se cumple cuando termina el festejo.
  lanzar({ x, z, color, alImpacto, alFuego, conquista = null, alLoseta }) {
    this.cortar();
    const m = this.m, { cam, ctl } = m, yo = (this.activa = { x, z });
    const col = new THREE.Color(color);
    ctl.enabled = false;
    m.cine = true;
    // El cartel de los bandidos se cruzaría delante de la cámara.
    this.senal(false);
    const lejos = 1 + m.lejania() * 0.45;
    const foco = new THREE.Vector3(x, 0.4, z);
    const t0 = ctl.target.clone(), d0 = cam.position.clone().sub(t0);
    const r0 = d0.length(), alt0 = Math.asin(d0.y / r0), giro0 = Math.atan2(d0.x, d0.z);
    const poner = (r, alt, giro, temblor = 0) => {
      const t = ctl.target;
      cam.position.set(t.x + Math.sin(giro) * Math.cos(alt) * r, t.y + Math.sin(alt) * r, t.z + Math.cos(giro) * Math.cos(alt) * r);
      if (temblor) { cam.position.x += (Math.random() - 0.5) * temblor; cam.position.y += (Math.random() - 0.5) * temblor; t.x = foco.x + (Math.random() - 0.5) * temblor * 0.6; }
    };
    const cerca = 3.3 * lejos, muyCerca = 2.6 * lejos, alt1 = 0.8, amplia = 10.5 * (1 + m.lejania() * 0.55);
    const animar = (dur, fn) => m.animar(dur, k => { if (this.activa === yo) fn(k); });
    const pieza = m.reserva;
    if (pieza) { pieza.obj.visible = false; }
    if (conquista) m.conquista.preparar(m.estado, conquista);
    const dura = conquista ? TRAMOS.conquista : TRAMOS.festejo;

    return new Promise(listo => {
      this.listo = listo;
      const festejo = () => {
        this.golpe(x, z, col, animar);
        this.saltar(x, z, animar);
        if (alImpacto) alImpacto();
        if (conquista) m.conquista.lanzar(x, z, alLoseta);
        let fuegos = 0;
        animar(dura, k => {
          // Con la conquista la cámara se abre enseguida, para ver correr la ola.
          const s = conquista ? suave(Math.min(1, Math.max(0, (k * dura - 0.35) / 2.6))) : suave(Math.min(1, Math.max(0, (k - 0.27) / 0.73)));
          ctl.target.set(foco.x * (1 - s), foco.y * (1 - s), foco.z * (1 - s) + s);
          poner(muyCerca + (amplia - muyCerca) * s, alt1 + 0.05 * s, giro0 + 0.75 + k * (conquista ? 1.1 : 0.55), k * dura < 0.6 ? 0.2 * (1 - (k * dura) / 0.6) : 0);
          // Fuegos artificiales sobre toda la isla.
          while (fuegos < 13 && k * dura > (conquista ? 5 : 0.25) + fuegos * 0.3) { this.fuego(fuegos % 3 === 1 ? new THREE.Color(ORO) : fuegos % 3 === 2 ? new THREE.Color(0xffffff) : col, animar, fuegos); if (alFuego) alFuego(); fuegos++; }
          if (k >= 1) listo();
        });
      };
      animar(TRAMOS.acerca, k => {
        const s = suave(k);
        ctl.target.lerpVectors(t0, foco, s);
        poner(r0 + (cerca - r0) * s, alt0 + (alt1 - alt0) * s, giro0 + s * 0.25);
        if (k < 1) return;
        const giro = pieza ? pieza.obj.rotation.y : 0, seg = this.espera(), nace = m.nacerReserva();
        animar(seg, j => {
          poner(cerca + (muyCerca - cerca) * j, alt1, giro0 + 0.25 + j * 0.5);
          if (pieza && !nace) {
            pieza.obj.visible = true;
            pieza.obj.position.y = ALTO + 1.9 * (1 - Math.pow(j, 2.4));
            pieza.obj.rotation.y = giro + (1 - j) * 0.9;
          }
          if (j < 1) return;
          m.soltarReserva();
          festejo();
        });
      });
    });
  }

  senal(ver) {
    const b = this.m.barbaros;
    if (b && b.userData.senal) b.userData.senal.visible = ver;
  }

  // El golpe: polvo, ondas que cruzan el tablero y una columna de luz del color de quien ganó.
  golpe(x, z, col, animar) {
    const m = this.m;
    m.polvo(x, z, 1.4); m.polvo(x, z, 2.6);
    [[col, 0, 6], [new THREE.Color(ORO), 0.12, 4.6], [new THREE.Color(0xffffff), 0.24, 3.4]].forEach(([c, demora, tam], i) => {
      const mat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
      const aro = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 64).rotateX(-Math.PI / 2), mat);
      aro.position.set(x, ALTO + 0.06 + i * 0.03, z);
      aro.scale.setScalar(0.001);
      this.fx.add(aro);
      animar(1.5 + demora, k => {
        const u = Math.max(0, (k * (1.5 + demora) - demora) / 1.5), s = 0.2 + tam * (1 - Math.pow(1 - u, 3));
        aro.scale.set(s, 1, s);
        mat.opacity = u ? 0.9 * (1 - u) : 0;
      });
    });
    const luz = (c, r, alto, fuerza) => {
      const mat = new THREE.MeshBasicMaterial({ map: texturaLuz(), color: c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.25, r, alto, 28, 1, true), mat);
      h.position.set(x, ALTO + alto / 2, z);
      this.fx.add(h);
      animar(TRAMOS.festejo, k => { const s = 1 + Math.sin(k * 40) * 0.05; h.scale.set(s, Math.min(1, k * 12), s); h.position.y = ALTO + (alto / 2) * h.scale.y; mat.opacity = fuerza * Math.min(1, k * 14) * (1 - k * 0.45); });
    };
    luz(col, 0.5, 5.5, 0.34); luz(new THREE.Color(ORO), 0.3, 6.5, 0.16);
    this.chispas(new THREE.Vector3(x, ALTO + 0.2, z), 130, [col, new THREE.Color(ORO)], 2.7, 1.7, animar, 0.13, true);
  }

  // Todo lo de quien ganó salta en ola, desde el golpe hacia afuera.
  saltar(x, z, animar) {
    const m = this.m, g = m.estado.ganador;
    for (const o of [...m.edificios.values(), ...m.uniones.values()].map(u => u.obj).concat([...m.caminos.values()])) {
      if (o.userData.dueno !== g) continue;
      const d = Math.hypot(o.position.x - x, o.position.z - z) * 0.16 + 0.15;
      animar(TRAMOS.festejo, k => {
        const u = k * TRAMOS.festejo - d;
        o.position.y = ALTO + (u > 0 && k < 1 ? Math.abs(Math.sin(u * 4)) * 0.4 * Math.exp(-u * 0.75) : 0);
      });
    }
  }

  fuego(col, animar, n) {
    const a = n * 2.4 + Math.random(), r = 1.2 + Math.random() * 3;
    this.chispas(new THREE.Vector3(Math.cos(a) * r, 2 + Math.random() * 1.3, Math.sin(a) * r), 80, [col], 1.9, 1.5, animar, 0.15, false);
  }

  // Estallido de puntos de luz que se abre, cae y se apaga.
  chispas(centro, n, colores, vel, dur, animar, tam, arriba) {
    const pos = new Float32Array(n * 3), tinte = new Float32Array(n * 3), v = [];
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), f = vel * (0.55 + Math.random() * 0.45);
      v.push([Math.cos(a) * s * f, (arriba ? Math.abs(u) * 1.5 + 0.3 : u) * f, Math.sin(a) * s * f]);
      colores[i % colores.length].toArray(tinte, i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(tinte, 3));
    const mat = new THREE.PointsMaterial({ size: tam, map: texturaChispa(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const p = new THREE.Points(geo, mat);
    p.frustumCulled = false;
    this.fx.add(p);
    animar(dur, k => {
      const t = (1 - Math.pow(1 - k, 2)) * dur * 0.6;
      for (let i = 0; i < n; i++) { pos[i * 3] = centro.x + v[i][0] * t; pos[i * 3 + 1] = centro.y + v[i][1] * t - k * k * 0.9; pos[i * 3 + 2] = centro.z + v[i][2] * t; }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = 1 - k * k;
      if (k >= 1) { this.fx.remove(p); geo.dispose(); mat.dispose(); }
    });
  }

  // Termina (o interrumpe) la secuencia: deja la pieza en su lugar y devuelve el control de la cámara.
  cortar() {
    if (!this.activa) return;
    const m = this.m, { x, z } = this.activa, isla = m.conquista.activa;
    this.activa = null;
    // Si se corta antes del golpe (la pestaña estaba oculta), la isla igual queda conquistada.
    if (isla && !isla.corre) m.conquista.lanzar(x, z);
    m.conquista.terminar();
    this.senal(true);
    m.soltarReserva();
    for (const o of [...m.edificios.values(), ...m.uniones.values()].map(u => u.obj).concat([...m.caminos.values()])) o.position.y = ALTO;
    for (const o of [...this.fx.children]) { this.fx.remove(o); o.geometry.dispose(); o.material.dispose(); }
    m.ctl.target.y = 0;
    m.ctl.enabled = true;
    m.cine = false;
    if (this.listo) this.listo();
  }
}
