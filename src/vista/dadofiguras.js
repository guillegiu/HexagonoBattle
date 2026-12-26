// Partículas de los dados temáticos: las que flotan a su alrededor y las que dejan al rodar.

import * as THREE from 'three';

const TAU = Math.PI * 2;

// ---------- Partículas

function geoDe(forma) {
  if (forma === 'alma') return new THREE.SphereGeometry(0.5, 8, 6).scale(0.5, 1.5, 0.5);
  if (forma === 'cuadro') return new THREE.BoxGeometry(1, 1, 0.25);
  if (forma === 'copo') return new THREE.OctahedronGeometry(0.5, 0);
  if (forma === 'chispa' || forma === 'grano') return new THREE.TetrahedronGeometry(0.6, 0);
  const s = new THREE.Shape();
  if (forma === 'murcielago') {
    s.moveTo(0, 0.12); s.lineTo(0.12, 0.28); s.lineTo(0.16, 0.12); s.lineTo(0.95, 0.34); s.lineTo(0.75, -0.12); s.lineTo(0.48, 0.02); s.lineTo(0.26, -0.18); s.lineTo(0, -0.3);
    s.lineTo(-0.26, -0.18); s.lineTo(-0.48, 0.02); s.lineTo(-0.75, -0.12); s.lineTo(-0.95, 0.34); s.lineTo(-0.16, 0.12); s.lineTo(-0.12, 0.28);
  } else { s.moveTo(0, -0.6); s.quadraticCurveTo(forma === 'petalo' ? 0.7 : 0.45, 0, 0, 0.6); s.quadraticCurveTo(forma === 'petalo' ? -0.7 : -0.45, 0, 0, -0.6); }
  return new THREE.ShapeGeometry(s, 5);
}
const matDe = (color, opacity = 0.9) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });

// Partículas que acompañan al dado. modo: 'sube', 'cae', 'orbita' o 'espiral'. Con k se agitan y se abren.
export function crearAura({ forma, modo, n, tam, colores }) {
  const grupo = new THREE.Group(), geo = geoDe(forma), ms = colores.map(c => matDe(c));
  const ps = Array.from({ length: n }, (_, i) => {
    const m = new THREE.Mesh(geo, ms[i % ms.length]);
    grupo.add(m);
    return { m, a: i * 2.399, f: (i * 0.618) % 1, r: 0.82 + ((i * 7) % 5) * 0.07, v: 0.8 + ((i * 3) % 4) * 0.13 };
  });
  return { grupo, mover(t, k) {
    for (const p of ps) {
      const u = (t * 0.32 * p.v + p.f) % 1;
      let a = p.a, r = p.r + k * 0.22, y = 0, s = Math.min(1, u * 6, (1 - u) * 6);
      if (modo === 'orbita') { a += t * p.v; y = Math.sin(t * 1.3 * p.v + p.a) * 0.55; s = 1; }
      else if (modo === 'espiral') { a += u * 5; y = u * 1.9 - 0.75; r *= 1 - u * 0.45; }
      else if (modo === 'sube') { a += Math.sin(t + p.a) * 0.3; y = u * 1.7 - 0.6; }
      else { a += Math.sin(t * 0.8 + p.a) * 0.4; y = 0.95 - u * 1.6; }
      p.m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      if (forma === 'murcielago') { p.m.rotation.set(-0.9, 0, Math.sin(t * 2 + p.a) * 0.4); p.m.scale.set(tam * (0.55 + 0.45 * Math.abs(Math.sin(t * 13 + p.a))), tam, tam); }
      else { if (forma === 'alma') p.m.rotation.set(0, 0, Math.sin(t * 3 + p.a) * 0.5); else p.m.rotation.set(t * 2 * p.v + p.a, t * 1.5 + p.a, p.a); p.m.scale.setScalar(Math.max(0.001, s) * tam * (1 + k * 0.5)); }
    }
  } };
}

