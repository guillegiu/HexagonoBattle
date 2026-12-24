// Cuando en el mapa pasa algo que no entra en la pantalla, del borde de ese lado salen unas ondas suaves, como un sonido que llega de lejos.
// Laten con cada ruido de la escena. Tocarlas lleva la vista a mirar, y después vuelve sola.
import * as THREE from 'three';
import './onda.css';

const RITMO = 850, p = new THREE.Vector3();

export function crearOnda(raiz, mundo) {
  const boton = document.createElement('button');
  boton.id = 'onda'; boton.type = 'button'; boton.hidden = true;
  raiz.prepend(boton);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)'), chica = matchMedia('(max-width: 840px), (max-height: 520px)');
  let sale = 0, medido = 0, topes = null, titulo = '';

  const caja = id => { const r = document.getElementById(id)?.getBoundingClientRect(); return r && r.width && r.height ? r : null; };
  // El lugar que dejan libre los jugadores, los botones redondos y el panel.
  const medir = () => {
    const j = caja('jugadores'), a = caja('panel'), W = innerWidth, H = innerHeight;
    topes = { arriba: chica.matches && j ? j.bottom : 0, abajo: a && a.width > W * 0.5 ? a.top - 34 : H, izq: j ? j.bottom + 44 : 60, der: chica.matches && W < H ? 300 : 100, entre: [chica.matches ? 60 : (j ? j.right : 0) + 70, W - (chica.matches ? 70 : 280)] };
  };
  const onda = fuerte => {
    if (boton.hidden || calmo.matches || boton.childElementCount > 5) return;
    const i = document.createElement('i'); if (fuerte) i.className = 'fuerte';
    i.addEventListener('animationend', () => i.remove()); boton.append(i); sale = performance.now() + RITMO;
  };
  const guardar = () => { if (!boton.hidden) { boton.hidden = true; boton.replaceChildren(); } };

  boton.addEventListener('click', () => { mundo.mirarHistoria(); guardar(); });
  return {
    suena: () => onda(true),
    cuadro() {
      const h = mundo.historiaLejos();
      if (!h || document.hidden) return guardar();
      const W = innerWidth, H = innerHeight, ahora = performance.now();
      if (!topes || ahora > medido) { medir(); medido = ahora + 500; }
      // Hacia dónde queda la escena, medido desde el centro de la pantalla. Detrás de la cámara no sirve la proyección: alcanza con el rumbo.
      p.copy(h.lugar).applyMatrix4(mundo.cam.matrixWorldInverse);
      let dx = p.x, dy = -p.y;
      if (p.z < -0.5) {
        p.copy(h.lugar).project(mundo.cam); dx = p.x * W / 2; dy = -p.y * H / 2;
        const x = W / 2 + dx, y = H / 2 + dy;
        if (x > W * 0.06 && x < W * 0.94 && y > topes.arriba + H * 0.07 && y < topes.abajo && !h.invisible) return guardar();
      }
      const e = Math.min(W / 2 / Math.max(1e-3, Math.abs(dx)), (dy < 0 ? H / 2 - topes.arriba : topes.abajo - H / 2) / Math.max(1e-3, Math.abs(dy)));
      let x = W / 2 + dx * e, y = H / 2 + dy * e;
      if (x < 2) y = Math.max(y, topes.izq); else if (x > W - 2) y = Math.max(y, topes.der); else if (dy < 0) x = Math.min(Math.max(x, topes.entre[0]), Math.max(...topes.entre));
      // Las crestas entran perpendiculares al borde del que salen.
      const gira = x < 2 ? 0 : x > W - 2 ? 180 : dy < 0 ? 90 : -90;
      boton.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.min(y, topes.abajo))}px) rotate(${gira}deg)`;
      if (titulo !== h.titulo) { titulo = h.titulo; boton.title = `${titulo}. Tocá para mirar.`; boton.setAttribute('aria-label', `${titulo}. Mirar qué pasa.`); }
      if (boton.hidden) { boton.hidden = false; sale = 0; if (calmo.matches) boton.append(...[0, 1, 2].map(() => document.createElement('i'))); }
      if (ahora > sale) onda(false);
    },
  };
}
