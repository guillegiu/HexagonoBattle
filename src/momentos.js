// Escenas cortas que se ven encima del mapa: la carta que alguien juega, el robo entre dos jugadores
// y el logro que se pierde quemándose. No frenan el juego: los toques pasan de largo.
// Van en fila, de a una; falta() dice cuánto queda, para que los bots esperen a que se vean.

const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const centro = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const pose = (x, y, talla, giro = 0, vuelta = 0) => ({ transform: `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${talla}) rotate(${giro}deg)`, vuelta });

export function crearMomentos(raiz) {
  const el = document.createElement('div');
  el.id = 'momento';
  raiz.appendChild(el);
  const cola = [];
  let andando = null, hasta = 0, fuera = 0;

  function seguir() {
    andando = cola.shift() || null;
    if (!andando) { el.className = ''; el.innerHTML = ''; return; }
    el.innerHTML = '';
    andando.armar(el);
    const yo = andando;
    yo.reloj = setTimeout(() => { if (andando === yo) seguir(); }, yo.ms);
  }
  function sumar(ms, armar) {
    hasta = Math.max(hasta, performance.now()) + ms;
    cola.push({ ms, armar });
    if (!andando) seguir();
  }
  // El viaje va en la carta y la vuelta en su interior: con la opacidad animada en el mismo nodo se pierde el 3D.
  const viajar = (c, cuadros, ms, mas) => {
    mover(c, cuadros.map(({ vuelta, ...q }) => q), ms, mas);
    mover(c.firstElementChild, cuadros.map(q => ({ transform: `rotateY(${q.vuelta}deg)`, ...(q.offset === undefined ? {} : { offset: q.offset }) })), ms, mas);
  };
  const mover = (nodo, cuadros, ms, mas = {}) => nodo.animate(cuadros, { duration: ms, fill: 'both', easing: 'ease-in-out', ...mas });
  // Una carta de dos caras. Boca abajo muestra el dorso, el mismo en todo el juego.
  const carta = frente => `<div class="mocarta"><div class="mogira"><div class="dorsal"></div><div class="mofrente">${frente || ''}</div></div></div>`;

  // El recuadro del robo: a la izquierda, entre las tarjetas de los jugadores y el panel. Si ahí no entra, al lado de las tarjetas.
  const ubicar = (caja, medio) => {
    const de = id => { const r = document.getElementById(id)?.getBoundingClientRect(); return r && r.width && r.height ? r : null; };
    const W = innerWidth, H = innerHeight, w = caja.offsetWidth, h = caja.offsetHeight, j = de('jugadores'), a = de('panel');
    let x = 12, y = H * 0.4 - h / 2;
    if (medio) x = (W - w) / 2;
    else {
      const techo = (j ? j.bottom : 0) + 12, piso = (a ? a.top : H) - 44, chica = W <= 840 || H <= 520;
      if (piso - techo >= h) y = chica ? techo : techo + (piso - techo - h) * 0.35;
      else if (j && j.right + 12 + w < W * 0.6) { x = j.right + 12; y = Math.max(12, Math.min(y, piso - h)); } else y = Math.max(8, Math.min(techo, H - h - 8));
    }
    caja.style.left = `${Math.round(x)}px`; caja.style.top = `${Math.round(y)}px`;
  };

  return {
    falta: () => Math.max(0, hasta - performance.now(), fuera - performance.now()),
    enCola: () => Math.max(0, hasta - performance.now()),
    // Otras animaciones (la ruta, un logro) que los bots también tienen que esperar.
    esperar(ms) { fuera = Math.max(fuera, performance.now() + ms); },
    limpiar() { cola.length = 0; if (andando) clearTimeout(andando.reloj); andando = null; hasta = 0; fuera = 0; el.className = ''; el.innerHTML = ''; },

    // Alguien juega una carta: sale de su tarjeta, crece en el medio y se da vuelta a la vista de todos.
    // figura: en vez de una carta con dorso, lo que se muestra es una pieza suelta que crece sin darse vuelta.
    // frente y leyenda son HTML; desde y hasta, los rectángulos de donde sale y adonde vuelve.
    jugada({ frente, leyenda, color, desde, mia, alEmpezar, figura, alMostrar }) {
      const ms = mia ? 2300 : 3300;
      sumar(ms, () => {
        if (alEmpezar) alEmpezar();
        el.className = 'visible jugada';
        el.style.setProperty('--c', color);
        el.innerHTML = `<i class="morayos"></i>${figura ? `<div class="mocarta mopieza"><div>${frente}</div></div>` : carta(frente)}<p class="moleyenda" role="status">${leyenda}</p>`;
        const c = el.querySelector('.mocarta'), p = el.querySelector('.moleyenda'), cy = innerHeight * 0.4, cx = innerWidth / 2, d = desde ? centro(desde) : { x: cx, y: cy };
        if (alMostrar) alMostrar(el);
        const v = figura ? 0 : 180;
        mover(p, [{ opacity: 0, transform: 'translate(-50%, 16px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], 260, { delay: 420, easing: 'ease-out' });
        mover(el.querySelector('.morayos'), [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }], ms);
        if (calmo.matches) { viajar(c, [{ ...pose(cx, cy, 1), opacity: 0 }, { ...pose(cx, cy, 1), opacity: 1, offset: 0.08 }, { ...pose(cx, cy, 1), opacity: 1 }], ms); return; }
        const k = 320 / ms;
        viajar(c, [
          { ...pose(d.x, d.y, 0.2, figura ? 0 : -14, v), opacity: 0 },
          { ...pose(cx, cy + 10, 1.02, figura ? 0 : -4, v), opacity: 1, offset: k },
          { ...pose(cx, cy, 1.16, figura ? 0 : 2, v / 2), opacity: 1, offset: k * 1.7 },
          { ...pose(cx, cy, 1, 0, 0), opacity: 1, offset: k * 2.4 },
          { ...pose(cx, cy, 1.03, 0, 0), opacity: 1, offset: 1 - 300 / ms },
          { ...pose(cx, cy - 60, 0.7, 0, 0), opacity: 0 },
        ], ms);
        mover(p, [{ opacity: 1 }, { opacity: 0 }], 260, { delay: ms - 280, fill: 'forwards' });
      });
    },

    // Robo: la carta pasa de la víctima al ladrón en un recuadro a la izquierda, sin tapar a la amenaza que se está mudando en el mapa.
    // medio: en el tutorial, sin mapa que mirar, va centrado. frente solo llega a quienes pueden verla.
    // desde: el lugar de la carta elegida en el abanico, si roba quien mira.
    robo({ victima, ladron, color = '', frente, leyenda, desde, medio, alEmpezar }) {
      const ms = frente ? 3100 : 2500;
      sumar(ms, () => {
        if (alEmpezar) alEmpezar();
        el.className = 'visible robo';
        const parte = (p, clase, cuenta) => `<div class="moparte ${clase}" style="--c:${p.color}">${p.cara}<b>${p.nombre}</b><em>${cuenta}</em></div>`;
        el.innerHTML = `<div class="morobo"><div class="mofila">${parte(victima, 'pierde', '−1')}<i></i>${parte(ladron, 'gana', '+1')}</div><p class="moleyenda" role="status">${leyenda}</p></div>${carta(frente)}`;
        if (color) el.querySelector('.mofrente').style.setProperty('--c', color);
        const caja = el.firstElementChild;
        ubicar(caja, medio);
        const [a, b] = [...el.querySelectorAll('.moparte')], c = el.querySelector('.mocarta');
        const A = centro(a.getBoundingClientRect()), B = centro(b.getBoundingClientRect()), { x: cx, y: cy } = centro(el.querySelector('.mofila > i').getBoundingClientRect()), d = desde ? centro(desde) : A, sale = desde ? desde.width / c.offsetWidth : 0.35;
        mover(caja, [{ opacity: 0 }, { opacity: 1 }], 240); mover(caja, [{ opacity: 1 }, { opacity: 0 }], 260, { delay: ms - 260, fill: 'forwards' });
        const ver = frente ? 0 : 180, llega = (ms - 520) / ms;
        for (const [n, x] of [[a, -18], [b, 18]]) mover(n, [{ opacity: 0, transform: `translateX(${calmo.matches ? 0 : x}px)` }, { opacity: 1, transform: 'none' }], 240, { easing: 'ease-out' });
        const golpe = (n, clase, t) => setTimeout(() => { if (n.isConnected) n.classList.add(clase); }, t);
        golpe(a, 'ya', 420); golpe(b, 'ya', ms * llega);
        if (calmo.matches) { viajar(c, [{ ...pose(cx, cy, 1, 0, ver), opacity: 0 }, { ...pose(cx, cy, 1, 0, ver), opacity: 1, offset: 0.1 }, { ...pose(cx, cy, 1, 0, ver), opacity: 1 }], ms); return; }
        viajar(c, [
          { ...pose(d.x, d.y, sale, 0, 180), opacity: desde ? 1 : 0 },
          { ...pose(d.x + (cx - d.x) * 0.12, d.y - 14, Math.max(0.62, sale * 0.9), -10, 180), opacity: 1, offset: 0.14 },
          { ...pose(cx, cy - 8, 1.08, 5, frente ? 90 : 180), opacity: 1, offset: 0.34 },
          { ...pose(cx, cy, 1, 0, ver), opacity: 1, offset: 0.42 },
          { ...pose(cx, cy, 1.04, -2, ver), opacity: 1, offset: 0.68 },
          { ...pose((cx + B.x) / 2, cy - 16, 0.8, 12, ver), opacity: 1, offset: 0.76 },
          { ...pose(B.x, B.y, 0.3, 24, ver), opacity: 1, offset: llega },
          { ...pose(B.x, B.y, 0.12, 24, ver), opacity: 0, offset: Math.min(1, llega + 0.05) },
          { ...pose(B.x, B.y, 0.12, 24, ver), opacity: 0 },
        ], ms, { easing: 'linear' });
      });
    },
  };
}

// ---------- La carta que se quema

const ruido = (() => {
  const v = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), s = t => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j); return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b; };
  return (x, y) => n(x, y) * 0.55 + n(x * 2.1 + 9, y * 2.1) * 0.3 + n(x * 4.7, y * 4.7 + 5) * 0.15;
})();