// Estela en el mundo: lo que el dado va dejando al rodar, los estallidos y la onda al frenar.
export class Estela {
  constructor(escena, n = 150) {
    this.ps = Array.from({ length: n }, () => {
      const m = new THREE.Mesh(new THREE.BufferGeometry(), matDe(0xffffff));
      m.visible = false;
      escena.add(m);
      return { m, vida: 0, v: new THREE.Vector3() };
    });
    this.ondas = Array.from({ length: 4 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), matDe(0xffffff, 0));
      m.visible = false;
      escena.add(m);
      return { m, t: 9, tam: 1 };
    });
    // Resplandor en el piso, debajo del dado que sacó el 1.
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false }));
    this.halo.visible = false;
    escena.add(this.halo);
    this.sig = 0; this.sigOnda = 0; this.geos = {}; this.fx = null;
  }
  preparar(fx) {
    this.apagar();
    this.fx = fx;
    if (!fx) return;
    const geo = this.geos[fx.forma] || (this.geos[fx.forma] = geoDe(fx.forma));
    this.ps.forEach((p, i) => { p.m.geometry = geo; p.m.material.color.set(fx.colores[i % fx.colores.length]); });
    this.ondas.forEach((o, i) => o.m.material.color.set(fx.colores[i % 2]));
  }
  // radio: a qué distancia del punto nacen.
  soltar(pos, n, fuerza, radio = 0.45) {
    for (let i = 0; i < n; i++) {
      const p = this.ps[this.sig++ % this.ps.length], a = Math.random() * TAU, f = fuerza * (0.4 + Math.random() * 0.8);
      p.m.position.set(pos.x + Math.cos(a) * radio, pos.y + (Math.random() - 0.5) * radio * 1.33, pos.z + Math.sin(a) * radio);
      p.v.set(Math.cos(a) * f, 0.4 + Math.random() * fuerza, Math.sin(a) * f);
      p.dura = p.vida = 0.7 + Math.random() * 0.7;
      p.m.visible = true;
    }
  }
  anillo(pos, grande) {
    for (let i = 0; i < (grande ? 2 : 1); i++) {
      const o = this.ondas[this.sigOnda++ % this.ondas.length];
      o.m.position.set(pos.x, 0.01, pos.z); o.t = -i * 0.18; o.tam = grande ? 3 : 1.7;
    }
  }
  resplandor(pos, k, t) {
    this.halo.visible = k > 0;
    this.halo.position.set(pos.x, 0.005, pos.z);
    this.halo.scale.setScalar(3.4 * k * (1 + Math.sin(t * 7) * 0.07));
    this.halo.material.color.set(this.fx.colores[0]);
    this.halo.material.opacity = 0.85 * k;
  }
  mover(dt) {
    if (!this.fx) return;
    // Lo liviano flota; las chispas y los granos caen.
    const peso = { chispa: 2.4, grano: 3, cuadro: 2.8, alma: -1.1, murcielago: -0.8 }[this.fx.forma] ?? 0.7;
    for (const p of this.ps) {
      if (p.vida <= 0) continue;
      p.vida -= dt;
      p.v.y -= peso * dt; p.v.multiplyScalar(1 - 1.6 * dt);
      p.m.position.addScaledVector(p.v, dt);
      if (p.m.position.y < 0.03) p.m.position.y = 0.03;
      if (this.fx.forma === 'murcielago') p.m.rotation.set(-1.2, 0, p.v.x * 0.3); else { p.m.rotation.x += dt * 5; p.m.rotation.y += dt * 4; }
      const k = Math.max(0, p.vida / p.dura);
      p.m.scale.setScalar(this.fx.tam * 1.7 * Math.min(1, k * 2) + 0.0001);
      p.m.visible = p.vida > 0;
    }
    for (const o of this.ondas) {
      o.t += dt;
      const k = o.t / 0.8;
      o.m.visible = k > 0 && k < 1;
      if (o.m.visible) { o.m.scale.setScalar(0.5 + o.tam * (1 - (1 - k) ** 3)); o.m.material.opacity = (this.fx.onda ?? 0.75) * (1 - k); }
    }
  }
  apagar() { this.halo.visible = false; for (const p of this.ps) { p.vida = 0; p.m.visible = false; } for (const o of this.ondas) { o.t = 9; o.m.visible = false; } }
}