// Quema una imagen en un canvas: el fuego entra por abajo y por los bordes, deja una línea de brasa y sube en chispas.
// Devuelve la duración en milisegundos.
export function quemar(lienzo, src, ms = 2600, demora = 700) {
  const W = lienzo.width, H = lienzo.height, x = lienzo.getContext('2d', { willReadFrequently: true }), img = new Image();
  const carta = { x: W * 0.12, y: H * 0.2, w: W * 0.76, h: H * 0.74 };
  img.onload = () => {
    // La lámina se dibuja con su marco dorado y se guarda; en cada cuadro se le come lo que ya ardió.
    const base = document.createElement('canvas');
    base.width = Math.round(carta.w); base.height = Math.round(carta.h);
    const b = base.getContext('2d'), w = base.width, h = base.height;
    b.drawImage(img, 0, 0, w, h);
    b.strokeStyle = '#efbd52'; b.lineWidth = 7; b.strokeRect(3.5, 3.5, w - 7, h - 7);
    const copia = b.getImageData(0, 0, w, h), sale = b.createImageData(w, h), cuando = new Float32Array(w * h);
    let min = 9, max = -9;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const q = ruido(i / 42, j / 42) * 0.75 + (1 - j / h) * 0.75 + Math.min(i, w - i) / w * 0.35;
      cuando[j * w + i] = q; if (q < min) min = q; if (q > max) max = q;
    }
    for (let i = 0; i < cuando.length; i++) cuando[i] = (cuando[i] - min) / (max - min);
    const chispas = [], t0 = performance.now() + demora;
    let previo = t0;
    const cuadro = ahora => {
      if (!lienzo.isConnected) return;
      const k = Math.min(1.12, Math.max(0, (ahora - t0) / ms) * 1.12), dt = Math.min(50, Math.max(0, ahora - previo)) / 1000;
      previo = ahora;
      const de = copia.data, a = sale.data;
      for (let i = 0, p = 0; i < cuando.length; i++, p += 4) {
        const d = cuando[i] - k;
        if (k > 0 && d < 0) {
          // Borde vivo: blanco, naranja y rojo hasta apagarse.
          const f = 1 + d / 0.035;
          if (f <= 0) { a[p + 3] = 0; continue; }
          a[p] = 255; a[p + 1] = 60 + 185 * f; a[p + 2] = 20 + 150 * f * f; a[p + 3] = 255 * Math.min(1, f * 2);
          if (f > 0.9 && Math.random() < 0.0016 && chispas.length < 130) chispas.push({ x: carta.x + i % w, y: carta.y + Math.floor(i / w), v: 40 + Math.random() * 90, s: Math.random() * 6, t: 0, r: 1 + Math.random() * 2.4 });
        } else {
          // Lo que está por arder se tizna.
          const q = k > 0 ? Math.min(1, d / 0.13) : 1;
          a[p] = de[p] * q; a[p + 1] = de[p + 1] * q * q; a[p + 2] = de[p + 2] * q * q; a[p + 3] = 255;
        }
      }
      b.putImageData(sale, 0, 0);
      x.clearRect(0, 0, W, H);
      x.save();
      x.shadowColor = k > 0 ? 'rgba(255, 110, 20, 0.85)' : 'rgba(0, 0, 0, 0.6)'; x.shadowBlur = k > 0 ? 24 : 14;
      x.drawImage(base, carta.x, carta.y);
      x.restore();
      x.globalCompositeOperation = 'lighter';
      for (let i = chispas.length - 1; i >= 0; i--) {
        const c = chispas[i];
        c.t += dt; c.y -= c.v * dt; c.x += Math.sin(c.t * 5 + c.s) * 24 * dt;
        const vida = 1 - c.t / 1.2;
        if (vida <= 0) { chispas.splice(i, 1); continue; }
        x.fillStyle = `rgba(255, ${Math.round(110 + 120 * vida)}, 50, ${vida})`;
        x.beginPath(); x.arc(c.x, c.y, c.r * (0.5 + vida), 0, 7); x.fill();
      }
      x.globalCompositeOperation = 'source-over';
      if (ahora < t0 + ms + 900) requestAnimationFrame(cuadro);
    };
    // Sin movimiento: la lámina queda gris y tachada por la leyenda.
    if (calmo.matches) { x.filter = 'grayscale(1) brightness(0.55)'; x.drawImage(base, carta.x, carta.y); return; }
    requestAnimationFrame(cuadro);
  };
  img.src = src;
  return demora + ms + 500;
}
